import { describe, expect, it } from "vitest";
import { MESSAGE_TEMPLATES, AUTO_KEYS } from "@/config/parent-templates";
import { buildDashboard } from "./dashboard";
import { buildSampleData } from "./db/seed";
import type { ParentContactRecord, StudentRecord } from "./db/types";
import { applyEdit, findBlanks, parseTemplate, renderMessage, type FieldValues } from "./message-template";
import {
  buildContact,
  buildGuardian,
  checkParentContact,
  contactDigest,
  contactsOfStudent,
  dateInMessage,
  filterContacts,
  filterDirectory,
  followUpStatus,
  searchTextFor,
  timeInMessage,
  withFollowUpDone,
  zaloDigits,
  type ContactInput,
} from "./parents";

const NOW = new Date(2026, 11, 2, 9, 15);
const TODAY = "2026-12-02";
const student = (id: string, given: string, o: Partial<StudentRecord> = {}): StudentRecord => ({ id, classId: "5a", code: id, order: Number(id.slice(-1)), familyName: "Đỗ", middleName: "Ngọc", givenName: given, tags: [], flagged: false, ...o });
const contact = (id: string, o: Partial<ParentContactRecord> = {}): ParentContactRecord => ({ id, classId: "5a", studentId: "s1", date: "2026-12-01", method: "call", text: "Nội dung", createdAt: "2026-12-01T01:00:00.000Z", updatedAt: "2026-12-01T01:00:00.000Z", ...o });

describe("Danh bạ", () => {
  const list = [
    student("s1", "Ánh", { guardian: { name: "Lê Thị Hương", relation: "Mẹ", phone: "0123100101", zalo: "0123999888" } }),
    student("s2", "Bảo", { guardian: { name: "Phạm Văn Đức", relation: "Bố" } }),
    student("s3", "Chi"),
    student("s4", "Dũng", { leftAt: "2026-10-01", guardian: { name: "Trần Thị Hương", relation: "Mẹ", phone: "0123100104" } }),
  ];
  const ids = (q: Partial<Parameters<typeof filterDirectory>[1]>) => filterDirectory(list, { masked: false, ...q }).map((s) => s.id);

  it("em đã chuyển đi không hiện; lọc Chưa có số gồm em chưa có người liên hệ và em có tên mà chưa có số", () => {
    expect(ids({})).toEqual(["s1", "s2", "s3"]);
    expect(ids({ onlyMissing: true })).toEqual(["s2", "s3"]);
  });

  it("tìm không dấu theo tên em và tên phụ huynh, không cần đúng thứ tự", () => {
    expect(ids({ query: "do ngoc anh" })).toEqual(["s1"]);
    expect(ids({ query: "anh do" })).toEqual(["s1"]);
    expect(ids({ query: "  HUONG " })).toEqual(["s1"]);
    expect(ids({ query: "pham duc" })).toEqual(["s2"]);
    expect(ids({ query: "khong co" })).toEqual([]);
  });

  it("tìm theo số điện thoại (có dấu cách, +84, số Zalo riêng); khi che thì KHÔNG khớp theo số và ô tìm không giữ chữ số", () => {
    expect(ids({ query: "0123 100 101" })).toEqual(["s1"]);
    expect(ids({ query: "+84123100101" })).toEqual(["s1"]);
    expect(ids({ query: "999888" })).toEqual(["s1"]);
    expect(ids({ query: "555" })).toEqual([]);
    expect(ids({ query: "0123100101", masked: true })).toEqual(["s1", "s2", "s3"]);
    expect(searchTextFor("0123 100 101", true)).not.toMatch(/\d/);
    expect(searchTextFor("hương 0123", true).trim()).toBe("hương");
    expect(searchTextFor("0123", false)).toBe("0123");
  });

  it("form liên hệ: chuẩn hoá số, Zalo riêng, báo lỗi, để trống hết là xoá liên hệ", () => {
    const base = { name: " Lê  Thị Hương ", relation: "Mẹ" as const, phone: "0123 100.101", zaloSame: true, zalo: "" };
    expect(buildGuardian(base)).toEqual({ ok: true, guardian: { name: "Lê Thị Hương", relation: "Mẹ", phone: "0123100101", zalo: "0123100101" } });
    expect(buildGuardian({ ...base, zaloSame: false, zalo: "0123999888" })).toMatchObject({ ok: true, guardian: { zalo: "0123999888" } });
    expect(buildGuardian({ ...base, phone: "12" })).toMatchObject({ ok: false, errors: { phone: expect.any(String) } });
    expect(buildGuardian({ ...base, phone: "không có" })).toMatchObject({ ok: false, errors: { phone: expect.any(String) } });
    expect(buildGuardian({ ...base, zaloSame: false, zalo: "1" })).toMatchObject({ ok: false, errors: { zalo: expect.any(String) } });
    expect(buildGuardian({ ...base, name: "", phone: "" })).toEqual({ ok: true, guardian: undefined });
    expect(zaloDigits({ name: "", relation: "Mẹ", phone: "+84123100101" })).toBe("84123100101");
    expect(zaloDigits(undefined)).toBe("");
  });
});

