---
title: "Bài 4 · Tool use, Function calling & MCP"
description: "CS329Z bài 4 — vì sao LLM cần công cụ, Toolformer và ToolkenGPT, mở rộng tới hàng nghìn API (Gorilla, ToolLLM), một vòng function calling, từ REST tới MCP, đánh giá bằng BFCL/τ-bench (pass^k) và các lỗi thường gặp. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 4 · Tool use, Function calling & MCP

<p class="sim-lead">Tóm tắt bài giảng 4 của Stanford CS329Z: LLM chỉ sinh văn bản — công cụ là cách để nó tính đúng, biết chuyện mới và chạm được vào thế giới bên ngoài. Bài này đi từ cách mô hình học gọi công cụ đến giao thức chuẩn MCP, và cách đo xem agent gọi công cụ có đáng tin không.</p>

<div class="sim-lesson" data-sim="cs329z/tool-use-mcp" markdown>

<div class="sim-goals" markdown>

- Hiểu vì sao LLM cần công cụ và "công cụ" nghĩa là gì
- Biết cách mô hình tự học gọi công cụ: Toolformer, ToolkenGPT
- Nắm một vòng function calling và cách mô hình chọn công cụ
- Mở rộng tới hàng nghìn API (Gorilla, ToolLLM) và giao diện chuẩn REST → function calling → MCP
- Biết cách đánh giá tool use và các lỗi thường gặp

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Vì sao cần công cụ" markdown>

## Vì sao LLM cần công cụ?

Hỏi một LLM phép nhân hai số lớn, nó trả lời trôi chảy — và thường sai. Bài giảng dẫn nghiên cứu của Dziri và cộng sự (2023): độ chính xác của LLM **giảm nhanh khi bài toán lớn dần** (nhân nhiều chữ số hơn, câu đố nhiều ràng buộc hơn).

Bài giảng chia những chỗ LLM hụt thành ba nhóm, mỗi nhóm có loại công cụ tương ứng:

| Khoảng trống | Ví dụ | Công cụ |
|---|---|---|
| **Không tính chính xác được** | nhân số lớn, suy luận logic nhiều bước | máy tính, trình chạy code, bộ giải ký hiệu |
| **Chưa từng thấy khi huấn luyện** | sự kiện sau mốc dữ liệu, dữ liệu nội bộ | tìm kiếm web, RAG, API dữ liệu sống |
| **Không chạm tới được** | API, cơ sở dữ liệu, giờ, giá, cảm biến | trình duyệt, robot, đồng hồ, dữ liệu thị trường |

**Công cụ là gì?** Theo khảo sát của Wang và cộng sự (2024): công cụ của LM là **một giao diện hàm tới một chương trình chạy bên ngoài mô hình**; mô hình sinh ra lời gọi hàm và các tham số để dùng nó.

Ví dụ trong bài: "17.423 × 892 bằng bao nhiêu?" → mô hình sinh `calculate(17423 * 892)` → máy tính trả về `15.541.316` → mô hình trả lời bằng con số đó.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="Toolformer" markdown>

## Toolformer: mô hình tự học dùng công cụ

**Toolformer** (Schick và cộng sự, 2023) dạy mô hình tự quyết định **gọi API nào, khi nào, với tham số gì** và dùng kết quả ra sao — chỉ với vài ví dụ mẫu cho mỗi API, phần còn lại tự giám sát. Năm công cụ: hỏi đáp, máy tính, tìm kiếm Wikipedia, dịch máy, lịch.

Dữ liệu được tạo qua ba bước (xem cảnh bên cạnh):

1. **Lấy mẫu lời gọi**: ở những vị trí mà xác suất "bắt đầu gọi API" vượt ngưỡng τ<sub>s</sub>, sinh vài lời gọi ứng viên, ví dụ chèn `[QA("Pittsburgh còn tên gì?")]` trước "Thành phố Thép".
2. **Thực thi**: chạy thật các lời gọi để lấy kết quả.
3. **Lọc**: chỉ giữ lời gọi nếu có nó (kèm kết quả) làm **loss của các token phía sau giảm ít nhất τ<sub>f</sub>** so với không gọi, hoặc gọi mà không thấy kết quả.

