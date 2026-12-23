# 04 · Dev log — Sprout

Người viết: web-developer · Cập nhật: 2026-12-02 (vòng sửa 1) · Milestone: **M1 (Khung app + Trang chủ)**, xong vòng sửa 1, chờ QA kiểm lại (T9)

---

## 0. Vòng sửa 1 (sau `05-qa-report.md` + QĐ 22), 2026-12-02

### 0.1 Kết quả chạy thật

| Lệnh | Kết quả |
|---|---|
| `npm run build` | **Pass.** Next.js 16.4.6, TypeScript pass, 16 route + `/_not-found` (trang 404 tiếng Việt mới) |
| `npm test` | **Pass: 4 file, 69 test** (trước: 3 file, 55 test) |
| `npm run lint` | **Exit 0, 0 lỗi, 2 cảnh báo.** Cả 2 cảnh báo nằm ở `_workspace/03-mockups/mock.js` (file của agent thiết kế đang làm, `'e' is defined but never used`), không thuộc mã nguồn app. Tôi không sửa file đó. Nếu muốn lint sạch hẳn, nên thêm `_workspace/**` vào ignore của ESLint (chưa làm, vì là cấu hình chung) |
| `npx tsc --noEmit` | Pass |
| Chrome headless (CDP, `next start -p 3210`) | Trang đăng nhập ngày/đêm ở 390, 768, 1024, 1440, 1920: **không tràn ngang, 0 lỗi console**, mọi chữ đạt ngưỡng (bảng 0.4). Drawer 1024px: mở thì focus vào nút "Thu gọn" trong drawer; 25 lần Tab/Shift+Tab vẫn ở trong drawer; Esc đóng và trả focus về nút "Mở thanh điều hướng đầy đủ" |

Ghi chú quy trình: trong lúc chỉnh CSS, tôi có gửi request đọc (GET) tới dev server sẵn có ở cổng 3000 (không phải tôi mở) để chụp thử. Sau khi được nhắc, tôi chuyển hẳn sang server riêng ở cổng 3210. Tôi không tắt hay khởi động lại server ở cổng 3000. Server 3210 và các Chrome headless đã tắt khi xong.

**Ảnh chụp** (scratchpad, bản build production):
- `C:\Users\LENOVO\AppData\Local\Temp\claude\3c4ddab5d044930a\94ea1db9-d3b3-432c-ad20-eb1a5f786bd8\scratchpad\shots\login-day-1440.png`
- `C:\Users\LENOVO\AppData\Local\Temp\claude\3c4ddab5d044930a\94ea1db9-d3b3-432c-ad20-eb1a5f786bd8\scratchpad\shots\login-night-1440.png`
- `C:\Users\LENOVO\AppData\Local\Temp\claude\3c4ddab5d044930a\94ea1db9-d3b3-432c-ad20-eb1a5f786bd8\scratchpad\shots\login-day-390.png` và `login-day-390-full.png` (toàn trang)
- `C:\Users\LENOVO\AppData\Local\Temp\claude\3c4ddab5d044930a\94ea1db9-d3b3-432c-ad20-eb1a5f786bd8\scratchpad\shots\login-night-390.png` và `login-night-390-full.png`
- Cùng thư mục có thêm ảnh 768/1024/1920 và `contrast-report.json` (số đo từng đoạn chữ)

### 0.2 Phần A: lỗi QA đã sửa

| ID | Đã làm |
|---|---|
| **S1** | (1) `validateData` (`src/lib/db/backup.ts`) **bắt buộc có `meta`, `teacher`, `settings`** và kiểm tra kỹ từng trường. `meta: null` hoặc thiếu meta thì bị từ chối bằng thông báo "không phải file sao lưu… hoặc đã bị hỏng". (2) `restoreBackup` (`repository.ts`) **tự kiểm tra lại file** (gọi thẳng với dữ liệu chưa kiểm tra sẽ ném `RestoreError`, không ghi gì). Sau đó ghi đè trong **một transaction Dexie**, đọc lại số lớp/HS/điểm danh/nhận xét **ngay trong transaction** và đối chiếu với file: lệch thì ném lỗi, cả transaction bị huỷ. (3) **`reload()` không còn gọi `ensureSeeded`**: chỉ lần mở app đầu tiên mới có thể nạp dữ liệu mẫu. (4) `ensureSeeded` chỉ nạp khi máy **thật sự trống** (không có meta và mọi bảng rỗng). Nếu có dữ liệu mà mất meta thì chỉ tạo lại meta (`isSample=false`), không nạp đè. (5) Thông báo thành công dùng **số đọc lại từ máy**: "Đã khôi phục từ file: N lớp · N học sinh · …". Khi lỗi, modal báo "Chưa khôi phục được. Dữ liệu trên máy vẫn giữ nguyên như trước." kèm chi tiết. **Test:** tái hiện S1 (`meta: null` → bị từ chối, gọi thẳng `restoreBackup` → `RestoreError`, dữ liệu giữ nguyên); thiếu meta/teacher/settings; khôi phục file thật xong `ensureSeeded()` = `false` và dữ liệu đúng là của file; mất meta thì không nạp đè; **lỗi giữa chừng** (giả lập `comments.bulkPut` lỗi sau khi các bảng khác đã bị xoá và ghi) thì `loadAll()` vẫn y hệt trước |
| **M-04** | Validator kiểm thêm: nhận xét → HS phải tồn tại; `guardian` phải là object có `relation` ∈ {Mẹ, Bố, Ông, Bà, Khác}, `phone`/`zalo` là chuỗi; `gender` ∈ {nam, nu}; `group` là số nguyên; `periodTimes` không rỗng và đúng `HH:MM` (00:00–23:59); lịch/điểm danh → lớp phải tồn tại; lớp chủ nhiệm → lớp phải tồn tại; không trùng khoá chính ở lịch, điểm danh, nhận xét; `maxClassSize` thuộc 1–35. Có 6 test mới |
| **M-05** | Hook mới `src/lib/client/use-focus-trap.ts`: khi mở thì focus vào phần tử đầu tiên, Tab/Shift+Tab chạy vòng trong vùng, Esc đóng, đóng thì trả focus về nút mở, focus lọt ra ngoài thì kéo về. Dùng cho drawer 768–1279 và sheet "Thêm" trên điện thoại. Lớp phủ đổi từ `<button>` thành `div aria-hidden` (bấm chuột vẫn đóng được) |
| **M-01** | Nguồn duy nhất: **`src/config/milestones.ts`** (bảng v2 + map tính năng → milestone). `nav.ts`, Cài đặt, ô tìm kiếm, trang Điểm danh "Sắp có" và thẻ "Bài chờ chấm" đều đọc từ đây. Kết quả: Lớp học/Điểm danh/Tìm kiếm **M2**, Giáo án **M3**, Báo cáo 1 HS **M4**, Sổ điểm **M5**, Lịch dạy **M6** (Cài đặt Năm học đi cùng), Thư viện và Bài tập **M7**. Phụ huynh vẫn ghi "chưa lên lịch" |
| **M-02** | `SCHOOL_RULES.maxClassSizeLimits = { min: 1, max: 35 }`, kèm ghi chú lý do ngay trong cấu hình (tối đa 35, tỉnh chỉ được giảm). Thêm `isValidMaxClassSize()`. `effectiveMaxClassSize` **không kẹp ngầm** nữa: giá trị sai thì dùng 35 (file ngoài 1–35 đã bị validator từ chối). Có test |
| **M-03** | Tiết đã qua **không còn `opacity-60`**. Dùng nền trung tính `surface-muted` + viền nét đứt, tên môn `ink-700` (≈ 8,6:1), dòng phụ `ink-600` (≈ 7:1), giờ gạch ngang, và chip "✓ Đã qua" (`ink-600` trên trắng ≈ 7,6:1). Lệch design §7.2, ghi ở 0.5 |
| N-02 | Nút "Mở phần Dữ liệu" `min-h-11` (44px) |
| N-03 | Tab "Lớp học"/"Sổ điểm" trên điện thoại có chấm cam và chữ "Sắp có" nhỏ dưới nhãn |
| N-04 | Nút đóng tìm kiếm 44×44. Link "Bỏ qua điều hướng" cao 44px khi focus |
| N-05 | `src/app/not-found.tsx`: trang 404 tiếng Việt, có nút "Về Trang chủ" |
| N-06 | Thẻ thống kê "Cần quan tâm" chỉ hiện **số** và "Xem danh sách →", không hiện tên. Danh sách tên bên dưới giữ nguyên (gom vào công tắc che kết quả ở M2) |
| N-07 | Nhận xét mẫu 5a-004 đổi thành "Em nghỉ ốm mấy hôm, đã nhắn hỏi thăm phụ huynh…", không còn mâu thuẫn với điểm danh P |
| N-08 | Khi `meta.isSample = false`: ẩn thẻ Bài tập/Phụ huynh/Trò chơi mẫu. Thẻ "Bài chờ chấm" hiện "—" và "Sắp có (M7)". Thẻ "Có mặt hôm nay" hiện "Chưa có lớp chủ nhiệm" nếu không có lớp |
| N-09 | Menu thẻ GV bỏ `role=menu/menuitem` và dùng nút + danh sách thường (`aria-expanded`, `aria-controls`). Ô tìm kiếm bỏ `combobox/listbox` và dùng `aria-describedby` trỏ tới hộp `role=status` |
| N-10 | "cuối kì" → "cuối kỳ" |
| N-11 | Trang đăng nhập làm lại: nút "Đăng nhập bằng tài khoản trường" nằm 1 dòng ở 390px (chữ 13px, `nowrap`, chip "Sắp có" cùng hàng) |
| N-01 | Trang đăng nhập làm lại theo QĐ 22. Số đo mới ở 0.4 |

