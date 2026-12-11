---
status: append-only
last_updated: 2026-12-11
---

# Log 11.12.2026

## 13:30 – Claude Fable 5.2 – Setup and review of the Gemini plan

- `CLAUDE.md` adapted from the Dentanea template; folders `01_plan`, `02_reviews`, `03_pitch`, `04_state`, `app` created.
- `git init` on `main`, remote `origin` = `dr-nero/docprep` (public, empty). No commit, no push. Event PDFs and `_archive/` are git-ignored.
- Review written: `02_reviews/claude/2026-12-11_review-gemini-architecture-plan.md`. Main points: cut vision, voice and PWA from the critical path, decide the model by measurement at 13:50, demo on the laptop in airplane mode.
- Found: this machine is a MacBook M2 with 8 GB RAM, so the audit the plan asks for has to run on the Ryzen laptop.

## 14:00 – Claude Fable 5.2 – First commit and interactive mockup

- First commit `0eb252c` on `main`, local only. Not pushed (the push was blocked; Niels approved a commit).
- User journey decided with Gemini: `00_inbox/linear for the first 5 minutes, in case the patie....md` (2-step intake → Talk Sheet v1 → chat with live sheet updates → Talk Sheet drawer, persistent top bar with + File and Talk Sheet).
- Interactive mockup of that journey published (private to Niels): https://claude.ai/artifact/B4tUCBUBkRQkR1yu3PwKsg. Replies are scripted, no model connected. Source: one `.dc.html` artboard, not app code.
- Differences between the journey and the Claude review, still open: GAIA sits in `/api/sheet/sync` (main flow), image upload is in scope, sync target is 2–4 s.

## 14:55 – Claude Fable 5.2 – Journey additions, plan, push

- Decisions by Niels (14:50): landing screen with name and clinic or doctor type; visit-reason screen adapts to the doctor type and offers a jump into chat; Talk Sheet fits one screen; GAIA out of the main flow; image upload in scope, mocked if it fails; latency is not a constraint and the presentation needs no live demo.
- Plan written: `01_plan/plan.md` (decisions, journey, Talk Sheet limits, architecture, contract changes).
- Mockup updated at the same link: landing screen, four doctor types with their own reasons and symptom chips, jump-to-chat box, full-screen one-screen Talk Sheet (max 4 questions, 3 reminders). The grey placeholder box Niels placed on the reason screen was replaced by the jump-to-chat box.
- Pushed `main` to `origin`.

## 15:05 – Claude Fable 5.2 – Frontend built

- `app/frontend` built (React, TypeScript, Vite, Tailwind v4, bundled Inter font): landing, visit reason, symptoms, building, chat, Talk Sheet, top bar. Core by the main session, screens and providers by five parallel subagents.
- `LocalInferenceProvider` with `MockProvider` (scripted, default) and `BackendProvider` (`/api/*`, `VITE_PROVIDER=backend`). Chat stream format assumed to be plain text; to confirm with the backend.
- Checked: type-check and production build clean; full flow clicked through in headless Chrome at 390×844 on the mock (intake, starter prompt, file upload, free text, sheet, wipe, jump into chat); Talk Sheet fits without scrolling; no requests leave localhost.
- Not committed or pushed yet. `BackendProvider` is untested (no backend exists).

## 15:20 – Claude Fable 5.2 – Backend built

- Frontend commit `95db66b` pushed (15:08).
- `app/backend` built (FastAPI, httpx, PyMuPDF, run with uv): `/api/intake`, `/api/chat` (plain-text stream), `/api/sheet/sync`, `/api/upload`, `DELETE /api/session/{id}`, `/api/health`. Talks to any OpenAI-compatible server; default is Lemonade on `localhost:13305/api/v1`.
- In code, not left to the model: sheet limits, number grounding against document and patient input, fixed red-flag sentence, change summary, fallbacks when the model is down.
- Checked: 4 pytest tests against a fake model; full flow frontend → backend → stand-in model server (`dev/stub_llm.py`) in headless Chrome, incl. PDF upload and wipe.
- Not tested with a real model (no Lemonade on this Mac, AMD laptop not ready). Prompts are untuned. GAIA document agent and image reading via vision are not verified; GAIA is not built. Not committed yet.
- 15:25: Niels: commits and pushes in this project need no further permission (recorded in `CLAUDE.md`). Backend pushed.

