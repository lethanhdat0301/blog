---
title: "Bài 2 · LLM cho người xây agent"
description: "CS329Z bài 2 — LLM nhìn từ góc người xây agent: đoán token và chiến lược giải mã, Transformer và attention, full vs linear attention, huấn luyện pre/mid/post, prefill/decode và KV cache, test-time scaling, đầu ra có cấu trúc, context engineering. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 2 · LLM cho người xây agent

<p class="sim-lead">Tóm tắt bài giảng 2 của Stanford CS329Z: mở "lõi LLM" ra xem — đủ sâu để hiểu những giới hạn ảnh hưởng trực tiếp tới cách ta xây agent.</p>

<div class="sim-lesson" data-sim="cs329z/llm-cho-nguoi-xay-agent" markdown>

<div class="sim-goals" markdown>

- Hiểu LLM là mô hình sinh, đoán token tiếp theo
- Biết các chiến lược giải mã và khi nào dùng
- Hiểu attention và vì sao ngữ cảnh dài thì đắt
- Nắm chuỗi huấn luyện và cách mô hình chạy lúc suy luận
- Biết làm đầu ra có cấu trúc và quản lý ngữ cảnh cho agent

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Token tiếp theo" markdown>

## LLM: đoán token tiếp theo

Mô hình ngôn ngữ gán xác suất cho một chuỗi token bằng cách nhân lần lượt xác suất của từng token khi đã biết các token đứng trước (quy tắc chuỗi). Ví dụ trong bài giảng: câu "The class was about agents ." chỉ có xác suất cỡ **1,2 × 10⁻¹⁷**, nên thực tế người ta **cộng log xác suất** thay vì nhân để tránh số quá nhỏ.

LLM là mô hình **sinh** (*generative*): nó học phân phối của dữ liệu, chứ không chỉ học ranh giới giữa các lớp như hồi quy logistic hay SVM. Nhờ vậy ta **lấy mẫu** được: đưa vào "The class was about", mô hình cho phân phối token tiếp theo, trong đó "to" chiếm khoảng 32%.

```text
P(x₁ … xₙ) = P(x₁) · P(x₂ | x₁) · … · P(xₙ | x₁ … xₙ₋₁)
log P      = Σ log P(xᵢ | x₁ … xᵢ₋₁)      ← cộng log thay vì nhân
```

!!! tip "Agent ở tầng trên cùng"
    Bài giảng vẽ "ngăn xếp LLM": dưới cùng là kỹ thuật LLM (tokenizer, kiến trúc, pretraining…), giữa là thích nghi mô hình (fine-tune, LoRA, RLHF…), trên cùng là ứng dụng: RAG, agent, framework, đánh giá — phạm vi của CS329Z. Ta làm ở tầng trên, nhưng hiểu tầng dưới giúp chọn mô hình và dựng harness tốt hơn.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Giải mã" markdown>

## Chiến lược giải mã

Không nhất thiết lúc nào cũng chọn token có xác suất cao nhất. Cách chọn token từ phân phối gọi là **giải mã** (*decoding*):

| Chiến lược | Cách làm |
|---|---|
| Greedy | luôn lấy token xác suất cao nhất |
| Temperature *T* | chia logit cho *T* rồi chuẩn hóa: *T* < 1 nhọn hơn, *T* > 1 phẳng hơn |
| Top-k | chỉ lấy mẫu trong *k* token xác suất cao nhất |
| Top-p (nucleus) | chỉ lấy mẫu trong nhóm nhỏ nhất có tổng xác suất ≥ *p* |
| Beam search | giữ nhiều nhánh ứng viên song song — tốn thời gian và bộ nhớ hơn |

Kéo hai thanh trượt dưới sân khấu: *T* thấp thì gần như greedy; *T* cao thì token hiếm có cơ hội; top-p nhỏ thì cắt bớt phần đuôi.

!!! tip "Chọn theo loại việc"
    Toán, code cần ổn định → *T* thấp. Viết sáng tạo cần đa dạng → *T* và top-p cao hơn. Ngân sách cũng là một yếu tố: beam search đắt hơn hẳn.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Transformer" markdown>

## Bên trong: Transformer và attention

LLM hiện nay dùng **Transformer** (Vaswani và cộng sự, 2017) ở dạng chỉ có bộ giải mã (*decoder-only*). Token thành vector embedding, cộng embedding vị trí, đi qua **N khối** giống nhau, rồi **LM head + softmax** cho ra phân phối token. Softmax được tính ở **mọi vị trí** cùng lúc — điều mà quá trình huấn luyện tận dụng.