### 0.3 Phần B: trang đăng nhập theo QĐ 22

File chính: `src/components/login/login-screen.tsx`, `src/app/globals.css` (token `--lg-*` và lớp `.lg*`), `src/lib/login-stats.ts` (+ test).

- **Bố cục ≥ 1024** (lưới 58/42, 2 hàng):
  - **Thanh trên kính**: logo Sprout trái; giữa có Giới thiệu · Tính năng · Chương trình (anchor trong trang) · Liên hệ (chip "Sắp có", không bấm được); phải là công tắc Tự động/Ngày/Đêm dạng pill kính.
  - **Tấm kính lớn trái**: bo 36px, phủ cả 2 hàng. Bên trong: chip "🌱 Grow every lesson"; tiêu đề 3 dòng **"Soạn bài. / Điểm danh. / Kết nối."**, dòng cuối màu nhấn (ngày `#8af2cf` xanh ngọc, đêm `#a3d96b` có glow); mô tả; form (email/mã GV và mật khẩu cạnh nhau, nút hiện mật khẩu, Caps Lock, ghi nhớ, "Quên mật khẩu? Sắp có", nút pill gradient "Đăng nhập", nút phụ "Đăng nhập bằng tài khoản trường · Sắp có", ghi chú bản demo và "Điền tài khoản demo"); hàng 3 điểm nổi bật (Lưu trên máy · Theo TT27 / TT89 · Bảo mật dữ liệu HS), icon trong ô kính, ngăn bởi vạch mảnh, có dòng phụ.
  - **Linh vật**: ảnh nền tạm full-bleed `object-cover` giữa. Rùa và đom đóm nằm sẵn ở nửa phải; tấm kính phủ vùng chữ in sẵn của ảnh.
  - **Thanh số liệu kính**: góc phải dưới, 4 ô (icon, số, nhãn): **35** HS tối đa mỗi lớp (`SCHOOL_RULES.maxClassSize`), **75** bài Toán 5, **66** bài Tiếng Việt 5, **32** hoạt động Mĩ thuật 5 (`countLessons()` đếm từ JSON). Test đối chiếu với số đếm độc lập từ JSON. Dòng "Ảnh nền TẠM…" đặt trong thanh này để đọc được.
  - Ở 1440×900 trang vừa đúng 900px, không cuộn.
- **< 1024**: tấm kính chiếm toàn bề rộng. Trên tấm kính có "ô cửa sổ" 2:1 cắt phần linh vật từ ảnh tạm. Thanh số liệu thành lưới 2×2 dưới form. Menu giữa ẩn. 2 nút đăng nhập xếp dọc ở < 640 và ở 1024–1279. 390px không tràn ngang.
- **Che chữ in sẵn của ảnh tạm**: tấm kính lớn và thêm 3 "dải mờ" trong lớp cảnh (`.sp-scene-veil-top/bottom/left`: `backdrop-filter: blur(22px)` + gradient tối, viền mờ dần). Các dải này che phần nav của ảnh ("AquaLife", "Lumo", "Features…", "Get started") và thẻ ở mép dưới ảnh đêm. Trên ảnh chụp 390–1920 không còn đọc được chữ thương hiệu của ảnh. Ảnh đêm còn lộ khung ô tìm kiếm (chỉ có nút mũi tên, không có chữ) ở giữa phải.
- **Liquid glass**, token thực tế:

| Token | Ngày | Đêm |
|---|---|---|
| Tint (`--lg-tint`) | trắng 0,20 → 0,12 → 0,10 (135°) | xanh rừng `rgba(30,84,58,.30)` → `rgba(14,42,31,.22)` → `.18` |
| Scrim tối sau tint (`--lg-scrim`) | `rgba(4,20,66,.54 → .60)`; thanh trên + số liệu `.56 → .72` (ngang) | `rgba(2,12,8,.36 → .44)`; mạnh `.42 → .50` |
| Blur | `blur(24px) saturate(180%)`; < 768: 18px | `blur(24px) saturate(170%)` |
| Viền | 1px gradient 140°: trắng .95 ở góc trên-trái → .38 → .08 → .06 → .42 ở góc dưới-phải (mask) | lá non `rgba(206,244,158,.85)` → … → `rgba(163,217,107,.40)` |
| Specular | dải trắng .26→0 ở 30% trên cùng + đốm radial góc trên-trái | tông lá .16 |
| Bóng | inset trên `rgba(255,255,255,.6)`, inset dưới .18, inset trái .12, glow trong 28px; ngoài `0 30px 80px rgba(3,14,52,.38)` + `0 4px 14px` | inset lá .38; ngoài `rgba(0,0,0,.5)` + glow lá |
| Ô nhập | trắng .14 trên nền tối `rgba(4,18,60,.22)`, viền trắng .50, chữ trắng, placeholder `#e8eeff` | trắng .12 trên `rgba(0,8,4,.12)`, viền `rgba(214,240,190,.48)`, placeholder `#d3e8da` |
| Nút chính | pill gradient `#1f7d47 → #12755f → #0b6c7c`, chữ trắng, glow | `#b6e67f → #a3d96b → #6fd39a`, chữ `#0b3a1c` |
| Fallback đặc (`--lg-solid`) | `rgba(9,30,84,.95)` | `rgba(8,28,20,.95)` |

  - Kính lồng trong tấm lớn (chip, ô icon, công tắc) dùng `.lg-inset` **không có backdrop-filter**, vì backdrop-filter lồng nhau chỉ thấy tấm cha.
  - **Fallback**: `@supports not (backdrop-filter)` dùng nền đặc `--lg-solid`, tắt specular, dải mờ thành nền tối .85. `prefers-reduced-transparency`: nền đặc, bỏ blur. `forced-colors`: Canvas/CanvasText, Field, ButtonFace, Highlight cho nút đang chọn. `prefers-reduced-motion`: giữ quy tắc cũ (tắt chuyển cảnh, bong bóng, đom đóm). Trình duyệt tự điền: giữ chữ trắng trên nền tối.
