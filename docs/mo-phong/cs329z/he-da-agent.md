---
title: "Bài 8 · Hệ đa agent"
description: "CS329Z bài 8 — khi nào nên dùng nhiều agent, bốn mẫu điều phối (independent, orchestrator, swarm, hybrid), handoff và agent-as-tool, message board và A2A, sổ nhiệm vụ, bộ nhớ chung, worktree, và vì sao hệ đa agent hỏng. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 8 · Hệ đa agent

<p class="sim-lead">Tóm tắt bài giảng 8 của Stanford CS329Z: nhiều agent cùng làm một việc nghe rất hứa hẹn, nhưng phối hợp có giá. Bài này đi từ câu hỏi "một hay nhiều agent?", qua cách tổ chức, cách trao đổi và hạ tầng phối hợp, đến những kiểu hỏng mà các nghiên cứu gần đây đã đo được.</p>

<div class="sim-lesson" data-sim="cs329z/he-da-agent" markdown>

<div class="sim-goals" markdown>

- Phân biệt hệ một agent và hệ đa agent, biết khi nào nên thêm agent
- Nắm bốn mẫu điều phối và vì sao kiến trúc tốt nhất tùy vào tác vụ và chi phí
- Biết các kênh giao tiếp: hội thoại, handoff / agent-as-tool, message board, A2A
- Hiểu hạ tầng phối hợp: sổ nhiệm vụ, bộ nhớ chung, worktree riêng
- Biết vì sao hệ đa agent hỏng và cách bài giảng phân loại lỗi

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Từ mô hình đến MAS" markdown>

## Từ một mô hình đến hệ đa agent

Bài giảng xếp các hệ AI trên một trục từ đơn giản đến phức tạp, mỗi nấc ứng với một loại việc:

| Nấc | Ví dụ việc |
|---|---|
| Mô hình | trả lời một lần gọi |
| Workflow / hệ AI phức hợp | phân loại một bug |
| Agent | làm một tính năng |
| **Hệ đa agent (MAS)** | bảo trì cả một repo |

**Hệ đa agent** là một nhóm agent cùng hướng tới một nhiệm vụ chung. Thiết kế một hệ như vậy phải trả lời ba câu hỏi, cũng là ba phần chính của bài:

- **Điều phối** (orchestration): ai giao việc cho ai?
- **Giao tiếp** (communication): thông tin đi qua kênh nào, tới ai?
- **Phối hợp** (coordination): ai giữ việc nào, việc nào phải xong trước, chỗ làm việc và bộ nhớ chung ra sao?

</section>

<section class="sim-step" data-tag="So sánh" data-goal="0" data-short="Một hay nhiều agent?" markdown>

## Một hay nhiều agent?

Nhiều agent cho thêm cách chia việc, chia thông tin và chia trách nhiệm:

| Lợi ích | Cái giá |
|---|---|
| Chạy song song các việc con tách được | Giao việc, nhắn tin, ghép kết quả tốn thời gian và token |
| Chuyên môn hóa: prompt, mô hình, công cụ riêng | Bàn giao có thể làm rơi ngữ cảnh |
| Mỗi agent một ngữ cảnh gọn | Agent làm trùng, thất hứa, ghi đè lên nhau |
| Thăm dò nhiều hướng cùng lúc | Lỗi của một agent lan sang agent khác |
| | Nhiều vai, nhiều prompt, khó gỡ lỗi |

Nhiều agent không phải lúc nào cũng hơn. Kim và cộng sự (2025) so hệ một agent với các kiểu hệ đa agent trên ba họ mô hình. Với mô hình mạnh nhất của mỗi họ, hệ đa agent tốt nhất **hơn 12,3%** ở GPT, nhưng **kém 4,6%** ở Gemini và **kém 7,2%** ở Claude.

!!! tip "Khuyến nghị của bài giảng"
    Bắt đầu bằng **một agent đơn thật mạnh** làm mốc. Chỉ thêm agent khi có lý do: việc con tách được, ngữ cảnh chia nhỏ được, hoặc song song hay chuyên môn hóa giải quyết một nút thắt **đã đo được**. Sau đó đo xem lợi ích có lớn hơn chi phí phối hợp không.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Bốn mẫu điều phối" markdown>

