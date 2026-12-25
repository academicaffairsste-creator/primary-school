# Ngân hàng câu hỏi trắc nghiệm và đề thi thử lớp 5 (Sprout)

Soạn ngày 2026-12-24, sửa ngày 2026-12-25 theo `../05-qa-question-bank.md` (mục “Đã sửa” ở cuối báo cáo đó ghi theo từng id). Bộ sách: Kết nối tri thức với cuộc sống (đúng với `curriculum-*.json`).
Tệp liên quan: `question-bank.json` (739 câu), `mock-exams.json` (24 đề).

## 1. Cấu trúc `question-bank.json`

```
{ schemaVersion, title, generatedAt, series, fields, questions: [ ... ] }
```

Mỗi phần tử của `questions`:

| Trường | Ý nghĩa |
|---|---|
| `id` | Ổn định, dạng `<mã bài>-q<số>`; ví dụ `toan5-b12-q3`, `tv5-t2-b9-q1`, `mt5-cd3-th-q2`. Không đổi khi sửa nội dung câu. |
| `sub` | `toan`, `tieng-viet`, `mi-thuat` (khớp `subjectSlug`). |
| `lesson` | Mã bài/ôn tập/hoạt động, khớp **đúng** `id` của `lessons[]` trong `curriculum-*.json`. Chủ đề suy ra từ bài (chủ đề chứa bài đó); không lặp lại trường chủ đề để tránh lệch. |
| `lv` | `NB` nhận biết, `TH` thông hiểu, `VD` vận dụng. Mức do người soạn gán (xem mục 5). |
| `q` | Đề bài (tự soạn). |
| `opt` | Mảng 4 lựa chọn theo thứ tự A, B, C, D (không kèm chữ A–D trong chuỗi). |
| `ans` | Đáp án đúng: `A`, `B`, `C` hoặc `D`. |
| `exp` | Giải thích 1–2 câu cho giáo viên chấm/giảng. |
| `src` | `{ book, page }`: sách và trang bắt đầu của bài/hoạt động tương ứng (từ curriculum). Là trang để đối chiếu phạm vi bài, KHÔNG phải trang trích nguyên văn. |

Quy ước trình bày: phân số viết `3/8`; hỗn số viết `2 3/5` (hai và ba phần năm); mũ viết `cm²`, `m³`; số lớn có dấu cách nghìn (`35 402`), số thập phân dùng dấu phẩy (`0,75`). Phần mềm cần hiển thị đúng, không tự đổi định dạng.

Quy ước mức theo vị trí câu trong bài (để tiện chọn đề):
- Toán, mỗi bài 5 câu: q1, q2 = NB; q3, q4 = TH; q5 = VD.
- Tiếng Việt, mỗi bài 4 câu: q1, q2 = NB; q3 = TH; q4 = VD. Bài Ôn tập và Đánh giá, 5 câu: q1, q2 = NB; q3, q4 = TH; q5 = VD.
- Mĩ thuật, mỗi hoạt động 3 câu: q1 = NB; q2 = TH; q3 = VD.

## 2. Cấu trúc `mock-exams.json`

`scoring` (chung), `levelCodes`, `periods`, `notes`, `exams[]`. Mỗi đề:
`id`, `subject`, `periodId` (`gk1|ck1|gk2|cn`, khớp `assessment/tt27-tt89-lop5.json`), `title`, `durationMinutes`, `practiceOnly`, `scope`, `totalQuestions`, `levelCounts`, `questionIds[]` (id trong ngân hàng, đã xếp từ NB đến VD).

Quy đổi điểm: `điểm = số câu đúng / tổng số câu × 10`, thang nguyên 0–10 (`integerOnly: true` trong cấu hình).
**Chưa có quy tắc làm tròn**: file cấu hình chỉ ghi điểm nguyên, không nêu lên/xuống/gần nhất. Không tự bịa quy định; `roundingRule` để `null` chờ xác nhận từ văn bản gốc TT27/TT89 (cấu hình đang ghi `provisional: true`).

## 3. Thống kê

