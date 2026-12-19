import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from app.engine import analyze
from app.db import builtin_rules
from app import seed

RULES = builtin_rules()


def labels(result, label):
    return [f for f in result["findings"] if f["label"] == label]


def titles(result, label):
    return [f["title"] for f in labels(result, label)]


def test_every_quote_is_in_the_original_text():
    for _, text in seed.SAMPLES:
        r = analyze(text, RULES)
        raw = r["original"].encode("utf-16-le")
        for f in r["findings"]:
            if f["start"] is not None:
                assert raw[f["start"] * 2:f["end"] * 2].decode("utf-16-le") == f["quote"]
            else:
                assert f["label"] == "missing"


def test_offsets_work_with_emoji():
    t = "I need a logo \U0001F600 for my cafe, by 12/01/2027."
    r = analyze(t, RULES)
    raw = r["original"].encode("utf-16-le")
    for f in r["findings"]:
        if f["start"] is not None:
            assert raw[f["start"] * 2:f["end"] * 2].decode("utf-16-le") == f["quote"]


def test_the_example_from_the_problem_statement():
    r = analyze("Build a modern website quickly", RULES)
    assert "Deliverable: website" in titles(r, "confirmed")
    unclear = [f["quote"] for f in labels(r, "unclear")]
    assert "modern" in unclear and "quickly" in unclear
    missing = titles(r, "missing")
    assert "Pages, screens or amount of work" in missing and "Budget" in missing and "Features" in missing
    assert r["counts"]["confirmed"] == 1
    values = {b["key"]: b["value"] for b in r["brief"]}
    assert values["project"] == "website"
    assert values["deadline"] == "To be confirmed" and values["budget"] == "To be confirmed"


def test_unresolved_fields_say_to_be_confirmed():
    r = analyze("Build a modern website quickly", RULES)
    tbc = [b for b in r["brief"] if b["status"] == "tbc"]
    assert len(tbc) >= 9 and all(b["value"] == "To be confirmed" for b in tbc)


def test_clear_request_is_confirmed():
    text = dict(seed.SAMPLES)["Clear request"]
    r = analyze(text, RULES)
    t = titles(r, "confirmed")
    assert any(x.startswith("Budget: Rs. 25,000") for x in t)
    assert any("20 January 2027" in x for x in t)
    assert any("contact form" in x for x in t)
    assert r["counts"]["unclear"] == 0
    assert "Budget" not in titles(r, "missing") and "Deadline" not in titles(r, "missing")


def test_vague_words_are_flagged_with_a_question():
    r = analyze("We need an app that is fast, user-friendly and has payments etc. We need it soon.", RULES)
    unclear = [f["quote"].lower() for f in labels(r, "unclear")]
    for w in ("fast", "user-friendly", "etc", "soon"):
        assert w in unclear
    qs = " ".join(q["text"] for q in r["questions"])
    assert "date" in qs and "etc" in qs.lower()


def test_harmless_phrases_are_not_flagged():
    r = analyze("Hi, I'm a professional photographer. Good morning! Quick question: can you design a poster? Best regards, Ravi", RULES)
    unclear = [f["quote"].lower() for f in labels(r, "unclear")]
    assert unclear == []


def test_negated_feature_is_not_confirmed():
    r = analyze("Build a website with a contact form. No login needed.", RULES)
    assert not any("login" in x for x in titles(r, "confirmed"))
    assert any("login" in x for x in titles(r, "excluded"))


def test_conflicting_budgets_remain_unresolved():
    r = analyze("Build a website for $500 and also budget $2,000.", RULES)
    assert r["counts"]["unclear"] > 0
    assert any("Conflicting budgets" in f["title"] for f in labels(r, "unclear"))
    assert next(x for x in r["brief"] if x["key"] == "budget")["status"] == "tbc"
    assert not any("without an amount" in f["title"] for f in labels(r, "unclear"))


def test_excluded_deliverable_is_not_counted_as_included():
    r = analyze("I need a website, but no logo.", RULES)
    assert any("logo" in f["title"].lower() for f in labels(r, "excluded"))
    assert not any("logo" in f["title"].lower() for f in labels(r, "confirmed"))


def test_conflicting_deadlines_remain_unresolved():
    r = analyze("Build a website by May 12 and deliver by June 8.", RULES)
    assert any("Conflicting deadlines" in f["title"] for f in labels(r, "unclear"))
    assert next(x for x in r["brief"] if x["key"] == "deadline")["status"] == "tbc"
    assert not any(f["title"] == "Deadline" for f in labels(r, "missing"))


