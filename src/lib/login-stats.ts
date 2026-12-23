/**
 * Số liệu hiện ở thanh kính đáy trang đăng nhập (QĐ 22).
 * Lấy từ cấu hình/dữ liệu thật, KHÔNG gõ số tay:
 * - sĩ số tối đa: SCHOOL_RULES.maxClassSize (Điều lệ trường);
 * - số bài/hoạt động: đếm từ JSON chương trình SGK lớp 5 (src/data/curriculum, curriculum-analyst lập).
 */
import { SCHOOL_RULES } from "@/config/school-rules";
import { countLessons } from "@/lib/curriculum";

export type LoginStatIcon = "users" | "calculator" | "book" | "palette";

export interface LoginStat {
  key: string;
  value: number;
  /** Nhãn ngắn dưới số */
  label: string;
  icon: LoginStatIcon;
}

export function buildLoginStats(): LoginStat[] {
  return [
    { key: "si-so", value: SCHOOL_RULES.maxClassSize, label: "HS tối đa mỗi lớp", icon: "users" },
    { key: "toan", value: countLessons("toan"), label: "bài Toán 5", icon: "calculator" },
    { key: "tieng-viet", value: countLessons("tieng-viet"), label: "bài Tiếng Việt 5", icon: "book" },
    { key: "mi-thuat", value: countLessons("mi-thuat"), label: "hoạt động Mĩ thuật 5", icon: "palette" },
  ];
}
