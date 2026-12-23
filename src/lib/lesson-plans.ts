/**
 * Logic thuần của giáo án (M3): tổng thời gian, gắn bài–tuần–tiết, trạng thái nháp/đã dạy, lọc theo tuần, tiến độ.
 * Không đụng IndexedDB hay giao diện → test được độc lập.
 */
import { CURRICULUM_SUBJECTS, countLessons, getLesson, lessonPlanTitle, lessonsForWeek, lessonsOfSubject, type CurriculumLesson } from "./curriculum";
import { addDays, parseISODate, toISODate } from "./date";
import type { LessonActivity, LessonPeriodPlan, LessonPlanRecord, LessonPlanStatus, PlanSlotRef, ScheduleSlot } from "./db/types";
import { MAX_SCHEDULE_WEEK, entriesForWeek } from "./schedule";

export const MAX_WEEK = MAX_SCHEDULE_WEEK;
export const MAX_PERIODS_PER_LESSON = 10;

// ---------------------------------------------------------------------------
// Thời gian của hoạt động
// ---------------------------------------------------------------------------

/** Khung 4 hoạt động gợi ý (tỉ lệ 4 : 13 : 13 : 5 trên 35 phút theo mockup). Tên hoạt động, không có nội dung dạy học. */
export const ACTIVITY_SKELETON: { name: string; weight: number }[] = [
  { name: "Khởi động", weight: 4 },
  { name: "Khám phá", weight: 13 },
  { name: "Luyện tập", weight: 13 },
  { name: "Vận dụng", weight: 5 },
];

/** Chia `total` phút theo tỉ lệ `weights`, kết quả là số nguyên và cộng lại đúng bằng `total` (phần dư chia cho phần lẻ lớn nhất). */
export function splitMinutes(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (weights.length === 0) return [];
  if (sum <= 0 || total <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (w / sum) * total);
  const base = raw.map(Math.floor);
  let left = total - base.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    base[i] += 1;
    left -= 1;
  }
  return base;
}

export function totalMinutes(activities: Pick<LessonActivity, "minutes">[]): number {
  return activities.reduce((n, a) => n + (Number.isFinite(a.minutes) ? Math.max(0, a.minutes) : 0), 0);
}

export type TimeBudgetState = "ok" | "over" | "under";
export interface TimeBudget {
  total: number;
  limit: number;
  /** total − limit (dương = vượt) */
  diff: number;
  state: TimeBudgetState;
  /** 0–100 cho thanh tiến độ (cắt ở 100) */
  percent: number;
}

/** So tổng phút các hoạt động với độ dài một tiết (Cài đặt). Vượt chỉ là cảnh báo, không chặn lưu. */
export function timeBudget(activities: Pick<LessonActivity, "minutes">[], limit: number): TimeBudget {
  const total = totalMinutes(activities);
  const diff = total - limit;
  return {
    total,
    limit,
    diff,
    state: diff > 0 ? "over" : diff < 0 ? "under" : "ok",
    percent: limit > 0 ? Math.min(100, Math.round((total / limit) * 100)) : 0,
  };
}

export function newActivity(id: string, name = "", minutes = 0, description = ""): LessonActivity {
  return { id, name, minutes, description };
}

/** Mã hoạt động trong một tiết: a1, a2… không trùng với mã đang có. */
export function nextActivityId(activities: Pick<LessonActivity, "id">[]): string {
  const used = new Set(activities.map((a) => a.id));
  for (let n = activities.length + 1; ; n++) if (!used.has(`a${n}`)) return `a${n}`;
}

export function skeletonActivities(periodMinutes: number): LessonActivity[] {
  const mins = splitMinutes(periodMinutes, ACTIVITY_SKELETON.map((a) => a.weight));
  return ACTIVITY_SKELETON.map((a, i) => newActivity(`a${i + 1}`, a.name, mins[i]));
}

