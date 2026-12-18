---
title: CS329Z · Kỹ nghệ AI Agent
description: Tóm tắt tiếng Việt khóa Stanford CS329Z "Engineering AI Agents" (mùa thu 2026) dưới dạng 16 bài mô phỏng tương tác — RAG, tool use & MCP, framework, bộ nhớ, đa agent, tối ưu, dữ liệu, đánh giá, an toàn, coding agent.
hide:
  - navigation
---

<div class="hero hero-sec" markdown>
<div class="hero-badge">🎓 Stanford · CS 329Z · Mùa thu 2026</div>
<h1>Kỹ nghệ AI Agent</h1>
<p class="lead">Tóm tắt tiếng Việt khóa <em>Engineering AI Agents</em>: từ một lời gọi LLM, tới hệ thống AI phức hợp, tới agent tự hành — dựng thành 16 bài mô phỏng tương tác.</p>
<div class="hero-pills">
<span class="pill">🧭 9 chương</span>
<span class="pill">🧊 16 bài mô phỏng</span>
<span class="pill">🎙️ 3 buổi khách mời</span>
<span class="pill">✅ Trọn khóa · 16/16 bài</span>
</div>
</div>

## Khóa học nói về gì?

Ứng dụng AI ngày nay hiếm khi chỉ là **một mô hình ngôn ngữ**. Chúng là **hệ thống AI phức hợp** (compound AI system): nhiều thành phần phối hợp — LLM, bộ truy xuất, công cụ, bộ tối ưu. Khóa CS329Z dạy cách **thiết kế và xây dựng** những hệ thống như vậy: chọn bài toán đáng làm, chia nhỏ vấn đề, chọn thành phần phù hợp, thu thập và làm sạch dữ liệu, xây bộ đánh giá, và cân nhắc các đánh đổi khi đưa vào thực tế.

Sinh viên **tự xây các khối cốt lõi từ đầu** (RAG, tool use, vòng lặp agent) trước, rồi mới học cách các framework như DSPy trừu tượng hóa chúng.

