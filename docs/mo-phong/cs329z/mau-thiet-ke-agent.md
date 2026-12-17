---
title: "Bài 6 · Mẫu thiết kế agent"
description: "CS329Z bài 6 — workflow hay agent, năm mẫu workflow, STORM và Archon, ReAct, Reflexion, CodeAct, ReWOO và LLMCompiler, năm mẫu quản lý ngữ cảnh, và harness tối giản Pi. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 6 · Mẫu thiết kế agent

<p class="sim-lead">Tóm tắt bài giảng 6 của Stanford CS329Z: giống mẫu thiết kế trong kỹ nghệ phần mềm, hệ agent cũng có những lời giải lặp lại. Bài này đi qua các mẫu cho workflow, các mẫu để agent suy luận và hành động, các mẫu quản lý ngữ cảnh, rồi mổ xẻ một harness thật.</p>

<div class="sim-lesson" data-sim="cs329z/mau-thiet-ke-agent" markdown>

<div class="sim-goals" markdown>

- Phân biệt workflow với agent: ai giữ luồng điều khiển
- Nắm năm mẫu workflow và cách chúng ghép thành hệ thật
- Hiểu các mẫu suy luận và hành động: ReAct, Reflexion, CodeAct, lập kế hoạch rồi thực thi
- So sánh các mẫu quản lý ngữ cảnh cho agent
- Phân tích lựa chọn thiết kế của một harness thật (Pi)

</div>

<section class="sim-step" data-tag="So sánh" data-goal="0" data-short="Workflow hay agent" markdown>

## Workflow hay agent?

Mẫu thiết kế là lời giải lặp lại cho những vấn đề hay gặp. Martin Fowler gọi mẫu là thứ "nửa chín": bạn luôn phải tự hoàn thiện và chỉnh cho hợp với hệ của mình.

Câu hỏi đầu tiên luôn là: **luồng điều khiển nằm ở đâu?**

| | Workflow | Agent |
|---|---|---|
| Luồng điều khiển | code | LLM |
| Thích ứng | nhánh, tuyến, vòng lặp lập trình sẵn | tự chọn bước tiếp theo dựa trên quan sát |
| Hợp với | việc có cấu trúc rõ, lặp lại được | việc cần khám phá, quyết định linh hoạt |
| Ví dụ | phân loại ticket → tra chính sách → soạn trả lời tự động | tự điều tra và xử lý ticket bằng công cụ |

Workflow **dễ đoán** hơn; agent **linh hoạt** hơn. Hệ thật thường kết hợp cả hai.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Năm mẫu workflow" markdown>

## Thử tay: năm mẫu workflow

Theo phân loại của Anthropic ("Building effective agents"). Chọn một mẫu dưới cảnh:

| Mẫu | Ý chính | Khi nào dùng |
|---|---|---|
| **Prompt chaining** | chia bài thành chuỗi bước nhỏ; có thể đặt một **cổng** kiểm giữa chừng, trượt thì thoát | việc phức tạp mà chia nhỏ thì làm tốt hơn; đổi độ trễ lấy độ chính xác |
| **Routing** | phân loại đầu vào rồi gửi tới LLM phù hợp | nhiều loại đầu vào cần xử lý khác nhau; câu dễ gửi mô hình yếu hơn để tiết kiệm |
| **Parallelization** | chia việc cho nhiều luồng chạy cùng lúc, rồi gộp | *sectioning*: việc con độc lập; *voting*: chạy cùng đầu vào nhiều lần rồi chốt |
| **Orchestrator-workers** | một LLM tự chia việc lúc chạy và giao cho các worker | khó biết trước có bao nhiêu việc con, là việc gì |
| **Evaluator-optimizer** | một LLM sinh, một LLM chấm và nhận xét, lặp lại | có nhận xét rõ ràng nói ra được, và có LLM đủ sức đưa nhận xét đó |

Orchestrator-workers giống parallelization, khác ở chỗ việc con được **sinh ra lúc chạy** chứ không cố định từ trước. Các đầu vào và nhận xét trong cảnh là ví dụ minh họa.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="STORM & Archon" markdown>

## Ghép mẫu: STORM và Archon

Hệ thật là **tổ hợp** của các mẫu cơ bản.

