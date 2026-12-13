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
- Rules and sample requests load from PostgreSQL when available, with built-in seeded rules as a fallback.
- Feedback is saved to PostgreSQL when `DATABASE_URL` is configured. Without `DATABASE_URL`, feedback is saved to a local SQLite file.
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