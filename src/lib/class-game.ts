/**
 * Trò chơi "Đố vui cả lớp": phần tính toán thuần (không lưu gì, không chấm cá nhân).
 * Chỉ tính điểm theo ĐỘI, không xếp hạng học sinh (Điều lệ trường, TT15/2026).
 */
import { pickQuestions, type QuizQuestion } from "./quiz-core";
import type { QuizChoice } from "./db/types";

export const GAME_TEAMS = ["Đội Rùa Biển", "Đội Đom Đóm", "Đội Cá Heo", "Đội Sao Biển"] as const;

/** 12 và 24 chia hết cho 2, 3, 4 đội nên đội nào cũng được số lượt như nhau. */
export const GAME_COUNTS = [6, 12, 24] as const;

/** Chọn câu cho một ván. Có đội thì cắt bớt để mỗi đội được số câu bằng nhau. */
export function gameQuestions(pool: readonly QuizQuestion[], count: number, teams: number, rng: () => number = Math.random): QuizQuestion[] {
  const chosen = pickQuestions(pool, count, { rng });
  if (teams < 2 || chosen.length < teams) return chosen;
  return chosen.slice(0, chosen.length - (chosen.length % teams));
}

/** Đội đến lượt ở câu thứ `index` (chơi cả lớp thì luôn là 0). */
export const teamOfTurn = (index: number, teams: number): number => (teams < 2 ? 0 : index % teams);

/** Điểm từng đội = số câu đúng trong lượt của đội đó. `picks[i]` là đáp án đã chọn cho câu i. */
export function teamScores(questions: readonly QuizQuestion[], picks: readonly (QuizChoice | null | undefined)[], teams: number): number[] {
  const scores = Array<number>(Math.max(1, teams)).fill(0);
  questions.forEach((q, i) => {
    if (picks[i] === q.ans) scores[teamOfTurn(i, teams)]++;
  });
  return scores;
}
