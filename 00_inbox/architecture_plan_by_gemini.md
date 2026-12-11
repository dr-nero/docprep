# Hackathon Architecture & MedGemma 2 Review Prompt

You are a senior AI systems architect and hackathon technical lead reviewing our architecture and execution plan. Do NOT write production app code yet—first inspect our local machine and environment, then deliver a brutally honest, actionable technical review of the plan below with a specific focus on using **MedGemma 2** as our local model.

---

## 1. Hardware & Target-Platform Context (Read First)
- **Dev, Testing & Stage Demo Machine:** We are running directly on an **AMD Ryzen AI laptop** (this machine). During your Step 1 Environment Audit, specifically inspect the Ryzen AI NPU and integrated Radeon GPU drivers, check which Lemonade backends are available (`llamacpp` Vulkan/ROCm GPU vs. `FLM` FastFlowLM NPU backend), and verify whether Lemonade on this machine supports Gemma 4 / MedGemma 2 E4B on the iGPU or NPU without falling back to slow CPU execution.
- **Production Target Platform:** The real product is a **smartphone app** used offline in a doctor's waiting room. In production, the exact same `MedGemma 2 E4B` model deploys natively on-device to Android/iOS via LiteRT-LM (`~4.69 GB` `.litertlm` bundle, `~4–5 GB` active RAM).
- **Hackathon Architecture Requirement:** Design our prototype as a **mobile-first web app / PWA** (390×844 phone viewport) talking through a clean, swappable local-inference client interface (`LocalInferenceProvider`). Today, that adapter points to **AMD Lemonade + GAIA** running on this Ryzen AI laptop; in production, the same UI swaps the adapter to on-device mobile inference.

---

## 2. Event Context & Hard Constraints
- **Event:** LOCAL HACK | Copernicus Berlin x AMD (Berlin, Dec 11, 2026).
- **Hard Deadlines (CET):**
  - Current time: ~13:15
  - Hacking ends: **17:00** (~3 hours 45 minutes remaining)
  - Presentation prep: **17:00 – 17:15**
  - Judging & live demos: **17:15 – 19:00**
- **Team:** 4 people total (2 Developers + 2 Designers).
- **Hackathon Judging Alignment:** The event specifically highlights **local, private, offline AI**, **AMD Lemonade** (for running local models), and **AMD GAIA** (for building tool-using agents).
- **Core Product Idea:** A waiting-room companion app that helps patients prepare for an upcoming doctor's appointment entirely offline on-device.
- **Stage Demo Hook:** We want to turn on **Airplane Mode / disconnect Wi-Fi** on stage before running live inference to prove zero cloud dependency and total medical privacy.

---

## 3. The Baseline Plan Under Review

### Core MVP Scope ("10-Minute Waiting Room Flow")
Framed strictly as a **patient communication & preparation coach** (never a diagnostic tool):
1. **Quick Waiting-Room Intake:** Appointment type selector (GP checkup, blood-test review, specialist), quick symptom/duration chips, and a short free-text worry.
2. **Local Document Context:** User drops a sample PDF or image of a lab report / referral letter; parsed strictly on-device.
3. **Structured "Doctor Talk Brief" (4 UI Cards):**
   - *30-Second Opening Script* (concise symptom timeline to read aloud/show doctor)
   - *Top 4 Questions to Ask* (prioritized, checkable list tailored to inputs + lab values)
   - *Plain-Language Insights* (explaining confusing terms/values from the uploaded document)
   - *Don't Forget to Mention* (contextual reminders: current meds, triggers, family history)