Sau đó fine-tune **GPT-J (6B)** trên văn bản đã chèn lời gọi. Theo bài báo, bản 6B này vượt GPT-J cùng cỡ và ngang hoặc hơn GPT-3 (175B) ở nhiều tác vụ.

!!! info "ToolkenGPT: công cụ là một token"
    Hao và cộng sự (2023) không fine-tune cả mô hình. Mỗi công cụ thành **một token mới ("toolken")** có embedding riêng được học. Khi mô hình sinh ra toolken, nó chuyển sang "chế độ công cụ", điền tham số bằng vài ví dụ trong prompt, chạy công cụ, rồi đưa kết quả về văn bản. Cách này mở rộng tới 234 công cụ.

Ví dụ minh họa: các cột loss trong cảnh là số tự đặt, chỉ để thấy quy tắc lọc.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Function calling" markdown>

## Một vòng function calling

Các API mô hình hiện nay đều có **function calling** (gọi hàm). Một vòng đầy đủ:

1. Ứng dụng gửi kèm prompt **schema** của từng công cụ: tên, mô tả, tham số (dạng JSON Schema), tham số bắt buộc.
2. Mô hình quyết định gọi và sinh **`tool_call`**: tên công cụ + tham số dạng JSON.
3. **Harness** (code bao quanh mô hình) kiểm tra JSON theo schema, gọi hàm thật, nhận kết quả.
4. Kết quả được gửi lại mô hình như một tin nhắn mới; mô hình viết câu trả lời cuối.

```json
{"name": "get_weather",
 "description": "Thời tiết hiện tại",
 "parameters": {"type": "object",
                "properties": {"city": {"type": "string"}},
                "required": ["city"]}}
```

!!! tip "Mô hình không tự chạy gì cả"
    Mô hình chỉ sinh **văn bản có cấu trúc**. Việc thực thi, phân quyền, giới hạn số lần gọi là code của bạn. Đây cũng là chỗ để kiểm tra và chặn lời gọi sai.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Chọn công cụ" markdown>

## Thử tay: câu hỏi nào, công cụ nấy

Chọn câu hỏi ở thanh điều khiển dưới cảnh và xem mô hình gọi công cụ nào, với tham số gì.

- Mô hình chọn công cụ chủ yếu **dựa vào tên và mô tả** trong schema — mô tả mơ hồ thì chọn sai.
- **Không gọi gì** cũng là một lựa chọn đúng. Câu cảm ơn không cần công cụ; gọi bừa chỉ tốn thời gian và có thể gây hại. Bộ đánh giá BFCL có hẳn một nhóm bài cho kỹ năng này (relevance detection).

Ví dụ minh họa: danh sách công cụ và lời gọi trong cảnh do mình đặt, không lấy từ slide.

</section>

<section class="sim-step" data-tag="So sánh" data-goal="3" data-short="Hàng nghìn API" markdown>

## Mở rộng tới hàng nghìn API

Không thể nhét mô tả của hàng nghìn API vào prompt, và cũng không thể huấn luyện lại cho từng API. Hai hướng trong bài:

- **ToolLLM** (Qin và cộng sự, 2023): bộ dữ liệu **ToolBench** với hơn **16.000 API thật** từ RapidAPI, các lời gọi mẫu do ChatGPT sinh; fine-tune LLaMA thành ToolLLaMA, kèm một **API retriever** gợi ý vài API phù hợp cho mỗi yêu cầu.
- **Gorilla** (Patil và cộng sự, 2023): khoảng **1.600 API** học máy từ HuggingFace, PyTorch Hub, TensorFlow Hub. Dùng **Retrieval-Aware Training**: khi huấn luyện trộn cả tài liệu API truy xuất đúng lẫn sai, để mô hình biết khi nào nên dùng, khi nào nên bỏ qua tài liệu. Ảo giác được đo bằng **so khớp cây cú pháp (AST)** của lời gọi với API thật.

