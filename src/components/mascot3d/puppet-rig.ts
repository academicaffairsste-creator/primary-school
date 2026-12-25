import * as THREE from "three";
import type { FireflyPose, TurtlePose } from "./mascot-motion";
import type { Puppet, PuppetNode } from "./puppet";

function node(p: Puppet, id: string): PuppetNode {
  const n = p.nodes.get(id);
  if (!n) throw new Error(`thiếu lớp ${id}`);
  return n;
}

/** Đặt lại transform về dáng nghỉ rồi cộng chuyển động (offset tính theo pixel khung gốc). */
function place(n: PuppetNode, dx = 0, dy = 0, rotZ = 0, sx = 1, sy = 1, rotX = 0, rotY = 0) {
  n.group.position.set(n.base.x + dx, n.base.y + dy, 0);
  n.group.rotation.set(rotX, rotY, rotZ);
  n.group.scale.set(sx, sy, 1);
}

export interface TurtleRig {
  apply(pose: TurtlePose): void;
}

export function createTurtleRig(p: Puppet): TurtleRig {
  const base = node(p, "base");
  const head = node(p, "head");
  const legL = node(p, "legL");
  const legR = node(p, "legR");
  const eyes = (["L", "R"] as const).map((k) => ({
    pupil: node(p, "pupil" + k),
    hl: node(p, "hl" + k),
    lid: node(p, "lid" + k),
  }));
  return {
    apply(pose) {
      // gốc xoay của `base` là đáy thân (205,385): co giãn quanh đáy → thở, nhảy squash/stretch
      const breathSy = 1 + 0.013 * pose.breath;
      place(base, 0, pose.root.y, pose.rootRotZ, pose.root.sx * (1 - 0.004 * pose.breath), pose.root.sy * breathSy);
      place(head, pose.head.x, pose.head.y, pose.head.rotZ, 1, 1, pose.head.rotX, pose.head.rotY);
      place(legL, 0, 0, pose.legL);
      place(legR, 0, 0, pose.legR);
      eyes.forEach((e, i) => {
        place(e.pupil, pose.pupil.x, pose.pupil.y);
        place(e.hl, pose.hl.x, pose.hl.y);
        const lid = i === 0 ? pose.lidL : pose.lidR;
        place(e.lid, 0, 0, 0, 1, Math.max(0.0001, lid));
        e.lid.group.visible = lid > 0.02;
      });
    },
  };
}

export interface FireflyRig {
  apply(pose: FireflyPose): void;
  /** các hiệu ứng cộng thêm (sprite) do scene gắn vào */
  extras: { bloom?: THREE.Sprite; aura?: THREE.Sprite };
  ghosts: THREE.Mesh[];
}

export function createFireflyRig(p: Puppet): FireflyRig {
  const base = node(p, "base");
  const head = node(p, "head");
  const belly = node(p, "belly");
  const antL = node(p, "antL");
  const antR = node(p, "antR");
  const wings = {
    LU: node(p, "wingLU"),
    LD: node(p, "wingLD"),
    RU: node(p, "wingRU"),
    RD: node(p, "wingRD"),
  };
  const ghosts = (["LU", "LD", "RU", "RD"] as const).map((k) => p.addGhost(wings[k].spec.id, 0.3));
  const eyes = (["L", "R"] as const).map((k) => ({
    pupil: node(p, "pupil" + k),
    hl: node(p, "hl" + k),
    lid: node(p, "lid" + k),
  }));
  const wingList = [wings.LU, wings.LD, wings.RU, wings.RD];
  const rig: FireflyRig = {
    extras: {},
    ghosts,
    apply(pose) {
      const { x, y, rotZ } = pose.fly;
      place(base, x, y, rotZ);
      // cánh (con của thân, nên bay/nghiêng cùng thân): vỗ bằng xoay trục dọc (co lại như thật) + nâng nhẹ
      const w = pose.wing;
      place(wings.LU, 0, 0, -w.lift, 1, 1, 0, w.rotY);
      place(wings.RU, 0, 0, w.lift, 1, 1, 0, -w.rotY);
      place(wings.LD, 0, 0, -w.liftLow, 1, 1, 0, w.rotYLow);
      place(wings.RD, 0, 0, w.liftLow, 1, 1, 0, -w.rotYLow);
      // bóng chuyển động: ngược pha, mờ → cánh vỗ nhanh trông "nhoè" tự nhiên
      const gOpa = 0.2 + 0.12 * Math.abs(w.rotY);
      ghosts.forEach((g, i) => {
        g.rotation.y = -1.9 * wingList[i].group.rotation.y;
        (g.material as THREE.MeshBasicMaterial).opacity = gOpa;
      });
      place(head, 0, pose.head.y, pose.head.rotZ, 1, 1, pose.head.rotX, pose.head.rotY);
      place(belly, 0, 0);
      (belly.mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, pose.glow);
      place(antL, 0, 0, pose.antL);
      place(antR, 0, 0, pose.antR);
      eyes.forEach((e, i) => {
        place(e.pupil, pose.pupil.x, pose.pupil.y);
        place(e.hl, pose.hl.x, pose.hl.y);
        const lid = i === 0 ? pose.lidL : pose.lidR;
        place(e.lid, 0, 0, 0, 1, Math.max(0.0001, lid));
        e.lid.group.visible = lid > 0.02;
      });
      const { bloom, aura } = rig.extras;
      if (bloom) {
        (bloom.material as THREE.SpriteMaterial).opacity = Math.max(0, Math.min(1, 0.15 + pose.glow * 0.7));
        bloom.scale.setScalar(110 + pose.glow * 55 + pose.flare * 110);
      }
      if (aura) {
        (aura.material as THREE.SpriteMaterial).opacity = Math.max(0, Math.min(0.9, 0.16 + pose.glow * 0.24 + pose.flare * 0.5));
        aura.scale.setScalar(300 + pose.flare * 90);
        aura.position.x = x * 0.6;
        aura.position.y = y * 0.6;
      }
    },
  };
  return rig;
}
