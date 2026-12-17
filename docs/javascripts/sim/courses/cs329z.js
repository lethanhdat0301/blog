// Danh mục khóa Stanford CS329Z "Engineering AI Agents" (Fall 2026) — nguồn: https://cs329z.stanford.edu/
// Trang bản đồ khóa, menu trong bài, nút "Bài tiếp theo" và thanh tiến độ đều đọc từ đây.
// Thêm bài: tạo docs/mo-phong/<slug>.md + docs/javascripts/sim/lessons/<slug>.js, đặt ready: true, cập nhật steps, thêm vào nav.
Sim.course("cs329z", {
  title: "CS329Z · Kỹ nghệ AI Agent",
  short: "CS329Z",
  source: "https://cs329z.stanford.edu/",
  chapters: [
    {
      title: "Chương 1 · Nền tảng",
      lessons: [
        { slug: "cs329z/agent-la-gi", title: "Agentic system là gì?", short: "Từ một mô hình đơn lẻ đến hệ thống AI phức hợp; giải phẫu một agent và các thách thức lớn.", icon: "🤖", steps: 1, ready: true, placeholder: true, video: "DGI4vucR71w", slides: "https://web.stanford.edu/class/cs329z/slides/lecture01.pdf" },
        { slug: "cs329z/llm-cho-nguoi-xay-agent", title: "LLM cho người xây agent", short: "Giải mã token, attention & độ dài ngữ cảnh, huấn luyện, suy luận, đầu ra có cấu trúc, context engineering.", icon: "🧠", steps: 1, ready: true, placeholder: true, video: "Vr1NzH8bT44", slides: "https://web.stanford.edu/class/cs329z/slides/lecture02.pdf" },
      ],
    },
    {
      title: "Chương 2 · Khối xây dựng",
      lessons: [
        { slug: "cs329z/rag", title: "RAG — truy xuất để trả lời", short: "Chunking, HNSW, BM25 vs dense vs hybrid, reranking, ColBERT, agentic RAG và các kiểu lỗi.", icon: "📚", steps: 1, ready: true, placeholder: true, video: "psLc-46GqY0", slides: "https://web.stanford.edu/class/cs329z/slides/lecture03.pdf" },
        { slug: "cs329z/tool-use-mcp", title: "Tool use, Function calling & MCP", short: "Vì sao LLM cần công cụ, Toolformer, Gorilla/ToolLLM, từ REST tới MCP, đánh giá và lỗi thường gặp.", icon: "🔧", steps: 1, ready: true, placeholder: true, video: "s0S38lz6O7M", slides: "https://web.stanford.edu/class/cs329z/slides/lecture04.pdf" },
      ],
    },
    {
      title: "Chương 3 · Framework & thiết kế",
      lessons: [
        { slug: "cs329z/framework-dieu-phoi", title: "Framework & điều phối", short: "DSPy, LangGraph, các agent harness mã nguồn mở, điều phối bền vững và quan sát hệ thống.", icon: "🧩", steps: 0, ready: false, video: "q0Q-Hy8TTps", slides: "https://web.stanford.edu/class/cs329z/slides/lecture05.pdf" },
        { slug: "cs329z/mau-thiet-ke-agent", title: "Mẫu thiết kế agent", short: "Workflow vs agent, ReAct, Reflexion, CodeAct, ReWOO và các mẫu quản lý ngữ cảnh.", icon: "🏗️", steps: 0, ready: false, video: "JC_pLC5EX_w", slides: "https://web.stanford.edu/class/cs329z/slides/lecture06.pdf" },
      ],
    },
    {
      title: "Chương 4 · Bộ nhớ & đa agent",
      lessons: [
        { slug: "cs329z/bo-nho-agent", title: "Kiến trúc bộ nhớ", short: "Bốn loại bộ nhớ, thư viện kỹ năng, MemGPT, hợp nhất phản tư và bảo trì bộ nhớ.", icon: "🗂️", steps: 0, ready: false, video: "qh5tP6PBZ6U", slides: "https://web.stanford.edu/class/cs329z/slides/lecture07.pdf" },
        { slug: "cs329z/he-da-agent", title: "Hệ đa agent", short: "Một hay nhiều agent, orchestrator/swarm, giao thức A2A, hạ tầng phối hợp và vì sao hệ đa agent hỏng.", icon: "👥", steps: 0, ready: false, video: "TlX_ft_PQIM", slides: "https://web.stanford.edu/class/cs329z/slides/lecture08.pdf" },
      ],
    },
    {
      title: "Chương 5 · Tối ưu",
      lessons: [
        { slug: "cs329z/toi-uu", title: "Tối ưu prompt & trọng số", short: "MIPROv2, GEPA, SFT trên lượt chạy agent, PPO/GRPO và khi nào nên tối ưu prompt hay trọng số.", icon: "⚙️", steps: 0, ready: false, video: "e_m99aR7_3Q", slides: "https://web.stanford.edu/class/cs329z/slides/lecture09.pdf" },
      ],
    },
    {
      title: "Chương 6 · Dữ liệu",
      lessons: [
        { slug: "cs329z/du-lieu-cho-agent", title: "Agent cần dữ liệu gì?", short: "Vết chạy, minh họa, phản hồi; dữ liệu cho tối ưu vs đánh giá; vòng quay dữ liệu và dữ liệu tổng hợp.", icon: "🧪", steps: 0, ready: false, video: "HbgZFwWj4vY", slides: "https://web.stanford.edu/class/cs329z/slides/lecture11.pdf" },
        { slug: "cs329z/chon-loc-du-lieu", title: "Chọn lọc & chất lượng dữ liệu", short: "Tìm dữ liệu nhiều thông tin nhất, lọc và chọn mẫu, benchmark nhỏ mà trúng đích, gán nhãn.", icon: "🧹", steps: 0, ready: false, video: "y2cwbmOy12U", slides: "https://web.stanford.edu/class/cs329z/slides/lecture12.pdf" },
      ],
    },
    {
      title: "Chương 7 · Đánh giá",
      lessons: [
        { slug: "cs329z/thiet-ke-benchmark", title: "Nền tảng đánh giá & thiết kế benchmark", short: "Vì sao đánh giá agent khó, khung 4 thành phần (yêu cầu, môi trường, điểm dừng, chấm điểm).", icon: "📏", steps: 0, ready: false, video: "_iVIugwpiUI", slides: "https://web.stanford.edu/class/cs329z/slides/lecture13.pdf" },
        { slug: "cs329z/llm-as-judge", title: "LLM-as-Judge & hạ tầng đánh giá", short: "Ba loại grader, thiết kế prompt chấm điểm, thiên lệch, pass@k vs pass^k, thiết kế harness đánh giá.", icon: "⚖️", steps: 0, ready: false, video: "J61-q-mk9y0", slides: "https://web.stanford.edu/class/cs329z/slides/lecture15.pdf" },
      ],
    },
    {
      title: "Chương 8 · An toàn",
      lessons: [
        { slug: "cs329z/an-toan-guardrails", title: "An toàn & guardrails", short: "Rủi ro quyền riêng tư, prompt injection gián tiếp, red-teaming, sandbox, phân quyền, human-in-the-loop.", icon: "🛡️", steps: 0, ready: false, video: "svGRZtwuUs4", slides: "https://web.stanford.edu/class/cs329z/slides/lecture17.pdf" },
      ],
    },
    {
      title: "Chương 9 · Coding & agent chủ động",
      lessons: [
        { slug: "cs329z/coding-agent", title: "Coding agent", short: "Kiến trúc SWE-agent, Claude Code, OpenHands; scaffold là quyết định thiết kế; SWE-bench trong thực tế.", icon: "💻", steps: 0, ready: false, video: "kx6314HoVPI", slides: "https://web.stanford.edu/class/cs329z/slides/lecture18.pdf" },
        { slug: "cs329z/agent-chu-dong", title: "Agent chủ động", short: "Từ phản ứng sang chủ động: mô hình người dùng tổng quát, dự đoán hành động tiếp theo, khi nào nên tự làm.", icon: "🔔", steps: 0, ready: false, video: "qGPH0rxoBwE", slides: "https://web.stanford.edu/class/cs329z/slides/lecture19.pdf" },
      ],
    },
  ],
});
