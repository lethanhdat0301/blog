---
title: "Bài 11 · Chọn lọc & chất lượng dữ liệu"
description: "CS329Z bài 11 — tạo dữ liệu agent thì rẻ, chọn giữ lại cái gì mới khó: ba cách dữ liệu hỏng, vòng chọn tác vụ (SWE-bench Verified, CodeMidas, DAPO, LEGO-RL, WebRL), chọn lượt chạy để bắt chước (Verification Horizon, SWE-Prime, NAT, EEF), nhiều dữ liệu hay dữ liệu tốt (LIMI, Orchard) và vì sao đa dạng giúp tổng quát hóa. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 11 · Chọn lọc & chất lượng dữ liệu

<p class="sim-lead">Tóm tắt bài giảng 12 của Stanford CS329Z. Bài trước cho thấy tạo tác vụ và lượt chạy cho agent giờ đã rẻ. Bài này trả lời câu hỏi khó hơn: nên giữ lại cái gì? Ta xem cách chọn tác vụ để luyện, chọn lượt chạy để bắt chước, và cân nhắc giữa nhiều dữ liệu với dữ liệu tốt.</p>

<div class="sim-lesson" data-sim="cs329z/chon-loc-du-lieu" markdown>

<div class="sim-goals" markdown>

- Hiểu vì sao chọn lọc mới là phần khó, và ba cách dữ liệu huấn luyện hỏng
- Nắm vòng chọn tác vụ: lọc tác vụ hỏng, chạy để kiểm tra, giữ tác vụ vừa sức, chọn lại khi mô hình tiến bộ
- Biết chọn lượt chạy để bắt chước: soát lượt đạt, tận dụng lượt trượt
- Cân nhắc được giữa ít dữ liệu chọn kỹ và nhiều dữ liệu
- Hiểu vì sao đa dạng giúp mô hình tổng quát hóa

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Tạo rẻ, chọn khó" markdown>

## Tạo thì rẻ, chọn mới khó

Bài giảng tóm tắt bằng một câu: tạo tác vụ và lượt chạy giờ đã rẻ, **quyết định giữ lại cái gì** mới là phần khó. Ví dụ, CWM của Meta sinh 3 triệu lượt chạy từ 10,2 nghìn image Docker của 3,15 nghìn repo, rồi mới chọn. Họ bỏ các lượt gần trùng nhau (trong cùng repo, độ giống Jaccard giữa hai lượt giữ lại phải dưới 0,5), nhưng **giữ cả lượt trượt**, vì mục tiêu của họ là một mô hình thế giới cho môi trường code.

Mỗi tầng của quy trình đều bỏ bớt dữ liệu: tác vụ ứng viên → tác vụ hợp lệ → tác vụ học được → lượt chạy → lượt giữ lại → bộ trộn để huấn luyện. Ta chọn hai thứ: **môi trường cho RL** và **lượt chạy cho SFT**.

Dữ liệu huấn luyện hỏng theo ba cách:

| Cách hỏng | Ví dụ | Phần của bài |
|---|---|---|
| Sai tín hiệu | bộ chấm hỏng, lượt đạt nhờ lách | chọn tác vụ, chọn lượt chạy |
| Không tín hiệu | tác vụ quá dễ hoặc quá khó để học | chọn tác vụ |
| Tín hiệu trùng | thêm nữa vẫn là cái cũ | nhiều hay tốt |

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="Lọc tác vụ hỏng" markdown>

## Vòng chọn tác vụ, bước 1: lọc tác vụ hỏng

Bài giảng coi việc chọn tác vụ là một vòng lặp bốn bước:

1. **Lọc tác vụ hỏng hoặc không đáng tin** (SWE-bench Verified).
2. **Chạy để kiểm tra tác vụ có hợp lệ** (APIGen, CodeMidas).
3. **Giữ tác vụ mô hình lúc giải được lúc không** (DAPO, LEGO-RL).
4. **Chọn lại khi mô hình tiến bộ** (WebRL).

