"""Lilie – Blumenwiese. Hoher Stängel mit Lanzettblättern, große sechszackige Trichtersterne
(weiß mit warmem Creme-Schatten), goldene Mitte mit Staubgefäßen."""
REGION = "blumenwiese"

import math
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, stem2, leaf_at, bloom, petal_blob, stamp

VARIANTS = {
    "weiss": None,
    "rosa": {"bw_white": "bw_pink"},
    "orange": {"bw_white": "bw_orange"},
    "gelb": {"bw_white": "bw_yellow"},
    "rot": {"bw_white": "bw_red"},
}

BY = 29


def leaf(sp, bx, by, ang, L, W=1.3):
    leaf_at(sp, "bw_leaf", bx, by, ang, L, W, power=0.8, base_w=0.5, rib=False)


ART_L = [
    "ll...r.r...bb",
    "lll.rgggr.bbb",
    "llllsgggsbbbb",
    ".lllhssssbbb.",
    "..llllhbbbb..",
    "...llllbbb...",
    "....lllbb....",
    ".....lbbs....",
    ".....lbs.....",
]
ART_M = [
    "l..r.r..b",
    "ll.rgr.bb",
    "llsgggsbb",
    ".lhsssbb.",
    "..llhbb..",
    "...llbb..",
    "...lbbs..",
    "...lbs...",
]
ART_S = [
    "l.rr.b",
    "llgg.b",
    "llsgsb",
    ".llbb.",
    "..lbs.",
    "..lb..",
]
EXTRA = {"g": ("bw_gold", BASE), "r": ("bw_orange", LIGHT)}


def flower(sp, x, y, R, flip=False):
    """Trompetenblüte (hand gezeichnet): schmale Röhre, weiter Schlund mit goldener Mitte und
    Staubgefäßen, spitze zurückgebogene Blütenblätter. (x, y) = Mitte; R wählt die Größe."""
    art = ART_L if R >= 5.0 else (ART_M if R >= 3.8 else ART_S)
    stamp(sp, x, y, art, "bw_white", extra=EXTRA, flip=flip)


def bud(sp, x, y, h=4.0):
    petal_blob(sp, "bw_white", x, y, 1.9, h, tip=0.8)
    g = sp.layer("bw_leaf", outline=False, shading=False)
    g.px(int(x - 0.5), int(y + h - 1), BASE)
    g.px(int(x + 0.5), int(y + h - 1), SHADE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        thin(sp, [(16, BY), (16, 26), (16, 23)])
        leaf(sp, 16, 28, -140, 5, 1.5)
        leaf(sp, 16, 28, -40, 5, 1.5)
        bud(sp, 16, 21, 3.4)
    elif stage == 2:
        stem2(sp, [(16, BY), (16, 21), (16, 16)])
        leaf(sp, 16, 28, -150, 8.5, 1.7)
        leaf(sp, 16, 25, -30, 8.5, 1.7)
        leaf(sp, 16, 21, -125, 6, 1.5)
        flower(sp, 16, 12, 4.2)
    elif stage == 3:
        stem2(sp, [(16, BY), (16, 20), (15, 14)])
        leaf(sp, 16, 28, -152, 10, 1.9)
        leaf(sp, 16, 25, -28, 10, 1.9)
        leaf(sp, 16, 22, -128, 7.5, 1.7)
        leaf(sp, 16, 20, -52, 7.5, 1.7)
        thin(sp, [(16, 22), (20, 21), (23, 19)])
        bud(sp, 23, 15, 3.6)
        flower(sp, 15, 9, 5.2)
    elif stage == 4:
        stem2(sp, [(16, BY), (16, 19), (15, 13)])
        leaf(sp, 16, 28, -154, 11, 2.0)
        leaf(sp, 16, 25, -26, 11, 2.0)
        leaf(sp, 16, 22, -130, 8.5, 1.8)
        leaf(sp, 16, 20, -50, 8.5, 1.8)
        thin(sp, [(16, 20), (21, 20), (24, 18)])
        flower(sp, 24, 14, 4.2, flip=True)
        flower(sp, 14.5, 8.5, 5.4)
    else:
        stem2(sp, [(16, BY), (16, 19), (14, 12)])
        leaf(sp, 16, 28, -156, 12, 2.1)
        leaf(sp, 16, 25, -24, 12, 2.1)
        leaf(sp, 16, 22, -132, 9, 1.9)
        leaf(sp, 16, 20, -48, 9, 1.9)
        thin(sp, [(16, 21), (22, 21), (26, 19)])
        thin(sp, [(15, 18), (9, 17), (6, 16)])
        flower(sp, 26, 15, 4.2, flip=True)
        flower(sp, 6, 12, 4.2)
        bud(sp, 20, 11, 3.8)
        thin(sp, [(15, 15), (17, 14), (20, 14)])
        flower(sp, 14, 6.5, 5.6)
    return sp
