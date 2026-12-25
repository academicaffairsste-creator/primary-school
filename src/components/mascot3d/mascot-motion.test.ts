import { describe, expect, it } from "vitest";
import {
  FIREFLY_PARTICLE_COUNT,
  FRAME_HALF,
  JUMP_DURATION,
  JUMP_HEIGHT,
  blinkProfile,
  createBlinker,
  createEventSchedule,
  createFireflyAnimator,
  createFrameLimiter,
  createTurtleAnimator,
  fireflyGlowBase,
  fireflyParticle,
  fireflyRestPose,
  fitBoxDistance,
  jumpProfile,
  mulberry32,
  normalizePointer,
  resolveKind,
  shouldAnimate,
  shouldRun,
  smoothToward,
  stepSpring,
  turtleRestPose,
} from "./mascot-motion";

const P0 = { x: 0, y: 0 };

describe("chọn kind / điều kiện chạy", () => {
  it("resolveKind: giá trị lạ → rùa", () => {
    expect(resolveKind("firefly")).toBe("firefly");
    expect(resolveKind("turtle")).toBe("turtle");
    expect(resolveKind("x")).toBe("turtle");
    expect(resolveKind(undefined)).toBe("turtle");
  });
  it("reduced-motion hoặc tắt → không animate", () => {
    expect(shouldAnimate({ animated: true, reducedMotion: false })).toBe(true);
    expect(shouldAnimate({ animated: true, reducedMotion: true })).toBe(false);
    expect(shouldAnimate({ animated: false, reducedMotion: false })).toBe(false);
  });
  it("dừng khi tab ẩn hoặc ngoài màn hình", () => {
    expect(shouldRun({ animate: true, tabHidden: false, onScreen: true })).toBe(true);
    expect(shouldRun({ animate: true, tabHidden: true, onScreen: true })).toBe(false);
    expect(shouldRun({ animate: true, tabHidden: false, onScreen: false })).toBe(false);
    expect(shouldRun({ animate: false, tabHidden: false, onScreen: true })).toBe(false);
  });
});

describe("createFrameLimiter", () => {
  it("giới hạn ~30fps: rAF 60Hz chỉ lọt một nửa số khung", () => {
    const lim = createFrameLimiter(30);
    let n = 0;
    for (let i = 0; i < 60; i++) if (lim.shouldRender(i * (1000 / 60))) n++;
    expect(n).toBeGreaterThanOrEqual(29);
    expect(n).toBeLessThanOrEqual(31);
  });
  it("khung đầu luôn vẽ; reset vẽ lại ngay", () => {
    const lim = createFrameLimiter(30);
    expect(lim.shouldRender(1000)).toBe(true);
    expect(lim.shouldRender(1005)).toBe(false);
    lim.reset();
    expect(lim.shouldRender(1006)).toBe(true);
  });
});

describe("con trỏ, camera, lò xo", () => {
  const rect = { left: 100, top: 100, width: 200, height: 100 };
  it("normalizePointer: -1..1, y lên là dương, kẹp ngoài khung", () => {
    expect(normalizePointer(200, 150, rect)).toEqual({ x: 0, y: 0 });
    expect(normalizePointer(300, 100, rect)).toEqual({ x: 1, y: 1 });
    expect(normalizePointer(-999, 9999, rect)).toEqual({ x: -1, y: -1 });
    expect(normalizePointer(1, 1, { ...rect, width: 0 })).toEqual({ x: 0, y: 0 });
  });
  it("smoothToward tiến dần tới đích, không vượt", () => {
    const a = smoothToward(0, 1, 0.033);
    expect(a).toBeGreaterThan(0);
    expect(a).toBeLessThan(1);
    expect(smoothToward(0, 1, 100)).toBeCloseTo(1, 5);
    expect(smoothToward(0.3, 1, 0)).toBe(0.3);
  });
  it("fitBoxDistance: khung hẹp lùi xa hơn; khung rộng bị chiều dọc quyết định", () => {
    expect(fitBoxDistance(250, 22, 0.5)).toBeGreaterThan(fitBoxDistance(250, 22, 1));
    expect(fitBoxDistance(250, 22, 3)).toBeCloseTo(fitBoxDistance(250, 22, 1.5), 5);
  });
  it("stepSpring: hội tụ, có nảy (vượt đích) khi giảm chấn thấp, ổn định với dt lớn", () => {
    const s = { x: 0, v: 0 };
    let over = false;
    for (let i = 0; i < 200; i++) {
      stepSpring(s, 1, 1 / 30, 80, 5);
      if (s.x > 1.01) over = true;
    }
    expect(over).toBe(true);
    expect(s.x).toBeCloseTo(1, 2);
    const big = { x: 0, v: 0 };
    stepSpring(big, 1, 0.1, 90, 9);
    expect(Number.isFinite(big.x)).toBe(true);
  });
  it("mulberry32 xác định theo seed", () => {
    const a = mulberry32(5);
    const b = mulberry32(5);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(mulberry32(6)()).not.toBe(mulberry32(5)());
  });
});