### Proposed Stack (Before MedGemma 2 Change)
- **Model Runtime:** AMD Lemonade (`http://localhost:13305/api/v1`, OpenAI-compatible). Originally proposed `Gemma-4-E2B-it-GGUF` or `Qwen3.5-4B`.
- **Agent / Document Layer:** AMD GAIA (`amd-gaia` Python SDK or `gaiacpp`) connected to Lemonade to ingest the local PDF/notes and output structured JSON for the 4 cards.
- **Frontend:** Mobile-first React + Vite + Tailwind web app (displayed in a mobile frame or accessed over local LAN).
- **Stretch Goal:** Voice-to-text dictation (originally proposed Lemonade's local `Whisper-Tiny`).

### Proposed Role Split & Timeline
- **Dev 1 (AI & Backend):** Local inference + GAIA/Lemonade pipeline + REST endpoint returning structured JSON.
- **Dev 2 (Frontend):** 3-step waiting-room UI with mocked data first, then wired to Dev 1's API.
- **Designer 1 (UI/UX):** Calm healthcare UI kit, offline privacy trust indicators, Tailwind polish.
- **Designer 2 (Story & Pitch):** Fictional patient persona, realistic fake Berlin lab report PDF, 5-slide pitch deck, demo script.
- **Timeline:** 13:15–13:35 Lock scope & env → 13:35–15:00 Core build → 15:00–16:00 Integration & latency polish → 16:00–16:30 Feature freeze & Airplane Mode testing → 16:30–17:00 Submission & dry run.

---

## 4. The Proposed Change: Switching to MedGemma 2
We want to evaluate switching the local model to **MedGemma 2** (released Dec 3, 2026; built on Gemma 4). Relevant specs to factor into your review:
- **Two Variants:**
  1. `MedGemma 2 E4B` (4.5B effective non-embedding / 8.0B total with per-layer embeddings): built for edge/laptops and mobile. Supports text, vision, and audio (16 kHz mono PCM), native medical tool calling, grounding, and thinking mode. Available via GGUF (e.g., `unsloth/medgemma-2-E4B-it-GGUF:UD-Q4_K_XL` or `ggml-org/medgemma-2-E4B-it-GGUF:Q8_0`) and `.litertlm` (~4.69 GB).
  2. `MedGemma 2 26B MoE` (`medgemma-2-26B-A4B-it`, 4B active params): Q4 GGUF is ~14.2–16.4 GB (+ ~1.1 GB vision `mmproj`).
- **Known Technical Nuances to Audit:**
  - Tool calling on MedGemma 2 E4B may require **thinking mode** enabled, which impacts Time-To-First-Token (TTFT) and total latency during a live 2-minute demo.
  - GGUF versions of MedGemma 2 can wrap JSON in Markdown code fences or emit reasoning traces before JSON, breaking naive `JSON.parse()`.
  - Multimodal inputs (images/audio) via GGUF require compatible `mmproj` support in Lemonade's bundled `llama.cpp` build—which may or may not support Gemma 4 / MedGemma 2 projectors yet.
  - Base Hugging Face repos for MedGemma 2 are gated behind Google's HAI-DEF Terms of Use (`HF_TOKEN` required), though check whether community GGUFs are gated or immediately pullable.

---

## 5. Step 1: Run a Local Environment Audit First
Before giving recommendations, inspect this machine and repository using your shell tools (read-only checks only—do not download multi-GB models yet):
1. Check OS, CPU, AMD Ryzen AI NPU and Radeon iGPU drivers, total RAM, available VRAM, and free disk space.
2. Check whether `lemonade` / `lemond`, `gaia` (`amd-gaia`), `llama.cpp` / `llama-server`, Python, and Node/npm are already installed, and report their exact versions.
3. Run `lemonade list` (if installed) to see what models are already cached locally and which Lemonade backends (`llamacpp` Vulkan/ROCm GPU vs. `FLM` FastFlowLM NPU) are available and support Gemma 4 / MedGemma 2.
4. Check if `HF_TOKEN` or Hugging Face CLI auth is configured, and check if any starter files already exist in this repo.

---

## 6. Step 2: Critical Review Dimensions
After auditing the environment, thoroughly critique our plan across these 8 dimensions:

1. **Hardware & Runtime Go/No-Go for MedGemma 2:**
   - Given this Ryzen AI laptop's exact RAM/VRAM/NPU and the 17:00 deadline, should we use `MedGemma 2 E4B` (which quant?), `MedGemma 2 26B-A4B MoE`, or fall back to a base Gemma 4 / Qwen model?
   - Can AMD Lemonade load and serve `unsloth/medgemma-2-E4B-it-GGUF` (or `ggml-org`) cleanly on iGPU or NPU right now, or is there a version/Gemma-4-architecture compatibility risk that could burn 90 minutes debugging?
   - What is our exact **15-minute kill switch** (fallback model) if MedGemma 2 fails to pull or run on Lemonade?

2. **Document Ingestion Strategy (PDF Text vs. Multimodal Vision):**
   - Should we feed a lab report image directly into MedGemma 2's vision projector (`mmproj`), OR extract text locally from the PDF (`pypdf` / `pymupdf`) and pass clean text to MedGemma 2?
   - Evaluate reliability, latency, and setup complexity under a <4-hour clock. (Also assess whether MedGemma 2 E4B's native audio support is usable through Lemonade or if voice should stay cut/deferred.)

3. **AMD GAIA Integration vs. Over-Engineering:**
   - Does using AMD GAIA add genuine value here (e.g., local RAG/document indexing, tool calling, or clean Lemonade orchestration), or will GAIA's agent loop + MedGemma 2's thinking mode create brittle latency?
   - Propose the leanest, most impressive way to legitimately use **both** AMD Lemonade and AMD GAIA without risking a broken demo.

4. **Thinking Mode, Latency & Structured Output Reliability:**
   - Analyze how to handle MedGemma 2's thinking mode (on vs. off, token budget) so the live demo feels snappy (<10–15s end-to-end, or streamed progressively).
   - Recommend the safest strategy for getting the 4 UI cards reliably (e.g., GBNF grammar / JSON schema `response_format`, defensive parser stripping `<thought>` tags and Markdown fences, or streaming Markdown sections instead of strict JSON).

5. **Medical Safety, Grounding & Prompt Design:**
   - Identify prompt-level and UI-level guardrails needed so MedGemma 2 acts strictly as a *preparation & communication coach* (no diagnosis, no treatment changes, explicit uncertainty/red-flag guidance, citing only values present in the uploaded lab report to prevent hallucinated numbers).

6. **Stage-Demo Setup (Laptop PWA vs. Real Phone):**
   - Advise us on the safest stage-demo setup: running the mobile-frame PWA directly on the Ryzen AI laptop in true **Airplane Mode**, OR opening the PWA on a real smartphone connected to the Ryzen AI laptop's local Wi-Fi hotspot (no internet). Prioritize zero-failure demo reliability at a crowded hackathon venue.

7. **Scope, UX & Demo Risk Audit (2 Devs + 2 Designers):**
   - Spot bottlenecks in our role split and remaining ~3h 45m timeline. Are Dev 1 and Dev 2 properly decoupled? How should the 2 designers stay high-leverage while Dev 1 tests MedGemma 2?
   - Identify anything in the baseline plan that should be cut immediately.

8. **Exact Verification Spike (Next 15 Minutes):**
   - Give us the exact commands to run a 10-minute smoke test right now (pulling/running MedGemma 2 via Lemonade, verifying inference speed in tokens/sec, testing a sample lab-report prompt, and verifying offline execution) before we commit the whole team to it.

---

## 7. Output Format Required
Structure your response clearly into:
1. **Local Environment Audit** (exact specs, Ryzen AI NPU/iGPU status, & installed tooling found)
2. **Executive Verdict & Go/No-Go Recommendation** (MedGemma 2 variant, runtime path, and fallback trigger)
3. **Architecture & Plan Critique** (key flaws in our baseline plan + concrete fixes across the 8 dimensions)
4. **Recommended API Contract** (lean JSON schema + `LocalInferenceProvider` interface between Dev 1 and Dev 2, including streaming/thinking-trace handling)
5. **15-Minute Smoke Test Checklist** (exact copy-paste commands to validate MedGemma 2 + Lemonade + GAIA right now)
6. **Revised Timeline (13:15 – 17:15)** tailored to our 2 Devs + 2 Designers