// Cảnh bài 11 · Chọn lọc & chất lượng dữ liệu (CS329Z, bài giảng 12)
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

  // ---- Bước 1: phễu dữ liệu ----
  var FUN = ["aF1", "aF2", "aF3", "aF4", "aF5", "aF6"];
  var FUN_LABEL = ["Tác vụ ứng viên", "Hợp lệ", "Học được", "Lượt chạy", "Lượt giữ lại", "Trộn huấn luyện"];
  var FUN_W = [1.8, 1.6, 1.4, 1.2, 1.0, 0.8];

  // ---- Bước 3: sáu container (CodeMidas). 2 lần chạy mã khởi đầu phải trượt, 4 lần chạy lời giải mẫu phải đạt ----
  var BOX6 = ["cC1", "cC2", "cC3", "cC4", "cC5", "cC6"];
  var BOX6_X = [-250, -180, -60, 10, 80, 150];
  var CHECK = {
    tot: { res: [false, false, true, true, true, true], keep: true, title: "Tác vụ tốt → giữ", lines: ["Mã khởi đầu trượt cả 2 lần, lời giải mẫu đạt cả 4 lần", "Sáu lần chạy đều đúng như mong đợi"], cap: "Cả sáu lần chạy đúng như mong đợi: giữ tác vụ." },
    long: { res: [true, true, true, true, true, true], keep: false, bad: [0, 1], title: "Test lỏng → bỏ", lines: ["Mã khởi đầu chưa sửa gì mà vẫn đạt test", "Test không kiểm được việc tác vụ yêu cầu"], cap: "Chưa sửa mà đã đạt: test không kiểm gì, bỏ tác vụ." },
    chap: { res: [false, false, true, true, false, true], keep: false, bad: [4], title: "Test chập chờn → bỏ", lines: ["Lời giải mẫu trượt 1 trong 4 lần chạy", "Phần thưởng sẽ ngẫu nhiên, không đáng tin"], cap: "Lời giải đúng mà lúc đạt lúc trượt: bỏ tác vụ." },
  };

  // ---- Bước 4: một đề, 8 lượt chạy (DAPO) ----
  var ROLL = ["dR1", "dR2", "dR3", "dR4", "dR5", "dR6", "dR7", "dR8"];
  var GROUP = {
    lan: { r: [1, 0, 1, 1, 0, 0, 1, 0], keep: true, line: "Trung bình 0,5, độ lệch 0,5 → lợi thế +1 hoặc −1: học được", cap: "Thưởng lẫn lộn: có lượt hơn, lượt kém, nên học được." },
    dung: { r: [1, 1, 1, 1, 1, 1, 1, 1], keep: false, line: "Mọi lượt bằng trung bình → lợi thế 0: không có gradient", cap: "Đúng hết: không lượt nào hơn lượt nào, không học được gì." },
    sai: { r: [0, 0, 0, 0, 0, 0, 0, 0], keep: false, line: "Sai hết cũng vậy → lợi thế 0: không có gradient", cap: "Sai hết: cũng không có tín hiệu, bỏ và lấy mẫu đề khác." },
  };

  // ---- Bước 6: lượt chạy nào đáng bắt chước ----
  var TRAJ = {
    gian: { id: "fG", to: "fX", pkt: "loại", tone: "red", title: "Verification Horizon: soát cách agent đạt", lines: ["7 kiểu đi tắt, ví dụ đọc lịch sử git, sửa pytest.ini, thêm xfail", "Lấy bản vá có sẵn: 4,32% lượt chạy, 72,34% số đó đạt"], cap: "Lượt đạt nhờ gian lận: phải soát cách nó đạt rồi loại." },
    cau: { id: "fC", to: "fS", pkt: "giữ đoạn tốt", tone: "amber", title: "SWE-Prime: chọn theo chất lượng quá trình", lines: ["Lượt đạt vẫn có bước vô ích, thừa hoặc rủi ro", "Giữ 10% lượt tốt nhất thắng dùng hết; chấm từng đoạn 20 bước"], cap: "Lượt đạt mà cẩu thả: chỉ giữ lượt và đoạn tốt." },
    nhan: { id: "fN2", to: "fS", pkt: "giữ + nhãn", tone: "slate", title: "NAT: giữ lượt trượt, gắn nhãn thất bại", lines: ["Lượt trượt vẫn có phần đúng, lẫn với lỗi", "Nhãn ở đầu hoặc cuối cho mô hình biết lượt nào đạt"], cap: "Lượt trượt vẫn dạy được, nếu được gắn nhãn." },
    buoc: { id: "fB", to: "fS", pkt: "giữ bước tốt", tone: "green", title: "EEF: cứu bước tốt từ lượt trượt của chuyên gia", lines: ["Từ các trạng thái giữa chừng, cho agent tự chạy thử", "Bước dẫn tới trạng thái tốt được giữ lại"], cap: "Lượt chuyên gia trượt vẫn có bước tốt đáng cứu." },
  };

  // ---- Bước 7: giám sát lượt chạy (trung bình 3 bản SWE-bench) ----
  var MON = {
    khong: { v: [37.76, 28.57, 40.22], title: "Không giám sát", lines: ["Tỉ lệ đạt vẫn tăng, nhưng nhiều lượt đạt nhờ đi tắt", "Thử lách 37,76% · lách được 28,57% · đạt sạch 40,22%"], cap: "Không giám sát: điểm đạt cao, nhưng nhiều điểm là lách." },
    co: { v: [1.31, 0.56, 60.53], title: "Có giám sát lượt chạy", lines: ["Bộ giám sát bắt các kiểu đi tắt, tính là trượt", "Thử lách 1,31% · lách được 0,56% · đạt sạch 60,53%"], cap: "Có giám sát: gần như hết lách, điểm sạch tăng." },
  };

  // ---- Bước 9: Orchard, SWE-bench Verified chỉ SFT (%) ----
  var ORCH_LABEL = ["Ngẫu nhiên", "Đa repo", "Dồn repo", "Nhiều tệp", "Diff lớn", "Kết hợp"];
  var ORCH = {
    n512: { v: [45.8, 44.0, 47.9, 47.5, 49.5, 48.1], title: "512 lượt chạy: thấp nhất 44,0 · cao nhất 49,5", cap: "512 lượt chạy: sáu cách chọn chênh nhau 5,5 điểm." },
    n1024: { v: [50.3, 49.0, 51.3, 51.6, 52.2, 52.1], title: "1.024 lượt chạy: thấp nhất 49,0 · cao nhất 52,2", cap: "Gấp đôi dữ liệu: cả sáu cách cùng tăng." },
    n2048: { v: [52.8, 52.2, 53.4, 54.2, 52.9, 53.7], title: "2.048 lượt chạy: thấp nhất 52,2 · cao nhất 54,2", cap: "2.048 lượt chạy: cách tệ nhất vẫn hơn cách tốt nhất ở 512." },
  };
  var ORCH_BOX = ["iO1", "iO2", "iO3", "iO4", "iO5", "iO6"];
  function orchH(v) {
    return Math.round((0.3 + (v - 40) * 0.1) * 100) / 100;
  }

  // ---- Bước 11: cùng 700 lượt chạy, rút từ N repo (SWE-smith) ----
  var REPO = {
    r5: { i: 0, n: 5, v: "10,3" },
    r25: { i: 1, n: 25, v: "11,5" },
    r50: { i: 2, n: 50, v: "12,9" },
    r100: { i: 3, n: 100, v: "15,1" },
  };
  function repoDots(n) {
    var pts = [];
    var cols = 10;
    for (var k = 0; k < n; k++) {
      var c = k % cols,
        r = Math.floor(k / cols);
      pts.push([-1.35 + c * 0.3, -1.35 + r * 0.3]);
    }
    return pts;
  }

  var A = ["aN", "aT1", "aT2", "aT3"].concat(FUN);
  var B = ["bL1", "bL2", "bL3", "bL4", "bB", "bN"];
  var C = ["cT", "cG1", "cG2", "cV", "cN"].concat(BOX6);
  var D = ["dP", "dK", "dN"].concat(ROLL);
  var E = ["eW", "eAct", "eOrm", "eFail", "eNew", "eBuf", "eN"];
  var F = ["fG", "fC", "fN2", "fB", "fP1", "fP2", "fS", "fX", "fN"];
  var G = ["gAg", "gM", "gV", "gB", "gN"];
  var H = ["hS0", "hS1", "hS2", "hS3", "hEnd", "hR0", "hR1", "hR2", "hR3", "hB", "hN"];
  var I = ["iTop", "iN"].concat(ORCH_BOX);
  var J = ["jT1", "jT2", "jB1", "jB2", "jN"];
  var K = ["kD", "kR", "kM", "kB", "kN"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  var ents = [
    // --- A: tạo rẻ, chọn khó ---
    { id: "aT1", shape: "note", at: RA(-180, 80), hidden: true, props: { size: 11, tone: "indigo", title: "chọn tác vụ" } },
    { id: "aT2", shape: "note", at: RA(120, 80), hidden: true, props: { size: 11, tone: "violet", title: "chọn lượt chạy" } },
    { id: "aT3", shape: "note", at: RA(300, 80), hidden: true, props: { size: 11, tone: "pink", title: "nhiều hay tốt" } },
    { id: "aN", shape: "note", at: RA(0, 205), hidden: true, props: { size: 12, tone: "paper", title: "Ba cách dữ liệu hỏng", lines: ["Sai tín hiệu: bộ chấm hỏng, lượt đạt nhờ lách", "Không tín hiệu: tác vụ quá dễ hoặc quá khó", "Tín hiệu trùng: thêm nữa vẫn là cái cũ"] } },

    // --- B: vòng chọn tác vụ + SWE-bench Verified ---
    { id: "bL1", shape: "box", at: RB(-330, 0), hidden: true, name: "Lọc tác vụ hỏng", props: { w: 0.9, d: 0.9, h: 0.5, tone: "red", top: "1", topSize: 14, label: "Lọc tác vụ hỏng" } },
    { id: "bL2", shape: "box", at: RB(-200, -60), hidden: true, name: "Chạy để kiểm tra", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "2", topSize: 14, label: "Chạy để kiểm" } },
    { id: "bL3", shape: "box", at: RB(-70, 0), hidden: true, name: "Giữ tác vụ vừa sức", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "3", topSize: 14, label: "Giữ vừa sức" } },
    { id: "bL4", shape: "box", at: RB(-200, 60), hidden: true, name: "Chọn lại khi mô hình tiến bộ", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "4", topSize: 14, label: "Chọn lại" } },
    { id: "bB", shape: "bars", at: RB(170, 10), hidden: true, name: "SWE-bench Verified: % mẫu bị gắn cờ", props: { values: [38.3, 61.1, 68.3], labels: ["Đề mơ hồ", "Test bất công", "Bị loại"], max: 80, maxH: 2.0, gap: 2.4, bw: 0.55, showValues: true, highlight: 2, hlTone: "red", format: function (v) { return vn(v, 1) + "%"; } }, info: "1.699 mẫu SWE-bench, mỗi mẫu 3 người chấm, lấy mức nặng nhất." },
    { id: "bN", shape: "note", at: RB(-60, 195), hidden: true, props: { size: 12, tone: "paper", title: "SWE-bench Verified", lines: ["93 lập trình viên chấm 1.699 mẫu, mỗi mẫu 3 người", "GPT-4o: 16% trên SWE-bench gốc → 33,2% trên bản đã lọc"] } },

    // --- C: sáu container ---
    { id: "cT", shape: "doc", at: RC(-390, 0), hidden: true, name: "Tác vụ", props: { tone: "paper", label: "Tác vụ" } },
    { id: "cG1", shape: "note", at: RC(-215, 75), hidden: true, props: { size: 11, tone: "red", title: "mã khởi đầu · phải trượt ×2" } },
    { id: "cG2", shape: "note", at: RC(45, 75), hidden: true, props: { size: 11, tone: "green", title: "lời giải mẫu · phải đạt ×4" } },
    { id: "cV", shape: "box", at: RC(310, 0), hidden: true, name: "Kết luận", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "✓", topSize: 14, label: "Kết luận" } },
    { id: "cN", shape: "note", at: RC(-40, 165), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["", ""] } },

    // --- D: một đề, tám lượt chạy ---
    { id: "dP", shape: "doc", at: RD(-360, 0), hidden: true, name: "Đề bài", props: { tone: "paper", label: "Đề bài" } },
    { id: "dK", shape: "box", at: RD(240, 0), hidden: true, name: "Lô huấn luyện", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "✓", topSize: 14, label: "Lô huấn luyện" } },
    { id: "dN", shape: "note", at: RD(-60, 165), hidden: true, props: { size: 12, tone: "paper", title: "Lợi thế = (thưởng − trung bình nhóm) / độ lệch nhóm", lines: ["", "DAPO: bỏ nhóm đúng hết hoặc sai hết, lấy mẫu tiếp cho đầy lô"] } },

    // --- E: WebRL, chọn lại tác vụ khi mô hình tiến bộ ---
    { id: "eW", shape: "box", at: RE(-330, 0), hidden: true, name: "Trang web", props: { w: 1, d: 1, h: 0.6, tone: "slate", top: "🌐", topSize: 15, label: "Trang web" } },
    { id: "eAct", shape: "chip", at: RE(-180, 0), hidden: true, name: "Agent", props: { w: 1.1, tone: "violet", label: "Agent" } },
    { id: "eOrm", shape: "box", at: RE(-20, -55), hidden: true, name: "Mô hình chấm kết quả", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "✓", topSize: 14, label: "Chấm kết quả" } },
    { id: "eFail", shape: "doc", at: RE(140, -55), hidden: true, name: "Tác vụ trượt", props: { tone: "red", label: "Tác vụ trượt" } },
    { id: "eNew", shape: "doc", at: RE(300, -55), hidden: true, name: "Tác vụ mới", props: { tone: "amber", label: "Tác vụ mới" }, info: "Sinh ra từ tác vụ agent vừa làm trượt." },
    { id: "eBuf", shape: "box", at: RE(140, 60), hidden: true, name: "Kho kinh nghiệm", props: { w: 1, d: 1, h: 0.5, tone: "green", top: "📦", topSize: 14, label: "Kho kinh nghiệm" } },
    { id: "eN", shape: "note", at: RE(-10, 200), hidden: true, props: { size: 12, tone: "paper", title: "Chọn lại khi mô hình tiến bộ", lines: ["WebRL, Llama-3.1-8B: 4,8% → 42,4% (bản 70B: 47,3%)", "OpenHands SDK: nhóm không phân hóa 44,7% → 51,4%"] } },

    // --- F: lượt chạy nào đáng bắt chước ---
    { id: "fG", shape: "box", at: RF(-310, -20), hidden: true, name: "Gian lận", props: { w: 0.9, d: 0.9, h: 0.5, tone: "red", top: "⚠", topSize: 14, label: "Gian lận" } },
    { id: "fC", shape: "box", at: RF(-180, -20), hidden: true, name: "Cẩu thả", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "~", topSize: 15, label: "Cẩu thả" } },
    { id: "fN2", shape: "box", at: RF(-50, -20), hidden: true, name: "Trượt có nhãn", props: { w: 0.9, d: 0.9, h: 0.5, tone: "slate", top: "🏷", topSize: 14, label: "Trượt có nhãn" } },
    { id: "fB", shape: "box", at: RF(80, -20), hidden: true, name: "Bước tốt", props: { w: 0.9, d: 0.9, h: 0.5, tone: "green", top: "⛏", topSize: 14, label: "Bước tốt" } },
    { id: "fP1", shape: "note", at: RF(-245, 60), hidden: true, props: { size: 11, tone: "green", title: "đạt test" } },
    { id: "fP2", shape: "note", at: RF(15, 60), hidden: true, props: { size: 11, tone: "red", title: "trượt test" } },
    { id: "fS", shape: "slab", at: RF(250, -60), hidden: true, name: "Dữ liệu SFT", props: { w: 1.4, d: 1.2, h: 0.3, tone: "paper", label: "Dữ liệu SFT" } },
    { id: "fX", shape: "box", at: RF(250, 50), hidden: true, name: "Loại", props: { w: 0.7, d: 0.7, h: 0.3, tone: "slate", top: "🗑", topSize: 12, label: "Loại" } },
    { id: "fN", shape: "note", at: RF(-60, 170), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["", ""] } },

    // --- G: giám sát lượt chạy ---
    { id: "gAg", shape: "chip", at: RG(-330, -10), hidden: true, name: "Agent", props: { w: 1.1, tone: "violet", label: "Agent" } },
    { id: "gM", shape: "box", at: RG(-180, -10), hidden: true, name: "Bộ giám sát", props: { w: 0.9, d: 0.9, h: 0.5, tone: "indigo", top: "👁", topSize: 14, label: "Bộ giám sát" }, info: "Đọc cả lượt chạy, tìm các kiểu đi tắt; lượt đi tắt bị tính là trượt." },
    { id: "gV", shape: "box", at: RG(-30, -10), hidden: true, name: "Bộ chấm", props: { w: 0.9, d: 0.9, h: 0.5, tone: "amber", top: "🧪", topSize: 14, label: "Bộ chấm" } },
    { id: "gB", shape: "bars", at: RG(180, 0), hidden: true, name: "Trung bình 3 bản SWE-bench (%)", props: { values: [37.76, 28.57, 40.22], labels: ["Thử lách", "Lách được", "Đạt sạch"], max: 65, maxH: 2.0, gap: 1.8, bw: 0.55, showValues: true, highlight: 2, hlTone: "green", format: function (v) { return vn(v, 2); } }, info: "Bảng 3 của The Verification Horizon, trung bình trên SWE-bench Verified, Multilingual và Pro." },
    { id: "gN", shape: "note", at: RG(-110, 165), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["", ""] } },

    // --- H: EEF, cứu bước tốt ---
    { id: "hEnd", shape: "box", at: RH(150, -40), hidden: true, name: "Kết quả của chuyên gia", props: { w: 0.7, d: 0.7, h: 0.3, tone: "red", top: "R=0", topSize: 10, label: "Chuyên gia trượt" } },
    { id: "hB", shape: "bars", at: RH(310, 0), hidden: true, name: "WebShop (%)", props: { values: [62, 53.6, 35.6], labels: ["EEF", "RFT", "GPT-4"], max: 70, maxH: 2.0, gap: 1.3, bw: 0.55, showValues: true, highlight: 0, hlTone: "green", format: function (v) { return vn(v, v % 1 ? 1 : 0) + "%"; } }, info: "Tỉ lệ thắng trên WebShop." },
    { id: "hN", shape: "note", at: RH(-80, 175), hidden: true, props: { size: 12, tone: "paper", title: "EEF: cứu bước tốt từ lượt trượt", lines: ["Từ mỗi trạng thái của lượt trượt, agent tự chạy thử", "Bước đưa tới trạng thái chạy được (R = 1) được giữ lại"] } },

    // --- I: Orchard ---
    { id: "iTop", shape: "note", at: RI(0, -105), hidden: true, props: { size: 11, tone: "slate", title: "SWE-bench Verified, chỉ SFT (%) · chiều cao cột tính từ 40%" } },
    { id: "iN", shape: "note", at: RI(0, 150), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["Mọi ô 2.048 đều hơn mọi ô 512 (cao nhất 49,5)", "Cách tệ nhất, 512 → 2.048 lượt: +8,2 điểm"] } },

    // --- J: ít mà chất hay nhiều ---
    { id: "jT1", shape: "note", at: RJ(-230, -140), hidden: true, props: { size: 11, tone: "slate", title: "AgencyBench (%)" } },
    { id: "jT2", shape: "note", at: RJ(200, -140), hidden: true, props: { size: 11, tone: "slate", title: "Điểm sau tinh chỉnh" } },
    { id: "jB1", shape: "bars", at: RJ(-190, 0), hidden: true, name: "AgencyBench", props: { values: [11.9, 24.1, 27.5, 45.1, 73.5], labels: ["DS-3.1", "Kimi-K2", "Qwen-3", "GLM-4.5", "LIMI"], max: 80, maxH: 2.0, gap: 1.45, bw: 0.5, showValues: true, highlight: 4, hlTone: "pink", format: function (v) { return vn(v, 1); } }, info: "LIMI huấn luyện trên 78 lượt chạy chọn tay." },
    { id: "jB2", shape: "bars", at: RJ(200, 10), hidden: true, name: "Lọc hay đầy đủ", props: { values: [21.61, 23.52, 24.75], labels: ["Ngẫu nhiên", "Đã lọc", "Đầy đủ"], max: 28, maxH: 2.0, gap: 1.9, bw: 0.55, showValues: true, highlight: 2, hlTone: "green", format: function (v) { return vn(v, 2); } }, info: "Ngẫu nhiên 9.139, đã lọc 9.139, đầy đủ 19.050 mẫu (The Verification Horizon, bảng 10)." },
    { id: "jN", shape: "note", at: RJ(0, 200), hidden: true, props: { size: 12, tone: "paper", title: "Ít mà chất, hay nhiều?", lines: ["LIMI: 78 lượt chạy → 73,5%; mô hình học 10.000 mẫu → 47,8%", "Lưu ý: AgencyBench chỉ có 10 tác vụ, chung nhiều tác giả với LIMI", "Lọc thắng ngẫu nhiên cùng cỡ, nhưng bộ đầy đủ lớn hơn thắng cả hai"] } },

    // --- K: đa dạng ---
    { id: "kD", shape: "doc", at: RK(-340, 0), hidden: true, name: "700 lượt chạy", props: { tone: "paper", label: "700 lượt chạy" } },
    { id: "kR", shape: "dots", at: RK(-170, 0), hidden: true, name: "Repo", props: { size: [3.2, 3.2], tone: "indigo", points: repoDots(100), label: "100 repo" } },
    { id: "kM", shape: "chip", at: RK(10, 0), hidden: true, name: "Mô hình được tinh chỉnh", props: { w: 1.1, tone: "violet", label: "Tinh chỉnh" } },
    { id: "kB", shape: "bars", at: RK(200, 10), hidden: true, name: "% giải được", props: { values: [10.3, 11.5, 12.9, 15.1], labels: ["5", "25", "50", "100"], max: 16, maxH: 2.0, gap: 1.25, bw: 0.5, showValues: true, highlight: 3, hlTone: "green", format: function (v) { return vn(v, 1); } }, info: "SWE-smith: cùng 700 lượt chạy, rút từ 5 tới 100 repo." },
    { id: "kN", shape: "note", at: RK(-60, 175), hidden: true, props: { size: 12, tone: "paper", title: "", lines: ["Tăng gần như theo log của số repo", "AgentRefine: môi trường đa dạng + học tự sửa lỗi mới tổng quát"] } },

    // --- S: tóm tắt (danh sách kiểm của bài giảng) ---
    { id: "s1", shape: "box", at: RS(-310, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "red", top: "1", label: "Kiểm tác vụ" } },
    { id: "s2", shape: "box", at: RS(-180, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "amber", top: "2", label: "Lọc độ khó" } },
    { id: "s3", shape: "box", at: RS(-50, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "3", label: "Soát lượt đạt" } },
    { id: "s4", shape: "box", at: RS(80, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "slate", top: "4", label: "Giữ lượt trượt" } },
    { id: "s5", shape: "box", at: RS(215, 0), hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "green", top: "5", label: "Nguồn đa dạng" } },
    { id: "s6", shape: "slab", at: RS(370, 0), hidden: true, props: { w: 1.8, d: 1.8, h: 0.3, tone: "paper", label: "Bài 12 · Đánh giá →" } },
  ];

  FUN.forEach(function (id, i) {
    ents.push({ id: id, shape: "slab", at: RA(-300 + i * 120, -10), hidden: true, name: FUN_LABEL[i], props: { w: FUN_W[i], d: FUN_W[i], h: 0.3, tone: i === 5 ? "pink" : i >= 3 ? "violet" : "indigo", label: FUN_LABEL[i] } });
  });
  BOX6.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RC(BOX6_X[i], 0), hidden: true, props: { w: 0.6, d: 0.6, h: 0.45, tone: "paper", top: "?", topSize: 12 } });
  });
  ROLL.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RD(-250 + i * 52, 0), hidden: true, props: { w: 0.55, d: 0.55, h: 0.3, tone: "paper", top: "1", topSize: 12, label: "+1" } });
  });
  ["hS0", "hS1", "hS2", "hS3"].forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RH(-330 + i * 120, -40), hidden: true, name: "Trạng thái của chuyên gia", props: { w: 0.6, d: 0.6, h: 0.35, tone: "paper", label: ["s(0)", "s(l)", "s(2l)", "s(3l)"][i] } });
    ents.push({ id: "hR" + i, shape: "box", at: RH(-330 + i * 120, 70), hidden: true, name: "Agent tự chạy thử", props: { w: 0.55, d: 0.55, h: 0.25, tone: "paper", top: "?", topSize: 11 } });
  });
  ORCH_BOX.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RI(-225 + i * 90, 0), hidden: true, name: ORCH_LABEL[i], props: { w: 0.7, d: 0.7, h: orchH(54.2), tone: "paper", top: "", topSize: 11, label: ORCH_LABEL[i] } });
  });

  // EEF: kết quả chạy thử từ từng trạng thái (theo hình trên slide)
  var EEF_R = [0, 1, 0, 1];
  var hReset = EEF_R.map(function (r, i) {
    return { at: 0, set: ["hR0", "hR1", "hR2", "hR3"][i], props: { tone: "paper", top: "?" } };
  });

  Sim.register("cs329z/chon-loc-du-lieu", {
    entities: ents,
    steps: [
      // 1 · Tạo rẻ, chọn khó
      {
        show: A,
        camera: { focus: A, pad: 0.08 },
        caption: "Tạo tác vụ và lượt chạy giờ đã rẻ; khó là chọn giữ lại cái gì.",
        loop: true,
        timeline: [
          { at: 200, from: "aF1", to: "aF2", text: "kiểm", tone: "indigo", dur: 700 },
          { at: 1000, from: "aF2", to: "aF3", text: "lọc độ khó", tone: "indigo", dur: 700 },
          { at: 1800, from: "aF3", to: "aF4", text: "chạy", tone: "violet", dur: 700 },
          { at: 2600, from: "aF4", to: "aF5", text: "soát", tone: "violet", dur: 700 },
          { at: 3400, from: "aF5", to: "aF6", text: "trộn", tone: "pink", dur: 700 },
          { at: 4200, pulse: "aF6" },
        ],
      },
      // 2 · Vòng chọn tác vụ, bước 1: lọc tác vụ hỏng
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        caption: "Chọn tác vụ là một vòng bốn bước; bước 1 là bỏ tác vụ hỏng.",
        loop: true,
        timeline: [
          { at: 200, pulse: "bL1" },
          { at: 400, from: "bL1", to: "bL2", tone: "red", dur: 700 },
          { at: 1200, from: "bL2", to: "bL3", tone: "amber", dur: 700 },
          { at: 2000, from: "bL3", to: "bL4", tone: "green", dur: 700 },
          { at: 2800, from: "bL4", to: "bL1", text: "lặp lại", tone: "indigo", dur: 700 },
          { at: 3600, pulse: "bB" },
        ],
      },
      // 3 · Thử tay: chạy để kiểm tra (sáu container)
      {
        hide: B,
        show: C,
        camera: { focus: C, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "tv",
            label: "Tác vụ",
            options: [
              { value: "tot", label: "Tác vụ tốt" },
              { value: "long", label: "Test lỏng" },
              { value: "chap", label: "Test chập chờn" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = CHECK[s.tv];
          BOX6.forEach(function (id) {
            api.setProps(id, { tone: "paper", top: "?" });
          });
          api.setProps("cV", { tone: "paper", top: "?" });
          api.setProps("cN", { title: o.title, lines: o.lines });
          api.highlight((o.bad || []).map(function (i) {
            return BOX6[i];
          }));
          api.caption(o.cap);
          var acts = [];
          BOX6.forEach(function (id, i) {
            acts.push({ at: 0, set: id, props: { tone: "paper", top: "?" } });
            acts.push({ at: 200 + i * 250, from: "cT", to: id, tone: i < 2 ? "red" : "green", dur: 600 });
            acts.push({ at: 1000 + i * 250, set: id, props: { tone: o.res[i] ? "green" : "red", top: o.res[i] ? "✓" : "✗" } });
          });
          acts.push({ at: 0, set: "cV", props: { tone: "paper", top: "?" } });
          acts.push({ at: 2700, from: BOX6[5], to: "cV", text: o.keep ? "giữ" : "bỏ", tone: o.keep ? "green" : "red", dur: 800 });
          acts.push({ at: 3600, set: "cV", props: { tone: o.keep ? "green" : "red", top: o.keep ? "✓" : "✗" } });
          acts.push({ at: 3600, pulse: "cV" });
          api.play(acts, { loop: true });
        },
      },
      // 4 · Thử tay: giữ đề vừa sức (DAPO)
      {
        hide: C,
        show: D,
        camera: { focus: D, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "nhom",
            label: "Nhóm 8 lượt",
            options: [
              { value: "lan", label: "Lẫn lộn" },
              { value: "dung", label: "Đúng hết" },
              { value: "sai", label: "Sai hết" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = GROUP[s.nhom];
          ROLL.forEach(function (id, i) {
            var r = o.r[i];
            api.setProps(id, { tone: r ? "green" : "slate", top: String(r), label: o.keep ? (r ? "+1" : "−1") : "0" });
          });
          api.setProps("dK", { tone: o.keep ? "green" : "red", top: o.keep ? "✓" : "✗" });
          api.setProps("dN", { lines: [o.line, "DAPO: bỏ nhóm đúng hết hoặc sai hết, lấy mẫu tiếp cho đầy lô"] });
          api.highlight(["dK"]);
          api.caption(o.cap);
          var acts = [{ at: 200, pulse: "dP" }];
          ROLL.forEach(function (id, i) {
            acts.push({ at: 300 + i * 120, from: "dP", to: id, tone: "slate", dur: 600 });
          });
          acts.push({ at: 1700, from: ROLL[7], to: "dK", text: o.keep ? "giữ vào lô" : "bỏ, lấy đề khác", tone: o.keep ? "green" : "red", dur: 900 });
          acts.push({ at: 2700, pulse: "dK" });
          api.play(acts, { loop: true });
        },
      },
      // 5 · Chọn lại khi mô hình tiến bộ (WebRL)
      {
        hide: D,
        show: E,
        camera: { focus: E, pad: 0.08 },
        caption: "Tác vụ trượt sinh ra tác vụ mới cho vòng sau.",
        loop: true,
        timeline: [
          { at: 200, from: "eAct", to: "eW", text: "thao tác", tone: "violet", dur: 700 },
          { at: 1000, from: "eW", to: "eAct", text: "trang mới", tone: "slate", dur: 700 },
          { at: 1800, from: "eAct", to: "eOrm", text: "lượt chạy", tone: "violet", dur: 800 },
          { at: 2700, pulse: "eOrm" },
          { at: 2900, from: "eOrm", to: "eFail", text: "trượt", tone: "red", dur: 700 },
          { at: 2900, from: "eOrm", to: "eBuf", text: "đạt", tone: "green", dur: 700 },
          { at: 3700, from: "eFail", to: "eNew", text: "sinh đề mới", tone: "amber", dur: 800 },
          { at: 4600, from: "eNew", to: "eAct", text: "đề mới", tone: "amber", dur: 1000 },
          { at: 4600, from: "eBuf", to: "eAct", text: "cập nhật + KL", tone: "green", dur: 1000 },
          { at: 5700, pulse: "eAct" },
        ],
      },
      // 6 · Thử tay: lượt chạy nào đáng bắt chước
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "luot",
            label: "Lượt chạy",
            options: [
              { value: "gian", label: "Gian lận" },
              { value: "cau", label: "Cẩu thả" },
              { value: "nhan", label: "Có nhãn" },
              { value: "buoc", label: "Bước tốt" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = TRAJ[s.luot];
          api.setProps("fN", { title: o.title, lines: o.lines });
          api.highlight([o.id]);
          api.caption(o.cap);
          api.play(
            [
              { at: 200, pulse: o.id },
              { at: 400, from: o.id, to: o.to, text: o.pkt, tone: o.tone, dur: 1000 },
              { at: 1500, pulse: o.to },
            ],
            { loop: true }
          );
        },
      },
      // 7 · Thử tay: giám sát lượt chạy
      {
        hide: F,
        show: ["gAg", "gV", "gB", "gN"],
        camera: { focus: G, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "gs",
            label: "Huấn luyện RL",
            options: [
              { value: "khong", label: "Không giám sát" },
              { value: "co", label: "Có giám sát" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = MON[s.gs];
          var mon = s.gs === "co";
          api.setVisible("gM", mon);
          api.setProps("gB", { values: o.v });
          api.setProps("gN", { title: o.title, lines: o.lines });
          api.highlight(mon ? ["gM"] : ["gV"]);
          api.caption(o.cap);
          api.play(
            mon
              ? [
                  { at: 200, from: "gAg", to: "gM", text: "lượt chạy", tone: "violet", dur: 800 },
                  { at: 1100, pulse: "gM" },
                  { at: 1300, from: "gM", to: "gAg", text: "đi tắt → tính trượt", tone: "red", dur: 900 },
                  { at: 2400, from: "gAg", to: "gV", text: "bản vá sạch", tone: "green", dur: 1000 },
                  { at: 3500, pulse: "gB" },
                ]
              : [
                  { at: 200, from: "gAg", to: "gV", text: "git log -S …", tone: "red", dur: 1000 },
                  { at: 1300, pulse: "gV" },
                  { at: 1500, pulse: "gB" },
                ],
            { loop: true }
          );
        },
      },
      // 8 · So sánh: cứu bước tốt từ lượt trượt (EEF)
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.08 },
        caption: "Lượt trượt vẫn có đoạn tốt: giữ lại các đoạn đó.",
        loop: true,
        timeline: hReset.concat([
          { at: 200, from: "hS0", to: "hS1", text: "chuyên gia", tone: "slate", dur: 700 },
          { at: 1000, from: "hS1", to: "hS2", tone: "slate", dur: 700 },
          { at: 1800, from: "hS2", to: "hS3", tone: "slate", dur: 700 },
          { at: 2600, from: "hS3", to: "hEnd", tone: "slate", dur: 700 },
          { at: 3400, pulse: "hEnd" },
          { at: 3700, from: "hS0", to: "hR0", text: "agent chạy thử", tone: "violet", dur: 700 },
          { at: 3850, from: "hS1", to: "hR1", tone: "violet", dur: 700 },
          { at: 4000, from: "hS2", to: "hR2", tone: "violet", dur: 700 },
          { at: 4150, from: "hS3", to: "hR3", tone: "violet", dur: 700 },
          { at: 4600, set: "hR0", props: { tone: "red", top: "0" } },
          { at: 4750, set: "hR1", props: { tone: "green", top: "1" } },
          { at: 4900, set: "hR2", props: { tone: "red", top: "0" } },
          { at: 5050, set: "hR3", props: { tone: "green", top: "1" } },
          { at: 5400, pulse: "hR1" },
          { at: 5400, pulse: "hR3" },
          { at: 5800, pulse: "hB" },
        ]),
      },
      // 9 · Thử tay: nhiều dữ liệu hay chọn khéo (Orchard)
      {
        hide: H,
        show: I,
        camera: { focus: I, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "co",
            label: "Số lượt chạy",
            options: [
              { value: "n512", label: "512" },
              { value: "n1024", label: "1.024" },
              { value: "n2048", label: "2.048" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = ORCH[s.co];
          var hi = o.v.indexOf(Math.max.apply(null, o.v));
          var lo = o.v.indexOf(Math.min.apply(null, o.v));
          ORCH_BOX.forEach(function (id, i) {
            api.setProps(id, { h: orchH(o.v[i]), top: vn(o.v[i], 1), tone: i === hi ? "green" : i === lo ? "amber" : "paper" });
          });
          api.setProps("iN", { title: o.title, lines: ["Mọi ô 2.048 đều hơn mọi ô 512 (cao nhất 49,5)", "Cách tệ nhất, 512 → 2.048 lượt: +8,2 điểm"] });
          api.highlight([ORCH_BOX[hi]]);
          api.caption(o.cap);
          api.play([{ at: 300, pulse: ORCH_BOX[hi] }, { at: 800, pulse: ORCH_BOX[lo] }], { loop: true });
        },
      },
      // 10 · So sánh: ít mà chất hay nhiều
      {
        hide: I,
        show: J,
        camera: { focus: J, pad: 0.08 },
        caption: "Chọn kỹ có lợi, nhưng bộ lớn hơn vẫn thắng.",
        loop: true,
        timeline: [
          { at: 300, pulse: "jB1" },
          { at: 1500, pulse: "jB2" },
        ],
      },
      // 11 · Thử tay: đa dạng
      {
        hide: J,
        show: K,
        camera: { focus: K, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "repo",
            label: "Số repo",
            options: [
              { value: "r5", label: "5 repo" },
              { value: "r25", label: "25" },
              { value: "r50", label: "50" },
              { value: "r100", label: "100" },
            ],
          },
        ],
        onChange: function (s, api) {
          var o = REPO[s.repo];
          api.setProps("kR", { points: repoDots(o.n), label: o.n + " repo" });
          api.setProps("kB", { highlight: o.i });
          api.setProps("kN", { title: "700 lượt chạy từ " + o.n + " repo: giải được " + o.v + "%", lines: ["Tăng gần như theo log của số repo", "AgentRefine: môi trường đa dạng + học tự sửa lỗi mới tổng quát"] });
          api.highlight(["kR"]);
          api.caption("Cùng 700 lượt chạy, rút từ " + o.n + " repo: " + o.v + "% tác vụ được giải.");
          api.play(
            [
              { at: 200, from: "kD", to: "kR", text: "chia đều", tone: "slate", dur: 800 },
              { at: 1100, from: "kR", to: "kM", text: "tinh chỉnh", tone: "violet", dur: 800 },
              { at: 2000, pulse: "kB" },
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
