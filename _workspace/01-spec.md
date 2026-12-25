# 01 · Spec — "Sprout": web app quản lý lớp cho giáo viên tiểu học

> **2026-12-25: ĐÃ BỎ "Bàn giao lên lớp 6" theo yêu cầu GV** (app chỉ dành cho tiểu học theo chương trình Việt Nam). Mọi chỗ nhắc QĐ 19, US-21, M8 bàn giao, route `/lop/[maLop]/ban-giao`, "Hạn bàn giao" bên dưới giữ lại làm lịch sử quyết định, không còn hiệu lực; phần Báo cáo, Tìm kiếm của M8 vẫn giữ.

Ngày: 2026-12-02 · Người viết: product-planner · Trạng thái: **v2** — v1 người dùng đã duyệt (QĐ 1–13); v2 cập nhật mục 3–11 theo QĐ 14–19 (2026-12-02) và sửa điểm lệch D1–D5 trong `00-status.md`. **Bảng milestone mới (mục 8) người dùng đã duyệt, giữ nguyên** (QĐ 21); QĐ 20–21 thêm 2026-12-02. Tên cũ trong wireframe là "Lớp Vui"; tên chính thức là **Sprout** (QĐ 11).

---

## 1. Bối cảnh

- Người dùng là **giáo viên tiểu học**. Họ cần một web app để **quản lý lớp**, không phải app học tập cho học sinh (phạm vi này thay cho mô tả ban đầu trong harness).
- Tên app: **Sprout** (QĐ 11), slogan **"Grow every lesson"** (QĐ 12). Wireframe gốc mang tên "Lớp Vui", slogan "Dạy · Kết nối · Theo dõi"; hai tên này chỉ còn để truy vết. Giao diện tiếng Việt, có chữ tiếng Anh nhỏ đi kèm (song ngữ nhẹ).
- Tài nguyên có sẵn trong thư mục:
  - `design/wireframe/Lop Vui - Wireframe va Mockup (standalone).html`: wireframe và mockup (bản gốc mang tên "Lớp Vui") của 8 màn hình cùng trang đăng nhập. Đây là **nguồn chính** về bố cục và nội dung.
  - `design/wireframe/template - 1.jpg`: tham khảo phong cách. Nền nhạt, sidebar trắng, banner chào có linh vật 3D, thẻ bo tròn. (Màu chủ đạo nay là xanh lá theo logo Sprout, QĐ 11.)
  - `design/landing-page/morning.jpg` (đại dương, rùa biển) và `afternoon.jpg` (đom đóm, xanh lá tối): banner và trang đăng nhập **đổi theo giờ: ban ngày / ban đêm** (QĐ 10, 12).
  - `design/brand/sprout-logo.png`: logo Sprout.
  - `documents/`: SGK lớp 5 gồm Toán 5 (2 tập), Tiếng Việt 5 (2 tập) và Mĩ thuật 5. Dùng làm **dữ liệu chương trình** (danh sách bài theo tuần/tiết) cho Giáo án và Tiến độ chương trình.
  - `documents/Điều lệ trường tiểu học 2026 - dành cho giáo viên lớp 5.md` *(thêm 2026-12-02)*: tổng hợp Điều lệ trường (TT15/2026, hiệu lực 10/5/2026, thay TT28/2020) và TT89/2026 về đánh giá/học bạ số — sĩ số, hồ sơ GVCN, nguyên tắc đánh giá, chuyển trường, bàn giao lên lớp 6. Nguồn thứ cấp (báo, trang pháp luật), **số Điều/khoản cần đối chiếu văn bản gốc**. Căn cứ của QĐ 14–19.
- Thứ nào chưa có thì tìm trên web (xem mục 9). Hình chưa chốt thì để placeholder (xem mục 10).

## 2. Quyết định đã chốt (từ người dùng)

1. App **quản lý lớp dành cho giáo viên** tiểu học.
2. Xây dựng **dựa trên tài nguyên có sẵn trong folder** (wireframe, mockup, ảnh phong cách, SGK).
3. Phần nào **thiếu thì tìm hoặc tải trên web**, chỉ dùng nguồn có giấy phép phù hợp.
4. **Hình chưa chốt để placeholder**, người dùng tự thay sau.
5. *(Chốt 2026-12-02)* **Khối lớp 5**, dữ liệu mẫu lớp 5A; chương trình lấy từ SGK lớp 5.
6. *(Chốt 2026-12-02)* Sổ điểm **làm theo quy định tiểu học** (TT27 sửa đổi bởi TT89/2026) → màn "Sổ theo dõi kết quả", sửa lại mockup.
7. *(Chốt 2026-12-02)* Người dùng là **giáo viên chủ nhiệm 1 lớp chính**; app vẫn cho thêm lớp khác.
8. *(Chốt 2026-12-02)* **Làm cho lớp 5 trước**; các khối khác để sau.
9. *(Chốt 2026-12-02)* Người dùng **chưa chắc** về cách đánh giá → Sổ theo dõi kết quả **làm tạm** theo TT27/TT89. Thiết kế và code sao cho **dễ đổi cấu hình cột/mức đánh giá** (cấu hình tập trung, không hard-code rải rác).
10. *(Chốt 2026-12-02)* **Trang đăng nhập có 2 giao diện tự đổi theo giờ thực**: ban ngày = giao diện sáng, linh vật **rùa biển** (phong cách `design/landing-page/morning.jpg`); ban đêm = giao diện tối, linh vật **đom đóm** (phong cách `design/landing-page/afternoon.jpg`). Áp dụng hiệu ứng **liquid glass** (kính mờ trong suốt, viền sáng, khúc xạ nhẹ) cho thẻ đăng nhập. Hình linh vật để placeholder nếu chưa có ảnh chốt; tạm có thể dùng chính 2 ảnh trong `design/landing-page/` làm nền.
11. *(Chốt 2026-12-02)* **Tên app chính thức: "Sprout"** (thay cho "Lớp Vui" trong wireframe). Logo: `design/brand/sprout-logo.png` (mầm cây 2 lá + chữ "Sprout" xanh đậm; ảnh gốc chỉ 232×123px → cần bản lớn/SVG sau, tạm dùng ảnh này). Màu lấy từ logo: xanh đậm ≈ `#115229` (chữ, rễ), xanh lá vừa ≈ `#2A9A5A` (lá trái), xanh non ≈ `#A3D96B` (lá phải) → **màu thương hiệu chủ đạo chuyển sang xanh lá** thay cho xanh dương của wireframe/template. Slogan "Dạy · Kết nối · Theo dõi" giữ tạm nếu người dùng chưa đổi.
12. *(Chốt 2026-12-02, sau khi duyệt 03-design.md)* Sidebar **không** thêm mục "Học sinh" riêng. Banner chào Trang chủ **đổi theo giờ** như trang đăng nhập (ngày = rùa biển, đêm = đom đóm). **Slogan: "Grow every lesson"** (tiếng Anh, giữ nguyên văn).
13. *(Chốt 2026-12-02)* Giai đoạn đầu **lưu dữ liệu trên máy (IndexedDB) + sao lưu/khôi phục bằng file**; đăng nhập thật + đám mây để M7.

> **QĐ 14–19** (chốt 2026-12-02) lấy từ `documents/Điều lệ trường tiểu học 2026 - dành cho giáo viên lớp 5.md` (tổng hợp báo chí, **chưa đối chiếu văn bản gốc**). Vì vậy mọi con số/mốc dưới đây phải nằm trong **cấu hình sửa được** (cùng chỗ với cấu hình đánh giá ở QĐ 9), không hard-code. Mỗi mục cấu hình ghi kèm nguồn Điều/khoản.

14. *(Chốt 2026-12-02)* **Sĩ số tối đa 35 HS/lớp** (khoản 3 Điều 16, TT15/2026; UBND tỉnh có thể quy định thấp hơn). Dữ liệu mẫu lớp 5A **≤ 35 HS** (thay cho "36 HS" ở các mục dưới; web-developer đã được báo sửa trong M1). Cài đặt có mục **"Sĩ số tối đa"** (mặc định 35) và **cảnh báo** khi thêm HS vượt mức (cảnh báo, không chặn).
15. *(Chốt 2026-12-02)* **Hồ sơ bắt buộc của GVCN chỉ còn Kế hoạch bài dạy (giáo án) + Sổ chủ nhiệm** (khoản 2 Điều 21, TT15/2026). → Thêm chức năng **"Xuất Sổ chủ nhiệm"** (bản in A4/PDF, tổng hợp danh sách HS, thông tin phụ huynh, điểm danh, nhận xét…; mẫu cụ thể chờ product-planner đề xuất). → **Đưa Giáo án lên sớm hơn** trong lộ trình (product-planner sắp lại bảng milestone). **Không làm**: sổ dự giờ, kế hoạch giáo dục của GV, sổ theo dõi và đánh giá HS dạng sổ riêng (không còn trong danh mục).
16. *(Chốt 2026-12-02)* **Nguyên tắc đánh giá** (khoản 2 Điều 22, TT15/2026) áp dụng cho toàn app: **không so sánh/xếp hạng HS** với nhau (không bảng xếp hạng, không "top", không sắp xếp theo điểm); **bảo mật kết quả** (không lộ kết quả HS khi chiếu màn hình, không đưa kết quả vào nơi người khác xem); **nhận xét không bắt buộc, không hình thức** (app không nhắc/đếm số nhận xét, không đặt chỉ tiêu "mỗi tuần"); **không gây áp lực** cho HS, GV, phụ huynh.
17. *(Chốt 2026-12-02)* **Học bạ số theo TT89/2026** (sửa đổi TT27/2020) — bổ sung vào Sổ theo dõi kết quả (M3):
    - Trạng thái **"Miễn"** theo từng môn × từng HS (HS học theo kế hoạch giáo dục cá nhân): môn đó không đánh giá, hiển thị "Miễn".
    - Đánh dấu môn/kỳ dùng **đề chung của Sở** (lớp 5: cuối HK1 và cuối năm; danh sách môn do Sở chọn → cấu hình).
    - Ô **"Hoàn thành chương trình tiểu học"** ở cuối năm cho từng HS.
    - **Ký số nằm ngoài app**; app chỉ chuẩn bị dữ liệu để xuất/nhập vào học bạ số.
    - Ngày ban hành/hiệu lực TT89/2026 **chưa xác minh** (spec mục 9 ghi "hiệu lực 01/12/2026" là **chưa chắc chắn**).
