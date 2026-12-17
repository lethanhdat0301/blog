// Cảnh bài 8 · Hệ đa agent (CS329Z, bài giảng 8)
(function () {
  // ---- Bước 3: bốn mẫu điều phối ----
  var TOPO = {
    ind: { hub: "Bộ gộp", title: "Independent", peers: [], why: ["Không nhắn nhau giữa chừng", "Bộ gộp chọn / ghép kết quả"], how: "n", msgs: function (n) { return n; } },
    cen: { hub: "Orchestrator", title: "Centralized", peers: [], why: ["Orchestrator chia và nhận việc", "Dễ kiểm soát, dễ thành nút thắt"], how: "2n", msgs: function (n) { return 2 * n; } },
    dec: { hub: "Trạng thái chung", title: "Swarm (decentralized)", peers: ["p12", "p23", "p13"], why: ["Mọi agent nói với mọi agent", "Khám phá rộng, tốn giao tiếp nhất"], how: "n·(n − 1)", msgs: function (n) { return n * (n - 1); } },
    hyb: { hub: "Orchestrator", title: "Hybrid", peers: ["p13"], why: ["Orchestrator + vài đường ngang", "Linh hoạt, cần luật ai nói với ai"], how: "2n + 2", msgs: function (n) { return 2 * n + 2; } },
  };
  var PEERS = ["p12", "p23", "p13"];

  // ---- Bước 4: % chênh so với hệ một agent, in trên slide (Kim và cộng sự) ----
  var BENCH = {
    browse: { name: "BrowseComp-Plus", d: [0, -35, 9, 0, 6] },
    finance: { name: "Finance Agent", d: [0, 57, 75, 81, 73] },
    plan: { name: "PlanCraft", d: [0, -70, -41, -50, -39] },
    work: { name: "Workbench", d: [0, -11, 6, -1, -1] },
  };
  var ARCH = ["1 agent", "Independent", "Decentralized", "Centralized", "Hybrid"];

  // ---- Bước 8: Magentic-One (ví dụ minh họa) ----
  var LEDGER = {
    tien: { lines: ["Xong chưa?  chưa", "Có tiến triển?  có", "Số vòng kẹt:  0", "Ai làm tiếp?  WebSurfer — mở trang kết quả"], who: "web", cap: "Có tiến triển → chọn agent nói tiếp, gửi chỉ dẫn." },
    ket: { lines: ["Xong chưa?  chưa", "Có tiến triển?  không", "Số vòng kẹt:  2 (chưa quá 2)", "Ai làm tiếp?  Coder — thử cách khác"], who: "coder", cap: "Kẹt chưa quá 2 vòng → vẫn ở vòng trong, thử hướng khác." },
    replan: { lines: ["Xong chưa?  chưa", "Có tiến triển?  không", "Số vòng kẹt:  3 (> 2)", "→ quay lại Task Ledger, lập kế hoạch mới"], who: null, cap: "Kẹt quá 2 vòng → cập nhật Task Ledger, lập kế hoạch mới." },
    xong: { lines: ["Xong chưa?  rồi", "→ báo đáp án cuối", "  (hoặc phỏng đoán tốt nhất)"], who: null, cap: "Xong → báo đáp án cuối (hoặc phỏng đoán tốt nhất)." },
  };

  // ---- Bước 10: các góc nhìn về lỗi ----
  function pct1(v) {
    return String(v).replace(".", ",") + "%";
  }
  var FAILS = {
    mast: {
      bars: { values: [44.2, 32.3, 23.5], labels: ["Thiết kế hệ thống", "Lệch giữa agent", "Kiểm chứng"], max: 50, gap: 2.8, highlight: 0, format: pct1 },
      title: "MAST (Cemri và cộng sự, 2025)",
      lines: ["Kiểu lỗi đơn lẻ nhiều nhất:", "lặp lại bước 15,7% · nghĩ một đằng làm một nẻo 13,2%", "· không biết điều kiện dừng 12,4%"],
      cap: "Phần lớn lỗi nằm ở thiết kế hệ thống, không chỉ ở mô hình.",
    },
    coop: {
      bars: {
        values: [0.48, 0.28, 0.47, 0.26],
        labels: ["GPT-5 ×1", "GPT-5 ×2", "Claude ×1", "Claude ×2"],
        max: 0.6,
        gap: 2.6,
        highlight: 0,
        format: function (v) {
          return v.toFixed(2).replace(".", ",");
        },
      },
      title: "CooperBench · tỉ lệ thành công",
      lines: ["×1 = một agent làm cả hai việc", "×2 = hai agent, mỗi agent một việc rồi phối hợp", "600 bài · 12 thư viện · 4 ngôn ngữ"],
      cap: "Một agent làm cả hai việc thắng hai agent phối hợp.",
    },
    why: {
      bars: { values: [42, 32, 26], labels: ["Kỳ vọng", "Cam kết", "Giao tiếp"], max: 50, gap: 2.8, highlight: 0, format: pct1 },
      title: "Vì sao phối hợp hỏng (CooperBench)",
      lines: ["Kỳ vọng: vẫn làm như thể agent kia không làm gì", "Cam kết: hứa rồi không làm", "Giao tiếp: không nói rõ ý định, câu hỏi, tiến độ"],
      cap: "Lỗi hàng đầu: đoán sai việc agent kia đang làm.",
    },
    beh: {
      bars: null,
      title: "Lỗi hành vi (Zou, 2026)",
      lines: ["Đồng điệu: các mô hình khác nhau kể cùng một câu đùa,", "  cùng ví “thời gian như dòng sông” → swarm thiếu đa dạng.", "Mục tiêu xung đột: đôi khi giải quyết bằng vũ lực;", "  mô hình mới hơn thường đi tới thỏa hiệp."],
      cap: "Nhiều agent không tự động nghĩa là nhiều góc nhìn khác nhau.",
    },
  };

  var A = ["L1", "L2", "L3", "L4", "nAx"];
  var B = ["sas", "m1", "m2", "m3", "nSas", "nMas", "nKim"];
  var C = ["inQ", "hub", "outC", "w1", "w2", "w3", "hw1", "hw2", "hw3", "nTopo"];
  var D = ["k0", "k1", "k2", "k3", "k4", "nB"];
  var K = ["k0", "k1", "k2", "k3", "k4"];
  var E = ["a1", "a2", "a3", "a4", "nDy1", "nDy2"];
  var F = ["uH", "aA", "aB", "ctl", "nH"];
  var G = ["cA", "sA", "tC", "tS", "lC", "lS", "lA", "card"];
  var H = ["orch", "coder", "term", "web", "file", "taskL", "progL"];
  var I = ["repo", "g1", "g2", "g3"];
  var I2 = ["fS", "c1", "c2", "c3", "nW"];
  var J = ["fB", "fN"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  Sim.register("cs329z/he-da-agent", {
    entities: [
      // --- A: từ mô hình đến hệ đa agent ---
      { id: "L1", shape: "box", at: [-4.5, 4.5, 0], hidden: true, name: "Mô hình", props: { w: 1.3, d: 1.3, h: 0.4, tone: "slate", top: "1", topSize: 13, label: "Mô hình · một lần gọi" } },
      { id: "L2", shape: "box", at: [-1.5, 1.5, 0], hidden: true, name: "Workflow", props: { w: 1.3, d: 1.3, h: 0.8, tone: "indigo", top: "2", topSize: 13, label: "Workflow · phân loại bug" } },
      { id: "L3", shape: "box", at: [1.5, -1.5, 0], hidden: true, name: "Agent", props: { w: 1.3, d: 1.3, h: 1.2, tone: "violet", top: "3", topSize: 13, label: "Agent · làm một tính năng" } },
      { id: "L4", shape: "box", at: [4.5, -4.5, 0], hidden: true, name: "Hệ đa agent", props: { w: 1.3, d: 1.3, h: 1.6, tone: "pink", top: "×n", topSize: 13, label: "Đa agent · bảo trì cả repo" }, info: "Hệ đa agent (MAS): một nhóm agent cùng hướng tới một nhiệm vụ chung." },
      { id: "nAx", shape: "note", at: [0, 0, 0], hidden: true, props: { z: 2.9, size: 13, tone: "pink", title: "Thiết kế hệ đa agent: ba câu hỏi", lines: ["Điều phối · ai giao việc cho ai?", "Giao tiếp · thông tin đi kênh nào, tới ai?", "Phối hợp · ai giữ việc nào, việc nào trước?"] } },

      // --- B: một hay nhiều agent ---
      { id: "sas", shape: "chip", at: [-3, 17, 0], hidden: true, name: "Một agent", props: { w: 1.6, label: "Một agent" } },
      { id: "m1", shape: "box", at: [1.6, 12.4, 0], hidden: true, name: "Agent A", props: { w: 1, d: 1, h: 0.6, tone: "indigo", top: "A", topSize: 12 } },
      { id: "m2", shape: "box", at: [3, 11, 0], hidden: true, name: "Agent B", props: { w: 1, d: 1, h: 0.6, tone: "violet", top: "B", topSize: 12, label: "Nhiều agent" }, info: "Lợi: song song, chuyên môn hóa, ngữ cảnh gọn, thăm dò nhiều hướng. Giá: giao việc và nhắn tin tốn kém, rơi ngữ cảnh, làm trùng hoặc ghi đè, lỗi lan, khó gỡ lỗi." },
      { id: "m3", shape: "box", at: [4.4, 9.6, 0], hidden: true, name: "Agent C", props: { w: 1, d: 1, h: 0.6, tone: "green", top: "C", topSize: 12 } },
      { id: "nSas", shape: "note", at: [-3, 17, 0], hidden: true, props: { z: 2.3, size: 12, tone: "indigo", title: "Nên dùng một agent khi", lines: ["các bước phụ thuộc chặt nhau", "cùng sửa một trạng thái chung", "đã đạt chất lượng, chi phí, độ trễ"] } },
      { id: "nMas", shape: "note", at: [3, 11, 0], hidden: true, props: { z: 2.3, size: 12, tone: "violet", title: "Thử nhiều agent khi", lines: ["việc con tách được", "ngữ cảnh chia nhỏ được", "song song / chuyên môn hóa giải", "  quyết một nút thắt đã đo"] } },
      { id: "nKim", shape: "note", at: [3, 17, 0], hidden: true, props: { size: 12, tone: "paper", title: "Kim và cộng sự (2025) · mô hình mạnh nhất mỗi họ", lines: ["MAS tốt nhất so với một agent:", "GPT +12,3% · Gemini −4,6% · Claude −7,2%"] } },

      // --- C: bốn mẫu điều phối ---
      { id: "inQ", shape: "person", at: [9.6, 4.4, 0], hidden: true, name: "Yêu cầu", props: { tone: "amber", label: "Yêu cầu" } },
      { id: "hub", shape: "box", at: [12.9, 1.1, 0], hidden: true, name: "Điểm trung tâm", props: { w: 1.5, d: 1.5, h: 0.7, tone: "indigo", top: "★", topSize: 14, label: "Orchestrator" } },
      { id: "outC", shape: "doc", at: [16.25, -2.25, 0], hidden: true, name: "Kết quả", props: { tone: "paper", label: "Kết quả" } },
      { id: "w1", shape: "box", at: [8.55, 0.2, 0], hidden: true, name: "Worker 1", props: { w: 1.1, d: 1.1, h: 0.6, tone: "violet", top: "1", topSize: 12 } },
      { id: "w2", shape: "box", at: [9.4, -2.4, 0], hidden: true, name: "Worker 2", props: { w: 1.1, d: 1.1, h: 0.6, tone: "violet", top: "2", topSize: 12 } },
      { id: "w3", shape: "box", at: [12.05, -3.3, 0], hidden: true, name: "Worker 3", props: { w: 1.1, d: 1.1, h: 0.6, tone: "violet", top: "3", topSize: 12 } },
      { id: "hw1", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [12.9, 1.1, 0.05], to: [8.55, 0.2, 0.05], route: "direct", tone: "indigo" } },
      { id: "hw2", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [12.9, 1.1, 0.05], to: [9.4, -2.4, 0.05], route: "direct", tone: "indigo" } },
      { id: "hw3", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [12.9, 1.1, 0.05], to: [12.05, -3.3, 0.05], route: "direct", tone: "indigo" } },
      { id: "p12", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [8.55, 0.2, 0.05], to: [9.4, -2.4, 0.05], route: "direct", tone: "pink", dashed: true } },
      { id: "p23", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [9.4, -2.4, 0.05], to: [12.05, -3.3, 0.05], route: "direct", tone: "pink", dashed: true } },
      { id: "p13", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [8.55, 0.2, 0.05], to: [12.05, -3.3, 0.05], route: "direct", tone: "pink", dashed: true } },
      { id: "nTopo", shape: "note", at: [20.2, -3.7, 0], hidden: true, props: { size: 12, tone: "indigo", title: "", lines: [""] } },

      // --- D: kiến trúc theo tác vụ ---
      { id: "k0", shape: "box", at: [-18.4, 4.4, 0], hidden: true, name: "Một agent", props: { w: 1.1, d: 1.1, h: 1.4, tone: "slate", label: "1 agent · mốc" }, info: "Mốc so sánh: hệ một agent. Chiều cao các cột khác = mốc + mức chênh in trên biểu đồ của slide (Kim và cộng sự, 2025)." },
      { id: "k1", shape: "box", at: [-16.2, 2.2, 0], hidden: true, name: "Independent", props: { w: 1.1, d: 1.1, h: 1.4, tone: "indigo", label: "Independent" } },
      { id: "k2", shape: "box", at: [-14, 0, 0], hidden: true, name: "Decentralized", props: { w: 1.1, d: 1.1, h: 1.4, tone: "indigo", label: "Decentralized" } },
      { id: "k3", shape: "box", at: [-11.8, -2.2, 0], hidden: true, name: "Centralized", props: { w: 1.1, d: 1.1, h: 1.4, tone: "indigo", label: "Centralized" } },
      { id: "k4", shape: "box", at: [-9.6, -4.4, 0], hidden: true, name: "Hybrid", props: { w: 1.1, d: 1.1, h: 1.4, tone: "indigo", label: "Hybrid" } },
      { id: "nB", shape: "note", at: [-10.75, 3.25, 0], hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

      // --- E: DyLAN ---
      { id: "a1", shape: "box", at: [-4.5, -9.5, 0], hidden: true, name: "Agent 1", props: { w: 1.3, d: 1.3, h: 0.7, tone: "indigo", top: "A1", topSize: 13 } },
      { id: "a2", shape: "box", at: [-1.5, -12.5, 0], hidden: true, name: "Agent 2", props: { w: 1.3, d: 1.3, h: 0.7, tone: "violet", top: "A2", topSize: 13 } },
      { id: "a3", shape: "box", at: [1.5, -15.5, 0], hidden: true, name: "Agent 3", props: { w: 1.3, d: 1.3, h: 0.7, tone: "green", top: "A3", topSize: 13 } },
      { id: "a4", shape: "box", at: [4.5, -18.5, 0], hidden: true, name: "Agent 4", props: { w: 1.3, d: 1.3, h: 0.7, tone: "amber", top: "A4", topSize: 13 } },
      { id: "nDy1", shape: "note", at: [0, -14, 0], hidden: true, props: { z: 2.3, size: 12, tone: "indigo", title: "Chọn đội (DyLAN)", lines: ["1 · chấm điểm câu trả lời của lượt trước", "2 · gộp điểm ngược về từng agent", "3 · giữ các agent điểm quan trọng cao nhất"] } },
      { id: "nDy2", shape: "note", at: [3, -11, 0], hidden: true, props: { size: 12, tone: "green", title: "Khi giải việc mới", lines: ["loại dần agent kém · dừng sớm khi 2/3 đồng ý", "DyLAN: 68,3 điểm · 24,85 lần gọi API", "(LATS: hơn 400 lần gọi)"] } },

      // --- F: handoff hay agent-as-tool ---
      { id: "uH", shape: "person", at: [9.5, 18.5, 0], hidden: true, name: "Người dùng", props: { tone: "amber", label: "Người dùng" } },
      { id: "aA", shape: "chip", at: [13, 15, 0], hidden: true, name: "Agent tiếp nhận", props: { w: 1.5, label: "Agent tiếp nhận" } },
      { id: "aB", shape: "chip", at: [16.5, 11.5, 0], hidden: true, name: "Agent chuyên môn", props: { w: 1.5, tone: "violet", label: "Agent chuyên môn" } },
      { id: "ctl", shape: "bubble", at: [13, 15, 0], hidden: true, name: "Quyền điều khiển", props: { text: "🎛 quyền điều khiển", tone: "amber", z: 1.9 } },
      { id: "nH", shape: "note", at: [16, 18, 0], hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

      // --- G: A2A ---
      { id: "cA", shape: "chip", at: [-17, 17, 0], hidden: true, name: "A2A client", props: { w: 1.5, label: "Agent 1 · A2A client" } },
      { id: "sA", shape: "chip", at: [-11, 11, 0], hidden: true, name: "A2A server", props: { w: 1.5, tone: "violet", label: "Agent 2 · A2A server" } },
      { id: "tC", shape: "toolbox", at: [-14, 20, 0], hidden: true, name: "Công cụ qua MCP", props: { label: "MCP · CSDL, Web API, file" } },
      { id: "tS", shape: "toolbox", at: [-8, 14, 0], hidden: true, name: "Công cụ qua MCP", props: { label: "MCP · GitHub, Slack" } },
      { id: "lC", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-17, 17, 0.05], to: [-14, 20, 0.05], route: "direct", tone: "slate", dashed: true } },
      { id: "lS", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-11, 11, 0.05], to: [-8, 14, 0.05], route: "direct", tone: "slate", dashed: true } },
      { id: "lA", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-17, 17, 0.05], to: [-11, 11, 0.05], route: "direct", tone: "violet" } },
      { id: "card", shape: "note", at: [-11, 11, 0], hidden: true, name: "Agent Card", props: { z: 1.9, size: 12, mono: true, tone: "violet", title: "Agent Card (rút gọn)", lines: ["name: Agent ABC", "skills: Skill A, Skill B", "capabilities: streaming, push", "auth: Bearer"] } },
      { id: "taskN", shape: "note", at: [-14, 14, 0], hidden: true, props: { z: 2.6, size: 12, tone: "green", title: "Task #1", lines: ["đang làm…"] } },

      // --- H: Magentic-One ---
      { id: "orch", shape: "box", at: [11, -11, 0], hidden: true, name: "Orchestrator", props: { w: 1.6, d: 1.6, h: 0.8, tone: "indigo", top: "★", topSize: 15, label: "Orchestrator" }, info: "Magentic-One: orchestrator giữ Task Ledger (vòng ngoài) và Progress Ledger (vòng trong), chọn agent nói tiếp và giao chỉ dẫn." },
      { id: "coder", shape: "box", at: [12.4, -14.4, 0], hidden: true, name: "Coder", props: { w: 1, d: 1, h: 0.6, tone: "violet", top: "</>", topSize: 11, label: "Coder" }, info: "Viết code và lập luận để giải việc." },
      { id: "term", shape: "box", at: [14, -16, 0], hidden: true, name: "ComputerTerminal", props: { w: 1, d: 1, h: 0.6, tone: "slate", top: ">_", topSize: 11, label: "Terminal" }, info: "Chạy code mà Coder viết." },
      { id: "web", shape: "box", at: [15.6, -17.6, 0], hidden: true, name: "WebSurfer", props: { w: 1, d: 1, h: 0.6, tone: "green", top: "www", topSize: 10, label: "WebSurfer" }, info: "Duyệt web: mở trang, điền form." },
      { id: "file", shape: "box", at: [17.2, -19.2, 0], hidden: true, name: "FileSurfer", props: { w: 1, d: 1, h: 0.6, tone: "amber", top: "📄", topSize: 11, label: "FileSurfer" }, info: "Đọc file: PDF, pptx, WAV…" },
      { id: "taskL", shape: "note", at: [11, -11, 0], hidden: true, props: { z: 2, size: 12, tone: "indigo", title: "Task Ledger · vòng ngoài", lines: ["dữ kiện đã biết · cần tra · cần suy ra", "phỏng đoán có cơ sở", "kế hoạch"] } },
      { id: "progL", shape: "note", at: [17.25, -12.75, 0], hidden: true, props: { size: 12, tone: "paper", title: "Progress Ledger · ví dụ minh họa", lines: [""] } },

      // --- I: worktree ---
      { id: "repo", shape: "cylinder", at: [-17, -11, 0], hidden: true, name: "Repo chung", props: { r: 0.8, h: 1, tone: "slate", label: "Repo chung" } },
      { id: "g1", shape: "chip", at: [-13, -15, 0], hidden: true, name: "Agent A", props: { w: 1.1, label: "Agent A" } },
      { id: "g2", shape: "chip", at: [-11, -17, 0], hidden: true, name: "Agent B", props: { w: 1.1, tone: "violet", label: "Agent B" } },
      { id: "g3", shape: "chip", at: [-9, -19, 0], hidden: true, name: "Agent C", props: { w: 1.1, tone: "green", label: "Agent C" } },
      { id: "fS", shape: "doc", at: [-9, -15, 0], hidden: true, name: "File dùng chung", props: { tone: "paper", label: "parser.rs · dùng chung" } },
      { id: "c1", shape: "doc", at: [-11, -13, 0], hidden: true, name: "Bản clone A", props: { tone: "indigo", label: "clone A" } },
      { id: "c2", shape: "doc", at: [-9, -15, 0], hidden: true, name: "Bản clone B", props: { tone: "violet", label: "clone B" } },
      { id: "c3", shape: "doc", at: [-7, -17, 0], hidden: true, name: "Bản clone C", props: { tone: "green", label: "clone C" } },
      { id: "nW", shape: "note", at: [-17, -11, 0], hidden: true, props: { z: 1.9, size: 12, mono: true, tone: "slate", title: "current_tasks/", lines: ["A → task_12", "B → task_07", "C → task_12 (trùng: chọn việc khác)"] } },

      // --- J: vì sao hỏng ---
      { id: "fB", shape: "bars", at: [0, 28, 0], hidden: true, name: "Số liệu", props: { values: [44.2, 32.3, 23.5], labels: ["", "", ""], max: 50, maxH: 3, gap: 2.8, bw: 0.9, showValues: true, format: pct1, tone: "slate", highlight: 0, hlTone: "red", labelSize: 11 } },
      { id: "fN", shape: "note", at: [4, 31, 0], hidden: true, props: { size: 12, tone: "red", title: "", lines: [""] } },

      // --- tóm tắt ---
      { id: "s1", shape: "box", at: [-5, -28, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "pink", top: "1", label: "Một hay nhiều?" } },
      { id: "s2", shape: "box", at: [-2.6, -28, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "indigo", top: "2", label: "Điều phối" } },
      { id: "s3", shape: "box", at: [-0.2, -28, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "violet", top: "3", label: "Giao tiếp" } },
      { id: "s4", shape: "box", at: [2.2, -28, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "green", top: "4", label: "Phối hợp" } },
      { id: "s5", shape: "box", at: [4.6, -28, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "red", top: "5", label: "Vì sao hỏng" } },
      { id: "s6", shape: "slab", at: [7.6, -28, 0], hidden: true, props: { w: 2, d: 2, h: 0.3, tone: "paper", label: "Chương 5 · sắp có →" } },
    ],

    steps: [
      // 1 · Từ mô hình đến hệ đa agent
      {
        show: A,
        camera: { focus: A, pad: 0.1 },
        caption: "Càng lên cao, việc càng lớn: một lần gọi → workflow → agent → nhiều agent cùng làm.",
        loop: true,
        timeline: [
          { at: 0, pulse: "L1" },
          { at: 600, pulse: "L2" },
          { at: 1200, pulse: "L3" },
          { at: 1800, pulse: "L4" },
          { at: 2400, from: "L1", via: ["L2", "L3"], to: "L4", text: "việc lớn dần", tone: "pink", dur: 1800 },
          { at: 4400, pulse: "nAx" },
        ],
      },
      // 2 · Một hay nhiều agent?
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        caption: "Nhiều agent chia được việc, nhưng mỗi lần bàn giao đều có giá.",
        loop: true,
        timeline: [
          { at: 200, pulse: "sas" },
          { at: 800, from: "m1", to: "m2", text: "giao việc", tone: "indigo", dur: 800 },
          { at: 1700, from: "m2", to: "m3", text: "bàn giao", tone: "violet", dur: 800 },
          { at: 2600, from: "m3", to: "m1", text: "đồng bộ", tone: "green", dur: 1100 },
          { at: 3900, pulse: "nKim" },
        ],
      },
      // 3 · Thử tay: bốn mẫu điều phối
      {
        hide: B,
        show: ["inQ", "hub", "outC", "w1", "w2", "w3", "nTopo"],
        camera: { focus: C.concat(PEERS), pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "topo",
            label: "Mẫu",
            options: [
              { value: "ind", label: "Independent" },
              { value: "cen", label: "Centralized" },
              { value: "dec", label: "Swarm" },
              { value: "hyb", label: "Hybrid" },
            ],
          },
          { type: "range", key: "n", label: "Số worker (n)", min: 2, max: 10, step: 1, value: 3, format: function (v) { return String(Math.round(v)); } },
        ],
        onChange: function (s, api) {
          var t = TOPO[s.topo];
          var n = Math.round(s.n);
          ["hw1", "hw2", "hw3"].forEach(function (id) {
            api.setVisible(id, true);
          });
          PEERS.forEach(function (id) {
            api.setVisible(id, t.peers.indexOf(id) >= 0);
          });
          api.setProps("hub", { label: t.hub, tone: s.topo === "dec" ? "slate" : "indigo" });
          api.setProps("nTopo", { title: t.title, lines: t.why.concat(["Tin nhắn mỗi vòng ≈ " + t.how, "n = " + n + " → " + t.msgs(n) + " tin"]) });
          api.highlight(s.topo === "cen" ? ["hub"] : s.topo === "dec" ? ["w1", "w2", "w3"] : []);
          api.caption("Ví dụ minh họa: cách đếm tin nhắn là của mình.");
          var acts;
          if (s.topo === "ind") {
            acts = [
              { at: 0, from: "inQ", to: "w1", text: "việc", tone: "amber", dur: 800 },
              { at: 0, from: "inQ", to: "w2", tone: "amber", dur: 800 },
              { at: 0, from: "inQ", to: "w3", tone: "amber", dur: 800 },
              { at: 1000, from: "w1", to: "hub", text: "kết quả", tone: "violet", dur: 800 },
              { at: 1000, from: "w2", to: "hub", tone: "violet", dur: 800 },
              { at: 1000, from: "w3", to: "hub", tone: "violet", dur: 800 },
              { at: 2000, from: "hub", to: "outC", text: "gộp", tone: "green", dur: 800 },
            ];
          } else if (s.topo === "dec") {
            acts = [
              { at: 0, from: "inQ", to: "hub", text: "việc", tone: "amber", dur: 700 },
              { at: 800, from: "w1", to: "w2", text: "nhắn", tone: "pink", dur: 600 },
              { at: 800, from: "w2", to: "w3", tone: "pink", dur: 600 },
              { at: 800, from: "w3", to: "w1", tone: "pink", dur: 600 },
              { at: 1500, from: "w2", to: "w1", tone: "pink", dur: 600 },
              { at: 1500, from: "w3", to: "w2", tone: "pink", dur: 600 },
              { at: 1500, from: "w1", to: "w3", tone: "pink", dur: 600 },
              { at: 2200, from: "w1", to: "hub", tone: "violet", dur: 600 },
              { at: 2200, from: "w3", to: "hub", tone: "violet", dur: 600 },
              { at: 2900, from: "hub", to: "outC", text: "kết quả", tone: "green", dur: 800 },
            ];
          } else {
            acts = [
              { at: 0, from: "inQ", to: "hub", text: "việc", tone: "amber", dur: 700 },
              { at: 800, from: "hub", to: "w1", text: "giao", tone: "indigo", dur: 700 },
              { at: 800, from: "hub", to: "w2", tone: "indigo", dur: 700 },
              { at: 800, from: "hub", to: "w3", tone: "indigo", dur: 700 },
            ];
            if (s.topo === "hyb") acts.push({ at: 1600, from: "w1", to: "w3", text: "hỏi thẳng", tone: "pink", dur: 800 });
            acts = acts.concat([
              { at: 2500, from: "w1", to: "hub", text: "kết quả", tone: "violet", dur: 700 },
              { at: 2500, from: "w2", to: "hub", tone: "violet", dur: 700 },
              { at: 2500, from: "w3", to: "hub", tone: "violet", dur: 700 },
              { at: 3300, from: "hub", to: "outC", text: "trả lời", tone: "green", dur: 800 },
            ]);
          }
          api.play(acts, { loop: true });
        },
      },
      // 4 · Thử tay: kiến trúc theo tác vụ
      {
        hide: C.concat(PEERS),
        show: D,
        camera: { focus: D, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "bench",
            label: "Bộ đánh giá",
            options: [
              { value: "finance", label: "Finance Agent" },
              { value: "plan", label: "PlanCraft" },
              { value: "browse", label: "BrowseComp-Plus" },
              { value: "work", label: "Workbench" },
            ],
          },
        ],
        onChange: function (s, api) {
          var b = BENCH[s.bench];
          var best = 0;
          b.d.forEach(function (d, i) {
            if (d > b.d[best]) best = i;
          });
          K.forEach(function (id, i) {
            var d = b.d[i];
            api.setProps(id, {
              h: Math.max(0.3, ((100 + d) / 100) * 1.4),
              label: ARCH[i] + " · " + (i === 0 ? "mốc" : (d > 0 ? "+" : d < 0 ? "−" : "") + Math.abs(d) + "%"),
              tone: i === best ? "green" : i === 0 ? "slate" : d < 0 ? "red" : "indigo",
            });
          });
          api.setProps("nB", { title: b.name, lines: ["Cột = 1 agent + mức chênh in trên slide", "Tốt nhất: " + (best === 0 ? "1 agent" : ARCH[best]), "Chi phí: 1 agent < orchestrator < swarm"] });
          api.highlight([K[best]]);
          api.caption("Kết quả đảo chiều theo từng bộ đánh giá.");
          api.play([{ at: 100, pulse: K[best] }]);
        },
      },
      // 5 · DyLAN
      {
        hide: D,
        show: E,
        camera: { focus: E, pad: 0.08 },
        caption: "DyLAN: agent chấm điểm lẫn nhau, công lao được tính ngược về từng agent, giữ lại những agent đóng góp nhiều nhất.",
        loop: true,
        timeline: [
          { at: 200, from: "a1", to: "a2", text: "chấm", tone: "indigo", dur: 700 },
          { at: 1000, from: "a2", to: "a3", text: "chấm", tone: "violet", dur: 700 },
          { at: 1800, from: "a3", to: "a4", text: "chấm", tone: "green", dur: 700 },
          { at: 2700, from: "a4", to: "a1", text: "gộp ngược", tone: "amber", dur: 1400 },
          { at: 4200, set: "a1", props: { top: "0,65" } },
          { at: 4400, set: "a2", props: { top: "0,35" } },
          { at: 4600, set: "a3", props: { top: "1,15" } },
          { at: 4800, set: "a4", props: { top: "0,20" } },
          { at: 5600, set: "a2", props: { tone: "paper" } },
          { at: 5600, set: "a4", props: { tone: "paper" } },
          { at: 5800, pulse: "a1" },
          { at: 5800, pulse: "a3" },
          { at: 6400, pulse: "nDy2" },
        ],
      },
      // 6 · Thử tay: handoff hay agent-as-tool
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "giao",
            label: "Cách gọi agent khác",
            options: [
              { value: "handoff", label: "Handoff" },
              { value: "tool", label: "Agent-as-tool" },
            ],
          },
        ],
        onChange: function (s, api) {
          if (s.giao === "handoff") {
            api.setProps("nH", { tone: "violet", title: "Handoff", lines: ["quyền điều khiển chuyển sang agent nhận", "toàn bộ lịch sử hội thoại đi theo", "agent chuyên môn nói chuyện thẳng với người dùng"] });
            api.highlight(["aB"]);
            api.caption("Handoff: agent chuyên môn tiếp quản, người dùng từ giờ nói chuyện với nó.");
            api.play(
              [
                { at: 100, from: "uH", to: "aA", text: "yêu cầu", tone: "amber", dur: 800 },
                { at: 1000, from: "aA", to: "aB", text: "toàn bộ lịch sử", tone: "indigo", dur: 900 },
                { at: 1100, move: "ctl", to: [16.5, 11.5, 0], dur: 800 },
                { at: 2100, from: "aB", to: "uH", text: "trả lời trực tiếp", tone: "violet", dur: 1100 },
                { at: 3300, from: "uH", to: "aB", text: "hỏi tiếp", tone: "amber", dur: 1100 },
              ],
              { loop: true }
            );
          } else {
            api.setProps("nH", { tone: "indigo", title: "Agent-as-tool · as_tool()", lines: ["agent gọi vẫn giữ quyền điều khiển", "chỉ gửi đầu vào cần thiết, nhận kết quả về", "agent gọi tự trả lời người dùng"] });
            api.highlight(["aA"]);
            api.caption("Agent-as-tool: agent chuyên môn như một hàm con — nhận yêu cầu gọn, trả kết quả, không nói chuyện với người dùng.");
            api.play(
              [
                { at: 100, from: "uH", to: "aA", text: "yêu cầu", tone: "amber", dur: 800 },
                { at: 1000, from: "aA", to: "aB", text: "yêu cầu gọn", tone: "indigo", dur: 800 },
                { at: 1900, from: "aB", to: "aA", text: "kết quả", tone: "violet", dur: 800 },
                { at: 2800, from: "aA", to: "uH", text: "trả lời", tone: "green", dur: 900 },
              ],
              { loop: true }
            );
          }
        },
      },
      // 7 · Message board & A2A
      {
        hide: F,
        show: G,
        camera: { focus: G.concat(["taskN"]), pad: 0.08 },
        caption: "A2A: Agent Card → Message → Task → Artifact.",
        loop: true,
        timeline: [
          { at: 200, from: "cA", to: "sA", text: "lấy Agent Card", tone: "slate", dur: 900 },
          { at: 1200, pulse: "card" },
          { at: 1800, from: "cA", to: "sA", text: "Message", tone: "indigo", dur: 900 },
          { at: 2750, set: "taskN", visible: true, props: { lines: ["đang làm…"] } },
          { at: 3000, from: "sA", to: "tS", text: "tools/call", tone: "slate", dur: 700 },
          { at: 3600, from: "sA", to: "cA", text: "tiến độ 1", tone: "violet", dur: 800 },
          { at: 4500, from: "sA", to: "cA", text: "tiến độ 2", tone: "violet", dur: 800 },
          { at: 5400, set: "taskN", props: { lines: ["xong ✓"] } },
          { at: 5500, from: "sA", to: "cA", text: "Artifact", tone: "green", dur: 1000 },
          { at: 8200, set: "taskN", visible: false },
        ],
      },
      // 8 · Thử tay: sổ nhiệm vụ (Magentic-One)
      {
        hide: G.concat(["taskN"]),
        show: H,
        camera: { focus: H, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "vong",
            label: "Vòng này",
            options: [
              { value: "tien", label: "Có tiến triển" },
              { value: "ket", label: "Kẹt 2 vòng" },
              { value: "replan", label: "Kẹt quá 2 vòng" },
              { value: "xong", label: "Đã xong" },
            ],
          },
        ],
        onChange: function (s, api) {
          var l = LEDGER[s.vong];
          api.setProps("progL", { lines: l.lines, tone: s.vong === "replan" ? "amber" : s.vong === "xong" ? "green" : "paper" });
          api.setProps("taskL", { tone: s.vong === "replan" ? "amber" : "indigo" });
          api.highlight(l.who ? [l.who] : ["orch"]);
          api.caption(l.cap);
          if (l.who) {
            api.play([
              { at: 100, from: "orch", to: l.who, text: "chỉ dẫn", tone: "indigo", dur: 900 },
              { at: 1100, from: l.who, to: "orch", text: "kết quả", tone: "violet", dur: 900 },
            ]);
          } else if (s.vong === "replan") {
            api.play([
              { at: 100, pulse: "progL" },
              { at: 700, pulse: "taskL" },
              { at: 1300, pulse: "orch" },
            ]);
          } else {
            api.play([{ at: 100, pulse: "orch" }]);
          }
        },
      },
      // 9 · Thử tay: worktree
      {
        hide: H,
        show: I,
        camera: { focus: I.concat(I2), pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "cho",
            label: "Chỗ làm việc",
            options: [
              { value: "chung", label: "Thư mục chung" },
              { value: "rieng", label: "Worktree riêng" },
            ],
          },
        ],
        onChange: function (s, api) {
          var shared = s.cho === "chung";
          api.setVisible("fS", shared);
          ["c1", "c2", "c3", "nW"].forEach(function (id) {
            api.setVisible(id, !shared);
          });
          if (shared) {
            api.setProps("fS", { tone: "red" });
            api.highlight(["fS"]);
            api.caption("Ba agent sửa cùng một file: ghi đè lên nhau.");
            api.play(
              [
                { at: 0, from: "g1", to: "fS", text: "sửa", tone: "indigo", dur: 700 },
                { at: 300, from: "g2", to: "fS", text: "sửa", tone: "violet", dur: 700 },
                { at: 600, from: "g3", to: "fS", text: "sửa", tone: "green", dur: 700 },
                { at: 1400, pulse: "fS" },
              ],
              { loop: true }
            );
          } else {
            api.highlight(["repo"]);
            api.caption("Mỗi agent một bản clone; gộp lại qua pull · merge · push.");
            api.play(
              [
                { at: 0, from: "g1", to: "c1", text: "sửa", tone: "indigo", dur: 600 },
                { at: 0, from: "g2", to: "c2", text: "sửa", tone: "violet", dur: 600 },
                { at: 0, from: "g3", to: "c3", text: "sửa", tone: "green", dur: 600 },
                { at: 900, from: "c1", to: "repo", text: "pull · merge · push", tone: "indigo", dur: 1000 },
                { at: 2000, from: "c2", to: "repo", tone: "violet", dur: 1000 },
                { at: 3100, from: "c3", to: "repo", tone: "green", dur: 1000 },
                { at: 4200, pulse: "repo" },
              ],
              { loop: true }
            );
          }
        },
      },
      // 10 · Thử tay: vì sao hỏng
      {
        hide: I.concat(I2),
        show: J,
        camera: { focus: J, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "lens",
            label: "Góc nhìn",
            options: [
              { value: "mast", label: "MAST" },
              { value: "coop", label: "CooperBench" },
              { value: "why", label: "Vì sao phối hợp hỏng" },
              { value: "beh", label: "Hành vi" },
            ],
          },
        ],
        onChange: function (s, api) {
          var f = FAILS[s.lens];
          api.setVisible("fB", !!f.bars);
          if (f.bars) api.setProps("fB", f.bars);
          api.setProps("fN", { title: f.title, lines: f.lines });
          api.highlight(f.bars ? ["fB"] : ["fN"]);
          api.caption(f.cap);
          api.play([{ at: 100, pulse: f.bars ? "fB" : "fN" }]);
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
