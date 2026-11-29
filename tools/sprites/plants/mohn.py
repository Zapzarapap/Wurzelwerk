"""Mohn – Blumenwiese. Farbe wird zufällig aus den natürlichen Farben gewählt."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT
from parts import heart_leaf, stalk, meadow_ground

VARIANTS = {
    "rot": None,
    "orange": {"petal_red": "petal_orange"},
    "rosa": {"petal_red": "petal_pink"},
    "weiss": {"petal_red": "petal_white"},
}

BASE_Y = 29


def rosette(sp, n, L):
    angles = [-160, -20, -125, -55, -95][:n]
    for i, a in enumerate(angles):
        lay = sp.layer("leaf_sage")
        heart_leaf(lay, 15.5, BASE_Y, a, L - (i % 2), 1.5, notch=False, midrib=False)


def flower(sp, x, y, r):
    """Mohnblüte als offener Kelch, leicht von oben gesehen."""
    ry = r * 0.78
    p = sp.layer("petal_red")
    p.ellipse(x, y, r, ry)
    # gewellter Rand: oben mittig eine kleine Delle
    p.erase(round(x - 0.5), round(y - ry))
    # Innenseite des Kelchs (dunkler) + schwarze Mitte
    inner = sp.layer("petal_red", outline=False, shading=False)
    inner.ellipse(x, y - ry * 0.45, r * 0.62, ry * 0.36, tone=SHADE)
    c = sp.layer("dark", outline=False, shading=False)
    cx, cy = round(x - 0.5), round(y - ry * 0.45 - 0.5)
    c.px(cx, cy, BASE)
    c.px(cx + 1, cy, BASE)
    # Lichtkante unten am Kelch
    hl = sp.layer("petal_red", outline=False, shading=False)
    hl.px(round(x - r * 0.5), round(y + ry * 0.3), LIGHT)


def bud(sp, x, y, hanging=True, color=True):
    """Behaarte Knospe; mit color schaut schon ein Streifen Rot heraus."""
    b = sp.layer("leaf_sage")
    b.ellipse(x, y, 1.3, 2.0)
    if color:
        t = sp.layer("petal_red", outline=False, shading=False)
        t.px(round(x - 0.5), round(y - 1.5), BASE)
        t.px(round(x - 0.5), round(y - 0.5), SHADE)
        t.px(round(x + 0.5), round(y - 1.5), LIGHT)
    return b


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        rosette(sp, 3, 4)
        stalk(sp, 16, BASE_Y, 16, 24)
        bud(sp, 16, 24)
    elif stage == 2:
        stalk(sp, 15, BASE_Y, 16, 18, bend=-1)
        stalk(sp, 17, BASE_Y, 21, 22, bend=1)
        bud(sp, 21, 22)
        rosette(sp, 4, 5)
        flower(sp, 16, 17, 3.0)
    elif stage == 3:
        stalk(sp, 15, BASE_Y, 13, 14, bend=-2)
        stalk(sp, 16, BASE_Y, 20, 20, bend=2)
        stalk(sp, 17, BASE_Y, 24, 24, bend=1)
        bud(sp, 24, 25)
        rosette(sp, 5, 6)
        flower(sp, 13, 12, 3.4)
        flower(sp, 20, 19, 3.1)
    elif stage == 4:
        stalk(sp, 15, BASE_Y, 13, 9, bend=-2)
        stalk(sp, 16, BASE_Y, 21, 16, bend=2)
        stalk(sp, 15, BASE_Y, 8, 20, bend=-1)
        stalk(sp, 17, BASE_Y, 25, 24, bend=1)
        bud(sp, 25, 25)
        rosette(sp, 5, 6)
        flower(sp, 8, 19, 3.1)
        flower(sp, 21, 15, 3.4)
        flower(sp, 13, 8, 3.6)
    else:
        stalk(sp, 15, BASE_Y, 12, 7, bend=-2)
        stalk(sp, 16, BASE_Y, 21, 12, bend=2)
        stalk(sp, 15, BASE_Y, 8, 16, bend=-1)
        stalk(sp, 16, BASE_Y, 24, 20, bend=1)
        stalk(sp, 16, BASE_Y, 17, 19, bend=0)
        rosette(sp, 5, 6)
        bud(sp, 17, 18)
        flower(sp, 24, 19, 3.2)
        flower(sp, 8, 15, 3.3)
        flower(sp, 21, 11, 3.4)
        flower(sp, 12, 6, 3.8)
    return sp
