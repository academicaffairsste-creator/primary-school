import Dexie, { type EntityTable } from "dexie";
import type {
  AttendanceRecord,
  ClassRecord,
  CommentRecord,
  AssignmentRecord,
  ExemptionRecord,
  HomeroomNoteRecord,
  LessonPlanRecord,
  MetaRecord,
  ParentContactRecord,
  QuizAssignmentRecord,
  QuizAttemptRecord,
  QuizRecord,
  ResourceFileRecord,
  ResourceRecord,
  ResultRecord,
  ScheduleSlot,
  SettingsRecord,
  StudentRecord,
  SubmissionRecord,
  TeacherRecord,
} from "./types";

export const DEFAULT_DB_NAME = "sprout";

/** Danh sách bảng — dùng chung cho sao lưu, khôi phục, xoá. */
export const TABLE_NAMES = ["meta", "teacher", "settings", "classes", "students", "attendance", "schedule", "comments", "lessonPlans", "homeroomNotes", "results", "exemptions", "resources", "assignments", "submissions", "quizzes", "quizAssignments", "quizAttempts", "parentContacts"] as const;

/** Bảng tệp học liệu: KHÔNG nằm trong sao lưu (nặng), nên tách khỏi TABLE_NAMES. */
export const FILE_TABLE = "resourceFiles";

export class SproutDB extends Dexie {
  meta!: EntityTable<MetaRecord, "key">;
  teacher!: EntityTable<TeacherRecord, "id">;
  settings!: EntityTable<SettingsRecord, "key">;
  classes!: EntityTable<ClassRecord, "id">;
  students!: EntityTable<StudentRecord, "id">;
  attendance!: EntityTable<AttendanceRecord, "id">;
  schedule!: EntityTable<ScheduleSlot, "id">;
  comments!: EntityTable<CommentRecord, "id">;
  lessonPlans!: EntityTable<LessonPlanRecord, "id">;
  homeroomNotes!: EntityTable<HomeroomNoteRecord, "id">;
  results!: EntityTable<ResultRecord, "id">;
  exemptions!: EntityTable<ExemptionRecord, "id">;
  resources!: EntityTable<ResourceRecord, "id">;
  assignments!: EntityTable<AssignmentRecord, "id">;
  submissions!: EntityTable<SubmissionRecord, "id">;
  quizzes!: EntityTable<QuizRecord, "id">;
  quizAssignments!: EntityTable<QuizAssignmentRecord, "id">;
  quizAttempts!: EntityTable<QuizAttemptRecord, "id">;
  parentContacts!: EntityTable<ParentContactRecord, "id">;
  resourceFiles!: EntityTable<ResourceFileRecord, "id">;

  constructor(name: string = DEFAULT_DB_NAME) {
    super(name);
    // Phiên bản schema IndexedDB 1. Thêm bảng/chỉ mục → this.version(2).stores({...}).upgrade(...)
    this.version(1).stores({
      meta: "key",
      teacher: "id",
      settings: "key",
      classes: "id, grade",
      students: "id, classId, order",
      attendance: "id, classId, date, [classId+date]",
      schedule: "id, classId, weekday",
      comments: "id, studentId, date",
    });
    // Phiên bản 2 (M3): thêm bảng giáo án. Các bảng cũ giữ nguyên, không cần nâng cấp dữ liệu.
    this.version(2).stores({
      lessonPlans: "id, classId, week, subjectId",
    });
    // Phiên bản 3 (M4): thêm bảng ghi chép công tác chủ nhiệm. Cài đặt thêm trường tuỳ chọn (tên trường) nên không cần nâng cấp dữ liệu.
    this.version(3).stores({
      homeroomNotes: "id, classId, date",
    });
    // Phiên bản 4 (M5): Sổ theo dõi kết quả. Bảng mới, các bảng cũ giữ nguyên.
    this.version(4).stores({
      results: "id, classId, studentId, periodId",
      exemptions: "id, classId, studentId",
    });
    // Phiên bản 5 (M6): lịch dạy theo tuần. Thêm chỉ mục fromWeek; tiết cũ coi như bắt đầu từ tuần 1 (lặp hằng tuần).
    this.version(5)
      .stores({ schedule: "id, classId, weekday, fromWeek" })
      .upgrade((tx) =>
        tx
          .table("schedule")
          .toCollection()
          .modify((s: { fromWeek?: number }) => {
            if (s.fromWeek === undefined) s.fromWeek = 1;
          }),
      );
    // Phiên bản 6 (M7): thư viện học liệu, bài tập, kết quả chấm; tệp học liệu lưu riêng. Bảng mới, bảng cũ giữ nguyên.
    this.version(6).stores({
      resources: "id, subjectId, kind, week",
      assignments: "id, classId, status, dueDate, lessonPlanId, resourceId",
      submissions: "id, assignmentId, studentId, classId",
      resourceFiles: "id",
    });
    // Phiên bản 7 (M8): phiếu bàn giao lên lớp 6. Bảng mới; hạn bàn giao là trường tuỳ chọn của Cài đặt nên không cần nâng cấp dữ liệu.
    this.version(7).stores({
      handovers: "id, classId, studentId, status",
    });
    // Phiên bản 8: bài trắc nghiệm, lần giao (bài trắc nghiệm/đề thi thử) và bài làm đã nộp. Bảng mới, bảng cũ giữ nguyên.
    this.version(8).stores({
      quizzes: "id, subjectId",
      quizAssignments: "id, classId, sourceId",
      quizAttempts: "id, assignmentId, studentId, classId",
    });
    // Phiên bản 9: bỏ phiếu bàn giao lên lớp 6 (GV yêu cầu 2026-12-25: app chỉ dành cho tiểu học). Xoá bảng `handovers`
    // (null = Dexie xoá bảng) và bỏ trường handoverDeadline cũ khỏi Cài đặt. Dữ liệu còn lại giữ nguyên.
    this.version(9)
      .stores({ handovers: null })
      .upgrade((tx) =>
        tx
          .table("settings")
          .toCollection()
          .modify((s: { handoverDeadline?: string }) => {
            delete s.handoverDeadline;
          }),
      );
    // Phiên bản 10: sổ liên lạc phụ huynh (trang Phụ huynh). Chỉ thêm bảng mới, bảng cũ giữ nguyên.
    this.version(10).stores({
      parentContacts: "id, classId, studentId, date",
    });
  }
}
