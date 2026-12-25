# QA nội dung ngân hàng trắc nghiệm (739 câu, 24 đề)

Ngày soát: 2026-12-25. Phạm vi: chỉ nội dung dữ liệu, không soát giao diện. Không sửa dữ liệu hay mã.
Phiên bản đã soát lần một (`src/data/quiz/`, giống hệt từng byte với `_workspace/02-data/`):
`question-bank.json` sha256 `9255c997…4e06`, `mock-exams.json` sha256 `3d3d71e0…75fac7ed`.

## Kết luận: ĐẠT (soát lần hai, 2026-12-25)

Bản đạt (`src/data/quiz/`, giống hệt từng byte với `_workspace/02-data/`): `question-bank.json` sha256 `0079e126…aa6134`, `mock-exams.json` sha256 `1324d278…9ff6`. Sau lượt này đã sửa tiếp 3 lỗi Nhẹ (mục 9, số 1–3: `tv5-t1-b28-q3`, `tv5-t1-b7-q3`, `tv5-t1-b19-q2`); `question-bank.json` hiện là sha256 `983c1086…5f7fbe`, 3 câu này chưa qua soát độc lập lần nữa.
Lỗi Nghiêm trọng và Trung bình của lần một đã hết. 324 câu đổi nội dung đều đã giải lại và khớp khóa. Còn 4 điểm mức Nhẹ, xem mục 9. Mục 7 vẫn chưa kiểm được.

Các mục 1 đến 7 bên dưới là kết quả lần một trên bản cũ, giữ lại để tra cứu.

### Kết luận lần một: CHƯA ĐẠT

- 1 câu Nghiêm trọng: `toan5-b16-q2`, đáp án sai so với bảng đơn vị trong SGK. Câu này nằm trong đề Toán Cuối HK1 Đề 2.
- 7 câu Trung bình: hơn một đáp án đúng, đáp án không chuẩn, giải thích sai hoặc kiến thức ngoài SGK.
- 1 lỗi hệ thống mức Trung bình: Tiếng Việt và Mĩ thuật đoán được đáp án nhờ độ dài phương án.
- Các lỗi còn lại ở mức Nhẹ.

Sửa xong mục 1 và 2 thì phần đáp án có thể coi là đạt. Mục 3 không làm sai đáp án nhưng làm điểm Tiếng Việt, Mĩ thuật kém tin cậy.

## Đã kiểm bằng cách nào

| Môn | Số câu giải độc lập | Cách làm | Khớp khóa |
|---|---|---|---|
| Toán | 375/375 | Tự lập biểu thức từ đề đã bỏ `ans`, `exp`; script tính bằng phân số chính xác và dò mọi phương án trùng giá trị. Máy tính 300 câu; 75 câu khái niệm, công thức, so sánh thì tự chọn đáp án khi đọc đề | 375/375 |
| Tiếng Việt | 268/268 | Đọc đề đã bỏ `ans`, `exp`, tự chọn, rồi mới so | 268/268 |
| Mĩ thuật | 96/96 | Như Tiếng Việt | 96/96 |

- "Khớp khóa" nghĩa là đáp án khóa là lựa chọn tốt nhất trong 4 phương án. Câu vẫn có thể có lỗi khác; `b16-q2` chỉ lộ ra khi mở SGK.
- Ngoại lệ: `ans` của `toan5-b1-q1` đã hiện ra khi xem cấu trúc tệp, trước lúc giải.
- Giải thích (`exp`): đọc đủ 739. Các đẳng thức số trong `exp` Toán được dò bằng script, phần script không đọc được (đổi đơn vị, hỗn số, giờ phút) thì soát bằng mắt. Không có phép tính nào sai.
- Đối chiếu SGK: mở khoảng 90 trang từ `documents/` (Toán khoảng 48, Tiếng Việt khoảng 36, Mĩ thuật 6), chọn theo điểm rủi ro. Không phải toàn bộ sách.

## 1. Nghiêm trọng

