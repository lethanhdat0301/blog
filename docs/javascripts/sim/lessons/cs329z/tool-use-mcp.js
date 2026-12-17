// Cảnh bài 4 · Tool use, Function calling & MCP (CS329Z, bài giảng 4)
(function () {
  // ---- Bước 4: câu hỏi → công cụ (ví dụ minh họa) ----
  var PICK = {
    calc: { q: "17.423 × 892 bằng bao nhiêu?", tool: "tCalc", call: ['{"name": "calculator",', ' "arguments": {"expr": "17423*892"}}'], why: "Phép nhân lớn: LLM dễ tính sai, máy tính thì không." },
    weather: { q: "Chiều nay Stanford có mưa không?", tool: "tWeather", call: ['{"name": "get_weather",', ' "arguments": {"city": "Stanford"}}'], why: "Trạng thái “sống” (thời tiết lúc này) không có trong dữ liệu huấn luyện." },
    cal: { q: "Thứ Năm tuần sau là ngày mấy?", tool: "tCal", call: ['{"name": "calendar",', ' "arguments": {"next": "thursday"}}'], why: "Cần biết hôm nay là ngày nào — mô hình không tự biết." },
    search: { q: "Bài báo ReAct công bố năm nào?", tool: "tSearch", call: ['{"name": "web_search",', ' "arguments": {"query": "ReAct paper year"}}'], why: "Sự kiện cụ thể, có thể kiểm chứng: tra cứu thay vì nhớ." },
    none: { q: "Cảm ơn bạn nhé!", tool: null, call: ["Không gọi công cụ nào —", "trả lời trực tiếp."], why: "Biết khi nào KHÔNG cần công cụ cũng là một kỹ năng (BFCL gọi là relevance detection)." },
  };

  // ---- Bước 9: ba kiểu lỗi (ví dụ minh họa) ----
  var FAIL = {
    args: {
      call: ['{"name": "get_weather",', ' "arguments": {"city": 94305,', '               "unit": "kelvin"}}'],
      err: ["✗ city phải là chuỗi (string)", "✗ không có tham số “unit” trong schema"],
      cap: "Sai tham số: bịa trường, sai kiểu, sai đơn vị.\nCách đỡ: harness kiểm tra theo inputSchema và trả lỗi rõ ràng để mô hình sửa.",
      loop: false,
    },
    ghost: {
      call: ['{"name": "get_wether",', ' "arguments": {"city": "Stanford"}}'],
      err: ["✗ không có công cụ “get_wether”", "  tools/list chỉ có: get_weather, calculator"],
      cap: "Gọi công cụ không tồn tại (hallucinated tool).\nCách đỡ: chỉ cho gọi tên có trong danh sách; Gorilla đo lỗi này bằng so khớp AST.",
      loop: false,
    },
    loop: {
      call: ['{"name": "get_weather",', ' "arguments": {"city": "Stanford"}}', "  … lần 1, lần 2, lần 3, lần 4 …"],
      err: ["503 Service Unavailable", "503 Service Unavailable", "503 Service Unavailable"],
      cap: "Lặp vô tận: thử lại đúng lời gọi đang hỏng thay vì lùi lại (lỗi Recovery).\nCách đỡ: giới hạn số lần thử, chờ tăng dần, đổi cách hoặc báo người dùng.",
      loop: true,
    },
  };

  // Phần trăm kiểu Việt; giá trị sát 100% giữ đủ chữ số để không bị làm tròn thành 100%
  function pct(v) {
    if (v > 0.9999 && v < 1) return "≈ 100%";
    return (v * 100).toFixed(v > 0.99 && v < 1 ? 2 : 1).replace(".", ",").replace(",0%", "%").replace(/,0$/, "") + "%";
  }

  var A = ["lm", "calc", "srch", "api", "la1", "la2", "la3"];
  var B = ["txt", "st1", "st2", "st3", "ftB", "qaB", "lossB"];
  var C = ["uC", "lmC", "hC", "toolC", "schemaC"];
  var C2 = ["callC", "resC", "ansC"];
  var D = ["lmD", "tCalc", "tWeather", "tCal", "tSearch", "qD", "callD"];
  var E = ["scaleE", "lblE", "shelfE", "retE"];
  var F = ["pRest", "pFc", "pMcp", "nRest", "nFc", "nMcp"];
  var G = ["hostG", "llmG", "cliG", "srvW", "srvL", "listG", "callG"];
  var H = ["passH", "fH"];
  var I = ["lmI", "hI", "tI", "callI", "errI"];
  var S = ["s1", "s2", "s3", "s4", "s5", "s6"];

  Sim.register("cs329z/tool-use-mcp", {
    entities: [
      // --- A: vì sao cần công cụ ---
      { id: "lm", shape: "chip", at: [0, 0, 0], hidden: true, name: "LLM", props: { w: 1.8, label: "LLM" } },
      { id: "calc", shape: "box", at: [-4, -0.5, 0], hidden: true, name: "Tính toán", props: { w: 1.3, d: 1.3, h: 0.7, tone: "amber", top: "×÷", topSize: 15, label: "Không tính chính xác được" }, info: "Phép tính lớn, suy luận logic nhiều bước, thao tác cần kết quả chính xác → máy tính, trình chạy code, bộ giải ký hiệu." },
      { id: "srch", shape: "server", at: [0.5, -4.2, 0], hidden: true, name: "Tìm kiếm", props: { units: 2, label: "Chưa từng thấy khi huấn luyện" }, info: "Kiến thức hiếm, sự kiện sau mốc dữ liệu, dữ liệu riêng của tổ chức → tìm kiếm web, RAG, API dữ liệu sống." },
      { id: "api", shape: "toolbox", at: [4, 0.6, 0], hidden: true, name: "API & cảm biến", props: { label: "Không chạm tới được" }, info: "Giao diện không phải ngôn ngữ (API, cơ sở dữ liệu), thế giới vật lý, trạng thái sống (giờ, giá, cảm biến) → trình duyệt, robot, đồng hồ, dữ liệu thị trường." },
      { id: "la1", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [-1, -0.1, 0.05], to: [-3.2, -0.45, 0.05], route: "direct", tone: "amber", dashed: true } },
      { id: "la2", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [0.1, -1, 0.05], to: [0.45, -3.3, 0.05], route: "direct", tone: "violet", dashed: true } },
      { id: "la3", shape: "link", at: [0, 0, 0], hidden: true, props: { from: [1, 0.1, 0.05], to: [3.1, 0.55, 0.05], route: "direct", tone: "green", dashed: true } },

      // --- B: Toolformer ---
      { id: "txt", shape: "note", at: [-4, -9, 0], hidden: true, name: "Văn bản huấn luyện", props: { size: 13, title: "Văn bản huấn luyện", lines: ["Pittsburgh còn gọi là Thành phố Thép."] } },
      { id: "st1", shape: "box", at: [-6, -2, 0], hidden: true, name: "Bước 1", props: { w: 1.4, d: 1.4, h: 0.5, tone: "indigo", top: "1", label: "Lấy mẫu lời gọi" }, info: "Chọn các vị trí mà xác suất bắt đầu một lời gọi API vượt ngưỡng τs; lấy mẫu vài lời gọi ứng viên bằng vài ví dụ mẫu." },
      { id: "st2", shape: "box", at: [-3, -5, 0], hidden: true, name: "Bước 2", props: { w: 1.4, d: 1.4, h: 0.5, tone: "violet", top: "2", label: "Thực thi" }, info: "Chạy thật các lời gọi API để lấy kết quả." },
      { id: "st3", shape: "box", at: [0, -8, 0], hidden: true, name: "Bước 3", props: { w: 1.4, d: 1.4, h: 0.5, tone: "pink", top: "3", label: "Lọc theo loss" }, info: "Giữ lời gọi nếu có nó (kèm kết quả) làm loss của các token phía sau giảm ít nhất τf so với không gọi / gọi mà không có kết quả." },
      { id: "ftB", shape: "chip", at: [3, -11, 0], hidden: true, name: "Fine-tune", props: { w: 1.4, top: "6B", topSize: 12, label: "Fine-tune GPT-J" } },
      { id: "qaB", shape: "server", at: [-0.6, -2.6, 0], hidden: true, name: "API hỏi đáp", props: { units: 1, label: "API hỏi đáp" } },
      { id: "lossB", shape: "bars", at: [3.6, -4.4, 0], hidden: true, name: "Loss", props: { values: [2.4, 2.3, 1.1], labels: ["không gọi", "gọi, ẩn KQ", "gọi + KQ"], gap: 2.2, bw: 0.7, maxH: 1.6, tone: "slate", highlight: 2, hlTone: "green" }, info: "Ví dụ minh họa: nếu thêm lời gọi kèm kết quả làm loss giảm đủ nhiều thì giữ lời gọi đó trong dữ liệu." },

      // --- C: một vòng function calling ---
      { id: "uC", shape: "person", at: [-4.5, 14.5, 0], hidden: true, name: "Người dùng", props: { tone: "amber", label: "Người dùng" } },
      { id: "lmC", shape: "chip", at: [-1.5, 11.5, 0], hidden: true, name: "LLM", props: { w: 1.6, label: "LLM" } },
      { id: "hC", shape: "box", at: [1.5, 8.5, 0], hidden: true, name: "Harness", props: { w: 1.4, d: 1.4, h: 0.6, tone: "slate", top: "✓", topSize: 15, label: "Harness" }, info: "Phần mềm bao quanh mô hình: kiểm tra JSON theo schema, gọi hàm thật, gửi kết quả về." },
      { id: "toolC", shape: "server", at: [4.5, 5.5, 0], hidden: true, name: "get_weather", props: { units: 2, label: "get_weather" } },
      { id: "schemaC", shape: "note", at: [-1.5, 11.5, 0], hidden: true, name: "Schema công cụ", props: { z: 1.7, mono: true, size: 12, tone: "indigo", title: "Schema (gửi kèm prompt)", lines: ['{"name": "get_weather",', ' "description": "Thời tiết hiện tại",', ' "parameters": {"city": "string"},', ' "required": ["city"]}'] } },
      { id: "callC", shape: "note", at: [4, 11, 0], hidden: true, name: "tool_call", props: { mono: true, size: 12, tone: "violet", title: "Mô hình sinh", lines: ['{"name": "get_weather",', ' "arguments": {"city": "Stanford"}}'] } },
      { id: "resC", shape: "note", at: [4.5, 5.5, 0], hidden: true, name: "Kết quả", props: { z: 1.9, mono: true, size: 12, tone: "green", title: "Công cụ trả về", lines: ['{"temp_f": 74, "conditions": "sunny"}'] } },
      { id: "ansC", shape: "bubble", at: [-5.4, 15.4, 0], hidden: true, props: { text: "“Stanford đang 74°F, trời nắng.”", tone: "green", z: 2.1 } },

      // --- D: thử tay chọn công cụ ---
      { id: "lmD", shape: "chip", at: [12, 0, 0], hidden: true, name: "LLM", props: { w: 1.7, label: "LLM" } },
      { id: "tCalc", shape: "box", at: [11.2, 5.8, 0], hidden: true, name: "calculator", props: { w: 1.2, d: 1.2, h: 0.6, tone: "amber", top: "×÷", topSize: 14, label: "calculator" } },
      { id: "tWeather", shape: "server", at: [13.4, 3.6, 0], hidden: true, name: "get_weather", props: { units: 1, label: "get_weather" } },
      { id: "tCal", shape: "box", at: [15.6, 1.4, 0], hidden: true, name: "calendar", props: { w: 1.2, d: 1.2, h: 0.6, tone: "green", top: "31", topSize: 14, label: "calendar" } },
      { id: "tSearch", shape: "server", at: [17.8, -0.8, 0], hidden: true, name: "web_search", props: { units: 2, tone: "violet", label: "web_search" } },
      { id: "qD", shape: "note", at: [12, 0, 0], hidden: true, name: "Câu hỏi", props: { z: 1.6, title: "Câu hỏi", lines: [""], tone: "amber", size: 13 } },
      { id: "callD", shape: "note", at: [15, -3, 0], hidden: true, name: "Lời gọi", props: { z: 0.8, anchor: "start", mono: true, title: "tool_call", lines: [""], tone: "violet", size: 12 } },

      // --- E: mở rộng ---
      { id: "scaleE", shape: "bars", at: [-15.5, 1.5, 0], hidden: true, name: "Số công cụ", props: { values: [Math.log10(5), Math.log10(234), Math.log10(1600), Math.log10(16000)], labels: ["Toolformer", "ToolkenGPT", "Gorilla", "ToolLLM"], showValues: true, format: function (v) { return Math.round(Math.pow(10, v)).toLocaleString("vi-VN"); }, gap: 2.1, bw: 0.8, maxH: 2.6, tone: "indigo", highlight: 3, hlTone: "pink" }, info: "Theo bảng so sánh trong bài giảng: Toolformer 5 công cụ, ToolkenGPT 234, Gorilla ~1,6 nghìn, ToolLLM ~16 nghìn API." },
      { id: "lblE", shape: "label", at: [-14.5, 5.2, 0], hidden: true, props: { text: "Số công cụ / API (thang log)", size: 12 } },
      { id: "shelfE", shape: "dots", at: [-10.5, -3.5, 0], hidden: true, name: "Kho API", props: { size: [5, 3.4], points: [[-2, -1.2], [-1.4, 0.4], [-0.8, -0.6], [-0.2, 1.1], [0.3, -1.3], [0.7, 0.2], [1.3, -0.5], [1.9, 1.0], [-1.9, 1.2], [1.6, -1.3], [-0.5, 0.0], [0.9, 1.3], [2.1, 0.1], [-1.2, -1.4]], query: [0.6, 0.3], radius: 0.9, highlight: [5, 6, 10], tone: "slate", label: "Kho hàng nghìn API" }, info: "Không thể nhét mô tả của hàng nghìn API vào prompt. ToolLLM dùng một API retriever; Gorilla huấn luyện kèm truy xuất tài liệu API." },
      { id: "retE", shape: "box", at: [-5.6, -4.4, 0], hidden: true, name: "API retriever", props: { w: 1.3, d: 1.3, h: 0.6, tone: "violet", top: "top-3", topSize: 11, label: "API retriever" } },

      // --- F: ba thế hệ giao diện ---
      { id: "pRest", shape: "slab", at: [-4, -16, 0], hidden: true, name: "REST", props: { w: 3, d: 3, h: 0.35, tone: "slate", label: "REST · cho người" }, info: "Endpoint + tài liệu; mỗi dịch vụ một kiểu xác thực; LLM phải đọc tài liệu và tự viết request; không có hợp đồng máy đọc được." },
      { id: "pFc", shape: "slab", at: [0, -20, 0], hidden: true, name: "Function calling", props: { w: 3, d: 3, h: 0.35, tone: "indigo", label: "Function calling · cho mô hình" }, info: "Mỗi công cụ một JSON schema; mô hình sinh tên + tham số; harness kiểm tra và gọi. Schema nằm trong code của từng ứng dụng." },
      { id: "pMcp", shape: "slab", at: [4, -24, 0], hidden: true, name: "MCP", props: { w: 3, d: 3, h: 0.35, tone: "green", label: "MCP · cho cả hệ sinh thái" }, info: "Một giao thức cho mọi client; server cung cấp tools, resources, prompts; khám phá lúc chạy; viết một lần, dùng ở nhiều host." },
      { id: "nRest", shape: "note", at: [-4, -16, 0], hidden: true, props: { z: 1.3, mono: true, size: 12, tone: "slate", title: "Request tự viết", lines: ["GET /v1/weather?city=SF"] } },
      { id: "nFc", shape: "note", at: [0, -20, 0], hidden: true, props: { z: 1.3, mono: true, size: 12, tone: "indigo", title: "Mô hình sinh JSON", lines: ['{"name": "get_weather",', ' "arguments": {"city": "SF"}}'] } },
      { id: "nMcp", shape: "note", at: [4, -24, 0], hidden: true, props: { z: 1.3, mono: true, size: 12, tone: "green", title: "Khám phá rồi gọi", lines: ["tools/list → tools/call"] } },

      // --- G: MCP ---
      { id: "hostG", shape: "slab", at: [-2.3, 22, 0], hidden: true, name: "MCP host", props: { w: 4.4, d: 3.6, h: 0.3, tone: "paper", sideLabel: "Host · ứng dụng AI" }, info: "Ứng dụng chứa LLM (trợ lý, IDE, agent). Mỗi kết nối tới một server do một MCP client đảm nhiệm." },
      { id: "llmG", shape: "chip", at: [-3.4, 21.2, 0.3], depth: 20, hidden: true, name: "LLM", props: { w: 1.4, label: "LLM" } },
      { id: "cliG", shape: "box", at: [-1.1, 22.9, 0.3], depth: 20, hidden: true, name: "MCP client", props: { w: 1.2, d: 1.2, h: 0.5, tone: "violet", top: "C", topSize: 13, label: "MCP client" } },
      { id: "srvW", shape: "server", at: [4.5, 20, 0], hidden: true, name: "MCP server thời tiết", props: { units: 2, tone: "green", label: "MCP server · thời tiết" } },
      { id: "srvL", shape: "server", at: [4.5, 25, 0], hidden: true, name: "MCP server LMS", props: { units: 2, tone: "green", label: "MCP server · LMS khóa học" }, info: "Ví dụ trong bài giảng: FastMCP.from_openapi biến các route REST của LMS (GET /assignments…) thành công cụ MCP (list_assignments…)." },
      { id: "listG", shape: "note", at: [6.5, 18.5, 0], hidden: true, name: "tools/list", props: { anchor: "start", mono: true, size: 12, tone: "green", title: "← tools/list (JSON-RPC 2.0, rút gọn)", lines: ['{"tools": [{"name": "weather_current",', '  "description": "Current weather…",', '  "inputSchema": {"location": "string",', '     "units": "metric | imperial"}}, …],', ' "nextCursor": "…"}'] } },
      { id: "callG", shape: "note", at: [6.5, 18.5, 0], hidden: true, name: "tools/call", props: { anchor: "start", mono: true, size: 12, tone: "violet", title: "← tools/call", lines: ['{"name": "weather_current",', ' "arguments": {"location": "Stanford",', '               "units": "imperial"}}', '→ content: [{"type": "text",', '   "text": "68F, partly cloudy…"}]'] } },

      // --- H: pass@k và pass^k ---
      { id: "passH", shape: "bars", at: [-13.5, 13, 0], hidden: true, name: "pass@k và pass^k", props: { values: [0.9, 0.9], labels: ["pass@k", "pass^k"], max: 1, maxH: 3, gap: 2.2, bw: 1, showValues: true, format: pct, tone: "green", highlight: 1, hlTone: "pink" } },
      { id: "fH", shape: "note", at: [-10, 9.5, 0], hidden: true, name: "Công thức", props: { anchor: "start", mono: true, size: 12, tone: "paper", title: "Mỗi lần chạy thành công với xác suất p", lines: ["pass@k = 1 − (1 − p)^k   ≥1 lần đúng", "pass^k = p^k             cả k lần đúng"] } },

      // --- I: lỗi thường gặp ---
      { id: "lmI", shape: "chip", at: [8, -10, 0], hidden: true, name: "LLM", props: { w: 1.5, label: "LLM" } },
      { id: "hI", shape: "box", at: [11, -13, 0], hidden: true, name: "Harness", props: { w: 1.4, d: 1.4, h: 0.6, tone: "slate", top: "✓", topSize: 15, label: "Harness" } },
      { id: "tI", shape: "server", at: [14, -16, 0], hidden: true, name: "get_weather", props: { units: 2, label: "get_weather" } },
      { id: "callI", shape: "note", at: [8, -10, 0], hidden: true, name: "Lời gọi", props: { z: 1.6, mono: true, size: 12, tone: "violet", title: "Mô hình sinh", lines: [""] } },
      { id: "errI", shape: "note", at: [13.5, -10.5, 0], hidden: true, name: "Phản hồi", props: { mono: true, size: 12, tone: "red", title: "Phản hồi", lines: [""] } },

      // --- tóm tắt ---
      { id: "s1", shape: "box", at: [-5, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "amber", top: "1", label: "Vì sao cần" } },
      { id: "s2", shape: "box", at: [-2.6, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "indigo", top: "2", label: "Học gọi công cụ" } },
      { id: "s3", shape: "box", at: [-0.2, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "violet", top: "3", label: "Hàng nghìn API" } },
      { id: "s4", shape: "box", at: [2.2, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "green", top: "4", label: "REST → MCP" } },
      { id: "s5", shape: "box", at: [4.6, 0, 0], hidden: true, props: { w: 1.5, d: 1.5, h: 0.6, tone: "red", top: "5", label: "Đánh giá & lỗi" } },
      { id: "s6", shape: "slab", at: [7.6, 0, 0], hidden: true, props: { w: 2, d: 2, h: 0.3, tone: "paper", label: "Chương 3 · sắp có →" } },
    ],

    steps: [
      // 1 · Vì sao cần công cụ
      {
        show: A,
        camera: { focus: A, pad: 0.1 },
        caption: "Ba khoảng trống của LLM: thứ không tính chính xác được, thứ chưa từng thấy, thứ không chạm tới được.",
        loop: true,
        timeline: [
          { at: 200, from: "lm", to: "calc", text: "17.423 × 892 = ?", tone: "amber", dur: 900 },
          { at: 1200, from: "calc", to: "lm", text: "15.541.316", tone: "amber", dur: 900 },
          { at: 2300, from: "lm", to: "srch", text: "tin sáng nay?", tone: "violet", dur: 900 },
          { at: 3300, from: "srch", to: "lm", text: "kết quả tìm kiếm", tone: "violet", dur: 900 },
          { at: 4400, from: "lm", to: "api", text: "giá hiện tại?", tone: "green", dur: 900 },
          { at: 5400, from: "api", to: "lm", text: "dữ liệu sống", tone: "green", dur: 900 },
          { at: 7000, pulse: "lm" },
        ],
      },
      // 2 · Toolformer
      {
        hide: A,
        show: B,
        camera: { focus: B, pad: 0.08 },
        caption: "Toolformer tự tạo dữ liệu: chèn lời gọi API vào văn bản, chỉ giữ những lời gọi giúp đoán tiếp tốt hơn.",
        loop: true,
        timeline: [
          { at: 200, pulse: "txt" },
          { at: 600, from: "st1", to: [-4, -9, 0.6], text: "chèn lời gọi", tone: "indigo", dur: 1000 },
          { at: 1650, set: "txt", props: { tone: "indigo", lines: ["Pittsburgh còn gọi là [QA(\"Pittsburgh còn tên gì?\")]", "Thành phố Thép."] } },
          { at: 2100, from: "st2", to: "qaB", text: "chạy lời gọi", tone: "violet", dur: 800 },
          { at: 3000, from: "qaB", to: [-4, -9, 0.6], text: "→ Thành phố Thép", tone: "violet", dur: 1000 },
          { at: 4050, set: "txt", props: { tone: "violet", lines: ["Pittsburgh còn gọi là [QA(\"Pittsburgh còn tên gì?\")", " → Thành phố Thép] Thành phố Thép."] } },
          { at: 4500, pulse: "lossB" },
          { at: 5200, from: "st3", to: "ftB", text: "giữ lời gọi có ích", tone: "green", dur: 900 },
          { at: 6200, pulse: "ftB" },
          { at: 8000, pulse: "st1" },
        ],
      },
      // 3 · Một vòng function calling
      {
        hide: B,
        show: C,
        camera: { focus: C.concat(C2), pad: 0.08 },
        caption: "Schema đi kèm prompt → mô hình sinh JSON → harness kiểm tra và gọi hàm thật → kết quả quay về mô hình.",
        loop: true,
        timeline: [
          { at: 200, from: "uC", to: "lmC", text: "Thời tiết Stanford?", tone: "amber", dur: 1000 },
          { at: 1300, set: "callC", visible: true },
          { at: 1400, from: "lmC", to: "hC", text: "tool_call", tone: "violet", dur: 800 },
          { at: 2300, from: "hC", to: "toolC", text: "get_weather(city)", tone: "slate", dur: 800 },
          { at: 3200, set: "resC", visible: true },
          { at: 3300, from: "toolC", to: "hC", text: "kết quả", tone: "green", dur: 800 },
          { at: 4200, from: "hC", to: "lmC", text: "kết quả", tone: "green", dur: 800 },
          { at: 5100, from: "lmC", to: "uC", text: "trả lời", tone: "green", dur: 900 },
          { at: 6050, set: "ansC", visible: true },
          { at: 8400, pulse: "uC" },
        ],
      },
      // 4 · Thử tay: chọn công cụ
      {
        hide: C.concat(C2),
        show: D,
        camera: { focus: D, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "hoi",
            label: "Câu hỏi",
            options: [
              { value: "calc", label: "Phép nhân lớn" },
              { value: "weather", label: "Thời tiết" },
              { value: "cal", label: "Ngày tháng" },
              { value: "search", label: "Tra cứu" },
              { value: "none", label: "Lời cảm ơn" },
            ],
          },
        ],
        onChange: function (s, api) {
          var p = PICK[s.hoi];
          api.setProps("qD", { lines: [p.q] });
          api.setProps("callD", { lines: p.call, mono: !!p.tool, tone: p.tool ? "violet" : "slate", title: p.tool ? "tool_call" : "Không có tool_call" });
          api.highlight(p.tool ? [p.tool] : ["lmD"]);
          api.caption("Ví dụ minh họa. " + p.why);
          api.play(p.tool ? [{ at: 100, from: "lmD", to: p.tool, text: "tool_call", tone: "violet", dur: 900 }, { at: 1100, pulse: p.tool }] : [{ at: 100, pulse: "lmD" }]);
        },
      },
      // 5 · Mở rộng tới hàng nghìn API
      {
        hide: D,
        show: E,
        camera: { focus: E, pad: 0.1 },
        caption: "Từ vài công cụ lên hàng nghìn API: không nhét hết vào prompt được, phải truy xuất đúng vài API cần dùng.",
        loop: true,
        timeline: [
          { at: 200, pulse: "scaleE" },
          { at: 1000, from: [-10.5, -3.5, 1.2], to: "retE", text: "vài API phù hợp", tone: "violet", dur: 1000 },
          { at: 2100, pulse: "retE" },
          { at: 4200, pulse: "shelfE" },
        ],
      },
      // 6 · REST → function calling → MCP
      {
        hide: E,
        show: F,
        camera: { focus: F, pad: 0.1 },
        caption: "Hai hướng: sửa mô hình cho vừa công cụ (huấn luyện lại mỗi API) — hoặc mô tả công cụ theo chuẩn để mô hình nào cũng dùng được.",
        loop: true,
        timeline: [
          { at: 0, pulse: "pRest" },
          { at: 1500, pulse: "pFc" },
          { at: 3000, pulse: "pMcp" },
          { at: 5000, pulse: "nMcp" },
        ],
      },
      // 7 · MCP
      {
        hide: F,
        show: ["hostG", "llmG", "cliG", "srvW", "srvL"],
        camera: { focus: G, pad: 0.08 },
        caption: "Host chứa LLM; mỗi MCP client nối tới một MCP server. Server cung cấp tools, resources và prompts; giao tiếp bằng JSON-RPC 2.0.",
        loop: true,
        timeline: [
          { at: 200, from: "cliG", to: "srvW", text: "tools/list", tone: "violet", dur: 900 },
          { at: 1200, from: "srvW", to: "cliG", text: "danh sách công cụ", tone: "green", dur: 900 },
          { at: 2150, set: "listG", visible: true },
          { at: 4300, set: "listG", visible: false },
          { at: 4400, from: "llmG", to: "cliG", text: "dùng weather_current", tone: "indigo", dur: 800 },
          { at: 5300, from: "cliG", to: "srvW", text: "tools/call", tone: "violet", dur: 900 },
          { at: 6250, set: "callG", visible: true },
          { at: 6300, from: "srvW", to: "llmG", text: "content", tone: "green", dur: 1100 },
          { at: 9400, pulse: "srvL" },
        ],
      },
      // 8 · Thử tay: pass@k vs pass^k
      {
        hide: G,
        show: H,
        camera: { focus: H, pad: 0.12 },
        controls: [
          { type: "range", key: "p", label: "Xác suất đúng mỗi lần (p)", min: 0.5, max: 0.99, step: 0.01, value: 0.9, format: function (v) { return Math.round(v * 100) + "%"; } },
          { type: "range", key: "k", label: "Số lần chạy (k)", min: 1, max: 8, step: 1, value: 4, format: function (v) { return String(Math.round(v)); } },
        ],
        onChange: function (s, api) {
          var k = Math.round(s.k);
          var at = 1 - Math.pow(1 - s.p, k);
          var all = Math.pow(s.p, k);
          api.setProps("passH", { values: [at, all], labels: ["pass@" + k, "pass^" + k] });
          api.caption(
            "Ví dụ minh họa, giả sử các lần chạy độc lập: p = " + Math.round(s.p * 100) + "%, k = " + k + "\npass@" + k + " = " + pct(at) + " (ít nhất 1 lần đúng) · pass^" + k + " = " + pct(all) + " (cả " + k + " lần đều đúng)"
          );
        },
      },
      // 9 · Thử tay: lỗi thường gặp
      {
        hide: H,
        show: ["lmI", "hI", "tI", "callI", "errI"],
        camera: { focus: I, pad: 0.1 },
        controls: [
          {
            type: "choice",
            key: "loi",
            label: "Kiểu lỗi",
            options: [
              { value: "args", label: "Sai tham số" },
              { value: "ghost", label: "Công cụ không tồn tại" },
              { value: "loop", label: "Lặp vô tận" },
            ],
          },
        ],
        onChange: function (s, api) {
          var f = FAIL[s.loi];
          api.setProps("callI", { lines: f.call });
          api.setProps("errI", { lines: f.err, title: f.loop ? "Công cụ trả về" : "Harness từ chối" });
          api.caption("Ví dụ minh họa. " + f.cap);
          if (f.loop) {
            api.highlight(["tI"]);
            api.play(
              [
                { at: 0, from: "lmI", to: "hI", text: "gọi lại", tone: "violet", dur: 600 },
                { at: 650, from: "hI", to: "tI", text: "tools/call", tone: "slate", dur: 600 },
                { at: 1300, from: "tI", to: "lmI", text: "503", tone: "red", dur: 800 },
              ],
              { loop: true }
            );
          } else {
            api.highlight(["hI"]);
            api.play([
              { at: 100, from: "lmI", to: "hI", text: "tool_call", tone: "violet", dur: 800 },
              { at: 1000, from: "hI", to: "lmI", text: "lỗi kiểm tra", tone: "red", dur: 800 },
            ]);
          }
        },
      },
      // 10 · Tóm tắt
      {
        hide: I,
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
