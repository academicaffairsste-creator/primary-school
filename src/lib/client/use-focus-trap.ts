"use client";
/**
 * Giữ focus trong một vùng (drawer/sheet dạng modal) khi đang mở (QA M-05):
 * - mở: chuyển focus vào phần tử đầu tiên bấm được trong vùng;
 * - Tab / Shift+Tab: chạy vòng bên trong vùng;
 * - Esc: gọi onClose;
 * - đóng: trả focus về phần tử đang có focus lúc mở (thường là nút mở).
 */
import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function focusableIn(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hasAttribute("inert") && el.getClientRects().length > 0);
}

export interface FocusTrapOptions {
  /** false: không tự chuyển focus lúc mở (nơi gọi tự lo, ví dụ <dialog> gốc). Mặc định true. */
  autoFocus?: boolean;
  /** false: không bắt phím Esc (nơi gọi đã có sự kiện riêng). Mặc định true. */
  handleEscape?: boolean;
  /** false: không trả focus khi đóng (nơi gọi tự lo). Mặc định true. */
  restoreFocus?: boolean;
}

export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active: boolean, onClose: () => void, options: FocusTrapOptions = {}) {
  const { autoFocus = true, handleEscape = true, restoreFocus = true } = options;
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!active) return;
    const root = containerRef.current;
    if (!root) return;
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;

    if (autoFocus) (focusableIn(root)[0] ?? root).focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (!handleEscape) return;
        e.preventDefault();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusableIn(root);
      if (items.length === 0) {
        e.preventDefault();
        root.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (e.shiftKey && (current === first || !root.contains(current))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (current === last || !root.contains(current))) {
        e.preventDefault();
        first.focus();
      }
    };
    // Focus lọt ra ngoài (ví dụ bấm chuột vào lớp phủ rồi Tab) → kéo về.
    const onFocusIn = (e: FocusEvent) => {
      if (!root.contains(e.target as Node)) (focusableIn(root)[0] ?? root).focus();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocusIn);
      if (restoreFocus && opener && opener.isConnected) opener.focus();
    };
  }, [active, containerRef, autoFocus, handleEscape, restoreFocus]);
}