| | Toolformer | ToolkenGPT | ToolLLM | Gorilla |
|---|---|---|---|---|
| Lời gọi là | văn bản | một token mới | vết kiểu ReAct | code gọi API |
| Huấn luyện gì | cả mô hình (GPT-J 6B) | chỉ embedding | cả mô hình (LLaMA 7B) | cả mô hình (LLaMA 7B) |
| Nhãn | tự giám sát | lời gọi thật hoặc tổng hợp | vết do ChatGPT sinh | GPT-4 tự sinh chỉ dẫn |
| Quy mô | 5 công cụ | 234 công cụ | ~16 nghìn API | ~1,6 nghìn API |

</section>

<section class="sim-step" data-tag="So sánh" data-goal="3" data-short="REST → MCP" markdown>

## Giao diện chuẩn: REST → function calling → MCP

Có hai cách để mô hình dùng được công cụ:

- **Sửa mô hình cho vừa công cụ** (Toolformer, ToolkenGPT, Gorilla): mỗi API mới là một lần huấn luyện.
- **Sửa cách mô tả công cụ** để mô hình nào cũng dùng được: một schema đọc lúc chạy thay cho fine-tune.

Hướng thứ hai đi qua ba thế hệ:

| | REST API | Function calling | MCP |
|---|---|---|---|
| Dành cho | con người | mô hình | cả hệ sinh thái |
| Mô tả | endpoint + tài liệu | JSON schema cho mỗi công cụ | một giao thức chung cho mọi client |
| Ai làm gì | LLM phải đọc tài liệu và tự viết request | mô hình sinh tên + tham số, harness kiểm tra và gọi | server tự khai báo công cụ, client khám phá lúc chạy |
| Giới hạn | không có hợp đồng máy đọc được | schema nằm trong code của từng ứng dụng, đổi API là viết lại | — |
| Ví dụ | `GET /v1/weather?city=SF` | `{"name": "get_weather", ...}` | `tools/list → tools/call` |

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="3" data-short="MCP" markdown>

## MCP: Model Context Protocol

MCP có ba vai. Slide chỉ nêu tên, phần giải thích bên dưới là cách hiểu thông dụng theo đặc tả:

- **Host**: ứng dụng AI chứa LLM (trợ lý chat, IDE, agent).
- **Client**: nằm trong host, mỗi client giữ một kết nối tới một server.
- **Server**: cung cấp khả năng theo ba loại: **tools** (hàm để gọi), **resources** (dữ liệu để đọc), **prompts** (mẫu prompt dựng sẵn).

Các bên trao đổi bằng **JSON-RPC 2.0**. Hai phương thức chính với công cụ:

- **`tools/list`**: "bạn có công cụ gì?" Server trả về danh sách, mỗi công cụ có `name`, `description`, `inputSchema`.
- **`tools/call`**: "chạy công cụ này với tham số này". Kết quả là một mảng `content` (văn bản, ảnh…) mà host chuyển lại cho LLM.

Hai ví dụ trong bài giảng:

- **REST → MCP tự động**: `FastMCP.from_openapi` đọc đặc tả OpenAPI của hệ thống học tập (LMS) và biến các route `GET /assignments`, `POST /grade`… thành công cụ MCP `list_assignments`, `post_grade`…
- **Hai lớp xác thực**: agent → MCP server dùng một token (inbound), MCP server → API của LMS dùng một token khác (outbound). Mỗi chặng một chứng thực riêng.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="pass^k" markdown>

## Đánh giá tool use và pass^k

Ba bộ đánh giá trong bài:

