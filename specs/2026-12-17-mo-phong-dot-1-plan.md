# Module "Mô phỏng" — Đợt 1: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the "Mô phỏng" tab with a reusable isometric SVG lesson engine, the CS329Z course map, and lessons 1–4 (chapters 1–2) of Stanford CS329Z, all in Vietnamese.

**Architecture:** No build step. Plain browser scripts under `docs/javascripts/sim/`. `core.js` holds pure, Node-testable math and state (UMD: `window.SimCore` / `module.exports`). `shapes.js` draws isometric SVG primitives. `engine.js` turns Markdown-authored `section.sim-step` blocks plus a per-lesson scene file into the 3-pane interactive lesson. The engine re-initialises through Material's `document$`. Lesson text lives in Markdown, so MkDocs search indexes it.

**Tech Stack:** MkDocs 1.6.1, mkdocs-material 9.8.0, vanilla ES2017 JS in IIFE/UMD, SVG, CSS custom properties, Node 24 built-in test runner (`node --test`) for the pure and content tests.

**Spec:** `specs/2026-12-17-mo-phong-design.md`

## Global Constraints

- The Cloudflare build stays `pip install -r requirements.txt && mkdocs build`. No npm and no bundler. `requirements.txt` is unchanged.
- `python -m mkdocs build --strict` must pass with zero warnings.
- JS style follows `docs/javascripts/*.js`:
  - wrap code in an IIFE;
  - re-init via `window.document$.subscribe(init)`;
  - tear down listeners, rAF and observers on every re-init.
- Shortcuts must not collide with Material's (`/ s f p , n .`). Lesson keys: `ArrowLeft`, `ArrowRight`, `Space`.
- Step hash: `#buoc-<n>` (1-based).
- localStorage key: `sim-progress-v1`, shape `{ last: slug, lessons: { [slug]: { seen: [int], done: bool } } }`.
- Step tags allowed: `Khái niệm`, `Cách hoạt động`, `Thử tay`, `So sánh`, `Lỗi thường gặp`, `Tóm tắt`.
- Every lesson has 8–12 steps and at least 2 `Thử tay` steps whose scene step has `controls`.
- Every lesson ends with 6–8 `.mcq-quiz` questions.
- Isometric projection: `sx = (x − y)·cos30°·S`, `sy = (x + y)·sin30°·S − z·S`, with `S = 40`.
- Layout breakpoint: `960px`. Stage ≈ 62% width on desktop.
- Camera tween: 700 ms, ease-in-out cubic.
- All colours come from `--sim-*` CSS variables, with a `[data-md-color-scheme="slate"]` variant.
- Vietnamese copy is written in our own words from `notes0N.md`. Never paste slide text or Stanford images.
- Our own illustrative examples must read as examples ("Ví dụ minh họa").
- Never `git push`. Commit on branch `feat/mo-phong-dot-1` only. Ask the user before merging or pushing to `main`.

## Review Focus

1. **Instant navigation re-entry.** Going lesson → other page → lesson, and lesson A → lesson B, must leave exactly one rAF loop and one keydown listener. Arrow keys on non-lesson pages do nothing.
2. **Bad deep links.** `#buoc-0`, `#buoc-99` and `#abc` open step 1, the last step and step 1 respectively, with no exception.
3. **Unusable localStorage.** Corrupt JSON or a throwing `setItem` (private mode) still lets the lesson run. Progress is silently skipped.
4. **Keyboard while typing.** With Material search open or focus in a control input, Arrow and Space do not change steps or pause. Space never scrolls the page on a desktop lesson.
5. **Scene script fails to load** (404 or exception). The step text stays readable and navigable. The stage shows a short Vietnamese error. No uncaught error escapes.

---

### Task 1: Pure core (`core.js`) with Node tests

**Files:**
- Create: `docs/javascripts/sim/core.js`
- Test: `tests/sim/core.test.js`

