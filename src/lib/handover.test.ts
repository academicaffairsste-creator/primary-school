import "fake-indexeddb/auto";
import Dexie from "dexie";
import { afterEach, describe, expect, it } from "vitest";
import { HANDOVER_STATUS_LABEL } from "@/config/handover";
import { emptyResult, indexResults } from "./assessment";
import { parseBackupText, validateBackup } from "./db/backup";
import { createBackup } from "./db/backup";
import { SproutDB } from "./db/dexie-db";
import { DexieRepository } from "./db/repository";
import { buildSampleData } from "./db/seed";
import type { ExemptionRecord, HandoverRecord, ResultRecord, StudentRecord } from "./db/types";
import {
  addStrength,
  applyHandoverPatch,
  appliesToClass,
  checkDeadlineInput,
  completionText,
  countByStatus,
  deadlineInfo,
  handoverCsv,
  handoverCsvRows,
  handoverFileName,
  handoverReminder,
  newSheet,
  prefillFor,
  printableSheet,
  sanitizeHandover,
  sheetProgress,
  sourceNote,
} from "./handover";

const NOW = new Date(2026, 11, 23, 9, 0);
const ISO = NOW.toISOString();
const st = (order: number): StudentRecord => ({ id: `5a-${String(order).padStart(3, "0")}`, classId: "5a", code: `5A-${String(order).padStart(3, "0")}`, order, familyName: "Nguyễn", middleName: "Văn", givenName: `Em${order}`, tags: [], flagged: false });
const res = (studentId: string, periodId: string, p: Partial<ResultRecord> = {}): ResultRecord => ({ ...emptyResult("5a", studentId, periodId, ISO), ...p });
const ex = (studentId: string, subjectId: string): ExemptionRecord => ({ id: `${studentId}_${subjectId}`, classId: "5a", studentId, subjectId, createdAt: ISO });
const idxOf = (results: ResultRecord[], ex2: ExemptionRecord[] = []) => indexResults(results, ex2);

describe("điền sẵn từ Sổ theo dõi", () => {
  it("lấy kết quả MỚI NHẤT của từng môn và ghi kỳ đã dùng", () => {
    const idx = idxOf([
      res("5a-001", "gk1", { subjects: { toan: { level: "H", score: 6 }, "tieng-viet": { level: "H", score: 7, comment: "Cần luyện đọc" } } }),
      res("5a-001", "ck1", { subjects: { toan: { level: "T", score: 9, comment: "  Làm bài nhanh  " } } }),
    ]);
    const p = prefillFor("5a-001", idx);
    expect(p.subjects.toan).toEqual({ level: "T", score: 9, comment: "Làm bài nhanh" });
    expect(p.basedOn.toan).toBe("ck1");
    // Tiếng Việt chưa có ở ck1 → lấy gk1
    expect(p.subjects["tieng-viet"]).toEqual({ level: "H", score: 7, comment: "Cần luyện đọc" });
    expect(p.basedOn["tieng-viet"]).toBe("gk1");
    expect(p.subjects["ngoai-ngu-1"]).toBeUndefined();
  });

  it("môn được miễn không điền sẵn mà ghi là miễn; môn không thuộc phiếu bị bỏ", () => {
    const idx = idxOf([res("5a-001", "gk1", { subjects: { "ngoai-ngu-1": { level: "T" }, "khoa-hoc": { level: "T" }, toan: { level: "H" } } })], [ex("5a-001", "ngoai-ngu-1")]);
    const p = prefillFor("5a-001", idx);
    expect(p.exempt).toEqual(["ngoai-ngu-1"]);
    expect(p.subjects["ngoai-ngu-1"]).toBeUndefined();
    expect(Object.keys(p.subjects)).toEqual(["toan"]);
  });

  it("gợi ý phẩm chất/năng lực chỉ gồm mục mức Tốt ở kỳ mới nhất có đánh giá; không tự điền", () => {
    const idx = idxOf([
      res("5a-001", "gk1", { qualities: { "Yêu nước": "T" }, competencies: { "Tính toán": "Đ" } }),
      res("5a-001", "ck1", { qualities: { "Yêu nước": "Đ", "Nhân ái": "T", "Chăm chỉ": "C" }, competencies: { "Tự chủ và tự học": "T", "Tính toán": "T", "Ngôn ngữ": "Đ" } }),
    ]);
    const p = prefillFor("5a-001", idx);
    expect(p.suggestions).toEqual(["Nhân ái", "Tự chủ và tự học", "Tính toán"]);
    const sheet = newSheet("5a", "5a-001", p, ISO);
    expect(sheet.strengths).toBe("");
    expect(sheet.status).toBe("todo");
  });

  it("hoàn thành chương trình lấy từ kỳ cuối năm, chỉ đọc", () => {
    expect(prefillFor("5a-001", idxOf([res("5a-001", "cn", { completion: "yes" })])).completion).toBe("yes");
    expect(prefillFor("5a-001", idxOf([res("5a-001", "gk1", { completion: "yes" })])).completion).toBeUndefined();
    expect(completionText("yes")).toBe("Đã hoàn thành chương trình tiểu học");
    expect(completionText("no")).toBe("Chưa hoàn thành chương trình tiểu học");
    expect(completionText(undefined)).toBe("Chưa xác định");
  });
});

