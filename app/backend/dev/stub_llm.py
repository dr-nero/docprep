"""Stand-in for the model server, for developing without a model. NOT a model: canned answers.

    uv run uvicorn dev.stub_llm:app --port 13305
"""
import asyncio
import json

from fastapi import FastAPI, Request
from fastapi.responses import StreamingResponse

app = FastAPI()


@app.get("/api/v1/models")
async def models() -> dict:
    return {"data": [{"id": "stub-model"}]}


@app.post("/api/v1/chat/completions")
async def completions(request: Request):
    body = await request.json()
    system = str(body["messages"][0]["content"])
    user = str(body["messages"][-1]["content"])
    if body.get("stream"):
        text = "<think>canned</think>That is useful for your doctor to know. Try to say when it started and how often it happens. Is there anything that makes it better or worse?"

        async def gen():
            for word in text.split(" "):
                await asyncio.sleep(0.03)
                yield "data: " + json.dumps({"choices": [{"delta": {"content": word + " "}}]}) + "\n\n"
            yield "data: [DONE]\n\n"

        return StreamingResponse(gen(), media_type="text/event-stream")
    if "Talk Sheet" in system:
        has_doc = "Ferritin" in user
        content = "```json\n" + json.dumps({
            "opening_script": "I've been tired for several weeks and I'd like to understand what is behind it.",
            "questions": (["My ferritin is 11.0 ng/mL, below the range. Could this explain my fatigue?", "My TSH is 4.85 mIU/L. Should we check fT3 and fT4?"] if has_doc else [])
            + ["What could be causing this, and what should we rule out first?", "Which tests make sense now?", "My vitamin B12 is 999 pg/mL, is that fine?"],
            "document_insights": [{"marker": "Ferritin: 11.0 ng/mL (low)", "plain_english": "Stored iron in the body."}, {"marker": "TSH: 4.85 mIU/L (high)", "plain_english": "Signal that steers the thyroid."}] if has_doc else [],
            "reminders": ["Current medication and supplements", "Worse in the afternoon"],
        }) + "\n```"
    else:
        content = "This is a lab report. Ferritin is flagged as low at 11.0 ng/mL and TSH as slightly high at 4.85 mIU/L. Ferritin is the body's iron store and TSH steers the thyroid. Your doctor can tell you what this means for you."
    return {"choices": [{"message": {"role": "assistant", "content": content}}]}
