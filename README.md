# BriefReady

BriefReady turns a client’s project request into a reviewable scope. It identifies details that are confirmed, unclear, or missing, then prepares an editable brief, a deliverables checklist, and prioritized questions for the client.

Live demo: https://briefready-rgat.onrender.com/

## What it does

- Accepts pasted request text or PDF, Word (.docx), and text (.txt) files.
- Separates confirmed, unclear, missing, and explicitly excluded details, with conflict questions for incompatible dates, budgets, and scope.
- Produces an editable brief, checklist, and prioritized client questions.
- Accepts a pasted client reply and updates matching open decisions with quoted answers.
- Saves a brief under a private random link; the link can reopen, update, or delete the saved brief.
- Exports the complete analysis as PDF, Word (.docx), or plain text (.txt).
- Collects an optional rating and comment as feedback.

BriefReady uses deterministic rules rather than a generative AI model. Request text is not stored by analysis. A brief is stored only after the user chooses Save brief; its opaque random link is the access control, so anyone with that link can view and edit it. Feedback is stored separately.

## Stack and architecture

- Frontend: React 18, Vite, JavaScript, and CSS.
- Backend: Python 3.12, FastAPI, Uvicorn, and Pydantic.
- Database: PostgreSQL through psycopg stores the rule catalog, sample requests, feedback, and saved briefs.
- Local fallback: Built-in seeded rules are used if PostgreSQL is not configured or unavailable. Saved briefs and feedback use local SQLite when `DATABASE_URL` is unset.
- File handling and exports: PDF and Word uploads are parsed in the browser with pdf.js and Mammoth. PDF, Word, and text exports are generated in the browser.
- Hosting: The FastAPI service serves the built React application and the API. Render configuration is in `render.yaml`.

The browser extracts text from supported documents and sends the text to FastAPI. The Python rules engine checks the request against seeded language and project-decision rules, then returns structured findings and draft scope data. For client replies, rule-based matching checks open decisions and answer wording; it does not use an AI model. Saved records contain the original request and editable analysis data only after the user saves. Database tokens are stored as SHA-256 hashes.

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
| POST | `/api/answers` | Body `{ reply, questions }`. Matches the client's reply to the open questions and returns `applied` answers (with the reply's wording as evidence) and `unmatched` answers for the user to review. |
| POST | `/api/briefs` | Saves a brief and returns its private random link token. |
| GET/PUT/DELETE | `/api/briefs/{token}` | Reopens, updates, or deletes a saved brief. |
| GET | `/api/samples` | Returns sample requests. |
| POST | `/api/feedback` | Saves a 1–5 rating and optional comment. |

Analysis requests must contain between 5 and 6,000 non-whitespace characters. Feedback comments are limited to 1,000 characters. Saved briefs are limited to 400 KB per record. Saved briefs must contain exactly `analysis`, `brief`, `checklist`, `questions` and `unmatched`, with bounded list sizes. API requests have in-memory per-IP rate limits; these reset when the process restarts and are not shared across multiple instances. On Render the `FORWARDED_ALLOW_IPS=*` environment variable is required so the limits apply to each visitor's own IP and not to the shared proxy address.

## Tests

From the backend directory, install pytest if needed with `pip install pytest`, then run:

```powershell
pytest
```
