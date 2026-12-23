---
name: build-school-web
description: Điều phối đội agent xây dựng web app học tập tiểu học (lập kế hoạch → phân tích SGK → thiết kế → lập trình → kiểm thử). Dùng khi người dùng muốn bắt đầu làm web app, làm tiếp milestone, thêm tính năng, thêm môn/bài học, hoặc nói "xây web", "làm app học tập", "chạy đội agent", "làm milestone tiếp theo".
---

# Build School Web — Orchestrator

Điều phối 5 agent thực thi trong `.claude/agents/`, cùng **project-manager** theo dõi tiến độ, ghi nhận quyết định và kiểm tra nhất quán. Mọi sản phẩm trung gian nằm trong `_workspace/`.

| Phase | Agent | Đầu ra |
|-------|-------|--------|
| Xuyên suốt | project-manager | `_workspace/00-status.md` |
| 1. Kế hoạch | product-planner | `_workspace/01-spec.md` |
| 2. Nội dung | curriculum-analyst | `_workspace/02-curriculum-map.md`, dữ liệu JSON |
| 3. Thiết kế | ui-ux-designer | `_workspace/03-design.md` |
| 4. Lập trình | web-developer | mã nguồn, `_workspace/04-dev-log.md` |
| 5. Kiểm thử | qa-reviewer | `_workspace/05-qa-report.md` |

## Workflow

**Bước 0 — Xác định điểm bắt đầu.** Gọi **project-manager** để đọc `_workspace/`, cập nhật `_workspace/00-status.md` và đề xuất việc tiếp theo. Không làm lại phase đã có đầu ra, trừ khi người dùng yêu cầu thay đổi phạm vi.

**Quyết định mới giữa chừng.** Khi người dùng đưa quyết định/yêu cầu mới trong lúc agent khác đang chạy: giao project-manager ghi vào spec và liệt kê agent bị ảnh hưởng, rồi chuyển thông tin cho các agent đó. Lý do: lần chạy đầu cho thấy quyết định đến giữa chừng (logo, slogan, giao diện ngày/đêm) dễ thất lạc hoặc làm tài liệu lệch nhau.

**Phase 1 — Kế hoạch.** Gọi product-planner. Sau đó **dừng lại, trình bày tóm tắt spec và các "Câu hỏi còn mở" cho người dùng duyệt**. Lý do: mọi phase sau dựa trên spec; sai ở đây thì sai dây chuyền.

**Phase 2 + 3 — Chạy song song.** curriculum-analyst và ui-ux-designer chỉ phụ thuộc spec, không phụ thuộc nhau → gọi cả hai trong cùng một lượt. (ui-ux-designer cần biết dạng câu hỏi; nếu curriculum-map chưa có, dùng các dạng câu hỏi liệt kê trong spec.) Sau phase này, cho người dùng xem nhanh thiết kế trước khi code.

**Khi curriculum-analyst trả về danh sách trang cần xuất ảnh** (SGK là bản scan, file lớn — agent này không có Bash): xuất các trang đó ra PNG bằng PyMuPDF (đã có sẵn trên máy, `import fitz`) rồi giao lại cho chính agent đó, kèm đường dẫn ảnh:
```bash
python -I - <<'EOF'
import fitz, os
out = '_workspace/02-pages'; os.makedirs(out, exist_ok=True)
book, path, pages = 'toan5-t1', 'documents/05-sgk-toan-5-tap-mot.pdf', range(1, 9)  # trang PDF, đếm từ 1
d = fitz.open(path)
for p in pages:
    d[p-1].get_pixmap(dpi=90).save(f'{out}/{book}-p{p:03d}.png')
EOF
```
90 dpi đủ đọc mục lục; trang chữ nhỏ/hình chi tiết thì tăng lên 120–150. Lý do: lần chạy đầu, agent thử đọc cả file 19MB thất bại và mất một vòng; xin đúng trang cần thì nhanh và rẻ hơn.

**Phase 4 — Lập trình.** Gọi web-developer cho **một milestone** tại một thời điểm.

**Phase 5 — Kiểm thử và vòng sửa.** Gọi qa-reviewer. Nếu CHƯA ĐẠT: chuyển từng lỗi đến đúng agent chịu trách nhiệm ghi trong báo cáo, rồi kiểm thử lại. Tối đa 3 vòng; quá 3 vòng thì dừng và báo người dùng các lỗi còn lại.

**Kết thúc milestone.** Gọi project-manager kiểm tra nhất quán giữa các tài liệu và cập nhật `00-status.md`. Sau đó báo người dùng: đã làm gì, cách chạy thử, kết quả QA, milestone tiếp theo. Chờ người dùng xác nhận mới sang milestone kế.

## Quy tắc khi gọi agent
- Mỗi lần gọi, truyền rõ: milestone hiện tại, file đầu vào cần đọc, file đầu ra cần ghi.
- Agent mới khởi động không có ngữ cảnh hội thoại — mọi quyết định của người dùng phải nằm trong `_workspace/` (ghi vào spec mục "Quyết định đã chốt") để agent sau đọc được.
- Không commit/deploy nếu người dùng chưa yêu cầu.
- Với thay đổi nhỏ (sửa một lỗi, đổi màu), gọi thẳng agent liên quan, không chạy lại cả pipeline.
