import { describe, expect, it } from "vitest";
import { checkSchoolYear, isMonday, startYearOf, type SchoolYearContext, type SchoolYearInput } from "./school-year";

const CURRENT: SchoolYearInput = { week1Start: "2026-09-07", periodTimes: ["07:30", "08:10", "09:00", "09:40", "14:00", "14:40", "15:20"], periodMinutes: 35, concernAbsenceThreshold: 3 };
const ctx = (o: Partial<SchoolYearContext> = {}): SchoolYearContext => ({ schoolYear: "2026-2027", current: CURRENT, schedule: [{ period: 1 }, { period: 7 }], lessonPlans: [], attendance: [], now: new Date(2026, 11, 2, 9, 0), ...o });

describe("ngày bắt đầu tuần 1", () => {
  it("Thứ Hai hợp lệ; ngày khác bị từ chối kèm tên thứ", () => {
    expect(isMonday("2026-09-07")).toBe(true);
    expect(isMonday("2026-09-08")).toBe(false);
    expect(isMonday("2026-02-31")).toBe(false);
    const c = checkSchoolYear({ ...CURRENT, week1Start: "2026-09-08" }, ctx());
    expect(c.ok).toBe(false);
    expect(c.errors.week1Start).toMatch(/Thứ Hai.*Thứ Ba/);
    expect(checkSchoolYear({ ...CURRENT, week1Start: "" }, ctx()).errors.week1Start).toBeDefined();
  });
  it("sai năm học là lỗi; ngoài khoảng tháng 8–giữa tháng 10 chỉ cảnh báo", () => {
    expect(checkSchoolYear({ ...CURRENT, week1Start: "2025-09-08" }, ctx()).errors.week1Start).toMatch(/năm 2026/);
    const early = checkSchoolYear({ ...CURRENT, week1Start: "2026-06-01" }, ctx());
    expect(early.ok).toBe(true);
    expect(early.warnings.length).toBe(1);
    expect(checkSchoolYear({ ...CURRENT, week1Start: "2026-08-31" }, ctx()).warnings).toEqual([]);
    expect(startYearOf("2026-2027")).toBe(2026);
  });
  it("báo ảnh hưởng: tuần hiện tại đổi, giáo án/lịch dời, điểm danh không đổi", () => {
    const c = checkSchoolYear({ ...CURRENT, week1Start: "2026-09-14" }, ctx({ lessonPlans: [{ periods: [] }], attendance: [{ date: "2026-09-10" }, { date: "2026-10-01" }] }));
    expect(c.ok).toBe(true);
    expect(c.changed).toBe(true);
    expect(c.impacts[0]).toMatch(/tuần 13.*tuần 12/);
    expect(c.impacts.join(" ")).toMatch(/1 bản điểm danh nằm trước tuần 1 mới/);
    expect(c.impacts.join(" ")).toMatch(/Giáo án \(1\)/);
  });
  it("không đổi gì thì changed = false và không có ảnh hưởng", () => {
    const c = checkSchoolYear({ ...CURRENT }, ctx());
    expect(c).toMatchObject({ ok: true, changed: false, impacts: [], warnings: [] });
  });
});

describe("giờ tiết, thời lượng, ngưỡng", () => {
  it("giờ sai định dạng", () => {
    const c = checkSchoolYear({ ...CURRENT, periodTimes: ["7h30", "08:10"] }, ctx({ schedule: [] }));
    expect(c.errors.periodRows[0]).toMatch(/07:30/);
    expect(c.ok).toBe(false);
  });
  it("tiết sau phải bắt đầu khi tiết trước đã kết thúc", () => {
    const c = checkSchoolYear({ ...CURRENT, periodTimes: ["07:30", "07:50", "09:00"], periodMinutes: 35 }, ctx({ schedule: [] }));
    expect(c.errors.periodRows[1]).toMatch(/08:05/);
    expect(c.errors.periodRows[2]).toBeUndefined();
    // Bằng đúng giờ kết thúc là được
    expect(checkSchoolYear({ ...CURRENT, periodTimes: ["07:30", "08:05"], periodMinutes: 35 }, ctx({ schedule: [] })).ok).toBe(true);
  });
  it("tăng thời lượng làm tiết chồng nhau", () => {
    const c = checkSchoolYear({ ...CURRENT, periodMinutes: 50 }, ctx());
    expect(c.ok).toBe(false);
    expect(Object.keys(c.errors.periodRows).length).toBeGreaterThan(0);
  });
  it("thời lượng và ngưỡng ngoài khoảng, không phải số nguyên", () => {
    expect(checkSchoolYear({ ...CURRENT, periodMinutes: 10 }, ctx()).errors.periodMinutes).toBeDefined();
    expect(checkSchoolYear({ ...CURRENT, periodMinutes: 35.5 }, ctx()).errors.periodMinutes).toBeDefined();
    expect(checkSchoolYear({ ...CURRENT, periodMinutes: Number.NaN }, ctx()).errors.periodMinutes).toBeDefined();
    expect(checkSchoolYear({ ...CURRENT, concernAbsenceThreshold: 0 }, ctx()).errors.concernAbsenceThreshold).toBeDefined();
    expect(checkSchoolYear({ ...CURRENT, concernAbsenceThreshold: 32 }, ctx()).errors.concernAbsenceThreshold).toBeDefined();
    const ok = checkSchoolYear({ ...CURRENT, concernAbsenceThreshold: 5 }, ctx());
    expect(ok.ok).toBe(true);
    expect(ok.impacts.join(" ")).toMatch(/≥ 5 buổi/);
  });
  it("số tiết 1–10; bỏ tiết đang có trong Lịch dạy hoặc giáo án thì bị chặn", () => {
    expect(checkSchoolYear({ ...CURRENT, periodTimes: [] }, ctx()).errors.periods).toBeDefined();
    expect(checkSchoolYear({ ...CURRENT, periodTimes: Array.from({ length: 11 }, (_, i) => `${String(6 + i).padStart(2, "0")}:00`) }, ctx()).errors.periods).toBeDefined();
    const dropped = checkSchoolYear({ ...CURRENT, periodTimes: CURRENT.periodTimes.slice(0, 4) }, ctx()); // lịch có tiết 7
    expect(dropped.ok).toBe(false);
    expect(dropped.errors.periods).toMatch(/1 tiết trong Lịch dạy/);
    const byPlan = checkSchoolYear({ ...CURRENT, periodTimes: CURRENT.periodTimes.slice(0, 4) }, ctx({ schedule: [], lessonPlans: [{ periods: [{ objectives: "", materialsTeacher: "", materialsStudent: "", activities: [], reflection: "", slot: { weekday: 1, period: 6 } }] }] }));
    expect(byPlan.errors.periods).toMatch(/1 giáo án/);
    // Bỏ tiết không ai dùng thì được
    expect(checkSchoolYear({ ...CURRENT, periodTimes: CURRENT.periodTimes.slice(0, 6) }, ctx({ schedule: [{ period: 1 }] })).ok).toBe(true);
  });
  it("thêm tiết được; đổi giờ báo tính lại", () => {
    const c = checkSchoolYear({ ...CURRENT, periodTimes: [...CURRENT.periodTimes, "16:00"] }, ctx());
    expect(c.ok).toBe(true);
    expect(c.impacts.join(" ")).toMatch(/Giờ các tiết/);
  });
});