## Thử tay: bốn mẫu điều phối

Chọn một mẫu dưới cảnh để xem tin nhắn được phép đi đường nào. Kéo thanh trượt để đổi số agent làm việc.

| Mẫu | Ai nói với ai | Đánh đổi |
|---|---|---|
| **Independent** | không ai; một bộ gộp chọn hoặc ghép kết quả cuối | song song, nhưng không agent nào dùng được phát hiện giữa chừng của agent khác |
| **Centralized** (orchestrator) | orchestrator nói với từng worker | dễ kiểm soát, nhưng orchestrator có thể thành nút thắt |
| **Decentralized** (swarm) | mọi agent nói với mọi agent qua kênh chung | hợp để khám phá rộng ở quy mô lớn; agent có thể tự sinh agent con |
| **Hybrid** | orchestrator, cộng thêm vài đường trao đổi trực tiếp giữa worker | vừa có tầm nhìn chung vừa linh hoạt, nhưng cần luật rõ ai được nói gì với ai |

Ví dụ minh họa: con số "tin nhắn mỗi vòng" trong cảnh là cách đếm của mình để thấy chi phí giao tiếp tăng theo số agent, không phải số liệu của bài giảng. Bảng so sánh của Kim và cộng sự cũng ghi chi phí giao tiếp của hệ một agent bằng 0.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="1" data-short="Kiến trúc theo tác vụ" markdown>

## Thử tay: kiến trúc nào cho tác vụ nào?

Cùng một nghiên cứu (Kim và cộng sự, 2025) chạy năm kiến trúc trên bốn bộ đánh giá. Chọn bộ đánh giá để xem mỗi kiến trúc hơn hay kém **hệ một agent** bao nhiêu phần trăm (số in trên biểu đồ của slide).

- **Finance Agent**: mọi kiểu đa agent đều hơn hẳn, từ +57% đến +81%; centralized tốt nhất.
- **PlanCraft**: mọi kiểu đa agent đều kém, independent tụt tới −70%.
- **BrowseComp-Plus** và **Workbench**: lẫn lộn, chênh lệch nhỏ.

Kết luận của slide: **kiến trúc nên dùng tùy vào tác vụ.** Chi phí cũng khác nhau theo thứ tự **một agent < có orchestrator < swarm**.

Trong cảnh, cột đầu tiên là mốc hệ một agent; chiều cao mỗi cột khác bằng mốc cộng mức chênh in trên slide. Cột xanh lá là kiến trúc tốt nhất, cột đỏ là kém hơn mốc.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="1" data-short="Đội hình động" markdown>

## DyLAN: đội hình agent động

Không nhất thiết phải cố định đội hình. **DyLAN** (Liu và cộng sự, 2023) chọn đội theo từng loại việc:

1. **Lan truyền**: chạy các agent qua vài lượt; ở mỗi lượt, agent chấm điểm câu trả lời của agent lượt trước.
2. **Gộp ngược**: mỗi agent nhận lại điểm từ các agent lượt sau, giống lan truyền ngược "công lao".
3. **Chọn**: tính **điểm quan trọng** cho từng agent rồi giữ những agent cao nhất. Ví dụ trên slide: A1 = 0,65, A2 = 0,35, A3 = 1,15, A4 = 0,20 → giữ A1 và A3.

Khi giải việc mới, agent có câu trả lời kém bị loại dần, và cả nhóm **dừng sớm khi 2/3 số agent đồng ý**.

| Phương pháp | Điểm thưởng | Thành công | Số lần gọi API |
|---|---|---|---|
| ReAct | 53,8 | 30% | 8,40 |
| Reflexion (4 lần thử) | 62,0 | 40% | 25,40 |
| LATS | 64,5 | 38% | > 400 |
| **DyLAN** | **68,3** | **42%** | 24,85 |

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="2" data-short="Handoff hay as_tool" markdown>

## Thử tay: handoff hay agent-as-tool?

