This flow gives you a standout hook for judges: **"Ready in 2 minutes if your name gets called—smarter every minute you wait."** With hacking wrapping at **17:00** (\~3 hours left), lock the UI and API contract right now so both devs and both designers can build in parallel.

## **1\. Screen-by-Screen Spec (Mobile-First, English UI)**

Keep a **persistent top bar** visible across every screen (390×844 mobile frame):

* **Top-Left:** ● On-Device privacy pill (subtle green dot).  
* **Top-Right:** Two always-available buttons:  
  1. **\+ File** (paperclip/upload icon with a small count badge once attached) — lets the patient add a PDF or photo at *any* moment.  
  2. **Talk Sheet** (drawer toggle) — displays a pulsing "Updated" dot whenever the AI modifies the brief in the background.

### **Phase 1: Fast Linear Intake (First 2–5 Minutes)**

Designed so a patient called into the exam room early already has a complete brief without uploading anything.

1. **Step 1 — Visit Reason:** Single-tap cards (*New Symptom*, *Follow-Up*, *Lab Results*, *Routine Checkup*).  
2. **Step 2 — Symptoms First:** Quick-tap symptom chips (*Fatigue*, *Pain*, *Headache*, *Brain fog*, *Sleep issues*, *Stomach*) \+ duration selector (*Days*, *Weeks*, *Months*) \+ one short text box (*"What's worrying you most today?"*).  
3. **Instant Handoff:** Tapping **"Build My Talk Sheet"** generates **Talk Sheet v1** immediately (showing local progress text: *"Drafting your doctor brief locally..."*) and drops the user straight into the Chat view with a banner: *"Your Talk Sheet is ready in the sidebar if you get called now. Still waiting? Keep chatting to refine it."*

### **Phase 2: Waiting-Room Chat \+ Live Sidebar Updates**

* **Main View (Chat):** Standard calm chat interface with MedGemma 2\. Includes 2–3 clickable starter prompts below the first reply (e.g., *"Help me explain my timeline"*, *"What tests might come up?"*).  
* **Mid-Chat File Drop:** Tapping **\+ File** (top right) accepts a PDF or image (e.g., a German *Laborbefund*). A compact file chip appears in the chat stream, the model explains any flagged terms in plain English, and the **Talk Sheet** automatically incorporates the new lab context.  
* **Subtle Update Feedback:** Whenever a chat turn or file upload updates the Talk Sheet, show a quiet inline pill in chat (✓ Added 1 question & lab notes to your Talk Sheet) and pulse the top-right Talk Sheet button.

### **Phase 3: The Talk Sheet (Slide-Over Sidebar / Drawer)**

Slides over from the right in high-contrast, large-type "In-The-Room" layout:

* **30-Second Opening Script:** 2–3 crisp sentences the patient can read verbatim to the doctor.  
* **Top Questions to Ask:** Interactive checkboxes (user can check them off during the appointment; newly added items show a tiny New tag).  
* **Key Lab / Document Notes:** Hidden until a file is uploaded; lists only flagged values in plain English with a clear *"Questions to clarify—not a diagnosis"* disclaimer.  
* **Don't Forget to Mention:** Bullet reminders (medications, symptom triggers, timeline details uncovered in chat).  
* **Footer Action:** One-tap **"Wipe Session"** button that clears chat history, uploaded files, and the Talk Sheet from local memory.

## **2\. Architecture for Reliable Live Updates (No Fragile Parsing)**

Do **not** ask MedGemma 2 to output conversational chat *and* valid JSON inside a single streamed response—local models frequently break JSON mid-stream or expose raw tags to the user. Split it cleanly:

1. **Chat replies stream first** (POST /api/chat) so the UI feels instant on the Ryzen AI laptop.  
2. **Talk Sheet updates run right after** (POST /api/sheet/sync via AMD GAIA \+ Lemonade), taking the current talk\_sheet JSON \+ the latest user/assistant turn (and any newly uploaded file text) and returning the updated talk\_sheet JSON.  
3. While /api/sheet/sync runs (2–4 seconds), the top-right Talk Sheet button shows a subtle spinner (Syncing…) while the patient is already reading the chat message—zero perceived lag.

