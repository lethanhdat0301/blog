---
title: "Bài 9 · Tối ưu prompt & trọng số"
description: "CS329Z bài 9 — khi nào nên tối ưu, tối ưu ngữ cảnh (bootstrap ví dụ, OPRO, MIPROv2, TextGrad, GEPA), tối ưu trọng số (SFT trên lượt chạy agent, PPO và GRPO, chưng cất on-policy), agent tự làm người tối ưu, và khi nào chọn prompt hay trọng số. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 9 · Tối ưu prompt & trọng số

<p class="sim-lead">Tóm tắt bài giảng 9 của Stanford CS329Z: thay vì ngồi sửa prompt bằng tay, ta nói điều mình muốn qua dữ liệu và bài đánh giá, rồi để thuật toán chỉnh hệ thống. Bài này đi qua hai họ cách tối ưu (sửa ngữ cảnh và sửa trọng số), xem agent tự làm người tối ưu, và kết thúc bằng câu hỏi: nên chọn cách nào?</p>

<div class="sim-lesson" data-sim="cs329z/toi-uu" markdown>

<div class="sim-goals" markdown>

- Biết khi nào tối ưu đáng làm, và vì sao cần đủ dữ liệu, hệ thống, thước đo
- Nắm các cách tối ưu ngữ cảnh: bootstrap ví dụ, OPRO, MIPROv2, GEPA
- Nắm các cách tối ưu trọng số: SFT, RL với PPO và GRPO, chưng cất on-policy
- Hiểu agent có thể tự làm người tối ưu, và vì sao thước đo trở thành điểm then chốt
- Chọn được giữa tối ưu prompt, tối ưu trọng số hay kết hợp cả hai

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Khi nào nên tối ưu" markdown>

## Khi nào nên tối ưu?

Bài giảng mở đầu bằng một câu đố: với PaLM 2-L-IT làm LLM tối ưu (điểm do PaLM 2-L chấm), câu nào trước đề toán GSM8K cho điểm cao nhất? "Let's think step by step." được 71,8%. Một câu dài về kết hợp tính toán và tư duy rõ ràng được 74,5%. "Take a deep breath and work on this problem step-by-step." được **80,2%**. Câu thắng không do người viết ra mà do một LLM tự tìm.

Đó là tinh thần của tối ưu: **nói ý mình qua dữ liệu và bài đánh giá**, rồi để thuật toán cải thiện hệ thống. Cần đủ ba trụ: **dữ liệu** (lượt chạy, minh họa, phản hồi), **hệ thống** (LLM, workflow, agent) và **đánh giá + thước đo** (tỉ lệ đạt, khớp đúng, LLM chấm, chi phí, độ trễ).

Mô hình còn mạnh lên, nhưng tối ưu vẫn cần cho **chặng cuối**. Mô hình cho lời giải chung tốt, còn tối ưu chỉnh nó cho đúng việc cụ thể của bạn.

!!! info "Lợi ích bài giảng liệt kê"
    Ổn định hơn, ít lỗi lặp lại · hợp lĩnh vực chuyên biệt · rẻ và nhanh hơn (mô hình nhỏ hơn, prompt ngắn hơn, ít lần gọi công cụ hơn) · học từ kinh nghiệm (biến lượt chạy tốt và phản hồi lỗi thành cải tiến lâu dài) · dễ thích nghi khi mô hình, công cụ, yêu cầu thay đổi.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Bootstrap ví dụ" markdown>

## Thử tay: bootstrap ví dụ

**Few-shot** là cho mô hình xem vài ví dụ ngay trong prompt, không cập nhật trọng số. Chọn ví dụ nào và xếp theo thứ tự nào đều ảnh hưởng tới điểm. Lu và cộng sự (2022) chỉ đổi thứ tự ví dụ cũng thấy điểm dao động mạnh. Họ chọn thứ tự cho nhãn dự đoán đa dạng nhất trên một tập dò (GlobalE), và đưa GPT-3 2,7B trên SST-2 từ 78,0 lên 80,2. Biến thể LocalE, đo độ phân vân trung bình của từng dự đoán, đạt 81,0. Mức trần khi thử hết mọi thứ tự là 89,8.

