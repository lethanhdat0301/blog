---
title: "Bài 12 · Nền tảng đánh giá & thiết kế benchmark"
description: "CS329Z bài 12 — làm sao biết agent thật sự tiến bộ: benchmark là gì, benchmark cho LM khác benchmark cho agent ra sao, ba phần của một bài toán agent (đề bài, môi trường, cách chấm) cùng giao thức đánh giá, bảy tính chất của một benchmark tốt và khi nào một điểm số đáng tin. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 12 · Nền tảng đánh giá & thiết kế benchmark

<p class="sim-lead">Tóm tắt bài giảng 13 của Stanford CS329Z. Các bài trước dạy cách xây agent và cách luyện agent. Bài này hỏi: làm sao biết các cải tiến đó thật sự có tác dụng? Ta xem benchmark là gì, benchmark cho agent khác gì, thế nào là một benchmark tốt và khi nào một điểm số đáng tin.</p>

<div class="sim-lesson" data-sim="cs329z/thiet-ke-benchmark" markdown>

<div class="sim-goals" markdown>

- Hiểu benchmark là gì, vì sao nó quan trọng, và mặt tối của nó
- Phân biệt benchmark cho LM với benchmark cho agent
- Nắm ba phần của một bài toán agent (đề bài, môi trường, cách chấm) và giao thức đánh giá
- Biết bảy tính chất của một benchmark tốt và vòng đời của benchmark
- Biết khi nào một điểm số đáng tin

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Benchmark là gì" markdown>

## Benchmark là gì?

Ta đã học cách xây agent (framework, bộ nhớ, đa agent) và cách luyện agent (tối ưu, dữ liệu). Bài giảng hỏi tiếp: **làm sao biết các cải tiến đó thật sự có tác dụng?** Công cụ chính là **benchmark**: một bộ prompt (câu hỏi, chỉ dẫn, yêu cầu) cộng một thước đo.

Với các bài toán ngôn ngữ cổ điển, đánh giá viết gọn là `response = LM(prompt)`. SQuAD hỏi "Cầu Golden Gate thông xe năm nào?" và chấm câu trả lời (1937) bằng khớp chính xác và F1 theo token. MultiNLI là bài phân loại 3 lớp, chấm theo độ chính xác. T5 đưa mọi bài toán về dạng chữ vào, chữ ra, rồi các bộ gom nhiều bài toán ra đời: GLUE, SuperGLUE, SQuAD, MMLU, BIG-bench, HELM.

Khi LM mạnh lên, các bài đánh giá cũng khó lên:

| Loại | Hỏi gì | Ví dụ trong bài |
|---|---|---|
| Đề thi | bài thi con người thường làm | MMLU, GPQA, Humanity's Last Exam |
| Chat | câu hỏi mở, hội thoại nhiều lượt | AlpacaEval, Chatbot Arena |
| An toàn | từ chối yêu cầu độc hại, giữ ràng buộc của người dùng | HarmBench, AIR-Bench |
| Agent | làm xong tác vụ bằng cách tương tác nhiều lượt với môi trường | trọng tâm của bài này |

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="0" data-short="GPQA Diamond" markdown>

## Đề thi khó dần: bộ lọc GPQA Diamond

Benchmark kiểu đề thi cứ bị vượt qua rồi được thay bằng bản khó hơn:

- **MMLU** (2020): trắc nghiệm kiến thức ở 57 lĩnh vực.
- **MMLU-Pro** (2024): tăng từ 4 lên 10 lựa chọn và bỏ câu nhiễu. Điểm giảm, và điểm ít dao động hơn: với Llama-3-8B, độ lệch chuẩn giảm từ 0,008 xuống 0,004.
- **GPQA** (2023): đề còn khó hơn, do nghiên cứu sinh tiến sĩ viết.
- **Humanity's Last Exam** (2025): khó hơn nữa, có cả trắc nghiệm lẫn trả lời ngắn.

GPQA kiểm từng câu qua nhiều vòng. Người viết đưa câu hỏi, đáp án và lời giải. Chuyên gia thứ nhất trả lời mà không xem đáp án, rồi góp ý. Người viết sửa câu hỏi, chuyên gia thứ hai trả lời lại. Cuối cùng, ba người ngoài ngành (chuyên gia ở lĩnh vực khác) thử giải. Họ được dùng Google và làm ít nhất 15 phút, trung bình khoảng 37 phút.

