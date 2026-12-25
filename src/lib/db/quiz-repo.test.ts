import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { parseBackupText, validateBackup } from "./backup";
import { SproutDB } from "./dexie-db";
import { DexieRepository, RestoreError } from "./repository";
import type { QuizAssignmentRecord, QuizAttemptRecord, QuizRecord } from "./types";

const NOW = new Date(2026, 11, 24, 9, 0);
let names: string[] = [];
let counter = 0;
const newName = () => {
  const n = `sprout-quiz-${++counter}`;
  names.push(n);
  return n;
};
afterEach(async () => {
  await Promise.all(names.map((n) => Dexie.delete(n)));
  names = [];
});
const freshRepo = () => new DexieRepository(new SproutDB(newName()));
const iso = NOW.toISOString();

const quiz = (id: string, o: Partial<QuizRecord> = {}): QuizRecord => ({ id, title: "Trắc nghiệm Toán", subjectId: "toan", lessonIds: ["toan5-b1"], questionIds: ["toan5-b1-q1", "toan5-b1-q2", "toan5-b1-q3"], createdAt: iso, updatedAt: iso, ...o });
const asg = (id: string, classId: string, o: Partial<QuizAssignmentRecord> = {}): QuizAssignmentRecord => ({
  id,
  classId,
  sourceKind: "quiz",
  sourceId: "qz-1",
  title: "Trắc nghiệm Toán",
  subjectId: "toan",
  practiceOnly: false,
  questionIds: ["toan5-b1-q1", "toan5-b1-q2", "toan5-b1-q3"],
  assignedAt: "2026-12-24",
  createdAt: iso,
  updatedAt: iso,
  ...o,
});
const attempt = (assignmentId: string, classId: string, studentId: string, o: Partial<QuizAttemptRecord> = {}): QuizAttemptRecord => ({
  id: `${assignmentId}_${studentId}`,
  assignmentId,
  classId,
  studentId,
  answers: { "toan5-b1-q1": "C", "toan5-b1-q2": "A" },
  correct: 2,
  total: 3,
  submittedAt: iso,
  ...o,
});

async function seeded() {
  const repo = freshRepo();
  await repo.ensureSeeded(NOW);
  const d = await repo.loadAll();
  const cls = d.classes[0];
  const students = d.students.filter((s) => s.classId === cls.id);
  return { repo, cls, students, s1: students[0], s2: students[1] };
}

