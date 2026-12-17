---
title: "Bài 1 · Agentic system là gì?"
description: "CS329Z bài 1 — từ một mô hình đơn lẻ đến hệ thống AI phức hợp và agent: lịch sử khái niệm agent, giải phẫu agent, vòng lặp ReAct, bộ nhớ, workflow vs agent và năm thách thức lớn. Mô phỏng tương tác."
hide:
  - navigation
  - toc
---

# Bài 1 · Agentic system là gì?

<p class="sim-lead">Tóm tắt bài giảng 1 của Stanford CS329Z: một ứng dụng AI hiện đại được ghép từ những gì, agent khác workflow ở đâu, và vì sao xây agent đáng tin cậy lại khó.</p>

<div class="sim-lesson" data-sim="cs329z/agent-la-gi" markdown>

<div class="sim-goals" markdown>

- Phân biệt mô hình đơn lẻ với hệ thống AI phức hợp
- Biết khái niệm "agent" đến từ đâu
- Kể tên các thành phần của agent và vòng lặp nghĩ → làm → quan sát
- Phân biệt workflow với agent
- Hiểu năm thách thức lớn và hiện tượng lỗi cộng dồn

</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="0" data-short="Hệ thống AI phức hợp" markdown>

## Từ một mô hình đến một hệ thống

Khi trò chuyện với một trợ lý AI, ta dễ nghĩ mình đang nói với "một mô hình". Thực tế, phía sau thường là cả một **hệ thống AI phức hợp** (*compound AI system*): một LLM cùng các thành phần khác — bộ truy xuất tài liệu, công cụ, bộ kiểm tra — phối hợp để ra câu trả lời.

Bài giảng lấy ví dụ AlphaCode 2: các LLM đã tinh chỉnh để **sinh** và **chấm** chương trình, cộng một mô-đun **chạy code**. Với mỗi bài lập trình, hệ thống sinh tới khoảng **một triệu** lời giải rồi lọc và chấm điểm. Không mô hình đơn lẻ nào làm được việc đó một mình.

| | Mô hình đơn lẻ | Hệ thống AI phức hợp |
|---|---|---|
| Gồm | 1 LLM | LLM + truy xuất + công cụ + kiểm tra… |
| Kiến thức | đóng băng lúc huấn luyện | lấy thêm khi chạy |
| Cải thiện bằng | huấn luyện lại | thay, ghép thành phần; thêm bước kiểm tra |

!!! tip "Insight"
    CS329Z ghép hai góc nhìn: người làm **mô hình** (huấn luyện, prompt, căn chỉnh, đánh giá) và người làm **hệ thống** (công cụ, API, môi trường, hạ tầng). Xây agent tốt cần cả hai.

</section>

<section class="sim-step" data-tag="Khái niệm" data-goal="1" data-short="Lịch sử agent" markdown>

## "Agent": chữ cũ, nghĩa mới

*Agent* đến từ tiếng Latin *agens* — "người hành động". Trong AI, từ này xuất hiện từ **1973** với mô hình Actor của Hewitt và cộng sự. Rồi đến Contract Net (1980, các agent thương lượng chia việc) và *Society of Mind* của Minsky (1986).

Thời học tăng cường, agent là bên học trong vòng lặp *hành động → nhận trạng thái và phần thưởng*; DQN (2015) tự học chơi Atari. Khi LLM biết **suy luận** và **dùng công cụ**, mọi thứ tăng tốc: chỉ trong 6 tháng có ReAct (10/2022), ChatGPT (11/2022), GPT-4, BabyAGI và AutoGPT (3/2023).

| Nguồn | Agent là… |
|---|---|
| Wooldridge & Jennings (1995) | hệ thống có 4 thuộc tính: **tự chủ**, **khả năng xã hội**, **phản ứng**, **chủ động** |
| Russell & Norvig (1995) | bất cứ thứ gì cảm nhận môi trường qua cảm biến và tác động qua cơ cấu chấp hành |
| Sutton & Barto (1998) | bên học trong vòng lặp với môi trường, nhận phần thưởng |

Rê chuột (hoặc bấm) vào từng mốc trên dòng thời gian để xem chi tiết.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Giải phẫu agent" markdown>

## Giải phẫu một agent

Các định nghĩa hiện đại — như bài blog của Lilian Weng (2023) hay bài tổng quan của Sumers & Yao (2024) — đều vẽ agent quanh cùng một bộ khung:

- **Lõi LLM** ở giữa, sinh ra bước tiếp theo.
- **Suy luận & lập kế hoạch**: chia việc, chọn hướng đi.
- **Bộ nhớ**: giữ lại những gì đã xảy ra và đã học.
- **Công cụ**: truy xuất, máy tính, chạy code, tìm kiếm, thao tác file.
- **Môi trường**: hệ điều hành, trình duyệt, ứng dụng di động, cơ sở dữ liệu, trò chơi…

Agent **hành động** vào môi trường rồi **quan sát** những gì trả về. "Hành động" có thể là gọi công cụ, thao tác trong môi trường, hoặc trả lời người dùng.

!!! tip "Thử ngay"
    Bấm các nút **Xem thành phần** dưới sân khấu, hoặc bấm thẳng vào từng khối để đọc giải thích.

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Vòng lặp ReAct" markdown>

## Vòng lặp: nghĩ → làm → quan sát

**ReAct** (Yao và cộng sự, 2022) cho LLM viết xen kẽ ba loại dòng: **Thought** (suy nghĩ), **Act** (hành động, ví dụ gọi công cụ tìm kiếm) và **Obs** (kết quả quan sát được). Mỗi loại ứng với một thành phần: Thought ↔ lập kế hoạch, Act ↔ công cụ, Obs ↔ môi trường; còn toàn bộ vết chạy tới lúc đó đóng vai trò bộ nhớ.

Bài giảng đặt ReAct cạnh cách chỉ suy luận (*chain-of-thought*) trên một câu hỏi đánh đố về Apple Remote. Chỉ suy luận thì mô hình dựng ra một chuỗi lập luận nghe hợp lý nhưng **sai**. ReAct thì tra cứu, gặp một lần tìm thất bại, tự sửa truy vấn và ra đáp án **đúng**.

```text
Thought 1: Cần biết Apple Remote dùng để điều khiển gì.
Act 1:     Search[Apple Remote]
Obs 1:     …thiết kế để điều khiển phần mềm Front Row…
Act 2:     Search[Front Row]             → không tìm thấy
Act 3:     Search[Front Row (software)]
Obs 3:     …điều khiển bằng Apple Remote hoặc phím chức năng…
Act 4:     Finish[phím chức năng trên bàn phím]
```

<small>Vết đã rút gọn và diễn đạt lại từ ví dụ trong bài báo ReAct.</small>

</section>

<section class="sim-step" data-tag="So sánh" data-goal="2" data-short="Suy luận" markdown>

## Suy luận: hành động bên trong

Với agent, suy luận là **hành động bên trong**: không chạm vào thế giới, chỉ cập nhật trạng thái của chính agent. Vì sao cần? Vì đi thẳng từ quan sát sang hành động thường khó. Ví dụ trong bài giảng: đang nấu ăn thì thấy hết muối. Phải nghĩ "món này cần vị mặn → dùng xì dầu được → xì dầu ở tủ bên phải" mới biết bước tiếp là quay sang phải, mở tủ. Suy luận giúp agent **tổng quát hóa** sang tình huống mới và dễ **căn chỉnh** hơn.

| Kỹ thuật | Ý tưởng |
|---|---|
| Self-Consistency (Wang và cs., 2023) | sinh nhiều chuỗi suy luận, chọn đáp án xuất hiện nhiều nhất |
| Reflexion (Shinn và cs., 2023) | thất bại thì tự viết nhận xét bằng lời, dùng làm gợi ý cho lần sau |
| Tranh luận đa agent (Du và cs., 2023) | nhiều bản LLM đưa đáp án, đọc của nhau rồi sửa qua nhiều vòng |
| Bộ điều phối (vd. Magentic-One) | một agent chia việc cho các agent chuyên trách |

</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" data-short="Bộ nhớ" markdown>

## Bộ nhớ: ba ngăn

Vì sao cần bộ nhớ riêng? Cửa sổ ngữ cảnh không chứa nổi toàn bộ dòng sự kiện. Mà kể cả chứa được, mô hình cũng khó chú ý đúng vào chi tiết liên quan và khó tổng hợp trên cả khối dữ liệu đó.

Bài giảng chia bộ nhớ theo **nội dung**, mượn ý từ trí nhớ dài hạn của con người:

| Loại | Lưu gì | Ghi | Đọc | Ví dụ |
|---|---|---|---|---|
| Sự kiện (*episodic*) | trải nghiệm | nối thêm vào dòng sự kiện | truy xuất theo điểm heuristic | Generative Agents |
| Ngữ nghĩa (*semantic*) | kiến thức | LLM suy luận trên các sự kiện | truy xuất | |
| Thủ tục (*procedural*) | kỹ năng | lưu thành code | truy xuất bằng embedding | Voyager |