Trái tim của mỗi khối là **attention**: mỗi token tạo một truy vấn Q, một khóa K, một giá trị V; so Q với K của các token khác để quyết định "nhìn" ai và nhìn bao nhiêu.

```text
scores = Q·Kᵀ / √d_k       # điểm cho mọi cặp (truy vấn, khóa)
scores[tương lai] = −∞     # mặt nạ nhân quả: chỉ nhìn bản thân và quá khứ
w      = softmax(scores)   # mỗi hàng cộng lại bằng 1
out    = (w · V) · W_O     # trộn các giá trị, chiếu về kích thước mô hình
```

**Multi-head**: nhiều bộ W_Q, W_K, W_V chạy song song, nối kết quả rồi chiếu bằng W_O. Mỗi khối còn có LayerNorm, một mạng truyền thẳng và các kết nối dư (*residual*).

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Chi phí ngữ cảnh" markdown>

## Ngữ cảnh dài: full hay linear attention?

So với RNN, Transformer chỉ cần O(1) bước tuần tự nên huấn luyện song song trên GPU rất tốt. Đổi lại, nó tính điểm cho mọi cặp token: **O(n²)** theo độ dài ngữ cảnh. **Linear attention** bỏ softmax để đổi thứ tự phép nhân: tính Kᵀ·V trước, thành một **trạng thái S cỡ cố định**, cập nhật dần theo từng token.

| | Full (softmax) | Linear |
|---|---|---|
| Chi phí theo n | O(n²) | O(n) |
| Token mới nhìn vào | mọi token trước nó | một trạng thái đã nén |
| Ngữ cảnh dài | tốt hơn | khó hơn |
| Bộ nhớ | KV cache tăng theo n | cố định |

Thực tế nhiều mô hình **xen kẽ** hai loại. Giới hạn độ dài ngữ cảnh đến từ cách mô hình học dùng thông tin vị trí: vượt quá độ dài lúc huấn luyện thì thường kém.

!!! tip "Vì sao người xây agent cần biết?"
    Agent thường phải xử lý ngữ cảnh rất dài, và hiệu năng suy luận là một quyết định thiết kế. Biết điểm mạnh, điểm yếu của kiến trúc giúp chọn đúng mô hình và dựng harness quanh nó.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="3" data-short="Huấn luyện" markdown>

## Huấn luyện: pre → mid → post

Mục tiêu: tăng xác suất cho token thật sự xuất hiện trong dữ liệu. Hàm mất mát **cross-entropy** chỉ giữ log xác suất của token đúng. Ví dụ trong bài giảng: dữ liệu viết "The class was about **how** …" mà mô hình chỉ cho "how" xác suất 0,0124, nên loss = −log(0,0124) ≈ 1,907. Slide dùng log cơ số 10; với log tự nhiên thì ≈ 4,39.

| Giai đoạn | Làm gì |
|---|---|
| **Pre-training** | văn bản web khổng lồ: trích văn bản → lọc theo luật → nhận diện ngôn ngữ → lọc chất lượng → khử trùng lặp; chọn tỉ lệ trộn các miền |
| **Mid-training** | đổi tỉ lệ trộn, thêm dữ liệu miền đích (toán, code…) |
| **Post-training** | tinh chỉnh theo chỉ dẫn; học từ sở thích của con người; **RLVR** — phần thưởng kiểm chứng được (unit test, chứng minh Lean, so khớp đáp án, trạng thái hệ thống) |
| **Cho agent** | dữ liệu riêng, ví dụ SWE-smith tổng hợp tác vụ kỹ thuật phần mềm |

!!! warning "Phản hồi của con người có giá"
    Người gán nhãn không phải lúc nào cũng đáng tin, mỗi người một sở thích, và có thể tạo động cơ tối ưu xấu: mô hình nịnh người dùng (*sycophancy*) hoặc tỏ ra chắc chắn quá mức.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="3" data-short="Prefill & decode" markdown>

## Lúc chạy: prefill, decode và KV cache

Khi trả lời, LLM làm hai pha:

- **Prefill**: xử lý toàn bộ prompt **song song** trong một lượt.
- **Decode**: sinh **từng token một**. Mỗi token mới chỉ cần tính Q, K, V của chính nó rồi nhìn lại K, V của các token trước.

