# 02 – Bản đồ chương trình lớp 5 (dữ liệu cho Giáo án và Tiến độ chương trình, M5)

Ngày lập: 2026-12-02. Mục đích: cung cấp danh sách bài theo chủ đề/tuần để giáo viên chọn bài khi soạn giáo án (US-10) và tính **Tiến độ chương trình % = số bài đã dạy / tổng số bài**.

> Phạm vi: chỉ dữ liệu CHƯƠNG TRÌNH (tên bài, trang, tuần, yêu cầu cần đạt). Không soạn câu hỏi luyện tập.

## 0. Tình trạng tổng quát

| Môn | File dữ liệu | Chủ đề | Bài (lesson) | Nguồn đã đọc |
|---|---|---|---|---|
| Toán 5 | `_workspace/02-data/curriculum-toan-5.json` | 12 | 75 | Mục lục 2 tập (ảnh PNG trang PDF 5–6 tập một, 3–4 tập hai) |
| Tiếng Việt 5 | `_workspace/02-data/curriculum-tieng-viet-5.json` | 8 chủ điểm + 4 đợt ôn tập | 62 bài + 4 ôn tập = 66 | Mục lục 2 tập (trang PDF 5–7 tập một, 4–7 tập hai) |
| Mĩ thuật 5 | `_workspace/02-data/curriculum-mi-thuat-5.json` | 8 | 32 | Toàn bộ 66 trang |

Cả 3 môn là bộ **Kết nối tri thức với cuộc sống**, NXB Giáo dục Việt Nam, bản quyền 2024, tái bản lần thứ hai.

Mức độ đầy đủ:
- **Toán, Tiếng Việt**: tên chủ đề/bài và trang lấy đúng từ mục lục. `objectives` để `[]` vì chưa đọc thân bài. `periods` = `null` (mục lục không ghi số tiết).
- **Mĩ thuật**: có cả `objectives` (tự viết lại từ yêu cầu cần đạt in đầu mỗi chủ đề).

Ghi chú kỹ thuật: PDF là ảnh scan, không có lớp chữ. Toán và Tiếng Việt đọc qua ảnh PNG 90 dpi do orchestrator xuất ở `_workspace/02-pages/`. Ở cả 5 cuốn, **trang PDF = số trang in + 1**.

## 1. Bộ sách

| Cuốn | Bộ sách | Xác nhận bằng | Tác giả |
|---|---|---|---|
| Toán 5 tập một | KNTT | Trang tên sách (PDF tr. 2), trang bản quyền | Hà Huy Khoái (Tổng Chủ biên), Lê Anh Vinh (Chủ biên), Nguyễn Áng, Vũ Văn Dương, Nguyễn Minh Hải, Hoàng Quế Hường, Bùi Bá Mạnh |
| Toán 5 tập hai | KNTT | Logo trên trang mục lục; ISBN tập hai in ở trang bản quyền tập một | (chưa xem trang tên sách tập hai) |
| Tiếng Việt 5 tập một, tập hai | KNTT | Logo trên trang mục lục | (chưa xem trang tên sách) |
| Mĩ thuật 5 | KNTT | Bìa, trang tên sách, bìa sau | Đinh Gia Lê (Tổng Chủ biên), Trần Thị Biển, Đoàn Thị Mỹ Hương (đồng Chủ biên), Phạm Duy Anh, Trần Thị Thu Trang |

## 2. Số tiết theo năm (từ Chương trình GDPT 2018, KHÔNG lấy từ SGK)

| Môn | Tiết/tuần | Tiết/năm (35 tuần) |
|---|---|---|
| Toán | 5 | 175 |
| Tiếng Việt | 7 | 245 |
| Mĩ thuật | 1 | 35 |

Năm học: 35 tuần. HK1 = tuần 1–18, HK2 = tuần 19–35.

## 3. Toán 5 (lấy từ mục lục SGK)

Số bài đánh liên tục 1–75 qua hai tập. Học kì lấy theo tập sách (tập một kết thúc bằng chủ đề "Ôn tập học kì 1").

