/**
 * Nhập / xuất danh sách học sinh (M4). Hàm thuần, không đụng React hay IndexedDB → test được.
 * Mọi xử lý diễn ra trên máy giáo viên; file không được gửi đi đâu.
 *
 * Nguyên tắc an toàn dữ liệu:
 * - Không bao giờ xoá học sinh: em có trong lớp mà không có trong file vẫn giữ nguyên.
 * - Khớp em đã có theo họ tên (không phân biệt dấu/hoa thường) + ngày sinh. Mặc định chỉ điền ô đang trống.
 * - Không nhập cột mã định danh/CCCD, địa chỉ, dân tộc (tối thiểu hoá dữ liệu cá nhân).
 */
import { classSize, normalizePhone, normalizeVN, splitVietnameseName } from "./classroom";
import { formatDateVN, parseISODate } from "./date";
import { fullNameOf, type Gender, type Guardian, type StudentRecord } from "./db/types";

// ---------------------------------------------------------------------------
// 1. Đọc file CSV / văn bản dán từ Excel
// ---------------------------------------------------------------------------

/** Giới hạn kích thước file nhập (byte). */
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;
/** Giới hạn số dòng dữ liệu một lần nhập (lớp tiểu học chỉ vài chục em; chặn file nhầm). */
export const MAX_IMPORT_ROWS = 500;

export type Delimiter = "," | ";" | "\t";

/** Đoán dấu phân cách theo dòng đầu (bỏ qua dấu nằm trong ngoặc kép). */
export function detectDelimiter(text: string): Delimiter {
  const firstLine = text.replace(/^\uFEFF/, "").split(/\r\n|\n|\r/).find((l) => l.trim() !== "") ?? "";
  let inQuote = false;
  const count: Record<Delimiter, number> = { ",": 0, ";": 0, "\t": 0 };
  for (const ch of firstLine) {
    if (ch === '"') inQuote = !inQuote;
    else if (!inQuote && (ch === "," || ch === ";" || ch === "\t")) count[ch]++;
  }
  // Excel tiếng Việt thường xuất dấu ";" ; Excel dán ra là TAB
  if (count["\t"] > 0 && count["\t"] >= count[";"] && count["\t"] >= count[","]) return "\t";
  if (count[";"] > count[","]) return ";";
  return ",";
}

/** Tách văn bản CSV/TSV thành bảng ô. Hỗ trợ ô trong ngoặc kép (có dấu phân cách, xuống dòng, "" = "), BOM, CRLF. Bỏ dòng trống hoàn toàn. */
export function parseDelimited(input: string, delimiter?: Delimiter): { rows: string[][]; delimiter: Delimiter } {
  const text = input.replace(/^\uFEFF/, "");
  const delim = delimiter ?? detectDelimiter(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuote = false;
  const endCell = () => {
    row.push(cell);
    cell = "";
  };
  const endRow = () => {
    endCell();
    if (row.some((c) => c.trim() !== "")) rows.push(row.map((c) => c.trim()));
    row = [];
  };
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuote) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else inQuote = false;
      } else cell += ch;
    } else if (ch === '"' && cell === "") {
      inQuote = true;
    } else if (ch === delim) {
      endCell();
    } else if (ch === "\r") {
      if (text[i + 1] === "\n") i++;
      endRow();
    } else if (ch === "\n") {
      endRow();
    } else cell += ch;
  }
  if (cell !== "" || row.length > 0) endRow();
  return { rows, delimiter: delim };
}

// ---------------------------------------------------------------------------
// 2. Ghép cột
// ---------------------------------------------------------------------------

export type ImportField = "ignore" | "fullName" | "dob" | "gender" | "group" | "guardianName" | "guardianRelation" | "phone";

export const IMPORT_FIELDS: { id: ImportField; label: string }[] = [
  { id: "ignore", label: "Không nhập" },
  { id: "fullName", label: "Họ tên đầy đủ (tự tách họ, đệm, tên)" },
  { id: "dob", label: "Ngày sinh (ngày/tháng/năm)" },
  { id: "gender", label: "Giới tính (Nam / Nữ)" },
  { id: "group", label: "Tổ (1–4)" },
  { id: "guardianName", label: "Phụ huynh – họ tên" },
  { id: "guardianRelation", label: "Phụ huynh – quan hệ (Mẹ, Bố…)" },
  { id: "phone", label: "Phụ huynh – số điện thoại" },
];

