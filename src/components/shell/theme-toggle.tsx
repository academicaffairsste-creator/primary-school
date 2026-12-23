"use client";
/**
 * Nút chuyển giao diện Ngày / Đêm ở topbar: Tự động (theo giờ) → Ngày → Đêm → Tự động.
 * Đổi banner chào và linh vật ở Trang chủ (rùa biển / đom đóm). Lưu trên máy này.
 */
import { Moon, Sun, SunMoon } from "lucide-react";
import { setBannerMode, useBannerMode } from "@/lib/client/prefs";
import type { BannerMode } from "@/lib/daypart";

const NEXT: Record<BannerMode, BannerMode> = { auto: "day", day: "night", night: "auto" };
const LABEL: Record<BannerMode, string> = { auto: "Tự động", day: "Ngày", night: "Đêm" };
const ICON = { auto: SunMoon, day: Sun, night: Moon } as const;

function title(mode: BannerMode) {
  return `Giao diện Trang chủ: ${LABEL[mode]}. Bấm để chuyển sang ${LABEL[NEXT[mode]]}.`;
}

/** Dạng viên thuốc có chữ (≥ 768). */
export function ThemePill() {
  const mode = useBannerMode();
  const Icon = ICON[mode];
  return (
    <button
      type="button"
      title={title(mode)}
      aria-label={title(mode)}
      onClick={() => setBannerMode(NEXT[mode])}
      className={`inline-flex h-11 items-center gap-2 rounded-full border px-3.5 text-body-sm font-semibold ${
        mode === "night" ? "border-ink-900 bg-ink-900 text-white hover:bg-ink-650" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-50"
      }`}
    >
      <Icon className="size-[18px]" aria-hidden />
      <span className="hidden xl:inline">{LABEL[mode]}</span>
    </button>
  );
}

/** Nút biểu tượng (< 768). */
export function ThemeIconButton() {
  const mode = useBannerMode();
  const Icon = ICON[mode];
  return (
    <button
      type="button"
      title={title(mode)}
      aria-label={title(mode)}
      onClick={() => setBannerMode(NEXT[mode])}
      className={`grid size-11 place-items-center rounded-full ${mode === "night" ? "bg-ink-900 text-white" : "text-ink-700 hover:bg-brand-100"}`}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}
