"""Dựng các lớp PNG + manifest cho linh vật 3D (con rối 2.5D) từ hai ảnh gốc trong public/placeholders.

Chạy từ thư mục này:  python build_layers.py
Kết quả: public/mascot3d/{turtle,firefly}.json + {turtle,firefly}-<lớp>.png
Cần: pillow, numpy, scipy.
"""
import json, os
import numpy as np
from PIL import Image
from lib import to_layer
import turtle, firefly

OUT = os.path.join(os.path.dirname(__file__), "..", "..", "public", "mascot3d")

DEPTH = {
    "turtle": [
        dict(cx=250, cy=135, rx=135, ry=115, h=42),   # đầu nhô nhất
        dict(cx=182, cy=320, rx=48, ry=70, h=26),     # chân trước trái
        dict(cx=315, cy=315, rx=45, ry=70, h=26),     # chân trước phải
        dict(cx=85, cy=230, rx=78, ry=115, h=-30),    # mai lùi ra sau
        dict(cx=245, cy=300, rx=50, ry=40, h=6),
    ],
    "firefly": [
        dict(cx=198, cy=188, rx=95, ry=80, h=38),     # đầu
        dict(cx=183, cy=311, rx=52, ry=38, h=22),     # bụng
        dict(cx=70, cy=210, rx=70, ry=60, h=-12),     # cánh trái lùi sau
        dict(cx=320, cy=210, rx=80, ry=60, h=-12),    # cánh phải
    ],
}


def export(name, layers):
    os.makedirs(OUT, exist_ok=True)
    for f in os.listdir(OUT):
        if f.startswith(name + "-") and f.endswith(".png"):
            os.remove(os.path.join(OUT, f))
    items = []
    total = 0
    for l in layers:
        arr, x, y = to_layer(l["rgb"], l["alpha"])
        fn = f"{name}-{l['id']}.png"
        Image.fromarray(arr, "RGBA").save(os.path.join(OUT, fn), optimize=True)
        total += os.path.getsize(os.path.join(OUT, fn))
        ys, xs = np.where(l["alpha"] > 0.15)
        cb = [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]
        items.append(dict(
            id=l["id"], file=fn, x=x, y=y, w=int(arr.shape[1]), h=int(arr.shape[0]),
            order=int(l["order"]), parent=l["parent"], pivot=[round(float(l["pivot"][0]), 1), round(float(l["pivot"][1]), 1)],
            blend=l.get("blend", "normal"), cb=cb,
        ))
    man = dict(version=1, name=name, size=400, depth=DEPTH[name], layers=items)
    with open(os.path.join(OUT, name + ".json"), "w", encoding="utf8") as f:
        json.dump(man, f, ensure_ascii=False, separators=(",", ":"))
    print(name, len(items), "layers", round(total / 1024), "KB PNG")


if __name__ == "__main__":
    export("turtle", turtle.build())
    fl, _ = firefly.build()
    export("firefly", fl)
