/** Đề thi thử (24 đề) — dữ liệu nhỏ, an toàn để import ở nhiều nơi (tìm kiếm, danh sách). Câu hỏi nằm ở quiz-bank.ts. */
import mockExams from "@/data/quiz/mock-exams.json";
import { EXAM_PERIOD_ORDER } from "@/config/quiz";

export interface MockExam {
  id: string;
  subject: string;
  periodId: string;
  title: string;
  durationMinutes: number;
  practiceOnly: boolean;
  scope: string;
  totalQuestions: number;
  levelCounts: Record<string, number>;
  questionIds: string[];
}

export const EXAMS: readonly MockExam[] = (mockExams as unknown as { exams: MockExam[] }).exams;
export const EXAM_PERIOD_LABEL: Record<string, string> = (mockExams as unknown as { periods: Record<string, string> }).periods;

export function getExam(id: string): MockExam | undefined {
  return EXAMS.find((e) => e.id === id);
}

export function listExams(filter: { subject?: string; periodId?: string } = {}): MockExam[] {
  const order = (p: string) => EXAM_PERIOD_ORDER.indexOf(p as (typeof EXAM_PERIOD_ORDER)[number]);
  return EXAMS.filter((e) => (!filter.subject || e.subject === filter.subject) && (!filter.periodId || e.periodId === filter.periodId)).sort(
    (a, b) => a.subject.localeCompare(b.subject) || order(a.periodId) - order(b.periodId) || a.id.localeCompare(b.id),
  );
}

/** Các môn có đề, theo thứ tự xuất hiện. */
export function examSubjects(): string[] {
  return [...new Set(EXAMS.map((e) => e.subject))];
}
