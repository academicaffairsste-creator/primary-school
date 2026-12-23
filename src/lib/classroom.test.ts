import { describe, expect, it } from "vitest";
import {
  activeStudents,
  applyTransferOut,
  canTakeAttendanceOn,
  changedIds,
  checkTransferDate,
  classSize,
  draftFromRecord,
  draftToRecord,
  filterRoster,
  groupCounts,
  markOnDate,
  maskPhone,
  nextStudentIdentity,
  normalizeVN,
  setAllPresent,
  shiftSchoolDay,
  splitVietnameseName,
  studentMonthlyAttendance,
  studentsOnDate,
  summarizeDraft,
  summaryText,
  tagTone,
  undoTransferOut,
  weekDays,
  wouldExceed,
} from "./classroom";
import { attendanceFor, concernStudents, monthlyAbsences } from "./dashboard";
import { buildSampleData } from "./db/seed";
import type { AppData, AttendanceRecord, StudentRecord } from "./db/types";

const WED = new Date(2026, 11, 2, 9, 15); // Thứ Tư 02/12/2026
const data = buildSampleData(WED);
const s = (id: string) => data.students.find((x) => x.id === id)!;

describe("Danh sách và sĩ số", () => {
  it("5A: 35 đang học, em đã chuyển đi không tính nhưng vẫn còn hồ sơ", () => {
    expect(activeStudents(data, "5a")).toHaveLength(35);
    expect(data.students.some((x) => x.id === "5a-036" && x.leftAt)).toBe(true);
    expect(classSize(data, "5a")).toEqual({ count: 35, max: 35, over: false, free: 0 });
  });

  it("5B có 36/35 → vượt, 5C còn 2 chỗ", () => {
    expect(classSize(data, "5b")).toMatchObject({ count: 36, max: 35, over: true, free: 0 });
    expect(classSize(data, "5c")).toMatchObject({ count: 33, over: false, free: 2 });
  });

  it("sĩ số tối đa đọc từ cài đặt (30 → 5A vượt)", () => {
    const d: AppData = { ...data, settings: { ...data.settings!, maxClassSize: 30 } };
    expect(classSize(d, "5a")).toMatchObject({ max: 30, over: true });
  });

  it("thêm em thứ 36 vào 5A thì cảnh báo, thêm vào 5C thì không", () => {
    expect(wouldExceed(data, "5a")).toEqual({ next: 36, max: 35, exceeds: true });
    expect(wouldExceed(data, "5c")).toEqual({ next: 34, max: 35, exceeds: false });
  });
});

describe("Lọc và tìm", () => {
  const all = activeStudents(data, "5a").concat(data.students.filter((x) => x.id === "5a-036"));

  it("Tất cả không có em đã chuyển đi; Đã chuyển đi chỉ có em đã chuyển", () => {
    expect(filterRoster(all, { filter: "all" })).toHaveLength(35);
    expect(filterRoster(all, { filter: "left" }).map((x) => x.id)).toEqual(["5a-036"]);
  });

  it("Cần quan tâm = em được gắn cờ (+ em vắng nhiều nếu truyền vào)", () => {
    expect(filterRoster(all, { filter: "concern" }).map((x) => x.id)).toEqual(["5a-004", "5a-012", "5a-025"]);
    const withAbs = filterRoster(all, { filter: "concern", concernIds: new Set(["5a-020"]) }).map((x) => x.id);
    expect(withAbs).toContain("5a-020");
    expect(withAbs).toHaveLength(4);
  });

  it("lọc theo tổ", () => {
    expect(filterRoster(all, { filter: "group", group: 1 })).toHaveLength(9);
    expect(filterRoster(all, { filter: "group", group: 4 })).toHaveLength(8);
    expect([...groupCounts(all).entries()]).toEqual([[1, 9], [2, 9], [3, 9], [4, 8]]);
  });

  it("tìm tên không dấu, không phân biệt hoa thường, kết hợp với bộ lọc", () => {
    expect(normalizeVN("Đặng Phương Nhi")).toBe("dang phuong nhi");
    expect(filterRoster(all, { filter: "all", query: "khang" }).map((x) => x.id)).toEqual(["5a-001"]);
    expect(filterRoster(all, { filter: "all", query: "NGUYEN" }).length).toBeGreaterThanOrEqual(3);
    expect(filterRoster(all, { filter: "left", query: "khang" }).map((x) => x.id)).toEqual(["5a-036"]);
    expect(filterRoster(all, { filter: "concern", query: "khang" })).toHaveLength(0);
    expect(filterRoster(all, { filter: "all", query: "không có em này" })).toHaveLength(0);
  });
});

