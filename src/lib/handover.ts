/**
 * Bàn giao học sinh lên lớp 6 (M8, US-21, QĐ 19). Hàm thuần → test được.
 * Phiếu = 4 nội dung: Toán, Tiếng Việt, Tiếng Anh, phẩm chất – năng lực nổi trội (+ ô Hoàn thành chương trình, chỉ đọc).
 * Điền sẵn từ kết quả MỚI NHẤT trong Sổ theo dõi; giáo viên sửa tự do. Không điểm trung bình, không xếp hạng.
 */
import { ACTIVE_ASSESSMENT_CONFIG, type AssessmentConfig } from "@/config/assessment";
import { HANDOVER } from "@/config/handover";
import { indexResults, periodOf, type ResultIndex } from "./assessment";
import { normalizeVN } from "./classroom";
import { safeCell, toCsv } from "./roster-io";
import { fullNameOf, type ClassRecord, type HandoverRecord, type HandoverStatus, type ResultRecord, type ExemptionRecord, type StudentRecord, type SubjectResult } from "./db/types";

export const handoverId = (studentId: string) => studentId;

/** Lớp này có bàn giao lên lớp 6 không: lớp chủ nhiệm của khối cuối cấp. */
export function appliesToClass(cls: Pick<ClassRecord, "role" | "grade">): boolean {
  return cls.role === "homeroom" && cls.grade === HANDOVER.fromGrade;
}

// ---------------------------------------------------------------------------
// Điền sẵn từ Sổ theo dõi
// ---------------------------------------------------------------------------

export interface Prefill {
  /** id môn → kết quả mới nhất của môn đó */
  subjects: Record<string, SubjectResult>;
  /** id môn → kỳ đã lấy số liệu */
  basedOn: Record<string, string>;
  /** Môn em được miễn (theo Sổ theo dõi) */
  exempt: string[];
  /** Phẩm chất/năng lực mà giáo viên đã đánh giá mức tích cực ("Tốt") ở kỳ mới nhất có đánh giá */
  suggestions: string[];
  /** Hoàn thành chương trình tiểu học (kỳ cuối năm) */
  completion: "yes" | "no" | undefined;
}

const cellHasData = (c: SubjectResult | undefined): c is SubjectResult => !!c && (c.level !== undefined || c.score !== undefined || (c.comment ?? "").trim() !== "");

export function prefillFor(studentId: string, idx: ResultIndex, config: AssessmentConfig = ACTIVE_ASSESSMENT_CONFIG): Prefill {
  const subjects: Prefill["subjects"] = {};
  const basedOn: Prefill["basedOn"] = {};
  const exempt: string[] = [];
  const periodsDesc = [...config.periods].reverse();
  for (const sid of HANDOVER.subjectIds) {
    if (idx.isExempt(studentId, sid)) {
      exempt.push(sid);
      continue;
    }
    for (const p of periodsDesc) {
      const c = idx.subject(studentId, p.id, sid);
      if (cellHasData(c)) {
        const cell: SubjectResult = {};
        if (c.level !== undefined) cell.level = c.level;
        if (c.score !== undefined) cell.score = c.score;
        if ((c.comment ?? "").trim() !== "") cell.comment = c.comment!.trim();
        subjects[sid] = cell;
        basedOn[sid] = p.id;
        break;
      }
    }
  }
  const positive = new Set(config.qualityLevels.filter((l) => l.tone === "positive" || l.tone === "excellent").map((l) => l.code));
  const qPeriod = periodsDesc.find((p) => {
    const r = idx.get(studentId, p.id);
    return r && (Object.keys(r.qualities).length > 0 || Object.keys(r.competencies).length > 0);
  });
  const suggestions: string[] = [];
  if (qPeriod) {
    const r = idx.get(studentId, qPeriod.id)!;
    for (const item of config.qualities.items) if (positive.has(r.qualities[item] ?? "")) suggestions.push(item);
    for (const g of config.competencyGroups) for (const item of g.items) if (positive.has(r.competencies[item] ?? "")) suggestions.push(item);
  }
  const completion = idx.get(studentId, config.completion.periodId)?.completion;
  return { subjects, basedOn, exempt, suggestions, completion };
}

