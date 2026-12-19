import os
import re
import threading
import time
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from . import db
from .engine import analyze, DATE_PATTERNS, BUDGET_PATTERNS, QUANTITY

MAX_CHARS = 6000
MAX_SAVED_BYTES = 400000
_limits = {}
_limits_lock = threading.Lock()


def _rate_limit(request, bucket, limit=30, window=60):
    now = time.monotonic()
    host = request.client.host if request.client else "unknown"
    key = (host, bucket)
    with _limits_lock:
        if len(_limits) > 2048:
            _limits.clear()
        hits = [at for at in _limits.get(key, []) if now - at < window]
        if len(hits) >= limit:
            raise HTTPException(status_code=429, detail="Too many requests. Please wait a minute and try again.")
        hits.append(now)
        _limits[key] = hits


@asynccontextmanager
async def lifespan(app):
    db.init_db()
    db.load_rules(max_age=0)
    yield


app = FastAPI(title="BriefReady API", version="0.2.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["GET", "POST", "PUT", "DELETE"], allow_headers=["Content-Type"])


class AnalyzeIn(BaseModel):
    text: str = Field(min_length=1, max_length=MAX_CHARS)

    @field_validator("text")
    @classmethod
    def not_blank(cls, v):
        if len(v.strip()) < 5:
            raise ValueError("Please paste a request of at least a few words.")
        return v


class FeedbackIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=1000)


class BriefIn(BaseModel):
    payload: dict


class AnswersIn(BaseModel):
    original: str = Field(min_length=5, max_length=MAX_CHARS)
    reply: str = Field(min_length=1, max_length=MAX_CHARS)

    @field_validator("original")
    @classmethod
    def original_not_blank(cls, v):
        if len(v.strip()) < 5:
            raise ValueError("The original request is too short to update.")
        return v

    @field_validator("reply")
    @classmethod
    def reply_not_blank(cls, v):
        if not v.strip():
            raise ValueError("Paste the client's answer first.")
        return v


@app.get("/api/health")
def health():
    db.load_rules()
    return {"status": "ok", "rules_from": db.source()}


@app.post("/api/analyze")
def analyze_request(body: AnalyzeIn, request: Request):
    _rate_limit(request, "analyze", 30)
    return analyze(body.text, db.load_rules())


@app.post("/api/answers")
def analyze_answers(body: AnswersIn, request: Request):
    _rate_limit(request, "answers", 20)
    result = analyze(body.original, db.load_rules())
    sentences = [part.strip() for part in re.split(r"[\n.!?;]+", body.reply) if part.strip()]
    numbered = {}
    for line in body.reply.splitlines():
        match = re.match(r"\s*(\d+)\s*[.)]\s*(.+)", line)
        if match:
            numbered[int(match.group(1))] = match.group(2).strip()
    matched = {}
    stop = {"what", "which", "please", "could", "would", "should", "your", "you", "the", "for", "this", "that", "have", "need", "want", "confirm", "clarify", "project", "client", "much", "many", "does", "will", "can", "and", "from", "with", "about", "into", "them", "their", "our", "are", "is", "it"}
    semantic = {
        "budget": {"budget", "price", "cost", "rupees", "inr", "usd", "dollar", "dollars"},
        "deadline": {"deadline", "date", "deliver", "delivery", "days", "weeks", "months", "tomorrow", "today"},
        "pages": {"pages", "screens", "sections", "slides"},
        "quantity": {"quantity", "number", "amount", "products", "posts", "videos", "users", "languages"},
        "features": {"feature", "features", "function", "functions", "include", "included", "exclude", "login", "payment", "search", "booking", "form"},
        "content": {"content", "copy", "text", "photos", "images", "logo", "provide", "create"},
        "reference": {"style", "reference", "design", "inspired", "colors", "colours"},
        "done": {"acceptance", "success", "complete", "finished", "approved"},
        "hosting": {"hosting", "domain", "maintenance", "server", "deployment"},
        "audience": {"audience", "customers", "students", "users", "visitors", "patients"},
        "platform": {"platform", "technology", "tech", "wordpress", "react", "python", "android", "ios"},
        "revisions": {"revision", "revisions", "round", "rounds", "changes", "edits"},
        "deliverable": {"website", "websites", "app", "application", "logo", "poster", "brochure", "video", "design"},
    }
    for question_index, question in enumerate(result["questions"], 1):
        key = question.get("decision")
        if not key:
            continue
        numbered_answer = numbered.get(question_index)
        if numbered_answer and not re.search(r"\b(?:maybe|perhaps|not sure|undecided|haven't decided|have not decided|to be confirmed|not yet)\b", numbered_answer, re.I):
            matched[key] = numbered_answer
            continue
        q_words = {w.lower() for w in re.findall(r"[a-zA-Z]{3,}", question["text"])} - stop
        accepted = semantic.get(key, set()) | q_words
        for sentence in sentences:
            words = {w.lower() for w in re.findall(r"[a-zA-Z]{3,}", sentence)}
            if re.search(r"\b(?:maybe|perhaps|not sure|undecided|haven't decided|have not decided|to be confirmed|not yet)\b", sentence, re.I):
                continue
            inferred = (key == "deadline" and any(pattern.search(sentence) for pattern in DATE_PATTERNS)) or \
                (key == "budget" and (any(pattern.search(sentence) for pattern in BUDGET_PATTERNS) or re.search(r"[$₹€£]\s?\d|\d[\d,.]*\s?(?:rupees|inr|usd)", sentence, re.I))) or \
                (key in ("pages", "quantity", "revisions") and bool(QUANTITY.search(sentence)))
            if accepted & words or inferred:
                matched[key] = sentence
                break
    brief_names = {"deliverable": "project", "pages": "scope", "quantity": "scope", "features": "features", "deadline": "deadline", "budget": "budget", "content": "content", "reference": "reference", "done": "done", "hosting": "hosting", "audience": "audience", "platform": "platform", "revisions": "revisions"}
    for key, quote in matched.items():
        field_key = brief_names.get(key)
        field = next((item for item in result["brief"] if item["key"] == field_key), None)
        if field:
            prior = "" if field["value"] == "To be confirmed" else field["value"]
            field["value"] = "; ".join(value for value in (prior, f"Client confirmed: {quote}") if value)
            field["status"] = "confirmed"
            field["note"] = "Updated from the client's reply."
        result["findings"] = [item for item in result["findings"] if item.get("decision") != key]
        result["findings"].append({"id": "", "label": "confirmed", "category": key, "title": f"Client answer: {key}", "start": None, "end": None, "quote": quote, "reason": "Matched to an open decision from the client's reply.", "decision": key, "answer": True})
        result["questions"] = [item for item in result["questions"] if item.get("decision") != key]
        result["checklist"] = [item for item in result["checklist"] if not (item["kind"] == "tbc" and key in item["text"].lower())]
        result["checklist"].append({"text": f"Client confirmed: {quote}", "kind": "confirmed"})
    for index, finding in enumerate(result["findings"], 1):
        finding["id"] = f"f{index}"
    result["counts"] = {label: sum(item["label"] == label for item in result["findings"]) for label in ("confirmed", "unclear", "missing", "excluded")}
    return result


