import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { createLessonPlan } from "../lesson-plans";
import { parseBackupText, validateBackup } from "./backup";
import { SproutDB } from "./dexie-db";
import { DexieRepository, RestoreError } from "./repository";
import { buildSampleData } from "./seed";
import type { AssignmentRecord, ResourceRecord } from "./types";

const NOW = new Date(2026, 11, 2, 9, 15);
let names: string[] = [];
let counter = 0;
const newName = () => {
  const n = `sprout-m7-${++counter}`;
  names.push(n);
  return n;
};
afterEach(async () => {
  await Promise.all(names.map((n) => Dexie.delete(n)));
  names = [];
});
const freshRepo = () => new DexieRepository(new SproutDB(newName()));
const bytes = (n: number, fill = 7) => new Uint8Array(n).fill(fill).buffer;

const link = (id: string, o: Partial<ResourceRecord> = {}): ResourceRecord => ({
  id,
  title: `Học liệu ${id}`,
  kind: "slide",
  source: "link",
  url: "https://example.com/x",
  subjectId: "toan",
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  ...o,
});
const fileRes = (id: string): ResourceRecord => ({ ...link(id, { kind: "worksheet", source: "file" }), url: undefined });
const asg = (id: string, o: Partial<AssignmentRecord> = {}): AssignmentRecord => ({
  id,
  classId: "5a",
  title: "Phiếu",
  subjectId: "toan",
  status: "assigned",
  assignedAt: "2026-12-01",
  dueDate: "2026-12-03",
  createdAt: NOW.toISOString(),
  updatedAt: NOW.toISOString(),
  ...o,
});

