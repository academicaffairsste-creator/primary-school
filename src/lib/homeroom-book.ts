/**
 * Sổ chủ nhiệm + báo cáo một học sinh + ghi chép công tác chủ nhiệm (M4). Hàm thuần → test được.
 * Nguyên tắc (QĐ 15, 16): gom dữ liệu đã có trong app để in; không xếp hạng, không điểm trung bình,
 * không so sánh học sinh. Học sinh chuyển đi vẫn có trong bản in, ghi "Đã chuyển đi ngày …" (QĐ 18).
 */
import { SCHOOL_RULES } from "@/config/school-rules";
import { studentMonthlyAttendance, studentsOfClass, type MonthAttendance } from "./classroom";
import { addDays, parseISODate, toISODate } from "./date";
import type { AppData, ClassRecord, CommentRecord, HomeroomNoteKind, HomeroomNoteRecord, SettingsRecord, StudentRecord } from "./db/types";

// ---------------------------------------------------------------------------
// Khoảng thời gian
// ---------------------------------------------------------------------------

export type PeriodKind = "hk1" | "hk2" | "year" | "custom";

export interface DateRange {
  from: string;
  to: string;
}

export interface PeriodChoice {
  kind: PeriodKind;
  /** Chỉ dùng khi kind = "custom" */
  custom?: DateRange;
}

/** Ngày đầu / ngày cuối (theo kế hoạch) của học kỳ hoặc cả năm, tính từ ngày bắt đầu tuần 1. */
export function plannedRange(settings: Pick<SettingsRecord, "week1Start">, kind: Exclude<PeriodKind, "custom">): DateRange {
  const start = parseISODate(settings.week1Start);
  const w1 = SCHOOL_RULES.semesterWeeks[1];
  const w2 = SCHOOL_RULES.semesterWeeks[2];
  if (kind === "hk1") return { from: toISODate(start), to: toISODate(addDays(start, w1 * 7 - 1)) };
  if (kind === "hk2") return { from: toISODate(addDays(start, w1 * 7)), to: toISODate(addDays(start, (w1 + w2) * 7 - 1)) };
  return { from: toISODate(start), to: toISODate(addDays(start, (w1 + w2) * 7 - 1)) };
}

/** Khoảng áp dụng: cắt "đến" bằng hôm nay (không in tương lai). Khoảng tuỳ chọn sai thứ tự được hoán đổi. */
export function resolveRange(settings: Pick<SettingsRecord, "week1Start">, choice: PeriodChoice, todayISO: string): DateRange {
  let r: DateRange;
  if (choice.kind === "custom") {
    const c = choice.custom ?? { from: settings.week1Start, to: todayISO };
    r = c.from <= c.to ? c : { from: c.to, to: c.from };
  } else {
    r = plannedRange(settings, choice.kind);
  }
  const to = r.to < todayISO ? r.to : todayISO;
  return { from: r.from, to: to < r.from ? r.from : to };
}

