/**
 * Tầng truy cập dữ liệu (repository).
 * Giao diện chỉ gọi qua interface `SproutRepository`, không gọi Dexie trực tiếp,
 * để M7 thay bằng backend thật (API/Supabase…) mà không sửa component.
 */
import { createBackup, validateBackup, type BackupFile } from "./backup";
import { SproutDB, TABLE_NAMES } from "./dexie-db";
import { buildSampleData } from "./seed";
import { nextStudentIdentity, undoTransferOut, applyTransferOut } from "../classroom";
import {
  SCHEMA_VERSION,
  type AppData,
  type AttendanceMark,
  type AttendanceRecord,
  type ClassRecord,
  type CommentRecord,
  type LessonPlanRecord,
  type MetaRecord,
  type SettingsRecord,
  type StudentRecord,
  type TeacherRecord,
} from "./types";

/** Thông tin nhập khi thêm học sinh (mã, STT, id do repository sinh). */
export type NewStudentInput = Omit<StudentRecord, "id" | "code" | "order" | "classId" | "tags" | "flagged"> & { tags?: string[]; flagged?: boolean };

/** Ảnh chụp dữ liệu của một học sinh đã xoá, để hoàn tác. */
export interface DeletedStudentSnapshot {
  student: StudentRecord;
  comments: CommentRecord[];
  /** id bản điểm danh → dấu + lý do của em đó */
  marks: { attendanceId: string; mark: AttendanceMark; reason?: string }[];
}

/** Số liệu đọc lại từ máy sau khi khôi phục (dùng cho thông báo). */
export interface RestoreResult {
  classes: number;
  students: number;
  attendance: number;
  comments: number;
  lessonPlans: number;
  isSample: boolean;
}

/** Khôi phục bị từ chối/không hoàn tất. Dữ liệu trên máy giữ nguyên. */
export class RestoreError extends Error {
  constructor(detail: string) {
    super(detail);
    this.name = "RestoreError";
  }
}

export interface SproutRepository {
  /** Đọc toàn bộ dữ liệu (nhỏ: vài lớp, vài nghìn bản ghi). */
  loadAll(): Promise<AppData>;
  /** Lần đầu mở app: nếu chưa có gì thì nạp dữ liệu mẫu. Trả về true nếu vừa nạp. */
  ensureSeeded(now: Date): Promise<boolean>;
  /** Xoá sạch rồi nạp lại dữ liệu mẫu. */
  resetToSample(now: Date): Promise<void>;
  /** Xoá lớp/học sinh/điểm danh/lịch/nhận xét mẫu, giữ hồ sơ GV và cài đặt. */
  clearSampleData(): Promise<void>;
  exportBackup(now: Date): Promise<BackupFile>;
  /**
   * Thay thế TOÀN BỘ dữ liệu bằng nội dung file, nguyên tử. Kiểm tra lại file trước khi ghi;
   * lỗi → ném lỗi và dữ liệu cũ còn nguyên. Không bao giờ nạp dữ liệu mẫu.
   */
  restoreBackup(backup: BackupFile): Promise<RestoreResult>;
  markBackedUp(at: Date): Promise<void>;
  updateTeacher(patch: Partial<Omit<TeacherRecord, "id">>): Promise<void>;
  updateSettings(patch: Partial<Omit<SettingsRecord, "key">>): Promise<void>;
  /** Ước lượng dung lượng đang dùng (byte), nếu trình duyệt hỗ trợ. */
  estimateUsage(): Promise<number | null>;

  // ---- Lớp / học sinh (M2) ----
  addClass(input: Omit<ClassRecord, "id" | "isSample">): Promise<ClassRecord>;
  /** Thêm học sinh vào lớp; trả về bản ghi đã tạo (cảnh báo sĩ số do giao diện xử lý, không chặn). */
  addStudent(classId: string, input: NewStudentInput): Promise<StudentRecord>;
  updateStudent(id: string, patch: Partial<Omit<StudentRecord, "id" | "classId">>): Promise<StudentRecord>;
  /** Chuyển đi: giữ nguyên hồ sơ, chỉ ghi ngày/trường đến. */
  transferOutStudent(id: string, info: { date: string; toSchool?: string; note?: string }): Promise<StudentRecord>;
  undoTransferOut(id: string): Promise<StudentRecord>;
  /** Xoá hẳn (chỉ khi nhập nhầm): kèm nhận xét và dấu điểm danh của em. Trả về ảnh chụp để hoàn tác. */
  deleteStudent(id: string): Promise<DeletedStudentSnapshot>;
  restoreStudent(snapshot: DeletedStudentSnapshot): Promise<void>;

