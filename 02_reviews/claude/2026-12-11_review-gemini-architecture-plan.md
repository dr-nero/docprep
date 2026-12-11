# Review of the Gemini architecture plan

- **Model:** Claude Fable 5.2 (Claude Code), 11.12.2026, 13:30 CET
- **Reviewed:** `00_inbox/architecture_plan_by_gemini.md`
- **Labels:** [Fact] checked today, [Assumption] my estimate, [Open] needs a check or a decision

## Verdict

**The product idea and the stack are sound, but the plan as written will not produce a working offline demo by 17:00.** Three things have to change:

1. **Take everything fragile out of the critical path.** The critical path is: text PDF → text extraction → one local model → four cards. Vision, audio, voice, PWA install, the 26B model and a GAIA agent loop all come out of it.
2. **Decide the model by 13:50 with a measured test, and download the fallback in parallel now.** MedGemma 2 E4B is a week old; whether Lemonade's bundled llama.cpp loads it on the Ryzen iGPU is unverified.
3. **Demo on the laptop itself in airplane mode.** The phone-over-hotspot setup has at least four independent ways to fail.

## What the document is, and what I could not check

- The file is a **review prompt**, not a finished plan. The plan under review is its section 3; sections 5–7 ask the reader to audit the machine and answer eight questions. Those answers do not exist yet. This review gives them as far as they can be given without the Ryzen laptop.
- **[Fact] This session runs on a MacBook (Apple M2, 8 GB RAM, 11 GB free disk), not on the Ryzen AI laptop.** Lemonade, GAIA, llama.cpp and Ollama are not installed here; Node 25.9, npm 11.12, Python 3.15 and uv are. The audit in section 5 has to be run on the Ryzen laptop.
- **Consequence:** this Mac cannot run MedGemma 2 E4B usefully (about 5 GB model in 8 GB RAM). Frontend work here runs against a mock. All real inference and the integration happen on one machine, the Ryzen laptop, so the repo has to run on its OS (no bash-only scripts if it is Windows).

## Claims in the plan, checked today

| Claim | Status |
|---|---|
| MedGemma 2 E4B GGUFs exist | [Fact] `ggml-org/medgemma-2-E4B-it-GGUF` has Q4_K_M, Q8_0, BF16 and mmproj files; `unsloth/medgemma-2-E4B-it-GGUF` has UD quants and mmproj files |
| Lemonade serves on `localhost:13305`, OpenAI-compatible | [Fact] default port since v10.1; `/v1` and `/api/v1` are both documented |
| Lemonade supports Gemma 4 | [Fact] on GPU since v10.1; `Gemma-4-E2B-it-GGUF` is in its catalog |
| Lemonade loads MedGemma 2 (custom Hugging Face GGUF) on the iGPU | [Open] not confirmed anywhere I found; depends on the llama.cpp build bundled in the installed Lemonade version |
| MedGemma 2 on the NPU via FLM | [Assumption] no. FLM needs its own model builds, and I found none for MedGemma 2. Plan for iGPU (Vulkan) only |
| Vision through mmproj in Lemonade | [Open] |
| Community GGUFs pullable without `HF_TOKEN` | [Open] test with the first pull |
| Gemma 4 on Vulkan can generate without stopping | [Assumption] one third-party report. Set `max_tokens` on every call regardless |
| GAIA has a Python SDK with document Q&A (RAG) | [Fact] `amd-gaia` on PyPI; schema-constrained output is not documented in what I found |
| "The exact same model runs on the phone" via LiteRT-LM, 4–5 GB RAM | [Assumption] only on phones with 12 GB RAM or more, and doubtful on iOS. Present it as roadmap, not as a fact |

## The eight questions

### 1. Model: go or no-go

- **Recommendation: MedGemma 2 E4B, `ggml-org` Q4_K_M, conditional on the test below. Not the 26B model** (15 GB or more over venue Wi-Fi, and too slow on an iGPU).
- **Fallback: `Gemma-4-E2B-it-GGUF`** from Lemonade's own catalog. Start both downloads now; the venue Wi-Fi is the largest schedule risk in the whole plan.
- **Kill switch at 13:50.** Stay on MedGemma 2 only if all three hold: it loads on the GPU (not CPU), it generates at 15 tokens/s or more, and five runs in a row return valid JSON. Otherwise switch and do not look back.
- The pitch survives the fallback: the provider interface makes the model a config value, and MedGemma 2 is then the stated next step.

### 2. Document ingestion

