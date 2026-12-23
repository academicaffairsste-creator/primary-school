import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { createLessonPlan, markTaught } from "../lesson-plans";
import { SproutDB } from "./dexie-db";
import { DexieRepository } from "./repository";

const NOW = new Date(2026, 11, 2, 9, 15);
let names: string[] = [];
let counter = 0;
const newName = () => {
  const n = `sprout-m3-${++counter}`;
  names.push(n);
  return n;
};
afterEach(async () => {
  await Promise.all(names.map((n) => Dexie.delete(n)));
  names = [];
});

describe("Repository M3: giáo án", () => {
  it("lưu, ghi đè, đọc lại và xoá giáo án", async () => {
    const repo = new DexieRepository(new SproutDB(newName()));
    await repo.ensureSeeded(NOW);
    const before = (await repo.loadAll()).lessonPlans.length;
    const p = createLessonPlan({ classId: "5a", subjectId: "toan", week: 14, lessonId: "toan5-b27", periodMinutes: 35 }, NOW, "lp-moi");
    await repo.saveLessonPlan(p);
    expect((await repo.loadAll()).lessonPlans).toHaveLength(before + 1);
    await repo.saveLessonPlan(markTaught({ ...p, title: "Đã sửa tên" }, NOW));
    const got = (await repo.loadAll()).lessonPlans.find((x) => x.id === "lp-moi")!;
    expect(got).toMatchObject({ title: "Đã sửa tên", status: "taught" });
    await repo.deleteLessonPlan("lp-moi");
    expect((await repo.loadAll()).lessonPlans).toHaveLength(before);
  });

  it("nâng cấp DB phiên bản 1 lên 2: giữ nguyên dữ liệu cũ, bảng giáo án rỗng, ghi giáo án được", async () => {
    const name = newName();
    // Máy đã dùng app ở M1/M2: DB phiên bản 1 chưa có bảng giáo án
    const old = new Dexie(name);
    old.version(1).stores({
      meta: "key",
      teacher: "id",
      settings: "key",
      classes: "id, grade",
      students: "id, classId, order",
      attendance: "id, classId, date, [classId+date]",
      schedule: "id, classId, weekday",
      comments: "id, studentId, date",
    });
    await old.table("classes").put({ id: "5z", name: "5Z", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    await old.table("meta").put({ key: "app", schemaVersion: 1, isSample: false, createdAt: NOW.toISOString() });
    old.close();

    const repo = new DexieRepository(new SproutDB(name));
    const data = await repo.loadAll();
    expect(data.classes.map((c) => c.id)).toEqual(["5z"]);
    expect(data.lessonPlans).toEqual([]);
    // Máy này không bị nạp đè dữ liệu mẫu
    expect(await repo.ensureSeeded(NOW)).toBe(false);
    await repo.saveLessonPlan(createLessonPlan({ classId: "5z", subjectId: "toan", week: 1, lessonId: "toan5-b1", periodMinutes: 35 }, NOW, "lp-1"));
    expect((await repo.loadAll()).lessonPlans).toHaveLength(1);
  });
});
