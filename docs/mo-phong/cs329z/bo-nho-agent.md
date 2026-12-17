---
title: "Bài 7 · Kiến trúc bộ nhớ"
description: "CS329Z bài 7 — vì sao agent cần bộ nhớ, bốn loại bộ nhớ theo CoALA, nơi lưu, bốn mẫu kiến trúc (Voyager, MemGPT, Generative Agents, Mem0), cách đánh giá và các thách thức mở. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 7 · Kiến trúc bộ nhớ

<p class="sim-lead">Tóm tắt bài giảng 7 của Stanford CS329Z: agent chạy lâu, qua nhiều phiên, cần nhớ người dùng, nhớ cách làm việc và nhớ mình đang làm tới đâu. Bài này phân loại bộ nhớ, đi qua bốn mẫu kiến trúc, cách đánh giá, và những chỗ bộ nhớ còn gây hại.</p>

<div class="sim-lesson" data-sim="cs329z/bo-nho-agent" markdown>

<div class="sim-goals" markdown>

- Hiểu vì sao agent nhiều phiên cần bộ nhớ
- Phân biệt các loại bộ nhớ và những nơi có thể lưu chúng
- Nắm bốn mẫu kiến trúc bộ nhớ: học quy trình, phân tầng, phản tư, bảo trì
- Biết một benchmark bộ nhớ tốt cần gì, và các benchmark hiện có cho thấy gì
- Nhận ra các thách thức mở: nhớ gì quên gì, bị tấn công, lộ riêng tư, dùng sai

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Vì sao cần nhớ" markdown>

## Không có bộ nhớ thì sao?

Agent không có bộ nhớ mất ba thứ:

- **Quy trình**: mỗi lần phải dạy lại cách làm việc.
- **Kiến thức**: sự thật, quy tắc, sở thích quan trọng biến mất giữa các phiên.
- **Tiến độ**: phiên càng dài, agent càng dễ quên mình đã làm gì, mục tiêu và chỉ dẫn lúc đầu.

Ngược lại, bộ nhớ cho ta **cá nhân hóa** (hiểu sở thích của bạn), **học từ kinh nghiệm** (học kỹ năng ở phiên này, dùng ở phiên sau) và **giữ trạng thái** (mở phiên mới vẫn làm tiếp được việc cũ).

Ví dụ trong bài báo PersonaMem (Jiang và cộng sự, 2025), xem trong cảnh: phiên 2, người dùng nói thích đồ Ý, nhất là pizza. Phiên 12, họ phát hiện mình dị ứng gluten và chuyển sang đồ Địa Trung Hải. Phiên 20, họ hỏi tối nay nấu gì. Câu trả lời tốt nhớ **bản cập nhật**; câu trả lời tệ vẫn gợi ý mì Ý.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="0" data-short="Giữ trạng thái" markdown>

## Thử tay: giữ trạng thái giữa các phiên

Ví dụ của Du và cộng sự (2025). Phiên trước, người dùng đã bàn gần xong vé máy bay: San Francisco → Sydney, United Airlines, hạng phổ thông. Phiên mới, họ nói: *"chốt vé hôm trước đi"*. Bật hoặc tắt bộ nhớ nhiều phiên dưới cảnh:

- **Tắt**: agent hỏi lại từng chi tiết: đi từ đâu, tới đâu, ngày nào… Mất **10 lượt**.
- **Bật**: một bộ truy xuất kéo bốn ô thông tin từ phiên cũ (nơi đi, nơi đến, hãng, hạng ghế), agent đi thẳng tới bước xác nhận. Chỉ **2 lượt**.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Bốn loại bộ nhớ" markdown>

## Thử tay: bốn loại bộ nhớ

Khung **CoALA** (Sumers và cộng sự, 2023) chia bộ nhớ agent thành một bộ nhớ làm việc và ba bộ nhớ dài hạn. Chọn một loại dưới cảnh:

| Loại | Chứa gì | Ví dụ |
|---|---|---|
| **Làm việc** | thứ agent đang thấy và suy luận: quan sát, mục tiêu, input, suy nghĩ | thường chính là cửa sổ ngữ cảnh |
| **Episodic** (trải nghiệm) | chuỗi hành vi đã qua, thường là log thô | dòng ký ức của Generative Agents; kho hội thoại cũ |
| **Semantic** (kiến thức) | sự thật về thế giới và về người dùng | "bộ nhớ" của ChatGPT: *có con gái 2 tuổi tên Lina* |
| **Procedural** (kỹ năng) | biết **làm thế nào** | file `SKILL.md` |

