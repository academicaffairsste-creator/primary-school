/**
 * Logic cấp ứng dụng của trắc nghiệm và đề thi thử: tạo bài, giao bài, tìm nguồn, lịch sử của học sinh.
 * Không import ngân hàng câu hỏi (tệp lớn); chỉ làm việc với mã câu và danh sách đề thi nhỏ.
 */
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { QUIZ } from "@/config/quiz";
import { activeStudents } from "./classroom";
import { isRealISODate } from "./date";
import type { AppData, QuizAssignmentRecord, QuizAttemptRecord, QuizRecord, StudentRecord } from "./db/types";
import { getExam, type MockExam } from "./quiz-exams";

/** Môn không có bài kiểm tra định kì bằng điểm (Mĩ thuật…) → chỉ luyện tập, không quy ra điểm. */
export function isPracticeOnlySubject(subjectId: string): boolean {
  const s = ACTIVE_ASSESSMENT_CONFIG.subjects.find((x) => x.id === subjectId);
  return !s || s.tests.length === 0;
}

export function attemptId(assignmentId: string, studentId: string): string {
  return `${assignmentId}_${studentId}`;
}

// ---------------------------------------------------------------------------
// Nguồn: bài trắc nghiệm đã tạo hoặc đề thi thử
// ---------------------------------------------------------------------------

export interface QuizSource {
  kind: "quiz" | "exam";
  id: string;
  title: string;
  subjectId: string;
  questionIds: string[];
  practiceOnly: boolean;
  durationMinutes?: number;
  /** Chỉ có ở đề thi thử */
  exam?: MockExam;
  quiz?: QuizRecord;
}

export function sourceOfExam(e: MockExam): QuizSource {
  return { kind: "exam", id: e.id, title: e.title, subjectId: e.subject, questionIds: [...e.questionIds], practiceOnly: e.practiceOnly, durationMinutes: e.durationMinutes, exam: e };
}

export function sourceOfQuiz(q: QuizRecord): QuizSource {
  return { kind: "quiz", id: q.id, title: q.title, subjectId: q.subjectId, questionIds: [...q.questionIds], practiceOnly: isPracticeOnlySubject(q.subjectId), quiz: q };
}

/** Tìm nguồn theo mã: "qz-…" là bài đã tạo, còn lại là mã đề thi thử. */
export function resolveSource(data: Pick<AppData, "quizzes">, id: string): QuizSource | null {
  const quiz = data.quizzes.find((q) => q.id === id);
  if (quiz) return sourceOfQuiz(quiz);
  const exam = getExam(id);
  return exam ? sourceOfExam(exam) : null;
}

/** Nguồn dựng lại từ một lần giao (dùng bản chụp, không phụ thuộc bài gốc còn hay mất). */
export function sourceOfAssignment(a: QuizAssignmentRecord): QuizSource {
  return { kind: a.sourceKind, id: a.sourceId, title: a.title, subjectId: a.subjectId, questionIds: a.questionIds, practiceOnly: a.practiceOnly, durationMinutes: a.durationMinutes };
}

// ---------------------------------------------------------------------------
// Tạo bài trắc nghiệm
// ---------------------------------------------------------------------------

export interface QuizForm {
  title: string;
  subjectId: string;
  lessonIds: string[];
  questionIds: string[];
}

export type QuizErrors = Partial<Record<"title" | "subjectId" | "questionIds", string>>;

export function validateQuizForm(f: QuizForm): QuizErrors {
  const e: QuizErrors = {};
  if (!f.title.trim()) e.title = "Nhập tên bài trắc nghiệm.";
  else if (f.title.trim().length > QUIZ.titleMaxLength) e.title = `Tên tối đa ${QUIZ.titleMaxLength} ký tự.`;
  if (!f.subjectId) e.subjectId = "Chọn môn.";
  if (f.questionIds.length < QUIZ.minCount) e.questionIds = "Chọn ít nhất 1 câu.";
  else if (f.questionIds.length > QUIZ.maxCount) e.questionIds = `Tối đa ${QUIZ.maxCount} câu mỗi bài.`;
  else if (new Set(f.questionIds).size !== f.questionIds.length) e.questionIds = "Có câu bị lặp.";
  return e;
}

