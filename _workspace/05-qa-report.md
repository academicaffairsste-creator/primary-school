# 05 · QA report: kiểm lại toàn bộ giao diện (đợt 2, 2026-12-25)

Người kiểm tra: qa-reviewer. Bản được kiểm: build đang chạy ở `http://localhost:3000`, tạo ngay trước commit `af3edb5`. Trong lúc kiểm, `src/` có thêm sửa đổi chưa commit (phần Phụ huynh); các sửa đổi đó **không** nằm trong đợt này. Số dòng mã bên dưới tính theo `af3edb5`.
Cách kiểm: Chrome headless qua CDP, hồ sơ tạm riêng, dữ liệu thử riêng. Ảnh: `_workspace/06-screens/qa-2/` (thư mục này bị git bỏ qua, chỉ có trên máy).

## Kết luận: **CHƯA ĐẠT**

Có 2 lỗi Nghiêm trọng về mất dữ liệu. Phần hình thức (sáng/tối, 4 cỡ màn hình), che kết quả, in và linh vật đều đạt, chỉ còn lỗi Trung bình và Nhẹ. S-01, S-02, T-01, T-02 của đợt trước không tái diễn; T-04 mới sửa một phần (xem T2-01).

> **Cập nhật 25/12/2026 (sau khi sửa):** các lỗi bên dưới đã được sửa trong mã. S2-01, S2-02, T2-01 đến T2-04 đã thử lại trên Chrome và đạt; các lỗi Nhẹ xem lại qua ảnh hoặc mã. Chưa có lượt QA độc lập lần hai. Chi tiết: `04-dev-log.md`, mục Trang Phụ huynh.

## 1. Lỗi đã tái hiện

### Nghiêm trọng

**S2-01. File sao lưu do chính app tạo ra có thể không khôi phục được.** (web-developer)
- Tái hiện: làm một bài trắc nghiệm không giới hạn giờ, để dở quá 7 ngày rồi nộp; hoặc đồng hồ máy bị chỉnh lùi trong lúc làm. Thử bằng đồng hồ giả: tới 8 ngày thì lưu `elapsedSeconds` = 691202, lùi 1 giờ thì lưu -3598. "Sao lưu ngay" vẫn tải file bình thường, nhưng khi khôi phục app báo "File này không phải file sao lưu của Sprout, hoặc đã bị hỏng" và từ chối **cả file**.
- Mong đợi: file app vừa tạo luôn khôi phục được. Giáo viên chỉ phát hiện khi đã mất máy hoặc mất dữ liệu.
- Vị trí: `src/components/quiz/take-page.tsx:131` và `src/lib/db/repository.ts:954` (lưu không kiểm), `src/lib/db/backup.ts:416` (đòi 0–604800).
- Đề xuất: kẹp giá trị về 0–604800 khi lưu; khi khôi phục thì kẹp hoặc bỏ trường này thay vì từ chối, để cứu các file đã lỡ tạo. Thêm test "mọi bản ghi lưu được đều khôi phục được".
- Ảnh: `f-khoi-phuc-tu-choi-1366.png`.

**S2-02. Sổ điểm: nhận xét vừa gõ bị mất nếu Back hoặc tải lại trang trong khoảng 0,7 giây.** (web-developer) Xếp Nghiêm trọng theo quy tắc "mất dữ liệu"; phạm vi hẹp hơn S2-01.
- Tái hiện: Sổ điểm > Giữa HK1, gõ liền một nhận xét, 0,1 giây sau phím cuối bấm Back hoặc F5. Cả nhận xét không được lưu và không có cảnh báo, trong khi màn hình ghi "Tự lưu từng ô trên máy". Đối chứng: chờ 1 giây thì lưu đủ; bấm menu bên trái ngay thì cũng lưu đủ.
- Vị trí: `src/components/gradebook/bits.tsx:158` (rời trang thì huỷ hẹn giờ mà không ghi), `:175` (chờ 700 ms).
- Đề xuất: khi unmount và khi `pagehide`/`visibilitychange` thì ghi ngay phần đang chờ. Ô điểm dùng chung `DraftInput` nên theo mã cũng bị (chưa thử riêng).

### Trung bình

