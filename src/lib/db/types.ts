/**
 * Kiểu dữ liệu lưu trên máy (IndexedDB). Cũng là định dạng trong file sao lưu.
 * Đổi cấu trúc → tăng SCHEMA_VERSION và viết bước nâng cấp (Dexie version + migrateBackup).
 */

export const SCHEMA_VERSION = 10; // 10 = thêm sổ liên lạc phụ huynh (parentContacts); 9 = bỏ phiếu bàn giao (bảng handovers) và hạn bàn giao (handoverDeadline) theo yêu cầu giáo viên: app chỉ dành cho tiểu học; 8 = thêm trắc nghiệm và đề thi thử (quizzes, quizAssignments, quizAttempts); 7 = thêm phiếu bàn giao lên lớp 6 (handovers) + hạn bàn giao (handoverDeadline) trong Cài đặt; 6 = thêm thư viện học liệu (resources), bài tập (assignments, submissions), giáo án có resourceIds, tệp học liệu lưu riêng (resourceFiles, KHÔNG nằm trong sao lưu); 5 = lịch dạy theo tuần: tiết có fromWeek/toWeek (lặp hằng tuần), classId tuỳ chọn (họp, việc khác); 2 = thêm bảng giáo án (lessonPlans); 3 = thêm ghi chép chủ nhiệm (homeroomNotes) + tên trường/phòng GD&ĐT trong Cài đặt; 4 = thêm Sổ theo dõi kết quả (results, exemptions) + môn × kỳ dùng đề chung của Sở trong Cài đặt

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
  /** Tên trường, ví dụ "Trường Tiểu học Sao Mai" (in ở đầu tờ giáo án, Sổ chủ nhiệm, báo cáo). Thiếu = in chỗ trống để điền tay. */
  schoolName?: string;
  /** Cơ quan quản lý, ví dụ "Phòng GD&ĐT Quận 1". */
  districtOffice?: string;
  /** Môn × kỳ dùng đề chung của Sở do giáo viên đánh dấu, dạng "toan:ck1". Thiếu = chưa đánh dấu môn nào. */
  commonExamKeys?: string[];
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
  isSample?: boolean;
}

/**
 * Một tiết trong lịch dạy. Hiệu lực từ tuần `fromWeek` đến hết tuần `toWeek` (thiếu = lặp hằng tuần đến hết năm học).
 * Tiết "chỉ một tuần" có fromWeek = toWeek. Thời khoá biểu mẫu cũ (trước M6) coi như fromWeek = 1, lặp hằng tuần.
 */
export interface ScheduleSlot {
  id: string;
  /** Lớp. Thiếu = việc không thuộc lớp nào (họp, việc khác) */
  classId?: string;
  weekday: number; // 1 = Thứ Hai … 5 = Thứ Sáu
  period: number; // 1..7
  subjectId: string; // id môn trong cấu hình đánh giá, hoặc "viec-khac" (họp, việc khác)
  room?: string;
  /** Ghi chú ngắn, ví dụ "Chào cờ", "Sinh hoạt lớp"; với "viec-khac" là tên việc */
  note?: string;
  /** Tuần học đầu tiên (1..) có tiết này */
  fromWeek: number;
  /** Tuần học cuối cùng (gồm). Thiếu = lặp hằng tuần đến hết năm học */
  toWeek?: number;
  isSample?: boolean;
}

