/**
 * Logic chuyển động thuần (không phụ thuộc three/DOM) của hai linh vật "con rối 2.5D".
 * Đơn vị: pixel trên khung ảnh gốc 400x400 (y dương = lên), góc tính bằng radian.
 * Mọi hàm xác định theo (seed, t) → test được, không dùng Math.random.
 */

export type MascotKind = "turtle" | "firefly";

export const MASCOT_FALLBACK_SRC: Record<MascotKind, string> = {
  turtle: "/placeholders/p03-linh-vat-ngay.png",
  firefly: "/placeholders/p03-linh-vat-dem.png",
};

/** Kích thước khung tranh gốc và tỉ lệ nhân vật chiếm trong khung (chừa lề cho nhảy/bay). */
export const CANVAS_SIZE = 400;
export const FRAME_FILL = 0.83;

/** Giá trị lạ → mặc định rùa. */
export function resolveKind(kind: unknown): MascotKind {
  return kind === "firefly" ? "firefly" : "turtle";
}

/** Có chạy vòng lặp animation hay chỉ vẽ 1 khung tĩnh. */
export function shouldAnimate(opts: { animated: boolean; reducedMotion: boolean }): boolean {
  return opts.animated && !opts.reducedMotion;
}

/** Điều kiện chạy rAF: cần animate + tab hiện + canvas trong màn hình. */
export function shouldRun(s: { animate: boolean; tabHidden: boolean; onScreen: boolean }): boolean {
  return s.animate && !s.tabHidden && s.onScreen;
}

/** Thời điểm dùng cho khung tĩnh (dáng nghỉ đẹp). */
export const STATIC_TIME = 0.4;

/** Giới hạn fps: trả true khi đã đủ khoảng cách giữa hai khung. */
export function createFrameLimiter(fps: number) {
  const interval = 1000 / Math.max(1, fps);
  let last = -Infinity;
  return {
    shouldRender(nowMs: number): boolean {
      // 1.5ms dung sai vì rAF không khớp tuyệt đối với mốc 33.3ms
      if (nowMs - last >= interval - 1.5) {
        last = nowMs;
        return true;
      }
      return false;
    },
    reset() {
      last = -Infinity;
    },
  };
}

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Đổi toạ độ con trỏ sang -1..1 trong khung; ngoài khung → kẹp về mép. */
export function normalizePointer(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
  return {
    x: clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
    y: clamp(1 - ((clientY - rect.top) / rect.height) * 2, -1, 1),
  };
}

/** Khoảng cách camera để hình vuông cạnh 2*half (đơn vị thế giới) lọt khung ở mọi tỉ lệ. */
export function fitBoxDistance(half: number, vFovDeg: number, aspect: number): number {
  const v = (vFovDeg * Math.PI) / 180;
  const h = 2 * Math.atan(Math.tan(v / 2) * Math.max(0.05, aspect));
  return half / Math.tan(Math.min(v, h) / 2);
}

/** Nửa cạnh khung nhìn (đơn vị thế giới) để nhân vật chiếm `FRAME_FILL` khung. */
export const FRAME_HALF = CANVAS_SIZE / 2 / FRAME_FILL;

// ------------------------------------------------------------ tiện ích số học

/** PRNG nhỏ, xác định theo seed. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const TAU = Math.PI * 2;
export const easeOut = (u: number) => 1 - (1 - clamp(u, 0, 1)) ** 3;
export const easeInOut = (u: number) => {
  const x = clamp(u, 0, 1);
  return x * x * (3 - 2 * x);
};

/** Lò xo bậc hai (nửa-ẩn Euler, ổn định với dt ≤ 0.1): có gia tốc, nảy, trễ nhịp. */
export interface Spring {
  x: number;
  v: number;
}
export function stepSpring(s: Spring, target: number, dt: number, stiffness = 90, damping = 9): void {
  const h = Math.min(dt, 0.05);
  const n = Math.max(1, Math.ceil(dt / h));
  const step = dt / n;
  for (let i = 0; i < n; i++) {
    s.v += (stiffness * (target - s.x) - damping * s.v) * step;
    s.x += s.v * step;
  }
}

