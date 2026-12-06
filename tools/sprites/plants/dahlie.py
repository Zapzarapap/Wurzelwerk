"""Dahlie – Blumenwiese. Kräftiger, buschiger Strauch mit dunkelgrünem, gefiedertem Laub,
darüber große, kugelige Pompon-Blüten aus schuppig versetzten Röhrenblütenblättern."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, stem2, leaf_at, bloom

VARIANTS = {
    "rot": None,
    "rosa": {"bw_red": "bw_pink"},
    "orange": {"bw_red": "bw_orange"},
    "gelb": {"bw_red": "bw_yellow"},
    "weiss": {"bw_red": "bw_white"},
    "lila": {"bw_red": "bw_purple"},
}

BY = 29
LF = "bw_leaf_dk"


def leaf3(sp, x, y, ang, s=1.0):
    """Dahlienblatt: Mittelblatt mit zwei Seitenfiedern, spitz und gezähnt."""
    for off, f in ((-58, 0.8), (58, 0.8), (0, 1.0)):
        leaf_at(sp, LF, x, y, ang + off, 6.0 * s * f, 2.2 * s * f, power=0.85, base_w=0.3, rib=s > 1.0, scallop=2.0)


def head(sp, x, y, r):
    """Pompon: drei ineinander liegende Kränze aus Röhrenblättern (jeder mit eigener Kontur)."""
    bloom(sp, "bw_red", x, y, r, 12, rot=0.2, depth=0.16, valley=False, rim=True, shade_t=-0.8)
    bloom(sp, "bw_red", x + 0.2, y + 0.2, r * 0.66, 9, rot=0.5, depth=0.2, valley=False, rim=True, shade_t=-0.8)
    if r >= 4.2:
        bloom(sp, "bw_red", x - 0.2, y - 0.1, r * 0.34, 6, rot=0.1, depth=0.2, valley=False, rim=True, shade_t=-0.8)


def bud(sp, x, y, r=2.0):
    b = sp.layer(LF, shading=False)
    for py in range(int(y - r - 1), int(y + r + 2)):
        for px in range(int(x - r - 1), int(x + r + 2)):
            d = ((px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2) ** 0.5
            if d <= r:
                s = (px + 0.5 - x) + (py + 0.5 - y)
                b.px(px, py, LIGHT if s < -1 else (SHADE if s > 1 else BASE))
    c = sp.layer("bw_red", outline=False, shading=False)
    c.px(int(x - 0.5), int(y - r + 0.5), LIGHT)
    c.px(int(x + 0.5), int(y - r + 1.5), BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp, w=8 if stage >= 3 else 7)
    if stage == 1:
        thin(sp, [(16, BY), (16, 26), (16, 24)], ramp=LF, tone=BASE)
        leaf3(sp, 16, 27, -90, 0.7)
        bud(sp, 16, 22, 1.7)
    elif stage == 2:
        stem2(sp, [(16, BY), (16, 22), (16, 18)], ramp=LF)
        leaf3(sp, 15, 27, -150, 0.9)
        leaf3(sp, 17, 26, -30, 0.9)
        leaf3(sp, 16, 22, -90, 0.8)
        head(sp, 16, 14, 4.0)
    elif stage == 3:
        stem2(sp, [(14, BY), (13, 19), (13, 14)], ramp=LF)
        stem2(sp, [(18, BY), (20, 24), (21, 20)], ramp=LF)
        leaf3(sp, 13, 27, -155, 1.0)
        leaf3(sp, 19, 27, -25, 1.0)
        leaf3(sp, 15, 23, -110, 0.95)
        bud(sp, 25, 23, 1.8)
        thin(sp, [(18, 26), (22, 25), (25, 25)], ramp=LF, tone=BASE)
        head(sp, 13, 10, 4.8)
        head(sp, 21, 17, 3.8)
    elif stage == 4:
        stem2(sp, [(14, BY), (12, 18), (12, 12)], ramp=LF)
        stem2(sp, [(18, BY), (21, 22), (22, 18)], ramp=LF)
        thin(sp, [(16, BY), (9, 25), (8, 22)], ramp=LF, tone=BASE)
        leaf3(sp, 12, 27, -158, 1.1)
        leaf3(sp, 20, 27, -22, 1.1)
        leaf3(sp, 15, 23, -105, 1.0)
        leaf3(sp, 18, 23, -62, 0.9)
        bud(sp, 8, 21, 1.8)
        head(sp, 12, 9, 5.2)
        head(sp, 22, 14, 4.2)
    else:
        stem2(sp, [(13, BY), (10, 18), (10, 11)], ramp=LF)
        stem2(sp, [(17, BY), (17, 18), (17, 8)], ramp=LF)
        stem2(sp, [(19, BY), (24, 22), (25, 17)], ramp=LF)
        thin(sp, [(15, BY), (7, 25), (5, 22)], ramp=LF, tone=BASE)
        leaf3(sp, 12, 27, -160, 1.15)
        leaf3(sp, 20, 27, -20, 1.15)
        leaf3(sp, 14, 23, -118, 1.0)
        leaf3(sp, 19, 23, -62, 1.0)
        bud(sp, 5, 21, 1.8)
        head(sp, 10, 8, 5.4)
        head(sp, 18, 5.5, 4.8)
        head(sp, 25, 13, 4.2)
    return sp