/** Phiếu mới (chưa lưu) điền sẵn từ Sổ theo dõi; ô chữ để trống. */
export function newSheet(classId: string, studentId: string, prefill: Prefill, nowISO: string): HandoverRecord {
  return { id: handoverId(studentId), classId, studentId, status: "todo", subjects: structuredCopy(prefill.subjects), basedOn: { ...prefill.basedOn }, strengths: "", note: "", updatedAt: nowISO };
}

function structuredCopy<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** Nội dung đang xem/sửa: bản đã lưu, hoặc phiếu mới điền sẵn. */
export function sheetOf(record: HandoverRecord | undefined, classId: string, studentId: string, prefill: Prefill, nowISO: string): HandoverRecord {
  return record ?? newSheet(classId, studentId, prefill, nowISO);
}

/** Nội dung để IN: chưa có bản lưu → điền sẵn mức/điểm từ Sổ nhưng để trống nhận xét và các ô chữ (mockup: "phiếu chưa soạn để trống phần nhận xét"). */
export function printableSheet(record: HandoverRecord | undefined, classId: string, studentId: string, prefill: Prefill, nowISO: string): HandoverRecord {
  if (record) return record;
  const base = newSheet(classId, studentId, prefill, nowISO);
  const subjects: Record<string, SubjectResult> = {};
  for (const [sid, c] of Object.entries(base.subjects)) {
    const cell: SubjectResult = {};
    if (c.level !== undefined) cell.level = c.level;
    if (c.score !== undefined) cell.score = c.score;
    if (Object.keys(cell).length) subjects[sid] = cell;
  }
  return { ...base, subjects };
}

// ---------------------------------------------------------------------------
// Sửa phiếu
// ---------------------------------------------------------------------------

export type HandoverPatch =
  | { type: "level"; subjectId: string; level: string | null }
  | { type: "score"; subjectId: string; score: number | null }
  | { type: "comment"; subjectId: string; text: string }
  | { type: "strengths"; text: string }
  | { type: "note"; text: string }
  | { type: "status"; status: HandoverStatus }
  | { type: "refill"; prefill: Prefill };

function tidyCell(c: SubjectResult): SubjectResult | undefined {
  const out: SubjectResult = {};
  if (c.level !== undefined) out.level = c.level;
  if (c.score !== undefined) out.score = c.score;
  if (c.comment !== undefined && c.comment !== "") out.comment = c.comment;
  return Object.keys(out).length ? out : undefined;
}

export function applyHandoverPatch(h: HandoverRecord, patch: HandoverPatch, nowISO: string): HandoverRecord {
  const next: HandoverRecord = { ...h, subjects: { ...h.subjects }, updatedAt: nowISO };
  const setCell = (sid: string, f: (c: SubjectResult) => SubjectResult) => {
    const cell = tidyCell(f({ ...(h.subjects[sid] ?? {}) }));
    if (cell) next.subjects[sid] = cell;
    else delete next.subjects[sid];
  };
  switch (patch.type) {
    case "level":
      setCell(patch.subjectId, (c) => {
        if (patch.level === null) delete c.level;
        else c.level = patch.level;
        return c;
      });
      break;
    case "score":
      setCell(patch.subjectId, (c) => {
        if (patch.score === null) delete c.score;
        else c.score = patch.score;
        return c;
      });
      break;
    case "comment":
      setCell(patch.subjectId, (c) => {
        c.comment = patch.text.slice(0, HANDOVER.maxCommentLength);
        return c;
      });
      break;
    case "strengths":
      next.strengths = patch.text.slice(0, HANDOVER.maxTextLength);
      break;
    case "note":
      next.note = patch.text.slice(0, HANDOVER.maxTextLength);
      break;
    case "status":
      next.status = patch.status;
      return next;
    case "refill": {
      // Điền lại: chỉ ghi đè ô của môn CÓ dữ liệu trong Sổ; ô khác giữ nguyên. Không đụng phần chữ do giáo viên viết.
      next.basedOn = { ...(h.basedOn ?? {}) };
      for (const [sid, cell] of Object.entries(patch.prefill.subjects)) {
        next.subjects[sid] = { ...cell };
        next.basedOn[sid] = patch.prefill.basedOn[sid];
      }
      break;
    }
  }
  // Có nội dung mà còn "Chưa soạn" → "Đang soạn". "Đã xong" giữ nguyên (giáo viên tự quyết).
  if (next.status === "todo") next.status = "doing";
  return next;
}