- **T2-01. Đóng hộp thoại thì mất vị trí bàn phím.** 11/13 hộp thoại đóng bằng Esc đưa focus về `BODY`, ở cả hai giao diện: Thêm lớp, Thêm học sinh, Giao cho lớp (3 nơi), Xoá lần giao, Cho làm lại, Tạo bài tập, Thêm tiết, Thêm học liệu, Soạn giáo án. Chỉ hai hộp thoại ở Cài đặt trả đúng. Nguyên nhân theo mã: nơi gọi gỡ hẳn `<Modal>` nên nhánh `!open` ở `src/components/ui/modal.tsx:45-50` không chạy. Đề xuất: trả focus trong cleanup của effect. (web-developer)
- **T2-02. "Cho làm lại" vẫn nạp lại đáp án cũ.** Làm dở 3 câu, tải lại, "Tiếp tục", nộp, rồi "Cho làm lại": vẫn hiện "Tiếp tục bài đang làm (3/20 câu)", bấm vào thì vào bài với 3 đáp án cũ dù kết quả đã xoá. Vị trí: state `draft` ở `take-page.tsx:71`. Đề xuất: `setDraft(null)` khi nộp và khi cho làm lại. Ảnh `f-lam-lai-1366.png`, `g-tiep-tuc-cu.png`. (web-developer)
- **T2-03. Mã nội bộ hiện cho giáo viên ở cả 24 đề thi thử.** Dòng "Phạm vi" ghi "toan5-b1 → toan5-b35", "mt5-cd1 → mt5-cd2 (… xem README)". Dữ liệu: `scope` trong `src/data/quiz/mock-exams.json`; hiện ở `quiz-lists.tsx:286`, `source-page.tsx:68`. Đề xuất: viết "Bài 1 đến Bài 35", "Chủ đề 1–2", bỏ chữ README. (curriculum-analyst sửa dữ liệu ở `_workspace/02-data/`, web-developer chép lại)
- **T2-04. Bản in đề không giống bản xem trước.** Xem trước có 2 cột đáp án, in A4 chỉ còn 1 cột; đề 25 câu tốn 4 trang. Phần thông tin ở báo cáo học sinh cũng bị dồn cột. Vị trí: `src/app/globals.css:1717`, `@media (max-width: 767px)` áp cả cho giấy A4. Đề xuất: thêm `screen and`. (web-developer)

### Nhẹ

Chức năng và câu chữ (web-developer):
- N2-01. Bài không giới hạn giờ: bật "Hiện đồng hồ đã làm", tải lại rồi "Tiếp tục" thì đồng hồ biến mất (`take-page.tsx`, hàm `start`).
- N2-02. Xoá dữ liệu mẫu sau khi đã giao một đề cho 5A: còn lại lớp 5A rỗng và lần giao 0/0 em. Hộp thoại không báo trước và không nhắc tới trắc nghiệm. Phần xem trước khi khôi phục cũng không nhắc.
- N2-03. Lớp không có học sinh, trang lần giao hiện "Không có em nào khớp “”" và "Cả lớp đã làm" (`assignment-page.tsx:155`). Ảnh `g-sau-xoa-giao.png`.
- N2-04. "Học sinh không làm bài trên app" (`homework-page.tsx:160`, `editor-page.tsx:567`) không còn đúng từ khi có trắc nghiệm.
- N2-05. Băng "Đang che" ở trang trắc nghiệm chỉ nói "mức và nhận xét chấm bài" (dev-log đã ghi).
- N2-06. Chữ dành cho đội làm app còn lộ: "P11 ·", "P13 · Trạng thái trống 240×180" (`src/config/placeholders.ts:23,25`).

