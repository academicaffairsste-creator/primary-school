/**
 * Định dạng file sao lưu Sprout + kiểm tra file khôi phục.
 * Hàm thuần, không đụng IndexedDB → test được độc lập.
 */
import { isValidMaxClassSize } from "@/config/school-rules";
import { SCHEMA_VERSION, type AppData, type Gender, type Guardian } from "./types";

export const BACKUP_APP_ID = "sprout";
export const BACKUP_KIND = "sprout-backup";
export const BACKUP_FORMAT_VERSION = 1;

export interface BackupFile {
  app: typeof BACKUP_APP_ID;
  kind: typeof BACKUP_KIND;
  formatVersion: number;
  schemaVersion: number;
  exportedAt: string;
  data: AppData;
}

export interface BackupSummary {
  exportedAt: string;
  classes: number;
  students: number;
  attendance: number;
  comments: number;
  lessonPlans: number;
  isSample: boolean;
}

export type BackupValidation =
  | { ok: true; backup: BackupFile; summary: BackupSummary }
  | { ok: false; reason: "not-json" | "not-sprout" | "newer-version" | "invalid"; message: string; detail?: string };

export const MSG_NOT_SPROUT = "File này không phải file sao lưu của Sprout, hoặc đã bị hỏng.";
export const MSG_NEWER = "File được tạo từ phiên bản Sprout mới hơn. Hãy cập nhật app.";

export function createBackup(data: AppData, now: Date): BackupFile {
  return {
    app: BACKUP_APP_ID,
    kind: BACKUP_KIND,
    formatVersion: BACKUP_FORMAT_VERSION,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    data,
  };
}

