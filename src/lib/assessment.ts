/**
 * Sổ theo dõi kết quả (M5). Hàm thuần → test được. Mọi con số/quy tắc (mức, kỳ, môn có KTĐK, thang điểm,
 * đề chung, hoàn thành chương trình) đọc từ cấu hình đánh giá, KHÔNG viết cứng ở đây.
 * Nguyên tắc (QĐ 16): chỉ đếm số lượng; không điểm trung bình, không xếp hạng, không so sánh học sinh.
 */
import { SCHOOL_RULES } from "@/config/school-rules";
import { subjectHasTest, validateScore, type AssessmentConfig } from "@/config/assessment";
import { safeCell, toCsv } from "./roster-io";
import { fullNameOf, type ExemptionRecord, type ResultRecord, type StudentRecord, type SubjectResult } from "./db/types";

// ---------------------------------------------------------------------------
// Khoá bản ghi
// ---------------------------------------------------------------------------

export const resultId = (studentId: string, periodId: string) => `${studentId}_${periodId}`;
export const exemptionId = (studentId: string, subjectId: string) => `${studentId}_${subjectId}`;
export const commonExamKey = (subjectId: string, periodId: string) => `${subjectId}:${periodId}`;

export function emptyResult(classId: string, studentId: string, periodId: string, nowISO: string): ResultRecord {
  return { id: resultId(studentId, periodId), classId, studentId, periodId, subjects: {}, qualities: {}, competencies: {}, updatedAt: nowISO };
}

// ---------------------------------------------------------------------------
// Tra cứu theo cấu hình
// ---------------------------------------------------------------------------

export const periodOf = (config: AssessmentConfig, periodId: string) => config.periods.find((p) => p.id === periodId);
export const subjectOf = (config: AssessmentConfig, subjectId: string) => config.subjects.find((s) => s.id === subjectId);
export const isSubjectLevel = (config: AssessmentConfig, code: string) => config.subjectLevels.some((l) => l.code === code);
export const isQualityLevel = (config: AssessmentConfig, code: string) => config.qualityLevels.some((l) => l.code === code);

/** Tất cả tên năng lực (chung + đặc thù) theo thứ tự cấu hình. */
export const allCompetencies = (config: AssessmentConfig): string[] => config.competencyGroups.flatMap((g) => g.items);

/** Kỳ này có cho phép đánh dấu "đề chung của Sở" không (theo cấu hình + môn có KTĐK kỳ đó). */
export function canUseCommonExam(config: AssessmentConfig, subjectId: string, periodId: string): boolean {
  return config.commonExam.periods.includes(periodId) && subjectHasTest(config, subjectId, periodId);
}

export function isCommonExam(config: AssessmentConfig, keys: readonly string[] | undefined, subjectId: string, periodId: string): boolean {
  return canUseCommonExam(config, subjectId, periodId) && (keys ?? []).includes(commonExamKey(subjectId, periodId));
}

/** Bật/tắt đánh dấu đề chung; trả danh sách mới (không trùng, giữ thứ tự). */
export function toggleCommonExamKeys(keys: readonly string[] | undefined, subjectId: string, periodId: string, on: boolean): string[] {
  const k = commonExamKey(subjectId, periodId);
  const rest = (keys ?? []).filter((x) => x !== k);
  return on ? [...rest, k] : rest;
}

/** Ô "Hoàn thành chương trình tiểu học" có áp dụng cho lớp/kỳ này không. */
export function completionApplies(config: AssessmentConfig, grade: number, periodId: string): boolean {
  return config.completion.grade === grade && config.completion.periodId === periodId;
}

// ---------------------------------------------------------------------------
// Điểm KTĐK
// ---------------------------------------------------------------------------

export type ScoreParse = { ok: true; value: number | null } | { ok: false; message: string };

/** Đọc ô điểm gõ tay. Rỗng = xoá điểm. "8,5", "11", "-1", chữ... → lỗi (theo cấu hình: số nguyên 0–10). */
export function parseScoreInput(config: AssessmentConfig, raw: string): ScoreParse {
  const trimmed = raw.trim();
  if (trimmed === "") return { ok: true, value: null };
  const message = validateScore(config, trimmed);
  if (message) return { ok: false, message };
  return { ok: true, value: Number(trimmed.replace(",", ".")) };
}

