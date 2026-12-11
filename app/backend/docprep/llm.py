"""The only module that talks to the model server."""
import json
import re
from collections.abc import AsyncIterator

import httpx

from . import config

_model: str | None = None

THINK_TAGS = [("<think>", "</think>"), ("<thought>", "</thought>")]


async def model_name(client: httpx.AsyncClient) -> str:
    global _model
    if config.MODEL:
        return config.MODEL
    if _model is None:
        r = await client.get(f"{config.BASE_URL}/models")
        r.raise_for_status()
        _model = r.json()["data"][0]["id"]
    return _model


def strip_thinking(text: str) -> str:
    for start, end in THINK_TAGS:
        text = re.sub(re.escape(start) + r".*?" + re.escape(end), "", text, flags=re.S)
        if start in text:  # unterminated block
            text = text.split(start)[0]
    return text.strip()


class ThinkFilter:
    """Removes <think>...</think> blocks from a token stream."""

    def __init__(self) -> None:
        self.buf = ""
        self.end: str | None = None

    def feed(self, chunk: str) -> str:
        self.buf += chunk
        out = ""
        while True:
            if self.end:
                i = self.buf.find(self.end)
                if i < 0:
                    self.buf = self.buf[-len(self.end):]
                    return out
                self.buf = self.buf[i + len(self.end):]
                self.end = None
                continue
            hits = [(self.buf.find(s), s, e) for s, e in THINK_TAGS if s in self.buf]
            if hits:
                i, s, e = min(hits)
                out += self.buf[:i]
                self.buf = self.buf[i + len(s):]
                self.end = e
                continue
            # hold back a possible partial opening tag
            keep = 0
            for s, _ in THINK_TAGS:
                for n in range(len(s) - 1, 0, -1):
                    if self.buf.endswith(s[:n]):
                        keep = max(keep, n)
                        break
            out += self.buf[: len(self.buf) - keep]
            self.buf = self.buf[len(self.buf) - keep:]
            return out

    def flush(self) -> str:
        out = "" if self.end else self.buf
        self.buf = ""
        return out


async def complete(messages: list[dict], *, max_tokens: int = 700, temperature: float = 0.2, json_schema: dict | None = None) -> str:
    """One non-streamed completion. With json_schema the server is asked to constrain the output."""
    async with httpx.AsyncClient(timeout=config.TIMEOUT_S) as client:
        payload = {"model": await model_name(client), "messages": messages, "max_tokens": max_tokens, "temperature": temperature, "stream": False, **config.EXTRA_BODY}
        if json_schema:
            payload["response_format"] = {"type": "json_schema", "json_schema": {"name": "talk_sheet", "strict": True, "schema": json_schema}}
        r = await client.post(f"{config.BASE_URL}/chat/completions", json=payload)
        if r.status_code >= 400 and json_schema:  # server does not support response_format
            payload.pop("response_format")
            r = await client.post(f"{config.BASE_URL}/chat/completions", json=payload)
        r.raise_for_status()
        return strip_thinking(r.json()["choices"][0]["message"].get("content") or "")


async def stream(messages: list[dict], *, max_tokens: int = 450, temperature: float = 0.4) -> AsyncIterator[str]:
    """Streams the reply as plain text chunks."""
    think = ThinkFilter()
    async with httpx.AsyncClient(timeout=config.TIMEOUT_S) as client:
        payload = {"model": await model_name(client), "messages": messages, "max_tokens": max_tokens, "temperature": temperature, "stream": True, **config.EXTRA_BODY}
        async with client.stream("POST", f"{config.BASE_URL}/chat/completions", json=payload) as r:
            r.raise_for_status()
            async for line in r.aiter_lines():
                if not line.startswith("data:"):
                    continue
                data = line[5:].strip()
                if data == "[DONE]":
                    break
                try:
                    delta = json.loads(data)["choices"][0].get("delta", {}).get("content")
                except (ValueError, KeyError, IndexError):
                    continue
                if delta and (text := think.feed(delta)):
                    yield text
    if tail := think.flush():
        yield tail