const FIELD_ORDER: ImportField[] = IMPORT_FIELDS.map((f) => f.id).filter((f) => f !== "ignore");

/** Tên cột (đã bỏ dấu, chữ thường) → trường. Cột không nhận ra → "ignore". */
export function guessField(header: string): ImportField {
  const h = normalizeVN(header).replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
  if (!h) return "ignore";
  // Cột nhạy cảm: luôn bỏ qua, kể cả khi trông giống trường khác ("ma dinh danh", "cccd")
  if (/(dinh danh|cccd|can cuoc|cmnd|dia chi|dan toc|ton giao|ho khau|noi sinh|quoc tich)/.test(h)) return "ignore";
  if (/^(stt|so thu tu|tt|ma hs|ma hoc sinh)$/.test(h)) return "ignore";
  if (/(sdt|so dien thoai|dien thoai|dt phu huynh|phone|zalo|di dong)/.test(h)) return "phone";
  if (/(quan he)/.test(h)) return "guardianRelation";
  if (/(phu huynh|cha me|ho ten cha|ho ten me|ho ten bo|nguoi giam ho|ten cha|ten me|ten bo|bo me)/.test(h)) return "guardianName";
  if (/(ngay sinh|sinh ngay|ngay thang nam sinh|ngay thang sinh|dob|birth|^sinh$)/.test(h)) return "dob";
  if (/(gioi tinh|^gt$|phai|sex|gender)/.test(h)) return "gender";
  if (/^(to|to hoc tap|nhom)$/.test(h)) return "group";
  if (/(ho va ten|ho ten|ten hoc sinh|hoc sinh|^ten$|full ?name|^name$)/.test(h)) return "fullName";
  return "ignore";
}

/** Đoán ghép cho mọi cột. Trường đã được cột trước dùng thì cột sau → "ignore" (mỗi trường một cột). */
export function guessMapping(headers: string[]): ImportField[] {
  const used = new Set<ImportField>();
  return headers.map((h) => {
    const f = guessField(h);
    if (f === "ignore" || used.has(f)) return "ignore";
    used.add(f);
    return f;
  });
}

/** Lỗi ghép cột (null = ổn). Bắt buộc có cột họ tên; một trường không ghép vào 2 cột. */
export function mappingProblem(mapping: ImportField[]): string | null {
  if (!mapping.includes("fullName")) return "Cần chọn một cột là “Họ tên đầy đủ”.";
  for (const f of FIELD_ORDER) {
    if (mapping.filter((m) => m === f).length > 1) {
      const label = IMPORT_FIELDS.find((x) => x.id === f)?.label ?? f;
      return `Hai cột cùng được ghép vào “${label}”. Mỗi mục chỉ chọn một cột.`;
    }
  }
  return null;
}

/** Một dòng dữ liệu thô (đã ghép cột). `line` là số dòng trong file (dòng 1 là tên cột). */
export interface RawRow {
  line: number;
  values: Partial<Record<ImportField, string>>;
}

/** Bảng ô (không gồm dòng tên cột) + ghép cột → các dòng thô. Dòng mà mọi ô được ghép đều trống bị bỏ. */
export function toRawRows(dataRows: string[][], mapping: ImportField[]): RawRow[] {
  const out: RawRow[] = [];
  dataRows.forEach((cells, i) => {
    const values: Partial<Record<ImportField, string>> = {};
    mapping.forEach((field, c) => {
      if (field !== "ignore") values[field] = (cells[c] ?? "").trim();
    });
    if (Object.values(values).every((v) => !v)) return;
    out.push({ line: i + 2, values });
  });
  return out;
}

// ---------------------------------------------------------------------------
// 3. Đọc từng giá trị
// ---------------------------------------------------------------------------

export type Parsed<T> = { ok: true; value: T | undefined } | { ok: false; message: string };