- **Extract text from the PDF (`pymupdf`) and send text to the model.** Designer 2 produces the synthetic lab report as a text PDF, so extraction is deterministic.
- **Parse the lab values in code** into rows (name, value, unit, reference range, flag) where the layout allows it. The UI shows numbers from the parser; the model only explains them. This removes hallucinated numbers at the source.
- Image upload through the vision projector is a stretch goal, and only if mmproj works in the test. Audio and Whisper dictation: cut.

### 3. GAIA

- **Keep GAIA out of the card generation.** Four cards from one input is a single structured generation. An agent loop adds latency and failure modes, and RAG over a one-page report adds nothing.
- **Use GAIA where an agent is natural: a follow-up "Ask about my report" chat** with the document as its tool, behind a feature flag. It is a second, visible feature that cannot break the main flow.
- Timebox it to 30 minutes after the main flow works end to end. If it fails, say so in the pitch and do not fake it.

### 4. Thinking mode, latency, structured output

- **Thinking off, no tool calling in the main flow.** The "tool calling needs thinking" problem then does not arise.
- **The 10–15 s target is not reachable in one call.** [Assumption] Four cards are 350–500 output tokens; at 15–25 tokens/s that is 15–30 s plus prompt processing. Measure it in the test.
- **Generate one card per call, in sequence, and show each card when it arrives.** Each call is about 100 tokens, so the first card appears after roughly 5 s. The shared prompt prefix is cached by llama.cpp, a failed card is retried alone, and each call returns a small JSON object that is easy to validate.
- Use `response_format` with a JSON schema if Lemonade passes it through to llama.cpp [Open], and keep a defensive parser anyway (strip code fences and thinking tags, take the first `{…}` block).
- Load the model and send one warm-up request before going on stage.

### 5. Medical safety

- **"Plain-Language Insights" is the risky card.** It should explain what a term or value is and suggest a question for the doctor. It must not say what the value means for this patient.
- System prompt: coach role, no diagnosis, no treatment or medication advice, use only values from the provided table, say "ask your doctor" when unsure.
- **Check in code:** every number in the model output must occur in the input; otherwise drop or regenerate the card.
- **Red flags are fixed logic:** a keyword list (chest pain, shortness of breath, …) triggers a static "tell the staff now" banner, not model text.
- Visible disclaimer in the UI; synthetic persona and lab report without a real lab's branding or a real doctor's name.
- [Assumption, not legal advice] As a communication aid it is plausibly outside MDR; interpreting individual lab values would move it towards a medical device. MedGemma is released under Google's HAI-DEF terms and is not validated for clinical use; say so if asked.

### 6. Stage demo

- **Primary: on the Ryzen laptop, phone frame in the browser, airplane mode on, everything on `localhost`.** It depends on no radio in a crowded venue.
- The phone-over-hotspot variant fails in several ways: the Windows hotspot may not start without an uplink or in airplane mode; Lemonade listens on `127.0.0.1` by default [Fact]; Vite needs `--host` and a firewall rule; and a service worker needs HTTPS outside `localhost`, so the PWA would not install.
- **Bundle fonts and icons locally.** One CDN link breaks the UI in airplane mode.
- Record a backup video of the full flow at 16:15. Test the projector output before 17:00.

### 7. Scope, roles, timeline

- **Cut now:** voice, image upload, PWA install, the 26B model, a real phone, GAIA in the main flow. Appointment type and symptom chips stay, but only as prompt input with no logic behind them.
- **Freeze the API contract by 13:45 and commit a mock fixture.** Dev 2 then never waits for Dev 1.
- **Designer 2 makes the synthetic lab report first** (Dev 1 needs it for the test), then persona, then slides.
- **Integration at 15:00 is too late.** Aim for a first end-to-end run with an unstyled UI by 14:30.
- **AMD story:** "production runs on a phone" makes the AMD hardware a stand-in. An alternative framing matches the demo and makes the hardware the hero: the practice runs a Ryzen AI mini-PC, and patients' phones use it over the practice network. [Open] This is a team decision.
- [Open] Check the submission requirements on `localhack.copernicusberlin.org` now (repo link, video, deadline). The repo is public and still empty.

### 8. Test for the next 15 minutes (on the Ryzen laptop)

```
lemonade --version
lemonade list
lemonade pull --help            # syntax for a custom Hugging Face GGUF; changed with the v10.1 CLI
lemonade pull Gemma-4-E2B-it-GGUF      # fallback, start first
# then pull ggml-org/medgemma-2-E4B-it-GGUF:Q4_K_M with the syntax shown by --help
```

