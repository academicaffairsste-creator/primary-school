"use client";
/** Thanh tab dưới cho điện thoại < 768 (03-design.md mục 10). */
import { Ellipsis, LogOut, UserCheck, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { NAV_ITEMS, SETTINGS_ITEM, findNavItem } from "@/config/nav";
import { useAppData } from "@/lib/client/data-context";
import { signOut } from "@/lib/client/session";
import { useFocusTrap } from "@/lib/client/use-focus-trap";
import { SemesterPicker } from "./topbar";

export function MobileTabBar() {
  const pathname = usePathname();
  const router = useRouter();
  const current = findNavItem(pathname)?.key;
  const [sheet, setSheet] = useState(false);
  const { state } = useAppData();
  const homeroomId = state.data?.teacher?.homeroomClassId ?? "5a";

  const sheetRef = useRef<HTMLDivElement>(null);
  const closeSheet = useCallback(() => setSheet(false), []);
  useFocusTrap(sheetRef, sheet, closeSheet);

  const home = NAV_ITEMS[0];
  const classes = NAV_ITEMS[1];
  const grades = NAV_ITEMS[3];
  const more = [...NAV_ITEMS.filter((i) => !["home", "classes", "gradebook"].includes(i.key)), SETTINGS_ITEM];

  const tab = (item: typeof home) => {
    const Icon = item.icon;
    const active = current === item.key;
    return (
      <Link href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-caption font-semibold ${active ? "text-brand-700" : "text-ink-600"}`}>
        <span className="relative">
          <Icon className="size-5" aria-hidden />
          {!item.ready && <span className="absolute -top-1 -right-2 size-2 rounded-full bg-warning-700 ring-2 ring-surface" aria-hidden />}
        </span>
        <span>
          {item.vi}
          {!item.ready && <span className="block text-[13px] leading-4 font-normal text-ink-500">Sắp có</span>}
        </span>
      </Link>
    );
  };

  return (
    <>
      <nav aria-label="Điều hướng chính" className="print:hidden fixed inset-x-0 bottom-0 z-40 border-t border-line-100 bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="flex h-[var(--sp-tabbar-h)] items-center px-1">
          {tab(home)}
          {tab(classes)}
          <div className="flex flex-1 justify-center">
            <Link
              href={`/lop/${homeroomId}/diem-danh`}
              className="-mt-6 grid size-14 place-items-center rounded-full bg-brand-600 text-white shadow-raised"
              aria-label="Điểm danh lớp chủ nhiệm"
            >
              <UserCheck className="size-6" aria-hidden />
            </Link>
          </div>
          {tab(grades)}
          <button type="button" onClick={() => setSheet(true)} aria-expanded={sheet} className="flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 text-caption font-semibold text-ink-600">
            <Ellipsis className="size-5" aria-hidden />
            Thêm
          </button>
        </div>
      </nav>

      {sheet && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div aria-hidden className="absolute inset-0 bg-ink-900/45" onClick={() => setSheet(false)} />
          <div ref={sheetRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Thêm" className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-3xl bg-surface p-4 outline-none pb-[calc(16px+env(safe-area-inset-bottom))] shadow-pop">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line-200" aria-hidden />
            <div className="mb-2 flex items-center justify-between">
              <p className="text-h3 font-bold">Thêm</p>
              <button type="button" onClick={() => setSheet(false)} className="grid size-11 place-items-center rounded-full hover:bg-surface-muted" aria-label="Đóng">
                <X className="size-5" aria-hidden />
              </button>
            </div>
            <div className="mb-3">
              <SemesterPicker />
            </div>
            <ul className="grid grid-cols-2 gap-2">
              {more.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.key}>
                    <Link href={item.href} onClick={() => setSheet(false)} className="flex min-h-12 items-center gap-2 rounded-lg bg-surface-alt px-3 text-body-sm font-semibold text-ink-900 hover:bg-brand-100">
                      <Icon className="size-5 text-ink-600" aria-hidden />
                      <span className="flex-1">{item.vi}</span>
                      {!item.ready && <span className="text-caption font-normal text-ink-500">Sắp có</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={() => {
                signOut();
                router.replace("/login");
              }}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-lg border border-danger-700 text-body-sm font-semibold text-danger-700"
            >
              <LogOut className="size-4" aria-hidden /> Đăng xuất
            </button>
          </div>
        </div>
      )}
    </>
  );
}
