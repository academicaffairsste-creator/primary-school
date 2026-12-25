import { describe, expect, it } from "vitest";
import { clampElapsed, computeQuizStats, draftKey, formatClock, gradeAnswers, MASKED_TEXT, MAX_ELAPSED_SECONDS, orderByPool, parseDraft, percentOf, pickQuestions, replacementFor, scoreFrom, seededRng, summarizeAttempt, visibleResult, type QuizQuestion } from "./quiz-core";

const mk = (id: string, lesson: string, ans: "A" | "B" | "C" | "D" = "A", lv = "NB"): QuizQuestion => ({ id, sub: "toan", lesson, lv, q: id, opt: ["a", "b", "c", "d"], ans, exp: "x" });
const POOL = [mk("l1-q1", "l1"), mk("l1-q2", "l1", "B"), mk("l1-q3", "l1", "C", "TH"), mk("l2-q1", "l2"), mk("l2-q2", "l2", "D"), mk("l3-q1", "l3")];

describe("chấm điểm", () => {
  it("đủ đúng / sai / bỏ trống", () => {
    const g = gradeAnswers(POOL.slice(0, 4), { "l1-q1": "A", "l1-q2": "A", "l1-q3": undefined });
    expect(g).toMatchObject({ total: 4, correct: 1, wrong: 1, blank: 2 });
    expect(g.items.map((i) => i.correct)).toEqual([true, false, false, false]);
  });
  it("lựa chọn lạ coi như bỏ trống", () => {
    const g = gradeAnswers([POOL[0]], { "l1-q1": "Z" });
    expect(g).toMatchObject({ correct: 0, blank: 1, wrong: 0 });
  });
  it("tất cả đúng và tất cả bỏ trống", () => {
    const qs = POOL.slice(0, 3);
    expect(gradeAnswers(qs, { "l1-q1": "A", "l1-q2": "B", "l1-q3": "C" }).correct).toBe(3);
    expect(gradeAnswers(qs, {})).toMatchObject({ correct: 0, blank: 3 });
  });
});

describe("quy điểm 0–10", () => {
  it("làm tròn thường (mặc định): 0,5 lên", () => {
    expect(scoreFrom(10, 10)).toBe(10);
    expect(scoreFrom(0, 10)).toBe(0);
    expect(scoreFrom(7, 25, "nearest")).toBe(3); // 2,8
    expect(scoreFrom(1, 20, "nearest")).toBe(1); // 0,5 → 1
    expect(scoreFrom(5, 25, "nearest")).toBe(2); // 2,0
    expect(scoreFrom(13, 25, "nearest")).toBe(5); // 5,2
    expect(scoreFrom(14, 25, "nearest")).toBe(6); // 5,6
  });
  it("quy tắc đổi được: lên / xuống", () => {
    expect(scoreFrom(7, 25, "up")).toBe(3);
    expect(scoreFrom(7, 25, "down")).toBe(2);
    expect(scoreFrom(5, 25, "up")).toBe(2);
    expect(scoreFrom(24, 25, "down")).toBe(9);
  });
  it("luôn là số nguyên trong 0–10, tổng bằng 0 thì 0", () => {
    for (const total of [1, 3, 7, 20, 25]) for (let c = 0; c <= total; c++) for (const r of ["nearest", "up", "down"] as const) {
      const s = scoreFrom(c, total, r);
      expect(Number.isInteger(s) && s >= 0 && s <= 10).toBe(true);
    }
    expect(scoreFrom(3, 0)).toBe(0);
    expect(scoreFrom(30, 25)).toBe(10);
  });
  it("practiceOnly: có tỉ lệ đúng, không có điểm", () => {
    const s = summarizeAttempt({ correct: 15, total: 20 }, true);
    expect(s.score).toBeNull();
    expect(s.percent).toBe(75);
    expect(s.scoreText).toContain("75%");
    expect(s.scoreText).not.toMatch(/Điểm \d/);
    const t = summarizeAttempt({ correct: 8, total: 10 }, false);
    expect(t.score).toBe(8);
    expect(t.countText).toBe("8/10 câu đúng");
  });
  it("percentOf", () => {
    expect(percentOf(1, 3)).toBe(33);
    expect(percentOf(0, 0)).toBe(0);
  });
});

describe("che kết quả", () => {
  it("khi che chỉ còn •••, không lộ điểm hay số câu", () => {
    const sum = summarizeAttempt({ correct: 7, total: 10 }, false);
    expect(visibleResult(sum, true)).toBe(MASKED_TEXT);
    expect(visibleResult(sum, true)).not.toMatch(/\d/);
    expect(visibleResult(sum, false)).toBe("7/10 câu đúng · điểm 7");
    expect(visibleResult(summarizeAttempt({ correct: 3, total: 4 }, true), false)).toBe("3/4 câu đúng · 75%");
  });
});