- **Ngày/đêm**: giữ nguyên logic (inline script gắn `data-daypart` trước khi vẽ, đồng hồ dùng chung, mốc 06:00/18:00, công tắc lưu localStorage). Ảnh nền mờ dần 1200ms qua `.sp-scene`.

### 0.4 Số đo tương phản (đo trên pixel thật, Chrome headless, build production)

Cách đo: chụp trang, rồi chụp lại khi mọi chữ, placeholder và icon trong `#sp-login` được làm trong suốt (chỉ còn nền thật sau chữ: ảnh qua kính, tint, scrim). Với từng đoạn chữ, tính tỉ lệ tương phản giữa màu chữ (đã trộn alpha) và **từng pixel nền** trong khung chữ, rồi lấy **giá trị nhỏ nhất** (trường hợp xấu nhất). Placeholder đo trong vùng chữ của ô trống. Chữ lớn = ≥ 24px, hoặc ≥ 18,66px đậm. Trang được chụp sau khi chuyển cảnh xong. Số liệu đầy đủ: `scratchpad\shots\contrast-report.json`.

| Khung hình | Chữ thường: min (đoạn thấp nhất) | Chữ lớn: min (đoạn thấp nhất) | Kết quả |
|---|---|---|---|
| Ngày 1440×900 | **5,08** ("Chào buổi chiều!"); placeholder 5,32 | **4,36** ("Kết nối.") | Đạt |
| Ngày 390×844 | **4,67** (đoạn mô tả) | **3,25** ("Kết nối.") | Đạt |
| Ngày 1024 / 768 / 1920 | 4,81 (placeholder) / 5,26 / 5,26 | 4,05 / 4,71 / 3,60 | Đạt |
| Đêm 1440×900 | **7,37** (chữ nút "Đăng nhập" `#0b3a1c` trên gradient lá); placeholder 8,74 | **3,71** ("Kết nối." `#a3d96b`) | Đạt |
| Đêm 390×844 | **7,04** (placeholder) | **4,25** ("Kết nối.") | Đạt |
| Đêm 1024 / 768 / 1920 | 5,93 / 7,37 / 7,37 | 3,64 / 6,02 / 3,17 | Đạt |

0 đoạn chữ dưới ngưỡng ở cả 10 khung hình. Nút "tài khoản trường" bị tắt vẫn đạt ≥ 7,26 dù WCAG không bắt buộc. **Biên hẹp cần QA để ý:** dòng nhấn "Kết nối." ở 1920 đêm (3,17) và 390 ngày (3,25) chỉ vừa qua ngưỡng 3:1 của chữ lớn. Khi thay ảnh nền thật (P4a/P4b) phải đo lại.

### 0.5 Điểm lệch so với spec/thiết kế (vòng này)

| # | Lệch | Lý do |
|---|---|---|
| D16 | **Không dùng SVG `feDisplacementMap`** cho khúc xạ viền. Hiệu ứng "kính" làm bằng viền gradient, specular, inset shadow nhiều hướng | `backdrop-filter: url(#…)` chỉ chạy trên Chromium. Ngoài ra kính lồng nhau thì backdrop chỉ thấy tấm cha, nên lớp khúc xạ riêng cho viền sẽ bị blur của tấm chính làm nhoè mất. Brief cho phép bỏ qua nếu không ổn định |
| D17 | Kính ngày có **thêm lớp scrim xanh đậm .54–.72** dưới tint trắng .10–.20. Ô nhập là trắng .14 trên nền tối .22 | Không có lớp này thì chữ trắng chỉ đạt 2,8:1 trên vùng tia nắng và mai rùa (lần đo đầu). QĐ 22 cho phép "lớp phủ tối nhẹ phía sau kính" |
| D18 | Thanh số liệu nằm ở **cột phải, dưới linh vật**, không đè ngang lên tấm kính như `morning.jpg` | Tấm kính phải cao hết vùng giữa (chứa cả form). Thanh đặt ở cột phải vừa che phần thẻ in sẵn ở đáy ảnh, vừa không đè lên form |
| D19 | Nav giữa: "Giới thiệu · Tính năng · Chương trình" là anchor trong trang, "Liên hệ" là nhãn "Sắp có" | Brief: không dẫn ra ngoài |
| D20 | Logo vẫn nằm trên "viên" trắng (D4 cũ) | PNG gốc có nền trắng. Hết lệch khi có P5a/P5b |
| D21 | Ô placeholder P4a/P4b 120px (D3 cũ) **bỏ**. Ở < 1024 thay bằng ô "cửa sổ" cắt linh vật từ ảnh tạm. Ở < 1024 có thêm lớp tối `rgba(3,14,50,.5)` trên ảnh nền | Ở < 1024 tấm kính phủ lên vùng sáng nhất của ảnh. Không có lớp tối thì chữ chỉ đạt khoảng 1,9:1 |
| D22 | Ảnh nền **không còn lật ngang, không blur toàn ảnh** (khác D2 cũ). Chữ in sẵn được che bằng tấm kính + 3 dải mờ | Bố cục mới khớp ảnh gốc (linh vật bên phải) và linh vật cần sắc nét |
| D23 | Tiết đã qua: nền trung tính + chip "Đã qua" thay cho `opacity .6` (design §7.2 dòng 1115) | QA M-03: opacity làm chữ tụt còn khoảng 2,8:1 |
| D24 | Thẻ "Cần quan tâm" không hiện tên (wireframe chỉ có số); ẩn thẻ mẫu khi đã xoá dữ liệu mẫu | QA N-06, N-08 |
| D25 | Sĩ số tối đa nhận 1–35 (spec US-16 cũ ghi 1–60) | Orchestrator chốt (QA M-02). Lý do ghi trong `school-rules.ts` |

Cần ui-ux-designer cập nhật `03-design.md` §7.1/§2.8 theo bảng token 0.3 (D14 trong `00-status.md`), §7.2 (tiết đã qua) và số milestone §8 theo `src/config/milestones.ts`.

### 0.6 Giới hạn còn lại

- Chưa thử Safari, Firefox, iPad thật, trình đọc màn hình; chưa đánh giá bằng mắt ở chế độ forced-colors. `prefers-reduced-transparency` và trường hợp không có backdrop-filter mới kiểm qua CSS, chưa chụp ảnh.
- Ảnh nền tạm chỉ có 735×490px nên phóng lên 1440 trở lên trông hơi mềm. Giấy phép vẫn chưa rõ; vẫn ghi "Ảnh nền TẠM", không deploy công khai.
- Thông báo lỗi khôi phục hiện chi tiết kỹ thuật trong mục "Chi tiết" (đóng sẵn).

---

## 1. Kết quả kiểm tra (chạy thật, 2026-12-02)

| Lệnh | Kết quả |
|---|---|
| `npm run build` | **Pass.** Next.js 16.4.6 (Turbopack), TypeScript pass, 16 route. `/lop/[maLop]` và `/lop/[maLop]/diem-danh` là Partial Prerender, các route khác là Static |
| `npm test` (Vitest 5.1.2) | **Pass: 3 file, 55 test** |
| `npm run lint` (ESLint 9 + eslint-config-next 16) | **Pass, 0 lỗi, 0 cảnh báo.** Lần đầu báo 12 lỗi `react-hooks/refs` (đọc `pop.open` từ object chứa ref). Đã sửa bằng cách destructure kết quả `usePopover()` |
| `npx tsc --noEmit` | Pass |
| Kiểm tra trên trình duyệt thật (Chrome headless qua CDP, `next start`) | Đăng nhập ngày/đêm; công tắc đổi cảnh không cần reload; báo lỗi khi bỏ trống ô; "Điền tài khoản demo" rồi đăng nhập thì vào `/`; Dashboard có số liệu; trang "Sắp có"; Cài đặt; khôi phục file sai bị từ chối kèm thông báo; IndexedDB có 103 HS; Đăng xuất rồi mở `/` thì bị chuyển về `/login`. Ở 1280, 1024, 800 và 390px: **không có lỗi console**, không tràn ngang |