export function newPeriod(periodMinutes: number, objectives = ""): LessonPeriodPlan {
  return { objectives, materialsTeacher: "", materialsStudent: "", activities: skeletonActivities(periodMinutes), reflection: "" };
}

/** "mỗi dòng một ý" → mảng ý, bỏ dòng trống và gạch đầu dòng thừa */
export function objectiveLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*[-•*]\s*/, "").trim())
    .filter(Boolean);
}

/** Thêm các ý gợi ý từ SGK còn thiếu vào cuối nội dung giáo viên đã viết; không ghi đè, không trùng. */
export function mergeObjectives(current: string, suggested: string[]): string {
  const have = new Set(objectiveLines(current));
  const add = suggested.filter((s) => !have.has(s.trim()));
  if (add.length === 0) return current;
  const head = current.trimEnd();
  return (head ? `${head}\n` : "") + add.join("\n");
}

// ---------------------------------------------------------------------------
// Tạo / sửa giáo án
// ---------------------------------------------------------------------------

export interface NewPlanInput {
  classId: string;
  subjectId: string;
  week: number;
  /** Có = bài trong dữ liệu SGK; thiếu = bài tự nhập (dùng `title`) */
  lessonId?: string;
  title?: string;
  periodMinutes: number;
  /** Số tiết của bài; mặc định 1 (hoặc số tiết ước lượng của SGK nếu có) */
  periodCount?: number;
}

export function makePlanId(now: Date, seq = 0): string {
  return `lp-${now.getTime().toString(36)}${seq ? `-${seq}` : ""}`;
}

/** Tạo giáo án mới. Yêu cầu cần đạt chỉ điền sẵn khi dữ liệu SGK CÓ (Mĩ thuật); Toán/Tiếng Việt để trống. */
export function createLessonPlan(input: NewPlanInput, now: Date, id: string = makePlanId(now)): LessonPlanRecord {
  const lesson = input.lessonId ? getLesson(input.subjectId, input.lessonId) : undefined;
  if (input.lessonId && !lesson) throw new Error("Không tìm thấy bài trong dữ liệu SGK");
  const title = (lesson ? lessonPlanTitle(input.subjectId, lesson) : input.title ?? "").trim();
  if (!title) throw new Error("Cần tên bài");
  const count = clampPeriodCount(input.periodCount ?? lesson?.periodsEstimate ?? 1);
  const objectives = lesson ? lesson.objectives.join("\n") : "";
  const iso = now.toISOString();
  return {
    id,
    classId: input.classId,
    subjectId: input.subjectId,
    ...(lesson ? { lessonId: lesson.id } : {}),
    title,
    week: input.week,
    periods: Array.from({ length: count }, () => newPeriod(input.periodMinutes, objectives)),
    status: "draft",
    createdAt: iso,
    updatedAt: iso,
  };
}

export function clampPeriodCount(n: number): number {
  if (!Number.isFinite(n)) return 1;
  return Math.min(MAX_PERIODS_PER_LESSON, Math.max(1, Math.round(n)));
}

/** Thêm một tiết cuối bài (tiết mới sao khung hoạt động, để trống nội dung). */
export function addPeriod(plan: LessonPlanRecord, periodMinutes: number): LessonPlanRecord {
  if (plan.periods.length >= MAX_PERIODS_PER_LESSON) return plan;
  return { ...plan, periods: [...plan.periods, newPeriod(periodMinutes)] };
}

/** Xoá một tiết (luôn giữ ít nhất 1 tiết). */
export function removePeriod(plan: LessonPlanRecord, index: number): LessonPlanRecord {
  if (plan.periods.length <= 1 || index < 0 || index >= plan.periods.length) return plan;
  return { ...plan, periods: plan.periods.filter((_, i) => i !== index) };
}

export function updatePeriod(plan: LessonPlanRecord, index: number, patch: Partial<LessonPeriodPlan>): LessonPlanRecord {
  return { ...plan, periods: plan.periods.map((p, i) => (i === index ? { ...p, ...patch } : p)) };
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list;
  const copy = list.slice();
  const [it] = copy.splice(from, 1);
  copy.splice(to, 0, it);
  return copy;
}