**STORM** (Shao và cộng sự, 2024) viết bài kiểu Wikipedia từ một chủ đề. Bài giảng tô màu các mẫu bên trong nó:

- **Chuỗi prompt**: chủ đề → khảo sát bài liên quan → dàn ý nháp.
- **Gần với orchestrator-workers / song song**: chọn nhiều góc nhìn, mỗi góc nhìn một cuộc hỏi đáp riêng.
- **Gần với evaluator-optimizer**: "người viết" hỏi, "chuyên gia" tách truy vấn, tìm kiếm, tổng hợp rồi trả lời, lặp lại.
- **Song song**: gom các cuộc hỏi đáp và dàn ý nháp để tinh chỉnh dàn ý cuối.

Bỏ bước dàn ý, ROUGE-1 tụt từ 45,82 xuống 26,77: mỗi mẫu trong tổ hợp đều có việc của nó.

**Archon** (Saad-Falcon và cộng sự, 2024) đi xa hơn: tự **tìm** tổ hợp. Nó xếp các kỹ thuật lúc suy luận (Generator, Fuser, Critic, Ranker, Verifier, sinh và chấm unit test…) thành từng lớp, rồi dùng tối ưu Bayes để chọn cấu hình tốt nhất cho một bộ đánh giá trong một ngân sách lời gọi. Mỗi kỹ thuật có giá riêng, ví dụ Verifier tốn 2 lời gọi cho mỗi ứng viên.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="ReAct" markdown>

## Thử tay: ReAct, suy nghĩ trước khi hành động

Ngoài công cụ, ta còn phải thiết kế **cách** LLM suy luận và tương tác với môi trường. Mẫu đầu tiên là **ReAct** (Yao và cộng sự, 2022): xen kẽ *suy nghĩ* và *hành động*.

Câu hỏi trong bài báo (HotpotQA): *ngoài Apple Remote, thiết bị nào còn điều khiển được chương trình mà Apple Remote vốn được làm ra để điều khiển?* Chọn chế độ dưới cảnh:

| Chế độ | Kết quả |
|---|---|
| Trả lời thẳng | "iPod" — sai |
| Chỉ suy luận (CoT) | "iPhone, iPad, iPod Touch" — sai, suy luận bịa ra |
| Chỉ hành động | tra Apple Remote, Front Row… rồi trả lời "yes" — sai |
| **ReAct** | tra Apple Remote → biết nó điều khiển Front Row → tra Front Row (software) → "phím chức năng trên bàn phím" — đúng |

Trên PaLM-540B chỉ dùng prompt, ReAct hơn Act-only (HotpotQA 27,4 so với 25,7; Fever 60,9 so với 58,9). Bài báo cũng thấy phải fine-tune mới đạt tốt nhất; ngày nay huấn luyện mô hình để làm agent đã thành việc thường làm sau huấn luyện, và "suy nghĩ trước khi hành động" vẫn rất phổ biến.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Reflexion" markdown>

## Thử tay: Reflexion và giới hạn của tự sửa

**Reflexion** (Shinn và cộng sự, 2023): sau mỗi lần thử, một mô hình **phản tư** về lỗi và ghi bài học vào **bộ nhớ dài hạn**; lần thử sau, Actor đọc bộ nhớ đó. Ý chính là biến đánh giá và phản tư thành ngữ cảnh cho Actor. Trên HotPotQA, ReAct + Reflexion tăng từ khoảng 0,32 lên khoảng 0,54 sau vài lần thử, trong khi ReAct đơn thuần đứng yên quanh 0,34 (số đọc từ biểu đồ).

Nhưng tự sửa **không có phản hồi bên ngoài** thì sao? Huang và cộng sự (2023) bảo GPT-4-Turbo tự soát lại câu trả lời: điểm **giảm** với cả ba prompt thử (ví dụ GSM8K từ 91,5 xuống 88,0 sau một vòng; CommonSenseQA từ 84,0 xuống 81,5 hoặc 74,5), dù tốn 3–5 lời gọi thay vì 1. Reflexion tránh được vì dùng phản hồi từ **môi trường**. **CRITIC** cho bộ kiểm dùng công cụ bên ngoài (tìm kiếm, chạy code…) và tăng điểm rõ rệt so với khi không có công cụ.

