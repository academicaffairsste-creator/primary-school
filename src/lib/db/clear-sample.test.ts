import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { clearSampleNotes, planClearSample } from "./clear-sample";
import { SproutDB } from "./dexie-db";
import { DexieRepository } from "./repository";

const NOW = new Date(2026, 11, 2, 9, 15);
let dbs: SproutDB[] = [];
let counter = 0;

async function seededRepo() {
  const db = new SproutDB(`sprout-clear-${++counter}`);
  dbs.push(db);
  const repo = new DexieRepository(db);
  await repo.ensureSeeded(NOW);
  return { repo, db };
}
afterEach(async () => {
  await Promise.all(dbs.map((d) => d.delete()));
  dbs = [];
});

describe("Xoá dữ liệu mẫu chỉ xoá bản ghi mẫu (QA S-01)", () => {
  it("lớp thật + học sinh thật + điểm danh/giáo án thật còn nguyên sau khi xoá mẫu", async () => {
    const { repo, db } = await seededRepo();
    const cls = await repo.addClass({ name: "5D", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    const st = await repo.addStudent(cls.id, { familyName: "Lê", middleName: "Thu", givenName: "An", gender: "nu", group: 1 });
    await repo.saveAttendance(cls.id, "2026-12-01", { [st.id]: "P" }, { [st.id]: "Ốm" }, NOW);
    await repo.addComment(st.id, "2026-12-01", "Em học tốt.", NOW);

    await repo.clearSampleData();

    const data = await repo.loadAll();
    expect(data.classes.map((c) => c.id)).toEqual([cls.id]);
    expect(data.students.map((s) => s.id)).toEqual([st.id]);
    expect(data.attendance.map((a) => a.classId)).toEqual([cls.id]);
    expect(data.comments.map((c) => c.studentId)).toEqual([st.id]);
    expect(data.meta?.isSample).toBe(false);
    // dữ liệu mẫu đã sạch
    expect(await db.schedule.count()).toBe(0);
    expect(data.lessonPlans).toHaveLength(0);
    expect(data.resources).toHaveLength(0);
    expect(data.assignments).toHaveLength(0);
    expect(data.homeroomNotes).toHaveLength(0);
    expect(data.results).toHaveLength(0);
    expect(data.teacher?.homeroomClassId).toBeUndefined();
  });

  it("chỉ có dữ liệu mẫu → sạch hoàn toàn", async () => {
    const { repo } = await seededRepo();
    await repo.clearSampleData();
    const d = await repo.loadAll();
    expect(d.classes).toHaveLength(0);
    expect(d.students).toHaveLength(0);
    expect(d.attendance).toHaveLength(0);
    expect(d.comments).toHaveLength(0);
    expect(d.schedule).toHaveLength(0);
  });

  it("dữ liệu mẫu cũ (chưa có cờ ở điểm danh/lịch/nhận xét) vẫn được xoá theo lớp/học sinh mẫu, lớp thật không bị đụng", async () => {
    const { repo, db } = await seededRepo();
    // mô phỏng dữ liệu mẫu tạo từ bản cũ: bỏ cờ ở 3 bảng
    for (const t of [db.attendance, db.schedule, db.comments] as unknown as { toCollection(): { modify(f: (r: { isSample?: boolean }) => void): Promise<number> } }[]) {
      await t.toCollection().modify((r) => {
        delete r.isSample;
      });
    }
    const cls = await repo.addClass({ name: "5D", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    await repo.clearSampleData();
    const d = await repo.loadAll();
    expect(d.classes.map((c) => c.id)).toEqual([cls.id]);
    expect(d.attendance).toHaveLength(0);
    expect(d.comments).toHaveLength(0);
    expect(d.schedule).toHaveLength(0);
  });

  it("lớp mẫu đã có học sinh thật thì được giữ lại cùng học sinh thật (bỏ cờ mẫu)", async () => {
    const { repo } = await seededRepo();
    const st = await repo.addStudent("5b", { familyName: "Võ", middleName: "Minh", givenName: "Tâm", gender: "nam", group: 2 });
    await repo.clearSampleData();
    const d = await repo.loadAll();
    expect(d.classes.map((c) => c.id)).toEqual(["5b"]);
    expect(d.classes[0].isSample).toBe(false);
    expect(d.students.map((s) => s.id)).toEqual([st.id]);
  });
});

describe("Báo trước khi xoá dữ liệu mẫu (QA N2-02)", () => {
  const iso = NOW.toISOString();
  it("chưa nhập gì thêm: không có gì phải báo", async () => {
    const { repo } = await seededRepo();
    expect(clearSampleNotes(planClearSample(await repo.loadAll()).report)).toEqual({ kept: [], lost: [] });
  });

  it("đã giao trắc nghiệm cho lớp mẫu: nói rõ lớp, lần giao được giữ và số bài làm bị xoá; đúng với kết quả thật", async () => {
    const { repo } = await seededRepo();
    await repo.saveQuizAssignment({ id: "gb-1", classId: "5a", sourceKind: "quiz", sourceId: "qz-1", title: "Ôn phân số", subjectId: "toan", practiceOnly: false, questionIds: ["a"], assignedAt: "2026-12-01", createdAt: iso, updatedAt: iso });
    await repo.saveQuizAttempt({ id: "gb-1_5a-001", assignmentId: "gb-1", classId: "5a", studentId: "5a-001", answers: {}, correct: 0, total: 1, submittedAt: iso });
    await repo.saveAttendance("5b", "2026-12-01", {}, {}, NOW);
    const { next, report } = planClearSample(await repo.loadAll());
    const notes = clearSampleNotes(report);
    expect(notes.kept).toEqual(["Lớp 5A được giữ lại cùng 1 lần giao trắc nghiệm. Lớp này sẽ không còn học sinh nào."]);
    expect(notes.lost).toEqual([
      "Trắc nghiệm “Ôn phân số” (lớp 5A) vẫn còn, nhưng 1 bài làm của học sinh mẫu bị xoá và lớp còn 0 em.",
      "Phần nhập cho học sinh hoặc lớp mẫu sẽ mất theo: 1 buổi điểm danh.",
    ]);
    await repo.clearSampleData();
    const d = await repo.loadAll();
    expect(d.classes).toEqual(next.classes);
    expect(d.quizAssignments).toEqual(next.quizAssignments);
    expect(d.quizAttempts).toEqual([]);
  });

  it("chỉ nhập thử cho học sinh mẫu: không để lại lớp rỗng, có báo trước", async () => {
    const { repo } = await seededRepo();
    const st = (await repo.loadAll()).students.find((s) => s.classId === "5a" && !s.leftAt)!;
    await repo.setExemption("5a", st.id, "tin-hoc", true, NOW);
    expect(clearSampleNotes(planClearSample(await repo.loadAll()).report)).toEqual({ kept: [], lost: ["Phần nhập cho học sinh hoặc lớp mẫu sẽ mất theo: 1 lần miễn môn."] });
    await repo.clearSampleData();
    expect((await repo.loadAll()).classes).toEqual([]);
  });
});
