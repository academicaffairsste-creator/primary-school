/**
 * Mẫu tin nhắn gửi phụ huynh (tự soạn). Tách khỏi giao diện: thêm/sửa mẫu ở đây, không sửa component.
 * - `{khoá}` là chỗ trống. Khoá tự điền: {lop} lớp, {gv} "cô Lan Anh", {Gv} "Cô Lan Anh"; {em} là tên em giáo viên chọn.
 * - KHÔNG thêm khoá lấy điểm, mức đánh giá, nhận xét, ghi chú của học sinh: mẫu tin không bao giờ tự chèn các thông tin đó.
 * - `audience: "group"`: gửi chung cho lớp, không được có {em}. `"private"`: chuyện của một em, chỉ gửi phụ huynh em đó.
 */
export type TemplateAudience = "group" | "private";
export type TemplateFieldKind = "text" | "date" | "time";

export interface TemplateField {
  key: string;
  label: string;
  kind: TemplateFieldKind;
  /** Gợi ý trong ô nhập */
  example?: string;
}

export interface MessageTemplate {
  id: string;
  title: string;
  audience: TemplateAudience;
  fields: TemplateField[];
  body: string;
}

/** Khoá không cần giáo viên gõ (tự điền hoặc chọn từ danh sách lớp). */
export const AUTO_KEYS = { lop: "tên lớp", gv: "tên giáo viên", Gv: "tên giáo viên", em: "tên học sinh" } as const;

