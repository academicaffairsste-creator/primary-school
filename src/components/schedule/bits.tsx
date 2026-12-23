"use client";
/** Thành phần dùng chung của trang Lịch dạy: ô tiết (màu theo môn + chữ), trạng thái, chú thích màu. */
import { Check, Paperclip, Plus, Radio } from "lucide-react";
import type { LessonPlanRecord, ScheduleSlot } from "@/lib/db/types";
import { needsLessonPlan, slotTitle, type SlotStatus } from "@/lib/schedule";
import { subjectShortName, subjectStripe, subjectTint } from "@/lib/subjects";

export interface SlotView {
  entry: ScheduleSlot;
  status: SlotStatus;
  /** Giáo án đã gắn + tiết thứ mấy của bài */
  plan?: { plan: LessonPlanRecord; periodIndex: number };
  className: string;
}

/** Tên chính của ô tiết ("Toán", "Chào cờ", "Họp tổ chuyên môn"). */
export function entryTitle(entry: ScheduleSlot): string {
  return slotTitle(entry, subjectShortName(entry.subjectId));
}

const CELL = "flex w-full min-w-0 flex-col items-start gap-0.5 rounded-lg border-l-4 px-2.5 py-2 text-left text-[15px] leading-5 transition-shadow hover:shadow-raised";

/**
 * Ô một tiết. Màu theo môn chỉ là tín hiệu phụ: tên môn luôn có chữ.
 * Tiết đã qua dùng NỀN XÁM ĐẶC (surface-muted) + chữ ink-900/ink-700 và dòng "Đã qua" — KHÔNG dùng opacity (lỗi M-03).
 */
export function SlotCard({ view, onOpen, wide = false, prefix }: { view: SlotView; onOpen: () => void; wide?: boolean; prefix?: string }) {
  const { entry, status, plan, className } = view;
  const past = status === "past";
  const now = status === "now";
  const missing = needsLessonPlan(entry) && !plan;
  const tone = past ? "bg-surface-muted text-ink-900" : subjectTint(entry.subjectId).replace(/ text-\S+/, "") + " text-ink-900";
  const titleColor = past ? "text-ink-900" : (subjectTint(entry.subjectId).match(/text-\S+/)?.[0] ?? "text-ink-900");
  const where = [className, entry.room].filter(Boolean).join(" · ");
  const label = [
    prefix ?? "",
    entryTitle(entry),
    where,
    plan ? plan.plan.title : "",
    now ? "đang diễn ra" : past ? "đã qua" : "",
    missing ? "chưa gắn giáo án" : "",
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      aria-current={now ? "true" : undefined}
      className={`${CELL} ${subjectStripe(entry.subjectId)} ${tone} ${now ? "ring-[3px] ring-brand-600" : ""} ${wide ? "min-h-14" : "min-h-[76px]"}`}
    >
      {prefix && <span className="block font-semibold text-ink-900">{prefix}</span>}
      <span className={`block max-w-full truncate font-bold ${titleColor}`}>{entryTitle(entry)}</span>
      <span className="flex max-w-full flex-wrap items-center gap-x-2 text-ink-900">
        {where && <span className="truncate">{where}</span>}
        {now && (
          <span className="inline-flex items-center gap-1 rounded-full bg-brand-600 px-2 text-[15px] font-semibold whitespace-nowrap text-white">
            <Radio className="size-3.5" aria-hidden /> Đang diễn ra
          </span>
        )}
        {past && (
          <span className="inline-flex items-center gap-1 font-semibold whitespace-nowrap text-ink-700">
            <Check className="size-4" aria-hidden /> Đã qua
          </span>
        )}
      </span>
      {plan && (
        <span className="line-clamp-2 max-w-full text-ink-900" title={plan.plan.title}>
          {plan.plan.title}
          {plan.plan.periods.length > 1 && <span className="text-ink-700"> (tiết {plan.periodIndex + 1}/{plan.plan.periods.length})</span>}
        </span>
      )}
      {missing && (
        <span className="inline-flex items-center gap-1 font-semibold text-ink-900">
          <Paperclip className="size-4 shrink-0 text-warning-700" aria-hidden /> Chưa gắn giáo án
        </span>
      )}
    </button>
  );
}

/** Ô trống: bấm để thêm tiết. */
export function EmptyCell({ label, onOpen, compact = false }: { label: string; onOpen: () => void; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label}
      className={`flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink-300 bg-surface-alt text-[15px] font-semibold text-ink-700 hover:border-brand-600 hover:bg-brand-50 hover:text-brand-700 ${compact ? "min-h-12" : "min-h-11"}`}
    >
      <Plus className="size-4" aria-hidden /> Thêm tiết
    </button>
  );
}

/** Chú thích màu: mỗi nhóm môn một chip có chữ. */
export const LEGEND: { label: string; subjectId: string }[] = [
  { label: "Toán", subjectId: "toan" },
  { label: "Tiếng Việt", subjectId: "tieng-viet" },
  { label: "Khoa học · LS&ĐL · Tin học", subjectId: "khoa-hoc" },
  { label: "Mĩ thuật · Âm nhạc · GDTC", subjectId: "mi-thuat" },
  { label: "Sinh hoạt · HĐTN", subjectId: "hdtn" },
  { label: "Họp, việc khác", subjectId: "viec-khac" },
];
