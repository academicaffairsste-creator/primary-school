/**
 * Nội dung MẪU TĨNH cho các thẻ chưa có chức năng ở MVP (spec mục 5, design L20).
 * Giao diện gắn chip "Mẫu" khi hiển thị. Tên phụ huynh là hư cấu.
 */

export const SAMPLE_PARENT_MESSAGES = [
  { initials: "TH", name: "Chị Thu Hà", child: "Mẹ em Minh Khang", text: "Con bị sốt nhẹ, xin cho con nghỉ buổi chiều ạ.", time: "07:05", avatar: 1 },
  { initials: "QB", name: "Anh Quốc Bảo", child: "Bố em Gia Hân", text: "Cô cho em hỏi lịch kiểm tra cuối kỳ ạ.", time: "Hôm qua", avatar: 4 },
  { initials: "MP", name: "Chị Mai Phương", child: "Mẹ em Đức Anh", text: "Cảm ơn cô đã nhắc, tối nay cháu sẽ ôn lại bài.", time: "Hôm qua", avatar: 3 },
];

export const SAMPLE_HOMEWORK = [
  { title: "Phiếu Toán tuần 12", done: 28, total: 35 },
  { title: "Bài viết: Tả người thân", done: 19, total: 35 },
  { title: "Luyện đọc tuần 12", done: 32, total: 35 },
];

/** Tổng số bài chờ chấm (mẫu) = tổng phần còn lại của các bài trên. */
export const SAMPLE_PENDING_GRADING = SAMPLE_HOMEWORK.reduce((n, h) => n + (h.total - h.done), 0);

export const SAMPLE_GAME = {
  title: "Đố vui phân số",
  meta: "Toán 5 · 15 phút",
};

/**
 * Mẹo hôm nay. Theo khoản 2 Điều 22 Điều lệ trường (TT15/2026): không so sánh học sinh với nhau,
 * bảo mật kết quả học tập, nhận xét KHÔNG bắt buộc định kỳ → mẹo không thúc ép nhận xét hình thức,
 * không gợi ý xếp hạng/khen "top".
 */
export const SAMPLE_TIPS = [
  "Sao lưu dữ liệu vào cuối tuần và cất file ở nơi an toàn để không lo mất khi đổi máy.",
  "Trước khi chiếu màn hình lên lớp, kiểm tra để không lộ số điện thoại hay kết quả của học sinh.",
  "Khi cần trao đổi về một em, liên hệ riêng với phụ huynh thay vì nhắc trong nhóm chung của lớp.",
  "Dữ liệu chỉ nằm trên máy này. Khi dùng máy chung ở trường, nhớ đăng xuất sau khi dùng.",
];