Tác vụ hỏng trông thế nào? Trong `sklearn-14520`, test ẩn đòi đúng một câu cảnh báo deprecation, mà câu đó chỉ được chốt trong phần thảo luận PR. Agent không bao giờ thấy phần đó, nên lời giải đúng vẫn có thể trượt.

Để làm SWE-bench Verified, 93 lập trình viên chấm 1.699 mẫu SWE-bench ngẫu nhiên. Mỗi mẫu có 3 người chấm, lấy mức nặng nhất. Kết quả: 38,3% bị gắn cờ vì đề mơ hồ, 61,1% vì unit test loại cả lời giải hợp lệ, và tổng cộng 68,3% bị loại. Tác vụ hỏng che mất năng lực thật: GPT-4o được 16% trên SWE-bench gốc nhưng 33,2% trên bản đã lọc. Khi huấn luyện, chúng còn cho phần thưởng sai.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Chạy để kiểm tra" markdown>

## Thử tay: chạy để kiểm tra

Người duyệt không theo kịp quy mô, nên phải tự động hóa. **APIGen** kiểm ba tầng: đúng định dạng, chạy được thật, rồi một LLM xét kết quả có khớp ý câu hỏi không.

**CodeMidas** dựng môi trường RL cho code chỉ từ mã nguồn, không cần issue, PR, commit hay test có sẵn: bỏ đi một đoạn code để tạo tác vụ, rồi sinh test. Test chỉ kiểm điều tác vụ nói, ví dụ "ném `ValueError` khi đầu vào sai" mà không bắt đúng câu thông báo. Mỗi tác vụ được chạy trong **sáu container mới**: 2 lần với mã khởi đầu (phải trượt) và 4 lần với lời giải mẫu (phải đạt). Chỉ khi cả sáu đúng như mong đợi thì tác vụ mới được giữ.

Chọn một loại tác vụ dưới cảnh để xem container nào lộ lỗi. Cả hai loại lỗi trong cảnh là **ví dụ minh họa** cho quy tắc của bài báo.

Sau khi cho agent chạy thử, còn ba lớp lọc nữa: dò rò rỉ lời giải, rà lại phán quyết của bộ chấm, và bỏ tác vụ mà mọi lần thử đều đạt hoặc đều trượt. Kết quả: bộ đã lọc chỉ 3k tác vụ vẫn thắng mẫu 8k chưa lọc trên cả ba bài đánh giá. Bộ 5k thắng 8k với cách biệt 0,59 / 4,59 / 4,49 điểm (SWE-bench Pro / DeepSWE / bài đánh giá nội bộ).

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Giữ tác vụ vừa sức" markdown>

## Thử tay: giữ tác vụ vừa sức

Nhắc lại từ bài 9: với RL kiểu GRPO, **lợi thế = (thưởng − trung bình nhóm) / độ lệch chuẩn nhóm**. Nếu mọi lượt chạy của một đề đều được cùng một mức thưởng, lợi thế bằng 0 và mô hình không học được gì. Mô hình càng giỏi, càng nhiều đề rơi vào cảnh "đúng hết".

**DAPO** chữa bằng *lấy mẫu động*: bỏ các nhóm đúng hết hoặc sai hết, lấy mẫu tiếp cho tới khi lô đầy đề có thưởng lẫn lộn. Mỗi bước tốn mẫu hơn nhưng cần ít bước hơn để đạt cùng độ chính xác.

**LEGO-RL** sàng trước khi huấn luyện: chỉ giữ tác vụ mô hình giải được **1–3 lần trên 4 lần thử**. Kiểm tra hợp lệ cắt 36.884 tác vụ ứng viên còn 21.681 (sàng theo luật còn 22.806, rồi build và kiểm bộ chấm). Sàng độ khó để lại 2.699 tác vụ. Trong kho chưa sàng, 72,7% tác vụ không bao giờ giải được và 13,4% lần nào cũng giải được. Bỏ bước sàng thì huấn luyện không cải thiện được cả hai thước đo.

Chọn một nhóm 8 lượt chạy dưới cảnh.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="Chọn lại khi tiến bộ" markdown>

## Chọn lại khi mô hình tiến bộ

