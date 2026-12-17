# Module "Mô phỏng" — bản thiết kế

_Ngày: 2026-12-17 · Trạng thái: chờ duyệt · Nội dung đầu tiên: trọn khóa Stanford CS329Z "Engineering AI Agents", làm theo 5 đợt_

> Tệp này nằm ở `specs/` (ngoài `docs/`) vì mọi thứ trong `docs/` đều được MkDocs xuất bản lên site.

## 1. Mục đích và lý do

Thêm vào "Kho tài liệu" (MkDocs Material) một **tab mới "Mô phỏng"**, đặt cạnh Trang chủ · Lộ trình Pentest · Bài viết. Mỗi bài trong tab là một **mô phỏng tương tác isometric 2.5D, chia theo từng bước**. Mục đích là giải thích những luồng khó hình dung bằng chữ, ví dụ gói tin đi qua mạng hay một cuộc tấn công diễn ra từng bước.

Cảm hứng lấy từ os-visualized.vercel.app. Ta chỉ học **kỹ thuật** (SVG isometric vẽ bằng code, camera theo bước) và **bố cục** (sân khấu + thẻ giải thích + thanh bước). Ta **không** sao chép hình vẽ, màu sắc hay code của trang đó.

Tài liệu này mô tả **khung**: engine, bố cục bài học, trang tổng và cách viết bài mới. Khung này dùng được cho mọi chủ đề. Nội dung bài đầu tiên sẽ theo chủ đề người dùng gửi.

## 2. Mục tiêu

- **Bố cục bài học 3 vùng:**
  - sân khấu mô phỏng;
  - thẻ giải thích của bước hiện tại, kèm danh sách "Bạn sẽ học";
  - thanh bước 1…N với nút Trước/Tiếp.
- **Engine SVG isometric dùng chung.** Thêm bài mới gồm: **1 tệp `.md`** (phần chữ), **1 tệp `.js`** (khai báo cảnh), **1 mục** trong tệp danh mục của khóa và **1 dòng** `nav` — không phải sửa engine. _(Quyết định của Claude sau vòng thẩm định: trang tổng cần biết chương, số bước, mô tả của mọi bài mà không có bước build, nên cần một tệp danh mục.)_
- **Chạy hoàn toàn trên pipeline hiện tại:** Cloudflare chạy `pip install -r requirements.txt && mkdocs build`, không có Node, không có bước build JS.
- **Tích hợp như phần còn lại của site:**
  - theo giao diện sáng/tối (`slate`);
  - tiếng Việt;
  - phần chữ của bài tìm được bằng ô tìm kiếm của site;
  - chuyển trang tức thì (`navigation.instant`) không lỗi.
- **Tiến độ học lưu trong trình duyệt** (localStorage), giống `pentest.js`.

## 3. Không làm (non-goals)

- Không dùng WebGL/Three.js. Không xoay góc nhìn tự do (người dùng đã chọn SVG isometric).
- Không backend, không tài khoản. Tiến độ không đồng bộ giữa các máy.
- Không làm Playground hay Exercises riêng như trang mẫu. Để giai đoạn sau.
- Không đa ngôn ngữ.
- Chưa nhúng mô phỏng vào các bài Pentest hiện có. Engine cần thiết kế sao cho sau này nhúng được, nhưng lần này không làm.

## 4. Những điều coi là thất bại dù vẫn "chạy được" (anti-goals)

- **Làm hỏng site hiện có.** Ví dụ: tìm kiếm, chuyển trang tức thì, `pentest.js` / `extra.js`, giao diện các trang khác bị ảnh hưởng.
- **Mô phỏng giật, nóng máy trên điện thoại,** hoặc vẫn chạy ngầm khi tab không hiển thị.
- **Thêm một bài mới mà phải sửa engine.**
- **Khi JS lỗi hoặc bị tắt thì không đọc được chữ của bài.** Phần chữ phải luôn đọc được theo thứ tự.
- **Nội dung sai so với khóa gốc**, hoặc khẳng định điều không có trong slide, bài đọc hay trang khóa học. Ví dụ minh họa tự nghĩ ra thì phải trông rõ là ví dụ.
- **Chép nguyên slide hay hình của Stanford.**

