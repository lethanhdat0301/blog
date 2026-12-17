# Module "Mô phỏng" — Đợt 2: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user chose inline execution in batch 1) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add CS329Z chapters 3–4 to the "Mô phỏng" tab, as lessons 5–8 in Vietnamese: Framework & điều phối, Mẫu thiết kế agent, Kiến trúc bộ nhớ, Hệ đa agent.

**Architecture:** Content only, on the batch-1 engine. Each lesson is:
- a Markdown page, `docs/mo-phong/cs329z/<bai>.md`;
- a scene file, `docs/javascripts/sim/lessons/cs329z/<bai>.js`;
- a manifest entry (`ready: true`, `steps`);
- a nav entry in `mkdocs.yml`.

The engine changes only if a lesson needs a new shape. Such a change is ledgered and tested.

**Tech Stack:** As in batch 1: MkDocs 1.6.1, mkdocs-material 9.8.0, vanilla JS and SVG, `node --test`.

**Spec:** `specs/2026-12-17-mo-phong-design.md` (§7.5 table and lesson template). Batch-1 plan: `specs/2026-12-17-mo-phong-dot-1-plan.md` (Global Constraints and lesson task format).

## Global Constraints

- Every batch-1 Global Constraint still holds, except the branch: work on `feat/mo-phong-dot-2`. Never `git push`. Ask the user before merging or pushing to `main`.
- Sources:
  - the lecture notes `C:/Users/DAT/AppData/Local/Temp/claude/s/623505288273/scratchpad/cs329z-slides-2/notes05.md` … `notes08.md`;
  - the course site's description and readings per lecture.
  - The slide PDFs stay in the scratchpad and are never committed.
- Lesson slugs and manifest data are already in `courses/cs329z.js`:
  - `cs329z/framework-dieu-phoi`, `cs329z/mau-thiet-ke-agent`, `cs329z/bo-nho-agent`, `cs329z/he-da-agent`;
  - video ids `q0Q-Hy8TTps`, `JC_pLC5EX_w`, `qh5tP6PBZ6U`, `TlX_ft_PQIM`;
  - slides `lecture05`–`lecture08`.
- Readings, as listed on the course site:
  - **L5:** DSPy (arXiv 2310.03714), LangGraph Overview (docs.langchain.com/oss/python/langgraph/overview), Arena "HarnessTax" (arena.ai/blog/coding-agents-harness-tax). Lecture code: github.com/cs329z/lecture5-frameworks.
  - **L6:** ReAct (2210.03629), Anthropic "Building Effective AI Agents" (anthropic.com/engineering/building-effective-agents), LangChain "Context Engineering" (langchain.com/blog/context-engineering-for-agents). Extra: Reflexion (2303.11366), CodeAct (2402.01030).
  - **L7:** CoALA (2309.02427), MemGPT (2310.08560), Generative Agents (2304.03442).
  - **L8:** AutoGen (2308.08155), "Why Do Multi-Agent LLM Systems Fail?" (2503.13657), "Towards a Science of Scaling Agent Systems" (2512.08296).
- Scenes must stay legible at the batch-1 fix's smallest desktop app height (396 px at 1366×657).
- Authoring lessons from batch 1:
  - Use `note` (screen-aligned) for any text longer than a few words, never iso `panel` faces.
  - Lay rows along (+1,−1), which runs straight right on screen.
  - A control key reused across steps must keep the same option set.
  - `bars` has no `label`; use a floor `label`.

## Review Focus

1. **Scene id typos inside timelines and `onChange`** fail silently at runtime. Task 1's test closes the timeline part. For `onChange`, check every lesson's ids by a literal scan in the same test.
2. **Controls shared across steps.** Stepping back and forth between two `Thử tay` steps never throws and never shows a stale value.
3. **Short desktop screens.** At 1366×657 every step's focused entities and notes fit inside the stage, clear of the caption.
4. **The chain of lessons.**
   - Bài 4 → 5 → 6 → 7 → 8: the finish panel's "Bài tiếp theo", the summary steps' "Tiếp theo" lines and the course map's "Tiếp tục" all point at the right next lesson.
   - Bài 8 is the last released lesson, so its finish panel offers only the map and quiz.
5. **Facts and quiz keys.** Every number and name traces to `notes0N.md`. Every `data-correct` is the intended 0-based answer. Our own examples are labelled "Ví dụ minh họa".

---

### Task 1: Content test checks ids in timelines and `onChange`

**Files:** `tests/sim/content.test.js`

- [ ] **Step 1:** Add `sceneRefs(scene)` to the test file. It returns `[{step, id}]` for every entity id referenced by:
  - `show`, `hide`, `highlight`, `set` keys and `camera.focus`;
  - timeline actions: `from`, a string `to`, `pulse`, `set`, `move`, `fade`;
  - string literals passed to `api.setProps`, `api.setVisible`, `api.highlight` in `onChange` source text (regex over `String(fn)`, first argument only).

  Add a unit test on a synthetic scene: it must report a bad id in each of those places. The test fails first because `sceneRefs` does not exist.
- [ ] **Step 2:** Implement it and replace the per-lesson ref check with it. All four existing lessons must still pass. If one fails, fix the scene.
- [ ] **Step 3:** Run `node --test "tests/sim/*.test.js"` (green), then commit.

### Tasks 2–5: Lessons 5, 6, 7, 8

One task per lesson, in order. The per-lesson steps are the batch-1 plan's Task 6 steps 1–6, with these additions:
- **Manifest:** set `steps` to the real count and `ready: true`.
- **Nav:** add the lesson under `"Chương 3 · Framework & thiết kế"` or `"Chương 4 · Bộ nhớ & đa agent"` in `mkdocs.yml`.
- **Links:** the previous lesson's summary step and its "Tiếp theo" line link to this lesson. Task 2 updates Bài 4's "Chương 3 · sắp có" slab and line.
- **Design:** draft each lesson's step list from its notes file. Use the notes' "Candidate interactive visualizations" for the ≥ 2 `Thử tay` steps, and the course-site description for coverage:
  - **L5:** the data, system and evals pillars; DSPy signatures, modules and optimizers; LangGraph state, nodes and edges; open-source harnesses (mini-SWE-agent, OpenHands, Pi); durable orchestration (Temporal); observability.
  - **L6:** workflows vs agents; five workflow patterns; ReAct, Reflexion, CodeAct, ReWOO; context management (event log, compaction, observation masking, context isolation); the Pi harness case study.
  - **L7:** why memory; working, episodic, semantic and procedural memory; skill libraries; MemGPT tiers; reflective consolidation; maintenance; benchmarks; forgetting, privacy and over-personalization.
  - **L8:** single vs multi-agent; orchestrator, swarm and hybrid; handoffs, message boards and A2A; task ledgers, shared memory and worktree isolation; why multi-agent systems fail.
- **Commit:** `feat(sim): add CS329Z lesson N — <title>`

### Task 6: Verification and final review

- [ ] **Step 1:** Run `node --test "tests/sim/*.test.js"` and `python -m mkdocs build --strict`. Both are clean.
- [ ] **Step 2:** For each new lesson, in the preview at 1440×900, 1366×657 and 375×812, light and slate:
  - step through every step and exercise every control;
  - stepping between the `Thử tay` steps in both directions raises no console error;
  - check tooltips.
- [ ] **Step 3:** Check the chain from Review Focus 4. The course map shows "8 bài đã phát hành". Old pages are unchanged.
- [ ] **Step 4:** Final whole-branch review on the most capable model, then one TDD fix pass. Report to the user and ask before merging or pushing.