  // ---- Điểm danh ----
  /** Lưu điểm danh một ngày (ghi đè bản cũ cùng lớp+ngày). */
  saveAttendance(classId: string, date: string, records: Record<string, AttendanceMark>, reasons: Record<string, string>, now: Date): Promise<AttendanceRecord>;

  // ---- Nhận xét ----
  addComment(studentId: string, date: string, text: string, now: Date): Promise<CommentRecord>;

  // ---- Giáo án (M3) ----
  /** Thêm hoặc ghi đè một giáo án (dùng cho cả lưu nháp tự động). */
  saveLessonPlan(plan: LessonPlanRecord): Promise<void>;
  deleteLessonPlan(id: string): Promise<void>;
}

export class DexieRepository implements SproutRepository {
  constructor(private readonly db: SproutDB) {}

  private get tables() {
    return TABLE_NAMES.map((n) => this.db.table(n));
  }

  async loadAll(): Promise<AppData> {
    const db = this.db;
    return db.transaction("r", this.tables, async () => {
      const [meta, teacher, settings, classes, students, attendance, schedule, comments, lessonPlans] = await Promise.all([
        db.meta.get("app"),
        db.teacher.get("me"),
        db.settings.get("settings"),
        db.classes.toArray(),
        db.students.orderBy("order").toArray(),
        db.attendance.toArray(),
        db.schedule.toArray(),
        db.comments.toArray(),
        db.lessonPlans.toArray(),
      ]);
      return {
        meta: meta ?? null,
        teacher: teacher ?? null,
        settings: settings ?? null,
        classes,
        students: students.sort((a, b) => a.classId.localeCompare(b.classId) || a.order - b.order),
        attendance: attendance.sort((a, b) => a.id.localeCompare(b.id)),
        schedule: schedule.sort((a, b) => a.id.localeCompare(b.id)),
        comments: comments.sort((a, b) => a.id.localeCompare(b.id)),
        lessonPlans: lessonPlans.sort((a, b) => a.id.localeCompare(b.id)),
      };
    });
  }

  /** Xoá sạch rồi ghi lại toàn bộ — phải gọi bên trong transaction "rw" trên mọi bảng. */
  private async writeAllInTx(data: AppData) {
    const db = this.db;
    for (const t of this.tables) await t.clear();
    if (data.meta) await db.meta.put(data.meta);
    if (data.teacher) await db.teacher.put(data.teacher);
    if (data.settings) await db.settings.put(data.settings);
    await db.classes.bulkPut(data.classes);
    await db.students.bulkPut(data.students);
    await db.attendance.bulkPut(data.attendance);
    await db.schedule.bulkPut(data.schedule);
    await db.comments.bulkPut(data.comments);
    await db.lessonPlans.bulkPut(data.lessonPlans);
  }

  /** Ghi đè toàn bộ trong MỘT transaction: lỗi ở bất kỳ bước nào → Dexie huỷ cả transaction, dữ liệu cũ còn nguyên. */
  private async writeAll(data: AppData) {
    await this.db.transaction("rw", this.tables, () => this.writeAllInTx(data));
  }

  private async countAll(): Promise<RestoreResult> {
    const db = this.db;
    const [classes, students, attendance, comments, lessonPlans, meta] = await Promise.all([
      db.classes.count(),
      db.students.count(),
      db.attendance.count(),
      db.comments.count(),
      db.lessonPlans.count(),
      db.meta.get("app"),
    ]);
    return { classes, students, attendance, comments, lessonPlans, isSample: meta?.isSample ?? false };
  }

  /**
   * Chỉ nạp dữ liệu mẫu khi máy THẬT SỰ trống (không có meta và mọi bảng rỗng).
   * Có dữ liệu mà thiếu meta (trạng thái lạ, ví dụ dữ liệu cũ bị hỏng meta) → KHÔNG nạp đè,
   * chỉ tạo lại meta (isSample = false) để giữ dữ liệu của GV. (QA S1)
   */
  async ensureSeeded(now: Date): Promise<boolean> {
    const db = this.db;
    return db.transaction("rw", this.tables, async () => {
      if (await db.meta.get("app")) return false;
      const counts = await Promise.all(this.tables.filter((t) => t.name !== "meta").map((t) => t.count()));
      if (counts.some((n) => n > 0)) {
        await db.meta.put({ key: "app", schemaVersion: SCHEMA_VERSION, isSample: false, createdAt: now.toISOString() });
        return false;
      }
      await this.writeAllInTx(buildSampleData(now));
      return true;
    });
  }

