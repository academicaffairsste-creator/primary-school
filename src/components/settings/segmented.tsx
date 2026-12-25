"use client";
/** Segmented control (3.8): mỗi nút ≥ 44×44, dùng role radiogroup, phím mũi tên để đổi. */
import { useRef, type KeyboardEvent } from "react";

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const n = (i + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length;
    onChange(options[n].value);
    refs.current[n]?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-full border border-ink-300 bg-surface p-1">
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={`min-h-11 min-w-11 rounded-full px-4 text-body-sm max-sm:px-3 font-semibold transition-colors ${active ? "bg-brand-600 text-white" : "text-ink-700 hover:bg-brand-100"}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