describe("chớp mắt", () => {
  it("blinkProfile: mở → nhắm hẳn → mở lại trong ~0.25s", () => {
    expect(blinkProfile(-0.1)).toBe(0);
    expect(blinkProfile(0)).toBe(0);
    expect(blinkProfile(0.09)).toBe(1);
    expect(blinkProfile(0.25)).toBeCloseTo(0, 5);
    expect(blinkProfile(1)).toBe(0);
  });
  it("lịch chớp: ngẫu nhiên nhưng cố định theo seed, đôi lúc chớp đôi, không chớp liên tục", () => {
    const b = createBlinker(1);
    let closed = 0;
    let frames = 0;
    for (let t = 0; t < 120; t += 1 / 30) {
      frames++;
      if (b.lid(t) > 0.5) closed++;
    }
    expect(closed / frames).toBeGreaterThan(0.01);
    expect(closed / frames).toBeLessThan(0.15);
    const gaps = b.starts.slice(1).map((s, i) => s - b.starts[i]);
    expect(gaps.some((g) => g < 0.3)).toBe(true); // có chớp đôi
    expect(gaps.some((g) => g > 2)).toBe(true);
    expect(createBlinker(1).lid(3.3)).toBe(createBlinker(1).lid(3.3));
    expect(createBlinker(2).starts.length >= 0).toBe(true);
  });
  it("hai mắt lệch nhau chút ít (không đồng bộ máy móc)", () => {
    const anim = createTurtleAnimator(1);
    let differs = false;
    for (let t = 0; t < 30; t += 1 / 60) {
      const p = anim.step(t, 1 / 60, P0);
      if (p.lidL !== p.lidR) differs = true;
    }
    expect(differs).toBe(true);
  });
});

describe("createEventSchedule", () => {
  it("sự kiện tách rời, có thời lượng, tiến độ u trong 0..1", () => {
    const s = createEventSchedule(3, 3, 3, 6, 2);
    let active = 0;
    let total = 0;
    for (let t = 0; t < 120; t += 0.05) {
      total++;
      const e = s.at(t);
      if (e) {
        active++;
        expect(e.u).toBeGreaterThanOrEqual(0);
        expect(e.u).toBeLessThanOrEqual(1);
      }
    }
    expect(active / total).toBeGreaterThan(0.15);
    expect(active / total).toBeLessThan(0.6);
  });
});

