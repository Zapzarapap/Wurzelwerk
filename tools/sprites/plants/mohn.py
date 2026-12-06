"""Mohn – Blumenwiese. Leuchtende Schalenblüte mit dunkler Mitte auf langem Stiel,
nickende Knospen, gefiederte blaugrüne Blätter. Farbe wird aus den natürlichen Farben gewählt."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, bloom, stamp

VARIANTS = {
    "rot": None,
    "orange": {"bw_red": "bw_orange"},
    "rosa": {"bw_red": "bw_pink"},
    "weiss": {"bw_red": "bw_white"},
}

BASE_Y = 29
SAGE = "bw_sage"


def rosette(sp, n, L):
    spec = [(-2, -150, 1.0), (2, -30, 1.0), (-1, -118, 1.1), (1, -62, 1.1), (0, -92, 0.8)][:n]
    for (dx, a, f) in spec:
        leaf_at(sp, SAGE, 15.5 + dx, BASE_Y, a, (L + 2) * f, 1.5, power=0.9, base_w=0.3, rib=False, scallop=2.0)


def flower(sp, x, y, r):
    """Schalenblüte, leicht von oben: fünf runde, zerknitterte Blütenblätter, dunkle Mitte."""
    bloom(sp, "bw_red", x, y, r + 1.0, 5, rot=-0.6, ysc=0.9, depth=0.24, ctr=("bw_dark", 1.5 if r < 3.4 else 1.9),
          rc=1.9, valley=True, rim=False, ctr_outline=False)


BUD_ART = [".l.",
           "lrb",
           "brs",
           ".s."]


def bud(sp, x, y, hanging=True, color=True):
    """Behaarte, grüne Knospe; mit color schaut schon Rot heraus."""
    stamp(sp, x, y, BUD_ART, SAGE, extra={"r": ("bw_red", BASE if color else LIGHT)})


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        thin(sp, [(16, BASE_Y), (16, 27), (16, 25)])
        rosette(sp, 3, 4)
        bud(sp, 16, 23)
    elif stage == 2:
        thin(sp, [(15, BASE_Y), (15, 22), (16, 19)])
        thin(sp, [(17, BASE_Y), (20, 26), (21, 23)])
        rosette(sp, 4, 5)
        bud(sp, 21, 22)
        flower(sp, 16, 16, 3.2)
    elif stage == 3:
        thin(sp, [(15, BASE_Y), (13, 20), (13, 15)])
        thin(sp, [(16, BASE_Y), (19, 24), (20, 22)])
        thin(sp, [(17, BASE_Y), (22, 28), (24, 26)])
        rosette(sp, 5, 6)
        bud(sp, 24, 25)
        flower(sp, 13, 12, 3.6)
        flower(sp, 20, 19, 3.2)
    elif stage == 4:
        thin(sp, [(15, BASE_Y), (13, 18), (13, 12)])
        thin(sp, [(16, BASE_Y), (20, 22), (21, 19)])
        thin(sp, [(15, BASE_Y), (10, 24), (8, 22)])
        thin(sp, [(17, BASE_Y), (24, 28), (25, 26)])
        rosette(sp, 5, 6)
        bud(sp, 25, 25)
        flower(sp, 8, 19, 3.3)
        flower(sp, 21, 16, 3.5)
        flower(sp, 13, 8, 3.8)
    else:
        thin(sp, [(15, BASE_Y), (12, 16), (12, 9)])
        thin(sp, [(16, BASE_Y), (21, 18), (21, 14)])
        thin(sp, [(15, BASE_Y), (9, 22), (8, 19)])
        thin(sp, [(16, BASE_Y), (24, 24), (24, 22)])
        thin(sp, [(16, BASE_Y), (17, 24), (17, 21)])
        rosette(sp, 5, 6)
        bud(sp, 17, 19)
        flower(sp, 24, 19, 3.3)
        flower(sp, 8, 16, 3.5)
        flower(sp, 21, 11, 3.7)
        flower(sp, 12, 6, 4.0)
    return sp
