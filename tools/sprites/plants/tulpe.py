"""Tulpe – Blumenwiese. Kelchförmige Blüte auf kräftigem Stiel, breite bereifte
blaugrüne Blätter, die von unten aufsteigen."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, stem2, leaf_at, stamp, petal_blob

VARIANTS = {
    "rot": None,
    "gelb": {"bw_red": "bw_yellow"},
    "rosa": {"bw_red": "bw_pink"},
    "weiss": {"bw_red": "bw_white"},
    "orange": {"bw_red": "bw_orange"},
    "lila": {"bw_red": "bw_purple"},
}

BY = 29
G = "bw_glaucous"

G_ = None


def leaf(sp, bx, ang, L, W, bend=0.0):
    leaf_at(sp, G, bx, BY, ang, L, W, bend=bend, power=0.75, base_w=0.45)


def tulip(sp, x, y, size="L"):
    """Kelch aus drei Blütenblättern: zwei hintere mit Spitzen, davor das runde vordere."""
    k = 1.0 if size == "L" else 0.78
    petal_blob(sp, "bw_red", x - 2.6 * k, y + 0.4 * k, 2.3 * k, 4.8 * k, tip=0.8, tilt=-2.0, hl=False)
    petal_blob(sp, "bw_red", x + 2.6 * k, y + 0.4 * k, 2.3 * k, 4.8 * k, tip=0.8, tilt=2.0, light=BASE, dark=BASE, hl=False)
    petal_blob(sp, "bw_red", x, y + 1.4 * k, 3.2 * k, 4.4 * k, tip=0.45)


BUD = None


LEAVES = {
    1: [(15, -100, 6, 1.7), (17, -70, 5, 1.5)],
    2: [(14, -120, 10, 2.4), (17, -58, 9, 2.3), (16, -92, 6, 1.6)],
    3: [(14, -134, 12, 2.8), (18, -48, 11, 2.7), (16, -98, 8, 2.0)],
    4: [(13, -144, 13, 3.0), (19, -40, 12, 2.9), (15, -112, 10, 2.4), (17, -76, 8, 2.0)],
    5: [(12, -154, 13, 3.0), (20, -28, 13, 3.0), (14, -124, 11, 2.6), (18, -60, 11, 2.5), (16, -96, 7, 1.9)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        stem2(sp, [(15, BY), (15, 26), (15, 23)], ramp=G)
    elif stage == 2:
        stem2(sp, [(15, BY), (15, 22), (15, 18)], ramp=G)
    elif stage == 3:
        stem2(sp, [(15, BY), (15, 19), (15, 15)], ramp=G)
    elif stage == 4:
        stem2(sp, [(14, BY), (14, 20), (13, 13)], ramp=G)
        stem2(sp, [(17, BY), (20, 24), (22, 19)], ramp=G)
    else:
        stem2(sp, [(14, BY), (11, 20), (9, 12)], ramp=G)
        stem2(sp, [(16, BY), (21, 22), (23, 16)], ramp=G)
        stem2(sp, [(15, BY), (16, 22), (16, 18)], ramp=G)
    for (bx, ang, L, W) in LEAVES[stage]:
        leaf(sp, bx, ang, L, W)
    if stage == 1:
        petal_blob(sp, "bw_red", 15.5, 21, 1.9, 3.0, tip=0.7)
    elif stage == 2:
        tulip(sp, 15.5, 14, "M")
    elif stage == 3:
        tulip(sp, 16, 11)
    elif stage == 4:
        tulip(sp, 14, 9)
        tulip(sp, 22.5, 16, "M")
    else:
        tulip(sp, 16.5, 15, "M")
        tulip(sp, 23.5, 10)
        tulip(sp, 9.5, 7)
    return sp
