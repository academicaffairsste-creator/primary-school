"use client";
/**
 * Khung app (03-design.md mục 6): kiểm tra phiên giả lập, nạp dữ liệu, sidebar/rail/tab bar theo 3 mức màn hình.
 */
import { CircleAlert, Info, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/primitives";
import { AppDataProvider, useAppData } from "@/lib/client/data-context";
import { hideSampleBanner, useSampleBannerHidden } from "@/lib/client/prefs";
import { useSession } from "@/lib/client/session";
import { MaskBanner } from "./mask-toggle";
import { MobileTabBar } from "./mobile-tabbar";
import { RailWithDrawer, Sidebar } from "./sidebar";
import { Topbar } from "./topbar";

function FullScreenLoading() {
  return (
    <div className="grid min-h-dvh place-items-center" role="status" aria-live="polite">
      <span className="text-body-sm text-ink-500">Đang mở Sprout…</span>
    </div>
  );
}

function SampleDataBanner() {
  const { state } = useAppData();
  const hidden = useSampleBannerHidden();
  if (hidden || state.status !== "ready" || !state.data.meta?.isSample) return null;
  return (
    <div className="mb-4 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-violet-50 py-1.5 pr-1 pl-4 text-body-sm text-violet-700 print:hidden">
      <Info className="size-4 shrink-0" aria-hidden />
      <p className="flex-1">Bạn đang xem dữ liệu mẫu (lớp 5A hư cấu, 35 học sinh).</p>
      <Link href="/cai-dat#du-lieu" className="inline-flex min-h-11 items-center rounded-full px-3 font-semibold underline underline-offset-2 hover:bg-violet-100">
        Bắt đầu lớp thật
      </Link>
      <button type="button" onClick={hideSampleBanner} className="grid size-11 place-items-center rounded-full hover:bg-violet-100" aria-label="Ẩn băng dữ liệu mẫu trong phiên này">
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}

function DataError() {
  const { state, reload } = useAppData();
  if (state.status !== "error") return null;
  return (
    <div role="alert" className="mb-4 rounded-2xl bg-danger-50 p-4 text-body-sm text-danger-700">
      <p className="flex items-center gap-2 font-semibold">
        <CircleAlert className="size-5" aria-hidden /> Không đọc được dữ liệu trên máy này.
      </p>
      <p className="mt-1 text-ink-700">
        Cô/thầy thử tải lại trang, hoặc khôi phục từ file sao lưu. Nếu đang mở ở chế độ ẩn danh, trình duyệt có thể đang chặn lưu dữ liệu.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button onClick={() => reload()}>Thử lại</Button>
        <Link href="/cai-dat#du-lieu" className="inline-flex min-h-11 items-center rounded-full border border-line-200 bg-surface px-5 font-semibold text-ink-900">
          Khôi phục
        </Link>
      </div>
      <details className="mt-2 text-caption text-ink-500">
        <summary className="cursor-pointer">Chi tiết</summary>
        {state.error}
      </details>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const session = useSession();
  const router = useRouter();

  useEffect(() => {
    if (session === null) router.replace("/login");
  }, [session, router]);

  if (!session) return <FullScreenLoading />;

  return (
    <AppDataProvider>
      <a href="#noi-dung" className="sr-only z-[70] rounded-full bg-brand-600 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:inline-flex focus:min-h-11 focus:items-center">
        Bỏ qua điều hướng
      </a>
      <div className="flex min-h-dvh">
        {/* ≥ 1280: sidebar đầy đủ */}
        <aside className="sticky top-0 hidden h-dvh w-[var(--sp-sidebar-w)] print:hidden shrink-0 overflow-y-auto border-r border-line-100 bg-surface/70 xl:block">
          <Sidebar variant="full" />
        </aside>
        {/* 768–1279: rail */}
        <aside className="sticky top-0 hidden h-dvh w-[var(--sp-rail-w)] print:hidden shrink-0 overflow-y-auto border-r border-line-100 bg-surface/70 md:block xl:hidden">
          <RailWithDrawer />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main id="noi-dung" tabIndex={-1} className="print:!p-0 mx-auto w-full max-w-[1440px] flex-1 px-[var(--sp-content-px)] pt-2 pb-[calc(var(--sp-tabbar-h)+32px)] outline-none md:pb-8">
            <DataError />
            <SampleDataBanner />
            <MaskBanner />
            {children}
          </main>
        </div>
      </div>
      <MobileTabBar />
    </AppDataProvider>
  );
}
