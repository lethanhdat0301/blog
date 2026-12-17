// Cảnh bài 9 · Tối ưu prompt & trọng số (CS329Z, bài giảng 9)
(function () {
  // Đặt thực thể theo tọa độ màn hình (sx sang phải, sy xuống dưới) thay vì tọa độ lưới iso
  function P(sx, sy, z) {
    var u = sx / 34.641,
      v = sy / 20;
    return [Math.round(((u + v) / 2) * 100) / 100, Math.round(((v - u) / 2) * 100) / 100, z || 0];
  }
  function region(ox, oy) {
    return function (sx, sy, z) {
      return P(ox + sx, oy + sy, z);
    };
  }
  var RA = region(0, 0),
    RB = region(0, 1400),
    RC = region(2000, 0),
    RD = region(2000, 1400),
    RE = region(-2000, 0),
    RF = region(-2000, 1400),
    RG = region(0, -1400),
    RH = region(2000, -1400),
    RI = region(-2000, -1400),
    RJ = region(0, 2800),
    RS = region(2000, 2800);

  function vn(v, d) {
    return v.toFixed(d).replace(".", ",");
  }

  // ---- Bước 2: bootstrap ví dụ (DSPy, GSM8K, GPT-3.5, tập dev) ----
  var BOOT = {
    none: { i: 0, hl: ["bM"], line: "Chỉ có chỉ dẫn, không ví dụ nào: 24,0", cap: "Không có ví dụ nào: 24,0 điểm." },
    few: { i: 1, hl: ["bK"], line: "Lấy thẳng ví dụ có nhãn từ tập train: 33,1", cap: "Ví dụ có nhãn nhưng không có lời giải: 33,1." },
    boot: { i: 2, hl: ["bK", "bM"], line: "Chạy chương trình, giữ lượt đạt làm ví dụ: 44,0", cap: "Chỉ giữ lượt qua thước đo làm ví dụ: 44,0." },
    boot2: { i: 3, hl: ["bK", "bM"], line: "Bootstrap thêm một vòng nữa: 64,7", cap: "Bootstrap hai vòng: 64,7." },
  };
  var BOOT_COT = "Có chuỗi suy luận (CoT): lời giải người viết 78,6 · bootstrap 80,3";

  // ---- Bước 3: OPRO (GSM8K, mô hình chấm luôn là PaLM 2-L) ----
  var OPRO = {
    palmit: { name: "PaLM 2-L-IT", acc: "80,2", lines: ["“Take a deep breath and work on", "this problem step-by-step.”"] },
    palm: { name: "PaLM 2-L", acc: "79,9", lines: ["“Break this down.”"] },
    gpt35: { name: "gpt-3.5-turbo", acc: "78,5", lines: ["(dịch) “Một chút số học và cách nghĩ logic", "sẽ giúp ta nhanh chóng tới lời giải.”"] },
    gpt4: { name: "gpt-4", acc: "74,5", lines: ["(dịch) “Kết hợp khả năng tính toán và tư duy", "rõ ràng để giải đáp án nhanh, chính xác.”"] },
  };

  // ---- Bước 4: MIPROv2 (trình tự trên slide; bộ ví dụ thứ N vẽ thành D3) ----
  var MI_I = ["dI1", "dI2", "dI3"];
  var MI_D = ["dD1", "dD2", "dD3"];
  var ROUNDS = [
    [1, 2, true],
    [2, 3, false],
    [1, 3, false],
    [3, 2, true],
    [1, 1, true],
  ];
  var STAGE = [
    { title: "1 · Bootstrap ví dụ", lines: ["Chạy chương trình trên tập train", "Lượt qua thước đo → giữ làm ví dụ", "Lượt trượt → bỏ"] },
    { title: "2 · Đề xuất chỉ dẫn", lines: ["LLM đọc tóm tắt code, tóm tắt dữ liệu,", "vài lượt chạy đạt và một mẹo viết prompt", "→ viết N chỉ dẫn ứng viên"] },
    { title: "3 · Tìm tổ hợp bằng Bayes", lines: ["Chọn 1 chỉ dẫn + 1 bộ ví dụ theo niềm tin", "Chạy trên một minibatch, cập nhật niềm tin", ""] },
  ];

  // ---- Bước 5: cây tiến hóa GEPA trong ví dụ PAPILLON ----
  var NODES = [
    { id: 0, parent: null, s: 82.26, at: [-330, 0] },
    { id: 1, parent: 0, s: 85.74, at: [-170, 58] },
    { id: 2, parent: 0, s: 90.99, at: [-170, 0] },
    { id: 3, parent: 0, s: 87.76, at: [-170, -58] },
    { id: 4, parent: 2, s: 94.44, at: [-10, 15] },
    { id: 5, parent: 4, s: 94.67, at: [150, -14] },
    { id: 6, parent: 3, s: 91.7, at: [-10, -101] },
    { id: 7, parent: 6, s: 91.85, at: [150, -130] },
    { id: 8, parent: 6, s: 90.02, at: [150, -72] },
    { id: 9, parent: 4, s: 93.83, at: [150, 44] },
    { id: 10, parent: 9, s: 93.67, at: [310, 44] },
    { id: 11, parent: 5, s: 97.6, at: [310, -14] },
    { id: 15, parent: 9, s: 94.33, at: [310, 102] },
  ];
  var NODE = {};
  NODES.forEach(function (n) {
    NODE[n.id] = n;
  });
  function score(n) {
    return String(n.s).replace(".", ",");
  }
  function nid(id) {
    return "e" + id;
  }
  function xid(id) {
    return "x" + id;
  }
  function lineage(id) {
    var out = [];
    while (id !== null) {
      out.unshift(id);
      id = NODE[id].parent;
    }
    return out;
  }

  // ---- Bước 7: PPO và GRPO (Â tính với độ lệch chuẩn trên cả nhóm: ví dụ minh họa) ----
  var OUTS = ["gO1", "gO2", "gO3", "gO4"];
  var GROUP = { g1001: [1, 0, 0, 1], g1000: [1, 0, 0, 0], g1111: [1, 1, 1, 1] };
  function advantages(r) {
    var m = r.reduce(function (a, b) {
      return a + b;
    }, 0) / r.length;
    var sd = Math.sqrt(
      r.reduce(function (a, b) {
        return a + (b - m) * (b - m);
      }, 0) / r.length
    );
    return r.map(function (x) {
      return sd ? (x - m) / sd : 0;
    });
  }
  function signed(v) {
    return (v > 0 ? "+" : v < 0 ? "−" : "") + vn(Math.abs(v), 2);
  }

  // ---- Bước 8: token của thầy và của trò (xác suất in trên slide, %) ----
  var TOK = ["hT0", "hT1", "hT2", "hT3", "hT4", "hT5", "hT6", "hT7", "hT8", "hT9", "hT10", "hT11", "hT12"];
  var TEACH = { t: ["2", "×", "3", "equals", "6", ",", "add", "5", "to", "get", "11", "."], p: [20, 80, 95, 40, 99, 99, 30, 70, 40, 50, 95, 95] };
  var STUD = { t: ["5", "+", "2", "is", "7", ",", "and", "7", "×", "3", "is", "21", "."], p: [40, 80, 5, 15, 99, 99, 40, 80, 90, 99, 70, 99, 99] };
  var LEARN = {
    sft: {
      who: "thầy viết",
      title: "SFT · ngoài chính sách, tín hiệu dày",
      lines: ["Lời giải do thầy viết, trò học từng token", "Chiều cao = xác suất trò gán cho token của thầy", "Trò không được học trên câu chính nó viết ra"],
      cap: "SFT: bắt chước lời giải của thầy, từng token.",
    },
    rl: {
      who: "trò tự viết",
      title: "RL · trên chính sách, tín hiệu thưa",
      lines: ["Trò tự viết: 5 + 2 là 7, rồi 7 × 3 là 21", "Chỉ một điểm thưởng cho cả câu: 0", "Không biết sai ở token nào"],
      cap: "RL: một điểm thưởng cho cả câu trả lời.",
    },
    opd: {
      who: "trò tự viết",
      title: "Chưng cất on-policy · trên chính sách, tín hiệu dày",
      lines: ["Trò tự viết, thầy chấm từng token", "Chiều cao = xác suất thầy gán: “2” 5%, “is” 15%", "Qwen3, AIME'24: RL 67,6% · 17.920 giờ GPU", "chưng cất on-policy 74,4% · 1.800 giờ GPU"],
      cap: "Chưng cất on-policy: thầy chỉ ra đúng token sai.",
    },
  };

  // ---- Bước 10: chọn chiến lược ----
  var PICK = {
    api: { to: "jCtx", q: "Mô hình chỉ có qua API", title: "→ Tối ưu ngữ cảnh", lines: ["Nhiều mô hình mạnh không cho tinh chỉnh", "Chỉ còn cách sửa prompt và ví dụ"], cap: "Không chạm được trọng số: tối ưu ngữ cảnh." },
    env: { to: "jCtx", q: "Chạy môi trường rất đắt", title: "→ Tối ưu ngữ cảnh", lines: ["Tối ưu prompt cần ít lượt chạy hơn RL nhiều", "HotpotQA, Qwen3 8B: GEPA khoảng 60 sau ~7 nghìn", "lượt chạy; GRPO khoảng 52 sau ~24 nghìn"], cap: "Mỗi lượt chạy đắt: chọn cách tiết kiệm mẫu." },
    small: { to: "jWt", q: "Mô hình nhỏ, prompt không ăn", title: "→ Tối ưu trọng số", lines: ["Mô hình nhỏ đôi khi làm theo chỉ dẫn rất kém", "Prompt có hay mấy cũng không đủ"], cap: "Prompt không đủ: dạy thẳng vào trọng số." },
    teacher: { to: "jWt", q: "Có thầy mạnh, muốn trò rẻ", title: "→ Tối ưu trọng số", lines: ["Chưng cất thẳng vào mô hình trò thường hiệu quả", "Prompt tối ưu đã quá dài? Cũng nên chuyển sang trọng số"], cap: "Có thầy giỏi: chưng cất sang mô hình rẻ hơn." },
  };

  var A = ["aD", "aS", "aE", "aB1", "aB2", "aB3", "aN"];
  var B = ["bTr", "bP", "bM", "bK", "bX", "bB", "bN"];
  var C = ["cMp", "cOp", "cSc", "cN"];
  var Cx = C.concat(["cS"]);
  var D = ["dS1", "dS2", "dS3", "dN"].concat(MI_I, MI_D);
  var E = ["eN"].concat(
    NODES.map(function (n) {
      return nid(n.id);
    }),
    NODES.filter(function (n) {
      return n.parent !== null;
    }).map(function (n) {
      return xid(n.id);
    })
  );
  var F = ["fT", "fR", "fF", "fX", "fS", "fB", "fN"];
  var G = ["gQ", "gPol", "gRw", "gRef", "gN"].concat(OUTS);
  var Gx = G.concat(["gVal", "gGrp"]);
  var H = ["hQ", "hWho", "hN"].concat(TOK);
  var Hx = H.concat(["hRw"]);
  var I = ["iCtx", "iAg", "iRun", "iGate", "iKeep", "iRst", "iLog", "iN"];
  var J = ["jYou", "jQ", "jCtx", "jWt", "jB", "jN"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: khi nào nên tối ưu ---
    { id: "aD", shape: "box", at: RA(-240, -20), hidden: true, name: "Dữ liệu", props: { w: 1, d: 1, h: 0.7, tone: "indigo", top: "📚", topSize: 15, label: "Dữ liệu" } },
    { id: "aS", shape: "chip", at: RA(0, -20), hidden: true, name: "Hệ thống", props: { w: 1.2, tone: "green", label: "Hệ thống / mô hình" } },
    { id: "aE", shape: "box", at: RA(240, -20), hidden: true, name: "Đánh giá", props: { w: 1, d: 1, h: 0.7, tone: "red", top: "✓", topSize: 15, label: "Đánh giá + thước đo" } },
    { id: "aB1", shape: "bubble", at: RA(-240, -20), hidden: true, props: { text: "lượt chạy · minh họa · phản hồi", tone: "indigo", z: 2.1 } },
    { id: "aB2", shape: "bubble", at: RA(0, -20), hidden: true, props: { text: "LLM · workflow · agent", tone: "green", z: 2.1 } },
    { id: "aB3", shape: "bubble", at: RA(240, -20), hidden: true, props: { text: "tỉ lệ đạt · LLM chấm · chi phí", tone: "red", z: 2.1 } },
    { id: "aN", shape: "note", at: RA(0, 150), hidden: true, props: { size: 12, tone: "paper", title: "Nên tối ưu khi", lines: ["có dữ liệu và bài đánh giá sát với việc của bạn", "ví dụ, phản hồi nói được điều khó viết vào prompt", "hệ thống nhiều thành phần, khó chỉnh tay"] } },

    // --- B: bootstrap ví dụ ---
    { id: "bTr", shape: "doc", at: RB(-360, 0), hidden: true, name: "Tập train", props: { tone: "paper", label: "Tập train" } },
    { id: "bP", shape: "chip", at: RB(-220, 0), hidden: true, name: "Chương trình", props: { w: 1.1, tone: "violet", label: "Chương trình" } },
    { id: "bM", shape: "box", at: RB(-90, 0), hidden: true, name: "Thước đo", props: { w: 0.9, d: 0.9, h: 0.5, tone: "red", top: "✓", topSize: 14, label: "Thước đo" } },
    { id: "bK", shape: "slab", at: RB(40, -55), hidden: true, name: "Kệ ví dụ", props: { w: 1.1, d: 1.1, h: 0.2, tone: "green", label: "Kệ ví dụ" } },
    { id: "bX", shape: "box", at: RB(40, 55), hidden: true, name: "Bỏ", props: { w: 0.7, d: 0.7, h: 0.3, tone: "slate", label: "Bỏ" } },
    { id: "bB", shape: "bars", at: RB(215, -10), hidden: true, name: "Điểm GSM8K", props: { values: [24.0, 33.1, 44.0, 64.7], labels: ["0 ví dụ", "Few-shot", "Bootstrap", "×2 vòng"], max: 80, maxH: 2.2, gap: 1.9, bw: 0.55, showValues: true, highlight: 0, format: function (v) { return vn(v, 1); } }, info: "GSM8K, GPT-3.5, tập dev, chương trình không có chuỗi suy luận (Khattab và cộng sự, 2023)." },
    { id: "bN", shape: "note", at: RB(-60, 165), hidden: true, props: { size: 12, tone: "paper", title: "GSM8K · GPT-3.5 · tập dev", lines: [""] } },

    // --- C: OPRO ---
    { id: "cMp", shape: "doc", at: RC(-330, 0), hidden: true, name: "Meta-prompt", props: { tone: "paper", label: "Meta-prompt" }, info: "Các chỉ dẫn cũ kèm điểm, xếp tăng dần; vài bài mẫu; yêu cầu viết chỉ dẫn mới điểm cao hơn." },
    { id: "cOp", shape: "chip", at: RC(-170, 0), hidden: true, name: "LLM tối ưu", props: { w: 1.2, tone: "violet", label: "LLM tối ưu" } },
    { id: "cSc", shape: "chip", at: RC(0, 0), hidden: true, name: "LLM chấm", props: { w: 1.2, tone: "amber", label: "Chấm: PaLM 2-L" } },
    { id: "cS", shape: "bubble", at: RC(0, 0), hidden: true, props: { text: "", tone: "green", z: 2.2 } },
    { id: "cN", shape: "note", at: RC(-160, 155), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- D: MIPROv2 ---
    { id: "dS1", shape: "box", at: RD(-280, -60), hidden: true, name: "Bootstrap ví dụ", props: { w: 1, d: 1, h: 0.5, tone: "indigo", top: "1", topSize: 14, label: "Bootstrap ví dụ" } },
    { id: "dS2", shape: "box", at: RD(-40, -60), hidden: true, name: "Đề xuất chỉ dẫn", props: { w: 1, d: 1, h: 0.5, tone: "violet", top: "2", topSize: 14, label: "Đề xuất chỉ dẫn" } },
    { id: "dS3", shape: "box", at: RD(200, -60), hidden: true, name: "Tìm tổ hợp", props: { w: 1, d: 1, h: 0.5, tone: "amber", top: "3", topSize: 14, label: "Tìm tổ hợp (Bayes)" } },
    { id: "dN", shape: "note", at: RD(-200, 175), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- E: GEPA ---
    { id: "eN", shape: "note", at: RE(-250, -114), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- F: SFT trên lượt chạy agent ---
    { id: "fT", shape: "chip", at: RF(-360, 0), hidden: true, name: "Mô hình thầy", props: { w: 1.2, tone: "amber", top: "GPT-4", topSize: 10, label: "Thầy" } },
    { id: "fR", shape: "doc", at: RF(-230, 0), hidden: true, name: "Lượt chạy", props: { tone: "paper", label: "Lượt chạy" } },
    { id: "fF", shape: "box", at: RF(-100, 0), hidden: true, name: "Bộ lọc", props: { w: 0.9, d: 0.9, h: 0.5, tone: "red", top: "✓", topSize: 14, label: "Lọc lượt đúng" } },
    { id: "fX", shape: "box", at: RF(-100, 90), hidden: true, props: { w: 0.6, d: 0.6, h: 0.25, tone: "slate", label: "Lượt sai: bỏ" } },
    { id: "fS", shape: "chip", at: RF(30, 0), hidden: true, name: "Mô hình trò", props: { w: 1.2, tone: "indigo", top: "Llama", topSize: 10, label: "Trò · tinh chỉnh" } },
    { id: "fB", shape: "bars", at: RF(220, 0), hidden: true, name: "FireAct", props: { values: [21.2, 34.4, 31.4], labels: ["13B prompt", "13B tinh chỉnh", "GPT-3.5 prompt"], max: 40, maxH: 2, gap: 2.6, bw: 0.55, showValues: true, highlight: 1, hlTone: "green", format: function (v) { return vn(v, 1); } }, info: "FireAct: Llama-2-13B dùng prompt, Llama-2-13B sau tinh chỉnh, GPT-3.5 dùng prompt (điểm EM)." },
    { id: "fN", shape: "note", at: RF(-170, 175), hidden: true, props: { size: 12, tone: "paper", title: "FireAct (Chen và cộng sự, 2023)", lines: ["Thầy GPT-4 chạy nhiều kiểu: CoT, ReAct, Reflexion", "Giữ lượt đúng, đổi về dạng ReAct, tinh chỉnh trò", "Llama-2-7B: 14,8 → 26,2 · Llama-2-13B: 21,2 → 34,4"] } },

    // --- G: PPO và GRPO ---
    { id: "gQ", shape: "doc", at: RG(-400, 0), hidden: true, props: { tone: "paper", label: "Câu hỏi q" } },
    { id: "gPol", shape: "chip", at: RG(-265, 0), hidden: true, name: "Policy", props: { w: 1.2, tone: "amber", top: "π", topSize: 15, label: "Policy · học" } },
    { id: "gRw", shape: "box", at: RG(40, -50), hidden: true, name: "Reward", props: { w: 0.8, d: 0.8, h: 0.45, tone: "slate", top: "R", topSize: 13, label: "Reward · cố định" }, info: "“Mô hình” thưởng không nhất thiết là mô hình: có thể là một bộ kiểm tra." },
    { id: "gRef", shape: "box", at: RG(40, 50), hidden: true, name: "Reference", props: { w: 0.8, d: 0.8, h: 0.45, tone: "slate", top: "ref", topSize: 11, label: "Reference · cố định" } },
    { id: "gVal", shape: "box", at: RG(190, -50), hidden: true, name: "Value", props: { w: 0.8, d: 0.8, h: 0.45, tone: "amber", top: "V", topSize: 13, label: "Value · học" } },
    { id: "gGrp", shape: "box", at: RG(190, 50), hidden: true, name: "Tính theo nhóm", props: { w: 0.8, d: 0.8, h: 0.45, tone: "violet", top: "Σ", topSize: 13, label: "Tính theo nhóm" } },
    { id: "gN", shape: "note", at: RG(-130, 185), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- H: SFT, RL, chưng cất on-policy ---
    { id: "hQ", shape: "doc", at: RH(-370, 0), hidden: true, props: { tone: "paper", label: "5 + (2 × 3) = ?" } },
    { id: "hWho", shape: "bubble", at: RH(-370, 0), hidden: true, props: { text: "", tone: "violet", z: 1.9 } },
    { id: "hRw", shape: "bubble", at: RH(30, 0), hidden: true, props: { text: "thưởng: 0 (cho cả câu)", tone: "red", z: 2.4 } },
    { id: "hN", shape: "note", at: RH(-40, 128), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- I: agent làm người tối ưu ---
    { id: "iCtx", shape: "doc", at: RI(-340, 0), hidden: true, name: "Ngữ cảnh", props: { tone: "paper", label: "Repo + kết quả cũ" } },
    { id: "iAg", shape: "chip", at: RI(-205, 0), hidden: true, name: "Agent", props: { w: 1.2, tone: "violet", label: "Agent nghiên cứu" } },
    { id: "iRun", shape: "box", at: RI(-75, 0), hidden: true, name: "Chạy thí nghiệm", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "▶", topSize: 14, label: "Commit + train" } },
    { id: "iGate", shape: "box", at: RI(55, 0), hidden: true, name: "Thước đo", props: { w: 0.9, d: 0.9, h: 0.5, tone: "red", top: "?", topSize: 14, label: "val_bpb giảm?" } },
    { id: "iKeep", shape: "slab", at: RI(180, -55), hidden: true, props: { w: 1, d: 1, h: 0.2, tone: "green", label: "Giữ commit" } },
    { id: "iRst", shape: "slab", at: RI(180, 55), hidden: true, props: { w: 1, d: 1, h: 0.2, tone: "slate", label: "git reset" } },
    { id: "iLog", shape: "doc", at: RI(300, 0), hidden: true, props: { tone: "paper", label: "results.tsv" } },
    { id: "iN", shape: "note", at: RI(-120, 180), hidden: true, props: { size: 12, tone: "paper", title: "autoresearch: 83 thí nghiệm, giữ 15", lines: ["Trong thay đổi được giữ có cả “đổi random seed 42 → 137”", "→ agent tối ưu giỏi, nên thước đo phải được canh chặt", "DGM, Meta-Harness: agent sửa chính code hay harness của mình"] } },

    // --- J: prompt hay trọng số ---
    { id: "jYou", shape: "person", at: RJ(-360, 0), hidden: true, props: { tone: "indigo", label: "Bạn" } },
    { id: "jQ", shape: "bubble", at: RJ(-360, 0), hidden: true, props: { text: "", tone: "indigo", z: 2.35 } },
    { id: "jCtx", shape: "box", at: RJ(-190, -55), hidden: true, name: "Tối ưu ngữ cảnh", props: { w: 1, d: 1, h: 0.6, tone: "violet", top: "Π", topSize: 15, label: "Tối ưu ngữ cảnh" } },
    { id: "jWt", shape: "box", at: RJ(-190, 55), hidden: true, name: "Tối ưu trọng số", props: { w: 1, d: 1, h: 0.6, tone: "amber", top: "Θ", topSize: 15, label: "Tối ưu trọng số" } },
    { id: "jB", shape: "bars", at: RJ(90, -10), hidden: true, name: "BetterTogether", props: { values: [17.2, 33.8, 22.9, 37.6], labels: ["0-shot", "Π", "Θ", "Π→Θ→Π"], max: 40, maxH: 2.2, gap: 1.7, bw: 0.55, showValues: true, highlight: 3, hlTone: "green", format: function (v) { return vn(v, 1); } }, info: "BetterTogether: mistral-7b-instruct trên HotPotQA. Π = tối ưu prompt, Θ = tinh chỉnh trọng số." },
    { id: "jN", shape: "note", at: RJ(-160, 185), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- tóm tắt ---
    { id: "s1", shape: "box", at: RS(-310, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "pink", top: "1", label: "Khi nào tối ưu" } },
    { id: "s2", shape: "box", at: RS(-185, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "2", label: "Tối ưu ngữ cảnh" } },
    { id: "s3", shape: "box", at: RS(-60, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "3", label: "Tối ưu trọng số" } },
    { id: "s4", shape: "box", at: RS(65, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "4", label: "Agent tự tối ưu" } },
    { id: "s5", shape: "box", at: RS(190, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "5", label: "Chọn chiến lược" } },
    { id: "s6", shape: "slab", at: RS(330, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Chương 6 · sắp có →" } },
  ];
  MI_I.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RD(110 + i * 90, 40), hidden: true, props: { w: 0.6, d: 0.6, h: 0.4, tone: "paper", label: "I" + (i + 1) } });
  });
  MI_D.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RD(110 + i * 90, 120), hidden: true, props: { w: 0.6, d: 0.6, h: 0.4, tone: "paper", label: "D" + (i + 1) } });
  });
  NODES.forEach(function (n) {
    ents.push({ id: nid(n.id), shape: "box", at: RE(n.at[0], n.at[1]), hidden: true, props: { w: 0.55, d: 0.55, h: 0.3, tone: "paper", label: n.id + " · " + score(n) } });
    if (n.parent !== null) {
      var p = NODE[n.parent];
      ents.push({ id: xid(n.id), shape: "link", at: [0, 0, 0], hidden: true, props: { from: RE(p.at[0], p.at[1], 0.1), to: RE(n.at[0], n.at[1], 0.1), route: "direct", tone: "slate" } });
    }
  });
  OUTS.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RG(-120, -72 + i * 48), hidden: true, props: { w: 0.5, d: 0.5, h: 0.25, tone: "paper", label: "o" + (i + 1) } });
  });
  TOK.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RH(-260 + i * 48, 0), hidden: true, props: { w: 0.45, d: 0.45, h: 0.5, tone: "paper", label: "" } });
  });

  Sim.register("cs329z/toi-uu", {
    entities: ents,
    steps: [
      // 1 · Khi nào nên tối ưu
      {
        show: A,
        camera: { focus: A, pad: 0.08 },
        caption: "Tối ưu cần đủ ba thứ: dữ liệu, hệ thống, thước đo.",
        loop: true,
        timeline: [
          { at: 200, pulse: "aD" },
          { at: 400, from: "aD", to: "aS", text: "dữ liệu", tone: "indigo", dur: 900 },
          { at: 1400, from: "aS", to: "aE", text: "đầu ra", tone: "green", dur: 900 },
          { at: 2400, pulse: "aE" },
          { at: 2600, from: "aE", to: "aS", text: "điểm số", tone: "red", dur: 900 },
          { at: 3600, pulse: "aS" },
        ],
      },
      // 2 · Thử tay: bootstrap ví dụ
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "cach",
            label: "Cách lấy ví dụ",
            options: [
              { value: "none", label: "Không" },
              { value: "few", label: "Few-shot" },
              { value: "boot", label: "Bootstrap" },
              { value: "boot2", label: "Bootstrap ×2" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = BOOT[s.cach];
          api.setProps("bB", { highlight: o.i });
          api.setProps("bN", { lines: [o.line, BOOT_COT] });
          api.highlight(o.hl);
          api.caption(o.cap);
          var acts;
          if (s.cach === "none") {
            acts = [
              { at: 200, from: "bTr", to: "bP", text: "câu hỏi", tone: "indigo", dur: 800 },
              { at: 1100, from: "bP", to: "bM", text: "đáp án", tone: "violet", dur: 800 },
              { at: 2000, pulse: "bM" },
            ];
          } else if (s.cach === "few") {
            acts = [
              { at: 200, from: "bTr", to: "bK", text: "ví dụ có nhãn", tone: "amber", dur: 900 },
              { at: 1200, from: "bK", to: "bP", text: "ví dụ", tone: "green", dur: 800 },
              { at: 2100, from: "bP", to: "bM", text: "đáp án", tone: "violet", dur: 800 },
              { at: 3000, pulse: "bM" },
            ];
          } else {
            acts = [
              { at: 200, from: "bTr", to: "bP", text: "câu hỏi", tone: "indigo", dur: 800 },
              { at: 1100, from: "bP", to: "bM", text: "lời giải + đáp án", tone: "violet", dur: 800 },
              { at: 2000, from: "bM", to: "bK", text: "đạt → giữ", tone: "green", dur: 800 },
              { at: 2900, from: "bTr", to: "bP", text: "câu hỏi", tone: "indigo", dur: 800 },
              { at: 3800, from: "bP", to: "bM", text: "lời giải + đáp án", tone: "violet", dur: 800 },
              { at: 4700, from: "bM", to: "bX", text: "trượt → bỏ", tone: "red", dur: 800 },
              { at: 5600, from: "bK", to: "bP", text: "ví dụ có lời giải", tone: "green", dur: 900 },
            ];
            if (s.cach === "boot2") {
              acts.push({ at: 6600, from: "bP", to: "bM", text: "vòng 2", tone: "violet", dur: 800 });
              acts.push({ at: 7500, from: "bM", to: "bK", text: "giữ thêm", tone: "green", dur: 800 });
            }
          }
          api.play(acts, { loop: true });
        },
      },
      // 3 · Thử tay: OPRO
      {
        hide: B,
        show: C,
        camera: { focus: Cx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "opt",
            label: "LLM tối ưu",
            options: [
              { value: "palmit", label: "PaLM 2-L-IT" },
              { value: "palm", label: "PaLM 2-L" },
              { value: "gpt35", label: "GPT-3.5" },
              { value: "gpt4", label: "GPT-4" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = OPRO[s.opt];
          api.setProps("cOp", { label: "Tối ưu: " + o.name });
          api.setProps("cS", { text: "GSM8K: " + o.acc });
          api.setProps("cN", { title: "Chỉ dẫn tốt nhất " + o.name + " tìm được", lines: o.lines.concat(["GSM8K: " + o.acc + " · mốc “Let's think step by step.”: 71,8"]) });
          api.highlight(["cOp"]);
          api.caption("Chỉ dẫn tốt nhất: " + o.acc + " điểm (để trống: 34,0).");
          api.play(
            [
              { at: 0, set: "cS", visible: false },
              { at: 200, from: "cMp", to: "cOp", text: "chỉ dẫn cũ + điểm", tone: "indigo", dur: 900 },
              { at: 1200, pulse: "cOp" },
              { at: 1400, from: "cOp", to: "cSc", text: "chỉ dẫn mới", tone: "violet", dur: 900 },
              { at: 2400, pulse: "cSc" },
              { at: 2500, set: "cS", visible: true },
              { at: 3000, from: "cSc", to: "cMp", text: "điểm", tone: "amber", dur: 1100 },
              { at: 4200, pulse: "cMp" },
            ],
            { loop: true }
          );
        },
      },
      // 4 · MIPROv2
      {
        hide: Cx,
        show: D,
        camera: { focus: D, pad: 0.08 },
        caption: "Ba bước: bootstrap ví dụ, đề xuất chỉ dẫn, tìm tổ hợp.",
        loop: true,
        timeline: (function () {
          var acts = [];
          var h = {};
          MI_I.concat(MI_D).forEach(function (id) {
            h[id] = 0.4;
            acts.push({ at: 0, set: id, props: { h: 0.4, tone: "paper" } });
          });
          acts.push({ at: 0, set: "dN", props: STAGE[0] });
          acts.push({ at: 200, from: RD(-430, -60, 0.3), to: "dS1", text: "tập train", tone: "indigo", dur: 900 });
          acts.push({ at: 1200, pulse: "dS1" });
          acts.push({ at: 1700, set: "dN", props: STAGE[1] });
          acts.push({ at: 1700, from: "dS1", to: "dS2", text: "lượt chạy đạt", tone: "green", dur: 1000 });
          acts.push({ at: 2800, pulse: "dS2" });
          acts.push({ at: 3300, set: "dN", props: { title: STAGE[2].title, lines: STAGE[2].lines.slice(0, 2).concat(["N chỉ dẫn × N bộ ví dụ, niềm tin như nhau"]) } });
          acts.push({ at: 3300, from: "dS2", to: "dI2", text: "N chỉ dẫn", tone: "violet", dur: 1000 });
          acts.push({ at: 3300, from: "dS1", to: "dD2", text: "N bộ ví dụ", tone: "indigo", dur: 1300 });
          ROUNDS.forEach(function (r, k) {
            var t = 4900 + k * 1600;
            var ii = "dI" + r[0],
              dd = "dD" + r[1];
            acts.push({ at: t, set: "dN", props: { title: STAGE[2].title, lines: STAGE[2].lines.slice(0, 2).concat(["Vòng " + (k + 1) + ": I" + r[0] + " + D" + r[1] + (r[2] ? " → đạt, tăng niềm tin" : " → trượt, giảm niềm tin")]) } });
            acts.push({ at: t, pulse: ii });
            acts.push({ at: t, pulse: dd });
            h[ii] += r[2] ? 0.18 : -0.12;
            h[dd] += r[2] ? 0.18 : -0.12;
            acts.push({ at: t + 600, set: ii, props: { h: Math.round(h[ii] * 100) / 100, tone: r[2] ? "green" : "red" } });
            acts.push({ at: t + 600, set: dd, props: { h: Math.round(h[dd] * 100) / 100, tone: r[2] ? "green" : "red" } });
          });
          acts.push({ at: 13000, set: "dN", props: { title: "Kết quả", lines: ["Chọn chỉ dẫn và bộ ví dụ có niềm tin cao nhất", "Vài vòng lại đánh giá đầy đủ trên cả tập một lần", "Ví dụ trên slide: I1 và D2 dẫn đầu"] } });
          acts.push({ at: 13000, pulse: "dS3" });
          acts.push({ at: 15500, pulse: "dD2" });
          return acts;
        })(),
      },
      // 5 · Thử tay: GEPA
      {
        hide: D,
        show: ["eN"],
        camera: { focus: E, pad: 0.08 },
        controls: [{ type: "range", key: "k", label: "Số ứng viên", min: 1, max: 13, step: 1, value: 13, format: function (v) { return String(Math.round(v)); } }],
        onChange: function (s, api) {
          var k = Math.max(1, Math.min(NODES.length, Math.round(s.k)));
          var order = NODES.map(function (n) {
            return n.id;
          });
          var shown = {};
          order.slice(0, k).forEach(function (id) {
            shown[id] = true;
          });
          var best = order[0];
          order.slice(0, k).forEach(function (id) {
            if (NODE[id].s > NODE[best].s) best = id;
          });
          var line = lineage(best);
          var onLine = {};
          line.forEach(function (id) {
            onLine[id] = true;
          });
          NODES.forEach(function (n) {
            api.setVisible(nid(n.id), !!shown[n.id]);
            api.setProps(nid(n.id), { tone: onLine[n.id] ? (n.id === best ? "green" : "pink") : "paper" });
            if (n.parent !== null) {
              api.setVisible(xid(n.id), !!shown[n.id]);
              api.setProps(xid(n.id), { tone: onLine[n.id] ? "pink" : "slate" });
            }
          });
          var newest = NODE[order[k - 1]];
          api.setProps("eN", {
            title: "Tốt nhất: #" + best + " · " + score(NODE[best]),
            lines: ["Dòng dõi: " + line.join(" → ")],
          });
          api.highlight([nid(best)]);
          api.caption(k === NODES.length ? "Dòng dõi tốt nhất: 0 → 2 → 4 → 5 → 11 (97,6)." : "Ứng viên #" + newest.id + " vào kho: " + score(newest) + ".");
          var acts =
            newest.parent === null
              ? [{ at: 200, pulse: nid(0) }]
              : [
                  { at: 200, from: nid(newest.parent), to: nid(newest.id), text: "sửa prompt", tone: "violet", dur: 900 },
                  { at: 1200, pulse: nid(newest.id) },
                ];
          api.play(acts, { loop: true });
        },
      },
      // 6 · SFT trên lượt chạy agent
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        caption: "Thầy chạy, lọc lượt đúng, trò học theo.",
        loop: true,
        timeline: [
          { at: 200, pulse: "fT" },
          { at: 400, from: "fT", to: "fR", text: "chạy việc", tone: "amber", dur: 900 },
          { at: 1400, from: "fR", to: "fF", text: "lượt chạy", tone: "slate", dur: 800 },
          { at: 2300, from: "fF", to: "fX", text: "sai", tone: "red", dur: 700 },
          { at: 3100, from: "fF", to: "fS", text: "đúng, dạng ReAct", tone: "green", dur: 1000 },
          { at: 4200, pulse: "fS" },
          { at: 4500, pulse: "fB" },
        ],
      },
      // 7 · Thử tay: PPO hay GRPO
      {
        hide: F,
        show: G,
        camera: { focus: Gx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "alg",
            label: "Thuật toán",
            options: [
              { value: "ppo", label: "PPO" },
              { value: "g1001", label: "GRPO · 1 0 0 1" },
              { value: "g1000", label: "GRPO · 1 0 0 0" },
              { value: "g1111", label: "GRPO · 1 1 1 1" },
            ],
          },
        ],
        onChange: function (s, api) {
          var ppo = s.alg === "ppo";
          api.setVisible("gVal", ppo);
          api.setVisible("gGrp", !ppo);
          OUTS.forEach(function (id, i) {
            api.setVisible(id, ppo ? i === 0 : true);
          });
          var acts;
          if (ppo) {
            api.setProps("gO1", { label: "o · một đầu ra", tone: "paper" });
            api.setProps("gN", { title: "PPO", lines: ["Trong bộ nhớ: 4 mô hình (policy, reference, reward, value)", "Huấn luyện mỗi bước: 2 (policy và value)", "Lợi thế tính cho từng token (GAE)"] });
            api.highlight(["gVal"]);
            api.caption("PPO: 4 mô hình trong bộ nhớ, học cả policy lẫn value.");
            acts = [
              { at: 200, from: "gQ", to: "gPol", text: "q", tone: "indigo", dur: 800 },
              { at: 1100, from: "gPol", to: "gO1", text: "đầu ra o", tone: "amber", dur: 800 },
              { at: 2000, from: "gO1", to: "gRw", text: "một điểm thưởng", tone: "slate", dur: 800 },
              { at: 2000, from: "gO1", to: "gRef", text: "KL từng token", tone: "slate", dur: 800 },
              { at: 2900, from: "gO1", to: "gVal", text: "giá trị từng token", tone: "amber", dur: 900 },
              { at: 3900, from: "gVal", to: "gPol", text: "lợi thế từng token", tone: "amber", dur: 1200 },
            ];
          } else {
            var r = GROUP[s.alg];
            var adv = advantages(r);
            var same = adv.every(function (v) {
              return v === 0;
            });
            api.setProps("gN", {
              title: "GRPO · nhóm 4 lời giải: R = " + r.join(" "),
              lines: ["Trong bộ nhớ: 3 mô hình (bỏ value) · huấn luyện 1", "Â = (R − trung bình nhóm) / độ lệch chuẩn nhóm", same ? "Cả nhóm cùng điểm → Â = 0: không học được gì" : "Lời giải hơn mức trung bình của nhóm được đẩy lên"],
            });
            api.highlight(["gGrp"]);
            api.caption(same ? "Cả nhóm cùng điểm: lợi thế bằng 0, không có tín hiệu." : "Lợi thế = điểm so với trung bình của nhóm.");
            acts = [];
            OUTS.forEach(function (id, i) {
              acts.push({ at: 0, set: id, props: { label: "o" + (i + 1) + " · R=" + r[i], tone: "paper" } });
            });
            acts.push({ at: 200, from: "gQ", to: "gPol", text: "q", tone: "indigo", dur: 800 });
            OUTS.forEach(function (id) {
              acts.push({ at: 1100, from: "gPol", to: id, tone: "amber", dur: 700 });
            });
            acts.push({ at: 1900, from: "gO2", to: "gRw", text: "chấm từng lời giải", tone: "slate", dur: 800 });
            acts.push({ at: 2800, from: "gRw", to: "gGrp", text: "R = " + r.join(" "), tone: "violet", dur: 800 });
            OUTS.forEach(function (id, i) {
              acts.push({ at: 3700, set: id, props: { label: "o" + (i + 1) + " · R=" + r[i] + " · Â=" + signed(adv[i]), tone: adv[i] > 0 ? "green" : adv[i] < 0 ? "red" : "paper" } });
            });
            acts.push({ at: 3800, from: "gGrp", to: "gPol", text: same ? "Â = 0" : "Â cho cả lời giải", tone: "violet", dur: 1200 });
          }
          api.play(acts, { loop: true });
        },
      },
      // 8 · Thử tay: SFT, RL hay chưng cất
      {
        hide: Gx,
        show: H,
        camera: { focus: Hx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "hoc",
            label: "Cách học",
            options: [
              { value: "sft", label: "SFT" },
              { value: "rl", label: "RL" },
              { value: "opd", label: "Chưng cất on-policy" },
            ],
          },
        ],
        onChange: function (s, api) {
          var m = LEARN[s.hoc];
          var src = s.hoc === "sft" ? TEACH : STUD;
          var low = [];
          TOK.forEach(function (id, i) {
            var on = i < src.t.length;
            api.setVisible(id, on);
            if (!on) return;
            var p = src.p[i] / 100;
            var tone, h;
            if (s.hoc === "rl") {
              tone = "red";
              h = 0.5;
            } else {
              h = Math.round((0.15 + p * 1.1) * 100) / 100;
              tone = s.hoc === "sft" ? (p < 0.5 ? "amber" : "indigo") : p < 0.3 ? "red" : "green";
              if (s.hoc === "opd" && p < 0.3) low.push(id);
            }
            api.setProps(id, { h: h, tone: tone, label: src.t[i] });
          });
          api.setVisible("hRw", s.hoc === "rl");
          api.setProps("hWho", { text: m.who });
          api.setProps("hN", { title: m.title, lines: m.lines });
          api.highlight(s.hoc === "rl" ? ["hRw"] : low);
          api.caption(m.cap);
          var acts = [];
          src.t.forEach(function (t, i) {
            acts.push({ at: 200 + i * 220, pulse: TOK[i] });
          });
          var end = 200 + src.t.length * 220;
          if (s.hoc === "rl") acts.push({ at: end, pulse: "hRw" });
          low.forEach(function (id) {
            acts.push({ at: end, pulse: id });
          });
          api.play(acts, { loop: true });
        },
      },
      // 9 · Agent làm người tối ưu
      {
        hide: Hx,
        show: I,
        camera: { focus: I, pad: 0.08 },
        caption: "Thử, giữ thay đổi tốt, reset thay đổi tệ, ghi lại tất cả.",
        loop: true,
        timeline: [
          { at: 200, from: "iCtx", to: "iAg", text: "đọc repo, log", tone: "slate", dur: 800 },
          { at: 1100, from: "iAg", to: "iRun", text: "đề xuất thay đổi", tone: "violet", dur: 800 },
          { at: 2000, from: "iRun", to: "iGate", text: "val_bpb", tone: "indigo", dur: 700 },
          { at: 2800, pulse: "iGate" },
          { at: 3000, from: "iGate", to: "iKeep", text: "tốt hơn → giữ", tone: "green", dur: 800 },
          { at: 3900, from: "iKeep", to: "iLog", text: "ghi log", tone: "slate", dur: 800 },
          { at: 4900, from: "iCtx", to: "iAg", text: "đọc lại", tone: "slate", dur: 800 },
          { at: 5800, from: "iAg", to: "iRun", text: "thử ý khác", tone: "violet", dur: 800 },
          { at: 6700, from: "iRun", to: "iGate", text: "val_bpb", tone: "indigo", dur: 700 },
          { at: 7500, pulse: "iGate" },
          { at: 7700, from: "iGate", to: "iRst", text: "tệ hơn → reset", tone: "red", dur: 800 },
          { at: 8600, from: "iRst", to: "iLog", text: "ghi log", tone: "slate", dur: 800 },
        ],
      },
      // 10 · Thử tay: prompt hay trọng số
      {
        hide: I,
        show: J,
        camera: { focus: J, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "th",
            label: "Tình huống",
            options: [
              { value: "api", label: "Chỉ API" },
              { value: "env", label: "Chạy đắt" },
              { value: "small", label: "Mô hình nhỏ" },
              { value: "teacher", label: "Có thầy" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = PICK[s.th];
          api.setProps("jQ", { text: o.q });
          api.setProps("jN", { title: o.title, lines: o.lines });
          api.highlight([o.to]);
          api.caption(o.cap);
          api.play(
            [
              { at: 200, pulse: "jYou" },
              { at: 400, from: "jYou", to: o.to, tone: o.to === "jCtx" ? "violet" : "amber", dur: 900 },
              { at: 1400, pulse: o.to },
              { at: 2200, pulse: "jB" },
            ],
            { loop: true }
          );
        },
      },
      // 11 · Tóm tắt
      {
        hide: J,
        show: S,
        camera: { focus: S, pad: 0.08 },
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
