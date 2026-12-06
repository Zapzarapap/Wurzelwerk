"""Tomate – Gewächshaus. Am Rankstab, ab Stufe 4 grüne, in Stufe 5 reife Früchte."""
REGION = "gewaechshaus"

from pixel import Sprite, BASE, LIGHT
from parts_gewaechshaus import (greenhouse_ground, stake, tie, fruit_ball, calyx, flower, stem,
                                eleaf, thin_stem, SOIL_Y)

VARIANTS = {
    "rot": None,
    "gelb": {"gh_tomato_red": "gh_tomato_yellow"},
}

SX = 17  # Rankstab (x, x+1)
LEAF = "gh_leaf"

# Hauptstängel: Kontrollpunkte (leichte S-Kurve am Stab entlang)
STEM_PTS = {
    1: [(17, 27), (17, 24), (17, 22)],
    2: [(17, 27), (18, 20), (17, 13)],
    3: [(17, 27), (18, 18), (17, 6)],
    4: [(17, 27), (18, 16), (17, 3)],
    5: [(17, 27), (18, 16), (17, 3)],
}
STAKE_TOP = {1: None, 2: 11, 3: 5, 4: 2, 5: 2}

# Blätter: (Ansatz x,y, Spitze x,y, halbe Breite, Biegung) – wenige große, hängende Fiederblätter
LEAVES = {
    1: [(17, 25, 11, 21, 1.8, 1.0), (17, 25, 23, 21, 1.8, 1.0)],
    2: [(17, 24, 8, 19, 2.4, 1.5), (18, 19, 27, 14, 2.4, 1.5), (17, 14, 11, 8, 2.0, 1.0)],
    3: [(17, 24, 5, 18, 2.8, 2.0), (18, 20, 29, 14, 2.8, 2.0), (17, 14, 7, 7, 2.6, 1.5),
        (18, 10, 26, 3, 2.4, 1.5)],
    4: [(17, 24, 4, 18, 3.0, 2.0), (18, 21, 30, 15, 3.0, 2.0), (17, 15, 5, 8, 2.8, 1.5),
        (18, 11, 28, 4, 2.8, 1.5)],
    5: [(17, 24, 4, 18, 3.0, 2.0), (18, 21, 30, 15, 3.0, 2.0), (17, 15, 5, 8, 2.8, 1.5),
        (18, 11, 28, 4, 2.8, 1.5)],
}

# Früchte: (Stiel-Start x,y, Frucht cx,cy, rx, ry, reif/farbig?)
FRUITS = {
    2: [((16, 22), (12.5, 24.5), 2.5, 2.3, True)],
    3: [((16, 21), (11, 24), 3.1, 2.8, True), ((19, 21), (22.5, 24.5), 2.5, 2.3, False)],
    4: [((16, 20), (11, 23), 3.4, 3.1, True), ((18, 17), (24, 19), 3.4, 3.1, True),
        ((18, 21), (22, 25), 2.7, 2.5, False)],
    5: [((16, 21), (11, 24), 3.6, 3.2, True), ((18, 17), (24, 20), 3.6, 3.2, True),
        ((17, 13), (11.5, 15.5), 3.0, 2.7, True), ((18, 21), (21.5, 25), 2.9, 2.6, True)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if STAKE_TOP[stage] is not None:
        stake(sp, SX + 2, STAKE_TOP[stage] + 1)
    thin_stem(sp, STEM_PTS[stage])
    if stage >= 2:
        tie(sp, SX - 1, 20)
    if stage >= 3:
        tie(sp, SX - 1, 10)
    for (bx, by, ex, ey, W, bend) in LEAVES[stage]:
        eleaf(sp, LEAF, bx, by, ex, ey, W, bend, prof=0.8)
    if stage >= 2:
        top = STEM_PTS[stage][-1][1]
        eleaf(sp, LEAF, 17, top + 2, 15, top - 3, 1.5, 0.5, prof=0.8)  # Triebspitze
    if stage == 2:
        flower(sp, 11, 15)
    if stage == 3:
        flower(sp, 24, 14)
    for (st, (fx, fy), rx, ry, col) in FRUITS.get(stage, []):
        ripe = "gh_tomato_red" if col else "gh_tomato_unripe"
        stem(sp, [(st[0], st[1]), ((st[0] + fx) / 2, st[1] - 1), (round(fx), round(fy - ry))], tone=2)
        fruit_ball(sp, ripe, fx, fy, rx, ry)
        calyx(sp, round(fx), round(fy - ry), 5 if rx >= 2.7 else 3)
    return sp
