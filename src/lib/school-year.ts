/**
 * Kiểm tra khi sửa cài đặt năm học (M7): ngày bắt đầu tuần 1 (phải là Thứ Hai), giờ bắt đầu từng tiết, thời lượng tiết,
 * ngưỡng "Cần quan tâm". Hàm thuần: nhận dữ liệu hiện có để báo trước ảnh hưởng (tuần/lịch tính lại), không ghi gì.
 */
import { addMinutesToHm } from "./schedule";
import { hmToMinutes, isRealISODate, parseISODate, schoolWeekNumber } from "./date";
import type { AttendanceRecord, LessonPlanRecord, ScheduleSlot, SettingsRecord } from "./db/types";

export type SchoolYearInput = Pick<SettingsRecord, "week1Start" | "periodTimes" | "periodMinutes" | "concernAbsenceThreshold">;

export const SCHOOL_YEAR_LIMITS = {
  minPeriods: 1,
  maxPeriods: 10,
  periodMinutes: { min: 15, max: 120 },
  threshold: { min: 1, max: 31 },
} as const;

const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_NAMES = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

export interface SchoolYearContext {
  /** "2026-2027" */
  schoolYear: string;
  current: SchoolYearInput;
  schedule: Pick<ScheduleSlot, "period">[];
  lessonPlans: Pick<LessonPlanRecord, "periods">[];
  attendance: Pick<AttendanceRecord, "date">[];
  now: Date;
}

export interface SchoolYearErrors {
  week1Start?: string;
  periodMinutes?: string;
  concernAbsenceThreshold?: string;
  /** Lỗi chung của danh sách tiết (số tiết, tiết bị bỏ đang dùng) */
  periods?: string;
  /** Lỗi theo từng tiết (chỉ số 0 = tiết 1) */
  periodRows: Record<number, string>;
}

export interface SchoolYearCheck {
  errors: SchoolYearErrors;
  ok: boolean;
  /** Cảnh báo không chặn lưu */
  warnings: string[];
  /** Ảnh hưởng của thay đổi (hiện trước khi lưu) */
  impacts: string[];
  changed: boolean;
}

export function isMonday(iso: string): boolean {
  return isRealISODate(iso) && parseISODate(iso).getDay() === 1;
}

/** Năm bắt đầu của năm học "2026-2027" → 2026. */
export function startYearOf(schoolYear: string): number | null {
  const m = /^(\d{4})/.exec(schoolYear);
  return m ? Number(m[1]) : null;
}

const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

