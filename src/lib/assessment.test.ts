import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { ACTIVE_ASSESSMENT_CONFIG as config, subjectHasTest } from "@/config/assessment";
import {
  applyResultPatch,
  canUseCommonExam,
  completionApplies,
  completionCounts,
  defaultPeriod,
  emptyQualityCells,
  emptyResult,
  indexResults,
  isCommonExam,
  missingForSubject,
  nextQualityCode,
  parseScoreInput,
  periodIdsForRange,
  qualityCounts,
  resultsCsv,
  resultsCsvRows,
  resultsFileName,
  studentSubjectRows,
  subjectLevelCounts,
  subjectPeriodHasData,
  summarizeClass,
  toggleCommonExamKeys,
} from "./assessment";
import { SproutDB } from "./db/dexie-db";
import { DexieRepository } from "./db/repository";
import { parseBackupText } from "./db/backup";
import type { ExemptionRecord, ResultRecord, StudentRecord } from "./db/types";

const NOW = new Date(2026, 11, 23, 9, 0);
const ISO = NOW.toISOString();

function student(order: number, extra: Partial<StudentRecord> = {}): StudentRecord {
  return { id: `5a-${String(order).padStart(3, "0")}`, classId: "5a", code: `5A-${String(order).padStart(3, "0")}`, order, familyName: "Nguyễn", middleName: "Văn", givenName: `Em${order}`, tags: [], flagged: false, ...extra };
}
function rec(studentId: string, periodId: string, patch: Partial<ResultRecord> = {}): ResultRecord {
  return { ...emptyResult("5a", studentId, periodId, ISO), ...patch };
}
const ex = (studentId: string, subjectId: string): ExemptionRecord => ({ id: `${studentId}_${subjectId}`, classId: "5a", studentId, subjectId, createdAt: ISO });

describe("điểm KTĐK (số nguyên 0–10)", () => {
  it("chấp nhận 0..10, bỏ khoảng trắng, rỗng = xoá", () => {
    for (const n of [0, 1, 5, 9, 10]) expect(parseScoreInput(config, ` ${n} `)).toEqual({ ok: true, value: n });
    expect(parseScoreInput(config, "")).toEqual({ ok: true, value: null });
    expect(parseScoreInput(config, "   ")).toEqual({ ok: true, value: null });
    expect(parseScoreInput(config, "07")).toEqual({ ok: true, value: 7 });
  });
  it("báo lỗi số lẻ, ngoài thang, âm, chữ, số rất lớn", () => {
    for (const raw of ["8,5", "8.5", "11", "-1", "abc", "1e1", "10.0", "99999999999999999999", "5 6", "+5"]) {
      const r = parseScoreInput(config, raw);
      expect(r.ok, raw).toBe(false);
      if (!r.ok) expect(r.message).toBe("Điểm bài kiểm tra là số nguyên từ 0 đến 10.");
    }
  });
});

describe("kỳ nào môn nào có KTĐK (đọc từ cấu hình)", () => {
  it("Toán, Tiếng Việt có cả 4 kỳ; môn khác chỉ cuối HK1 và cuối năm; môn đánh giá bằng nhận xét không có", () => {
    for (const p of ["gk1", "ck1", "gk2", "cn"]) {
      expect(subjectHasTest(config, "toan", p)).toBe(true);
      expect(subjectHasTest(config, "tieng-viet", p)).toBe(true);
    }
    for (const sub of ["khoa-hoc", "ngoai-ngu-1", "ls-dl", "tin-cn"]) {
      expect(subjectHasTest(config, sub, "gk1")).toBe(false);
      expect(subjectHasTest(config, sub, "ck1")).toBe(true);
      expect(subjectHasTest(config, sub, "gk2")).toBe(false);
      expect(subjectHasTest(config, sub, "cn")).toBe(true);
    }
    for (const sub of ["dao-duc", "gdtc", "am-nhac", "mi-thuat", "hdtn"]) for (const p of config.periods) expect(subjectHasTest(config, sub, p.id)).toBe(false);
  });
  it("nhập điểm vào kỳ không có KTĐK bị từ chối", () => {
    const r = rec("5a-001", "gk1");
    expect(() => applyResultPatch(config, r, { type: "subject", subjectId: "khoa-hoc", score: 8 }, ISO)).toThrow();
    expect(applyResultPatch(config, rec("5a-001", "ck1"), { type: "subject", subjectId: "khoa-hoc", score: 8 }, ISO).subjects["khoa-hoc"].score).toBe(8);
  });
});