- **BFCL** (Berkeley Function-Calling Leaderboard): chấm bằng so khớp AST (offline), bằng cách chạy thật, và theo trạng thái cho hội thoại nhiều lượt. Có các nhóm như gọi một trong nhiều hàm, gọi song song, và **phát hiện không liên quan** (không hàm nào phù hợp thì phải từ chối).
- **ToolBench**: API thật từ RapidAPI với chỉ dẫn sát thực tế.
- **τ-bench** (Yao và cộng sự, 2024): agent vừa gọi công cụ vừa trò chuyện với một người dùng mô phỏng, và phải tuân theo chính sách của miền (bán lẻ, hàng không).

τ-bench đo **độ ổn định**, không chỉ "làm được một lần":

- **pass@k**: trong k lần chạy, **ít nhất một lần** đúng.
- **pass^k**: **cả k lần** đều đúng.

Nếu mỗi lần đúng với xác suất p và các lần độc lập: pass@k = 1 − (1 − p)<sup>k</sup> tăng dần, còn pass^k = p<sup>k</sup> giảm dần theo k. Kéo hai thanh trượt để thấy: p = 90% nghe cao, nhưng pass^8 chỉ còn khoảng 43%. Người dùng thật gặp agent nhiều lần, nên pass^k mới gần với trải nghiệm của họ.

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="4" data-short="Lỗi thường gặp" markdown>

## Thử tay: tool use hỏng ở đâu?

Bài giảng phân loại lỗi theo ba tầng:

| Tầng | Lỗi | Biểu hiện |
|---|---|---|
| Một lời gọi | Chọn sai | gọi nhầm công cụ, hoặc gọi khi không cần |
| | Sai tham số | bịa trường, sai kiểu, sai đơn vị |
| | Công cụ không tồn tại | gọi một API không có thật |
| Chuỗi nhiều bước | Sai thứ tự | bỏ qua lời gọi tiên quyết, gọi sai thứ tự |
| | Không phục hồi | thử lại đúng lời gọi đang hỏng thay vì lùi lại |
| Hội thoại | Vi phạm chính sách | làm điều quy định không cho phép |
| | Tự đoán | đoán thay vì hỏi lại người dùng |
| | Không ổn định | lần này qua, lần sau trượt (đo bằng pass^k) |

Chọn một kiểu lỗi ở thanh điều khiển để xem lời gọi và phản hồi. Cách phòng là của mình đề xuất, không lấy từ slide: kiểm tra tham số theo schema, chỉ cho gọi tên có trong danh sách, giới hạn số lần thử và số bước, trả thông báo lỗi đủ rõ để mô hình tự sửa.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- Công cụ lấp ba khoảng trống của LLM: **tính chính xác**, **thông tin mới hoặc riêng**, **chạm tới hệ thống bên ngoài**.
- **Toolformer** tự tạo dữ liệu và giữ những lời gọi làm giảm loss; **ToolkenGPT** biến công cụ thành token.
- Ở quy mô hàng nghìn API: **ToolLLM** dùng API retriever, **Gorilla** huấn luyện kèm truy xuất và đo ảo giác bằng AST.
- **Function calling**: schema → mô hình sinh JSON → harness chạy → kết quả quay về. **MCP** chuẩn hóa việc khám phá (`tools/list`) và gọi (`tools/call`) cho mọi host.
- Đánh giá bằng **BFCL, ToolBench, τ-bench**; đo độ ổn định bằng **pass^k**; lỗi xảy ra ở cả ba tầng: một lời gọi, chuỗi nhiều bước, hội thoại.

**Tiếp theo:** [Bài 5 · Framework & điều phối](framework-dieu-phoi.md), mở đầu Chương 3 · Framework & thiết kế.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=s0S38lz6O7M" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/s0S38lz6O7M/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 4 — How AI Agents Use Tools: Function Calling & MCP</strong><small>Stanford Online · Diyi Yang · Tiếng Anh</small></span>
</a>
</div>

