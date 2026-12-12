import os
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, field_validator
from . import db
from .engine import analyze

MAX_CHARS = 6000


@asynccontextmanager
async def lifespan(app):
    db.init_db()
    db.load_rules(max_age=0)
    yield


app = FastAPI(title="BriefReady API", version="0.2.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=os.environ.get("ALLOWED_ORIGINS", "http://localhost:5173").split(","),
                   allow_methods=["GET", "POST"], allow_headers=["Content-Type"])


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


@app.get("/api/health")
def health():
    db.load_rules()
    return {"status": "ok", "rules_from": db.source()}


@app.post("/api/analyze")
def analyze_request(body: AnalyzeIn):
    return analyze(body.text, db.load_rules())


@app.get("/api/samples")
def samples():
    return db.load_rules()["samples"]


@app.post("/api/feedback")
def feedback(body: FeedbackIn):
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
