/**
 * Số liệu tóm tắt một lớp cho trang Báo cáo (M8). Chỉ SỐ LƯỢNG và tiến độ của cả lớp:
 * không xếp hạng, không so sánh học sinh, không nêu tên em nào. Hàm thuần → test được.
 */
import { ACTIVE_ASSESSMENT_CONFIG, type AssessmentConfig } from "@/config/assessment";
import { assignmentBucket, type HomeworkBucket } from "./assignments";
import { hasAnyContent, periodsWithData } from "./assessment";
import { activeStudents, classSize } from "./classroom";
import type { AppData } from "./db/types";
import { appliesToClass, countByStatus, type HandoverCounts } from "./handover";

export interface ClassReportSummary {
  classId: string;
  className: string;
  homeroom: boolean;
  enrolled: number;
  maxSize: number;
  /** Điểm danh trong tháng hiện tại: số buổi đã điểm danh và số lượt vắng/muộn (cộng của cả lớp) */
  attendance: { month: string; sessions: number; excused: number; unexcused: number; late: number };
  /** Giáo án của lớp */
  plans: { total: number; taught: number; draft: number };
  /** Sổ theo dõi: kỳ mới nhất có dữ liệu và số em đã có kết quả ở kỳ đó */
  results: { periodId: string | null; periodLabel: string | null; withResults: number; total: number };
  /** Bài tập của lớp theo tab */
  homework: Record<HomeworkBucket, number>;
  /** Phiếu bàn giao lên lớp 6 (chỉ lớp chủ nhiệm khối cuối cấp) */
  handover: HandoverCounts | null;
}

export function buildClassReportSummary(data: AppData, classId: string, todayISO: string, config: AssessmentConfig = ACTIVE_ASSESSMENT_CONFIG): ClassReportSummary | null {
  const cls = data.classes.find((c) => c.id === classId);
  if (!cls) return null;
  const students = activeStudents(data, classId);
  const size = classSize(data, classId);

  const month = todayISO.slice(0, 7);
  const att = { month, sessions: 0, excused: 0, unexcused: 0, late: 0 };
  for (const a of data.attendance) {
    if (a.classId !== classId || !a.date.startsWith(month)) continue;
    att.sessions++;
    for (const mark of Object.values(a.records)) {
      if (mark === "P") att.excused++;
      else if (mark === "K") att.unexcused++;
      else if (mark === "M") att.late++;
    }
  }

  const plans = data.lessonPlans.filter((p) => p.classId === classId);
  const taught = plans.filter((p) => p.status === "taught").length;

  const withData = periodsWithData(config, data.results, classId);
  const periodId = withData.length ? withData[withData.length - 1] : null;
  const withResults = periodId ? students.filter((s) => data.results.some((r) => r.studentId === s.id && r.periodId === periodId && hasAnyContent(r))).length : 0;

  const homework: Record<HomeworkBucket, number> = { draft: 0, need: 0, given: 0, done: 0 };
  for (const a of data.assignments) if (a.classId === classId) homework[assignmentBucket(a, todayISO)]++;

  return {
    classId,
    className: cls.name,
    homeroom: cls.role === "homeroom",
    enrolled: size.count,
    maxSize: size.max,
    attendance: att,
    plans: { total: plans.length, taught, draft: plans.length - taught },
    results: { periodId, periodLabel: config.periods.find((p) => p.id === periodId)?.label ?? null, withResults, total: students.length },
    homework,
    handover: appliesToClass(cls) ? countByStatus(students, data.handovers) : null,
  };
}