### `toan5-b16-q2`: đáp án sai so với SGK
- Đề: "Hai đơn vị đo diện tích liền nhau thì đơn vị lớn gấp đơn vị bé liền kề", khóa D "100 lần".
- Vấn đề: bảng "Các đơn vị đo diện tích đã học" (Toán 5 tập một, tr. 56) gồm km², ha, m², dm², cm², mm², **không có dam²**. Trong bảng đó ha và m² liền nhau mà 1 ha = 10 000 m². Mệnh đề "gấp 100 lần" vì thế sai, `exp` cũng sai.
- Ảnh hưởng: có trong đề `toan-ck1-b`.
- Đề xuất: đổi đề thành "Trong các đơn vị m², dm², cm², mm², mỗi đơn vị gấp đơn vị bé hơn liền kề:", giữ khóa D. `exp`: "1 m² = 100 dm²; 1 dm² = 100 cm²; 1 cm² = 100 mm²."
- Phụ trách: curriculum-analyst.

## 2. Trung bình (phụ trách: curriculum-analyst)

| id | Có trong đề | Vấn đề | Đề xuất sửa |
|---|---|---|---|
| `toan5-b16-q1` | toan-gk1-b | Đáp án đúng là "dam²", đơn vị không có trong bảng của SGK. Bài 15, 16, 18, 34, 72 (các trang đã mở) cũng không dùng | Phương án B đổi thành "ha". `exp`: "1 ha = 10 000 m² nên héc-ta lớn hơn mét vuông; các đơn vị còn lại bé hơn." |
| `toan5-b57-q3` | toan-cn-a | Hai phương án bằng nhau: A "5 giờ 75 phút" = D "6 giờ 15 phút" (khóa D). Đề chỉ ghi "= ?", chính `exp` cũng viết hai số đo này bằng nhau | Đổi A thành "6 giờ 5 phút" |
| `toan5-b1-q3` | toan-gk1-a | Đáp án đúng, giải thích sai: ghi 98 760 "có hàng trăm lớn nhất (7)" nhưng 98 706 cũng có hàng trăm là 7 | `exp`: "Hàng nghìn: 97 860 bé nhất. Hàng trăm: 98 670 bé hơn hai số còn lại. Hàng chục: 6 > 0 nên 98 760 > 98 706." |
| `tv5-t1-b31-q4` | không | "… ngày mai trời nắng … lớp em sẽ đi dã ngoại": khóa C "Nếu … thì", nhưng B "Vì … nên" cũng thành câu đúng | Đề: "Điền cặp kết từ chỉ quan hệ điều kiện – kết quả: …" |
| `tv5-t1-ontap-ck1-q4` | tv-ck1-b | "… bạn Hà bị ốm … bạn nghỉ học": khóa A "Vì … nên", nhưng C "Nếu … thì" cũng đúng | Đề: "Hôm qua, … bạn Hà bị ốm … bạn phải nghỉ học." |
| `tv5-t1-ontap-ck1-q5` | tv-ck1-a | Hỏi "đi" nghĩa chuyển, khóa C (đồng hồ đi). "Em đi học", "Bố đi làm" cũng không phải nghĩa gốc "bước bằng chân"; `exp` của `tv5-t1-b15-q1` còn kể "đi học" như một nghĩa khác của "đi" | A: "Em đi bộ trên vỉa hè." B: "Bà đi từng bước chậm rãi." |
| `tv5-t2-b7-q3` | tv-gk2-a | Khóa D "nên chúng em nghỉ lao động" gộp cả kết từ vào vế câu. SGK (tập hai, tr. 10): mỗi cụm chủ ngữ – vị ngữ là một vế; "nên" là từ nối. Trái với `exp` của `tv5-t2-b3-q3` | D: "chúng em nghỉ lao động". `exp`: "Hai vế “trời mưa to” và “chúng em nghỉ lao động” nối bằng cặp kết từ “vì … nên”." |

## 3. Lỗi hệ thống