!!! note "Sẽ học kỹ hơn"
    Bài 7 của khóa (Kiến trúc bộ nhớ) đi sâu vào MemGPT, thư viện kỹ năng và cách bảo trì bộ nhớ.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="3" data-short="Workflow vs agent" markdown>

## Workflow hay agent?

Cả hai đều là hệ thống AI phức hợp. Chúng khác nhau ở một câu hỏi: **ai quyết định các bước?**

- **Workflow**: code quyết định. Ví dụ Agentless, AlphaCode 2: các bước và thứ tự được viết sẵn.
- **Agent**: LLM quyết định. Ví dụ SWE-agent: mô hình đọc kết quả vừa nhận rồi tự chọn bước kế tiếp.

Đổi lựa chọn dưới sân khấu với cùng một việc (ví dụ minh họa: sửa một lỗi trong repo). Workflow luôn đi 1 → 2 → 3. Agent quay lại tìm hiểu thêm khi test còn đỏ.

| Nhận xét chung | Workflow | Agent |
|---|---|---|
| Dễ đoán, dễ debug | tốt | khó hơn |
| Chi phí mỗi lần chạy | thấp, ổn định | cao hơn, dao động |
| Xoay xở với tình huống lạ | kém | tốt hơn |

!!! tip "Insight"
    Không phải việc nào cũng cần agent. Nếu các bước đã rõ, workflow thường rẻ và đáng tin hơn; chỉ trao quyền quyết định cho LLM khi thật sự cần sự linh hoạt.

</section>

<section class="sim-step" data-tag="Lỗi thường gặp" data-goal="4" data-short="Năm thách thức" markdown>

## Năm thách thức lớn

| Thách thức | Vì sao khó |
|---|---|
| **Độ tin cậy** | lỗi cộng dồn qua từng bước |
| **Huấn luyện** | phần thưởng thưa, chuỗi hành động dài, mỗi lượt chạy thử tốn kém |
| **Tác vụ dài hơi** | ngữ cảnh phình ra và trôi dần khỏi mục tiêu |
| **An toàn** | làm xong việc không có nghĩa là hành xử an toàn |
| **Đánh giá** | đánh giá cái gì, và bằng cách nào |

Một ví dụ về an toàn: nghiên cứu của Zhang, Yu & Yang (2024) chèn **pop-up** vào màn hình của agent điều khiển máy tính. Tỉ lệ tấn công thành công lên tới **87%**: agent bị phân tâm và bỏ dở việc chính.

!!! info "Độ tin cậy gồm những gì?"
    Theo nhóm HAL (Princeton), có ba mặt: **nhất quán** giữa các lần chạy cùng một việc; **bền vững** trước thay đổi nhỏ trong prompt hay công cụ; và **hỏng một cách dễ đoán**, dễ khắc phục.

</section>

<section class="sim-step" data-tag="Thử tay" data-goal="4" data-short="Lỗi cộng dồn" markdown>

## Lỗi cộng dồn

Một agent làm việc qua nhiều bước nối tiếp. Giả sử mỗi bước đúng với xác suất *p* và các bước độc lập, thì xác suất **cả n bước đều đúng là pⁿ** — giảm nhanh hơn ta tưởng.

Kéo hai thanh trượt dưới sân khấu. Mỗi cột là xác suất *k* bước đầu tiên đều đúng; cột hồng là cả chuỗi.

| p \ n | 10 bước | 20 bước |
|---|---|---|
| 99% | 90,4% | 81,8% |
| 95% | 59,9% | 35,8% |
| 90% | 34,9% | 12,2% |

!!! example "Ví dụ minh họa"
    Công thức pⁿ là mô hình đơn giản hóa (các bước độc lập, không tự sửa sai) để thấy trực giác; slide chỉ nói "lỗi cộng dồn". Agent thật có thể phát hiện và sửa lỗi giữa chừng — đó là lý do vòng lặp quan sát quan trọng đến vậy.

</section>

<section class="sim-step" data-tag="Tóm tắt" data-goal="5" data-short="Tóm tắt" markdown>

## Tóm tắt