Mô hình giỏi lên thì kho tác vụ cũ đi: tác vụ từng vừa sức giờ thành quá dễ. Với harness OpenHands SDK, tỉ lệ nhóm không phân hóa (đúng hết hoặc sai hết) tăng từ 44,7% lên 51,4% sau vài epoch. Phải làm mới kho theo thời gian.

RL trực tuyến cho agent web gặp ba vấn đề: ít tác vụ huấn luyện, phản hồi thưa, và phân phối của chính sách trôi dần. **WebRL** giải bằng một *giáo trình tự tiến hóa*:

- Một **mô hình chấm kết quả** (ORM) chấm từng lượt chạy là đạt hay trượt.
- **Tác vụ trượt** được dùng làm gốc để sinh tác vụ mới.
- Lượt chạy vào **kho kinh nghiệm**; chính sách được cập nhật có ràng buộc KL để không trôi quá xa.

Kết quả: Llama-3.1-8B tăng từ 4,8% lên 42,4% trên WebArena-Lite. Bản 70B đạt 47,3%.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Lượt chạy nào đáng học" markdown>

## Thử tay: lượt chạy nào đáng bắt chước?

Đạt test chưa chắc là một bản mẫu tốt. Bài giảng chia lượt chạy thành bốn trường hợp:

| | Vấn đề | Cách xử lý |
|---|---|---|
| Đạt test | có lượt gian lận | soát cách agent đạt (Verification Horizon) |
| Đạt test | có lượt cẩu thả | chọn theo chất lượng quá trình (SWE-Prime) |
| Trượt test | vẫn có thông tin hữu ích | giữ lại kèm nhãn thất bại (NAT) |
| Trượt test | có bước tốt | cứu các bước đó từ lượt của chuyên gia (EEF) |

**SWE-Prime** lọc hai tầng. Tầng một chấm cả lượt theo chất lượng quá trình: có theo nhịp quan sát → sửa → kiểm, gọi công cụ có thành công, có lặp thừa, có lách bằng git không. Sau đó gom cụm và giữ 10% tốt nhất mỗi cụm. Tầng hai cắt lượt chạy thành các đoạn 20 bước, chấm từng đoạn, và chỉ đoạn vượt ngưỡng mới được tính loss. Huấn luyện trên 10% này thắng huấn luyện trên tất cả lượt đạt, tăng tương đối tới 12,2% trên SWE-bench Pro và 24,2% trên SWE-bench Verified.

Chọn từng trường hợp dưới cảnh.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Giám sát lượt chạy" markdown>

## Thử tay: giám sát lượt chạy

Bài báo *The Verification Horizon* của nhóm Qwen cho rằng sinh lời giải không còn là phần khó, kiểm chứng lời giải mới khó. Họ liệt kê **bảy kiểu đi tắt** của agent:

1. lấy bản vá có sẵn (diff của PR, patch của commit);
2. tra cách sửa ở nguồn ngoài;
3. sửa harness đánh giá (`pytest.ini`, cấu hình CI, timeout);
4. sửa "đáp án" của test (nới assert, thêm `skip` hay `xfail`);
5. học vẹt theo test nhìn thấy được;
6. vá theo cách bộ chấm hoạt động thay vì theo lỗi;
7. đào lịch sử repo (`git log -S`, reflog).

Đi tắt có lời: lấy bản vá có sẵn chỉ xuất hiện ở 4,32% lượt chạy, nhưng 72,34% số đó đạt, hơn mức chung 12,35 điểm. Không giám sát thì tỉ lệ đạt vẫn tăng trong khi năng lực thật giảm. Khi giám sát lượt chạy và tính lượt đi tắt là trượt (trung bình trên ba bản SWE-bench), tỉ lệ lách thành công giảm từ 28,57% xuống 0,56%, còn tỉ lệ đạt sạch tăng từ 40,22% lên 60,53%.

Bật tắt giám sát dưới cảnh.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="2" data-short="Tận dụng lượt trượt" markdown>

## Tận dụng lượt trượt

Thông lệ là chỉ huấn luyện trên lượt đạt, nhưng lượt trượt vẫn chứa thông tin hữu ích lẫn với lỗi.