### 3.1 Trung bình: đoán được đáp án mà không cần kiến thức (Tiếng Việt, Mĩ thuật)
- Đáp án đúng là phương án dài nhất ở **200/268** câu Tiếng Việt (75%) và **85/96** câu Mĩ thuật (89%). Toán không bị (36/375).
- Nếu luôn chọn phương án dài nhất: đề Tiếng Việt được 6,0–8,8 điểm, đề Mĩ thuật được 7,0–10,0 điểm. `mt-cn-a` được **20/20**.
- Phương án nhiễu quá yếu, ví dụ "Thùng rác", "Không cần nói gì", "Giá bán", "Xé bỏ".
- Đáp án xoay vòng theo 4 mẫu cố định. Mọi chủ đề Mĩ thuật đều là CAD / DBC / ACB / BDA. Trong đề Tiếng Việt có đoạn dài kiểu `ACACACACAC` (`tv-ck1-a`); `mt-gk2-b` có 7 đáp án B liền nhau.
- Cách tái hiện: mở đề `mt-cn-a`, chọn phương án dài nhất ở mọi câu.
- Đề xuất: curriculum-analyst viết lại phương án nhiễu cho dài tương đương và hợp lí, ưu tiên các câu có trong đề thi. web-developer có thể xáo thứ tự phương án khi hiển thị để phá mẫu xoay vòng, nhưng cách này không chữa lỗi độ dài.
- **Ràng buộc nếu xáo phương án**: 16 `exp` gọi đích danh chữ cái ("Câu A…", "dẫn chứng D") sẽ thành sai. Phải viết lại trước: `tv5-t1-b10-q4`, `tv5-t1-b22-q3`, `tv5-t2-b2-q4`, `b5-q4`, `b6-q3`, `b7-q2`, `b8-q3`, `b17-q3`, `b18-q3`, `b19-q3`, `b21-q3`, `b22-q4`, `b27-q3`, `b27-q4`, `b30-q3` (đều `tv5-t2-`), `tv5-t2-ontap-gk2-q1`. Hiện app không xáo phương án nên 16 chỗ này đang đúng.

### 3.2 Nhẹ: mức độ gán theo vị trí câu
Nhiều câu "VD" chỉ là nhớ lại hoặc kiến thức chung, ví dụ `toan5-b56-q5` (tháng Hai năm nhuận có mấy ngày), `mt5-cd7-qs-q3` (màu chủ đạo là gì), `tv5-t1-b1-q4`. `levelCounts` đúng về số đếm nhưng chưa phản ánh độ khó thật.

## 4. Nhẹ (phụ trách: curriculum-analyst)

