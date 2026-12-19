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
| POST | `/api/answers` | Matches a client reply against open decisions and returns updated brief data. |
| POST | `/api/briefs` | Saves a brief and returns its private random link token. |
| GET/PUT/DELETE | `/api/briefs/{token}` | Reopens, updates, or deletes a saved brief. |
| GET | `/api/samples` | Returns sample requests. |
| POST | `/api/feedback` | Saves a 1–5 rating and optional comment. |

Analysis requests must contain between 5 and 6,000 non-whitespace characters. Feedback comments are limited to 1,000 characters. Saved briefs are limited to 400 KB per record. API requests have in-memory per-IP rate limits; these reset when the process restarts and are not shared across multiple instances.

## Tests

From the backend directory, install pytest if needed with `pip install pytest`, then run:

```powershell
pytest
```

The Round 3 submission PDF is at `output/pdf/BriefReady_Round_3_Submission.pdf`. To rebuild it after editing the submission details, install PyMuPDF with `pip install pymupdf` and run `python tools/build_submission_pdf.py` from the repository root.

## Current limitations

- The analysis rules are designed for English and may miss unusual phrasing; users should review the results.
- Uploads are limited to 10 MB. Scanned PDFs containing only images are not OCR processed.
- Rules are English-focused and deterministic. Client replies are matched by decision terms, recognizable dates and amounts, and should be reviewed by the user.
- Dates are extracted from text but are not checked for feasibility.
- Private links are bearer links: there are no user accounts, ownership recovery, or password protection. Anyone with the URL can access that brief.

## Round 3 improvements delivered

1. Excluded items and conflict review: explicit exclusions are separated, conflicting budgets and dates remain unresolved, and a simple project with several features triggers a scope question.
2. Client answer tracking: pasted replies are matched to open decision categories and quoted in updated findings and brief fields. Review matches before relying on them.
3. Save, reopen, update, and delete: briefs are stored in PostgreSQL (or local SQLite for development) behind an unguessable private link; records store only a hash of the link token.

## Testing details

- Backend: `pytest -q` — 31 tests passed, including validation, rule behavior, conflict/exclusion checks, reply matching, and saved brief CRUD.
- Frontend: `npm run build` — production build completed successfully and generated the static assets served by FastAPI.
- API main journey was exercised with FastAPI's test client. Browser-based end-to-end interaction was not verified in the development environment; test the deployed or local browser flow before judging.

## Roadmap

- Before submission: commit and deploy this tested revision, then manually verify the deployed browser flows for analysis, saving, reopening by link, editing, exports, and deletion. The local browser test was blocked by the development environment's loopback access policy.
- Later: add authenticated ownership and recovery, richer reply matching with user-confirmed field mapping, OCR for scanned documents, and feasibility checks for dates and budgets.
- Keep the rules catalog testable with regression examples before expanding supported language coverage.

## Team contributions

- Pranava Sharanya Bhattu: backend and database work, including the FastAPI API, Python analysis rules, PostgreSQL schema and seed data, validation, tests, and deployment configuration.
- Kommu Santosh Kumar: frontend and research work, including the React interface, styling, document upload and export flows, research, and user testing.
