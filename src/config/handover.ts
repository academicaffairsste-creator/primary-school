/**
 * Cấu hình bàn giao học sinh lên lớp 6 (US-21, QĐ 19). Mọi con số/quy tắc nằm ở đây, sửa được.
 * Mẫu phiếu là mẫu ĐỀ XUẤT: thay bằng mẫu của Phòng/Sở khi có.
 */
import type { HandoverStatus } from "@/lib/db/types";

export const HANDOVER = {
  /** Lớp được bàn giao: khối 5 → lớp 6 */
  fromGrade: 5,
  /** Các môn có trong phiếu (id trong cấu hình đánh giá) */
  subjectIds: ["toan", "tieng-viet", "ngoai-ngu-1"],
  /** Tên môn hiển thị trong phiếu (Ngoại ngữ 1 = Tiếng Anh trong chương trình hiện hành) */
  subjectLabels: { toan: "Toán", "tieng-viet": "Tiếng Việt", "ngoai-ngu-1": "Tiếng Anh (Ngoại ngữ 1)" } as Record<string, string>,
  /** Nhắc trên Trang chủ khi còn không quá số ngày này tới hạn (chỉ khi giáo viên đã nhập hạn) */
  remindDaysBefore: 30,
  maxTextLength: 600,
  maxCommentLength: 200,
} as const;

export const HANDOVER_STATUS_LABEL: Record<HandoverStatus, string> = { todo: "Chưa soạn", doing: "Đang soạn", done: "Đã xong" };
export const HANDOVER_STATUS_ORDER: HandoverStatus[] = ["todo", "doing", "done"];