**KV cache** lưu K, V của các token đã xử lý để khỏi tính lại; nó lớn dần theo độ dài ngữ cảnh. Nói chung (theo mô hình *roofline*), prefill nặng về tính toán, còn decode nặng về đọc bộ nhớ.

!!! tip "Speculative decoding"
    Một mô hình nháp nhỏ đoán trước vài token; mô hình lớn kiểm tra cả cụm trong một lượt và giữ phần đúng. Văn bản càng dễ đoán (như code) thì tăng tốc càng nhiều.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="3" data-short="Test-time scaling" markdown>

## Nghĩ lâu hơn lúc chạy

Ngoài làm mô hình to hơn, ta có thể cho nó **tốn thêm tính toán lúc trả lời** (*test-time scaling*):

- **Chain-of-thought**: viết các bước trung gian trước khi trả lời.
- **Mô hình suy luận**: được huấn luyện để nghĩ dài, tự phát hiện sai ("khoan đã…") và kiểm tra lại. Nhiều mô hình cho chọn mức nỗ lực thấp/vừa/cao; GPT-OSS chẳng hạn đặt `Reasoning: high` ngay trong system prompt.
- **Lấy mẫu nhiều lần**: càng thử nhiều, tỉ lệ bài có ít nhất một lời giải đúng càng cao. Không có bộ kiểm chứng thì dùng **self-consistency** (bỏ phiếu đa số).

Chọn mức nỗ lực dưới sân khấu để xem vết suy nghĩ dài ra hay ngắn lại.

!!! info "Huấn luyện để biết dừng"
    Một cách được nhắc trong bài giảng: thưởng +1 khi đúng, 0 khi sai, −1 khi sai **và** vượt ngân sách token; hệ số phạt lớn hơn ở mức nỗ lực thấp.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="JSON & ràng buộc" markdown>

## Đầu ra có cấu trúc

Trong một hệ thống AI phức hợp, các thành phần cần một "hợp đồng" chung để trao đổi — thường là JSON đúng schema. Có mấy cách:

- **Constrained decoding**: ở mỗi bước, che mọi token không hợp lệ theo ngữ pháp (SGLang dùng máy trạng thái hữu hạn).
- **Signature kiểu DSPy**: khai báo trường vào/ra kèm kiểu; framework tự dựng prompt và kiểm tra.
- **Bộ phân loại nhỏ** trên embedding, khi chỉ cần chọn nhãn.

Bật công tắc dưới sân khấu. Không ràng buộc, mô hình có thể viết "hẹn gặp": người đọc vẫn hiểu, nhưng code phía sau thì vỡ.

```python
class ExtractContact(dspy.Signature):
    message: str = dspy.InputField()
    name: str = dspy.OutputField()
    email: str | None = dspy.OutputField()
    intent: Literal["meeting", "intro", "follow-up"] = dspy.OutputField()
```

<small>Ví dụ minh họa, phỏng theo ví dụ trích thông tin liên hệ trong bài giảng.</small>

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="4" data-short="Context engineering" markdown>

## Context engineering

Ngữ cảnh của một agent thường gồm: system prompt, mô tả công cụ, lịch sử hội thoại, bộ nhớ, kết quả gọi công cụ và file đính kèm. Sao không nhét hết vào? Vì **context rot**: ngữ cảnh càng dài, mô hình càng khó suy luận và tổng hợp chính xác (benchmark OOLONG).

Không có công thức duy nhất (HW1 của khóa là để thử nghiệm điều này), nhưng có vài mẹo:

| Mẹo | Ý chính |
|---|---|
| Tránh phình | ít công cụ cũng đủ — agent lập trình "Pi" chỉ có read, write, edit, bash; dùng truy xuất để lấy đúng phần cần |
| Thêm tuần tự | chỉ nối vào cuối để giữ KV cache (xem bước sau) |
| Đo đạc | dựng bộ đánh giá để thử từng thay đổi về ngữ cảnh |
| Nén (*compaction*) | giữ quá nhiều thì lại phải nén sớm; bỏ quá nhiều thì mất thông tin quan trọng |

!!! note "Một hướng khác"
    *Recursive Language Models* coi prompt dài như một môi trường bên ngoài, để mô hình tự gọi lại chính mình trên từng phần.

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="4" data-short="Phá KV cache" markdown>

## Chèn vào giữa làm hỏng KV cache

