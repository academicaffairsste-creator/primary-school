import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { SproutDB } from "./db/dexie-db";
import { DexieRepository } from "./db/repository";
import { buildSampleData } from "./db/seed";
import type { AppData } from "./db/types";
import {
  buildHomeroomBook,
  buildNote,
  buildStudentReport,
  docHeader,
  monthsInRange,
  notesOfClass,
  phoneForPrint,
  plannedRange,
  resolveRange,
} from "./homeroom-book";

const NOW = new Date(2026, 11, 2, 9, 15); // 02/12/2026
const TODAY = "2026-12-02";
const sample = () => buildSampleData(NOW);
const settings = { week1Start: "2026-09-07" };

describe("khoảng thời gian", () => {
  it("HK1 = 18 tuần từ ngày bắt đầu tuần 1; HK2 = 17 tuần tiếp theo; cả năm gộp hai", () => {
    expect(plannedRange(settings, "hk1")).toEqual({ from: "2026-09-07", to: "2027-01-10" });
    expect(plannedRange(settings, "hk2")).toEqual({ from: "2027-01-11", to: "2027-05-09" });
    expect(plannedRange(settings, "year")).toEqual({ from: "2026-09-07", to: "2027-05-09" });
  });
  it("resolveRange cắt 'đến' bằng hôm nay; tuỳ chọn sai thứ tự được hoán đổi", () => {
    expect(resolveRange(settings, { kind: "hk1" }, TODAY)).toEqual({ from: "2026-09-07", to: TODAY });
    expect(resolveRange(settings, { kind: "custom", custom: { from: "2026-11-30", to: "2026-10-01" } }, TODAY)).toEqual({ from: "2026-10-01", to: "2026-11-30" });
  });
  it("học kỳ chưa bắt đầu: khoảng gói về một ngày, không âm", () => {
    expect(resolveRange(settings, { kind: "hk2" }, TODAY)).toEqual({ from: "2027-01-11", to: "2027-01-11" });
  });
  it("monthsInRange liệt kê các tháng, qua năm mới", () => {
    expect(monthsInRange({ from: "2026-09-07", to: "2026-12-02" })).toEqual(["2026-09", "2026-10", "2026-11", "2026-12"]);
    expect(monthsInRange({ from: "2026-11-15", to: "2027-01-05" })).toEqual(["2026-11", "2026-12", "2027-01"]);
  });
});

describe("đầu tờ in", () => {
  it("có tên trường/phòng thì in HOA; thiếu thì để chỗ trống và báo thiếu", () => {
    expect(docHeader({ schoolName: "Trường Tiểu học Sao Mai", districtOffice: "Phòng GD&ĐT Quận 1" })).toEqual({
      office: "PHÒNG GD&ĐT QUẬN 1",
      school: "TRƯỜNG TIỂU HỌC SAO MAI",
      missing: false,
    });
    expect(docHeader({})).toEqual({ office: "PHÒNG GD&ĐT [Tên phòng]", school: "TRƯỜNG TIỂU HỌC [Tên trường]", missing: true });
    expect(docHeader({ schoolName: "  " }).missing).toBe(true);
  });
});

describe("SĐT trong bản in", () => {
  it("đầy đủ / che 3 số giữa / không in", () => {
    expect(phoneForPrint("0123100137", "full")).toBe("0123 100 137");
    expect(phoneForPrint("0123100137", "masked")).toBe("0123 ••• 137");
    expect(phoneForPrint("0123100137", "none")).toBe("");
    expect(phoneForPrint(undefined, "full")).toBe("");
  });
});