## **3\. Shared API & JSON Contract (Dev 1 ↔ Dev 2\)**

Freeze this exact payload so Dev 2 can build the entire UI with mock JSON right now:

```json
{
  "session_id": "local-session-1",
  "attached_files": [
    {
      "filename": "Laborbefund_Alex_Weber.pdf",
      "status": "parsed_locally"
    }
  ],
  "talk_sheet": {
    "version": 2,
    "opening_script": "I've been dealing with persistent afternoon fatigue and brain fog for about 6 weeks despite sleeping 8 hours, and I'd like to review my recent blood work.",
    "questions": [
      {
        "id": "q1",
        "text": "My TSH is slightly elevated at 4.85 mIU/L—should we check fT3 and fT4?",
        "checked": false,
        "is_new": true
      },
      {
        "id": "q2",
        "text": "My ferritin is low (11 ng/mL) even though hemoglobin is normal. Could this explain my fatigue?",
        "checked": false,
        "is_new": true
      }
    ],
    "document_insights": [
      {
        "marker": "Ferritin — 11.0 ng/mL (Low)",
        "plain_english": "Measures stored iron. Low reserves can cause tiredness before full anemia appears."
      }
    ],
    "reminders": [
      "Mention daily afternoon energy crashes",
      "Confirm whether you currently take any iron or Vitamin D supplements"
    ]
  },
  "last_change_summary": "Added lab insights for Ferritin & TSH and 2 new questions"
}
```

**Endpoints Dev 1 Exposes Locally:**

* POST /api/intake — takes { visit\_type, symptoms\[\], duration, worry } → returns { assistant\_greeting, talk\_sheet }.  
* POST /api/chat — takes { session\_id, message } → streams English assistant reply.  
* POST /api/upload — takes multipart/form-data (PDF or image) → extracts text locally, appends to session context, returns { file\_summary, talk\_sheet, last\_change\_summary }.  
* POST /api/sheet/sync — takes { session\_id } → returns { talk\_sheet, last\_change\_summary }.  
* DELETE /api/session/{session\_id} — wipes all in-memory state.

## **4\. Remaining Sprint Plan (13:50 – 17:00)**

| Role | 13:50 – 15:15 (Core Build) | 15:15 – 16:15 (Wire & Polish) | 16:15 – 17:00 (Freeze & Pitch) |
| :---- | :---- | :---- | :---- |
| **Dev 1 (AI / Backend)** | Confirm MedGemma 2 E4B (or fallback) in Lemonade; implement /intake, /chat, /upload (PyMuPDF), and /sheet/sync via GAIA. | Tune prompts so talk\_sheet updates stay grounded & fast (\<5s); eliminate \<thought\> leaks and Markdown fences. | Airplane Mode stress test (3 full runs); pre-warm model in RAM/NPU. |
| **Dev 2 (Frontend)** | Build linear intake, chat view, persistent top bar (\+ File \+ Talk Sheet), and slide-over Talk Sheet drawer using the mock JSON above. | Connect live endpoints, streaming chat bubbles, "Updated" badge pulse, and "Wipe Session" button. | Fix mobile layout glitches; record 60-second backup video of working offline demo. |
| **Designer 1 (UI / UX)** | Finalize calm healthcare color tokens, readable in-the-room drawer hierarchy, and clear empty/loading states. | Pair directly with Dev 2 on Tailwind polish, micro-animations on Talk Sheet updates, and privacy badges. | Visual QA on the actual stage demo screen resolution. |
| **Designer 2 (Demo / Pitch)** | Export Laborbefund\_Alex\_Weber.pdf (German lab PDF) and draft 5-slide pitch deck around the "Ready in 2 min, smarter while you wait" story. | Script the live Airplane Mode demo: Symptoms-only intake → 1 chat turn → mid-chat \+ File upload of German PDF → English Talk Sheet live update. | Submit team & project on localhack.copernicusberlin.org; run 2 timed rehearsals. |

Want me to write the two exact system prompts for Dev 1 right now (one for the **Waiting-Room Chat Coach**, and one for the **JSON Talk Sheet Updater** with strict medical safety guardrails)?