Bộ nhớ có thể nằm **trong trọng số** (kiến thức lúc tiền huấn luyện, khả năng làm theo chỉ dẫn; muốn đổi thì fine-tune) hoặc **trong ngữ cảnh** (sự thật, kỹ năng, hội thoại được truy xuất vào; do bộ quản lý ngữ cảnh lo). Episodic chỉ có dạng ngữ cảnh.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Lưu ở đâu" markdown>

## Thử tay: lưu ở đâu?

Ba câu hỏi thiết kế: lưu **cái gì** (sự thật, quy trình, mạch hội thoại…), **khi nào** ghi và đọc (agent tự gọi công cụ, tiến trình chạy nền, theo sự kiện…), và lưu **thế nào**. Ba cách lưu phổ biến, chọn dưới cảnh:

- **Hệ thống file**: mỗi ký ức là một file, có sẵn cây thư mục; agent tự quản lý, và `grep`, `ls`… chính là công cụ bộ nhớ. Ví dụ: `AGENTS.md` (kỹ năng), `/knowledge/*.md` (kiến thức), `/conversations/*.json` (trải nghiệm).
- **Database**: vector database để tìm theo nghĩa (nhớ lại bài RAG), SQLite khi cần lọc theo metadata, BM25 khi cần khớp đúng từ.
- **Knowledge graph** (như Zep): nút là người, công ty, chủ đề; cạnh là quan hệ, và cạnh có thể mang **thời hạn**, ví dụ "làm ở … đến 3/2026". Zep xếp ba tầng: đoạn thô → thực thể và quan hệ → cụm và tóm tắt.

Câu hỏi và dữ kiện trong cảnh là ví dụ minh họa.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Học quy trình" markdown>

## Thử tay: mẫu 1, học quy trình từ kinh nghiệm

Bài giảng gom kiến trúc bộ nhớ thành bốn mẫu: **học quy trình**, **phân tầng**, **phản tư**, **bảo trì**. Mẫu đầu tiên: nhớ lại những lần làm thành công.

**Voyager** (Wang và cộng sự, 2023) chơi Minecraft và tự viết code cho từng việc. Code chạy được thì cất vào **thư viện kỹ năng**: khóa là embedding của một đoạn mô tả, giá trị là chính đoạn code. Gặp việc mới, nó lấy ra 5 kỹ năng liên quan nhất. Chọn agent dưới cảnh để xem cần bao nhiêu vòng prompt để mở khóa từng cấp công cụ:

| | Gỗ | Đá | Sắt | Kim cương |
|---|---|---|---|---|
| Voyager | 6 | 11 | 21 | 102 (1/3 lần chạy) |
| Voyager không thư viện | 7 | 9 | 29 | không đạt |
| AutoGPT | 92 | 94 | 135 | không đạt |
| ReAct, Reflexion | không đạt | không đạt | không đạt | không đạt |

Các mẫu cùng họ:

- **Agent Workflow Memory** (Wang và cộng sự, 2024) rút các đoạn thao tác lặp lại từ những lần làm đúng thành "workflow" và đưa vào system prompt. Trên WebArena nó đạt 33,2%, nhỉnh hơn bộ workflow do người viết (32,1%), và học nhanh từ khoảng 40 truy vấn.
- **Skill file**: chỉ mô tả ngắn của mỗi skill nằm sẵn trong ngữ cảnh; agent đọc toàn bộ `SKILL.md` khi cần. Đây là lời giải phổ biến cho agent đa năng.

Giới hạn: các kho quy trình này chưa chịu được môi trường thay đổi, ví dụ một bản Minecraft đã bị chỉnh sửa.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="MemGPT" markdown>

## Thử tay: mẫu 2, bộ nhớ phân tầng (MemGPT)

Ý chính của **MemGPT** (Packer và cộng sự, 2023): cho LLM **công cụ để tự quản lý bộ nhớ**, giống hệ điều hành quản lý RAM và đĩa.