describe("ghi chép công tác chủ nhiệm", () => {
  const ok = { classId: "5a", date: "2026-11-20", kind: "other" as const, text: "  Lớp làm thiệp.  " };
  it("hợp lệ: cắt khoảng trắng, đặt mã theo thời điểm; học sinh trống thì bỏ", () => {
    const r = buildNote({ ...ok, studentId: "" }, TODAY, NOW);
    expect(r.ok && r.note.text).toBe("Lớp làm thiệp.");
    expect(r.ok && r.note.studentId).toBeUndefined();
    expect(r.ok && r.note.id).toBe(`hn-${NOW.getTime()}`);
  });
  it("nội dung trống, ngày tương lai, ngày sai, quá dài bị từ chối kèm thông báo", () => {
    expect(buildNote({ ...ok, text: "   " }, TODAY, NOW)).toMatchObject({ ok: false, field: "text" });
    expect(buildNote({ ...ok, date: "2026-12-03" }, TODAY, NOW)).toMatchObject({ ok: false, field: "date" });
    expect(buildNote({ ...ok, date: "" }, TODAY, NOW)).toMatchObject({ ok: false, field: "date" });
    expect(buildNote({ ...ok, text: "x".repeat(2001) }, TODAY, NOW)).toMatchObject({ ok: false, field: "text" });
  });
  it("notesOfClass: lớp này, mới nhất trước", () => {
    const data = sample();
    const list = notesOfClass(data, "5a");
    expect(list.length).toBeGreaterThan(1);
    expect(list.every((n) => n.classId === "5a")).toBe(true);
    expect([...list].sort((a, b) => b.date.localeCompare(a.date))).toEqual(list);
    expect(notesOfClass(data, "5b")).toEqual([]);
  });
});

describe("gom dữ liệu Sổ chủ nhiệm (5A mẫu)", () => {
  const data = sample();
  const range = resolveRange(data.settings!, { kind: "hk1" }, TODAY);
  const book = buildHomeroomBook(data, "5a", range)!;

  it("thông tin lớp: sĩ số đầu năm 35 (34 em + em sau đó chuyển đi), hiện tại 35", () => {
    expect(book.cls.name).toBe("5A");
    expect(book.teacherName).toBe(data.teacher?.fullName);
    expect(book.initialSize).toBe(35); // 34 em học từ đầu năm + Phùng Gia Khang (sau đó chuyển đi); Đặng Phương Nhi vào sau
    expect(book.currentSize).toBe(35);
    expect(book.movedIn).toBe(1);
    expect(book.movedOut).toBe(1);
  });
  it("danh sách: em chuyển đi vẫn có, nằm cuối; STT tăng dần ở phần đang học", () => {
    const last = book.roster[book.roster.length - 1];
    expect(last.leftAt).toBeTruthy();
    expect(last.givenName).toBe("Khang");
    const active = book.roster.filter((s) => !s.leftAt);
    expect(active).toHaveLength(35);
    expect(active.map((s) => s.order)).toEqual([...active.map((s) => s.order)].sort((a, b) => a - b));
  });
  it("biến động sĩ số theo ngày, có chuyển đi và chuyển đến", () => {
    expect(book.movements.map((m) => m.kind).sort()).toEqual(["in", "out"]);
    expect([...book.movements].sort((a, b) => a.date.localeCompare(b.date))).toEqual(book.movements);
    expect(book.movements.find((m) => m.kind === "out")?.studentName).toBe("Phùng Gia Khang");
  });
  it("điểm danh theo tháng: mỗi em có đủ tháng; muộn không tính vắng; cộng khớp từng tháng", () => {
    expect(book.months[0]).toBe("2026-09");
    expect(book.months.at(-1)).toBe("2026-12");
    for (const row of book.attendance) {
      const sumP = book.months.reduce((n, m) => n + row.byMonth[m].excused, 0);
      const sumK = book.months.reduce((n, m) => n + row.byMonth[m].unexcused, 0);
      expect(row.excused).toBe(sumP);
      expect(row.unexcused).toBe(sumK);
    }
    const khang = book.attendance.find((r) => r.student.id === "5a-001")!;
    expect(khang.byMonth["2026-10"].excused).toBe(1); // vắng có phép 15/10
    expect(khang.unexcused).toBe(0); // muộn 19/11 không phải vắng
  });
  it("điểm danh chỉ tính khi em còn trong lớp: em chuyển đi không bị tính vắng sau ngày chuyển", () => {
    const d: AppData = JSON.parse(JSON.stringify(data));
    d.attendance.push({ id: "5a_2026-11-03", classId: "5a", date: "2026-11-03", records: {}, savedAt: NOW.toISOString() });
    const gone = d.students.find((s) => s.leftAt)!;
    d.attendance.at(-1)!.records[gone.id] = "K";
    const b = buildHomeroomBook(d, "5a", range)!;
    expect(b.attendance.find((r) => r.student.id === gone.id)!.unexcused).toBe(0);
  });
  it("giới hạn theo khoảng: khoảng tháng 11 chỉ lấy ghi chép trong tháng 11", () => {
    const b = buildHomeroomBook(data, "5a", { from: "2026-11-01", to: "2026-11-30" })!;
    expect(b.months).toEqual(["2026-11"]);
    expect(b.notes.every((n) => n.date >= "2026-11-01" && n.date <= "2026-11-30")).toBe(true);
    expect(b.notes.length).toBeLessThan(book.notes.length);
  });
  it("ghi chép trong sổ xếp theo ngày tăng dần", () => {
    expect([...book.notes].sort((a, b) => a.date.localeCompare(b.date))).toEqual(book.notes);
    expect(book.notes.length).toBeGreaterThanOrEqual(4);
  });
  it("nhận xét theo ngày gom theo học sinh, chỉ em có nhận xét", () => {
    expect(book.comments.length).toBeGreaterThan(0);
    expect(book.comments.every((c) => c.items.length > 0)).toBe(true);
  });
  it("không có xếp hạng hay điểm trung bình trong dữ liệu sổ", () => {
    const keys = Object.keys(book).join(" ").toLowerCase();
    expect(keys).not.toMatch(/rank|hang|average|trung ?binh|top/);
  });
  it("lớp không tồn tại → null", () => {
    expect(buildHomeroomBook(data, "khong-co", range)).toBeNull();
  });
});

