import Dexie, { type EntityTable } from "dexie";
import type {
  AttendanceRecord,
  ClassRecord,
  CommentRecord,
  LessonPlanRecord,
  MetaRecord,
  ScheduleSlot,
  SettingsRecord,
  StudentRecord,
  TeacherRecord,
} from "./types";

export const DEFAULT_DB_NAME = "sprout";

/** Danh sách bảng — dùng chung cho sao lưu, khôi phục, xoá. */
export const TABLE_NAMES = ["meta", "teacher", "settings", "classes", "students", "attendance", "schedule", "comments", "lessonPlans"] as const;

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
  }
}