Ghi chú khi cài: `npm install` báo vài dòng "tarball … seems to be corrupted. Trying again" rồi tự tải lại thành công. `vitest@5` cần `@types/node` ≥ 22, nên đã nâng `@types/node` lên `^24` cho khớp Node 24.21 trên máy.

## 2. Cách chạy

```bash
npm install
npm run dev        # → http://localhost:3000 (tự chuyển tới /login)
npm run build && npm start
npm test           # chạy 1 lần;  npm run test:watch để theo dõi
npm run lint
```
Tài khoản demo là `demo@sprout.vn` / `sprout`. Thực ra nhập email hoặc mã GV (≥ 3 ký tự) và mật khẩu bất kỳ cũng vào được.
Lần đầu mở app sẽ tự nạp dữ liệu mẫu. Muốn làm lại từ đầu thì vào Cài đặt, chọn "Nạp lại dữ liệu mẫu", hoặc xoá site data của localhost.

## 3. Đã làm trong M1

1. **Scaffold**: dùng `create-next-app@latest` (TS, Tailwind v4, ESLint, App Router, `src/`, npm, `--disable-git`). Tạo vào thư mục tạm `sprout-tmp/` rồi chuyển lên gốc. Không đụng tới `documents/`, `design/`, `_workspace/`, `.claude/`, `CLAUDE.md`. Đã xoá thư mục tạm. `.gitignore` của scaffold đã có `node_modules`, `.next`, `.env*`. Scaffold bật sẵn `cacheComponents` + `partialPrefetching`; tôi giữ nguyên và đã đọc docs đi kèm (cacheComponents, fonts, vitest, preventing-flash-before-hydration, SPA).
2. **Design system**: `src/app/globals.css` chép token `@theme` ở mục 2.10 (đã reset màu mặc định của Tailwind), biến `--sp-*`, `--glass-*` ngày/đêm, `.sp-glass` kèm fallback `@supports`, `prefers-reduced-transparency`, `forced-colors`, `prefers-reduced-motion`. Font Nunito (tiêu đề) và Be Vietnam Pro (thân) nạp qua `next/font/google`, subset `vietnamese` + `latin`, tự host. Icon dùng `lucide-react`.
3. **Đăng nhập giả lập** (`/login`):
   - Thẻ liquid glass trên nền toàn màn hình, 2 lớp cảnh xếp chồng, mờ dần 1200ms. Nền ngày có bong bóng, nền đêm có 10 đốm đom đóm.
   - Công tắc Tự động/Ngày/Đêm (radiogroup, dùng được phím mũi tên), lưu ở `localStorage`.
   - Tự đổi cảnh theo giờ thật mà không reload: đồng hồ dùng chung tick đúng đầu phút, hẹn thêm đúng mốc 06:00/18:00, và đọc lại giờ khi `visibilitychange`/`focus`.
   - Inline script gắn `data-daypart` trước khi vẽ để không nháy ngày → đêm.
   - Có: Caps Lock, hiện/ẩn mật khẩu, "Ghi nhớ đăng nhập" (localStorage, nếu không tick thì sessionStorage), "Quên mật khẩu?" và "Tài khoản trường" gắn "Sắp có", dòng ghi chú "Bản demo, chưa có tài khoản thật", nút "Điền tài khoản demo".
   - Logo Sprout và slogan "Grow every lesson".
4. **Khung app** (`src/app/(app)/layout.tsx`, chạy hoàn toàn phía client):
   - Kiểm tra phiên: chưa đăng nhập thì chuyển về `/login`.
   - Sidebar 9 mục theo design: chỉ "Trang chủ" đã làm, các mục còn lại có chip "Sắp có" và mở trang "Sắp có" ghi milestone dự kiến.
   - Thẻ "Mẹo hôm nay". Thẻ GV có menu: Hồ sơ & cài đặt · Sao lưu ngay · Đăng xuất. Nút bánh răng mở `/cai-dat`.
   - Topbar:
     - Ô tìm kiếm chỉ có giao diện: phím tắt `/` hoặc Ctrl K; gõ từ 2 ký tự thì hiện "Tìm kiếm sẽ có ở bản sau (M2)".
     - Chọn học kỳ (lưu vào settings).
     - Chuông nhắc việc tạo trên máy: "Lớp 5A chưa điểm danh hôm nay", "Chưa sao lưu / Đã N ngày chưa sao lưu".
   - Băng tím "dữ liệu mẫu", tắt được trong phiên. Hộp lỗi khi không đọc được IndexedDB, có nút [Thử lại] [Khôi phục].
   - Link "Bỏ qua điều hướng".
   - Responsive:
     - ≥ 1280: sidebar 220px.
     - 768–1279: rail 72px, có nút `panel-left-open` mở sidebar đầy đủ dạng lớp phủ.
     - < 768: tab bar dưới (Trang chủ · Lớp học · nút tròn Điểm danh · Sổ điểm · Thêm). Mục "Thêm" mở bottom sheet chứa các mục còn lại, chọn học kỳ và Đăng xuất.
5. **Trang chủ**: số liệu tính bằng hàm thuần `buildDashboard(data, now)` trong `src/lib/dashboard.ts`.
   - **Banner chào**:
     - Lời chào đổi theo buổi: sáng / trưa / chiều / tối.
     - Nền ngày/đêm dùng chung logic với trang đăng nhập. Có tuỳ chọn "Luôn ban ngày" trong Cài đặt.
     - Nút theo ngữ cảnh: "Điểm danh lớp 5A →" khi chưa điểm danh, "Xem lịch dạy hôm nay →" khi đã điểm danh.
     - Linh vật để placeholder P3 (bản ngày và bản đêm).
   - **4 thẻ thống kê**:
     - Học sinh 5A: 35, dòng phụ "3 lớp · 103 HS".
     - Có mặt hôm nay: 33, "94% · 33/35".
     - Bài chờ chấm: 26, gắn chip **Mẫu**.
     - Cần quan tâm: 3, kèm tên các em.
   - **Lịch dạy hôm nay**:
     - Lấy từ thời khoá biểu mẫu theo thứ trong tuần, màu theo môn.
     - Tiết đang dạy có viền trái và chip "Đang dạy". Tiết đã qua mờ đi.
     - Có vạch "Buổi chiều".
     - **Tên bài gợi ý lấy từ dữ liệu SGK lớp 5 theo tuần ước lượng** (Toán, Tiếng Việt, Mĩ thuật), có ghi chú "ước lượng".
   - **Danh sách Cần quan tâm**: em được GV gắn cờ, hoặc vắng ≥ ngưỡng trong tháng.
   - **Thẻ Điểm danh**: vòng 33/35, Có phép 1, Không phép 1, "Đã lưu lúc 07:32", nút "Điểm danh nhanh".
   - **Thẻ mẫu** (gắn chip "Mẫu"): Bài tập cần chấm, Phụ huynh, Trò chơi lớp học (placeholder P11).
   - Có skeleton khi đang tải và trạng thái rỗng (cuối tuần, chưa có lớp).
6. **Dữ liệu**:
   - **Dexie 4** (IndexedDB), DB tên `sprout`, schema v1 gồm 8 bảng: meta, teacher, settings, classes, students, attendance, schedule, comments.
   - **Tầng repository**: `SproutRepository` (interface) và `DexieRepository` (`src/lib/db/repository.ts`). Component chỉ gọi interface. M7 chỉ cần viết `ApiRepository` rồi thay trong `getRepository()`.
   - **Seed** chạy lần đầu, bằng hàm thuần `buildSampleData(now)` dùng PRNG cố định (cùng thời điểm thì ra cùng dữ liệu):
     - Các lớp: 5A (chủ nhiệm, **35 HS hư cấu** đặt tay), 5B (35 HS) và 5C (33 HS) sinh từ bộ tên. GV dạy Khoa học ở 5B, 5C.
     - Thời khoá biểu GV, nhận xét mẫu.
     - Điểm danh 5A mọi ngày học từ 07/09/2026 tới hôm nay. Hôm nay chỉ có bản ghi nếu đã qua 07:32 của một ngày thường.
     - SĐT phụ huynh dùng đầu số **0123** (đã ngừng dùng từ 2018) để không trùng số thật.
