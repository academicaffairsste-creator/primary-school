/**
 * Logic thuần của trắc nghiệm: chấm điểm, quy điểm, chọn/thay câu, thống kê theo câu, ẩn kết quả.
 * Không đọc IndexedDB, không import dữ liệu ngân hàng (để nhẹ và test được).
 * Không có thứ hạng, không so sánh em với em (TT27).
 */
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { QUIZ, type RoundingRule } from "@/config/quiz";
import type { QuizAttemptRecord, QuizChoice } from "./db/types";

export const CHOICES: readonly QuizChoice[] = ["A", "B", "C", "D"];

export interface QuizQuestion {
  id: string;
  sub: string;
  lesson: string;
  lv: string;
  q: string;
  opt: string[];
  ans: QuizChoice;
  exp: string;
  src?: { book: string; page: number };
}

export const isChoice = (v: unknown): v is QuizChoice => v === "A" || v === "B" || v === "C" || v === "D";

// ---------------------------------------------------------------------------
// Chấm điểm
// ---------------------------------------------------------------------------

export interface GradedItem {
  id: string;
  chosen: QuizChoice | null;
  correct: boolean;
}

export interface GradeResult {
  total: number;
  correct: number;
  wrong: number;
  blank: number;
  items: GradedItem[];
}

/** Chấm một bài làm. Câu bỏ trống tính là chưa đúng. Lựa chọn không hợp lệ coi như bỏ trống. */
export function gradeAnswers(questions: readonly QuizQuestion[], answers: Readonly<Record<string, unknown>>): GradeResult {
  const items: GradedItem[] = questions.map((q) => {
    const raw = answers[q.id];
    const chosen = isChoice(raw) ? raw : null;
    return { id: q.id, chosen, correct: chosen !== null && chosen === q.ans };
  });
  const correct = items.filter((i) => i.correct).length;
  const blank = items.filter((i) => i.chosen === null).length;
  return { total: questions.length, correct, wrong: items.length - correct - blank, blank, items };
}

/** Điểm nguyên theo thang của cấu hình đánh giá (mặc định 0–10) = đúng / tổng × max. Tính bằng số nguyên để không sai số. */
export function scoreFrom(correct: number, total: number, rule: RoundingRule = QUIZ.scoring.rounding, max: number = ACTIVE_ASSESSMENT_CONFIG.score.max): number {
  if (!Number.isFinite(correct) || !Number.isFinite(total) || total <= 0) return 0;
  const c = Math.min(Math.max(Math.trunc(correct), 0), Math.trunc(total));
  const t = Math.trunc(total);
  const num = c * max;
  switch (rule) {
    case "up":
      return Math.ceil(num / t);
    case "down":
      return Math.floor(num / t);
    default:
      return Math.floor((2 * num + t) / (2 * t));
  }
}

/** Tỉ lệ đúng làm tròn phần trăm (0–100). */
export function percentOf(correct: number, total: number): number {
  return total > 0 ? Math.round((Math.min(Math.max(correct, 0), total) / total) * 100) : 0;
}

export interface AttemptSummary {
  correct: number;
  total: number;
  percent: number;
  /** Có điểm khi KHÔNG phải bài chỉ luyện tập */
  score: number | null;
  /** "7/10 câu đúng" */
  countText: string;
  /** "Điểm 7" hoặc "70% câu đúng (luyện tập, không quy ra điểm)" */
  scoreText: string;
}

export function summarizeAttempt(a: Pick<QuizAttemptRecord, "correct" | "total">, practiceOnly: boolean, rule: RoundingRule = QUIZ.scoring.rounding): AttemptSummary {
  const percent = percentOf(a.correct, a.total);
  const score = practiceOnly ? null : scoreFrom(a.correct, a.total, rule);
  return {
    correct: a.correct,
    total: a.total,
    percent,
    score,
    countText: `${a.correct}/${a.total} câu đúng`,
    scoreText: score === null ? `${percent}% câu đúng (luyện tập, không quy ra điểm)` : `Điểm ${score}`,
  };
}