| CĐ | Tên chủ đề | Tập | Trang | Bài | Tuần (ước lượng) |
|---|---|---|---|---|---|
| 1 | Ôn tập và bổ sung | 1 | 6–31 | 1–9 | 1–4 |
| 2 | Số thập phân | 1 | 32–52 | 10–14 | 4–7 |
| 3 | Một số đơn vị đo diện tích | 1 | 53–64 | 15–18 | 7–8 |
| 4 | Các phép tính với số thập phân | 1 | 65–90 | 19–24 | 8–12 |
| 5 | Một số hình phẳng. Chu vi và diện tích | 1 | 91–119 | 25–29 | 12–15 |
| 6 | Ôn tập học kì 1 | 1 | 120–138 | 30–35 | 16–18 |
| 7 | Tỉ số và các bài toán liên quan | 2 | 4–29 | 36–44 | 19–22 |
| 8 | Thể tích. Đơn vị đo thể tích | 2 | 30–39 | 45–48 | 22–23 |
| 9 | Diện tích và thể tích của một số hình khối | 2 | 40–63 | 49–55 | 23–26 |
| 10 | Số đo thời gian, vận tốc. Các bài toán liên quan đến chuyển động đều | 2 | 64–86 | 56–62 | 26–29 |
| 11 | Một số yếu tố thống kê và xác suất | 2 | 87–102 | 63–67 | 29–31 |
| 12 | Ôn tập cuối năm | 2 | 103–134 | 68–75 | 31–35 |
| – | Một số thuật ngữ dùng trong sách | 1 / 2 | 139 / 135 | | |

Tên từng bài và trang bắt đầu: xem JSON (đúng nguyên văn mục lục).

**Lấy từ SGK:** tên chủ đề, tên bài, số bài, trang bắt đầu.
**Suy ra:** `pageEnd` = trang bắt đầu bài sau − 1 (bài cuối mỗi tập lấy đến trang trước phần thuật ngữ).
**Ước lượng:** `weekEstimate`. Cách tính: chia đều số trang nội dung cho số tuần (tập một tr. 6–138 → tuần 1–18; tập hai tr. 4–134 → tuần 19–35). Tuần ghi là tuần bắt đầu bài. Trung bình khoảng 2 bài/tuần. Số tiết từng bài chưa có (SGK KNTT chia "Tiết 1, Tiết 2…" trong thân bài, cần đọc từng bài).

## 4. Tiếng Việt 5 (lấy từ mục lục SGK)

Mục lục ghi rõ **Tuần – Bài – Nội dung – Trang**. Mỗi tuần 2 bài. Mỗi bài gồm:
- Bài lẻ: **Đọc**, **Luyện từ và câu**, **Viết**.
- Bài chẵn: **Đọc**, **Viết**, rồi **Đọc mở rộng** hoặc **Nói và nghe** (xen kẽ).

Số bài **đánh lại từ 1 ở tập hai**. JSON giữ `number` đúng như SGK. `id` có tiền tố tập (`tv5-t1-b1`, `tv5-t2-b1`) để không trùng. Tên lesson = tên bài Đọc. Các phần đặt trong `parts[]`, mỗi phần có `type`, `title`, `page`.

| Chủ điểm / đợt ôn tập | Tập | Trang | Bài | Tuần (từ SGK) |
|---|---|---|---|---|
| Thế giới tuổi thơ | 1 | 7–44 | 1–8 | 1–4 |
| Thiên nhiên kì thú | 1 | 45–79 | 9–16 | 5–8 |
| Ôn tập và Đánh giá giữa học kì I | 1 | 80–87 | – | 9 |
| Trên con đường học tập | 1 | 88–120 | 17–24 | 10–13 |
| Nghệ thuật muôn màu | 1 | 121–157 | 25–32 | 14–17 |
| Ôn tập và Đánh giá cuối học kì I | 1 | 158–164 | – | 18 |
| Vẻ đẹp cuộc sống | 2 | 7–41 | 1–8 | 19–22 |
| Hương sắc trăm miền | 2 | 42–76 | 9–16 | 23–26 |
| Ôn tập và Đánh giá giữa học kì II | 2 | 77–86 | – | 27 |
| Tiếp bước cha ông | 2 | 87–120 | 17–24 | 28–31 |
| Thế giới của chúng ta | 2 | 121–147 | 25–30 | 32–34 |
| Ôn tập và Đánh giá cuối năm học | 2 | 148–157 | – | 35 |
| Một số thuật ngữ / Bảng tra cứu tên riêng nước ngoài | 1 / 2 | 165–166 / 158–159 | | |

