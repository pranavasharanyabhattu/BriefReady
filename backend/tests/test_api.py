import sys, os, sqlite3
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
os.environ.pop("DATABASE_URL", None)
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    r = client.get("/api/health")
    assert r.status_code == 200 and r.json()["status"] == "ok"


def test_analyze_works_without_database():
    r = client.post("/api/analyze", json={"text": "Build a modern website quickly"})
    assert r.status_code == 200
    body = r.json()
    assert set(body) >= {"original", "findings", "brief", "checklist", "questions", "counts"}


def test_rejects_empty_and_too_long_input():
    assert client.post("/api/analyze", json={"text": ""}).status_code == 422
    assert client.post("/api/analyze", json={"text": "   hi "}).status_code == 422
    assert client.post("/api/analyze", json={"text": "a" * 6001}).status_code == 422
    assert client.post("/api/analyze", json={}).status_code == 422


def test_samples():
    r = client.get("/api/samples")
    assert r.status_code == 200 and len(r.json()) >= 3


def test_feedback_saves_to_local_sqlite_without_database(monkeypatch):
    path = os.path.join(os.path.dirname(__file__), "feedback-test.sqlite3")
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("BRIEFREADY_FEEDBACK_DB", path)
    try:
        r = client.post("/api/feedback", json={"rating": 5, "comment": "nice"})
        assert r.status_code == 200 and r.json() == {"saved": True}
        conn = sqlite3.connect(path)
        try:
            assert conn.execute("select rating, comment from feedback").fetchone() == (5, "nice")
        finally:
            conn.close()
        assert client.post("/api/feedback", json={"rating": 9}).status_code == 422
    finally:
        if os.path.exists(path):
            os.remove(path)


def test_saved_brief_create_read_update_delete(monkeypatch, tmp_path):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("BRIEFREADY_DATA_DB", str(tmp_path / "saved.sqlite3"))
    payload = {"analysis": {"originalText": "x"}, "brief": {"project": "Website"}, "checklist": [], "questions": [], "unmatched": []}
    created = client.post("/api/briefs", json={"payload": payload})
    assert created.status_code == 200
    token = created.json()["token"]
    assert len(token) >= 40
    assert client.get(f"/api/briefs/{token}").json() == payload
    updated = {"analysis": {"originalText": "x"}, "brief": {"project": "Updated"}, "checklist": [], "questions": [], "unmatched": []}
    assert client.put(f"/api/briefs/{token}", json={"payload": updated}).status_code == 200
    assert client.get(f"/api/briefs/{token}").json() == updated
    assert client.delete(f"/api/briefs/{token}").status_code == 200
    assert client.get(f"/api/briefs/{token}").status_code == 404


def _open_questions(text):
    questions = client.post("/api/analyze", json={"text": text}).json()["questions"]
    return [{"id": q["id"], "decision": q["decision"], "text": q["text"]} for q in questions]


def _answer(reply, questions):
    r = client.post("/api/answers", json={"reply": reply, "questions": questions})
    assert r.status_code == 200
    return r.json()


def test_numbered_answers_are_matched_to_the_questions_that_were_sent():
    qs = _open_questions("Build a modern website quickly")
    keys = [q["decision"] for q in qs]
    reply = f"{keys.index('deadline') + 1}. 20 January 2027\n{keys.index('budget') + 1}. Rs. 20,000"
    out = _answer(reply, qs)
    got = {a["decision"]: a for a in out["applied"]}
    assert set(got) == {"deadline", "budget"}
    assert got["deadline"]["value"] == "20 January 2027" and got["deadline"]["evidence"] == "20 January 2027"
    assert got["budget"]["value"] == "Rs. 20,000"
    assert out["unmatched"] == []


def test_one_sentence_does_not_answer_unrelated_questions():
    qs = _open_questions("Build a modern website quickly")
    out = _answer("We need 5 pages with a contact form.", qs)
    decisions = {a["decision"] for a in out["applied"]}
    assert "pages" in decisions and "features" in decisions
    assert "revisions" not in decisions and "budget" not in decisions


