/**
 * Danh sách hình placeholder (03-design.md mục 12). Khi có ảnh thật:
 *   1. chép file vào public/placeholders/ đúng tên `file`,
 *   2. đổi `ready` thành true.
 * Component <Placeholder> sẽ tự hiện ảnh thay cho khung nhãn.
 */
export interface PlaceholderSpec {
  code: string;
  label: string;
  size: string;
  file: string;
  ready: boolean;
}

export const PLACEHOLDERS = {
  p01: { code: "P1", label: "Banner ngày · Rùa biển", size: "1200×320", file: "p01-banner-ngay.png", ready: false },
  p02: { code: "P2", label: "Banner đêm · Đom đóm", size: "1200×320", file: "p02-banner-dem.png", ready: false },
  p03Day: { code: "P3", label: "Linh vật · Rùa biển", size: "400×400", file: "p03-linh-vat-ngay.png", ready: true },
  p03Night: { code: "P3", label: "Linh vật · Đom đóm", size: "400×400", file: "p03-linh-vat-dem.png", ready: true },
  p04a: { code: "P4a", label: "Đăng nhập ngày · Rùa biển", size: "800×800", file: "p04a-dang-nhap-ngay.png", ready: false },
  p04b: { code: "P4b", label: "Đăng nhập đêm · Đom đóm", size: "800×800", file: "p04b-dang-nhap-dem.png", ready: false },
  p07: { code: "P7", label: "Ảnh giáo viên", size: "96×96", file: "p07-giao-vien.png", ready: false },
  p11: { code: "P11", label: "Trò chơi lớp học", size: "320×200", file: "p11-tro-choi-lop.png", ready: false },
  p12: { code: "P12", label: "Mẹo hôm nay", size: "120×120", file: "p12-meo.png", ready: false },
  p13: { code: "P13", label: "Trạng thái trống", size: "240×180", file: "p13-trong.png", ready: false },
} satisfies Record<string, PlaceholderSpec>;

export type PlaceholderKey = keyof typeof PLACEHOLDERS;