Hình thức (web-developer, ui-ux-designer chốt):
- N2-07. Ô tìm kiếm trên cùng có hai khung focus lồng nhau. Nguồn nhiều khả năng: `globals.css:477`. Ảnh `tt-toi-tim-nhanh.png`, `tt-sang-tim-nhanh.png`.
- N2-08. 390px: chữ nút ở banner Trang chủ xuống dòng, chạm mép; ô chọn ở trang in tràn khỏi thẻ.
- N2-09. 768px: nút "Hồ sơ" xuống dòng; chữ gợi ý trong ô tìm kiếm bị cắt.
- N2-10. Thanh bên: "Cô Lan …/GV chủ n…" bị cắt, "Phụ huynh" xuống dòng, kể cả ở 1920px.
- N2-11. `/bai-tap/giao/[id]` ở 1366px: dòng học sinh đã làm bài bị xuống hàng.
- N2-12. Danh sách bài/chủ đề khi soạn trắc nghiệm không có mũi tên báo mở được. Menu "…" ở cuối danh sách mở ra ngoài màn hình.
- N2-13. Bảng Kết quả trong hồ sơ: màu xen kẽ bỏ sót cột đầu.
- N2-14. Vùng bấm dưới 44px: link bài trắc nghiệm trong hồ sơ cao 24px, tên đề 40px, nút bỏ thẻ 32px, logo ở 390px cao 28px; trang đăng nhập có "Điền tài khoản demo" 19–24px, logo 42px.

## 2. Đã kiểm và đạt

- **Giao diện:** 35 mục đường dẫn (gồm 404 và `/linh-vat-3d`) × 4 cỡ (390/768/1366/1920) × sáng/tối, thêm `/login` và tab Kết quả của hồ sơ: không trang nào tràn ngang, không mảng trắng lạ ở nền tối, không lỗi console ngoài 404 cố ý. Chữ của phần đang bật đều đạt tương phản; chỉ nút bị tắt thấp hơn (2,46–4,48). Hộp thoại (sáng và tối), menu, toast, lỗi nhập, trạng thái trống: tương phản đạt.
- **Trắc nghiệm:** tạo, đổi/bỏ/thêm câu, lưu, giao (mở, huỷ, mở lại), làm bài, phím A–D và mũi tên, tải lại giữa chừng, nộp, kết quả, làm lại + Hoàn tác, thống kê. Mĩ thuật không quy ra điểm. Hết giờ tự nộp, kể cả khi hộp xác nhận đang mở. Lọc đề theo môn và kỳ đúng số lượng.
- **Lớp và sổ điểm:** thêm lớp (trống, trùng tên, hợp lệ), thêm học sinh (trống, SĐT sai, hợp lệ), điểm danh (lưu, tải lại còn, chặn ngày tương lai), sổ điểm (từ chối 11, lưu 7, nhập liền 4 ô, đổi mức thì thống kê đổi đúng), phẩm chất.
- **Che kết quả:** 33 đường dẫn ở 1366px, tab Kết quả của hồ sơ, tìm nhanh, thông báo và 2 bản PDF (báo cáo học sinh, sổ chủ nhiệm): không lộ điểm, nhận xét, SĐT.
- **Dữ liệu:** sao lưu rồi khôi phục sang trình duyệt trống giống hệt mọi bảng, chỉ khác `lastBackupAt`. 6 file hỏng hoặc mới hơn bị từ chối, dữ liệu không đổi. Nâng cấp v1, v4, v7, v8 lên v9 trong Chrome thật: giữ đủ bản ghi, chỉ bỏ phần bàn giao. Xoá dữ liệu mẫu giữ nguyên lớp thật 5D cùng học sinh và điểm danh.
- **In khi đang ở giao diện tối:** nền trắng, chữ đen, A4; đề và phiếu trả lời của học sinh không có đáp án.
- **Linh vật:** đổi ngày/đêm không cần tải lại, 18:00 tự chuyển, không có phần tử nhận focus, đứng yên khi bật giảm chuyển động, có ảnh thay khi thiếu WebGL, còn 1 ngữ cảnh WebGL sau 10 lần chuyển trang và 9 lần đổi giao diện.
- **Bàn phím và phiên:** Tab không lọt khỏi hộp thoại, viền focus thấy rõ ở cả hai giao diện. 10 trang trong `(app)` khi chưa đăng nhập đều về `/login`.
- `npm test`: 28 file, 508 test đạt. `src/data/quiz/*.json` giống từng byte với `_workspace/02-data/`.

## 3. Chưa kiểm được

