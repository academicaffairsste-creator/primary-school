import { describe, expect, it } from "vitest";
import type { StudentRecord } from "./db/types";
import {
  analyzeImport,
  csvEscape,
  detectDelimiter,
  exportFileName,
  exportRows,
  exportStudentsCsv,
  formatPhoneForSheet,
  guessField,
  guessMapping,
  importOpsOf,
  mappingProblem,
  missingFromFile,
  parseDelimited,
  parseDob,
  parseGender,
  parseGroup,
  parsePhone,
  parseRelation,
  safeCell,
  sizeAfterImport,
  summarizeImport,
  tidyName,
  toCsv,
  toRawRows,
  type ImportField,
} from "./roster-io";

const TODAY = "2026-12-23";

function student(over: Partial<StudentRecord> & { id: string; givenName: string }): StudentRecord {
  return { classId: "5a", code: over.id.toUpperCase(), order: 1, familyName: "Nguyễn", middleName: "Minh", tags: [], flagged: false, ...over };
}

const MAP: ImportField[] = ["fullName", "dob", "gender", "group", "guardianName", "phone"];

describe("parseDelimited", () => {
  it("đọc CSV cơ bản, bỏ BOM, CRLF, dòng trống", () => {
    const r = parseDelimited("\uFEFFHọ tên,Ngày sinh\r\nNguyễn An,01/01/2015\r\n\r\nTrần Bình,02/02/2015\r\n");
    expect(r.delimiter).toBe(",");
    expect(r.rows).toEqual([["Họ tên", "Ngày sinh"], ["Nguyễn An", "01/01/2015"], ["Trần Bình", "02/02/2015"]]);
  });
  it("ô trong ngoặc kép có dấu phẩy, xuống dòng và dấu nháy kép", () => {
    const r = parseDelimited('Tên,Ghi chú\n"Lê, An","Nói ""to""\ndòng 2"\n');
    expect(r.rows[1]).toEqual(["Lê, An", 'Nói "to"\ndòng 2']);
  });
  it("tự đoán dấu ; (Excel tiếng Việt) và TAB (dán từ Excel)", () => {
    expect(detectDelimiter("Họ tên;Ngày sinh\nA;B")).toBe(";");
    expect(detectDelimiter("Họ tên\tNgày sinh\nA\tB")).toBe("\t");
    expect(parseDelimited("a;b\n1;2").rows).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("dấu phân cách trong ngoặc kép ở dòng đầu không bị đếm", () => {
    expect(detectDelimiter('"a;b;c";d,e')).toBe(",");
  });
  it("không có xuống dòng cuối vẫn đọc dòng cuối; văn bản rỗng cho 0 dòng", () => {
    expect(parseDelimited("a,b\n1,2").rows).toHaveLength(2);
    expect(parseDelimited("").rows).toEqual([]);
  });
});

describe("ghép cột", () => {
  it("đoán cột theo tên, bỏ dấu, nhận GT/SĐT, bỏ qua mã định danh/dân tộc", () => {
    const headers = ["STT", "Họ và tên", "Ngày sinh", "GT", "Tổ", "Họ tên cha/mẹ", "SĐT", "Mã định danh", "Dân tộc", "Địa chỉ"];
    expect(guessMapping(headers)).toEqual(["ignore", "fullName", "dob", "gender", "group", "guardianName", "phone", "ignore", "ignore", "ignore"]);
  });
  it("cột nhạy cảm luôn bị bỏ dù tên giống trường khác", () => {
    expect(guessField("Số định danh cá nhân")).toBe("ignore");
    expect(guessField("CCCD phụ huynh")).toBe("ignore");
    expect(guessField("Địa chỉ nhà")).toBe("ignore");
  });
  it("hai cột cùng loại: cột sau bị bỏ, không ghép trùng", () => {
    expect(guessMapping(["Họ tên", "Tên học sinh"])).toEqual(["fullName", "ignore"]);
  });
  it("mappingProblem: bắt buộc có họ tên và không trùng trường", () => {
    expect(mappingProblem(["ignore", "dob"])).toMatch(/Họ tên/);
    expect(mappingProblem(["fullName", "dob", "dob"])).toMatch(/Hai cột/);
    expect(mappingProblem(["fullName", "dob"])).toBeNull();
  });
  it("toRawRows đánh số dòng theo file (dòng 1 là tên cột) và bỏ dòng trống", () => {
    const rows = toRawRows([["An Nguyễn", "01/01/2015"], ["", ""], ["Bình Trần", ""]], ["fullName", "dob"]);
    expect(rows.map((r) => r.line)).toEqual([2, 4]);
    expect(rows[0].values).toEqual({ fullName: "An Nguyễn", dob: "01/01/2015" });
  });
});

describe("đọc từng giá trị", () => {
  it("ngày sinh nhiều dạng, chặn ngày không có thật / tương lai / sai dạng", () => {
    expect(parseDob("01/01/2015", TODAY)).toEqual({ ok: true, value: "2015-01-01" });
    expect(parseDob("1-2-2015", TODAY)).toEqual({ ok: true, value: "2015-02-01" });
    expect(parseDob("2015-03-09", TODAY)).toEqual({ ok: true, value: "2015-03-09" });
    expect(parseDob("31/02/2015", TODAY)).toMatchObject({ ok: false, message: "Ngày sinh không có thật" });
    expect(parseDob("01/01/2030", TODAY)).toMatchObject({ ok: false });
    expect(parseDob("hôm qua", TODAY)).toMatchObject({ ok: false });
    expect(parseDob("", TODAY)).toEqual({ ok: true, value: undefined });
  });
  it("giới tính", () => {
    expect(parseGender("Nam")).toEqual({ ok: true, value: "nam" });
    expect(parseGender(" Nữ ")).toEqual({ ok: true, value: "nu" });
    expect(parseGender("nu")).toEqual({ ok: true, value: "nu" });
    expect(parseGender("")).toEqual({ ok: true, value: undefined });
    expect(parseGender("khác")).toMatchObject({ ok: false });
  });
  it("tổ 1–4", () => {
    expect(parseGroup("2")).toEqual({ ok: true, value: 2 });
    expect(parseGroup("Tổ 3")).toEqual({ ok: true, value: 3 });
    expect(parseGroup("5")).toMatchObject({ ok: false });
    expect(parseGroup("0")).toMatchObject({ ok: false });
    expect(parseGroup("a")).toMatchObject({ ok: false });
  });
  it("SĐT: giữ chữ số, thêm số 0 Excel làm rơi, +84, chặn quá ngắn", () => {
    expect(parsePhone("0912 345 678")).toEqual({ ok: true, value: "0912345678" });
    expect(parsePhone("912345678")).toEqual({ ok: true, value: "0912345678" });
    expect(parsePhone("+84 912 345 678")).toEqual({ ok: true, value: "0912345678" });
    expect(parsePhone("12345")).toMatchObject({ ok: false });
    expect(parsePhone("")).toEqual({ ok: true, value: undefined });
  });
  it("quan hệ: Bà khác Ba (bố miền Nam)", () => {
    expect(parseRelation("Mẹ")).toEqual({ ok: true, value: "Mẹ" });
    expect(parseRelation("Ba")).toEqual({ ok: true, value: "Bố" });
    expect(parseRelation("Bà ngoại")).toEqual({ ok: true, value: "Bà" });
    expect(parseRelation("Dì")).toEqual({ ok: true, value: "Khác" });
  });
  it("tên viết hoa toàn bộ được chuẩn hoá, tên thường giữ nguyên", () => {
    expect(tidyName("NGUYỄN  MINH   KHANG")).toBe("Nguyễn Minh Khang");
    expect(tidyName("  Nguyễn Minh Khang ")).toBe("Nguyễn Minh Khang");
  });
});

describe("analyzeImport: kiểm lỗi từng dòng", () => {
  const rows = (cells: string[][]) => toRawRows(cells, MAP);
  const run = (cells: string[][], existing: StudentRecord[] = [], extra: Partial<Parameters<typeof analyzeImport>[1]> = {}) =>
    analyzeImport(rows(cells), { existing, mode: "fill-empty", todayISO: TODAY, ...extra });

  it("dòng đúng là em mới, tách họ-đệm-tên", () => {
    const [r] = run([["Trương Bảo Long", "09/03/2015", "Nam", "2", "Trương Thị Nga", "0123 456 789"]]);
    expect(r.status).toBe("new");
    expect(r.parsed).toMatchObject({ familyName: "Trương", middleName: "Bảo", givenName: "Long", dob: "2015-03-09", gender: "nam", group: 2, phone: "0123456789" });
  });
  it("báo lỗi từng dòng: ngày sinh không có thật, thiếu tên, tên 1 từ, giới tính, tổ, SĐT", () => {
    const res = run([
      ["Lý Hoàng Nam", "31/02/2015", "", "", "", ""],
      ["", "14/08/2015", "", "", "", ""],
      ["Long", "", "", "", "", ""],
      ["An Nguyễn", "", "x", "9", "", "12"],
    ]);
    expect(res.map((r) => r.status)).toEqual(["error", "error", "error", "error"]);
    expect(res[0].issues).toEqual([{ field: "dob", message: "Ngày sinh không có thật" }]);
    expect(res[1].issues[0]).toMatchObject({ field: "fullName", message: "Thiếu họ tên" });
    expect(res[2].issues[0].field).toBe("fullName");
    expect(res[3].issues.map((i) => i.field).sort()).toEqual(["gender", "group", "phone"]);
    expect(res[0].line).toBe(2);
    expect(res[1].line).toBe(3);
  });
  it("sửa tại chỗ (edits) làm dòng hết lỗi; bỏ qua dòng (skipLines)", () => {
    const cells = [["Lý Hoàng Nam", "31/02/2015", "", "", "", ""], ["Phạm Nhật Minh", "", "", "", "", ""]];
    const fixed = run(cells, [], { edits: { 2: { dob: "13/02/2015" } }, skipLines: new Set([3]) });
    expect(fixed[0].status).toBe("new");
    expect(fixed[0].parsed?.dob).toBe("2015-02-13");
    expect(fixed[1].status).toBe("skipped");
    expect(importOpsOf(fixed).adds).toHaveLength(1);
  });
  it("trùng họ tên + ngày sinh ngay trong file → dòng sau báo lỗi, nêu số dòng đầu", () => {
    const res = run([["An Nguyễn", "01/01/2015", "", "", "", ""], ["AN NGUYỄN", "01/01/2015", "", "", "", ""], ["An Nguyễn", "02/02/2015", "", "", "", ""]]);
    expect(res.map((r) => r.status)).toEqual(["new", "error", "new"]);
    expect(res[1].issues[0].message).toContain("dòng 2");
  });
  it("khớp em đã có theo tên (không phân biệt dấu/hoa thường) + ngày sinh", () => {
    const ex = [student({ id: "a", givenName: "Khang", dob: "2015-01-01" })];
    const [r] = run([["nguyen minh khang", "01/01/2015", "", "", "", ""]], ex);
    expect(r.status).toBe("match");
    expect(r.matchId).toBe("a");
    expect(r.changes).toEqual([]);
  });
  it("cùng tên nhưng khác ngày sinh → em mới kèm ghi chú trùng tên", () => {
    const ex = [student({ id: "a", givenName: "Khang", dob: "2015-01-01" })];
    const [r] = run([["Nguyễn Minh Khang", "05/05/2015", "", "", "", ""]], ex);
    expect(r.status).toBe("new");
    expect(r.note).toMatch(/Trùng tên/);
  });
  it("file không có ngày sinh: khớp nếu chỉ 1 em trùng tên; nhiều em trùng tên → lỗi cần ngày sinh", () => {
    const one = [student({ id: "a", givenName: "Khang" })];
    expect(run([["Nguyễn Minh Khang", "", "", "", "", ""]], one)[0].status).toBe("match");
    const two = [student({ id: "a", givenName: "Khang", dob: "2015-01-01" }), student({ id: "b", givenName: "Khang", dob: "2015-02-02" })];
    const r = run([["Nguyễn Minh Khang", "", "", "", "", ""]], two)[0];
    expect(r.status).toBe("error");
    expect(r.issues[0].message).toMatch(/2 em trùng tên/);
  });
  it("em đã chuyển đi được khớp nhưng không bị sửa", () => {
    const ex = [student({ id: "a", givenName: "Khang", leftAt: "2026-10-02" })];
    const [r] = run([["Nguyễn Minh Khang", "01/01/2015", "Nam", "", "", ""]], ex);
    expect(r.status).toBe("match-left");
    expect(importOpsOf([r])).toEqual({ adds: [], updates: [] });
  });
});

describe("chế độ gộp dữ liệu", () => {
  const ex = student({ id: "a", givenName: "Khang", dob: "2015-01-01", group: 1, guardian: { name: "Phạm Thu Hà", relation: "Mẹ", phone: "0111222333", zalo: "0111222333" } });
  const cells = [["Nguyễn Minh Khang", "01/01/2015", "Nam", "3", "Phạm Thu Hạ", "0999888777"]];
  const go = (mode: "fill-empty" | "overwrite", existing = ex) => analyzeImport(toRawRows(cells, MAP), { existing: [existing], mode, todayISO: TODAY })[0];

  it("chỉ điền ô trống: không ghi đè tổ, tên và SĐT đã có; điền giới tính còn trống", () => {
    const r = go("fill-empty");
    expect(r.patch).toEqual({ gender: "nam" });
    expect(r.changes).toEqual(["điền giới tính"]);
  });
  it("ghi đè: cập nhật tổ, tên, SĐT và cả Zalo trùng số cũ", () => {
    const r = go("overwrite");
    expect(r.patch?.group).toBe(3);
    expect(r.patch?.guardian).toMatchObject({ name: "Phạm Thu Hạ", phone: "0999888777", zalo: "0999888777", relation: "Mẹ" });
    expect(r.changes).toEqual(expect.arrayContaining(["cập nhật tổ", "cập nhật tên phụ huynh", "cập nhật SĐT"]));
  });
  it("điền SĐT còn trống cho em chưa có phụ huynh", () => {
    const bare = student({ id: "b", givenName: "Khang", dob: "2015-01-01" });
    const r = go("fill-empty", bare);
    expect(r.patch?.guardian).toMatchObject({ name: "Phạm Thu Hạ", phone: "0999888777" });
    expect(r.changes).toEqual(expect.arrayContaining(["điền tên phụ huynh", "điền SĐT còn trống"]));
  });
  it("không bao giờ xoá dữ liệu: ô trống trong file không xoá ô đã có", () => {
    const r = analyzeImport(toRawRows([["Nguyễn Minh Khang", "01/01/2015", "", "", "", ""]], MAP), { existing: [ex], mode: "overwrite", todayISO: TODAY })[0];
    expect(r.patch).toEqual({});
    expect(r.changes).toEqual([]);
  });
});

describe("tổng kết, áp dụng và sĩ số", () => {
  const ex = [student({ id: "a", givenName: "Khang", dob: "2015-01-01" }), student({ id: "z", givenName: "Nhi", middleName: "Phương", familyName: "Đặng", order: 2 })];
  const cells = [
    ["Nguyễn Minh Khang", "01/01/2015", "Nam", "", "", ""],
    ["Trương Bảo Long", "09/03/2015", "", "", "", ""],
    ["", "", "", "", "", "0912345678"],
    ["Lý Hoàng Nam", "31/02/2015", "", "", "", ""],
  ];
  const analyzed = analyzeImport(toRawRows(cells, MAP), { existing: ex, mode: "fill-empty", todayISO: TODAY, skipLines: new Set([5]) });

  it("summarizeImport đếm khớp, mới, lỗi, bỏ qua", () => {
    expect(summarizeImport(analyzed)).toEqual({ total: 4, matched: 1, matchedChanged: 1, added: 1, errors: 1, skipped: 1 });
  });
  it("importOpsOf: em mới và em khớp có thay đổi; em có lỗi không được nhập", () => {
    const ops = importOpsOf(analyzed);
    expect(ops.adds).toHaveLength(1);
    expect(ops.adds[0]).toMatchObject({ givenName: "Long", familyName: "Trương", dob: "2015-03-09" });
    expect(ops.updates).toEqual([{ id: "a", patch: { gender: "nam" } }]);
  });
  it("missingFromFile liệt kê em đang học không có trong file (chỉ báo, không xoá)", () => {
    expect(missingFromFile(ex, analyzed).map((s) => s.id)).toEqual(["z"]);
  });
  it("giới hạn sĩ số theo school-rules: vượt 35 thì exceeds = true (cảnh báo, không chặn)", () => {
    const many = Array.from({ length: 35 }, (_, i) => student({ id: `s${i}`, givenName: `T${i}`, order: i + 1 }));
    const data = { students: many, settings: null };
    expect(sizeAfterImport(data, "5a", 0)).toEqual({ before: 35, next: 35, max: 35, exceeds: false });
    expect(sizeAfterImport(data, "5a", 1)).toEqual({ before: 35, next: 36, max: 35, exceeds: true });
  });
  it("em đã chuyển đi không tính vào sĩ số", () => {
    const data = { students: [student({ id: "a", givenName: "A" }), student({ id: "b", givenName: "B", leftAt: "2026-10-01" })], settings: null };
    expect(sizeAfterImport(data, "5a", 2).before).toBe(1);
  });
});

describe("xuất CSV", () => {
  const list = [
    student({ id: "2", givenName: "Ngọc", familyName: "Trần", middleName: "Bảo", order: 2, gender: "nu", group: 2, guardian: { name: "Lê Thị Hương", relation: "Mẹ", phone: "0123100102" } }),
    student({ id: "1", givenName: "Khang", order: 1, dob: "2015-01-01", gender: "nam", group: 1, tags: ["Chăm chỉ", "Tích cực"] }),
    student({ id: "3", givenName: "Khang", familyName: "Phùng", middleName: "Gia", order: 3, leftAt: "2026-10-02" }),
  ];

  it("mặc định: STT, họ tên, ngày sinh, giới tính, tổ, trạng thái; xếp theo STT; không có em đã chuyển đi", () => {
    const rows = exportRows(list, { columns: ["stt", "name", "dob", "gender", "group", "status"], includeLeft: false });
    expect(rows).toEqual([
      ["STT", "Họ và tên", "Ngày sinh", "Giới tính", "Tổ", "Trạng thái"],
      ["1", "Nguyễn Minh Khang", "01/01/2015", "Nam", "1", "Đang học"],
      ["2", "Trần Bảo Ngọc", "", "Nữ", "2", "Đang học"],
    ]);
  });
  it("gồm em đã chuyển đi: xếp cuối, STT trống, ghi ngày chuyển đi", () => {
    const rows = exportRows(list, { columns: ["stt", "name", "status"], includeLeft: true });
    expect(rows[3]).toEqual(["", "Phùng Gia Khang", "Đã chuyển đi 02/10/2026"]);
  });
  it("SĐT chỉ xuất khi chọn cột; có dấu cách để Excel không làm rơi số 0", () => {
    const without = exportRows(list, { columns: ["name"], includeLeft: false });
    expect(JSON.stringify(without)).not.toContain("0123");
    const withPhone = exportRows(list, { columns: ["name", "guardianName", "guardianPhone"], includeLeft: false });
    expect(withPhone[2]).toEqual(["Trần Bảo Ngọc", "Lê Thị Hương", "0123 100 102"]);
    expect(formatPhoneForSheet("0912345678")).toBe("0912 345 678");
  });
  it("tag nối bằng dấu chấm phẩy", () => {
    expect(exportRows(list, { columns: ["tags"], includeLeft: false })[1]).toEqual(["Chăm chỉ; Tích cực"]);
  });
  it("CSV có BOM UTF-8, CRLF, bọc ngoặc kép khi cần", () => {
    const { csv, count } = exportStudentsCsv(list, { columns: ["name", "tags"], includeLeft: false });
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain("\r\n");
    expect(csv.endsWith("\r\n")).toBe(true);
    expect(count).toBe(2);
    expect(csvEscape('Lê "An", B')).toBe('"Lê ""An"", B"');
    expect(toCsv([["a", "b,c"]])).toBe("\uFEFFa,\"b,c\"\r\n");
  });
  it("chống công thức Excel: ô bắt đầu bằng = + - @ được thêm dấu nháy", () => {
    expect(safeCell("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(safeCell("@abc")).toBe("'@abc");
    expect(safeCell("Nguyễn")).toBe("Nguyễn");
    const evil = [student({ id: "e", givenName: "=HYPERLINK(x)" })];
    expect(exportRows(evil, { columns: ["tags", "guardianName"], includeLeft: false })[1]).toEqual(["", ""]);
    const evil2 = [student({ id: "e", givenName: "x", tags: ["=cmd"] })];
    expect(exportRows(evil2, { columns: ["tags"], includeLeft: false })[1]).toEqual(["'=cmd"]);
  });
  it("xuất rồi nhập lại: file xuất đọc lại được và khớp 100% với danh sách (vòng khứ hồi)", () => {
    const { csv } = exportStudentsCsv(list, { columns: ["name", "dob", "gender", "group", "guardianName", "guardianPhone"], includeLeft: false });
    const { rows } = parseDelimited(csv);
    const mapping = guessMapping(rows[0]);
    expect(mapping).toEqual(["fullName", "dob", "gender", "group", "guardianName", "phone"]);
    const res = analyzeImport(toRawRows(rows.slice(1), mapping), { existing: list, mode: "fill-empty", todayISO: TODAY });
    expect(res.map((r) => r.status)).toEqual(["match", "match"]);
    expect(res.every((r) => r.changes.length === 0)).toBe(true);
  });
  it("tên file", () => {
    expect(exportFileName("5A", new Date(2026, 11, 23))).toBe("ds-lop-5a-2026-12-23.csv");
  });
});