describe("Dexie 5 → 6", () => {
  it("nâng cấp giữ nguyên dữ liệu cũ; bảng mới rỗng; ghi học liệu và bài tập được", async () => {
    const name = newName();
    const old = new Dexie(name);
    old.version(5).stores({
      meta: "key",
      teacher: "id",
      settings: "key",
      classes: "id, grade",
      students: "id, classId, order",
      attendance: "id, classId, date, [classId+date]",
      schedule: "id, classId, weekday, fromWeek",
      comments: "id, studentId, date",
      lessonPlans: "id, classId, week, subjectId",
      homeroomNotes: "id, classId, date",
      results: "id, classId, studentId, periodId",
      exemptions: "id, classId, studentId",
    });
    await old.table("classes").put({ id: "5z", name: "5Z", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    await old.table("meta").put({ key: "app", schemaVersion: 5, isSample: false, createdAt: NOW.toISOString() });
    old.close();

    const repo = new DexieRepository(new SproutDB(name));
    const data = await repo.loadAll();
    expect(data.classes.map((c) => c.id)).toEqual(["5z"]);
    expect([data.resources, data.assignments, data.submissions]).toEqual([[], [], []]);
    expect(await repo.ensureSeeded(NOW)).toBe(false);
    await repo.saveResource(link("hl-1"));
    await repo.saveAssignment(asg("bt-1", { classId: "5z" }));
    const after = await repo.loadAll();
    expect(after.resources).toHaveLength(1);
    expect(after.assignments).toHaveLength(1);
  });
});

describe("Học liệu", () => {
  it("lưu tệp: nội dung ở bảng riêng, thông tin đúng; đọc lại đúng byte", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const saved = await repo.saveResource(fileRes("hl-f"), { name: "phieu.pdf", mime: "application/pdf", data: bytes(1000) });
    expect(saved.file).toEqual({ name: "phieu.pdf", size: 1000, mime: "application/pdf" });
    const got = await repo.getResourceFile("hl-f");
    expect(new Uint8Array(got!.data).length).toBe(1000);
    expect(new Uint8Array(got!.data)[0]).toBe(7);
    expect(await repo.listStoredFileIds()).toEqual(["hl-f"]);
    // Nội dung tệp KHÔNG nằm trong dữ liệu sao lưu
    const backup = await repo.exportBackup(NOW);
    expect(JSON.stringify(backup)).not.toContain("AAAA");
    expect(JSON.stringify(backup.data.resources.find((r) => r.id === "hl-f"))).not.toContain("data");
  });

  it("từ chối tệp quá 5 MB, sai đuôi, vượt tổng 50 MB; không ghi gì khi lỗi", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const before = (await repo.loadAll()).resources.length;
    await expect(repo.saveResource(fileRes("hl-big"), { name: "to.pdf", mime: "application/pdf", data: bytes(5 * 1024 * 1024 + 1) })).rejects.toThrow(/vượt mức/);
    await expect(repo.saveResource(fileRes("hl-exe"), { name: "a.exe", mime: "x", data: bytes(10) })).rejects.toThrow(/chưa được hỗ trợ/);
    await expect(repo.saveResource(fileRes("hl-none"))).rejects.toThrow(/cần có tệp/);
    expect((await repo.loadAll()).resources).toHaveLength(before);
    expect(await repo.listStoredFileIds()).toEqual([]);
    // Đủ 10 tệp 5 MB = 50 MB rồi: tệp thứ 11 bị từ chối vì tổng
    for (let i = 0; i < 10; i++) await repo.saveResource(fileRes(`hl-${i}`), { name: `t${i}.pdf`, mime: "application/pdf", data: bytes(5 * 1024 * 1024) });
    await expect(repo.saveResource(fileRes("hl-over"), { name: "t.pdf", mime: "application/pdf", data: bytes(10) })).rejects.toThrow(/tối đa 50,0 MB/);
  }, 30_000);

  it("đổi tệp sang link thì xoá nội dung tệp cũ", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.saveResource(fileRes("hl-f"), { name: "a.pdf", mime: "application/pdf", data: bytes(10) });
    await repo.saveResource(link("hl-f"));
    expect(await repo.listStoredFileIds()).toEqual([]);
    expect((await repo.loadAll()).resources.find((r) => r.id === "hl-f")).not.toHaveProperty("file");
  });

  it("xoá học liệu gỡ khỏi giáo án và bài tập, hoàn tác trả lại cả tệp và liên kết", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.saveResource(fileRes("hl-f"), { name: "a.pdf", mime: "application/pdf", data: bytes(50, 3) });
    const plan = { ...createLessonPlan({ classId: "5a", subjectId: "toan", week: 13, lessonId: "toan5-b27", periodMinutes: 35 }, NOW, "lp-x"), resourceIds: ["hl-f", "hl-mau-1"] };
    await repo.saveLessonPlan(plan);
    await repo.saveAssignment(asg("bt-x", { resourceId: "hl-f" }));

    const snap = await repo.deleteResource("hl-f");
    expect(snap.planIds).toEqual(["lp-x"]);
    expect(snap.assignmentIds).toEqual(["bt-x"]);
    const mid = await repo.loadAll();
    expect(mid.resources.some((r) => r.id === "hl-f")).toBe(false);
    expect(mid.lessonPlans.find((p) => p.id === "lp-x")?.resourceIds).toEqual(["hl-mau-1"]);
    expect(mid.assignments.find((a) => a.id === "bt-x")?.resourceId).toBeUndefined();
    expect(await repo.getResourceFile("hl-f")).toBeUndefined();
    // Không còn tham chiếu mồ côi → sao lưu vẫn hợp lệ
    expect(validateBackup(JSON.parse(JSON.stringify(await repo.exportBackup(NOW)))).ok).toBe(true);

    await repo.restoreResource(snap);
    const back = await repo.loadAll();
    expect(back.lessonPlans.find((p) => p.id === "lp-x")?.resourceIds).toEqual(["hl-mau-1", "hl-f"]);
    expect(back.assignments.find((a) => a.id === "bt-x")?.resourceId).toBe("hl-f");
    expect(new Uint8Array((await repo.getResourceFile("hl-f"))!.data)[0]).toBe(3);
  });

  it("xoá học liệu không có thật báo lỗi", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await expect(repo.deleteResource("khong-co")).rejects.toThrow();
  });
});

