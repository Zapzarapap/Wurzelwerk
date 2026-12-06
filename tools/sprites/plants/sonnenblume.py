"""Sonnenblume – Blumenwiese. Hoher kräftiger Stängel, große Blätter mit hellen Spitzen,
riesige Körbchenblüte (leuchtend gelbe Blütenblätter, warme Scheibe)."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, stem2, leaf_at, bloom, petals, stamp, LEAF

VARIANTS = {
    "gelb": None,
    "rotbraun": {"bw_yellow": "bw_russet"},
}

BY = 29


def leaf(sp, bx, by, ang, L, W, bend=0.0):
    leaf_at(sp, LEAF, bx, by, ang, L, W, bend=bend, power=0.9, base_w=0.3, veins=0)


def head(sp, x, y, R, rc, n=12):
    n = 8 if R < 6 else (9 if R < 8 else 10)
    petals(sp, "bw_yellow", x, y, R, n, 1.5 if R < 6 else 1.9, r0=rc - 0.5, rot=0.3)
    c = sp.layer("bw_disc", shading=False)
    for py in range(int(y - rc - 2), int(y + rc + 3)):
        for px in range(int(x - rc - 2), int(x + rc + 3)):
            dx, dy = px + 0.5 - x, py + 0.5 - y
            d = (dx * dx + dy * dy) ** 0.5
            if d <= rc:
                lit = -(dx + dy) / max(d, 0.01)
                t = LIGHT if lit > 0.45 else (SHADE if lit < -0.4 else BASE)
                c.px(px, py, t)
    if rc >= 2.5:
        c.px(int(x - rc * 0.5), int(y - rc * 0.5), HIGHLIGHT)


def bud(sp, x, y):
    """Knospe: grüne Hülle mit gelbem Schimmer."""
    b = sp.layer(LEAF, shading=False)
    for (dx, dy, t) in ((0, 0, LIGHT), (1, 0, BASE), (-1, 1, LIGHT), (0, 1, BASE), (1, 1, SHADE), (0, 2, SHADE), (-1, 2, BASE)):
        b.px(x + dx, y + dy, t)
    t = sp.layer("bw_yellow", outline=False, shading=False)
    t.px(x - 1, y - 1, BASE)
    t.px(x, y - 1, HIGHLIGHT)
    t.px(x + 1, y - 1, LIGHT)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        stem2(sp, [(15, BY), (15, 26), (15, 23)])
        leaf(sp, 15, 27, -150, 5, 2.4)
        leaf(sp, 16, 26, -30, 5, 2.4)
        bud(sp, 15, 21)
    elif stage == 2:
        stem2(sp, [(15, BY), (15, 22), (15, 18)])
        leaf(sp, 15, 27, -124, 7.5, 3.0)
        leaf(sp, 16, 25, -32, 7, 3.0)
        head(sp, 15.5, 14, 5.0, 1.9, n=10)
    elif stage == 3:
        stem2(sp, [(15, BY), (15, 20), (15, 16)])
        leaf(sp, 15, 27, -146, 9.5, 3.0)
        leaf(sp, 16, 24, -34, 9.5, 3.0)
        leaf(sp, 15, 21, -122, 6, 2.6)
        head(sp, 15.5, 11.5, 6.4, 2.6, n=12)
    elif stage == 4:
        stem2(sp, [(15, BY), (15, 20), (15, 15)])
        leaf(sp, 15, 27, -146, 10.5, 3.3)
        leaf(sp, 16, 24, -34, 10.5, 3.3)
        leaf(sp, 15, 21, -124, 7.5, 3.0)
        leaf(sp, 16, 19, -58, 6.5, 2.6)
        head(sp, 15.5, 10, 7.6, 3.1, n=13)
    else:
        stem2(sp, [(15, BY), (15, 20), (15, 14)])
        stem2(sp, [(16, 25), (21, 21), (25, 19)])
        leaf(sp, 15, 27, -148, 11, 3.5)
        leaf(sp, 16, 24, -32, 11, 3.5)
        leaf(sp, 15, 21, -124, 8, 3.2)
        leaf(sp, 16, 19, -56, 7, 2.8)
        head(sp, 25, 15.5, 4.4, 1.6, n=10)
        head(sp, 14.5, 9, 8.6, 3.6, n=14)
    return sp
