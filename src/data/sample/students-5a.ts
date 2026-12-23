/**
 * 35 học sinh HƯ CẤU của lớp 5A (đúng sĩ số tối đa 35 theo khoản 3 Điều 16 Điều lệ trường, TT15/2026) (dữ liệu mẫu). Tên ghép từ họ/tên đệm/tên phổ biến ở Việt Nam,
 * không lấy từ người thật. Thứ tự 01–06 khớp ví dụ trong 03-design.md.
 * Số điện thoại phụ huynh dùng đầu số cũ 0123 (đã ngừng dùng từ 2018) để không trùng số thật.
 */
import type { Gender, Guardian } from "@/lib/db/types";

export interface SampleStudentSeed {
  familyName: string;
  middleName: string;
  givenName: string;
  gender: Gender;
  tags?: string[];
  flagged?: boolean;
  flagReason?: string;
  guardian: Omit<Guardian, "phone" | "zalo">;
}

export const STUDENTS_5A: SampleStudentSeed[] = [
  { familyName: "Nguyễn", middleName: "Minh", givenName: "Khang", gender: "nam", tags: ["Chăm chỉ", "Cần luyện đọc"], guardian: { name: "Phạm Thu Hà", relation: "Mẹ" } },
  { familyName: "Trần", middleName: "Bảo", givenName: "Ngọc", gender: "nu", tags: ["Chăm chỉ"], guardian: { name: "Lê Thị Hương", relation: "Mẹ" } },
  { familyName: "Lê", middleName: "Gia", givenName: "Hân", gender: "nu", guardian: { name: "Lê Quốc Bảo", relation: "Bố" } },
  { familyName: "Phạm", middleName: "Đức", givenName: "Anh", gender: "nam", tags: ["Cần nhắc nhở"], flagged: true, flagReason: "GV gắn cờ: hay quên bài, cần nhắc nhở", guardian: { name: "Đỗ Mai Phương", relation: "Mẹ" } },
  { familyName: "Hoàng", middleName: "Thảo", givenName: "My", gender: "nu", guardian: { name: "Hoàng Văn Tùng", relation: "Bố" } },
  { familyName: "Vũ", middleName: "Quang", givenName: "Huy", gender: "nam", guardian: { name: "Nguyễn Thị Lan", relation: "Mẹ" } },
  { familyName: "Đặng", middleName: "Khánh", givenName: "Linh", gender: "nu", tags: ["Tích cực"], guardian: { name: "Trần Thị Thanh", relation: "Mẹ" } },
  { familyName: "Bùi", middleName: "Gia", givenName: "Bảo", gender: "nam", guardian: { name: "Bùi Văn Hải", relation: "Bố" } },
  { familyName: "Đỗ", middleName: "Ngọc", givenName: "Diệp", gender: "nu", guardian: { name: "Vũ Thị Hoa", relation: "Mẹ" } },
  { familyName: "Ngô", middleName: "Minh", givenName: "Đức", gender: "nam", guardian: { name: "Ngô Văn Thành", relation: "Bố" } },
  { familyName: "Dương", middleName: "Thu", givenName: "Trang", gender: "nu", guardian: { name: "Phan Thị Ngọc", relation: "Mẹ" } },
  { familyName: "Lý", middleName: "Hoàng", givenName: "Nam", gender: "nam", flagged: true, flagReason: "GV gắn cờ: cần theo dõi thêm môn Toán", tags: ["Cần luyện tính"], guardian: { name: "Lý Thị Mai", relation: "Bà" } },
  { familyName: "Nguyễn", middleName: "Phương", givenName: "Anh", gender: "nu", guardian: { name: "Nguyễn Văn Dũng", relation: "Bố" } },
  { familyName: "Trần", middleName: "Đăng", givenName: "Khoa", gender: "nam", tags: ["Tích cực"], guardian: { name: "Hồ Thị Yến", relation: "Mẹ" } },
  { familyName: "Phan", middleName: "Ngọc", givenName: "Hà", gender: "nu", guardian: { name: "Phan Văn Lộc", relation: "Bố" } },
  { familyName: "Võ", middleName: "Thành", givenName: "Đạt", gender: "nam", guardian: { name: "Lâm Thị Thu", relation: "Mẹ" } },
  { familyName: "Huỳnh", middleName: "Bảo", givenName: "Châu", gender: "nu", guardian: { name: "Huỳnh Văn Phúc", relation: "Bố" } },
  { familyName: "Hồ", middleName: "Minh", givenName: "Trí", gender: "nam", guardian: { name: "Đinh Thị Hằng", relation: "Mẹ" } },
  { familyName: "Mai", middleName: "Anh", givenName: "Thư", gender: "nu", tags: ["Chăm chỉ"], guardian: { name: "Mai Văn Sơn", relation: "Bố" } },
  { familyName: "Đinh", middleName: "Gia", givenName: "Huy", gender: "nam", guardian: { name: "Trịnh Thị Nga", relation: "Mẹ" } },
  { familyName: "Trịnh", middleName: "Khánh", givenName: "Vy", gender: "nu", guardian: { name: "Trịnh Văn Hùng", relation: "Bố" } },
  { familyName: "Lâm", middleName: "Tuấn", givenName: "Kiệt", gender: "nam", guardian: { name: "Cao Thị Hạnh", relation: "Mẹ" } },
  { familyName: "Cao", middleName: "Ngọc", givenName: "Ánh", gender: "nu", guardian: { name: "Cao Văn Minh", relation: "Bố" } },
  { familyName: "Tô", middleName: "Hữu", givenName: "Phước", gender: "nam", guardian: { name: "Tô Thị Kim", relation: "Mẹ" } },
  { familyName: "Hà", middleName: "Minh", givenName: "Châu", gender: "nu", flagged: true, flagReason: "GV gắn cờ: em ít nói, cần quan tâm", tags: ["Cần động viên"], guardian: { name: "Hà Văn Long", relation: "Ông" } },
  { familyName: "Lương", middleName: "Gia", givenName: "Phúc", gender: "nam", guardian: { name: "Lương Thị Thảo", relation: "Mẹ" } },
  { familyName: "Nguyễn", middleName: "Hà", givenName: "Vi", gender: "nu", guardian: { name: "Nguyễn Văn Toàn", relation: "Bố" } },
  { familyName: "Trần", middleName: "Minh", givenName: "Quân", gender: "nam", guardian: { name: "Vương Thị Liên", relation: "Mẹ" } },
  { familyName: "Lê", middleName: "Thanh", givenName: "Tâm", gender: "nu", guardian: { name: "Lê Văn Quý", relation: "Bố" } },
  { familyName: "Phạm", middleName: "Nhật", givenName: "Minh", gender: "nam", guardian: { name: "Phạm Thị Duyên", relation: "Mẹ" } },
  { familyName: "Vũ", middleName: "Tường", givenName: "Vy", gender: "nu", guardian: { name: "Vũ Văn Khải", relation: "Bố" } },
  { familyName: "Đoàn", middleName: "Anh", givenName: "Tú", gender: "nam", guardian: { name: "Đoàn Thị Hiền", relation: "Mẹ" } },
  { familyName: "Bùi", middleName: "Thanh", givenName: "Hương", gender: "nu", guardian: { name: "Bùi Văn Nghĩa", relation: "Bố" } },
  { familyName: "Hoàng", middleName: "Gia", givenName: "Khánh", gender: "nam", guardian: { name: "Hoàng Thị Loan", relation: "Mẹ" } },
  { familyName: "Đặng", middleName: "Phương", givenName: "Nhi", gender: "nu", tags: ["Tích cực"], guardian: { name: "Đặng Văn Chiến", relation: "Bố" } },
];

