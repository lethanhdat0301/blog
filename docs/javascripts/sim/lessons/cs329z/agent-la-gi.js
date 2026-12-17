// Cảnh bài 1 · Agentic system là gì? (CS329Z, bài giảng 1)
(function () {
  var ANATOMY = ["user", "llm", "plan", "mem", "tools", "env", "envSrv", "envDoc", "lUp", "lLeft", "lDown", "lRight", "lUser"];
  var HIST = ["road", "h1", "h2", "h3", "h4", "h5", "h6", "h7"];
  var MEMS = ["memEp", "memSe", "memPr"];
  var WF = ["wfA", "wfB", "wfC", "wfD", "wfChip", "wfR1", "wfR2", "wfR3", "wfL1", "wfL2", "wfL3", "wfL4"];
  var CH = ["ch1", "ch2", "ch3", "ch4", "ch5"];
  var CHAP = ["c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9"];

  function link(id, from, to, extra) {
    return { id: id, shape: "link", at: [0, 0, 0], hidden: true, depth: -100, props: Object.assign({ from: from, to: to, route: "direct" }, extra || {}) };
  }

  var PARTS = {
    llm: "Lõi LLM: đọc toàn bộ ngữ cảnh hiện có (yêu cầu, lịch sử, kết quả công cụ) và sinh ra bước tiếp theo — một suy nghĩ, một lời gọi công cụ hoặc câu trả lời.",
    plan: "Suy luận & lập kế hoạch: những \"hành động bên trong\" — chia nhỏ việc, chọn bước kế tiếp, tự kiểm tra — làm thay đổi trạng thái của chính agent chứ không chạm vào thế giới bên ngoài.",
    mem: "Bộ nhớ: nơi giữ lại những gì đã xảy ra và đã học được, vì cửa sổ ngữ cảnh không chứa hết được mọi thứ.",
    tools: "Công cụ: truy xuất, máy tính, chạy code, tìm kiếm, đọc/ghi file… — cách để agent lấy thông tin và tác động ra ngoài.",
    env: "Môi trường: thế giới agent hành động trong đó — hệ điều hành, trình duyệt, ứng dụng di động, cơ sở dữ liệu, trò chơi… Agent hành động vào đây và quan sát kết quả trả về.",
  };

  Sim.register("cs329z/agent-la-gi", {
    entities: [
      // --- Giải phẫu agent (bước 1, 3–6, 8) ---
      { id: "user", shape: "person", at: [-3.6, 3.4, 0], hidden: true, name: "Người dùng", props: { label: "Người dùng", tone: "violet" }, info: "Người giao việc và nhận kết quả." },
      { id: "llm", shape: "chip", at: [0, 0, 0], hidden: true, name: "Lõi LLM", props: { label: "Lõi LLM", top: "LLM" }, info: PARTS.llm },
      { id: "plan", shape: "box", at: [0, -3.4, 0], hidden: true, name: "Suy luận & lập kế hoạch", props: { w: 1.6, d: 1.6, h: 0.9, tone: "violet", top: "Nghĩ", label: "Suy luận & lập kế hoạch" }, info: PARTS.plan },
      { id: "mem", shape: "cylinder", at: [-3.4, 0, 0], hidden: true, name: "Bộ nhớ", props: { r: 0.8, h: 1.1, tone: "violet", label: "Bộ nhớ" }, info: PARTS.mem },
      { id: "tools", shape: "toolbox", at: [0, 3.4, 0], hidden: true, name: "Công cụ", props: { label: "Công cụ" }, info: PARTS.tools },
      { id: "env", shape: "slab", at: [3.9, 0, 0], hidden: true, name: "Môi trường", props: { w: 3, d: 3, h: 0.3, tone: "paper", sideLabel: "Môi trường" }, info: PARTS.env },
      { id: "envSrv", shape: "server", at: [4.7, -0.4, 0.3], hidden: true, name: "Máy chủ / hệ điều hành", props: { units: 3 }, info: PARTS.env },
      { id: "envDoc", shape: "doc", at: [3.1, -0.8, 0.3], hidden: true, name: "Trang web / tài liệu", props: { pages: 2, w: 1, d: 1.3, lines: 3 }, info: PARTS.env },
      link("lUp", [0, 0, 0], [0, -3.4, 0], { flow: true }),
      link("lLeft", [0, 0, 0], [-3.4, 0, 0], { flow: true }),
      link("lDown", [0, 0, 0], [0, 3.4, 0], { flow: true }),
      link("lRight", [0, 0, 0], [3.4, 0, 0], { flow: true, arrow: true }),
      link("lUser", [0, 0, 0], [-3.6, 3.4, 0], { flow: true, tone: "violet" }),

      // --- Bước 1: hệ thống AI phức hợp ---
      { id: "retr", shape: "cylinder", at: [0, -3.4, 0], hidden: true, name: "Bộ truy xuất", props: { r: 0.85, h: 1.2, tone: "indigo", label: "Bộ truy xuất tài liệu" }, info: "Tìm đoạn văn bản liên quan trong kho tài liệu rồi đưa vào ngữ cảnh cho LLM (Bài 3 · RAG)." },
      { id: "check", shape: "box", at: [3.4, 0, 0], hidden: true, name: "Bộ kiểm tra", props: { w: 1.5, d: 1.5, h: 0.8, tone: "green", top: "✓", label: "Bộ kiểm tra / chấm điểm" }, info: "Một thành phần khác (code, test, hoặc một mô hình khác) kiểm tra bản nháp trước khi trả lời." },

      // --- Bước 2: dòng thời gian ---
      { id: "road", shape: "slab", at: [0, 10, 0], hidden: true, props: { w: 15, d: 1.5, h: 0.15, tone: "paper" } },
      { id: "h1", shape: "box", at: [-6, 10, 0.15], hidden: true, name: "1973", props: { w: 1, d: 1, h: 0.5, tone: "slate", top: "1973", topSize: 11, label: "Hewitt · mô hình Actor" }, info: "Lần đầu từ \"agent\" được dùng trong một công trình AI có chỉ mục: mô hình Actor của Hewitt, Bishop & Steiger (IJCAI 1973)." },
      { id: "h2", shape: "box", at: [-4, 10, 0.15], hidden: true, name: "1986", props: { w: 1, d: 1, h: 0.7, tone: "slate", top: "1986", topSize: 11, label: "Minsky · Society of Mind" }, info: "Marvin Minsky xem trí tuệ là kết quả của rất nhiều \"agent\" nhỏ phối hợp. Trước đó (1980) đã có Contract Net — giao thức để các agent thương lượng chia việc." },
      { id: "h3", shape: "box", at: [-2, 10, 0.15], hidden: true, name: "1995", props: { w: 1, d: 1, h: 0.9, tone: "slate", top: "1995", topSize: 11, label: "Định nghĩa: 4 thuộc tính" }, info: "Wooldridge & Jennings: agent có tính tự chủ, khả năng xã hội, tính phản ứng và tính chủ động. Cùng năm, sách của Russell & Norvig: agent là thứ cảm nhận qua cảm biến và tác động qua cơ cấu chấp hành." },
      { id: "h4", shape: "box", at: [0, 10, 0.15], hidden: true, name: "1998", props: { w: 1, d: 1, h: 1.1, tone: "amber", top: "1998", topSize: 11, label: "Vòng lặp học tăng cường" }, info: "Sutton & Barto: agent gửi hành động vào môi trường, nhận lại trạng thái và phần thưởng — vòng lặp kinh điển của RL." },
      { id: "h5", shape: "box", at: [2, 10, 0.15], hidden: true, name: "2015", props: { w: 1, d: 1, h: 1.3, tone: "amber", top: "2015", topSize: 11, label: "DQN chơi Atari" }, info: "Mnih và cộng sự: một mạng học sâu tự học chơi nhiều trò Atari chỉ từ điểm ảnh và điểm số." },
      { id: "h6", shape: "box", at: [4, 10, 0.15], hidden: true, name: "2022", props: { w: 1, d: 1, h: 1.5, tone: "violet", top: "2022", topSize: 11, label: "MRKL · ReAct · ChatGPT" }, info: "LLM mở ra khả năng suy luận và dùng công cụ: MRKL, ReAct (10/2022), rồi ChatGPT (30/11/2022)." },
      { id: "h7", shape: "box", at: [6, 10, 0.15], hidden: true, name: "2023", props: { w: 1, d: 1, h: 1.7, tone: "violet", top: "2023", topSize: 11, label: "GPT-4 · BabyAGI · AutoGPT" }, info: "Tháng 3/2023: GPT-4 (14/3), BabyAGI (28/3), AutoGPT (30/3) — làn sóng agent dựa trên LLM bùng nổ." },

      // --- Bước 5: suy luận ---
      { id: "vote", shape: "bubble", at: [0, -3.4, 0], hidden: true, props: { text: "Đa số: A (2/3) → chọn A", tone: "green", z: 2.3 } },
      { id: "hint", shape: "doc", at: [-2.4, -2.6, 0], hidden: true, name: "Bài học tự rút ra", props: { pages: 1, w: 1.1, d: 1.4, lines: 3, tone: "amber", label: "Ghi chú tự rút kinh nghiệm" }, info: "Reflexion: sau một lần thất bại, agent tự viết vài câu nhận xét bằng ngôn ngữ tự nhiên và dùng chúng làm gợi ý cho lần thử sau." },

      // --- Bước 6: ba loại bộ nhớ ---
      { id: "memEp", shape: "doc", at: [-4.5, -3.4, 0], hidden: true, name: "Bộ nhớ sự kiện", props: { pages: 4, w: 1.2, d: 1.5, lines: 4, label: "Sự kiện · trải nghiệm" }, info: "Episodic: ghi nối tiếp dòng sự kiện đã xảy ra; khi cần thì truy xuất theo điểm heuristic (ví dụ: mới đây, quan trọng, liên quan). Ví dụ trong bài giảng: Generative Agents." },
      { id: "memSe", shape: "cylinder", at: [-4.7, 0, 0], hidden: true, name: "Bộ nhớ ngữ nghĩa", props: { r: 0.75, h: 0.9, tone: "indigo", label: "Ngữ nghĩa · kiến thức" }, info: "Semantic: LLM suy luận trên các sự kiện để rút ra kiến thức khái quát, rồi lưu lại để truy xuất." },
      { id: "memPr", shape: "toolbox", at: [-4.7, 2.3, 0], hidden: true, name: "Bộ nhớ thủ tục", props: { tone: "green", label: "Thủ tục · kỹ năng (code)" }, info: "Procedural: lưu kỹ năng — trong Voyager là các đoạn code đã chạy thành công, đọc lại bằng truy xuất embedding." },

      // --- Bước 7: workflow hay agent ---
      { id: "wfD", shape: "doc", at: [0, 2.6, 0], hidden: true, name: "Đầu vào", props: { pages: 2, label: "Báo lỗi + repo" }, info: "Ví dụ minh họa: một báo lỗi (issue) và mã nguồn cần sửa." },
      { id: "wfA", shape: "box", at: [-2.6, 0, 0], hidden: true, name: "Định vị lỗi", props: { w: 1.4, d: 1.4, h: 0.7, tone: "indigo", top: "1", label: "Tìm chỗ lỗi" } },
      { id: "wfB", shape: "box", at: [0, -2.6, 0], hidden: true, name: "Sửa code", props: { w: 1.4, d: 1.4, h: 0.7, tone: "violet", top: "2", label: "Viết bản sửa" } },
      { id: "wfC", shape: "box", at: [2.6, 0, 0], hidden: true, name: "Chạy test", props: { w: 1.4, d: 1.4, h: 0.7, tone: "green", top: "3", label: "Chạy test" } },
      { id: "wfChip", shape: "chip", at: [0, 0, 0], hidden: true, name: "LLM điều phối", props: { w: 1.6, top: "LLM", topSize: 13, label: "LLM chọn bước" } },
      link("wfR1", [0, 2.6, 0], [-2.6, 0, 0], { tone: "slate", arrow: true }),
      link("wfR2", [-2.6, 0, 0], [0, -2.6, 0], { tone: "slate", arrow: true }),
      link("wfR3", [0, -2.6, 0], [2.6, 0, 0], { tone: "slate", arrow: true }),
      link("wfL1", [0, 0, 0], [-2.6, 0, 0], { dashed: true, tone: "violet" }),
      link("wfL2", [0, 0, 0], [0, -2.6, 0], { dashed: true, tone: "violet" }),
      link("wfL3", [0, 0, 0], [2.6, 0, 0], { dashed: true, tone: "violet" }),
      link("wfL4", [0, 0, 0], [0, 2.6, 0], { dashed: true, tone: "violet" }),

      // --- Bước 8: năm thách thức ---
      { id: "ch1", shape: "box", at: [-2.7, -2.7, 0], hidden: true, name: "Độ tin cậy", props: { w: 1.3, d: 1.3, h: 0.8, tone: "red", top: "!", label: "Độ tin cậy" }, info: "Lỗi cộng dồn qua từng bước của agent." },
      { id: "ch2", shape: "box", at: [1.1, -3.5, 0], hidden: true, name: "Huấn luyện", props: { w: 1.3, d: 1.3, h: 0.8, tone: "amber", top: "!", label: "Huấn luyện" }, info: "Phần thưởng thưa, chuỗi hành động dài, mỗi lượt chạy thử rất tốn kém." },
      { id: "ch3", shape: "box", at: [3, 0.7, 0], hidden: true, name: "Tác vụ dài", props: { w: 1.3, d: 1.3, h: 0.8, tone: "amber", top: "!", label: "Tác vụ dài hơi" }, info: "Ngữ cảnh phình to và trôi dần khỏi mục tiêu ban đầu." },
      { id: "ch4", shape: "box", at: [0.7, 3, 0], hidden: true, name: "An toàn", props: { w: 1.3, d: 1.3, h: 0.8, tone: "red", top: "!", label: "An toàn" }, info: "Hoàn thành nhiệm vụ không có nghĩa là đã hành xử an toàn." },
      { id: "ch5", shape: "box", at: [-3.5, 1.1, 0], hidden: true, name: "Đánh giá", props: { w: 1.3, d: 1.3, h: 0.8, tone: "amber", top: "!", label: "Đánh giá" }, info: "Đánh giá cái gì, và đánh giá bằng cách nào?" },

      // --- Bước 9: lỗi cộng dồn ---
      { id: "chain", shape: "bars", at: [0, 0, 0], hidden: true, props: { values: [0.95], max: 1, maxH: 3.2, tone: "indigo", hlTone: "pink" } },

      // --- Bước 10: bản đồ khóa ---
      { id: "c1", shape: "box", at: [-2.8, -2.8, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.9, tone: "green", top: "1", label: "Nền tảng · bạn ở đây" } },
      { id: "c2", shape: "box", at: [0.0, -2.8, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "indigo", top: "2", label: "Khối xây dựng" } },
      { id: "c3", shape: "box", at: [2.8, -2.8, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "paper", top: "3", label: "Framework & thiết kế" } },
      { id: "c4", shape: "box", at: [-2.8, 0.0, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "paper", top: "4", label: "Bộ nhớ & đa agent" } },
      { id: "c5", shape: "box", at: [0.0, 0.0, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "paper", top: "5", label: "Tối ưu" } },
      { id: "c6", shape: "box", at: [2.8, 0.0, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "paper", top: "6", label: "Dữ liệu" } },
      { id: "c7", shape: "box", at: [-2.8, 2.8, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "paper", top: "7", label: "Đánh giá" } },
      { id: "c8", shape: "box", at: [0.0, 2.8, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "paper", top: "8", label: "An toàn" } },
      { id: "c9", shape: "box", at: [2.8, 2.8, 0], hidden: true, props: { w: 1.3, d: 1.3, h: 0.6, tone: "paper", top: "9", label: "Coding & agent chủ động" } },
    ],

    steps: [
      // 1 · Từ mô hình đến hệ thống
      {
        show: ["user", "llm", "retr", "tools", "check", "lUp", "lDown", "lRight", "lUser"],
        camera: { focus: ["user", "llm", "retr", "tools", "check"] },
        caption: "Một câu hỏi đi qua nhiều thành phần trước khi thành câu trả lời.",
        loop: true,
        timeline: [
          { at: 0, from: "user", to: "llm", text: "Câu hỏi", dur: 1000 },
          { at: 1100, from: "llm", to: "retr", text: "truy vấn", dur: 900 },
          { at: 2100, from: "retr", to: "llm", text: "tài liệu", tone: "indigo", dur: 900 },
          { at: 3100, from: "llm", to: "tools", text: "gọi hàm", tone: "amber", dur: 900 },
          { at: 4100, from: "tools", to: "llm", text: "kết quả", tone: "amber", dur: 900 },
          { at: 5100, from: "llm", to: "check", text: "bản nháp", dur: 900 },
          { at: 6000, pulse: "check" },
          { at: 6700, from: "llm", to: "user", text: "Trả lời", tone: "green", dur: 1100 },
        ],
      },
      // 2 · Lịch sử
      {
        hide: ["user", "llm", "retr", "tools", "check", "lUp", "lDown", "lRight", "lUser"],
        show: HIST,
        camera: { focus: HIST },
        loop: true,
        timeline: [
          { at: 0, from: [-7.2, 10, 0.4], to: [7.2, 10, 0.4], lift: 0, text: "thời gian →", tone: "pink", dur: 5200 },
          { at: 200, pulse: "h1" },
          { at: 900, pulse: "h2" },
          { at: 1600, pulse: "h3" },
          { at: 2300, pulse: "h4" },
          { at: 3000, pulse: "h5" },
          { at: 3700, pulse: "h6" },
          { at: 4400, pulse: "h7" },
        ],
      },
      // 3 · Giải phẫu
      {
        hide: HIST,
        show: ANATOMY,
        camera: { focus: ["user", "llm", "plan", "mem", "tools", "env"] },
        controls: [
          {
            type: "choice",
            key: "part",
            label: "Xem thành phần",
            options: [
              { value: "llm", label: "Lõi LLM" },
              { value: "plan", label: "Suy luận" },
              { value: "mem", label: "Bộ nhớ" },
              { value: "tools", label: "Công cụ" },
              { value: "env", label: "Môi trường" },
            ],
          },
        ],
        onChange: function (s, api) {
          api.highlight([s.part]);
          api.caption(PARTS[s.part]);
        },
      },
      // 4 · Vòng lặp ReAct
      {
        camera: { focus: ["user", "llm", "plan", "mem", "tools", "env"] },
        caption: "Nghĩ → Hành động → Quan sát → ghi nhớ → lặp lại cho tới khi xong.",
        loop: true,
        timeline: [
          { at: 0, from: "llm", to: "plan", text: "Nghĩ", dur: 900 },
          { at: 950, from: "plan", to: "llm", text: "kế hoạch", dur: 800 },
          { at: 1850, from: "llm", to: "tools", text: "Hành động", tone: "amber", dur: 900 },
          { at: 2800, from: "tools", to: "envSrv", text: "Search[…]", tone: "amber", dur: 1000 },
          { at: 3850, pulse: "env" },
          { at: 4400, from: "envSrv", to: "llm", text: "Quan sát", tone: "green", dur: 1100 },
          { at: 5600, from: "llm", to: "mem", text: "lưu vết", tone: "violet", dur: 900 },
        ],
      },
      // 5 · Suy luận
      {
        highlight: ["plan"],
        camera: { focus: ["llm", "plan", "mem", "hint"] },
        caption: "Self-Consistency: nhiều lời giải → bỏ phiếu.  Reflexion: thất bại → ghi chú → thử lại.",
        loop: true,
        timeline: [
          { at: 0, from: "llm", to: "plan", text: "lời giải 1 → A", dur: 1000 },
          { at: 350, from: "llm", to: "plan", text: "lời giải 2 → B", tone: "pink", dur: 1000 },
          { at: 700, from: "llm", to: "plan", text: "lời giải 3 → A", dur: 1000 },
          { at: 1800, pulse: "plan" },
          { at: 1900, set: "vote", visible: true },
          { at: 3300, from: "mem", to: "hint", text: "thất bại lần 1", tone: "red", dur: 900 },
          { at: 4300, set: "hint", visible: true },
          { at: 4800, from: "hint", to: "llm", text: "gợi ý cho lần 2", tone: "amber", dur: 1100 },
        ],
      },
      // 6 · Bộ nhớ
      {
        hide: ["mem", "user", "lUser"],
        show: MEMS,
        highlight: MEMS,
        camera: { focus: ["llm", "memEp", "memSe", "memPr"] },
        loop: true,
        timeline: [
          { at: 0, from: "llm", to: "memEp", text: "ghi sự kiện", tone: "violet", dur: 900 },
          { at: 1000, from: "memEp", to: "memSe", text: "rút ra kiến thức", tone: "indigo", dur: 900 },
          { at: 2000, from: "llm", to: "memPr", text: "lưu kỹ năng", tone: "green", dur: 900 },
          { at: 3000, from: "memSe", to: "llm", text: "truy xuất", tone: "indigo", dur: 900 },
        ],
      },
      // 7 · Thử tay: workflow hay agent
      {
        hide: ANATOMY.concat(MEMS),
        show: ["wfA", "wfB", "wfC", "wfD"],
        camera: { focus: ["wfA", "wfB", "wfC", "wfD"], pad: 0.16 },
        controls: [
          {
            type: "choice",
            key: "mode",
            label: "Ai quyết định bước tiếp theo?",
            options: [
              { value: "wf", label: "Code → workflow" },
              { value: "agent", label: "LLM → agent" },
            ],
          },
        ],
        onChange: function (s, api) {
          var agent = s.mode === "agent";
          ["wfR1", "wfR2", "wfR3"].forEach(function (id) {
            api.setVisible(id, !agent);
          });
          ["wfChip", "wfL1", "wfL2", "wfL3", "wfL4"].forEach(function (id) {
            api.setVisible(id, agent);
          });
          if (!agent) {
            api.caption("Workflow: thứ tự 1 → 2 → 3 viết sẵn trong code. Lần chạy nào cũng đi đúng một đường.");
            api.play(
              [
                { at: 0, from: "wfD", to: "wfA", text: "báo lỗi", dur: 1000 },
                { at: 1100, from: "wfA", to: "wfB", text: "vị trí lỗi", dur: 1000 },
                { at: 2200, from: "wfB", to: "wfC", text: "bản sửa", dur: 1000 },
                { at: 3300, pulse: "wfC" },
              ],
              { loop: true }
            );
          } else {
            api.caption("Agent: LLM đọc kết quả vừa có rồi tự chọn bước kế tiếp — test đỏ thì quay lại đọc thêm.");
            api.play(
              [
                { at: 0, from: "wfD", to: "wfChip", text: "báo lỗi", dur: 800 },
                { at: 900, from: "wfChip", to: "wfA", text: "tìm", dur: 700 },
                { at: 1650, from: "wfA", to: "wfChip", text: "vị trí", dur: 700 },
                { at: 2400, from: "wfChip", to: "wfB", text: "sửa", dur: 700 },
                { at: 3150, from: "wfB", to: "wfChip", dur: 700 },
                { at: 3900, from: "wfChip", to: "wfC", text: "test", dur: 700 },
                { at: 4650, from: "wfC", to: "wfChip", text: "✗ đỏ", tone: "red", dur: 800 },
                { at: 5500, from: "wfChip", to: "wfA", text: "đọc thêm", dur: 700 },
                { at: 6250, from: "wfA", to: "wfChip", dur: 700 },
                { at: 7000, from: "wfChip", to: "wfB", text: "sửa lại", dur: 700 },
                { at: 7750, from: "wfB", to: "wfChip", dur: 700 },
                { at: 8500, from: "wfChip", to: "wfC", text: "test", dur: 700 },
                { at: 9250, from: "wfC", to: "wfChip", text: "✓ xanh", tone: "green", dur: 800 },
                { at: 10100, pulse: "wfChip" },
              ],
              { loop: true }
            );
          }
        },
      },
      // 8 · Năm thách thức
      {
        hide: WF,
        show: ["llm"].concat(CH),
        camera: { focus: ["llm"].concat(CH) },
        loop: true,
        timeline: [
          { at: 0, pulse: "ch1" },
          { at: 700, pulse: "ch2" },
          { at: 1400, pulse: "ch3" },
          { at: 2100, pulse: "ch4" },
          { at: 2800, pulse: "ch5" },
        ],
      },
      // 9 · Thử tay: lỗi cộng dồn
      {
        hide: ["llm"].concat(CH),
        show: ["chain"],
        camera: { focus: ["chain"], pad: 0.08 },
        controls: [
          { type: "range", key: "p", label: "Mỗi bước đúng", min: 0.8, max: 0.99, step: 0.01, value: 0.95, format: function (v) { return Math.round(v * 100) + "%"; } },
          { type: "range", key: "n", label: "Số bước", min: 1, max: 20, step: 1, value: 10, format: function (v) { return String(Math.round(v)); } },
        ],
        onChange: function (s, api) {
          var n = Math.round(s.n);
          var vals = [],
            labels = [];
          for (var k = 1; k <= n; k++) {
            vals.push(Math.pow(s.p, k));
            labels.push(String(k));
          }
          api.setProps("chain", { values: vals, labels: labels, highlight: n - 1 });
          var end = Math.pow(s.p, n) * 100;
          api.caption(
            "Ví dụ minh họa: mỗi bước đúng " + Math.round(s.p * 100) + "% → cả " + n + " bước đều đúng: " + end.toFixed(1).replace(".", ",") + "%\n(cột thứ k = xác suất k bước đầu đều đúng = pᵏ)"
          );
        },
      },
      // 10 · Tóm tắt
      {
        hide: ["chain"],
        show: CHAP,
        camera: { focus: CHAP, pad: 0.1 },
        loop: true,
        timeline: [
          { at: 0, pulse: "c1" },
          { at: 600, from: "c1", to: "c2", text: "Bài 2 →", tone: "green", dur: 1400 },
          { at: 2100, pulse: "c2" },
        ],
      },
    ],
  });
})();
