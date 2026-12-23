import { describe, expect, it } from "vitest";
import { validateScore, ACTIVE_ASSESSMENT_CONFIG, subjectHasTest } from "@/config/assessment";
import { validateLoginInput } from "@/lib/client/session";
import { SCHOOL_RULES, effectiveMaxClassSize, isValidMaxClassSize } from "@/config/school-rules";
import { SAMPLE_TIPS } from "@/data/sample/static-cards";
import { buildDashboard, concernStudents, oversizedClasses } from "./dashboard";
import { schoolWeekNumber } from "./date";
import { buildSampleData } from "./db/seed";
import { applyChange, changeOccurrence, slotIdGenerator } from "./schedule";

const WED_0915 = new Date(2026, 11, 2, 9, 15); // Thứ Tư 02/12/2026
const WED_0700 = new Date(2026, 11, 2, 7, 0);
const SUN = new Date(2026, 11, 6, 10, 0);

describe("Dữ liệu mẫu", () => {
  const data = buildSampleData(WED_0915);
  it("lớp 5A có 35 học sinh (không vượt sĩ số tối đa), mã không trùng", () => {
    const s5a = data.students.filter((s) => s.classId === "5a" && !s.leftAt);
    expect(s5a).toHaveLength(35);
    expect(data.students.filter((s) => s.classId === "5a" && s.leftAt)).toHaveLength(1); // Phùng Gia Khang đã chuyển đi
    expect(data.students.filter((s) => s.classId === "5b")).toHaveLength(36); // minh hoạ cảnh báo vượt sĩ số
    expect(data.students.filter((s) => s.classId === "5c")).toHaveLength(33);
    expect(new Set(data.students.map((s) => s.id)).size).toBe(data.students.length);
  });
  it("cùng thời điểm → cùng dữ liệu (ổn định cho demo)", () => {
    expect(buildSampleData(WED_0915)).toEqual(data);
  });
  it("số điện thoại phụ huynh dùng đầu số 0123 đã ngừng dùng", () => {
    expect(data.students.every((s) => s.guardian?.phone?.startsWith("0123") && s.guardian.phone.length === 10)).toBe(true);
  });
});

