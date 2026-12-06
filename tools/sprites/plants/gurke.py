"""Gurke – Gewächshaus. Rankt an einem Gitter aus zwei Stäben und Querlatten."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, BASE, LIGHT, SHADE, HIGHLIGHT
from parts_gewaechshaus import (greenhouse_ground, stake, bar, winding_stem, flower,
                                tendril, stem, blade, shaded, ell, eleaf, thin_stem, SOIL_Y)

LEAF = "gh_leaf"
LX, RX = 6, 24  # Gitterstäbe (linke Spalte)

# Gitterhöhe je Stufe (oberste Stabspitze) und Querlatten
TRELLIS = {2: (14, [20]), 3: (9, [14, 20]), 4: (4, [8, 14, 20]), 5: (2, [7, 13, 19, 25])}
STEM_TOP = {1: 22, 2: 14, 3: 9, 4: 5, 5: 4}

# Hauptranke als weiche Kurve (Kontrollpunkte), statt Zickzack
VINE = {
    2: [(16, 27), (17, 22), (15, 18), (16, 13)],
    3: [(16, 27), (18, 20), (14, 14), (16, 9)],
    4: [(16, 27), (18, 19), (14, 12), (16, 7)],
    5: [(16, 27), (18, 18), (14, 11), (16, 3)],
}

# Blätter: (Stiel-Start x,y, Ansatz x,y, Winkel, Länge, halbe Breite) – hinten nach vorn
LEAVES = {
    2: [(16, 21, 12, 21, -165, 4, 3.0), (16, 17, 20, 16, -25, 5, 3.4),
        (17, 25, 21, 25, 5, 4, 2.8), (16, 14, 14, 12, -110, 4, 3.0)],
    3: [(16, 22, 12, 22, 175, 5, 3.4), (16, 17, 12, 16, -165, 6, 4.0),
        (17, 14, 21, 13, -25, 6, 4.0), (16, 11, 14, 9, -115, 5, 3.6)],
    4: [(16, 22, 12, 22, 175, 5, 3.6), (16, 17, 12, 16, -165, 7, 4.6),
        (17, 14, 21, 13, -25, 7, 4.6), (16, 11, 14, 9, -115, 6, 4.0)],
    5: [(16, 23, 12, 23, 175, 5, 3.4), (16, 14, 12, 13, -165, 8, 5.4),
        (17, 11, 21, 10, -25, 8, 5.4), (16, 8, 14, 6, -110, 6, 4.4),
        (17, 16, 21, 15, -15, 7, 4.6)],
}

CUKES = {
    2: [((16, 19), (10.5, 23), 1.8, 3.0)],
    3: [((16, 17), (9.5, 21.5), 2.2, 4.0), ((17, 22), (21.5, 25), 1.7, 2.6)],
    4: [((16, 17), (9.5, 22), 2.5, 5.0), ((17, 17), (21.5, 22.5), 2.3, 4.4)],
    5: [((16, 18), (9.5, 21.5), 2.6, 5.4), ((17, 17), (22, 22.5), 2.6, 5.2),
        ((16, 21), (15.5, 25), 1.8, 2.8)],
}
FLOWERS = {2: [(21, 20)], 3: [(22, 18), (8, 16)], 4: [(22, 19), (8, 17)], 5: [(24, 12), (7, 18)]}


def cuke(sp, st, cx, cy, rx, ry):
    """Große glänzende Gurke: langer Zylinder, helle Warzenpunkte, gelbes Blütenende."""
    stem(sp, [(st[0], st[1]), ((st[0] + cx) / 2, st[1] + 1), (round(cx), round(cy - ry))])
    pts = ell(cx, cy, rx, ry)
    shaded(sp, "gh_cuke", pts, cx, cy, rx, ry, gloss=0, split=(0.30, -0.25))
    g = sp.layer("gh_cuke", outline=False, shading=False)
    gx = round(cx - rx * 0.5 - 0.5)
    for i in range(2, int(ry * 2) - 1, 3):
        if (gx, round(cy - ry + i)) in pts:
            g.px(gx, round(cy - ry + i), HIGHLIGHT)
            if i + 1 < int(ry * 2) - 1:
                g.px(gx, round(cy - ry + i + 1), HIGHLIGHT)
    for i in range(3, int(ry * 2) - 2, 4):
        p = (round(cx + rx * 0.35), round(cy - ry + i))
        if p in pts:
            g.px(p[0], p[1], LIGHT)
    yb = round(cy + ry) - 1
    b = sp.layer("gh_petal_yellow", outline=False, shading=False)
    b.px(round(cx - 0.5), yb, HIGHLIGHT)
    b.px(round(cx + 0.5), yb, BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if stage == 1:
        thin_stem(sp, [(16, 27), (16, 25), (16, 23)])
        eleaf(sp, LEAF, 16, 25, 10, 21, 2.2, 1.0, prof=0.9)
        eleaf(sp, LEAF, 16, 25, 22, 21, 2.2, 1.0, prof=0.9)
        return sp

    top, bars = TRELLIS[stage]
    stake(sp, LX, top)
    stake(sp, RX, top)
    for y in bars:
        bar(sp, LX + 2, RX - 1, y)
    thin_stem(sp, VINE[stage])
    for (sx, sy, bx, by, ang, L, W) in LEAVES[stage]:
        stem(sp, [(sx, sy), ((sx + bx) / 2, (sy + by) / 2), (bx, by)], tone=2)
    for (sx, sy, bx, by, ang, L, W) in LEAVES[stage]:
        a = math.radians(ang)
        ex = min(max(bx + math.cos(a) * L * 1.15, 1), 30)
        ey = max(by + math.sin(a) * L * 1.15, 1)
        eleaf(sp, LEAF, bx, by, ex, ey, W * 0.72, 1.2, prof=0.8)
    for (st, (cx, cy), rx, ry) in CUKES.get(stage, []):
        cuke(sp, st, cx, cy, rx, ry)
    for (x, y) in FLOWERS.get(stage, []):
        flower(sp, x, y)
    if stage >= 3:
        tendril(sp, [(17, 13), (20, 17), (22, 16), (21, 15)] if stage < 5 else [(17, 20), (19, 24), (21, 24), (21, 22)])
    if stage == 2:
        tendril(sp, [(16, 18), (18, 15), (20, 16), (19, 17)])
    if stage >= 4:
        tendril(sp, [(15, 9), (11, 11), (9, 10), (10, 9)])
    return sp
