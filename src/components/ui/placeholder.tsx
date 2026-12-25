/** Khung placeholder có nhãn (03-design.md mục 3.12). Ảnh thật sẵn sàng → hiện ảnh. */
import { ImageIcon } from "lucide-react";
import { PLACEHOLDERS, type PlaceholderKey } from "@/config/placeholders";

export function Placeholder({
  id,
  alt = "",
  className = "",
  compact = false,
  tone = "light",
}: {
  id: PlaceholderKey;
  alt?: string;
  className?: string;
  compact?: boolean;
  tone?: "light" | "dark";
}) {
  const spec = PLACEHOLDERS[id];
  if (spec.ready) {
    // eslint-disable-next-line @next/next/no-img-element -- ảnh do người dùng thay, chưa biết kích thước
    return <img src={`/placeholders/${spec.file}`} alt={alt} className={`object-contain ${className}`} />;
  }
  const dark = tone === "dark";
  return (
    <div
      role={alt ? "img" : undefined}
      aria-label={alt ? `${alt} (ảnh tạm)` : undefined}
      aria-hidden={alt ? undefined : true}
      className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed p-2 text-center ${
        dark ? "border-leaf-300/60 bg-white/5 text-mist-200" : "sp-placeholder-stripes border-brand-400 bg-surface-alt text-ink-700"
      } ${className}`}
    >
      <ImageIcon className={`size-5 ${dark ? "text-leaf-200" : "text-brand-700"}`} aria-hidden />
      {/* Mã và kích thước ảnh chỉ dành cho người làm app, không hiện cho giáo viên */}
      {process.env.NODE_ENV === "development" && (
        <span className="text-caption font-semibold">
          {spec.code} · {spec.label}
        </span>
      )}
      {!compact && process.env.NODE_ENV === "development" && <span className={`text-caption ${dark ? "text-mist-200" : "text-ink-500"}`}>{spec.size}</span>}
      {!compact && process.env.NODE_ENV === "development" && (
        <span className={`hidden text-caption break-all sm:block ${dark ? "text-mist-200/80" : "text-ink-500"}`}>public/placeholders/{spec.file}</span>
      )}
    </div>
  );
}
