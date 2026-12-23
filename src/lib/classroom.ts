/**
 * Logic thuần cho lớp học / học sinh / điểm danh (không đụng IndexedDB, không đụng React) → test được.
 * Quy ước:
 * - "Đang học" = chưa có `leftAt`. Em đã chuyển đi vẫn nằm trong dữ liệu (giữ hồ sơ) nhưng không tính sĩ số.
 * - Điểm danh theo ngày: em chỉ có mặt trong danh sách từ `joinedAt` (nếu có) đến TRƯỚC `leftAt`.
 * - "Muộn" (M) vẫn tính là có mặt. Không xếp hạng học sinh.
 */
import { effectiveMaxClassSize } from "@/config/school-rules";
import { addDays, isWeekend, parseISODate, toISODate } from "./date";
import {
  fullNameOf,
  type AppData,
  type AttendanceMark,
  type AttendanceRecord,
  type StudentRecord,
} from "./db/types";

// ---------------------------------------------------------------------------
// Danh sách học sinh
// ---------------------------------------------------------------------------

export const isLeft = (s: StudentRecord): boolean => !!s.leftAt;

/** Học sinh của lớp (kể cả đã chuyển đi), theo STT. */
export function studentsOfClass(data: Pick<AppData, "students">, classId: string): StudentRecord[] {
  return data.students.filter((s) => s.classId === classId).sort((a, b) => a.order - b.order);
}

/** Học sinh đang học (không tính em đã chuyển đi). */
export function activeStudents(data: Pick<AppData, "students">, classId: string): StudentRecord[] {
  return studentsOfClass(data, classId).filter((s) => !isLeft(s));
}

/** Học sinh thuộc danh sách điểm danh của một ngày: đã vào lớp và chưa chuyển đi. */
export function studentsOnDate(data: Pick<AppData, "students">, classId: string, dateISO: string): StudentRecord[] {
  return studentsOfClass(data, classId).filter((s) => (!s.joinedAt || s.joinedAt <= dateISO) && (!s.leftAt || dateISO < s.leftAt));
}

/** Bỏ dấu + chữ thường, "đ" → "d": để tìm "nguyen khang" ra "Nguyễn Minh Khang". */
export function normalizeVN(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}

export type RosterFilter = "all" | "concern" | "group" | "left";

export interface RosterQuery {
  filter: RosterFilter;
  /** Tổ 1–4 khi filter = "group" */
  group?: number;
  query?: string;
  /** Mã HS "Cần quan tâm" tính cả em vắng ≥ ngưỡng (do dashboard.concernStudents trả về). Mặc định chỉ xét cờ GV. */
  concernIds?: ReadonlySet<string>;
}

/** Lọc + tìm tên. "Đã chuyển đi" tách riêng; các bộ lọc khác chỉ gồm em đang học. */
export function filterRoster(students: StudentRecord[], q: RosterQuery): StudentRecord[] {
  const needle = q.query ? normalizeVN(q.query) : "";
  return students.filter((s) => {
    if (q.filter === "left") {
      if (!isLeft(s)) return false;
    } else {
      if (isLeft(s)) return false;
      if (q.filter === "concern" && !(s.flagged || q.concernIds?.has(s.id))) return false;
      if (q.filter === "group" && s.group !== q.group) return false;
    }
    if (needle && !normalizeVN(fullNameOf(s)).includes(needle)) return false;
    return true;
  });
}

export function groupCounts(students: StudentRecord[]): Map<number, number> {
  const map = new Map<number, number>();
  for (const s of students) {
    if (isLeft(s) || !s.group) continue;
    map.set(s.group, (map.get(s.group) ?? 0) + 1);
  }
  return map;
}

// ---------------------------------------------------------------------------
// Sĩ số
// ---------------------------------------------------------------------------

export interface ClassSize {
  count: number;
  max: number;
  over: boolean;
  /** Số chỗ còn lại (≥ 0) */
  free: number;
}

export function classSize(data: Pick<AppData, "students" | "settings">, classId: string): ClassSize {
  const max = effectiveMaxClassSize(data.settings?.maxClassSize);
  const count = activeStudents(data, classId).length;
  return { count, max, over: count > max, free: Math.max(0, max - count) };
}

/** Thêm một em nữa thì lớp có vượt sĩ số không? (cảnh báo, không chặn) */
export function wouldExceed(data: Pick<AppData, "students" | "settings">, classId: string): { next: number; max: number; exceeds: boolean } {
  const { count, max } = classSize(data, classId);
  return { next: count + 1, max, exceeds: count + 1 > max };
}

// ---------------------------------------------------------------------------
// Tạo / sửa học sinh
// ---------------------------------------------------------------------------

const pad3 = (n: number) => String(n).padStart(3, "0");

/** Mã & STT kế tiếp của lớp (không tái dùng số của em đã chuyển đi hoặc đã xoá giữa chừng). */
export function nextStudentIdentity(students: StudentRecord[], classId: string, className: string): { id: string; code: string; order: number } {
  const own = students.filter((s) => s.classId === classId);
  const order = own.reduce((m, s) => Math.max(m, s.order), 0) + 1;
  let n = order;
  const ids = new Set(students.map((s) => s.id));
  while (ids.has(`${classId}-${pad3(n)}`)) n++;
  return { id: `${classId}-${pad3(n)}`, code: `${className}-${pad3(n)}`, order };
}

