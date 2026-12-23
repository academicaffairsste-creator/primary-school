/**
 * Kiểu dữ liệu lưu trên máy (IndexedDB). Cũng là định dạng trong file sao lưu.
 * Đổi cấu trúc → tăng SCHEMA_VERSION và viết bước nâng cấp (Dexie version + migrateBackup).
 */

export const SCHEMA_VERSION = 2; // 2 = thêm bảng giáo án (lessonPlans)

/** P = vắng có phép, K = vắng không phép, M = đi muộn (vẫn tính CÓ MẶT). Không có trong records = có mặt đúng giờ. */
export type AttendanceMark = "P" | "K" | "M";
/** Vắng = P hoặc K (M không phải vắng). */
export type AbsenceMark = "P" | "K";
export type Gender = "nam" | "nu";
export type ClassRole = "homeroom" | "subject";
export type Semester = 1 | 2;

export interface MetaRecord {
  key: "app";
  schemaVersion: number;
  /** true khi dữ liệu hiện tại là dữ liệu mẫu hư cấu */
  isSample: boolean;
  createdAt: string; // ISO datetime
  seededAt?: string;
  lastBackupAt?: string;
}

export interface TeacherRecord {
  id: "me";
  honorific: "Cô" | "Thầy";
  /** Tên gọi hiển thị, ví dụ "Lan Anh" */
  displayName: string;
  fullName: string;
  email?: string;
  homeroomClassId?: string;
}

export interface SettingsRecord {
  key: "settings";
  schoolYear: string; // "2026-2027"
  semester: Semester;
  week1Start: string; // YYYY-MM-DD
  /** Giờ bắt đầu từng tiết, chỉ số 0 = tiết 1 */
  periodTimes: string[];
  periodMinutes: number;
  concernAbsenceThreshold: number;
  /** Sĩ số tối đa/lớp. Thiếu (file sao lưu cũ) → dùng SCHOOL_RULES.maxClassSize (35). */
  maxClassSize?: number;
}

export interface ClassRecord {
  id: string; // "5a"
  name: string; // "5A"
  grade: number;
  schoolYear: string;
  role: ClassRole;
  /** Môn dạy khi role = subject (id trong cấu hình đánh giá) */
  subjectId?: string;
  room?: string;
  isSample?: boolean;
}

export interface Guardian {
  name: string;
  relation: "Mẹ" | "Bố" | "Ông" | "Bà" | "Khác";
  phone?: string;
  zalo?: string;
}

export interface StudentRecord {
  id: string; // "5a-001"
  classId: string;
  code: string; // "5A-001"
  order: number; // STT
  familyName: string; // "Nguyễn"
  middleName: string; // "Minh"
  givenName: string; // "Khang"
  dob?: string; // YYYY-MM-DD
  gender?: Gender;
  group?: number; // Tổ 1–4
  tags: string[];
  flagged: boolean;
  flagReason?: string;
  guardian?: Guardian;
  isSample?: boolean;
  /** Ngày vào lớp (YYYY-MM-DD). Thiếu = học từ đầu năm. Điểm danh chỉ tính từ ngày này. */
  joinedAt?: string;
  /** true nếu chuyển đến giữa năm */
  transferredIn?: boolean;
  /** Trường cũ (khi chuyển đến) */
  fromSchool?: string;
  /** Ngày chuyển đi (YYYY-MM-DD). Có giá trị = đã chuyển đi: ẩn khỏi lớp đang học, giữ hồ sơ. Từ ngày này không điểm danh. */
  leftAt?: string;
  /** Trường chuyển đến */
  toSchool?: string;
  leaveNote?: string;
}

export interface AttendanceRecord {
  id: string; // `${classId}_${date}`
  classId: string;
  date: string; // YYYY-MM-DD
  /** Chỉ ghi em vắng (P/K) hoặc đi muộn (M). Em không có trong đây = có mặt đúng giờ. */
  records: Record<string, AttendanceMark>;
  reasons?: Record<string, string>;
  savedAt: string; // ISO datetime
}

export interface ScheduleSlot {
  id: string;
  classId: string;
  weekday: number; // 1 = Thứ Hai … 5 = Thứ Sáu
  period: number; // 1..7
  subjectId: string; // id môn trong cấu hình đánh giá
  room?: string;
  /** Ghi chú ngắn, ví dụ "Chào cờ", "Sinh hoạt lớp" */
  note?: string;
}

export interface CommentRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  text: string;
  createdAt: string;
}

export type LessonPlanStatus = "draft" | "taught";

/** Một hoạt động trong phần III của kế hoạch bài dạy. */
export interface LessonActivity {
  id: string;
  name: string;
  minutes: number;
  description: string;
}

/** Tiết trong thời khoá biểu mà một tiết của bài được gắn vào (ngày suy ra từ tuần + thứ). */
export interface PlanSlotRef {
  weekday: number; // 1..5
  period: number; // 1..
}

/** Nội dung soạn cho MỘT tiết của bài. Văn bản do giáo viên tự viết. */
export interface LessonPeriodPlan {
  /** Yêu cầu cần đạt: mỗi dòng một ý */
  objectives: string;
  materialsTeacher: string;
  materialsStudent: string;
  activities: LessonActivity[];
  /** IV. Điều chỉnh sau bài dạy */
  reflection: string;
  slot?: PlanSlotRef;
}

/** Một giáo án = một bài của một lớp, gồm 1..n tiết. */
export interface LessonPlanRecord {
  id: string; // "lp-…"
  classId: string;
  /** id môn trong cấu hình đánh giá ("toan", "tieng-viet", "mi-thuat", "khoa-hoc"…) */
  subjectId: string;
  /** id bài trong dữ liệu chương trình (curriculum). Thiếu = bài GV tự nhập. */
  lessonId?: string;
  title: string;
  week: number;
  periods: LessonPeriodPlan[];
  status: LessonPlanStatus;
  taughtAt?: string; // ISO datetime
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

/** Toàn bộ dữ liệu của app (để đọc 1 lần cho Dashboard và để sao lưu). */
export interface AppData {
  meta: MetaRecord | null;
  teacher: TeacherRecord | null;
  settings: SettingsRecord | null;
  classes: ClassRecord[];
  students: StudentRecord[];
  attendance: AttendanceRecord[];
  schedule: ScheduleSlot[];
  comments: CommentRecord[];
  lessonPlans: LessonPlanRecord[];
}

export function fullNameOf(s: Pick<StudentRecord, "familyName" | "middleName" | "givenName">): string {
  return [s.familyName, s.middleName, s.givenName].filter(Boolean).join(" ");
}
