// Thư viện hình khối isometric cho engine Mô phỏng.
// Mỗi hình vẽ tại gốc tọa độ cục bộ và trả về { g, floor?, label? }:
//   g     -> lớp "scene" (vật thể)
//   floor -> lớp "floor" (bóng đổ, đường nối, nhãn sàn)
//   label -> lớp "labels" (nhãn chữ luôn nằm trên cùng)
// Màu lấy từ biến CSS theo lớp tone-<tên> (xem docs/stylesheets/sim.css).
(function () {
  "use strict";
  var C = window.SimCore;
  var NS = "http://www.w3.org/2000/svg";
  var S = C.S;
  var COS30 = Math.cos(Math.PI / 6);
  var registry = {};

  function el(tag, attrs, children) {
    var n = document.createElementNS(NS, tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach(function (c) {
      if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }

  function P(x, y, z) {
    return C.iso(x, y, z || 0);
  }

  function poly(points, cls) {
    return el("polygon", {
      points: points
        .map(function (p) {
          return p.x.toFixed(2) + "," + p.y.toFixed(2);
        })
        .join(" "),
      class: cls,
    });
  }

  function r2(n) {
    return Math.round(n * 100) / 100;
  }

  // Ma trận đặt chữ nằm trên một mặt: "top" (mặt trên/sàn), "left" (mặt y = hằng), "right" (mặt x = hằng)
  function faceMatrix(face, at) {
    var o = at;
    if (face === "left") return "matrix(" + r2(COS30) + ",0.5,0,1," + r2(o.x) + "," + r2(o.y) + ")";
    if (face === "right") return "matrix(" + r2(COS30) + ",-0.5,0,1," + r2(o.x) + "," + r2(o.y) + ")";
    return "matrix(" + r2(COS30) + ",0.5," + r2(-COS30) + ",0.5," + r2(o.x) + "," + r2(o.y) + ")";
  }

  function faceText(face, at, text, opts) {
    opts = opts || {};
    return el(
      "text",
      {
        class: "sh-text " + (opts.cls || ""),
        transform: faceMatrix(face, at),
        "text-anchor": opts.anchor || "middle",
        "dominant-baseline": "central",
        "font-size": opts.size || 13,
        "font-weight": opts.weight || 700,
      },
      [String(text)]
    );
  }

  // Nhãn chữ thẳng (không nghiêng) có nền bo tròn, đặt phía trên vật
  function tag(text, x, y, opts) {
    opts = opts || {};
    var size = opts.size || 12;
    var lines = String(text).split("\n");
    var longest = lines.reduce(function (m, l) {
      return Math.max(m, l.length);
    }, 0);
    var w = Math.max(28, longest * size * 0.58 + 16);
    var lh = size * 1.3;
    var h = lines.length * lh + 8;
    var g = el("g", { class: "sh-tag " + (opts.cls || ""), transform: "translate(" + r2(x) + " " + r2(y) + ")" });
    g.appendChild(el("rect", { x: r2(-w / 2), y: r2(-h), width: r2(w), height: r2(h), rx: 7 }));
    lines.forEach(function (l, i) {
      g.appendChild(
        el("text", { x: 0, y: r2(-h + 4 + lh * (i + 0.5)), "text-anchor": "middle", "dominant-baseline": "central", "font-size": size }, [l])
      );
    });
    return g;
  }

  function shadowDiamond(w, d, spread) {
    spread = spread || 0.25;
    var hw = w / 2 + spread;
    var hd = d / 2 + spread;
    return el("g", { class: "sh-shadow" }, [poly([P(-hw, -hd), P(hw, -hd), P(hw, hd), P(-hw, hd)], "")]);
  }

  // Hộp chữ nhật: 3 mặt nhìn thấy (trên, trái = mặt y = +d/2, phải = mặt x = +w/2)
  function boxFaces(w, d, h, z0, extraCls) {
    z0 = z0 || 0;
    var x0 = -w / 2,
      x1 = w / 2,
      y0 = -d / 2,
      y1 = d / 2,
      zt = z0 + h;
    var g = el("g", { class: "sh-box " + (extraCls || "") });
    g.appendChild(poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, zt), P(x0, y1, zt)], "sh-left"));
    g.appendChild(poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, zt), P(x1, y0, zt)], "sh-right"));
    g.appendChild(poly([P(x0, y0, zt), P(x1, y0, zt), P(x1, y1, zt), P(x0, y1, zt)], "sh-top"));
    return g;
  }

  function group(tone, extra) {
    return el("g", { class: "tone-" + (tone || "paper") + (extra ? " " + extra : "") });
  }

  function withLabel(out, props, topZ) {
    if (props.label) {
      var p = P(0, 0, topZ + 0.25);
      out.label = tag(props.label, p.x, p.y, { cls: "tone-" + (props.labelTone || props.tone || "paper") });
    }
    return out;
  }

  function define(name, fn) {
    registry[name] = fn;
  }

  function draw(name, props, ctx) {
    var fn = registry[name];
    if (!fn) throw new Error("Không có hình khối: " + name);
    return fn(props || {}, ctx || { iso: C.iso, el: el, S: S });
  }

  // ---------- Bộ cơ bản ----------

  define("box", function (p) {
    var w = p.w || 2,
      d = p.d || 2,
      h = p.h === undefined ? 1 : p.h;
    var g = group(p.tone);
    g.appendChild(boxFaces(w, d, h));
    if (p.top) g.appendChild(faceText("top", P(0, 0, h), p.top, { size: p.topSize || 15 }));
    if (p.sideLabel) g.appendChild(faceText("left", P(0, d / 2, h / 2), p.sideLabel, { size: p.sideSize || 11 }));
    return withLabel({ g: g, floor: shadowDiamond(w, d) }, p, h);
  });

  define("slab", function (p) {
    var w = p.w || 4,
      d = p.d || 3,
      h = p.h === undefined ? 0.4 : p.h;
    var g = group(p.tone || "paper", "sh-slab");
    g.appendChild(boxFaces(w, d, h));
    if (p.sideLabel) g.appendChild(faceText("left", P(0, d / 2, h / 2), p.sideLabel, { size: p.sideSize || 11 }));
    if (p.top) g.appendChild(faceText("top", P(0, d / 2 - 0.45, h), p.top, { size: p.topSize || 13 }));
    return withLabel({ g: g, floor: shadowDiamond(w, d, 0.35) }, p, h);
  });

  define("label", function (p) {
    var g = group(p.tone || "paper", "sh-floor-label");
    g.appendChild(faceText(p.face || "top", P(0, 0, p.z || 0), p.text || "", { size: p.size || 13, weight: p.weight || 700 }));
    return { g: el("g"), floor: g };
  });

  // Đường nối giữa hai điểm lưới; route "xy" đi theo trục x rồi y, "yx" ngược lại, "direct" thẳng
  define("link", function (p) {
    var a = p.from || [0, 0, 0],
      b = p.to || [1, 0, 0];
    var pts;
    if (p.route === "direct") pts = [a, b];
    else if (p.route === "yx") pts = [a, [a[0], b[1], a[2]], b];
    else pts = [a, [b[0], a[1], a[2]], b];
    var d = pts
      .map(function (q, i) {
        var s = P(q[0], q[1], q[2] || 0);
        return (i ? "L" : "M") + r2(s.x) + " " + r2(s.y);
      })
      .join(" ");
    var g = group(p.tone || "indigo", "sh-link" + (p.flow ? " is-flow" : "") + (p.dashed ? " is-dashed" : ""));
    g.appendChild(el("path", { d: d, class: "sh-link-base" }));
    g.appendChild(el("path", { d: d, class: "sh-link-core" }));
    if (p.arrow) {
      var e = P(b[0], b[1], b[2] || 0);
      var f = P(pts[pts.length - 2][0], pts[pts.length - 2][1], pts[pts.length - 2][2] || 0);
      var ang = (Math.atan2(e.y - f.y, e.x - f.x) * 180) / Math.PI;
      g.appendChild(el("path", { d: "M0 0 L-11 -6 L-11 6 Z", class: "sh-arrow", transform: "translate(" + r2(e.x) + " " + r2(e.y) + ") rotate(" + r2(ang) + ")" }));
    }
    var out = { g: el("g"), floor: g };
    if (p.label) {
      var mid = pts[Math.floor(pts.length / 2)];
      var m = P(mid[0], mid[1], (mid[2] || 0) + 0.2);
      out.label = tag(p.label, m.x, m.y, { size: 11, cls: "tone-" + (p.tone || "indigo") + " sh-tag-soft" });
    }
    return out;
  });

  define("packet", function (p) {
    var s = p.size || 0.55;
    var g = group(p.tone || "violet", "sh-packet");
    g.appendChild(boxFaces(s, s, s * 0.7));
    var out = { g: g, floor: shadowDiamond(s, s, 0.08) };
    if (p.text) {
      var t = P(0, 0, s * 0.7 + 0.25);
      out.label = tag(p.text, t.x, t.y, { size: 11, cls: "tone-" + (p.tone || "violet") });
    }
    return out;
  });

  define("bubble", function (p) {
    var g = el("g");
    var t = P(0, 0, p.z || 0);
    var b = tag(p.text || "", t.x, t.y - 8, { size: p.size || 12, cls: "sh-bubble tone-" + (p.tone || "paper") });
    b.appendChild(el("path", { d: "M-6 -0.5 L0 8 L6 -0.5 Z", class: "sh-bubble-tail" }));
    return { g: g, label: b };
  });

  // Bảng dựng đứng (mặt y = hằng) có tiêu đề và vài dòng chữ — dùng để hiện JSON/mã ngắn trong cảnh
  define("panel", function (p) {
    var w = p.w || 3,
      h = p.h || 2;
    var g = group(p.tone || "paper", "sh-panel");
    g.appendChild(boxFaces(w, 0.12, h, 0.05));
    var lines = p.lines || [];
    var size = p.size || 10;
    var y0 = h - 0.3;
    if (p.title) {
      g.appendChild(faceText("left", P(-w / 2 + 0.2, 0.06, y0 + 0.05), p.title, { size: size + 1, anchor: "start", cls: "sh-panel-title" }));
      y0 -= 0.38;
    }
    lines.forEach(function (l, i) {
      g.appendChild(faceText("left", P(-w / 2 + 0.2, 0.06, y0 - i * 0.3), l, { size: size, anchor: "start", weight: 500, cls: "sh-mono" }));
    });
    return withLabel({ g: g, floor: shadowDiamond(w, 0.4, 0.15) }, p, h + 0.05);
  });

  // Thẻ chữ đứng thẳng theo màn hình (không nghiêng theo mặt iso): đáy thẻ đặt tại điểm neo.
  // Dùng cho đoạn chữ dài hoặc JSON/mã cần đọc được; props: title, lines[], mono, size, tone, z,
  // anchor ("start" = mép trái thẻ đặt tại điểm neo, mặc định căn giữa)
  define("note", function (p) {
    var t = P(0, 0, p.z || 0);
    var size = p.size || 11;
    var rows = (p.title ? [p.title] : []).concat(p.lines || []);
    var longest = rows.reduce(function (m, l) {
      return Math.max(m, String(l).length);
    }, 0);
    var w = Math.max(90, longest * size * (p.mono ? 0.62 : 0.56) + 24);
    var lh = size * 1.5;
    var h = rows.length * lh + 12;
    var x0 = p.anchor === "start" ? t.x : t.x - w / 2;
    var g = el("g", { class: "sh-tag sh-note tone-" + (p.tone || "paper"), transform: "translate(" + r2(x0) + " " + r2(t.y - h) + ")" });
    g.appendChild(el("rect", { x: 0, y: 0, width: r2(w), height: r2(h), rx: 8 }));
    rows.forEach(function (l, i) {
      var isTitle = p.title && i === 0;
      g.appendChild(
        el("text", { x: 12, y: r2(6 + lh * (i + 0.5)), "dominant-baseline": "central", "font-size": size, class: isTitle ? "sh-note-title" : p.mono ? "sh-mono" : "" }, [String(l)])
      );
    });
    return { g: el("g"), label: g };
  });

  // ---------- Bộ chủ đề đợt 1 (CS329Z chương 1–2) ----------

  define("chip", function (p) {
    var w = p.w || 2.2;
    var g = group("ink", "sh-chip");
    var n = 6;
    for (var i = 0; i < n; i++) {
      var t = -w / 2 + ((i + 0.5) * w) / n;
      g.appendChild(poly([P(t - 0.06, w / 2, 0), P(t + 0.06, w / 2, 0), P(t + 0.06, w / 2 + 0.22, 0.05), P(t - 0.06, w / 2 + 0.22, 0.05)], "sh-pin"));
      g.appendChild(poly([P(w / 2, t - 0.06, 0), P(w / 2, t + 0.06, 0), P(w / 2 + 0.22, t + 0.06, 0.05), P(w / 2 + 0.22, t - 0.06, 0.05)], "sh-pin"));
    }
    g.appendChild(boxFaces(w, w, 0.3, 0.05));
    var inner = group(p.tone || "indigo");
    inner.appendChild(boxFaces(w * 0.62, w * 0.62, 0.08, 0.35));
    inner.appendChild(faceText("top", P(0, 0, 0.43), p.top || "LLM", { size: p.topSize || 16 }));
    g.appendChild(inner);
    return withLabel({ g: g, floor: shadowDiamond(w + 0.4, w + 0.4) }, p, 0.45);
  });

  define("doc", function (p) {
    var n = p.pages || 3,
      w = p.w || 1.3,
      d = p.d || 1.7;
    var g = group(p.tone || "paper", "sh-doc");
    for (var i = 0; i < n; i++) {
      var off = (n - 1 - i) * 0.08;
      var page = boxFaces(w, d, 0.05, i * 0.1);
      page.setAttribute("transform", "translate(" + r2(P(off, -off).x) + " " + r2(P(off, -off).y) + ")");
      g.appendChild(page);
    }
    var zt = (n - 1) * 0.1 + 0.05;
    var lines = p.lines === undefined ? 4 : p.lines;
    for (var k = 0; k < lines; k++) {
      var yy = -d / 2 + 0.35 + k * 0.3;
      var len = k === lines - 1 ? 0.45 : 0.85;
      var a = P(-w / 2 + 0.2, yy, zt),
        b = P(-w / 2 + 0.2 + len, yy, zt);
      g.appendChild(el("line", { x1: r2(a.x), y1: r2(a.y), x2: r2(b.x), y2: r2(b.y), class: "sh-doc-line" }));
    }
    if (p.mark) g.appendChild(faceText("top", P(0.25, d / 2 - 0.3, zt), p.mark, { size: 10 }));
    return withLabel({ g: g, floor: shadowDiamond(w, d, 0.12) }, p, zt);
  });

  function cylinderParts(r, h, z0) {
    var rx = r * Math.SQRT2 * COS30 * S;
    var ry = r * Math.SQRT2 * 0.5 * S;
    var b = P(0, 0, z0),
      t = P(0, 0, z0 + h);
    var side =
      "M" + r2(b.x - rx) + " " + r2(t.y) +
      " L" + r2(b.x - rx) + " " + r2(b.y) +
      " A" + r2(rx) + " " + r2(ry) + " 0 0 0 " + r2(b.x + rx) + " " + r2(b.y) +
      " L" + r2(b.x + rx) + " " + r2(t.y) + " Z";
    return { rx: rx, ry: ry, b: b, t: t, side: side };
  }

  define("cylinder", function (p) {
    var r = p.r || 0.8,
      h = p.h || 1.2;
    var g = group(p.tone || "indigo", "sh-cyl");
    var c = cylinderParts(r, h, 0);
    g.appendChild(el("path", { d: c.side, class: "sh-left" }));
    var bands = p.bands === undefined ? 2 : p.bands;
    for (var i = 1; i <= bands; i++) {
      var yb = c.b.y + ((c.t.y - c.b.y) * i) / (bands + 1);
      g.appendChild(el("path", { d: "M" + r2(-c.rx) + " " + r2(yb) + " A" + r2(c.rx) + " " + r2(c.ry) + " 0 0 0 " + r2(c.rx) + " " + r2(yb), class: "sh-band" }));
    }
    g.appendChild(el("ellipse", { cx: 0, cy: r2(c.t.y), rx: r2(c.rx), ry: r2(c.ry), class: "sh-top" }));
    var out = { g: g, floor: el("g", { class: "sh-shadow" }, [el("ellipse", { cx: 0, cy: 0, rx: r2(c.rx + 8), ry: r2(c.ry + 5) })]) };
    return withLabel(out, p, h);
  });

  define("server", function (p) {
    var u = p.units || 3,
      w = p.w || 1.5,
      uh = 0.5;
    var g = group(p.tone || "slate", "sh-server");
    for (var i = 0; i < u; i++) {
      g.appendChild(boxFaces(w, w, uh - 0.04, i * uh));
      var led = P(w / 2, -w / 2 + 0.3, i * uh + uh / 2);
      g.appendChild(el("circle", { cx: r2(led.x), cy: r2(led.y), r: 2.6, class: "sh-led" + (p.alert === i ? " is-alert" : "") }));
      var a = P(-w / 2 + 0.2, w / 2, i * uh + uh / 2),
        b = P(w / 2 - 0.5, w / 2, i * uh + uh / 2);
      g.appendChild(el("line", { x1: r2(a.x), y1: r2(a.y), x2: r2(b.x), y2: r2(b.y), class: "sh-slot" }));
    }
    return withLabel({ g: g, floor: shadowDiamond(w, w) }, p, u * uh);
  });

  define("person", function (p) {
    var g = group(p.tone || "violet", "sh-person");
    var c = cylinderParts(0.38, 0.75, 0);
    g.appendChild(el("path", { d: c.side, class: "sh-left" }));
    g.appendChild(el("ellipse", { cx: 0, cy: r2(c.t.y), rx: r2(c.rx), ry: r2(c.ry), class: "sh-top" }));
    var head = P(0, 0, 1.12);
    g.appendChild(el("circle", { cx: r2(head.x), cy: r2(head.y), r: 11, class: "sh-head" }));
    var out = { g: g, floor: el("g", { class: "sh-shadow" }, [el("ellipse", { cx: 0, cy: 0, rx: r2(c.rx + 6), ry: r2(c.ry + 4) })]) };
    return withLabel(out, p, 1.45);
  });

  define("toolbox", function (p) {
    var w = p.w || 1.7,
      d = p.d || 1.0,
      h = 0.75;
    var g = group(p.tone || "amber", "sh-toolbox");
    g.appendChild(boxFaces(w, d, h));
    var a = P(-0.35, 0, h),
      b = P(0.35, 0, h),
      top = P(0, 0, h + 0.45);
    g.appendChild(el("path", { d: "M" + r2(a.x) + " " + r2(a.y) + " Q" + r2(top.x) + " " + r2(top.y - 14) + " " + r2(b.x) + " " + r2(b.y), class: "sh-handle" }));
    if (p.icon) g.appendChild(faceText("left", P(0, d / 2, h / 2), p.icon, { size: 13 }));
    return withLabel({ g: g, floor: shadowDiamond(w, d) }, p, h + 0.4);
  });

  // Dãy cột: values (số), labels (chữ dưới chân cột), highlight (chỉ số cột nổi bật)
  define("bars", function (p) {
    var vals = p.values || [];
    var max = p.max || Math.max.apply(null, vals.concat([1e-9]));
    var maxH = p.maxH || 3;
    var gap = p.gap || 0.95,
      bw = p.bw || 0.6;
    var g = group(p.tone || "indigo", "sh-bars");
    var floor = el("g");
    var label = el("g");
    var x0 = (-(vals.length - 1) * gap) / 2;
    vals.forEach(function (v, i) {
      var h = Math.max(0.04, (v / max) * maxH);
      var bar = boxFaces(bw, bw, h, 0, i === p.highlight ? "tone-" + (p.hlTone || "pink") : "");
      bar.setAttribute("transform", "translate(" + r2(P(x0 + i * gap, 0).x) + " " + r2(P(x0 + i * gap, 0).y) + ")");
      g.appendChild(bar);
      if (p.labels && p.labels[i] !== undefined) {
        floor.appendChild(faceText("top", P(x0 + i * gap, bw / 2 + 0.45, 0), p.labels[i], { size: p.labelSize || 11, cls: "sh-bars-label" }));
      }
      if (p.showValues) {
        var tp = P(x0 + i * gap, 0, h + 0.15);
        label.appendChild(tag(p.format ? p.format(v) : String(v), tp.x, tp.y, { size: 10, cls: "sh-tag-soft tone-" + (i === p.highlight ? p.hlTone || "pink" : p.tone || "indigo") }));
      }
    });
    return { g: g, floor: floor, label: label };
  });

  // Hàng token: items (chữ), mask (true = bị che/không hợp lệ), active (chỉ số token đang sinh)
  define("tokens", function (p) {
    var items = p.items || [];
    var gap = p.gap || 1.15;
    var g = group(p.tone || "paper", "sh-tokens");
    var label = el("g");
    var x0 = (-(items.length - 1) * gap) / 2;
    items.forEach(function (t, i) {
      var masked = p.mask && p.mask[i];
      var cls = masked ? "tone-slate is-masked" : i === p.active ? "tone-" + (p.activeTone || "violet") : "";
      var b = boxFaces(0.9, 0.7, 0.32, 0, cls);
      var off = P(x0 + i * gap, 0);
      b.setAttribute("transform", "translate(" + r2(off.x) + " " + r2(off.y) + ")");
      g.appendChild(b);
      var tp = P(x0 + i * gap, 0, 0.32);
      label.appendChild(
        el("text", { x: r2(tp.x), y: r2(tp.y - 2), "text-anchor": "middle", class: "sh-token-text" + (masked ? " is-masked" : ""), "font-size": p.size || 12 }, [String(t)])
      );
    });
    return { g: g, label: label };
  });

  // Một tầng đồ thị (dùng xếp chồng cho HNSW): nodes [[x,y]], edges [[i,j]], path [chỉ số nút theo thứ tự đi]
  define("graphLayer", function (p) {
    var sz = p.size || [6, 4];
    var g = group(p.tone || "indigo", "sh-graph");
    var plate = boxFaces(sz[0], sz[1], 0.06, 0, "sh-plate");
    g.appendChild(plate);
    var nodes = p.nodes || [];
    var onPath = {};
    (p.path || []).forEach(function (n, i) {
      onPath[n] = i + 1;
    });
    var pathEdges = {};
    for (var k = 1; k < (p.path || []).length; k++) {
      pathEdges[p.path[k - 1] + "-" + p.path[k]] = pathEdges[p.path[k] + "-" + p.path[k - 1]] = true;
    }
    (p.edges || []).forEach(function (e) {
      var a = P(nodes[e[0]][0], nodes[e[0]][1], 0.06),
        b = P(nodes[e[1]][0], nodes[e[1]][1], 0.06);
      g.appendChild(el("line", { x1: r2(a.x), y1: r2(a.y), x2: r2(b.x), y2: r2(b.y), class: "sh-edge" + (pathEdges[e[0] + "-" + e[1]] ? " is-path" : "") }));
    });
    nodes.forEach(function (n, i) {
      var c = P(n[0], n[1], 0.06);
      var cls = "sh-node" + (onPath[i] ? " is-path" : "") + (i === p.target ? " is-target" : "") + (i === p.entry ? " is-entry" : "");
      g.appendChild(el("ellipse", { cx: r2(c.x), cy: r2(c.y), rx: 7, ry: 4.2, class: cls }));
    });
    var out = { g: g, floor: shadowDiamond(sz[0], sz[1], 0.2) };
    if (p.sideLabel) g.appendChild(faceText("left", P(0, sz[1] / 2, 0.03), p.sideLabel, { size: 10 }));
    return withLabel(out, p, 0.2);
  });

  // Đám điểm vector trên một tấm nền: points [[x,y]], highlight [chỉ số], query [x,y] (điểm truy vấn)
  define("dots", function (p) {
    var sz = p.size || [5, 4];
    var g = group(p.tone || "indigo", "sh-dots");
    g.appendChild(boxFaces(sz[0], sz[1], 0.06, 0, "sh-plate"));
    var hl = {};
    (p.highlight || []).forEach(function (i) {
      hl[i] = true;
    });
    (p.points || []).forEach(function (pt, i) {
      var c = P(pt[0], pt[1], 0.2);
      g.appendChild(el("circle", { cx: r2(c.x), cy: r2(c.y), r: hl[i] ? 6.5 : 4.5, class: "sh-dot" + (hl[i] ? " is-hl" : "") }));
    });
    if (p.query) {
      var q = P(p.query[0], p.query[1], 0.2);
      g.appendChild(el("circle", { cx: r2(q.x), cy: r2(q.y), r: 7, class: "sh-dot is-query" }));
      if (p.radius) {
        var rr = p.radius * Math.SQRT2 * COS30 * S;
        g.appendChild(el("ellipse", { cx: r2(q.x), cy: r2(q.y), rx: r2(rr), ry: r2(rr * 0.577), class: "sh-radius" }));
      }
    }
    return withLabel({ g: g, floor: shadowDiamond(sz[0], sz[1], 0.2) }, p, 0.3);
  });

  window.SimShapes = {
    define: define,
    draw: draw,
    el: el,
    tag: tag,
    names: function () {
      return Object.keys(registry);
    },
  };
})();