/** Ngày sinh "d/m/yyyy", "dd-mm-yyyy", "dd.mm.yyyy", "yyyy-mm-dd". Ngày không có thật (31/02) bị từ chối. Trống = bỏ qua. */
export function parseDob(raw: string, todayISO: string): Parsed<string> {
  const s = raw.trim();
  if (!s) return { ok: true, value: undefined };
  let y: number, m: number, d: number;
  let match = /^(\d{1,2})\s*[/.\-]\s*(\d{1,2})\s*[/.\-]\s*(\d{4})$/.exec(s);
  if (match) {
    d = Number(match[1]);
    m = Number(match[2]);
    y = Number(match[3]);
  } else if ((match = /^(\d{4})[/.\-](\d{1,2})[/.\-](\d{1,2})$/.exec(s))) {
    y = Number(match[1]);
    m = Number(match[2]);
    d = Number(match[3]);
  } else {
    return { ok: false, message: "Ngày sinh cần dạng ngày/tháng/năm, ví dụ 01/01/2015" };
  }
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return { ok: false, message: "Ngày sinh không có thật" };
  const pad = (n: number) => String(n).padStart(2, "0");
  const iso = `${y}-${pad(m)}-${pad(d)}`;
  if (y < 1990 || iso > todayISO) return { ok: false, message: "Ngày sinh không hợp lý" };
  return { ok: true, value: iso };
}

export function parseGender(raw: string): Parsed<Gender> {
  const s = normalizeVN(raw);
  if (!s) return { ok: true, value: undefined };
  if (["nam", "m", "male", "trai"].includes(s)) return { ok: true, value: "nam" };
  if (["nu", "f", "female", "gai"].includes(s)) return { ok: true, value: "nu" };
  return { ok: false, message: "Giới tính chỉ nhận Nam hoặc Nữ" };
}

/** "1", "Tổ 2", "to3" → 1–4. */
export function parseGroup(raw: string): Parsed<number> {
  const s = normalizeVN(raw);
  if (!s) return { ok: true, value: undefined };
  const m = /^(?:to\s*)?(\d{1,2})$/.exec(s);
  const n = m ? Number(m[1]) : NaN;
  if (!Number.isInteger(n) || n < 1 || n > 4) return { ok: false, message: "Tổ là số từ 1 đến 4" };
  return { ok: true, value: n };
}

const fmtDMYIso = (iso: string) => formatDateVN(parseISODate(iso));

export function parseRelation(raw: string): Parsed<Guardian["relation"]> {
  // Không bỏ dấu trước: "Bà" (bà) khác "Ba" (cách gọi bố ở miền Nam)
  const t = raw.trim().toLocaleLowerCase("vi");
  if (!t) return { ok: true, value: undefined };
  if (["mẹ", "me", "má", "mạ", "mẹ ruột"].includes(t)) return { ok: true, value: "Mẹ" };
  if (["bố", "bo", "cha", "ba", "tía", "bố ruột"].includes(t)) return { ok: true, value: "Bố" };
  if (["ông", "ông nội", "ông ngoại", "ong"].includes(t)) return { ok: true, value: "Ông" };
  if (["bà", "bà nội", "bà ngoại"].includes(t)) return { ok: true, value: "Bà" };
  return { ok: true, value: "Khác" };
}

