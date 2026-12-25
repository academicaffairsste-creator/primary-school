"use client";
/**
 * Nút chuyển giao diện ở topbar: Tự động (theo giờ) → Ngày → Đêm → Tự động.
 * Áp dụng cho TOÀN app (nền sáng/tối) và banner chào ở Trang chủ (rùa biển / đom đóm). Lưu trên máy này.
 */
import { Moon, Sun, SunMoon } from "lucide-react";
import { useDaypart } from "@/lib/client/clock";
import { setBannerMode, useBannerMode } from "@/lib/client/prefs";
import type { BannerMode } from "@/lib/daypart";

const NEXT: Record<BannerMode, BannerMode> = { auto: "day", day: "night", night: "auto" };
const LABEL: Record<BannerMode, string> = { auto: "Tự động", day: "Ngày", night: "Đêm" };
const ICON = { auto: SunMoon, day: Sun, night: Moon } as const;

/** Trạng thái và thuộc tính chung của hai dạng nút. */
function useThemeButton() {
  const mode = useBannerMode();
  const part = useDaypart(mode);
  const now = mode === "auto" && part ? ` (đang ${part === "night" ? "tối" : "sáng"})` : "";
  const title = `Giao diện: ${LABEL[mode]}${now}. Bấm để chuyển sang ${LABEL[NEXT[mode]]}.`;
  return { mode, Icon: ICON[mode], buttonProps: { type: "button", title, "aria-label": title, onClick: () => setBannerMode(NEXT[mode]) } as const };
}

/** Ở giao diện tối nút "Đêm" dùng nền tối riêng (viền + chữ xanh lá sáng), không dùng ink-900 vì ink-900 đã đảo sáng. */
const NIGHT_PILL = "border-line-200 bg-surface-muted text-leaf-300 hover:bg-surface-raised";

/** Dạng viên thuốc có chữ (≥ 768). */
export function ThemePill() {
  const { mode, Icon, buttonProps } = useThemeButton();
  return (
    <button
      {...buttonProps}
      className={`inline-flex h-11 items-center gap-2 rounded-full border px-3.5 text-body-sm font-semibold ${
        mode === "night" ? NIGHT_PILL : "border-line-200 bg-surface text-ink-900 hover:bg-brand-50"
      }`}
    >
      <Icon className="size-[18px]" aria-hidden />
      <span className="hidden xl:inline">{LABEL[mode]}</span>
    </button>
  );
}

/** Nút biểu tượng (< 768). */
export function ThemeIconButton() {
  const { mode, Icon, buttonProps } = useThemeButton();
  return (
    <button
      {...buttonProps}
      className={`grid size-11 place-items-center rounded-full ${mode === "night" ? "bg-surface-muted text-leaf-300" : "text-ink-700 hover:bg-brand-100"}`}
    >
      <Icon className="size-5" aria-hidden />
    </button>
  );
}
