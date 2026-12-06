"""Salat (Kopfsalat) – Gewächshaus. Rosette aus wenigen großen, breiten Blättern mit
Mittelrippe; ab Stufe 4 schließt sich das hellere Herz, Stufe 5 voller Kopf."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import greenhouse_ground, eleaf, shaded, ell

VARIANTS = {
    "gruen": None,
    "rot": {"gh_lettuce": "gh_lettuce_red"},   # roter Kopfsalat: Außenblätter rötlich
}

OUTER = "gh_lettuce"
HEART = "gh_lettuce_heart"

# Außenblätter: (Ansatz x,y, Spitze x,y, halbe Breite, Wölbung) – hinten nach vorn
LEAVES = {
    1: [(15, 26, 10, 21, 1.8, 1.0), (17, 26, 22, 21, 1.8, 1.0)],
    2: [(16, 26, 12, 16, 2.4, 0.6), (16, 26, 21, 17, 2.4, -0.6), (15, 27, 6, 22, 2.6, 1.2),
        (17, 27, 26, 22, 2.6, 1.2)],
    3: [(16, 26, 10, 14, 3.2, 1.0), (16, 26, 23, 14, 3.2, -1.0), (15, 27, 4, 20, 3.4, 1.6),
        (17, 27, 28, 20, 3.4, 1.6), (16, 27, 8, 26, 2.2, 0.6), (16, 27, 24, 26, 2.2, 0.6)],
    4: [(16, 26, 8, 12, 3.8, 1.2), (16, 26, 24, 12, 3.8, -1.2), (15, 27, 2, 19, 4.0, 1.8),
        (17, 27, 30, 19, 4.0, 1.8), (16, 27, 6, 26, 2.6, 0.6), (16, 27, 26, 26, 2.6, 0.6)],
    5: [(16, 26, 6, 10, 4.2, 1.4), (16, 26, 26, 10, 4.2, -1.4), (15, 27, 1, 18, 4.4, 1.8),
        (17, 27, 31, 18, 4.4, 1.8), (16, 27, 5, 26, 2.8, 0.6), (16, 27, 27, 26, 2.8, 0.6)],
}

# Kopf (hell, rund): (Mitte x,y, rx, ry)
HEADS = {2: (16, 24, 2.2, 2.0), 3: (16, 22.5, 3.4, 3.2), 4: (16, 20.5, 5.0, 4.6), 5: (16, 18.5, 6.6, 6.4)}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    for (bx, by, ex, ey, W, bend) in LEAVES[stage]:
        eleaf(sp, OUTER, bx, by, ex, ey, W, bend, prof=0.95)
    hd = HEADS.get(stage)
    if hd:
        cx, cy, rx, ry = hd
        shaded(sp, HEART, ell(cx, cy, rx, ry), cx, cy, rx, ry, gloss=0, split=(0.35, -0.3))
        if stage >= 3:   # geschwungene Blattnähte im Kopf
            pts = ell(cx, cy, rx, ry)
            cr = sp.layer(HEART, outline=False, shading=False)
            for sgn, tone in ((-1, 1), (1, 3)):
                cr.curve([(cx + sgn * 0.5, cy - ry + 1), (cx + sgn * rx * 0.75, cy - ry * 0.1),
                          (cx + sgn * rx * 0.3, cy + ry - 1)], tone=tone)
            for p in list(cr.pixels):
                if p not in pts or p[1] >= cy + ry - 1 or p[1] <= cy - ry:
                    cr.erase(*p)
    return sp
