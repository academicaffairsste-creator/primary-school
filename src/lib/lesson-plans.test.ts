import { describe, expect, it } from "vitest";
import { curriculumProgress } from "./curriculum";
import {
  ACTIVITY_SKELETON,
  addPeriod,
  availableSlots,
  buildSamplePlans,
  clampPeriodCount,
  comparePlans,
  createLessonPlan,
  duplicatePlan,
  filterPlans,
  groupByWeek,
  hasPlanFor,
  markTaught,
  mergeObjectives,
  moveItem,
  nextActivityId,
  objectiveLines,
  pastAttachedSlot,
  printPages,
  programProgress,
  removePeriod,
  skeletonActivities,
  slotDate,
  slotsSummary,
  splitMinutes,
  suggestionsForWeek,
  timeBudget,
  totalMinutes,
  unmarkTaught,
  updatePeriod,
  weekRange,
  weekWindow,
  weekWindowLabel,
  weekdayShort,
} from "./lesson-plans";
import { buildSampleData } from "./db/seed";
import type { LessonPlanRecord, ScheduleSlot } from "./db/types";

const NOW = new Date(2026, 11, 2, 9, 15); // Thứ Tư 02/12/2026 = tuần 13
const PM = 35;

function plan(over: Partial<Parameters<typeof createLessonPlan>[0]> = {}, id = "lp-test"): LessonPlanRecord {
  return createLessonPlan({ classId: "5a", subjectId: "toan", week: 13, lessonId: "toan5-b26", periodMinutes: PM, ...over }, NOW, id);
}

describe("Tổng thời gian", () => {
  it("splitMinutes: cộng lại đúng bằng tổng, kể cả khi không chia hết", () => {
    expect(splitMinutes(35, [4, 13, 13, 5])).toEqual([4, 13, 13, 5]);
    for (const total of [1, 7, 30, 35, 40, 45, 90]) {
      const parts = splitMinutes(total, [4, 13, 13, 5]);
      expect(parts.reduce((a, b) => a + b, 0)).toBe(total);
      expect(parts.every((n) => Number.isInteger(n) && n >= 0)).toBe(true);
    }
    expect(splitMinutes(0, [1, 2])).toEqual([0, 0]);
    expect(splitMinutes(10, [])).toEqual([]);
  });

  it("khung hoạt động mặc định đủ đúng một tiết 35 phút, 4 hoạt động có tên", () => {
    const acts = skeletonActivities(35);
    expect(acts.map((a) => a.name)).toEqual(ACTIVITY_SKELETON.map((a) => a.name));
    expect(totalMinutes(acts)).toBe(35);
    expect(totalMinutes(skeletonActivities(40))).toBe(40);
  });

  it("timeBudget: đủ / vượt / thiếu, thanh tiến độ cắt ở 100%", () => {
    expect(timeBudget([{ minutes: 20 }, { minutes: 15 }], 35)).toMatchObject({ total: 35, diff: 0, state: "ok", percent: 100 });
    expect(timeBudget([{ minutes: 40 }], 35)).toMatchObject({ total: 40, diff: 5, state: "over", percent: 100 });
    expect(timeBudget([{ minutes: 10 }], 35)).toMatchObject({ total: 10, diff: -25, state: "under", percent: 29 });
    expect(timeBudget([], 0)).toMatchObject({ total: 0, percent: 0 });
  });

  it("totalMinutes bỏ qua số âm và giá trị không hợp lệ", () => {
    expect(totalMinutes([{ minutes: 5 }, { minutes: -3 }, { minutes: Number.NaN }])).toBe(5);
  });

  it("nextActivityId không trùng mã đang có", () => {
    expect(nextActivityId([])).toBe("a1");
    expect(nextActivityId([{ id: "a1" }, { id: "a3" }])).toBe("a4"); // a3 đã dùng, không đè
    expect(nextActivityId([{ id: "a1" }, { id: "a2" }, { id: "a3" }])).toBe("a4");
  });
});

