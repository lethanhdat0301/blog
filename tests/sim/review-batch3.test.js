// Hồi quy cho các điểm của bản rà soát cuối đợt 3 (Bài 9–11): số liệu khớp đúng nguồn,
// không gán số của nghiên cứu này cho nghiên cứu khác, và ghi chú không nháy chữ giả.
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
  let actions = [];
  const api = {
    setProps: (id, p) => (props[id] = Object.assign({}, props[id], p)),
    setVisible() {},
    highlight() {},
    caption() {},
    play: (a) => (actions = a),
  };
  step.onChange(state, api);
  return { props, actions };
}

test("Bài 10 bước 2: ghi chú đầu vòng lặp trùng khung của mục 1, không nháy chữ giả", () => {
  const scene = loadScene(path.join(LESSONS, "du-lieu-cho-agent.js"));
  const step = scene.steps[1];
  for (const opt of step.controls[0].options) {
    const { props, actions } = runOnChange(step, { [step.controls[0].key]: opt.value });
    const sets = actions.filter((a) => a.set === "bN").sort((a, b) => a.at - b.at);
    assert.ok(sets.length > 0, "timeline phải đặt nội dung bN");
    assert.deepEqual(
      { title: props.bN.title, lines: props.bN.lines },
      { title: sets[0].props.title, lines: sets[0].props.lines },
      `lựa chọn "${opt.value}": nội dung gốc của bN khác khung đầu tiên`
    );
  }
});

test("Bài 9: số 81,0 của Lu et al. là của LocalE, không gắn với mô tả GlobalE", () => {
  const line = read(path.join(PAGES, "toi-uu.md"))
    .split("\n")
    .find((l) => l.includes("Lu và cộng sự"));
  assert.ok(line, "có đoạn về Lu và cộng sự");
  assert.match(line, /80,2/, "GlobalE (nhãn dự đoán đa dạng) đạt 80,2");
  if (line.includes("81,0")) assert.match(line, /LocalE[^.]*81,0|81,0[^.]*LocalE/, "81,0 phải ghi là của LocalE");
});

test("Bài 9: không gán cho slide điều chỉ có trong cảnh, và mô tả đúng Meta-Harness", () => {
  const js = read(path.join(LESSONS, "toi-uu.js"));
  const md = read(path.join(PAGES, "toi-uu.md"));
  assert.doesNotMatch(js, /Ví dụ trên slide: I1 và D2/);
  assert.doesNotMatch(js, /agent sửa chính code hay harness của mình/);
  assert.doesNotMatch(md, /đó không phải cải tiến thật/);
  const intro = md.split("\n").find((l) => l.includes("PaLM 2-L-IT"));
  assert.match(intro, /LLM tối ưu/, "câu mở đầu phải nói PaLM 2-L-IT là LLM tối ưu, điểm do PaLM 2-L chấm");
});

test("Bài 10: chữ rút gọn không đọc thành nghĩa khác, không thêm ý ngoài slide", () => {
  const js = read(path.join(LESSONS, "du-lieu-cho-agent.js"));
  const md = read(path.join(PAGES, "du-lieu-cho-agent.md"));
  assert.doesNotMatch(js, /> 10% tiền"/);
  assert.doesNotMatch(js, /labels: \["Tiền",/);
  assert.doesNotMatch(js + md, /mờ và đắt/);
});

test("Bài 11: số liệu OpenHands SDK không nằm trong ghi chú WebRL, chữ khớp slide", () => {
  const scene = loadScene(path.join(LESSONS, "chon-loc-du-lieu.js"));
  const js = read(path.join(LESSONS, "chon-loc-du-lieu.js"));
  const md = read(path.join(PAGES, "chon-loc-du-lieu.md"));
  // Ghi chú bước 5 không được nhập số 44,7 → 51,4 vào tiêu đề WebRL.
  const eN = scene.entities.find((e) => e.id === "eN");
  const text = [eN.props.title].concat(eN.props.lines).join(" | ");
  if (/WebRL/.test(eN.props.title)) assert.doesNotMatch(text, /44,7/);
  else assert.match(text, /OpenHands/);
  // Bài báo liệt kê 7 kiểu đi tắt, nhưng ghi chú không nói bộ giám sát bắt đủ cả 7.
  assert.doesNotMatch(js, /(giám sát bắt|tìm) 7 kiểu đi tắt/);
  assert.doesNotMatch(md, /không cải thiện được cả hai thước đo/);
  assert.match(md, /\(NAT, NAACL 2025\)/);
});
