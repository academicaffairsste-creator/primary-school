import "fake-indexeddb/auto";
import { afterEach, describe, expect, it } from "vitest";
import { MSG_NEWER, MSG_NOT_SPROUT, backupFileName, createBackup, parseBackupText, validateBackup, type BackupFile } from "./backup";
import { SproutDB } from "./dexie-db";
import { DexieRepository, RestoreError } from "./repository";
import { buildSampleData } from "./seed";

const NOW = new Date(2026, 11, 2, 9, 15); // Thứ Tư 02/12/2026 09:15
let dbs: SproutDB[] = [];
let counter = 0;

function freshRepo() {
  const db = new SproutDB(`sprout-test-${++counter}`);
  dbs.push(db);
  return new DexieRepository(db);
}

afterEach(async () => {
  await Promise.all(dbs.map((d) => d.delete()));
  dbs = [];
});

/** Bỏ thời điểm xuất file khi so sánh. */
const content = (b: BackupFile) => ({ ...b, exportedAt: "<bỏ qua>" });

describe("Sao lưu → khôi phục", () => {
  it("khôi phục đúng toàn bộ dữ liệu (cùng máy, sau khi dữ liệu bị thay đổi)", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const before = await repo.exportBackup(NOW);
    expect(before.data.students).toHaveLength(36 + 36 + 33);

    // Đi qua JSON đúng như file thật
    const text = JSON.stringify(before);

    // Dữ liệu trên máy bị thay đổi (xoá dữ liệu mẫu, đổi tên GV)
    await repo.clearSampleData();
    await repo.updateTeacher({ displayName: "Tên khác" });
    expect((await repo.loadAll()).students).toHaveLength(0);

    const parsed = parseBackupText(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    await repo.restoreBackup(parsed.backup);

    const after = await repo.exportBackup(new Date(2026, 11, 3));
    expect(content(after)).toEqual(content(before));
  });

  it("khôi phục sang một máy mới (DB trống) cho ra cùng dữ liệu", async () => {
    const source = freshRepo();
    await source.ensureSeeded(NOW);
    const backup = await source.exportBackup(NOW);

    const target = freshRepo();
    const parsed = parseBackupText(JSON.stringify(backup));
    if (!parsed.ok) throw new Error(parsed.message);
    await target.restoreBackup(parsed.backup);

    expect(await target.loadAll()).toEqual(await source.loadAll());
    // Có meta → lần mở sau không nạp đè dữ liệu mẫu
    expect(await target.ensureSeeded(NOW)).toBe(false);
  });

  it("tóm tắt xem trước đếm đúng số lớp / học sinh / bản điểm danh", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const backup = await repo.exportBackup(NOW);
    const result = validateBackup(JSON.parse(JSON.stringify(backup)));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.summary.classes).toBe(3);
    expect(result.summary.students).toBe(105); // 35 + 1 đã chuyển đi (5A) + 36 (5B) + 33 (5C)
    expect(result.summary.attendance).toBe(backup.data.attendance.length);
    expect(result.summary.isSample).toBe(true);
  });

  it("tên file sao lưu theo ngày", () => {
    expect(backupFileName(NOW)).toBe("sprout-saoluu-2026-12-02.json");
  });
});

