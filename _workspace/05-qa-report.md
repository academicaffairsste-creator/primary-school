# 05 · QA report: Sprout, Milestone M1 (Khung app + Trang chủ)

Người kiểm tra: QA reviewer · Ngày: 2026-12-02 · Môi trường: Windows 11, Node 24.21, Chrome 158 headless (điều khiển qua CDP bằng script tự viết), `next start` bản build production.

## Kết luận: **CHƯA ĐẠT**

Các tiêu chí chấp nhận chức năng của M1 đều chạy đúng: đăng nhập, Dashboard có số liệu 33/35, các mục sidebar chưa làm hiện "Sắp có", biên ngày/đêm, sao lưu và khôi phục, đăng xuất. Dù vậy vẫn phải kết luận **CHƯA ĐẠT** vì có **1 lỗi Nghiêm trọng gây mất dữ liệu** (S1). Theo quy tắc QA, lỗi mất dữ liệu luôn xếp mức Nghiêm trọng. Lỗi chỉ xảy ra với file sao lưu không do app tạo ra. Sửa xong S1 (và nên sửa luôn M-04) thì M1 có thể đạt.

| Mức độ | Số lỗi |
|---|---|
| Nghiêm trọng | 1 |
| Trung bình | 5 |
| Nhỏ | 11 |
| Lỗi tài liệu (03-design.md, không tính vào lỗi app) | 5 nhóm |

---

## 1. Lệnh build, test, lint (chạy thật)

| Lệnh | Kết quả |
|---|---|
| `npm run build` | **Pass** (exit 0). Next.js 16.4.6, TypeScript pass, 16 route (`/lop/[maLop]` và `/lop/[maLop]/diem-danh` là Partial Prerender) |
| `npm test` | **Pass**: 3 file, 55 test (vitest 5.1.2, 377 ms) |
| `npm run lint` | **Pass**, exit 0, không có thông báo nào |

## 2. Những gì đã kiểm tra và đạt

