import numpy as np
from lib import *

SRC = "../../public/placeholders/p03-linh-vat-dem.png"
HEAD_E = (198, 188, 92, 77)
EYES = {"L": (143, 201, 30, 34), "R": (251, 181, 31, 36)}
HL = {"L": (148, 184), "R": (235, 167)}
ANT = {
    "antL": [(163, 121), (152, 100), (137, 85), (120, 77), (104, 75)],
    "antR": [(202, 118), (206, 100), (215, 80), (230, 62), (246, 52)],
}
WINGS = {
    "wingLU": ([(112, 212), (95, 190), (60, 170), (25, 158), (15, 175), (30, 205), (55, 235), (85, 252), (115, 262)], (112, 232)),
    "wingLD": ([(118, 250), (95, 248), (65, 252), (58, 275), (75, 298), (105, 303), (135, 295), (145, 272)], (120, 258)),
    "wingRU": ([(236, 222), (262, 200), (300, 178), (350, 160), (392, 152), (396, 175), (370, 215), (330, 245), (285, 262), (240, 268)], (240, 250)),
    "wingRD": ([(240, 262), (280, 262), (300, 285), (295, 303), (270, 308), (245, 295), (238, 280)], (242, 268)),
}
TORSO = [(140, 258), (165, 272), (200, 276), (232, 268), (248, 262), (250, 300), (244, 320), (232, 330), (215, 345), (183, 350), (150, 342), (128, 320), (126, 292), (118, 274), (128, 262)]
BELLY_C = (183, 310, 50, 33)


def unmix(rgb, bg, alpha):
    a = np.maximum(alpha, 1e-3)[..., None]
    c = (rgb - bg * (1 - a)) / a
    return np.clip(c, 0, 1)


