/**
 * Logic thuần của Bài tập (M7): phân loại tab, tiến độ chấm, kiểm tra biểu mẫu, cập nhật kết quả chấm.
 * Học sinh không làm bài trên app. Chỉ mức Tốt/Đạt/Luyện thêm + nhận xét ngắn: không điểm số, không xếp hạng (QĐ 16).
 */
import { HOMEWORK_LEVEL_CODES, HOMEWORK_LIMITS } from "@/config/homework";
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { activeStudents } from "./classroom";
import { addDays, isRealISODate, parseISODate, toISODate } from "./date";
import type { AppData, AssignmentRecord, AssignmentStatus, ClassRecord, HomeworkLevelCode, StudentRecord, SubmissionRecord } from "./db/types";

export type HomeworkBucket = "draft" | "need" | "given" | "done";

/**
 * Tab của một bài: Nháp / Đã giao (chưa đến hạn thu) / Cần chấm (đến hạn hoặc đã thu sớm) / Đã chấm.
 * Đến hạn thu → "Cần chấm", không có chữ "quá hạn" hay màu đỏ.
 */
export function assignmentBucket(a: Pick<AssignmentRecord, "status" | "dueDate" | "collectedAt" | "doneAt">, todayISO: string): HomeworkBucket {
  if (a.status === "draft") return "draft";
  if (a.doneAt) return "done";
  if (a.collectedAt || a.dueDate <= todayISO) return "need";
  return "given";
}

export const submissionId = (assignmentId: string, studentId: string) => `${assignmentId}_${studentId}`;

/** Hạn thu mặc định = sau 2 ngày, bỏ qua Thứ Bảy/Chủ nhật. */
export function defaultDueDate(todayISO: string): string {
  let d = addDays(parseISODate(todayISO), 2);
  while (d.getDay() === 0 || d.getDay() === 6) d = addDays(d, 1);
  return toISODate(d);
}

// ---------------------------------------------------------------------------
// Chấm bài
// ---------------------------------------------------------------------------
export type SubmissionPatch = { type: "level"; level: HomeworkLevelCode | null } | { type: "comment"; text: string } | { type: "notSubmitted"; value: boolean };

export function isHomeworkLevel(v: unknown): v is HomeworkLevelCode {
  return typeof v === "string" && HOMEWORK_LEVEL_CODES.includes(v);
}

/** Bản ghi không còn thông tin nào → nên xoá, không để rác. */
export function isEmptySubmission(s: Pick<SubmissionRecord, "level" | "comment" | "notSubmitted">): boolean {
  return !s.level && !s.comment?.trim() && !s.notSubmitted;
}

export function emptySubmission(assignmentId: string, classId: string, studentId: string, nowISO: string): SubmissionRecord {
  return { id: submissionId(assignmentId, studentId), assignmentId, classId, studentId, updatedAt: nowISO };
}

/** Áp dụng một sửa đổi, trả bản ghi mới (có thể rỗng hoàn toàn → gọi `isEmptySubmission`). Ném lỗi nếu dữ liệu sai. */
export function applySubmissionPatch(base: SubmissionRecord, patch: SubmissionPatch, nowISO: string): SubmissionRecord {
  const next: SubmissionRecord = { ...base, updatedAt: nowISO };
  if (patch.type === "level") {
    if (patch.level === null) delete next.level;
    else if (isHomeworkLevel(patch.level)) next.level = patch.level;
    else throw new Error("Mức chấm không hợp lệ");
  } else if (patch.type === "comment") {
    const text = patch.text.trim();
    if (text.length > HOMEWORK_LIMITS.comment) throw new Error(`Nhận xét tối đa ${HOMEWORK_LIMITS.comment} ký tự`);
    if (text) next.comment = text;
    else delete next.comment;
  } else {
    if (patch.value) next.notSubmitted = true;
    else delete next.notSubmitted;
  }
  return next;
}

/** Em đã được chấm: có mức hoặc nhận xét và không ở trạng thái "Chưa nộp". */
export function isGraded(s: SubmissionRecord | undefined): boolean {
  return !!s && !s.notSubmitted && (!!s.level || !!s.comment?.trim());
}

export interface AssignmentProgress {
  /** Số em đang học trong lớp */
  total: number;
  notSubmitted: number;
  /** Số bài đã nộp = total - notSubmitted */
  submitted: number;
  graded: number;
  /** Còn phải chấm = submitted - graded */
  pending: number;
  /** 0–100: đã chấm / đã nộp */
  percent: number;
}

/** Tiến độ chấm. Em đã chuyển đi không tính. Kết quả của em không còn trong lớp bị bỏ qua. */
export function progressOf(students: StudentRecord[], submissions: SubmissionRecord[]): AssignmentProgress {
  const ids = new Set(students.map((s) => s.id));
  const by = new Map(submissions.filter((s) => ids.has(s.studentId)).map((s) => [s.studentId, s]));
  let notSubmitted = 0;
  let graded = 0;
  for (const st of students) {
    const sub = by.get(st.id);
    if (sub?.notSubmitted) notSubmitted++;
    else if (isGraded(sub)) graded++;
  }
  const total = students.length;
  const submitted = total - notSubmitted;
  return { total, notSubmitted, submitted, graded, pending: Math.max(0, submitted - graded), percent: submitted > 0 ? Math.round((graded / submitted) * 100) : 0 };
}

