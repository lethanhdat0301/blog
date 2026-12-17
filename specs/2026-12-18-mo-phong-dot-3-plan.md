# Module "Mô phỏng" — Đợt 3: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user chose inline execution in batch 1) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add CS329Z chapters 5–6 to the "Mô phỏng" tab, as lessons 9–11 in Vietnamese: Tối ưu prompt & trọng số, Agent cần dữ liệu gì?, Chọn lọc & chất lượng dữ liệu.

**Architecture:** Content only, on the batch-1 engine, exactly as batch 2. Each lesson is:
- a Markdown page, `docs/mo-phong/cs329z/<bai>.md`;
- a scene file, `docs/javascripts/sim/lessons/cs329z/<bai>.js`;
- a manifest entry (`ready: true`, `steps`);
- a nav entry in `mkdocs.yml`.

**Tech Stack:** As in batch 1: MkDocs 1.6.1, mkdocs-material 9.8.0, vanilla JS and SVG, `node --test`.

**Spec:** `specs/2026-12-17-mo-phong-design.md` (§7.5 table and lesson template). Batch-1 plan: `specs/2026-12-17-mo-phong-dot-1-plan.md` (Task 6 = the per-lesson steps). Batch-2 plan: `specs/2026-12-17-mo-phong-dot-2-plan.md`.

## Global Constraints

- Every batch-1 and batch-2 Global Constraint still holds, except the branch: work on `feat/mo-phong-dot-3`, cut from `fix/bai-6-7-dien-thoai` (the Bài 6–7 phone compaction, not yet merged). Never `git push`. Ask the user before merging or pushing to `main`.
- Sources:
  - the lecture notes `C:/Users/DAT/AppData/Local/Temp/claude/s/623505288273/scratchpad/cs329z-slides-3/notes09.md`, `notes11.md`, `notes12.md` (slides = PDF pages);
  - the course site's description and readings per lecture.
  - The slide PDFs stay in the scratchpad and are never committed.
  - A value the notes mark "approx." (read off a chart) is written as "khoảng …" and never used as a quiz answer.
- Lesson slugs and manifest data are already in `courses/cs329z.js`:
  - `cs329z/toi-uu`, `cs329z/du-lieu-cho-agent`, `cs329z/chon-loc-du-lieu`;
  - video ids `e_m99aR7_3Q`, `HbgZFwWj4vY`, `y2cwbmOy12U`;
  - slides `lecture09`, `lecture11`, `lecture12`.
  - The manifest's `short` lines follow what the slides cover: lecture 11 has no data-flywheel section, so Bài 10's line drops "vòng quay dữ liệu"; Bài 9's line adds on-policy distillation and agents as optimizers.
- Readings, as listed on the course site:
  - **L9:** GEPA (arXiv 2507.19457, ICLR 2026); MIPROv2, "Optimizing Instructions and Demonstrations for Multi-Stage Language Model Programs" (2406.11695, EMNLP 2024); DeepSeekMath (2402.03300, 2024).
  - **L11:** Shankar, "Data Flywheels for LLM Applications" (2024, sh-reya.com/blog/ai-engineering-flywheel/). Additional: Tan et al., "Large Language Models for Data Annotation and Synthesis: A Survey" (EMNLP 2024, aclanthology.org/2024.emnlp-main.54/).
  - **L12:** SWE-smith (2504.21798, NeurIPS D&B 2025); "Who Validates the Validators?" (2404.12272, UIST 2024). Additional: LIMA (2305.11206, NeurIPS 2023).
- Citation years: arXiv v1 year unless a venue is named (batch-2 ruling).
- **Phone legibility (new, from the Bài 6–7 compaction):** at 375×812 every step's scene scale is ≥ 0.32 (smallest label ≥ about 3.5 px), and at 1366×657 it stays ≥ 0.42. On a phone the stage is 333×340 px; the caption takes the top 76 px, and a `controls` bar takes 94–133 px of the same stage. So:
  - steps **with** controls: keep the scene wide and short (about ≤ 850 × 260 scene units);
  - steps **without** controls: about ≤ 700 wide, and two tiers are fine;
  - put notes under the row (or under its right end), not to the right of it;
  - the camera fits every `camera.focus` entity, hidden ones included, so the layout must fit the union of all choices;
  - leave room for labels that a timeline or `onChange` lengthens.

