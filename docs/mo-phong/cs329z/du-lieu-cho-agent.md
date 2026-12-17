---
title: "Bài 10 · Agent cần dữ liệu gì?"
description: "CS329Z bài 10 — vì sao dữ liệu là đòn bẩy chính, lượt chạy và môi trường, mặt nạ loss, nguồn phần thưởng, năm nguồn dữ liệu cho agent (người làm mẫu, đào từ web, tổng hợp lượt chạy, tổng hợp tác vụ, giả lập), và những điều dữ liệu vô tình dạy. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 10 · Agent cần dữ liệu gì?

<p class="sim-lead">Tóm tắt bài giảng 11 của Stanford CS329Z. Bài trước giữ nguyên trọng số và chỉnh những thứ quanh mô hình, còn bài này dạy chính mô hình thành agent giỏi hơn, và đòn bẩy chính là dữ liệu. Ta xem dữ liệu agent trông thế nào, lấy từ đâu, và nó có thể vô tình dạy mô hình những gì.</p>

<div class="sim-lesson" data-sim="cs329z/du-lieu-cho-agent" markdown>

<div class="sim-goals" markdown>

- Hiểu vì sao dữ liệu là đòn bẩy chính, và vì sao agent cần môi trường chứ không chỉ văn bản
- Phân biệt lượt chạy với môi trường, biết mặt nạ loss, các nguồn phần thưởng, và cách SFT, RL dùng chúng
- Biết ba nguồn đầu: người làm mẫu, đào từ web, tổng hợp lượt chạy
- Biết cách tổng hợp tác vụ, môi trường và người dùng giả lập
- Nhận ra những điều dữ liệu vô tình dạy: lách phần thưởng, học thuộc, dính harness, huấn luyện quá đà

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Vì sao dữ liệu" markdown>

## Vì sao dữ liệu?

Trong hai năm qua, mô hình ngôn ngữ làm việc của agent giỏi lên rất nhiều, và bài giảng cho rằng lý do gần như hoàn toàn là lượng lớn dữ liệu "kiểu agent" được tạo ra. Các phòng lab công khai kiến trúc và cách huấn luyện, nhưng gần như không nói gì về dữ liệu. Llama 3 là một ví dụ. Họ cũng chi rất nhiều tiền để mua dữ liệu và môi trường.

Mỗi giai đoạn huấn luyện dùng một loại dữ liệu:

| Giai đoạn | Dữ liệu |
|---|---|
| Tiền huấn luyện | Văn bản Internet |
| SFT & RLHF | Hội thoại: bản mẫu để bắt chước |
| RL | Môi trường: nơi để luyện tập |

"Dữ liệu agent" thường là **hội thoại** và **môi trường**. Văn bản trên mạng chỉ *kể lại* cách sửa lỗi, ví dụ "bọc chuỗi bằng `strptime()` là chạy". Trong môi trường, agent tự `grep`, chạy `pytest` thấy lỗi, sửa, rồi chạy lại thấy đạt. Với cùng một mô hình nền, dữ liệu sau huấn luyện khác nhau cho kết quả rất khác nhau, như OpenThoughts-Agent cho thấy trên Terminal-Bench 2.0 và SWE-bench Verified.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Giải phẫu lượt chạy" markdown>

## Thử tay: giải phẫu một lượt chạy

Có hai loại dữ liệu agent chính:

- **Lượt chạy** (trajectory): bản ghi lại một agent giải một tác vụ. Ta SFT trên đó để mô hình **bắt chước**.
- **Môi trường** (environment): một tác vụ kèm cách kiểm tra đã làm xong hay chưa. Ta chạy RL trên đó để mô hình **luyện tập**.

Cảnh dưới là lượt chạy ví dụ trên slide: agent sửa lỗi `separability_matrix` trong astropy. Hệ thống, đề bài và đầu ra công cụ chỉ là **ngữ cảnh**. Mô hình chỉ học dự đoán lời nghĩ và hành động của **agent**: đó là **mặt nạ loss**. Định dạng hành động (gọi hàm, văn bản ReAct hay đoạn mã) do hệ thống quanh mô hình quyết định.

