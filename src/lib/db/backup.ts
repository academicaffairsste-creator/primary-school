/**
 * Định dạng file sao lưu Sprout + kiểm tra file khôi phục.
 * Hàm thuần, không đụng IndexedDB → test được độc lập.
 */
import { HOMEWORK_LEVEL_CODES, RESOURCE_KINDS } from "@/config/homework";
import { QUIZ } from "@/config/quiz";
import { isValidMaxClassSize } from "@/config/school-rules";
import { isRealISODate, parseISODate } from "../date";
import { checkParentContact } from "../parents";
import { clampElapsed, isChoice, MAX_ELAPSED_SECONDS } from "../quiz-core";
import { SCHEMA_VERSION, type AppData, type Gender, type Guardian, type ParentContactRecord } from "./types";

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
  homeroomNotes: number;
  results: number;
  exemptions: number;
  resources: number;
  /** Học liệu dạng tệp: nội dung tệp KHÔNG nằm trong file sao lưu */
  fileResources: number;
  assignments: number;
  submissions: number;
  quizzes: number;
  quizAssignments: number;
  quizAttempts: number;
  parentContacts: number;
  /** Nhận xét và bài chấm bị bỏ qua vì học sinh hoặc bài tập của chúng không còn trong file */
  skipped: number;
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

/**
 * Bỏ các tham chiếu trỏ tới thứ không còn tồn tại, để file xuất ra luôn khôi phục được kể cả khi máy lỡ có bản ghi mồ côi
 * (các bản app trước để sót khi xoá dữ liệu mẫu hoặc hoàn tác nhập danh sách). Chỉ bỏ liên kết và bản ghi mà app không hiện ra ở đâu;
 * không sửa dữ liệu trên máy.
 */
export function dropDanglingRefs(data: AppData): AppData {
  const ids = (rows: { id: string }[]) => new Set(rows.map((r) => r.id));
  const classes = ids(data.classes);
  const students = data.students.filter((s) => classes.has(s.classId));
  const classOf = new Map(students.map((s) => [s.id, s.classId]));
  const inClass = (r: { classId: string }) => classes.has(r.classId);
  const ofStudent = (r: { classId: string; studentId: string }) => inClass(r) && classOf.has(r.studentId);
  const resources = ids(data.resources);
  const lessonPlans = data.lessonPlans.filter(inClass).map((p) => (p.resourceIds?.some((id) => !resources.has(id)) ? { ...p, resourceIds: p.resourceIds.filter((id) => resources.has(id)) } : p));
  const plans = ids(lessonPlans);
  const assignments = data.assignments.filter(inClass).map((a) => {
    const next = { ...a };
    if (next.lessonPlanId && !plans.has(next.lessonPlanId)) delete next.lessonPlanId;
    if (next.resourceId && !resources.has(next.resourceId)) delete next.resourceId;
    return next;
  });
  const assignmentClass = new Map(assignments.map((a) => [a.id, a.classId]));
  const quizAssignments = data.quizAssignments.filter(inClass);
  const quizClass = new Map(quizAssignments.map((a) => [a.id, a.classId]));
  const known = <T,>(m: Record<string, T>) => Object.fromEntries(Object.entries(m).filter(([id]) => classOf.has(id)));
  return {
    ...data,
    teacher: data.teacher?.homeroomClassId && !classes.has(data.teacher.homeroomClassId) ? { ...data.teacher, homeroomClassId: undefined } : data.teacher,
    students,
    attendance: data.attendance.filter(inClass).map((a) => ({ ...a, records: known(a.records), ...(a.reasons ? { reasons: known(a.reasons) } : {}) })),
    schedule: data.schedule.filter((s) => s.classId === undefined || classes.has(s.classId)),
    comments: data.comments.filter((c) => classOf.has(c.studentId)),
    lessonPlans,
    homeroomNotes: data.homeroomNotes.filter(inClass).map((n) => (n.studentId && !classOf.has(n.studentId) ? { ...n, studentId: undefined } : n)),
    results: data.results.filter(ofStudent),
    exemptions: data.exemptions.filter(ofStudent),
    assignments,
    submissions: data.submissions.filter((x) => ofStudent(x) && assignmentClass.get(x.assignmentId) === x.classId),
    quizAssignments,
    quizAttempts: data.quizAttempts.filter((x) => quizClass.get(x.assignmentId) === x.classId && classOf.get(x.studentId) === x.classId),
    parentContacts: data.parentContacts.filter((c) => classOf.get(c.studentId) === c.classId),
  };
}

