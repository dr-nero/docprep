"""DocPrep backend. Contract: 01_plan/plan.md. All state is in memory and gone on wipe or restart."""
import json
import logging
import os
from dataclasses import dataclass, field

from fastapi import FastAPI, File, Form, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import config, documents, llm, prompts, sheet as sheets
from .sheet import TalkSheet

log = logging.getLogger("docprep")
app = FastAPI(title="DocPrep backend")
app.add_middleware(CORSMiddleware, allow_origin_regex=r"http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?", allow_methods=["*"], allow_headers=["*"])

MAX_DOC_CHARS = 6000
MAX_UPLOAD_BYTES = 15 * 1024 * 1024


@dataclass
class Session:
    specialty: str = "General practice"
    visit_type: str = ""
    symptoms: list[str] = field(default_factory=list)
    duration: str = ""
    worry: str = ""
    turns: list[dict] = field(default_factory=list)  # {"role": "user"|"assistant", "content": str}
    synced_turns: int = 0
    document_text: str = ""
    new_document: bool = False
    files: list[str] = field(default_factory=list)
    sheet: TalkSheet | None = None


SESSIONS: dict[str, Session] = {}


def get_session(session_id: str) -> Session:
    s = SESSIONS.setdefault(session_id, Session())
    if s.sheet is None:
        s.sheet = sheets.fallback_sheet(s.specialty, s.visit_type, s.symptoms, s.duration, s.worry)
    return s


def context(s: Session) -> str:
    lines = [f"Type of doctor: {s.specialty}"]
    if s.visit_type:
        lines.append(f"Reason for the visit: {s.visit_type}")
    if s.symptoms:
        lines.append("Symptoms the patient ticked: " + ", ".join(s.symptoms))
    if s.duration:
        lines.append(f"Duration: {s.duration.lower()}")
    if s.worry:
        lines.append(f"Main worry, in the patient's words: {s.worry}")
    if s.document_text:
        lines.append("Document the patient uploaded (" + ", ".join(s.files) + "):\n" + s.document_text[:MAX_DOC_CHARS])
    return "\n".join(lines)


def source_text(s: Session) -> str:
    """Everything a number in the sheet may come from."""
    return "\n".join([s.worry, s.document_text, *[t["content"] for t in s.turns if t["role"] == "user"]])


async def update_sheet(s: Session, new: str) -> str:
    """One direct model call; on any failure the sheet stays as it is."""
    old = s.sheet
    try:
        raw = await llm.complete(
            [
                {"role": "system", "content": prompts.SHEET_SYSTEM.format(rules=prompts.RULES)},
                {"role": "user", "content": prompts.SHEET_USER.format(
                    context=context(s),
                    sheet=json.dumps({"opening_script": old.opening_script, "questions": [q.text for q in old.questions],
                                      "document_insights": [i.model_dump() for i in old.document_insights], "reminders": old.reminders}, ensure_ascii=False) if old else "(none yet)",
                    new=new or "(nothing)")},
            ],
            max_tokens=700, temperature=0.2, json_schema=sheets.MODEL_SCHEMA,
        )
        data = sheets.parse_model_json(raw)
        if data is None:
            raise ValueError("model returned no JSON object")
    except Exception as e:  # noqa: BLE001 - the demo must keep running without the sheet update
        log.warning("sheet update failed: %s", e)
        if old:
            s.sheet = sheets.unchanged(old)
        return ""
    s.sheet, summary = sheets.apply(old, data, source_text(s), bool(s.document_text))
    return summary


class IntakeIn(BaseModel):
    session_id: str
    specialty: str = "General practice"
    visit_type: str = ""
    symptoms: list[str] = []
    duration: str = ""
    worry: str = ""


class SessionIn(BaseModel):
    session_id: str


class ChatIn(SessionIn):
    message: str


@app.get("/api/health")
async def health() -> dict:
    try:
        import httpx
        async with httpx.AsyncClient(timeout=5) as client:
            return {"ok": True, "llm": config.BASE_URL, "model": await llm.model_name(client)}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "llm": config.BASE_URL, "error": str(e)}


@app.post("/api/intake")
async def intake(body: IntakeIn) -> dict:
    s = Session(specialty=body.specialty or "General practice", visit_type=body.visit_type, symptoms=body.symptoms[:8], duration=body.duration, worry=body.worry[:500])
    SESSIONS[body.session_id] = s
    skipped = not (s.visit_type or s.symptoms or s.worry)
    base = sheets.fallback_sheet(s.specialty, s.visit_type, s.symptoms, s.duration, s.worry)
    if skipped:
        s.sheet = base
        greeting = "Tell me in your own words what brings you in. I'll build your Talk Sheet as we talk."
    else:
        await update_sheet(s, "The patient has just finished the intake. Write the first Talk Sheet.")
        if s.sheet is None:
            s.sheet = base
        else:  # first sheet: fill gaps from the template, nothing is "new" yet
            s.sheet = s.sheet.model_copy(update={"version": 1, "questions": [q.model_copy(update={"is_new": False}) for q in (s.sheet.questions or base.questions)], "reminders": s.sheet.reminders or base.reminders})
        greeting = "Your Talk Sheet is drafted. While you wait, tell me more and I'll keep it up to date. You can also add a lab report with + File."
    return {"assistant_greeting": greeting, "talk_sheet": s.sheet.model_dump()}


