"""Rosmarin – Gewächshaus. Kleiner, verholzter Strauch: braune, knorrige Äste, darauf
aufrechte Triebe dicht mit schmalen, graugrünen Nadelblättern; ab Stufe 4 kleine
hellblaue Lippenblüten entlang der oberen Triebe."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import greenhouse_ground, eleaf, thin_stem, shaded, ell, SOIL_Y

VARIANTS = {
    "hellblau": None,
    "weiss": {"gh_petal_lightblue": "gh_petal_white"},
    "rosa": {"gh_petal_lightblue": "gh_petal_pink"},
}

LEAF = "gh_rosemary"
WOOD = "gh_rosemary_wood"
BLOOM = "gh_petal_lightblue"

# Triebe: (Ansatz x,y, Spitze x,y) – wenige, schlanke Zweige, weit aufgefächert
SPRIGS = {
    1: [(16, 27, 16, 21)],
    2: [(11, 27, 7, 18), (21, 27, 25, 18), (16, 27, 16, 14)],
    3: [(9, 27, 3, 16), (16, 27, 16, 7), (23, 27, 29, 16)],
    4: [(9, 27, 4, 15), (13, 27, 10, 6), (19, 27, 22, 5), (23, 27, 28, 15)],
    5: [(8, 27, 3, 13), (12, 27, 9, 4), (16, 27, 16, 2), (20, 27, 23, 4), (24, 27, 28, 13)],
}

# Blüten: (Trieb-Index, Position 0..1 entlang, Seite)
FLOWERS = {
    3: [],
    4: [(1, 0.8, -1), (2, 0.85, 1), (3, 0.8, 1), (0, 0.8, -1), (1, 0.55, 1), (2, 0.6, -1)],
    5: [(1, 0.82, -1), (2, 0.88, 1), (3, 0.82, 1), (0, 0.8, -1), (4, 0.8, 1), (2, 0.65, -1),
        (1, 0.55, 1), (3, 0.55, -1)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    sprigs = SPRIGS[stage]
    # verholzter Fuß: dünn, braun
    for (x0, y0, x1, y1) in sprigs:
        thin_stem(sp, [(x0, y0), (x0 + (x1 - x0) * 0.1, y0 + (y1 - y0) * 0.1 - 1)], ramp=WOOD, tone=BASE)
    for (x0, y0, x1, y1) in sprigs:
        d = 1 if x1 > x0 else -1
        lay = sp.layer(LEAF, shading=False)   # ein Zweig = eine Silhouette mit einer Outline
        sx, sy = x0 + (x1 - x0) * 0.12, y0 + (y1 - y0) * 0.12
        eleaf(sp, LEAF, sx, sy, x1, y1, 0.5, 1.4 * d, prof=0.6, rib=False, into=lay)
        if stage >= 3:
            for t in (0.3, 0.46, 0.62, 0.78):
                bx = (1 - t) ** 2 * sx + 2 * (1 - t) * t * ((sx + x1) / 2 + d * 1.4 * 0.5) + t * t * x1
                by = sy + (y1 - sy) * t
                for sd in (-1, 1):
                    eleaf(sp, LEAF, bx, by, bx + sd * 3.4, by - 2.2, 0.35, 0.0, prof=0.7, rib=False, into=lay)
            eleaf(sp, LEAF, x1, y1 + 2, x1, y1 - 2, 0.6, 0.0, prof=0.7, rib=False, into=lay)
    for (i, t, side) in FLOWERS.get(stage, []):
        x0, y0, x1, y1 = sprigs[i]
        x = round(x0 + (x1 - x0) * t) + side
        y = round(y0 + (y1 - y0) * t)
        f = sp.layer(BLOOM, shading=False)
        for (dx, dy, tn) in ((0, 0, LIGHT), (1, 0, SHADE), (0, -1, HIGHLIGHT)):
            f.px(x + dx, y + dy, tn)
    return sp
