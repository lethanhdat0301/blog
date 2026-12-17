// Kiểm tra nội dung module Mô phỏng: danh mục khóa ↔ trang bài ↔ tệp cảnh ↔ nav ↔ quiz.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "../..");
const DOCS = path.join(ROOT, "docs");
const SIMJS = path.join(DOCS, "javascripts/sim");
const TAGS = ["Khái niệm", "Cách hoạt động", "Thử tay", "So sánh", "Lỗi thường gặp", "Tóm tắt"];

function loadInSim(file) {
  const got = { courses: {}, scenes: {} };
  const ctx = {
    Sim: {
      course: (id, m) => (got.courses[id] = m),
      register: (slug, def) => (got.scenes[slug] = def),
    },
    Math,
    console,
  };
  ctx.window = ctx;
  vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx, { filename: file });
  return got;
}

// Mọi id thực thể mà một cảnh nhắc tới: show/hide/highlight/set/camera, các action timeline
// (from/via/to dạng chuỗi, move, pulse, set, fade) và id chữ trong mã onChange (api.*, action viết tay).
function sceneRefs(scene) {
  const out = [];
  const add = (step, v) => {
    if (typeof v === "string") out.push({ step, id: v });
    else if (Array.isArray(v)) v.forEach((x) => typeof x === "string" && out.push({ step, id: x }));
  };
  const fromActions = (step, actions) =>
    (actions || []).forEach((a) => {
      if (!a || typeof a !== "object") return;
      ["from", "move", "pulse", "set", "fade"].forEach((k) => add(step, typeof a[k] === "string" ? a[k] : null));
      if (typeof a.to === "string") add(step, a.to);
      (a.via || []).forEach((v) => add(step, typeof v === "string" ? v : null));
    });
  (scene.steps || []).forEach((s, i) => {
    const step = i + 1;
    [].concat(s.show || [], s.hide || [], s.highlight || [], Object.keys(s.set || {}), (s.camera && s.camera.focus) || []).forEach((id) => add(step, id));
    fromActions(step, s.timeline);
    if (typeof s.onChange === "function") {
      const src = String(s.onChange);
      for (const m of src.matchAll(/api\.(?:setProps|setVisible)\(\s*"([^"]+)"/g)) add(step, m[1]);
      for (const m of src.matchAll(/api\.highlight\(\s*\[([^\]]*)\]/g)) for (const q of m[1].matchAll(/"([^"]+)"/g)) add(step, q[1]);
      for (const m of src.matchAll(/api\.highlight\(\s*"([^"]+)"/g)) add(step, m[1]);
      for (const m of src.matchAll(/\b(?:from|move|pulse|set|fade|to)\s*:\s*"([^"]+)"/g)) add(step, m[1]);
    }
  });
  return out;
}

// Mọi trạng thái điều khiển của một bước: tích Descartes của các lựa chọn, hai trạng thái toggle, range đi từ min tới max.
function controlStates(controls) {
  const optVal = (o) => (o && typeof o === "object" ? o.value : o);
  return (controls || []).reduce(
    (list, c) => {
      let vals;
      if (c.type === "toggle") vals = [false, true];
      else if (c.type === "range") {
        const lo = c.min || 0,
          hi = c.max === undefined ? 1 : c.max,
          st = typeof c.step === "number" && c.step > 0 ? c.step : (hi - lo) / 4;
        vals = [];
        for (let v = lo; v <= hi + 1e-9; v += st) vals.push(Math.round(v * 1e6) / 1e6);
      } else vals = (c.options || []).map(optVal);
      return list.flatMap((s) => vals.map((v) => Object.assign({}, s, { [c.key]: v })));
    },
    [{}]
  );
}

// Chạy onChange của từng bước với mọi trạng thái điều khiển, qua một api ghi lại lời gọi.
// Bắt được cả id tính lúc chạy (ternary, bảng dữ liệu) mà sceneRefs đọc mã không thấy.
function onChangeProblems(scene) {
  const ids = new Set((scene.entities || []).map((e) => e.id));
  const out = [];
  (scene.steps || []).forEach((st, i) => {
    if (typeof st.onChange !== "function") return;
    controlStates(st.controls).forEach((state) => {
      const where = "step " + (i + 1) + " " + JSON.stringify(state) + ": ";
      const bad = (msg) => out.push(where + msg);
      const known = (what, id) => (typeof id === "string" && ids.has(id)) || bad(what + " unknown id " + (typeof id === "string" ? id : JSON.stringify(id)));
      const api = {
        setProps: (id) => known("setProps", id),
        setVisible: (id, v) => {
          known("setVisible", id);
          if (typeof v !== "boolean") bad("setVisible " + id + " non-boolean " + v);
        },
        highlight: (list) => (Array.isArray(list) ? list.forEach((id) => known("highlight", id)) : bad("highlight not an array")),
        play: (actions) =>
          (actions || []).forEach((a) => {
            ["from", "move", "pulse", "set", "fade"].forEach((k) => typeof a[k] === "string" && known("play", a[k]));
            if (typeof a.to === "string") known("play", a.to);
            (a.via || []).forEach((v) => typeof v === "string" && known("play", v));
          }),
        caption: (t) => t == null || typeof t === "string" || bad("caption non-string"),
        state,
      };
      try {
        st.onChange(Object.assign({}, state), api);
      } catch (e) {
        bad("throws " + e.message);
      }
    });
  });
  return out;
}

test("sceneRefs finds entity ids in steps, timelines and onChange code", () => {
  const scene = {
    steps: [
      { show: ["a"], hide: ["b"], highlight: ["c"], set: { d: {} }, camera: { focus: ["e"] } },
      { timeline: [{ at: 0, from: "f", via: ["g", [1, 2, 0]], to: "h" }, { pulse: "i" }, { set: "j" }, { move: "k", to: [0, 0, 0] }, { fade: "l", to: 0.5 }] },
      {
        onChange: function (s, api) {
          api.setProps("m", {});
          api.setVisible("n", true);
          api.highlight(["o", "p"]);
          api.play([{ at: 0, from: "q", to: "r" }]);
        },
      },
    ],
  };
  const ids = sceneRefs(scene).map((r) => r.step + ":" + r.id);
  assert.deepEqual(ids, ["1:a", "1:b", "1:c", "1:d", "1:e", "2:f", "2:h", "2:g", "2:i", "2:j", "2:k", "2:l", "3:m", "3:n", "3:o", "3:p", "3:q", "3:r"]);
});

test("onChangeProblems runs onChange over every control combination and reports bad calls", () => {
  const scene = {
    entities: [{ id: "a" }, { id: "b" }],
    steps: [
      { show: ["a"] },
      {
        controls: [
          { type: "choice", key: "k", options: [{ value: "a", label: "A" }, "c"] },
          { type: "toggle", key: "t" },
          { type: "range", key: "r", min: 0, max: 2, step: 1 },
        ],
        onChange: function (s, api) {
          api.setProps(s.k, {});
          api.setVisible("b", s.t ? 1 : false);
          api.highlight(s.r === 2 ? "a" : ["a"]);
          api.play([{ at: 0, from: "a", to: s.k === "c" && s.r === 1 ? "zz" : "b" }]);
          if (s.k === "a" && s.t && s.r === 0) throw new Error("boom");
        },
      },
    ],
  };
  const got = onChangeProblems(scene);
  const has = (re) => assert.ok(got.some((p) => re.test(p)), "expected a problem matching " + re + " in:\n" + got.join("\n"));
  has(/^step 2 .*"k":"c".*: setProps unknown id c$/);
  has(/^step 2 .*"t":true.*: setVisible b non-boolean 1$/);
  has(/^step 2 .*"r":2.*: highlight not an array$/);
  has(/^step 2 .*"k":"c".*"r":1.*: play unknown id zz$/);
  has(/^step 2 .*"k":"a","t":true,"r":0.*: throws boom$/);
  assert.ok(!got.some((p) => /setProps unknown id a/.test(p)), "valid ids are not reported");
  assert.equal(got.filter((p) => /^step 1 /.test(p)).length, 0, "steps without onChange are skipped");
});

const manifest = loadInSim(path.join(SIMJS, "courses/cs329z.js")).courses.cs329z;
const mkdocs = fs.readFileSync(path.join(ROOT, "mkdocs.yml"), "utf8");
const lessons = manifest ? manifest.chapters.flatMap((c) => c.lessons) : [];

function steps(md) {
  return [...md.matchAll(/<section class="sim-step"([^>]*)>/g)].map((m) => {
    const tag = /data-tag="([^"]*)"/.exec(m[1]);
    const goal = /data-goal="(\d+)"/.exec(m[1]);
    return { tag: tag ? tag[1] : null, goal: goal ? parseInt(goal[1], 10) : null };
  });
}

