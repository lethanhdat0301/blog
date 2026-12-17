---
title: "Bài 5 · Framework & điều phối"
description: "CS329Z bài 5 — kỹ nghệ agent là gì, phổ quyền điều khiển, DSPy (signature, module, optimizer GEPA), LangGraph (state, node, cạnh), các agent harness mã nguồn mở, Temporal và công cụ quan sát. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 5 · Framework & điều phối

<p class="sim-lead">Tóm tắt bài giảng 5 của Stanford CS329Z: các framework giấu bớt chi tiết hệ thống để ta tập trung vào thiết kế. Bài này đi qua ba tầng: framework cho workflow (DSPy, LangGraph), agent harness mã nguồn mở, và hạ tầng giúp agent chạy bền và quan sát được (Temporal, tracing).</p>

<div class="sim-lesson" data-sim="cs329z/framework-dieu-phoi" markdown>

<div class="sim-goals" markdown>

- Hiểu "kỹ nghệ" agent: dữ liệu, hệ thống, đánh giá; và phổ quyền điều khiển từ mô hình tới agent
- Dùng được ba trừu tượng của DSPy: signature, module, optimizer
- Đọc được một đồ thị LangGraph: state, node, cạnh có điều kiện
- So sánh các agent harness và thấy harness ảnh hưởng tới kết quả ra sao
- Biết vì sao cần điều phối bền vững, quan sát và đánh giá khi đưa agent vào thực tế

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Kỹ nghệ agent" markdown>

## Kỹ nghệ agent là gì?

Framework giấu bớt chi tiết. Viết hồi quy tuyến tính bằng NumPy, bạn phải tự tính đạo hàm và tự cập nhật trọng số; với PyTorch chỉ còn `loss.backward()` và `optimizer.step()`. Framework cho agent cũng vậy. Bài này học các **trừu tượng** đó; các bài sau của khóa sẽ mở chúng ra xem bên trong.

Bài giảng dựng mọi thứ trên **ba trụ cột**:

| Trụ cột | Ví dụ |
|---|---|
| **Dữ liệu** | dữ liệu huấn luyện, lượt chạy, minh họa, phản hồi của người |
| **Hệ thống / mô hình** | mô hình ngôn ngữ, workflow (hệ AI phức hợp), agent |
| **Đánh giá + thước đo** | tỉ lệ đạt, khớp chính xác, LLM chấm, chi phí, độ trễ |

Chỉ có hệ thống thì mới là một **hệ AI**. Có đủ cả dữ liệu và đánh giá đi kèm mới là **kỹ nghệ hệ AI**.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="0" data-short="Phổ quyền điều khiển" markdown>

## Thử tay: phổ quyền điều khiển

Các framework nằm trên một trục: **ai quyết định bước tiếp theo?** Chọn một vị trí dưới cảnh.

| Vị trí | Ai điều khiển luồng | Framework ví dụ |
|---|---|---|
| **Mô hình** | mô hình chỉ là một mảnh nhỏ của hệ lớn | OpenAI API, Anthropic API, LiteLLM |
| **Workflow** (hệ AI phức hợp) | logic và điều phối nằm trong chương trình | DSPy, LangGraph |
| **Agent** | mô hình tự quyết luồng điều khiển | SWE-agent, OpenHands |

Trải ngang cả ba vị trí là lớp **tin cậy** (Temporal) và **quan sát** (Langfuse, MLflow). Bài đi theo đúng thứ tự đó: framework cho workflow, rồi agent harness, rồi lớp tin cậy và quan sát.

Các framework này được dùng thật: lúc bài giảng diễn ra, kho GitHub của DSPy có khoảng 38,5 nghìn sao, LangGraph 42,8 nghìn, Temporal 23,5 nghìn.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="DSPy · signature" markdown>

## Thử tay: DSPy và signature

DSPy có ba trừu tượng:

- **Signature**: nói *cái gì*, khai báo chặt đầu vào và đầu ra của lần gọi mô hình.
- **Module**: nói *làm thế nào*, ghép signature với logic chương trình thành hàm gọi được.
- **Optimizer**: cải thiện prompt hoặc trọng số để tối đa một thước đo.

