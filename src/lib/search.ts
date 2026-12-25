/**
 * Tìm kiếm toàn app (M8, mockup tim-kiem.html). Hàm thuần, chạy hoàn toàn trên máy, không gửi dữ liệu đi đâu.
 * - Không dấu, không phân biệt hoa/thường ("nguyen khang" ra "Nguyễn Minh Khang").
 * - Kết quả theo nhóm: Học sinh, Giáo án, Học liệu, Bài tập.
 * - An toàn khi chiếu màn hình: KHÔNG bao giờ khớp hay hiện mức, điểm, nhận xét, thẻ, cờ, SĐT, lý do vắng, kết quả chấm.
 *   Khi đang "Che kết quả", phần "Điều chỉnh sau bài dạy" của giáo án cũng không được tìm (giáo viên có thể ghi tên em ở đó).
 */
import { isLeft } from "./classroom";
import { fullNameOf, type AppData, type AssignmentRecord, type LessonPlanRecord, type QuizRecord, type ResourceRecord, type StudentRecord } from "./db/types";
import { EXAM_PERIOD_LABEL, EXAMS, type MockExam } from "./quiz-exams";
import { kindLabel, resourceSubjectName } from "./resources";
import { subjectName } from "./subjects";

export const MIN_QUERY_LENGTH = 2;
/** Số dòng tối đa của ô gợi ý nhanh ở thanh trên */
export const DROPDOWN_LIMIT = 8;
/** Số dòng tối đa mỗi nhóm ở trang kết quả */
export const GROUP_LIMIT = 50;

// ---------------------------------------------------------------------------
// Chuẩn hoá có bản đồ vị trí (để tô sáng phần khớp trên chữ gốc có dấu)
// ---------------------------------------------------------------------------

export interface Normalized {
  norm: string;
  /** map[i] = vị trí (trong chuỗi gốc) của ký tự thứ i của chuỗi đã chuẩn hoá */
  map: number[];
}

const MARKS = /[\u0300-\u036f]/g;

export function normalizeWithMap(text: string): Normalized {
  let norm = "";
  const map: number[] = [];
  let pos = 0;
  for (const ch of text) {
    const n = ch.normalize("NFD").replace(MARKS, "").toLowerCase().replace(/đ/g, "d");
    for (let k = 0; k < n.length; k++) map.push(pos);
    norm += n;
    pos += ch.length;
  }
  return { norm, map };
}

export interface Range {
  start: number;
  end: number; // không gồm
}

/** Tách từ khoá: bỏ dấu, chữ thường, cắt theo khoảng trắng. */
export function queryTokens(query: string): string[] {
  return normalizeWithMap(query)
    .norm.split(/\s+/)
    .filter(Boolean);
}

/** Các đoạn của chuỗi GỐC khớp với từ khoá (đã gộp các đoạn chồng nhau). */
export function matchRanges(text: string, tokens: readonly string[]): Range[] {
  if (!text || tokens.length === 0) return [];
  const { norm, map } = normalizeWithMap(text);
  const raw: Range[] = [];
  for (const t of tokens) {
    if (!t) continue;
    let from = 0;
    for (;;) {
      const i = norm.indexOf(t, from);
      if (i < 0) break;
      raw.push({ start: map[i], end: map[i + t.length - 1] + charLenAt(text, map[i + t.length - 1]) });
      from = i + t.length;
    }
  }
  raw.sort((a, b) => a.start - b.start || a.end - b.end);
  const out: Range[] = [];
  for (const r of raw) {
    const last = out[out.length - 1];
    if (last && r.start <= last.end) last.end = Math.max(last.end, r.end);
    else out.push({ ...r });
  }
  return out;
}

function charLenAt(text: string, i: number): number {
  const cp = text.codePointAt(i);
  return cp !== undefined && cp > 0xffff ? 2 : 1;
}

/** Cắt thành các đoạn {text, hit} để vẽ <mark>. */
export function splitByRanges(text: string, ranges: readonly Range[]): { text: string; hit: boolean }[] {
  const parts: { text: string; hit: boolean }[] = [];
  let at = 0;
  for (const r of ranges) {
    if (r.start > at) parts.push({ text: text.slice(at, r.start), hit: false });
    parts.push({ text: text.slice(r.start, r.end), hit: true });
    at = r.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), hit: false });
  return parts;
}