| | |
|---|---|
| **Giảng viên** | Diyi Yang, Michael Ryan, John Yang |
| **Trợ giảng** | Owen Queen, Anusheh Chaudry, Shreyas Sharma, Houjun Liu |
| **Yêu cầu nền** | Rất nên học trước CS224N, CS224V hoặc CS336 — hoặc có nền tảng LLM tương đương |
| **Hình thức** | 2 bài tập lớn, 1 đồ án cả quý, video trình bày bài báo, chấm chéo |
| **Trang gốc** | [cs329z.stanford.edu](https://cs329z.stanford.edu/) — lịch học, slide, video, bài đọc |

!!! note "Về nội dung ở đây"
    Đây là **bản tóm tắt bằng tiếng Việt** do module này tự biên soạn từ slide, mô tả bài giảng và bài đọc công khai của khóa — không phải tài liệu chính thức của Stanford. Hình minh họa là mô phỏng tự dựng; ví dụ tự nghĩ ra đều được ghi là *ví dụ minh họa*. Luôn đối chiếu với slide và video gốc (link ở cuối mỗi bài).

## Bản đồ khóa học

<div class="sim-course-map" data-course="cs329z" markdown>

- [Bài 1 · Agentic system là gì?](agent-la-gi.md)
- [Bài 2 · LLM cho người xây agent](llm-cho-nguoi-xay-agent.md)
- [Bài 3 · RAG — truy xuất để trả lời](rag.md)
- [Bài 4 · Tool use, Function calling & MCP](tool-use-mcp.md)
- [Bài 5 · Framework & điều phối](framework-dieu-phoi.md)
- [Bài 6 · Mẫu thiết kế agent](mau-thiet-ke-agent.md)
- [Bài 7 · Kiến trúc bộ nhớ](bo-nho-agent.md)
- [Bài 8 · Hệ đa agent](he-da-agent.md)
- [Bài 9 · Tối ưu prompt & trọng số](toi-uu.md)
- [Bài 10 · Agent cần dữ liệu gì?](du-lieu-cho-agent.md)
- [Bài 11 · Chọn lọc & chất lượng dữ liệu](chon-loc-du-lieu.md)
- [Bài 12 · Nền tảng đánh giá & thiết kế benchmark](thiet-ke-benchmark.md)
- [Bài 13 · LLM-as-Judge & hạ tầng đánh giá](llm-as-judge.md)
- [Bài 14 · An toàn & guardrails](an-toan-guardrails.md)
- [Bài 15 · Coding agent](coding-agent.md)
- [Bài 16 · Agent chủ động](agent-chu-dong.md)

</div>

## Hai bài tập lớn

=== "HW1 · Tự xây agent harness"

    Xây **trợ lý AI nội bộ cho một công ty** từ con số 0 — **không dùng framework agent nào**, chỉ có một lời gọi chat-completion và code tự viết. Bắt đầu bằng pipeline LLM truy xuất và suy luận trên một kho email doanh nghiệp thật, rồi phát triển thành một harness agent đầy đủ: công cụ, terminal, bộ nhớ và con người trong vòng lặp.

    Liên quan: [Bài 3 · RAG](rag.md), [Bài 4 · Tool use & MCP](tool-use-mcp.md).

=== "HW2 · Đánh giá một agent"

    Cho sẵn một agent, thiết kế **bộ đánh giá toàn diện**: grader bằng code, ít nhất một bài đánh giá kiểu *LLM-as-judge*, các tác vụ benchmark dựng theo **khung 4 thành phần** (yêu cầu, môi trường, điều kiện dừng, bộ chấm điểm) và phân tích lỗi.

    Liên quan: [Bài 12 · Thiết kế benchmark](thiet-ke-benchmark.md), [Bài 13 · LLM-as-Judge](llm-as-judge.md).

Sau mỗi bài tập có một **buổi vấn đáp 15 phút** về bài đã nộp — sinh viên phải giải thích quyết định thiết kế và đánh đổi của chính mình.

??? abstract "Cách tính điểm của khóa gốc"
    | Hạng mục | Tỉ trọng |
    |---|---|
    | Đồ án (đề xuất 5%, báo cáo giữa kỳ 5%, demo giữa kỳ 5%, bài nộp cuối 15%, demo cuối 10%) | 40% |
    | Bài tập (HW1, HW2) | 15% |
    | Vấn đáp sau bài tập | 15% |
    | Video trình bày một bài báo về agent (10–15 phút) | 10% |
    | Chấm chéo (video, demo giữa kỳ, đánh giá HW2, demo cuối) | 20% |

## Buổi khách mời

Ba buổi này **không có mô phỏng**: phần tóm tắt dưới đây chỉ dựa trên **mô tả chính thức** trên trang khóa học (không dựa trên nội dung video).

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=7GW-9ug2nvw" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/7GW-9ug2nvw/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>Terminal-Bench — Ryan Marten & Alex Shaw</strong><small>Hai đồng tác giả Terminal-Bench (Laude Institute) nói về cách đo xem agent làm tốt tới đâu các tác vụ thật trong môi trường dòng lệnh.</small></span>
</a>
<a class="video-card" href="https://www.youtube.com/watch?v=aDHf1r6ZZRA" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/aDHf1r6ZZRA/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>Trò chuyện với Andrew Ng</strong><small>Buổi trò chuyện do Diyi Yang dẫn với Andrew Ng — nhà sáng lập DeepLearning.AI, đồng sáng lập Coursera, người dẫn dắt Google Brain thuở đầu.</small></span>
</a>
<a class="video-card" href="https://www.youtube.com/watch?v=heiGKFgvJvk" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/heiGKFgvJvk/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>SWE-bench — Carlos Jimenez & Alexander Wettig</strong><small>Hai tác giả SWE-bench (Anthropic) nói về quá trình phát triển và tương lai của việc đánh giá năng lực lập trình của mô hình.</small></span>
</a>
</div>

## Nguồn

- Trang khóa học: [cs329z.stanford.edu](https://cs329z.stanford.edu/) · [Logistics](https://cs329z.stanford.edu/logistics.html)
- Slide từng bài: `https://web.stanford.edu/class/cs329z/slides/lectureNN.pdf` (link cụ thể ở cuối mỗi bài)
- Video: kênh YouTube Stanford Online
