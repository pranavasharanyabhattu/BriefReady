import re
from .engine import analyze

DEFERRAL = re.compile(
    r"\b(?:not\s+sure|unsure|don'?t\s+know|do\s+not\s+know|no\s+idea|haven'?t\s+decided|have\s+not\s+decided|undecided|"
    r"to\s+be\s+decided|tbd|tbc|not\s+yet|maybe|perhaps|depends|let\s+me\s+(?:check|think)|will\s+(?:let\s+you\s+know|confirm)|later)\b",
    re.I,
)
GREETING = re.compile(r"^\W*(?:hi|hello|hey|dear|thanks|thank\s+you|regards|best|cheers|sincerely|ok|okay|sure)\b", re.I)
FREE_TEXT = {"content", "reference", "audience", "done", "hosting"}
CATEGORIES = {
    "deadline": ["deadline"],
    "budget": ["budget"],
    "pages": ["pages"],
    "quantity": ["quantity", "pages"],
    "revisions": ["revisions"],
    "features": ["features"],
    "platform": ["platform"],
    "deliverable": ["deliverable"],
    "content": ["content", "materials"],
    "reference": ["reference"],
    "audience": ["audience"],
    "hosting": ["hosting"],
    "done": ["done"],
}
NUMBERED = re.compile(r"^\s*(\d{1,2})\s*[.):\-]\s*(.*)$")
SENTENCE_BREAK = re.compile(r"(?<=[.!?])\s+(?=[A-Z])|\n+")
MAX_EVIDENCE = 240
ESTIMATE = "The answer is an estimate or a limit, not an exact value. Ask the client to confirm."
UNDECIDED = "The client has not decided yet. Follow up later."
CONFLICT = "The answer gives different values. Ask the client to choose one."


def _clip(text):
    text = " ".join(text.split())
    return text if len(text) <= MAX_EVIDENCE else text[:MAX_EVIDENCE - 3].rstrip() + "..."


def _split_numbered(reply):
    answers, other, current = [], [], None
    for line in reply.splitlines():
        m = NUMBERED.match(line)
        if m:
            current = [int(m.group(1)), m.group(2).strip()]
            answers.append(current)
        elif current is not None and line.strip():
            current[1] = (current[1] + " " + line.strip()).strip()
        elif line.strip():
            other.append(line.strip())
    return [(n, t) for n, t in answers], "\n".join(other)


def _categories(decision):
    return CATEGORIES.get(decision, [decision])


def _values(result, decision):
    out = []
    for f in result["findings"]:
        if f["label"] == "confirmed" and f["category"] in _categories(decision) and f["quote"] and f["quote"] not in out:
            out.append(f["quote"])
    return out


def _estimate(result, decision):
    return any(f["label"] == "unclear" and f.get("decision") == decision and "limit or estimate" in f["title"] for f in result["findings"])


def _conflicting(result, decision):
    return any(f.get("conflict") and f.get("category") in _categories(decision) for f in result["findings"])


def _conflict_quotes(result, decision):
    return [f["quote"] for f in result["findings"] if f.get("conflict") and f.get("category") in _categories(decision) and f["quote"]]


def match_answers(reply, questions, rules):
    labels = {d["key"]: d["label"] for d in rules["decisions"]}
    open_decisions = {}
    for q in questions:
        if q["decision"] and q["decision"] not in open_decisions:
            open_decisions[q["decision"]] = q
    applied, unmatched, used = [], [], set()

    def add_unmatched(text, reason):
        text = _clip(text)
        if text and not any(u["text"] == text for u in unmatched):
            unmatched.append({"text": text, "reason": reason})

    def add_applied(decision, question, value, evidence):
        if decision in used:
            add_unmatched(evidence, "Another answer was already used for this question.")
            return
        used.add(decision)
        applied.append({"decision": decision, "question_id": question["id"], "label": labels.get(decision, decision),
                        "value": _clip(value), "evidence": _clip(evidence)})

    numbered, other = _split_numbered(reply)
    for number, text in numbered:
        if not text:
            continue
        if number < 1 or number > len(questions):
            add_unmatched(text, f"There is no question number {number}.")
            continue
        q = questions[number - 1]
        decision = q["decision"]
        if not decision:
            add_unmatched(text, "This question was added by you, so there is no brief field to update.")
            continue
        if DEFERRAL.search(text):
            add_unmatched(text, UNDECIDED)
            continue
        result = analyze(text, rules)
        if _conflicting(result, decision):
            add_unmatched(text, CONFLICT)
            continue
        values = _values(result, decision)
        if not values and _estimate(result, decision):
            add_unmatched(text, ESTIMATE)
        elif values:
            add_applied(decision, q, "; ".join(values), text)
        elif decision in FREE_TEXT:
            add_applied(decision, q, text, text)
        else:
            add_unmatched(text, f"No clear answer about \"{labels.get(decision, decision).lower()}\" was found.")

    free = other if numbered else reply
    if free.strip():
        result = analyze(free, rules)
        sentences = [s.strip() for s in SENTENCE_BREAK.split(free) if s.strip()]
        explained = set()

        def sentence_with(quote):
            return next((s for s in sentences if quote in s), None)

        for decision, q in open_decisions.items():
            if decision in used:
                continue
            if _conflicting(result, decision):
                for quote in _conflict_quotes(result, decision):
                    s = sentence_with(quote)
                    if s:
                        add_unmatched(s, CONFLICT)
                        explained.add(s)
                continue
            for quote in _values(result, decision):
                s = sentence_with(quote)
                if s is None or DEFERRAL.search(s):
                    continue
                add_applied(decision, q, quote, s)
                explained.add(s)
                break
        for f in result["findings"]:
            if f["label"] == "unclear" and f.get("decision") in open_decisions and f["decision"] not in used \
                    and "limit or estimate" in f["title"]:
                s = sentence_with(f["quote"])
                if s:
                    add_unmatched(s, ESTIMATE)
                    explained.add(s)
            elif f["label"] == "excluded" and f["quote"]:
                s = sentence_with(f["quote"])
                if s and s not in explained:
                    add_unmatched(s, "The client ruled this out. Add it to the brief yourself if it matters.")
                    explained.add(s)
        for s in sentences:
            if s in explained or GREETING.match(s) or len(s.split()) < 4:
                continue
            add_unmatched(s, UNDECIDED if DEFERRAL.search(s) else "Could not tell which question this answers.")
    return {"applied": applied, "unmatched": unmatched}
