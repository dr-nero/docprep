---
status: living
last_updated: 2026-12-11
---

# DocPrep plan

State of 11.12.2026, 16:30. Sources: the user journey from Gemini (`00_inbox/linear for the first 5 minutes, in case the patie....md`), the Claude review (`02_reviews/claude/2026-12-11_review-gemini-architecture-plan.md`) and Niels' decisions in chat.

Interactive mockup of the journey: https://claude.ai/artifact/B4tUCBUBkRQkR1yu3PwKsg (scripted, no model).

## Decisions

| # | Decision | Who, when |
|---|---|---|
| 1 | The user journey from Gemini is the baseline: fast intake → Talk Sheet v1 → chat that keeps the sheet current → Talk Sheet view. | Team, 13:50 |
| 2 | A landing screen comes first: greeting, name input, and either the recognised clinic or a choice of doctor type. | Niels, 14:50 |
| 3 | The visit-reason screen adapts to the doctor type, and offers a jump straight into chat. | Niels, 14:50 |
| 4 | The Talk Sheet fits one phone screen without scrolling. | Niels, 14:50 |
| 5 | GAIA stays out of the main flow. Chat and sheet sync call Lemonade directly. | Niels, 14:50 |
| 6 | Image upload is in scope. If it does not work by the freeze, it stays in the UI as a mocked feature. | Niels, 14:50 |
| 7 | Latency is not a design constraint: a powerful laptop runs the model, and the presentation needs no live demo. | Niels, 14:50 |
| 8 | New visual design from the designers (`00_inbox/new design.jpg`): app name "Smarter Patient", green palette, and the Talk Sheet as a deck of cards (opening, reminders, questions, lab insights only with a file), one card per screen. This replaces decision 4 (whole sheet on one screen); the size limits stay. | Designers, 16:00 |
| 9 | New onboarding from the designers (`00_inbox/onboarding_design.jpg`): three steps with a progress bar. 1 basic info (first name, doctor type as free text, visit reason from a list), 2 optional upload of reports, 3 symptoms, duration and worry. This replaces decisions 2 and 3: no clinic recognition, no per-specialty visit reasons, no jump into chat. | Designers, 16:13 |

## User journey

1. **Step 1, basic info.** First name, type of doctor (free text), "What brings you today?" (New Symptom, Follow-up, Routine Checkup).
2. **Step 2, upload.** Optional: PDF or image, by file picker or camera. Attached files are listed and can be removed. "Skip for now" or "Continue".
3. **Step 3, symptoms.** Chips that depend on the doctor type (matched from the typed text), duration (days, weeks, months), one free-text worry, then "Build My Talk Sheet". Files from step 2 are read right after the sheet is built.
4. **Chat.** Starter prompts and free text. Each turn can update the Talk Sheet; the top bar shows a spinner while it syncs and a dot when it changed.
5. **File.** "+ File" in the top bar at any time: PDF or image. The file appears as a chip in the chat, flagged values are explained, and the sheet takes them in.
6. **Talk Sheet.** A deck of three or four cards with a progress bar: opening script, don't forget to mention, questions, and lab insights when a file is attached. "Next Card", then "Ready for Visit". "Wipe Session" clears everything.

The top bar (On-Device pill, + File, Talk Sheet) is on every screen.

## Talk Sheet limits

One screen means fixed limits. The sync step replaces and prioritises instead of appending.

| Section | Limit |
|---|---|
| Opening script | 3 sentences, about 220 characters |
| Questions | 4, each up to about 100 characters; document-based questions rank first |
| Lab or document notes | 2–3 flagged values, one line of explanation each; hidden without a file |
| Reminders | 3, each up to about 45 characters |

## Architecture

```
Browser (React, Vite, Tailwind, 390×844)
   └─ LocalInferenceProvider  (Mock | Backend)
        └─ FastAPI backend on the laptop
             ├─ /api/chat, /api/intake, /api/sheet/sync  →  Lemonade (OpenAI-compatible, localhost:13305)
             ├─ /api/upload  →  PyMuPDF text extraction; images via the model's vision input
             └─ GAIA document agent (optional, feature flag)  →  Lemonade
```

- **Chat** streams from Lemonade.
- **Sheet sync** is one direct Lemonade call after each turn: current sheet plus the latest turn and any new file text in, updated sheet JSON out, constrained by a JSON schema where Lemonade supports it, with a defensive parser as a backstop. No agent loop.
- **GAIA** is used where an agent fits: answering questions about the uploaded document with the document as its tool. It sits behind a flag (`USE_GAIA_DOC_AGENT`); with the flag off, the same question goes to Lemonade with the document text in context. Build it after the main flow works end to end.
- **Images:** [Open] vision through Lemonade is unconfirmed. If it fails, the UI accepts the image and shows the prepared sample result (decision 6); the pitch has to say that this part is mocked.
- **Safety:** numbers shown in the sheet must occur in the uploaded document (checked in code); no diagnosis or treatment advice; synthetic data only.

## API contract

Gemini's contract stands, with these changes:

- `POST /api/intake` takes `{ specialty, visit_type?, symptoms[]?, duration?, worry? }`. Only `specialty` is required. The name stays in the frontend and is not sent to the model.
- `POST /api/sheet/sync` calls Lemonade directly (decision 5) and enforces the limits above.
- `talk_sheet` is unchanged in shape; `questions` has at most 4 entries, `document_insights` at most 3, `reminders` at most 3.

## Open

- Model: MedGemma 2 E4B or the Gemma 4 fallback, by measurement on the laptop that runs the demo.
- Which laptop runs the model, and whether Lemonade runs on it (the judges look for Lemonade and GAIA).
- Presentation format without a live demo: recorded video, or clicking through on the laptop.
- Submission requirements on `localhack.copernicusberlin.org`.
