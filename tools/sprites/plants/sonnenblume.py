"""Sonnenblume – Blumenwiese. Hoher kräftiger Stängel, große Blätter, riesige Körbchenblüte."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts import heart_leaf, stalk, meadow_ground
from parts_blumenwiese import ray_flower, seed_disc, stamp

VARIANTS = {
    "gelb": None,
    "rotbraun": {"petal_yellow": "bw_russet"},
}

BY = 29


def thick(sp, x0, y0, x1, y1, bend=0.0):
    stalk(sp, x0 + 1, y0, x1 + 1, y1, bend=bend, tone=SHADE)
    stalk(sp, x0, y0, x1, y1, bend=bend, tone=BASE)


def leaf(sp, bx, by, ang, L, W):
    """Herzblatt mit kurzem Blattstiel, der vom Stängel (bx,by) abgeht."""
    import math
    a = math.radians(ang)
    px, py = bx + math.cos(a) * 2.5, by + math.sin(a) * 2.5
    stalk(sp, bx, by, px, py)
    heart_leaf(sp.layer("leaf"), px, py, ang + 12 * (1 if math.cos(a) < 0 else -1), L, W, midrib=True, vein=SHADE)


BUD = [".l.l.b.",
       "lhlhlbs",
       "hlhlbbs",
       "lhbbbss",
       ".lbbss.",
       "..s.s.."]


def head(sp, x, y, R, disc, n=15):
    ray_flower(sp, "petal_yellow", x, y, R, disc, n, ysc=0.92, rot=0.25, notch=0.32 if R > 6 else 0.2,
               groove=0.17, inner_dark=0.6)
    seed_disc(sp, "soil", x, y, disc, disc * 0.92)


def bud(sp, x, y, r, open_=False):
    """Knospe mit spitzen Hüllblättern; open_: erste gelbe Blütenblätter schauen hervor."""
    if open_:
        ray_flower(sp, "petal_yellow", x + 0.5, y, r * 1.9, r * 0.8, 12, ysc=0.9, notch=0.3, groove=0.12)
    stamp(sp, x + 0.5, y + 0.5, BUD, "leaf")


def sprout_bud(sp, x, y):
    """Mini-Knospe mit gelbem Schimmer (Stufe 1)."""
    b = sp.layer("leaf")
    b.ellipse(x, y, 1.7, 1.6)
    t = sp.layer("petal_yellow", outline=False, shading=False)
    t.px(round(x - 1.5), round(y - 1.5), BASE)
    t.px(round(x - 0.5), round(y - 2.5), LIGHT)
    t.px(round(x + 0.5), round(y - 1.5), BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        thick(sp, 15, BY, 15, 24, bend=0.3)
        leaf(sp, 15, 27, -150, 4.5, 2.6)
        leaf(sp, 16, 26, -30, 4.5, 2.6)
        sprout_bud(sp, 15.5, 22.5)
    elif stage == 2:
        thick(sp, 15, BY, 15, 18, bend=0.5)
        leaf(sp, 15, 27, -160, 6, 3.2)
        leaf(sp, 15, 25, -20, 6, 3.2)
        head(sp, 15, 14.5, 5.4, 2.0, n=11)
    elif stage == 3:
        thick(sp, 15, BY, 15, 16, bend=1)
        leaf(sp, 15, 27, -168, 6.5, 3.2)
        leaf(sp, 16, 23, -12, 6.5, 3.2)
        leaf(sp, 15, 20, -150, 5, 2.6)
        head(sp, 15, 11.5, 6.8, 2.7, n=13)
    elif stage == 4:
        thick(sp, 15, BY, 15, 15, bend=1.5)
        leaf(sp, 15, 27, -170, 7.5, 3.6)
        leaf(sp, 16, 24, -10, 7.5, 3.6)
        leaf(sp, 15, 21, -150, 6, 3.0)
        leaf(sp, 16, 18, -35, 5.5, 2.6)
        head(sp, 14.5, 10.5, 7.8, 3.2)
    else:
        thick(sp, 15, BY, 14, 15, bend=2)
        stalk(sp, 16, 24, 25, 20, bend=-1)
        leaf(sp, 15, 27, -172, 8, 4.0)
        leaf(sp, 16, 24, -8, 7.5, 3.8)
        leaf(sp, 15, 21, -150, 6, 3.0)
        leaf(sp, 15, 19, -35, 5.5, 2.8)
        head(sp, 25, 16.5, 4.8, 1.8, n=11)
        head(sp, 14.5, 9.5, 8.8, 3.7)
    return sp