/** Nhân bản cho lớp khác: bỏ gắn lịch, về trạng thái nháp. */
export function duplicatePlan(plan: LessonPlanRecord, toClassId: string, now: Date, id: string = makePlanId(now)): LessonPlanRecord {
  const iso = now.toISOString();
  return {
    ...plan,
    id,
    classId: toClassId,
    periods: plan.periods.map((p) => ({ ...p, slot: undefined, activities: p.activities.map((a) => ({ ...a })) })),
    status: "draft",
    taughtAt: undefined,
    createdAt: iso,
    updatedAt: iso,
    isSample: undefined,
  };
}

// ---------------------------------------------------------------------------
// Trạng thái nháp / đã dạy
// ---------------------------------------------------------------------------

export const STATUS_LABEL: Record<LessonPlanStatus, string> = { draft: "Nháp", taught: "Đã dạy" };

export function markTaught(plan: LessonPlanRecord, now: Date): LessonPlanRecord {
  if (plan.status === "taught") return plan;
  return { ...plan, status: "taught", taughtAt: now.toISOString(), updatedAt: now.toISOString() };
}

export function unmarkTaught(plan: LessonPlanRecord, now: Date): LessonPlanRecord {
  if (plan.status === "draft") return plan;
  return { ...plan, status: "draft", taughtAt: undefined, updatedAt: now.toISOString() };
}

// ---------------------------------------------------------------------------
// Tuần và ngày
// ---------------------------------------------------------------------------

/** Ngày thứ Hai và thứ Sáu của tuần học `week` (tuần 1 bắt đầu ở `week1Start`). */
export function weekRange(week1Start: string, week: number): { start: string; end: string } {
  const start = addDays(parseISODate(week1Start), (week - 1) * 7);
  return { start: toISODate(start), end: toISODate(addDays(start, 4)) };
}

/** Ngày (YYYY-MM-DD) của thứ `weekday` (1 = Hai … 5 = Sáu) trong tuần học `week`. */
export function slotDate(week1Start: string, week: number, weekday: number): string {
  return toISODate(addDays(parseISODate(week1Start), (week - 1) * 7 + (weekday - 1)));
}

export function clampWeek(week: number): number {
  return Math.min(MAX_WEEK, Math.max(1, Math.round(week) || 1));
}

/** Cửa sổ `size` tuần kết thúc ở `anchor` ("Tuần 15–16"), cắt trong 1..MAX_WEEK. */
export function weekWindow(anchor: number, size = 2): { from: number; to: number } {
  const to = clampWeek(anchor);
  return { from: Math.max(1, to - size + 1), to };
}

export function weekWindowLabel(w: { from: number; to: number }): string {
  return w.from === w.to ? `Tuần ${w.to}` : `Tuần ${w.from}–${w.to}`;
}

/** "T2" cho weekday 1 */
export function weekdayShort(weekday: number): string {
  return weekday === 7 ? "CN" : `T${weekday + 1}`;
}

// ---------------------------------------------------------------------------
// Danh sách: lọc, nhóm theo tuần
// ---------------------------------------------------------------------------

export interface PlanFilter {
  classId?: string;
  subjectId?: string;
  status?: LessonPlanStatus;
  weekFrom?: number;
  weekTo?: number;
}

export function filterPlans(plans: LessonPlanRecord[], f: PlanFilter): LessonPlanRecord[] {
  return plans.filter(
    (p) =>
      (!f.classId || p.classId === f.classId) &&
      (!f.subjectId || p.subjectId === f.subjectId) &&
      (!f.status || p.status === f.status) &&
      (f.weekFrom === undefined || p.week >= f.weekFrom) &&
      (f.weekTo === undefined || p.week <= f.weekTo),
  );
}