```
curl http://localhost:13305/api/v1/chat/completions -H "Content-Type: application/json" -d "{\"model\":\"<name from lemonade list>\",\"max_tokens\":200,\"temperature\":0.2,\"messages\":[{\"role\":\"system\",\"content\":\"You help a patient prepare questions for a doctor. No diagnosis. Reply with JSON only: {\\\"questions\\\":[string,string,string,string]}\"},{\"role\":\"user\",\"content\":\"Blood test review. Ferritin 9 ug/l (ref 15-150), Hb 11.2 g/dl (ref 12-16). Tired for 6 weeks.\"}]}"
```

Check: GPU load in the task manager while it generates, tokens/s from the response or the Lemonade log, valid JSON five times in a row, and the same call again with Wi-Fi off. If Lemonade cannot load MedGemma 2, `llama-server -hf ggml-org/medgemma-2-E4B-it-GGUF:Q4_K_M --jinja -c 8192 --port 8080` tells you within minutes whether the problem is Lemonade or the model, but the demo should run on Lemonade.

## Proposed API contract

One thin FastAPI backend on the Ryzen laptop (Python, because of `pymupdf` and GAIA).

| Endpoint | In | Out |
|---|---|---|
| `POST /api/document` | PDF (multipart) | `{ text, labValues: [{ name, value, unit, refRange, flag }] }` |
| `POST /api/brief` | `{ appointmentType, symptoms[], duration, worry, documentText?, labValues? }` | server-sent events: `card`, `error`, `done` |

```ts
type Card =
  | { id: "opening";   text: string }
  | { id: "questions"; items: { question: string; why: string }[] }   // 4 items
  | { id: "insights";  items: { term: string; value?: string; explanation: string; ask: string }[] }
  | { id: "reminders"; items: string[] };

interface LocalInferenceProvider {
  parseDocument(file: File): Promise<ParsedDocument>;
  generateBrief(input: BriefInput, onCard: (card: Card) => void): Promise<void>;
}
// MockProvider (fixture, today), LemonadeProvider (backend, today), OnDeviceProvider (later)
```

## Revised timeline

| Time | Dev 1 (AI, backend) | Dev 2 (frontend) | Designer 1 | Designer 2 |
|---|---|---|---|---|
| 13:30–13:50 | Model test, both downloads, kill-switch decision | Vite app, `MockProvider`, contract | Three screens, card layout | Synthetic lab report (text PDF) |
| 13:50–14:30 | `/api/document`, `/api/brief` with one card | Flow on mock data, SSE client | UI kit, offline indicator | Persona, demo script |
| 14:30–15:30 | All four cards, number check, red-flag banner | Wire to backend, loading states | Polish on the real UI | Slides |
| 15:30–16:00 | GAIA follow-up chat (timebox) | Error states, local fonts | Polish | Slides, pitch rehearsal |
| 16:00–16:30 | Feature freeze. Airplane-mode runs, backup video | same | same | same |
| 16:30–17:00 | Submission, two dry runs, projector test | same | same | same |

## Sources

- [ggml-org/medgemma-2-E4B-it-GGUF](https://huggingface.co/ggml-org/medgemma-2-E4B-it-GGUF), [unsloth/medgemma-2-E4B-it-GGUF](https://huggingface.co/unsloth/medgemma-2-E4B-it-GGUF)
- [MedGemma 2: how to run it locally (dev.to)](https://dev.to/hassann/medgemma-2-free-how-to-run-it-locally-3c0o)
- [Lemonade on GitHub](https://github.com/lemonade-sdk/lemonade), [Lemonade Server configuration](https://lemonade-server.ai/docs/guide/configuration/), [AMD playbook: Getting started with Lemonade](https://developer.amd.com/playbooks/lemonade-getting-started/)
- [Lemonade v10.3 overview (dev.to)](https://dev.to/arshtechpro/lemonade-v103-run-local-llms-image-gen-and-speech-on-your-own-gpu-for-free-29ob), [Local LLMs on an AMD APU laptop (Vulkan report)](https://notes.alelec.net/posts/running-local-llms-on-amd-apu-laptop/)
- [AMD GAIA on GitHub](https://github.com/amd/gaia), [amd-gaia on PyPI](https://pypi.org/project/amd-gaia/0.15.2/), [AMD playbook: GAIA agents](https://developer.amd.com/playbooks/gaia-agents)