Signature đơn giản nhất là một chuỗi: `dspy.Predict("message -> sentiment")`. Chạy với ba tin nhắn, mô hình trả về `positive`, `Negative`, `negative`: đúng ý nhưng **không cùng định dạng**. Thêm kiểu cho đầu ra (`sentiment` chỉ được là `positive`, `negative` hoặc `neutral`, cộng thêm `confidence: float`) thì nhãn luôn nằm trong tập cố định.

Đổi `Predict` thành `ChainOfThought` không cần sửa signature: module tự thêm một trường `reasoning` trước câu trả lời. Chọn hai điều khiển dưới cảnh để so sánh.

Signature phức tạp hơn viết thành lớp, ví dụ `ExtractEvent`: nhận `email`, trả về `event_name`, `date`, `start` (giờ 24 tiếng), `duration_minutes`.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="Module" markdown>

## Module: signature cộng logic Python

Ví dụ chạy suốt bài giảng là **tinycal**, một ứng dụng lịch đồ chơi được agent điền từ email. Module `UpdateCalendarFromEmail` gồm:

1. **Lần gọi LLM 1**: `ChainOfThought(ExtractEvent)` trích sự kiện từ email.
2. **Một câu `if` Python**: không phải email nào cũng có sự kiện. Thiếu tên, ngày hoặc giờ thì dừng, trả về "no event found in email".
3. **Lần gọi LLM 2**: chọn một emoji hợp với sự kiện.
4. Gọi `tinycal.add_event(...)` để thêm vào lịch.

Trong cảnh, email hẹn họp đi hết đường vào lịch, còn email cảm ơn dừng ở câu `if`.

DSPy cũng có **module agent dựng sẵn**:

- `dspy.ReAct("request -> summary", tools=...)`: một dòng là có agent biết dùng công cụ lịch.
- `dspy.RLM`: dành cho ngữ cảnh rất dài. Cả hộp thư 50 email không được nhét vào prompt mà nằm thành một biến trong môi trường Python; mô hình viết code để xem từng phần và gọi mô hình con trên từng mảnh.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Optimizer GEPA" markdown>

## Thử tay: optimizer GEPA

Optimizer cần đủ ba trụ cột: **dữ liệu**, **chương trình** và **thước đo**. Bài giảng dùng:

- **Dữ liệu**: 50 email có nhãn, chia 30 email để tối ưu, 20 email để kiểm tra.
- **Thước đo**: 1 điểm chỉ khi ngày, giờ bắt đầu và thời lượng **đều** khớp; tên sự kiện viết tự do nên không chấm. Thước đo còn trả lời nhận xét kiểu "sai trường X: cần A, nhận B".
- **Chương trình**: signature `ExtractEvent` ở trên.

Chọn mô hình dưới cảnh. Mô hình lớn (gpt-5.4-nano) đạt 20/20. Mô hình nhỏ (Gemma 3 12B) chỉ đạt **11/20 (55%)**. Chạy GEPA với ngân sách 100 lần gọi thước đo (khoảng 3 phút): mô hình lớn đọc lỗi của mô hình nhỏ rồi viết lại chỉ dẫn. Kết quả: mô hình nhỏ đạt **20/20 (100%)**.

Thứ duy nhất GEPA đổi là **phần chỉ dẫn** (instructions) của signature, thành một đoạn hướng dẫn dài có định dạng đầu vào, đầu ra và các lỗi cần tránh. Trọng số mô hình giữ nguyên.

Ví dụ minh họa: vị trí ô đúng hay sai trong lưới là minh họa; chỉ các tỉ lệ là số của slide.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="LangGraph" markdown>

## Thử tay: LangGraph

LangGraph mô tả chương trình thành một **đồ thị**:

- **State**: vùng làm việc chung của đồ thị (có thể chính là lịch sử tin nhắn).
- **Node**: hàm đọc state, tính toán, rồi trả về **chỉ phần state nó đổi**.
- **Edge**: luồng điều khiển. Cạnh có điều kiện (nét đứt) do một hàm Python thường quyết định. Mọi đồ thị có điểm `START` và `END`.