Chọn nguồn phản hồi dưới cảnh. Ngày nay, tự phản tư thường đã nằm sẵn trong phần suy luận của mô hình thay vì phải ép từ ngoài.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="CodeAct" markdown>

## Thử tay: CodeAct, code làm hành động

**CodeAct** (Wang và cộng sự, 2024): thay vì mỗi lượt gọi một công cụ bằng JSON, agent viết **một đoạn Python**.

Bài toán: tìm nước rẻ nhất để mua điện thoại "CodeAct 1" trong 4 nước (Mỹ, Nhật, Đức, Ấn Độ), với 5 API tra tỉ giá, giá máy, thuế, phí vận chuyển. Chọn chế độ dưới cảnh:

- **JSON**: mỗi lượt một lời gọi. Ví dụ với Đức: tỉ giá 1,1 và thuế 0,19 → giá 700 → sau quy đổi và thuế 916,3 → … rồi làm lại cho từng nước.
- **Code**: một vòng `for` qua 4 nước, gọi đủ các API, rồi dùng hàm `min` có sẵn của Python. Một lượt ra luôn "Japan 904.0".

Code cho luồng điều khiển và luồng dữ liệu (vòng lặp, biến) và dùng lại được thư viện có sẵn. Trên 8 mô hình, code luôn có tỉ lệ thành công cao nhất và hầu như luôn cần ít lượt hơn; ví dụ gpt-4-1106-preview khoảng 74% với code so với khoảng 52% với JSON (số đọc từ biểu đồ).

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Lập kế hoạch" markdown>

## Thử tay: lập kế hoạch rồi mới thực thi

Lập kế hoạch trước biến việc thực thi của agent trở lại thành một **workflow**. Câu hỏi ví dụ: *Scott Derrickson và Ed Wood có cùng quốc tịch không?* Chọn cách làm dưới cảnh:

- **ReAct**: nghĩ → tra Scott Derrickson → nghĩ → tra Ed Wood → trả lời. Tuần tự, và prompt dài thêm sau mỗi quan sát.
- **ReWOO** (Reasoning WithOut Observation; Xu và cộng sự, 2023): **Planner** viết cả kế hoạch một lần với các biến bằng chứng (`#E1`, `#E2`…), **Worker** điền từng biến, **Solver** đọc kế hoạch và bằng chứng rồi trả lời. Trong biểu đồ của bài báo, ReWOO vừa tốn ít token hơn vừa chính xác hơn ReAct trên cả hai bộ đánh giá.
- **LLMCompiler** (Kim và cộng sự, 2023): Planner sinh một **đồ thị việc** (DAG); việc nào không phụ thuộc nhau thì **chạy song song**, và có thể **lập lại kế hoạch** giữa chừng. Ví dụ trên nhanh hơn ReAct 1,8 lần.

Ví dụ minh họa: slide so ReAct với LLMCompiler trên câu hỏi này, còn ví dụ ReWOO của slide dùng một câu hỏi khác; kế hoạch `#E1`, `#E2` cho câu Derrickson trong cảnh là do bài này dựng.

Ngày nay, "biên dịch" workflow chủ yếu được làm bằng **gọi công cụ song song**; nhưng lập kế hoạch vẫn quan trọng, và workflow đôi khi vẫn được dùng để điều phối agent con.

</section>

<section class="sim-step" data-tag="Khái niệm" data-goal="3" data-short="Context engineering" markdown>

## Context engineering

Prompt engineering lo một lượt hỏi đáp. **Context engineering** lo agent: mỗi lượt, từ một kho lớn (tài liệu, công cụ, file bộ nhớ, chỉ dẫn, lịch sử tin nhắn…), phải **chọn lọc** cái gì vào cửa sổ ngữ cảnh.

Vì sao phải chọn? Thí nghiệm "kim đáy bể" trên Claude 2.1 (200K): giấu một dữ kiện trong tài liệu dài rồi hỏi lại. Ngữ cảnh càng dài, tỉ lệ tìm đúng càng giảm.

Hai nguyên tắc:

- **Giữ ngữ cảnh tập trung**: chỉ để lại thứ việc hiện tại cần; không cần cả lịch sử. Thừa thông tin là "phình ngữ cảnh".
- **Giữ mạch liên tục**: bảo toàn yêu cầu, mục tiêu, ràng buộc, tiến độ. Trên thực tế còn có nghĩa là giữ được **KV cache**.

