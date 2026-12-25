/**
 * Cấu hình trắc nghiệm và đề thi thử.
 * Quy tắc làm tròn điểm CHƯA được xác nhận từ văn bản gốc (mock-exams.json: roundingRule = null),
 * nên đặt mặc định "gần nhất" ở đây để đổi được mà không sửa màn hình. Giao diện luôn ghi "cần đối chiếu quy định của trường".
 */

/** nearest = làm tròn thường (0,5 lên); up = lên; down = xuống. */
export type RoundingRule = "nearest" | "up" | "down";

export const QUIZ = {
  /** Số câu mặc định khi tạo bài trắc nghiệm */
  defaultCount: 10,
  minCount: 1,
  maxCount: 50,
  titleMaxLength: 120,
  /** Không xếp hạng, không so sánh em với em (TT27): thống kê chỉ theo câu hỏi. */
  scoring: {
    rounding: "nearest" as RoundingRule,
    provisional: true,
    note: "Cách làm tròn điểm là tạm thời, cần đối chiếu quy định của trường.",
  },
  /** Câu gợi ý ôn: có ít nhất `minAnswered` em làm và tỉ lệ sai từ `wrongShare` trở lên */
  review: { minAnswered: 2, wrongShare: 0.5 },
  /** Khoá lưu tạm bài đang làm (localStorage, theo lần giao + học sinh) */
  draftKeyPrefix: "sprout.quizDraft.",
} as const;

export const EXAM_PERIOD_ORDER = ["gk1", "ck1", "gk2", "cn"] as const;

export const QUIZ_LEVEL_LABEL: Record<string, string> = { NB: "Nhận biết", TH: "Thông hiểu", VD: "Vận dụng" };