describe("sửa phiếu", () => {
  const base = () => newSheet("5a", "5a-001", prefillFor("5a-001", idxOf([res("5a-001", "gk1", { subjects: { toan: { level: "T", score: 9 } } })])), ISO);

  it("sửa mức/điểm/nhận xét từng ô; bỏ hết thì ô biến mất; sửa → 'Đang soạn'", () => {
    let h = base();
    expect(h.status).toBe("todo");
    h = applyHandoverPatch(h, { type: "level", subjectId: "tieng-viet", level: "H" }, ISO);
    expect(h.status).toBe("doing");
    expect(h.subjects["tieng-viet"]).toEqual({ level: "H" });
    h = applyHandoverPatch(h, { type: "score", subjectId: "tieng-viet", score: 7 }, ISO);
    h = applyHandoverPatch(h, { type: "comment", subjectId: "tieng-viet", text: "Cần luyện đọc diễn cảm." }, ISO);
    expect(h.subjects["tieng-viet"]).toEqual({ level: "H", score: 7, comment: "Cần luyện đọc diễn cảm." });
    h = applyHandoverPatch(h, { type: "level", subjectId: "tieng-viet", level: null }, ISO);
    h = applyHandoverPatch(h, { type: "score", subjectId: "tieng-viet", score: null }, ISO);
    h = applyHandoverPatch(h, { type: "comment", subjectId: "tieng-viet", text: "" }, ISO);
    expect(h.subjects["tieng-viet"]).toBeUndefined();
  });

  it("trạng thái đổi thẳng; 'Đã xong' không bị tự đổi khi sửa nội dung", () => {
    let h = applyHandoverPatch(base(), { type: "status", status: "done" }, ISO);
    expect(h.status).toBe("done");
    h = applyHandoverPatch(h, { type: "note", text: "Cần chỗ ngồi gần bảng." }, ISO);
    expect(h.status).toBe("done");
    h = applyHandoverPatch(h, { type: "status", status: "todo" }, ISO);
    expect(h.status).toBe("todo");
  });

  it("điền lại chỉ ghi đè môn có dữ liệu trong Sổ và giữ chữ giáo viên đã viết", () => {
    let h = base();
    h = applyHandoverPatch(h, { type: "strengths", text: "Chăm chỉ" }, ISO);
    h = applyHandoverPatch(h, { type: "level", subjectId: "toan", level: "C" }, ISO);
    h = applyHandoverPatch(h, { type: "comment", subjectId: "ngoai-ngu-1", text: "Phát âm rõ" }, ISO);
    const fresh = prefillFor("5a-001", idxOf([res("5a-001", "cn", { subjects: { toan: { level: "T", score: 10 } } })]));
    const out = applyHandoverPatch(h, { type: "refill", prefill: fresh }, ISO);
    expect(out.subjects.toan).toEqual({ level: "T", score: 10 });
    expect(out.basedOn?.toan).toBe("cn");
    expect(out.subjects["ngoai-ngu-1"]).toEqual({ comment: "Phát âm rõ" });
    expect(out.strengths).toBe("Chăm chỉ");
  });

  it("thêm phẩm chất vào ô: không trùng (không dấu), nối bằng dấu phẩy, không vượt giới hạn", () => {
    expect(addStrength("", "Nhân ái")).toBe("Nhân ái");
    expect(addStrength("Chăm chỉ.", "Nhân ái")).toBe("Chăm chỉ, Nhân ái");
    expect(addStrength("chăm chỉ, nhân ai", "Nhân ái")).toBe("chăm chỉ, nhân ai");
    expect(addStrength("x".repeat(599), "Nhân ái")).toBe("x".repeat(599));
  });

  it("chuẩn hoá trước khi ghi: bỏ môn lạ, mức lạ, điểm lẻ/ngoài thang; cắt chữ dài", () => {
    const dirty: HandoverRecord = {
      ...base(),
      subjects: { toan: { level: "Z", score: 11, comment: "  ok " }, "tieng-viet": { level: "H", score: 7.5 }, "khoa-hoc": { level: "T" }, "ngoai-ngu-1": { level: "T", score: 10 } },
      basedOn: { toan: "gk1", "khoa-hoc": "gk1", "tieng-viet": "khong-co" },
      strengths: ` ${"a".repeat(700)} `,
      note: "  ghi chú  ",
    };
    const out = sanitizeHandover(dirty);
    expect(out.subjects).toEqual({ toan: { comment: "ok" }, "tieng-viet": { level: "H" }, "ngoai-ngu-1": { level: "T", score: 10 } });
    expect(out.basedOn).toEqual({ toan: "gk1" });
    expect(out.strengths).toHaveLength(600);
    expect(out.note).toBe("ghi chú");
  });
});