/** Thêm một phẩm chất/năng lực vào ô nội dung (không thêm trùng, không cắt giữa chữ). */
export function addStrength(text: string, item: string): string {
  const cur = text.trim();
  if (normalizeVN(cur).includes(normalizeVN(item))) return text;
  const joined = cur ? `${cur.replace(/[.,;\s]+$/u, "")}, ${item}` : item;
  return joined.length > HANDOVER.maxTextLength ? text : joined;
}

/** Chuẩn hoá phiếu trước khi ghi: chỉ giữ môn trong phiếu, mức hợp lệ, điểm số nguyên trong thang, cắt chữ dài. */
export function sanitizeHandover(h: HandoverRecord, config: AssessmentConfig = ACTIVE_ASSESSMENT_CONFIG): HandoverRecord {
  const subjects: Record<string, SubjectResult> = {};
  const levels = new Set(config.subjectLevels.map((l) => l.code));
  for (const sid of HANDOVER.subjectIds) {
    const c = h.subjects[sid];
    if (!c) continue;
    const cell: SubjectResult = {};
    if (c.level !== undefined && levels.has(c.level)) cell.level = c.level;
    if (c.score !== undefined && Number.isInteger(c.score) && c.score >= config.score.min && c.score <= config.score.max) cell.score = c.score;
    const comment = (c.comment ?? "").trim().slice(0, HANDOVER.maxCommentLength);
    if (comment) cell.comment = comment;
    if (Object.keys(cell).length) subjects[sid] = cell;
  }
  const basedOn: Record<string, string> = {};
  for (const [sid, pid] of Object.entries(h.basedOn ?? {})) if ((HANDOVER.subjectIds as readonly string[]).includes(sid) && periodOf(config, pid)) basedOn[sid] = pid;
  const out: HandoverRecord = { ...h, subjects, strengths: h.strengths.trim().slice(0, HANDOVER.maxTextLength), note: h.note.trim().slice(0, HANDOVER.maxTextLength) };
  if (Object.keys(basedOn).length) out.basedOn = basedOn;
  else delete out.basedOn;
  return out;
}

// ---------------------------------------------------------------------------
// Ghi nguồn số liệu, hoàn thành chương trình
// ---------------------------------------------------------------------------

/** Câu ghi nguồn số liệu ở chân phiếu / đầu phiếu. */
export function sourceNote(h: Pick<HandoverRecord, "subjects" | "basedOn">, config: AssessmentConfig = ACTIVE_ASSESSMENT_CONFIG): string {
  const used = HANDOVER.subjectIds.filter((sid) => cellHasData(h.subjects[sid]));
  if (used.length === 0) return "Chưa có kết quả các môn trong Sổ theo dõi.";
  const fromSo = used.filter((sid) => h.basedOn?.[sid]);
  if (fromSo.length === 0) return "Số liệu do giáo viên nhập.";
  const periods = [...new Set(fromSo.map((sid) => h.basedOn![sid]))];
  const labelOf = (pid: string) => periodOf(config, pid)?.label ?? pid;
  const finalId = config.completion.periodId;
  if (periods.length === 1 && periods[0] === finalId) return `Nguồn: kết quả ${labelOf(finalId)} trong Sổ theo dõi.`;
  const detail = periods.length === 1 ? labelOf(periods[0]) : fromSo.map((sid) => `${HANDOVER.subjectLabels[sid] ?? sid}: ${labelOf(h.basedOn![sid])}`).join("; ");
  return `Chưa có kết quả ${labelOf(finalId).toLocaleLowerCase("vi")}. Số liệu lấy từ kết quả mới nhất trong Sổ theo dõi (${detail}).`;
}