- **Luồng M1**: mở `/` khi chưa đăng nhập thì chuyển về `/login`. Bấm Đăng nhập khi để trống ô thì hiện lỗi và focus về ô email. Mã GV "ab" bị từ chối, email "abc@x" bị từ chối. Bấm "Điền tài khoản demo" rồi Đăng nhập thì vào `/`. Dashboard hiện **Học sinh 5A 35 · 3 lớp · 103 HS**, **Có mặt 33 · 94% · 33/35**, vòng 33/35, **Có phép 1 / Không phép 1**, "Đã lưu lúc 07:32". 8 mục sidebar chưa làm (cùng `/lop/5a` và `/lop/5a/diem-danh`) đều mở trang "Sắp có", tiêu đề tab đúng, mục đang chọn có `aria-current`.
- **Số liệu khớp dữ liệu**: tôi đọc `seed.ts` và `dashboard.ts` rồi so với IndexedDB thật (meta 1, classes 3, students 103 = 35 + 35 + 33, attendance 63, schedule 27, comments 7). Ngày 02/12 có bản điểm danh ghi 5a-003 = P và 5a-004 = K, nên 35 − 2 = 33, và 33/35 = 94,3% làm tròn thành 94%. Thứ Tư lớp 5A có các tiết 1, 2, 4, 5, đúng như dòng "4 tiết". Trong tháng 12, em Đức Anh vắng 2 buổi, dưới ngưỡng 3, nên chỉ có lý do "GV gắn cờ". Thẻ "Cần quan tâm" có 3 em, sắp theo STT. Bài chờ chấm 26 = 7 + 16 + 3, có gắn chip "Mẫu".
- **Ngày/đêm** (giả lập đồng hồ trong trình duyệt): 05:59 là đêm, 06:00 là ngày, 17:59 là ngày, 18:00 là đêm. **Tự đổi khi đang mở trang** mà không cần tải lại: trang đăng nhập đổi lúc 17:59:48 → 18:00, banner Trang chủ đổi lúc 05:59:48 → 06:00. Công tắc Tự động/Ngày/Đêm đổi được bằng phím mũi tên và lưu vào `localStorage`. Lời chào đổi theo buổi.
- **Trạng thái khác**: Thứ Bảy hiện "Hôm nay là Thứ Bảy. Nghỉ ngơi nhé!" và lịch rỗng. Lúc 07:10 hiện "Chưa điểm danh", nút "Điểm danh lớp 5A" và 2 nhắc việc.
- **Sao lưu → xoá → khôi phục**: bấm Sao lưu thì tải về `sprout-saoluu-2026-12-02.json` và dòng "lần sao lưu gần nhất" được cập nhật. Sau đó tôi xoá dữ liệu mẫu (nút Xoá chỉ bật khi đã tick ô xác nhận), khôi phục từ file, rồi so 8 bảng IndexedDB với dữ liệu trước khi xoá: **giống hệt**. Nút "Chọn file" mở được hộp chọn file thật dù modal đang mở.
- **File khôi phục sai bị từ chối**: không phải JSON, JSON của app khác, phiên bản mới hơn (báo riêng), HS thiếu họ tên, mã điểm danh lạ. Các trường hợp này đều hiện thông báo đúng microcopy và dữ liệu trên máy giữ nguyên.
- **Đăng xuất**: xoá phiên ở cả `localStorage` và `sessionStorage`. Sau đó mở lại `/`, `/cai-dat` hay bấm Back đều về `/login`, không lộ dữ liệu HS. Nếu bỏ tick "Ghi nhớ" thì phiên chỉ nằm trong `sessionStorage`.
- **QĐ 14**: 5A có 35 HS. Đặt sĩ số tối đa = 30 thì Trang chủ hiện băng cam (`role=status`) liệt kê 5A/5B/5C và thẻ Học sinh có chip "Vượt 30". Cảnh báo không chặn thao tác. Ô sĩ số từ chối 36, 60, 5, 3.5 và "abc".
- **QĐ 16**: không có xếp hạng, "top" hay sắp xếp theo điểm. Thẻ Mẹo không còn mẹo "nhận xét mỗi tuần" và không có nút "Viết nhận xét". Không có lời nhắc hay bộ đếm nhận xét nào.
- **Dữ liệu hư cấu**: tên HS ghép từ họ, đệm, tên phổ biến. SĐT có dạng `0123xxxxxx` (10 số, đầu 012 hiện không còn cấp cho di động hay cố định). **SĐT phụ huynh không hiển thị ở bất cứ đâu trong M1.**
- **Quyền riêng tư**: trong suốt cả luồng có 351 request, **0 request ra ngoài**, 0 request khác GET. Chỉ tải tài nguyên của chính app: font tự host, logo, ảnh nền tạm. Không có lỗi console (ngoài 404 cố ý). Metadata có `robots noindex`.
- **Thiết kế**: token màu và font đúng mục 2.10 (đã reset bảng màu Tailwind; Nunito cho tiêu đề, Be Vietnam Pro cho chữ thân). Tôi đo tương phản trên chính các pixel chữ: **chữ trong thẻ kính đạt ở cả 2 chế độ và mọi bề rộng** (ngày ≥ 6,36:1, đêm ≥ 7,73:1). Banner ngày có tên GV 4,89:1, câu phụ 6,88:1. Banner đêm có tên GV 8,2:1.
- **Tiếp cận**: `prefers-reduced-transparency` làm nền kính thành đặc và bỏ blur. `prefers-reduced-motion` tắt đom đóm và chuyển cảnh. `forced-colors` cho kính có viền CanvasText. Có rule fallback `@supports not (backdrop-filter)`. Thứ tự Tab ở trang đăng nhập và sidebar hợp lý, có vòng focus. Link "Bỏ qua điều hướng" đưa focus tới `#noi-dung`. Phím `/` focus vào ô tìm kiếm. Menu thẻ GV mở bằng Enter, đóng bằng Esc và trả focus về nút. Logo có `alt="Sprout"`, ảnh trang trí có `alt=""` hoặc `aria-hidden`.
- **Responsive**: 390, 768, 1024, 1280 px (và 1440 ở trang đăng nhập) đều không tràn ngang. 390 có tab bar dưới và sheet "Thêm". 768–1279 có rail 72 px và drawer. 1280 có sidebar 220 px.
- **Chính tả tiếng Việt**: đã đọc toàn bộ chữ trên Đăng nhập, Trang chủ, Cài đặt và 10 trang "Sắp có". Không thấy lỗi dấu thanh; chỉ có một chỗ không thống nhất (N-10).