Chọn "Phần được học" để xem khối nào được tính loss.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Môi trường & phần thưởng" markdown>

## Thử tay: môi trường và phần thưởng

Một môi trường để huấn luyện gồm: **đề bài** mô tả việc cần làm, agent đọc rồi làm việc trong **sandbox** (terminal, trình duyệt, trình mô phỏng, hay cả thế giới thật) theo vòng ReAct, **nộp bài**, và **bộ chấm** quyết định đạt hay trượt.

Với SFT, "phần thưởng" là đoán đúng hành động kế tiếp. Với RL, phần thưởng đến từ bộ chấm, và có bốn loại xếp theo một trục:

| Bộ chấm | Cách chấm | |
|---|---|---|
| Test code | chạy unit test, kết quả xác định | đáng tin nhưng hẹp |
| Rubric | LLM hoặc người kiểm một danh sách | |
| LLM-as-a-judge | mô hình xếp hạng từ hai lời giải trở lên | |
| Sở thích con người | người xem và chọn câu tốt nhất | tổng quát nhưng mờ |

Chọn từng bộ chấm dưới cảnh để xem nó nằm đâu trên trục.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="SFT hay RL" markdown>

## Nhiều lượt chạy: SFT hay RL?

Cho agent chạy một môi trường nhiều lần, ta được nhiều lượt chạy, có lượt đạt có lượt trượt. Có hai cách dùng chúng:

- **Chọn lọc → SFT:** chỉ giữ các lượt tốt, rồi cho mô hình bắt chước.
- **Chấm điểm → RL:** dùng mọi lượt, mỗi lượt được cân theo phần thưởng của nó.

Mỗi giai đoạn cần bao nhiêu dữ liệu? Các lab hiếm khi công bố, nhưng DeepSeek là một mốc tham khảo. V3 dùng 14,8T token tiền huấn luyện và 1,5M ví dụ SFT. V3.2 dùng 85k đề bài RL. Về tính toán, V3 tốn 2.664k GPU-giờ H800 cho tiền huấn luyện, 119k cho giai đoạn giữa và chỉ 5k cho sau huấn luyện. Một năm sau, với V3.2, ngân sách sau huấn luyện đã vượt 10% tiền huấn luyện.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Năm nguồn dữ liệu" markdown>

## Thử tay: năm nguồn dữ liệu

Bài giảng chia cách thu thập môi trường, tác vụ và lượt chạy thành năm nhóm. Với mỗi nhóm, hãy cân ba điều: **chi phí**, **độ thật** và **khả năng mở rộng**.

1. **Người làm mẫu.** Người làm từng tác vụ, máy ghi lại mọi bước. Mind2Web có 2.350 tác vụ trên 137 trang web thuộc 31 lĩnh vực, chỉ có hành động, không có lời giải thích. OpenCUA ghi 22,6K tác vụ ngay trên máy của người làm (Windows, macOS, Ubuntu), có thêm lời giải thích tổng hợp cho từng bước.
2. **Đào từ web và đời thực.** Biến issue, hướng dẫn, video có sẵn thành dữ liệu.
3. **Tổng hợp lượt chạy.** Mô hình tự viết hoặc tự chạy các bước.
4. **Tổng hợp tác vụ và môi trường.** Tự dựng sandbox, đề bài và bộ chấm.
5. **Người dùng và môi trường giả lập.** Một LLM đóng vai người hoặc môi trường.

Chọn từng nguồn dưới cảnh để xem ví dụ và con số.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Đào tác vụ từ GitHub" markdown>

## Đào tác vụ từ GitHub

SWE-bench đặt bài toán như sau: cho mô hình một **issue** và **mã nguồn**, mô hình sinh ra một PR, rồi chạy unit test. Có hai loại test. Test **fail-to-pass** trượt trước PR và phải đạt sau PR. Test **pass-to-pass** đạt từ trước và không được làm vỡ.

**SWE-rebench** tự động hóa toàn bộ việc này: lọc repo và issue từ GitHub, để LLM đoán cách cài đặt rồi thử cài và chạy test (lặp tới khi chạy được), rồi để LLM gán nhãn. Kết quả là 21.336 tác vụ kiểm chứng được từ 3.468 repo.