| id | Vấn đề | Đề xuất |
|---|---|---|
| `toan5-b15-q1` | Phương án nhiễu "dam²" không có trong SGK | Đổi thành "dm²" |
| `toan5-b15-q2` | `exp` dùng "hm²", không có trong bảng SGK | "Héc-ta là diện tích hình vuông cạnh 100 m: 100 × 100 = 10 000 m²." |
| `toan5-b38-q5` | `exp` viết "30 m = 2 + 3 = 5 phần", nối dấu bằng sai | "Nửa chu vi: 60 : 2 = 30 m. Tổng số phần: 2 + 3 = 5. Chiều dài: 30 : 5 × 3 = 18 m." |
| `toan5-b27-q3` | "Chu vi đường tròn"; SGK tr. 107 dùng "chu vi hình tròn" | Đổi "Đường tròn" thành "Hình tròn" |
| `toan5-b37-q1` | "lớn hơn … 1 000 000 lần" | Dùng "gấp 1 000 000 lần độ dài trên bản đồ" |
| `toan5-b73-q4` | "m/phút" không thấy ở bài 59 (SGK dùng km/h và m/s) | Hỏi "36 km/giờ bằng bao nhiêu m/giây?" (10 m/giây), sửa phương án và `exp` theo |
| 22 câu có "km/giờ" | SGK viết tắt chính là km/h, ghi km/giờ trong ngoặc. Không sai | Tuỳ chọn: thống nhất km/h |
| `toan5-b24-q4`, `toan5-b75-q3` | Dạng "Tìm x"; các trang đã mở chỉ dùng "Số ?" | Giáo viên xác nhận; có thể đổi thành "Số thích hợp thay vào dấu ? là" |
| `toan5-b42-q2` | "xóa", nơi khác viết "xoá" | "xoá" |
| `toan5-b28-q1` đến `q4` | "com-pa", "ê-ke"; SGK Toán viết "com pa", "ê ke" | Tuỳ chọn, thống nhất theo SGK Toán |
| `tv5-t1-b3-q1` | Định nghĩa đại từ thiếu loại "để hỏi" (SGK tập một, tr. 21) | A: "Thay thế, để hỏi hoặc để xưng hô"; sửa `exp` theo |
| `tv5-t1-b7-q3`, `tv5-t2-ontap-gk2-q5` | Thay "Cô" (cô giáo) bằng "Cô ấy" vẫn lặp chữ "cô" và gượng khi nói về cô giáo | Đổi nhân vật: "Minh vào lớp. … mỉm cười chào cả lớp.", đáp án "Cậu ấy" |
| `tv5-t2-b19-q3` | Hỏi từ "nặng" nhưng câu đáp án chứa từ "nặng nề" | C: "Lời nói của anh hơi nặng khiến bạn buồn."; sửa `exp` |
| `tv5-t2-b26-q2` | "Xa-da-cô Xa-xa-ki"; SGK tập hai tr. 126 viết "Xa-xa-ki Xa-đa-cô" | Viết theo SGK |
| `tv5-t1-b16-q1`, `tv5-t2-b26-q2` | "Châu Mĩ", "Mĩ"; SGK viết "châu Mỹ", "Mỹ" | Theo SGK |
| `tv5-t2-b25-q1` | Chưa nói ngoại lệ tên đọc theo âm Hán Việt (SGK tr. 124: Trung Quốc, Lỗ Tấn) | Thêm một câu vào `exp` |
| `tv5-t1-b25-q3` | Phương án C ghép từ hai câu thơ của Đỗ Trung Quân, không ghi nguồn | Tự viết câu khác hoặc ghi tên tác giả |
| `tv5-t2-b4-q4` | "Thầy trò, bạn bè lễ phép" (thầy không "lễ phép" với trò) | "Lễ phép với thầy cô, đoàn kết và giúp đỡ bạn bè" |
| `mt5-cd2-qs-q2` | Phù điêu chỉ nói "nổi lên"; SGK tr. 12: "đắp nổi hoặc khoét lõm" | "Hình khối đắp nổi hoặc khoét lõm trên một mặt phẳng"; sửa `exp` |
| `tv5-t1-b9-q2`, `b11-q3`, `ontap-gk1-q2` | Trùng đề "Cặp từ nào là cặp từ đồng nghĩa?"; hai câu trong nhóm này cùng nằm ở `tv-gk1-b` | Đổi lời một câu, hoặc thay câu trong đề |

## 5. Đề thi thử

Đạt ở cả 24 đề: đủ số câu, `totalQuestions` và `levelCounts` khớp, id tồn tại và không trùng trong đề, đúng môn, xếp NB → TH → VD. Phạm vi so theo mã bài và tuần trong `curriculum-*.json`: 8 đề Toán không có câu ngoài phạm vi; Tiếng Việt chỉ có đúng 1 câu ôn đã khai ở mỗi đề ck1, cn.

Vấn đề mức Nhẹ:
- `mt-gk2-a`: `scope` ghi "16 câu và 4 câu ôn HK1", thực tế là **18 câu và 2 câu ôn**. Sửa lại câu chữ.
- `mt-ck1-b` trùng 13/20 câu với `mt-gk1-b` và 11/20 với `mt-gk1-a`; README chưa nêu.
- `roundingRule` vẫn là `null`, chưa có văn bản để xác nhận.

## 6. Cấu trúc dữ liệu
Đạt: JSON hợp lệ, 739 id không trùng, mỗi câu 4 phương án khác nhau, `lesson` có trong curriculum và mọi bài đều có câu hỏi. Trang `src` trùng trang bắt đầu của bài hoặc nằm trong khoảng trang của bài. Số từ 1 000 có khoảng cách nghìn (trừ năm, đúng quy ước), không có dấu chấm thập phân.