---

## 3. Danh sách lỗi

### Nghiêm trọng

**S1. Khôi phục file sao lưu có `data.meta = null` thì dữ liệu bị thay bằng dữ liệu mẫu, kèm thông báo "thành công" (mất dữ liệu)**
- **Vị trí**:
  - `src/lib/db/backup.ts:93`: validator chấp nhận `meta === null`.
  - `src/lib/db/repository.ts:63-76, 110-112`: `writeAll` xoá sạch bảng và không ghi meta.
  - `src/lib/client/data-context.tsx:29`: `reload()` gọi `ensureSeeded()`. Hàm này thấy chưa có meta nên nạp đè dữ liệu mẫu.
- **Tái hiện** (đã chạy thật):
  1. Vào Cài đặt > Khôi phục từ file.
  2. Thả vào một file Sprout hợp lệ có `"meta": null`, GV tên "Tên Thật", 1 lớp "5D", 1 HS.
  3. Màn xem trước hiện "1 lớp · 1 học sinh". Bấm [Khôi phục].
  4. Toast báo "Đã khôi phục dữ liệu từ file sao lưu." nhưng IndexedDB lại chứa **5A/5B/5C, 103 HS, GV "Lan Anh", isSample = true**. Dữ liệu cũ trên máy đã bị xoá, dữ liệu trong file cũng mất.
- **Phạm vi**: file do app tự xuất luôn có meta, nên lỗi chỉ xảy ra với file sửa tay, file từ công cụ khác hoặc file của phiên bản sau. Tuy vậy, validator đã cho file "hợp lệ" và app báo thành công, nên giáo viên không có cách nào nhận ra dữ liệu đã bị thay.
- **Mong đợi**: một trong hai cách:
  - từ chối file không có meta;
  - hoặc khi khôi phục thì tự tạo meta (`isSample` lấy từ dữ liệu, `createdAt` = lúc khôi phục) để `ensureSeeded` không nạp đè.

  Nên thêm test vitest cho trường hợp này: restore rồi `ensureSeeded()` phải trả về `false`.
- **Agent sửa**: web-developer

### Trung bình

**M-01. Trang "Sắp có" và Cài đặt ghi milestone theo bảng cũ, lệch với bảng v2 của spec (mục 8)**
- **Vị trí**:
  - `src/config/nav.ts:43-122`: Giáo án "M5" (v2: M3), Sổ điểm "M3" (v2: M5), Thư viện "M6" (v2: M7), Lịch dạy "M4" (v2: M6), Bài tập "M5+" (v2: M7), Báo cáo "M2b" (v2: M4 cho báo cáo 1 HS).
  - `src/components/settings/settings-page.tsx:212`: "(cùng Lịch dạy, M4)".
  - `settings-page.tsx:281`: "sẽ có ở M3".
- **Tái hiện**: bấm Giáo án ở sidebar thì thấy chip "Sắp có · M5" và câu "(M5)".
- **Mong đợi**: số milestone khớp bảng v2 (hoặc bỏ số và chỉ ghi "bản sau" cho tới khi người dùng duyệt bảng). Nguồn gốc lỗi là 03-design.md §8 vẫn dùng số cũ (xem mục Lỗi tài liệu).
- **Agent sửa**: web-developer (code), ui-ux-designer (tài liệu)