describe("applyResultPatch", () => {
  it("đặt mức, điểm, nhận xét; xoá hết thì bỏ ô; không đổi bản gốc", () => {
    const base = rec("5a-001", "gk1");
    const a = applyResultPatch(config, base, { type: "subject", subjectId: "toan", level: "T", score: 9, comment: "  Giải nhanh.  " }, ISO);
    expect(a.subjects.toan).toEqual({ level: "T", score: 9, comment: "Giải nhanh." });
    expect(base.subjects).toEqual({});
    const b = applyResultPatch(config, a, { type: "subject", subjectId: "toan", level: null, score: null, comment: "  " }, ISO);
    expect(b.subjects).toEqual({});
  });
  it("từ chối mức, môn, phẩm chất không có trong cấu hình; nhận xét quá dài", () => {
    const base = rec("5a-001", "gk1");
    expect(() => applyResultPatch(config, base, { type: "subject", subjectId: "toan", level: "X" }, ISO)).toThrow();
    expect(() => applyResultPatch(config, base, { type: "subject", subjectId: "toan", level: "Đ" }, ISO)).toThrow(); // Đ chỉ của phẩm chất
    expect(() => applyResultPatch(config, base, { type: "subject", subjectId: "khong-co", level: "T" }, ISO)).toThrow();
    expect(() => applyResultPatch(config, base, { type: "quality", item: "Lười", code: "T" }, ISO)).toThrow();
    expect(() => applyResultPatch(config, base, { type: "quality", item: "Chăm chỉ", code: "H" }, ISO)).toThrow(); // H chỉ của môn
    expect(() => applyResultPatch(config, base, { type: "subject", subjectId: "toan", comment: "a".repeat(301) }, ISO)).toThrow();
  });
  it("điểm ngoài thang hoặc số lẻ không bao giờ vào bản ghi", () => {
    const base = rec("5a-001", "ck1");
    for (const score of [11, -1, 8.5, Number.NaN]) expect(() => applyResultPatch(config, base, { type: "subject", subjectId: "toan", score }, ISO)).toThrow();
  });
  it("phẩm chất, năng lực chung và đặc thù", () => {
    let r = rec("5a-001", "gk1");
    r = applyResultPatch(config, r, { type: "quality", item: "Chăm chỉ", code: "T" }, ISO);
    r = applyResultPatch(config, r, { type: "competency", item: "Tự chủ và tự học", code: "Đ" }, ISO);
    r = applyResultPatch(config, r, { type: "competency", item: "Thể chất", code: "C" }, ISO);
    expect(r.qualities).toEqual({ "Chăm chỉ": "T" });
    expect(r.competencies).toEqual({ "Tự chủ và tự học": "Đ", "Thể chất": "C" });
    r = applyResultPatch(config, r, { type: "quality", item: "Chăm chỉ", code: null }, ISO);
    expect(r.qualities).toEqual({});
  });
  it("Hoàn thành chương trình tiểu học chỉ ở kỳ cuối năm; mặc định trống, chọn Có/Chưa, bỏ chọn được", () => {
    expect(() => applyResultPatch(config, rec("5a-001", "ck1"), { type: "completion", value: "yes" }, ISO)).toThrow();
    let r = rec("5a-001", "cn");
    expect(r.completion).toBeUndefined();
    r = applyResultPatch(config, r, { type: "completion", value: "yes" }, ISO);
    r = applyResultPatch(config, r, { type: "completionNote", text: " ghi chú " }, ISO);
    expect(r).toMatchObject({ completion: "yes", completionNote: "ghi chú" });
    r = applyResultPatch(config, r, { type: "completion", value: "no" }, ISO);
    expect(r.completion).toBe("no");
    r = applyResultPatch(config, r, { type: "completion", value: null }, ISO);
    expect(r.completion).toBeUndefined();
  });
  it("chu kỳ bấm: trống → T → Đ → C → trống", () => {
    expect(nextQualityCode(config, undefined)).toBe("T");
    expect(nextQualityCode(config, "T")).toBe("Đ");
    expect(nextQualityCode(config, "Đ")).toBe("C");
    expect(nextQualityCode(config, "C")).toBeNull();
    expect(nextQualityCode(config, "Z")).toBe("T");
  });
});

