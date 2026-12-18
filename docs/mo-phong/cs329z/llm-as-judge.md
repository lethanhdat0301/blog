---
title: "Bài 13 · LLM-as-Judge & hạ tầng đánh giá"
description: "CS329Z bài 13 — khi không có unit test, ai chấm bài cho agent: ba loại người chấm (code, người, LM), LM chấm qua ba giai đoạn, thiên kiến vị trí và độ dài cùng cách hiệu chỉnh, và cách báo cáo kết quả bất định bằng pass@k, pass^k. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 13 · LLM-as-Judge & hạ tầng đánh giá

<p class="sim-lead">Tóm tắt bài giảng 15 của Stanford CS329Z. Bài trước dựng khung cho một benchmark. Bài này đi sâu vào khâu chấm: khi nào chấm được bằng code, khi nào cần người hoặc một LM làm giám khảo, giám khảo LM lệch ở đâu, và báo cáo thế nào khi agent mỗi lần chạy một khác.</p>

<div class="sim-lesson" data-sim="cs329z/llm-as-judge" markdown>

<div class="sim-goals" markdown>

- Biết khi nào chấm được bằng code và khi nào cần phán đoán
- So sánh ba loại người chấm: code, người, LM
- Hiểu LM chấm hoạt động thế nào: điểm theo xác suất, học từ sở thích của người, chấm điểm và so cặp
- Nhận ra thiên kiến vị trí, thiên kiến độ dài và cách hiệu chỉnh
- Chấm hành động của agent và báo cáo kết quả bất định bằng pass@k, pass^k

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Khâu chấm" markdown>

## Khâu chấm trong một benchmark

Bài 12 tách việc phát biểu một tác vụ cho agent thành ba phần: **đề bài**, **môi trường** và **cách chấm**. Agent đọc đề, làm việc trong môi trường theo vòng ReAct (hành động, nhận quan sát), nộp bài, rồi bài được chấm ra đạt hay trượt. Bài giảng này đi sâu vào phần cuối: các cách chấm thường gặp, chúng chạy ra sao, và làm sao giữ cho chúng đáng tin, khách quan.

Khâu chấm có thể dùng unit test hoặc E2E test, rubric, hoặc so sánh ưu tiên. Dù dùng cách nào, bộ chấm cũng có hai thứ để nhìn: **trạng thái cuối của môi trường**, hoặc **cả lượt chạy** (trajectory) của agent.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="0" data-short="Code chấm được không" markdown>

## Thử tay: code chấm được không?

Cách phổ biến là viết hành vi mong đợi thành các phép kiểm tất định, dưới dạng **unit test**:

| Tác vụ | Benchmark | Kiểm bằng code |
|---|---|---|
| Tìm một dữ kiện | BrowseComp | `answer == gold` |
| Sửa một lỗi | SWE-bench | `pytest all pass` |
| Đặt một đơn hàng | τ-bench | `order in orders.db?` |

Nhưng nhiều tác vụ của agent không có một lời giải tất định duy nhất. Slide xếp tác vụ trên một dải, từ *tất định, chấm bằng code* tới *trừu tượng, cần phán đoán*: tìm dữ kiện, sửa lỗi, viết bài báo, làm code dễ đọc hơn, làm một chương trình TV hay. Unit test có thể bỏ sót:

- **nhiều đáp án đúng**, ngoài đáp án mẫu;
- **quá trình**, ngoài kết quả cuối;
- **chất lượng**, ngoài chuyện đúng sai;
- **điểm từng phần**, ngoài đạt hay trượt.

Chọn một tác vụ dưới cảnh để xem nó nằm đâu trên dải.

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="0" data-short="Chấm sai hai chiều" markdown>

## Bộ chấm lệch làm điểm sai cả hai chiều

Một bộ chấm hiệu chỉnh kém có thể kéo điểm benchmark xuống hoặc thổi điểm lên một cách giả tạo. Đặt "thực tế" cạnh "bộ chấm nói" ta được bốn ô; hai ô đỏ là lỗi:

- **Âm tính giả** (làm đúng, bị chấm trượt): trên τ²-bench, Claude Opus 4.5 tìm ra một cách giải tốt hơn mà bộ chấm không tính tới. Ví dụ này lấy từ bài [Demystifying Evals for AI Agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) của Anthropic.
- **Dương tính giả** (làm sai, được chấm đạt): trên SWE-bench, có bản vá qua các test **F2P** nhưng hỏng các test **P2P** không được đăng ký vào bộ chấm ([Wang 2025](https://arxiv.org/abs/2503.15223)).

F2P (fail-to-pass) là test trượt trước khi sửa và phải đạt sau khi sửa. P2P (pass-to-pass) là test vốn đạt và phải giữ nguyên là đạt.

Agent còn **bất định**: cùng một tác vụ chạy 5 lần có thể ra ✗ ✓ ✗ ✗ ✓. Báo "trung bình 40%", "đạt ít nhất một lần" hay "lần nào cũng đạt" sẽ kể ba câu chuyện khác nhau. Bước 11 quay lại chuyện này.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="1" data-short="Ba loại người chấm" markdown>

## Ba loại người chấm

Tùy tác vụ, mỗi loại bộ chấm phân tích sản phẩm của agent tốt tới đâu, với chi phí khác nhau:

| | Chi phí | Tốc độ | Tin cậy | Linh hoạt | Quy mô | Tinh tế |
|---|---|---|---|---|---|---|
| Code | rẻ | nhanh | có | thấp | cao | thấp |
| Người | đắt | chậm | một phần | cao | thấp | cao |
| LM chấm | vừa | nhanh | một phần | cao | cao | cao |

Mỗi loại có điểm yếu riêng:

- **Code** chỉ bắt đúng những gì nó kiểm, không hơn. Nó *cứng nhắc* (kiểm một hàm thì lời giải buộc phải có hàm đó), *tĩnh* (test viết xong là đứng yên) và *giản lược* (chỗ nào test không phủ thì mặc nhiên tính là đạt).
- **Người** là chuẩn vàng nhưng *đắt* (mỗi mô hình mới cần một đợt chấm mới, mất nhiều ngày hoặc nhiều tuần), hay *bất đồng* (nên báo độ đồng thuận giữa người chấm) và *khó chạy lại*.
- **LM chấm** mở rộng được như code và phán đoán được như người, nhưng mang lỗi của cả hai: *bất định*, *có thiên kiến* và *cần hiệu chỉnh* theo người.

Quy tắc của bài giảng: **unit test bằng code ở chỗ nào được, LM ở chỗ cần, người thì dùng có chọn lọc.** Có thể gộp nhiều bộ chấm: tất cả phải đạt, cộng điểm có trọng số tới một ngưỡng, hoặc để người kiểm ngẫu nhiên kết quả của LM. Chọn một loại người chấm dưới cảnh; cột xanh là điểm mạnh, cột đỏ là điểm yếu.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="G-Eval" markdown>

## LM thay thước đo NLP: G-Eval

Bài giảng kể LM-as-a-Judge qua ba giai đoạn: thay các **thước đo NLP**, bắt chước **sở thích của người**, rồi chấm **hành động của người**. Giai đoạn 1 hỏi: LM có chấm văn bản mở tốt hơn đếm n-gram trùng nhau không?

**G-Eval** (Liu và cộng sự, EMNLP 2023) đưa GPT-4 tiêu chí (ví dụ "độ mạch lạc", thang 1–5), để nó tự viết ra các bước chấm (auto CoT), rồi xin một điểm 1–5. Thay vì lấy điểm có xác suất cao nhất, G-Eval lấy **trung bình có trọng số**: Σ xác suất × điểm. Trong hình trên slide, điểm có xác suất cao nhất là 3 nhưng điểm có trọng số là 2,59. Cách này cho điểm liên tục thay vì một số nguyên. Các cột trong cảnh vẽ theo hình đó, chiều cao chỉ đọc gần đúng.

Trên SummEval, G-Eval với GPT-4 đạt tương quan Spearman trung bình 0,514 với người, trong khi ROUGE-1 chỉ 0,192. Slide kèm một cảnh báo sớm: G-Eval có thể ưu ái văn bản do LLM viết. Tóm tắt của GPT-3.5 được chấm cao hơn tóm tắt của người ở mọi nhóm, kể cả khi người chấm thích bản của người hơn.

Hai công trình khác cùng giai đoạn:

- **GPTScore** (Fu và cộng sự) chấm một văn bản theo việc LM thấy nó có khả năng xuất hiện tới đâu sau một chỉ dẫn mô tả khía cạnh cần chấm. Họ thử 19 LM (80M–175B), 4 bài toán, 22 khía cạnh và 37 bộ dữ liệu.
- **Chiang & Lee** (ACL 2023) đưa LLM đúng bảng hỏi mà giáo viên tiếng Anh dùng để chấm truyện. LLM xếp hạng văn bản giống chuyên gia, nhưng dễ dãi hơn với văn bản thiếu tự nhiên.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Sở thích của người" markdown>

## Học từ sở thích của người

Giai đoạn 2 hỏi: LM có đoán được người sẽ thích câu trả lời nào không? Công thức ba bước đi từ *Learning to summarize from human feedback* (Stiennon và cộng sự, NeurIPS 2020) sang **InstructGPT** (Ouyang và cộng sự, NeurIPS 2022):

1. Người so sánh hai (hoặc nhiều) câu trả lời và chọn câu tốt hơn.
2. Huấn luyện một **mô hình thưởng** để đoán câu người sẽ chọn.
3. Dùng mô hình thưởng làm phần thưởng, tinh chỉnh policy bằng RL (PPO).

Kết quả trên slide: người gán nhãn thích câu trả lời của InstructGPT 1,3B hơn của GPT-3 175B, một mô hình lớn gấp 100 lần. Cùng một bộ chấm theo sở thích có thể dùng để **chấm** một mô hình (đánh giá) hoặc để **thưởng** nó (huấn luyện).

**MT-Bench và Chatbot Arena** (Zheng và cộng sự, NeurIPS 2023) hỏi tiếp: một LM được prompt sẵn có đứng thay người chấm được không? MT-Bench có 80 câu hỏi nhiều lượt và thử ba cách hỏi giám khảo: so cặp, chấm điểm một câu, và chấm có đáp án tham khảo. GPT-4 khớp với người hơn 80% số lần, ngang mức hai người khớp với nhau, nhưng có thiên kiến về vị trí, về độ dài và tự ưu ái chính mình.

**Prometheus** (Kim và cộng sự, ICLR 2024) tinh chỉnh Llama-2-Chat-13B trên 1.000 rubric, 20.000 chỉ dẫn và 100.000 nhận xét do GPT-4 viết. Đầu vào có rubric chấm và một câu trả lời tham khảo. Trên 45 rubric tùy biến, nó đạt tương quan Pearson 0,897 với người, ngang GPT-4 (0,882) và cao hơn hẳn GPT-3.5 (0,392).

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Chấm điểm hay so cặp" markdown>

## Thử tay: chấm điểm hay so cặp?

Có hai cách hỏi giám khảo: "câu này tốt tới đâu?" (**chấm điểm**, pointwise) hoặc "câu nào tốt hơn?" (**so cặp**, pairwise). Ví dụ trên slide:

> Giải thích vì sao bầu trời màu xanh cho một em bé 10 tuổi.

- **A:** ánh sáng mặt trời gặp phân tử không khí, bước sóng ngắn tán xạ Rayleigh mạnh hơn, tỉ lệ khoảng 1/λ⁴.
- **B:** ánh sáng mặt trời có đủ mọi màu; không khí hắt ánh sáng xanh đi nhiều nhất, nên ánh xanh tới mắt ta từ khắp bầu trời.

Chấm riêng từng câu, cả hai đều được 4/5. Đặt cạnh nhau, giám khảo chọn B. Chọn cách hỏi dưới cảnh để xem khác biệt.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Thiên kiến vị trí" markdown>

## Thử tay: thiên kiến vị trí

Khi giám khảo so hai câu trả lời, câu nào đứng trước có quan trọng không? MT-Bench đo bằng cách **đổi chỗ** hai câu rồi hỏi lại. *Nhất quán* là tỉ lệ ca giữ nguyên kết quả sau khi đổi chỗ. Bảng với prompt mặc định:

| Giám khảo | Nhất quán | Thiên câu đầu | Thiên câu sau | Sai định dạng |
|---|---|---|---|---|
| Claude-v1 | 23,8% | 75,0% | 0,0% | 1,2% |
| GPT-3.5 | 46,2% | 50,0% | 1,2% | 2,5% |
| GPT-4 | 65,0% | 30,0% | 5,0% | 0,0% |

**LLMs Are Not Fair Evaluators** (Wang và cộng sự, ACL 2024) chỉ ra mức độ nghiêm trọng: chỉ cần đổi thứ tự, Vicuna-13B thắng ChatGPT ở 66 trên 80 câu hỏi khi ChatGPT làm giám khảo. Prompt dặn rõ "đừng để thứ tự ảnh hưởng" cũng không cứu được. Họ đề xuất ba cách hiệu chỉnh:

1. **Nhiều bằng chứng:** giám khảo viết nhiều đoạn lập luận trước khi cho điểm.
2. **Cân bằng vị trí:** chấm ở cả hai thứ tự rồi gộp lại.
3. **Người trong vòng lặp:** đo độ khó của từng ca bằng một độ đo entropy trên các lần chấm ở hai thứ tự, rồi gửi những ca khó nhất cho người.

Với GPT-4, độ chính xác so với người tăng từ 52,7% lên 73,8% khi gộp cả ba, nhưng chi phí tăng từ 2,00 USD lên 23,1 USD. Ba người chấm trung bình đạt 71,7% với chi phí 30,0 USD.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Thiên kiến độ dài" markdown>

## Thử tay: thiên kiến độ dài

Giám khảo LLM thích câu trả lời dài hơn, và các mô hình đã học cách lợi dụng điều đó. **Length-Controlled AlpacaEval** (Dubois và cộng sự, COLM 2024) hỏi một câu phản thực tế: *nếu câu của mô hình và câu gốc dài bằng nhau thì giám khảo thích câu nào?*

Cách làm: khớp một **hồi quy logistic** đoán lựa chọn của giám khảo từ ba thành phần: mô hình, chênh lệch độ dài, và chỉ dẫn. Sau đó bỏ thành phần độ dài và đọc tỉ lệ thắng còn lại.

Chọn cách nhắc mô hình dưới cảnh. Với gpt4_1106_preview (cũng là mô hình gốc, nên ở mức bình thường cả hai đều 50%), tỉ lệ thắng AlpacaEval dao động 22,9% → 64,3%, còn bản LC chỉ 41,9% → 51,6%. Ở cấp toàn bảng:

| Chỉ số | Tương quan với Chatbot Arena (↑) | Dễ bị lách (↓) |
|---|---|---|
| Tỉ lệ thắng | 0,94 | 26% |
| Kiểm soát độ dài (LC) | 0,98 | 10% |

Còn một câu hỏi: làm sao dựng một giám khảo khớp với người *cho đúng tác vụ của mình*? **AutoMetrics** (Ryan và cộng sự, ICLR 2026) lấy 48 thước đo có sẵn cộng các tiêu chí LLM-judge tự sinh, rồi khớp hồi quy với một ít nhãn của người để chọn và đánh trọng số. Theo slide, chỉ với chưa tới 100 nhãn, tương quan Kendall với người cao hơn LLM-as-a-Judge 33,4%.

!!! tip "Insight"
    Thiên kiến vị trí, độ dài và tự ưu ái là lỗi *hệ thống*: chúng luôn lệch về cùng một phía, nên chấm thêm nhiều ví dụ cũng không làm chúng triệt tiêu nhau.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="4" data-short="Chấm hành động" markdown>

## Chấm hành động của agent

Giai đoạn 2 xoay quanh hội thoại một lượt. Giai đoạn 3 hỏi: LM có chấm được **hành động** của agent và hậu quả của chúng, không chỉ lời nói?

- **WebVoyager** (He và cộng sự, ACL 2024): trang web thật không có đáp án hay cơ sở dữ liệu để đối chiếu. Họ lưu ảnh chụp màn hình của lượt chạy rồi để GPT-4V chấm. Agent đạt 59,1% trên web thật (bản chỉ đọc chữ: 40,1%). Giám khảo GPT-4V khớp với người 85,3% số lần (κ = 0,70), nhưng ở vài trang riêng lẻ, điểm của nó lệch điểm người hơn 10 điểm phần trăm.
- **Pan và cộng sự** (COLM 2024): bộ chấm VLM khớp thước đo chuẩn 74,4–92,9%. Dùng nó làm phần thưởng cho Reflexion, một agent WebArena tăng từ 15,6% lên 20,2%, tức 29% tương đối; bộ chấm chuẩn của WebArena (giới hạn trên) đưa agent tới 25,9%.
- **Agent-as-a-Judge** (Zhuge và cộng sự, ICML 2025): agent làm ra cả một thư mục làm việc, không chỉ một câu trả lời. Bộ DevAI có 55 tác vụ phát triển AI với 365 yêu cầu phân cấp. Giám khảo là một agent tự đi tìm, đọc file và xem lượt chạy. Nó khớp chuyên gia khoảng 90%, so với khoảng 70% của LLM-as-a-Judge, và theo slide tốn ít hơn khoảng 97% thời gian và chi phí so với một hội đồng ba chuyên gia.

Kết luận của bài giảng: các bộ chấm này đủ tốt để dùng khi huấn luyện, nhưng có thể lệch hơn 10 điểm ở một số lát cắt dữ liệu.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="pass@k, pass^k" markdown>

## Thử tay: trung bình, pass@k hay pass^k?

Agent bất định, nên phải chạy mỗi tác vụ nhiều lần. Với *n* lần chạy, *c* lần đạt và *k* lần thử:

- **pass@k** (từ HumanEval, [Chen và cộng sự](https://arxiv.org/abs/2107.03374)): xác suất **ít nhất một** trong *k* lần đạt, ước lượng bằng 1 − C(n−c, k) / C(n, k). Ví dụ trên slide: 5 lần chạy, 2 lần đạt, *k* = 3. Trong C(5, 3) = 10 cách chọn 3 lần, chỉ một cách không có lần đạt nào, nên pass@3 = 1 − 1/10 = **90%**.
- **pass^k** (từ τ-bench, [Yao và cộng sự](https://arxiv.org/abs/2406.12045)): xác suất **cả** *k* lần đều đạt, ước lượng bằng C(c, k) / C(n, k). Ví dụ: 5 lần chạy, 3 lần đạt, *k* = 2: pass^2 = C(3, 2) / C(5, 2) = 3/10 = **30%**.

Vì sao không chỉ báo trung bình? Ví dụ trên slide có hai agent, mỗi agent làm 4 tác vụ, mỗi tác vụ chạy 4 lần; mỗi ô trong cảnh là một tác vụ, ghi số lần đạt. Agent A "tung đồng xu": tác vụ nào cũng đạt 2 trong 4 lần. Agent B làm được 2 tác vụ mọi lần và trượt 2 tác vụ mọi lần. Trung bình bằng nhau (50%), nhưng hành vi khác hẳn. Chọn chỉ số dưới cảnh.

Dùng chỉ số nào tùy cách agent được dùng:

- **pass@k** khi được thử lại và có một phép kiểm chọn lần thắng: viết code có test (sinh *k* bản vá, giữ bản qua test), nghiên cứu hay tìm kiếm (tìm đúng một lần là đủ).
- **pass^k** khi mỗi lần chạy đều tới tay người dùng hoặc làm thay đổi thế giới: chăm sóc khách hàng (mỗi khách chỉ có một lần), hay agent làm hành động thật như mua hàng, gửi email.

Dù dùng chỉ số nào, hãy báo cả *k* và số lần chạy *n*. Thiếu *k*, con số không có nghĩa.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="4" data-short="Tóm tắt" markdown>

## Tóm tắt

1. Khâu chấm quyết định điểm benchmark có nghĩa hay không: bộ chấm lệch thì điểm bị kéo xuống (âm tính giả) hoặc thổi lên (dương tính giả).
2. **Code** ở chỗ nào được, **LM** ở chỗ cần, **người** thì dùng có chọn lọc. Có thể gộp nhiều bộ chấm.
3. LM chấm đi qua ba giai đoạn: thay thước đo NLP (G-Eval), bắt chước sở thích của người (RLHF, MT-Bench, Prometheus), rồi chấm hành động (WebVoyager, Agent-as-a-Judge).
4. Giám khảo LM có thiên kiến **vị trí**, **độ dài** và **tự ưu ái**. Hãy đổi chỗ, kiểm soát độ dài, và kiểm tra giám khảo với một ít nhãn của người.
5. Agent bất định: báo **pass@k** hay **pass^k** tùy cách dùng, và luôn báo *k* cùng *n*.

**Tiếp theo:** Bài 14 · An toàn & guardrails sẽ có trong đợt này: agent làm việc thật thì rủi ro đổi thế nào, và phòng thủ ra sao? Xem [bản đồ khóa học](index.md).

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=J61-q-mk9y0" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/J61-q-mk9y0/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 15 — LLM-as-a-Judge: How to Grade AI Agents</strong><small>Stanford Online · John Yang · Tiếng Anh</small></span>
</a>
</div>

!!! note "Về số thứ tự bài giảng"
    Trên YouTube, video này mang tên "Lecture 13". Trang này theo số thứ tự trên slide của khóa (lecture15), vì bài giảng 10 là buổi khách mời về Terminal-Bench và bài giảng 14 là buổi trò chuyện với Andrew Ng. Slide ghi tên ba giảng viên: Diyi Yang, Michael Ryan và John Yang.

- Slide bài giảng (PDF, tiếng Anh): [lecture15.pdf](https://web.stanford.edu/class/cs329z/slides/lecture15.pdf)
- Bài đọc của khóa:
    - Grace và cộng sự — [Demystifying Evals for AI Agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) (Anthropic, 2026)
    - Zheng và cộng sự — [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) (NeurIPS 2023)
    - Ryan và cộng sự — [AutoMetrics: Approximate Human Judgements with Automatically Generated Evaluators](https://arxiv.org/abs/2512.17267) (ICLR 2026)
- Đọc thêm do khóa gợi ý:
    - Zhu và cộng sự — [AutoLibra: Agent Metric Induction from Open-Ended Human Feedback](https://openreview.net/forum?id=4BjGVZ7Bxn) (ICLR 2026)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="2">
<p class="mcq-q">1. Bài giảng khuyên kết hợp các loại bộ chấm thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Luôn dùng người, vì người là chuẩn vàng</span></label>
<label class="mcq-opt"><input type="radio"><span>Luôn dùng LM, vì LM vừa nhanh vừa tinh tế</span></label>
<label class="mcq-opt"><input type="radio"><span>Unit test bằng code ở chỗ nào được, LM ở chỗ cần, người thì dùng có chọn lọc</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ dùng code, vì code tin cậy nhất</span></label>
<p class="mcq-explain">Mỗi loại có điểm mạnh và yếu riêng. Có thể gộp chúng: tất cả phải đạt, cộng có trọng số, hoặc để người kiểm ngẫu nhiên LM.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">2. Trên SWE-bench, một bản vá qua các test F2P nhưng hỏng các test P2P không được đăng ký vẫn được chấm đạt. Đó là lỗi gì?</p>
<label class="mcq-opt"><input type="radio"><span>Dương tính giả: làm sai mà được chấm đạt, điểm bị thổi lên</span></label>
<label class="mcq-opt"><input type="radio"><span>Âm tính giả: làm đúng mà bị chấm trượt</span></label>
<label class="mcq-opt"><input type="radio"><span>Thiên kiến vị trí của giám khảo</span></label>
<label class="mcq-opt"><input type="radio"><span>Không phải lỗi, vì F2P là đủ</span></label>
<p class="mcq-explain">Chỗ nào test không phủ thì mặc nhiên tính là đạt; đó là tính "giản lược" của bộ chấm bằng code.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">3. G-Eval tính điểm cuối cùng thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Lấy điểm có xác suất cao nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Lấy trung bình các điểm 1–5, có trọng số theo xác suất LM gán cho từng điểm</span></label>
<label class="mcq-opt"><input type="radio"><span>Đếm số n-gram trùng với bản tóm tắt mẫu</span></label>
<label class="mcq-opt"><input type="radio"><span>Hỏi ba người chấm rồi lấy trung vị</span></label>
<p class="mcq-explain">Σ xác suất × điểm cho điểm liên tục: ví dụ trên slide là 2,59, trong khi điểm có xác suất cao nhất là 3.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">4. Trong ví dụ "vì sao trời xanh" cho em bé 10 tuổi, chấm điểm và so cặp cho kết quả thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Cả hai cách đều chọn A</span></label>
<label class="mcq-opt"><input type="radio"><span>Chấm điểm chọn B, so cặp hòa</span></label>
<label class="mcq-opt"><input type="radio"><span>Cả hai cách đều hòa</span></label>
<label class="mcq-opt"><input type="radio"><span>Chấm điểm cho cả hai 4/5 (hòa), so cặp chọn B</span></label>
<p class="mcq-explain">Đặt cạnh nhau, giám khảo tách được hai câu mà chấm riêng từng câu không tách được.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">5. Trên MT-Bench với prompt mặc định, Claude-v1 giữ nguyên kết quả sau khi đổi chỗ hai câu trả lời bao nhiêu phần trăm số lần?</p>
<label class="mcq-opt"><input type="radio"><span>65,0%</span></label>
<label class="mcq-opt"><input type="radio"><span>23,8%</span></label>
<label class="mcq-opt"><input type="radio"><span>75,0%</span></label>
<label class="mcq-opt"><input type="radio"><span>46,2%</span></label>
<p class="mcq-explain">Claude-v1 nhất quán 23,8% và chọn câu đứng đầu 75,0% số lần. GPT-4 nhất quán nhất, với 65,0%.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">6. Length-Controlled AlpacaEval xử lý thiên kiến độ dài thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Cắt mọi câu trả lời về cùng số token</span></label>
<label class="mcq-opt"><input type="radio"><span>Cấm mô hình trả lời dài quá một ngưỡng</span></label>
<label class="mcq-opt"><input type="radio"><span>Khớp hồi quy logistic (mô hình, độ dài, chỉ dẫn), rồi bỏ phần độ dài để đọc tỉ lệ thắng</span></label>
<label class="mcq-opt"><input type="radio"><span>Thay giám khảo LM bằng người</span></label>
<p class="mcq-explain">Câu hỏi phản thực tế "nếu dài bằng nhau thì sao?". Tương quan với Chatbot Arena tăng từ 0,94 lên 0,98, độ dễ bị lách giảm từ 26% xuống 10%.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">7. Một tác vụ chạy 5 lần, đạt 2 lần. pass@3 bằng bao nhiêu?</p>
<label class="mcq-opt"><input type="radio"><span>90%</span></label>
<label class="mcq-opt"><input type="radio"><span>40%</span></label>
<label class="mcq-opt"><input type="radio"><span>30%</span></label>
<label class="mcq-opt"><input type="radio"><span>10%</span></label>
<p class="mcq-explain">pass@3 = 1 − C(3, 3) / C(5, 3) = 1 − 1/10 = 90%: trong 10 cách chọn 3 lần, chỉ một cách không có lần đạt nào.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">8. Bạn đánh giá một agent chăm sóc khách hàng, mỗi khách chỉ được phục vụ một lần. Nên báo chỉ số nào?</p>
<label class="mcq-opt"><input type="radio"><span>pass@k với k lớn, vì thử lại giúp agent</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ cần tỉ lệ đạt trung bình</span></label>
<label class="mcq-opt"><input type="radio"><span>Lần chạy tốt nhất trong k lần</span></label>
<label class="mcq-opt"><input type="radio"><span>pass^k, kèm k và số lần chạy n</span></label>
<p class="mcq-explain">Khi mỗi lần chạy đều tới tay người dùng, cần biết agent có làm được mọi lần không. pass@k hợp khi được thử lại và có phép kiểm chọn lần thắng.</p>
</div>

</div>