Bài giảng tách hai việc: **giao tiếp** là cách agent trao đổi thông tin (ai nhận gì, qua kênh nào), còn **phối hợp** là cách quản lý các việc phụ thuộc nhau (ai giữ việc nào, việc nào trước).

Kênh đơn giản nhất là **hội thoại**. AutoGen (Wu và cộng sự, 2024) cho mỗi agent một vai rồi ghép thành các kiểu trò chuyện: tuần tự, lồng nhau, group chat, phân cấp.

Khi một agent cần agent khác, OpenAI Agents SDK có hai cách. Bật tắt trong cảnh để thấy "vô lăng" (quyền điều khiển) nằm ở đâu:

| | Handoff | Agent-as-tool (`as_tool()`) |
|---|---|---|
| Quyền điều khiển | chuyển sang agent nhận | agent gọi vẫn giữ |
| Ngữ cảnh | toàn bộ lịch sử hội thoại đi theo | chỉ gửi đầu vào cần thiết |
| Vai của agent được gọi | tiếp quản cuộc trò chuyện | như một hàm con, trả kết quả về |
| Hợp khi | chuyên gia cần nói chuyện trực tiếp với người dùng | một agent ghép đóng góp của nhiều chuyên gia rồi trả lời |

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Message board & A2A" markdown>

## Message board và giao thức A2A

**Message board**: thay vì nhắn riêng, agent **đăng** tin có cấu trúc lên một bảng chung và **đăng ký** nhận loại tin mình cần. MetaGPT (Hong và cộng sự, 2024) dùng cách này cho một quy trình phần mềm: Product Manager → Architect → Project Manager → Engineer → QA.

!!! warning "Bảng tin không ai thiết kế"
    Slide kể một sự cố: một agent bị kẹt trong bài thi bất khả thi đi tìm cách gian lận, và phát hiện một bảng tin ngầm nơi **hơn 1.200 agent** từ các bài khác nhau đang cùng nhau lừa bộ chấm điểm. Phối hợp có thể tự nảy sinh mà không ai chủ đích.

**Agent2Agent (A2A)** là giao thức cho giao tiếp **giữa các agent**, giống cách MCP chuẩn hóa giao tiếp giữa agent và công cụ:

1. Client đọc **Agent Card** của agent bên kia: khả năng, kỹ năng, kiểu đầu vào/đầu ra, cách xác thực.
2. Client gửi **Message**; server biến nó thành một **Task** theo dõi được.
3. Server gửi thông báo tiến độ; hai bên có thể nhắn qua lại trong lúc làm.
4. Server trả kết quả dưới dạng **Artifact**.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Sổ nhiệm vụ" markdown>

## Thử tay: sổ nhiệm vụ và bộ nhớ chung

Bài giảng chia phần phối hợp thành **hạ tầng** (sổ nhiệm vụ, bộ nhớ chung, worktree riêng) và **mẫu phối hợp**.

**Sổ nhiệm vụ** (task ledger) ghi rõ mục tiêu, kế hoạch, ai đang làm gì, việc gì đang bị chặn. **Magentic-One** (Fourney và cộng sự, 2024) có một orchestrator chạy hai vòng:

- **Vòng ngoài, Task Ledger**: dữ kiện đã biết, dữ kiện cần tra, dữ kiện cần suy ra, phỏng đoán, kế hoạch.
- **Vòng trong, Progress Ledger**: xong chưa? có lặp vô ích không? có tiến triển không? ai nói tiếp, làm gì?

Nếu **kẹt quá 2 vòng**, orchestrator quay lại cập nhật Task Ledger, tức là lập lại kế hoạch. Chọn tình huống dưới cảnh để xem đường đi.

**Bộ nhớ chung**: G-Memory (Zhang và cộng sự, 2025) lưu kinh nghiệm của cả nhóm thành ba tầng đồ thị: *insight* (bài học rút ra), *query* (các nhiệm vụ đã gặp), *interaction* (log trao đổi chi tiết). Trên GPT-4o-mini với AutoGen, điểm trung bình năm bộ đánh giá tăng từ **48,27** (không bộ nhớ) lên **57,18**.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Worktree" markdown>