describe("Bài tập", () => {
  it("lưu bài: lớp, giáo án, học liệu phải tồn tại", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await expect(repo.saveAssignment(asg("bt-1", { classId: "khong-co" }))).rejects.toThrow(/Lớp/);
    await expect(repo.saveAssignment(asg("bt-1", { lessonPlanId: "lp-khong-co" }))).rejects.toThrow(/Giáo án/);
    await expect(repo.saveAssignment(asg("bt-1", { resourceId: "hl-khong-co" }))).rejects.toThrow(/Học liệu/);
    await repo.saveAssignment(asg("bt-1", { resourceId: "hl-mau-1" }));
    expect((await repo.loadAll()).assignments.some((a) => a.id === "bt-1")).toBe(true);
  });

  it("chấm: mức, nhận xét, chưa nộp; ghi liên tiếp không đè nhau; bản rỗng thì xoá", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.saveAssignment(asg("bt-1"));
    await Promise.all([
      repo.patchSubmission("bt-1", "5a-001", { type: "level", level: "tot" }, NOW),
      repo.patchSubmission("bt-1", "5a-001", { type: "comment", text: "Gọn" }, NOW),
    ]);
    let s = (await repo.loadAll()).submissions.find((x) => x.id === "bt-1_5a-001");
    expect(s).toMatchObject({ level: "tot", comment: "Gọn", classId: "5a" });
    await repo.patchSubmission("bt-1", "5a-001", { type: "level", level: null }, NOW);
    await repo.patchSubmission("bt-1", "5a-001", { type: "comment", text: "" }, NOW);
    s = (await repo.loadAll()).submissions.find((x) => x.id === "bt-1_5a-001");
    expect(s).toBeUndefined();
  });

  it("không chấm em lớp khác, em đã chuyển đi, hoặc mức lạ", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.saveAssignment(asg("bt-1"));
    const left = (await repo.loadAll()).students.find((s) => s.classId === "5a" && s.leftAt)!;
    await expect(repo.patchSubmission("bt-1", left.id, { type: "level", level: "dat" }, NOW)).rejects.toThrow(/chuyển đi/);
    const other = (await repo.loadAll()).students.find((s) => s.classId === "5b")!;
    await expect(repo.patchSubmission("bt-1", other.id, { type: "level", level: "dat" }, NOW)).rejects.toThrow(/trong lớp này/);
    await expect(repo.patchSubmission("bt-1", "5a-001", { type: "level", level: "10" as never }, NOW)).rejects.toThrow();
    await expect(repo.patchSubmission("bt-khong-co", "5a-001", { type: "level", level: "dat" }, NOW)).rejects.toThrow();
  });

  it("đặt mức cho em chưa chấm: không ghi đè mức đã có, bỏ qua em Chưa nộp và em đã chuyển đi", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.saveAssignment(asg("bt-1"));
    await repo.patchSubmission("bt-1", "5a-001", { type: "level", level: "luyen" }, NOW);
    await repo.patchSubmission("bt-1", "5a-002", { type: "notSubmitted", value: true }, NOW);
    const n = await repo.fillSubmissionLevel("bt-1", "dat", NOW);
    expect(n).toBe(33); // 35 em đang học - 1 đã có mức - 1 chưa nộp
    const subs = (await repo.loadAll()).submissions.filter((s) => s.assignmentId === "bt-1");
    expect(subs.find((s) => s.studentId === "5a-001")?.level).toBe("luyen");
    expect(subs.find((s) => s.studentId === "5a-002")?.level).toBeUndefined();
    expect(subs.filter((s) => s.level === "dat")).toHaveLength(33);
    expect(await repo.fillSubmissionLevel("bt-1", "dat", NOW)).toBe(0);
  });

  it("xoá bài kèm kết quả chấm, hoàn tác trả lại tất cả", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const before = (await repo.loadAll()).submissions.filter((s) => s.assignmentId === "bt-mau-1").length;
    expect(before).toBeGreaterThan(10);
    const snap = await repo.deleteAssignment("bt-mau-1");
    expect(snap.submissions).toHaveLength(before);
    const mid = await repo.loadAll();
    expect(mid.assignments.some((a) => a.id === "bt-mau-1")).toBe(false);
    expect(mid.submissions.some((s) => s.assignmentId === "bt-mau-1")).toBe(false);
    await repo.restoreAssignment(snap);
    const back = await repo.loadAll();
    expect(back.submissions.filter((s) => s.assignmentId === "bt-mau-1")).toHaveLength(before);
    expect(back.assignments.find((a) => a.id === "bt-mau-1")).toBeDefined();
  });

  it("xoá giáo án: bài tập giao từ giáo án được gỡ liên kết nhưng giữ tên bài; hoàn tác nối lại", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const plan = (await repo.loadAll()).lessonPlans.find((p) => p.id === "lp-mau-5a-toan5-b26") ?? (await repo.loadAll()).lessonPlans.find((p) => p.classId === "5a" && p.subjectId === "toan" && p.status === "draft")!;
    await repo.saveAssignment(asg("bt-lk", { lessonPlanId: plan.id, lessonTitle: plan.title }));
    const unlinked = await repo.deleteLessonPlan(plan.id);
    expect(unlinked).toContain("bt-lk");
    const mid = (await repo.loadAll()).assignments.find((a) => a.id === "bt-lk")!;
    expect(mid.lessonPlanId).toBeUndefined();
    expect(mid.lessonTitle).toBe(plan.title);
    expect(validateBackup(JSON.parse(JSON.stringify(await repo.exportBackup(NOW)))).ok).toBe(true);
    await repo.restoreLessonPlan(plan, unlinked);
    expect((await repo.loadAll()).assignments.find((a) => a.id === "bt-lk")?.lessonPlanId).toBe(plan.id);
  });

  it("xoá học sinh xoá kèm kết quả chấm của em, hoàn tác trả lại; hoàn tác nhập danh sách dọn kết quả em mới", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const had = (await repo.loadAll()).submissions.filter((s) => s.studentId === "5a-001");
    expect(had.length).toBeGreaterThan(0);
    const snap = await repo.deleteStudent("5a-001");
    expect(snap.submissions).toHaveLength(had.length);
    expect((await repo.loadAll()).submissions.some((s) => s.studentId === "5a-001")).toBe(false);
    await repo.restoreStudent(snap);
    expect((await repo.loadAll()).submissions.filter((s) => s.studentId === "5a-001")).toHaveLength(had.length);

    await repo.saveAssignment(asg("bt-n"));
    const undo = await repo.importStudents("5a", { adds: [{ familyName: "Mới", middleName: "Văn", givenName: "Em" }], updates: [] });
    await repo.patchSubmission("bt-n", undo.addedIds[0], { type: "level", level: "dat" }, NOW);
    await repo.undoImport(undo);
    expect((await repo.loadAll()).submissions.some((s) => s.studentId === undo.addedIds[0])).toBe(false);
  });
});

