---
title: "Bài 16 · Agent chủ động"
description: "CS329Z bài 16 — agent chủ động: khác agent bị động ở đâu, bốn chặng quan sát, mô hình hóa, dự đoán, hành động, vòng luôn bật, General User Model và cổng GUMBO, dự đoán hành động tiếp theo, cách chấm và cái giá về quyền riêng tư. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 16 · Agent chủ động

<p class="sim-lead">Tóm tắt bài giảng 19, bài cuối của Stanford CS329Z. Agent chủ động không chờ lệnh: nó quan sát người dùng, dựng một mô hình về họ, đoán việc sắp tới và tự quyết khi nào nên lên tiếng. Bài này đi qua bốn chặng đó, cách chấm một agent chủ động, và cái giá phải trả về quyền riêng tư.</p>

<div class="sim-lesson" data-sim="cs329z/agent-chu-dong" markdown>

<div class="sim-goals" markdown>

- Phân biệt agent bị động với agent chủ động, và biết vì sao bây giờ người ta làm agent chủ động
- Mô tả bốn chặng Quan sát → Mô hình hóa → Dự đoán → Hành động, và vòng luôn bật
- Giải thích cách GUM biến ảnh màn hình thành mệnh đề có độ tin cậy, và cách cổng GUMBO quyết khi nào gợi ý
- Biết cách dự đoán hành động tiếp theo và cách chấm một agent chủ động
- Nêu các rủi ro quyền riêng tư, cách giảm, và những câu hỏi còn mở

</div>

<section class="sim-step" data-tag="So sánh" data-goal="0" data-short="Bị động hay chủ động" markdown>

## Bị động hay chủ động?

Agent ở các bài trước đều **bị động**: chờ người dùng ra lệnh rồi mới làm. Slide so hai kiểu:

| | Agent bị động | Agent chủ động |
|---|---|---|
| Khi nào làm | Chờ một lệnh rõ ràng | Đoán bạn cần gì, ra tay trước khi bạn hỏi |
| Ai nói chi tiết | Người dùng phải nói hết mọi thứ | Agent tự điền mục tiêu, bối cảnh, sở thích chưa nói ra |
| Hiểu bạn tới đâu | Mô hình về bạn rất hạn chế | Mô hình về bạn luôn được cập nhật |

Ví dụ trên slide (Lu và cộng sự, 2024): John gửi email hẹn họp bàn chuyện hợp tác lúc 15:00 ngày 9/10 ở Starbucks. Agent bị động chỉ đặt lịch khi người dùng nhờ. Agent chủ động đọc email rồi hỏi trước "bạn có cần tôi đặt lịch họp với John không?", và người dùng chỉ việc đáp "Có!". Chọn kiểu agent dưới cảnh.

Slide nêu ba lợi ích: năng suất cao hơn, người dùng đỡ phải viết prompt, và agent làm việc được cả lúc người dùng không ngồi đó (làm bất đồng bộ).

</section>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Vì sao bây giờ" markdown>

## Vì sao bây giờ, và ý tưởng có từ đâu?

Slide nêu năm lý do agent chủ động giờ đã làm được:

1. Mô hình hiểu ý người dùng tốt hơn.
2. Làm được những việc kéo dài nhiều bước.
3. Chạy mô hình ở chế độ nền rẻ hơn.
4. Agent với tới email, lịch, file qua công cụ và MCP.
5. Bộ nhớ mang bối cảnh qua nhiều phiên.

Slide cũng liệt kê các agent cá nhân, chủ động ra mắt năm 2026: OpenClaw (mã nguồn mở), Computer (Perplexity), Gemini Spark (Google), Siri AI (Apple), Grok Bot (xAI), Muse (Meta), dots (OpenAI), Claude Duet (Anthropic).

Nhưng ý tưởng thì đã cũ. Cảnh đi qua các mốc trên slide:

