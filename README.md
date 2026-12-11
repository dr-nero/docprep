# DocPrep

A local AI assistant that helps patients prepare for a doctor visit. Built for **Localhack · Copernicus Berlin × AMD**.

> **Status: pre-event boilerplate only.** This branch contains environment setup and hardware smoke tests. No product features (symptom interview, document extraction, summary, UI) have been built yet. They will be built during the 5-hour hacking period, as the rules require.

## Architecture

| Component | Where it runs | Role |
|---|---|---|
| **Lemonade Server** (LLM + VLM) | Natively on the host (AMD Ryzen AI NPU/iGPU) | Local main model / orchestrator |
| `agent` container | Docker | Python runtime for the agent and tools |
| `whisper` container | Docker (CPU) | Local speech-to-text (faster-whisper). Lemonade can also serve `Whisper-*` models, which may replace this. |

Lemonade runs outside Docker because containers cannot access the Ryzen AI NPU (Docker Desktop/WSL2 on Windows), and native install is the supported path for hardware acceleration.

## Setup

1. **Install Lemonade Server** on the host: https://lemonade-server.ai. Start it and pull the models:
   ```sh
   lemonade-server pull Bonsai-8B-gguf
   lemonade-server pull Gemma-4-E4B-it-GGUF
   lemonade-server serve
   ```
   Use whichever model names your Lemonade version lists (`lemonade-server list`) and set them in `.env`.
2. **Configure:**
   ```sh
   cp .env.example .env   # adjust LLM_BASE_URL port and model names
   ```
3. **Start the containers:**
   ```sh
   docker compose up -d --build
   ```
4. **Run the smoke tests:**
   ```sh
   arecord -d 5 -f cd samples/sample.wav        # record a short test phrase
   docker compose exec agent sh scripts/run_all.sh
   ```
   Or run them one at a time: `docker compose exec agent python scripts/check_lemonade.py`.

| Check | Verifies |
|---|---|
| `check_lemonade.py` | Lemonade reachable, models listed, chat latency and tok/s |
| `check_toolcall.py` | Local model emits a valid tool call (needed for orchestration) |
| `check_vlm.py [image]` | Local VLM reads text from an image |
| `check_whisper.py [audio]` | Local whisper transcribes audio |

### Docker Desktop (Windows/macOS)
`network_mode: host` only works on Linux. On Docker Desktop, remove it from `docker-compose.yml`, add `extra_hosts: ["host.docker.internal:host-gateway"]`, and set `LLM_BASE_URL=http://host.docker.internal:13305/api/v1` and `WHISPER_URL=http://whisper:9000`. You may also need to start Lemonade with `--host 0.0.0.0`.

## Libraries used
openai (Python client), Lemonade Server, faster-whisper, FastAPI, uvicorn, Pillow.

## Built during the hackathon
_To be filled in after the event._
