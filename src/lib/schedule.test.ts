import { describe, expect, it } from "vitest";
import type { LessonPlanRecord, ScheduleSlot } from "./db/types";
import { createLessonPlan } from "./lesson-plans";
import {
  OTHER_SUBJECT_ID,
  afternoonStart,
  applyChange,
  attachPlan,
  changeOccurrence,
  clampScheduleWeek,
  copyWeek,
  currentScheduleWeek,
  dateOfSlot,
  detachPlansFromCell,
  entriesForWeek,
  findChangeConflict,
  findConflict,
  inverseChange,
  isActiveInWeek,
  isRecurring,
  needsLessonPlan,
  newSlot,
  planChoices,
  planForSlot,
  sameValues,
  slotIdGenerator,
  slotStatus,
  slotTitle,
  slotTiming,
  weekDays,
  weekPlanSummary,
} from "./schedule";
import { toISODate } from "./date";

const W1 = "2026-09-07";
const TIMES = ["07:30", "08:10", "09:00", "09:40", "14:00", "14:40", "15:20"];
const slot = (id: string, weekday: number, period: number, extra: Partial<ScheduleSlot> = {}): ScheduleSlot => ({ id, classId: "5a", weekday, period, subjectId: "toan", fromWeek: 1, ...extra });
let n = 0;
const ids = () => `n${++n}`;

