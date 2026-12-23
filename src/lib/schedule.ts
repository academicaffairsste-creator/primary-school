/**
 * Logic thuần của Lịch dạy (M6): tuần ↔ ngày, tiết hiệu lực theo tuần (lặp hằng tuần), xung đột,
 * trạng thái đã qua / đang diễn ra, sửa / xoá một tiết (chỉ tuần này hoặc từ tuần này), chép tuần,
 * gắn giáo án vào tiết, việc cần làm trong tuần. Không đụng IndexedDB hay giao diện → test được độc lập.
 */
import { addDays, hmToMinutes, parseISODate, toISODate } from "./date";
import type { LessonPlanRecord, ScheduleSlot } from "./db/types";

export const MAX_SCHEDULE_WEEK = 35;
export const SCHEDULE_WEEKDAYS = [1, 2, 3, 4, 5] as const;
/** "Họp, việc khác": tiết không phải giờ dạy một môn của một lớp. */
export const OTHER_SUBJECT_ID = "viec-khac";
export const OTHER_SUBJECT_NAME = "Họp, việc khác";
/** Môn không soạn giáo án theo bài (chào cờ, sinh hoạt, họp…): không nhắc "Chưa gắn giáo án". */
const NO_PLAN_SUBJECTS: readonly string[] = [OTHER_SUBJECT_ID, "hdtn"];