| Mốc | Ý tưởng |
|---|---|
| 1970 · Good Regulator (Conant & Ashby) | Hệ nào điều khiển một hệ khác thì phải chứa mô hình của hệ đó |
| 1979 · GUMS (Finin) | Mô hình người dùng giúp quyết hỏi gì, khi nào tự đưa thông tin, nói gì và nói thế nào |
| 1983 · GOMS và KLM (Card, Moran, Newell) | Mô hình cách chuyên gia đạt mục tiêu; KLM đếm thao tác để đoán một việc mất bao lâu |
| 1993 · Agent giao diện (Maes & Kozierok) | Học từ hành động cũ, dùng độ tin cậy để quyết khi nào gợi ý, khi nào tự làm |
| 1999 · Chủ động đan xen (mixed-initiative, Horvitz) | So lợi ích kỳ vọng của hành động và không hành động, ra một ngưỡng xác suất p* |

!!! tip "Insight"
    Ngưỡng của Horvitz: gọi G là "người dùng thật sự có mục tiêu đó" và E là bằng chứng agent thấy được. Khi p(G | E) vượt p*, hành động có lợi kỳ vọng cao hơn đứng yên. Cổng GUMBO ở bước 7 cũng so lợi ích kỳ vọng theo cách tương tự. Đừng nhầm GUMS (1979) với GUM ở bước 6: đó là hai hệ khác nhau.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="Bốn chặng" markdown>

## Bốn chặng của agent chủ động

Slide chia agent chủ động thành bốn chặng:

- **Quan sát** (Perceive): nhìn người dùng, gồm các tương tác và việc dùng máy tính hằng ngày.
- **Mô hình hóa** (Model): suy ra những điều ẩn bên dưới: sở thích, kiến thức, mục tiêu, thói quen.
- **Dự đoán** (Predict): đoán người dùng sắp làm gì và sắp cần gì.
- **Hành động** (Act): quyết có giúp không, giúp lúc nào và giúp ra sao.

Slide tiếp theo vẽ chín thành phần. Sáu thành phần quen thuộc: môi trường, bộ nhớ, lập kế hoạch và suy luận, lõi LLM, công cụ, hành động của agent. Slide tô nổi ba thành phần còn lại; có thể đọc đây là phần tính chủ động thêm vào:

| Thành phần được tô nổi | Việc của nó |
|---|---|
| **Kích hoạt** | Sự kiện hoặc hẹn giờ đánh thức agent |
| **Cổng lên tiếng** | Quyết có nên nói không, và nói lúc nào |
| **Phản hồi** | Gợi ý được nhận hay bị từ chối sẽ cập nhật bộ nhớ |

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="Vòng luôn bật" markdown>

## Vòng luôn bật

Agent chủ động phải luôn "có mặt", nhưng không thể chạy mô hình suốt ngày. Slide trình bày vòng **luôn bật** của Anthropic (2026), gồm năm phần: **hộp sự kiện**, **hẹn giờ**, **bộ nhớ**, **quyền** và **hộp gửi đi**.

1. Phần lớn thời gian agent **ngủ**, không tốn token nào.
2. Một sự kiện tới (một webhook, hoặc hẹn giờ đến hạn), một phiên bắt đầu và đọc trạng thái đã lưu từ các lượt trước.
3. Vòng agent chạy. Mỗi lần gọi công cụ đều bị kiểm quyền; agent có thể đặt hẹn giờ cho một lần theo dõi sau.
4. Lượt chạy ghi điều vừa học vào bộ nhớ, rồi gửi người dùng một tin, hoặc không nói gì.

Câu trả lời của người dùng lại vào hộp sự kiện như một sự kiện mới. Slide tóm lại: mỗi lượt chạy ngắn, nhưng vòng không bao giờ dừng.

!!! note "OpenClaw chạy ở đâu?"
    Slide vẽ OpenClaw thế này: điện thoại nhắn tin (Telegram, WhatsApp, iMessage) tới một máy Mac mini ở nhà; máy đó chạy OpenClaw Gateway luôn bật, đọc file và điều khiển ứng dụng; còn mô hình chạy qua API trên đám mây, trả tiền theo lần dùng. Một bản khác chỉ đánh thức GPU khi có yêu cầu chat, và tạm dừng GPU khi rảnh quá lâu.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Ba thiết kế" markdown>

## Thử tay: ba thiết kế agent luôn bật

Slide so ba thiết kế theo ba câu hỏi: agent thức dậy khi nào, nhớ ở đâu, hành động qua đâu. Chọn từng thiết kế dưới cảnh:

| | OpenClaw | Anthropic | General User Model |
|---|---|---|---|
| Thức dậy khi | Có tin nhắn, hoặc tự động hóa hẹn giờ | Có sự kiện, hoặc hẹn giờ | Người dùng làm gì đó trên màn hình |
| Nhớ ở | File Markdown | File bộ nhớ | Mệnh đề về người dùng, kèm độ tin cậy |
| Hành động qua | Skill, máy chủ MCP | Công cụ, trong phạm vi quyền | Gợi ý |

OpenClaw còn chia việc thành bốn phần: **chỉ dẫn** (việc là gì, dừng ở đâu), **skill** (các bước làm mỗi lần), **plugin và MCP** (công cụ dùng chung giữa các agent), **tự động hóa** (chạy mà không cần ai nhờ, ví dụ hẹn giờ).

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="GUM" markdown>

## GUM: từ ảnh màn hình tới mệnh đề

**General User Model** (GUM, Shaikh và cộng sự, 2025) nhìn ảnh chụp màn hình của người dùng rồi rút ra các **mệnh đề** về họ, mỗi mệnh đề kèm một **độ tin cậy** từ 0 tới 1. Ví dụ trên slide: từ tin nhắn hỏi "slide buổi nói đâu rồi?", GUM suy ra người dùng "đang trì hoãn làm slide cho buổi nói". Mỗi bước của GUM do một mô hình ngôn ngữ đảm nhận:

1. **Quan sát và kiểm duyệt:** chép lại thật chi tiết ảnh màn hình, rồi soát quyền riêng tư theo **tính toàn vẹn ngữ cảnh**. Trên slide, ảnh sao kê ngân hàng bị loại.
2. **Đề xuất:** đưa ra mệnh đề mới.
3. **Truy xuất:** lấy các mệnh đề giống nó trong kho.
4. **Chỉnh sửa:** bỏ qua, gộp, hoặc cập nhật. Trên slide, "thích làm slide hài hước" tăng độ tin từ 0,5 lên 0,7; hai mệnh đề trùng nhau về hội nghị AACL được gộp làm một.

GUM có đoán đúng không? Thử trên **3600 email của 18 người tham gia**, các suy luận đúng **76,2%**. Đường hiệu chuẩn nằm ở vùng **thiếu tự tin**: GUM đúng nhiều hơn mức độ tin nó tự gán.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Cổng GUMBO" markdown>

## Thử tay: khi nào nên lên tiếng?

**GUMBO** là trợ lý chủ động dựng trên GUM. Câu hỏi khó nhất là gợi ý **lúc nào**. Slide đặt bài toán bằng lợi ích kỳ vọng. Gọi P(τ) là độ tin rằng gợi ý có ích, B là lợi ích khi gợi ý có ích, C_FP là giá của một gợi ý vô ích, C_FN là giá của một lần bỏ lỡ gợi ý có ích:

```text
Lên tiếng:  E[U_lên tiếng] = P(τ)·B + (1 − P(τ))·(−C_FP)
Im lặng:    E[U_im lặng]   = P(τ)·(−C_FN)
Gợi ý khi:  E[U_lên tiếng] > E[U_im lặng]
```

Biến đổi bất đẳng thức trên (bước này trang tự suy ra, slide không ghi) sẽ ra một ngưỡng: chỉ gợi ý khi P(τ) > C_FP ÷ (B + C_FP + C_FN).

!!! example "Ví dụ minh họa"
    Slide không cho giá trị của B, C_FP, C_FN. Cảnh tự đặt B = 1, C_FN = 1, và ba gợi ý có độ tin 0,3, 0,5 và 0,9. Chọn giá của một gợi ý sai dưới cảnh:

    | Giá gợi ý sai | C_FP | Ngưỡng | Gợi ý được đưa ra |
    |---|---|---|---|
    | Thấp | 0,5 | 0,2 | cả ba |
    | Vừa | 1 | khoảng 0,33 | 0,5 và 0,9 |
    | Cao | 3 | 0,6 | chỉ 0,9 |

    Gợi ý sai càng đắt, agent càng phải chắc chắn mới dám lên tiếng.

Người dùng thật thấy sao? Trên thang Likert 1–7, 10% gợi ý của GUMBO được chấm hoàn hảo (7 điểm) và 46% được chấm hữu ích (từ 5 điểm trở lên).

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="3" data-short="Dự đoán bước tới" markdown>

## Dự đoán hành động tiếp theo

