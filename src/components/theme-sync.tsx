"use client";
/**
 * Giữ `data-theme` trên <html> đúng khi app đang mở: bấm nút Giao diện, qua mốc 18:00/06:00 (đồng hồ dùng chung
 * `useNow`), đổi giờ máy. Lần tải đầu do script trong <head> đặt (không nháy); component này chỉ đổi khi có thay đổi.
 */
import { useEffect } from "react";
import { useNow } from "@/lib/client/clock";
import { useBannerMode } from "@/lib/client/prefs";
import { resolveTheme, THEME_COLOR } from "@/lib/theme";

export function ThemeSync() {
  const mode = useBannerMode();
  const now = useNow();
  const theme = now ? resolveTheme(mode, now) : null;
  useEffect(() => {
    if (!theme) return;
    const root = document.documentElement;
    if (root.getAttribute("data-theme") !== theme) {
      root.classList.add("sp-theme-anim");
      root.setAttribute("data-theme", theme);
      window.setTimeout(() => root.classList.remove("sp-theme-anim"), 300);
    }
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", THEME_COLOR[theme]));
  }, [theme]);
  return null;
}
