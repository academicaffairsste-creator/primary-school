import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { createLessonPlan } from "../lesson-plans";
import { applyChange, changeOccurrence, entriesForWeek, slotIdGenerator } from "../schedule";
import { createBackup, validateBackup } from "./backup";
import { SproutDB } from "./dexie-db";
import { DexieRepository } from "./repository";
import { buildSampleData } from "./seed";

const NOW = new Date(2026, 11, 2, 9, 15);
let names: string[] = [];
let counter = 0;
const newName = () => {
  const n = `sprout-m6-${++counter}`;
  names.push(n);
  return n;
};
afterEach(async () => {
  await Promise.all(names.map((n) => Dexie.delete(n)));
  names = [];
});

describe("Lịch dạy: dữ liệu và sao lưu (M6)", () => {
  it("nâng cấp DB phiên bản 4 lên 5: tiết cũ có fromWeek = 1 và giữ nguyên dữ liệu khác", async () => {
    const name = newName();
    const old = new Dexie(name);
    old.version(1).stores({ meta: "key", teacher: "id", settings: "key", classes: "id, grade", students: "id, classId, order", attendance: "id, classId, date, [classId+date]", schedule: "id, classId, weekday", comments: "id, studentId, date" });
    old.version(2).stores({ lessonPlans: "id, classId, week, subjectId" });
    old.version(3).stores({ homeroomNotes: "id, classId, date" });
    old.version(4).stores({ results: "id, classId, studentId, periodId", exemptions: "id, classId, studentId" });
    await old.table("classes").put({ id: "5z", name: "5Z", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    await old.table("schedule").bulkPut([
      { id: "a", classId: "5z", weekday: 1, period: 1, subjectId: "toan" },
      { id: "b", classId: "5z", weekday: 2, period: 1, subjectId: "tieng-viet", note: "x" },
    ]);
    old.close();

    const repo = new DexieRepository(new SproutDB(name));
    const data = await repo.loadAll();
    expect(data.classes.map((c) => c.id)).toEqual(["5z"]);
    expect(data.schedule.map((s) => [s.id, s.fromWeek, s.toWeek])).toEqual([["a", 1, undefined], ["b", 1, undefined]]);
    expect(data.schedule[1].note).toBe("x");
    expect(entriesForWeek(data.schedule, 20)).toHaveLength(2);
  });

  it("applyScheduleChange ghi lịch + giáo án trong một giao dịch; lớp không tồn tại → không ghi gì", async () => {
    const repo = new DexieRepository(new SproutDB(newName()));
    await repo.ensureSeeded(NOW);
    const before = await repo.loadAll();
    const entry = before.schedule.find((s) => s.id === "5a-t3-p1")!;
    const ch = changeOccurrence(entry, 14, "week", { subjectId: "tieng-viet", classId: "5a" }, slotIdGenerator(NOW));
    const plan = createLessonPlan({ classId: "5a", subjectId: "tieng-viet", week: 14, title: "Bài thử", periodMinutes: 35 }, NOW, "lp-thu");
    await repo.applyScheduleChange(ch, [plan]);
    const after = await repo.loadAll();
    expect(entriesForWeek(after.schedule, 14).find((s) => s.weekday === 3 && s.period === 1)?.subjectId).toBe("tieng-viet");
    expect(entriesForWeek(after.schedule, 15).find((s) => s.weekday === 3 && s.period === 1)?.subjectId).toBe("toan");
    expect(after.lessonPlans.some((p) => p.id === "lp-thu")).toBe(true);

    await expect(
      repo.applyScheduleChange({ put: [{ id: "bad", classId: "9z", weekday: 1, period: 1, subjectId: "toan", fromWeek: 1 }], remove: ["5a-t1-p1"] }, [{ ...plan, id: "lp-khong-ghi" }]),
    ).rejects.toThrow();
    const again = await repo.loadAll();
    expect(again.schedule.some((s) => s.id === "5a-t1-p1")).toBe(true);
    expect(again.lessonPlans.some((p) => p.id === "lp-khong-ghi")).toBe(false);
  });

  it("sao lưu → khôi phục giữ tiết lặp, tiết một tuần và tiết không thuộc lớp", async () => {
    const repo = new DexieRepository(new SproutDB(newName()));
    await repo.ensureSeeded(NOW);
    const data = await repo.loadAll();
    expect(data.schedule.some((s) => !s.classId)).toBe(true); // họp tổ chuyên môn mẫu
    const text = JSON.stringify(createBackup(data, NOW));
    const v = validateBackup(JSON.parse(text));
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    const other = new DexieRepository(new SproutDB(newName()));
    await other.ensureSeeded(NOW);
    await other.restoreBackup(v.backup);
    expect((await other.loadAll()).schedule).toEqual(data.schedule);
  });

  it("file sao lưu cũ (tiết chưa có fromWeek) vẫn khôi phục được, coi như lặp từ tuần 1", async () => {
    const file = JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));
    file.schemaVersion = 4;
    file.data.meta.schemaVersion = 4;
    for (const s of file.data.schedule) delete s.fromWeek;
    const v = validateBackup(file);
    expect(v.ok).toBe(true);
    if (!v.ok) return;
    expect(v.backup.data.schedule.every((s) => s.fromWeek === 1)).toBe(true);
    const repo = new DexieRepository(new SproutDB(newName()));
    await repo.restoreBackup(v.backup);
    expect(entriesForWeek((await repo.loadAll()).schedule, 30).length).toBeGreaterThan(20);
  });

  it("file sao lưu sai lịch bị từ chối: tuần sai, lớp không tồn tại", () => {
    const mk = (mut: (s: Record<string, unknown>) => void) => {
      const f = JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));
      mut(f.data.schedule[0]);
      return validateBackup(f);
    };
    expect(mk((s) => (s.fromWeek = 0)).ok).toBe(false);
    expect(mk((s) => ((s.fromWeek = 5), (s.toWeek = 4))).ok).toBe(false);
    expect(mk((s) => (s.classId = "9z")).ok).toBe(false);
    expect(mk((s) => delete s.classId).ok).toBe(true); // họp, việc khác không cần lớp
  });

  it("dữ liệu mẫu: giáo án mẫu gắn vào tiết có thật trong lịch tuần đó", () => {
    const data = buildSampleData(new Date(2026, 11, 23, 9, 0));
    const week = 16;
    for (const p of data.lessonPlans.filter((x) => x.week === week)) {
      for (const per of p.periods) {
        if (!per.slot) continue;
        const hit = entriesForWeek(data.schedule, week).find((s) => s.weekday === per.slot!.weekday && s.period === per.slot!.period);
        expect(hit?.classId, p.id).toBe(p.classId);
        expect(hit?.subjectId, p.id).toBe(p.subjectId);
      }
    }
    expect(applyChange(data.schedule, { put: [], remove: [] })).toHaveLength(data.schedule.length);
  });
});