/** Chữ thay cho mọi con số/đúng–sai khi đang "Che kết quả". */
export const MASKED_TEXT = "•••";

/** Chữ kết quả để hiện cho một bài làm: khi "Che kết quả" thì chỉ "•••" (không điểm, không số câu đúng, không phần trăm). */
export function visibleResult(sum: AttemptSummary, masked: boolean): string {
  if (masked) return MASKED_TEXT;
  return sum.score !== null ? `${sum.countText} · điểm ${sum.score}` : `${sum.countText} · ${sum.percent}%`;
}

// ---------------------------------------------------------------------------
// Chọn / thay câu
// ---------------------------------------------------------------------------

/** Bộ sinh số ngẫu nhiên có hạt giống (mulberry32), để test ổn định. */
export function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(arr: readonly T[], rng: () => number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Chọn `count` câu từ `pool`, rải đều giữa các bài (vòng tròn), không trùng, không lấy câu trong `exclude`.
 * Kết quả giữ thứ tự của `pool` (bài trước, câu số nhỏ trước). Ít câu hơn `count` thì lấy hết.
 */
export function pickQuestions(pool: readonly QuizQuestion[], count: number, opts: { exclude?: ReadonlySet<string>; rng?: () => number } = {}): QuizQuestion[] {
  const rng = opts.rng ?? Math.random;
  const want = Math.max(0, Math.trunc(count));
  const byLesson = new Map<string, QuizQuestion[]>();
  for (const q of pool) {
    if (opts.exclude?.has(q.id)) continue;
    const list = byLesson.get(q.lesson) ?? [];
    list.push(q);
    byLesson.set(q.lesson, list);
  }
  const queues = shuffled([...byLesson.values()].map((l) => shuffled(l, rng)), rng);
  const chosen = new Set<string>();
  while (chosen.size < want && queues.some((q) => q.length > 0)) {
    for (const q of queues) {
      const next = q.shift();
      if (next) chosen.add(next.id);
      if (chosen.size >= want) break;
    }
  }
  return pool.filter((q) => chosen.has(q.id));
}

/** Câu thay thế cho `removeId`: ưu tiên cùng bài và cùng mức, rồi cùng bài, rồi bất kỳ trong `pool`; không trùng câu đang có. Hết câu → null. */
export function replacementFor(pool: readonly QuizQuestion[], currentIds: readonly string[], removeId: string, rng: () => number = Math.random): QuizQuestion | null {
  const removed = pool.find((q) => q.id === removeId);
  const taken = new Set(currentIds);
  const free = pool.filter((q) => !taken.has(q.id));
  if (free.length === 0) return null;
  const tiers = [
    free.filter((q) => removed && q.lesson === removed.lesson && q.lv === removed.lv),
    free.filter((q) => removed && q.lesson === removed.lesson),
    free,
  ];
  const tier = tiers.find((t) => t.length > 0) ?? free;
  return tier[Math.floor(rng() * tier.length)] ?? null;
}

/** Sắp danh sách mã câu theo thứ tự của `pool` (bài, rồi số câu); mã lạ xếp cuối giữ nguyên thứ tự. */
export function orderByPool(ids: readonly string[], pool: readonly QuizQuestion[]): string[] {
  const rank = new Map(pool.map((q, i) => [q.id, i]));
  return [...ids].sort((a, b) => (rank.get(a) ?? Infinity) - (rank.get(b) ?? Infinity));
}

// ---------------------------------------------------------------------------
// Thống kê cho giáo viên (theo câu hỏi, không xếp hạng)
// ---------------------------------------------------------------------------

export interface QuestionStat {
  id: string;
  /** Số em đã nộp bài (có câu này) */
  attempts: number;
  correctCount: number;
  /** Số em chọn từng đáp án */
  chosen: Record<QuizChoice, number>;
  blankCount: number;
  /** 0–100; null nếu chưa em nào làm */
  correctPercent: number | null;
  /** Gợi ý ôn: nhiều em sai (theo QUIZ.review) */
  needsReview: boolean;
}

export interface QuizStats {
  attempted: number;
  /** Mã học sinh đã nộp */
  doneIds: string[];
  /** Mã học sinh chưa làm (theo thứ tự `studentIds`) */
  notDoneIds: string[];
  perQuestion: QuestionStat[];
  reviewIds: string[];
}

export function computeQuizStats(questions: readonly QuizQuestion[], attempts: readonly Pick<QuizAttemptRecord, "studentId" | "answers">[], studentIds: readonly string[]): QuizStats {
  const roster = new Set(studentIds);
  const valid = attempts.filter((a) => roster.has(a.studentId));
  const doneIds = [...new Set(valid.map((a) => a.studentId))];
  const done = new Set(doneIds);
  const perQuestion: QuestionStat[] = questions.map((q) => {
    const chosen: Record<QuizChoice, number> = { A: 0, B: 0, C: 0, D: 0 };
    let blankCount = 0;
    for (const a of valid) {
      const raw = (a.answers as Record<string, unknown>)[q.id];
      if (isChoice(raw)) chosen[raw]++;
      else blankCount++;
    }
    const n = valid.length;
    const correctCount = chosen[q.ans];
    const wrongShare = n > 0 ? (n - correctCount) / n : 0;
    return {
      id: q.id,
      attempts: n,
      correctCount,
      chosen,
      blankCount,
      correctPercent: n > 0 ? Math.round((correctCount / n) * 100) : null,
      needsReview: n >= QUIZ.review.minAnswered && wrongShare >= QUIZ.review.wrongShare,
    };
  });
  return {
    attempted: done.size,
    doneIds,
    notDoneIds: studentIds.filter((id) => !done.has(id)),
    perQuestion,
    reviewIds: perQuestion.filter((s) => s.needsReview).map((s) => s.id),
  };
}

// ---------------------------------------------------------------------------
// Lưu tạm bài đang làm
// ---------------------------------------------------------------------------

/** Thời gian làm bài tối đa được lưu (7 ngày). File sao lưu cũng chỉ nhận khoảng này. */
export const MAX_ELAPSED_SECONDS = 86400 * 7;

/** Đưa số giây về 0..7 ngày: bài để dở lâu hoặc đồng hồ máy bị chỉnh lùi không được sinh ra số lạ. */
export function clampElapsed(seconds: number): number {
  if (!Number.isFinite(seconds)) return 0;
  return Math.min(Math.max(Math.floor(seconds), 0), MAX_ELAPSED_SECONDS);
}

export interface QuizDraft {
  answers: Record<string, QuizChoice>;
  /** Số giây còn lại của đồng hồ (nếu bật) */
  remainingSeconds?: number;
  /** Số giây đã làm */
  elapsedSeconds: number;
  index: number;
  /** Đang hiện đồng hồ hay không */
  timerOn?: boolean;
}

export function draftKey(assignmentId: string, studentId: string): string {
  return `${QUIZ.draftKeyPrefix}${assignmentId}_${studentId}`;
}

/** Đọc bản lưu tạm; bản hỏng hoặc có đáp án lạ thì bỏ phần lạ. Mã câu không thuộc đề bị loại. */
export function parseDraft(raw: string | null, validIds: ReadonlySet<string>): QuizDraft | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Record<string, unknown>;
    if (typeof o !== "object" || o === null) return null;
    const answers: Record<string, QuizChoice> = {};
    if (typeof o.answers === "object" && o.answers !== null) {
      for (const [k, v] of Object.entries(o.answers as Record<string, unknown>)) if (validIds.has(k) && isChoice(v)) answers[k] = v;
    }
    const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : undefined);
    return { answers, remainingSeconds: num(o.remainingSeconds), elapsedSeconds: clampElapsed(num(o.elapsedSeconds) ?? 0), index: Math.min(num(o.index) ?? 0, Math.max(validIds.size - 1, 0)), ...(typeof o.timerOn === "boolean" ? { timerOn: o.timerOn } : {}) };
  } catch {
    return null;
  }
}

/** "12:05" từ số giây. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}