describe("Miễn, thống kê chỉ số lượng", () => {
  const ids = ["5a-001", "5a-002", "5a-003", "5a-004", "5a-005"];
  const results = [
    rec("5a-001", "ck1", { subjects: { toan: { level: "T", score: 9 } } }),
    rec("5a-002", "ck1", { subjects: { toan: { level: "T", score: 10 } } }),
    rec("5a-003", "ck1", { subjects: { toan: { level: "H", score: 7 } } }),
    rec("5a-004", "ck1", { subjects: { toan: { level: "C" } } }),
    // 5a-005 chưa có gì
  ];
  it("đếm T/H/C/chưa đánh giá, tổng = số em", () => {
    const c = subjectLevelCounts(config, ids, indexResults(results, []), "toan", "ck1");
    expect(c).toEqual({ counts: { T: 2, H: 1, C: 1 }, none: 1, exempt: 0, total: 5 });
    expect(Object.values(c.counts).reduce((a, b) => a + b, 0) + c.none).toBe(ids.length);
  });
  it("em Miễn không tính vào thống kê, kể cả khi đã có dữ liệu cũ", () => {
    const c = subjectLevelCounts(config, ids, indexResults(results, [ex("5a-001", "toan"), ex("5a-005", "toan")]), "toan", "ck1");
    expect(c).toEqual({ counts: { T: 1, H: 1, C: 1 }, none: 0, exempt: 2, total: 3 });
  });
  it("Miễn chỉ áp cho đúng môn", () => {
    const c = subjectLevelCounts(config, ids, indexResults(results, [ex("5a-001", "ngoai-ngu-1")]), "toan", "ck1");
    expect(c.counts.T).toBe(2);
    expect(c.exempt).toBe(0);
  });
  it("mã mức lạ (cấu hình đổi) không làm hỏng tổng", () => {
    const odd = [rec("5a-001", "ck1", { subjects: { toan: { level: "Z" } } })];
    const c = subjectLevelCounts(config, ["5a-001"], indexResults(odd, []), "toan", "ck1");
    expect(c).toMatchObject({ counts: { T: 0, H: 0, C: 0 }, none: 1 });
  });
  it("phẩm chất: đếm theo mục, ô trống tính riêng", () => {
    const rs = [
      rec("5a-001", "gk1", { qualities: { "Chăm chỉ": "T", "Nhân ái": "Đ" } }),
      rec("5a-002", "gk1", { qualities: { "Chăm chỉ": "C" } }),
    ];
    const idx = indexResults(rs, []);
    const q = qualityCounts(config, config.qualities.items, "qualities", ["5a-001", "5a-002", "5a-003"], idx, "gk1");
    expect(q.find((x) => x.item === "Chăm chỉ")).toEqual({ item: "Chăm chỉ", counts: { T: 1, Đ: 0, C: 1 }, none: 1 });
    expect(q.find((x) => x.item === "Yêu nước")).toMatchObject({ none: 3 });
    expect(emptyQualityCells(config.qualities.items, "qualities", ["5a-001", "5a-002", "5a-003"], idx, "gk1")).toBe(5 * 3 - 3);
  });
  it("hoàn thành chương trình: đếm Có/Chưa/chưa chọn", () => {
    const rs = [rec("5a-001", "cn", { completion: "yes" }), rec("5a-002", "cn", { completion: "no" })];
    expect(completionCounts(config, ["5a-001", "5a-002", "5a-003"], indexResults(rs, []))).toEqual({ yes: 1, no: 1, none: 1 });
  });
});

describe("Việc cần bổ sung", () => {
  const ids = ["5a-001", "5a-002", "5a-003", "5a-004"];
  it("kỳ có KTĐK: thiếu mức và thiếu điểm tính riêng", () => {
    const rs = [
      rec("5a-001", "gk1", { subjects: { toan: { level: "T", score: 9 } } }),
      rec("5a-002", "gk1", { subjects: { toan: { level: "H" } } }), // thiếu điểm
      rec("5a-003", "gk1", { subjects: { toan: { score: 5 } } }), // thiếu mức
      // 5a-004 chưa có gì: thiếu cả hai
    ];
    const m = missingForSubject(config, ids, indexResults(rs, []), "toan", "gk1");
    expect(m.missingLevel).toEqual(["5a-003", "5a-004"]);
    expect(m.missingScore).toEqual(["5a-002", "5a-004"]);
    expect(m.all).toEqual(["5a-002", "5a-003", "5a-004"]);
  });
  it("kỳ không có KTĐK: không đòi điểm", () => {
    const m = missingForSubject(config, ["5a-001"], indexResults([rec("5a-001", "gk1", { subjects: { "khoa-hoc": { level: "T" } } })], []), "khoa-hoc", "gk1");
    expect(m).toEqual({ missingLevel: [], missingScore: [], all: [] });
  });
  it("em Miễn không bị tính thiếu", () => {
    const m = missingForSubject(config, ids, indexResults([], [ex("5a-004", "toan")]), "toan", "gk1");
    expect(m.all).toEqual(["5a-001", "5a-002", "5a-003"]);
  });
  it("kỳ chưa có dữ liệu nào được nhận ra để hiện trạng thái trống", () => {
    const idx = indexResults([rec("5a-001", "gk1", { subjects: { toan: { level: "T" } } })], []);
    expect(subjectPeriodHasData(idx, ids, "toan", "gk1")).toBe(true);
    expect(subjectPeriodHasData(idx, ids, "toan", "ck1")).toBe(false);
    expect(subjectPeriodHasData(idx, ids, "tieng-viet", "gk1")).toBe(false);
  });
});