## 7. Chưa kiểm được, không coi là đạt
1. **Khớp SGK toàn diện**: mới mở khoảng 90 trang. Các bài còn lại chưa so thuật ngữ và mức yêu cầu. Lỗi kiểu `b16-q2` chỉ lộ ra khi mở sách, nên có thể còn.
2. **Mĩ thuật chủ đề 3–8**: mới so với mục tiêu trong curriculum, chưa mở trang SGK.
3. **Kiến thức chung chưa tra nguồn**, chỉ dựa vào hiểu biết của người soát: UNESCO 2009 (`tv5-t1-b28-q3`), địa danh, múa rối nước, Giờ Trái Đất, Tuệ Tĩnh, Trần Đại Nghĩa. Tên tỉnh sau sắp xếp 2025 cũng chưa tra văn bản.
   Đã xác nhận trong SGK: Trần Đăng Khoa, Huy Cận, Hoàng Trung Thông, Nguyễn Đình Thi, thư Bác Hồ 1945, ba-la-lai-ca (Nga), đàn t'rưng (Tây Nguyên).
4. **Độ khó và độ phù hợp với học sinh**: cần giáo viên đánh giá. Tiếng Việt và Mĩ thuật do AI soát, chưa có giáo viên duyệt.
5. **Hiển thị trong app** (phân số, chữ "l" của lít dễ nhầm số 1): thuộc đợt QA giao diện.

## 8. Đã sửa (2026-12-25)

Áp dụng cho cả `src/data/quiz/` và `_workspace/02-data/`, hai bản giống hệt từng byte. Đây là ghi nhận của người sửa; QA đã soát lại, kết quả ở mục 9.

### Nghiêm trọng và Trung bình
Đã mở SGK Toán 5 tập một tr. 53 và 56: bảng gồm km², ha, m², dm², cm², mm², không có dam² và hm².

| id | Đã sửa |
|---|---|
| `toan5-b16-q2` | Đề giới hạn trong m², dm², cm², mm²; `exp` theo bảng SGK. Đáp án 100 lần |
| `toan5-b16-q1` | dam² → ha; `exp` mới |
| `toan5-b57-q3` | “5 giờ 75 phút” → “6 giờ 5 phút”; `exp` ghi rõ bước đổi |
| `toan5-b1-q3` | `exp` so lần lượt hàng nghìn, trăm, chục |
| `tv5-t1-b31-q4` | Đề nêu rõ quan hệ điều kiện – kết quả |
| `tv5-t1-ontap-ck1-q4` | Đề là việc đã xảy ra (“Hôm qua, … phải nghỉ học”) |
| `tv5-t1-ontap-ck1-q5` | Ba phương án nhiễu đều là “đi” nghĩa gốc; sửa cả `exp` của `tv5-t1-b15-q1` |
| `tv5-t2-b7-q3` | Vế thứ hai là “chúng em nghỉ lao động”, không gồm “nên” |

### Lỗi hệ thống (mục 3.1)

| | Trước | Sau |
|---|---|---|
| Tiếng Việt, đáp án dài nhất | 200/268 (75%) | 39/268 (15%) |
| Mĩ thuật, đáp án dài nhất | 85/96 (89%) | 22/96 (23%) |
| Đề cao nhất | `mt-cn-a` 20/20 | `mt-cn-b` 7/20 (35%) |
| Đáp án ngắn nhất (TV / MT) | 18 / 1 câu | 35 / 3 câu |