/** Các tháng (YYYY-MM) từ đầu đến cuối khoảng. */
export function monthsInRange(range: DateRange): string[] {
  const out: string[] = [];
  let y = Number(range.from.slice(0, 4));
  let m = Number(range.from.slice(5, 7));
  const endKey = range.to.slice(0, 7);
  for (let guard = 0; guard < 36; guard++) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push(key);
    if (key >= endKey) break;
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

export const inRange = (dateISO: string, r: DateRange) => dateISO >= r.from && dateISO <= r.to;

// ---------------------------------------------------------------------------
// Đầu tờ in: tên trường, phòng GD&ĐT (đọc từ Cài đặt)
// ---------------------------------------------------------------------------

export interface DocHeader {
  /** "PHÒNG GD&ĐT QUẬN 1" hoặc chỗ trống "PHÒNG GD&ĐT [Tên phòng]" */
  office: string;
  school: string;
  /** Còn thiếu thông tin trong Cài đặt (để nhắc, không chặn in) */
  missing: boolean;
}

export function docHeader(settings: Pick<SettingsRecord, "schoolName" | "districtOffice"> | null | undefined): DocHeader {
  const office = settings?.districtOffice?.trim();
  const school = settings?.schoolName?.trim();
  return {
    office: office ? office.toLocaleUpperCase("vi") : "PHÒNG GD&ĐT [Tên phòng]",
    school: school ? school.toLocaleUpperCase("vi") : "TRƯỜNG TIỂU HỌC [Tên trường]",
    missing: !office || !school,
  };
}

// ---------------------------------------------------------------------------
// Ghi chép công tác chủ nhiệm
// ---------------------------------------------------------------------------

export const NOTE_KINDS: { id: HomeroomNoteKind; label: string; short: string }[] = [
  { id: "meeting", label: "Họp phụ huynh", short: "Họp PH" },
  { id: "incident", label: "Sự việc", short: "Sự việc" },
  { id: "other", label: "Khác", short: "Khác" },
];

export const noteKindLabel = (k: HomeroomNoteKind) => NOTE_KINDS.find((x) => x.id === k)?.label ?? "Khác";

export const MAX_NOTE_LENGTH = 2000;

export type NoteCheck = { ok: true; note: HomeroomNoteRecord } | { ok: false; field: "date" | "text"; message: string };

/** Kiểm tra và dựng bản ghi ghi chép. Nội dung bắt buộc; ngày không ở tương lai. */
export function buildNote(
  input: { classId: string; date: string; kind: HomeroomNoteKind; studentId?: string; text: string },
  todayISO: string,
  now: Date,
  existingId?: string,
): NoteCheck {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return { ok: false, field: "date", message: "Cô chọn ngày của ghi chép." };
  if (input.date > todayISO) return { ok: false, field: "date", message: "Ngày này chưa tới. Chọn hôm nay hoặc ngày đã qua." };
  const text = input.text.trim();
  if (!text) return { ok: false, field: "text", message: "Cô nhập nội dung ghi chép." };
  if (text.length > MAX_NOTE_LENGTH) return { ok: false, field: "text", message: `Nội dung dài quá ${MAX_NOTE_LENGTH} ký tự. Cô rút gọn giúp.` };
  return {
    ok: true,
    note: {
      id: existingId ?? `hn-${now.getTime()}`,
      classId: input.classId,
      date: input.date,
      kind: input.kind,
      studentId: input.studentId || undefined,
      text,
      createdAt: now.toISOString(),
    },
  };
}

export function notesOfClass(data: Pick<AppData, "homeroomNotes">, classId: string): HomeroomNoteRecord[] {
  return data.homeroomNotes.filter((n) => n.classId === classId).sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
}

// ---------------------------------------------------------------------------
// Sổ chủ nhiệm
// ---------------------------------------------------------------------------

export type BookSection = "cover" | "info" | "roster" | "movement" | "attendance" | "notes" | "comments" | "results";

/** Thứ tự in. Các mục đánh số (không gồm bìa); "Nhận xét theo ngày" mặc định tắt. */
export const BOOK_SECTIONS: { id: BookSection; label: string; hint?: string; defaultOn: boolean; numbered: boolean }[] = [
  { id: "cover", label: "Trang bìa", defaultOn: true, numbered: false },
  { id: "info", label: "Thông tin lớp, GVCN", defaultOn: true, numbered: true },
  { id: "roster", label: "Danh sách HS, phụ huynh", defaultOn: true, numbered: true },
  { id: "movement", label: "Biến động sĩ số", defaultOn: true, numbered: true },
  { id: "attendance", label: "Điểm danh theo tháng", defaultOn: true, numbered: true },
  { id: "notes", label: "Ghi chép công tác CN", defaultOn: true, numbered: true },
  { id: "comments", label: "Nhận xét theo ngày", hint: "Mặc định tắt", defaultOn: false, numbered: true },
  { id: "results", label: "Tổng hợp kết quả", hint: "Số lượng từ Sổ theo dõi kết quả", defaultOn: true, numbered: true },
];

export const DEFAULT_BOOK_SECTIONS: BookSection[] = BOOK_SECTIONS.filter((s) => s.defaultOn).map((s) => s.id);

export interface Movement {
  date: string;
  studentName: string;
  kind: "out" | "in";
  school?: string;
  note?: string;
}

export interface AttendanceRow {
  student: StudentRecord;
  byMonth: Record<string, { excused: number; unexcused: number }>;
  excused: number;
  unexcused: number;
}

export interface BookData {
  cls: ClassRecord;
  range: DateRange;
  schoolYear: string;
  teacherName: string;
  /** Sĩ số đầu năm học (em có mặt từ ngày bắt đầu năm học, kể cả em sau đó chuyển đi) */
  initialSize: number;
  /** Sĩ số tại cuối khoảng thời gian */
  currentSize: number;
  movedIn: number;
  movedOut: number;
  /** Em có trong lớp trong khoảng: đang học theo STT, rồi em đã chuyển đi */
  roster: StudentRecord[];
  movements: Movement[];
  months: string[];
  attendance: AttendanceRow[];
  notes: HomeroomNoteRecord[];
  comments: { student: StudentRecord; items: CommentRecord[] }[];
}

/** Có trong lớp tại ngày `dateISO` (đã vào lớp, chưa chuyển đi). */
export function presentOn(s: StudentRecord, dateISO: string): boolean {
  return (!s.joinedAt || s.joinedAt <= dateISO) && (!s.leftAt || dateISO < s.leftAt);
}

export function buildHomeroomBook(data: AppData, classId: string, range: DateRange): BookData | null {
  const cls = data.classes.find((c) => c.id === classId);
  const settings = data.settings;
  if (!cls || !settings) return null;
  const all = studentsOfClass(data, classId);
  const nameOf = (s: StudentRecord) => [s.familyName, s.middleName, s.givenName].filter(Boolean).join(" ");

  const initialSize = all.filter((s) => !s.joinedAt || s.joinedAt <= settings.week1Start).length;
  const currentSize = all.filter((s) => presentOn(s, range.to)).length;

  const roster = all
    .filter((s) => (!s.joinedAt || s.joinedAt <= range.to) && (!s.leftAt || s.leftAt >= range.from))
    .sort((a, b) => Number(!!a.leftAt) - Number(!!b.leftAt) || a.order - b.order);

  const movements: Movement[] = [];
  for (const s of all) {
    if (s.transferredIn && s.joinedAt && inRange(s.joinedAt, range)) movements.push({ date: s.joinedAt, studentName: nameOf(s), kind: "in", school: s.fromSchool });
    if (s.leftAt && inRange(s.leftAt, range)) movements.push({ date: s.leftAt, studentName: nameOf(s), kind: "out", school: s.toSchool, note: s.leaveNote });
  }
  movements.sort((a, b) => a.date.localeCompare(b.date) || a.studentName.localeCompare(b.studentName, "vi"));

  const months = monthsInRange(range);
  const records = data.attendance.filter((a) => a.classId === classId && inRange(a.date, range));
  const attendance: AttendanceRow[] = roster.map((s) => {
    const byMonth: AttendanceRow["byMonth"] = {};
    for (const m of months) byMonth[m] = { excused: 0, unexcused: 0 };
    let excused = 0;
    let unexcused = 0;
    for (const a of records) {
      if (!presentOn(s, a.date)) continue;
      const mark = a.records[s.id];
      if (mark !== "P" && mark !== "K") continue; // "M" (muộn) tính là có mặt
      const cell = byMonth[a.date.slice(0, 7)];
      if (!cell) continue;
      if (mark === "P") {
        cell.excused++;
        excused++;
      } else {
        cell.unexcused++;
        unexcused++;
      }
    }
    return { student: s, byMonth, excused, unexcused };
  });

  const notes = data.homeroomNotes
    .filter((n) => n.classId === classId && inRange(n.date, range))
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));

  const commentsByStudent = roster
    .map((student) => ({
      student,
      items: data.comments.filter((c) => c.studentId === student.id && inRange(c.date, range)).sort((a, b) => a.date.localeCompare(b.date)),
    }))
    .filter((x) => x.items.length > 0);

  return {
    cls,
    range,
    schoolYear: settings.schoolYear,
    teacherName: data.teacher?.fullName ?? "",
    initialSize,
    currentSize,
    movedIn: movements.filter((m) => m.kind === "in").length,
    movedOut: movements.filter((m) => m.kind === "out").length,
    roster,
    movements,
    months,
    attendance,
    notes,
    comments: commentsByStudent,
  };
}