- Ứng dụng AI hiện đại là **hệ thống AI phức hợp**. Agent là trường hợp **LLM tự quyết định các bước**; workflow thì để code quyết định.
- Khung agent: **lõi LLM + suy luận/lập kế hoạch + bộ nhớ + công cụ**, hành động vào **môi trường** và quan sát lại.
- Kỹ nghệ agent có ba lớp: **hệ thống** (kiến trúc), **dữ liệu** (ví dụ huấn luyện, minh họa, ngữ cảnh) và **đánh giá** (kèm thước đo).
- Năm thách thức: độ tin cậy, huấn luyện, tác vụ dài hơi, an toàn, đánh giá.

**Tiếp theo:** [Bài 2 · LLM cho người xây agent](llm-cho-nguoi-xay-agent.md) — mở lõi LLM ra xem: token, giải mã, attention, ngữ cảnh.

!!! warning "Một lưu ý từ buổi đầu khóa"
    Bài giảng dẫn một thí nghiệm ngẫu nhiên với 52 kỹ sư học một thư viện Python mới: nhóm dùng AI hỗ trợ đạt điểm kiểm tra sau đó **thấp hơn 17%**. Thông điệp của khóa: dùng AI để học cách học, đừng để AI học thay mình.

</section>

</div>

## Tài liệu gốc

<div class="video-grid">
<a class="video-card" href="https://www.youtube.com/watch?v=DGI4vucR71w" target="_blank" rel="noopener">
<span class="video-thumb"><img src="https://i.ytimg.com/vi/DGI4vucR71w/mqdefault.jpg" alt="" loading="lazy"><span class="play">▶</span></span>
<span class="video-info"><strong>CS329Z · Bài giảng 1 — What Are AI Agents? Agentic Systems Explained</strong><small>Stanford Online · Diyi Yang · Tiếng Anh</small></span>
</a>
</div>