export function backupFileName(now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `sprout-saoluu-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

export function summarizeBackup(b: BackupFile, skipped = 0): BackupSummary {
  return {
    exportedAt: b.exportedAt,
    classes: b.data.classes.length,
    students: b.data.students.length,
    attendance: b.data.attendance.length,
    comments: b.data.comments.length,
    lessonPlans: b.data.lessonPlans.length,
    homeroomNotes: b.data.homeroomNotes.length,
    results: b.data.results.length,
    exemptions: b.data.exemptions.length,
    resources: b.data.resources.length,
    fileResources: b.data.resources.filter((r) => r.source === "file").length,
    assignments: b.data.assignments.length,
    submissions: b.data.submissions.length,
    quizzes: b.data.quizzes.length,
    quizAssignments: b.data.quizAssignments.length,
    quizAttempts: b.data.quizAttempts.length,
    parentContacts: b.data.parentContacts.length,
    skipped,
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
      (settings.maxClassSize === undefined || isValidMaxClassSize(settings.maxClassSize)) &&
      (settings.schoolName === undefined || (isStr(settings.schoolName) && settings.schoolName.length <= 120)) &&
      (settings.districtOffice === undefined || (isStr(settings.districtOffice) && settings.districtOffice.length <= 120)) &&
      (settings.commonExamKeys === undefined || (Array.isArray(settings.commonExamKeys) && settings.commonExamKeys.length <= 200 && settings.commonExamKeys.every(isStr))),
    "data.settings sai",
  );
  // QA N-02: tuần 1 phải bắt đầu Thứ Hai (như Cài đặt năm học), nếu không số tuần của lịch/giáo án bị lệch.
  check(isRealISODate(settings.week1Start as string) && parseISODate(settings.week1Start as string).getDay() === 1, "data.settings.week1Start phải là một ngày Thứ Hai");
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
    const where = `data.schedule[${i}]`;
    check(isStr(s.id) && isInt(s.weekday, 1, 7) && isInt(s.period, 1, 20) && isStr(s.subjectId), `${where} thiếu trường`);
    check(isOptStr(s.classId) && isOptStr(s.room) && isOptStr(s.note), `${where} trường phụ sai`);
    check(isInt(s.fromWeek, 1, 60) && (s.toWeek === undefined || (isInt(s.toWeek, 1, 60) && s.toWeek >= s.fromWeek)), `${where} tuần bắt đầu/kết thúc sai`);
    check(s.classId === undefined || classIds.has(s.classId as string), `${where} thuộc lớp không tồn tại`);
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

  const noteIds = new Set<string>();
  checkArray(d, "homeroomNotes", (n, i) => {
    const where = `data.homeroomNotes[${i}]`;
    check(isStr(n.id) && isStr(n.classId) && isStr(n.date) && ISO_DATE.test(n.date as string) && isStr(n.text) && isStr(n.createdAt), `${where} thiếu trường`);
    check(n.kind === "meeting" || n.kind === "incident" || n.kind === "other", `${where}.kind sai`);
    check(isOptStr(n.studentId) && isOptBool(n.isSample), `${where} trường phụ sai`);
    check(classIds.has(n.classId as string), `${where} thuộc lớp không tồn tại`);
    check(n.studentId === undefined || studentIds.has(n.studentId as string), `${where} gắn với học sinh không tồn tại`);
    check(!noteIds.has(n.id as string), `trùng mã ghi chép ${String(n.id)}`);
    noteIds.add(n.id as string);
  });

  const resultIds = new Set<string>();
  checkArray(d, "results", (r, i) => {
    const where = `data.results[${i}]`;
    check(isStr(r.id) && isStr(r.classId) && isStr(r.studentId) && isStr(r.periodId) && isStr(r.updatedAt) && isOptBool(r.isSample), `${where} thiếu trường`);
    check(classIds.has(r.classId as string), `${where} thuộc lớp không tồn tại`);
    check(studentIds.has(r.studentId as string), `${where} gắn với học sinh không tồn tại`);
    check(!resultIds.has(r.id as string), `trùng mã kết quả ${String(r.id)}`);
    resultIds.add(r.id as string);
    check(isObj(r.subjects) && isObj(r.qualities) && isObj(r.competencies), `${where} thiếu môn/phẩm chất/năng lực`);
    for (const [sid, v] of Object.entries(r.subjects as Obj)) {
      check(isObj(v) && (v.level === undefined || isStr(v.level)) && (v.comment === undefined || isStr(v.comment)), `${where}.subjects.${sid} sai`);
      check(v.score === undefined || (isNum(v.score) && v.score >= 0 && v.score <= 100), `${where}.subjects.${sid}.score sai`);
    }
    for (const key of ["qualities", "competencies"] as const) {
      check(Object.values(r[key] as Obj).every(isStr), `${where}.${key} sai`);
    }
    check(r.completion === undefined || r.completion === "yes" || r.completion === "no", `${where}.completion sai`);
    check(isOptStr(r.completionNote), `${where}.completionNote sai`);
  });

  const exemptionIds = new Set<string>();
  checkArray(d, "exemptions", (e, i) => {
    const where = `data.exemptions[${i}]`;
    check(isStr(e.id) && isStr(e.classId) && isStr(e.studentId) && isStr(e.subjectId) && isStr(e.createdAt) && isOptStr(e.note) && isOptBool(e.isSample), `${where} thiếu trường`);
    check(classIds.has(e.classId as string), `${where} thuộc lớp không tồn tại`);
    check(studentIds.has(e.studentId as string), `${where} gắn với học sinh không tồn tại`);
    check(!exemptionIds.has(e.id as string), `trùng mã miễn môn ${String(e.id)}`);
    exemptionIds.add(e.id as string);
  });

  const resourceIds = new Set<string>();
  checkArray(d, "resources", (r, i) => {
    const where = `data.resources[${i}]`;
    check(isStr(r.id) && isStr(r.title) && r.title.trim().length > 0 && isStr(r.subjectId) && isStr(r.createdAt) && isStr(r.updatedAt) && isOptBool(r.isSample), `${where} thiếu trường`);
    check(isStr(r.kind) && RESOURCE_KINDS.some((k) => k.id === r.kind), `${where}.kind sai`);
    check(r.source === "link" || r.source === "file" || r.source === "note", `${where}.source sai`);
    check(r.week === undefined || isInt(r.week, 1, 60), `${where}.week sai`);
    check(isOptStr(r.lessonId), `${where}.lessonId sai`);
    if (r.source === "link") {
      check(isStr(r.url) && /^https?:\/\//i.test(r.url), `${where}.url phải là link http(s)`);
    } else if (r.source === "note") {
      check(isStr(r.note), `${where}.note thiếu`);
    } else {
      check(isObj(r.file) && isStr(r.file.name) && isNum(r.file.size) && r.file.size >= 0 && isStr(r.file.mime), `${where}.file sai`);
    }
    check(!resourceIds.has(r.id as string), `trùng mã học liệu ${String(r.id)}`);
    resourceIds.add(r.id as string);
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
    check(p.resourceIds === undefined || (Array.isArray(p.resourceIds) && p.resourceIds.length <= 200 && p.resourceIds.every((x) => isStr(x) && resourceIds.has(x))), `${where}.resourceIds gắn học liệu không tồn tại`);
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

  const assignmentIds = new Set<string>();
  const assignmentClass = new Map<string, string>();
  checkArray(d, "assignments", (a, i) => {
    const where = `data.assignments[${i}]`;
    check(isStr(a.id) && isStr(a.classId) && isStr(a.title) && a.title.trim().length > 0 && isStr(a.subjectId) && isStr(a.createdAt) && isStr(a.updatedAt) && isOptBool(a.isSample), `${where} thiếu trường`);
    check(a.status === "draft" || a.status === "assigned", `${where}.status sai`);
    check(isStr(a.assignedAt) && ISO_DATE.test(a.assignedAt) && isStr(a.dueDate) && ISO_DATE.test(a.dueDate), `${where} ngày giao/hạn thu sai`);
    check(isOptStr(a.description) && isOptStr(a.lessonTitle) && isOptStr(a.lessonPlanId) && isOptStr(a.resourceId), `${where} trường phụ sai`);
    check((a.collectedAt === undefined || isStr(a.collectedAt)) && (a.doneAt === undefined || isStr(a.doneAt)), `${where} ngày thu/chấm xong sai`);
    check(classIds.has(a.classId as string), `${where} thuộc lớp không tồn tại`);
    check(a.lessonPlanId === undefined || planIds.has(a.lessonPlanId as string), `${where} gắn với giáo án không tồn tại`);
    check(a.resourceId === undefined || resourceIds.has(a.resourceId as string), `${where} đính kèm học liệu không tồn tại`);
    check(!assignmentIds.has(a.id as string), `trùng mã bài tập ${String(a.id)}`);
    assignmentIds.add(a.id as string);
    assignmentClass.set(a.id as string, a.classId as string);
  });

  const submissionIds = new Set<string>();
  checkArray(d, "submissions", (x, i) => {
    const where = `data.submissions[${i}]`;
    check(isStr(x.id) && isStr(x.assignmentId) && isStr(x.classId) && isStr(x.studentId) && isStr(x.updatedAt) && isOptBool(x.isSample), `${where} thiếu trường`);
    check(assignmentIds.has(x.assignmentId as string), `${where} thuộc bài tập không tồn tại`);
    check(assignmentClass.get(x.assignmentId as string) === x.classId, `${where} khác lớp với bài tập`);
    check(studentIds.has(x.studentId as string), `${where} gắn với học sinh không tồn tại`);
    check(x.level === undefined || (isStr(x.level) && HOMEWORK_LEVEL_CODES.includes(x.level)), `${where}.level sai`);
    check(x.comment === undefined || (isStr(x.comment) && x.comment.length <= 1000), `${where}.comment sai`);
    check(isOptBool(x.notSubmitted), `${where}.notSubmitted sai`);
    check(!submissionIds.has(x.id as string), `trùng mã kết quả chấm ${String(x.id)}`);
    submissionIds.add(x.id as string);
  });

  const studentClass = new Map<string, string>((d.students as Obj[]).map((s) => [s.id as string, s.classId as string]));
  const quizIds = new Set<string>();
  checkArray(d, "quizzes", (q, i) => {
    const where = `data.quizzes[${i}]`;
    check(isStr(q.id) && isStr(q.title) && q.title.trim().length > 0 && q.title.length <= QUIZ.titleMaxLength * 2 && isStr(q.subjectId) && isStr(q.createdAt) && isStr(q.updatedAt) && isOptBool(q.isSample), `${where} thiếu trường`);
    check(Array.isArray(q.questionIds) && q.questionIds.length >= 1 && q.questionIds.length <= 500 && q.questionIds.every(isStr) && new Set(q.questionIds).size === q.questionIds.length, `${where}.questionIds sai`);
    check(Array.isArray(q.lessonIds) && q.lessonIds.length <= 500 && q.lessonIds.every(isStr), `${where}.lessonIds sai`);
    check(!quizIds.has(q.id as string), `trùng mã bài trắc nghiệm ${String(q.id)}`);
    quizIds.add(q.id as string);
  });

  const quizAssignmentIds = new Set<string>();
  const quizAssignmentInfo = new Map<string, { classId: string; ids: Set<string> }>();
  checkArray(d, "quizAssignments", (a, i) => {
    const where = `data.quizAssignments[${i}]`;
    check(isStr(a.id) && isStr(a.classId) && isStr(a.sourceId) && isStr(a.title) && a.title.trim().length > 0 && isStr(a.subjectId) && isStr(a.createdAt) && isStr(a.updatedAt) && isOptBool(a.isSample), `${where} thiếu trường`);
    check(a.sourceKind === "quiz" || a.sourceKind === "exam", `${where}.sourceKind sai`);
    check(typeof a.practiceOnly === "boolean", `${where}.practiceOnly sai`);
    check(isStr(a.assignedAt) && ISO_DATE.test(a.assignedAt) && (a.dueDate === undefined || (isStr(a.dueDate) && ISO_DATE.test(a.dueDate))), `${where} ngày giao/hạn nộp sai`);
    check(a.durationMinutes === undefined || isInt(a.durationMinutes, 1, 600), `${where}.durationMinutes sai`);
    check(Array.isArray(a.questionIds) && a.questionIds.length >= 1 && a.questionIds.length <= 500 && a.questionIds.every(isStr) && new Set(a.questionIds).size === a.questionIds.length, `${where}.questionIds sai`);
    check(classIds.has(a.classId as string), `${where} thuộc lớp không tồn tại`);
    check(!quizAssignmentIds.has(a.id as string), `trùng mã lần giao trắc nghiệm ${String(a.id)}`);
    quizAssignmentIds.add(a.id as string);
    quizAssignmentInfo.set(a.id as string, { classId: a.classId as string, ids: new Set(a.questionIds as string[]) });
  });

  const quizAttemptIds = new Set<string>();
  checkArray(d, "quizAttempts", (t, i) => {
    const where = `data.quizAttempts[${i}]`;
    check(isStr(t.id) && isStr(t.assignmentId) && isStr(t.classId) && isStr(t.studentId) && isStr(t.submittedAt) && isOptBool(t.isSample), `${where} thiếu trường`);
    const info = quizAssignmentInfo.get(t.assignmentId as string);
    check(info !== undefined, `${where} thuộc lần giao không tồn tại`);
    check(info.classId === t.classId, `${where} khác lớp với lần giao`);
    check(studentIds.has(t.studentId as string) && studentClass.get(t.studentId as string) === t.classId, `${where} gắn với học sinh không tồn tại hoặc khác lớp`);
    check(t.id === `${String(t.assignmentId)}_${String(t.studentId)}`, `${where}.id phải là mã lần giao + mã học sinh`);
    check(isInt(t.total, 1, 500) && t.total === info.ids.size && isInt(t.correct, 0, 500) && (t.correct as number) <= (t.total as number), `${where} số câu đúng/tổng sai`);
    check(t.elapsedSeconds === undefined || isInt(t.elapsedSeconds, 0, MAX_ELAPSED_SECONDS), `${where}.elapsedSeconds sai`);
    check(isObj(t.answers) && Object.entries(t.answers).every(([k, v]) => info.ids.has(k) && isChoice(v)), `${where}.answers sai`);
    check(!quizAttemptIds.has(t.id as string), `trùng mã bài làm ${String(t.id)}`);
    quizAttemptIds.add(t.id as string);
  });

  const contactIds = new Set<string>();
  checkArray(d, "parentContacts", (c, i) => {
    const where = `data.parentContacts[${i}]`;
    check(isStr(c.id) && isStr(c.classId) && isStr(c.studentId) && isStr(c.date) && isStr(c.method) && isStr(c.text) && isStr(c.createdAt) && isStr(c.updatedAt) && isOptBool(c.isSample), `${where} thiếu trường`);
    check(c.followUp === undefined || (isObj(c.followUp) && isOptStr(c.followUp.dueDate) && isOptStr(c.followUp.doneAt)), `${where}.followUp sai`);
    // Cùng một quy tắc với lúc ghi (repository) → file do app xuất luôn khôi phục được.
    const problem = checkParentContact(c as unknown as ParentContactRecord);
    check(problem === null, `${where}: ${problem}`);
    check(studentIds.has(c.studentId as string) && studentClass.get(c.studentId as string) === c.classId, `${where} gắn với học sinh không tồn tại hoặc khác lớp`);
    check(!contactIds.has(c.id as string), `trùng mã trao đổi ${String(c.id)}`);
    contactIds.add(c.id as string);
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
  // File sao lưu cũ chưa có bảng giáo án (v1), ghi chép chủ nhiệm (v1–v2) hoặc sổ kết quả (v1–v3) → coi như rỗng, không từ chối.
  // File sao lưu cũ (trước M6): tiết trong lịch chưa có fromWeek → coi là lặp hằng tuần từ tuần 1.
  // File sao lưu cũ (schema ≤ 8) có phần phiếu bàn giao (`handovers`) và hạn bàn giao trong Cài đặt: tính năng đã bỏ (GV yêu cầu 2026-12-25),
  // nên bỏ qua hai phần này khi khôi phục, không báo lỗi. Phần còn lại vẫn được kiểm tra đầy đủ như cũ.
  const { handovers: _legacyHandovers, ...dataWithoutHandovers } = (isObj(input.data) ? input.data : {}) as Obj;
  void _legacyHandovers;
  const legacySettings = dataWithoutHandovers.settings;
  let cleanSettings: unknown = legacySettings;
  if (isObj(legacySettings)) {
    const copy = { ...legacySettings };
    delete copy.handoverDeadline;
    cleanSettings = copy;
  }
  // Bản app trước lưu được thời gian làm bài ngoài khoảng (để bài dở quá 7 ngày, đồng hồ máy chỉnh lùi) mà không kiểm (QA S2-01).
  // Trường này không bắt buộc và không ảnh hưởng điểm → kẹp lại, sai kiểu thì bỏ, KHÔNG từ chối cả file.
  const cleanAttempt = (t: unknown) => {
    if (!isObj(t) || t.elapsedSeconds === undefined) return t;
    const { elapsedSeconds, ...rest } = t;
    return isNum(elapsedSeconds) ? { ...rest, elapsedSeconds: clampElapsed(elapsedSeconds) } : rest;
  };
  // Bản app trước để sót dấu điểm danh của em đã xoá (xoá dữ liệu mẫu, hoàn tác nhập danh sách) và liên kết từ bài tập tới giáo án mẫu đã xoá.
  // Đây chỉ là liên kết thừa, app không hiện ở đâu → bỏ liên kết, giữ bản ghi.
  // Cùng lý do, file cũ có thể chứa nhận xét / bài chấm / ghi chép của em đã xoá. Từ chối cả file thì giáo viên mất hết, nên:
  // ghi chép giữ chữ và bỏ liên kết; nhận xét và bài chấm không gắn được với ai thì bỏ qua và báo số lượng ở phần xem trước.
  let skipped = 0;
  const idSet = (rows: unknown) => new Set(Array.isArray(rows) ? rows.filter(isObj).map((r) => r.id) : []);
  const cleanLinks = (d: Obj): Obj => {
    const students = idSet(d.students);
    const plans = idSet(d.lessonPlans);
    const homework = idSet(d.assignments);
    const keepRows = (rows: unknown[], ok: (r: Obj) => boolean) => {
      const kept = rows.filter((r) => !isObj(r) || ok(r));
      skipped += rows.length - kept.length;
      return kept;
    };
    const known = (m: unknown) => (isObj(m) ? Object.fromEntries(Object.entries(m).filter(([id]) => students.has(id))) : m);
    return {
      ...d,
      ...(Array.isArray(d.attendance) ? { attendance: d.attendance.map((a: unknown) => (isObj(a) ? { ...a, records: known(a.records), ...(a.reasons === undefined ? {} : { reasons: known(a.reasons) }) } : a)) } : {}),
      ...(Array.isArray(d.assignments)
        ? {
            assignments: d.assignments.map((a: unknown) => {
              if (!isObj(a)) return a;
              const next = { ...a };
              if (isStr(next.lessonPlanId) && !plans.has(next.lessonPlanId)) delete next.lessonPlanId;
              return next;
            }),
          }
        : {}),
      ...(Array.isArray(d.comments) ? { comments: keepRows(d.comments, (c) => !isStr(c.studentId) || students.has(c.studentId)) } : {}),
      ...(Array.isArray(d.submissions)
        ? { submissions: keepRows(d.submissions, (x) => (!isStr(x.studentId) || students.has(x.studentId)) && (!isStr(x.assignmentId) || homework.has(x.assignmentId))) }
        : {}),
      ...(Array.isArray(d.homeroomNotes)
        ? { homeroomNotes: d.homeroomNotes.map((n: unknown) => (isObj(n) && isStr(n.studentId) && !students.has(n.studentId) ? { ...n, studentId: undefined } : n)) }
        : {}),
      ...(Array.isArray(d.quizAttempts) ? { quizAttempts: d.quizAttempts.map(cleanAttempt) } : {}),
    };
  };
  const merged = isObj(input.data)
    ? {
        ...dataWithoutHandovers,
        ...(legacySettings === undefined ? {} : { settings: cleanSettings }),
        ...(Array.isArray(input.data.schedule)
          ? { schedule: input.data.schedule.map((s: unknown) => (isObj(s) && s.fromWeek === undefined ? { ...s, fromWeek: 1 } : s)) }
          : {}),
        ...(input.data.lessonPlans === undefined ? { lessonPlans: [] } : {}),
        ...(input.data.homeroomNotes === undefined ? { homeroomNotes: [] } : {}),
        ...(input.data.results === undefined ? { results: [] } : {}),
        ...(input.data.exemptions === undefined ? { exemptions: [] } : {}),
        // File sao lưu cũ (trước M7) chưa có thư viện học liệu và bài tập → coi như rỗng
        ...(input.data.resources === undefined ? { resources: [] } : {}),
        ...(input.data.assignments === undefined ? { assignments: [] } : {}),
        ...(input.data.submissions === undefined ? { submissions: [] } : {}),
        // File sao lưu cũ (trước bản có trắc nghiệm, schema 8) chưa có 3 bảng này → coi như rỗng
        ...(input.data.quizzes === undefined ? { quizzes: [] } : {}),
        ...(input.data.quizAssignments === undefined ? { quizAssignments: [] } : {}),
        ...(input.data.quizAttempts === undefined ? { quizAttempts: [] } : {}),
        // File sao lưu cũ (schema ≤ 9) chưa có sổ liên lạc phụ huynh → coi như rỗng
        ...(input.data.parentContacts === undefined ? { parentContacts: [] } : {}),
      }
    : input.data;
  const data = isObj(merged) ? cleanLinks(merged) : merged;
  try {
    validateData(data);
  } catch (e) {
    if (e instanceof InvalidBackup) return { ok: false, reason: "invalid", message: MSG_NOT_SPROUT, detail: e.message };
    throw e;
  }
  const backup = { ...input, data } as unknown as BackupFile;
  return { ok: true, backup, summary: summarizeBackup(backup, skipped) };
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