18. *(Chốt 2026-12-02)* **Chuyển trường** (Điều 34 theo bài báo, cần đối chiếu): mỗi HS có **trạng thái Đang học / Chuyển đi / Chuyển đến + ngày**. **Không xoá hồ sơ HS chuyển đi** (giữ điểm danh, nhận xét, kết quả; ẩn khỏi danh sách đang học, xem lại được). Làm trong **M2**. Mốc thủ tục (trả hồ sơ ≤ 3 ngày làm việc, tiếp nhận ≤ 5 ngày) nếu dùng thì để trong cấu hình.
19. *(Chốt 2026-12-02)* **Bàn giao lên lớp 6**: **phiếu bàn giao từng HS** (Toán, Tiếng Việt, Tiếng Anh, phẩm chất – năng lực nổi trội). **Hạn bàn giao do Sở GD&ĐT địa phương quy định** → cấu hình (ví dụ Bắc Ninh năm học 2025–2026: bàn giao trước 15/7, chỉ để tham khảo). Là **milestone mới ở cuối lộ trình** (product-planner thêm vào bảng milestone).

20. *(Chốt 2026-12-02)* **Tuần 1 năm học 2026–2027 bắt đầu thứ Hai 07/09/2026** (thứ Hai sau khai giảng 5/9; người dùng giao orchestrator chọn). Hệ quả: **30/11–04/12/2026 là Tuần 13** (không phải Tuần 12 như giả định trước). Ngày bắt đầu nằm trong **Cài đặt, sửa được**. App M1 đã dùng 07/09/2026 (dev-log D9) nên đã khớp.
21. *(Chốt 2026-12-02)* Người dùng **duyệt thứ tự milestone M1–M9 ở mục 8, giữ nguyên** (không đổi chỗ M4 ↔ M5). Câu hỏi mở 10 đã đóng.
22. *(Chốt 2026-12-02)* **Thiết kế lại trang đăng nhập theo BỐ CỤC của `design/landing-page/morning.jpg`, và liquid glass phải thấy rõ.** Phản hồi người dùng: "Chưa thấy có liquid glass" (thẻ kính hiện đục 72–80% trắng nên trông như thẻ trắng); "trang đăng nhập dùng layout của hình rùa morning.jpg". **Thay thế phần bố cục trang đăng nhập** trong `03-design.md` §7.1 và token kính đăng nhập ở §2.8; phần còn lại của QĐ 10 giữ nguyên (ngày/đêm **tự đổi theo giờ thực**, rùa biển / đom đóm).
    - **Bố cục:** (1) **thanh điều hướng trên cùng**: logo Sprout trái, vài liên kết giữa, nút/công tắc ngày–đêm phải; (2) **tấm kính lớn bên trái** (~55–60% chiều rộng, cao gần hết màn hình, bo góc lớn) chứa: chip "Grow every lesson", tiêu đề lớn 2–3 dòng (dòng cuối màu nhấn), mô tả ngắn, **form đăng nhập**, hàng **3 điểm nổi bật có icon**; (3) **linh vật lớn bên phải** (ngày: rùa biển, đêm: đom đóm — placeholder/ảnh tạm); (4) **thanh số liệu kính ở đáy** (4 số liệu).
    - **Liquid glass:** nền trong suốt thấp (**khoảng 10–25%**), blur + saturate mạnh, **viền sáng dạng gradient**, highlight/specular, bóng mềm. Chữ trắng trên nền biển/rừng tối; **tương phản vẫn đạt AA** (dùng lớp phủ tối nhẹ phía sau kính nếu cần). Có **fallback** khi không hỗ trợ `backdrop-filter` và khi `prefers-reduced-transparency`.
    - Thứ tự làm: web-developer code **sau khi qa-reviewer xong QA M1** (gộp cùng lỗi QA); ui-ux-designer cập nhật §7.1 và §2.8 của `03-design.md` cho khớp **sau khi web-developer làm xong**.

> **Ghi chú đánh số (v2):** QĐ 13 và QĐ 17 nhắc "M7", "M3" theo bảng milestone cũ. Sau khi sắp lại (mục 8): Sổ theo dõi kết quả = **M5**, Đăng nhập + lưu trữ thật = **M9**. Nội dung quyết định không đổi. QĐ 11 nhắc slogan cũ; slogan hiện hành là "Grow every lesson" (QĐ 12).

## 3. Người dùng

| Vai trò | Có trong MVP? | Mô tả |
|---|---|---|
| **Giáo viên** (chủ nhiệm hoặc bộ môn) | Có, là người dùng duy nhất | Dùng chủ yếu trên **laptop hoặc máy tính ở trường/ở nhà** qua trình duyệt Chrome/Edge. Đôi khi mở trên **máy tính bảng hoặc điện thoại** để điểm danh nhanh ngay trong lớp. Có lúc **chiếu màn hình lên TV/máy chiếu** trong lớp → cần chế độ che kết quả (QĐ 16). |
| Phụ huynh | Không | Chỉ xuất hiện dưới dạng **dữ liệu** (tên, SĐT, Zalo) trong hồ sơ học sinh. Nút "Nhắn phụ huynh" chỉ mở Zalo/điện thoại, không có tài khoản phụ huynh. |
| Học sinh | Không | Chỉ là dữ liệu. Không đăng nhập. |
| Ban giám hiệu, GV lớp 6 nhận bàn giao | Không | Không dùng app. Chỉ nhận **bản in/file** do GV xuất (Sổ chủ nhiệm, phiếu bàn giao). |

**Mục tiêu:** giúp giáo viên mỗi ngày tốn ít thời gian hơn cho việc giấy tờ (điểm danh, ghi nhận xét, soạn giáo án, ghi kết quả), có sẵn **2 hồ sơ bắt buộc** (giáo án, Sổ chủ nhiệm — QĐ 15) để in khi cần, thấy ngay học sinh nào cần quan tâm — **mà không tạo áp lực** (QĐ 16).

**Tiêu chí thành công của bản demo MVP:** trên máy giáo viên, mở app → xem tổng quan hôm nay → điểm danh xong lớp 5A **35 học sinh dưới 1 phút** → mở hồ sơ một em, thêm nhận xét → đánh dấu một em "Chuyển đi", em đó biến khỏi danh sách đang học nhưng hồ sơ vẫn xem lại được. Tắt trình duyệt rồi mở lại, dữ liệu vẫn còn.

## 4. User stories

Ký hiệu ưu tiên: **[MVP]** làm trong M1–M2 · **[Mx]** làm ở milestone x (theo bảng mới mục 8).

### 0. Nguyên tắc chung áp dụng cho mọi màn hình (QĐ 16)

**US-00 [MVP, áp dụng mọi milestone]** Là giáo viên, tôi muốn app tôn trọng nguyên tắc đánh giá tiểu học để không vô tình so sánh học sinh hay làm lộ kết quả của các em.
- **Không xếp hạng:** không có bảng xếp hạng, "top N", huy hiệu "học sinh giỏi nhất", điểm trung bình lớp đặt cạnh điểm từng em. Không có tuỳ chọn **sắp xếp danh sách theo điểm/mức đánh giá** (chỉ sắp theo STT, tên, tổ).
- **Thống kê chỉ ở dạng số lượng của cả lớp** (ví dụ "T: 12 · H: 20 · C: 3"), không kèm tên học sinh trong cùng biểu đồ. Biểu đồ trong hồ sơ một em chỉ so em với **chính em** theo thời gian.
- **Chế độ che kết quả (chiếu màn hình):** có một công tắc ở thanh trên. Khi bật: ẩn mức đánh giá, điểm, nhận xét, SĐT phụ huynh trên mọi màn (hiện "•••"); trạng thái giữ khi chuyển màn và sau khi tải lại trang. Tắt lại mới hiện.
- **Nhận xét không bắt buộc:** app **không** đếm, không nhắc, không đặt chỉ tiêu nhận xét (không có câu kiểu "Một câu ngắn mỗi tuần là đủ", không có "Còn 12 em chưa có nhận xét tuần này"). Ô nhận xét để trống là trạng thái bình thường, không đánh dấu đỏ.
- **Không gây áp lực:** không dùng màu đỏ/biểu tượng cảnh báo cho học sinh ở mức "Chưa hoàn thành"/"Cần cố gắng"; dùng màu trung tính. Cảnh báo chỉ dùng cho **việc của giáo viên** (thiếu dữ liệu, vượt sĩ số, sắp tới hạn).
- Kết quả không được đưa vào bất cứ chỗ nào người khác xem được (không chia sẻ link công khai, không ảnh Open Graph có dữ liệu).