// ---------------------------------------------------------------------------
// Khớp
// ---------------------------------------------------------------------------

const words = (norm: string) => norm.split(/[^a-z0-9]+/).filter(Boolean);

/** Tên khớp khi: cụm gõ nằm nguyên trong tên, hoặc MỌI từ gõ là phần đầu của một từ trong tên (không cần đúng thứ tự). */
export function nameMatches(fullName: string, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return false;
  const norm = normalizeWithMap(fullName).norm;
  if (norm.includes(tokens.join(" "))) return true;
  const ws = words(norm);
  return tokens.every((t) => ws.some((w) => w.startsWith(t)));
}

/** Văn bản dài (giáo án, học liệu, bài tập) khớp khi MỌI từ gõ xuất hiện ở đâu đó trong văn bản. */
export function textMatches(text: string, tokens: readonly string[]): boolean {
  if (tokens.length === 0) return false;
  const norm = normalizeWithMap(text).norm;
  return tokens.every((t) => norm.includes(t));
}

function editDistanceAtMost1(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1);
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

// ---------------------------------------------------------------------------
// Kết quả
// ---------------------------------------------------------------------------

export type SearchGroup = "students" | "plans" | "resources" | "assignments" | "quizzes";
export const GROUP_ORDER: SearchGroup[] = ["students", "plans", "resources", "assignments", "quizzes"];
export const GROUP_LABEL: Record<SearchGroup, string> = { students: "Học sinh", plans: "Giáo án", resources: "Học liệu", assignments: "Bài tập", quizzes: "Trắc nghiệm" };
export const GROUP_EMPTY_HINT: Record<SearchGroup, string> = {
  students: "Không có học sinh nào khớp",
  plans: "Không có giáo án nào khớp",
  resources: "Không có học liệu nào khớp",
  assignments: "Không có bài tập nào khớp",
  quizzes: "Không có bài trắc nghiệm hay đề thi thử nào khớp",
};

interface HitBase {
  group: SearchGroup;
  id: string;
  href: string;
  /** Dòng chính (có thể tô sáng) */
  title: string;
  titleRanges: Range[];
  /** Dòng phụ — chỉ thông tin hành chính, không có kết quả học tập */
  sub: string;
}

export interface StudentHit extends HitBase {
  group: "students";
  classId: string;
  className: string;
  studentLeft: boolean;
  /** "Đã chuyển đi 02/10/2026" khi em đã chuyển đi */
  leftLabel?: string;
}

export interface Snippet {
  /** Khớp trong mục nào, ví dụ "Vận dụng" hoặc "Yêu cầu cần đạt" */
  where: string;
  text: string;
  ranges: Range[];
}

export interface PlanHit extends HitBase {
  group: "plans";
  statusLabel: string;
  snippet?: Snippet;
}

export interface ResourceHit extends HitBase {
  group: "resources";
  kind: string;
  snippet?: Snippet;
}

export interface AssignmentHit extends HitBase {
  group: "assignments";
  statusLabel: string;
}

/** Bài trắc nghiệm đã soạn hoặc đề thi thử. Chỉ tên, môn, số câu: không bao giờ kèm kết quả của học sinh. */
export interface QuizHit extends HitBase {
  group: "quizzes";
  statusLabel: string;
}

export type SearchHit = StudentHit | PlanHit | ResourceHit | AssignmentHit | QuizHit;

export interface SearchResult {
  query: string;
  tooShort: boolean;
  students: StudentHit[];
  plans: PlanHit[];
  resources: ResourceHit[];
  assignments: AssignmentHit[];
  quizzes: QuizHit[];
  /** Tổng số khớp từng nhóm (trước khi cắt theo giới hạn) */
  totals: Record<SearchGroup, number>;
  total: number;
  /** "Tên gần giống" — chỉ khi ít kết quả học sinh */
  similar: StudentHit[];
}

