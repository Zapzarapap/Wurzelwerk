"""Lilie – Blumenwiese. Hoher Stängel mit Lanzettblättern, große sechszackige Trichtersterne
(weiß mit warmem Creme-Schatten), goldene Mitte mit Staubgefäßen."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, stem2, leaf_at, bloom, petal_blob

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


def flower(sp, x, y, R):
    """Sechszackiger Trichterstern von schräg oben: spitze Blütenblätter, Tallinien, goldene Mitte."""
    bloom(sp, "bw_white", x, y, R, 6, rot=-1.57, ysc=0.82, depth=0.62, ctr=("bw_gold", 1.0 if R < 5 else 1.4), rc=1.4,
          valley=True, rim=True, ctr_outline=False)
    s = sp.layer("bw_orange", outline=False, shading=False)
    cx, cy = int(x - 0.5), int(y - 0.5)
    if R >= 4:
        s.px(cx - 2, cy - 2, LIGHT)
        s.px(cx + 2, cy - 2, BASE)
        s.px(cx, cy - 3, HIGHLIGHT)


def bud(sp, x, y, h=4.0):
    petal_blob(sp, "bw_white", x, y, 1.9, h, tip=0.8)
    g = sp.layer("bw_leaf", outline=False, shading=False)
    g.px(int(x - 0.5), int(y + h - 1), BASE)
    g.px(int(x + 0.5), int(y + h - 1), SHADE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        thin(sp, [(16, BY), (16, 26), (16, 24)])
        leaf(sp, 16, 28, -140, 4)
        leaf(sp, 16, 28, -40, 4)
        bud(sp, 16, 22, 3.0)
    elif stage == 2:
        stem2(sp, [(16, BY), (16, 22), (16, 17)])
        leaf(sp, 16, 27, -148, 7)
        leaf(sp, 16, 25, -32, 7)
        leaf(sp, 16, 22, -125, 5)
        flower(sp, 16, 14, 4.2)
    elif stage == 3:
        stem2(sp, [(16, BY), (16, 20), (16, 15)])
        leaf(sp, 16, 27, -150, 8)
        leaf(sp, 16, 25, -30, 8)
        leaf(sp, 16, 22, -128, 6.5)
        leaf(sp, 16, 20, -52, 6.5)
        bud(sp, 22, 16, 3.4)
        thin(sp, [(16, 22), (20, 21), (22, 19)])
        flower(sp, 15, 10.5, 5.0)
    elif stage == 4:
        stem2(sp, [(16, BY), (16, 19), (15, 14)])
        leaf(sp, 16, 27, -152, 9)
        leaf(sp, 16, 25, -28, 9)
        leaf(sp, 16, 22, -130, 7)
        leaf(sp, 16, 20, -50, 7)
        thin(sp, [(16, 21), (21, 21), (24, 18)])
        flower(sp, 24, 14, 4.2)
        flower(sp, 14.5, 9.5, 5.6)
    else:
        stem2(sp, [(16, BY), (16, 19), (14, 13)])
        leaf(sp, 16, 27, -154, 10)
        leaf(sp, 16, 25, -26, 10)
        leaf(sp, 16, 22, -132, 8)
        leaf(sp, 16, 20, -48, 8)
        thin(sp, [(16, 22), (22, 22), (25, 19)])
        thin(sp, [(15, 19), (9, 17), (7, 15)])
        flower(sp, 25, 15, 4.4)
        flower(sp, 7, 12, 4.2)
        bud(sp, 19, 12, 3.6)
        thin(sp, [(15, 16), (17, 15), (19, 14)])
        flower(sp, 14, 8, 6.0)
    return sp
