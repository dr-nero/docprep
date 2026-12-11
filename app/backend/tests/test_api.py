"""Runs the API against a fake model (no network)."""
import json

import pymupdf
import pytest
from fastapi.testclient import TestClient

from docprep import documents, llm, main, sheet as sheets

SHEET = {
    "opening_script": "I've been tired for several weeks.",
    "questions": ["Could my ferritin of 11.0 ng/mL explain this?", "Which tests make sense now?", "Is my B12 of 999 fine?", "Q4?", "Q5?"],
    "document_insights": [{"marker": "Ferritin: 11.0 ng/mL (low)", "plain_english": "Stored iron."}],
    "reminders": ["Supplements", "Worse in the afternoon", "R3", "R4"],
}


@pytest.fixture
def client(monkeypatch):
    async def complete(messages, **kw):
        system = str(messages[0]["content"])
        if "Talk Sheet" in system:
            return "Here you go:\n```json\n" + json.dumps(SHEET) + "\n```"
        return "Ferritin is low at 11.0 ng/mL. Your doctor can tell you more."

    async def stream(messages, **kw):
        for chunk in ["Thanks, ", "that helps."]:
            yield chunk

    monkeypatch.setattr(llm, "complete", complete)
    monkeypatch.setattr(llm, "stream", stream)
    main.SESSIONS.clear()
    return TestClient(main.app)


def pdf_bytes(text: str) -> bytes:
    doc = pymupdf.open()
    doc.new_page().insert_text((72, 72), text)
    return doc.tobytes()


def test_flow(client):
    r = client.post("/api/intake", json={"session_id": "s1", "specialty": "General practice", "visit_type": "Lab Results", "symptoms": ["Fatigue"], "duration": "Weeks", "worry": "tired"})
    s1 = r.json()["talk_sheet"]
    assert r.status_code == 200 and s1["version"] == 1 and r.json()["assistant_greeting"]
    assert len(s1["questions"]) <= 4 and len(s1["reminders"]) <= 3
    assert not any(q["is_new"] for q in s1["questions"])
    # numbers that the patient never gave are dropped, and no insights without a document
    assert not any("11.0" in q["text"] or "999" in q["text"] for q in s1["questions"])
    assert s1["document_insights"] == []

    r = client.post("/api/chat", json={"session_id": "s1", "message": "It is worse in the afternoon"})
    assert r.text == "Thanks, that helps." and r.headers["content-type"].startswith("text/plain")

    r = client.post("/api/sheet/sync", json={"session_id": "s1"})
    assert r.json()["talk_sheet"]["version"] == 2
    r = client.post("/api/sheet/sync", json={"session_id": "s1"})  # nothing new
    assert r.json()["last_change_summary"] == "" and r.json()["talk_sheet"]["version"] == 2

    r = client.post("/api/upload", data={"session_id": "s1"}, files={"file": ("Laborbefund.pdf", pdf_bytes("Ferritin 11.0 ng/mL (Referenz 15-150)"), "application/pdf")})
    up = r.json()
    assert "11.0" in up["file_summary"]
    texts = [q["text"] for q in up["talk_sheet"]["questions"]]
    assert any("11.0" in t for t in texts) and not any("999" in t for t in texts)
    assert up["talk_sheet"]["document_insights"][0]["marker"].startswith("Ferritin")
    assert "lab notes" in up["last_change_summary"] and "question" in up["last_change_summary"]
    assert any(q["is_new"] for q in up["talk_sheet"]["questions"])
    # unchanged questions keep their id
    old_ids = {q["text"]: q["id"] for q in s1["questions"]}
    assert all(old_ids[q["text"]] == q["id"] for q in up["talk_sheet"]["questions"] if q["text"] in old_ids)

    assert client.delete("/api/session/s1").json() == {"wiped": True} and "s1" not in main.SESSIONS


def test_skip_and_red_flag(client):
    r = client.post("/api/intake", json={"session_id": "s2", "specialty": "Cardiology"})
    assert r.json()["talk_sheet"]["opening_script"].startswith("I'd like to talk")
    r = client.post("/api/chat", json={"session_id": "s2", "message": "I have chest pain right now"})
    assert r.text.startswith("If this is happening right now") and r.text.endswith("that helps.")


def test_model_down(client, monkeypatch):
    async def boom(*a, **kw):
        raise RuntimeError("no model")

    async def boom_stream(*a, **kw):
        raise RuntimeError("no model")
        yield ""

    monkeypatch.setattr(llm, "complete", boom)
    monkeypatch.setattr(llm, "stream", boom_stream)
    r = client.post("/api/intake", json={"session_id": "s3", "specialty": "General practice", "visit_type": "New Symptom", "symptoms": ["Fatigue", "Headache"], "duration": "Days"})
    assert "fatigue and headache for a few days" in r.json()["talk_sheet"]["opening_script"]
    assert "can't reach the model" in client.post("/api/chat", json={"session_id": "s3", "message": "hi"}).text
    r = client.post("/api/upload", data={"session_id": "s3"}, files={"file": ("photo.jpg", b"\xff\xd8\xff fake", "image/jpeg")})
    assert r.status_code == 200 and r.json()["file_summary"]  # sample fallback, fixed summary


def test_helpers():
    assert sheets.parse_model_json('text ```json\n{"a": 1}\n``` more') == {"a": 1}
    assert sheets.parse_model_json("no json") is None
    assert llm.strip_thinking("<think>x</think>Hello") == "Hello"
    f = llm.ThinkFilter()
    out = "".join(f.feed(c) for c in ["Hi <th", "ink>secret</thi", "nk> there", " <b>"]) + f.flush()
    assert out == "Hi  there <b>"
    assert sheets.grounded("value 11 ng/mL", sheets._numbers("Ferritin 11,0 ng/mL")) and not sheets.grounded("value 12", sheets._numbers("11.0"))
    assert sheets.grounded("TSH is 4.85 mIU/L. Check fT3, fT4, B12 and HbA1c?", sheets._numbers("TSH 4.85 mIU/L"))
    assert documents.is_pdf("x.bin", None, b"%PDF-1.7")