describe("Trang chủ", () => {
  it("sau 07:32 ngày thường: đã điểm danh 33/35 (1 P, 1 K)", () => {
    const m = buildDashboard(buildSampleData(WED_0915), WED_0915);
    expect(m.attendance).toMatchObject({ taken: true, total: 35, present: 33, excused: 1, unexcused: 1 });
    expect(m.presentRate).toBe(94);
    expect(m.classCount).toBe(3);
    expect(m.totalStudents).toBe(35 + 36 + 33); // không tính em đã chuyển đi
    expect(m.attendance?.late).toBe(1); // Lâm Tuấn Kiệt đi muộn, vẫn tính có mặt
    expect(m.reminders.find((r) => r.id === "attendance")).toBeUndefined();
  });

  it("trước giờ điểm danh: chưa điểm danh + có nhắc việc", () => {
    const m = buildDashboard(buildSampleData(WED_0700), WED_0700);
    expect(m.attendance?.taken).toBe(false);
    expect(m.reminders.map((r) => r.id)).toContain("attendance");
    expect(m.reminders.map((r) => r.id)).toContain("backup"); // chưa sao lưu lần nào
  });

  it("Cần quan tâm (dữ liệu mẫu): 3 em được gắn cờ, Đức Anh thêm lý do vắng khi đủ ngưỡng", () => {
    const data = buildSampleData(WED_0915);
    const c = concernStudents(data, "5a", WED_0915);
    expect(c.map((x) => x.student.id).sort()).toEqual(["5a-004", "5a-012", "5a-025"]);
    const mid = new Date(2026, 11, 16, 9, 15); // giữa tháng: 3 ngày vắng gần nhất + hôm nay cùng tháng 12
    const c2 = concernStudents(buildSampleData(mid), "5a", mid);
    expect(c2.find((x) => x.student.id === "5a-004")?.reasons).toEqual(["Vắng 4 buổi trong tháng", "GV gắn cờ"]);
  });

  it("Cần quan tâm: vắng ≥ ngưỡng (3) trong tháng mới tính, tháng trước không tính", () => {
    const base = buildSampleData(WED_0915);
    const data = { ...base, attendance: [] as typeof base.attendance };
    const mk = (date: string, sid: string) => ({ id: "5a_" + date, classId: "5a", date, records: { [sid]: "P" as const }, savedAt: "" });
    data.attendance = [mk("2026-12-01", "5a-020"), mk("2026-12-02", "5a-020"), mk("2026-11-30", "5a-020"), mk("2026-11-27", "5a-020")];
    expect(concernStudents(data, "5a", WED_0915).some((x) => x.student.id === "5a-020")).toBe(false); // 2 buổi trong tháng 12
    data.attendance.push(mk("2026-12-03", "5a-020"));
    const thu = new Date(2026, 11, 3, 10, 0);
    expect(concernStudents(data, "5a", thu).find((x) => x.student.id === "5a-020")?.reasons).toEqual(["Vắng 3 buổi trong tháng"]);
  });

  it("lịch Thứ Tư theo thứ tự tiết, tiết 2 đang dạy lúc 08:15", () => {
    const now = new Date(2026, 11, 2, 8, 15);
    const m = buildDashboard(buildSampleData(now), now);
    expect(m.todaySlots.map((s) => s.period)).toEqual([1, 2, 3, 4, 5]);
    expect(m.todaySlots.map((s) => s.status)).toEqual(["past", "now", "upcoming", "upcoming", "upcoming"]);
    expect(m.homeroomPeriodsToday).toBe(4);
  });

  it("tên bài lấy từ giáo án đã gắn vào tiết (lịch dạy thật)", () => {
    const m = buildDashboard(buildSampleData(WED_0915), WED_0915);
    expect(m.week).toBe(schoolWeekNumber(WED_0915, "2026-09-07"));
    const toan = m.todaySlots.find((s) => s.subjectId === "toan");
    expect(toan?.lessonLabel).toMatch(/^Bài \d+\. /);
  });

  it("lịch hôm nay theo tuần: tiết chỉ một tuần thay tiết lặp; tiết chưa gắn giáo án được đánh dấu; họp không thuộc lớp", () => {
    const data = buildSampleData(WED_0915);
    const week = schoolWeekNumber(WED_0915, "2026-09-07");
    // Thứ Tư tiết 1 (Toán 5A, lặp): tuần này đổi thành Tiếng Việt, không có giáo án
    const base = data.schedule.find((s) => s.id === "5a-t3-p1")!;
    const change = changeOccurrence(base, week, "week", { subjectId: "tieng-viet", classId: "5a" }, slotIdGenerator(WED_0915));
    data.schedule = applyChange(data.schedule, change);
    data.lessonPlans = [];
    const first = buildDashboard(data, WED_0915).todaySlots.find((s) => s.period === 1)!;
    expect(first.subjectId).toBe("tieng-viet");
    expect(first.needsPlan).toBe(true);
    expect(first.lessonLabel).toBeUndefined();
    // Tuần sau vẫn là Toán
    const next = new Date(2026, 11, 9, 9, 15);
    expect(buildDashboard(buildSampleData(next), next).todaySlots.find((s) => s.period === 1)?.subjectId).toBe("toan");
    // Thứ Sáu có họp tổ (không thuộc lớp, không cần giáo án)
    const fri = new Date(2026, 11, 4, 9, 0);
    const meeting = buildDashboard(buildSampleData(fri), fri).todaySlots.find((s) => s.subjectId === "viec-khac")!;
    expect(meeting).toMatchObject({ subjectLabel: "Họp tổ chuyên môn", className: "", needsPlan: false });
  });

  it("Chủ nhật: không có tiết, không nhắc điểm danh", () => {
    const m = buildDashboard(buildSampleData(SUN), SUN);
    expect(m.isWeekend).toBe(true);
    expect(m.todaySlots).toHaveLength(0);
    expect(m.reminders.find((r) => r.id === "attendance")).toBeUndefined();
  });

  it("đã xoá dữ liệu mẫu: không lỗi, số liệu bằng 0", () => {
    const data = { ...buildSampleData(WED_0915), classes: [], students: [], attendance: [], schedule: [], comments: [] };
    const m = buildDashboard(data, WED_0915);
    expect(m.homeroom).toBeNull();
    expect(m.totalStudents).toBe(0);
    expect(m.todaySlots).toEqual([]);
  });
});

describe("Tuần học", () => {
  it("tuần 1 bắt đầu 07/09/2026", () => {
    expect(schoolWeekNumber(new Date(2026, 8, 7), "2026-09-07")).toBe(1);
    expect(schoolWeekNumber(new Date(2026, 8, 13), "2026-09-07")).toBe(1);
    expect(schoolWeekNumber(new Date(2026, 8, 14), "2026-09-07")).toBe(2);
    expect(schoolWeekNumber(new Date(2026, 8, 1), "2026-09-07")).toBe(0);
  });
});