export const MESSAGE_TEMPLATES: MessageTemplate[] = [
  {
    id: "hop-phu-huynh",
    title: "Mời họp phụ huynh",
    audience: "group",
    fields: [
      { key: "ngay", label: "Ngày họp", kind: "date" },
      { key: "gio", label: "Giờ họp", kind: "time" },
      { key: "diadiem", label: "Địa điểm", kind: "text", example: "Phòng học lớp, tầng 2" },
      { key: "noidung", label: "Nội dung họp", kind: "text", example: "tình hình chung của lớp, kế hoạch học kỳ 2" },
    ],
    body: `Kính gửi quý phụ huynh lớp {lop},

{Gv} trân trọng kính mời quý phụ huynh tham dự buổi họp phụ huynh của lớp:
- Thời gian: {gio}, {ngay}
- Địa điểm: {diadiem}
- Nội dung: {noidung}

Phụ huynh nào không sắp xếp được, xin nhắn riêng để {gv} hẹn trao đổi vào lúc khác.

Trân trọng cảm ơn quý phụ huynh.
{Gv}`,
  },
  {
    id: "chuan-bi-do-dung",
    title: "Nhắc chuẩn bị đồ dùng",
    audience: "group",
    fields: [
      { key: "ngay", label: "Ngày cần dùng", kind: "date" },
      { key: "hoatdong", label: "Hoạt động của lớp", kind: "text", example: "tiết Mĩ thuật làm thiệp" },
      { key: "dodung", label: "Đồ dùng cần mang", kind: "text", example: "giấy màu, kéo đầu tròn, hồ dán" },
    ],
    body: `Kính gửi quý phụ huynh lớp {lop},

Lớp sẽ có {hoatdong} vào {ngay}. Nhờ quý phụ huynh nhắc và giúp các em chuẩn bị: {dodung}.

Gia đình nào khó chuẩn bị, xin nhắn riêng cho {gv} để được hỗ trợ.

Cảm ơn quý phụ huynh.
{Gv}`,
  },
  {
    id: "nghi-doi-lich",
    title: "Thông báo nghỉ, đổi lịch",
    audience: "group",
    fields: [
      { key: "ngay", label: "Ngày thay đổi", kind: "date" },
      { key: "thaydoi", label: "Thay đổi", kind: "text", example: "các em nghỉ học buổi chiều" },
      { key: "lydo", label: "Lý do", kind: "text", example: "nhà trường sửa hệ thống điện" },
      { key: "trolai", label: "Ngày học lại bình thường", kind: "date" },
    ],
    body: `Kính gửi quý phụ huynh lớp {lop},

{Gv} xin thông báo lịch học của lớp có thay đổi:
- Thời gian: {ngay}
- Thay đổi: {thaydoi}
- Lý do: {lydo}
- Các em học lại theo lịch bình thường từ {trolai}.

Nhờ quý phụ huynh sắp xếp việc đưa đón các em cho phù hợp.

Trân trọng cảm ơn quý phụ huynh.
{Gv}`,
  },
  {
    id: "cam-on-lop",
    title: "Cảm ơn phụ huynh cả lớp",
    audience: "group",
    fields: [{ key: "hoatdong", label: "Hoạt động vừa qua", kind: "text", example: "buổi trồng cây của lớp" }],
    body: `Kính gửi quý phụ huynh lớp {lop},

{Gv} xin chân thành cảm ơn quý phụ huynh đã cùng lớp chuẩn bị và tham gia {hoatdong}. Sự đồng hành của gia đình giúp các em có thêm một kỉ niệm đẹp ở trường.

Kính chúc quý phụ huynh và gia đình nhiều sức khoẻ.
{Gv}`,
  },
  {
    id: "hoi-tham-vang",
    title: "Hỏi thăm khi em vắng",
    audience: "private",
    fields: [{ key: "ngay", label: "Ngày em vắng", kind: "date" }],
    body: `Kính gửi phụ huynh em {em},

{Gv} thấy em nghỉ học vào {ngay}. Gia đình cho {gv} biết tình hình của em để {gv} yên tâm nhé. Nếu em cần nghỉ thêm, {gv} sẽ gửi bài để em xem lại khi đã khoẻ.

Chúc em và gia đình mạnh khoẻ.
{Gv}`,
  },
  {
    id: "moi-gap-rieng",
    title: "Mời gặp riêng",
    audience: "private",
    fields: [
      { key: "ngay", label: "Ngày gặp", kind: "date" },
      { key: "gio", label: "Giờ gặp", kind: "time" },
      { key: "diadiem", label: "Địa điểm", kind: "text", example: "Phòng giáo viên" },
    ],
    body: `Kính gửi phụ huynh em {em},

{Gv} mong được gặp gia đình để cùng trao đổi về việc học tập và sinh hoạt của em ở lớp:
- Thời gian: {gio}, {ngay}
- Địa điểm: {diadiem}

Nếu thời gian này chưa tiện, gia đình nhắn lại giúp {gv} một buổi khác phù hợp hơn.

Trân trọng cảm ơn gia đình.
{Gv}`,
  },
  {
    id: "nhac-con-thieu",
    title: "Nhắc giấy tờ, đồ dùng còn thiếu",
    audience: "private",
    fields: [
      { key: "conthieu", label: "Giấy tờ hoặc đồ dùng còn thiếu", kind: "text", example: "vở bài tập Tiếng Việt" },
      { key: "ngay", label: "Mang đến lớp trước ngày", kind: "date" },
    ],
    body: `Kính gửi phụ huynh em {em},

Hiện em còn thiếu {conthieu}. Nhờ gia đình giúp em chuẩn bị và mang đến lớp trước {ngay}.

Nếu gia đình cần hỗ trợ, xin nhắn lại cho {gv}. Cảm ơn gia đình.
{Gv}`,
  },
  {
    id: "cam-on-rieng",
    title: "Cảm ơn gia đình một em",
    audience: "private",
    fields: [{ key: "viec", label: "Điều muốn cảm ơn", kind: "text", example: "giúp lớp trang trí góc đọc sách" }],
    body: `Kính gửi phụ huynh em {em},

{Gv} xin chân thành cảm ơn gia đình đã {viec}. Sự quan tâm của gia đình là niềm động viên lớn với em và cả lớp.

Kính chúc gia đình nhiều sức khoẻ.
{Gv}`,
  },
];