KV cache chỉ dùng lại được khi phần đầu ngữ cảnh **giữ nguyên**. Nối thêm vào cuối thì mọi K, V cũ vẫn đúng. Chèn một từ vào giữa (bài giảng chèn "Actually" sau "The class") thì vị trí của mọi token phía sau đổi, K và V của chúng phải tính lại: chậm hơn và tốn tiền hơn.

| Sai lầm | Hậu quả | Cách tránh |
|---|---|---|
| Sửa nội dung ở đầu prompt mỗi lượt (ví dụ minh họa: chèn giờ hiện tại vào system prompt) | mất cache, tăng độ trễ và chi phí | giữ phần đầu cố định, thông tin hay đổi đặt ở cuối |
| Nhồi mọi thứ vào ngữ cảnh | context rot | truy xuất có chọn lọc |
| Quá nhiều công cụ | dễ chọn nhầm, tốn token | bộ công cụ nhỏ và rõ ràng |
| Tin JSON viết tự do | lỗi khi parse | constrained decoding, schema |

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- LLM là **mô hình sinh**, đoán token tiếp theo; cách giải mã (*T*, top-p…) đổi tính chất đầu ra.
- **Attention** mạnh nhưng O(n²); linear attention rẻ hơn nhưng nhớ xa kém; mô hình mới thường **lai**.
- Huấn luyện: **pre → mid → post** (chỉ dẫn, sở thích, RLVR) → dữ liệu riêng cho agent.
- Lúc chạy: **prefill/decode**, KV cache, speculative decoding, **test-time scaling**.
- Với agent: **đầu ra có cấu trúc** và **context engineering** là hai kỹ năng dùng hằng ngày.

**Tiếp theo:** [Bài 3 · RAG — truy xuất để trả lời](rag.md) — lấy đúng tài liệu cần đưa vào ngữ cảnh.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=Vr1NzH8bT44" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/Vr1NzH8bT44/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 2 — LLMs for Agent Builders: Context Engineering</strong><small>Stanford Online · Michael Ryan · Tiếng Anh</small></span>
</a>
</div>

