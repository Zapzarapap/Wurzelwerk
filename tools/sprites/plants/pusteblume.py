"""Pusteblume (Löwenzahn) – Blumenwiese. Gezähnte Blattrosette; Stufe 1 gelbe Knospe, Stufe 2-4
gelbe Blüten, Stufe 5 weiße Pusteblumen-Kugeln und eine gelbe Blüte."""
REGION = "blumenwiese"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, two_ring_flower, bud as _bud

BY = 29
L_ = "bw_leaf"

ROSETTE = {
    1: [(14, -150, 6, 1.9, 3), (17, -30, 6, 1.9, 3), (16, -96, 4.5, 1.5, 2)],
    2: [(13, -152, 8, 2.3, 4), (18, -28, 8, 2.3, 4), (14, -125, 6.5, 2.0, 3), (17, -55, 6.5, 2.0, 3)],
    3: [(12, -156, 9, 2.8, 4), (19, -24, 9, 2.8, 4), (14, -128, 8, 2.4, 4), (18, -52, 8, 2.4, 4)],
    4: [(12, -158, 10, 3.0, 4), (19, -22, 10, 3.0, 4), (14, -132, 8.5, 2.6, 4), (18, -48, 8.5, 2.6, 4)],
    5: [(12, -160, 10.5, 3.1, 5), (19, -20, 10.5, 3.1, 5), (14, -135, 9, 2.7, 4), (18, -45, 9, 2.7, 4)],
}


def toothed_leaf(sp, bx, ang, L, W, teeth):
    leaf_at(sp, L_, bx, BY, ang, L, W, power=0.8, base_w=0.3, rib=L >= 7, lift=0.7)


def yellow(sp, x, y, size="L"):
    """Gelber Löwenzahn-Korb: dicht gefüllt, leicht fransig, unten grüne Hüllblätter."""
    R = 4.3 if size == "L" else 3.4
    c = sp.layer(L_, shading=False)
    for (dx, t) in ((-2, LIGHT), (-1, BASE), (0, BASE), (1, SHADE), (2, SHADE)):
        c.px(int(x) + dx, int(y + R * 0.8), t)
    two_ring_flower(sp, "bw_yellow", x, y, R, 10, 7, depth=0.06, ctr="bw_orange", ctr_r=1.0 if size == "M" else 1.3)


def puff(sp, x, y, R):
    """Pusteblume: glatte, weich gerundete Samenkugel (warmes Weiß, Licht oben links,
    Schattensichel unten rechts) mit klarer Mitte und feinen Strahlen."""
    lay = sp.layer("bw_white", shading=False)
    ri = int(R) + 2
    pix = {}
    for py in range(int(y - ri), int(y + ri) + 1):
        for px in range(int(x - ri), int(x + ri) + 1):
            dx, dy = px + 0.5 - x, py + 0.5 - y
            d = math.hypot(dx, dy)
            if d > R:
                continue
            sl = -(dx + dy) * 0.7071 / R
            tone = HIGHLIGHT if (sl > 0.55 and d > R * 0.45) else (LIGHT if sl > -0.12 else (BASE if sl > -0.6 else SHADE))
            pix[(px, py)] = tone
    # feine Strahlen (8) von der Mitte nach außen, eine Tonstufe dunkler
    for k in range(8):
        a = k * math.pi / 4 + math.pi / 8
        for r in [i * 0.5 for i in range(int(2.4 * 2), int(R * 0.78 * 2))]:
            p = (math.floor(x + math.cos(a) * r), math.floor(y + math.sin(a) * r))
            if p in pix and pix[p] > SHADE:
                pix[p] = BASE if pix[p] >= LIGHT else SHADE
    for p, t in pix.items():
        lay.px(p[0], p[1], t)
    c = sp.layer("bw_russet", outline=False, shading=False)
    for (dx, dy, t) in ((-1, -1, BASE), (0, -1, BASE), (-1, 0, BASE), (0, 0, SHADE)):
        c.px(int(x) + dx, int(y) + dy, t)
    return lay


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        thin(sp, [(16, BY), (16, 26), (16, 24)])
    elif stage == 2:
        thin(sp, [(16, BY), (17, 23), (17, 19)])
    elif stage == 3:
        thin(sp, [(15, BY), (14, 22), (14, 16)])
        thin(sp, [(17, BY), (21, 26), (21, 23)])
    elif stage == 4:
        thin(sp, [(15, BY), (13, 20), (13, 14)])
        thin(sp, [(17, BY), (21, 24), (21, 21)])
    else:
        thin(sp, [(15, BY), (11, 18), (11, 12)])
        thin(sp, [(17, BY), (23, 16), (22, 9)])
        thin(sp, [(16, BY), (18, 24), (18, 21)])
    for (bx, a, L, W, n) in ROSETTE[stage]:
        toothed_leaf(sp, bx, a, L, W, n)
    if stage == 1:
        _bud(sp, 16, 22, "bw_yellow")
    elif stage == 2:
        yellow(sp, 17.5, 15.5, "M")
    elif stage == 3:
        _bud(sp, 21, 21, "bw_yellow")
        yellow(sp, 14.5, 12.5)
    elif stage == 4:
        yellow(sp, 21.5, 17.5, "M")
        yellow(sp, 13.5, 10.5)
    else:
        puff(sp, 22.5, 6.5, 4.6)
        puff(sp, 11.5, 9.5, 5.0)
        yellow(sp, 18.5, 17, "M")
    return sp