Cùng bài toán email → lịch: `extract` → hàm `route()` → `pick_emoji` → `add_to_calendar` → `END`. Email không có sự kiện đi thẳng từ `extract` tới `END`. Muốn có agent thì `create_agent(llm, tools=...)` dựng sẵn đồ thị **model ⇄ tools**. Chọn email hoặc chế độ agent dưới cảnh và xem state được điền dần.

| | DSPy | LangGraph |
|---|---|---|
| Trừu tượng | signature, module | state, node, edge |
| Rẽ nhánh | `if` Python trong `forward()` | cạnh có điều kiện |
| Agent dựng sẵn | `dspy.ReAct`, `dspy.RLM` | `create_agent` |

Ở cả hai, **ta** thiết kế luồng điều khiển và chọn chỗ để mô hình ra quyết định. Muốn cải thiện thì cần dữ liệu và đánh giá; DSPy làm việc đó thành tường minh qua optimizer.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Agent harness" markdown>

## Thử tay: agent harness

Harness là mọi thứ bao quanh LLM trong một agent: lập kế hoạch, bộ nhớ, công cụ, cách hành động lên môi trường rồi quan sát lại. Mỗi harness đánh đổi khác nhau giữa **tỉ lệ thành công, chi phí, độ trễ và quyền kiểm soát của người dùng**, và cân bằng nào là đúng tùy việc. Chọn một harness dưới cảnh:

| Harness | Lựa chọn thiết kế nổi bật |
|---|---|
| **Mini SWE-agent** | chỉ có bash; lịch sử là một danh sách nối dài; mỗi lệnh chạy bằng `subprocess.run` riêng, không giữ phiên shell |
| **OpenHands** | mỗi bước lưu thành một sự kiện (một file JSON) rồi dựng lại tin nhắn từ đó; terminal bền (phiên tmux giữ `cd`, biến môi trường); tự dừng khi cùng hành động và kết quả lặp 4 lần |
| **Pi** | chỉ 4 công cụ (read, write, edit, bash); system prompt dưới 1.000 token; không có hệ phân quyền; lịch sử dạng cây, quay lại và rẽ nhánh được |
| **OpenClaw** | tự thức dậy mỗi 30 phút; một tiến trình Gateway chạy lâu giữ mọi kênh chat; danh tính dựng từ các file Markdown (AGENTS.md, SOUL.md…); 3 giờ sáng gom ghi chú trong ngày vào MEMORY.md |

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Thuế harness" markdown>

## Thử tay: cùng mô hình, khác harness

Arena đo trên Terminal-Bench 2: giữ nguyên mô hình, chỉ đổi harness giữa Pi, Codex và Claude Code. Chọn mô hình dưới cảnh để xem tỉ lệ thành công và chi phí mỗi lượt chạy.

- Chênh lệch lớn nhất ở **Claude Haiku 4.5**: từ **31,1%** (Codex) tới **47,8%** (Pi), với chi phí gần như nhau.
- **Không harness nào thắng với mọi mô hình.**

Đã quan trọng như vậy thì có thể để máy tự tìm harness. **Meta-Harness** dùng một agent đọc thư mục chứa code, vết chạy và điểm của mọi phiên bản trước, đề xuất harness mới, chạy đánh giá, lưu kết quả vào thư mục mới, rồi lặp lại. Trên TerminalBench-2 với Claude Haiku 4.5, harness nó tìm ra đạt 37,6%, hơn các harness do người viết trong cùng thí nghiệm (Goose 35,5%, Mini-SWE-Agent 29,8%, Claude Code 27,5%…). Đây là thí nghiệm khác với số của Arena nên không so trực tiếp hai bảng.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="Temporal" markdown>

## Thử tay: thực thi bền vững với Temporal

Vì sao cần? METR đo độ dài tác vụ (tính theo thời gian một người làm) mà mô hình hoàn thành được một nửa số lần. Con số này tăng theo hàm mũ: vài giây với GPT-2 (2019), vài phút với GPT-4 (2023), hơn một giờ với o3 (2025). Agent chạy càng lâu thì hạ tầng đỡ nó càng phải bền.

