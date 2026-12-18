// Hồi quy cho các điểm của bản rà soát cuối đợt 5 (Bài 15–16): chữ không vượt quá slide, số của một
// biến thể đi kèm tên biến thể, ví dụ tự đặt được ghi rõ, và mỗi khái niệm chỉ một từ tiếng Việt.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "../..");
const LESSONS = path.join(ROOT, "docs/javascripts/sim/lessons/cs329z");
const PAGES = path.join(ROOT, "docs/mo-phong/cs329z");
const read = (p) => fs.readFileSync(p, "utf8");

const md15 = read(path.join(PAGES, "coding-agent.md"));
const js15 = read(path.join(LESSONS, "coding-agent.js"));
const md16 = read(path.join(PAGES, "agent-chu-dong.md"));
const js16 = read(path.join(LESSONS, "agent-chu-dong.js"));

function loadScene(file) {
  const scenes = {};
  const ctx = { Sim: { register: (slug, def) => (scenes[slug] = def) }, Math, console };
  ctx.window = ctx;
  vm.runInNewContext(read(file), ctx, { filename: file });
  return Object.values(scenes)[0];
}
const scene15 = loadScene(path.join(LESSONS, "coding-agent.js"));
const scene16 = loadScene(path.join(LESSONS, "agent-chu-dong.js"));

function runOnChange(scene, key, value) {
  const step = scene.steps.find((s) => (s.controls || []).some((c) => c.key === key));
  assert.ok(step, `có bước dùng khóa "${key}"`);
  const props = {};
  let caption = "";
  const api = {
    setProps: (id, p) => (props[id] = Object.assign({}, props[id], p)),
    setVisible() {},
    highlight() {},
    caption: (c) => (caption = c),
    play() {},
  };
  step.onChange({ [key]: value }, api);
  return { props, caption };
}
const entity = (scene, id) => scene.entities.find((e) => e.id === id);

// ---- Sự kiện ----

test("Bài 16 bước 8: NAP đoán một chuỗi sự kiện sắp tới, không phải một trong mấy lựa chọn", () => {
  assert.doesNotMatch(md16, /có thể là bấm lại lần nữa, tắt hẳn, hoặc mở điện thoại/);
  assert.match(md16, /bấm lại lần nữa, rồi tắt hẳn, rồi mở điện thoại/);
});

test("Bài 16 bước 9: recall nói về những lúc cần giúp, không phải tần suất lên tiếng", () => {
  for (const v of ["claude", "gpt4o", "llama", "pro"]) {
    const line = runOnChange(scene16, "mh", v).props.iN.lines[0];
    assert.doesNotMatch(line, /lúc nào cũng lên tiếng/, v);
    assert.match(line, /cần giúp/, v);
  }
});

test("Bài 15 bước 8: số các dạng lỗi đi kèm SWE-agent dùng GPT-4 Turbo", () => {
  const line = md15.split(/\r?\n/).find((l) => l.includes("39,9%"));
  assert.ok(line, "trang có số 39,9%");
  assert.match(line, /SWE-agent/);
  assert.match(line, /GPT-4 Turbo/);
});

test("Bài 15 bước 11: test ẩn chỉ gán cho SWE-sweep", () => {
  assert.match(md15, /test ẩn \(SWE-sweep\)/);
  const { props } = runOnChange(scene15, "bm", "timloi");
  const lines = props.kN.lines.join(" ");
  assert.doesNotMatch(lines, /rồi chấm bằng test ẩn/);
  assert.match(lines, /SWE-sweep chấm bằng test ẩn/);
});

test("Bài 15 bước 7: cột hậu quả không vượt quá slide", () => {
  assert.doesNotMatch(md15, /Sửa sai rồi không gỡ lại được/);
  assert.doesNotMatch(md15, /bỏ sót chỗ cần sửa/);
});

test("Bài 15 bước 10: công ty ra đời tập trung dựng scaffold, không phải “chỉ để”", () => {
  assert.doesNotMatch(md15, /chỉ để dựng scaffold/);
});

test("Bài 15 bước 8: “cả file” không kèm lý do nhân quả slide không nói", () => {
  const { props, caption } = runOnChange(scene15, "aci", "cafile");
  assert.doesNotMatch(caption, /ngợp/);
  assert.doesNotMatch(props.hN.lines.join(" "), /ngợp/);
});

