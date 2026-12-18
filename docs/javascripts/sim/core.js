// Lõi thuần của engine Mô phỏng: phép chiếu isometric, camera, dòng thời gian, tiến độ.
// Không đụng DOM — chạy được cả trong trình duyệt (window.SimCore) lẫn Node (module.exports) để test.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SimCore = factory();
})(this, function () {
  "use strict";

  var S = 40; // số px cho 1 ô lưới
  var COS30 = Math.cos(Math.PI / 6);
  var SIN30 = 0.5;
  var STORE_KEY = "sim-progress-v1";

  // (x, y, z) ô lưới -> (x, y) màn hình
  function iso(x, y, z, s) {
    if (s === undefined) s = S;
    return { x: (x - y) * COS30 * s, y: (x + y) * SIN30 * s - (z || 0) * s };
  }

  function boundsOf(points) {
    var b = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    points.forEach(function (p) {
      if (p.x < b.minX) b.minX = p.x;
      if (p.y < b.minY) b.minY = p.y;
      if (p.x > b.maxX) b.maxX = p.x;
      if (p.y > b.maxY) b.maxY = p.y;
    });
    return b;
  }

  // Khung nhìn bao trọn bounds (thêm lề), kéo giãn cho đúng tỉ lệ khung sân khấu, giữ nguyên tâm
  // top: phần chiều cao (0–0.6) phía trên dành cho caption; nội dung được đặt gọn trong phần còn lại
  function fitViewBox(bounds, aspect, pad, top) {
    if (pad === undefined) pad = 0.12;
    top = top > 0 && top < 0.6 ? top : 0;
    var w = bounds.maxX - bounds.minX;
    var h = bounds.maxY - bounds.minY;
    var m = Math.max(w, h) * pad;
    w += 2 * m;
    h += 2 * m;
    var cx = (bounds.minX + bounds.maxX) / 2;
    var cy = (bounds.minY + bounds.maxY) / 2;
    if (aspect > 0) {
      var avail = aspect / (1 - top);
      if (w / h < avail) w = h * avail;
      else h = w / avail;
    }
    var full = h / (1 - top);
    return { x: cx - w / 2, y: cy - h / 2 - (full - h), w: w, h: full };
  }

  // Giá trị hợp lệ của một điều khiển: giữ giá trị hiện tại nếu hợp lệ, nếu không thì về mặc định.
  // (Trạng thái điều khiển dùng chung cả bài, nên hai bước có thể trùng key.)
  function controlValue(c, cur) {
    function optVal(o) {
      return o && typeof o === "object" ? o.value : o;
    }
    var opts = (c.options || []).map(optVal);
    var valid;
    if (c.type === "toggle") valid = typeof cur === "boolean";
    else if (c.type === "range") {
      var lo = c.min || 0,
        hi = c.max === undefined ? 1 : c.max;
      valid = typeof cur === "number" && isFinite(cur) && cur >= lo && cur <= hi;
    } else valid = opts.indexOf(cur) >= 0;
    if (valid) return cur;
    if (c.value !== undefined) return c.value;
    if (c.type === "toggle") return false;
    if (c.type === "range") return c.min || 0;
    return opts[0];
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpBox(a, b, t) {
    return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) };
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  // Các hành động đã bắt đầu tại thời điểm tMs, kèm tiến độ p ∈ [0,1]
  function timelineAt(actions, tMs, loop, gap) {
    if (gap === undefined) gap = 600;
    var t = tMs;
    if (loop && actions.length) {
      var end = 0;
      actions.forEach(function (a) {
        end = Math.max(end, (a.at || 0) + (a.dur || 0));
      });
      var period = end + gap;
      if (period > 0) t = tMs % period;
    }
    var out = [];
    actions.forEach(function (a) {
      var at = a.at || 0;
      if (t < at) return;
      var dur = a.dur || 0;
      out.push({ action: a, p: dur > 0 ? clamp01((t - at) / dur) : 1 });
    });
    return out;
  }

  // "#buoc-3" -> 2 (chỉ số 0), kẹp vào [0, count-1]; rác -> 0
  function parseStepHash(hash, count) {
    var m = /^#buoc-(\d+)$/.exec(hash || "");
    if (!m || count < 1) return 0;
    var i = parseInt(m[1], 10) - 1;
    if (i < 0) return 0;
    if (i > count - 1) return count - 1;
    return i;
  }

  function stepHash(index) {
    return "#buoc-" + (index + 1);
  }

  // Trạng thái cộng dồn show/hide/set từ bước 0 tới index (highlight không cộng dồn)
  function foldSteps(steps, index) {
    var visible = {};
    var props = {};
    for (var i = 0; i <= index && i < steps.length; i++) {
      var s = steps[i] || {};
      (s.show || []).forEach(function (id) {
        visible[id] = true;
      });
      (s.hide || []).forEach(function (id) {
        visible[id] = false;
      });
      var set = s.set || {};
      Object.keys(set).forEach(function (id) {
        props[id] = Object.assign({}, props[id] || {}, set[id]);
      });
    }
    return { visible: visible, props: props };
  }

  function emptyState() {
    return { last: null, lessons: {} };
  }

  // Tiến độ học lưu trong localStorage; mọi lỗi lưu trữ đều bị nuốt (ẩn danh, quota…)
  function createProgressStore(storage, key) {
    key = key || STORE_KEY;

    function read() {
      if (!storage) return emptyState();
      try {
        var raw = storage.getItem(key);
        if (!raw) return emptyState();
        var v = JSON.parse(raw);
        if (!v || typeof v !== "object" || typeof v.lessons !== "object" || !v.lessons) return emptyState();
        return { last: typeof v.last === "string" ? v.last : null, lessons: v.lessons };
      } catch (e) {
        return emptyState();
      }
    }

    function write(state) {
      if (!storage) return;
      try {
        storage.setItem(key, JSON.stringify(state));
      } catch (e) {
        /* bị chặn lưu trữ: bỏ qua */
      }
    }

    function entry(state, slug) {
      var e = state.lessons[slug];
      if (!e || typeof e !== "object") e = state.lessons[slug] = { seen: [], done: false };
      if (!Array.isArray(e.seen)) e.seen = [];
      e.done = !!e.done;
      return e;
    }

    return {
      read: read,
      lesson: function (slug) {
        var e = read().lessons[slug];
        if (!e || typeof e !== "object") return { seen: [], done: false };
        return { seen: Array.isArray(e.seen) ? e.seen.slice() : [], done: !!e.done };
      },
      markSeen: function (slug, i) {
        var st = read();
        var e = entry(st, slug);
        if (e.seen.indexOf(i) < 0) {
          e.seen.push(i);
          e.seen.sort(function (a, b) {
            return a - b;
          });
        }
        write(st);
      },
      markDone: function (slug) {
        var st = read();
        entry(st, slug).done = true;
        write(st);
      },
      setLast: function (slug) {
        var st = read();
        st.last = slug;
        write(st);
      },
    };
  }

  // Bài mà nút trên bản đồ khóa học nên mở: bài đang học dở (last) nếu chưa xong,
  // nếu không thì bài đã phát hành đầu tiên chưa xong; tất cả đã xong → null (không hiện nút).
  // slugs: các bài đã phát hành theo thứ tự; state: { last, lessons } đọc từ localStorage.
  function continueTarget(slugs, state) {
    var lessons = (state && state.lessons) || {};
    function entry(slug) {
      var e = lessons[slug];
      return e && typeof e === "object" ? e : {};
    }
    function isDone(slug) {
      return entry(slug).done === true;
    }
    function started(slug) {
      var seen = entry(slug).seen;
      return Array.isArray(seen) && seen.length > 0;
    }
    var i = state ? slugs.indexOf(state.last) : -1;
    if (i >= 0 && !isDone(slugs[i])) return { index: i, kind: "continue" };
    for (var k = 0; k < slugs.length; k++) {
      if (!isDone(slugs[k])) return { index: k, kind: started(slugs[k]) ? "continue" : "start" };
    }
    return null;
  }

  // Dòng tiến độ trên bản đồ khóa học. Khi còn bài chưa phát hành thì nói rõ "đã phát hành" và tổng
  // số bài cả khóa; khi đã phát hành đủ thì hai số trùng nhau, chỉ cần "X/N bài".
  function progressText(done, released, total) {
    if (released < total) return "Đã hoàn thành " + done + "/" + released + " bài đã phát hành · " + total + " bài cả khóa";
    return "Đã hoàn thành " + done + "/" + total + " bài";
  }

  // Chiều cao khung bài học trên desktop (px). Ưu tiên vừa trọn màn hình bên dưới tiêu đề trang
  // (viewH − top − margin); nếu chỗ đó thấp hơn opts.min thì cao bằng một màn hình dưới header dính
  // (người đọc cuộn qua tiêu đề một lần là thấy trọn). Luôn ≤ opts.max. Dữ liệu vô nghĩa → null.
  function appHeight(viewH, top, headerH, opts) {
    if (!(viewH > 0) || !(top >= 0) || !(headerH >= 0)) return null;
    var margin = opts.margin || 0;
    var fit = viewH - top - margin;
    var h = fit >= opts.min ? fit : viewH - headerH - margin;
    return Math.round(Math.min(opts.max, h));
  }

  return {
    S: S,
    appHeight: appHeight,
    progressText: progressText,
    continueTarget: continueTarget,
    iso: iso,
    boundsOf: boundsOf,
    fitViewBox: fitViewBox,
    controlValue: controlValue,
    lerpBox: lerpBox,
    easeInOutCubic: easeInOutCubic,
    timelineAt: timelineAt,
    parseStepHash: parseStepHash,
    stepHash: stepHash,
    foldSteps: foldSteps,
    createProgressStore: createProgressStore,
  };
});