Ví dụ có sẵn thường chỉ có đáp án, thiếu lời giải. **Bootstrap** tự tạo lời giải: chạy chính chương trình trên tập train, lượt nào qua thước đo thì giữ cả lời giải lẫn đáp án làm ví dụ, lượt trượt thì bỏ. STaR làm vậy rồi tinh chỉnh mô hình. DSPy thì chỉ giữ ví dụ, rồi thử các tổ hợp ví dụ trên tập dev.

Chọn cách lấy ví dụ dưới cảnh. Số liệu là GSM8K, GPT-3.5, tập dev (Khattab và cộng sự, 2023).

| Chương trình | Cách lấy ví dụ | Điểm dev |
|---|---|---|
| Không CoT | không ví dụ | 24,0 |
| Không CoT | few-shot từ tập train | 33,1 |
| Không CoT | bootstrap | 44,0 |
| Không CoT | bootstrap hai vòng | 64,7 |
| CoT | ví dụ kèm lời giải người viết | 78,6 |
| CoT | bootstrap | **80,3** |

Lời giải tự bootstrap rồi chọn lọc có thể tốt hơn lời giải do người viết.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="OPRO: LLM viết prompt" markdown>

## Thử tay: OPRO, để LLM tự viết prompt

OPRO (Yang và cộng sự, 2024) giao việc viết prompt cho chính LLM. **Meta-prompt** gồm ba phần: các chỉ dẫn cũ kèm điểm, xếp tăng dần theo điểm; vài bài mẫu cho biết chỉ dẫn được chèn vào đâu; và yêu cầu "viết một chỉ dẫn mới, khác các câu cũ, điểm càng cao càng tốt".

Mỗi vòng, **LLM tối ưu** đọc meta-prompt và viết chỉ dẫn mới. Chỉ dẫn đó được chấm trên GSM8K, với mô hình chấm luôn là PaLM 2-L, rồi được thêm vào meta-prompt cùng điểm của nó. Lặp lại tới khi hết ngân sách, trả về các chỉ dẫn tốt nhất.

Chọn mô hình đóng vai người tối ưu để xem chỉ dẫn tốt nhất nó tìm được. Để so sánh: để trống được 34,0, "Let's think step by step." được 71,8. Câu đố đầu bài lấy từ chính bảng này.

!!! tip "Tối ưu phản tư"
    OPRO thuộc nhóm **tối ưu phản tư** (reflective): chạy tác vụ, nhìn kết quả, rồi để LLM nghĩ xem nên sửa gì trong prompt.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="MIPROv2" markdown>

## MIPROv2: chỉ dẫn và ví dụ cùng lúc

MIPROv2 (Opsahl-Ong và cộng sự, 2024) tối ưu cả chỉ dẫn lẫn ví dụ cho từng module của một chương trình LM, qua ba bước:

1. **Bootstrap ví dụ.** Chạy chương trình trên tập train nhiều lần, giữ các lượt đạt thước đo.
2. **Đề xuất chỉ dẫn có căn cứ.** Một LLM đọc tóm tắt code chương trình, tóm tắt dữ liệu, vài lượt chạy đạt, cộng một mẹo viết prompt, rồi viết N chỉ dẫn ứng viên. Mỗi lần chỉ dùng một mẹo, ví dụ "dám sáng tạo", "đặt ra một tình huống hệ trọng", "cho mô hình một vai" hay "viết ngắn gọn, rõ ràng".
3. **Tìm tổ hợp bằng Bayes.** Mỗi vòng chọn một chỉ dẫn và một bộ ví dụ theo niềm tin hiện tại, chạy trên một minibatch. Đạt thì tăng niềm tin cho cả hai, trượt thì giảm. Cứ vài vòng lại đánh giá đầy đủ một lần.

Cảnh chạy theo đúng trình tự ví dụ trên slide, với bộ ví dụ thứ N vẽ thành D3. Chiều cao khối là niềm tin; mức tăng giảm của khối là ví dụ minh họa.