describe("Thêm học sinh: mã, STT, tên", () => {
  it("mã và STT kế tiếp không tái dùng số của em đã chuyển đi", () => {
    expect(nextStudentIdentity(data.students, "5a", "5A")).toEqual({ id: "5a-037", code: "5A-037", order: 37 });
    expect(nextStudentIdentity([], "5d", "5D")).toEqual({ id: "5d-001", code: "5D-001", order: 1 });
  });
  it("tách họ / đệm / tên", () => {
    expect(splitVietnameseName("  Nguyễn  Minh Khang ")).toEqual({ familyName: "Nguyễn", middleName: "Minh", givenName: "Khang" });
    expect(splitVietnameseName("Trương Long")).toEqual({ familyName: "Trương", middleName: "", givenName: "Long" });
    expect(splitVietnameseName("Khang")).toBeNull();
    expect(splitVietnameseName("   ")).toBeNull();
  });
  it("tag và SĐT", () => {
    expect(tagTone("Chăm chỉ")).toBe("positive");
    expect(tagTone("Cần luyện đọc")).toBe("support");
    expect(tagTone("Khác")).toBe("neutral");
    expect(maskPhone("0123100137")).toBe("0123 ••• 137");
  });
});

describe("Chuyển đi và hoàn tác", () => {
  const khang = s("5a-001");
  it("chuyển đi giữ hồ sơ, đổi sĩ số; hoàn tác trả đúng như cũ", () => {
    const out = applyTransferOut(khang, { date: "2026-12-02", toSchool: " Trường Hoa Sen ", note: "" });
    expect(out).toMatchObject({ id: "5a-001", leftAt: "2026-12-02", toSchool: "Trường Hoa Sen", tags: khang.tags, guardian: khang.guardian });
    expect(out.leaveNote).toBeUndefined();
    const d: AppData = { ...data, students: data.students.map((x) => (x.id === khang.id ? out : x)) };
    expect(classSize(d, "5a").count).toBe(34);
    expect(undoTransferOut(out)).toEqual(khang);
    expect("leftAt" in undoTransferOut(out)).toBe(false);
  });
  it("kiểm tra ngày chuyển đi", () => {
    expect(checkTransferDate(khang, "2026-12-02", "2026-12-02")).toEqual({ ok: true });
    expect(checkTransferDate(khang, "2026-12-03", "2026-12-02").ok).toBe(false);
    expect(checkTransferDate(khang, "", "2026-12-02").ok).toBe(false);
    const nhi = s("5a-035"); // vào lớp 05/10
    expect(checkTransferDate(nhi, "2026-10-04", "2026-12-02").ok).toBe(false);
    expect(checkTransferDate(nhi, "2026-10-05", "2026-12-02").ok).toBe(true);
  });
  it("em đã chuyển đi không còn trong điểm danh từ ngày chuyển, em chuyển đến chỉ tính từ ngày vào", () => {
    expect(studentsOnDate(data, "5a", "2026-10-01").some((x) => x.id === "5a-036")).toBe(true);
    expect(studentsOnDate(data, "5a", "2026-10-02").some((x) => x.id === "5a-036")).toBe(false);
    expect(studentsOnDate(data, "5a", "2026-10-04").some((x) => x.id === "5a-035")).toBe(false);
    expect(studentsOnDate(data, "5a", "2026-10-05").some((x) => x.id === "5a-035")).toBe(true);
    expect(studentsOnDate(data, "5a", "2026-12-02")).toHaveLength(35);
  });
});