describe("Đăng nhập giả lập", () => {
  it("nhận email hoặc mã GV hợp lệ", () => {
    expect(validateLoginInput("demo@sprout.vn", "sprout")).toBeNull();
    expect(validateLoginInput("GV0123", "x")).toBeNull();
  });
  it("từ chối ô trống / email sai", () => {
    expect(validateLoginInput("", "abc")).not.toBeNull();
    expect(validateLoginInput("demo@sprout.vn", "")).not.toBeNull();
    expect(validateLoginInput("demo@", "abc")).not.toBeNull();
    expect(validateLoginInput("a b", "abc")).not.toBeNull();
  });
});

describe("Cấu hình đánh giá tập trung", () => {
  const cfg = ACTIVE_ASSESSMENT_CONFIG;
  it("Toán, Tiếng Việt có KTĐK giữa kỳ; Khoa học thì không", () => {
    expect(subjectHasTest(cfg, "toan", "gk1")).toBe(true);
    expect(subjectHasTest(cfg, "tieng-viet", "gk2")).toBe(true);
    expect(subjectHasTest(cfg, "khoa-hoc", "gk1")).toBe(false);
    expect(subjectHasTest(cfg, "khoa-hoc", "ck1")).toBe(true);
    expect(subjectHasTest(cfg, "mi-thuat", "cn")).toBe(false);
  });
  it("điểm KTĐK: số nguyên 0–10", () => {
    expect(validateScore(cfg, "0")).toBeNull();
    expect(validateScore(cfg, "10")).toBeNull();
    expect(validateScore(cfg, "8,5")).toBe("Điểm bài kiểm tra là số nguyên từ 0 đến 10.");
    expect(validateScore(cfg, "11")).not.toBeNull();
    expect(validateScore(cfg, "-1")).not.toBeNull();
  });
});

describe("Sĩ số tối đa (khoản 3 Điều 16 Điều lệ trường, mặc định 35)", () => {
  it("dữ liệu mẫu: chỉ 5B (36 em) vượt 35, 5A đủ 35 vì em đã chuyển đi không tính", () => {
    const m = buildDashboard(buildSampleData(WED_0915), WED_0915);
    expect(m.maxClassSize).toBe(35);
    expect(m.oversizedClasses).toEqual([{ classId: "5b", className: "5B", count: 36, max: 35 }]);
  });

  it("lớp có 36 em → cảnh báo nhẹ", () => {
    const data = buildSampleData(WED_0915);
    const extra = { ...data.students.find((s) => s.id === "5a-001")!, id: "5a-036", code: "5A-036", order: 36 };
    data.students.push(extra);
    expect(oversizedClasses(data)).toEqual([
      { classId: "5a", className: "5A", count: 36, max: 35 },
      { classId: "5b", className: "5B", count: 36, max: 35 },
    ]);
  });

  it("địa phương quy định thấp hơn (30) → 5A, 5B, 5C đều vượt", () => {
    const data = buildSampleData(WED_0915);
    data.settings = { ...data.settings!, maxClassSize: 30 };
    expect(oversizedClasses(data).map((x) => x.className)).toEqual(["5A", "5B", "5C"]);
  });

  it("thiếu cài đặt (file sao lưu cũ) hoặc giá trị lạ → dùng 35; không cho vượt 35", () => {
    expect(effectiveMaxClassSize(undefined)).toBe(35);
    expect(effectiveMaxClassSize(2.5)).toBe(35);
    expect(effectiveMaxClassSize(40)).toBe(35);
    expect(effectiveMaxClassSize(32)).toBe(32);
    expect(effectiveMaxClassSize(0)).toBe(35);
  });

  it("ô Sĩ số tối đa nhận số nguyên 1–35 (QA M-02, orchestrator chốt)", () => {
    expect(SCHOOL_RULES.maxClassSizeLimits).toEqual({ min: 1, max: 35 });
    for (const ok of [1, 5, 30, 35]) expect(isValidMaxClassSize(ok)).toBe(true);
    for (const bad of [0, 36, 60, 3.5, -1, "20", Number.NaN]) expect(isValidMaxClassSize(bad)).toBe(false);
    expect(effectiveMaxClassSize(5)).toBe(5);
  });
});

describe("Mẹo hôm nay (khoản 2 Điều 22)", () => {
  it("không thúc ép nhận xét định kỳ, không gợi ý xếp hạng", () => {
    for (const tip of SAMPLE_TIPS) {
      expect(tip).not.toMatch(/mỗi tuần|hằng tuần|nhận xét ngắn|xếp hạng|top|giỏi nhất/i);
    }
  });
});