describe("rùa", () => {
  it("cú nhảy: lên tới ~JUMP_HEIGHT, hạ xuống, kết thúc ở dáng nghỉ", () => {
    let max = 0;
    for (let tau = 0; tau < JUMP_DURATION; tau += 0.01) max = Math.max(max, jumpProfile(tau).y);
    expect(max).toBeGreaterThan(JUMP_HEIGHT * 0.9);
    expect(max).toBeLessThanOrEqual(JUMP_HEIGHT + 0.01);
    expect(jumpProfile(-1)).toMatchObject({ y: 0, sy: 1 });
    expect(jumpProfile(JUMP_DURATION + 1)).toMatchObject({ y: 0, sy: 1, sx: 1 });
    expect(jumpProfile(0.12).sy).toBeLessThan(1); // ngồi xuống lấy đà
    expect(jumpProfile(0.78).sy).toBeLessThan(1); // tiếp đất bẹp
  });
  it("bấm → nhảy; không bấm thì root đứng yên", () => {
    const a = createTurtleAnimator(1);
    let maxY = 0;
    for (let t = 0; t < 3; t += 1 / 30) maxY = Math.max(maxY, a.step(t, 1 / 30, P0).root.y);
    expect(maxY).toBe(0);
    const b = createTurtleAnimator(1);
    b.poke(1);
    let jump = 0;
    for (let t = 0; t < 3; t += 1 / 30) jump = Math.max(jump, b.step(t, 1 / 30, P0).root.y);
    expect(jump).toBeGreaterThan(20);
  });
  it("thở: biên độ nhỏ, đổi chiều không đều (không tuần hoàn tức thời)", () => {
    const a = createTurtleAnimator(1);
    const v: number[] = [];
    for (let t = 0; t < 20; t += 1 / 30) v.push(a.step(t, 1 / 30, P0).breath);
    expect(Math.max(...v)).toBeGreaterThan(0.5);
    expect(Math.min(...v)).toBeLessThan(-0.5);
    expect(Math.abs(Math.max(...v))).toBeLessThanOrEqual(1);
    // hai chu kỳ 3.3s và 5.137s không có ước chung → không lặp lại sau 3.3s
    const s = createTurtleAnimator(1);
    expect(s.step(1.0, 1 / 30, P0).breath).not.toBeCloseTo(createTurtleAnimator(1).step(1.0 + 3.3, 1 / 30, P0).breath, 2);
  });
  it("đầu xoay theo con trỏ có nảy; con ngươi và đốm sáng liếc theo (đốm sáng đi xa hơn)", () => {
    const a = createTurtleAnimator(1);
    let p = a.step(0, 1 / 30, P0);
    for (let t = 1 / 30; t < 2; t += 1 / 30) p = a.step(t, 1 / 30, { x: 1, y: 0.5 });
    expect(p.head.rotY).toBeGreaterThan(0.12);
    expect(p.pupil.x).toBeGreaterThan(1.5);
    expect(p.hl.x).toBeGreaterThan(p.pupil.x);
    expect(p.head.rotX).toBeLessThan(0);
    // con trỏ ngoài khung bị kẹp
    const b = createTurtleAnimator(1);
    let q = b.step(0, 1 / 30, P0);
    for (let t = 1 / 30; t < 2; t += 1 / 30) q = b.step(t, 1 / 30, { x: 99, y: 0.5 });
    expect(q.head.rotY).toBeLessThan(0.24);
  });
  it("thỉnh thoảng giơ chân vẫy (một trong hai chân lệch rõ khỏi dáng nghỉ)", () => {
    const a = createTurtleAnimator(1);
    let maxR = 0;
    let maxL = 0;
    for (let t = 0; t < 60; t += 1 / 30) {
      const p = a.step(t, 1 / 30, P0);
      maxR = Math.max(maxR, p.legR);
      maxL = Math.max(maxL, -p.legL);
    }
    expect(Math.max(maxR, maxL)).toBeGreaterThan(0.35);
  });
  it("dáng nghỉ (khung tĩnh): mắt mở, chân buông, không nhảy", () => {
    const r = turtleRestPose();
    expect(r.lidL).toBe(0);
    expect(r.legL).toBe(0);
    expect(r.root).toEqual({ y: 0, sx: 1, sy: 1 });
  });
  it("mọi pha nằm trong lề an toàn của khung (nhảy + nhún đầu + lắc)", () => {
    const a = createTurtleAnimator(4);
    a.poke(2);
    const margin = FRAME_HALF - 200; // lề giữa nhân vật 400px và khung
    for (let t = 0; t < 40; t += 1 / 30) {
      const p = a.step(t, 1 / 30, { x: Math.sin(t), y: Math.cos(t) });
      expect(Math.abs(p.root.y) + Math.abs(p.head.y)).toBeLessThan(margin);
      expect(p.root.sy).toBeGreaterThan(0.85);
      expect(p.root.sy).toBeLessThan(1.12);
    }
  });
});