**Interfaces:**
- Produces (on `window.SimCore` and in `module.exports`):
  - `S = 40`
  - `iso(x, y, z, s = S) -> { x, y }`
  - `boundsOf(points: {x,y}[]) -> { minX, minY, maxX, maxY }`
  - `fitViewBox(bounds, aspect: number, pad = 0.12) -> { x, y, w, h }`: pads the bounds by `pad·max(w,h)`, then widens or heightens to match `aspect = w/h`, keeping the centre.
  - `lerpBox(a, b, t) -> box`
  - `easeInOutCubic(t) -> number`
  - `timelineAt(actions: {at, dur}[], tMs, loop = false, gap = 600) -> { action, p }[]`: returns started actions only, with `p` clamped to [0,1]. With `loop`, `tMs` wraps on `max(at+dur) + gap`.
  - `parseStepHash(hash: string, count: int) -> int`: 0-based index, clamped.
  - `stepHash(index: int) -> string`
  - `foldSteps(steps, index) -> { visible: {[id]: bool}, props: {[id]: object} }`: cumulative `show`, `hide` and `set` over steps `0..index`. Highlight is not folded.
  - `createProgressStore(storage, key = "sim-progress-v1") -> { read(), markSeen(slug, i), markDone(slug), setLast(slug), lesson(slug) -> {seen, done} }`

- [ ] **Step 1: Write failing tests** in `tests/sim/core.test.js`, using `node:test` and `node:assert/strict`, loading `../../docs/javascripts/sim/core.js` with `require`:
  - `iso(1,0,0)` → `{x: 34.641, y: 20}` (to 3 dp). `iso(0,0,1)` → `{x: 0, y: -40}`.
  - `fitViewBox({minX:0,minY:0,maxX:100,maxY:50}, 1, 0)` → `w === h === 100`, centred: `x === 0`, `y === -25`.
  - `timelineAt([{at:0,dur:100},{at:200,dur:100}], 50)` → one entry with `p === 0.5`.
  - The same call at `t = 250` → two entries, `p` values `[1, 0.5]`.
  - With `loop = true` and `gap = 100`, `t = 450` behaves like `t = 50`.
  - `parseStepHash("#buoc-3", 10) === 2`. `"#buoc-0"` → `0`. `"#buoc-99"` → `9`. `"#abc"` → `0`. `""` → `0`.
  - `stepHash(2) === "#buoc-3"`.
  - `foldSteps([{hide:["a"]},{show:["a"],set:{a:{n:1}}},{}], 2)` → `visible.a === true`, `props.a.n === 1`.
  - Progress store with a Map-backed fake storage: `markSeen("k/a",0)` then `markSeen("k/a",0)` gives `seen` of `[0]`. `markDone` sets `done`. `setLast` sets `read().last`.
  - Progress store when `getItem` returns `"{bad json"` → `read()` returns an empty state.
  - Progress store when `setItem` throws → `markSeen` does not throw.
- [ ] **Step 2: Run** `node --test tests/sim/` → FAIL (module not found).
- [ ] **Step 3: Implement** `core.js` as UMD: `(function (root, f) { if (typeof module === "object" && module.exports) module.exports = f(); else root.SimCore = f(); })(this, function () { … })`. No DOM access.
- [ ] **Step 4: Run** `node --test tests/sim/` → all pass.
- [ ] **Step 5: Commit** (create branch `feat/mo-phong-dot-1` first): `git add docs/javascripts/sim/core.js tests/sim/core.test.js && git commit -m "feat(sim): add pure isometric/camera/timeline/progress core"`

### Task 2: Shapes library and theme colours

**Files:**
- Create: `docs/javascripts/sim/shapes.js`
- Create: `docs/stylesheets/sim.css` (this task adds only the `--sim-*` tone variables and the `.sim-svg` shape classes)

