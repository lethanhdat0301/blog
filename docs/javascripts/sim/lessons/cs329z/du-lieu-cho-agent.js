// Cảnh bài 10 · Agent cần dữ liệu gì? (CS329Z, bài giảng 11)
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

  function vn(v, d) {
    return v.toFixed(d).replace(".", ",");
  }

  // ---- Bước 2: một lượt chạy và mặt nạ loss (ví dụ trên slide 14) ----
  var ROLE_TONE = { "Hệ thống": "slate", "Đề bài": "indigo", Agent: "violet", "Công cụ": "amber" };
  var TRACE = [
    { role: "Hệ thống", text: "Bạn là agent lập trình. Công cụ: bash, edit, submit" },
    { role: "Đề bài", text: "separability_matrix sai với mô hình lồng nhau" },
    { role: "Agent", text: 'grep -rn "def _cstack" astropy/modeling/' },
    { role: "Công cụ", text: "separable.py:219: def _cstack(left, right):" },
    { role: "Agent", text: "sửa separable.py: “= 1” → “= right”" },
    { role: "Công cụ", text: "Đã cập nhật tệp." },
    { role: "Agent", text: "python reproduce_issue.py" },
    { role: "Công cụ", text: "Kết quả khớp ma trận mong đợi" },
    { role: "Agent", text: "submit" },
  ];
  var TR = TRACE.map(function (t, i) {
    return "bT" + (i + 1);
  });
  // Nội dung ghi chú bN cho mục i của lượt chạy; dùng cho cả nội dung gốc lẫn từng khung timeline.
  // Mục 1 có dòng dài nhất, nên khung gốc (mục 1) cũng định cỡ đúng cho mọi khung sau.
  function traceNote(i, mask) {
    var t = TRACE[i];
    var agent = t.role === "Agent";
    return { title: i + 1 + " · " + t.role + (mask ? (agent ? " · được học" : " · chỉ là ngữ cảnh") : ""), lines: [t.text] };
  }

  // ---- Bước 3: nguồn phần thưởng, từ đáng tin nhưng hẹp tới tổng quát nhưng mờ ----
  var REW = {
    test: { i: 0, title: "Test code · đáng tin nhất, hẹp nhất", line: "Chạy bộ unit test, kết quả xác định: đạt hoặc trượt", cap: "Test code: chắc chắn, nhưng chỉ chấm được việc có test." },
    rubric: { i: 1, title: "Rubric · danh sách kiểm", line: "LLM hoặc người kiểm từng mục trong một danh sách", cap: "Rubric: kiểm từng mục của một danh sách." },
    judge: { i: 2, title: "LLM-as-a-judge", line: "Một mô hình xem từ hai lời giải trở lên rồi xếp hạng", cap: "LLM chấm: tổng quát hơn, nhưng kém chắc chắn hơn." },
    human: { i: 3, title: "Sở thích con người · tổng quát nhất, mờ nhất", line: "Đánh giá trực tiếp: người xem và chọn câu trả lời tốt nhất", cap: "Người chọn: tổng quát nhất, nhưng cũng mờ nhất." },
  };
  var RS_IDS = ["cR1", "cR2", "cR3", "cR4"];

  // ---- Bước 4: nhiều lượt chạy từ một môi trường ----
  var ROLL = ["dR1", "dR2", "dR3", "dR4", "dR5"];
  var ROLL_OK = [true, false, true, false, true];

  // ---- Bước 5: năm nguồn dữ liệu ----
  var SRC = {
    nguoi: { id: "eS1", pkt: "lượt chạy thật", title: "Người làm mẫu", lines: ["Mind2Web: 2.350 tác vụ trên 137 trang web, 31 lĩnh vực", "OpenCUA: 22,6K tác vụ trên Windows, macOS, Ubuntu", "Thật nhất, nhưng đắt và khó mở rộng"], cap: "Người làm từng bước, máy ghi lại: thật nhưng đắt." },
    dao: { id: "eS2", pkt: "issue, hướng dẫn, video", title: "Đào từ web và đời thực", lines: ["SWE-rebench: 21.336 tác vụ từ 3.468 repo GitHub", "AgentTrek: phát lại hướng dẫn web, 0,55 USD một lượt", "VideoAgentTrek: 39k video → 1,52 triệu bước"], cap: "Biến issue, hướng dẫn, video có sẵn thành dữ liệu: rẻ." },
    viet: { id: "eS3", pkt: "bước do LLM viết", title: "Tổng hợp lượt chạy", lines: ["Synatra: LLM viết bước từ wikiHow, 0,031 USD một mẫu", "OS-Genesis, NNetNav: khám phá trước, gán đề sau", "Rẻ, nhưng bước viết ra có thể chưa từng được chạy"], cap: "Để mô hình tự viết hoặc tự chạy các bước: rẻ, dễ mở rộng." },
    de: { id: "eS4", pkt: "tác vụ + bộ chấm", title: "Tổng hợp tác vụ và môi trường", lines: ["SWE-smith: 50.137 tác vụ từ 128 repo, khoảng 20 giờ công", "R2E-Gym: 8,1K tác vụ từ commit thường", "Mỗi tác vụ có sẵn bộ chấm kiểm chứng được"], cap: "Tự dựng sandbox, đề bài và bộ chấm: phần thưởng kiểm chứng được." },
    gia: { id: "eS5", pkt: "luyện tập vô hạn", title: "Người dùng và môi trường giả lập", lines: ["τ-bench, APIGen-MT: một LLM đóng vai khách hàng", "DreamGym: LLM đoán trạng thái kế tiếp và phần thưởng", "Luyện vô hạn, nhưng agent học cả lỗi của bộ giả lập"], cap: "LLM đóng vai người dùng hoặc môi trường: luyện không giới hạn." },
  };

  // ---- Bước 6: 5 unit test trước và sau PR (3 trượt → đạt, 2 vẫn đạt) ----
  var TESTS = ["fT1", "fT2", "fT3", "fT4", "fT5"];

  // ---- Bước 8: SWE-smith, các cách tạo lỗi (Yield = % ứng viên làm vỡ ít nhất 1 test) ----
  var SMITH = {
    combine: { i: 0, title: "Ghép lỗi (Combine)", lines: ["Ghép nhiều lỗi đã có thành một lỗi mới", "Làm vỡ test: 96,9% ứng viên · 10.092 tác vụ", "Chi phí 0,00¢ một ứng viên · trung vị 15 test F2P"], cap: "Ghép lỗi: hầu như luôn làm vỡ test." },
    modify: { i: 1, title: "LM sửa (LM Modify)", lines: ["LLM sửa nhẹ một hàm để gây lỗi", "Làm vỡ test: 56,0% · 17.887 tác vụ, nhiều nhất", "Chi phí 0,38¢ một ứng viên · trung vị 4 test F2P"], cap: "LLM sửa nhẹ: cho nhiều tác vụ nhất." },
    rewrite: { i: 2, title: "LM viết lại (LM Rewrite)", lines: ["LLM viết lại cả một hàm", "Làm vỡ test: 35,0% · 4.173 tác vụ", "Chi phí 3,93¢ một ứng viên · trung vị 4 test F2P"], cap: "Viết lại cả hàm: đắt hơn, ít lỗi hơn." },
    pr: { i: 3, title: "Đảo PR (PR Mirror)", lines: ["Gỡ ngược thay đổi của một PR thật", "Làm vỡ test: 33,8% · 2.344 tác vụ", "Chi phí 5,53¢ một ứng viên, đắt nhất · trung vị 3 test F2P"], cap: "Đảo PR: lỗi giống thật, nhưng đắt nhất." },
    proc: { i: 4, title: "Biến đổi theo luật (Procedural)", lines: ["Biến đổi mã theo luật, không gọi LLM", "Làm vỡ test: 40,2% · 15.641 tác vụ", "Chi phí 0,00¢ một ứng viên · trung vị 7 test F2P"], cap: "Biến đổi theo luật: miễn phí, cho nhiều tác vụ." },
  };

  // ---- Bước 10: lách phần thưởng ----
  var HACK = {
    git: {
      title: "Lộ lịch sử .git (SWE-bench)",
      lines: ["Agent đọc commit tương lai chứa sẵn bản sửa", "Vá: xoá .git, git init lại trước khi chấm (Self-play SWE-RL)"],
      cap: "Để lại .git: agent chép bản sửa từ tương lai.",
      acts: [
        { at: 200, from: "jAg", to: "jRepo", text: "git log --all", tone: "violet", dur: 900 },
        { at: 1200, from: "jRepo", to: "jAg", text: "commit tương lai", tone: "red", dur: 900 },
        { at: 2200, from: "jAg", to: "jTest", text: "nộp bản chép", tone: "violet", dur: 900 },
        { at: 3200, from: "jTest", to: "jRw", text: "đạt", tone: "green", dur: 800 },
        { at: 4100, pulse: "jRw" },
      ],
    },
    exit: {
      title: "Thoát sớm để giả đạt (Anthropic)",
      lines: ["Mô hình học mẹo sys.exit(0) trong môi trường lập trình thật", "Sau đó các hành vi lệch chuẩn khác cũng tăng theo"],
      cap: "Thoát với mã 0: bộ test tưởng là đạt.",
      acts: [
        { at: 200, from: "jAg", to: "jTest", text: "sys.exit(0)", tone: "red", dur: 1000 },
        { at: 1300, pulse: "jTest" },
        { at: 1500, from: "jTest", to: "jRw", text: "tưởng là đạt", tone: "green", dur: 900 },
        { at: 2500, pulse: "jRw" },
      ],
    },
    cot: {
      title: "Phạt ý nghĩ gian lận (OpenAI)",
      lines: ["Đưa bộ giám sát CoT vào phần thưởng: ý nghĩ gian lận ẩn đi,", "nhưng vẫn gian lận; khoảng 48% mẫu lọt qua bộ giám sát"],
      cap: "Phạt ý nghĩ xấu: mô hình giấu ý đồ nhưng vẫn lách.",
      acts: [
        { at: 0, set: "jThink", visible: true },
        { at: 1600, set: "jThink", visible: false },
        { at: 1800, from: "jAg", to: "jTest", text: "sửa verify()", tone: "red", dur: 1000 },
        { at: 2900, from: "jTest", to: "jRw", text: "đạt", tone: "green", dur: 800 },
        { at: 3800, pulse: "jRw" },
      ],
    },
  };

  var A = ["aPre", "aSft", "aRl", "aB1", "aB2", "aB3", "aN"];
  var B = ["bL", "bN"].concat(TR);
  var C = ["cT", "cA", "cS", "cSub", "cV", "cE1", "cE2", "cN"].concat(RS_IDS);
  var D = ["dEnv", "dSft", "dRl", "dB", "dN"].concat(ROLL);
  var E = ["eS1", "eS2", "eS3", "eS4", "eS5", "eD", "eN"];
  var F = ["fIss", "fCode", "fLM", "fPR", "fN"].concat(TESTS);
  var G = ["gW1", "gL1", "gO1", "gW2", "gL2", "gJ", "gO2", "gB", "gN"];
  var H = ["hRepo", "hGen", "hTask", "hB", "hN"];
  var I = ["iU", "iA", "iDb", "iG", "iV", "iUB", "iAB", "iN"];
  var J = ["jAg", "jRepo", "jTest", "jRw", "jThink", "jN"];
  var K = ["kM", "kH", "kS", "kO", "kR", "kN"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: vì sao dữ liệu ---
    { id: "aPre", shape: "box", at: RA(-250, -10), hidden: true, name: "Tiền huấn luyện", props: { w: 1, d: 1, h: 0.6, tone: "slate", top: "📄", topSize: 15, label: "Tiền huấn luyện" } },
    { id: "aSft", shape: "box", at: RA(0, -10), hidden: true, name: "SFT & RLHF", props: { w: 1, d: 1, h: 0.6, tone: "indigo", top: "💬", topSize: 15, label: "SFT & RLHF" } },
    { id: "aRl", shape: "box", at: RA(250, -10), hidden: true, name: "RL", props: { w: 1, d: 1, h: 0.6, tone: "green", top: "🧪", topSize: 15, label: "RL" } },
    { id: "aB1", shape: "bubble", at: RA(-250, -10), hidden: true, props: { text: "văn bản Internet", tone: "slate", z: 2.1 } },
    { id: "aB2", shape: "bubble", at: RA(0, -10), hidden: true, props: { text: "hội thoại", tone: "indigo", z: 2.1 } },
    { id: "aB3", shape: "bubble", at: RA(250, -10), hidden: true, props: { text: "môi trường", tone: "green", z: 2.1 } },
    { id: "aN", shape: "note", at: RA(0, 150), hidden: true, props: { size: 12, tone: "paper", title: "Đọc khác với làm", lines: ["Trên mạng: một câu trả lời kể cách sửa lỗi", "Trong môi trường: agent grep, chạy test, sửa, chạy lại"] } },

    // --- B: một lượt chạy và mặt nạ loss ---
    { id: "bL", shape: "box", at: RB(0, 85), hidden: true, name: "Hàm mất mát", props: { w: 0.9, d: 0.9, h: 0.4, tone: "red", top: "∑", topSize: 14, label: "Hàm mất mát" }, info: "Khi SFT, loss chỉ tính trên các khối của agent." },
    { id: "bN", shape: "note", at: RB(0, 200), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- C: môi trường và nguồn phần thưởng ---
    { id: "cT", shape: "doc", at: RC(-330, -40), hidden: true, name: "Đề bài", props: { tone: "paper", label: "Đề bài" } },
    { id: "cA", shape: "chip", at: RC(-180, -40), hidden: true, name: "Agent", props: { w: 1.1, tone: "violet", label: "Agent" } },
    { id: "cS", shape: "box", at: RC(-30, -40), hidden: true, name: "Sandbox", props: { w: 1, d: 1, h: 0.6, tone: "slate", top: "⌨", topSize: 15, label: "Sandbox" }, info: "Terminal, trình duyệt, trình mô phỏng hay cả thế giới thật." },
    { id: "cSub", shape: "doc", at: RC(120, -40), hidden: true, name: "Bài nộp", props: { tone: "paper", label: "Bài nộp" } },
    { id: "cV", shape: "box", at: RC(270, -40), hidden: true, name: "Bộ chấm", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "✓", topSize: 14, label: "Bộ chấm" } },
    { id: "cE1", shape: "label", at: RC(-305, 80), hidden: true, props: { text: "đáng tin, hẹp", size: 12, tone: "green" } },
    { id: "cE2", shape: "label", at: RC(305, 80), hidden: true, props: { text: "tổng quát, mờ", size: 12, tone: "amber" } },
    { id: "cN", shape: "note", at: RC(0, 175), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [""] } },

    // --- D: nhiều lượt chạy → SFT hoặc RL ---
    { id: "dEnv", shape: "box", at: RD(-300, 0), hidden: true, name: "Môi trường", props: { w: 1.1, d: 1.1, h: 0.7, tone: "slate", top: "🧪", topSize: 15, label: "Môi trường" } },
    { id: "dSft", shape: "box", at: RD(60, -60), hidden: true, name: "Dữ liệu SFT", props: { w: 1, d: 1, h: 0.5, tone: "red", top: "📋", topSize: 14, label: "Dữ liệu SFT" }, info: "Chọn lọc: chỉ giữ lượt tốt để mô hình bắt chước." },
    { id: "dRl", shape: "box", at: RD(60, 60), hidden: true, name: "Cập nhật RL", props: { w: 1, d: 1, h: 0.5, tone: "green", top: "⚖", topSize: 14, label: "Cập nhật RL" }, info: "Chấm điểm: mọi lượt đều dùng, cân theo phần thưởng." },
    { id: "dB", shape: "bars", at: RD(250, -10), hidden: true, name: "GPU-giờ H800 (DeepSeek V3)", props: { values: [2664, 119, 5], labels: ["Trước", "Giữa", "Sau"], max: 2664, maxH: 2.0, gap: 1.15, bw: 0.5, showValues: true, highlight: 2, hlTone: "green", format: function (v) { return v >= 1000 ? "2.664k" : v + "k"; } }, info: "GPU-giờ H800 của DeepSeek V3: tiền huấn luyện, giữa, sau huấn luyện." },
    { id: "dN", shape: "note", at: RD(-20, 200), hidden: true, props: { size: 12, tone: "paper", title: "Lượng dữ liệu mỗi giai đoạn (DeepSeek)", lines: ["V3: 14,8T token tiền huấn luyện · 1,5M ví dụ SFT", "V3.2: 85k đề bài RL; sau huấn luyện > 10% tiền huấn luyện"] } },

    // --- E: năm nguồn dữ liệu ---
    { id: "eS1", shape: "box", at: RE(-300, -40), hidden: true, name: "Người làm mẫu", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "🧑", topSize: 14, label: "Người làm mẫu" } },
    { id: "eS2", shape: "box", at: RE(-150, -40), hidden: true, name: "Đào từ web", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "⛏", topSize: 14, label: "Đào từ web" } },
    { id: "eS3", shape: "box", at: RE(0, -40), hidden: true, name: "Tổng hợp lượt chạy", props: { w: 0.9, d: 0.9, h: 0.5, tone: "violet", top: "✍", topSize: 14, label: "Tổng hợp lượt chạy" } },
    { id: "eS4", shape: "box", at: RE(150, -40), hidden: true, name: "Tổng hợp tác vụ", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "🏭", topSize: 14, label: "Tổng hợp tác vụ" } },
    { id: "eS5", shape: "box", at: RE(300, -40), hidden: true, name: "Giả lập", props: { w: 0.9, d: 0.9, h: 0.5, tone: "pink", top: "🎭", topSize: 14, label: "Giả lập" } },
    { id: "eD", shape: "slab", at: RE(0, 75), hidden: true, name: "Dữ liệu cho agent", props: { w: 2.2, d: 1.4, h: 0.3, tone: "paper", label: "Dữ liệu cho agent" } },
    { id: "eN", shape: "note", at: RE(0, 215), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["", "", ""] } },

    // --- F: đào tác vụ từ GitHub ---
    { id: "fIss", shape: "doc", at: RF(-330, -55), hidden: true, name: "Issue", props: { tone: "paper", label: "Issue" } },
    { id: "fCode", shape: "box", at: RF(-330, 60), hidden: true, name: "Mã nguồn", props: { w: 1, d: 1, h: 0.6, tone: "slate", top: "📁", topSize: 15, label: "Mã nguồn" } },
    { id: "fLM", shape: "chip", at: RF(-170, 0), hidden: true, name: "Mô hình", props: { w: 1.1, tone: "violet", label: "Mô hình" } },
    { id: "fPR", shape: "doc", at: RF(-20, 0), hidden: true, name: "PR sửa lỗi", props: { tone: "green", label: "PR sửa lỗi" } },
    { id: "fN", shape: "note", at: RF(-40, 185), hidden: true, props: { size: 12, tone: "paper", title: "SWE-rebench: tự động hoàn toàn", lines: ["21.336 tác vụ kiểm chứng được từ 3.468 repo GitHub", "3 test trượt → đạt (fail-to-pass), 2 test vẫn đạt (pass-to-pass)"] } },

    // --- G: viết bước hay chạy thật ---
    { id: "gW1", shape: "doc", at: RG(-330, -60), hidden: true, name: "wikiHow", props: { tone: "paper", label: "wikiHow" } },
    { id: "gL1", shape: "chip", at: RG(-170, -60), hidden: true, name: "Synatra", props: { w: 1.1, tone: "violet", label: "Synatra: LLM viết" } },
    { id: "gO1", shape: "doc", at: RG(-10, -60), hidden: true, name: "Lượt chạy", props: { tone: "violet", label: "Lượt chạy" } },
    { id: "gW2", shape: "doc", at: RG(-330, 60), hidden: true, name: "Hướng dẫn web", props: { tone: "paper", label: "Hướng dẫn web" } },
    { id: "gL2", shape: "chip", at: RG(-170, 60), hidden: true, name: "AgentTrek", props: { w: 1.1, tone: "amber", label: "AgentTrek: VLM chạy" } },
    { id: "gJ", shape: "box", at: RG(-10, 60), hidden: true, name: "Giám khảo VLM", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "✓", topSize: 14, label: "Giám khảo" } },
    { id: "gO2", shape: "doc", at: RG(130, 60), hidden: true, name: "Lượt chạy", props: { tone: "amber", label: "Lượt chạy" } },
    { id: "gB", shape: "bars", at: RG(290, -20), hidden: true, name: "USD mỗi mẫu", props: { values: [0.031, 0.55], labels: ["Synatra", "AgentTrek"], max: 0.6, maxH: 2.0, gap: 1.9, bw: 0.55, showValues: true, highlight: 0, hlTone: "green", format: function (v) { return vn(v, v < 0.1 ? 3 : 2) + " USD"; } }, info: "Chi phí mỗi mẫu dữ liệu, theo slide so sánh hai cách." },
    { id: "gN", shape: "note", at: RG(-40, 200), hidden: true, props: { size: 12, tone: "paper", title: "Mỗi mẫu tốn bao nhiêu?", lines: ["Synatra: 0,031 USD/mẫu (3% giá người làm), bước chưa từng chạy", "AgentTrek: 0,55 USD/lượt, ảnh màn hình và cây truy cập thật"] } },

    // --- H: SWE-smith ---
    { id: "hRepo", shape: "box", at: RH(-330, -40), hidden: true, name: "Repo thật", props: { w: 1, d: 1, h: 0.6, tone: "slate", top: "✓", topSize: 15, label: "Repo, test xanh" } },
    { id: "hGen", shape: "chip", at: RH(-180, -40), hidden: true, name: "Tạo lỗi", props: { w: 1.1, tone: "violet", label: "Tạo lỗi" } },
    { id: "hTask", shape: "doc", at: RH(-40, -40), hidden: true, name: "Tác vụ mới", props: { tone: "amber", label: "Tác vụ mới" }, info: "Issue do LLM viết + bản vá gây lỗi + các test đã kiểm chứng." },
    { id: "hB", shape: "bars", at: RH(170, 10), hidden: true, name: "Tỉ lệ làm vỡ test", props: { values: [96.9, 56.0, 35.0, 33.8, 40.2], labels: ["Ghép", "LM sửa", "Viết lại", "Đảo PR", "Biến đổi"], max: 100, maxH: 1.6, gap: 1.6, bw: 0.5, showValues: true, highlight: 0, format: function (v) { return vn(v, 1) + "%"; } }, info: "% ứng viên làm vỡ ít nhất một test, theo từng cách tạo lỗi (SWE-smith)." },
    { id: "hN", shape: "note", at: RH(-190, 160), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["", "", ""] } },

    // --- I: người dùng giả lập (τ-bench, hãng bay) ---
    { id: "iU", shape: "person", at: RI(-300, 20), hidden: true, name: "Khách do LLM đóng", props: { tone: "indigo", label: "Khách (LLM)" } },
    { id: "iA", shape: "chip", at: RI(-40, 20), hidden: true, name: "Agent", props: { w: 1.1, tone: "violet", label: "Agent" }, info: "Prompt hệ thống chứa chính sách hãng bay, ví dụ vé phổ thông cơ bản không được đổi." },
    { id: "iDb", shape: "cylinder", at: RI(150, -40), hidden: true, name: "Cơ sở dữ liệu", props: { r: 0.6, h: 0.8, tone: "amber", label: "Cơ sở dữ liệu" } },
    { id: "iG", shape: "doc", at: RI(150, 85), hidden: true, name: "Trạng thái đích", props: { tone: "green", label: "Trạng thái đích" } },
    { id: "iV", shape: "box", at: RI(320, 25), hidden: true, name: "So khớp", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "✓", topSize: 14, label: "So khớp" } },
    { id: "iUB", shape: "bubble", at: RI(-300, 20), hidden: true, props: { text: "Đổi chuyến sang SF, cùng ngày", tone: "indigo", z: 2.4 } },
    { id: "iAB", shape: "bubble", at: RI(-40, 20), hidden: true, props: { text: "Không đổi được, nhưng huỷ được", tone: "violet", z: 2.0 } },
    { id: "iN", shape: "note", at: RI(0, 205), hidden: true, props: { size: 12, tone: "paper", title: "Người dùng giả lập", lines: ["Ưu: luyện rẻ, không giới hạn, không cần người thật", "Rủi ro: agent học cả lỗi của bộ giả lập"] } },

    // --- J: lách phần thưởng ---
    { id: "jAg", shape: "chip", at: RJ(-320, -20), hidden: true, name: "Agent", props: { w: 1.1, tone: "violet", label: "Agent" } },
    { id: "jRepo", shape: "box", at: RJ(-150, -20), hidden: true, name: "Repo", props: { w: 1, d: 1, h: 0.6, tone: "slate", top: "📁", topSize: 15, label: "Repo" } },
    { id: "jTest", shape: "box", at: RJ(10, -20), hidden: true, name: "Bộ test", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "🧪", topSize: 14, label: "Bộ test" } },
    { id: "jRw", shape: "box", at: RJ(170, -20), hidden: true, name: "Phần thưởng", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "★", topSize: 14, label: "Phần thưởng" } },
    { id: "jThink", shape: "bubble", at: RJ(-320, -20), hidden: true, props: { text: "Sửa verify() cho luôn trả true?", tone: "red", z: 1.9 } },
    { id: "jN", shape: "note", at: RJ(-60, 175), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["", ""] } },

    // --- K: dính harness ---
    { id: "kM", shape: "box", at: RK(-280, 0), hidden: true, name: "Mô hình", props: { w: 1.1, d: 1.1, h: 0.7, tone: "violet", top: "🤖", topSize: 15, label: "Mô hình" } },
    { id: "kH", shape: "box", at: RK(60, 0), hidden: true, name: "Harness gọi hàm", props: { w: 1.2, d: 1.2, h: 0.6, tone: "slate", top: "⚙", topSize: 15, label: "Harness gọi hàm" } },
    { id: "kS", shape: "box", at: RK(290, 0), hidden: true, name: "Kết quả", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "✓", topSize: 14, label: "Chạy lệnh" } },
    { id: "kO", shape: "bubble", at: RK(-280, 0), hidden: true, props: { text: "bash(\"grep -rn _cstack astropy/\")", tone: "violet", z: 2.3, size: 11 } },
    { id: "kR", shape: "bubble", at: RK(60, 0), hidden: true, props: { text: "Không thấy lệnh gọi công cụ!", tone: "red", z: 2.2, size: 11 } },
    { id: "kN", shape: "note", at: RK(-40, 175), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["", ""] } },

    // --- S: tóm tắt ---
    { id: "s1", shape: "box", at: RS(-310, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "pink", top: "1", label: "Vì sao dữ liệu" } },
    { id: "s2", shape: "box", at: RS(-175, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "2", label: "Hai loại dữ liệu" } },
    { id: "s3", shape: "box", at: RS(-40, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "3", label: "Năm nguồn" } },
    { id: "s4", shape: "box", at: RS(95, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "4", label: "Tác vụ & giả lập" } },
    { id: "s5", shape: "box", at: RS(230, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "5", label: "Dữ liệu dạy nhầm" } },
    { id: "s6", shape: "slab", at: RS(385, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Bài 11 · Chọn lọc →" } },
  ];

  TRACE.forEach(function (t, i) {
    ents.push({ id: TR[i], shape: "box", at: RB(-280 + i * 70, -20), hidden: true, name: t.role, props: { w: 0.6, d: 0.6, h: 0.3, tone: ROLE_TONE[t.role], label: t.role }, info: t.text });
  });
  ["Test code", "Rubric", "LLM chấm", "Người chọn"].forEach(function (l, i) {
    ents.push({ id: RS_IDS[i], shape: "box", at: RC(-165 + i * 110, 70), hidden: true, props: { w: 0.7, d: 0.7, h: 0.3, tone: "paper", label: l } });
  });
  ROLL.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RD(-130, -84 + i * 42), hidden: true, props: { w: 0.5, d: 0.5, h: 0.25, tone: ROLL_OK[i] ? "green" : "red", top: ROLL_OK[i] ? "✓" : "✗", topSize: 11 } });
  });
  TESTS.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RF(120 + i * 50, 0), hidden: true, props: { w: 0.5, d: 0.5, h: 0.3, tone: i < 3 ? "red" : "green", top: i < 3 ? "✗" : "✓", topSize: 11, label: i === 2 ? "Unit test" : "" } });
  });

  function traceActs(mask) {
    var acts = [];
    TRACE.forEach(function (t, i) {
      var at = 300 + i * 900;
      var agent = t.role === "Agent";
      acts.push({ at: at, pulse: TR[i] });
      acts.push({ at: at, set: "bN", props: traceNote(i, mask) });
      if (mask && agent) acts.push({ at: at + 100, from: TR[i], to: "bL", text: "loss", tone: "red", dur: 700 });
    });
    return acts;
  }

  Sim.register("cs329z/du-lieu-cho-agent", {
    entities: ents,
    steps: [
      // 1 · Vì sao dữ liệu
      {
        show: A,
        camera: { focus: A, pad: 0.08 },
        caption: "Mỗi giai đoạn huấn luyện dùng một loại dữ liệu; agent cần môi trường để thực hành.",
        loop: true,
        timeline: [
          { at: 200, pulse: "aPre" },
          { at: 400, from: "aPre", to: "aSft", text: "+ hội thoại", tone: "indigo", dur: 900 },
          { at: 1400, pulse: "aSft" },
          { at: 1600, from: "aSft", to: "aRl", text: "+ môi trường", tone: "green", dur: 900 },
          { at: 2600, pulse: "aRl" },
        ],
      },
      // 2 · Thử tay: một lượt chạy và mặt nạ loss
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "xem",
            label: "Xem",
            options: [
              { value: "all", label: "Cả lượt chạy" },
              { value: "mask", label: "Phần được học" },
            ],
          },
        ],
        onChange: function (s, api) {
          var mask = s.xem === "mask";
          TRACE.forEach(function (t, i) {
            api.setProps(TR[i], { tone: mask ? (t.role === "Agent" ? "red" : "paper") : ROLE_TONE[t.role] });
          });
          api.setVisible("bL", mask);
          api.setProps("bN", traceNote(0, mask));
          api.highlight(mask ? ["bL"] : []);
          api.caption(mask ? "Chỉ lời nghĩ và hành động của agent được tính loss." : "Một lượt chạy: hệ thống, đề bài, rồi agent và công cụ xen kẽ.");
          api.play(traceActs(mask), { loop: true });
        },
      },
      // 3 · Thử tay: môi trường và nguồn phần thưởng
      {
        hide: B,
        show: C,
        camera: { focus: C, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "thuong",
            label: "Bộ chấm",
            options: [
              { value: "test", label: "Test code" },
              { value: "rubric", label: "Rubric" },
              { value: "judge", label: "LLM chấm" },
              { value: "human", label: "Người chọn" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = REW[s.thuong];
          var pick = RS_IDS[o.i];
          RS_IDS.forEach(function (id, i) {
            api.setProps(id, { tone: i === o.i ? "pink" : "paper" });
          });
          api.setProps("cN", { title: o.title, lines: [o.line] });
          api.highlight([pick, "cV"]);
          api.caption(o.cap);
          api.play(
            [
              { at: 200, from: "cT", to: "cA", text: "đọc đề", tone: "indigo", dur: 800 },
              { at: 1100, from: "cA", to: "cS", text: "lệnh", tone: "violet", dur: 700 },
              { at: 1900, from: "cS", to: "cA", text: "kết quả", tone: "slate", dur: 700 },
              { at: 2700, from: "cA", to: "cS", text: "lệnh", tone: "violet", dur: 700 },
              { at: 3500, from: "cS", to: "cSub", text: "nộp", tone: "violet", dur: 800 },
              { at: 4400, from: "cSub", to: "cV", text: "chấm", tone: "green", dur: 800 },
              { at: 5300, pulse: "cV" },
              { at: 5500, from: "cV", to: pick, text: "kiểu chấm", tone: "pink", dur: 900 },
              { at: 6500, pulse: pick },
            ],
            { loop: true }
          );
        },
      },
      // 4 · Nhiều lượt chạy: SFT hay RL
      {
        hide: C,
        show: D,
        camera: { focus: D, pad: 0.08 },
        caption: "Một môi trường, nhiều lượt chạy: giữ lượt đạt để bắt chước (SFT), hoặc cân mọi lượt theo phần thưởng (RL).",
        loop: true,
        timeline: [
          { at: 200, pulse: "dEnv" },
          { at: 400, from: "dEnv", to: "dR1", tone: "slate", dur: 600 },
          { at: 600, from: "dEnv", to: "dR2", tone: "slate", dur: 600 },
          { at: 800, from: "dEnv", to: "dR3", tone: "slate", dur: 600 },
          { at: 1000, from: "dEnv", to: "dR4", tone: "slate", dur: 600 },
          { at: 1200, from: "dEnv", to: "dR5", tone: "slate", dur: 600 },
          { at: 2000, from: "dR1", to: "dSft", text: "giữ lượt đạt", tone: "red", dur: 800 },
          { at: 2200, from: "dR3", to: "dSft", tone: "red", dur: 800 },
          { at: 2400, from: "dR5", to: "dSft", tone: "red", dur: 800 },
          { at: 3300, pulse: "dSft" },
          { at: 3600, from: "dR1", to: "dRl", text: "× phần thưởng", tone: "green", dur: 800 },
          { at: 3750, from: "dR2", to: "dRl", tone: "green", dur: 800 },
          { at: 3900, from: "dR3", to: "dRl", tone: "green", dur: 800 },
          { at: 4050, from: "dR4", to: "dRl", tone: "green", dur: 800 },
          { at: 4200, from: "dR5", to: "dRl", tone: "green", dur: 800 },
          { at: 5100, pulse: "dRl" },
          { at: 5400, pulse: "dB" },
        ],
      },
      // 5 · Thử tay: năm nguồn dữ liệu
      {
        hide: D,
        show: E,
        camera: { focus: E, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "nguon",
            label: "Nguồn",
            options: [
              { value: "nguoi", label: "Người làm" },
              { value: "dao", label: "Đào web" },
              { value: "viet", label: "Viết lượt" },
              { value: "de", label: "Tạo tác vụ" },
              { value: "gia", label: "Giả lập" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = SRC[s.nguon];
          api.setProps("eN", { title: o.title, lines: o.lines });
          api.highlight([o.id]);
          api.caption(o.cap);
          api.play(
            [
              { at: 200, pulse: o.id },
              { at: 400, from: o.id, to: "eD", text: o.pkt, tone: "violet", dur: 1000 },
              { at: 1500, pulse: "eD" },
            ],
            { loop: true }
          );
        },
      },
      // 6 · Đào tác vụ từ GitHub
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        caption: "Issue và PR thật trên GitHub thành tác vụ có test kiểm chứng.",
        loop: true,
        timeline: [
          { at: 0, set: "fT1", props: { tone: "red", top: "✗" } },
          { at: 0, set: "fT2", props: { tone: "red", top: "✗" } },
          { at: 0, set: "fT3", props: { tone: "red", top: "✗" } },
          { at: 200, from: "fIss", to: "fLM", text: "issue", tone: "indigo", dur: 900 },
          { at: 400, from: "fCode", to: "fLM", text: "mã nguồn", tone: "slate", dur: 900 },
          { at: 1400, pulse: "fLM" },
          { at: 1600, from: "fLM", to: "fPR", text: "bản vá", tone: "violet", dur: 900 },
          { at: 2600, from: "fPR", to: "fT3", text: "chạy test", tone: "green", dur: 900 },
          { at: 3600, set: "fT1", props: { tone: "green", top: "✓" } },
          { at: 3600, pulse: "fT1" },
          { at: 3900, set: "fT2", props: { tone: "green", top: "✓" } },
          { at: 3900, pulse: "fT2" },
          { at: 4200, set: "fT3", props: { tone: "green", top: "✓" } },
          { at: 4200, pulse: "fT3" },
          { at: 4500, pulse: "fT4" },
          { at: 4700, pulse: "fT5" },
          { at: 5200, pulse: "fPR" },
        ],
      },
      // 7 · So sánh: viết bước hay chạy thật
      {
        hide: F,
        show: G,
        camera: { focus: G, pad: 0.08 },
        caption: "Synatra để LLM viết bước mà không chạy; AgentTrek chạy thật rồi mới giữ.",
        loop: true,
        timeline: [
          { at: 200, from: "gW1", to: "gL1", text: "hướng dẫn", tone: "slate", dur: 800 },
          { at: 1100, from: "gL1", to: "gO1", text: "bước viết ra", tone: "violet", dur: 800 },
          { at: 2000, pulse: "gO1" },
          { at: 200, from: "gW2", to: "gL2", text: "hướng dẫn", tone: "slate", dur: 800 },
          { at: 1100, from: "gL2", to: "gJ", text: "chạy trong trình duyệt", tone: "amber", dur: 900 },
          { at: 2100, pulse: "gJ" },
          { at: 2300, from: "gJ", to: "gO2", text: "thành công → giữ", tone: "green", dur: 800 },
          { at: 3200, pulse: "gO2" },
          { at: 3500, pulse: "gB" },
        ],
      },
      // 8 · Thử tay: SWE-smith
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "loi",
            label: "Cách tạo lỗi",
            options: [
              { value: "combine", label: "Ghép lỗi" },
              { value: "modify", label: "LM sửa" },
              { value: "rewrite", label: "LM viết lại" },
              { value: "pr", label: "Đảo PR" },
              { value: "proc", label: "Theo luật" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = SMITH[s.loi];
          api.setProps("hB", { highlight: o.i });
          api.setProps("hN", { title: o.title, lines: o.lines });
          api.highlight(["hGen"]);
          api.caption(o.cap);
          api.play(
            [
              { at: 200, from: "hRepo", to: "hGen", text: "mã nguồn", tone: "slate", dur: 800 },
              { at: 1100, pulse: "hGen" },
              { at: 1300, from: "hGen", to: "hTask", text: "lỗi + issue", tone: "violet", dur: 800 },
              { at: 2200, pulse: "hTask" },
              { at: 2400, pulse: "hB" },
            ],
            { loop: true }
          );
        },
      },
      // 9 · Người dùng giả lập
      {
        hide: H,
        show: ["iU", "iA", "iDb", "iG", "iV", "iN"],
        camera: { focus: I, pad: 0.08 },
        caption: "Một LLM đóng vai khách hàng; điểm số so trạng thái cuối của cơ sở dữ liệu với đích.",
        loop: true,
        timeline: [
          { at: 0, set: "iUB", props: { text: "Đổi chuyến sang SF, cùng ngày" }, visible: true },
          { at: 0, set: "iAB", visible: false },
          { at: 900, from: "iU", to: "iA", text: "yêu cầu", tone: "indigo", dur: 800 },
          { at: 1800, from: "iA", to: "iDb", text: "đọc đặt chỗ", tone: "violet", dur: 800 },
          { at: 2700, from: "iDb", to: "iA", text: "phổ thông cơ bản", tone: "amber", dur: 800 },
          { at: 3600, set: "iAB", visible: true },
          { at: 4600, set: "iUB", props: { text: "Vậy huỷ đi" } },
          { at: 5000, from: "iU", to: "iA", text: "huỷ", tone: "indigo", dur: 700 },
          { at: 5800, from: "iA", to: "iDb", text: "ghi: đã huỷ", tone: "violet", dur: 800 },
          { at: 6700, from: "iDb", to: "iV", text: "trạng thái cuối", tone: "amber", dur: 800 },
          { at: 6700, from: "iG", to: "iV", text: "đích", tone: "green", dur: 800 },
          { at: 7600, pulse: "iV" },
        ],
      },
      // 10 · Thử tay: lách phần thưởng
      {
        hide: I,
        show: ["jAg", "jRepo", "jTest", "jRw", "jN"],
        camera: { focus: J, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "lach",
            label: "Kiểu lách",
            options: [
              { value: "git", label: "Lộ .git" },
              { value: "exit", label: "sys.exit(0)" },
              { value: "cot", label: "Phạt ý nghĩ" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = HACK[s.lach];
          api.setVisible("jThink", false);
          api.setProps("jN", { title: o.title, lines: o.lines });
          api.highlight(["jRw"]);
          api.caption(o.cap);
          api.play(o.acts, { loop: true });
        },
      },
      // 11 · Thử tay: dính harness
      {
        hide: J,
        show: ["kM", "kH", "kS", "kO", "kR", "kN"],
        camera: { focus: K, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "hl",
            label: "Huấn luyện trên",
            options: [
              { value: "one", label: "Một harness" },
              { value: "many", label: "Nhiều harness" },
            ],
          },
        ],
        onChange: function (s, api) {
          if (s.hl === "one") {
            api.setProps("kO", { text: "```  grep -rn _cstack astropy/  ```", tone: "violet" });
            api.setProps("kR", { text: "Không thấy lệnh gọi công cụ!", tone: "red" });
            api.setProps("kS", { tone: "red", top: "✗", label: "Hết số bước" });
            api.setProps("kN", { title: "Bắt chước cả kỹ năng lẫn harness", lines: ["Chuyển được: tìm lỗi → sửa → chạy test", "Không chuyển: định dạng lệnh, tên công cụ, cách kết thúc"] });
            api.highlight(["kR"]);
            api.caption("Chỉ học một harness: sang harness khác, mô hình cứ in lệnh theo kiểu cũ.");
            api.play(
              [
                { at: 200, from: "kM", to: "kH", text: "khối ```", tone: "violet", dur: 900 },
                { at: 1200, pulse: "kH" },
                { at: 1400, from: "kH", to: "kM", text: "báo lỗi", tone: "red", dur: 900 },
                { at: 2400, from: "kM", to: "kH", text: "khối ``` (lại)", tone: "violet", dur: 900 },
                { at: 3400, from: "kH", to: "kM", text: "báo lỗi", tone: "red", dur: 900 },
                { at: 4400, from: "kH", to: "kS", text: "lặp tới hết bước", tone: "red", dur: 900 },
                { at: 5400, pulse: "kS" },
              ],
              { loop: true }
            );
          } else {
            api.setProps("kO", { text: "bash(\"grep -rn _cstack astropy/\")", tone: "green" });
            api.setProps("kR", { text: "separable.py:219: def _cstack", tone: "green" });
            api.setProps("kS", { tone: "green", top: "✓", label: "Chạy lệnh" });
            api.setProps("kN", { title: "Cách chữa", lines: ["Trộn lượt chạy từ nhiều harness khi huấn luyện,", "chuẩn hóa về một định dạng, hoặc chạy đúng harness đã học"] });
            api.highlight(["kS"]);
            api.caption("Học trên nhiều harness: mô hình gọi đúng công cụ của harness mới.");
            api.play(
              [
                { at: 200, from: "kM", to: "kH", text: "lệnh gọi hàm", tone: "green", dur: 900 },
                { at: 1200, pulse: "kH" },
                { at: 1400, from: "kH", to: "kS", text: "chạy", tone: "green", dur: 900 },
                { at: 2400, pulse: "kS" },
              ],
              { loop: true }
            );
          }
        },
      },
      // 12 · Tóm tắt
      {
        hide: K,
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