- **Trong cửa sổ ngữ cảnh**: system prompt (chỉ đọc), **working context** (đọc-ghi qua hàm), **hàng đợi FIFO** tin nhắn.
- **Ngoài cửa sổ**: **recall storage** (toàn bộ lịch sử tin nhắn, tìm theo chuỗi hoặc ngày) và **archival storage** (vector database).

Chọn một thao tác dưới cảnh: ghi vào working context khi bị cảnh báo đầy bộ nhớ, sửa một ký ức cũ, tìm trong lịch sử, hoặc tìm trong kho tài liệu (kết quả trả về theo trang). Trên bài kiểm tra truy xuất ký ức sâu, GPT-4 tăng từ 32,1% lên 92,5% khi có MemGPT.

**MemoryOS** (Kang và cộng sự, 2025) chia ba tầng: ngắn hạn (các trang hội thoại, vào trước ra trước), trung hạn (gom trang thành đoạn, mỗi đoạn có độ "nóng"), dài hạn (hồ sơ người dùng và agent). Đoạn nào nóng quá ngưỡng thì được đưa lên dài hạn, đoạn nguội bị xóa.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Phản tư" markdown>

## Mẫu 3: phản tư trước khi lưu

Không lưu thô mọi thứ, mà **suy ngẫm** rồi mới lưu. Reflexion (bài 6) là một ví dụ: bài học sau mỗi lần thử được ghi vào bộ nhớ dài hạn.

**Generative Agents** (Park và cộng sự, 2023): 25 nhân vật sống trong một thị trấn giả lập. Mọi thứ nhân vật nhận thấy đều vào **dòng ký ức**. Khi cần hành động, nó lấy ra các ký ức có điểm cao nhất:

**điểm = độ mới + độ quan trọng + độ liên quan**

Hỏi Isabella *"Bạn đang mong chờ điều gì nhất?"*, ký ức "lên kế hoạch tiệc Valentine ở Hobbs Cafe" được 2,34 = 0,91 + 0,63 + 0,80, cao nhất, nên cô trả lời về bữa tiệc.

Ngoài ra, nhân vật định kỳ **phản tư** (rút ra nhận định ở mức cao hơn) và **lập kế hoạch**, rồi ghi lại vào chính dòng ký ức. Bỏ phản tư thì nhân vật kém "giống người" hơn; bỏ thêm kế hoạch và quan sát thì càng kém.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Bảo trì" markdown>

## Thử tay: mẫu 4, bảo trì bộ nhớ

Bộ nhớ cũ cần được dọn, sửa, cập nhật.

**Mem0** (Chhikara và cộng sự, 2025) chạy hai pha. Pha trích xuất: một LLM đọc bản tóm tắt, vài tin nhắn gần nhất và tin mới, rồi rút ra ký ức ứng viên. Pha cập nhật: lấy các ký ức giống nhất trong database, rồi một lời gọi công cụ chọn một trong bốn thao tác: **ADD**, **UPDATE**, **DELETE**, **NOOP**. Chọn tin nhắn mới dưới cảnh để xem thao tác nào được chọn (các tin và ký ức là ví dụ minh họa).

Hai ý khác:

- **Sleep-time compute** (Lin và cộng sự, 2025): khi agent "ngủ", cho LLM suy nghĩ trước về ngữ cảnh thô và viết lại thành ngữ cảnh đã học. Lúc người dùng hỏi, trả lời nhanh mà tốn ít token hơn.
- **A-Mem** (Xu và cộng sự, 2025): một agent riêng chỉ để quản lý bộ nhớ: viết ghi chú, nối ghi chú liên quan, và cập nhật ghi chú cũ khi có ghi chú mới.

Mẫu nào cũng có giá: dùng lại quy trình thì tiết kiệm nhưng quy trình có thể lỗi thời; ngữ cảnh nhỏ đòi hỏi quản lý bộ nhớ đáng tin; trừu tượng hóa dễ sinh kết luận không có căn cứ; sắp xếp lại thì tốn tính toán và có thể làm mất thông tin.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="3" data-short="Đánh giá" markdown>

## Đánh giá bộ nhớ agent