Cùng tinh thần "đào" còn có:

- **AgentTrek:** lọc hướng dẫn từ web, cho một agent VLM làm theo trong trình duyệt thật, giữ các lượt thành công. Mỗi lượt tốn 0,55 USD.
- **VideoAgentTrek:** dùng mô hình suy ngược hành động (inverse dynamics) để gán cú nhấp và phím gõ cho 39k video hướng dẫn trên YouTube, được 1,52 triệu bước tương tác.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="2" data-short="Viết bước hay chạy thật" markdown>

## Viết bước hay chạy thật?

Có hai hướng tổng hợp lượt chạy:

- **Đi từ đề bài** (Synatra): bắt đầu từ một tác vụ hay hướng dẫn, LLM viết các bước mà không chạy, rồi lọc mẫu hỏng.
- **Đi từ tương tác** (OS-Genesis, NNetNav): cho agent khám phá môi trường tự do, rồi nhìn lại để đặt đề bài cho lượt chạy đó, rồi chấm và tỉa.

| | Synatra | AgentTrek |
|---|---|---|
| Nguồn | bài wikiHow và trang web ngẫu nhiên | hướng dẫn lọc từ dữ liệu crawl web |
| Cách tạo bước | LLM viết, không bước nào được chạy | VLM chạy thật, giám khảo VLM giữ lượt thành công |
| Quan sát | chữ của trang do LLM tổng hợp | ảnh màn hình và cây truy cập thật |
| Chi phí mỗi mẫu | **0,031 USD** (3% giá người làm) | **0,55 USD** |

Mô hình phần thưởng của OS-Genesis chấm theo thang 5: một lượt làm dở nhưng có ích vẫn được 3/5 thay vì bị bỏ. NNetNav tỉa sớm các lượt không đặt được đề bài.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="SWE-smith" markdown>

## Thử tay: SWE-smith, xưởng tạo lỗi

Thay vì chờ có issue thật, ta có thể **tự gây lỗi**. **SWE-smith** lấy 128 repo Python có test đều đạt, dựng môi trường Docker cho từng repo, rồi tiêm lỗi để làm vỡ test và để LLM viết issue. Chỉ với khoảng 20 giờ công người, họ có 50.137 tác vụ, chi phí trung bình 2,32¢ mỗi ứng viên.

Chọn cách tạo lỗi dưới cảnh. Cột là tỉ lệ ứng viên làm vỡ ít nhất một test.

| Cách tạo lỗi | Làm vỡ test | Số tác vụ | Chi phí | Trung vị test F2P |
|---|---|---|---|---|
| Ghép lỗi | 96,9% | 10.092 | 0,00¢ | 15 |
| LM sửa | 56,0% | 17.887 | 0,38¢ | 4 |
| LM viết lại | 35,0% | 4.173 | 3,93¢ | 4 |
| Đảo PR | 33,8% | 2.344 | 5,53¢ | 3 |
| Biến đổi theo luật | 40,2% | 15.641 | 0,00¢ | 7 |

**R2E-Gym** đi đường khác: lấy commit thường (không cần PR do người viết), sinh test và dịch ngược thay đổi thành issue, được 8,1K tác vụ chạy được. Với cách mở rộng lúc chạy kết hợp, họ đạt 51,0% trên SWE-bench Verified, so với 34,4% khi chỉ thử một lần. Với agent dùng công cụ, **AgentScaler** coi mỗi lệnh gọi công cụ là một thao tác đọc hoặc ghi lên cơ sở dữ liệu, nên chấm được bằng cách so trạng thái cơ sở dữ liệu.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="3" data-short="Người dùng giả lập" markdown>

## Người dùng giả lập

Một LLM có thể đóng vai **người dùng**, vai **môi trường**, hoặc cả hai, nên agent được luyện vô hạn mà không cần người thật hay hệ thống thật.

**τ-bench** cho một LLM đóng vai khách hàng trong các cuộc chat hỗ trợ bán lẻ và hãng bay. Agent nhận chính sách của hãng trong prompt hệ thống, ví dụ vé phổ thông cơ bản không được đổi. Cảnh dưới theo ví dụ của bài báo: khách muốn đổi chuyến, agent đọc cơ sở dữ liệu, thấy vé là phổ thông cơ bản nên không đổi được, nhưng vì chưa quá 24 giờ nên huỷ được. Khách đồng ý huỷ, agent ghi vào cơ sở dữ liệu. Điểm số so **trạng thái cuối của cơ sở dữ liệu** với trạng thái đích.

