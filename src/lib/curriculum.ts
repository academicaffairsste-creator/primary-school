/**
 * Đọc dữ liệu chương trình SGK lớp 5 (do curriculum-analyst lập, copy từ _workspace/02-data).
 * M1 chỉ dùng để gợi ý tên bài theo tuần trong thẻ "Lịch dạy hôm nay". Giáo án/tiến độ làm ở M5.
 * Tuần của bài là ƯỚC LƯỢNG (weekEstimate), giao diện phải ghi rõ.
 */
import miThuat from "@/data/curriculum/curriculum-mi-thuat-5.json";
import tiengViet from "@/data/curriculum/curriculum-tieng-viet-5.json";
import toan from "@/data/curriculum/curriculum-toan-5.json";

export interface CurriculumLesson {
  id: string;
  /** Số bài in trong SGK. Một số mục (Ôn tập…) và Mĩ thuật không có số bài thật. */
  number: number | null;
  title: string;
  phase?: string;
  weekEstimate: number | null;
  topicTitle: string;
  topicNumber: number;
  /** "Toán 5 tập một" */
  book?: string;
  page?: number;
  pageEnd?: number;
  /** Yêu cầu cần đạt có trong dữ liệu (Toán/Tiếng Việt hiện còn rỗng, Mĩ thuật có sẵn) */
  objectives: string[];
  /** Các phần của bài (Tiếng Việt: Đọc, Luyện từ và câu, Viết…) */
  partTypes: string[];
  /** Số tiết ước lượng nếu dữ liệu có (Mĩ thuật) */
  periodsEstimate?: number;
}

interface RawLesson {
  id: string;
  number: number | null;
  title: string;
  phase?: string;
  weekEstimate?: number | null;
  objectives?: string[];
  source?: { book?: string; page?: number; pageEnd?: number };
  parts?: { type: string }[];
  periodsEstimate?: number;
}
interface RawTopic {
  number: number;
  title: string;
  lessons: RawLesson[];
}
interface RawCurriculum {
  subject: string;
  subjectSlug: string;
  topics: RawTopic[];
}

function flatten(c: RawCurriculum): CurriculumLesson[] {
  return c.topics.flatMap((t) =>
    t.lessons.map((l) => ({
      id: l.id,
      number: l.number,
      title: l.title,
      phase: l.phase,
      weekEstimate: l.weekEstimate ?? null,
      topicTitle: t.title,
      topicNumber: t.number,
      book: l.source?.book,
      page: l.source?.page,
      pageEnd: l.source?.pageEnd,
      objectives: l.objectives ?? [],
      partTypes: [...new Set((l.parts ?? []).map((p) => p.type))],
      periodsEstimate: l.periodsEstimate,
    })),
  );
}

const BY_SUBJECT: Record<string, { subject: string; lessons: CurriculumLesson[] }> = {};
for (const c of [toan, tiengViet, miThuat] as RawCurriculum[]) {
  BY_SUBJECT[c.subjectSlug] = { subject: c.subject, lessons: flatten(c) };
}

export function hasCurriculum(subjectId: string): boolean {
  return subjectId in BY_SUBJECT;
}

/** 3 môn đã có dữ liệu SGK, theo thứ tự hiển thị. */
export const CURRICULUM_SUBJECTS = ["toan", "tieng-viet", "mi-thuat"] as const;

export function lessonsOfSubject(subjectId: string): CurriculumLesson[] {
  return BY_SUBJECT[subjectId]?.lessons ?? [];
}

export function getLesson(subjectId: string, lessonId: string): CurriculumLesson | undefined {
  return BY_SUBJECT[subjectId]?.lessons.find((l) => l.id === lessonId);
}

/** "tr. 98–104" (hoặc "tr. 98" nếu bài một trang) */
export function pageRange(l: Pick<CurriculumLesson, "page" | "pageEnd">): string {
  if (!l.page) return "";
  return l.pageEnd && l.pageEnd !== l.page ? `tr. ${l.page}–${l.pageEnd}` : `tr. ${l.page}`;
}

/** Dòng nguồn dưới tên bài: "Toán 5 tập một · tr. 98–104 · CĐ5 …" (mỗi môn một dạng, theo mockup). */
export function lessonSourceLine(subjectId: string, l: CurriculumLesson): string {
  const pages = pageRange(l);
  if (subjectId === "mi-thuat") return [l.book, `CĐ${l.topicNumber} ${l.topicTitle}`, l.phase, pages].filter(Boolean).join(" · ");
  if (subjectId === "tieng-viet") return [l.book, pages, l.partTypes.join(" · ")].filter(Boolean).join(" · ");
  return [l.book, pages, `CĐ${l.topicNumber} ${l.topicTitle}`].filter(Boolean).join(" · ");
}

/** Tên bài dùng làm tiêu đề giáo án: "Bài 26. Hình thang…", Mĩ thuật dùng tên hoạt động. */
export function lessonPlanTitle(subjectId: string, l: CurriculumLesson): string {
  if (subjectId === "mi-thuat" || l.number === null) return l.title;
  return `Bài ${l.number}. ${l.title}`;
}

export function lessonsForWeek(subjectId: string, week: number): CurriculumLesson[] {
  return BY_SUBJECT[subjectId]?.lessons.filter((l) => l.weekEstimate === week) ?? [];
}

export function countLessons(subjectId: string): number {
  return BY_SUBJECT[subjectId]?.lessons.length ?? 0;
}

/** Nhãn ngắn để hiện trong lịch: "Bài 26. Hình thang…" hoặc "CĐ3 · Vận dụng: …" (Mĩ thuật) */
export function lessonLabel(subjectId: string, lesson: CurriculumLesson): string {
  if (subjectId === "mi-thuat") return `CĐ${lesson.topicNumber} · ${lesson.phase ?? ""}: ${lesson.title}`;
  return lessonPlanTitle(subjectId, lesson);
}

export interface CurriculumProgress {
  done: number;
  total: number;
  /** 0–100, làm tròn */
  percent: number;
  bySubject: { subjectId: string; subject: string; done: number; total: number }[];
}

/**
 * Tiến độ ƯỚC TÍNH theo kế hoạch tuần: số bài có tuần ước lượng trước tuần hiện tại / tổng số bài.
 * Chưa phải số bài GV đã dạy thật (giáo án và đánh dấu "đã dạy" làm ở M3).
 */
export function curriculumProgress(currentWeek: number): CurriculumProgress {
  const bySubject = Object.entries(BY_SUBJECT).map(([subjectId, { subject, lessons }]) => ({
    subjectId,
    subject,
    total: lessons.length,
    done: lessons.filter((l) => l.weekEstimate !== null && l.weekEstimate < currentWeek).length,
  }));
  const done = bySubject.reduce((n, s) => n + s.done, 0);
  const total = bySubject.reduce((n, s) => n + s.total, 0);
  return { done, total, percent: total ? Math.round((done / total) * 100) : 0, bySubject };
}
