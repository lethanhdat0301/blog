// Cảnh bài 6 · Mẫu thiết kế agent (CS329Z, bài giảng 6)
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

  // ---- Bước 2: năm mẫu workflow ----
  var PAT = {
    chain: { hl: "pGt", title: "Prompt chaining", lines: ["Chia bài thành chuỗi bước nhỏ", "3 lời gọi LLM, chạy lần lượt", "Đổi độ trễ lấy độ chính xác"], cap: "Chuỗi bước; cổng trượt thì thoát sớm." },
    route: { hl: "pH", title: "Routing", lines: ["Mỗi đầu vào chỉ đi một nhánh: 2 lời gọi", "Câu dễ gửi mô hình rẻ để tiết kiệm", "Các đầu vào là ví dụ minh họa"], cap: "Router phân loại rồi gửi đi đúng một nhánh." },
    par: { hl: "pG", title: "Parallelization", lines: ["Sectioning: việc con độc lập chạy cùng lúc", "Voting: một đầu vào chạy nhiều lần rồi gộp", "Mỗi lời gọi tập trung một khía cạnh"], cap: "Chạy cùng lúc: chia việc, hoặc bỏ phiếu." },
    orch: { hl: "pH", title: "Orchestrator-workers", lines: ["Số việc con quyết lúc chạy, không định trước", "1 + N + 1 lời gọi (ở đây N = 3)"], cap: "Orchestrator tự chia việc rồi giao cho worker." },
    evo: { hl: "pC2", title: "Evaluator-optimizer", lines: ["Cần nhận xét rõ ràng, nói ra được,", "và một LLM đủ sức đưa nhận xét đó", "Nhận xét trong cảnh là ví dụ minh họa"], cap: "Một LLM sinh, một LLM chấm, lặp tới khi đạt." },
  };

  // ---- Bước 4: ReAct (ví dụ Apple Remote trong bài báo) ----
  var MODE = {
    std: { cap: "Trả lời ngay, không nghĩ, không tra: sai." },
    cot: { cap: "Chỉ suy luận, không tra: chuỗi suy luận bịa ra." },
    act: { cap: "Chỉ tra, không nghĩ: không nối được kết quả." },
    react: { cap: "Nghĩ → tra → quan sát → nghĩ tiếp: đúng." },
  };

  // ---- Bước 6: CodeAct ----
  var CTRY = ["cU", "cJ", "cG", "cI"];

  // ---- Bước 9: năm mẫu quản lý ngữ cảnh ----
  var CTX = {
    raw: { hl: "kO2", title: "Giữ nguyên", lines: ["Mọi lượt nằm nguyên trong ngữ cảnh", "Observation chiếm phần lớn token", "Qwen3-Coder 480B: ~$1,29/bài, giải ~53%"], cap: "Giữ nguyên: observation chiếm gần hết." },
    log: { hl: "kLog", title: "Event log bền (OpenHands)", lines: ["Log chỉ thêm, ghi đúng mọi sự kiện", "Mỗi lần gọi LLM: lọc log → dựng input", "Bên ngoài cũng theo dõi được qua log"], cap: "Input được dựng lại từ log mỗi lần gọi." },
    off: { hl: "kMem", title: "Offload vào bộ nhớ (MemGPT)", lines: ["Cất thông tin vào bộ nhớ hoặc file", "rồi mới được phép cắt bớt ngữ cảnh"], cap: "Ghi vào bộ nhớ trước, rồi cắt lượt cũ." },
    cmp: { hl: "kSum", title: "Compaction", lines: ["LLM tóm tắt các lượt cũ thành một đoạn", "Lượt mới nhất giữ nguyên", "Qwen3-Coder: ~$0,64/bài, giải ~54%"], cap: "T1–T2 được tóm tắt thành một khối." },
    mask: { hl: "kO3", title: "Che observation", lines: ["Che kết quả công cụ cũ, giữ lượt mới", "Không tốn thêm lời gọi LLM để tóm tắt", "Qwen3-Coder: ~$0,61/bài, giải ~55%"], cap: "Observation cũ bị che, lượt mới giữ nguyên." },
    iso: { hl: "kSub", title: "Cô lập ngữ cảnh", lines: ["Agent con làm trong ngữ cảnh riêng", "Chỉ trả về kết quả gọn", "Tiết lộ dần: chỉ nạp SKILL.md khi cần"], cap: "Agent con làm riêng, chỉ trả về kết quả." },
  };

  // ---- Bước 10: Pi ----
  var TOOLS = ["read", "bash", "edit", "write", "grep", "find", "ls", "powershell"];
  var PT = TOOLS.map(function (t, i) {
    return "pt" + i;
  });
  var PN = [0, 1, 2, 3, 4, 5, 6].map(function (i) {
    return "pn" + i;
  });
  var PL = [0, 1, 2, 3, 4, 5].map(function (i) {
    return "pl" + i;
  });

  var A = ["aT1", "aW1", "aW2", "aW3", "aWl", "aT2", "aLm", "aTl", "bW", "bA"];
  var B = ["pIn", "pH", "pGt", "pC1", "pC2", "pC3", "pG", "pOut", "pEx", "nP"];
  var Bx = B.concat(["pB1", "pB2", "pB3"]);
  var C = ["sTp", "sSv", "sP1", "sP2", "sP3", "sWr", "sEx", "sOl", "sAr", "aR0", "aR1", "aR2", "aR3", "sN", "sPat"];
  var D = ["rQ", "rLm", "rWk", "rAn"];
  var Dx = D.concat(["rTh", "rOb", "rRes"]);
  var E = ["fAc", "fEn", "fEv", "fSr", "fMe", "nF"];
  var F = ["cAg", "cEn", "nC", "cCt"].concat(CTRY);
  var Fx = F.concat(["cRes"]);
  var G = ["qQ", "qP", "qS1", "qS2", "qSo", "qA", "nQ"];
  var Gx = G.concat(["qB", "qClk"]);
  var H = ["xD1", "xT1", "xM1", "xH1", "xCu", "xW", "xL", "xO", "xR", "xA", "xTk"];
  var KB = ["kSy", "kUs", "kR1", "kA1", "kO1", "kR2", "kA2", "kO2", "kR3", "kA3", "kO3"];
  var I = KB.concat(["kL1", "kL2", "kL3", "kWin", "kN"]);
  var Ix = I.concat(["kLog", "kMem", "kSum", "kSub"]);
  var J = PT.concat(PN, PL, ["pi", "nPi"]);
  var Jx = J.concat(["pa0", "pa1", "pb0", "pb1", "pla0", "pla1", "plb0", "plb1", "pW"]);
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: workflow hay agent ---
    { id: "aT1", shape: "doc", at: RA(-225, -95), hidden: true, props: { tone: "paper", label: "Ticket" } },
    { id: "aW1", shape: "box", at: RA(-75, -95), hidden: true, name: "Bước 1", props: { w: 1, d: 1, h: 0.5, tone: "indigo", label: "phân loại" } },
    { id: "aW2", shape: "box", at: RA(75, -95), hidden: true, name: "Bước 2", props: { w: 1, d: 1, h: 0.5, tone: "indigo", label: "tra chính sách" } },
    { id: "aW3", shape: "box", at: RA(225, -95), hidden: true, name: "Bước 3", props: { w: 1, d: 1, h: 0.5, tone: "indigo", label: "soạn trả lời" } },
    { id: "aWl", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RA(-75, -95, 0.05), to: RA(225, -95, 0.05), route: "direct", tone: "slate", arrow: true } },
    { id: "aT2", shape: "doc", at: RA(-170, 95), hidden: true, props: { tone: "paper", label: "Ticket" } },
    { id: "aLm", shape: "chip", at: RA(0, 95), hidden: true, name: "LLM", props: { w: 1.2, tone: "violet", label: "LLM" }, info: "Agent: LLM tự chọn bước tiếp theo dựa trên quan sát." },
    { id: "aTl", shape: "toolbox", at: RA(170, 95), hidden: true, name: "Công cụ", props: { label: "Công cụ" } },
    { id: "bW", shape: "bubble", at: RA(75, -95), hidden: true, props: { text: "Workflow · code giữ luồng · dễ đoán", tone: "indigo", z: 2.2 } },
    { id: "bA", shape: "bubble", at: RA(85, 95), hidden: true, props: { text: "Agent · LLM giữ luồng · linh hoạt", tone: "violet", z: 2.2 } },

    // --- B: năm mẫu workflow ---
    { id: "pIn", shape: "doc", at: RB(-400, 0), hidden: true, props: { tone: "paper", label: "Đầu vào" } },
    { id: "pH", shape: "chip", at: RB(-250, 0), hidden: true, props: { w: 1.1, tone: "violet", label: "" } },
    { id: "pGt", shape: "box", at: RB(-150, 0), hidden: true, name: "Cổng", props: { w: 0.7, d: 0.7, h: 0.35, tone: "amber", top: "?", topSize: 13, label: "Cổng" }, info: "Cổng kiểm tra giữa chừng: trượt thì thoát sớm." },
    { id: "pC1", shape: "chip", at: RB(-20, -80), hidden: true, props: { w: 1, tone: "violet", label: "" } },
    { id: "pC2", shape: "chip", at: RB(-20, 0), hidden: true, props: { w: 1, tone: "violet", label: "" } },
    { id: "pC3", shape: "chip", at: RB(-20, 80), hidden: true, props: { w: 1, tone: "violet", label: "" } },
    { id: "pG", shape: "chip", at: RB(130, 0), hidden: true, props: { w: 1.1, tone: "indigo", label: "" } },
    { id: "pOut", shape: "slab", at: RB(280, 0), hidden: true, props: { w: 1.2, d: 1.2, h: 0.15, tone: "green", label: "Đầu ra" } },
    { id: "pEx", shape: "slab", at: RB(-150, 95), hidden: true, props: { w: 0.9, d: 0.9, h: 0.12, tone: "red", label: "Thoát" } },
    { id: "pB1", shape: "bubble", at: RB(-250, 0), hidden: true, props: { text: "", tone: "amber", z: 2 } },
    { id: "pB2", shape: "bubble", at: RB(130, 0), hidden: true, props: { text: "", tone: "green", z: 2 } },
    { id: "pB3", shape: "bubble", at: RB(-20, 0), hidden: true, props: { text: "", tone: "red", z: 2 } },
    { id: "nP", shape: "note", at: RB(250, 140), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- C: STORM & Archon ---
    { id: "sTp", shape: "doc", at: RC(-430, 0), hidden: true, props: { tone: "paper", label: "Chủ đề" } },
    { id: "sSv", shape: "box", at: RC(-310, 0), hidden: true, name: "Khảo sát", props: { w: 1, d: 1, h: 0.5, tone: "indigo", label: "Khảo sát" }, info: "Tìm các bài liên quan tới chủ đề." },
    { id: "sP1", shape: "person", at: RC(-230, -40), hidden: true, name: "Góc nhìn", props: { tone: "violet", label: "Các góc nhìn" }, info: "Mỗi góc nhìn dẫn một cuộc hỏi đáp riêng." },
    { id: "sP2", shape: "person", at: RC(-180, 0), hidden: true, name: "Góc nhìn", props: { tone: "violet" } },
    { id: "sP3", shape: "person", at: RC(-130, 40), hidden: true, name: "Góc nhìn", props: { tone: "violet" } },
    { id: "sWr", shape: "person", at: RC(-40, 0), hidden: true, name: "Người viết", props: { tone: "indigo", label: "Người viết" } },
    { id: "sEx", shape: "person", at: RC(90, 0), hidden: true, name: "Chuyên gia", props: { tone: "green", label: "Chuyên gia" }, info: "Tách truy vấn, tìm kiếm, sàng lọc, tổng hợp rồi trả lời kèm nguồn." },
    { id: "sOl", shape: "doc", at: RC(210, 0), hidden: true, props: { tone: "paper", label: "Dàn ý" } },
    { id: "sAr", shape: "doc", at: RC(330, 0), hidden: true, props: { tone: "paper", label: "Bài viết" } },
    { id: "aR0", shape: "slab", at: RC(150, 200, 0), hidden: true, props: { w: 1.6, d: 1.6, h: 0.3, tone: "violet", sideLabel: "Generator ×N" } },
    { id: "aR1", shape: "slab", at: RC(150, 200, 0.55), hidden: true, props: { w: 1.6, d: 1.6, h: 0.3, tone: "pink", sideLabel: "Critic" } },
    { id: "aR2", shape: "slab", at: RC(150, 200, 1.1), hidden: true, props: { w: 1.6, d: 1.6, h: 0.3, tone: "amber", sideLabel: "Ranker" } },
    { id: "aR3", shape: "slab", at: RC(150, 200, 1.65), hidden: true, name: "Archon", props: { w: 1.6, d: 1.6, h: 0.3, tone: "green", sideLabel: "Fuser", label: "Archon" }, info: "Archon xếp các kỹ thuật lúc suy luận thành lớp, rồi dùng tối ưu Bayes để chọn cấu hình." },
    { id: "sN", shape: "note", at: RC(-240, 250), hidden: true, props: { size: 12, tone: "paper", title: "ROUGE-1 (so với bài người viết)", lines: ["STORM: 45,82", "Bỏ bước dàn ý: 26,77", "Đường cơ sở tốt nhất (oRAG): 44,26"] } },
    { id: "sPat", shape: "bubble", at: RC(-370, 0), hidden: true, props: { text: "chuỗi prompt", tone: "amber", z: 2.2 } },

    // --- D: ReAct ---
    { id: "rQ", shape: "note", at: RD(-120, 160), hidden: true, props: { size: 12, tone: "paper", title: "Câu hỏi (HotpotQA)", lines: ["Ngoài Apple Remote, thiết bị nào còn", "điều khiển được chương trình mà", "Apple Remote vốn điều khiển?"] } },
    { id: "rLm", shape: "chip", at: RD(-260, 0), hidden: true, name: "LLM", props: { w: 1.2, tone: "violet", label: "LLM" } },
    { id: "rWk", shape: "cylinder", at: RD(10, 0), hidden: true, name: "Wikipedia", props: { r: 0.6, h: 0.8, tone: "slate", label: "Wikipedia · Search" } },
    { id: "rAn", shape: "box", at: RD(260, 0), hidden: true, props: { w: 1.1, d: 1.1, h: 0.4, tone: "paper", top: "?", topSize: 14, label: "Trả lời" } },
    { id: "rTh", shape: "bubble", at: RD(-260, 0), hidden: true, props: { text: "", tone: "violet", z: 2.9 } },
    { id: "rOb", shape: "bubble", at: RD(10, 0), hidden: true, props: { text: "", tone: "amber", z: 1.8 } },
    { id: "rRes", shape: "bubble", at: RD(260, 0), hidden: true, props: { text: "", tone: "paper", z: 1.6 } },

    // --- E: Reflexion ---
    { id: "fAc", shape: "chip", at: RE(-330, 0), hidden: true, name: "Actor", props: { w: 1.1, tone: "violet", label: "Actor" }, info: "LLM hành động; đọc các bài học trong bộ nhớ trước mỗi lần thử." },
    { id: "fEn", shape: "box", at: RE(-150, -60), hidden: true, props: { w: 1.1, d: 1.1, h: 0.5, tone: "green", top: "🌐", topSize: 15, label: "Môi trường" } },
    { id: "fEv", shape: "chip", at: RE(150, -60), hidden: true, name: "Evaluator", props: { w: 1.1, tone: "pink", label: "Evaluator" } },
    { id: "fSr", shape: "chip", at: RE(330, 0), hidden: true, name: "Tự phản tư", props: { w: 1.1, tone: "indigo", label: "Tự phản tư" } },
    { id: "fMe", shape: "cylinder", at: RE(0, 70), hidden: true, name: "Bộ nhớ dài hạn", props: { r: 0.6, h: 0.7, tone: "amber", label: "Bộ nhớ dài hạn" } },
    { id: "nF", shape: "note", at: RE(260, 225), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- F: CodeAct ---
    { id: "cAg", shape: "chip", at: RF(-350, 0), hidden: true, name: "Agent", props: { w: 1.1, tone: "violet", label: "Agent" } },
    { id: "cEn", shape: "server", at: RF(-120, 0), hidden: true, name: "Môi trường", props: { units: 2, tone: "slate", label: "Môi trường · 5 API" }, info: "lookup_rates, lookup_phone_price, convert_and_tax, estimate_shipping_cost, estimate_final_price." },
    { id: "cU", shape: "box", at: RF(90, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.35, tone: "paper", label: "Mỹ" } },
    { id: "cJ", shape: "box", at: RF(190, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.35, tone: "paper", label: "Nhật" } },
    { id: "cG", shape: "box", at: RF(290, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.35, tone: "paper", label: "Đức" } },
    { id: "cI", shape: "box", at: RF(390, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.35, tone: "paper", label: "Ấn Độ" } },
    { id: "cCt", shape: "bubble", at: RF(-350, 0), hidden: true, props: { text: "Lượt: 0", tone: "paper", z: 2.2 } },
    { id: "cRes", shape: "bubble", at: RF(190, 0), hidden: true, props: { text: "904,00 USD · rẻ nhất", tone: "green", z: 1.5 } },
    { id: "nC", shape: "note", at: RF(-200, 165), hidden: true, props: { size: 12, mono: true, tone: "paper", title: "", lines: [""] } },

    // --- G: lập kế hoạch ---
    { id: "qQ", shape: "doc", at: RG(-355, 0), hidden: true, props: { tone: "paper", label: "Derrickson và Ed Wood cùng quốc tịch?" } },
    { id: "qP", shape: "chip", at: RG(-140, 0), hidden: true, props: { w: 1.2, tone: "violet", label: "LLM" } },
    { id: "qS1", shape: "cylinder", at: RG(15, -55), hidden: true, props: { r: 0.5, h: 0.6, tone: "slate", label: "search · Derrickson" } },
    { id: "qS2", shape: "cylinder", at: RG(15, 55), hidden: true, props: { r: 0.5, h: 0.6, tone: "slate", label: "search · Ed Wood" } },
    { id: "qSo", shape: "chip", at: RG(185, 0), hidden: true, props: { w: 1.1, tone: "indigo", label: "Solver" } },
    { id: "qA", shape: "slab", at: RG(320, 0), hidden: true, props: { w: 1.1, d: 1.1, h: 0.15, tone: "green", label: "yes" } },
    { id: "qB", shape: "bubble", at: RG(-140, 0), hidden: true, props: { text: "", tone: "violet", z: 3 } },
    { id: "qClk", shape: "bubble", at: RG(320, 0), hidden: true, props: { text: "", tone: "paper", z: 1.4 } },
    { id: "nQ", shape: "note", at: RG(265, 140), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- H: context engineering ---
    { id: "xD1", shape: "doc", at: RH(-380, -110), hidden: true, props: { tone: "paper", label: "Tài liệu" } },
    { id: "xT1", shape: "toolbox", at: RH(-380, -10), hidden: true, props: { w: 1.2, label: "Công cụ" } },
    { id: "xM1", shape: "doc", at: RH(-250, -110), hidden: true, props: { tone: "amber", label: "File bộ nhớ" } },
    { id: "xH1", shape: "doc", at: RH(-250, -10), hidden: true, props: { tone: "paper", label: "Lịch sử" } },
    { id: "xCu", shape: "box", at: RH(-110, -60), hidden: true, name: "Chọn lọc", props: { w: 0.9, d: 0.9, h: 0.5, tone: "pink", top: "✂", topSize: 15, label: "Chọn lọc" }, info: "Mỗi lượt chọn lại cái gì vào cửa sổ ngữ cảnh." },
    { id: "xW", shape: "slab", at: RH(30, -60), hidden: true, props: { w: 1.5, d: 1.5, h: 0.2, tone: "paper", label: "Cửa sổ ngữ cảnh" } },
    { id: "xL", shape: "chip", at: RH(180, -60), hidden: true, props: { w: 1.1, tone: "violet", label: "LLM" } },
    { id: "xO", shape: "box", at: RH(-60, 160), hidden: true, props: { w: 0.9, d: 0.9, h: 2.5, tone: "slate", label: "Observation · 83,9%" } },
    { id: "xR", shape: "box", at: RH(80, 160), hidden: true, props: { w: 0.9, d: 0.9, h: 0.3, tone: "violet", label: "Suy luận · 9,6%" } },
    { id: "xA", shape: "box", at: RH(220, 160), hidden: true, props: { w: 0.9, d: 0.9, h: 0.2, tone: "amber", label: "Hành động · 6,5%" } },
    { id: "xTk", shape: "bubble", at: RH(300, 100), hidden: true, props: { text: "Token của một coding agent thô", tone: "paper", z: 3.6, size: 11 } },

    // --- I: năm mẫu quản lý ngữ cảnh ---
    { id: "kSy", shape: "box", at: RI(-400, 0), hidden: true, props: { w: 0.5, d: 0.5, h: 0.5, tone: "ink" } },
    { id: "kUs", shape: "box", at: RI(-345, 0), hidden: true, props: { w: 0.5, d: 0.5, h: 0.35, tone: "indigo" } },
    { id: "kLog", shape: "cylinder", at: RI(-500, 0), hidden: true, name: "Event log", props: { r: 0.6, h: 0.9, tone: "slate", label: "Event log (chỉ thêm)" } },
    { id: "kMem", shape: "cylinder", at: RI(300, 0), hidden: true, name: "Bộ nhớ", props: { r: 0.6, h: 0.8, tone: "amber", label: "Bộ nhớ" } },
    { id: "kSum", shape: "box", at: RI(-120, 0), hidden: true, name: "Tóm tắt", props: { w: 0.9, d: 0.9, h: 0.5, tone: "pink", label: "Tóm tắt T1–T2" } },
    { id: "kSub", shape: "chip", at: RI(300, 0), hidden: true, name: "Agent con", props: { w: 1.1, tone: "green", label: "Agent con" } },
    { id: "kL1", shape: "label", at: RI(-210, 42), hidden: true, props: { text: "T1", size: 13 } },
    { id: "kL2", shape: "label", at: RI(-30, 42), hidden: true, props: { text: "T2", size: 13 } },
    { id: "kL3", shape: "label", at: RI(150, 42), hidden: true, props: { text: "T3", size: 13 } },
    { id: "kWin", shape: "bubble", at: RI(-100, 0), hidden: true, props: { text: "Cửa sổ ngữ cảnh: system · user · 3 lượt", tone: "paper", z: 2.6, size: 11 } },
    { id: "kN", shape: "note", at: RI(-90, 150), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },
  ];
  // ba lượt: suy luận (tím), hành động (cam), observation (xám, cao nhất)
  [0, 1, 2].forEach(function (t) {
    var x = -260 + t * 180;
    ents.push({ id: "kR" + (t + 1), shape: "box", at: RI(x, 0), hidden: true, props: { w: 0.5, d: 0.5, h: 0.25, tone: "violet" } });
    ents.push({ id: "kA" + (t + 1), shape: "box", at: RI(x + 50, 0), hidden: true, props: { w: 0.5, d: 0.5, h: 0.2, tone: "amber" } });
    ents.push({ id: "kO" + (t + 1), shape: "box", at: RI(x + 100, 0), hidden: true, name: "Observation", props: { w: 0.5, d: 0.5, h: 1.6, tone: "slate" } });
  });
  // --- J: Pi ---
  TOOLS.forEach(function (t, i) {
    var on = i < 4;
    ents.push({ id: PT[i], shape: "box", at: RJ(-450 + (i % 4) * 80, i < 4 ? -45 : 50), hidden: true, props: { w: 0.7, d: 0.7, h: on ? 0.45 : 0.25, tone: on ? "green" : "paper", label: t } });
  });
  PN.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RJ(30 + i * 50, 0), hidden: true, props: { w: 0.4, d: 0.4, h: 0.25, tone: "ink" } });
  });
  PL.forEach(function (id, i) {
    ents.push({ id: id, shape: "link", at: [0, 0, 0], hidden: true, props: { from: RJ(30 + i * 50, 0, 0.1), to: RJ(80 + i * 50, 0, 0.1), route: "direct", tone: "slate" } });
  });
  ents = ents.concat([
    { id: "pa0", shape: "box", at: RJ(165, -55), hidden: true, props: { w: 0.4, d: 0.4, h: 0.25, tone: "violet" } },
    { id: "pa1", shape: "box", at: RJ(215, -55), hidden: true, props: { w: 0.4, d: 0.4, h: 0.25, tone: "violet" } },
    { id: "pb0", shape: "box", at: RJ(215, 55), hidden: true, props: { w: 0.4, d: 0.4, h: 0.25, tone: "amber" } },
    { id: "pb1", shape: "box", at: RJ(265, 55), hidden: true, props: { w: 0.4, d: 0.4, h: 0.25, tone: "amber" } },
    { id: "pla0", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RJ(130, 0, 0.1), to: RJ(165, -55, 0.1), route: "direct", tone: "violet" } },
    { id: "pla1", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RJ(165, -55, 0.1), to: RJ(215, -55, 0.1), route: "direct", tone: "violet" } },
    { id: "plb0", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RJ(180, 0, 0.1), to: RJ(215, 55, 0.1), route: "direct", tone: "amber" } },
    { id: "plb1", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RJ(215, 55, 0.1), to: RJ(265, 55, 0.1), route: "direct", tone: "amber" } },
    { id: "pi", shape: "chip", at: RJ(-100, 0), hidden: true, name: "Pi", props: { w: 1.3, tone: "violet", label: "Pi" }, info: "Harness tối giản: vòng lặp kiểu ReAct, gọi công cụ bằng JSON." },
    { id: "pW", shape: "bubble", at: RJ(-100, 0), hidden: true, props: { text: "⚠ không hỏi quyền", tone: "red", z: 2.4 } },
    { id: "nPi", shape: "note", at: RJ(120, 175), hidden: true, props: { size: 12, tone: "paper", title: "Ngữ cảnh dạng cây · rẽ nhánh từ nút cũ", lines: ["Không có: agent con, kiểm tra quyền, plan mode,", "danh sách việc, bash chạy nền", "Sau khi nén: system | tóm tắt | tin nhắn giữ lại"] } },

    // --- tóm tắt ---
    { id: "s1", shape: "box", at: RS(-330, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "pink", top: "1", label: "Workflow / agent" } },
    { id: "s2", shape: "box", at: RS(-195, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "2", label: "5 mẫu workflow" } },
    { id: "s3", shape: "box", at: RS(-60, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "3", label: "ReAct · CodeAct" } },
    { id: "s4", shape: "box", at: RS(75, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "4", label: "Ngữ cảnh" } },
    { id: "s5", shape: "box", at: RS(205, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "5", label: "Pi" } },
    { id: "s6", shape: "slab", at: RS(360, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Bài 7 · Bộ nhớ →" } },
  ]);

  Sim.register("cs329z/mau-thiet-ke-agent", {
    entities: ents,
    steps: [
      // 1 · Workflow hay agent
      {
        show: A,
        camera: { focus: A, pad: 0.08 },
        caption: "Trên: code định sẵn ba bước. Dưới: LLM tự chọn bước.",
        loop: true,
        timeline: [
          { at: 200, from: "aT1", to: "aW1", text: "ticket", tone: "indigo", dur: 700 },
          { at: 1000, from: "aW1", to: "aW2", tone: "indigo", dur: 700 },
          { at: 1800, from: "aW2", to: "aW3", tone: "indigo", dur: 700 },
          { at: 2550, pulse: "aW3" },
          { at: 200, from: "aT2", to: "aLm", text: "ticket", tone: "indigo", dur: 700 },
          { at: 1000, from: "aLm", to: "aTl", text: "tra đơn hàng", tone: "violet", dur: 700 },
          { at: 1800, from: "aTl", to: "aLm", text: "quan sát", tone: "amber", dur: 700 },
          { at: 2600, from: "aLm", to: "aTl", text: "hoàn tiền", tone: "violet", dur: 700 },
          { at: 3400, from: "aTl", to: "aLm", tone: "amber", dur: 700 },
          { at: 4150, pulse: "aLm" },
        ],
      },
      // 2 · Thử tay: năm mẫu workflow
      {
        hide: A,
        show: B,
        camera: { focus: Bx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "mau",
            label: "Mẫu",
            options: [
              { value: "chain", label: "Chuỗi" },
              { value: "route", label: "Định tuyến" },
              { value: "par", label: "Song song" },
              { value: "orch", label: "Orchestrator" },
              { value: "evo", label: "Evaluator" },
            ],
          },
        ],
        onChange: function (s, api) {
          var m = PAT[s.mau];
          var chain = s.mau === "chain";
          api.setVisible("pGt", chain);
          api.setVisible("pEx", chain);
          api.setVisible("pH", s.mau !== "par");
          api.setVisible("pC1", s.mau === "route" || s.mau === "par");
          api.setVisible("pC2", s.mau !== "orch");
          api.setVisible("pC3", s.mau === "route");
          api.setVisible("pG", chain || s.mau === "par" || s.mau === "orch");
          api.setProps("pGt", { top: "?", tone: "amber" });
          api.setProps("pG", { tone: "indigo" });
          api.setProps("pC2", { tone: "violet" });
          api.setProps("nP", { title: m.title, lines: m.lines });
          api.highlight([m.hl]);
          api.caption(m.cap);
          var acts;
          if (chain) {
            api.setProps("pH", { label: "LLM 1" });
            api.setProps("pC2", { label: "LLM 2" });
            api.setProps("pG", { label: "LLM 3", tone: "violet" });
            acts = [
              { at: 200, from: "pIn", to: "pH", text: "đầu vào", tone: "indigo", dur: 700 },
              { at: 1000, from: "pH", to: "pGt", text: "bản nháp", tone: "violet", dur: 600 },
              { at: 1650, set: "pGt", props: { top: "✓", tone: "green" } },
              { at: 1750, from: "pGt", to: "pC2", text: "đạt", tone: "green", dur: 600 },
              { at: 2450, from: "pC2", to: "pG", tone: "violet", dur: 700 },
              { at: 3250, from: "pG", to: "pOut", tone: "violet", dur: 700 },
              { at: 3950, pulse: "pOut" },
              { at: 4800, set: "pGt", props: { top: "?", tone: "amber" } },
              { at: 4900, from: "pIn", to: "pH", text: "đầu vào khác", tone: "indigo", dur: 700 },
              { at: 5700, from: "pH", to: "pGt", text: "bản nháp", tone: "violet", dur: 600 },
              { at: 6350, set: "pGt", props: { top: "✗", tone: "red" } },
              { at: 6450, from: "pGt", to: "pEx", text: "trượt", tone: "red", dur: 600 },
              { at: 7100, pulse: "pEx" },
            ];
          } else if (s.mau === "route") {
            api.setProps("pH", { label: "Router" });
            api.setProps("pC1", { label: "Mô hình mạnh" });
            api.setProps("pC2", { label: "Prompt hoàn tiền" });
            api.setProps("pC3", { label: "Mô hình rẻ" });
            acts = [
              { at: 200, from: "pIn", to: "pH", text: "câu dễ", tone: "indigo", dur: 700 },
              { at: 900, set: "pB1", visible: true, props: { text: "dễ → mô hình rẻ" } },
              { at: 1000, from: "pH", to: "pC3", tone: "amber", dur: 600 },
              { at: 1700, from: "pC3", to: "pOut", tone: "violet", dur: 800 },
              { at: 2700, from: "pIn", to: "pH", text: "câu khó", tone: "indigo", dur: 700 },
              { at: 3400, set: "pB1", props: { text: "khó → mô hình mạnh" } },
              { at: 3500, from: "pH", to: "pC1", tone: "amber", dur: 600 },
              { at: 4200, from: "pC1", to: "pOut", tone: "violet", dur: 800 },
              { at: 5200, from: "pIn", to: "pH", text: "đòi hoàn tiền", tone: "indigo", dur: 700 },
              { at: 5900, set: "pB1", props: { text: "hoàn tiền → prompt riêng" } },
              { at: 6000, from: "pH", to: "pC2", tone: "amber", dur: 600 },
              { at: 6700, from: "pC2", to: "pOut", tone: "violet", dur: 800 },
            ];
          } else if (s.mau === "par") {
            api.setProps("pC1", { label: "Kiểm an toàn" });
            api.setProps("pC2", { label: "Trả lời câu hỏi" });
            api.setProps("pC3", { label: "Lần 3" });
            api.setProps("pG", { label: "Aggregator" });
            acts = [
              { at: 200, from: "pIn", to: "pC1", tone: "indigo", dur: 800 },
              { at: 200, from: "pIn", to: "pC2", tone: "indigo", dur: 800 },
              { at: 1100, from: "pC1", to: "pG", text: "an toàn", tone: "violet", dur: 700 },
              { at: 1100, from: "pC2", to: "pG", text: "câu trả lời", tone: "violet", dur: 700 },
              { at: 1900, from: "pG", to: "pOut", tone: "green", dur: 600 },
              { at: 3000, set: "pC1", props: { label: "Lần 1" } },
              { at: 3000, set: "pC2", props: { label: "Lần 2" } },
              { at: 3000, set: "pC3", visible: true },
              { at: 3200, from: "pIn", to: "pC1", tone: "indigo", dur: 800 },
              { at: 3200, from: "pIn", to: "pC2", tone: "indigo", dur: 800 },
              { at: 3200, from: "pIn", to: "pC3", tone: "indigo", dur: 800 },
              { at: 4100, from: "pC1", to: "pG", text: "A", tone: "violet", dur: 700 },
              { at: 4100, from: "pC2", to: "pG", text: "A", tone: "violet", dur: 700 },
              { at: 4100, from: "pC3", to: "pG", text: "B", tone: "violet", dur: 700 },
              { at: 4850, set: "pB2", visible: true, props: { text: "A · 2/3 phiếu" } },
              { at: 5000, from: "pG", to: "pOut", text: "A", tone: "green", dur: 600 },
            ];
          } else if (s.mau === "orch") {
            api.setProps("pH", { label: "Orchestrator" });
            api.setProps("pC1", { label: "Worker 1" });
            api.setProps("pC2", { label: "Worker 2" });
            api.setProps("pC3", { label: "Worker 3" });
            api.setProps("pG", { label: "Synthesizer" });
            acts = [
              { at: 200, from: "pIn", to: "pH", text: "yêu cầu", tone: "indigo", dur: 700 },
              { at: 900, set: "pB1", visible: true, props: { text: "cần 3 việc con" } },
              { at: 1200, set: "pC1", visible: true },
              { at: 1200, from: "pH", to: "pC1", tone: "amber", dur: 600 },
              { at: 1500, set: "pC2", visible: true },
              { at: 1500, from: "pH", to: "pC2", tone: "amber", dur: 600 },
              { at: 1800, set: "pC3", visible: true },
              { at: 1800, from: "pH", to: "pC3", tone: "amber", dur: 600 },
              { at: 2700, from: "pC1", to: "pG", tone: "violet", dur: 700 },
              { at: 2700, from: "pC2", to: "pG", tone: "violet", dur: 700 },
              { at: 2700, from: "pC3", to: "pG", tone: "violet", dur: 700 },
              { at: 3500, from: "pG", to: "pOut", tone: "green", dur: 600 },
            ];
          } else {
            api.setProps("pH", { label: "Generator" });
            api.setProps("pC2", { label: "Evaluator", tone: "pink" });
            acts = [
              { at: 200, from: "pIn", to: "pH", tone: "indigo", dur: 700 },
              { at: 1000, from: "pH", to: "pC2", text: "bản 1", tone: "violet", dur: 700 },
              { at: 1750, set: "pB3", visible: true, props: { text: "✗ thiếu nguồn", tone: "red" } },
              { at: 1900, from: "pC2", to: "pH", text: "nhận xét", tone: "red", dur: 700 },
              { at: 2700, from: "pH", to: "pC2", text: "bản 2", tone: "violet", dur: 700 },
              { at: 3450, set: "pB3", props: { text: "✗ quá dài" } },
              { at: 3600, from: "pC2", to: "pH", text: "nhận xét", tone: "red", dur: 700 },
              { at: 4400, from: "pH", to: "pC2", text: "bản 3", tone: "violet", dur: 700 },
              { at: 5150, set: "pB3", props: { text: "✓ đạt", tone: "green" } },
              { at: 5300, from: "pC2", to: "pOut", text: "đạt", tone: "green", dur: 800 },
            ];
          }
          api.play(acts, { loop: true });
        },
      },
      // 3 · STORM & Archon
      {
        hide: Bx,
        show: C,
        camera: { focus: C, pad: 0.08 },
        caption: "STORM: một hệ thật ghép từ nhiều mẫu.",
        loop: true,
        timeline: [
          { at: 200, from: "sTp", to: "sSv", text: "chủ đề", tone: "indigo", dur: 700 },
          { at: 1000, from: "sSv", to: "sP2", text: "bài liên quan", tone: "indigo", dur: 700 },
          { at: 1800, move: "sPat", to: RC(-170, 50), dur: 400 },
          { at: 1800, set: "sPat", props: { text: "≈ orchestrator-workers" } },
          { at: 2000, from: "sP1", to: "sWr", tone: "violet", dur: 700 },
          { at: 2000, from: "sP2", to: "sWr", text: "góc nhìn", tone: "violet", dur: 700 },
          { at: 2000, from: "sP3", to: "sWr", tone: "violet", dur: 700 },
          { at: 2900, move: "sPat", to: RC(25, 0), dur: 400 },
          { at: 2900, set: "sPat", props: { text: "≈ evaluator-optimizer" } },
          { at: 3100, from: "sWr", to: "sEx", text: "hỏi", tone: "indigo", dur: 600 },
          { at: 3800, from: "sEx", to: "sWr", text: "đáp + nguồn", tone: "green", dur: 600 },
          { at: 4500, from: "sWr", to: "sEx", text: "hỏi tiếp", tone: "indigo", dur: 600 },
          { at: 5200, from: "sEx", to: "sWr", text: "đáp", tone: "green", dur: 600 },
          { at: 6000, move: "sPat", to: RC(210, 0), dur: 400 },
          { at: 6000, set: "sPat", props: { text: "song song: gộp các hội thoại" } },
          { at: 6200, from: "sWr", to: "sOl", text: "hội thoại", tone: "violet", dur: 700 },
          { at: 7000, from: "sOl", to: "sAr", text: "viết bài", tone: "green", dur: 600 },
          { at: 7700, pulse: "sAr" },
          { at: 8300, move: "sPat", to: RC(150, 200, 1.4), dur: 400 },
          { at: 8300, set: "sPat", props: { text: "Archon: tự tìm tổ hợp", tone: "green" } },
          { at: 8500, pulse: "aR0" },
          { at: 8800, pulse: "aR1" },
          { at: 9100, pulse: "aR2" },
          { at: 9400, pulse: "aR3" },
        ],
      },
      // 4 · Thử tay: ReAct
      {
        hide: C,
        show: D,
        camera: { focus: Dx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "che",
            label: "Cách làm",
            options: [
              { value: "std", label: "Trả lời thẳng" },
              { value: "cot", label: "Chỉ suy luận" },
              { value: "act", label: "Chỉ hành động" },
              { value: "react", label: "ReAct" },
            ],
          },
        ],
        onChange: function (s, api) {
          api.setVisible("rTh", false);
          api.setVisible("rOb", false);
          api.setVisible("rRes", false);
          api.setProps("rAn", { top: "?", tone: "paper" });
          api.setProps("rTh", { tone: "violet" });
          api.caption(MODE[s.che].cap);
          var acts = [{ at: 200, from: "rQ", to: "rLm", text: "câu hỏi", tone: "indigo", dur: 700 }];
          var fail = [];
          if (s.che === "std") {
            api.highlight(["rLm"]);
            acts.push({ at: 1000, from: "rLm", to: "rAn", tone: "violet", dur: 800 });
            fail = [1850, "iPod"];
          } else if (s.che === "cot") {
            api.highlight(["rLm"]);
            acts = acts.concat([
              { at: 1000, set: "rTh", visible: true, props: { text: "Apple Remote dùng cho Apple TV…" } },
              { at: 2300, set: "rTh", props: { text: "…iPhone, iPad điều khiển được Apple TV", tone: "red" } },
              { at: 3500, from: "rLm", to: "rAn", tone: "violet", dur: 800 },
            ]);
            fail = [4350, "iPhone, iPad, iPod Touch"];
          } else if (s.che === "act") {
            api.highlight(["rWk"]);
            acts = acts.concat([
              { at: 1000, from: "rLm", to: "rWk", text: "Search[Apple Remote]", tone: "violet", dur: 700 },
              { at: 1750, set: "rOb", visible: true, props: { text: "…điều khiển Front Row" } },
              { at: 1900, from: "rWk", to: "rLm", tone: "amber", dur: 600 },
              { at: 2700, from: "rLm", to: "rWk", text: "Search[Front Row]", tone: "violet", dur: 700 },
              { at: 3450, set: "rOb", props: { text: "không tìm thấy" } },
              { at: 3600, from: "rWk", to: "rLm", tone: "amber", dur: 600 },
              { at: 4400, from: "rLm", to: "rWk", text: "Search[Front Row (software)]", tone: "violet", dur: 700 },
              { at: 5150, set: "rOb", props: { text: "phần mềm đã ngừng phát triển" } },
              { at: 5300, from: "rWk", to: "rLm", tone: "amber", dur: 600 },
              { at: 6100, from: "rLm", to: "rAn", text: "Finish[yes]", tone: "violet", dur: 800 },
            ]);
            fail = [6950, "yes"];
          } else {
            api.highlight(["rLm", "rWk"]);
            acts = acts.concat([
              { at: 900, set: "rTh", visible: true, props: { text: "nghĩ: tra Apple Remote" } },
              { at: 1400, from: "rLm", to: "rWk", text: "Search[Apple Remote]", tone: "violet", dur: 700 },
              { at: 2150, set: "rOb", visible: true, props: { text: "…điều khiển Front Row" } },
              { at: 2300, from: "rWk", to: "rLm", tone: "amber", dur: 600 },
              { at: 3000, set: "rTh", props: { text: "nghĩ: tra Front Row" } },
              { at: 3300, from: "rLm", to: "rWk", text: "Search[Front Row]", tone: "violet", dur: 700 },
              { at: 4050, set: "rOb", props: { text: "không thấy; gợi ý Front Row (software)" } },
              { at: 4200, from: "rWk", to: "rLm", tone: "amber", dur: 600 },
              { at: 4900, set: "rTh", props: { text: "nghĩ: tra Front Row (software)" } },
              { at: 5200, from: "rLm", to: "rWk", tone: "violet", dur: 700 },
              { at: 5950, set: "rOb", props: { text: "Apple Remote hoặc phím chức năng" } },
              { at: 6100, from: "rWk", to: "rLm", tone: "amber", dur: 600 },
              { at: 6800, set: "rTh", props: { text: "nghĩ: vậy là phím chức năng" } },
              { at: 7300, from: "rLm", to: "rAn", text: "Finish", tone: "violet", dur: 800 },
              { at: 8150, set: "rAn", props: { top: "✓", tone: "green" } },
              { at: 8150, set: "rRes", visible: true, props: { text: "phím chức năng trên bàn phím ✓", tone: "green" } },
              { at: 8250, pulse: "rAn" },
            ]);
          }
          if (fail.length) {
            acts.push({ at: fail[0], set: "rAn", props: { top: "✗", tone: "red" } });
            acts.push({ at: fail[0], set: "rRes", visible: true, props: { text: fail[1] + " ✗", tone: "red" } });
            acts.push({ at: fail[0] + 100, pulse: "rAn" });
          }
          api.play(acts);
        },
      },
      // 5 · Thử tay: Reflexion
      {
        hide: Dx,
        show: E,
        camera: { focus: E, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "fb",
            label: "Phản hồi",
            options: [
              { value: "env", label: "Từ môi trường" },
              { value: "self", label: "Tự soát" },
              { value: "tool", label: "Bộ kiểm có công cụ" },
            ],
          },
        ],
        onChange: function (s, api) {
          var acts;
          api.setProps("fMe", { label: "Bộ nhớ dài hạn" });
          if (s.fb === "env") {
            api.setProps("fEn", { label: "Môi trường", top: "🌐", tone: "green" });
            api.setProps("fEv", { label: "Evaluator" });
            api.setProps("nF", { title: "Reflexion · HotPotQA", tone: "green", lines: ["ReAct + Reflexion: ~0,32 → ~0,54 sau 6 lần thử", "ReAct đơn thuần: đứng yên ~0,34", "(số đọc từ biểu đồ)"] });
            api.highlight(["fMe"]);
            api.caption("Kết quả từ môi trường → bài học → bộ nhớ.");
            acts = [];
            [0, 1].forEach(function (k) {
              var t = 200 + k * 4300;
              acts = acts.concat([
                { at: t, from: "fAc", to: "fEn", text: "lần thử " + (k + 1), tone: "violet", dur: 700 },
                { at: t + 800, from: "fEn", to: "fEv", text: "thưởng 0", tone: "green", dur: 700 },
                { at: t + 1600, from: "fEv", to: "fSr", text: "chưa đạt", tone: "pink", dur: 700 },
                { at: t + 2400, from: "fSr", to: "fMe", text: "bài học", tone: "indigo", dur: 700 },
                { at: t + 3100, set: "fMe", props: { label: "Bộ nhớ · " + (k + 1) + " bài học" } },
                { at: t + 3200, from: "fMe", to: "fAc", text: "đọc lại", tone: "amber", dur: 700 },
              ]);
            });
          } else if (s.fb === "self") {
            api.setProps("fEn", { label: "Môi trường (không dùng)", top: "🌐", tone: "paper" });
            api.setProps("fEv", { label: "Tự chấm" });
            api.setProps("nF", { title: "Tự soát, không phản hồi ngoài", tone: "red", lines: ["GPT-4-Turbo · GSM8K: 91,5 → 88,0 (một prompt)", "CommonSenseQA: 84,0 → 81,5 hoặc 74,5", "Tốn 3–5 lời gọi thay vì 1"] });
            api.highlight(["fEv"]);
            api.caption("Không có phản hồi ngoài: tự sửa làm điểm giảm.");
            acts = [
              { at: 200, from: "fAc", to: "fEv", text: "câu trả lời", tone: "violet", dur: 900 },
              { at: 1200, from: "fEv", to: "fSr", text: "“có thể sai…”", tone: "pink", dur: 700 },
              { at: 2000, from: "fSr", to: "fAc", text: "sửa lại", tone: "red", dur: 1000 },
              { at: 3100, pulse: "fAc" },
            ];
          } else {
            api.setProps("fEn", { label: "Công cụ: tìm kiếm, chạy code", top: "🔧", tone: "amber" });
            api.setProps("fEv", { label: "Bộ kiểm (CRITIC)" });
            api.setProps("nF", { title: "CRITIC: bộ kiểm dùng công cụ", tone: "green", lines: ["AmbigNQ F1: ~64 → ~75 khi có công cụ", "Không có công cụ: chỉ ~67", "(số đọc từ biểu đồ)"] });
            api.highlight(["fEn", "fEv"]);
            api.caption("Bộ kiểm tra lại bằng công cụ rồi mới nhận xét.");
            acts = [
              { at: 200, from: "fAc", to: "fEv", text: "câu trả lời", tone: "violet", dur: 900 },
              { at: 1200, from: "fEv", to: "fEn", text: "kiểm chứng", tone: "pink", dur: 700 },
              { at: 2000, from: "fEn", to: "fEv", text: "bằng chứng", tone: "amber", dur: 700 },
              { at: 2800, from: "fEv", to: "fSr", text: "nhận xét", tone: "pink", dur: 700 },
              { at: 3600, from: "fSr", to: "fAc", text: "sửa đúng chỗ", tone: "green", dur: 1000 },
              { at: 4700, pulse: "fAc" },
            ];
          }
          api.play(acts, { loop: true });
        },
      },
      // 6 · Thử tay: CodeAct
      {
        hide: E,
        show: F,
        camera: { focus: Fx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "ca",
            label: "Hành động",
            options: [
              { value: "json", label: "JSON · mỗi lượt một lời gọi" },
              { value: "code", label: "Code · một đoạn Python" },
            ],
          },
        ],
        onChange: function (s, api) {
          api.setVisible("cRes", false);
          api.setProps("cCt", { text: "Lượt: 0" });
          CTRY.forEach(function (id) {
            api.setProps(id, { tone: "paper" });
          });
          var acts = [];
          if (s.ca === "json") {
            api.setProps("nC", { title: "Hành động JSON · gpt-4-1106: thành công ~52%", lines: ['{"tool": "lookup_rates", "country": "Germany"}', "→ 1.1, 0.19 · giá 700 · sau thuế 916.3", "… rồi lặp lại cho từng nước"] });
            api.highlight(["cAg"]);
            api.caption("Mỗi lượt một lời gọi: 5 API × 4 nước = 20 lượt.");
            var calls = ["lookup_rates", "lookup_phone_price", "convert_and_tax", "estimate_shipping_cost", "estimate_final_price"];
            var back = ["1.1, 0.19", "700", "916.3", "…", "…"];
            calls.forEach(function (c, i) {
              var t = 200 + i * 1100;
              acts.push({ at: t, from: "cAg", to: "cEn", text: c, tone: "violet", dur: 500 });
              acts.push({ at: t + 550, from: "cEn", to: "cAg", text: back[i], tone: "amber", dur: 450 });
              acts.push({ at: t + 1000, set: "cCt", props: { text: "Lượt: " + (i + 1) } });
            });
            acts.push({ at: 5600, set: "cG", props: { tone: "green" } });
            ["cU", "cJ", "cI"].forEach(function (id, k) {
              var t = 5800 + k * 1000;
              acts.push({ at: t, from: "cAg", to: "cEn", text: "×5", tone: "violet", dur: 450 });
              acts.push({ at: t + 500, from: "cEn", to: "cAg", tone: "amber", dur: 400 });
              acts.push({ at: t + 900, set: "cCt", props: { text: "Lượt: " + (10 + k * 5) } });
              acts.push({ at: t + 900, set: id, props: { tone: "green" } });
            });
            acts.push({ at: 8900, set: "cRes", visible: true });
            acts.push({ at: 8900, pulse: "cJ" });
          } else {
            api.setProps("nC", { title: "Hành động code · gpt-4-1106: thành công ~74%", lines: ["for country in countries:", "    ... gọi 5 API ...", "    final_prices[country] = ...", "min(final_prices, key=final_prices.get)"] });
            api.highlight(["cEn"]);
            api.caption("Một lượt: vòng for gọi đủ API, rồi min() chọn nước.");
            acts = [
              { at: 200, from: "cAg", to: "cEn", text: "một đoạn Python", tone: "violet", dur: 900 },
              { at: 1100, set: "cCt", props: { text: "Lượt: 1" } },
            ];
            CTRY.forEach(function (id, k) {
              acts.push({ at: 1300 + k * 450, from: "cEn", to: id, tone: "amber", dur: 400 });
              acts.push({ at: 1700 + k * 450, set: id, props: { tone: "green" } });
            });
            acts.push({ at: 3300, from: "cEn", to: "cAg", text: "Japan 904.0", tone: "green", dur: 800 });
            acts.push({ at: 4100, set: "cRes", visible: true });
            acts.push({ at: 4100, pulse: "cJ" });
          }
          api.play(acts);
        },
      },
      // 7 · Thử tay: lập kế hoạch rồi thực thi
      {
        hide: Fx,
        show: G,
        camera: { focus: Gx, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "pl",
            label: "Cách làm",
            options: [
              { value: "react", label: "ReAct" },
              { value: "rewoo", label: "ReWOO" },
              { value: "llmc", label: "LLMCompiler" },
            ],
          },
        ],
        onChange: function (s, api) {
          api.setVisible("qB", false);
          api.setVisible("qClk", false);
          api.setVisible("qSo", s.pl !== "react");
          var acts = [{ at: 200, from: "qQ", to: "qP", text: "câu hỏi", tone: "indigo", dur: 700 }];
          if (s.pl === "react") {
            api.setProps("qP", { label: "LLM (ReAct)" });
            api.setProps("nQ", { title: "ReAct", lines: ["Nghĩ → hành động → quan sát, lần lượt", "Mỗi quan sát được nối thêm vào prompt"] });
            api.highlight(["qP"]);
            api.caption("Tuần tự: mỗi lần tra phải chờ bước trước.");
            acts = acts.concat([
              { at: 900, set: "qB", visible: true, props: { text: "nghĩ: tra Derrickson" } },
              { at: 1300, from: "qP", to: "qS1", text: "search", tone: "violet", dur: 700 },
              { at: 2100, from: "qS1", to: "qP", text: "người Mỹ", tone: "amber", dur: 700 },
              { at: 2900, set: "qB", props: { text: "nghĩ: tra Ed Wood" } },
              { at: 3300, from: "qP", to: "qS2", text: "search", tone: "violet", dur: 700 },
              { at: 4100, from: "qS2", to: "qP", text: "người Mỹ", tone: "amber", dur: 700 },
              { at: 4900, set: "qB", props: { text: "cả hai là người Mỹ" } },
              { at: 5300, from: "qP", to: "qA", text: "finish(yes)", tone: "green", dur: 900 },
              { at: 6200, set: "qClk", visible: true, props: { text: "tuần tự · prompt dài dần" } },
            ]);
          } else if (s.pl === "rewoo") {
            api.setProps("qP", { label: "Planner" });
            api.setProps("qSo", { label: "Solver" });
            api.setProps("nQ", { title: "ReWOO", lines: ["Planner viết cả kế hoạch một lần, có biến #E", "Worker điền biến; Solver đọc rồi trả lời", "Planner không đọc lại quan sát → ít token"] });
            api.highlight(["qP"]);
            api.caption("Lập kế hoạch một lần, điền bằng chứng, rồi giải.");
            acts = acts.concat([
              { at: 900, set: "qB", visible: true, props: { text: "#E1 = Search[Derrickson] · #E2 = Search[Ed Wood]" } },
              { at: 1700, from: "qP", to: "qS1", text: "#E1", tone: "violet", dur: 700 },
              { at: 2500, from: "qS1", to: "qSo", text: "bằng chứng 1", tone: "amber", dur: 700 },
              { at: 3300, from: "qP", to: "qS2", text: "#E2", tone: "violet", dur: 700 },
              { at: 4100, from: "qS2", to: "qSo", text: "bằng chứng 2", tone: "amber", dur: 700 },
              { at: 4900, from: "qP", to: "qSo", text: "kế hoạch", tone: "violet", dur: 800 },
              { at: 5800, from: "qSo", to: "qA", text: "yes", tone: "green", dur: 700 },
            ]);
          } else {
            api.setProps("qP", { label: "Planner (DAG)" });
            api.setProps("qSo", { label: "LLM · kết luận" });
            api.setProps("nQ", { title: "LLMCompiler", lines: ["Việc không phụ thuộc nhau chạy song song", "Có thể lập lại kế hoạch giữa chừng", "Ví dụ này: nhanh hơn ReAct 1,8 lần"] });
            api.highlight(["qS1", "qS2"]);
            api.caption("Hai lần tra độc lập chạy song song.");
            acts = acts.concat([
              { at: 900, set: "qB", visible: true, props: { text: "$1 = search(Derrickson) ‖ $2 = search(Ed Wood)" } },
              { at: 1700, from: "qP", to: "qS1", text: "$1", tone: "violet", dur: 700 },
              { at: 1700, from: "qP", to: "qS2", text: "$2", tone: "violet", dur: 700 },
              { at: 2500, from: "qS1", to: "qSo", tone: "amber", dur: 700 },
              { at: 2500, from: "qS2", to: "qSo", tone: "amber", dur: 700 },
              { at: 3300, from: "qSo", to: "qA", text: "finish(yes)", tone: "green", dur: 700 },
              { at: 4000, set: "qClk", visible: true, props: { text: "nhanh hơn 1,8×", tone: "green" } },
            ]);
          }
          api.play(acts);
        },
      },
      // 8 · Context engineering
      {
        hide: Gx,
        show: H,
        camera: { focus: H, pad: 0.08 },
        caption: "Mỗi lượt chọn lại từ kho: giữ tập trung, giữ mạch.",
        loop: true,
        timeline: [
          { at: 200, from: "xD1", to: "xCu", tone: "paper", dur: 700 },
          { at: 400, from: "xM1", to: "xCu", tone: "amber", dur: 600 },
          { at: 600, from: "xH1", to: "xCu", tone: "paper", dur: 600 },
          { at: 800, from: "xT1", to: "xCu", tone: "amber", dur: 700 },
          { at: 1550, pulse: "xCu" },
          { at: 1700, from: "xCu", to: "xW", text: "đã chọn", tone: "pink", dur: 700 },
          { at: 2500, from: "xW", to: "xL", tone: "indigo", dur: 600 },
          { at: 3200, from: "xL", to: "xH1", text: "kết quả công cụ", tone: "amber", dur: 1100 },
          { at: 4400, pulse: "xO" },
        ],
      },
      // 9 · Thử tay: năm mẫu quản lý ngữ cảnh
      {
        hide: H,
        show: I,
        camera: { focus: Ix, pad: 0.06 },
        controls: [
          {
            type: "choice",
            key: "ctx",
            label: "Mẫu",
            options: [
              { value: "raw", label: "Giữ nguyên" },
              { value: "log", label: "Event log" },
              { value: "off", label: "Offload" },
              { value: "cmp", label: "Compaction" },
              { value: "mask", label: "Che observation" },
              { value: "iso", label: "Cô lập" },
            ],
          },
        ],
        onChange: function (s, api) {
          var m = CTX[s.ctx];
          api.setVisible("kLog", s.ctx === "log");
          api.setVisible("kMem", s.ctx === "off");
          api.setVisible("kSum", false);
          api.setVisible("kSub", s.ctx === "iso");
          api.setProps("kN", { title: m.title, lines: m.lines });
          api.highlight([m.hl]);
          api.caption(m.cap);
          var acts;
          if (s.ctx === "raw") {
            acts = [
              { at: 300, pulse: "kO1" },
              { at: 600, pulse: "kO2" },
              { at: 900, pulse: "kO3" },
            ];
          } else if (s.ctx === "log") {
            acts = [
              { at: 200, pulse: "kLog" },
              { at: 400, from: "kLog", to: "kSy", tone: "slate", dur: 600 },
              { at: 700, from: "kLog", to: "kO1", text: "dựng lại", tone: "slate", dur: 700 },
              { at: 1000, from: "kLog", to: "kO2", tone: "slate", dur: 800 },
              { at: 1300, from: "kLog", to: "kO3", tone: "slate", dur: 900 },
            ];
          } else if (s.ctx === "off") {
            acts = [
              { at: 300, from: "kO1", to: "kMem", text: "ghi: “sinh nhật 7/2”", tone: "amber", dur: 1200 },
              { at: 1600, pulse: "kMem" },
              { at: 1900, set: "kR1", visible: false },
              { at: 1900, set: "kA1", visible: false },
              { at: 1900, set: "kO1", visible: false },
            ];
          } else if (s.ctx === "cmp") {
            acts = [
              { at: 300, pulse: "kO1" },
              { at: 500, pulse: "kO2" },
              { at: 1000, set: "kR1", visible: false },
              { at: 1000, set: "kA1", visible: false },
              { at: 1000, set: "kO1", visible: false },
              { at: 1000, set: "kR2", visible: false },
              { at: 1000, set: "kA2", visible: false },
              { at: 1000, set: "kO2", visible: false },
              { at: 1050, set: "kSum", visible: true },
              { at: 1150, pulse: "kSum" },
            ];
          } else if (s.ctx === "mask") {
            acts = [
              { at: 600, set: "kO1", props: { h: 0.2, tone: "paper" } },
              { at: 900, set: "kO2", props: { h: 0.2, tone: "paper" } },
              { at: 1300, pulse: "kO3" },
            ];
          } else {
            acts = [
              { at: 300, set: "kO2", visible: false },
              { at: 400, from: "kA2", to: "kSub", text: "giao việc con", tone: "green", dur: 1000 },
              { at: 1500, pulse: "kSub" },
              { at: 2000, from: "kSub", to: "kO2", text: "kết quả gọn", tone: "green", dur: 1000 },
              { at: 3000, set: "kO2", visible: true, props: { h: 0.35, tone: "green" } },
            ];
          }
          api.play(acts);
        },
      },
      // 10 · Case study: Pi
      {
        hide: Ix,
        show: J,
        camera: { focus: Jx, pad: 0.08 },
        caption: "4 công cụ bật sẵn, ngữ cảnh dạng cây, không hỏi quyền.",
        loop: true,
        timeline: [
          { at: 200, from: "pi", to: "pt0", tone: "violet", dur: 500 },
          { at: 600, from: "pi", to: "pt1", tone: "violet", dur: 500 },
          { at: 1000, from: "pi", to: "pt2", tone: "violet", dur: 500 },
          { at: 1400, from: "pi", to: "pt3", tone: "violet", dur: 500 },
          { at: 2200, set: "pla0", visible: true },
          { at: 2300, set: "pa0", visible: true },
          { at: 2600, set: "pla1", visible: true },
          { at: 2700, set: "pa1", visible: true },
          { at: 3300, set: "plb0", visible: true },
          { at: 3400, set: "pb0", visible: true },
          { at: 3700, set: "plb1", visible: true },
          { at: 3800, set: "pb1", visible: true },
          { at: 4500, set: "pW", visible: true },
          { at: 4600, pulse: "pi" },
        ],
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