describe("in phiếu và ghi nguồn số liệu", () => {
  const pre = prefillFor("5a-001", idxOf([res("5a-001", "gk1", { subjects: { toan: { level: "T", score: 9, comment: "Giỏi" }, "tieng-viet": { level: "H" } } })]));

  it("phiếu chưa soạn: in mức/điểm điền sẵn nhưng để trống nhận xét và các ô chữ", () => {
    const p = printableSheet(undefined, "5a", "5a-001", pre, ISO);
    expect(p.subjects.toan).toEqual({ level: "T", score: 9 });
    expect(p.strengths).toBe("");
    expect(p.note).toBe("");
  });
  it("phiếu đã lưu: in đúng nội dung đã lưu", () => {
    const saved = applyHandoverPatch(newSheet("5a", "5a-001", pre, ISO), { type: "comment", subjectId: "toan", text: "Nhanh" }, ISO);
    expect(printableSheet(saved, "5a", "5a-001", pre, ISO)).toBe(saved);
  });

  it("chưa có kết quả cuối năm → ghi rõ lấy từ kết quả mới nhất", () => {
    const h = newSheet("5a", "5a-001", pre, ISO);
    expect(sourceNote(h)).toBe("Chưa có kết quả cuối năm. Số liệu lấy từ kết quả mới nhất trong Sổ theo dõi (Giữa HK1).");
  });
  it("có kết quả cuối năm → ghi nguồn cuối năm", () => {
    const p2 = prefillFor("5a-001", idxOf([res("5a-001", "cn", { subjects: { toan: { level: "T" }, "tieng-viet": { level: "T" } } })]));
    expect(sourceNote(newSheet("5a", "5a-001", p2, ISO))).toBe("Nguồn: kết quả Cuối năm trong Sổ theo dõi.");
  });
  it("các môn lấy từ kỳ khác nhau → liệt kê từng môn", () => {
    const p3 = prefillFor("5a-001", idxOf([res("5a-001", "gk1", { subjects: { toan: { level: "T" } } }), res("5a-001", "ck1", { subjects: { "tieng-viet": { level: "H" } } })]));
    expect(sourceNote(newSheet("5a", "5a-001", p3, ISO))).toBe("Chưa có kết quả cuối năm. Số liệu lấy từ kết quả mới nhất trong Sổ theo dõi (Toán: Giữa HK1; Tiếng Việt: Cuối HK1).");
  });
  it("chưa có kết quả nào / số liệu tự nhập", () => {
    expect(sourceNote(newSheet("5a", "5a-001", prefillFor("5a-001", idxOf([])), ISO))).toBe("Chưa có kết quả các môn trong Sổ theo dõi.");
    const manual = applyHandoverPatch(newSheet("5a", "5a-001", prefillFor("5a-001", idxOf([])), ISO), { type: "level", subjectId: "toan", level: "T" }, ISO);
    expect(sourceNote(manual)).toBe("Số liệu do giáo viên nhập.");
  });
});

