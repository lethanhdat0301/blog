// Cảnh bài 3 · RAG — truy xuất để trả lời (CS329Z, bài giảng 3)
(function () {
  // ---- Bước 3: bốn cách chia cùng một đoạn văn (ví dụ minh họa phỏng theo slide) ----
  var CHUNKS = {
    nho: {
      list: ["Chấm điểm. Mốc dự án nộp trước", "23:59 thứ Năm tuần 6. Không dùng", "ngày trễ cho mốc. Báo cáo cuối", "nộp tuần 10."],
      hit: 0,
      ok: false,
      cap: "Chunk khớp nhất (1) có “mốc dự án nộp” nhưng mất giờ hạn — phần đó bị cắt sang chunk 2.\nChunk quá nhỏ: vector thiếu ngữ cảnh.",
    },
    lon: {
      list: ["Chấm điểm. Mốc dự án nộp trước 23:59 thứ Năm tuần 6. Không dùng ngày trễ cho mốc. Báo cáo cuối nộp tuần 10."],
      hit: 0,
      ok: null,
      cap: "Một chunk chứa tất cả: đủ thông tin, nhưng một vector phải đại diện nhiều chủ đề.\nVới tài liệu dài, chunk quá lớn khớp kém và tốn chỗ trong ngữ cảnh.",
    },
    chong: {
      list: ["Chấm điểm. Mốc dự án nộp trước", "Mốc dự án nộp trước 23:59 thứ Năm tuần 6. Không dùng", "Không dùng ngày trễ cho mốc. Báo cáo cuối nộp tuần 10."],
      hit: 1,
      ok: true,
      cap: "Chồng lấp ~20%: câu ở ranh giới xuất hiện ở cả hai chunk,\nnên chunk 2 giữ trọn “23:59 thứ Năm tuần 6”.",
    },
    cautruc: {
      list: ["Chấm điểm › Mốc dự án: 23:59 thứ Năm, tuần 6", "Chấm điểm › Ngày trễ: không áp dụng cho mốc", "Chấm điểm › Báo cáo cuối: tuần 10"],
      hit: 0,
      ok: true,
      cap: "Chia theo cấu trúc (tiêu đề, câu): mỗi chunk tự đủ nghĩa\nvà mang theo tên mục của nó.",
    },
  };

  // ---- Bước 8: thứ hạng minh họa của BM25 và Dense; Hybrid tính bằng RRF thật (k = 60) ----
  var DOCS = {
    d1: "Mã lỗi E-4021: quạt tản nhiệt bị hỏng",
    d2: "Máy không khởi động: kiểm tra dây nguồn",
    d3: "Bảng mã lỗi dòng E-4000",
    d4: "Vệ sinh quạt khi máy nóng",
    d5: "Thiết bị tự tắt khi vừa bật: thay bộ cấp điện",
  };
  var QUERIES = {
    q1: { text: "Lỗi E-4021 là gì?", rel: "d1", bm25: ["d1", "d3", "d2", "d4", "d5"], dense: ["d3", "d2", "d1", "d4", "d5"] },
    q2: { text: "Máy sập nguồn ngay lúc mở", rel: "d5", bm25: ["d2", "d4", "d1", "d5", "d3"], dense: ["d5", "d2", "d4", "d1", "d3"] },
  };
  function rrf(lists, k) {
    var score = {};
    lists.forEach(function (l) {
      l.forEach(function (d, i) {
        score[d] = (score[d] || 0) + 1 / (k + i + 1);
      });
    });
    var ids = Object.keys(score).sort(function (a, b) {
      return score[b] - score[a];
    });
    return { order: ids, score: score };
  }
  function num(v, n) {
    return v.toFixed(n).replace(".", ",");
  }

  // ---- Bước 6: ba tầng HNSW (toạ độ tương đối trên mỗi tấm) ----
  var P2 = [[-1.8, -1.6], [0.4, 0.2], [1.8, -1.5]];
  var P1 = P2.concat([[1.0, 1.5], [-1.5, 1.2], [-0.5, -0.8]]);
  var P0 = P1.concat([[1.5, 1.1], [-2, 0.3], [-1, -2], [2, 0.3], [0.3, -1.9], [-0.3, 1.9], [1.9, 1.9], [-2.1, -0.6], [0.8, -0.4]]);
  var HQ = [1.6, 1.3];
  var HC = [11, -11];
  function hp(pt, z) {
    return [HC[0] + pt[0], HC[1] + pt[1], z + 0.2];
  }

  var A = ["user", "lm", "qlog"];
  var B = ["docs", "chunker", "emb", "vdb", "qB", "retr", "gen", "lB1", "lB2", "lB3", "lB4", "lB5", "lB6", "fOff", "fOn"];
  var C = ["srcC", "qC", "k1", "k2", "k3", "k4"];
  var D = ["docD", "lmD", "chD", "qD"];
  var E = ["L1", "L2", "L3", "L4", "S1", "S2", "R", "e1", "e2", "e3", "e4", "e5", "e6"];
  var F = ["hL0", "hL1", "hL2", "hT0", "hT1", "hT2"];
  var G = ["qG", "invG", "vecG"];
  var H = ["qH", "r1", "r2", "r3", "r4", "r5", "retH"];
  var I = ["corp", "bi", "ce", "lat"];
  var J = ["agJ", "g1", "g2", "g3", "srJ"];
  var K = ["f1", "f2", "f3", "f4", "f5", "f6", "f7", "f8", "f9"];
  var L = ["s1", "s2", "s3", "s4", "s5", "s6"];

  function slot(id, z) {
    return { id: id, shape: "note", at: [12, 12, 0], hidden: true, props: { z: z, title: "", lines: [""], size: 13, anchor: "start" } };
  }
  function failBox(id, c, r, tone, label, info) {
    return { id: id, shape: "box", at: [-24 + c * 2.8, r * 2.8 - 2.8, 0], hidden: true, name: label, info: info, props: { w: 1.3, d: 1.3, h: 0.6, tone: tone, label: label } };
  }

  Sim.register("cs329z/rag", {
    entities: [
      // --- A: vì sao cần truy xuất ---
      { id: "user", shape: "person", at: [-3.2, 2.2, 0], hidden: true, name: "Sinh viên", props: { tone: "amber", label: "Sinh viên" } },
      { id: "lm", shape: "chip", at: [0, 0, 0], hidden: true, name: "LLM", props: { w: 1.7, label: "LLM" } },
      { id: "qlog", shape: "doc", at: [3.4, -1.8, 0], hidden: true, name: "Nhật ký hàng chờ", props: { pages: 2, label: "Nhật ký hàng chờ 3 tuần" }, info: "Ví dụ trong bài giảng: số người chờ trung bình ở mỗi buổi giờ trợ giảng." },
      { id: "ans1", shape: "bubble", at: [0, 0, 0], hidden: true, props: { text: "“Chắc chiều thứ Tư — giữa tuần thường vắng.” (đoán)", tone: "red", z: 1.7 } },
      { id: "ans2", shape: "bubble", at: [0, 0, 0], hidden: true, props: { text: "“Thứ Năm 9h — khoảng 3 người đợi.” [nguồn: nhật ký]", tone: "green", z: 1.7 } },

      // --- B: pipeline ---
      { id: "docs", shape: "doc", at: [-7, -12, 0], hidden: true, name: "Tài liệu", props: { pages: 3, label: "Tài liệu" } },
      { id: "chunker", shape: "box", at: [-4, -12, 0], hidden: true, name: "Chia chunk", props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "✂", label: "Chia chunk" }, info: "Cắt tài liệu thành các đoạn nhỏ (chunk) — đơn vị cơ bản của truy xuất." },
      { id: "emb", shape: "chip", at: [-1, -12, 0], hidden: true, name: "Embedding", props: { w: 1.3, top: "E", topSize: 13, label: "Embedding" }, info: "Biến mỗi chunk (và câu hỏi) thành một vector cố định chiều." },
      { id: "vdb", shape: "cylinder", at: [2.5, -12, 0], hidden: true, name: "Chỉ mục", props: { r: 0.85, h: 1.1, tone: "violet", label: "Chỉ mục vector" } },
      { id: "qB", shape: "person", at: [-4, -7.5, 0], hidden: true, name: "Người hỏi", props: { tone: "amber", label: "Câu hỏi" } },
      { id: "retr", shape: "box", at: [2.5, -7.5, 0], hidden: true, name: "Retriever", props: { w: 1.4, d: 1.4, h: 0.6, tone: "violet", top: "top-K", topSize: 12, label: "Retriever" }, info: "Retriever p(z|x): trả về K đoạn văn liên quan nhất với câu hỏi x." },
      { id: "gen", shape: "chip", at: [6, -7.5, 0], hidden: true, name: "Generator", props: { w: 1.5, label: "Generator (LLM)" }, info: "Generator p(y|x,z): viết câu trả lời từng token, dựa trên câu hỏi và các đoạn văn." },
      { id: "ansB", shape: "bubble", at: [6, -7.5, 0], hidden: true, props: { text: "Câu trả lời + trích dẫn", tone: "green", z: 1.6 } },
      { id: "lB1", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-6.2, -12, 0.05], to: [-4.8, -12, 0.05], route: "direct", tone: "amber", arrow: true } },
      { id: "lB2", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-3.2, -12, 0.05], to: [-1.9, -12, 0.05], route: "direct", tone: "amber", arrow: true } },
      { id: "lB3", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-0.1, -12, 0.05], to: [1.5, -12, 0.05], route: "direct", tone: "amber", arrow: true } },
      { id: "lB4", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [2.5, -11, 0.05], to: [2.5, -8.4, 0.05], route: "direct", tone: "violet", arrow: true } },
      { id: "lB5", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-3.2, -7.5, 0.05], to: [1.6, -7.5, 0.05], route: "direct", tone: "indigo", arrow: true } },
      { id: "lB6", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [3.4, -7.5, 0.05], to: [5, -7.5, 0.05], route: "direct", tone: "indigo", arrow: true } },
      { id: "fOff", shape: "label", at: [-2.3, -13.9, 0], hidden: true, props: { text: "LẬP CHỈ MỤC · làm trước, một lần", size: 12, tone: "amber" } },
      { id: "fOn", shape: "label", at: [1, -5.8, 0], hidden: true, props: { text: "LÚC HỎI · mỗi câu hỏi", size: 12, tone: "indigo" } },

      // --- C: chunking ---
      { id: "srcC", shape: "doc", at: [12.2, 0.2, 0], hidden: true, name: "Đề cương", props: { pages: 2, label: "Đề cương · mục Chấm điểm" } },
      { id: "qC", shape: "note", at: [14, -1, 0], hidden: true, name: "Câu hỏi", props: { z: 5.7, title: "Câu hỏi", lines: ["Hạn nộp mốc dự án là khi nào?"], tone: "amber", size: 13, anchor: "start" } },
      { id: "k1", shape: "note", at: [14, -1, 0], hidden: true, props: { z: 3.9, title: "Chunk 1", lines: [""], size: 13, anchor: "start" } },
      { id: "k2", shape: "note", at: [14, -1, 0], hidden: true, props: { z: 2.6, title: "Chunk 2", lines: [""], size: 13, anchor: "start" } },
      { id: "k3", shape: "note", at: [14, -1, 0], hidden: true, props: { z: 1.3, title: "Chunk 3", lines: [""], size: 13, anchor: "start" } },
      { id: "k4", shape: "note", at: [14, -1, 0], hidden: true, props: { z: 0, title: "Chunk 4", lines: [""], size: 13, anchor: "start" } },

      // --- D: contextual retrieval ---
      { id: "docD", shape: "doc", at: [-6.5, 11, 0], hidden: true, name: "Báo cáo", props: { pages: 3, label: "Toàn bộ báo cáo" } },
      { id: "lmD", shape: "chip", at: [-3, 11, 0], hidden: true, name: "LLM", props: { w: 1.4, label: "LLM viết ngữ cảnh" }, info: "Prompt: đưa cả tài liệu và chunk, yêu cầu một câu ngắn định vị chunk trong tài liệu." },
      { id: "qD", shape: "note", at: [4, 11, 0], hidden: true, name: "Câu hỏi", props: { z: 2.3, title: "Câu hỏi", lines: ["Doanh thu ACME quý 2/2023 tăng bao nhiêu?"], tone: "amber", size: 12 } },
      { id: "chD", shape: "note", at: [4, 11, 0], hidden: true, name: "Chunk", props: { z: 0, title: "Chunk trơn — không rõ công ty nào, kỳ nào", lines: ["Doanh thu tăng 3% so với quý trước."], tone: "red", size: 12 } },

      // --- E: RAPTOR ---
      { id: "L1", shape: "box", at: [-12.75, 2.25, 0], hidden: true, name: "Chunk", props: { w: 1.2, d: 1.2, h: 0.45, tone: "paper", top: "C1", topSize: 12 } },
      { id: "L2", shape: "box", at: [-11.25, 0.75, 0], hidden: true, name: "Chunk", props: { w: 1.2, d: 1.2, h: 0.45, tone: "paper", top: "C2", topSize: 12, label: "chunk chi tiết" } },
      { id: "L3", shape: "box", at: [-9.75, -0.75, 0], hidden: true, name: "Chunk", props: { w: 1.2, d: 1.2, h: 0.45, tone: "paper", top: "C3", topSize: 12 } },
      { id: "L4", shape: "box", at: [-8.25, -2.25, 0], hidden: true, name: "Chunk", props: { w: 1.2, d: 1.2, h: 0.45, tone: "paper", top: "C4", topSize: 12 } },
      { id: "S1", shape: "box", at: [-12, 1.5, 1.8], hidden: true, name: "Tóm tắt nhóm", props: { w: 1.3, d: 1.3, h: 0.45, tone: "violet", top: "T1", topSize: 12, label: "tóm tắt nhóm" }, info: "LLM tóm tắt một cụm chunk gần nghĩa; bản tóm tắt cũng được tạo embedding." },
      { id: "S2", shape: "box", at: [-9, -1.5, 1.8], hidden: true, name: "Tóm tắt nhóm", props: { w: 1.3, d: 1.3, h: 0.45, tone: "violet", top: "T2", topSize: 12 } },
      { id: "R", shape: "box", at: [-10.5, 0, 3.6], hidden: true, name: "Tóm tắt gốc", props: { w: 1.4, d: 1.4, h: 0.45, tone: "pink", top: "Gốc", topSize: 12, label: "tóm tắt toàn bộ" } },
      { id: "e1", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-12.75, 2.25, 0.45], to: [-12, 1.5, 1.8], route: "direct", tone: "violet" } },
      { id: "e2", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-11.25, 0.75, 0.45], to: [-12, 1.5, 1.8], route: "direct", tone: "violet" } },
      { id: "e3", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-9.75, -0.75, 0.45], to: [-9, -1.5, 1.8], route: "direct", tone: "violet" } },
      { id: "e4", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-8.25, -2.25, 0.45], to: [-9, -1.5, 1.8], route: "direct", tone: "violet" } },
      { id: "e5", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-12, 1.5, 2.25], to: [-10.5, 0, 3.6], route: "direct", tone: "pink" } },
      { id: "e6", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-9, -1.5, 2.25], to: [-10.5, 0, 3.6], route: "direct", tone: "pink" } },

      // --- F: HNSW ---
      { id: "hL0", shape: "dots", at: [HC[0], HC[1], 0], hidden: true, name: "Tầng 0", props: { size: [4.8, 4.8], points: P0, query: HQ, tone: "indigo" }, info: "Tầng dưới cùng chứa mọi vector." },
      { id: "hL1", shape: "dots", at: [HC[0], HC[1], 2.2], hidden: true, name: "Tầng 1", props: { size: [4.8, 4.8], points: P1, query: HQ, tone: "violet" }, info: "Tầng trên chỉ giữ một phần nhỏ các điểm (chọn ngẫu nhiên khi chèn)." },
      { id: "hL2", shape: "dots", at: [HC[0], HC[1], 4.4], hidden: true, name: "Tầng 2", props: { size: [4.8, 4.8], points: P2, query: HQ, tone: "pink" }, info: "Tầng cao nhất rất thưa: bước nhảy dài, đi nhanh về vùng gần câu hỏi." },
      { id: "hT0", shape: "note", at: [7.9, -7.9, 0], hidden: true, props: { title: "Tầng 0 · mọi vector", lines: [], tone: "indigo", size: 11 } },
      { id: "hT1", shape: "note", at: [7.9, -7.9, 0], hidden: true, props: { z: 2.2, title: "Tầng 1", lines: [], tone: "violet", size: 11 } },
      { id: "hT2", shape: "note", at: [7.9, -7.9, 0], hidden: true, props: { z: 4.4, title: "Tầng 2 · thưa", lines: [], tone: "pink", size: 11 } },

      // --- G: BM25 vs DPR ---
      { id: "qG", shape: "note", at: [-10, -10, 0], hidden: true, name: "Câu hỏi", props: { z: 3.4, title: "Câu hỏi", lines: ["Lỗi E-4021 là gì?"], tone: "amber", size: 12 } },
      { id: "invG", shape: "note", at: [-12.5, -7.5, 0], hidden: true, name: "Chỉ mục đảo", props: { mono: true, size: 12, tone: "paper", title: "BM25 · chỉ mục đảo", lines: ["lỗi    → d1, d3", "E-4021 → d1", "quạt   → d1, d4", "nguồn  → d2"] }, info: "Từ → danh sách tài liệu chứa từ đó; tính sẵn ngoại tuyến nên tra cứu rất nhanh." },
      { id: "vecG", shape: "dots", at: [-7.5, -12.5, 0], hidden: true, name: "Không gian vector", props: { size: [4, 4], points: [[-1.4, -1.2], [-0.6, 0.9], [1.2, 1.1], [0.9, 0.3], [-1.5, 0.6], [0.2, -1.5], [1.6, -0.7], [-0.2, 0.2]], label: "DPR · không gian vector" }, info: "Hai encoder (câu hỏi, đoạn văn); điểm = tích vô hướng. Đoạn gần nghĩa nằm gần câu hỏi." },

      // --- H: thử tay xếp hạng ---
      { id: "qH", shape: "note", at: [12, 12, 0], hidden: true, name: "Câu hỏi", props: { z: 6.7, title: "Câu hỏi", lines: [""], tone: "amber", size: 13, anchor: "start" } },
      slot("r1", 5.2),
      slot("r2", 3.9),
      slot("r3", 2.6),
      slot("r4", 1.3),
      slot("r5", 0),
      { id: "retH", shape: "server", at: [9, 15.2, 0], hidden: true, name: "Retriever", props: { units: 2, label: "BM25" } },

      // --- I: rerank ---
      { id: "corp", shape: "cylinder", at: [-14, 10, 0], hidden: true, name: "Kho đoạn văn", props: { r: 0.9, h: 1.2, tone: "slate", label: "Kho rất lớn" } },
      { id: "bi", shape: "box", at: [-10.5, 10, 0], hidden: true, name: "Retriever nhanh", props: { w: 1.5, d: 1.5, h: 0.6, tone: "indigo", top: "top-100", topSize: 11, label: "Retriever nhanh" }, info: "Bi-encoder hoặc BM25: mã hóa câu hỏi và đoạn văn riêng rẽ → quét được cả kho." },
      { id: "ce", shape: "box", at: [-7, 10, 0], hidden: true, name: "Cross-encoder", props: { w: 1.3, d: 1.3, h: 0.9, tone: "pink", top: "top-5", topSize: 11, label: "Cross-encoder" }, info: "Đưa câu hỏi và đoạn văn qua mô hình cùng lúc (attention qua lại) → chính xác nhưng chậm, chỉ dùng cho danh sách ngắn." },
      { id: "lat", shape: "bars", at: [-13, 15, 0], hidden: true, name: "Độ trễ", props: { values: [Math.log10(62), Math.log10(458), Math.log10(10700)], labels: ["BM25", "ColBERT", "Cross-enc."], showValues: true, format: function (v) { return Math.round(Math.pow(10, v)).toLocaleString("vi-VN") + " ms"; }, gap: 2.1, bw: 0.8, maxH: 2.4, tone: "slate", highlight: 2, hlTone: "pink", label: "Độ trễ (thang log, số liệu slide)" }, info: "BM25: 62 ms; ColBERT: 458 ms (end-to-end); cross-encoder BERT-base: 10.700 ms cho 1.000 đoạn. Phần cứng khác nhau nên chỉ để so cỡ." },

      // --- J: agentic RAG ---
      { id: "agJ", shape: "chip", at: [20, 0, 0], hidden: true, name: "Agent", props: { w: 1.6, label: "Agent" } },
      { id: "g1", shape: "box", at: [17.5, -2.5, 0], hidden: true, name: "Quyết định 1", props: { w: 1.2, d: 1.2, h: 0.5, tone: "amber", top: "1", topSize: 13, label: "Có cần tìm không?" } },
      { id: "g2", shape: "box", at: [22.5, -2.5, 0], hidden: true, name: "Quyết định 2", props: { w: 1.2, d: 1.2, h: 0.5, tone: "amber", top: "2", topSize: 13, label: "Hỏi gì?" } },
      { id: "g3", shape: "box", at: [22.5, 2.5, 0], hidden: true, name: "Quyết định 3", props: { w: 1.2, d: 1.2, h: 0.5, tone: "amber", top: "3", topSize: 13, label: "Kết quả đủ tốt chưa?" }, info: "Self-RAG tự phê bình; CRAG dùng bộ đánh giá độ liên quan để chọn hành động: dùng, tìm lại hay bỏ." },
      { id: "srJ", shape: "server", at: [17.5, 2.5, 0], hidden: true, name: "Công cụ tìm kiếm", props: { units: 2, label: "Công cụ tìm kiếm" } },
      { id: "ansJ", shape: "bubble", at: [20, 0, 0], hidden: true, props: { text: "Trả lời, kèm nguồn", tone: "green", z: 1.6 } },

      // --- K: lỗi thường gặp (3 phía × 3 lỗi) ---
      failBox("f1", 0, 0, "amber", "Trần recall", "Bằng chứng không được truy xuất thì agent không thể dùng."),
      failBox("f2", 1, 0, "amber", "Chỉ mục cũ", "Tài liệu đã đổi nhưng embedding/chỉ mục chưa cập nhật."),
      failBox("f3", 2, 0, "amber", "Lộ quyền truy cập", "Trả về nội dung người dùng không được phép xem."),
      failBox("f4", 0, 1, "violet", "Lạc giữa ngữ cảnh", "Mô hình bỏ sót thông tin nằm giữa ngữ cảnh dài (thiên lệch vị trí)."),
      failBox("f5", 1, 1, "violet", "Bị nhiễu", "Nội dung na ná nhưng không liên quan làm lệch câu trả lời."),
      failBox("f6", 2, 1, "violet", "Bằng chứng mâu thuẫn", "Các nguồn mâu thuẫn nhau, hoặc mâu thuẫn với kiến thức của mô hình."),
      failBox("f7", 0, 2, "red", "Lỗi cộng dồn", "Sai sớm (truy vấn tệ) kéo theo các quyết định sau."),
      failBox("f8", 1, 2, "red", "Không biết dừng", "Không có điều kiện dừng rõ ràng: tìm mãi hoặc dừng quá sớm."),
      failBox("f9", 2, 2, "red", "Prompt injection", "Văn bản truy xuất được chứa chỉ thị điều khiển agent."),

      // --- L: tóm tắt ---
      { id: "s1", shape: "box", at: [-5, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "indigo", top: "1", label: "Vì sao truy xuất" } },
      { id: "s2", shape: "box", at: [-2.6, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "amber", top: "2", label: "Lập chỉ mục" } },
      { id: "s3", shape: "box", at: [-0.2, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "violet", top: "3", label: "Truy xuất" } },
      { id: "s4", shape: "box", at: [2.2, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "pink", top: "4", label: "Agentic RAG" } },
      { id: "s5", shape: "box", at: [4.6, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "red", top: "5", label: "Lỗi" } },
      { id: "s6", shape: "toolbox", at: [7.4, 0, 0], hidden: true, props: { label: "Bài 4 · Tool use →" } },
    ],

    steps: [
      // 1 · Vì sao cần truy xuất
      {
        show: A,
        camera: { focus: A.concat(["ans2"]) },
        caption: "Ví dụ trong bài giảng: “Giờ trợ giảng nào tuần này vắng nhất?”",
        loop: true,
        timeline: [
          { at: 0, set: "qlog", visible: false },
          { at: 100, from: "user", to: "lm", text: "Giờ TA nào vắng nhất?", tone: "amber", dur: 1100 },
          { at: 1300, set: "ans1", visible: true },
          { at: 3600, set: "ans1", visible: false },
          { at: 3700, set: "qlog", visible: true },
          { at: 4100, from: "qlog", to: "lm", text: "nhật ký", tone: "violet", dur: 1000 },
          { at: 5200, set: "ans2", visible: true },
          { at: 5300, pulse: "qlog" },
          { at: 8200, pulse: "lm" },
        ],
      },
      // 2 · Pipeline
      {
        hide: A,
        show: B,
        camera: { focus: B.concat(["ansB"]), pad: 0.08 },
        caption: "Lập chỉ mục làm trước một lần; truy xuất + sinh chạy mỗi khi có câu hỏi.",
        loop: true,
        timeline: [
          { at: 0, from: "docs", to: "chunker", text: "tài liệu", tone: "amber", dur: 800 },
          { at: 900, from: "chunker", to: "emb", text: "chunk", tone: "amber", dur: 800 },
          { at: 1800, from: "emb", to: "vdb", text: "vector", tone: "amber", dur: 800 },
          { at: 2650, pulse: "vdb" },
          { at: 3300, from: "qB", to: "retr", text: "câu hỏi", tone: "indigo", dur: 1100 },
          { at: 4500, from: "vdb", to: "retr", text: "top-K", tone: "violet", dur: 800 },
          { at: 5400, from: "retr", to: "gen", text: "K đoạn văn", tone: "indigo", dur: 800 },
          { at: 6300, set: "ansB", visible: true },
          { at: 8600, pulse: "gen" },
        ],
      },
      // 3 · Thử tay: chunking
      {
        hide: B,
        show: ["srcC", "qC"],
        camera: { focus: C, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "mode",
            label: "Cách chia",
            options: [
              { value: "nho", label: "Cố định · nhỏ" },
              { value: "lon", label: "Cố định · lớn" },
              { value: "chong", label: "Cố định + chồng lấp" },
              { value: "cautruc", label: "Theo cấu trúc" },
            ],
          },
        ],
        onChange: function (s, api) {
          var m = CHUNKS[s.mode];
          ["k1", "k2", "k3", "k4"].forEach(function (id, i) {
            var on = i < m.list.length;
            api.setVisible(id, on);
            if (!on) return;
            var hit = i === m.hit;
            var mark = hit ? (m.ok === true ? " · khớp nhất ✓ đủ thông tin" : m.ok === false ? " · khớp nhất ✗ thiếu giờ hạn" : " · khớp (quá rộng)") : "";
            var text = m.list[i];
            var lines = text.length > 56 ? [text.slice(0, text.indexOf(". ", 40) + 1), text.slice(text.indexOf(". ", 40) + 2)] : [text];
            api.setProps(id, { title: "Chunk " + (i + 1) + mark, lines: lines, tone: hit ? (m.ok === true ? "green" : m.ok === false ? "red" : "amber") : "paper" });
          });
          api.caption("Ví dụ minh họa, phỏng theo slide.\n" + m.cap);
        },
      },
      // 4 · Contextual retrieval
      {
        hide: C,
        show: D,
        camera: { focus: D, pad: 0.1 },
        caption: "Contextual retrieval: ghép ngữ cảnh do LLM viết vào đầu chunk, trước khi tạo embedding và chỉ mục BM25.",
        loop: true,
        timeline: [
          { at: 900, from: "docD", to: "lmD", text: "toàn văn + chunk", tone: "violet", dur: 1000 },
          { at: 2100, from: "lmD", to: [4, 11, 0.4], text: "câu ngữ cảnh", tone: "green", dur: 1000 },
          { at: 3200, set: "chD", props: { tone: "green", title: "Chunk đã thêm ngữ cảnh — khớp được câu hỏi", lines: ["[Trích báo cáo quý 2/2023 của ACME; doanh thu quý 1: 314 triệu USD.]", "Doanh thu tăng 3% so với quý trước."] } },
          { at: 3250, pulse: "lmD" },
          { at: 6800, pulse: "docD" },
        ],
      },
      // 5 · Thử tay: RAPTOR
      {
        hide: D,
        show: ["L1", "L2", "L3", "L4"],
        camera: { focus: E, pad: 0.12 },
        controls: [
          {
            type: "choice",
            key: "loai",
            label: "Loại câu hỏi",
            options: [
              { value: "detail", label: "Chi tiết: “HW1 hạn khi nào?”" },
              { value: "theme", label: "Tổng quát: “Khóa học xoay quanh gì?”" },
            ],
          },
        ],
        timeline: [
          { at: 300, pulse: "L1" },
          { at: 400, pulse: "L3" },
          { at: 700, set: "e1", visible: true },
          { at: 700, set: "e2", visible: true },
          { at: 700, set: "e3", visible: true },
          { at: 700, set: "e4", visible: true },
          { at: 900, set: "S1", visible: true },
          { at: 900, set: "S2", visible: true },
          { at: 1500, set: "e5", visible: true },
          { at: 1500, set: "e6", visible: true },
          { at: 1700, set: "R", visible: true },
        ],
        onChange: function (s, api) {
          if (s.loai === "detail") {
            api.highlight(["L2"]);
            api.caption("Ví dụ minh họa: câu hỏi chi tiết khớp một chunk lá (C2).\nCây: tạo embedding → gom cụm → LLM tóm tắt → embedding bản tóm tắt → lặp lại.");
          } else {
            api.highlight(["R", "S1", "S2"]);
            api.caption("Ví dụ minh họa: câu hỏi tổng quát khớp nút tóm tắt ở tầng cao,\nthứ mà không chunk riêng lẻ nào chứa đủ.");
          }
        },
      },
      // 6 · HNSW
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        caption: "Bắt đầu ở tầng thưa nhất, nhảy tham lam tới điểm gần câu hỏi (cam) hơn; hết đường thì xuống tầng. Khoảng log N bước.",
        loop: true,
        timeline: [
          { at: 300, from: hp(P2[0], 4.4), to: hp(P2[1], 4.4), lift: 0.3, text: "nhảy", tone: "pink", dur: 900 },
          { at: 1300, from: hp(P2[1], 4.4), to: hp(P2[1], 2.2), lift: 0, text: "xuống tầng", tone: "violet", dur: 700 },
          { at: 2100, from: hp(P1[1], 2.2), to: hp(P1[3], 2.2), lift: 0.3, text: "nhảy", tone: "violet", dur: 800 },
          { at: 3000, from: hp(P1[3], 2.2), to: hp(P1[3], 0), lift: 0, text: "xuống tầng", tone: "indigo", dur: 700 },
          { at: 3800, from: hp(P0[3], 0), to: hp(P0[6], 0), lift: 0.3, text: "gần nhất", tone: "green", dur: 800 },
          { at: 4650, set: "hL0", props: { highlight: [6] } },
          { at: 4700, pulse: "hL0" },
          { at: 7200, pulse: "hT0" },
        ],
      },
      // 7 · BM25 vs DPR
      {
        hide: F,
        show: G,
        camera: { focus: G, pad: 0.1 },
        caption: "BM25 khớp đúng từ (giỏi với mã lỗi, tên riêng); DPR khớp nghĩa (giỏi khi diễn đạt khác).\nMỗi bên hụt đúng ở chỗ bên kia giỏi.",
        loop: true,
        timeline: [
          { at: 300, from: [-10, -10, 3.4], to: [-12.5, -7.5, 2.2], lift: 0.4, text: "từ khóa", tone: "amber", dur: 900 },
          { at: 1250, set: "invG", props: { tone: "green" } },
          { at: 1900, from: [-10, -10, 3.4], to: [-7.3, -11.3, 0.3], lift: 0.4, text: "vector câu hỏi", tone: "indigo", dur: 1000 },
          { at: 2950, set: "vecG", props: { query: [0.2, 1.2], radius: 1.1, highlight: [1, 2, 7] } },
          { at: 5600, pulse: "qG" },
        ],
      },
      // 8 · Thử tay: BM25 / Dense / Hybrid
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "q",
            label: "Câu hỏi",
            options: [
              { value: "q1", label: "“Lỗi E-4021 là gì?”" },
              { value: "q2", label: "“Máy sập nguồn ngay lúc mở”" },
            ],
          },
          {
            type: "choice",
            key: "r",
            label: "Retriever",
            options: [
              { value: "bm25", label: "BM25" },
              { value: "dense", label: "Dense" },
              { value: "hybrid", label: "Hybrid (RRF)" },
            ],
          },
        ],
        onChange: function (s, api) {
          var q = QUERIES[s.q];
          var fused = rrf([q.bm25, q.dense], 60);
          var order = s.r === "bm25" ? q.bm25 : s.r === "dense" ? q.dense : fused.order;
          api.setProps("qH", { lines: [q.text + "   (tài liệu đúng: " + q.rel + ")"] });
          api.setProps("retH", { label: s.r === "bm25" ? "BM25" : s.r === "dense" ? "Dense (DPR)" : "Hybrid · RRF, k = 60" });
          var pos = order.indexOf(q.rel);
          ["r1", "r2", "r3", "r4", "r5"].forEach(function (id, i) {
            var d = order[i];
            var title = "#" + (i + 1) + " · " + d + (i < 2 ? " · vào ngữ cảnh" : "") + (s.r === "hybrid" ? " · RRF " + num(fused.score[d], 4) : "");
            var tone = d === q.rel ? (i < 2 ? "green" : "red") : i < 2 ? "indigo" : "paper";
            api.setProps(id, { title: title, lines: [DOCS[d]], tone: tone });
          });
          var ok = pos < 2;
          api.caption(
            "Ví dụ minh họa (thứ hạng BM25/Dense đặt tay; RRF tính thật).\nTài liệu đúng " + q.rel + " ở hạng " + (pos + 1) + (ok ? " → nằm trong top-2 ✓" : " → rơi khỏi top-2 ✗")
          );
        },
      },
      // 9 · Xếp hạng lại
      {
        hide: H,
        show: I,
        camera: { focus: I, pad: 0.1 },
        caption: "Lọc thô bằng retriever rẻ, rồi để cross-encoder (đọc câu hỏi và đoạn văn cùng lúc) xếp lại danh sách ngắn.",
        loop: true,
        timeline: [
          { at: 0, from: "corp", to: "bi", text: "cả kho", tone: "slate", dur: 900 },
          { at: 1000, from: "bi", to: "ce", text: "100 ứng viên", tone: "indigo", dur: 900 },
          { at: 2000, from: "ce", to: [-4.2, 10, 0.6], text: "5 tốt nhất", tone: "pink", dur: 900 },
          { at: 3000, pulse: "lat" },
          { at: 5200, pulse: "ce" },
        ],
      },
      // 10 · Agentic RAG
      {
        hide: I,
        show: J,
        camera: { focus: J.concat(["ansJ"]), pad: 0.1 },
        caption: "Ba quyết định: có cần tìm? hỏi gì? kết quả đủ tốt chưa? — truy xuất trở thành một hành động của agent.",
        loop: true,
        timeline: [
          { at: 0, from: [20, -5.5, 0.6], to: "agJ", text: "câu hỏi", tone: "amber", dur: 800 },
          { at: 900, from: "agJ", to: "g1", text: "cần tìm?", tone: "amber", dur: 700 },
          { at: 1700, from: "g1", to: "g2", text: "có", tone: "green", dur: 700 },
          { at: 2500, from: "g2", to: "srJ", text: "truy vấn 1", tone: "indigo", dur: 900 },
          { at: 3500, from: "srJ", to: "g3", text: "kết quả", tone: "violet", dur: 900 },
          { at: 4500, from: "g3", to: "g2", text: "chưa đủ → hỏi lại", tone: "red", dur: 800 },
          { at: 5400, from: "g2", to: "srJ", text: "truy vấn 2", tone: "indigo", dur: 900 },
          { at: 6400, from: "srJ", to: "g3", text: "kết quả", tone: "violet", dur: 900 },
          { at: 7400, from: "g3", to: "agJ", text: "đủ ✓", tone: "green", dur: 700 },
          { at: 8150, set: "ansJ", visible: true },
          { at: 10200, pulse: "agJ" },
        ],
      },
      // 11 · Lỗi thường gặp
      {
        hide: J,
        show: K,
        camera: { focus: K, pad: 0.1 },
        caption: "Vàng: phía truy xuất · Tím: phía đọc · Đỏ: phía vòng lặp. Bấm vào từng ô để xem mô tả.",
        loop: true,
        timeline: [
          { at: 0, pulse: "f1" },
          { at: 150, pulse: "f2" },
          { at: 300, pulse: "f3" },
          { at: 1200, pulse: "f4" },
          { at: 1350, pulse: "f5" },
          { at: 1500, pulse: "f6" },
          { at: 2400, pulse: "f7" },
          { at: 2550, pulse: "f8" },
          { at: 2700, pulse: "f9" },
          { at: 4200, pulse: "f9" },
        ],
      },
      // 12 · Tóm tắt
      {
        hide: K,
        show: L,
        camera: { focus: L, pad: 0.08 },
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