**M-02. Ô "Sĩ số tối đa" chỉ nhận 10–35, trong khi spec US-16 ghi "Chỉ nhận số nguyên 1–60"**
- **Vị trí**: `src/config/school-rules.ts:9` và `effectiveMaxClassSize()` (dòng 18-22). Hàm này còn kẹp ngầm giá trị 36–60 đọc từ file sao lưu về 35.
- **Tái hiện**: Cài đặt > Năm học, nhập 36 hoặc 60 rồi Lưu. App báo "Nhập số nguyên từ 10 đến 35."
- **Mong đợi**: làm theo spec (1–60), hoặc product-planner sửa spec thành 10–35. Điểm lệch này chưa có trong bảng D1–D15; R2 trong dev-log có nhắc nhưng không ghi là lệch so với spec.
- **Agent sửa**: web-developer (cần product-planner chốt)

**M-03. Tiết đã qua trong "Lịch dạy hôm nay" (opacity 0,6) có tương phản chữ khoảng 2,8:1, không đạt AA**
- **Vị trí**: `src/components/dashboard/dashboard.tsx:173` (`opacity-60`), theo đúng 03-design.md §7.2 dòng 1115 ("Tiết đã qua có opacity .6").
- **Tái hiện**: mở Trang chủ sau 10:15 (hoặc chiều). Tên môn sky-700 trên sky-200, sau khi nhân opacity 0,6, chỉ còn khoảng **2,8:1**. Dòng caption ink-700 còn khoảng 3,7:1. Đến chiều thì gần như cả thẻ bị mờ.
- **Mong đợi**: chữ ≥ 4,5:1. Ví dụ chỉ làm mờ nền hoặc thêm nhãn "Đã qua" thay cho opacity toàn dòng.
- **Agent sửa**: ui-ux-designer (đổi quy định), web-developer

**M-04. Validator khôi phục còn bỏ lọt dữ liệu không nhất quán**
- **Vị trí**: `src/lib/db/backup.ts`
  - dòng 145-147: không kiểm tra `comments[].studentId` có tồn tại hay không;
  - dòng 122-130: không kiểm tra kiểu của `guardian`, `gender`, `group`;
  - dòng 105-106: `periodTimes` chỉ cần là chuỗi, không kiểm tra dạng `HH:MM`.
- **Tái hiện** (đã chạy): thả file có nhận xét gắn với HS "ghost", hoặc `guardian: "abc"`, hoặc `periodTimes: ["abc"]`. Cả ba đều qua kiểm tra và hiện màn xem trước kèm nút [Khôi phục]. Tôi chưa kiểm hậu quả hiển thị ở M1; M2 sẽ đọc các trường này.
- **Mong đợi**: từ chối các file này bằng cùng thông báo "không phải file sao lưu… hoặc đã bị hỏng".
- **Agent sửa**: web-developer

**M-05. Drawer điều hướng (768–1279 px) có `aria-modal="true"` nhưng không chuyển focus vào trong và không giữ focus**
- **Vị trí**: `src/components/shell/sidebar.tsx:220-234`
- **Tái hiện**: ở 1024 px, bấm nút `panel-left-open`. Drawer mở nhưng `document.activeElement` vẫn là BODY. Nhấn Tab thì focus đi vào nội dung phía sau lớp phủ.
- **Mong đợi**: focus vào nút đầu tiên trong drawer, Tab chỉ chạy vòng bên trong drawer, đóng thì trả focus về nút mở. Có thể dùng `<dialog>` như `Modal` đang làm.
- **Agent sửa**: web-developer

### Nhỏ

**N-01. Khẩu hiệu bên trái trang đăng nhập ban ngày không đạt 4,5:1 như design yêu cầu**
- **Vị trí**: `src/components/login/login-screen.tsx:162-170`, design §7.1 dòng 1051.
- **Số đo** (pixel chữ, không tính text-shadow):
  - câu phụ 16 px trắng 92%: min 3,16, trung vị 4,39 (ở 1440 px);
  - chip "Grow every lesson" 12 px: min 2,80;
  - tiêu đề 30 px: min 2,98, p5 3,19 (chữ lớn, gần ngưỡng 3:1).
