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
