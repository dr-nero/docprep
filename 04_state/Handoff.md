---
status: current
last_updated: 2026-12-11
---

# Handoff

## Current phase

Setup done, 13:30. No app code yet. Hacking ends 17:00.

## Last done

- `CLAUDE.md` rewritten for the hackathon (old version in `_archive/`), folder structure and `README.md` created.
- Folder is a git repo on `main`, `origin` = `https://github.com/dr-nero/docprep` (public, empty). Nothing committed or pushed.
- Review of the Gemini plan: `02_reviews/claude/2026-12-11_review-gemini-architecture-plan.md`.

## Next step

Run the 15-minute model test from section 8 of the review on the Ryzen laptop and start both model downloads.

## Open decisions

- Model: MedGemma 2 E4B Q4_K_M or fallback `Gemma-4-E2B-it-GGUF` (kill switch 13:50, by measurement).
- GAIA as a follow-up chat outside the main flow: yes or no.
- Demo on the laptop in airplane mode instead of phone over hotspot.
- AMD story: phone as production target, or Ryzen AI mini-PC in the practice.
- First commit and push to the public repo (needs Niels' go).

## Blockers

- This session runs on a MacBook M2 with 8 GB RAM. The environment audit and all real inference need the Ryzen laptop.

## Pending external input

- Submission requirements on `localhack.copernicusberlin.org`.
- Results of the model test (tokens/s, GPU or CPU, JSON validity).
