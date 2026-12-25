"use client";
/** Thành phần dùng chung của Sổ theo dõi kết quả: nút chọn mức, ô nhập tự lưu, nhãn mức. */
import { CircleAlert, MinusCircle, TriangleAlert } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { AssessmentLevel, LevelTone } from "@/config/assessment";
import { Sensitive } from "@/components/shell/mask-toggle";

/** Màu nút đang chọn. Mức "cần hỗ trợ" dùng xám đậm, KHÔNG đỏ/cam (QĐ 16). Chữ trắng trên nền ≥ 5:1. */
export const SELECTED_TONE: Record<LevelTone, string> = {
  positive: "border-success-fill bg-success-fill text-white",
  standard: "border-sky-fill bg-sky-fill text-white",
  support: "border-ink-fill bg-ink-fill text-white",
  none: "border-ink-fill-weak bg-ink-fill-weak text-white",
  excellent: "border-violet-fill bg-violet-fill text-white",
};

/** Màu nhãn tĩnh (chế độ xem). */
export const BADGE_TONE: Record<LevelTone, string> = {
  positive: "bg-success-50 text-success-700",
  standard: "bg-sky-200 text-sky-700",
  support: "bg-surface-muted text-ink-900",
  none: "bg-surface-muted text-ink-600",
  excellent: "bg-violet-50 text-violet-700",
};

export function LevelBadge({ levels, code }: { levels: readonly AssessmentLevel[]; code: string | undefined }) {
  const lv = levels.find((l) => l.code === code);
  if (!lv) return <span className="text-ink-500">–</span>;
  return (
    <span title={lv.label} className={`inline-flex min-h-7 min-w-7 items-center justify-center rounded-full px-2 text-caption font-bold ${BADGE_TONE[lv.tone]}`}>
      {lv.code}
      <span className="sr-only"> {lv.label}</span>
    </span>
  );
}

/** Dải nút chọn mức (T/H/C). Bấm lại nút đang chọn để bỏ chọn. Gõ phím T/H/C đặt nhanh khi đang focus trong dải. */
export function LevelSeg({
  levels,
  value,
  onChange,
  label,
  block = false,
  withLabels = false,
}: {
  levels: readonly AssessmentLevel[];
  value: string | undefined;
  onChange: (code: string | null) => void;
  label: string;
  block?: boolean;
  /** Hiện cả tên mức trong nút (thẻ trên điện thoại) */
  withLabels?: boolean;
}) {
  const onKey = (e: KeyboardEvent) => {
    const k = e.key.toLocaleUpperCase("vi");
    const hit = levels.find((l) => l.code === k);
    if (hit && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      onChange(hit.code);
    }
  };
  return (
    <span role="radiogroup" aria-label={label} onKeyDown={onKey} className={`inline-flex gap-1.5 ${block ? "flex w-full" : ""}`}>
      {levels.map((l) => {
        const on = value === l.code;
        return (
          <button
            key={l.code}
            type="button"
            role="radio"
            aria-checked={on}
            title={l.label}
            onClick={() => onChange(on ? null : l.code)}
            className={`inline-flex min-h-11 items-center justify-center ${withLabels ? "" : "rounded-full"} border-2 text-content font-bold ${withLabels ? "grow basis-0 rounded-2xl px-2" : "min-w-11 px-3"} ${
              on ? SELECTED_TONE[l.tone] : "border-ink-300 bg-surface text-ink-700 hover:bg-brand-50"
            }`}
          >
            {withLabels ? (
              <span className="flex flex-col items-center py-1 leading-tight">
                <span>{l.code}</span>
                <span className="text-[15px] font-semibold">{l.label}</span>
              </span>
            ) : (
              l.code
            )}
            {!withLabels && <span className="sr-only"> {l.label}</span>}
          </button>
        );
      })}
    </span>
  );
}

/** Ô trống thiếu dữ liệu: dấu chấm than + chữ cho trình đọc màn hình (không chỉ dựa vào màu). */
export function MissingMark({ what }: { what: string }) {
  return (
    <span title={`Chưa có ${what}`} className="inline-flex shrink-0 text-warning-700">
      <TriangleAlert className="size-4" aria-hidden />
      <span className="sr-only">Chưa có {what}</span>
    </span>
  );
}

