import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { MAX_ELAPSED_SECONDS } from "../quiz-core";
import { parseBackupText, validateBackup } from "./backup";
import { SproutDB } from "./dexie-db";
import { DexieRepository } from "./repository";
import type { AssignmentRecord, HomeroomNoteRecord, QuizAssignmentRecord, QuizAttemptRecord } from "./types";

/**
 * Nguyên tắc: file sao lưu do app tự tạo phải LUÔN khôi phục được, dù giáo viên đã thao tác gì trước đó.
 */
const NOW = new Date(2026, 11, 2, 9, 15);
const ISO = NOW.toISOString();
let dbs: SproutDB[] = [];
let counter = 0;

async function seeded() {
  const db = new SproutDB(`sprout-roundtrip-${++counter}`);
  dbs.push(db);
  const repo = new DexieRepository(db);
  await repo.ensureSeeded(NOW);
  return { repo, db };
}
afterEach(async () => {
  await Promise.all(dbs.map((d) => d.delete()));
  dbs = [];
});

/** Xuất ra chữ rồi đọc lại đúng như người dùng làm, khôi phục sang máy khác. */
async function roundTrip(repo: DexieRepository) {
  const parsed = parseBackupText(JSON.stringify(await repo.exportBackup(NOW)));
  if (!parsed.ok) throw new Error(`file bị từ chối: ${parsed.detail}`);
  const other = await seeded();
  await other.repo.restoreBackup(parsed.backup);
  return other.repo.loadAll();
}

const quizGiven = (id: string, classId: string, o: Partial<QuizAssignmentRecord> = {}): QuizAssignmentRecord => ({
  id, classId, sourceKind: "quiz", sourceId: "qz-1", title: "Ôn phân số", subjectId: "toan", practiceOnly: false, questionIds: ["a", "b"], assignedAt: "2026-12-01", createdAt: ISO, updatedAt: ISO, ...o,
});
const attempt = (assignmentId: string, classId: string, studentId: string, o: Partial<QuizAttemptRecord> = {}): QuizAttemptRecord => ({
  id: `${assignmentId}_${studentId}`, assignmentId, classId, studentId, answers: { a: "A" }, correct: 1, total: 2, submittedAt: ISO, ...o,
});
const homework = (id: string, classId: string, o: Partial<AssignmentRecord> = {}): AssignmentRecord => ({
  id, classId, title: "Bài thật", subjectId: "toan", status: "assigned", assignedAt: "2026-12-01", dueDate: "2026-12-03", createdAt: ISO, updatedAt: ISO, ...o,
});
const an = { familyName: "Lê", middleName: "Thu", givenName: "An" };

describe("thời gian làm bài lạ (QA S2-01)", () => {
  it.each([[691202, MAX_ELAPSED_SECONDS], [-3598, 0]])("lưu %i giây qua repository → kẹp, sao lưu và khôi phục được", async (bad, good) => {
    const { repo } = await seeded();
    await repo.saveQuizAssignment(quizGiven("gb-1", "5a"));
    await repo.saveQuizAttempt(attempt("gb-1", "5a", "5a-001", { elapsedSeconds: bad }));
    await repo.restoreQuizAttempt(attempt("gb-1", "5a", "5a-002", { elapsedSeconds: bad }));
    expect((await repo.loadAll()).quizAttempts.map((t) => t.elapsedSeconds)).toEqual([good, good]);
    expect((await roundTrip(repo)).quizAttempts.map((t) => t.elapsedSeconds)).toEqual([good, good]);
  });

  it("file cũ và máy cũ chứa sẵn số lạ vẫn khôi phục được: số bị kẹp, sai kiểu thì bỏ, điểm giữ nguyên", async () => {
    const { repo, db } = await seeded();
    await repo.saveQuizAssignment(quizGiven("gb-1", "5a"));
    const ids = ["5a-001", "5a-002", "5a-003", "5a-004", "5a-005"];
    const values = [691202, -3598, null, "120", 90] as unknown as number[];
    await db.quizAttempts.bulkPut(ids.map((id, i) => attempt("gb-1", "5a", id, { elapsedSeconds: values[i] })));
    const d = await roundTrip(repo);
    expect(d.quizAttempts.map((t) => t.elapsedSeconds)).toEqual([MAX_ELAPSED_SECONDS, 0, undefined, undefined, 90]);
    expect(d.quizAttempts.every((t) => t.correct === 1 && t.total === 2)).toBe(true);
    // Đưa thẳng nội dung file (chưa qua bước đọc) vào restoreBackup cũng phải ghi bản đã kẹp
    const other = await seeded();
    await other.repo.restoreBackup(await repo.exportBackup(NOW));
    expect((await other.repo.loadAll()).quizAttempts.map((t) => t.elapsedSeconds)).toEqual([MAX_ELAPSED_SECONDS, 0, undefined, undefined, 90]);
  });
});