## Review Focus

1. **Phone legibility.** At 375×812 every step of Bài 9–11, in every choice, meets the scale floor above, with no label overlapping another or leaving the stage over the whole timeline.
2. **Runtime label growth.** Labels and bubble texts set by timelines or `onChange` never overlap neighbours at 1366×657 or 375×812.
3. **Short desktop screens.** At 1366×657 every step fits the stage, clear of the caption.
4. **The chain of lessons.**
   - Bài 8 → 9 → 10 → 11: finish panel, summary slabs, "Tiếp theo" lines and the course map's "Tiếp tục".
   - Bài 8's "Chương 5 · sắp có" slab and line become a link to Bài 9.
   - Bài 11 is the last released lesson, so its finish panel offers only the map and quiz.
5. **Facts and quiz keys.** Every number and name traces to `notes09/11/12.md`; "approx." values say "khoảng"; every `data-correct` is the intended 0-based answer; our own examples are labelled "Ví dụ minh họa".

---

### Tasks 1–3: Lessons 9, 10, 11

One task per lesson, in order. Per-lesson steps are the batch-1 plan's Task 6 steps 1–6, with the batch-2 additions (manifest `steps` + `ready: true`, nav under `"Chương 5 · Tối ưu"` or `"Chương 6 · Dữ liệu"`, previous lesson links forward), and:
- **Layout:** follow the phone-legibility constraint from the first draft; measure each step at 375×812 and 1366×657 before committing.
- **Design:** draft each step list from the notes. Use the notes' "Candidate interactive visualizations" for the ≥ 2 `Thử tay` steps. Coverage:
  - **L9 (lecture 9):** when optimization pays off; few-shot and bootstrapped demos (STaR, DSPy); OPRO; MIPROv2's three stages; GEPA's reflective evolution and Pareto selection; the optimizer bake-off; SFT on agent trajectories (FireAct, OpenThoughts-Agent); RL with PPO vs GRPO; on-policy distillation; agents as optimizers (Darwin Gödel Machine, autoresearch); choosing context vs weights (BetterTogether).
  - **L10 (lecture 11):** why agent data matters; trajectories vs environments and the loss mask; reward sources; data per training stage; the five sources (human demonstrations, mined from the web, synthesized trajectories, synthesized tasks and environments, simulated users); what data teaches by accident (reward hacking, harness overfitting, training trends).
  - **L11 (lecture 12):** cheap to make, hard to choose; three ways data goes bad; the four-step task-selection loop (SWE-bench Verified, APIGen/CodeMidas, DAPO/LEGO-RL, WebRL); which trajectories to imitate (Verification Horizon, SWE-Prime, NAT, EEF); more vs better data (LIMI, Orchard, the reconciling table); diversity (AgentRefine, SWE-smith).
- **Commit:** `feat(sim): add CS329Z lesson N — <title>`

### Task 4: Verification and final review

- [ ] **Step 1:** `node --test "tests/sim/*.test.js"` and `python -m mkdocs build --strict` are clean.
- [ ] **Step 2:** For each new lesson, at 1440×900, 1366×657 and 375×812, light and slate: step through every step and every control, sample the whole timeline for overlaps and off-stage labels, and step between `Thử tay` steps in both directions with no console error.
- [ ] **Step 3:** Check the chain from Review Focus 4. The course map shows "11 bài đã phát hành". Old pages are unchanged apart from Bài 8's link.
- [ ] **Step 4:** Final whole-branch review on the most capable model, then one TDD fix pass. Report to the user and ask before merging or pushing.
