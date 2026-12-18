// Cảnh bài 12 · Nền tảng đánh giá & thiết kế benchmark (CS329Z, bài giảng 13)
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
    RK = region(-2000, 2800),
    RS = region(2000, 2800);

  // ---- Bước 1: các loại benchmark, khó dần ----
  var KIND = ["aK1", "aK2", "aK3", "aK4", "aK5"];
  var KIND_LABEL = ["Tác vụ NLP", "Đề thi", "Chat", "An toàn", "Agent"];
  var KIND_TONE = ["paper", "indigo", "violet", "green", "pink"];

  // ---- Bước 5: benchmark cho LM hay cho agent ----
  var MODE = {
    lm: { input: "Prompt", top: "LM", out: "Câu trả lời", title: "response = LM(prompt)", lines: ["Một prompt vào, một câu trả lời ra", "Bộ chấm so đáp án hoặc chấm phần chữ"], cap: "Benchmark cho LM: một prompt, một câu trả lời." },
    agent: { input: "Tác vụ", top: "Agent", out: "Lượt chạy", title: "Tác vụ + môi trường, làm nhiều lượt", lines: ["Hành động ⇄ quan sát, lặp lại nhiều lượt", "Chấm lượt chạy và trạng thái cuối của môi trường"], cap: "Benchmark cho agent: làm nhiều lượt, rồi chấm kết quả." },
  };

  // ---- Bước 6: đề bài, từ chỉ dẫn đầy đủ tới mục tiêu mở ----
  var PROB_ID = ["fW", "fS", "fT", "fC"];
  var PROB = {
    webshop: { i: 0, title: "WebShop · chỉ dẫn đầy đủ", lines: ["“Tôi muốn một gói snack không gluten, giá dưới 30 đô”", "Cần giao: món hàng đúng thuộc tính và giá"], cap: "WebShop: đề nói rõ món hàng, thuộc tính và giá." },
    swe: { i: 1, title: "SWE-bench · một báo lỗi thật", lines: ["“separability_matrix tính sai với CompoundModel lồng nhau”", "Viết cho người đọc, không viết riêng cho agent"], cap: "SWE-bench: báo lỗi thật, viết cho người đọc." },
    tau: { i: 2, title: "τ-bench · mục tiêu nằm trong người dùng", lines: ["Người dùng: “Chào, tôi cần giúp về một đơn hàng gần đây…”", "Mục tiêu lộ dần qua từng lượt hội thoại"], cap: "τ-bench: mục tiêu nằm trong người dùng mô phỏng." },
    clash: { i: 3, title: "CodeClash · chỉ có mục tiêu", lines: ["“Cải thiện codebase để thắng trên đấu trường.”", "Không có bước nào được chỉ sẵn"], cap: "CodeClash: chỉ có mục tiêu, không có bước nào." },
  };

  // ---- Bước 7: môi trường, từ mô phỏng tới thật ----
  var ENV_ID = ["gT", "gW", "gA", "gD", "gO"];
  var ENV_NOTE = [
    { title: "TextWorld: trò chơi chữ", lines: ["Có sẵn: mô tả căn phòng + túi đồ"] },
    { title: "WebShop: cửa hàng mô phỏng", lines: ["Có sẵn: trang tìm kiếm + danh mục sản phẩm"] },
    { title: "WebArena: bản tự host của các site thật", lines: ["Có sẵn: trình duyệt + trang chủ các site"] },
    { title: "SWE-bench, Terminal-Bench: container Docker", lines: ["Có sẵn: repo thật hoặc shell + công cụ"] },
    { title: "OSWorld: máy ảo chạy cả hệ điều hành", lines: ["Có sẵn: màn hình desktop + ứng dụng thật"] },
  ];

  // ---- Bước 8: lưới cách chấm (nhị phân/liên tục × cố định/tương đối) ----
  var CELL = ["hBS", "hBR", "hCS", "hCR"];
  var GRADE = {
    swe: { i: 0, title: "SWE-bench: chạy unit test của repo", lines: ["Đạt hoặc trượt, so với bộ test cố định", "Cùng ô: BrowseComp, Terminal-Bench, WebArena, OSWorld, τ-bench"], cap: "SWE-bench: đạt hay trượt theo unit test có sẵn." },
    clash: { i: 1, title: "CodeClash: thắng hay thua đối thủ", lines: ["Kết quả từng trận được gộp thành điểm Elo", "Điểm phụ thuộc cả vào các agent khác"], cap: "CodeClash: thắng thua với đối thủ, gộp thành Elo." },
    webshop: { i: 2, title: "WebShop: điểm từng phần", lines: ["Món mua khớp tới đâu: thuộc tính, tùy chọn, loại, giá", "Cùng ô: điểm game TextWorld, tài sản ròng Vending-Bench"], cap: "WebShop: điểm theo mức khớp của món đã mua." },
    airs: { i: 3, title: "AIRS-bench: chuẩn hóa theo SOTA của người", lines: ["20 tác vụ nghiên cứu ML, so với kết quả tốt nhất đã có", "Agent tốt nhất đạt trung bình 0,40 điểm chuẩn hóa"], cap: "AIRS-bench: điểm chuẩn hóa theo SOTA của người." },
  };

  // ---- Bước 9: giao thức đánh giá (biểu đồ minh họa trên slide) ----
  var PROTO = {
    min: { sc: "Scaffold tối giản", n: "1", v: 48, pkt: "1 lần", cap: "Scaffold tối giản, 1 lần thử: 48%." },
    custom: { sc: "Scaffold tùy biến", n: "1", v: 61, pkt: "1 lần", cap: "Chỉ đổi scaffold: 61%, mô hình vẫn thế." },
    best5: { sc: "Scaffold tùy biến", n: "5", v: 72, pkt: "tốt nhất / 5", cap: "Lấy lần tốt nhất trong 5: 72%." },
  };
  function protoH(v) {
    return Math.round((v / 100) * 2.2 * 100) / 100;
  }

  // ---- Bước 10: bảy tính chất, SWE-bench lúc ra mắt và hôm nay (mức đọc từ radar, không có thang số) ----
  var PROP = ["jP1", "jP2", "jP3", "jP4", "jP5", "jP6", "jP7"];
  var PROP_LABEL = ["Thử thách", "Tự nhiên", "Phân biệt", "Dễ chạy", "Dễ chấm", "Dễ hiểu", "Bền"];
  var RADAR = {
    y2023: { v: [5, 5, 4, 2, 4, 4, 3], title: "SWE-bench lúc ra mắt (2023)", lines: ["Khó và phân biệt tốt các mô hình, nhưng khó chạy", "Chiều cao: mức đọc từ biểu đồ radar không có thang số"], cap: "SWE-bench 2023: khó, phân biệt tốt, nhưng khó chạy." },
    nay: { v: [2, 5, 2, 4, 4, 4, 2], title: "SWE-bench hôm nay", lines: ["Dễ chạy hơn, nhưng mất độ khó, độ phân biệt và độ bền", "Chiều cao: mức đọc từ biểu đồ radar không có thang số"], cap: "SWE-bench nay: dễ chạy hơn, nhưng mất độ khó và kém bền." },
  };
  var RADAR_BASE = RADAR.y2023.v;
  function propH(level) {
    return Math.round((0.25 + level * 0.3) * 100) / 100;
  }

  var A = ["aN"].concat(KIND);
  var B = ["bQ", "bE1", "bE2", "bX1", "bX2", "bX3", "bXL", "bD", "bN"];
  var C = ["cT1", "cT2", "cB", "cA", "cN"];
  var D = ["dM1", "dM2", "dM3", "dT", "dB", "dN"];
  var E = ["eIn", "eM", "eEnv", "eOut", "eG", "eS", "eN"];
  var F = ["fL", "fR", "fN"].concat(PROB_ID);
  var G = ["gL", "gR", "gN"].concat(ENV_ID);
  var H = ["hC1", "hC2", "hR1", "hR2", "hN"].concat(CELL);
  var I = ["iM", "iSc", "iAt", "iS", "iN"];
  var J = ["jN"].concat(PROP);
  var K = ["kF", "kR", "kT", "kH", "kTop", "kB", "kN"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: benchmark là gì ---
    { id: "aN", shape: "note", at: RA(0, 160), hidden: true, props: { size: 12, tone: "paper", title: "Benchmark = một bộ prompt + một thước đo", lines: ["Bài toán NLP: response = LM(prompt), ví dụ SQuAD, MultiNLI", "Agent: làm xong tác vụ qua nhiều lượt trong một môi trường"] } },

    // --- B: GPQA Diamond ---
    { id: "bQ", shape: "doc", at: RB(-360, 0), hidden: true, name: "Câu hỏi", props: { tone: "paper", label: "Câu hỏi" } },
    { id: "bE1", shape: "person", at: RB(-215, 0), hidden: true, name: "Chuyên gia 1", props: { tone: "violet", label: "Chuyên gia 1" } },
    { id: "bE2", shape: "person", at: RB(-75, 0), hidden: true, name: "Chuyên gia 2", props: { tone: "violet", label: "Chuyên gia 2" } },
    { id: "bX1", shape: "person", at: RB(45, 0), hidden: true, name: "Người ngoài ngành", props: { tone: "slate" } },
    { id: "bX2", shape: "person", at: RB(115, 0), hidden: true, name: "Người ngoài ngành", props: { tone: "slate" } },
    { id: "bX3", shape: "person", at: RB(185, 0), hidden: true, name: "Người ngoài ngành", props: { tone: "slate" } },
    { id: "bXL", shape: "note", at: RB(115, -75), hidden: true, props: { size: 11, tone: "slate", title: "3 người ngoài ngành, có Google" } },
    { id: "bD", shape: "slab", at: RB(340, 0), hidden: true, name: "Bộ Diamond", props: { w: 1.4, d: 1.4, h: 0.3, tone: "green", label: "Bộ Diamond" } },
    { id: "bN", shape: "note", at: RB(-20, 170), hidden: true, props: { size: 12, tone: "paper", title: "GPQA Diamond giữ một câu hỏi khi:", lines: ["Cả 2 chuyên gia đồng ý với đáp án", "Tối đa 1 trong 3 người ngoài ngành trả lời đúng"] } },

    // --- C: chat và an toàn ---
    { id: "cT1", shape: "note", at: RC(-190, -115), hidden: true, props: { size: 11, tone: "slate", title: "Tương quan với Chatbot Arena" } },
    { id: "cT2", shape: "note", at: RC(200, -115), hidden: true, props: { size: 11, tone: "slate", title: "AIR-Bench: số loại rủi ro mỗi tầng" } },
    { id: "cB", shape: "bars", at: RC(-190, 10), hidden: true, name: "Tương quan Spearman với Chatbot Arena", props: { values: [0.35, 0.87, 0.94, 0.98], labels: ["Độ dài", "MMLU", "MT-bench", "LC Alpaca"], max: 1, maxH: 2.0, gap: 1.6, bw: 0.55, showValues: true, highlight: 3, hlTone: "violet", format: function (v) { return v.toFixed(2).replace(".", ","); } }, info: "Độ dài câu trả lời một mình đã tương quan 0,35; LC AlpacaEval 2.0 tương quan 0,98." },
    { id: "cA", shape: "bars", at: RC(200, 10), hidden: true, name: "Phân loại rủi ro AIR 2024", props: { values: [4, 16, 45, 314], labels: ["Tầng 1", "Tầng 2", "Tầng 3", "Tầng 4"], max: 314, maxH: 2.0, gap: 1.4, bw: 0.5, showValues: true, highlight: 3, hlTone: "green", format: function (v) { return String(v); } }, info: "5.694 prompt, mỗi prompt thuộc một trong 314 loại rủi ro ở tầng 4." },
    { id: "cN", shape: "note", at: RC(0, 175), hidden: true, props: { size: 12, tone: "paper", title: "Chat chấm bằng tỉ lệ thắng hoặc Elo; an toàn đo việc từ chối", lines: ["LC AlpacaEval 2.0 tương quan với Chatbot Arena 0,98; riêng độ dài đã 0,35", "AIR-Bench: 5.694 prompt mô hình nên từ chối, chia vào 314 loại"] } },

    // --- D: vì sao benchmark quan trọng, và mặt tối ---
    { id: "dM1", shape: "box", at: RD(-350, 0), hidden: true, name: "Đo lường", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "📏", topSize: 14, label: "Đo lường" } },
    { id: "dM2", shape: "box", at: RD(-230, 0), hidden: true, name: "Định hướng", props: { w: 0.9, d: 0.9, h: 0.5, tone: "violet", top: "🧭", topSize: 14, label: "Định hướng" } },
    { id: "dM3", shape: "box", at: RD(-110, 0), hidden: true, name: "Giao tiếp", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "💬", topSize: 14, label: "Giao tiếp" } },
    { id: "dT", shape: "note", at: RD(180, -110), hidden: true, props: { size: 11, tone: "slate", title: "Ví dụ minh họa: tối ưu thẳng vào điểm đo" } },
    { id: "dB", shape: "bars", at: RD(180, 10), hidden: true, name: "Điểm đo và chất lượng thật", props: { values: [20, 20], labels: ["Điểm đo", "Chất lượng thật"], max: 100, maxH: 2.0, gap: 1.9, bw: 0.6, highlight: 1, hlTone: "red" } },
    { id: "dN", shape: "note", at: RD(-40, 170), hidden: true, props: { size: 12, tone: "paper", title: "Định luật Goodhart", lines: ["“Khi một thước đo thành mục tiêu, nó không còn là thước đo tốt.”", "Chấm bài luận theo độ dài thì nhận bài dài, chưa chắc bài hay"] } },

    // --- E: benchmark cho LM hay cho agent ---
    { id: "eIn", shape: "doc", at: RE(-360, 0), hidden: true, name: "Đầu vào", props: { tone: "paper", label: "Prompt" } },
    { id: "eM", shape: "chip", at: RE(-225, 0), hidden: true, name: "Hệ thống được chấm", props: { w: 1.1, tone: "violet", top: "LM", topSize: 13 } },
    { id: "eEnv", shape: "server", at: RE(-95, 0), hidden: true, name: "Môi trường", props: { units: 2, w: 1.1, tone: "slate", label: "Môi trường" }, info: "Repo, trang web, terminal, cơ sở dữ liệu hoặc người dùng mô phỏng." },
    { id: "eOut", shape: "doc", at: RE(40, 0), hidden: true, name: "Đầu ra", props: { tone: "amber", label: "Câu trả lời" } },
    { id: "eG", shape: "box", at: RE(175, 0), hidden: true, name: "Bộ chấm", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "✓", topSize: 14, label: "Bộ chấm" } },
    { id: "eS", shape: "slab", at: RE(305, 0), hidden: true, name: "Điểm", props: { w: 1.1, d: 1.1, h: 0.3, tone: "green", label: "Điểm" } },
    { id: "eN", shape: "note", at: RE(-30, 150), hidden: true, props: { size: 12, tone: "paper", title: MODE.lm.title, lines: MODE.lm.lines } },

    // --- F: đề bài ---
    { id: "fW", shape: "box", at: RF(-300, 0), hidden: true, name: "WebShop", props: { w: 0.9, d: 0.9, h: 0.5, tone: "paper", top: "🛒", topSize: 14, label: "WebShop" } },
    { id: "fS", shape: "box", at: RF(-100, 0), hidden: true, name: "SWE-bench", props: { w: 0.9, d: 0.9, h: 0.5, tone: "paper", top: "🐛", topSize: 14, label: "SWE-bench" } },
    { id: "fT", shape: "box", at: RF(100, 0), hidden: true, name: "τ-bench", props: { w: 0.9, d: 0.9, h: 0.5, tone: "paper", top: "💬", topSize: 14, label: "τ-bench" } },
    { id: "fC", shape: "box", at: RF(300, 0), hidden: true, name: "CodeClash", props: { w: 0.9, d: 0.9, h: 0.5, tone: "paper", top: "🏆", topSize: 14, label: "CodeClash" } },
    { id: "fL", shape: "note", at: RF(-300, -75), hidden: true, props: { size: 11, tone: "slate", title: "← chỉ dẫn đầy đủ" } },
    { id: "fR", shape: "note", at: RF(300, -75), hidden: true, props: { size: 11, tone: "slate", title: "mục tiêu mở →" } },
    { id: "fN", shape: "note", at: RF(0, 150), hidden: true, props: { size: 12, tone: "paper", title: PROB.webshop.title, lines: PROB.webshop.lines } },

    // --- G: môi trường ---
    { id: "gT", shape: "doc", at: RG(-290, 0), hidden: true, name: "TextWorld", props: { tone: "paper", label: "TextWorld" } },
    { id: "gW", shape: "box", at: RG(-145, 0), hidden: true, name: "WebShop", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "🛒", topSize: 14, label: "WebShop" } },
    { id: "gA", shape: "box", at: RG(0, 0), hidden: true, name: "WebArena", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "🌐", topSize: 14, label: "WebArena" } },
    { id: "gD", shape: "server", at: RG(145, 0), hidden: true, name: "SWE-bench, Terminal-Bench", props: { units: 2, w: 1.0, tone: "slate", label: "Docker" } },
    { id: "gO", shape: "box", at: RG(290, 0), hidden: true, name: "OSWorld", props: { w: 0.9, d: 0.9, h: 0.5, tone: "violet", top: "🖥", topSize: 14, label: "OSWorld" } },
    { id: "gL", shape: "note", at: RG(-290, -85), hidden: true, props: { size: 11, tone: "slate", title: "← mô phỏng" } },
    { id: "gR", shape: "note", at: RG(290, -85), hidden: true, props: { size: 11, tone: "slate", title: "thật →" } },
    { id: "gN", shape: "note", at: RG(0, 150), hidden: true, props: { size: 12, tone: "paper", title: ENV_NOTE[0].title, lines: ENV_NOTE[0].lines } },

    // --- H: lưới cách chấm ---
    { id: "hC1", shape: "note", at: RH(-100, -95), hidden: true, props: { size: 11, tone: "slate", title: "So với chuẩn cố định" } },
    { id: "hC2", shape: "note", at: RH(140, -95), hidden: true, props: { size: 11, tone: "slate", title: "So với agent hoặc người" } },
    { id: "hR1", shape: "note", at: RH(-330, -30), hidden: true, props: { size: 11, tone: "slate", title: "Đạt / trượt" } },
    { id: "hR2", shape: "note", at: RH(-330, 55), hidden: true, props: { size: 11, tone: "slate", title: "Điểm liên tục" } },
    { id: "hBS", shape: "slab", at: RH(-100, -40), hidden: true, name: "Nhị phân, cố định", props: { w: 1.4, d: 1.4, h: 0.3, tone: "paper", label: "Unit test" } },
    { id: "hBR", shape: "slab", at: RH(140, -40), hidden: true, name: "Nhị phân, tương đối", props: { w: 1.4, d: 1.4, h: 0.3, tone: "paper", label: "Thắng / thua" } },
    { id: "hCS", shape: "slab", at: RH(-100, 45), hidden: true, name: "Liên tục, cố định", props: { w: 1.4, d: 1.4, h: 0.3, tone: "paper", label: "Điểm từng phần" } },
    { id: "hCR", shape: "slab", at: RH(140, 45), hidden: true, name: "Liên tục, tương đối", props: { w: 1.4, d: 1.4, h: 0.3, tone: "paper", label: "Chuẩn hóa" } },
    { id: "hN", shape: "note", at: RH(0, 155), hidden: true, props: { size: 12, tone: "paper", title: GRADE.swe.title, lines: GRADE.swe.lines } },

    // --- I: giao thức đánh giá ---
    { id: "iM", shape: "chip", at: RI(-330, 0), hidden: true, name: "Cùng một mô hình", props: { w: 1.1, tone: "violet", top: "LM", topSize: 13, label: "Cùng mô hình" } },
    { id: "iSc", shape: "box", at: RI(-175, 0), hidden: true, name: "Scaffold", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "⚙", topSize: 14, label: "Scaffold tối giản" } },
    { id: "iAt", shape: "box", at: RI(-20, 0), hidden: true, name: "Số lần thử", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "1", topSize: 14, label: "Số lần thử" } },
    { id: "iS", shape: "box", at: RI(150, 0), hidden: true, name: "Điểm trên benchmark", props: { w: 0.9, d: 0.9, h: protoH(48), tone: "green", top: "48%", topSize: 12, label: "Điểm" } },
    { id: "iN", shape: "note", at: RI(-90, 150), hidden: true, props: { size: 12, tone: "paper", title: "Khớp giao thức của benchmark; lệch thì nói rõ", lines: ["Scaffold + công cụ · ngân sách lượt, thời gian, chi phí", "Thiết lập mô hình · số lần thử · internet + tài nguyên"] } },

    // --- J: bảy tính chất ---
    { id: "jN", shape: "note", at: RJ(0, 150), hidden: true, props: { size: 12, tone: "paper", title: RADAR.y2023.title, lines: RADAR.y2023.lines } },

    // --- K: điểm số đáng tin ---
    { id: "kF", shape: "box", at: RK(-350, 0), hidden: true, name: "Công bằng", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "⚖", topSize: 14, label: "Công bằng" } },
    { id: "kR", shape: "box", at: RK(-250, 0), hidden: true, name: "Tái lập", props: { w: 0.9, d: 0.9, h: 0.5, tone: "violet", top: "📌", topSize: 14, label: "Tái lập" } },
    { id: "kT", shape: "box", at: RK(-150, 0), hidden: true, name: "Minh bạch", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "🔍", topSize: 14, label: "Minh bạch" } },
    { id: "kH", shape: "box", at: RK(-50, 0), hidden: true, name: "Trung thực", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "✋", topSize: 14, label: "Trung thực" } },
    { id: "kTop", shape: "note", at: RK(200, -110), hidden: true, props: { size: 11, tone: "slate", title: "DeepSWE, pass@1 trên 4 lần chạy" } },
    { id: "kB", shape: "bars", at: RK(200, 10), hidden: true, name: "pass@1 (%)", props: { values: [70, 67], labels: ["Fable 5", "GPT-5.5"], max: 80, maxH: 2.0, gap: 1.8, bw: 0.6, showValues: true, highlight: 0, hlTone: "amber", format: function (v) { return v + "%"; } }, info: "claude-fable-5 [max] và gpt-5.5 [xhigh], harness mini-SWE-agent." },
    { id: "kN", shape: "note", at: RK(-50, 165), hidden: true, props: { size: 12, tone: "paper", title: "70% hay 67%?", lines: ["Chênh 3 điểm, nằm trong sai số (±4% và ±6%)", "Chi phí mỗi tác vụ: 21,63 USD so với 7,23 USD"] } },

    // --- S: tóm tắt ---
    { id: "s1", shape: "box", at: RS(-330, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "1", label: "Đề bài" } },
    { id: "s2", shape: "box", at: RS(-200, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "slate", top: "2", label: "Môi trường" } },
    { id: "s3", shape: "box", at: RS(-70, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "3", label: "Cách chấm" } },
    { id: "s4", shape: "box", at: RS(60, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "4", label: "Giao thức" } },
    { id: "s5", shape: "box", at: RS(195, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "5", label: "Nhiều benchmark" } },
    { id: "s6", shape: "slab", at: RS(360, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Bài 13 · LLM-as-Judge →" } },
  ];

  KIND.forEach(function (id, i) {
    ents.push({ id: id, shape: "slab", at: RA(-300 + i * 150, -10), hidden: true, name: KIND_LABEL[i], props: { w: 1.3, d: 1.3, h: 0.3 + i * 0.12, tone: KIND_TONE[i], label: KIND_LABEL[i] } });
  });
  PROP.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RJ(-300 + i * 100, 0), hidden: true, name: PROP_LABEL[i], props: { w: 0.8, d: 0.8, h: propH(RADAR_BASE[i]), tone: "indigo", label: PROP_LABEL[i] } });
  });

  // GPQA: trạng thái đầu vòng lặp trùng với thuộc tính gốc của từng người kiểm
  var bReset = [
    { at: 0, set: "bE1", props: { tone: "violet" } },
    { at: 0, set: "bE2", props: { tone: "violet" } },
    { at: 0, set: "bX1", props: { tone: "slate" } },
    { at: 0, set: "bX2", props: { tone: "slate" } },
    { at: 0, set: "bX3", props: { tone: "slate" } },
  ];
  // Môi trường: mỗi nhịp sáng một môi trường và đổi ghi chú tương ứng
  var gActs = [];
  ENV_ID.forEach(function (id, i) {
    gActs.push({ at: i * 1100, set: "gN", props: ENV_NOTE[i] });
    gActs.push({ at: i * 1100 + 100, pulse: id });
    if (i < ENV_ID.length - 1) gActs.push({ at: i * 1100 + 300, from: id, to: ENV_ID[i + 1], tone: "slate", dur: 700 });
  });

  Sim.register("cs329z/thiet-ke-benchmark", {
    entities: ents,
    steps: [
      // 1 · Benchmark là gì
      {
        show: A,
        camera: { focus: A, pad: 0.08 },
        caption: "Benchmark đo xem hệ thống LM có thật sự tiến bộ không.",
        loop: true,
        timeline: [
          { at: 200, from: "aK1", to: "aK2", text: "khó hơn", tone: "indigo", dur: 700 },
          { at: 1000, from: "aK2", to: "aK3", tone: "violet", dur: 700 },
          { at: 1800, from: "aK3", to: "aK4", tone: "green", dur: 700 },
          { at: 2600, from: "aK4", to: "aK5", text: "nhiều lượt", tone: "pink", dur: 700 },
          { at: 3400, pulse: "aK5" },
        ],
      },
      // 2 · Đề thi khó dần: bộ lọc GPQA Diamond
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        caption: "GPQA Diamond: chuyên gia phải đồng ý, người ngoài phải bí.",
        loop: true,
        timeline: bReset.concat([
          { at: 200, from: "bQ", to: "bE1", text: "câu hỏi", tone: "indigo", dur: 700 },
          { at: 1000, set: "bE1", props: { tone: "red" } },
          { at: 1100, from: "bE1", to: "bQ", text: "chọn sai, góp ý", tone: "red", dur: 800 },
          { at: 2000, pulse: "bQ" },
          { at: 2200, from: "bQ", to: "bE2", text: "câu đã sửa", tone: "indigo", dur: 900 },
          { at: 3100, set: "bE2", props: { tone: "green" } },
          { at: 3100, set: "bE1", props: { tone: "green" } },
          { at: 3300, from: "bE2", to: "bX1", tone: "slate", dur: 600 },
          { at: 3300, from: "bE2", to: "bX2", text: "kiểm chéo", tone: "slate", dur: 700 },
          { at: 3300, from: "bE2", to: "bX3", tone: "slate", dur: 800 },
          { at: 4200, set: "bX1", props: { tone: "red" } },
          { at: 4200, set: "bX2", props: { tone: "green" } },
          { at: 4200, set: "bX3", props: { tone: "red" } },
          { at: 4500, from: "bX3", to: "bD", text: "1/3 đúng → giữ", tone: "green", dur: 900 },
          { at: 5500, pulse: "bD" },
        ]),
      },
      // 3 · So sánh: benchmark chat và an toàn
      {
        hide: B,
        show: C,
        camera: { focus: C, pad: 0.08 },
        caption: "Chat chấm bằng tỉ lệ thắng; an toàn đo việc từ chối.",
        loop: true,
        timeline: [
          { at: 300, pulse: "cB" },
          { at: 1500, pulse: "cA" },
        ],
      },
      // 4 · Vì sao benchmark quan trọng, và Goodhart
      {
        hide: C,
        show: D,
        camera: { focus: D, pad: 0.08 },
        caption: "Khi thước đo thành mục tiêu, nó không còn đo đúng nữa.",
        loop: true,
        timeline: [
          { at: 0, set: "dB", props: { values: [20, 20] } },
          { at: 200, pulse: "dM1" },
          { at: 400, pulse: "dM2" },
          { at: 600, pulse: "dM3" },
          { at: 800, from: "dM3", to: "dB", text: "tối ưu", tone: "red", dur: 800 },
          { at: 1700, set: "dB", props: { values: [40, 35] } },
          { at: 2400, set: "dB", props: { values: [60, 45] } },
          { at: 3100, set: "dB", props: { values: [80, 40] } },
          { at: 3800, set: "dB", props: { values: [95, 25] } },
          { at: 4000, pulse: "dB" },
        ],
      },
      // 5 · Thử tay: benchmark cho LM hay cho agent
      {
        hide: D,
        show: ["eIn", "eM", "eOut", "eG", "eS", "eN"],
        camera: { focus: E, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "loai",
            label: "Benchmark",
            options: [
              { value: "lm", label: "Cho LM" },
              { value: "agent", label: "Cho agent" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = MODE[s.loai];
          var agent = s.loai === "agent";
          api.setVisible("eEnv", agent);
          api.setProps("eIn", { label: o.input });
          api.setProps("eM", { top: o.top });
          api.setProps("eOut", { label: o.out });
          api.setProps("eN", { title: o.title, lines: o.lines });
          api.highlight(agent ? ["eEnv"] : ["eM"]);
          api.caption(o.cap);
          api.play(
            agent
              ? [
                  { at: 200, from: "eIn", to: "eM", text: "tác vụ", tone: "indigo", dur: 700 },
                  { at: 1000, from: "eM", to: "eEnv", text: "hành động", tone: "violet", dur: 600 },
                  { at: 1700, from: "eEnv", to: "eM", text: "quan sát", tone: "slate", dur: 600 },
                  { at: 2400, from: "eM", to: "eEnv", text: "hành động", tone: "violet", dur: 600 },
                  { at: 3100, from: "eEnv", to: "eM", text: "quan sát", tone: "slate", dur: 600 },
                  { at: 3800, from: "eEnv", to: "eOut", text: "trạng thái cuối", tone: "amber", dur: 800 },
                  { at: 4700, from: "eOut", to: "eG", text: "chạy test", tone: "indigo", dur: 700 },
                  { at: 5500, from: "eG", to: "eS", tone: "green", dur: 600 },
                  { at: 6100, pulse: "eS" },
                ]
              : [
                  { at: 200, from: "eIn", to: "eM", text: "prompt", tone: "indigo", dur: 700 },
                  { at: 1000, from: "eM", to: "eOut", text: "trả lời", tone: "amber", dur: 900 },
                  { at: 2000, from: "eOut", to: "eG", text: "so đáp án", tone: "indigo", dur: 700 },
                  { at: 2800, from: "eG", to: "eS", tone: "green", dur: 600 },
                  { at: 3400, pulse: "eS" },
                ],
            { loop: true }
          );
        },
      },
      // 6 · Thử tay: đề bài, từ chỉ dẫn đầy đủ tới mục tiêu mở
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "de",
            label: "Đề bài",
            options: [
              { value: "webshop", label: "WebShop" },
              { value: "swe", label: "SWE-bench" },
              { value: "tau", label: "τ-bench" },
              { value: "clash", label: "CodeClash" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = PROB[s.de];
          PROB_ID.forEach(function (id, i) {
            api.setProps(id, { tone: i === o.i ? "indigo" : "paper" });
          });
          api.setProps("fN", { title: o.title, lines: o.lines });
          api.highlight([PROB_ID[o.i]]);
          api.caption(o.cap);
          api.play([{ at: 200, pulse: PROB_ID[o.i] }], { loop: true });
        },
      },
      // 7 · Môi trường: từ mô phỏng tới thật
      {
        hide: F,
        show: G,
        camera: { focus: G, pad: 0.08 },
        caption: "Môi trường đi từ trò chơi chữ tới máy ảo thật.",
        loop: true,
        timeline: gActs,
      },
      // 8 · Thử tay: cách chấm
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "cham",
            label: "Benchmark",
            options: [
              { value: "swe", label: "SWE-bench" },
              { value: "clash", label: "CodeClash" },
              { value: "webshop", label: "WebShop" },
              { value: "airs", label: "AIRS-bench" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = GRADE[s.cham];
          CELL.forEach(function (id, i) {
            api.setProps(id, { tone: i === o.i ? "green" : "paper" });
          });
          api.setProps("hN", { title: o.title, lines: o.lines });
          api.highlight([CELL[o.i]]);
          api.caption(o.cap);
          api.play([{ at: 200, pulse: CELL[o.i] }], { loop: true });
        },
      },
      // 9 · Thử tay: giao thức đánh giá
      {
        hide: H,
        show: I,
        camera: { focus: I, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "gt",
            label: "Cách chạy",
            options: [
              { value: "min", label: "Tối giản ×1" },
              { value: "custom", label: "Tùy biến ×1" },
              { value: "best5", label: "Tùy biến ×5" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = PROTO[s.gt];
          api.setProps("iSc", { label: o.sc });
          api.setProps("iAt", { top: o.n });
          api.setProps("iS", { h: protoH(o.v), top: o.v + "%" });
          api.highlight(s.gt === "min" ? ["iS"] : s.gt === "custom" ? ["iSc"] : ["iAt"]);
          api.caption(o.cap);
          api.play(
            [
              { at: 200, from: "iM", to: "iSc", text: "chạy", tone: "violet", dur: 700 },
              { at: 1000, from: "iSc", to: "iAt", tone: "amber", dur: 700 },
              { at: 1800, from: "iAt", to: "iS", text: o.pkt, tone: "indigo", dur: 800 },
              { at: 2700, pulse: "iS" },
            ],
            { loop: true }
          );
        },
      },
      // 10 · Thử tay: bảy tính chất của một benchmark tốt
      {
        hide: I,
        show: J,
        camera: { focus: J, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "swe",
            label: "SWE-bench",
            options: [
              { value: "y2023", label: "Năm 2023" },
              { value: "nay", label: "Hôm nay" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = RADAR[s.swe];
          var changed = [];
          PROP.forEach(function (id, i) {
            var d = o.v[i] - RADAR_BASE[i];
            api.setProps(id, { h: propH(o.v[i]), tone: d < 0 ? "amber" : d > 0 ? "green" : "indigo" });
            if (d) changed.push(id);
          });
          api.setProps("jN", { title: o.title, lines: o.lines });
          api.highlight(changed);
          api.caption(o.cap);
          api.play(
            changed.map(function (id, k) {
              return { at: 200 + k * 300, pulse: id };
            }),
            { loop: true }
          );
        },
      },
      // 11 · Điểm số đáng tin
      {
        hide: J,
        show: K,
        camera: { focus: K, pad: 0.08 },
        caption: "Điểm đáng tin: công bằng, tái lập, minh bạch, trung thực.",
        loop: true,
        timeline: [
          { at: 200, pulse: "kF" },
          { at: 600, pulse: "kR" },
          { at: 1000, pulse: "kT" },
          { at: 1200, from: "kT", to: "kB", text: "± sai số, chi phí", tone: "amber", dur: 900 },
          { at: 2200, pulse: "kB" },
          { at: 2600, pulse: "kH" },
        ],
      },
      // 12 · Tóm tắt
      {
        hide: K,
        show: S,
        camera: { focus: S, pad: 0.08 },
        caption: "Benchmark là phương tiện chính để đo một hệ thống agent.",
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
