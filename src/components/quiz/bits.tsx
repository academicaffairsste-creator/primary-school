"use client";
/** Thành phần dùng chung của trắc nghiệm và đề thi thử. */
import { CircleCheck, Info } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { QUIZ, QUIZ_LEVEL_LABEL } from "@/config/quiz";
import { CHOICES, type QuizQuestion } from "@/lib/quiz-core";
import { getLesson, lessonLabel } from "@/lib/curriculum";

export type QuizSection = "bai-tap" | "trac-nghiem" | "de-thi";

const SECTIONS: { id: QuizSection; label: string; href: string }[] = [
  { id: "bai-tap", label: "Bài tập", href: "/bai-tap" },
  { id: "trac-nghiem", label: "Bài trắc nghiệm", href: "/bai-tap?muc=trac-nghiem" },
  { id: "de-thi", label: "Đề thi thử", href: "/bai-tap?muc=de-thi" },
];

/** Mục chứa một nguồn (bài đã soạn / đề thi thử), dùng cho đường dẫn đầu trang. */
export function sectionCrumb(kind: "quiz" | "exam" = "quiz"): { label: string; href: string } {
  const { label, href } = SECTIONS[kind === "exam" ? 2 : 1];
  return { label, href };
}

/** Nút dạng viên thuốc có trạng thái chọn (chuyển mục, lọc môn/kỳ). */
export function pillClass(on: boolean): string {
  return `inline-flex min-h-11 items-center rounded-full border px-4 text-content font-semibold ${on ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"}`;
}

/** Thanh chuyển mục của trang Bài tập (Bài tập / Bài trắc nghiệm / Đề thi thử). */
export function SectionNav({ active }: { active: QuizSection }) {
  return (
    <nav aria-label="Mục của Bài tập" className="no-print mb-4 flex flex-wrap gap-2">
      {SECTIONS.map((s) => (
        <Link
          key={s.id}
          href={s.href}
          aria-current={s.id === active ? "page" : undefined}
          className={pillClass(s.id === active)}
        >
          {s.label}
        </Link>
      ))}
    </nav>
  );
}

/** Ghi chú về cách làm tròn điểm (tạm thời, cần đối chiếu quy định của trường). */
export function RoundingNote({ className = "" }: { className?: string }) {
  return (
    <p className={`flex items-start gap-2 text-content text-ink-700 ${className}`}>
      <Info className="mt-0.5 size-4 shrink-0 text-ink-600" aria-hidden />
      <span>
        Điểm = số câu đúng / tổng số câu × 10, làm tròn thành số nguyên 0–10. {QUIZ.scoring.note}
      </span>
    </p>
  );
}

export function lessonTitleOf(subjectId: string, lessonId: string): string {
  const l = getLesson(subjectId, lessonId);
  return l ? lessonLabel(subjectId, l) : lessonId;
}

/** Một câu hỏi để giáo viên xem: đề, 4 lựa chọn, đáp án đúng đánh dấu bằng chữ + biểu tượng (không chỉ màu), giải thích. */
export function QuestionPreview({ q, index, showAnswer, actions }: { q: QuizQuestion; index: number; showAnswer: boolean; actions?: ReactNode }) {
  return (
    <article className="rounded-2xl bg-surface p-4 shadow-card" aria-label={`Câu ${index + 1}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 grow text-body font-semibold text-ink-900">
          <span className="mr-1 text-brand-700">Câu {index + 1}.</span> {q.q}
        </p>
        {actions && <div className="flex flex-wrap items-center gap-1">{actions}</div>}
      </div>
      <p className="mt-1 text-content text-ink-600">
        {QUIZ_LEVEL_LABEL[q.lv] ?? q.lv} · {lessonTitleOf(q.sub, q.lesson)}
      </p>
      <ol className="mt-2 flex flex-col gap-1.5" type="A">
        {CHOICES.map((c, i) => {
          const right = showAnswer && q.ans === c;
          return (
            <li key={c} className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-body ${right ? "border-success-700 bg-success-50 text-ink-900" : "border-line-200 text-ink-900"}`}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-surface-muted text-content font-bold">{c}</span>
              <span className="min-w-0 grow">{q.opt[i]}</span>
              {right && (
                <span className="inline-flex shrink-0 items-center gap-1 text-content font-bold text-success-700">
                  <CircleCheck className="size-4" aria-hidden /> Đáp án đúng
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {showAnswer && (
        <p className="mt-2 rounded-lg bg-surface-muted px-3 py-2 text-content text-ink-900">
          <b>Giải thích:</b> {q.exp}
        </p>
      )}
    </article>
  );
}
