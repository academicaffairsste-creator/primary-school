import { describe, expect, it } from "vitest";
import {
  applySubmissionPatch,
  assignmentBucket,
  buildAssignment,
  defaultDueDate,
  emptySubmission,
  homeworkSummary,
  isEmptySubmission,
  isGraded,
  progressOf,
  studentsToFill,
  subjectOptionsForClass,
  validateAssignmentForm,
  type AssignmentForm,
} from "./assignments";
import type { AssignmentRecord, StudentRecord, SubmissionRecord } from "./db/types";

const st = (n: number, extra: Partial<StudentRecord> = {}): StudentRecord => ({ id: `5a-${n}`, classId: "5a", code: `5A-${n}`, order: n, familyName: "Lê", middleName: "Văn", givenName: `E${n}`, tags: [], flagged: false, ...extra });
const sub = (n: number, extra: Partial<SubmissionRecord> = {}): SubmissionRecord => ({ id: `bt-1_5a-${n}`, assignmentId: "bt-1", classId: "5a", studentId: `5a-${n}`, updatedAt: "x", ...extra });
const asg = (o: Partial<AssignmentRecord> = {}): AssignmentRecord => ({ id: "bt-1", classId: "5a", title: "Phiếu", subjectId: "toan", status: "assigned", assignedAt: "2026-12-01", dueDate: "2026-12-03", createdAt: "x", updatedAt: "x", ...o });

describe("assignmentBucket", () => {
  it("nháp, đã giao (chưa đến hạn), cần chấm (đến hạn hoặc thu sớm), đã chấm", () => {
    expect(assignmentBucket(asg({ status: "draft" }), "2026-12-02")).toBe("draft");
    expect(assignmentBucket(asg(), "2026-12-02")).toBe("given");
    expect(assignmentBucket(asg(), "2026-12-03")).toBe("need"); // đúng ngày hạn → cần chấm
    expect(assignmentBucket(asg(), "2026-12-20")).toBe("need"); // không có "quá hạn"
    expect(assignmentBucket(asg({ collectedAt: "2026-12-02" }), "2026-12-02")).toBe("need");
    expect(assignmentBucket(asg({ doneAt: "2026-12-04" }), "2026-12-02")).toBe("done");
    expect(assignmentBucket(asg({ doneAt: "2026-12-04", status: "draft" }), "2026-12-05")).toBe("draft");
  });
});

describe("tiến độ chấm", () => {
  const students = [st(1), st(2), st(3), st(4)];
  it("đếm đã chấm, chưa nộp, còn lại; mẫu số là số bài đã nộp", () => {
    const p = progressOf(students, [sub(1, { level: "tot" }), sub(2, { comment: "Gọn" }), sub(3, { notSubmitted: true })]);
    expect(p).toEqual({ total: 4, notSubmitted: 1, submitted: 3, graded: 2, pending: 1, percent: 67 });
  });
  it("em chưa nộp mà có mức cũ vẫn không tính là đã chấm; em đã chuyển đi/không còn trong lớp bị bỏ qua", () => {
    const p = progressOf([st(1)], [sub(1, { level: "dat", notSubmitted: true }), sub(9, { level: "tot" })]);
    expect(p).toMatchObject({ total: 1, notSubmitted: 1, graded: 0, submitted: 0, percent: 0 });
  });
  it("lớp trống không chia cho 0", () => {
    expect(progressOf([], [])).toMatchObject({ total: 0, percent: 0, pending: 0 });
  });
  it("studentsToFill: chỉ em chưa có mức và không Chưa nộp (không ghi đè)", () => {
    expect(studentsToFill(students, [sub(1, { level: "luyen" }), sub(2, { notSubmitted: true }), sub(3, { comment: "x" })])).toEqual(["5a-3", "5a-4"]);
  });
  it("isGraded", () => {
    expect(isGraded(undefined)).toBe(false);
    expect(isGraded(sub(1, { comment: "  " }))).toBe(false);
    expect(isGraded(sub(1, { level: "dat" }))).toBe(true);
  });
});

describe("applySubmissionPatch", () => {
  const base = emptySubmission("bt-1", "5a", "5a-1", "t0");
  it("đặt mức, nhận xét, chưa nộp; xoá mức; bản ghi rỗng được nhận ra", () => {
    let s = applySubmissionPatch(base, { type: "level", level: "tot" }, "t1");
    expect(s).toMatchObject({ level: "tot", updatedAt: "t1" });
    s = applySubmissionPatch(s, { type: "comment", text: "  Gọn  " }, "t2");
    expect(s.comment).toBe("Gọn");
    s = applySubmissionPatch(s, { type: "notSubmitted", value: true }, "t3");
    expect(s.notSubmitted).toBe(true);
    s = applySubmissionPatch(s, { type: "notSubmitted", value: false }, "t4");
    expect(s).not.toHaveProperty("notSubmitted");
    s = applySubmissionPatch(s, { type: "level", level: null }, "t5");
    s = applySubmissionPatch(s, { type: "comment", text: "   " }, "t6");
    expect(isEmptySubmission(s)).toBe(true);
  });
  it("không có điểm số: chỉ nhận 3 mức; nhận xét tối đa 200 ký tự", () => {
    expect(() => applySubmissionPatch(base, { type: "level", level: "9" as never }, "t")).toThrow();
    expect(() => applySubmissionPatch(base, { type: "comment", text: "x".repeat(201) }, "t")).toThrow(/200/);
    expect(Object.keys(applySubmissionPatch(base, { type: "level", level: "dat" }, "t"))).not.toContain("score");
  });
});

