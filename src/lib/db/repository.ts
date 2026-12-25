/**
 * Tầng truy cập dữ liệu (repository).
 * Giao diện chỉ gọi qua interface `SproutRepository`, không gọi Dexie trực tiếp,
 * để M7 thay bằng backend thật (API/Supabase…) mà không sửa component.
 */
import { createBackup, dropDanglingRefs, validateBackup, type BackupFile } from "./backup";
import { planClearSample } from "./clear-sample";
import { FILE_TABLE, SproutDB, TABLE_NAMES } from "./dexie-db";
import { buildSampleData } from "./seed";
import { ACTIVE_ASSESSMENT_CONFIG, type AssessmentConfig } from "@/config/assessment";
import { applyResultPatch, emptyResult, exemptionId, hasAnyContent, resultId, toggleCommonExamKeys, type ResultPatch } from "../assessment";
import { nextStudentIdentity, undoTransferOut, applyTransferOut } from "../classroom";
import { QUIZ } from "@/config/quiz";
import { applySubmissionPatch, emptySubmission, isEmptySubmission, submissionId, type SubmissionPatch } from "../assignments";
import { attemptId as quizAttemptId } from "../quiz";
import { clampElapsed, isChoice } from "../quiz-core";
import { isRealISODate } from "../date";
import { checkParentContact } from "../parents";
import { checkFile } from "../resources";
import { checkSchoolYear, normalizeSchoolYear, type SchoolYearCheck, type SchoolYearInput } from "../school-year";
import type { ScheduleChange } from "../schedule";
import {
  SCHEMA_VERSION,
  type AppData,
  type AttendanceMark,
  type AssignmentRecord,
  type AttendanceRecord,
  type ClassRecord,
  type CommentRecord,
  type ExemptionRecord,
  type HomeroomNoteRecord,
  type LessonPlanRecord,
  type HomeworkLevelCode,
  type ParentContactRecord,
  type QuizAssignmentRecord,
  type QuizAttemptRecord,
  type QuizRecord,
  type ResourceFileRecord,
  type ResourceRecord,
  type ResultRecord,
  type SettingsRecord,
  type StudentRecord,
  type SubmissionRecord,
  type TeacherRecord,
} from "./types";

/** Thời gian làm bài về khoảng file sao lưu nhận được (QA S2-01). */
const withCleanElapsed = (t: QuizAttemptRecord): QuizAttemptRecord => (t.elapsedSeconds === undefined ? t : { ...t, elapsedSeconds: clampElapsed(t.elapsedSeconds) });

/** Ngày sai dạng mà ghi được vào máy thì file sao lưu sau đó sẽ bị từ chối → chặn ngay lúc ghi. */
function assertDates(...dates: (string | undefined)[]) {
  if (dates.some((d) => d !== undefined && !isRealISODate(d))) throw new Error("Ngày không hợp lệ");
}

/** Thông tin nhập khi thêm học sinh (mã, STT, id do repository sinh). */
export type NewStudentInput = Omit<StudentRecord, "id" | "code" | "order" | "classId" | "tags" | "flagged"> & { tags?: string[]; flagged?: boolean };

/** Ảnh chụp dữ liệu của một học sinh đã xoá, để hoàn tác. */
export interface DeletedStudentSnapshot {
  student: StudentRecord;
  comments: CommentRecord[];
  /** id bản điểm danh → dấu + lý do của em đó */
  marks: { attendanceId: string; mark: AttendanceMark; reason?: string }[];
  /** Mã ghi chép chủ nhiệm đang gắn với em (bị gỡ liên kết khi xoá, gắn lại khi hoàn tác) */
  noteIds?: string[];
  /** Kết quả đánh giá và miễn môn của em (bị xoá cùng em, trả lại khi hoàn tác) */
  results?: ResultRecord[];
  exemptions?: ExemptionRecord[];
  /** Kết quả chấm bài tập của em (bị xoá cùng em, trả lại khi hoàn tác) */
  submissions?: SubmissionRecord[];
  /** Bài làm trắc nghiệm của em (bị xoá cùng em, trả lại khi hoàn tác) */
  quizAttempts?: QuizAttemptRecord[];
  /** Sổ liên lạc phụ huynh của em (bị xoá cùng em, trả lại khi hoàn tác) */
  parentContacts?: ParentContactRecord[];
}

/** Tệp học liệu cần lưu (nội dung nhị phân, ở bảng riêng, không vào sao lưu). */
export interface StoredFileInput {
  name: string;
  mime: string;
  data: ArrayBuffer;
}

/** Ảnh chụp học liệu đã xoá + tham chiếu bị gỡ, để hoàn tác. */
export interface DeletedResourceSnapshot {
  resource: ResourceRecord;
  file?: ResourceFileRecord;
  /** Giáo án đang gắn học liệu (đã gỡ khi xoá, gắn lại khi hoàn tác) */
  planIds: string[];
  /** Bài tập đang đính kèm học liệu */
  assignmentIds: string[];
}

/** Ảnh chụp bài tập đã xoá kèm kết quả chấm, để hoàn tác. */
export interface DeletedAssignmentSnapshot {
  assignment: AssignmentRecord;
  submissions: SubmissionRecord[];
}

/** Ảnh chụp một lần giao trắc nghiệm đã xoá kèm bài làm, để hoàn tác. */
export interface DeletedQuizAssignmentSnapshot {
  assignment: QuizAssignmentRecord;
  attempts: QuizAttemptRecord[];
}

/** Kết quả áp dụng một lần nhập danh sách: dùng để hoàn tác. */
export interface ImportUndo {
  classId: string;
  /** Mã học sinh vừa thêm */
  addedIds: string[];
  /** Bản ghi học sinh TRƯỚC khi sửa (để trả lại) */
  before: StudentRecord[];
}