**Interfaces:**
- Consumes: `SimCore.iso`, `SimCore.S`
- Produces: `window.SimShapes = { define(name, fn), draw(name, props, ctx) -> { g, shadow?, label? }, el(tag, attrs, children?) -> SVGElement, names() -> string[] }`
  - `fn(props, ctx)` draws at the local origin. `ctx = { iso, el, S }`.
  - Every face carries the classes `sh-top`, `sh-left` or `sh-right`, plus the tone class `tone-<tone>` on the group.
  - Tones: `indigo`, `violet`, `pink`, `green`, `red`, `amber`, `slate`, `paper`.
- Shapes, with their props:
  - **Base:** `box{w,d,h,tone,label,sideLabel}`, `slab{w,d,h=0.4,tone,sideLabel}`, `label{text,size,tone}` (lies flat on the floor), `link{from:[x,y,z],to:[x,y,z],flow:bool,tone}`, `packet{text,tone}`, `bubble{text,tone}` (screen-aligned callout).
  - **Batch 1:** `chip{label}`, `doc{pages=3,tone,label}`, `cylinder{r,h,tone,label}`, `server{units=3,tone,label}`, `person{tone,label}`, `toolbox{tone,label}`, `bars{values:number[],labels:string[],tone,highlight:int}`, `tokens{items:string[],tone,mask:bool[]}`, `graphLayer{nodes:[[x,y]],edges:[[i,j]],tone,path:int[]}`, `dots{points:[[x,y]],tone,highlight:int[]}`.

- [ ] **Step 1: Write** `shapes.js`. Each shape returns its parts. `shadow` is a blurred floor ellipse/diamond, which the engine places in the floor layer.
- [ ] **Step 2: Add** tone variables to `sim.css`. Each tone has `--sim-<tone>-top`, `-left` and `-right`, derived from the site's `--g1 #4f46e5`, `--g2 #9333ea`, `--g3 #ec4899` plus green `#10b981`, red `#ef4444`, amber `#f59e0b`. Add darker or desaturated values under `[data-md-color-scheme="slate"]`. Stroke uses `--sim-ink`.
- [ ] **Step 3: Verify visually** once Task 3 exists. Task 3's verification renders every `SimShapes.names()` entry, so nothing runs here.
- [ ] **Step 4: Commit:** `feat(sim): add isometric shape library and tone palette`

### Task 3: Lesson engine, layout and course map (`engine.js` + rest of `sim.css`)

**Files:**
- Create: `docs/javascripts/sim/engine.js`
- Modify: `docs/stylesheets/sim.css` (layout, step card, goals, step bar, controls, tooltip/popover, HUD, course-map cards)
- Modify: `mkdocs.yml`:
  - `extra_css` += `stylesheets/sim.css`
  - `extra_javascript` += `javascripts/sim/core.js`, `javascripts/sim/shapes.js`, `javascripts/sim/engine.js`, in that order and after `pentest.js`
- Modify: `docs/javascripts/pentest.js`: in `grade()`, stop the session only when `/\/pentest\//.test(window.location.pathname)`.

**Interfaces:**
- Consumes: everything in `SimCore` and `SimShapes`.
- Produces: `window.Sim = { register(slug, def), course(id, manifest), _active }`.
- Markup contract, which content tasks rely on:
  - The lesson root is `div.sim-lesson[data-sim="<khoa>/<bai>"]`. It contains `div.sim-goals > ul` and `section.sim-step[data-tag][data-goal][data-short?]`, each starting with an `h2`.
  - The course map root is `div.sim-course-map[data-course="<khoa>"]`. It may contain no-JS fallback links, which are replaced on mount.
- Scene def format: as in the spec, §7.3. Entities are `{id, shape, at:[x,y,z], props, info, hidden}`.
- Steps are `{camera:{focus:[ids], zoom?}, show, hide, set, highlight, timeline:[…], loop, controls:[…], onChange(state, api)}`.
- Timeline action kinds: `move{id,to}`, `emit{from,to,text,tone}`, `pulse{id}`, `set{id,props}`, `fade{id,to:0|1}`.
- `api = { setProps(id, props), setVisible(id, bool), highlight(ids), play(actions, {loop}) }`.
- Control state persists across steps of one lesson visit.
- Script loading:
  - Scene files: `<base>/lessons/<khoa>/<bai>.js`.
  - Course manifests: `<base>/courses/<khoa>.js`.
  - `<base>` is the directory of `engine.js`'s own `src`.