describe("đề chung của Sở và kỳ mặc định", () => {
  it("chỉ đánh dấu được ở cuối HK1/cuối năm và môn có KTĐK kỳ đó; mặc định không điền sẵn", () => {
    expect(canUseCommonExam(config, "toan", "ck1")).toBe(true);
    expect(canUseCommonExam(config, "toan", "cn")).toBe(true);
    expect(canUseCommonExam(config, "toan", "gk1")).toBe(false);
    expect(canUseCommonExam(config, "dao-duc", "ck1")).toBe(false);
    expect(isCommonExam(config, undefined, "toan", "ck1")).toBe(false);
    expect(isCommonExam(config, [], "toan", "ck1")).toBe(false);
  });
  it("bật/tắt không trùng; khoá ở kỳ không được phép bị bỏ qua", () => {
    let keys = toggleCommonExamKeys(undefined, "toan", "ck1", true);
    keys = toggleCommonExamKeys(keys, "toan", "ck1", true);
    keys = toggleCommonExamKeys(keys, "tieng-viet", "ck1", true);
    expect(keys).toEqual(["toan:ck1", "tieng-viet:ck1"]);
    expect(isCommonExam(config, keys, "toan", "ck1")).toBe(true);
    expect(isCommonExam(config, ["toan:gk1"], "toan", "gk1")).toBe(false);
    expect(toggleCommonExamKeys(keys, "toan", "ck1", false)).toEqual(["tieng-viet:ck1"]);
  });
  it("ô hoàn thành chương trình chỉ cho lớp 5, kỳ cuối năm", () => {
    expect(completionApplies(config, 5, "cn")).toBe(true);
    expect(completionApplies(config, 5, "ck1")).toBe(false);
    expect(completionApplies(config, 4, "cn")).toBe(false);
  });
  it("kỳ mở sẵn: kỳ có dữ liệu mới nhất trong học kỳ hiện tại, không có thì kỳ đầu", () => {
    const rs = [rec("5a-001", "gk1", { subjects: { toan: { level: "T" } } })];
    expect(defaultPeriod(config, rs, "5a", 1)).toBe("gk1");
    expect(defaultPeriod(config, rs, "5a", 2)).toBe("gk2");
    expect(defaultPeriod(config, rs, "5b", 1)).toBe("gk1");
    rs.push(rec("5a-001", "ck1", { subjects: { toan: { level: "T" } } }));
    expect(defaultPeriod(config, rs, "5a", 1)).toBe("ck1");
  });
});

describe("kết quả của một em (chỉ so với chính em)", () => {
  it("hàng môn × kỳ, có Miễn", () => {
    const idx = indexResults([rec("5a-001", "gk1", { subjects: { toan: { level: "T", score: 9 } } })], [ex("5a-001", "ngoai-ngu-1")]);
    const rows = studentSubjectRows(config, "5a-001", idx);
    expect(rows).toHaveLength(config.subjects.length);
    expect(rows.find((r) => r.subjectId === "toan")!.cells[0]).toMatchObject({ periodId: "gk1", level: "T", score: 9 });
    expect(rows.find((r) => r.subjectId === "ngoai-ngu-1")!.exempt).toBe(true);
    expect(studentSubjectRows(config, "5a-001", idx, ["ck1"])[0].cells).toHaveLength(1);
  });
  it("khoảng báo cáo → kỳ", () => {
    expect(periodIdsForRange(config, "hk1")).toEqual(["gk1", "ck1"]);
    expect(periodIdsForRange(config, "hk2")).toEqual(["gk2", "cn"]);
    expect(periodIdsForRange(config, "year")).toHaveLength(4);
  });
});