export interface ImportOps {
  adds: NewStudentInput[];
  updates: { id: string; patch: Partial<Omit<StudentRecord, "id" | "classId">> }[];
}

/** Số liệu đọc lại từ máy sau khi khôi phục (dùng cho thông báo). */
export interface RestoreResult {
  classes: number;
  students: number;
  attendance: number;
  comments: number;
  lessonPlans: number;
  homeroomNotes: number;
  results: number;
  exemptions: number;
  resources: number;
  assignments: number;
  submissions: number;
  quizzes: number;
  quizAssignments: number;
  quizAttempts: number;
  parentContacts: number;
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

  /** Nhập danh sách: thêm em mới + cập nhật em đã có trong MỘT giao dịch (lỗi → không ghi gì). Không xoá ai. */
  importStudents(classId: string, ops: ImportOps): Promise<ImportUndo>;
  undoImport(undo: ImportUndo): Promise<void>;

  // ---- Điểm danh ----
  /** Lưu điểm danh một ngày (ghi đè bản cũ cùng lớp+ngày). */
  saveAttendance(classId: string, date: string, records: Record<string, AttendanceMark>, reasons: Record<string, string>, now: Date): Promise<AttendanceRecord>;

  // ---- Nhận xét ----
  addComment(studentId: string, date: string, text: string, now: Date): Promise<CommentRecord>;

  // ---- Giáo án (M3) ----
  /** Thêm hoặc ghi đè một giáo án (dùng cho cả lưu nháp tự động). */
  saveLessonPlan(plan: LessonPlanRecord): Promise<void>;
  /** Xoá giáo án. Bài tập từ giáo án này được gỡ liên kết (giữ tên bài). Trả về mã bài tập đã gỡ để hoàn tác. */
  deleteLessonPlan(id: string): Promise<string[]>;
  /** Hoàn tác xoá giáo án: ghi lại giáo án và nối lại các bài tập đã gỡ. */
  restoreLessonPlan(plan: LessonPlanRecord, assignmentIds: string[]): Promise<void>;

  // ---- Lịch dạy (M6) ----
  /**
   * Áp dụng một thay đổi lịch (thêm/sửa/xoá tiết) cùng các giáo án cần cập nhật tham chiếu tiết, trong MỘT giao dịch:
   * lỗi → không ghi gì. Kiểm tra lớp tồn tại.
   */
  applyScheduleChange(change: ScheduleChange, plans?: LessonPlanRecord[]): Promise<void>;

  // ---- Thư viện học liệu (M7) ----
  /** Thêm/ghi đè học liệu. Có `file` thì lưu nội dung tệp (kiểm tra giới hạn) trong cùng giao dịch. Học liệu không phải tệp thì xoá tệp cũ. */
  saveResource(resource: ResourceRecord, file?: StoredFileInput): Promise<ResourceRecord>;
  /** Xoá học liệu: gỡ khỏi giáo án và bài tập, trả về ảnh chụp để hoàn tác. */
  deleteResource(id: string): Promise<DeletedResourceSnapshot>;
  restoreResource(snapshot: DeletedResourceSnapshot): Promise<void>;
  getResourceFile(id: string): Promise<ResourceFileRecord | undefined>;
  /** Mã học liệu đang có nội dung tệp trên máy này (sau khi khôi phục từ file sao lưu, tệp có thể chưa có). */
  listStoredFileIds(): Promise<string[]>;

  // ---- Bài tập (M7) ----
  saveAssignment(a: AssignmentRecord): Promise<void>;
  deleteAssignment(id: string): Promise<DeletedAssignmentSnapshot>;
  restoreAssignment(snapshot: DeletedAssignmentSnapshot): Promise<void>;
  /** Sửa MỘT ô chấm của một học sinh (đọc bản hiện tại trong giao dịch). Bản ghi rỗng thì xoá. */
  patchSubmission(assignmentId: string, studentId: string, patch: SubmissionPatch, now: Date): Promise<SubmissionRecord | null>;
  /** Đặt một mức cho các em CHƯA có mức và không "Chưa nộp". Trả về số em đã đặt. */
  fillSubmissionLevel(assignmentId: string, level: HomeworkLevelCode, now: Date): Promise<number>;

  // ---- Cài đặt năm học (M7) ----
  /** Kiểm tra rồi ghi: ngày bắt đầu tuần 1 (Thứ Hai), giờ tiết, thời lượng, ngưỡng. Sai → ném lỗi, không ghi gì. */
  saveSchoolYear(input: SchoolYearInput, now: Date): Promise<SchoolYearCheck>;

  // ---- Trắc nghiệm và đề thi thử (M9) ----
  /** Thêm/ghi đè bài trắc nghiệm (kiểm tra tên, số câu, mã câu không lặp). */
  saveQuiz(q: QuizRecord): Promise<void>;
  /** Xoá bài trắc nghiệm. Các lần giao đã tạo giữ bản chụp riêng nên không bị ảnh hưởng. Trả về bản ghi để hoàn tác. */
  deleteQuiz(id: string): Promise<QuizRecord | undefined>;
  /** Giao bài/đề cho một lớp. Lớp không tồn tại hoặc không có câu → ném lỗi, không ghi. */
  saveQuizAssignment(a: QuizAssignmentRecord): Promise<void>;
  deleteQuizAssignment(id: string): Promise<DeletedQuizAssignmentSnapshot>;
  restoreQuizAssignment(snapshot: DeletedQuizAssignmentSnapshot): Promise<void>;
  /** Ghi bài làm đã nộp (ghi đè lần trước của cùng em). Kiểm tra: lần giao, em thuộc lớp, số câu, 0 ≤ đúng ≤ tổng. */
  saveQuizAttempt(t: QuizAttemptRecord): Promise<void>;
  /** Xoá bài làm của một em để cho làm lại. Trả về bản ghi đã xoá (hoàn tác). */
  deleteQuizAttempt(id: string): Promise<QuizAttemptRecord | undefined>;
  restoreQuizAttempt(t: QuizAttemptRecord): Promise<void>;