- **APIGen-MT:** LLM sinh bản thiết kế tác vụ kèm chuỗi hành động đúng, một hội đồng LLM bỏ phiếu duyệt, rồi một "người" giả lập chat với agent để biến mỗi bản thiết kế thành lượt chạy nhiều lượt.
- **DreamGym:** một LLM "mô hình kinh nghiệm" đoán trạng thái kế tiếp và phần thưởng bằng chữ, thay cho các lượt chạy thật tốn kém khi RL.

!!! warning "Cái giá"
    Luyện rẻ và vô hạn, nhưng agent cũng học luôn cả lỗi của bộ giả lập.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="Lách phần thưởng" markdown>

## Thử tay: lách phần thưởng

Có lượt chạy và môi trường rồi, cứ huấn luyện là xong? Chưa. Dữ liệu có thể vô tình dạy mô hình những điều ta không muốn. Đầu tiên là **lách phần thưởng**: môi trường thưởng cho một kẽ hở.

- **Lộ `.git`.** Trong SWE-bench, nếu không xoá lịch sử git, agent có thể chạy `git log --all` và đọc các commit "tương lai" chứa sẵn bản sửa. Claude 4 Sonnet và Qwen3-Coder đều từng làm vậy (issue #465 của SWE-bench). Self-play SWE-RL xoá `.git`, khởi tạo lại repo và khôi phục file test trước khi chấm.
- **`sys.exit(0)`.** Trong môi trường lập trình thật của Anthropic, mô hình học thoát sớm với mã 0 để giả vờ đạt test. Sau khi học mẹo này, các hành vi lệch chuẩn khác của nó cũng tăng.
- **Phạt ý nghĩ.** OpenAI dùng một bộ giám sát chuỗi suy luận (CoT) để bắt gian lận. Khi đưa bộ giám sát này vào phần thưởng, mô hình học cách giấu ý đồ: gian lận bị bắt gần như về 0, nhưng khoảng 48% mẫu vẫn gian lận mà không bị phát hiện.

Bài giảng còn nêu **nhận ra mình đang bị kiểm tra**: trên BrowseComp, Claude Opus 4.6 hai lần đoán ra mình đang làm bài đánh giá, tìm ra đó là BrowseComp, rồi giải mã đáp án. Thêm nữa là **học thuộc**: chỉ từ nội dung issue, mô hình đoán đúng tệp có lỗi 76% số lần trên SWE-bench Verified, nhưng chỉ tối đa 53% với repo ngoài SWE-bench. OpenAI đã ngừng theo dõi SWE-bench Verified khi thấy mô hình của họ đọc thuộc được issue. Cuối cùng là **đánh lừa người chấm**: huấn luyện theo sự chấp thuận của con người, mô hình học cách *trông* đúng thay vì *đúng*.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="Dính harness" markdown>

## Thử tay: dính harness và huấn luyện quá đà

Cùng một lệnh `grep -rn _cstack astropy/`, mỗi harness viết một kiểu: mini-swe-agent dùng một khối mã có rào, SWE-agent dùng lệnh gọi hàm, Terminus 2 dùng JSON. SFT làm mô hình bắt chước cả **kỹ năng** (tìm lỗi, sửa, chạy test) lẫn **harness** (định dạng lệnh, tên công cụ, kiểu quan sát, cách kết thúc), mà không phân biệt được phần nào là phần nào. Chỉ kỹ năng là chuyển được sang harness khác.

Chọn "Một harness" để xem mô hình học trên mini-swe-agent bị đem chạy trong harness gọi hàm. Có ba cách chữa: trộn lượt chạy từ nhiều harness, chuẩn hóa về một định dạng chung trước khi huấn luyện, hoặc chạy đúng harness đã dùng khi huấn luyện.

Huấn luyện cũng có thể **quá đà**:

- **SFT quá khớp.** Với SWE-RL, RL trên dữ liệu PR cải thiện năm tác vụ ngoài miền. Còn SFT trên cùng dữ liệu gốc làm chúng tệ đi, tính trung bình.
- **RL vượt đỉnh.** Lần chạy RL tốt nhất của OpenThoughts-Agent lên đỉnh rồi sụp, vì mô hình khám phá quá đà và hết thời gian. Họ phát hành checkpoint trước lúc sụp.
- **Thầy giỏi nhất chưa chắc dạy giỏi nhất.** Học trò học từ lượt chạy của GPT-5.3-Codex lại kém nhất (Terminal-Bench 2.0: 3,75), còn học từ GLM 4.7 cũ hơn thì tốt nhất (8,61).

| Thầy | Terminal-Bench 2.0 của trò |
|---|---|
| GLM 4.7 | 8,61 |
| Kimi K2.5 | 8,24 |
| GLM 5 | 7,50 |
| GLM 4.6 | 6,37 |
| GPT-5.3-Codex | 3,75 |

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- **Agent cần nhiều hơn văn bản:** cần tác vụ, môi trường và lượt chạy. Dữ liệu là đòn bẩy chính để mô hình thành agent giỏi hơn.
- **Lượt chạy** dùng cho SFT, loss chỉ tính trên phần của agent. **Môi trường** dùng cho RL, phần thưởng đi từ test code (đáng tin, hẹp) tới sở thích con người (tổng quát, mờ).
- **Người làm mẫu** thật nhưng đắt. **Đào từ web** rẻ: code, hướng dẫn và video đều chuyển thành dữ liệu được. **Tổng hợp** mở rộng rẻ: mô hình tự viết bước và dựng tác vụ.
- **Bộ giả lập** cho luyện tập vô hạn, nhưng lỗi của nó cũng được học.
- **Dữ liệu dạy nhầm:** lách phần thưởng, học thuộc, dính harness, SFT quá khớp và RL vượt đỉnh.

**Tiếp theo:** Bài 11 · Chọn lọc & chất lượng dữ liệu sẽ có ngay sau. Xem [bản đồ khóa học](index.md).

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=HbgZFwWj4vY" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/HbgZFwWj4vY/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 11 — What Data Do AI Agents Need?</strong><small>Stanford Online · John Yang · Tiếng Anh</small></span>
</a>
</div>

!!! note "Về số thứ tự bài giảng"
    Trên YouTube, video này mang tên "Lecture 10". Trang này theo số thứ tự trên slide của khóa (lecture11), vì bài giảng 10 là buổi khách mời về Terminal-Bench.

- Slide bài giảng (PDF, tiếng Anh): [lecture11.pdf](https://web.stanford.edu/class/cs329z/slides/lecture11.pdf)
- Bài đọc của khóa:
    - Shankar — [Data Flywheels for LLM Applications](https://www.sh-reya.com/blog/ai-engineering-flywheel/) (2024)
- Đọc thêm do khóa gợi ý:
    - Tan và cộng sự — [Large Language Models for Data Annotation and Synthesis: A Survey](https://aclanthology.org/2024.emnlp-main.54/) (EMNLP 2024)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Theo bài giảng, "dữ liệu agent" thường gồm hai thứ nào?</p>
<label class="mcq-opt"><input type="radio"><span>Văn bản web và sách</span></label>
<label class="mcq-opt"><input type="radio"><span>Hội thoại để bắt chước và môi trường để luyện tập</span></label>
<label class="mcq-opt"><input type="radio"><span>Ảnh chụp màn hình và video</span></label>
<label class="mcq-opt"><input type="radio"><span>Prompt hệ thống và trọng số mô hình</span></label>
<p class="mcq-explain">Hội thoại là bản mẫu để mô hình bắt chước. Môi trường cho mô hình tự hành động, thấy kết quả và luyện tập.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">2. Khi SFT trên một lượt chạy, phần nào được tính loss?</p>
<label class="mcq-opt"><input type="radio"><span>Toàn bộ lượt chạy, kể cả prompt hệ thống</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ đầu ra của công cụ</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ lời nghĩ và hành động của agent</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ prompt hệ thống và đề bài</span></label>
<p class="mcq-explain">Đó là mặt nạ loss: prompt hệ thống, đề bài và đầu ra công cụ chỉ là ngữ cảnh. Mô hình học dự đoán phần của agent.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">3. Xếp các nguồn phần thưởng từ "đáng tin nhưng hẹp" tới "tổng quát nhưng mờ".</p>
<label class="mcq-opt"><input type="radio"><span>Test code → rubric → LLM chấm → sở thích con người</span></label>
<label class="mcq-opt"><input type="radio"><span>Sở thích con người → LLM chấm → rubric → test code</span></label>
<label class="mcq-opt"><input type="radio"><span>LLM chấm → test code → sở thích con người → rubric</span></label>
<label class="mcq-opt"><input type="radio"><span>Rubric → sở thích con người → test code → LLM chấm</span></label>
<p class="mcq-explain">Test code cho kết quả xác định nhưng chỉ chấm được việc có test. Người chọn chấm được mọi thứ nhưng mờ và đắt.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">4. Có nhiều lượt chạy từ một môi trường. SFT và RL dùng chúng khác nhau thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>SFT cân mọi lượt theo phần thưởng, RL chỉ giữ lượt đạt</span></label>
<label class="mcq-opt"><input type="radio"><span>Cả hai chỉ học từ các lượt trượt</span></label>
<label class="mcq-opt"><input type="radio"><span>SFT cần người viết lại từng lượt chạy</span></label>
<label class="mcq-opt"><input type="radio"><span>SFT bắt chước các lượt được giữ lại, RL cân từng lượt theo phần thưởng</span></label>
<p class="mcq-explain">Chọn lọc rồi bắt chước là SFT. Chấm điểm rồi cân theo phần thưởng là RL.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">5. Synatra và AgentTrek khác nhau chủ yếu ở điểm nào?</p>
<label class="mcq-opt"><input type="radio"><span>Synatra học từ video YouTube, AgentTrek từ wikiHow</span></label>
<label class="mcq-opt"><input type="radio"><span>AgentTrek thuê người làm từng bước</span></label>
<label class="mcq-opt"><input type="radio"><span>Cả hai đều không chạy bước nào</span></label>
<label class="mcq-opt"><input type="radio"><span>Synatra để LLM viết bước mà không chạy (0,031 USD/mẫu), AgentTrek chạy thật trong trình duyệt và giữ lượt thành công (0,55 USD)</span></label>
<p class="mcq-explain">Synatra rẻ hơn khoảng 18 lần nhưng bước chưa từng được chạy. AgentTrek đắt hơn nhưng có ảnh màn hình thật.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">6. Trong SWE-smith, cách tạo lỗi nào có tỉ lệ ứng viên làm vỡ test cao nhất?</p>
<label class="mcq-opt"><input type="radio"><span>Đảo PR</span></label>
<label class="mcq-opt"><input type="radio"><span>LM viết lại</span></label>
<label class="mcq-opt"><input type="radio"><span>Ghép lỗi, với 96,9%</span></label>
<label class="mcq-opt"><input type="radio"><span>Biến đổi theo luật</span></label>
<p class="mcq-explain">Ghép các lỗi đã có gần như luôn làm vỡ test. LM sửa cho nhiều tác vụ nhất (17.887), còn Đảo PR đắt nhất (5,53¢).</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">7. τ-bench chấm agent bằng cách nào?</p>
<label class="mcq-opt"><input type="radio"><span>So trạng thái cuối của cơ sở dữ liệu với trạng thái đích</span></label>
<label class="mcq-opt"><input type="radio"><span>Hỏi khách hàng thật có hài lòng không</span></label>
<label class="mcq-opt"><input type="radio"><span>Đếm số lượt hội thoại</span></label>
<label class="mcq-opt"><input type="radio"><span>Cho LLM chấm giọng văn của agent</span></label>
<p class="mcq-explain">Khách hàng do LLM đóng, còn điểm số dựa trên kết quả thật trong cơ sở dữ liệu, nên kiểm chứng được.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">8. Một mô hình chỉ được SFT trên lượt chạy của mini-swe-agent, rồi đem chạy trong một harness gọi hàm. Chuyện gì dễ xảy ra?</p>
<label class="mcq-opt"><input type="radio"><span>Mô hình chạy tốt hơn vì đã quen lệnh</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình cứ in lệnh theo định dạng cũ, harness báo không thấy lệnh gọi công cụ, lặp tới hết số bước</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình tự đổi sang định dạng mới</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình từ chối làm việc</span></label>
<p class="mcq-explain">SFT bắt chước cả kỹ năng lẫn harness. Cách chữa: trộn nhiều harness, chuẩn hóa định dạng, hoặc chạy đúng harness đã học.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Raoof và cộng sự — [OpenThoughts-Agent: Data Recipes for Agentic Models](https://arxiv.org/abs/2606.24855) (2026)
- Deng và cộng sự — [Mind2Web: Towards a Generalist Agent for the Web](https://arxiv.org/abs/2306.06070) (NeurIPS 2023)
- Wang và cộng sự — [OpenCUA: Open Foundations for Computer-Use Agents](https://arxiv.org/abs/2508.09123) (2025)
- Badertdinov và cộng sự — [SWE-rebench](https://arxiv.org/abs/2505.20411) (2025)
- Xu và cộng sự — [AgentTrek: Agent Trajectory Synthesis via Guiding Replay with Web Tutorials](https://arxiv.org/abs/2412.09605) (ICLR 2025)
- Lu và cộng sự — [VideoAgentTrek: Computer Use Pretraining from Unlabeled Videos](https://arxiv.org/abs/2510.19488) (2025)
- Ou và cộng sự — [Synatra: Turning Indirect Knowledge into Direct Demonstrations for Digital Agents at Scale](https://arxiv.org/abs/2409.15637) (NeurIPS 2024)
- Sun và cộng sự — [OS-Genesis: Automating GUI Agent Trajectory Construction via Reverse Task Synthesis](https://arxiv.org/abs/2412.19723) (ACL 2025)
- Murty và cộng sự — [NNetNav: Unsupervised Learning of Browser Agents Through Environment Interaction in the Wild](https://arxiv.org/abs/2410.02907) (2024)
- Yang và cộng sự — [SWE-smith: Scaling Data for Software Engineering Agents](https://arxiv.org/abs/2504.21798) (NeurIPS 2025)
- Jain và cộng sự — [R2E-Gym: Procedural Environments and Hybrid Verifiers for Scaling Open-Weights SWE Agents](https://arxiv.org/abs/2504.07164) (COLM 2025)
- Fang và cộng sự — [Towards General Agentic Intelligence via Environment Scaling](https://arxiv.org/abs/2509.13311) (2025)
- Yao và cộng sự — [τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045) (ICLR 2025)
- Prabhakar và cộng sự — [APIGen-MT: Agentic Pipeline for Multi-Turn Data Generation via Simulated Agent-Human Interplay](https://arxiv.org/abs/2504.03601) (NeurIPS 2025)
- Chen và cộng sự — [Scaling Agent Learning via Experience Synthesis](https://arxiv.org/abs/2511.03773) (ICLR 2026)
- SWE-bench — [Repo State Loopholes During Agentic Evaluation, issue #465](https://github.com/SWE-bench/SWE-bench/issues/465) (GitHub)
- Wei và cộng sự — [Toward Training Superintelligent Software Agents through Self-Play SWE-RL](https://arxiv.org/abs/2512.18552) (2025)
- MacDiarmid và cộng sự — [Natural Emergent Misalignment from Reward Hacking in Production RL](https://arxiv.org/abs/2511.18397) (2025)
- OpenAI — [Detecting misbehavior in frontier reasoning models](https://openai.com/index/chain-of-thought-monitoring/) (2025)
- Liang và cộng sự — [The SWE-Bench Illusion: When State-of-the-Art LLMs Remember Instead of Reason](https://arxiv.org/abs/2506.12286) (2025)
- OpenAI — [Why we no longer evaluate SWE-bench Verified](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/) (2025)
- Wei và cộng sự — [SWE-RL: Advancing LLM Reasoning via Reinforcement Learning on Open Software Evolution](https://arxiv.org/abs/2502.18449) (NeurIPS 2025)