describe("Sổ liên lạc", () => {
  const input: ContactInput = { studentId: "s1", date: TODAY, method: "zalo", text: "  Hỏi thăm em.  ", needsFollowUp: true, dueDate: "2026-12-05", done: false };
  const st = { id: "s1", classId: "5a" };

  it("tạo bản ghi hợp lệ; từ chối ngày chưa tới, nội dung trống, chưa chọn em, hẹn trước ngày trao đổi", () => {
    const r = buildContact(input, st, TODAY, NOW);
    if (!r.ok) throw new Error("phải hợp lệ");
    expect(r.contact).toMatchObject({ classId: "5a", studentId: "s1", text: "Hỏi thăm em.", followUp: { dueDate: "2026-12-05" } });
    expect(checkParentContact(r.contact)).toBeNull();
    expect(buildContact({ ...input, date: "2026-12-03" }, st, TODAY, NOW)).toMatchObject({ ok: false, errors: { date: expect.any(String) } });
    expect(buildContact({ ...input, date: "" }, st, TODAY, NOW)).toMatchObject({ ok: false, errors: { date: expect.any(String) } });
    expect(buildContact({ ...input, text: "  " }, st, TODAY, NOW)).toMatchObject({ ok: false, errors: { text: expect.any(String) } });
    expect(buildContact(input, undefined, TODAY, NOW)).toMatchObject({ ok: false, errors: { studentId: expect.any(String) } });
    expect(buildContact({ ...input, dueDate: "2026-12-01" }, st, TODAY, NOW)).toMatchObject({ ok: false, errors: { dueDate: expect.any(String) } });
    expect(buildContact({ ...input, needsFollowUp: false }, st, TODAY, NOW)).toMatchObject({ ok: true, contact: expect.not.objectContaining({ followUp: expect.anything() }) });
  });

  it("sửa bản cũ: giữ id, ngày tạo, ngày đã xong; bản mẫu được sửa thì hết là mẫu", () => {
    const old = contact("tl-1", { isSample: true, followUp: { dueDate: "2026-11-20", doneAt: "2026-11-21" }, date: "2026-11-10" });
    const r = buildContact({ ...input, date: "2026-11-10", dueDate: "2026-11-20", done: true }, st, TODAY, NOW, old);
    if (!r.ok) throw new Error("phải hợp lệ");
    expect(r.contact).toMatchObject({ id: "tl-1", createdAt: old.createdAt, followUp: { dueDate: "2026-11-20", doneAt: "2026-11-21" } });
    expect(r.contact.isSample).toBeUndefined();
  });

  it("nhãn theo dõi; đánh dấu xong rồi mở lại giữ ngày hẹn", () => {
    const label = (followUp: ParentContactRecord["followUp"]) => followUpStatus({ followUp }, TODAY);
    expect(label(undefined)).toBeNull();
    expect(label({})).toMatchObject({ tone: "undated" });
    expect(label({ dueDate: "2026-12-01" })).toEqual({ tone: "overdue", label: "Quá hẹn 01/12/2026" });
    expect(label({ dueDate: TODAY })).toMatchObject({ tone: "today" });
    expect(label({ dueDate: "2026-12-09" })).toMatchObject({ tone: "upcoming" });
    const done = withFollowUpDone(contact("a", { followUp: { dueDate: "2026-12-01" } }), true, TODAY, NOW);
    expect(done.followUp).toEqual({ dueDate: "2026-12-01", doneAt: TODAY });
    expect(withFollowUpDone(done, false, TODAY, NOW).followUp).toEqual({ dueDate: "2026-12-01" });
  });

  it("lọc theo lớp, theo em, Cần theo dõi; mới nhất trước", () => {
    const all = [
      contact("a", { date: "2026-11-01" }),
      contact("b", { date: "2026-12-01", followUp: {} }),
      contact("c", { date: "2026-12-01", studentId: "s2", createdAt: "2026-12-01T05:00:00.000Z", followUp: { doneAt: TODAY } }),
      contact("d", { classId: "5b", studentId: "s9" }),
    ];
    const ids = (q: Partial<Parameters<typeof filterContacts>[1]>) => filterContacts(all, { classId: "5a", ...q }).map((c) => c.id);
    expect(ids({})).toEqual(["c", "b", "a"]);
    expect(ids({ studentId: "s1" })).toEqual(["b", "a"]);
    expect(ids({ followUpOnly: true })).toEqual(["b"]);
    expect(ids({ classId: "5b" })).toEqual(["d"]);
  });

  it("Trang chủ: việc cần theo dõi trước (hẹn gần nhất đầu, chưa hẹn sau), rồi trao đổi gần đây; tối đa 3", () => {
    const students = [student("s1", "Ánh"), student("s2", "Bảo")];
    const parentContacts = [
      contact("moi", { date: "2026-12-02" }),
      contact("khong-hen", { followUp: {} }),
      contact("hen-sau", { followUp: { dueDate: "2026-12-20" } }),
      contact("qua-hen", { studentId: "s2", followUp: { dueDate: "2026-11-20" } }),
    ];
    expect(contactDigest({ students, parentContacts }, NOW).map((x) => x.contact.id)).toEqual(["qua-hen", "hen-sau", "khong-hen"]);
    expect(contactDigest({ students, parentContacts }, NOW, 4).at(-1)?.contact.id).toBe("moi");
    expect(contactDigest({ students, parentContacts: [] }, NOW)).toEqual([]);
  });
});