const SUBJECT_ORDER: Record<string, number> = { toan: 0, "tieng-viet": 1, "mi-thuat": 2 };

/** Thứ tự trong một tuần: theo môn (Toán, Tiếng Việt, Mĩ thuật, môn khác), rồi lớp, rồi thứ tự bài trong SGK, rồi tên. */
export function comparePlans(a: LessonPlanRecord, b: LessonPlanRecord): number {
  const sa = SUBJECT_ORDER[a.subjectId] ?? 9;
  const sb = SUBJECT_ORDER[b.subjectId] ?? 9;
  if (sa !== sb) return sa - sb;
  if (a.subjectId !== b.subjectId) return a.subjectId.localeCompare(b.subjectId);
  if (a.classId !== b.classId) return a.classId.localeCompare(b.classId);
  const la = a.lessonId ? lessonIndex(a.subjectId, a.lessonId) : 9999;
  const lb = b.lessonId ? lessonIndex(b.subjectId, b.lessonId) : 9999;
  if (la !== lb) return la - lb;
  return a.title.localeCompare(b.title, "vi");
}

function lessonIndex(subjectId: string, lessonId: string): number {
  // id bài có dạng "toan5-b26", "tv5-t1-b3"… không sắp được bằng chuỗi; dùng vị trí trong dữ liệu
  const idx = LESSON_INDEX.get(`${subjectId}:${lessonId}`);
  return idx ?? 9999;
}

const LESSON_INDEX = new Map<string, number>();
for (const s of CURRICULUM_SUBJECTS) {
  lessonsOfSubject(s).forEach((l, i) => LESSON_INDEX.set(`${s}:${l.id}`, i));
}

export interface WeekGroup {
  week: number;
  plans: LessonPlanRecord[];
}

/** Nhóm theo tuần, tuần mới lên trước; trong tuần theo `comparePlans`. */
export function groupByWeek(plans: LessonPlanRecord[]): WeekGroup[] {
  const map = new Map<number, LessonPlanRecord[]>();
  for (const p of plans) map.set(p.week, [...(map.get(p.week) ?? []), p]);
  return [...map.entries()].sort((a, b) => b[0] - a[0]).map(([week, list]) => ({ week, plans: list.sort(comparePlans) }));
}

export function hasPlanFor(plans: LessonPlanRecord[], classId: string, lessonId: string): LessonPlanRecord | undefined {
  return plans.find((p) => p.classId === classId && p.lessonId === lessonId);
}

/** Bài trong SGK của `week` (3 môn) mà lớp này chưa có giáo án: gợi ý soạn trước. */
export interface Suggestion {
  subjectId: string;
  lesson: CurriculumLesson;
}
export function suggestionsForWeek(plans: LessonPlanRecord[], classId: string, week: number): Suggestion[] {
  if (week < 1 || week > MAX_WEEK) return [];
  return CURRICULUM_SUBJECTS.flatMap((subjectId) =>
    lessonsForWeek(subjectId, week)
      .filter((l) => !hasPlanFor(plans, classId, l.id))
      .map((lesson) => ({ subjectId, lesson })),
  );
}

// ---------------------------------------------------------------------------
// Tiến độ: bài đã đánh dấu "Đã dạy" / tổng số bài SGK
// ---------------------------------------------------------------------------

export interface PlanProgress {
  done: number;
  total: number;
  percent: number;
  bySubject: { subjectId: string; done: number; total: number; percent: number }[];
}

const pct = (done: number, total: number) => (total > 0 ? Math.round((done / total) * 100) : 0);

/** Mỗi bài SGK tính một lần (dù có nhiều tiết/nhiều giáo án), chỉ tính giáo án "Đã dạy" của đúng lớp. */
export function programProgress(plans: LessonPlanRecord[], classId: string): PlanProgress {
  const bySubject = CURRICULUM_SUBJECTS.map((subjectId) => {
    const taught = new Set(plans.filter((p) => p.classId === classId && p.subjectId === subjectId && p.status === "taught" && p.lessonId).map((p) => p.lessonId));
    const total = countLessons(subjectId);
    return { subjectId, done: taught.size, total, percent: pct(taught.size, total) };
  });
  const done = bySubject.reduce((n, s) => n + s.done, 0);
  const total = bySubject.reduce((n, s) => n + s.total, 0);
  return { done, total, percent: pct(done, total), bySubject };
}

