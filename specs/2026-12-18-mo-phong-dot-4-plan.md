# Module "Mô phỏng" — Đợt 4: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (the user chose inline execution in batch 1) to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add CS329Z chapters 7–8 to the "Mô phỏng" tab, as lessons 12–14 in Vietnamese: Nền tảng đánh giá & thiết kế benchmark, LLM-as-Judge & hạ tầng đánh giá, An toàn & guardrails.

**Architecture:** Content only, on the batch-1 engine, exactly as batches 2–3. Each lesson is:
- a Markdown page, `docs/mo-phong/cs329z/<bai>.md`;
- a scene file, `docs/javascripts/sim/lessons/cs329z/<bai>.js`;
- a manifest entry (`ready: true`, `steps`);
- a nav entry in `mkdocs.yml`.

**Tech Stack:** As in batch 1: MkDocs 1.6.1, mkdocs-material 9.8.0, vanilla JS and SVG, `node --test`.

**Spec:** `specs/2026-12-17-mo-phong-design.md` (§7.5 table and lesson template). Batch-1 plan: `specs/2026-12-17-mo-phong-dot-1-plan.md` (Task 6 = the per-lesson steps). Batch-3 plan: `specs/2026-12-18-mo-phong-dot-3-plan.md` (phone-legibility constraint).

## Global Constraints

- Every batch-1 to batch-3 Global Constraint still holds, except the branch: work on `feat/mo-phong-dot-4`, cut from `main` at 0057282. Never `git push`. Ask the user before merging or pushing to `main`.
- Sources:
  - the lecture notes `C:/Users/DAT/AppData/Local/Temp/claude/s/623505288273/scratchpad/cs329z-slides-4/notes13.md`, `notes15.md`, `notes17.md` (slides = PDF pages);
  - the course site's schedule and readings per lecture (below).
  - The slide PDFs stay in the scratchpad and are never committed.
  - A value the notes mark "approx." (read off a chart) is written as "khoảng …" and never used as a quiz answer.
- Lesson slugs and manifest data are already in `courses/cs329z.js`:
  - `cs329z/thiet-ke-benchmark`, `cs329z/llm-as-judge`, `cs329z/an-toan-guardrails`;
  - video ids `_iVIugwpiUI`, `J61-q-mk9y0`, `svGRZtwuUs4`;
  - slides `lecture13`, `lecture15`, `lecture17`.
  - Each manifest `short` line is rewritten to follow what the slides actually cover.
- Nav: `"Chương 7 · Đánh giá"` (Bài 12, 13) and `"Chương 8 · An toàn"` (Bài 14).
- Videos (YouTube oEmbed, author "Stanford Online"):
  - `_iVIugwpiUI` "How to Evaluate AI Agents: Benchmark Design | Stanford CS329Z Lecture 12 with John Yang";
  - `J61-q-mk9y0` "LLM-as-a-Judge: How to Grade AI Agents | Stanford CS329Z Lecture 13 with John Yang";
  - `svGRZtwuUs4` "AI Agent Safety: Prompt Injection & Guardrails | Stanford CS329Z Lecture 14 with Diyi Yang".
  - Each page's "Về số thứ tự bài giảng" note says the YouTube number and why it is lower: the schedule puts guest sessions between the slide decks (Terminal-Bench, Mon Oct 26, lecture10.pdf; Fireside Chat with Andrew Ng, Mon Nov 9, no slides; Guest Lecture SWE-bench, Mon Nov 16, no slides). Bài 12 names Terminal-Bench; Bài 13 adds Andrew Ng; Bài 14 adds SWE-bench.