export function completionText(c: "yes" | "no" | undefined): string {
  return c === "yes" ? "Đã hoàn thành chương trình tiểu học" : c === "no" ? "Chưa hoàn thành chương trình tiểu học" : "Chưa xác định";
}

// ---------------------------------------------------------------------------
// Tiến độ, thống kê số lượng
// ---------------------------------------------------------------------------

export interface SheetProgressItem {
  key: string;
  label: string;
  filled: boolean;
}

/** 4 mục của phiếu đã có nội dung chưa (môn được miễn tính là đã xong). */
export function sheetProgress(h: HandoverRecord, exempt: readonly string[]): SheetProgressItem[] {
  const items: SheetProgressItem[] = HANDOVER.subjectIds.map((sid) => ({ key: sid, label: HANDOVER.subjectLabels[sid] ?? sid, filled: exempt.includes(sid) || cellHasData(h.subjects[sid]) }));
  items.push({ key: "strengths", label: "Phẩm chất – năng lực nổi trội", filled: h.strengths.trim() !== "" });
  return items;
}

export const statusOf = (r: HandoverRecord | undefined): HandoverStatus => r?.status ?? "todo";

export interface HandoverCounts {
  todo: number;
  doing: number;
  done: number;
  total: number;
}

/** Số phiếu theo trạng thái cho các học sinh đang học (em chưa có bản ghi = Chưa soạn). */
export function countByStatus(students: readonly Pick<StudentRecord, "id">[], records: readonly HandoverRecord[]): HandoverCounts {
  const by = new Map(records.map((r) => [r.studentId, r]));
  const c: HandoverCounts = { todo: 0, doing: 0, done: 0, total: students.length };
  for (const s of students) c[statusOf(by.get(s.id))]++;
  return c;
}

// ---------------------------------------------------------------------------
// Hạn bàn giao (giáo viên tự nhập; mặc định trống và không nhắc)
// ---------------------------------------------------------------------------

export type DeadlineCheck = { ok: true; value: string | undefined } | { ok: false; message: string };

export function checkDeadlineInput(raw: string): DeadlineCheck {
  const t = raw.trim();
  if (!t) return { ok: true, value: undefined };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) return { ok: false, message: "Nhập ngày đúng dạng ngày/tháng/năm." };
  const [y, m, d] = t.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return { ok: false, message: "Ngày này không có trong lịch." };
  if (y < 2000 || y > 2100) return { ok: false, message: "Năm nên nằm trong khoảng 2000–2100." };
  return { ok: true, value: t };
}

const utcDay = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return Date.UTC(y, m - 1, d) / 86_400_000;
};

export type DeadlineInfo = { state: "none" } | { state: "set"; date: string; daysLeft: number; passed: boolean; remindFrom: string; reminding: boolean };

