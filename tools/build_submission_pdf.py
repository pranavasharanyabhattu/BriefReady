import os
import fitz

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT = os.path.join(ROOT, "output", "pdf", "BriefReady_Round_3_Submission.pdf")
os.makedirs(os.path.dirname(OUTPUT), exist_ok=True)
document = fitz.open()
width, height = 595, 842
navy = (0.08, 0.14, 0.25)
blue = (0.29, 0.31, 0.91)
ink = (0.12, 0.16, 0.23)
muted = (0.36, 0.41, 0.49)
pale = (0.94, 0.95, 0.99)


def make_page(title, kicker):
    current = document.new_page(width=width, height=height)
    current.draw_rect(fitz.Rect(0, 0, width, 115), color=navy, fill=navy)
    current.insert_text((42, 38), "BRIEFREADY  /  ROUND 3", fontname="hebo", fontsize=10, color=(0.75, 0.79, 0.95))
    current.insert_textbox(fitz.Rect(42, 50, width - 42, 99), title, fontname="hebo", fontsize=24, color=(1, 1, 1), lineheight=1.05)
    current.insert_text((42, 137), kicker.upper(), fontname="hebo", fontsize=9, color=blue)
    current.draw_line((42, 151), (width - 42, 151), color=(0.84, 0.86, 0.91), width=1)
    current.draw_line((42, height - 43), (width - 42, height - 43), color=(0.84, 0.86, 0.91), width=0.7)
    current.insert_text((42, height - 25), "BriefReady | Team submission summary | 17 December 2026", fontname="helv", fontsize=8, color=muted)
    current.insert_text((width - 70, height - 25), f"{len(document):02d}", fontname="hebo", fontsize=8, color=muted)
    return current


def heading(current, y, text):
    current.insert_text((42, y), text, fontname="hebo", fontsize=13, color=navy)
    return y + 18


def paragraph(current, y, text, size=10, color=ink, x=42, box_width=None, gap=8):
    box_width = box_width or width - 84
    box = fitz.Rect(x, y, x + box_width, height - 58)
    remaining = current.insert_textbox(box, text, fontname="helv", fontsize=size, color=color, lineheight=1.35)
    if remaining < 0:
        raise ValueError(f"Page overflow near: {text[:60]}")
    used = box.height - remaining
    return y + used + gap


def bullet(current, y, text):
    current.draw_circle((50, y + 5), 2, color=blue, fill=blue)
    return paragraph(current, y, text, 10, ink, 62, width - 104, 7)


cover = document.new_page(width=width, height=height)
cover.draw_rect(fitz.Rect(0, 0, width, height), color=navy, fill=navy)
cover.draw_rect(fitz.Rect(42, 70, 51, 170), color=blue, fill=blue)
cover.insert_text((70, 96), "ROUND 3  /  PRODUCT SUBMISSION", fontname="hebo", fontsize=10, color=(0.76, 0.80, 0.98))
cover.insert_textbox(fitz.Rect(70, 126, 535, 225), "BriefReady", fontname="hebo", fontsize=40, color=(1, 1, 1))
cover.insert_textbox(fitz.Rect(70, 235, 500, 310), "From a client request to a scope people can review, question, and share.", fontname="helv", fontsize=19, color=(0.84, 0.88, 0.96), lineheight=1.25)
cover.draw_line((70, 345), (525, 345), color=(0.35, 0.41, 0.54), width=1)
cover.insert_text((70, 382), "Product link", fontname="hebo", fontsize=10, color=(0.73, 0.78, 0.94))
cover.insert_textbox(fitz.Rect(70, 393, 530, 418), "https://briefready-rgat.onrender.com/", fontname="helv", fontsize=11, color=(0.70, 0.79, 1))
cover.insert_link({"kind": fitz.LINK_URI, "from": fitz.Rect(70, 391, 440, 420), "uri": "https://briefready-rgat.onrender.com/"})
cover.insert_text((70, 448), "Source repository", fontname="hebo", fontsize=10, color=(0.73, 0.78, 0.94))
cover.insert_textbox(fitz.Rect(70, 459, 530, 484), "https://github.com/pranavasharanyabhattu/BriefReady", fontname="helv", fontsize=10, color=(0.70, 0.79, 1))
cover.insert_link({"kind": fitz.LINK_URI, "from": fitz.Rect(70, 457, 500, 487), "uri": "https://github.com/pranavasharanyabhattu/BriefReady"})
cover.insert_textbox(fitz.Rect(70, 535, 510, 620), "Submission note: this PDF describes the updated Round 3 source. The current Render deployment must be refreshed from the pushed revision before the link can be represented as the Round 3 build.", fontname="hebo", fontsize=12, color=(1, 0.82, 0.70), lineheight=1.35)
cover.insert_text((70, 790), "Prepared for the Round 3 judging submission | 17 December 2026", fontname="helv", fontsize=9, color=(0.73, 0.78, 0.94))