### A. Khung app và Trang chủ
**US-01 [MVP]** Là giáo viên, tôi muốn vừa mở app là thấy tổng quan trong ngày (lời chào, lịch dạy hôm nay, sĩ số đã điểm danh, việc cần làm) để biết ngay hôm nay cần làm gì.
- Lời chào thay đổi theo buổi ("Chào buổi sáng/chiều/tối, Cô ..."). Banner **đổi theo giờ: ban ngày = rùa biển, ban đêm = đom đóm** (QĐ 12; ảnh placeholder P1/P2). Giờ chuyển ngày/đêm nằm trong cấu hình.
- Có thẻ thống kê: số lớp, số học sinh **đang học**, số bài cần chấm, tỉ lệ đi học hôm nay. Số liệu khớp với dữ liệu thật trong app. HS đã chuyển đi không được tính.
- Có thẻ "Điểm danh" hiện dạng **33/35**, kèm số vắng có phép và không phép. Nút "Điểm danh nhanh" dẫn tới màn điểm danh của lớp hiện tại.
- Có thẻ "Lịch dạy hôm nay" lấy từ dữ liệu lịch tuần (trước khi có Lịch dạy thì hiện dữ liệu mẫu tĩnh).
- Có sidebar trái theo **danh sách mục của mockup** (chi tiết ở `03-design.md` L8: Trang chủ, Lớp học, Sổ điểm, Lịch dạy, Giáo án, Thư viện, …). **Không có mục "Học sinh" riêng** (QĐ 12) — học sinh mở qua Lớp học hoặc ô tìm kiếm. Mục chưa làm hiện nhãn "Sắp có". Cài đặt mở từ nút bánh răng ở thẻ giáo viên.

**US-02 [MVP]** Là giáo viên, tôi muốn tìm nhanh học sinh theo tên để không phải lật danh sách.
- Gõ ít nhất 2 ký tự vào ô tìm kiếm thì hiện kết quả. Tìm được cả khi gõ **không dấu** (ví dụ "nguyen an" ra "Nguyễn An").
- Bấm vào kết quả thì mở hồ sơ học sinh đó. HS đã chuyển đi vẫn tìm thấy, có nhãn "Đã chuyển đi".
- Ở các milestone sau, ô tìm kiếm tìm được cả giáo án và học liệu.

### B. Lớp học và học sinh
**US-03 [MVP]** Là giáo viên, tôi muốn xem danh sách các lớp tôi phụ trách (tên lớp, môn, sĩ số, tiến độ chương trình) để chọn lớp làm việc.
- Mỗi lớp hiện dạng một thẻ gồm tên lớp, môn, sĩ số **đang học** và % tiến độ chương trình (trước M3 hiện "—").
- Có nút "+ Thêm lớp" để nhập tên lớp, khối và năm học. Lớp mới xuất hiện ngay trong danh sách.

**US-04 [MVP]** Là giáo viên, tôi muốn xem danh sách học sinh của một lớp và lọc theo "Tất cả / Cần quan tâm / Tổ" để theo dõi từng nhóm.
- Bảng gồm các cột: STT, Họ tên, Đi học (số buổi vắng), Kết quả học tập gần nhất, Bài tập, Trạng thái. Sắp xếp chỉ theo STT/tên/tổ (US-00).
- Mặc định chỉ hiện HS **Đang học** và **Chuyển đến**. Có bộ lọc riêng "Đã chuyển đi" để xem lại.
- Bộ lọc "Cần quan tâm" hiện các em bị giáo viên gắn cờ, **hoặc** vắng từ 3 buổi trở lên trong tháng (ngưỡng chỉnh được), **hoặc** có môn ở mức Chưa hoàn thành.
- Thêm, sửa học sinh được. **"Xoá" chỉ dành cho nhập nhầm**: hộp thoại xác nhận nói rõ sẽ xoá cả điểm danh/nhận xét/kết quả, và gợi ý "Nếu em chuyển trường, hãy dùng *Chuyển đi* để giữ hồ sơ".
- Nhập danh sách từ file Excel/CSV: **[M4]**.

**US-05 [MVP]** Là giáo viên, tôi muốn mở hồ sơ một học sinh để thấy đầy đủ thông tin, nhận xét và liên hệ phụ huynh.
- Hồ sơ gồm: ảnh (placeholder chữ cái đầu), mã HS, ngày sinh, **trạng thái học (Đang học / Chuyển đi / Chuyển đến + ngày)**, tag (ví dụ "Chăm chỉ", "Cần luyện đọc", thêm và xoá được), thông tin phụ huynh (tên, SĐT, Zalo).
- Mục "Nhận xét theo ngày": thêm một nhận xét có ngày và nội dung. Danh sách xếp mới nhất lên đầu. Không có nhắc nhở/chỉ tiêu (US-00).
- Nút "Nhắn phụ huynh" mở Zalo hoặc cuộc gọi tới SĐT đã lưu. App không tự gửi tin.
- Có biểu đồ "Tiến bộ theo tháng" (đi học và kết quả học tập của **riêng em đó**). Nếu chưa có dữ liệu thì hiện thông báo trống, không để biểu đồ lỗi.

**US-06 [M4]** Là giáo viên, tôi muốn xuất báo cáo một học sinh ra PDF hoặc bản in để gửi phụ huynh hoặc lưu hồ sơ.
- Bấm "Xuất báo cáo" thì ra trang in được (A4), có thông tin, đi học, kết quả và nhận xét của **riêng em đó** (không có số liệu của bạn khác).

**US-16 [MVP] Sĩ số tối đa (QĐ 14)** Là giáo viên, tôi muốn app nhắc khi lớp vượt sĩ số quy định để tôi kịp báo nhà trường, nhưng vẫn nhập được học sinh khi thực tế lớp đông hơn.
- Cài đặt có ô **"Sĩ số tối đa"**, mặc định **35**, kèm chú thích nguồn "khoản 3 Điều 16, TT15/2026 — tỉnh có thể quy định thấp hơn". Chỉ nhận số nguyên 1–60.
- Khi thêm HS (thủ công, nhận chuyển đến hoặc nhập file) làm sĩ số **đang học** vượt mức: hiện cảnh báo "Lớp 5A sẽ có 36/35 học sinh, vượt sĩ số tối đa đã cài." với nút "Vẫn thêm" và "Huỷ". **Không chặn.**
- Thẻ lớp hiện biểu tượng cảnh báo nhỏ khi sĩ số vượt mức. HS chuyển đi không tính vào sĩ số.
- Dữ liệu mẫu 5A có **35 HS** (không vượt), để demo cảnh báo khi thêm em thứ 36.

**US-17 [MVP] Chuyển trường (QĐ 18)** Là giáo viên, tôi muốn đánh dấu học sinh chuyển đi hoặc chuyển đến mà không mất hồ sơ để vẫn tra cứu và in lại được khi cần.
- Trong hồ sơ HS có nút **"Chuyển đi"**: nhập ngày chuyển, trường chuyển đến (không bắt buộc), ghi chú. Sau khi lưu: em đó **ẩn khỏi danh sách đang học, khỏi điểm danh từ ngày chuyển trở đi, khỏi sĩ số**; điểm danh, nhận xét, kết quả **trước ngày chuyển vẫn còn nguyên**.
- Hồ sơ HS chuyển đi chỉ xem (không thêm điểm danh mới); có nút **"Hoàn tác chuyển đi"** nếu nhập nhầm.
- Khi thêm HS có tuỳ chọn **"Chuyển đến"** + ngày đến + trường cũ (không bắt buộc). Điểm danh của em chỉ tính từ ngày đến.
- Các mốc thủ tục (trả hồ sơ ≤ 3 ngày làm việc, tiếp nhận ≤ 5 ngày) **nằm trong cấu hình**, ghi nguồn "Điều 34 theo bài báo, cần đối chiếu". M2 chỉ hiển thị dạng chú thích, không đếm ngược.
- Sao lưu/khôi phục giữ đúng trạng thái chuyển trường.