**Lấy từ SGK:** chủ điểm, tuần, số bài, tên bài đọc, tên từng phần và trang. Tuần ở môn này **không phải ước lượng** (`weekSource: "sgk"`).
**Suy ra:** `pageEnd` của bài = trang bắt đầu bài sau − 1. Trang cuối của mỗi đợt ôn tập = trang trước chủ điểm hoặc phụ lục tiếp theo.
**Chưa có:** số tiết từng bài (7 tiết/tuần chia cho 2 bài, SGK không ghi bài nào mấy tiết) và `objectives`.

Bốn đợt ôn tập được mô hình hoá thành topic `type: "review"`, mỗi topic có 1 lesson (`number: null`), để tuần 9, 18, 27, 35 cũng được đánh dấu "đã dạy" khi tính tiến độ.

## 5. Mĩ thuật 5 (lấy từ SGK, đọc toàn bộ)

SGK có **8 chủ đề**, không đánh số bài. Mỗi chủ đề có 4 hoạt động: **Quan sát → Thể hiện → Thảo luận → Vận dụng** (trang "Hướng dẫn sử dụng sách", tr. 2). Dữ liệu tách mỗi hoạt động thành 1 lesson, tổng **32 lesson**.

| CĐ | Tên chủ đề (đúng mục lục SGK tr. 4) | Trang | Quan sát | Thể hiện | Thảo luận | Vận dụng | HK (ước lượng) | Tuần (ước lượng) |
|---|---|---|---|---|---|---|---|---|
| 1 | Yếu tố tạo hình trong thực hành, sáng tạo theo chủ đề | 5–10 | 5–6 | 7–9 | 10 | 10 | 1 | 1–4 |
| 2 | Hình tượng anh hùng dân tộc trong mĩ thuật tạo hình Việt Nam | 11–17 | 11–12 | 13–14 | 15 | 16–17 | 1 | 5–8 |
| 3 | Gia đình | 18–23 | 18–19 | 20–21 | 22 | 22–23 | 1 | 9–12 |
| 4 | Những hoạt động yêu thích ở trường em | 24–30 | 24–25 | 26–28 | 28 | 29–30 | 1 | 13–16 |
| 5 | Những việc làm bình dị mà cao quý trong cuộc sống | 31–38 | 31–33 | 34–36 | 37 | 38 | 2 | 19–22 |
| 6 | Cảnh sắc quê hương | 39–47 | 39–41 | 42–44 | 45 | 46–47 | 2 | 23–26 |
| 7 | Việt Nam đất nước, con người | 48–55 | 48–49 | 50–51 | 52 | 53–55 | 2 | 27–30 |
| 8 | Vì một thế giới hoà bình | 56–62 | 56–57 | 58–60 | 61 | 62 | 2 | 31–34 |
| – | Một số thuật ngữ dùng trong sách; Bảng phiên âm tên riêng nước ngoài | 63 | | | | | | |

**Lấy từ SGK:** tên chủ đề, trang, ranh giới trang từng hoạt động, yêu cầu cần đạt (viết lại ngắn gọn).
**Ước lượng (SGK không ghi):** 1 tiết/hoạt động (`periodsEstimate: 1`); CĐ 1–4 ở HK1, CĐ 5–8 ở HK2 (`semesterEstimated: true`); tuần 17, 18, 35 để dự phòng.
**Tự đặt:** tên lesson theo hoạt động (tóm tắt nội dung trang), không phải tên bài in trong SGK.

## 6. Schema JSON thống nhất (schemaVersion 1)

