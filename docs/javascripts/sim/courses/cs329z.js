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
        { slug: "cs329z/agent-la-gi", title: "Agentic system là gì?", short: "Từ một mô hình đơn lẻ đến hệ thống AI phức hợp; giải phẫu một agent và các thách thức lớn.", icon: "🤖", steps: 10, ready: true, video: "DGI4vucR71w", slides: "https://web.stanford.edu/class/cs329z/slides/lecture01.pdf" },
        { slug: "cs329z/llm-cho-nguoi-xay-agent", title: "LLM cho người xây agent", short: "Giải mã token, attention & độ dài ngữ cảnh, huấn luyện, suy luận, đầu ra có cấu trúc, context engineering.", icon: "🧠", steps: 11, ready: true, video: "Vr1NzH8bT44", slides: "https://web.stanford.edu/class/cs329z/slides/lecture02.pdf" },
      ],
    },
    {
      title: "Chương 2 · Khối xây dựng",
      lessons: [
        { slug: "cs329z/rag", title: "RAG — truy xuất để trả lời", short: "Chunking, HNSW, BM25 vs dense vs hybrid, reranking, ColBERT, agentic RAG và các kiểu lỗi.", icon: "📚", steps: 12, ready: true, video: "psLc-46GqY0", slides: "https://web.stanford.edu/class/cs329z/slides/lecture03.pdf" },
        { slug: "cs329z/tool-use-mcp", title: "Tool use, Function calling & MCP", short: "Vì sao LLM cần công cụ, Toolformer, Gorilla/ToolLLM, từ REST tới MCP, đánh giá và lỗi thường gặp.", icon: "🔧", steps: 10, ready: true, video: "s0S38lz6O7M", slides: "https://web.stanford.edu/class/cs329z/slides/lecture04.pdf" },
      ],
    },
    {
      title: "Chương 3 · Framework & thiết kế",
      lessons: [
        { slug: "cs329z/framework-dieu-phoi", title: "Framework & điều phối", short: "DSPy, LangGraph, các agent harness mã nguồn mở, điều phối bền vững và quan sát hệ thống.", icon: "🧩", steps: 11, ready: true, video: "q0Q-Hy8TTps", slides: "https://web.stanford.edu/class/cs329z/slides/lecture05.pdf" },
        { slug: "cs329z/mau-thiet-ke-agent", title: "Mẫu thiết kế agent", short: "Workflow vs agent, ReAct, Reflexion, CodeAct, ReWOO và các mẫu quản lý ngữ cảnh.", icon: "🏗️", steps: 11, ready: true, video: "JC_pLC5EX_w", slides: "https://web.stanford.edu/class/cs329z/slides/lecture06.pdf" },
      ],
    },
    {
      title: "Chương 4 · Bộ nhớ & đa agent",
      lessons: [
        { slug: "cs329z/bo-nho-agent", title: "Kiến trúc bộ nhớ", short: "Bốn loại bộ nhớ, thư viện kỹ năng, MemGPT, hợp nhất phản tư và bảo trì bộ nhớ.", icon: "🗂️", steps: 11, ready: true, video: "qh5tP6PBZ6U", slides: "https://web.stanford.edu/class/cs329z/slides/lecture07.pdf" },
        { slug: "cs329z/he-da-agent", title: "Hệ đa agent", short: "Một hay nhiều agent, orchestrator/swarm, giao thức A2A, hạ tầng phối hợp và vì sao hệ đa agent hỏng.", icon: "👥", steps: 11, ready: true, video: "TlX_ft_PQIM", slides: "https://web.stanford.edu/class/cs329z/slides/lecture08.pdf" },
      ],
    },
    {
      title: "Chương 5 · Tối ưu",
      lessons: [
        { slug: "cs329z/toi-uu", title: "Tối ưu prompt & trọng số", short: "Bootstrap ví dụ, OPRO, MIPROv2, GEPA; SFT, PPO/GRPO, chưng cất on-policy; agent tự tối ưu; chọn prompt hay trọng số.", icon: "⚙️", steps: 11, ready: true, video: "e_m99aR7_3Q", slides: "https://web.stanford.edu/class/cs329z/slides/lecture09.pdf" },
      ],
    },
    {
      title: "Chương 6 · Dữ liệu",
      lessons: [
        { slug: "cs329z/du-lieu-cho-agent", title: "Agent cần dữ liệu gì?", short: "Lượt chạy và môi trường, mặt nạ loss, nguồn phần thưởng; năm nguồn dữ liệu; lách phần thưởng và dính harness.", icon: "🧪", steps: 12, ready: true, video: "HbgZFwWj4vY", slides: "https://web.stanford.edu/class/cs329z/slides/lecture11.pdf" },
        { slug: "cs329z/chon-loc-du-lieu", title: "Chọn lọc & chất lượng dữ liệu", short: "Ba cách dữ liệu hỏng; vòng chọn tác vụ; chọn lượt chạy để bắt chước; nhiều hay tốt; đa dạng.", icon: "🧹", steps: 12, ready: true, video: "y2cwbmOy12U", slides: "https://web.stanford.edu/class/cs329z/slides/lecture12.pdf" },
      ],
    },
    {
      title: "Chương 7 · Đánh giá",
      lessons: [
        { slug: "cs329z/thiet-ke-benchmark", title: "Nền tảng đánh giá & thiết kế benchmark", short: "Benchmark cho LM và cho agent; đề bài, môi trường, cách chấm, giao thức; bảy tính chất; điểm số đáng tin.", icon: "📏", steps: 12, ready: true, video: "_iVIugwpiUI", slides: "https://web.stanford.edu/class/cs329z/slides/lecture13.pdf" },
        { slug: "cs329z/llm-as-judge", title: "LLM-as-Judge & hạ tầng đánh giá", short: "Code, người hay LM chấm; G-Eval, sở thích của người, chấm hành động; thiên kiến vị trí và độ dài; pass@k và pass^k.", icon: "⚖️", steps: 12, ready: true, video: "J61-q-mk9y0", slides: "https://web.stanford.edu/class/cs329z/slides/lecture15.pdf" },
      ],
    },
    {
      title: "Chương 8 · An toàn",
      lessons: [
        { slug: "cs329z/an-toan-guardrails", title: "An toàn & guardrails", short: "Mô hình đe dọa; bốn cách agent tự hỏng; prompt injection gián tiếp; lạm dụng và thông đồng; tấn công thích nghi; Hai LLM và CaMeL.", icon: "🛡️", steps: 12, ready: true, video: "svGRZtwuUs4", slides: "https://web.stanford.edu/class/cs329z/slides/lecture17.pdf" },
      ],
    },
    {
      title: "Chương 9 · Coding & agent chủ động",
      lessons: [
        { slug: "cs329z/coding-agent", title: "Coding agent", short: "Coding agent = ReAct trong terminal; từ trình biên dịch tới LM; chấm bằng test; SWE-bench; giao diện agent–máy tính; phổ scaffold; benchmark mới.", icon: "💻", steps: 12, ready: true, video: "kx6314HoVPI", slides: "https://web.stanford.edu/class/cs329z/slides/lecture18.pdf" },
        { slug: "cs329z/agent-chu-dong", title: "Agent chủ động", short: "Bị động hay chủ động; quan sát, mô hình hóa, dự đoán, hành động; vòng luôn bật; GUM và cổng GUMBO; dự đoán hành động; chấm và quyền riêng tư.", icon: "🔔", steps: 12, ready: true, video: "qGPH0rxoBwE", slides: "https://web.stanford.edu/class/cs329z/slides/lecture19.pdf" },
      ],
    },
  ],
});
