"""Turns an uploaded file into text, on this machine."""
import base64

import pymupdf

from . import config, llm, prompts

# Synthetic lab report, used only when an image cannot be read and the sample fallback is on.
SAMPLE_LAB_TEXT = """Laborbefund (synthetisches Beispiel)
Patient: Alex Weber
Kleines Blutbild
Haemoglobin 13.4 g/dL (Referenz 12.0-16.0)
Leukozyten 6.1 /nL (Referenz 4.0-10.0)
Eisenstoffwechsel
Ferritin 11.0 ng/mL (Referenz 15-150) - erniedrigt
Schilddruese
TSH 4.85 mIU/L (Referenz 0.40-4.00) - leicht erhoeht
Vitamin D (25-OH) 31 ng/mL (Referenz 30-100)
"""


def is_pdf(filename: str, content_type: str | None, data: bytes) -> bool:
    return data[:5] == b"%PDF-" or (content_type or "") == "application/pdf" or filename.lower().endswith(".pdf")


def pdf_text(data: bytes) -> str:
    with pymupdf.open(stream=data, filetype="pdf") as doc:
        return "\n".join(page.get_text() for page in doc).strip()


async def image_text(data: bytes, content_type: str | None) -> str:
    """Asks the model to transcribe the image. Raises if the model or server cannot take images."""
    if not config.VISION:
        raise RuntimeError("vision is switched off")
    uri = f"data:{content_type or 'image/jpeg'};base64,{base64.b64encode(data).decode()}"
    text = await llm.complete(
        [{"role": "user", "content": [{"type": "text", "text": prompts.VISION_TRANSCRIBE}, {"type": "image_url", "image_url": {"url": uri}}]}],
        max_tokens=900, temperature=0.0,
    )
    if len(text) < 20:
        raise RuntimeError("no text recognised")
    return text