/** Số điện thoại: chỉ giữ chữ số; Excel hay làm rơi số 0 đầu (9 số) → tự thêm. 9–11 số. */
export function parsePhone(raw: string): Parsed<string> {
  const s = raw.trim();
  if (!s) return { ok: true, value: undefined };
  const phone = normalizePhone(s.replace(/^'/, ""));
  let digits = phone.replace(/\D/g, "");
  if (phone.startsWith("+84") && digits.length === 11) digits = `0${digits.slice(2)}`;
  else if (digits.length === 9 && !digits.startsWith("0")) digits = `0${digits}`;
  if (digits.length < 9 || digits.length > 11) return { ok: false, message: "Số điện thoại chưa đúng (cần 9–11 chữ số)" };
  return { ok: true, value: digits };
}

/** Tên viết HOA toàn bộ → Viết Hoa Chữ Cái Đầu; gom khoảng trắng. */
export function tidyName(raw: string): string {
  const s = raw.replace(/\s+/g, " ").trim();
  const hasLetters = /\p{L}/u.test(s);
  if (hasLetters && s === s.toLocaleUpperCase("vi") && s !== s.toLocaleLowerCase("vi")) {
    return s
      .toLocaleLowerCase("vi")
      .split(" ")
      .map((w) => (w ? w.charAt(0).toLocaleUpperCase("vi") + w.slice(1) : w))
      .join(" ");
  }
  return s;
}

// ---------------------------------------------------------------------------
// 4. Kiểm tra từng dòng + khớp với em đã có
// ---------------------------------------------------------------------------

export type MergeMode = "fill-empty" | "overwrite";

export interface RowIssue {
  field: ImportField;
  message: string;
}

export type RowStatus = "new" | "match" | "match-left" | "error" | "skipped";

export interface ParsedRow {
  fullName: string;
  familyName: string;
  middleName: string;
  givenName: string;
  dob?: string;
  gender?: Gender;
  group?: number;
  guardianName?: string;
  guardianRelation?: Guardian["relation"];
  phone?: string;
}

export interface AnalyzedRow {
  line: number;
  values: Partial<Record<ImportField, string>>;
  status: RowStatus;
  issues: RowIssue[];
  parsed?: ParsedRow;
  /** Em đã có trong lớp mà dòng này khớp */
  matchId?: string;
  /** Thay đổi sẽ áp dụng lên em khớp (rỗng = không đổi) */
  patch?: Partial<Omit<StudentRecord, "id" | "classId">>;
  /** Mô tả ngắn các thay đổi, ví dụ "điền ngày sinh" */
  changes: string[];
  /** Ghi chú cho dòng (ví dụ trùng tên khác ngày sinh) */
  note?: string;
}

export interface ImportSummary {
  total: number;
  matched: number;
  /** Khớp và có thay đổi */
  matchedChanged: number;
  added: number;
  errors: number;
  skipped: number;
}

export interface AnalyzeOptions {
  existing: StudentRecord[];
  mode: MergeMode;
  /** YYYY-MM-DD, để chặn ngày sinh ở tương lai */
  todayISO: string;
  /** Các dòng GV chọn "Bỏ qua dòng" */
  skipLines?: ReadonlySet<number>;
  /** Sửa tay từng ô theo số dòng */
  edits?: Readonly<Record<number, Partial<Record<ImportField, string>>>>;
}

const nameKey = (full: string) => normalizeVN(full).replace(/\s+/g, " ");

function parseRow(raw: RawRow, todayISO: string): { parsed?: ParsedRow; issues: RowIssue[] } {
  const v = raw.values;
  const issues: RowIssue[] = [];
  const name = tidyName(v.fullName ?? "");
  let split: ReturnType<typeof splitVietnameseName> = null;
  if (!name) issues.push({ field: "fullName", message: "Thiếu họ tên" });
  else {
    split = splitVietnameseName(name);
    if (!split) issues.push({ field: "fullName", message: "Họ tên cần có ít nhất 2 từ (họ và tên)" });
  }
  const dob = parseDob(v.dob ?? "", todayISO);
  if (!dob.ok) issues.push({ field: "dob", message: dob.message });
  const gender = parseGender(v.gender ?? "");
  if (!gender.ok) issues.push({ field: "gender", message: gender.message });
  const group = parseGroup(v.group ?? "");
  if (!group.ok) issues.push({ field: "group", message: group.message });
  const phone = parsePhone(v.phone ?? "");
  if (!phone.ok) issues.push({ field: "phone", message: phone.message });
  const relation = parseRelation(v.guardianRelation ?? "");
  if (issues.length > 0 || !split) return { issues };
  return {
    issues,
    parsed: {
      fullName: name,
      ...split,
      dob: dob.ok ? dob.value : undefined,
      gender: gender.ok ? gender.value : undefined,
      group: group.ok ? group.value : undefined,
      phone: phone.ok ? phone.value : undefined,
      guardianName: (v.guardianName ?? "").replace(/\s+/g, " ").trim() || undefined,
      guardianRelation: relation.ok ? relation.value : undefined,
    },
  };
}

/** Tính thay đổi áp lên em đã có. fill-empty: chỉ điền ô trống; overwrite: ghi đè bằng giá trị khác trong file. */
export function computePatch(student: StudentRecord, p: ParsedRow, mode: MergeMode): { patch: Partial<Omit<StudentRecord, "id" | "classId">>; changes: string[] } {
  const patch: Partial<Omit<StudentRecord, "id" | "classId">> = {};
  const changes: string[] = [];
  const verb = (wasEmpty: boolean) => (wasEmpty ? "điền" : "cập nhật");
  const take = <T,>(cur: T | undefined, next: T | undefined): boolean => next !== undefined && next !== cur && (mode === "overwrite" || cur === undefined);

  if (take(student.dob, p.dob)) {
    patch.dob = p.dob;
    changes.push(`${verb(!student.dob)} ngày sinh`);
  }
  if (take(student.gender, p.gender)) {
    patch.gender = p.gender;
    changes.push(`${verb(!student.gender)} giới tính`);
  }
  if (take(student.group, p.group)) {
    patch.group = p.group;
    changes.push(`${verb(!student.group)} tổ`);
  }

  const g = student.guardian;
  const nameNext = take(g?.name || undefined, p.guardianName) ? p.guardianName : g?.name;
  const phoneNext = take(g?.phone, p.phone) ? p.phone : g?.phone;
  const relNext = take(g?.name ? g.relation : undefined, p.guardianRelation) ? p.guardianRelation : (g?.relation ?? p.guardianRelation);
  const nameChanged = (nameNext ?? "") !== (g?.name ?? "");
  const phoneChanged = (phoneNext ?? "") !== (g?.phone ?? "");
  const relChanged = !!g && relNext !== g.relation;
  if (nameChanged || phoneChanged || relChanged) {
    const zalo = g?.zalo && g.zalo === g.phone ? phoneNext : g?.zalo;
    patch.guardian = { name: nameNext ?? "", relation: relNext ?? "Khác", phone: phoneNext, zalo: zalo ?? (phoneChanged ? phoneNext : undefined) };
    if (nameChanged) changes.push(`${verb(!g?.name)} tên phụ huynh`);
    if (phoneChanged) changes.push(`${verb(!g?.phone)} SĐT${!g?.phone ? " còn trống" : ""}`);
    if (relChanged && !nameChanged && !phoneChanged) changes.push("cập nhật quan hệ phụ huynh");
  }
  return { patch, changes };
}

/**
 * Kiểm tra mọi dòng: lỗi từng dòng, trùng trong file, khớp em đã có.
 * Em đã chuyển đi cũng được khớp (để không tạo bản sao) nhưng không bị sửa.
 */
export function analyzeImport(rawRows: RawRow[], opts: AnalyzeOptions): AnalyzedRow[] {
  const skip = opts.skipLines ?? new Set<number>();
  const seen = new Map<string, number>(); // khoá tên+ngày sinh → số dòng đầu tiên
  const byName = new Map<string, StudentRecord[]>();
  for (const s of opts.existing) {
    const k = nameKey(fullNameOf(s));
    byName.set(k, [...(byName.get(k) ?? []), s]);
  }

  return rawRows.map((base): AnalyzedRow => {
    const values = { ...base.values, ...(opts.edits?.[base.line] ?? {}) };
    const raw: RawRow = { line: base.line, values };
    if (skip.has(base.line)) return { line: base.line, values, status: "skipped", issues: [], changes: [] };

    const { parsed, issues } = parseRow(raw, opts.todayISO);
    if (!parsed) return { line: base.line, values, status: "error", issues, changes: [] };

    // Trùng ngay trong file (cùng tên + cùng ngày sinh)
    const key = `${nameKey(parsed.fullName)}|${parsed.dob ?? ""}`;
    const first = seen.get(key);
    if (first !== undefined) {
      return { line: base.line, values, status: "error", issues: [{ field: "fullName", message: `Trùng họ tên và ngày sinh với dòng ${first} trong file` }], parsed, changes: [] };
    }
    seen.set(key, base.line);

    // Khớp em đã có trong lớp
    const same = byName.get(nameKey(parsed.fullName)) ?? [];
    let candidates: StudentRecord[];
    let note: string | undefined;
    if (parsed.dob) {
      const exact = same.filter((s) => s.dob === parsed.dob);
      const blank = same.filter((s) => !s.dob);
      candidates = exact.length > 0 ? exact : blank;
      if (candidates.length === 0 && same.length > 0) note = "Trùng tên với em khác trong lớp (khác ngày sinh), nhập thành em mới";
    } else {
      candidates = same;
    }
    if (candidates.length > 1) {
      return {
        line: base.line,
        values,
        status: "error",
        issues: [{ field: "dob", message: `Lớp có ${candidates.length} em trùng tên này, cần ngày sinh để phân biệt` }],
        parsed,
        changes: [],
      };
    }
    if (candidates.length === 1) {
      const s = candidates[0];
      if (s.leftAt) return { line: base.line, values, status: "match-left", issues: [], parsed, matchId: s.id, changes: [], note: "Em đã chuyển đi, giữ nguyên" };
      const { patch, changes } = computePatch(s, parsed, opts.mode);
      return { line: base.line, values, status: "match", issues: [], parsed, matchId: s.id, patch, changes };
    }
    return { line: base.line, values, status: "new", issues: [], parsed, changes: [], note };
  });
}

export function summarizeImport(rows: AnalyzedRow[]): ImportSummary {
  return {
    total: rows.length,
    matched: rows.filter((r) => r.status === "match" || r.status === "match-left").length,
    matchedChanged: rows.filter((r) => r.status === "match" && r.changes.length > 0).length,
    added: rows.filter((r) => r.status === "new").length,
    errors: rows.filter((r) => r.status === "error").length,
    skipped: rows.filter((r) => r.status === "skipped").length,
  };
}

/** Dòng sẽ được áp dụng khi bấm Nhập: em mới, hoặc em khớp có thay đổi. */
export function importOpsOf(rows: AnalyzedRow[]) {
  const adds = rows
    .filter((r) => r.status === "new" && r.parsed)
    .map((r) => {
      const p = r.parsed!;
      const guardian: Guardian | undefined =
        p.guardianName || p.phone ? { name: p.guardianName ?? "", relation: p.guardianRelation ?? "Khác", phone: p.phone, zalo: p.phone } : undefined;
      return {
        familyName: p.familyName,
        middleName: p.middleName,
        givenName: p.givenName,
        dob: p.dob,
        gender: p.gender,
        group: p.group,
        guardian,
      };
    });
  const updates = rows.filter((r) => r.status === "match" && r.matchId && r.changes.length > 0).map((r) => ({ id: r.matchId!, patch: r.patch! }));
  return { adds, updates };
}

/** Sĩ số sau khi nhập (chỉ tính em đang học; em mới luôn đang học). */
export function sizeAfterImport(data: Parameters<typeof classSize>[0], classId: string, addCount: number) {
  const { count, max } = classSize(data, classId);
  const next = count + addCount;
  return { before: count, next, max, exceeds: next > max };
}

/** Em đang học trong lớp mà KHÔNG có trong file (chỉ để thông báo — không xoá). */
export function missingFromFile(existing: StudentRecord[], rows: AnalyzedRow[]): StudentRecord[] {
  const matched = new Set(rows.filter((r) => r.matchId).map((r) => r.matchId));
  return existing.filter((s) => !s.leftAt && !matched.has(s.id));
}

/** Nội dung file mẫu (CSV có BOM sẽ do `toCsv` ghép). */
export function templateRows(): string[][] {
  return [
    ["Họ và tên", "Ngày sinh", "Giới tính", "Tổ", "Phụ huynh - họ tên", "Phụ huynh - quan hệ", "Phụ huynh - SĐT"],
    ["Nguyễn Minh An", "01/01/2015", "Nam", "1", "Phạm Thu Hà", "Mẹ", "0912 345 678"],
    ["Trần Bảo Ngọc", "15/05/2015", "Nữ", "2", "Trần Văn Hùng", "Bố", "0987 654 321"],
  ];
}

// ---------------------------------------------------------------------------
// 5. Xuất danh sách
// ---------------------------------------------------------------------------

export type ExportColumn = "stt" | "name" | "dob" | "gender" | "group" | "status" | "guardianName" | "guardianPhone" | "tags";

export const EXPORT_COLUMNS: { id: ExportColumn; label: string; header: string; sensitive?: boolean; hint?: string; defaultOn: boolean }[] = [
  { id: "stt", label: "STT", header: "STT", defaultOn: true },
  { id: "name", label: "Họ tên", header: "Họ và tên", defaultOn: true },
  { id: "dob", label: "Ngày sinh", header: "Ngày sinh", defaultOn: true },
  { id: "gender", label: "Giới tính", header: "Giới tính", defaultOn: true },
  { id: "group", label: "Tổ", header: "Tổ", defaultOn: true },
  { id: "status", label: "Trạng thái học tập", header: "Trạng thái", defaultOn: true },
  { id: "guardianName", label: "Phụ huynh – họ tên", header: "Phụ huynh - họ tên", defaultOn: false },
  { id: "guardianPhone", label: "Phụ huynh – SĐT", header: "Phụ huynh - SĐT", sensitive: true, hint: "Chỉ bật khi thật cần", defaultOn: false },
  { id: "tags", label: "Tag / ghi chú", header: "Ghi chú", defaultOn: false },
];

export const DEFAULT_EXPORT_COLUMNS: ExportColumn[] = EXPORT_COLUMNS.filter((c) => c.defaultOn).map((c) => c.id);

/** "0912345678" → "0912 345 678": có dấu cách để Excel giữ là chữ, không làm rơi số 0 đầu. */
export function formatPhoneForSheet(phone: string): string {
  const d = phone.replace(/\s/g, "");
  if (/^\d{10}$/.test(d)) return `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  return d;
}

/** Chặn "công thức" khi mở bằng Excel: ô bắt đầu bằng = + - @ (hoặc TAB/CR) được thêm dấu nháy đơn phía trước. */
export function safeCell(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
}

/** Một ô CSV: có dấu phân cách, ngoặc kép hoặc xuống dòng thì bọc ngoặc kép. */
export function csvEscape(value: string, delimiter = ","): string {
  return value.includes(delimiter) || /["\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

/** Dựng CSV UTF-8 có BOM (Excel tiếng Việt đọc đúng dấu), xuống dòng CRLF. */
export function toCsv(rows: string[][], delimiter = ","): string {
  return `\uFEFF${rows.map((r) => r.map((c) => csvEscape(c, delimiter)).join(delimiter)).join("\r\n")}\r\n`;
}

export interface ExportOptions {
  columns: ExportColumn[];
  includeLeft: boolean;
}

function statusText(s: StudentRecord): string {
  if (s.leftAt) return `Đã chuyển đi ${fmtDMYIso(s.leftAt)}`;
  if (s.transferredIn && s.joinedAt) return `Chuyển đến ${fmtDMYIso(s.joinedAt)}`;
  return "Đang học";
}

/** Các dòng xuất (có dòng tiêu đề). Theo STT; em đã chuyển đi (nếu chọn) xếp cuối. */
export function exportRows(students: StudentRecord[], opts: ExportOptions): string[][] {
  const cols = EXPORT_COLUMNS.filter((c) => opts.columns.includes(c.id));
  const list = students
    .filter((s) => opts.includeLeft || !s.leftAt)
    .sort((a, b) => Number(!!a.leftAt) - Number(!!b.leftAt) || a.order - b.order);
  const cell = (s: StudentRecord, c: ExportColumn): string => {
    switch (c) {
      case "stt":
        return s.leftAt ? "" : String(s.order);
      case "name":
        return fullNameOf(s);
      case "dob":
        return s.dob ? fmtDMYIso(s.dob) : "";
      case "gender":
        return s.gender === "nam" ? "Nam" : s.gender === "nu" ? "Nữ" : "";
      case "group":
        return s.group ? String(s.group) : "";
      case "status":
        return statusText(s);
      case "guardianName":
        return s.guardian?.name ?? "";
      case "guardianPhone":
        return s.guardian?.phone ? formatPhoneForSheet(s.guardian.phone) : "";
      case "tags":
        return s.tags.join("; ");
    }
  };
  return [cols.map((c) => c.header), ...list.map((s) => cols.map((c) => safeCell(cell(s, c.id))))];
}

export function exportStudentsCsv(students: StudentRecord[], opts: ExportOptions): { csv: string; count: number } {
  const rows = exportRows(students, opts);
  return { csv: toCsv(rows), count: rows.length - 1 };
}

/** Tên file xuất: ds-lop-5a-2026-12-23.csv */
export function exportFileName(className: string, now: Date, ext = "csv"): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const slug = normalizeVN(className).replace(/[^a-z0-9]+/g, "") || "lop";
  return `ds-lop-${slug}-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.${ext}`;
}
