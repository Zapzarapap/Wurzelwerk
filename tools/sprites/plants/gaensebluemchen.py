"""Gänseblümchen – Blumenwiese. Weiß mit rosa Spitzen, gelbe Mitte, mehrere kleine Blüten."""
REGION = "blumenwiese"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts import stalk, meadow_ground
from parts_blumenwiese import narrow_leaf, stamp

BY = 29

ROSETTE = {
    1: [(14, -160, 3.5), (17, -30, 3.5), (16, -95, 3)],
    2: [(13, -160, 4.5), (18, -25, 4.5), (15, -125, 3.5), (17, -70, 4), (16, -95, 3)],
    3: [(12, -165, 5), (19, -15, 5), (14, -130, 4.5), (18, -55, 4.5), (16, -95, 4)],
    4: [(11, -168, 5.5), (20, -12, 5.5), (14, -135, 5), (18, -50, 5), (16, -95, 4.5), (15, -155, 3.5)],
    5: [(10, -170, 6), (21, -10, 6), (13, -140, 5), (19, -45, 5.5), (16, -95, 4.5), (14, -160, 4), (18, -25, 4)],
}
# Blüten (x, y, Radius) und Knospen (x, y)
FLOWERS = {
    1: [],
    2: [(12, 21, 2.6), (20, 20, 2.8)],
    3: [(10, 20, 3.0), (21, 18, 3.2)],
    4: [(10, 17, 3.3), (21, 13, 3.6), (26, 22, 2.7)],
    5: [(11, 9, 4.3), (22, 13, 4.0), (6, 19, 3.4), (26, 22, 3.0)],
}
BUDS = {
    1: [(16, 24)], 2: [(16, 22)], 3: [(16, 21), (26, 24)], 4: [(16, 20)], 5: [(16, 18)],
}


Y = {"y": ("petal_yellow", BASE), "Y": ("petal_yellow", HIGHLIGHT), "d": ("petal_yellow", SHADE),
     "p": ("petal_pink", LIGHT), "P": ("petal_pink", BASE)}

# Blütenköpfe, leicht von oben: strahlend weiße Zungenblüten mit kleinen Kerben
# am Rand, gelbes Körbchen, an der Unterseite ein Hauch Rosa.
DAISY = {
    "S": [".h.h.",
          "hhlhl",
          "lhylb",
          "llhbl",
          ".p.p."],
    "M": ["..h.hh..",
          ".hshlsh.",
          "hlhYyhlh",
          "lhlydlhs",
          ".shlhls.",
          "..pl.p.."],
    "L": ["...h.hh...",
          ".hhlshlhh.",
          "hshlhlhlsh",
          "lhlhYyhlhl",
          "hlhYyydlhs",
          ".shlydhls.",
          ".lhlslhbl.",
          "..pl.lp.b."],
}


def daisy(sp, x, y, r, flip=False):
    size = "S" if r < 3 else ("M" if r < 3.8 else "L")
    stamp(sp, x, y, DAISY[size], "bw_white", Y, flip=flip)


def bud(sp, x, y):
    c = sp.layer("leaf")
    c.ellipse(x, y + 1.6, 1.3, 1.0)
    b = sp.layer("bw_white")
    b.ellipse(x, y, 1.5, 1.7)
    t = sp.layer("petal_pink", outline=False, shading=False)
    t.px(x - 1, y - 1, BASE)
    t.px(x, y - 1, LIGHT)
    t.px(x, y - 2, BASE)


def spoon_leaf(sp, bx, by, ang, L, W):
    """Rundes Löffel-/Spatelblatt (typisch für Gänseblümchen), hellgrün, flach liegend."""
    from parts import leaf_frame
    lay = sp.layer("stem")
    a = math.radians(ang)
    lit_sign = 1 if (math.sin(a) - math.cos(a)) > 0 else -1
    r = int(L + W + 2)
    for y in range(int(by - r), int(by + r) + 1):
        for x in range(int(bx - r), int(bx + r) + 1):
            u, v = leaf_frame(bx, by, a, x + 0.5, y + 0.5)
            t = u / L
            if t < 0 or t > 1:
                continue
            w = W * (0.3 + 0.7 * min(1.0, t * 1.8)) * math.sqrt(max(0.0, 1 - max(0.0, (t - 0.55) / 0.45) ** 2))
            if abs(v) <= max(0.5, w):
                lay.px(x, y, ("a", LIGHT if v * lit_sign > 0 else BASE))
    return lay


SPOONS = {
    1: [(14, -172, 4.2, 1.7), (17, -8, 4.2, 1.7), (16, -100, 3.4, 1.4)],
    2: [(13, -170, 5.8, 2.1), (18, -10, 5.8, 2.1), (15, -135, 4.6, 1.8), (17, -52, 4.6, 1.8)],
    3: [(12, -172, 6.5, 2.3), (19, -8, 6.5, 2.3), (14, -138, 5.4, 2.0), (18, -48, 5.4, 2.0), (16, -98, 4.2, 1.7)],
    4: [(11, -174, 7.2, 2.4), (20, -6, 7.2, 2.4), (13, -142, 6.0, 2.2), (19, -42, 6.0, 2.2), (16, -98, 4.8, 1.8),
        (15, -160, 4.6, 1.8)],
    5: [(10, -176, 8, 2.6), (21, -4, 8, 2.6), (12, -146, 6.6, 2.3), (20, -38, 6.6, 2.3), (16, -98, 5.2, 1.9),
        (14, -160, 5.4, 2.0), (18, -22, 5.4, 2.0)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    fl = sorted(FLOWERS[stage], key=lambda f: f[1])
    for i, (x, y, r) in enumerate(fl):
        sx = 14 + (i * 2) % 5
        stalk(sp, sx, BY, x, y + r * 0.8, bend=(x - sx) * -0.25)
    for i, (x, y) in enumerate(BUDS[stage]):
        sx = 15 + (i * 3) % 4
        stalk(sp, sx, BY, x, y + 1.5, bend=(x - sx) * -0.2)
    for (bx, a, L, W) in SPOONS[stage]:
        spoon_leaf(sp, bx, BY, a, L, W)
    for (x, y) in BUDS[stage]:
        bud(sp, x, y)
    for (x, y, r) in fl:
        daisy(sp, x, y, r)
    return sp
