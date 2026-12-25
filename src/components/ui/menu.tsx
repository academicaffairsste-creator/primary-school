"use client";
/**
 * Menu thao tác ("…", "Thêm ▾", "Tổ ▾"): mở bằng nút, mũi tên lên/xuống để chọn, Esc để đóng và trả focus.
 * Mục là liên kết (href) hoặc nút (onSelect). `separatorBefore` kẻ đường phân cách; `hint` là dòng chú thích dưới mục.
 */
import Link from "next/link";
import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { usePopover } from "@/lib/client/use-popover";

export interface MenuItem {
  key: string;
  label: string;
  icon?: ReactNode;
  href?: string;
  onSelect?: () => void;
  danger?: boolean;
  disabled?: boolean;
  hint?: string;
  separatorBefore?: boolean;
}

export function ActionMenu({
  trigger,
  triggerLabel,
  triggerClassName,
  items,
  up = false,
  alignLeft = false,
  width,
}: {
  trigger: ReactNode;
  /** Nhãn đọc cho nút mở khi nút chỉ có biểu tượng */
  triggerLabel?: string;
  triggerClassName: string;
  items: MenuItem[];
  /** Mở lên trên (hàng cuối bảng) */
  up?: boolean;
  alignLeft?: boolean;
  width?: number;
}) {
  const { open, toggle, close, rootRef, triggerRef } = usePopover<HTMLDivElement>();
  const menuRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const [flipped, setFlipped] = useState(false);

  // Gần mép dưới màn hình mà phía trên rộng hơn thì mở lên trên, để không phải cuộn mới thấy mục
  useLayoutEffect(() => {
    if (!open) return;
    const root = rootRef.current?.getBoundingClientRect();
    const height = menuRef.current?.offsetHeight ?? 0;
    if (!root) return;
    const below = window.innerHeight - root.bottom - 8;
    setFlipped(height > below && root.top > below);
  }, [open, rootRef]);

  useEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLElement>("[role=menuitem]:not([disabled])")?.focus();
  }, [open]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const els = Array.from(menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not([disabled])") ?? []);
    const i = els.indexOf(document.activeElement as HTMLElement);
    els[(i + (e.key === "ArrowDown" ? 1 : els.length - 1)) % els.length]?.focus();
  };

  return (
    <div ref={rootRef} className={`menu-wrap relative inline-block ${up || (open && flipped) ? "menu-up" : ""} ${alignLeft ? "menu-left" : ""}`}>
      <button
        ref={triggerRef}
        type="button"
        onClick={toggle}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={triggerLabel}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div id={id} ref={menuRef} role="menu" onKeyDown={onKey} className="menu" style={width ? { width } : undefined}>
          {items.map((it) => {
            const content = (
              <>
                {it.icon}
                <span>{it.label}</span>
              </>
            );
            return (
              <div key={it.key}>
                {it.separatorBefore && <hr />}
                {it.href && !it.disabled ? (
                  <Link href={it.href} role="menuitem" onClick={() => close()} className={it.danger ? "danger" : undefined}>
                    {content}
                  </Link>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={it.disabled}
                    className={`${it.danger ? "danger" : ""} ${it.disabled ? "text-ink-600" : ""}`}
                    onClick={() => {
                      close();
                      it.onSelect?.();
                    }}
                  >
                    {content}
                  </button>
                )}
                {it.hint && <p className="menu-hint">{it.hint}</p>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
