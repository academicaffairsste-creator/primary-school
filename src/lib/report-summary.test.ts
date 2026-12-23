import { describe, expect, it } from "vitest";
import { buildSampleData } from "./db/seed";
import { buildClassReportSummary } from "./report-summary";

const NOW = new Date(2026, 11, 2, 9, 15);

describe("số liệu tóm tắt lớp (Báo cáo)", () => {
  const d = buildSampleData(NOW);
  const s = buildClassReportSummary(d, "5a", "2026-12-02")!;

  it("sĩ số chỉ tính em đang học", () => {
    expect(s.enrolled).toBe(35);
    expect(s.maxSize).toBe(35);
    expect(s.homeroom).toBe(true);
    expect(s.className).toBe("5A");
  });
  it("điểm danh tháng này: cộng số buổi và số lượt vắng/muộn của cả lớp", () => {
    const month = d.attendance.filter((a) => a.classId === "5a" && a.date.startsWith("2026-12"));
    expect(s.attendance.sessions).toBe(month.length);
    const all = month.flatMap((a) => Object.values(a.records));
    expect(s.attendance.excused).toBe(all.filter((m) => m === "P").length);
    expect(s.attendance.unexcused).toBe(all.filter((m) => m === "K").length);
    expect(s.attendance.late).toBe(all.filter((m) => m === "M").length);
    expect(s.attendance.month).toBe("2026-12");
  });
  it("giáo án đã dạy / nháp của đúng lớp", () => {
    const mine = d.lessonPlans.filter((p) => p.classId === "5a");
    expect(s.plans).toEqual({ total: mine.length, taught: mine.filter((p) => p.status === "taught").length, draft: mine.filter((p) => p.status === "draft").length });
  });
  it("Sổ theo dõi: kỳ mới nhất có dữ liệu và số em đã có kết quả", () => {
    expect(s.results.periodId).toBe("gk1");
    expect(s.results.periodLabel).toBe("Giữa HK1");
    expect(s.results.total).toBe(35);
    expect(s.results.withResults).toBe(35);
  });
  it("bài tập theo tab và phiếu bàn giao (35 em; 1 đang soạn, 1 đã xong)", () => {
    expect(s.homework.need + s.homework.given + s.homework.done + s.homework.draft).toBe(d.assignments.filter((a) => a.classId === "5a").length);
    expect(s.handover).toEqual({ todo: 33, doing: 1, done: 1, total: 35 });
  });
  it("lớp dạy bộ môn không có phiếu bàn giao; lớp không có thì trả null", () => {
    expect(buildClassReportSummary(d, "5b", "2026-12-02")!.handover).toBeNull();
    expect(buildClassReportSummary(d, "khong-co", "2026-12-02")).toBeNull();
  });
  it("tóm tắt không chứa tên hay mã học sinh nào", () => {
    const json = JSON.stringify(s);
    for (const st of d.students.slice(0, 40)) {
      expect(json).not.toContain(st.code);
      expect(json).not.toContain(st.givenName + '"');
    }
  });
  it("lớp chưa có dữ liệu: các số về 0, kỳ trống", () => {
    const empty = { ...d, attendance: [], lessonPlans: [], results: [], assignments: [], handovers: [] };
    const e = buildClassReportSummary(empty, "5a", "2026-12-02")!;
    expect(e.attendance).toMatchObject({ sessions: 0, excused: 0, unexcused: 0, late: 0 });
    expect(e.plans).toEqual({ total: 0, taught: 0, draft: 0 });
    expect(e.results).toMatchObject({ periodId: null, withResults: 0 });
    expect(e.handover).toEqual({ todo: 35, doing: 0, done: 0, total: 35 });
  });
});
