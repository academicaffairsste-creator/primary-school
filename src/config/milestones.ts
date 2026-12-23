/**
 * Lộ trình milestone — NGUỒN DUY NHẤT cho số milestone hiện trên giao diện
 * (trang "Sắp có", Cài đặt, ô tìm kiếm…). Bảng v2 trong `_workspace/01-spec.md` mục 8,
 * người dùng đã duyệt (QĐ 21, 2026-12-02). Đổi lộ trình → chỉ sửa file này.
 */
export const MILESTONES = {
  M1: { id: "M1", name: "Khung app + Trang chủ" },
  M2: { id: "M2", name: "Lớp, Học sinh, Hồ sơ, Điểm danh, Chuyển trường" },
  M3: { id: "M3", name: "Giáo án + chương trình SGK" },
  M4: { id: "M4", name: "Nhập/xuất danh sách + Sổ chủ nhiệm" },
  M5: { id: "M5", name: "Sổ theo dõi kết quả + học bạ số" },
  M6: { id: "M6", name: "Lịch dạy" },
  M7: { id: "M7", name: "Thư viện học liệu + Bài tập cần chấm" },
  M8: { id: "M8", name: "Bàn giao lên lớp 6" },
  M9: { id: "M9", name: "Đăng nhập + lưu trữ thật" },
} as const;

export type MilestoneId = keyof typeof MILESTONES;

/** Milestone đang chạy (hiện ở Cài đặt > Giới thiệu). */
export const CURRENT_MILESTONE: MilestoneId = "M2";

/** Tính năng → milestone. Component đọc từ đây, không gõ "M3" trực tiếp. */
export const FEATURE_MILESTONE = {
  classes: "M2",
  attendance: "M2",
  search: "M2",
  lessonPlans: "M3",
  studentReport: "M4",
  homeroomBook: "M4",
  gradebook: "M5",
  schedule: "M6",
  /** Sửa giờ tiết, ngày bắt đầu tuần 1, ngưỡng vắng: đi cùng màn Lịch dạy. */
  schoolYearSettings: "M6",
  library: "M7",
  homework: "M7",
  realLogin: "M9",
} as const satisfies Record<string, MilestoneId>;

export type FeatureKey = keyof typeof FEATURE_MILESTONE;

export function milestoneOf(feature: FeatureKey): MilestoneId {
  return FEATURE_MILESTONE[feature];
}
