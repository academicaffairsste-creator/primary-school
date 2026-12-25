"use client";
/**
 * Topbar (03-design.md 3.2): ô tìm kiếm toàn app (M8), chọn học kỳ, nhắc việc.
 */
import { Bell, CalendarRange, CornerDownLeft, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { SproutMark } from "@/components/ui/primitives";
import { findNavItem } from "@/config/nav";
import { useNow } from "@/lib/client/clock";
import { HitRow } from "@/components/search/bits";
import { useAppData } from "@/lib/client/data-context";
import { useMaskResults } from "@/lib/client/prefs";
import { GROUP_LABEL, GROUP_ORDER, MIN_QUERY_LENGTH, dropdownHits, searchAll } from "@/lib/search";
import { usePopover } from "@/lib/client/use-popover";
import { MaskIconButton, MaskPill } from "./mask-toggle";
import { ThemeIconButton, ThemePill } from "./theme-toggle";
import { buildDashboard } from "@/lib/dashboard";

function SearchBox({ autoFocus = false, onClose }: { autoFocus?: boolean; onClose?: () => void }) {
  const router = useRouter();
  const { state } = useAppData();
  const masked = useMaskResults();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const deferred = useDeferredValue(q);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // Phím tắt "/" hoặc Ctrl K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Bấm ra ngoài thì đóng ô gợi ý
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  const trimmed = q.trim();
  const long = deferred.trim().replace(/\s+/g, "").length >= MIN_QUERY_LENGTH;
  const data = state.data;
  const result = useMemo(() => (data && long ? searchAll(data, deferred, { masked }) : null), [data, long, deferred, masked]);
  const hits = useMemo(() => (result ? dropdownHits(result) : []), [result]);
  const showDropdown = open && trimmed.length > 0;
  const stale = deferred !== q;

  const finish = () => {
    setOpen(false);
    setQ("");
    setActive(-1);
    inputRef.current?.blur();
    onClose?.();
  };
  const goAll = () => {
    if (trimmed.length === 0) return;
    router.push(`/tim-kiem?q=${encodeURIComponent(trimmed)}`);
    setOpen(false);
    setActive(-1);
    inputRef.current?.blur();
    onClose?.();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      if (open && trimmed) {
        setOpen(false);
        setActive(-1);
        return;
      }
      setQ("");
      onClose?.();
    } else if (e.key === "ArrowDown" && hits.length > 0) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % hits.length);
    } else if (e.key === "ArrowUp" && hits.length > 0) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? hits.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (active >= 0 && hits[active]) {
        router.push(hits[active].href);
        finish();
      } else goAll();
    }
  };

  // Nhóm theo thứ tự, giữ chỉ số phẳng để điều khiển bằng phím
  const grouped = GROUP_ORDER.map((g) => ({ g, items: hits.filter((h) => h.group === g) })).filter((x) => x.items.length > 0);

  return (
    <div ref={rootRef} className="relative w-full">
      <label className="flex h-11 w-full items-center gap-2 rounded-full border border-line-200 bg-surface pr-2 pl-4 focus-within:border-brand-600 focus-within:shadow-[var(--sp-focus)]">
        <Search className="size-[18px] shrink-0 text-ink-500" aria-hidden />
        <span className="sr-only">Tìm học sinh, giáo án, học liệu, bài tập</span>
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listId : undefined}
          aria-autocomplete="list"
          aria-activedescendant={showDropdown && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setActive(-1);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Tìm học sinh, giáo án…"
          className="h-full min-w-0 flex-1 text-ellipsis bg-transparent text-body-sm text-ink-900 outline-none placeholder:text-ink-400 focus-visible:shadow-none! focus-visible:outline-none"
        />
        <kbd className="hidden rounded-md border border-line-200 px-1.5 text-caption text-ink-500 xl:inline">Ctrl K</kbd>
        {onClose && (
          <button type="button" onClick={finish} className="grid size-11 shrink-0 place-items-center rounded-full text-ink-600 hover:bg-surface-muted" aria-label="Đóng tìm kiếm">
            <X className="size-4" aria-hidden />
          </button>
        )}
      </label>
      {showDropdown && (
        <div className="absolute inset-x-0 top-full z-40 mt-2 max-h-[min(70vh,520px)] min-w-[min(100%,340px)] overflow-y-auto rounded-lg bg-surface p-2 text-body-sm shadow-raised md:min-w-[420px]" onMouseDown={(e) => e.preventDefault()}>
          {!long ? (
            <p role="status" className="px-3 py-3 text-ink-700">
              Gõ ít nhất {MIN_QUERY_LENGTH} ký tự để tìm.
            </p>
          ) : !data ? (
            <p role="status" className="px-3 py-3 text-ink-700">
              Đang đọc dữ liệu trên máy…
            </p>
          ) : stale && !result ? (
            <p role="status" className="px-3 py-3 text-ink-700">
              Đang tìm…
            </p>
          ) : result && hits.length === 0 ? (
            <div role="status" className="px-3 py-3">
              <p className="font-semibold text-ink-900">Không thấy kết quả cho “{trimmed}”</p>
              <p className="mt-1 text-ink-700">Thử gõ tên gọi, ví dụ “an”, hoặc bớt một chữ.</p>
            </div>
          ) : (
            <div id={listId} role="listbox" aria-label="Gợi ý tìm kiếm">
              {grouped.map(({ g, items }) => (
                <div key={g} role="group" aria-label={GROUP_LABEL[g]}>
                  <p className="px-3 pt-2 pb-1 text-caption font-semibold text-ink-600">{GROUP_LABEL[g]}</p>
                  {items.map((h) => {
                    const i = hits.indexOf(h);
                    return <HitRow key={`${h.group}-${h.id}`} hit={h} compact role="option" id={`${listId}-${i}`} selected={i === active} onNavigate={finish} />;
                  })}
                </div>
              ))}
            </div>
          )}
          {long && result && hits.length > 0 && (
            <Link
              href={`/tim-kiem?q=${encodeURIComponent(trimmed)}`}
              onClick={() => {
                setOpen(false);
                onClose?.();
              }}
              className="mt-1 flex min-h-11 items-center gap-2 border-t border-line-100 px-3 pt-1 font-semibold text-brand-700 hover:bg-brand-50"
            >
              <CornerDownLeft className="size-4" aria-hidden /> Xem tất cả kết quả ({result.total}) · Enter
            </Link>
          )}
          <span className="sr-only" role="status" aria-live="polite">
            {result ? `${result.total} kết quả` : ""}
          </span>
        </div>
      )}
    </div>
  );
}

