"""Schwertlilie (Iris) – Blumenwiese. Fächer aus steifen, schwertförmigen, blaugrünen Blättern;
hoher Blütenstiel; Blüte: aufrechte Domblätter oben, hängende Hängeblätter mit gelbem Bart."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, stem2, leaf_at, petal_blob

VARIANTS = {
    "lila": None,
    "blau": {"bw_purple": "bw_blue"},
    # gelbe Iris: Bart dunkler goldorange
    "gelb": {"bw_purple": "bw_yellow", "bw_gold": "bw_orange"},
    "weiss": {"bw_purple": "bw_white"},
}

BY = 29
G = "bw_glaucous"


def sword(sp, bx, ang, L, W=1.5, bend=0.0):
    leaf_at(sp, G, bx, BY, ang, L, W, power=0.7, base_w=0.5, bend=bend, rib=False)


FAN = {
    1: [(15, -88, 6), (17, -72, 5)],
    2: [(13, -112, 9), (17, -66, 9), (15, -90, 10)],
    3: [(12, -118, 11), (18, -62, 11), (15, -90, 12), (14, -104, 9)],
    4: [(11, -124, 12), (19, -56, 12), (15, -90, 14), (13, -106, 11), (17, -74, 11)],
    5: [(10, -128, 13), (20, -52, 13), (15, -90, 15), (13, -108, 12), (17, -72, 12), (8, -146, 9)],
}


def head(sp, x, y, s=1.0):
    """Blüte von vorn: oben ein Domblatt, links/rechts Hängeblätter, vorn ein Hängeblatt mit Bart."""
    petal_blob(sp, "bw_purple", x, y - 2.0 * s, 2.5 * s, 4.0 * s, tip=0.7, light=HIGHLIGHT, dark=LIGHT, hl=False)
    petal_blob(sp, "bw_purple", x - 3.0 * s, y + 1.4 * s, 2.3 * s, 3.6 * s, tip=0.6, tilt=-3.0, flip=True, hl=False)
    petal_blob(sp, "bw_purple", x + 3.0 * s, y + 1.4 * s, 2.3 * s, 3.6 * s, tip=0.6, tilt=3.0, flip=True,
               light=BASE, dark=SHADE, hl=False)
    petal_blob(sp, "bw_purple", x, y + 2.6 * s, 2.2 * s, 3.4 * s, tip=0.6, flip=True, light=LIGHT, dark=BASE, hl=False)
    b = sp.layer("bw_gold", outline=False, shading=False)
    bx, by = int(x - 0.5), int(y + 1.4 * s)
    b.px(bx, by, HIGHLIGHT)
    b.px(bx + 1, by, LIGHT)
    b.px(bx, by + 1, BASE)
    b.px(bx + 1, by + 1, BASE)


def bud(sp, x, y, h=4.0):
    petal_blob(sp, "bw_purple", x, y, 1.9, h, tip=0.8)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp, w=8 if stage >= 4 else 7)
    if stage == 1:
        thin(sp, [(16, BY), (16, 25), (16, 23)], ramp=G, tone=BASE)
    elif stage == 2:
        thin(sp, [(16, BY), (16, 21), (16, 18)], ramp=G, tone=BASE)
    elif stage == 3:
        stem2(sp, [(16, BY), (16, 19), (16, 14)], ramp=G)
    elif stage == 4:
        stem2(sp, [(15, BY), (15, 18), (15, 12)], ramp=G)
        thin(sp, [(17, BY), (21, 24), (23, 20)], ramp=G, tone=BASE)
    else:
        stem2(sp, [(14, BY), (13, 17), (13, 11)], ramp=G)
        stem2(sp, [(17, BY), (21, 20), (22, 14)], ramp=G)
        thin(sp, [(16, BY), (18, 24), (19, 20)], ramp=G, tone=BASE)
    for (bx, a, L) in FAN[stage]:
        sword(sp, bx, a, L, 1.5 if L > 9 else 1.3, bend=-0.8 if bx < 15 else 0.8)
    if stage == 1:
        bud(sp, 16, 21, 3.0)
    elif stage == 2:
        bud(sp, 16, 15, 3.6)
    elif stage == 3:
        head(sp, 16, 10, 0.95)
    elif stage == 4:
        bud(sp, 23, 17, 3.4)
        head(sp, 15, 8, 1.05)
    else:
        bud(sp, 19, 18, 3.2)
        head(sp, 22, 11, 0.92)
        head(sp, 13, 8, 1.05)
    return sp