// ------------------------------------------------------------------ chớp mắt

/** Hình dạng một lần chớp: nhắm nhanh 0.07s, giữ 0.04s, mở 0.14s. Trả 0 (mở) … 1 (nhắm). */
export function blinkProfile(dt: number): number {
  if (dt < 0 || dt > 0.25) return 0;
  if (dt < 0.07) return easeInOut(dt / 0.07);
  if (dt < 0.11) return 1;
  return 1 - easeInOut((dt - 0.11) / 0.14);
}

/** Lịch chớp ngẫu nhiên (seed cố định): cách 2.2–5.6s, ~28% chớp đôi. */
export function createBlinker(seed: number) {
  const rng = mulberry32(seed);
  const starts: number[] = [];
  let cursor = 1.2 + rng() * 1.5;
  const ensure = (t: number) => {
    while (cursor < t + 8) {
      starts.push(cursor);
      if (rng() < 0.28) starts.push(cursor + 0.24);
      cursor += 2.2 + rng() * 3.4;
    }
  };
  return {
    /** 0 = mở hẳn, 1 = nhắm hẳn */
    lid(t: number): number {
      ensure(t);
      let v = 0;
      for (let i = starts.length - 1; i >= 0; i--) {
        if (starts[i] > t) continue;
        if (t - starts[i] > 0.6) break;
        v = Math.max(v, blinkProfile(t - starts[i]));
      }
      return v;
    },
    starts,
  };
}

/** Lịch "sự kiện hiếm" (vẫy chân, chớp sáng…): khoảng cách ngẫu nhiên trong [min, max]. */
export function createEventSchedule(seed: number, first: number, min: number, max: number, duration: number) {
  const rng = mulberry32(seed);
  const events: { start: number; pick: number }[] = [];
  let cursor = first;
  const ensure = (t: number) => {
    while (cursor < t + duration + 2) {
      events.push({ start: cursor, pick: rng() });
      cursor += duration + min + rng() * (max - min);
    }
  };
  return {
    /** Sự kiện đang diễn ra tại t: u = 0..1 tiến độ, pick 0..1 để chọn biến thể; null nếu không có. */
    at(t: number): { u: number; pick: number } | null {
      ensure(t);
      for (let i = events.length - 1; i >= 0; i--) {
        const e = events[i];
        if (e.start > t) continue;
        const u = (t - e.start) / duration;
        return u <= 1 ? { u, pick: e.pick } : null;
      }
      return null;
    },
  };
}

// --------------------------------------------------------------------- Rùa

export const JUMP_DURATION = 1.05;
export const JUMP_HEIGHT = 24;

/** Cú nhảy khi bấm: ngồi xuống → bật lên → rơi (squash) → nảy nhỏ. τ tính từ lúc bấm (giây). */
export function jumpProfile(tau: number): { y: number; sx: number; sy: number; legs: number; headTilt: number } {
  if (tau < 0 || tau > JUMP_DURATION) return { y: 0, sx: 1, sy: 1, legs: 0, headTilt: 0 };
  let y = 0;
  let sy = 1;
  let legs = 0;
  let tilt = 0;
  if (tau < 0.14) {
    const u = easeInOut(tau / 0.14);
    sy = 1 - 0.1 * u; // ngồi xuống lấy đà
  } else if (tau < 0.7) {
    const u = (tau - 0.14) / 0.56;
    y = JUMP_HEIGHT * 4 * u * (1 - u);
    sy = 1 + 0.07 * Math.sin(u * Math.PI) * (u < 0.5 ? 1 : 0.4) - 0.1 * (1 - easeOut(u * 3));
    legs = Math.sin(u * Math.PI);
    tilt = Math.sin(u * Math.PI) * 0.07;
  } else if (tau < 0.86) {
    const u = (tau - 0.7) / 0.16;
    sy = 1 - 0.09 * Math.sin(u * Math.PI); // tiếp đất bẹp xuống
  } else {
    const u = (tau - 0.86) / (JUMP_DURATION - 0.86);
    y = 6 * 4 * u * (1 - u); // nảy nhỏ
    legs = 0.3 * Math.sin(u * Math.PI);
  }
  return { y, sx: 1 + (1 - sy) * 0.6, sy, legs, headTilt: tilt };
}

