import re
from . import seed

NUM = r"(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty)"
MONTHS = (r"(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|"
          r"sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)")
DAYS = r"(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)"
PREFIX = r"(?:(?:by|before|on|until|till|from|due(?:\s+on)?)\s+)?"

DATE_PATTERNS = [
    re.compile(PREFIX + rf"\b\d{{1,2}}(?:st|nd|rd|th)?\s+(?:of\s+)?{MONTHS}\b\.?(?:,?\s+\d{{4}})?", re.I),
    re.compile(PREFIX + rf"\b{MONTHS}\.?\s+\d{{1,2}}(?:st|nd|rd|th)?\b(?:,?\s+\d{{4}})?", re.I),
    re.compile(PREFIX + r"\b\d{1,2}[/-]\d{1,2}[/-]\d{2,4}\b", re.I),
    re.compile(rf"\b(?:in|within|after|over|by)\s+(?:the\s+next\s+)?{NUM}\s+(?:business\s+|working\s+)?(?:days?|weeks?|months?|hours?)\b", re.I),
    re.compile(rf"\b{NUM}[\s-]+(?:business\s+|working\s+)?(?:days?|weeks?|months?)\s+(?:deadline|turnaround|timeline|delivery)\b", re.I),
    re.compile(rf"\b(?:by|before|on|this|next|until)\s+{DAYS}\b", re.I),
    re.compile(r"\b(?:tomorrow|tonight|today|end\s+of\s+(?:the\s+)?(?:day|week|month)|eod)\b", re.I),
]

NUMBER_AMOUNT = r"(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?"
BUDGET_PATTERNS = [
    re.compile(rf"(?<!\w)(?:rs\.?|inr|usd|eur|rupees|\$|₹|€|£)\s?{NUMBER_AMOUNT}(?:\s?(?:k|lakhs?|lacs?|crores?|thousand|million))?(?!\w)", re.I),
    re.compile(rf"(?<![\w.,]){NUMBER_AMOUNT}(?:\s?(?:k|lakhs?|lacs?|crores?|thousand))?\s?(?:rupees|rs\.?|inr|dollars|usd|euros?)(?!\w)", re.I),
]
BUDGET_WORD = re.compile(r"\bbudget\b", re.I)

QNOUN = (r"(?:pages?|screens?|sections?|slides?|posts?|videos?|logos?|designs?|revisions?|"
         r"rounds?(?:\s+of\s+(?:revisions?|changes|edits))?|products?|languages?|variations?|"
         r"concepts?|articles?|reels?|banners?|posters?|users?|items?|modules?|levels?)")
QUANTITY = re.compile(rf"\b({NUM})[\s-]+(?:[A-Za-z-]+\s+)?({QNOUN})\b", re.I)
PAGE_GROUP = ("page", "screen", "section", "slide")
REVISION_GROUP = ("revision", "round")

PAGE_NAMES = re.compile(r"\b(?:home|about|contact|services|pricing|portfolio|gallery|faq|team|testimonials|careers|products|menu|shop|blog)\s+(?:page|section|screen)s?\b", re.I)

REFERENCE = [
    re.compile(r"(?i:similar\s+to|inspired\s+by|just\s+like|something\s+like|like)\s+(?:the\s+)?[A-Z][\w.]+"),
    re.compile(r"(?:https?://|www\.)\S+", re.I),
    re.compile(r"\b[\w-]+\.(?:com|in|io|org|net|co)\b", re.I),
    re.compile(r"\b(?:brand\s+colou?rs?|brand\s+guidelines?|style\s+guide|colou?r\s+palette|mood\s*board|reference\s+(?:site|design|sites|designs))\b|#[0-9a-fA-F]{6}\b", re.I),
]
AUDIENCE = re.compile(r"\b(?:target\s+audience|aimed\s+at|intended\s+for|for\s+(?:our\s+|my\s+|the\s+)?(?:customers|students|users|clients|patients|visitors|members|parents|kids|children|employees|staff))\b", re.I)
HOSTING = re.compile(r"\b(?:hosting|hosted|domain|maintenance|maintain|deployment|ssl)\b", re.I)
DONE = re.compile(r"\b(?:acceptance\s+criteria|done\s+when|finished\s+when|completed\s+when|sign[\s-]?off|approved\s+by|approval|success\s+criteria)\b", re.I)