/** Bộ tên để sinh học sinh hư cấu cho 5B, 5C (lớp GV chỉ dạy Khoa học). */
export const NAME_POOL = {
  family: ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Vũ", "Đặng", "Bùi", "Đỗ", "Ngô", "Dương", "Phan", "Võ", "Huỳnh", "Hồ", "Mai", "Lâm", "Trịnh"],
  middleMale: ["Minh", "Gia", "Quang", "Đức", "Hoàng", "Thành", "Tuấn", "Bảo", "Anh", "Nhật", "Hữu", "Đăng"],
  middleFemale: ["Ngọc", "Thảo", "Khánh", "Bảo", "Thu", "Phương", "Minh", "Anh", "Thanh", "Hà", "Gia", "Tường"],
  givenMale: ["An", "Bình", "Cường", "Dũng", "Duy", "Hải", "Hiếu", "Hưng", "Khôi", "Lâm", "Lộc", "Nam", "Phong", "Phúc", "Quân", "Sơn", "Thắng", "Thịnh", "Toàn", "Vinh"],
  givenFemale: ["An", "Chi", "Giang", "Hoa", "Hương", "Lan", "Linh", "Mai", "My", "Ngân", "Nhung", "Quyên", "Thảo", "Trâm", "Uyên", "Vân", "Yến", "Hiền", "Hạnh", "Ly"],
  guardianFemale: ["Thị Hồng", "Thị Nga", "Thị Thu", "Thị Hạnh", "Thị Kim", "Thị Lệ", "Thị Bích", "Thị Huyền"],
  guardianMale: ["Văn Hòa", "Văn Bình", "Văn Tâm", "Văn Trung", "Văn Thắng", "Văn Phú", "Văn Quang", "Văn Đông"],
};
