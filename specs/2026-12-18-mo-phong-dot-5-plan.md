# Module "Mô phỏng" — Đợt 5: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user chose inline execution in batch 1) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add CS329Z chapter 9 to the "Mô phỏng" tab, as lessons 15–16 in Vietnamese: Coding agent, Agent chủ động. This completes the course (16/16 lessons).

**Architecture:** Content only, on the batch-1 engine, exactly as batches 2–4. Each lesson is:
- a Markdown page, `docs/mo-phong/cs329z/<bai>.md`;
- a scene file, `docs/javascripts/sim/lessons/cs329z/<bai>.js`;
- a manifest entry (`ready: true`, `steps`);
- a nav entry in `mkdocs.yml`.

**Tech Stack:** As in batch 1: MkDocs 1.6.1, mkdocs-material 9.8.0, vanilla JS and SVG, `node --test`.

**Spec:** `specs/2026-12-17-mo-phong-design.md` (§7.5 table and lesson template). Batch-1 plan: `specs/2026-12-17-mo-phong-dot-1-plan.md` (Task 6 = the per-lesson steps). Batch-3 plan: `specs/2026-12-18-mo-phong-dot-3-plan.md` (phone-legibility constraint). Batch-4 plan: `specs/2026-12-18-mo-phong-dot-4-plan.md` (fact and timeline rules).

## Global Constraints

- Every batch-1 to batch-4 Global Constraint still holds, except the branch: work on `feat/mo-phong-dot-5`, cut from `main` at e3da941. Never `git push`. Ask the user before merging or pushing to `main`.
- Sources:
  - the lecture notes `C:/Users/DAT/AppData/Local/Temp/claude/s/623505288273/scratchpad/cs329z-slides-5/notes18.md`, `notes19.md` (slides = PDF pages);
  - the course site's schedule and readings, saved in `cs329z-slides-5/sources.md` of the same folder.
  - The slide PDFs stay in the scratchpad and are never committed.
  - A value the notes mark "approx." is written as "khoảng …" and never used as a quiz answer.
- Lesson slugs and manifest data are already in `courses/cs329z.js`:
  - `cs329z/coding-agent`, `cs329z/agent-chu-dong`;
  - video ids `kx6314HoVPI`, `qGPH0rxoBwE`;
  - slides `lecture18`, `lecture19`.
  - Each manifest `short` line is rewritten to follow what the slides actually cover.
- Nav: `"Chương 9 · Coding & agent chủ động"` (Bài 15, 16), the chapter title the manifest already uses.
- Videos (YouTube oEmbed, author "Stanford Online"):
  - `kx6314HoVPI` "How Coding Agents Work: SWE-agent & Claude Code | Stanford CS329Z Lecture 15 with John Yang";
  - `qGPH0rxoBwE` "Proactive AI Agents: When Should AI Act on Its Own? | Stanford CS329Z Lecture 16 with Diyi Yang".
  - Each page's "Về số thứ tự bài giảng" note says the YouTube number and why it is lower: lectures 10, 14 and 16 of the slide numbering are guest sessions (Terminal-Bench, Andrew Ng, SWE-bench), as in Bài 14.
- Readings, as listed on the course site:
  - **L18 (Mon Nov 30):** Yang et al., "SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering" (arXiv 2405.15793, NeurIPS 2024); Wang et al., "OpenHands: An Open Platform for AI Software Developers" (2407.16741, ICLR 2025). Additional: Anthropic, "Claude Code: Best Practices for Agentic Coding" (2025, anthropic.com/engineering/claude-code-best-practices); Young, "Effective Harnesses for Long-Running Agents" (Anthropic 2025, anthropic.com/engineering/effective-harnesses-for-long-running-agents).
  - **L19 (Wed Dec 2):** Shaikh et al., "Creating General User Models from Computer Use" (2505.10831, UIST 2025). Additional: Shaikh et al., "Learning Next Action Predictors from Human-Computer Interaction" (2603.05923, 2026); Steinberger, "OpenClaw: Open-source proactive AI agent" (2025, github.com/openclaw/openclaw).
- Citation years: arXiv v1 year unless a venue is named on the slide or the course site.
- Facts: the batch-4 rules hold (a number sits only under its own source; a variant's number is paired with the variant's name; our own examples are labelled "Ví dụ minh họa" and never credited to the slides; claims never go beyond the notes; short labels avoid words with a second common meaning; one Vietnamese term per concept within a lesson).
- Timelines: a note or label that a timeline rewrites starts with the same content as the timeline's first frame.
- **Course completion (new):** Bài 16 is the last lesson of the course.
  - Bài 14's "Chương 9 · sắp có" slab and "Tiếp theo" line link to Bài 15; Bài 15 links to Bài 16.
  - Bài 16's summary and "Tiếp theo" point back to the course map (the course is finished); its finish panel offers only the map and the quiz.
  - On the course map, the no-JavaScript list (currently Bài 1–4 and "Bài 5–16: đang biên soạn") lists all 16 lessons, and the hero pill "📦 Phát hành theo đợt" says the course is complete. Nothing else on old pages changes.