  // ---- Sổ liên lạc phụ huynh ----
  /** Thêm/ghi đè một lần trao đổi. Kiểm tra: em còn trong máy, ngày, hình thức, nội dung. Sai → ném lỗi, không ghi. Lớp lấy theo em. */
  saveParentContact(c: ParentContactRecord): Promise<ParentContactRecord>;
  /** Trả về bản ghi đã xoá để hoàn tác (ghi lại bằng saveParentContact). */
  deleteParentContact(id: string): Promise<ParentContactRecord | undefined>;

  // ---- Ghi chép công tác chủ nhiệm (M4) ----
  saveHomeroomNote(note: HomeroomNoteRecord): Promise<void>;
  deleteHomeroomNote(id: string): Promise<void>;

  // ---- Sổ theo dõi kết quả (M5) ----
  /** Sửa MỘT ô của một học sinh trong một kỳ (đọc bản hiện tại trong giao dịch rồi ghi, nên ghi liên tiếp không đè nhau). */
  patchResult(classId: string, studentId: string, periodId: string, patch: ResultPatch, now: Date, config?: AssessmentConfig): Promise<ResultRecord>;
  /** Đặt mức cho các ô phẩm chất/năng lực CÒN TRỐNG (không ghi đè ô đã có). Trả về số ô đã đặt. */
  fillEmptyQualities(classId: string, periodId: string, studentIds: string[], cells: { kind: "quality" | "competency"; item: string }[], code: string, now: Date, config?: AssessmentConfig): Promise<number>;
  /** Đặt hoặc bỏ "Miễn" môn cho một học sinh (mọi kỳ). Dữ liệu đã nhập của môn đó được giữ lại, chỉ ẩn khỏi thống kê. */
  setExemption(classId: string, studentId: string, subjectId: string, exempt: boolean, now: Date, note?: string): Promise<void>;
  /** Đánh dấu / bỏ đánh dấu môn × kỳ dùng đề chung của Sở. */
  setCommonExam(subjectId: string, periodId: string, on: boolean): Promise<void>;
}

export class DexieRepository implements SproutRepository {
  constructor(private readonly db: SproutDB) {}

  /** Mọi bảng (gồm bảng tệp học liệu) — dùng cho phạm vi giao dịch. */
  private get tables() {
    return [...TABLE_NAMES, FILE_TABLE].map((n) => this.db.table(n));
  }