  async resetToSample(now: Date): Promise<void> {
    const existing = await this.db.meta.get("app");
    const data = buildSampleData(now);
    if (data.meta && existing?.lastBackupAt) data.meta.lastBackupAt = existing.lastBackupAt;
    await this.writeAll(data);
  }

  async clearSampleData(): Promise<void> {
    const db = this.db;
    await db.transaction("rw", this.tables, async () => {
      await Promise.all([db.classes.clear(), db.students.clear(), db.attendance.clear(), db.schedule.clear(), db.comments.clear(), db.lessonPlans.clear()]);
      const meta = await db.meta.get("app");
      const next: MetaRecord = meta
        ? { ...meta, isSample: false }
        : { key: "app", schemaVersion: SCHEMA_VERSION, isSample: false, createdAt: new Date().toISOString() };
      await db.meta.put(next);
      const teacher = await db.teacher.get("me");
      if (teacher) await db.teacher.put({ ...teacher, homeroomClassId: undefined });
    });
  }

  async exportBackup(now: Date): Promise<BackupFile> {
    return createBackup(await this.loadAll(), now);
  }

  /**
   * Khôi phục (QA S1):
   * 1. Kiểm tra lại file (phòng khi bị gọi với dữ liệu chưa kiểm tra) — sai thì ném RestoreError, không ghi gì.
   * 2. Ghi đè nguyên tử trong một transaction. KHÔNG bao giờ nạp dữ liệu mẫu ở đây.
   * 3. Đọc lại số lượng thực tế trên máy và đối chiếu với file → thông báo đúng sự thật.
   */
  async restoreBackup(backup: BackupFile): Promise<RestoreResult> {
    const check = validateBackup(backup);
    if (!check.ok) throw new RestoreError(check.detail ?? check.message);
    const expected = check.summary;
    // Đối chiếu NGAY TRONG transaction: không khớp → ném lỗi → Dexie rollback, dữ liệu cũ còn nguyên.
    return this.db.transaction("rw", this.tables, async () => {
      await this.writeAllInTx(backup.data);
      const result = await this.countAll();
      if (
        result.classes !== expected.classes ||
        result.students !== expected.students ||
        result.attendance !== expected.attendance ||
        result.comments !== expected.comments ||
        result.lessonPlans !== expected.lessonPlans ||
        !(await this.db.meta.get("app"))
      ) {
        throw new RestoreError("số bản ghi sau khi ghi không khớp với file");
      }
      return result;
    });
  }

  async markBackedUp(at: Date): Promise<void> {
    const meta = await this.db.meta.get("app");
    if (meta) await this.db.meta.put({ ...meta, lastBackupAt: at.toISOString() });
  }

  async updateTeacher(patch: Partial<Omit<TeacherRecord, "id">>): Promise<void> {
    const current = await this.db.teacher.get("me");
    if (current) await this.db.teacher.put({ ...current, ...patch });
  }

  async updateSettings(patch: Partial<Omit<SettingsRecord, "key">>): Promise<void> {
    const current = await this.db.settings.get("settings");
    if (current) await this.db.settings.put({ ...current, ...patch });
  }