export interface SearchOptions {
  /** Đang bật "Che kết quả" */
  masked: boolean;
  /** Giới hạn mỗi nhóm */
  limit?: number;
}

const fmtDMY = (iso: string) => iso.split("-").reverse().join("/");

function studentHit(s: StudentRecord, data: Pick<AppData, "classes">, tokens: readonly string[]): StudentHit {
  const name = fullNameOf(s);
  const cls = data.classes.find((c) => c.id === s.classId);
  const left = isLeft(s);
  const parts = [`Lớp ${cls?.name ?? "?"}`, left ? undefined : `STT ${String(s.order).padStart(2, "0")}`, `Mã HS ${s.code}`, !left && s.group ? `Tổ ${s.group}` : undefined, left ? "Hồ sơ chỉ xem" : undefined].filter(Boolean);
  return {
    group: "students",
    id: s.id,
    href: `/lop/${s.classId}/hoc-sinh/${s.id}`,
    title: name,
    titleRanges: matchRanges(name, tokens),
    sub: parts.join(" · "),
    classId: s.classId,
    className: cls?.name ?? "",
    studentLeft: left,
    leftLabel: left && s.leftAt ? `Đã chuyển đi ${fmtDMY(s.leftAt)}` : left ? "Đã chuyển đi" : undefined,
  };
}

/** Đoạn trích ngắn quanh chỗ khớp đầu tiên của văn bản gốc. */
export function makeSnippet(where: string, text: string, tokens: readonly string[], radius = 48): Snippet | undefined {
  const flat = text.replace(/\s+/g, " ").trim();
  const ranges = matchRanges(flat, tokens);
  if (ranges.length === 0) return undefined;
  const first = ranges[0];
  let start = Math.max(0, first.start - radius);
  let end = Math.min(flat.length, first.end + radius);
  // Không cắt giữa từ
  if (start > 0) {
    const sp = flat.indexOf(" ", start);
    if (sp >= 0 && sp < first.start) start = sp + 1;
  }
  if (end < flat.length) {
    const sp = flat.lastIndexOf(" ", end);
    if (sp > first.end) end = sp;
  }
  const slice = flat.slice(start, end);
  const lead = start > 0 ? "…" : "";
  const tail = end < flat.length ? "…" : "";
  const shown = `${lead}${slice}${tail}`;
  return { where, text: shown, ranges: matchRanges(shown, tokens) };
}

/** Các phần chữ của một giáo án có thể tìm, theo thứ tự ưu tiên. Phần "Điều chỉnh sau bài dạy" bị bỏ khi đang che. */
export function planFields(p: LessonPlanRecord, masked: boolean): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [];
  p.periods.forEach((per) => {
    out.push({ where: "Yêu cầu cần đạt", text: per.objectives });
    out.push({ where: "Chuẩn bị của giáo viên", text: per.materialsTeacher });
    out.push({ where: "Chuẩn bị của học sinh", text: per.materialsStudent });
    for (const a of per.activities) {
      out.push({ where: a.name.trim() || "Hoạt động", text: a.description });
      out.push({ where: "Hoạt động", text: a.name });
    }
    if (!masked) out.push({ where: "Điều chỉnh sau bài dạy", text: per.reflection });
  });
  return out.filter((f) => f.text && f.text.trim() !== "");
}

function planHit(p: LessonPlanRecord, data: Pick<AppData, "classes">, tokens: readonly string[], masked: boolean): PlanHit | null {
  const cls = data.classes.find((c) => c.id === p.classId);
  const subject = subjectName(p.subjectId);
  const fields = planFields(p, masked);
  const titleOk = textMatches(`${p.title} ${subject}`, tokens);
  const snippetField = fields.find((f) => textMatches(f.text, tokens));
  // Giáo án khớp khi mọi từ khoá nằm trong tên bài/môn, hoặc trong toàn bộ chữ của giáo án (mọi phần gộp lại)
  const all = textMatches([p.title, subject, ...fields.map((f) => f.text)].join(" \n "), tokens);
  if (!titleOk && !snippetField && !all) return null;
  const snip = titleOk ? undefined : snippetField ? makeSnippet(snippetField.where, snippetField.text, tokens) : undefined;
  return {
    group: "plans",
    id: p.id,
    href: `/giao-an/${p.id}`,
    title: p.title,
    titleRanges: matchRanges(p.title, tokens),
    sub: `${subject} · Tuần ${p.week} · Lớp ${cls?.name ?? "?"}`,
    statusLabel: p.status === "taught" ? "Đã dạy" : "Nháp",
    snippet: snip,
  };
}

