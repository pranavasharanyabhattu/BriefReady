# BriefReady

BriefReady turns a client’s project request into a reviewable scope. It identifies details that are confirmed, unclear, or missing, then prepares an editable brief, a deliverables checklist, and prioritized questions for the client.

Live demo: https://briefready-rgat.onrender.com/

## What it does

- Accepts pasted request text or PDF, Word (.docx), and text (.txt) files.
- Quotes request wording for confirmed and unclear findings; missing items remain marked for confirmation.
- Produces an editable brief, checklist, and prioritized client questions.
- Exports the complete analysis as PDF, Word (.docx), or plain text (.txt).
- Collects an optional rating and comment as feedback.

BriefReady uses deterministic rules rather than a generative AI model. Request text is processed for analysis and is not stored. Feedback is the only user-submitted content saved by the backend.

## Stack and architecture

- Frontend: React 18, Vite, JavaScript, and CSS.
- Backend: Python 3.12, FastAPI, Uvicorn, and Pydantic.
- Database: PostgreSQL through psycopg. PostgreSQL stores the rule catalog, sample requests, and feedback.
- Local fallback: Built-in seeded rules are used if PostgreSQL is not configured or its rules cannot be loaded. If `DATABASE_URL` is unset, feedback is stored in a local SQLite file.
- File handling and exports: PDF and Word uploads are parsed in the browser with pdf.js and Mammoth. PDF, Word, and text exports are generated in the browser.
- Hosting: The FastAPI service serves the built React application and the API. Render configuration is in `render.yaml`.

The browser extracts text from supported documents and sends the text to the FastAPI analysis endpoint. The Python rules engine checks the request against seeded vague-term and project-decision rules, then returns structured findings and draft scope data. The frontend presents the results and lets the user edit the brief, checklist, and questions before exporting. Unknown details remain explicitly marked for client confirmation.

## Run locally

Requires Python 3.12 or later and Node.js with npm.

In PowerShell, start the backend:

```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

In a second PowerShell window, start the frontend development server:

```powershell
cd frontend
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies API requests to the backend at http://localhost:8000. The API health endpoint is http://localhost:8000/api/health and the interactive API docs are at http://localhost:8000/docs.

To build the frontend into the static directory served by FastAPI:

```powershell
cd frontend
npm ci
npm run build
```

The Vite build output goes to `backend/app/static`. Commit both the frontend source changes and the rebuilt static files so the deployed service serves the latest UI.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Reports service health and the source of the loaded rules. |
| POST | `/api/analyze` | Analyzes request text and returns findings, brief fields, checklist items, and questions. |
| GET | `/api/samples` | Returns sample requests. |
| POST | `/api/feedback` | Saves a 1–5 rating and optional comment. |

Analysis requests must contain between 5 and 6,000 non-whitespace characters. Feedback comments are limited to 1,000 characters.

## Tests

From the backend directory, install pytest if needed with `pip install pytest`, then run:

```powershell
pytest
```

## Current limitations

- The analysis rules are designed for English and may miss unusual phrasing; users should review the results.
- Uploads are limited to 10 MB. Scanned PDFs containing only images are not OCR processed.
- Dates are extracted from text but are not checked for feasibility.
- User accounts, saving and reopening briefs, and updating briefs from client replies are not implemented.

## Team contributions

- Pranava Sharanya Bhattu: backend and database work, including the FastAPI API, Python analysis rules, PostgreSQL schema and seed data, validation, tests, and deployment configuration.
- Kommu Santosh Kumar: frontend and research work, including the React interface, styling, document upload and export flows, research, and user testing.
