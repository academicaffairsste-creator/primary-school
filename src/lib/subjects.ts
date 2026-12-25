/** Tên môn (từ cấu hình đánh giá) + màu theo môn trong lịch (03-design.md mục 8.1). */
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";

export function subjectName(subjectId: string): string {
  if (subjectId === "viec-khac") return "Họp, việc khác";
  return ACTIVE_ASSESSMENT_CONFIG.subjects.find((s) => s.id === subjectId)?.name ?? subjectId;
}

/** Tên ngắn cho lịch: HĐTN thay cho "Hoạt động trải nghiệm"... */
export function subjectShortName(subjectId: string): string {
  const short: Record<string, string> = { hdtn: "HĐTN", "ls-dl": "LS&ĐL", "tin-cn": "Tin học–CN", gdtc: "GDTC" };
  return short[subjectId] ?? subjectName(subjectId);
}

export function subjectTint(subjectId: string): string {
  switch (subjectId) {
    case "toan":
      return "bg-sky-200 text-sky-700";
    case "tieng-viet":
      return "bg-violet-50 text-violet-700";
    case "ngoai-ngu-1":
      return "bg-success-50 text-success-700";
    case "khoa-hoc":
    case "ls-dl":
    case "tin-cn":
      return "bg-teal-50 text-teal-700";
    case "am-nhac":
    case "mi-thuat":
    case "gdtc":
    case "dao-duc":
      return "bg-pink-50 text-pink-700";
    case "hdtn":
      return "bg-warning-50 text-warning-700";
    default:
      return "bg-danger-50 text-danger-700";
  }
}

/** Vạch màu bên trái ô tiết (cùng màu chấm môn). Màu chỉ là tín hiệu phụ: tên môn luôn ghi bằng chữ. */
export function subjectStripe(subjectId: string): string {
  switch (subjectId) {
    case "toan":
      return "border-l-sky-700";
    case "tieng-viet":
      return "border-l-violet-700";
    case "ngoai-ngu-1":
      return "border-l-success-700";
    case "khoa-hoc":
    case "ls-dl":
    case "tin-cn":
      return "border-l-teal-700";
    case "am-nhac":
    case "mi-thuat":
    case "gdtc":
    case "dao-duc":
      return "border-l-pink-700";
    case "hdtn":
      return "border-l-warning-700";
    default:
      return "border-l-danger-700";
  }
}

/** Chấm màu nhỏ trước tên môn (khớp màu ô tiết trong lịch). */
export function subjectDotClass(subjectId: string): string {
  switch (subjectId) {
    case "toan":
      return "bg-sky-fill";
    case "tieng-viet":
      return "bg-violet-fill";
    case "mi-thuat":
    case "am-nhac":
    case "gdtc":
    case "dao-duc":
      return "bg-pink-fill";
    case "khoa-hoc":
    case "ls-dl":
    case "tin-cn":
      return "bg-teal-fill";
    case "hdtn":
      return "bg-warning-fill";
    case "viec-khac":
      return "bg-danger-fill";
    default:
      return "bg-ink-fill";
  }
}

/** Danh sách môn cho ô "Môn khác" (mọi môn trong cấu hình đánh giá trừ 3 môn đã có dữ liệu SGK). */
export function otherSubjects(): { id: string; name: string }[] {
  return ACTIVE_ASSESSMENT_CONFIG.subjects.filter((s) => !["toan", "tieng-viet", "mi-thuat"].includes(s.id)).map((s) => ({ id: s.id, name: s.name }));
}
