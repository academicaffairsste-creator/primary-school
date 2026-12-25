/**
 * Tính trước việc "Xoá dữ liệu mẫu" (hàm thuần). Repository dùng `next` để ghi, hộp thoại dùng `report` để báo trước,
 * nên điều giáo viên đọc được luôn đúng với điều sẽ xảy ra.
 *
 * Quy tắc:
 * - Xoá bản ghi có cờ isSample, và bản ghi thuộc lớp/học sinh mẫu bị xoá.
 * - Lớp mẫu được GIỮ (bỏ cờ mẫu) khi còn thứ giáo viên tự thêm nằm trong đó: học sinh, giáo án, ghi chép, bài tập, lần giao trắc nghiệm.
 * - Học sinh mẫu mà giáo viên đã ghi trao đổi với phụ huynh được GIỮ.
 * - Thứ được giữ không bao giờ trỏ tới thứ đã xoá (nếu không, file sao lưu sau đó sẽ không khôi phục được).
 */
import type { AppData, AttendanceMark } from "./types";

export interface ClearSampleReport {
  keptClasses: { name: string; students: number; lessonPlans: number; homeroomNotes: number; assignments: number; quizAssignments: number; parentContacts: number }[];
  /** Lần giao trắc nghiệm được giữ: còn bao nhiêu em trong lớp, bao nhiêu bài làm bị xoá theo học sinh mẫu */
  keptQuizzes: { title: string; className: string; studentsLeft: number; attemptsKept: number; attemptsLost: number }[];
  /** Phần không mang cờ mẫu (giáo viên tự nhập) nhưng gắn với lớp/học sinh mẫu nên mất theo */
  lost: { attendance: number; comments: number; schedule: number; results: number; exemptions: number; submissions: number; quizAttempts: number };
}

const real = (r: { isSample?: boolean }) => !r.isSample;

export function planClearSample(data: AppData): { next: AppData; report: ClearSampleReport } {
  // --- Học sinh ---
  const contacted = new Set(data.parentContacts.filter(real).map((c) => c.studentId));
  const students = data.students.filter((s) => real(s) || contacted.has(s.id)).map((s) => (s.isSample ? { ...s, isSample: false } : s));
  const studentIds = new Set(students.map((s) => s.id));

  // --- Bài tập / lần giao: bản mẫu đã có kết quả thật của em còn lại thì giữ ---
  const heldBy = (rows: { isSample?: boolean; studentId: string; assignmentId: string }[]) => new Set(rows.filter((x) => real(x) && studentIds.has(x.studentId)).map((x) => x.assignmentId));
  const heldAssignments = heldBy(data.submissions);
  const heldQuizzes = heldBy(data.quizAttempts);
  const unflag = <T extends { isSample?: boolean }>(r: T): T => (r.isSample ? { ...r, isSample: false } : r);

  const planIds = new Set(data.lessonPlans.filter(real).map((p) => p.id));
  const planTitle = new Map(data.lessonPlans.map((p) => [p.id, p.title]));
  const resources = data.resources.filter(real);
  const resourceIds = new Set(resources.map((r) => r.id));

  const lessonPlans = data.lessonPlans.filter(real).map((p) => {
    if (!p.resourceIds?.some((id) => !resourceIds.has(id))) return p;
    const rest = p.resourceIds.filter((id) => resourceIds.has(id));
    return { ...p, resourceIds: rest.length ? rest : undefined };
  });
  const assignments = data.assignments
    .filter((a) => real(a) || heldAssignments.has(a.id))
    .map((a) => {
      const next = { ...unflag(a) };
      let changed = next.isSample !== a.isSample;
      if (next.lessonPlanId && !planIds.has(next.lessonPlanId)) {
        next.lessonTitle = next.lessonTitle ?? planTitle.get(next.lessonPlanId);
        delete next.lessonPlanId;
        changed = true;
      }
      if (next.resourceId && !resourceIds.has(next.resourceId)) {
        delete next.resourceId;
        changed = true;
      }
      return changed ? next : a;
    });
  const assignmentIds = new Set(assignments.map((a) => a.id));
  const quizAssignments = data.quizAssignments.filter((a) => real(a) || heldQuizzes.has(a.id)).map(unflag);
  const quizAssignmentIds = new Set(quizAssignments.map((a) => a.id));
  const homeroomNotes = data.homeroomNotes.filter(real).map((n) => (n.studentId && !studentIds.has(n.studentId) ? { ...n, studentId: undefined } : n));
  const parentContacts = data.parentContacts.filter((c) => real(c) && studentIds.has(c.studentId));

  // --- Lớp ---
  const used = new Set([...students, ...lessonPlans, ...homeroomNotes, ...assignments, ...quizAssignments].map((r) => r.classId));
  const classes = data.classes.filter((c) => real(c) || used.has(c.id)).map(unflag);
  const classIds = new Set(classes.map((c) => c.id));

  // --- Bản ghi theo em / theo lớp ---
  const ofStudent = (r: { isSample?: boolean; studentId: string }) => real(r) && studentIds.has(r.studentId);
  const attendance = data.attendance
    .filter((a) => real(a) && classIds.has(a.classId))
    .map((a) => {
      if (Object.keys(a.records).every((id) => studentIds.has(id)) && Object.keys(a.reasons ?? {}).every((id) => studentIds.has(id))) return a;
      const keep = <T,>(m: Record<string, T>) => Object.fromEntries(Object.entries(m).filter(([id]) => studentIds.has(id)));
      return { ...a, records: keep<AttendanceMark>(a.records), ...(a.reasons ? { reasons: keep(a.reasons) } : {}) };
    });
  // Lịch mẫu cũ (chưa có cờ): tiết "Họp tổ chuyên môn" không thuộc lớp nào có mã cố định.
  const schedule = data.schedule.filter((s) => real(s) && (s.classId === undefined ? s.id !== "viec-t5-p7" : classIds.has(s.classId)));

  const next: AppData = {
    ...data,
    meta: data.meta ? { ...data.meta, isSample: false } : null,
    teacher: data.teacher?.homeroomClassId && !classIds.has(data.teacher.homeroomClassId) ? { ...data.teacher, homeroomClassId: undefined } : data.teacher,
    classes,
    students,
    attendance,
    schedule,
    comments: data.comments.filter(ofStudent),
    lessonPlans,
    homeroomNotes,
    results: data.results.filter(ofStudent),
    exemptions: data.exemptions.filter(ofStudent),
    resources,
    assignments,
    submissions: data.submissions.filter((x) => ofStudent(x) && assignmentIds.has(x.assignmentId)),
    quizzes: data.quizzes.filter(real),
    quizAssignments,
    quizAttempts: data.quizAttempts.filter((x) => ofStudent(x) && quizAssignmentIds.has(x.assignmentId)),
    parentContacts,
  };

  const sampleClassIds = new Set(data.classes.filter((c) => c.isSample).map((c) => c.id));
  const inClass = (rows: { classId: string }[], id: string) => rows.filter((r) => r.classId === id).length;
  const lostOf = (key: "comments" | "schedule" | "results" | "exemptions" | "submissions" | "quizAttempts") => (data[key] as { isSample?: boolean }[]).filter(real).length - next[key].length;
  const report: ClearSampleReport = {
    keptClasses: classes
      .filter((c) => sampleClassIds.has(c.id))
      .map((c) => ({
        name: c.name,
        students: inClass(students, c.id),
        lessonPlans: inClass(lessonPlans, c.id),
        homeroomNotes: inClass(homeroomNotes, c.id),
        assignments: inClass(assignments, c.id),
        quizAssignments: inClass(quizAssignments, c.id),
        parentContacts: inClass(parentContacts, c.id),
      })),
    keptQuizzes: quizAssignments
      .filter((a) => sampleClassIds.has(a.classId))
      .map((a) => {
        const kept = next.quizAttempts.filter((t) => t.assignmentId === a.id).length;
        return {
          title: a.title,
          className: classes.find((c) => c.id === a.classId)?.name ?? "",
          studentsLeft: students.filter((s) => s.classId === a.classId && !s.leftAt).length,
          attemptsKept: kept,
          attemptsLost: data.quizAttempts.filter((t) => t.assignmentId === a.id).length - kept,
        };
      }),
    lost: {
      attendance: data.attendance.filter((a) => real(a) && (!classIds.has(a.classId) || Object.keys(a.records).some((id) => !studentIds.has(id)))).length,
      comments: lostOf("comments"),
      schedule: lostOf("schedule"),
      results: lostOf("results"),
      exemptions: lostOf("exemptions"),
      submissions: lostOf("submissions"),
      quizAttempts: lostOf("quizAttempts"),
    },
  };
  return { next, report };
}

