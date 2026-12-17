// Cảnh bài 2 · LLM cho người xây agent (CS329Z, bài giảng 2)
(function () {
  // Phân phối token tiếp theo sau "The class was about" (10 ứng viên đầu, theo bài giảng)
  var WORDS = ["to", "as", "the", "a", "two", "how", "getting", "three", "time", "“"];
  var PROBS = [0.3171, 0.0491, 0.036, 0.033, 0.0147, 0.0124, 0.0101, 0.01, 0.0091, 0.0081];

  function decode(T, topP) {
    var w = PROBS.map(function (p) {
      return Math.pow(p, 1 / T);
    });
    var sum = w.reduce(function (a, b) {
      return a + b;
    }, 0);
    w = w.map(function (v) {
      return v / sum;
    });
    var cum = 0,
      kept = [];
    w.forEach(function (v, i) {
      kept[i] = cum < topP - 1e-9;
      cum += v;
    });
    var ks = 0;
    w.forEach(function (v, i) {
      if (kept[i]) ks += v;
    });
    return w.map(function (v, i) {
      return kept[i] ? v / ks : 0;
    });
  }

  function pct(v) {
    return (v * 100).toFixed(v < 0.1 ? 1 : 0).replace(".", ",") + "%";
  }

  // Lưới tam giác của attention có mặt nạ nhân quả: hàng i (truy vấn) nhìn các cột j ≤ i (khóa)
  var NMAX = 12,
    SP = 0.42;
  function causalGrid(n) {
    var pts = [],
      off = ((NMAX - 1) * SP) / 2;
    for (var i = 0; i < n; i++) for (var j = 0; j <= i; j++) pts.push([j * SP - off, i * SP - off]);
    return pts;
  }

  var R1 = ["dist", "prompt"];
  var TR = ["prompt", "emb", "blk1", "blk2", "blk3", "head"];
  var AT = ["grid", "kvc", "state"];
  var TRAIN = ["st1", "st2", "st3", "st4", "d1", "d2", "d3", "d4", "mdl"];
  var DEC = ["llm2", "pTok", "cache"];
  var EFF = ["trace", "effBars"];
  var JS = ["sig", "cand"];
  var CTX = ["ctxBase", "cx1", "cx2", "cx3", "cx4", "cx5", "cx6", "limit"];
  var SUM = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var EMPTY7 = ["·", "·", "·", "·", "·", "·", "·"];

  Sim.register("cs329z/llm-cho-nguoi-xay-agent", {
    entities: [
      // --- Vùng 1: phân phối token ---
      { id: "dist", shape: "bars", at: [0, 0, 0], hidden: true, name: "Phân phối token tiếp theo", props: { values: PROBS, labels: WORDS, maxH: 3, highlight: 0, tone: "indigo", hlTone: "pink" }, info: "Xác suất của 10 token có khả năng nhất sau \"The class was about\" (số liệu trong bài giảng). Cột hồng: token được chọn." },
      { id: "prompt", shape: "tokens", at: [-0.5, 3.2, 0], hidden: true, name: "Ngữ cảnh", props: { items: ["The", "class", "was", "about", "?"], mask: [false, false, false, false, true] }, info: "Các token đã có trong ngữ cảnh; mô hình dự đoán token kế tiếp." },

      // --- Vùng 1b: transformer ---
      { id: "emb", shape: "slab", at: [-0.5, 1.5, 0], hidden: true, name: "Embedding", props: { w: 4.8, d: 0.9, h: 0.25, tone: "indigo", sideLabel: "embedding + vị trí", sideSize: 10 }, info: "Mỗi token thành một vector; cộng thêm embedding vị trí để mô hình biết thứ tự." },
      { id: "blk1", shape: "slab", at: [-0.5, -0.7, 0], hidden: true, name: "Khối Transformer", props: { w: 4.8, d: 2, h: 0.4, tone: "violet" }, info: "Mỗi khối: LayerNorm → attention nhiều đầu có mặt nạ nhân quả → cộng dư; rồi LayerNorm → mạng truyền thẳng → cộng dư." },
      { id: "blk2", shape: "slab", at: [-0.5, -0.7, 0.5], hidden: true, name: "Khối Transformer", props: { w: 4.8, d: 2, h: 0.4, tone: "violet" }, info: "Các khối giống nhau xếp chồng N lần." },
      { id: "blk3", shape: "slab", at: [-0.5, -0.7, 1.0], hidden: true, name: "Khối Transformer", props: { w: 4.8, d: 2, h: 0.4, tone: "violet", label: "Khối Transformer × N" }, info: "Các khối giống nhau xếp chồng N lần." },
      { id: "head", shape: "box", at: [-0.5, -4.6, 0], hidden: true, name: "LM head", props: { w: 2.6, d: 1.2, h: 0.5, tone: "pink", label: "LM head → softmax" }, info: "Chiếu vector cuối cùng ra kích thước từ vựng rồi softmax thành phân phối xác suất — tính ở mọi vị trí, điều mà huấn luyện tận dụng." },

      // --- Vùng 2: chi phí attention ---
      { id: "grid", shape: "dots", at: [-1, -9, 0], hidden: true, name: "Ma trận attention", props: { size: [5.4, 5.4], points: causalGrid(8), label: "Full attention: mọi cặp (truy vấn, khóa)" }, info: "Mỗi chấm là một cặp token phải tính điểm attention. Mặt nạ nhân quả bỏ nửa \"tương lai\", nhưng số cặp vẫn tăng theo n²." },
      { id: "kvc", shape: "server", at: [-5, -9, 0], hidden: true, name: "KV cache", props: { units: 3, label: "KV cache" }, info: "Lưu K, V của mọi token trước đó để không phải tính lại — lớn dần theo độ dài ngữ cảnh." },
      { id: "state", shape: "box", at: [3.6, -9, 0], hidden: true, name: "Trạng thái nén", props: { w: 1.3, d: 1.3, h: 1.3, tone: "green", top: "S", label: "Trạng thái S (cỡ cố định)" }, info: "Linear attention: mỗi token mới cập nhật S ← S + kᵀv (có biến thể thêm cơ chế quên). Kết quả của token = q · S." },

      // --- Vùng 3: huấn luyện ---
      { id: "st1", shape: "slab", at: [7, 0, 0], hidden: true, props: { w: 2.2, d: 2.2, h: 0.3, tone: "indigo", sideLabel: "1 · Pre-training" } },
      { id: "st2", shape: "slab", at: [10.4, 0, 0], hidden: true, props: { w: 2.2, d: 2.2, h: 0.3, tone: "violet", sideLabel: "2 · Mid-training" } },
      { id: "st3", shape: "slab", at: [13.8, 0, 0], hidden: true, props: { w: 2.2, d: 2.2, h: 0.3, tone: "pink", sideLabel: "3 · Post-training" } },
      { id: "st4", shape: "slab", at: [17.2, 0, 0], hidden: true, props: { w: 2.2, d: 2.2, h: 0.3, tone: "green", sideLabel: "4 · Cho agent" } },
      { id: "d1", shape: "cylinder", at: [7, 0, 0.3], hidden: true, name: "Dữ liệu web", props: { r: 0.75, h: 1, label: "Web đã lọc" }, info: "Chuỗi xử lý: trích văn bản từ HTML → lọc theo luật → nhận diện ngôn ngữ → lọc chất lượng → khử trùng lặp. Kèm quyết định trộn tỉ lệ các miền dữ liệu." },
      { id: "d2", shape: "doc", at: [10.4, 0, 0.3], hidden: true, name: "Dữ liệu chuyên miền", props: { pages: 3, label: "Thêm toán, code…" }, info: "Đổi tỉ lệ trộn dữ liệu để tập trung hơn vào miền đích (toán, code…)." },
      { id: "d3", shape: "person", at: [13.8, 0, 0.3], hidden: true, name: "Phản hồi", props: { tone: "pink", label: "Chỉ dẫn · sở thích · RLVR" }, info: "Tinh chỉnh theo chỉ dẫn; học từ sở thích của con người; học tăng cường với phần thưởng kiểm chứng được (unit test, chứng minh Lean, so khớp đáp án, trạng thái hệ thống)." },
      { id: "d4", shape: "server", at: [17.2, 0, 0.3], hidden: true, name: "Môi trường cho agent", props: { units: 2, label: "Tác vụ & vết chạy agent" }, info: "Huấn luyện riêng cho agent, ví dụ SWE-smith: tổng hợp quy mô lớn tác vụ và vết chạy cho agent kỹ thuật phần mềm." },
      { id: "mdl", shape: "chip", at: [7, 0, 2.5], hidden: true, name: "Mô hình", props: { w: 1.3, top: "LM", topSize: 12, label: "mô hình" } },

      // --- Vùng 4: prefill / decode ---
      { id: "llm2", shape: "chip", at: [0, 6.6, 0], hidden: true, name: "LLM", props: { w: 1.7, label: "LLM" } },
      { id: "pTok", shape: "tokens", at: [0, 9, 0], hidden: true, name: "Chuỗi token", props: { items: ["The", "class", "was", "about", "·", "·", "·"], mask: [false, false, false, false, true, true, true] } },
      { id: "cache", shape: "tokens", at: [0, 10.8, 0], hidden: true, name: "KV cache", props: { items: EMPTY7, mask: [true, true, true, true, true, true, true], tone: "green" }, info: "Mỗi ô giữ K và V của một token đã xử lý." },
      { id: "bubA", shape: "bubble", at: [4, 4.5, 0], hidden: true, props: { text: "✓ Thêm vào cuối: cache cũ vẫn dùng được", tone: "green", z: 1.2 } },
      { id: "bubB", shape: "bubble", at: [4, 4.5, 0], hidden: true, props: { text: "✗ Chèn vào giữa: từ vị trí đó trở đi phải tính lại", tone: "red", z: 1.2 } },

      // --- Vùng 5: test-time scaling ---
      { id: "trace", shape: "note", at: [-9, -1, 0], hidden: true, name: "Vết suy nghĩ", props: { title: "Suy nghĩ", lines: [], size: 12, tone: "violet" } },
      { id: "effBars", shape: "bars", at: [-7, 4, 0], hidden: true, name: "Số token suy nghĩ", props: { values: [1, 2.2, 5], labels: ["thấp", "vừa", "cao"], gap: 1.4, bw: 0.8, maxH: 2.2, highlight: 0, tone: "slate", hlTone: "violet", label: "Token dành cho suy nghĩ (minh họa)" }, info: "Ví dụ minh họa: nỗ lực cao hơn → vết suy nghĩ dài hơn → tốn token và thời gian hơn." },

      // --- Vùng 6: đầu ra có cấu trúc ---
      { id: "sig", shape: "note", at: [-9, -9, 0], hidden: true, name: "Signature", props: { mono: true, size: 12, tone: "indigo", title: "message → {name, email, intent}", lines: ["message: \"Mình là Lan (lan@vidu.vn).", "          Hẹn gặp thứ Năm nhé?\"", "{\"name\": \"Lan\", \"email\": \"lan@vidu.vn\",", " \"intent\": \"▌"] } },
      { id: "cand", shape: "tokens", at: [-9, -6.3, 0], hidden: true, name: "Token ứng viên", props: { items: ["hẹn gặp", "meeting", "intro", "follow-up", "Sure!", "}"], gap: 1.6, size: 11, active: 0, activeTone: "red" }, info: "Các token ứng viên cho vị trí tiếp theo trong JSON." },

      // --- Vùng 7: context engineering ---
      { id: "ctxBase", shape: "slab", at: [9, 9, 0], hidden: true, name: "Cửa sổ ngữ cảnh", props: { w: 2.8, d: 2.8, h: 0.25, tone: "paper" }, info: "Cửa sổ ngữ cảnh: mọi thứ mô hình nhìn thấy trong một lượt gọi." },
      { id: "cx1", shape: "box", at: [9, 9, 0.25], hidden: true, name: "System prompt", props: { w: 2.4, d: 2.4, h: 0.42, tone: "indigo", sideLabel: "System prompt", sideSize: 10 } },
      { id: "cx2", shape: "box", at: [9, 9, 0.72], hidden: true, name: "Mô tả công cụ", props: { w: 2.4, d: 2.4, h: 0.42, tone: "amber", sideLabel: "Mô tả công cụ", sideSize: 10 } },
      { id: "cx3", shape: "box", at: [9, 9, 1.19], hidden: true, name: "Lịch sử hội thoại", props: { w: 2.4, d: 2.4, h: 0.42, tone: "violet", sideLabel: "Lịch sử hội thoại", sideSize: 10 } },
      { id: "cx4", shape: "box", at: [9, 9, 1.66], hidden: true, name: "Bộ nhớ", props: { w: 2.4, d: 2.4, h: 0.42, tone: "green", sideLabel: "Bộ nhớ truy xuất", sideSize: 10 } },
      { id: "cx5", shape: "box", at: [9, 9, 2.13], hidden: true, name: "Kết quả công cụ", props: { w: 2.4, d: 2.4, h: 0.42, tone: "pink", sideLabel: "Kết quả công cụ", sideSize: 10 } },
      { id: "cx6", shape: "box", at: [9, 9, 2.6], hidden: true, name: "File đính kèm", props: { w: 2.4, d: 2.4, h: 0.42, tone: "paper", sideLabel: "File đính kèm", sideSize: 10 } },
      { id: "limit", shape: "link", at: [0, 0, 0], hidden: true, depth: 100, props: { from: [10.5, 10.6, 2.2], to: [10.5, 6.2, 2.2], route: "direct", dashed: true, tone: "red", label: "ngưỡng hiệu quả" } },

      // --- Tóm tắt ---
      { id: "s1", shape: "box", at: [-5, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "indigo", top: "1", label: "LLM là gì" } },
      { id: "s2", shape: "box", at: [-2.6, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "violet", top: "2", label: "Kiến trúc" } },
      { id: "s3", shape: "box", at: [-0.2, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "pink", top: "3", label: "Huấn luyện" } },
      { id: "s4", shape: "box", at: [2.2, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "amber", top: "4", label: "Suy luận" } },
      { id: "s5", shape: "box", at: [4.6, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "green", top: "5", label: "LLM cho agent" } },
      { id: "s6", shape: "cylinder", at: [7.4, 0, 0], hidden: true, props: { r: 0.8, h: 1, tone: "indigo", label: "Bài 3 · RAG →" } },
    ],

    steps: [
      // 1 · Đoán token tiếp theo
      {
        show: R1,
        camera: { focus: R1 },
        caption: "Sau \"The class was about\": to 31,7% · as 4,9% · the 3,6% · a 3,3% …",
        loop: true,
        timeline: [
          { at: 300, pulse: "dist" },
          { at: 900, from: [-4.3, 0, 3.2], to: [1.8, 3.2, 0.5], lift: 0, text: "to", tone: "pink", dur: 1400 },
          { at: 2350, set: "prompt", props: { items: ["The", "class", "was", "about", "to"], mask: [false, false, false, false, false], active: 4, activeTone: "pink" } },
        ],
      },
      // 2 · Thử tay: giải mã
      {
        camera: { focus: R1 },
        controls: [
          { type: "range", key: "T", label: "Temperature", min: 0.2, max: 2, step: 0.1, value: 1, format: function (v) { return v.toFixed(1).replace(".", ","); } },
          { type: "range", key: "P", label: "Top-p", min: 0.1, max: 1, step: 0.05, value: 1, format: function (v) { return v.toFixed(2).replace(".", ","); } },
        ],
        onChange: function (s, api) {
          var v = decode(s.T, s.P);
          var kept = v.filter(function (x) {
            return x > 0;
          }).length;
          api.setProps("dist", { values: v, max: 1, maxH: 3.2 });
          api.caption(
            "Ví dụ minh họa (chỉ xét 10 ứng viên đầu, chuẩn hóa lại):\nP(\"to\") = " + pct(v[0]) + " · P(\"as\") = " + pct(v[1]) + " · còn " + kept + "/10 token được phép chọn"
          );
        },
      },
      // 3 · Transformer
      {
        hide: ["dist"],
        show: TR,
        set: { prompt: { items: ["The", "class", "was", "about", "?"], mask: [false, false, false, false, true] } },
        camera: { focus: TR },
        caption: "token → embedding + vị trí → N khối Transformer → LM head → phân phối token",
        loop: true,
        timeline: [
          { at: 0, from: [-0.5, 3.2, 0.6], to: [-0.5, 1.5, 0.6], lift: 0, text: "4 token", dur: 800 },
          { at: 850, from: [-0.5, 1.5, 0.6], to: [-0.5, -0.7, 1.7], lift: 0, text: "vector", dur: 900 },
          { at: 1800, pulse: "blk3" },
          { at: 2300, from: [-0.5, -0.7, 1.7], to: [-0.5, -4.6, 0.9], lift: 0, text: "vector cuối", dur: 900 },
          { at: 3250, from: [-0.5, -4.6, 0.9], to: [1.8, 3.2, 0.5], lift: 0, text: "to", tone: "pink", dur: 1300 },
          { at: 4600, set: "prompt", props: { items: ["The", "class", "was", "about", "to"], mask: [false, false, false, false, false], active: 4, activeTone: "pink" } },
        ],
      },
      // 4 · Thử tay: chi phí theo độ dài ngữ cảnh
      {
        hide: TR,
        show: AT,
        camera: { focus: AT, pad: 0.12 },
        controls: [
          {
            type: "choice",
            key: "mode",
            label: "Kiểu attention",
            options: [
              { value: "full", label: "Full (softmax)" },
              { value: "linear", label: "Linear" },
              { value: "hybrid", label: "Lai (hybrid)" },
            ],
          },
          { type: "range", key: "n", label: "Số token n", min: 2, max: 12, step: 1, value: 8, format: function (v) { return String(Math.round(v)); } },
        ],
        onChange: function (s, api) {
          var n = Math.round(s.n);
          var pairs = (n * (n + 1)) / 2;
          var full = s.mode !== "linear",
            lin = s.mode !== "full";
          api.setVisible("grid", full);
          api.setVisible("kvc", full);
          api.setVisible("state", lin);
          api.setProps("grid", { points: causalGrid(n), tone: s.mode === "hybrid" ? "violet" : "indigo", label: s.mode === "hybrid" ? "Chỉ một số lớp dùng full attention" : "Full attention: mọi cặp (truy vấn, khóa)" });
          api.setProps("kvc", { units: s.mode === "hybrid" ? 1 : Math.max(1, Math.min(4, Math.ceil(n / 3))), label: "KV cache: " + n + " cặp K,V" + (s.mode === "hybrid" ? " (ít lớp)" : "") });
          api.highlight(s.mode === "linear" ? ["state"] : s.mode === "hybrid" ? ["grid", "state"] : ["grid"]);
          if (s.mode === "full")
            api.caption("n = " + n + " → " + pairs + " cặp phải tính; KV cache giữ " + n + " cặp K,V.\nGấp đôi n → số cặp tăng khoảng ×4 (O(n²)).");
          else if (s.mode === "linear")
            api.caption("Mỗi token chỉ cập nhật một trạng thái S cỡ cố định: chi phí O(n), bộ nhớ không đổi.\nĐổi lại, thông tin xa đã bị nén → khó nhớ chính xác ngữ cảnh dài.");
          else api.caption("Lai: phần lớn lớp dùng linear (rẻ), xen vài lớp full attention để còn nhìn lại chính xác.\nThực tế nhiều mô hình mới làm vậy (bài giảng lấy ví dụ Kimi K3).");
        },
      },
      // 5 · Huấn luyện
      {
        hide: AT,
        show: TRAIN,
        camera: { focus: TRAIN, pad: 0.08 },
        loop: true,
        timeline: [
          { at: 0, pulse: "st1" },
          { at: 600, set: "mdl", props: { label: "mô hình nền" } },
          { at: 1400, move: "mdl", to: [10.4, 0, 2.5], dur: 900 },
          { at: 2400, pulse: "st2" },
          { at: 2400, set: "mdl", props: { label: "+ chuyên miền" } },
          { at: 3200, move: "mdl", to: [13.8, 0, 2.5], dur: 900 },
          { at: 4200, pulse: "st3" },
          { at: 4200, set: "mdl", props: { label: "trợ lý" } },
          { at: 5000, move: "mdl", to: [17.2, 0, 2.5], dur: 900 },
          { at: 6000, pulse: "st4" },
          { at: 6000, set: "mdl", props: { label: "agent", tone: "green" } },
        ],
      },
      // 6 · Prefill, decode, KV cache
      {
        hide: TRAIN,
        show: DEC,
        camera: { focus: DEC.concat(["bubA"]), pad: 0.1 },
        caption: "Prefill: cả prompt xử lý song song một lượt.  Decode: mỗi lượt sinh đúng một token.",
        loop: true,
        timeline: [
          { at: 0, from: "llm2", to: [-1.7, 9, 0.6], text: "prefill", tone: "indigo", dur: 900 },
          { at: 950, pulse: "pTok" },
          { at: 1000, set: "cache", props: { items: ["KV", "KV", "KV", "KV", "·", "·", "·"], mask: [false, false, false, false, true, true, true] } },
          { at: 1900, from: "llm2", to: [1.15, 9, 0.6], text: "to", tone: "pink", dur: 900 },
          { at: 2800, set: "pTok", props: { items: ["The", "class", "was", "about", "to", "·", "·"], mask: [false, false, false, false, false, true, true], active: 4, activeTone: "pink" } },
          { at: 2800, set: "cache", props: { items: ["KV", "KV", "KV", "KV", "KV", "·", "·"], mask: [false, false, false, false, false, true, true] } },
          { at: 3500, from: "llm2", to: [2.3, 9, 0.6], text: "begin", tone: "pink", dur: 900 },
          { at: 4400, set: "pTok", props: { items: ["The", "class", "was", "about", "to", "begin", "·"], mask: [false, false, false, false, false, false, true], active: 5, activeTone: "pink" } },
          { at: 4400, set: "cache", props: { items: ["KV", "KV", "KV", "KV", "KV", "KV", "·"], mask: [false, false, false, false, false, false, true] } },
          { at: 5100, from: "llm2", to: [3.45, 9, 0.6], text: ".", tone: "pink", dur: 900 },
          { at: 6000, set: "pTok", props: { items: ["The", "class", "was", "about", "to", "begin", "."], mask: [false, false, false, false, false, false, false], active: 6, activeTone: "pink" } },
          { at: 6000, set: "cache", props: { items: ["KV", "KV", "KV", "KV", "KV", "KV", "KV"], mask: [false, false, false, false, false, false, false] } },
        ],
      },
      // 7 · Test-time scaling
      {
        hide: DEC,
        show: EFF,
        camera: { focus: EFF, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "effort",
            label: "Mức nỗ lực suy luận",
            options: [
              { value: 0, label: "Thấp" },
              { value: 1, label: "Vừa" },
              { value: 2, label: "Cao" },
            ],
          },
        ],
        onChange: function (s, api) {
          var T = [
            ["80 × 1,25 = 100", "100 × 0,75 = 75", "→ 75 $"],
            ["+25% rồi −25%: có triệt tiêu không? Chưa chắc.", "80 × 1,25 = 100", "100 × 0,75 = 75", "→ 75 $, rẻ hơn giá gốc 5 $"],
            ["Đoán nhanh: 80 $ — hai phần trăm triệt tiêu…", "Khoan đã: hai % không tính trên cùng một gốc.", "25% của 80 = 20 → 100", "25% của 100 = 25 → 75", "Kiểm tra: 80 + 20 − 25 = 75 ✓", "→ 75 $, rẻ hơn giá gốc 5 $"],
          ][s.effort];
          api.setProps("trace", { lines: T, title: "Suy nghĩ · nỗ lực " + ["thấp", "vừa", "cao"][s.effort] });
          api.setProps("effBars", { highlight: s.effort });
          api.caption("Ví dụ minh họa — bài toán trong bài giảng: áo 80 $, tăng 25% rồi giảm 25%.\nNghĩ lâu hơn = tự kiểm tra được, nhưng tốn token và thời gian hơn.");
        },
      },
      // 8 · Thử tay: constrained decoding
      {
        hide: EFF,
        show: JS,
        camera: { focus: JS, pad: 0.1 },
        controls: [{ type: "toggle", key: "grammar", label: "Bật ràng buộc theo JSON schema (constrained decoding)", value: false }],
        onChange: function (s, api) {
          if (s.grammar) {
            api.setProps("cand", { mask: [true, false, false, false, true, true], active: 1, activeTone: "green" });
            api.setProps("sig", { lines: ["message: \"Mình là Lan (lan@vidu.vn).", "          Hẹn gặp thứ Năm nhé?\"", "{\"name\": \"Lan\", \"email\": \"lan@vidu.vn\",", " \"intent\": \"meeting\"} ✓"] });
            api.caption("Bộ giải mã che mọi token không hợp lệ ở vị trí này (xám).\nChỉ còn 3 nhãn trong schema; xác suất dồn về chúng → \"meeting\".");
          } else {
            api.setProps("cand", { mask: [false, false, false, false, false, false], active: 0, activeTone: "red" });
            api.setProps("sig", { lines: ["message: \"Mình là Lan (lan@vidu.vn).", "          Hẹn gặp thứ Năm nhé?\"", "{\"name\": \"Lan\", \"email\": \"lan@vidu.vn\",", " \"intent\": \"hẹn gặp\"} ✗"] });
            api.caption("Không ràng buộc: token có xác suất cao nhất là \"hẹn gặp\" —\nkhông thuộc {meeting, intro, follow-up} → code phía sau đọc JSON bị lỗi.");
          }
        },
      },
      // 9 · Context engineering
      {
        hide: JS,
        show: ["ctxBase", "limit"],
        camera: { focus: CTX, pad: 0.1 },
        caption: "Càng nhồi nhiều, mô hình càng khó dùng đúng thông tin (context rot).",
        loop: true,
        timeline: [
          { at: 0, set: "cx1", visible: true },
          { at: 500, set: "cx2", visible: true },
          { at: 1000, set: "cx3", visible: true },
          { at: 1500, set: "cx4", visible: true },
          { at: 2000, set: "cx5", visible: true },
          { at: 2500, set: "cx6", visible: true },
          { at: 3000, set: "cx5", props: { tone: "red" } },
          { at: 3000, set: "cx6", props: { tone: "red" } },
          { at: 3100, pulse: "cx6" },
          { at: 5600, pulse: "ctxBase" },
        ],
      },
      // 10 · Lỗi thường gặp: phá KV cache
      {
        hide: CTX,
        show: DEC,
        set: {
          pTok: { items: ["The", "class", "was", "about", "to", "·", "·"], mask: [false, false, false, false, false, true, true], active: -1 },
          cache: { items: ["KV", "KV", "KV", "KV", "KV", "·", "·"], mask: [false, false, false, false, false, true, true] },
        },
        camera: { focus: DEC.concat(["bubA"]), pad: 0.1 },
        loop: true,
        timeline: [
          { at: 300, set: "bubA", visible: true },
          { at: 700, set: "pTok", props: { items: ["The", "class", "was", "about", "to", "begin", "·"], mask: [false, false, false, false, false, false, true], active: 5, activeTone: "green" } },
          { at: 700, set: "cache", props: { items: ["KV", "KV", "KV", "KV", "KV", "KV", "·"], mask: [false, false, false, false, false, false, true], active: 5, activeTone: "green" } },
          { at: 3000, set: "bubA", visible: false },
          { at: 3000, set: "bubB", visible: true },
          { at: 3400, set: "pTok", props: { items: ["The", "class", "Actually", "was", "about", "to", "begin"], mask: [false, false, false, false, false, false, false], active: 2, activeTone: "red" } },
          { at: 3400, set: "cache", props: { items: ["KV", "KV", "↻", "↻", "↻", "↻", "↻"], mask: [false, false, true, true, true, true, true], active: -1 } },
          { at: 6600, pulse: "cache" },
        ],
      },
      // 11 · Tóm tắt
      {
        hide: DEC,
        show: SUM,
        camera: { focus: SUM, pad: 0.08 },
        loop: true,
        timeline: [
          { at: 0, pulse: "s1" },
          { at: 500, pulse: "s2" },
          { at: 1000, pulse: "s3" },
          { at: 1500, pulse: "s4" },
          { at: 2000, pulse: "s5" },
          { at: 2500, from: "s5", to: "s6", text: "tiếp theo", tone: "green", dur: 1100 },
        ],
      },
    ],
  });
})();