describe("báo cáo một học sinh", () => {
  const data = sample();
  const range = resolveRange(data.settings!, { kind: "hk1" }, TODAY);

  it("chỉ gồm dữ liệu của riêng em: đi học theo tháng, nhận xét mới nhất trước", () => {
    const rep = buildStudentReport(data, "5a-001", range)!;
    expect(rep.student.id).toBe("5a-001");
    expect(rep.totals.excused).toBe(1);
    expect(rep.totals.late).toBe(1);
    expect(rep.totals.present + rep.totals.excused + rep.totals.unexcused).toBe(rep.totals.days);
    expect(rep.comments.length).toBe(3);
    expect([...rep.comments].sort((a, b) => b.date.localeCompare(a.date))).toEqual(rep.comments);
    expect(rep.comments.every((c) => c.studentId === "5a-001")).toBe(true);
  });
  it("đổi khoảng thì số liệu đổi theo (chỉ tháng 11)", () => {
    const rep = buildStudentReport(data, "5a-001", { from: "2026-11-01", to: "2026-11-30" })!;
    expect(rep.months.map((m) => m.month)).toEqual(["2026-11"]);
    expect(rep.totals.excused).toBe(0);
    expect(rep.totals.late).toBe(1);
  });
  it("học sinh không tồn tại → null", () => {
    expect(buildStudentReport(data, "khong-co", range)).toBeNull();
  });
});

