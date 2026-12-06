"""Edelnelke – Blumenwiese. Gefranste, gefüllte Blüte auf grünem Kelch, schmale
blaugrüne Blätter an knotigen Stielen."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, bloom, stamp

VARIANTS = {
    "rot": None,
    "rosa": {"bw_red": "bw_pink"},
    "weiss": {"bw_red": "bw_white"},
    "gelb": {"bw_red": "bw_yellow"},
}

BY = 29
SAGE = "bw_sage"
CALYX = ["lbb",
         "bbs",
         ".s."]


def head(sp, x, y, R):
    """Gefüllte, gefranste Blüte: äußerer Kranz mit gezackter Kante, innen ein zweiter Kranz,
    darunter der grüne Kelch."""
    bloom(sp, "bw_red", x, y, R, 9, rot=0.2, depth=0.36, ysc=0.92, valley=True, rim=True, shade_t=-0.9)
    bloom(sp, "bw_red", x - 0.3, y - 0.3, R * 0.55, 6, rot=0.6, depth=0.3, ysc=0.92, valley=False, rim=True, shade_t=-0.9, outline=False)
    c = sp.layer(SAGE, shading=False)
    yy = int(y + R * 0.9)
    for (dx, dy, t) in ((-1, 0, LIGHT), (0, 0, BASE), (1, 0, SHADE), (0, 1, SHADE)):
        c.px(int(x) + dx, yy + dy, t)


def bud(sp, x, y):
    b = sp.layer(SAGE, shading=False)
    for (dx, dy, t) in ((0, -1, LIGHT), (-1, 0, LIGHT), (0, 0, BASE), (1, 0, SHADE), (-1, 1, BASE), (0, 1, SHADE), (1, 1, SHADE)):
        b.px(int(x) + dx, int(y) + dy, t)
    r = sp.layer("bw_red", outline=False, shading=False)
    r.px(int(x), int(y) - 2, LIGHT)
    r.px(int(x) + 1, int(y) - 1, BASE)


def blades(sp, n, L):
    spec = [(-1, -140, 1.0), (1, -40, 1.0), (-2, -165, 0.85), (2, -15, 0.85), (0, -100, 0.9)][:n]
    for (dx, a, f) in spec:
        leaf_at(sp, SAGE, 15.5 + dx, BY, a, L * f, 1.0, power=0.9, base_w=0.5, rib=False, bend=2.0 if dx < 0 else -2.0)


def knot(sp, x, y):
    k = sp.layer(SAGE, outline=False, shading=False)
    k.px(x, y, LIGHT)
    k.px(x + 1, y, LIGHT)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        thin(sp, [(16, BY), (16, 26), (16, 24)], ramp=SAGE, tone=BASE)
        blades(sp, 3, 6)
        bud(sp, 16, 23)
    elif stage == 2:
        thin(sp, [(15, BY), (15, 22), (16, 19)], ramp=SAGE, tone=BASE)
        thin(sp, [(17, BY), (20, 26), (21, 23)], ramp=SAGE, tone=BASE)
        blades(sp, 4, 8)
        bud(sp, 21, 23)
        head(sp, 16, 15, 3.8)
    elif stage == 3:
        thin(sp, [(15, BY), (13, 20), (13, 15)], ramp=SAGE, tone=BASE)
        thin(sp, [(16, BY), (20, 24), (21, 21)], ramp=SAGE, tone=BASE)
        thin(sp, [(17, BY), (23, 28), (25, 26)], ramp=SAGE, tone=BASE)
        blades(sp, 5, 9)
        bud(sp, 25, 25)
        head(sp, 13, 11, 4.2)
        head(sp, 21, 18, 3.8)
    elif stage == 4:
        thin(sp, [(15, BY), (12, 18), (12, 12)], ramp=SAGE, tone=BASE)
        thin(sp, [(16, BY), (21, 22), (22, 18)], ramp=SAGE, tone=BASE)
        thin(sp, [(15, BY), (9, 25), (8, 23)], ramp=SAGE, tone=BASE)
        thin(sp, [(17, BY), (24, 28), (26, 26)], ramp=SAGE, tone=BASE)
        blades(sp, 5, 10)
        bud(sp, 26, 25)
        head(sp, 8, 19, 3.6)
        head(sp, 22, 14, 4.3)
        head(sp, 12, 8, 4.7)
    else:
        thin(sp, [(15, BY), (11, 16), (11, 9)], ramp=SAGE, tone=BASE)
        thin(sp, [(16, BY), (22, 19), (22, 13)], ramp=SAGE, tone=BASE)
        thin(sp, [(15, BY), (8, 24), (7, 20)], ramp=SAGE, tone=BASE)
        thin(sp, [(16, BY), (25, 25), (26, 22)], ramp=SAGE, tone=BASE)
        thin(sp, [(16, BY), (17, 22), (17, 19)], ramp=SAGE, tone=BASE)
        blades(sp, 5, 10)
        bud(sp, 17, 19)
        head(sp, 26, 19, 3.7)
        head(sp, 7, 16, 3.9)
        head(sp, 22, 10, 4.5)
        head(sp, 11, 5, 5.0)
    return sp