7. **Cấu hình đánh giá tập trung**: `src/config/assessment/tt27-tt89-lop5.json` (nội dung đúng mục 4.2 của design) và `src/config/assessment/index.ts` (kiểu TS, `TONE_CLASSES`, `subjectHasTest`, `validateScore`). Cài đặt > Đánh giá đọc file này để hiện nhãn "bản tạm" và bảng môn × kỳ có KTĐK. Chưa có màn Sổ (M3).
8. **Cài đặt** (`/cai-dat`):
   - **Dữ liệu**:
     - Sao lưu: tải `sprout-saoluu-YYYY-MM-DD.json` và ghi lại `lastBackupAt`.
     - Khôi phục: modal 640, chọn file hoặc kéo thả. File được kiểm tra định dạng, sau đó hiện bản xem trước "Sao lưu ngày … · N lớp · N HS · N bản điểm danh · N nhận xét", kèm cảnh báo ghi đè và nút "Sao lưu dữ liệu hiện tại trước", rồi mới có [Huỷ] [Khôi phục]. File sai thì báo "File này không phải file sao lưu của Sprout, hoặc đã bị hỏng." và cho chọn file khác. File từ phiên bản mới hơn được báo riêng.
     - Xoá dữ liệu mẫu: phải tick xác nhận. Hồ sơ GV và cài đặt được giữ lại.
     - Nạp lại dữ liệu mẫu: có hộp xác nhận.
     - Hiện dung lượng đang dùng.
   - **Hồ sơ GV**: sửa được Cô/Thầy, tên gọi, lớp chủ nhiệm.
   - **Năm học**: chỉ xem. Riêng **sĩ số tối đa thì sửa được**.
   - **Đánh giá**: hiện thông tin từ file cấu hình.
   - **Giao diện**: chọn banner Theo giờ / Luôn ban ngày, và giao diện trang đăng nhập Tự động / Ngày / Đêm.
   - **Giới thiệu**: quyền riêng tư, giấy phép, Đăng xuất.
9. **Test** (`src/**/*.test.ts`):
   - `daypart.test.ts`:
     - Biên **05:59 → đêm, 06:00 → ngày, 17:59 → ngày, 18:00 → đêm** (cả 05:59:59 và 17:59:59).
     - Chế độ Tự động/Ngày/Đêm, lời chào theo buổi, mốc chuyển kế tiếp (kể cả sang năm mới).
   - `db/backup.test.ts` (fake-indexeddb):
     - Sao lưu → đổi dữ liệu → khôi phục thì **dữ liệu giống hệt**.
     - Khôi phục sang DB trống (máy mới) cũng giống hệt.
     - Tóm tắt xem trước đúng. Tên file đúng.
     - **File sai bị từ chối**: không phải JSON, JSON của app khác/`[]`/`null`, phiên bản mới hơn, thiếu mảng, HS thiếu họ tên, HS thuộc lớp không tồn tại, mã điểm danh lạ, trùng mã HS.
     - Khi file bị từ chối thì dữ liệu trên máy giữ nguyên.
   - `dashboard.test.ts`:
     - Seed: 35 HS, không trùng mã, chạy lại ra cùng dữ liệu.
     - Điểm danh 33/35. Nhắc việc. Cần quan tâm (cờ và ngưỡng vắng trong tháng).
     - Lịch theo tiết và trạng thái đang dạy. Tên bài theo tuần. Cuối tuần. Dữ liệu rỗng.
     - Tuần học. Kiểm tra form đăng nhập.
     - Cấu hình đánh giá (môn có KTĐK, điểm nguyên 0–10).
     - Sĩ số tối đa. Mẹo không thúc ép nhận xét.

## 4. Cấu trúc thư mục chính

```
src/
  app/
    layout.tsx              font, metadata, ToastProvider
    globals.css             token Tailwind v4 + kính + cảnh ngày/đêm
    icon.svg                favicon TẠM (mầm cây vẽ tay)
    login/page.tsx          → components/login/login-screen.tsx
    (app)/layout.tsx        → components/shell/app-shell.tsx (kiểm tra phiên + nạp dữ liệu)
    (app)/page.tsx          Trang chủ → components/dashboard/dashboard.tsx
    (app)/cai-dat/          Cài đặt → components/settings/*
    (app)/lop, lop/[maLop], lop/[maLop]/diem-danh, giao-an, so-diem, hoc-lieu, lich-day, bai-tap, phu-huynh, bao-cao
                            trang "Sắp có" (components/coming-soon.tsx)
  components/ui/            primitives (Button, Chip, Card, Avatar, ProgressBar, AttendanceRing, SproutLogo/Mark), modal, toast, placeholder
  components/shell/         sidebar (+ rail/drawer), topbar, mobile-tabbar, app-shell
  config/
    assessment/             cấu hình đánh giá TT27/TT89 (JSON + kiểu)
    school-rules.ts         quy định Điều lệ trường: sĩ số tối đa, không xếp hạng
    nav.ts                  9 mục điều hướng + trạng thái ready/milestone
    placeholders.ts         danh sách P1…P13 (đổi ready=true khi có ảnh thật)
  data/
    curriculum/*.json       copy từ _workspace/02-data (Toán 75, TV 66, MT 32 bài)
    sample/                 HS 5A hư cấu, nội dung thẻ mẫu tĩnh, mẹo
  lib/
    daypart.ts, date.ts, dashboard.ts, curriculum.ts, subjects.ts   logic thuần (có test)
    db/                     types, dexie-db, repository, seed, backup
    client/                 clock (useNow/useDaypart), session, prefs, storage-store, data-context, use-popover, backup-actions
public/brand/sprout-logo.png · public/tam/*-TAM.jpg (ảnh nền tạm) · public/placeholders/ (trống, chờ ảnh)
vitest.config.mts
```

## 5. Thư viện thêm và lý do

| Thư viện | Loại | Lý do |
|---|---|---|
| `dexie` ^4.4.7 | runtime | Spec gợi ý dùng Dexie. Chọn Dexie thay `idb` vì có khai báo schema/chỉ mục và nâng cấp phiên bản (`version().stores().upgrade()`), transaction nhiều bảng gọn (cần cho khôi phục "thay toàn bộ" an toàn), `bulkPut`. Kiểu TS tốt (`EntityTable`). Giấy phép Apache-2.0 |
| `lucide-react` ^1.86 | runtime | Bộ icon do design chọn (ISC) |
| `vitest` ^5.1.2 | dev | Test logic, theo docs Next.js |
| `fake-indexeddb` ^6.2.8 | dev | Chạy Dexie trong Node để test sao lưu/khôi phục thật qua IndexedDB |
| `@types/node` ^20 → ^24 | dev | vitest 5 yêu cầu ≥ 22. Máy chạy Node 24 |

Không thêm thư viện kiểm tra schema (zod…): validator file sao lưu viết tay trong `backup.ts`.

## 6. Điểm lệch so với spec/design và lý do

