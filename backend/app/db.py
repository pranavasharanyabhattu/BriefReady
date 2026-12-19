import os
import sqlite3
import time
import hashlib
import json
import secrets
import psycopg
from . import seed

SCHEMA = """
create table if not exists vague_terms (
    id serial primary key,
    term text not null unique,
    category text not null,
    why_unclear text not null,
    question text not null
);
create table if not exists decision_items (
    id serial primary key,
    key text not null unique,
    label text not null,
    question text not null,
    why text not null,
    priority int not null,
    applies_to text not null
);
create table if not exists sample_requests (
    id serial primary key,
    title text not null unique,
    body text not null
);
create table if not exists feedback (
    id serial primary key,
    rating int not null check (rating between 1 and 5),
    comment text not null default '',
    created_at timestamptz not null default now()
);
create table if not exists saved_briefs (
    token_hash text primary key,
    payload jsonb not null,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);
"""

_cache = {"rules": None, "at": 0.0, "source": "built-in"}


def _connect():
    url = os.environ.get("DATABASE_URL")
    if not url:
        return None
    return psycopg.connect(url, connect_timeout=5)


def builtin_rules():
    return {
        "vague_terms": [{"term": t, "category": c, "why_unclear": w, "question": q} for t, c, w, q in seed.VAGUE_TERMS],
        "decisions": [{"key": k, "label": l, "question": q, "why": w, "priority": p, "applies_to": a}
                      for k, l, q, w, p, a in seed.DECISIONS],
        "samples": [{"title": t, "text": b} for t, b in seed.SAMPLES],
    }


def init_db():
    try:
        conn = _connect()
        if conn is None:
            return False
        with conn, conn.cursor() as cur:
            cur.execute(SCHEMA)
            cur.execute("select count(*) from vague_terms")
            if cur.fetchone()[0] == 0:
                cur.executemany("insert into vague_terms (term, category, why_unclear, question) values (%s,%s,%s,%s) on conflict do nothing",
                                seed.VAGUE_TERMS)
            cur.execute("select count(*) from decision_items")
            if cur.fetchone()[0] == 0:
                cur.executemany("insert into decision_items (key, label, question, why, priority, applies_to) values (%s,%s,%s,%s,%s,%s) on conflict do nothing",
                                seed.DECISIONS)
            cur.execute("select count(*) from sample_requests")
            if cur.fetchone()[0] == 0:
                cur.executemany("insert into sample_requests (title, body) values (%s,%s) on conflict do nothing", seed.SAMPLES)
        conn.close()
        return True
    except Exception as exc:
        print("Database not available, using built-in rules:", exc)
        return False


def load_rules(max_age=60):
    now = time.time()
    if _cache["rules"] is not None and now - _cache["at"] < max_age:
        return _cache["rules"]
    rules, source = builtin_rules(), "built-in"
    try:
        conn = _connect()
        if conn is not None:
            with conn, conn.cursor() as cur:
                cur.execute("select term, category, why_unclear, question from vague_terms")
                terms = [{"term": a, "category": b, "why_unclear": c, "question": d} for a, b, c, d in cur.fetchall()]
                cur.execute("select key, label, question, why, priority, applies_to from decision_items order by priority, id")
                decisions = [{"key": a, "label": b, "question": c, "why": d, "priority": e, "applies_to": f}
                             for a, b, c, d, e, f in cur.fetchall()]
                cur.execute("select title, body from sample_requests order by id")
                samples = [{"title": a, "text": b} for a, b in cur.fetchall()]
            conn.close()
            if terms and decisions:
                rules = {"vague_terms": terms, "decisions": decisions, "samples": samples or rules["samples"]}
                source = "postgresql"
    except Exception as exc:
        print("Could not read rules from PostgreSQL, using built-in rules:", exc)
    _cache.update(rules=rules, at=now, source=source)
    return rules


def source():
    return _cache["source"]


def _save_local_feedback(rating, comment):
    path = os.environ.get("BRIEFREADY_FEEDBACK_DB")
    if not path:
        path = os.path.join(os.path.dirname(os.path.dirname(__file__)), "feedback.sqlite3")
    try:
        os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
        conn = sqlite3.connect(path, timeout=5)
        try:
            with conn:
                conn.execute("create table if not exists feedback (id integer primary key autoincrement, rating integer not null check (rating between 1 and 5), comment text not null default '', created_at text not null default current_timestamp)")
                conn.execute("insert into feedback (rating, comment) values (?, ?)", (rating, comment))
            return True
        finally:
            conn.close()
    except (OSError, sqlite3.Error):
        return False


