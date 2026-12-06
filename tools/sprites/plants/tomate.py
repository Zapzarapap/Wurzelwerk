"""Tomate – Gewächshaus. Am Rankstab, ab Stufe 4 grüne, in Stufe 5 reife Früchte."""
REGION = "gewaechshaus"

from pixel import Sprite, BASE, LIGHT
from parts_gewaechshaus import (greenhouse_ground, stake, tie, winding_stem, compound_leaf,
                                fruit_ball, calyx, flower, stem, blob_leaf, SOIL_Y)

VARIANTS = {
    "rot": None,
    "gelb": {"gh_tomato_red": "gh_tomato_yellow"},
}

SX = 17  # Rankstab (x, x+1)
LEAF = "gh_leaf"

# (Ansatz-x, Ansatz-y, Richtung, Länge, Anstieg, Hängen, Fiedern, Größe)
FRONDS = {
    1: [],
    2: [(17, 24, -1, 6, 1, 3, 3, 1.7), (18, 21, 1, 6, 1, 3, 3, 1.7),
        (17, 17, -1, 5, 0, 2, 2, 1.6), (18, 14, 1, 5, 1, 2, 2, 1.5)],
    3: [(17, 23, -1, 8, 1, 3, 3, 2.0), (18, 21, 1, 8, 1, 3, 3, 2.0),
        (17, 18, -1, 8, 1, 3, 3, 2.0), (18, 15, 1, 7, 1, 2, 3, 1.9),
        (17, 11, -1, 6, 1, 2, 2, 1.8), (18, 8, 1, 5, 1, 2, 2, 1.7)],
    4: [(17, 23, -1, 9, 1, 3, 3, 2.2), (18, 21, 1, 9, 1, 3, 3, 2.2),
        (17, 18, -1, 9, 1, 3, 3, 2.1), (18, 15, 1, 8, 1, 3, 3, 2.1),
        (17, 11, -1, 8, 1, 2, 3, 2.0), (18, 8, 1, 7, 1, 2, 3, 2.0),
        (17, 5, -1, 5, 1, 1, 2, 1.8)],
    5: [(17, 23, -1, 9, 1, 3, 3, 2.2), (18, 21, 1, 9, 1, 3, 3, 2.2),
        (17, 18, -1, 9, 1, 3, 3, 2.1), (18, 15, 1, 8, 1, 3, 3, 2.1),
        (17, 11, -1, 8, 1, 2, 3, 2.0), (18, 8, 1, 7, 1, 2, 3, 2.0),
        (17, 5, -1, 5, 1, 1, 2, 1.8)],
}
STAKE_TOP = {1: None, 2: 11, 3: 5, 4: 2, 5: 2}
STEM_TOP = {1: 22, 2: 12, 3: 6, 4: 3, 5: 3}

# Früchte: (Stiel-Start x,y, Frucht cx,cy, rx, ry, reif/farbig?)
# Variantenfarbe ab Stufe 2; unreife grüne Früchte dazwischen bis Stufe 4.
FRUITS = {
    2: [((16, 21), (11.5, 24), 2.5, 2.3, True)],
    3: [((16, 20), (10, 22.5), 3.1, 2.8, True), ((19, 21), (22.5, 24), 2.5, 2.3, False)],
    4: [((16, 19), (9.5, 21), 3.4, 3.1, True), ((16, 19), (13, 24.5), 2.7, 2.5, False),
        ((19, 16), (24.5, 18.5), 3.4, 3.1, True), ((19, 16), (22, 23.5), 2.7, 2.5, False)],
    5: [((16, 21), (9.5, 21.5), 3.6, 3.2, True), ((16, 22), (15, 25), 2.9, 2.6, True),
        ((19, 17), (24.5, 19), 3.6, 3.2, True), ((19, 18), (22, 24), 2.9, 2.6, True),
        ((16, 14), (10.5, 14.5), 3.0, 2.7, True)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if STAKE_TOP[stage] is not None:
        stake(sp, SX, STAKE_TOP[stage])
    winding_stem(sp, SX + 0.5, STEM_TOP[stage], amp=1.0, freq=0.55)
    if stage >= 2:
        tie(sp, SX - 1, 20)
    if stage >= 3:
        tie(sp, SX - 1, 10)
    if stage == 1:
        for (cx, cy, rx, ry) in ((13.5, 22.5, 3.2, 1.7), (21, 21.5, 3.2, 1.7)):
            blob_leaf(sp, LEAF, cx, cy, rx, ry)
        blob_leaf(sp, LEAF, SX + 0.5, 20.5, 1.6, 2.0)   # erstes Fiederblatt als Knospe
    for fr in FRONDS[stage]:
        compound_leaf(sp, LEAF, *fr)
    if stage >= 2:
        top = STEM_TOP[stage]
        blob_leaf(sp, LEAF, SX + 0.5, top - 1, 2.0, 2.6)   # Triebspitze
    if stage == 2:
        flower(sp, 11, 16)
    if stage == 3:
        flower(sp, 22, 17)
    for (st, (fx, fy), rx, ry, col) in FRUITS.get(stage, []):
        ripe = "gh_tomato_red" if col else "gh_tomato_unripe"
        stem(sp, [(st[0], st[1]), ((st[0] + fx) / 2, st[1] - 1), (round(fx), round(fy - ry))])
        fruit_ball(sp, ripe, fx, fy, rx, ry)
        calyx(sp, round(fx), round(fy - ry), 5 if rx >= 2.7 else 3)
    return sp