describe("Điểm danh: bản nháp ↔ dữ liệu lưu", () => {
  const roster = studentsOnDate(data, "5a", "2026-12-02");
  const rec = data.attendance.find((a) => a.id === "5a_2026-12-02")!;

  it("đọc bản đã lưu hôm nay: 03 Có phép (Ốm), 04 Không phép, 22 Muộn → 33/35 có mặt", () => {
    const draft = draftFromRecord(roster, rec);
    expect(draft["5a-003"]).toEqual({ state: "V", sub: "P", reason: "Ốm" });
    expect(draft["5a-004"]).toMatchObject({ state: "V", sub: "K" });
    expect(draft["5a-022"].state).toBe("M");
    const sum = summarizeDraft(draft);
    expect(sum).toEqual({ total: 35, present: 33, absent: 2, excused: 1, unexcused: 1, late: 1 });
    expect(summaryText(sum)).toBe("Vắng 2 · Muộn 1");
  });

  it("Muộn vẫn tính có mặt; cả lớp có mặt → không có gì để ghi", () => {
    const all = setAllPresent(draftFromRecord(roster, rec));
    const sum = summarizeDraft(all);
    expect(sum).toMatchObject({ present: 35, absent: 0, late: 0 });
    expect(summaryText(sum)).toBe("Cả lớp có mặt");
    expect(draftToRecord(all)).toEqual({ records: {}, reasons: {} });
  });

  it("chưa điểm danh → mặc định cả lớp có mặt", () => {
    expect(summarizeDraft(draftFromRecord(roster, undefined)).present).toBe(35);
  });

  it("lưu: chỉ ghi em vắng (P/K) và muộn (M), lý do chỉ cho em vắng và bỏ khi rỗng", () => {
    const draft = draftFromRecord(roster, undefined);
    draft["5a-001"] = { state: "V", sub: "P", reason: "  Ốm  " };
    draft["5a-002"] = { state: "V", sub: "K", reason: "" };
    draft["5a-003"] = { state: "M", sub: "K", reason: "bỏ qua vì chỉ muộn" };
    expect(draftToRecord(draft)).toEqual({ records: { "5a-001": "P", "5a-002": "K", "5a-003": "M" }, reasons: { "5a-001": "Ốm" } });
  });

  it("vòng lưu → đọc lại không đổi", () => {
    const saved = draftFromRecord(roster, rec);
    const { records, reasons } = draftToRecord(saved);
    const again = draftFromRecord(roster, { ...rec, records, reasons });
    expect(again).toEqual(saved);
  });

  it("đếm số em đã đổi; đổi qua lại về như cũ thì không tính; lý do chỉ tính khi đang vắng", () => {
    const saved = draftFromRecord(roster, rec);
    expect(changedIds(saved, saved)).toEqual([]);
    const cur = structuredClone(saved);
    cur["5a-010"] = { state: "V", sub: "P", reason: "" };
    cur["5a-022"] = { state: "C", sub: "P", reason: "" };
    cur["5a-003"].reason = "Sốt";
    expect(changedIds(cur, saved).sort()).toEqual(["5a-003", "5a-010", "5a-022"]);
    cur["5a-010"] = { state: "C", sub: "K", reason: "x" }; // về có mặt: sub/lý do không quan trọng
    expect(changedIds(cur, saved)).not.toContain("5a-010");
  });

  it("chặn ngày tương lai", () => {
    expect(canTakeAttendanceOn("2026-12-02", "2026-12-02").ok).toBe(true);
    expect(canTakeAttendanceOn("2026-12-01", "2026-12-02").ok).toBe(true);
    expect(canTakeAttendanceOn("2026-12-03", "2026-12-02").ok).toBe(false);
    expect(canTakeAttendanceOn("", "2026-12-02").ok).toBe(false);
  });

  it("ngày học liền trước/sau bỏ qua cuối tuần", () => {
    expect(shiftSchoolDay("2026-12-02", -1)).toBe("2026-12-01");
    expect(shiftSchoolDay("2026-11-30", -1)).toBe("2026-11-27"); // Thứ Hai → Thứ Sáu
    expect(shiftSchoolDay("2026-11-27", 1)).toBe("2026-11-30");
  });
});