@app.post("/api/briefs")
def create_brief(body: BriefIn, request: Request):
    _rate_limit(request, "save", 10)
    encoded = body.model_dump_json()
    if len(encoded.encode("utf-8")) > MAX_SAVED_BYTES:
        raise HTTPException(status_code=413, detail="This brief is too large to save.")
    try:
        token = db.save_brief(body.payload)
        return {"token": token}
    except Exception:
        raise HTTPException(status_code=503, detail="Brief could not be saved. Check the database and try again.")


@app.get("/api/briefs/{token}")
def read_brief(token: str, request: Request):
    _rate_limit(request, "read", 60)
    if not re.fullmatch(r"[A-Za-z0-9_-]{40,50}", token):
        raise HTTPException(status_code=404, detail="Saved brief not found.")
    try:
        payload = db.get_brief(token)
    except Exception:
        raise HTTPException(status_code=503, detail="Saved brief could not be loaded right now.")
    if payload is None:
        raise HTTPException(status_code=404, detail="Saved brief not found. The link may have been deleted.")
    return payload


@app.put("/api/briefs/{token}")
def update_saved_brief(token: str, body: BriefIn, request: Request):
    _rate_limit(request, "update", 30)
    if not re.fullmatch(r"[A-Za-z0-9_-]{40,50}", token):
        raise HTTPException(status_code=404, detail="Saved brief not found.")
    if len(body.model_dump_json().encode("utf-8")) > MAX_SAVED_BYTES:
        raise HTTPException(status_code=413, detail="This brief is too large to save.")
    try:
        if not db.update_brief(token, body.payload):
            raise HTTPException(status_code=404, detail="Saved brief not found.")
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=503, detail="Brief could not be updated right now.")
    return {"saved": True}


@app.delete("/api/briefs/{token}")
def remove_brief(token: str, request: Request):
    _rate_limit(request, "delete", 10)
    if not re.fullmatch(r"[A-Za-z0-9_-]{40,50}", token):
        raise HTTPException(status_code=404, detail="Saved brief not found.")
    try:
        deleted = db.delete_brief(token)
    except Exception:
        raise HTTPException(status_code=503, detail="Brief could not be deleted right now.")
    if not deleted:
        raise HTTPException(status_code=404, detail="Saved brief not found.")
    return {"deleted": True}


@app.get("/api/samples")
def samples():
    return db.load_rules()["samples"]


@app.post("/api/feedback")
def feedback(body: FeedbackIn, request: Request):
    _rate_limit(request, "feedback", 10)
    try:
        ok = db.save_feedback(body.rating, body.comment.strip())
    except Exception:
        ok = False
    if not ok:
        raise HTTPException(status_code=503, detail="Feedback cannot be saved right now.")
    return {"saved": True}


STATIC_DIR = os.path.join(os.path.dirname(__file__), "static")
if os.path.isdir(STATIC_DIR):
    app.mount("/", StaticFiles(directory=STATIC_DIR, html=True), name="static")