current = make_page("What the product does", "Product and completed features")
y = paragraph(current, 172, "BriefReady helps independent service providers and small teams turn an informal client request into a reviewable scope before estimating or starting work. It makes uncertainty visible instead of filling gaps with invented requirements.", 11)
y = heading(current, y + 8, "Main user journey")
for item in ["Paste a client request or upload PDF, DOCX, or TXT.", "Review quoted statements as Confirmed, Unclear, Missing, or Excluded. Conflicting dates, budgets, and broad scope receive clarification questions.", "Edit the draft brief, checklist, and client questions.", "Paste the client reply to update matching open decisions; review the quoted answer.", "Save the brief to get a private link that can reopen, update, or delete the record.", "Download the analysis as PDF, Word, or plain text; optionally submit a rating and comment."]:
    y = bullet(current, y, item)
y = heading(current, y + 8, "Completed feature list")
for item in ["Deterministic analysis with exact request quotes and missing-decision prompts.", "Editable project brief, checklist, and prioritized client questions.", "PDF, DOCX, and TXT uploads and exports.", "Feedback persistence using PostgreSQL or local SQLite.", "Private-link saved briefs with update and delete controls."]:
    y = bullet(current, y, item)

current = make_page("Technical architecture", "Stack, services, and implementation")
y = heading(current, 172, "Stack")
for item in ["React 18, Vite 6, JavaScript, CSS, and Lucide icons.", "Python 3.12, FastAPI, Uvicorn, and Pydantic validation.", "PostgreSQL via psycopg in Render; SQLite fallback for local saved data and feedback.", "pdf.js and Mammoth extract supported upload text in the browser; jsPDF and docx generate browser downloads."]:
    y = bullet(current, y, item)
y = heading(current, y + 10, "How the pieces fit")
y = paragraph(current, y, "The browser extracts text and calls the same-origin FastAPI API. A deterministic Python rule engine scans for decision categories, vague language, amounts, dates, exclusions, and contradictions. It returns structured findings, brief fields, checklist items, and questions. React presents the result and owns edits until the user saves. The FastAPI service serves the built frontend from backend/app/static.", 10)
y = heading(current, y + 10, "Data and API")
for item in ["GET /api/health and GET /api/samples provide health and examples.", "POST /api/analyze validates and analyzes up to 6,000 characters.", "POST /api/answers maps reply sentences to open decisions using decision terms and date, amount, and quantity patterns.", "POST /api/briefs and GET, PUT, DELETE /api/briefs/{token} implement saved-brief CRUD.", "POST /api/feedback persists an optional rating and comment.", "Brief tokens are random bearer links; only SHA-256 token hashes are stored. No account or password recovery exists."]:
    y = bullet(current, y, item)
y = heading(current, y + 10, "Reliability safeguards")
for item in ["Input length and rating validation, saved-record size limit, and user-facing API errors.", "Per-IP in-memory request limits; these reset on process restart and are not shared between instances.", "PostgreSQL failures fall back to built-in rules; local development uses SQLite for saved records and feedback."]:
    y = bullet(current, y, item)

