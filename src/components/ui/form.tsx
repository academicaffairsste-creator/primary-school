"use client";
/** Ô nhập theo design system: cao ≥ 46px, chữ 16px, viền ink-300, lỗi viền đỏ + chữ báo lỗi. */
import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";

export const inputClass = (error?: boolean) =>
  `min-h-[46px] w-full rounded-lg border bg-surface px-3.5 text-body text-ink-900 outline-none placeholder:text-ink-400 focus-visible:border-brand-600 ${
    error ? "border-danger-700" : "border-ink-300"
  }`;

export function Field({
  label,
  required,
  hint,
  error,
  children,
  className = "",
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  /** Nhận id/aria để gắn vào ô nhập */
  children: (a: { id: string; "aria-describedby"?: string; "aria-invalid"?: true }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  const hintId = `${id}-h`;
  const errId = `${id}-e`;
  const describedBy = [hint ? hintId : "", error ? errId : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={id} className="text-content font-semibold text-ink-900">
        {label} {required && <span className="text-danger-700" aria-hidden>*</span>}
        {required && <span className="sr-only">(bắt buộc)</span>}
      </label>
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {hint && !error && (
        <p id={hintId} className="text-content text-ink-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} role="alert" className="flex items-center gap-1.5 text-content text-danger-700">
          <CircleAlert className="size-4 shrink-0" aria-hidden /> {error}
        </p>
      )}
    </div>
  );
}

export function TextInput({ error, className = "", ...props }: ComponentProps<"input"> & { error?: boolean }) {
  return <input className={`${inputClass(error)} ${className}`} {...props} />;
}

export function SelectInput({ className = "", children, ...props }: ComponentProps<"select">) {
  return (
    <select className={`min-h-[46px] w-full rounded-lg border border-ink-300 bg-surface px-3 text-body text-ink-900 outline-none focus-visible:border-brand-600 ${className}`} {...props}>
      {children}
    </select>
  );
}

export function TextArea({ className = "", ...props }: ComponentProps<"textarea">) {
  return <textarea className={`min-h-24 w-full rounded-lg border border-ink-300 bg-surface px-3.5 py-2.5 text-body text-ink-900 outline-none placeholder:text-ink-400 focus-visible:border-brand-600 ${className}`} {...props} />;
}

export function CheckBox({ label, hint, ...props }: Omit<ComponentProps<"input">, "type"> & { label: string; hint?: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-2.5 py-2 text-content">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[#1f7d47]" {...props} />
      <span>
        <b className="font-semibold">{label}</b>
        {hint && <span className="block text-ink-600">{hint}</span>}
      </span>
    </label>
  );
}
