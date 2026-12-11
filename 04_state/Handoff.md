---
status: current
last_updated: 2026-12-11
---

# Handoff

## Current phase

App built and containerised; video production starts (16:35). Hacking ends 17:00, presentations 17:15. No real model has been connected yet.

## Last done

- Frontend `app/frontend`: all screens in the designers' design ("Smarter Patient", green palette, three-step onboarding, Talk Sheet as card deck). `MockProvider` (scripted) and `BackendProvider`; `?provider=mock` in the URL forces the scripted demo.
- Backend `app/backend`: FastAPI in front of any OpenAI-compatible model server (default Lemonade, `localhost:13305`); limits, number check and red-flag sentence in code. 4 tests pass against a fake model.
- Docker: `app/Dockerfile`, `app/compose.yaml`, `app/DOCKER.md`. Built and run on the Mac against a stand-in model.
- Video: brief in `03_pitch/2026-12-11_demo-video-brief.md`, captures in `03_pitch/screens/`.
- Plan `01_plan/plan.md` (decisions 1-9); first mockup https://claude.ai/artifact/B4tUCBUBkRQkR1yu3PwKsg (old look, source in `01_plan/mockup/`).
- Everything is pushed to `https://github.com/dr-nero/docprep` (public). Commits and pushes need no further permission (see `CLAUDE.md`).

## Next step

1. Produce the video from the brief (Niels).
2. On the AMD laptop (Ubuntu): install Lemonade and a model, `docker compose up --build -d` in `app/`, check `/api/health`, run the flow, tune `app/backend/docprep/prompts.py` on real output. If that works before the edit is final, re-record the captures there.
3. Submit on `localhack.copernicusberlin.org`.

## Open decisions

- Model: MedGemma 2 E4B or Gemma 4 fallback, by measurement on the AMD laptop.
- GAIA: not built. Build the document agent on the AMD laptop, or present it as a next step.
- Design vs. contract: the design shows reminders with title and detail and a labelled opening; the app keeps single-line reminders and sentence bullets. Change the contract or keep it.
- The repo and folder are still called `docprep`; the product is now "Smarter Patient".

## Blockers

- AMD laptop not ready; this Mac (M2, 8 GB) cannot run the model.

## Pending external input

- Submission requirements on `localhack.copernicusberlin.org`.
- Whether image input works through Lemonade (otherwise the backend answers images with the bundled sample lab text).
- A source for the "patients forget their questions" claim in the video, or drop the number.