- **Engine behaviour checklist** (each one is verified in Task 7):
  - The DOM is built only when JS runs. Without JS, sections read top to bottom.
  - SVG has five layers: `floor`, `rings`, `scene`, `labels`, `fx`.
  - The scene layer is sorted by `x + y + z` of `at`.
  - Changing step:
    - folds state with `foldSteps`;
    - fades entities in and out (opacity, 300 ms);
    - tweens `viewBox` to `fitViewBox` of the focused entities' `getBBox()` union;
    - restarts the step timeline;
    - updates the card, goals (✓ for `goal ≤ data-goal`, and the next one emphasised), the step bar (`aria-current`) and the hash via `history.pushState`;
    - listens to `popstate`/`hashchange` to follow Back and Forward.
  - The last step shows "Hoàn thành ✓", which calls `markDone`, plus a "Bài tiếp theo" link from the manifest.
  - One rAF loop. It pauses on `visibilitychange` hidden, when an IntersectionObserver reports the stage offscreen, and on Space or the pause button. A "Đang tạm dừng" HUD shows while paused.
  - With `prefers-reduced-motion`, timelines jump to `p = 1` and there is no loop.
  - Hover or focus on an entity with `info` shows a tooltip with its name. Click shows a popover with `info`. Entities with `info` get `tabindex=0` and `role=button`.
  - If `steps` in the manifest ≠ the number of sections, or the scene's `steps.length` ≠ the number of sections, log `console.warn`.
  - If the scene fails to load, show "Không tải được mô phỏng — nội dung bài vẫn đọc được bên dưới."
  - `destroy()` removes every listener, observer and rAF. `init` calls the previous `destroy()` first.
  - On resize (ResizeObserver on the stage), the camera is re-fitted without a tween.
- **CSS:**
  - Full width only on lesson pages: `.md-main:has(.sim-lesson) .md-grid { max-width: none }`.
  - Desktop height is `calc(100vh - var(--md-header-height, 2.4rem) - tabs height)`, using a CSS grid of stage, side and bar.
  - Below `960px`, everything stacks and the bar is `position: sticky; bottom: 0`.

- [ ] **Step 1: Write** `engine.js` against the contract above.
- [ ] **Step 2: Write** the remaining `sim.css`, and make the `mkdocs.yml` asset changes and the `pentest.js` guard.
- [ ] **Step 3: Run** `node --test tests/sim/` → still passes. Run `python -m mkdocs build --strict` → passes.
- [ ] **Step 4: Commit:** `feat(sim): add lesson engine, layout and course map; scope quiz session stop to pentest pages`

### Task 4: Tab page, CS329Z course manifest and course map

**Files:**
- Create: `docs/mo-phong/index.md`. Contents:
  - `hide: [navigation, toc]`;
  - a `hero hero-sec` with the usage hints ←/→, Space and "bấm vào vật";
  - one handwritten course card linking to `cs329z/`.
- Create: `docs/mo-phong/cs329z/index.md`. Contents:
  - course intro, instructors (Diyi Yang, Michael Ryan, John Yang), prerequisites (CS224N/CS224U/CS224V/CS336 or equivalent NLP);
  - HW1 and HW2 summaries and a grading summary (Project 40%, Homework 15%, HW quizzes 15%, Paper video 10%, Peer review 20%);
  - `div.sim-course-map[data-course="cs329z"]` with no-JS links to ready lessons;
  - "Buổi khách mời": Terminal-Bench, Andrew Ng and SWE-bench as `.video-card`s with 2–3 lines each, taken from the official descriptions, plus a note that the summary is based on the official description only;
  - a source link to cs329z.stanford.edu.