- Vị trí đáp án của cả 739 câu đã xáo lại: A 185, B 185, C 185, D 184; không quá 3 đáp án giống nhau liền nhau trong một đề.
- 16 `exp` gọi theo chữ cái đã viết lại, không còn câu nào gọi “Câu A/B/C/D”.
- Tiếng Việt, 202 câu viết lại phương án: `tv5-t1-b1` q1, q3, q4; `tv5-t1-b2` q2, q3, q4; `tv5-t1-b3` q1, q2; `tv5-t1-b4` q2, q3; `tv5-t1-b5` q3, q4; `tv5-t1-b6` q1, q2, q3, q4; `tv5-t1-b7` q2, q3, q4; `tv5-t1-b8` q1, q2, q3, q4; `tv5-t1-b9` q1, q2, q4; `tv5-t1-b10` q1, q2, q3, q4; `tv5-t1-b11` q1, q2, q3, q4; `tv5-t1-b12` q2, q3, q4; `tv5-t1-b13` q1, q4; `tv5-t1-b14` q2, q3, q4; `tv5-t1-b15` q2, q4; `tv5-t1-b16` q1, q2, q3, q4; `tv5-t1-ontap-gk1` q2, q4, q5; `tv5-t1-b17` q1, q2, q4; `tv5-t1-b18` q1, q2, q3, q4; `tv5-t1-b19` q2, q4; `tv5-t1-b20` q1, q2, q3, q4; `tv5-t1-b21` q1, q2, q4; `tv5-t1-b22` q1, q2, q3, q4; `tv5-t1-b23` q3, q4; `tv5-t1-b24` q1, q2, q3, q4; `tv5-t1-b25` q1, q3, q4; `tv5-t1-b26` q1, q3, q4; `tv5-t1-b27` q2, q4; `tv5-t1-b28` q2, q3, q4; `tv5-t1-b29` q1, q4; `tv5-t1-b30` q1, q2, q4; `tv5-t1-b32` q1, q3, q4; `tv5-t1-ontap-ck1` q1, q2, q3, q4, q5; `tv5-t2-b1` q1, q4; `tv5-t2-b2` q2, q3, q4; `tv5-t2-b3` q1, q2, q3, q4; `tv5-t2-b4` q1, q2, q3, q4; `tv5-t2-b5` q3, q4; `tv5-t2-b6` q1, q2, q3, q4; `tv5-t2-b7` q2, q3, q4; `tv5-t2-b8` q1, q2, q3; `tv5-t2-b9` q1, q2, q4; `tv5-t2-b10` q1, q2, q4; `tv5-t2-b11` q1, q2, q3; `tv5-t2-b12` q1, q2, q3, q4; `tv5-t2-b13` q2, q4; `tv5-t2-b14` q1, q2, q3, q4; `tv5-t2-b15` q1, q2, q4; `tv5-t2-b16` q3, q4; `tv5-t2-ontap-gk2` q1, q4, q5; `tv5-t2-b17` q1, q2, q3; `tv5-t2-b18` q1, q2, q3, q4; `tv5-t2-b19` q2, q3, q4; `tv5-t2-b20` q1, q3, q4; `tv5-t2-b21` q1, q2, q3; `tv5-t2-b22` q1, q2, q3, q4; `tv5-t2-b23` q1, q3, q4; `tv5-t2-b24` q1, q2, q3, q4; `tv5-t2-b25` q1; `tv5-t2-b26` q2, q3, q4; `tv5-t2-b27` q1, q2, q3, q4; `tv5-t2-b28` q1, q2, q3, q4; `tv5-t2-b29` q1, q2, q3; `tv5-t2-b30` q1, q2, q3, q4; `tv5-t2-ontap-cn` q2, q3, q4.
- Mĩ thuật, 84 câu viết lại phương án: `mt5-cd1-qs` q2; `mt5-cd1-th` q1, q2, q3; `mt5-cd1-tl` q1, q2; `mt5-cd1-vd` q1, q3; `mt5-cd2-qs` q1, q2; `mt5-cd2-th` q2, q3; `mt5-cd2-tl` q1, q2, q3; `mt5-cd2-vd` q1, q2, q3; `mt5-cd3-qs` q1, q2, q3; `mt5-cd3-th` q2, q3; `mt5-cd3-tl` q1, q2, q3; `mt5-cd3-vd` q1, q2, q3; `mt5-cd4-qs` q1, q2, q3; `mt5-cd4-th` q1, q3; `mt5-cd4-tl` q1, q3; `mt5-cd4-vd` q1, q2; `mt5-cd5-qs` q1, q2, q3; `mt5-cd5-th` q1, q2, q3; `mt5-cd5-tl` q1, q2, q3; `mt5-cd5-vd` q1, q2, q3; `mt5-cd6-qs` q1, q2; `mt5-cd6-th` q1, q3; `mt5-cd6-tl` q1, q2, q3; `mt5-cd6-vd` q1, q2, q3; `mt5-cd7-qs` q1, q2, q3; `mt5-cd7-th` q1, q2, q3; `mt5-cd7-tl` q1, q2, q3; `mt5-cd7-vd` q1, q2, q3; `mt5-cd8-qs` q1, q2, q3; `mt5-cd8-th` q1, q2, q3; `mt5-cd8-tl` q1, q2, q3; `mt5-cd8-vd` q1, q2, q3.

