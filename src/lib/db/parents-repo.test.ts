import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { createBackup, parseBackupText, validateBackup } from "./backup";
import { SproutDB, TABLE_NAMES } from "./dexie-db";
import { DexieRepository } from "./repository";
import { buildSampleData } from "./seed";
import type { ParentContactRecord } from "./types";

const NOW = new Date(2026, 11, 25, 9, 0);
const iso = NOW.toISOString();
let names: string[] = [];
let counter = 0;
const newName = () => {
  const n = `sprout-parents-${++counter}`;
  names.push(n);
  return n;
};
afterEach(async () => {
  await Promise.all(names.map((n) => Dexie.delete(n)));
  names = [];
});
const freshRepo = () => new DexieRepository(new SproutDB(newName()));
async function seeded() {
  const repo = freshRepo();
  await repo.ensureSeeded(NOW);
  return repo;
}
const contact = (id: string, studentId: string, o: Partial<ParentContactRecord> = {}): ParentContactRecord => ({ id, classId: "5a", studentId, date: "2026-12-20", method: "call", text: "Trao đổi về giờ đón em.", createdAt: iso, updatedAt: iso, ...o });

const V9_STORES = {
  meta: "key", teacher: "id", settings: "key", classes: "id, grade", students: "id, classId, order", attendance: "id, classId, date, [classId+date]",
  schedule: "id, classId, weekday, fromWeek", comments: "id, studentId, date", lessonPlans: "id, classId, week, subjectId", homeroomNotes: "id, classId, date",
  results: "id, classId, studentId, periodId", exemptions: "id, classId, studentId", resources: "id, subjectId, kind, week",
  assignments: "id, classId, status, dueDate, lessonPlanId, resourceId", submissions: "id, assignmentId, studentId, classId", resourceFiles: "id",
  quizzes: "id, subjectId", quizAssignments: "id, classId, sourceId", quizAttempts: "id, assignmentId, studentId, classId",
};

describe("Dexie 9 → 10", () => {
  it("giữ nguyên TOÀN BỘ dữ liệu cũ ở mọi bảng, bảng mới rỗng, không nạp đè dữ liệu mẫu", async () => {
    const name = newName();
    const old = new Dexie(name);
    old.version(9).stores(V9_STORES);
    const sample = buildSampleData(NOW) as unknown as Record<string, unknown>;
    const before: Record<string, unknown[]> = {};
    for (const t of Object.keys(V9_STORES)) {
      const v = sample[t];
      const rows = t === "resourceFiles" ? [{ id: "f1", name: "a.pdf", mime: "application/pdf", size: 3, data: new Uint8Array([1, 2, 3]).buffer }] : Array.isArray(v) ? v : [v];
      await old.table(t).bulkPut(rows);
      before[t] = await old.table(t).toArray();
    }
    old.close();

    const db = new SproutDB(name);
    const repo = new DexieRepository(db);
    expect(await repo.ensureSeeded(NOW)).toBe(false);
    expect(db.verno).toBe(10);
    for (const t of Object.keys(V9_STORES)) expect(await db.table(t).toArray(), t).toEqual(before[t]);
    expect((await repo.loadAll()).parentContacts).toEqual([]);
    await repo.saveParentContact(contact("tl-1", "5a-001"));
    expect((await repo.loadAll()).parentContacts).toHaveLength(1);
    db.close();
  });
});