current = make_page("Round 3 improvements", "Exactly the three Round 2 commitments")
y = 172
improvements = [("1. Excluded items and conflicts", "Explicitly excluded features and deliverables appear in their own status. Conflicting dates and budgets are not treated as agreed and create a clarification question. A request that says 'simple' while listing several distinct features triggers a scope question."), ("2. Client answer tracking", "The user can paste a reply. Deterministic matching associates recognizable answer wording, dates, amounts, or quantities with open decision categories, quotes the matched answer, updates brief/checklist fields, and removes that question from the open list. Matches require human review; the rule engine can miss indirect answers."), ("3. Save, reopen, and delete", "A user can explicitly save a brief and receive an opaque random link, reopen it after refresh or on another device, update saved edits, and delete the record. PostgreSQL is used in deployment; local SQLite supports development. The link is a bearer secret, not an account login.")]
for title, body in improvements:
    current.draw_rect(fitz.Rect(42, y - 3, width - 42, y + 105), color=(0.88, 0.90, 0.95), fill=pale, width=0.7)
    current.insert_text((56, y + 17), title, fontname="hebo", fontsize=12, color=navy)
    current.insert_textbox(fitz.Rect(56, y + 28, width - 56, y + 92), body, fontname="helv", fontsize=9.5, color=ink, lineheight=1.35)
    y += 124
y = heading(current, y, "Changes since Round 2")
y = paragraph(current, y, "The planned exclusions/conflict review, reply tracking, and saved-brief flow are now implemented. Authentication remains out of scope: saved briefs use private random links. The backend continues to use deterministic rules rather than introducing an external AI model.", 10)

current = make_page("Testing, known limits, and roadmap", "Submission verification and next steps")
y = heading(current, 172, "Testing details")
for item in ["Backend test suite: 31 passed with pytest -q. Coverage includes rule behavior, input validation, excluded items, date and budget conflicts, scope conflict prompts, reply matching, SQLite saved-brief create/read/update/delete, and feedback persistence.", "Frontend production build: npm run build completed successfully; output is generated into backend/app/static for FastAPI/Render.", "FastAPI TestClient exercised the API main journey. A browser UI E2E pass could not be completed here because the browser environment blocked access to the local loopback server. The deployed browser flow remains to be checked."]:
    y = bullet(current, y, item)
y = heading(current, y + 10, "Known limitations")
for item in ["English-focused rules may miss unusual or indirect wording. Review all classifications and client-answer matches.", "Scanned image-only PDFs are not OCR processed; supported uploads are limited to 10 MB.", "Dates are extracted but feasibility is not checked.", "Saved URLs grant access to anyone who has the link; there is no login, ownership recovery, or password protection.", "Rate limiting is process-local and not shared across multiple instances."]:
    y = bullet(current, y, item)
y = heading(current, y + 10, "Roadmap")
for item in ["Before submission: commit and push this revision, wait for Render to deploy, then verify analysis, exclusions/conflicts, client reply, save, link reopen after refresh, save edits, exports, and deletion in a browser.", "Next: account-based ownership and recovery, clearer user confirmation of reply-to-field matches, and multi-instance rate limiting.", "Later: OCR for scanned PDFs, date-feasibility checks, and expanded language coverage with regression fixtures."]:
    y = bullet(current, y, item)
y = heading(current, y + 10, "Team contributions")
y = paragraph(current, y, "Pranava Sharanya Bhattu: backend, rule engine, APIs, persistence, validation, tests, and deployment configuration. Kommu Santosh Kumar: frontend, interface styling, uploads and exports, research, and user testing. The shared repository contains each member's commits under their respective Git identity.", 9.5)

document.set_metadata({"title": "BriefReady Round 3 Product Submission", "author": "BriefReady team", "subject": "Product, implementation, Round 3 improvements, tests, and roadmap"})
document.save(OUTPUT, garbage=4, deflate=True)
print(OUTPUT)