## 5. Ràng buộc

- MkDocs 1.6.1, Material 9.8.0. Không có `custom_dir` (có thể thêm nếu cần).
- JS cùng phong cách với `docs/javascripts/*.js`:
  - script thường bọc trong IIFE;
  - khởi tạo lại qua `window.document$.subscribe(init)`;
  - dọn listener và timer cũ khi chuyển trang.
- CSS dùng biến sẵn có (`--g1/--g2/--g3`, `--card-*`, `--md-default-fg-color*`) và có biến thể `[data-md-color-scheme="slate"]`.
- Phím tắt không được đụng với Material. Material đã dùng `/`, `s`, `f` cho tìm kiếm, `p`, `,`, `n`, `.` cho chuyển trang.
- Kiểm tra bằng `python -m mkdocs build --strict` phải sạch.

## 6. Các hướng đã cân nhắc

| Hướng | Ưu | Nhược |
|---|---|---|
| **A. SVG isometric, JS thuần đặt trong `docs/`** ✅ | Giống cảm giác trang mẫu. Nhẹ, chữ sắc nét. Đổi theme bằng biến CSS. Không cần build Node. | Không xoay góc nhìn tự do. |
| B. Three.js (WebGL) nhúng vào trang MkDocs | Có 3D thật, ánh sáng, xoay và zoom. | Thêm ~600 KB. Chữ trong 3D kém nét. Viết cảnh chậm. Tốn pin điện thoại. |
| C. Ứng dụng Vite riêng (kiểu trang mẫu), gắn link vào nav | Toàn quyền bố cục. | Cần Node trong pipeline Cloudflare. Tách khỏi header, tìm kiếm và theme của site. |

**Người dùng chọn A.** B bị loại vì nặng và không cần thiết với kiểu minh họa này. C bị loại vì phá pipeline build và làm module tách rời khỏi site.

## 7. Thiết kế

### 7.1 Điều hướng và tệp

- Mục mới trong `nav` của `mkdocs.yml`, đặt ngay sau "Lộ trình Pentest":
  ```yaml
  - Mô phỏng:
      - mo-phong/index.md
      - "<Tên khóa>":
          - mo-phong/<khoa>/index.md
          - "<Chương>":
              - "<Tên bài>": mo-phong/<khoa>/<bai>.md
  ```
- Các tệp:
  - `docs/mo-phong/index.md`: trang của tab (danh sách khóa).
  - `docs/mo-phong/<khoa>/index.md`: bản đồ khóa.
  - `docs/mo-phong/<khoa>/<bai>.md`: một tệp cho mỗi bài; `slug` = `<khoa>/<bai>`.
  - `docs/javascripts/sim/engine.js`: lõi gồm phép chiếu, lớp, camera, dòng thời gian, điều khiển, tiến độ.
  - `docs/javascripts/sim/shapes.js`: thư viện hình khối.
  - `docs/javascripts/sim/lessons/<slug>.js`: khai báo cảnh của từng bài.
  - `docs/javascripts/sim/courses/<khoa>.js`: **danh mục khóa học** — `Sim.course("<khoa>", { title, chapters: [{ title, lessons: [{ slug, title, short, icon, steps, ready, video, slides }] }] })`. Engine tải tệp này khi cần, theo phần `<khoa>` của `data-sim`, hoặc theo `data-course` trên trang bản đồ khóa. Trang tổng, menu khóa học trong bài, nút "Bài tiếp theo" và thanh tiến độ đều đọc từ đây. Nếu số bước thực tế của một bài khác `steps` trong danh mục, engine ghi cảnh báo ra console để builder sửa.
  - `docs/stylesheets/sim.css`.
- `nav` lồng theo khóa → chương → bài (Material hiển thị được nhiều cấp), ví dụ `Mô phỏng → CS329Z → Chương 2 · Khối xây dựng → RAG`.
- `mkdocs.yml` chỉ khai báo thêm `sim.css`, `engine.js` và `shapes.js`. Tệp cảnh của mỗi bài được engine **tải khi cần**: engine đọc `data-sim="<slug>"` rồi chèn `<script>` với đường dẫn tính tương đối từ `src` của `engine.js`. Nhờ vậy khi thêm bài mới không phải sửa `extra_javascript`, và trang nào chỉ tải cảnh của trang đó.

