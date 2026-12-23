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
import { milestoneOf } from "./milestones";

const m = milestoneOf;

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
    ready: false,
    milestone: m("gradebook"),
    soonTitle: "Sổ theo dõi kết quả đang được làm",
    soonHint: `Mục này sẽ có ở bản sau (${m("gradebook")}), đánh giá theo TT27 (sửa đổi bởi TT89/2026). Hiện cô/thầy có thể ghi nhận xét trong Hồ sơ học sinh khi ${m("classes")} xong.`,
  },
  {
    key: "library",
    href: "/hoc-lieu",
    vi: "Thư viện",
    en: "Library",
    icon: Library,
    ready: false,
    milestone: m("library"),
    soonTitle: "Thư viện học liệu đang được làm",
    soonHint: `Lưu link Google Drive, phiếu bài tập, slide để dùng lại sẽ có ở bản sau (${m("library")}).`,
  },
  {
    key: "schedule",
    href: "/lich-day",
    vi: "Lịch dạy",
    en: "Schedule",
    icon: CalendarDays,
    ready: false,
    milestone: m("schedule"),
    soonTitle: "Lịch dạy theo tuần đang được làm",
    soonHint: `Lịch tuần, chuyển tuần, sửa tiết sẽ có ở bản sau (${m("schedule")}). Lịch hôm nay đã hiện ở Trang chủ.`,
  },
  {
    key: "homework",
    href: "/bai-tap",
    vi: "Bài tập",
    en: "Homework",
    icon: ClipboardCheck,
    ready: false,
    milestone: m("homework"),
    soonTitle: "Bài tập đang được làm",
    soonHint: `Danh sách bài tập cần chấm sẽ có ở bản sau (${m("homework")}), cùng Thư viện học liệu. Thẻ Bài tập ở Trang chủ đang là nội dung mẫu.`,
  },
  {
    key: "parents",
    href: "/phu-huynh",
    vi: "Phụ huynh",
    en: "Parents",
    icon: Users,
    ready: false,
    milestone: "chưa lên lịch",
    soonTitle: "Phụ huynh đang được lên kế hoạch",
    soonHint: `Mục này chưa có trong kế hoạch MVP. Liên hệ phụ huynh (Zalo/gọi điện) sẽ nằm trong Hồ sơ học sinh ở ${m("classes")}.`,
  },
  {
    key: "reports",
    href: "/bao-cao",
    vi: "Báo cáo",
    en: "Reports",
    icon: ChartColumn,
    ready: false,
    milestone: m("studentReport"),
    soonTitle: "Báo cáo đang được lên kế hoạch",
    soonHint: `Xuất báo cáo học sinh (bản in A4) dự kiến ở ${m("studentReport")}, cùng Sổ chủ nhiệm. Báo cáo tổng hợp lớp chưa có trong kế hoạch.`,
  },
];

export const SETTINGS_ITEM: NavItem = { key: "settings", href: "/cai-dat", vi: "Cài đặt", en: "Settings", icon: Settings, ready: true };

export function findNavItem(pathname: string): NavItem | undefined {
  if (pathname === "/") return NAV_ITEMS[0];
  if (pathname.startsWith(SETTINGS_ITEM.href)) return SETTINGS_ITEM;
  return NAV_ITEMS.find((i) => i.href !== "/" && pathname.startsWith(i.href));
}