- Ban đêm đạt. Lỗi phụ thuộc ảnh nền tạm, cần đo lại khi có P4a.
- **Agent sửa**: ui-ux-designer, web-developer

**N-02. Nút "Mở phần Dữ liệu" trong thẻ Mẹo chỉ cao 36 px (< 44)**
- **Vị trí**: `src/components/shell/sidebar.tsx:143` (`min-h-9`)
- **Agent sửa**: web-developer

**N-03. Tab bar điện thoại: tab "Lớp học" và "Sổ điểm" không có dấu "Sắp có"**
- Sheet "Thêm" và nút Điểm danh thì có.
- **Vị trí**: `src/components/shell/mobile-tabbar.tsx:32-41`
- **Tái hiện**: ở 390 px, nhìn tab bar dưới.
- **Agent sửa**: web-developer

**N-04. Vùng bấm nhỏ**
- Nút đóng ô tìm kiếm trên điện thoại 36×36 (`src/components/shell/topbar.tsx:66`, `size-9`).
- Link "Bỏ qua điều hướng" cao 24 px khi hiện (`src/components/shell/app-shell.tsx:80`).
- **Agent sửa**: web-developer

**N-05. Trang 404 là trang mặc định tiếng Anh ("This page could not be found.")**
- Thiếu trang `not-found.tsx` tiếng Việt có nút về Trang chủ.
- **Tái hiện**: mở `/khong-ton-tai`.
- **Agent sửa**: web-developer

**N-06. Thẻ thống kê "Cần quan tâm" hiện tên các em ("Đức Anh · Hoàng Nam · Minh Châu")**
- Wireframe §7.2 chỉ có số và "xem →". Khi chiếu màn hình lên lớp (chế độ che kết quả phải tới M2 mới có), tên HS được GV gắn cờ hiện ngay ở hàng thẻ đầu, và danh sách bên dưới cũng hiện tên kèm lý do.
- **Vị trí**: `dashboard.tsx:102, 123, 329-350`
- **Mong đợi**: thẻ thống kê chỉ hiện số. Cân nhắc gom danh sách tên vào phạm vi của công tắc che kết quả ở M2.
- **Agent sửa**: ui-ux-designer, web-developer

**N-07. Dữ liệu mẫu tự mâu thuẫn**
- Nhận xét của 5a-004 ngày 30/11 ghi "Vắng không phép buổi sáng, đã nhắn phụ huynh." nhưng điểm danh ngày 30/11 lại ghi em này **P** (có phép, "Ốm").
- **Vị trí**: `src/lib/db/seed.ts:245` so với `seed.ts:211-214`. Ngày phụ thuộc thời điểm nạp seed.
- M1 chưa hiển thị nhận xét, nhưng M2 sẽ hiện.
- **Agent sửa**: web-developer

**N-08. Sau "Xoá dữ liệu mẫu / Bắt đầu lớp thật", Trang chủ vẫn còn nội dung mẫu nhắc đến HS hư cấu**
- Các thẻ mẫu vẫn hiện: "Bài chờ chấm 26", "28/35"; tin phụ huynh "Mẹ em Minh Khang", "Bố em Gia Hân". Thẻ "Có mặt hôm nay" ghi "Chưa điểm danh" dù chưa có lớp nào.
- **Vị trí**: `dashboard.tsx:120-122, 210-237, 285-305`
- **Mong đợi**: khi `meta.isSample = false`, ẩn các thẻ mẫu hoặc hiện trạng thái rỗng.
- **Agent sửa**: web-developer

