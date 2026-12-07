"""Mais – Gewächshaus. Aufrechter, kräftiger Halm mit Knoten; daran wechselständig lange,
schmale Blätter, die erst schräg nach oben ragen und dann bogenförmig nach unten hängen.
Stufe 3-5 Fahne an der Spitze, Stufe 4-5 klar erkennbare Kolben mit Hüllblättern und Seide."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import greenhouse_ground, corn_stalk, corn_tassel, bleaf, SOIL_Y

LEAF = "gh_corn_leaf"
SX = 15  # Halm (x, x+1)

STALK_TOP = {1: None, 2: 14, 3: 9, 4: 7, 5: 6}
NODES = {2: (24, 19), 3: (24, 19, 14), 4: (24, 19, 14, 10), 5: (24, 19, 14, 10, 7)}

# Blätter: (Seite, Knoten-y, Reichweite, Anstieg, Hängetiefe, halbe Breite) - hinten nach vorn
LEAVES = {
    1: [(-1, 27, 7, 6, 2, 1.0), (1, 27, 8, 7, 1, 1.0)],
    2: [(-1, 25, 10, 7, 4, 1.3), (1, 20, 10, 7, 4, 1.3), (0, 14, 0, 7, 0, 0.9)],
    3: [(-1, 26, 13, 8, 8, 1.5), (1, 21, 13, 8, 8, 1.5), (-1, 15, 10, 7, 6, 1.3), (0, 9, 0, 6, 0, 1.0)],
    4: [(-1, 26, 14, 9, 10, 1.6), (1, 27, 14, 8, 10, 1.6), (-1, 13, 11, 8, 7, 1.4)],
    5: [(-1, 26, 14, 10, 11, 1.7), (1, 27, 14, 9, 11, 1.7), (-1, 15, 12, 8, 8, 1.5), (1, 11, 10, 6, 6, 1.3)],
}


def corn_leaf(sp, side, ny, reach, rise, drop, W):
    """Ein Maisblatt als Bogen: Ansatz am Halm, steigt an, hängt zur Spitze durch."""
    if side == 0:   # Herzblatt: aufrecht, nur leicht geneigt
        sx = SX + 1
        ctrl = [(sx, ny + 2), (sx, ny - rise * 0.5), (sx - 1, ny - rise)]
        return bleaf(sp, LEAF, ctrl, W, prof=0.6)
    sx = SX if side < 0 else SX + 1
    ctrl = [(sx, ny), (sx + side * reach * 0.38, ny - rise * 1.15), (sx + side * reach * 0.8, ny - rise * 1.25),
            (sx + side * reach, ny - rise + drop)]
    return bleaf(sp, LEAF, ctrl, W, prof=0.45)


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
    for lf in LEAVES[stage]:
        corn_leaf(sp, *lf)
    if stage == 3:
        pass
    if stage == 4:
        corn_tassel(sp, SX + 1, 2, branches=((-3, 3), (3, 3)), spike=5)
    if stage == 5:
        corn_tassel(sp, SX + 1, 0, branches=((-4, 3), (4, 3), (-3, 5), (3, 5)), spike=6)
    # Kolben nach den Blättern zeichnen, damit sie klar vor dem Laub stehen
    if stage == 4:
        ear(sp, SX + 2, 22, H=9, lean=1)
    if stage == 5:
        ear(sp, SX + 2, 23, H=10, lean=1)
        ear(sp, SX - 1, 20, H=8, lean=-1)
    return sp
