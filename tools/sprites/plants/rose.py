"""Rose – Blumenwiese. Strauch mit glänzend gefiederten Blättern, spitzen Knospen und
spiralig gerollten Blüten."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, rose_head, petal_blob

VARIANTS = {
    "rot": None,
    "rosa": {"bw_red": "bw_pink"},
    "weiss": {"bw_red": "bw_white"},
    "gelb": {"bw_red": "bw_yellow"},
    "orange": {"bw_red": "bw_orange"},
}

BY = 29
LF = "bw_leaf"


def leaflets(sp, x, y, ang, s=1.0, ramp=LF):
    """Gefiedertes Blatt: drei Fiederblättchen am Stielende (x,y) in Richtung ang."""
    import math
    a = math.radians(ang)
    for off, f in ((-52, 0.85), (52, 0.85), (0, 1.0)):
        leaf_at(sp, ramp, x, y, ang + off, 4.6 * s * f, 1.7 * s, power=0.85, base_w=0.35, rib=False)


def cane(sp, pts, ramp=LF):
    thin(sp, pts, ramp=ramp, tone=SHADE)


def bud(sp, x, y, h=3.4):
    c = sp.layer(LF, shading=False)
    for (dx, dy, t) in ((-1, 2, LIGHT), (0, 2, BASE), (1, 2, SHADE), (-1, 1, BASE), (1, 1, SHADE), (0, 3, SHADE)):
        c.px(int(x) + dx, int(y) + dy, t)
    petal_blob(sp, "bw_red", x, y, 1.9, h, tip=0.7)


def rose(sp, x, y, r):
    rose_head(sp, "bw_red", x, y, r)
    c = sp.layer(LF, shading=False)
    for (dx, dy, t) in ((-2, 1, BASE), (2, 1, SHADE), (-1, 2, LIGHT), (0, 2, BASE), (1, 2, SHADE)):
        c.px(int(x) + dx, int(y + r) + dy - 1, t)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        cane(sp, [(16, BY), (16, 26), (16, 23)])
        leaflets(sp, 16, 26, -150, 0.8, "bw_spring")
        leaflets(sp, 16, 25, -30, 0.8, "bw_spring")
        bud(sp, 16, 20, 3.0)
    elif stage == 2:
        cane(sp, [(15, BY), (15, 22), (16, 18)])
        cane(sp, [(17, BY), (21, 26), (22, 23)])
        leaflets(sp, 15, 27, -150, 1.0)
        leaflets(sp, 16, 25, -30, 1.0)
        leaflets(sp, 15, 22, -135, 0.9, "bw_spring")
        bud(sp, 22, 21, 3.0)
        rose(sp, 16, 15, 3.4)
    elif stage == 3:
        cane(sp, [(14, BY), (13, 20), (13, 14)])
        cane(sp, [(17, BY), (20, 23), (20, 18)])
        cane(sp, [(18, BY), (24, 27), (25, 24)])
        leaflets(sp, 14, 27, -158, 1.1)
        leaflets(sp, 17, 26, -22, 1.1)
        leaflets(sp, 13, 21, -140, 1.0)
        leaflets(sp, 20, 22, -35, 1.0)
        bud(sp, 25, 23, 3.0)
        rose(sp, 13, 10.5, 4.0)
        rose(sp, 20, 16, 3.5)
    elif stage == 4:
        cane(sp, [(13, BY), (11, 20), (11, 13)])
        cane(sp, [(16, BY), (17, 20), (17, 9)])
        cane(sp, [(18, BY), (23, 24), (24, 19)])
        cane(sp, [(15, BY), (9, 26), (7, 23)])
        leaflets(sp, 13, 27, -160, 1.15)
        leaflets(sp, 18, 27, -20, 1.15)
        leaflets(sp, 11, 21, -145, 1.0)
        leaflets(sp, 17, 22, -38, 1.0)
        leaflets(sp, 15, 21, -118, 0.9, "bw_spring")
        bud(sp, 7, 22, 3.0)
        rose(sp, 11, 10, 4.0)
        rose(sp, 24, 15.5, 3.6)
        rose(sp, 17, 7, 4.2)
    else:
        cane(sp, [(13, BY), (9, 20), (8, 12)])
        cane(sp, [(16, BY), (17, 18), (17, 8)])
        cane(sp, [(18, BY), (24, 22), (25, 15)])
        cane(sp, [(15, BY), (8, 26), (5, 22)])
        cane(sp, [(19, BY), (27, 28), (29, 25)])
        leaflets(sp, 13, 27, -162, 1.2)
        leaflets(sp, 19, 27, -18, 1.2)
        leaflets(sp, 9, 21, -145, 1.0)
        leaflets(sp, 24, 21, -35, 1.0)
        leaflets(sp, 16, 21, -105, 1.0)
        leaflets(sp, 17, 15, -60, 0.8, "bw_spring")
        bud(sp, 5, 21, 3.0)
        bud(sp, 29, 24, 3.0)
        rose(sp, 8, 10, 4.2)
        rose(sp, 25, 12.5, 3.8)
        rose(sp, 17, 5.5, 4.6)
        rose(sp, 12.5, 17, 3.6)
    return sp
