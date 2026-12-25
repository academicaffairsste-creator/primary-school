import * as THREE from "three";
import {
  FIREFLY_PARTICLE_COUNT,
  FRAME_HALF,
  STATIC_TIME,
  createFireflyAnimator,
  createFrameLimiter,
  createTurtleAnimator,
  fireflyParticle,
  fireflyRestPose,
  fitBoxDistance,
  normalizePointer,
  shouldRun,
  smoothToward,
  turtleRestPose,
  type FireflyPose,
  type MascotKind,
  type TurtlePose,
} from "./mascot-motion";
import { buildPuppet, parseManifest, type Puppet } from "./puppet";
import { createFireflyRig, createTurtleRig } from "./puppet-rig";

export interface MascotHandle {
  setAnimated(animated: boolean): void;
  dispose(): void;
}

export interface MountOptions {
  animated: boolean;
  /** WebGL không có / tải lớp lỗi / mất context → component hiện lại ảnh PNG */
  onFail: () => void;
  onReady?: () => void;
  fps?: number;
}

const FOV = 22;
const MAX_FPS = 30;
/** Canvas tràn ra ngoài khung bố cục mỗi cạnh 10% (tổng 120%) để nhân vật to bằng ảnh gốc mà vẫn không bị cắt khi nhảy/vỗ cánh. */
export const OVERSCAN = 0.2;
const ASSET_DIR = "/mascot3d/";

function glowTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.2, "rgba(255,255,255,0.6)");
  g.addColorStop(0.55, "rgba(255,255,255,0.15)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function loadTexture(url: string): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (t) => {
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = 4;
        t.minFilter = THREE.LinearMipmapLinearFilter;
        t.generateMipmaps = true;
        resolve(t);
      },
      undefined,
      () => reject(new Error("không tải được " + url)),
    );
  });
}

