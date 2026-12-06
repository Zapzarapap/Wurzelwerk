"""Pusteblume (Löwenzahn) – Blumenwiese. Gezähnte Blattrosette; Stufe 1 gelbe Knospe, Stufe 2-4
gelbe Blüten, Stufe 5 weiße Pusteblumen-Kugeln und eine gelbe Blüte."""
REGION = "blumenwiese"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, bloom, bud as _bud

BY = 29
L_ = "bw_leaf"

ROSETTE = {
    1: [(14, -150, 6, 1.9, 3), (17, -30, 6, 1.9, 3), (16, -96, 4.5, 1.5, 2)],
    2: [(13, -152, 8, 2.3, 4), (18, -28, 8, 2.3, 4), (14, -125, 6.5, 2.0, 3), (17, -55, 6.5, 2.0, 3)],
    3: [(12, -156, 9, 2.5, 4), (19, -24, 9, 2.5, 4), (14, -128, 8, 2.3, 4), (18, -52, 8, 2.3, 4), (16, -95, 6, 2.0, 3)],
    4: [(12, -158, 10, 2.6, 4), (19, -22, 10, 2.6, 4), (14, -132, 8.5, 2.4, 4), (18, -48, 8.5, 2.4, 4), (16, -98, 6, 2.0, 3)],
    5: [(12, -160, 10.5, 2.7, 5), (19, -20, 10.5, 2.7, 5), (14, -135, 9, 2.4, 4), (18, -45, 9, 2.4, 4), (15, -105, 6.5, 2.0, 3)],
}


def toothed_leaf(sp, bx, ang, L, W, teeth):
    leaf_at(sp, L_, bx, BY, ang, L, W, power=0.8, base_w=0.3, scallop=max(1.8, L / teeth), rib=L >= 8)


def yellow(sp, x, y, size="L"):
    """Gelber Löwenzahn-Korb: dicht gefüllt, leicht fransig, unten grüne Hüllblätter."""
    R = 4.3 if size == "L" else 3.4
    c = sp.layer(L_, shading=False)
    for (dx, t) in ((-2, LIGHT), (-1, BASE), (0, BASE), (1, SHADE), (2, SHADE)):
        c.px(int(x) + dx, int(y + R * 0.8), t)
    bloom(sp, "bw_yellow", x, y, R, 14, rot=0.1, depth=0.22, valley=False, rim=True, shade_t=-0.9)
    bloom(sp, "bw_yellow", x, y, R * 0.55, 8, rot=0.3, depth=0.3, outline=True, valley=False, rim=True, shade_t=-0.9)


def puff(sp, x, y, R):
    """Pusteblume: runde, luftige Samenkugel (warmes Weiß) mit Strahlen aus Schirmchen."""
    lay = sp.layer("bw_white", shading=False)
    ri = int(R) + 2
    pts = []
    for py in range(int(y - ri), int(y + ri) + 1):
        for px in range(int(x - ri), int(x + ri) + 1):
            dx, dy = px + 0.5 - x, py + 0.5 - y
            d = math.hypot(dx, dy)
            if d > R:
                continue
            sl = -(dx + dy) / max(d, 0.01) * min(1.0, d / R * 1.2)
            tone = HIGHLIGHT if sl > 0.6 else (LIGHT if sl > 0.1 else (BASE if sl > -0.55 else SHADE))
            th = math.atan2(dy, dx)
            spoke = (th / (2 * math.pi) * 10 + 20) % 1.0
            if d > 1.5 and (spoke < 0.2 or spoke > 0.8) and d < R - 0.5:
                tone = SHADE if tone <= BASE else BASE
            lay.px(px, py, tone)
    c = sp.layer("bw_russet", outline=False, shading=False)
    c.px(int(x - 0.5), int(y - 0.5), SHADE)
    # kleine Schirmchen am Rand
    t = sp.layer("bw_white", outline=False, shading=False)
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