### Số câu theo môn

| Môn | Số bài/hoạt động | Câu/bài | Tổng câu |
|---|---|---|---|
| Toán 5 (tập 1–2) | 75 bài, 12 chủ đề | 5 | 375 |
| Tiếng Việt 5 (tập 1–2) | 62 bài + 4 bài Ôn tập và Đánh giá | 4 (bài), 5 (ôn tập) | 268 (tập 1: 138, tập 2: 130) |
| Mĩ thuật 5 | 32 hoạt động, 8 chủ đề | 3 | 96 |
| **Tổng** | | | **739** |

Mọi bài/hoạt động trong 3 file curriculum đều có câu hỏi (không bỏ sót chủ đề nào). Không có bài nào đạt ~10 câu như mục tiêu ban đầu; đây là phần chưa đủ (mục 4).

### Toán theo chủ đề (mỗi bài 5 câu)

| Chủ đề | Bài | Câu |
|---|---|---|
| 1 Ôn tập và bổ sung | b1–b9 | 45 |
| 2 Số thập phân | b10–b14 | 25 |
| 3 Một số đơn vị đo diện tích | b15–b18 | 20 |
| 4 Các phép tính với số thập phân | b19–b24 | 30 |
| 5 Một số hình phẳng. Chu vi và diện tích | b25–b29 | 25 |
| 6 Ôn tập học kì 1 | b30–b35 | 30 |
| 7 Tỉ số và các bài toán liên quan | b36–b44 | 45 |
| 8 Thể tích. Đơn vị đo thể tích | b45–b48 | 20 |
| 9 Diện tích và thể tích của một số hình khối | b49–b55 | 35 |
| 10 Số đo thời gian, vận tốc | b56–b62 | 35 |
| 11 Một số yếu tố thống kê và xác suất | b63–b67 | 25 |
| 12 Ôn tập cuối năm | b68–b75 | 40 |

### Tiếng Việt theo chủ điểm

| Chủ điểm | Bài | Câu |
|---|---|---|
| 1 Thế giới tuổi thơ | T1 b1–b8 | 32 |
| 2 Thiên nhiên kì thú | T1 b9–b16 | 32 |
| Ôn tập giữa HK1 | | 5 |
| 3 Trên con đường học tập | T1 b17–b24 | 32 |
| 4 Nghệ thuật muôn màu | T1 b25–b32 | 32 |
| Ôn tập cuối HK1 | | 5 |
| 5 Vẻ đẹp cuộc sống | T2 b1–b8 | 32 |
| 6 Hương sắc trăm miền | T2 b9–b16 | 32 |
| Ôn tập giữa HK2 | | 5 |
| 7 Tiếp bước cha ông | T2 b17–b24 | 32 |
| 8 Thế giới của chúng ta | T2 b25–b30 | 24 |
| Ôn tập cuối năm | | 5 |

### Mĩ thuật: 8 chủ đề × 4 hoạt động (Quan sát, Thể hiện, Thảo luận, Vận dụng) × 3 câu = 12 câu/chủ đề.

### Phân bố đáp án

A 185, B 185, C 185, D 184 trên 739 câu; trong từng môn cũng khoảng 25% mỗi chữ. Vị trí đã được xáo lại ngày 2026-12-25, không còn mẫu xoay vòng; trong một đề không có quá 3 đáp án giống nhau liền nhau.

### Độ dài đáp án (đáp án đúng là phương án dài nhất duy nhất)

| Môn | Trước | Sau | Đáp án ngắn nhất (sau) |
|---|---|---|---|
| Toán | 36/375 (10%) | 35/375 (9%) | 21/375 (6%) |
| Tiếng Việt | 200/268 (75%) | 39/268 (15%) | 35/268 (13%) |
| Mĩ thuật | 85/96 (89%) | 22/96 (23%) | 3/96 (3%) |

Đề cao nhất: trước là `mt-cn-a` 20/20, sau là `mt-cn-b` 7/20 (35%). Ngưỡng chặn tái phát trong `src/lib/quiz-data.test.ts`: tối đa 35% mỗi môn, 40% mỗi đề, áp dụng cho cả dài nhất và ngắn nhất.