describe("tiến độ và thống kê số lượng", () => {
  it("4 mục của phiếu; môn miễn tính là đã có", () => {
    const h = applyHandoverPatch(newSheet("5a", "5a-001", prefillFor("5a-001", idxOf([res("5a-001", "gk1", { subjects: { toan: { level: "T" } } })])), ISO), { type: "strengths", text: "Chăm chỉ" }, ISO);
    expect(sheetProgress(h, ["ngoai-ngu-1"]).map((i) => [i.key, i.filled])).toEqual([["toan", true], ["tieng-viet", false], ["ngoai-ngu-1", true], ["strengths", true]]);
  });
  it("đếm phiếu theo trạng thái: em chưa có bản ghi = Chưa soạn", () => {
    const students = [st(1), st(2), st(3), st(4)];
    const recs = [{ ...newSheet("5a", "5a-001", prefillFor("5a-001", idxOf([])), ISO), status: "done" as const }, { ...newSheet("5a", "5a-002", prefillFor("5a-002", idxOf([])), ISO), status: "doing" as const }];
    expect(countByStatus(students, recs)).toEqual({ todo: 2, doing: 1, done: 1, total: 4 });
    // bản ghi của em đã chuyển đi (không còn trong danh sách đang học) không được đếm
    expect(countByStatus([st(3)], recs)).toEqual({ todo: 1, doing: 0, done: 0, total: 1 });
  });
  it("chỉ lớp chủ nhiệm khối 5 có bàn giao", () => {
    expect(appliesToClass({ role: "homeroom", grade: 5 })).toBe(true);
    expect(appliesToClass({ role: "subject", grade: 5 })).toBe(false);
    expect(appliesToClass({ role: "homeroom", grade: 4 })).toBe(false);
  });
});

describe("hạn bàn giao do giáo viên tự nhập", () => {
  it("kiểm tra ô nhập: trống = chưa đặt; ngày sai bị từ chối", () => {
    expect(checkDeadlineInput("")).toEqual({ ok: true, value: undefined });
    expect(checkDeadlineInput("2027-07-15")).toEqual({ ok: true, value: "2027-07-15" });
    for (const bad of ["15/07/2027", "2027-02-30", "2027-13-01", "1999-01-01", "abc"]) expect(checkDeadlineInput(bad).ok, bad).toBe(false);
  });
  it("chưa nhập hạn → không có thông tin, không nhắc", () => {
    expect(deadlineInfo(undefined, "2027-06-20")).toEqual({ state: "none" });
    expect(handoverReminder(undefined, "2027-06-20", { todo: 35, doing: 0, done: 0, total: 35 }, "5a")).toBeNull();
  });
  it("tính số ngày còn lại và mốc bắt đầu nhắc (30 ngày trước)", () => {
    const i = deadlineInfo("2027-07-15", "2026-12-02");
    expect(i).toMatchObject({ state: "set", daysLeft: 225, passed: false, remindFrom: "2027-06-15", reminding: false });
    expect(deadlineInfo("2027-07-15", "2027-06-15")).toMatchObject({ daysLeft: 30, reminding: true });
    expect(deadlineInfo("2027-07-15", "2027-07-16")).toMatchObject({ daysLeft: -1, passed: true, reminding: true });
  });
  it("nhắc chỉ khi đã tới mốc và còn phiếu chưa xong", () => {
    const c = { todo: 30, doing: 4, done: 1, total: 35 };
    expect(handoverReminder("2027-07-15", "2027-06-10", c, "5a")).toBeNull();
    expect(handoverReminder("2027-07-15", "2027-06-20", c, "5a")).toEqual({ id: "handover", text: "Còn 25 ngày đến hạn bàn giao lên lớp 6: còn 34/35 phiếu chưa xong", action: { label: "Mở phiếu", href: "/lop/5a/ban-giao" } });
    expect(handoverReminder("2027-07-15", "2027-07-15", c, "5a")?.text).toMatch(/^Hôm nay là hạn/);
    expect(handoverReminder("2027-07-15", "2027-07-20", c, "5a")?.text).toMatch(/^Đã qua hạn bàn giao lên lớp 6: còn 34\/35/);
    expect(handoverReminder("2027-07-15", "2027-06-20", { todo: 0, doing: 0, done: 35, total: 35 }, "5a")).toBeNull();
  });
});

