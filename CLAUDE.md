# Web - Primary School

Web app **quản lý lớp cho giáo viên tiểu học** (tên app: **"Sprout"**, logo `design/brand/sprout-logo.png`; wireframe gốc đặt tên tạm "Lớp Vui"; lớp 5), dùng SGK trong `documents/` làm dữ liệu chương trình cho giáo án / tiến độ.
Trạng thái: xem `_workspace/00-status.md` (do project-manager cập nhật).

## Cấu trúc thư mục
- `documents/` — SGK lớp 5 (PDF): Toán 5 tập 1–2, Tiếng Việt 5 tập 1–2, Mĩ thuật 5. Nguồn tham khảo, không sửa.
- `design/` — tài nguyên thiết kế do người dùng cung cấp (logo, ảnh mẫu, màu). ui-ux-designer ưu tiên dùng.
- `_workspace/` — sản phẩm trung gian giữa các agent (spec, curriculum map, design, dev log, QA report).
- `.claude/agents/` — 6 agent: project-manager (quản lý, điều phối) + 5 agent thực thi: product-planner, curriculum-analyst, ui-ux-designer, web-developer, qa-reviewer.
- `.claude/skills/build-school-web/` — orchestrator điều phối các agent.

## Cách dùng
Gọi `/build-school-web` (hoặc nói "bắt đầu xây web app") để chạy pipeline: kế hoạch → nội dung + thiết kế (song song) → lập trình → kiểm thử, theo từng milestone.

## Quy ước
- Ngôn ngữ giao diện và tài liệu: tiếng Việt.
- Nội dung bài học bám chương trình SGK nhưng tự soạn lời văn/câu hỏi, không chép nguyên văn.
- Đáp án sai được xem là lỗi nghiêm trọng.

**Lịch sử thay đổi:**
| Ngày | Nội dung thay đổi | Đối tượng | Lý do |
|------|-------------------|-----------|-------|
| 2026-12-02 | Tạo harness ban đầu: 5 agent + orchestrator | .claude/agents/*, skills/build-school-web | Người dùng yêu cầu dựng đội agent trước khi làm web app |
| 2026-12-02 | Đổi phạm vi: từ app học tập cho học sinh sang app quản lý lớp cho giáo viên ("Lớp Vui") | CLAUDE.md (mô tả), _workspace/01-spec.md | Người dùng (giáo viên tiểu học) yêu cầu app quản lý lớp, dựa trên wireframe trong `design/` |
| 2026-12-02 | Đổi tên app thành "Sprout" + logo; màu thương hiệu xanh lá | CLAUDE.md, _workspace/01-spec.md | Người dùng cung cấp logo và tên chính thức |
| 2026-12-02 | Thêm agent project-manager (bảng trạng thái `00-status.md`, ghi nhận quyết định, kiểm tra nhất quán, kế hoạch giao việc); orchestrator gọi nó ở Bước 0, khi có quyết định giữa chừng và cuối milestone | agents/project-manager, skills/build-school-web, CLAUDE.md | Người dùng yêu cầu agent quản lý; lần chạy đầu có quyết định giữa chừng phải chuyển tay và tài liệu bị lệch (03-design ghi Toán "chưa đọc" dù 02-data đã có) |
| 2026-12-02 | Bỏ mô tả phạm vi ghi cứng ("app học tập cho học sinh") khỏi 5 agent; agent đọc bối cảnh từ spec "Quyết định đã chốt". ui-ux-designer có nhánh thiết kế cho giáo viên vs học sinh; qa-reviewer thêm kiểm tra quyền riêng tư dữ liệu HS, mất dữ liệu = Nghiêm trọng | agents/curriculum-analyst, ui-ux-designer, product-planner, qa-reviewer, web-developer (description) | Sau khi đổi phạm vi sang app quản lý lớp, orchestrator phải dặn bù trong từng lệnh giao việc → định nghĩa agent lỗi thời |
| 2026-12-02 | Quy trình đọc SGK scan: curriculum-analyst dừng sớm và xin danh sách trang; orchestrator xuất PNG bằng PyMuPDF vào `_workspace/02-pages/` | agents/curriculum-analyst, skills/build-school-web | Lần chạy đầu agent không đọc được PDF scan 19–30MB, mất một vòng thử |
| 2026-12-02 | Thêm Agent Monitor (Node, không thư viện): thẻ đội agent + trạng thái, tiến trình `_workspace`, dòng hoạt động từng agent, hiển thị 00-status.md, tự làm mới 3s | .claude/agent-monitor/ | Người dùng muốn có UI xem các agent làm việc |
| 2026-12-02 | Agent Monitor thành "Studio": phòng isometric vẽ bằng SVG, mỗi agent là một nhân vật ở chỗ làm riêng (nhún = đang làm, nghỉ = xong, ngủ = chưa có việc, bong bóng = việc hiện tại), thanh đội + panel chi tiết | .claude/agent-monitor/index.html | Người dùng muốn thấy hình các nhân vật làm việc (ảnh mẫu kiểu studio 3D) |
| 2026-12-02 | Gỡ bỏ Agent Monitor (xoá `.claude/agent-monitor/`) | .claude/agent-monitor/, CLAUDE.md | Người dùng không cần nữa |
