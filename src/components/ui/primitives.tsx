/** Thành phần giao diện cơ bản theo design system Sprout (03-design.md mục 3). */
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// ---------------------------------------------------------------------------
// Nút (3.7): pill, cao ≥ 44
// ---------------------------------------------------------------------------
export type ButtonVariant = "primary" | "soft" | "outline" | "ghost" | "danger" | "danger-outline";

const BTN_BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-content font-semibold transition duration-150 ease-[var(--ease-sp)] active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";

const BTN_VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-brand-600 text-white hover:bg-brand-fill-hover",
  soft: "bg-brand-150 text-brand-700 hover:bg-brand-200",
  outline: "border border-line-200 bg-surface text-ink-900 hover:bg-brand-50",
  ghost: "text-brand-700 hover:bg-brand-100",
  danger: "bg-danger-fill text-white hover:brightness-110",
  "danger-outline": "border border-danger-700 bg-surface text-danger-700 hover:bg-danger-50",
};

export function buttonClass(variant: ButtonVariant = "primary", extra = "") {
  return `${BTN_BASE} ${BTN_VARIANT[variant]} ${extra}`;
}

export function Button({ variant = "primary", className = "", ...props }: ComponentProps<"button"> & { variant?: ButtonVariant }) {
  return <button type="button" className={buttonClass(variant, className)} {...props} />;
}

export function ButtonLink({ variant = "primary", className = "", ...props }: ComponentProps<typeof Link> & { variant?: ButtonVariant }) {
  return <Link className={buttonClass(variant, className)} {...props} />;
}

// ---------------------------------------------------------------------------
// Chip (3.6)
// ---------------------------------------------------------------------------
export function Chip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-caption font-semibold whitespace-nowrap ${className}`}>{children}</span>;
}

/** Gắn ở thẻ có nội dung mẫu tĩnh. */
export function SampleChip() {
  return (
    <Chip className="bg-violet-50 text-violet-700">
      <span>Mẫu</span>
      <span className="sr-only"> — nội dung minh hoạ, chưa phải dữ liệu thật</span>
    </Chip>
  );
}

/** Chức năng chưa làm. */
export function SoonChip({ label = "Sắp có" }: { label?: string }) {
  return <Chip className="bg-surface-muted text-ink-500">{label}</Chip>;
}

// ---------------------------------------------------------------------------
// Thẻ
// ---------------------------------------------------------------------------
export function Card({
  children,
  className = "",
  as: Tag = "section",
  ...rest
}: { children: ReactNode; className?: string; as?: "section" | "div" | "article" } & Omit<ComponentProps<"section">, "children" | "className" | "ref">) {
  return (
    <Tag className={`rounded-2xl bg-surface p-4 shadow-card md:p-[18px] ${className}`} {...rest}>
      {children}
    </Tag>
  );
}

/** Tiêu đề thẻ song ngữ nhẹ: "Lịch dạy hôm nay · Today" */
export function CardTitle({ vi, en, right, id }: { vi: string; en?: string; right?: ReactNode; id?: string }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 id={id} className="text-h3 font-bold text-ink-900">
        {vi}
        {en && <span className="font-normal text-ink-500"> · {en}</span>}
      </h2>
      {right}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Avatar chữ cái (3.13)
// ---------------------------------------------------------------------------
const AVATAR_BG = ["bg-avatar-1", "bg-avatar-2", "bg-avatar-3", "bg-avatar-4", "bg-avatar-5", "bg-avatar-6"];

export function avatarColor(seed: string | number): string {
  const s = String(seed);
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return AVATAR_BG[h % AVATAR_BG.length];
}

export function Avatar({ initials, seed, size = 36, className = "" }: { initials: string; seed: string | number; size?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-grid shrink-0 place-items-center rounded-full font-semibold text-ink-900 ${avatarColor(seed)} ${className}`}
      style={{ width: size, height: size, fontSize: Math.max(12, Math.round(size * 0.38)) }}
    >
      {initials}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Thanh tiến độ + vòng điểm danh (3.14)
// ---------------------------------------------------------------------------
export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} aria-valuetext={`${value}/${max} (${pct}%)`} className="h-2 w-full overflow-hidden rounded-full bg-track">
      <div className="h-full rounded-full bg-bar" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function AttendanceRing({ present, total, taken }: { present: number; total: number; taken: boolean }) {
  const r = 37;
  const c = 2 * Math.PI * r;
  const ratio = taken && total > 0 ? present / total : 0;
  return (
    <div className="relative size-[84px] shrink-0">
      <svg viewBox="0 0 84 84" className="size-full -rotate-90" aria-hidden>
        <circle cx="42" cy="42" r={r} fill="none" strokeWidth="10" className="stroke-track" />
        {taken && <circle cx="42" cy="42" r={r} fill="none" strokeWidth="10" strokeLinecap="round" className="stroke-bar" strokeDasharray={`${c * ratio} ${c}`} />}
      </svg>
      <span className="absolute inset-0 grid place-items-center font-display text-base font-extrabold text-ink-900 tabular">
        {taken ? `${present}/${total}` : `—/${total}`}
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Logo Sprout (2.6b) — tạm cắt từ PNG 232×123 (lockup thật ở x16–218, y37–91)
// ---------------------------------------------------------------------------
const LOGO_W = 232;
const LOCKUP = { x: 16, y: 37, w: 203, h: 55 };

export function SproutLogo({ height = 36, onDark = false, className = "" }: { height?: number; onDark?: boolean; className?: string }) {
  const s = height / LOCKUP.h;
  const inner = (
    <span className="relative block overflow-hidden" style={{ width: Math.round(LOCKUP.w * s), height }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- cắt ảnh bằng CSS, ảnh nhỏ 5KB */}
      <img
        src="/brand/sprout-logo.png"
        alt="Sprout"
        width={LOGO_W}
        height={123}
        className="absolute max-w-none mix-blend-multiply"
        style={{ width: LOGO_W * s, height: "auto", left: -LOCKUP.x * s, top: -LOCKUP.y * s }}
      />
    </span>
  );
  // Giao diện tối: CSS (.sp-logo) đặt logo trong viên sáng #f2f8f4 vì PNG nền trắng + mix-blend-multiply sẽ biến mất trên nền tối
  if (!onDark) return <span className={`sp-logo inline-block ${className}`}>{inner}</span>;
  // Ban đêm: chưa có bản đảo màu (P5b) → đặt PNG gốc trên "viên" trắng
  return <span className={`inline-block rounded-lg bg-[#f2f8f4] px-2.5 py-1.5 ${className}`}>{inner}</span>;
}

/** Biểu tượng mầm (P5c tạm): cắt phần mầm từ PNG. */
export function SproutMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  const s = size / LOCKUP.h;
  return (
    <span className={`sp-mark relative block shrink-0 overflow-hidden ${className}`} style={{ width: size, height: size }} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- cắt ảnh bằng CSS */}
      <img
        src="/brand/sprout-logo.png"
        alt=""
        width={LOGO_W}
        height={123}
        className="absolute max-w-none mix-blend-multiply"
        style={{ width: LOGO_W * s, height: "auto", left: -(LOCKUP.x - 2.5) * s, top: -LOCKUP.y * s }}
      />
    </span>
  );
}