ASSET_RE = re.compile(r"\b(?:logo|brand(?:ing)?|guidelines|wireframes?|designs?|mock-?ups?|figma|photos?|images?|pictures?|content|copy|text|videos?|data|assets?)\b", re.I)
HAVE_ASSET = re.compile(r"\b(?:we|i)\s+(?:already\s+)?(?:have|got)\b[^.?!\n;]{0,80}", re.I)
NO_ASSET = re.compile(r"\b(?:we|i)\s+(?:do\s*not|don'?t|dont)\s+have\s+(?:a|an|any|our|the|my)?\s*(?:[\w-]+\s+){0,2}?(?:logo|brand(?:ing)?|guidelines|wireframes?|designs?|content|photos?|images?|copy|text)(?:\s+yet)?", re.I)
_LANGS = "english|hindi|telugu|tamil|kannada|malayalam|marathi|bengali|gujarati|urdu|french|german|spanish|arabic|chinese|japanese|portuguese"
LANGUAGES = re.compile(rf"\b(?:{_LANGS})\b(?:\s*(?:,|and|&|/)\s*(?:{_LANGS})\b)+", re.I)

CONTENT_WORDS = re.compile(r"\b(?:content|text|copy|photos?|images?|pictures?|logo|videos?|material|assets?|data)\b", re.I)
RESP_PATTERNS = [
    re.compile(r"\b(?:i|we|client|the\s+client|my\s+team|our\s+team)(?:\s+will|'ll|\s+shall|\s+can|\s+am\s+going\s+to|\s+are\s+going\s+to)?\s+"
               r"(?:provide|send|share|give|supply|write|prepare|arrange|pay|host|handle|take\s+care\s+of|manage)\b[^.?!\n;]{0,100}", re.I),
    re.compile(r"(?<!can )(?<!could )(?<!would )\byou(?:\s+will|'ll|\s+shall|\s+should|\s+must|\s+need\s+to|\s+are\s+to)?\s+"
               r"(?:design|build|develop|create|code|handle|manage|host|deliver|set\s+up|test|maintain)\b[^.?!\n;]{0,100}", re.I),
    re.compile(r"\b(?:content|text|copy|photos?|images?|pictures?|logo|videos?|data|material|assets?)\b[^.?!\n;]{0,40}?"
               r"\b(?:provided|supplied|sent|shared|written|prepared|given)\s+by\s+(?:me|us|you|the\s+client|client)\b[^.?!\n;]{0,60}", re.I),
]
TRIM_WORDS = {"by", "before", "in", "within", "on", "for", "and", "until", "till", "from", "or"}

NEGATION_BEFORE = re.compile(r"\b(?:no|not|without|never|exclude|excluding|except|don'?t(?:\s+need|\s+want)?|do\s+not\s+(?:need|want)|doesn'?t|skip)\b[^.,;!?\n]*$", re.I)
QUALIFIER_BEFORE = re.compile(r"(?:no\s+more\s+than|not\s+more\s+than|at\s+most|up\s+to|maximum\s+of|max\.?|around|about|approximately|roughly|at\s+least|minimum\s+of|nearly|almost)\s+$", re.I)
HEDGE_BEFORE = re.compile(r"(?:something\s+like|some\s+kind\s+of|some\s+sort\s+of|sort\s+of|kind\s+of|like\s+a|like\s+an|(?:maybe|perhaps|possibly)(?:\s+\w+){0,2})\s*$", re.I)
HEDGE_AFTER = re.compile(r"^\s*(?:or\s+something|or\s+so|or\s+similar)", re.I)