Một benchmark bộ nhớ tốt cần bốn tính chất: **thực tế** (nguồn ký ức và câu hỏi giống tình huống thật), **ngữ cảnh dài** (hội thoại ngắn thì không cần bộ nhớ), **đủ khó** (dễ quá thì không phân biệt được hệ nào kém), **kiểm chứng được** (biết chắc lúc nào đúng, lúc nào sai). Chọn một benchmark dưới cảnh:

| Benchmark | Nguồn ký ức | Điều đáng nhớ |
|---|---|---|
| **LoCoMo** | hội thoại giả lập giữa hai người dùng, ~16 nghìn token | lấy thêm ký ức thì độ phủ tăng (82,7% với top-50) mà độ đúng câu trả lời vẫn quanh 40: tìm đúng chưa chắc đã dùng đúng |
| **PersonaMem** | hội thoại người dùng – trợ lý, sở thích thay đổi theo thời gian, tới gần 1 triệu token | câu hỏi trắc nghiệm; Mem0 và RAG đều giúp tăng điểm rõ |
| **LongMemEval-v2** | trajectory của web agent, 25–115 triệu token | chỉ vài trajectory chứa câu trả lời; bộ nhớ dạng file thắng truy xuất (dù dùng mô hình mạnh hơn) |
| **MemoryArena** | chuỗi việc con nối tiếp nhau trong 4 môi trường thật | tỉ lệ thành công trung bình tốt nhất chỉ 0,20; các bộ điều khiển bộ nhớ lại kém nhất |

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="4" data-short="Thách thức" markdown>

## Thách thức còn mở

Chọn một thách thức dưới cảnh:

- **Nhớ gì, quên gì**: lúc ghi, ta chưa biết ký ức nào sẽ cần. Giữ hết thì tốn chi phí truy xuất, ngữ cảnh, bảo trì; quên thì có thể mất bằng chứng hay lời hứa còn dang dở. Người dùng chọn họp thứ Năm 10:30 rồi đùa rằng họp trước 10 giờ không tính nếu không có bánh ngọt: nhớ lịch, hay nhớ câu đùa?
- **Bị tấn công**: bộ nhớ là một cửa tấn công. Với AgentPoison (Chen và cộng sự, 2024), kẻ tấn công cài vài ví dụ độc vào bộ nhớ; khi lệnh có cụm kích hoạt "Drive smooth and be safe!", agent lái xe lấy đúng các ví dụ đó ra và phanh gấp.
- **Lộ riêng tư**: được bảo gửi báo cáo tuần cho quản lý, agent đọc lịch rồi ghi luôn "ăn trưa với nhà tuyển dụng" vào email (Shao và cộng sự, 2024).
- **Dùng ký ức sai chỗ**: hỏi về vai trò của cử tri trẻ, agent lại lôi chuyện con cái và thói quen "thay đổi nhỏ cho lành mạnh" của người dùng vào câu trả lời (Hu và cộng sự, 2026). Cách sửa là truy xuất tốt hơn hoặc huấn luyện mô hình bỏ qua ngữ cảnh không liên quan, nhưng chưa cách nào giải quyết trọn.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- Không có bộ nhớ, agent mất **quy trình, kiến thức, tiến độ**; có bộ nhớ thì **cá nhân hóa, học từ kinh nghiệm, giữ trạng thái**.
- Bốn loại: **làm việc** (ngữ cảnh), **episodic**, **semantic**, **procedural**; lưu bằng **file, database** hoặc **knowledge graph**.
- Bốn mẫu: **học quy trình** (Voyager, AWM, skill), **phân tầng** (MemGPT, MemoryOS), **phản tư** (Reflexion, Generative Agents), **bảo trì** (Mem0, sleep-time, A-Mem).
- Benchmark tốt phải **thực tế, dài, khó, kiểm chứng được**; các hệ hiện tại còn xa mới giải xong.
- Bộ nhớ cũng là rủi ro: **quên nhầm, bị đầu độc, lộ riêng tư, cá nhân hóa quá đà**.

**Tiếp theo:** [Bài 8 · Hệ đa agent](he-da-agent.md): khi nào nên dùng nhiều agent, và vì sao chúng hay hỏng.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=qh5tP6PBZ6U" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/qh5tP6PBZ6U/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 7 — How AI Agent Memory Works: MemGPT & Memory Types</strong><small>Stanford Online · Michael Ryan · Tiếng Anh</small></span>
</a>
</div>

