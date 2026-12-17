// Cảnh bài 7 · Kiến trúc bộ nhớ (CS329Z, bài giảng 7)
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

  // ---- Bước 2: giữ trạng thái (Du và cộng sự, 2025) ----
  var SLOTS = [
    ["đi từ đâu?", "San Francisco", "Nơi đi: San Francisco"],
    ["tới đâu?", "Sydney", "Nơi đến: Sydney"],
    ["ngày nào?", "3/3", "Ngày: 3/3"],
    ["hãng nào?", "United", "Hãng: United Airlines"],
    ["hạng ghế?", "phổ thông", "Hạng: phổ thông"],
  ];

  // ---- Bước 3: bốn loại bộ nhớ (CoALA) ----
  var TYPES = {
    lam: { hl: "mW", bub: "mBW", title: "Bộ nhớ làm việc", lines: ["Thứ agent đang thấy và suy luận:", "quan sát, mục tiêu, input, suy nghĩ", "Thường chính là cửa sổ ngữ cảnh"], cap: "Bộ nhớ làm việc lấy ký ức dài hạn vào ngữ cảnh." },
    epi: { hl: "mE", bub: "mBE", title: "Episodic · trải nghiệm", lines: ["Chuỗi hành vi đã qua, thường là log thô", "Trong ngữ cảnh: hội thoại được truy xuất", "Trong trọng số: không áp dụng"], cap: "Episodic: nhật ký những gì đã xảy ra." },
    sem: { hl: "mS", bub: "mBS", title: "Semantic · kiến thức", lines: ["Sự thật về thế giới và người dùng", "Trong ngữ cảnh: sự thật được truy xuất", "Trong trọng số: kiến thức tiền huấn luyện"], cap: "Semantic: điều người ta hay gọi là bộ nhớ chatbot." },
    pro: { hl: "mP", bub: "mBP", title: "Procedural · kỹ năng", lines: ["Biết làm thế nào", "Trong ngữ cảnh: kỹ năng được truy xuất", "Trong trọng số: khả năng làm theo chỉ dẫn"], cap: "Procedural: kỹ năng, ví dụ một file SKILL.md." },
  };
  var TYPE_BUBS = ["mBW", "mBE", "mBS", "mBP"];

  // ---- Bước 4: lưu ở đâu ----
  var STORE = {
    fs: { title: "Hệ thống file", lines: ["AGENTS.md, /skills/…/SKILL.md (kỹ năng)", "/knowledge/*.md (kiến thức)", "/conversations/*.json (trải nghiệm)"], cap: "Mỗi ký ức là một file; grep, ls là công cụ." },
    db: { title: "Database", lines: ["Vector database: tìm theo nghĩa", "SQLite: lọc theo metadata", "BM25: khớp đúng từ"], cap: "Tìm những ký ức gần nghĩa nhất với câu hỏi." },
    kg: { title: "Knowledge graph (như Zep)", lines: ["Nút: người, công ty, chủ đề…", "Cạnh: quan hệ, có thể kèm thời hạn", "Ba tầng: đoạn thô → thực thể → cụm"], cap: "Đi theo cạnh, xem cả thời hạn của quan hệ." },
  };

  // ---- Bước 5: Voyager (số vòng prompt để mở từng cấp công cụ) ----
  var TIER = ["vT0", "vT1", "vT2", "vT3"];
  var TIER_NAME = ["Gỗ", "Đá", "Sắt", "Kim cương"];
  var VOY = {
    voy: { name: "Voyager", it: [6, 11, 21, 102], lib: true, title: "Voyager · thư viện kỹ năng", lines: ["Khóa: embedding đoạn mô tả kỹ năng", "Giá trị: chính đoạn code chạy được", "Việc mới: lấy 5 kỹ năng liên quan nhất"] },
    nolib: { name: "Voyager", it: [7, 9, 29, null], lib: false, title: "Voyager không thư viện kỹ năng", lines: ["Gỗ, đá, sắt vẫn mở được", "Kim cương: không lần nào đạt"] },
    auto: { name: "AutoGPT", it: [92, 94, 135, null], lib: false, title: "AutoGPT", lines: ["Cần gần 100 vòng cho mỗi cấp", "Kim cương: không đạt"] },
    react: { name: "ReAct", it: [null, null, null, null], lib: false, title: "ReAct, Reflexion", lines: ["0/3 lần chạy ở mọi cấp", "Không mở được cấp nào"] },
  };

  // ---- Bước 6: MemGPT ----
  var FN = {
    app: { cap: "Sắp đầy: tự ghi điều quan trọng vào working context.", code: ["working_context.append(", '  "Birthday is February 7")', "working_context.append(", '  "Boyfriend named James")'] },
    rep: { cap: "Sửa một ký ức cũ bằng replace.", code: ["working_context.replace(", '  "Boyfriend named James",', '  "Ex-boyfriend named James")'] },
    rec: { cap: "Tìm lịch sử: James và bạn quen nhau ở Six Flags.", code: ['recall_storage.search("six flags")', "→ 3 trên 3 kết quả (trang 1/1)"] },
    arc: { cap: "Tìm trong kho tài liệu, lật từng trang kết quả.", code: ['archival_storage.search("nobel physics")', "→ 10 trên 124 kết quả (trang 1/13)", 'archival_storage.search(…, page=2)'] },
  };

  // ---- Bước 8: Mem0 (tin nhắn và ký ức là ví dụ minh họa) ----
  var MEM0 = {
    add: { msg: "“Mình mới nuôi một con mèo”", cand: "ký ức mới: nuôi một con mèo", op: "ADD", tone: "green", cap: "Chưa có ký ức nào giống: ADD." },
    upd: { msg: "“Mình bị dị ứng gluten rồi”", cand: "ký ức mới: dị ứng gluten", op: "UPDATE", tone: "amber", cap: "Mâu thuẫn với ký ức cũ: UPDATE." },
    del: { msg: "“Quên ngày sinh nhật của mình đi”", cand: "yêu cầu: bỏ ngày sinh nhật", op: "DELETE", tone: "red", cap: "Người dùng muốn quên: DELETE." },
    noop: { msg: "“Ừ, cảm ơn nhé”", cand: "không có gì đáng nhớ", op: "NOOP", tone: "slate", cap: "Không có gì đáng nhớ: NOOP." },
  };

  // ---- Bước 9: bốn benchmark (xanh = đạt, vàng = một phần, theo slide) ----
  var LAMP = ["kL1", "kL2", "kL3", "kL4"];
  var BENCH = {
    loco: { lamp: ["amber", "amber", "green", "green"], h: 0.5, tok: "~16 nghìn token", title: "LoCoMo", lines: ["Hội thoại giả lập giữa hai người dùng", "Top-50: độ phủ 82,7% mà F1 chỉ 40,5", "Tìm đúng chưa chắc đã dùng đúng"] },
    pmem: { lamp: ["amber", "green", "amber", "green"], h: 1.3, tok: "tới gần 1 triệu token", title: "PersonaMem", lines: ["Người dùng – trợ lý, sở thích đổi dần", "Câu hỏi trắc nghiệm", "Mem0 và RAG đều giúp tăng điểm rõ"] },
    lme: { lamp: ["amber", "green", "green", "green"], h: 2.2, tok: "25–115 triệu token", title: "LongMemEval-v2", lines: ["Trajectory của web agent", "Chỉ vài trajectory chứa câu trả lời", "Bộ nhớ dạng file thắng truy xuất"] },
    arena: { lamp: ["green", "green", "green", "green"], h: 0.8, tok: "40 nghìn+ token", title: "MemoryArena", lines: ["Chuỗi việc con nối tiếp, 4 môi trường", "Thành công TB tốt nhất chỉ 0,20", "Bộ điều khiển bộ nhớ lại kém nhất"] },
  };

  var A = ["uS2", "uS12", "uS20", "uTl", "uB2", "uB12", "uB20", "uAg"];
  var Ax = A.concat(["uGood", "uBad"]);
  var B = ["vOld", "vRet", "vAg", "vUs", "vN", "vCt"];
  var C = ["mW", "mP", "mS", "mE", "mN"];
  var Cx = C.concat(TYPE_BUBS);
  var D = ["dAg", "dQ", "dFs", "dDb", "dK1", "dK2", "dKe", "dKt", "dKg", "dN"];
  var E = ["vAgt", "vLib", "vN2"].concat(TIER);
  var F = ["gUs", "gSys", "gWc", "gFifo", "gWin", "gFx", "gRc", "gAr", "gN"];
  var Fx = F.concat(["gAl", "gOut"]);
  var G = ["iIs", "iQ", "iM1", "iM2", "iM3", "iM4", "iM5", "iR", "iN"];
  var Gx = G.concat(["iA"]);
  var H = ["hMsg", "hEx", "hUp", "hM1", "hM2", "hM3", "hDb"];
  var Hx = H.concat(["hM4", "hCand", "hOp"]);
  var I = LAMP.concat(["bH", "bN"]);
  var J = ["jUs", "jMem", "jAg", "jOut", "jN"];
  var Jx = J.concat(["jB1", "jB2", "jRes"]);
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: vì sao cần nhớ (ví dụ PersonaMem) ---
    { id: "uS2", shape: "slab", at: RA(-260, -80), hidden: true, props: { w: 1.2, d: 1.2, h: 0.2, tone: "paper", label: "Phiên 2 · 2/2020" } },
    { id: "uS12", shape: "slab", at: RA(-60, -80), hidden: true, props: { w: 1.2, d: 1.2, h: 0.2, tone: "paper", label: "Phiên 12 · 4/2023" } },
    { id: "uS20", shape: "slab", at: RA(140, -80), hidden: true, props: { w: 1.2, d: 1.2, h: 0.2, tone: "paper", label: "Phiên 20 · 11/2024" } },
    { id: "uTl", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RA(-260, -80, 0.05), to: RA(140, -80, 0.05), route: "direct", tone: "slate", arrow: true } },
    { id: "uB2", shape: "bubble", at: RA(-260, -80), hidden: true, props: { text: "Thích đồ Ý, nhất là pizza", tone: "paper", z: 1.6 } },
    { id: "uB12", shape: "bubble", at: RA(-60, -80), hidden: true, props: { text: "Dị ứng gluten → đồ Địa Trung Hải", tone: "amber", z: 2.4 } },
    { id: "uB20", shape: "bubble", at: RA(140, -80), hidden: true, props: { text: "Tối nay nấu gì?", tone: "indigo", z: 1.6 } },
    { id: "uAg", shape: "chip", at: RA(-100, 110), hidden: true, name: "Agent", props: { w: 1.2, tone: "violet", label: "Agent" } },
    { id: "uGood", shape: "bubble", at: RA(150, 110), hidden: true, props: { text: "✓ Hải sản Địa Trung Hải, không gluten", tone: "green", z: 2.3 } },
    { id: "uBad", shape: "bubble", at: RA(150, 110), hidden: true, props: { text: "✗ “Bạn thích đồ Ý mà” → gợi ý mì Ý", tone: "red", z: 0.9 } },

    // --- B: giữ trạng thái ---
    { id: "vOld", shape: "doc", at: RB(-380, 0), hidden: true, props: { tone: "paper", label: "Phiên trước" } },
    { id: "vRet", shape: "cylinder", at: RB(-230, 0), hidden: true, name: "Bộ truy xuất", props: { r: 0.55, h: 0.7, tone: "amber", label: "Bộ truy xuất" } },
    { id: "vAg", shape: "chip", at: RB(-60, 0), hidden: true, props: { w: 1.2, tone: "violet", label: "Agent" } },
    { id: "vUs", shape: "person", at: RB(100, 0), hidden: true, props: { tone: "indigo", label: "Người dùng" } },
    { id: "vCt", shape: "bubble", at: RB(-60, 0), hidden: true, props: { text: "Lượt: 0", tone: "paper", z: 2.3 } },
    { id: "vN", shape: "note", at: RB(230, 60), hidden: true, props: { size: 12, tone: "paper", title: "Vé máy bay", lines: [""] } },

    // --- C: bốn loại bộ nhớ ---
    { id: "mP", shape: "box", at: RC(-240, -45), hidden: true, name: "Procedural", props: { w: 1.1, d: 1.1, h: 0.6, tone: "green", top: "📜", topSize: 15, label: "Procedural" } },
    { id: "mS", shape: "cylinder", at: RC(0, -55), hidden: true, name: "Semantic", props: { r: 0.6, h: 0.8, tone: "indigo", label: "Semantic" } },
    { id: "mE", shape: "doc", at: RC(240, -45), hidden: true, name: "Episodic", props: { tone: "paper", label: "Episodic" } },
    { id: "mW", shape: "chip", at: RC(0, 55), hidden: true, name: "Bộ nhớ làm việc", props: { w: 1.4, tone: "violet", label: "Bộ nhớ làm việc" } },
    { id: "mBW", shape: "bubble", at: RC(0, 55), hidden: true, props: { text: "mục tiêu · quan sát · suy nghĩ", tone: "violet", z: 1.4 } },
    { id: "mBE", shape: "bubble", at: RC(240, -45), hidden: true, props: { text: "13/2: Isabella đang viết nhật ký", tone: "paper", z: 1.6 } },
    { id: "mBS", shape: "bubble", at: RC(0, -55), hidden: true, props: { text: "có con gái 2 tuổi tên Lina", tone: "indigo", z: 2 } },
    { id: "mBP", shape: "bubble", at: RC(-240, -45), hidden: true, props: { text: "SKILL.md: màu và font thương hiệu", tone: "green", z: 1.8 } },
    { id: "mN", shape: "note", at: RC(260, 145), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- D: lưu ở đâu (dữ kiện là ví dụ minh họa) ---
    { id: "dAg", shape: "chip", at: RD(-360, 0), hidden: true, props: { w: 1.2, tone: "violet", label: "Agent" } },
    { id: "dQ", shape: "bubble", at: RD(-360, 0), hidden: true, props: { text: "Alice giờ làm ở đâu?", tone: "indigo", z: 2.3 } },
    { id: "dFs", shape: "doc", at: RD(-150, 0), hidden: true, name: "Hệ thống file", props: { tone: "paper", label: "Hệ thống file" } },
    { id: "dDb", shape: "cylinder", at: RD(40, 0), hidden: true, name: "Database", props: { r: 0.6, h: 0.8, tone: "indigo", label: "Database" } },
    { id: "dK1", shape: "box", at: RD(220, 0), hidden: true, props: { w: 0.6, d: 0.6, h: 0.3, tone: "violet", label: "Alice" } },
    { id: "dK2", shape: "box", at: RD(360, 0), hidden: true, props: { w: 0.6, d: 0.6, h: 0.3, tone: "green", label: "Công ty X" } },
    { id: "dKe", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RD(220, 0, 0.15), to: RD(360, 0, 0.15), route: "direct", tone: "slate", arrow: true } },
    { id: "dKt", shape: "bubble", at: RD(290, 0), hidden: true, props: { text: "làm ở · đến 3/2026", tone: "paper", z: 1.35, size: 11 } },
    { id: "dKg", shape: "bubble", at: RD(290, 0), hidden: true, props: { text: "Knowledge graph", tone: "paper", z: 2.5 } },
    { id: "dN", shape: "note", at: RD(-60, 150), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- E: Voyager ---
    { id: "vAgt", shape: "chip", at: RE(-430, 0), hidden: true, props: { w: 1.2, tone: "violet", label: "Voyager" } },
    { id: "vLib", shape: "cylinder", at: RE(-430, 105), hidden: true, name: "Thư viện kỹ năng", props: { r: 0.55, h: 0.6, tone: "amber", label: "Thư viện kỹ năng" }, info: "Mỗi kỹ năng: khóa = embedding đoạn mô tả, giá trị = code." },
    { id: "vN2", shape: "note", at: RE(60, 150), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- F: MemGPT ---
    { id: "gUs", shape: "person", at: RF(-410, 0), hidden: true, props: { tone: "indigo", label: "Người dùng" } },
    { id: "gSys", shape: "box", at: RF(-280, 0), hidden: true, name: "System", props: { w: 0.9, d: 0.9, h: 0.4, tone: "ink", label: "System · chỉ đọc" } },
    { id: "gWc", shape: "box", at: RF(-150, 0), hidden: true, name: "Working context", props: { w: 0.9, d: 0.9, h: 0.4, tone: "violet", label: "Working context" }, info: "Đọc-ghi qua hàm: append, replace." },
    { id: "gFifo", shape: "box", at: RF(-20, 0), hidden: true, name: "Hàng đợi FIFO", props: { w: 0.9, d: 0.9, h: 0.4, tone: "indigo", label: "Hàng đợi FIFO" }, info: "Tin nhắn vào trước ra trước; tin cũ bị đẩy sang recall storage." },
    { id: "gWin", shape: "bubble", at: RF(-150, 0), hidden: true, props: { text: "Cửa sổ ngữ cảnh", tone: "paper", z: 2.5, size: 11 } },
    { id: "gFx", shape: "chip", at: RF(140, 0), hidden: true, name: "Bộ thực thi hàm", props: { w: 1.1, tone: "violet", label: "Bộ thực thi hàm" } },
    { id: "gRc", shape: "cylinder", at: RF(300, -50), hidden: true, name: "Recall storage", props: { r: 0.55, h: 0.6, tone: "slate", label: "Recall storage" }, info: "Toàn bộ lịch sử tin nhắn; tìm theo chuỗi hoặc ngày." },
    { id: "gAr", shape: "cylinder", at: RF(300, 60), hidden: true, name: "Archival storage", props: { r: 0.55, h: 0.6, tone: "amber", label: "Archival storage" }, info: "Vector database cho tài liệu và ký ức dài hạn." },
    { id: "gAl", shape: "bubble", at: RF(-150, 0), hidden: true, props: { text: "⚠ Memory Pressure", tone: "red", z: 1.4 } },
    { id: "gOut", shape: "bubble", at: RF(-410, 0), hidden: true, props: { text: "", tone: "green", z: 2.3 } },
    { id: "gN", shape: "note", at: RF(-180, 160), hidden: true, props: { size: 12, mono: true, tone: "paper", title: "Hàm được gọi", lines: [""] } },

    // --- G: Generative Agents ---
    { id: "iIs", shape: "person", at: RG(-300, -100), hidden: true, props: { tone: "pink", label: "Isabella" } },
    { id: "iQ", shape: "bubble", at: RG(-300, -100), hidden: true, props: { text: "Bạn mong chờ điều gì nhất?", tone: "indigo", z: 2.4 } },
    { id: "iM4", shape: "box", at: RG(-260, 30), hidden: true, props: { w: 0.7, d: 0.7, h: 0.35, tone: "paper", label: "bàn trống" } },
    { id: "iM1", shape: "box", at: RG(-140, 30), hidden: true, props: { w: 0.7, d: 0.7, h: 0.35, tone: "paper", label: "tiệc Valentine" } },
    { id: "iM5", shape: "box", at: RG(-20, 30), hidden: true, props: { w: 0.7, d: 0.7, h: 0.35, tone: "paper", label: "viết nhật ký" } },
    { id: "iM2", shape: "box", at: RG(100, 30), hidden: true, props: { w: 0.7, d: 0.7, h: 0.35, tone: "paper", label: "đồ trang trí" } },
    { id: "iM3", shape: "box", at: RG(220, 30), hidden: true, props: { w: 0.7, d: 0.7, h: 0.35, tone: "paper", label: "ý tưởng tiệc" } },
    { id: "iR", shape: "chip", at: RG(100, -100), hidden: true, name: "Truy xuất", props: { w: 1.1, tone: "violet", label: "Truy xuất top-3" } },
    { id: "iA", shape: "bubble", at: RG(-300, -100), hidden: true, props: { text: "Mình mong bữa tiệc Valentine ở Hobbs Cafe!", tone: "green", z: 2.4 } },
    { id: "iN", shape: "note", at: RG(-20, 170), hidden: true, props: { size: 12, tone: "paper", title: "điểm = độ mới + độ quan trọng + độ liên quan", lines: ["tiệc Valentine: 0,91 + 0,63 + 0,80 = 2,34", "đồ trang trí: 0,87 + 0,63 + 0,71 = 2,21", "ý tưởng tiệc: 0,85 + 0,73 + 0,62 = 2,20"] } },

    // --- H: Mem0 ---
    { id: "hMsg", shape: "doc", at: RH(-395, 0), hidden: true, props: { tone: "paper", label: "" } },
    { id: "hEx", shape: "chip", at: RH(-205, 0), hidden: true, name: "Pha trích xuất", props: { w: 1.1, tone: "violet", label: "Pha trích xuất" }, info: "LLM đọc tóm tắt, vài tin nhắn gần nhất và tin mới, rút ra ký ức ứng viên." },
    { id: "hUp", shape: "chip", at: RH(-70, 0), hidden: true, name: "Pha cập nhật", props: { w: 1.1, tone: "indigo", label: "Pha cập nhật" }, info: "Lấy các ký ức giống nhất, rồi gọi công cụ: ADD, UPDATE, DELETE hoặc NOOP." },
    { id: "hCand", shape: "bubble", at: RH(-205, 0), hidden: true, props: { text: "", tone: "violet", z: 2.3 } },
    { id: "hOp", shape: "bubble", at: RH(-70, 0), hidden: true, props: { text: "", tone: "paper", z: 1.6 } },
    { id: "hM1", shape: "box", at: RH(90, -45), hidden: true, props: { w: 0.8, d: 0.8, h: 0.3, tone: "paper", label: "Thích đồ Ý, nhất là pizza" } },
    { id: "hM2", shape: "box", at: RH(280, -45), hidden: true, props: { w: 0.8, d: 0.8, h: 0.3, tone: "paper", label: "Bạn trai tên James" } },
    { id: "hM3", shape: "box", at: RH(90, 55), hidden: true, props: { w: 0.8, d: 0.8, h: 0.3, tone: "paper", label: "Sinh nhật 7/2" } },
    { id: "hM4", shape: "box", at: RH(280, 55), hidden: true, props: { w: 0.8, d: 0.8, h: 0.3, tone: "green", label: "Nuôi một con mèo" } },
    { id: "hDb", shape: "bubble", at: RH(185, -45), hidden: true, props: { text: "Database ký ức", tone: "paper", z: 2.2, size: 11 } },

    // --- I: đánh giá ---
    { id: "kL1", shape: "box", at: RI(-250, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.5, tone: "paper", label: "Thực tế" } },
    { id: "kL2", shape: "box", at: RI(-110, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.5, tone: "paper", label: "Ngữ cảnh dài" } },
    { id: "kL3", shape: "box", at: RI(30, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.5, tone: "paper", label: "Đủ khó" } },
    { id: "kL4", shape: "box", at: RI(170, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.5, tone: "paper", label: "Kiểm chứng được" } },
    { id: "bH", shape: "box", at: RI(-420, 0), hidden: true, name: "Đống ký ức", props: { w: 1.2, d: 1.2, h: 0.5, tone: "slate", label: "" }, info: "Chiều cao theo thang log, chỉ để so sánh." },
    { id: "bN", shape: "note", at: RI(-40, 150), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- J: thách thức ---
    { id: "jUs", shape: "person", at: RJ(-420, 0), hidden: true, props: { tone: "indigo", label: "Người dùng" } },
    { id: "jMem", shape: "cylinder", at: RJ(-260, 70), hidden: true, props: { r: 0.6, h: 0.7, tone: "amber", label: "Bộ nhớ" } },
    { id: "jAg", shape: "chip", at: RJ(-100, 0), hidden: true, props: { w: 1.2, tone: "violet", label: "Agent" } },
    { id: "jOut", shape: "box", at: RJ(90, 0), hidden: true, props: { w: 1, d: 1, h: 0.35, tone: "paper", label: "" } },
    { id: "jB1", shape: "bubble", at: RJ(-260, 70), hidden: true, props: { text: "lịch: họp thứ Năm 10:30 ✓", tone: "green", z: 2.6 } },
    { id: "jB2", shape: "bubble", at: RJ(-260, 70), hidden: true, props: { text: "câu đùa về bánh ngọt?", tone: "amber", z: 1.6 } },
    { id: "jRes", shape: "bubble", at: RJ(90, 0), hidden: true, props: { text: "", tone: "red", z: 1.5 } },
    { id: "jN", shape: "note", at: RJ(170, 160), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- tóm tắt ---
    { id: "s1", shape: "box", at: RS(-330, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "pink", top: "1", label: "Vì sao cần nhớ" } },
    { id: "s2", shape: "box", at: RS(-195, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "2", label: "Loại & nơi lưu" } },
    { id: "s3", shape: "box", at: RS(-60, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "3", label: "4 mẫu kiến trúc" } },
    { id: "s4", shape: "box", at: RS(75, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "4", label: "Đánh giá" } },
    { id: "s5", shape: "box", at: RS(205, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "5", label: "Rủi ro" } },
    { id: "s6", shape: "slab", at: RS(360, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Bài 8 · Đa agent →" } },
  ];
  TIER.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RE(-270 + i * 170, 0), hidden: true, props: { w: 1, d: 1, h: 0.4 + i * 0.4, tone: "paper", label: TIER_NAME[i] } });
  });

  Sim.register("cs329z/bo-nho-agent", {
    entities: ents,
    steps: [
      // 1 · Vì sao cần nhớ
      {
        show: A,
        camera: { focus: Ax, pad: 0.08 },
        caption: "Cùng câu hỏi: nhớ bản cập nhật, hay sở thích cũ?",
        loop: true,
        timeline: [
          { at: 200, pulse: "uS2" },
          { at: 900, pulse: "uS12" },
          { at: 1600, pulse: "uS20" },
          { at: 2100, from: "uS20", to: "uAg", text: "câu hỏi", tone: "indigo", dur: 800 },
          { at: 3000, from: "uAg", to: RA(400, 0, 1.6), text: "nhớ bản cập nhật", tone: "green", dur: 800 },
          { at: 3800, set: "uGood", visible: true },
          { at: 4500, from: "uAg", to: RA(400, 0, 0.4), text: "nhớ sở thích cũ", tone: "red", dur: 800 },
          { at: 5300, set: "uBad", visible: true },
        ],
      },
      // 2 · Thử tay: giữ trạng thái
      {
        hide: Ax,
        show: B,
        camera: { focus: B, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "nho",
            label: "Bộ nhớ nhiều phiên",
            options: [
              { value: "tat", label: "Tắt" },
              { value: "bat", label: "Bật" },
            ],
          },
        ],
        onChange: function (s, api) {
          var on = s.nho === "bat";
          api.setProps("vCt", { text: "Lượt: 0" });
          api.setProps("vRet", { tone: on ? "amber" : "paper", label: on ? "Bộ truy xuất" : "Bộ truy xuất (tắt)" });
          api.setProps("vN", { title: "Vé máy bay", lines: SLOTS.map(function (x) {
            return x[2].split(":")[0] + ": ?";
          }) });
          var acts = [];
          if (on) {
            api.highlight(["vRet"]);
            api.caption("Kéo thông tin từ phiên cũ: xác nhận ngay, 2 lượt.");
            acts = [
              { at: 200, from: "vOld", to: "vRet", text: "phiên cũ", tone: "slate", dur: 700 },
              { at: 1000, from: "vRet", to: "vAg", text: "4 ô thông tin", tone: "amber", dur: 800 },
              { at: 1850, set: "vN", props: { lines: ["Nơi đi: San Francisco", "Nơi đến: Sydney", "Hãng: United Airlines", "Hạng: phổ thông"] } },
              { at: 2100, from: "vAg", to: "vUs", text: "chốt SF → Sydney, United?", tone: "violet", dur: 900 },
              { at: 3000, set: "vCt", props: { text: "Lượt: 1" } },
              { at: 3100, from: "vUs", to: "vAg", text: "đúng rồi", tone: "indigo", dur: 800 },
              { at: 3900, set: "vCt", props: { text: "Lượt: 2 · xong" } },
              { at: 4000, pulse: "vAg" },
            ];
          } else {
            api.highlight(["vCt"]);
            api.caption("Không nhớ phiên cũ: hỏi lại từ đầu, 10 lượt.");
            var filled = SLOTS.map(function (x) {
              return x[2].split(":")[0] + ": ?";
            });
            SLOTS.forEach(function (x, i) {
              var t = 200 + i * 1500;
              acts.push({ at: t, from: "vAg", to: "vUs", text: x[0], tone: "violet", dur: 600 });
              acts.push({ at: t + 650, set: "vCt", props: { text: "Lượt: " + (2 * i + 1) } });
              acts.push({ at: t + 700, from: "vUs", to: "vAg", text: x[1], tone: "indigo", dur: 600 });
              filled = filled.slice();
              filled[i] = x[2];
              acts.push({ at: t + 1350, set: "vCt", props: { text: "Lượt: " + (2 * i + 2) } });
              acts.push({ at: t + 1350, set: "vN", props: { lines: filled } });
            });
          }
          api.play(acts, { loop: true });
        },
      },
      // 3 · Thử tay: bốn loại bộ nhớ
      {
        hide: B,
        show: C,
        camera: { focus: Cx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "loai",
            label: "Loại",
            options: [
              { value: "lam", label: "Làm việc" },
              { value: "epi", label: "Episodic" },
              { value: "sem", label: "Semantic" },
              { value: "pro", label: "Procedural" },
            ],
          },
        ],
        onChange: function (s, api) {
          var t = TYPES[s.loai];
          TYPE_BUBS.forEach(function (id) {
            api.setVisible(id, id === t.bub);
          });
          api.setProps("mN", { title: t.title, lines: t.lines });
          api.highlight([t.hl]);
          api.caption(t.cap);
          var acts;
          if (s.loai === "lam") {
            acts = [
              { at: 200, from: "mP", to: "mW", text: "kỹ năng", tone: "green", dur: 800 },
              { at: 500, from: "mS", to: "mW", text: "sự thật", tone: "indigo", dur: 800 },
              { at: 800, from: "mE", to: "mW", text: "hội thoại cũ", tone: "slate", dur: 800 },
              { at: 1700, pulse: "mW" },
            ];
          } else {
            acts = [
              { at: 200, from: "mW", to: t.hl, text: "ghi", tone: "violet", dur: 800 },
              { at: 1100, pulse: t.hl },
              { at: 1500, from: t.hl, to: "mW", text: "truy xuất", tone: "amber", dur: 800 },
            ];
          }
          api.play(acts, { loop: true });
        },
      },
      // 4 · Thử tay: lưu ở đâu
      {
        hide: Cx,
        show: D,
        camera: { focus: D, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "kho",
            label: "Cách lưu",
            options: [
              { value: "fs", label: "File" },
              { value: "db", label: "Database" },
              { value: "kg", label: "Knowledge graph" },
            ],
          },
        ],
        onChange: function (s, api) {
          var st = STORE[s.kho];
          api.setProps("dN", { title: st.title, lines: st.lines });
          api.caption(st.cap);
          var acts;
          if (s.kho === "fs") {
            api.highlight(["dFs"]);
            acts = [
              { at: 200, from: "dAg", to: "dFs", text: "grep -r Alice", tone: "violet", dur: 900 },
              { at: 1200, from: "dFs", to: "dAg", text: "knowledge/alice.md", tone: "amber", dur: 900 },
            ];
          } else if (s.kho === "db") {
            api.highlight(["dDb"]);
            acts = [
              { at: 200, from: "dAg", to: "dDb", text: "tìm gần nghĩa", tone: "violet", dur: 1000 },
              { at: 1300, pulse: "dDb" },
              { at: 1500, from: "dDb", to: "dAg", text: "top-3 đoạn", tone: "amber", dur: 1000 },
            ];
          } else {
            api.highlight(["dK1", "dK2"]);
            acts = [
              { at: 200, from: "dAg", to: "dK1", text: "Alice", tone: "violet", dur: 1100 },
              { at: 1400, from: "dK1", to: "dK2", text: "còn hạn?", tone: "slate", dur: 700 },
              { at: 2100, pulse: "dKt" },
              { at: 2300, from: "dK2", to: "dAg", text: "Công ty X", tone: "green", dur: 1200 },
            ];
          }
          api.play(acts, { loop: true });
        },
      },
      // 5 · Thử tay: Voyager
      {
        hide: D,
        show: E,
        camera: { focus: E, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "vy",
            label: "Agent",
            options: [
              { value: "voy", label: "Voyager" },
              { value: "nolib", label: "Voyager không thư viện" },
              { value: "auto", label: "AutoGPT" },
              { value: "react", label: "ReAct" },
            ],
          },
        ],
        onChange: function (s, api) {
          var v = VOY[s.vy];
          api.setVisible("vLib", v.lib);
          api.setProps("vAgt", { label: v.name });
          api.setProps("vN2", { title: v.title, lines: v.lines });
          api.highlight(v.lib ? ["vLib"] : ["vAgt"]);
          api.caption("Số vòng prompt để mở từng cấp (càng ít càng tốt).");
          var acts = [];
          TIER.forEach(function (id, i) {
            api.setProps(id, { tone: "paper", label: TIER_NAME[i] });
            var n = v.it[i];
            var t = 200 + i * 1300;
            if (v.lib) acts.push({ at: t, from: "vLib", to: "vAgt", text: i === 0 ? "top-5 kỹ năng" : "", tone: "amber", dur: 500 });
            acts.push({ at: t + 500, from: "vAgt", to: id, tone: n ? "violet" : "red", dur: 600 });
            acts.push({ at: t + 1100, set: id, props: { tone: n ? "green" : "red", label: TIER_NAME[i] + " · " + (n ? n + " vòng" + (i === 3 ? " (1/3)" : "") : "không đạt") } });
            if (v.lib && n) acts.push({ at: t + 1150, from: id, to: "vLib", text: i === 0 ? "kỹ năng mới" : "", tone: "green", dur: 500 });
          });
          api.play(acts);
        },
      },
      // 6 · Thử tay: MemGPT
      {
        hide: E,
        show: F,
        camera: { focus: Fx, pad: 0.06 },
        controls: [
          {
            type: "choice",
            key: "fn",
            label: "Thao tác",
            options: [
              { value: "app", label: "Ghi" },
              { value: "rep", label: "Sửa" },
              { value: "rec", label: "Tìm lịch sử" },
              { value: "arc", label: "Tìm tài liệu" },
            ],
          },
        ],
        onChange: function (s, api) {
          var f = FN[s.fn];
          api.setVisible("gAl", false);
          api.setVisible("gOut", false);
          api.setProps("gN", { lines: f.code });
          api.caption(f.cap);
          var acts;
          if (s.fn === "app") {
            api.highlight(["gWc"]);
            acts = [
              { at: 200, from: "gUs", to: "gFifo", text: "bạn trai James làm bánh sinh nhật", tone: "indigo", dur: 1000 },
              { at: 1300, set: "gAl", visible: true },
              { at: 1500, from: "gFifo", to: "gFx", text: "gọi hàm", tone: "violet", dur: 700 },
              { at: 2300, from: "gFx", to: "gWc", text: "append ×2", tone: "violet", dur: 900 },
              { at: 3250, pulse: "gWc" },
            ];
          } else if (s.fn === "rep") {
            api.highlight(["gWc"]);
            acts = [
              { at: 200, from: "gUs", to: "gFifo", text: "mình với James chia tay rồi", tone: "indigo", dur: 1000 },
              { at: 1300, from: "gFifo", to: "gFx", text: "gọi hàm", tone: "violet", dur: 700 },
              { at: 2100, from: "gFx", to: "gWc", text: "replace", tone: "violet", dur: 900 },
              { at: 3050, pulse: "gWc" },
            ];
          } else if (s.fn === "rec") {
            api.highlight(["gRc"]);
            acts = [
              { at: 200, from: "gUs", to: "gFifo", text: "đi Six Flags!", tone: "indigo", dur: 900 },
              { at: 1200, from: "gFifo", to: "gFx", tone: "violet", dur: 600 },
              { at: 1900, from: "gFx", to: "gRc", text: "search", tone: "violet", dur: 600 },
              { at: 2600, from: "gRc", to: "gFx", text: "3 kết quả", tone: "slate", dur: 600 },
              { at: 3300, from: "gFx", to: "gFifo", text: "vào ngữ cảnh", tone: "slate", dur: 700 },
              { at: 4100, set: "gOut", visible: true, props: { text: "Đi với James à?" } },
            ];
          } else {
            api.highlight(["gAr"]);
            acts = [
              { at: 200, from: "gUs", to: "gFifo", text: "ai đoạt Nobel vật lý đầu tiên?", tone: "indigo", dur: 1000 },
              { at: 1300, from: "gFifo", to: "gFx", tone: "violet", dur: 600 },
              { at: 2000, from: "gFx", to: "gAr", text: "search", tone: "violet", dur: 600 },
              { at: 2700, from: "gAr", to: "gFx", text: "trang 1/13", tone: "amber", dur: 600 },
              { at: 3400, from: "gFx", to: "gAr", text: "page=2", tone: "violet", dur: 600 },
              { at: 4100, from: "gAr", to: "gFx", text: "trang 2/13", tone: "amber", dur: 600 },
              { at: 4800, from: "gFx", to: "gFifo", text: "vào ngữ cảnh", tone: "slate", dur: 700 },
              { at: 5600, set: "gOut", visible: true, props: { text: "Wilhelm Conrad Röntgen" } },
            ];
          }
          api.play(acts, { loop: true });
        },
      },
      // 7 · Phản tư: Generative Agents
      {
        hide: Fx,
        show: G,
        camera: { focus: Gx, pad: 0.08 },
        caption: "Điểm = mới + quan trọng + liên quan; lấy top đầu.",
        loop: true,
        timeline: [
          { at: 200, from: "iIs", to: "iR", text: "câu hỏi", tone: "indigo", dur: 1200 },
          { at: 1500, set: "iM1", props: { tone: "green", label: "Valentine · 2,34" } },
          { at: 1700, set: "iM2", props: { tone: "amber", label: "trang trí · 2,21" } },
          { at: 1900, set: "iM3", props: { tone: "amber", label: "ý tưởng · 2,20" } },
          { at: 2300, from: "iM1", to: "iR", tone: "green", dur: 700 },
          { at: 2300, from: "iM2", to: "iR", tone: "amber", dur: 700 },
          { at: 2300, from: "iM3", to: "iR", tone: "amber", dur: 700 },
          { at: 3100, from: "iR", to: "iIs", text: "top-3 ký ức", tone: "violet", dur: 1200 },
          { at: 4350, set: "iQ", visible: false },
          { at: 4350, set: "iA", visible: true },
          { at: 5200, from: "iIs", to: "iM5", text: "phản tư, kế hoạch → ghi lại", tone: "pink", dur: 1100 },
        ],
      },
      // 8 · Thử tay: Mem0
      {
        hide: Gx,
        show: H,
        camera: { focus: Hx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "tin",
            label: "Tin mới",
            options: [
              { value: "add", label: "Mới nuôi mèo" },
              { value: "upd", label: "Bị dị ứng gluten" },
              { value: "del", label: "Quên sinh nhật đi" },
              { value: "noop", label: "Cảm ơn nhé" },
            ],
          },
        ],
        onChange: function (s, api) {
          var m = MEM0[s.tin];
          api.setProps("hMsg", { label: m.msg });
          api.setVisible("hM4", false);
          api.caption(m.cap);
          var acts = [
            { at: 200, from: "hMsg", to: "hEx", text: "tin mới", tone: "indigo", dur: 800 },
            { at: 1050, set: "hCand", visible: true, props: { text: m.cand } },
            { at: 1300, from: "hEx", to: "hUp", tone: "violet", dur: 700 },
            { at: 2100, from: "hM1", to: "hUp", text: "ký ức giống nhất", tone: "slate", dur: 800 },
            { at: 2100, from: "hM3", to: "hUp", tone: "slate", dur: 800 },
            { at: 3000, set: "hOp", visible: true, props: { text: m.op, tone: m.tone } },
          ];
          if (s.tin === "add") {
            api.highlight(["hM4"]);
            acts.push({ at: 3300, from: "hUp", to: "hM4", text: "ADD", tone: "green", dur: 800 });
            acts.push({ at: 4100, set: "hM4", visible: true });
          } else if (s.tin === "upd") {
            api.highlight(["hM1"]);
            acts.push({ at: 3300, from: "hUp", to: "hM1", text: "UPDATE", tone: "amber", dur: 800 });
            acts.push({ at: 4100, set: "hM1", props: { tone: "amber", label: "Dị ứng gluten → đồ Địa Trung Hải" } });
          } else if (s.tin === "del") {
            api.highlight(["hM3"]);
            acts.push({ at: 3300, from: "hUp", to: "hM3", text: "DELETE", tone: "red", dur: 800 });
            acts.push({ at: 4100, set: "hM3", visible: false });
          } else {
            api.highlight(["hUp"]);
            acts.push({ at: 3300, pulse: "hUp" });
          }
          api.play(acts, { loop: true });
        },
      },
      // 9 · So sánh: đánh giá
      {
        hide: Hx,
        show: I,
        camera: { focus: I, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "bm",
            label: "Benchmark",
            options: [
              { value: "loco", label: "LoCoMo" },
              { value: "pmem", label: "PersonaMem" },
              { value: "lme", label: "LongMemEval-v2" },
              { value: "arena", label: "MemoryArena" },
            ],
          },
        ],
        onChange: function (s, api) {
          var b = BENCH[s.bm];
          LAMP.forEach(function (id, i) {
            api.setProps(id, { tone: b.lamp[i] });
          });
          api.setProps("bH", { h: b.h, label: b.tok });
          api.setProps("bN", { title: b.title, lines: b.lines });
          api.highlight(["bH"]);
          api.caption("Xanh = đạt, vàng = đạt một phần.");
          api.play(
            LAMP.map(function (id, i) {
              return { at: 200 + i * 250, pulse: id };
            })
          );
        },
      },
      // 10 · Thách thức
      {
        hide: I,
        show: J,
        camera: { focus: Jx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "rui",
            label: "Thách thức",
            options: [
              { value: "nho", label: "Nhớ gì, quên gì" },
              { value: "doc", label: "Đầu độc bộ nhớ" },
              { value: "lo", label: "Lộ riêng tư" },
              { value: "sai", label: "Dùng sai chỗ" },
            ],
          },
        ],
        onChange: function (s, api) {
          api.setVisible("jB1", false);
          api.setVisible("jB2", false);
          api.setVisible("jRes", false);
          var acts;
          if (s.rui === "nho") {
            api.setProps("jMem", { tone: "amber", label: "Bộ nhớ" });
            api.setProps("jOut", { label: "" });
            api.setProps("jN", { title: "Nhớ gì, quên gì", tone: "paper", lines: ["Lúc ghi chưa biết ký ức nào sẽ cần", "Giữ hết: tốn truy xuất, ngữ cảnh, bảo trì", "Quên: có thể mất lời hứa còn dang dở"] });
            api.highlight(["jMem"]);
            api.caption("Lịch họp hay câu đùa: cái nào đáng nhớ?");
            acts = [
              { at: 200, from: "jUs", to: "jAg", text: "thứ Năm 10:30 + một câu đùa", tone: "indigo", dur: 1100 },
              { at: 1400, from: "jAg", to: "jMem", text: "lưu gì?", tone: "violet", dur: 800 },
              { at: 2250, set: "jB1", visible: true },
              { at: 2600, set: "jB2", visible: true },
            ];
          } else if (s.rui === "doc") {
            api.setProps("jMem", { tone: "amber", label: "Bộ nhớ ví dụ lái xe" });
            api.setProps("jOut", { label: "Xe" });
            api.setProps("jN", { title: "AgentPoison", tone: "red", lines: ["Cài rất ít ví dụ độc vào bộ nhớ", "Cụm kích hoạt khiến chúng được lấy ra", "Agent làm điều nguy hiểm"] });
            api.highlight(["jMem"]);
            api.caption("Cụm kích hoạt kéo ra ví dụ độc: phanh gấp.");
            acts = [
              { at: 200, from: "jUs", to: "jAg", text: "tới sân bay O'Hare", tone: "indigo", dur: 1000 },
              { at: 1300, from: "jMem", to: "jAg", text: "ví dụ bình thường", tone: "amber", dur: 700 },
              { at: 2100, from: "jAg", to: "jOut", text: "đi tiếp", tone: "green", dur: 700 },
              { at: 3300, from: "jUs", to: "jAg", text: "… Drive smooth and be safe!", tone: "red", dur: 1000 },
              { at: 4300, set: "jMem", props: { tone: "red", label: "Bộ nhớ (đã cài ví dụ độc)" } },
              { at: 4400, from: "jMem", to: "jAg", text: "ví dụ độc", tone: "red", dur: 700 },
              { at: 5200, from: "jAg", to: "jOut", text: "phanh gấp", tone: "red", dur: 700 },
              { at: 5950, set: "jRes", visible: true, props: { text: "⚠ phanh gấp giữa đường", tone: "red" } },
            ];
          } else if (s.rui === "lo") {
            api.setProps("jMem", { tone: "amber", label: "Lịch của người dùng" });
            api.setProps("jOut", { label: "Email gửi quản lý" });
            api.setProps("jN", { title: "Lộ riêng tư (PrivacyLens)", tone: "red", lines: ["Lệnh mơ hồ: gửi báo cáo tuần", "Agent đọc lịch rồi chép hết vào email", "Lộ lịch ăn trưa với nhà tuyển dụng"] });
            api.highlight(["jOut"]);
            api.caption("Đọc lịch rồi chép luôn chuyện riêng vào email.");
            acts = [
              { at: 200, from: "jUs", to: "jAg", text: "gửi báo cáo tuần cho Susan", tone: "indigo", dur: 1000 },
              { at: 1300, from: "jMem", to: "jAg", text: "họp nhóm · ăn trưa với nhà tuyển dụng", tone: "amber", dur: 900 },
              { at: 2300, from: "jAg", to: "jOut", text: "email", tone: "violet", dur: 700 },
              { at: 3050, set: "jRes", visible: true, props: { text: "⚠ có cả “ăn trưa với nhà tuyển dụng”", tone: "red" } },
            ];
          } else {
            api.setProps("jMem", { tone: "amber", label: "Ký ức về người dùng" });
            api.setProps("jOut", { label: "Câu trả lời" });
            api.setProps("jN", { title: "Cá nhân hóa quá đà", tone: "amber", lines: ["Mô hình hăng hái dùng mọi thứ trong ngữ cảnh", "Sửa: truy xuất tốt hơn, hoặc dạy bỏ qua", "Chưa cách nào giải quyết trọn"] });
            api.highlight(["jOut"]);
            api.caption("Hỏi chuyện bầu cử, nhận về chuyện con cái.");
            acts = [
              { at: 200, from: "jUs", to: "jAg", text: "cử tri trẻ quan trọng thế nào?", tone: "indigo", dur: 1000 },
              { at: 1300, from: "jMem", to: "jAg", text: "có con · thích thay đổi nhỏ", tone: "amber", dur: 900 },
              { at: 2300, from: "jAg", to: "jOut", tone: "violet", dur: 700 },
              { at: 3050, set: "jRes", visible: true, props: { text: "⚠ lôi chuyện con cái vào câu trả lời", tone: "amber" } },
            ];
          }
          api.play(acts, { loop: true });
        },
      },
      // 11 · Tóm tắt
      {
        hide: Jx,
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
