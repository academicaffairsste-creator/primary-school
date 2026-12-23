/**
 * Tính số liệu Trang chủ từ dữ liệu trong máy. Hàm thuần (nhận `now`) để test được.
 */
import { effectiveMaxClassSize } from "@/config/school-rules";
import { homeworkSummary, type HomeworkSummary } from "./assignments";
import { activeStudents, studentsOnDate } from "./classroom";
import { daysBetween, hmToMinutes, isoWeekday, isWeekend, schoolWeekNumber, toISODate } from "./date";
import { fullNameOf, type AppData, type ClassRecord, type StudentRecord } from "./db/types";
import { appliesToClass, countByStatus, handoverReminder } from "./handover";
import { needsLessonPlan, OTHER_SUBJECT_NAME, entriesForWeek, planForSlot, slotTitle, addMinutesToHm } from "./schedule";
import { subjectShortName } from "./subjects";

export interface AttendanceSummary {
  taken: boolean;
  total: number;
  present: number;
  excused: number; // P
  unexcused: number; // K
  late: number; // M — đi muộn, đã nằm trong `present`
  savedAt?: string;
}

export interface ConcernItem {
  student: StudentRecord;
  name: string;
  reasons: string[];
}

export type SlotStatus = "past" | "now" | "upcoming";

export interface TodaySlot {
  id: string;
  period: number;
  start: string;
  end: string;
  /** Rỗng với họp, việc khác (không thuộc lớp nào) */
  classId: string;
  className: string;
  room?: string;
  subjectId: string;
  subjectLabel: string;
  note?: string;
  /** Tên giáo án đã gắn vào tiết (lịch dạy thật, không phải gợi ý) */
  lessonLabel?: string;
  /** Tiết dạy một môn của một lớp mà chưa gắn giáo án */
  needsPlan: boolean;
  status: SlotStatus;
}

export interface Reminder {
  id: string;
  text: string;
  action?: { label: string; href: string };
}

export interface ClassSizeIssue {
  classId: string;
  className: string;
  count: number;
  max: number;
}

export interface DashboardModel {
  teacherName: string;
  honorific: string;
  homeroom: ClassRecord | null;
  classCount: number;
  totalStudents: number;
  homeroomStudents: number;
  attendance: AttendanceSummary | null;
  presentRate: number | null;
  concerns: ConcernItem[];
  todaySlots: TodaySlot[];
  homeroomPeriodsToday: number;
  isWeekend: boolean;
  week: number;
  reminders: Reminder[];
  daysSinceBackup: number | null;
  /** Sĩ số tối đa đang áp dụng */
  maxClassSize: number;
  /** Lớp vượt sĩ số tối đa (cảnh báo nhẹ) */
  oversizedClasses: ClassSizeIssue[];
  /** Bài tập: số bài theo tab và các bài đang cần chấm */
  homework: HomeworkSummary;
}

/** Số buổi vắng của từng em trong tháng (YYYY-MM) của `now`. */
export function monthlyAbsences(data: AppData, classId: string, now: Date): Map<string, { total: number; P: number; K: number }> {
  const month = toISODate(now).slice(0, 7);
  const map = new Map<string, { total: number; P: number; K: number }>();
  for (const a of data.attendance) {
    if (a.classId !== classId || !a.date.startsWith(month)) continue;
    for (const [sid, mark] of Object.entries(a.records)) {
      if (mark === "M") continue; // đi muộn vẫn tính có mặt, không phải buổi vắng
      const cur = map.get(sid) ?? { total: 0, P: 0, K: 0 };
      cur.total++;
      cur[mark]++;
      map.set(sid, cur);
    }
  }
  return map;
}

/** "Cần quan tâm": GV gắn cờ, hoặc vắng ≥ ngưỡng trong tháng. (Mức "Chưa hoàn thành" thêm ở M3.) */
export function concernStudents(data: AppData, classId: string, now: Date): ConcernItem[] {
  const threshold = data.settings?.concernAbsenceThreshold ?? 3;
  const absences = monthlyAbsences(data, classId, now);
  const result: ConcernItem[] = [];
  for (const s of activeStudents(data, classId)) {
    const reasons: string[] = [];
    const a = absences.get(s.id);
    if (a && a.total >= threshold) reasons.push(`Vắng ${a.total} buổi trong tháng`);
    if (s.flagged) reasons.push("GV gắn cờ");
    if (reasons.length) result.push({ student: s, name: fullNameOf(s), reasons });
  }
  return result;
}

export function attendanceFor(data: AppData, classId: string, dateISO: string): AttendanceSummary {
  const roster = studentsOnDate(data, classId, dateISO);
  const total = roster.length;
  const rec = data.attendance.find((a) => a.classId === classId && a.date === dateISO);
  if (!rec) return { taken: false, total, present: total, excused: 0, unexcused: 0, late: 0 };
  const marks = roster.map((s) => rec.records[s.id]).filter(Boolean);
  const late = marks.filter((m) => m === "M").length;
  const excused = marks.filter((m) => m === "P").length;
  const unexcused = marks.filter((m) => m === "K").length;
  return { taken: true, total, present: total - excused - unexcused, excused, unexcused, late, savedAt: rec.savedAt };
}