export function backupFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `sprout-saoluu-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

export function summarizeBackup(b: BackupFile): BackupSummary {
  return {
    exportedAt: b.exportedAt,
    classes: b.data.classes.length,
    students: b.data.students.length,
    attendance: b.data.attendance.length,
    comments: b.data.comments.length,
    lessonPlans: b.data.lessonPlans.length,
    isSample: b.data.meta?.isSample ?? false,
  };
}

// ---------------------------------------------------------------------------
// Kiểm tra cấu trúc (viết tay để không thêm thư viện)
// ---------------------------------------------------------------------------

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const isOptStr = (v: unknown) => v === undefined || isStr(v);
const isOptBool = (v: unknown) => v === undefined || typeof v === "boolean";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** Giờ tiết dạng HH:MM, 00:00–23:59. */
const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;
const isIsoDateTime = (v: unknown) => isStr(v) && !Number.isNaN(Date.parse(v));
const GUARDIAN_RELATIONS: readonly string[] = ["Mẹ", "Bố", "Ông", "Bà", "Khác"] satisfies Guardian["relation"][];
const GENDERS: readonly string[] = ["nam", "nu"] satisfies Gender[];

class InvalidBackup extends Error {}
function check(cond: boolean, detail: string): asserts cond {
  if (!cond) throw new InvalidBackup(detail);
}

function checkArray(data: Obj, key: string, item: (v: Obj, i: number) => void) {
  const arr = data[key];
  check(Array.isArray(arr), `data.${key} phải là mảng`);
  arr.forEach((v, i) => {
    check(isObj(v), `data.${key}[${i}] phải là object`);
    item(v, i);
  });
}

function checkGuardian(g: unknown, where: string) {
  if (g === undefined) return;
  check(isObj(g), `${where}.guardian phải là object`);
  check(isStr(g.name) && isStr(g.relation) && GUARDIAN_RELATIONS.includes(g.relation), `${where}.guardian thiếu tên hoặc quan hệ sai`);
  check(isOptStr(g.phone) && isOptStr(g.zalo), `${where}.guardian.phone/zalo sai`);
}

/**
 * Kiểm tra TOÀN BỘ dữ liệu trước khi khôi phục (QA S1, M-04).
 * - `meta`, `teacher`, `settings` BẮT BUỘC (file do app xuất luôn có). Thiếu meta → từ chối,
 *   vì khôi phục không có meta sẽ khiến lần mở sau bị nạp đè dữ liệu mẫu (S1).
 * - Mọi bảng là mảng; mọi tham chiếu (HS → lớp, điểm danh → lớp/HS, lịch → lớp, nhận xét → HS,
 *   lớp chủ nhiệm → lớp) phải tồn tại; không trùng khoá chính.
 */
function validateData(data: unknown): asserts data is AppData {
  check(isObj(data), "thiếu data");
  const d = data;

  const meta = d.meta;
  check(isObj(meta), "thiếu data.meta");
  check(
    meta.key === "app" &&
      typeof meta.isSample === "boolean" &&
      isIsoDateTime(meta.createdAt) &&
      isInt(meta.schemaVersion, 1, SCHEMA_VERSION) &&
      (meta.seededAt === undefined || isIsoDateTime(meta.seededAt)) &&
      (meta.lastBackupAt === undefined || isIsoDateTime(meta.lastBackupAt)),
    "data.meta sai",
  );

  const teacher = d.teacher;
  check(isObj(teacher), "thiếu data.teacher");
  check(
    teacher.id === "me" &&
      isStr(teacher.displayName) &&
      isStr(teacher.fullName) &&
      (teacher.honorific === "Cô" || teacher.honorific === "Thầy") &&
      isOptStr(teacher.email) &&
      isOptStr(teacher.homeroomClassId),
    "data.teacher sai",
  );

  const settings = d.settings;
  check(isObj(settings), "thiếu data.settings");
  check(
    settings.key === "settings" &&
      isStr(settings.schoolYear) &&
      (settings.semester === 1 || settings.semester === 2) &&
      isStr(settings.week1Start) &&
      ISO_DATE.test(settings.week1Start) &&
      isInt(settings.periodMinutes, 1, 120) &&
      isInt(settings.concernAbsenceThreshold, 1, 31) &&
      (settings.maxClassSize === undefined || isValidMaxClassSize(settings.maxClassSize)),
    "data.settings sai",
  );
  check(
    Array.isArray(settings.periodTimes) && settings.periodTimes.length > 0 && settings.periodTimes.every((t) => isStr(t) && HH_MM.test(t)),
    "data.settings.periodTimes phải là giờ dạng HH:MM",
  );

  const classIds = new Set<string>();
  checkArray(d, "classes", (c, i) => {
    check(isStr(c.id) && isStr(c.name) && isNum(c.grade) && isStr(c.schoolYear), `data.classes[${i}] thiếu trường`);
    check(c.role === "homeroom" || c.role === "subject", `data.classes[${i}].role sai`);
    check(isOptStr(c.subjectId) && isOptStr(c.room) && isOptBool(c.isSample), `data.classes[${i}] trường phụ sai`);
    check(!classIds.has(c.id as string), `trùng mã lớp ${String(c.id)}`);
    classIds.add(c.id as string);
  });
  check(teacher.homeroomClassId === undefined || classIds.has(teacher.homeroomClassId as string), "lớp chủ nhiệm không tồn tại");

  const studentIds = new Set<string>();
  checkArray(d, "students", (s, i) => {
    const where = `data.students[${i}]`;
    check(isStr(s.id) && isStr(s.classId) && isStr(s.code) && isNum(s.order), `${where} thiếu trường`);
    check(isStr(s.familyName) && isStr(s.middleName) && isStr(s.givenName), `${where} thiếu họ tên`);
    check(Array.isArray(s.tags) && s.tags.every(isStr) && typeof s.flagged === "boolean", `${where} tags/flagged sai`);
    check(isOptStr(s.dob) && (s.dob === undefined || ISO_DATE.test(s.dob as string)), `${where}.dob sai`);
    check(s.gender === undefined || (isStr(s.gender) && GENDERS.includes(s.gender)), `${where}.gender sai`);
    check(s.group === undefined || isInt(s.group, 1, 20), `${where}.group sai`);
    check(isOptStr(s.flagReason) && isOptBool(s.isSample), `${where} trường phụ sai`);
    check(
      isOptStr(s.fromSchool) && isOptStr(s.toSchool) && isOptStr(s.leaveNote) && isOptBool(s.transferredIn),
      `${where} trường chuyển trường sai`,
    );
    check(
      (s.joinedAt === undefined || (isStr(s.joinedAt) && ISO_DATE.test(s.joinedAt))) && (s.leftAt === undefined || (isStr(s.leftAt) && ISO_DATE.test(s.leftAt))),
      `${where} ngày vào/chuyển đi sai`,
    );
    checkGuardian(s.guardian, where);
    check(classIds.has(s.classId as string), `${where} thuộc lớp không tồn tại`);
    check(!studentIds.has(s.id as string), `trùng mã học sinh ${String(s.id)}`);
    studentIds.add(s.id as string);
  });

  const attendanceIds = new Set<string>();
  checkArray(d, "attendance", (a, i) => {
    check(isStr(a.id) && isStr(a.classId) && isStr(a.date) && ISO_DATE.test(a.date as string) && isStr(a.savedAt), `data.attendance[${i}] thiếu trường`);
    check(classIds.has(a.classId as string), `data.attendance[${i}] thuộc lớp không tồn tại`);
    check(!attendanceIds.has(a.id as string), `trùng mã điểm danh ${String(a.id)}`);
    attendanceIds.add(a.id as string);
    check(isObj(a.records), `data.attendance[${i}].records sai`);
    for (const [sid, mark] of Object.entries(a.records as Obj)) {
      check(mark === "P" || mark === "K" || mark === "M", `data.attendance[${i}] trạng thái "${String(mark)}" không hợp lệ`);
      check(studentIds.has(sid), `data.attendance[${i}] có học sinh không tồn tại`);
    }
    if (a.reasons !== undefined) {
      check(isObj(a.reasons) && Object.values(a.reasons).every(isStr), `data.attendance[${i}].reasons sai`);
    }
  });

  const slotIds = new Set<string>();
  checkArray(d, "schedule", (s, i) => {
    check(isStr(s.id) && isStr(s.classId) && isInt(s.weekday, 1, 7) && isInt(s.period, 1, 20) && isStr(s.subjectId), `data.schedule[${i}] thiếu trường`);
    check(isOptStr(s.room) && isOptStr(s.note), `data.schedule[${i}] trường phụ sai`);
    check(classIds.has(s.classId as string), `data.schedule[${i}] thuộc lớp không tồn tại`);
    check(!slotIds.has(s.id as string), `trùng mã tiết ${String(s.id)}`);
    slotIds.add(s.id as string);
  });

  const commentIds = new Set<string>();
  checkArray(d, "comments", (c, i) => {
    check(
      isStr(c.id) && isStr(c.studentId) && isStr(c.date) && ISO_DATE.test(c.date as string) && isStr(c.text) && isStr(c.createdAt),
      `data.comments[${i}] thiếu trường`,
    );
    check(studentIds.has(c.studentId as string), `data.comments[${i}] gắn với học sinh không tồn tại`);
    check(!commentIds.has(c.id as string), `trùng mã nhận xét ${String(c.id)}`);
    commentIds.add(c.id as string);
  });

  const planIds = new Set<string>();
  checkArray(d, "lessonPlans", (p, i) => {
    const where = `data.lessonPlans[${i}]`;
    check(isStr(p.id) && isStr(p.classId) && isStr(p.subjectId) && isStr(p.title) && isInt(p.week, 1, 60), `${where} thiếu trường`);
    check(isStr(p.createdAt) && isStr(p.updatedAt) && isOptStr(p.lessonId) && isOptStr(p.taughtAt) && isOptBool(p.isSample), `${where} trường phụ sai`);
    check(p.status === "draft" || p.status === "taught", `${where}.status sai`);
    check(classIds.has(p.classId as string), `${where} thuộc lớp không tồn tại`);
    check(!planIds.has(p.id as string), `trùng mã giáo án ${String(p.id)}`);
    planIds.add(p.id as string);
    check(Array.isArray(p.periods) && p.periods.length >= 1 && p.periods.length <= 50, `${where}.periods phải có ít nhất 1 tiết`);
    (p.periods as unknown[]).forEach((per, j) => {
      const at = `${where}.periods[${j}]`;
      check(isObj(per), `${at} phải là object`);
      check(
        isStr(per.objectives) && isStr(per.materialsTeacher) && isStr(per.materialsStudent) && isStr(per.reflection) && Array.isArray(per.activities),
        `${at} thiếu trường`,
      );
      for (const [k, a] of (per.activities as unknown[]).entries()) {
        check(isObj(a) && isStr(a.id) && isStr(a.name) && isNum(a.minutes) && a.minutes >= 0 && isStr(a.description), `${at}.activities[${k}] sai`);
      }
      if (per.slot !== undefined) {
        check(isObj(per.slot) && isInt(per.slot.weekday, 1, 7) && isInt(per.slot.period, 1, 20), `${at}.slot sai`);
      }
    });
  });
}

export function validateBackup(input: unknown): BackupValidation {
  if (!isObj(input) || input.app !== BACKUP_APP_ID || input.kind !== BACKUP_KIND) {
    return { ok: false, reason: "not-sprout", message: MSG_NOT_SPROUT };
  }
  if (!isNum(input.formatVersion) || !isNum(input.schemaVersion) || !isStr(input.exportedAt)) {
    return { ok: false, reason: "invalid", message: MSG_NOT_SPROUT, detail: "thiếu formatVersion/schemaVersion/exportedAt" };
  }
  if (input.formatVersion > BACKUP_FORMAT_VERSION || input.schemaVersion > SCHEMA_VERSION) {
    return { ok: false, reason: "newer-version", message: MSG_NEWER };
  }
  // File sao lưu cũ (schemaVersion 1) chưa có bảng giáo án → coi như rỗng, không từ chối.
  const data = isObj(input.data) && input.data.lessonPlans === undefined ? { ...input.data, lessonPlans: [] } : input.data;
  try {
    validateData(data);
  } catch (e) {
    if (e instanceof InvalidBackup) return { ok: false, reason: "invalid", message: MSG_NOT_SPROUT, detail: e.message };
    throw e;
  }
  const backup = { ...input, data } as unknown as BackupFile;
  return { ok: true, backup, summary: summarizeBackup(backup) };
}

/** Đọc chuỗi JSON từ file người dùng chọn rồi kiểm tra. */
export function parseBackupText(text: string): BackupValidation {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, reason: "not-json", message: MSG_NOT_SPROUT, detail: "không phải JSON" };
  }
  return validateBackup(json);
}
