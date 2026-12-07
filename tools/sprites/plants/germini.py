"""Germini (Mini-Gerbera) – Blumenwiese. Wenige große Einzelblüten in kräftigen Farben,
große dunkle Mitte, lange blattlose Stiele über einer niedrigen Blattrosette."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, petals, bloom

VARIANTS = {
    "rot": None,
    "orange": {"bw_red": "bw_orange"},
    "gelb": {"bw_red": "bw_yellow"},
    "rosa": {"bw_red": "bw_pink"},
    "weiss": {"bw_red": "bw_white"},
}

BY = 29
L_ = "bw_leaf"


def rosette(sp, n, L):
    """Wenige, lange, steil aufragende Blätter mit Mittelrippe, außen leicht auswärts gebogen."""
    spec = [(-3, -122, 1.0, -1.6), (3, -58, 1.0, 1.6), (0, -92, 1.18, 0.5)] + \
           ([(-1.5, -106, 0.85, -1.0)] if n >= 5 else []) + ([(1.5, -76, 0.85, 1.0)] if n >= 7 else [])
    for (dx, a, f, bend) in spec:
        leaf_at(sp, L_, 15.5 + dx, BY - 1, a, L * f * 1.15, 2.0, power=0.85, base_w=0.25, rib=True, lift=1.0,
                bend=bend, tip_light=True)


def head(sp, x, y, R):
    bloom(sp, "bw_red", x, y, R, 10, rot=0.1, depth=0.3, valley=R >= 5, rim=False)
    rr = 1.6 if R < 5 else 2.1
    ring = sp.layer("bw_gold", outline=False, shading=False)
    ctr = sp.layer("bw_dark", outline=False, shading=False)
    for py in range(int(y - rr - 3), int(y + rr + 3)):
        for px in range(int(x - rr - 3), int(x + rr + 3)):
            d = ((px + 0.5 - x) ** 2 + (py + 0.5 - y) ** 2) ** 0.5
            if d <= rr + 0.9:
                ring.px(px, py, LIGHT if (px + 0.5 - x) + (py + 0.5 - y) < 0 else BASE)
            if d <= rr:
                ctr.px(px, py, BASE if (px + 0.5 - x) + (py + 0.5 - y) < 0 else SHADE)


def bud(sp, x, y):
    b = sp.layer(L_, shading=False)
    for (dx, dy, t) in ((0, -1, LIGHT), (-1, 0, LIGHT), (0, 0, BASE), (1, 0, SHADE), (-1, 1, BASE), (0, 1, SHADE), (1, 1, SHADE)):
        b.px(int(x) + dx, int(y) + dy, t)
    r = sp.layer("bw_red", outline=False, shading=False)
    r.px(int(x), int(y) - 2, LIGHT)
    r.px(int(x) - 1, int(y) - 1, BASE)
    r.px(int(x) + 1, int(y) - 1, BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        thin(sp, [(16, BY), (16, 26), (16, 24)])
        rosette(sp, 3, 4.5)
        bud(sp, 16, 22)
    elif stage == 2:
        thin(sp, [(15, BY), (15, 22), (16, 18)])
        thin(sp, [(17, BY), (20, 26), (21, 23)])
        rosette(sp, 4, 7)
        bud(sp, 21, 22)
        head(sp, 16, 14, 4.6)
    elif stage == 3:
        thin(sp, [(15, BY), (13, 20), (13, 14)])
        thin(sp, [(16, BY), (21, 24), (22, 19)])
        rosette(sp, 5, 8)
        head(sp, 13, 10, 5.2)
        head(sp, 22, 16, 4.6)
    elif stage == 4:
        thin(sp, [(15, BY), (12, 18), (12, 11)])
        thin(sp, [(16, BY), (22, 22), (23, 16)])
        thin(sp, [(15, BY), (9, 25), (8, 22)])
        thin(sp, [(17, BY), (24, 28), (26, 26)])
        rosette(sp, 6, 8)
        bud(sp, 26, 25)
        head(sp, 8, 19, 4.3)
        head(sp, 23, 12, 4.9)
        head(sp, 12, 7, 5.6)
    else:
        thin(sp, [(15, BY), (11, 16), (11, 9)])
        thin(sp, [(16, BY), (22, 19), (23, 12)])
        thin(sp, [(15, BY), (8, 24), (7, 19)])
        thin(sp, [(16, BY), (25, 25), (26, 22)])
        rosette(sp, 7, 8.5)
        bud(sp, 26, 21)
        head(sp, 25, 8, 4.8)
        head(sp, 7, 15, 4.6)
        head(sp, 15, 6, 5.8)
    return sp