- `tsc`, `lint`, `build`: không chạy trong đợt này.
- Không giải lại đáp án trắc nghiệm; chỉ đối chiếu file dữ liệu giống nguồn.
- Request ra ngoài: chỉ ghi lại ở luồng đăng nhập và Trang chủ (toàn bộ về localhost), chưa ghi ở các trang khác.
- Tương phản trang đăng nhập giao diện ngày: chữ nằm trên ảnh nên máy đo không tin được, chỉ xem bằng mắt (đọc rõ).
- Mốc 06:00 tự chuyển sang ngày chưa thử. Che kết quả chỉ quét ở 1366px.
- Safari, Firefox, điện thoại thật, máy in thật, trình đọc màn hình.
- S2-01 dùng đồng hồ giả. N2-01 dùng lần giao đã được bỏ giới hạn giờ trực tiếp trong dữ liệu thử.
- Ảnh tên `*-login.png` của lượt quét thật ra là Trang chủ (đã đăng nhập nên bị chuyển); ảnh trang đăng nhập đúng là `dn-*.png`.

---

# 05 · QA report: Sprout, toàn bộ M1–M8

Người kiểm tra: qa-reviewer · Ngày: 2026-12-23 · Môi trường: Windows 11, Node 24.21, Chrome headless (CDP, script tự viết), bản `next build` chạy `next start -p 3309` (đã tắt). Dữ liệu thử nằm trong hồ sơ Chrome tạm, không đụng dữ liệu của người dùng. Ảnh bằng chứng: `_workspace/06-screens/qa/`.

## Kết luận: **CHƯA ĐẠT**

Lý do: 2 lỗi Nghiêm trọng (mất dữ liệu thật khi "Xoá dữ liệu mẫu"; "Che kết quả" vẫn lộ tên và lý do của em "Cần quan tâm" ở Trang chủ). Phần còn lại chạy đúng; lỗi S1 cũ (khôi phục ghi đè mất dữ liệu) đã sửa thật.

| Milestone | Kết luận | Ghi chú |
|---|---|---|
| M1 Khung + Trang chủ + Sao lưu | **CHƯA ĐẠT** | S-01 (Xoá dữ liệu mẫu xoá cả dữ liệu thật). Khôi phục an toàn đã đạt |
| M2 Lớp, HS, Hồ sơ, Điểm danh | **CHƯA ĐẠT** | S-02 (che kết quả hở ở Trang chủ) |
| M3 Giáo án | ĐẠT | Lỗi Trung bình/Nhẹ ở mục dưới |
| M4 Nhập/xuất, Sổ chủ nhiệm, báo cáo HS | ĐẠT có điều kiện | T-01: Sổ chủ nhiệm tràn ngang ở 390 và 768 |
| M5 Sổ điểm | ĐẠT có điều kiện | T-02: tràn ngang ở 768 |
| M6 Lịch dạy | ĐẠT | |
| M7 Thư viện, Bài tập, Cài đặt năm học | ĐẠT | |
| M8 Báo cáo, Bàn giao, Tìm kiếm | ĐẠT | |

## Lịch sử
QA M1 (2026-12-02) kết luận CHƯA ĐẠT với S1 (khôi phục file `meta: null` làm mất dữ liệu), M-01..M-05. Nay đối chiếu từng mục:
- **S1: ĐÃ SỬA.** Đã thử 15 file hỏng (meta null/thiếu, thiếu bảng students, không phải JSON, phiên bản mới, HS thuộc lớp không có, teacher/settings null, mã điểm danh lạ, `{}`, kết quả mồ côi, app khác, sĩ số 99): tất cả bị từ chối và so sánh toàn bộ IndexedDB trước/sau thì **không đổi một byte**. Khôi phục round-trip chỉ khác `meta.lastBackupAt` (đúng kỳ vọng). Khôi phục file v1 (thiếu 8 bảng mới, thiếu `fromWeek`) thành công, lịch/giáo án/điểm danh dùng được.
- M-01 (nhãn milestone lệch): đã sửa (một nguồn `milestones.ts`). M-02 (sĩ số 1–35): đã sửa (cấu hình + validator + test). M-03 (tiết đã qua dùng opacity): đã sửa (nền xám đặc, đạt tương phản). M-04 (validator lỏng): đã sửa (kiểm tra tham chiếu, kiểu, trùng khoá). M-05 (focus trap): **sửa một phần**, xem T-04.

