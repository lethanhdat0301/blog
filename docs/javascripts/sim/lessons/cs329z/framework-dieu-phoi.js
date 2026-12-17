// Cảnh bài 5 · Framework & điều phối (CS329Z, bài giảng 5)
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
  function pct(v) {
    return String(v).replace(".", ",") + "%";
  }
  function usd(v) {
    return "$" + v.toFixed(2).replace(".", ",");
  }

  // ---- Bước 2: phổ quyền điều khiển ----
  var SPECTRUM = {
    model: { at: RB(-240, 100), title: "Mô hình", lines: ["Một mảnh nhỏ trong một hệ lớn hơn", "OpenAI API · Anthropic API · LiteLLM"], cap: "Chương trình gọi mô hình một lần rồi tự lo phần còn lại." },
    flow: { at: RB(0, 100), title: "Workflow (hệ AI phức hợp)", lines: ["Logic và điều phối nằm trong chương trình", "DSPy · LangGraph"], cap: "Chương trình quyết bước tiếp; LLM chỉ là một trạm." },
    agent: { at: RB(240, 100), title: "Agent", lines: ["Mô hình tự quyết luồng điều khiển", "SWE-agent · OpenHands"], cap: "LLM tự chọn công cụ và bước tiếp theo, lặp tới khi xong." },
  };

  // ---- Bước 3: signature ----
  var SIG = {
    chuoi: { out: ["positive", "Negative", "negative"], tone: ["green", "amber", "amber"], code: ['dspy.Predict("message -> sentiment")'] },
    kieu: {
      out: ["positive · 0,98", "negative · 0,90", "negative · 0,86"],
      tone: ["green", "green", "green"],
      code: ["sentiment: Literal['positive',", "                   'negative', 'neutral']", "confidence: float"],
    },
  };

  // ---- Bước 5: GEPA (vị trí ô sai là minh họa; chỉ tỉ lệ là số của slide) ----
  var GRID = [];
  for (var gi = 0; gi < 20; gi++) GRID.push("g" + gi);
  var FAIL_SMALL = [1, 4, 6, 9, 10, 13, 15, 17, 18];
  var GEPA = {
    lon: { from: "lmBig", fails: [], title: "gpt-5.4-nano · trước tối ưu", lines: ["Đúng 20/20 (100%)", "Mô hình lớn: dùng làm mốc", "và làm mô hình phản tư cho GEPA"], cap: "Mô hình lớn làm đúng cả 20 email kiểm tra." },
    nho: { from: "lmSmall", fails: FAIL_SMALL, title: "Gemma 3 12B · trước GEPA", lines: ["Đúng 11/20 (55%)", "Cùng signature, cùng dữ liệu", "Chấm: ngày + giờ + thời lượng đều khớp"], cap: "Mô hình nhỏ rẻ hơn nhưng chỉ đúng 11/20." },
    sau: { from: "lmSmall", fails: [], tune: true, title: "Gemma 3 12B · sau GEPA", lines: ["Đúng 20/20 (100%)", "Ngân sách: 100 lần gọi thước đo (~3 phút)", "Chỉ đổi phần chỉ dẫn, trọng số giữ nguyên"], cap: "Mô hình lớn đọc lỗi rồi viết lại chỉ dẫn; mô hình nhỏ lên 20/20." },
  };

  // ---- Bước 7: harness ----
  var HARNESS = {
    mini: { name: "Mini SWE-agent", f: ["Chỉ có một công cụ: bash", "Lịch sử: một danh sách nối dài", "Mỗi lệnh một subprocess.run riêng", null] },
    oh: { name: "OpenHands", f: ["Mỗi bước là một sự kiện (file JSON)", "Terminal bền: phiên tmux giữ cd, biến môi trường", "Tự dừng khi lặp cùng hành động 4 lần", null] },
    pi: { name: "Pi", f: ["4 công cụ: read · write · edit · bash", "System prompt dưới 1.000 token", "Không có hệ phân quyền", "Lịch sử dạng cây: rẽ nhánh được"] },
    claw: { name: "OpenClaw", f: ["Tự thức dậy mỗi 30 phút", "Một Gateway chạy lâu giữ mọi kênh chat", "Danh tính từ file Markdown (SOUL.md…)", "3 giờ sáng gom ghi chú vào MEMORY.md"] },
  };
  var FEAT = ["f1", "f2", "f3", "f4"];

  // ---- Bước 8: Terminal-Bench 2, cùng mô hình khác harness (Arena) ----
  var TAX = {
    fable: { name: "Claude Fable 5", cost: [1.08, 0.98, 1.55], ok: [71.1, 72.2, 75.6] },
    opus: { name: "Claude Opus 4.8", cost: [0.76, 0.85, 0.9], ok: [72.2, 72.2, 68.9] },
    sonnet: { name: "Claude Sonnet 4.6", cost: [0.61, 0.55, 0.67], ok: [65.6, 63.3, 62.2] },
    haiku: { name: "Claude Haiku 4.5", cost: [0.25, 0.21, 0.25], ok: [47.8, 31.1, 41.1] },
  };
  var HN = ["Pi", "Codex", "Claude Code"];
  var HB = ["hb0", "hb1", "hb2"];

  // ---- Bước 9: Temporal ----
  var ACT = ["a1", "a2", "a3"];

  var A = ["dat", "sys", "ev", "bA", "nA"];
  var B = ["prog", "llm", "tl", "st1", "st2", "st3", "trk", "mk", "nB"];
  var C = ["msg1", "msg2", "msg3", "lm", "o1", "o2", "o3", "nSig"];
  var D = ["mail", "ext", "gate", "emo", "cal"];
  var E = ["lmBig", "lmSmall", "nG"].concat(GRID);
  var F = ["n0", "nEx", "nPe", "nAc", "nEn", "e0", "e1", "e2", "e3", "e4", "nS"];
  var G = ["core"].concat(FEAT);
  var H = HB.concat(["nH"]);
  var I = ["cli", "srv", "hist", "wrk", "nT"].concat(ACT);
  var J = ["c1", "c2", "c3", "c4", "nJ"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: ba trụ cột ---
    { id: "dat", shape: "box", at: RA(-210, 0), hidden: true, name: "Dữ liệu", props: { w: 1.4, d: 1.4, h: 1.5, tone: "indigo", top: "🗂", topSize: 18, label: "Dữ liệu" }, info: "Dữ liệu huấn luyện, lượt chạy, minh họa, phản hồi của người…" },
    { id: "sys", shape: "box", at: RA(0, 0), hidden: true, name: "Hệ thống", props: { w: 1.4, d: 1.4, h: 1.5, tone: "green", top: "⚙", topSize: 18, label: "Hệ thống / mô hình" }, info: "Mô hình ngôn ngữ, workflow (hệ AI phức hợp), agent…" },
    { id: "ev", shape: "box", at: RA(210, 0), hidden: true, name: "Đánh giá", props: { w: 1.4, d: 1.4, h: 1.5, tone: "pink", top: "✓", topSize: 18, label: "Đánh giá + thước đo" }, info: "Tỉ lệ đạt, khớp chính xác, LLM chấm, chi phí, độ trễ…" },
    { id: "bA", shape: "bubble", at: RA(0, 0), hidden: true, props: { text: "Hệ AI", tone: "green", z: 2.9, size: 13 } },
    { id: "nA", shape: "note", at: RA(0, 175), hidden: true, props: { size: 12, tone: "paper", title: "Framework giấu bớt chi tiết", lines: ["NumPy: tự viết đạo hàm, tự cập nhật trọng số", "PyTorch: loss.backward() · optimizer.step()"] } },

    // --- B: phổ quyền điều khiển ---
    { id: "prog", shape: "doc", at: RB(-230, -30), hidden: true, name: "Chương trình", props: { tone: "paper", label: "Chương trình" } },
    { id: "llm", shape: "chip", at: RB(0, -30), hidden: true, name: "LLM", props: { w: 1.3, tone: "violet", label: "LLM" } },
    { id: "tl", shape: "toolbox", at: RB(230, -30), hidden: true, name: "Công cụ", props: { label: "Công cụ" } },
    { id: "st1", shape: "slab", at: RB(-240, 100), hidden: true, props: { w: 1, d: 1, h: 0.15, tone: "paper", label: "Mô hình" } },
    { id: "st2", shape: "slab", at: RB(0, 100), hidden: true, props: { w: 1, d: 1, h: 0.15, tone: "paper", label: "Workflow" } },
    { id: "st3", shape: "slab", at: RB(240, 100), hidden: true, props: { w: 1, d: 1, h: 0.15, tone: "paper", label: "Agent" } },
    { id: "trk", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RB(-240, 100, 0.05), to: RB(240, 100, 0.05), route: "direct", tone: "slate", arrow: true } },
    { id: "mk", shape: "bubble", at: RB(0, 100), hidden: true, props: { text: "▼ đang xem", tone: "pink", z: 1.5 } },
    { id: "nB", shape: "note", at: RB(480, 70), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- C: signature ---
    { id: "msg1", shape: "bubble", at: RC(-300, -55), hidden: true, props: { text: "“Hôm nay vui quá!”", tone: "paper" } },
    { id: "msg2", shape: "bubble", at: RC(-300, 0), hidden: true, props: { text: "“Hôm nay bực quá!”", tone: "paper" } },
    { id: "msg3", shape: "bubble", at: RC(-300, 55), hidden: true, props: { text: "“Hôm nay rối quá!”", tone: "paper" } },
    { id: "lm", shape: "chip", at: RC(0, 0), hidden: true, name: "Module DSPy", props: { w: 1.3, tone: "violet", label: "dspy.Predict" } },
    { id: "o1", shape: "bubble", at: RC(300, -55), hidden: true, props: { text: "", tone: "paper" } },
    { id: "o2", shape: "bubble", at: RC(300, 0), hidden: true, props: { text: "", tone: "paper" } },
    { id: "o3", shape: "bubble", at: RC(300, 55), hidden: true, props: { text: "", tone: "paper" } },
    { id: "rsn", shape: "bubble", at: RC(0, 0), hidden: true, props: { text: "reasoning: “bực” là cảm xúc tiêu cực…", tone: "violet", z: 2, size: 11 } },
    { id: "nSig", shape: "note", at: RC(0, 135), hidden: true, props: { size: 12, mono: true, tone: "paper", title: "Signature", lines: [""] } },

    // --- D: module ---
    { id: "mail", shape: "doc", at: RD(-360, 0), hidden: true, name: "Email", props: { tone: "paper", label: "“Họp T6 9/10, 10 giờ”" } },
    { id: "ext", shape: "chip", at: RD(-160, 0), hidden: true, name: "LLM 1", props: { w: 1.2, tone: "violet", label: "LLM 1 · trích sự kiện" }, info: "ChainOfThought(ExtractEvent): email → event_name, date, start, duration_minutes." },
    { id: "gate", shape: "box", at: RD(20, 0), hidden: true, name: "Câu if", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "if", topSize: 13, label: "đủ tên, ngày, giờ?" }, info: "Logic Python thường: không phải email nào cũng có sự kiện." },
    { id: "emo", shape: "chip", at: RD(190, 0), hidden: true, name: "LLM 2", props: { w: 1.2, tone: "violet", label: "LLM 2 · chọn emoji" }, info: "ChainOfThought(PickEmoji): một emoji hợp với sự kiện." },
    { id: "cal", shape: "box", at: RD(360, 0), hidden: true, name: "tinycal", props: { w: 1.3, d: 1.3, h: 0.35, tone: "paper", top: "📅", topSize: 15, label: "tinycal" }, info: "Ứng dụng lịch đồ chơi dùng suốt bài giảng." },
    { id: "calEv", shape: "bubble", at: RD(360, 0), hidden: true, props: { text: "T6 9/10 · 10:00 · Meeting", tone: "green", z: 1.6 } },
    { id: "noEv", shape: "bubble", at: RD(20, 105), hidden: true, props: { text: "no event found in email", tone: "red" } },

    // --- E: GEPA ---
    { id: "lmBig", shape: "chip", at: RE(-440, -55), hidden: true, name: "Mô hình lớn", props: { w: 1.1, tone: "violet", label: "gpt-5.4-nano" } },
    { id: "lmSmall", shape: "chip", at: RE(-440, 60), hidden: true, name: "Mô hình nhỏ", props: { w: 1.1, tone: "green", label: "Gemma 3 12B" } },
    { id: "nG", shape: "note", at: RE(290, 70), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },
  ];
  GRID.forEach(function (id, i) {
    var col = i % 5,
      row = Math.floor(i / 5);
    ents.push({ id: id, shape: "box", at: RE(-200 + col * 58, -60 + row * 40), hidden: true, props: { w: 0.55, d: 0.55, h: 0.35, tone: "paper" } });
  });
  ents = ents.concat([
    // --- F: LangGraph ---
    { id: "n0", shape: "slab", at: RF(-390, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.15, tone: "ink", label: "START" } },
    { id: "nEx", shape: "box", at: RF(-200, 0), hidden: true, name: "Node extract", props: { w: 1.1, d: 1.1, h: 0.5, tone: "indigo", label: "extract" }, info: "Node = hàm đọc state, trả về phần state nó đổi: {details: …}." },
    { id: "nPe", shape: "box", at: RF(0, -65), hidden: true, name: "Node pick_emoji", props: { w: 1.1, d: 1.1, h: 0.5, tone: "violet", label: "pick_emoji" } },
    { id: "nAc", shape: "box", at: RF(200, -65), hidden: true, name: "Node add_to_calendar", props: { w: 1.1, d: 1.1, h: 0.5, tone: "green", label: "add_to_calendar" } },
    { id: "nEn", shape: "slab", at: RF(390, 0), hidden: true, props: { w: 0.9, d: 0.9, h: 0.15, tone: "ink", label: "END" } },
    { id: "e0", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RF(-390, 0, 0.05), to: RF(-200, 0, 0.05), route: "direct", tone: "slate", arrow: true } },
    { id: "e1", shape: "link", at: [0, 0, 0], hidden: true, name: "Cạnh có điều kiện", props: { from: RF(-200, 0, 0.05), to: RF(0, -65, 0.05), route: "direct", tone: "amber", dashed: true, arrow: true } },
    { id: "e2", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RF(-200, 0, 0.05), to: RF(390, 0, 0.05), route: "direct", tone: "amber", dashed: true, arrow: true } },
    { id: "e3", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RF(0, -65, 0.05), to: RF(200, -65, 0.05), route: "direct", tone: "slate", arrow: true } },
    { id: "e4", shape: "link", at: [0, 0, 0], hidden: true, props: { from: RF(200, -65, 0.05), to: RF(390, 0, 0.05), route: "direct", tone: "slate", arrow: true } },
    { id: "nS", shape: "note", at: RF(0, 130), hidden: true, props: { size: 12, mono: true, tone: "paper", title: "State", lines: [""] } },

    // --- G: harness ---
    { id: "core", shape: "chip", at: RG(0, 0), hidden: true, name: "Harness", props: { w: 1.4, tone: "violet", label: "" }, info: "Harness = mọi thứ quanh LLM: lập kế hoạch, bộ nhớ, công cụ, hành động lên môi trường và quan sát lại." },
    { id: "f1", shape: "bubble", at: RG(-250, -40), hidden: true, props: { text: "", tone: "indigo" } },
    { id: "f2", shape: "bubble", at: RG(250, -40), hidden: true, props: { text: "", tone: "indigo" } },
    { id: "f3", shape: "bubble", at: RG(-250, 70), hidden: true, props: { text: "", tone: "indigo" } },
    { id: "f4", shape: "bubble", at: RG(250, 70), hidden: true, props: { text: "", tone: "indigo" } },

    // --- H: thuế harness ---
    { id: "hb0", shape: "box", at: RH(-210, 0), hidden: true, name: "Pi", props: { w: 1.2, d: 1.2, h: 1.5, tone: "indigo", label: "Pi" } },
    { id: "hb1", shape: "box", at: RH(0, 0), hidden: true, name: "Codex", props: { w: 1.2, d: 1.2, h: 1.5, tone: "indigo", label: "Codex" } },
    { id: "hb2", shape: "box", at: RH(210, 0), hidden: true, name: "Claude Code", props: { w: 1.2, d: 1.2, h: 1.5, tone: "indigo", label: "Claude Code" } },
    { id: "nH", shape: "note", at: RH(470, 60), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- I: Temporal ---
    { id: "cli", shape: "doc", at: RI(-420, -15), hidden: true, name: "Client", props: { tone: "paper", label: "Code của bạn (client)" } },
    { id: "srv", shape: "server", at: RI(-210, -15), hidden: true, name: "Temporal Server", props: { units: 3, tone: "indigo", label: "Server · hàng đợi" }, info: "Server giữ hàng đợi việc (activity, workflow) và lịch sử thực thi." },
    { id: "hist", shape: "cylinder", at: RI(-210, 95), hidden: true, name: "Lịch sử thực thi", props: { r: 0.6, h: 0.6, tone: "slate", label: "Lịch sử thực thi" } },
    { id: "wrk", shape: "box", at: RI(0, -15), hidden: true, name: "Worker", props: { w: 1.2, d: 1.2, h: 0.7, tone: "green", label: "Worker" }, info: "Worker = tiến trình thật sự chạy workflow và activity." },
    { id: "a1", shape: "box", at: RI(160, -15), hidden: true, name: "Activity", props: { w: 0.8, d: 0.8, h: 0.45, tone: "paper", label: "extract_event" } },
    { id: "a2", shape: "box", at: RI(290, -15), hidden: true, name: "Activity", props: { w: 0.8, d: 0.8, h: 0.45, tone: "paper", label: "select_emoji" } },
    { id: "a3", shape: "box", at: RI(420, -15), hidden: true, name: "Activity", props: { w: 0.8, d: 0.8, h: 0.45, tone: "paper", label: "add_to_calendar" } },
    { id: "stB", shape: "bubble", at: RI(-210, -15), hidden: true, props: { text: "RUNNING", tone: "amber", z: 2.3 } },
    { id: "nT", shape: "note", at: RI(250, 110), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- J: thực hành tốt ---
    { id: "c1", shape: "box", at: RJ(-180, 0), hidden: true, props: { w: 1.1, d: 1.1, h: 0.5, tone: "indigo", top: "1", topSize: 13, label: "Xây" } },
    { id: "c2", shape: "box", at: RJ(0, -70), hidden: true, props: { w: 1.1, d: 1.1, h: 0.5, tone: "violet", top: "2", topSize: 13, label: "Chạy" } },
    { id: "c3", shape: "box", at: RJ(180, 0), hidden: true, props: { w: 1.1, d: 1.1, h: 0.5, tone: "pink", top: "3", topSize: 13, label: "Đánh giá" } },
    { id: "c4", shape: "box", at: RJ(0, 70), hidden: true, props: { w: 1.1, d: 1.1, h: 0.5, tone: "green", top: "4", topSize: 13, label: "Cải tiến" } },
    { id: "nJ", shape: "note", at: RJ(470, 75), hidden: true, props: { size: 12, tone: "red", title: "Bẫy thường gặp", lines: ["Dùng agent khi một workflow là đủ", "Không trace, không timeout, không giới hạn thử lại", "Leo benchmark chung thay vì đánh giá miền mình", "Tin framework mà không xem prompt"] } },

    // --- tóm tắt ---
    { id: "s1", shape: "box", at: RS(-330, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "pink", top: "1", label: "Kỹ nghệ" } },
    { id: "s2", shape: "box", at: RS(-200, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "2", label: "DSPy" } },
    { id: "s3", shape: "box", at: RS(-70, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "3", label: "LangGraph" } },
    { id: "s4", shape: "box", at: RS(60, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "4", label: "Harness" } },
    { id: "s5", shape: "box", at: RS(190, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "5", label: "Temporal" } },
    { id: "s6", shape: "slab", at: RS(350, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Bài 6 · Mẫu thiết kế →" } },
  ]);

  Sim.register("cs329z/framework-dieu-phoi", {
    entities: ents,
    steps: [
      // 1 · Kỹ nghệ agent
      {
        show: A,
        camera: { focus: A, pad: 0.1 },
        caption: "Chỉ có hệ thống là một hệ AI; thêm dữ liệu và đánh giá mới thành kỹ nghệ.",
        loop: true,
        timeline: [
          { at: 0, fade: "dat", to: 0.25, dur: 300 },
          { at: 0, fade: "ev", to: 0.25, dur: 300 },
          { at: 400, pulse: "sys" },
          { at: 2200, fade: "dat", to: 1, dur: 500 },
          { at: 2200, fade: "ev", to: 1, dur: 500 },
          { at: 2400, from: "dat", to: "sys", text: "dữ liệu", tone: "indigo", dur: 900 },
          { at: 2400, from: "ev", to: "sys", text: "thước đo", tone: "pink", dur: 900 },
          { at: 3400, set: "bA", props: { text: "Kỹ nghệ hệ AI", tone: "pink" } },
          { at: 3500, pulse: "sys" },
        ],
      },
      // 2 · Thử tay: phổ quyền điều khiển
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "pho",
            label: "Vị trí",
            options: [
              { value: "model", label: "Mô hình" },
              { value: "flow", label: "Workflow" },
              { value: "agent", label: "Agent" },
            ],
          },
        ],
        onChange: function (s, api) {
          var p = SPECTRUM[s.pho];
          api.setProps("nB", { title: p.title, lines: p.lines.concat(["Lớp chung: Temporal (tin cậy)", "Langfuse, MLflow (quan sát)"]) });
          api.highlight(s.pho === "agent" ? ["llm"] : ["prog"]);
          api.caption(p.cap);
          var acts = [{ at: 0, move: "mk", to: p.at, dur: 500 }];
          if (s.pho === "model") {
            acts = acts.concat([
              { at: 500, from: "prog", to: "llm", text: "1 lần gọi", tone: "indigo", dur: 900 },
              { at: 1500, from: "llm", to: "prog", text: "kết quả", tone: "violet", dur: 900 },
            ]);
          } else if (s.pho === "flow") {
            acts = acts.concat([
              { at: 500, from: "prog", to: "llm", text: "bước 1", tone: "indigo", dur: 800 },
              { at: 1400, from: "llm", to: "prog", tone: "violet", dur: 800 },
              { at: 2300, from: "prog", to: "tl", text: "bước 2", tone: "indigo", dur: 900 },
              { at: 3300, from: "tl", to: "prog", tone: "amber", dur: 900 },
              { at: 4300, from: "prog", to: "llm", text: "bước 3", tone: "indigo", dur: 800 },
              { at: 5200, from: "llm", to: "prog", tone: "violet", dur: 800 },
            ]);
          } else {
            acts = acts.concat([
              { at: 500, from: "prog", to: "llm", text: "mục tiêu", tone: "indigo", dur: 800 },
              { at: 1400, from: "llm", to: "tl", text: "tự chọn công cụ", tone: "violet", dur: 800 },
              { at: 2300, from: "tl", to: "llm", text: "quan sát", tone: "amber", dur: 800 },
              { at: 3200, from: "llm", to: "tl", tone: "violet", dur: 800 },
              { at: 4100, from: "tl", to: "llm", tone: "amber", dur: 800 },
              { at: 5000, from: "llm", to: "prog", text: "xong", tone: "green", dur: 800 },
            ]);
          }
          api.play(acts, { loop: true });
        },
      },
      // 3 · Thử tay: signature
      {
        hide: B,
        show: C,
        camera: { focus: C.concat(["rsn"]), pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "sig",
            label: "Signature",
            options: [
              { value: "chuoi", label: "Chuỗi" },
              { value: "kieu", label: "Có kiểu" },
            ],
          },
          {
            type: "choice",
            key: "mod",
            label: "Module",
            options: [
              { value: "predict", label: "Predict" },
              { value: "cot", label: "ChainOfThought" },
            ],
          },
        ],
        onChange: function (s, api) {
          var g = SIG[s.sig];
          var cot = s.mod === "cot";
          api.setProps("lm", { label: cot ? "dspy.ChainOfThought" : "dspy.Predict" });
          api.setProps("nSig", { title: s.sig === "kieu" ? "Signature có kiểu" : "Signature chuỗi", lines: g.code });
          api.setVisible("rsn", cot);
          ["o1", "o2", "o3"].forEach(function (id) {
            api.setProps(id, { text: "…", tone: "paper" });
          });
          api.highlight(s.sig === "kieu" ? ["nSig"] : ["o2"]);
          api.caption(s.sig === "kieu" ? "Có kiểu: nhãn luôn nằm trong tập cố định, kèm độ tự tin." : "Chuỗi: đúng ý nhưng nhãn không cùng định dạng.");
          var acts = [];
          ["msg1", "msg2", "msg3"].forEach(function (m, i) {
            var t = 200 + i * 1500;
            acts.push({ at: t, from: m, to: "lm", tone: "indigo", dur: 700 });
            acts.push({ at: t + 750, from: "lm", to: ["o1", "o2", "o3"][i], tone: "violet", dur: 700 });
            acts.push({ at: t + 1450, set: ["o1", "o2", "o3"][i], props: { text: g.out[i], tone: g.tone[i] } });
          });
          if (cot) acts.push({ at: 900, pulse: "rsn" });
          api.play(acts);
        },
      },
      // 4 · Module
      {
        hide: C.concat(["rsn"]),
        show: D,
        camera: { focus: D.concat(["calEv", "noEv"]), pad: 0.08 },
        caption: "Hai lần gọi LLM, ở giữa là một câu if Python: email không có sự kiện thì dừng.",
        loop: true,
        timeline: [
          { at: 200, from: "mail", to: "ext", text: "email", tone: "indigo", dur: 800 },
          { at: 1100, from: "ext", to: "gate", text: "ngày, giờ", tone: "violet", dur: 800 },
          { at: 2000, from: "gate", to: "emo", text: "đủ", tone: "green", dur: 800 },
          { at: 2900, from: "emo", to: "cal", text: "📅", tone: "violet", dur: 800 },
          { at: 3700, set: "calEv", visible: true },
          { at: 3800, pulse: "cal" },
          { at: 5200, set: "mail", props: { label: "“Cảm ơn vì slide!”" } },
          { at: 5400, from: "mail", to: "ext", text: "email", tone: "indigo", dur: 800 },
          { at: 6300, from: "ext", to: "gate", text: "None", tone: "violet", dur: 800 },
          { at: 7200, from: "gate", to: "noEv", text: "thiếu ngày/giờ", tone: "red", dur: 700 },
          { at: 7900, set: "noEv", visible: true },
          { at: 8000, pulse: "gate" },
          { at: 9800, set: "noEv", visible: false },
        ],
      },
      // 5 · Thử tay: GEPA
      {
        hide: D.concat(["calEv", "noEv"]),
        show: E,
        camera: { focus: E, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "gepa",
            label: "Mô hình",
            options: [
              { value: "lon", label: "Lớn" },
              { value: "nho", label: "Nhỏ · trước GEPA" },
              { value: "sau", label: "Nhỏ · sau GEPA" },
            ],
          },
        ],
        onChange: function (s, api) {
          var g = GEPA[s.gepa];
          api.setProps("nG", { title: g.title, lines: g.lines, tone: g.fails.length ? "amber" : "green" });
          api.highlight([g.from]);
          api.caption(g.cap);
          var t0 = 200;
          var acts = [];
          if (g.tune) {
            acts.push({ at: 200, from: "lmBig", to: "lmSmall", text: "viết lại chỉ dẫn", tone: "violet", dur: 1100 });
            acts.push({ at: 1300, pulse: "lmSmall" });
            t0 = 1500;
          }
          acts.push({ at: t0, from: g.from, to: RE(-84, 0, 0.3), text: "20 email kiểm tra", tone: "indigo", dur: 900 });
          GRID.forEach(function (id, i) {
            acts.push({ at: t0 + 1000 + i * 70, set: id, props: { tone: g.fails.indexOf(i) >= 0 ? "red" : "green" } });
          });
          api.play(acts);
        },
      },
      // 6 · Thử tay: LangGraph
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "lg",
            label: "Đầu vào",
            options: [
              { value: "nhasi", label: "Email hẹn nha sĩ" },
              { value: "credit", label: "Email báo credit" },
              { value: "agent", label: "create_agent" },
            ],
          },
        ],
        onChange: function (s, api) {
          var agent = s.lg === "agent";
          api.setVisible("nAc", !agent);
          api.setVisible("e3", !agent);
          api.setVisible("e4", !agent);
          api.setProps("nEx", { label: agent ? "model" : "extract" });
          api.setProps("nPe", { label: agent ? "tools" : "pick_emoji", tone: agent ? "amber" : "violet" });
          api.setProps("nS", { title: agent ? "State · messages" : "State", lines: agent ? ["user: dời cà phê với John 30 phút"] : ["email: …", "details: —", "emoji: —", "status: —"] });
          if (s.lg === "nhasi") {
            api.highlight(["e1"]);
            api.caption("route() thấy đủ tên, ngày, giờ → sang pick_emoji.");
            api.play([
              { at: 200, from: "n0", to: "nEx", text: "email", tone: "indigo", dur: 700 },
              { at: 1000, set: "nS", props: { lines: ["email: “Hẹn nha sĩ thứ Tư 7/10, 11 giờ”", "details: Dentist · 2026-10-07 · 11:00", "emoji: —", "status: —"] } },
              { at: 1300, from: "nEx", to: "nPe", text: "route: đủ", tone: "amber", dur: 800 },
              { at: 2200, set: "nS", props: { lines: ["email: “Hẹn nha sĩ thứ Tư 7/10, 11 giờ”", "details: Dentist · 2026-10-07 · 11:00", "emoji: 🦷", "status: —"] } },
              { at: 2400, from: "nPe", to: "nAc", tone: "violet", dur: 700 },
              { at: 3200, set: "nS", props: { lines: ["email: “Hẹn nha sĩ thứ Tư 7/10, 11 giờ”", "details: Dentist · 2026-10-07 · 11:00", "emoji: 🦷", "status: added to calendar"] } },
              { at: 3400, from: "nAc", to: "nEn", tone: "green", dur: 800 },
            ]);
          } else if (s.lg === "credit") {
            api.highlight(["e2"]);
            api.caption("Không có sự kiện → cạnh có điều kiện đưa thẳng tới END.");
            api.play([
              { at: 200, from: "n0", to: "nEx", text: "email", tone: "indigo", dur: 700 },
              { at: 1000, set: "nS", props: { lines: ["email: “Credit OpenRouter đã về!”", "details: None · None · None", "emoji: —", "status: —"] } },
              { at: 1300, from: "nEx", to: "nEn", text: "route: thiếu → END", tone: "amber", dur: 1300 },
            ]);
          } else {
            api.highlight(["nEx", "nPe"]);
            api.caption("create_agent: đồ thị model ⇄ tools dựng sẵn.");
            api.play(
              [
                { at: 200, from: "n0", to: "nEx", text: "yêu cầu", tone: "indigo", dur: 700 },
                { at: 1000, from: "nEx", to: "nPe", text: "gọi công cụ", tone: "violet", dur: 800 },
                { at: 1850, set: "nS", props: { lines: ["user: dời cà phê với John 30 phút", "ai: (gọi công cụ lịch)"] } },
                { at: 1900, from: "nPe", to: "nEx", text: "kết quả", tone: "amber", dur: 800 },
                { at: 2750, set: "nS", props: { lines: ["user: dời cà phê với John 30 phút", "ai: (gọi công cụ lịch)", "tool: đã dời sang 15:30–16:00"] } },
                { at: 2800, from: "nEx", to: "nEn", text: "trả lời", tone: "green", dur: 1300 },
                { at: 4150, set: "nS", props: { lines: ["user: dời cà phê với John 30 phút", "ai: (gọi công cụ lịch)", "tool: đã dời sang 15:30–16:00", "ai: xong, cà phê lúc 15:30"] } },
              ],
              { loop: true }
            );
          }
        },
      },
      // 7 · Thử tay: harness
      {
        hide: F,
        show: G,
        camera: { focus: G, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "har",
            label: "Harness",
            options: [
              { value: "mini", label: "Mini SWE-agent" },
              { value: "oh", label: "OpenHands" },
              { value: "pi", label: "Pi" },
              { value: "claw", label: "OpenClaw" },
            ],
          },
        ],
        onChange: function (s, api) {
          var h = HARNESS[s.har];
          api.setProps("core", { label: h.name });
          var acts = [];
          FEAT.forEach(function (id, i) {
            var t = h.f[i];
            api.setVisible(id, !!t);
            if (t) {
              api.setProps(id, { text: t });
              acts.push({ at: 200 + i * 700, from: "core", to: id, tone: "violet", dur: 600 });
              acts.push({ at: 800 + i * 700, pulse: id });
            }
          });
          api.highlight(["core"]);
          api.caption("Mỗi harness một kiểu đánh đổi.");
          api.play(acts, { loop: true });
        },
      },
      // 8 · Thử tay: thuế harness
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "tax",
            label: "Mô hình",
            options: [
              { value: "haiku", label: "Haiku 4.5" },
              { value: "sonnet", label: "Sonnet 4.6" },
              { value: "opus", label: "Opus 4.8" },
              { value: "fable", label: "Fable 5" },
            ],
          },
        ],
        onChange: function (s, api) {
          var m = TAX[s.tax];
          var best = Math.max.apply(null, m.ok);
          var worst = Math.min.apply(null, m.ok);
          var top = [];
          HB.forEach(function (id, i) {
            var win = m.ok[i] === best;
            if (win) top.push(id);
            api.setProps(id, { h: (m.ok[i] / 100) * 3, tone: win ? "green" : "indigo", label: HN[i] + " · " + pct(m.ok[i]) + " · " + usd(m.cost[i]) });
          });
          api.setProps("nH", { title: m.name + " · Terminal-Bench 2", lines: ["Cột = tỉ lệ thành công; số sau = chi phí mỗi lượt", "Xanh = tốt nhất với mô hình này", "Chênh cao – thấp: " + String(Math.round((best - worst) * 10) / 10).replace(".", ",") + " điểm phần trăm"] });
          api.highlight(top);
          api.caption("Cùng một mô hình, chỉ đổi harness.");
          api.play(top.map(function (id, i) {
            return { at: 100 + i * 200, pulse: id };
          }));
        },
      },
      // 9 · Thử tay: Temporal
      {
        hide: H,
        show: I,
        camera: { focus: I.concat(["stB"]), pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "tem",
            label: "Tình huống",
            options: [
              { value: "binh", label: "Chạy bình thường" },
              { value: "loi", label: "Activity lỗi 503" },
              { value: "chet", label: "Worker tắt khi đang ngủ" },
            ],
          },
        ],
        onChange: function (s, api) {
          var base = [
            { at: 200, from: "cli", to: "srv", text: "start workflow", tone: "indigo", dur: 800 },
            { at: 1000, set: "stB", visible: true, props: { text: "RUNNING", tone: "amber" } },
            { at: 1100, from: "srv", to: "wrk", text: "việc", tone: "indigo", dur: 700 },
            { at: 1900, from: "wrk", to: "a1", tone: "green", dur: 500 },
            { at: 2400, set: "a1", props: { tone: "green" } },
            { at: 2450, from: "srv", to: "hist", text: "ghi", tone: "slate", dur: 500 },
          ];
          var acts;
          if (s.tem === "binh") {
            api.setProps("nT", { title: "Chạy bình thường", lines: ["Mỗi activity xong là ghi vào lịch sử", "Workflow chỉ nối các activity", "Kết quả: added to calendar"], tone: "paper" });
            api.caption("Mỗi bước đều được ghi lại trên server.");
            acts = base.concat([
              { at: 3000, from: "wrk", to: "a2", tone: "green", dur: 500 },
              { at: 3500, set: "a2", props: { tone: "green" } },
              { at: 3550, from: "srv", to: "hist", text: "ghi", tone: "slate", dur: 500 },
              { at: 4100, from: "wrk", to: "a3", tone: "green", dur: 500 },
              { at: 4600, set: "a3", props: { tone: "green" } },
              { at: 4650, from: "srv", to: "hist", text: "ghi", tone: "slate", dur: 500 },
              { at: 5200, set: "stB", props: { text: "COMPLETED", tone: "green" } },
              { at: 5200, from: "srv", to: "cli", text: "added to calendar", tone: "green", dur: 900 },
            ]);
          } else if (s.tem === "loi") {
            api.setProps("nT", { title: "RetryPolicy: tối đa 5 lần", lines: ["select_emoji lỗi 503 ở lần 1 và lần 2", "Server tự thử lại, cách 1 giây", "Lần 3 thành công, workflow chạy tiếp"], tone: "amber" });
            api.caption("Activity lỗi thì server tự thử lại.");
            acts = base.concat([
              { at: 3000, from: "wrk", to: "a2", text: "lần 1", tone: "red", dur: 500 },
              { at: 3500, set: "a2", props: { tone: "red", label: "select_emoji · 503" } },
              { at: 4300, from: "wrk", to: "a2", text: "lần 2", tone: "red", dur: 500 },
              { at: 4800, pulse: "a2" },
              { at: 5600, from: "wrk", to: "a2", text: "lần 3", tone: "green", dur: 500 },
              { at: 6100, set: "a2", props: { tone: "green", label: "select_emoji · ok" } },
              { at: 6150, from: "srv", to: "hist", text: "ghi", tone: "slate", dur: 500 },
              { at: 6700, from: "wrk", to: "a3", tone: "green", dur: 500 },
              { at: 7200, set: "a3", props: { tone: "green" } },
              { at: 7700, set: "stB", props: { text: "COMPLETED", tone: "green" } },
            ]);
          } else {
            api.setProps("nT", { title: "Ngủ 20 giây giữa chừng", lines: ["Worker tắt → workflow vẫn RUNNING", "Bật lại: phát lại lịch sử, bước LLM không chạy lại", "Lịch chỉ có 1 Lab meeting, không phải 2"], tone: "paper" });
            api.caption("Kết quả đã ghi nên bước LLM không chạy lại.");
            acts = base.concat([
              { at: 3000, from: "wrk", to: "a2", tone: "green", dur: 500 },
              { at: 3500, set: "a2", props: { tone: "green" } },
              { at: 3800, from: "wrk", to: "a3", tone: "green", dur: 500 },
              { at: 4300, set: "a3", props: { tone: "green" } },
              { at: 4350, from: "srv", to: "hist", text: "ghi", tone: "slate", dur: 500 },
              { at: 4900, set: "stB", props: { text: "RUNNING · ngủ 20 giây", tone: "amber" } },
              { at: 5600, set: "wrk", props: { tone: "red", label: "Worker (đã tắt)" } },
              { at: 5700, pulse: "srv" },
              { at: 7400, set: "wrk", props: { tone: "green", label: "Worker (bật lại)" } },
              { at: 7600, from: "hist", to: "wrk", text: "phát lại lịch sử", tone: "slate", dur: 1000 },
              { at: 8700, set: "stB", props: { text: "COMPLETED", tone: "green" } },
              { at: 8700, from: "srv", to: "cli", text: "Reminder!", tone: "green", dur: 900 },
            ]);
          }
          var focusId = s.tem === "loi" ? "a2" : s.tem === "chet" ? "wrk" : "srv";
          api.highlight([focusId]);
          api.play(acts);
        },
      },
      // 10 · Thực hành tốt
      {
        hide: I.concat(["stB"]),
        show: J,
        camera: { focus: J, pad: 0.1 },
        caption: "Kỹ nghệ agent là một vòng lặp, mỗi vòng dựa trên bằng chứng từ đánh giá.",
        loop: true,
        timeline: [
          { at: 100, from: "c1", to: "c2", text: "trace", tone: "indigo", dur: 800 },
          { at: 1000, from: "c2", to: "c3", text: "chạy eval", tone: "violet", dur: 800 },
          { at: 1900, from: "c3", to: "c4", text: "bằng chứng", tone: "pink", dur: 800 },
          { at: 2800, from: "c4", to: "c1", text: "sửa", tone: "green", dur: 800 },
          { at: 3700, pulse: "nJ" },
        ],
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
