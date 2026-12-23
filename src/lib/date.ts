/** Tiện ích ngày giờ, dùng giờ địa phương của máy giáo viên. */

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" theo giờ địa phương (không dùng toISOString vì lệch múi giờ). */
export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Chuỗi YYYY-MM-DD có phải ngày có thật (không có 31/02)? */
export function isRealISODate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = parseISODate(s);
  return !Number.isNaN(d.getTime()) && toISODate(d) === s;
}

export function addDays(date: Date, days: number): Date {
  const d = new Date(date.getTime());
  d.setDate(d.getDate() + days);
  return d;
}

/** "02/12/2026" */
export function formatDateVN(date: Date): string {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** "02/12" */
export function formatDayMonth(date: Date): string {
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** "07:32" */
export function formatTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const WEEKDAYS = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

/** "Thứ Tư, 02/12/2026" */
export function formatLongDateVN(date: Date): string {
  return `${WEEKDAYS[date.getDay()]}, ${formatDateVN(date)}`;
}

/** 1 = Thứ Hai … 7 = Chủ nhật */
export function isoWeekday(date: Date): number {
  const d = date.getDay();
  return d === 0 ? 7 : d;
}

export function isWeekend(date: Date): boolean {
  return isoWeekday(date) >= 6;
}

/** "HH:MM" → số phút từ 00:00 */
export function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return h * 60 + m;
}

/** Tuần học thứ mấy, tính từ ngày bắt đầu tuần 1 (thường là Thứ Hai). Trước tuần 1 trả 0. */
export function schoolWeekNumber(date: Date, week1StartISO: string): number {
  const start = parseISODate(week1StartISO);
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((day.getTime() - start.getTime()) / 86_400_000);
  if (diffDays < 0) return 0;
  return Math.floor(diffDays / 7) + 1;
}

/** Số ngày (làm tròn xuống) giữa 2 thời điểm. */
export function daysBetween(from: Date, to: Date): number {
  return Math.floor((to.getTime() - from.getTime()) / 86_400_000);
}
