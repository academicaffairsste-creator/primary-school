"use client";
/** Toast (03-design.md mục 3.10): góc dưới phải, thành công tự ẩn 5s, lỗi không tự ẩn. */
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

type ToastKind = "success" | "error" | "info" | "warning";
export interface ToastAction {
  label: string;
  onClick: () => void;
}
export interface ToastOptions {
  /** Nút hành động (ví dụ "Hoàn tác"). Bấm xong thông báo tự đóng. */
  action?: ToastAction;
  /** Số mili-giây trước khi tự ẩn (mặc định 5000; có nút hành động mặc định 10000). Lỗi không tự ẩn. */
  duration?: number;
}
interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
  action?: ToastAction;
}

const Ctx = createContext<((kind: ToastKind, text: string, options?: ToastOptions) => void) | null>(null);

const STYLES: Record<ToastKind, { border: string; icon: ReactNode }> = {
  success: { border: "border-l-success-600", icon: <CircleCheck className="size-5 text-success-700" aria-hidden /> },
  error: { border: "border-l-danger-700", icon: <CircleAlert className="size-5 text-danger-700" aria-hidden /> },
  info: { border: "border-l-sky-700", icon: <Info className="size-5 text-sky-700" aria-hidden /> },
  warning: { border: "border-l-warning-700", icon: <TriangleAlert className="size-5 text-warning-700" aria-hidden /> },
};

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    (kind: ToastKind, text: string, options?: ToastOptions) => {
      const id = nextId++;
      setToasts((list) => [...list.slice(-2), { id, kind, text, action: options?.action }]);
      if (kind !== "error") setTimeout(() => dismiss(id), options?.duration ?? (options?.action ? 10000 : 5000));
    },
    [dismiss],
  );

  const value = useMemo(() => push, [push]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed print:hidden inset-x-4 bottom-[calc(var(--sp-tabbar-h)+16px)] z-[60] flex flex-col items-end gap-2 md:inset-x-auto md:right-6 md:bottom-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.kind === "error" ? "alert" : "status"}
            aria-live={t.kind === "error" ? "assertive" : "polite"}
            className={`pointer-events-auto flex w-full max-w-[360px] items-start gap-3 rounded-lg border-l-4 bg-surface p-3 pr-1 text-body-sm shadow-raised ${STYLES[t.kind].border}`}
          >
            <span className="mt-0.5 shrink-0">{STYLES[t.kind].icon}</span>
            <p className="flex-1 py-0.5 text-ink-900">{t.text}</p>
            {t.action && (
              <button
                type="button"
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
                className="inline-flex min-h-11 shrink-0 items-center rounded-full px-3 text-body-sm font-semibold text-brand-700 hover:bg-brand-100"
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="grid size-9 shrink-0 place-items-center rounded-full text-ink-500 hover:bg-surface-muted"
              aria-label="Đóng thông báo"
            >
              <X className="size-4" aria-hidden />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export function useToast() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useToast phải nằm trong ToastProvider");
  return v;
}