describe("Cài đặt năm học qua repository", () => {
  it("lưu hợp lệ; sai thì ném lỗi và không ghi gì", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const cur = (await repo.loadAll()).settings!;
    const check = await repo.saveSchoolYear({ ...cur, week1Start: "2026-09-14", concernAbsenceThreshold: 4, periodTimes: [...cur.periodTimes] }, NOW);
    expect(check.ok).toBe(true);
    expect((await repo.loadAll()).settings).toMatchObject({ week1Start: "2026-09-14", concernAbsenceThreshold: 4, schoolYear: "2026-2027", maxClassSize: 35 });
    await expect(repo.saveSchoolYear({ ...cur, week1Start: "2026-09-15" }, NOW)).rejects.toThrow(/Thứ Hai/);
    await expect(repo.saveSchoolYear({ ...cur, periodTimes: cur.periodTimes.slice(0, 4) }, NOW)).rejects.toThrow(/Lịch dạy/);
    expect((await repo.loadAll()).settings?.week1Start).toBe("2026-09-14");
  });
  it("file sao lưu có cài đặt đã sửa khôi phục đúng", async () => {
    const a = freshRepo();
    await a.ensureSeeded(NOW);
    const cur = (await a.loadAll()).settings!;
    await a.saveSchoolYear({ ...cur, week1Start: "2026-09-14", periodMinutes: 40, periodTimes: ["07:00", "07:50", "08:40", "09:30", "14:00", "14:50", "15:40"] }, NOW);
    const parsed = parseBackupText(JSON.stringify(await a.exportBackup(NOW)));
    if (!parsed.ok) throw new Error(parsed.detail);
    const b = freshRepo();
    await b.restoreBackup(parsed.backup);
    expect((await b.loadAll()).settings).toMatchObject({ week1Start: "2026-09-14", periodMinutes: 40 });
  });
});

