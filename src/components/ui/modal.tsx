"use client";
/**
 * Modal (3.9) dựa trên <dialog> gốc: giữ focus bên trong, Esc để đóng, nền phủ.
 * < 768px tự thành bottom sheet (CSS trong globals.css).
 */
import { X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode } from "react";
import { useFocusTrap } from "@/lib/client/use-focus-trap";

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = 480,
  role = "dialog",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
  /** "alertdialog" cho hộp thoại xác nhận (xoá, cảnh báo) */
  role?: "dialog" | "alertdialog";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // Giữ Tab / Shift+Tab chạy vòng trong hộp thoại. Focus ban đầu và Esc đã có xử lý riêng bên dưới.
  useFocusTrap(ref, open, onClose, { autoFocus: false, handleEscape: false, restoreFocus: false });

  useEffect(() => {
    const el = ref.current;
    if (!el || !open) return;
    // Nút đã mở hộp thoại: đóng xong (Esc, Huỷ, X…) phải trả focus về đây.
    // Làm trong cleanup vì nhiều nơi gỡ hẳn <Modal> thay vì đổi open=false.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    if (!el.open) el.showModal();
    // Phần tử có data-autofocus (ví dụ nút "Huỷ" ở hộp thoại xoá) nhận focus đầu tiên
    el.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      if (el.open) el.close();
      const now = document.activeElement;
      // Nơi gọi đã chủ động chuyển focus đi chỗ khác thì để yên
      if (opener?.isConnected && (!now || now === document.body || el.contains(now))) opener.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      role={role}
      aria-modal="true"
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose(); // bấm ra nền phủ
      }}
      className="sp-dialog w-[calc(100vw-32px)] rounded-3xl bg-surface p-0 text-ink-900 shadow-pop"
      style={{ maxWidth: width }}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <div className="flex items-start justify-between gap-3 px-6 pt-6">
            <h2 id={titleId} className="text-h2 font-bold">
              {title}
            </h2>
            <button type="button" onClick={onClose} className="-mt-2 -mr-3 grid size-11 shrink-0 place-items-center rounded-full text-ink-600 hover:bg-surface-muted" aria-label="Đóng">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <div className="overflow-y-auto px-6 pt-3 pb-2 text-content text-ink-700">{children}</div>
          {footer && <div className="flex flex-col-reverse gap-2 px-6 pt-3 pb-6 md:flex-row md:justify-end">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