describe("Yêu cầu cần đạt", () => {
  it("objectiveLines: tách theo dòng, bỏ dòng trống và gạch đầu dòng", () => {
    expect(objectiveLines("- Một\n\n  • Hai \r\n* Ba")).toEqual(["Một", "Hai", "Ba"]);
  });
  it("mergeObjectives chỉ thêm ý còn thiếu, không ghi đè bản của giáo viên", () => {
    expect(mergeObjectives("", ["A", "B"])).toBe("A\nB");
    expect(mergeObjectives("Ý của cô\n", ["A", "B"])).toBe("Ý của cô\nA\nB");
    expect(mergeObjectives("- A", ["A", "B"])).toBe("- A\nB");
    expect(mergeObjectives("A\nB", ["A", "B"])).toBe("A\nB");
  });
});

describe("Tạo giáo án và gắn bài–tuần–tiết", () => {
  it("Toán: lấy tên bài và tuần, yêu cầu cần đạt để TRỐNG (SGK chưa có), 1 tiết, nháp", () => {
    const p = plan();
    expect(p).toMatchObject({ id: "lp-test", classId: "5a", subjectId: "toan", lessonId: "toan5-b26", week: 13, status: "draft", title: "Bài 26. Hình thang. Diện tích hình thang" });
    expect(p.periods).toHaveLength(1);
    expect(p.periods[0].objectives).toBe("");
    expect(p.periods[0].activities).toHaveLength(4);
    expect(totalMinutes(p.periods[0].activities)).toBe(35);
    expect(p.taughtAt).toBeUndefined();
  });

  it("Mĩ thuật: điền sẵn yêu cầu cần đạt từ dữ liệu SGK, tên bài là tên hoạt động", () => {
    const p = createLessonPlan({ classId: "5a", subjectId: "mi-thuat", week: 13, lessonId: "mt5-cd4-qs", periodMinutes: PM }, NOW);
    expect(p.title).toBe("Tìm hiểu hoạt động ở trường qua hình ảnh và sản phẩm mĩ thuật");
    expect(objectiveLines(p.periods[0].objectives)).toHaveLength(2);
  });

  it("bài tự nhập: cần tên; không có lessonId", () => {
    const p = createLessonPlan({ classId: "5b", subjectId: "khoa-hoc", week: 13, title: "  Bài tự nhập ", periodMinutes: PM, periodCount: 3 }, NOW);
    expect(p.title).toBe("Bài tự nhập");
    expect(p.lessonId).toBeUndefined();
    expect(p.periods).toHaveLength(3);
    expect(() => createLessonPlan({ classId: "5b", subjectId: "khoa-hoc", week: 13, title: "   ", periodMinutes: PM }, NOW)).toThrow();
    expect(() => createLessonPlan({ classId: "5a", subjectId: "toan", week: 13, lessonId: "khong-co", periodMinutes: PM }, NOW)).toThrow();
  });

  it("số tiết được giữ trong 1–10; thêm/xoá tiết luôn còn ít nhất 1", () => {
    expect(clampPeriodCount(0)).toBe(1);
    expect(clampPeriodCount(99)).toBe(10);
    expect(clampPeriodCount(Number.NaN)).toBe(1);
    let p = plan();
    p = addPeriod(p, PM);
    expect(p.periods).toHaveLength(2);
    p = removePeriod(p, 0);
    expect(p.periods).toHaveLength(1);
    expect(removePeriod(p, 0).periods).toHaveLength(1);
    let big = plan({ periodCount: 10 });
    big = addPeriod(big, PM);
    expect(big.periods).toHaveLength(10);
  });

  it("updatePeriod chỉ đổi đúng tiết được chọn", () => {
    const p = plan({ periodCount: 2 });
    const q = updatePeriod(p, 1, { reflection: "Ghi chú" });
    expect(q.periods[0].reflection).toBe("");
    expect(q.periods[1].reflection).toBe("Ghi chú");
    expect(p.periods[1].reflection).toBe("");
  });

  it("moveItem đổi thứ tự, ngoài phạm vi thì giữ nguyên", () => {
    expect(moveItem([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveItem([1, 2, 3], 2, 1)).toEqual([1, 3, 2]);
    const list = [1, 2];
    expect(moveItem(list, 0, 5)).toBe(list);
  });

  it("hasPlanFor tìm theo lớp + bài", () => {
    const p = plan();
    expect(hasPlanFor([p], "5a", "toan5-b26")).toBe(p);
    expect(hasPlanFor([p], "5b", "toan5-b26")).toBeUndefined();
  });
});

describe("Trạng thái nháp / đã dạy", () => {
  it("đánh dấu đã dạy rồi bỏ đánh dấu; không đổi gì nếu đã ở trạng thái đó", () => {
    const p = plan();
    const t = markTaught(p, NOW);
    expect(t.status).toBe("taught");
    expect(t.taughtAt).toBe(NOW.toISOString());
    expect(markTaught(t, new Date(2027, 0, 1))).toBe(t);
    const d = unmarkTaught(t, NOW);
    expect(d.status).toBe("draft");
    expect(d.taughtAt).toBeUndefined();
    expect(unmarkTaught(p, NOW)).toBe(p);
    expect(p.status).toBe("draft");
  });

  it("nhân bản: bản nháp mới của lớp khác, bỏ gắn tiết, không dùng chung mảng với bản gốc", () => {
    let p = plan();
    p = updatePeriod(p, 0, { slot: { weekday: 1, period: 3 } });
    p = markTaught(p, NOW);
    const c = duplicatePlan(p, "5b", new Date(2026, 11, 3), "lp-copy");
    expect(c).toMatchObject({ id: "lp-copy", classId: "5b", status: "draft" });
    expect(c.taughtAt).toBeUndefined();
    expect(c.periods[0].slot).toBeUndefined();
    expect(c.periods[0].activities).not.toBe(p.periods[0].activities);
    expect(p.periods[0].slot).toEqual({ weekday: 1, period: 3 });
  });
});

describe("Tuần và ngày", () => {
  it("weekRange / slotDate tính từ ngày bắt đầu tuần 1 (07/09/2026)", () => {
    expect(weekRange("2026-09-07", 1)).toEqual({ start: "2026-09-07", end: "2026-09-11" });
    expect(weekRange("2026-09-07", 13)).toEqual({ start: "2026-11-30", end: "2026-12-04" });
    expect(slotDate("2026-09-07", 13, 1)).toBe("2026-11-30");
    expect(slotDate("2026-09-07", 13, 4)).toBe("2026-12-03");
    expect(slotDate("2026-09-07", 17, 5)).toBe("2027-01-01"); // qua năm mới
  });
  it("cửa sổ tuần và nhãn", () => {
    expect(weekWindow(16)).toEqual({ from: 15, to: 16 });
    expect(weekWindow(1)).toEqual({ from: 1, to: 1 });
    expect(weekWindow(99)).toEqual({ from: 34, to: 35 });
    expect(weekWindowLabel({ from: 15, to: 16 })).toBe("Tuần 15–16");
    expect(weekWindowLabel({ from: 1, to: 1 })).toBe("Tuần 1");
  });
  it("weekdayShort", () => {
    expect([1, 2, 5, 7].map(weekdayShort)).toEqual(["T2", "T3", "T6", "CN"]);
  });
});

describe("Danh sách: lọc theo tuần/môn/trạng thái và nhóm", () => {
  const plans = [
    plan({ week: 12, lessonId: "toan5-b25" }, "a"),
    markTaught(plan({ week: 13, lessonId: "toan5-b26" }, "b"), NOW),
    plan({ week: 13, subjectId: "tieng-viet", lessonId: "tv5-t1-b24" }, "c"),
    plan({ week: 13, subjectId: "tieng-viet", lessonId: "tv5-t1-b23" }, "d"),
    plan({ week: 13, subjectId: "mi-thuat", lessonId: "mt5-cd4-qs" }, "e"),
    plan({ week: 5, lessonId: "toan5-b10" }, "f"),
    createLessonPlan({ classId: "5b", subjectId: "khoa-hoc", week: 13, title: "KH", periodMinutes: PM }, NOW, "g"),
  ];
  it("lọc theo cửa sổ tuần", () => {
    expect(filterPlans(plans, { weekFrom: 12, weekTo: 13 }).map((p) => p.id).sort()).toEqual(["a", "b", "c", "d", "e", "g"]);
    expect(filterPlans(plans, { weekFrom: 13, weekTo: 13, subjectId: "tieng-viet" }).map((p) => p.id).sort()).toEqual(["c", "d"]);
  });
  it("lọc theo trạng thái và lớp", () => {
    expect(filterPlans(plans, { status: "taught" }).map((p) => p.id)).toEqual(["b"]);
    expect(filterPlans(plans, { classId: "5b" }).map((p) => p.id)).toEqual(["g"]);
    expect(filterPlans(plans, {})).toHaveLength(plans.length);
  });
  it("nhóm theo tuần (mới lên trước); trong tuần: Toán, Tiếng Việt (đúng thứ tự bài), Mĩ thuật, môn khác", () => {
    const groups = groupByWeek(filterPlans(plans, { weekFrom: 12, weekTo: 13 }));
    expect(groups.map((g) => g.week)).toEqual([13, 12]);
    expect(groups[0].plans.map((p) => p.id)).toEqual(["b", "d", "c", "e", "g"]);
  });
  it("comparePlans ổn định với bài tự nhập", () => {
    const a = createLessonPlan({ classId: "5b", subjectId: "khoa-hoc", week: 1, title: "B", periodMinutes: PM }, NOW, "x");
    const b = createLessonPlan({ classId: "5b", subjectId: "khoa-hoc", week: 1, title: "A", periodMinutes: PM }, NOW, "y");
    expect(comparePlans(a, b)).toBeGreaterThan(0);
  });
});

describe("Gợi ý soạn trước và tiến độ", () => {
  it("gợi ý tuần 14 theo SGK; bài đã có giáo án thì không gợi ý lại", () => {
    const none = suggestionsForWeek([], "5a", 14);
    expect(none.map((s) => s.lesson.id)).toEqual(["toan5-b27", "tv5-t1-b25", "tv5-t1-b26", "mt5-cd4-th"]);
    const have = [plan({ week: 14, lessonId: "toan5-b27" }, "z")];
    expect(suggestionsForWeek(have, "5a", 14).map((s) => s.lesson.id)).not.toContain("toan5-b27");
    expect(suggestionsForWeek(have, "5b", 14).map((s) => s.lesson.id)).toContain("toan5-b27");
    expect(suggestionsForWeek([], "5a", 0)).toEqual([]);
    expect(suggestionsForWeek([], "5a", 36)).toEqual([]);
  });

  it("tiến độ chỉ tính bài đã dạy của đúng lớp; mỗi bài một lần dù có nhiều giáo án", () => {
    const taught = markTaught(plan({}, "t1"), NOW);
    const dup = markTaught(plan({}, "t2"), NOW); // cùng bài, trùng
    const draft = plan({ lessonId: "toan5-b25", week: 12 }, "t3");
    const otherClass = markTaught(plan({ classId: "5b" }, "t4"), NOW);
    const manual = markTaught(createLessonPlan({ classId: "5a", subjectId: "khoa-hoc", week: 1, title: "x", periodMinutes: PM }, NOW, "t5"), NOW);
    const pr = programProgress([taught, dup, draft, otherClass, manual], "5a");
    expect(pr.bySubject.find((s) => s.subjectId === "toan")).toMatchObject({ done: 1, total: 75 });
    expect(pr.done).toBe(1);
    expect(pr.total).toBe(75 + 66 + 32);
    expect(pr.percent).toBe(1);
    expect(programProgress([], "5a")).toMatchObject({ done: 0, percent: 0 });
  });
});

describe("Gắn vào tiết trong thời khoá biểu", () => {
  const schedule: ScheduleSlot[] = [
    { id: "s1", classId: "5a", weekday: 1, period: 3, subjectId: "toan", fromWeek: 1 },
    { id: "s2", classId: "5a", weekday: 2, period: 1, subjectId: "toan", fromWeek: 1 },
    { id: "s3", classId: "5a", weekday: 3, period: 1, subjectId: "toan", fromWeek: 1 },
    { id: "s4", classId: "5a", weekday: 3, period: 2, subjectId: "tieng-viet", fromWeek: 1 },
    { id: "s5", classId: "5b", weekday: 3, period: 3, subjectId: "toan", fromWeek: 1 },
  ];

  it("chỉ gợi ý tiết cùng lớp + cùng môn, theo thứ tự trong tuần", () => {
    const p = plan({ periodCount: 2 });
    expect(availableSlots(schedule, [p], p, 0).map((s) => s.id)).toEqual(["s1", "s2", "s3"]);
  });

  it("tiết đã gắn cho tiết khác (cùng bài hoặc bài khác, cùng tuần) không gợi ý nữa, trừ chính nó", () => {
    let p = plan({ periodCount: 2 });
    p = updatePeriod(p, 0, { slot: { weekday: 1, period: 3 } });
    let q = plan({ lessonId: "toan5-b25", week: 13 }, "lp-other");
    q = updatePeriod(q, 0, { slot: { weekday: 2, period: 1 } });
    expect(availableSlots(schedule, [p, q], p, 1).map((s) => s.id)).toEqual(["s3"]);
    expect(availableSlots(schedule, [p, q], p, 0).map((s) => s.id)).toEqual(["s1", "s3"]); // s1 là của chính tiết 1
  });

  it("tiết đã gắn ở TUẦN KHÁC không chiếm chỗ", () => {
    let other = plan({ week: 14, lessonId: "toan5-b27" }, "lp-w14");
    other = updatePeriod(other, 0, { slot: { weekday: 1, period: 3 } });
    const p = plan();
    expect(availableSlots(schedule, [other, p], p, 0).map((s) => s.id)).toContain("s1");
  });

  it("slotsSummary: 'T2 t3 · T3 t1'", () => {
    let p = plan({ periodCount: 3 });
    p = updatePeriod(p, 0, { slot: { weekday: 1, period: 3 } });
    p = updatePeriod(p, 2, { slot: { weekday: 2, period: 1 } });
    expect(slotsSummary(p)).toBe("T2 t3 · T3 t1");
    expect(slotsSummary(plan())).toBe("");
  });

  it("nhắc 'Đánh dấu đã dạy' chỉ khi mọi tiết đã gắn đã kết thúc và giáo án còn là nháp", () => {
    const times = ["07:30", "08:10", "09:00", "09:40", "14:00", "14:40", "15:20"];
    let p = plan({ periodCount: 2 });
    p = updatePeriod(p, 0, { slot: { weekday: 1, period: 3 } }); // T2 30/11 09:00–09:35
    p = updatePeriod(p, 1, { slot: { weekday: 3, period: 1 } }); // T4 02/12 07:30–08:05
    const at = (d: number, h: number, m: number) => new Date(2026, 10, d, h, m);
    expect(pastAttachedSlot(p, "2026-09-07", times, 35, at(30, 12, 0))).toBeNull(); // tiết T4 chưa tới
    expect(pastAttachedSlot(p, "2026-09-07", times, 35, new Date(2026, 11, 2, 8, 0))).toBeNull(); // T4 đang diễn ra
    expect(pastAttachedSlot(p, "2026-09-07", times, 35, new Date(2026, 11, 2, 8, 5))).toMatchObject({ date: "2026-12-02" });
    expect(pastAttachedSlot(markTaught(p, NOW), "2026-09-07", times, 35, new Date(2026, 11, 20))).toBeNull();
    expect(pastAttachedSlot(plan(), "2026-09-07", times, 35, new Date(2026, 11, 20))).toBeNull(); // chưa gắn tiết nào
  });
});

describe("Bản in", () => {
  it("phạm vi: một tiết / cả bài / cả tuần của lớp", () => {
    const a = plan({ periodCount: 3 }, "pa");
    const b = plan({ subjectId: "tieng-viet", lessonId: "tv5-t1-b23" }, "pb");
    const other = plan({ week: 14, lessonId: "toan5-b27" }, "pc");
    const otherClass = plan({ classId: "5b" }, "pd");
    const all = [other, otherClass, b, a];
    expect(printPages(all, a, 1, "period").map((p) => [p.plan.id, p.periodIndex])).toEqual([["pa", 1]]);
    expect(printPages(all, a, 0, "lesson")).toHaveLength(3);
    expect(printPages(all, a, 0, "week").map((p) => `${p.plan.id}:${p.periodIndex}`)).toEqual(["pa:0", "pa:1", "pa:2", "pb:0"]);
  });
});

describe("Dữ liệu mẫu giáo án", () => {
  const data = buildSampleData(NOW);

  it("mỗi tiết đã gắn trỏ tới một tiết có thật trong thời khoá biểu của lớp và môn đó, không trùng", () => {
    const seen = new Set<string>();
    for (const p of data.lessonPlans) {
      for (const per of p.periods) {
        if (!per.slot) continue;
        const key = `${p.classId}-${p.week}-${per.slot.weekday}-${per.slot.period}`;
        expect(seen.has(key)).toBe(false);
        seen.add(key);
        expect(data.schedule.some((s) => s.classId === p.classId && s.subjectId === p.subjectId && s.weekday === per.slot!.weekday && s.period === per.slot!.period)).toBe(true);
      }
    }
  });

  it("tuần này là nháp, tuần trước và cũ hơn là đã dạy; tiến độ khớp con số ước tính ở thẻ lớp", () => {
    const w13 = data.lessonPlans.filter((p) => p.classId === "5a" && p.week === 13);
    expect(w13.length).toBeGreaterThan(0);
    expect(w13.every((p) => p.status === "draft")).toBe(true);
    expect(data.lessonPlans.filter((p) => p.classId === "5a" && p.week < 13).every((p) => p.status === "taught")).toBe(true);
    const real = programProgress(data.lessonPlans, "5a");
    const estimate = curriculumProgress(13);
    expect(real.done).toBe(estimate.done);
    expect(real.total).toBe(estimate.total);
  });

  it("có đúng bài mẫu tuần 13: Toán bài 26 (4 tiết tính theo thời khoá biểu) và Mĩ thuật", () => {
    const toan = data.lessonPlans.find((p) => p.lessonId === "toan5-b26")!;
    expect(toan.title).toBe("Bài 26. Hình thang. Diện tích hình thang");
    expect(toan.periods.length).toBe(5); // Toán có 5 tiết/tuần trong thời khoá biểu mẫu, chỉ 1 bài trong tuần 13
    expect(data.lessonPlans.some((p) => p.lessonId === "mt5-cd4-qs")).toBe(true);
    expect(data.lessonPlans.some((p) => p.classId === "5b" && !p.lessonId)).toBe(true);
  });

  it("mã giáo án mẫu không trùng; trước tuần 1 thì không có giáo án mẫu", () => {
    expect(new Set(data.lessonPlans.map((p) => p.id)).size).toBe(data.lessonPlans.length);
    expect(buildSampleData(new Date(2026, 7, 1)).lessonPlans).toEqual([]);
    expect(buildSamplePlans(NOW, 0, [], PM).length).toBe(0);
  });
});