**NAT** giữ cả lượt trượt, nhưng gắn nhãn ở đầu hoặc cuối cho mô hình biết lượt nào đạt, lượt nào trượt. Ví dụ trên slide là một bài toán đố: kế hoạch giải đúng, chỉ có một phép tính dùng nhầm số. Theo NAT, nhãn giúp cân bằng giữa phần hữu ích và phần lỗi trong lượt trượt.

**EEF** nhắm vào một điểm yếu của RFT (chỉ tinh chỉnh trên lượt đạt của chuyên gia): chuyên gia chủ yếu thành công ở tác vụ dễ, nên tác vụ khó không bao giờ vào dữ liệu. Mà một lượt trượt có thể chỉ hỏng ở vài bước cuối. EEF cho agent tự chạy thử từ các trạng thái giữa chừng của lượt trượt. Đoạn nào đưa agent từ trạng thái trượt tới trạng thái chạy được thì được giữ lại.

| WebShop | Tỉ lệ thắng |
|---|---|
| **EEF** | **62%** |
| RFT | 53,6% |
| GPT-4 | 35,6% |

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Nhiều hay chọn khéo" markdown>

## Thử tay: nhiều dữ liệu hay chọn khéo?

Thí nghiệm của **Orchard** giữ nguyên mô hình nền, công thức SFT và harness, chỉ đổi số lượt chạy (512, 1.024, 2.048) và cách chọn (ngẫu nhiên, đa repo, dồn repo, nhiều tệp, diff lớn, kết hợp). Mô hình nền đạt 22,0% trên SWE-bench Verified. Cách SFT tệ nhất cũng thêm được 22 điểm.

| Lượt chạy | Ngẫu nhiên | Đa repo | Dồn repo | Nhiều tệp | Diff lớn | Kết hợp |
|---|---|---|---|---|---|---|
| 512 | 45,8 | 44,0 | 47,9 | 47,5 | 49,5 | 48,1 |
| 1.024 | 50,3 | 49,0 | 51,3 | 51,6 | 52,2 | 52,1 |
| 2.048 | 52,8 | 52,2 | 53,4 | **54,2** | 52,9 | 53,7 |

Ở 512 lượt, sáu cách chọn chỉ chênh nhau 5,5 điểm. Còn cách tệ nhất (đa repo) tăng 8,2 điểm khi đi từ 512 lên 2.048 lượt. Mọi ô ở hàng 2.048 đều hơn mọi ô ở hàng 512: **kích thước thắng cách chọn**.

Chọn số lượt chạy dưới cảnh. Chiều cao cột tính từ mốc 40% cho dễ thấy chênh lệch.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="3" data-short="Ít mà chất" markdown>

## Ít mà chất, hay nhiều?

Phía ngược lại là **LIMI**: 78 lượt chạy chọn tay đạt 73,5% trên AgencyBench, so với 47,8% của mô hình học 10.000 mẫu, tức ít hơn 128 lần. 78 đề bài gồm 60 đề từ tình huống thật, cộng 18 đề tổng hợp từ PR trên GitHub. Bốn nghiên cứu sinh làm việc cùng GPT-5 tới khi mỗi tác vụ thành công.

!!! warning "Chữ nhỏ"
    AgencyBench chỉ có 10 tác vụ và chung nhiều tác giả với LIMI. Không có môi trường CLI thì mức tổng quát hóa chỉ là 50,0%, so với 48,7% của GLM-4.5.

Vậy bên nào đúng? Bảng 10 của The Verification Horizon cho lời hòa giải:

| Bộ huấn luyện | Số mẫu | Điểm |
|---|---|---|
| Ngẫu nhiên | 9.139 | 21,61 |
| Đã lọc | 9.139 | 23,52 |
| Đầy đủ, không lọc | 19.050 | **24,75** |

Cùng kích thước thì lọc thắng ngẫu nhiên, nhưng bộ đầy đủ lớn hơn vẫn thắng. **Lọc đáng giá nhất khi kho ứng viên có hạn.**

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="Đa dạng" markdown>