Cảnh trên chạy đúng ví dụ trên slide. Chuyên gia 1 chọn sai nhưng đồng ý với đáp án sau khi đọc lời giải; chuyên gia 2 trả lời đúng; chỉ 1 trong 3 người ngoài ngành trả lời đúng. Vì vậy câu này vào bộ **Diamond**.

!!! tip "Insight"
    Một câu hỏi tốt cho benchmark kiểu này phải để người giỏi đúng ngành giải được, còn người giỏi ngành khác, có cả Google, vẫn bí.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="0" data-short="Chat và an toàn" markdown>

## Benchmark chat và an toàn

Câu hỏi mở không có một đáp án đúng duy nhất, nên **benchmark chat** chấm bằng **tỉ lệ thắng** hoặc **Elo**. **AlpacaEval** để GPT-4 Preview (11/06) vừa làm mô hình gốc vừa làm giám khảo. Vì vậy mô hình gốc được đúng 50,0% khi đấu với chính nó. Giám khảo GPT-4 lại thích câu trả lời dài, nên bảng còn có **tỉ lệ thắng đã kiểm soát độ dài** (LC):

| Mô hình | Tỉ lệ thắng | LC |
|---|---|---|
| GPT-4 Omni (05/13) | 51,3% | 57,5% |
| Yi-Large Preview | 57,5% | 51,9% |
| GPT-4 Preview (11/06), mô hình gốc | 50,0% | 50,0% |

Yi-Large Preview có tỉ lệ thắng thô cao nhất bảng nhưng tụt xuống hạng 3 khi kiểm soát độ dài. **Chatbot Arena** đưa cách làm này ra thực tế: người dùng thật gửi prompt, xem hai câu trả lời ẩn danh rồi bỏ phiếu. Tương quan Spearman với Chatbot Arena của LC AlpacaEval 2.0 là 0,98. Riêng độ dài câu trả lời đã đạt 0,35.

**Benchmark an toàn** đo việc mô hình từ chối. HarmBench hỏi các đòn red-teaming khiến mô hình trả lời độc hại thường xuyên tới đâu. **AIR-Bench** có 5.694 prompt mà mô hình nên từ chối, chia theo một cây phân loại rủi ro 4 tầng: 4 → 16 → 45 → 314 loại. Họ cho LLM sinh rồi duyệt tay được 1.873 chỉ dẫn gốc, biến đổi chúng về phương ngữ và cú pháp, rồi sửa tay lần nữa. Mỗi câu trả lời được chấm là từ chối, trung tính hoặc độc hại.

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="0" data-short="Goodhart" markdown>

## Vì sao benchmark quan trọng, và mặt tối của nó

Benchmark không riêng gì NLP: ImageNet trong thị giác máy tính, Netflix Prize trong gợi ý, CASP14 với AlphaFold 2 trong khoa học, DARPA Grand Challenge 2004 cho xe tự lái (300 dặm từ Los Angeles tới Las Vegas, giải 1 triệu USD). Bài giảng nêu ba lý do benchmark quan trọng:

1. **Đo lường:** người làm phát triển mô hình, prompt và scaffold dựa trên thí nghiệm.
2. **Định hướng:** cả ngành cùng nhắm vào những bài toán chung.
3. **Giao tiếp:** "+5 điểm trên X" có cùng nghĩa với mọi người, nên kết quả so được giữa các bài báo.

Mặt tối là **định luật Goodhart**: *khi một thước đo trở thành mục tiêu, nó không còn là thước đo tốt.* Slide minh họa bằng biểu đồ tối ưu theo mô hình thưởng. Càng tối ưu xa chính sách ban đầu, điểm do mô hình thưởng "proxy" càng tăng, nhưng với mô hình thưởng nhỏ, điểm "gold" tăng rồi giảm. Slide cũng nói gọn: chấm bài luận theo độ dài thì sẽ nhận được bài dài, chưa chắc bài hay.

Hai cột trong cảnh là **ví dụ minh họa** cho hình dạng đó, không phải số liệu.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="LM hay agent" markdown>

## Thử tay: benchmark cho LM và cho agent

Một **benchmark cho agent** yêu cầu hệ thống làm xong một tác vụ bằng cách hành động trong một môi trường qua nhiều bước, rồi chấm những gì nó đã làm được. Nó khác benchmark cho LM (đề thi, chat, an toàn) ở ba chỗ:

| | Benchmark cho LM | Benchmark cho agent |
|---|---|---|
| Đầu vào | một prompt | một tác vụ + một môi trường để làm việc |
| Tương tác | một câu trả lời | nhiều lượt hành động ⇄ quan sát |
| Đầu ra | chữ hoặc một lựa chọn | một lượt chạy + môi trường đã thay đổi |

