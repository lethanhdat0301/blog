// Cảnh bài 16 · Agent chủ động (CS329Z, bài giảng 19 "Proactive Agents")
// Số liệu lấy từ slide; số tự đặt (cổng GUMBO) được ghi "Ví dụ minh họa".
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
  function dec(v, n) {
    return v.toFixed(n).replace(".", ",");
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

  // ---- Bước 1: bị động hay chủ động (slide 6–7) ----
  var KIEU = {
    bidong: { title: "Agent bị động: giải việc sau khi nhận lệnh", lines: ["Chờ một lệnh rõ ràng; người dùng phải nói hết mọi thứ", "Mô hình về bạn rất hạn chế"], cap: "Bị động: người dùng phải tự ra lệnh." },
    chudong: { title: "Agent chủ động: tự khởi động trước khi được nhờ", lines: ["Đoán bạn cần gì, ra tay trước khi bạn hỏi", "Tự điền mục tiêu, bối cảnh, sở thích chưa nói ra"], cap: "Chủ động: agent đọc email rồi hỏi trước." },
  };

  // ---- Bước 2: mô hình người dùng qua các thời kỳ (slide 4, 9–13) ----
  var ERA_ID = ["b1", "b2", "b3", "b4", "b5", "b6"];
  var ERA = [
    { top: "1970", label: "Good Regulator", title: "1970 · Định lý Good Regulator (Conant & Ashby)", lines: ["Hệ nào điều khiển một hệ khác thì phải chứa mô hình của hệ đó", "Slide xếp nó vào mục “mô hình người dùng” những năm 1970"] },
    { top: "1979", label: "GUMS", title: "1979 · GUMS của Finin", lines: ["Cây công dụng của mô hình người dùng: hỏi gì, hỏi thế nào,", "khi nào tự đưa thông tin, nói gì và nói thế nào"] },
    { top: "1983", label: "GOMS, KLM", title: "1983 · GOMS và KLM (Card, Moran, Newell)", lines: ["Mô hình cách chuyên gia đi tới mục tiêu: phương pháp, thao tác", "KLM đếm phím bấm để đoán một việc mất bao lâu"] },
    { top: "1993", label: "Agent giao diện", title: "1993 · Agent giao diện (Maes & Kozierok)", lines: ["Học từ các hành động cũ của người dùng", "Dùng độ tin cậy để quyết khi nào gợi ý, khi nào tự làm"] },
    { top: "1999", label: "Horvitz", title: "1999 · Hệ chủ động đan xen (Horvitz)", lines: ["So lợi ích kỳ vọng của hành động và không hành động", "→ ngưỡng p*: chỉ ra tay khi p(G | E) vượt p*"] },
    { top: "2026", label: "Sản phẩm", title: "2026 · Agent cá nhân, chủ động", lines: ["Slide liệt kê OpenClaw, Computer, Gemini Spark, Siri AI,", "Grok Bot, Muse, dots, Claude Duet"] },
  ];

  // ---- Bước 3: bốn chặng, ba thành phần mới (slide 15–16) ----
  var PIPE = [
    { title: "Kích hoạt: sự kiện hoặc hẹn giờ đánh thức agent", lines: ["Thành phần được tô nổi thứ nhất (1/3)", "Không có kích hoạt thì agent chỉ chờ lệnh"] },
    { title: "Quan sát → Mô hình hóa → Dự đoán", lines: ["Quan sát người dùng; suy ra sở thích, mục tiêu, thói quen…", "rồi đoán việc người dùng sắp làm và sắp cần"] },
    { title: "Cổng lên tiếng: có nên nói, và nói lúc nào", lines: ["Thành phần được tô nổi thứ hai (2/3), đứng trước Hành động", "Hành động = quyết có giúp không, khi nào, giúp thế nào"] },
    { title: "Phản hồi: gợi ý được nhận hay bị từ chối", lines: ["Thành phần được tô nổi thứ ba (3/3): cập nhật bộ nhớ", "Lần sau mô hình về bạn đã khác"] },
  ];

  // ---- Bước 4: vòng luôn bật (slide 19–20) ----
  var LOOP = [
    { title: "Đang ngủ: không tốn token nào", lines: ["Phần lớn thời gian agent không chạy", "Hẹn giờ và hộp sự kiện chờ thay nó"] },
    { title: "1 · Một sự kiện tới", lines: ["Hẹn giờ đến hạn, hoặc một webhook gửi tới", "Sự kiện vào hộp sự kiện"] },
    { title: "2 · Một phiên bắt đầu", lines: ["Đọc trạng thái đã lưu từ các lượt trước", "Trạng thái này được giữ giữa các lượt chạy"] },
    { title: "3 · Vòng agent chạy", lines: ["Mỗi lần gọi công cụ đều bị kiểm quyền", "Có thể đặt hẹn giờ cho một lần theo dõi sau"] },
    { title: "4 · Lượt chạy ghi lại", lines: ["Ghi điều vừa học vào bộ nhớ", "Gửi người dùng một tin, hoặc không nói gì"] },
    { title: "Câu trả lời cũng là một sự kiện", lines: ["Người dùng trả lời → vào hộp sự kiện → lượt chạy mới", "Mỗi lượt ngắn, nhưng vòng không bao giờ dừng"] },
  ];

  // ---- Bước 5: ba thiết kế agent luôn bật (slide 22) ----
  var TK = {
    openclaw: { v: ["Tin nhắn, hẹn giờ", "File Markdown", "Skill, MCP"], title: "OpenClaw (mã nguồn mở)", lines: ["Thức dậy khi có tin nhắn hoặc tự động hóa hẹn giờ", "Nhớ trong file Markdown; làm việc qua skill và máy chủ MCP"], cap: "OpenClaw: dậy vì tin nhắn, nhớ bằng Markdown." },
    anthropic: { v: ["Sự kiện, hẹn giờ", "File bộ nhớ", "Công cụ có quyền"], title: "Anthropic (agent luôn bật)", lines: ["Thức dậy khi có sự kiện hoặc hẹn giờ", "Nhớ trong file bộ nhớ; dùng công cụ trong phạm vi được cấp"], cap: "Anthropic: dậy vì sự kiện, dùng công cụ có kiểm quyền." },
    gum: { v: ["Việc trên màn hình", "Mệnh đề + độ tin", "Gợi ý"], title: "General User Model (GUM)", lines: ["Thức dậy theo việc người dùng làm trên màn hình", "Nhớ thành mệnh đề kèm độ tin cậy; hành động bằng gợi ý"], cap: "GUM: nhìn màn hình, nhớ thành mệnh đề, đưa gợi ý." },
  };
  var TK_ID = ["e1", "e2", "e3"];
  var TK_TOP = ["⏰", "🗂", "🛠"];
  var TK_CAT = ["Thức dậy khi", "Nhớ ở", "Hành động qua"];

  // ---- Bước 6: bốn bước của GUM (slide 25) ----
  var GUM = [
    { title: "1 · Quan sát & kiểm duyệt", lines: ["Chép lại thật chi tiết các ảnh chụp màn hình", "Soát quyền riêng tư theo tính toàn vẹn ngữ cảnh: sao kê bị loại"] },
    { title: "2 · Đề xuất mệnh đề mới", lines: ["Từ tin nhắn “@diyi, slide buổi nói đâu rồi?”", "→ “Đang trì hoãn làm slide cho buổi nói”"] },
    { title: "3 · Truy xuất mệnh đề giống", lines: ["“Thích làm slide hài hước” · 0,5", "“Hào hứng được nói ở AACL” · 0,7"] },
    { title: "4 · Chỉnh sửa: bỏ qua, gộp, hoặc cập nhật", lines: ["“Thích làm slide hài hước”: độ tin lên 0,7", "Mệnh đề trùng về AACL được gộp làm một"] },
  ];

  // ---- Bước 7: cổng GUMBO (công thức slide 27; số là ví dụ minh họa) ----
  var CONF = [0.3, 0.5, 0.9];
  var G_ID = ["g1", "g2", "g3"];
  var G_NAME = ["Gợi ý A", "Gợi ý B", "Gợi ý C"];
  var CP = {
    thap: { c: 0.5, name: "Thấp" },
    vua: { c: 1, name: "Vừa" },
    cao: { c: 3, name: "Cao" },
  };
  function thresh(cfp) {
    return cfp / (1 + cfp + 1);
  }

  // ---- Bước 8: LongNAP (slide 35–37) ----
  var NAP = [
    { title: "1 · Bối cảnh: các hành động gần đây", lines: ["Đọc email, rồi đọc nhận xét về bài báo", "Mỗi sự kiện = hành động + ảnh chụp màn hình"] },
    { title: "2 · Suy luận để truy xuất", lines: ["Tìm trong bộ nhớ: “hay nhắn nhóm qua Slack”,", "“theo dõi thí nghiệm trên WanDB”"] },
    { title: "3 · Suy luận để dự đoán", lines: ["Đoán: mở WanDB, rồi nhắn nhóm chia việc", "Dự đoán được ghi lại vào bộ nhớ"] },
    { title: "4 · Chấm bằng chuyện xảy ra thật", lines: ["Thưởng có được chỉ nhờ “xem và chờ”", "Dự đoán khớp với hành động thật thì điểm cao"] },
  ];

  // ---- Bước 9: ProactiveBench (slide 43) ----
  var MH = {
    claude: { v: [97.89, 45.37, 54.63, 62.0], name: "Claude-3.5-Sonnet" },
    gpt4o: { v: [98.11, 48.15, 51.85, 64.6], name: "GPT-4o" },
    llama: { v: [98.86, 38.16, 61.84, 55.06], name: "LLaMA-3.1-8B" },
    pro: { v: [99.06, 49.76, 50.24, 66.25], name: "LLaMA-3.1-8B-Proactive" },
  };

  // ---- Bước 10: bốn ô của agent quan sát (slide 48) ----
  var Q_ID = ["j1", "j2", "j3", "j4"];
  var TINH = {
    tumo: { q: "j1", title: "Người dùng tự mở chat: Bỏ lỡ", lines: ["Người dùng cần giúp, nhưng agent đã im lặng", "Slide nối thao tác mở chat với ô này"], cap: "Cần giúp mà agent im lặng: bỏ lỡ." },
    nhan: { q: "j2", title: "Người dùng nhận gợi ý: Phát hiện đúng", lines: ["Cần giúp, và agent đã lên tiếng: bấm thích, dùng gợi ý", "Ví dụ minh họa: slide không nối tình huống này với ô nào"], cap: "Cần giúp và agent lên tiếng: đúng." },
    on: { q: "j3", title: "Người dùng đang ổn: Không lên tiếng", lines: ["Không cần giúp, và agent cũng không làm phiền", "Ví dụ minh họa: ô này đúng dù trông như không có gì"], cap: "Không cần giúp, agent im lặng: đúng." },
    gat: { q: "j4", title: "Người dùng gạt gợi ý đi: Phát hiện sai", lines: ["Không cần giúp, nhưng agent vẫn lên tiếng", "Slide nối nút không thích và nút đóng với ô này"], cap: "Không cần mà agent lên tiếng: sai." },
  };

  // ---- Bước 11: quyền riêng tư (slide 52–54) ----
  var PRIV = [
    { title: "Riêng tư theo ngữ cảnh → kiểm tra toàn vẹn ngữ cảnh", lines: ["Thông tin chỉ nên chảy theo đúng chuẩn mực của ngữ cảnh", "GUM soát từng quan sát trước khi ghi nhớ"] },
    { title: "Quan sát liên tục → thu tối thiểu, trên máy", lines: ["Màn hình, tin nhắn, lịch, vị trí đều bị nhìn", "Ghi ít nhất có thể, xử lý ngay trên máy của người dùng"] },
    { title: "Dữ liệu người ngoài → che thông tin bên thứ ba", lines: ["Tin nhắn, email của người khác cũng lọt vào", "Che phần thuộc về họ"] },
    { title: "Suy luận nhạy cảm → người dùng tự bật chủ đề nhạy cảm", lines: ["Sức khỏe, tài chính… agent có thể tự suy ra", "Chỉ dùng khi người dùng đồng ý"] },
    { title: "Tiết lộ không được hỏi → xác nhận trước khi chia sẻ", lines: ["Làm sai việc, gửi sai người", "Hỏi lại trước khi gửi gì ra ngoài"] },
    { title: "Prompt injection → cách ly nội dung không tin cậy", lines: ["Slide chỉ nêu tên rủi ro này, không mô tả thêm", "Xem lại cách tấn công này ở Bài 14"] },
  ];

  var A = ["aM", "aU", "aG", "aC", "aN"];
  var B = ["bN"].concat(ERA_ID);
  var C = ["c1", "c2", "c3", "c4", "cT", "cG", "cF", "cN"];
  var D = ["dT", "dI", "dR", "dM", "dP", "dO", "dU", "dN"];
  var E = ["eG", "eN"].concat(TK_ID);
  var F = ["fO1", "fO2", "fAu", "fPr", "fRe", "fRv", "fDb", "fN"];
  var G = ["gGate", "gU", "gTi", "gN"].concat(G_ID);
  var H = ["h1", "h2", "hL", "hMem", "h3", "h4", "hTi", "hBar", "hN"];
  var I = ["iEnv", "iAg", "iUA", "iTi", "iBar", "iN"];
  var J = ["jO", "jR1", "jR2", "jC1", "jC2", "jN"].concat(Q_ID);
  var K = ["kD1", "kD2", "kD3", "kAu", "kP", "kN"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6", "s7"];

  var ents = [
    // --- A: bị động hay chủ động ---
    { id: "aM", shape: "doc", at: RA(-320, -50), hidden: true, name: "Email từ John", props: { tone: "amber", label: "Email từ John" }, info: "Hẹn họp bàn hợp tác: 9/10, 15:00, ở Starbucks." },
    { id: "aU", shape: "person", at: RA(-320, 60), hidden: true, name: "Người dùng", props: { tone: "indigo", label: "Người dùng" } },
    { id: "aG", shape: "chip", at: RA(-110, 10), hidden: true, name: "Agent", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Agent" } },
    { id: "aC", shape: "box", at: RA(100, 10), hidden: true, name: "Lịch", props: { w: 0.95, d: 0.95, h: 0.5, tone: "green", top: "📅", topSize: 14, label: "Lịch" } },
    { id: "aN", shape: "note", at: RA(-20, 165), hidden: true, props: { size: 12, tone: "paper", title: KIEU.bidong.title, lines: KIEU.bidong.lines } },

    // --- B: mô hình người dùng qua các thời kỳ ---
    { id: "bN", shape: "note", at: RB(0, 150), hidden: true, props: { size: 12, tone: "paper", title: ERA[0].title, lines: ERA[0].lines } },

    // --- C: bốn chặng + ba thành phần mới ---
    { id: "c1", shape: "box", at: RC(-290, -40), hidden: true, name: "Quan sát (Perceive)", props: { w: 0.9, d: 0.9, h: 0.45, tone: "indigo", top: "👁", topSize: 13, label: "Quan sát" } },
    { id: "c2", shape: "box", at: RC(-140, -40), hidden: true, name: "Mô hình hóa (Model)", props: { w: 0.9, d: 0.9, h: 0.45, tone: "indigo", top: "🧠", topSize: 13, label: "Mô hình hóa" } },
    { id: "c3", shape: "box", at: RC(10, -40), hidden: true, name: "Dự đoán (Predict)", props: { w: 0.9, d: 0.9, h: 0.45, tone: "indigo", top: "🔮", topSize: 13, label: "Dự đoán" } },
    { id: "c4", shape: "box", at: RC(160, -40), hidden: true, name: "Hành động (Act)", props: { w: 0.9, d: 0.9, h: 0.45, tone: "violet", top: "✋", topSize: 13, label: "Hành động" } },
    { id: "cT", shape: "slab", at: RC(-290, 70), hidden: true, name: "Kích hoạt (Trigger)", props: { w: 1.2, d: 1.2, h: 0.25, tone: "amber", label: "Kích hoạt" } },
    { id: "cF", shape: "slab", at: RC(-140, 70), hidden: true, name: "Phản hồi (Feedback)", props: { w: 1.2, d: 1.2, h: 0.25, tone: "amber", label: "Phản hồi" } },
    { id: "cG", shape: "slab", at: RC(160, 70), hidden: true, name: "Cổng lên tiếng (Interrupt gate)", props: { w: 1.2, d: 1.2, h: 0.25, tone: "amber", label: "Cổng lên tiếng" } },
    { id: "cN", shape: "note", at: RC(-60, 175), hidden: true, props: { size: 12, tone: "paper", title: PIPE[0].title, lines: PIPE[0].lines } },

    // --- D: vòng luôn bật ---
    { id: "dT", shape: "box", at: RD(-330, -50), hidden: true, name: "Hẹn giờ", props: { w: 0.8, d: 0.8, h: 0.4, tone: "amber", top: "⏰", topSize: 13, label: "Hẹn giờ" } },
    { id: "dI", shape: "box", at: RD(-230, 30), hidden: true, name: "Hộp sự kiện", props: { w: 0.9, d: 0.9, h: 0.4, tone: "amber", top: "📥", topSize: 13, label: "Hộp sự kiện" } },
    { id: "dR", shape: "chip", at: RD(-70, 30), hidden: true, name: "Một lượt chạy (trong một phiên)", props: { w: 1.0, tone: "slate", top: "zZ", topSize: 12, label: "Lượt chạy" } },
    { id: "dM", shape: "cylinder", at: RD(-150, -80), hidden: true, name: "Bộ nhớ", props: { r: 0.45, h: 0.7, tone: "indigo", label: "Bộ nhớ" } },
    { id: "dP", shape: "box", at: RD(10, -80), hidden: true, name: "Quyền", props: { w: 0.8, d: 0.8, h: 0.4, tone: "red", top: "🔒", topSize: 13, label: "Quyền" } },
    { id: "dO", shape: "doc", at: RD(100, 30), hidden: true, name: "Hộp gửi đi", props: { tone: "paper", label: "Hộp gửi đi" } },
    { id: "dU", shape: "person", at: RD(230, 30), hidden: true, name: "Người dùng", props: { tone: "indigo", label: "Người dùng" } },
    { id: "dN", shape: "note", at: RD(-50, 170), hidden: true, props: { size: 12, tone: "paper", title: LOOP[0].title, lines: LOOP[0].lines } },

    // --- E: ba thiết kế ---
    { id: "eG", shape: "chip", at: RE(-320, 10), hidden: true, name: "Agent luôn bật", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Agent" } },
    { id: "eN", shape: "note", at: RE(-20, 160), hidden: true, props: { size: 12, tone: "paper", title: TK.openclaw.title, lines: TK.openclaw.lines } },

    // --- F: GUM ---
    { id: "fO1", shape: "doc", at: RF(-330, -50), hidden: true, name: "Tin nhắn trên màn hình", props: { tone: "paper", label: "Tin nhắn" }, info: "“@diyi, slide buổi nói đâu rồi?”" },
    { id: "fO2", shape: "doc", at: RF(-330, 60), hidden: true, name: "Sao kê ngân hàng trên màn hình", props: { tone: "red", label: "Sao kê" } },
    { id: "fAu", shape: "box", at: RF(-190, 10), hidden: true, name: "Quan sát & kiểm duyệt", props: { w: 0.85, d: 0.85, h: 0.45, tone: "red", top: "1", topSize: 13, label: "Kiểm duyệt" } },
    { id: "fPr", shape: "box", at: RF(-70, 10), hidden: true, name: "Đề xuất", props: { w: 0.85, d: 0.85, h: 0.45, tone: "violet", top: "2", topSize: 13, label: "Đề xuất" } },
    { id: "fRe", shape: "box", at: RF(50, 10), hidden: true, name: "Truy xuất", props: { w: 0.85, d: 0.85, h: 0.45, tone: "violet", top: "3", topSize: 13, label: "Truy xuất" } },
    { id: "fRv", shape: "box", at: RF(170, 10), hidden: true, name: "Chỉnh sửa", props: { w: 0.85, d: 0.85, h: 0.45, tone: "violet", top: "4", topSize: 13, label: "Chỉnh sửa" } },
    { id: "fDb", shape: "cylinder", at: RF(300, 10), hidden: true, name: "Kho mệnh đề về người dùng", props: { r: 0.5, h: 0.8, tone: "indigo", label: "GUM" } },
    { id: "fN", shape: "note", at: RF(-20, 165), hidden: true, props: { size: 12, tone: "paper", title: GUM[0].title, lines: GUM[0].lines } },

    // --- G: cổng GUMBO ---
    { id: "gGate", shape: "box", at: RG(-60, 10), hidden: true, name: "Cổng lên tiếng", props: { w: 1.0, d: 1.0, h: 0.5, tone: "amber", top: "> 0,33", topSize: 12, label: "Cổng lên tiếng" } },
    { id: "gU", shape: "person", at: RG(150, 10), hidden: true, name: "Người dùng", props: { tone: "indigo", label: "Người dùng" } },
    { id: "gTi", shape: "note", at: RG(250, -110), hidden: true, props: { size: 11, tone: "slate", title: "Ngưỡng tự suy ra: P(τ) > C_FP ÷ (B + C_FP + C_FN)" } },
    { id: "gN", shape: "note", at: RG(-20, 165), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [] } },

    // --- H: LongNAP ---
    { id: "h1", shape: "box", at: RH(-330, -40), hidden: true, name: "Hành động cũ: đọc email", props: { w: 0.8, d: 0.8, h: 0.4, tone: "slate", top: "✉", topSize: 13, label: "Đọc email" } },
    { id: "h2", shape: "box", at: RH(-330, 60), hidden: true, name: "Hành động cũ: đọc nhận xét", props: { w: 0.8, d: 0.8, h: 0.4, tone: "slate", top: "📝", topSize: 13, label: "Đọc nhận xét" } },
    { id: "hL", shape: "chip", at: RH(-200, 10), hidden: true, name: "LongNAP", props: { w: 1.0, tone: "violet", top: "NAP", topSize: 12, label: "LongNAP" } },
    { id: "hMem", shape: "cylinder", at: RH(-200, -100), hidden: true, name: "Bộ nhớ về người dùng", props: { r: 0.45, h: 0.6, tone: "indigo", label: "Bộ nhớ" } },
    { id: "h3", shape: "box", at: RH(-70, -40), hidden: true, name: "Dự đoán: mở WanDB", props: { w: 0.8, d: 0.8, h: 0.4, tone: "green", top: "📈", topSize: 13, label: "Mở WanDB" } },
    { id: "h4", shape: "box", at: RH(-70, 60), hidden: true, name: "Dự đoán: nhắn nhóm", props: { w: 0.8, d: 0.8, h: 0.4, tone: "green", top: "💬", topSize: 13, label: "Nhắn nhóm" } },
    { id: "hTi", shape: "note", at: RH(200, -115), hidden: true, props: { size: 11, tone: "slate", title: "Điểm giám khảo, mô hình Qwen VL" } },
    { id: "hBar", shape: "bars", at: RH(200, 30), hidden: true, name: "Điểm giám khảo theo cách học", props: { values: [0.37, 0.21, 0.2, 0.18], labels: ["LongNAP", "SFT", "Few-shot", "Zero-shot"], max: 0.4, maxH: 1.6, gap: 1.5, bw: 0.5, labelSize: 10, showValues: true, highlight: 0, hlTone: "violet", format: function (v) { return dec(v, 2); } } },
    { id: "hN", shape: "note", at: RH(-40, 170), hidden: true, props: { size: 12, tone: "paper", title: NAP[0].title, lines: NAP[0].lines } },

    // --- I: ProactiveBench ---
    { id: "iEnv", shape: "box", at: RI(-330, 10), hidden: true, name: "Môi trường mô phỏng", props: { w: 0.9, d: 0.9, h: 0.45, tone: "slate", top: "⚙", topSize: 13, label: "Môi trường" }, info: "Sinh sự kiện: lập trình, viết lách, đời sống hằng ngày." },
    { id: "iAg", shape: "chip", at: RI(-200, 10), hidden: true, name: "Agent chủ động", props: { w: 1.0, tone: "violet", top: "LM", topSize: 13, label: "Agent" } },
    { id: "iUA", shape: "person", at: RI(-70, 10), hidden: true, name: "Người dùng giả lập", props: { tone: "indigo", label: "Người dùng giả lập" } },
    { id: "iTi", shape: "note", at: RI(200, -115), hidden: true, props: { size: 11, tone: "slate", title: "ProactiveBench (%): " + MH.claude.name } },
    { id: "iBar", shape: "bars", at: RI(200, 30), hidden: true, name: "Kết quả trên ProactiveBench", props: { values: MH.claude.v, labels: ["Recall", "Precision", "Báo nhầm", "F1"], max: 100, maxH: 1.6, gap: 1.5, bw: 0.5, labelSize: 10, showValues: true, highlight: 2, hlTone: "red", format: function (v) { return dec(v, 2); } } },
    { id: "iN", shape: "note", at: RI(-40, 170), hidden: true, props: { size: 12, tone: "paper", title: "", lines: [] } },

    // --- J: bốn ô của agent quan sát ---
    { id: "jO", shape: "chip", at: RJ(-320, 10), hidden: true, name: "Agent quan sát (chạy trên máy)", props: { w: 1.0, tone: "violet", top: "👁", topSize: 13, label: "Quan sát" } },
    { id: "j1", shape: "slab", at: RJ(-40, -45), hidden: true, name: "Cần giúp, agent im lặng", props: { w: 1.3, d: 1.3, h: 0.25, tone: "paper", label: "Bỏ lỡ" } },
    { id: "j2", shape: "slab", at: RJ(140, -45), hidden: true, name: "Cần giúp, agent lên tiếng", props: { w: 1.3, d: 1.3, h: 0.25, tone: "paper", label: "Phát hiện đúng" } },
    { id: "j3", shape: "slab", at: RJ(-40, 65), hidden: true, name: "Không cần giúp, agent im lặng", props: { w: 1.3, d: 1.3, h: 0.25, tone: "paper", label: "Không lên tiếng" } },
    { id: "j4", shape: "slab", at: RJ(140, 65), hidden: true, name: "Không cần giúp, agent lên tiếng", props: { w: 1.3, d: 1.3, h: 0.25, tone: "paper", label: "Phát hiện sai" } },
    { id: "jC1", shape: "note", at: RJ(-40, -120), hidden: true, props: { size: 10, tone: "slate", title: "Agent im lặng" } },
    { id: "jC2", shape: "note", at: RJ(140, -120), hidden: true, props: { size: 10, tone: "slate", title: "Agent lên tiếng" } },
    { id: "jR1", shape: "note", at: RJ(285, -45), hidden: true, props: { size: 10, tone: "slate", title: "Người dùng cần giúp" } },
    { id: "jR2", shape: "note", at: RJ(285, 65), hidden: true, props: { size: 10, tone: "slate", title: "Không cần giúp" } },
    { id: "jN", shape: "note", at: RJ(-20, 170), hidden: true, props: { size: 12, tone: "paper", title: TINH.tumo.title, lines: TINH.tumo.lines } },

    // --- K: quyền riêng tư ---
    { id: "kD1", shape: "doc", at: RK(-330, -70), hidden: true, name: "Công thức làm kem", props: { tone: "green", label: "Công thức kem" } },
    { id: "kD2", shape: "doc", at: RK(-330, 15), hidden: true, name: "Sao kê ngân hàng", props: { tone: "red", label: "Sao kê" } },
    { id: "kD3", shape: "doc", at: RK(-330, 95), hidden: true, name: "Mật khẩu đăng nhập", props: { tone: "red", label: "Mật khẩu" } },
    { id: "kAu", shape: "box", at: RK(-140, 15), hidden: true, name: "Kiểm duyệt toàn vẹn ngữ cảnh", props: { w: 1.0, d: 1.0, h: 0.5, tone: "red", top: "🛡", topSize: 14, label: "Kiểm duyệt" } },
    { id: "kP", shape: "cylinder", at: RK(60, 15), hidden: true, name: "Mệnh đề được giữ", props: { r: 0.5, h: 0.7, tone: "indigo", label: "GUM" }, info: "“Người dùng xem công thức làm kem khi đang làm việc” · 0,7" },
    { id: "kN", shape: "note", at: RK(-40, 175), hidden: true, props: { size: 12, tone: "paper", title: PRIV[0].title, lines: PRIV[0].lines } },

    // --- S: tóm tắt ---
    { id: "s1", shape: "box", at: RS(-340, 0), hidden: true, props: { w: 1.15, d: 1.15, h: 0.55, tone: "slate", top: "1", label: "Vì sao bây giờ" } },
    { id: "s2", shape: "box", at: RS(-225, 0), hidden: true, props: { w: 1.15, d: 1.15, h: 0.55, tone: "indigo", top: "2", label: "Quan sát" } },
    { id: "s3", shape: "box", at: RS(-110, 0), hidden: true, props: { w: 1.15, d: 1.15, h: 0.55, tone: "indigo", top: "3", label: "Mô hình hóa" } },
    { id: "s4", shape: "box", at: RS(5, 0), hidden: true, props: { w: 1.15, d: 1.15, h: 0.55, tone: "indigo", top: "4", label: "Dự đoán" } },
    { id: "s5", shape: "box", at: RS(120, 0), hidden: true, props: { w: 1.15, d: 1.15, h: 0.55, tone: "violet", top: "5", label: "Hành động" } },
    { id: "s6", shape: "box", at: RS(235, 0), hidden: true, props: { w: 1.15, d: 1.15, h: 0.55, tone: "red", top: "6", label: "Riêng tư" } },
    { id: "s7", shape: "slab", at: RS(370, 0), hidden: true, props: { w: 1.6, d: 1.6, h: 0.3, tone: "green", label: "Xong CS329Z ✓" } },
  ];

  ERA.forEach(function (e, i) {
    ents.push({ id: ERA_ID[i], shape: "box", at: RB(-330 + i * 132, 0), hidden: true, name: e.title, props: { w: 0.85, d: 0.85, h: 0.45, tone: i < 5 ? "slate" : "violet", top: e.top, topSize: 11, label: e.label } });
  });
  TK_ID.forEach(function (id, i) {
    ents.push({ id: id, shape: "box", at: RE(-130 + i * 150, 10), hidden: true, name: TK_CAT[i], props: { w: 0.95, d: 0.95, h: 0.45, tone: "indigo", top: TK_TOP[i], topSize: 13, label: TK.openclaw.v[i] } });
  });
  G_ID.forEach(function (id, i) {
    ents.push({ id: id, shape: "chip", at: RG(-300, -75 + i * 85), hidden: true, name: G_NAME[i] + ", độ tin " + dec(CONF[i], 1), props: { w: 0.9, tone: "slate", top: dec(CONF[i], 1), topSize: 12, label: G_NAME[i] } });
  });

  // Bước 2: đi qua sáu mốc; khung đầu trùng ghi chú gốc
  var bActs = [];
  ERA.forEach(function (e, i) {
    bActs.push({ at: i * 2400, set: "bN", props: { title: e.title, lines: e.lines } });
    bActs.push({ at: i * 2400 + 150, pulse: ERA_ID[i] });
    if (i < ERA.length - 1) bActs.push({ at: i * 2400 + 1500, from: ERA_ID[i], to: ERA_ID[i + 1], tone: i < 4 ? "slate" : "violet", dur: 700 });
  });

  // Bước 3: kích hoạt → bốn chặng → cổng → phản hồi
  var cActs = [
    { at: 0, set: "cN", props: PIPE[0] },
    { at: 200, pulse: "cT" },
    { at: 600, from: "cT", to: "c1", tone: "amber", dur: 600 },
    { at: 2600, set: "cN", props: PIPE[1] },
    { at: 2700, from: "c1", to: "c2", tone: "indigo", dur: 600 },
    { at: 3400, from: "c2", to: "c3", tone: "indigo", dur: 600 },
    { at: 5200, set: "cN", props: PIPE[2] },
    { at: 5300, from: "c3", to: "cG", tone: "amber", dur: 700 },
    { at: 6100, pulse: "cG" },
    { at: 6400, from: "cG", to: "c4", tone: "violet", dur: 600 },
    { at: 7800, set: "cN", props: PIPE[3] },
    { at: 7900, from: "c4", to: "cF", tone: "amber", dur: 900 },
    { at: 8900, from: "cF", to: "c2", tone: "amber", dur: 600 },
    { at: 9600, pulse: "c2" },
  ];

  // Bước 4: một chu kỳ ngủ → chạy → ngủ
  var dActs = [
    { at: 0, set: "dN", props: LOOP[0] },
    { at: 0, set: "dR", props: { tone: "slate", top: "zZ" } },
    { at: 2000, set: "dN", props: LOOP[1] },
    { at: 2100, pulse: "dT" },
    { at: 2300, from: "dT", to: "dI", text: "đến hạn", tone: "amber", dur: 700 },
    { at: 4000, set: "dN", props: LOOP[2] },
    { at: 4000, set: "dR", props: { tone: "violet", top: "LM" } },
    { at: 4100, from: "dI", to: "dR", tone: "amber", dur: 600 },
    { at: 4800, from: "dM", to: "dR", text: "đọc", tone: "indigo", dur: 600 },
    { at: 6000, set: "dN", props: LOOP[3] },
    { at: 6100, from: "dR", to: "dP", text: "gọi công cụ", tone: "violet", dur: 600 },
    { at: 6800, pulse: "dP" },
    { at: 7100, from: "dR", to: "dT", text: "hẹn lần sau", tone: "amber", dur: 800 },
    { at: 8200, set: "dN", props: LOOP[4] },
    { at: 8300, from: "dR", to: "dM", text: "ghi", tone: "indigo", dur: 600 },
    { at: 9000, from: "dR", to: "dO", tone: "violet", dur: 600 },
    { at: 9700, from: "dO", to: "dU", tone: "slate", dur: 600 },
    { at: 10600, set: "dN", props: LOOP[5] },
    { at: 10600, set: "dR", props: { tone: "slate", top: "zZ" } },
    { at: 10700, from: "dU", to: "dI", text: "trả lời", tone: "indigo", dur: 1100 },
    { at: 11900, pulse: "dI" },
  ];

  // Bước 6: tin nhắn qua kiểm duyệt, sao kê bị chặn, rồi ba bước còn lại
  var fActs = [
    { at: 0, set: "fN", props: GUM[0] },
    { at: 200, from: "fO1", to: "fAu", tone: "slate", dur: 700 },
    { at: 200, from: "fO2", to: "fAu", tone: "red", dur: 700 },
    { at: 1000, pulse: "fO2" },
    { at: 2600, set: "fN", props: GUM[1] },
    { at: 2700, from: "fAu", to: "fPr", tone: "violet", dur: 600 },
    { at: 3400, pulse: "fPr" },
    { at: 5000, set: "fN", props: GUM[2] },
    { at: 5100, from: "fPr", to: "fRe", tone: "violet", dur: 600 },
    { at: 5800, from: "fDb", to: "fRe", text: "mệnh đề giống", tone: "indigo", dur: 800 },
    { at: 7400, set: "fN", props: GUM[3] },
    { at: 7500, from: "fRe", to: "fRv", tone: "violet", dur: 600 },
    { at: 8200, from: "fRv", to: "fDb", text: "cập nhật", tone: "indigo", dur: 800 },
    { at: 9100, pulse: "fDb" },
  ];

  // Bước 8: bối cảnh → truy xuất → dự đoán → chấm
  var hActs = [
    { at: 0, set: "hN", props: NAP[0] },
    { at: 200, pulse: "h1" },
    { at: 500, pulse: "h2" },
    { at: 800, from: "h1", to: "hL", tone: "slate", dur: 600 },
    { at: 800, from: "h2", to: "hL", tone: "slate", dur: 600 },
    { at: 2400, set: "hN", props: NAP[1] },
    { at: 2500, from: "hL", to: "hMem", text: "truy xuất", tone: "violet", dur: 600 },
    { at: 3200, from: "hMem", to: "hL", text: "ký ức", tone: "indigo", dur: 600 },
    { at: 4800, set: "hN", props: NAP[2] },
    { at: 4900, from: "hL", to: "h3", tone: "violet", dur: 600 },
    { at: 5600, from: "h3", to: "h4", tone: "green", dur: 600 },
    { at: 6300, from: "hL", to: "hMem", text: "ghi lại", tone: "violet", dur: 600 },
    { at: 7400, set: "hN", props: NAP[3] },
    { at: 7500, pulse: "h3" },
    { at: 7700, pulse: "h4" },
    { at: 8100, pulse: "hBar" },
  ];

  // Bước 11: ba màn hình qua kiểm duyệt; ghi chú đi qua sáu cặp rủi ro → cách giảm
  var kActs = [
    { at: 200, from: "kD1", to: "kAu", tone: "green", dur: 700 },
    { at: 200, from: "kD2", to: "kAu", tone: "red", dur: 700 },
    { at: 200, from: "kD3", to: "kAu", tone: "red", dur: 700 },
    { at: 1000, pulse: "kD2" },
    { at: 1000, pulse: "kD3" },
    { at: 1300, from: "kAu", to: "kP", text: "chỉ giữ việc xem kem", tone: "green", dur: 900 },
  ];
  PRIV.forEach(function (p, i) {
    kActs.push({ at: i * 2200, set: "kN", props: p });
  });

  Sim.register("cs329z/agent-chu-dong", {
    entities: ents,
    steps: [
      // 1 · So sánh: bị động hay chủ động
      {
        show: A,
        camera: { focus: A, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "kieu",
            label: "Kiểu agent",
            options: [
              { value: "bidong", label: "Bị động" },
              { value: "chudong", label: "Chủ động" },
            ],
          },
        ],
        onChange: function (s, api) {
          var k = KIEU[s.kieu];
          api.setProps("aN", { title: k.title, lines: k.lines });
          api.caption(k.cap);
          var acts;
          if (s.kieu === "bidong") {
            acts = [
              { at: 200, pulse: "aM" },
              { at: 900, from: "aU", to: "aG", text: "Đặt lịch giúp tôi", tone: "indigo", dur: 1000 },
              { at: 2100, from: "aG", to: "aC", text: "cập nhật", tone: "violet", dur: 700 },
              { at: 2900, pulse: "aC" },
            ];
          } else {
            acts = [
              { at: 200, from: "aM", to: "aG", text: "đọc email", tone: "amber", dur: 800 },
              { at: 1200, from: "aG", to: "aU", text: "Cần đặt lịch không?", tone: "violet", dur: 1000 },
              { at: 2400, from: "aU", to: "aG", text: "Có!", tone: "indigo", dur: 700 },
              { at: 3300, from: "aG", to: "aC", text: "cập nhật", tone: "violet", dur: 700 },
              { at: 4100, pulse: "aC" },
            ];
          }
          api.highlight(s.kieu === "chudong" ? ["aG"] : ["aU"]);
          api.play(acts, { loop: true });
        },
      },
      // 2 · Mô hình người dùng qua các thời kỳ
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        caption: "Ý tưởng mô hình người dùng có từ những năm 1970.",
        loop: true,
        timeline: bActs,
      },
      // 3 · Bốn chặng và ba thành phần mới
      {
        hide: B,
        show: C,
        camera: { focus: C, pad: 0.08 },
        caption: "Quan sát → Mô hình hóa → Dự đoán → Hành động.",
        loop: true,
        timeline: cActs,
      },
      // 4 · Vòng luôn bật
      {
        hide: C,
        show: D,
        camera: { focus: D, pad: 0.08 },
        caption: "Mỗi lượt chạy ngắn, nhưng vòng không dừng.",
        loop: true,
        timeline: dActs,
      },
      // 5 · Thử tay: ba thiết kế
      {
        hide: D,
        show: E,
        camera: { focus: E, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "tk",
            label: "Thiết kế",
            options: [
              { value: "openclaw", label: "OpenClaw" },
              { value: "anthropic", label: "Anthropic" },
              { value: "gum", label: "GUM" },
            ],
          },
        ],
        onChange: function (s, api) {
          var t = TK[s.tk],
            acts = [];
          TK_ID.forEach(function (id, i) {
            api.setProps(id, { label: t.v[i] });
          });
          api.setProps("eN", { title: t.title, lines: t.lines });
          api.caption(t.cap);
          acts.push({ at: 200, from: "e1", to: "eG", text: "đánh thức", tone: "amber", dur: 800 });
          acts.push({ at: 1200, from: "eG", to: "e2", text: "đọc, ghi", tone: "indigo", dur: 800 });
          acts.push({ at: 2200, from: "eG", to: "e3", tone: "violet", dur: 900 });
          acts.push({ at: 3200, pulse: "e3" });
          api.play(acts, { loop: true });
        },
      },
      // 6 · GUM: từ ảnh màn hình tới mệnh đề
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.08 },
        caption: "GUM: quan sát → đề xuất → truy xuất → chỉnh sửa.",
        loop: true,
        timeline: fActs,
      },
      // 7 · Thử tay: cổng GUMBO
      {
        hide: F,
        show: G,
        camera: { focus: G, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "cp",
            label: "Giá gợi ý sai",
            options: [
              { value: "thap", label: "Thấp" },
              { value: "vua", label: "Vừa" },
              { value: "cao", label: "Cao" },
            ],
          },
        ],
        onChange: function (s, api) {
          var c = CP[s.cp],
            th = thresh(c.c),
            pass = [],
            acts = [];
          var thTxt = dec(th, 2).replace(/0+$/, "").replace(/,$/, "");
          api.setProps("gGate", { top: "> " + thTxt });
          G_ID.forEach(function (id, i) {
            var ok = CONF[i] > th;
            if (ok) pass.push(id);
            api.setProps(id, { tone: ok ? "green" : "red" });
            acts.push({ at: 200 + i * 300, from: id, to: "gGate", tone: ok ? "green" : "red", dur: 700 });
            if (ok) acts.push({ at: 1300 + i * 300, from: "gGate", to: "gU", text: G_NAME[i], tone: "green", dur: 800 });
            else acts.push({ at: 1000 + i * 300, pulse: id });
          });
          api.setProps("gN", {
            title: "Giá gợi ý sai " + c.name.toLowerCase() + ": ngưỡng " + thTxt + ", " + pass.length + " trên 3 gợi ý qua",
            lines: ["Ví dụ minh họa: B = 1, C_FN = 1, C_FP = " + dec(c.c, c.c % 1 ? 1 : 0), "Gợi ý khi lợi kỳ vọng của việc lên tiếng lớn hơn im lặng"],
          });
          api.highlight(pass);
          api.caption("Ngưỡng " + thTxt + ": " + pass.length + " trên 3 gợi ý được đưa ra.");
          api.play(acts, { loop: true });
        },
      },
      // 8 · Dự đoán hành động tiếp theo
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.08 },
        caption: "LongNAP truy xuất quá khứ để đoán việc sắp làm.",
        loop: true,
        timeline: hActs,
      },
      // 9 · So sánh: ProactiveBench
      {
        hide: H,
        show: I,
        camera: { focus: I, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "mh",
            label: "Mô hình",
            options: [
              { value: "claude", label: "Claude 3.5" },
              { value: "gpt4o", label: "GPT-4o" },
              { value: "llama", label: "LLaMA 8B" },
              { value: "pro", label: "8B tinh chỉnh" },
            ],
          },
        ],
        onChange: function (s, api) {
          var m = MH[s.mh];
          api.setProps("iBar", { values: m.v });
          api.setProps("iTi", { title: "ProactiveBench (%): " + m.name });
          api.setProps("iN", {
            title: m.name + ": F1 " + dec(m.v[3], 2) + "%",
            lines: ["Recall " + dec(m.v[0], 2) + "%: gần như mọi lúc cần giúp đều lên tiếng", "Nhưng " + dec(m.v[2], 2) + "% số lần lên tiếng là báo nhầm"],
          });
          api.caption(s.mh === "pro" ? "Bản 8B tinh chỉnh: F1 cao hơn cả GPT-4o." : "Recall gần 100%, nhưng báo nhầm rất nhiều.");
          api.play(
            [
              { at: 200, from: "iEnv", to: "iAg", text: "sự kiện", tone: "slate", dur: 700 },
              { at: 1000, from: "iAg", to: "iUA", text: "dự đoán việc", tone: "violet", dur: 800 },
              { at: 1900, from: "iUA", to: "iAg", text: "nhận / từ chối", tone: "indigo", dur: 800 },
              { at: 2800, pulse: "iBar" },
            ],
            { loop: true }
          );
        },
      },
      // 10 · Thử tay: bốn ô của agent quan sát
      {
        hide: I,
        show: J,
        camera: { focus: J, pad: 0.08 },
        controls: [
          {
            type: "choice",
            key: "tinh",
            label: "Tình huống",
            options: [
              { value: "tumo", label: "Tự mở chat" },
              { value: "nhan", label: "Nhận gợi ý" },
              { value: "on", label: "Đang ổn" },
              { value: "gat", label: "Gạt đi" },
            ],
          },
        ],
        onChange: function (s, api) {
          var t = TINH[s.tinh],
            good = s.tinh === "nhan" || s.tinh === "on";
          Q_ID.forEach(function (id) {
            api.setProps(id, { tone: id === t.q ? (good ? "green" : "red") : "paper" });
          });
          api.setProps("jN", { title: t.title, lines: t.lines });
          api.highlight([t.q]);
          api.caption(t.cap);
          api.play(
            [
              { at: 200, from: "jO", to: t.q, tone: good ? "green" : "red", dur: 900 },
              { at: 1200, pulse: t.q },
            ],
            { loop: true }
          );
        },
      },
      // 11 · Lỗi thường gặp: nhìn càng nhiều, lộ càng nhiều
      {
        hide: J,
        show: K,
        camera: { focus: K, pad: 0.08 },
        caption: "Càng nhiều bối cảnh, giúp càng tốt và lộ càng nhiều.",
        loop: true,
        timeline: kActs,
      },
      // 12 · Tóm tắt
      {
        hide: K,
        show: S,
        camera: { focus: S, pad: 0.08 },
        caption: "Chủ động: đúng lúc, đúng việc, và giữ riêng tư.",
        loop: true,
        timeline: [
          { at: 200, pulse: "s1" },
          { at: 550, pulse: "s2" },
          { at: 900, pulse: "s3" },
          { at: 1250, pulse: "s4" },
          { at: 1600, pulse: "s5" },
          { at: 1950, pulse: "s6" },
          { at: 2500, from: "s6", to: "s7", tone: "green", dur: 800 },
          { at: 3300, pulse: "s7" },
        ],
      },
    ],
  });
})();