test("CS329Z manifest has 9 chapters and 16 lessons with unique slugs", () => {
  assert.ok(manifest, "courses/cs329z.js must call Sim.course('cs329z', …)");
  assert.equal(manifest.chapters.length, 9);
  assert.equal(lessons.length, 16);
  const slugs = lessons.map((l) => l.slug);
  assert.equal(new Set(slugs).size, 16);
  slugs.forEach((s) => assert.match(s, /^cs329z\/[a-z0-9-]+$/));
});

test("every lesson links its lecture video and slides", () => {
  lessons.forEach((l) => {
    assert.match(l.video || "", /^[A-Za-z0-9_-]{11}$/, l.slug + " video id");
    assert.match(l.slides || "", /^https:\/\/web\.stanford\.edu\/class\/cs329z\/slides\/lecture\d\d\.pdf$/, l.slug + " slides");
  });
});

test("only ready lessons are in the mkdocs nav", () => {
  lessons.forEach((l) => {
    const inNav = mkdocs.includes("mo-phong/" + l.slug + ".md");
    assert.equal(inNav, !!l.ready, l.slug + (l.ready ? " missing from nav" : " must not be in nav yet"));
  });
  assert.ok(mkdocs.includes("mo-phong/index.md"));
  assert.ok(mkdocs.includes("mo-phong/cs329z/index.md"));
});