## Review Focus

1. **Facts and quiz keys.** Every number and name traces to `notes18/19.md`, under the right source; "approx." values say "khoảng"; every `data-correct` is the intended 0-based answer; our own examples are labelled "Ví dụ minh họa".
2. **Phone legibility.** At 375×812 every step of Bài 15–16, in every choice, meets the scale floor (≥ 0.32), with no label overlapping another or leaving the stage over the whole timeline.
3. **Runtime label growth and timeline starts.** Labels and notes set by timelines or `onChange` never overlap neighbours at 1366×657 or 375×812, and never flash a placeholder.
4. **The chain of lessons and course completion.** Bài 14 → 15 → 16 links (finish panel, summary slabs, "Tiếp theo", the map's "Tiếp tục"); the map shows "16 bài đã phát hành · 16 bài cả khóa"; the no-JS list has 16 links that all resolve under `--strict`.
5. **Privacy framing (Bài 16).** Proactive agents watch the user's screen; the lesson states the privacy and trust costs the slides give, at the slides' level, and does not present screen-watching as risk-free.

---

### Tasks 1–2: Lessons 15, 16

One task per lesson, in order. Per-lesson steps are the batch-1 plan's Task 6 steps 1–6, with the batch-2 additions (manifest `steps` + `ready: true`, nav entry, previous lesson links forward), and:
- **Layout:** follow the batch-3 phone-legibility constraint from the first draft; measure each step at 375×812 and 1366×657 before committing.
- **Design:** draft each step list from the notes. Use the notes' "Candidate interactive visualizations" for the ≥ 2 `Thử tay` steps. Coverage:
  - **L15 (lecture 18):** 1 Coding agent là gì (ReAct + terminal, lượt ProgramBench, slide 7–11) · 2 Máy viết code (6 mốc, slide 13–25) · 3 Thử tay lập trình di truyền (slide 18) · 4 Thử tay BLEU vs test (slide 29–31) · 5 So sánh một lượt / thử lại InterCode-Bash (slide 40) · 6 SWE-bench (slide 8, 46–49) · 7 Lỗi: chỉ có bash (slide 54–60) · 8 Thử tay tháo lắp ACI (slide 62) · 9 So sánh phổ scaffold (slide 53, 61, 66–70) · 10 Cùng tiến (slide 72–75) · 11 Thử tay benchmark mới (slide 77–82) · 12 Tóm tắt.
  - **L16 (lecture 19):** 1 So sánh phản hồi / chủ động (slide 6–7) · 2 Vì sao bây giờ + lịch sử (slide 4–5, 9–14) · 3 Perceive→Model→Predict→Act, 9 thành phần (slide 15–16) · 4 Vòng luôn bật (slide 17–20) · 5 Thử tay ba thiết kế (slide 22) · 6 GUM (slide 24–28) · 7 Thử tay cổng GUMBO (slide 27, số là Ví dụ minh họa) · 8 NAP / LongNAP (slide 32–38) · 9 So sánh ProactiveBench (slide 40–43) · 10 Thử tay Coco 4 ô (slide 46–49) · 11 Lỗi: quyền riêng tư (slide 52–55) · 12 Tóm tắt, hết khóa (slide 57–58).
- **Commit:** `feat(sim): add CS329Z lesson N — <title>`

### Task 3: Course completion

- [ ] **Step 1:** Add a test to `tests/sim/content.test.js` (or a new `tests/sim/course-complete.test.js`): the course map's no-JS list links every lesson in the manifest, and no lesson page says "sắp có" for a lesson that is ready. Run it; it fails.
- [ ] **Step 2:** Update `docs/mo-phong/cs329z/index.md` (no-JS list of 16 links; hero pill). Run the test; it passes.
- [ ] **Step 3:** Commit `feat(sim): mark CS329Z course complete`.

### Task 4: Verification and final review

- [ ] **Step 1:** `node --test "tests/sim/*.test.js"` and `python -m mkdocs build --strict` are clean.
- [ ] **Step 2:** For each new lesson, at 1440×900, 1366×657 and 375×812, light and slate: step through every step and every control, sample the whole timeline for overlaps and off-stage labels, and step between `Thử tay` steps in both directions with no console error.
- [ ] **Step 3:** Check the chain from Review Focus 4. Old pages are unchanged apart from Bài 14's link and the course map.
- [ ] **Step 4:** Final whole-branch review on the most capable model, then one TDD fix pass. Report to the user and ask before merging or pushing.