// ---------------------------------------------------------------------------
// Gắn vào tiết trong thời khoá biểu
// ---------------------------------------------------------------------------

export function slotKey(s: PlanSlotRef): string {
  return `${s.weekday}-${s.period}`;
}

/** Các tiết đã gắn của giáo án, theo thứ tự tiết của bài. */
export function attachedSlots(plan: LessonPlanRecord): { periodIndex: number; slot: PlanSlotRef }[] {
  return plan.periods.flatMap((p, i) => (p.slot ? [{ periodIndex: i, slot: p.slot }] : []));
}

/** "T2 t2 · T3 t1" */
export function slotsSummary(plan: LessonPlanRecord): string {
  return attachedSlots(plan)
    .map(({ slot }) => `${weekdayShort(slot.weekday)} t${slot.period}`)
    .join(" · ");
}

/**
 * Tiết trong thời khoá biểu có thể gắn cho một tiết của bài: cùng lớp, cùng môn, và chưa bị tiết khác của
 * giáo án nào (cùng lớp, cùng tuần) gắn vào. Tiết đang gắn của chính nó vẫn hiện để đổi/giữ.
 */
export function availableSlots(
  schedule: ScheduleSlot[],
  plans: LessonPlanRecord[],
  plan: Pick<LessonPlanRecord, "id" | "classId" | "subjectId" | "week">,
  periodIndex: number,
): ScheduleSlot[] {
  const taken = new Set<string>();
  for (const p of plans) {
    if (p.classId !== plan.classId || p.week !== plan.week) continue;
    p.periods.forEach((per, i) => {
      if (per.slot && !(p.id === plan.id && i === periodIndex)) taken.add(slotKey(per.slot));
    });
  }
  // Chỉ tiết có hiệu lực ở đúng tuần của giáo án (lịch dạy M6 có tiết chỉ một tuần / lặp từ tuần nào đó)
  return entriesForWeek(schedule, plan.week)
    .filter((s) => s.classId === plan.classId && s.subjectId === plan.subjectId && !taken.has(slotKey(s)))
    .sort((a, b) => a.weekday - b.weekday || a.period - b.period);
}

