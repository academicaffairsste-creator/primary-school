/**
 * Quy định nhà trường dùng chung (cấu hình tập trung, không hard-code rải rác).
 * Nguồn: documents/Điều lệ trường tiểu học 2026 - dành cho giáo viên lớp 5.md
 * (Thông tư 15/2026/TT-BGDĐT — Điều lệ trường học). Cần đối chiếu văn bản gốc.
 */
export const SCHOOL_RULES = {
  /** Sĩ số tối đa một lớp tiểu học (khoản 3 Điều 16). Tỉnh có thể quy định thấp hơn → GV sửa ở Cài đặt. */
  maxClassSize: 35,
  /**
   * Giới hạn ô "Sĩ số tối đa" trong Cài đặt: số nguyên 1–35 (orchestrator chốt, vòng sửa M1, QA M-02).
   * - max = 35: Điều lệ quy định tối đa 35 HS/lớp; UBND tỉnh chỉ được quy định THẤP hơn, không cao hơn,
   *   nên không cho nhập trên 35 (spec US-16 cũ ghi 1–60 là trước khi có QĐ 14).
   * - min = 1: không đặt sàn tuỳ tiện (bản trước là 10); lớp ghép/lớp ít HS vẫn đặt được.
   */
  maxClassSizeLimits: { min: 1, max: 35 },
  maxClassSizeSource: "Khoản 3 Điều 16 Điều lệ trường (TT15/2026): tối đa 35 học sinh/lớp; UBND tỉnh có thể quy định thấp hơn.",
  /**
   * Số tuần thực học mỗi học kỳ (khung kế hoạch năm học: 35 tuần = 18 + 17). Dùng để chia khoảng
   * "Học kỳ 1 / Học kỳ 2" khi in Sổ chủ nhiệm và báo cáo học sinh. Cần đối chiếu kế hoạch năm học của địa phương.
   */
  semesterWeeks: { 1: 18, 2: 17 },
  /**
   * Khoản 2 Điều 22: không so sánh học sinh này với học sinh khác.
   * → App không có bảng xếp hạng / "top học sinh"; thống kê chỉ tổng hợp theo mức.
   */
  noStudentRanking: true,
} as const;

/** Giá trị sĩ số tối đa hợp lệ theo cấu hình (số nguyên trong [min, max])? */
export function isValidMaxClassSize(v: unknown): v is number {
  const { min, max } = SCHOOL_RULES.maxClassSizeLimits;
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}

/**
 * Sĩ số tối đa đang áp dụng. Giá trị thiếu/không hợp lệ → mặc định 35.
 * (Không kẹp ngầm: file khôi phục có giá trị ngoài [1, 35] đã bị validator từ chối.)
 */
export function effectiveMaxClassSize(setting: number | undefined): number {
  return isValidMaxClassSize(setting) ? setting : SCHOOL_RULES.maxClassSize;
}
