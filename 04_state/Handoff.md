---
status: current
last_updated: 2026-12-11
---

# Handoff

## Current phase

Frontend built and running on the scripted mock (15:05). No backend yet. Hacking ends 17:00.

## Last done

- Frontend in `app/frontend` (see its `README.md`): all screens, mock and backend providers. Verified on the mock in headless Chrome. Not committed yet.
- Plan: `01_plan/plan.md` (decisions 1–7, journey, Talk Sheet limits, architecture, contract changes).
- Mockup, scripted, private to Niels: https://claude.ai/artifact/B4tUCBUBkRQkR1yu3PwKsg
- Review of the first Gemini plan: `02_reviews/claude/2026-12-11_review-gemini-architecture-plan.md`.
- `main` pushed to `https://github.com/dr-nero/docprep` (public).

## Next step

Backend in `app/backend` with `/api/intake`, `/api/chat`, `/api/sheet/sync`, `/api/upload` calling Lemonade directly. GAIA document agent only after the main flow works.

## Open decisions

- Commit and push of `app/frontend` (needs Niels' go).
- Chat stream format between backend and frontend (frontend assumes plain text chunks).
- Model: MedGemma 2 E4B or Gemma 4 fallback, by measurement on the demo laptop.
- Which laptop runs the model, and whether Lemonade runs on it.
- Presentation format without a live demo (recorded video or click-through).

## Blockers

- This session runs on a MacBook M2 with 8 GB RAM; real inference needs the other laptop.

## Pending external input

- Submission requirements on `localhack.copernicusberlin.org`.
- Whether image input works through Lemonade (otherwise mocked, decision 6).