Khi sửa hoặc thêm câu:
- Phương án nhiễu dài và chi tiết tương đương đáp án, là lỗi học sinh có thể mắc, nhưng chắc chắn sai.
- Giải thích không gọi phương án theo chữ cái (“Câu A…”), hãy trích lại lời của phương án.
- Sửa cả hai bản (`src/data/quiz/` và `_workspace/02-data/`), hai bản phải giống hệt từng byte.

### Đề thi thử (24 đề)

| Môn | Đề | Số câu/đề | Thời lượng | Giữa HK1 | Cuối HK1 | Giữa HK2 | Cuối năm |
|---|---|---|---|---|---|---|---|
| Toán | 8 | 25 (10 NB / 10 TH / 5 VD) | 40 phút | 2 | 2 | 2 | 2 |
| Tiếng Việt | 8 | 25 (10 NB / 9 TH / 6 VD) | 40 phút | 2 | 2 | 2 | 2 |
| Mĩ thuật | 8 | 20 (7 NB / 7 TH / 6 VD) | 35 phút | 2 | 2 | 2 | 2 |

Phạm vi từng đề ghi trong trường `scope`. Mốc tuần: Toán/Mĩ thuật dùng `weekEstimate` (ước lượng), Tiếng Việt dùng tuần của SGK (GK1 = trước tuần 9, GK2 = trước tuần 27).
Không có câu trùng, cũng không có hai câu trùng lời đề, trong cùng một đề. Hai đề Toán và Tiếng Việt cùng kì không trùng câu nào với nhau.

Mức trùng câu giữa các đề (đếm bằng script):
- Toán: `toan-ck1-a` trùng 2 câu với `toan-gk1-a`, 1 câu với `toan-gk1-b`; `toan-ck1-b` trùng 1 câu với `toan-gk1-a`.
- Tiếng Việt: `tv-cn-a` trùng 1 câu với `tv-ck1-a`; `tv-cn-b` trùng 1 câu với `tv-gk2-a` (câu ôn đã khai trong `scope`).
- Mĩ thuật (20 câu/đề), các cặp trùng từ 4 câu trở lên:

| Cặp đề | Số câu trùng |
|---|---|
| `mt-gk1-a` – `mt-gk1-b` | 16 |
| `mt-gk1-b` – `mt-ck1-b` | 13 |
| `mt-gk1-a` – `mt-ck1-b` | 11 |
| `mt-gk2-a` – `mt-gk2-b` | 6 |
| `mt-ck1-b` – `mt-cn-b` | 5 |
| `mt-gk2-a` – `mt-cn-b` | 5 |
| `mt-gk1-a` – `mt-gk2-b` | 4 |
| `mt-gk1-a` – `mt-cn-b` | 4 |
| `mt-ck1-a` – `mt-gk2-b` | 4 |

Không nên cho cùng một lớp làm `mt-ck1-b` sau khi đã làm một đề giữa HK1 môn Mĩ thuật.

## 4. Phần chưa đủ (cần bổ sung nếu muốn đạt ~10 câu/bài)