### C. Điểm danh
**US-07 [MVP]** Là giáo viên, tôi muốn điểm danh nhanh cả lớp để tiết kiệm thời gian đầu giờ.
- Mặc định mọi em là "Có mặt". Bấm vào từng em để đổi lần lượt: Có mặt → Vắng có phép → Vắng không phép.
- Điểm danh xong **35 em** được trong dưới 1 phút. Dùng được trên màn hình máy tính bảng (nút đủ to để bấm bằng tay).
- Chỉ hiện HS đang học tại ngày điểm danh (không hiện em đã chuyển đi trước ngày đó, không hiện em chuyển đến sau ngày đó).
- Mỗi ngày mỗi lớp có một bản điểm danh. Điểm danh lại trong ngày thì sửa bản cũ, không tạo bản trùng.
- Xem lại và sửa được điểm danh của các ngày trước.

### D. Giáo án và chương trình (đưa lên sớm — QĐ 15)
**US-10 [M3]** Là giáo viên, tôi muốn soạn giáo án (kế hoạch bài dạy) theo đúng bài trong SGK lớp 5 để có hồ sơ bắt buộc mà đỡ phải gõ lại tên bài và yêu cầu cần đạt.
- Chọn Môn → Tuần → Bài/Tiết từ danh sách lấy từ SGK (curriculum-analyst lập từ `documents/`). Ví dụ: "Toán 5 · Tuần 12 · Tiết ...".
- Giáo án gồm: Yêu cầu cần đạt (điền sẵn từ dữ liệu SGK nếu có, sửa được; nếu dữ liệu chưa có thì để trống cho GV gõ), danh sách Hoạt động dạy học (số phút, tên, mô tả), "+ Thêm hoạt động", Học liệu gợi ý.
- Tổng số phút hiện tự động, cảnh báo khi vượt 35 phút (độ dài một tiết tiểu học, nằm trong cấu hình).
- Có "Lưu nháp" và đánh dấu "Đã dạy". **"In giáo án"** ra bản A4 (in/lưu PDF từ trình duyệt) có trong M3 vì đây là hồ sơ bắt buộc; xuất Word: để sau.
- Tiến độ chương trình (%) của lớp tính bằng số bài đã đánh dấu "Đã dạy" chia tổng số bài.

**US-11 [M7]** Là giáo viên, tôi muốn giao bài tập từ giáo án (phiếu 5 câu) và đánh dấu đã chấm để theo dõi "Bài tập cần chấm".
- Bài tập chỉ là danh sách việc của giáo viên: tạo, đánh dấu đã giao, đánh dấu đã chấm. Học sinh **không** làm bài trên app.
- *Lý do dời từ milestone Giáo án sang M7 (cùng Học liệu):* giữ milestone Giáo án nhỏ để kịp có hồ sơ bắt buộc; thẻ "Bài cần chấm" ở Trang chủ hiện số mẫu tĩnh cho đến M7.

### E. Hồ sơ chủ nhiệm
**US-18 [M4] Xuất Sổ chủ nhiệm (QĐ 15)** Là giáo viên chủ nhiệm, tôi muốn in Sổ chủ nhiệm từ dữ liệu đã có trong app để không phải chép tay lại.
- Trang **"Sổ chủ nhiệm"** của lớp, có nút **"In / Lưu PDF"** ra bản A4 dọc, có trang bìa (trường, lớp, năm học, GVCN), số trang, ngày in.
- Các mục mặc định (mẫu đề xuất, bật/tắt từng mục trong Cài đặt — xem câu hỏi mở 7):
  1. Thông tin lớp và GVCN; sĩ số đầu năm / hiện tại.
  2. Danh sách HS: STT, họ tên, ngày sinh, giới tính, phụ huynh, SĐT.
  3. Biến động sĩ số: HS chuyển đi / chuyển đến + ngày (US-17).
  4. Điểm danh tổng hợp **theo tháng**: số buổi vắng có phép / không phép mỗi em.
  5. Ghi chép công tác chủ nhiệm: danh sách ghi chú có ngày + loại (Họp phụ huynh / Sự việc / Khác) + nội dung — **mục nhập mới thêm trong M4**, đơn giản như "Nhận xét theo ngày".
  6. Nhận xét theo ngày của từng em (mặc định **tắt**, GV tự bật).
  7. Tổng hợp kết quả đánh giá — mục này chỉ xuất hiện **sau M5** (Sổ theo dõi kết quả); trước đó hiển thị "Chưa có dữ liệu".
- Chọn được khoảng thời gian (cả năm / HK1 / HK2 / từ ngày–đến ngày).
- HS chuyển đi vẫn có trong bản in (đánh dấu "Đã chuyển đi ngày …") — không mất dữ liệu (QĐ 18).
- Bản in tuân US-00: không xếp hạng, không cột điểm trung bình so sánh. Việc in diễn ra trên máy, **không gửi dữ liệu đi đâu**.

### F. Đánh giá (Sổ theo dõi kết quả)
**US-08 [M5]** Là giáo viên, tôi muốn ghi kết quả đánh giá học sinh **theo đúng quy định tiểu học hiện hành** để dùng được trong thực tế và chuyển sang học bạ số.
- Mỗi môn, mỗi kỳ (giữa HK1, cuối HK1, giữa HK2, cuối năm) chọn được mức **Hoàn thành tốt (T) / Hoàn thành (H) / Chưa hoàn thành (C)**.
- Môn có bài kiểm tra định kỳ thì nhập thêm **điểm bài kiểm tra theo thang 10, số nguyên**. Lớp 5 gồm: Tiếng Việt, Toán, Ngoại ngữ 1, Lịch sử và Địa lí, Khoa học, Tin học và Công nghệ. Riêng Tiếng Việt và Toán có thêm bài **giữa kỳ**. App chặn nhập điểm lẻ hoặc điểm ngoài khoảng 0–10.
- Phẩm chất và năng lực ghi theo mức **Tốt / Đạt / Cần cố gắng**.
- Có ô "Nhận xét nhanh" cho từng em và từng môn — **không bắt buộc**, để trống không bị cảnh báo (QĐ 16).
- Thống kê lớp chỉ ở dạng **số lượng**: số em ở mức T/H/C. **Không** có phân bố điểm kèm tên, không sắp xếp theo điểm, không xếp hạng (US-00).
- Cảnh báo **thiếu dữ liệu bắt buộc** (việc của GV), ví dụ "4 học sinh chưa có điểm kiểm tra cuối HK1 môn Toán". Học sinh có môn "Miễn" không bị tính là thiếu.
- Khi bật chế độ che kết quả (US-00), toàn bộ mức, điểm, nhận xét trong sổ hiện "•••".
- Mọi cột, mức, danh sách môn lấy từ **cấu hình tập trung** (QĐ 9).
- Xem chi tiết căn cứ ở mục 9.2. **Không dùng** cột Miệng/15 phút/45 phút và mức Giỏi/Khá như wireframe hiện có.

**US-20 [M5] Miễn môn, đề chung của Sở, Hoàn thành chương trình tiểu học (QĐ 17)** Là giáo viên lớp 5, tôi muốn sổ theo dõi có đủ các trạng thái mới của TT89/2026 để dữ liệu khớp với học bạ số.
- **Miễn:** với từng HS × từng môn, GV đặt "Miễn" (kèm ghi chú "theo kế hoạch giáo dục cá nhân", không bắt buộc). Ô đó hiện chữ "Miễn", không nhập được mức/điểm, không tính vào thống kê và cảnh báo thiếu điểm. Bỏ "Miễn" được (phải xác nhận).
- **Đề chung của Sở:** trong cấu hình có danh sách "môn × kỳ dùng đề chung của Sở" (mặc định lớp 5: cuối HK1 và cuối năm; môn để trống cho GV/trường chọn). Cột điểm các ô đó có nhãn nhỏ "Đề Sở". Điểm vẫn nhập tay như bình thường.
- **Hoàn thành chương trình tiểu học:** ở kỳ Cuối năm, mỗi HS có ô **Có / Chưa** (mặc định trống). App **không tự tính**, chỉ gợi ý nếu cấu hình có quy tắc; GV quyết định. Có ô ghi chú.
- **Xuất dữ liệu cho học bạ số:** nút "Xuất Excel/CSV" gồm mức, điểm, "Miễn", nhận xét, ô HTCT theo từng HS × môn × kỳ. Định dạng cột chung, ghi rõ trong file đầu dòng; định dạng riêng của phần mềm trường dùng để sau (câu hỏi mở 9). App **không ký số** (ký số làm trong hệ thống học bạ số).
- Không có HS chuyển đi trong bảng nhập của kỳ sau ngày chuyển, nhưng kết quả các kỳ trước vẫn giữ.

### G. Lịch dạy
**US-09 [M6]** Là giáo viên, tôi muốn xem lịch dạy theo tuần và chuyển tuần trước/sau để chuẩn bị bài.
- Lưới Thứ 2–Thứ 6 × các tiết, mỗi ô ghi lớp, môn và tên bài (nếu đã gắn giáo án). Ví dụ: Tuần 13 (30/11–04/12/2026; tuần 1 bắt đầu 07/09/2026, QĐ 20).
- Thêm, sửa và xoá một tiết được. Có mẫu lịch lặp lại hằng tuần.
- Gắn giáo án (đã có từ M3) vào một tiết; bấm vào ô thì mở giáo án đó.
- Thẻ "Lịch dạy hôm nay" ở Trang chủ lấy dữ liệu từ đây.