**Temporal** tách chương trình thành:

- **Activity**: đơn vị có thể lỗi (gọi LLM, gọi API). Server tự thử lại theo `RetryPolicy`; trong demo là tối đa 5 lần, bắt đầu cách 1 giây.
- **Workflow**: nối các activity. Code workflow phải **tất định** (không gọi LLM, không I/O) vì Temporal chạy lại nó từ lịch sử đã ghi.
- **Worker**: tiến trình thật sự chạy workflow và activity. **Server** giữ hàng đợi việc và lịch sử thực thi.

Chọn tình huống dưới cảnh. Trong demo, `select_emoji` giả lập lỗi "503" hai lần rồi thành công ở lần 3. Một workflow nhắc lịch ngủ 20 giây; tắt worker giữa lúc ngủ thì workflow vẫn ở trạng thái RUNNING. Bật worker lại, hẹn giờ chạy tiếp mà các bước LLM **không chạy lại**: lịch chỉ có một "Lab meeting", không phải hai. Một workflow có thể ngủ hàng tháng, thậm chí hàng năm, chỉ bằng một dòng.

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="4" data-short="Thực hành tốt" markdown>

## Thực hành tốt và những cái bẫy

Kỹ nghệ agent là một vòng lặp: **xây → chạy → đánh giá → cải tiến**.

- **Giữ đơn giản.** Không phải lúc nào cũng cần agent; nhiều khi một workflow là đủ. Nếu xây agent, chọn công cụ thật kỹ. Có nhiều dữ liệu thì thậm chí có thể tối ưu mô hình từ đầu đến cuối.
- **Làm lỗi lộ ra và cứu được.** Ghi vết (trace) lời gọi mô hình, lời gọi công cụ, thay đổi state và lỗi. Đặt timeout, giới hạn thử lại, ngân sách chạy. Lỗi có thể trả về cho agent để nó tự thử lại. Công cụ quan sát: MLflow, LangSmith, Langfuse.
- **Can thiệp lúc chạy.** Ví dụ Shepherd: một meta-agent theo dõi agent, thấy test hỏng thì quay lui (revert) và rẽ nhánh (fork) để thử lại. Trên CooperBench (lập trình theo cặp), tỉ lệ đạt tăng từ 28,8 lên 45,3 (meta-agent Sonnet 4.6) và 54,7 (Opus 4.7).
- **Chạy đánh giá.** Chọn thước đo đúng: độ chính xác, chi phí, độ trễ. Trừ khi bạn xây harness lập trình đa dụng, đừng leo Terminal-Bench hay SWE-bench; hãy dựng **bộ đánh giá cho miền của bạn**.

!!! warning "Giới hạn của framework"
    Trừu tượng đưa bạn xa chi tiết hệ thống, nên vẫn phải biết bên dưới chạy gì; câu cửa miệng trên slide là "show me the prompt". Trong hệ phức tạp, rất khó tìm lỗi bắt nguồn ở đâu: hãy đọc trace. Framework còn thêm phụ thuộc vào thư viện bên ngoài mà bạn phải bảo trì.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- **Kỹ nghệ** agent cần đủ dữ liệu, hệ thống và đánh giá. Framework nằm trên **phổ quyền điều khiển**: mô hình → workflow → agent, cộng lớp tin cậy và quan sát.
- **DSPy**: signature (cái gì), module (làm thế nào), optimizer (cải thiện bằng dữ liệu và thước đo). GEPA đưa mô hình nhỏ từ 55% lên 100% chỉ bằng cách viết lại chỉ dẫn.
- **LangGraph**: state chung, node đọc và ghi state, cạnh (có điều kiện) là luồng điều khiển.
- **Harness** quyết định nhiều thứ: cùng một mô hình, đổi harness có thể chênh hơn 16 điểm phần trăm.
- **Temporal** giữ agent chạy bền: activity được thử lại, workflow tất định chạy lại được từ lịch sử. Trace và đánh giá trên miền của bạn tách "xây agent" khỏi "kỹ nghệ agent".