/** Tiết của bài đã gắn nhưng giờ học đã qua mà giáo án còn là nháp → nhắc nhẹ "Đánh dấu đã dạy". */
export function pastAttachedSlot(
  plan: LessonPlanRecord,
  week1Start: string,
  periodTimes: string[],
  periodMinutes: number,
  now: Date,
): { periodIndex: number; slot: PlanSlotRef; date: string } | null {
  if (plan.status !== "draft") return null;
  const slots = attachedSlots(plan);
  if (slots.length === 0) return null;
  const last = slots
    .map((s) => ({ ...s, date: slotDate(week1Start, plan.week, s.slot.weekday) }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.slot.period - b.slot.period)
    .at(-1)!;
  const [h, m] = (periodTimes[last.slot.period - 1] ?? "00:00").split(":").map(Number);
  const end = parseISODate(last.date);
  end.setHours(h, m + periodMinutes, 0, 0);
  // Chỉ nhắc khi TẤT CẢ các tiết đã gắn đã qua (tiết cuối đã kết thúc)
  return end.getTime() <= now.getTime() ? last : null;
}

// ---------------------------------------------------------------------------
// Bản in
// ---------------------------------------------------------------------------

export type PrintScope = "period" | "lesson" | "week";
export interface PrintPage {
  plan: LessonPlanRecord;
  periodIndex: number;
}

/** Danh sách tờ in. `week` = mọi giáo án của cùng lớp, cùng tuần (mỗi tiết một tờ). */
export function printPages(plans: LessonPlanRecord[], plan: LessonPlanRecord, periodIndex: number, scope: PrintScope): PrintPage[] {
  if (scope === "period") return [{ plan, periodIndex }];
  if (scope === "lesson") return plan.periods.map((_, i) => ({ plan, periodIndex: i }));
  return plans
    .filter((p) => p.classId === plan.classId && p.week === plan.week)
    .sort(comparePlans)
    .flatMap((p) => p.periods.map((_, i) => ({ plan: p, periodIndex: i })));
}

// ---------------------------------------------------------------------------
// Dữ liệu mẫu (hư cấu): giáo án của tuần này và tuần trước, cùng lịch sử "đã dạy" để tiến độ khớp ước tính
// ---------------------------------------------------------------------------

export function buildSamplePlans(now: Date, week: number, schedule: ScheduleSlot[], periodMinutes: number): LessonPlanRecord[] {
  const plans: LessonPlanRecord[] = [];
  let seq = 0;
  const idFor = (cls: string, lessonId: string) => `lp-mau-${cls}-${lessonId}`;
  const make = (classId: string, subjectId: string, lessonId: string, w: number, status: LessonPlanStatus, slots: PlanSlotRef[]) => {
    const when = new Date(now.getTime() - (seq + 1) * 37 * 60_000);
    const plan = createLessonPlan({ classId, subjectId, week: w, lessonId, periodMinutes, periodCount: Math.max(1, slots.length) }, when, idFor(classId, lessonId));
    seq++;
    slots.forEach((slot, i) => (plan.periods[i].slot = slot));
    if (status === "taught") {
      plan.status = "taught";
      plan.taughtAt = when.toISOString();
    }
    plan.isSample = true;
    plans.push(plan);
  };

  for (const subjectId of CURRICULUM_SUBJECTS) {
    const slots = schedule.filter((s) => s.classId === "5a" && s.subjectId === subjectId).sort((a, b) => a.weekday - b.weekday || a.period - b.period);
    // Lịch sử: mọi bài có tuần ước lượng trước tuần trước đều "đã dạy" (khớp con số ước tính ở thẻ lớp)
    for (let w = 1; w < week - 1; w++) for (const l of lessonsForWeek(subjectId, w)) make("5a", subjectId, l.id, w, "taught", []);
    // Tuần trước: đã dạy. Tuần này: nháp. Mỗi bài nhận một đoạn liên tiếp các tiết của môn trong tuần.
    for (const [w, status] of [[week - 1, "taught"], [week, "draft"]] as const) {
      if (w < 1) continue;
      const lessons = lessonsForWeek(subjectId, w);
      lessons.forEach((l, i) => {
        const from = Math.floor((i * slots.length) / lessons.length);
        const to = Math.floor(((i + 1) * slots.length) / lessons.length);
        make("5a", subjectId, l.id, w, status, slots.slice(from, to).map((s) => ({ weekday: s.weekday, period: s.period })));
      });
    }
  }

  // Môn Khoa học ở 5B: bài tự nhập (chưa có dữ liệu SGK Khoa học trong app)
  const kh = schedule.filter((s) => s.classId === "5b" && s.subjectId === "khoa-hoc").sort((a, b) => a.weekday - b.weekday || a.period - b.period);
  if (week >= 1 && kh.length > 0) {
    const when = new Date(now.getTime() - 3 * 3_600_000);
    const plan = createLessonPlan({ classId: "5b", subjectId: "khoa-hoc", week, title: "Bài Khoa học (giáo viên tự nhập)", periodMinutes, periodCount: kh.length }, when, "lp-mau-5b-khoa-hoc");
    kh.forEach((s, i) => (plan.periods[i].slot = { weekday: s.weekday, period: s.period }));
    plan.isSample = true;
    plans.push(plan);
  }
  return plans;
}