/** Tách "Nguyễn Minh Khang" → họ / đệm / tên (từ đầu = họ, từ cuối = tên, còn lại = đệm). */
export function splitVietnameseName(full: string): { familyName: string; middleName: string; givenName: string } | null {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  if (parts.length < 2) return null;
  return { familyName: parts[0], middleName: parts.slice(1, -1).join(" "), givenName: parts[parts.length - 1] };
}

/** Tag mang tính ghi nhận tích cực / cần hỗ trợ / trung tính — chỉ để tô màu, không phải xếp loại. */
export function tagTone(tag: string): "positive" | "support" | "neutral" {
  const t = normalizeVN(tag);
  if (t.startsWith("can ")) return "support";
  if (["cham chi", "tich cuc", "giup do ban", "tien bo", "sang tao", "tu tin"].includes(t)) return "positive";
  return "neutral";
}

/** Chuẩn hoá SĐT: chỉ giữ chữ số (và dấu + đầu). */
export function normalizePhone(raw: string): string {
  const t = raw.trim();
  return (t.startsWith("+") ? "+" : "") + t.replace(/\D/g, "");
}

/** "0123100137" → "0123 ••• 137" (che 3 số giữa). Số ngắn hơn 7 ký tự: che hết trừ 2 số cuối. */
export function maskPhone(phone: string): string {
  const d = phone.replace(/\s/g, "");
  if (d.length >= 8) return `${d.slice(0, 4)} ••• ${d.slice(-3)}`;
  return d.length > 2 ? "•".repeat(d.length - 2) + d.slice(-2) : d;
}

// ---------------------------------------------------------------------------
// Chuyển đi / hoàn tác
// ---------------------------------------------------------------------------

export type DateCheck = { ok: true } | { ok: false; message: string };

export function checkTransferDate(s: StudentRecord, dateISO: string, todayISO: string): DateCheck {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return { ok: false, message: "Cô nhập ngày chuyển đi (ví dụ 02/12/2026)." };
  if (dateISO > todayISO) return { ok: false, message: "Ngày chuyển đi chưa tới. Chọn hôm nay hoặc ngày đã qua." };
  if (s.joinedAt && dateISO < s.joinedAt) return { ok: false, message: "Ngày chuyển đi không thể trước ngày em vào lớp." };
  return { ok: true };
}

export function applyTransferOut(s: StudentRecord, p: { date: string; toSchool?: string; note?: string }): StudentRecord {
  return { ...s, leftAt: p.date, toSchool: p.toSchool?.trim() || undefined, leaveNote: p.note?.trim() || undefined };
}

export function undoTransferOut(s: StudentRecord): StudentRecord {
  const { leftAt, toSchool, leaveNote, ...rest } = s;
  void leftAt;
  void toSchool;
  void leaveNote;
  return rest;
}

// ---------------------------------------------------------------------------
// Điểm danh
// ---------------------------------------------------------------------------

/** Trạng thái hiển thị: C = có mặt, V = vắng (kèm P/K), M = muộn. */
export type AttState = "C" | "V" | "M";

export interface DraftEntry {
  state: AttState;
  /** Chỉ có nghĩa khi state = "V" */
  sub: "P" | "K";
  reason: string;
}

export type AttendanceDraft = Record<string, DraftEntry>;

export const DEFAULT_ENTRY: DraftEntry = { state: "C", sub: "P", reason: "" };

/** Dựng bản nháp từ bản ghi đã lưu (hoặc "cả lớp có mặt" nếu chưa điểm danh). */
export function draftFromRecord(students: StudentRecord[], rec: AttendanceRecord | undefined): AttendanceDraft {
  const draft: AttendanceDraft = {};
  for (const s of students) {
    const mark = rec?.records[s.id];
    draft[s.id] = {
      state: mark === "P" || mark === "K" ? "V" : mark === "M" ? "M" : "C",
      sub: mark === "K" ? "K" : "P",
      reason: mark === "P" || mark === "K" ? (rec?.reasons?.[s.id] ?? "") : "",
    };
  }
  return draft;
}

/** Bản nháp → dữ liệu lưu. Chỉ ghi em vắng/muộn; lý do chỉ cho em vắng và bỏ khi rỗng. */
export function draftToRecord(draft: AttendanceDraft): { records: Record<string, AttendanceMark>; reasons: Record<string, string> } {
  const records: Record<string, AttendanceMark> = {};
  const reasons: Record<string, string> = {};
  for (const [id, e] of Object.entries(draft)) {
    if (e.state === "V") {
      records[id] = e.sub;
      const r = e.reason.trim();
      if (r) reasons[id] = r;
    } else if (e.state === "M") {
      records[id] = "M";
    }
  }
  return { records, reasons };
}