- Create: `docs/javascripts/sim/courses/cs329z.js`. It calls `Sim.course("cs329z", {...})` with all 9 chapters and 16 lessons from spec §7.5:
  - slugs `cs329z/agent-la-gi`, `cs329z/llm-cho-nguoi-xay-agent`, `cs329z/rag`, `cs329z/tool-use-mcp` (`ready: true`);
  - lessons 5–16 with `ready: false` and slugs reserved by their Vietnamese titles;
  - `video` (YouTube IDs from the course site) and `slides` (`https://web.stanford.edu/class/cs329z/slides/lectureNN.pdf`) for every lecture.
- Modify: `mkdocs.yml` nav. Insert after "Lộ trình Pentest":
  ```yaml
  - Mô phỏng:
      - mo-phong/index.md
      - "CS329Z · Kỹ nghệ AI Agent":
          - mo-phong/cs329z/index.md
          - "Chương 1 · Nền tảng":
              - "Bài 1 · Agentic system là gì?": mo-phong/cs329z/agent-la-gi.md
              - "Bài 2 · LLM cho người xây agent": mo-phong/cs329z/llm-cho-nguoi-xay-agent.md
          - "Chương 2 · Khối xây dựng":
              - "Bài 3 · RAG": mo-phong/cs329z/rag.md
              - "Bài 4 · Tool use, Function calling & MCP": mo-phong/cs329z/tool-use-mcp.md
  ```
  The four lesson files are created as one-step placeholders in this task (one `sim-step` with "Đang biên soạn") so that `--strict` passes. Tasks 5 and 6 replace them.
- Test: `tests/sim/content.test.js`

**Interfaces:**
- Produces: the `content.test.js` checks that Task 6 must satisfy. For every `ready: true` lesson in the manifest (loaded with `vm`, stubbing `Sim.course`/`Sim.register`):
  - `docs/mo-phong/<slug>.md` exists;
  - it contains `data-sim="<slug>"`;
  - its `mkdocs.yml` nav path is present;
  - the scene file exists and registers `<slug>`;
  - the count of `class="sim-step"` equals the scene's `steps.length` and manifest `steps`;
  - every `data-tag` is in the allowed list.
- The quality checks are gated by `ready && !placeholder`:
  - 8–12 steps;
  - at least 2 `Thử tay` steps whose scene step has `controls`;
  - one `.mcq-quiz` with 6–8 `.mcq-item`, each `data-correct` < its option count.
  - A lesson is a placeholder when the manifest marks it `placeholder: true`. Task 6 removes that flag per lesson.

- [ ] **Step 1: Write** `tests/sim/content.test.js` with the assertions above.
- [ ] **Step 2: Run** `node --test tests/sim/` → FAIL (manifest missing).
- [ ] **Step 3: Create** the pages, manifest, placeholders and nav.
- [ ] **Step 4: Run** `node --test tests/sim/` and `python -m mkdocs build --strict` → both pass.
- [ ] **Step 5: Commit:** `feat(sim): add Mô phỏng tab, CS329Z course map and manifest`

### Task 5: Glossary tooltips

**Files:**
- Modify: `includes/abbreviations.md`. Add Vietnamese one-line definitions for: LLM, RAG, MCP, BM25, HNSW, DPR, API, SFT, RL, ReAct, A2A. Add only terms that don't exist yet, and keep the existing format `*[TERM]: …`.

- [ ] **Step 1: Add** the terms.
- [ ] **Step 2: Run** `python -m mkdocs build --strict` → passes. Then spot-check that one pentest page still renders its existing tooltips.
- [ ] **Step 3: Commit:** `docs: add AI agent terms to site glossary`

### Task 6: Lessons 1–4 (content, scenes, quizzes)

One sub-task per lesson. Do them in order: 1, 2, 3, 4.

Each lesson:
- **Files:**
  - Replace `docs/mo-phong/cs329z/<bai>.md`.
  - Create `docs/javascripts/sim/lessons/cs329z/<bai>.js`.
  - Update the manifest `steps` and drop `placeholder`.