describe("biểu mẫu bài tập", () => {
  const form: AssignmentForm = { title: "Phiếu", classId: "5a", subjectId: "toan", description: "", assignedAt: "2026-12-01", dueDate: "2026-12-03", lessonPlanId: "", resourceId: "" };
  it("hợp lệ; thiếu tên/lớp/môn; hạn thu trước ngày giao; ngày không có thật", () => {
    expect(validateAssignmentForm(form)).toEqual({});
    expect(validateAssignmentForm({ ...form, title: " " }).title).toBeDefined();
    expect(validateAssignmentForm({ ...form, classId: "" }).classId).toBeDefined();
    expect(validateAssignmentForm({ ...form, subjectId: "" }).subjectId).toBeDefined();
    expect(validateAssignmentForm({ ...form, dueDate: "2026-11-30" }).dueDate).toMatch(/trước ngày giao/);
    expect(validateAssignmentForm({ ...form, dueDate: "2026-02-31" }).dueDate).toBeDefined();
    expect(validateAssignmentForm({ ...form, dueDate: "2026-12-01" })).toEqual({}); // cùng ngày được
    expect(validateAssignmentForm({ ...form, description: "x".repeat(1001) }).description).toBeDefined();
  });
  it("hạn mặc định sau 2 ngày, bỏ cuối tuần", () => {
    expect(defaultDueDate("2026-12-02")).toBe("2026-12-04"); // thứ Tư → thứ Sáu
    expect(defaultDueDate("2026-12-03")).toBe("2026-12-07"); // thứ Năm → thứ Bảy → thứ Hai
    expect(defaultDueDate("2026-12-04")).toBe("2026-12-07");
  });
  it("tạo bài: giữ tên bài khi giáo án đã xoá; sửa giữ ngày thu/chấm xong của bài đã giao", () => {
    const old = asg({ lessonTitle: "Bài 26", collectedAt: "2026-12-02", doneAt: "2026-12-04", createdAt: "c", isSample: true });
    const a = buildAssignment(form, "assigned", new Date(2026, 11, 5), "bt-1", old);
    expect(a).toMatchObject({ lessonTitle: "Bài 26", collectedAt: "2026-12-02", doneAt: "2026-12-04", createdAt: "c", isSample: true });
    expect(a).not.toHaveProperty("lessonPlanId");
    const draft = buildAssignment(form, "draft", new Date(2026, 11, 5), "bt-1", old);
    expect(draft).not.toHaveProperty("doneAt");
    const linked = buildAssignment({ ...form, lessonPlanId: "lp-1" }, "assigned", new Date(2026, 11, 5), "bt-2", undefined, "Bài 26. Hình thang");
    expect(linked).toMatchObject({ lessonPlanId: "lp-1", lessonTitle: "Bài 26. Hình thang" });
  });
  it("môn chọn được: lớp bộ môn chỉ môn của mình", () => {
    expect(subjectOptionsForClass({ role: "subject", subjectId: "khoa-hoc" }).map((s) => s.id)).toEqual(["khoa-hoc"]);
    expect(subjectOptionsForClass({ role: "homeroom" }).length).toBeGreaterThan(3);
  });
});

describe("homeworkSummary", () => {
  it("đếm theo tab và số bài còn phải chấm (cho Trang chủ)", () => {
    const students = [st(1), st(2), st(3)];
    const data = {
      students,
      assignments: [asg({ id: "bt-1" }), asg({ id: "bt-2", dueDate: "2026-12-20" }), asg({ id: "bt-3", doneAt: "2026-12-04" }), asg({ id: "bt-4", status: "draft" })],
      submissions: [sub(1, { level: "tot" }), { ...sub(2, { notSubmitted: true }), id: "bt-1_5a-2" }],
    };
    const s = homeworkSummary(data, "2026-12-05");
    expect(s).toMatchObject({ need: 1, given: 1, done: 1, draft: 1, pendingStudents: 1 });
    expect(s.needList[0].assignment.id).toBe("bt-1");
    expect(s.needList[0].progress).toMatchObject({ graded: 1, notSubmitted: 1, pending: 1 });
  });
});