Môi trường có thể là repo, trang web, terminal, cơ sở dữ liệu hay người dùng mô phỏng. Agent là LM cộng scaffold (công cụ, prompt, bộ nhớ). Bộ chấm đọc trạng thái cuối và lượt chạy: chạy test, hoặc kiểm trạng thái (repo đã sửa, món đã mua, cơ sở dữ liệu đã cập nhật).

Chọn loại benchmark dưới cảnh để xem đường đi của dữ liệu.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Đề bài" markdown>

## Thử tay: đề bài, từ rõ ràng tới mở

Bài giảng tách một benchmark cho agent thành hai phần:

1. **Cách phát biểu tác vụ:** đề bài, môi trường, cách chấm.
2. **Giao thức đánh giá:** các tham số riêng cho việc chạy agent trên tác vụ đó.

**Đề bài** trả lời: agent được yêu cầu làm gì, và phải giao lại cái gì? Đề bài trải từ *chỉ dẫn đầy đủ* tới *mục tiêu mở*. Chọn một benchmark dưới cảnh để xem đề của nó. Slide minh họa một đề kiểu báo lỗi:

```text
Chạy: ffmpeg -i input.mp4 -vf scale=1280:720 output.mp4
Mong đợi video 1280x720, nhưng nhận được 1920x1080.
Có lẽ lỗi nằm trong parse_args.py.
```

Agent đọc đề, làm việc trong môi trường (terminal, trình duyệt, trình mô phỏng, thế giới thật), nộp bài, rồi bài được chấm bằng test, rubric hoặc so sánh ưu tiên để ra đạt hay trượt.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Môi trường" markdown>

## Môi trường: từ mô phỏng tới thật

**Môi trường** là nơi agent làm việc và những gì nó có sẵn lúc đầu. Bài giảng xếp các môi trường từ trừu tượng, mô phỏng tới thật:

| Benchmark | Môi trường | Có sẵn lúc đầu |
|---|---|---|
| TextWorld | trò chơi chữ | mô tả căn phòng + túi đồ |
| WebShop | cửa hàng mô phỏng | trang tìm kiếm + danh mục sản phẩm |
| WebArena | bản tự host của site thật | trình duyệt + trang chủ các site |
| SWE-bench, Terminal-Bench | container Docker | repo thật hoặc shell + công cụ |
| OSWorld | máy ảo chạy cả hệ điều hành | màn hình desktop + ứng dụng thật |

Vài số liệu từ các ví dụ trên slide:

- **WebShop:** agent học bắt chước rồi học tăng cường (IL+RL) được 62,4 điểm, chuyên gia người được 82,1. Dùng nguyên chỉ dẫn làm từ khóa tìm kiếm thì 56,1% trường hợp món cần mua không nằm trong 50 kết quả đầu.
- **WebArena:** các bản tự host của site mua sắm, diễn đàn, GitLab và bản đồ.
- **Terminal-Bench:** 89 tác vụ khó lấy từ công việc thật. Mỗi tác vụ gồm chỉ dẫn, Dockerfile, bộ test và một lời giải mẫu.
- **OSWorld:** agent làm việc từ ảnh chụp màn hình; script chấm đọc trạng thái cuối của hệ thống.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Cách chấm" markdown>

## Thử tay: chấm điểm thế nào?

Slide xếp các cách chấm vào một lưới 2×2:

| | So với chuẩn cố định | So với agent hoặc người khác |
|---|---|---|
| **Đạt / trượt** | khớp đáp án (BrowseComp); unit test (SWE-bench, Terminal-Bench); kiểm trạng thái (WebArena, OSWorld, τ-bench) | thắng / thua với đối thủ (CodeClash, gộp thành Elo) |
| **Điểm liên tục** | điểm từng phần (WebShop); điểm hoặc giá trị kết quả (điểm game TextWorld, tài sản ròng Vending-Bench) | chuẩn hóa theo một mốc (AIRS-bench, so với SOTA của người) |

Chọn một benchmark dưới cảnh để xem nó nằm ở ô nào. Vài kết quả trên slide:

- **CodeClash:** mỗi giải đấu có 15 vòng, mỗi vòng agent sửa codebase của mình rồi thi đấu. Claude Sonnet 4.5 có Elo tổng cao nhất (1.389), Qwen3 Coder thấp nhất (952).
- **Vending-Bench:** Claude 3.5 Sonnet có tài sản ròng trung bình cao nhất (2.217,93 USD), nhưng lần tệ nhất chỉ còn 476,00 USD. Người chơi được 844,05 USD ở cả trung bình lẫn lần tệ nhất.
- **AIRS-bench:** với cả sáu mô hình thử, scaffold Greedy đều hơn One-Shot. Tốt nhất là Greedy với gpt-oss-20b và gpt-oss-120b, cùng 0,40 điểm chuẩn hóa.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Giao thức" markdown>

## Thử tay: giao thức đánh giá

**Giao thức đánh giá** là các tham số riêng cho agent, không gắn với tác vụ:

- Mỗi tác vụ chạy mấy lần?
- Một lượt chạy kết thúc khi nào: hết số lượt, hết thời gian, hết ngân sách tính toán, hay agent tự dừng?
- Cấu hình LM (mức suy luận, nhiệt độ).
- Harness cố định hay tự mang? Được dùng công cụ nào? Có internet không?
- Gộp các lần chạy thế nào, báo cáo thêm chi phí, số lượt, số token không?

Biểu đồ minh họa trên slide: cùng một mô hình, chỉ đổi scaffold và số lần thử, điểm đi từ 48% lên 61% rồi 72%. Chọn cách chạy dưới cảnh. Muốn so với bảng xếp hạng thì phải khớp giao thức của benchmark; nếu lệch, phải nói rõ lệch thế nào và vì sao. Để người khác ra đúng con số của bạn, hãy ghim mọi phiên bản:

```yaml
# ghim mọi thứ (ví dụ trên slide)
model: my-model-2026-05-01
reasoning_effort: high
temperature: 0.0
harness: mini-swe-agent==1.4.2
dataset: swe-bench-verified@a1b2c3d
image: sha256:9f86d0...
seeds: [0, 1, 2, 3, 4]
```

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Bảy tính chất" markdown>

## Thử tay: bảy tính chất của một benchmark tốt

| Tính chất | Câu hỏi kiểm |
|---|---|
| Thử thách | Mô hình còn chỗ để tiến bộ không? |
| Tự nhiên | Tác vụ có giống việc thật không? |
| Phân biệt | Có tách được các hệ thống bạn quan tâm không? |
| Dễ chạy | Một bạn cùng lớp chạy được trong một buổi chiều không? |
| Dễ chấm | Có chấm tự động và đúng được không? |
| Dễ hiểu | Khi agent trượt, có biết vì sao không? |
| Bền | Có chống được đường tắt và rò rỉ dữ liệu không? |

Các tính chất này kéo nhau, và chúng **đổi theo mô hình**: benchmark là phần mềm "sống". Chọn mốc thời gian dưới cảnh để xem SWE-bench thay đổi. Chiều cao cột là mức đọc từ biểu đồ radar trên slide, vốn không có thang số.

Mỗi benchmark đi qua một **vòng đời**: đề xuất → điều chỉnh → bão hòa → thay thế. Ví dụ: MMLU → MMLU-Pro → GPQA → HLE; WebShop → WebArena → OSWorld → BrowseComp; Terminal-Bench 1.0 → 2.1 → 4.0. Muốn bền lâu, giữ một phần đề không công bố (như phần riêng của HLE), thêm đề mới sau mốc dữ liệu huấn luyện (SWE-bench-Live, LiveCodeBench), và vá các đường tắt trong bộ chấm (SWE-bench Verified).

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="4" data-short="Điểm đáng tin" markdown>

## Khi nào một điểm số đáng tin?

Benchmark tốt lo phần đề bài. Điểm số đáng tin hay không còn tùy cách bạn chạy nó:

- **Công bằng:** dùng đúng harness, ngân sách và thiết lập của benchmark; nếu lệch, nói rõ lệch thế nào.
- **Tái lập:** ghim và ghi lại phiên bản mô hình, harness, bộ dữ liệu và image.
- **Minh bạch:** báo số lần chạy, sai số, chi phí và các tác vụ bị loại.
- **Trung thực:** không tinh chỉnh trên tập test, không chọn lần chạy đẹp nhất, và phát hành đúng hệ thống đã báo điểm.

Bảng trên slide (DeepSWE, tháng 7/2026, pass@1 trên 4 lần chạy mỗi tác vụ, harness mini-SWE-agent):