function SemesterPicker() {
  const { state, repo, reload } = useAppData();
  const settings = state.data?.settings;
  const id = useId();
  if (!settings) return null;
  const year = settings.schoolYear.replace("-", "–");
  return (
    <div className="relative">
      <label htmlFor={id} className="sr-only">
        Học kỳ
      </label>
      <CalendarRange className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-600" aria-hidden />
      <select
        id={id}
        value={settings.semester}
        onChange={async (e) => {
          await repo.updateSettings({ semester: Number(e.target.value) === 2 ? 2 : 1 });
          await reload();
        }}
        className="h-11 appearance-none rounded-full border border-line-200 bg-surface pr-9 pl-9 text-body-sm font-semibold text-ink-900 hover:bg-brand-50"
      >
        <option value={1}>Học kỳ 1 · {year}</option>
        <option value={2}>Học kỳ 2 · {year}</option>
      </select>
      <span className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2 text-ink-600" aria-hidden>
        ▾
      </span>
    </div>
  );
}

function Notifications() {
  const { state } = useAppData();
  const now = useNow();
  const { open: popOpen, toggle: popToggle, close: popClose, rootRef: popRootRef, triggerRef: popTriggerRef } = usePopover();
  const reminders = useMemo(() => (state.data && now ? buildDashboard(state.data, now).reminders : []), [state.data, now]);
  const count = reminders.length;

  return (
    <div ref={popRootRef} className="relative">
      <button
        ref={popTriggerRef}
        type="button"
        onClick={popToggle}
        aria-expanded={popOpen}
        aria-haspopup="dialog"
        aria-label={`Thông báo: ${count} nhắc việc`}
        className="relative inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full border border-line-200 bg-surface px-3 text-body-sm font-semibold text-ink-900 hover:bg-brand-50"
      >
        <Bell className="size-[18px]" aria-hidden />
        <span className="hidden xl:inline">{count} thông báo</span>
        {count > 0 && (
          <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-danger-fill px-1 text-caption font-bold text-white xl:hidden" aria-hidden>
            {count}
          </span>
        )}
      </button>
      {popOpen && (
        <div role="dialog" aria-label="Nhắc việc" className="absolute right-0 z-40 mt-2 w-[min(360px,calc(100vw-32px))] rounded-lg bg-surface p-2 shadow-raised">
          <p className="px-2 pt-1 pb-2 text-caption font-semibold text-ink-500">Nhắc việc tạo trên máy này</p>
          {count === 0 ? (
            <p className="px-2 pb-2 text-body-sm text-ink-700">Không có việc cần nhắc. Tuyệt vời!</p>
          ) : (
            <ul className="flex flex-col gap-1">
              {reminders.map((r) => (
                <li key={r.id} className="flex items-center justify-between gap-2 rounded-md px-2 py-2 hover:bg-surface-alt">
                  <span className="text-body-sm text-ink-900">{r.text}</span>
                  {r.action && (
                    <Link href={r.action.href} onClick={() => popClose()} className="inline-flex min-h-11 shrink-0 items-center rounded-full bg-brand-150 px-3 text-caption font-semibold text-brand-700 hover:bg-brand-200">
                      {r.action.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function Topbar() {
  const pathname = usePathname();
  const title = findNavItem(pathname)?.vi ?? "Sprout";
  const [mobileSearch, setMobileSearch] = useState(false);

  return (
    <header className="print:hidden sticky top-0 z-30 bg-app/85 backdrop-blur-md md:static md:bg-transparent md:backdrop-blur-none">
      {/* ≥ 768 */}
      <div className="mx-auto hidden h-[68px] w-full max-w-[1440px] items-center gap-3 px-[var(--sp-content-px)] md:flex">
        <div className="w-[380px] min-w-[120px] shrink">
          <SearchBox />
        </div>
        <div className="flex-1" />
        <div className="flex shrink-0 items-center gap-3 whitespace-nowrap">
          <SemesterPicker />
          <ThemePill />
          <MaskPill />
          <Notifications />
        </div>
      </div>
      {/* < 768 */}
      <div className="flex h-14 items-center gap-2 px-4 md:hidden">
        {mobileSearch ? (
          <SearchBox autoFocus onClose={() => setMobileSearch(false)} />
        ) : (
          <>
            <Link href="/" aria-label="Sprout — Trang chủ" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full">
              <SproutMark size={28} />
            </Link>
            <p className="flex-1 truncate text-body font-bold text-ink-900">{title}</p>
            <button type="button" onClick={() => setMobileSearch(true)} className="grid size-11 place-items-center rounded-full text-ink-700 hover:bg-brand-100" aria-label="Tìm kiếm">
              <Search className="size-5" aria-hidden />
            </button>
            <ThemeIconButton />
            <MaskIconButton />
            <Notifications />
          </>
        )}
      </div>
    </header>
  );
}

export { SemesterPicker };