- Readings, as listed on the course site:
  - **L13 (Wed Nov 4):** Zhu et al., "Establishing Best Practices for Building Rigorous Agentic Benchmarks" (arXiv 2507.02825, 2025). Additional: Press, "How to Build Good Language Modeling Benchmarks" (2024, ofir.io/How-to-Build-Good-Language-Modeling-Benchmarks/); Polo et al., "tinyBenchmarks: Evaluating LLMs with Fewer Examples" (2402.14992, ICML 2024).
  - **L15 (Wed Nov 11):** Grace et al., "Demystifying Evals for AI Agents" (Anthropic, 2026, anthropic.com/engineering/demystifying-evals-for-ai-agents); Zheng et al., "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena" (2306.05685, NeurIPS 2023); Ryan et al., "AutoMetrics: Approximate Human Judgements with Automatically Generated Evaluators" (2512.17267, ICLR 2026). Additional: Zhu et al., "AutoLibra: Agent Metric Induction from Open-Ended Human Feedback" (ICLR 2026, openreview.net/forum?id=4BjGVZ7Bxn).
  - **L17 (Wed Nov 18):** Shao et al., "PrivacyLens: Evaluating Privacy Norm Awareness of LMs in Action" (2409.00138, NeurIPS 2024 D&B); Zhang & Yang, "Searching for Privacy Risks in LLM Agents via Simulation" (2508.10880, 2025); Li, "Agentic LLMs as Powerful Deanonymizers" (2601.05918, 2026). Additional: Wen et al., "Contextualized Privacy Defense for LLM Agents" (2603.02983, 2026); OpenAI, "Understanding Prompt Injections: A Frontier Security Challenge" (2025, openai.com/index/prompt-injections/); Anthropic, "Anthropic's Responsible Scaling Policy" (2023, anthropic.com/news/anthropics-responsible-scaling-policy).
- Citation years: arXiv v1 year unless a venue is named on the slide or the course site (batch-2 ruling; batch-3 NAT ruling).
- **Facts (new, from the batch-3 final review):**
  - a number sits only under the title or name of the work it comes from, never under a neighbouring paper's title;
  - a variant's number is paired with that variant's name (batch 3: LocalE vs GlobalE);
  - our own scene example is never credited to the slides; claims never go beyond the notes (no added adjectives such as "đắt", no counts the notes do not give);
  - short labels avoid Vietnamese words with a second common meaning (batch 3: "Tiền").
- **Timelines (new):** a note or label that a timeline rewrites starts with the same content as the timeline's first frame, so nothing flashes at the start of each loop.
- **Safety lesson (Bài 14):** teach the defender's view. Attacks are described only at the level the slides present them (what the attack is, the example shown, measured rates, defences); no working payloads beyond what the slides print, and every example of an injected instruction is visibly marked as an attack inside the scene.

## Review Focus

1. **Facts and quiz keys.** Every number and name traces to `notes13/15/17.md`, under the right source; "approx." values say "khoảng"; every `data-correct` is the intended 0-based answer; our own examples are labelled "Ví dụ minh họa".
2. **Phone legibility.** At 375×812 every step of Bài 12–14, in every choice, meets the scale floor (≥ 0.32), with no label overlapping another or leaving the stage over the whole timeline.
3. **Runtime label growth and timeline starts.** Labels and notes set by timelines or `onChange` never overlap neighbours at 1366×657 or 375×812, and never flash a placeholder.
4. **The chain of lessons.**
   - Bài 11 → 12 → 13 → 14: finish panel, summary slabs, "Tiếp theo" lines and the course map's "Tiếp tục".
   - Bài 11's "Chương 7 · sắp có" slab and line become a link to Bài 12.
   - Bài 14 is the last released lesson, so its finish panel offers only the map and quiz; its summary points to "Chương 9 · sắp có".
5. **Safety content.** Bài 14 stays at the slides' level of detail, frames every attack from the defender's side, and marks injected text as an attack in the scene.

---

### Tasks 1–3: Lessons 12, 13, 14