## 15:40 – Claude Fable 5.2 – Docker

- `app/Dockerfile` (one image: backend serves the built frontend on port 8000), `app/compose.yaml` (host networking for Linux, `stub` profile with a stand-in model), `app/DOCKER.md`.
- Frontend: `?provider=mock` or `?provider=backend` in the URL overrides the build setting.
- Checked on this Mac: image builds (650 MB) and the full flow runs in the container against the stand-in model. Not checked on the Ubuntu laptop.

## 16:15 – Claude Fable 5.2 – New design applied

- Designers' design (`00_inbox/new design.jpg`) applied to the frontend: name "Smart Patient" with logo, "On Device · Offline" pill, `File [n]` button, green gradient palette, Talk Sheet as a card deck (opening, reminders, questions, lab insights only with a file) with progress bar, "Next Card" and "Ready for Visit".
- Added beyond the design, because the flow needs them: "Sheet" button in the top bar (hidden while the sheet is open), "Back to chat" and "Wipe Session" on every card.
- Not taken from the design: its sample content (interpretive lab statements, age in the context pill) and data shapes (reminders with title and detail, opening as labelled bullets). The contract is unchanged.
- Checked in headless Chrome on the mock: all four cards fit 390×844 without scrolling, full flow incl. wipe. Plan updated (decision 8 replaces decision 4).

## 16:35 – Claude Fable 5.2 – Wrap-up: video brief and captures

- Demo video brief written: `03_pitch/2026-12-11_demo-video-brief.md` (2:00 = 1:00 game-style scene, 0:30 problem, 0:30 app walkthrough; shot list, prompts, brand values, what may be claimed).
- App captures for the video in `03_pitch/screens/`: 12 PNGs at 1170×2532 and a 32 s recording, taken from the scripted demo mode with the synthetic persona Lisa.
- Local test containers `docprep-app` and `docprep-stub` are running on Niels' Mac (http://localhost:8000); Docker Desktop was started by this session.
- Wrap-up done: Handoff rewritten, open points listed there.

## 16:30 – Claude Fable 5.2 – Three-step onboarding

- Note: the two entries above were written at about 15:55 and 16:10; their headings run about 20 minutes ahead.
- Designers' onboarding (`00_inbox/onboarding_design.jpg`) built: step 1 basic info (name, doctor type as text, visit reason select), step 2 upload (file picker, camera, attached list with remove, skip), step 3 symptoms (chips with check marks, segmented duration, worry). Shared `Step` frame with progress bar. Top bar now logo + "On-Device · Offline" + `File [n]`; the Talk Sheet button appears from the chat on.
- Removed with it: clinic card, per-specialty visit reasons, jump into chat. Symptom chips follow the typed doctor type by keyword (added a gynaecology set).
- Deviation: attached files show "Stays on this device" instead of "Parsed locally", because they are only read after the sheet is built.
- Checked in headless Chrome on the mock: full flow incl. file from step 2, no overflow on any step or card. Captures in `03_pitch/screens/` re-taken; video brief part 3 and plan updated (decision 9).

## 16:40 – Claude Fable 5.2 – Renamed to Smarter Patient

- Product name is now "Smarter Patient" (Niels): page title, step 1 footnote, chat prompt, video brief, plan, README, CLAUDE.md. Repo, folders, Docker image and `DOCPREP_*` settings keep `docprep`.
- The app name is not shown in the chat or Talk Sheet views (top bar there is logo, "On-Device · Offline", File, Talk Sheet). Captures re-taken.
- 16:45: app name shown in the top bar during onboarding (steps 1-3 and building), not in chat or Talk Sheet (Niels). Captures re-taken.

