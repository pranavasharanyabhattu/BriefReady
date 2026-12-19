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
from .engine import analyze
from .answers import match_answers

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


class OpenQuestion(BaseModel):
    id: str = Field(max_length=40)
    decision: str | None = Field(default=None, max_length=40)
    text: str = Field(default="", max_length=800)


class AnswersIn(BaseModel):
    reply: str = Field(min_length=1, max_length=MAX_CHARS)
    questions: list[OpenQuestion] = Field(default_factory=list, max_length=40)

    @field_validator("reply")
    @classmethod
    def reply_not_blank(cls, v):
        if not v.strip():
            raise ValueError("Paste the client's answer first.")
        return v


class BriefPayload(BaseModel):
    model_config = {"extra": "forbid"}
    analysis: dict
    brief: dict
    checklist: list = Field(default_factory=list, max_length=300)
    questions: list = Field(default_factory=list, max_length=60)
    unmatched: list = Field(default_factory=list, max_length=60)


class BriefIn(BaseModel):
    payload: BriefPayload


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
    return match_answers(body.reply, [q.model_dump() for q in body.questions], db.load_rules())


@app.post("/api/briefs")
def create_brief(body: BriefIn, request: Request):
    _rate_limit(request, "save", 10)
    encoded = body.model_dump_json()
    if len(encoded.encode("utf-8")) > MAX_SAVED_BYTES:
        raise HTTPException(status_code=413, detail="This brief is too large to save.")
    try:
        token = db.save_brief(body.payload.model_dump())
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
        if not db.update_brief(token, body.payload.model_dump()):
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