function resourceHit(r: ResourceRecord, tokens: readonly string[]): ResourceHit | null {
  const subject = resourceSubjectName(r.subjectId);
  const kind = kindLabel(r.kind);
  const hay = [r.title, r.note ?? "", r.file?.name ?? "", subject, kind].join(" \n ");
  if (!textMatches(hay, tokens)) return null;
  const inTitle = textMatches(r.title, tokens);
  const snip = !inTitle && r.note ? makeSnippet("Ghi chú", r.note, tokens) : undefined;
  return {
    group: "resources",
    id: r.id,
    // Thư viện đọc ?tim= để lọc đúng học liệu này
    href: `/hoc-lieu?tim=${encodeURIComponent(r.title)}`,
    title: r.title,
    titleRanges: matchRanges(r.title, tokens),
    sub: `${kind} · ${subject}${r.week ? ` · Tuần ${r.week}` : ""}`,
    kind: r.kind,
    snippet: snip,
  };
}

function assignmentHit(a: AssignmentRecord, data: Pick<AppData, "classes">, tokens: readonly string[]): AssignmentHit | null {
  const subject = subjectName(a.subjectId);
  const hay = [a.title, a.description ?? "", a.lessonTitle ?? "", subject].join(" \n ");
  if (!textMatches(hay, tokens)) return null;
  const cls = data.classes.find((c) => c.id === a.classId);
  const statusLabel = a.status === "draft" ? "Nháp" : a.doneAt ? "Đã chấm" : "Đã giao";
  return {
    group: "assignments",
    id: a.id,
    href: a.status === "draft" ? "/bai-tap" : `/bai-tap?cham=${encodeURIComponent(a.id)}`,
    title: a.title,
    titleRanges: matchRanges(a.title, tokens),
    sub: `${subject} · Lớp ${cls?.name ?? "?"} · Hạn thu ${fmtDMY(a.dueDate)}`,
    statusLabel,
  };
}

function quizHit(q: QuizRecord, tokens: readonly string[]): QuizHit | null {
  const subject = subjectName(q.subjectId);
  if (!textMatches(`${q.title} ${subject} bai trac nghiem`, tokens)) return null;
  return { group: "quizzes", id: q.id, href: `/bai-tap/de/${q.id}`, title: q.title, titleRanges: matchRanges(q.title, tokens), sub: `${subject} · ${q.questionIds.length} câu`, statusLabel: "Bài trắc nghiệm" };
}

function examHit(e: MockExam, tokens: readonly string[]): QuizHit | null {
  const subject = subjectName(e.subject);
  const period = EXAM_PERIOD_LABEL[e.periodId] ?? e.periodId;
  if (!textMatches(`${e.title} ${subject} ${period} de thi thu`, tokens)) return null;
  return {
    group: "quizzes",
    id: e.id,
    href: `/bai-tap/de/${e.id}`,
    title: e.title,
    titleRanges: matchRanges(e.title, tokens),
    sub: `${subject} · ${period} · ${e.totalQuestions} câu · ${e.durationMinutes} phút`,
    statusLabel: e.practiceOnly ? "Đề thi thử (luyện tập)" : "Đề thi thử",
  };
}

/** Em đang học xếp trước em đã chuyển đi; cùng nhóm theo lớp rồi STT. */
function compareStudents(a: StudentHit, b: StudentHit, byId: Map<string, StudentRecord>): number {
  const sa = byId.get(a.id)!;
  const sb = byId.get(b.id)!;
  return Number(isLeft(sa)) - Number(isLeft(sb)) || a.className.localeCompare(b.className, "vi") || sa.order - sb.order;
}

