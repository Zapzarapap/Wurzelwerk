"""Rosmarin – Gewächshaus. Kleiner, verholzter Strauch: braune, knorrige Äste, darauf
aufrechte Triebe dicht mit schmalen, graugrünen Nadelblättern; ab Stufe 4 kleine
hellblaue Lippenblüten entlang der oberen Triebe."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import greenhouse_ground, blade, shaded, ell, SOIL_Y

VARIANTS = {
    "hellblau": None,
    "weiss": {"gh_petal_lightblue": "gh_petal_white"},
    "rosa": {"gh_petal_lightblue": "gh_petal_pink"},
}

LEAF = "gh_rosemary"
WOOD = "gh_rosemary_wood"
BLOOM = "gh_petal_lightblue"

# Holzäste: Liste von Linien (x0,y0,x1,y1)
WOOD_LINES = {
    2: [(15, 27, 14, 22), (16, 27, 18, 23)],
    3: [(15, 27, 13, 21), (16, 27, 19, 21), (13, 22, 10, 19), (19, 22, 22, 20), (15, 26, 16, 20)],
    4: [(15, 27, 13, 21), (16, 27, 19, 21), (13, 22, 10, 19), (19, 22, 22, 20), (15, 26, 16, 20),
        (12, 24, 8, 22)],
    5: [(15, 27, 12, 20), (16, 27, 19, 20), (12, 21, 8, 18), (19, 21, 24, 18), (15, 27, 15, 21),
        (12, 23, 6, 22), (20, 23, 26, 22)],
}

# Triebe: (Ansatz x,y, Spitze x,y, Bogen, nackt-Anteil) – hinten nach vorn
SPRIGS = {
    1: [(16, 27, 16, 21, 0, 0.15), (15, 27, 13, 23, -0.5, 0.15)],
    2: [(14, 22, 11, 14, -0.5, 0.05), (18, 23, 20, 13, 0.5, 0.05), (16, 24, 16, 16, 0, 0.05),
        (14, 24, 8, 20, -1, 0.1), (18, 24, 24, 20, 1, 0.1)],
    3: [(13, 21, 10, 10, -0.5, 0.05), (19, 21, 22, 10, 0.5, 0.05), (16, 20, 16, 7, 0, 0.05),
        (10, 19, 5, 13, -1, 0.05), (22, 20, 27, 14, 1, 0.05), (13, 24, 7, 20, -1, 0.1),
        (19, 24, 25, 20, 1, 0.1)],
    4: [(13, 21, 10, 7, -0.5, 0.05), (19, 21, 22, 7, 0.5, 0.05), (16, 20, 16, 3, 0, 0.05),
        (10, 19, 5, 11, -1, 0.05), (22, 20, 27, 12, 1, 0.05), (13, 24, 6, 20, -1, 0.1),
        (19, 24, 26, 20, 1, 0.1), (12, 22, 12, 12, 0, 0.05)],
    5: [(12, 20, 9, 5, -0.5, 0.05), (20, 20, 23, 4, 0.5, 0.05), (16, 17, 16, 1, 0, 0.05),
        (8, 18, 4, 9, -1, 0.05), (24, 18, 28, 9, 1, 0.05), (6, 22, 2, 15, -0.5, 0.05),
        (26, 22, 29, 16, 0.5, 0.05), (13, 21, 12, 11, 0, 0.05), (19, 21, 20, 11, 0, 0.05)],
}

# Blüten: (Trieb-Index, Position 0..1 entlang, Seite)
FLOWERS = {
    2: [(0, 0.8, -1), (1, 0.75, 1), (2, 0.85, 1), (3, 0.7, -1)],
    3: [(0, 0.8, -1), (1, 0.75, 1), (2, 0.85, 1), (3, 0.7, -1), (4, 0.7, 1), (5, 0.7, -1)],
    4: [(0, 0.75, -1), (0, 0.45, 1), (1, 0.8, 1), (1, 0.5, -1), (2, 0.85, -1), (2, 0.6, 1),
        (3, 0.7, -1), (4, 0.7, 1), (5, 0.6, -1), (6, 0.6, 1)],
    5: [(0, 0.75, -1), (0, 0.45, 1), (1, 0.8, 1), (1, 0.5, -1), (2, 0.85, -1), (2, 0.6, 1),
        (3, 0.7, -1), (4, 0.7, 1), (5, 0.6, -1), (6, 0.6, 1), (7, 0.7, -1), (8, 0.75, 1)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    for (x0, y0, x1, y1) in WOOD_LINES.get(stage, []):
        w = sp.layer(WOOD, shading=False)
        w.line(x0, y0, x1, y1, BASE)
        w.line(x0 + 1, y0, x1 + 1, y1, SHADE)
        w.px(x0, y0 - 1, LIGHT)
    axes = []
    for (x0, y0, x1, y1, bend, bare) in SPRIGS[stage]:
        ax = math.degrees(math.atan2(y1 - y0, x1 - x0))
        L = math.hypot(x1 - x0, y1 - y0) * (1 - bare)
        sx, sy = x0 + (x1 - x0) * bare, y0 + (y1 - y0) * bare
        fan = (-24, 24, 0) if stage >= 2 else (0,)
        for da in fan:
            a = math.radians(ax + da)
            ln = L * (0.88 if da else 1.05)
            blade(sp, LEAF, sx, sy, ax + da, ln, 1.35 if stage >= 2 else 1.0, rib=False, power=0.5, base_w=0.6)
        axes.append((sx, sy, x1, y1))
    for (i, t, side) in FLOWERS.get(stage, []):
        sx, sy, x1, y1 = axes[i]
        x = round(sx + (x1 - sx) * t) + side
        y = round(sy + (y1 - sy) * t)
        f = sp.layer(BLOOM, shading=False)
        for (dx, dy, tn) in ((0, 0, LIGHT), (1, 0, SHADE), (0, -1, HIGHLIGHT)):
            f.px(x + dx, y + dy, tn)
    return sp