### H. Thư viện học liệu
**US-12 [M7]** Là giáo viên, tôi muốn lưu và tìm lại học liệu (slide, phiếu bài tập, trò chơi) để dùng lại.
- "+ Tải lên" một file hoặc dán một đường link, gắn loại, môn và tuần. Lọc theo loại hoặc môn được.
- Mỗi học liệu có ảnh xem trước. Chưa có thì dùng placeholder theo loại.
- Nếu chưa có backend thật: file lưu cục bộ trên trình duyệt, giới hạn dung lượng nhỏ. Cách tốt hơn là chỉ lưu link (Google Drive...).

### I. Bàn giao lên lớp 6 — [Đã bỏ theo yêu cầu GV ngày 2026-12-25]
**[Đã bỏ 2026-12-25] US-21 [M8] Phiếu bàn giao từng học sinh (QĐ 19)** Là giáo viên lớp 5, tôi muốn tạo phiếu bàn giao cho từng em từ dữ liệu cả năm để nộp đúng hạn cho trường THCS mà không phải viết lại.
- Trang **"Bàn giao lên lớp 6"** của lớp: danh sách HS đang học, mỗi em một phiếu với trạng thái **Chưa soạn / Đang soạn / Đã xong**.
- Mỗi phiếu gồm: thông tin HS; **Toán, Tiếng Việt, Tiếng Anh** (điền sẵn mức + điểm cuối năm từ Sổ theo dõi nếu có, sửa được; kèm ô nhận xét ngắn); **phẩm chất – năng lực nổi trội** (ô chữ, gợi ý từ mức Tốt/Đạt cuối năm); ô "Hoàn thành chương trình tiểu học" lấy từ US-20 (chỉ đọc); ghi chú.
- **In từng phiếu hoặc in cả lớp** (A4, mỗi em 1 trang) và **xuất Excel** cả lớp. Không in xếp hạng, không so sánh giữa các em.
- Cài đặt có **"Hạn bàn giao"** (ngày, mặc định trống) kèm chú thích "Do Sở GD&ĐT địa phương quy định; ví dụ Bắc Ninh 2025–2026: trước 15/7 — chỉ tham khảo". Khi đã nhập hạn: Trang chủ hiện nhắc **cho GV** "Còn N ngày đến hạn bàn giao, đã xong X/35 phiếu" từ 30 ngày trước hạn (số ngày nằm trong cấu hình). Chưa nhập hạn thì không nhắc.
- HS chuyển đi không có phiếu bàn giao; HS chuyển đến có phiếu bình thường.
- Mẫu phiếu cụ thể của Phòng/Sở (nếu có) thay thế được qua cấu hình mục — câu hỏi mở 7 áp dụng tương tự.

### J. Đăng nhập và dữ liệu
**US-13 [MVP – giả lập]** Là giáo viên, tôi muốn có màn đăng nhập để app trông và chạy giống sản phẩm thật.
- Màn đăng nhập theo mockup (email hoặc mã GV, mật khẩu, ghi nhớ), **đổi giao diện ngày/đêm theo giờ thực** với hiệu ứng liquid glass (QĐ 10). Đăng nhập **giả lập** bằng tài khoản demo, không gửi dữ liệu đi đâu.
- "Quên mật khẩu" và "Đăng nhập bằng tài khoản trường" hiện dạng nút có chú thích "Sắp có".

**US-14 [MVP]** Là giáo viên, tôi muốn dữ liệu của tôi không mất khi tắt máy, và tôi tự sao lưu được.
- Dữ liệu lưu trong trình duyệt của máy đang dùng. Mở lại vẫn còn.
- Có nút "Sao lưu" (tải về 1 file) và "Khôi phục" (nạp lại file đó). Có nút "Xoá dữ liệu mẫu / Bắt đầu lớp thật".
- Có thông báo rõ: "Dữ liệu chỉ nằm trên máy này. Hãy sao lưu thường xuyên."
- Cấu hình quy định (sĩ số tối đa, mốc chuyển trường, đề chung, hạn bàn giao…) nằm trong file sao lưu.

**US-15 [M9]** Là giáo viên, tôi muốn đăng nhập thật và dùng chung dữ liệu trên nhiều thiết bị (máy trường, máy nhà, điện thoại).
- Có tài khoản thật. Mỗi giáo viên chỉ thấy lớp của mình. Dữ liệu đồng bộ giữa các thiết bị.

## 5. Phạm vi

### MVP (M1 + M2)
- Khung app: sidebar (không có mục "Học sinh"), thanh trên (tìm kiếm, thông báo tĩnh, **công tắc che kết quả**), đăng nhập giả lập ngày/đêm.
- Trang chủ (Dashboard) với dữ liệu thật trong app. Các thẻ chưa có chức năng (Phụ huynh, Trò chơi lớp học, Mẹo hôm nay, Bài cần chấm) hiển thị nội dung mẫu tĩnh.
- Lớp học của tôi, Danh sách học sinh (lọc, thêm/sửa, xoá-khi-nhập-nhầm), Hồ sơ học sinh (tag, nhận xét theo ngày, liên hệ phụ huynh), Điểm danh.
- **Chuyển đi / Chuyển đến** giữ hồ sơ; **cảnh báo sĩ số tối đa** (cấu hình, mặc định 35).
- Nguyên tắc US-00 (không xếp hạng, không đếm nhận xét, che kết quả khi chiếu).
- Lưu dữ liệu trên trình duyệt kèm dữ liệu mẫu **hư cấu** (lớp 5A, **35 học sinh**), có sao lưu và khôi phục bằng file.
- Chạy được trên laptop và máy tính bảng.

### Ngoài phạm vi MVP (làm ở milestone sau)
- Giáo án + chương trình SGK (M3), Nhập/xuất + Sổ chủ nhiệm (M4), Sổ theo dõi kết quả + Miễn/đề chung/HTCT (M5), Lịch dạy (M6), Học liệu + Bài tập (M7), Bàn giao lên lớp 6 (M8), Đăng nhập và lưu trữ thật (M9).

### Không làm (đã chốt hoặc đề xuất không làm)
- Sổ dự giờ; kế hoạch giáo dục của GV; sổ theo dõi và đánh giá HS dạng sổ riêng (QĐ 15 — không còn trong danh mục hồ sơ).
- Ký số học bạ (QĐ 17 — làm ngoài app).
- Bảng xếp hạng, "học sinh tiêu biểu", thi đua điểm số giữa các em (QĐ 16).

### Chưa làm và cần người dùng chốt
- Tài khoản phụ huynh hoặc học sinh; gửi tin nhắn tự động (Zalo/SMS); kết nối trực tiếp (API) với hệ thống của trường/Sở (CSDL ngành, SMAS, VnEdu…) — hiện chỉ xuất file; trò chơi lớp học chạy thật.
- Thiết kế giao diện chi tiết thuộc phần việc của ui-ux-designer.

## 6. Tech stack (đề xuất)

| Thành phần | Chọn | Lý do (ngắn) |
|---|---|---|
| Khung web | **Next.js (App Router) + TypeScript** | Phổ biến, nhiều tài liệu. Sau này thêm backend trong cùng dự án mà không phải đổi công nghệ. TypeScript giúp bắt lỗi dữ liệu (điểm, ngày) sớm. |
| Giao diện | **Tailwind CSS** + bộ icon **Lucide** | Làm nhanh giao diện bo tròn và màu sắc giống mockup. Lucide miễn phí, giấy phép ISC. |
| Font | **Be Vietnam Pro** (hoặc Nunito), tải qua `next/font` | Hiển thị đẹp và đúng dấu tiếng Việt. Giấy phép SIL OFL. |
| Lưu dữ liệu (M1–M8) | **IndexedDB trên trình duyệt** (qua thư viện nhỏ như Dexie), dữ liệu mẫu nạp từ JSON | Không cần server, không tốn phí, dữ liệu học sinh **không rời khỏi máy giáo viên**, nên ít rủi ro quyền riêng tư nhất. IndexedDB chứa được nhiều hơn localStorage, cần thiết khi có học liệu và lịch sử điểm danh cả năm. |
| Cấu hình quy định | **Một file cấu hình tập trung** (đang có `src/config/school-rules.ts`) + phần ghi đè lưu trong IndexedDB, sửa ở Cài đặt | Gom mọi con số theo QĐ 9, 14–19 (sĩ số, mức đánh giá, môn, đề chung, mốc chuyển trường, hạn bàn giao) về một chỗ, mỗi mục kèm nguồn Điều/khoản. Văn bản đổi thì sửa một chỗ. |
| In / PDF (Sổ chủ nhiệm, giáo án, phiếu bàn giao) | **Trang in HTML + CSS in ấn, in/lưu PDF bằng trình duyệt** | Không cần thư viện tạo PDF hay server; tiếng Việt hiển thị đúng font. Khi cần mẫu phức tạp hơn mới cân nhắc thư viện. |
| Excel / CSV (M4, M5, M8) | CSV trước; SheetJS bản cộng đồng nếu cần đọc .xlsx | Kiểm tra giấy phép lúc chọn. |
| Biểu đồ | Thư viện biểu đồ nhẹ (ví dụ Recharts) | Dùng cho "Tiến bộ theo tháng" và thống kê số lượng của lớp. |
| Dữ liệu chương trình SGK | **JSON tĩnh** do curriculum-analyst lập | Không đổi trong năm học nên không cần database. |
| Chạy và demo | Chạy trên máy (`localhost`). Deploy **Vercel** chỉ để demo, **chỉ với dữ liệu mẫu** | Vì dữ liệu nằm trong trình duyệt, bản deploy cũng không chứa dữ liệu thật của ai. |
| Backend thật (M9, khi người dùng chốt) | Postgres qua **Vercel Marketplace** (Neon) hoặc **Supabase** (có sẵn đăng nhập và phân quyền theo dòng) | Chỉ thêm khi thật sự cần đăng nhập thật hoặc đồng bộ nhiều thiết bị. Lúc đó cần chọn vùng lưu trữ và chính sách dữ liệu (xem câu hỏi mở 4). |