export const formatScore = (score: number | undefined): string => (score === undefined ? "" : String(score));

// ---------------------------------------------------------------------------
// Ghi một ô (patch thuần)
// ---------------------------------------------------------------------------

export type ResultPatch =
  | { type: "subject"; subjectId: string; level?: string | null; score?: number | null; comment?: string | null }
  | { type: "quality"; item: string; code: string | null }
  | { type: "competency"; item: string; code: string | null }
  | { type: "completion"; value: "yes" | "no" | null }
  | { type: "completionNote"; text: string | null };

export const MAX_COMMENT_LENGTH = 300;

/** Áp một thay đổi vào bản ghi; dữ liệu sai (mức/điểm/môn/phẩm chất không có trong cấu hình) → ném lỗi, không ghi. */
export function applyResultPatch(config: AssessmentConfig, base: ResultRecord, patch: ResultPatch, nowISO: string): ResultRecord {
  const next: ResultRecord = { ...base, subjects: { ...base.subjects }, qualities: { ...base.qualities }, competencies: { ...base.competencies }, updatedAt: nowISO };
  switch (patch.type) {
    case "subject": {
      if (!subjectOf(config, patch.subjectId)) throw new Error("Môn không có trong cấu hình đánh giá");
      const cur: SubjectResult = { ...(base.subjects[patch.subjectId] ?? {}) };
      if (patch.level !== undefined) {
        if (patch.level === null) delete cur.level;
        else if (isSubjectLevel(config, patch.level)) cur.level = patch.level;
        else throw new Error("Mức đạt không hợp lệ");
      }
      if (patch.score !== undefined) {
        if (patch.score === null) delete cur.score;
        else {
          if (!subjectHasTest(config, patch.subjectId, base.periodId)) throw new Error("Môn này không có bài kiểm tra định kỳ ở kỳ này");
          if (validateScore(config, String(patch.score))) throw new Error("Điểm không hợp lệ");
          cur.score = patch.score;
        }
      }
      if (patch.comment !== undefined) {
        const t = patch.comment === null ? "" : patch.comment.trim();
        if (t.length > MAX_COMMENT_LENGTH) throw new Error(`Nhận xét dài quá ${MAX_COMMENT_LENGTH} ký tự`);
        if (t) cur.comment = t;
        else delete cur.comment;
      }
      if (cur.level === undefined && cur.score === undefined && cur.comment === undefined) delete next.subjects[patch.subjectId];
      else next.subjects[patch.subjectId] = cur;
      return next;
    }
    case "quality":
    case "competency": {
      const known = patch.type === "quality" ? config.qualities.items : allCompetencies(config);
      if (!known.includes(patch.item)) throw new Error("Mục đánh giá không có trong cấu hình");
      if (patch.code !== null && !isQualityLevel(config, patch.code)) throw new Error("Mức đánh giá không hợp lệ");
      const map = patch.type === "quality" ? next.qualities : next.competencies;
      if (patch.code === null) delete map[patch.item];
      else map[patch.item] = patch.code;
      return next;
    }
    case "completion":
    case "completionNote": {
      if (base.periodId !== config.completion.periodId) throw new Error(`Ô ${config.completion.label} chỉ có ở kỳ ${periodOf(config, config.completion.periodId)?.label ?? ""}`);
      if (patch.type === "completion") {
        if (patch.value === null) delete next.completion;
        else next.completion = patch.value;
      } else {
        const t = (patch.text ?? "").trim();
        if (t.length > MAX_COMMENT_LENGTH) throw new Error(`Ghi chú dài quá ${MAX_COMMENT_LENGTH} ký tự`);
        if (t) next.completionNote = t;
        else delete next.completionNote;
      }
      return next;
    }
  }
}

/** Cycle bấm-để-đổi cho phẩm chất/năng lực: trống → mức 1 → mức 2 → mức 3 → trống (thứ tự theo cấu hình). */
export function nextQualityCode(config: AssessmentConfig, current: string | undefined): string | null {
  const codes = config.qualityLevels.map((l) => l.code);
  const i = current === undefined ? -1 : codes.indexOf(current);
  if (current !== undefined && i === -1) return codes[0] ?? null; // mã lạ → coi như trống, bắt đầu lại
  return i + 1 >= codes.length ? null : codes[i + 1];
}