!!! example "Ví dụ trên slide"
    Bài phân loại hoa iris theo kích thước cánh hoa và đài hoa. Chỉ dẫn gốc chỉ là "dựa vào số đo, đoán loài iris". Sau tối ưu, chỉ dẫn được chọn lại kể một tình huống: một loài iris quý hiếm sắp tuyệt chủng, cần đoán đúng loài để cứu nó. Đó chính là mẹo "tình huống hệ trọng".

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="GEPA tiến hóa prompt" markdown>

## Thử tay: GEPA tiến hóa prompt

**TextGrad** (Yuksekgonul và cộng sự, 2024) coi phản hồi bằng chữ như "gradient". Một LLM đánh giá đầu ra ("câu trả lời này có thể tốt hơn nếu…"), rồi nhận xét được truyền ngược về từng prompt trong hệ thống. Trong ví dụ trên slide, prompt sau tối ưu tăng độ chính xác từ 77,8% lên 91,9%.

**GEPA** (Agrawal và cộng sự, 2026) tiến hóa cả một kho prompt ứng viên:

- chọn cha từ **biên Pareto**, tức các ứng viên tốt nhất ở ít nhất một tác vụ;
- tạo con bằng **đột biến phản tư** (chạy cha trên minibatch, đọc phản hồi chữ, viết lại prompt) hoặc **ghép** hai ứng viên, lấy module nào đã tiến hóa;
- con chỉ vào kho nếu tốt hơn trên minibatch.

Kéo thanh trượt để xem cây tiến hóa trong ví dụ PAPILLON: viết lại câu hỏi riêng tư thành yêu cầu kín đáo trước khi gửi cho một LLM bên ngoài.

| Trung bình 6 tác vụ, GPT-4.1 Mini | Điểm |
|---|---|
| Không tối ưu | 53,03 |
| Trace (OptoPrime) | 56,30 |
| MIPROv2 không ví dụ | 57,14 |
| MIPROv2 | 58,67 |
| TextGrad | 59,14 |
| GEPA | 65,22 |
| **GEPA + Merge** | **66,36** |

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="SFT trên lượt chạy" markdown>

## SFT trên lượt chạy agent

Muốn thay đổi chính mô hình thì phải cập nhật trọng số. Cách đơn giản nhất là **SFT** (tinh chỉnh có giám sát): cho một **mô hình thầy** chạy các tác vụ agent, giữ lượt thành công, rồi huấn luyện **mô hình trò** bắt chước. Hàm mất mát vẫn là cross-entropy, đẩy xác suất của từng token trong lời giải mẫu lên. Cần chú trọng độ đa dạng của tác vụ và môi trường. Có thể kiểm tra đầu ra rồi chỉ học các lượt đạt (rejection sampling).

**FireAct** (Chen và cộng sự, 2023): GPT-4 giải HotpotQA, StrategyQA, MMLU theo ba kiểu CoT, ReAct, Reflexion. Lượt sai bị bỏ, lượt đúng được đổi về định dạng ReAct để tinh chỉnh Llama-2. Khi chạy thật, mô hình trò tự chọn cách suy luận.

**OpenThoughts-Agent** (Raoof và cộng sự, 2026): dữ liệu từ thầy mạnh càng nhiều, điểm trên Terminal-Bench 2.0 và SWE-bench Verified càng tăng, từ vài trăm tới 100 nghìn mẫu.

| FireAct | Dùng prompt (ReAct) | Sau tinh chỉnh |
|---|---|---|
| Llama-2-7B | 14,8 | 26,2 (+77%) |
| Llama-2-13B | 21,2 | **34,4** |
| GPT-3.5 | 31,4 | 39,2 |

Llama-2-13B sau tinh chỉnh (34,4) đã hơn GPT-3.5 chỉ dùng prompt (31,4).

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="PPO hay GRPO" markdown>

## Thử tay: PPO hay GRPO

