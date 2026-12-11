"""Minimal local speech-to-text service (faster-whisper on CPU)."""
import os
import tempfile

from fastapi import FastAPI, File, UploadFile
from faster_whisper import WhisperModel

MODEL_NAME = os.getenv("WHISPER_MODEL", "small")
app = FastAPI()
_model = None


def model():
    global _model
    if _model is None:
        _model = WhisperModel(MODEL_NAME, device="cpu", compute_type="int8")
    return _model


@app.get("/health")
def health():
    return {"status": "ok", "model": MODEL_NAME}


@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    suffix = os.path.splitext(file.filename or "")[1] or ".wav"
    with tempfile.NamedTemporaryFile(suffix=suffix) as tmp:
        tmp.write(await file.read())
        tmp.flush()
        segments, info = model().transcribe(tmp.name)
        text = " ".join(s.text.strip() for s in segments)
    return {"text": text, "language": info.language, "model": MODEL_NAME}