describe("nhập danh sách vào kho dữ liệu (repository)", () => {
  let n = 0;
  const fresh = () => new DexieRepository(new SproutDB(`m4-${Date.now()}-${n++}`));

  it("thêm em mới + cập nhật em đã có trong một giao dịch; STT/mã tiếp nối; hoàn tác trả lại như cũ", async () => {
    const repo = fresh();
    await repo.ensureSeeded(NOW);
    const before = await repo.loadAll();
    const khang = before.students.find((s) => s.id === "5a-001")!;
    const undo = await repo.importStudents("5a", {
      adds: [{ familyName: "Trương", middleName: "Bảo", givenName: "Long", dob: "2015-03-09" }],
      updates: [{ id: "5a-001", patch: { group: 4 } }],
    });
    const mid = await repo.loadAll();
    expect(mid.students).toHaveLength(before.students.length + 1);
    expect(mid.students.find((s) => s.id === "5a-001")!.group).toBe(4);
    const added = mid.students.find((s) => s.id === undo.addedIds[0])!;
    expect(added.classId).toBe("5a");
    expect(added.order).toBe(Math.max(...before.students.filter((s) => s.classId === "5a").map((s) => s.order)) + 1);
    expect(added.tags).toEqual([]);
    expect(undo.before[0]).toEqual(khang);

    await repo.undoImport(undo);
    expect(await repo.loadAll()).toEqual(before);
  });
  it("lỗi giữa chừng (em cần cập nhật không tồn tại) → không ghi gì cả", async () => {
    const repo = fresh();
    await repo.ensureSeeded(NOW);
    const before = await repo.loadAll();
    await expect(
      repo.importStudents("5a", { adds: [{ familyName: "A", middleName: "", givenName: "B" }], updates: [{ id: "khong-co", patch: {} }] }),
    ).rejects.toThrow();
    expect(await repo.loadAll()).toEqual(before);
  });
  it("lớp không tồn tại → ném lỗi", async () => {
    const repo = fresh();
    await repo.ensureSeeded(NOW);
    await expect(repo.importStudents("khong-co", { adds: [], updates: [] })).rejects.toThrow();
  });
  it("lưu / xoá ghi chép chủ nhiệm", async () => {
    const repo = fresh();
    await repo.ensureSeeded(NOW);
    const r = buildNote({ classId: "5a", date: "2026-12-01", kind: "meeting", text: "Họp cuối kỳ" }, TODAY, NOW);
    if (!r.ok) throw new Error(r.message);
    await repo.saveHomeroomNote(r.note);
    expect((await repo.loadAll()).homeroomNotes.find((x) => x.id === r.note.id)?.text).toBe("Họp cuối kỳ");
    await repo.deleteHomeroomNote(r.note.id);
    expect((await repo.loadAll()).homeroomNotes.find((x) => x.id === r.note.id)).toBeUndefined();
  });
  it("xoá học sinh gỡ liên kết ghi chép, hoàn tác gắn lại; ghi chép không mất", async () => {
    const repo = fresh();
    await repo.ensureSeeded(NOW);
    const linked = (await repo.loadAll()).homeroomNotes.find((x) => x.studentId)!;
    const snap = await repo.deleteStudent(linked.studentId!);
    const after = await repo.loadAll();
    expect(after.homeroomNotes.find((x) => x.id === linked.id)?.studentId).toBeUndefined();
    await repo.restoreStudent(snap);
    expect((await repo.loadAll()).homeroomNotes.find((x) => x.id === linked.id)?.studentId).toBe(linked.studentId);
  });
  it("nâng cấp DB phiên bản 2 lên 3 giữ dữ liệu, thêm bảng ghi chép rỗng", async () => {
    const name = `m4-up-${Date.now()}`;
    const { default: Dexie } = await import("dexie");
    const old = new Dexie(name);
    old.version(1).stores({ meta: "key", teacher: "id", settings: "key", classes: "id, grade", students: "id, classId, order", attendance: "id, classId, date, [classId+date]", schedule: "id, classId, weekday", comments: "id, studentId, date" });
    old.version(2).stores({ lessonPlans: "id, classId, week, subjectId" });
    await old.open();
    await old.table("classes").put({ id: "5z", name: "5Z", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    old.close();
    const repo = new DexieRepository(new SproutDB(name));
    const all = await repo.loadAll();
    expect(all.classes.map((c) => c.id)).toEqual(["5z"]);
    expect(all.homeroomNotes).toEqual([]);
  });
});