describe("Dữ liệu mẫu", () => {
  const data = buildSampleData(NOW);
  it("sổ liên lạc mẫu hợp lệ, có cờ mẫu, đúng em; gồm cả em đã chuyển đi; hiện được ở Trang chủ", () => {
    expect(data.parentContacts.length).toBeGreaterThan(2);
    for (const c of data.parentContacts) {
      expect(checkParentContact(c)).toBeNull();
      expect(c.isSample).toBe(true);
      expect(data.students.find((s) => s.id === c.studentId)?.classId).toBe(c.classId);
    }
    const left = data.students.find((s) => s.leftAt)!;
    expect(contactsOfStudent(data, left.id)).toHaveLength(1);
    expect(buildDashboard(data, NOW).parentContacts[0].studentName).toBe("Phạm Đức Anh");
  });
});

describe("Mẫu tin nhắn", () => {
  const full = (t: (typeof MESSAGE_TEMPLATES)[number]): FieldValues => {
    const v: FieldValues = { lop: { label: "tên lớp", text: "5A" }, gv: { label: "tên giáo viên", text: "cô Lan Anh" }, Gv: { label: "tên giáo viên", text: "Cô Lan Anh" }, em: { label: "tên học sinh", text: "Đỗ Ngọc Ánh" } };
    for (const f of t.fields) v[f.key] = { label: f.label, text: `«${f.key}»` };
    return v;
  };

  it("6–8 mẫu, mã không trùng, có cả gửi chung và gửi riêng; mọi chỗ trống đều có ô nhập và ngược lại", () => {
    expect(MESSAGE_TEMPLATES.length).toBeGreaterThanOrEqual(6);
    expect(MESSAGE_TEMPLATES.length).toBeLessThanOrEqual(8);
    expect(new Set(MESSAGE_TEMPLATES.map((t) => t.id)).size).toBe(MESSAGE_TEMPLATES.length);
    expect(new Set(MESSAGE_TEMPLATES.map((t) => t.audience))).toEqual(new Set(["group", "private"]));
    for (const t of MESSAGE_TEMPLATES) {
      const keys = new Set(parseTemplate(t.body).flatMap((s) => (s.type === "field" ? [s.key] : [])));
      for (const f of t.fields) expect(keys.has(f.key), `${t.id}.${f.key}`).toBe(true);
      for (const k of keys) expect(k in AUTO_KEYS || t.fields.some((f) => f.key === k), `${t.id}.${k}`).toBe(true);
    }
  });

  it("mẫu gửi chung không nêu tên em; mẫu gửi riêng có tên em; không mẫu nào có chỗ cho điểm, mức, nhận xét, ghi chú", () => {
    for (const t of MESSAGE_TEMPLATES) {
      expect(t.body.includes("{em}"), t.id).toBe(t.audience === "private");
      const text = [t.body, ...t.fields.map((f) => `${f.key} ${f.label}`)].join(" ");
      expect(text, t.id).not.toMatch(/điểm số|điểm kiểm tra|mức đánh giá|nhận xét|ghi chú|xếp loại|hoàn thành tốt/i);
    }
  });

  it("điền đủ thì không còn chỗ trống; chưa điền thì báo đúng tên chỗ trống", () => {
    for (const t of MESSAGE_TEMPLATES) {
      const segs = parseTemplate(t.body);
      const msg = renderMessage(segs, full(t));
      expect(findBlanks(msg), t.id).toEqual([]);
      expect(msg).not.toMatch(/[{}]/);
      const v = full(t);
      v[t.fields[0].key].text = "  ";
      expect(findBlanks(renderMessage(segs, v)), t.id).toHaveLength(1);
    }
  });

  it("sửa tay giữ nguyên các chỗ trống còn lại; render(kết quả) luôn bằng chữ giáo viên thấy", () => {
    const segs = parseTemplate("Kính gửi lớp {lop}, họp {ngay} tại {noi}.");
    const v: FieldValues = { lop: { label: "tên lớp", text: "5A" }, ngay: { label: "Ngày họp", text: "" }, noi: { label: "Địa điểm", text: "" } };
    expect(renderMessage(segs, v)).toBe("Kính gửi lớp 5A, họp [ngày họp] tại [địa điểm].");
    const next = "Kính gửi phụ huynh lớp 5A, họp [ngày họp] tại [địa điểm].";
    const edited = applyEdit(segs, v, next);
    expect(renderMessage(edited, v)).toBe(next);
    expect(renderMessage(edited, { ...v, ngay: { label: "Ngày họp", text: "thứ Sáu" } })).toBe("Kính gửi phụ huynh lớp 5A, họp thứ Sáu tại [địa điểm].");
    // gõ đè thẳng lên chỗ trống
    const typed = applyEdit(edited, v, next.replace("[địa điểm]", "sân trường"));
    expect(findBlanks(renderMessage(typed, v))).toEqual(["ngày họp"]);
    // sửa dở dang trong ngoặc vẫn bị coi là chỗ trống
    expect(findBlanks("họp [ngày x]")).toEqual(["ngày x"]);
  });

  it("applyEdit: bất biến với nhiều kiểu sửa (xoá hết, dán, xoá đoạn, chữ lặp)", () => {
    const t = MESSAGE_TEMPLATES[0];
    const v = full(t);
    const segs = parseTemplate(t.body);
    const base = renderMessage(segs, v);
    const variants = ["", base + base, base.slice(10), base.slice(0, -10), `aa${base}aa`, base.replace(/\n/g, ""), base.replace("5A", "5AA"), "x"];
    for (let i = 0; i < base.length; i += 7) variants.push(base.slice(0, i) + "Z" + base.slice(i + 5));
    for (const n of variants) expect(renderMessage(applyEdit(segs, v, n), v)).toBe(n);
  });

  it("ngày giờ viết theo cách nói tiếng Việt", () => {
    expect(dateInMessage("2026-12-25")).toBe("thứ Sáu ngày 25/12/2026");
    expect(dateInMessage("2026-12-27")).toBe("Chủ nhật ngày 27/12/2026");
    expect(dateInMessage("")).toBe("");
    expect(timeInMessage("17:00")).toBe("17 giờ");
    expect(timeInMessage("07:30")).toBe("7 giờ 30");
    expect(timeInMessage("")).toBe("");
  });
});