export interface CommentRecord {
  id: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  text: string;
  createdAt: string;
  isSample?: boolean;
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
  /** Học liệu (thư viện) đã gắn vào giáo án. Thiếu = chưa gắn. */
  resourceIds?: string[];
  status: LessonPlanStatus;
  taughtAt?: string; // ISO datetime
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export type HomeroomNoteKind = "meeting" | "incident" | "other";

/** Ghi chép công tác chủ nhiệm (họp phụ huynh, sự việc, khác). In vào Sổ chủ nhiệm. */
export interface HomeroomNoteRecord {
  id: string; // "hn-…"
  classId: string;
  date: string; // YYYY-MM-DD
  kind: HomeroomNoteKind;
  /** Học sinh liên quan (không bắt buộc) */
  studentId?: string;
  text: string;
  createdAt: string;
  isSample?: boolean;
}

export type ParentContactMethod = "call" | "zalo" | "meeting" | "other";

/** Việc cần theo dõi sau một lần trao đổi. */
export interface ParentFollowUp {
  /** Ngày hẹn, YYYY-MM-DD. Thiếu = chưa hẹn ngày. */
  dueDate?: string;
  /** Ngày giáo viên đánh dấu đã xong, YYYY-MM-DD. Thiếu = còn phải theo dõi. */
  doneAt?: string;
}

/**
 * Một lần giáo viên trao đổi với phụ huynh của MỘT học sinh (giáo viên tự ghi lại, app không gửi/nhận tin).
 * Để riêng, không gộp vào HomeroomNoteRecord vì Sổ chủ nhiệm in các ghi chép đó.
 */
export interface ParentContactRecord {
  id: string; // "tl-…"
  classId: string;
  studentId: string;
  date: string; // YYYY-MM-DD
  method: ParentContactMethod;
  text: string;
  /** Có = giáo viên đánh dấu "Cần theo dõi" */
  followUp?: ParentFollowUp;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

/** Kết quả một môn của một học sinh trong một kỳ. Mọi trường đều không bắt buộc. */
export interface SubjectResult {
  /** Mã mức (T/H/C theo cấu hình đánh giá) */
  level?: string;
  /** Điểm kiểm tra định kỳ, số nguyên 0–10 (theo cấu hình), chỉ ở kỳ/môn có KTĐK */
  score?: number;
  comment?: string;
}

/**
 * Kết quả đánh giá của MỘT học sinh trong MỘT kỳ (id = `${studentId}_${periodId}`).
 * Không bao giờ chứa điểm trung bình hay thứ hạng (QĐ 16).
 */
export interface ResultRecord {
  id: string;
  classId: string;
  studentId: string;
  periodId: string; // "gk1" | "ck1" | "gk2" | "cn" (cấu hình đánh giá)
  /** id môn → kết quả */
  subjects: Record<string, SubjectResult>;
  /** Phẩm chất: tên phẩm chất → mã mức (T/Đ/C) */
  qualities: Record<string, string>;
  /** Năng lực chung + đặc thù: tên năng lực → mã mức */
  competencies: Record<string, string>;
  /** Hoàn thành chương trình tiểu học (chỉ kỳ cuối năm). Thiếu = giáo viên chưa chọn. */
  completion?: "yes" | "no";
  completionNote?: string;
  updatedAt: string;
  isSample?: boolean;
}

/** Học sinh được miễn một môn (kế hoạch giáo dục cá nhân): áp dụng cho mọi kỳ. id = `${studentId}_${subjectId}`. */
export interface ExemptionRecord {
  id: string;
  classId: string;
  studentId: string;
  subjectId: string;
  note?: string;
  createdAt: string;
  isSample?: boolean;
}

export type ResourceSource = "link" | "file" | "note";

/** Thông tin tệp đính kèm (nội dung tệp lưu riêng ở bảng resourceFiles, không nằm trong file sao lưu). */
export interface ResourceFileMeta {
  name: string;
  size: number; // byte
  mime: string;
}

/** Một học liệu trong thư viện của giáo viên: link, ghi chú hoặc tệp nhỏ lưu trên máy. */
export interface ResourceRecord {
  id: string; // "hl-…"
  title: string;
  kind: string; // id trong RESOURCE_KINDS
  source: ResourceSource;
  /** source = link: đường link http(s) */
  url?: string;
  /** source = note: nội dung ghi chú (văn bản thuần) */
  note?: string;
  /** source = file */
  file?: ResourceFileMeta;
  /** id môn trong cấu hình đánh giá, hoặc "khac" */
  subjectId: string;
  week?: number;
  /** Bài trong dữ liệu chương trình (không bắt buộc) */
  lessonId?: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

/** Nội dung tệp học liệu (id = id học liệu). Lưu riêng, không nằm trong sao lưu JSON. */
export interface ResourceFileRecord {
  id: string;
  name: string;
  mime: string;
  size: number;
  data: ArrayBuffer;
}

export type HomeworkLevelCode = "tot" | "dat" | "luyen";
export type AssignmentStatus = "draft" | "assigned";

/** Bài tập giáo viên giao cho lớp. Học sinh không làm bài trên app: đây là việc của giáo viên (giao, thu, chấm). */
export interface AssignmentRecord {
  id: string; // "bt-…"
  classId: string;
  title: string;
  subjectId: string;
  description?: string;
  status: AssignmentStatus;
  /** Ngày giao, YYYY-MM-DD */
  assignedAt: string;
  /** Hạn thu, YYYY-MM-DD */
  dueDate: string;
  /** Giáo viên đã thu bài sớm (trước hạn) */
  collectedAt?: string;
  /** Giáo viên đánh dấu đã chấm xong */
  doneAt?: string;
  /** Giáo án nguồn (nếu giao từ giáo án) và tên bài lúc giao, để vẫn hiện khi giáo án bị xoá */
  lessonPlanId?: string;
  lessonTitle?: string;
  /** Học liệu đính kèm (phiếu) */
  resourceId?: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

/**
 * Kết quả chấm của MỘT học sinh cho MỘT bài tập (id = `${assignmentId}_${studentId}`).
 * Chỉ có mức (Tốt/Đạt/Luyện thêm) và nhận xét ngắn, không điểm số, không thứ hạng.
 */
export interface SubmissionRecord {
  id: string;
  assignmentId: string;
  classId: string;
  studentId: string;
  level?: HomeworkLevelCode;
  comment?: string;
  notSubmitted?: boolean;
  updatedAt: string;
  isSample?: boolean;
}


export type QuizChoice = "A" | "B" | "C" | "D";
export type QuizSourceKind = "quiz" | "exam";

/** Bài trắc nghiệm giáo viên tạo từ ngân hàng câu hỏi (id "qz-…"). Chỉ lưu mã câu hỏi, không chép nội dung câu. */
export interface QuizRecord {
  id: string;
  title: string;
  /** id môn trong cấu hình đánh giá (toan, tieng-viet, mi-thuat) */
  subjectId: string;
  /** Các bài/hoạt động trong chương trình đã chọn lúc tạo (để mở lại màn tạo bài) */
  lessonIds: string[];
  /** Mã câu hỏi trong ngân hàng, theo thứ tự hiện ra */
  questionIds: string[];
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

/** Một lần giao bài trắc nghiệm hoặc đề thi thử cho một lớp (id "gb-…"). Giữ bản chụp danh sách câu để đổi đề sau này không làm lệch kết quả đã có. */
export interface QuizAssignmentRecord {
  id: string;
  classId: string;
  sourceKind: QuizSourceKind;
  /** Mã bài trắc nghiệm (qz-…) hoặc mã đề thi thử (ví dụ toan-gk1-a) */
  sourceId: string;
  title: string;
  subjectId: string;
  /** true: không quy ra điểm, chỉ hiện tỉ lệ đúng (ví dụ Mĩ thuật) */
  practiceOnly: boolean;
  questionIds: string[];
  /** Thời lượng gợi ý (phút) khi là đề thi thử */
  durationMinutes?: number;
  assignedAt: string; // YYYY-MM-DD
  dueDate?: string; // YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

/**
 * Bài làm đã nộp của MỘT học sinh cho MỘT lần giao (id = `${assignmentId}_${studentId}`). Làm lại thì ghi đè.
 * Không có thứ hạng; điểm quy từ correct/total theo cấu hình lúc hiển thị.
 */
export interface QuizAttemptRecord {
  id: string;
  assignmentId: string;
  classId: string;
  studentId: string;
  /** mã câu → lựa chọn; câu bỏ trống không có khoá */
  answers: Record<string, QuizChoice>;
  correct: number;
  total: number;
  submittedAt: string;
  elapsedSeconds?: number;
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
  homeroomNotes: HomeroomNoteRecord[];
  results: ResultRecord[];
  exemptions: ExemptionRecord[];
  resources: ResourceRecord[];
  assignments: AssignmentRecord[];
  submissions: SubmissionRecord[];
  quizzes: QuizRecord[];
  quizAssignments: QuizAssignmentRecord[];
  quizAttempts: QuizAttemptRecord[];
  parentContacts: ParentContactRecord[];
}

export function fullNameOf(s: Pick<StudentRecord, "familyName" | "middleName" | "givenName">): string {
  return [s.familyName, s.middleName, s.givenName].filter(Boolean).join(" ");
}
