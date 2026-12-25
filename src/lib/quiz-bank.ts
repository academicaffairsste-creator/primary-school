/**
 * Ngân hàng câu hỏi trắc nghiệm (739 câu, nạp từ src/data/quiz/question-bank.json). Tệp lớn (~270 KB):
 * chỉ import ở các trang trắc nghiệm để không làm nặng các trang khác.
 * Nội dung câu hỏi KHÔNG được sửa trong code; sai sót ghi vào dev-log để curriculum-analyst xử lý.
 */
import bank from "@/data/quiz/question-bank.json";
import { lessonsOfSubject, type CurriculumLesson } from "./curriculum";
import { getExam } from "./quiz-exams";
import type { QuizQuestion } from "./quiz-core";

export const QUESTIONS: readonly QuizQuestion[] = (bank as unknown as { questions: QuizQuestion[] }).questions;

const BY_ID = new Map(QUESTIONS.map((q) => [q.id, q]));

/** Đổi danh sách mã thành câu hỏi, bỏ mã không còn trong ngân hàng. */
export function questionsByIds(ids: readonly string[]): QuizQuestion[] {
  return ids.map((id) => BY_ID.get(id)).filter((q): q is QuizQuestion => q !== undefined);
}

/** Câu của các bài đã chọn (rỗng = cả môn), theo thứ tự trong ngân hàng. */
export function poolFor(subjectId: string, lessonIds: readonly string[]): QuizQuestion[] {
  const set = new Set(lessonIds);
  return QUESTIONS.filter((q) => q.sub === subjectId && (set.size === 0 || set.has(q.lesson)));
}

export interface LessonOption {
  lesson: CurriculumLesson;
  questionCount: number;
}

export interface TopicGroup {
  topicNumber: number;
  topicTitle: string;
  lessons: LessonOption[];
}

/** Bài/hoạt động của môn gom theo chủ đề, kèm số câu có trong ngân hàng (bài chưa có câu thì bỏ). */
export function lessonGroups(subjectId: string): TopicGroup[] {
  const counts = new Map<string, number>();
  for (const q of QUESTIONS) if (q.sub === subjectId) counts.set(q.lesson, (counts.get(q.lesson) ?? 0) + 1);
  const groups = new Map<number, TopicGroup>();
  for (const l of lessonsOfSubject(subjectId)) {
    const n = counts.get(l.id) ?? 0;
    if (n === 0) continue;
    const g = groups.get(l.topicNumber) ?? { topicNumber: l.topicNumber, topicTitle: l.topicTitle, lessons: [] };
    g.lessons.push({ lesson: l, questionCount: n });
    groups.set(l.topicNumber, g);
  }
  return [...groups.values()];
}

/** Câu của một đề thi thử, theo thứ tự trong đề. */
export function examQuestions(examId: string): QuizQuestion[] {
  const exam = getExam(examId);
  return exam ? questionsByIds(exam.questionIds) : [];
}

export const QUIZ_SUBJECTS = ["toan", "tieng-viet", "mi-thuat"] as const;