**Phản biện gợi ý của orchestrator:** đồng ý với hướng chung. Có hai điều chỉnh:
1. Chọn **IndexedDB thay vì localStorage**, vì localStorage chỉ chứa khoảng 5MB và dễ đầy khi có lịch sử cả năm hoặc học liệu.
2. Thêm **sao lưu và khôi phục bằng file** ngay từ MVP. Không có nó, giáo viên có thể mất toàn bộ dữ liệu khi xoá lịch sử trình duyệt hoặc đổi máy.

**Quyền riêng tư dữ liệu học sinh** (tên, ngày sinh, điểm, SĐT phụ huynh là dữ liệu cá nhân của trẻ em):
- Không gửi dữ liệu ra ngoài, không dùng công cụ thống kê truy cập hay theo dõi người dùng. Các bản in/xuất file tạo ngay trên máy.
- Dữ liệu mẫu phải là tên **hư cấu**. Không dùng ảnh thật của trẻ.
- Chế độ che kết quả khi chiếu màn hình (US-00, QĐ 16).
- Trước khi làm M9, cần xác nhận nơi lưu, ai được xem, và trường có cho phép lưu trên dịch vụ đám mây hay không. Cần tuân thủ quy định bảo vệ dữ liệu cá nhân của Việt Nam (Nghị định 13/2023/NĐ-CP, Luật Bảo vệ dữ liệu cá nhân 2025). Mục này cần kiểm tra lại khi làm M9.

## 7. Sitemap

Sidebar không có mục "Học sinh" (QĐ 12); trang hồ sơ học sinh vẫn tồn tại nhưng chỉ mở từ danh sách lớp hoặc ô tìm kiếm.

```
/login                           Đăng nhập (giả lập, ngày/đêm)                    [M1]
/                                Trang chủ (Dashboard)                            [M1]
/lop                             Lớp học của tôi                                  [M2]
/lop/[maLop]                     Danh sách HS (lọc Tất cả / Cần quan tâm / Tổ / Đã chuyển đi)  [M2]
/lop/[maLop]/diem-danh           Điểm danh (mặc định hôm nay, chọn được ngày khác) [M2]
/hoc-sinh/[maHS]                 Hồ sơ học sinh (không nằm trong sidebar)         [M2]
/giao-an                         Danh sách giáo án                                [M3]
/giao-an/[id]                    Soạn / xem / in giáo án                          [M3]
/lop/[maLop]/so-chu-nhiem        Sổ chủ nhiệm: ghi chép CN + xem trước, in         [M4]
/so-diem                         Sổ theo dõi kết quả (chọn lớp, môn, kỳ)          [M5]
/lich-day                        Lịch dạy theo tuần                               [M6]
/hoc-lieu                        Thư viện học liệu (+ bài tập)                    [M7]
/lop/[maLop]/ban-giao            [ĐÃ BỎ 2026-12-25] Bàn giao lên lớp 6            [M8]
/lop/[maLop]/ban-giao/[maHS]     [ĐÃ BỎ 2026-12-25] Phiếu bàn giao một học sinh   [M8]
/cai-dat                         Hồ sơ GV, sao lưu/khôi phục, xoá dữ liệu mẫu,
                                 cấu hình quy định (sĩ số tối đa, đề chung,
                                 mốc chuyển trường, hạn bàn giao, mục Sổ CN)      [M1, thêm dần]
```

Đường dẫn cụ thể do web-developer chốt; ở đây chỉ để thể hiện có những trang nào và ở milestone nào.

## 8. Milestones (mỗi milestone chạy được và demo được)

Bảng v2, **người dùng đã duyệt, giữ nguyên thứ tự** (QĐ 21, 2026-12-02). Cột "Cũ" để đối chiếu với bảng v1.

| # | Cũ | Tên | Nội dung chính | Điều kiện tiên quyết | Demo được gì |
|---|---|---|---|---|---|
| **M1** | M1 | Khung app + Trang chủ *(đang code, giữ nguyên)* | Dự án Next.js, font, icon, màu Sprout. Sidebar (không có "Học sinh"), thanh trên. Đăng nhập giả lập ngày/đêm. Dashboard đọc dữ liệu mẫu (**lớp 5A, 35 HS** hư cấu). Banner ngày/đêm (placeholder). Cài đặt có sao lưu/khôi phục và cấu hình `maxClassSize = 35`. Không có xếp hạng ở bất kỳ đâu. | `03-design.md` v1.1 (đã duyệt) | Đăng nhập → Dashboard có số 33/35 → chuyển qua các mục sidebar (mục chưa làm hiện "Sắp có"). |
| **M2** | M2 | Lớp, Học sinh, Hồ sơ, Điểm danh, Chuyển trường (**hết MVP**) | Lớp học của tôi, danh sách HS có lọc, thêm/sửa, xoá-khi-nhập-nhầm. Hồ sơ HS. Điểm danh nhanh. Tìm kiếm không dấu. **Chuyển đi/Chuyển đến giữ hồ sơ (US-17). Cảnh báo sĩ số (US-16). Công tắc che kết quả (US-00).** | Design cập nhật D9 (tách Xoá/Chuyển đi), D10 (cấu hình sĩ số) — ui-ux-designer | Điểm danh 5A < 1 phút → Dashboard đổi số → thêm em thứ 36 thấy cảnh báo → chuyển đi 1 em, em đó ẩn khỏi điểm danh nhưng hồ sơ vẫn xem lại được → tắt/mở lại vẫn còn. |
| **M3** | M5 | Giáo án + chương trình SGK *(lên sớm, QĐ 15)* | Chọn Môn → Tuần → Bài từ JSON Toán 5 / TV 5 / Mĩ thuật 5. Soạn giáo án, lưu nháp, đánh dấu đã dạy, **in A4**. Tiến độ chương trình %. | **(1)** `objectives` Toán/TV từ curriculum-analyst (D12, hiện **rỗng**) — cần orchestrator xuất ảnh khoảng **137 trang SGK** (trang đầu bài/chủ điểm) vào `_workspace/02-pages/`; **(2)** web-developer chép lại JSON sang `src/data/curriculum/`. *Nếu (1) chưa xong:* vẫn làm M3, ô "Yêu cầu cần đạt" để trống cho GV tự gõ (Mĩ thuật đã có), điền sẵn khi dữ liệu về. | Chọn Toán 5, Tuần 12, một bài → soạn giáo án → in A4 → đánh dấu đã dạy → tiến độ lớp tăng. |
| **M4** | M2b | Nhập/xuất danh sách + **Xuất Sổ chủ nhiệm** | Nhập HS từ Excel/CSV (có cảnh báo sĩ số). Xuất báo cáo một HS (A4). **Ghi chép công tác chủ nhiệm** + **Sổ chủ nhiệm** in A4/PDF, bật/tắt mục (US-18). | M2 xong (cần điểm danh, nhận xét, chuyển trường). Mẫu Sổ chủ nhiệm của trường nếu có (câu hỏi 7); không có thì dùng mẫu đề xuất. | Nạp danh sách thật từ file → thêm một ghi chép họp PH → in Sổ chủ nhiệm HK1 có danh sách, điểm danh theo tháng, biến động sĩ số. |
| **M5** | M3 | Sổ theo dõi kết quả + học bạ số | Mức T/H/C, điểm KTĐK thang 10 đúng môn, phẩm chất/năng lực, nhận xét nhanh (không bắt buộc), thống kê số lượng, cảnh báo thiếu điểm. **Miễn, đề chung của Sở, ô Hoàn thành CT tiểu học, xuất Excel/CSV cho học bạ số (US-20).** Bật mục "Kết quả" trong Sổ chủ nhiệm. | Đọc **nguyên văn** TT27 + TT89/2026, xác minh ngày hiệu lực (R2). Design cập nhật D8 (Miễn/đề chung/HTCT, che kết quả). | Nhập cuối HK1 môn Toán cho 5A, 1 em "Miễn" Tiếng Anh → thống kê không tính em đó → bật che kết quả khi chiếu → xuất CSV. |
| **M6** | M4 | Lịch dạy | Lịch tuần, chuyển tuần, lịch lặp lại, **gắn giáo án vào tiết**. Nối vào "Lịch dạy hôm nay". | M3 (giáo án để gắn). | Xem Tuần 13 (30/11–04/12/2026), gắn giáo án vào một tiết, Dashboard đổi theo. |
| **M7** | M6 (+US-11 từ M5) | Thư viện học liệu + Bài tập cần chấm | Tải lên hoặc dán link, phân loại, lọc, ảnh xem trước (placeholder). Gắn học liệu vào giáo án. Bài tập dạng danh sách việc; thẻ "Bài cần chấm" dùng số thật. | M3. | Thêm một phiếu bài tập, tìm thấy nó từ giáo án; đánh dấu đã chấm, số trên Dashboard giảm. |
| **M8** | *mới* | **Bàn giao lên lớp 6** | Phiếu bàn giao từng HS (Toán, TV, Tiếng Anh, PC–NL nổi trội), điền sẵn từ Sổ theo dõi; in từng em/cả lớp, xuất Excel; cấu hình hạn bàn giao + nhắc trên Dashboard (US-21). | M5 (cần kết quả cuối năm, ô HTCT). Hạn bàn giao của Sở địa phương do GV nhập. | Mở phiếu của 1 em, thấy điểm Toán/TV cuối năm điền sẵn → viết PC–NL nổi trội → in cả lớp; Dashboard nhắc "còn N ngày, đã xong X/35". |
| **M9** | M7 | Đăng nhập + lưu trữ thật *(khi người dùng chốt)* | Tài khoản thật, database, đồng bộ nhiều thiết bị, chuyển dữ liệu từ file sao lưu lên. | Người dùng chốt câu hỏi 4 (đám mây, quyền riêng tư). | Đăng nhập trên 2 máy, thấy cùng dữ liệu. |

