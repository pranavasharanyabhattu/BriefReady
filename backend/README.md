# BriefReady

Paste a vague project request and get a draft brief. The review separates what the client
**confirmed** from what is **unclear** and what is **missing**, quotes the client's own words,
and produces an editable brief, a deliverables checklist and a prioritised list of questions
to send back. The request can be pasted or uploaded as a PDF, Word (.docx) or text file. Built by Team Hello World for the TryHackingMe hackathon (Round 2).

## How it works

1. The React frontend sends the pasted text to `POST /api/analyze`.
2. A rule-based Python engine (`backend/app/engine.py`) finds deliverables, quantities, dates, budget,
   features, responsibilities and platform words, and remembers where in the text each one was found.
3. Vague words (for example "modern", "ASAP") and the decision checklist are read from PostgreSQL
   (tables `vague_terms`, `decision_items`). If the database is not reachable the same rules are
   loaded from `backend/app/seed.py`, so the review still works.
4. The API returns findings, a brief, a checklist and questions. Only details the client actually wrote are
   marked Confirmed. Everything else says "To be confirmed".
5. The user edits the result and copies it, or exports everything as text, Markdown, Word (.docx) or PDF.
   File upload and the Word export run in the browser and are loaded only when used.

The integrated frontend is the step-based review UI from the HACKATHON project, wired to this FastAPI analysis endpoint. Request text and edits remain in page memory; the only browser preference saved is the selected color theme. The analysis endpoint does not save request text. Feedback is stored in PostgreSQL when `DATABASE_URL` is configured. Without it, the local app stores feedback in an ignored SQLite file under `backend/`. The numerical clarity score from the standalone frontend was removed because it was not part of the agreed product rules and could imply unsupported precision.

The integrated brief contains the same 13 fields returned by the analysis engine. Example requests load from `GET /api/samples`, with bundled examples available if the service cannot be reached. A rating and optional comment form posts only feedback to `POST /api/feedback`. With `DATABASE_URL` configured, feedback is saved to PostgreSQL and an unavailable database produces a clear error. Without `DATABASE_URL`, feedback is saved locally to `backend/feedback.sqlite3`; this local file is ignored by Git. The Render Blueprint supplies PostgreSQL for deployment.

There is no generative AI in the analysis, so nothing is invented. The same text always gives the same result.

## Folder structure

```
backend/
  app/engine.py      analysis rules
  app/seed.py        built-in vague words, decision checklist, sample requests
  app/db.py          PostgreSQL access (optional, with fallback)
  app/main.py        FastAPI app, serves the built frontend
  app/static/        built React app (output of `npm run build`)
  tests/             pytest tests for the engine and the API (24 tests)
frontend/            Integrated React (Vite) source
render.yaml          optional Render blueprint
```

## Run locally

Backend (Python 3.12, PowerShell):

```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
uvicorn app.main:app --reload --port 8000
```

Analysis uses built-in rules when PostgreSQL is not configured. For a hosted service, configure a reachable PostgreSQL database in `DATABASE_URL`; without that variable, the app uses a local SQLite feedback file.

Frontend (install dependencies, then build the integrated UI into `backend/app/static`):

```powershell
cd frontend
npm install
npm run dev
npm run build
```

Open http://localhost:8000 after running the backend. API docs: http://localhost:8000/docs

## Tests

```bash
cd backend
pytest
```

## Deploy on Render

The repository root includes `render.yaml` for a single FastAPI web service and a PostgreSQL database. The service serves the prebuilt frontend from `backend/app/static`. Connect the repository to Render and create a Blueprint from the root `render.yaml`; Render will set `DATABASE_URL` from the database resource. Check `/api/health` after deployment.

The Blueprint uses Render's Free web and Postgres plans for a short-lived demo. Free web services can sleep when idle, and free Postgres databases expire after 30 days. For a longer-lived deployment, choose appropriate paid plans and review the provider's current limits before provisioning.

## API

| Endpoint | Purpose |
| --- | --- |
| `POST /api/analyze` | body `{ "text": "..." }`, returns findings, brief, checklist, questions |
| `GET /api/samples` | example requests |
| `POST /api/feedback` | stores feedback in PostgreSQL or the local SQLite fallback |
| `GET /api/health` | status and where the rules were loaded from |

## Team contributions

| Member | Reported Round 2 contribution |
| --- | --- |
| Pranava Sharanya Bhattu, backend and database | FastAPI endpoints, analysis rules, PostgreSQL schema and seed data, validation, backend tests, and deployment configuration. |
| Kommu Santosh Kumar, frontend and research | Initial frontend prototype and feature ideas, React interface and CSS, upload and export work, research and testing coordination, and submission documents. |
| Shared | Sample requests, product scope, integration review, documentation, and demo preparation. |

These role summaries reflect the team-declared contributions in its Round 2 report and should be checked by both members. This repository starts from an integrated source snapshot; earlier per-person commit history was not preserved. Current commits therefore do not show each member's individual authorship. Keep future commits under the actual contributor's account and do not misattribute past commits.

## Tools and AI assistance (disclosure)

Frameworks and libraries: React, Vite, FastAPI, Uvicorn, Pydantic, psycopg, pytest, pdfjs-dist (read PDFs), mammoth (read .docx), docx (write .docx), jspdf (PDF export), html2canvas (PDF rendering), and lucide-react (icons). There is no component UI library.

AI assistance disclosure: Claude was used for planning, code and documents, as stated in the team's Round 2 report. OpenAI Codex was also used to review the supplied projects against the brief, connect the HACKATHON frontend to the BriefReady API, align the brief with the 13 backend fields, load samples from the API, add feedback UI, build the frontend, and prepare integration and submission updates. The team must disclose both tools and verify that this description follows event rules.