- Slide bài giảng (PDF, tiếng Anh): [lecture04.pdf](https://web.stanford.edu/class/cs329z/slides/lecture04.pdf)
- Bài đọc của khóa:
    - Schick và cộng sự — [Toolformer: Language Models Can Teach Themselves to Use Tools](https://arxiv.org/abs/2302.04761) (2023)
    - Patil và cộng sự — [Gorilla: Large Language Model Connected with Massive APIs](https://arxiv.org/abs/2305.15334) (2023)
    - [Model Context Protocol — Specification (2025-06-18)](https://modelcontextprotocol.io/specification/2025-06-18)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Theo định nghĩa trong bài, thế nào là một "công cụ" của LM?</p>
<label class="mcq-opt"><input type="radio"><span>Một nhóm trọng số của mô hình được kích hoạt riêng</span></label>
<label class="mcq-opt"><input type="radio"><span>Một giao diện hàm tới chương trình chạy bên ngoài mô hình; mô hình sinh lời gọi và tham số</span></label>
<label class="mcq-opt"><input type="radio"><span>Một prompt mẫu được chèn sẵn vào ngữ cảnh</span></label>
<label class="mcq-opt"><input type="radio"><span>Một tài liệu được truy xuất vào ngữ cảnh</span></label>
<p class="mcq-explain">Điểm mấu chốt: chương trình chạy <em>bên ngoài</em> mô hình, còn mô hình chỉ quyết định gọi gì và với tham số nào.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">2. Toolformer giữ một lời gọi API trong dữ liệu huấn luyện khi nào?</p>
<label class="mcq-opt"><input type="radio"><span>Khi người gán nhãn đánh dấu lời gọi là hữu ích</span></label>
<label class="mcq-opt"><input type="radio"><span>Khi API trả về không lỗi</span></label>
<label class="mcq-opt"><input type="radio"><span>Khi GPT-4 chấm điểm lời gọi cao</span></label>
<label class="mcq-opt"><input type="radio"><span>Khi có lời gọi kèm kết quả làm loss của các token phía sau giảm đủ nhiều (ít nhất τ<sub>f</sub>)</span></label>
<p class="mcq-explain">Toolformer tự giám sát: so loss khi có lời gọi + kết quả với khi không gọi hoặc gọi mà không thấy kết quả.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">3. ToolkenGPT biểu diễn công cụ như thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Mỗi công cụ là một token mới có embedding được học; tham số được điền bằng ví dụ trong prompt</span></label>
<label class="mcq-opt"><input type="radio"><span>Mỗi công cụ được giao cho một mô hình riêng</span></label>
<label class="mcq-opt"><input type="radio"><span>Fine-tune toàn bộ mô hình trên 16.000 API</span></label>
<label class="mcq-opt"><input type="radio"><span>Một mô tả dài cho mỗi công cụ trong prompt hệ thống</span></label>
<p class="mcq-explain">Chỉ embedding của các "toolken" được học, mô hình gốc giữ nguyên. Fine-tune trên 16.000 API là ToolLLM.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">4. Retrieval-Aware Training của Gorilla giúp mô hình điều gì?</p>
<label class="mcq-opt"><input type="radio"><span>Không cần tài liệu API nào khi chạy</span></label>
<label class="mcq-opt"><input type="radio"><span>Gọi được mọi API trên RapidAPI</span></label>
<label class="mcq-opt"><input type="radio"><span>Bền hơn khi tài liệu API truy xuất được bị sai, vì lúc huấn luyện đã gặp cả tài liệu đúng lẫn sai</span></label>
<label class="mcq-opt"><input type="radio"><span>Tự viết tài liệu cho API mới</span></label>
<p class="mcq-explain">Trộn truy xuất đúng và sai khi fine-tune dạy mô hình lúc nào nên dùng, lúc nào nên bỏ qua tài liệu được đưa vào.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">5. Trong function calling, ai thực sự chạy hàm <code>get_weather</code>?</p>
<label class="mcq-opt"><input type="radio"><span>Mô hình ngôn ngữ, ngay trong lúc sinh token</span></label>
<label class="mcq-opt"><input type="radio"><span>Nhà cung cấp mô hình, trên máy chủ của họ</span></label>
<label class="mcq-opt"><input type="radio"><span>Trình duyệt của người dùng</span></label>
<label class="mcq-opt"><input type="radio"><span>Harness / ứng dụng của bạn: mô hình chỉ sinh JSON gồm tên hàm và tham số</span></label>
<p class="mcq-explain">Mô hình chỉ đề xuất lời gọi. Kiểm tra, thực thi và gửi kết quả về là việc của code bao quanh nó.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">6. MCP client muốn biết một server có những công cụ gì thì gọi phương thức nào?</p>
<label class="mcq-opt"><input type="radio"><span><code>tools/call</code></span></label>
<label class="mcq-opt"><input type="radio"><span><code>tools/list</code></span></label>
<label class="mcq-opt"><input type="radio"><span><code>resources/read</code></span></label>
<label class="mcq-opt"><input type="radio"><span><code>GET /openapi.json</code></span></label>
<p class="mcq-explain"><code>tools/list</code> trả về tên, mô tả và inputSchema của từng công cụ; <code>tools/call</code> dùng để chạy một công cụ.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">7. Một agent đúng 90% mỗi lần chạy, các lần độc lập. pass^4 xấp xỉ bao nhiêu?</p>
<label class="mcq-opt"><input type="radio"><span>99,99%</span></label>
<label class="mcq-opt"><input type="radio"><span>90%</span></label>
<label class="mcq-opt"><input type="radio"><span>Khoảng 66%</span></label>
<label class="mcq-opt"><input type="radio"><span>36%</span></label>
<p class="mcq-explain">pass^4 = 0,9<sup>4</sup> ≈ 0,656. Con số 99,99% là pass@4 = 1 − 0,1<sup>4</sup>.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">8. Agent gọi lại đúng một lời gọi đang trả về lỗi 503, hết lần này đến lần khác. Đây là kiểu lỗi nào?</p>
<label class="mcq-opt"><input type="radio"><span>Không phục hồi (Recovery) — tầng chuỗi nhiều bước</span></label>
<label class="mcq-opt"><input type="radio"><span>Chọn sai công cụ — tầng một lời gọi</span></label>
<label class="mcq-opt"><input type="radio"><span>Tự đoán thay vì hỏi — tầng hội thoại</span></label>
<label class="mcq-opt"><input type="radio"><span>Vi phạm chính sách — tầng hội thoại</span></label>
<p class="mcq-explain">Cần giới hạn số lần thử, chờ tăng dần, đổi cách hoặc báo lại người dùng thay vì lặp mãi.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Wang và cộng sự — [What Are Tools Anyway? A Survey from the Language Model Perspective](https://arxiv.org/abs/2403.15452) (2024)
- Dziri và cộng sự — [Faith and Fate: Limits of Transformers on Compositionality](https://arxiv.org/abs/2305.18654) (2023)
- Hao và cộng sự — [ToolkenGPT: Augmenting Frozen Language Models with Massive Tools via Tool Embeddings](https://arxiv.org/abs/2305.11554) (2023)
- Qin và cộng sự — [ToolLLM: Facilitating Large Language Models to Master 16000+ Real-world APIs](https://arxiv.org/abs/2307.16789) (2023)
- [Berkeley Function-Calling Leaderboard (BFCL)](https://gorilla.cs.berkeley.edu/leaderboard.html)
- Yao và cộng sự — [τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045) (2024)
- Anthropic — [Writing effective tools for agents — with agents](https://www.anthropic.com/engineering/writing-tools-for-agents)