describe("Dexie 7 → 8", () => {
  it("nâng cấp giữ dữ liệu cũ; 3 bảng mới rỗng; ghi được", async () => {
    const name = newName();
    const old = new Dexie(name);
    old.version(7).stores({
      meta: "key", teacher: "id", settings: "key", classes: "id, grade", students: "id, classId, order", attendance: "id, classId, date, [classId+date]",
      schedule: "id, classId, weekday, fromWeek", comments: "id, studentId, date", lessonPlans: "id, classId, week, subjectId", homeroomNotes: "id, classId, date",
      results: "id, classId, studentId, periodId", exemptions: "id, classId, studentId", resources: "id, subjectId, kind, week",
      assignments: "id, classId, status, dueDate, lessonPlanId, resourceId", submissions: "id, assignmentId, studentId, classId", resourceFiles: "id",
    });
    await old.table("classes").put({ id: "5z", name: "5Z", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    await old.table("meta").put({ key: "app", schemaVersion: 7, isSample: false, createdAt: iso });
    old.close();
    const repo = new DexieRepository(new SproutDB(name));
    const d = await repo.loadAll();
    expect(d.classes.map((c) => c.id)).toEqual(["5z"]);
    expect([d.quizzes, d.quizAssignments, d.quizAttempts]).toEqual([[], [], []]);
    expect(await repo.ensureSeeded(NOW)).toBe(false);
    await repo.saveQuiz(quiz("qz-1"));
    expect((await repo.loadAll()).quizzes).toHaveLength(1);
  });
});

describe("repository trắc nghiệm", () => {
  it("lưu/xoá bài; từ chối tên rỗng, số câu sai, câu lặp", async () => {
    const { repo } = await seeded();
    await repo.saveQuiz(quiz("qz-1"));
    await expect(repo.saveQuiz(quiz("qz-2", { title: "  " }))).rejects.toThrow();
    await expect(repo.saveQuiz(quiz("qz-3", { questionIds: [] }))).rejects.toThrow();
    await expect(repo.saveQuiz(quiz("qz-4", { questionIds: ["a", "a"] }))).rejects.toThrow();
    expect((await repo.loadAll()).quizzes.map((q) => q.id)).toEqual(["qz-1"]);
    const old = await repo.deleteQuiz("qz-1");
    expect(old?.id).toBe("qz-1");
    expect((await repo.loadAll()).quizzes).toEqual([]);
  });

  it("giao bài: lớp phải tồn tại; xoá bài gốc không ảnh hưởng lần giao", async () => {
    const { repo, cls } = await seeded();
    await expect(repo.saveQuizAssignment(asg("gb-x", "khong-co"))).rejects.toThrow(/Lớp/);
    await expect(repo.saveQuizAssignment(asg("gb-y", cls.id, { questionIds: [] }))).rejects.toThrow();
    await repo.saveQuiz(quiz("qz-1"));
    await repo.saveQuizAssignment(asg("gb-1", cls.id));
    await repo.deleteQuiz("qz-1");
    expect((await repo.loadAll()).quizAssignments).toHaveLength(1);
  });

  it("nộp bài: kiểm tra em thuộc lớp, số câu, đúng ≤ tổng; làm lại ghi đè; câu lạ bị bỏ", async () => {
    const { repo, cls, s1 } = await seeded();
    await repo.saveQuizAssignment(asg("gb-1", cls.id));
    await expect(repo.saveQuizAttempt(attempt("gb-1", cls.id, "khong-co"))).rejects.toThrow();
    await expect(repo.saveQuizAttempt(attempt("gb-1", cls.id, s1.id, { total: 5 }))).rejects.toThrow(/không khớp/);
    await expect(repo.saveQuizAttempt(attempt("gb-1", cls.id, s1.id, { correct: 4 }))).rejects.toThrow(/không khớp/);
    await expect(repo.saveQuizAttempt(attempt("gb-9", cls.id, s1.id))).rejects.toThrow();
    await repo.saveQuizAttempt(attempt("gb-1", cls.id, s1.id, { answers: { "toan5-b1-q1": "C", "lạ": "A", "toan5-b1-q2": "Z" } as never }));
    let d = await repo.loadAll();
    expect(d.quizAttempts).toHaveLength(1);
    expect(d.quizAttempts[0].answers).toEqual({ "toan5-b1-q1": "C" });
    await repo.saveQuizAttempt(attempt("gb-1", cls.id, s1.id, { correct: 3 }));
    d = await repo.loadAll();
    expect(d.quizAttempts).toHaveLength(1);
    expect(d.quizAttempts[0].correct).toBe(3);
    // cho làm lại + hoàn tác
    const removed = await repo.deleteQuizAttempt(`gb-1_${s1.id}`);
    expect((await repo.loadAll()).quizAttempts).toEqual([]);
    await repo.restoreQuizAttempt(removed!);
    expect((await repo.loadAll()).quizAttempts).toHaveLength(1);
  });

  it("xoá lần giao kèm bài làm; hoàn tác trả lại", async () => {
    const { repo, cls, s1, s2 } = await seeded();
    await repo.saveQuizAssignment(asg("gb-1", cls.id));
    await repo.saveQuizAttempt(attempt("gb-1", cls.id, s1.id));
    await repo.saveQuizAttempt(attempt("gb-1", cls.id, s2.id));
    const snap = await repo.deleteQuizAssignment("gb-1");
    expect(snap.attempts).toHaveLength(2);
    let d = await repo.loadAll();
    expect([d.quizAssignments, d.quizAttempts]).toEqual([[], []]);
    await repo.restoreQuizAssignment(snap);
    d = await repo.loadAll();
    expect(d.quizAssignments).toHaveLength(1);
    expect(d.quizAttempts).toHaveLength(2);
  });

  it("xoá học sinh xoá bài làm của em, hoàn tác trả lại; em chuyển đi không nộp được", async () => {
    const { repo, cls, s1, s2 } = await seeded();
    await repo.saveQuizAssignment(asg("gb-1", cls.id));
    await repo.saveQuizAttempt(attempt("gb-1", cls.id, s1.id));
    const snap = await repo.deleteStudent(s1.id);
    expect(snap.quizAttempts).toHaveLength(1);
    expect((await repo.loadAll()).quizAttempts).toEqual([]);
    await repo.restoreStudent(snap);
    expect((await repo.loadAll()).quizAttempts).toHaveLength(1);
    await repo.transferOutStudent(s2.id, { date: "2026-12-20" });
    await expect(repo.saveQuizAttempt(attempt("gb-1", cls.id, s2.id))).rejects.toThrow();
  });

  it("xoá dữ liệu mẫu: lần giao đánh dấu mẫu bị dọn, lần giao của giáo viên (không cờ mẫu) giữ cả lớp mẫu chứa nó", async () => {
    const kept = await seeded();
    await kept.repo.saveQuizAssignment(asg("gb-1", kept.cls.id));
    await kept.repo.clearSampleData();
    const k = await kept.repo.loadAll();
    expect(k.quizAssignments.map((a) => a.id)).toEqual(["gb-1"]);
    expect(k.classes.map((c) => c.id)).toContain(kept.cls.id);

    const { repo, cls, s1 } = await seeded();
    await repo.saveQuiz(quiz("qz-1"));
    await repo.saveQuizAssignment(asg("gb-1", cls.id, { isSample: true }));
    await repo.saveQuizAttempt(attempt("gb-1", cls.id, s1.id, { isSample: true }));
    const real = await repo.addClass({ name: "5T", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    await repo.saveQuizAssignment(asg("gb-2", real.id));
    await repo.clearSampleData();
    const d = await repo.loadAll();
    expect(d.quizAssignments.map((a) => a.id)).toEqual(["gb-2"]);
    expect(d.quizAttempts).toEqual([]);
    expect(d.quizzes.map((q) => q.id)).toEqual(["qz-1"]); // bài soạn của giáo viên không phải dữ liệu mẫu
  });
});

describe("sao lưu / khôi phục", () => {
  async function withData() {
    const x = await seeded();
    await x.repo.saveQuiz(quiz("qz-1"));
    await x.repo.saveQuizAssignment(asg("gb-1", x.cls.id));
    await x.repo.saveQuizAttempt(attempt("gb-1", x.cls.id, x.s1.id));
    return x;
  }

  it("round-trip: xuất rồi khôi phục vào máy khác giữ nguyên dữ liệu trắc nghiệm", async () => {
    const { repo } = await withData();
    const backup = await repo.exportBackup(NOW);
    const parsed = parseBackupText(JSON.stringify(backup));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(parsed.summary).toMatchObject({ quizzes: 1, quizAssignments: 1, quizAttempts: 1 });
    const other = freshRepo();
    const result = await other.restoreBackup(parsed.backup);
    expect(result).toMatchObject({ quizzes: 1, quizAssignments: 1, quizAttempts: 1 });
    const a = await repo.loadAll();
    const b = await other.loadAll();
    expect(b.quizzes).toEqual(a.quizzes);
    expect(b.quizAssignments).toEqual(a.quizAssignments);
    expect(b.quizAttempts).toEqual(a.quizAttempts);
  });

  it("file sao lưu cũ (schema 7, không có 3 bảng) vẫn khôi phục được", async () => {
    const { repo } = await seeded();
    const backup = JSON.parse(JSON.stringify(await repo.exportBackup(NOW)));
    backup.schemaVersion = 7;
    delete backup.data.quizzes;
    delete backup.data.quizAssignments;
    delete backup.data.quizAttempts;
    const parsed = parseBackupText(JSON.stringify(backup));
    expect(parsed.ok).toBe(true);
    const other = freshRepo();
    if (!parsed.ok) return;
    const r = await other.restoreBackup(parsed.backup);
    expect(r).toMatchObject({ quizzes: 0, quizAssignments: 0, quizAttempts: 0 });
    expect((await other.loadAll()).students.length).toBeGreaterThan(0);
  });

  it("file hỏng bị từ chối và không ghi gì", async () => {
    const { repo, cls, s1 } = await withData();
    const before = await repo.loadAll();
    const good = JSON.parse(JSON.stringify(await repo.exportBackup(NOW)));
    const bad = (mutate: (b: typeof good) => void, why: RegExp) => {
      const b = JSON.parse(JSON.stringify(good));
      mutate(b);
      const r = validateBackup(b);
      expect(r.ok, String(why)).toBe(false);
      if (!r.ok) expect(r.detail ?? "").toMatch(why);
      return b;
    };
    bad((b) => (b.data.quizAttempts[0].assignmentId = "gb-khong-co"), /lần giao không tồn tại/);
    bad((b) => (b.data.quizAttempts[0].studentId = "khong-co"), /học sinh/);
    bad((b) => (b.data.quizAttempts[0].correct = 9), /đúng\/tổng/);
    bad((b) => (b.data.quizAttempts[0].total = 5), /đúng\/tổng/);
    bad((b) => (b.data.quizAttempts[0].answers = { "toan5-b1-q1": "E" }), /answers/);
    bad((b) => (b.data.quizAttempts[0].answers = { "cau-la": "A" }), /answers/);
    bad((b) => (b.data.quizAttempts[0].id = "sai"), /id/);
    bad((b) => (b.data.quizAssignments[0].classId = "lop-la"), /lớp/);
    bad((b) => (b.data.quizAssignments[0].sourceKind = "khac"), /sourceKind/);
    bad((b) => (b.data.quizAssignments[0].questionIds = []), /questionIds/);
    bad((b) => (b.data.quizAssignments[0].dueDate = "mai"), /ngày/);
    bad((b) => (b.data.quizzes[0].questionIds = ["a", "a"]), /questionIds/);
    bad((b) => (b.data.quizzes = {}), /mảng/);
    bad((b) => b.data.quizzes.push({ ...b.data.quizzes[0] }), /trùng/);
    const broken = bad((b) => (b.data.quizAttempts[0].correct = 9), /đúng\/tổng/);
    await expect(repo.restoreBackup(broken)).rejects.toBeInstanceOf(RestoreError);
    expect(await repo.loadAll()).toEqual(before);
    expect(cls && s1).toBeTruthy();
  });
});
