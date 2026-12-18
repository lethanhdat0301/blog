// Cảnh bài 13 · LLM-as-Judge & hạ tầng đánh giá (CS329Z, bài giảng 15)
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
  function pct(v) {
    return v.toFixed(1).replace(".", ",") + "%";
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

  // ---- Bước 2: dải tác vụ từ tất định tới cần phán đoán (slide 7) ----
  var TASK_ID = ["bF", "bB", "bP", "bS"];
  var TASK = {
    fact: { i: 0, title: "BrowseComp: tìm một dữ kiện", lines: ["Kiểm bằng code: answer == gold", "Một đáp án đúng, so khớp là chấm xong"], cap: "Tìm dữ kiện: so với đáp án là chấm được." },
    bug: { i: 1, title: "SWE-bench: sửa một lỗi", lines: ["Kiểm bằng code: pytest all pass", "Test của repo nói bản vá đúng hay sai"], cap: "Sửa lỗi: chạy test của repo là chấm được." },
    paper: { i: 2, title: "Viết bài báo: không có một đáp án duy nhất", lines: ["Unit test khó phủ: nhiều bài đúng, quá trình,", "chất lượng, điểm từng phần"], cap: "Viết bài báo: unit test khó phủ hết, cần phán đoán." },
    show: { i: 3, title: "Làm một chương trình TV hay", lines: ["Nằm ở đầu “trừu tượng, cần phán đoán” của dải", "“Hay” là chuyện chất lượng, không chỉ đúng hay sai"], cap: "Phim hay: tận cùng phía cần phán đoán." },
  };

  // ---- Bước 3: chấm sai hai chiều (slide 8) ----
  var FN = { title: "Âm tính giả: làm đúng mà bị chấm trượt", lines: ["τ²-bench: Claude Opus 4.5 tìm ra cách tốt hơn", "mà bộ chấm không tính tới → điểm bị kéo xuống"] };
  var FP = { title: "Dương tính giả: làm sai mà được chấm đạt", lines: ["SWE-bench: bản vá qua các test F2P, nhưng hỏng", "các test P2P không được đăng ký → điểm bị thổi lên"] };

  // ---- Bước 4: ba loại người chấm (bảng slide 13; mức 3 = tốt nhất cho người dùng) ----
  var ATTR = ["dA1", "dA2", "dA3", "dA4", "dA5", "dA6"];
  var ATTR_LABEL = ["Chi phí", "Tốc độ", "Tin cậy", "Linh hoạt", "Quy mô", "Tinh tế"];
  var GRADER = {
    code: { v: [3, 3, 3, 1, 3, 1], w: ["Rẻ", "Nhanh", "Có", "Thấp", "Cao", "Thấp"], title: "Code: kiểm tất định bằng script", lines: ["Cứng nhắc, tĩnh, giản lược: chỗ test không phủ tính là đạt", "Dùng ở: SWE-bench, τ-bench, OSWorld"], cap: "Code: rẻ, nhanh, tin cậy, nhưng ít linh hoạt." },
    nguoi: { v: [1, 1, 2, 3, 1, 3], w: ["Đắt", "Chậm", "Một phần", "Cao", "Thấp", "Cao"], title: "Người chấm: chuẩn vàng, nhưng chậm", lines: ["Đắt, người chấm bất đồng, khó chạy lại", "Dùng ở: Chatbot Arena, GDPval, Co-Gym (Real)"], cap: "Người: tinh tế nhất, nhưng đắt và chậm." },
    lm: { v: [2, 3, 2, 3, 3, 3], w: ["Vừa", "Nhanh", "Một phần", "Cao", "Cao", "Cao"], title: "LM chấm: một LM thay người, theo rubric", lines: ["Bất định, có thiên kiến, cần hiệu chỉnh", "Dùng ở: BrowseComp, MT-Bench, GDPval"], cap: "LM chấm: mở rộng như code, phán như người." },
  };
  var LEVEL_TONE = ["", "red", "amber", "green"];
  function attrH(level) {
    return Math.round((0.25 + level * 0.35) * 100) / 100;
  }

  // ---- Bước 7: chấm điểm hay so cặp (slide 52) ----
  var MODE = {
    diem: { title: "Chấm từng câu 1–5: hai câu cùng 4/5, hòa", cap: "Chấm điểm riêng từng câu: 4/5 và 4/5, hòa." },
    cap: { title: "Đặt cạnh nhau, hỏi câu nào tốt hơn: chọn B", cap: "So cặp: bộ chấm tách được hai câu, chọn B." },
  };
  var ANSWERS = ["A: “… bước sóng ngắn tán xạ Rayleigh mạnh hơn, ∝ 1/λ⁴”", "B: “… không khí hắt ánh sáng xanh đi nhiều nhất”"];

  // ---- Bước 8: thiên kiến vị trí (MT-Bench, bảng 2, prompt mặc định) ----
  var JUDGE = {
    claude: { v: [23.8, 75.0, 0.0], title: "Claude-v1: thiên rất mạnh về câu đứng đầu", lines: ["Đổi chỗ rồi hỏi lại: chỉ 23,8% giữ nguyên kết quả", "75,0% số lần chọn câu đứng đầu"], cap: "Claude-v1: đổi chỗ là đổi ý; 75% chọn câu đầu." },
    g35: { v: [46.2, 50.0, 1.2], title: "GPT-3.5: một nửa số lần chọn câu đầu", lines: ["Đổi chỗ rồi hỏi lại: 46,2% giữ nguyên kết quả", "50,0% số lần chọn câu đứng đầu"], cap: "GPT-3.5: nhất quán 46,2%, thiên câu đầu 50%." },
    g4: { v: [65.0, 30.0, 5.0], title: "GPT-4: nhất quán nhất, nhưng vẫn lệch", lines: ["Đổi chỗ rồi hỏi lại: 65,0% giữ nguyên kết quả", "Vẫn 30,0% số lần chọn câu đứng đầu"], cap: "GPT-4 nhất quán nhất (65%), vẫn 30% chọn câu đầu." },
  };

  // ---- Bước 9: thiên kiến độ dài (LC AlpacaEval, hình 3, gpt4_1106_preview) ----
  var LEN = {
    concise: { v: [22.9, 41.9], out: "Trả lời ngắn", cap: "Nhắc ngắn gọn: AlpacaEval 22,9%, LC vẫn 41,9%." },
    standard: { v: [50.0, 50.0], out: "Trả lời thường", cap: "Bình thường: mô hình gốc, cả hai đều 50%." },
    verbose: { v: [64.3, 51.6], out: "Trả lời dài", cap: "Nhắc dài dòng: AlpacaEval 64,3%, LC chỉ 51,6%." },
  };

  // ---- Bước 11: trung bình, pass@2, pass^2 (slide 87) ----
  // Mỗi ô là một tác vụ: số lần đạt trên 4 lần chạy
  var TASKS_A = ["2/4", "2/4", "2/4", "2/4"];
  var TASKS_B = ["4/4", "4/4", "0/4", "0/4"];
  var METRIC = {
    tb: { v: [50, 50], t: "Trung bình: tỉ lệ lần chạy đạt", title: "Cùng trung bình 50%, hành vi rất khác", lines: ["A: tác vụ nào cũng đạt 2 trong 4 lần", "B: 2 tác vụ luôn đạt, 2 tác vụ luôn trượt"], cap: "Trung bình bằng nhau: A 50%, B 50%." },
    at: { v: [83, 50], t: "pass@2: ít nhất 1 trong 2 lần đạt", title: "pass@2: thử lại có giúp không?", lines: ["A: 83%, thử lại giúp nhiều", "B: 50%, thử lại không giúp gì"], cap: "pass@2: A 83%, B 50%. Thử lại giúp A." },
    hat: { v: [17, 50], t: "pass^2: cả 2 lần đều đạt", title: "pass^2: tin được từng lần chạy không?", lines: ["A: 17%, không trông cậy được vào một lần chạy", "B: 50%, việc làm được thì lần nào cũng được"], cap: "pass^2: A 17%, B 50%. B đáng tin hơn." },
  };
  function taskRow(items, tone) {
    return { items: items, mask: items.map(function (c) { return c === "0/4"; }), tone: tone, size: 12 };
  }

  var A = ["aP", "aAg", "aEnv", "aSub", "aV", "aR", "aN"];
  var B = ["bL", "bR", "bN"].concat(TASK_ID);
  var C = ["cC1", "cC2", "cR1", "cR2", "cTP", "cFN", "cFP", "cTN", "cN"];
  var D = ["dN"].concat(ATTR);
  var E = ["eC", "eL", "eSt", "eT", "eB", "eW", "eN"];
  var F = ["fPol", "fAB", "fH", "fRM", "fS", "fN"];
  var G = ["gQ", "gA", "gB", "gJ", "gSA", "gSB", "gW", "gN"];
  var H = ["hA", "hB", "hJ", "hT", "hBar", "hN"];
  var I = ["iM", "iOut", "iJ", "iT", "iBar", "iN"];
  var J = ["jS1", "jS2", "jS3", "jV", "jWs", "jAJ", "jN"];
  var K = ["kLA", "kLB", "kA", "kB", "kT", "kBar", "kN"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: khâu chấm trong một benchmark ---
    { id: "aP", shape: "doc", at: RA(-330, 0), hidden: true, name: "Đề bài", props: { tone: "paper", label: "Đề bài" } },
    { id: "aAg", shape: "chip", at: RA(-200, 0), hidden: true, name: "Agent", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Agent" } },
    { id: "aEnv", shape: "server", at: RA(-70, 0), hidden: true, name: "Môi trường", props: { units: 2, w: 1.0, tone: "slate", label: "Môi trường" }, info: "Terminal, trình duyệt, trình mô phỏng hoặc thế giới thật." },
    { id: "aSub", shape: "doc", at: RA(60, 0), hidden: true, name: "Bài nộp", props: { tone: "amber", label: "Bài nộp" } },
    { id: "aV", shape: "box", at: RA(190, 0), hidden: true, name: "Khâu chấm", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "✓", topSize: 14, label: "Chấm" }, info: "Unit test hoặc E2E test, rubric, hoặc so sánh ưu tiên." },
    { id: "aR", shape: "slab", at: RA(320, 0), hidden: true, name: "Kết quả", props: { w: 1.2, d: 1.2, h: 0.3, tone: "paper", label: "Đạt / trượt" } },
    { id: "aN", shape: "note", at: RA(0, 150), hidden: true, props: { size: 12, tone: "paper", title: "Bài này: khâu chấm", lines: ["Test, rubric hoặc so sánh ưu tiên → đạt hay trượt", "Bộ chấm xem trạng thái cuối của môi trường, hoặc cả lượt chạy"] } },

    // --- B: code chấm được không? ---
    { id: "bF", shape: "box", at: RB(-300, 0), hidden: true, name: "Tìm dữ kiện", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "🔎", topSize: 14, label: "Tìm dữ kiện" } },
    { id: "bB", shape: "box", at: RB(-100, 0), hidden: true, name: "Sửa lỗi", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "🐛", topSize: 14, label: "Sửa lỗi" } },
    { id: "bP", shape: "box", at: RB(100, 0), hidden: true, name: "Viết bài báo", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "📝", topSize: 14, label: "Viết bài báo" } },
    { id: "bS", shape: "box", at: RB(300, 0), hidden: true, name: "Chương trình TV hay", props: { w: 0.9, d: 0.9, h: 0.5, tone: "violet", top: "🎬", topSize: 14, label: "Phim hay" } },
    { id: "bL", shape: "note", at: RB(-300, -80), hidden: true, props: { size: 11, tone: "slate", title: "← tất định, chấm bằng code" } },
    { id: "bR", shape: "note", at: RB(300, -80), hidden: true, props: { size: 11, tone: "slate", title: "trừu tượng, cần phán đoán →" } },
    { id: "bN", shape: "note", at: RB(0, 150), hidden: true, props: { size: 12, tone: "paper", title: TASK.fact.title, lines: TASK.fact.lines } },

    // --- C: chấm sai hai chiều ---
    { id: "cC1", shape: "note", at: RC(-100, -95), hidden: true, props: { size: 11, tone: "slate", title: "Bộ chấm: đạt" } },
    { id: "cC2", shape: "note", at: RC(140, -95), hidden: true, props: { size: 11, tone: "slate", title: "Bộ chấm: trượt" } },
    { id: "cR1", shape: "note", at: RC(-320, -30), hidden: true, props: { size: 11, tone: "slate", title: "Thật sự đúng" } },
    { id: "cR2", shape: "note", at: RC(-320, 55), hidden: true, props: { size: 11, tone: "slate", title: "Thật sự sai" } },
    { id: "cTP", shape: "slab", at: RC(-100, -40), hidden: true, name: "Dương tính thật", props: { w: 1.4, d: 1.4, h: 0.3, tone: "green", label: "Khớp" } },
    { id: "cFN", shape: "slab", at: RC(140, -40), hidden: true, name: "Âm tính giả", props: { w: 1.4, d: 1.4, h: 0.3, tone: "red", label: "Âm tính giả" } },
    { id: "cFP", shape: "slab", at: RC(-100, 45), hidden: true, name: "Dương tính giả", props: { w: 1.4, d: 1.4, h: 0.3, tone: "red", label: "Dương tính giả" } },
    { id: "cTN", shape: "slab", at: RC(140, 45), hidden: true, name: "Âm tính thật", props: { w: 1.4, d: 1.4, h: 0.3, tone: "green", label: "Khớp" } },
    { id: "cN", shape: "note", at: RC(0, 160), hidden: true, props: { size: 12, tone: "paper", title: FN.title, lines: FN.lines } },

    // --- D: ba loại người chấm ---
    { id: "dN", shape: "note", at: RD(0, 150), hidden: true, props: { size: 12, tone: "paper", title: GRADER.code.title, lines: GRADER.code.lines } },

    // --- E: G-Eval ---
    { id: "eC", shape: "doc", at: RE(-300, 0), hidden: true, name: "Tiêu chí", props: { tone: "paper", label: "Tiêu chí" }, info: "Ví dụ trên slide: độ mạch lạc của bản tóm tắt, thang 1–5." },
    { id: "eL", shape: "chip", at: RE(-180, 0), hidden: true, name: "GPT-4", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "GPT-4" } },
    { id: "eSt", shape: "doc", at: RE(-60, 0), hidden: true, name: "Các bước chấm", props: { tone: "indigo", label: "Các bước chấm" }, info: "GPT-4 tự viết các bước chấm (auto CoT) trước khi cho điểm." },
    { id: "eT", shape: "note", at: RE(110, -110), hidden: true, props: { size: 11, tone: "slate", title: "Xác suất mỗi điểm (đọc gần đúng)" } },
    { id: "eB", shape: "bars", at: RE(110, 10), hidden: true, name: "Xác suất của từng điểm 1–5", props: { values: [0.18, 0.22, 0.47, 0.09, 0.04], labels: ["1", "2", "3", "4", "5"], max: 0.5, maxH: 1.8, gap: 0.8, bw: 0.5, highlight: 2, hlTone: "violet" }, info: "Chiều cao cột đọc gần đúng từ hình trên slide; điểm có xác suất cao nhất là 3." },
    { id: "eW", shape: "box", at: RE(290, 0), hidden: true, name: "Điểm có trọng số", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "2,59", topSize: 12, label: "Điểm cuối" } },
    { id: "eN", shape: "note", at: RE(0, 160), hidden: true, props: { size: 12, tone: "paper", title: "G-Eval: điểm = Σ xác suất × điểm", lines: ["Hình trên slide: đỉnh ở 3, điểm có trọng số 2,59", "SummEval: Spearman trung bình 0,514; ROUGE-1 chỉ 0,192", "Cảnh báo sớm: có thể ưu ái văn bản do LLM viết"] } },

    // --- F: học từ sở thích của người ---
    { id: "fPol", shape: "chip", at: RF(-300, 0), hidden: true, name: "Policy", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Policy" } },
    { id: "fAB", shape: "doc", at: RF(-165, 0), hidden: true, name: "Hai bản tóm tắt", props: { tone: "paper", label: "A và B" } },
    { id: "fH", shape: "person", at: RF(-35, 0), hidden: true, name: "Người so sánh", props: { tone: "indigo", label: "Người chọn" } },
    { id: "fRM", shape: "box", at: RF(100, 0), hidden: true, name: "Mô hình thưởng", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "r", topSize: 14, label: "Mô hình thưởng" } },
    { id: "fS", shape: "slab", at: RF(280, 0), hidden: true, name: "Điểm đánh giá", props: { w: 1.2, d: 1.2, h: 0.3, tone: "green", label: "Điểm" } },
    { id: "fN", shape: "note", at: RF(0, 155), hidden: true, props: { size: 12, tone: "paper", title: "Cùng một bộ chấm: để huấn luyện hoặc để đánh giá", lines: ["InstructGPT 1,3B được ưa hơn GPT-3 175B (lớn gấp 100 lần)", "MT-Bench: GPT-4 khớp người hơn 80%, ngang mức người khớp người"] } },

    // --- G: chấm điểm hay so cặp ---
    { id: "gQ", shape: "doc", at: RG(-320, 0), hidden: true, name: "Đề bài", props: { tone: "paper", label: "Đề bài" }, info: "“Giải thích vì sao bầu trời màu xanh cho một em bé 10 tuổi.”" },
    { id: "gA", shape: "doc", at: RG(-170, -45), hidden: true, name: "Trả lời A", props: { tone: "indigo", label: "A" } },
    { id: "gB", shape: "doc", at: RG(-170, 55), hidden: true, name: "Trả lời B", props: { tone: "amber", label: "B" } },
    { id: "gJ", shape: "person", at: RG(0, 0), hidden: true, name: "LM chấm", props: { tone: "violet", label: "LM chấm" } },
    { id: "gSA", shape: "slab", at: RG(170, -45), hidden: true, name: "Điểm của A", props: { w: 1.1, d: 1.1, h: 0.3, tone: "indigo", label: "A: 4/5" } },
    { id: "gSB", shape: "slab", at: RG(170, 55), hidden: true, name: "Điểm của B", props: { w: 1.1, d: 1.1, h: 0.3, tone: "amber", label: "B: 4/5" } },
    { id: "gW", shape: "slab", at: RG(220, 5), hidden: true, name: "Câu tốt hơn", props: { w: 1.3, d: 1.3, h: 0.3, tone: "green", label: "B tốt hơn" } },
    { id: "gN", shape: "note", at: RG(-20, 160), hidden: true, props: { size: 12, tone: "paper", title: MODE.diem.title, lines: ANSWERS } },

    // --- H: thiên kiến vị trí ---
    { id: "hA", shape: "doc", at: RH(-330, -45), hidden: true, name: "Câu trả lời 1", props: { tone: "indigo", label: "Câu 1" } },
    { id: "hB", shape: "doc", at: RH(-330, 55), hidden: true, name: "Câu trả lời 2", props: { tone: "amber", label: "Câu 2" } },
    { id: "hJ", shape: "person", at: RH(-180, 5), hidden: true, name: "LM chấm", props: { tone: "violet", label: "LM chấm" } },
    { id: "hT", shape: "note", at: RH(100, -115), hidden: true, props: { size: 11, tone: "slate", title: "MT-Bench, prompt mặc định (%)" } },
    { id: "hBar", shape: "bars", at: RH(100, 10), hidden: true, name: "Kết quả khi đổi chỗ hai câu trả lời", props: { values: JUDGE.claude.v, labels: ["Nhất quán", "Thiên câu đầu", "Thiên câu sau"], max: 100, maxH: 2.0, gap: 1.6, bw: 0.55, showValues: true, highlight: 1, hlTone: "red", format: pct }, info: "Nhất quán = cùng kết quả sau khi đổi chỗ hai câu trả lời." },
    { id: "hN", shape: "note", at: RH(-40, 165), hidden: true, props: { size: 12, tone: "paper", title: JUDGE.claude.title, lines: JUDGE.claude.lines } },

    // --- I: thiên kiến độ dài ---
    { id: "iM", shape: "chip", at: RI(-320, 0), hidden: true, name: "Mô hình được chấm", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "gpt4_1106" }, info: "gpt4_1106_preview, cũng là mô hình gốc của AlpacaEval 2.0." },
    { id: "iOut", shape: "doc", at: RI(-190, 0), hidden: true, name: "Câu trả lời", props: { tone: "amber", label: LEN.concise.out } },
    { id: "iJ", shape: "person", at: RI(-60, 0), hidden: true, name: "LM chấm", props: { tone: "slate", label: "LM chấm" } },
    { id: "iT", shape: "note", at: RI(150, -110), hidden: true, props: { size: 11, tone: "slate", title: "Tỉ lệ thắng (%)" } },
    { id: "iBar", shape: "bars", at: RI(150, 10), hidden: true, name: "Tỉ lệ thắng", props: { values: LEN.concise.v, labels: ["AlpacaEval", "LC AlpacaEval"], max: 70, maxH: 2.0, gap: 1.9, bw: 0.6, showValues: true, highlight: 1, hlTone: "green", format: pct } },
    { id: "iN", shape: "note", at: RI(-30, 160), hidden: true, props: { size: 12, tone: "paper", title: "LC: “nếu hai câu dài bằng nhau thì sao?”", lines: ["Hồi quy logistic: mô hình + độ dài + chỉ dẫn, rồi bỏ phần độ dài", "Tương quan Chatbot Arena 0,94 → 0,98; dễ bị lách 26% → 10%"] } },

    // --- J: chấm hành động ---
    { id: "jS1", shape: "box", at: RJ(-330, 0), hidden: true, name: "Ảnh chụp bước 1", props: { w: 0.7, d: 0.7, h: 0.35, tone: "paper", top: "1", topSize: 12 } },
    { id: "jS2", shape: "box", at: RJ(-265, 0), hidden: true, name: "Ảnh chụp bước 2", props: { w: 0.7, d: 0.7, h: 0.35, tone: "paper", top: "2", topSize: 12, label: "Ảnh chụp" } },
    { id: "jS3", shape: "box", at: RJ(-200, 0), hidden: true, name: "Ảnh chụp bước 3", props: { w: 0.7, d: 0.7, h: 0.35, tone: "paper", top: "3", topSize: 12 } },
    { id: "jV", shape: "person", at: RJ(-70, 0), hidden: true, name: "VLM chấm", props: { tone: "violet", label: "VLM chấm" } },
    { id: "jWs", shape: "server", at: RJ(130, 0), hidden: true, name: "Thư mục làm việc", props: { units: 2, w: 1.0, tone: "slate", label: "Thư mục" }, info: "src/visualize.py, results/ và lượt chạy của agent bị chấm." },
    { id: "jAJ", shape: "person", at: RJ(280, 0), hidden: true, name: "Agent chấm", props: { tone: "green", label: "Agent chấm" } },
    { id: "jN", shape: "note", at: RJ(0, 155), hidden: true, props: { size: 12, tone: "paper", title: "Chấm hành động, không chỉ lời nói", lines: ["WebVoyager: VLM đọc ảnh chụp, khớp người 85,3% (κ = 0,70)", "Agent-as-a-Judge tự đi xem thư mục: khớp chuyên gia ~90%,", "LLM-as-a-Judge chỉ ~70%"] } },

    // --- K: trung bình, pass@k, pass^k ---
    { id: "kLA", shape: "note", at: RK(-290, -70), hidden: true, props: { size: 11, tone: "slate", title: "Agent A: tung đồng xu" } },
    { id: "kLB", shape: "note", at: RK(-60, -70), hidden: true, props: { size: 11, tone: "slate", title: "Agent B: luôn hoặc không" } },
    { id: "kA", shape: "tokens", at: RK(-290, 0), hidden: true, name: "Agent A: số lần đạt mỗi tác vụ", props: taskRow(TASKS_A, "amber") },
    { id: "kB", shape: "tokens", at: RK(-60, 0), hidden: true, name: "Agent B: số lần đạt mỗi tác vụ", props: taskRow(TASKS_B, "green") },
    { id: "kT", shape: "note", at: RK(220, -115), hidden: true, props: { size: 11, tone: "slate", title: METRIC.tb.t } },
    { id: "kBar", shape: "bars", at: RK(220, 10), hidden: true, name: "Chỉ số của hai agent", props: { values: METRIC.tb.v, labels: ["Agent A", "Agent B"], max: 100, maxH: 2.0, gap: 1.8, bw: 0.6, showValues: true, highlight: 0, hlTone: "violet", format: function (v) { return v + "%"; } } },
    { id: "kN", shape: "note", at: RK(-20, 170), hidden: true, props: { size: 12, tone: "paper", title: METRIC.tb.title, lines: METRIC.tb.lines } },

    // --- S: tóm tắt ---
    { id: "s1", shape: "box", at: RS(-330, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "1", label: "Code nếu được" } },
    { id: "s2", shape: "box", at: RS(-200, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "2", label: "LM khi cần" } },
    { id: "s3", shape: "box", at: RS(-70, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "3", label: "Người có chọn lọc" } },
    { id: "s4", shape: "box", at: RS(60, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "red", top: "4", label: "Soi thiên kiến" } },
    { id: "s5", shape: "box", at: RS(195, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "5", label: "Báo k và n" } },
    { id: "s6", shape: "slab", at: RS(360, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Bài 14 · An toàn →" } },
  ];

  ATTR.forEach(function (id, i) {
    var lv = GRADER.code.v[i];
    ents.push({ id: id, shape: "box", at: RD(-300 + i * 120, 0), hidden: true, name: ATTR_LABEL[i], props: { w: 0.9, d: 0.9, h: attrH(lv), tone: LEVEL_TONE[lv], top: GRADER.code.w[i], topSize: 10, label: ATTR_LABEL[i] } });
  });

  // Chấm sai hai chiều: đầu vòng lặp là ví dụ âm tính giả, trùng với thuộc tính gốc của ghi chú
  var cActs = [
    { at: 0, set: "cN", props: FN },
    { at: 200, pulse: "cFN" },
    { at: 2800, set: "cN", props: FP },
    { at: 3000, pulse: "cFP" },
    { at: 5400, pulse: "cTP" },
  ];

  Sim.register("cs329z/llm-as-judge", {
    entities: ents,
    steps: [
      // 1 · Khâu chấm trong một benchmark
      {
        show: A,
        camera: { focus: A, pad: 0.08 },
        caption: "Đề bài, môi trường đã xong; bài này nói về khâu chấm.",
        loop: true,
        timeline: [
          { at: 200, from: "aP", to: "aAg", text: "đề bài", tone: "indigo", dur: 700 },
          { at: 1000, from: "aAg", to: "aEnv", text: "hành động", tone: "violet", dur: 600 },
          { at: 1700, from: "aEnv", to: "aAg", text: "quan sát", tone: "slate", dur: 600 },
          { at: 2400, from: "aAg", to: "aSub", text: "nộp bài", tone: "amber", dur: 800 },
          { at: 3300, from: "aSub", to: "aV", text: "chấm", tone: "green", dur: 700 },
          { at: 4000, pulse: "aV" },
          { at: 4200, from: "aV", to: "aR", tone: "green", dur: 600 },
          { at: 4800, pulse: "aR" },
        ],
      },
      // 2 · Thử tay: code chấm được không?
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "viec",
            label: "Tác vụ",
            options: [
              { value: "fact", label: "Tìm dữ kiện" },
              { value: "bug", label: "Sửa lỗi" },
              { value: "paper", label: "Viết bài" },
              { value: "show", label: "Phim hay" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = TASK[s.viec];
          api.setProps("bN", { title: o.title, lines: o.lines });
          api.highlight([TASK_ID[o.i]]);
          api.caption(o.cap);
          api.play([{ at: 200, pulse: TASK_ID[o.i] }], { loop: true });
        },
      },
      // 3 · Lỗi thường gặp: chấm sai hai chiều
      {
        hide: B,
        show: C,
        camera: { focus: C, pad: 0.08 },
        caption: "Bộ chấm lệch thì điểm bị kéo xuống hoặc thổi lên.",
        loop: true,
        timeline: cActs,
      },
      // 4 · So sánh: ba loại người chấm
      {
        hide: C,
        show: D,
        camera: { focus: D, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "nguoi",
            label: "Người chấm",
            options: [
              { value: "code", label: "Code" },
              { value: "nguoi", label: "Người" },
              { value: "lm", label: "LM chấm" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = GRADER[s.nguoi];
          ATTR.forEach(function (id, i) {
            api.setProps(id, { h: attrH(o.v[i]), tone: LEVEL_TONE[o.v[i]], top: o.w[i] });
          });
          api.setProps("dN", { title: o.title, lines: o.lines });
          api.highlight([]);
          api.caption(o.cap);
          api.play(
            ATTR.map(function (id, k) {
              return { at: 200 + k * 250, pulse: id };
            }),
            { loop: true }
          );
        },
      },
      // 5 · G-Eval: điểm có trọng số theo xác suất
      {
        hide: D,
        show: E,
        camera: { focus: E, pad: 0.08 },
        caption: "G-Eval lấy trung bình điểm theo xác suất của LM.",
        loop: true,
        timeline: [
          { at: 200, from: "eC", to: "eL", text: "tiêu chí", tone: "indigo", dur: 700 },
          { at: 1000, from: "eL", to: "eSt", text: "tự viết bước", tone: "violet", dur: 700 },
          { at: 1800, from: "eSt", to: "eB", text: "chấm 1–5", tone: "indigo", dur: 800 },
          { at: 2700, pulse: "eB" },
          { at: 2900, from: "eB", to: "eW", text: "Σ p × điểm", tone: "green", dur: 800 },
          { at: 3800, pulse: "eW" },
        ],
      },
      // 6 · Học từ sở thích của người
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        caption: "Người so sánh; mô hình thưởng học theo, rồi chấm thay.",
        loop: true,
        timeline: [
          { at: 200, from: "fPol", to: "fAB", text: "2 bản", tone: "violet", dur: 700 },
          { at: 1000, from: "fAB", to: "fH", text: "so sánh", tone: "indigo", dur: 700 },
          { at: 1800, from: "fH", to: "fRM", text: "A > B", tone: "indigo", dur: 700 },
          { at: 2600, pulse: "fRM" },
          { at: 2800, from: "fRM", to: "fPol", text: "thưởng → PPO", tone: "amber", dur: 1100 },
          { at: 4000, from: "fRM", to: "fS", text: "đánh giá", tone: "green", dur: 800 },
          { at: 4900, pulse: "fS" },
        ],
      },
      // 7 · Thử tay: chấm điểm hay so cặp
      {
        hide: F,
        show: ["gQ", "gA", "gB", "gJ", "gSA", "gSB", "gN"],
        camera: { focus: G, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "cach",
            label: "Cách hỏi",
            options: [
              { value: "diem", label: "Chấm điểm" },
              { value: "cap", label: "So cặp" },
            ],
          },
        ],
        onChange: function (s, api) {
          var pair = s.cach === "cap";
          var o = MODE[s.cach];
          api.setVisible("gSA", !pair);
          api.setVisible("gSB", !pair);
          api.setVisible("gW", pair);
          api.setProps("gN", { title: o.title, lines: ANSWERS });
          api.highlight(pair ? ["gW"] : ["gSA", "gSB"]);
          api.caption(o.cap);
          api.play(
            pair
              ? [
                  { at: 200, from: "gQ", to: "gJ", text: "đề", tone: "slate", dur: 800 },
                  { at: 300, from: "gA", to: "gJ", tone: "indigo", dur: 700 },
                  { at: 300, from: "gB", to: "gJ", text: "A và B", tone: "amber", dur: 700 },
                  { at: 1200, from: "gJ", to: "gW", text: "B ✓", tone: "green", dur: 800 },
                  { at: 2100, pulse: "gW" },
                ]
              : [
                  { at: 200, from: "gA", to: "gJ", text: "chỉ A", tone: "indigo", dur: 700 },
                  { at: 1000, from: "gJ", to: "gSA", text: "4/5", tone: "indigo", dur: 700 },
                  { at: 1800, from: "gB", to: "gJ", text: "chỉ B", tone: "amber", dur: 700 },
                  { at: 2600, from: "gJ", to: "gSB", text: "4/5", tone: "amber", dur: 700 },
                  { at: 3400, pulse: "gSA" },
                  { at: 3400, pulse: "gSB" },
                ],
            { loop: true }
          );
        },
      },
      // 8 · Thử tay: thiên kiến vị trí
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "tham",
            label: "LM chấm",
            options: [
              { value: "claude", label: "Claude-v1" },
              { value: "g35", label: "GPT-3.5" },
              { value: "g4", label: "GPT-4" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = JUDGE[s.tham];
          api.setProps("hBar", { values: o.v });
          api.setProps("hN", { title: o.title, lines: o.lines });
          api.highlight(["hBar"]);
          api.caption(o.cap);
          api.play(
            [
              { at: 200, from: "hA", to: "hJ", text: "1 rồi 2", tone: "indigo", dur: 800 },
              { at: 1200, from: "hB", to: "hJ", text: "đổi: 2 rồi 1", tone: "amber", dur: 800 },
              { at: 2200, from: "hJ", to: "hBar", text: "so hai lần", tone: "violet", dur: 900 },
              { at: 3200, pulse: "hBar" },
            ],
            { loop: true }
          );
        },
      },
      // 9 · Thử tay: thiên kiến độ dài
      {
        hide: H,
        show: I,
        camera: { focus: I, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "kieu",
            label: "Nhắc mô hình",
            options: [
              { value: "concise", label: "Ngắn gọn" },
              { value: "standard", label: "Bình thường" },
              { value: "verbose", label: "Dài dòng" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = LEN[s.kieu];
          api.setProps("iOut", { label: o.out });
          api.setProps("iBar", { values: o.v });
          api.highlight(["iBar"]);
          api.caption(o.cap);
          api.play(
            [
              { at: 200, from: "iM", to: "iOut", text: "trả lời", tone: "violet", dur: 700 },
              { at: 1000, from: "iOut", to: "iJ", text: "so với gốc", tone: "amber", dur: 700 },
              { at: 1800, from: "iJ", to: "iBar", text: "tỉ lệ thắng", tone: "slate", dur: 900 },
              { at: 2800, pulse: "iBar" },
            ],
            { loop: true }
          );
        },
      },
      // 10 · Chấm hành động: đọc ảnh chụp, hoặc tự đi xem
      {
        hide: I,
        show: J,
        camera: { focus: J, pad: 0.08 },
        caption: "Bộ chấm đọc ảnh chụp, hoặc tự vào thư mục kiểm tra.",
        loop: true,
        timeline: [
          { at: 200, pulse: "jS1" },
          { at: 500, pulse: "jS2" },
          { at: 800, pulse: "jS3" },
          { at: 1000, from: "jS3", to: "jV", text: "ảnh chụp", tone: "slate", dur: 800 },
          { at: 1900, pulse: "jV" },
          { at: 2400, from: "jAJ", to: "jWs", text: "mở, đọc, chạy", tone: "green", dur: 900 },
          { at: 3400, from: "jWs", to: "jAJ", text: "bằng chứng", tone: "slate", dur: 900 },
          { at: 4400, pulse: "jAJ" },
        ],
      },
      // 11 · Thử tay: trung bình, pass@2, pass^2
      {
        hide: J,
        show: K,
        camera: { focus: K, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "chiso",
            label: "Chỉ số",
            options: [
              { value: "tb", label: "Trung bình" },
              { value: "at", label: "pass@2" },
              { value: "hat", label: "pass^2" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = METRIC[s.chiso];
          api.setProps("kBar", { values: o.v, highlight: s.chiso === "hat" ? 1 : 0 });
          api.setProps("kT", { title: o.t });
          api.setProps("kN", { title: o.title, lines: o.lines });
          api.highlight(["kBar"]);
          api.caption(o.cap);
          api.play([{ at: 200, pulse: "kBar" }], { loop: true });
        },
      },
      // 12 · Tóm tắt
      {
        hide: K,
        show: S,
        camera: { focus: S, pad: 0.08 },
        caption: "Code nếu được, LM khi cần, người có chọn lọc.",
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
