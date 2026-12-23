import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { activeStudents, classSize } from "../classroom";
import { SproutDB } from "./dexie-db";
import { DexieRepository } from "./repository";

const NOW = new Date(2026, 11, 2, 9, 15);
let dbs: SproutDB[] = [];
let counter = 0;

async function seededRepo() {
  const db = new SproutDB(`sprout-m2-${++counter}`);
  dbs.push(db);
  const repo = new DexieRepository(db);
  await repo.ensureSeeded(NOW);
  return repo;
}
afterEach(async () => {
  await Promise.all(dbs.map((d) => d.delete()));
  dbs = [];
});

describe("Repository M2: học sinh", () => {
  it("thêm học sinh: sinh mã/STT, vượt 35 vẫn thêm được (chỉ cảnh báo ở giao diện)", async () => {
    const repo = await seededRepo();
    const s = await repo.addStudent("5a", { familyName: "Trương", middleName: "Bảo", givenName: "Long", gender: "nam", group: 4, transferredIn: true, joinedAt: "2026-12-02", fromSchool: "Trường A" });
    expect(s).toMatchObject({ id: "5a-037", code: "5A-037", order: 37, classId: "5a", tags: [], flagged: false });
    const data = await repo.loadAll();
    expect(classSize(data, "5a")).toMatchObject({ count: 36, over: true });
  });

  it("sửa và gắn cờ", async () => {
    const repo = await seededRepo();
    await repo.updateStudent("5a-002", { flagged: true, tags: ["Tích cực"] });
    const s = (await repo.loadAll()).students.find((x) => x.id === "5a-002")!;
    expect(s).toMatchObject({ flagged: true, tags: ["Tích cực"], givenName: "Ngọc" });
    await expect(repo.updateStudent("không-có", {})).rejects.toThrow();
  });

  it("chuyển đi giữ nguyên hồ sơ + điểm danh + nhận xét; hoàn tác trả lại", async () => {
    const repo = await seededRepo();
    const before = await repo.loadAll();
    await repo.transferOutStudent("5a-001", { date: "2026-12-02", toSchool: "Trường Hoa Sen" });
    const mid = await repo.loadAll();
    expect(activeStudents(mid, "5a")).toHaveLength(34);
    expect(mid.students.find((x) => x.id === "5a-001")).toMatchObject({ leftAt: "2026-12-02", toSchool: "Trường Hoa Sen" });
    expect(mid.comments).toEqual(before.comments);
    expect(mid.attendance).toEqual(before.attendance);
    await repo.undoTransferOut("5a-001");
    expect((await repo.loadAll()).students).toEqual(before.students);
  });

  it("xoá (nhập nhầm) bỏ cả nhận xét + dấu điểm danh; hoàn tác khôi phục đủ", async () => {
    const repo = await seededRepo();
    const before = await repo.loadAll();
    const snap = await repo.deleteStudent("5a-004");
    const after = await repo.loadAll();
    expect(after.students.some((x) => x.id === "5a-004")).toBe(false);
    expect(after.comments.some((c) => c.studentId === "5a-004")).toBe(false);
    expect(after.attendance.some((a) => "5a-004" in a.records)).toBe(false);
    expect(snap.comments.length).toBeGreaterThan(0);
    expect(snap.marks.length).toBeGreaterThan(0);
    await repo.restoreStudent(snap);
    const restored = await repo.loadAll();
    expect(restored.students).toEqual(before.students);
    expect(restored.comments).toEqual(before.comments);
    expect(restored.attendance.map((a) => a.records)).toEqual(before.attendance.map((a) => a.records));
    expect(restored.attendance.map((a) => a.reasons ?? {})).toEqual(before.attendance.map((a) => a.reasons ?? {}));
  });
});

describe("Repository M2: điểm danh, nhận xét, lớp", () => {
  it("lưu điểm danh ghi đè bản cùng lớp+ngày, không thêm bản thứ hai", async () => {
    const repo = await seededRepo();
    const n = (await repo.loadAll()).attendance.length;
    await repo.saveAttendance("5a", "2026-12-02", { "5a-010": "M" }, {}, NOW);
    const data = await repo.loadAll();
    expect(data.attendance).toHaveLength(n);
    const rec = data.attendance.find((a) => a.id === "5a_2026-12-02")!;
    expect(rec.records).toEqual({ "5a-010": "M" });
    expect(rec.savedAt).toBe(NOW.toISOString());
  });

  it("lưu điểm danh cho ngày mới tạo bản ghi mới", async () => {
    const repo = await seededRepo();
    const n = (await repo.loadAll()).attendance.length;
    await repo.saveAttendance("5a", "2026-12-03", { "5a-001": "K" }, { }, NOW);
    expect((await repo.loadAll()).attendance).toHaveLength(n + 1);
  });

  it("thêm nhận xét", async () => {
    const repo = await seededRepo();
    const c = await repo.addComment("5a-001", "2026-12-02", "  Đọc to hơn.  ", NOW);
    expect(c.text).toBe("Đọc to hơn.");
    expect((await repo.loadAll()).comments.some((x) => x.id === c.id)).toBe(true);
  });

  it("thêm lớp: id không trùng; lớp chủ nhiệm đầu tiên được gán cho GV", async () => {
    const repo = await seededRepo();
    const a = await repo.addClass({ name: "5D", grade: 5, schoolYear: "2026-2027", role: "subject", subjectId: "khoa-hoc" });
    const b = await repo.addClass({ name: "5D", grade: 5, schoolYear: "2027-2028", role: "subject" });
    expect(a.id).toBe("5d");
    expect(b.id).toBe("5d-2");
    const data = await repo.loadAll();
    expect(data.classes).toHaveLength(5);
    expect(data.teacher?.homeroomClassId).toBe("5a");
  });
});