- **Sources:**
  - `C:/Users/DAT/AppData/Local/Temp/claude/s/623505288273/scratchpad/cs329z-slides/notes0N.md`;
  - the spec's §7.5 draft outline, adjusted to the notes. If the notes disagree with the outline, follow the notes.
- **Page structure:**
  - front matter `title`, `description`, `hide: [navigation, toc]`;
  - `div.sim-lesson` holding goals and 8–12 `section.sim-step`;
  - then, outside the lesson div: `## Tài liệu gốc` (`.video-grid` card for the lecture video, slide PDF link, the lecture's readings from the course site), `## Tự kiểm tra` (`.mcq-quiz`, 6–8 items, using the exact markup of `docs/pentest/bao-cao/su-nghiep.md`) and `## Đọc thêm`.
- **Each step:**
  - roughly ≤ 150 words of main text;
  - at least one extra block (table, short code/JSON, `!!! tip "Insight"`, or "Ví dụ minh họa");
  - our own wording, with facts traceable to the notes.

- [ ] **Step 1 (per lesson):** Draft the step list (title, tag, scene idea) from the notes and check it against the constraints.
- [ ] **Step 2:** Write the `.md`.
- [ ] **Step 3:** Write the scene `.js`, including the `controls` steps. Planned controls:
  - **L1:** workflow ↔ agent toggle; compounding-error sliders (steps n, per-step accuracy p → pⁿ).
  - **L2:** temperature / top-p sliders over a token distribution; full ↔ linear/hybrid attention toggle; JSON grammar toggle masking tokens.
  - **L3:** chunk-size choice; BM25 / Dense / Hybrid choice re-ranking documents.
  - **L4:** query choice → tool selection; failure-mode choice (wrong args / unknown tool / loop).
  - Use the notes' "Visualizable ideas" where they fit better.
- [ ] **Step 4:** Run `node --test tests/sim/` and `python -m mkdocs build --strict` → pass.
- [ ] **Step 5:** Open the lesson in the preview. Every step renders, the camera frames the focused entities, and the controls change the scene. No console errors.
- [ ] **Step 6:** Commit: `feat(sim): add CS329Z lesson N — <title>`

### Task 7: Full verification

- [ ] **Step 1:** Run `node --test tests/sim/` and `python -m mkdocs build --strict`. Both are clean.
- [ ] **Step 2:** In the preview (`.claude/launch.json` "mkdocs", port 8765), at 1440×900, 1024×768 and 375×812, in light and slate, on each lesson:
  - step through with the buttons, the arrows and the step bar;
  - check that `#buoc-3` opens step 3, and that `#buoc-0`, `#buoc-99` and `#abc` behave as Review Focus 2 says;
  - check that Back and Forward walk the steps (if Material's instant navigation fights `pushState`, switch to `replaceState` and report it);
  - check Space pause and the HUD, entity tooltips and popovers, and every control;
  - check "Hoàn thành ✓" → the course map shows progress and "Tiếp tục".
- [ ] **Step 3:** Run the Review Focus checks by script with `javascript_tool`:
  - navigate lesson → `/pentest/` → lesson → other lesson, then assert one active instance and one keydown handler (count via a test hook `Sim._active` and a debug counter `Sim._listeners`);
  - set `localStorage['sim-progress-v1'] = '{bad'` and reload → the lesson works;
  - stub `localStorage.setItem` to throw → no errors;
  - open the search and type → no step change;
  - temporarily point a lesson at a missing scene → the error message shows and the text still works (revert afterwards).
- [ ] **Step 4:** Emulate reduced motion → no looping animation. Check that the old pages (Trang chủ, Pentest index, one pentest lesson with a quiz, the blog) look unchanged.
- [ ] **Step 5:** Take screenshots for the user. Report what was checked and anything that is not verified. Ask before merging into `main` or pushing.
