---
status: current
last_updated: 2026-12-11
---

# Handoff

## Current phase

Frontend and backend built; they run together against a stand-in model (15:20). No real model has been connected yet. Hacking ends 17:00.

## Last done

- Frontend `app/frontend`: restyled to the designers' design of 16:00 (`00_inbox/new design.jpg`, "Smart Patient", Talk Sheet as card deck); all screens, `MockProvider` (default) and `BackendProvider`.
- Backend `app/backend` (pushed): see its `README.md` for run, settings, endpoints and what is checked in code.
- Docker: `app/Dockerfile`, `app/compose.yaml`, `app/DOCKER.md`; built and run on the Mac against a stand-in model.
- Plan `01_plan/plan.md`; mockup https://claude.ai/artifact/B4tUCBUBkRQkR1yu3PwKsg (source in `01_plan/mockup/`).

## Next step

On the AMD laptop (Ubuntu): install Lemonade and a model, then `docker compose up --build -d` in `app/` (see `app/DOCKER.md`), check `/api/health`, run the flow and tune the prompts in `app/backend/docprep/prompts.py` on real output. Steps are in `app/backend/README.md` (Lemonade commands there are from the docs, untested).

## Open decisions

- Model: MedGemma 2 E4B or Gemma 4 fallback, by measurement on the AMD laptop.
- GAIA: not built. Build the document agent on the AMD laptop, or present without it.
- Presentation format without a live demo (recorded video or click-through). The scripted mock works without any model.

## Blockers

- AMD laptop not ready; this Mac (M2, 8 GB) cannot run the model.

## Pending external input

- Submission requirements on `localhack.copernicusberlin.org`.
- Whether image input works through Lemonade (otherwise the backend answers images with the bundled sample lab text).
