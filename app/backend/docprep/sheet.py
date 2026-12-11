"""Talk Sheet model, limits, parsing of model output and the checks that do not rely on the model."""
import json
import re
import secrets

from pydantic import BaseModel

MAX_QUESTIONS, MAX_INSIGHTS, MAX_REMINDERS = 4, 3, 3
MAX_OPENING, MAX_QUESTION, MAX_MARKER, MAX_PLAIN, MAX_REMINDER = 260, 120, 48, 95, 48


class Question(BaseModel):
    id: str
    text: str
    checked: bool = False
    is_new: bool = False


class Insight(BaseModel):
    marker: str
    plain_english: str


class TalkSheet(BaseModel):
    version: int
    opening_script: str
    questions: list[Question]
    document_insights: list[Insight]
    reminders: list[str]


# What the model is asked to return (ids, version and flags are added here, not by the model).
MODEL_SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "required": ["opening_script", "questions", "document_insights", "reminders"],
    "properties": {
        "opening_script": {"type": "string"},
        "questions": {"type": "array", "maxItems": MAX_QUESTIONS, "items": {"type": "string"}},
        "document_insights": {
            "type": "array", "maxItems": MAX_INSIGHTS,
            "items": {"type": "object", "additionalProperties": False, "required": ["marker", "plain_english"],
                      "properties": {"marker": {"type": "string"}, "plain_english": {"type": "string"}}},
        },
        "reminders": {"type": "array", "maxItems": MAX_REMINDERS, "items": {"type": "string"}},
    },
}


def parse_model_json(raw: str) -> dict | None:
    """Local models wrap JSON in code fences or add text around it; take the outermost object."""
    raw = re.sub(r"```(?:json)?", "", raw)
    start, end = raw.find("{"), raw.rfind("}")
    if start < 0 or end <= start:
        return None
    try:
        data = json.loads(raw[start : end + 1])
    except ValueError:
        return None
    return data if isinstance(data, dict) else None


def _clip(text: object, limit: int) -> str:
    text = " ".join(str(text).split())
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


# Digits glued to letters are part of a name (fT3, B12, HbA1c), not a value.
_NUMBER = re.compile(r"(?<![A-Za-z\d])\d+(?:[.,]\d+)?")


def _numbers(text: str) -> set[str]:
    out = set()
    for n in _NUMBER.findall(text):
        n = n.replace(",", ".")
        out.add(n)
        if "." in n:
            out.add(n.rstrip("0").rstrip("."))  # 11.0 == 11
    return out


def grounded(text: str, allowed: set[str]) -> bool:
    """True if every number in the text was given by the patient or stands in the document."""
    return _numbers(text) <= allowed


def _text(q: object) -> str:
    return str(q.get("text", "")) if isinstance(q, dict) else str(q)


def apply(old: TalkSheet | None, data: dict, source_text: str, has_document: bool) -> tuple[TalkSheet, str]:
    """Turns model output into the next sheet: enforces limits, drops ungrounded numbers,
    keeps ids of unchanged questions, and writes the change summary itself."""
    allowed = _numbers(source_text)

    opening = _clip(data.get("opening_script") or "", MAX_OPENING)
    if not opening or not grounded(opening, allowed):
        opening = old.opening_script if old else "I'd like to talk through what brought me here today."

    old_by_text = {q.text: q for q in old.questions} if old else {}
    questions: list[Question] = []
    for raw in data.get("questions") or []:
        text = _clip(_text(raw), MAX_QUESTION)
        if not text or not grounded(text, allowed) or any(q.text == text for q in questions):
            continue
        prev = old_by_text.get(text)
        questions.append(prev.model_copy(update={"is_new": False}) if prev else Question(id="q" + secrets.token_hex(3), text=text, is_new=old is not None))
    questions = questions[:MAX_QUESTIONS]
    if not questions and old:
        questions = [q.model_copy(update={"is_new": False}) for q in old.questions]

    insights: list[Insight] = []
    if has_document:
        for raw in data.get("document_insights") or []:
            if not isinstance(raw, dict):
                continue
            marker, plain = _clip(raw.get("marker") or "", MAX_MARKER), _clip(raw.get("plain_english") or "", MAX_PLAIN)
            if marker and plain and grounded(marker, allowed) and grounded(plain, allowed):
                insights.append(Insight(marker=marker, plain_english=plain))
        insights = insights[:MAX_INSIGHTS]
        if not insights and old:
            insights = old.document_insights

    reminders: list[str] = []
    for raw in data.get("reminders") or []:
        text = _clip(_text(raw), MAX_REMINDER)
        if text and grounded(text, allowed) and text not in reminders:
            reminders.append(text)
    reminders = reminders[:MAX_REMINDERS]
    if not reminders and old:
        reminders = old.reminders

    sheet = TalkSheet(version=(old.version + 1) if old else 1, opening_script=opening, questions=questions, document_insights=insights, reminders=reminders)
    return sheet, _summary(old, sheet)


def _summary(old: TalkSheet | None, new: TalkSheet) -> str:
    if old is None:
        return ""
    n_q = sum(1 for q in new.questions if q.is_new)
    n_r = sum(1 for r in new.reminders if r not in old.reminders)
    labs = bool(new.document_insights) and [i.marker for i in new.document_insights] != [i.marker for i in old.document_insights]
    parts = []
    if labs:
        parts.append("lab notes")
    if n_q:
        parts.append(f"{n_q} question{'s' if n_q > 1 else ''}")
    if n_r:
        parts.append(f"{n_r} reminder{'s' if n_r > 1 else ''}")
    if parts:
        return "Added " + " and ".join(parts) + " to your Talk Sheet"
    if new.opening_script != old.opening_script:
        return "Updated the opening of your Talk Sheet"
    return ""


def unchanged(sheet: TalkSheet) -> TalkSheet:
    return sheet.model_copy(update={"questions": [q.model_copy(update={"is_new": False}) for q in sheet.questions]})


def fallback_sheet(specialty: str, visit_type: str, symptoms: list[str], duration: str, worry: str) -> TalkSheet:
    """Sheet v1 without the model: used when the patient jumps straight into chat or the model fails."""
    sym = [s.lower() for s in symptoms]
    listed = (", ".join(sym[:-1]) + " and " + sym[-1]) if len(sym) > 1 else (sym[0] if sym else "")
    dur = {"Days": "a few days", "Weeks": "several weeks", "Months": "several months"}.get(duration, "")
    if listed:
        opening = f"I've been dealing with {listed}" + (f" for {dur}" if dur else "") + "."
    elif visit_type:
        opening = f"I'm here for: {visit_type.lower()}."
    else:
        opening = "I'd like to talk through what brought me here today."
    if worry:
        opening += " What worries me most: " + worry.strip()[:90].rstrip(".!? ") + "."
    return TalkSheet(
        version=1, opening_script=_clip(opening, MAX_OPENING),
        questions=[
            Question(id="q1", text="What could be causing this, and what should we rule out first?"),
            Question(id="q2", text="Which tests or examinations make sense now?"),
            Question(id="q3", text="What should I watch for, and when should I come back?"),
        ],
        document_insights=[],
        reminders=["Current medication and supplements", "When it started, what makes it better or worse"],
    )