/** Lớp có số học sinh vượt sĩ số tối đa (khoản 3 Điều 16 Điều lệ trường, mặc định 35). */
export function oversizedClasses(data: AppData): ClassSizeIssue[] {
  const max = effectiveMaxClassSize(data.settings?.maxClassSize);
  return data.classes
    .map((c) => ({ classId: c.id, className: c.name, count: activeStudents(data, c.id).length, max }))
    .filter((x) => x.count > max);
}

/**
 * Lịch hôm nay lấy từ Lịch dạy thật: các tiết có hiệu lực ở tuần hiện tại (kể cả tiết lặp hằng tuần), kèm giáo án đã gắn.
 * Trước tuần 1 (chưa vào năm học) hoặc cuối tuần: không có tiết.
 */
export function todaySchedule(data: AppData, now: Date): TodaySlot[] {
  const settings = data.settings;
  if (!settings) return [];
  const weekday = isoWeekday(now);
  if (weekday > 5) return [];
  const week = schoolWeekNumber(now, settings.week1Start);
  if (week < 1) return [];
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const classes = new Map(data.classes.map((c) => [c.id, c]));
  const slots = entriesForWeek(data.schedule, week).filter((s) => s.weekday === weekday && (!s.classId || classes.has(s.classId)));

  return slots.map((slot) => {
    const start = settings.periodTimes[slot.period - 1] ?? "00:00";
    const end = addMinutesToHm(start, settings.periodMinutes);
    const startMin = hmToMinutes(start);
    const endMin = startMin + settings.periodMinutes;
    const status: SlotStatus = nowMin >= endMin ? "past" : nowMin >= startMin ? "now" : "upcoming";
    const cls = slot.classId ? classes.get(slot.classId) : undefined;
    const attached = planForSlot(data.lessonPlans, slot, week);
    return {
      id: slot.id,
      period: slot.period,
      start,
      end,
      classId: slot.classId ?? "",
      className: cls?.name ?? "",
      room: slot.room ?? cls?.room,
      subjectId: slot.subjectId,
      subjectLabel: slotTitle(slot, slot.subjectId === "viec-khac" ? OTHER_SUBJECT_NAME : subjectShortName(slot.subjectId)),
      // Với HĐTN/việc khác, tên chính đã là ghi chú → không lặp lại
      note: slot.subjectId === "viec-khac" || (slot.subjectId === "hdtn" && slot.note) ? undefined : slot.note,
      lessonLabel: attached?.plan.title,
      needsPlan: needsLessonPlan(slot) && !attached,
      status,
    };
  });
}

export function buildDashboard(data: AppData, now: Date): DashboardModel {
  const teacher = data.teacher;
  const homeroom =
    data.classes.find((c) => c.id === teacher?.homeroomClassId) ?? data.classes.find((c) => c.role === "homeroom") ?? null;
  const today = toISODate(now);
  const weekend = isWeekend(now);
  const attendance = homeroom ? attendanceFor(data, homeroom.id, today) : null;
  const slots = todaySchedule(data, now);
  const lastBackup = data.meta?.lastBackupAt ? new Date(data.meta.lastBackupAt) : null;
  const daysSinceBackup = lastBackup ? daysBetween(lastBackup, now) : null;

  const reminders: Reminder[] = [];
  if (homeroom && attendance && !attendance.taken && !weekend && attendance.total > 0) {
    reminders.push({
      id: "attendance",
      text: `Lớp ${homeroom.name} chưa điểm danh hôm nay`,
      action: { label: "Điểm danh", href: `/lop/${homeroom.id}/diem-danh` },
    });
  }
  // Nhắc bàn giao lên lớp 6: CHỈ khi giáo viên đã nhập hạn trong Cài đặt (mặc định để trống = không nhắc)
  if (homeroom && appliesToClass(homeroom)) {
    const h = handoverReminder(data.settings?.handoverDeadline, today, countByStatus(activeStudents(data, homeroom.id), data.handovers), homeroom.id);
    if (h) reminders.push(h);
  }
  if (daysSinceBackup === null) {
    reminders.push({ id: "backup", text: "Chưa sao lưu dữ liệu lần nào", action: { label: "Sao lưu ngay", href: "/cai-dat#du-lieu" } });
  } else if (daysSinceBackup > 7) {
    reminders.push({ id: "backup", text: `Đã ${daysSinceBackup} ngày chưa sao lưu`, action: { label: "Sao lưu ngay", href: "/cai-dat#du-lieu" } });
  }

  return {
    teacherName: teacher?.displayName ?? "",
    honorific: teacher?.honorific ?? "Cô",
    homeroom,
    classCount: data.classes.length,
    totalStudents: data.classes.reduce((n, c) => n + activeStudents(data, c.id).length, 0),
    homeroomStudents: homeroom ? activeStudents(data, homeroom.id).length : 0,
    attendance,
    presentRate: attendance?.taken && attendance.total > 0 ? Math.round((attendance.present / attendance.total) * 100) : null,
    concerns: homeroom ? concernStudents(data, homeroom.id, now) : [],
    todaySlots: slots,
    homeroomPeriodsToday: homeroom ? slots.filter((s) => s.classId === homeroom.id).length : 0,
    isWeekend: weekend,
    week: data.settings ? schoolWeekNumber(now, data.settings.week1Start) : 0,
    reminders,
    daysSinceBackup,
    maxClassSize: effectiveMaxClassSize(data.settings?.maxClassSize),
    oversizedClasses: oversizedClasses(data),
    homework: homeworkSummary(data, today),
  };
}