### 7.2 Trang bài học (`docs/mo-phong/<slug>.md`)

Front matter gồm `title`, `description`, `hide: [navigation, toc]`. Phần thân là Markdown, nên ô tìm kiếm của site đọc được:

```markdown
<div class="sim-lesson" data-sim="<slug>" markdown>

<div class="sim-goals" markdown>
- Mục tiêu 1
- Mục tiêu 2
</div>

<section class="sim-step" data-tag="Khái niệm" data-goal="1" markdown>
## Tên bước 1
Đoạn giải thích… có thể dùng **in đậm**, bảng, admonition (`!!! tip "Insight"`).
</section>

<section class="sim-step" data-tag="Cách hoạt động" data-goal="2" markdown>
## Tên bước 2
…
</section>

</div>
```

**Khi có JS**, engine dựng bố cục từ các phần trên:

- Desktop (≥ 960px):
  - phần bài chiếm toàn bộ chiều ngang bên dưới header và tab của site, cao bằng một màn hình, trang không cuộn;
  - sân khấu ~62% bên trái;
  - bên phải xếp từ trên xuống: thẻ bước (nhãn `data-tag`, tiêu đề, nội dung tự cuộn nếu dài), rồi khối "Bạn sẽ học" (mục ≤ `data-goal` hiện dấu ✓, mục kế tiếp được làm nổi);
  - thanh bước ở đáy: các nút số (nút hiện tại có tên ngắn lấy từ tiêu đề bước), cạnh đó là ‹ Trước / Tiếp ›.
- Màn hình hẹp (< 960px):
  - sân khấu ở trên (tỉ lệ ~4:3), thẻ bước ở dưới, trang cuộn bình thường;
  - thanh bước dính ở đáy màn hình.
- Cách làm phần bài rộng hết màn hình (CSS `:has()` hay template override) do builder quyết. Điều kiện: không ảnh hưởng các trang khác.

**Khi không có JS:** mọi bước hiện tuần tự như một bài viết thường.

**Phần cuối bài** (nằm dưới vùng mô phỏng, cuộn xuống mới thấy, là Markdown thường ngoài `div.sim-lesson`):

- **Tài liệu gốc:** thẻ video bài giảng theo đúng mẫu `.video-grid` / `.video-card` của Lộ trình Pentest, link slide PDF, danh sách bài đọc của buổi đó.
- **Tự kiểm tra:** 6–8 câu trắc nghiệm có chấm điểm, dùng lại markup `.mcq-quiz` mà `pentest.js` đã xử lý. Lưu ý: khi nộp quiz, `pentest.js` còn dừng "buổi học Pentest" đang chạy — builder phải chặn hiệu ứng phụ này ngoài trang `/pentest/` (không làm hỏng hành vi hiện có ở trang Pentest).
- **Đọc thêm:** link mở rộng nếu có.
- Thuật ngữ mới (RAG, MCP, BM25, HNSW…) thêm vào `includes/abbreviations.md` để có tooltip trên toàn site.

**Điều hướng trong bài:**

- Mỗi bước có hash `#buoc-<n>`. Mở link sẽ vào thẳng bước đó, và nút Back/Forward của trình duyệt đi qua các bước.
- Phím ← / → chuyển bước, Space để tạm dừng hoặc chạy tiếp. Các phím này bị bỏ qua khi con trỏ đang ở ô nhập liệu hoặc khi ô tìm kiếm đang mở.
- Bước cuối có nút "Hoàn thành ✓" và gợi ý bài tiếp theo.

### 7.3 Engine

**Phép chiếu isometric.** Đơn vị là ô lưới `(x, y, z)` và được đổi ra tọa độ màn hình theo công thức `sx = (x − y)·cos30°·S`, `sy = (x + y)·sin30°·S − z·S`.

**5 lớp SVG, từ dưới lên:**

| Lớp | Chứa gì |
|---|---|
| `floor` | bóng đổ mờ, ô nền |
| `rings` | vòng sáng khi làm nổi một vật |
| `scene` | vật thể, sắp xếp theo độ sâu `x + y + z` |
| `labels` | nhãn chữ, luôn nằm trên |
| `fx` | gói tin bay, tia sáng, dòng chảy trên đường nối |

