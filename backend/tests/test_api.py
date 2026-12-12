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
