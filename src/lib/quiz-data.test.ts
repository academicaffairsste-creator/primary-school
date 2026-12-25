import { describe, expect, it } from "vitest";
import { ACTIVE_ASSESSMENT_CONFIG } from "@/config/assessment";
import { lessonsOfSubject } from "./curriculum";
import { gradeAnswers } from "./quiz-core";
import { examQuestions, lessonGroups, poolFor, QUESTIONS, questionsByIds } from "./quiz-bank";
import { EXAMS, EXAM_PERIOD_LABEL, getExam, listExams } from "./quiz-exams";

/** Câu đã biết có hai lựa chọn giống hệt nhau (đáp án vẫn duy nhất và đúng). Ghi ở dev-log để curriculum-analyst sửa nội dung; KHÔNG sửa trong code. */
const KNOWN_DUPLICATE_OPTIONS: string[] = [];

/** Vị trí (0–3) của đáp án đúng. */
const keyOf = (q: (typeof QUESTIONS)[number]) => "ABCD".indexOf(q.ans);

/** Tỉ lệ câu mà đáp án đúng là phương án dài nhất / ngắn nhất DUY NHẤT (đoán được mà không cần kiến thức). */
function lengthBias(qs: readonly (typeof QUESTIONS)[number][]) {
  let longest = 0;
  let shortest = 0;
  for (const q of qs) {
    const len = q.opt.map((o) => [...o].length);
    const key = len[keyOf(q)];
    const others = len.filter((_, i) => i !== keyOf(q));
    if (key > Math.max(...others)) longest++;
    if (key < Math.min(...others)) shortest++;
  }
  return { longest: longest / qs.length, shortest: shortest / qs.length };
}

describe("ngân hàng câu hỏi", () => {
  it("có 739 câu, id duy nhất", () => {
    expect(QUESTIONS).toHaveLength(739);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
  });
  it("mỗi câu có 4 lựa chọn khác nhau, ans thuộc A–D, có đề bài và giải thích", () => {
    for (const q of QUESTIONS) {
      expect(q.opt, q.id).toHaveLength(4);
      if (!KNOWN_DUPLICATE_OPTIONS.includes(q.id)) expect(new Set(q.opt).size, `${q.id} lựa chọn trùng`).toBe(4);
      expect(["A", "B", "C", "D"], q.id).toContain(q.ans);
      expect(q.q.trim().length, q.id).toBeGreaterThan(5);
      expect(q.exp.trim().length, q.id).toBeGreaterThan(5);
      expect(["NB", "TH", "VD"], q.id).toContain(q.lv);
      expect(["toan", "tieng-viet", "mi-thuat"], q.id).toContain(q.sub);
    }
  });
  it("câu trùng lựa chọn đã biết vẫn có đúng một đáp án đúng (đáp án không nằm trong cặp trùng)", () => {
    for (const id of KNOWN_DUPLICATE_OPTIONS) {
      const q = QUESTIONS.find((x) => x.id === id)!;
      const text = q.opt["ABCD".indexOf(q.ans)];
      expect(q.opt.filter((o) => o === text)).toHaveLength(1);
    }
  });
  it("mọi lesson tồn tại trong curriculum của đúng môn", () => {
    for (const q of QUESTIONS) expect(lessonsOfSubject(q.sub).some((l) => l.id === q.lesson), `${q.id} → ${q.lesson}`).toBe(true);
  });
  it("mọi bài/hoạt động trong curriculum đều có câu hỏi", () => {
    for (const sub of ["toan", "tieng-viet", "mi-thuat"]) {
      const have = new Set(QUESTIONS.filter((q) => q.sub === sub).map((q) => q.lesson));
      for (const l of lessonsOfSubject(sub)) expect(have.has(l.id), l.id).toBe(true);
    }
    expect(lessonGroups("toan").reduce((n, g) => n + g.lessons.length, 0)).toBe(lessonsOfSubject("toan").length);
  });
  it("phân bố đáp án không lệch (mỗi đáp án 20–30% toàn bộ và trong từng môn)", () => {
    const check = (qs: typeof QUESTIONS, label: string) => {
      for (const c of ["A", "B", "C", "D"]) {
        const share = qs.filter((q) => q.ans === c).length / qs.length;
        expect(share, `${label} ${c}`).toBeGreaterThan(0.2);
        expect(share, `${label} ${c}`).toBeLessThan(0.3);
      }
    };
    check(QUESTIONS, "tất cả");
    for (const sub of ["toan", "tieng-viet", "mi-thuat"]) check(poolFor(sub, []), sub);
  });
  it("không đoán được đáp án nhờ độ dài: mỗi môn tối đa 35% câu có đáp án dài nhất (hoặc ngắn nhất)", () => {
    for (const sub of ["toan", "tieng-viet", "mi-thuat"]) {
      const { longest, shortest } = lengthBias(poolFor(sub, []));
      expect(longest, `${sub} dài nhất`).toBeLessThanOrEqual(0.35);
      expect(shortest, `${sub} ngắn nhất`).toBeLessThanOrEqual(0.35);
    }
  });
  it("giải thích không gọi đáp án theo chữ cái (sẽ sai khi đổi thứ tự phương án)", () => {
    const re = /(?<!\p{L})(?:[Cc]âu|[Đđ]áp án|[Pp]hương án|[Dd]ẫn chứng|[Ll]ựa chọn|[Ýý]) [ABCD](?!\p{L})/u;
    for (const q of QUESTIONS) expect(q.exp, q.id).not.toMatch(re);
  });
  it("Toán dạng 'a + b = ?': tự tính lại đáp án nếu đọc được", () => {
    const re = /^(?:Tính|Kết quả của phép tính|Giá trị của)?[^0-9]*?(\d+(?:[.,]\d+)?)\s*([+\-×x:*])\s*(\d+(?:[.,]\d+)?)\s*(?:=\s*\?)?[^0-9=]*[?:]?\s*$/i;
    const num = (s: string) => Number(s.replace(",", "."));
    const norm = (s: string) => Number(s.replace(/\s/g, "").replace(",", "."));
    let checked = 0;
    const bad: string[] = [];
    for (const q of QUESTIONS.filter((x) => x.sub === "toan")) {
      const m = re.exec(q.q.replace(/\s+/g, " ").trim());
      if (!m) continue;
      const a = num(m[1]);
      const b = num(m[3]);
      const op = m[2];
      const expected = op === "+" ? a + b : op === "-" ? a - b : op === ":" ? a / b : a * b;
      const given = norm(q.opt["ABCD".indexOf(q.ans)]);
      if (!Number.isFinite(given)) continue;
      checked++;
      if (Math.abs(given - expected) > 1e-9) bad.push(`${q.id}: ${q.q} → ${q.opt["ABCD".indexOf(q.ans)]}, tính ra ${expected}`);
    }
    expect(bad).toEqual([]);
    console.log(`Đã tự tính lại ${checked} câu Toán dạng phép tính đơn giản`);
  });
});