export interface TurtlePose {
  root: { y: number; sx: number; sy: number };
  /** thở: co giãn thân theo trục dọc quanh đáy */
  breath: number;
  head: { x: number; y: number; rotZ: number; rotY: number; rotX: number };
  lidL: number;
  lidR: number;
  pupil: { x: number; y: number };
  hl: { x: number; y: number };
  legL: number;
  legR: number;
  /** thân/tilt phụ khi nhảy */
  rootRotZ: number;
}

export function createTurtleAnimator(seed = 7) {
  const blink = createBlinker(seed);
  const wave = createEventSchedule(seed + 11, 3.2, 3.5, 7, 2.1);
  const yaw: Spring = { x: 0, v: 0 };
  const pitch: Spring = { x: 0, v: 0 };
  const roll: Spring = { x: 0, v: 0 };
  const eyeX: Spring = { x: 0, v: 0 };
  const eyeY: Spring = { x: 0, v: 0 };
  let pokedAt = -Infinity;

  return {
    poke(t: number) {
      pokedAt = t;
    },
    step(t: number, dt: number, ptr: { x: number; y: number }): TurtlePose {
      const px = clamp(ptr.x, -1, 1);
      const py = clamp(ptr.y, -1, 1);
      stepSpring(yaw, px, dt, 55, 7.5); // hơi nảy
      stepSpring(pitch, py, dt, 55, 8);
      stepSpring(roll, -px * 0.6, dt, 30, 5);
      stepSpring(eyeX, px, dt, 220, 22);
      stepSpring(eyeY, py, dt, 220, 22);

      const j = jumpProfile(t - pokedAt);
      // nhịp không trùng chu kỳ (các tần số vô tỉ so với nhau)
      const breath = 0.62 * Math.sin(TAU * t / 3.3) + 0.38 * Math.sin(TAU * t / 5.137 + 1.1);
      const bob = 2.6 * Math.sin(t * 1.73 - 0.55) + 1.4 * Math.sin(t * 2.91 + 0.7);
      const idleRoll = 0.03 * Math.sin(t * 0.93) + 0.018 * Math.sin(t * 1.62 + 2);

      const w = wave.at(t);
      let legL = 0.015 * Math.sin(t * 1.4);
      let legR = 0.015 * Math.sin(t * 1.4 + 1.9);
      if (w) {
        const env = Math.sin(Math.PI * w.u) ** 0.7;
        const flap = Math.sin((t - 0) * 10.5) * 0.09;
        if (w.pick < 0.7) legR += env * (0.5 + flap);
        else legL -= env * (0.5 + flap);
      }
      // nhảy: hai chân giơ lên
      legL -= j.legs * 0.5;
      legR += j.legs * 0.5;

      const lidBase = blink.lid(t);
      return {
        root: { y: j.y, sx: j.sx, sy: j.sy },
        rootRotZ: 0,
        breath,
        head: {
          x: 1.4 * Math.sin(t * 1.1 + 0.3),
          y: bob + j.y * 0.18,
          rotZ: idleRoll + roll.x * 0.04 + j.headTilt,
          rotY: yaw.x * 0.2,
          rotX: -pitch.x * 0.12 + 0.02 * Math.sin(t * 1.3),
        },
        lidL: lidBase,
        lidR: blink.lid(t - 0.012),
        pupil: { x: eyeX.x * 2.4, y: eyeY.x * 1.8 },
        hl: { x: eyeX.x * 3.8, y: eyeY.x * 2.8 },
        legL,
        legR,
      };
    },
  };
}

// ------------------------------------------------------------------ Đom đóm

export const FIREFLY_FLAP_HZ = 9.3;
export const FIREFLY_LOOP_DURATION = 1.0;