describe("tổng hợp cho Sổ chủ nhiệm", () => {
  it("chỉ gồm kỳ/môn có dữ liệu, chỉ số lượng", () => {
    const students = [student(1), student(2), student(3)];
    const rs = [
      rec("5a-001", "gk1", { subjects: { toan: { level: "T" } }, qualities: { "Chăm chỉ": "T" } }),
      rec("5a-002", "gk1", { subjects: { toan: { level: "H" } } }),
    ];
    const s = summarizeClass(config, students, rs, [], "5a", 5);
    expect(s.studentCount).toBe(3);
    expect(s.periods.map((p) => p.id)).toEqual(["gk1"]);
    expect(s.subjects.map((x) => x.subjectId)).toEqual(["toan"]);
    expect(s.subjects[0].byPeriod.gk1).toMatchObject({ counts: { T: 1, H: 1, C: 0 }, none: 1 });
    expect(s.quality?.periodId).toBe("gk1");
    expect(s.completion).toBeNull();
  });
  it("không có dữ liệu → rỗng", () => {
    const s = summarizeClass(config, [student(1)], [], [], "5a", 5);
    expect(s).toMatchObject({ periods: [], subjects: [], quality: null, completion: null });
  });
  it("bỏ qua kết quả của học sinh không thuộc danh sách (đã chuyển đi)", () => {
    const rs = [rec("5a-009", "gk1", { subjects: { toan: { level: "T" } } })];
    expect(summarizeClass(config, [student(1)], rs, [], "5a", 5).subjects).toEqual([]);
  });
});

describe("xuất CSV cho học bạ số", () => {
  const students = [student(2), student(1, { familyName: "=CMD()" })];
  const rs = [
    rec("5a-001", "ck1", { subjects: { toan: { level: "T", score: 9, comment: '+Tốt, "rất" tốt' } } }),
    rec("5a-002", "cn", { completion: "yes", completionNote: "Đủ điều kiện", qualities: { "Chăm chỉ": "T" } }),
  ];
  const base = { config, className: "5A", schoolYear: "2026-2027", students, results: rs, exemptions: [ex("5a-002", "ngoai-ngu-1")], commonExamKeys: ["toan:ck1"], includeCompletion: true, includeQualities: true };

  it("UTF-8 có BOM, CRLF, tiêu đề đủ cột, theo STT", () => {
    const { csv, rowCount } = resultsCsv(base);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("\r\n");
    const rows = resultsCsvRows(base);
    expect(rows[0]).toHaveLength(14);
    expect(rows.every((r) => r.length === 14)).toBe(true);
    expect(rowCount).toBe(rows.length - 1);
    expect(rows[1][1]).toBe("1"); // STT 1 trước dù truyền sai thứ tự
  });
  it("mức, điểm, Miễn, đề Sở, nhận xét ở đúng cột; ô chưa nhập để trống (không điền sẵn)", () => {
    const rows = resultsCsvRows(base);
    const toanCk1 = rows.find((r) => r[0] === "5A-001" && r[6] === "Toán" && r[7] === "Cuối HK1")!;
    expect(toanCk1.slice(8)).toEqual(["T", "Hoàn thành tốt", "9", "", "Có", "'+Tốt, \"rất\" tốt"]);
    const toanGk1 = rows.find((r) => r[0] === "5A-001" && r[6] === "Toán" && r[7] === "Giữa HK1")!;
    expect(toanGk1.slice(8)).toEqual(["", "", "", "", "", ""]);
    const exempt = rows.find((r) => r[0] === "5A-002" && r[6] === "Ngoại ngữ 1" && r[7] === "Cuối HK1")!;
    expect(exempt[11]).toBe("Miễn");
    expect(exempt[8]).toBe("");
    const htct = rows.filter((r) => r[5] === "Hoàn thành chương trình tiểu học");
    expect(htct).toHaveLength(2);
    expect(htct.find((r) => r[0] === "5A-002")!.slice(7, 9)).toEqual(["Cuối năm", "Có"]);
    expect(htct.find((r) => r[0] === "5A-001")![8]).toBe("");
  });
  it("chống công thức: ô bắt đầu bằng = + - @ được thêm dấu nháy", () => {
    const rows = resultsCsvRows(base);
    expect(rows.find((r) => r[0] === "5A-001")![2]).toBe("'=CMD() Văn Em1");
    // họ tên bắt đầu bằng = và nhận xét bắt đầu bằng + đều được thêm dấu nháy
    for (const r of rows) for (const cell of r) expect(/^[=+\-@\t\r]/.test(cell)).toBe(false);
  });
  it("ô có dấu phẩy, ngoặc kép được bọc đúng", () => {
    const { csv } = resultsCsv(base);
    expect(csv).toContain(`"'+Tốt, ""rất"" tốt"`);
  });
  it("chỉ một môn: không có phẩm chất, năng lực, hoàn thành chương trình", () => {
    const rows = resultsCsvRows({ ...base, onlySubjectId: "toan" });
    expect(new Set(rows.slice(1).map((r) => r[5]))).toEqual(new Set(["Môn học"]));
    expect(new Set(rows.slice(1).map((r) => r[6]))).toEqual(new Set(["Toán"]));
    expect(rows).toHaveLength(1 + 2 * config.periods.length);
  });
  it("lớp bộ môn: chỉ các môn được cho phép; tắt phẩm chất/hoàn thành chương trình", () => {
    const rows = resultsCsvRows({ ...base, subjectIds: ["khoa-hoc"], includeCompletion: false, includeQualities: false });
    expect(new Set(rows.slice(1).map((r) => r[6]))).toEqual(new Set(["Khoa học"]));
  });
  it("tên file không dấu", () => {
    expect(resultsFileName("5A", "Cả lớp", NOW)).toBe("ket-qua-lop-5a-ca-lop-2026-12-23.csv");
    expect(resultsFileName("5A", "Tiếng Việt", NOW)).toBe("ket-qua-lop-5a-tieng-viet-2026-12-23.csv");
  });
});