## 1. Lệnh chạy thật
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | Pass: 20 file, 422 test |
| `npm run lint` | 0 lỗi, 2 cảnh báo ở `_workspace/03-mockups/mock.js` (ngoài mã app) |
| `npm run build` | Pass, 25 trang, các route động là Partial Prerender |

## 2. Lỗi

### Nghiêm trọng
**S-01. "Xoá dữ liệu mẫu" xoá luôn lớp/HS/điểm danh/giáo án THẬT do GV tự nhập** (mất dữ liệu). Agent sửa: web-developer.
- Tái hiện: nạp dữ liệu mẫu, Lớp học > Thêm lớp "5D" (lớp thật, `isSample` không có), Cài đặt > Dữ liệu > Xoá dữ liệu mẫu > tick > xác nhận. IndexedDB sau đó: classes 0, students 0 (trước đó `5a(S),5b(S),5c(S),5d`). Hộp thoại chỉ nói "Lớp 5A, 5B, 5C mẫu … sẽ bị xoá".
- Kỳ vọng: chỉ xoá bản ghi `isSample`, hoặc nói rõ "xoá TOÀN BỘ lớp học" và bắt sao lưu trước. Băng "Bắt đầu lớp thật" ngay trên mọi trang mời GV thêm lớp thật khi còn dữ liệu mẫu, nên kịch bản này rất dễ gặp.
- Vị trí: `src/lib/db/repository.ts:353-380` (`clearSampleData` gọi `.clear()` mọi bảng), `src/components/settings/data-section.tsx:97`.

**S-02. "Che kết quả" không che khối "Cần quan tâm" và thẻ "Phụ huynh" ở Trang chủ** (lộ dữ liệu HS khi chiếu màn hình). Agent sửa: web-developer.
- Tái hiện: bật "Che kết quả" (topbar), mở `/`. Vẫn hiện "Phạm Đức Anh · Vắng 4 buổi trong tháng · GV gắn cờ", "Lý Hoàng Nam · GV gắn cờ", "Hà Minh Châu · GV gắn cờ", và thẻ Phụ huynh có tên phụ huynh, "Mẹ em Minh Khang", "Con bị sốt nhẹ, xin cho con nghỉ buổi chiều ạ". Banner báo "đang che" ở các trang khác nhưng Trang chủ lộ.
- Kỳ vọng: che cờ, lý do, nội dung tin nhắn (như ở `/lop/5a`, hồ sơ, điểm danh, tìm kiếm, in: đã quét 23 trang, các nơi đó sạch).
- Vị trí: `src/components/dashboard/*` (khối Cần quan tâm, thẻ Phụ huynh). Dev-log M1 N-06 hứa "gom vào công tắc che ở M2" nhưng chưa làm.