@app.post("/api/chat")
async def chat(body: ChatIn) -> StreamingResponse:
    s = get_session(body.session_id)
    message = body.message.strip()[:2000]
    s.turns.append({"role": "user", "content": message})
    messages = [{"role": "system", "content": prompts.CHAT_SYSTEM.format(rules=prompts.RULES, context=context(s))}, *s.turns[-10:]]
    red_flag = any(k in message.lower() for k in prompts.RED_FLAGS)

    async def body_stream():
        reply = ""
        if red_flag:  # fixed text, not the model's
            reply = prompts.RED_FLAG_NOTICE
            yield reply
        try:
            async for chunk in llm.stream(messages):
                reply += chunk
                yield chunk
        except Exception as e:  # noqa: BLE001
            log.warning("chat failed: %s", e)
            if len(reply) <= len(prompts.RED_FLAG_NOTICE):
                msg = "I can't reach the model on this device right now. Your Talk Sheet is still there. Please try again in a moment."
                reply += msg
                yield msg
        s.turns.append({"role": "assistant", "content": reply})

    return StreamingResponse(body_stream(), media_type="text/plain; charset=utf-8", headers={"X-Accel-Buffering": "no", "Cache-Control": "no-cache"})


@app.post("/api/sheet/sync")
async def sync(body: SessionIn) -> dict:
    s = get_session(body.session_id)
    new_turns = s.turns[s.synced_turns:]
    if not new_turns and not s.new_document:
        return {"talk_sheet": sheets.unchanged(s.sheet).model_dump(), "last_change_summary": ""}
    new = "\n".join(("Patient: " if t["role"] == "user" else "Coach: ") + t["content"] for t in new_turns)
    if s.new_document:
        new = "The patient uploaded a document (see above).\n" + new
    summary = await update_sheet(s, new)
    s.synced_turns, s.new_document = len(s.turns), False
    return {"talk_sheet": s.sheet.model_dump(), "last_change_summary": summary}


@app.post("/api/upload")
async def upload(session_id: str = Form(...), file: UploadFile = File(...)) -> dict:
    s = get_session(session_id)
    data = await file.read(MAX_UPLOAD_BYTES + 1)
    name = file.filename or "document"
    text, note = "", ""
    if len(data) > MAX_UPLOAD_BYTES:
        note = "That file is too large for me to read here. Try a smaller PDF or a photo of one page."
    elif documents.is_pdf(name, file.content_type, data):
        try:
            text = documents.pdf_text(data)
        except Exception as e:  # noqa: BLE001
            log.warning("pdf failed: %s", e)
        if not text:
            note = "I couldn't find readable text in that PDF. If it is a scan, try a photo of the page instead."
    else:
        try:
            text = await documents.image_text(data, file.content_type)
        except Exception as e:  # noqa: BLE001
            log.warning("image failed: %s", e)
            if config.IMAGE_SAMPLE_FALLBACK:
                text = documents.SAMPLE_LAB_TEXT
            else:
                note = "I couldn't read that image on this device. A PDF of the report works best."
    if not text:
        return {"file_summary": note, "talk_sheet": sheets.unchanged(s.sheet).model_dump(), "last_change_summary": ""}

    s.document_text = (s.document_text + "\n\n" + text).strip()[:MAX_DOC_CHARS]
    s.files.append(name)
    try:
        summary_text = await llm.complete(
            [{"role": "system", "content": prompts.FILE_SUMMARY_SYSTEM.format(rules=prompts.RULES)}, {"role": "user", "content": text[:MAX_DOC_CHARS]}],
            max_tokens=300, temperature=0.2,
        )
        if not sheets.grounded(summary_text, sheets._numbers(text)):
            raise ValueError("summary contains numbers that are not in the document")
    except Exception as e:  # noqa: BLE001
        log.warning("file summary failed: %s", e)
        summary_text = "I read your document on this device and added what matters to your Talk Sheet. Your doctor can tell you what the values mean for you."
    s.turns.append({"role": "assistant", "content": summary_text})
    change = await update_sheet(s, f"The patient uploaded the document {name} (see above). Add document_insights for flagged values and put questions about them first.")
    s.synced_turns = len(s.turns)
    return {"file_summary": summary_text, "talk_sheet": s.sheet.model_dump(), "last_change_summary": change}


@app.delete("/api/session/{session_id}")
async def wipe(session_id: str) -> dict:
    SESSIONS.pop(session_id, None)
    return {"wiped": True}


# In the Docker image the built frontend is served from here, so one port carries UI and API.
# Mounted last: the /api routes above take precedence.
if (_static := os.environ.get("DOCPREP_STATIC_DIR")) and os.path.isdir(_static):
    app.mount("/", StaticFiles(directory=_static, html=True), name="web")