| # | Lệch | Lý do |
|---|---|---|
| D1 | Sidebar dùng slogan **"Grow every lesson"** thay cho "Dạy · Kết nối · Theo dõi" trong 03-design | Theo quyết định 12 trong spec (slogan đã chốt) |
| D2 | Trang đăng nhập dùng **ảnh nền tạm `morning.jpg`/`afternoon.jpg` lật ngang**, blur 7px, phủ màu 40–45% và gradient trái, có dòng chú thích "Ảnh nền TẠM … không dùng cho bản công khai" | Ảnh có chữ thương hiệu khác ở nửa trái. Lật ngang để linh vật nằm bên trái đúng bố cục design (minh hoạ trái, thẻ phải), còn vùng chữ chuyển sang phải nằm dưới thẻ kính. Khi có P4a/P4b thật thì bỏ lật |
| D3 | Ô placeholder P4a/P4b chỉ hiện ở màn < 1024 (120px, trên thẻ). Ở ≥ 1024 không có khung P4, vì ảnh nền tạm đã có linh vật | Tránh đặt khung nét đứt đè lên linh vật trong ảnh nền |
| D4 | **Logo trên thẻ kính ban ngày cũng đặt trong "viên" trắng** (design chỉ nói viên trắng cho ban đêm) | PNG gốc có nền trắng đặc, không trong suốt. `mix-blend-multiply` không xoá được nền trên kính (để lại ô trắng lệch tông). Hết lệch khi có logo SVG (P5a) |
| D5 | Rail 72px và favicon dùng **mầm cắt từ PNG** (biểu tượng P5c tạm), favicon là SVG mầm vẽ tay | Design cho phép tạm dùng chữ "S". Phần mầm cắt từ PNG chỉ thu nhỏ, không bị mờ, nên nhận diện thương hiệu tốt hơn |
| D6 | Thẻ thống kê "Học sinh" hiện **sĩ số lớp chủ nhiệm (35)**, dòng phụ "3 lớp · 103 HS" | Khớp wireframe (36 → 35 sau cập nhật sĩ số) |
| D7 | Thêm thẻ **"Cần quan tâm · Needs attention"** (danh sách tên + lý do) ở cột chính, dưới "Bài tập cần chấm". Wireframe chỉ có thẻ thống kê | Brief M1 yêu cầu khối "cần quan tâm". Danh sách lấy từ dữ liệu thật, không xếp hạng |
| D8 | Dòng lịch có thêm **tên bài gợi ý từ SGK theo tuần ước lượng** | Dùng dữ liệu chương trình đã có. Có ghi rõ "ước lượng, chưa phải giáo án" |
| D9 | **Tuần học tính từ 07/09/2026** (Cài đặt mặc định theo design 7.6), nên ngày 02/12/2026 là **Tuần 13**. Spec 9.1 lại giả định "Tuần 12 = 30/11–04/12" | Hai tài liệu mâu thuẫn. Chọn giá trị trong Cài đặt của design vì đó là tham số chỉnh được. **Cần product-planner hoặc người dùng chốt** ngày bắt đầu tuần 1 |
| D10 | **Dữ liệu mẫu có sẵn bản điểm danh hôm nay** (33/35, lưu 07:32) nếu đang là ngày thường sau 07:32 | M1 chưa có màn điểm danh. Seed sẵn để Dashboard có số liệu để demo. Trước 07:32 hoặc ngày hôm sau thì hiện trạng thái "Chưa điểm danh" đúng như design |
| D11 | Ở 768–1279, chip học kỳ vẫn ghi đủ "Học kỳ 1 · 2026–2027", chưa rút gọn thành "HK1 ▾" | Dùng `<select>` gốc để dễ truy cập. Ô vẫn vừa ở 1024 |
| D12 | Bố cục Trang chủ ở 768–1023: cột chính xếp trước, cột phải (Điểm danh, Phụ huynh, Trò chơi) xếp sau dạng lưới 2 cột | Gần với design (1 cột) nhưng thứ tự khác chút: thẻ Điểm danh nằm dưới Lịch thay vì cạnh Lịch. Sửa ở M2 nếu cần |
| D13 | "Bắt đầu lớp thật" ở băng dữ liệu mẫu dẫn tới Cài đặt > Dữ liệu. Sau khi xoá dữ liệu mẫu thì về Trang chủ (trạng thái rỗng), không về `/lop` | `/lop` là "Sắp có" ở M1 |
| D14 | Nút "Điểm danh lớp 5A →", "Điểm danh nhanh", thẻ "Cần quan tâm" và tab Điểm danh trên điện thoại dẫn tới trang "Sắp có" (`/lop/5a/diem-danh`, `/lop/5a`) | Màn điểm danh và danh sách HS thuộc M2 |
| D15 | Đăng nhập "nhập gì hợp lệ cũng vào": email đúng dạng, hoặc mã GV ≥ 3 ký tự không có dấu cách, và mật khẩu không trống | Brief M1. Lỗi dùng hộp danger-50 như design |

### Cập nhật theo quy định mới (Điều lệ trường 2026, TT15/2026; coordinator chuyển, 2026-12-02)

Nguồn: `documents/Điều lệ trường tiểu học 2026 - dành cho giáo viên lớp 5.md`. Chính file này ghi chú cần đối chiếu với văn bản gốc.

| # | Thay đổi | Chi tiết |
|---|---|---|
| R1 | **Sĩ số tối đa 35 HS/lớp** (khoản 3 Điều 16) | Dữ liệu mẫu 5A giảm từ **36 xuống 35 HS** (bỏ em cuối danh sách). Các số liệu đổi theo: điểm danh 33/35 (1 P, 1 K), 94%, tổng 103 HS. Thẻ bài tập mẫu đổi mẫu số thành /35. Các chữ "36 học sinh" trên UI đã đổi hết. Test đã cập nhật |
| R2 | **"Sĩ số tối đa" vào cấu hình tập trung** | `src/config/school-rules.ts` có `SCHOOL_RULES.maxClassSize = 35`, giới hạn 10–35, kèm ghi chú nguồn. `SettingsRecord.maxClassSize` không bắt buộc, nên file sao lưu cũ không có trường này thì dùng 35. **Sửa được ở Cài đặt > Năm học** (số nguyên 10–35, cho tỉnh quy định thấp hơn) |
| R3 | **Cảnh báo nhẹ khi lớp vượt mức** | `oversizedClasses()` trong `dashboard.ts`. Trang chủ hiện băng cam (`role="status"`): "Lớp … có N học sinh, vượt sĩ số tối đa 35…", kèm link Cài đặt. Thẻ "Học sinh" có chip "Vượt 35". Không chặn thao tác. Màn thẻ lớp (`/lop`) sẽ dùng cùng hàm ở M2 |
| R4 | **Không so sánh, không xếp hạng HS** (khoản 2 Điều 22) | Ghi thành nguyên tắc `SCHOOL_RULES.noStudentRanking`. M1 không có bảng xếp hạng hay "top học sinh". Danh sách "Cần quan tâm" là danh sách hỗ trợ, xếp theo STT, không xếp theo thành tích. **M3 (Sổ theo dõi) chỉ được thống kê dạng tổng hợp theo mức** |
| R5 | **Nhận xét không bắt buộc định kỳ** | Đã bỏ mẹo "Nhận xét ngắn mỗi tuần…" và nút "Viết nhận xét" ở thẻ Mẹo (design 3.1 có nút này). Thay bằng 4 mẹo về sao lưu, che thông tin khi chiếu màn hình, liên hệ riêng phụ huynh khi cần, đăng xuất ở máy chung. Nút trong thẻ Mẹo đổi thành "Mở phần Dữ liệu". Có test bảo đảm mẹo không chứa "mỗi tuần / nhận xét ngắn / xếp hạng / top" |
| R6 | **Việc cần designer/planner sửa ở tài liệu** | 03-design.md còn microcopy "Một câu ngắn mỗi tuần là đủ" (rỗng nhận xét, mục 7.4/9) và mục "Mẹo hôm nay" có nút "Viết nhận xét" (3.1). Hai chỗ này mâu thuẫn với R5, cần ui-ux-designer sửa trước M2. Wireframe dashboard ghi "34/36" và "36 ô" cũng cần đổi theo R1 |

## 7. Giới hạn đã biết