def test_budget_with_abbreviation_is_not_cut_at_the_full_stop():
    qs = _open_questions("Build a modern website quickly")
    out = _answer("Our budget is Rs. 20,000. Deadline is 5 March 2027.", qs)
    got = {a["decision"]: a for a in out["applied"]}
    assert got["budget"]["value"] == "Rs. 20,000"
    assert "Rs. 20,000" in got["budget"]["evidence"]
    assert got["deadline"]["value"] == "5 March 2027"


def test_undecided_and_unrelated_replies_stay_unmatched():
    qs = _open_questions("Build a modern website quickly")
    out = _answer("Not sure about the budget yet, maybe later. The deadline is flexible. Thanks, looking forward to working together on this.", qs)
    assert out["applied"] == []
    assert len(out["unmatched"]) >= 2
    assert any("not decided" in u["reason"] for u in out["unmatched"])


def test_numbered_deferral_and_unknown_numbers_are_unmatched():
    qs = _open_questions("Build a modern website quickly")
    out = _answer("1. not sure yet\n40. 5 pages", qs)
    assert out["applied"] == []
    reasons = " ".join(u["reason"] for u in out["unmatched"])
    assert "not decided" in reasons and "no question number 40" in reasons


def test_conflicting_answer_is_not_applied():
    qs = _open_questions("Build a modern website quickly")
    keys = [q["decision"] for q in qs]
    out = _answer(f"{keys.index('deadline') + 1}. 5 May or 20 June", qs)
    assert out["applied"] == []
    assert "different values" in out["unmatched"][0]["reason"]


def test_free_text_answer_to_a_numbered_question_is_kept_as_evidence():
    qs = _open_questions("Build a modern website quickly")
    keys = [q["decision"] for q in qs]
    n = keys.index("audience") + 1
    out = _answer(f"{n}. Mostly young parents in Hyderabad", qs)
    assert out["applied"][0]["decision"] == "audience"
    assert out["applied"][0]["value"] == "Mostly young parents in Hyderabad"


def test_an_estimate_is_not_applied_but_stays_for_review():
    qs = _open_questions("Build a modern website quickly")
    out = _answer("We need around 5 pages.", qs)
    assert "pages" not in {a["decision"] for a in out["applied"]}
    assert any("estimate or a limit" in u["reason"] for u in out["unmatched"])


def test_answers_endpoint_validates_input():
    assert client.post("/api/answers", json={"reply": "   ", "questions": []}).status_code == 422
    assert client.post("/api/answers", json={"reply": "x" * 6001, "questions": []}).status_code == 422
    assert client.post("/api/answers", json={"reply": "5 pages"}).status_code == 200


def test_saved_brief_payload_is_validated(monkeypatch, tmp_path):
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("BRIEFREADY_DATA_DB", str(tmp_path / "saved.sqlite3"))
    assert client.post("/api/briefs", json={"payload": {"anything": "goes"}}).status_code == 422
    assert client.post("/api/briefs", json={"payload": "text"}).status_code == 422
    good = {"analysis": {}, "brief": {}, "checklist": [], "questions": [], "unmatched": []}
    assert client.post("/api/briefs", json={"payload": {**good, "extra": 1}}).status_code == 422
    assert client.post("/api/briefs", json={"payload": {**good, "questions": [1] * 61}}).status_code == 422
    assert client.post("/api/briefs", json={"payload": good}).status_code == 200


def test_rate_limit_returns_429():
    from app import main
    main._limits.clear()
    codes = [client.post("/api/analyze", json={"text": "Build a website quickly"}).status_code for _ in range(32)]
    assert codes.count(200) == 30 and codes.count(429) == 2
    main._limits.clear()


def test_brief_rate_and_bad_token_validation():
    assert client.get("/api/briefs/bad-token").status_code == 404