export const WEEKDAY_NAMES = ["", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"];

export const cellKey = (weekday: number, period: number) => `${weekday}-${period}`;

// ---------------------------------------------------------------------------
// Tuần và ngày
// ---------------------------------------------------------------------------

export function clampScheduleWeek(week: number): number {
  return Math.min(MAX_SCHEDULE_WEEK, Math.max(1, Math.round(week) || 1));
}

/** Ngày (Date, giờ địa phương) của thứ `weekday` (1 = Hai) trong tuần học `week`. */
export function dateOfSlot(week1Start: string, week: number, weekday: number): Date {
  return addDays(parseISODate(week1Start), (week - 1) * 7 + (weekday - 1));
}

export interface WeekDay {
  weekday: number;
  date: Date;
  iso: string;
}

export function weekDays(week1Start: string, week: number): WeekDay[] {
  return SCHEDULE_WEEKDAYS.map((weekday) => {
    const date = dateOfSlot(week1Start, week, weekday);
    return { weekday, date, iso: toISODate(date) };
  });
}

/** Tuần mặc định khi mở trang: tuần của `now`, kẹp trong 1..35 (trước tuần 1 → 1, sau tuần 35 → 35). */
export function currentScheduleWeek(now: Date, week1Start: string): number {
  const start = parseISODate(week1Start);
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.round((day.getTime() - start.getTime()) / 86_400_000);
  return clampScheduleWeek(diff < 0 ? 1 : Math.floor(diff / 7) + 1);
}

// ---------------------------------------------------------------------------
// Tiết hiệu lực theo tuần
// ---------------------------------------------------------------------------

export const fromWeekOf = (s: Pick<ScheduleSlot, "fromWeek">): number => s.fromWeek ?? 1;

export function isActiveInWeek(s: Pick<ScheduleSlot, "fromWeek" | "toWeek">, week: number): boolean {
  return week >= fromWeekOf(s) && (s.toWeek === undefined || week <= s.toWeek);
}

/** Lặp qua nhiều tuần (kể cả "đến hết năm"), khác tiết chỉ một tuần. */
export function isRecurring(s: Pick<ScheduleSlot, "fromWeek" | "toWeek">): boolean {
  return s.toWeek === undefined || s.toWeek > fromWeekOf(s);
}

function rangesOverlap(a: Pick<ScheduleSlot, "fromWeek" | "toWeek">, b: Pick<ScheduleSlot, "fromWeek" | "toWeek">): boolean {
  const aEnd = a.toWeek ?? Infinity;
  const bEnd = b.toWeek ?? Infinity;
  return fromWeekOf(a) <= bEnd && fromWeekOf(b) <= aEnd;
}

/**
 * Các tiết có hiệu lực trong `week`, sắp theo thứ rồi tiết. Hai tiết cùng ô (không nên xảy ra vì có kiểm tra xung đột,
 * nhưng file sao lưu cũ có thể): tiết bắt đầu muộn hơn (cụ thể hơn) thắng, rồi tiết ngắn hơn, rồi theo mã.
 */
export function entriesForWeek(schedule: ScheduleSlot[], week: number): ScheduleSlot[] {
  const best = new Map<string, ScheduleSlot>();
  for (const s of schedule) {
    if (!isActiveInWeek(s, week)) continue;
    const key = cellKey(s.weekday, s.period);
    const cur = best.get(key);
    if (!cur || beats(s, cur)) best.set(key, s);
  }
  return [...best.values()].sort((a, b) => a.weekday - b.weekday || a.period - b.period);
}

function beats(a: ScheduleSlot, b: ScheduleSlot): boolean {
  if (fromWeekOf(a) !== fromWeekOf(b)) return fromWeekOf(a) > fromWeekOf(b);
  const spanA = (a.toWeek ?? Infinity) - fromWeekOf(a);
  const spanB = (b.toWeek ?? Infinity) - fromWeekOf(b);
  if (spanA !== spanB) return spanA < spanB;
  return a.id < b.id;
}

export function entryAt(schedule: ScheduleSlot[], week: number, weekday: number, period: number): ScheduleSlot | undefined {
  return entriesForWeek(schedule, week).find((s) => s.weekday === weekday && s.period === period);
}

/** Số tiết giờ học nhiều nhất cần vẽ: theo cấu hình giờ tiết, nhưng không cắt tiết đã có ở hàng lớn hơn. */
export function periodRowCount(periodTimes: string[], entries: ScheduleSlot[]): number {
  return Math.max(periodTimes.length, ...entries.map((s) => s.period), 1);
}

/** Vị trí tiết đầu tiên của buổi chiều (giờ bắt đầu từ 12:00); null nếu không có buổi chiều. */
export function afternoonStart(periodTimes: string[]): number | null {
  const i = periodTimes.findIndex((t) => hmToMinutes(t) >= 12 * 60);
  return i < 0 ? null : i + 1;
}

// ---------------------------------------------------------------------------
// Tên hiển thị
// ---------------------------------------------------------------------------

/**
 * Tên chính của tiết: "Chào cờ", "Sinh hoạt lớp" (HĐTN có ghi chú), tên việc (họp, việc khác), còn lại là tên môn.
 * `subjectLabel` do giao diện truyền vào (tên môn trong cấu hình) để file này không phụ thuộc cấu hình.
 */
export function slotTitle(s: Pick<ScheduleSlot, "subjectId" | "note">, subjectLabel: string): string {
  const note = s.note?.trim();
  if (s.subjectId === OTHER_SUBJECT_ID) return note || OTHER_SUBJECT_NAME;
  if (s.subjectId === "hdtn" && note) return note;
  return subjectLabel;
}

export function needsLessonPlan(s: Pick<ScheduleSlot, "subjectId" | "classId">): boolean {
  return !!s.classId && !NO_PLAN_SUBJECTS.includes(s.subjectId);
}

// ---------------------------------------------------------------------------
// Giờ tiết và trạng thái
// ---------------------------------------------------------------------------

export interface SlotTiming {
  date: Date;
  start: string;
  end: string;
  startAt: number;
  endAt: number;
}

export function addMinutesToHm(hm: string, minutes: number): string {
  const t = hmToMinutes(hm) + minutes;
  return `${String(Math.floor(t / 60) % 24).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

/** Giờ bắt đầu, kết thúc của một tiết; tiết không có trong cấu hình giờ → bắt đầu 00:00 (coi như cả ngày). */
export function slotTiming(week1Start: string, week: number, weekday: number, period: number, periodTimes: string[], periodMinutes: number): SlotTiming {
  const date = dateOfSlot(week1Start, week, weekday);
  const start = periodTimes[period - 1] ?? "00:00";
  const base = date.getTime();
  const startAt = base + hmToMinutes(start) * 60_000;
  return { date, start, end: addMinutesToHm(start, periodMinutes), startAt, endAt: startAt + periodMinutes * 60_000 };
}

export type SlotStatus = "past" | "now" | "upcoming";

/** Đã qua (đã hết giờ tiết), đang diễn ra, hoặc sắp tới. */
export function slotStatus(week1Start: string, week: number, weekday: number, period: number, periodTimes: string[], periodMinutes: number, now: Date): SlotStatus {
  const date = dateOfSlot(week1Start, week, weekday);
  // Dựng giờ theo giờ địa phương của ngày đó (không cộng mili-giây) để không lệch khi đổi giờ mùa hè.
  const startAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, hmToMinutes(periodTimes[period - 1] ?? "00:00")).getTime();
  const endAt = startAt + periodMinutes * 60_000;
  const ms = now.getTime();
  return ms >= endAt ? "past" : ms >= startAt ? "now" : "upcoming";
}

// ---------------------------------------------------------------------------
// Thêm, sửa, xoá, kiểm tra xung đột
// ---------------------------------------------------------------------------

/** Giá trị người dùng nhập cho một tiết. */
export interface SlotValues {
  classId?: string;
  subjectId: string;
  room?: string;
  note?: string;
}

/** Tập thay đổi lịch (áp dụng nguyên khối). */
export interface ScheduleChange {
  put: ScheduleSlot[];
  remove: string[];
}

export type EditScope = "week" | "from";

function clean(v: SlotValues): SlotValues {
  const out: SlotValues = { subjectId: v.subjectId };
  if (v.classId) out.classId = v.classId;
  const room = v.room?.trim();
  if (room) out.room = room;
  const note = v.note?.trim();
  if (note) out.note = note;
  return out;
}

function make(base: Pick<ScheduleSlot, "weekday" | "period">, v: SlotValues, id: string, fromWeek: number, toWeek: number | undefined): ScheduleSlot {
  return { id, weekday: base.weekday, period: base.period, ...clean(v), fromWeek, ...(toWeek !== undefined ? { toWeek } : {}) };
}

/** Giá trị người dùng nhập có giống hệt tiết đang có không (để chỉ đổi giáo án gắn thì không tách tiết lặp). */
export function sameValues(entry: ScheduleSlot, v: SlotValues): boolean {
  const c = clean(v);
  return entry.subjectId === c.subjectId && (entry.classId ?? "") === (c.classId ?? "") && (entry.room?.trim() ?? "") === (c.room ?? "") && (entry.note?.trim() ?? "") === (c.note ?? "");
}

/** Tiết mới ở ô (weekday, period) từ tuần `week`; `repeat` = lặp hằng tuần, không = chỉ tuần này. */
export function newSlot(id: string, week: number, weekday: number, period: number, values: SlotValues, repeat: boolean): ScheduleSlot {
  return make({ weekday, period }, values, id, week, repeat ? undefined : week);
}

/**
 * Sửa (`values`) hoặc xoá (`values = null`) tiết `entry` tại tuần `week`.
 * - Tiết chỉ một tuần: sửa tại chỗ (`repeat` bật → thành lặp hằng tuần từ tuần này) hoặc xoá hẳn.
 * - Tiết lặp, phạm vi "from": cắt tiết cũ đến hết tuần trước, tiết mới (nếu sửa) từ tuần này trở đi.
 * - Tiết lặp, phạm vi "week": tách thành đoạn trước (giữ nguyên), tiết riêng tuần này (nếu sửa), đoạn sau (giữ nguyên).
 */
export function changeOccurrence(entry: ScheduleSlot, week: number, scope: EditScope, values: SlotValues | null, nextId: () => string, repeat = false): ScheduleChange {
  const f = fromWeekOf(entry);
  const t = entry.toWeek;
  if (!isRecurring(entry)) {
    if (!values) return { put: [], remove: [entry.id] };
    return { put: [make(entry, values, entry.id, f, repeat ? undefined : t)], remove: [] };
  }
  if (scope === "from") {
    if (f >= week) {
      if (!values) return { put: [], remove: [entry.id] };
      return { put: [make(entry, values, entry.id, f, t)], remove: [] };
    }
    const put: ScheduleSlot[] = [{ ...entry, toWeek: week - 1 }];
    if (values) put.push(make(entry, values, nextId(), week, t));
    return { put, remove: [] };
  }
  const hasBefore = f < week;
  const hasAfter = t === undefined || week < t;
  const put: ScheduleSlot[] = [];
  const remove: string[] = [];
  if (hasBefore) put.push({ ...entry, toWeek: week - 1 });
  if (hasAfter) put.push({ ...entry, id: hasBefore ? nextId() : entry.id, fromWeek: week + 1, toWeek: t });
  if (!hasBefore && !hasAfter) remove.push(entry.id);
  if (values) put.push(make(entry, values, nextId(), week, week));
  return { put, remove };
}

/** Tiết khác (không nằm trong thay đổi) trùng ô và có tuần giao với tiết `candidate`. */
export function findConflict(schedule: ScheduleSlot[], candidate: ScheduleSlot, ignoreIds: ReadonlySet<string> = new Set()): ScheduleSlot | null {
  return (
    schedule.find((s) => s.id !== candidate.id && !ignoreIds.has(s.id) && s.weekday === candidate.weekday && s.period === candidate.period && rangesOverlap(s, candidate)) ?? null
  );
}

/** Kiểm tra cả thay đổi: trả về tiết xung đột đầu tiên (trong lịch cũ, chưa bị xoá/ghi đè), hoặc null. */
export function findChangeConflict(schedule: ScheduleSlot[], change: ScheduleChange): ScheduleSlot | null {
  const touched = new Set([...change.remove, ...change.put.map((p) => p.id)]);
  for (const p of change.put) {
    const c = findConflict(schedule, p, touched);
    if (c) return c;
  }
  return null;
}

/** Áp thay đổi lên danh sách (dùng để xem trước và để test). */
export function applyChange(schedule: ScheduleSlot[], change: ScheduleChange): ScheduleSlot[] {
  const put = new Map(change.put.map((p) => [p.id, p]));
  const removed = new Set(change.remove);
  const kept = schedule.filter((s) => !removed.has(s.id) && !put.has(s.id));
  return [...kept, ...change.put];
}

/** Ảnh chụp các bản ghi sắp bị đổi, để hoàn tác: ghi lại bản cũ, xoá bản mới sinh ra. */
export function inverseChange(schedule: ScheduleSlot[], change: ScheduleChange): ScheduleChange {
  const byId = new Map(schedule.map((s) => [s.id, s]));
  const restore = [...change.remove, ...change.put.map((p) => p.id)].map((id) => byId.get(id)).filter((s): s is ScheduleSlot => !!s);
  const created = change.put.filter((p) => !byId.has(p.id)).map((p) => p.id);
  return { put: restore, remove: created };
}

// ---------------------------------------------------------------------------
// Chép lịch tuần sang tuần khác
// ---------------------------------------------------------------------------

export interface CopyResult {
  add: ScheduleSlot[];
  /** Số tiết đã có sẵn ở tuần đích (nên không chép) */
  skipped: number;
}

/**
 * Chép các tiết của tuần `from` sang tuần `to` dưới dạng tiết chỉ một tuần.
 * Tiết đang lặp đã tự có ở `to` nên không chép lại; ô ở `to` đã có tiết khác thì giữ nguyên tiết đó (tính vào `skipped`).
 */
export function copyWeek(schedule: ScheduleSlot[], from: number, to: number, nextId: () => string): CopyResult {
  const target = new Map(entriesForWeek(schedule, to).map((s) => [cellKey(s.weekday, s.period), s]));
  const add: ScheduleSlot[] = [];
  let skipped = 0;
  for (const s of entriesForWeek(schedule, from)) {
    const there = target.get(cellKey(s.weekday, s.period));
    if (there) {
      skipped++;
      continue;
    }
    add.push({ ...s, id: nextId(), fromWeek: to, toWeek: to });
  }
  return { add, skipped };
}

// ---------------------------------------------------------------------------
// Gắn giáo án vào tiết
// ---------------------------------------------------------------------------

export interface PlanAtSlot {
  plan: LessonPlanRecord;
  periodIndex: number;
}

const planCovers = (p: LessonPlanRecord, slot: Pick<ScheduleSlot, "classId" | "subjectId">, week: number) => !!slot.classId && p.classId === slot.classId && p.week === week && p.subjectId === slot.subjectId;

/** Giáo án (và tiết của bài) đang gắn vào tiết `slot` ở tuần `week`. */
export function planForSlot(plans: LessonPlanRecord[], slot: Pick<ScheduleSlot, "classId" | "subjectId" | "weekday" | "period">, week: number): PlanAtSlot | undefined {
  for (const plan of plans) {
    if (!planCovers(plan, slot, week)) continue;
    const periodIndex = plan.periods.findIndex((per) => per.slot && per.slot.weekday === slot.weekday && per.slot.period === slot.period);
    if (periodIndex >= 0) return { plan, periodIndex };
  }
  return undefined;
}

export interface PlanChoice {
  planId: string;
  periodIndex: number;
  /** Đang gắn vào chính tiết này */
  current: boolean;
}

/** Các tiết của bài có thể gắn vào tiết `slot`: cùng lớp, môn, tuần, chưa gắn vào tiết khác (hoặc đang gắn đúng tiết này). */
export function planChoices(plans: LessonPlanRecord[], slot: Pick<ScheduleSlot, "classId" | "subjectId" | "weekday" | "period">, week: number): (PlanChoice & { plan: LessonPlanRecord })[] {
  const out: (PlanChoice & { plan: LessonPlanRecord })[] = [];
  for (const plan of plans) {
    if (!planCovers(plan, slot, week)) continue;
    plan.periods.forEach((per, periodIndex) => {
      const here = !!per.slot && per.slot.weekday === slot.weekday && per.slot.period === slot.period;
      if (!per.slot || here) out.push({ plan, planId: plan.id, periodIndex, current: here });
    });
  }
  return out.sort((a, b) => a.plan.title.localeCompare(b.plan.title, "vi") || a.periodIndex - b.periodIndex);
}

/** Bản ghi giáo án đã sửa khi gắn tiết (hoặc bỏ gắn khi `target = null`) vào tiết `slot` ở tuần `week`. Chỉ trả về giáo án có thay đổi. */
export function attachPlan(
  plans: LessonPlanRecord[],
  slot: Pick<ScheduleSlot, "classId" | "subjectId" | "weekday" | "period">,
  week: number,
  target: { planId: string; periodIndex: number } | null,
  now: Date,
): LessonPlanRecord[] {
  const changed = new Map<string, LessonPlanRecord>();
  const setSlot = (plan: LessonPlanRecord, index: number, value: { weekday: number; period: number } | undefined) => {
    const cur = changed.get(plan.id) ?? plan;
    changed.set(plan.id, { ...cur, updatedAt: now.toISOString(), periods: cur.periods.map((p, i) => (i === index ? { ...p, slot: value } : p)) });
  };
  const here = planForSlot(plans, slot, week);
  if (here && !(target && here.plan.id === target.planId && here.periodIndex === target.periodIndex)) setSlot(here.plan, here.periodIndex, undefined);
  if (target) {
    const plan = plans.find((p) => p.id === target.planId);
    if (!plan || !planCovers(plan, slot, week) || !plan.periods[target.periodIndex]) throw new Error("Giáo án không cùng lớp, môn, tuần với tiết này");
    // Nếu tiết của bài đang gắn vào ô khác thì được chuyển sang ô này
    setSlot(plan, target.periodIndex, { weekday: slot.weekday, period: slot.period });
  }
  return [...changed.values()];
}

/**
 * Bỏ gắn giáo án ở ô (class, weekday, period) trong các tuần [weekFrom, weekTo] — dùng khi tiết bị xoá hoặc đổi lớp/môn
 * để không còn tham chiếu mồ côi. Chỉ trả về giáo án có thay đổi.
 */
export function detachPlansFromCell(
  plans: LessonPlanRecord[],
  cell: Pick<ScheduleSlot, "classId" | "weekday" | "period">,
  weekFrom: number,
  weekTo: number,
  now: Date,
): LessonPlanRecord[] {
  if (!cell.classId) return [];
  const out: LessonPlanRecord[] = [];
  for (const plan of plans) {
    if (plan.classId !== cell.classId || plan.week < weekFrom || plan.week > weekTo) continue;
    if (!plan.periods.some((p) => p.slot && p.slot.weekday === cell.weekday && p.slot.period === cell.period)) continue;
    out.push({
      ...plan,
      updatedAt: now.toISOString(),
      periods: plan.periods.map((p) => (p.slot && p.slot.weekday === cell.weekday && p.slot.period === cell.period ? { ...p, slot: undefined } : p)),
    });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Việc cần làm trong tuần
// ---------------------------------------------------------------------------

export interface WeekTodoRow {
  subjectId: string;
  classIds: string[];
  attached: number;
  total: number;
}

/** Với mỗi môn có tiết dạy trong tuần: số tiết đã gắn giáo án / tổng. `missing` = tiết chưa gắn. */
export function weekPlanSummary(schedule: ScheduleSlot[], plans: LessonPlanRecord[], week: number): { rows: WeekTodoRow[]; missing: number } {
  const map = new Map<string, WeekTodoRow>();
  let missing = 0;
  for (const s of entriesForWeek(schedule, week)) {
    if (!needsLessonPlan(s)) continue;
    const row = map.get(s.subjectId) ?? { subjectId: s.subjectId, classIds: [], attached: 0, total: 0 };
    row.total++;
    if (planForSlot(plans, s, week)) row.attached++;
    else {
      missing++;
      if (s.classId && !row.classIds.includes(s.classId)) row.classIds.push(s.classId);
    }
    map.set(s.subjectId, row);
  }
  return { rows: [...map.values()].sort((a, b) => a.subjectId.localeCompare(b.subjectId)), missing };
}

/** Mã tiết mới: `sl-<thời điểm base36>-<số thứ tự>`. */
export function makeSlotId(now: Date, seq = 0): string {
  return `sl-${now.getTime().toString(36)}-${seq}`;
}

/** Bộ sinh mã tăng dần cho một lần thao tác (nhiều tiết cùng lúc không trùng). */
export function slotIdGenerator(now: Date): () => string {
  let n = 0;
  return () => makeSlotId(now, n++);
}