- **Khung app render hoàn toàn ở client** (phiên nằm trong localStorage, dữ liệu trong IndexedDB). HTML tĩnh của các trang trong `(app)` chỉ có dòng "Đang mở Sprout…". Đây là chủ ý cho MVP không có server.
- **Đăng nhập là giả lập**, không có bảo mật thật. Ai mở trình duyệt cũng xem được dữ liệu. Phải chờ M7.
- Ở trang đăng nhập, nếu trình duyệt tắt JavaScript thì vẫn có cảnh đúng ngày/đêm (nhờ inline script), nhưng lời chào chỉ là "Xin chào!" cho tới khi hydrate.
- Link `/cai-dat#du-lieu` không phải lúc nào cũng tự cuộn tới mục, vì nội dung render sau khi tải dữ liệu. Mục Dữ liệu nằm đầu trang nên ít ảnh hưởng.
- **Tìm kiếm, học kỳ**: tìm kiếm chỉ có giao diện (M2). Đổi học kỳ có lưu lại nhưng chưa có màn nào dùng (M3).
- Màn Năm học trong Cài đặt chỉ xem (trừ sĩ số tối đa). Giờ tiết, ngày bắt đầu tuần 1, ngưỡng vắng sẽ sửa được ở M4.
- Lịch dạy là dữ liệu mẫu cố định trong seed, chưa sửa được (M4). Tên bài là gợi ý theo tuần **ước lượng** của curriculum-analyst.
- Nhắc sao lưu chỉ hiện ở chuông. Chưa có nhắc theo lịch.
- `navigator.storage.estimate()` tính dung lượng của cả origin (gồm cache), nên chỉ là số ước lượng.
- Chưa test tự động cho component UI (mới có test logic). Đã kiểm tra tay bằng Chrome headless như mục 1. Chưa thử Safari/Firefox, máy thật iPad, phóng to 200% hay trình đọc màn hình.
- Nội dung chương trình: **không sửa gì** trong `02-data`. Chưa thấy lỗi dữ liệu cần báo curriculum-analyst.

## 8. Placeholder còn lại (thay ảnh: chép vào `public/placeholders/` rồi đổi `ready: true` trong `src/config/placeholders.ts`)

| Mã | File chờ | Đang hiển thị |
|---|---|---|
| P1 / P2 | `p01-banner-ngay.png`, `p02-banner-dem.png` | Gradient `--sp-banner-day/night` (theo design, chưa cần kính) |
| P3 | `p03-linh-vat-ngay.png`, `p03-linh-vat-dem.png` | Khung nhãn "P3 · Linh vật · Rùa biển / Đom đóm" trong banner |
| P4a / P4b | `p04a-dang-nhap-ngay.png`, `p04b-dang-nhap-dem.png` | Ảnh nền TẠM `public/tam/nen-dang-nhap-{ngay,dem}-TAM.jpg` (lấy từ `design/landing-page/`, **chưa rõ giấy phép, không deploy công khai**) và khung nhãn 120px ở màn < 1024 |
| P5a/b/c/d | `sprout-logo.svg`, `sprout-logo-dao-mau.svg`, `sprout-mam.svg`, favicon/icon PWA | PNG 232×123 cắt bằng CSS (`SproutLogo`, `SproutMark`), đặt trên viên trắng ở thẻ kính. Favicon `src/app/icon.svg` vẽ tạm |
| P7 | `p07-giao-vien.png` | Avatar chữ cái "LA" |
| P11 | `p11-tro-choi-lop.png` | Khung nhãn trong thẻ Trò chơi (Mẫu) |
| P13 | `p13-trong.png` | Khung nhãn ở trang "Sắp có" |
| P12, P8–P10, P14 | | Chưa dùng ở M1 |

## 9. Gợi ý cho M2

- Thêm phương thức vào `SproutRepository`: thêm/sửa/xoá HS, lưu điểm danh theo `(classId, date)`, nhận xét. Hàm `attendanceFor`, `monthlyAbsences`, `concernStudents`, `oversizedClasses` trong `dashboard.ts` dùng lại được.
- Khi có màn thật thì đổi `ready: true` trong `src/config/nav.ts`.
- Thêm/sửa HS phải nhắc khi lớp sắp vượt `maxClassSize` (R3).
- Không làm tính năng xếp hạng HS (R4).

---

## 10. Milestone M2 (2026-12-23): Lớp học, Danh sách học sinh, Hồ sơ, Điểm danh

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **Pass: 6 file, 108 test** (thêm `classroom.test.ts`, `db/classroom-repo.test.ts`; sửa số liệu ở `dashboard.test.ts`, `backup.test.ts`) |
| `npm run lint` | 0 lỗi; 2 cảnh báo cũ ở `_workspace/03-mockups/mock.js` (file mockup, không thuộc app) |
| `npm run build` | **Pass.** 3 route động mới là Partial Prerender (`/lop/[maLop]`, `/diem-danh`, `/hoc-sinh/[maHs]`), bọc `<Suspense>` vì `useParams` theo Cache Components |
| Chạy thử trình duyệt (Chrome headless qua CDP, `next start -p 3301`, đã tắt) | Không lỗi console; ảnh ở `_workspace/06-screens/m2/` (1280 và 500px) |

### Đã làm
- `/lop` (thẻ lớp, 2 con số lớn, tiến độ ước tính, cảnh báo 36/35, Thêm lớp + hộp thoại, tải/rỗng/lỗi), `/lop/[maLop]` (bảng 4 cột, lọc Tất cả/Cần quan tâm/Tổ/Đã chuyển đi, tìm không dấu, menu "…", Thêm/Sửa/Chuyển đi/Xoá, hoàn tác), `/lop/[maLop]/hoc-sinh/[maHs]` (5 thẻ, thêm nhận xét, thẻ ghi nhận, SĐT che 3 số giữa + hiện 30 giây, Gọi/Zalo), `/lop/[maLop]/diem-danh` (Cả lớp có mặt + Hoàn tác, Có mặt/Vắng/Muộn, Có phép/Không phép + lý do, thanh Lưu, chặn ngày tương lai, đổi ngày).
- Dữ liệu: thêm `AttendanceMark "M"` (muộn = có mặt), trường chuyển đến/chuyển đi trên `StudentRecord` (`joinedAt`, `transferredIn`, `fromSchool`, `leftAt`, `toSchool`, `leaveNote`); validator sao lưu chấp nhận các trường này. Repository thêm `addClass/addStudent/updateStudent/transferOutStudent/undoTransferOut/deleteStudent/restoreStudent/saveAttendance/addComment`. Logic thuần ở `src/lib/classroom.ts`.
- Seed: 5A 35 đang học + Phùng Gia Khang đã chuyển đi 02/10; Đặng Phương Nhi chuyển đến 05/10; 5B 36 (minh hoạ vượt sĩ số); 5C 33; hôm nay Lâm Tuấn Kiệt muộn; Minh Khang vắng có phép 15/10 và muộn 19/11. Các số dashboard chỉ tính em đang học.
- "Che kết quả": công tắc ở topbar (mọi trang) + băng nhắc; lưu `localStorage` (`sprout.maskResults`). Che: SĐT, nhận xét, thẻ, cờ, lý do vắng.
- Toast có nút hành động (Hoàn tác). Modal có `data-autofocus`, `role="alertdialog"`.
- Sửa kèm: dòng EN ở sidebar dùng `text-ink-500` (không còn opacity .7); cỡ chữ nút và nội dung hộp thoại 15px (token `text-content`, mockup E17); mục "Lớp học" bỏ nhãn "Sắp có".