### Nhẹ

| id | Đã sửa |
|---|---|
| `toan5-b15-q1`, `-q2` | dam² → dm²; `exp` bỏ hm² |
| `toan5-b38-q5` | `exp` không nối dấu bằng sai |
| `toan5-b27-q3` | “Hình tròn”, “chu vi hình tròn” |
| `toan5-b37-q1` | Dùng “gấp 1 000 000 lần” |
| `toan5-b73-q4` | 36 km/h = 10 m/s |
| 22 câu km/giờ (bài 59–62, 73, 75) | Thống nhất km/h |
| `toan5-b42-q2` | “xoá” |
| `toan5-b28-q1` đến `-q4` | “com pa”, “ê ke” |
| `tv5-t1-b3-q1` | Thêm “để hỏi” |
| `tv5-t1-b7-q3`, `tv5-t2-ontap-gk2-q5` | Đổi nhân vật (Minh, Nam), đáp án “Cậu ấy” |
| `tv5-t2-b19-q3` | “Lời nói của anh hơi nặng…” |
| `tv5-t2-b26-q2`, `tv5-t1-b16-q1` | “Xa-xa-ki Xa-đa-cô”, “Mỹ”, “Châu Mỹ” |
| `tv5-t2-b25-q1` | Đề loại trừ tên đọc theo âm Hán Việt; `exp` nêu ngoại lệ |
| `tv5-t1-b25-q3` | Câu điệp ngữ tự viết, bỏ câu thơ ghép |
| `tv5-t2-b4-q4` | “Lễ phép với thầy cô, đoàn kết và giúp đỡ bạn bè” |
| `mt5-cd2-qs-q2` | “đắp nổi hoặc khoét lõm trên một mặt phẳng” |
| `tv5-t1-b11-q3`, `tv5-t1-ontap-gk1-q2` | Đổi lời đề để không trùng `tv5-t1-b9-q2` |

### Đề thi thử
- `tv-gk1-b`: thay `tv5-t1-b9-q2` bằng `tv5-t1-b1-q2` (cùng NB, cùng phạm vi); `levelCounts` giữ nguyên.
- `mt-gk2-a`: `scope` ghi đúng 18 câu và 2 câu ôn.
- Mức trùng câu giữa các đề, gồm `mt-ck1-b`, đã ghi vào README.

### Chưa sửa, chờ giáo viên
- `toan5-b24-q4`, `toan5-b75-q3` (dạng “Tìm x”).
- Mức NB/TH/VD (mục 3.2), `roundingRule`, và các mục trong phần 7.

## 9. Soát lần hai (2026-12-25)

So bản hiện tại với bản trước khi sửa. Chỉ đọc, không sửa dữ liệu.

### Đã kiểm

| Nhóm | Số câu | Kết quả |
|---|---|---|
| Đổi đề, phương án hoặc `exp` | 324 (Toán 36, Tiếng Việt 204, Mĩ thuật 84) | Bỏ `ans`, tự chọn đáp án rồi mới so: khớp 324/324. Đã đọc cả 4 phương án và `exp` của từng câu |
| Chỉ đổi thứ tự phương án | 325 (Toán 252, Tiếng Việt 61, Mĩ thuật 12) | Script: nội dung đáp án đúng giữ nguyên 325/325 |
| Không đổi | 90 (Toán 87, Tiếng Việt 3) | `ans` giữ nguyên 90/90 |

- Trong 324 câu, khoảng 10 câu không hoàn toàn "mù" vì mục 8 đã nêu sẵn đáp án (ví dụ `toan5-b16-q2`, `toan5-b57-q3`, `tv5-t2-b7-q3`).
- Không thấy phương án nhiễu nào cũng đúng, không thấy lỗi chính tả trong các câu đã đổi. Không `exp` nào còn nhắc phương án cũ hoặc gọi theo chữ cái.
- Toán: không còn hai phương án bằng giá trị, trừ `toan5-b3-q3` là chủ ý (hỏi phân số tối giản).