def save_feedback(rating, comment):
    if not os.environ.get("DATABASE_URL"):
        return _save_local_feedback(rating, comment)
    conn = _connect()
    if conn is None:
        return False
    try:
        with conn, conn.cursor() as cur:
            cur.execute("insert into feedback (rating, comment) values (%s, %s)", (rating, comment))
        return True
    finally:
        conn.close()


def _local_db_path():
    return os.environ.get("BRIEFREADY_DATA_DB", os.path.join(os.path.dirname(os.path.dirname(__file__)), "briefready.sqlite3"))


def _token_hash(token):
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def save_brief(payload):
    token = secrets.token_urlsafe(32)
    digest = _token_hash(token)
    encoded = json.dumps(payload, ensure_ascii=False)
    if os.environ.get("DATABASE_URL"):
        conn = _connect()
        if conn is None:
            raise RuntimeError("Database unavailable")
        try:
            with conn, conn.cursor() as cur:
                cur.execute("insert into saved_briefs (token_hash, payload) values (%s, %s::jsonb)", (digest, encoded))
        finally:
            conn.close()
    else:
        conn = sqlite3.connect(_local_db_path(), timeout=5)
        try:
            with conn:
                conn.execute("create table if not exists saved_briefs (token_hash text primary key, payload text not null, created_at text not null default current_timestamp, updated_at text not null default current_timestamp)")
                conn.execute("insert into saved_briefs (token_hash, payload) values (?, ?)", (digest, encoded))
        finally:
            conn.close()
    return token


def get_brief(token):
    digest = _token_hash(token)
    if os.environ.get("DATABASE_URL"):
        conn = _connect()
        if conn is None:
            raise RuntimeError("Database unavailable")
        try:
            with conn, conn.cursor() as cur:
                cur.execute("select payload from saved_briefs where token_hash = %s", (digest,))
                row = cur.fetchone()
                return row[0] if row else None
        finally:
            conn.close()
    conn = sqlite3.connect(_local_db_path(), timeout=5)
    try:
        conn.execute("create table if not exists saved_briefs (token_hash text primary key, payload text not null, created_at text not null default current_timestamp, updated_at text not null default current_timestamp)")
        row = conn.execute("select payload from saved_briefs where token_hash = ?", (digest,)).fetchone()
        return json.loads(row[0]) if row else None
    finally:
        conn.close()


def update_brief(token, payload):
    digest = _token_hash(token)
    encoded = json.dumps(payload, ensure_ascii=False)
    if os.environ.get("DATABASE_URL"):
        conn = _connect()
        if conn is None:
            raise RuntimeError("Database unavailable")
        try:
            with conn, conn.cursor() as cur:
                cur.execute("update saved_briefs set payload = %s::jsonb, updated_at = now() where token_hash = %s", (encoded, digest))
                return cur.rowcount > 0
        finally:
            conn.close()
    conn = sqlite3.connect(_local_db_path(), timeout=5)
    try:
        conn.execute("create table if not exists saved_briefs (token_hash text primary key, payload text not null, created_at text not null default current_timestamp, updated_at text not null default current_timestamp)")
        with conn:
            cur = conn.execute("update saved_briefs set payload = ?, updated_at = current_timestamp where token_hash = ?", (encoded, digest))
        return cur.rowcount > 0
    finally:
        conn.close()


def delete_brief(token):
    digest = _token_hash(token)
    if os.environ.get("DATABASE_URL"):
        conn = _connect()
        if conn is None:
            raise RuntimeError("Database unavailable")
        try:
            with conn, conn.cursor() as cur:
                cur.execute("delete from saved_briefs where token_hash = %s", (digest,))
                return cur.rowcount > 0
        finally:
            conn.close()
    conn = sqlite3.connect(_local_db_path(), timeout=5)
    try:
        conn.execute("create table if not exists saved_briefs (token_hash text primary key, payload text not null, created_at text not null default current_timestamp, updated_at text not null default current_timestamp)")
        with conn:
            cur = conn.execute("delete from saved_briefs where token_hash = ?", (digest,))
        return cur.rowcount > 0
    finally:
        conn.close()