### Điểm lệch so với mockup
1. Tiến độ chương trình là **ước tính theo tuần** (bài có tuần ước lượng trước tuần hiện tại), ghi rõ trên thẻ; hôm nay (tuần 16) là 73/173 = 42%, không phải 59/173 của mockup (tuần 13). Chưa có "bài đã dạy" thật (giáo án M3).
2. Ô ngày điểm danh dùng `<input type="date">` gốc thay cho nút mở lịch; định dạng hiển thị theo ngôn ngữ trình duyệt (headless Chrome hiện mm/dd/yyyy). Ngày dài tiếng Việt in ngay bên dưới.
3. Thẻ lớp không có menu "…" (Sổ chủ nhiệm, Bàn giao, Sửa lớp thuộc M4/M8, chưa làm). Menu "Thêm" ở danh sách và "Xuất PDF" ở hồ sơ là mục tắt ghi "sắp có".
4. Thẻ "Kết quả" trong hồ sơ là trạng thái "Sắp có · M5" (chưa có dữ liệu kết quả).
5. Trang hồ sơ không có thanh in riêng; nút "In" dùng `window.print()`, chưa có CSS in A4 riêng cho hồ sơ.

### Giới hạn / việc cho người khác
- Máy đã có dữ liệu mẫu cũ trong IndexedDB sẽ không tự có 5B=36, Khang đã chuyển đi, Muộn… Cần Cài đặt > "Nạp lại dữ liệu mẫu" (hoặc xoá dữ liệu site).
- Chưa có xoá/sửa nhận xét, chưa sửa STT, chưa sửa/xoá lớp, chưa đổi lớp cho học sinh.
- Tương phản: dùng đúng cặp màu đã đo trong mockup README mục 4 (không đo lại tự động bằng công cụ); chưa chạy axe. Chưa kiểm tra thật ở 390px (headless Chrome ép ~500px, đã chụp 500px; CSS 390 theo cùng breakpoint < 768).
- Spec cần bổ sung (product-planner): "Muộn" (E1), 4 cột bảng (E6/E29), điểm danh theo hàng (E31). Trang Cài đặt anchor `#nam-hoc` dùng cho liên kết sĩ số.

---

## 11. Milestone M3 (2026-12-23): Giáo án

### Kết quả kiểm tra (chạy thật)
| Lệnh | Kết quả |
|---|---|
| `npx tsc --noEmit` | Pass |
| `npm test` | **Pass: 8 file, 149 test** (mới: `lesson-plans.test.ts` 35 test, `db/lesson-plans-repo.test.ts` 2 test gồm nâng cấp DB v1 lên v2, 4 test sao lưu giáo án trong `backup.test.ts`) |
| `npm run lint` | 0 lỗi/0 cảnh báo ở `src` |
| `npm run build` | **Pass**; thêm route động `/giao-an/[id]` và `/giao-an/[id]/in` (Partial Prerender, bọc Suspense) |
| Chạy thử Chrome headless (CDP, `next start -p 3302`, đã tắt) | Không lỗi console. Ảnh ở `_workspace/06-screens/m3/` (1280 và 500) |

### Đã làm
- `/giao-an`: gợi ý soạn trước tuần kế tiếp (từ SGK), danh sách nhóm theo tuần (cửa sổ 2 tuần, nút tuần trước/sau), lọc môn + trạng thái, bảng (≥768) thành thẻ (<768), menu "…" (mở, in, đánh dấu đã dạy/bỏ, gắn tiết, nhân bản cho lớp khác, xoá có hoàn tác), tiến độ theo bài "Đã dạy", hộp thoại Môn → Tuần → Bài (kể cả "Môn khác" nhập tay), trạng thái tải/rỗng/lỗi.
- `/giao-an/[id]`: bài SGK (tuần, bài, tiết của bài, thêm/xoá tiết), I Yêu cầu cần đạt (Toán/Tiếng Việt để trống; Mĩ thuật điền sẵn, có nút "Chèn gợi ý còn thiếu" không ghi đè), II Đồ dùng, III Hoạt động (phút, tên, mô tả, lên/xuống/nhân bản/xoá), thanh tổng phút bám đầu (cam khi vượt, không chặn lưu), IV Điều chỉnh, tự lưu nháp sau 2 giây ngừng gõ + lưu khi rời trang, Lưu nháp, Đánh dấu đã dạy (hoàn tác), nhắc nhẹ khi tiết đã qua, gắn từng tiết vào thời khoá biểu có sẵn.
- `/giao-an/[id]/in`: tờ A4 xem trước, phạm vi (tiết / cả bài / cả tuần của lớp), bật/tắt dòng kẻ và chỗ ký, in bằng hộp in trình duyệt (CSS `@media print` + `print:hidden` ở khung app).
- Dữ liệu: bảng `lessonPlans` (Dexie version 2), `SCHEMA_VERSION` = 2, repository `saveLessonPlan/deleteLessonPlan`, validator sao lưu kiểm tra giáo án (file cũ không có giáo án vẫn khôi phục được), khôi phục đối chiếu số giáo án, "Xoá dữ liệu mẫu" xoá cả giáo án mẫu. Logic thuần: `src/lib/lesson-plans.ts`. Dữ liệu SGK dùng bản đã có ở `src/data/curriculum/`, mở rộng `src/lib/curriculum.ts` (trang, yêu cầu cần đạt, tên bài).
- Seed: giáo án mẫu tuần này (nháp), tuần trước và cũ hơn (đã dạy) cho 5A, 1 bài Khoa học nhập tay cho 5B; tiến độ giáo án khớp số ước tính ở thẻ lớp.
- Nav: bỏ nhãn "Sắp có" của Giáo án. Banner "Che kết quả" ở /giao-an nói rõ trang không có dữ liệu cá nhân nên không che gì.

### Điểm lệch so với mockup
1. Chưa có kéo-thả đổi thứ tự hoạt động; dùng menu "Lên trên/Xuống dưới" (bàn phím dùng được).
2. Tự lưu sau 2 giây ngừng gõ (mockup ghi 10 giây) để giảm nguy cơ mất chữ.
3. Cột "Cấu trúc bài" chỉ hiện từ 1536px (sidebar 220px làm 1280 không đủ chỗ); dưới đó là 2 cột, dưới 1024 là 1 cột.
4. Dưới 1536px cột Môn gộp vào ô tên bài và cột Cập nhật gộp vào ô trạng thái để bảng không tràn.
5. "Học liệu gợi ý", "Gắn học liệu", "Giao bài tập từ giáo án", "Xuất Word": chưa có dữ liệu/chức năng (Thư viện, Bài tập M7), hiện thẻ ghi "Sắp có" thay vì học liệu bịa.
6. Mẫu sample Toán bài 26 có 5 tiết (theo thời khoá biểu mẫu), mockup ghi 4.
7. Đầu tờ in để "[Tên phòng]/[Tên trường]" vì Cài đặt chưa có ô nhập.

### Giới hạn / việc cho người khác
- "Gắn vào lịch dạy": mỗi tiết của bài lưu `slot {thứ, tiết}`, chọn từ thời khoá biểu trong dữ liệu (`schedule`). Lịch dạy (M6) chưa có nên chưa hiển thị ngược lại trên lịch; `Mở Lịch dạy` dẫn tới trang "Sắp có".
- Thẻ lớp và Trang chủ vẫn hiện tiến độ ƯỚC TÍNH theo tuần, chưa chuyển sang số bài "Đã dạy" thật (chỉ trang Giáo án dùng số thật). Cần quyết định khi làm M6.
- Máy đã có dữ liệu mẫu cũ sẽ không có giáo án mẫu cho tới khi "Nạp lại dữ liệu mẫu"; vẫn soạn mới bình thường.
- Chưa có tìm kiếm giáo án trong ô tìm kiếm, chưa mẫu giáo án riêng của trường (hỏi người dùng ở README mockup mục 191).
- Số tiết của bài do GV đặt (SGK chưa có số tiết). Không phát hiện đáp án/nội dung SGK sai.
- Chưa chạy axe; tương phản dùng đúng cặp màu của design system. Ảnh 500px do headless ép; CDP chỉ chụp bản tĩnh, chưa thử in thật ra máy in.