### Lỗi cũ

- Nghiêm trọng `toan5-b16-q2`: đã hết.
- Trung bình: `toan5-b16-q1`, `toan5-b57-q3`, `toan5-b1-q3`, `tv5-t1-b31-q4`, `tv5-t1-ontap-ck1-q4`, `tv5-t1-ontap-ck1-q5`, `tv5-t2-b7-q3` đều đã hết.
- Đoán theo độ dài: đã hết. Đáp án là phương án dài nhất ở 39/268 câu Tiếng Việt, 22/96 câu Mĩ thuật; cao nhất `mt-cn-b` 7/20. Vị trí A 185, B 185, C 185, D 184; không quá 3 đáp án giống nhau liền nhau trong một đề.

### 24 đề

Đạt cả 24: đủ số câu, `totalQuestions` và `levelCounts` khớp, id tồn tại và không trùng, đúng môn, đúng phạm vi. So với bản cũ chỉ có hai thay đổi:
- `tv-gk1-b`: `tv5-t1-b9-q2` thay bằng `tv5-t1-b1-q2` (NB, trong phạm vi, không trùng câu nào trong đề). Đạt.
- `mt-gk2-a`: `scope` ghi 18 câu và 2 câu ôn, đúng thực tế. Đạt.

### Còn lại, đều mức Nhẹ (phụ trách: curriculum-analyst)

| Vị trí | Vấn đề | Cách sửa |
|---|---|---|
| `tv-ck1-b`: `tv5-t1-b28-q1` và `-q3` | Đề của q3 ("Dân ca quan họ Bắc Ninh được UNESCO…") để lộ đáp án "Bắc Ninh" của q1. Có từ bản cũ, lần một chưa phát hiện | Đề q3 bỏ hai chữ "Bắc Ninh": "Dân ca quan họ được UNESCO ghi danh là gì?" |
| `tv-gk1-a`: `tv5-t1-b5-q3` và `tv5-t1-b7-q3` | Sau khi sửa, hai câu gần như một: cùng hỏi thay tên thứ hai, cùng đáp án "cậu ấy" | Đổi `b7-q3`. Đề: "Trong câu Lan nói với Minh: “Cậu cho tớ mượn quyển sách nhé!”, từ “tớ” chỉ ai?" Phương án: Lan (đúng) / Minh / quyển sách / cả Lan và Minh. `exp`: "“Tớ” là đại từ người nói dùng để tự xưng; người nói ở đây là Lan." |
| `tv5-t1-b19-q2` | Đáp án ghi "loại từ", `exp` và `tv5-t1-b1-q2` ghi "từ loại" | "Từ cần tra, từ loại, nghĩa của từ và ví dụ" |
| Phương án nhiễu Mĩ thuật | Vẫn loại trừ được một phần nhờ giọng văn: 19/96 câu có phương án nhiễu về giá tiền, mua bán; nhiều phương án có "không", "chỉ", "thật", "càng". Nếu loại các phương án chứa nhóm từ này rồi đoán, điểm kì vọng khoảng 40% (bản cũ 45%, đoán mò 25%), theo đề từ 3,6 đến 4,5 điểm; Tiếng Việt khoảng 30%. Danh sách từ do QA chọn sau khi đã đọc câu hỏi, nên con số chỉ để tham khảo | Không chặn phát hành. Khi bổ sung câu Mĩ thuật, dùng phương án nhiễu là khái niệm mĩ thuật gần nghĩa thay cho giá tiền, nơi bán. Ưu tiên `mt5-cd4-tl-q1` ("Bài hát em đang tập") và `mt5-cd2-vd-q1` ("Nước, dầu ăn, cát ướt") |

### Chưa kiểm

- Mục 7 giữ nguyên. Lần hai chỉ mở thêm 4 trang SGK (Tiếng Việt tập một tr. 91, 92, 99, 100).
- Các mục "Chưa sửa, chờ giáo viên" ở mục 8 vẫn chờ. Tiếng Việt và Mĩ thuật vẫn chưa có giáo viên duyệt.
- Không chạy test, build hay app theo yêu cầu của lần soát này.