**NAP** (Next Action Prediction, Shaikh và cộng sự, 2026) coi việc dùng máy tính là một chuỗi sự kiện, mỗi sự kiện gồm một hành động và một ảnh chụp màn hình. Cho các sự kiện gần đây, mô hình đoán các sự kiện sắp tới. Ví dụ trên slide: bấm báo thức lại ba lần liền, thì mô hình đoán chuỗi sự kiện sắp tới: bấm lại lần nữa, rồi tắt hẳn, rồi mở điện thoại.

- **NAPsack** gán nhãn dữ liệu tương tác ở quy mô lớn: thu ảnh màn hình và thao tác phím, chuột; nén lại; rồi một mô hình thị giác–ngôn ngữ viết mô tả. Kết quả có **1800 giờ** dùng máy, **1,9 triệu** ảnh chụp màn hình, **360 nghìn** hành động có nhãn.
- **LongNAP** suy luận hai lần: lần đầu để **truy xuất** ký ức liên quan trong quá khứ dài, lần sau để **dự đoán**. Thưởng khi huấn luyện có được chỉ nhờ "xem và chờ": đợi xem người dùng thật sự làm gì rồi so với dự đoán.

Slide ghi LongNAP vượt các cách làm nền (baseline) 39,4%, nhưng không nói so với cách nào. Điểm giám khảo trên slide:

| Cách học | Qwen VL | Gemini |
|---|---|---|
| LongNAP | 0,37 | – |
| SFT | 0,21 | – |
| Few-shot | 0,20 | 0,27 |
| Zero-shot | 0,18 | 0,26 |

Slide cũng chỉ ra: có người dùng dễ đoán hơn người khác.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="3" data-short="Chấm agent chủ động" markdown>

## Chấm một agent chủ động

Slide nêu bốn chiều để chấm tính chủ động: **thời điểm** (khi nào lên tiếng, khi nào im), **ranh giới** (điều gì không được gợi ý), **mức liên quan** (gợi ý gì cho hợp bối cảnh), **kết quả** (việc có xong không, người dùng có thích không).

Lu và cộng sự (2024) chấm bằng **tỉ lệ được nhận**: một môi trường mô phỏng sinh sự kiện, agent đoán việc cần làm, một người dùng giả lập nhận hoặc từ chối. Họ huấn luyện một mô hình thưởng trên nhãn nhận/từ chối của người thật (đạt 91,8% F1), rồi dùng nó chấm agent tự động. Dữ liệu tổng hợp có 136 kịch bản về lập trình, viết lách và đời sống hằng ngày.

Chọn mô hình dưới cảnh để xem kết quả trên **ProactiveBench**:

| Mô hình | Recall | Precision | Báo nhầm | F1 |
|---|---|---|---|---|
| Claude-3.5-Sonnet | 97,89% | 45,37% | 54,63% | 62,00% |
| GPT-4o | 98,11% | 48,15% | 51,85% | 64,60% |
| LLaMA-3.1-8B | 98,86% | 38,16% | 61,84% | 55,06% |
| LLaMA-3.1-8B-Proactive | 99,06% | 49,76% | 50,24% | 66,25% |

**Recall** là tỉ lệ những lúc cần giúp mà agent có lên tiếng; **precision** là tỉ lệ những lần lên tiếng mà người dùng thật sự cần. Bốn mô hình trong bảng đều có recall trên 97%, nhưng báo nhầm vẫn từ 50,24% tới 61,84%. Bản LLaMA 8B được huấn luyện thêm cho tính chủ động có F1 cao hơn GPT-4o.

Tang và cộng sự (2026) tách hai câu hỏi: giúp **khi nào** và giúp **gì**. Trong bảng của họ, mô hình tốt nhất cũng chỉ đoán đúng ý định người dùng 38,2% (Qwen3-Max với chain-of-thought).

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Bốn ô của Coco" markdown>

## Thử tay: agent quan sát học từ đâu?

**Coco** (Shao và cộng sự) là một agent chủ động gồm hai agent: một **agent quan sát** luôn bật, chạy ngay trên máy người dùng, học cách kích hoạt đúng lúc; và một **agent thực thi** chỉ chạy khi được gọi. Agent quan sát trả về điều nó thấy, ý định hiện tại của người dùng, lý do nên giúp lúc này, và có cần giúp hay không.