1. **Toàn bộ ngân hàng mới đạt khoảng một nửa mục tiêu**: Toán 5 câu/bài (thiếu khoảng 375 câu so với 10 câu/bài), Tiếng Việt 4 câu/bài (thiếu khoảng 350), Mĩ thuật 3 câu/hoạt động (thiếu khoảng 220). Đã ưu tiên phủ đủ mọi bài/hoạt động.
2. **Tiếng Việt chưa có câu đọc hiểu nội dung bài đọc.** Dữ liệu chương trình chưa đọc thân bài SGK (ghi trong `statusNote`), nên không soạn câu về chi tiết/nhân vật/nội dung từng văn bản, để tránh bịa. Câu Tiếng Việt chỉ thuộc: Luyện từ và câu, quy trình/cấu trúc bài viết, Nói và nghe, và một số kiến thức chung (tác giả, địa danh, loại hình nghệ thuật). Muốn có câu đọc hiểu cần xuất ảnh trang bài đọc.
3. **Mĩ thuật Giữa HK1 chỉ có 24 câu** trong phạm vi (chủ đề 1–2) nên Đề 1 và Đề 2 trùng khoảng 16 câu. Đề Giữa HK2 Đề 2 trùng 6 câu với Đề 1. Đề Cuối HK1 Đề 2 (`mt-ck1-b`) lấy 14 câu từ chủ đề 1–2 nên trùng 11 câu với `mt-gk1-a` và 13 câu với `mt-gk1-b`. Nên bổ sung ít nhất 12–16 câu cho chủ đề 1–2 nếu muốn hai đề khác nhau rõ.
4. **Không có đề cho nhóm môn ngoài ba môn có SGK** (Khoa học, Lịch sử và Địa lí, v.v.) vì chưa có SGK trong `documents/`.
5. Đề thi thử Cuối HK1 và Cuối năm chỉ để luyện tập: cấu hình ghi lớp 5 dùng đề chung của Sở (`commonExam`).
6. Mĩ thuật trong cấu hình không có bài kiểm tra bằng điểm (`tests: []`); đề Mĩ thuật được đánh dấu `practiceOnly: true`.

## 5. Chỗ cần giáo viên rà

Cách tự kiểm đã thực hiện (xem mục 6). Các điểm sau nên được giáo viên xem lại trước khi dùng chính thức:

**Mức độ (NB/TH/VD)** do người soạn gán theo vị trí câu, chưa thống nhất với ma trận đề của trường.

**Đang chờ giáo viên quyết định** (để nguyên trong đợt sửa 2026-12-25)
- `toan5-b24-q4`, `toan5-b75-q3`: dạng “Tìm x”, trong khi các trang SGK đã mở chỉ dùng “Số ?”. Nếu đổi, dùng “Số thích hợp thay vào dấu ? là”.
- Mức NB/TH/VD gán theo vị trí câu, nhiều câu “VD” chỉ là nhớ lại, ví dụ `toan5-b56-q5`, `mt5-cd7-qs-q3`, `tv5-t1-b1-q4`. Đổi mức sẽ kéo theo `levelCounts` của các đề.
- `roundingRule` trong `mock-exams.json` vẫn là `null`, cần văn bản quy định cách làm tròn điểm.
- Kiến thức chung chưa tra nguồn: UNESCO 2009 (`tv5-t1-b28-q3`), Tuệ Tĩnh (`tv5-t2-b19-q1`), Trần Đại Nghĩa (`tv5-t2-b21-q1`), múa rối nước (`tv5-t1-b32-q1`, `-q2`), Giờ Trái Đất (`tv5-t2-b28-q1`, `-q2`), tên tỉnh sau sắp xếp năm 2025.
- 286 câu Tiếng Việt và Mĩ thuật có phương án mới do AI soạn và tự soát, chưa có giáo viên duyệt; nên xem trước các câu nằm trong đề thi thử.

**Toán**
- Quy ước π = 3,14 được ghi rõ trong đề (các bài hình tròn). Chưa đối chiếu cách SGK yêu cầu làm tròn kết quả.
- Định nghĩa hình thang ("một cặp cạnh đối song song"), cách viết "thể tích", "vận tốc" theo cách thông dụng; chưa so với thuật ngữ trong phần phụ lục của SGK.
- Câu ước lượng đời thực: `toan5-b17-q4` (khối lượng quả trứng gà khoảng 60 g), `toan5-b61-q2` (vận tốc đi bộ khoảng 5 km/h). Giá trị gần đúng, có thể khác sách.
- `toan5-b33-q5` và `toan5-b29-q5`: nhiều bước tính, nên chấm lại bằng máy tính cầm tay khi dùng làm bài kiểm tra.
- `toan5-b67-q4`, `toan5-b74-q2`, `toan5-b74-q5`, `toan5-b67-q5`: dùng trung bình cộng (học từ lớp 4); kiểm tra xem lớp đã ôn chưa.

