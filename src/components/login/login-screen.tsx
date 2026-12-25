"use client";
/**
 * Trang đăng nhập GIẢ LẬP — bố cục theo design/landing-page/morning.jpg (QĐ 22):
 * (1) thanh điều hướng kính trên cùng, (2) tấm kính lớn bên trái (tiêu đề + form + 3 điểm nổi bật),
 * (3) linh vật lớn bên phải (ảnh nền TẠM), (4) thanh số liệu kính ở đáy.
 * Ngày/đêm tự đổi theo giờ thực (QĐ 10): data-daypart gắn trước khi vẽ + đồng hồ dùng chung.
 */
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CircleAlert,
  Eye,
  EyeOff,
  HardDrive,
  Info,
  LoaderCircle,
  Moon,
  Palette,
  ScrollText,
  ShieldCheck,
  Sun,
  SunMoon,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { DaypartScript } from "@/components/daypart-script";
import { SproutLogo } from "@/components/ui/primitives";
import { useDaypart, useNow } from "@/lib/client/clock";
import { LOGIN_MODE_KEY, setLoginMode, useLoginMode } from "@/lib/client/prefs";
import { signIn, signInAsGuest, useSession, validateLoginInput } from "@/lib/client/session";
import { getGreeting, type DaypartMode } from "@/lib/daypart";
import { buildLoginStats, type LoginStatIcon } from "@/lib/login-stats";

const DEMO = { id: "demo@sprout.vn", password: "sprout" };

const BG_DAY = "/tam/nen-dang-nhap-ngay-TAM.jpg";
const BG_NIGHT = "/tam/nen-dang-nhap-dem-TAM.jpg";

const FIREFLIES = [
  { left: "62%", top: "22%", delay: "0s", dur: "4s" },
  { left: "71%", top: "64%", delay: "1.2s", dur: "5s" },
  { left: "80%", top: "38%", delay: "2.1s", dur: "3.6s" },
  { left: "88%", top: "70%", delay: "0.6s", dur: "4.4s" },
  { left: "94%", top: "16%", delay: "1.8s", dur: "5s" },
  { left: "67%", top: "48%", delay: "2.6s", dur: "3.8s" },
];
const BUBBLES = [
  { left: "64%", size: 10, delay: "0s" },
  { left: "76%", size: 16, delay: "3s" },
  { left: "86%", size: 8, delay: "5.5s" },
  { left: "93%", size: 12, delay: "1.5s" },
];

const NAV_LINKS = [
  { href: "#gioi-thieu", label: "Giới thiệu" },
  { href: "#tinh-nang", label: "Tính năng" },
  { href: "#so-lieu", label: "Chương trình" },
];

const HIGHLIGHTS: { icon: LucideIcon; title: string; sub: string }[] = [
  { icon: HardDrive, title: "Lưu trên máy", sub: "Không gửi dữ liệu đi đâu" },
  { icon: ScrollText, title: "Theo TT27 / TT89", sub: "Đánh giá học sinh tiểu học" },
  { icon: ShieldCheck, title: "Bảo mật dữ liệu HS", sub: "Không xếp hạng, không theo dõi" },
];

const STAT_ICONS: Record<LoginStatIcon, LucideIcon> = { users: Users, calculator: Calculator, book: BookOpen, palette: Palette };

