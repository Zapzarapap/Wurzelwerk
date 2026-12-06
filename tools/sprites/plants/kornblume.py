"""Kornblume – Blumenwiese. Zerzauste, spitz gezackte Blüte in leuchtendem Blau mit
dunkler Mitte, schmale blaugrüne Blätter, Knospen mit Blauschimmer."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, bloom, stamp

VARIANTS = {
    "blau": None,
    "rosa": {"bw_blue": "bw_pink"},
    "weiss": {"bw_blue": "bw_white"},
    "lila": {"bw_blue": "bw_purple"},
}

BY = 29
SAGE = "bw_sage"

BUD = [".l.",
       "lbb",
       "bbs",
       ".s."]
BLUEBUD = [".h.",
           "lbb",
           "bbs",
           ".s."]


def head(sp, x, y, R):
    n = 8
    bloom(sp, "bw_blue", x, y, R + 0.4, n, rot=0.4, depth=0.55, ctr=("bw_dark", 1.2), rc=1.2, valley=False, rim=False,
          ctr_outline=False)
    c = sp.layer("bw_purple", outline=False, shading=False)
    c.px(int(x - 1.5), int(y - 1.5), LIGHT)


def bud(sp, x, y, blue=False):
    stamp(sp, x, y, BLUEBUD if blue else BUD, "bw_leaf", extra={"h": ("bw_blue", LIGHT)} if blue else None)


def blades(sp, n, L):
    spec = [(-1, -122, 1.0), (1, -58, 1.0), (-2, -150, 0.85), (2, -30, 0.85), (0, -92, 1.1)][:n]
    for (dx, a, f) in spec:
        leaf_at(sp, SAGE, 15.5 + dx, BY, a, L * f, 1.0, power=0.9, base_w=0.5, rib=False)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        thin(sp, [(16, BY), (16, 26), (16, 24)])
        blades(sp, 3, 6)
        stamp(sp, 16, 22, BLUEBUD, "bw_leaf", extra={"h": ("bw_blue", LIGHT)})
    elif stage == 2:
        thin(sp, [(15, BY), (15, 22), (16, 19)])
        thin(sp, [(17, BY), (20, 26), (21, 23)])
        blades(sp, 4, 8)
        bud(sp, 21, 22, True)
        head(sp, 16, 15, 4.2)
    elif stage == 3:
        thin(sp, [(15, BY), (13, 20), (13, 15)])
        thin(sp, [(16, BY), (20, 24), (21, 20)])
        thin(sp, [(17, BY), (23, 28), (25, 26)])
        blades(sp, 5, 9)
        bud(sp, 25, 25, True)
        head(sp, 13, 11, 4.6)
        head(sp, 21, 17, 4.2)
    elif stage == 4:
        thin(sp, [(15, BY), (12, 18), (12, 12)])
        thin(sp, [(16, BY), (21, 22), (22, 17)])
        thin(sp, [(15, BY), (9, 25), (8, 23)])
        thin(sp, [(17, BY), (24, 28), (26, 26)])
        blades(sp, 5, 10)
        bud(sp, 26, 25, True)
        head(sp, 8, 19, 3.9)
        head(sp, 22, 14, 4.6)
        head(sp, 12, 8, 5.0)
    else:
        thin(sp, [(15, BY), (11, 16), (11, 9)])
        thin(sp, [(16, BY), (22, 19), (22, 13)])
        thin(sp, [(15, BY), (8, 24), (7, 20)])
        thin(sp, [(16, BY), (25, 25), (26, 22)])
        thin(sp, [(16, BY), (17, 22), (17, 19)])
        blades(sp, 5, 10)
        bud(sp, 17, 18, True)
        head(sp, 26, 19, 4.0)
        head(sp, 7, 16, 4.2)
        head(sp, 22, 10, 4.8)
        head(sp, 11, 6, 5.2)
    return sp