describe("xuất CSV", () => {
  it("điền sẵn từ Sổ, ghi trạng thái, nguồn; môn miễn ghi 'Miễn'; ô nguy hiểm được trung hoà", () => {
    const students = [st(1), st(2)];
    const results = [res("5a-001", "gk1", { subjects: { toan: { level: "T", score: 9, comment: "=HYPERLINK(\"x\")" } }, completion: undefined }), res("5a-002", "gk1", { subjects: { "ngoai-ngu-1": { level: "T" } } })];
    const rows = handoverCsvRows({ students, records: [], results, exemptions: [ex("5a-002", "ngoai-ngu-1")], statusLabel: HANDOVER_STATUS_LABEL, nowISO: ISO });
    expect(rows[0][0]).toBe("Mã học sinh");
    expect(rows).toHaveLength(3);
    const header = rows[0];
    const r1 = rows[1];
    expect(r1[header.indexOf("Trạng thái phiếu")]).toBe("Chưa soạn");
    expect(r1[header.indexOf("Toán - Mức")]).toBe("Hoàn thành tốt");
    expect(r1[header.indexOf("Toán - Điểm KTĐK")]).toBe("9");
    // phiếu chưa soạn: không in nhận xét
    expect(r1[header.indexOf("Toán - Nhận xét")]).toBe("");
    expect(r1[header.indexOf("Nguồn số liệu")]).toContain("Giữa HK1");
    expect(rows[2][header.indexOf("Tiếng Anh (Ngoại ngữ 1) - Mức")]).toBe("Miễn");
    const { csv, rowCount } = handoverCsv({ students, records: [], results, exemptions: [], statusLabel: HANDOVER_STATUS_LABEL, nowISO: ISO });
    expect(rowCount).toBe(2);
    expect(csv).not.toMatch(/(^|,)=/m);
  });
  it("tên file", () => {
    expect(handoverFileName("5A", new Date(2027, 5, 3))).toBe("ban-giao-lop-6-5a-2027-06-03.csv");
  });
});

// ---------------------------------------------------------------------------
// Lưu trữ: Dexie 6 → 7, sao lưu, xoá học sinh
// ---------------------------------------------------------------------------
let names: string[] = [];
let counter = 0;
const newName = () => {
  const n = `sprout-m8-${++counter}`;
  names.push(n);
  return n;
};
afterEach(async () => {
  await Promise.all(names.map((n) => Dexie.delete(n)));
  names = [];
});
const freshRepo = () => new DexieRepository(new SproutDB(newName()));