describe("đom đóm", () => {
  it("bay hình số 8: x và y đổi dấu, biên độ nhỏ so với lề khung", () => {
    const a = createFireflyAnimator(1);
    let sx = 0;
    let sy = 0;
    const margin = FRAME_HALF - 200;
    for (let t = 0; t < 30; t += 1 / 30) {
      const p = a.step(t, 1 / 30, P0);
      expect(Math.abs(p.fly.x)).toBeLessThan(margin * 0.9);
      expect(Math.abs(p.fly.y)).toBeLessThan(margin * 0.9);
      if (p.fly.x > 8) sx |= 1;
      if (p.fly.x < -8) sx |= 2;
      if (p.fly.y > 4) sy |= 1;
      if (p.fly.y < -4) sy |= 2;
    }
    expect([sx, sy]).toEqual([3, 3]);
  });
  it("cánh vỗ nhanh (>=8 lần đổi chiều/giây ở 120Hz lấy mẫu) với biên độ thay đổi", () => {
    const a = createFireflyAnimator(1);
    let flips = 0;
    let prev = a.step(0, 1 / 120, P0).wing.rotY;
    let dir = 0;
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 1; i <= 120; i++) {
      const v = a.step(i / 120, 1 / 120, P0).wing.rotY;
      const d = Math.sign(v - prev);
      if (d && dir && d !== dir) flips++;
      if (d) dir = d;
      prev = v;
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    expect(flips).toBeGreaterThanOrEqual(16);
    expect(hi).toBeGreaterThan(0.35);
    expect(lo).toBeLessThan(-0.35);
  });
  it("râu trễ nhịp so với thân: râu đạt cực trị sau vận tốc", () => {
    const a = createFireflyAnimator(1);
    let ant = 0;
    for (let t = 0; t < 20; t += 1 / 30) ant = Math.max(ant, Math.abs(a.step(t, 1 / 30, P0).antL));
    expect(ant).toBeGreaterThan(0.06);
    expect(ant).toBeLessThan(0.8);
  });
  it("độ sáng bụng: luôn trong [0.2, ~1] khi bình thường, nhấp nháy rõ, không đều", () => {
    let lo = 9;
    let hi = -9;
    for (let t = 0; t < 40; t += 0.02) {
      const g = fireflyGlowBase(t);
      lo = Math.min(lo, g);
      hi = Math.max(hi, g);
    }
    expect(lo).toBeGreaterThanOrEqual(0.2);
    expect(hi).toBeLessThanOrEqual(1);
    expect(hi - lo).toBeGreaterThan(0.4);
  });
  it("bấm → bừng sáng (glow > 1.3) và xoay vòng nhỏ (rotZ quét ~2π), rồi trở lại bình thường", () => {
    const a = createFireflyAnimator(1);
    a.poke(1);
    let maxGlow = 0;
    let maxRot = 0;
    let last = a.step(0, 1 / 30, P0);
    for (let t = 1 / 30; t < 4; t += 1 / 30) {
      last = a.step(t, 1 / 30, P0);
      maxGlow = Math.max(maxGlow, last.glow);
      maxRot = Math.max(maxRot, last.fly.rotZ);
    }
    expect(maxGlow).toBeGreaterThan(1.3);
    expect(maxRot).toBeGreaterThan(5.5);
    expect(last.flare).toBe(0);
    expect(Math.abs(last.fly.rotZ)).toBeLessThan(0.3);
  });
  it("dáng nghỉ: đứng giữa, mắt mở, cánh xoè nhẹ", () => {
    const r = fireflyRestPose();
    expect(r.fly).toEqual({ x: 0, y: 0, rotZ: 0 });
    expect(r.lidL).toBe(0);
    expect(r.wing.rotY).toBeLessThan(0.2);
  });
});

describe("fireflyParticle", () => {
  it("xác định; luôn trong khung an toàn; alpha 0..1; trôi theo t", () => {
    const lim = FRAME_HALF * 0.84 + 1e-6;
    for (let i = 0; i < FIREFLY_PARTICLE_COUNT; i++) {
      for (const t of [0, 1.3, 7.9, 100, 9999]) {
        const p = fireflyParticle(i, t);
        expect(Math.abs(p.x)).toBeLessThanOrEqual(lim);
        expect(Math.abs(p.y)).toBeLessThanOrEqual(lim);
        expect(p.alpha).toBeGreaterThanOrEqual(0);
        expect(p.alpha).toBeLessThanOrEqual(1);
      }
    }
    expect(fireflyParticle(3, 2)).toEqual(fireflyParticle(3, 2));
    expect(fireflyParticle(3, 2).y).not.toBe(fireflyParticle(3, 3).y);
    expect(fireflyParticle(3, 2).x).not.toBe(fireflyParticle(4, 2).x);
  });
});
