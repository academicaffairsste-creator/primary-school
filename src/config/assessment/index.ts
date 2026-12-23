/**
 * Cấu hình đánh giá tập trung (03-design.md mục 4).
 * Mọi cột, mức, kỳ, môn có KTĐK, thang điểm đều đọc từ file JSON đang dùng.
 * Đổi quy định = thay file JSON (hoặc đổi ACTIVE_ASSESSMENT_CONFIG), không sửa màn hình.
 * Màn Sổ theo dõi kết quả (M5) đọc mọi con số/quy tắc từ đây; logic ở src/lib/assessment.ts.
 */
import tt27tt89Lop5 from "./tt27-tt89-lop5.json";

/** Màu gắn theo tone, không gắn theo mã mức. */
export type LevelTone = "positive" | "standard" | "support" | "none" | "excellent";

export interface AssessmentPeriod {
  id: string;
  label: string;
  short: string;
  semester: 1 | 2;
}

export interface AssessmentLevel {
  code: string;
  label: string;
  tone: LevelTone;
}

export interface ScoreRule {
  min: number;
  max: number;
  step: number;
  integerOnly: boolean;
}

export interface AssessmentSubject {
  id: string;
  name: string;
  /** Các kỳ có bài kiểm tra định kỳ (id trong periods). Rỗng = môn chỉ đánh giá mức. */
  tests: string[];
}

export interface ItemGroup {
  id?: string;
  label: string;
  items: string[];
}

export type AssessmentWarningType = "missingTestScore" | "missingLevel";

export interface CommonExamRule {
  /** Các kỳ có thể dùng đề chung của Sở (id trong periods). */
  periods: string[];
  label: string;
  note: string;
}

export interface CompletionRule {
  /** Kỳ có ô "Hoàn thành chương trình tiểu học" */
  periodId: string;
  label: string;
  /** Khối lớp áp dụng */
  grade: number;
}

export interface AssessmentConfig {
  id: string;
  version: number;
  meta: {
    label: string;
    shortLabel: string;
    grade: number;
    provisional: boolean;
    sourceNote: string;
  };
  periods: AssessmentPeriod[];
  subjectLevels: AssessmentLevel[];
  qualityLevels: AssessmentLevel[];
  score: ScoreRule;
  subjects: AssessmentSubject[];
  qualities: ItemGroup;
  competencyGroups: ItemGroup[];
  commonExam: CommonExamRule;
  completion: CompletionRule;
  /** Chữ hiện ở ô môn được miễn */
  exemptLabel: string;
  warnings: { type: AssessmentWarningType }[];
}

export const ACTIVE_ASSESSMENT_CONFIG: AssessmentConfig = tt27tt89Lop5 as AssessmentConfig;

/** Lớp Tailwind theo tone (03-design.md mục 3.6). */
export const TONE_CLASSES: Record<LevelTone, string> = {
  positive: "bg-success-50 text-success-700",
  standard: "bg-sky-200 text-sky-700",
  support: "bg-warning-50 text-warning-700",
  none: "bg-surface-muted text-ink-500",
  excellent: "bg-violet-50 text-violet-700",
};

export function subjectHasTest(config: AssessmentConfig, subjectId: string, periodId: string): boolean {
  return config.subjects.find((s) => s.id === subjectId)?.tests.includes(periodId) ?? false;
}

/** Kiểm tra điểm KTĐK theo cấu hình. Trả về câu báo lỗi, hoặc null nếu hợp lệ. */
export function validateScore(config: AssessmentConfig, raw: string): string | null {
  const { min, max, integerOnly } = config.score;
  const message = `Điểm bài kiểm tra là ${integerOnly ? "số nguyên " : ""}từ ${min} đến ${max}.`;
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  if (integerOnly ? !/^\d+$/.test(trimmed) : !/^\d+([.,]\d+)?$/.test(trimmed)) return message;
  const value = Number(trimmed.replace(",", "."));
  if (value < min || value > max) return message;
  return null;
}
