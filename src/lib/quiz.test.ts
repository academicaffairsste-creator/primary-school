import { describe, expect, it } from "vitest";
import { buildQuiz, buildQuizAssignment, historyOfStudent, isPastDue, isPracticeOnlySubject, overviewOf, resolveSource, sourceOfAssignment, sourceOfExam, sourceOfQuiz, validateGiveForm, validateQuizForm } from "./quiz";
import { getExam } from "./quiz-exams";
import { searchAll } from "./search";
import { buildSampleData } from "./db/seed";
import type { AppData, QuizAssignmentRecord, QuizAttemptRecord } from "./db/types";

const NOW = new Date(2026, 11, 24, 9, 0);
const base = (): AppData => buildSampleData(NOW);

describe("tạo bài và giao bài", () => {
  it("kiểm tra biểu mẫu", () => {
    const ok = { title: "Bài 1", subjectId: "toan", lessonIds: [], questionIds: ["a", "b"] };
    expect(validateQuizForm(ok)).toEqual({});
    expect(validateQuizForm({ ...ok, title: " " }).title).toBeTruthy();
    expect(validateQuizForm({ ...ok, questionIds: [] }).questionIds).toBeTruthy();
    expect(validateQuizForm({ ...ok, questionIds: ["a", "a"] }).questionIds).toBeTruthy();
    expect(validateQuizForm({ ...ok, questionIds: Array.from({ length: 51 }, (_, i) => `q${i}`) }).questionIds).toBeTruthy();
  });
  it("buildQuiz giữ ngày tạo khi sửa", () => {
    const q = buildQuiz({ title: " Tên ", subjectId: "toan", lessonIds: ["l"], questionIds: ["a"] }, NOW, "qz-1");
    const q2 = buildQuiz({ title: "Mới", subjectId: "toan", lessonIds: [], questionIds: ["a", "b"] }, new Date(2026, 11, 25), "qz-1", q);
    expect(q.title).toBe("Tên");
    expect(q2.createdAt).toBe(q.createdAt);
    expect(q2.updatedAt).not.toBe(q.updatedAt);
  });
  it("giao bài: bản chụp câu hỏi, hạn tuỳ chọn, practiceOnly theo môn/đề", () => {
    expect(validateGiveForm({ classId: "", dueDate: "" }, "2026-12-24").classId).toBeTruthy();
    expect(validateGiveForm({ classId: "5a", dueDate: "2026-12-01" }, "2026-12-24").dueDate).toBeTruthy();
    expect(validateGiveForm({ classId: "5a", dueDate: "" }, "2026-12-24")).toEqual({});
    const exam = sourceOfExam(getExam("mt-gk1-a")!);
    expect(exam.practiceOnly).toBe(true);
    const a = buildQuizAssignment(exam, { classId: "5a", dueDate: "2026-12-30" }, NOW, "2026-12-24", "gb-1");
    expect(a).toMatchObject({ sourceKind: "exam", sourceId: "mt-gk1-a", practiceOnly: true, dueDate: "2026-12-30", durationMinutes: 35 });
    expect(a.questionIds).toEqual(exam.questionIds);
    expect(a.questionIds).not.toBe(exam.questionIds);
    expect(isPracticeOnlySubject("mi-thuat")).toBe(true);
    expect(isPracticeOnlySubject("toan")).toBe(false);
    const q = buildQuiz({ title: "T", subjectId: "mi-thuat", lessonIds: [], questionIds: ["a"] }, NOW, "qz-2");
    expect(sourceOfQuiz(q).practiceOnly).toBe(true);
    expect(buildQuizAssignment(sourceOfQuiz(q), { classId: "5a", dueDate: "" }, NOW, "2026-12-24", "gb-2").dueDate).toBeUndefined();
    expect(sourceOfAssignment(a).questionIds).toEqual(a.questionIds);
    expect(isPastDue({ dueDate: "2026-12-01" }, "2026-12-24")).toBe(true);
    expect(isPastDue({}, "2026-12-24")).toBe(false);
  });
  it("tìm nguồn theo mã", () => {
    const d = base();
    d.quizzes = [buildQuiz({ title: "Bài của tôi", subjectId: "toan", lessonIds: [], questionIds: ["a"] }, NOW, "qz-1")];
    expect(resolveSource(d, "qz-1")?.kind).toBe("quiz");
    expect(resolveSource(d, "toan-gk1-a")?.kind).toBe("exam");
    expect(resolveSource(d, "khong-co")).toBeNull();
  });
});