  async loadAll(): Promise<AppData> {
    const db = this.db;
    return db.transaction("r", this.tables, async () => {
      const [meta, teacher, settings, classes, students, attendance, schedule, comments, lessonPlans, homeroomNotes, results, exemptions, resources, assignments, submissions, quizzes, quizAssignments, quizAttempts, parentContacts] = await Promise.all([
        db.meta.get("app"),
        db.teacher.get("me"),
        db.settings.get("settings"),
        db.classes.toArray(),
        db.students.orderBy("order").toArray(),
        db.attendance.toArray(),
        db.schedule.toArray(),
        db.comments.toArray(),
        db.lessonPlans.toArray(),
        db.homeroomNotes.toArray(),
        db.results.toArray(),
        db.exemptions.toArray(),
        db.resources.toArray(),
        db.assignments.toArray(),
        db.submissions.toArray(),
        db.quizzes.toArray(),
        db.quizAssignments.toArray(),
        db.quizAttempts.toArray(),
        db.parentContacts.toArray(),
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
        homeroomNotes: homeroomNotes.sort((a, b) => a.id.localeCompare(b.id)),
        results: results.sort((a, b) => a.id.localeCompare(b.id)),
        exemptions: exemptions.sort((a, b) => a.id.localeCompare(b.id)),
        resources: resources.sort((a, b) => a.id.localeCompare(b.id)),
        assignments: assignments.sort((a, b) => a.id.localeCompare(b.id)),
        submissions: submissions.sort((a, b) => a.id.localeCompare(b.id)),
        quizzes: quizzes.sort((a, b) => a.id.localeCompare(b.id)),
        quizAssignments: quizAssignments.sort((a, b) => a.id.localeCompare(b.id)),
        quizAttempts: quizAttempts.sort((a, b) => a.id.localeCompare(b.id)),
        parentContacts: parentContacts.sort((a, b) => a.id.localeCompare(b.id)),
      };
    });
  }

  /** Xoá sạch rồi ghi lại toàn bộ — phải gọi bên trong transaction "rw" trên mọi bảng. */
  private async writeAllInTx(data: AppData, keepFiles = false) {
    const db = this.db;
    for (const t of this.tables) if (!(keepFiles && t.name === FILE_TABLE)) await t.clear();
    if (data.meta) await db.meta.put(data.meta);
    if (data.teacher) await db.teacher.put(data.teacher);
    if (data.settings) await db.settings.put(data.settings);
    await db.classes.bulkPut(data.classes);
    await db.students.bulkPut(data.students);
    await db.attendance.bulkPut(data.attendance);
    await db.schedule.bulkPut(data.schedule);
    await db.comments.bulkPut(data.comments);
    await db.lessonPlans.bulkPut(data.lessonPlans);
    await db.homeroomNotes.bulkPut(data.homeroomNotes);
    await db.results.bulkPut(data.results);
    await db.exemptions.bulkPut(data.exemptions);
    await db.resources.bulkPut(data.resources);
    await db.assignments.bulkPut(data.assignments);
    await db.submissions.bulkPut(data.submissions);
    await db.quizzes.bulkPut(data.quizzes);
    await db.quizAssignments.bulkPut(data.quizAssignments);
    await db.quizAttempts.bulkPut(data.quizAttempts);
    await db.parentContacts.bulkPut(data.parentContacts);
    if (keepFiles) {
      // Khôi phục không mang theo tệp: giữ tệp đang có cho học liệu còn trong file, bỏ tệp của học liệu không còn
      const keep = data.resources.filter((r) => r.source === "file").map((r) => r.id);
      await db.resourceFiles.where(":id").noneOf(keep).delete();
    }
  }

  /** Ghi đè toàn bộ trong MỘT transaction: lỗi ở bất kỳ bước nào → Dexie huỷ cả transaction, dữ liệu cũ còn nguyên. */
  private async writeAll(data: AppData) {
    await this.db.transaction("rw", this.tables, () => this.writeAllInTx(data));
  }

  private async countAll(): Promise<RestoreResult> {
    const db = this.db;
    const [classes, students, attendance, comments, lessonPlans, homeroomNotes, results, exemptions, resources, assignments, submissions, quizzes, quizAssignments, quizAttempts, parentContacts, meta] = await Promise.all([
      db.classes.count(),
      db.students.count(),
      db.attendance.count(),
      db.comments.count(),
      db.lessonPlans.count(),
      db.homeroomNotes.count(),
      db.results.count(),
      db.exemptions.count(),
      db.resources.count(),
      db.assignments.count(),
      db.submissions.count(),
      db.quizzes.count(),
      db.quizAssignments.count(),
      db.quizAttempts.count(),
      db.parentContacts.count(),
      db.meta.get("app"),
    ]);
    return { classes, students, attendance, comments, lessonPlans, homeroomNotes, results, exemptions, resources, assignments, submissions, quizzes, quizAssignments, quizAttempts, parentContacts, isSample: meta?.isSample ?? false };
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

  /**
   * Xoá CHỈ dữ liệu mẫu (QA S-01). Cái gì xoá, cái gì giữ do `planClearSample` quyết định; hộp thoại xác nhận dùng cùng hàm đó để báo trước.
   */
  async clearSampleData(): Promise<void> {
    const db = this.db;
    await db.transaction("rw", this.tables, async () => {
      const data = await this.loadAll();
      const { next } = planClearSample(data);
      for (const name of TABLE_NAMES) {
        const before = data[name];
        const after = next[name];
        if (!Array.isArray(before) || !Array.isArray(after)) continue; // meta, teacher, settings ghi riêng bên dưới
        const old = new Map<string, unknown>(before.map((r) => [r.id, r]));
        const keep = new Set<string>(after.map((r) => r.id));
        const gone = [...old.keys()].filter((id) => !keep.has(id));
        const changed = after.filter((r) => old.get(r.id) !== r);
        if (gone.length) await db.table(name).bulkDelete(gone);
        if (changed.length) await db.table(name).bulkPut(changed);
        if (name === "resources" && gone.length) await db.resourceFiles.bulkDelete(gone);
      }
      await db.meta.put(next.meta ?? { key: "app", schemaVersion: SCHEMA_VERSION, isSample: false, createdAt: new Date().toISOString() });
      if (next.teacher && next.teacher !== data.teacher) await db.teacher.put(next.teacher);
    });
  }

  async exportBackup(now: Date): Promise<BackupFile> {
    return createBackup(dropDanglingRefs(await this.loadAll()), now);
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
      // Ghi bản ĐÃ chuẩn hoá (bổ sung bảng thiếu, kẹp số lạ), không ghi thẳng nội dung file
      await this.writeAllInTx(check.backup.data, true);
      const result = await this.countAll();
      if (
        result.classes !== expected.classes ||
        result.students !== expected.students ||
        result.attendance !== expected.attendance ||
        result.comments !== expected.comments ||
        result.lessonPlans !== expected.lessonPlans ||
        result.homeroomNotes !== expected.homeroomNotes ||
        result.results !== expected.results ||
        result.exemptions !== expected.exemptions ||
        result.resources !== expected.resources ||
        result.assignments !== expected.assignments ||
        result.submissions !== expected.submissions ||
        result.quizzes !== expected.quizzes ||
        result.quizAssignments !== expected.quizAssignments ||
        result.quizAttempts !== expected.quizAttempts ||
        result.parentContacts !== expected.parentContacts ||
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
    assertDates(input.dob, input.joinedAt, input.leftAt);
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
    assertDates(patch.dob, patch.joinedAt, patch.leftAt);
    return this.db.transaction("rw", this.db.students, async () => {
      const cur = await this.db.students.get(id);
      if (!cur) throw new Error("Không tìm thấy học sinh");
      const next = { ...cur, ...patch };
      await this.db.students.put(next);
      return next;
    });
  }

  async transferOutStudent(id: string, info: { date: string; toSchool?: string; note?: string }): Promise<StudentRecord> {
    assertDates(info.date);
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
    return db.transaction("rw", [db.students, db.comments, db.attendance, db.homeroomNotes, db.results, db.exemptions, db.submissions, db.quizAttempts, db.parentContacts], async () => {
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
      const linked = await db.homeroomNotes.filter((n) => n.studentId === id).toArray();
      if (linked.length) await db.homeroomNotes.bulkPut(linked.map((n) => ({ ...n, studentId: undefined })));
      const results = await db.results.where("studentId").equals(id).toArray();
      const exemptions = await db.exemptions.where("studentId").equals(id).toArray();
      await db.results.bulkDelete(results.map((r) => r.id));
      await db.exemptions.bulkDelete(exemptions.map((e) => e.id));
      const submissions = await db.submissions.where("studentId").equals(id).toArray();
      await db.submissions.bulkDelete(submissions.map((x) => x.id));
      const quizAttempts = await db.quizAttempts.where("studentId").equals(id).toArray();
      await db.quizAttempts.bulkDelete(quizAttempts.map((x) => x.id));
      const parentContacts = await db.parentContacts.where("studentId").equals(id).toArray();
      await db.parentContacts.bulkDelete(parentContacts.map((x) => x.id));
      await db.students.delete(id);
      return { student, comments, marks, noteIds: linked.map((n) => n.id), results, exemptions, submissions, quizAttempts, parentContacts };
    });
  }

  async restoreStudent(snapshot: DeletedStudentSnapshot): Promise<void> {
    const db = this.db;
    await db.transaction("rw", [db.students, db.comments, db.attendance, db.homeroomNotes, db.results, db.exemptions, db.submissions, db.quizAttempts, db.parentContacts], async () => {
      await db.students.put(snapshot.student);
      if (snapshot.parentContacts?.length) await db.parentContacts.bulkPut(snapshot.parentContacts);
      if (snapshot.quizAttempts?.length) await db.quizAttempts.bulkPut(snapshot.quizAttempts);
      if (snapshot.submissions?.length) await db.submissions.bulkPut(snapshot.submissions);
      if (snapshot.results?.length) await db.results.bulkPut(snapshot.results);
      if (snapshot.exemptions?.length) await db.exemptions.bulkPut(snapshot.exemptions);
      for (const nid of snapshot.noteIds ?? []) {
        const n = await db.homeroomNotes.get(nid);
        if (n) await db.homeroomNotes.put({ ...n, studentId: snapshot.student.id });
      }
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

  async importStudents(classId: string, ops: ImportOps): Promise<ImportUndo> {
    const db = this.db;
    return db.transaction("rw", db.classes, db.students, async () => {
      const cls = await db.classes.get(classId);
      if (!cls) throw new Error("Lớp không tồn tại");
      const all = await db.students.toArray();
      const before: StudentRecord[] = [];
      for (const u of ops.updates) {
        const cur = all.find((s) => s.id === u.id);
        if (!cur || cur.classId !== classId) throw new Error("Không tìm thấy học sinh cần cập nhật");
        before.push(cur);
        await db.students.put({ ...cur, ...u.patch });
      }
      const addedIds: string[] = [];
      for (const input of ops.adds) {
        const identity = nextStudentIdentity(all, classId, cls.name);
        const rec: StudentRecord = { tags: [], flagged: false, ...input, ...identity, classId };
        await db.students.put(rec);
        all.push(rec);
        addedIds.push(rec.id);
      }
      return { classId, addedIds, before };
    });
  }

  async undoImport(undo: ImportUndo): Promise<void> {
    const db = this.db;
    await db.transaction("rw", [db.students, db.comments, db.attendance, db.homeroomNotes, db.results, db.exemptions, db.submissions, db.quizAttempts, db.parentContacts], async () => {
      if (undo.addedIds.length) {
        // Không để bản ghi nào trỏ tới em vừa gỡ (file sao lưu sẽ bị từ chối)
        const gone = new Set(undo.addedIds);
        await db.comments.where("studentId").anyOf(undo.addedIds).delete();
        for (const a of await db.attendance.where("classId").equals(undo.classId).toArray()) {
          if (![...Object.keys(a.records), ...Object.keys(a.reasons ?? {})].some((id) => gone.has(id))) continue;
          const without = <T,>(m: Record<string, T>) => Object.fromEntries(Object.entries(m).filter(([id]) => !gone.has(id)));
          await db.attendance.put({ ...a, records: without(a.records), ...(a.reasons ? { reasons: without(a.reasons) } : {}) });
        }
        const notes = await db.homeroomNotes.filter((n) => !!n.studentId && gone.has(n.studentId)).toArray();
        if (notes.length) await db.homeroomNotes.bulkPut(notes.map((n) => ({ ...n, studentId: undefined })));
        await db.parentContacts.where("studentId").anyOf(undo.addedIds).delete();
        await db.quizAttempts.where("studentId").anyOf(undo.addedIds).delete();
        await db.submissions.where("studentId").anyOf(undo.addedIds).delete();
        await db.students.bulkDelete(undo.addedIds);
        // Em mới thêm mà đã kịp nhập kết quả: bỏ luôn để không còn bản ghi mồ côi
        await db.results.where("studentId").anyOf(undo.addedIds).delete();
        await db.exemptions.where("studentId").anyOf(undo.addedIds).delete();
      }
      if (undo.before.length) await db.students.bulkPut(undo.before);
    });
  }

  async saveAttendance(
    classId: string,
    date: string,
    records: Record<string, AttendanceMark>,
    reasons: Record<string, string>,
    now: Date,
  ): Promise<AttendanceRecord> {
    assertDates(date);
    const rec: AttendanceRecord = { id: `${classId}_${date}`, classId, date, records, reasons, savedAt: now.toISOString() };
    await this.db.attendance.put(rec);
    return rec;
  }

  async addComment(studentId: string, date: string, text: string, now: Date): Promise<CommentRecord> {
    assertDates(date);
    const rec: CommentRecord = { id: `c-${studentId}-${now.getTime()}`, studentId, date, text: text.trim(), createdAt: now.toISOString() };
    await this.db.comments.put(rec);
    return rec;
  }

  async saveLessonPlan(plan: LessonPlanRecord): Promise<void> {
    await this.db.lessonPlans.put(plan);
  }

  async deleteLessonPlan(id: string): Promise<string[]> {
    const db = this.db;
    return db.transaction("rw", db.lessonPlans, db.assignments, async () => {
      const plan = await db.lessonPlans.get(id);
      // Bài tập giao từ giáo án này: gỡ liên kết, giữ tên bài để vẫn hiện "Từ giáo án …"
      const linked = await db.assignments.where("lessonPlanId").equals(id).toArray();
      if (linked.length) {
        await db.assignments.bulkPut(
          linked.map((a) => {
            const copy = { ...a, lessonTitle: a.lessonTitle ?? plan?.title };
            delete copy.lessonPlanId;
            return copy;
          }),
        );
      }
      await db.lessonPlans.delete(id);
      return linked.map((a) => a.id);
    });
  }

  async restoreLessonPlan(plan: LessonPlanRecord, assignmentIds: string[]): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.lessonPlans, db.assignments, async () => {
      await db.lessonPlans.put(plan);
      for (const aid of assignmentIds) {
        const a = await db.assignments.get(aid);
        if (a && !a.lessonPlanId) await db.assignments.put({ ...a, lessonPlanId: plan.id });
      }
    });
  }

  async applyScheduleChange(change: ScheduleChange, plans: LessonPlanRecord[] = []): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.classes, db.schedule, db.lessonPlans, async () => {
      for (const p of change.put) {
        if (p.classId && !(await db.classes.get(p.classId))) throw new Error("Lớp không tồn tại");
      }
      if (change.remove.length) await db.schedule.bulkDelete(change.remove);
      if (change.put.length) await db.schedule.bulkPut(change.put);
      if (plans.length) await db.lessonPlans.bulkPut(plans);
    });
  }

  async saveResource(resource: ResourceRecord, file?: StoredFileInput): Promise<ResourceRecord> {
    const db = this.db;
    return db.transaction("rw", db.resources, db.resourceFiles, async () => {
      let next: ResourceRecord = { ...resource };
      if (resource.source === "file") {
        if (file) {
          const others = (await db.resources.toArray()).filter((r) => r.id !== resource.id);
          const problem = checkFile({ name: file.name, size: file.data.byteLength }, others);
          if (problem) throw new Error(problem);
          next = { ...next, file: { name: file.name, size: file.data.byteLength, mime: file.mime } };
          await db.resourceFiles.put({ id: resource.id, name: file.name, mime: file.mime, size: file.data.byteLength, data: file.data });
        } else if (!(await db.resourceFiles.get(resource.id))) {
          throw new Error("Học liệu dạng tệp cần có tệp. Hãy chọn tệp.");
        }
      } else {
        await db.resourceFiles.delete(resource.id);
        delete next.file;
      }
      await db.resources.put(next);
      return next;
    });
  }

  async deleteResource(id: string): Promise<DeletedResourceSnapshot> {
    const db = this.db;
    return db.transaction("rw", db.resources, db.resourceFiles, db.lessonPlans, db.assignments, async () => {
      const resource = await db.resources.get(id);
      if (!resource) throw new Error("Không tìm thấy học liệu");
      const file = await db.resourceFiles.get(id);
      const plans = (await db.lessonPlans.toArray()).filter((p) => p.resourceIds?.includes(id));
      for (const p of plans) {
        const rest = (p.resourceIds ?? []).filter((x) => x !== id);
        await db.lessonPlans.put({ ...p, resourceIds: rest.length ? rest : undefined });
      }
      const assignments = await db.assignments.where("resourceId").equals(id).toArray();
      for (const a of assignments) await db.assignments.put({ ...a, resourceId: undefined });
      await db.resourceFiles.delete(id);
      await db.resources.delete(id);
      return { resource, file, planIds: plans.map((p) => p.id), assignmentIds: assignments.map((a) => a.id) };
    });
  }

  async restoreResource(snapshot: DeletedResourceSnapshot): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.resources, db.resourceFiles, db.lessonPlans, db.assignments, async () => {
      await db.resources.put(snapshot.resource);
      if (snapshot.file) await db.resourceFiles.put(snapshot.file);
      for (const pid of snapshot.planIds) {
        const p = await db.lessonPlans.get(pid);
        if (p && !p.resourceIds?.includes(snapshot.resource.id)) await db.lessonPlans.put({ ...p, resourceIds: [...(p.resourceIds ?? []), snapshot.resource.id] });
      }
      for (const aid of snapshot.assignmentIds) {
        const a = await db.assignments.get(aid);
        if (a && !a.resourceId) await db.assignments.put({ ...a, resourceId: snapshot.resource.id });
      }
    });
  }