**Lý do các thay đổi chính:**
- **Giáo án lên M3** (ngay sau MVP): là 1 trong 2 hồ sơ bắt buộc (QĐ 15) và GV dùng hằng ngày. Có phương án dự phòng nếu `objectives` chưa có nên không bị chặn.
- **Sổ chủ nhiệm ở M4, trước Sổ theo dõi:** hồ sơ bắt buộc còn lại; phần lớn nội dung (danh sách, PH, điểm danh, chuyển trường) đã có từ M2. Mục "Kết quả" được bổ sung khi M5 xong.
- **Bàn giao lớp 6 (M8) đặt trước Đăng nhập thật (M9):** (1) chỉ cần dữ liệu đã có trên máy (Sổ theo dõi kết quả), không cần backend; (2) có **hạn cứng cuối năm học** (khoảng tháng 6–7/2027) trong khi M9 còn phụ thuộc quyết định của người dùng/nhà trường về đám mây, dễ bị kéo dài — đặt sau M9 có rủi ro lỡ mùa bàn giao năm nay.
- **Lưu ý thời gian thực tế:** hôm nay là 02/12/2026, kỳ đánh giá **cuối HK1** rơi vào khoảng tháng 1/2027. Với thứ tự trên, Sổ theo dõi kết quả (M5) có thể chưa kịp cho cuối HK1. Nếu người dùng cần dùng ngay ở cuối HK1, phương án là đổi chỗ **M4 ↔ M5** (Sổ theo dõi trước, Sổ chủ nhiệm sau). *Đã cân nhắc:* người dùng chọn **giữ nguyên** thứ tự (QĐ 21).

## 9. Tài nguyên cần tìm trên web

### 9.1 Danh sách cần tải hoặc tra cứu

| Thứ cần | Nguồn gợi ý | Giấy phép / ghi chú |
|---|---|---|
| Font tiếng Việt: Be Vietnam Pro (chính), Nunito (dự phòng) | Google Fonts | SIL Open Font License, dùng tự do |
| Bộ icon | Lucide (lucide.dev) | ISC, dùng tự do |
| Minh họa trạng thái trống (empty state), nếu cần | unDraw, Open Peeps | Giấy phép riêng cho phép dùng miễn phí. Cần đọc lại điều khoản trước khi dùng. |
| Quy định đánh giá HS tiểu học | Thông tư 27/2020/TT-BGDĐT và Thông tư 89/2026/TT-BGDĐT (sửa đổi; hiệu lực "01/12/2026" **chưa xác minh**, xem QĐ 17) | Văn bản pháp luật, tham khảo. Cần đọc **nguyên văn** trên vbpl.vn hoặc chinhphu.vn trước khi làm M5. |
| Điều lệ trường tiểu học (sĩ số, hồ sơ GV, nguyên tắc đánh giá, chuyển trường) | Thông tư 15/2026/TT-BGDĐT — bản gốc trên vbpl.vn / chinhphu.vn | Hiện chỉ có tổng hợp báo chí trong `documents/`. Đối chiếu khoản 3 Điều 16, khoản 2 Điều 21, khoản 2 Điều 22, Điều 34 trước M2/M4 (R1). |
| Mẫu Sổ chủ nhiệm, mẫu phiếu bàn giao lớp 6 | Phòng/Sở GD&ĐT nơi trường đóng; người dùng gửi nếu có | Không có mẫu quốc gia thống nhất trong nguồn đã đọc. Hướng dẫn cuối năm GDTH (cổng Bắc Ninh) chỉ để tham khảo nội dung bàn giao. |
| Danh sách môn học và số tiết lớp 5 (Chương trình GDPT 2018) | Chương trình GDPT 2018 (Thông tư 32/2018/TT-BGDĐT) | Dùng để có danh sách môn cho Sổ theo dõi và Lịch dạy |
| Kế hoạch dạy học theo tuần (phân phối chương trình) Toán 5, Tiếng Việt 5 | Lấy từ mục lục SGK trong `documents/`. Nếu cần thì đối chiếu với kế hoạch dạy học của bộ sách tương ứng trên web. | Chỉ lấy tên bài và thứ tự, **không chép nội dung SGK** |
| Thư viện đọc/ghi Excel (M4, M5, M8) | SheetJS bản cộng đồng, hoặc chỉ dùng CSV | Kiểm tra giấy phép lúc chọn |
| Thời khóa biểu và khung năm học 2026–2027 (ngày bắt đầu, các tuần) | Quyết định khung kế hoạch thời gian năm học của Bộ/UBND tỉnh | Để tính số tuần cho đúng. **Đã chốt (QĐ 20):** tuần 1 bắt đầu thứ Hai 07/09/2026 → 30/11–04/12/2026 là Tuần 13 (wireframe gốc ghi "Tuần 12" là lỗi thời). Ngày bắt đầu sửa được trong Cài đặt; vẫn nên đối chiếu khung kế hoạch thời gian của tỉnh khi có. |

### 9.2 Kết luận về cách đánh giá học sinh tiểu học (ảnh hưởng trực tiếp đến Sổ theo dõi kết quả)

Đã kiểm tra bằng tìm kiếm web ngày 2026-12-02. Nguồn là báo và trang pháp luật thứ cấp. **Cần đọc nguyên văn văn bản trước khi làm M5.**

- Tiểu học đánh giá theo **Thông tư 27/2020/TT-BGDĐT**. Văn bản này vừa được **sửa đổi, bổ sung bởi Thông tư 89/2026/TT-BGDĐT** (ngày hiệu lực 01/12/2026 **chưa xác minh** — tài liệu Điều lệ 2026 trong `documents/` ghi không tìm được ngày ban hành/hiệu lực). Các điểm mới liên quan đến app:
  - Học bạ số là một phần của hồ sơ đánh giá; HS đủ điều kiện được xác nhận **"Hoàn thành chương trình tiểu học"** ngay trên học bạ số.
  - Giáo viên môn học chịu trách nhiệm về dữ liệu kết quả của môn mình và ký số.
  - **Lớp 5** (lớp cuối cấp) làm bài kiểm tra định kỳ theo **đề chung của Sở GDĐT**.
  - HS được **miễn** môn theo kế hoạch giáo dục cá nhân thì không đánh giá môn đó; học bạ số ghi **"Miễn"**.
- **Môn học** đánh giá định kỳ theo 3 mức: **Hoàn thành tốt (T) / Hoàn thành (H) / Chưa hoàn thành (C)**. **Phẩm chất và năng lực** đánh giá theo 3 mức: **Tốt / Đạt / Cần cố gắng**.
- **Bài kiểm tra định kỳ** (cho điểm thang 10) có ở cuối HK1 và cuối năm, cho các môn Tiếng Việt, Toán, Ngoại ngữ 1, Lịch sử và Địa lí, Khoa học, Tin học và Công nghệ. **Lớp 4 và lớp 5 có thêm bài giữa HK1 và giữa HK2, chỉ cho Tiếng Việt và Toán.** TT27 đã bỏ quy định cũ "không cho điểm 0".
- Cuối năm xếp loại theo các mức Hoàn thành xuất sắc / Hoàn thành tốt / Hoàn thành / Chưa hoàn thành. Ngưỡng điểm kiểm tra cuối năm thường được nêu là 9 trở lên (xuất sắc) và 7 trở lên (tốt). Cần kiểm tra lại trong văn bản gốc. *(Đây là mức đánh giá từng em theo quy định, không phải xếp hạng giữa các em — app không sắp xếp hay so sánh theo mức này, QĐ 16.)*
- **Nguyên tắc đánh giá** theo Điều lệ 2026 (khoản 2 Điều 22, TT15/2026, theo báo): không so sánh HS với nhau, bảo mật kết quả, nhận xét không hình thức, không gây áp lực → US-00.