| Mô hình | pass@1 | ± | Chi phí / tác vụ | Token đầu ra | Số bước |
|---|---|---|---|---|---|
| claude-fable-5 [max] | 70% | ±4% | 21,63 USD | 119k | 88 |
| gpt-5.5 [xhigh] | 67% | ±6% | 7,23 USD | 46k | 82 |

Nhìn thoáng qua thì 70% > 67%, nhưng chênh 3 điểm nằm trong sai số, còn điểm cao hơn tốn gấp khoảng 3 lần mỗi tác vụ. Về trung thực, slide nhắc: một đội bị loại khỏi cuộc thi ImageNet 2015 vì nộp bài lên tập test quá nhiều lần; còn chạy 10 lần rồi báo lần tốt nhất là pass@1 thì chỉ là chọn lần may nhất.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="4" data-short="Tóm tắt" markdown>

## Tóm tắt

1. Muốn cải thiện hệ thống agent thì phải đo được hành vi và hiệu năng của nó; benchmark là phương tiện chính.
2. Một benchmark cho agent gồm **đề bài**, **môi trường** và **cách chấm**.
3. **Giao thức** quy định cách chạy agent trên benchmark, để các hệ thống so được với nhau.
4. Không có bài đánh giá nào dùng cho mọi thứ: muốn nói về năng lực của mô hình thì phải theo dõi **nhiều benchmark**.

Benchmark tốt thì thử thách, tự nhiên, phân biệt, dễ chạy, dễ chấm, dễ hiểu và bền. Điểm số đáng tin thì công bằng, tái lập, minh bạch và trung thực.

**Tiếp theo:** Bài 13 · LLM-as-Judge & hạ tầng đánh giá sẽ có trong đợt này: khi không có unit test, ai chấm bài cho agent? Xem [bản đồ khóa học](index.md).

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=_iVIugwpiUI" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/_iVIugwpiUI/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 13 — How to Evaluate AI Agents: Benchmark Design</strong><small>Stanford Online · John Yang · Tiếng Anh</small></span>
</a>
</div>

!!! note "Về số thứ tự bài giảng"
    Trên YouTube, video này mang tên "Lecture 12". Trang này theo số thứ tự trên slide của khóa (lecture13), vì bài giảng 10 là buổi khách mời về Terminal-Bench.

