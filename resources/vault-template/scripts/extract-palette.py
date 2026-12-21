import json
import math
import sys
from pathlib import Path
from PIL import Image

FALLBACK = ["#0B0E17", "#1F2A44", "#5C8DFF", "#86E8C8", "#E9EFFB"]

def extract(path_str: str):
    p = Path(path_str)
    if not p.exists():
        return FALLBACK
    img = Image.open(p).convert("RGB").resize((64, 64))
    buckets = {}
    pixels = img.get_flattened_data() if hasattr(img, "get_flattened_data") else img.getdata()
    for r, g, b in pixels:
        key = (round(r / 24) * 24, round(g / 24) * 24, round(b / 24) * 24)
        cur = buckets.get(key)
        if cur is None:
            buckets[key] = [r, g, b, 1]
        else:
            cur[0] += r
            cur[1] += g
            cur[2] += b
            cur[3] += 1

    ranked = sorted(
        [(v[0] / v[3], v[1] / v[3], v[2] / v[3], v[3]) for v in buckets.values()],
        key=lambda x: x[3],
        reverse=True,
    )

    picked = []
    for min_dist in (52, 24, 0):
        for c in ranked:
            if len(picked) == 5:
                break
            if all(math.dist(q[:3], c[:3]) > min_dist for q in picked):
                picked.append(c)

    hexes = [f"#{int(round(c[0])):02X}{int(round(c[1])):02X}{int(round(c[2])):02X}" for c in picked]
    while len(hexes) < 5:
        hexes.append(FALLBACK[len(hexes)])
    return hexes

if __name__ == "__main__":
    target = sys.argv[1] if len(sys.argv) > 1 else ""
    print(json.dumps(extract(target)))