/** Mã học sinh còn chưa chấm (không "Chưa nộp", chưa có mức) để điền nhanh một mức. Không đụng em đã có mức. */
export function studentsToFill(students: StudentRecord[], submissions: SubmissionRecord[]): string[] {
  const by = new Map(submissions.map((s) => [s.studentId, s]));
  return students.filter((st) => {
    const sub = by.get(st.id);
    return !sub?.notSubmitted && !sub?.level;
  }).map((s) => s.id);
}

export function submissionsOf(data: Pick<AppData, "submissions">, assignmentId: string): SubmissionRecord[] {
  return data.submissions.filter((s) => s.assignmentId === assignmentId);
}

export function progressForAssignment(data: Pick<AppData, "students" | "submissions">, a: Pick<AssignmentRecord, "id" | "classId">): AssignmentProgress {
  return progressOf(activeStudents(data, a.classId), submissionsOf(data, a.id));
}

// ---------------------------------------------------------------------------
// Biểu mẫu
// ---------------------------------------------------------------------------
export interface AssignmentForm {
  title: string;
  classId: string;
  subjectId: string;
  description: string;
  assignedAt: string;
  dueDate: string;
  lessonPlanId: string;
  resourceId: string;
}

export type AssignmentErrors = Partial<Record<"title" | "classId" | "subjectId" | "assignedAt" | "dueDate" | "description", string>>;

export function validateAssignmentForm(f: AssignmentForm): AssignmentErrors {
  const e: AssignmentErrors = {};
  if (!f.title.trim()) e.title = "Nhập tên bài tập.";
  else if (f.title.trim().length > HOMEWORK_LIMITS.title) e.title = `Tên tối đa ${HOMEWORK_LIMITS.title} ký tự.`;
  if (!f.classId) e.classId = "Chọn lớp.";
  if (!f.subjectId) e.subjectId = "Chọn môn.";
  if (f.description.length > HOMEWORK_LIMITS.description) e.description = `Mô tả tối đa ${HOMEWORK_LIMITS.description} ký tự.`;
  if (!isRealISODate(f.assignedAt)) e.assignedAt = "Chọn ngày giao.";
  if (!isRealISODate(f.dueDate)) e.dueDate = "Chọn hạn thu.";
  else if (isRealISODate(f.assignedAt) && f.dueDate < f.assignedAt) e.dueDate = "Hạn thu không thể trước ngày giao.";
  return e;
}

export function buildAssignment(f: AssignmentForm, status: AssignmentStatus, now: Date, id: string, existing?: AssignmentRecord, lessonTitle?: string): AssignmentRecord {
  const iso = now.toISOString();
  const a: AssignmentRecord = {
    id,
    classId: f.classId,
    title: f.title.trim(),
    subjectId: f.subjectId,
    status,
    assignedAt: f.assignedAt,
    dueDate: f.dueDate,
    createdAt: existing?.createdAt ?? iso,
    updatedAt: iso,
  };
  if (f.description.trim()) a.description = f.description.trim();
  if (f.lessonPlanId) {
    a.lessonPlanId = f.lessonPlanId;
    if (lessonTitle) a.lessonTitle = lessonTitle;
  } else if (existing?.lessonTitle && !existing.lessonPlanId) {
    a.lessonTitle = existing.lessonTitle; // giáo án đã bị xoá: giữ tên bài đã ghi
  }
  if (f.resourceId) a.resourceId = f.resourceId;
  if (existing?.collectedAt && status === "assigned") a.collectedAt = existing.collectedAt;
  if (existing?.doneAt && status === "assigned") a.doneAt = existing.doneAt;
  if (existing?.isSample) a.isSample = true;
  return a;
}

export function formFromAssignment(a: AssignmentRecord): AssignmentForm {
  return {
    title: a.title,
    classId: a.classId,
    subjectId: a.subjectId,
    description: a.description ?? "",
    assignedAt: a.assignedAt,
    dueDate: a.dueDate,
    lessonPlanId: a.lessonPlanId ?? "",
    resourceId: a.resourceId ?? "",
  };
}

/** Môn chọn được cho lớp: lớp bộ môn chỉ môn của mình; lớp chủ nhiệm thì mọi môn trong cấu hình. */
export function subjectOptionsForClass(cls: Pick<ClassRecord, "role" | "subjectId"> | undefined): { id: string; name: string }[] {
  const all = ACTIVE_ASSESSMENT_CONFIG.subjects.map((s) => ({ id: s.id, name: s.name }));
  if (cls?.role === "subject" && cls.subjectId) return all.filter((s) => s.id === cls.subjectId);
  return all;
}

// ---------------------------------------------------------------------------
// Tổng hợp cho Trang chủ và danh sách
// ---------------------------------------------------------------------------
export interface HomeworkSummary {
  need: number;
  given: number;
  done: number;
  draft: number;
  /** Số bài còn phải chấm (cộng các bài "Cần chấm") */
  pendingStudents: number;
  /** Các bài "Cần chấm", mới giao trước */
  needList: { assignment: AssignmentRecord; progress: AssignmentProgress }[];
}

export function homeworkSummary(data: Pick<AppData, "assignments" | "students" | "submissions">, todayISO: string): HomeworkSummary {
  const out: HomeworkSummary = { need: 0, given: 0, done: 0, draft: 0, pendingStudents: 0, needList: [] };
  for (const a of data.assignments) {
    const b = assignmentBucket(a, todayISO);
    out[b]++;
    if (b === "need") {
      const progress = progressForAssignment(data, a);
      out.pendingStudents += progress.pending;
      out.needList.push({ assignment: a, progress });
    }
  }
  out.needList.sort((x, y) => y.assignment.assignedAt.localeCompare(x.assignment.assignedAt) || x.assignment.title.localeCompare(y.assignment.title, "vi"));
  return out;
}
