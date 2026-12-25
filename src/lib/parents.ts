/**
 * Logic thuần của trang Phụ huynh: danh bạ, sổ liên lạc, liên hệ. Không đụng IndexedDB hay giao diện → test được.
 * Nguyên tắc: app không gửi/nhận tin, không đếm số lần liên lạc để so sánh học sinh (QĐ 16).
 * Khi đang "Che kết quả": không tìm theo SĐT, ô tìm không giữ chữ số.
 */
import { isLeft, normalizePhone, normalizeVN } from "./classroom";
import { isRealISODate, parseISODate, toISODate } from "./date";
import { fullNameOf, type AppData, type Guardian, type ParentContactMethod, type ParentContactRecord, type StudentRecord } from "./db/types";
import { makeId } from "./resources";

// ---------------------------------------------------------------------------
// Danh bạ
// ---------------------------------------------------------------------------

export const GUARDIAN_RELATIONS: Guardian["relation"][] = ["Mẹ", "Bố", "Ông", "Bà", "Khác"];

export const hasPhone = (s: Pick<StudentRecord, "guardian">): boolean => !!s.guardian?.phone;

/** Số dùng cho zalo.me (chỉ chữ số). Rỗng = chưa có. */
export function zaloDigits(g: Guardian | undefined): string {
  return (g?.zalo || g?.phone || "").replace(/\D/g, "");
}

/** "+84912…" và "0912…" là cùng một số khi tìm. */
const phoneKey = (raw: string): string => raw.replace(/\D/g, "").replace(/^84(?=\d{9})/, "0");

function nameHit(name: string, needle: string): boolean {
  const norm = normalizeVN(name).replace(/\s+/g, " ");
  if (norm.includes(needle)) return true;
  const words = norm.split(" ");
  return needle.split(" ").every((t) => words.some((w) => w.startsWith(t)));
}

export interface DirectoryQuery {
  query?: string;
  /** Chỉ các em chưa có số điện thoại phụ huynh */
  onlyMissing?: boolean;
  masked: boolean;
}

/** Danh bạ: em đang học, theo STT. Tìm theo tên em, tên phụ huynh (không cần dấu); theo SĐT khi không che. */
export function filterDirectory(students: readonly StudentRecord[], q: DirectoryQuery): StudentRecord[] {
  const needle = normalizeVN(searchTextFor(q.query ?? "", q.masked)).replace(/\s+/g, " ");
  const isNumber = /^[\d\s.+()-]+$/.test(needle) && /\d/.test(needle);
  return students.filter((s) => {
    if (isLeft(s)) return false;
    if (q.onlyMissing && hasPhone(s)) return false;
    if (!needle) return true;
    if (isNumber) {
      const key = phoneKey(needle);
      return [s.guardian?.phone, s.guardian?.zalo].some((p) => !!p && phoneKey(p).includes(key));
    }
    return nameHit(fullNameOf(s), needle) || (!!s.guardian?.name && nameHit(s.guardian.name, needle));
  });
}

/** Chữ được phép hiện trong ô tìm: khi đang che thì bỏ mọi chữ số (có thể là SĐT vừa gõ). */
export function searchTextFor(raw: string, masked: boolean): string {
  return masked ? raw.replace(/[\d+]/g, "") : raw;
}

export interface GuardianInput {
  name: string;
  relation: Guardian["relation"];
  phone: string;
  /** Zalo dùng cùng số điện thoại */
  zaloSame: boolean;
  zalo: string;
}

export type GuardianCheck = { ok: true; guardian: Guardian | undefined } | { ok: false; errors: { phone?: string; zalo?: string } };

const PHONE = /^\+?\d{9,12}$/;

/** Kiểm tra form liên hệ. Để trống hết → xoá thông tin liên hệ (guardian = undefined). */
export function buildGuardian(input: GuardianInput): GuardianCheck {
  const phone = input.phone.trim() ? normalizePhone(input.phone) : "";
  const zalo = input.zaloSame ? phone : input.zalo.trim() ? normalizePhone(input.zalo) : "";
  const errors: { phone?: string; zalo?: string } = {};
  if (input.phone.trim() && !PHONE.test(phone)) errors.phone = "Số điện thoại gồm 9–11 chữ số.";
  if (!input.zaloSame && input.zalo.trim() && !PHONE.test(zalo)) errors.zalo = "Số Zalo gồm 9–11 chữ số.";
  if (errors.phone || errors.zalo) return { ok: false, errors };
  const name = input.name.replace(/\s+/g, " ").trim();
  if (!name && !phone && !zalo) return { ok: true, guardian: undefined };
  return { ok: true, guardian: { name, relation: input.relation, ...(phone ? { phone } : {}), ...(zalo ? { zalo } : {}) } };
}