```jsonc
{
  "schemaVersion": 1,
  "subject": "Tiếng Việt",          // tên hiển thị
  "subjectSlug": "tieng-viet",      // toan | tieng-viet | mi-thuat
  "grade": 5,
  "series": "Kết nối tri thức với cuộc sống",
  "seriesVerified": true,
  "status": "complete",             // complete | partial | pending
  "statusNote": "...",
  "periodsPerYear": 245,            // từ CT GDPT 2018
  "periodsPerYearSource": "...",
  "weekSource": "sgk",              // tuỳ chọn: "sgk" nếu tuần lấy từ SGK; không có = ước lượng
  "books": [
    {
      "id": "tv5-t1",
      "title": "Tiếng Việt 5 tập một", // khớp với source.book
      "file": "documents/05-sgk-tieng-viet-5-tap-mot.pdf",
      "pdfPageCount": 170,
      "pdfPageOffset": 1,           // trang PDF = trang in + offset
      "tocPages": [4, 5, 6]         // tuỳ chọn: trang in của mục lục
    }
  ],
  "topics": [
    {
      "id": "tv5-cd1",              // duy nhất trong toàn app
      "number": 1,                  // null với topic ôn tập không đánh số
      "type": "theme",              // tuỳ chọn: theme | review (mặc định: theme)
      "title": "Thế giới tuổi thơ", // đúng như SGK
      "semester": 1,
      "semesterEstimated": false,
      "source": { "book": "Tiếng Việt 5 tập một", "page": 7, "pageEnd": 44 },
      "objectives": [],             // cấp chủ đề, tự viết lại; [] nếu chưa có
      "lessons": [
        {
          "id": "tv5-t1-b1",        // duy nhất, ổn định; app lưu tiến độ theo id này
          "number": 1,              // số bài in trong SGK (null cho ôn tập)
          "phase": "Quan sát",      // tuỳ chọn, chỉ Mĩ thuật
          "title": "Thanh âm của gió",
          "periods": null,          // số tiết SGK ghi; null nếu không ghi
          "periodsEstimate": 1,     // tuỳ chọn, chỉ có khi đã ước lượng
          "weekEstimate": 1,        // 1..35 (xem weekSource)
          "objectives": [],         // 1–3 ý, tự viết lại; [] nếu chưa đủ thông tin
          "parts": [                // tuỳ chọn, chỉ Tiếng Việt
            { "type": "Đọc", "title": "Thanh âm của gió", "page": 8 },
            { "type": "Đọc mở rộng", "title": null, "page": 17 }
          ],
          "source": { "book": "Tiếng Việt 5 tập một", "page": 8, "pageEnd": 12 }
        }
      ]
    }
  ],
  "appendix": [ { "title": "...", "source": { "book": "...", "page": 165 } } ]
}
```

Quy ước:
- `source.page` / `pageEnd` là **số in trên trang sách**, không phải số trang PDF.
- `id` ổn định, không đổi khi sửa tên bài, để dữ liệu "đã dạy" của giáo viên không bị mất.
- Trường `weekEstimate` luôn có. Nếu file có `weekSource: "sgk"` thì đó là tuần theo SGK; nếu không có thì là ước lượng. UI nên cho giáo viên chỉnh.
- Tiến độ %: đếm `lessons` trong mọi topic (kể cả `type: "review"`); không đếm `appendix`. Tổng: Toán 75, Tiếng Việt 66, Mĩ thuật 32.
- `parts[].type` dùng đúng nhãn SGK: `Đọc`, `Luyện từ và câu`, `Viết`, `Đọc mở rộng`, `Nói và nghe`.

## 7. Chưa có / chưa chắc chắn

1. **Toán, Tiếng Việt – `objectives`**: để trống. Cần đọc trang đầu từng bài (Toán) hoặc trang đầu chủ điểm (Tiếng Việt). Nếu cần, xin orchestrator xuất các trang PDF = trang bắt đầu bài + 1.
2. **Toán, Tiếng Việt – số tiết từng bài**: mục lục không ghi.
3. **Toán – tuần**: ước lượng theo số trang, chưa theo phân phối chương trình chính thức.
4. **Toán tập hai, Tiếng Việt hai tập – tác giả**: chưa xem trang tên sách (bộ sách đã xác nhận qua logo).
5. **Mĩ thuật – số tiết, tuần, học kì**: ước lượng (SGK không ghi). Tên lesson theo hoạt động là do người soạn đặt.
6. Ảnh mục lục 90 dpi đọc rõ. Những chữ dễ nhầm đã kiểm tra lại: "Đàn t'rưng – tiếng ca đại ngàn", "Thành phố thông minh Mát-xđa", "Xin chào, Xa-ha-ra". Nên đối chiếu một lần khi có bản gốc.