export function deadlineInfo(deadline: string | undefined, todayISO: string, remindDays: number = HANDOVER.remindDaysBefore): DeadlineInfo {
  if (!deadline || !/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return { state: "none" };
  const daysLeft = utcDay(deadline) - utcDay(todayISO);
  const from = new Date((utcDay(deadline) - remindDays) * 86_400_000);
  const remindFrom = `${from.getUTCFullYear()}-${String(from.getUTCMonth() + 1).padStart(2, "0")}-${String(from.getUTCDate()).padStart(2, "0")}`;
  return { state: "set", date: deadline, daysLeft, passed: daysLeft < 0, remindFrom, reminding: daysLeft <= remindDays };
}

/** Nhắc ở Trang chủ: chỉ khi ĐÃ nhập hạn, đã tới thời điểm nhắc và còn phiếu chưa xong. */
export function handoverReminder(
  deadline: string | undefined,
  todayISO: string,
  counts: HandoverCounts,
  classId: string,
): { id: string; text: string; action: { label: string; href: string } } | null {
  const info = deadlineInfo(deadline, todayISO);
  if (info.state !== "set" || !info.reminding || counts.total === 0 || counts.done >= counts.total) return null;
  const left = counts.total - counts.done;
  const when = info.passed ? "Đã qua hạn bàn giao lên lớp 6" : info.daysLeft === 0 ? "Hôm nay là hạn bàn giao lên lớp 6" : `Còn ${info.daysLeft} ngày đến hạn bàn giao lên lớp 6`;
  return { id: "handover", text: `${when}: còn ${left}/${counts.total} phiếu chưa xong`, action: { label: "Mở phiếu", href: `/lop/${classId}/ban-giao` } };
}

// ---------------------------------------------------------------------------
// Xuất CSV (Excel)
// ---------------------------------------------------------------------------

export const HANDOVER_CSV_HEADER = [
  "Mã học sinh",
  "STT",
  "Họ và tên",
  "Ngày sinh",
  "Giới tính",
  "Trạng thái phiếu",
  ...HANDOVER.subjectIds.flatMap((sid) => [`${HANDOVER.subjectLabels[sid]} - Mức`, `${HANDOVER.subjectLabels[sid]} - Điểm KTĐK`, `${HANDOVER.subjectLabels[sid]} - Nhận xét`]),
  "Phẩm chất - năng lực nổi trội",
  "Ghi chú thêm",
  "Hoàn thành chương trình tiểu học",
  "Nguồn số liệu",
];

export interface HandoverCsvInput {
  config?: AssessmentConfig;
  students: readonly StudentRecord[];
  records: readonly HandoverRecord[];
  results: readonly ResultRecord[];
  exemptions: readonly ExemptionRecord[];
  statusLabel: Record<HandoverStatus, string>;
  nowISO: string;
}

const fmtDate = (iso?: string) => (iso ? iso.split("-").reverse().join("/") : "");

export function handoverCsvRows(input: HandoverCsvInput): string[][] {
  const config = input.config ?? ACTIVE_ASSESSMENT_CONFIG;
  const idx = indexResults(input.results, input.exemptions);
  const by = new Map(input.records.map((r) => [r.studentId, r]));
  const rows: string[][] = [HANDOVER_CSV_HEADER];
  for (const st of [...input.students].sort((a, b) => a.order - b.order)) {
    const pre = prefillFor(st.id, idx, config);
    const rec = by.get(st.id);
    const sheet = printableSheet(rec, st.classId, st.id, pre, input.nowISO);
    const cells = HANDOVER.subjectIds.flatMap((sid) => {
      if (pre.exempt.includes(sid)) return [config.exemptLabel, "", ""];
      const c = sheet.subjects[sid];
      return [c?.level ? (config.subjectLevels.find((l) => l.code === c.level)?.label ?? c.level) : "", c?.score !== undefined ? String(c.score) : "", c?.comment ?? ""];
    });
    rows.push(
      [
        st.code,
        String(st.order),
        fullNameOf(st),
        fmtDate(st.dob),
        st.gender === "nam" ? "Nam" : st.gender === "nu" ? "Nữ" : "",
        input.statusLabel[statusOf(rec)],
        ...cells,
        sheet.strengths,
        sheet.note,
        completionText(pre.completion),
        sourceNote(sheet, config),
      ].map(safeCell),
    );
  }
  return rows;
}

export function handoverCsv(input: HandoverCsvInput): { csv: string; rowCount: number } {
  const rows = handoverCsvRows(input);
  return { csv: toCsv(rows), rowCount: rows.length - 1 };
}

export function handoverFileName(className: string, now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const slug = className
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return `ban-giao-lop-6-${slug || "lop"}-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.csv`;
}

