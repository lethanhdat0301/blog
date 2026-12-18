---
title: "Bài 15 · Coding agent"
description: "CS329Z bài 15 — coding agent là gì, máy viết code đã đi từ trình biên dịch tới mô hình ngôn ngữ ra sao, vì sao chấm code bằng test chứ không bằng độ giống, SWE-bench, giao diện agent–máy tính của SWE-agent, phổ scaffold và các benchmark mới. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 15 · Coding agent

<p class="sim-lead">Tóm tắt bài giảng 18 của Stanford CS329Z. Biển quảng cáo coding agent giờ ở khắp nơi. Bài này định nghĩa coding agent cho chặt, rồi kể lại cách đánh giá và cách thiết kế agent viết code đã cùng nhau tiến hóa, từ trình biên dịch những năm 1950 tới SWE-agent và các benchmark mới nhất.</p>

<div class="sim-lesson" data-sim="cs329z/coding-agent" markdown>

<div class="sim-goals" markdown>

- Định nghĩa coding agent theo bài giảng, và nhận ra vòng "lệnh → đầu ra" của nó
- Kể lại máy viết code đã đi từ trình biên dịch, tổng hợp chương trình tới mô hình neural thế nào
- Giải thích vì sao chấm code chuyển từ "giống đáp án" sang "chạy qua test", và SWE-bench ra đời ra sao
- Giải thích vì sao giao diện agent–máy tính (scaffold) quyết định kết quả không kém gì mô hình
- Biết vì sao đánh giá và mô hình cùng tiến, và các benchmark mới đo gì

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Coding agent là gì" markdown>

## Coding agent là gì?

Biển quảng cáo coding agent ở khắp nơi: OpenHands, Claude Code, Codex, Cursor, Devin, Factory, GitHub Copilot… Bài giảng định nghĩa cho chặt bằng mẫu **ReAct** đã học ở [Bài 6](mau-thiet-ke-agent.md): agent hành động, môi trường trả về quan sát, rồi lặp lại.

> **Coding agent** là một vòng ReAct, trong đó **môi trường là terminal** và **không gian hành động là code bash**.

Mỗi bước, agent viết một lệnh, nhận lại **đầu ra chuẩn** (stdout) khi lệnh chạy trong terminal. Lệnh cũng có thể đổi trạng thái môi trường, ví dụ tạo hay sửa file. Coding agent được chấm trên những việc làm được trong terminal, như sửa một issue GitHub hay viết cả một kho code từ đầu.

Cảnh phát lại ba bước đầu của một lần chạy thật mà slide chiếu, từ benchmark ProgramBench:

| Bước | Lệnh | Agent thấy gì |
|---|---|---|
| #1 | `ls -la` | README.md, thư mục assets/, và một file `executable` chỉ được chạy, không được đọc |
| #2 | `cat README.md` | Tài liệu của một công cụ dòng lệnh làm việc với file ZIP |
| #3 | `./executable --help` | Cách dùng chương trình và danh sách tùy chọn |

</section>

<section class="sim-step" data-tag="Khái niệm" data-goal="1" data-short="Máy viết code" markdown>

## Máy viết code có từ trước mô hình ngôn ngữ

Slide gọi đây là "AI viết code từ trước khi người ta gọi nó là AI viết code". Hệ thống lập trình đã đi từ **tổng hợp ký hiệu** tới **sinh code bằng mạng neural**:

| Mốc | Ý tưởng |
|---|---|
| 1950s · Trình biên dịch | Thường được coi là máy biết viết code đầu tiên: đưa chương trình Fortran, máy viết ra hợp ngữ ("lập trình tự động") |
| 1960s · Tổng hợp chương trình | Nhánh của ngôn ngữ lập trình: tự sinh chương trình từ một bản đặc tả |
| Quy nạp (Summers '77, FlashFill '11, DeepCoder '17) | Cho các cặp vào/ra, tìm chương trình khớp. Dễ đưa ví dụ, nhưng có thể khớp quá sát ví dụ |
| 1980s · Suy diễn (Manna & Waldinger) | Suy ra chương trình bằng chứng minh từ đặc tả hình thức. Đúng ngay khi dựng, nhưng đặc tả rất khó viết |
| 2010s · Ngôn ngữ tự nhiên | Hindle và cộng sự (2012): code cũng "tự nhiên", lặp lại và dễ đoán |
| 2018–2020 · Neural | code2vec, NL2Bash, CodeBERT học biểu diễn và sinh code; CodeBLEU chấm bằng độ giống với đáp án mẫu |

!!! tip "Insight"
    Bốn cách "nói cho máy biết cần gì" trên dòng thời gian của slide: viết code (*viết ra* cách làm), đặc tả hình thức (*chứng minh* cái cần), ví dụ và test (*cho xem* cái cần), ngôn ngữ tự nhiên (*nói* cái cần). Mô hình ngôn ngữ thuộc nhánh cuối.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Tìm chương trình" markdown>

## Thử tay: tìm chương trình khớp ví dụ

Tổng hợp quy nạp coi việc lập trình là **tìm kiếm** trong không gian chương trình. Slide minh họa bằng **lập trình di truyền**, cách GenProg dùng để tự sửa lỗi. Mục tiêu: tìm *f* sao cho 1 → 2, 2 → 5, 3 → 10.

- **Cha 1:** f(x) = x·x + x cho ra 2, 6, 12, nên chỉ đúng 1 trên 3 ví dụ.
- **Cha 2:** f(x) = x + 1 cho ra 2, 3, 4, cũng chỉ đúng 1 trên 3.
- **Con:** đổi chỗ hai mảnh được tô (lấy x·x của cha 1, ghép với 1 của cha 2) thành f(x) = x·x + 1, đúng cả 3.

Chọn từng chương trình dưới cảnh để xem nó chạy trên ba ví dụ.

```text
Chấm mọi chương trình → giữ cái tốt nhất → đổi chỗ các mảnh và chỉnh → lặp lại
```

!!! note "Khớp ví dụ chưa chắc đã đúng"
    Ba ví dụ không ép được chương trình về đúng một đáp án. Đó là điểm yếu "có thể khớp quá sát ví dụ" của quy nạp mà slide nêu.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Giống hay đúng" markdown>

## Thử tay: giống đáp án hay chạy đúng?

Tới khoảng 2020, các mô hình sinh code được chấm bằng **độ giống chữ** giữa code sinh ra và đáp án mẫu (BLEU, CodeBLEU). Quan sát đầu tiên của bài giảng: **độ giống code không quan trọng lắm**. Code có thể trông rất khác mà làm cùng một việc.

Đáp án mẫu tính giai thừa bằng vòng lặp. Chọn ứng viên dưới cảnh:

| Ứng viên | Cách viết | BLEU so với đáp án | factorial(5) | Kết quả |
|---|---|---|---|---|
| A · đệ quy | khác hẳn đáp án | 23 | 120 | qua |
| B · lệch một | gần như chép, nhưng `range(2, n)` | 86 | 24 | trượt (cần 120) |

Vì thế **HumanEval** (Chen và cộng sự) chuyển sang chấm bằng **chạy test**: 164 bài lập trình tự soạn, mỗi bài có unit test. Bài ở mức câu hỏi phỏng vấn dễ tới vừa. Cùng một bài, mô hình lại không viết ra cùng một lời giải mỗi lần, nên HumanEval đo **pass@k**: sinh nhiều mẫu, tính xác suất có ít nhất một mẫu trong *k* mẫu qua test. Với Codex-12B, pass@1 là 28,81%, pass@100 là 72,31%.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="2" data-short="Một lượt hay thử lại" markdown>

## Một lượt hay được thử lại?

Quan sát thứ hai: **viết code là việc tương tác**. Người lập trình viết, chạy, đọc lỗi, sửa. HumanEval, APPS, MBPP lại bắt mô hình viết xong một lần rồi chấm.

**InterCode** (Yang và cộng sự) biến việc viết code tương tác thành một môi trường học tăng cường chuẩn: **code là hành động**, **kết quả chạy là quan sát**. Môi trường dựng từ một Dockerfile, một bộ dữ liệu và một hàm thưởng. Chọn cách chấm dưới cảnh:

| Mô hình | Một lượt | Thử lại (tối đa 10 lượt) |
|---|---|---|
| gpt-4 | 34,0% | 48,5% |
| gpt-3.5-turbo | 34,5% | 46,5% |
| text-davinci-003 | 24,6% | 38,7% |
| Vicuna-13B | 16,0% | 24,5% |

Số trong bảng là tỉ lệ thành công trên InterCode-Bash, gộp cả bốn hệ thống file. Slide kết luận: được viết rồi gỡ lỗi qua terminal thì **mọi** mô hình đều làm tốt hơn.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="SWE-bench" markdown>

## SWE-bench: việc thật thì khó hơn nhiều

Quan sát thứ ba: bài kiểu HumanEval chỉ giống **vòng phỏng vấn**. Phần mềm thật có rất nhiều tính năng, đồ thị phụ thuộc phức tạp, tài liệu dày, nhiều người bảo trì. Phải đọc ngữ cảnh rất dài, tìm đúng chỗ lỗi, hiểu quan hệ giữa các hàm, theo đúng cấu trúc và phong cách code.

**SWE-bench** (Jimenez và cộng sự) biến các cặp **issue → pull request đã merge** trên GitHub thành bài toán. Mô hình nhận nội dung issue và mã nguồn tại thời điểm đó, sinh ra một bản vá. Bản vá được chấm bằng **test thật** của kho code. Trong ví dụ trên slide, sau bản vá các test đang hỏng chuyển sang qua, còn các test đang qua vẫn qua; cảnh vẽ lại ví dụ này.

| Bài SWE-bench trung bình | |
|---|---|
| Nguồn | 12 kho Python phổ biến; django góp nhiều nhất (850 bài) |
| Issue | 195,1 từ |
| Kho code | 3.010 file, 438 nghìn dòng (không tính test) |
| Bản vá mẫu | sửa 32,8 dòng, 1,7 file, 3 hàm |
| Test | 9,1 test phải chuyển từ hỏng sang qua, trên 120,8 test |

Mô hình thời đó gần như bó tay. Claude 3 Opus giải được nhiều nhất, 3,79%. SWE-Llama 13b có bản vá **áp được** vào code nhiều nhất (53,62%), nhưng chỉ **giải đúng** 0,70%.

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="3" data-short="Chỉ có bash" markdown>

## Lỗi thường gặp: cắm thẳng mô hình vào terminal

Mốc đầu của SWE-bench là một hệ **RAG**: bộ truy xuất chọn file liên quan, mô hình sửa các file đó. Sao không cắm thẳng GPT-4 vào terminal như InterCode? Slide trả lời: mô hình khó hiểu **đầu ra thô** của terminal. Người dùng VS Code, vim, nhưng mô hình khác người: nó đi từng bước rời rạc, dễ bị nhiễu, không dựa được vào giao diện đồ họa.

| Khi chỉ có bash | Hậu quả |
|---|---|
| Lệnh sửa (`sed -i`) không in gì | Không biết lệnh đã chạy được chưa |
| `cat` cả file dài | Tràn cửa sổ ngữ cảnh |
| Tự nhớ số dòng, bản trước/sau khi sửa | Phải tự theo dõi nhiều trạng thái; sửa hỏng thì khó gỡ |
| `ls`, `cd` lặp đi lặp lại | Mất lượt mà không tới đâu |
| `grep`, `find` ra quá nhiều kết quả | Ngợp vì quá nhiều kết quả |

Slide còn nêu **lỗi dây chuyền** ở Claude 3 Opus và GPT-4 Turbo: một bước sai kéo các bước sau sai theo. Một cách chữa sớm là **quản lý ngữ cảnh**: thu gọn quan sát cũ, bỏ các lần gõ sai định dạng khỏi lịch sử, và báo rõ cho mô hình khi lệnh không in gì.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Giao diện agent" markdown>

## Thử tay: lắp giao diện cho agent

**SWE-agent** (Yang và cộng sự, 2024) lấy vòng ReAct của InterCode áp vào SWE-bench, thêm một **giao diện agent–máy tính** (ACI): lệnh xem file, tìm kiếm, sửa file viết riêng cho mô hình. Slide nói "ACI", "harness", "scaffold" và "agent" là **cùng một thứ**: lớp trung gian quyết định mô hình chạm vào terminal ra sao.

- **Sửa file kiểu cho LM:** cho xem trước và sau khi sửa, và có **lint** chặn bản sửa gây lỗi cú pháp ("thay đổi của bạn CHƯA được áp dụng, sửa lệnh rồi thử lại").
- **Tìm kiếm kiểu cho LM:** hiện mọi kết quả trong một lần; quá nhiều thì bảo tìm lại cho hẹp.

Với GPT-4 Turbo, SWE-agent giải 12,47% SWE-bench đầy đủ (18,00% bản Lite), so với 1,31% (2,67%) của RAG cùng mô hình. Tháo từng phần ra thì điểm Lite tụt. Chọn dưới cảnh:

| Phần bị đổi | SWE-bench Lite |
|---|---|
| Mặc định | 18,0% |
| Bỏ lệnh edit | 10,3% |
| Tìm lần lượt từng kết quả | 12,0% (thấp hơn cả không có lệnh tìm: 15,7%) |
| Xem cả file thay vì 100 dòng | 12,7% (30 dòng: 14,3%) |
| Giữ toàn bộ lịch sử thay vì 5 quan sát gần nhất | 15,0% |

Với SWE-agent dùng GPT-4 Turbo, trên các bài chưa giải được (một mô hình ngôn ngữ tự gán nhãn lỗi), lỗi lớn nhất là **cài đặt sai** (39,9%), rồi tới **không gỡ lại được sau khi sửa** (23,4%).

</section>

<section class="sim-step" data-tag="So sánh" data-goal="3" data-short="Phổ scaffold" markdown>

## Phổ scaffold: ai quyết bước tiếp theo?

Từ 2024, scaffold mới ra liên tục: điểm cao hơn, rẻ hơn, công cụ mạnh hơn. Khác biệt chính là **ai quyết bước tiếp theo**: một quy trình cố định hay chính mô hình. Chọn scaffold dưới cảnh:

| Scaffold | Ý chính trên slide |
|---|---|
| RAG | Truy xuất file rồi sửa; với GPT-4 Turbo 1,31% SWE-bench đầy đủ |
| AutoCodeRover (Zhang và cộng sự, 2024) | Vẫn thiên về RAG, nhưng bó hẹp cách tìm |
| **Agentless** (Xia và cộng sự, 2024) | Bỏ hẳn quyết định: định vị → sửa → kiểm chứng; vẫn cạnh tranh với chi phí chỉ bằng một phần nhỏ |
| **SWE-agent** | Mô hình quyết từng bước qua giao diện riêng |
| OpenHands (Wang và cộng sự, 2025) | Giống SWE-agent, bộ công cụ rộng hơn, thử trên nhiều benchmark hơn: coding agent cũng là agent đa năng? |
| SWE-Search (Antoniades và cộng sự, 2024) | Thử nhiều nhánh bằng tìm kiếm cây, quay lui khi bế tắc; trung bình +23% trên SWE-bench Lite |
| **mini-SWE-agent** (Lieret và cộng sự, 2025) | Khoảng 100 dòng, chỉ dùng bash; README trên slide ghi trên 74% ở SWE-bench Verified |
| live-SWE-agent (Xia và cộng sự, 2025) | Dựng trên mini-SWE-agent; mô hình tự viết công cụ mới khi đang chạy |

Slide tóm lại: năm 2024 và đầu 2025, người ta còn theo đuổi cả hệ agent lẫn hệ theo quy trình; tới giữa 2025, gần như mọi hệ viết code bằng AI đều là agent.

!!! warning "Đừng so số khác bộ đề"
    Các con số ở đây đo trên bộ đề khác nhau: SWE-bench đầy đủ, bản Lite, bản Verified. Chỉ so hai con số khi cùng bộ đề.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="4" data-short="Cùng tiến" markdown>

## Đánh giá và mô hình cùng tiến

Slide gọi quan hệ này là **cộng sinh**:

1. Đánh giá tìm ra việc thật, khó, mà mô hình hiện có còn vấp.
2. Dựng thật nhiều tác vụ có môi trường giống bài đánh giá.
3. Hậu huấn luyện mô hình trên các tác vụ đó.
4. Lặp lại.

Điểm SWE-bench tăng song song với năng lực mô hình, và nhiều công ty ra đời, tập trung dựng scaffold mạnh. Ví dụ, bài ra mắt Devin ghi giải được 13,86% SWE-bench không cần trợ giúp, so với mức tốt nhất trước đó là 1,96% (4,80% khi có trợ giúp).

Kết luận phần agent: năm 2024, hệ còn thiên về quy trình (RAG). Năm 2025, hệ theo kiểu ReAct, **mô hình cầm lái**. Mô hình càng giỏi thì càng cần ít "trông nom" (prompt, công cụ). Scaffold mới ra, mô hình được huấn luyện trên chính các scaffold đó, rồi giỏi với nhiều loại scaffold khác nhau.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="Benchmark mới" markdown>

## Thử tay: benchmark mới đo gì?

Slide nói các đánh giá mới tìm tới những việc phần mềm "chưa ai theo dõi". Chọn một hướng dưới cảnh để xem agent được giao gì, nộp gì và bị chấm thế nào:

| Hướng | Benchmark trên slide | Agent được giao |
|---|---|---|
| Sửa issue | SWE-bench Verified, Pro, Multilingual, PolyBench… | Issue và kho code, với nhiều ngôn ngữ và loại việc hơn |
| Terminal | Terminal-Bench: mỗi bộ 70–100 tác vụ người chọn và duyệt tay | Lời dặn, Dockerfile; chấm bằng test chạy trong container |
| Viết từ đầu | Commit0, NL2Repo, ProgramBench | Đặc tả và test, hoặc một chương trình cần dựng lại |
| Tự tìm lỗi | SWE-sweep, SWEeper-bench | Chỉ có kho code, không gợi ý lỗi ở đâu; chấm bằng test ẩn (SWE-sweep) |

Slide còn nêu hai hướng nữa. **Huấn luyện mô hình:** MLE-bench (cuộc thi Kaggle chạy offline), PaperBench (tái hiện một bài báo), PostTrainBench (hậu huấn luyện một mô hình nền trong 10 giờ trên một GPU H100). **Bảo mật:** CyBench (bài capture-the-flag) và CyberGym (1.507 bài từ lỗ hổng thật trong 188 dự án; benchmark duy nhất trong bảng so sánh của nó tìm ra lỗ hổng zero-day).

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="4" data-short="Tóm tắt" markdown>

## Tóm tắt

1. **Coding agent** là vòng ReAct với môi trường là terminal và hành động là lệnh bash.
2. Máy viết code có từ trình biên dịch những năm 1950: tổng hợp suy diễn, quy nạp từ ví dụ, rồi ngôn ngữ tự nhiên và mạng neural.
3. Chấm code bằng **chạy test**, không bằng độ giống. Viết code là **tương tác**, và việc thật (SWE-bench) khó hơn nhiều bài phỏng vấn.
4. **Giao diện agent–máy tính** quyết định kết quả: sửa file có lint, tìm kiếm gom gọn, quản lý ngữ cảnh. Mô hình càng mạnh thì scaffold càng gọn, tới mức chỉ cần bash.
5. Đánh giá và mô hình **cùng tiến**: đánh giá khó hơn tạo ra agent tốt hơn, agent tốt hơn đòi đánh giá khó hơn.

**Tiếp theo:** [Bài 16 · Agent chủ động](agent-chu-dong.md): agent không chờ bạn ra lệnh mà tự đoán khi nào nên giúp.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=kx6314HoVPI" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/kx6314HoVPI/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 18 — How Coding Agents Work: SWE-agent & Claude Code</strong><small>Stanford Online · John Yang · Tiếng Anh</small></span>
</a>
</div>

!!! note "Về số thứ tự bài giảng"
    Trên YouTube, video này mang tên "Lecture 15". Trang này theo số thứ tự trên slide của khóa (lecture18), vì các bài giảng 10, 14 và 16 là buổi khách mời hoặc trò chuyện (Terminal-Bench, Andrew Ng, SWE-bench). Tiêu đề trên slide là "Coding & Software Agents" (Diyi Yang, Michael Ryan, John Yang).

- Slide bài giảng (PDF, tiếng Anh): [lecture18.pdf](https://web.stanford.edu/class/cs329z/slides/lecture18.pdf)
- Bài đọc của khóa:
    - Yang và cộng sự — [SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering](https://arxiv.org/abs/2405.15793) (NeurIPS 2024)
    - Wang và cộng sự — [OpenHands: An Open Platform for AI Software Developers](https://arxiv.org/abs/2407.16741) (ICLR 2025)
- Đọc thêm do khóa gợi ý:
    - Anthropic — [Claude Code: Best Practices for Agentic Coding](https://www.anthropic.com/engineering/claude-code-best-practices) (2025)
    - Young — [Effective Harnesses for Long-Running Agents](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) (Anthropic, 2025)
- Liên quan trong khóa: [Bài 6 · Mẫu thiết kế agent](mau-thiet-ke-agent.md) (ReAct), [Bài 12 · Nền tảng đánh giá & thiết kế benchmark](thiet-ke-benchmark.md) (SWE-bench, Terminal-Bench).

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="2">
<p class="mcq-q">1. Bài giảng định nghĩa "coding agent" thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Một mô hình ngôn ngữ được huấn luyện riêng trên code GitHub</span></label>
<label class="mcq-opt"><input type="radio"><span>Một tiện ích gợi ý code trong trình soạn thảo</span></label>
<label class="mcq-opt"><input type="radio"><span>Một vòng ReAct mà môi trường là terminal và hành động là code bash</span></label>
<label class="mcq-opt"><input type="radio"><span>Một trình biên dịch dịch ngôn ngữ tự nhiên ra hợp ngữ</span></label>
<p class="mcq-explain">Agent viết lệnh, nhận đầu ra chuẩn khi lệnh chạy trong terminal, lệnh có thể đổi trạng thái môi trường, rồi lặp lại.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">2. Ứng viên B giống đáp án mẫu tới BLEU 86 nhưng tính factorial(5) ra 24. Slide rút ra điều gì?</p>
<label class="mcq-opt"><input type="radio"><span>Độ giống chữ với đáp án không nói code có đúng không; phải chạy test</span></label>
<label class="mcq-opt"><input type="radio"><span>BLEU 86 là đủ cao để coi là đúng</span></label>
<label class="mcq-opt"><input type="radio"><span>Code đệ quy luôn sai</span></label>
<label class="mcq-opt"><input type="radio"><span>Phải chép đáp án mẫu càng sát càng tốt</span></label>
<p class="mcq-explain">Ứng viên A viết khác hẳn (BLEU 23) mà vẫn ra 120. Vì vậy HumanEval chấm bằng unit test.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">3. Trên InterCode-Bash, khi mô hình được chạy lệnh, xem đầu ra và thử lại tối đa 10 lượt thì sao?</p>
<label class="mcq-opt"><input type="radio"><span>Chỉ gpt-4 tốt lên, các mô hình khác tệ đi</span></label>
<label class="mcq-opt"><input type="radio"><span>Không mô hình nào thay đổi</span></label>
<label class="mcq-opt"><input type="radio"><span>Mọi mô hình đều tệ đi vì ngữ cảnh dài hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Mọi mô hình trong bảng đều tốt lên, ví dụ gpt-4 từ 34,0% lên 48,5%</span></label>
<p class="mcq-explain">Viết code là việc tương tác. Được chạy và gỡ lỗi qua terminal, mọi mô hình trong bảng đều làm tốt hơn.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">4. SWE-bench lấy bài toán từ đâu, và chấm thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Câu hỏi phỏng vấn tự soạn, chấm bằng BLEU</span></label>
<label class="mcq-opt"><input type="radio"><span>Cặp issue và pull request đã merge trên GitHub, chấm bằng test thật của kho code</span></label>
<label class="mcq-opt"><input type="radio"><span>Bài thi Kaggle, chấm bằng bảng xếp hạng</span></label>
<label class="mcq-opt"><input type="radio"><span>Người dùng tự chấm bản vá theo thang 1–7</span></label>
<p class="mcq-explain">Mô hình nhận issue và mã nguồn, sinh bản vá, rồi bản vá được chấm bằng test thật của kho code. Trong ví dụ trên slide, test đang hỏng chuyển sang qua, test đang qua vẫn qua.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">5. Trong bảng tháo lắp giao diện SWE-agent, thay đổi nào làm điểm SWE-bench Lite tụt nhiều nhất?</p>
<label class="mcq-opt"><input type="radio"><span>Giữ toàn bộ lịch sử thay vì 5 quan sát gần nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Bỏ đoạn ví dụ mẫu khỏi prompt</span></label>
<label class="mcq-opt"><input type="radio"><span>Bỏ lệnh edit: từ 18,0% xuống 10,3%</span></label>
<label class="mcq-opt"><input type="radio"><span>Bỏ lệnh tìm kiếm</span></label>
<p class="mcq-explain">Toàn bộ lịch sử còn 15,0%, không có lệnh tìm còn 15,7%. Bỏ edit giảm 7,7, mức giảm lớn nhất trong bảng.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">6. Agentless khác SWE-agent ở điểm nào?</p>
<label class="mcq-opt"><input type="radio"><span>Bỏ hẳn quyết định của mô hình: chạy quy trình cố định định vị → sửa → kiểm chứng</span></label>
<label class="mcq-opt"><input type="radio"><span>Để mô hình tự viết công cụ mới khi đang chạy</span></label>
<label class="mcq-opt"><input type="radio"><span>Thử nhiều nhánh bằng tìm kiếm cây và quay lui</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ dùng khoảng 100 dòng bash</span></label>
<p class="mcq-explain">Theo slide, Agentless vẫn cạnh tranh với chi phí chỉ bằng một phần nhỏ. Tự viết công cụ là live-SWE-agent; tìm kiếm cây là SWE-Search; 100 dòng bash là mini-SWE-agent.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">7. mini-SWE-agent cho thấy điều gì?</p>
<label class="mcq-opt"><input type="radio"><span>Mô hình ngôn ngữ luôn cần giao diện riêng mới làm được việc</span></label>
<label class="mcq-opt"><input type="radio"><span>RAG luôn tốt hơn agent</span></label>
<label class="mcq-opt"><input type="radio"><span>SWE-bench không đo được gì</span></label>
<label class="mcq-opt"><input type="radio"><span>Khi mô hình đủ mạnh, khoảng 100 dòng scaffold chỉ dùng bash là đủ</span></label>
<p class="mcq-explain">SWE-agent từng lập luận mô hình cần giao diện riêng. mini-SWE-agent quay về kiểu InterCode, chỉ bash, khi mô hình đã đủ mạnh.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">8. Vòng "cộng sinh" giữa đánh giá và mô hình gồm những bước nào?</p>
<label class="mcq-opt"><input type="radio"><span>Thu thập dữ liệu web → huấn luyện trước → phát hành → ngừng đánh giá</span></label>
<label class="mcq-opt"><input type="radio"><span>Tìm việc khó → dựng môi trường giống vậy thật nhiều → hậu huấn luyện → lặp lại</span></label>
<label class="mcq-opt"><input type="radio"><span>Viết đáp án mẫu → chấm BLEU → chọn mô hình giống nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Người dùng báo lỗi → kỹ sư sửa tay → đóng issue</span></label>
<p class="mcq-explain">Đánh giá khó hơn tạo ra agent và mô hình tốt hơn, và những mô hình đó lại đòi đánh giá khó hơn.</p>
</div>

</div>