function ModeSwitch({ mode }: { mode: DaypartMode }) {
  const options: { value: DaypartMode; label: string; icon: typeof Sun }[] = [
    { value: "auto", label: "Tự động", icon: SunMoon },
    { value: "day", label: "Ngày", icon: Sun },
    { value: "night", label: "Đêm", icon: Moon },
  ];
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length;
    setLoginMode(options[next].value);
    refs.current[next]?.focus();
  };
  return (
    <div role="radiogroup" aria-label="Giao diện trang đăng nhập" className="lg-inset flex gap-0.5 rounded-full p-1">
      {options.map((o, i) => {
        const Icon = o.icon;
        const active = mode === o.value;
        return (
          <button
            key={o.value}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={o.label}
            tabIndex={active ? 0 : -1}
            onClick={() => setLoginMode(o.value)}
            onKeyDown={(e) => onKey(e, i)}
            className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full px-3 text-body-sm font-semibold text-white transition-colors ${
              active ? "lg-seg-on" : "hover:bg-white/15"
            }`}
          >
            <Icon className="size-4" aria-hidden />
            <span className={active ? "max-[380px]:sr-only" : "max-sm:sr-only"} aria-hidden>
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function StatsBar() {
  const stats = useMemo(() => buildLoginStats(), []);
  return (
    <section id="so-lieu" aria-labelledby="so-lieu-title" className="lg lg-strong scroll-mt-24 rounded-[28px] p-3 sm:p-4 lg:col-start-2 lg:self-end lg:p-[clamp(10px,1.8dvh,20px)]">
      <h2 id="so-lieu-title" className="sr-only">
        Sprout trong số liệu
      </h2>
      <ul className="grid grid-cols-2 gap-2 min-[1600px]:grid-cols-4 min-[1600px]:gap-0">
        {stats.map((s, i) => {
          const Icon = STAT_ICONS[s.icon];
          return (
            <li key={s.key} className="relative flex items-center gap-2.5 rounded-2xl px-2 py-1.5 min-[1600px]:px-3">
              {i > 0 && <span aria-hidden className="lg-sep absolute top-2 bottom-2 left-0 hidden w-px min-[1600px]:block" />}
              <span className="lg-inset grid size-10 shrink-0 place-items-center rounded-xl" aria-hidden>
                <Icon className="size-5" />
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-display text-[26px] leading-7 font-extrabold tabular lg:text-[clamp(24px,3.4dvh,40px)] lg:leading-[1.15]">{s.value}</span>
                <span className="lg-text-2 text-caption leading-4 lg:text-[clamp(13px,1.6dvh,16px)] lg:leading-[1.25]">{s.label}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="lg-text-2 mt-2 border-t border-white/20 px-2 pt-2 text-[12px] leading-4">
        Số bài đếm từ dữ liệu chương trình SGK lớp 5 · Ảnh nền TẠM (P4a/P4b), chờ ảnh chốt, không dùng cho bản công khai
      </p>
    </section>
  );
}

export function LoginScreen() {
  const router = useRouter();
  const mode = useLoginMode();
  const daypart = useDaypart(mode);
  const now = useNow();
  const session = useSession();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const idRef = useRef<HTMLInputElement>(null);
  const ids = { id: useId(), pw: useId(), err: useId(), caps: useId(), demo: useId() };

  // Đã đăng nhập rồi → vào thẳng Trang chủ
  useEffect(() => {
    if (session) router.replace("/");
  }, [session, router]);

  const greeting = now ? `${getGreeting(now)}!` : "Xin chào!";

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = validateLoginInput(identifier, password);
    if (msg) {
      setError(msg);
      idRef.current?.focus();
      return;
    }
    setError(null);
    setSubmitting(true);
    signIn(identifier, remember, new Date());
    router.replace("/");
  };

  const onGuest = () => {
    setError(null);
    setSubmitting(true);
    signInAsGuest(new Date());
    router.replace("/");
  };

  const checkCaps = (e: KeyboardEvent<HTMLInputElement>) => setCapsLock(e.getModifierState?.("CapsLock") ?? false);

  return (
    <div id="sp-login" data-daypart={daypart ?? undefined} suppressHydrationWarning className="relative isolate min-h-dvh text-white">
      <DaypartScript storageKey={LOGIN_MODE_KEY} />

      {/* ---------- Cảnh nền full-bleed: 2 lớp xếp chồng, lớp mới mờ dần 1200ms ----------
          Ảnh TẠM có chữ thương hiệu khác ở nửa trái → tấm kính lớn phủ lên vùng đó. Linh vật nằm sẵn ở nửa phải. */}
      <div aria-hidden className="fixed inset-0 -z-10 bg-[#061640]">
        <div className="sp-scene sp-day-layer absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nền tạm, sẽ thay bằng P4a */}
          <img src={BG_DAY} alt="" className="absolute inset-0 size-full object-cover object-[50%_50%]" />
          {BUBBLES.map((b, i) => (
            <span key={i} className="sp-bubble" style={{ left: b.left, width: b.size, height: b.size, animationDelay: b.delay }} />
          ))}
        </div>
        <div className="sp-scene sp-night-layer absolute inset-0 bg-[#06140e]">
          {/* eslint-disable-next-line @next/next/no-img-element -- ảnh nền tạm, sẽ thay bằng P4b */}
          <img src={BG_NIGHT} alt="" className="absolute inset-0 size-full object-cover object-[50%_50%]" />
          {FIREFLIES.map((f, i) => (
            <span key={i} className="sp-firefly" style={{ left: f.left, top: f.top, animationDelay: f.delay, animationDuration: f.dur }} />
          ))}
        </div>
        {/* Che chữ in sẵn của ảnh tạm ở mép trên/dưới (khe giữa các tấm kính) */}
        <div className="sp-scene-veil sp-scene-veil-top" />
        <div className="sp-scene-veil sp-scene-veil-bottom" />
        <div className="sp-scene-veil sp-scene-veil-left" />
        {/* < 1024: tấm kính phủ gần hết màn hình, phần ảnh sau kính là vùng sáng (mai rùa, tia nắng) → làm tối nền để chữ trắng đạt AA */}
        <div className="absolute inset-0 bg-[rgba(3,14,50,0.5)] lg:hidden" />
      </div>

      <div className="mx-auto flex min-h-dvh w-full max-w-[1680px] flex-col gap-3 p-3 sm:gap-4 sm:p-4 lg:gap-[clamp(12px,2.2dvh,28px)] lg:p-[clamp(12px,2.6dvh,36px)]">
        {/* ---------- (1) Thanh điều hướng kính ---------- */}
        <header className="lg lg-strong flex h-16 shrink-0 items-center gap-2 rounded-[24px] pr-2 pl-2.5 lg:h-[clamp(52px,7.6dvh,80px)] lg:rounded-[28px] lg:pl-3">
          <a href="#gioi-thieu" className="flex min-h-11 shrink-0 items-center rounded-lg" aria-label="Sprout — Grow every lesson">
            {/* Chưa có logo SVG nền trong (P5a/P5b): PNG nền trắng đặt trên "viên" trắng */}
            <SproutLogo height={30} onDark />
          </a>
          <nav aria-label="Giới thiệu Sprout" className="hidden flex-1 justify-center lg:flex">
            <ul className="flex items-center gap-1">
              {NAV_LINKS.map((l, i) => (
                <li key={l.href}>
                  <a href={l.href} className="relative inline-flex min-h-11 items-center rounded-full px-4 text-body-sm font-semibold text-white hover:bg-white/12">
                    {l.label}
                    {i === 0 && <span aria-hidden className="lg-accent absolute right-4 bottom-1.5 left-4 h-0.5 rounded-full bg-current" />}
                  </a>
                </li>
              ))}
              <li>
                <span className="inline-flex min-h-11 items-center gap-1.5 px-4 text-body-sm font-semibold text-white/90" title="Sắp có ở bản sau">
                  Liên hệ
                  <span className="lg-inset rounded-full px-1.5 py-0.5 text-[11px] leading-4 font-semibold text-white">Sắp có</span>
                </span>
              </li>
            </ul>
          </nav>
          <div className="ml-auto lg:ml-0">
            <ModeSwitch mode={mode} />
          </div>
        </header>

        <main className="grid flex-1 grid-cols-[minmax(0,1fr)] gap-3 sm:gap-4 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-[clamp(12px,2.2dvh,28px)]">
          {/* ---------- (3) Linh vật trên màn < 1024: ô "cửa sổ" cắt từ ảnh nền tạm ---------- */}
          <div aria-hidden className="relative mx-auto aspect-[2/1] w-full max-w-[560px] overflow-hidden rounded-[24px] shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_12px_30px_rgba(0,0,0,.3)] lg:hidden">
            <div className="sp-scene sp-day-layer absolute inset-0 bg-no-repeat" style={{ backgroundImage: `url(${BG_DAY})`, backgroundSize: "215% auto", backgroundPosition: "74% 40%" }} />
            <div className="sp-scene sp-night-layer absolute inset-0 bg-no-repeat" style={{ backgroundImage: `url(${BG_NIGHT})`, backgroundSize: "230% auto", backgroundPosition: "66% 18%" }} />
            <span className="absolute inset-0 rounded-[inherit] ring-1 ring-white/40 ring-inset" />
          </div>

          {/* ---------- (2) Tấm kính lớn ---------- */}
          <section
            id="gioi-thieu"
            aria-labelledby="hero-title"
            className="lg flex scroll-mt-24 flex-col rounded-[28px] p-5 sm:p-8 lg:row-span-2 lg:rounded-[36px] lg:px-9 lg:py-[clamp(10px,2.6dvh,44px)] xl:px-[clamp(40px,4vw,72px)]"
          >
            <p className="lg-inset inline-flex w-fit items-center gap-2 rounded-full px-3.5 py-1.5 text-caption font-semibold text-white lg:text-[clamp(13px,1.8dvh,16px)]">
              <span aria-hidden>🌱</span>
              <span lang="en">Grow every lesson</span>
            </p>

            <h1 id="hero-title" className="mt-4 font-display text-[40px] leading-[1.04] font-extrabold tracking-[-0.01em] sm:text-[52px] lg:mt-[clamp(6px,1.8dvh,24px)] lg:text-[clamp(38px,min(5.3dvh,5.2vw),88px)]">
              <span className="block">Soạn bài.</span>
              <span className="block">Điểm danh.</span>
              <span className="lg-accent block">Kết nối.</span>
            </h1>
            <p className="lg-text-2 mt-3 max-w-[560px] text-body lg:mt-[clamp(6px,1.4dvh,18px)] lg:max-w-[clamp(480px,40vw,640px)] lg:text-[clamp(15px,2.1dvh,23px)] lg:leading-[1.5]">
              Sổ tay số cho giáo viên lớp 5: soạn bài theo SGK, điểm danh nhanh, theo dõi lớp. Dữ liệu nằm ngay trên máy của cô/thầy.
            </p>

            <div aria-hidden className="hidden min-h-0 flex-[0.7] lg:block" />
            {/* ---------- Form đăng nhập ---------- */}
            <form
              id="dang-nhap"
              onSubmit={onSubmit}
              noValidate
              aria-labelledby="dang-nhap-title"
              aria-describedby={error ? ids.err : undefined}
              className="mt-5 w-full max-w-[min(100%,820px)] lg:mt-[clamp(8px,2.2dvh,32px)]"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <h2 id="dang-nhap-title" className="font-display text-[22px] leading-8 font-extrabold lg:text-[clamp(22px,3dvh,32px)]">
                  Đăng nhập
                </h2>
                <p className="lg-text-2 text-body-sm lg:text-[clamp(15px,1.9dvh,18px)]">{greeting}</p>
              </div>

              {error && (
                <div id={ids.err} role="alert" className="mt-3 flex gap-2 rounded-xl bg-danger-50 p-3 text-body-sm text-danger-700">
                  <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{error}</span>
                </div>
              )}

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={ids.id} className="mb-1.5 block text-caption font-semibold lg:text-[clamp(14px,1.8dvh,18px)]">
                    Email hoặc mã giáo viên <span aria-hidden>*</span>
                  </label>
                  <input
                    ref={idRef}
                    id={ids.id}
                    type="text"
                    inputMode="email"
                    autoComplete="username"
                    required
                    aria-invalid={Boolean(error) || undefined}
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="lananh@truong.edu.vn"
                    className="lg-input h-12 w-full rounded-2xl px-4 text-body outline-none lg:h-[clamp(44px,5.8dvh,72px)] lg:text-[clamp(15px,2dvh,22px)]"
                  />
                </div>
                <div>
                  <label htmlFor={ids.pw} className="mb-1.5 block text-caption font-semibold lg:text-[clamp(14px,1.8dvh,18px)]">
                    Mật khẩu <span aria-hidden>*</span>
                  </label>
                  <div className="relative">
                    <input
                      id={ids.pw}
                      type={showPw ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onKeyUp={checkCaps}
                      onKeyDown={checkCaps}
                      aria-describedby={capsLock ? ids.caps : undefined}
                      placeholder="••••••••"
                      className="lg-input h-12 w-full rounded-2xl pr-12 pl-4 text-body outline-none lg:h-[clamp(44px,5.8dvh,72px)] lg:text-[clamp(15px,2dvh,22px)]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      className="absolute top-0 right-0 grid size-12 place-items-center lg:size-[clamp(44px,5.8dvh,72px)] rounded-2xl text-white hover:bg-white/10"
                      aria-label={showPw ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      aria-pressed={showPw}
                    >
                      {showPw ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
                    </button>
                  </div>
                  {capsLock && (
                    <p id={ids.caps} className="lg-text-2 mt-1 text-caption">
                      Đang bật Caps Lock
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-1.5 flex flex-wrap items-center justify-between lg:mt-0 gap-x-3">
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-body-sm lg:text-[clamp(14px,1.9dvh,18px)] lg:[@media(max-height:760px)]:min-h-9">
                  <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="size-5 accent-[var(--lg-accent)]" />
                  Ghi nhớ đăng nhập
                </label>
                <span className="inline-flex min-h-11 items-center gap-1.5 text-body-sm lg:text-[clamp(14px,1.9dvh,18px)] lg:[@media(max-height:760px)]:min-h-9" title="Sắp có ở bản sau">
                  <span className="font-semibold text-white/90">Quên mật khẩu?</span>
                  <span className="lg-inset rounded-full px-1.5 py-0.5 text-[11px] leading-4 font-semibold">Sắp có</span>
                </span>
              </div>

              <div className="mt-2 flex flex-col gap-2.5 sm:flex-row lg:mt-0 lg:flex-col xl:flex-row">
                <button
                  type="submit"
                  disabled={submitting}
                  className="lg-btn inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full px-8 text-body font-bold lg:h-[clamp(46px,6dvh,72px)] lg:text-[clamp(16px,2.1dvh,22px)] disabled:opacity-80"
                >
                  {submitting ? (
                    <>
                      <LoaderCircle className="size-4 animate-spin" aria-hidden /> Đang đăng nhập…
                    </>
                  ) : (
                    <>
                      Đăng nhập <ArrowRight className="size-4" aria-hidden />
                    </>
                  )}
                </button>
                <button
                  type="button"
                  disabled
                  title="Sắp có ở bản sau"
                  className="lg-btn2 inline-flex min-h-12 flex-1 xl:min-h-[clamp(46px,6dvh,72px)] lg:text-[clamp(14px,1.8dvh,18px)] cursor-not-allowed items-center justify-center gap-2 rounded-full px-4 text-[13px] font-semibold sm:text-body-sm"
                >
                  <span className="whitespace-nowrap">Đăng nhập bằng tài khoản trường</span>
                  <span className="lg-inset rounded-full px-1.5 py-0.5 text-[11px] leading-4 whitespace-nowrap">Sắp có</span>
                </button>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 lg:mt-[clamp(2px,1dvh,12px)]">
                <p id={ids.demo} className="lg-text-2 flex min-w-0 flex-1 basis-[260px] gap-2 text-caption lg:text-[clamp(13px,1.75dvh,17px)] lg:leading-[1.4]">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    <strong className="font-semibold text-white">Bản demo, chưa có tài khoản thật.</strong> Nhập email/mã GV bất kỳ là vào được. {" "}
                    <button
                      type="button"
                      aria-describedby={ids.demo}
                      onClick={() => {
                        setIdentifier(DEMO.id);
                        setPassword(DEMO.password);
                        setError(null);
                      }}
                      className="lg-link inline rounded-sm py-2.5 font-bold underline underline-offset-4 hover:bg-white/10"
                    >
                      Điền tài khoản demo
                    </button>
                  </span>
                </p>
                <button
                  type="button"
                  onClick={onGuest}
                  disabled={submitting}
                  className="lg-btn2 inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full px-5 py-1 text-left hover:bg-white/20 disabled:opacity-80"
                >
                  <Eye className="size-4 shrink-0" aria-hidden />
                  <span className="flex flex-col">
                    <span className="text-body-sm leading-5 font-semibold">Vào xem thử, không cần tài khoản</span>
                    <span className="text-[13px] leading-4 font-normal opacity-90">Dữ liệu chỉ lưu trên máy này</span>
                  </span>
                </button>
              </div>
            </form>

            {/* ---------- 3 điểm nổi bật ---------- */}
            <div className="min-h-4 flex-1" />
            <ul id="tinh-nang" aria-label="Điểm nổi bật" className="mt-4 grid scroll-mt-24 gap-3 border-t border-white/20 pt-4 sm:grid-cols-3 lg:mt-[clamp(6px,1.6dvh,20px)] lg:pt-[clamp(6px,1.8dvh,20px)] sm:gap-0">
              {HIGHLIGHTS.map((h, i) => {
                const Icon = h.icon;
                return (
                  <li key={h.title} className="relative flex items-center gap-3 sm:px-3 sm:first:pl-0">
                    {i > 0 && <span aria-hidden className="lg-sep absolute top-1 bottom-1 left-0 hidden w-px sm:block" />}
                    <span className="lg-inset grid size-10 shrink-0 place-items-center rounded-xl" aria-hidden>
                      <Icon className="size-5" />
                    </span>
                    <span className="flex min-w-0 flex-col">
                      <span className="text-body-sm leading-5 font-bold lg:text-[clamp(14px,1.9dvh,19px)]">{h.title}</span>
                      <span className="lg-text-2 text-caption leading-4 lg:text-[clamp(12px,1.7dvh,16px)] lg:[@media(max-height:830px)]:hidden">{h.sub}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* (3) Linh vật ≥ 1024: vùng trống để lộ ảnh nền (rùa biển / đom đóm) */}
          <div aria-hidden className="hidden lg:block" />

          {/* ---------- (4) Thanh số liệu ---------- */}
          <StatsBar />
        </main>
      </div>
    </div>
  );
}