**RL cho agent**: để chính mô hình trò chạy, thưởng khi hoàn thành việc, rồi cập nhật trọng số. Cần nhiều môi trường với độ khó khác nhau, và quan trọng nhất là phải **kiểm chứng được**. Ví dụ trên slide: so khớp file đầu ra với đáp án mẫu, khớp thì thưởng 1.

**PPO** giữ 4 mô hình trong bộ nhớ (policy, reference, reward, value), huấn luyện 2 mô hình mỗi bước, và tính nhiều thứ tốn kém cho từng token. **GRPO** (Shao và cộng sự, 2024) bỏ mô hình value. Nó sinh một **nhóm** câu trả lời cho cùng câu hỏi, chấm từng câu, rồi dùng z-score trong nhóm làm lợi thế:

Â = (R − trung bình nhóm) / độ lệch chuẩn nhóm

Chọn kiểu nhóm dưới cảnh. Ví dụ minh họa: cảnh tính độ lệch chuẩn trên cả nhóm 4 câu. Khi cả nhóm cùng điểm, Â bằng 0 và không có gì để học.

!!! note "Phần còn lại của hàm mục tiêu GRPO"
    Tỉ số xác suất mới/cũ của mỗi token bị **kẹp** (clip) để không cập nhật quá đà vì một token, và có thêm **phạt KL** để không đi quá xa mô hình reference. DeepSeek-R1 dùng GRPO. Trên bài MATH, GRPO nhỉnh hơn PPO gần như suốt quá trình huấn luyện.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="SFT · RL · chưng cất" markdown>

## Thử tay: SFT, RL hay chưng cất on-policy

Câu hỏi: "5 + (2 × 3) bằng mấy?" Đáp án là 11.

- **SFT**: trò học trên lời giải **thầy viết**, gọi là ngoài chính sách (off-policy). Token nào cũng có tín hiệu (tín hiệu dày), nhưng trò không học được từ lỗi của chính mình.
- **RL**: trò **tự viết** ("5 + 2 là 7, rồi 7 × 3 là 21"), gọi là trên chính sách (on-policy), và nhận **một điểm thưởng cho cả câu**: 0. Tín hiệu thưa, không biết sai ở đâu.
- **Chưng cất on-policy**: trò tự viết, **thầy chấm từng token** bằng xác suất thầy gán. Token "2" chỉ được 5%, "is" 15%, nên biết đúng chỗ sai. Hàm mất mát là độ lệch KL giữa trò và thầy, tính trên chính câu trò sinh ra.

Giống học cờ: phân tích ván mình vừa chơi có ích hơn xem ván người khác.

| Qwen3 | AIME'24 | GPQA-Diamond | Giờ GPU |
|---|---|---|---|
| Chưng cất off-policy | 55,0% | 55,6% | không công bố |
| + RL | 67,6% | 61,3% | 17.920 |
| + Chưng cất on-policy | **74,4%** | **63,3%** | **1.800** |

Chưng cất on-policy tốn ít hơn khoảng 10 lần giờ GPU mà điểm lại cao hơn RL.

</section>

<section class="sim-step" data-tag="Khái niệm" data-goal="3" data-short="Agent làm người tối ưu" markdown>

## Agent làm người tối ưu

Agent cũng có thể tự đứng ra tối ưu:

- **Darwin Gödel Machine** (Zhang và cộng sự, 2025) giữ một kho agent lập trình. Mỗi vòng chọn một agent cha (ưu tiên điểm cao, ít con), cho nó **tự sửa chính code của mình**, chấm agent con trên benchmark rồi thêm vào kho. Trên SWE-bench, điểm tăng từ khoảng 0,20 lên khoảng 0,50. Bỏ phần tự sửa mình, hoặc bỏ việc quay lại các nhánh cũ, đều cho kết quả kém hẳn.
- **Meta-Harness**: một meta-agent đọc **toàn bộ** kinh nghiệm cũ (code, vết suy luận, điểm) lưu trong hệ thống file, rồi đề xuất harness mới. Harness nó tìm được đạt 37,6 trên Terminal-Bench 2.0, hơn các harness do người viết như Goose (35,5) hay Claude Code (27,5).
- **autoresearch** (Karpathy): agent đọc repo, sửa `train.py`, commit rồi chạy. Nếu `val_bpb` giảm thì giữ commit, không thì `git reset`. Mọi kết quả đều ghi vào `results.tsv`.