- Slide bài giảng (PDF, tiếng Anh): [lecture07.pdf](https://web.stanford.edu/class/cs329z/slides/lecture07.pdf)
- Bài đọc của khóa:
    - Sumers và cộng sự — [Cognitive Architectures for Language Agents (CoALA)](https://arxiv.org/abs/2309.02427) (2023)
    - Packer và cộng sự — [MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560) (2023)
    - Park và cộng sự — [Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442) (2023)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Theo CoALA, "người dùng có con gái 2 tuổi tên Lina" thuộc loại bộ nhớ nào?</p>
<label class="mcq-opt"><input type="radio"><span>Procedural</span></label>
<label class="mcq-opt"><input type="radio"><span>Semantic</span></label>
<label class="mcq-opt"><input type="radio"><span>Episodic</span></label>
<label class="mcq-opt"><input type="radio"><span>Bộ nhớ làm việc</span></label>
<p class="mcq-explain">Semantic là sự thật về thế giới và về người dùng; đó là thứ người ta hay gọi là "bộ nhớ chatbot".</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">2. Khi bộ nhớ là một hệ thống file, công cụ bộ nhớ của agent là gì?</p>
<label class="mcq-opt"><input type="radio"><span>Chỉ có tìm kiếm vector</span></label>
<label class="mcq-opt"><input type="radio"><span>Một API riêng do nhà cung cấp mô hình đưa</span></label>
<label class="mcq-opt"><input type="radio"><span>Không cần công cụ, file tự vào ngữ cảnh</span></label>
<label class="mcq-opt"><input type="radio"><span>Các lệnh bash như grep, ls; agent tự quản lý file của mình</span></label>
<p class="mcq-explain">Mỗi ký ức là một file, có sẵn cây thư mục, và grep, ls… chính là công cụ đọc ghi bộ nhớ.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">3. Voyager cất gì vào thư viện kỹ năng?</p>
<label class="mcq-opt"><input type="radio"><span>Đoạn code chạy được, với khóa là embedding của một đoạn mô tả</span></label>
<label class="mcq-opt"><input type="radio"><span>Ảnh chụp màn hình Minecraft</span></label>
<label class="mcq-opt"><input type="radio"><span>Trọng số mô hình sau mỗi lần fine-tune</span></label>
<label class="mcq-opt"><input type="radio"><span>Toàn bộ lịch sử chat với người chơi</span></label>
<p class="mcq-explain">Gặp việc mới, Voyager lấy 5 kỹ năng liên quan nhất. Nhờ thư viện, nó làm được công cụ kim cương; không có thư viện thì không đạt.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">4. Ý chính của MemGPT là gì?</p>
<label class="mcq-opt"><input type="radio"><span>Mở rộng cửa sổ ngữ cảnh lên hàng triệu token</span></label>
<label class="mcq-opt"><input type="radio"><span>Fine-tune mô hình mỗi ngày với hội thoại mới</span></label>
<label class="mcq-opt"><input type="radio"><span>Cho LLM công cụ để tự quản lý bộ nhớ, như hệ điều hành quản lý RAM và đĩa</span></label>
<label class="mcq-opt"><input type="radio"><span>Xóa sạch ngữ cảnh sau mỗi câu trả lời</span></label>
<p class="mcq-explain">LLM gọi working_context.append/replace, recall_storage.search, archival_storage.search… để đưa thông tin ra vào cửa sổ ngữ cảnh.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">5. Generative Agents chọn ký ức để dùng dựa trên gì?</p>
<label class="mcq-opt"><input type="radio"><span>Chỉ ký ức mới nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Ngẫu nhiên</span></label>
<label class="mcq-opt"><input type="radio"><span>Tổng điểm độ mới + độ quan trọng + độ liên quan</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ ký ức người dùng đánh dấu</span></label>
<p class="mcq-explain">Ví dụ 2,34 = 0,91 + 0,63 + 0,80 cho ký ức về bữa tiệc Valentine, cao nhất nên được dùng để trả lời.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">6. Pha cập nhật của Mem0 chọn trong những thao tác nào?</p>
<label class="mcq-opt"><input type="radio"><span>ADD, UPDATE, DELETE, NOOP</span></label>
<label class="mcq-opt"><input type="radio"><span>PUSH, POP, PEEK</span></label>
<label class="mcq-opt"><input type="radio"><span>SAVE, LOAD, RESET</span></label>
<label class="mcq-opt"><input type="radio"><span>READ, WRITE</span></label>
<p class="mcq-explain">Mem0 lấy các ký ức giống nhất rồi để LLM chọn thêm mới, sửa, xóa hoặc không làm gì.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">7. Kết quả trên LoCoMo cho thấy điều gì?</p>
<label class="mcq-opt"><input type="radio"><span>Tóm tắt luôn tốt hơn lấy nguyên văn hội thoại</span></label>
<label class="mcq-opt"><input type="radio"><span>Không cần bộ nhớ vì hội thoại rất ngắn</span></label>
<label class="mcq-opt"><input type="radio"><span>Càng lấy nhiều ký ức, câu trả lời càng đúng</span></label>
<label class="mcq-opt"><input type="radio"><span>Lấy được đúng ký ức chưa chắc mô hình đã dùng đúng: độ phủ tăng mà độ đúng câu trả lời không tăng theo</span></label>
<p class="mcq-explain">Với top-50 đoạn hội thoại, độ phủ lên 82,7% nhưng F1 câu trả lời chỉ khoảng 40.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">8. AgentPoison minh họa rủi ro nào của bộ nhớ?</p>
<label class="mcq-opt"><input type="radio"><span>Bộ nhớ quá đắt</span></label>
<label class="mcq-opt"><input type="radio"><span>Kẻ tấn công cài vài ví dụ độc vào bộ nhớ; khi lệnh có cụm kích hoạt, agent lấy chúng ra và làm điều nguy hiểm</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent quên lịch họp</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent cá nhân hóa quá đà</span></label>
<p class="mcq-explain">Bộ nhớ là một cửa tấn công: chỉ cần rất ít ví dụ độc, và chúng gần như chắc chắn được lấy ra khi có cụm kích hoạt.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Wang và cộng sự — [Voyager: An Open-Ended Embodied Agent with Large Language Models](https://arxiv.org/abs/2305.16291) (2023)
- Wang và cộng sự — [Agent Workflow Memory](https://arxiv.org/abs/2409.07429) (2024)
- Kang và cộng sự — [Memory OS of AI Agent (MemoryOS)](https://arxiv.org/abs/2506.06326) (2025)
- Lin và cộng sự — [Sleep-time Compute: Beyond Inference Scaling at Test-time](https://arxiv.org/abs/2504.13171) (2025)
- Xu và cộng sự — [A-MEM: Agentic Memory for LLM Agents](https://arxiv.org/abs/2502.12110) (2025)
- Chhikara và cộng sự — [Mem0: Building Production-Ready AI Agents with Scalable Long-Term Memory](https://arxiv.org/abs/2504.19413) (2025)
- Maharana và cộng sự — [Evaluating Very Long-Term Conversational Memory of LLM Agents (LoCoMo)](https://aclanthology.org/2024.acl-long.747/) (2024)
- Jiang và cộng sự — [Know Me, Respond to Me: Benchmarking LLMs for Dynamic User Profiling and Personalized Responses at Scale (PersonaMem)](https://arxiv.org/abs/2504.14225) (2025)
- Wu và cộng sự — [LongMemEval-V2: Evaluating Long-Term Agent Memory Toward Experienced Colleagues](https://arxiv.org/abs/2605.12493) (2026)
- He và cộng sự — [MemoryArena: Benchmarking Agent Memory in Interdependent Multi-Session Agentic Tasks](https://arxiv.org/abs/2602.16313) (2026)
- Chen và cộng sự — [AgentPoison: Red-teaming LLM Agents via Poisoning Memory or Knowledge Bases](https://arxiv.org/abs/2407.12784) (2024)
- Shao và cộng sự — [PrivacyLens: Evaluating Privacy Norm Awareness of Language Models in Action](https://arxiv.org/abs/2409.00138) (2024)
- Hu và cộng sự — [OP-Bench: Benchmarking Over-Personalization for Memory-Augmented Personalized Conversational Agents](https://arxiv.org/abs/2601.13722) (2026)
- Du và cộng sự — [MemGuide: Intent-Driven Memory Selection for Goal-Oriented Multi-Session LLM Agents](https://arxiv.org/abs/2505.20231) (2025)
