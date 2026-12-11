# Smarter Patient (repo `docprep`) – working rules for Claude and other agents

## What this is

Smarter Patient (working title was DocPrep; repo, folders, Docker image and settings keep the name `docprep`) is our entry for **LOCAL HACK | Copernicus Berlin × AMD** (Berlin, GLS Campus, 11.12.2026). It is a waiting-room companion that helps a patient prepare for a doctor's appointment, running on a local model with no cloud. The event brief is in `00_inbox/`.

- **Deadlines (CET):** hacking ends **17:00**, presentation prep 17:00–17:15, demos and judging 17:15–19:00.
- **Team:** 4 people (2 developers, 2 designers). Niels is one of them and works with Claude in this folder.
- **What the judges care about:** AI that runs locally, privately and offline; **AMD Lemonade** (local model serving) and **AMD GAIA** (agents with tools).
- **Repo:** this folder is the git repo, `origin` = `https://github.com/dr-nero/docprep` (**public**).

**Priorities, in this order:**

1. **A demo that works on stage at 17:15, offline.** Anything that risks this gets cut.
2. **Visible, honest use of Lemonade and GAIA.**
3. **Safe framing:** a preparation and communication coach, never a diagnostic tool.

## Folder structure

| Folder | Content | Rule |
|---|---|---|
| `00_inbox/` | Input documents (event brief, plans from other models) | leave unchanged |
| `01_plan/` | Architecture, scope, API contract | living documents, one owner at a time |
| `02_reviews/<model>/` | Reviews and research, one subfolder per model (`claude/`, `gemini/`, …) | never overwrite; new version = new file `YYYY-MM-DD_<topic>.md` |
| `03_pitch/` | Persona, synthetic lab report, demo script, slides | |
| `04_state/` | `Handoff.md` (current state), `log.md` (append-only) | see session hooks |
| `app/` | Code: `app/frontend/`, `app/backend/` | |
| `_archive/` | Superseded files | read only, not in git |

## Session hooks

- **`/resume`:** read `04_state/Handoff.md` and the last entries of `04_state/log.md` silently, summarise in at most 5 lines, then ask Niels what is next.
- **`/wrap-up`** (also at the end of a session's work): re-read both files first, append `## HH:MM – <agent> – <title>` with 1–5 bullets to `log.md`, then overwrite `Handoff.md` (state, next step, open decisions, blockers). Work in other sessions' entries rather than overwriting them.

## Working rules

- **Time beats completeness.** Prefer the smallest change that keeps the demo working. No refactoring, no new dependency without a reason that matters before 17:00. After the feature freeze (16:00) only fixes.
- **Decisions:** at a real fork (model, runtime, scope cut, demo setup) give Niels 2–3 options with a recommendation, one decision at a time. Do not make these alone. Record the outcome in `01_plan/` with time and who decided.
- **Answer first:** start with the answer or goal, then at most three reasons, then evidence or a link.
- **Label claims:** **[Fact]** (with source), **[Assumption]**, **[Open]**. Model, runtime and SDK facts change weekly: check the docs or the machine and do not rely on memory.
- **Language:** English for documents, code and commit messages.
- **Subagents:** say whether they write or only research, and give absolute paths and full context.
- **Do not delete or overwrite existing work unasked**, except the state files as described above.

## Git

- `origin` is public. **Commit and push without asking** (Niels, 11.12.2026, 15:25: no permission needed in this project). Teammates push to the same repo: pull before working, keep commits small, do not force-push.
- Never commit: model files (`*.gguf`, `*.litertlm`), tokens (`HF_TOKEN`, `.env`), the event PDFs in `00_inbox/`, or anything containing personal data.

## Product guardrails

- **Synthetic data only.** No real patient data, lab reports, doctors' names or lab branding, in the repo, in prompts or on stage.
- **No cloud calls in the product.** Inference goes to the local runtime only. The UI loads no fonts, icons or scripts from a CDN, so that it works in airplane mode.
- **Not a diagnostic tool.** No diagnosis, no treatment or medication advice. Numbers shown to the user come from the uploaded document, never from the model's memory. Red-flag symptoms get a fixed "tell the staff now" message, not model text.
- **One inference interface.** The frontend talks only to `LocalInferenceProvider` (mock, Lemonade today, on-device later), never to a runtime directly.
- **Regulatory statements** (MDR, AI Act, GDPR, HAI-DEF terms) are assessments, not legal advice, and are labelled as such.