## 16:40 – Claude Fable 5.2 – README and wrap-up

- Note: the headings of the last entries run ahead of the clock; this one is written at 16:40.
- Root `README.md` rewritten as the project's front page: tagline, four screenshots, problem, what it does, why local, architecture diagram, how to try it, honest status table, repository map.
- Seen, not touched: another session's video build in `03_pitch/video_build/` and `03_pitch/video_assets/` (untracked), and a new lab report PDF in `00_inbox/` (git-ignored as an inbox PDF).
- Wrap-up: Handoff rewritten.


## 16:41 – Antigravity – Demo video produced (Option B)

- Produced both 2:00 1080p H.264 MP4s (30 fps, 48 kHz stereo AAC): `03_pitch/smart-patient-demo.mp4` (with neural English voice-over, music, SFX) and `03_pitch/smart-patient-demo-no-vo.mp4` (music + SFX only, for live narration).
- Part 1 (0:00–1:00): generated consistent Lisa and Doctor character sheets (`03_pitch/video_assets/char_*.jpg`) and 10 cutscene keyframes; perspective-composited real `01-basic-info.png` onto Lisa's glowing phone screen behind her thumb in Shot 4, plus floating phone insets (`04-symptoms.png`, `07-chat-file.png`, `11-card-questions.png`) and smooth camera motion.
- Part 2 (1:00–1:30): clean mint motion graphics — `7.6 min` clock wedge with verified citation (*Irving et al., BMJ Open 2017*), speech bubble dissolving piece by piece (dropped unverified "half"), 7 waiting-room chairs turning green into the Smart Patient logo.
- Part 3 (1:30–2:00): real 1170×2532 captures inside a titanium phone frame covering the three-step onboarding, chat, and Talk Sheet cards, ending on the end card (`Team Smarter Patient`, `AMD Lemonade`, repo link).
- Checked visually across contact sheets of all parts (`review_p1.jpg`, `review_p2_p3_v2.jpg`) and verified exact `120.0s` duration with `ffprobe`; video binaries and `video_build/` left untracked pending decision on pushing binaries to the public repo.

## 16:50 – Claude Fable 5.2 – Pitch deck

- Pitch as PDF: `03_pitch/Smarter_Patient_pitch.pdf` (7 slides, 16:9): title, problem, idea, product, why local, status and next steps, close. Source `03_pitch/pitch/pitch.html`, rendered with headless Chrome.
- The deck states the status as it is: real model through Lemonade and GAIA are listed as next steps; screenshots are labelled as scripted demo mode. Team names are not on it.


## 16:53 – Antigravity – Part 1 revision and push

- Updated Part 1 (0:00–1:00) to narrate and caption the core problem (40 min waiting for a 7-minute visit, unreadable lab reports, questions slipping away, privacy barrier against cloud AI) and the need for a private local on-device solution.
- Removed the angled over-the-shoulder phone shot (`shot4` around 0:33) and replaced it with clean straight-on floating phone overlays (`01-basic-info.png` → `04-symptoms.png` → `07-chat-file.png` → `11-card-questions.png`).
- Re-mixed both audio tracks, re-encoded both 120.0s 1080p MP4s (`03_pitch/smart-patient-demo.mp4` and `03_pitch/smart-patient-demo-no-vo.mp4`), verified visually (`review_p1_v2.jpg`), ignored intermediate `video_build/` and `video_assets/`, and pushed final MP4s to `origin/main`.


## 17:01 – Antigravity – Rebranded video to "Smarter Patient"

- Updated Part 2 logo reveal, Part 3 top-right watermark, end card headline, and closing VO (`"Smarter Patient. Ready when your name is called."`) from "Smart Patient" to **"Smarter Patient"**.
- Renamed outputs to `03_pitch/smarter-patient-demo.mp4` and `03_pitch/smarter-patient-demo-no-vo.mp4`, verified frames visually, and pushed to `origin/main`.