describe("Ghi, sửa, xoá, hoàn tác", () => {
  it("lưu lấy lớp theo em, bỏ khoảng trắng thừa; sai thì từ chối và không ghi", async () => {
    const repo = await seeded();
    const n = (await repo.loadAll()).parentContacts.length;
    const saved = await repo.saveParentContact(contact("tl-1", "5b-001", { classId: "5a", text: "  abc  " }));
    expect(saved).toMatchObject({ classId: "5b", text: "abc" });
    await expect(repo.saveParentContact(contact("x1", "khong-co"))).rejects.toThrow();
    await expect(repo.saveParentContact(contact("x2", "5a-001", { text: "  " }))).rejects.toThrow();
    await expect(repo.saveParentContact(contact("x3", "5a-001", { date: "2026-02-31" }))).rejects.toThrow();
    await expect(repo.saveParentContact(contact("x4", "5a-001", { method: "sms" as never }))).rejects.toThrow();
    await expect(repo.saveParentContact(contact("x5", "5a-001", { followUp: { dueDate: "mai" } }))).rejects.toThrow();
    expect((await repo.loadAll()).parentContacts).toHaveLength(n + 1);
  });

  it("xoá rồi hoàn tác trả lại đúng bản ghi", async () => {
    const repo = await seeded();
    const c = await repo.saveParentContact(contact("tl-1", "5a-001", { followUp: { dueDate: "2026-12-30" } }));
    const before = (await repo.loadAll()).parentContacts;
    const gone = await repo.deleteParentContact("tl-1");
    expect(gone).toEqual(c);
    expect((await repo.loadAll()).parentContacts.some((x) => x.id === "tl-1")).toBe(false);
    await repo.saveParentContact(gone!);
    expect((await repo.loadAll()).parentContacts).toEqual(before);
    expect(await repo.deleteParentContact("khong-co")).toBeUndefined();
  });

  it("chuyển đi giữ lịch sử trao đổi", async () => {
    const repo = await seeded();
    await repo.saveParentContact(contact("tl-1", "5a-002"));
    await repo.transferOutStudent("5a-002", { date: "2026-12-21" });
    expect((await repo.loadAll()).parentContacts.some((x) => x.id === "tl-1")).toBe(true);
  });
});

describe("Xoá dây chuyền", () => {
  it("xoá học sinh xoá luôn trao đổi của em, không đụng em khác; hoàn tác trả lại đủ", async () => {
    const repo = await seeded();
    await repo.saveParentContact(contact("tl-1", "5a-001"));
    await repo.saveParentContact(contact("tl-2", "5a-002"));
    const before = await repo.loadAll();
    const snap = await repo.deleteStudent("5a-001");
    const mid = (await repo.loadAll()).parentContacts;
    expect(mid.some((c) => c.studentId === "5a-001")).toBe(false);
    expect(mid.some((c) => c.id === "tl-2")).toBe(true);
    await repo.restoreStudent(snap);
    expect((await repo.loadAll()).parentContacts).toEqual(before.parentContacts);
  });

  it("hoàn tác nhập danh sách bỏ luôn trao đổi của em vừa nhập (không để bản ghi mồ côi)", async () => {
    const repo = await seeded();
    const undo = await repo.importStudents("5a", { adds: [{ familyName: "Lê", middleName: "", givenName: "An" }], updates: [] });
    await repo.saveParentContact(contact("tl-1", undo.addedIds[0]));
    await repo.undoImport(undo);
    expect((await repo.loadAll()).parentContacts.some((c) => c.id === "tl-1")).toBe(false);
    expect(validateBackup(await repo.exportBackup(NOW)).ok).toBe(true);
  });

  it("xoá dữ liệu mẫu: chỉ còn mẫu thì sạch; trao đổi của em thật còn nguyên", async () => {
    const a = await seeded();
    await a.clearSampleData();
    expect(await a.loadAll()).toMatchObject({ classes: [], students: [], parentContacts: [] });

    const b = await seeded();
    const st = await b.addStudent("5a", { familyName: "Lê", middleName: "Thu", givenName: "An", gender: "nu" });
    await b.saveParentContact(contact("tl-1", st.id));
    await b.clearSampleData();
    const d = await b.loadAll();
    expect(d.students.map((s) => s.id)).toEqual([st.id]);
    expect(d.parentContacts.map((c) => c.id)).toEqual(["tl-1"]);
  });

  it("xoá dữ liệu mẫu: trao đổi giáo viên tự ghi cho em MẪU không bị mất, em và lớp được giữ và hết là mẫu", async () => {
    const repo = await seeded();
    await repo.saveParentContact(contact("tl-1", "5a-001"));
    await repo.clearSampleData();
    const d = await repo.loadAll();
    expect(d.classes).toMatchObject([{ id: "5a", isSample: false }]);
    expect(d.students).toMatchObject([{ id: "5a-001", isSample: false }]);
    expect(d.parentContacts.map((c) => c.id)).toEqual(["tl-1"]);
    expect(validateBackup(await repo.exportBackup(NOW)).ok).toBe(true);
  });

  it("nạp lại dữ liệu mẫu (xoá toàn bộ) không để sót bản ghi cũ", async () => {
    const repo = await seeded();
    await repo.saveParentContact(contact("tl-1", "5a-001"));
    await repo.resetToSample(NOW);
    expect((await repo.loadAll()).parentContacts).toEqual(buildSampleData(NOW).parentContacts);
  });
});