  async addClass(input: Omit<ClassRecord, "id" | "isSample">): Promise<ClassRecord> {
    return this.db.transaction("rw", this.db.classes, this.db.teacher, async () => {
      const existing = await this.db.classes.toArray();
      const base = input.name
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/gi, "d")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "")
        || "lop";
      let id = base;
      for (let n = 2; existing.some((c) => c.id === id); n++) id = `${base}-${n}`;
      const rec: ClassRecord = { ...input, id };
      await this.db.classes.put(rec);
      const teacher = await this.db.teacher.get("me");
      if (teacher && rec.role === "homeroom" && !teacher.homeroomClassId) await this.db.teacher.put({ ...teacher, homeroomClassId: rec.id });
      return rec;
    });
  }

  async addStudent(classId: string, input: NewStudentInput): Promise<StudentRecord> {
    return this.db.transaction("rw", this.db.classes, this.db.students, async () => {
      const cls = await this.db.classes.get(classId);
      if (!cls) throw new Error("Lớp không tồn tại");
      const all = await this.db.students.toArray();
      const identity = nextStudentIdentity(all, classId, cls.name);
      const rec: StudentRecord = { tags: [], flagged: false, ...input, ...identity, classId };
      await this.db.students.put(rec);
      return rec;
    });
  }

  async updateStudent(id: string, patch: Partial<Omit<StudentRecord, "id" | "classId">>): Promise<StudentRecord> {
    return this.db.transaction("rw", this.db.students, async () => {
      const cur = await this.db.students.get(id);
      if (!cur) throw new Error("Không tìm thấy học sinh");
      const next = { ...cur, ...patch };
      await this.db.students.put(next);
      return next;
    });
  }

  async transferOutStudent(id: string, info: { date: string; toSchool?: string; note?: string }): Promise<StudentRecord> {
    return this.db.transaction("rw", this.db.students, async () => {
      const cur = await this.db.students.get(id);
      if (!cur) throw new Error("Không tìm thấy học sinh");
      const next = applyTransferOut(cur, info);
      await this.db.students.put(next);
      return next;
    });
  }

  async undoTransferOut(id: string): Promise<StudentRecord> {
    return this.db.transaction("rw", this.db.students, async () => {
      const cur = await this.db.students.get(id);
      if (!cur) throw new Error("Không tìm thấy học sinh");
      const next = undoTransferOut(cur);
      await this.db.students.put(next);
      return next;
    });
  }

  async deleteStudent(id: string): Promise<DeletedStudentSnapshot> {
    const db = this.db;
    return db.transaction("rw", db.students, db.comments, db.attendance, async () => {
      const student = await db.students.get(id);
      if (!student) throw new Error("Không tìm thấy học sinh");
      const comments = await db.comments.where("studentId").equals(id).toArray();
      const marks: DeletedStudentSnapshot["marks"] = [];
      const touched: AttendanceRecord[] = [];
      for (const a of await db.attendance.where("classId").equals(student.classId).toArray()) {
        const mark = a.records[id];
        if (!mark && !a.reasons?.[id]) continue;
        if (mark) marks.push({ attendanceId: a.id, mark, reason: a.reasons?.[id] });
        const records = { ...a.records };
        const reasons = { ...(a.reasons ?? {}) };
        delete records[id];
        delete reasons[id];
        touched.push({ ...a, records, reasons });
      }
      if (touched.length) await db.attendance.bulkPut(touched);
      await db.comments.bulkDelete(comments.map((c) => c.id));
      await db.students.delete(id);
      return { student, comments, marks };
    });
  }

  async restoreStudent(snapshot: DeletedStudentSnapshot): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.students, db.comments, db.attendance, async () => {
      await db.students.put(snapshot.student);
      if (snapshot.comments.length) await db.comments.bulkPut(snapshot.comments);
      for (const m of snapshot.marks) {
        const a = await db.attendance.get(m.attendanceId);
        if (!a) continue;
        await db.attendance.put({
          ...a,
          records: { ...a.records, [snapshot.student.id]: m.mark },
          reasons: m.reason ? { ...(a.reasons ?? {}), [snapshot.student.id]: m.reason } : a.reasons,
        });
      }
    });
  }

  async saveAttendance(
    classId: string,
    date: string,
    records: Record<string, AttendanceMark>,
    reasons: Record<string, string>,
    now: Date,
  ): Promise<AttendanceRecord> {
    const rec: AttendanceRecord = { id: `${classId}_${date}`, classId, date, records, reasons, savedAt: now.toISOString() };
    await this.db.attendance.put(rec);
    return rec;
  }

  async addComment(studentId: string, date: string, text: string, now: Date): Promise<CommentRecord> {
    const rec: CommentRecord = { id: `c-${studentId}-${now.getTime()}`, studentId, date, text: text.trim(), createdAt: now.toISOString() };
    await this.db.comments.put(rec);
    return rec;
  }

  async saveLessonPlan(plan: LessonPlanRecord): Promise<void> {
    await this.db.lessonPlans.put(plan);
  }

  async deleteLessonPlan(id: string): Promise<void> {
    await this.db.lessonPlans.delete(id);
  }

  async estimateUsage(): Promise<number | null> {
    if (typeof navigator === "undefined" || !navigator.storage?.estimate) return null;
    const est = await navigator.storage.estimate();
    return est.usage ?? null;
  }
}

let browserRepo: SproutRepository | null = null;

/** Repository dùng trong trình duyệt (một DB "sprout" cho cả app). */
export function getRepository(): SproutRepository {
  if (!browserRepo) browserRepo = new DexieRepository(new SproutDB());
  return browserRepo;
}