// ---------------------------------------------------------------------------
// Chỉ mục
// ---------------------------------------------------------------------------

export interface ResultIndex {
  get(studentId: string, periodId: string): ResultRecord | undefined;
  subject(studentId: string, periodId: string, subjectId: string): SubjectResult | undefined;
  isExempt(studentId: string, subjectId: string): boolean;
}

export function indexResults(results: readonly ResultRecord[], exemptions: readonly ExemptionRecord[]): ResultIndex {
  const byKey = new Map(results.map((r) => [resultId(r.studentId, r.periodId), r]));
  const ex = new Set(exemptions.map((e) => exemptionId(e.studentId, e.subjectId)));
  return {
    get: (s, p) => byKey.get(resultId(s, p)),
    subject: (s, p, sub) => byKey.get(resultId(s, p))?.subjects[sub],
    isExempt: (s, sub) => ex.has(exemptionId(s, sub)),
  };
}

/** Kỳ nào của lớp đã có dữ liệu (để chọn kỳ mặc định). */
export function periodsWithData(config: AssessmentConfig, results: readonly ResultRecord[], classId: string): string[] {
  const has = new Set(results.filter((r) => r.classId === classId && hasAnyContent(r)).map((r) => r.periodId));
  return config.periods.filter((p) => has.has(p.id)).map((p) => p.id);
}

export function hasAnyContent(r: ResultRecord): boolean {
  return Object.keys(r.subjects).length > 0 || Object.keys(r.qualities).length > 0 || Object.keys(r.competencies).length > 0 || r.completion !== undefined;
}

/**
 * Kỳ mở sẵn.
 * - Có `week` (tuần học hiện tại, 1..): chọn theo thời điểm trong học kỳ đang xem. Từ ~60% học kỳ trở đi (gần kỳ cuối) mở kỳ cuối của học kỳ
 *   (Cuối HK1 / Cuối năm), trước đó mở kỳ đầu (Giữa kỳ). Ngoài khoảng học kỳ: trước → kỳ đầu, sau → kỳ cuối. (QA N-07)
 * - Không có `week`: kỳ đã có dữ liệu mới nhất trong học kỳ hiện tại, không có thì kỳ đầu của học kỳ.
 */
export function defaultPeriod(config: AssessmentConfig, results: readonly ResultRecord[], classId: string, semester: 1 | 2, week?: number): string {
  const inSem = config.periods.filter((p) => p.semester === semester);
  if (week !== undefined && inSem.length > 0) {
    const total = SCHOOL_RULES.semesterWeeks[semester];
    const offset = semester === 1 ? 0 : SCHOOL_RULES.semesterWeeks[1];
    const frac = (week - offset) / total;
    return (frac >= 0.6 ? inSem[inSem.length - 1] : inSem[0]).id;
  }
  const withData = periodsWithData(config, results, classId);
  const found = [...inSem].reverse().find((p) => withData.includes(p.id));
  return (found ?? inSem[0] ?? config.periods[0]).id;
}

// ---------------------------------------------------------------------------
// Thống kê (chỉ số lượng)
// ---------------------------------------------------------------------------

export interface LevelCounts {
  /** mã mức → số em */
  counts: Record<string, number>;
  /** Chưa đánh giá (không tính em được miễn) */
  none: number;
  /** Số em được miễn môn này */
  exempt: number;
  /** Số em được tính = tổng em − miễn */
  total: number;
}

/** Đếm số em theo mức của một môn trong một kỳ. Em "Miễn" không tính vào thống kê. */
export function subjectLevelCounts(config: AssessmentConfig, studentIds: readonly string[], idx: ResultIndex, subjectId: string, periodId: string): LevelCounts {
  const counts: Record<string, number> = Object.fromEntries(config.subjectLevels.map((l) => [l.code, 0]));
  let exempt = 0;
  let rated = 0;
  for (const id of studentIds) {
    if (idx.isExempt(id, subjectId)) {
      exempt++;
      continue;
    }
    const level = idx.subject(id, periodId, subjectId)?.level;
    if (level !== undefined && level in counts) {
      counts[level]++;
      rated++;
    }
  }
  const total = studentIds.length - exempt;
  return { counts, none: total - rated, exempt, total };
}

export interface ItemCounts {
  item: string;
  counts: Record<string, number>;
  none: number;
}