export function checkSchoolYear(input: SchoolYearInput, ctx: SchoolYearContext): SchoolYearCheck {
  const errors: SchoolYearErrors = { periodRows: {} };
  const warnings: string[] = [];
  const impacts: string[] = [];

  // --- Ngày bắt đầu tuần 1 ---
  const dateOk = isRealISODate(input.week1Start);
  if (!dateOk) errors.week1Start = "Chọn một ngày hợp lệ.";
  else if (!isMonday(input.week1Start)) {
    errors.week1Start = `Tuần 1 phải bắt đầu vào Thứ Hai. Ngày đã chọn là ${DAY_NAMES[parseISODate(input.week1Start).getDay()]}.`;
  } else {
    const y = startYearOf(ctx.schoolYear);
    const d = parseISODate(input.week1Start);
    if (y !== null && d.getFullYear() !== y) errors.week1Start = `Năm học ${ctx.schoolYear.replace("-", "–")} bắt đầu trong năm ${y}. Ngày đã chọn thuộc năm ${d.getFullYear()}.`;
    else if (y !== null && (d < new Date(y, 7, 1) || d > new Date(y, 9, 15))) warnings.push(`Ngày bắt đầu tuần 1 thường nằm từ đầu tháng 8 đến giữa tháng 10. Cô/thầy kiểm tra lại cho chắc.`);
  }

  // --- Thời lượng tiết, ngưỡng ---
  const { min: mMin, max: mMax } = SCHOOL_YEAR_LIMITS.periodMinutes;
  if (!Number.isInteger(input.periodMinutes) || input.periodMinutes < mMin || input.periodMinutes > mMax) errors.periodMinutes = `Nhập số phút từ ${mMin} đến ${mMax}.`;
  const { min: tMin, max: tMax } = SCHOOL_YEAR_LIMITS.threshold;
  if (!Number.isInteger(input.concernAbsenceThreshold) || input.concernAbsenceThreshold < tMin || input.concernAbsenceThreshold > tMax) {
    errors.concernAbsenceThreshold = `Nhập số buổi từ ${tMin} đến ${tMax}.`;
  }

  // --- Giờ các tiết ---
  const times = input.periodTimes;
  if (times.length < SCHOOL_YEAR_LIMITS.minPeriods || times.length > SCHOOL_YEAR_LIMITS.maxPeriods) {
    errors.periods = `Cần từ ${SCHOOL_YEAR_LIMITS.minPeriods} đến ${SCHOOL_YEAR_LIMITS.maxPeriods} tiết mỗi ngày.`;
  }
  times.forEach((t, i) => {
    if (!HH_MM.test(t)) errors.periodRows[i] = "Nhập giờ dạng 07:30.";
  });
  if (!errors.periodMinutes) {
    for (let i = 1; i < times.length; i++) {
      if (errors.periodRows[i] || errors.periodRows[i - 1] || !HH_MM.test(times[i]) || !HH_MM.test(times[i - 1])) continue;
      const prevEnd = addMinutesToHm(times[i - 1], input.periodMinutes);
      if (hmToMinutes(times[i]) < hmToMinutes(times[i - 1]) + input.periodMinutes) {
        errors.periodRows[i] = `Tiết ${i} kết thúc lúc ${prevEnd}, nên tiết ${i + 1} cần bắt đầu từ ${prevEnd} trở đi.`;
      }
    }
    const last = times[times.length - 1];
    if (last && HH_MM.test(last) && hmToMinutes(last) + input.periodMinutes > 24 * 60 - 1 && !errors.periodRows[times.length - 1]) {
      errors.periodRows[times.length - 1] = "Tiết cuối kết thúc sau nửa đêm.";
    }
  }
  // Bỏ bớt tiết: không cho nếu lịch dạy hoặc giáo án đang dùng tiết bị bỏ (tránh mất tiết âm thầm)
  if (!errors.periods && times.length < ctx.current.periodTimes.length) {
    const slotCount = ctx.schedule.filter((s) => s.period > times.length).length;
    const planCount = ctx.lessonPlans.filter((p) => p.periods.some((per) => (per.slot ? per.slot.period > times.length : false))).length;
    if (slotCount > 0 || planCount > 0) {
      const parts = [slotCount > 0 ? `${slotCount} tiết trong Lịch dạy` : "", planCount > 0 ? `${planCount} giáo án đã gắn tiết` : ""].filter(Boolean).join(" và ");
      errors.periods = `Không bỏ được tiết ${times.length + 1} trở đi vì còn ${parts} ở các tiết này. Cô/thầy chuyển hoặc xoá chúng ở Lịch dạy trước.`;
    }
  }

  const ok = !errors.week1Start && !errors.periodMinutes && !errors.concernAbsenceThreshold && !errors.periods && Object.keys(errors.periodRows).length === 0;

  // --- Ảnh hưởng ---
  const weekChanged = input.week1Start !== ctx.current.week1Start;
  const timesChanged = !same(times, ctx.current.periodTimes) || input.periodMinutes !== ctx.current.periodMinutes;
  const thresholdChanged = input.concernAbsenceThreshold !== ctx.current.concernAbsenceThreshold;
  if (ok && weekChanged) {
    const before = schoolWeekNumber(ctx.now, ctx.current.week1Start);
    const after = schoolWeekNumber(ctx.now, input.week1Start);
    const label = (w: number) => (w === 0 ? "chưa đến tuần 1" : `tuần ${w}`);
    impacts.push(`Hôm nay đang là ${label(before)}; sau khi đổi sẽ là ${label(after)}.`);
    if (ctx.lessonPlans.length > 0 || ctx.schedule.length > 0) {
      impacts.push(
        `Giáo án (${ctx.lessonPlans.length}) và lịch dạy (${ctx.schedule.length} tiết) tính theo số tuần, nên ngày hiển thị của chúng dời theo tuần 1 mới. Nội dung không đổi.`,
      );
    }
    const early = ctx.attendance.filter((a) => a.date < input.week1Start).length;
    impacts.push(`Điểm danh lưu theo ngày nên không đổi${early > 0 ? ` (có ${early} bản điểm danh nằm trước tuần 1 mới, vẫn được giữ)` : ""}.`);
  }
  if (ok && timesChanged) impacts.push("Giờ các tiết ở Lịch dạy và Trang chủ tính lại; tiết “đang diễn ra”, “đã qua” theo giờ mới.");
  if (ok && thresholdChanged) impacts.push(`Danh sách “Cần quan tâm” tính lại theo ngưỡng vắng ≥ ${input.concernAbsenceThreshold} buổi/tháng.`);

  return { errors, ok, warnings, impacts, changed: weekChanged || timesChanged || thresholdChanged };
}

/** Chuẩn hoá trước khi ghi: bỏ khoảng trắng thừa. */
export function normalizeSchoolYear(input: SchoolYearInput): SchoolYearInput {
  return {
    week1Start: input.week1Start.trim(),
    periodTimes: input.periodTimes.map((t) => t.trim()),
    periodMinutes: input.periodMinutes,
    concernAbsenceThreshold: input.concernAbsenceThreshold,
  };
}
