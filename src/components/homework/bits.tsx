"use client";
/** Thành phần dùng chung của Bài tập: nút chọn mức Tốt/Đạt/Luyện thêm, nhãn mức, dòng tiến độ. */
import { SELECTED_TONE, BADGE_TONE } from "@/components/gradebook/bits";
import { HOMEWORK_LEVELS } from "@/config/homework";
import type { AssignmentProgress } from "@/lib/assignments";
import type { HomeworkLevelCode } from "@/lib/db/types";

/** Dải 3 nút Tốt · Đạt · Luyện thêm. Bấm lại nút đang chọn để bỏ chọn. Nút cao ≥ 44px. */
export function HomeworkLevelSeg({ value, onChange, label, disabled = false }: { value: HomeworkLevelCode | undefined; onChange: (v: HomeworkLevelCode | null) => void; label: string; disabled?: boolean }) {
  return (
    <span role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1.5">
      {HOMEWORK_LEVELS.map((l) => {
        const on = value === l.code;
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(on ? null : l.code)}
            className={`inline-flex min-h-11 items-center justify-center rounded-full border-2 px-3.5 text-content font-bold disabled:cursor-not-allowed disabled:opacity-50 ${
              on ? SELECTED_TONE[l.tone] : "border-ink-300 bg-surface text-ink-700 hover:bg-brand-50"
            }`}
          >
            {l.label}
          </button>
        );
      })}
    </span>
  );
}

export function HomeworkLevelBadge({ code }: { code: HomeworkLevelCode | undefined }) {
  const lv = HOMEWORK_LEVELS.find((l) => l.code === code);
  if (!lv) return <span className="text-ink-600">Chưa chấm</span>;
  return <span className={`inline-flex min-h-7 items-center rounded-full px-3 text-[15px] font-bold ${BADGE_TONE[lv.tone]}`}>{lv.label}</span>;
}

/** "20/35 bài đã chấm · 2 chưa nộp" */
export function progressText(p: AssignmentProgress): string {
  const base = `${p.graded}/${p.submitted} bài đã chấm`;
  return p.notSubmitted > 0 ? `${base} · ${p.notSubmitted} chưa nộp` : base;
}