Trong một coding agent chưa quản lý ngữ cảnh, **observation** (kết quả công cụ) chiếm 83,9% số token; suy luận 9,6%, hành động 6,5%.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Mẫu ngữ cảnh" markdown>

## Thử tay: năm mẫu quản lý ngữ cảnh

Chọn một mẫu dưới cảnh để xem cửa sổ ngữ cảnh thay đổi ra sao:

| Mẫu | Cách làm | Ví dụ |
|---|---|---|
| **Event log bền** | ghi mọi hành động và quan sát vào một log chỉ-thêm; mỗi lần gọi LLM thì **dựng lại** input từ log | OpenHands |
| **Offload vào bộ nhớ** | cất thông tin vào bộ nhớ hoặc file để được phép cắt bớt ngữ cảnh | MemGPT ghi "sinh nhật 7/2" vào working context |
| **Compaction** | nhờ LLM tóm tắt các lượt cũ thành một đoạn ngắn | tóm tắt T1–T2 |
| **Che observation** | cắt hoặc che kết quả công cụ cũ, giữ nguyên lượt mới nhất | rất hợp coding agent |
| **Cô lập ngữ cảnh** | giao việc con cho agent con có ngữ cảnh riêng; tiết lộ dần (skill file) thay vì nhét hết vào đầu | agent con, `SKILL.md` |

Che observation rẻ mà không kém tóm tắt: với Qwen3-Coder 480B, chi phí mỗi bài từ khoảng $1,29 (giữ nguyên) xuống khoảng $0,61 (che) hoặc $0,64 (tóm tắt), tỉ lệ giải được vẫn quanh 53–55% (số đọc từ biểu đồ).

Các mẫu này **dùng chung được**: hệ thật thường kết hợp nhiều hoặc tất cả. Ví dụ minh họa: độ cao các khối trong cảnh chỉ để so sánh, không phải số đo.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="4" data-short="Case study: Pi" markdown>

## Case study: Pi, một harness tối giản

Pi tự nhận là harness tối giản: *"hãy chỉnh Pi theo quy trình của bạn, đừng làm ngược lại"*. Cộng đồng viết nhiều tiện ích mở rộng để thêm tính năng của các harness lớn.

- **Công cụ**: có 8 công cụ dựng sẵn nhưng mặc định chỉ bật 4: `read`, `bash`, `edit`, `write`. Các công cụ còn lại (`grep`, `find`, `ls`…) chỉ là tập con của những gì bash làm được.
- **Vòng lặp**: kiểu ReAct, suy nghĩ rồi gọi công cụ bằng JSON. Ngữ cảnh là một **cây**: quay về một nút cũ để rẽ sang nhánh hội thoại khác.
- **Quản lý ngữ cảnh**: dựng input từ event log, tiết lộ dần qua skill file, và compaction. Sau khi nén, LLM thấy: system prompt | một bản tóm tắt | các tin nhắn từ mốc giữ lại trở đi.
- **Những gì Pi không có**: agent con, kiểm tra quyền, plan mode, danh sách việc cần làm, bash chạy nền.

!!! warning "An toàn"
    Pi chạy với đúng quyền của tiến trình và không bao giờ hỏi xin phép. Hãy coi nó như luôn ở chế độ tự động, không có lớp bảo vệ nào.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- **Workflow**: luồng điều khiển nằm ở code, dễ đoán. **Agent**: nằm ở LLM, linh hoạt. Hệ thật kết hợp cả hai.
- Năm mẫu workflow: **chuỗi prompt, định tuyến, song song, orchestrator-workers, evaluator-optimizer**; hệ thật như STORM là tổ hợp của chúng, Archon còn tự tìm tổ hợp.
- Suy luận và hành động: **ReAct** (nghĩ trước khi làm), **Reflexion** (phản tư thành bộ nhớ, cần phản hồi bên ngoài), **CodeAct** (code làm hành động), **ReWOO / LLMCompiler** (lập kế hoạch, chạy song song).
- Ngữ cảnh: giữ **tập trung** và **liên tục**; năm mẫu event log, offload, compaction, che observation, cô lập, thường dùng cùng nhau.
- **Pi**: 4 công cụ mặc định, ngữ cảnh dạng cây, không có lớp an toàn dựng sẵn.