Nền là lưới isometric mờ dần ra rìa.

**Màu sắc.**

- Mọi màu lấy từ biến CSS (`--sim-*`), dựa trên indigo/tím/hồng của site. Mỗi khối có 3 sắc độ cho mặt trên, mặt trái và mặt phải.
- Đổi sáng/tối chỉ cần đổi biến, không phải vẽ lại.
- Thêm vài màu ngữ nghĩa: an toàn (xanh lá), nguy hiểm/kẻ tấn công (đỏ), cảnh báo (hổ phách).

**Thư viện hình khối (`shapes.js`).** Mỗi hình là một hàm nhận tham số và trả về một nhóm `<g>`.

- Bộ cơ bản luôn có: bệ/hộp chữ nhật có nhãn mặt bên, nhãn sàn, đường nối có hướng (có thể bật dòng chảy), gói tin (khối nhỏ có chữ), bong bóng chú thích.
- Bộ theo chủ đề: chỉ vẽ những hình mà đợt đang làm cần. Với đợt 1 (CS329Z chương 1–2), ví dụ: chip "LLM", khối token, cột xác suất, chồng tài liệu/chunk, đám điểm vector, đồ thị nhiều tầng (HNSW), cơ sở dữ liệu, hộp công cụ, máy chủ MCP, người dùng, đồng hồ/dòng thời gian.
- Bài sau cần hình mới thì thêm vào `shapes.js`. Đây là phần mở rộng thư viện, không phải sửa engine.

**Khai báo cảnh (`lessons/<slug>.js`).** Mỗi bài gọi `Sim.register("<slug>", { entities, steps })`.

- `entities`: danh sách `{ id, shape, at: [x,y,z], props, info }`. Trường `info` là 1–2 câu tiếng Việt, hiện ra khi người dùng bấm vào vật.
- `steps[i]` tương ứng với `section.sim-step` thứ i và gồm:
  - `camera`: danh sách `id` cần đưa vào khung hình (có thể kèm `zoom`), hoặc một khung cụ thể.
  - `show` / `hide` / `highlight`: danh sách `id`.
  - `timeline`: danh sách hành động có mốc thời gian, ví dụ `{ at, move: id, to: [x,y,z] | id, dur }`, `{ at, emit: "packet", from, to, label }`, `{ at, pulse: id }`, `{ at, set: { id: props } }`, cùng tùy chọn `loop: true`.
  - `controls` (tùy chọn): `[{ type: "toggle" | "choice" | "range", key, label, options }]` và hàm `onChange(state, api)`. Hàm này đổi trạng thái cảnh hoặc chạy lại dòng thời gian, ví dụ bật/tắt tường lửa để xem gói tin bị chặn.
- Hai bước khác nhau ở cùng một vật thì engine nội suy chuyển tiếp: vật hiện/ẩn mờ dần, vật di chuyển trượt tới vị trí mới.

**Camera.** Mỗi lần đổi bước, `viewBox` được tween trong ~700 ms với easing in-out. Khi khung sân khấu đổi kích thước, camera tự canh lại cho vừa.

**Vòng chạy.**

- Dùng một vòng `requestAnimationFrame` duy nhất.
- Tự dừng khi tab bị ẩn (`visibilitychange`) hoặc khi sân khấu ra khỏi màn hình (IntersectionObserver).
- Có nút và phím Space để tạm dừng, kèm nhãn "Đang tạm dừng".
- Với `prefers-reduced-motion`: không lặp, không bay. Mỗi bước nhảy thẳng tới trạng thái cuối.

**Tương tác.**

- Rê chuột hoặc focus vào vật có `info` thì vật được làm nổi và hiện tên.
- Bấm vào thì hiện một ô nhỏ chứa `info`.
- Các điều khiển của bước nằm trong một hàng nhỏ ở góc sân khấu.

**Vòng đời với chuyển trang tức thì.** Khởi tạo qua `document$.subscribe`. Trước khi dựng bài mới, engine hủy hết rAF, observer và listener của bài cũ. Không có listener nào bị nhân đôi sau nhiều lần chuyển trang.

