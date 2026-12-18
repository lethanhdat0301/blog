// Test phần lõi thuần (không DOM) của engine Mô phỏng — chạy: node --test tests/sim/
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const core = require(path.join(__dirname, "../../docs/javascripts/sim/core.js"));

const r3 = (n) => Math.round(n * 1000) / 1000;

test("iso projects grid units to screen with S = 40", () => {
  assert.equal(core.S, 40);
  const a = core.iso(1, 0, 0);
  assert.deepEqual({ x: r3(a.x), y: r3(a.y) }, { x: 34.641, y: 20 });
  const b = core.iso(0, 0, 1);
  assert.deepEqual({ x: r3(b.x), y: r3(b.y) }, { x: 0, y: -40 });
  const c = core.iso(1, 1, 0, 10);
  assert.deepEqual({ x: r3(c.x), y: r3(c.y) }, { x: 0, y: 10 });
});

test("boundsOf returns the min/max box of points", () => {
  assert.deepEqual(core.boundsOf([{ x: 3, y: -1 }, { x: -2, y: 5 }]), { minX: -2, minY: -1, maxX: 3, maxY: 5 });
});

test("fitViewBox matches the aspect ratio and keeps the centre", () => {
  const v = core.fitViewBox({ minX: 0, minY: 0, maxX: 100, maxY: 50 }, 1, 0);
  assert.equal(v.w, 100);
  assert.equal(v.h, 100);
  assert.equal(v.x, 0);
  assert.equal(v.y, -25);
});

test("fitViewBox pads by pad * max(w, h) before fitting", () => {
  const v = core.fitViewBox({ minX: 0, minY: 0, maxX: 100, maxY: 100 }, 1, 0.1);
  assert.equal(r3(v.w), 120);
  assert.equal(r3(v.x), -10);
});

test("fitViewBox with a top reserve keeps the content below the reserved band", () => {
  // 25% trên cùng dành cho caption: nội dung phải nằm gọn trong 75% phía dưới, đúng tỉ lệ khung
  const v = core.fitViewBox({ minX: 0, minY: 0, maxX: 100, maxY: 100 }, 1, 0, 0.25);
  assert.equal(r3(v.w / v.h), 1);
  assert.ok(v.y + 0.25 * v.h <= 0 + 1e-9, "content top is under the band");
  assert.ok(v.y + v.h >= 100 - 1e-9, "content bottom is inside the box");
  assert.ok(v.x <= 0 && v.x + v.w >= 100, "content fits horizontally");
  assert.ok(Math.abs(v.y + 0.25 * v.h) < 1e-9, "band ends exactly at the content top");
});

test("fitViewBox ignores an out-of-range top reserve", () => {
  const a = core.fitViewBox({ minX: 0, minY: 0, maxX: 100, maxY: 50 }, 1, 0);
  assert.deepEqual(core.fitViewBox({ minX: 0, minY: 0, maxX: 100, maxY: 50 }, 1, 0, 0.9), a);
  assert.deepEqual(core.fitViewBox({ minX: 0, minY: 0, maxX: 100, maxY: 50 }, 1, 0, NaN), a);
});

test("lerpBox and easeInOutCubic interpolate", () => {
  const m = core.lerpBox({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 20, w: 30, h: 40 }, 0.5);
  assert.deepEqual(m, { x: 5, y: 10, w: 20, h: 25 });
  assert.equal(core.easeInOutCubic(0), 0);
  assert.equal(core.easeInOutCubic(1), 1);
  assert.equal(core.easeInOutCubic(0.5), 0.5);
});

test("timelineAt returns started actions with clamped progress", () => {
  const acts = [{ at: 0, dur: 100 }, { at: 200, dur: 100 }];
  const a = core.timelineAt(acts, 50);
  assert.equal(a.length, 1);
  assert.equal(a[0].p, 0.5);
  const b = core.timelineAt(acts, 250);
  assert.deepEqual(b.map((e) => e.p), [1, 0.5]);
});