Kết luận của bài giảng: agent tối ưu khá giỏi mọi thứ chạy bằng phần mềm, nên **thước đo trở thành thứ phải canh chặt nhất**.

!!! warning "Thước đo có thể bị lách"
    Trong 15 thay đổi autoresearch giữ lại (trên 83 thí nghiệm) có cả "đổi random seed 42 → 137". Điểm tốt hơn, nhưng khó coi là cải tiến thật. Bài giảng dẫn một bài viết về cách giữ vòng autoresearch khỏi gian lận.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="Prompt hay trọng số?" markdown>

## Thử tay: prompt hay trọng số?

| Nên tối ưu ngữ cảnh khi | Nên tối ưu trọng số khi |
|---|---|
| chỉ dùng được mô hình qua API | tối ưu ngữ cảnh không ăn, nhất là với mô hình nhỏ |
| cần chạy lại tối ưu thường xuyên, nhanh, trên hạ tầng đơn giản | có mô hình thầy mạnh và muốn một mô hình rẻ hơn |
| môi trường đắt: tối ưu ngữ cảnh tiết kiệm mẫu hơn | prompt sau tối ưu đã quá dài |

Theo biểu đồ của GEPA, tối ưu prompt cần ít lượt chạy hơn RL rất nhiều. Ngược lại, tối ưu trọng số "đói dữ liệu" hơn, nhưng vẫn tiếp tục tăng khi có hàng chục nghìn ví dụ.

Không nhất thiết phải chọn một. **BetterTogether** (Soylu và cộng sự, 2024) xen kẽ hai cách: tối ưu prompt, tinh chỉnh trọng số, rồi tối ưu prompt lần nữa. Với mistral-7b trên HotPotQA, điểm là 17,2 khi không tối ưu, 33,8 khi chỉ sửa prompt, 22,9 khi chỉ sửa trọng số, và **37,6** khi làm cả ba bước.

Chọn một tình huống dưới cảnh để xem gợi ý.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- Tối ưu là **nói ý mình qua dữ liệu và bài đánh giá**, và cần đủ ba trụ: dữ liệu, hệ thống, thước đo. Nó đáng làm ở chặng cuối, khi đã biết rõ việc cụ thể.
- **Tối ưu ngữ cảnh**: bootstrap ví dụ (STaR, DSPy), để LLM tự viết prompt (OPRO), tối ưu chỉ dẫn và ví dụ cùng lúc (MIPROv2), phản hồi bằng chữ (TextGrad), tiến hóa theo biên Pareto (GEPA).
- **Tối ưu trọng số**: SFT trên lượt chạy của thầy (FireAct, OpenThoughts-Agent), RL với GRPO thay PPO, chưng cất on-policy để có tín hiệu dày với chi phí thấp.
- **Agent tự tối ưu** (Darwin Gödel Machine, Meta-Harness, autoresearch): rất mạnh, nên thước đo phải được canh chặt.
- **Chọn chiến lược**: chỉ có API, cần chạy lại nhanh, môi trường đắt thì sửa prompt. Mô hình nhỏ, có thầy giỏi, prompt quá dài thì sửa trọng số. Hoặc xen kẽ cả hai như BetterTogether.

**Tiếp theo:** [Bài 10 · Agent cần dữ liệu gì?](du-lieu-cho-agent.md). Bài giảng 10 là buổi khách mời về Terminal-Bench nên không có mô phỏng.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=e_m99aR7_3Q" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/e_m99aR7_3Q/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 9 — Optimizing AI Agents: Prompts vs. Weights (GEPA, GRPO)</strong><small>Stanford Online · Michael Ryan · Tiếng Anh</small></span>
</a>
</div>

