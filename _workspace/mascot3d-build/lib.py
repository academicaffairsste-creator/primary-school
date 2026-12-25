"""Tiện ích dựng lớp cho linh vật 3D (con rối 2.5D). Chạy: python build_layers.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi

N = 400
SS = 4  # siêu lấy mẫu khi vẽ mặt nạ


def load(path):
    return np.array(Image.open(path).convert("RGBA")).astype(np.float32) / 255.0


def poly_mask(pts, feather=1.5, size=N):
    im = Image.new("L", (size * SS, size * SS), 0)
    ImageDraw.Draw(im).polygon([(x * SS, y * SS) for x, y in pts], fill=255)
    im = im.resize((size, size), Image.LANCZOS)
    m = np.array(im).astype(np.float32) / 255.0
    return soft(m, feather)


def ellipse_mask(cx, cy, rx, ry, rot=0.0, feather=1.5, size=N):
    t = np.linspace(0, 2 * np.pi, 120)
    c, s = np.cos(rot), np.sin(rot)
    pts = [(cx + rx * np.cos(a) * c - ry * np.sin(a) * s, cy + rx * np.cos(a) * s + ry * np.sin(a) * c) for a in t]
    return poly_mask(pts, feather, size)


def soft(m, sigma):
    return ndi.gaussian_filter(m, sigma) if sigma > 0 else m


def diffuse_fill(rgb, hole, iters=200, sigma=3.0):
    """Lấp vùng `hole` (bool) bằng màu khuếch tán từ vùng xung quanh (normalized convolution)."""
    known = (~hole).astype(np.float32)
    out = rgb.copy()
    out[hole] = 0
    acc = out.copy()
    w = known.copy()
    for _ in range(iters):
        num = np.stack([ndi.gaussian_filter(acc[..., i] * w, sigma) for i in range(3)], -1)
        den = ndi.gaussian_filter(w, sigma)[..., None]
        est = num / np.maximum(den, 1e-6)
        newknown = np.clip(den[..., 0] * 6, 0, 1)
        fill = hole & (w < 0.999)
        acc[fill] = est[fill]
        w = np.where(hole, np.maximum(w, newknown), 1.0)
        if (w[hole] > 0.99).all():
            break
    res = rgb.copy()
    res[hole] = acc[hole]
    return res


def bleed(rgb, alpha, thresh=0.02):
    """Tràn màu ra vùng trong suốt (tránh viền tối khi lọc tuyến tính)."""
    opaque = alpha > thresh
    if opaque.all():
        return rgb
    idx = ndi.distance_transform_edt(~opaque, return_distances=False, return_indices=True)
    return rgb[idx[0], idx[1]]


def to_layer(rgb, alpha, pad=2):
    """Cắt theo bbox alpha>0.004, trả (RGBA uint8 array, x, y)."""
    ys, xs = np.where(alpha > 0.004)
    if len(xs) == 0:
        raise ValueError("lớp rỗng")
    x0, x1 = max(xs.min() - pad, 0), min(xs.max() + 1 + pad, N)
    y0, y1 = max(ys.min() - pad, 0), min(ys.max() + 1 + pad, N)
    rgbb = bleed(rgb, alpha)
    out = np.dstack([rgbb, alpha])[y0:y1, x0:x1]
    return (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), int(x0), int(y0)


def luma(rgb):
    return rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def defringe(rgb, a, erode=1, depth=3, sigma=0.8):
    """Khử viền sáng còn sót từ lúc tách nền: thu mép alpha ~1px, làm mềm, và tô lại màu các pixel sát mép
    bằng màu của pixel trong thân cách mép ≥ `depth` px."""
    solid = a > 0.5
    core = ndi.binary_erosion(solid, iterations=erode)
    a2 = soft(core.astype(np.float32), sigma)
    inner = ndi.binary_erosion(solid, iterations=depth)
    idx = ndi.distance_transform_edt(~inner, return_distances=False, return_indices=True)
    near = ndi.binary_dilation(~inner, iterations=0) & solid | ~solid
    out = rgb.copy()
    edge = ~inner
    out[edge] = rgb[idx[0][edge], idx[1][edge]]
    # giữ chi tiết cạnh bên trong: chỉ thay trong dải sát mép (≤ depth px), phần còn lại giữ nguyên
    return out, a2


def despeckle(alpha, thresh=0.05, min_area=80):
    lab, n = ndi.label(alpha > thresh)
    if n == 0:
        return alpha
    sizes = ndi.sum(np.ones_like(alpha), lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool)
    keep[1:] = sizes >= min_area
    return alpha * keep[lab]
