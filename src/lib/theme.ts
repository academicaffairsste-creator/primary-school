/**
 * Giao diện Sáng/Tối toàn app. Nguồn duy nhất là tuỳ chọn "Giao diện" (khoá `sprout.bannerMode`):
 *   Tự động = theo giờ (đêm 18:00–05:59 → tối), Ngày = sáng, Đêm = tối.
 * Hàm thuần, nhận `Date` từ ngoài để dễ test. Xem _workspace/03-design-dark.md.
 */
import { DAY_START_HOUR, NIGHT_START_HOUR, resolveDaypart, type BannerMode } from "@/lib/daypart";

/** Khoá localStorage của tuỳ chọn "Giao diện" (giữ tên cũ để không mất cài đặt). */
export const THEME_MODE_KEY = "sprout.bannerMode";

export type Theme = "light" | "dark";

/** Màu thanh trình duyệt (mobile) theo giao diện. */
export const THEME_COLOR: Record<Theme, string> = { light: "#1f7d47", dark: "#0f1a16" };

export function resolveTheme(mode: BannerMode, date: Date): Theme {
  return resolveDaypart(mode, date) === "night" ? "dark" : "light";
}

/**
 * Đoạn JS chạy trong <head> TRƯỚC khi vẽ: đặt data-theme lên <html> để không nháy sáng → tối.
 * Cùng quy tắc với `resolveTheme` (mốc giờ lấy từ cùng hằng số).
 */
export function themeInitScript(storageKey: string): string {
  return (
    `(function(){try{var m=null;try{m=localStorage.getItem(${JSON.stringify(storageKey)})}catch(e){}` +
    `var h=new Date().getHours();` +
    `var n=m==="night"||(m!=="day"&&!(h>=${DAY_START_HOUR}&&h<${NIGHT_START_HOUR}));` +
    `var t=n?"dark":"light";var d=document.documentElement;d.setAttribute("data-theme",t);` +
    `var c=document.querySelector('meta[name="theme-color"]');if(c)c.setAttribute("content",t==="dark"?${JSON.stringify(THEME_COLOR.dark)}:${JSON.stringify(THEME_COLOR.light)});` +
    `}catch(e){}})();`
  );
}
