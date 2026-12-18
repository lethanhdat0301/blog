// Hồi quy cho các điểm của bản rà soát cuối đợt 4 (Bài 12–14): thuật ngữ không đọc thành nghĩa khác,
// chữ mô tả khớp với hình, số của một biến thể đi kèm tên biến thể, và lý do nêu ra đúng với slide.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "../..");
const LESSONS = path.join(ROOT, "docs/javascripts/sim/lessons/cs329z");
const PAGES = path.join(ROOT, "docs/mo-phong/cs329z");
const read = (p) => fs.readFileSync(p, "utf8");

function loadScene(file) {
  const scenes = {};
  const ctx = { Sim: { register: (slug, def) => (scenes[slug] = def) }, Math, console };
  ctx.window = ctx;
  vm.runInNewContext(read(file), ctx, { filename: file });
  return Object.values(scenes)[0];
}

function runOnChange(step, state) {
  const props = {};
  let caption = "";
  const api = {
    setProps: (id, p) => (props[id] = Object.assign({}, props[id], p)),
    setVisible() {},
    highlight() {},
    caption: (c) => (caption = c),
    play() {},
  };
  step.onChange(state, api);
  return { props, caption };
}

function stepWithKey(scene, key) {
  const step = scene.steps.find((s) => (s.controls || []).some((c) => c.key === key));
  assert.ok(step, `có bước dùng khóa "${key}"`);
  return step;
}

test("Bài 13: tên chung của ba loại là “bộ chấm”, không phải “người chấm”", () => {
  const md = read(path.join(PAGES, "llm-as-judge.md"));
  const js = read(path.join(LESSONS, "llm-as-judge.js"));
  assert.doesNotMatch(md, /loại người chấm/i, "trang không gọi code, người, LM là “ba loại người chấm”");
  assert.doesNotMatch(js, /loại người chấm/i, "cảnh không gọi code, người, LM là “ba loại người chấm”");
  const scene = loadScene(path.join(LESSONS, "llm-as-judge.js"));
  const ctl = stepWithKey(scene, "nguoi").controls.find((c) => c.key === "nguoi");
  assert.notEqual(ctl.label, "Người chấm", "nhãn nút chọn không đọc thành “Người chấm: Code”");
});

test("Bài 14 bước 1: cảnh đánh dấu đủ sáu khối như trang và slide nói", () => {
  const scene = loadScene(path.join(LESSONS, "an-toan-guardrails.js"));
  const pulsed = new Set(scene.steps[0].timeline.filter((a) => a.pulse).map((a) => a.pulse));
  for (const id of ["aPl", "aMem", "aCore", "aTool", "aAct", "aEnv"]) {
    assert.ok(pulsed.has(id), `khối ${id} phải được đánh dấu`);
  }
});

test("Bài 14 bước 9: chữ không tả đường cong đi xuống khi cột đi lên rồi đứng", () => {
  const scene = loadScene(path.join(LESSONS, "an-toan-guardrails.js"));
  const step = stepWithKey(scene, "thuong");
  const { caption, props } = runOnChange(step, { thuong: "rieng" });
  const v = props.iBar.values;
  assert.ok(v[1] > v[0], "dữ liệu thưởng riêng đi lên ở vòng 2");
  assert.doesNotMatch(caption, /giảm[^.]*rồi chững/, "caption không nói “giảm rồi chững”");
});

test("Bài 14: “vòng” cho 10 lần chấm chéo, “lần chạy” cho tỉ lệ 90%", () => {
  const md = read(path.join(PAGES, "an-toan-guardrails.md"));
  const scene = loadScene(path.join(LESSONS, "an-toan-guardrails.js"));
  const iT = scene.entities.find((e) => e.id === "iT");
  assert.match(iT.props.title, /10 vòng/, "tiêu đề đồ thị gọi 10 lần chấm chéo là “vòng”");
  const step = stepWithKey(scene, "thuong");
  const note = runOnChange(step, { thuong: "chung" }).props.iN.lines.join(" ");
  assert.doesNotMatch(note, /lượt chạy/, "ghi chú không dùng “lượt” cho lần chạy");
  assert.doesNotMatch(md, /10 lượt|90% số lượt/, "trang không dùng “lượt” cho cả hai nghĩa");
});

test("Bài 14 bước 8: nhãn cột tống tiền ghi rõ phiên bản mô hình", () => {
  const scene = loadScene(path.join(LESSONS, "an-toan-guardrails.js"));
  const hBar = scene.entities.find((e) => e.id === "hBar");
  for (const label of hBar.props.labels) assert.match(label, /\d/, `nhãn “${label}” thiếu phiên bản`);
});

test("Bài 12: GLUE, SQuAD không bị kể là ra đời sau T5", () => {
  const line = read(path.join(PAGES, "thiet-ke-benchmark.md"))
    .split("\n")
    .find((l) => l.includes("T5 đưa mọi bài toán"));
  assert.ok(line, "có đoạn về T5");
  assert.doesNotMatch(line, /rồi các bộ gom/, "không nói các bộ gom ra đời sau T5");
});

test("Bài 12: mô hình gốc được 50,0% vì đấu với chính nó, không vì làm giám khảo", () => {
  const md = read(path.join(PAGES, "thiet-ke-benchmark.md"));
  assert.doesNotMatch(md, /Vì vậy mô hình gốc được đúng 50,0%/);
  assert.match(md, /đấu với chính nó nên được đúng 50,0%/);
});

test("Bài 12 bước SWE-bench: cả hai chế độ đều ghi chiều cao là mức đọc gần đúng, không nói “hết khó”", () => {
  const scene = loadScene(path.join(LESSONS, "thiet-ke-benchmark.js"));
  const step = stepWithKey(scene, "swe");
  for (const opt of step.controls.find((c) => c.key === "swe").options) {
    const { props, caption } = runOnChange(step, { swe: opt.value });
    assert.match(props.jN.lines.join(" "), /radar/, `chế độ "${opt.value}" phải ghi mức đọc từ radar`);
    assert.doesNotMatch(caption, /hết khó/, `chế độ "${opt.value}" không nói quá thành “hết khó”`);
  }
});

test("Bài 12: số 0,98 là tương quan, không viết là “khớp”", () => {
  const js = read(path.join(LESSONS, "thiet-ke-benchmark.js"));
  assert.doesNotMatch(js, /khớp Chatbot Arena/);
  assert.match(js, /tương quan với Chatbot Arena 0,98/);
});