export function ExemptChip({ label, note }: { label: string; note?: string }) {
  return (
    <span title={note} className="inline-flex min-h-7 items-center gap-1 rounded-full bg-surface-muted px-2.5 text-caption font-bold text-ink-700">
      <MinusCircle className="size-3.5" aria-hidden /> {label}
    </span>
  );
}

export function CommonExamChip({ label }: { label: string }) {
  return <span className="inline-flex items-center rounded-full bg-teal-50 px-2 py-0.5 text-caption font-semibold whitespace-nowrap text-teal-700">{label}</span>;
}

/**
 * Ô nhập tự lưu: lưu khi dừng gõ ~0,7 giây hoặc khi rời ô; giá trị sai (validate trả về chữ báo lỗi) KHÔNG được lưu.
 * Đang gõ thì không bị dữ liệu tải lại đè. Rời trang (Back, tải lại, đóng tab) khi chưa kịp lưu thì ghi ngay phần đang chờ.
 */
export function DraftInput({
  value,
  onCommit,
  validate,
  label,
  className = "",
  multiline = false,
  inputMode,
  maxLength,
  placeholder,
  sensitiveMask = true,
}: {
  value: string;
  onCommit: (raw: string) => void;
  validate?: (raw: string) => string | null;
  label: string;
  className?: string;
  multiline?: boolean;
  inputMode?: "numeric" | "text";
  maxLength?: number;
  placeholder?: string;
  sensitiveMask?: boolean;
}) {
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const focused = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Lần lưu đang chờ hết 0,7 giây */
  const pending = useRef<(() => void) | null>(null);
  const latest = useRef({ text, value, error });
  const errId = useId();

  useEffect(() => {
    latest.current = { text, value, error };
  });
  useEffect(() => {
    if (!focused.current && !latest.current.error) setText(value);
  }, [value]);
  useEffect(() => {
    const flush = () => pending.current?.();
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    // Tải lại/đóng tab ngay lúc vừa gõ: máy có thể không kịp ghi, nên lưu và để trình duyệt hỏi lại trước khi rời
    const onUnload = (e: BeforeUnloadEvent) => {
      if (!pending.current) return;
      flush();
      e.preventDefault();
    };
    window.addEventListener("beforeunload", onUnload);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, []);

  const commitNow = (raw: string) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
    if (validate?.(raw)) return;
    if (raw.trim() !== value.trim()) onCommit(raw);
  };

  const onChange = (raw: string) => {
    setText(raw);
    const err = validate?.(raw) ?? null;
    setError(err);
    if (timer.current) clearTimeout(timer.current);
    pending.current = err ? null : () => commitNow(raw);
    timer.current = err ? null : setTimeout(() => commitNow(raw), 700);
  };

  const base = `rounded-lg border bg-surface px-3 text-body text-ink-900 outline-none placeholder:text-ink-400 focus-visible:border-brand-600 ${error ? "border-danger-700" : "border-ink-300"}`;
  const common = {
    value: text,
    "aria-label": label,
    "aria-invalid": error ? (true as const) : undefined,
    "aria-describedby": error ? errId : undefined,
    maxLength,
    placeholder,
    onFocus: () => {
      focused.current = true;
    },
    onBlur: () => {
      focused.current = false;
      commitNow(text);
    },
  };
  const control = multiline ? (
    <textarea {...common} rows={2} onChange={(e) => onChange(e.target.value)} className={`${base} min-h-[72px] w-full py-2 ${className}`} />
  ) : (
    <input
      {...common}
      type="text"
      inputMode={inputMode}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
      }}
      className={`${base} min-h-11 ${className}`}
    />
  );
  return (
    <div className="min-w-0">
      {sensitiveMask ? <Sensitive>{control}</Sensitive> : control}
      {error && (
        <p id={errId} role="alert" className="mt-1 flex w-max max-w-[240px] items-start gap-1 text-[15px] leading-5 text-danger-700">
          <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /> {error}
        </p>
      )}
    </div>
  );
}
