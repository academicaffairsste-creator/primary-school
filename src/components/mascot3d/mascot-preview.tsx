"use client";

import { useState } from "react";
import { MascotCanvas } from "./mascot-canvas";
import { MASCOT_FALLBACK_SRC, type MascotKind } from "./mascot-motion";

const DAY_BG = "linear-gradient(180deg,#8fd3f4 0%,#c9ecfb 60%,#e9f8ee 100%)";
const NIGHT_BG = "radial-gradient(circle at 50% 55%,#12301f 0%,#0a1c12 75%)";
const BANNER_DAY = "linear-gradient(120deg, #bfe0ff, #dff0ff)";
const BANNER_NIGHT = "linear-gradient(120deg, #0e2a1f, #123d2b 55%, #1d5a3c)";

/** Trang xem thử TẠM (GV duyệt trước khi nối vào banner). */
export function MascotPreview() {
  const [animated, setAnimated] = useState(true);
  const kinds: { kind: MascotKind; title: string; alt: string; bg: string; ring: string }[] = [
    { kind: "turtle", title: "Ban ngày · rùa biển", alt: "Rùa biển linh vật", bg: DAY_BG, ring: "ring-white/10" },
    { kind: "firefly", title: "Ban đêm · đom đóm", alt: "Đom đóm linh vật", bg: NIGHT_BG, ring: "ring-white/15" },
  ];
  return (
    <main className="min-h-screen bg-[#0b1410] px-4 py-6 text-white">
      <div className="mx-auto flex max-w-5xl flex-col gap-5">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold">Linh vật 3D · xem thử</h1>
            <p className="text-sm text-white/70">
              Trang tạm, không cần đăng nhập. Rê chuột để đầu và mắt nhìn theo; bấm hoặc chạm vào linh vật để nó nhảy lên (rùa) hoặc sáng bừng và xoay vòng (đom đóm).
            </p>
          </div>
          <button
            type="button"
            aria-pressed={animated}
            onClick={() => setAnimated((v) => !v)}
            className="min-h-11 rounded-xl bg-white px-4 text-sm font-semibold text-[#14301f] shadow hover:bg-white/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {animated ? "Tắt chuyển động" : "Bật chuyển động"}
          </button>
        </header>

        <div className="grid gap-4 md:grid-cols-2">
          {kinds.map((k) => (
            <section key={k.kind} aria-label={k.title} className={`overflow-hidden rounded-3xl ring-1 ${k.ring}`} style={{ background: k.bg }}>
              <div className="p-6">
                <MascotCanvas kind={k.kind} animated={animated} alt={k.alt} className="relative aspect-square w-full" />
              </div>
            </section>
          ))}
        </div>

        <section aria-label="So với ảnh gốc ở cỡ banner" className="rounded-3xl p-4 ring-1 ring-white/10 bg-[#0e1f17]">
          <h2 className="mb-3 text-sm font-semibold text-white/80">Cỡ trên banner (~200px) · trái: ảnh gốc, phải: 3D</h2>
          <div className="flex flex-wrap items-center gap-6">
            {kinds.map((k) => (
              <div key={k.kind} className="flex items-center gap-6 rounded-2xl p-5" style={{ background: k.bg }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={MASCOT_FALLBACK_SRC[k.kind]} alt="" width={200} height={200} className="h-[200px] w-[200px] object-contain" />
                <MascotCanvas kind={k.kind} animated={animated} className="relative h-[200px] w-[200px]" />
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Trên nền banner Trang chủ" className="grid gap-4 md:grid-cols-2">
          {[
            { kind: "turtle" as const, bg: BANNER_DAY, name: "Banner ngày" },
            { kind: "firefly" as const, bg: BANNER_NIGHT, name: "Banner đêm" },
          ].map((b) => (
            <div key={b.kind} className="relative flex min-h-[190px] items-center justify-between overflow-hidden rounded-3xl p-7" style={{ background: b.bg }}>
              <span className={b.kind === "turtle" ? "text-lg font-bold text-[#14301f]" : "text-lg font-bold text-white"}>{b.name}</span>
              <MascotCanvas kind={b.kind} animated={animated} className="relative h-[170px] w-[170px] shrink-0" />
            </div>
          ))}
        </section>
      </div>
    </main>
  );
}