**N-09. ARIA chưa đúng mẫu**
- Menu thẻ GV có `role="menu"` nhưng khi mở không chuyển focus vào mục đầu và không hỗ trợ phím mũi tên (`sidebar.tsx:116-128`).
- Ô tìm kiếm khai `role="combobox"` cùng `role="listbox"` nhưng trong listbox không có `option` nào, chỉ có đoạn văn (`topbar.tsx:57-75`).
- **Mong đợi**: dùng nút + danh sách thường, hoặc làm đủ theo mẫu ARIA.
- **Agent sửa**: web-developer

**N-10. Chính tả không thống nhất: "cuối kì" và "Học kỳ"**
- "Cô cho em hỏi lịch kiểm tra cuối **kì** ạ." (`src/data/sample/static-cards.ts:8`), trong khi mọi chỗ khác viết "Học **kỳ**".
- **Agent sửa**: web-developer

**N-11. Trên 390 px, nút "Đăng nhập bằng tài khoản trường" bị xuống 2 dòng, chip "Sắp có" nằm lệch**
- **Vị trí**: `login-screen.tsx:281-288`
- **Agent sửa**: web-developer

---

## 4. Lỗi tài liệu trong `_workspace/03-design.md` (app M1 đã làm đúng quy định; không tính là lỗi app)

Agent sửa: **ui-ux-designer**. Nên sửa trước khi bắt đầu M2.

1. **Trái QĐ 16 (nhận xét không bắt buộc)**:
   - dòng 678-680: thẻ Mẹo "Nhận xét ngắn mỗi tuần…" và nút [Viết nhận xét] "→ mở hồ sơ HS gần nhất chưa có nhận xét trong tuần";
   - dòng 1207 và 1380: "Chưa có nhận xét nào. Một câu ngắn mỗi tuần là đủ."
2. **Sĩ số 36/34 (QĐ 14 là 35)**: các dòng 22, 207, 796, 833, 946, 949-950, 984, 1100-1101 ("36", "3 lớp·104"), 1108, 1116, 1128-1136, 1214, 1226, 1232, 1256, 1272, 1387, 1414, 1504.
3. **Slogan cũ "Dạy·Kết nối·Theo dõi"** (QĐ 12 là "Grow every lesson"): dòng 663 và 995.
4. **Số milestone cũ**: §7.7 (Sổ điểm "M3"), §8.0 Sổ theo dõi (M3), §8.1 Lịch dạy (M4), §8.2 Giáo án (M5), §8.3 Thư viện (M6), Luồng 3 (M3), dòng 1206, L19 "M2b". Bảng v2 của spec là M5, M6, M3, M7, M4. Lỗi này dẫn tới M-01.
5. §7.6 dòng 1277: "Xong thì chuyển tới Lớp học". App chuyển về Trang chủ (D13, hợp lý ở M1 vì `/lop` là "Sắp có"); cần ghi rõ cách xử lý này cho M1.

## 5. Chưa kiểm tra được (và lý do)

- **Safari, Firefox, iPad thật, trình đọc màn hình (NVDA/VoiceOver)**: máy chỉ có Chrome/Edge, và tôi chạy headless.
- **Trình duyệt thật sự không hỗ trợ `backdrop-filter`**: Chrome có hỗ trợ, nên tôi chỉ xác nhận rule `@supports not (...)` có trong CSS đã build. `prefers-reduced-transparency` và `forced-colors` chỉ kiểm bằng giả lập của Chrome.
- **Phóng to 200%** và **ảnh chụp ở chế độ forced-colors**: chưa đánh giá bằng mắt.
- **Nhắc sao lưu "Đã N ngày chưa sao lưu"** khi quá 7 ngày: chưa giả lập. Mới thấy nhánh "Chưa sao lưu lần nào".
- **Tên bài gợi ý theo tuần** (dữ liệu của curriculum-analyst): app ghi rõ là "ước lượng". Tôi không lấy mẫu đối chiếu SGK vì tên bài không thuộc tiêu chí chấp nhận của M1.
- **Câu hỏi/đáp án**: M1 không có phần này.
- **Giấy phép ảnh nền tạm `public/tam/*-TAM.jpg`**: chưa rõ, như dev-log đã ghi. Không được deploy công khai.