SKIP_AFTER = {
    "good": {"morning", "afternoon", "evening", "day", "night", "luck", "regards", "to"},
    "great": {"to", "day", "news"},
    "nice": {"to", "day"},
    "best": {"regards", "wishes", "of"},
    "quick": {"question", "call", "chat", "favor", "favour", "one", "note", "update", "look", "word"},
    "fast": {"forward"},
}
RESTRICTED = {"small", "big", "large", "basic", "standard", "full", "complete", "professional", "creative", "unique", "premium"}
DESIGN_NOUNS = r"(?:pages?|screens?|sections?|features?|version|design|look|style|layout|theme|brand|branding)"


def _deliverable_words():
    pairs = []
    for canon, words, kind in seed.DELIVERABLES:
        for w in words:
            pairs.append((w, canon, kind))
    pairs.sort(key=lambda p: -len(p[0]))
    return pairs


_DELIV = _deliverable_words()
_DELIV_RE = re.compile(r"\b(" + "|".join(re.escape(w) for w, _, _ in _DELIV) + r")\b", re.I)
_DELIV_LOOKUP = {w.lower(): (c, k) for w, c, k in _DELIV}
_DELIV_NOUNS = "|".join(re.escape(w) for w, _, _ in _DELIV)

_FEATS = sorted([(w, c) for c, ws in seed.FEATURES for w in ws], key=lambda p: -len(p[0]))
_FEAT_RE = re.compile(r"\b(" + "|".join(re.escape(w) for w, _ in _FEATS) + r")\b", re.I)
_FEAT_LOOKUP = {w.lower(): c for w, c in _FEATS}

_TECH_RE = re.compile(r"\b(" + "|".join(re.escape(w) for w in sorted(seed.TECH_WORDS, key=len, reverse=True)) + r")\b", re.I)


class _Spans:
    def __init__(self):
        self.items = []

    def free(self, s, e, ignore=()):
        return not any(s < b and a < e for a, b, k in self.items if k not in ignore)

    def claim(self, s, e, kind):
        self.items.append((s, e, kind))


def _prio(n):
    return {1: "high", 2: "medium", 3: "low"}.get(n, "medium")


def _utf16(text, i):
    return len(text[:i].encode("utf-16-le")) // 2


def _restricted_ok(text, s, e):
    before = text[max(0, s - 14):s]
    if re.search(r"\b(?:be|look|looks|feel|feels|more|very|really|so|and|or|something|anything|too|quite)\s*$", before, re.I):
        return True
    after = text[e:e + 40]
    return bool(re.match(rf"^\W*(?:\w+\W+){{0,2}}(?:{_DELIV_NOUNS}|{DESIGN_NOUNS})\b", after, re.I))