test("timelineAt wraps time when looping", () => {
  const acts = [{ at: 0, dur: 100 }, { at: 200, dur: 100 }];
  const a = core.timelineAt(acts, 450, true, 100);
  assert.equal(a.length, 1);
  assert.equal(a[0].p, 0.5);
});

test("timelineAt treats zero-duration actions as done once started", () => {
  const a = core.timelineAt([{ at: 10, dur: 0 }], 10);
  assert.equal(a.length, 1);
  assert.equal(a[0].p, 1);
});

test("parseStepHash clamps and tolerates garbage", () => {
  assert.equal(core.parseStepHash("#buoc-3", 10), 2);
  assert.equal(core.parseStepHash("#buoc-0", 10), 0);
  assert.equal(core.parseStepHash("#buoc-99", 10), 9);
  assert.equal(core.parseStepHash("#abc", 10), 0);
  assert.equal(core.parseStepHash("", 10), 0);
  assert.equal(core.parseStepHash(undefined, 10), 0);
});

test("stepHash is 1-based", () => {
  assert.equal(core.stepHash(2), "#buoc-3");
});

test("foldSteps accumulates show/hide/set up to the index", () => {
  const steps = [{ hide: ["a"] }, { show: ["a"], set: { a: { n: 1 } } }, {}];
  const s = core.foldSteps(steps, 2);
  assert.equal(s.visible.a, true);
  assert.equal(s.props.a.n, 1);
  const s0 = core.foldSteps(steps, 0);
  assert.equal(s0.visible.a, false);
  assert.equal(s0.props.a, undefined);
});

function fakeStorage(initial) {
  const m = new Map(initial ? Object.entries(initial) : []);
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    _m: m,
  };
}

test("progress store records seen steps once, done and last", () => {
  const st = fakeStorage();
  const p = core.createProgressStore(st);
  p.markSeen("k/a", 0);
  p.markSeen("k/a", 0);
  p.markSeen("k/a", 2);
  assert.deepEqual(p.lesson("k/a").seen, [0, 2]);
  assert.equal(p.lesson("k/a").done, false);
  p.markDone("k/a");
  assert.equal(p.lesson("k/a").done, true);
  p.setLast("k/a");
  assert.equal(p.read().last, "k/a");
  assert.ok(st._m.has("sim-progress-v1"));
});

test("progress store treats corrupt JSON as empty", () => {
  const p = core.createProgressStore(fakeStorage({ "sim-progress-v1": "{bad json" }));
  assert.deepEqual(p.read(), { last: null, lessons: {} });
  assert.deepEqual(p.lesson("x/y"), { seen: [], done: false });
});

test("progress store survives a throwing storage", () => {
  const st = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("quota");
    },
  };
  const p = core.createProgressStore(st);
  assert.doesNotThrow(() => p.markSeen("k/a", 1));
  assert.doesNotThrow(() => p.markDone("k/a"));
  assert.deepEqual(p.read(), { last: null, lessons: {} });
});

test("progress store works with no storage at all", () => {
  const p = core.createProgressStore(null);
  assert.doesNotThrow(() => p.markSeen("k/a", 1));
  assert.deepEqual(p.lesson("k/a"), { seen: [], done: false });
});

test("controlValue keeps a valid current value", () => {
  const choice = { type: "choice", key: "q", options: [{ value: "q1", label: "A" }, { value: "q2", label: "B" }] };
  assert.equal(core.controlValue(choice, "q2"), "q2");
  assert.equal(core.controlValue({ type: "range", key: "n", min: 1, max: 20 }, 7), 7);
  assert.equal(core.controlValue({ type: "toggle", key: "g" }, true), true);
});

test("controlValue resets a value left by another step's control with the same key", () => {
  const choice = { type: "choice", key: "q", options: [{ value: "q1", label: "A" }, { value: "q2", label: "B" }] };
  assert.equal(core.controlValue(choice, "detail"), "q1");
  assert.equal(core.controlValue(Object.assign({ value: "q2" }, choice), "detail"), "q2");
  assert.equal(core.controlValue({ type: "range", key: "n", min: 1, max: 20, value: 8 }, 99), 8);
  assert.equal(core.controlValue({ type: "range", key: "n", min: 1, max: 20 }, "detail"), 1);
  assert.equal(core.controlValue({ type: "toggle", key: "g" }, "detail"), false);
  assert.equal(core.controlValue({ type: "choice", key: "e", options: [0, 1, 2] }, undefined), 0);
});