test("module and course map pages exist", () => {
  assert.ok(fs.existsSync(path.join(DOCS, "mo-phong/index.md")));
  const map = fs.readFileSync(path.join(DOCS, "mo-phong/cs329z/index.md"), "utf8");
  assert.ok(map.includes('class="sim-course-map" data-course="cs329z"'));
});

for (const l of lessons.filter((x) => x.ready)) {
  test(l.slug + ": page, scene and manifest agree", () => {
    const mdFile = path.join(DOCS, "mo-phong", l.slug + ".md");
    assert.ok(fs.existsSync(mdFile), "missing " + mdFile);
    const md = fs.readFileSync(mdFile, "utf8");
    assert.ok(md.includes('data-sim="' + l.slug + '"'), "data-sim attribute");
    const st = steps(md);
    st.forEach((s, i) => assert.ok(TAGS.includes(s.tag), "step " + (i + 1) + " tag " + s.tag));
    const sceneFile = path.join(SIMJS, "lessons", l.slug + ".js");
    assert.ok(fs.existsSync(sceneFile), "missing " + sceneFile);
    const scene = loadInSim(sceneFile).scenes[l.slug];
    assert.ok(scene, "scene must register " + l.slug);
    assert.equal(scene.steps.length, st.length, "scene steps vs page steps");
    assert.equal(l.steps, st.length, "manifest steps vs page steps");
    const ids = new Set(scene.entities.map((e) => e.id));
    assert.equal(ids.size, scene.entities.length, "entity ids unique");
    sceneRefs(scene).forEach((r) => assert.ok(ids.has(r.id), "step " + r.step + " references unknown entity " + r.id));
    assert.deepEqual(onChangeProblems(scene), [], "onChange calls over every control state");
  });

  if (!l.placeholder) {
    test(l.slug + ": meets the lesson quality bar", () => {
      const md = fs.readFileSync(path.join(DOCS, "mo-phong", l.slug + ".md"), "utf8");
      const st = steps(md);
      assert.ok(st.length >= 8 && st.length <= 12, "8–12 steps, got " + st.length);
      const scene = loadInSim(path.join(SIMJS, "lessons", l.slug + ".js")).scenes[l.slug];
      const tryIt = st.filter((s, i) => s.tag === "Thử tay" && scene.steps[i].controls && scene.steps[i].controls.length);
      assert.ok(tryIt.length >= 2, "at least 2 'Thử tay' steps with controls, got " + tryIt.length);
      assert.equal((md.match(/class="mcq-quiz"/g) || []).length, 1, "exactly one quiz");
      const items = md.split('<div class="mcq-item"').slice(1);
      assert.ok(items.length >= 6 && items.length <= 8, "6–8 quiz items, got " + items.length);
      items.forEach((it, i) => {
        const body = it.split("</div>")[0];
        const correct = parseInt(/data-correct="(\d+)"/.exec(it)[1], 10);
        const opts = (body.match(/class="mcq-opt"/g) || []).length;
        assert.ok(opts >= 3 && correct < opts, "quiz item " + (i + 1) + ": data-correct " + correct + " of " + opts);
      });
      // Bảng "Bạn sẽ học" đánh dấu mục tiêu theo data-goal của bước hiện tại: giá trị giảm thì mục đã tích bị bỏ tích
      st.forEach((s, i) => {
        if (i > 0 && s.goal !== null && st[i - 1].goal !== null) {
          assert.ok(s.goal >= st[i - 1].goal, "step " + (i + 1) + " data-goal " + s.goal + " goes back from " + st[i - 1].goal);
        }
      });
      assert.ok(md.includes("## Tài liệu gốc") && md.includes("## Tự kiểm tra"), "Tài liệu gốc + Tự kiểm tra sections");
      assert.ok(md.includes("i.ytimg.com/vi/" + l.video + "/"), "lecture video card");
      assert.ok(md.includes(l.slides), "slide link");
    });
  }
}
