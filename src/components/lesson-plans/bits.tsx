"use client";
/** Thành phần dùng chung của trang Giáo án: chấm môn, chip trạng thái, ô chọn tuần, ô lọc. */
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Chip } from "@/components/ui/primitives";
import { formatDayMonth, formatTime, parseISODate } from "@/lib/date";
import type { AppData, ClassRecord, LessonPlanRecord, LessonPlanStatus } from "@/lib/db/types";
import { STATUS_LABEL } from "@/lib/lesson-plans";
import { subjectDotClass } from "@/lib/subjects";

export function SubjectDot({ subjectId }: { subjectId: string }) {
  return <span aria-hidden className={`mr-1.5 inline-block size-2.5 rounded-full align-middle ${subjectDotClass(subjectId)}`} />;
}

export function StatusChip({ status }: { status: LessonPlanStatus }) {
  if (status === "taught") {
    return (
      <Chip className="bg-success-50 text-success-700">
        <Check className="size-3.5" aria-hidden /> {STATUS_LABEL.taught}
      </Chip>
    );
  }
  return <Chip className="bg-sky-200 text-sky-700">{STATUS_LABEL.draft}</Chip>;
}

export function FilterChip({ pressed, onClick, children }: { pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`inline-flex min-h-11 items-center rounded-full border px-4 text-content font-semibold ${
        pressed ? "border-brand-600 bg-brand-150 text-brand-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-100"
      }`}
    >
      {children}
    </button>
  );
}

export function WeekNav({
  label,
  onPrev,
  onNext,
  prevDisabled,
  nextDisabled,
  className = "",
}: {
  label: ReactNode;
  onPrev: () => void;
  onNext: () => void;
  prevDisabled?: boolean;
  nextDisabled?: boolean;
  className?: string;
}) {
  const btn = "grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100 disabled:opacity-40 disabled:hover:bg-transparent";
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border border-line-200 bg-surface px-1 ${className}`}>
      <button type="button" className={btn} onClick={onPrev} disabled={prevDisabled} aria-label="Tuần trước">
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <b className="px-1.5 text-content whitespace-nowrap" aria-live="polite">
        {label}
      </b>
      <button type="button" className={btn} onClick={onNext} disabled={nextDisabled} aria-label="Tuần sau">
        <ChevronRight className="size-5" aria-hidden />
      </button>
    </span>
  );
}

/** "01/12 21:10" */
export function fmtUpdated(iso: string): string {
  const d = new Date(iso);
  return `${formatDayMonth(d)} ${formatTime(d)}`;
}

/** "30/11 – 04/12/2026" */
export function fmtRange(range: { start: string; end: string }): string {
  const e = parseISODate(range.end);
  return `${formatDayMonth(parseISODate(range.start))} – ${formatDayMonth(e)}/${e.getFullYear()}`;
}

export function homeroomOf(data: AppData): ClassRecord | undefined {
  return data.classes.find((c) => c.id === data.teacher?.homeroomClassId) ?? data.classes.find((c) => c.role === "homeroom") ?? data.classes[0];
}

export function className(data: AppData, plan: Pick<LessonPlanRecord, "classId">): string {
  return data.classes.find((c) => c.id === plan.classId)?.name ?? plan.classId;
}