// ---------------------------------------------------------------------------
// Repository + sao lưu
// ---------------------------------------------------------------------------

let dbs: SproutDB[] = [];
let counter = 0;
async function seededRepo() {
  const db = new SproutDB(`sprout-m5-${++counter}`);
  dbs.push(db);
  const repo = new DexieRepository(db);
  await repo.ensureSeeded(NOW);
  return repo;
}
afterEach(async () => {
  await Promise.all(dbs.map((d) => d.delete()));
  dbs = [];
});

describe("Repository M5", () => {
  it("dữ liệu mẫu hợp lý: giữa HK1 có dữ liệu, cuối HK1 trống, một em Miễn, có ô còn thiếu", async () => {
    const data = await (await seededRepo()).loadAll();
    const ids = data.students.filter((s) => s.classId === "5a" && !s.leftAt).map((s) => s.id);
    expect(ids).toHaveLength(35);
    expect(data.results.some((r) => r.periodId === "ck1")).toBe(false);
    expect(data.exemptions).toHaveLength(1);
    const idx = indexResults(data.results.filter((r) => r.classId === "5a"), data.exemptions);
    const toan = subjectLevelCounts(config, ids, idx, "toan", "gk1");
    expect(toan.total).toBe(35);
    expect(toan.none).toBe(1);
    expect(missingForSubject(config, ids, idx, "toan", "gk1").all).toHaveLength(2);
    const nn = subjectLevelCounts(config, ids, idx, "ngoai-ngu-1", "gk1");
    expect(nn.exempt).toBe(1);
    expect(nn.total).toBe(34);
    expect(data.results.every((r) => r.isSample)).toBe(true);
    // mọi điểm mẫu hợp lệ
    for (const r of data.results) for (const c of Object.values(r.subjects)) if (c.score !== undefined) expect(parseScoreInput(config, String(c.score)).ok).toBe(true);
  });

  it("patchResult ghi từng ô, ghi liên tiếp không đè nhau, xoá hết thì bản ghi biến mất", async () => {
    const repo = await seededRepo();
    await repo.patchResult("5a", "5a-001", "ck1", { type: "subject", subjectId: "toan", level: "T" }, NOW);
    await repo.patchResult("5a", "5a-001", "ck1", { type: "subject", subjectId: "toan", score: 9 }, NOW);
    await Promise.all([
      repo.patchResult("5a", "5a-001", "ck1", { type: "subject", subjectId: "toan", comment: "Tốt" }, NOW),
      repo.patchResult("5a", "5a-001", "ck1", { type: "subject", subjectId: "tieng-viet", level: "H" }, NOW),
    ]);
    let r = (await repo.loadAll()).results.find((x) => x.id === "5a-001_ck1")!;
    expect(r.subjects).toEqual({ toan: { level: "T", score: 9, comment: "Tốt" }, "tieng-viet": { level: "H" } });
    await repo.patchResult("5a", "5a-001", "ck1", { type: "subject", subjectId: "toan", level: null, score: null, comment: null }, NOW);
    await repo.patchResult("5a", "5a-001", "ck1", { type: "subject", subjectId: "tieng-viet", level: null }, NOW);
    r = (await repo.loadAll()).results.find((x) => x.id === "5a-001_ck1")!;
    expect(r).toBeUndefined();
  });

  it("patchResult từ chối: điểm lẻ, học sinh lớp khác, em đã chuyển đi, em Miễn", async () => {
    const repo = await seededRepo();
    await expect(repo.patchResult("5a", "5a-001", "ck1", { type: "subject", subjectId: "toan", score: 8.5 }, NOW)).rejects.toThrow();
    await expect(repo.patchResult("5b", "5a-001", "ck1", { type: "subject", subjectId: "toan", level: "T" }, NOW)).rejects.toThrow();
    await expect(repo.patchResult("5a", "5a-036", "ck1", { type: "subject", subjectId: "toan", level: "T" }, NOW)).rejects.toThrow(); // em đã chuyển đi
    await expect(repo.patchResult("5a", "5a-009", "ck1", { type: "subject", subjectId: "ngoai-ngu-1", level: "T" }, NOW)).rejects.toThrow(); // Miễn
    await expect(repo.patchResult("5a", "5a-001", "kỳ-lạ", { type: "subject", subjectId: "toan", level: "T" }, NOW)).rejects.toThrow();
    expect((await repo.loadAll()).results.some((r) => r.periodId === "ck1")).toBe(false);
  });

  it("Miễn: đặt rồi bỏ; dữ liệu đã nhập được giữ", async () => {
    const repo = await seededRepo();
    await repo.patchResult("5a", "5a-002", "ck1", { type: "subject", subjectId: "khoa-hoc", level: "H" }, NOW);
    await repo.setExemption("5a", "5a-002", "khoa-hoc", true, NOW, "  Kế hoạch giáo dục cá nhân ");
    let d = await repo.loadAll();
    expect(d.exemptions.find((e) => e.id === "5a-002_khoa-hoc")).toMatchObject({ note: "Kế hoạch giáo dục cá nhân" });
    const ids = ["5a-001", "5a-002"];
    expect(subjectLevelCounts(config, ids, indexResults(d.results, d.exemptions), "khoa-hoc", "ck1")).toMatchObject({ exempt: 1, total: 1, none: 1 });
    await repo.setExemption("5a", "5a-002", "khoa-hoc", false, NOW);
    d = await repo.loadAll();
    expect(d.exemptions.find((e) => e.id === "5a-002_khoa-hoc")).toBeUndefined();
    expect(subjectLevelCounts(config, ids, indexResults(d.results, d.exemptions), "khoa-hoc", "ck1").counts.H).toBe(1);
  });

  it("đặt cả cột: chỉ ô trống, không ghi đè", async () => {
    const repo = await seededRepo();
    const ids = ["5a-001", "5a-002", "5a-003"];
    await repo.patchResult("5a", "5a-001", "ck1", { type: "quality", item: "Nhân ái", code: "C" }, NOW);
    const n = await repo.fillEmptyQualities("5a", "ck1", ids, [{ kind: "quality", item: "Nhân ái" }], "T", NOW);
    expect(n).toBe(2);
    const d = await repo.loadAll();
    const get = (id: string) => d.results.find((r) => r.id === `${id}_ck1`)!.qualities["Nhân ái"];
    expect([get("5a-001"), get("5a-002"), get("5a-003")]).toEqual(["C", "T", "T"]);
    await expect(repo.fillEmptyQualities("5a", "ck1", ids, [{ kind: "quality", item: "Yêu nước" }], "H", NOW)).rejects.toThrow();
  });

  it("đề chung của Sở lưu trong Cài đặt, không điền sẵn", async () => {
    const repo = await seededRepo();
    expect((await repo.loadAll()).settings?.commonExamKeys).toBeUndefined();
    await repo.setCommonExam("toan", "ck1", true);
    await repo.setCommonExam("toan", "ck1", true);
    expect((await repo.loadAll()).settings?.commonExamKeys).toEqual(["toan:ck1"]);
    await repo.setCommonExam("toan", "ck1", false);
    expect((await repo.loadAll()).settings?.commonExamKeys).toEqual([]);
  });

  it("xoá học sinh bỏ kết quả + Miễn của em, hoàn tác trả lại đủ; không để bản ghi mồ côi", async () => {
    const repo = await seededRepo();
    const before = await repo.loadAll();
    const snap = await repo.deleteStudent("5a-009");
    const mid = await repo.loadAll();
    expect(mid.results.some((r) => r.studentId === "5a-009")).toBe(false);
    expect(mid.exemptions.some((e) => e.studentId === "5a-009")).toBe(false);
    expect(parseBackupText(JSON.stringify(await repo.exportBackup(NOW))).ok).toBe(true);
    await repo.restoreStudent(snap);
    const after = await repo.loadAll();
    expect(after.results).toEqual(before.results);
    expect(after.exemptions).toEqual(before.exemptions);
  });

  it("sao lưu có kết quả → khôi phục đủ; số lượng đối chiếu", async () => {
    const src = await seededRepo();
    await src.setCommonExam("toan", "ck1", true);
    const file = await src.exportBackup(NOW);
    const parsed = parseBackupText(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(parsed.summary.results).toBeGreaterThan(30);
    expect(parsed.summary.exemptions).toBe(1);
    const dst = await seededRepo();
    await dst.resetToSample(new Date(2026, 0, 1)); // đổi dữ liệu trước
    await dst.clearSampleData();
    const result = await dst.restoreBackup(parsed.backup);
    expect(result.results).toBe(parsed.summary.results);
    expect(result.exemptions).toBe(1);
    const a = await src.loadAll();
    const b = await dst.loadAll();
    expect(b.results).toEqual(a.results);
    expect(b.exemptions).toEqual(a.exemptions);
    expect(b.settings?.commonExamKeys).toEqual(["toan:ck1"]);
  });

  it("file sao lưu cũ (v3, chưa có results/exemptions) vẫn khôi phục được, sổ rỗng", async () => {
    const src = await seededRepo();
    const file = JSON.parse(JSON.stringify(await src.exportBackup(NOW)));
    delete file.data.results;
    delete file.data.exemptions;
    file.schemaVersion = 3;
    file.data.meta.schemaVersion = 3;
    const parsed = parseBackupText(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.detail);
    const dst = await seededRepo();
    const result = await dst.restoreBackup(parsed.backup);
    expect(result).toMatchObject({ results: 0, exemptions: 0 });
    expect((await dst.loadAll()).results).toEqual([]);
  });

  it("file sao lưu có kết quả sai bị từ chối: HS không tồn tại, trùng mã, điểm sai kiểu", async () => {
    const src = await seededRepo();
    const file = JSON.parse(JSON.stringify(await src.exportBackup(NOW)));
    const bad = (mut: (f: typeof file) => void) => {
      const f = JSON.parse(JSON.stringify(file));
      mut(f);
      return parseBackupText(JSON.stringify(f)).ok;
    };
    expect(bad(() => {})).toBe(true);
    expect(bad((f) => (f.data.results[0].studentId = "khong-co"))).toBe(false);
    expect(bad((f) => (f.data.results[1].id = f.data.results[0].id))).toBe(false);
    expect(bad((f) => (f.data.results[0].subjects = { toan: { score: "9" } }))).toBe(false);
    expect(bad((f) => (f.data.exemptions[0].studentId = "khong-co"))).toBe(false);
    expect(bad((f) => (f.data.results[0].completion = "maybe"))).toBe(false);
    expect(bad((f) => (f.data.settings.commonExamKeys = [1]))).toBe(false);
  });
});

describe("defaultPeriod theo tuần học hiện tại (QA N-07)", () => {
  it("đầu học kỳ mở kỳ giữa, gần cuối học kỳ mở kỳ cuối, bất kể đã có dữ liệu ở kỳ nào", () => {
    expect(defaultPeriod(config, [], "5a", 1, 3)).toBe("gk1");
    expect(defaultPeriod(config, [], "5a", 1, 10)).toBe("gk1");
    expect(defaultPeriod(config, [], "5a", 1, 16)).toBe("ck1");
    expect(defaultPeriod(config, [], "5a", 1, 0)).toBe("gk1");
    expect(defaultPeriod(config, [], "5a", 2, 20)).toBe("gk2");
    expect(defaultPeriod(config, [], "5a", 2, 32)).toBe("cn");
    expect(defaultPeriod(config, [], "5a", 2, 16)).toBe("gk2");
  });
});
