/**
 * Điều hướng chính: 9 mục theo mockup (03-design.md mục 3.1, L8). Thứ tự giữ đúng mockup.
 * `ready: false` → mục có nhãn "Sắp có" và mở trang "Sắp có". Xong milestone nào thì đổi `ready`.
 */
import {
  CalendarDays,
  ChartColumn,
  ClipboardCheck,
  ClipboardList,
  House,
  Library,
  NotebookPen,
  School,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  key: string;
  href: string;
  vi: string;
  en: string;
  icon: LucideIcon;
  ready: boolean;
  /** Milestone dự kiến (hiện ở trang "Sắp có") */
  milestone?: string;
  /** Tiêu đề trang "Sắp có" */
  soonTitle?: string;
  /** Câu gợi ý ở trang "Sắp có" */
  soonHint?: string;
  /** Nút chính của trang "Sắp có" (mặc định chỉ có "Về Trang chủ") */
  soonAction?: { label: string; href: string };
}

export const NAV_ITEMS: NavItem[] = [
  { key: "home", href: "/", vi: "Trang chủ", en: "Home", icon: House, ready: true },
  { key: "classes", href: "/lop", vi: "Lớp học", en: "Classes", icon: School, ready: true },
  {
    key: "lesson-plans",
    href: "/giao-an",
    vi: "Giáo án",
    en: "Lesson plans",
    icon: NotebookPen,
    ready: true,
  },
  {
    key: "gradebook",
    href: "/so-diem",
    vi: "Sổ điểm",
    en: "Gradebook",
    icon: ClipboardList,
    ready: true,
  },
  {
    key: "library",
    href: "/hoc-lieu",
    vi: "Thư viện",
    en: "Library",
    icon: Library,
    ready: true,
  },
  {
    key: "schedule",
    href: "/lich-day",
    vi: "Lịch dạy",
    en: "Schedule",
    icon: CalendarDays,
    ready: true,
  },
  {
    key: "homework",
    href: "/bai-tap",
    vi: "Bài tập",
    en: "Homework",
    icon: ClipboardCheck,
    ready: true,
  },
  {
    key: "parents",
    href: "/phu-huynh",
    vi: "Phụ huynh",
    en: "Parents",
    icon: Users,
    ready: false,
    milestone: "chưa lên lịch",
    soonTitle: "Mục Phụ huynh đang được chuẩn bị",
    soonHint: "Hiện chưa có tài khoản phụ huynh và app không tự gửi tin. Thông tin liên hệ của phụ huynh từng em nằm trong Hồ sơ học sinh, có nút Gọi và Zalo.",
    soonAction: { label: "Mở danh sách học sinh", href: "/lop" },
  },
  {
    key: "reports",
    href: "/bao-cao",
    vi: "Báo cáo",
    en: "Reports",
    icon: ChartColumn,
    ready: true,
  },
];

export const SETTINGS_ITEM: NavItem = { key: "settings", href: "/cai-dat", vi: "Cài đặt", en: "Settings", icon: Settings, ready: true };

export function findNavItem(pathname: string): NavItem | undefined {
  if (pathname === "/") return NAV_ITEMS[0];
  if (pathname.startsWith(SETTINGS_ITEM.href)) return SETTINGS_ITEM;
  return NAV_ITEMS.find((i) => i.href !== "/" && pathname.startsWith(i.href));
}