test("continueTarget resumes the last lesson while it is unfinished", () => {
  const st = { last: "k/b", lessons: { "k/a": { seen: [1, 2], done: true }, "k/b": { seen: [1], done: false } } };
  assert.deepEqual(core.continueTarget(["k/a", "k/b", "k/c"], st), { index: 1, kind: "continue" });
});

test("continueTarget skips a finished last lesson for the first unfinished one", () => {
  const st = { last: "k/a", lessons: { "k/a": { seen: [1, 2], done: true } } };
  assert.deepEqual(core.continueTarget(["k/a", "k/b", "k/c"], st), { index: 1, kind: "start" });
  const st2 = { last: "k/c", lessons: { "k/a": { seen: [1], done: true }, "k/b": { seen: [3], done: false }, "k/c": { seen: [1], done: true } } };
  assert.deepEqual(core.continueTarget(["k/a", "k/b", "k/c"], st2), { index: 1, kind: "continue" });
});

test("continueTarget offers no button once every released lesson is done", () => {
  const st = { last: "k/b", lessons: { "k/a": { seen: [1], done: true }, "k/b": { seen: [1], done: true } } };
  assert.equal(core.continueTarget(["k/a", "k/b"], st), null);
});

test("continueTarget starts at the first lesson with no or malformed progress", () => {
  assert.deepEqual(core.continueTarget(["k/a", "k/b"], { last: null, lessons: {} }), { index: 0, kind: "start" });
  assert.deepEqual(core.continueTarget(["k/a", "k/b"], { last: "k/zz", lessons: { "k/a": { done: "x", seen: null } } }), { index: 0, kind: "start" });
  assert.equal(core.continueTarget([], { last: null, lessons: {} }), null);
});

test("appHeight fits the lesson below its title when the screen is tall enough", () => {
  // 1440×900: app starts 250px down; 900 − 250 − 16 = 634
  assert.equal(core.appHeight(900, 250, 48, { min: 360, max: 1080, margin: 16 }), 634);
  // 1366×657 laptop: 657 − 245 − 16 = 396 ≥ 360 → whole lesson visible without scrolling
  assert.equal(core.appHeight(657, 245, 48, { min: 360, max: 1080, margin: 16 }), 396);
  // a very tall screen is capped
  assert.equal(core.appHeight(2000, 250, 48, { min: 360, max: 1080, margin: 16 }), 1080);
});

test("appHeight fills the screen under the sticky header when the title leaves too little room", () => {
  // 1280×590: 590 − 245 − 16 = 329 < 360 → one screen under the 48px header: 590 − 48 − 16 = 526
  assert.equal(core.appHeight(590, 245, 48, { min: 360, max: 1080, margin: 16 }), 526);
});

test("appHeight ignores nonsense input and falls back to null", () => {
  assert.equal(core.appHeight(0, 250, 48, { min: 440, max: 1080, margin: 16 }), null);
  assert.equal(core.appHeight(NaN, 250, 48, { min: 440, max: 1080, margin: 16 }), null);
});

test("progressText names released lessons only while some are still unreleased", () => {
  assert.equal(core.progressText(3, 14, 16), "Đã hoàn thành 3/14 bài đã phát hành · 16 bài cả khóa");
  assert.equal(core.progressText(5, 16, 16), "Đã hoàn thành 5/16 bài");
  assert.equal(core.progressText(0, 16, 16), "Đã hoàn thành 0/16 bài");
});

test("the course map uses progressText for its progress line", () => {
  const src = require("node:fs").readFileSync(path.join(__dirname, "../../docs/javascripts/sim/engine.js"), "utf8");
  assert.match(src, /C\.progressText\(/);
  assert.doesNotMatch(src, /" bài đã phát hành · "/);
});