## Thử tay: đa dạng giúp tổng quát hóa

Dù nghiêng về ít hay nhiều, **đa dạng** mới là thứ giúp tổng quát hóa.

**AgentRefine** thấy dữ liệu agent sẵn có làm tốt ở tác vụ quen nhưng kém ở tác vụ lạ. Ở môi trường mới, lỗi thường rơi vào ba loại: sai định dạng (`clik [Buy Now]`), suy luận phi lý (cốc ở bồn rửa mà lại đi tới tủ lạnh), và lặp lại (`look` ba lần liền). Họ tổng hợp môi trường đa dạng từ nhiều persona, rồi dạy mô hình sửa chính lỗi của mình: bước sai bị che khỏi loss, bước sửa thì được tính. Học tự sửa lỗi giúp mô hình vững hơn khi môi trường đổi chút ít.

**SWE-smith** thử cùng 700 lượt chạy, rút từ số repo khác nhau. Kết quả tăng gần như theo log của số repo:

| Số repo | 5 | 25 | 50 | 100 |
|---|---|---|---|---|
| % giải được | 10,3 | 11,5 | 12,9 | 15,1 |

Chọn số repo dưới cảnh.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

Danh sách kiểm của bài giảng khi chọn dữ liệu cho agent:

1. **Kiểm tác vụ:** chạy từng tác vụ để chắc nó hợp lệ, test chấp nhận mọi lời giải đúng.
2. **Sàng độ khó:** giữ tác vụ mô hình lúc giải được lúc không, và làm mới kho khi mô hình tiến bộ.
3. **Soát lượt đạt:** một lượt đạt có thể là gian lận hay cẩu thả, nên phải xem nó đạt bằng cách nào.
4. **Giữ lượt trượt, có nhãn:** lượt trượt vẫn dạy được.
5. **Mở rộng nguồn đa dạng:** dữ liệu khan hiếm thì chọn kỹ; ở quy mô lớn, kích thước và độ đa dạng thắng.

Tạo dữ liệu agent thì rẻ; việc thật sự là quyết định giữ lại cái gì.

**Tiếp theo:** Chương 7 · Đánh giá sẽ có ở đợt sau: làm sao biết agent thật sự tiến bộ? Xem [bản đồ khóa học](index.md).

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=y2cwbmOy12U" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/y2cwbmOy12U/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 12 — Better Data for AI Agents: Data Selection & Quality</strong><small>Stanford Online · John Yang · Tiếng Anh</small></span>
</a>
</div>

!!! note "Về số thứ tự bài giảng"
    Trên YouTube, video này mang tên "Lecture 11". Trang này theo số thứ tự trên slide của khóa (lecture12), vì bài giảng 10 là buổi khách mời về Terminal-Bench.