**Khả năng truy cập.**

- SVG có `role="img"` và `aria-label` bằng tiêu đề bước.
- Vật tương tác được có `tabindex="0"`.
- Thẻ bước là HTML thật.
- Thanh bước có `aria-current`.

**Hiệu năng.** Mục tiêu ≤ ~40 vật mỗi cảnh. Chỉ đổi `transform` và `opacity` của các nhóm đang chuyển động. Engine cộng thư viện hình nên vào khoảng ≤ 60 KB chưa nén.

### 7.4 Trang tổng của module và bản đồ khóa học

- `docs/mo-phong/index.md` (trang của tab): phần mở đầu (hero) theo kiểu `hero-sec` của Lộ trình Pentest, giới thiệu ngắn và cách dùng (←/→, Space, bấm vào vật), rồi **thẻ các khóa** (hiện có 1: CS329Z). Sau này thêm khóa khác chỉ cần thêm thẻ.
- `docs/mo-phong/cs329z/index.md` (**bản đồ khóa**): giới thiệu khóa, giảng viên, yêu cầu tiên quyết, 2 bài tập lớn (HW1 tự xây agent harness không dùng framework; HW2 thiết kế bộ đánh giá một agent), cách chấm điểm tóm tắt, rồi lưới bài học và mục "Buổi khách mời".
- Lưới thẻ bài học, nhóm theo chương, **dựng từ tệp danh mục khóa** (mục 7.1). Bài chưa làm hiện thẻ mờ "Sắp có" (cờ `ready: false` trong danh mục) — chúng **không** có trong `nav` vì `mkdocs build --strict` sẽ báo lỗi khi `nav` trỏ tới tệp chưa có. Mỗi thẻ có biểu tượng, tên, mô tả 1 dòng, số bước và thanh tiến độ. Khi chưa có JS, trang vẫn có danh sách link bài viết tay ngắn gọn.
- Tiến độ lưu trong localStorage, khóa `sim-progress-v1`, dạng `{ last: slug, lessons: { [slug]: { seen: [số bước đã xem], done: bool } } }`. Trường `last` dùng cho nút "Tiếp tục".
- Có nút "Tiếp tục bài đang học" nếu có bài dở.

### 7.5 Nội dung đầu tiên: khóa CS329Z