### Trung bình
- **T-01. Sổ chủ nhiệm tràn ngang ở 390px (scrollWidth 433) và 768px (886).** Thẻ "Khoảng thời gian / Các mục" rộng hơn khung, chữ bị cắt ("học kỳ 2 t…"). Tái hiện: `/lop/5a/so-chu-nhiem` ở 390 hoặc 768. Ảnh `40-so-cn-390.png`. Sửa: web-developer (`src/components/homeroom/*`).
- **T-02. Sổ điểm tràn ngang ở 768px (985px).** Bảng 857px trong khung 768, cột Nhận xét bị cắt, cả trang cuộn ngang. Ảnh `39-so-diem-768.png`. Sửa: web-developer (`src/components/gradebook/*`, `md:` hiện bảng quá sớm).
- **T-03. Chữ nội dung nhỏ hơn 15px.** Đo DOM: nhãn thẻ thống kê Trang chủ 12px; tiêu đề cột và ô điểm danh tuần ở danh sách HS, bảng Giáo án, Sổ điểm 13px; thanh bên và nhiều dòng phụ 14px. Mockup E17 và yêu cầu "bảng 15px" chưa áp cho bảng, dev-log không ghi lệch này. Sửa: web-developer (token `text-body-sm`/`caption`), ui-ux-designer chốt.
- **T-04. Hộp thoại: focus trap còn hở, Esc không trả focus.** Tab liên tục: sau nút cuối, focus nhảy ra "Bỏ qua điều hướng" (ngoài hộp thoại) rồi mới quay lại. Đóng bằng Esc thì focus về `BODY`, không về nút mở. Các `role=dialog` không có `aria-modal`. Vị trí: `src/lib/client/use-focus-trap.ts`, `src/components/ui/modal.tsx`. Sửa: web-developer.
- **T-05. Câu chữ nội bộ của đội dev hiện cho giáo viên.** Sổ điểm và Cài đặt > Đánh giá: "Tạm theo spec mục 9.2 — cần đối chiếu nguyên văn Thông tư … trước M3". Nên đổi thành "Bản tạm, cần đối chiếu văn bản gốc". Vị trí: `src/config/assessment/tt27-tt89-lop5.json` (`sourceNote`). Sửa: web-developer.
- **T-06. Lệch mockup chưa ghi trong dev-log** (đối chiếu chữ mockup với app): (a) Cài đặt thiếu nhóm "Quy định nhà trường" và ô "Họ và tên đầy đủ (in trên hồ sơ)" (E26/E20), nút ghi "Sao lưu" thay vì "Sao lưu ngay" và không có dòng nhắc "Nên sao lưu mỗi tuần"; (b) Sổ điểm thiếu dòng "Muốn xem một em qua cả 4 kỳ: mở Hồ sơ học sinh" và mục "Bỏ “Miễn” (có xác nhận)" nằm trong menu nhưng không có ghi chú; (c) chữ cỡ 12–14px (T-03). Các lệch còn lại (tuần 13 và tuần 16, ngày, số trang "12 trang") đã ghi hoặc chỉ do ngày chạy. Sửa: web-developer, ui-ux-designer cập nhật mockup/README.

### Nhẹ
- N-01. Vùng bấm dưới 44px: ô tìm kiếm cao 42px, breadcrumb "Lớp học"/"5A" 36px, chip lớp ở `/lop` 38px, link tên bài trong bảng Giáo án chỉ cao 19px, link nội dòng "Cài đặt", "Xem cài đặt" 18px. (web-developer)
- N-02. Khôi phục không kiểm `week1Start` là Thứ Hai (`src/lib/db/backup.ts:165`), trong khi Cài đặt chặn. File `week1Start=2026-09-08` vẫn khôi phục được, làm lệch số tuần. (web-developer)
- N-03. Seed tự mâu thuẫn: ghi chép chủ nhiệm "26/10 Tiếp nhận em Đặng Phương Nhi chuyển đến" nhưng em vào lớp 05/10 (biến động sĩ số). `src/lib/db/seed.ts` (buildHomeroomNotes). (web-developer)
- N-04. Nút "Gọi/Zalo" ở Hồ sơ HS giữ nguyên số đầy đủ trong `href` (`tel:0123100448`, `https://zalo.me/0123100448`) kể cả khi bật Che kết quả: rê chuột thấy URL ở thanh trạng thái. Chỉ gửi đi khi bấm. (web-developer)
- N-05. Tìm "Khoa học" gợi ý "Tên gần giống: Phan Phương Hoa, Ngô Khánh Hoa…" (không liên quan). (web-developer, `src/lib/search.ts`)
- N-06. Cài đặt: 28 dấu "—" màu `#7f90aa` 14px chỉ 3,24:1 trên nền trắng. (ui-ux-designer)
- N-07. Sổ điểm mở mặc định "Giữa HK1" dù hôm nay (23/12, tuần 16/18) gần Cuối HK1. (web-developer, tuỳ chọn)
- N-08. Sau "Đăng xuất" (đăng nhập giả lập), dữ liệu HS vẫn nằm nguyên trong IndexedDB (105 HS) và đọc được qua DevTools. Đã ghi ở dev-log mục "Giới hạn"; nhắc lại vì máy dùng chung.
- N-09. Hộp thoại "Chuyển đi" chưa thử chặn ngày tương lai bằng tay (kết quả đo không rõ). Xem "Chưa kiểm được".

## 3. Đã kiểm tra và đạt (có bằng chứng)

