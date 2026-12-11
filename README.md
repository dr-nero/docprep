<h1 align="center">Smarter Patient</h1>

<p align="center">
  <b>Ready in two minutes if your name gets called. Smarter every minute you wait.</b><br>
  A waiting-room companion that turns dead time into a prepared doctor's visit, on a local AI model. Nothing leaves the device.
</p>

<p align="center">
  <img src="03_pitch/screens/01-basic-info.png" width="190" alt="Step 1: name, doctor type and reason for the visit">
  <img src="03_pitch/screens/04-symptoms.png" width="190" alt="Step 3: symptoms, duration and main worry">
  <img src="03_pitch/screens/07-chat-file.png" width="190" alt="Chat with an uploaded lab report">
  <img src="03_pitch/screens/11-card-questions.png" width="190" alt="Talk Sheet card with questions to tick off">
</p>

<p align="center">
  Built in one afternoon at <b>LOCAL HACK | Copernicus Berlin × AMD</b>, Berlin, 11 December 2026.
</p>

---

## The problem

A doctor's appointment is short, and most patients walk in unprepared: nervous, with half their questions forgotten and a lab report they cannot read. The time that could fix this already exists. It is spent staring at a clock in the waiting room.

## What Smarter Patient does

1. **Three quick steps.** Who you are seeing and why, an optional lab report or referral, and what you are noticing.
2. **A Talk Sheet right away.** Even if you are called after two minutes, you have something to read from.
3. **Still waiting? Keep talking.** Every chat message and every uploaded document sharpens the sheet in the background.
4. **In the room.** Four cards: a 30-second opening, things not to forget, your top questions to tick off, and your lab values in plain language.
5. **Wipe Session.** One tap clears the chat, the files and the sheet.

It is a preparation and communication aid. It does not diagnose and does not replace medical advice.

## Why local

Health data is the last thing that should travel to someone else's server from a waiting room. The app sends inference to a model server on the same machine and nowhere else. The interface loads no fonts, icons or scripts from the internet, so it works with the network switched off.

## How it works

```mermaid
flowchart LR
    UI["Phone UI<br/>React, Vite, Tailwind"] -->|"/api"| API["Backend<br/>FastAPI"]
    API -->|"OpenAI-compatible API<br/>localhost:13305"| LLM["Local model server<br/>AMD Lemonade"]
    API --> PDF["PDF text<br/>PyMuPDF"]
    API --> CHECKS["Checks in code<br/>limits, numbers, red flags"]
```

- **Chat** streams from the local model.
- **The Talk Sheet** is rewritten by one model call after each turn and returned as JSON.
- **The parts that must not go wrong are code, not prompts:**
  - every number on the sheet has to occur in the uploaded document or in what the patient typed, otherwise the entry is dropped;
  - the sheet has fixed limits (4 questions, 3 lab notes, 3 reminders);
  - urgent symptoms trigger a fixed "tell the staff now" sentence;
  - if the model is unreachable, the app keeps working with a template sheet.
- **One door to the model.** The UI talks only to a `LocalInferenceProvider`: a scripted mock, the backend today, an on-device runtime later.

## Try it

**Scripted demo, no model needed**

```bash
cd app/frontend
npm install
npm run dev          # http://localhost:5173
```

**Whole app in Docker** (Linux, with a model server such as AMD Lemonade on `localhost:13305`)

```bash
cd app
docker compose up --build -d      # http://localhost:8000
curl localhost:8000/api/health    # is the model answering, and which one
```

No model yet? `docker compose --profile stub up --build` adds a stand-in with canned answers, and `http://localhost:8000/?provider=mock` runs the scripted demo from the same container. More in [`app/DOCKER.md`](app/DOCKER.md), [`app/backend/README.md`](app/backend/README.md) and [`app/frontend/README.md`](app/frontend/README.md).

## Status

Honest state at the end of the hackathon day:

| | |
|---|---|
| Interface, all screens | Built; full flow tested in a headless browser |
| Backend with safety checks | Built; tests pass against a fake model |
| Docker image | Built and run against a stand-in model |
| A real model behind it (AMD Lemonade, MedGemma 2 or Gemma 4) | **Not connected yet.** The screenshots above come from the scripted demo mode |
| Reading photos of documents through the model's vision input | Written, untested |
| AMD GAIA agent for questions about the document | Not built; next step |

## Repository

The repository keeps its working title, `docprep`.

| Folder | Content |
|---|---|
| [`app/frontend`](app/frontend) | The phone UI |
| [`app/backend`](app/backend) | FastAPI backend, prompts, checks, tests |
| [`01_plan`](01_plan) | Decisions, user journey, architecture, API contract |
| [`02_reviews`](02_reviews) | Reviews of earlier plans |
| [`03_pitch`](03_pitch) | Demo video brief and app captures |
| [`04_state`](04_state) | Current state and log of the day |
| [`00_inbox`](00_inbox) | Designs and input documents |

`CLAUDE.md` holds the working rules for the AI agents that helped build this.

## Team

Two developers and two designers, plus AI agents for planning, code and review. All sample data, including the persona "Lisa" and her lab report, is synthetic.