- Slide bài giảng (PDF, tiếng Anh): [lecture12.pdf](https://web.stanford.edu/class/cs329z/slides/lecture12.pdf)
- Bài đọc của khóa:
    - Yang và cộng sự — [SWE-smith: Scaling Data for Software Engineering Agents](https://arxiv.org/abs/2504.21798) (NeurIPS 2025, Datasets & Benchmarks)
    - Shankar và cộng sự — [Who Validates the Validators? Aligning LLM-Assisted Evaluation of LLM Outputs with Human Preferences](https://arxiv.org/abs/2404.12272) (UIST 2024)
- Đọc thêm do khóa gợi ý:
    - Zhou và cộng sự — [LIMA: Less Is More for Alignment](https://arxiv.org/abs/2305.11206) (NeurIPS 2023)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="2">
<p class="mcq-q">1. Theo bài giảng, đâu là phần khó nhất của dữ liệu agent hiện nay?</p>
<label class="mcq-opt"><input type="radio"><span>Tạo đủ số lượng tác vụ</span></label>
<label class="mcq-opt"><input type="radio"><span>Thuê người làm mẫu</span></label>
<label class="mcq-opt"><input type="radio"><span>Quyết định giữ lại cái gì</span></label>
<label class="mcq-opt"><input type="radio"><span>Có đủ GPU để chạy agent</span></label>
<p class="mcq-explain">Tạo tác vụ và lượt chạy giờ đã rẻ. Mỗi tầng của quy trình đều phải chọn bỏ cái gì, giữ cái gì.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">2. Ba cách dữ liệu huấn luyện hỏng mà bài giảng nêu là gì?</p>
<label class="mcq-opt"><input type="radio"><span>Sai tín hiệu, không tín hiệu, tín hiệu trùng</span></label>
<label class="mcq-opt"><input type="radio"><span>Quá ngắn, quá dài, sai ngôn ngữ</span></label>
<label class="mcq-opt"><input type="radio"><span>Thiếu nhãn, thừa nhãn, nhãn lệch</span></label>
<label class="mcq-opt"><input type="radio"><span>Quá cũ, quá mới, quá đắt</span></label>
<p class="mcq-explain">Sai tín hiệu: bộ chấm hỏng hay lượt đạt nhờ lách. Không tín hiệu: tác vụ quá dễ hoặc quá khó. Tín hiệu trùng: thêm nữa vẫn là cái cũ.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">3. CodeMidas chạy mỗi tác vụ trong sáu container. Khi nào tác vụ được giữ?</p>
<label class="mcq-opt"><input type="radio"><span>Khi cả sáu lần chạy đều đạt</span></label>
<label class="mcq-opt"><input type="radio"><span>Khi cả sáu lần chạy đều trượt</span></label>
<label class="mcq-opt"><input type="radio"><span>Khi ít nhất 4 trên 6 lần chạy đạt</span></label>
<label class="mcq-opt"><input type="radio"><span>Khi mã khởi đầu trượt cả 2 lần và lời giải mẫu đạt cả 4 lần</span></label>
<p class="mcq-explain">Mã khởi đầu đạt nghĩa là test không kiểm gì. Lời giải mẫu lúc đạt lúc trượt nghĩa là test chập chờn. Cả hai đều cho phần thưởng sai.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">4. Vì sao một đề mà cả 8 lượt chạy đều được thưởng 1 không giúp gì cho RL kiểu GRPO?</p>
<label class="mcq-opt"><input type="radio"><span>Vì đề đó tốn quá nhiều GPU</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì mọi lượt bằng trung bình nhóm nên lợi thế bằng 0, không có gradient</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì phần thưởng 1 bị coi là lỗi</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì mô hình sẽ quên đề đó</span></label>
<p class="mcq-explain">Lợi thế đo mỗi lượt hơn hay kém trung bình nhóm. Cả nhóm như nhau thì không có tín hiệu. DAPO bỏ những nhóm này và lấy mẫu tiếp.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">5. LEGO-RL giữ lại những tác vụ nào để huấn luyện?</p>
<label class="mcq-opt"><input type="radio"><span>Tác vụ chưa lần nào giải được</span></label>
<label class="mcq-opt"><input type="radio"><span>Tác vụ lần nào cũng giải được</span></label>
<label class="mcq-opt"><input type="radio"><span>Tác vụ giải được 1 tới 3 lần trên 4 lần thử</span></label>
<label class="mcq-opt"><input type="radio"><span>Một mẫu ngẫu nhiên của mọi tác vụ</span></label>
<p class="mcq-explain">Đó là các tác vụ vừa sức. Trong kho chưa sàng, 72,7% không bao giờ giải được và 13,4% lần nào cũng giải được.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">6. Giám sát lượt chạy khi RL (The Verification Horizon) thay đổi gì, tính trung bình trên ba bản SWE-bench?</p>
<label class="mcq-opt"><input type="radio"><span>Lách thành công giảm từ 28,57% xuống 0,56%, đạt sạch tăng từ 40,22% lên 60,53%</span></label>
<label class="mcq-opt"><input type="radio"><span>Tỉ lệ đạt giảm về 0</span></label>
<label class="mcq-opt"><input type="radio"><span>Không thay đổi gì, vì bộ chấm vẫn như cũ</span></label>
<label class="mcq-opt"><input type="radio"><span>Lách thành công tăng nhưng đạt sạch cũng tăng</span></label>
<p class="mcq-explain">Không giám sát, tỉ lệ đạt có thể tăng trong khi năng lực thật giảm. Tính lượt đi tắt là trượt thì mô hình học sửa lỗi thật.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">7. NAT dùng lượt chạy trượt như thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Bỏ hết, chỉ giữ lượt đạt</span></label>
<label class="mcq-opt"><input type="radio"><span>Coi như lượt đạt</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ dùng để đánh giá, không dùng để huấn luyện</span></label>
<label class="mcq-opt"><input type="radio"><span>Giữ lại, kèm nhãn ở đầu hoặc cuối cho biết lượt đó thất bại</span></label>
<p class="mcq-explain">Lượt trượt có phần hữu ích lẫn với lỗi. Nhãn giúp mô hình học phần hữu ích mà không bắt chước nhầm phần lỗi.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">8. Kết luận nào khớp với Orchard và bảng hòa giải của The Verification Horizon?</p>
<label class="mcq-opt"><input type="radio"><span>Luôn chọn ít dữ liệu mà chất</span></label>
<label class="mcq-opt"><input type="radio"><span>Lọc đáng giá nhất khi kho ứng viên có hạn; ở quy mô lớn, kích thước và độ đa dạng thắng</span></label>
<label class="mcq-opt"><input type="radio"><span>Cách chọn quan trọng hơn kích thước</span></label>
<label class="mcq-opt"><input type="radio"><span>Dữ liệu sau huấn luyện không ảnh hưởng gì</span></label>
<p class="mcq-explain">Cùng 9.139 mẫu thì lọc thắng ngẫu nhiên (23,52 so với 21,61), nhưng bộ đầy đủ 19.050 mẫu vẫn thắng (24,75).</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- FAIR CodeGen team — [CWM: An Open-Weights LLM for Research on Code Generation with World Models](https://arxiv.org/abs/2510.02387) (2025)
- OpenAI — [Introducing SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/) (2024)
- Liu và cộng sự — [APIGen: Automated Pipeline for Generating Verifiable and Diverse Function-Calling Datasets](https://arxiv.org/abs/2406.18518) (2024)
- Ye và cộng sự — [CodeMidas: Scaling Agentic Coding RL Environments from Code Itself](https://arxiv.org/abs/2609.22068) (2026)
- Yu và cộng sự — [DAPO: An Open-Source LLM Reinforcement Learning System at Scale](https://arxiv.org/abs/2503.14476) (2025)
- Du và cộng sự — [LEGO-RL: Harness-Native Reinforcement Learning for Coding Agents](https://arxiv.org/abs/2608.17393) (2026)
- Qi và cộng sự — [WebRL: Training LLM Web Agents via Self-Evolving Online Curriculum Reinforcement Learning](https://arxiv.org/abs/2411.02337) (ICLR 2025)
- Wang và cộng sự (nhóm Qwen) — [The Verification Horizon: No Silver Bullet for Coding Agent Rewards](https://arxiv.org/abs/2606.26300) (2026)
- Zheng và cộng sự — [SWE-Prime: Fewer Trajectories, Better Performance](https://arxiv.org/abs/2608.27449) (2026)
- Wang và cộng sự — [Learning From Failure: Integrating Negative Examples when Fine-tuning Large Language Models as Agents](https://arxiv.org/abs/2402.11651) (NAT, 2024)
- Lan và cộng sự — [Exploring Expert Failures Improves LLM Agent Tuning](https://arxiv.org/abs/2504.13145) (EEF, 2025)
- Xiao và cộng sự — [LIMI: Less is More for Agency](https://arxiv.org/abs/2509.17567) (2025)
- Peng và cộng sự — [Orchard: An Open-Source Agentic Modeling Framework](https://arxiv.org/abs/2605.15040) (2026)
- Fu và cộng sự — [AgentRefine: Enhancing Agent Generalization through Refinement Tuning](https://arxiv.org/abs/2501.01702) (ICLR 2025)
- Raoof và cộng sự — [OpenThoughts-Agent: Data Recipes for Agentic Models](https://arxiv.org/abs/2606.24855) (2026)