**Bảo mật phiên:** 10 route trong `(app)` khi chưa đăng nhập đều về `/login`; đăng xuất xoá phiên, vào lại `/lop/5a` bị chuyển; lỗi form (trống, mã ngắn, email sai) đúng chữ.

**Luồng thật:** Thêm HS (cảnh báo 36/35 không chặn), sửa, chuyển đi (có ngày), hoàn tác, xoá + hoàn tác, em chuyển đi vẫn nằm ở "Đã chuyển đi" và Sổ chủ nhiệm. Điểm danh: Cả lớp có mặt, Vắng có phép/không phép + lý do, Muộn; lưu, tải lại còn; số liệu đồng bộ Trang chủ, danh sách (T2–T6) và Sổ chủ nhiệm; ngày tương lai bị chặn (nút "Ngày sau" tắt, thông báo "Chưa tới ngày này"). Nhập CSV (dán): bắt đúng ngày không có thật (31/02), thiếu tên, tổ 9, SĐT sai; cảnh báo sĩ số 39/35 và 36/35 hỏi "Vẫn nhập"; nhập đúng 3 em mới, không xoá ai. Xuất CSV: BOM + CRLF, không có SĐT mặc định, mặc định không gồm em chuyển đi. Giáo án: tự lưu sau 2 giây, tải lại còn, vượt phút hiện "81/35 phút" (không chặn), đánh dấu đã dạy + hoàn tác, in A4 đúng. Sổ điểm: điểm "8,5", "8.5", "11", "-1", "abc" bị từ chối kèm thông báo và không lưu; "8" lưu và còn sau tải lại; mức T đặt được; Miễn có xác nhận, loại em khỏi thống kê ("Tổng 34 em, Miễn 1") và bỏ Miễn trả lại dữ liệu; điểm chỉ xuất hiện ở kỳ/môn có KTĐK; đề chung chỉ ở Cuối HK1 và Cuối năm; CSV học bạ đủ 14 cột. Lịch dạy: thêm tiết lặp (hiện từ tuần 16 trở đi, không có tuần 15), xung đột ô báo rõ "đã có Chào cờ từ tuần 1", sửa "chỉ tuần này/từ tuần này". Thư viện: `javascript:`, `data:`, `ftp:`, `localhost` bị từ chối; `example.com` tự thành https; tệp 6MB, `.exe`, `.html`, `.svg` bị từ chối; PDF nhỏ lưu được. Link ngoài `target=_blank rel="noopener noreferrer"`. Chấm nhanh: giới hạn nhận xét 200 ký tự, "Đặt Đạt cho em chưa chấm (15)" khớp 35−19−1. Báo cáo, Bàn giao (phiếu in có ghi nguồn số liệu), Tìm kiếm (không khớp nhận xét/SĐT/lý do), Cài đặt năm học (Thứ Ba, năm 2025, 5 phút, ngưỡng 0, tiết chồng giờ đều bị từ chối).

**Nghiệp vụ và dữ liệu:** `tt27-tt89-lop5.json` khớp quy tắc TT27: mức T/H/C, Tốt/Đạt/Cần cố gắng, điểm nguyên 0–10, KTĐK Toán/Tiếng Việt cả 4 kỳ, 4 môn Ngoại ngữ 1/LS-ĐL/Khoa học/Tin học-CN chỉ Cuối HK1 và Cuối năm, 5 phẩm chất, 3 + 7 năng lực. Sĩ số tối đa 35 (1–35 trong cấu hình + test). Tuần 13 = 30/11–04/12/2026 (danh sách tuần của trình soạn giáo án: Tuần 13 · 30/11 – 04/12, Tuần 16 · 21/12 – 25/12). Muộn tính có mặt: 35−3 vắng = 32/35 (Muộn 2 không trừ), khớp Trang chủ, trang điểm danh, Báo cáo. Đếm vắng theo tháng trong Sổ chủ nhiệm khớp phép tính độc lập từ file sao lưu (kiểm 4 em: Linh, Đức Anh, Phúc, Ngọc). Tổng hợp kết quả: mỗi môn cộng đủ 35 (hoặc 34 khi có Miễn). Không có xếp hạng, xếp loại, điểm trung bình ở bất kỳ màn nào (tìm trong mã nguồn và UI). Em chuyển đi giữ hồ sơ, không có phiếu bàn giao, không bị đếm sĩ số. Dữ liệu mẫu hư cấu, SĐT đầu 0123. `src/data/curriculum/*.json` **giống hệt** `_workspace/02-data/*.json` (so sánh byte). Dữ liệu chương trình: 75 + 66 + 32 = 173 bài, khớp ô "73/173".