describe("chọn và thay câu", () => {
  it("đủ số câu, không trùng, rải đều giữa các bài, giữ thứ tự của pool", () => {
    const r = pickQuestions(POOL, 3, { rng: seededRng(1) });
    expect(r).toHaveLength(3);
    expect(new Set(r.map((q) => q.id)).size).toBe(3);
    expect(new Set(r.map((q) => q.lesson)).size).toBe(3);
    const idx = r.map((q) => POOL.indexOf(q));
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });
  it("ít câu hơn yêu cầu thì lấy hết; loại câu trong exclude; yêu cầu 0", () => {
    expect(pickQuestions(POOL, 99)).toHaveLength(POOL.length);
    expect(pickQuestions(POOL, 6, { exclude: new Set(["l1-q1"]) }).map((q) => q.id)).not.toContain("l1-q1");
    expect(pickQuestions(POOL, 0)).toEqual([]);
  });
  it("cùng hạt giống cho cùng kết quả", () => {
    expect(pickQuestions(POOL, 4, { rng: seededRng(7) }).map((q) => q.id)).toEqual(pickQuestions(POOL, 4, { rng: seededRng(7) }).map((q) => q.id));
  });
  it("thay câu: ưu tiên cùng bài + cùng mức, không trùng câu đang có", () => {
    const current = ["l1-q1", "l2-q1"];
    const r = replacementFor(POOL, current, "l1-q1", seededRng(3));
    expect(r?.lesson).toBe("l1");
    expect(current).not.toContain(r?.id);
    expect(r?.id).not.toBe("l1-q1");
  });
  it("thay câu: hết câu → null", () => {
    expect(replacementFor(POOL, POOL.map((q) => q.id), "l1-q1")).toBeNull();
  });
  it("orderByPool", () => {
    expect(orderByPool(["l3-q1", "l1-q2", "zzz"], POOL)).toEqual(["l1-q2", "l3-q1", "zzz"]);
  });
});

describe("thống kê theo câu (không xếp hạng)", () => {
  const qs = POOL.slice(0, 3); // đáp án A, B, C
  const at = (studentId: string, answers: Record<string, "A" | "B" | "C" | "D">) => ({ studentId, answers });
  it("tỉ lệ đúng từng câu, em chưa làm, gợi ý ôn", () => {
    const st = computeQuizStats(qs, [at("s1", { "l1-q1": "A", "l1-q2": "A", "l1-q3": "C" }), at("s2", { "l1-q1": "A", "l1-q2": "C" })], ["s1", "s2", "s3"]);
    expect(st.attempted).toBe(2);
    expect(st.notDoneIds).toEqual(["s3"]);
    expect(st.perQuestion[0]).toMatchObject({ correctCount: 2, correctPercent: 100, needsReview: false });
    expect(st.perQuestion[1]).toMatchObject({ correctCount: 0, correctPercent: 0, needsReview: true });
    expect(st.perQuestion[1].chosen).toMatchObject({ A: 1, C: 1 });
    expect(st.perQuestion[2]).toMatchObject({ correctCount: 1, blankCount: 1 });
    expect(st.reviewIds).toEqual(["l1-q2", "l1-q3"].filter((id) => st.perQuestion.find((p) => p.id === id)?.needsReview));
  });
  it("bài làm của em không còn trong lớp bị bỏ qua; chưa ai làm thì null", () => {
    const st = computeQuizStats(qs, [at("gone", { "l1-q1": "A" })], ["s1"]);
    expect(st.attempted).toBe(0);
    expect(st.perQuestion[0].correctPercent).toBeNull();
    expect(st.reviewIds).toEqual([]);
  });
  it("chỉ 1 em làm sai thì chưa gợi ý ôn (cần ít nhất 2 em)", () => {
    const st = computeQuizStats(qs, [at("s1", { "l1-q1": "B" })], ["s1"]);
    expect(st.perQuestion[0].needsReview).toBe(false);
  });
});

describe("lưu tạm bài đang làm", () => {
  const ids = new Set(["a", "b", "c"]);
  it("đọc lại đúng, bỏ mã câu lạ và đáp án lạ", () => {
    expect(parseDraft(JSON.stringify({ answers: {}, elapsedSeconds: 9_999_999, index: 0, timerOn: true }), ids)).toMatchObject({ elapsedSeconds: MAX_ELAPSED_SECONDS, timerOn: true });
    expect([-3598, 691202, 12.7, Number.NaN].map(clampElapsed)).toEqual([0, MAX_ELAPSED_SECONDS, 12, 0]);
    const raw = JSON.stringify({ answers: { a: "B", x: "A", b: "Q" }, elapsedSeconds: 12.7, remainingSeconds: 300, index: 9 });
    expect(parseDraft(raw, ids)).toEqual({ answers: { a: "B" }, elapsedSeconds: 12, remainingSeconds: 300, index: 2 });
  });
  it("dữ liệu hỏng → null", () => {
    expect(parseDraft(null, ids)).toBeNull();
    expect(parseDraft("{không phải json", ids)).toBeNull();
    expect(parseDraft("123", ids)).toBeNull();
  });
  it("khoá và đồng hồ", () => {
    expect(draftKey("gb-1", "5a-001")).toContain("gb-1_5a-001");
    expect(formatClock(125)).toBe("02:05");
    expect(formatClock(-3)).toBe("00:00");
  });
});
