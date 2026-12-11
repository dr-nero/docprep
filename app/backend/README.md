# DocPrep backend

FastAPI server between the frontend and a local, OpenAI-compatible model server (AMD Lemonade). Contract and decisions: `01_plan/plan.md`.

## Run

Needs [uv](https://docs.astral.sh/uv/) (`curl -LsSf https://astral.sh/uv/install.sh | sh`); it fetches Python 3.12 and the dependencies itself.

```
uv sync
uv run uvicorn docprep.main:app --port 8000      # the frontend's dev proxy expects port 8000
curl localhost:8000/api/health                   # shows whether the model server answers and which model is used
uv run pytest
```

Then in `app/frontend`: `VITE_PROVIDER=backend npm run dev`.

Without a model, a stand-in with canned answers lets you develop the whole flow:

```
uv run uvicorn dev.stub_llm:app --port 13305
```

## Settings (environment variables)

| Variable | Default | Meaning |
|---|---|---|
| `DOCPREP_LLM_BASE_URL` | `http://localhost:13305/api/v1` | OpenAI-compatible endpoint (Lemonade's default port) |
| `DOCPREP_MODEL` | first model the server lists | Model name as the server reports it |
| `DOCPREP_EXTRA_BODY` | `{}` | JSON merged into every chat request, e.g. a switch to turn thinking off |
| `DOCPREP_VISION` | `1` | Send uploaded images to the model |
| `DOCPREP_IMAGE_SAMPLE_FALLBACK` | `1` | If an image cannot be read, use the bundled synthetic lab text (the "mocked" image feature). Set `0` for an honest error message |
| `DOCPREP_TIMEOUT_S` | `120` | Timeout per model call |

## Endpoints

| Endpoint | In | Out |
|---|---|---|
| `POST /api/intake` | `{ session_id, specialty, visit_type?, symptoms?, duration?, worry? }` | `{ assistant_greeting, talk_sheet }` |
| `POST /api/chat` | `{ session_id, message }` | reply as a plain-text stream |
| `POST /api/sheet/sync` | `{ session_id }` | `{ talk_sheet, last_change_summary }` |
| `POST /api/upload` | multipart `session_id`, `file` (PDF or image) | `{ file_summary, talk_sheet, last_change_summary }` |
| `DELETE /api/session/{id}` | | `{ wiped: true }` |
| `GET /api/health` | | model server status |

## How it works

- **Chat** streams straight from the model. `<think>` blocks are filtered out.
- **Talk Sheet** updates are one direct model call that returns the whole sheet as JSON (`response_format` with a JSON schema; if the server rejects that, the call is repeated without it and the JSON is parsed defensively).
- **Checked in code, not left to the model** (`docprep/sheet.py`): the size limits (4 questions, 3 lab notes, 3 reminders); every number in the sheet must occur in the document or in what the patient typed, otherwise the entry is dropped; lab notes only exist with a document; the change summary is computed from the difference; unchanged questions keep their id.
- **Urgent symptoms** (`RED_FLAGS` in `docprep/prompts.py`) put a fixed "tell the staff now" sentence in front of the reply.
- **If the model is down** the app keeps working: intake falls back to a template sheet, chat says it cannot reach the model, sync leaves the sheet as it is.
- **State** is in memory only and gone on wipe or restart. Nothing is written to disk.
- **Files:** PDFs are read with PyMuPDF. Images go to the model's vision input.

## Not built

- **GAIA document agent.** GAIA is not installed on the development machine, so its SDK could not be checked. The place for it is the chat path when a document is present (`chat()` in `docprep/main.py`).
- **Scanned PDFs** (no text layer) are not OCR'd.

## Model server on the Ubuntu laptop

Not tested by us; taken from the Lemonade docs and guides, check against `lemonade --help` on the machine:

1. Install Lemonade (Ubuntu 24.04: the `lemonade-team` stable PPA, package `lemonade-server`), see https://lemonade-server.ai/docs/.
2. Install a GPU backend: `sudo lemonade backends install llamacpp:vulkan`.
3. Pull a model. From the catalog: `lemonade pull Gemma-4-E2B-it-GGUF`. A custom GGUF: `lemonade pull user.MedGemma2 --checkpoint "ggml-org/medgemma-2-E4B-it-GGUF:Q4_K_M" --recipe llamacpp` (older versions call the command `lemonade-server`).
4. Run it, then check `curl localhost:13305/api/v1/models` and `curl localhost:8000/api/health`.