**Tiếng Việt** (kiến thức chung, chưa đối chiếu thân bài SGK; nên kiểm tra lại với bản SGK hiện hành)
- Tác giả/tác phẩm: `tv5-t1-b23` (Tô Hoài, Dế Mèn phiêu lưu kí), `tv5-t2-b3` (Trần Đăng Khoa), `tv5-t2-b7` (Huy Cận), `tv5-t2-b20` (Nguyễn Đình Chiểu, Lục Vân Tiên), `tv5-t2-b22` (Hoàng Trung Thông), `tv5-t2-b24` (Nguyễn Đình Thi), `tv5-t1-b17` (thư của Chủ tịch Hồ Chí Minh năm 1945).
- Địa danh, văn hoá: `tv5-t1-b11` (Phong Nha – Kẻ Bàng), `tv5-t1-b12` (Quảng Ninh), `tv5-t1-b16` (châu Phi), `tv5-t1-b25` (ba-la-lai-ca của Nga), `tv5-t1-b27` và `tv5-t1-b28` (Đông Hồ, quan họ Bắc Ninh, UNESCO 2009), `tv5-t1-b32` (múa rối nước), `tv5-t2-b13` (Tây Nguyên), `tv5-t2-b14` (đồng bằng sông Cửu Long), `tv5-t2-b16` (Đất Mũi, Cà Mau), `tv5-t2-b26` (Nhật Bản, hạc giấy), `tv5-t2-b28` (Giờ Trái Đất). Từ tháng 7/2025 một số tỉnh sáp nhập; các câu chỉ dùng tên tỉnh vẫn còn dùng được (Quảng Ninh, Bắc Ninh, Cà Mau), nhưng nên xác nhận lại với tài liệu địa phương.
- Quy tắc viết tên người/tên địa lí nước ngoài (`tv5-t2-b25`) theo quy tắc chung (viết hoa chữ cái đầu mỗi bộ phận, có gạch nối); đối chiếu với bảng tra cứu cuối SGK.
- Một số câu cách ứng xử/cách viết (ví dụ chỉnh sửa bài viết, nêu ý kiến lịch sự) mang tính hướng dẫn chung; mỗi câu chỉ có một đáp án đúng rõ nhưng giáo viên nên rà.

**Mĩ thuật**
- Câu hỏi chỉ dựa trên kiến thức chắc chắn và các mục tiêu trong curriculum (yếu tố, nguyên lí tạo hình, vật liệu, thao tác). Chưa mở ảnh trang SGK; tên sản phẩm mẫu và thao tác chi tiết nên đối chiếu thêm với SGK Mĩ thuật 5.

## 6. Kết quả tự kiểm

Lần soạn đầu (2026-12-24) chỉ kiểm được bằng tay và tìm kiếm biểu thức. Đợt sửa 2026-12-25 đã kiểm bằng máy, tất cả đạt:
- JSON hợp lệ, 739 câu, mỗi câu một dòng, id và thứ tự không đổi so với bản trước; `sub`, `lesson`, `lv`, `src` không đổi.
- Mỗi câu 4 phương án khác nhau, `ans` thuộc A–D, không còn giải thích gọi theo chữ cái.
- Câu Toán ngoài danh sách lỗi: đề, giá trị phương án và đáp án giữ nguyên (chỉ đổi thứ tự và cách viết tắt km/giờ thành km/h).
- 24 đề: id tồn tại, không trùng, đúng số câu, `levelCounts` khớp.
- Hai bản dữ liệu giống hệt từng byte.

320 câu có đổi phương án hoặc lời đề đã được đọc lại chỉ với đề và 4 phương án, tự chọn rồi so với khoá: khớp 320/320. Người đọc lại cũng là người soạn nên đây không phải lượt soát độc lập.

Đơn vị đo diện tích đã đối chiếu SGK Toán 5 tập một, trang 53 và 56: bảng gồm km², ha, m², dm², cm², mm², không có dam² và hm².