describe("tổng hợp", () => {
  const asg = (id: string, classId: string): QuizAssignmentRecord => ({ id, classId, sourceKind: "exam", sourceId: "toan-gk1-a", title: id, subjectId: "toan", practiceOnly: false, questionIds: ["a", "b"], assignedAt: "2026-12-24", createdAt: "x", updatedAt: "x" });
  const att = (a: string, s: string, c: string, at: string): QuizAttemptRecord => ({ id: `${a}_${s}`, assignmentId: a, classId: c, studentId: s, answers: {}, correct: 1, total: 2, submittedAt: at });
  it("lịch sử của một em: mới nộp trước, bỏ bài đã xoá; số em đã làm", () => {
    const d = base();
    const cls = d.classes[0].id;
    const [s1, s2] = d.students.filter((s) => s.classId === cls);
    d.quizAssignments = [asg("gb-1", cls), asg("gb-2", cls)];
    d.quizAttempts = [att("gb-1", s1.id, cls, "2026-12-20T01:00:00Z"), att("gb-2", s1.id, cls, "2026-12-22T01:00:00Z"), att("gb-xoa", s1.id, cls, "2026-12-23T01:00:00Z"), att("gb-1", s2.id, cls, "2026-12-21T01:00:00Z")];
    expect(historyOfStudent(d, s1.id).map((r) => r.assignment.id)).toEqual(["gb-2", "gb-1"]);
    expect(historyOfStudent(d, "khong-co")).toEqual([]);
    expect(overviewOf(d, d.quizAssignments[0])).toMatchObject({ done: 2 });
    expect(overviewOf(d, d.quizAssignments[1]).done).toBe(1);
  });
});

describe("tìm kiếm trắc nghiệm", () => {
  it("tìm được đề thi thử và bài đã tạo theo tên (không dấu)", () => {
    const d = base();
    d.quizzes = [buildQuiz({ title: "Ôn phân số lớp 5", subjectId: "toan", lessonIds: [], questionIds: ["a"] }, NOW, "qz-1")];
    const r = searchAll(d, "giua hk1 toan", { masked: false });
    expect(r.quizzes.map((h) => h.id)).toEqual(expect.arrayContaining(["toan-gk1-a", "toan-gk1-b"]));
    expect(r.quizzes.every((h) => h.group === "quizzes")).toBe(true);
    expect(searchAll(d, "on phan so", { masked: false }).quizzes.map((h) => h.id)).toEqual(["qz-1"]);
    expect(searchAll(d, "de thi thu", { masked: false }).totals.quizzes).toBe(24);
    expect(searchAll(d, "toan", { masked: false }).quizzes[0].href).toMatch(/^\/bai-tap\/de\//);
  });
  it("không bao giờ lộ kết quả của học sinh (cả khi che và không che)", () => {
    const d = base();
    const cls = d.classes[0].id;
    const s = d.students.find((x) => x.classId === cls)!;
    d.quizAssignments = [{ id: "gb-1", classId: cls, sourceKind: "exam", sourceId: "toan-gk1-a", title: "Đề giữa kì", subjectId: "toan", practiceOnly: false, questionIds: ["a"], assignedAt: "2026-12-24", createdAt: "x", updatedAt: "x" }];
    d.quizAttempts = [{ id: `gb-1_${s.id}`, assignmentId: "gb-1", classId: cls, studentId: s.id, answers: { a: "A" }, correct: 1, total: 1, submittedAt: "2026-12-24T01:00:00Z" }];
    for (const masked of [true, false]) {
      const json = JSON.stringify(searchAll(d, "toan", { masked }).quizzes);
      expect(json).not.toMatch(/điểm|correct|"answers"/i);
    }
  });
});