Tín hiệu học thứ nhất là **phản ứng của người dùng**. Mỗi thời điểm rơi vào một trong bốn ô:

| | Agent im lặng | Agent lên tiếng |
|---|---|---|
| Người dùng cần giúp | Bỏ lỡ | Phát hiện đúng |
| Người dùng không cần | Không lên tiếng | Phát hiện sai |

Slide nối thao tác người dùng tự mở chat với ô "bỏ lỡ", và nút không thích hoặc nút đóng gợi ý với ô "phát hiện sai". Hai tình huống còn lại dưới cảnh ("nhận gợi ý", "đang ổn") là ví dụ minh họa. Tín hiệu thứ hai là **phân tích quy trình làm việc**: dấu hiệu cần giúp, như lặp đi lặp lại một thao tác hay bị kẹt.

Trong một nghiên cứu một tuần với 10 người dùng, cá nhân hóa sâu nâng chỉ số thay thế cho F1 (F1 proxy, trung bình macro) cho độ hợp thời điểm từ 0,199 lên 0,515, tức gấp 2,59 lần.

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="4" data-short="Quyền riêng tư" markdown>

## Lỗi thường gặp: nhìn càng nhiều, lộ càng nhiều

Agent chủ động giúp tốt nhờ thấy nhiều bối cảnh, và cũng vì thế mà lộ nhiều. Một câu trích trên slide nói đại ý: nếu không biết và không tin bạn, tôi sẽ không bao giờ cài thứ này.

Bước kiểm duyệt của GUM dựa trên ý **tính toàn vẹn ngữ cảnh** của Helen Nissenbaum: việc thu và chia sẻ thông tin phải hợp với ngữ cảnh và chuẩn mực của nó. Trên slide, giữa ba màn hình (công thức làm kem, sao kê ngân hàng, mật khẩu đăng nhập), GUM chỉ giữ lại mệnh đề "người dùng xem công thức làm kem khi đang làm việc". Cảnh lần lượt hiện sáu cặp rủi ro và cách giảm:

| Rủi ro | Cách giảm trên slide |
|---|---|
| Riêng tư theo ngữ cảnh: luồng thông tin phải hợp ngữ cảnh | Kiểm tra toàn vẹn ngữ cảnh |
| Quan sát liên tục: màn hình, tin nhắn, lịch, vị trí | Thu tối thiểu, xử lý trên máy |
| Dữ liệu người ngoài: tin nhắn, email của người khác | Che thông tin của bên thứ ba |
| Suy luận nhạy cảm: sức khỏe, tài chính… | Chủ đề nhạy cảm chỉ bật khi người dùng chọn |
| Tiết lộ không được hỏi: làm sai việc, gửi sai người | Xác nhận trước khi chia sẻ |
| Prompt injection (xem [Bài 14](an-toan-guardrails.md)) | Cách ly nội dung không tin cậy |

Xử lý trên máy là hướng slide nhấn mạnh. Mô hình Qwen3.5-35B-A3B-FP8 chạy trên DGX Spark có thời gian ra token đầu 2,8 giây và độ trễ 7,5 giây, đủ cho yêu cầu tương tác thời gian thực của Coco. Slide cũng cho thấy một GPU tại chỗ vừa chạy được agent quan sát, vừa tiếp tục huấn luyện nó từ phản hồi của người dùng.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="4" data-short="Tóm tắt" markdown>

## Tóm tắt

1. **Vì sao bây giờ:** mô hình hiểu ý tốt hơn, chạy nền rẻ hơn, với tới email, lịch, file qua công cụ và MCP, và có bộ nhớ qua nhiều phiên.
2. **Quan sát:** vòng luôn bật với sự kiện, hẹn giờ và quan sát màn hình; lúc ngủ không tốn token.
3. **Mô hình hóa:** GUM biến quan sát thành mệnh đề có độ tin cậy.
4. **Dự đoán:** hành động tiếp theo học được, nhất là với người dùng có thói quen đều đặn.
5. **Hành động:** phần khó là chọn thời điểm; chấm bằng tỉ lệ được nhận, recall, precision, báo nhầm.
6. **Quyền riêng tư:** càng nhiều bối cảnh, giúp càng tốt và lộ càng nhiều.