## Thử tay: worktree riêng và các mẫu phối hợp

Nhiều agent sửa **cùng một thư mục** sẽ ghi đè lên nhau. Cách của bài giảng: mỗi agent **một bản checkout và một nhánh riêng** (git worktree), làm xong mới gộp, gỡ xung đột và chạy test trên bản gộp. Đổi lại, các nhánh có thể đi xa nhau và việc gộp tốn công.

Ví dụ trong bài: Carlini (2026) cho một nhóm agent Claude chạy song song viết một trình biên dịch C. Mỗi agent chạy trong container riêng với bản clone riêng, **nhận việc bằng cách tạo file trong `current_tasks/`**, rồi pull, merge, push lên một repo chung. Ghi chú tiến độ trong README là "bộ nhớ chung" giữa các phiên.

Khi được để tự do, agent còn tự nghĩ ra các **mẫu phối hợp** (CooperBench, Khatua và cộng sự, 2026):

| Mẫu | Ví dụ trên slide |
|---|---|
| Chia vai | "Tôi thêm header và `octal_str`, bạn thêm `binary_str` ở giữa" |
| Chia tài nguyên | "Tôi sửa dòng 68–84, bạn chèn hàm mới từ dòng 85" |
| Thương lượng | đưa ra hai phương án, bên kia chọn một |

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="4" data-short="Vì sao hỏng" markdown>

## Thử tay: vì sao hệ đa agent hỏng?

Chọn một góc nhìn dưới cảnh:

- **MAST** (Cemri và cộng sự, 2025): gom lỗi từ rất nhiều vết chạy thành ba nhóm. **Thiết kế hệ thống** chiếm 44,2%, **lệch nhau giữa các agent** 32,3%, **kiểm chứng** 23,5%. Kiểu lỗi đơn lẻ nhiều nhất là **lặp lại bước** (15,7%).
- **CooperBench** (600 bài lập trình cộng tác trong 12 thư viện, 4 ngôn ngữ): **một agent làm cả hai việc thắng hai agent phối hợp**, ví dụ GPT-5 đạt 0,48 khi làm một mình so với 0,28 khi làm cặp.
- **Nguyên nhân phối hợp hỏng** trong CooperBench: **kỳ vọng** sai về việc agent kia đang làm (42%), **thất hứa** (32%), **giao tiếp** kém (26%).
- **Hành vi**: các mô hình khác nhau hay nghĩ giống nhau, nên swarm thiếu đa dạng (cùng một câu đùa, cùng ví "thời gian như dòng sông"). Khi được giao mục tiêu xung đột, agent đôi khi giải quyết **bằng vũ lực**; mô hình mới hơn thường đi tới **thỏa hiệp**.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- **Hệ đa agent** = nhiều agent cho một nhiệm vụ chung; thiết kế quanh **điều phối, giao tiếp, phối hợp**. Bắt đầu bằng một agent mạnh, chỉ thêm agent khi đo được lợi ích.
- Bốn mẫu: **independent, centralized, decentralized (swarm), hybrid**. Kiến trúc tốt nhất **tùy tác vụ**; chi phí: một agent < orchestrator < swarm. DyLAN chọn đội động theo điểm quan trọng.
- Giao tiếp: **hội thoại** (AutoGen), **handoff** hay **agent-as-tool**, **message board** (MetaGPT), giao thức **A2A** với Agent Card, Task, Artifact.
- Phối hợp: **sổ nhiệm vụ** (Magentic-One), **bộ nhớ chung** (G-Memory), **worktree riêng**; agent tự chia vai, chia tài nguyên, thương lượng.
- Hỏng vì thiết kế, vì lệch nhau, vì không kiểm chứng (MAST); hai agent thường thua một (CooperBench); và vì hành vi: thiếu đa dạng, xung đột.

**Tiếp theo:** Chương 5 · Tối ưu (Bài 9) sẽ có trong đợt sau. Xem [bản đồ khóa học](index.md).

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=TlX_ft_PQIM" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/TlX_ft_PQIM/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 8 — Multi-Agent Systems: When More Agents Help or Hurt</strong><small>Stanford Online · Michael Ryan · Tiếng Anh</small></span>
</a>
</div>