describe("file app tự tạo luôn khôi phục được", () => {
  it("sau khi xoá dữ liệu mẫu, dù dữ liệu thật đang trỏ tới em/giáo án/bài tập mẫu", async () => {
    const { repo } = await seeded();
    const before = await repo.loadAll();
    const st = await repo.addStudent("5a", an);
    const plan = before.lessonPlans.find((p) => p.classId === "5a")!;
    const old = before.assignments.find((a) => a.classId === "5a" && a.status === "assigned")!;
    await repo.saveAttendance("5a", "2026-12-01", { "5a-001": "P", [st.id]: "K" }, { "5a-001": "Ốm", [st.id]: "Bận" }, NOW);
    await repo.saveAssignment(homework("bt-that", "5a", { lessonPlanId: plan.id }));
    await repo.patchSubmission(old.id, st.id, { type: "comment", text: "Em làm tốt." }, NOW);
    const note: HomeroomNoteRecord = { id: "hn-1", classId: "5a", date: "2026-12-01", kind: "other", studentId: "5a-001", text: "Ghi chép thật", createdAt: ISO };
    await repo.saveHomeroomNote(note);
    await repo.clearSampleData();

    const d = await roundTrip(repo);
    expect(d.attendance).toMatchObject([{ records: { [st.id]: "K" }, reasons: { [st.id]: "Bận" } }]);
    expect(Object.keys(d.attendance[0].records)).toEqual([st.id]);
    expect(d.assignments.find((a) => a.id === "bt-that")).toMatchObject({ lessonTitle: plan.title });
    expect(d.assignments.find((a) => a.id === "bt-that")?.lessonPlanId).toBeUndefined();
    // Nhận xét chấm bài cho em thật: giữ, kèm bài tập chứa nó
    expect(d.submissions).toMatchObject([{ assignmentId: old.id, studentId: st.id, comment: "Em làm tốt." }]);
    // Ghi chép thật gắn với em mẫu: giữ chữ, chỉ bỏ liên kết
    expect(d.homeroomNotes).toMatchObject([{ id: "hn-1", text: "Ghi chép thật" }]);
    expect(d.homeroomNotes[0].studentId).toBeUndefined();
  });

  it("sau khi hoàn tác nhập danh sách mà em vừa nhập đã có nhận xét, điểm danh, ghi chép", async () => {
    const { repo } = await seeded();
    const before = await repo.loadAll();
    const undo = await repo.importStudents("5a", { adds: [an], updates: [] });
    const id = undo.addedIds[0];
    await repo.addComment(id, "2026-12-01", "Nhận xét", NOW);
    await repo.saveAttendance("5a", "2026-12-01", { [id]: "P" }, { [id]: "Ốm" }, NOW);
    await repo.saveHomeroomNote({ id: "hn-1", classId: "5a", date: "2026-12-01", kind: "other", studentId: id, text: "Ghi chép", createdAt: ISO });
    await repo.undoImport(undo);
    const d = await roundTrip(repo);
    expect(d.comments).toEqual(before.comments);
    expect(d.homeroomNotes.find((n) => n.id === "hn-1")).toMatchObject({ text: "Ghi chép" });
  });

  it("máy đã lỡ có bản ghi mồ côi từ bản app cũ: file xuất ra vẫn hợp lệ", async () => {
    const { repo, db } = await seeded();
    await db.comments.put({ id: "c-x", studentId: "da-xoa", date: "2026-12-01", text: "x", createdAt: ISO });
    await db.submissions.put({ id: "bt-x_5a-001", assignmentId: "bt-x", classId: "5a", studentId: "5a-001", updatedAt: ISO });
    await db.quizAttempts.put(attempt("gb-x", "5a", "5a-001"));
    await db.attendance.put({ id: "5a_2026-11-02", classId: "5a", date: "2026-11-02", records: { "da-xoa": "P" }, savedAt: ISO });
    await db.assignments.put(homework("bt-y", "5a", { lessonPlanId: "da-xoa", resourceId: "da-xoa" }));
    const d = await roundTrip(repo);
    expect(d.assignments.some((a) => a.id === "bt-y")).toBe(true);
    expect(d.comments.some((c) => c.id === "c-x")).toBe(false);
  });

  it("ngày sai dạng không ghi được vào máy (nếu ghi được thì file sao lưu sẽ hỏng)", async () => {
    const { repo } = await seeded();
    await expect(repo.addStudent("5a", { ...an, dob: "19999-01-01" })).rejects.toThrow();
    await expect(repo.updateStudent("5a-001", { joinedAt: "" })).rejects.toThrow();
    await expect(repo.addComment("5a-001", "", "x", NOW)).rejects.toThrow();
    await expect(repo.saveAttendance("5a", "20261-01-01", {}, {}, NOW)).rejects.toThrow();
    expect(validateBackup(await repo.exportBackup(NOW)).ok).toBe(true);
  });
});