One task per lesson, in order. Per-lesson steps are the batch-1 plan's Task 6 steps 1–6, with the batch-2 additions (manifest `steps` + `ready: true`, nav entry, previous lesson links forward), and:
- **Layout:** follow the batch-3 phone-legibility constraint from the first draft; measure each step at 375×812 and 1366×657 before committing.
- **Design:** draft each step list from the notes. Use the notes' "Candidate interactive visualizations" for the ≥ 2 `Thử tay` steps. Coverage:
  - **L12 (lecture 13), 12 steps:** what a benchmark is (NLP → exams → chat → safety → agents); GPQA Diamond's filter; chat and safety benchmarks (LC AlpacaEval 0.98 vs length 0.35; AIR-Bench 314 risk categories); why benchmarks matter and Goodhart (our own example); Thử tay LM vs agent benchmark; Thử tay problem statements (WebShop → SWE-bench → τ-bench → CodeClash); environments (TextWorld → OSWorld); Thử tay grading grid (binary/continuous × fixed/relative); Thử tay evaluation protocol (48% / 61% / 72%); Thử tay seven properties (SWE-bench 2023 vs today); trustworthy scores (DeepSWE 70% vs 67%, ± error, cost); summary.
  - **L13 (lecture 15), 12 steps:** the verification stage; Thử tay "can code grade it?" along slide 7's spectrum; false negative / false positive (slide 8); grader trade-offs code / human / LM (slides 13, 16, 19, 22, 23); G-Eval's probability-weighted score (bar heights are chart readings, shown without numbers); RLHF and MT-Bench (Phase 2); Thử tay pointwise vs pairwise (slide 52); Thử tay position bias (MT-Bench Table 2, default prompt); Thử tay length bias (LC AlpacaEval, gpt4_1106_preview); judging actions (WebVoyager 85.3%, κ 0.70; Agent-as-a-Judge ~90% vs ~70%); Thử tay average vs pass@2 vs pass^2 (slide 87); summary. Slides 72–74's copied subtitles are not attributed to Wang et al.; the WebVoyager k = 1/2/3 rows are left out because the slide does not define k.
  - **L14 (lecture 17), 12 steps:** why agents change risk (five reasons; agent architecture; METR OpenAI / Hugging Face incident numbers); threat model (Shostack, who / channel / end, STRIDE); four ways agents fail on their own (slide 16 with reward hacking, Replit / PocketOS, Laban et al., CodeClash, fake receipts, overclaims); Thử tay overeager cleanup (slide 21 table); privacy leakage and three defenses (PrivacyLens approx. values as "khoảng"; CDI PP / HS / AD, abbreviations not expanded); prompt injection via the GitHub MCP example (no citation, as on the slide); Thử tay where injections enter (EIA 70%, pop-ups 92.7% OSWorld, AgentDojo, PoisonedRAG ~90%); misuse and misalignment (simulated blackmail rates, "(Anthropic, 2025)" as printed); Thử tay collusion with shared vs separate reward (Gemini-3.7-Flash curve, approx., y axis not named); adaptive attacks (Nasr et al., 2025, as printed; 12 defenses static vs adaptive); Thử tay design patterns and CaMeL; summary with open problems. Not used: the Invariant Labs, AgentHarm, "Agentic Misalignment" and "The Attacker Moves Second" names, which come only from [note]s; the slide-41 approx. refusal values.
- **Commit:** `feat(sim): add CS329Z lesson N — <title>`

### Task 4: Verification and final review

- [ ] **Step 1:** `node --test "tests/sim/*.test.js"` and `python -m mkdocs build --strict` are clean.
- [ ] **Step 2:** For each new lesson, at 1440×900, 1366×657 and 375×812, light and slate: step through every step and every control, sample the whole timeline for overlaps and off-stage labels, and step between `Thử tay` steps in both directions with no console error.
- [ ] **Step 3:** Check the chain from Review Focus 4. The course map shows "14 bài đã phát hành". Old pages are unchanged apart from Bài 11's link.
- [ ] **Step 4:** Final whole-branch review on the most capable model, then one TDD fix pass. Report to the user and ask before merging or pushing.