describe("File khôi phục sai định dạng bị từ chối", () => {
  const good = () => JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));

  it("không phải JSON", () => {
    const r = parseBackupText("đây không phải JSON {");
    expect(r).toMatchObject({ ok: false, reason: "not-json", message: MSG_NOT_SPROUT });
  });

  it("JSON của app khác", () => {
    expect(parseBackupText(JSON.stringify({ hello: "world" }))).toMatchObject({ ok: false, reason: "not-sprout" });
    expect(parseBackupText("[]")).toMatchObject({ ok: false, reason: "not-sprout" });
    expect(parseBackupText("null")).toMatchObject({ ok: false, reason: "not-sprout" });
  });

  it("file từ phiên bản mới hơn", () => {
    const b = good();
    b.schemaVersion = 99;
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "newer-version", message: MSG_NEWER });
  });

  it("ngày bắt đầu tuần 1 không phải Thứ Hai bị từ chối (QA N-02)", () => {
    const b = good();
    b.data.settings.week1Start = "2026-09-08"; // Thứ Ba
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
    const ok = good();
    ok.data.settings.week1Start = "2026-09-07"; // Thứ Hai
    expect(validateBackup(ok).ok).toBe(true);
  });

  it("thiếu mảng dữ liệu", () => {
    const b = good();
    delete b.data.students;
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("học sinh thiếu họ tên", () => {
    const b = good();
    delete b.data.students[0].givenName;
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("học sinh thuộc lớp không tồn tại", () => {
    const b = good();
    b.data.students[0].classId = "9z";
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("trạng thái điểm danh lạ", () => {
    const b = good();
    b.data.attendance[0].records = { "5a-001": "X" };
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("trùng mã học sinh", () => {
    const b = good();
    b.data.students[1].id = b.data.students[0].id;
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
  });

  // ---- M-04: tham chiếu và kiểu dữ liệu ----
  it("nhận xét của em không còn trong file: bỏ qua nhận xét đó và báo số lượng, không từ chối cả file", () => {
    const b = good();
    const before = b.data.comments.length;
    b.data.comments[0].studentId = "ghost";
    const r = validateBackup(b);
    expect(r).toMatchObject({ ok: true, summary: { skipped: 1, comments: before - 1, students: b.data.students.length } });
    expect(validateBackup(good())).toMatchObject({ ok: true, summary: { skipped: 0 } });
  });

  it("guardian sai kiểu (chuỗi thay vì object) hoặc quan hệ lạ", () => {
    const b = good();
    b.data.students[0].guardian = "abc";
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
    const c = good();
    c.data.students[0].guardian = { name: "X", relation: "Hàng xóm" };
    expect(validateBackup(c)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("gender / group sai kiểu", () => {
    const b = good();
    b.data.students[0].gender = "abc";
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
    const c = good();
    c.data.students[0].group = "tổ 1";
    expect(validateBackup(c)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("giờ tiết không đúng dạng HH:MM", () => {
    for (const bad of [["abc"], ["7:30"], ["25:00"], ["07:60"], []]) {
      const b = good();
      b.data.settings.periodTimes = bad;
      expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
    }
  });

  it("lịch dạy / điểm danh thuộc lớp không tồn tại", () => {
    const b = good();
    b.data.schedule[0].classId = "9z";
    expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
    const c = good();
    c.data.attendance[0].classId = "9z";
    expect(validateBackup(c)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("sĩ số tối đa ngoài khoảng 1–35", () => {
    for (const bad of [0, 36, 60, 3.5]) {
      const b = good();
      b.data.settings.maxClassSize = bad;
      expect(validateBackup(b)).toMatchObject({ ok: false, reason: "invalid" });
    }
    const ok = good();
    ok.data.settings.maxClassSize = 1;
    expect(validateBackup(ok).ok).toBe(true);
  });

  it("file hỏng bị từ chối thì dữ liệu trên máy giữ nguyên", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const before = await repo.loadAll();
    const broken = good();
    broken.data.classes = "không phải mảng";
    const r = parseBackupText(JSON.stringify(broken));
    expect(r.ok).toBe(false);
    if (r.ok) await repo.restoreBackup(r.backup); // không chạy tới
    expect(await repo.loadAll()).toEqual(before);
  });
});

/** File hợp lệ nhỏ: 1 lớp "5D", 1 HS, GV "Tên Thật" — đúng kịch bản tái hiện S1 của QA. */
function realLookingBackup() {
  const b = JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));
  b.data.meta.isSample = false;
  b.data.teacher = { id: "me", honorific: "Cô", displayName: "Tên Thật", fullName: "Nguyễn Tên Thật", homeroomClassId: "5d" };
  b.data.classes = [{ id: "5d", name: "5D", grade: 5, schoolYear: "2026-2027", role: "homeroom" }];
  b.data.students = [
    { id: "5d-001", classId: "5d", code: "5D-001", order: 1, familyName: "Lê", middleName: "Văn", givenName: "An", tags: [], flagged: false },
  ];
  b.data.attendance = [];
  b.data.schedule = [];
  b.data.comments = [];
  b.data.lessonPlans = [];
  b.data.homeroomNotes = [];
  b.data.results = [];
  b.data.exemptions = [];
  b.data.resources = [];
  b.data.assignments = [];
  b.data.submissions = [];
  b.data.parentContacts = [];
  return b;
}

describe("QA S1 — khôi phục không bao giờ thay dữ liệu bằng dữ liệu mẫu", () => {
  it("tái hiện S1: file có data.meta = null bị TỪ CHỐI, dữ liệu trên máy giữ nguyên", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const before = await repo.loadAll();

    const file = realLookingBackup();
    file.data.meta = null;
    const r = parseBackupText(JSON.stringify(file));
    expect(r).toMatchObject({ ok: false, reason: "invalid", message: MSG_NOT_SPROUT });

    // Kể cả khi bị gọi thẳng (bỏ qua bước kiểm tra ở giao diện) cũng không ghi gì.
    await expect(repo.restoreBackup(file as BackupFile)).rejects.toBeInstanceOf(RestoreError);
    expect(await repo.loadAll()).toEqual(before);
  });

  it("file thiếu hẳn trường meta / teacher / settings bị từ chối", () => {
    for (const key of ["meta", "teacher", "settings"]) {
      const file = realLookingBackup();
      delete file.data[key];
      expect(validateBackup(file)).toMatchObject({ ok: false, reason: "invalid" });
    }
  });

  it("khôi phục file thật rồi mở lại app: ensureSeeded() trả về false, dữ liệu là dữ liệu trong file", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const parsed = parseBackupText(JSON.stringify(realLookingBackup()));
    if (!parsed.ok) throw new Error(parsed.detail);

    const result = await repo.restoreBackup(parsed.backup);
    expect(result).toEqual({ classes: 1, students: 1, attendance: 0, comments: 0, lessonPlans: 0, homeroomNotes: 0, results: 0, exemptions: 0, resources: 0, assignments: 0, submissions: 0, quizzes: 0, quizAssignments: 0, quizAttempts: 0, parentContacts: 0, isSample: false });

    expect(await repo.ensureSeeded(new Date(2026, 11, 3))).toBe(false);
    const after = await repo.loadAll();
    expect(after.teacher?.displayName).toBe("Tên Thật");
    expect(after.classes.map((c) => c.name)).toEqual(["5D"]);
    expect(after.students).toHaveLength(1);
    expect(after.meta?.isSample).toBe(false);
  });

  it("ensureSeeded không nạp đè khi máy có dữ liệu nhưng mất meta — chỉ tạo lại meta", async () => {
    const repo = freshRepo();
    const parsed = parseBackupText(JSON.stringify(realLookingBackup()));
    if (!parsed.ok) throw new Error(parsed.detail);
    await repo.restoreBackup(parsed.backup);
    // Giả lập meta bị mất
    const db = dbs[dbs.length - 1];
    await db.meta.clear();

    expect(await repo.ensureSeeded(NOW)).toBe(false);
    const after = await repo.loadAll();
    expect(after.classes.map((c) => c.name)).toEqual(["5D"]);
    expect(after.meta).toMatchObject({ key: "app", isSample: false });
  });

  it("khôi phục lỗi GIỮA CHỪNG (sau khi đã xoá bảng và ghi một phần) không mất dữ liệu cũ", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const before = await repo.loadAll();
    const db = dbs[dbs.length - 1];

    const parsed = parseBackupText(JSON.stringify(realLookingBackup()));
    if (!parsed.ok) throw new Error(parsed.detail);

    // Bảng cuối cùng (comments) lỗi khi ghi → lúc này các bảng khác đã bị xoá và ghi dữ liệu mới.
    const original = db.comments.bulkPut.bind(db.comments);
    db.comments.bulkPut = (() => Promise.reject(new Error("Ổ đĩa đầy (giả lập)"))) as unknown as typeof db.comments.bulkPut;
    await expect(repo.restoreBackup(parsed.backup)).rejects.toThrow();
    db.comments.bulkPut = original;

    // Transaction bị huỷ → mọi bảng trở về như trước, không có dữ liệu mẫu nạp lại, không lẫn dữ liệu file.
    expect(await repo.loadAll()).toEqual(before);
    expect(await repo.ensureSeeded(NOW)).toBe(false);
  });
});

describe("M3 — giáo án trong sao lưu/khôi phục", () => {
  it("sao lưu có giáo án → khôi phục đủ giáo án (nội dung, trạng thái, tiết đã gắn)", async () => {
    const src = freshRepo();
    await src.ensureSeeded(NOW);
    const data = await src.loadAll();
    expect(data.lessonPlans.length).toBeGreaterThan(0);
    const backup = JSON.parse(JSON.stringify(await src.exportBackup(NOW)));

    const parsed = parseBackupText(JSON.stringify(backup));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(parsed.summary.lessonPlans).toBe(data.lessonPlans.length);

    const dst = freshRepo();
    const result = await dst.restoreBackup(parsed.backup);
    expect(result.lessonPlans).toBe(data.lessonPlans.length);
    expect((await dst.loadAll()).lessonPlans).toEqual(data.lessonPlans);
  });

  it("file sao lưu cũ (schemaVersion 1, chưa có lessonPlans) vẫn khôi phục được, giáo án rỗng", async () => {
    const file = realLookingBackup();
    delete file.data.lessonPlans;
    file.schemaVersion = 1;
    file.data.meta.schemaVersion = 1;
    const parsed = parseBackupText(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.detail);
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const result = await repo.restoreBackup(parsed.backup);
    expect(result.lessonPlans).toBe(0);
    expect((await repo.loadAll()).lessonPlans).toEqual([]);
  });

  it("giáo án trỏ tới lớp không tồn tại, trạng thái lạ hoặc không có tiết bị từ chối", () => {
    const withPlan = () => {
      const b = realLookingBackup();
      b.data.lessonPlans = [
        {
          id: "lp-1",
          classId: "5d",
          subjectId: "toan",
          title: "Bài thử",
          week: 3,
          status: "draft",
          createdAt: "2026-12-02T00:00:00.000Z",
          updatedAt: "2026-12-02T00:00:00.000Z",
          periods: [{ objectives: "", materialsTeacher: "", materialsStudent: "", reflection: "", activities: [{ id: "a1", name: "Khởi động", minutes: 5, description: "" }] }],
        },
      ];
      return b;
    };
    expect(validateBackup(withPlan())).toMatchObject({ ok: true });
    const badClass = withPlan();
    badClass.data.lessonPlans[0].classId = "khong-co";
    expect(validateBackup(badClass)).toMatchObject({ ok: false, reason: "invalid" });
    const badStatus = withPlan();
    badStatus.data.lessonPlans[0].status = "overdue";
    expect(validateBackup(badStatus)).toMatchObject({ ok: false, reason: "invalid" });
    const noPeriod = withPlan();
    noPeriod.data.lessonPlans[0].periods = [];
    expect(validateBackup(noPeriod)).toMatchObject({ ok: false, reason: "invalid" });
    const badMinutes = withPlan();
    badMinutes.data.lessonPlans[0].periods[0].activities[0].minutes = -3;
    expect(validateBackup(badMinutes)).toMatchObject({ ok: false, reason: "invalid" });
  });

  it("xoá dữ liệu mẫu cũng xoá giáo án mẫu (không để giáo án mồ côi)", async () => {
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    await repo.clearSampleData();
    expect((await repo.loadAll()).lessonPlans).toEqual([]);
  });
});

describe("M4 — ghi chép chủ nhiệm và tên trường trong sao lưu", () => {
  const withNote = (patch: Record<string, unknown> = {}) => {
    const b = realLookingBackup();
    b.data.homeroomNotes = [{ id: "hn-1", classId: "5d", date: "2026-10-05", kind: "meeting", text: "Họp phụ huynh", createdAt: "2026-10-05T01:00:00.000Z", ...patch }];
    return b;
  };

  it("ghi chép hợp lệ đi qua; lớp/học sinh/loại sai bị từ chối", () => {
    expect(validateBackup(withNote())).toMatchObject({ ok: true });
    expect(validateBackup(withNote({ studentId: "5d-001" }))).toMatchObject({ ok: true });
    expect(validateBackup(withNote({ classId: "khong-co" }))).toMatchObject({ ok: false });
    // Em không còn trong file: giữ chữ đã ghi, chỉ bỏ liên kết
    const loose = validateBackup(withNote({ studentId: "khong-co" }));
    expect(loose).toMatchObject({ ok: true, summary: { homeroomNotes: 1, skipped: 0 } });
    expect(loose.ok && loose.backup.data.homeroomNotes[0]).toMatchObject({ text: "Họp phụ huynh", studentId: undefined });
    expect(validateBackup(withNote({ kind: "khac-la" }))).toMatchObject({ ok: false });
    expect(validateBackup(withNote({ date: "05/10/2026" }))).toMatchObject({ ok: false });
  });

  it("file cũ chưa có homeroomNotes vẫn khôi phục được, ghi chép rỗng", async () => {
    const file = realLookingBackup();
    delete file.data.homeroomNotes;
    file.schemaVersion = 2;
    const parsed = parseBackupText(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.detail);
    const repo = freshRepo();
    await repo.ensureSeeded(NOW);
    const result = await repo.restoreBackup(parsed.backup);
    expect(result.homeroomNotes).toBe(0);
    expect((await repo.loadAll()).homeroomNotes).toEqual([]);
  });

  it("sao lưu dữ liệu mẫu rồi khôi phục: ghi chép và tên trường giữ nguyên", async () => {
    const src = freshRepo();
    await src.ensureSeeded(NOW);
    await src.updateSettings({ schoolName: "Trường Tiểu học Sao Mai", districtOffice: "Phòng GD&ĐT Quận 1" });
    const file = JSON.parse(JSON.stringify(await src.exportBackup(NOW)));
    const parsed = parseBackupText(JSON.stringify(file));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect(parsed.summary.homeroomNotes).toBeGreaterThan(0);
    const dst = freshRepo();
    await dst.ensureSeeded(NOW);
    const result = await dst.restoreBackup(parsed.backup);
    expect(result.homeroomNotes).toBe(parsed.summary.homeroomNotes);
    const after = await dst.loadAll();
    expect(after.homeroomNotes).toEqual((await src.loadAll()).homeroomNotes);
    expect(after.settings?.schoolName).toBe("Trường Tiểu học Sao Mai");
  });

  it("tên trường quá dài hoặc sai kiểu bị từ chối", () => {
    const a = realLookingBackup();
    a.data.settings = { ...a.data.settings, schoolName: "x".repeat(121) };
    expect(validateBackup(a)).toMatchObject({ ok: false });
    const b = realLookingBackup();
    b.data.settings = { ...b.data.settings, districtOffice: 5 };
    expect(validateBackup(b)).toMatchObject({ ok: false });
  });
});

describe("Bỏ phiếu bàn giao lên lớp 6 (GV yêu cầu 2026-12-25)", () => {
  const file = () => JSON.parse(JSON.stringify(createBackup(buildSampleData(NOW), NOW)));

  it("file sao lưu cũ có phần phiếu bàn giao và hạn bàn giao vẫn khôi phục được; phần đó bị bỏ qua", async () => {
    const f = file();
    f.schemaVersion = 8;
    f.data.handovers = [{ id: "5a-001", classId: "5a", studentId: "5a-001", status: "done", subjects: {}, strengths: "x", note: "", updatedAt: "2026-12-01T00:00:00.000Z" }];
    f.data.settings.handoverDeadline = "2027-07-15";
    const parsed = parseBackupText(JSON.stringify(f));
    if (!parsed.ok) throw new Error(parsed.detail);
    expect("handovers" in (parsed.backup.data as object)).toBe(false);
    expect("handoverDeadline" in (parsed.backup.data.settings as object)).toBe(false);
    const repo = freshRepo();
    const r = await repo.restoreBackup(parsed.backup);
    expect(r.students).toBe(f.data.students.length);
    expect("handovers" in r).toBe(false);
    expect((await repo.loadAll()).settings).not.toHaveProperty("handoverDeadline");
  });

  it("phần bàn giao dị dạng vẫn bị bỏ qua, nhưng file hỏng ở phần khác vẫn bị từ chối", () => {
    const ok = file();
    ok.data.handovers = "không phải mảng";
    expect(validateBackup(ok).ok).toBe(true);
    const bad = file();
    bad.data.handovers = [];
    bad.data.students[0].classId = "khong-co";
    expect(validateBackup(bad).ok).toBe(false);
  });

  it("nâng cấp Dexie 8 → 9: xoá bảng handovers, bỏ handoverDeadline, giữ dữ liệu khác", async () => {
    const name = `sprout-test-mig-${++counter}`;
    const Dexie = (await import("dexie")).default;
    const old = new Dexie(name);
    old.version(8).stores({
      meta: "key", teacher: "id", settings: "key", classes: "id, grade", students: "id, classId, order", attendance: "id, classId, date, [classId+date]",
      schedule: "id, classId, weekday, fromWeek", comments: "id, studentId, date", lessonPlans: "id, classId, week, subjectId", homeroomNotes: "id, classId, date",
      results: "id, classId, studentId, periodId", exemptions: "id, classId, studentId", resources: "id, subjectId, kind, week",
      assignments: "id, classId, status, dueDate, lessonPlanId, resourceId", submissions: "id, assignmentId, studentId, classId", resourceFiles: "id",
      handovers: "id, classId, studentId, status", quizzes: "id, subjectId", quizAssignments: "id, classId, sourceId", quizAttempts: "id, assignmentId, studentId, classId",
    });
    await old.table("classes").put({ id: "5z", name: "5Z", grade: 5, schoolYear: "2026-2027", role: "homeroom" });
    await old.table("handovers").put({ id: "x", classId: "5z", studentId: "x", status: "todo" });
    await old.table("settings").put({ key: "settings", handoverDeadline: "2027-07-15", schoolYear: "2026-2027" });
    old.close();
    const db = new SproutDB(name);
    dbs.push(db);
    await db.open();
    expect(db.tables.map((t) => t.name)).not.toContain("handovers");
    expect((await db.table("classes").toArray()).map((c: { id: string }) => c.id)).toEqual(["5z"]);
    expect(await db.table("settings").get("settings")).not.toHaveProperty("handoverDeadline");
  });
});
