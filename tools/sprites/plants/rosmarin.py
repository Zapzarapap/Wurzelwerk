"""Rosmarin – Gewächshaus. Aufrechte, verholzte braune Triebe (unten kahl), im oberen Teil dicht
mit feinen, nadelförmigen hellgrau-grünen Blättchen besetzt, die schräg nach oben abstehen;
ab Stufe 4 sitzen kleine Lippenblüten (hellblau/weiß/rosa) in den Triebspitzen."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, OUTLINE, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import greenhouse_ground, thin_stem, bez_pt

VARIANTS = {
    "hellblau": None,
    "weiss": {"gh_petal_lightblue": "gh_petal_white"},
    "rosa": {"gh_petal_lightblue": "gh_petal_pink"},
}

LEAF = "gh_rosemary"
WOOD = "gh_rosemary_wood"
BLOOM = "gh_petal_lightblue"

# Triebe: (Ansatz x, Spitze x, Spitze y, Bogen) – Ansatz immer bei y=27; Reihenfolge: hinten -> vorn
SPRIGS = {
    1: [(16, 16, 21, 0.0)],
    2: [(11, 7, 17, -1.0), (21, 25, 17, 1.0), (16, 16, 11, 0.0)],
    3: [(9, 4, 15, -1.5), (23, 28, 15, 1.5), (13, 11, 11, -0.5), (19, 21, 10, 0.5), (16, 16, 6, 0.0)],
    4: [(8, 3, 14, -1.5), (24, 29, 14, 1.5), (12, 10, 8, -0.5), (20, 22, 7, 0.5), (16, 16, 3, 0.0)],
    5: [(7, 2, 12, -1.5), (25, 30, 12, 1.5), (11, 8, 4, -0.5), (21, 24, 4, 0.5), (16, 16, 1, 0.0)],
}

FLOWERS_FROM = 4


def sprig(sp, x0, x1, y1, bend, flowers):
    y0 = 27
    ctrl = [(x0, y0), (x0 + (x1 - x0) * 0.2 + bend * 0.3, y0 - (y0 - y1) * 0.6), (x1, y1)]
    pts = []
    for i in range(0, 101):
        p = bez_pt(ctrl, i / 100)
        q = (round(p[0]), round(p[1]))
        if not pts or pts[-1][1] != q[1] or pts[-1][0] != q[0]:
            pts.append(q)
    n = len(pts)
    bare = int(n * 0.30)
    # Holz
    w = sp.layer(WOOD, outline=False, shading=False)
    for i, (x, y) in enumerate(pts):
        w.px(x, y, BASE if i < bare else SHADE)
    # Nadeln: wechselständig, schräg nach oben abstehend, mit Lücken dazwischen (Fiederzweig-Look).
    # Links hell, rechts dunkler; jede Nadel mit hellerer Spitze.
    nd = sp.layer(LEAF, shading=False, outline=False)
    side = -1
    for i in range(bare, n - 1, 1):
        if (i - bare) % 2:
            continue
        x, y = pts[i]
        f = (i - bare) / max(1, n - bare - 1)
        L = 4 if 0.15 < f < 0.75 else (3 if f < 0.9 else 2)
        for sd in (side, -side) if f > 0.0 else (side,):
            for k in range(1, L + 1):
                px_, py_ = x + sd * k, y - (k // 2) - (0 if sd == side else 1)
                tone = (SHADE, BASE, LIGHT, LIGHT)[k - 1] if sd > 0 else (BASE, LIGHT, HIGHLIGHT, HIGHLIGHT)[k - 1]
                nd.px(px_, py_, tone)
        side = -side
    x, y = pts[-1]
    nd.px(x, y - 1, LIGHT)
    nd.px(x, y - 2, HIGHLIGHT)
    for i in range(bare, n):
        x, y = pts[i]
        nd.px(x, y, SHADE)
    return pts


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    allpts = []
    for (x0, x1, y1, bend) in SPRIGS[stage]:
        allpts.append(sprig(sp, x0, x1, y1, bend, stage >= FLOWERS_FROM))
    if stage >= FLOWERS_FROM:
        f = sp.layer(BLOOM, shading=False)
        for pts in allpts:
            x, y = pts[-1]
            for (dx, dy, tn) in ((0, 0, LIGHT), (1, 0, SHADE), (0, -1, HIGHLIGHT)):
                f.px(x + dx, y + dy, tn)
    return sp
