"""Mais – Gewächshaus. Hoher, kräftiger Halm mit langen, bandförmigen, überhängenden
Blättern; Stufe 4 Fahne, Stufe 5 Fahne + Kolben mit Seide."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import (greenhouse_ground, ribbon_leaf, corn_stalk, corn_tassel,
                                corn_ear, eleaf, SOIL_Y)

LEAF = "gh_corn_leaf"
SX = 15  # Halm (x, x+1)

STALK_TOP = {1: None, 2: 13, 3: 7, 4: 6, 5: 6}
NODES = {2: (23, 18), 3: (23, 18, 13), 4: (23, 18, 13, 9), 5: (23, 18, 13, 9)}

# Blätter als Bezier-Kontrollpunkte (vom Halm nach außen), hinten nach vorn
LEAVES = {
    1: [[(15, 27), (14, 24), (12, 21)], [(16, 27), (17, 24), (19, 22)]],
    2: [[(15, 24), (9, 19), (6, 18), (4, 21)], [(16, 22), (22, 17), (25, 17), (27, 20)],
        [(15, 18), (11, 13), (9, 11), (7, 12)], [(16, 15), (19, 11), (21, 9), (22, 10)],
        [(15, 13), (15, 10), (14, 8)], [(16, 27), (19, 25), (22, 24)]],
    3: [[(15, 24), (8, 20), (5, 20), (3, 23)], [(16, 22), (23, 18), (26, 18), (28, 21)],
        [(15, 18), (10, 13), (7, 12), (5, 14)], [(16, 15), (21, 11), (24, 10), (26, 12)],
        [(15, 12), (12, 8), (10, 7), (9, 8)], [(16, 10), (19, 7), (21, 6), (22, 7)],
        [(16, 27), (20, 25), (23, 25)]],
    4: [[(15, 24), (8, 20), (5, 20), (2, 23)], [(16, 23), (23, 19), (26, 19), (29, 22)],
        [(15, 19), (9, 14), (6, 13), (4, 15)], [(16, 16), (22, 12), (25, 11), (27, 13)],
        [(15, 13), (11, 9), (9, 8), (7, 9)], [(16, 10), (20, 8), (22, 7), (24, 8)],
        [(16, 27), (20, 25), (24, 25)], [(15, 27), (12, 25), (9, 26)]],
    5: [[(15, 24), (8, 20), (5, 20), (2, 23)], [(16, 23), (23, 19), (26, 19), (29, 22)],
        [(15, 19), (9, 14), (6, 13), (3, 16)], [(16, 16), (22, 12), (25, 11), (28, 14)],
        [(15, 13), (11, 9), (9, 8), (7, 9)], [(16, 10), (20, 8), (22, 7), (24, 8)],
        [(16, 27), (20, 25), (25, 25)], [(15, 27), (12, 25), (8, 26)],
        [(15, 27), (11, 23), (7, 23), (4, 25)]],
}


def ear(sp, x, y_bot, H=8, lean=1):
    """Klar lesbarer Maiskolben: spitz zulaufende, gelbe Körnerwalze (Schachbrett, eigene dunkle
    Outline), unten zwei grüne Hüllblätter, oben ein Büschel Seide. (x, y_bot) = Ansatz."""
    w_full = 5 if H >= 8 else 4
    rows = []
    for i in range(H):
        t = i / (H - 1)
        cx = x + lean * (1.0 + i * 0.28)
        w = w_full if 0.12 < t < 0.8 else w_full - 2
        left = int(cx - w / 2 + 0.5)
        rows.append((y_bot - i, left, w, t))
    k = sp.layer("gh_corn_kernel", shading=False)
    for (y, left, w, t) in rows:
        for j in range(w):
            tone = LIGHT if (j + y) % 2 == 0 else BASE
            if j == 0:
                tone = HIGHLIGHT if (y % 2 == 0) else LIGHT
            if j == w - 1:
                tone = SHADE if (j + y) % 2 == 0 else BASE
            k.px(left + j, y, tone)
    # Hüllblätter: zwei Blätter, die den unteren Teil umschließen und nach außen spitz auslaufen
    h = sp.layer("gh_corn_husk")
    nh = max(3, int(H * 0.45))
    for (y, left, w, t) in rows[:nh]:
        i = y_bot - y
        for j in range(-1, w + 1):
            if j in (-1, w) or i < 1:
                h.px(left + j, y, ("a", BASE))
    y, left, w, t = rows[0]
    h.px(left - 2, y - 1, ("a", LIGHT)); h.px(left + w + 1, y - 1, ("a", BASE))
    y, left, w, t = rows[nh - 1]
    h.px(left - 1, y - 1, ("a", LIGHT)); h.px(left + w, y - 1, ("a", BASE))
    h.px(left - 1, y - 2, ("a", HIGHLIGHT))
    y, left, w, t = rows[0]
    for j in range(-1, w + 1):
        h.px(left + j, y, ("a", BASE))
        h.px(left + j, y + 1, ("a", SHADE))
    # Seide
    sk = sp.layer("gh_corn_silk", outline=False, shading=False)
    y, left, w, t = rows[-1]
    tx = left + w // 2
    for (dx, dy, tn) in ((0, -1, BASE), (-1, -2, LIGHT), (1, -2, BASE), (0, -3, HIGHLIGHT), (-2, -3, LIGHT), (2, -3, BASE)):
        sk.px(tx + dx, y + dy, tn)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    top = STALK_TOP[stage]
    if top is not None:
        corn_stalk(sp, SX, top, nodes=NODES.get(stage, ()))
    if stage == 2:
        corn_tassel(sp, SX + 1, 9, branches=((-1, 2), (1, 2)), spike=3)
    if stage == 3:
        corn_tassel(sp, SX + 1, 3, branches=((-2, 2), (2, 2)), spike=3)
    if stage == 4:
        corn_tassel(sp, SX + 1, 2, branches=((-3, 3), (3, 3), (-2, 4)), spike=5)
    if stage == 5:
        corn_tassel(sp, SX + 1, 1, branches=((-4, 3), (4, 3), (-3, 5), (3, 5)), spike=6)
    W = {1: 1.0, 2: 1.2}.get(stage, 1.5)
    for pts in [l for l in LEAVES[stage] if stage == 1 or l[0][1] < 27]:
        p0, pe = pts[0], pts[-1]
        ln = math.hypot(pe[0] - p0[0], pe[1] - p0[1])
        eleaf(sp, LEAF, p0[0], p0[1], pe[0], pe[1], W, min(6.0, ln * 0.5), prof=0.5)
    # Kolben nach den Blättern zeichnen, damit sie nicht im Laub verschwinden
    if stage == 2:
        ear(sp, SX + 2, 22, H=5, lean=1)
    if stage == 3:
        ear(sp, SX + 2, 22, H=7, lean=1)
    if stage == 4:
        ear(sp, SX + 2, 22, H=9, lean=1)
    if stage == 5:
        ear(sp, SX + 2, 23, H=11, lean=1)
        ear(sp, SX - 1, 18, H=9, lean=-1)
    return sp