/** Chế độ in SĐT phụ huynh: đầy đủ / che 3 số giữa / không in. */
export type PhoneMode = "full" | "masked" | "none";

export function phoneForPrint(phone: string | undefined, mode: PhoneMode): string {
  if (!phone || mode === "none") return "";
  const d = phone.replace(/\s/g, "");
  if (mode === "full") return /^\d{10}$/.test(d) ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : d;
  if (d.length >= 8) return `${d.slice(0, 4)} ••• ${d.slice(-3)}`;
  return d.length > 2 ? "•".repeat(d.length - 2) + d.slice(-2) : d;
}

// ---------------------------------------------------------------------------
// Báo cáo một học sinh (chỉ thông tin của riêng em — US-06)
// ---------------------------------------------------------------------------

export interface StudentReport {
  student: StudentRecord;
  range: DateRange;
  months: MonthAttendance[];
  totals: { days: number; present: number; excused: number; unexcused: number; late: number };
  comments: CommentRecord[];
}

export function buildStudentReport(data: AppData, studentId: string, range: DateRange): StudentReport | null {
  const student = data.students.find((s) => s.id === studentId);
  if (!student) return null;
  const attendance = data.attendance.filter((a) => a.classId === student.classId && inRange(a.date, range));
  const months = studentMonthlyAttendance({ attendance }, student);
  const totals = months.reduce(
    (t, m) => ({ days: t.days + m.days, present: t.present + m.present, excused: t.excused + m.excused, unexcused: t.unexcused + m.unexcused, late: t.late + m.late.length }),
    { days: 0, present: 0, excused: 0, unexcused: 0, late: 0 },
  );
  const comments = data.comments.filter((c) => c.studentId === studentId && inRange(c.date, range)).sort((a, b) => b.date.localeCompare(a.date));
  return { student, range, months, totals, comments };
}