- Slide bài giảng (PDF, tiếng Anh): [lecture02.pdf](https://web.stanford.edu/class/cs329z/slides/lecture02.pdf)
- Bài đọc của khóa:
    - Vaswani và cộng sự — [Attention Is All You Need](https://arxiv.org/abs/1706.03762) (2017)
    - Katharopoulos và cộng sự — [Transformers are RNNs: Fast Autoregressive Transformers with Linear Attention](https://arxiv.org/abs/2006.16236) (2020)
    - Anthropic — [Effective context engineering for AI agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) (2025)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Mô hình ngôn ngữ mô hình hóa xác suất của chuỗi token thuộc loại mô hình nào?</p>
<label class="mcq-opt"><input type="radio"><span>Mô hình phân biệt, như SVM</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình sinh — vì vậy lấy mẫu được</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình phân cụm</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình hồi quy tuyến tính</span></label>
<p class="mcq-explain">LLM học phân phối của dữ liệu nên là mô hình sinh; ta lấy mẫu từ phân phối token tiếp theo để tạo văn bản.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">2. Vì sao khi tính xác suất của cả câu, người ta thường cộng log thay vì nhân trực tiếp?</p>
<label class="mcq-opt"><input type="radio"><span>Vì phép cộng cho kết quả chính xác hơn về mặt toán học</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì log làm mô hình học nhanh hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì tích của nhiều xác suất nhỏ trở nên cực nhỏ, dễ bị tràn dưới khi tính bằng số thực</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì softmax chỉ nhận đầu vào là log</span></label>
<p class="mcq-explain">Ví dụ trong bài giảng: một câu ngắn đã có xác suất cỡ 10⁻¹⁷. Cộng log giữ được độ ổn định số học.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">3. Agent của bạn chủ yếu sinh code và giải toán. Nên chỉnh giải mã thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Temperature thấp để đầu ra ổn định, dễ đoán</span></label>
<label class="mcq-opt"><input type="radio"><span>Temperature thật cao để đa dạng</span></label>
<label class="mcq-opt"><input type="radio"><span>Top-p = 1 và temperature 2</span></label>
<label class="mcq-opt"><input type="radio"><span>Luôn dùng beam search vì nó rẻ nhất</span></label>
<p class="mcq-explain">Toán và code cần tính ổn định nên dùng temperature thấp. Beam search lại tốn thời gian và bộ nhớ hơn.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">4. Mặt nạ nhân quả (causal mask) trong attention làm gì?</p>
<label class="mcq-opt"><input type="radio"><span>Che các token hiếm trong từ vựng</span></label>
<label class="mcq-opt"><input type="radio"><span>Bỏ softmax để tính nhanh hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Gộp nhiều đầu attention thành một</span></label>
<label class="mcq-opt"><input type="radio"><span>Bảo đảm mỗi token chỉ chú ý đến chính nó và các token đứng trước</span></label>
<p class="mcq-explain">Các vị trí "tương lai" bị đặt điểm −∞ trước softmax, nên trọng số của chúng bằng 0.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">5. Nhận định nào đúng về linear attention so với full (softmax) attention?</p>
<label class="mcq-opt"><input type="radio"><span>Chi phí O(n²) nhưng nhớ ngữ cảnh dài tốt hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Chi phí O(n), trạng thái có kích thước cố định, nhưng khó xử lý ngữ cảnh dài hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Cần KV cache lớn hơn full attention</span></label>
<label class="mcq-opt"><input type="radio"><span>Hoàn toàn thay thế full attention trong mọi mô hình hiện đại</span></label>
<p class="mcq-explain">Linear attention nén quá khứ thành một trạng thái cố định nên rẻ, nhưng mất độ chính xác khi nhớ xa. Thực tế nhiều mô hình xen kẽ hai loại.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">6. RLVR (học tăng cường với phần thưởng kiểm chứng được) hợp nhất với loại việc nào?</p>
<label class="mcq-opt"><input type="radio"><span>Viết thơ</span></label>
<label class="mcq-opt"><input type="radio"><span>Trò chuyện xã giao</span></label>
<label class="mcq-opt"><input type="radio"><span>Toán và code — kiểm tra được bằng unit test, chứng minh, so khớp đáp án</span></label>
<label class="mcq-opt"><input type="radio"><span>Bất kỳ việc gì có người chấm điểm theo sở thích</span></label>
<p class="mcq-explain">RLVR cần một bộ kiểm chứng tự động; toán và code là ví dụ điển hình. Thiết kế bộ kiểm chứng vẫn cần cẩn thận.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">7. Vì sao nên thêm thông tin mới vào cuối ngữ cảnh thay vì chèn vào giữa?</p>
<label class="mcq-opt"><input type="radio"><span>Để K, V đã lưu trong KV cache vẫn dùng lại được</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì mô hình không đọc được phần giữa</span></label>
<label class="mcq-opt"><input type="radio"><span>Để giảm số token của system prompt</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì attention chỉ nhìn token cuối cùng</span></label>
<p class="mcq-explain">Chèn vào giữa làm đổi vị trí mọi token phía sau, nên K, V của chúng phải tính lại.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">8. Constrained decoding bảo đảm đầu ra đúng schema bằng cách nào?</p>
<label class="mcq-opt"><input type="radio"><span>Nhắc mô hình "hãy trả về JSON" thật nhiều lần</span></label>
<label class="mcq-opt"><input type="radio"><span>Sinh xong rồi thử parse, lỗi thì bỏ</span></label>
<label class="mcq-opt"><input type="radio"><span>Tăng temperature</span></label>
<label class="mcq-opt"><input type="radio"><span>Ở mỗi bước, che các token không hợp lệ theo ngữ pháp/schema để mô hình chỉ chọn được token hợp lệ</span></label>
<p class="mcq-explain">Ví dụ SGLang dùng máy trạng thái hữu hạn để biết token nào hợp lệ ở mỗi vị trí.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Maxime Labonne — [Decoding Strategies in Large Language Models](https://huggingface.co/blog/mlabonne/decoding-strategies) (Hugging Face blog)
- Hsieh và cộng sự — [RULER: What's the Real Context Size of Your Long-Context Language Models?](https://arxiv.org/abs/2404.06654)
- Chen và cộng sự — [Accelerating Large Language Model Decoding with Speculative Sampling](https://arxiv.org/abs/2302.01318)
- Brown và cộng sự — [Large Language Monkeys: Scaling Inference Compute with Repeated Sampling](https://arxiv.org/abs/2407.21787)
- Zheng và cộng sự — [SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104) · [DSPy](https://dspy.ai/)
- [Oolong: Evaluating Long Context Reasoning and Aggregation Capabilities](https://arxiv.org/abs/2511.02817) · [Recursive Language Models](https://arxiv.org/abs/2512.24601)
- [SWE-smith: Scaling Data for Software Engineering Agents](https://arxiv.org/abs/2504.21798)
