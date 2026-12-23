"use client";
/**
 * "Che kết quả": công tắc ở topbar (mọi trang) + băng nhắc ở đầu nội dung khi đang bật.
 * Che: SĐT phụ huynh, nhận xét, thẻ ghi nhận, cờ "Cần quan tâm", lý do vắng. Lưu trên máy này.
 */
import { EyeOff } from "lucide-react";
import { usePathname } from "next/navigation";
import { setMaskResults, useMaskResults } from "@/lib/client/prefs";

const TITLE = "Ẩn nhận xét, thẻ, SĐT phụ huynh, lý do vắng khi chiếu màn hình";

/** Dạng viên thuốc có chữ (≥ 768). */
export function MaskPill() {
  const on = useMaskResults();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      title={TITLE}
      onClick={() => setMaskResults(!on)}
      className={`inline-flex h-11 items-center gap-2.5 rounded-full border px-3.5 text-body-sm font-semibold ${
        on ? "border-violet-700 bg-violet-50 text-violet-700" : "border-line-200 bg-surface text-ink-900 hover:bg-brand-50"
      }`}
    >
      <EyeOff className="size-[18px]" aria-hidden />
      <span className="hidden xl:inline">Che kết quả</span>
      <span aria-hidden className={`relative h-5 w-9 rounded-full border-2 ${on ? "border-violet-700 bg-violet-700" : "border-ink-300 bg-white"}`}>
        <span className={`absolute top-0.5 left-0.5 size-3 rounded-full transition-transform ${on ? "translate-x-4 bg-white" : "bg-ink-500"}`} />
      </span>
      <span className="sr-only xl:hidden">Che kết quả</span>
    </button>
  );
}

/** Nút biểu tượng (< 768). */
export function MaskIconButton() {
  const on = useMaskResults();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Che kết quả khi chiếu màn hình"
      title={TITLE}
      onClick={() => setMaskResults(!on)}
      className={`grid size-11 place-items-center rounded-full ${on ? "bg-violet-50 text-violet-700 ring-2 ring-violet-700" : "text-ink-700 hover:bg-brand-100"}`}
    >
      <EyeOff className="size-5" aria-hidden />
    </button>
  );
}

export function MaskBanner() {
  const on = useMaskResults();
  const pathname = usePathname();
  if (!on) return null;
  // Giáo án không có dữ liệu cá nhân của học sinh: che không đổi gì ở trang này
  const lessonPlans = pathname.startsWith("/giao-an");
  const gradebook = pathname.startsWith("/so-diem");
  const library = pathname.startsWith("/hoc-lieu");
  const homework = pathname.startsWith("/bai-tap");
  const handover = pathname.includes("/ban-giao");
  const reports = pathname.startsWith("/bao-cao");
  const searching = pathname.startsWith("/tim-kiem");
  return (
    <div role="status" className="print:hidden mb-4 flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-violet-50 py-1.5 pr-1 pl-4 text-body-sm text-violet-700">
      <EyeOff className="size-[18px] shrink-0" aria-hidden />
      <p className="flex-1">
        {handover
          ? "Đang che kết quả để chiếu màn hình: mức, điểm, nhận xét trong phiếu (và bản in) hiện “•••”. Không sửa nội dung phiếu được khi đang che."
          : reports
            ? "Đang che kết quả để chiếu màn hình: các bản in có kết quả cũng in thành “•••”."
            : searching
              ? "Đang che kết quả để chiếu màn hình: kết quả tìm kiếm chỉ hiện tên và thông tin hành chính, không có mức, điểm hay nhận xét."
              : lessonPlans
          ? "Đang che kết quả để chiếu màn hình. Trang giáo án không có dữ liệu cá nhân của học sinh nên hiển thị bình thường."
          : library
            ? "Đang che kết quả để chiếu màn hình. Thư viện không có kết quả học sinh nên hiển thị bình thường."
            : homework
              ? "Đang che kết quả để chiếu màn hình: mức và nhận xét chấm bài hiện “•••”. Không chấm được khi đang che."
              : gradebook
                ? "Đang che kết quả để chiếu màn hình: mức, điểm, nhận xét và thống kê hiện “•••”. Không nhập được khi đang che."
                : "Đang che kết quả để chiếu màn hình: nhận xét, thẻ, cờ, lý do vắng và số điện thoại hiện “•••”."}
      </p>
      <button type="button" onClick={() => setMaskResults(false)} className="inline-flex min-h-11 items-center rounded-full px-4 font-semibold hover:bg-violet-100">
        Tắt che
      </button>
    </div>
  );
}

/** Che một đoạn nội dung nhạy cảm khi đang bật "Che kết quả". */
export function Sensitive({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const on = useMaskResults();
  if (on) {
    return (
      <span className={`font-semibold tracking-widest text-ink-500 ${className}`}>
        <span aria-hidden>•••</span>
        <span className="sr-only">Đã che</span>
      </span>
    );
  }
  return <>{children}</>;
}