describe("Tuần và ngày", () => {
  it("tuần 1 bắt đầu 07/09/2026; tuần 13 = 30/11–04/12", () => {
    expect(toISODate(dateOfSlot(W1, 1, 1))).toBe("2026-09-07");
    expect(weekDays(W1, 13).map((d) => d.iso)).toEqual(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
    expect(toISODate(dateOfSlot(W1, 14, 1))).toBe("2026-12-07");
  });
  it("tuần hiện tại tính từ ngày; trước tuần 1 → 1, sau tuần 35 → 35; Chủ nhật vẫn thuộc tuần đó", () => {
    expect(currentScheduleWeek(new Date(2026, 11, 2, 9, 0), W1)).toBe(13);
    expect(currentScheduleWeek(new Date(2026, 11, 6, 9, 0), W1)).toBe(13); // Chủ nhật
    expect(currentScheduleWeek(new Date(2026, 11, 7, 0, 0), W1)).toBe(14);
    expect(currentScheduleWeek(new Date(2026, 11, 23, 9, 0), W1)).toBe(16);
    expect(currentScheduleWeek(new Date(2026, 7, 1), W1)).toBe(1);
    expect(currentScheduleWeek(new Date(2028, 0, 1), W1)).toBe(35);
    expect(clampScheduleWeek(0)).toBe(1);
    expect(clampScheduleWeek(99)).toBe(35);
  });
  it("buổi chiều bắt đầu từ tiết có giờ >= 12:00", () => {
    expect(afternoonStart(TIMES)).toBe(5);
    expect(afternoonStart(["07:30", "08:10"])).toBeNull();
  });
});

describe("Lặp hằng tuần", () => {
  it("tiết lặp có hiệu lực từ fromWeek đến hết; tiết giới hạn chỉ trong khoảng", () => {
    const rep = slot("a", 1, 1, { fromWeek: 3 });
    expect([1, 2, 3, 4, 35].map((w) => isActiveInWeek(rep, w))).toEqual([false, false, true, true, true]);
    const bounded = slot("b", 1, 1, { fromWeek: 3, toWeek: 5 });
    expect([2, 3, 5, 6].map((w) => isActiveInWeek(bounded, w))).toEqual([false, true, true, false]);
    expect(isRecurring(rep)).toBe(true);
    expect(isRecurring(bounded)).toBe(true);
    expect(isRecurring(slot("c", 1, 1, { fromWeek: 4, toWeek: 4 }))).toBe(false);
  });
  it("dữ liệu cũ thiếu fromWeek coi như từ tuần 1", () => {
    const old = { id: "x", classId: "5a", weekday: 1, period: 1, subjectId: "toan" } as unknown as ScheduleSlot;
    expect(isActiveInWeek(old, 1)).toBe(true);
    expect(isActiveInWeek(old, 20)).toBe(true);
  });
  it("entriesForWeek: sắp theo thứ, tiết; hai tiết cùng ô thì tiết cụ thể (bắt đầu muộn / ngắn hơn) thắng", () => {
    const list = [slot("rep", 2, 1), slot("one", 2, 1, { subjectId: "tieng-viet", fromWeek: 5, toWeek: 5 }), slot("m", 1, 3)];
    expect(entriesForWeek(list, 4).map((s) => s.id)).toEqual(["m", "rep"]);
    expect(entriesForWeek(list, 5).map((s) => s.id)).toEqual(["m", "one"]);
    expect(entriesForWeek(list, 6).map((s) => s.id)).toEqual(["m", "rep"]);
  });
});

describe("Xung đột tiết", () => {
  const base = [slot("a", 1, 1, { fromWeek: 1, toWeek: 4 }), slot("b", 1, 2, { fromWeek: 6 })];
  it("cùng ô + tuần giao nhau → xung đột; khác ô hoặc khác khoảng tuần → không", () => {
    expect(findConflict(base, slot("n", 1, 1, { fromWeek: 3, toWeek: 3 }))?.id).toBe("a");
    expect(findConflict(base, slot("n", 1, 1, { fromWeek: 5, toWeek: 5 }))).toBeNull();
    expect(findConflict(base, slot("n", 1, 1, { fromWeek: 5 }))).toBeNull(); // 5.. không chạm 1–4
    expect(findConflict(base, slot("n", 1, 2, { fromWeek: 1, toWeek: 5 }))).toBeNull();
    expect(findConflict(base, slot("n", 1, 2, { fromWeek: 1 }))?.id).toBe("b"); // 1.. chạm 6..
    expect(findConflict(base, slot("n", 2, 1))).toBeNull();
  });
  it("thêm tiết lặp vào ô sẽ va tiết một tuần ở tương lai", () => {
    const list = [slot("future", 3, 2, { fromWeek: 9, toWeek: 9 })];
    const add = { put: [newSlot("new", 5, 3, 2, { subjectId: "toan", classId: "5a" }, true)], remove: [] };
    expect(findChangeConflict(list, add)?.id).toBe("future");
    const addOne = { put: [newSlot("new", 5, 3, 2, { subjectId: "toan", classId: "5a" }, false)], remove: [] };
    expect(findChangeConflict(list, addOne)).toBeNull();
  });
});

describe("Sửa / xoá một tiết lặp", () => {
  const rep = slot("rep", 2, 3, { fromWeek: 1 });
  const vals = { subjectId: "tieng-viet", classId: "5a" };

  it("chỉ tuần này: tách đoạn trước, tiết riêng tuần 5, đoạn sau", () => {
    n = 0;
    const ch = changeOccurrence(rep, 5, "week", vals, ids);
    const after = applyChange([rep], ch);
    expect(entriesForWeek(after, 4).map((s) => s.subjectId)).toEqual(["toan"]);
    expect(entriesForWeek(after, 5).map((s) => s.subjectId)).toEqual(["tieng-viet"]);
    expect(entriesForWeek(after, 6).map((s) => s.subjectId)).toEqual(["toan"]);
    expect(entriesForWeek(after, 35).map((s) => s.subjectId)).toEqual(["toan"]);
    expect(findChangeConflict([rep], ch)).toBeNull();
  });
  it("xoá chỉ tuần này = 'nghỉ' một tuần", () => {
    const after = applyChange([rep], changeOccurrence(rep, 5, "week", null, ids));
    expect([4, 5, 6].map((w) => entriesForWeek(after, w).length)).toEqual([1, 0, 1]);
  });
  it("từ tuần này trở đi: tiết cũ dừng ở tuần trước, tiết mới từ tuần này", () => {
    const after = applyChange([rep], changeOccurrence(rep, 5, "from", vals, ids));
    expect(entriesForWeek(after, 4)[0].subjectId).toBe("toan");
    expect(entriesForWeek(after, 5)[0].subjectId).toBe("tieng-viet");
    expect(entriesForWeek(after, 30)[0].subjectId).toBe("tieng-viet");
  });
  it("xoá từ tuần này trở đi", () => {
    const after = applyChange([rep], changeOccurrence(rep, 5, "from", null, ids));
    expect([4, 5, 9].map((w) => entriesForWeek(after, w).length)).toEqual([1, 0, 0]);
  });
  it("đúng tuần đầu: 'từ tuần này' sửa tại chỗ; 'chỉ tuần này' không tạo đoạn trước", () => {
    const first = changeOccurrence(rep, 1, "from", vals, ids);
    expect(first.put).toHaveLength(1);
    expect(first.put[0].id).toBe("rep");
    const wk = applyChange([rep], changeOccurrence(rep, 1, "week", vals, ids));
    expect(entriesForWeek(wk, 1)[0].subjectId).toBe("tieng-viet");
    expect(entriesForWeek(wk, 2)[0].subjectId).toBe("toan");
  });
  it("tiết giới hạn tuần 3–6, sửa riêng tuần 6 (cuối): chỉ còn đoạn trước", () => {
    const b = slot("b", 1, 1, { fromWeek: 3, toWeek: 6 });
    const after = applyChange([b], changeOccurrence(b, 6, "week", null, ids));
    expect([3, 5, 6, 7].map((w) => entriesForWeek(after, w).length)).toEqual([1, 1, 0, 0]);
  });
  it("tiết chỉ một tuần: sửa tại chỗ, xoá hẳn, hoặc bật lặp", () => {
    const one = slot("one", 1, 1, { fromWeek: 4, toWeek: 4 });
    expect(changeOccurrence(one, 4, "week", vals, ids).put[0]).toMatchObject({ id: "one", subjectId: "tieng-viet", fromWeek: 4, toWeek: 4 });
    expect(changeOccurrence(one, 4, "week", null, ids).remove).toEqual(["one"]);
    const rp = changeOccurrence(one, 4, "week", vals, ids, true).put[0];
    expect(rp.toWeek).toBeUndefined();
  });
  it("hoàn tác trả lại đúng như cũ", () => {
    const list = [rep, slot("other", 1, 1)];
    const ch = changeOccurrence(rep, 5, "week", vals, ids);
    const after = applyChange(list, ch);
    const back = applyChange(after, inverseChange(list, ch));
    const key = (a: ScheduleSlot[]) => JSON.stringify([...a].sort((x, y) => x.id.localeCompare(y.id)));
    expect(key(back)).toBe(key(list));
  });
});

describe("sameValues", () => {
  it("nhận ra khi không đổi gì (bỏ khoảng trắng thừa, phòng/ghi chú trống)", () => {
    const e = slot("a", 1, 1, { room: "Phòng 201" });
    expect(sameValues(e, { subjectId: "toan", classId: "5a", room: " Phòng 201 ", note: "" })).toBe(true);
    expect(sameValues(e, { subjectId: "toan", classId: "5a", room: "Phòng 202" })).toBe(false);
    expect(sameValues(e, { subjectId: "tieng-viet", classId: "5a", room: "Phòng 201" })).toBe(false);
    expect(sameValues(e, { subjectId: "toan", classId: "5b", room: "Phòng 201" })).toBe(false);
    expect(sameValues(e, { subjectId: "toan", classId: "5a", room: "Phòng 201", note: "Ôn" })).toBe(false);
  });
});

describe("Giờ tiết, đã qua / đang diễn ra", () => {
  const status = (now: Date, weekday = 3, period = 2, week = 13) => slotStatus(W1, week, weekday, period, TIMES, 35, now);
  it("trước giờ = sắp tới; trong 35 phút = đang diễn ra; hết giờ = đã qua", () => {
    expect(status(new Date(2026, 11, 2, 8, 9))).toBe("upcoming"); // tiết 2 bắt đầu 08:10
    expect(status(new Date(2026, 11, 2, 8, 10))).toBe("now");
    expect(status(new Date(2026, 11, 2, 8, 44))).toBe("now");
    expect(status(new Date(2026, 11, 2, 8, 45))).toBe("past"); // 08:10 + 35
  });
  it("ngày khác: hôm trước = đã qua, hôm sau = sắp tới; tuần trước/sau", () => {
    expect(status(new Date(2026, 11, 3, 6, 0))).toBe("past");
    expect(status(new Date(2026, 11, 1, 23, 59))).toBe("upcoming");
    expect(status(new Date(2026, 11, 2, 9, 0), 3, 2, 12)).toBe("past");
    expect(status(new Date(2026, 11, 2, 9, 0), 3, 2, 14)).toBe("upcoming");
  });
  it("giờ tiết lấy từ cấu hình (chiều) và độ dài tiết", () => {
    expect(slotTiming(W1, 13, 3, 5, TIMES, 35)).toMatchObject({ start: "14:00", end: "14:35" });
    expect(slotStatus(W1, 13, 3, 5, TIMES, 35, new Date(2026, 11, 2, 14, 34))).toBe("now");
    expect(slotStatus(W1, 13, 3, 5, TIMES, 40, new Date(2026, 11, 2, 14, 36))).toBe("now");
  });
});

describe("Chép lịch tuần", () => {
  it("chỉ chép tiết một tuần; tiết lặp đã có sẵn ở tuần sau; không đè ô đã có", () => {
    const list = [
      slot("rep", 1, 1), // lặp: đã có ở tuần 6
      slot("one", 2, 2, { fromWeek: 5, toWeek: 5 }), // chỉ tuần 5 → chép sang 6
      slot("busy", 3, 3, { fromWeek: 5, toWeek: 5 }),
      slot("occupied", 3, 3, { subjectId: "tieng-viet", fromWeek: 6, toWeek: 6 }),
    ];
    n = 0;
    const res = copyWeek(list, 5, 6, ids);
    expect(res.add.map((s) => `${s.weekday}-${s.period}`)).toEqual(["2-2"]);
    expect(res.add[0]).toMatchObject({ fromWeek: 6, toWeek: 6, subjectId: "toan" });
    expect(res.skipped).toBe(2); // rep và busy
    expect(findChangeConflict(list, { put: res.add, remove: [] })).toBeNull();
  });
  it("tuần nguồn trống → không chép gì", () => {
    expect(copyWeek([], 5, 6, ids).add).toEqual([]);
  });
});

describe("Gắn giáo án vào tiết", () => {
  const NOW = new Date(2026, 11, 2, 9, 0);
  const mk = (id: string, extra: Partial<Parameters<typeof createLessonPlan>[0]> = {}): LessonPlanRecord =>
    createLessonPlan({ classId: "5a", subjectId: "toan", week: 13, lessonId: "toan5-b26", periodMinutes: 35, periodCount: 2, ...extra }, NOW, id);
  const cell = { classId: "5a", subjectId: "toan", weekday: 3, period: 2 };

  it("planForSlot tìm đúng giáo án + tiết của bài; khác tuần/lớp/môn thì không", () => {
    const p = mk("p1");
    p.periods[1].slot = { weekday: 3, period: 2 };
    expect(planForSlot([p], cell, 13)).toMatchObject({ periodIndex: 1 });
    expect(planForSlot([p], cell, 14)).toBeUndefined();
    expect(planForSlot([p], { ...cell, classId: "5b" }, 13)).toBeUndefined();
    expect(planForSlot([p], { ...cell, subjectId: "tieng-viet" }, 13)).toBeUndefined();
    expect(planForSlot([p], { ...cell, classId: undefined }, 13)).toBeUndefined();
  });
  it("planChoices: tiết chưa gắn + tiết đang gắn đúng ô này; không gồm tiết gắn ô khác", () => {
    const p = mk("p1");
    p.periods[0].slot = { weekday: 1, period: 1 };
    const c = planChoices([p], cell, 13);
    expect(c.map((x) => x.periodIndex)).toEqual([1]);
    p.periods[1].slot = { weekday: 3, period: 2 };
    expect(planChoices([p], cell, 13).map((x) => [x.periodIndex, x.current])).toEqual([[1, true]]);
  });
  it("attachPlan gắn, đổi sang tiết khác của bài và bỏ gắn; không sửa bản gốc", () => {
    const p = mk("p1");
    const [a] = attachPlan([p], cell, 13, { planId: "p1", periodIndex: 0 }, NOW);
    expect(a.periods[0].slot).toEqual({ weekday: 3, period: 2 });
    expect(p.periods[0].slot).toBeUndefined();
    const [b] = attachPlan([a], cell, 13, { planId: "p1", periodIndex: 1 }, NOW);
    expect(b.periods[0].slot).toBeUndefined();
    expect(b.periods[1].slot).toEqual({ weekday: 3, period: 2 });
    const [c] = attachPlan([b], cell, 13, null, NOW);
    expect(c.periods[1].slot).toBeUndefined();
    expect(attachPlan([p], cell, 13, null, NOW)).toEqual([]);
  });
  it("attachPlan từ chối giáo án khác lớp/môn/tuần", () => {
    expect(() => attachPlan([mk("p1", { week: 14 })], cell, 13, { planId: "p1", periodIndex: 0 }, NOW)).toThrow();
    expect(() => attachPlan([mk("p1")], cell, 13, { planId: "zzz", periodIndex: 0 }, NOW)).toThrow();
  });
  it("gắn giáo án B vào ô đang có giáo án A: A được bỏ gắn", () => {
    const a = mk("A");
    a.periods[0].slot = { weekday: 3, period: 2 };
    const b = mk("B", { lessonId: "toan5-b27" });
    const out = attachPlan([a, b], cell, 13, { planId: "B", periodIndex: 0 }, NOW);
    expect(out.find((p) => p.id === "A")!.periods[0].slot).toBeUndefined();
    expect(out.find((p) => p.id === "B")!.periods[0].slot).toEqual({ weekday: 3, period: 2 });
  });
  it("detachPlansFromCell gỡ tham chiếu của ô trong khoảng tuần", () => {
    const w13 = mk("a");
    w13.periods[0].slot = { weekday: 3, period: 2 };
    const w14 = mk("b", { week: 14, lessonId: "toan5-b27" });
    w14.periods[0].slot = { weekday: 3, period: 2 };
    const out = detachPlansFromCell([w13, w14], cell, 14, 20, NOW);
    expect(out.map((p) => p.id)).toEqual(["b"]);
    expect(out[0].periods[0].slot).toBeUndefined();
    expect(detachPlansFromCell([w13], { ...cell, classId: undefined }, 1, 35, NOW)).toEqual([]);
  });
});

describe("Việc cần làm trong tuần", () => {
  it("đếm tiết chưa gắn giáo án theo môn; bỏ qua HĐTN và họp, việc khác", () => {
    const sched = [
      slot("t1", 1, 1),
      slot("t2", 2, 1),
      slot("kh1", 1, 3, { classId: "5b", subjectId: "khoa-hoc" }),
      slot("kh2", 2, 3, { classId: "5c", subjectId: "khoa-hoc" }),
      slot("sh", 3, 4, { subjectId: "hdtn", note: "Sinh hoạt lớp" }),
      slot("hop", 5, 7, { classId: undefined, subjectId: OTHER_SUBJECT_ID, note: "Họp tổ" }),
    ];
    const p = createLessonPlan({ classId: "5a", subjectId: "toan", week: 13, lessonId: "toan5-b26", periodMinutes: 35, periodCount: 2 }, new Date(2026, 11, 2), "p");
    p.periods[0].slot = { weekday: 1, period: 1 };
    const s = weekPlanSummary(sched, [p], 13);
    expect(s.missing).toBe(3);
    expect(s.rows.find((r) => r.subjectId === "toan")).toMatchObject({ attached: 1, total: 2 });
    expect(s.rows.find((r) => r.subjectId === "khoa-hoc")).toMatchObject({ attached: 0, total: 2, classIds: ["5b", "5c"] });
    expect(s.rows.some((r) => r.subjectId === "hdtn" || r.subjectId === OTHER_SUBJECT_ID)).toBe(false);
  });
  it("tên hiển thị và nhu cầu giáo án", () => {
    expect(slotTitle({ subjectId: "hdtn", note: "Chào cờ" }, "HĐTN")).toBe("Chào cờ");
    expect(slotTitle({ subjectId: "toan", note: "Ôn tập" }, "Toán")).toBe("Toán");
    expect(slotTitle({ subjectId: OTHER_SUBJECT_ID, note: undefined }, "x")).toBe("Họp, việc khác");
    expect(needsLessonPlan({ subjectId: "toan", classId: "5a" })).toBe(true);
    expect(needsLessonPlan({ subjectId: "toan", classId: undefined })).toBe(false);
    const gen = slotIdGenerator(new Date(1));
    expect(new Set([gen(), gen(), gen()]).size).toBe(3);
  });
});