export function searchAll(data: AppData, query: string, opts: SearchOptions): SearchResult {
  const tokens = queryTokens(query);
  const limit = opts.limit ?? GROUP_LIMIT;
  const empty: SearchResult = { query, tooShort: true, students: [], plans: [], resources: [], assignments: [], quizzes: [], totals: { students: 0, plans: 0, resources: 0, assignments: 0, quizzes: 0 }, total: 0, similar: [] };
  if (tokens.join("").length < MIN_QUERY_LENGTH) return empty;

  const byId = new Map(data.students.map((s) => [s.id, s]));
  const studentsAll = data.students
    .filter((s) => nameMatches(fullNameOf(s), tokens) || normalizeWithMap(s.code).norm === tokens.join(""))
    .map((s) => studentHit(s, data, tokens))
    .sort((a, b) => compareStudents(a, b, byId));
  const plansAll = data.lessonPlans
    .map((p) => planHit(p, data, tokens, opts.masked))
    .filter((h): h is PlanHit => h !== null)
    .sort((a, b) => a.title.localeCompare(b.title, "vi"));
  const resourcesAll = data.resources
    .map((r) => resourceHit(r, tokens))
    .filter((h): h is ResourceHit => h !== null)
    .sort((a, b) => a.title.localeCompare(b.title, "vi"));
  const assignmentsAll = data.assignments
    .map((a) => assignmentHit(a, data, tokens))
    .filter((h): h is AssignmentHit => h !== null)
    .sort((a, b) => a.title.localeCompare(b.title, "vi"));

  const quizzesAll = [...data.quizzes.map((q) => quizHit(q, tokens)), ...EXAMS.map((e) => examHit(e, tokens))]
    .filter((h): h is QuizHit => h !== null)
    .sort((a, b) => a.title.localeCompare(b.title, "vi"));

  const totals = { students: studentsAll.length, plans: plansAll.length, resources: resourcesAll.length, assignments: assignmentsAll.length, quizzes: quizzesAll.length };
  const total = totals.students + totals.plans + totals.resources + totals.assignments + totals.quizzes;

  // "Tên gần giống": ít kết quả học sinh thì gợi ý em có một từ trong tên sai khác 1 ký tự
  let similar: StudentHit[] = [];
  // Chỉ gợi ý khi cụm tìm trông giống một cái tên: từ ngắn (<4 ký tự) dễ trùng ngẫu nhiên nên không so lệch 1 ký tự (QA N-05).
  if (studentsAll.length < 3 && tokens.every((t) => t.length >= 3) && tokens.some((t) => t.length >= 4) && plansAll.length + resourcesAll.length + assignmentsAll.length + quizzesAll.length === 0) {
    const found = new Set(studentsAll.map((h) => h.id));
    similar = data.students
      .filter((s) => !found.has(s.id))
      .filter((s) => {
        const ws = words(normalizeWithMap(fullNameOf(s)).norm);
        return tokens.every((t) => ws.some((w) => (w.length >= 4 && t.length >= 4 && editDistanceAtMost1(w, t)) || (w.length >= 3 && w.startsWith(t))));
      })
      .map((s) => studentHit(s, data, []))
      .sort((a, b) => compareStudents(a, b, byId))
      .slice(0, 4);
  }

  return {
    query,
    tooShort: false,
    students: studentsAll.slice(0, limit),
    plans: plansAll.slice(0, limit),
    resources: resourcesAll.slice(0, limit),
    assignments: assignmentsAll.slice(0, limit),
    quizzes: quizzesAll.slice(0, limit),
    totals,
    total,
    similar,
  };
}

/** Danh sách phẳng cho ô gợi ý nhanh: nhóm theo thứ tự, tối đa `limit` dòng. */
export function dropdownHits(r: SearchResult, limit: number = DROPDOWN_LIMIT): SearchHit[] {
  const out: SearchHit[] = [];
  for (const g of GROUP_ORDER) {
    for (const h of r[g] as SearchHit[]) {
      if (out.length >= limit) return out;
      out.push(h);
    }
  }
  return out;
}