describe("Sao lưu / khôi phục M7", () => {
  it("khứ hồi dữ liệu mẫu: học liệu, bài tập, kết quả chấm, gắn giáo án giữ nguyên", async () => {
    const src = freshRepo();
    await src.ensureSeeded(NOW);
    const d = await src.loadAll();
    expect(d.resources.length).toBeGreaterThanOrEqual(8);
    expect(d.assignments.length).toBe(6);
    expect(d.submissions.length).toBeGreaterThan(40);
    expect(d.lessonPlans.some((p) => p.resourceIds?.length)).toBe(true);
    const parsed = parseBackupText(JSON.stringify(await src.exportBackup(NOW)));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(parsed.summary).toMatchObject({ resources: d.resources.length, assignments: 6, submissions: d.submissions.length, fileResources: 0 });
    const dst = freshRepo();
    const r = await dst.restoreBackup(parsed.backup);
    expect(r).toMatchObject({ resources: d.resources.length, assignments: 6, submissions: d.submissions.length });
    expect(await dst.loadAll()).toEqual(d);
  });

  it("file cũ chưa có thư viện/bài tập vẫn khôi phục được (coi là rỗng); giáo án cũ không có resourceIds", async () => {
    const file = JSON.parse(JSON.stringify({ app: "sprout", kind: "sprout-backup", formatVersion: 1, schemaVersion: 5, exportedAt: NOW.toISOString(), data: buildSampleData(NOW) }));
    delete file.data.resources;
    delete file.data.assignments;
    delete file.data.submissions;
    for (const p of file.data.lessonPlans) delete p.resourceIds;
    const parsed = parseBackupText(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.detail);
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const r = await repo.restoreBackup(parsed.backup);
    expect(r).toMatchObject({ resources: 0, assignments: 0 });
    expect((await repo.loadAll()).submissions).toEqual([]);
  });

  it("khôi phục giữ tệp đang có cho học liệu còn trong file, bỏ tệp của học liệu không còn", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.saveResource(fileRes("hl-giu"), { name: "a.pdf", mime: "application/pdf", data: bytes(10) });
    await repo.saveResource(fileRes("hl-bo"), { name: "b.pdf", mime: "application/pdf", data: bytes(10) });
    const full = await repo.exportBackup(NOW);
    // File sao lưu chỉ còn một trong hai học liệu dạng tệp
    full.data.resources = full.data.resources.filter((r) => r.id !== "hl-bo");
    full.data.lessonPlans = full.data.lessonPlans.map((p) => ({ ...p, resourceIds: p.resourceIds?.filter((x) => x !== "hl-bo") }));
    const parsed = parseBackupText(JSON.stringify(full));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(parsed.summary.fileResources).toBe(1);
    await repo.restoreBackup(parsed.backup);
    expect(await repo.listStoredFileIds()).toEqual(["hl-giu"]);
  });

  it("khôi phục sang máy mới: học liệu dạng tệp còn thông tin nhưng chưa có tệp (để giao diện nhắc chọn lại)", async () => {
    const src = freshRepo();
    await src.ensureSeeded(NOW);
    await src.saveResource(fileRes("hl-f"), { name: "a.pdf", mime: "application/pdf", data: bytes(10) });
    const parsed = parseBackupText(JSON.stringify(await src.exportBackup(NOW)));
    if (!parsed.ok) throw new Error(parsed.detail);
    const dst = freshRepo();
    await dst.restoreBackup(parsed.backup);
    expect((await dst.loadAll()).resources.find((r) => r.id === "hl-f")?.file?.name).toBe("a.pdf");
    expect(await dst.listStoredFileIds()).toEqual([]);
  });

  it("từ chối tham chiếu sai: giáo án gắn học liệu không có, bài tập sai lớp/giáo án/học liệu, kết quả chấm sai bài/em/lớp/mức", async () => {
    const base = async () => {
      const r = freshRepo();
      await r.ensureSeeded(NOW);
      return JSON.parse(JSON.stringify(await r.exportBackup(NOW)));
    };
    const bad = async (mut: (d: ReturnType<typeof buildSampleData>) => void) => {
      const f = await base();
      mut(f.data);
      return validateBackup(f);
    };
    expect(validateBackup(await base()).ok).toBe(true);
    expect(await bad((d) => (d.lessonPlans[0].resourceIds = ["hl-khong-co"]))).toMatchObject({ ok: false });
    expect(await bad((d) => (d.assignments[0].classId = "khong-co"))).toMatchObject({ ok: false });
    // Bản app trước tự sinh ra trạng thái này khi xoá dữ liệu mẫu → không từ chối cả file, chỉ bỏ liên kết
    const relaxed = await bad((d) => (d.assignments[0].lessonPlanId = "lp-khong-co"));
    expect(relaxed.ok && relaxed.backup.data.assignments[0].lessonPlanId).toBeUndefined();
    expect(relaxed.ok).toBe(true);
    expect(await bad((d) => (d.assignments[0].resourceId = "hl-khong-co"))).toMatchObject({ ok: false });
    expect(await bad((d) => (d.assignments[0].dueDate = "03/12/2026"))).toMatchObject({ ok: false });
    expect(await bad((d) => (d.assignments[0].status = "overdue" as never))).toMatchObject({ ok: false });
    // Bài chấm không còn bài tập hoặc học sinh (bản app trước để sót) → bỏ qua bài chấm đó, có báo số lượng
    expect(await bad((d) => (d.submissions[0].assignmentId = "bt-khong-co"))).toMatchObject({ ok: true, summary: { skipped: 1 } });
    expect(await bad((d) => (d.submissions[0].studentId = "khong-co"))).toMatchObject({ ok: true, summary: { skipped: 1 } });
    expect(await bad((d) => (d.submissions[0].classId = "5c"))).toMatchObject({ ok: false });
    expect(await bad((d) => (d.submissions[0].level = "10" as never))).toMatchObject({ ok: false });
    expect(await bad((d) => (d.resources[0].url = "javascript:alert(1)"))).toMatchObject({ ok: false });
    expect(await bad((d) => (d.resources[0].kind = "la"))).toMatchObject({ ok: false });
    expect(await bad((d) => d.resources.push({ ...d.resources[0] }))).toMatchObject({ ok: false });
    expect(await bad((d) => delete (d.resources[1] as Partial<ResourceRecord>).note)).toMatchObject({ ok: false });
  });

  it("khôi phục lỗi (file sai) không làm mất học liệu, bài tập và tệp trên máy", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.saveResource(fileRes("hl-f"), { name: "a.pdf", mime: "application/pdf", data: bytes(10) });
    const before = await repo.loadAll();
    const f = JSON.parse(JSON.stringify(await repo.exportBackup(NOW)));
    f.data.assignments[0].classId = "khong-co";
    await expect(repo.restoreBackup(f)).rejects.toBeInstanceOf(RestoreError);
    expect(await repo.loadAll()).toEqual(before);
    expect(await repo.listStoredFileIds()).toEqual(["hl-f"]);
  });

  it("xoá dữ liệu mẫu dọn học liệu/bài tập mẫu nhưng giữ học liệu thật (và tệp của nó); nạp lại mẫu thì thay hết", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.saveResource(fileRes("hl-f"), { name: "a.pdf", mime: "application/pdf", data: bytes(10) });
    await repo.clearSampleData();
    const d = await repo.loadAll();
    // học liệu "hl-f" do giáo viên tự thêm (không có cờ mẫu) được giữ nguyên cùng tệp (QA S-01)
    expect(d.resources.map((r) => r.id)).toEqual(["hl-f"]);
    expect([d.assignments, d.submissions]).toEqual([[], []]);
    expect(await repo.listStoredFileIds()).toEqual(["hl-f"]);
    await repo.saveResource(fileRes("hl-g"), { name: "a.pdf", mime: "application/pdf", data: bytes(10) });
    await repo.resetToSample(NOW);
    expect(await repo.listStoredFileIds()).toEqual([]);
    expect((await repo.loadAll()).resources.some((r) => r.id === "hl-g")).toBe(false);
  });
});

describe("Dữ liệu mẫu M7", () => {
  it("hư cấu, có nhãn mẫu, liên kết hợp lệ, không điểm số", () => {
    const d = buildSampleData(NOW);
    expect(d.resources.every((r) => r.isSample)).toBe(true);
    expect(d.assignments.every((a) => a.isSample)).toBe(true);
    expect(d.resources.filter((r) => r.source === "link").every((r) => r.url?.startsWith("https://example.com/"))).toBe(true);
    expect(d.resources.some((r) => r.source === "file")).toBe(false);
    expect(d.submissions.some((s) => "score" in s)).toBe(false);
    expect(validateBackup(JSON.parse(JSON.stringify({ app: "sprout", kind: "sprout-backup", formatVersion: 1, schemaVersion: 6, exportedAt: NOW.toISOString(), data: d }))).ok).toBe(true);
    // Có bài đủ cả 4 tab tại ngày 02/12/2026
    const today = "2026-12-02";
    const buckets = new Set(d.assignments.map((a) => (a.status === "draft" ? "draft" : a.doneAt ? "done" : a.dueDate <= today ? "need" : "given")));
    expect([...buckets].sort()).toEqual(["done", "draft", "given", "need"]);
  });
});
