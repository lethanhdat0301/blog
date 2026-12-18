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
    const line = "[Bài " + (i + 1) + " · " + l.title + "](" + file + ")";
    assert.ok(list.includes(line), "no-JS list is missing the line " + line);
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

test("every ready lesson's “Tiếp theo” links the next lesson; the last one links back to the map", () => {
  const fileOf = (l) => l.slug.split("/")[1] + ".md";
  lessons.forEach((l, i) => {
    if (!l.ready) return;
    const md = fs.readFileSync(path.join(PAGES, fileOf(l)), "utf8");
    const next = lessons[i + 1];
    if (next && next.ready) {
      const want = "[Bài " + (i + 2) + " · " + next.title + "](" + fileOf(next) + ")";
      const line = md.split(/\r?\n/).find((x) => x.startsWith("**Tiếp theo:**"));
      assert.ok(line, fileOf(l) + " has no “Tiếp theo” line");
      assert.ok(line.includes(want), fileOf(l) + " “Tiếp theo” should link " + want);
    } else if (!next) {
      const line = md.split(/\r?\n/).find((x) => x.startsWith("**Hết khóa:**"));
      assert.ok(line, "the last lesson needs a “Hết khóa” line");
      assert.ok(line.includes("](index.md)"), "the last lesson should link back to the course map");
    }
  });
});