def test_simple_project_with_many_features_triggers_scope_question():
    r = analyze("Build a simple website with login, payment, search, and booking.", RULES)
    assert any("simplicity" in f["title"].lower() for f in labels(r, "unclear"))
    assert next(x for x in r["brief"] if x["key"] == "features")["status"] == "tbc"
    assert not any(f["title"].startswith("Vague wording") and f["quote"].lower() == "simple" for f in labels(r, "unclear"))


def test_hedged_deliverable_is_unclear():
    r = analyze("I need a logo. Maybe also a poster.", RULES)
    assert "Deliverable: logo" in titles(r, "confirmed")
    assert any("poster" in x for x in titles(r, "unclear"))


def test_budget_word_without_amount_is_unclear():
    r = analyze("I need a landing page. The budget is low.", RULES)
    assert any("Budget" in x for x in titles(r, "unclear"))
    assert "Budget" not in titles(r, "missing")


def test_questions_are_prioritised_and_limited():
    r = analyze("Build a modern website quickly", RULES)
    order = {"high": 0, "medium": 1, "low": 2}
    ranks = [order[q["priority"]] for q in r["questions"]]
    assert ranks == sorted(ranks)
    assert 1 <= len(r["questions"]) <= 10


def test_same_input_gives_same_output():
    t = dict(seed.SAMPLES)["Mobile app idea"]
    assert analyze(t, RULES) == analyze(t, RULES)


def test_existing_material_is_not_a_deliverable():
    r = analyze("We already have our brand logo and Figma wireframes, and our budget is 6,000 rupees. Build us a mobile app.", RULES)
    t = titles(r, "confirmed")
    assert "Deliverable: mobile app" in t
    assert not any(x.startswith("Deliverable: logo") for x in t)
    assert not any("Figma" in x and x.startswith("Platform") for x in t)
    assert any(x.startswith("Client already has") for x in t)


def test_missing_material_is_unclear_and_asks_who_creates_it():
    r = analyze("Please build a website. We dont have a logo yet.", RULES)
    assert any("logo" in x for x in titles(r, "unclear"))
    assert any("create or supply" in q["text"] for q in r["questions"])


def test_dates_do_not_include_the_full_stop():
    r = analyze("Please build a website by 30 April. Budget is $4,500.", RULES)
    quotes = [f["quote"] for f in labels(r, "confirmed")]
    assert "by 30 April" in quotes


def test_responsibility_stops_at_while():
    r = analyze("We will provide all photos and copy, while you handle design and setup.", RULES)
    quotes = [f["quote"] for f in labels(r, "confirmed")]
    assert "We will provide all photos and copy" in quotes
    assert "you handle design and setup" in quotes


def test_languages_are_detected():
    r = analyze("Build a website that needs to support English and French.", RULES)
    assert any(x.startswith("Languages:") for x in titles(r, "confirmed"))


def test_a_question_is_not_a_responsibility():
    r = analyze("Can you build a landing page?", RULES)
    assert not any(x.startswith("Responsibility") for x in titles(r, "confirmed"))


def test_scope_limits_without_detail_are_unclear():
    r = analyze("Build an app. Nothing too crazy, just the basics.", RULES)
    assert "nothing too crazy" in [f["quote"].lower() for f in labels(r, "unclear")]


def test_conflicting_deadlines_and_budgets_give_one_clear_question_each():
    r = analyze("We need a website by 5 May. Actually by 20 June is fine. Budget is Rs. 10,000, maybe Rs. 25,000.", RULES)
    assert "Deadline" not in titles(r, "missing") and "Budget" not in titles(r, "missing")
    assert not any("without an amount" in x for x in titles(r, "unclear"))
    qs = [q["text"] for q in r["questions"]]
    assert any("by 5 May" in q and "by 20 June" in q and "Which deadline" in q for q in qs)
    assert any("Rs. 10,000" in q and "Rs. 25,000" in q and "Which budget" in q for q in qs)
    assert not any('""' in q for q in qs)


def test_platform_the_client_rejects_is_excluded():
    r = analyze("Need a website. Don't use WordPress.", RULES)
    assert "Excluded platform: WordPress" in titles(r, "excluded")
    assert not any(x.startswith("Platform") for x in titles(r, "confirmed"))


def test_limits_and_estimates_are_not_exact_amounts():
    r = analyze("Need a website with no more than 5 pages.", RULES)
    assert not any(x.startswith("Amount: 5") for x in titles(r, "confirmed"))
    assert any("limit or estimate" in x for x in titles(r, "unclear"))
    assert any("maximum or an estimate" in q["text"] for q in r["questions"])