export function setAllPresent(draft: AttendanceDraft): AttendanceDraft {
  return Object.fromEntries(Object.keys(draft).map((id) => [id, { ...DEFAULT_ENTRY }]));
}

export interface DraftSummary {
  total: number;
  present: number; // có mặt = C + M
  absent: number; // vắng = V
  excused: number;
  unexcused: number;
  late: number;
}

export function summarizeDraft(draft: AttendanceDraft): DraftSummary {
  const entries = Object.values(draft);
  const absent = entries.filter((e) => e.state === "V");
  const late = entries.filter((e) => e.state === "M").length;
  return {
    total: entries.length,
    present: entries.length - absent.length,
    absent: absent.length,
    excused: absent.filter((e) => e.sub === "P").length,
    unexcused: absent.filter((e) => e.sub === "K").length,
    late,
  };
}

/** Hai trạng thái có cùng ý nghĩa lưu trữ không? (lý do/phân loại phép chỉ so khi đang vắng) */
function sameEntry(a: DraftEntry, b: DraftEntry): boolean {
  if (a.state !== b.state) return false;
  if (a.state !== "V") return true;
  return a.sub === b.sub && a.reason.trim() === b.reason.trim();
}

/** Mã các em khác với bản đã lưu. */
export function changedIds(current: AttendanceDraft, saved: AttendanceDraft): string[] {
  return Object.keys(current).filter((id) => !saved[id] || !sameEntry(current[id], saved[id]));
}

/** Ngày điểm danh hợp lệ: không ở tương lai. */
export function canTakeAttendanceOn(dateISO: string, todayISO: string): DateCheck {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateISO)) return { ok: false, message: "Ngày không hợp lệ." };
  if (dateISO > todayISO) return { ok: false, message: "Chưa tới ngày này nên chưa điểm danh được." };
  return { ok: true };
}

/** Ngày học liền trước/sau (bỏ qua Thứ Bảy, Chủ nhật). */
export function shiftSchoolDay(dateISO: string, direction: -1 | 1): string {
  let d = addDays(parseISODate(dateISO), direction);
  while (isWeekend(d)) d = addDays(d, direction);
  return toISODate(d);
}

/** Dòng tóm tắt "Vắng 2 · Muộn 1" hoặc "Cả lớp có mặt". */
export function summaryText(s: DraftSummary): string {
  if (s.absent + s.late === 0) return "Cả lớp có mặt";
  const parts: string[] = [];
  if (s.absent) parts.push(`Vắng ${s.absent}`);
  if (s.late) parts.push(`Muộn ${s.late}`);
  return parts.join(" · ");
}

/** Trạng thái điểm danh một ngày của một em, để vẽ ô tuần: C/P/K/M hoặc null (chưa điểm danh / ngoài danh sách). */
export function markOnDate(data: Pick<AppData, "attendance">, student: StudentRecord, classId: string, dateISO: string): "C" | AttendanceMark | null {
  const rec = data.attendance.find((a) => a.classId === classId && a.date === dateISO);
  if (!rec) return null;
  if ((student.joinedAt && dateISO < student.joinedAt) || (student.leftAt && dateISO >= student.leftAt)) return null;
  return rec.records[student.id] ?? "C";
}

/** Thứ Hai → Thứ Sáu của tuần chứa `dateISO`. */
export function weekDays(dateISO: string): string[] {
  const d = parseISODate(dateISO);
  const wd = d.getDay() === 0 ? 7 : d.getDay();
  const monday = addDays(d, 1 - wd);
  return Array.from({ length: 5 }, (_, i) => toISODate(addDays(monday, i)));
}

export interface MonthAttendance {
  month: string; // YYYY-MM
  /** Số buổi lớp có điểm danh trong tháng mà em thuộc danh sách */
  days: number;
  present: number; // C + M
  excused: number;
  unexcused: number;
  late: { date: string }[];
  absences: { date: string; mark: "P" | "K"; reason?: string }[];
}

/** Điểm danh của MỘT em theo tháng (chỉ so em với chính em). Chỉ tính các buổi lớp đã điểm danh và em thuộc danh sách. */
export function studentMonthlyAttendance(data: Pick<AppData, "attendance">, student: StudentRecord): MonthAttendance[] {
  const map = new Map<string, MonthAttendance>();
  const recs = data.attendance.filter((a) => a.classId === student.classId).sort((a, b) => a.date.localeCompare(b.date));
  for (const a of recs) {
    if ((student.joinedAt && a.date < student.joinedAt) || (student.leftAt && a.date >= student.leftAt)) continue;
    const month = a.date.slice(0, 7);
    const m = map.get(month) ?? { month, days: 0, present: 0, excused: 0, unexcused: 0, late: [], absences: [] };
    m.days++;
    const mark = a.records[student.id];
    if (mark === "P" || mark === "K") {
      if (mark === "P") m.excused++;
      else m.unexcused++;
      m.absences.push({ date: a.date, mark, reason: a.reasons?.[student.id] });
    } else {
      m.present++;
      if (mark === "M") m.late.push({ date: a.date });
    }
    map.set(month, m);
  }
  return [...map.values()];
}