**Tiếp theo:** [Bài 7 · Kiến trúc bộ nhớ](bo-nho-agent.md): vì sao agent cần nhớ, bốn loại bộ nhớ, và bốn mẫu kiến trúc từ Voyager tới Mem0.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=JC_pLC5EX_w" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/JC_pLC5EX_w/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 6 — AI Agent Design Patterns: ReAct, CodeAct & More</strong><small>Stanford Online · Michael Ryan · Tiếng Anh</small></span>
</a>
</div>

- Slide bài giảng (PDF, tiếng Anh): [lecture06.pdf](https://web.stanford.edu/class/cs329z/slides/lecture06.pdf)
- Bài đọc của khóa:
    - Yao và cộng sự — [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) (2022)
    - Anthropic — [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
    - LangChain — [Context engineering for agents](https://www.langchain.com/blog/context-engineering-for-agents)
    - Đọc thêm của khóa: Shinn và cộng sự — [Reflexion](https://arxiv.org/abs/2303.11366) (2023); Wang và cộng sự — [Executable Code Actions Elicit Better LLM Agents (CodeAct)](https://arxiv.org/abs/2402.01030) (2024)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="2">
<p class="mcq-q">1. Điều gì phân biệt workflow với agent theo bài giảng?</p>
<label class="mcq-opt"><input type="radio"><span>Workflow không dùng LLM, agent thì có</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent luôn chính xác hơn workflow</span></label>
<label class="mcq-opt"><input type="radio"><span>Ở workflow luồng điều khiển nằm trong code; ở agent, LLM tự chọn bước tiếp theo từ quan sát</span></label>
<label class="mcq-opt"><input type="radio"><span>Workflow chạy song song, agent chạy tuần tự</span></label>
<p class="mcq-explain">Workflow dễ đoán vì nhánh và vòng lặp được lập trình sẵn; agent linh hoạt vì LLM quyết định. Hệ thật thường kết hợp cả hai.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">2. Bạn không biết trước một yêu cầu cần bao nhiêu việc con, là việc gì. Mẫu workflow nào hợp nhất?</p>
<label class="mcq-opt"><input type="radio"><span>Parallelization</span></label>
<label class="mcq-opt"><input type="radio"><span>Orchestrator-workers</span></label>
<label class="mcq-opt"><input type="radio"><span>Prompt chaining</span></label>
<label class="mcq-opt"><input type="radio"><span>Routing</span></label>
<p class="mcq-explain">Orchestrator chia việc lúc chạy. Parallelization cũng chia việc nhưng các việc con cố định từ trước.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">3. Trong ví dụ Apple Remote, vì sao ReAct trả lời đúng còn CoT và Act-only thì sai?</p>
<label class="mcq-opt"><input type="radio"><span>ReAct dùng mô hình lớn hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>ReAct không cần công cụ</span></label>
<label class="mcq-opt"><input type="radio"><span>ReAct thử nhiều lần rồi bỏ phiếu</span></label>
<label class="mcq-opt"><input type="radio"><span>ReAct xen kẽ suy nghĩ và hành động: suy luận dựa trên kết quả tra cứu thật, và tra cứu được dẫn hướng bởi suy luận</span></label>
<p class="mcq-explain">CoT suy luận mà không tra nên bịa ra Apple TV; Act-only tra mà không nghĩ nên không biết nối các kết quả lại.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">4. Khi GPT-4-Turbo tự soát lại câu trả lời mà không có phản hồi bên ngoài, điều gì xảy ra?</p>
<label class="mcq-opt"><input type="radio"><span>Điểm giảm (ví dụ GSM8K 91,5 → 88,0), dù tốn thêm lời gọi</span></label>
<label class="mcq-opt"><input type="radio"><span>Điểm tăng đều sau mỗi vòng</span></label>
<label class="mcq-opt"><input type="radio"><span>Điểm giữ nguyên nhưng rẻ hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình từ chối trả lời</span></label>
<p class="mcq-explain">Đó là lý do Reflexion dựa vào phản hồi từ môi trường, và CRITIC cho bộ kiểm dùng công cụ bên ngoài.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">5. Vì sao CodeAct thường thành công cao hơn và cần ít lượt hơn so với gọi công cụ bằng JSON?</p>
<label class="mcq-opt"><input type="radio"><span>Vì code chạy nhanh hơn JSON</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì CodeAct không cần môi trường</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì một đoạn code gói được vòng lặp, biến, nhiều lời gọi và dùng lại hàm có sẵn như min</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì JSON không gọi được API</span></label>
<p class="mcq-explain">Trong ví dụ điện thoại, một vòng for qua 4 nước cộng min(...) thay cho hàng chục lượt gọi JSON riêng lẻ.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">6. LLMCompiler khác ReWOO ở điểm nào?</p>
<label class="mcq-opt"><input type="radio"><span>LLMCompiler không lập kế hoạch</span></label>
<label class="mcq-opt"><input type="radio"><span>LLMCompiler chạy song song các việc độc lập trong DAG và có thể lập lại kế hoạch</span></label>
<label class="mcq-opt"><input type="radio"><span>LLMCompiler không dùng công cụ</span></label>
<label class="mcq-opt"><input type="radio"><span>LLMCompiler quan sát sau mỗi bước như ReAct</span></label>
<p class="mcq-explain">ReWOO viết kế hoạch một lần rồi điền tuần tự; LLMCompiler thêm thực thi song song và lập lại kế hoạch động.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">7. Vì sao "che observation" đặc biệt hữu ích cho coding agent?</p>
<label class="mcq-opt"><input type="radio"><span>Vì coding agent không cần nhớ lượt cũ</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì che observation làm tăng độ chính xác lên gấp đôi</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì LLM không đọc được kết quả công cụ</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì observation (kết quả công cụ) chiếm phần lớn token, khoảng 83,9%, nên cắt chúng tiết kiệm nhiều nhất</span></label>
<p class="mcq-explain">Suy luận chỉ chiếm 9,6% và hành động 6,5%. Cắt observation cũ, giữ lượt mới nhất, giảm chi phí khoảng một nửa; tỉ lệ giải ngang hoặc nhỉnh hơn ở hai trên ba mô hình thử.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">8. Câu nào đúng về harness Pi?</p>
<label class="mcq-opt"><input type="radio"><span>Mặc định chỉ bật read, bash, edit, write; ngữ cảnh dạng cây; không có kiểm tra quyền</span></label>
<label class="mcq-opt"><input type="radio"><span>Có plan mode và agent con dựng sẵn</span></label>
<label class="mcq-opt"><input type="radio"><span>Luôn hỏi xin phép trước khi chạy lệnh bash</span></label>
<label class="mcq-opt"><input type="radio"><span>Không quản lý ngữ cảnh, giữ nguyên toàn bộ lịch sử</span></label>
<p class="mcq-explain">Pi cố ý tối giản; nó quản lý ngữ cảnh bằng event log, tiết lộ dần qua skill file và compaction, nhưng không có lớp an toàn dựng sẵn.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Shao và cộng sự — [Assisting in Writing Wikipedia-like Articles From Scratch with Large Language Models (STORM)](https://arxiv.org/abs/2402.14207) (2024)
- Saad-Falcon và cộng sự — [Archon: An Architecture Search Framework for Inference-Time Techniques](https://arxiv.org/abs/2409.15254) (2024)
- Huang và cộng sự — [Large Language Models Cannot Self-Correct Reasoning Yet](https://arxiv.org/abs/2310.01798) (2023)
- Gou và cộng sự — [CRITIC: Large Language Models Can Self-Correct with Tool-Interactive Critiquing](https://arxiv.org/abs/2305.11738) (2023)
- Xu và cộng sự — [ReWOO: Decoupling Reasoning from Observations for Efficient Augmented Language Models](https://arxiv.org/abs/2305.18323) (2023)
- Kim và cộng sự — [An LLM Compiler for Parallel Function Calling](https://arxiv.org/abs/2312.04511) (2023)
- Anthropic — [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)
- Lindenbauer và cộng sự — [The Complexity Trap: Simple Observation Masking Is as Efficient as LLM Summarization for Agent Context Management](https://arxiv.org/abs/2508.21433) (2025)
- Anthropic — [Equipping agents for the real world with Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)
