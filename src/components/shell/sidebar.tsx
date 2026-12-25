"use client";
/**
 * Sidebar (03-design.md 3.1): đầy đủ 220px (≥1280) và rail 72px (768–1279, có nút mở lớp phủ).
 */
import { Download, Lightbulb, LogOut, PanelLeftClose, PanelLeftOpen, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useId, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Avatar, SoonChip, SproutLogo, SproutMark } from "@/components/ui/primitives";
import { NAV_ITEMS, SETTINGS_ITEM, findNavItem, type NavItem } from "@/config/nav";
import { SAMPLE_TIPS } from "@/data/sample/static-cards";
import { downloadBackup } from "@/lib/client/backup-actions";
import { useNow } from "@/lib/client/clock";
import { useAppData } from "@/lib/client/data-context";
import { signOut } from "@/lib/client/session";
import { useFocusTrap } from "@/lib/client/use-focus-trap";
import { usePopover } from "@/lib/client/use-popover";

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GV";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
}

function NavLink({ item, active, compact, onNavigate }: { item: NavItem; active: boolean; compact: boolean; onNavigate?: () => void }) {
  const Icon = item.icon;
  if (compact) {
    return (
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        title={`${item.vi}${item.ready ? "" : " (Sắp có)"}`}
        className={`grid size-12 place-items-center rounded-lg transition-colors ${active ? "bg-brand-200 text-brand-700" : "text-ink-600 hover:bg-brand-100"}`}
      >
        <Icon className="size-5" aria-hidden />
        <span className="sr-only">
          {item.vi}
          {item.ready ? "" : " (Sắp có)"}
        </span>
      </Link>
    );
  }
  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-12 items-center gap-2.5 rounded-lg px-2.5 py-[6px] transition-colors ${active ? "bg-brand-200 text-brand-700" : "text-ink-600 hover:bg-brand-100"}`}
    >
      <Icon className="size-5 shrink-0" aria-hidden />
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="text-body-sm font-semibold break-words">{item.vi}</span>
        <span className={`text-caption ${active ? "text-brand-700" : "text-ink-500"}`} lang="en">
          {item.en}
        </span>
      </span>
      {!item.ready && (
        <span className="shrink-0">
          <SoonChip />
        </span>
      )}
    </Link>
  );
}

function TeacherCard({ compact }: { compact: boolean }) {
  const { state, repo, reload } = useAppData();
  const router = useRouter();
  const toast = useToast();
  const { open: popOpen, toggle: popToggle, close: popClose, rootRef: popRootRef, triggerRef: popTriggerRef } = usePopover();
  const menuId = useId();
  const teacher = state.data?.teacher;
  const homeroom = state.data?.classes.find((c) => c.id === teacher?.homeroomClassId);
  const name = teacher ? `${teacher.honorific} ${teacher.displayName}` : "Giáo viên";
  const role = homeroom ? `Chủ nhiệm ${homeroom.name}` : "Giáo viên";

  const doBackup = async () => {
    popClose();
    try {
      const file = await downloadBackup(repo);
      await reload();
      toast("success", `Đã tạo file sao lưu ${file}. Nên cất file vào Google Drive hoặc USB.`);
    } catch {
      toast("error", "Chưa sao lưu được. Cô/thầy thử lại giúp nhé.");
    }
  };
  const doSignOut = () => {
    signOut();
    router.replace("/login");
  };

  return (
    <div ref={popRootRef} className="relative">
      <div className={`flex items-center gap-1 rounded-[16px] bg-surface ${compact ? "justify-center p-1" : "p-2 pl-2.5 shadow-card"}`}>
        <button
          ref={popTriggerRef}
          type="button"
          onClick={popToggle}
          aria-expanded={popOpen}
          aria-controls={menuId}
          className={`flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-lg text-left hover:bg-brand-50 ${compact ? "justify-center" : "pr-1"}`}
          title={compact ? name : undefined}
        >
          <Avatar initials={initialsOf(teacher?.displayName ?? "")} seed="teacher" size={compact ? 40 : 36} />
          {!compact && (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="line-clamp-2 text-body-sm font-bold break-words text-ink-900">{name}</span>
              <span className="line-clamp-2 text-caption break-words text-ink-500">{role}</span>
            </span>
          )}
          {compact && <span className="sr-only">{name} — mở menu</span>}
        </button>
        {!compact && (
          <Link href="/cai-dat" className="grid size-11 shrink-0 place-items-center rounded-full text-ink-600 hover:bg-brand-100" aria-label="Cài đặt" title="Cài đặt">
            <Settings className="size-5" aria-hidden />
          </Link>
        )}
      </div>
      {popOpen && (
        <div id={menuId} className={`absolute bottom-full z-50 mb-2 w-60 rounded-lg bg-surface p-1.5 shadow-raised ${compact ? "left-0" : "left-0 right-0 w-auto"}`}>
          <Link href="/cai-dat" onClick={() => popClose()} className="flex min-h-11 items-center gap-2 rounded-md px-3 text-body-sm hover:bg-brand-100">
            <Settings className="size-4 text-ink-600" aria-hidden /> Hồ sơ &amp; cài đặt
          </Link>
          <button type="button" onClick={doBackup} className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left text-body-sm hover:bg-brand-100">
            <Download className="size-4 text-ink-600" aria-hidden /> Sao lưu ngay
          </button>
          <button type="button" onClick={doSignOut} className="flex min-h-11 w-full items-center gap-2 rounded-md px-3 text-left text-body-sm text-danger-700 hover:bg-danger-50">
            <LogOut className="size-4" aria-hidden /> Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}

function TipCard() {
  const now = useNow();
  const tip = SAMPLE_TIPS[now ? now.getDate() % SAMPLE_TIPS.length : 0];
  return (
    <div className="rounded-xl bg-brand-150 p-3.5 [@media(max-height:759px)]:hidden">
      <p className="flex items-center gap-1.5 text-[14px] font-bold text-brand-700">
        <Lightbulb className="size-4" aria-hidden /> Mẹo hôm nay · Tip
      </p>
      <p className="mt-1 text-caption text-ink-700">{tip}</p>
      {/* Không có nút "Viết nhận xét": nhận xét không bắt buộc định kỳ (khoản 2 Điều 22 Điều lệ trường) */}
      <Link href="/cai-dat#du-lieu" className="mt-2 inline-flex min-h-11 items-center rounded-full bg-brand-600 px-3 text-caption font-semibold text-white hover:bg-brand-fill-hover">
        Mở phần Dữ liệu
      </Link>
    </div>
  );
}

export function Sidebar({ variant, onNavigate }: { variant: "full" | "rail"; onNavigate?: () => void }) {
  const pathname = usePathname();
  const current = findNavItem(pathname);
  const compact = variant === "rail";

  return (
    <nav aria-label="Điều hướng chính" className={`flex h-full flex-col ${compact ? "items-center gap-1 px-3 py-5" : "gap-1 px-3.5 py-[22px]"}`}>
      {compact ? (
        <Link href="/" onClick={onNavigate} title="Sprout · Trang chủ" className="mb-4 grid size-12 place-items-center rounded-lg hover:bg-brand-100">
          <SproutMark size={32} />
          <span className="sr-only">Sprout · Trang chủ</span>
        </Link>
      ) : (
        <Link href="/" onClick={onNavigate} className="mb-5 ml-2 block w-fit rounded-md" aria-label="Sprout — về Trang chủ">
          <SproutLogo height={36} />
          <span className="mt-1 block text-caption text-ink-500" lang="en">
            Grow every lesson
          </span>
        </Link>
      )}

      <ul className={`flex flex-col gap-1 ${compact ? "items-center" : ""}`}>
        {NAV_ITEMS.map((item) => (
          <li key={item.key}>
            <NavLink item={item} active={current?.key === item.key} compact={compact} onNavigate={onNavigate} />
          </li>
        ))}
        {compact && (
          <li>
            <NavLink item={SETTINGS_ITEM} active={current?.key === "settings"} compact onNavigate={onNavigate} />
          </li>
        )}
      </ul>

      <div className="min-h-4 flex-1" />
      {!compact && <TipCard />}
      <div className={compact ? "" : "mt-3"}>
        <TeacherCard compact={compact} />
      </div>
    </nav>
  );
}

/** Rail 72px + nút mở sidebar đầy đủ dạng lớp phủ (768–1279). */
export function RailWithDrawer() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);
  // M-05: focus vào drawer khi mở, khoá Tab trong drawer, Esc đóng, trả focus về nút mở.
  useFocusTrap(dialogRef, open, close);

  return (
    <>
      <div className="flex h-full flex-col">
        <button
          ref={openerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở thanh điều hướng đầy đủ"
          aria-expanded={open}
          className="mx-auto mt-3 grid size-11 place-items-center rounded-full text-ink-600 hover:bg-brand-100"
        >
          <PanelLeftOpen className="size-5" aria-hidden />
        </button>
        <div className="min-h-0 flex-1">
          <Sidebar variant="rail" />
        </div>
      </div>
      {open && (
        <div className="fixed inset-0 z-50" key={pathname}>
          <div aria-hidden className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Điều hướng" className="absolute inset-y-0 left-0 w-[260px] overflow-y-auto bg-surface shadow-pop outline-none">
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Thu gọn thanh điều hướng"
              className="absolute top-3 right-3 z-10 grid size-11 place-items-center rounded-full text-ink-600 hover:bg-brand-100"
            >
              <PanelLeftClose className="size-5" aria-hidden />
            </button>
            <Sidebar variant="full" onNavigate={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}
