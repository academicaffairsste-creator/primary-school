import { describe, expect, it } from "vitest";
import { gameQuestions, teamOfTurn, teamScores } from "./class-game";
import { seededRng, type QuizQuestion } from "./quiz-core";

const q = (n: number, ans: QuizQuestion["ans"] = "A"): QuizQuestion => ({ id: `q${n}`, sub: "toan", lesson: `l${n % 3}`, lv: "1", q: `Câu ${n}`, opt: ["1", "2", "3", "4"], ans, exp: "" });
const pool = Array.from({ length: 11 }, (_, i) => q(i));

describe("trò chơi lớp học", () => {
  it("chia đội thì mỗi đội được số câu bằng nhau", () => {
    expect(gameQuestions(pool, 24, 1, seededRng(1))).toHaveLength(11);
    expect(gameQuestions(pool, 24, 2, seededRng(1))).toHaveLength(10);
    expect(gameQuestions(pool, 24, 4, seededRng(1))).toHaveLength(8);
    expect(gameQuestions(pool, 6, 3, seededRng(1))).toHaveLength(6);
  });

  it("ít câu hơn số đội thì vẫn chơi được", () => {
    expect(gameQuestions(pool.slice(0, 2), 12, 4, seededRng(1))).toHaveLength(2);
  });

  it("lượt xoay vòng và điểm chỉ cộng khi đúng", () => {
    expect([0, 1, 2, 3].map((i) => teamOfTurn(i, 2))).toEqual([0, 1, 0, 1]);
    expect(teamOfTurn(5, 1)).toBe(0);
    const four = [q(0), q(1, "B"), q(2, "C"), q(3)];
    expect(teamScores(four, ["A", "A", "C", null], 2)).toEqual([2, 0]);
    expect(teamScores(four, ["A", "B"], 1)).toEqual([2]);
  });
});
