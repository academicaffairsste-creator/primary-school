/**
 * Cấu hình bài tập và thư viện học liệu (M7): mức chấm bài, loại học liệu, giới hạn tệp.
 * Mức chấm bài chỉ để giáo viên theo dõi: KHÔNG điểm số, KHÔNG xếp hạng, KHÔNG vào học bạ (QĐ 16).
 * Đổi nhãn/giới hạn ở đây, không sửa trong màn hình.
 */
import type { LevelTone } from "./assessment";

export interface HomeworkLevel {
  code: "tot" | "dat" | "luyen";
  label: string;
  tone: LevelTone;
}

export const HOMEWORK_LEVELS: readonly HomeworkLevel[] = [
  { code: "tot", label: "Tốt", tone: "positive" },
  { code: "dat", label: "Đạt", tone: "standard" },
  // Mức cần hỗ trợ dùng xám đậm, không cam/đỏ (cùng quy tắc với Sổ điểm)
  { code: "luyen", label: "Luyện thêm", tone: "support" },
];

export const HOMEWORK_LEVEL_CODES: readonly string[] = HOMEWORK_LEVELS.map((l) => l.code);

/** Mức điền nhanh cho em chưa chấm ("Đặt “Đạt” cho em chưa chấm"). */
export const HOMEWORK_QUICK_LEVEL = "dat" as const;

export const HOMEWORK_LIMITS = {
  title: 120,
  description: 1000,
  comment: 200,
} as const;

export const RESOURCE_KINDS = [
  { id: "slide", label: "Slide", filterLabel: "Slide", placeholder: "P8" },
  { id: "worksheet", label: "Phiếu bài tập", filterLabel: "Phiếu bài tập", placeholder: "P9" },
  { id: "game", label: "Trò chơi", filterLabel: "Trò chơi", placeholder: "P10" },
  { id: "reference", label: "Link / Video / khác", filterLabel: "Link / Video", placeholder: "P8" },
] as const;

export type ResourceKind = (typeof RESOURCE_KINDS)[number]["id"];

/** Giới hạn lưu tệp trong IndexedDB trên máy giáo viên (không tải lên dịch vụ nào). */
export const RESOURCE_LIMITS = {
  title: 120,
  note: 5000,
  url: 2000,
  /** Mỗi tệp tối đa 5 MB (mockup hoc-lieu) */
  fileBytes: 5 * 1024 * 1024,
  /** Tổng tệp trong thư viện tối đa 50 MB */
  totalFileBytes: 50 * 1024 * 1024,
  /** Đuôi tệp cho phép (nhỏ, tài liệu và ảnh). Không nhận tệp chạy được (exe, html, js, svg…). */
  extensions: ["pdf", "doc", "docx", "ppt", "pptx", "xls", "xlsx", "txt", "png", "jpg", "jpeg", "webp", "gif"],
} as const;