describe("Dexie 6 → 7 và lưu phiếu bàn giao", () => {
  it("nâng cấp từ phiên bản 6 giữ dữ liệu cũ; bảng phiếu mới rỗng; ghi được phiếu", async () => {
    const name = newName();
    const old = new Dexie(name);
    old.version(6).stores({
      meta: "key", teacher: "id", settings: "key", classes: "id, grade", students: "id, classId, order", attendance: "id, classId, date, [classId+date]", schedule: "id, classId, weekday, fromWeek", comments: "id, studentId, date",
      lessonPlans: "id, classId, week, subjectId", homeroomNotes: "id, classId, date", results: "id, classId, studentId, periodId", exemptions: "id, classId, studentId",
      resources: "id, subjectId, kind, week", assignments: "id, classId, status, dueDate, lessonPlanId, resourceId", submissions: "id, assignmentId, studentId, classId", resourceFiles: "id",
    });
    await old.open();
    await old.table("students").put(st(1));
    old.close();

    const repo = new DexieRepository(new SproutDB(name));
    const loaded = await repo.loadAll();
    expect(loaded.students).toHaveLength(1);
    expect(loaded.handovers).toEqual([]);
    const sheet = newSheet("5a", "5a-001", prefillFor("5a-001", idxOf([])), ISO);
    await repo.saveHandover(applyHandoverPatch(sheet, { type: "strengths", text: "Chăm chỉ" }, ISO));
    expect((await repo.loadAll()).handovers).toMatchObject([{ id: "5a-001", status: "doing", strengths: "Chăm chỉ" }]);
  });

  it("không ghi phiếu cho em không có hoặc sai lớp; xoá phiếu về 'Chưa soạn'", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const s = newSheet("5a", "5a-001", prefillFor("5a-001", idxOf([])), ISO);
    await expect(repo.saveHandover({ ...s, studentId: "khong-co", id: "khong-co" })).rejects.toThrow();
    await expect(repo.saveHandover({ ...s, classId: "5b" })).rejects.toThrow();
    await repo.saveHandover({ ...s, status: "done" });
    expect((await repo.loadAll()).handovers.find((h) => h.id === "5a-001")?.status).toBe("done");
    await repo.deleteHandover("5a-001");
    expect((await repo.loadAll()).handovers.find((h) => h.id === "5a-001")).toBeUndefined();
  });

  it("xoá học sinh xoá phiếu; hoàn tác trả lại phiếu; em chuyển đi vẫn giữ phiếu (QĐ 18)", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const before = await repo.loadAll();
    expect(before.handovers.map((h) => h.id)).toContain("5a-001");
    const snap = await repo.deleteStudent("5a-001");
    expect((await repo.loadAll()).handovers.find((h) => h.id === "5a-001")).toBeUndefined();
    await repo.restoreStudent(snap);
    expect((await repo.loadAll()).handovers.find((h) => h.id === "5a-001")).toEqual(before.handovers.find((h) => h.id === "5a-001"));
    await repo.transferOutStudent("5a-001", { date: "2026-12-10", toSchool: "Trường X" });
    const after = await repo.loadAll();
    expect(after.handovers.find((h) => h.id === "5a-001")).toBeDefined();
  });

  it("dữ liệu mẫu có 2 phiếu (đang soạn, đã xong), đều đánh dấu mẫu và hợp lệ", () => {
    const d = buildSampleData(NOW);
    expect(d.handovers.map((h) => [h.studentId, h.status, h.isSample])).toEqual([["5a-001", "doing", true], ["5a-002", "done", true]]);
    expect(validateBackup(createBackup(d, NOW)).ok).toBe(true);
  });
});

describe("sao lưu có phiếu bàn giao", () => {
  const file = () => JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));
  it("khứ hồi qua khôi phục giữ nguyên phiếu và hạn bàn giao", async () => {
    const f = file();
    f.data.settings.handoverDeadline = "2027-07-15";
    const parsed = parseBackupText(JSON.stringify(f));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(parsed.summary.handovers).toBe(2);
    const repo = freshRepo();
    const r = await repo.restoreBackup(parsed.backup);
    expect(r.handovers).toBe(2);
    const after = await repo.loadAll();
    expect(after.settings?.handoverDeadline).toBe("2027-07-15");
    expect(after.handovers).toHaveLength(2);
  });
  it("file cũ (trước M8) không có handovers hoặc hạn vẫn khôi phục được", async () => {
    const f = file();
    delete f.data.handovers;
    f.schemaVersion = 6;
    const parsed = parseBackupText(JSON.stringify(f));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(parsed.summary.handovers).toBe(0);
    const repo = freshRepo();
    expect((await repo.restoreBackup(parsed.backup)).handovers).toBe(0);
  });
  it("phiếu sai bị từ chối: em không tồn tại, trạng thái lạ, id lệch mã em, khác lớp, hạn sai định dạng", () => {
    const bad = (mut: (f: ReturnType<typeof file>) => void) => {
      const f = file();
      mut(f);
      return validateBackup(f);
    };
    expect(bad((f) => (f.data.handovers[0].studentId = "khong-co")).ok).toBe(false);
    expect(bad((f) => (f.data.handovers[0].status = "xong")).ok).toBe(false);
    expect(bad((f) => (f.data.handovers[0].id = "x")).ok).toBe(false);
    expect(bad((f) => (f.data.handovers[0].classId = "5b")).ok).toBe(false);
    expect(bad((f) => (f.data.handovers[1].id = f.data.handovers[0].id)).ok).toBe(false);
    expect(bad((f) => (f.data.handovers[0].subjects.toan = { level: 5 })).ok).toBe(false);
    expect(bad((f) => (f.data.settings.handoverDeadline = "15/07/2027")).ok).toBe(false);
    expect(bad((f) => (f.data.settings.handoverDeadline = "2027-07-15")).ok).toBe(true);
  });
});