Câu hỏi còn mở trên slide: Khi nào là lúc đúng để lên tiếng? Làm sao biết gợi ý có ích? Agent nên giữ gì, quên gì, và không bao giờ dùng gì? Hành động thế nào cho an toàn? Agent luôn bật có đủ rẻ không, và rẻ cho ai? Agent là của ai, khi agent của một nền tảng có thể mang động cơ riêng như tăng tương tác hay bán hàng? Và những người xuất hiện trong chat, lịch, màn hình của người dùng cũng bị quan sát theo.

**Hết khóa:** đây là bài cuối của CS329Z. Mở lại [bản đồ khóa học](index.md) để ôn từ Bài 1, hoặc làm phần tự kiểm tra bên dưới.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=qGPH0rxoBwE" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/qGPH0rxoBwE/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 19 — Proactive AI Agents: When Should AI Act on Its Own?</strong><small>Stanford Online · Diyi Yang · Tiếng Anh</small></span>
</a>
</div>

!!! note "Về số thứ tự bài giảng"
    Trên YouTube, video này mang tên "Lecture 16". Trang này theo số thứ tự trên slide của khóa (lecture19), vì các bài giảng 10, 14 và 16 là buổi khách mời hoặc trò chuyện (Terminal-Bench, Andrew Ng, SWE-bench). Tiêu đề trên slide là "Proactive Agents" (Diyi Yang).

