"""Bärlauch – Wald. Dichter Teppich breiter, lanzettlicher, frisch hellgrüner Blätter;
Stufe 4–5 blattlose Stiele mit kugeligen Dolden weißer Sternblüten."""
REGION = "wald"

from parts_wald import forest_ground
import math
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT, OUTLINE
from parts_wald import blade_leaf, bezier, elegant_leaf, curve_stem

LEAF = "wa_baer"


def leaf(sp, x, y, ang, L, W, bend=0.0, stem=None):
    """Großes Lanzettblatt auf kurzem, hellem Stiel."""
    if stem:
        curve_stem(sp, [(x, y), stem[0], stem[1]])
        x, y = stem[1]
    elegant_leaf(sp, LEAF, x, y, ang, L, W, bend=bend, p=0.75, q=0.8)


def stalk_line(sp, pts):
    s = sp.layer("wa_stem", outline=False, shading=False)
    prev = None
    for (x, y) in bezier(pts, 60):
        p = (round(x), round(y))
        if p != prev:
            s.px(*p, BASE)
            prev = p


def umbel(sp, x, y, n=7, bud=False):
    """Kugelige Dolde als ein klarer weißer Klumpen mit Outline: Sternchen als Lichtpunkte,
    Trennpunkte in kühlem Schatten (kein Rauschen)."""
    r = {3: 1.8, 5: 2.5, 7: 3.0, 10: 3.6}.get(n, 3.0)
    f = sp.layer("wa_anemone", shading=False)
    for yy in range(math.floor(y - r), math.ceil(y + r) + 1):
        for xx in range(math.floor(x - r), math.ceil(x + r) + 1):
            u, v = (xx + 0.5 - x) / r, (yy + 0.5 - y) / r
            if u * u + v * v <= 1.05:
                l = -0.6 * u - 0.5 * v
                f.px(xx, yy, HIGHLIGHT if l > 0.35 else (LIGHT if l > -0.2 else BASE if l > -0.55 else SHADE))
    c = sp.layer("wa_baer", outline=False, shading=False)
    for (dx, dy) in ((0, 0), (-2, 1), (2, 1), (1, -2), (-1, 3), (3, -1))[: max(1, n // 2)]:
        if (round(x + dx), round(y + dy)) in f.pixels:
            c.px(round(x + dx), round(y + dy), LIGHT)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(12 if stage >= 4 else 8 if stage <= 2 else 10))
    if stage == 1:
        leaf(sp, 15, 28, -115, 8, 2.1, bend=-10)
        leaf(sp, 17, 28, -65, 8, 2.1, bend=10)
    elif stage == 2:
        stalk_line(sp, [(16, 28), (16, 22), (16, 16)])
        umbel(sp, 16, 15, n=3)
        leaf(sp, 15, 28, -122, 11, 2.6, bend=-12)
        leaf(sp, 17, 28, -58, 11, 2.6, bend=12)
    elif stage == 3:
        leaf(sp, 14, 28, -125, 14, 3.0, bend=-10)
        leaf(sp, 18, 28, -55, 14, 3.0, bend=10)
        stalk_line(sp, [(16, 28), (15, 20), (15, 13)])
        umbel(sp, 15, 12, n=5)
        leaf(sp, 16, 28, -95, 10, 2.4, bend=-5)
    elif stage == 4:
        leaf(sp, 13, 28, -140, 14, 3.0, bend=-20)
        leaf(sp, 19, 28, -40, 14, 3.0, bend=20)
        stalk_line(sp, [(16, 28), (15, 19), (14, 11)])
        leaf(sp, 14, 28, -108, 17, 3.2, bend=8)
        leaf(sp, 18, 28, -75, 15, 3.0, bend=-6)
        umbel(sp, 14, 10, n=7)
    else:
        leaf(sp, 12, 28, -145, 12, 3.0, bend=-20)
        leaf(sp, 20, 28, -35, 12, 3.0, bend=20)
        stalk_line(sp, [(15, 28), (13, 17), (12, 10)])
        stalk_line(sp, [(18, 28), (21, 20), (23, 14)])
        leaf(sp, 14, 28, -112, 18, 3.4, bend=10)
        leaf(sp, 18, 28, -70, 16, 3.2, bend=-8)
        leaf(sp, 16, 28, -92, 11, 2.6)
        umbel(sp, 12, 8, n=10)
        umbel(sp, 23, 12, n=7)
    return sp