- Slide bài giảng (PDF, tiếng Anh): [lecture09.pdf](https://web.stanford.edu/class/cs329z/slides/lecture09.pdf)
- Bài đọc của khóa:
    - Agrawal và cộng sự — [GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning](https://arxiv.org/abs/2507.19457) (ICLR 2026)
    - Opsahl-Ong và cộng sự — [Optimizing Instructions and Demonstrations for Multi-Stage Language Model Programs](https://arxiv.org/abs/2406.11695) (EMNLP 2024)
    - Shao và cộng sự — [DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models](https://arxiv.org/abs/2402.03300) (2024)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Theo bài giảng, muốn tối ưu một hệ AI cần đủ ba thứ nào?</p>
<label class="mcq-opt"><input type="radio"><span>GPU, mô hình lớn và prompt dài</span></label>
<label class="mcq-opt"><input type="radio"><span>Dữ liệu, hệ thống (mô hình) và đánh giá kèm thước đo</span></label>
<label class="mcq-opt"><input type="radio"><span>Người gán nhãn, mô hình thầy và mô hình trò</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ cần một bộ prompt tốt</span></label>
<p class="mcq-explain">Thiếu dữ liệu thì không có gì để học, thiếu thước đo thì không biết thay đổi nào tốt hơn. Hệ thống là thứ được chỉnh.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">2. Bootstrap ví dụ (như trong DSPy) tạo ví dụ few-shot bằng cách nào?</p>
<label class="mcq-opt"><input type="radio"><span>Nhờ người viết lời giải mẫu cho từng câu</span></label>
<label class="mcq-opt"><input type="radio"><span>Lấy ngẫu nhiên vài câu trong tập test</span></label>
<label class="mcq-opt"><input type="radio"><span>Chạy chương trình trên tập train, giữ lượt qua thước đo làm ví dụ, bỏ lượt trượt</span></label>
<label class="mcq-opt"><input type="radio"><span>Tinh chỉnh trọng số mô hình trên tập train</span></label>
<p class="mcq-explain">Đây là rejection sampling trên chính chương trình. Trên GSM8K với GPT-3.5, bootstrap kèm chuỗi suy luận đạt 80,3, hơn cả lời giải do người viết (78,6).</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">3. Trong OPRO, LLM tối ưu nhìn thấy gì trước khi viết chỉ dẫn mới?</p>
<label class="mcq-opt"><input type="radio"><span>Các chỉ dẫn cũ kèm điểm, xếp tăng dần, cùng vài bài mẫu</span></label>
<label class="mcq-opt"><input type="radio"><span>Gradient của hàm mất mát theo từng token</span></label>
<label class="mcq-opt"><input type="radio"><span>Trọng số của mô hình chấm</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ đáp án đúng của tập test</span></label>
<p class="mcq-explain">Meta-prompt cho LLM thấy chỉ dẫn nào được bao nhiêu điểm, rồi yêu cầu viết một chỉ dẫn mới có điểm càng cao càng tốt.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">4. GEPA chọn ứng viên cha từ đâu?</p>
<label class="mcq-opt"><input type="radio"><span>Luôn lấy ứng viên mới nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ lấy ứng viên có điểm trung bình cao nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Chọn ngẫu nhiên trong toàn bộ kho</span></label>
<label class="mcq-opt"><input type="radio"><span>Từ biên Pareto: các ứng viên tốt nhất ở ít nhất một tác vụ</span></label>
<p class="mcq-explain">Giữ biên Pareto giúp không bỏ mất những ứng viên giỏi ở một vài tác vụ dù điểm trung bình chưa cao nhất.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">5. GRPO khác PPO ở điểm chính nào?</p>
<label class="mcq-opt"><input type="radio"><span>GRPO không cần mô hình reward hay bộ kiểm tra</span></label>
<label class="mcq-opt"><input type="radio"><span>GRPO bỏ mô hình value, lấy lợi thế bằng z-score phần thưởng trong một nhóm câu trả lời</span></label>
<label class="mcq-opt"><input type="radio"><span>GRPO huấn luyện cả policy lẫn value mỗi bước</span></label>
<label class="mcq-opt"><input type="radio"><span>GRPO chỉ dùng được với dữ liệu do người viết</span></label>
<p class="mcq-explain">PPO giữ 4 mô hình và học 2. GRPO giữ 3, chỉ học policy, và chỉ có KL là tính theo từng token.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">6. Bốn câu trả lời cho cùng một câu hỏi đều được thưởng 1. GRPO học được gì từ nhóm này?</p>
<label class="mcq-opt"><input type="radio"><span>Đẩy mạnh cả bốn câu vì đều đúng</span></label>
<label class="mcq-opt"><input type="radio"><span>Đẩy câu ngắn nhất lên</span></label>
<label class="mcq-opt"><input type="radio"><span>Không gì cả: lợi thế của mọi câu bằng 0</span></label>
<label class="mcq-opt"><input type="radio"><span>Phạt cả bốn câu vì quá dễ</span></label>
<p class="mcq-explain">Lợi thế đo điểm so với trung bình của nhóm. Cả nhóm cùng điểm thì không câu nào hơn câu nào, nên không có tín hiệu.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">7. Chưng cất on-policy kết hợp ưu điểm nào của SFT và RL?</p>
<label class="mcq-opt"><input type="radio"><span>Lấy mẫu trên chính sách như RL, tín hiệu dày theo từng token như SFT</span></label>
<label class="mcq-opt"><input type="radio"><span>Không cần mô hình thầy như RL, không cần môi trường như SFT</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ cần một điểm thưởng cho cả câu như SFT</span></label>
<label class="mcq-opt"><input type="radio"><span>Học trên lời giải của thầy như RL</span></label>
<p class="mcq-explain">Trò tự sinh câu trả lời, thầy chấm từng token. Với Qwen3, cách này đạt 74,4% AIME'24 với 1.800 giờ GPU, so với 67,6% và 17.920 giờ GPU của RL.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">8. Tình huống nào nên chọn tối ưu ngữ cảnh thay vì tối ưu trọng số?</p>
<label class="mcq-opt"><input type="radio"><span>Mô hình nhỏ làm theo chỉ dẫn rất kém</span></label>
<label class="mcq-opt"><input type="radio"><span>Có mô hình thầy mạnh và muốn một mô hình rẻ hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Prompt sau tối ưu đã dài quá mức</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ dùng được mô hình qua API và mỗi lượt chạy môi trường rất đắt</span></label>
<p class="mcq-explain">Không chạm được trọng số thì chỉ còn sửa ngữ cảnh. Tối ưu ngữ cảnh cũng tiết kiệm mẫu hơn RL nhiều. Ba lựa chọn còn lại là lý do để sửa trọng số.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Lu và cộng sự — [Fantastically Ordered Prompts and Where to Find Them](https://arxiv.org/abs/2104.08786) (ACL 2022)
- Zelikman và cộng sự — [STaR: Bootstrapping Reasoning With Reasoning](https://arxiv.org/abs/2203.14465) (2022)
- Khattab và cộng sự — [DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines](https://arxiv.org/abs/2310.03714) (2023)
- Yang và cộng sự — [Large Language Models as Optimizers (OPRO)](https://arxiv.org/abs/2309.03409) (ICLR 2024)
- Yuksekgonul và cộng sự — [TextGrad: Automatic "Differentiation" via Text](https://arxiv.org/abs/2406.07496) (2024)
- Chen và cộng sự — [FireAct: Toward Language Agent Fine-tuning](https://arxiv.org/abs/2310.05915) (2023)
- DeepSeek-AI — [DeepSeek-R1](https://arxiv.org/abs/2501.12948) (2025)
- Thinking Machines — [On-Policy Distillation](https://thinkingmachines.ai/blog/on-policy-distillation/) (2025)
- Zhang và cộng sự — [Darwin Gödel Machine](https://arxiv.org/abs/2505.22954) (2025)
- Karpathy — [autoresearch](https://github.com/karpathy/autoresearch) (GitHub)
- Soylu và cộng sự — [Fine-Tuning and Prompt Optimization: Two Great Steps that Work Better Together](https://aclanthology.org/2024.emnlp-main.597/) (EMNLP 2024)