test("Bài 15: OpenHands mang cùng một năm trên cả trang", () => {
  assert.doesNotMatch(md15, /OpenHands \(Wang và cộng sự, 2024\)/);
});

test("Bài 16: ba thành phần tô nổi không được gán cho slide là “phần thêm vào”", () => {
  assert.doesNotMatch(md16, /được tô nổi là phần tính chủ động thêm vào/);
  assert.doesNotMatch(md16, /\| Thành phần mới \|/);
  assert.doesNotMatch(js16, /Thành phần mới thứ/);
});

// ---- Ví dụ tự đặt ----

test("Bài 16 bước 7: ngưỡng suy ra được ghi là tự suy ra ngay trong cảnh", () => {
  assert.match(entity(scene16, "gTi").props.title, /suy ra/);
});

test("Bài 16 bước 10: hai tình huống tự đặt ghi “Ví dụ minh họa” trong cảnh", () => {
  for (const v of ["nhan", "on"]) {
    assert.match(runOnChange(scene16, "tinh", v).props.jN.lines.join(" "), /Ví dụ minh họa/, v);
  }
});

// ---- Từ ngữ ----

test("Bài 16: mixed-initiative không dịch là “sáng kiến”", () => {
  assert.doesNotMatch(md16, /sáng kiến/i);
  assert.doesNotMatch(js16, /sáng kiến/i);
  assert.match(md16, /mixed-initiative/);
});

test("Bài 15 bước 11: nhãn nộp bài không đọc thành “bản vá có lỗi”", () => {
  assert.doesNotMatch(js15, /Bản vá nhiều lỗi/);
});

test("Bài 15: “lượt” chỉ dùng cho lượt tương tác, không cho một lần chạy", () => {
  assert.doesNotMatch(md15, /lượt chạy thật|các lượt chưa giải/);
});

test("Bài 16: “lịch” chỉ mang nghĩa cuốn lịch, việc định giờ gọi là “hẹn giờ”", () => {
  for (const [name, src] of [["md", md16], ["js", js16]]) {
    assert.doesNotMatch(src, /theo lịch|lịch hẹn|Tin nhắn, lịch"/, name);
  }
});

test("Bài 16: “lên tiếng” là từ duy nhất cho việc agent mở lời", () => {
  assert.doesNotMatch(md16, /chen vào/);
  assert.doesNotMatch(js16, /chen vào/);
});

test("Bài 16 bước 11: người dùng tự bật chủ đề nhạy cảm, chủ đề không tự bật", () => {
  assert.doesNotMatch(js16, /chủ đề nhạy cảm phải tự bật/);
});

test("Nhãn ngắn không mang nghĩa thứ hai", () => {
  assert.notEqual(entity(scene15, "b5").props.label, "Ngôn ngữ", "Bài 15: ngôn ngữ lập trình hay tự nhiên?");
  assert.notEqual(entity(scene15, "s4").props.label, "Giao diện", "Bài 15: dễ đọc thành giao diện đồ họa");
  assert.notEqual(entity(scene16, "b1").props.label, "Mô hình", "Bài 16: dễ đọc thành mô hình máy học");
});

// ---- Điểm nhỏ còn lại sau khi merge ----

test("Bài 16 bước 10: “F1 proxy” không dịch thành “F1 ước lượng”", () => {
  assert.doesNotMatch(md16, /F1 ước lượng/);
  assert.match(md16, /F1 proxy/);
});

test("Bài 16 bước 1: agent chủ động không “tự khởi động” (đọc thành bật máy)", () => {
  assert.doesNotMatch(js16, /tự khởi động/);
  assert.doesNotMatch(md16, /tự khởi động/);
});

test("Bài 15 bước 2: viết code là viết ra cách làm, “nói” dành cho ngôn ngữ tự nhiên", () => {
  assert.doesNotMatch(md15, /nói \*cách làm\*/);
});

test("Bài 15 bước 6: SWE-bench chỉ nêu điều hình trên slide cho thấy, không thêm “phải”", () => {
  assert.doesNotMatch(md15, /phải vẫn qua/);
  assert.doesNotMatch(js15, /phải vẫn qua/);
  assert.doesNotMatch(md15, /test đang hỏng phải chuyển/);
  assert.doesNotMatch(js15, /hỏng phải chuyển/);
});
