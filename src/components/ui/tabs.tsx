"use client";
/** Thanh tab đường kẻ (role tablist), phím mũi tên trái/phải để đổi. Nội dung tab do trang tự hiển thị theo `value`. */
import { useRef, type KeyboardEvent, type ReactNode } from "react";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
}

export function Tabs<T extends string>({ label, value, items, onChange, idPrefix }: { label: string; value: T; items: TabItem<T>[]; onChange: (v: T) => void; idPrefix: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    onChange(items[n].id);
    refs.current[n]?.focus();
  };
  return (
    <div role="tablist" aria-label={label} className="no-print mb-4 flex gap-1 overflow-x-auto border-b border-line-100">
      {items.map((t, i) => (
        <button
          key={t.id}
          ref={(el) => {
            refs.current[i] = el;
          }}
          id={`${idPrefix}-tab-${t.id}`}
          role="tab"
          type="button"
          aria-selected={value === t.id}
          aria-controls={`${idPrefix}-panel-${t.id}`}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => onKey(e, i)}
          className={`inline-flex min-h-11 shrink-0 items-center gap-2 border-b-[3px] px-4 text-content font-semibold ${value === t.id ? "border-brand-600 text-brand-700" : "border-transparent text-ink-700 hover:bg-brand-50"}`}
        >
          {t.icon}
          {t.label}
        </button>
      ))}
    </div>
  );
}
