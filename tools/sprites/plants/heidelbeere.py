"""Heidelbeere – Wald. Lockerer Zwergstrauch: grüne, kantige Zickzack-Zweige mit kleinen
wechselständigen Blättern; Stufe 4 rosa Krugblüten, Stufe 5 blaue Beeren unter den Zweigen."""
REGION = "wald"

from parts_wald import forest_ground
import math
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT, OUTLINE
from parts import stalk
from parts_wald import elegant_leaf, curve_stem

TWIG = "wa_heidel"


def twig(sp, pts, tone=SHADE):
    """Kantiger Zweig als Polylinie (1 px, ohne Outline)."""
    s = sp.layer(TWIG, outline=False, shading=False)
    for a, b in zip(pts, pts[1:]):
        s.line(*a, *b, tone=tone)
    return s


def leaf(sp, x, y, ang, L=5.0, W=2.2, bend=0.0):
    elegant_leaf(sp, TWIG, x, y, ang, L, W, bend=bend, p=0.7, q=0.8, tail=0.08)


def berry(sp, x, y, r=1.0, ripe=1):
    """Beere: 2×2 (r>=1.3: 3×3) Kern + Outline = runde Kugel, Glanzpunkt oben links."""
    n = 3 if r >= 1.3 else 2
    stalk(sp, x, y - 2, x, y - 1, ramp=TWIG, tone=SHADE)
    b = sp.layer("wa_beere" if ripe else "petal_purple", shading=False)
    for dy in range(n):
        for dx in range(n):
            b.px(x + dx - 1, y + dy, BASE if (dx + dy) < n else SHADE)
    b.px(x - 1, y, HIGHLIGHT if n == 3 else LIGHT)
    if n == 3:
        b.px(x, y, LIGHT)


def flower(sp, x, y):
    """Hängende, krugförmige Blüte: kleines rosa-weißes Glöckchen (1×2 px + Outline)."""
    stalk(sp, x, y - 2, x, y - 1, ramp=TWIG, tone=SHADE)
    f = sp.layer("wa_anemone_rosa", shading=False)
    f.px(x, y, 4)
    f.px(x, y + 1, 3)


def stem(sp, pts):
    curve_stem(sp, pts, ramp=TWIG, tone=LIGHT)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(10 if stage >= 4 else 8))
    if stage == 1:
        stem(sp, [(15, 28), (15, 25), (16, 22)])
        leaf(sp, 16, 22, -75, 5.5, 2.3, bend=10)
        leaf(sp, 15, 25, -150, 4.5, 1.9, bend=-10)
    elif stage == 2:
        stem(sp, [(15, 28), (14, 24), (16, 19)])
        leaf(sp, 16, 19, -80, 6, 2.5, bend=10)
        leaf(sp, 14, 24, -155, 5.5, 2.3, bend=-8)
        leaf(sp, 15, 23, -25, 5.5, 2.3, bend=8)
        flower(sp, 11, 25)
    elif stage == 3:
        stem(sp, [(15, 28), (13, 23), (15, 17)])
        stem(sp, [(14, 24), (19, 21), (22, 17)])
        leaf(sp, 15, 17, -90, 6.5, 2.8, bend=-8)
        leaf(sp, 13, 23, -160, 6, 2.6, bend=-12)
        leaf(sp, 22, 17, -55, 6, 2.6, bend=12)
        leaf(sp, 19, 21, -10, 5.5, 2.4, bend=8)
        flower(sp, 17, 25)
        flower(sp, 10, 24)
        flower(sp, 24, 21)
    elif stage == 4:
        stem(sp, [(15, 28), (13, 22), (15, 15), (13, 10)])
        stem(sp, [(14, 24), (9, 20), (8, 16)])
        stem(sp, [(15, 20), (20, 17), (23, 12)])
        leaf(sp, 13, 10, -100, 7, 3.0, bend=-10)
        leaf(sp, 8, 16, -112, 6.5, 2.8, bend=-6)
        leaf(sp, 23, 12, -60, 7, 3.0, bend=12)
        leaf(sp, 13, 22, -170, 6, 2.6, bend=-10)
        leaf(sp, 20, 17, -15, 6, 2.6, bend=8)
        flower(sp, 17, 19)
        flower(sp, 10, 21)
        flower(sp, 26, 18)
        berry(sp, 9, 25, 1.3, 0)
    else:
        stem(sp, [(15, 28), (13, 21), (16, 14), (13, 8)])
        stem(sp, [(14, 24), (8, 19), (7, 13)])
        stem(sp, [(15, 19), (21, 16), (24, 10)])
        leaf(sp, 13, 8, -100, 7.5, 3.2, bend=-10)
        leaf(sp, 7, 13, -105, 7, 3.0, bend=-6)
        leaf(sp, 24, 10, -60, 7.5, 3.2, bend=12)
        leaf(sp, 13, 21, -165, 6.5, 2.8, bend=-10)
        leaf(sp, 21, 16, -20, 6.5, 2.8, bend=8)
        berry(sp, 8, 23, 1.3)
        berry(sp, 17, 22, 1.3)
        berry(sp, 12, 17, 1.3)
        berry(sp, 21, 22, 1.3)
        berry(sp, 26, 17, 1.3)
        berry(sp, 6, 18, 1.3)
    return sp