export interface FireflyPose {
  /** toàn thân bay */
  fly: { x: number; y: number; rotZ: number };
  head: { rotZ: number; y: number; rotY: number; rotX: number };
  antL: number;
  antR: number;
  /** góc xoay trục dọc của cánh (foreshortening) và nâng cánh */
  wing: { rotY: number; rotYLow: number; lift: number; liftLow: number };
  lidL: number;
  lidR: number;
  pupil: { x: number; y: number };
  hl: { x: number; y: number };
  /** độ sáng bụng 0..~1.8 (>1 khi bừng sáng) */
  glow: number;
  /** nở bừng: hệ số quầng sáng thêm */
  flare: number;
}

export function fireflyGlowBase(t: number): number {
  // nền thở chậm + nhịp nhanh hơn không trùng chu kỳ
  return clamp(0.56 + 0.26 * Math.sin(TAU * t / 2.4) + 0.1 * Math.sin(TAU * t / 0.93 + 1.3), 0.2, 1);
}

export function createFireflyAnimator(seed = 3) {
  const blink = createBlinker(seed);
  const flash = createEventSchedule(seed + 5, 2.2, 1.4, 3.2, 0.7);
  const antL: Spring = { x: 0, v: 0 };
  const antR: Spring = { x: 0, v: 0 };
  const headRot: Spring = { x: 0, v: 0 };
  const roll: Spring = { x: 0, v: 0 };
  const yaw: Spring = { x: 0, v: 0 };
  const pitch: Spring = { x: 0, v: 0 };
  const eyeX: Spring = { x: 0, v: 0 };
  const eyeY: Spring = { x: 0, v: 0 };
  let pokedAt = -Infinity;
  let prev = { x: 0, y: 0 };
  let primed = false;

  const path = (t: number, tau: number) => {
    const w = 0.83;
    let x = 18 * Math.sin(w * t) + 4.5 * Math.sin(0.37 * t + 1);
    let y = 7 * Math.sin(2 * w * t) + 3 * Math.sin(2.3 * t + 0.7) + 2 * Math.sin(0.51 * t);
    let spin = 0;
    if (tau >= 0 && tau < FIREFLY_LOOP_DURATION) {
      const u = tau / FIREFLY_LOOP_DURATION;
      const e = easeInOut(u);
      const env = Math.sin(Math.PI * u); // vào/ra mượt, vòng nhỏ
      x += 24 * Math.sin(TAU * e) * env;
      y += 24 * (1 - Math.cos(TAU * e)) * 0.5 * env;
      spin = TAU * e;
    }
    return { x, y, spin };
  };

  return {
    poke(t: number) {
      pokedAt = t;
    },
    step(t: number, dt: number, ptr: { x: number; y: number }): FireflyPose {
      const px = clamp(ptr.x, -1, 1);
      const py = clamp(ptr.y, -1, 1);
      const tau = t - pokedAt;
      const p = path(t, tau);
      const vx = primed && dt > 0 ? (p.x - prev.x) / dt : 0;
      prev = { x: p.x, y: p.y };
      primed = true;
      const vxc = clamp(vx, -60, 60);

      stepSpring(roll, -vxc * 0.0035, dt, 40, 7);
      stepSpring(headRot, -vxc * 0.002, dt, 28, 4.5); // đầu trễ hơn thân, hơi nảy
      stepSpring(antL, -vxc * 0.006, dt, 36, 2.6); // râu đung đưa, trễ nhịp
      stepSpring(antR, -vxc * 0.006, dt, 30, 2.3);
      stepSpring(yaw, px, dt, 50, 7);
      stepSpring(pitch, py, dt, 50, 7);
      stepSpring(eyeX, px, dt, 220, 22);
      stepSpring(eyeY, py, dt, 220, 22);

      // cánh: phase có điều chế chậm → không đều như máy
      const phase = TAU * FIREFLY_FLAP_HZ * t + 0.9 * Math.sin(t * 0.7);
      const amp = 0.52 + 0.1 * Math.sin(t * 0.43 + 1);
      const flap = Math.sin(phase);
      const flapLow = Math.sin(phase - 0.55);

      const f = flash.at(t);
      let glow = fireflyGlowBase(t);
      if (f) glow = Math.max(glow, 0.62 + 0.38 * Math.sin(Math.PI * f.u * 2) ** 2 * (f.u < 0.5 ? 1 : 0.75));
      let flare = 0;
      if (tau >= 0 && tau < 1.6) {
        flare = Math.exp(-tau * 2.2) * 1.0;
        glow += flare * 0.8;
      }

      return {
        fly: { x: p.x, y: p.y, rotZ: roll.x + p.spin },
        head: {
          rotZ: headRot.x + 0.03 * Math.sin(t * 1.7),
          y: 1.6 * Math.sin(t * 2.1 - 0.9),
          rotY: yaw.x * 0.2,
          rotX: -pitch.x * 0.12,
        },
        antL: antL.x + 0.06 * Math.sin(t * 2.3),
        antR: antR.x + 0.06 * Math.sin(t * 2.0 + 1.1),
        wing: { rotY: amp * flap, rotYLow: amp * 0.85 * flapLow, lift: 0.16 * flap + 0.04, liftLow: 0.12 * flapLow },
        lidL: blink.lid(t),
        lidR: blink.lid(t - 0.01),
        pupil: { x: eyeX.x * 1.8, y: eyeY.x * 1.4 },
        hl: { x: eyeX.x * 3, y: eyeY.x * 2.4 },
        glow,
        flare,
      };
    },
  };
}