// ---------------------------------------------------------------------------
// Sổ liên lạc
// ---------------------------------------------------------------------------

export const CONTACT_METHODS: { id: ParentContactMethod; label: string }[] = [
  { id: "call", label: "Gọi điện" },
  { id: "zalo", label: "Zalo" },
  { id: "meeting", label: "Gặp trực tiếp" },
  { id: "other", label: "Khác" },
];
export const contactMethodLabel = (m: ParentContactMethod): string => CONTACT_METHODS.find((x) => x.id === m)?.label ?? "Khác";

export const MAX_CONTACT_LENGTH = 2000;

/** Quy tắc chung cho lúc ghi (repository) và lúc khôi phục (backup). Trả về lỗi, hoặc null nếu hợp lệ. */
export function checkParentContact(c: Pick<ParentContactRecord, "date" | "method" | "text" | "followUp">): string | null {
  if (!isRealISODate(c.date)) return "Ngày trao đổi không hợp lệ";
  if (!CONTACT_METHODS.some((m) => m.id === c.method)) return "Hình thức trao đổi không hợp lệ";
  if (!c.text.trim() || c.text.length > MAX_CONTACT_LENGTH) return "Nội dung trao đổi trống hoặc quá dài";
  if (c.followUp?.dueDate !== undefined && !isRealISODate(c.followUp.dueDate)) return "Ngày hẹn không hợp lệ";
  if (c.followUp?.doneAt !== undefined && !isRealISODate(c.followUp.doneAt)) return "Ngày đánh dấu xong không hợp lệ";
  return null;
}

export interface ContactInput {
  studentId: string;
  date: string;
  method: ParentContactMethod;
  text: string;
  needsFollowUp: boolean;
  /** "" = chưa hẹn ngày */
  dueDate: string;
  done: boolean;
}

export type ContactErrors = Partial<Record<"studentId" | "date" | "text" | "dueDate", string>>;
export type ContactCheck = { ok: true; contact: ParentContactRecord } | { ok: false; errors: ContactErrors };

/**
 * Form → bản ghi. Sửa bản cũ: giữ id và ngày tạo; bản mẫu được giáo viên sửa thì thành dữ liệu của giáo viên (bỏ cờ mẫu),
 * nhờ vậy "Xoá dữ liệu mẫu" không xoá mất.
 */
export function buildContact(input: ContactInput, student: Pick<StudentRecord, "id" | "classId"> | undefined, todayISO: string, now: Date, existing?: ParentContactRecord): ContactCheck {
  const errors: ContactErrors = {};
  if (!student) errors.studentId = "Cô/thầy chọn học sinh.";
  if (!isRealISODate(input.date)) errors.date = "Cô/thầy chọn ngày trao đổi.";
  else if (input.date > todayISO) errors.date = "Ngày này chưa tới. Chọn hôm nay hoặc ngày đã qua.";
  const text = input.text.trim();
  if (!text) errors.text = "Cô/thầy ghi vài chữ về nội dung trao đổi.";
  else if (text.length > MAX_CONTACT_LENGTH) errors.text = `Nội dung dài quá ${MAX_CONTACT_LENGTH} ký tự.`;
  if (input.needsFollowUp && input.dueDate) {
    if (!isRealISODate(input.dueDate)) errors.dueDate = "Ngày hẹn chưa đúng.";
    else if (!errors.date && input.dueDate < input.date) errors.dueDate = "Ngày hẹn không thể trước ngày trao đổi.";
  }
  if (!student || Object.keys(errors).length > 0) return { ok: false, errors };
  const followUp = input.needsFollowUp
    ? { ...(input.dueDate ? { dueDate: input.dueDate } : {}), ...(input.done ? { doneAt: existing?.followUp?.doneAt ?? todayISO } : {}) }
    : undefined;
  const iso = now.toISOString();
  return {
    ok: true,
    contact: {
      id: existing?.id ?? makeId("tl", now),
      classId: student.classId,
      studentId: student.id,
      date: input.date,
      method: input.method,
      text,
      ...(followUp ? { followUp } : {}),
      createdAt: existing?.createdAt ?? iso,
      updatedAt: iso,
    },
  };
}