export function buildQuiz(f: QuizForm, now: Date, id: string, existing?: QuizRecord): QuizRecord {
  const iso = now.toISOString();
  const q: QuizRecord = {
    id,
    title: f.title.trim(),
    subjectId: f.subjectId,
    lessonIds: [...f.lessonIds],
    questionIds: [...f.questionIds],
    createdAt: existing?.createdAt ?? iso,
    updatedAt: iso,
  };
  if (existing?.isSample) q.isSample = true;
  return q;
}

// ---------------------------------------------------------------------------
// Giao bài
// ---------------------------------------------------------------------------

export interface GiveForm {
  classId: string;
  dueDate: string; // rỗng = không đặt hạn
}

export type GiveErrors = Partial<Record<"classId" | "dueDate", string>>;

export function validateGiveForm(f: GiveForm, todayISO: string): GiveErrors {
  const e: GiveErrors = {};
  if (!f.classId) e.classId = "Chọn lớp.";
  if (f.dueDate) {
    if (!isRealISODate(f.dueDate)) e.dueDate = "Chọn ngày hợp lệ hoặc để trống.";
    else if (f.dueDate < todayISO) e.dueDate = "Hạn nộp không thể trước hôm nay.";
  }
  return e;
}

export function buildQuizAssignment(source: QuizSource, f: GiveForm, now: Date, todayISO: string, id: string): QuizAssignmentRecord {
  const iso = now.toISOString();
  const a: QuizAssignmentRecord = {
    id,
    classId: f.classId,
    sourceKind: source.kind,
    sourceId: source.id,
    title: source.title,
    subjectId: source.subjectId,
    practiceOnly: source.practiceOnly,
    questionIds: [...source.questionIds],
    assignedAt: todayISO,
    createdAt: iso,
    updatedAt: iso,
  };
  if (source.durationMinutes) a.durationMinutes = source.durationMinutes;
  if (f.dueDate) a.dueDate = f.dueDate;
  return a;
}

// ---------------------------------------------------------------------------
// Tổng hợp
// ---------------------------------------------------------------------------

export function attemptsOf(data: Pick<AppData, "quizAttempts">, assignmentId: string): QuizAttemptRecord[] {
  return data.quizAttempts.filter((a) => a.assignmentId === assignmentId);
}

/** Lịch sử bài đã làm của một học sinh, mới nộp trước. Kèm lần giao (có thể đã bị xoá → bỏ). */
export function historyOfStudent(data: Pick<AppData, "quizAttempts" | "quizAssignments">, studentId: string): { attempt: QuizAttemptRecord; assignment: QuizAssignmentRecord }[] {
  const byId = new Map(data.quizAssignments.map((a) => [a.id, a]));
  return data.quizAttempts
    .filter((t) => t.studentId === studentId)
    .map((attempt) => ({ attempt, assignment: byId.get(attempt.assignmentId) }))
    .filter((r): r is { attempt: QuizAttemptRecord; assignment: QuizAssignmentRecord } => r.assignment !== undefined)
    .sort((a, b) => b.attempt.submittedAt.localeCompare(a.attempt.submittedAt));
}

export interface AssignmentOverview {
  assignment: QuizAssignmentRecord;
  /** Số em đang học trong lớp */
  total: number;
  done: number;
}

export function overviewOf(data: Pick<AppData, "students" | "quizAttempts">, a: QuizAssignmentRecord): AssignmentOverview {
  const students = activeStudents(data, a.classId);
  const ids = new Set(students.map((s) => s.id));
  const done = new Set(attemptsOf(data, a.id).filter((t) => ids.has(t.studentId)).map((t) => t.studentId)).size;
  return { assignment: a, total: students.length, done };
}

/** Bài làm khi bắt đầu: chỉ cho em đang học trong đúng lớp được giao. */
export function canTakeQuiz(a: QuizAssignmentRecord, s: Pick<StudentRecord, "classId" | "leftAt">): boolean {
  return s.classId === a.classId && !s.leftAt;
}

/** Bài còn mở: chưa tới hạn (hoặc không đặt hạn). Chỉ để gắn nhãn; không khoá làm bài. */
export function isPastDue(a: Pick<QuizAssignmentRecord, "dueDate">, todayISO: string): boolean {
  return !!a.dueDate && a.dueDate < todayISO;
}