**Khuyến nghị:** wireframe hiện dùng cột **Miệng / 15 phút / 45 phút / Giữa kỳ / Cuối kỳ** và thống kê **Giỏi / Khá / Đạt / Cần cố gắng**. Đây là kiểu của THCS và các quy định cũ, **không đúng với tiểu học hiện hành**. Đề xuất:
1. Đổi tên màn hình thành **"Sổ theo dõi kết quả"** (vẫn để "Sổ điểm" ở sidebar nếu giáo viên quen gọi như vậy).
2. Cột theo kỳ đánh giá: Giữa HK1 · Cuối HK1 · Giữa HK2 · Cuối năm. Mỗi ô gồm mức T/H/C, cộng thêm điểm KTĐK nếu môn đó có bài kiểm tra; hoặc "Miễn".
3. Thống kê theo số lượng T/H/C thay cho Giỏi/Khá; không phân bố điểm kèm tên.
4. Không lưu điểm thường xuyên dạng số. Đánh giá thường xuyên ghi bằng **nhận xét** (đã có ở "Nhận xét theo ngày" và "Nhận xét nhanh"), không bắt buộc.

Phần này cần ui-ux-designer cập nhật lại mockup Sổ theo dõi (D8).

## 10. Hình ảnh placeholder (người dùng thay sau)

Quy ước: placeholder là khung màu nhạt có nhãn mô tả và kích thước. Tất cả nằm chung một thư mục, ví dụ `public/placeholders/`, giữ nguyên tên file để thay thế dễ dàng. Danh sách chi tiết và kích thước chốt ở `03-design.md` §12; bảng dưới là danh sách nghiệp vụ.

| # | Vị trí | Nội dung dự kiến | Kích thước gợi ý |
|---|---|---|---|
| P1 | Banner chào ở Trang chủ, **ban ngày** | Linh vật **rùa biển** 3D, phong cách đại dương (theo `morning.jpg`) | 1200×320 (tỉ lệ ~4:1), PNG nền trong hoặc JPG |
| P2 | Banner chào ở Trang chủ, **ban đêm** | Linh vật **đom đóm**, xanh lá tối (theo `afternoon.jpg`) | 1200×320 |
| P3 | Linh vật đứng riêng (Dashboard, góc banner) | Linh vật Sprout (rùa biển ban ngày / đom đóm ban đêm) | 400×400, PNG nền trong |
| P4 | Minh họa trang Đăng nhập (ngày/đêm) | Linh vật kèm slogan "Grow every lesson" | 800×800 hoặc nửa màn hình 960×1080 |
| P5 | Logo app **Sprout** | Logo và favicon (tạm dùng `design/brand/sprout-logo.png`, cần bản lớn/SVG) | Logo 512×512 SVG/PNG. Favicon 32×32 và 180×180. |
| P6 | Ảnh đại diện học sinh | Mặc định là **chữ cái đầu tên** trên nền màu, không dùng ảnh thật | 96×96 (danh sách), 240×240 (hồ sơ) |
| P7 | Ảnh đại diện giáo viên | Chữ cái đầu hoặc ảnh tự tải lên | 96×96 |
| P8 | Ảnh xem trước học liệu: Slide | Biểu tượng hoặc ảnh mẫu theo loại | 320×180 (16:9) |
| P9 | Ảnh xem trước học liệu: Phiếu bài tập | như trên | 320×180 |
| P10 | Ảnh xem trước học liệu: Trò chơi | như trên | 320×180 |
| P11 | Thẻ "Trò chơi lớp học" ở Dashboard | Minh họa trò chơi | 320×200 |
| P12 | Thẻ "Mẹo hôm nay" | Icon hoặc minh họa nhỏ | 120×120 |
| P13 | Trạng thái trống (chưa có lớp, chưa có nhận xét, chưa có học liệu, chưa có phiếu bàn giao) | Minh họa nhẹ | 240×180 |
| P14 | Ảnh xem trước khi chia sẻ link (Open Graph) | Logo Sprout và slogan — **không chứa dữ liệu học sinh** | 1200×630 |

## 11. Câu hỏi còn mở (kèm giả định đang dùng)

> Câu 1–4 đã được người dùng chốt theo đúng giả định (xem mục 2). Câu 5 **đã chốt một phần** (QĐ 15, 17). Còn mở: câu 5 (phần còn lại → câu 9), 6, 7, 8, 9, 10 (đang dùng giả định).

1. **Khối lớp nào?** — *Đã chốt (QĐ 5, 8):* lớp 5, dữ liệu mẫu lớp 5A. App vẫn cho tạo lớp khối khác nhưng chưa có dữ liệu chương trình.
2. **Chủ nhiệm hay bộ môn?** — *Đã chốt (QĐ 7):* chủ nhiệm 1 lớp chính (5A), app vẫn hỗ trợ nhiều lớp.
3. **Sổ điểm theo TT27/TT89 hay kiểu Miệng/15 phút/45 phút?** — *Đã chốt (QĐ 6, 9):* theo quy định tiểu học hiện hành, cấu hình đổi được.
4. **Đăng nhập thật và đám mây?** — *Đã chốt cho giai đoạn đầu (QĐ 13):* lưu trên máy + sao lưu bằng file. Việc trường có cho phép lưu dữ liệu HS lên đám mây hay không vẫn cần hỏi trước M9.
5. **Có cần xuất ra mẫu biểu chính thức không?** — **Đã chốt một phần:**
   - *Chốt (QĐ 15):* có **bản in Sổ chủ nhiệm** (M4) và **giáo án in A4** (M3).
   - *Chốt (QĐ 17):* Sổ theo dõi kết quả **chuẩn bị dữ liệu xuất cho học bạ số** (M5); ký số ngoài app.
   - *Còn mở:* định dạng file cụ thể cho phần mềm trường đang dùng → xem câu 9.
6. **Phụ huynh có cần tự xem thông tin (tài khoản phụ huynh) hay chỉ giáo viên dùng?**
   *Giả định:* **chỉ giáo viên dùng**. "Nhắn phụ huynh" chỉ mở Zalo hoặc điện thoại, không gửi tin tự động.
7. **Trường/Phòng dùng mẫu Sổ chủ nhiệm nào?** (Mỗi trường hoặc Phòng GD&ĐT có thể có mẫu riêng; nguồn đã đọc không có mẫu quốc gia.)
   *Giả định:* làm **mẫu tổng hợp đề xuất** ở US-18 (thông tin lớp, danh sách HS + PH, biến động sĩ số, điểm danh theo tháng, ghi chép chủ nhiệm, nhận xét, kết quả), **bật/tắt từng mục** trong Cài đặt. Nếu người dùng gửi mẫu của trường (ảnh hoặc file) trước M4 thì bám theo mẫu đó. Phiếu bàn giao lớp 6 (M8) áp dụng cùng cách.
8. **Có làm "Kế hoạch giáo dục cá nhân của GV" không?** Điều lệ 2026 đã bỏ khỏi danh mục hồ sơ bắt buộc, nhưng một bài báo nói thanh tra vẫn có thể yêu cầu (theo CV 5512).
   *Giả định:* **không làm** (đúng QĐ 15). Người dùng hỏi lại Ban giám hiệu; nếu trường vẫn yêu cầu thì thêm sau dưới dạng một mục ghi chép đơn giản, không làm module riêng. *(Lưu ý: khác với "kế hoạch giáo dục cá nhân của HS" — app chỉ ghi nhận hệ quả là trạng thái "Miễn" ở US-20.)*
9. **Trường dùng phần mềm học bạ số / quản lý nào (SMAS, VnEdu, CSDL ngành, khác) để app xuất đúng định dạng?**
   *Giả định:* M5 xuất **Excel/CSV định dạng chung** (HS × môn × kỳ: mức, điểm, Miễn, nhận xét, HTCT) để GV tự dán/nhập. Định dạng riêng của phần mềm cụ thể làm sau khi người dùng cho biết tên phần mềm và gửi file mẫu nhập liệu. Không kết nối trực tiếp (API).
10. ~~**Duyệt thứ tự milestone mới (mục 8)?**~~ **Đã đóng (QĐ 21, 2026-12-02): người dùng duyệt, giữ nguyên, không đổi M4 ↔ M5.**
    *Nội dung đã duyệt:* bảng v2: M1 Khung → M2 Lớp/HS/Điểm danh/Chuyển trường → M3 Giáo án → M4 Nhập/xuất + Sổ chủ nhiệm → M5 Sổ theo dõi kết quả → M6 Lịch dạy → M7 Học liệu + Bài tập → M8 Bàn giao lớp 6 → M9 Đăng nhập thật. **Điểm cần người dùng cân nhắc:** nếu muốn dùng Sổ theo dõi kết quả ngay cuối HK1 (khoảng tháng 1/2027) thì đổi chỗ M4 ↔ M5.