/** Đếm theo mức cho từng phẩm chất / năng lực. */
export function qualityCounts(config: AssessmentConfig, items: readonly string[], kind: "qualities" | "competencies", studentIds: readonly string[], idx: ResultIndex, periodId: string): ItemCounts[] {
  return items.map((item) => {
    const counts: Record<string, number> = Object.fromEntries(config.qualityLevels.map((l) => [l.code, 0]));
    let rated = 0;
    for (const id of studentIds) {
      const code = idx.get(id, periodId)?.[kind][item];
      if (code !== undefined && code in counts) {
        counts[code]++;
        rated++;
      }
    }
    return { item, counts, none: studentIds.length - rated };
  });
}

export interface CompletionCounts {
  yes: number;
  no: number;
  none: number;
}

export function completionCounts(config: AssessmentConfig, studentIds: readonly string[], idx: ResultIndex): CompletionCounts {
  const out: CompletionCounts = { yes: 0, no: 0, none: 0 };
  for (const id of studentIds) {
    const c = idx.get(id, config.completion.periodId)?.completion;
    if (c === "yes") out.yes++;
    else if (c === "no") out.no++;
    else out.none++;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Việc cần bổ sung
// ---------------------------------------------------------------------------

export interface MissingReport {
  /** Em chưa có mức đạt */
  missingLevel: string[];
  /** Em chưa có điểm KTĐK (chỉ khi kỳ/môn có KTĐK) */
  missingScore: string[];
  /** Hợp của hai danh sách (không trùng) */
  all: string[];
}

/** Ô còn thiếu của một môn/kỳ. Em "Miễn" không bị tính thiếu. Chỉ xét loại cảnh báo có trong cấu hình. */
export function missingForSubject(config: AssessmentConfig, studentIds: readonly string[], idx: ResultIndex, subjectId: string, periodId: string): MissingReport {
  const wantLevel = config.warnings.some((w) => w.type === "missingLevel");
  const wantScore = config.warnings.some((w) => w.type === "missingTestScore") && subjectHasTest(config, subjectId, periodId);
  const missingLevel: string[] = [];
  const missingScore: string[] = [];
  const all = new Set<string>();
  for (const id of studentIds) {
    if (idx.isExempt(id, subjectId)) continue;
    const cell = idx.subject(id, periodId, subjectId);
    if (wantLevel && cell?.level === undefined) {
      missingLevel.push(id);
      all.add(id);
    }
    if (wantScore && cell?.score === undefined) {
      missingScore.push(id);
      all.add(id);
    }
  }
  return { missingLevel, missingScore, all: studentIds.filter((id) => all.has(id)) };
}

/** Kỳ/môn này đã có em nào được ghi gì chưa (để hiện trạng thái trống thay vì báo thiếu cả lớp). */
export function subjectPeriodHasData(idx: ResultIndex, studentIds: readonly string[], subjectId: string, periodId: string): boolean {
  return studentIds.some((id) => {
    const c = idx.subject(id, periodId, subjectId);
    return c !== undefined && (c.level !== undefined || c.score !== undefined || c.comment !== undefined);
  });
}

/** Số ô phẩm chất/năng lực còn trống trong bảng (mỗi em × mỗi mục). */
export function emptyQualityCells(items: readonly string[], kind: "qualities" | "competencies", studentIds: readonly string[], idx: ResultIndex, periodId: string): number {
  let n = 0;
  for (const id of studentIds) for (const item of items) if (idx.get(id, periodId)?.[kind][item] === undefined) n++;
  return n;
}

// ---------------------------------------------------------------------------
// Kết quả của MỘT học sinh (Hồ sơ HS, báo cáo HS): chỉ so em với chính em
// ---------------------------------------------------------------------------

export interface StudentSubjectRow {
  subjectId: string;
  name: string;
  exempt: boolean;
  cells: { periodId: string; label: string; level?: string; score?: number; comment?: string }[];
}

export function studentSubjectRows(config: AssessmentConfig, studentId: string, idx: ResultIndex, periodIds?: readonly string[]): StudentSubjectRow[] {
  const periods = config.periods.filter((p) => !periodIds || periodIds.includes(p.id));
  return config.subjects.map((s) => ({
    subjectId: s.id,
    name: s.name,
    exempt: idx.isExempt(studentId, s.id),
    cells: periods.map((p) => {
      const c = idx.subject(studentId, p.id, s.id);
      return { periodId: p.id, label: p.label, level: c?.level, score: c?.score, comment: c?.comment };
    }),
  }));
}

/** Kỳ nào (trong danh sách) em có dữ liệu mới nhất. */
export function latestPeriodWithData(config: AssessmentConfig, studentId: string, idx: ResultIndex, periodIds?: readonly string[]): string | undefined {
  const ps = config.periods.filter((p) => !periodIds || periodIds.includes(p.id));
  return [...ps].reverse().find((p) => {
    const r = idx.get(studentId, p.id);
    return r && hasAnyContent(r);
  })?.id;
}

export function studentHasAnyResult(config: AssessmentConfig, studentId: string, idx: ResultIndex, periodIds?: readonly string[]): boolean {
  return latestPeriodWithData(config, studentId, idx, periodIds) !== undefined;
}

export const levelText = (config: AssessmentConfig, code: string | undefined, kind: "subject" | "quality" = "subject"): string => {
  if (code === undefined) return "";
  return (kind === "subject" ? config.subjectLevels : config.qualityLevels).find((l) => l.code === code)?.label ?? code;
};

/** Các kỳ theo khoảng báo cáo: HK1 → kỳ của học kỳ 1; HK2 → học kỳ 2; cả năm/tuỳ chọn → tất cả. */
export function periodIdsForRange(config: AssessmentConfig, kind: "hk1" | "hk2" | "year" | "custom"): string[] {
  if (kind === "hk1") return config.periods.filter((p) => p.semester === 1).map((p) => p.id);
  if (kind === "hk2") return config.periods.filter((p) => p.semester === 2).map((p) => p.id);
  return config.periods.map((p) => p.id);
}

// ---------------------------------------------------------------------------
// Tổng hợp cho Sổ chủ nhiệm: chỉ số lượng cả lớp
// ---------------------------------------------------------------------------

export interface ClassSummary {
  studentCount: number;
  /** Các kỳ có dữ liệu */
  periods: { id: string; label: string }[];
  subjects: { subjectId: string; name: string; byPeriod: Record<string, LevelCounts> }[];
  /** Kỳ mới nhất có dữ liệu phẩm chất/năng lực và số lượng theo mục */
  quality: { periodId: string; label: string; qualities: ItemCounts[]; competencies: ItemCounts[] } | null;
  completion: CompletionCounts | null;
}

export function summarizeClass(config: AssessmentConfig, students: readonly StudentRecord[], results: readonly ResultRecord[], exemptions: readonly ExemptionRecord[], classId: string, grade: number): ClassSummary {
  const ids = students.map((s) => s.id);
  const mine = results.filter((r) => r.classId === classId && ids.includes(r.studentId));
  const idx = indexResults(mine, exemptions.filter((e) => e.classId === classId));
  const withData = new Set(mine.filter(hasAnyContent).map((r) => r.periodId));
  const periods = config.periods.filter((p) => withData.has(p.id)).map((p) => ({ id: p.id, label: p.label }));
  const subjects = config.subjects
    .map((s) => ({
      subjectId: s.id,
      name: s.name,
      byPeriod: Object.fromEntries(periods.map((p) => [p.id, subjectLevelCounts(config, ids, idx, s.id, p.id)])),
    }))
    .filter((row) => periods.some((p) => subjectPeriodHasData(idx, ids, row.subjectId, p.id)));
  const qPeriod = [...config.periods].reverse().find((p) => mine.some((r) => r.periodId === p.id && (Object.keys(r.qualities).length > 0 || Object.keys(r.competencies).length > 0)));
  const quality = qPeriod
    ? {
        periodId: qPeriod.id,
        label: qPeriod.label,
        qualities: qualityCounts(config, config.qualities.items, "qualities", ids, idx, qPeriod.id),
        competencies: qualityCounts(config, allCompetencies(config), "competencies", ids, idx, qPeriod.id),
      }
    : null;
  const hasCompletion = config.completion.grade === grade && mine.some((r) => r.periodId === config.completion.periodId && r.completion !== undefined);
  return { studentCount: ids.length, periods, subjects, quality, completion: hasCompletion ? completionCounts(config, ids, idx) : null };
}

// ---------------------------------------------------------------------------
// Xuất CSV cho học bạ số
// ---------------------------------------------------------------------------

export const RESULTS_CSV_HEADER = ["Mã học sinh", "STT", "Họ và tên", "Lớp", "Năm học", "Nhóm đánh giá", "Nội dung", "Kỳ đánh giá", "Mức", "Tên mức", "Điểm KTĐK", "Miễn", "Đề chung của Sở", "Nhận xét / Ghi chú"];

export interface ResultsCsvInput {
  config: AssessmentConfig;
  className: string;
  schoolYear: string;
  /** Học sinh đang học, theo STT */
  students: readonly StudentRecord[];
  results: readonly ResultRecord[];
  exemptions: readonly ExemptionRecord[];
  commonExamKeys?: readonly string[];
  /** Chỉ xuất một môn (bỏ qua phẩm chất, năng lực, hoàn thành chương trình) */
  onlySubjectId?: string;
  /** Có xuất ô hoàn thành chương trình (lớp cuối cấp) */
  includeCompletion: boolean;
  /** Có xuất phẩm chất, năng lực (lớp chủ nhiệm) */
  includeQualities: boolean;
  /** Chỉ xuất các môn này (lớp bộ môn). Mặc định tất cả môn. */
  subjectIds?: readonly string[];
}

/** Các dòng CSV (có dòng tiêu đề): mỗi dòng = học sinh × nội dung × kỳ. Ô trống để trống, không tự điền. */
export function resultsCsvRows(input: ResultsCsvInput): string[][] {
  const { config } = input;
  const idx = indexResults(input.results, input.exemptions);
  const rows: string[][] = [RESULTS_CSV_HEADER];
  const students = [...input.students].sort((a, b) => a.order - b.order);
  const subjects = config.subjects.filter((s) => (input.onlySubjectId ? s.id === input.onlySubjectId : input.subjectIds ? input.subjectIds.includes(s.id) : true));
  for (const st of students) {
    const base = [st.code, String(st.order), fullNameOf(st), input.className, input.schoolYear];
    const push = (group: string, content: string, period: string, level: string, levelName: string, score: string, exempt: string, common: string, note: string) =>
      rows.push([...base, group, content, period, level, levelName, score, exempt, common, note].map(safeCell));
    for (const sub of subjects) {
      const exempt = idx.isExempt(st.id, sub.id);
      for (const p of config.periods) {
        const c = idx.subject(st.id, p.id, sub.id);
        const common = isCommonExam(config, input.commonExamKeys, sub.id, p.id) ? "Có" : "";
        if (exempt) {
          push("Môn học", sub.name, p.label, "", "", "", config.exemptLabel, common, c?.comment ?? "");
        } else {
          push("Môn học", sub.name, p.label, c?.level ?? "", levelText(config, c?.level), formatScore(c?.score), "", common, c?.comment ?? "");
        }
      }
    }
    if (!input.onlySubjectId && input.includeQualities) {
      for (const p of config.periods) {
        const r = idx.get(st.id, p.id);
        for (const item of config.qualities.items) push(config.qualities.label, item, p.label, r?.qualities[item] ?? "", levelText(config, r?.qualities[item], "quality"), "", "", "", "");
        for (const g of config.competencyGroups) {
          for (const item of g.items) push(g.label, item, p.label, r?.competencies[item] ?? "", levelText(config, r?.competencies[item], "quality"), "", "", "", "");
        }
      }
    }
    if (!input.onlySubjectId && input.includeCompletion) {
      const p = periodOf(config, config.completion.periodId);
      const r = idx.get(st.id, config.completion.periodId);
      const text = r?.completion === "yes" ? "Có" : r?.completion === "no" ? "Chưa" : "";
      push(config.completion.label, config.completion.label, p?.label ?? "", text, text, "", "", "", r?.completionNote ?? "");
    }
  }
  return rows;
}

export function resultsCsv(input: ResultsCsvInput): { csv: string; rowCount: number } {
  const rows = resultsCsvRows(input);
  return { csv: toCsv(rows), rowCount: rows.length - 1 };
}

/** Tên file: ket-qua-lop-5a-ca-lop-2026-12-23.csv hoặc ...-toan-... */
export function resultsFileName(className: string, scope: string, now: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  const slug = (t: string) =>
    t
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/gi, "d")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "lop";
  return `ket-qua-lop-${slug(className)}-${slug(scope)}-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.csv`;
}

