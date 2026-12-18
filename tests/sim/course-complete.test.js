// Kiểm tra khi CS329Z đã phát hành đủ: bản đồ không-JS liệt kê mọi bài, không trang nào còn hứa "sắp có".
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "../..");
const PAGES = path.join(ROOT, "docs/mo-phong/cs329z");
const SIMJS = path.join(ROOT, "docs/javascripts/sim");

function loadManifest() {
  let got = null;
  const ctx = { Sim: { course: (id, m) => (got = m) }, Math, console };
  ctx.window = ctx;
  const file = path.join(SIMJS, "courses/cs329z.js");
  vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx, { filename: file });
  return got;
}

const lessons = loadManifest().chapters.flatMap((c) => c.lessons);
const allReady = lessons.every((l) => l.ready);
const index = fs.readFileSync(path.join(PAGES, "index.md"), "utf8");

test("course map no-JS list links every lesson in the manifest", () => {
  const m = index.match(/<div class="sim-course-map"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(m, "index.md must keep the sim-course-map block");
  const list = m[1];
  lessons.forEach((l, i) => {
    if (!l.ready) return;
    const file = l.slug.split("/")[1] + ".md";
    assert.ok(list.includes("](" + file + ")"), "no-JS list is missing a link to " + file);
    assert.ok(list.includes("Bài " + (i + 1) + " · "), "no-JS list is missing the label Bài " + (i + 1));
  });
  if (allReady) assert.doesNotMatch(list, /đang biên soạn/, "no-JS list still says lessons are being written");
});

test("no page or scene promises a lesson that is already ready", { skip: !allReady && "some lessons are not ready" }, () => {
  const hits = [];
  const scan = (dir, ext) =>
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(ext))
      .forEach((f) => {
        fs.readFileSync(path.join(dir, f), "utf8")
          .split(/\r?\n/)
          .forEach((line, n) => {
            if (/sắp có|đang biên soạn|đợt sau/i.test(line)) hits.push(f + ":" + (n + 1) + ": " + line.trim());
          });
      });
  scan(PAGES, ".md");
  scan(path.join(SIMJS, "lessons/cs329z"), ".js");
  assert.deepEqual(hits, []);
});

test("course map hero no longer says the course ships in batches", { skip: !allReady && "some lessons are not ready" }, () => {
  const pills = (index.match(/<div class="hero-pills">([\s\S]*?)<\/div>/) || [])[1] || "";
  assert.doesNotMatch(pills, /Phát hành theo đợt/);
  assert.match(pills, /Trọn khóa/);
});
