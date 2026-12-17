// Engine Mô phỏng: dựng bài học tương tác 3 vùng (sân khấu isometric, thẻ bước, thanh bước)
// từ các <section class="sim-step"> viết bằng Markdown + một tệp cảnh lessons/<khoa>/<bai>.js.
// Khởi tạo lại sau mỗi lần chuyển trang tức thì (window.document$ của Material).
(function () {
  "use strict";
  var C = window.SimCore;
  var SH = window.SimShapes;
  if (!C || !SH) return;

  var BASE = (function () {
    var s = document.currentScript && document.currentScript.src;
    if (!s) {
      var all = document.querySelectorAll('script[src*="sim/engine"]');
      s = all.length ? all[all.length - 1].src : "";
    }
    return s.replace(/engine\.js(\?.*)?$/, "");
  })();

  var DEFAULT_DUR = { move: 800, emit: 1300, pulse: 900, set: 0, fade: 400 };
  var LOOP_GAP = 600;
  var registry = {};
  var courses = {};
  var scriptCache = {};
  var active = null;
  var reduceMQ = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function safeStorage() {
    try {
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }
  var progress = C.createProgressStore(safeStorage());

  function reduced() {
    return !!(reduceMQ && reduceMQ.matches);
  }

  function toArr(list) {
    return Array.prototype.slice.call(list || []);
  }

  function h(tag, cls, attrs, children) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c !== null && c !== undefined) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }

  function loadScript(url) {
    if (scriptCache[url]) return scriptCache[url];
    scriptCache[url] = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = url;
      s.async = true;
      s.onload = function () {
        resolve();
      };
      s.onerror = function () {
        delete scriptCache[url];
        reject(new Error("Không tải được " + url));
      };
      document.head.appendChild(s);
    });
    return scriptCache[url];
  }

  function getScene(slug) {
    if (registry[slug]) return Promise.resolve(registry[slug]);
    return loadScript(BASE + "lessons/" + slug + ".js").then(function () {
      if (!registry[slug]) throw new Error("Tệp cảnh không đăng ký " + slug);
      return registry[slug];
    });
  }

  function getCourse(id) {
    if (courses[id]) return Promise.resolve(courses[id]);
    return loadScript(BASE + "courses/" + id + ".js")
      .then(function () {
        return courses[id] || null;
      })
      .catch(function () {
        return null;
      });
  }

  function flatLessons(course) {
    var out = [];
    (course.chapters || []).forEach(function (ch, ci) {
      (ch.lessons || []).forEach(function (l) {
        out.push({ lesson: l, chapter: ch, chapterIndex: ci, number: out.length + 1 });
      });
    });
    return out;
  }

  function baiOf(slug) {
    var parts = String(slug).split("/");
    return parts[parts.length - 1];
  }

  function lerp3(a, b, t) {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (a[2] || 0) + ((b[2] || 0) - (a[2] || 0)) * t];
  }

  function sameJSON(a, b) {
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch (e) {
      return false;
    }
  }

  function without(obj, key) {
    var o = {};
    Object.keys(obj || {}).forEach(function (k) {
      if (k !== key) o[k] = obj[k];
    });
    return o;
  }

  // ============================================================
  // Bài học
  // ============================================================
  function mountLesson(root) {
    var slug = root.getAttribute("data-sim") || "";
    var sections = toArr(root.querySelectorAll("section.sim-step"));
    var n = sections.length;
    if (!n) return null;
    var courseId = slug.split("/")[0];
    var goalsSrc = root.querySelector(".sim-goals");
    var goalItems = goalsSrc ? toArr(goalsSrc.querySelectorAll("li")) : [];

    var inst = {
      root: root,
      slug: slug,
      dead: false,
      index: -1,
      rafId: 0,
      scene: null,
      ents: {},
    };

    // ---------- Dựng DOM ----------
    var svg = SH.el("svg", { class: "sim-svg", role: "img", "aria-label": "" });
    var defs = SH.el("defs");
    defs.innerHTML =
      '<filter id="sim-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>' +
      '<pattern id="sim-grid-pat" patternUnits="userSpaceOnUse" width="' + (2 * Math.cos(Math.PI / 6) * C.S).toFixed(2) + '" height="' + C.S + '">' +
      '<path d="M0 0L' + (2 * Math.cos(Math.PI / 6) * C.S).toFixed(2) + " " + C.S + "M" + (2 * Math.cos(Math.PI / 6) * C.S).toFixed(2) + " 0L0 " + C.S + '" class="sim-grid-line"/></pattern>' +
      '<radialGradient id="sim-grid-fade"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.6" stop-color="#fff" stop-opacity="0.85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<mask id="sim-grid-mask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#sim-grid-fade)"/></mask>';
    svg.appendChild(defs);
    var gridRect = SH.el("rect", { class: "sim-grid", x: -2000, y: -2000, width: 4000, height: 4000, fill: "url(#sim-grid-pat)", mask: "url(#sim-grid-mask)" });
    svg.appendChild(gridRect);
    var layers = {};
    ["floor", "rings", "scene", "labels", "fx"].forEach(function (k) {
      layers[k] = SH.el("g", { class: "sim-layer sim-layer-" + k });
      svg.appendChild(layers[k]);
    });

    var pauseBtn = h("button", "sim-pause", { type: "button", "aria-pressed": "false", title: "Tạm dừng / chạy tiếp (Space)" }, ["⏸"]);
    var pausedLabel = h("span", "sim-paused", { role: "status" }, ["Đang tạm dừng ", h("kbd", null, null, ["Space"])]);
    var hud = h("div", "sim-hud", null, [pauseBtn, pausedLabel]);
    var caption = h("div", "sim-caption", { "aria-live": "polite", hidden: "" });
    var errorBox = h("div", "sim-error", { hidden: "" }, ["Không tải được mô phỏng — nội dung bài vẫn đọc được ở thẻ bên phải."]);
    var loading = h("div", "sim-loading", null, ["Đang tải mô phỏng…"]);
    var tip = h("div", "sim-tip", { hidden: "", role: "tooltip" });
    var svgWrap = h("div", "sim-svgwrap", null, [svg, hud, caption, errorBox, loading, tip]);
    var ctrlBox = h("div", "sim-controls", { hidden: "", role: "group", "aria-label": "Điều khiển mô phỏng" });
    var stage = h("div", "sim-stage", null, [svgWrap, ctrlBox]);

    var menuBtn = h("button", "sim-menu-btn", { type: "button", "aria-expanded": "false" }, ["☰ Khóa học"]);
    var crumb = h("span", "sim-crumb");
    var menu = h("div", "sim-menu", { hidden: "" });
    var courseRow = h("div", "sim-course-row", null, [menuBtn, crumb]);
    var countEl = h("span", "sim-count");
    var tagEl = h("span", "sim-steptag");
    var cardBody = h("div", "sim-card-body");
    var finishNote = h("div", "sim-finish", { hidden: "" });
    var card = h("section", "sim-card", { "aria-live": "polite" }, [h("header", "sim-card-head", null, [countEl, tagEl]), cardBody, finishNote]);
    var goalsCount = h("span", "sim-goals-count");
    var goalsBox = h("section", "sim-goals-box", null, [h("header", null, null, [h("span", null, null, ["🎯 Bạn sẽ học"]), goalsCount])]);
    var side = h("aside", "sim-side", null, [courseRow, menu, card, goalsBox]);

    var stepsNav = h("div", "sim-steps");
    var prevBtn = h("button", "sim-prev", { type: "button", "aria-label": "Bước trước" }, ["‹"]);
    var nextBtn = h("button", "sim-next", { type: "button" }, ["Tiếp ›"]);
    var bar = h("nav", "sim-bar", { "aria-label": "Các bước của bài" }, [stepsNav, h("div", "sim-navbtns", null, [prevBtn, nextBtn])]);

    var app = h("div", "sim-app", null, [stage, side, bar]);
    root.insertBefore(app, root.firstChild);
    sections.forEach(function (s) {
      cardBody.appendChild(s);
    });
    if (goalsSrc) goalsBox.appendChild(goalsSrc);
    else goalsBox.hidden = true;
    root.classList.add("is-mounted");

    var stepBtns = sections.map(function (s, i) {
      var title = (s.querySelector("h2") || {}).textContent || "Bước " + (i + 1);
      title = title.replace(/¶$/, "").trim();
      var short = s.getAttribute("data-short") || title;
      if (short.length > 26) short = short.slice(0, 24).trim() + "…";
      var b = h("button", "sim-stepbtn", { type: "button", "aria-label": "Bước " + (i + 1) + ": " + title, title: title }, [
        h("span", "sim-stepbtn-num", null, [String(i + 1)]),
        h("span", "sim-stepbtn-name", null, [short]),
      ]);
      b.addEventListener("click", function () {
        go(i);
      });
      stepsNav.appendChild(b);
      return b;
    });

    // ---------- Trạng thái ----------
    var ents = inst.ents;
    var ctrl = {};
    var hl = {};
    var cam = { cur: { x: -400, y: -300, w: 800, h: 600 }, from: null, to: null, t0: 0, dur: 0, anim: false };
    var tl = { actions: [], loop: false, end: 0, t0: 0, pauseAccum: 0, iter: 0, fired: {}, packets: {}, rings: {}, touched: {} };
    var paused = false;
    var onScreen = true;
    var stopAt = null; // thời điểm dòng thời gian bị dừng (tạm dừng / ẩn tab / ra khỏi màn hình)
    var course = null;
    var needSort = false;

    function now() {
      return performance.now();
    }

    function running() {
      return !paused && onScreen && document.visibilityState !== "hidden";
    }

    function updateRunState() {
      var r = running();
      if (!r && stopAt === null) stopAt = now();
      if (r && stopAt !== null) {
        tl.pauseAccum += now() - stopAt;
        stopAt = null;
      }
      stage.classList.toggle("is-paused", paused);
      pauseBtn.textContent = paused ? "▶" : "⏸";
      pauseBtn.setAttribute("aria-pressed", paused ? "true" : "false");
      ensureLoop();
    }

    function ensureLoop() {
      if (inst.dead || inst.rafId) return;
      if (document.visibilityState === "hidden" || !onScreen) return;
      inst.rafId = requestAnimationFrame(tick);
    }

    function setViewBox(b) {
      cam.cur = b;
      svg.setAttribute("viewBox", b.x.toFixed(1) + " " + b.y.toFixed(1) + " " + b.w.toFixed(1) + " " + b.h.toFixed(1));
    }

    // ---------- Thực thể ----------
    function screenPos(ent) {
      return C.iso(ent.pos[0], ent.pos[1], ent.pos[2] || 0);
    }

    function place(ent) {
      var p = screenPos(ent);
      var tr = "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ")";
      ent.wrap.scene.setAttribute("transform", tr);
      ent.wrap.floor.setAttribute("transform", tr);
      ent.wrap.labels.setAttribute("transform", tr);
    }

    function render(ent) {
      var out;
      try {
        out = SH.draw(ent.def.shape, ent.props);
      } catch (e) {
        console.error("[sim] vẽ " + ent.id + ":", e);
        out = { g: SH.el("g") };
      }
      ["scene", "floor", "labels"].forEach(function (k) {
        while (ent.wrap[k].firstChild) ent.wrap[k].removeChild(ent.wrap[k].firstChild);
      });
      if (out.g) ent.wrap.scene.appendChild(out.g);
      if (out.floor) ent.wrap.floor.appendChild(out.floor);
      if (out.label) ent.wrap.labels.appendChild(out.label);
    }

    function setVisible(ent, v, instant) {
      ent.visible = v;
      ["scene", "floor", "labels"].forEach(function (k) {
        var w = ent.wrap[k];
        w.classList.toggle("is-hidden", !v);
        w.classList.toggle("no-fade", !!instant);
        w.style.opacity = "";
        // phần đang ẩn không được nhận Tab hay đọc bởi trình đọc màn hình
        if (v) w.removeAttribute("aria-hidden");
        else w.setAttribute("aria-hidden", "true");
      });
      if (ent.def.info) {
        ent.wrap.scene.setAttribute("tabindex", v ? "0" : "-1");
        if (!v && document.activeElement === ent.wrap.scene) ent.wrap.scene.blur();
      }
    }

    function setOpacity(ent, o) {
      ["scene", "floor", "labels"].forEach(function (k) {
        ent.wrap[k].style.opacity = String(o);
      });
    }

    function entName(ent) {
      return ent.def.name || ent.props.label || ent.props.top || ent.id;
    }

    function buildScene(def) {
      (def.entities || []).forEach(function (e) {
        if (!e || !e.id) return;
        var ent = {
          id: e.id,
          def: e,
          pos: (e.at || [0, 0, 0]).slice(),
          basePos: (e.at || [0, 0, 0]).slice(),
          props: Object.assign({}, e.props || {}),
          baseProps: Object.assign({}, e.props || {}),
          visible: !e.hidden,
          move: null,
          wrap: {},
        };
        ["scene", "floor", "labels"].forEach(function (k) {
          var w = SH.el("g", { class: "sim-ent sim-part-" + k, "data-id": e.id });
          ent.wrap[k] = w;
          layers[k].appendChild(w);
        });
        if (e.info) {
          [ent.wrap.scene, ent.wrap.labels].forEach(function (w) {
            w.classList.add("is-info");
          });
          ent.wrap.scene.setAttribute("role", "button");
        }
        render(ent);
        if (e.info) ent.wrap.scene.setAttribute("aria-label", entName(ent));
        place(ent);
        setVisible(ent, ent.visible, true);
        ents[e.id] = ent;
      });
      sortScene();
    }

    function depthOf(ent) {
      if (typeof ent.def.depth === "number") return ent.def.depth;
      return ent.pos[0] + ent.pos[1] + (ent.pos[2] || 0) * 0.5;
    }

    function sortScene() {
      var list = Object.keys(ents).map(function (id) {
        return ents[id];
      });
      list.sort(function (a, b) {
        return depthOf(a) - depthOf(b);
      });
      list.forEach(function (ent) {
        layers.scene.appendChild(ent.wrap.scene);
      });
      needSort = false;
    }

    function moveTo(ent, target, dur) {
      if (sameJSON(ent.pos, target)) {
        ent.move = null;
        return;
      }
      if (!dur) {
        ent.pos = target.slice();
        ent.move = null;
        place(ent);
        needSort = true;
        return;
      }
      ent.move = { from: ent.pos.slice(), to: target.slice(), t0: now(), dur: dur };
    }

    // ---------- Camera ----------
    function bboxOfEnt(ent) {
      var p = screenPos(ent);
      var box = null;
      ["scene", "labels"].forEach(function (k) {
        var b;
        try {
          b = ent.wrap[k].getBBox();
        } catch (e) {
          return;
        }
        if (!b || (!b.width && !b.height)) return;
        var r = { minX: b.x + p.x, minY: b.y + p.y, maxX: b.x + b.width + p.x, maxY: b.y + b.height + p.y };
        if (!box) box = r;
        else {
          box.minX = Math.min(box.minX, r.minX);
          box.minY = Math.min(box.minY, r.minY);
          box.maxX = Math.max(box.maxX, r.maxX);
          box.maxY = Math.max(box.maxY, r.maxY);
        }
      });
      // đường nối nằm ở lớp floor
      if (!box) {
        try {
          var f = ent.wrap.floor.getBBox();
          if (f && (f.width || f.height)) box = { minX: f.x + p.x, minY: f.y + p.y, maxX: f.x + f.width + p.x, maxY: f.y + f.height + p.y };
        } catch (e) {
          /* bỏ qua */
        }
      }
      return box;
    }

    function cameraTarget(st) {
      var ids = st && st.camera && st.camera.focus;
      if (!ids || !ids.length) {
        ids = Object.keys(ents).filter(function (id) {
          return ents[id].visible;
        });
      }
      var pts = [];
      ids.forEach(function (id) {
        var ent = ents[id];
        if (!ent) return;
        // dùng vị trí đích nếu thực thể đang di chuyển
        var saved = ent.pos;
        if (ent.move) ent.pos = ent.move.to;
        var b = bboxOfEnt(ent);
        ent.pos = saved;
        if (b) pts.push({ x: b.minX, y: b.minY }, { x: b.maxX, y: b.maxY });
      });
      if (!pts.length) pts = [{ x: -300, y: -200 }, { x: 300, y: 200 }];
      var w = svgWrap.clientWidth || 800;
      var hh = svgWrap.clientHeight || 600;
      // chừa dải trên cho caption (lớp phủ góc trên) để nó không che nội dung
      var top = !caption.hidden && caption.offsetHeight ? (caption.offsetTop + caption.offsetHeight + 8) / hh : 0;
      var box = C.fitViewBox(C.boundsOf(pts), w / hh, (st && st.camera && st.camera.pad) || 0.1, top);
      var z = (st && st.camera && st.camera.zoom) || 1;
      if (z !== 1) {
        var cx = box.x + box.w / 2,
          cy = box.y + box.h / 2;
        box = { x: cx - box.w / z / 2, y: cy - box.h / z / 2, w: box.w / z, h: box.h / z };
      }
      return box;
    }

    function cameraTo(box, dur) {
      if (!dur) {
        cam.anim = false;
        setViewBox(box);
        return;
      }
      cam.from = cam.cur;
      cam.to = box;
      cam.t0 = now();
      cam.dur = dur;
      cam.anim = true;
      ensureLoop();
    }

    function fitGrid() {
      var b = cameraTarget(null);
      var m = Math.max(b.w, b.h);
      gridRect.setAttribute("x", (b.x - m * 0.4).toFixed(0));
      gridRect.setAttribute("y", (b.y - m * 0.4).toFixed(0));
      gridRect.setAttribute("width", (b.w + m * 0.8).toFixed(0));
      gridRect.setAttribute("height", (b.h + m * 0.8).toFixed(0));
    }

    // ---------- Dòng thời gian ----------
    function normActions(list) {
      return (list || []).map(function (a) {
        var kind = a.move ? "move" : a.emit !== undefined || a.from ? "emit" : a.pulse ? "pulse" : a.fade ? "fade" : a.set ? "set" : "set";
        var o = Object.assign({ kind: kind, at: 0 }, a);
        if (o.dur === undefined) o.dur = DEFAULT_DUR[kind];
        return o;
      });
    }

    function startTimeline(list, loop) {
      clearFx();
      resetTouched();
      tl.actions = normActions(list);
      tl.loop = !!loop && !reduced();
      tl.end = tl.actions.reduce(function (m, a) {
        return Math.max(m, a.at + a.dur);
      }, 0);
      tl.t0 = now();
      tl.pauseAccum = 0;
      if (stopAt !== null) stopAt = now();
      tl.iter = 0;
      tl.fired = {};
      ensureLoop();
    }

    function clearFx() {
      while (layers.fx.firstChild) layers.fx.removeChild(layers.fx.firstChild);
      tl.packets = {};
      tl.rings = {};
    }

    function resetTouched() {
      Object.keys(tl.touched).forEach(function (id) {
        var ent = ents[id];
        if (!ent) return;
        if (!sameJSON(ent.props, ent.baseProps)) {
          ent.props = Object.assign({}, ent.baseProps);
          render(ent);
        }
        ent.pos = ent.basePos.slice();
        ent.move = null;
        place(ent);
        setVisible(ent, ent.baseVisible === undefined ? ent.visible : ent.baseVisible, true);
      });
      tl.touched = {};
      needSort = true;
    }

    function resolvePoint(ref, lift) {
      if (Array.isArray(ref)) return ref.slice();
      var ent = ents[ref];
      if (!ent) return [0, 0, 0];
      var p = ent.pos.slice();
      p[2] = (p[2] || 0) + (lift === undefined ? 1 : lift);
      return p;
    }

    function pathPoint(points, t) {
      if (points.length === 1) return points[0];
      var segs = [];
      var total = 0;
      for (var i = 1; i < points.length; i++) {
        var a = points[i - 1],
          b = points[i];
        var d = Math.sqrt(Math.pow(b[0] - a[0], 2) + Math.pow(b[1] - a[1], 2) + Math.pow((b[2] || 0) - (a[2] || 0), 2));
        segs.push(d);
        total += d;
      }
      var want = t * total;
      for (var k = 0; k < segs.length; k++) {
        if (want <= segs[k] || k === segs.length - 1) return lerp3(points[k], points[k + 1], segs[k] ? Math.min(1, want / segs[k]) : 1);
        want -= segs[k];
      }
      return points[points.length - 1];
    }

    function placeFx(g, pos) {
      var p = C.iso(pos[0], pos[1], pos[2] || 0);
      g.setAttribute("transform", "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ")");
    }

    function processTimeline(t) {
      if (tl.loop) {
        var period = tl.end + LOOP_GAP;
        var iter = period > 0 ? Math.floor(t / period) : 0;
        if (iter !== tl.iter) {
          clearFx();
          resetTouched();
          tl.iter = iter;
          tl.fired = {};
        }
      }
      var entries = C.timelineAt(tl.actions, t, tl.loop, LOOP_GAP);
      entries.forEach(function (e) {
        var a = e.action;
        var key = tl.actions.indexOf(a);
        var p = e.p;
        var ent;
        if (tl.fired[key] === "done") return;
        if (a.kind === "move") {
          ent = ents[a.move];
          if (!ent) return;
          if (!tl.fired[key]) {
            tl.fired[key] = { from: ent.pos.slice() };
            tl.touched[ent.id] = true;
          }
          ent.pos = lerp3(tl.fired[key].from, resolvePoint(a.to, 0), C.easeInOutCubic(p));
          ent.move = null;
          place(ent);
          if (p >= 1) {
            tl.fired[key] = "done";
            needSort = true;
          }
        } else if (a.kind === "emit") {
          var g = tl.packets[key];
          if (!g) {
            var out = SH.draw("packet", { text: a.text, tone: a.tone || "violet", size: a.size });
            g = SH.el("g", { class: "sim-fx-packet" });
            if (out.floor) g.appendChild(out.floor);
            g.appendChild(out.g);
            if (out.label) g.appendChild(out.label);
            layers.fx.appendChild(g);
            tl.packets[key] = g;
            var lift = a.lift === undefined ? 1 : a.lift;
            tl.fired[key] = {
              pts: [resolvePoint(a.from, lift)]
                .concat((a.via || []).map(function (v) {
                  return resolvePoint(v, lift);
                }))
                .concat([resolvePoint(a.to, lift)]),
            };
          }
          placeFx(g, pathPoint(tl.fired[key].pts, p));
          if (p >= 1 && !a.stay) {
            if (g.parentNode) g.parentNode.removeChild(g);
            tl.fired[key] = "done";
          }
        } else if (a.kind === "pulse") {
          ent = ents[a.pulse];
          if (!ent) return;
          var ring = tl.rings[key];
          if (!ring) {
            ring = SH.el("ellipse", { class: "sim-pulse", cx: 0, cy: 0, rx: 46, ry: 26 });
            var rg = SH.el("g", null, [ring]);
            layers.fx.insertBefore(rg, layers.fx.firstChild);
            tl.rings[key] = ring;
            placeFx(rg, ent.pos);
          }
          ring.setAttribute("transform", "scale(" + (0.6 + p * 1.1).toFixed(3) + ")");
          ring.style.opacity = String(1 - p);
          if (p >= 1) tl.fired[key] = "done";
        } else if (a.kind === "set") {
          ent = ents[a.set];
          if (!ent) return;
          ent.props = Object.assign({}, ent.props, a.props || {});
          render(ent);
          if (a.visible !== undefined) setVisible(ent, !!a.visible);
          tl.touched[ent.id] = true;
          tl.fired[key] = "done";
        } else if (a.kind === "fade") {
          ent = ents[a.fade];
          if (!ent) return;
          if (!tl.fired[key]) {
            tl.fired[key] = { from: ent.visible ? 1 : 0 };
            tl.touched[ent.id] = true;
            ["scene", "floor", "labels"].forEach(function (k) {
              ent.wrap[k].classList.add("no-fade");
              ent.wrap[k].classList.remove("is-hidden");
            });
          }
          var to = a.to === undefined ? 1 : a.to;
          setOpacity(ent, tl.fired[key].from + (to - tl.fired[key].from) * p);
          if (p >= 1) tl.fired[key] = "done";
        }
      });
    }

    // ---------- Vòng chạy ----------
    function tick() {
      inst.rafId = 0;
      if (inst.dead) return;
      var t = now();
      var busy = false;
      if (cam.anim) {
        var cp = cam.dur ? Math.min(1, (t - cam.t0) / cam.dur) : 1;
        setViewBox(C.lerpBox(cam.from, cam.to, C.easeInOutCubic(cp)));
        if (cp < 1) busy = true;
        else cam.anim = false;
      }
      Object.keys(ents).forEach(function (id) {
        var ent = ents[id];
        if (!ent.move) return;
        var mp = Math.min(1, (t - ent.move.t0) / ent.move.dur);
        ent.pos = lerp3(ent.move.from, ent.move.to, C.easeInOutCubic(mp));
        place(ent);
        if (mp < 1) busy = true;
        else {
          ent.move = null;
          needSort = true;
        }
      });
      if (tl.actions.length) {
        if (reduced()) {
          processTimeline(1e12);
        } else if (running()) {
          var tt = t - tl.t0 - tl.pauseAccum;
          processTimeline(tt);
          if (tl.loop || tt <= tl.end + 50) busy = true;
        }
      }
      if (needSort) sortScene();
      if (busy) ensureLoop();
    }

    // ---------- Điều khiển ----------
    var api = {
      setProps: function (id, props) {
        var ent = ents[id];
        if (!ent) return;
        ent.props = Object.assign({}, ent.props, props || {});
        ent.baseProps = Object.assign({}, ent.baseProps, props || {});
        render(ent);
      },
      setVisible: function (id, v) {
        if (!ents[id]) return;
        ents[id].baseVisible = !!v;
        setVisible(ents[id], !!v);
      },
      highlight: function (ids) {
        setHighlight(ids || []);
      },
      play: function (actions, opts) {
        startTimeline(actions, opts && opts.loop);
      },
      caption: function (text) {
        caption.textContent = text || "";
        caption.hidden = !text;
      },
      state: ctrl,
    };

    function optValue(o) {
      return o && typeof o === "object" ? o.value : o;
    }
    function optLabel(o) {
      return o && typeof o === "object" ? o.label : String(o);
    }

    function runOnChange(st) {
      if (typeof st.onChange !== "function") return;
      try {
        st.onChange(ctrl, api);
      } catch (e) {
        console.error("[sim] onChange:", e);
      }
    }

    // Người dùng đổi điều khiển: chạy onChange rồi căn lại khung (cảnh có thể to/nhỏ đi)
    function controlChanged(st) {
      runOnChange(st);
      cameraTo(cameraTarget(st), reduced() ? 0 : 500);
    }

    function renderControls(st) {
      while (ctrlBox.firstChild) ctrlBox.removeChild(ctrlBox.firstChild);
      var list = st.controls || [];
      ctrlBox.hidden = !list.length;
      list.forEach(function (c) {
        ctrl[c.key] = C.controlValue(c, ctrl[c.key]);
        var fmt = typeof c.format === "function" ? c.format : function (v) {
          return String(v);
        };
        var node;
        if (c.type === "toggle") {
          var cb = h("input", null, { type: "checkbox" });
          cb.checked = !!ctrl[c.key];
          cb.addEventListener("change", function () {
            ctrl[c.key] = cb.checked;
            controlChanged(st);
          });
          node = h("label", "sim-ctl sim-ctl-toggle", null, [cb, h("span", "sim-switch"), h("span", null, null, [c.label || c.key])]);
        } else if (c.type === "range") {
          var out = h("output", null, null, [fmt(ctrl[c.key])]);
          var rg = h("input", null, { type: "range", min: c.min || 0, max: c.max === undefined ? 1 : c.max, step: c.step || "any", "aria-label": c.label || c.key });
          rg.value = ctrl[c.key];
          rg.addEventListener("input", function () {
            ctrl[c.key] = parseFloat(rg.value);
            out.textContent = fmt(ctrl[c.key]);
            controlChanged(st);
          });
          node = h("label", "sim-ctl sim-ctl-range", null, [h("span", "sim-ctl-label", null, [c.label || c.key]), rg, out]);
        } else {
          node = h("div", "sim-ctl sim-ctl-choice", { role: "group", "aria-label": c.label || c.key }, [h("span", "sim-ctl-label", null, [c.label || c.key])]);
          var btns = (c.options || []).map(function (o) {
            var b = h("button", null, { type: "button", "aria-pressed": String(optValue(o) === ctrl[c.key]) }, [optLabel(o)]);
            b.addEventListener("click", function () {
              ctrl[c.key] = optValue(o);
              btns.forEach(function (x, i) {
                x.setAttribute("aria-pressed", String(optValue(c.options[i]) === ctrl[c.key]));
              });
              controlChanged(st);
            });
            node.appendChild(b);
            return b;
          });
        }
        ctrlBox.appendChild(node);
      });
    }

    // ---------- Làm nổi ----------
    function setHighlight(ids) {
      hl = {};
      ids.forEach(function (id) {
        hl[id] = true;
      });
      while (layers.rings.firstChild) layers.rings.removeChild(layers.rings.firstChild);
      Object.keys(ents).forEach(function (id) {
        var on = !!hl[id];
        ents[id].wrap.scene.classList.toggle("is-hl", on);
        if (on && ents[id].visible) {
          var g = SH.el("g", { class: "sim-ring-wrap" }, [SH.el("ellipse", { class: "sim-ring", cx: 0, cy: 0, rx: 62, ry: 36 })]);
          var p = C.iso(ents[id].basePos[0], ents[id].basePos[1], ents[id].basePos[2] || 0);
          g.setAttribute("transform", "translate(" + p.x.toFixed(1) + " " + p.y.toFixed(1) + ")");
          layers.rings.appendChild(g);
        }
      });
    }

    // ---------- Áp dụng một bước ----------
    function applyStep() {
      var def = inst.scene;
      var st = (def.steps && def.steps[inst.index]) || {};
      var fold = C.foldSteps(def.steps || [], inst.index);
      var instant = reduced();
      clearFx();
      tl.touched = {};
      tl.actions = [];
      Object.keys(ents).forEach(function (id) {
        var ent = ents[id];
        var vis = Object.prototype.hasOwnProperty.call(fold.visible, id) ? fold.visible[id] : !ent.def.hidden;
        var sp = fold.props[id] || {};
        var target = (sp.at || ent.def.at || [0, 0, 0]).slice();
        var props = Object.assign({}, ent.def.props || {}, without(sp, "at"));
        ent.baseProps = props;
        ent.basePos = target;
        ent.baseVisible = vis;
        if (!sameJSON(props, ent.props)) {
          ent.props = Object.assign({}, props);
          render(ent);
        }
        setVisible(ent, vis, instant);
        moveTo(ent, target, instant ? 0 : 600);
      });
      setHighlight(st.highlight || []);
      Object.keys(ents).forEach(function (id) {
        ents[id].wrap.scene.classList.toggle("is-dim", !!st.dim && !hl[id]);
      });
      api.caption(st.caption || "");
      renderControls(st);
      startTimeline(st.timeline, st.loop);
      runOnChange(st);
      cameraTo(cameraTarget(st), instant || cam.from === null ? 0 : 700);
      if (cam.from === null) cam.from = cam.cur;
      ensureLoop();
    }

    // ---------- Thẻ, mục tiêu, thanh bước ----------
    function updateChrome() {
      var i = inst.index;
      sections.forEach(function (s, k) {
        s.hidden = k !== i;
      });
      cardBody.scrollTop = 0;
      countEl.textContent = "Bước " + (i + 1) + " / " + n;
      var tagText = sections[i].getAttribute("data-tag") || "";
      tagEl.textContent = tagText;
      tagEl.setAttribute("data-kind", tagText.toLowerCase().replace(/\s+/g, "-"));
      tagEl.hidden = !tagText;
      var title = ((sections[i].querySelector("h2") || {}).textContent || "").replace(/¶$/, "").trim();
      svg.setAttribute("aria-label", "Mô phỏng — bước " + (i + 1) + ": " + title);
      stepBtns.forEach(function (b, k) {
        if (k === i) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
        b.classList.toggle("is-seen", k < i);
      });
      if (stepBtns[i] && stepBtns[i].scrollIntoView && stepsNav.scrollWidth > stepsNav.clientWidth) {
        stepsNav.scrollLeft = stepBtns[i].offsetLeft - stepsNav.clientWidth / 2 + stepBtns[i].offsetWidth / 2;
      }
      var g = parseInt(sections[i].getAttribute("data-goal") || "0", 10) || 0;
      goalItems.forEach(function (li, k) {
        li.classList.toggle("is-done", k < g);
        li.classList.toggle("is-next", k === g);
      });
      goalsCount.textContent = Math.min(g, goalItems.length) + "/" + goalItems.length;
      prevBtn.disabled = i === 0;
      var last = i === n - 1;
      nextBtn.textContent = last ? "Hoàn thành ✓" : "Tiếp ›";
      nextBtn.classList.toggle("is-finish", last);
      if (!last) finishNote.hidden = true;
    }

    function finish() {
      progress.markDone(slug);
      var nextL = null;
      if (course) {
        var flat = flatLessons(course);
        var at = -1;
        flat.forEach(function (f, k) {
          if (f.lesson.slug === slug) at = k;
        });
        for (var k = at + 1; k < flat.length; k++) {
          if (flat[k].lesson.ready) {
            nextL = flat[k];
            break;
          }
        }
      }
      while (finishNote.firstChild) finishNote.removeChild(finishNote.firstChild);
      finishNote.appendChild(h("strong", null, null, ["🎉 Đã hoàn thành bài này!"]));
      var links = h("div", "sim-finish-links");
      if (nextL) links.appendChild(h("a", "sim-btn primary", { href: "../" + baiOf(nextL.lesson.slug) + "/" }, ["Bài tiếp theo: " + nextL.lesson.title + " →"]));
      links.appendChild(h("a", "sim-btn", { href: "../" }, ["Về bản đồ khóa học"]));
      links.appendChild(h("a", "sim-btn", { href: "#tu-kiem-tra" }, ["Làm bài tự kiểm tra ↓"]));
      finishNote.appendChild(links);
      finishNote.hidden = false;
      renderMenu();
    }

    function go(i, opts) {
      opts = opts || {};
      if (inst.dead) return;
      i = Math.max(0, Math.min(n - 1, i));
      if (i === inst.index && !opts.force) return;
      var first = inst.index < 0;
      inst.index = i;
      var hash = C.stepHash(i);
      if (window.location.hash !== hash && !opts.keepHash) {
        var url = window.location.pathname + window.location.search + hash;
        try {
          if (first || opts.replace) window.history.replaceState(window.history.state, "", url);
          else window.history.pushState(window.history.state, "", url);
        } catch (e) {
          /* bỏ qua */
        }
      }
      updateChrome();
      hideTip();
      progress.markSeen(slug, i);
      if (inst.scene) applyStep();
    }

    inst.next = function () {
      if (inst.index >= n - 1) finish();
      else go(inst.index + 1);
    };
    inst.prev = function () {
      go(inst.index - 1);
    };
    // Hash -> chỉ số bước: "#buoc-N", hoặc id của một phần tử nằm trong một bước (vd. link từ kết quả tìm kiếm); -1 nếu không khớp
    function indexForHash(hash) {
      if (/^#buoc-\d+$/.test(hash || "")) return C.parseStepHash(hash, n);
      if (!hash || hash.length < 2) return -1;
      var target = null;
      try {
        target = document.getElementById(decodeURIComponent(hash.slice(1)));
      } catch (e) {
        return -1;
      }
      if (!target) return -1;
      for (var k = 0; k < n; k++) if (sections[k].contains(target)) return k;
      return -1;
    }
    inst.goFromHash = function (hash) {
      var k = indexForHash(hash);
      if (k >= 0) go(k, { replace: true, keepHash: !/^#buoc-\d+$/.test(hash) });
    };
    inst.togglePause = function () {
      paused = !paused;
      updateRunState();
    };
    inst.isOnScreen = function () {
      return onScreen;
    };

    prevBtn.addEventListener("click", inst.prev);
    nextBtn.addEventListener("click", inst.next);
    pauseBtn.addEventListener("click", inst.togglePause);

    // ---------- Tooltip & popover ----------
    var tipPinned = false;
    function showTip(ent, x, y, pinned) {
      while (tip.firstChild) tip.removeChild(tip.firstChild);
      tip.appendChild(h("strong", null, null, [entName(ent)]));
      if (pinned && ent.def.info) {
        tip.appendChild(h("p", null, null, [ent.def.info]));
        var close = h("button", "sim-tip-close", { type: "button", "aria-label": "Đóng" }, ["×"]);
        close.addEventListener("click", hideTip);
        tip.appendChild(close);
      }
      tip.classList.toggle("is-pinned", !!pinned);
      tip.hidden = false;
      var r = svgWrap.getBoundingClientRect();
      var tx = Math.max(8, Math.min(r.width - tip.offsetWidth - 8, x - r.left + 12));
      var ty = Math.max(8, Math.min(r.height - tip.offsetHeight - 8, y - r.top + 12));
      tip.style.left = tx + "px";
      tip.style.top = ty + "px";
      tipPinned = !!pinned;
    }
    function hideTip() {
      tip.hidden = true;
      tipPinned = false;
    }
    inst.closeTip = hideTip;

    function entFromEvent(e) {
      var t = e.target && e.target.closest ? e.target.closest(".sim-ent.is-info") : null;
      if (!t) return null;
      return ents[t.getAttribute("data-id")] || null;
    }
    svg.addEventListener("pointermove", function (e) {
      if (tipPinned) return;
      var ent = entFromEvent(e);
      if (ent && ent.visible) showTip(ent, e.clientX, e.clientY, false);
      else hideTip();
    });
    svg.addEventListener("pointerleave", function () {
      if (!tipPinned) hideTip();
    });
    svg.addEventListener("click", function (e) {
      var ent = entFromEvent(e);
      if (ent && ent.visible) showTip(ent, e.clientX, e.clientY, true);
      else hideTip();
    });
    svg.addEventListener("focusin", function (e) {
      var ent = entFromEvent(e);
      if (!ent || !ent.visible) return;
      var r = e.target.getBoundingClientRect();
      showTip(ent, r.left + r.width / 2, r.top + r.height / 2, false);
    });
    svg.addEventListener("focusout", function () {
      if (!tipPinned) hideTip();
    });
    svg.addEventListener("keydown", function (e) {
      if (e.key !== "Enter" && e.key !== " ") return;
      var ent = entFromEvent(e);
      if (!ent || !ent.visible) return;
      e.preventDefault();
      e.stopPropagation();
      var r = e.target.getBoundingClientRect();
      showTip(ent, r.left + r.width / 2, r.top + r.height / 2, true);
    });

    // ---------- Menu khóa học ----------
    function renderMenu() {
      if (!course) return;
      while (menu.firstChild) menu.removeChild(menu.firstChild);
      var st = progress.read();
      var flat = flatLessons(course);
      var lastCh = -1;
      var list = h("ol", "sim-menu-list");
      flat.forEach(function (f) {
        if (f.chapterIndex !== lastCh) {
          lastCh = f.chapterIndex;
          list.appendChild(h("li", "sim-menu-chapter", null, [f.chapter.title]));
        }
        var l = f.lesson;
        var done = st.lessons[l.slug] && st.lessons[l.slug].done;
        var label = (done ? "✓ " : "") + "Bài " + f.number + " · " + l.title;
        var item;
        if (l.slug === slug) item = h("span", "is-current", { "aria-current": "page" }, [label]);
        else if (l.ready) item = h("a", null, { href: "../" + baiOf(l.slug) + "/" }, [label]);
        else item = h("span", "is-soon", null, [label + " · sắp có"]);
        list.appendChild(h("li", null, null, [item]));
      });
      menu.appendChild(h("a", "sim-menu-map", { href: "../" }, ["🗺️ Bản đồ khóa học"]));
      menu.appendChild(list);
    }
    menuBtn.addEventListener("click", function () {
      var open = menu.hidden;
      menu.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
    });

    // ---------- Quan sát kích thước / hiển thị ----------
    var ro = null,
      io = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(function () {
        if (!inst.scene || inst.index < 0) return;
        var st = (inst.scene.steps || [])[inst.index] || {};
        var box = cameraTarget(st);
        if (cam.anim) cam.to = box;
        else setViewBox(box);
      });
      ro.observe(svgWrap);
    }
    if (window.IntersectionObserver) {
      io = new IntersectionObserver(
        function (entries) {
          onScreen = entries[entries.length - 1].isIntersecting;
          updateRunState();
        },
        { threshold: 0.05 }
      );
      io.observe(stage);
    }
    inst.onVisibility = updateRunState;

    // ---------- Chiều cao khung (desktop) ----------
    // CSS chỉ biết chiều cao màn hình, không biết tiêu đề trang cao bao nhiêu → đo rồi đặt --sim-h.
    function sizeApp() {
      var px = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
      var header = document.querySelector(".md-header");
      var hpx = C.appHeight(window.innerHeight, app.getBoundingClientRect().top + window.pageYOffset, header ? header.offsetHeight : 0, {
        min: 18 * px,
        max: 54 * px,
        margin: 0.8 * px,
      });
      if (hpx) root.style.setProperty("--sim-h", hpx + "px");
      else root.style.removeProperty("--sim-h");
    }
    sizeApp();
    window.addEventListener("resize", sizeApp);
    // Đưa khung bài học vào tầm nhìn: desktop thì cả khung (đỉnh trang nếu vừa), mobile thì đỉnh khung dưới header
    function revealApp() {
      var px = parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;
      var header = document.querySelector(".md-header");
      var b = app.getBoundingClientRect();
      var top = b.top + window.pageYOffset - (header ? header.offsetHeight : 0) - 0.4 * px;
      var bottomFit = b.bottom + window.pageYOffset + 0.8 * px - window.innerHeight;
      window.scrollTo(0, Math.max(0, Math.min(top, bottomFit)));
    }
    // phông chữ tải xong có thể đổi chiều cao tiêu đề → đo lại
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        if (!inst.dead) sizeApp();
      });
    }

    inst.destroy = function () {
      inst.dead = true;
      if (inst.rafId) cancelAnimationFrame(inst.rafId);
      inst.rafId = 0;
      if (ro) ro.disconnect();
      if (io) io.disconnect();
      window.removeEventListener("resize", sizeApp);
      hideTip();
    };

    // ---------- Khởi động ----------
    progress.setLast(slug);
    var h0 = window.location.hash;
    var i0 = indexForHash(h0);
    // hash không phải của bước (vd. #tu-kiem-tra ở phần dưới trang) thì giữ nguyên URL
    go(i0 < 0 ? 0 : i0, { replace: true, force: true, keepHash: !!h0 && !/^#buoc-\d+$/.test(h0) });
    // Liên kết tới một tiêu đề (vd. kết quả tìm kiếm): trình duyệt/Material đã cuộn tới vị trí của nó
    // trong bố cục dài, trước khi các bước được gom vào thẻ → cuộn lại theo bố cục mới.
    var hashEl = null;
    try {
      hashEl = h0.length > 1 ? document.getElementById(decodeURIComponent(h0.slice(1))) : null;
    } catch (err) {
      hashEl = null;
    }
    // #buoc-N hay neo không có phần tử: Material giữ vị trí cuộn của trang trước → cũng đưa khung vào tầm nhìn
    if (h0.length > 1) {
      var fixScroll = function () {
        if (inst.dead) return;
        if (hashEl && !root.contains(hashEl)) hashEl.scrollIntoView();
        else revealApp();
      };
      fixScroll();
      // lần cuộn tới neo của chính trình duyệt khi tải trang có thể đến sau → làm lại một lần
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(fixScroll);
      });
    }
    updateRunState();

    getScene(slug)
      .then(function (def) {
        if (inst.dead) return;
        loading.hidden = true;
        inst.scene = def;
        if ((def.steps || []).length !== n) console.warn("[sim] " + slug + ": tệp cảnh có " + (def.steps || []).length + " bước, trang có " + n + " bước");
        buildScene(def);
        fitGrid();
        cam.from = null;
        applyStep();
      })
      .catch(function (err) {
        if (inst.dead) return;
        console.warn("[sim]", err && err.message ? err.message : err);
        loading.hidden = true;
        errorBox.hidden = false;
        svg.style.visibility = "hidden";
        hud.hidden = true;
      });

    getCourse(courseId).then(function (m) {
      if (inst.dead || !m) return;
      course = m;
      var flat = flatLessons(m);
      var me = null;
      flat.forEach(function (f) {
        if (f.lesson.slug === slug) me = f;
      });
      if (me) {
        crumb.textContent = (m.short || m.title || courseId) + " · " + me.chapter.title;
        if (me.lesson.steps !== n) console.warn("[sim] " + slug + ": danh mục ghi " + me.lesson.steps + " bước, trang có " + n + " bước");
      }
      renderMenu();
    });

    return inst;
  }

  // ============================================================
  // Bản đồ khóa học
  // ============================================================
  function mountCourseMap(root) {
    var id = root.getAttribute("data-course");
    getCourse(id).then(function (m) {
      if (!m || !root.isConnected) return;
      var st = progress.read();
      var flat = flatLessons(m);
      while (root.firstChild) root.removeChild(root.firstChild);
      root.classList.add("is-mounted");

      var ready = flat.filter(function (f) {
        return f.lesson.ready;
      });
      var doneCount = ready.filter(function (f) {
        return st.lessons[f.lesson.slug] && st.lessons[f.lesson.slug].done;
      }).length;
      var head = h("div", "sim-map-head");
      head.appendChild(
        h("div", "sim-map-progress", null, [
          h("span", null, null, ["Đã hoàn thành " + doneCount + "/" + ready.length + " bài đã phát hành · " + flat.length + " bài cả khóa"]),
          h("span", "sim-bar-track", null, [h("i", null, { style: "width:" + (ready.length ? Math.round((doneCount / ready.length) * 100) : 0) + "%" })]),
        ])
      );
      var target = C.continueTarget(
        ready.map(function (f) {
          return f.lesson.slug;
        }),
        st
      );
      if (target) {
        var next = ready[target.index];
        head.appendChild(
          h("a", "sim-btn primary sim-continue", { href: baiOf(next.lesson.slug) + "/" }, [(target.kind === "continue" ? "▶ Tiếp tục: " : "▶ Bắt đầu: ") + "Bài " + next.number + " · " + next.lesson.title])
        );
      }
      root.appendChild(head);

      var lastCh = -1;
      var grid = null;
      flat.forEach(function (f) {
        if (f.chapterIndex !== lastCh) {
          lastCh = f.chapterIndex;
          var sec = h("div", "sim-chapter");
          sec.appendChild(h("p", "sim-chapter-title", null, [f.chapter.title]));
          grid = h("div", "sim-cards");
          sec.appendChild(grid);
          root.appendChild(sec);
        }
        var l = f.lesson;
        var ls = st.lessons[l.slug] || { seen: [], done: false };
        var pct = l.steps ? Math.round((Math.min(ls.seen.length, l.steps) / l.steps) * 100) : 0;
        if (ls.done) pct = 100;
        var body = [
          h("span", "sim-lcard-top", null, [h("span", "sim-lcard-icon", { "aria-hidden": "true" }, [l.icon || "📘"]), h("span", "sim-lcard-num", null, ["Bài " + f.number])]),
          h("strong", null, null, [l.title]),
          h("span", "sim-lcard-short", null, [l.short || ""]),
          h("span", "sim-lcard-meta", null, [
            h("span", null, null, [l.ready ? (ls.done ? "✓ Hoàn thành" : l.steps + " bước") : "Sắp có"]),
            h("span", "sim-bar-track", null, [h("i", null, { style: "width:" + (l.ready ? pct : 0) + "%" })]),
          ]),
        ];
        var cardEl = l.ready ? h("a", "sim-lcard", { href: baiOf(l.slug) + "/" }, body) : h("div", "sim-lcard is-soon", { "aria-disabled": "true" }, body);
        if (ls.done) cardEl.classList.add("is-done");
        grid.appendChild(cardEl);
      });
    });
  }

  // ============================================================
  // Sự kiện toàn cục — gắn đúng một lần
  // ============================================================
  function isTyping(t) {
    if (!t) return false;
    var tag = t.tagName;
    return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || !!t.isContentEditable;
  }

  function searchOpen() {
    var s = document.querySelector('[data-md-toggle="search"]');
    return !!(s && s.checked);
  }

  function onKey(e) {
    var a = active;
    if (!a || a.dead || !a.root.isConnected) return;
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (isTyping(e.target) || searchOpen()) return;
    if (e.key === "Escape") {
      a.closeTip();
      return;
    }
    if (!a.isOnScreen()) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      a.next();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      a.prev();
    } else if (e.key === " " || e.code === "Space") {
      var t = e.target;
      if (t && t.closest && t.closest("button, a, summary, [role=button], label")) return;
      e.preventDefault();
      a.togglePause();
    }
  }

  function onHash() {
    var a = active;
    if (!a || a.dead) return;
    a.goFromHash(window.location.hash);
  }

  function onVisibility() {
    if (active && !active.dead && active.onVisibility) active.onVisibility();
  }

  document.addEventListener("keydown", onKey);
  window.addEventListener("popstate", onHash);
  window.addEventListener("hashchange", onHash);
  document.addEventListener("visibilitychange", onVisibility);

  function init() {
    var root = document.querySelector(".sim-lesson");
    if (active && active.root === root && root && root.isConnected) return;
    if (active) {
      active.destroy();
      active = null;
    }
    Sim._active = null;
    if (root) {
      active = mountLesson(root);
      Sim._active = active;
      return;
    }
    var map = document.querySelector(".sim-course-map:not(.is-mounted)");
    if (map) mountCourseMap(map);
  }

  var Sim = {
    register: function (slug, def) {
      registry[slug] = def;
    },
    course: function (id, manifest) {
      courses[id] = manifest;
    },
    _active: null,
    _listeners: 4,
    _base: BASE,
  };
  window.Sim = Sim;

  if (window.document$) window.document$.subscribe(init);
  else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