- Slide bài giảng (PDF, tiếng Anh): [lecture19.pdf](https://web.stanford.edu/class/cs329z/slides/lecture19.pdf)
- Bài đọc của khóa:
    - Shaikh và cộng sự — [Creating General User Models from Computer Use](https://arxiv.org/abs/2505.10831) (UIST 2025)
- Đọc thêm do khóa gợi ý:
    - Shaikh và cộng sự — [Learning Next Action Predictors from Human-Computer Interaction](https://arxiv.org/abs/2603.05923) (2026)
    - Steinberger — [OpenClaw: Open-source proactive AI agent](https://github.com/openclaw/openclaw) (2025)
- Liên quan trong khóa: [Bài 7 · Kiến trúc bộ nhớ](bo-nho-agent.md) (nhớ qua nhiều phiên), [Bài 14 · An toàn & guardrails](an-toan-guardrails.md) (quyền, prompt injection).

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Theo slide, agent chủ động khác agent bị động ở điểm nào?</p>
<label class="mcq-opt"><input type="radio"><span>Agent chủ động dùng mô hình lớn hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent chủ động đoán bạn cần gì và ra tay trước khi bạn hỏi, tự điền những gì chưa nói ra</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent chủ động không bao giờ hỏi lại người dùng</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent chủ động chỉ chạy khi người dùng gõ lệnh</span></label>
<p class="mcq-explain">Agent bị động chờ lệnh rõ ràng và hiểu rất ít về bạn. Agent chủ động có mô hình về bạn luôn được cập nhật. Trong ví dụ, nó còn hỏi trước "bạn có cần tôi đặt lịch không?".</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">2. Trong sơ đồ chín thành phần của agent chủ động, slide tô nổi ba thành phần nào?</p>
<label class="mcq-opt"><input type="radio"><span>Lõi LLM, công cụ, bộ nhớ</span></label>
<label class="mcq-opt"><input type="radio"><span>Môi trường, lập kế hoạch, hành động</span></label>
<label class="mcq-opt"><input type="radio"><span>Prompt hệ thống, RAG, bộ chấm</span></label>
<label class="mcq-opt"><input type="radio"><span>Kích hoạt, cổng lên tiếng, phản hồi</span></label>
<p class="mcq-explain">Kích hoạt đánh thức agent; cổng lên tiếng quyết có nói không và nói lúc nào; phản hồi (gợi ý được nhận hay bị từ chối) cập nhật bộ nhớ.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">3. GUM được thử trên 3600 email của 18 người tham gia. Kết quả thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Suy luận đúng 76,2%, và GUM thiên về thiếu tự tin</span></label>
<label class="mcq-opt"><input type="radio"><span>Suy luận đúng 38,2%, và GUM quá tự tin</span></label>
<label class="mcq-opt"><input type="radio"><span>Suy luận đúng 91,8%, hiệu chuẩn hoàn hảo</span></label>
<label class="mcq-opt"><input type="radio"><span>Slide không đưa con số nào</span></label>
<p class="mcq-explain">Đường hiệu chuẩn nằm ở vùng thiếu tự tin: GUM đúng nhiều hơn mức độ tin nó tự gán. 38,2% là ý định đúng tốt nhất trong bảng của Tang và cộng sự; 91,8% là F1 của mô hình thưởng của Lu và cộng sự.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">4. Trong công thức của GUMBO, nếu giá của một gợi ý vô ích (C_FP) tăng lên, còn các giá trị khác giữ nguyên, thì sao?</p>
<label class="mcq-opt"><input type="radio"><span>Agent gợi ý nhiều hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Không có gì thay đổi</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent phải tự tin hơn mới gợi ý, nên gợi ý ít hơn</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent luôn gợi ý, bất kể độ tin</span></label>
<p class="mcq-explain">Lên tiếng mà sai thì mất C_FP. C_FP càng lớn thì lợi kỳ vọng của việc lên tiếng càng nhỏ, nên cần P(τ) cao hơn mới vượt được lợi kỳ vọng của việc im lặng.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">5. Vì sao slide nói LongNAP có thưởng chỉ nhờ "xem và chờ"?</p>
<label class="mcq-opt"><input type="radio"><span>Vì người gán nhãn ngồi xem và chấm từng dự đoán</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì chỉ cần đợi xem người dùng thật sự làm gì rồi so với dự đoán</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì mô hình không cần huấn luyện</span></label>
<label class="mcq-opt"><input type="radio"><span>Vì người dùng phải bấm thích từng gợi ý</span></label>
<p class="mcq-explain">Hành động thật của người dùng là đáp án. Dự đoán càng khớp chuyện xảy ra thì thưởng càng cao, không cần ai gán nhãn thêm.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">6. Với bốn mô hình ở bước 9, bảng ProactiveBench cho thấy điểm yếu chung nào?</p>
<label class="mcq-opt"><input type="radio"><span>Các mô hình gần như không bao giờ lên tiếng</span></label>
<label class="mcq-opt"><input type="radio"><span>Chỉ mô hình mã nguồn đóng mới dùng được</span></label>
<label class="mcq-opt"><input type="radio"><span>Mô hình nhỏ luôn thua mô hình lớn</span></label>
<label class="mcq-opt"><input type="radio"><span>Recall trên 97%, nhưng hơn một nửa số lần lên tiếng là báo nhầm</span></label>
<p class="mcq-explain">Ví dụ GPT-4o: recall 98,11% nhưng báo nhầm 51,85%. Bản LLaMA-3.1-8B-Proactive còn có F1 (66,25%) cao hơn GPT-4o (64,60%).</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">7. Agent quan sát của Coco đưa một gợi ý, người dùng bấm nút không thích. Thời điểm đó rơi vào ô nào?</p>
<label class="mcq-opt"><input type="radio"><span>Phát hiện sai: không cần giúp mà agent vẫn lên tiếng</span></label>
<label class="mcq-opt"><input type="radio"><span>Bỏ lỡ: cần giúp mà agent im lặng</span></label>
<label class="mcq-opt"><input type="radio"><span>Phát hiện đúng</span></label>
<label class="mcq-opt"><input type="radio"><span>Không lên tiếng</span></label>
<p class="mcq-explain">Slide nối nút không thích và nút đóng gợi ý với ô "phát hiện sai". Người dùng tự mở chat thì là "bỏ lỡ".</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">8. Với rủi ro "quan sát liên tục" (màn hình, tin nhắn, lịch, vị trí), slide đề xuất cách giảm nào?</p>
<label class="mcq-opt"><input type="radio"><span>Xác nhận trước khi chia sẻ</span></label>
<label class="mcq-opt"><input type="radio"><span>Che thông tin của bên thứ ba</span></label>
<label class="mcq-opt"><input type="radio"><span>Thu tối thiểu và xử lý ngay trên máy người dùng</span></label>
<label class="mcq-opt"><input type="radio"><span>Gửi mọi ảnh màn hình lên đám mây để lọc</span></label>
<p class="mcq-explain">Mỗi rủi ro có một cách giảm riêng. Xác nhận trước khi chia sẻ dành cho tiết lộ không được hỏi; che bên thứ ba dành cho dữ liệu người ngoài.</p>
</div>

</div>
