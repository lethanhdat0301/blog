// Cảnh bài 15 · Coding agent (CS329Z, bài giảng 18 "Coding & Software Agents")
// Số liệu lấy từ slide; ví dụ tự đặt được ghi "Ví dụ minh họa" trên trang.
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
  function pct1(v) {
    return v.toFixed(1).replace(".", ",");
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

  // ---- Bước 1: một lượt chạy thật của ProgramBench (slide 9–11) ----
  var TRAJ = [
    { title: "Bước #1 · ls -la", lines: ["Agent: “Bắt đầu bằng xem qua thư mục làm việc”", "Thấy README.md, assets/ và file executable chỉ được chạy"] },
    { title: "Bước #2 · cat README.md", lines: ["Đọc README: một công cụ dòng lệnh làm việc với file ZIP", "Đọc tài liệu trước, rồi mới chạy thử chương trình"] },
    { title: "Bước #3 · ./executable --help", lines: ["Chạy thử chương trình để xem cách dùng", "Đầu ra liệt kê các tùy chọn: --inputFile, --workers…"] },
  ];
  var CMD = ["ls -la", "cat README.md", "./executable --help"];

  // ---- Bước 2: máy viết code trước LM (slide 13–25) ----
  var ERA_ID = ["b1", "b2", "b3", "b4", "b5", "b6"];
  var ERA = [
    { top: "1950s", label: "Biên dịch", title: "1950s · Trình biên dịch", lines: ["Đưa chương trình Fortran, máy tự viết hợp ngữ", "Thường được coi là máy biết viết code đầu tiên"] },
    { top: "1960s", label: "Tổng hợp", title: "1960s · Tổng hợp chương trình", lines: ["Nhánh của ngôn ngữ lập trình: sinh chương trình", "từ một bản đặc tả"] },
    { top: "'77", label: "Quy nạp", title: "Quy nạp: lập trình từ ví dụ", lines: ["Cho các cặp vào/ra, tìm chương trình khớp hết", "Dễ đưa ví dụ, nhưng có thể khớp quá sát ví dụ"] },
    { top: "1980s", label: "Suy diễn", title: "1980s · Suy diễn từ đặc tả hình thức", lines: ["Suy ra chương trình bằng chứng minh từng bước", "Đúng ngay khi dựng, nhưng đặc tả rất khó viết"] },
    { top: "2012", label: "Ngôn ngữ", title: "2010s · Ngôn ngữ tự nhiên làm đặc tả", lines: ["Hindle và cộng sự (2012): code cũng “tự nhiên”,", "lặp lại, dễ đoán như ngôn ngữ của người"] },
    { top: "2018+", label: "Neural", title: "2018–2020 · Mô hình neural cho code", lines: ["code2vec, NL2Bash, CodeBERT: biểu diễn và sinh code", "CodeBLEU: chấm bằng độ giống với đáp án mẫu"] },
  ];

  // ---- Bước 3: lập trình di truyền (slide 18) ----
  var EX_IN = [1, 2, 3],
    EX_OUT = [2, 5, 10];
  var EX_ID = ["c1", "c2", "c3"];
  var PROG = {
    cha1: { f: function (x) { return x * x + x; }, expr: "x·x + x", name: "Cha 1" },
    cha2: { f: function (x) { return x + 1; }, expr: "x + 1", name: "Cha 2" },
    con: { f: function (x) { return x * x + 1; }, expr: "x·x + 1", name: "Con" },
  };
  function progScore(p) {
    var ok = 0;
    EX_IN.forEach(function (x, i) {
      if (p.f(x) === EX_OUT[i]) ok++;
    });
    return ok;
  }

  // ---- Bước 4: BLEU so với chạy test (slide 29) ----
  var CAND = {
    a: { doc: "Ứng viên A · đệ quy", bleu: 23, run: "120", pass: true, title: "Ứng viên A: viết khác hẳn, nhưng đúng", lines: ["Đệ quy thay cho vòng lặp: BLEU so với đáp án chỉ 23", "factorial(5) → 120: qua test"], cap: "Khác đáp án mẫu (BLEU 23) nhưng chạy đúng." },
    b: { doc: "Ứng viên B · lệch một", bleu: 86, run: "24", pass: false, title: "Ứng viên B: gần như chép, nhưng sai", lines: ["Gần giống đáp án mẫu: BLEU 86", "Viết range(2, n) thay vì range(2, n + 1): ra 24, trượt test"], cap: "Giống đáp án mẫu (BLEU 86) nhưng trượt test." },
  };

  // ---- Bước 5: một lượt hay thử lại, InterCode-Bash (slide 40, cột "All") ----
  var TURN = {
    mot: { v: [34.0, 34.5, 24.6, 16.0], title: "Một lượt: viết một lệnh rồi chấm ngay", lines: ["Không được xem đầu ra, không được sửa", "Ví dụ gpt-4: 34,0% thành công"], cap: "Một lượt: chấm ngay sau hành động đầu tiên." },
    lai: { v: [48.5, 46.5, 38.7, 24.5], title: "Thử lại: tối đa 10 lượt, xem đầu ra rồi sửa", lines: ["Mọi mô hình trong bảng đều tăng", "Ví dụ gpt-4: từ 34,0% lên 48,5%"], cap: "Được chạy và sửa trong terminal, mọi mô hình đều tăng." },
  };

  // ---- Bước 6: một bài SWE-bench (slide 8) ----
  var TEST_ID = ["f1", "f2", "f3", "f4", "f5"];
  var TEST_NAME = ["join_struct_col", "vstack_struct_col", "dstack_struct_col", "matrix_transform", "euclidean_diff"];
  var TEST_PRE = [false, false, false, true, true];

  // ---- Bước 8: tháo lắp giao diện SWE-agent (slide 62, SWE-bench Lite) ----
  var ABL = {
    macdinh: { i: 0, mod: null, title: "Bản mặc định: 18,0% bài Lite", lines: ["Sửa file có lint, tìm kiếm gom gọn, xem 100 dòng,", "giữ 5 quan sát gần nhất"], cap: "SWE-agent mặc định giải 18,0% bài SWE-bench Lite." },
    khongedit: { i: 1, mod: "hEd", title: "Bỏ lệnh edit: còn 10,3%", lines: ["Agent phải sửa file bằng lệnh bash thô", "Mức giảm lớn nhất trong bảng (giảm 7,7)"], cap: "Không có lệnh edit, điểm tụt từ 18,0 xuống 10,3." },
    timlap: { i: 2, mod: "hSe", title: "Tìm lần lượt từng kết quả: còn 12,0%", lines: ["Thấp hơn cả khi không có lệnh tìm (15,7%)", "Agent bấm “next” mãi qua từng kết quả"], cap: "Tìm kiếm kiểu lần lượt còn tệ hơn không tìm." },
    cafile: { i: 3, mod: "hVi", title: "Xem cả file một lúc: còn 12,7%", lines: ["Cửa sổ 100 dòng tốt hơn cả 30 dòng (14,3%)", "lẫn cả file: quá ít thì thiếu, quá nhiều thì ngợp"], cap: "Xem cả file làm ngợp ngữ cảnh: 12,7%." },
  };
  var MODS = ["hEd", "hSe", "hVi", "hCx"];

  // ---- Bước 9: phổ scaffold (slide 53, 61, 66–70) ----
  var SCAF = {
    rag: { boxes: ["Truy xuất", "Sửa file"], loop: false, dec: "Quy trình cố định", title: "RAG (mốc đầu của SWE-bench)", lines: ["Bộ truy xuất chọn file, rồi mô hình sửa các file đó", "Với GPT-4 Turbo: 1,31% trên SWE-bench đầy đủ"], cap: "RAG: quy trình cố định, mô hình chỉ sửa file được chọn." },
    agentless: { boxes: ["Định vị", "Sửa", "Kiểm chứng"], loop: false, dec: "Quy trình cố định", title: "Agentless (Xia và cộng sự, 2024)", lines: ["Bỏ hẳn quyết định: định vị → sửa → kiểm chứng", "Vẫn cạnh tranh, chi phí chỉ bằng một phần nhỏ"], cap: "Agentless: không để mô hình quyết bước nào." },
    sweagent: { boxes: ["Tìm & xem", "Sửa có lint", "Chạy thử"], loop: true, dec: "LM quyết mỗi bước", title: "SWE-agent (Yang và cộng sự, 2024)", lines: ["Vòng ReAct với lệnh riêng cho LM", "GPT-4 Turbo: 12,47% SWE-bench đầy đủ, 18,00% bản Lite"], cap: "SWE-agent: mô hình quyết từng bước qua giao diện riêng." },
    mini: { boxes: ["bash"], loop: true, dec: "LM quyết, chỉ bash", title: "mini-SWE-agent (Lieret và cộng sự, 2025)", lines: ["Khoảng 100 dòng, chỉ dùng bash, như InterCode", "README trên slide ghi: trên 74% ở SWE-bench Verified"], cap: "mini-SWE-agent: mô hình đủ mạnh thì chỉ cần bash." },
  };
  var SC_ID = ["i1", "i2", "i3"];

  // ---- Bước 11: benchmark mới đo gì (slide 77–82) ----
  var BM = {
    issue: { given: "Issue + repo", out: "Bản vá", grade: "Test ẩn", title: "Sửa issue: các bản nối tiếp SWE-bench", lines: ["Verified, Pro, Multilingual, PolyBench…", "Mở rộng ngôn ngữ, kho code và loại chức năng"], cap: "Họ SWE-bench mở rộng ngôn ngữ, kho code, chức năng." },
    terminal: { given: "Lời dặn + Docker", out: "Trạng thái máy", grade: "Test trong container", title: "Terminal-Bench: tác vụ terminal “thập cẩm”", lines: ["Mỗi bộ 70–100 tác vụ, người chọn và duyệt tay", "Tác vụ = lời dặn + Dockerfile + test + lời giải mẫu"], cap: "Terminal-Bench: tác vụ đủ loại, chạy trong container." },
    tudau: { given: "Đặc tả + test", out: "Cả kho code", grade: "Test, hành vi giống", title: "Viết từ đầu: Commit0, NL2Repo, ProgramBench", lines: ["Commit0: repo khung, hàm rỗng, đặc tả và unit test", "ProgramBench: dựng lại chương trình từ file chạy + tài liệu"], cap: "Viết cả một kho code từ đầu, không chỉ sửa." },
    timloi: { given: "Chỉ có repo", out: "Bản vá nhiều lỗi", grade: "Test ẩn", title: "Tự tìm lỗi: SWE-sweep, SWEeper-bench", lines: ["Không gợi ý loại lỗi hay chỗ lỗi", "Agent tự dò, tự sửa, rồi chấm bằng test ẩn"], cap: "Agent phải tự tìm lỗi trước khi có ai báo." },
  };

  var A = ["aL", "aT", "aFS", "aS", "aN"];
  var B = ["bN"].concat(ERA_ID);
  var C = ["cP", "cS", "cN"].concat(EX_ID);
  var D = ["dRef", "dC", "dB", "dT", "dN"];
  var E = ["eQ", "eL", "eT", "eTi", "eBar", "eN"];
  var F = ["fI", "fC", "fL", "fP", "fN"].concat(TEST_ID);
  var G = ["gL", "gT", "gF", "gN"];
  var H = ["hL", "hC", "hTi", "hBar", "hN"].concat(MODS);
  var I = ["iL", "iD", "iN"].concat(SC_ID);
  var J = ["j1", "j2", "j3", "j4", "jN"];
  var K = ["kG", "kA", "kO", "kC", "kN"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: coding agent là gì ---
    { id: "aL", shape: "chip", at: RA(-260, 10), hidden: true, name: "Agent (mô hình ngôn ngữ)", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Agent" } },
    { id: "aT", shape: "box", at: RA(-40, 10), hidden: true, name: "Terminal", props: { w: 0.95, d: 0.95, h: 0.5, tone: "slate", top: ">_", topSize: 14, label: "Terminal" }, info: "Hành động là lệnh bash; quan sát là đầu ra chuẩn." },
    { id: "aFS", shape: "server", at: RA(190, 10), hidden: true, name: "Hệ thống file", props: { units: 2, w: 1.0, tone: "indigo", label: "Hệ thống file" }, info: "README.md, assets/, executable (chỉ được chạy, không được đọc)." },
    { id: "aS", shape: "note", at: RA(-30, -115), hidden: true, props: { size: 11, tone: "slate", title: TRAJ[0].title } },
    { id: "aN", shape: "note", at: RA(-10, 160), hidden: true, props: { size: 12, tone: "paper", title: TRAJ[0].title, lines: TRAJ[0].lines } },

    // --- B: máy viết code trước LM ---
    { id: "bN", shape: "note", at: RB(0, 150), hidden: true, props: { size: 12, tone: "paper", title: ERA[0].title, lines: ERA[0].lines } },

    // --- C: tìm chương trình khớp ví dụ ---
    { id: "cP", shape: "chip", at: RC(-300, 10), hidden: true, name: "Chương trình đang thử", props: { w: 1.1, tone: "violet", top: PROG.cha1.expr, topSize: 11, label: PROG.cha1.name } },
    { id: "cS", shape: "slab", at: RC(330, 10), hidden: true, name: "Số ví dụ đúng", props: { w: 1.2, d: 1.2, h: 0.3, tone: "amber", label: "1/3 đúng" } },
    { id: "cN", shape: "note", at: RC(0, 155), hidden: true, props: { size: 12, tone: "paper", title: "Mục tiêu: 1 → 2, 2 → 5, 3 → 10", lines: [] } },

    // --- D: giống đáp án hay chạy đúng ---
    { id: "dRef", shape: "doc", at: RD(-310, -45), hidden: true, name: "Đáp án mẫu: vòng lặp for", props: { tone: "paper", label: "Đáp án mẫu" }, info: "result = 1; for i in range(2, n + 1): result *= i" },
    { id: "dC", shape: "doc", at: RD(-310, 60), hidden: true, name: "Code ứng viên", props: { tone: "green", label: CAND.a.doc } },
    { id: "dB", shape: "box", at: RD(-90, -45), hidden: true, name: "Độ giống với đáp án (BLEU)", props: { w: 0.95, d: 0.95, h: 0.5, tone: "amber", top: "23", topSize: 14, label: "BLEU" } },
    { id: "dT", shape: "box", at: RD(-90, 60), hidden: true, name: "Chạy test: factorial(5)", props: { w: 0.95, d: 0.95, h: 0.5, tone: "green", top: "120 ✓", topSize: 12, label: "Chạy test" } },
    { id: "dN", shape: "note", at: RD(170, 10), hidden: true, props: { size: 12, tone: "paper", title: CAND.a.title, lines: CAND.a.lines } },

    // --- E: một lượt hay thử lại ---
    { id: "eQ", shape: "doc", at: RE(-330, 10), hidden: true, name: "Yêu cầu bằng lời", props: { tone: "paper", label: "Yêu cầu" } },
    { id: "eL", shape: "chip", at: RE(-200, 10), hidden: true, name: "Mô hình", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Mô hình" } },
    { id: "eT", shape: "box", at: RE(-60, 10), hidden: true, name: "Terminal bash", props: { w: 0.9, d: 0.9, h: 0.5, tone: "slate", top: ">_", topSize: 14, label: "Terminal" } },
    { id: "eTi", shape: "note", at: RE(200, -115), hidden: true, props: { size: 11, tone: "slate", title: "Tỉ lệ thành công trên InterCode-Bash (%)" } },
    { id: "eBar", shape: "bars", at: RE(200, 30), hidden: true, name: "Tỉ lệ thành công, cột “All”", props: { values: TURN.mot.v, labels: ["gpt-4", "gpt-3.5-turbo", "davinci-003", "Vicuna-13B"], max: 60, maxH: 1.6, gap: 1.7, bw: 0.5, labelSize: 10, showValues: true, highlight: 0, hlTone: "violet", format: pct1 }, info: "Đủ tên: gpt-4, gpt-3.5-turbo, text-davinci-003, Vicuna-13B." },
    { id: "eN", shape: "note", at: RE(-60, 165), hidden: true, props: { size: 12, tone: "paper", title: TURN.mot.title, lines: TURN.mot.lines } },

    // --- F: một bài SWE-bench ---
    { id: "fI", shape: "doc", at: RF(-330, -45), hidden: true, name: "Issue trên GitHub", props: { tone: "amber", label: "Issue" }, info: "“Rò dữ liệu trong GBDT do warm start”" },
    { id: "fC", shape: "server", at: RF(-330, 60), hidden: true, name: "Mã nguồn tại thời điểm issue", props: { units: 2, w: 0.9, tone: "slate", label: "Kho code" } },
    { id: "fL", shape: "chip", at: RF(-180, 10), hidden: true, name: "Mô hình", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Mô hình" } },
    { id: "fP", shape: "doc", at: RF(-40, 10), hidden: true, name: "Bản vá sinh ra", props: { tone: "green", label: "Bản vá" } },
    { id: "fN", shape: "note", at: RF(0, 165), hidden: true, props: { size: 12, tone: "paper", title: "SWE-bench: issue thật + PR đã merge → bài toán", lines: ["Chấm bằng test thật: test hỏng phải chuyển sang qua,", "test đang qua phải vẫn qua"] } },

    // --- G: cắm thẳng LM vào terminal ---
    { id: "gL", shape: "chip", at: RG(-280, 10), hidden: true, name: "Mô hình", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Mô hình" } },
    { id: "gT", shape: "box", at: RG(-60, 10), hidden: true, name: "Terminal bash", props: { w: 0.95, d: 0.95, h: 0.5, tone: "slate", top: ">_", topSize: 14, label: "Chỉ có bash" } },
    { id: "gF", shape: "doc", at: RG(170, 10), hidden: true, name: "Đầu ra thô của terminal", props: { tone: "red", label: "Đầu ra thô" }, info: "Ví dụ trên slide: cat in một file, còn “1075 dòng nữa” bị lược." },
    { id: "gN", shape: "note", at: RG(-20, 160), hidden: true, props: { size: 12, tone: "paper", title: "Chỉ có bash: mô hình lạc trong đầu ra thô", lines: ["Lệnh không in gì → không biết đã chạy được chưa", "cat làm tràn ngữ cảnh; phải tự nhớ số dòng khi sửa", "Lặp ls + cd; grep, find trả về quá nhiều kết quả"] } },

    // --- H: giao diện agent–máy tính ---
    { id: "hL", shape: "chip", at: RH(-330, 10), hidden: true, name: "Mô hình", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Mô hình" } },
    { id: "hEd", shape: "box", at: RH(-200, -45), hidden: true, name: "Lệnh sửa file có lint", props: { w: 0.8, d: 0.8, h: 0.4, tone: "indigo", top: "✎", topSize: 13, label: "Sửa file" }, info: "Cho xem trước/sau khi sửa; chặn bản sửa gây lỗi cú pháp." },
    { id: "hSe", shape: "box", at: RH(-200, 60), hidden: true, name: "Lệnh tìm kiếm gom gọn", props: { w: 0.8, d: 0.8, h: 0.4, tone: "indigo", top: "🔍", topSize: 13, label: "Tìm kiếm" }, info: "Hiện mọi kết quả trong một lần; quá nhiều thì bảo tìm lại." },
    { id: "hVi", shape: "box", at: RH(-80, -45), hidden: true, name: "Trình xem file 100 dòng", props: { w: 0.8, d: 0.8, h: 0.4, tone: "indigo", top: "📄", topSize: 13, label: "Xem file" } },
    { id: "hCx", shape: "box", at: RH(-80, 60), hidden: true, name: "Quản lý ngữ cảnh", props: { w: 0.8, d: 0.8, h: 0.4, tone: "indigo", top: "🧹", topSize: 13, label: "Ngữ cảnh" }, info: "Thu gọn quan sát cũ, bỏ lỗi định dạng cũ, báo rõ khi lệnh không in gì." },
    { id: "hC", shape: "server", at: RH(50, 10), hidden: true, name: "Máy tính: terminal và file", props: { units: 2, w: 0.9, tone: "slate", label: "Máy tính" } },
    { id: "hTi", shape: "note", at: RH(250, -115), hidden: true, props: { size: 11, tone: "slate", title: "SWE-bench Lite, % giải được" } },
    { id: "hBar", shape: "bars", at: RH(250, 30), hidden: true, name: "SWE-bench Lite khi tháo từng phần", props: { values: [18.0, 10.3, 12.0, 12.7], labels: ["Mặc định", "Bỏ edit", "Tìm lần lượt", "Cả file"], max: 20, maxH: 1.6, gap: 1.5, bw: 0.5, labelSize: 10, showValues: true, highlight: 0, hlTone: "violet", format: pct1 } },
    { id: "hN", shape: "note", at: RH(-60, 170), hidden: true, props: { size: 12, tone: "paper", title: ABL.macdinh.title, lines: ABL.macdinh.lines } },

    // --- I: phổ scaffold ---
    { id: "iL", shape: "chip", at: RI(-330, 10), hidden: true, name: "Mô hình", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Mô hình" } },
    { id: "iD", shape: "slab", at: RI(310, 10), hidden: true, name: "Ai quyết bước tiếp theo", props: { w: 1.4, d: 1.4, h: 0.3, tone: "slate", label: SCAF.rag.dec } },
    { id: "iN", shape: "note", at: RI(-20, 160), hidden: true, props: { size: 12, tone: "paper", title: SCAF.rag.title, lines: SCAF.rag.lines } },

    // --- J: đánh giá và mô hình cùng tiến ---
    { id: "j1", shape: "box", at: RJ(-300, 10), hidden: true, name: "Đánh giá tìm ra việc khó", props: { w: 1.0, d: 1.0, h: 0.5, tone: "amber", top: "1", topSize: 14, label: "Tìm việc khó" }, info: "Việc thật, khó, mô hình hiện có còn vấp." },
    { id: "j2", shape: "box", at: RJ(-100, 10), hidden: true, name: "Dựng môi trường hàng loạt", props: { w: 1.0, d: 1.0, h: 0.5, tone: "indigo", top: "2", topSize: 14, label: "Dựng môi trường" }, info: "Tạo thật nhiều tác vụ có môi trường giống bài đánh giá." },
    { id: "j3", shape: "box", at: RJ(100, 10), hidden: true, name: "Hậu huấn luyện mô hình", props: { w: 1.0, d: 1.0, h: 0.5, tone: "violet", top: "3", topSize: 14, label: "Hậu huấn luyện" } },
    { id: "j4", shape: "box", at: RJ(300, 10), hidden: true, name: "Lặp lại", props: { w: 1.0, d: 1.0, h: 0.5, tone: "green", top: "4", topSize: 14, label: "Lặp lại" } },
    { id: "jN", shape: "note", at: RJ(0, 160), hidden: true, props: { size: 12, tone: "paper", title: "Đánh giá và mô hình cùng tiến hóa", lines: ["2024: hệ còn thiên về quy trình (RAG)", "2025: hệ kiểu ReAct, mô hình cầm lái, cần ít “trông nom” hơn"] } },

    // --- K: benchmark mới đo gì ---
    { id: "kG", shape: "doc", at: RK(-320, 10), hidden: true, name: "Agent được giao gì", props: { tone: "amber", label: BM.issue.given } },
    { id: "kA", shape: "chip", at: RK(-160, 10), hidden: true, name: "Coding agent", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Agent" } },
    { id: "kO", shape: "doc", at: RK(0, 10), hidden: true, name: "Agent nộp gì", props: { tone: "green", label: BM.issue.out } },
    { id: "kC", shape: "box", at: RK(170, 10), hidden: true, name: "Cách chấm", props: { w: 0.95, d: 0.95, h: 0.5, tone: "slate", top: "✓", topSize: 14, label: BM.issue.grade } },
    { id: "kN", shape: "note", at: RK(-20, 160), hidden: true, props: { size: 12, tone: "paper", title: BM.issue.title, lines: BM.issue.lines } },

    // --- S: tóm tắt ---
    { id: "s1", shape: "box", at: RS(-330, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "1", label: "ReAct + bash" } },
    { id: "s2", shape: "box", at: RS(-200, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "slate", top: "2", label: "Lịch sử" } },
    { id: "s3", shape: "box", at: RS(-70, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "3", label: "Chấm bằng test" } },
    { id: "s4", shape: "box", at: RS(60, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "4", label: "Giao diện" } },
    { id: "s5", shape: "box", at: RS(195, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "5", label: "Cùng tiến" } },
    { id: "s6", shape: "slab", at: RS(360, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Bài 16 · Chủ động →" } },
  ];

  ERA.forEach(function (e, i) {
    ents.push({ id: ERA_ID[i], shape: "box", at: RB(-330 + i * 132, 0), hidden: true, name: e.title, props: { w: 0.85, d: 0.85, h: 0.45, tone: i < 4 ? "slate" : "violet", top: e.top, topSize: 11, label: e.label } });
  });
  EX_ID.forEach(function (id, i) {
    var p = PROG.cha1,
      y = p.f(EX_IN[i]),
      ok = y === EX_OUT[i];
    ents.push({ id: id, shape: "box", at: RC(-130 + i * 140, 10), hidden: true, name: "Ví dụ " + EX_IN[i] + " → " + EX_OUT[i], props: { w: 0.85, d: 0.85, h: 0.45, tone: ok ? "green" : "red", top: y + (ok ? " ✓" : " ✗"), topSize: 12, label: EX_IN[i] + " → " + EX_OUT[i] } });
  });
  TEST_ID.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RF(120 + (i % 3) * 85, i < 3 ? -40 : 55), hidden: true, name: "Test " + TEST_NAME[i], props: { w: 0.6, d: 0.6, h: 0.35, tone: TEST_PRE[i] ? "green" : "red", top: TEST_PRE[i] ? "✓" : "✗", topSize: 12 } });
  });
  SC_ID.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RI(-170 + i * 135, 10), hidden: true, name: "Bước " + (i + 1) + " của scaffold", props: { w: 0.9, d: 0.9, h: 0.45, tone: "indigo", label: SCAF.rag.boxes[i] || "" } });
  });

  // Bước 1: ba bước của lượt chạy; khung đầu trùng nội dung gốc (TRAJ[0])
  var aActs = [];
  TRAJ.forEach(function (t, i) {
    var t0 = i * 3000;
    aActs.push({ at: t0, set: "aS", props: { title: t.title } });
    aActs.push({ at: t0, set: "aN", props: { title: t.title, lines: t.lines } });
    aActs.push({ at: t0 + 200, from: "aL", to: "aT", text: CMD[i], tone: "violet", dur: 800 });
    aActs.push({ at: t0 + 1100, from: "aT", to: "aFS", tone: "slate", dur: 500 });
    aActs.push({ at: t0 + 1700, from: "aFS", to: "aT", tone: "indigo", dur: 500 });
    aActs.push({ at: t0 + 2300, from: "aT", to: "aL", text: "stdout", tone: "slate", dur: 600 });
  });

  // Bước 2: đi qua sáu mốc; khung đầu trùng ghi chú gốc (ERA[0])
  var bActs = [];
  ERA.forEach(function (e, i) {
    bActs.push({ at: i * 2400, set: "bN", props: { title: e.title, lines: e.lines } });
    bActs.push({ at: i * 2400 + 150, pulse: ERA_ID[i] });
    if (i < ERA.length - 1) bActs.push({ at: i * 2400 + 1500, from: ERA_ID[i], to: ERA_ID[i + 1], tone: i < 3 ? "slate" : "violet", dur: 700 });
  });

  // Bước 6: test hỏng chuyển sang qua sau khi áp bản vá; khung đầu trả về trạng thái trước PR
  var fActs = [];
  TEST_ID.forEach(function (id, i) {
    fActs.push({ at: 0, set: id, props: { tone: TEST_PRE[i] ? "green" : "red", top: TEST_PRE[i] ? "✓" : "✗" } });
  });
  fActs.push({ at: 200, from: "fI", to: "fL", tone: "amber", dur: 700 });
  fActs.push({ at: 200, from: "fC", to: "fL", tone: "slate", dur: 700 });
  fActs.push({ at: 1000, from: "fL", to: "fP", text: "+20 −12", tone: "violet", dur: 700 });
  TEST_ID.forEach(function (id, i) {
    fActs.push({ at: 1800 + i * 120, from: "fP", to: id, tone: "green", dur: 500 });
    fActs.push({ at: 2500 + i * 120, set: id, props: { tone: "green", top: "✓" } });
    fActs.push({ at: 2500 + i * 120, pulse: id });
  });

  Sim.register("cs329z/coding-agent", {
    entities: ents,
    steps: [
      // 1 · Coding agent là gì
      {
        show: A,
        camera: { focus: A, pad: 0.08 },
        caption: "Coding agent: vòng ReAct, môi trường là terminal.",
        loop: true,
        timeline: aActs,
      },
      // 2 · Máy viết code trước LM
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        caption: "Máy viết code có từ lâu trước mô hình ngôn ngữ.",
        loop: true,
        timeline: bActs,
      },
      // 3 · Thử tay: tìm chương trình khớp ví dụ
      {
        hide: B,
        show: C,
        camera: { focus: C, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "ct",
            label: "Chương trình",
            options: [
              { value: "cha1", label: "Cha 1" },
              { value: "cha2", label: "Cha 2" },
              { value: "con", label: "Con" },
            ],
          },
        ],
        onChange: function (s, api) {
          var p = PROG[s.ct],
            ok = progScore(p),
            acts = [];
          api.setProps("cP", { top: p.expr, label: p.name });
          EX_ID.forEach(function (id, i) {
            var y = p.f(EX_IN[i]),
              good = y === EX_OUT[i];
            api.setProps(id, { tone: good ? "green" : "red", top: y + (good ? " ✓" : " ✗") });
            acts.push({ at: 200 + i * 300, from: "cP", to: id, text: "f(" + EX_IN[i] + ")", tone: "violet", dur: 700 });
          });
          api.setProps("cS", { tone: ok === 3 ? "green" : "amber", label: ok + "/3 đúng" });
          api.setProps("cN", {
            title: p.name + ": f(x) = " + p.expr + " → " + ok + " trên 3 ví dụ đúng",
            lines: s.ct === "con" ? ["Đổi chỗ hai mảnh của cha 1 và cha 2: khớp cả ba ví dụ", "Chấm mọi chương trình → giữ cái tốt → đổi mảnh, chỉnh → lặp"] : ["Mỗi cha chỉ đúng một ví dụ", "Đổi chỗ mảnh được tô của hai cha để ra chương trình con"],
          });
          api.highlight(ok === 3 ? ["cS"] : []);
          api.caption(p.name + " đúng " + ok + " trên 3 ví dụ.");
          api.play(acts.concat([{ at: 1400, pulse: "cS" }]), { loop: true });
        },
      },
      // 4 · Thử tay: giống đáp án hay chạy đúng
      {
        hide: C,
        show: D,
        camera: { focus: D, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "ung",
            label: "Ứng viên",
            options: [
              { value: "a", label: "Đệ quy" },
              { value: "b", label: "Lệch một" },
            ],
          },
        ],
        onChange: function (s, api) {
          var c = CAND[s.ung];
          api.setProps("dC", { tone: c.pass ? "green" : "red", label: c.doc });
          api.setProps("dB", { top: String(c.bleu) });
          api.setProps("dT", { tone: c.pass ? "green" : "red", top: c.run + (c.pass ? " ✓" : " ✗") });
          api.setProps("dN", { title: c.title, lines: c.lines });
          api.highlight(["dT"]);
          api.caption(c.cap);
          api.play(
            [
              { at: 200, from: "dC", to: "dB", text: "so chữ", tone: "amber", dur: 700 },
              { at: 200, from: "dRef", to: "dB", tone: "slate", dur: 700 },
              { at: 1100, from: "dC", to: "dT", text: "chạy", tone: c.pass ? "green" : "red", dur: 700 },
              { at: 1900, pulse: "dT" },
            ],
            { loop: true }
          );
        },
      },
      // 5 · So sánh: một lượt hay thử lại
      {
        hide: D,
        show: E,
        camera: { focus: E, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "luot",
            label: "Cách chấm",
            options: [
              { value: "mot", label: "Một lượt" },
              { value: "lai", label: "Thử lại" },
            ],
          },
        ],
        onChange: function (s, api) {
          var t = TURN[s.luot];
          api.setProps("eBar", { values: t.v });
          api.setProps("eN", { title: t.title, lines: t.lines });
          api.caption(t.cap);
          var acts = [
            { at: 200, from: "eQ", to: "eL", tone: "slate", dur: 600 },
            { at: 900, from: "eL", to: "eT", text: "lệnh", tone: "violet", dur: 700 },
          ];
          if (s.luot === "lai") {
            acts.push({ at: 1700, from: "eT", to: "eL", text: "stdout", tone: "slate", dur: 700 });
            acts.push({ at: 2500, from: "eL", to: "eT", text: "sửa", tone: "violet", dur: 700 });
            acts.push({ at: 3300, from: "eT", to: "eL", text: "stdout", tone: "slate", dur: 700 });
            acts.push({ at: 4100, pulse: "eBar" });
          } else {
            acts.push({ at: 1700, pulse: "eT" });
            acts.push({ at: 1900, pulse: "eBar" });
          }
          api.play(acts, { loop: true });
        },
      },
      // 6 · SWE-bench: bài toán thật
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        caption: "SWE-bench: sửa issue thật, chấm bằng test thật.",
        loop: true,
        timeline: fActs,
      },
      // 7 · Lỗi thường gặp: cắm thẳng LM vào terminal
      {
        hide: F,
        show: G,
        camera: { focus: G, pad: 0.08 },
        caption: "Chỉ cho bash, mô hình khó hiểu đầu ra thô.",
        loop: true,
        timeline: [
          { at: 200, from: "gL", to: "gT", text: "cat file.py", tone: "violet", dur: 800 },
          { at: 1100, from: "gT", to: "gF", tone: "slate", dur: 600 },
          { at: 1800, pulse: "gF" },
          { at: 2400, from: "gL", to: "gT", text: "sed -i …", tone: "violet", dur: 800 },
          { at: 3300, from: "gT", to: "gL", text: "(không in gì)", tone: "red", dur: 900 },
          { at: 4400, from: "gL", to: "gT", text: "ls; cd; ls", tone: "violet", dur: 800 },
          { at: 5300, pulse: "gL" },
        ],
      },
      // 8 · Thử tay: tháo lắp giao diện SWE-agent
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "aci",
            label: "Giao diện",
            options: [
              { value: "macdinh", label: "Mặc định" },
              { value: "khongedit", label: "Bỏ edit" },
              { value: "timlap", label: "Tìm lần lượt" },
              { value: "cafile", label: "Cả file" },
            ],
          },
        ],
        onChange: function (s, api) {
          var a = ABL[s.aci];
          MODS.forEach(function (id) {
            api.setProps(id, { tone: id === a.mod ? "red" : "indigo" });
          });
          api.setProps("hBar", { highlight: a.i, hlTone: a.mod ? "red" : "violet" });
          api.setProps("hN", { title: a.title, lines: a.lines });
          api.highlight(a.mod ? [a.mod] : MODS);
          api.caption(a.cap);
          var acts = [];
          MODS.forEach(function (id, i) {
            acts.push({ at: 200 + i * 250, from: "hL", to: id, tone: id === a.mod ? "red" : "violet", dur: 600 });
            acts.push({ at: 900 + i * 250, from: id, to: "hC", tone: "slate", dur: 500 });
          });
          acts.push({ at: 2000, pulse: "hBar" });
          api.play(acts, { loop: true });
        },
      },
      // 9 · So sánh: phổ scaffold
      {
        hide: H,
        show: I,
        camera: { focus: I, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "sc",
            label: "Scaffold",
            options: [
              { value: "rag", label: "RAG" },
              { value: "agentless", label: "Agentless" },
              { value: "sweagent", label: "SWE-agent" },
              { value: "mini", label: "mini-SWE" },
            ],
          },
        ],
        onChange: function (s, api) {
          var c = SCAF[s.sc],
            n = c.boxes.length,
            acts = [];
          SC_ID.forEach(function (id, i) {
            api.setVisible(id, i < n);
            if (i < n) api.setProps(id, { label: c.boxes[i], tone: c.loop ? "violet" : "indigo" });
          });
          api.setProps("iD", { label: c.dec, tone: c.loop ? "violet" : "slate" });
          api.setProps("iN", { title: c.title, lines: c.lines });
          api.caption(c.cap);
          if (c.loop) {
            for (var k = 0; k < 3; k++) {
              var id = SC_ID[k % n];
              acts.push({ at: 200 + k * 1300, from: "iL", to: id, text: "lệnh", tone: "violet", dur: 600 });
              acts.push({ at: 850 + k * 1300, from: id, to: "iL", text: "kết quả", tone: "slate", dur: 600 });
            }
            acts.push({ at: 4200, pulse: "iD" });
          } else {
            acts.push({ at: 200, from: "iL", to: SC_ID[0], tone: "slate", dur: 600 });
            for (var j = 0; j < n - 1; j++) acts.push({ at: 900 + j * 800, from: SC_ID[j], to: SC_ID[j + 1], tone: "indigo", dur: 700 });
            acts.push({ at: 900 + (n - 1) * 800, pulse: SC_ID[n - 1] });
            acts.push({ at: 1100 + (n - 1) * 800, pulse: "iD" });
          }
          api.play(acts, { loop: true });
        },
      },
      // 10 · Đánh giá và mô hình cùng tiến
      {
        hide: I,
        show: J,
        camera: { focus: J, pad: 0.08 },
        caption: "Đánh giá khó hơn → agent tốt hơn → cần đánh giá khó hơn.",
        loop: true,
        timeline: [
          { at: 200, pulse: "j1" },
          { at: 400, from: "j1", to: "j2", tone: "amber", dur: 700 },
          { at: 1100, pulse: "j2" },
          { at: 1300, from: "j2", to: "j3", tone: "indigo", dur: 700 },
          { at: 2000, pulse: "j3" },
          { at: 2200, from: "j3", to: "j4", tone: "violet", dur: 700 },
          { at: 2900, pulse: "j4" },
          { at: 3100, from: "j4", to: "j1", text: "đánh giá khó hơn", tone: "green", dur: 1200 },
        ],
      },
      // 11 · Thử tay: benchmark mới đo gì
      {
        hide: J,
        show: K,
        camera: { focus: K, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "bm",
            label: "Hướng mới",
            options: [
              { value: "issue", label: "Sửa issue" },
              { value: "terminal", label: "Terminal" },
              { value: "tudau", label: "Viết từ đầu" },
              { value: "timloi", label: "Tự tìm lỗi" },
            ],
          },
        ],
        onChange: function (s, api) {
          var b = BM[s.bm];
          api.setProps("kG", { label: b.given });
          api.setProps("kO", { label: b.out });
          api.setProps("kC", { label: b.grade });
          api.setProps("kN", { title: b.title, lines: b.lines });
          api.caption(b.cap);
          api.play(
            [
              { at: 200, from: "kG", to: "kA", tone: "amber", dur: 700 },
              { at: 1000, from: "kA", to: "kO", tone: "violet", dur: 700 },
              { at: 1800, from: "kO", to: "kC", tone: "green", dur: 700 },
              { at: 2600, pulse: "kC" },
            ],
            { loop: true }
          );
        },
      },
      // 12 · Tóm tắt
      {
        hide: K,
        show: S,
        camera: { focus: S, pad: 0.08 },
        caption: "Coding agent: mô hình + giao diện + đánh giá cùng tiến.",
        loop: true,
        timeline: [
          { at: 200, pulse: "s1" },
          { at: 600, pulse: "s2" },
          { at: 1000, pulse: "s3" },
          { at: 1400, pulse: "s4" },
          { at: 1800, pulse: "s5" },
          { at: 2400, from: "s5", to: "s6", tone: "violet", dur: 800 },
        ],
      },
    ],
  });
})();