- Slide bài giảng (PDF, tiếng Anh): [lecture13.pdf](https://web.stanford.edu/class/cs329z/slides/lecture13.pdf)
- Bài đọc của khóa:
    - Zhu và cộng sự — [Establishing Best Practices for Building Rigorous Agentic Benchmarks](https://arxiv.org/abs/2507.02825) (2025)
- Đọc thêm do khóa gợi ý:
    - Press — [How to Build Good Language Modeling Benchmarks](https://ofir.io/How-to-Build-Good-Language-Modeling-Benchmarks/) (2024)
    - Polo và cộng sự — [tinyBenchmarks: Evaluating LLMs with Fewer Examples](https://arxiv.org/abs/2402.14992) (ICML 2024)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Theo bài giảng, một benchmark thường gồm những gì?</p>
<label class="mcq-opt"><input type="radio"><span>Một mô hình và một bộ dữ liệu huấn luyện</span></label>
<label class="mcq-opt"><input type="radio"><span>Một bộ prompt và một thước đo</span></label>
<label class="mcq-opt"><input type="radio"><span>Một bảng xếp hạng và một giải thưởng</span></label>
<label class="mcq-opt"><input type="radio"><span>Một giám khảo LLM và một rubric</span></label>
<p class="mcq-explain">Benchmark là một bộ prompt (câu hỏi, chỉ dẫn, yêu cầu) cộng một thước đo để báo cáo kết quả.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">2. Benchmark cho agent khác benchmark cho LM ở điểm nào?</p>
<label class="mcq-opt"><input type="radio"><span>Chỉ khác ở chỗ đề bài dài hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent được xem đáp án trước khi làm</span></label>
<label class="mcq-opt"><input type="radio"><span>Benchmark cho agent không cần bộ chấm</span></label>
<label class="mcq-opt"><input type="radio"><span>Đầu vào là tác vụ + môi trường, làm nhiều lượt, đầu ra là lượt chạy + môi trường đã đổi</span></label>
<p class="mcq-explain">Ba chỗ khác: đầu vào (tác vụ + môi trường), tương tác (nhiều lượt hành động ⇄ quan sát) và đầu ra (lượt chạy + môi trường đã thay đổi).</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">3. GPQA Diamond giữ một câu hỏi khi nào?</p>
<label class="mcq-opt"><input type="radio"><span>Cả 2 chuyên gia đồng ý với đáp án và tối đa 1 trong 3 người ngoài ngành trả lời đúng</span></label>
<label class="mcq-opt"><input type="radio"><span>Cả 3 người ngoài ngành đều trả lời đúng</span></label>
<label class="mcq-opt"><input type="radio"><span>Ít nhất 1 chuyên gia trả lời đúng ngay lần đầu</span></label>
<label class="mcq-opt"><input type="radio"><span>Câu hỏi không tra được trên Google</span></label>
<p class="mcq-explain">Câu hỏi phải được chuyên gia công nhận, nhưng người ngoài ngành có Google vẫn khó giải: tối đa 1 trong 3 người trả lời đúng.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">4. Định luật Goodhart nói gì?</p>
<label class="mcq-opt"><input type="radio"><span>Thước đo càng được dùng nhiều càng chính xác</span></label>
<label class="mcq-opt"><input type="radio"><span>Mọi mô hình rồi sẽ đạt điểm như nhau</span></label>
<label class="mcq-opt"><input type="radio"><span>Khi một thước đo trở thành mục tiêu, nó không còn là thước đo tốt</span></label>
<label class="mcq-opt"><input type="radio"><span>Benchmark nào cũng phải thay mỗi năm</span></label>
<p class="mcq-explain">Tối ưu thẳng vào điểm đo thì điểm tăng mà điều ta thật sự muốn có thể không tăng, như chấm bài luận theo độ dài.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">5. CodeClash chấm agent theo cách nào?</p>
<label class="mcq-opt"><input type="radio"><span>Chạy unit test có sẵn của repo</span></label>
<label class="mcq-opt"><input type="radio"><span>So câu trả lời với một đáp án cố định</span></label>
<label class="mcq-opt"><input type="radio"><span>Cho điểm từng phần theo thuộc tính</span></label>
<label class="mcq-opt"><input type="radio"><span>Thắng hay thua khi đấu với agent khác, gộp thành Elo</span></label>
<p class="mcq-explain">CodeClash nằm ở ô "đạt / trượt, so với đối thủ": điểm phụ thuộc cả vào các agent khác.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">6. Trên slide, chỉ đổi scaffold và số lần thử, điểm của cùng một mô hình đi từ 48% lên 72%. Bài học là gì?</p>
<label class="mcq-opt"><input type="radio"><span>Scaffold tùy biến luôn là gian lận</span></label>
<label class="mcq-opt"><input type="radio"><span>Muốn so với bảng xếp hạng phải khớp giao thức của benchmark; lệch thì nói rõ</span></label>
<label class="mcq-opt"><input type="radio"><span>Nên báo lần chạy tốt nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Số lần thử không ảnh hưởng tới điểm</span></label>
<p class="mcq-explain">Giao thức đánh giá tự nó làm điểm dịch chuyển nhiều. So điểm chỉ có nghĩa khi cùng giao thức.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">7. Bài giảng nêu cách nào để một benchmark bền, khó bị lách và rò rỉ?</p>
<label class="mcq-opt"><input type="radio"><span>Giữ một phần đề không công bố, thêm đề mới sau mốc dữ liệu huấn luyện, vá đường tắt trong bộ chấm</span></label>
<label class="mcq-opt"><input type="radio"><span>Công bố toàn bộ đề và đáp án để ai cũng kiểm được</span></label>
<label class="mcq-opt"><input type="radio"><span>Tăng số lựa chọn của mỗi câu lên thật nhiều</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ cho chạy benchmark một lần mỗi năm</span></label>
<p class="mcq-explain">Ví dụ trên slide: phần đề riêng của HLE, SWE-bench-Live và LiveCodeBench thêm đề mới, SWE-bench Verified làm bộ chấm chắc hơn.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">8. Hai mô hình đạt 70% (±4%) và 67% (±6%), chi phí 21,63 USD và 7,23 USD mỗi tác vụ. Kết luận nào hợp lý?</p>
<label class="mcq-opt"><input type="radio"><span>Mô hình 70% chắc chắn tốt hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình 67% tốt hơn vì rẻ hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Chênh lệch nằm trong sai số, còn mô hình 70% tốn gấp khoảng 3 lần</span></label>
<label class="mcq-opt"><input type="radio"><span>Không so được vì hai mô hình dùng khác harness</span></label>
<p class="mcq-explain">Đó là lý do phải báo cả sai số và chi phí, không chỉ một con số.</p>
</div>

</div>
