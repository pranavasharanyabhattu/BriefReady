# BriefReady Backend

For the complete project overview, frontend setup, architecture, deployment instructions, limitations, and team contributions, see the [root README](../README.md).

## Run the API locally

From this directory, using Python 3.12 or later:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The API is available at `http://localhost:8000`. Interactive API documentation is at `http://localhost:8000/docs`.

## Data behavior

- `POST /api/analyze` validates request text and returns rule-based findings, brief fields, checklist items, and questions. Request text is not saved.
- `POST /api/answers` matches a client reply to open decisions and returns the updated review data.
- `POST /api/briefs` stores a user-saved brief and returns a private random link. `GET`, `PUT`, and `DELETE /api/briefs/{token}` reopen, update, and remove it.
- Rules and sample requests load from PostgreSQL when available, with built-in seeded rules as a fallback.
- Feedback and saved briefs use PostgreSQL when `DATABASE_URL` is configured. Without it, they use local SQLite files.
- Requests are rate limited in memory per client IP. Limits reset on process restart and are not shared across multiple service instances.
- `GET /api/health` reports service health and the active rule source.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Health and rule-source status |
| POST | `/api/analyze` | Analyze project request text |
| GET | `/api/samples` | Load sample requests |
| POST | `/api/feedback` | Save a rating and optional comment |

## Tests

Install pytest if needed, then run from this directory:

```powershell
pip install pytest
pytest
```