/** Dựng canvas WebGL trong `host` và chạy linh vật. Trả về null nếu không có WebGL. */
export function mountMascot(host: HTMLElement, kind: MascotKind, opts: MountOptions): MascotHandle | null {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    return null;
  }
  const canvas = renderer.domElement;
  const pad = (OVERSCAN / 2) * 100;
  canvas.style.cssText = `position:absolute;left:-${pad}%;top:-${pad}%;width:${100 + 2 * pad}%;height:${100 + 2 * pad}%;display:block;pointer-events:none;opacity:0;transition:opacity 320ms ease;`;
  host.style.cursor = "pointer";
  host.style.touchAction = "manipulation";
  host.appendChild(canvas);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 6000);
  const tilt = new THREE.Group(); // nghiêng nhẹ theo chuột → thấy khối nhờ bản đồ độ sâu
  scene.add(tilt);

  const ptr = { x: 0, y: 0 };
  const tiltS = { x: 0, y: 0 };
  let disposed = false;
  let ready = false;
  let animated = opts.animated;
  let tabHidden = typeof document !== "undefined" && document.hidden;
  let onScreen = true;
  let raf = 0;
  let lastNow = 0;
  let clock = STATIC_TIME;
  const limiter = createFrameLimiter(opts.fps ?? MAX_FPS);

  let puppet: Puppet | null = null;
  let drawFn: ((dt: number, still: boolean) => void) | null = null;
  const extraDispose: (() => void)[] = [];

  const draw = (dt: number, still = false) => {
    if (disposed || !ready || !drawFn) return;
    drawFn(dt, still);
    renderer.render(scene, camera);
  };

  const resize = () => {
    const w = Math.round(host.clientWidth * (1 + OVERSCAN));
    const h = Math.round(host.clientHeight * (1 + OVERSCAN));
    if (w < 2 || h < 2) return;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0, 0, fitBoxDistance(FRAME_HALF, FOV, camera.aspect));
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    draw(0, !animated);
  };

  const loop = (now: number) => {
    raf = 0;
    if (disposed || !shouldRun({ animate: animated, tabHidden, onScreen })) return;
    raf = requestAnimationFrame(loop);
    if (!limiter.shouldRender(now)) return;
    const dt = Math.min(0.1, lastNow ? (now - lastNow) / 1000 : 0);
    lastNow = now;
    clock += dt;
    draw(dt);
  };

  const sync = () => {
    const run = ready && shouldRun({ animate: animated, tabHidden, onScreen });
    if (run && !raf) {
      lastNow = 0;
      limiter.reset();
      raf = requestAnimationFrame(loop);
    } else if (!run && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const onVisibility = () => {
    tabHidden = document.hidden;
    sync();
  };
  const onMove = (e: PointerEvent) => {
    const p = normalizePointer(e.clientX, e.clientY, host.getBoundingClientRect());
    ptr.x = p.x;
    ptr.y = p.y;
  };
  const onLeave = () => {
    ptr.x = 0;
    ptr.y = 0;
  };
  let poke: (t: number) => void = () => {};
  const onDown = () => {
    if (animated) poke(clock);
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    teardown();
    opts.onFail();
  };

  const ro = new ResizeObserver(resize);
  ro.observe(host);
  const io = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1]?.isIntersecting ?? true;
    sync();
  });
  io.observe(host);
  document.addEventListener("visibilitychange", onVisibility);
  host.addEventListener("pointermove", onMove);
  host.addEventListener("pointerleave", onLeave);
  host.addEventListener("pointerdown", onDown);
  canvas.addEventListener("webglcontextlost", onLost);

  function teardown() {
    if (disposed) return;
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    ro.disconnect();
    io.disconnect();
    document.removeEventListener("visibilitychange", onVisibility);
    host.removeEventListener("pointermove", onMove);
    host.removeEventListener("pointerleave", onLeave);
    host.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("webglcontextlost", onLost);
    puppet?.dispose();
    extraDispose.forEach((f) => f());
    renderer.dispose();
    renderer.forceContextLoss();
    host.style.cursor = "";
    host.style.touchAction = "";
    canvas.remove();
  }

  // ---- tải manifest + lớp, rồi dựng
  const base = ASSET_DIR + kind;
  (async () => {
    const manifest = parseManifest(await (await fetch(base + ".json")).json());
    const loaded: THREE.Texture[] = [];
    const textures: Record<string, THREE.Texture> = {};
    try {
      await Promise.all(
        manifest.layers.map(async (l) => {
          const t = await loadTexture(ASSET_DIR + l.file);
          loaded.push(t);
          textures[l.id] = t;
        }),
      );
    } catch (e) {
      loaded.forEach((t) => t.dispose());
      throw e;
    }
    if (disposed) {
      loaded.forEach((t) => t.dispose());
      return;
    }
    puppet = buildPuppet(manifest, textures);
    tilt.add(puppet.root);

    if (kind === "turtle") {
      const rig = createTurtleRig(puppet);
      const anim = createTurtleAnimator();
      poke = (t) => anim.poke(t);
      const rest = turtleRestPose();
      drawFn = (dt, still) => {
        const pose: TurtlePose = still ? rest : anim.step(clock, dt, ptr);
        rig.apply(pose);
        applyTilt(dt, still);
      };
    } else {
      const rig = createFireflyRig(puppet);
      const anim = createFireflyAnimator();
      poke = (t) => anim.poke(t);
      const glowTex = glowTexture();
      extraDispose.push(() => glowTex.dispose());
      const mkSprite = (color: string, order: number) => {
        const sp = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, opacity: 0.5 }),
        );
        sp.renderOrder = order;
        extraDispose.push(() => sp.material.dispose());
        return sp;
      };
      const aura = mkSprite("#7fe03a", -1);
      puppet.root.add(aura);
      const bloom = mkSprite("#e6ff7a", 3.5);
      const belly = puppet.nodes.get("belly")!;
      const bp = puppet.toWorld(183, 311);
      const pv = puppet.toWorld(belly.spec.pivot[0], belly.spec.pivot[1]);
      bloom.position.set(bp.x - pv.x, bp.y - pv.y, 12);
      belly.group.add(bloom);
      rig.extras.aura = aura;
      rig.extras.bloom = bloom;
      aura.position.set(0, -10, -20);

      // hạt sáng
      const N = FIREFLY_PARTICLE_COUNT;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      geo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
      const pm = new THREE.PointsMaterial({
        size: 16,
        map: glowTex,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        sizeAttenuation: true,
      });
      const pts = new THREE.Points(geo, pm);
      pts.frustumCulled = false;
      pts.renderOrder = 30;
      puppet.root.add(pts);
      extraDispose.push(() => {
        geo.dispose();
        pm.dispose();
      });
      const rest = fireflyRestPose();
      drawFn = (dt, still) => {
        const pose: FireflyPose = still ? rest : anim.step(clock, dt, ptr);
        rig.apply(pose);
        const pos = geo.getAttribute("position") as THREE.BufferAttribute;
        const col = geo.getAttribute("color") as THREE.BufferAttribute;
        for (let i = 0; i < N; i++) {
          const p = fireflyParticle(i, clock);
          const a = p.alpha * (0.6 + 0.4 * Math.min(1.5, pose.glow));
          pos.setXYZ(i, p.x, p.y, 30);
          col.setXYZ(i, 0.78 * a, 1 * a, 0.35 * a);
        }
        pos.needsUpdate = true;
        col.needsUpdate = true;
        applyTilt(dt, still);
      };
    }
    ready = true;
    resize();
    draw(0, !animated);
    sync();
    // hiện canvas sau khi đã có khung đầu; hai khung rAF để chắc chắn đã vẽ
    requestAnimationFrame(() => {
      if (disposed) return;
      canvas.style.opacity = "1";
      opts.onReady?.();
    });
  })().catch(() => {
    if (!disposed) {
      teardown();
      opts.onFail();
    }
  });

  function applyTilt(dt: number, still: boolean) {
    tiltS.x = smoothToward(tiltS.x, still ? 0 : ptr.x, dt || 0.016, 5);
    tiltS.y = smoothToward(tiltS.y, still ? 0 : ptr.y, dt || 0.016, 5);
    tilt.rotation.y = tiltS.x * 0.14;
    tilt.rotation.x = -tiltS.y * 0.1;
  }

  return {
    setAnimated(a) {
      animated = a;
      if (!a) {
        clock = STATIC_TIME;
        ptr.x = ptr.y = 0;
        draw(0, true);
      }
      sync();
    },
    dispose: teardown,
  };
}
