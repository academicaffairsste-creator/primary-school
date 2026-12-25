import numpy as np
from lib import *

SRC = "../../public/placeholders/p03-linh-vat-ngay.png"

LEG_L = [(165, 246), (140, 270), (134, 310), (137, 345), (143, 372), (155, 384), (200, 385), (222, 370), (228, 335), (226, 305), (212, 280), (200, 258), (185, 246)]
LEG_R = [(296, 248), (284, 270), (277, 300), (276, 335), (282, 358), (298, 371), (322, 373), (350, 368), (356, 345), (349, 315), (334, 283), (320, 262), (310, 248)]
HEAD = [(120, 235), (113, 190), (116, 140), (125, 95), (150, 60), (190, 30), (240, 18), (290, 22), (335, 45), (365, 85), (383, 130), (383, 165), (365, 195), (335, 215), (300, 240), (280, 256), (250, 262), (215, 262), (175, 260), (140, 256)]
HULL_L = [(150, 244), (252, 244), (254, 270), (252, 310), (240, 342), (190, 352), (140, 346), (120, 322), (120, 282), (134, 256)]
HULL_R = [(290, 244), (320, 244), (324, 262), (314, 290), (298, 318), (274, 338), (246, 344), (220, 330), (218, 300), (240, 268)]
EYE_BOX = {"L": (135, 105, 215, 180), "R": (280, 58, 352, 142)}


