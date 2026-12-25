import * as THREE from "three";

/** Mô tả một lớp (đã cắt sẵn từ ảnh gốc) trong tệp manifest public/mascot3d/<kind>.json */
export interface LayerSpec {
  id: string;
  file: string;
  /** vị trí/kích thước của lớp trên khung 400x400 (gốc trên-trái, y xuống) */
  x: number;
  y: number;
  w: number;
  h: number;
  order: number;
  parent: string | null;
  /** tâm xoay/co giãn của lớp, toạ độ khung ảnh */
  pivot: [number, number];
  blend: "normal" | "additive";
  /** hộp bao nội dung thật (alpha > 0.15) [x0,y0,x1,y1] trên khung ảnh, dùng để kiểm tra lọt khung */
  cb?: [number, number, number, number];
}

export interface DepthBlob {
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  h: number;
}

export interface Manifest {
  version: number;
  name: string;
  size: number;
  depth: DepthBlob[];
  layers: LayerSpec[];
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Kiểm tra manifest; ném lỗi mô tả nếu dị dạng (để component rơi về ảnh PNG). */
export function parseManifest(raw: unknown): Manifest {
  const m = raw as Partial<Manifest> | null;
  if (!m || typeof m !== "object") throw new Error("manifest rỗng");
  if (!isNum(m.size) || m.size <= 0) throw new Error("manifest: size sai");
  if (!Array.isArray(m.layers) || m.layers.length === 0) throw new Error("manifest: thiếu layers");
  if (!Array.isArray(m.depth)) throw new Error("manifest: thiếu depth");
  const ids = new Set<string>();
  for (const l of m.layers as LayerSpec[]) {
    if (typeof l.id !== "string" || typeof l.file !== "string") throw new Error("manifest: lớp thiếu id/file");
    if (ids.has(l.id)) throw new Error(`manifest: trùng id ${l.id}`);
    ids.add(l.id);
    if (![l.x, l.y, l.w, l.h, l.order].every(isNum) || l.w <= 0 || l.h <= 0) throw new Error(`manifest: số liệu lớp ${l.id} sai`);
    if (!Array.isArray(l.pivot) || l.pivot.length !== 2 || !l.pivot.every(isNum)) throw new Error(`manifest: pivot ${l.id} sai`);
  }
  for (const l of m.layers as LayerSpec[]) {
    if (l.parent !== null && !ids.has(l.parent)) throw new Error(`manifest: lớp ${l.id} có parent không tồn tại`);
  }
  return m as Manifest;
}

/** Bản đồ độ sâu tự dựng theo vùng (z dương = gần camera): tổng các cục lồi mượt. */
export function depthAt(blobs: DepthBlob[], x: number, y: number): number {
  let z = 0;
  for (const b of blobs) {
    const dx = (x - b.cx) / b.rx;
    const dy = (y - b.cy) / b.ry;
    const d2 = dx * dx + dy * dy;
    if (d2 < 1) {
      const k = 1 - d2;
      z += b.h * k * k; // đạo hàm 0 ở mép → không gãy
    }
  }
  return z;
}

export interface PuppetNode {
  spec: LayerSpec;
  /** nhóm đặt tại tâm xoay; áp transform (position/rotation/scale/visible) lên đây */
  group: THREE.Group;
  mesh: THREE.Mesh;
  /** vị trí gốc của group (so với cha) để cộng offset chuyển động */
  base: THREE.Vector3;
}

export interface Puppet {
  root: THREE.Group;
  nodes: Map<string, PuppetNode>;
  /** thêm một bản sao mờ (bóng chuyển động) vào cùng tâm xoay với lớp `id` */
  addGhost(id: string, opacity: number): THREE.Mesh;
  /** toạ độ thế giới của một điểm trên khung ảnh */
  toWorld(px: number, py: number): THREE.Vector2;
  dispose(): void;
}

const CELL = 8; // px mỗi ô lưới

/** Dựng nhân vật từ manifest. `textures` có thể bỏ trống (test trong node không cần WebGL). */
export function buildPuppet(manifest: Manifest, textures: Record<string, THREE.Texture | undefined> = {}): Puppet {
  const size = manifest.size;
  const toWorld = (px: number, py: number) => new THREE.Vector2(px - size / 2, size / 2 - py);
  const root = new THREE.Group();
  const nodes = new Map<string, PuppetNode>();

  const sorted = [...manifest.layers].sort((a, b) => a.order - b.order);
  for (const spec of sorted) {
    const pivot = toWorld(spec.pivot[0], spec.pivot[1]);
    const sx = Math.max(1, Math.ceil(spec.w / CELL));
    const sy = Math.max(1, Math.ceil(spec.h / CELL));
    const geo = new THREE.PlaneGeometry(spec.w, spec.h, sx, sy);
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const cx = spec.x + spec.w / 2 + pos.getX(i);
      const cy = spec.y + spec.h / 2 - pos.getY(i);
      const w = toWorld(cx, cy);
      pos.setXYZ(i, w.x - pivot.x, w.y - pivot.y, depthAt(manifest.depth, cx, cy));
    }
    pos.needsUpdate = true;
    const tex = textures[spec.id];
    const mat = new THREE.MeshBasicMaterial({
      map: tex ?? null,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      blending: spec.blend === "additive" ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = spec.order;
    mesh.frustumCulled = false;
    const group = new THREE.Group();
    group.add(mesh);
    group.position.set(pivot.x, pivot.y, 0);
    nodes.set(spec.id, { spec, group, mesh, base: new THREE.Vector3() });
  }

  // gắn cha–con (cha có thể có order lớn hơn con, vd. râu nằm dưới đầu)
  for (const n of nodes.values()) {
    const parent = n.spec.parent ? nodes.get(n.spec.parent) : undefined;
    if (parent) {
      const pp = toWorld(parent.spec.pivot[0], parent.spec.pivot[1]);
      const me = toWorld(n.spec.pivot[0], n.spec.pivot[1]);
      n.group.position.set(me.x - pp.x, me.y - pp.y, 0);
      parent.group.add(n.group);
    } else {
      root.add(n.group);
    }
    n.base.copy(n.group.position);
  }

  return {
    root,
    nodes,
    toWorld,
    addGhost(id, opacity) {
      const n = nodes.get(id);
      if (!n) throw new Error(`không có lớp ${id}`);
      const m = n.mesh.material as THREE.MeshBasicMaterial;
      const mat = m.clone();
      mat.opacity = opacity;
      const g = new THREE.Mesh(n.mesh.geometry, mat);
      g.renderOrder = n.spec.order;
      g.frustumCulled = false;
      n.group.add(g);
      return g;
    },
    dispose() {
      const seen = new Set<unknown>();
      root.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry && !seen.has(m.geometry)) {
          seen.add(m.geometry);
          m.geometry.dispose();
        }
        const mat = m.material as THREE.MeshBasicMaterial | undefined;
        if (mat && !seen.has(mat)) {
          seen.add(mat);
          if (mat.map && !seen.has(mat.map)) {
            seen.add(mat.map);
            mat.map.dispose();
          }
          mat.dispose();
        }
      });
    },
  };
}