describe("Sao lưu và khôi phục", () => {
  it("bảng mới nằm trong danh sách bảng sao lưu; đi rồi về giữ nguyên từng trường", async () => {
    expect(TABLE_NAMES).toContain("parentContacts");
    const src = await seeded();
    await src.saveParentContact(contact("tl-1", "5a-003", { method: "other", text: "Dòng 1\nDòng 2 “ngoặc”", followUp: { dueDate: "2026-12-30", doneAt: "2026-12-25" } }));
    await src.saveParentContact(contact("tl-2", "5a-036", { followUp: {} }));
    const parsed = parseBackupText(JSON.stringify(await src.exportBackup(NOW)));
    if (!parsed.ok) throw new Error(parsed.detail);
    const dst = freshRepo();
    const r = await dst.restoreBackup(parsed.backup);
    const want = (await src.loadAll()).parentContacts;
    expect(r.parentContacts).toBe(want.length);
    expect(parsed.summary.parentContacts).toBe(want.length);
    expect((await dst.loadAll()).parentContacts).toEqual(want);
  });

  it("file cũ (schema 9, không có bảng này) vẫn khôi phục được, sổ liên lạc rỗng, phần khác đủ", async () => {
    const file = JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));
    file.schemaVersion = 9;
    file.data.meta.schemaVersion = 9;
    delete file.data.parentContacts;
    const parsed = parseBackupText(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.detail);
    const repo = await seeded();
    const r = await repo.restoreBackup(parsed.backup);
    expect(r).toMatchObject({ students: file.data.students.length, homeroomNotes: file.data.homeroomNotes.length, parentContacts: 0 });
    expect((await repo.loadAll()).parentContacts).toEqual([]);
  });

  it("từ chối bản ghi hỏng và không đụng dữ liệu đang có", async () => {
    const breakIt = (f: (c: Record<string, unknown>, all: Record<string, unknown>[]) => void) => {
      const file = JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));
      f(file.data.parentContacts[0], file.data.parentContacts);
      return validateBackup(file);
    };
    expect(breakIt(() => {}).ok).toBe(true);
    expect(breakIt((c) => (c.studentId = "khong-co")).ok).toBe(false);
    expect(breakIt((c) => (c.classId = "5b")).ok).toBe(false);
    expect(breakIt((c) => (c.date = "2026-02-31")).ok).toBe(false);
    expect(breakIt((c) => (c.method = "fax")).ok).toBe(false);
    expect(breakIt((c) => (c.text = "")).ok).toBe(false);
    expect(breakIt((c) => (c.text = 5)).ok).toBe(false);
    expect(breakIt((c) => (c.followUp = "có")).ok).toBe(false);
    expect(breakIt((c) => (c.followUp = { dueDate: "mai" })).ok).toBe(false);
    expect(breakIt((c, all) => all.push({ ...c })).ok).toBe(false);
    const file = JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));
    file.data.parentContacts = "sai";
    const repo = await seeded();
    const before = await repo.loadAll();
    await expect(repo.restoreBackup(file)).rejects.toThrow();
    expect(await repo.loadAll()).toEqual(before);
  });
});