/** Đánh dấu việc theo dõi đã xong / mở lại. Không đổi cờ mẫu. */
export function withFollowUpDone(c: ParentContactRecord, done: boolean, todayISO: string, now: Date): ParentContactRecord {
  const dueDate = c.followUp?.dueDate;
  return { ...c, followUp: { ...(dueDate ? { dueDate } : {}), ...(done ? { doneAt: todayISO } : {}) }, updatedAt: now.toISOString() };
}

export const needsFollowUp = (c: Pick<ParentContactRecord, "followUp">): boolean => !!c.followUp && !c.followUp.doneAt;

export type FollowUpTone = "done" | "overdue" | "today" | "upcoming" | "undated";

const fmtDMY = (iso: string) => iso.split("-").reverse().join("/");

/** Nhãn việc cần theo dõi. null = không cần theo dõi. */
export function followUpStatus(c: Pick<ParentContactRecord, "followUp">, todayISO: string): { tone: FollowUpTone; label: string } | null {
  const f = c.followUp;
  if (!f) return null;
  if (f.doneAt) return { tone: "done", label: `Đã xong ${fmtDMY(f.doneAt)}` };
  if (!f.dueDate) return { tone: "undated", label: "Cần theo dõi" };
  if (f.dueDate < todayISO) return { tone: "overdue", label: `Quá hẹn ${fmtDMY(f.dueDate)}` };
  if (f.dueDate === todayISO) return { tone: "today", label: "Hẹn hôm nay" };
  return { tone: "upcoming", label: `Hẹn ${fmtDMY(f.dueDate)}` };
}

/** Mới nhất trước. */
export function compareContacts(a: ParentContactRecord, b: ParentContactRecord): number {
  return b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id);
}

export interface ContactQuery {
  classId: string;
  studentId?: string;
  followUpOnly?: boolean;
}

/** Sổ liên lạc của một lớp, gồm cả em đã chuyển đi, mới nhất trước. */
export function filterContacts(contacts: readonly ParentContactRecord[], q: ContactQuery): ParentContactRecord[] {
  return contacts
    .filter((c) => c.classId === q.classId && (!q.studentId || c.studentId === q.studentId) && (!q.followUpOnly || needsFollowUp(c)))
    .sort(compareContacts);
}

export function contactsOfStudent(data: Pick<AppData, "parentContacts">, studentId: string): ParentContactRecord[] {
  return data.parentContacts.filter((c) => c.studentId === studentId).sort(compareContacts);
}

// ---------------------------------------------------------------------------
// Thẻ Phụ huynh ở Trang chủ
// ---------------------------------------------------------------------------

export interface ContactDigestItem {
  contact: ParentContactRecord;
  studentName: string;
  status: ReturnType<typeof followUpStatus>;
}

/** Việc cần theo dõi trước (ngày hẹn gần nhất lên đầu, chưa hẹn ngày xếp sau), rồi tới lần trao đổi gần đây. */
export function contactDigest(data: Pick<AppData, "parentContacts" | "students">, now: Date, limit = 3): ContactDigestItem[] {
  const today = toISODate(now);
  const names = new Map(data.students.map((s) => [s.id, fullNameOf(s)]));
  const all = data.parentContacts.filter((c) => names.has(c.studentId));
  const open = all.filter(needsFollowUp).sort((a, b) => (a.followUp?.dueDate ?? "9999").localeCompare(b.followUp?.dueDate ?? "9999") || compareContacts(a, b));
  const rest = all.filter((c) => !needsFollowUp(c)).sort(compareContacts);
  return [...open, ...rest].slice(0, limit).map((contact) => ({ contact, studentName: names.get(contact.studentId)!, status: followUpStatus(contact, today) }));
}

/** "thứ Sáu ngày 25/12/2026" — dùng trong tin nhắn. */
export function dateInMessage(iso: string): string {
  if (!isRealISODate(iso)) return "";
  const names = ["Chủ nhật", "thứ Hai", "thứ Ba", "thứ Tư", "thứ Năm", "thứ Sáu", "thứ Bảy"];
  return `${names[parseISODate(iso).getDay()]} ngày ${fmtDMY(iso)}`;
}

/** "17:00" → "17 giờ", "07:30" → "7 giờ 30". */
export function timeInMessage(hm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hm);
  return m ? `${Number(m[1])} giờ${m[2] === "00" ? "" : ` ${m[2]}`}` : "";
}