Nguồn: [cs329z.stanford.edu](https://cs329z.stanford.edu/) (lịch học, mô tả từng bài, bài đọc), slide PDF của từng bài, các bài báo trong danh sách đọc. **Claude viết phần chữ tiếng Việt và vẽ cảnh**; người dùng đọc duyệt. Không chép nguyên slide hay hình của Stanford — chỉ tóm tắt bằng lời mình và dẫn link nguồn.

**Phạm vi (người dùng chọn): trọn khóa, làm theo đợt.**

#### Cấu trúc: 9 chương, 16 bài mô phỏng + 3 buổi khách mời

Mỗi bài giảng có nội dung của khóa thành một bài mô phỏng. Slug theo dạng `cs329z/<ten-bai>`.

| Chương | Bài | Bài giảng gốc | Slide |
|---|---|---|---|
| 1 · Nền tảng | 1. Agentic system là gì? | Introduction — What Are Agentic Systems? | lecture01 |
| | 2. LLM cho người xây agent | LLMs for Builders | lecture02 |
| 2 · Khối xây dựng | 3. RAG — truy xuất để trả lời | Retrieval-Augmented Generation | lecture03 |
| | 4. Tool use, Function calling & MCP | Tool Use & Function Calling | lecture04 |
| 3 · Framework & thiết kế | 5. Framework & điều phối | Frameworks & Orchestration | lecture05 |
| | 6. Mẫu thiết kế agent | Agent Design Patterns & Scaffolds | lecture06 |
| 4 · Bộ nhớ & đa agent | 7. Kiến trúc bộ nhớ | Agent Memory Architectures | lecture07 |
| | 8. Hệ đa agent | Multi-Agent Systems | lecture08 |
| 5 · Tối ưu | 9. Tối ưu prompt & trọng số | Optimization | lecture09 |
| 6 · Dữ liệu | 10. Agent cần dữ liệu gì? | What Data Do Agents Need? | lecture11 |
| | 11. Chọn lọc & chất lượng dữ liệu | Data Selection & Quality | lecture12 |
| 7 · Đánh giá | 12. Nền tảng đánh giá & thiết kế benchmark | Evaluation Fundamentals & Benchmark Design | lecture13 |
| | 13. LLM-as-Judge & hạ tầng đánh giá | LLM-as-Judge & Evaluation Infrastructure | lecture15 |
| 8 · An toàn | 14. An toàn & guardrails | Agent Safety & Guardrails | lecture17 |
| 9 · Coding & Proactive | 15. Coding agent | Coding & Software Agents | lecture18 |
| | 16. Agent chủ động | Proactive Agents | lecture19 |

**Buổi khách mời** (Terminal-Bench — có slide lecture10; Andrew Ng; SWE-bench) nằm trong mục riêng của bản đồ khóa: thẻ video + vài dòng tóm tắt, **không có mô phỏng**. Claude không xem/nghe được video, nên tóm tắt chỉ dựa trên mô tả chính thức trên trang khóa học (và slide với Terminal-Bench); trang phải nói rõ điều đó.

#### 5 đợt

| Đợt | Nội dung | Slide cần đọc |
|---|---|---|
| **1** | Engine + trang module + bản đồ khóa (đủ 16 thẻ, bài chưa làm hiện "Sắp có") + khách mời + **Chương 1–2 (Bài 1–4)** | lecture01–04 (~35 MB) |
| 2 | Chương 3–4 (Bài 5–8) | lecture05–08 (~73 MB) |
| 3 | Chương 5–6 (Bài 9–11) | lecture09, 11, 12 (~39 MB) |
| 4 | Chương 7–8 (Bài 12–14) | lecture13, 15, 17 (~33 MB) |
| 5 | Chương 9 (Bài 15–16) | lecture18, 19 (~18 MB) |

Mỗi đợt: lập kế hoạch → làm → kiểm tra (mục 8) → hỏi người dùng trước khi đẩy lên `main` (mục 7.6). Slide tải về thư mục tạm của phiên, **không** commit vào repo. Mỗi lần tải cần người dùng cho phép.

#### Khuôn mỗi bài ("chi tiết hơn" trang mẫu)

- **8–12 bước** (trang mẫu dùng 7). Nhãn bước: Khái niệm · Cách hoạt động · Thử tay · So sánh · Lỗi thường gặp · Tóm tắt.
- **Ít nhất 2 bước "Thử tay"** có `controls` làm thay đổi mô phỏng.
- Mỗi thẻ bước: phần chính ngắn gọn (khoảng ≤ 150 chữ) cộng thêm ít nhất một khối phụ: bảng nhỏ, đoạn code/JSON ngắn, hộp "Insight" hoặc "Ví dụ thực tế".
- Bước cuối là "Tóm tắt" và nối sang bài kế tiếp.
- Phần cuối bài: tài liệu gốc, 6–8 câu tự kiểm tra, đọc thêm (mục 7.2).

#### Dàn ý đợt 1 (bản nháp)

Lấy từ mô tả chính thức của từng bài giảng. Sẽ chỉnh lại sau khi đọc slide: nếu slide nhấn mạnh khác, theo slide.

**Bài 1 · Agentic system là gì?** (~9 bước)

1. Từ một mô hình đến hệ thống AI phức hợp: khối "LLM" đơn tách thành LLM + retriever + công cụ + optimizer nối với nhau.
2. Lịch sử ngắn của agent, dạng dòng thời gian isometric.
3. Giải phẫu agent: lõi LLM ở giữa, quanh là 4 bệ (suy luận, bộ nhớ, công cụ, môi trường).
4. Vòng lặp agent: quan sát → suy nghĩ → hành động → kết quả; gói tin chạy vòng.
5. **Thử tay:** Workflow hay Agent? Công tắc chuyển giữa "đường đi cố định do code quyết" và "LLM tự chọn bước tiếp", cùng một yêu cầu.
6. Ví dụ một compound AI system thực tế.
7. Bốn thách thức: độ tin cậy, huấn luyện, an toàn, đánh giá.
8. **Thử tay:** lỗi cộng dồn. Thanh trượt số bước và tỉ lệ đúng mỗi bước; xem xác suất cả chuỗi thành công giảm thế nào.
9. Tóm tắt và bản đồ 9 chương của khóa.

**Bài 2 · LLM cho người xây agent** (~9 bước)

1. LLM sinh từng token.
2. **Thử tay:** chiến lược giải mã. Thanh trượt temperature / top-p làm thanh xác suất token đổi theo.
3. Attention: mỗi token "nhìn" các token khác.
4. Độ dài ngữ cảnh và chi phí. **Thử tay:** chuyển giữa attention đầy đủ và linear/hybrid.
5. Dây chuyền pretraining → post-training.
6. Suy luận lúc chạy và test-time scaling.
7. **Thử tay:** đầu ra có cấu trúc và constrained decoding. Bật ngữ pháp JSON thì token không hợp lệ bị che.
8. Context engineering: cửa sổ ngữ cảnh như một chiếc hộp gồm system prompt, công cụ, lịch sử, tài liệu truy xuất; thêm nữa thì tràn.
9. Tóm tắt.

**Bài 3 · RAG** (~12 bước)

1. Vì sao cần truy xuất.
2. Toàn cảnh pipeline: lập chỉ mục → truy xuất → xếp hạng lại → sinh câu trả lời.
3. **Thử tay:** chunking, đổi kích thước chunk.
4. Contextual retrieval và RAPTOR (cây tóm tắt).
5. Embedding và không gian vector.
6. HNSW: đồ thị nhiều tầng, đường tìm kiếm đi xuống từng tầng.
7. BM25 (từ khóa) và DPR (dense).
8. **Thử tay:** chọn BM25 / Dense / Hybrid và xem thứ hạng tài liệu đổi.
9. Xếp hạng lại và ColBERT (late interaction).
10. Agentic RAG: Self-RAG, Search-R1.
11. Lỗi thường gặp.
12. Tóm tắt.

**Bài 4 · Tool use, Function calling & MCP** (~10 bước)

1. Vì sao LLM cần công cụ.
2. Toolformer.
3. Một vòng function calling: schema → mô hình sinh JSON → runtime chạy → kết quả quay về.
4. **Thử tay:** câu hỏi khác nhau thì mô hình chọn công cụ khác nhau.
5. Mở rộng tới hàng nghìn API: Gorilla, ToolLLM.
6. Giao diện chuẩn: REST → function calling → MCP.
7. MCP: host · client · server; tools / resources / prompts.
8. Đánh giá: BFCL, ToolBench, τ-bench.
9. **Thử tay:** lỗi thường gặp (sai tham số, gọi công cụ không tồn tại, lặp vô tận).
10. Tóm tắt.

### 7.6 Cách đưa lên site

Làm trên một nhánh riêng, kiểm tra cục bộ (mục 8), rồi **hỏi người dùng trước khi commit/push lên `main`** — vì Cloudflare build ngay khi có push, tức là lên site thật. _(Quyết định của Claude.)_

## 8. Kiểm tra trước khi báo xong

- `python -m mkdocs build --strict` sạch.
- Xem trên trình duyệt ở 3 độ rộng (1440 / 1024 / 375) và cả hai theme sáng/tối. Không có lỗi console.
- Chuyển qua lại bài mô phỏng ↔ trang khác bằng chuyển trang tức thì nhiều lần: không nhân đôi listener, không còn rAF chạy ngầm.
- Phím tắt, hash từng bước, nút Back của trình duyệt, chế độ giảm chuyển động, tắt JS (chữ vẫn đọc được).
- Các trang cũ (Trang chủ, Pentest, Blog) vẫn hiển thị như trước.

## 9. Để builder tự quyết

- Hình vẽ chi tiết của từng khối, đường cong easing, thời lượng animation.
- Cách tách nhỏ các hàm trong `engine.js`.
- Kỹ thuật làm phần bài rộng hết màn hình.
- Biểu tượng hoặc ảnh nhỏ cho thẻ ở trang tổng.
- Tên ngắn trên thanh bước: lấy từ tiêu đề, hoặc thêm `data-short` khi tiêu đề dài.