describe("Điểm danh: tổng hợp (Muộn không phải vắng)", () => {
  it("dashboard.attendanceFor: 33/35 có mặt, muộn 1 nằm trong có mặt", () => {
    expect(attendanceFor(data, "5a", "2026-12-02")).toMatchObject({ taken: true, total: 35, present: 33, excused: 1, unexcused: 1, late: 1 });
  });
  it("tổng buổi vắng trong tháng không đếm Muộn", () => {
    const d: AppData = {
      ...data,
      attendance: [{ id: "5a_2026-12-02", classId: "5a", date: "2026-12-02", records: { "5a-001": "M", "5a-002": "P" }, savedAt: WED.toISOString() } as AttendanceRecord],
    };
    const m = monthlyAbsences(d, "5a", WED);
    expect(m.get("5a-001")).toBeUndefined();
    expect(m.get("5a-002")).toEqual({ total: 1, P: 1, K: 0 });
  });
  it("Muộn nhiều lần không làm em thành 'Cần quan tâm'", () => {
    const recs: AttendanceRecord[] = ["01", "02", "03", "04"].map((dd) => ({ id: `5a_2026-12-${dd}`, classId: "5a", date: `2026-12-${dd}`, records: { "5a-020": "M" }, savedAt: "" }));
    const d: AppData = { ...data, attendance: recs };
    expect(concernStudents(d, "5a", WED).some((c) => c.student.id === "5a-020")).toBe(false);
  });
  it("em đã chuyển đi không còn trong 'Cần quan tâm'", () => {
    const d: AppData = { ...data, students: data.students.map((x) => (x.id === "5a-004" ? { ...x, leftAt: "2026-12-02" } : x)) };
    expect(concernStudents(d, "5a", WED).some((c) => c.student.id === "5a-004")).toBe(false);
  });
});

describe("Ô tuần và điểm danh theo tháng của một em", () => {
  it("tuần của 02/12 là 30/11 → 04/12", () => {
    expect(weekDays("2026-12-02")).toEqual(["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"]);
    expect(weekDays("2026-12-06")[0]).toBe("2026-11-30"); // Chủ nhật vẫn thuộc tuần đó
  });
  it("markOnDate: có mặt mặc định, ngày chưa điểm danh hoặc ngoài danh sách là null", () => {
    expect(markOnDate(data, s("5a-003"), "5a", "2026-12-02")).toBe("P");
    expect(markOnDate(data, s("5a-022"), "5a", "2026-12-02")).toBe("M");
    expect(markOnDate(data, s("5a-001"), "5a", "2026-12-02")).toBe("C");
    expect(markOnDate(data, s("5a-001"), "5a", "2026-12-05")).toBeNull();
    expect(markOnDate(data, s("5a-035"), "5a", "2026-10-01")).toBeNull();
  });
  it("Nguyễn Minh Khang: vắng có phép 15/10 (Ốm), đi muộn 19/11 (tính có mặt)", () => {
    const months = studentMonthlyAttendance(data, s("5a-001"));
    const oct = months.find((m) => m.month === "2026-10")!;
    expect(oct.absences).toEqual([{ date: "2026-10-15", mark: "P", reason: "Ốm" }]);
    expect(oct.present).toBe(oct.days - 1);
    const nov = months.find((m) => m.month === "2026-11")!;
    expect(nov.late).toEqual([{ date: "2026-11-19" }]);
    expect(nov.present).toBe(nov.days - nov.absences.length);
  });
  it("Đặng Phương Nhi chỉ có điểm danh từ ngày chuyển đến 05/10", () => {
    const months = studentMonthlyAttendance(data, s("5a-035"));
    expect(months[0].month).toBe("2026-10");
    const total = months.reduce((n, m) => n + m.days, 0);
    const sept = data.attendance.filter((a) => a.date < "2026-10-05").length;
    expect(total).toBe(data.attendance.length - sept);
  });
});

describe("Cho StudentRecord rời rạc", () => {
  it("giữ nguyên các trường khác khi gắn/bỏ chuyển đi", () => {
    const base: StudentRecord = { id: "x-001", classId: "x", code: "X-001", order: 1, familyName: "A", middleName: "B", givenName: "C", tags: [], flagged: false };
    expect(undoTransferOut(applyTransferOut(base, { date: "2026-01-01" }))).toEqual(base);
  });
});