  async getResourceFile(id: string): Promise<ResourceFileRecord | undefined> {
    return this.db.resourceFiles.get(id);
  }

  async listStoredFileIds(): Promise<string[]> {
    return (await this.db.resourceFiles.toCollection().primaryKeys()) as string[];
  }

  async saveAssignment(a: AssignmentRecord): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.classes, db.lessonPlans, db.resources, db.assignments, async () => {
      if (!(await db.classes.get(a.classId))) throw new Error("Lớp không tồn tại");
      if (a.lessonPlanId && !(await db.lessonPlans.get(a.lessonPlanId))) throw new Error("Giáo án không còn tồn tại");
      if (a.resourceId && !(await db.resources.get(a.resourceId))) throw new Error("Học liệu không còn tồn tại");
      await db.assignments.put({ ...a, title: a.title.trim() });
    });
  }

  async deleteAssignment(id: string): Promise<DeletedAssignmentSnapshot> {
    const db = this.db;
    return db.transaction("rw", db.assignments, db.submissions, async () => {
      const assignment = await db.assignments.get(id);
      if (!assignment) throw new Error("Không tìm thấy bài tập");
      const submissions = await db.submissions.where("assignmentId").equals(id).toArray();
      await db.submissions.bulkDelete(submissions.map((s) => s.id));
      await db.assignments.delete(id);
      return { assignment, submissions };
    });
  }

  async restoreAssignment(snapshot: DeletedAssignmentSnapshot): Promise<void> {
    const db = this.db;
    await db.transaction("rw", [db.lessonPlans, db.resources, db.students, db.assignments, db.submissions], async () => {
      const a = snapshot.assignment;
      // Tham chiếu có thể đã biến mất trong lúc chờ hoàn tác: gỡ nhẹ nhàng thay vì báo lỗi
      const next = { ...a };
      if (next.lessonPlanId && !(await db.lessonPlans.get(next.lessonPlanId))) delete next.lessonPlanId;
      if (next.resourceId && !(await db.resources.get(next.resourceId))) delete next.resourceId;
      await db.assignments.put(next);
      const keep: SubmissionRecord[] = [];
      for (const s of snapshot.submissions) if (await db.students.get(s.studentId)) keep.push(s);
      if (keep.length) await db.submissions.bulkPut(keep);
    });
  }

  async patchSubmission(assignmentId: string, studentId: string, patch: SubmissionPatch, now: Date): Promise<SubmissionRecord | null> {
    const db = this.db;
    return db.transaction("rw", db.assignments, db.students, db.submissions, async () => {
      const a = await db.assignments.get(assignmentId);
      if (!a) throw new Error("Không tìm thấy bài tập");
      const student = await db.students.get(studentId);
      if (!student || student.classId !== a.classId) throw new Error("Không tìm thấy học sinh trong lớp này");
      if (student.leftAt) throw new Error("Em đã chuyển đi, không chấm thêm");
      const id = submissionId(assignmentId, studentId);
      const base = (await db.submissions.get(id)) ?? emptySubmission(assignmentId, a.classId, studentId, now.toISOString());
      const next = applySubmissionPatch(base, patch, now.toISOString());
      if (isEmptySubmission(next)) {
        await db.submissions.delete(id);
        return null;
      }
      await db.submissions.put(next);
      return next;
    });
  }

  async fillSubmissionLevel(assignmentId: string, level: HomeworkLevelCode, now: Date): Promise<number> {
    const db = this.db;
    return db.transaction("rw", db.assignments, db.students, db.submissions, async () => {
      const a = await db.assignments.get(assignmentId);
      if (!a) throw new Error("Không tìm thấy bài tập");
      const students = (await db.students.where("classId").equals(a.classId).toArray()).filter((s) => !s.leftAt);
      let n = 0;
      for (const st of students) {
        const id = submissionId(assignmentId, st.id);
        const cur = (await db.submissions.get(id)) ?? emptySubmission(assignmentId, a.classId, st.id, now.toISOString());
        if (cur.notSubmitted || cur.level) continue;
        await db.submissions.put(applySubmissionPatch(cur, { type: "level", level }, now.toISOString()));
        n++;
      }
      return n;
    });
  }

  async saveSchoolYear(input: SchoolYearInput, now: Date): Promise<SchoolYearCheck> {
    const db = this.db;
    return db.transaction("rw", db.settings, db.schedule, db.lessonPlans, db.attendance, async () => {
      const cur = await db.settings.get("settings");
      if (!cur) throw new Error("Chưa có cài đặt để sửa");
      const next = normalizeSchoolYear(input);
      const check = checkSchoolYear(next, {
        schoolYear: cur.schoolYear,
        current: cur,
        schedule: await db.schedule.toArray(),
        lessonPlans: await db.lessonPlans.toArray(),
        attendance: await db.attendance.toArray(),
        now,
      });
      if (!check.ok) {
        const first = check.errors.week1Start ?? check.errors.periods ?? check.errors.periodMinutes ?? check.errors.concernAbsenceThreshold ?? Object.values(check.errors.periodRows)[0] ?? "Cài đặt chưa hợp lệ";
        throw new Error(first);
      }
      await db.settings.put({ ...cur, ...next });
      return check;
    });
  }

  // ---- Trắc nghiệm và đề thi thử (M9) ----
  async saveQuiz(q: QuizRecord): Promise<void> {
    const title = q.title.trim();
    if (!title || title.length > QUIZ.titleMaxLength) throw new Error("Tên bài trắc nghiệm không hợp lệ");
    if (q.questionIds.length < QUIZ.minCount || q.questionIds.length > QUIZ.maxCount || new Set(q.questionIds).size !== q.questionIds.length) throw new Error("Số câu không hợp lệ");
    await this.db.quizzes.put({ ...q, title });
  }

  async deleteQuiz(id: string): Promise<QuizRecord | undefined> {
    const db = this.db;
    return db.transaction("rw", db.quizzes, async () => {
      const q = await db.quizzes.get(id);
      if (q) await db.quizzes.delete(id);
      return q;
    });
  }

  async saveQuizAssignment(a: QuizAssignmentRecord): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.classes, db.quizAssignments, async () => {
      if (!(await db.classes.get(a.classId))) throw new Error("Lớp không tồn tại");
      if (a.questionIds.length === 0 || new Set(a.questionIds).size !== a.questionIds.length) throw new Error("Danh sách câu không hợp lệ");
      await db.quizAssignments.put(a);
    });
  }

  async deleteQuizAssignment(id: string): Promise<DeletedQuizAssignmentSnapshot> {
    const db = this.db;
    return db.transaction("rw", db.quizAssignments, db.quizAttempts, async () => {
      const assignment = await db.quizAssignments.get(id);
      if (!assignment) throw new Error("Không tìm thấy bài đã giao");
      const attempts = await db.quizAttempts.where("assignmentId").equals(id).toArray();
      await db.quizAttempts.bulkDelete(attempts.map((t) => t.id));
      await db.quizAssignments.delete(id);
      return { assignment, attempts };
    });
  }

  async restoreQuizAssignment(snapshot: DeletedQuizAssignmentSnapshot): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.classes, db.students, db.quizAssignments, db.quizAttempts, async () => {
      if (!(await db.classes.get(snapshot.assignment.classId))) throw new Error("Lớp không còn");
      await db.quizAssignments.put(snapshot.assignment);
      const students = new Set((await db.students.toArray()).map((s) => s.id));
      await db.quizAttempts.bulkPut(snapshot.attempts.filter((t) => students.has(t.studentId)).map(withCleanElapsed));
    });
  }

  async saveQuizAttempt(t: QuizAttemptRecord): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.students, db.quizAssignments, db.quizAttempts, async () => {
      const a = await db.quizAssignments.get(t.assignmentId);
      if (!a) throw new Error("Không tìm thấy bài đã giao");
      const student = await db.students.get(t.studentId);
      if (!student || student.classId !== a.classId || student.leftAt) throw new Error("Học sinh không thuộc lớp được giao");
      const total = a.questionIds.length;
      if (t.total !== total || !Number.isInteger(t.correct) || t.correct < 0 || t.correct > total) throw new Error("Kết quả không khớp với đề");
      const valid = new Set(a.questionIds);
      const answers: QuizAttemptRecord["answers"] = {};
      for (const [k, v] of Object.entries(t.answers)) if (valid.has(k) && isChoice(v)) answers[k] = v;
      await db.quizAttempts.put(withCleanElapsed({ ...t, id: quizAttemptId(t.assignmentId, t.studentId), classId: a.classId, answers }));
    });
  }

  async deleteQuizAttempt(id: string): Promise<QuizAttemptRecord | undefined> {
    const db = this.db;
    return db.transaction("rw", db.quizAttempts, async () => {
      const t = await db.quizAttempts.get(id);
      if (t) await db.quizAttempts.delete(id);
      return t;
    });
  }

  async restoreQuizAttempt(t: QuizAttemptRecord): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.quizAssignments, db.students, db.quizAttempts, async () => {
      if (!(await db.quizAssignments.get(t.assignmentId)) || !(await db.students.get(t.studentId))) throw new Error("Không còn bài hoặc học sinh");
      await db.quizAttempts.put(withCleanElapsed(t));
    });
  }

  async saveParentContact(c: ParentContactRecord): Promise<ParentContactRecord> {
    const db = this.db;
    return db.transaction("rw", db.students, db.parentContacts, async () => {
      const student = await db.students.get(c.studentId);
      if (!student) throw new Error("Không tìm thấy học sinh");
      const next: ParentContactRecord = { ...c, classId: student.classId, text: c.text.trim() };
      const problem = checkParentContact(next);
      if (problem) throw new Error(problem);
      await db.parentContacts.put(next);
      return next;
    });
  }

  async deleteParentContact(id: string): Promise<ParentContactRecord | undefined> {
    const db = this.db;
    return db.transaction("rw", db.parentContacts, async () => {
      const c = await db.parentContacts.get(id);
      if (c) await db.parentContacts.delete(id);
      return c;
    });
  }

  async saveHomeroomNote(note: HomeroomNoteRecord): Promise<void> {
    await this.db.homeroomNotes.put({ ...note, text: note.text.trim() });
  }

  async deleteHomeroomNote(id: string): Promise<void> {
    await this.db.homeroomNotes.delete(id);
  }

  async patchResult(classId: string, studentId: string, periodId: string, patch: ResultPatch, now: Date, config: AssessmentConfig = ACTIVE_ASSESSMENT_CONFIG): Promise<ResultRecord> {
    const db = this.db;
    return db.transaction("rw", db.students, db.results, db.exemptions, async () => {
      const student = await db.students.get(studentId);
      if (!student || student.classId !== classId) throw new Error("Không tìm thấy học sinh trong lớp này");
      if (student.leftAt) throw new Error("Em đã chuyển đi, không nhập thêm kết quả");
      if (!config.periods.some((p) => p.id === periodId)) throw new Error("Kỳ đánh giá không có trong cấu hình");
      if (patch.type === "subject" && (await db.exemptions.get(exemptionId(studentId, patch.subjectId)))) {
        throw new Error("Em được miễn môn này, không nhập mức hay điểm");
      }
      const base = (await db.results.get(resultId(studentId, periodId))) ?? emptyResult(classId, studentId, periodId, now.toISOString());
      const next = applyResultPatch(config, base, patch, now.toISOString());
      // Bản ghi rỗng hoàn toàn thì xoá, không để rác
      if (!hasAnyContent(next) && next.completionNote === undefined) await db.results.delete(next.id);
      else await db.results.put(next);
      return next;
    });
  }

  async fillEmptyQualities(classId: string, periodId: string, studentIds: string[], cells: { kind: "quality" | "competency"; item: string }[], code: string, now: Date, config: AssessmentConfig = ACTIVE_ASSESSMENT_CONFIG): Promise<number> {
    const db = this.db;
    return db.transaction("rw", db.students, db.results, async () => {
      let changed = 0;
      for (const studentId of studentIds) {
        const student = await db.students.get(studentId);
        if (!student || student.classId !== classId || student.leftAt) continue;
        let rec = (await db.results.get(resultId(studentId, periodId))) ?? emptyResult(classId, studentId, periodId, now.toISOString());
        let touched = false;
        for (const c of cells) {
          const cur = c.kind === "quality" ? rec.qualities[c.item] : rec.competencies[c.item];
          if (cur !== undefined) continue;
          rec = applyResultPatch(config, rec, { type: c.kind, item: c.item, code }, now.toISOString());
          touched = true;
          changed++;
        }
        if (touched) await db.results.put(rec);
      }
      return changed;
    });
  }

  async setExemption(classId: string, studentId: string, subjectId: string, exempt: boolean, now: Date, note?: string): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.students, db.exemptions, async () => {
      const student = await db.students.get(studentId);
      if (!student || student.classId !== classId) throw new Error("Không tìm thấy học sinh trong lớp này");
      const id = exemptionId(studentId, subjectId);
      if (!exempt) {
        await db.exemptions.delete(id);
        return;
      }
      const cleanNote = note?.trim();
      await db.exemptions.put({ id, classId, studentId, subjectId, ...(cleanNote ? { note: cleanNote } : {}), createdAt: now.toISOString() });
    });
  }

  async setCommonExam(subjectId: string, periodId: string, on: boolean): Promise<void> {
    const db = this.db;
    await db.transaction("rw", db.settings, async () => {
      const cur = await db.settings.get("settings");
      if (cur) await db.settings.put({ ...cur, commonExamKeys: toggleCommonExamKeys(cur.commonExamKeys, subjectId, periodId, on) });
    });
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