def build():
    im = load(SRC)
    rgb, a = defringe(im[..., :3], im[..., 3])
    L = luma(rgb)
    layers = []  # dicts: id, rgb, alpha, order, parent, pivot, blend

    # ---- mắt: mặt nạ tròng đen, đốm sáng, mi
    eyes = {}
    for k, (x0, y0, x1, y1) in EYE_BOX.items():
        box = np.zeros((N, N), bool)
        box[y0:y1, x0:x1] = True
        dark = (L < 0.42) & (a > 0.5) & box
        dark = ndi.binary_closing(dark, iterations=2)
        filled = ndi.binary_fill_holes(dark)
        lab, n = ndi.label(filled)
        sizes = ndi.sum(filled, lab, range(1, n + 1))
        filled = lab == (1 + int(np.argmax(sizes)))
        hl = filled & ~dark & (L > 0.8)
        hl = ndi.binary_dilation(hl, iterations=1)
        eyes[k] = dict(iris=filled, hl=hl & ndi.binary_dilation(filled, iterations=1))

    hl_all = np.zeros((N, N), bool)
    for k in eyes:
        hl_all |= eyes[k]["hl"]
    rgb_nohl = diffuse_fill(rgb, hl_all, sigma=2.0)

    # ---- chân: mặt nạ nở ra 3px (gồm cả viền khử răng cưa) để lớp nền không còn sợi viền thừa
    yy = np.arange(N)[:, None] * np.ones((1, N))
    xx = np.ones((N, 1)) * np.arange(N)[None, :]
    leg_masks = {}
    cores = {}
    for k, poly in (("legL", LEG_L), ("legR", LEG_R)):
        core = poly_mask(poly, 0.8) > 0.5
        cores[k] = core
        m = ndi.binary_dilation(core, iterations=3)
        leg_masks[k] = soft(m.astype(np.float32), 1.3) * a
    hole = (leg_masks["legL"] > 0.02) | (leg_masks["legR"] > 0.02)
    core_any = cores["legL"] | cores["legR"]
    base_rgb = diffuse_fill(rgb_nohl, hole, sigma=4.0)
    # trong thân chân: chỉ giữ phần "thân" lộ ra khi chân nhấc (vùng yếm/bụng), mép mềm; vòng viền 3px quanh chân giữ nguyên alpha gốc (không có khe)
    hull = np.maximum(poly_mask(HULL_L, 6.0), poly_mask(HULL_R, 6.0))
    base_a = np.where(hole, np.minimum(a, hull), a)
    # xoá hẳn đầu khỏi lớp nền: đầu tự có lớp riêng, nên không còn viền kép khi đầu nghiêng/xoay.
    # Chỉ giữ dải 14px sát mai (màu lan từ mai) để đầu dịch không lộ khe hở.
    head_poly = ndi.binary_dilation(poly_mask(HEAD, 0.8) > 0.5, iterations=3) & (yy < 226)
    rest_body = (a > 0.5) & ~head_poly
    near_body = ndi.binary_dilation(rest_body, iterations=14) & ((xx < 170) | (xx > 292))
    head_hole = head_poly
    base_rgb = diffuse_fill(base_rgb, head_hole, sigma=5.0)
    keep_band = soft((head_hole & near_body).astype(np.float32), 2.0)
    base_a = np.where(head_hole, keep_band * a, base_a)
    # lớp nền không để lại mảnh vụn
    base_a = despeckle(base_a, 0.05, 120)
    layers.append(dict(id="base", rgb=base_rgb, alpha=base_a, order=0, parent=None, pivot=(205, 385)))

    for k, poly, piv in (("legL", LEG_L, (188, 252)), ("legR", LEG_R, (304, 252))):
        m = leg_masks[k]
        # mép trên hoà vào thân (mờ dần phần vai)
        m = m * np.clip((yy - 246) / 18.0, 0, 1)
        layers.append(dict(id=k, rgb=rgb_nohl, alpha=m, order=1, parent="base", pivot=piv))

    # ---- đầu
    hm = soft(ndi.binary_dilation(poly_mask(HEAD, 0.8) > 0.5, iterations=3).astype(np.float32), 1.8) * a
    hm = hm * (1 - smoothstep(238, 262, yy))
    layers.append(dict(id="head", rgb=rgb_nohl, alpha=hm, order=3, parent="base", pivot=(250, 245)))

    # ---- mắt
    ordr = 4
    for k, (x0, y0, x1, y1) in EYE_BOX.items():
        iris = eyes[k]["iris"]
        eye_m = ndi.binary_dilation(iris, iterations=7)
        eye_soft = soft(eye_m.astype(np.float32), 1.2) * soft(ndi.binary_erosion(a > 0.95, iterations=3).astype(np.float32), 1.0)
        # mi: màu da lấy từ vòng quanh mắt (nửa trên → nửa dưới)
        ys, xs = np.where(iris)
        cy = ys.mean()
        ey, ex = np.where(eye_m)
        y_top, y_bot = ey.min(), ey.max()
        lid_rgb = diffuse_fill(rgb_nohl, ndi.binary_dilation(eye_m, iterations=3), sigma=3.0)
        # đường mi dưới đậm hơn
        edge = eye_m & ~ndi.binary_erosion(eye_m, iterations=4, structure=np.array([[0, 0, 0], [0, 1, 0], [0, 1, 0]], bool), border_value=1)
        lash = soft(edge.astype(np.float32), 1.0)[..., None] * np.array([0.42, 0.26, 0.16]) * 0.8
        lid_rgb = lid_rgb * (1 - lash.max(-1, keepdims=True) * 0.8) + lash * 0.8
        # chỉ phần nửa dưới của biên là mi đậm: giữ đơn giản
        pupil_a = soft(iris.astype(np.float32), 1.0) * a
        layers.append(dict(id="pupil" + k, rgb=rgb_nohl, alpha=pupil_a, order=ordr, parent="head", pivot=(float(xs.mean()), float(cy))))
        hl_a = soft(eyes[k]["hl"].astype(np.float32), 0.8) * a
        layers.append(dict(id="hl" + k, rgb=rgb, alpha=hl_a, order=ordr + 1, parent="head", pivot=(float(xs.mean()), float(cy))))
        layers.append(dict(id="lid" + k, rgb=lid_rgb, alpha=eye_soft, order=ordr + 2, parent="head", pivot=(float((ex.min() + ex.max()) / 2), float(y_top))))
        ordr += 3
    return layers
