"use client";
/** Công tắc bật/tắt (role switch), vùng bấm ≥ 44px. */
export function Switch({ checked, onChange, label, hint, disabled, className = "" }: { className?: string; checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-full px-2 text-left text-content disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
    >
      <span aria-hidden className={`relative h-6 w-11 shrink-0 rounded-full border-2 ${checked ? "border-brand-600 bg-brand-600" : "border-ink-300 bg-surface"}`}>
        <span className={`absolute top-0.5 left-0.5 size-4 rounded-full transition-transform ${checked ? "translate-x-5 bg-white" : "bg-ink-500"}`} />
      </span>
      <span>
        {label}
        {hint && <span className="block text-content text-ink-600">{hint}</span>}
      </span>
    </button>
  );
}