def analyze(text, rules=None):
    text = text.replace("\r\n", "\n").replace("\r", "\n")
    rules = rules or {"vague_terms": [], "decisions": []}
    vague_terms = rules["vague_terms"]
    decisions = rules["decisions"]

    spans = _Spans()
    raw = []

    def add(label, category, title, s, e, reason="", **extra):
        raw.append({"label": label, "category": category, "title": title, "start": s, "end": e,
                    "quote": text[s:e] if s is not None else "", "reason": reason, **extra})

    materials = []
    no_asset = []
    for m in NO_ASSET.finditer(text):
        s, e = m.start(), m.end()
        if spans.free(s, e):
            spans.claim(s, e, "asset")
            no_asset.append(text[s:e])
            add("unclear", "content", f"Missing material: {text[s:e]}", s, e,
                "The client does not have this yet, so someone has to create or supply it.", decision="content",
                question="You said you do not have this yet. Who will create or supply it, and is it part of this project?")
    for m in HAVE_ASSET.finditer(text):
        s = m.start()
        e = m.end()
        cut = re.search(r",\s+(?:and|but|while|so)\b", text[s:e], re.I)
        if cut:
            e = s + cut.start()
        phrase = text[s:e].rstrip(" ,;:-")
        e = s + len(phrase)
        if ASSET_RE.search(phrase) and spans.free(s, e):
            spans.claim(s, e, "asset")
            materials.append(phrase)
            add("confirmed", "materials", f"Client already has: {phrase[phrase.lower().index('have') + 5:]}", s, e)

    languages = []
    for m in LANGUAGES.finditer(text):
        if spans.free(m.start(), m.end()):
            spans.claim(m.start(), m.end(), "language")
            languages.append(m.group(0))
            add("confirmed", "languages", f"Languages: {m.group(0)}", m.start(), m.end())

    deliverables = []
    seen = set()
    for m in _DELIV_RE.finditer(text):
        canon, kind = _DELIV_LOOKUP[m.group(1).lower()]
        if canon in seen or not spans.free(m.start(), m.end()):
            continue
        seen.add(canon)
        s, e = m.start(), m.end()
        hedged = bool(HEDGE_BEFORE.search(text[max(0, s - 25):s])) or bool(HEDGE_AFTER.match(text[e:e + 20]))
        denied = bool(NEGATION_BEFORE.search(text[max(0, s - 50):s]))
        spans.claim(s, e, "deliverable")
        if denied:
            add("excluded", "deliverable", f"Excluded deliverable: {canon}", s, e,
                "The request explicitly rules this out.", excluded=True)
        elif hedged:
            add("unclear", "deliverable", f"Deliverable: {canon} (not certain)", s, e,
                "The wording suggests the client is not sure about this.", decision="deliverable",
                question=f"Do you want a {canon} as part of this project, or is it optional?")
        else:
            add("confirmed", "deliverable", f"Deliverable: {canon}", s, e)
        deliverables.append((canon, kind, not hedged and not denied))

    budget_confirmed = []
    budget_values_found = []
    for pat in BUDGET_PATTERNS:
        for m in pat.finditer(text):
            s, e = m.start(), m.end()
            if spans.free(s, e):
                spans.claim(s, e, "budget")
                add("confirmed", "budget", f"Budget: {m.group(0).strip()}", s, e)
                budget_confirmed.append(m.group(0).strip())
                budget_values_found.append((s, e))

    dates = []
    for pat in DATE_PATTERNS:
        for m in pat.finditer(text):
            s, e = m.start(), m.end()
            while e > s and text[e - 1] in ".,;:":
                e -= 1
            if spans.free(s, e):
                spans.claim(s, e, "date")
                add("confirmed", "deadline", f"Deadline: {text[s:e].strip()}", s, e)
                dates.append(text[s:e].strip())

    def resolve_conflicts(values, category, decision, heading, question):
        distinct = list(dict.fromkeys(values))
        if len(distinct) < 2:
            return values
        quotes = []
        for finding in raw:
            if finding["category"] == category and finding["label"] == "confirmed":
                finding["label"] = "unclear"
                finding["reason"] = "The request gives more than one value for this decision."
                finding["decision"] = decision
                finding["conflict"] = True
                quotes.append(finding["quote"])
        add("unclear", category, heading, None, None,
            "The request gives conflicting values; none is treated as agreed.",
            decision=decision, conflict=True, question=question, conflict_quotes=quotes)
        return []

    dates = resolve_conflicts(dates, "deadline", "deadline", "Conflicting deadlines", "Which deadline should we use?")
    budget_confirmed = resolve_conflicts(budget_confirmed, "budget", "budget", "Conflicting budgets", "Which budget should we use?")

    pages_q, revisions_q, other_q = [], [], []
    limited = set()
    for m in QUANTITY.finditer(text):
        s, e = m.start(), m.end()
        if not spans.free(s, e, ignore=("deliverable",)):
            continue
        noun = m.group(2).lower()
        phrase = m.group(0)
        key = "pages" if noun.startswith(PAGE_GROUP) else "revisions" if noun.startswith(REVISION_GROUP) else "quantity"
        pre = text[max(0, s - 20):s]
        qual = QUALIFIER_BEFORE.search(pre)
        if qual:
            qs = s - (len(pre) - qual.start())
            spans.claim(qs, e, "quantity")
            limited.add(key)
            add("unclear", key, f"Amount is a limit or estimate: {text[qs:e]}", qs, e,
                "A limit or estimate is not an exact number.", decision=key,
                question=f"Is it exactly {phrase}, or is that a maximum or an estimate?")
            continue
        spans.claim(s, e, "quantity")
        if noun.startswith(PAGE_GROUP):
            pages_q.append(phrase)
            add("confirmed", "pages", f"Amount: {phrase}", s, e)
        elif noun.startswith(REVISION_GROUP):
            revisions_q.append(phrase)
            add("confirmed", "revisions", f"Revisions: {phrase}", s, e)
        else:
            other_q.append(phrase)
            add("confirmed", "quantity", f"Amount: {phrase}", s, e)

    page_names = []
    for m in PAGE_NAMES.finditer(text):
        s, e = m.start(), m.end()
        if spans.free(s, e, ignore=("deliverable", "quantity")):
            spans.claim(s, e, "pagename")
            page_names.append(m.group(0))
            add("confirmed", "pages", f"Page: {m.group(0)}", s, e)

    features = []
    seen_f = set()
    for m in _FEAT_RE.finditer(text):
        canon = _FEAT_LOOKUP[m.group(1).lower()]
        s, e = m.start(), m.end()
        if canon in seen_f or not spans.free(s, e, ignore=("deliverable", "pagename")):
            continue
        seen_f.add(canon)
        spans.claim(s, e, "feature")
        if NEGATION_BEFORE.search(text[max(0, s - 40):s]):
            add("excluded", "features", f"Excluded feature: {canon}", s, e,
                "The request explicitly rules this out.", decision="features", excluded=True)
        else:
            features.append(canon)
            add("confirmed", "features", f"Feature: {canon}", s, e)

    scope_words = list(re.finditer(r"\b(?:simple|basic|very\s+simple|keep\s+it\s+simple)\b", text, re.I))
    scope_conflict = len(set(features)) >= 3 and bool(scope_words)
    if scope_conflict:
        scope_spans = {(word.start(), word.end()) for word in scope_words}
        raw = [finding for finding in raw if not (finding["category"] == "style" and finding.get("vague") and (finding["start"], finding["end"]) in scope_spans)]
        for finding in raw:
            if finding["category"] == "features" and finding["label"] == "confirmed":
                finding["label"] = "unclear"
                finding["reason"] = "The request describes the project as simple while listing several features. Confirm which features are essential."
                finding["decision"] = "features"
                finding["conflict"] = True
        add("unclear", "features", "Scope may conflict with the requested simplicity", scope_words[0].start(), scope_words[0].end(),
            "The request calls for a simple project but lists several features.", decision="features", conflict=True,
            question="Which listed features are essential for the first version?")
        features = []

    platforms = []
    seen_p = set()
    for m in _TECH_RE.finditer(text):
        s, e = m.start(), m.end()
        if m.group(0).lower() in seen_p:
            continue
        if spans.free(s, e, ignore=("deliverable",)):
            seen_p.add(m.group(0).lower())
            spans.claim(s, e, "tech")
            if NEGATION_BEFORE.search(text[max(0, s - 40):s]):
                add("excluded", "platform", f"Excluded platform: {m.group(0)}", s, e,
                    "The request explicitly rules this out.", decision="platform", excluded=True)
            else:
                platforms.append(m.group(0))
                add("confirmed", "platform", f"Platform: {m.group(0)}", s, e)

    refs = []
    for pat in REFERENCE:
        for m in pat.finditer(text):
            s, e = m.start(), m.end()
            if spans.free(s, e, ignore=("deliverable", "tech")):
                spans.claim(s, e, "reference")
                refs.append(m.group(0))
                add("confirmed", "reference", f"Reference: {m.group(0)}", s, e)
    responsibilities = []
    content_owner = False
    for pat in RESP_PATTERNS:
        for m in pat.finditer(text):
            s, e = m.start(), m.end()
            for a, b, k in spans.items:
                if a >= s and a < e and k != "resp":
                    e = min(e, a)
            cut = re.search(r",?\s+(?:while|but|whereas)\b", text[s:e], re.I)
            if cut and cut.start() > 0:
                e = s + cut.start()
            phrase = text[s:e].rstrip(" ,;:-")
            words = phrase.split()
            while words and words[-1].lower() in TRIM_WORDS:
                words.pop()
            phrase = " ".join(words)
            e = s + len(phrase) if text.startswith(phrase, s) else e
            if len(phrase) < 12 or not spans.free(s, e):
                continue
            spans.claim(s, e, "resp")
            responsibilities.append(text[s:e])
            if CONTENT_WORDS.search(text[s:e]):
                content_owner = True
            add("confirmed", "content" if CONTENT_WORDS.search(text[s:e]) else "responsibility",
                f"Responsibility: {text[s:e]}", s, e)

    audience = []
    m = AUDIENCE.search(text)
    if m and spans.free(m.start(), m.end(), ignore=("resp",)):
        spans.claim(m.start(), m.end(), "audience")
        audience.append(m.group(0))
        add("confirmed", "audience", f"Audience: {m.group(0)}", m.start(), m.end())
    hosting = []
    m = HOSTING.search(text)
    if m and spans.free(m.start(), m.end(), ignore=("resp",)):
        spans.claim(m.start(), m.end(), "hosting")
        hosting.append(m.group(0))
        add("confirmed", "hosting", f"Hosting or maintenance: {m.group(0)}", m.start(), m.end())
    done = []
    m = DONE.search(text)
    if m and spans.free(m.start(), m.end(), ignore=("resp",)):
        spans.claim(m.start(), m.end(), "done")
        done.append(m.group(0))
        add("confirmed", "done", f"Definition of done: {m.group(0)}", m.start(), m.end())

    terms = sorted(vague_terms, key=lambda t: -len(t["term"]))
    if terms:
        vague_re = re.compile(r"(?<![\w-])(" + "|".join(re.escape(t["term"]) for t in terms) + r")(?![\w-])", re.I)
        lookup = {t["term"].lower(): t for t in terms}
        for m in vague_re.finditer(text):
            s, e = m.start(), m.end()
            word = m.group(1).lower()
            if scope_conflict and any((s, e) == (scope.start(), scope.end()) for scope in scope_words):
                continue
            if word in SKIP_AFTER and re.match(r"^\W*(\w+)", text[e:e + 20]) and \
                    re.match(r"^\W*(\w+)", text[e:e + 20]).group(1).lower() in SKIP_AFTER[word]:
                continue
            if word in RESTRICTED and not _restricted_ok(text, s, e):
                continue
            if not spans.free(s, e):
                continue
            t = lookup[word]
            spans.claim(s, e, "vague")
            add("unclear", t["category"], f"Vague wording: \"{text[s:e]}\"", s, e, t["why_unclear"],
                question=t["question"], vague=True)

    budget_word = None
    for m in BUDGET_WORD.finditer(text):
        boundaries = [match.end() for match in re.finditer(r"(?<!Rs)[.!?;]\s*|\n", text[:m.start()], re.I)]
        clause_start = boundaries[-1] if boundaries else 0
        next_boundary = re.search(r"(?<!Rs)[.!?;]\s*|\n", text[m.end():], re.I)
        clause_end = m.end() + next_boundary.start() if next_boundary else len(text)
        has_amount_in_clause = any(clause_start <= start and end <= clause_end for start, end in budget_values_found)
        if not has_amount_in_clause and spans.free(m.start(), m.end()):
            spans.claim(m.start(), m.end(), "budgetword")
            add("unclear", "budget", "Budget mentioned without an amount", m.start(), m.end(),
                "A budget is mentioned but no amount is given.", question="What is your budget for this project?", vague=True)
            budget_word = True
            break

    has_digital = any(k == "digital" for _, k, _ in deliverables)
    has_other = any(k == "other" for _, k, _ in deliverables)
    has_deliverable = bool(deliverables)

    def applies(d):
        a = d["applies_to"]
        if a == "all":
            return True
        if not has_deliverable:
            return False
        return (a == "digital" and has_digital) or (a == "other" and has_other and not has_digital)

    unclear_by_cat = {}
    for f in raw:
        if f["label"] == "unclear":
            unclear_by_cat.setdefault(f["category"], []).append(f)
    negated = [f for f in raw if f.get("negated")]

    def status(key):
        if key == "deliverable":
            if any(c for _, _, c in deliverables):
                return "confirmed"
            return "unclear" if deliverables else "missing"
        if key == "pages":
            if pages_q or len(page_names) >= 2:
                return "confirmed"
            return "unclear" if (unclear_by_cat.get("size") or "pages" in limited) else "missing"
        if key == "quantity":
            if pages_q or other_q:
                return "confirmed"
            return "unclear" if (unclear_by_cat.get("size") or "quantity" in limited) else "missing"
        if key == "features":
            if features:
                return "confirmed"
            return "unclear" if (unclear_by_cat.get("scope") or negated) else "missing"
        if key == "deadline":
            if dates:
                return "confirmed"
            return "unclear" if (unclear_by_cat.get("time") or unclear_by_cat.get("deadline")) else "missing"
        if key == "budget":
            if budget_confirmed:
                return "confirmed"
            return "unclear" if (unclear_by_cat.get("budget") or budget_word) else "missing"
        if key == "done":
            if done:
                return "confirmed"
            return "unclear" if unclear_by_cat.get("quality") else "missing"
        if key == "content":
            if content_owner:
                return "confirmed"
            return "unclear" if no_asset else "missing"
        if key == "reference":
            if refs:
                return "confirmed"
            return "unclear" if unclear_by_cat.get("style") else "missing"
        if key == "audience":
            return "confirmed" if audience else "missing"
        if key == "platform":
            return "confirmed" if platforms else "missing"
        if key == "revisions":
            if revisions_q:
                return "confirmed"
            return "unclear" if "revisions" in limited else "missing"
        if key == "hosting":
            return "confirmed" if hosting else "missing"
        return "missing"

    dec_status = {}
    for d in sorted(decisions, key=lambda d: d["priority"]):
        if applies(d):
            dec_status[d["key"]] = status(d["key"])
    dec_by_key = {d["key"]: d for d in decisions}

    for key, st in dec_status.items():
        if st == "missing":
            d = dec_by_key[key]
            add("missing", key, d["label"], None, None, d["why"], decision=key)

    located = sorted([f for f in raw if f["start"] is not None], key=lambda f: (f["start"], f["end"]))
    missing = [f for f in raw if f["start"] is None]
    missing.sort(key=lambda f: (dec_by_key[f["decision"]]["priority"], list(dec_status).index(f["decision"])))
    findings = []
    for i, f in enumerate(located + missing, 1):
        f["id"] = f"f{i}"
        if f["start"] is not None:
            f["start"], f["end"] = _utf16(text, f["start"]), _utf16(text, f["end"])
        findings.append(f)

    questions = []
    handled = set()

    def key_for(category):
        k = seed.CATEGORY_TO_DECISION.get(category)
        if k == "pages" and has_other and not has_digital:
            k = "quantity"
        return k

    groups = {}
    for f in findings:
        if f["label"] == "unclear":
            dk = f.get("decision") or key_for(f["category"]) or "misc"
            groups.setdefault(dk, []).append(f)
    order = {k: i for i, k in enumerate(dec_status)}
    for dk, fs in groups.items():
        settled = dec_status.get(dk) == "confirmed"
        keep = [f for f in fs if (not settled) or f["category"] == "scope"]
        if not keep:
            continue
        first = keep[0]
        quotes = ", ".join(f"\"{f['quote']}\"" for f in keep[:3] if f["quote"])
        conflict = next((f for f in keep if f.get("conflict_quotes")), None)
        q = first.get("question") or dec_by_key.get(dk, {}).get("question") or "Can you clarify this?"
        if len(keep) > 1 and dk in dec_by_key and not any(f.get("negated") for f in keep) and first["category"] != "scope":
            q = dec_by_key[dk]["question"]
        if first.get("negated"):
            q = f"Do you want {first['quote']} included or not?"
        if conflict:
            listed = ", ".join(f"\"{v}\"" for v in conflict["conflict_quotes"][:4])
            q = f"The request gives different values ({listed}). {conflict['question']}"
        elif first["quote"] and first["quote"].lower() not in q.lower() and quotes:
            q = f"You wrote {quotes}. {q}"
        pr = dec_by_key[dk]["priority"] if dk in dec_by_key else (1 if first["category"] in ("scope", "time", "budget") else 2)
        questions.append({"text": q, "priority": _prio(pr), "decision": dk, "rank": (pr, order.get(dk, 99))})
        handled.add(dk)
    for key, st in dec_status.items():
        if st == "missing" and key not in handled:
            d = dec_by_key[key]
            questions.append({"text": d["question"], "priority": _prio(d["priority"]), "decision": key,
                              "rank": (d["priority"], order[key])})
    questions.sort(key=lambda q: q["rank"])
    questions = questions[:10]
    for i, q in enumerate(questions, 1):
        q["id"] = f"q{i}"
        del q["rank"]

    def tbc_note(cat):
        qs = unclear_by_cat.get(cat) or []
        return ("Client wrote: " + ", ".join(f"\"{f['quote']}\"" for f in qs[:3])) if qs else ""

    def field(key, label, values, cat=None, quote=False):
        vals = [v for v in dict.fromkeys(values) if v]
        if vals:
            v = "; ".join(f"“{x}”" for x in vals) if quote else "; ".join(vals)
            return {"key": key, "label": label, "value": v, "status": "confirmed", "note": ""}
        return {"key": key, "label": label, "value": "To be confirmed", "status": "tbc", "note": tbc_note(cat) if cat else ""}

    brief = [
        field("project", "Project", [c for c, _, ok in deliverables if ok], "deliverable"),
        field("scope", "Scope (pages, screens, amounts)", pages_q + page_names + other_q, "size"),
        field("features", "Features", features, "scope"),
        field("deadline", "Deadline", dates, "time"),
        field("budget", "Budget", budget_confirmed, "budget"),
        field("content", "Content and responsibilities", responsibilities, None, quote=True),
        field("materials", "Material the client already has", materials, None, quote=True),
        field("reference", "Style and references", refs, "style", quote=True),
        field("platform", "Platform, technology and languages", platforms + languages),
        field("audience", "Target audience", audience, None, quote=True),
        field("revisions", "Revisions", revisions_q),
        field("hosting", "Hosting and maintenance", hosting, None, quote=True),
        field("done", "Definition of done", done, "quality", quote=True),
    ]

    checklist = []
    for canon, _, ok in deliverables:
        if ok:
            checklist.append({"text": canon[0].upper() + canon[1:], "kind": "confirmed"})
    for p in pages_q + page_names + other_q:
        checklist.append({"text": p[0].upper() + p[1:], "kind": "confirmed"})
    for f in features:
        checklist.append({"text": f[0].upper() + f[1:], "kind": "confirmed"})
    for key in ("pages", "quantity", "features", "deadline", "budget", "content", "done"):
        if dec_status.get(key) in ("missing", "unclear"):
            label = dec_by_key[key]["label"]
            checklist.append({"text": f"{label}: To be confirmed", "kind": "tbc"})
    seen_c = set()
    checklist = [c for c in checklist if not (c["text"].lower() in seen_c or seen_c.add(c["text"].lower()))]

    counts = {l: sum(1 for f in findings if f["label"] == l) for l in ("confirmed", "unclear", "missing")}
    counts["excluded"] = sum(1 for f in findings if f["label"] == "excluded")
    return {"original": text, "findings": findings, "brief": brief, "checklist": checklist,
            "questions": questions, "counts": counts}