export interface ParticleState {
  x: number;
  y: number;
  alpha: number;
  size: number;
}

export const FIREFLY_PARTICLE_COUNT = 18;

/**
 * Hạt sáng trôi quanh nhân vật (toạ độ thế giới, gốc ở tâm khung). Vị trí xác định theo (i, t), không random.
 * Luôn nằm trong ±(FRAME_HALF*0.84) để không bị cắt mép khung.
 */
export function fireflyParticle(i: number, t: number): ParticleState {
  const s1 = (i * 0.6180339887 + 0.13) % 1;
  const s2 = (i * 0.7548776662 + 0.31) % 1;
  const life = 7 + s1 * 6;
  const u = ((t + s1 * life * 5 + i * 0.37) % life) / life; // 0..1
  const ang = s2 * TAU + i;
  const rad = 120 + s1 * 100 + 12 * Math.sin(t * (0.4 + s2) + i);
  const lim = FRAME_HALF * 0.84;
  const x = clamp(Math.cos(ang) * rad * 0.95 + 14 * Math.sin(t * 0.6 + i * 2), -lim, lim);
  const y = clamp(Math.sin(ang) * rad * 0.8 - 40 + u * 80 + 8 * Math.sin(t * 0.8 + i), -lim, lim);
  const tw = 0.5 + 0.5 * Math.sin(t * (1.6 + s1 * 1.8) + i * 1.7);
  return { x, y, alpha: Math.sin(u * Math.PI) * (0.35 + 0.65 * tw), size: 8 + s2 * 9 };
}

/** Làm mượt theo hàm mũ, độc lập với fps. */
export function smoothToward(current: number, target: number, dt: number, rate = 6): number {
  return current + (target - current) * (1 - Math.exp(-rate * Math.max(0, dt)));
}

/** Dáng nghỉ cho khung tĩnh (prefers-reduced-motion / tắt chuyển động): mắt mở, cánh xoè, bụng sáng vừa. */
export function turtleRestPose(): TurtlePose {
  const p = createTurtleAnimator(7).step(STATIC_TIME, 0.016, { x: 0, y: 0 });
  return { ...p, lidL: 0, lidR: 0, legL: 0, legR: 0, root: { y: 0, sx: 1, sy: 1 }, rootRotZ: 0 };
}

export function fireflyRestPose(): FireflyPose {
  const p = createFireflyAnimator(3).step(STATIC_TIME, 0.016, { x: 0, y: 0 });
  return {
    ...p,
    fly: { x: 0, y: 0, rotZ: 0 },
    lidL: 0,
    lidR: 0,
    wing: { rotY: 0.1, rotYLow: 0.1, lift: 0.04, liftLow: 0 },
    glow: 0.85,
    flare: 0,
  };
}
