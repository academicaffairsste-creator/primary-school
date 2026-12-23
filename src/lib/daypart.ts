/**
 * Logic ngày/đêm dùng chung cho trang đăng nhập và banner Trang chủ.
 * Theo 03-design.md mục 2.9:
 *   - Ngày: 06:00 – 17:59
 *   - Đêm : 18:00 – 05:59
 * Lời chào chia nhỏ hơn: sáng 05:00–10:59, trưa 11:00–12:59, chiều 13:00–17:59, tối 18:00–04:59.
 * Mọi hàm ở đây thuần (không đọc đồng hồ), nhận `Date` từ bên ngoài để dễ test.
 */

export type Daypart = "day" | "night";
/** Tuỳ chọn ở trang đăng nhập: Tự động / Ngày / Đêm */
export type DaypartMode = "auto" | "day" | "night";
/** Tuỳ chọn banner Trang chủ: Theo giờ / Luôn ban ngày / Luôn ban đêm */
export type BannerMode = "auto" | "day" | "night";

export const DAY_START_HOUR = 6;
export const NIGHT_START_HOUR = 18;

export function getDaypart(date: Date): Daypart {
  const h = date.getHours();
  return h >= DAY_START_HOUR && h < NIGHT_START_HOUR ? "day" : "night";
}

export function resolveDaypart(mode: DaypartMode | BannerMode, date: Date): Daypart {
  if (mode === "day" || mode === "night") return mode;
  return getDaypart(date);
}

export type Greeting = "sáng" | "trưa" | "chiều" | "tối";

export function getGreetingPart(date: Date): Greeting {
  const h = date.getHours();
  if (h >= 5 && h < 11) return "sáng";
  if (h >= 11 && h < 13) return "trưa";
  if (h >= 13 && h < 18) return "chiều";
  return "tối";
}

export function getGreeting(date: Date): string {
  return `Chào buổi ${getGreetingPart(date)}`;
}

/** Thời điểm chuyển ngày/đêm kế tiếp (06:00 hoặc 18:00), theo giờ máy. */
export function nextDaypartBoundary(date: Date): Date {
  const next = new Date(date.getTime());
  next.setSeconds(0, 0);
  const h = date.getHours();
  if (h < DAY_START_HOUR) {
    next.setHours(DAY_START_HOUR, 0, 0, 0);
  } else if (h < NIGHT_START_HOUR) {
    next.setHours(NIGHT_START_HOUR, 0, 0, 0);
  } else {
    next.setDate(next.getDate() + 1);
    next.setHours(DAY_START_HOUR, 0, 0, 0);
  }
  return next;
}

export function msUntilNextBoundary(date: Date): number {
  return Math.max(0, nextDaypartBoundary(date).getTime() - date.getTime());
}