**Ngày/đêm:** 05:59 → đêm, 06:00 → ngày, 17:59 → ngày, 18:00 → đêm (đo trên trang đăng nhập và Trang chủ bằng đồng hồ giả); lời chào đổi đúng. Nút chuyển Tự động → Ngày → Đêm → Tự động hoạt động trên Trang chủ (có hình đom đóm ở chế độ Đêm, `38-dem-trang-chu.png`).

**Quyền riêng tư:** 0 request ra ngoài (quan sát Network xuyên các luồng, gồm font: tự host). Link ngoài chỉ mở khi bấm. Không thu thập CCCD/định danh (nhập CSV luôn bỏ qua cột này). Che kết quả: không lộ SĐT/nhận xét/thẻ/lý do ở 22 trong 23 trang quét (kể cả tìm kiếm, in, báo cáo HS, bàn giao); chỉ trừ S-02.

**Giao diện:** Không tràn ngang ở 1024, 1280, 1366×768, 1536×864, 1440×900, 1920×1200 trên 22 trang (trừ T-01, T-02 ở 390 và 768). Tương phản đo DOM (nền đặc): không có chữ dưới ngưỡng ở ngày/đêm, các điểm thấp duy nhất là nút bị tắt ("Sắp có", "Tuần này" đang ở tuần hiện tại) và N-06. In (emulate print A4): giáo án, Sổ chủ nhiệm, báo cáo HS, phiếu bàn giao đều ẩn thanh điều hướng và nút, không tràn. Trạng thái trống (sau Xoá dữ liệu mẫu), lỗi, đang tải có chữ tiếng Việt thân thiện. Esc đóng hộp thoại (tay).

## 4. Chưa kiểm được (và lý do)
- In ra máy in/Lưu PDF thật, số trang `@page` (headless chỉ chụp màn hình; đã emulate print media).
- Safari, Firefox, iPad/điện thoại thật, trình đọc màn hình, axe. 390px kiểm bằng viewport emulation (CDP), không phải thiết bị thật; Chrome headless ép ≥500px nên ảnh `42-ds-390.png`, `41-home-390.png` là bản emulation.
- 1920×1080: log tràn ngang của cỡ này không đọc được trong kết quả lệnh (bị cắt); các cỡ lân cận 1536 và 1920×1200 sạch.
- Tương phản trang đăng nhập (kính + ảnh): không đo lại, tin số đo pixel của dev-log mục 0.4. Banner Trang chủ ban đêm chỉ xem bằng mắt qua ảnh (DOM không đo được trên ảnh nền).
- Sĩ số tối đa trong Cài đặt: thử nhập 36/0/abc bằng tay không kết luận được (script chọn nhầm ô); chỉ tin test đơn vị `school-rules`.
- Chặn ngày chuyển đi ở tương lai trong hộp thoại "Chuyển đi" (script không đọc được thông báo).
- Đọc file .xlsx/.xls (app cố ý không hỗ trợ), CSV Windows-1258, kéo-thả file, tệp lưu trong IndexedDB khi quota đầy.
- Đối chiếu mẫu với SGK: so 5 bài Toán tập một (bài 1, 4, 8, 12, 16: tên và trang khớp mục lục) và 4 bài Tiếng Việt tập một (bài 16, 20, 24, 28/31 theo tên và trang khớp mục lục ảnh). Mĩ thuật không có ảnh mục lục trong `02-pages` nên chưa đối chiếu. Chưa đạt mức "10 bài mỗi môn": chỉ ~9 bài; nhưng JSON đúng bản của curriculum-analyst nên rủi ro thấp.
- Nội dung quy định TT27/TT89/Điều lệ trong cấu hình vẫn "bản tạm"; QA chỉ đối chiếu với nội dung đã ghi trong spec và file `documents/Điều lệ trường tiểu học 2026 …md`, chưa với văn bản gốc.
