---
status: current
last_updated: 2026-12-11
---

# Handoff

## Current phase

App finished for the day and containerised; 2-minute demo video produced (`03_pitch/smarter-patient-demo.mp4` + `03_pitch/smarter-patient-demo-no-vo.mp4`, 17:01). Hacking ends 17:00, presentations 17:15. No real model has been connected yet.

## Last done

- Frontend `app/frontend`: three-step onboarding, chat, Talk Sheet as card deck, in the designers' design. Product name "Smarter Patient", shown in the top bar during onboarding only. `MockProvider` (scripted) and `BackendProvider`; `?provider=mock` in the URL forces the scripted demo.
- Backend `app/backend`: FastAPI in front of any OpenAI-compatible model server (default Lemonade, `localhost:13305`); limits, number check and red-flag sentence in code. 4 tests pass against a fake model.
- Docker: `app/Dockerfile`, `app/compose.yaml`, `app/DOCKER.md`. Built and run on the Mac against a stand-in model.
- Root `README.md`: front page with screenshots, architecture and an honest status table.
- Video: both 2:00 1080p H.264 MP4 deliverables rendered, visually verified, and pushed to `origin/main` (`03_pitch/smarter-patient-demo.mp4` with full Part 1–3 neural VO + music/SFX explaining the waiting-room/privacy problem and solution, and `03_pitch/smarter-patient-demo-no-vo.mp4` without VO; ~22–23 MB each, exact 120.0s; branded "Smarter Patient" throughout; angled 0:33 phone shot removed). Intermediate build files (`03_pitch/video_build/`, `03_pitch/video_assets/`) are git-ignored.
- Plan `01_plan/plan.md` (decisions 1-9). The first mockup at https://claude.ai/artifact/B4tUCBUBkRQkR1yu3PwKsg shows the old look.
- Pushed to `https://github.com/dr-nero/docprep` (public). Commits and pushes need no further permission (see `CLAUDE.md`).

## Next step

1. Review/play `03_pitch/smart-patient-demo.mp4` (and `smart-patient-demo-no-vo.mp4`) before 17:00, decide if any tweak is needed, and submit on `localhack.copernicusberlin.org`.
2. On the AMD laptop (Ubuntu): install Lemonade and a model, `docker compose up --build -d` in `app/`, check `/api/health`, run the flow, tune `app/backend/docprep/prompts.py` on real output.

## Open decisions

- Model: MedGemma 2 E4B or Gemma 4 fallback, by measurement on the AMD laptop.
- GAIA: not built. Build the document agent on the AMD laptop, or present it as a next step.
- Design vs. contract: the design shows reminders with title and detail and a labelled opening; the app keeps single-line reminders and sentence bullets.
- The new lab report in `00_inbox/` names a lab ("MVZ Labor Spree Berlin"): check that this is not a real lab's name before it appears in the video or on stage.

## Blockers

- AMD laptop not ready; this Mac (M2, 8 GB) cannot run the model.

## Pending external input

- Submission requirements on `localhack.copernicusberlin.org`.
- Whether image input works through Lemonade (otherwise the backend answers images with the bundled sample lab text).
- A source for the "patients forget their questions" claim in the video, or keep it without a number.

## Running on Niels' Mac

Docker Desktop and the containers `docprep-app` and `docprep-stub` (http://localhost:8000). Stop with `docker rm -f docprep-app docprep-stub`.