**Tiếp theo:** [Bài 6 · Mẫu thiết kế agent](mau-thiet-ke-agent.md): workflow hay agent, ReAct, CodeAct và các mẫu quản lý ngữ cảnh.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=q0Q-Hy8TTps" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/q0Q-Hy8TTps/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 5 — DSPy vs. LangGraph: AI Agent Frameworks Explained</strong><small>Stanford Online · Michael Ryan · Tiếng Anh</small></span>
</a>
</div>

- Slide bài giảng (PDF, tiếng Anh): [lecture05.pdf](https://web.stanford.edu/class/cs329z/slides/lecture05.pdf)
- Code đi kèm bài giảng: [cs329z/lecture5-frameworks](https://github.com/cs329z/lecture5-frameworks)
- Bài đọc của khóa:
    - Khattab và cộng sự — [DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines](https://arxiv.org/abs/2310.03714) (2023)
    - [Tổng quan LangGraph](https://docs.langchain.com/oss/python/langgraph/overview) (tài liệu chính thức)
    - Arena — [HarnessTax: How Much Does the Harness Matter for Coding Agents?](https://arena.ai/blog/coding-agents-harness-tax)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Trong DSPy, thành phần nào khai báo đầu vào và đầu ra của một lần gọi mô hình?</p>
<label class="mcq-opt"><input type="radio"><span>Module</span></label>
<label class="mcq-opt"><input type="radio"><span>Signature</span></label>
<label class="mcq-opt"><input type="radio"><span>Optimizer</span></label>
<label class="mcq-opt"><input type="radio"><span>State</span></label>
<p class="mcq-explain">Signature nói "cái gì" (hợp đồng đầu vào/đầu ra), module nói "làm thế nào", optimizer cải thiện prompt hoặc trọng số. State là khái niệm của LangGraph.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">2. Với signature chuỗi <code>"message -> sentiment"</code>, mô hình trả về <code>positive</code>, <code>Negative</code>, <code>negative</code>. Cách sửa mà bài giảng dùng là gì?</p>
<label class="mcq-opt"><input type="radio"><span>Đổi sang mô hình lớn hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Viết thêm câu "hãy viết thường" vào prompt</span></label>
<label class="mcq-opt"><input type="radio"><span>Chuyển từ Predict sang ChainOfThought</span></label>
<label class="mcq-opt"><input type="radio"><span>Gán kiểu cho đầu ra: chỉ được là positive, negative hoặc neutral</span></label>
<p class="mcq-explain">Signature có kiểu (Literal) giới hạn đầu ra trong một tập cố định, nên định dạng luôn nhất quán; bài giảng còn thêm trường confidence.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">3. Sau khi chạy GEPA, mô hình nhỏ đi từ 55% lên 100%. Thứ gì trong chương trình đã thay đổi?</p>
<label class="mcq-opt"><input type="radio"><span>Chỉ phần chỉ dẫn (instructions) của signature</span></label>
<label class="mcq-opt"><input type="radio"><span>Trọng số của mô hình nhỏ</span></label>
<label class="mcq-opt"><input type="radio"><span>Tập dữ liệu kiểm tra</span></label>
<label class="mcq-opt"><input type="radio"><span>Thước đo, để chấm dễ hơn</span></label>
<p class="mcq-explain">GEPA dùng mô hình lớn phản tư lỗi của mô hình nhỏ rồi viết lại chỉ dẫn. Trọng số, dữ liệu và thước đo giữ nguyên.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">4. Trong đồ thị LangGraph của bài giảng, một email không có sự kiện đi đường nào?</p>
<label class="mcq-opt"><input type="radio"><span>Đi qua pick_emoji nhưng bỏ qua add_to_calendar</span></label>
<label class="mcq-opt"><input type="radio"><span>Gây lỗi và dừng chương trình</span></label>
<label class="mcq-opt"><input type="radio"><span>Từ extract, cạnh có điều kiện đưa thẳng tới END</span></label>
<label class="mcq-opt"><input type="radio"><span>Quay lại START để trích lần nữa</span></label>
<p class="mcq-explain">Hàm route() là Python thường: thiếu tên, ngày hoặc giờ thì trả về END, đủ thì sang pick_emoji.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">5. Trên phổ quyền điều khiển, điều gì phân biệt workflow với agent?</p>
<label class="mcq-opt"><input type="radio"><span>Workflow không dùng LLM</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent không dùng công cụ</span></label>
<label class="mcq-opt"><input type="radio"><span>Workflow luôn rẻ hơn agent</span></label>
<label class="mcq-opt"><input type="radio"><span>Ở workflow, logic điều phối nằm trong chương trình; ở agent, mô hình tự quyết luồng điều khiển</span></label>
<p class="mcq-explain">DSPy và LangGraph thuộc vùng workflow; SWE-agent và OpenHands thuộc vùng agent.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">6. Thí nghiệm "thuế harness" của Arena cho thấy điều gì?</p>
<label class="mcq-opt"><input type="radio"><span>Claude Code luôn tốt nhất với mọi mô hình</span></label>
<label class="mcq-opt"><input type="radio"><span>Cùng một mô hình, đổi harness có thể chênh rất nhiều (Haiku 4.5: 31,1% tới 47,8%), và không harness nào thắng với mọi mô hình</span></label>
<label class="mcq-opt"><input type="radio"><span>Harness chỉ ảnh hưởng chi phí, không ảnh hưởng tỉ lệ thành công</span></label>
<label class="mcq-opt"><input type="radio"><span>Harness càng nhiều công cụ càng thắng</span></label>
<p class="mcq-explain">Với Haiku 4.5, Pi đạt 47,8% còn Codex 31,1% ở chi phí gần như nhau. Với Fable 5 thì Claude Code tốt nhất, với Sonnet 4.6 lại là Pi.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">7. Vì sao code workflow trong Temporal không được tự gọi LLM hay làm I/O?</p>
<label class="mcq-opt"><input type="radio"><span>Vì Temporal không hỗ trợ mạng</span></label>
<label class="mcq-opt"><input type="radio"><span>Để tiết kiệm token</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì Temporal chạy lại workflow từ lịch sử đã ghi, nên workflow phải tất định; việc có thể lỗi đặt trong activity</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì workflow chạy trong trình duyệt</span></label>
<p class="mcq-explain">Activity là đơn vị có thể lỗi và được thử lại theo RetryPolicy; workflow chỉ nối các activity và phải cho cùng kết quả khi chạy lại.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">8. Worker bị tắt khi workflow nhắc lịch đang ngủ 20 giây. Khi bật worker lại thì sao?</p>
<label class="mcq-opt"><input type="radio"><span>Hẹn giờ chạy tiếp, các bước LLM không chạy lại, lịch chỉ có một "Lab meeting"</span></label>
<label class="mcq-opt"><input type="radio"><span>Workflow chạy lại từ đầu và lịch có hai "Lab meeting"</span></label>
<label class="mcq-opt"><input type="radio"><span>Workflow đã bị huỷ nên không còn gì xảy ra</span></label>
<label class="mcq-opt"><input type="radio"><span>Phải gọi lại workflow bằng tay</span></label>
<p class="mcq-explain">Trong lúc worker tắt, workflow vẫn ở trạng thái RUNNING trên server. Kết quả các bước đã ghi trong lịch sử nên không phải chạy lại.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Agrawal và cộng sự — [GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning](https://arxiv.org/abs/2507.19457) (2025)
- Yao và cộng sự — [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) (2023)
- [Meta-Harness](https://arxiv.org/abs/2603.28052) — để agent tự tìm harness (2026)
- [Shepherd](https://arxiv.org/abs/2605.10913) — meta-agent theo dõi, quay lui và rẽ nhánh agent (2026)
- METR — [Thời lượng tác vụ mà mô hình hoàn thành được](https://metr.org/time-horizons/)
- [Tài liệu Temporal](https://docs.temporal.io/)
- Hamel Husain — [Show me the prompt](https://hamel.dev/blog/posts/prompt/) (bài blog về việc luôn xem prompt thật mà framework gửi đi)
- [mini-swe-agent](https://github.com/SWE-agent/mini-swe-agent) · [OpenHands](https://github.com/OpenHands/OpenHands)