def build():
    im = load(SRC)
    rgb, a = im[..., :3].copy(), im[..., 3]
    # đáy bụng bị thanh ngang của ảnh gốc cắt phẳng (từ y≈338): lật gương phần phía trên để vẽ tiếp thành quả trứng tròn
    # vẽ lại phần dưới bụng theo dạng trứng phát sáng (tô theo khoảng cách tới tâm), hoà dần vào ảnh gốc từ y≈320
    _yy = np.arange(N)[:, None] * np.ones((1, N))
    _xx = np.ones((N, 1)) * np.arange(N)[None, :]
    r = np.sqrt(((_xx - 183) / 54.0) ** 2 + ((_yy - 307) / 37.0) ** 2)
    core_c, rim_c = np.array([0.90, 0.97, 0.46]), np.array([0.30, 0.50, 0.10])
    t_ = smoothstep(0.66, 1.0, r)[..., None]
    synth = core_c * (1 - t_) + rim_c * t_
    wsy = (smoothstep(312, 330, _yy) * (_xx > 105) * (_xx < 262))[..., None]
    rgb = rgb * (1 - wsy) + synth * wsy
    L = luma(rgb)
    yy = np.arange(N)[:, None] * np.ones((1, N))
    xx = np.ones((N, 1)) * np.arange(N)[None, :]

    # ---- ước lượng nền trơn (không có nhân vật)
    gen_all = ellipse_mask(*HEAD_E[:2], HEAD_E[2] + 14, HEAD_E[3] + 14) > 0.02
    for poly, _ in WINGS.values():
        gen_all |= poly_mask(poly, 1) > 0.02
    gen_all |= poly_mask(TORSO, 1) > 0.02
    gen_all |= ellipse_mask(183, 311, 70, 50) > 0.02
    for poly in ANT.values():
        gen_all |= poly_mask(poly, 5) > 0.02
    gen_all = ndi.binary_dilation(gen_all, iterations=8)
    valid = (a > 0.85) & ~gen_all
    bg = diffuse_fill(rgb * valid[..., None], ~valid, sigma=6.0, iters=400)

    delta = np.abs(rgb - bg).max(-1)
    delta_pos = np.clip(rgb - bg, 0, None).max(-1)  # chỉ phần sáng hơn nền (cánh, quầng)

    def contrast_alpha(lo=0.025, hi=0.12, gain=1.0, positive=False):
        d = delta_pos if positive else delta
        return np.clip((d - lo) / (hi - lo), 0, 1) * gain

    layers = []
    # ---- cánh: cánh trái lành hơn → cánh phải là bản lật gương (đối xứng như ảnh gốc, hết rách)
    wing_order = {"wingLD": 0, "wingRD": 0, "wingLU": 1, "wingRU": 1}
    TINT = np.array([0.55, 0.85, 0.35], np.float32)
    made = {}
    for k in ("wingLU", "wingLD"):
        poly, piv = WINGS[k]
        gen = poly_mask(poly, 2.5)
        lo = 0.035 if k.endswith("D") else 0.025
        al = np.clip(contrast_alpha(lo, 0.10, positive=True) * gen * 1.25, 0, 1)
        al = np.where(al < 0.08, 0, al)
        c = unmix(rgb, bg, al)
        # pixel alpha thấp: kéo màu về xanh cánh (hết viền xám trắng)
        w = np.clip(al / 0.45, 0, 1)[..., None]
        c = c * w + (TINT * np.clip(luma(c), 0.25, 0.8)[..., None] / 0.55) * (1 - w)
        al = despeckle(al, 0.03, 40)
        made[k] = (np.clip(c, 0, 1), al, piv)
        layers.append(dict(id=k, rgb=made[k][0], alpha=al, order=wing_order[k], parent="base", pivot=piv))
    for src, dst in (("wingLU", "wingRU"), ("wingLD", "wingRD")):
        c, al, piv = made[src]
        layers.append(dict(id=dst, rgb=c[:, ::-1].copy(), alpha=al[:, ::-1].copy(), order=wing_order[dst], parent="base", pivot=(399 - piv[0], piv[1])))

    # ---- thân nền (đầu + ngực + tay) ; bụng tối đi
    head_core = ellipse_mask(*HEAD_E, rot=0.0, feather=1.2)
    head_gen = ellipse_mask(HEAD_E[0], HEAD_E[1], HEAD_E[2] + 3, HEAD_E[3] + 3, feather=2.0)
    torso_core = poly_mask(TORSO, 1.5)
    torso_gen = poly_mask(TORSO, 7.0)
    bel_gen = ellipse_mask(BELLY_C[0], BELLY_C[1], BELLY_C[2] + 16, BELLY_C[3] + 14, feather=3.0)
    core = np.maximum(head_core, torso_core * (1 - ellipse_mask(*BELLY_C, feather=3.0)))
    gen = np.maximum(torso_gen, bel_gen)
    al_b = np.maximum(core, contrast_alpha(0.03, 0.14) * gen)
    # bụng trong nền: tối đi (làm tối khi bụng "tắt")
    bel_core = ellipse_mask(*BELLY_C, feather=2.0)
    bel_ring = ellipse_mask(BELLY_C[0], BELLY_C[1], BELLY_C[2] + 8, BELLY_C[3] + 6, feather=3.0)
    dim = np.clip(0.16 * rgb + 0.84 * bg + np.array([0.0, 0.02, 0.0]), 0, 1)
    rgb_dim = rgb * (1 - bel_ring[..., None]) + dim * bel_ring[..., None]
    al_b = np.maximum(al_b, bel_ring * 0.9)
    egg = ellipse_mask(BELLY_C[0], BELLY_C[1] + 3, BELLY_C[2] + 14, BELLY_C[3] + 7, feather=2.5)
    low = (yy > 322)
    al_b = np.where(low & (xx > 110) & (xx < 260), al_b * egg, al_b)
    layers.append(dict(id="base", rgb=unmix(rgb_dim, bg, al_b), alpha=al_b, order=2, parent=None, pivot=(200, 200)))

    # ---- bụng sáng
    bgen = ellipse_mask(BELLY_C[0], BELLY_C[1], BELLY_C[2] + 12, BELLY_C[3] + 11, feather=3.0)
    bal = np.clip(contrast_alpha(0.05, 0.25) * bgen, 0, 1)
    arm_cut = poly_mask([(236, 258), (252, 258), (252, 322), (240, 326), (234, 300)], 1.5)  # tay phải che bụng
    bal = bal * (1 - arm_cut) * ellipse_mask(BELLY_C[0], BELLY_C[1] + 3, BELLY_C[2] + 14, BELLY_C[3] + 7, feather=2.5)
    layers.append(dict(id="belly", rgb=unmix(rgb, bg, bal), alpha=bal, order=3, parent="base", pivot=(190, 290)))

    # ---- đầu
    hal = ellipse_mask(HEAD_E[0], HEAD_E[1], HEAD_E[2] + 1.5, HEAD_E[3] + 1.5, feather=1.0)
    hal = hal * (1 - smoothstep(255, 275, yy) * 0)  # giữ nguyên đáy đầu
    # đốm sáng trong mắt lấp bằng màu tròng
    hl_all = np.zeros((N, N), bool)
    hl_sets = {}
    for k, (cx, cy) in HL.items():
        sel = (np.hypot(xx - cx, yy - cy) < 9) & (L > 0.78)
        sel = ndi.binary_dilation(sel, iterations=1)
        hl_sets[k] = sel
        hl_all |= sel
    rgb_nohl = diffuse_fill(rgb, hl_all, sigma=2.0)
    layers.append(dict(id="head", rgb=unmix(rgb_nohl, bg, hal), alpha=hal, order=4, parent="base", pivot=(198, 262)))

    # ---- râu
    for k, pts in ANT.items():
        band = poly_mask(pts, 0) * 0
        # dải quanh đường râu
        from PIL import Image, ImageDraw
        im2 = Image.new("L", (N * 4, N * 4), 0)
        ImageDraw.Draw(im2).line([(x * 4, y * 4) for x, y in pts], fill=255, width=4 * 15, joint="curve")
        band = np.array(im2.resize((N, N), Image.LANCZOS)).astype(np.float32) / 255.0
        from PIL import ImageDraw as _D
        im3 = Image.fromarray((band * 255).astype("uint8")).resize((N * 4, N * 4))
        for (px, py), r in ((pts[0], 8), (pts[-1], 12)):  # chân râu và đầu râu tròn (có đốm sáng)
            _D.Draw(im3).ellipse([(px - r) * 4, (py - r) * 4, (px + r) * 4, (py + r) * 4], fill=255)
        band = np.array(im3.resize((N, N), Image.LANCZOS)).astype(np.float32) / 255.0
        band = soft(band, 1.2)
        # loại phần dính đầu
        band = band * (1 - ellipse_mask(*HEAD_E, feather=1.5))
        al = np.clip(contrast_alpha(0.03, 0.16) * band, 0, 1)
        layers.append(dict(id=k, rgb=unmix(rgb, bg, al), alpha=al, order=1, parent="head", pivot=pts[0]))

    # ---- mắt
    order = 5
    for k, (cx, cy, rx, ry) in EYES.items():
        eye_m = ellipse_mask(cx, cy, rx, ry, feather=0.8)
        iris = (L < 0.40) & (ellipse_mask(cx, cy, rx - 2, ry - 2) > 0.5)
        iris = ndi.binary_closing(iris, iterations=2)
        iris = ndi.binary_fill_holes(iris)
        pupil_a = soft(iris.astype(np.float32), 1.0) * hal
        hl_a = soft(hl_sets[k].astype(np.float32), 0.7) * hal
        # mi: màu thân đầu (tối) dốc từ trán xuống má + đường mi nhắm sẫm ở mép dưới
        fore = np.median(rgb_nohl[150:165, 190:210].reshape(-1, 3), axis=0)
        cheek = np.median(rgb_nohl[222:236, 175:195].reshape(-1, 3), axis=0)
        tt = np.clip((yy - (cy - ry)) / (2 * ry), 0, 1)[..., None]
        lid_rgb = fore * (1 - tt) + cheek * tt
        edge = (eye_m > 0.3) & ~ndi.binary_erosion(eye_m > 0.3, iterations=3, structure=np.array([[0, 0, 0], [0, 1, 0], [0, 1, 0]], bool), border_value=1)
        lash = soft(edge.astype(np.float32), 0.9)[..., None]
        lid_rgb = lid_rgb * (1 - 0.8 * lash) + np.array([0.02, 0.07, 0.03]) * 0.8 * lash
        lid_a = eye_m * hal
        layers.append(dict(id="pupil" + k, rgb=unmix(rgb_nohl, bg, hal), alpha=pupil_a, order=order, parent="head", pivot=(cx, cy)))
        layers.append(dict(id="hl" + k, rgb=rgb, alpha=hl_a, order=order + 1, parent="head", pivot=(cx, cy)))
        layers.append(dict(id="lid" + k, rgb=lid_rgb, alpha=lid_a, order=order + 2, parent="head", pivot=(cx, cy - ry)))
        order += 3
    return layers, bg