const joinParts = (parts: [number, string][]) => parts.filter(([n]) => n > 0).map(([n, label]) => `${n} ${label}`).join(", ");

/** Câu báo trước cho hộp thoại "Xoá dữ liệu mẫu". Mảng rỗng = không có gì để báo. */
export function clearSampleNotes(r: ClearSampleReport): { kept: string[]; lost: string[] } {
  const kept = r.keptClasses.map((c) => {
    const why = joinParts([
      [c.students, "học sinh"],
      [c.lessonPlans, "giáo án"],
      [c.homeroomNotes, "ghi chép chủ nhiệm"],
      [c.assignments, "bài tập"],
      [c.quizAssignments, "lần giao trắc nghiệm"],
      [c.parentContacts, "lần trao đổi với phụ huynh"],
    ]);
    return `Lớp ${c.name} được giữ lại cùng ${why}.${c.students === 0 ? " Lớp này sẽ không còn học sinh nào." : ""}`;
  });
  const lost = r.keptQuizzes
    .filter((q) => q.attemptsLost > 0 || q.studentsLeft === 0)
    .map((q) => `Trắc nghiệm “${q.title}” (lớp ${q.className}) vẫn còn, nhưng ${q.attemptsLost > 0 ? `${q.attemptsLost} bài làm của học sinh mẫu bị xoá` : "chưa có bài làm nào"} và lớp còn ${q.studentsLeft} em.`);
  const l = r.lost;
  const other = joinParts([
    [l.attendance, "buổi điểm danh"],
    [l.comments, "nhận xét"],
    [l.schedule, "tiết trong lịch dạy"],
    [l.results, "bản ghi Sổ điểm"],
    [l.exemptions, "lần miễn môn"],
    [l.submissions, "bài đã chấm"],
    // Bài làm của các lần giao được giữ đã nói ở dòng riêng phía trên
    [l.quizAttempts - r.keptQuizzes.reduce((n, q) => n + q.attemptsLost, 0), "bài làm trắc nghiệm"],
  ]);
  if (other) lost.push(`Phần nhập cho học sinh hoặc lớp mẫu sẽ mất theo: ${other}.`);
  return { kept, lost };
}
