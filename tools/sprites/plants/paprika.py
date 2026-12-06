"""Paprika – Gewächshaus. Kräftiger Busch mit breiten, glänzenden Blättern;
Stufe 4 grüne, Stufe 5 große reife Paprika in Blockform."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import (clump, greenhouse_ground, bell_pepper, small_bloom, stem, blade, clump,
                                PEPPER_BIG, PEPPER_MID, PEPPER_SMALL, SOIL_Y)

VARIANTS = {
    "rot": None,
    "gelb": {"gh_paprika_red": "gh_paprika_yellow"},
    "orange": {"gh_paprika_red": "gh_paprika_orange"},
    "gruen": {"gh_paprika_red": "gh_paprika_green"},
}

LEAF = "gh_leaf_deep"
UNRIPE = "gh_paprika_green"

STEMS = {
    1: [(16, 27, 16, 23)],
    2: [(16, 27, 16, 16), (16, 22, 11, 19), (16, 20, 21, 17)],
    3: [(16, 27, 16, 13), (16, 21, 10, 15), (16, 19, 22, 14), (16, 14, 13, 10)],
    4: [(16, 27, 16, 10), (16, 21, 9, 14), (16, 19, 24, 13), (16, 14, 12, 8), (16, 13, 20, 7)],
    5: [(16, 27, 16, 10), (16, 21, 8, 13), (16, 19, 25, 12), (16, 14, 11, 8), (16, 13, 21, 7)],
}

# Blätter: (Ansatz x,y, Winkel, Länge, halbe Breite) – breit-eiförmig
LEAVES = {
    1: [(16, 23, -168, 3.2, 2.4), (16, 23, -12, 3.2, 2.4)],
    2: [(16, 25, 170, 4, 2.2), (16, 24, 10, 4, 2.2), (11, 19, -160, 4.5, 2.6),
        (21, 17, -25, 4.5, 2.6), (16, 16, -100, 4.5, 2.6)],
    3: [(16, 25, 170, 4, 2.4), (17, 24, 10, 4, 2.4), (10, 15, -158, 5.5, 3.0),
        (22, 14, -22, 5.5, 3.0), (16, 13, -100, 5.5, 2.8), (13, 10, -125, 4.5, 2.6)],
    4: [(16, 25, 170, 4, 2.4), (17, 24, 10, 4, 2.4),
        (9, 14, -160, 6, 3.0), (12, 8, -125, 6, 3.0), (16, 10, -92, 5, 2.8),
        (20, 7, -55, 6, 3.0), (24, 13, -20, 6, 3.0)],
    5: [(16, 25, 170, 5, 2.6), (17, 24, 10, 5, 2.6),
        (8, 13, -165, 7, 3.2), (11, 8, -135, 7, 3.2), (16, 10, -95, 6, 3.0),
        (21, 7, -45, 7, 3.2), (25, 12, -15, 6, 3.0), (13, 15, -130, 5, 2.6)],
}

# Früchte: (Stiel-Start x,y, Körper-Ecke x,y, Schablone, Stiel-Neigung, reif/farbig?)
# Früchte in Variantenfarbe ab Stufe 2; dazwischen noch grüne, junge Früchte.
FRUITS = {
    2: [((11, 20), (8, 21), PEPPER_SMALL, 1, True)],
    3: [((10, 16), (7, 17), PEPPER_SMALL, 1, True), ((22, 15), (20, 16), PEPPER_SMALL, -1, False)],
    4: [((10, 15), (6, 16), PEPPER_MID, 1, True), ((23, 14), (20, 15), PEPPER_MID, -1, True),
        ((15, 20), (13, 21), PEPPER_SMALL, 1, False)],
    5: [((10, 14), (4, 15), PEPPER_BIG, 1, True), ((22, 13), (20, 14), PEPPER_BIG, -1, True),
        ((15, 20), (12, 20), PEPPER_MID, 1, True)],
}


CLUMP = {3: (16, 5.5, 4.5), 4: (13, 7.5, 6), 5: (12, 9.5, 7)}  # Blattmasse hinter den Blättern


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if stage >= 3:
        cy, rx, ry = CLUMP[stage]
        clump(sp, LEAF, 16, cy, rx, ry, bumps=6 if stage < 5 else 8, seed=stage)
    for (x0, y0, x1, y1) in STEMS[stage]:
        stem(sp, [(x0, y0), (x1, y1)], w=2 if (x0, y0) == (16, 27) else 1)
    for (bx, by, ang, L, W) in LEAVES[stage]:
        blade(sp, LEAF, bx, by, ang, L * 1.1, W * 1.15, rib=L >= 5)
    for (st, (x, y), tpl, lean, ripe) in FRUITS.get(stage, []):
        W = len(tpl[0])
        stem(sp, [(st[0], st[1]), (x + (W - 1) // 2 + lean, y - 2)])
        bell_pepper(sp, "gh_paprika_red" if ripe else UNRIPE, x, y, tpl, lean=lean)
    if stage == 2:
        small_bloom(sp, 14, 22)
    if stage == 3:
        small_bloom(sp, 15, 20)
    if stage == 4:
        small_bloom(sp, 17, 18)
    return sp