describe("đề thi thử", () => {
  it("24 đề, id duy nhất, kỳ hợp lệ, khớp cấu hình đánh giá", () => {
    expect(EXAMS).toHaveLength(24);
    expect(new Set(EXAMS.map((e) => e.id)).size).toBe(24);
    const periods = new Set(ACTIVE_ASSESSMENT_CONFIG.periods.map((p) => p.id));
    for (const e of EXAMS) {
      expect(periods.has(e.periodId), e.id).toBe(true);
      expect(EXAM_PERIOD_LABEL[e.periodId]).toBeTruthy();
    }
  });
  it("mọi questionIds tồn tại, không lặp trong một đề, khớp totalQuestions và môn", () => {
    const ids = new Set(QUESTIONS.map((q) => q.id));
    for (const e of EXAMS) {
      expect(e.questionIds.length, e.id).toBe(e.totalQuestions);
      expect(new Set(e.questionIds).size, `${e.id} có câu lặp`).toBe(e.questionIds.length);
      for (const id of e.questionIds) expect(ids.has(id), `${e.id} → ${id}`).toBe(true);
      expect(examQuestions(e.id).every((q) => q.sub === e.subject), e.id).toBe(true);
      expect(questionsByIds(e.questionIds)).toHaveLength(e.totalQuestions);
    }
  });
  it("không đề nào đoán được nhờ độ dài: tối đa 40% câu có đáp án dài nhất (hoặc ngắn nhất)", () => {
    for (const e of EXAMS) {
      const { longest, shortest } = lengthBias(examQuestions(e.id));
      expect(longest, `${e.id} dài nhất`).toBeLessThanOrEqual(0.4);
      expect(shortest, `${e.id} ngắn nhất`).toBeLessThanOrEqual(0.4);
    }
  });
  it("trong một đề: không trùng lời đề, levelCounts khớp, không quá 3 đáp án giống nhau liên tiếp", () => {
    for (const e of EXAMS) {
      const qs = examQuestions(e.id);
      expect(new Set(qs.map((q) => q.q)).size, `${e.id} trùng lời đề`).toBe(qs.length);
      for (const [lv, n] of Object.entries(e.levelCounts)) expect(qs.filter((q) => q.lv === lv).length, `${e.id} ${lv}`).toBe(n);
      expect(qs.map((q) => q.ans).join(""), e.id).not.toMatch(/(.)\1{3}/);
    }
  });
  it("practiceOnly đúng với môn không có KTĐK (Mĩ thuật)", () => {
    for (const e of EXAMS) {
      const noTest = (ACTIVE_ASSESSMENT_CONFIG.subjects.find((s) => s.id === e.subject)?.tests.length ?? 0) === 0;
      expect(e.practiceOnly, e.id).toBe(noTest);
    }
  });
  it("lọc theo môn và kỳ; chấm một đề bằng đáp án đúng ra mười điểm", () => {
    expect(listExams({ subject: "toan" })).toHaveLength(8);
    expect(listExams({ periodId: "gk1" })).toHaveLength(6);
    expect(listExams({ subject: "mi-thuat", periodId: "cn" })).toHaveLength(2);
    const e = getExam("toan-gk1-a")!;
    const qs = examQuestions(e.id);
    const all = Object.fromEntries(qs.map((q) => [q.id, q.ans]));
    expect(gradeAnswers(qs, all).correct).toBe(qs.length);
  });
});