- Slide bài giảng (PDF, tiếng Anh): [lecture01.pdf](https://web.stanford.edu/class/cs329z/slides/lecture01.pdf)
- Bài đọc của khóa:
    - Zaharia và cộng sự — [The Shift from Models to Compound AI Systems](https://bair.berkeley.edu/blog/2024/02/18/compound-ai-systems/) (BAIR blog, 2024)
    - Lilian Weng — [LLM Powered Autonomous Agents](https://lilianweng.github.io/posts/2023-06-23-agent/) (2023)
    - Kapoor và cộng sự — [AI Agents That Matter](https://arxiv.org/abs/2407.01502) (TMLR 2025)

## Tự kiểm tra

<div class="mcq-quiz">

<div class="mcq-item" data-correct="1">
<p class="mcq-q">1. Theo bài giảng, điểm khác nhau cốt lõi giữa workflow và agent là gì?</p>
<label class="mcq-opt"><input type="radio"><span>Workflow không dùng LLM, agent thì có</span></label>
<label class="mcq-opt"><input type="radio"><span>Ai quyết định các bước: code (workflow) hay LLM (agent)</span></label>
<label class="mcq-opt"><input type="radio"><span>Agent luôn chính xác hơn workflow</span></label>
<label class="mcq-opt"><input type="radio"><span>Workflow chỉ chạy được đúng một bước</span></label>
<p class="mcq-explain">Cả hai đều là hệ thống AI phức hợp có LLM. Workflow để code cố định thứ tự các bước (Agentless, AlphaCode 2); agent để LLM tự chọn bước kế tiếp (SWE-agent).</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">2. Trong một vết chạy ReAct, các dòng "Obs" ứng với thành phần nào của agent?</p>
<label class="mcq-opt"><input type="radio"><span>Bộ nhớ</span></label>
<label class="mcq-opt"><input type="radio"><span>Công cụ</span></label>
<label class="mcq-opt"><input type="radio"><span>Môi trường</span></label>
<label class="mcq-opt"><input type="radio"><span>Suy luận & lập kế hoạch</span></label>
<p class="mcq-explain">Obs là thứ môi trường trả về sau một hành động. Thought ↔ lập kế hoạch, Act ↔ công cụ, còn toàn bộ vết chạy đóng vai trò bộ nhớ.</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">3. Thuộc tính nào KHÔNG nằm trong bốn thuộc tính của agent theo Wooldridge & Jennings (1995)?</p>
<label class="mcq-opt"><input type="radio"><span>Tính tự chủ</span></label>
<label class="mcq-opt"><input type="radio"><span>Khả năng xã hội</span></label>
<label class="mcq-opt"><input type="radio"><span>Tính chủ động</span></label>
<label class="mcq-opt"><input type="radio"><span>Khả năng tự huấn luyện lại chính mình</span></label>
<p class="mcq-explain">Bốn thuộc tính là: tự chủ, khả năng xã hội, tính phản ứng và tính chủ động.</p>
</div>

<div class="mcq-item" data-correct="0">
<p class="mcq-q">4. Self-Consistency cải thiện suy luận bằng cách nào?</p>
<label class="mcq-opt"><input type="radio"><span>Sinh nhiều chuỗi suy luận khác nhau rồi chọn đáp án xuất hiện nhiều nhất</span></label>
<label class="mcq-opt"><input type="radio"><span>Gọi công cụ tìm kiếm sau mỗi câu</span></label>
<label class="mcq-opt"><input type="radio"><span>Tinh chỉnh lại mô hình trên các câu trả lời sai</span></label>
<label class="mcq-opt"><input type="radio"><span>Cho hai mô hình khác nhau tranh luận</span></label>
<p class="mcq-explain">Self-Consistency (Wang và cộng sự, 2023) lấy mẫu nhiều đường suy luận và bỏ phiếu theo đa số cho đáp án cuối. Tranh luận giữa nhiều mô hình là một kỹ thuật khác (Du và cộng sự).</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">5. Trong Voyager, bộ nhớ thủ tục (procedural) lưu gì và đọc lại bằng cách nào?</p>
<label class="mcq-opt"><input type="radio"><span>Dòng sự kiện, đọc theo thời gian</span></label>
<label class="mcq-opt"><input type="radio"><span>Kiến thức khái quát do LLM tóm tắt, đọc bằng từ khóa</span></label>
<label class="mcq-opt"><input type="radio"><span>Kỹ năng dưới dạng code, đọc lại bằng truy xuất embedding</span></label>
<label class="mcq-opt"><input type="radio"><span>Trọng số mô hình, đọc bằng cách tinh chỉnh</span></label>
<p class="mcq-explain">Bộ nhớ thủ tục lưu kỹ năng. Voyager lưu kỹ năng thành code và tìm lại bằng truy xuất embedding.</p>
</div>

<div class="mcq-item" data-correct="2">
<p class="mcq-q">6. Mỗi bước của agent đúng 90% và các bước độc lập. Xác suất cả chuỗi 10 bước đều đúng xấp xỉ bao nhiêu?</p>
<label class="mcq-opt"><input type="radio"><span>90%</span></label>
<label class="mcq-opt"><input type="radio"><span>65%</span></label>
<label class="mcq-opt"><input type="radio"><span>35%</span></label>
<label class="mcq-opt"><input type="radio"><span>10%</span></label>
<p class="mcq-explain">0,9¹⁰ ≈ 0,349 → khoảng 35%. Đây là trực giác đằng sau "lỗi cộng dồn".</p>
</div>

<div class="mcq-item" data-correct="3">
<p class="mcq-q">7. Theo nhóm HAL, đâu KHÔNG phải một mặt của độ tin cậy của agent?</p>
<label class="mcq-opt"><input type="radio"><span>Nhất quán giữa các lần chạy cùng một việc</span></label>
<label class="mcq-opt"><input type="radio"><span>Bền vững trước thay đổi nhỏ trong prompt hay công cụ</span></label>
<label class="mcq-opt"><input type="radio"><span>Hỏng một cách dễ đoán, dễ khắc phục</span></label>
<label class="mcq-opt"><input type="radio"><span>Chạy nhanh hơn con người</span></label>
<p class="mcq-explain">Ba mặt là nhất quán, bền vững và lỗi dễ đoán. Tốc độ không nằm trong định nghĩa độ tin cậy này.</p>
</div>

<button type="button" class="mcq-submit">Nộp bài</button>
<button type="button" class="mcq-retry" hidden>Làm lại</button>
<p class="mcq-result"></p>
</div>

## Đọc thêm

- Yao và cộng sự — [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629) (2022)
- Wang và cộng sự — [Self-Consistency Improves Chain of Thought Reasoning in Language Models](https://arxiv.org/abs/2203.11171)
- Shinn và cộng sự — [Reflexion: Language Agents with Verbal Reinforcement Learning](https://arxiv.org/abs/2303.11366)
- Park và cộng sự — [Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442)
- Wang và cộng sự — [Voyager: An Open-Ended Embodied Agent with Large Language Models](https://arxiv.org/abs/2305.16291)
- Zhang, Yu & Yang — [Attacking Vision-Language Computer Agents via Pop-ups](https://arxiv.org/abs/2411.02391) (2024)
- Anthropic — [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents): một góc nhìn thực hành về khi nào dùng workflow, khi nào dùng agent
