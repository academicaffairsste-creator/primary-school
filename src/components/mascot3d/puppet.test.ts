import * as THREE from "three";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FRAME_HALF, createFireflyAnimator, createTurtleAnimator, fireflyRestPose, turtleRestPose } from "./mascot-motion";
import { buildPuppet, depthAt, parseManifest, type Manifest } from "./puppet";
import { createFireflyRig, createTurtleRig } from "./puppet-rig";

const DIR = path.join(process.cwd(), "public", "mascot3d");
const load = (name: string): Manifest => parseManifest(JSON.parse(fs.readFileSync(path.join(DIR, name + ".json"), "utf8")));

function pngSize(file: string) {
  const b = fs.readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

/** Hộp bao (thế giới) của nội dung thật: 4 góc `cb` của mỗi lớp qua transform hiện tại (bao gồm cả lưới có độ sâu). */
function extent(m: Manifest, p: ReturnType<typeof buildPuppet>) {
  p.root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  for (const l of m.layers) {
    const n = p.nodes.get(l.id)!;
    if (!n.group.visible || !l.cb) continue;
    const pv = p.toWorld(l.pivot[0], l.pivot[1]);
    const [x0, y0, x1, y1] = l.cb;
    for (const [cx, cy] of [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]) {
      const w = p.toWorld(cx, cy);
      box.expandByPoint(new THREE.Vector3(w.x - pv.x, w.y - pv.y, 0).applyMatrix4(n.mesh.matrixWorld));
    }
  }
  return box;
}

describe("manifest", () => {
  it.each(["turtle", "firefly"])("%s: hợp lệ, tệp PNG tồn tại và đúng kích thước", (name) => {
    const m = load(name);
    expect(m.size).toBe(400);
    for (const l of m.layers) {
      expect(l.cb, l.id).toHaveLength(4);
      const f = path.join(DIR, l.file);
      expect(fs.existsSync(f), l.file).toBe(true);
      const s = pngSize(f);
      expect([s.w, s.h], l.file).toEqual([l.w, l.h]);
      expect(l.x + l.w).toBeLessThanOrEqual(400);
      expect(l.y + l.h).toBeLessThanOrEqual(400);
    }
  });
  it("parseManifest từ chối dữ liệu dị dạng", () => {
    expect(() => parseManifest(null)).toThrow();
    expect(() => parseManifest({ size: 400, depth: [], layers: [] })).toThrow();
    const m = load("turtle");
    expect(() => parseManifest({ ...m, layers: [...m.layers, m.layers[0]] })).toThrow(/trùng/);
    expect(() => parseManifest({ ...m, layers: [{ ...m.layers[1], parent: "ma" }] })).toThrow(/parent/);
    expect(() => parseManifest({ ...m, layers: [{ ...m.layers[0], w: -1 }] })).toThrow();
  });
  it("rùa có đủ phần cử động riêng; đom đóm có đủ phần", () => {
    const t = load("turtle").layers.map((l) => l.id);
    for (const id of ["base", "head", "legL", "legR", "pupilL", "pupilR", "hlL", "hlR", "lidL", "lidR"]) expect(t).toContain(id);
    const f = load("firefly").layers.map((l) => l.id);
    for (const id of ["base", "head", "belly", "antL", "antR", "wingLU", "wingLD", "wingRU", "wingRD", "lidL", "lidR", "pupilL", "hlL"]) expect(f).toContain(id);
  });
});

describe("depthAt", () => {
  it("đầu nhô nhất, mai lùi sau; ngoài mọi cục = 0; liên tục ở mép", () => {
    const m = load("turtle");
    expect(depthAt(m.depth, 250, 135)).toBeGreaterThan(30);
    expect(depthAt(m.depth, 60, 230)).toBeLessThan(-10);
    expect(depthAt(m.depth, 395, 5)).toBe(0);
    const b = m.depth[0];
    expect(Math.abs(depthAt([b], b.cx + b.rx * 0.9999, b.cy))).toBeLessThan(0.01);
  });
});

describe("buildPuppet (không cần WebGL)", () => {
  it("dựng đủ lớp, cha–con đúng, lưới mịn có độ sâu", () => {
    const m = load("turtle");
    const p = buildPuppet(m);
    expect(p.nodes.size).toBe(m.layers.length);
    expect(p.nodes.get("pupilL")!.group.parent).toBe(p.nodes.get("head")!.group);
    expect(p.nodes.get("head")!.group.parent).toBe(p.nodes.get("base")!.group);
    const head = p.nodes.get("head")!.mesh.geometry.getAttribute("position");
    let zmax = -Infinity;
    for (let i = 0; i < head.count; i++) zmax = Math.max(zmax, head.getZ(i));
    expect(zmax).toBeGreaterThan(30);
    expect(head.count).toBeGreaterThan(500); // lưới mịn
    p.dispose();
  });
  it("dispose giải phóng toàn bộ geometry + material", () => {
    for (const name of ["turtle", "firefly"]) {
      const p = buildPuppet(load(name));
      let g = 0;
      let mt = 0;
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      p.root.traverse((o) => {
        const me = o as THREE.Mesh;
        if (me.geometry) geos.add(me.geometry);
        if (me.material) mats.add(me.material as THREE.Material);
      });
      geos.forEach((x) => x.addEventListener("dispose", () => g++));
      mats.forEach((x) => x.addEventListener("dispose", () => mt++));
      p.dispose();
      expect([g, mt]).toEqual([geos.size, mats.size]);
    }
  });
  it("dáng nghỉ khớp ảnh gốc: các lớp chồng nhau đúng chỗ (hộp bao ≈ 400x400 khung gốc)", () => {
    for (const name of ["turtle", "firefly"] as const) {
      const m = load(name);
      const p = buildPuppet(m);
      if (name === "turtle") createTurtleRig(p).apply(turtleRestPose());
      else createFireflyRig(p).apply(fireflyRestPose());
      const box = extent(m, p);
      expect(box.min.x).toBeGreaterThan(-200);
      expect(box.max.x).toBeLessThan(200);
      expect(box.min.x).toBeLessThan(-150);
      expect(box.max.x).toBeGreaterThan(150);
      expect(box.max.y - box.min.y).toBeGreaterThan(250);
      p.dispose();
    }
  });
});

describe("nhân vật luôn nằm trọn trong khung ở mọi pha", () => {
  it("rùa: quét 40s kèm nhảy và con trỏ ở các góc", () => {
    const m = load("turtle");
    const p = buildPuppet(m);
    const rig = createTurtleRig(p);
    const anim = createTurtleAnimator(9);
    anim.poke(5);
    anim.poke(17.5);
    let maxExt = 0;
    for (let t = 0, i = 0; t < 40; t += 1 / 30, i++) {
      rig.apply(anim.step(t, 1 / 30, { x: i % 90 < 45 ? 1 : -1, y: i % 70 < 35 ? 1 : -1 }));
      const b = extent(m, p);
      maxExt = Math.max(maxExt, Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.y), Math.abs(b.max.y));
    }
    expect(maxExt).toBeLessThan(FRAME_HALF);
    p.dispose();
  });
  it("đom đóm: quét 40s kèm bấm (xoay vòng) và vỗ cánh", () => {
    const m = load("firefly");
    const p = buildPuppet(m);
    const rig = createFireflyRig(p);
    const anim = createFireflyAnimator(9);
    anim.poke(6);
    anim.poke(25);
    let maxExt = 0;
    for (let t = 0; t < 40; t += 1 / 30) {
      rig.apply(anim.step(t, 1 / 30, { x: Math.sin(t), y: Math.cos(t * 1.3) }));
      const b = extent(m, p);
      maxExt = Math.max(maxExt, Math.abs(b.min.x), Math.abs(b.max.x), Math.abs(b.min.y), Math.abs(b.max.y));
    }
    expect(maxExt).toBeLessThan(FRAME_HALF);
    p.dispose();
  });
});