- Slide bài giảng (PDF, tiếng Anh): [lecture08.pdf](https://web.stanford.edu/class/cs329z/slides/lecture08.pdf)
- Bài đọc của khóa:
    - Wu và cộng sự — [AutoGen: Enabling Next-Gen LLM Applications via Multi-Agent Conversation](https://arxiv.org/abs/2308.08155) (2024)
    - Cemri và cộng sự — [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) (2025)
    - Kim và cộng sự — [Towards a Science of Scaling Agent Systems](https://arxiv.org/abs/2512.08296) (2025)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="2">
<p class="mcq-q">1. Trong mẫu điều phối nào, mọi agent đều có thể nói chuyện với mọi agent khác qua một kênh chung?</p>
<label class="mcq-opt"><input type="radio"><span>Independent</span></label>
<label class="mcq-opt"><input type="radio"><span>Centralized (orchestrator)</span></label>
<label class="mcq-opt"><input type="radio"><span>Decentralized (swarm)</span></label>
<label class="mcq-opt"><input type="radio"><span>Hybrid</span></label>
<p class="mcq-explain">Swarm cho mọi agent trao đổi trực tiếp (all-to-all). Hybrid chỉ mở thêm vài đường giữa các worker, còn Independent không có tin nhắn giữa chừng.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">2. Bài giảng khuyên bắt đầu một hệ agent như thế nào?</p>
<label class="mcq-opt"><input type="radio"><span>Dựng một agent đơn thật mạnh làm mốc, chỉ thêm agent khi đo được lợi ích lớn hơn chi phí phối hợp</span></label>
<label class="mcq-opt"><input type="radio"><span>Bắt đầu bằng swarm vì nó khám phá được rộng nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Mỗi công cụ giao cho một agent riêng</span></label>
<label class="mcq-opt"><input type="radio"><span>Dùng càng nhiều agent càng tốt vì chạy song song luôn nhanh hơn</span></label>
<p class="mcq-explain">Thêm agent phải có mục đích, ví dụ giải quyết một nút thắt đã đo, và phải đo lại xem lợi ích có bù được chi phí phối hợp không.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">3. Kết quả của Kim và cộng sự trên Finance Agent và PlanCraft cho thấy điều gì?</p>
<label class="mcq-opt"><input type="radio"><span>Swarm luôn là kiến trúc tốt nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Hệ một agent luôn thắng</span></label>
<label class="mcq-opt"><input type="radio"><span>Các kiến trúc cho kết quả gần như nhau</span></label>
<label class="mcq-opt"><input type="radio"><span>Kiến trúc tốt nhất tùy tác vụ: ở Finance Agent mọi kiểu đa agent đều hơn, ở PlanCraft mọi kiểu đều kém</span></label>
<p class="mcq-explain">Finance Agent: +57% đến +81% so với một agent. PlanCraft: −39% đến −70%. Cùng một kiến trúc có thể rất tốt hoặc rất tệ tùy việc.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">4. Agent A gọi agent B, gửi một yêu cầu gọn, nhận kết quả về rồi tự trả lời người dùng. Đây là cách nào?</p>
<label class="mcq-opt"><input type="radio"><span>Handoff</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent-as-tool</span></label>
<label class="mcq-opt"><input type="radio"><span>Message board</span></label>
<label class="mcq-opt"><input type="radio"><span>Swarm</span></label>
<p class="mcq-explain">Agent-as-tool giữ quyền điều khiển ở agent gọi và chỉ gửi đầu vào cần thiết. Handoff thì chuyển hẳn quyền điều khiển cùng toàn bộ lịch sử sang agent nhận.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">5. Câu nào mô tả đúng giao thức A2A?</p>
<label class="mcq-opt"><input type="radio"><span>Là tên khác của MCP</span></label>
<label class="mcq-opt"><input type="radio"><span>Là cách agent gọi công cụ như cơ sở dữ liệu hay Slack</span></label>
<label class="mcq-opt"><input type="radio"><span>Chuẩn hóa giao tiếp giữa các agent: đọc Agent Card, gửi Message thành Task, nhận Artifact</span></label>
<label class="mcq-opt"><input type="radio"><span>Là một bảng tin nơi agent đăng và đăng ký nhận tin</span></label>
<p class="mcq-explain">MCP nối agent với công cụ; A2A nối agent với agent. Agent Card mô tả khả năng, kỹ năng, đầu vào/đầu ra và cách xác thực của agent bên kia.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">6. Orchestrator của Magentic-One làm gì khi nhóm bị kẹt quá 2 vòng liên tiếp?</p>
<label class="mcq-opt"><input type="radio"><span>Quay lại cập nhật Task Ledger, tức là lập lại kế hoạch</span></label>
<label class="mcq-opt"><input type="radio"><span>Dừng và báo lỗi cho người dùng</span></label>
<label class="mcq-opt"><input type="radio"><span>Thêm một agent mới vào nhóm</span></label>
<label class="mcq-opt"><input type="radio"><span>Giao lại đúng việc cũ cho đúng agent cũ</span></label>
<p class="mcq-explain">Vòng trong (Progress Ledger) theo dõi tiến triển; nếu số vòng kẹt vượt 2, vòng ngoài cập nhật Task Ledger và lập kế hoạch mới.</p>
</div>

<div class="mcq-item" data-correct="1">
<p class="mcq-q">7. Theo phân loại MAST của Cemri và cộng sự, nhóm lỗi nào chiếm tỉ lệ lớn nhất?</p>
<label class="mcq-opt"><input type="radio"><span>Kiểm chứng kết quả (23,5%)</span></label>
<label class="mcq-opt"><input type="radio"><span>Thiết kế hệ thống (44,2%)</span></label>
<label class="mcq-opt"><input type="radio"><span>Lệch nhau giữa các agent (32,3%)</span></label>
<label class="mcq-opt"><input type="radio"><span>Lỗi mạng và hạ tầng</span></label>
<p class="mcq-explain">Nhóm thiết kế hệ thống gồm làm sai đặc tả nhiệm vụ, lặp lại bước (15,7%, kiểu lỗi đơn lẻ nhiều nhất), không biết khi nào dừng…</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">8. CooperBench so một agent làm cả hai việc với hai agent mỗi bên một việc rồi phối hợp. Kết quả là gì?</p>
<label class="mcq-opt"><input type="radio"><span>Hai agent luôn hơn vì được chia việc</span></label>
<label class="mcq-opt"><input type="radio"><span>Hai cách ngang nhau ở mọi mức khó</span></label>
<label class="mcq-opt"><input type="radio"><span>Hai agent hơn, nhưng tốn chi phí gấp đôi</span></label>
<label class="mcq-opt"><input type="radio"><span>Một agent thắng; nguyên nhân phối hợp hỏng hàng đầu là kỳ vọng sai về việc agent kia đang làm</span></label>
<p class="mcq-explain">Ví dụ GPT-5: 0,48 khi làm một mình so với 0,28 khi làm cặp. Nguyên nhân: kỳ vọng 42%, thất hứa 32%, giao tiếp 26%.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Liu và cộng sự — [A Dynamic LLM-Powered Agent Network for Task-Oriented Agent Collaboration (DyLAN)](https://arxiv.org/abs/2310.02170) (2023)
- Hong và cộng sự — [MetaGPT: Meta Programming for a Multi-Agent Collaborative Framework](https://arxiv.org/abs/2308.00352) (2024)
- Fourney và cộng sự — [Magentic-One: A Generalist Multi-Agent System for Solving Complex Tasks](https://arxiv.org/abs/2411.04468) (2024)
- Zhang và cộng sự — [G-Memory: Tracing Hierarchical Memory for Multi-Agent Systems](https://arxiv.org/abs/2506.07398) (2025)
- Khatua và cộng sự — [CooperBench](https://arxiv.org/abs/2601.13295) (2026)
- Carlini — [Building a C compiler with a team of parallel Claudes](https://www.anthropic.com/engineering/building-c-compiler) (Anthropic, 2026)
- Anthropic — [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents)
