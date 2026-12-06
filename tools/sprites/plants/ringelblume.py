"""Ringelblume (Calendula) – Blumenwiese. Niedriger, buschiger Horst aus hellgrünen,
spateligen Blättern; viele mittelgroße, gefüllte Strahlenblüten in leuchtendem Orange
(äußerer und innerer Kranz) mit dunkler Mitte."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, bloom, bud as _bud

VARIANTS = {
    "orange": None,
    # gelbe Sorten haben meist eine gleichfarbige (goldorange) Mitte
    "gelb": {"bw_orange": "bw_yellow", "bw_russet": "bw_orange"},
}

BY = 29
L_ = "bw_spring"


def leaf(sp, x, y, ang, L, W=2.0):
    leaf_at(sp, L_, x, y, ang, L, W, power=0.7, base_w=0.3, rib=L >= 7)


def flower(sp, x, y, size="L"):
    R = 4.8 if size == "L" else 3.9
    bloom(sp, "bw_orange", x, y, R, 14, rot=0.1, depth=0.2, valley=False, rim=True, shade_t=-0.9)
    bloom(sp, "bw_orange", x, y, R * 0.6, 9, rot=0.3, depth=0.26, ctr=("bw_russet", 1.1 if size == "M" else 1.4),
          rc=1.2, valley=False, rim=True, ctr_outline=False, shade_t=-0.9)


def bud(sp, x, y):
    _bud(sp, x, y, "bw_orange")


STEMS = []


def stem(sp, x0, y0, x1, y1, bend=0.0):
    thin(sp, [(x0, y0), ((x0 + x1) / 2 + bend, (y0 + y1) / 2), (x1, y1)])
    STEMS.append((x0, y0, x1, y1, bend))


def stem_leaves(sp):
    """Wechselständige Blätter an den Blütenstielen (macht den Busch dicht)."""
    for i, (x0, y0, x1, y1, bend) in enumerate(STEMS):
        if y0 - y1 < 9:
            continue
        side = 1 if x1 >= x0 else -1
        for k, t in enumerate((0.45, 0.68)):
            lx = x0 + (x1 - x0) * t + bend * 0.5
            ly = y0 + (y1 - y0) * t
            sd = side if (k + i) % 2 == 0 else -side
            leaf(sp, lx, ly, -90 + sd * (55 + 10 * k), 4.6 - 0.8 * k, 1.6)


TUFT = {
    1: [(14, BY, -140, 5), (17, BY, -42, 5.5), (15, BY, -100, 4.5)],
    2: [(13, BY, -152, 6.5), (18, BY, -30, 6.5), (14, BY, -122, 6), (17, BY, -60, 6), (16, BY, -96, 5)],
    3: [(12, BY, -158, 7.5), (19, BY, -24, 7.5), (13, BY, -130, 7), (18, BY, -50, 7), (15, BY, -108, 6.5),
        (17, BY, -78, 6.5)],
    4: [(11, BY, -160, 8), (20, BY, -22, 8), (13, BY, -134, 7.5), (18, BY, -46, 7.5), (14, BY, -112, 7),
        (17, BY, -70, 7.5), (15, 25, -150, 5), (17, 24, -30, 5)],
    5: [(10, BY, -162, 8.5), (21, BY, -20, 8.5), (12, BY, -140, 8), (19, BY, -40, 8), (14, BY, -118, 7.5),
        (17, BY, -64, 8), (16, BY, -95, 6), (13, 24, -160, 5), (19, 23, -25, 5.5)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    STEMS.clear()
    meadow_ground(sp, w=8 if stage >= 4 else 7)
    if stage == 1:
        stem(sp, 16, BY, 16, 23)
    elif stage == 2:
        stem(sp, 16, BY, 16, 18, bend=0.3)
    elif stage == 3:
        stem(sp, 16, BY, 15, 16, bend=-0.5)
        stem(sp, 17, BY, 20, 21, bend=0.8)
    elif stage == 4:
        stem(sp, 15, BY, 11, 13, bend=-1)
        stem(sp, 17, BY, 21, 16, bend=1)
        stem(sp, 16, BY, 17, 11, bend=0.5)
    elif stage == 5:
        stem(sp, 15, BY, 8, 14, bend=-1.2)
        stem(sp, 17, BY, 23, 12, bend=1.2)
        stem(sp, 16, BY, 15, 8, bend=0.3)
        stem(sp, 15, BY, 6, 21, bend=-1)
        stem(sp, 17, BY, 26, 20, bend=1)
    for (x, y, ang, L) in TUFT[stage]:
        leaf(sp, x, y, ang, L)
    stem_leaves(sp)
    STEMS.clear()
    if stage == 1:
        bud(sp, 16, 22)
    elif stage == 2:
        flower(sp, 16, 14.5, "M")
    elif stage == 3:
        flower(sp, 15, 12.5)
        bud(sp, 20, 20)
    elif stage == 4:
        bud(sp, 17, 10)
        flower(sp, 21.5, 15, "M")
        flower(sp, 11, 11.5)
    elif stage == 5:
        bud(sp, 6, 19)
        flower(sp, 25, 19, "M")
        flower(sp, 23, 10.5, "M")
        flower(sp, 8, 12.5, "M")
        flower(sp, 15.5, 7.5)
    return sp
