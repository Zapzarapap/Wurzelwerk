"""Aubergine – Gewächshaus. Buschig, große graugrüne Blätter, nickende lila Blüten;
Stufe 5 dunkellila glänzende Früchte mit graugrünem Kelch."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import clump, greenhouse_ground, eggplant, star_bloom, stem, blade, SOIL_Y

LEAF = "gh_eggplant_leaf"
FRUIT = "gh_aubergine"

STEMS = {
    1: [(16, 27, 16, 23)],
    2: [(16, 27, 16, 15), (16, 22, 11, 18), (16, 20, 21, 17)],
    3: [(16, 27, 16, 12), (16, 21, 10, 15), (16, 19, 22, 14), (16, 15, 17, 10)],
    4: [(16, 27, 16, 10), (16, 21, 10, 14), (16, 19, 22, 13), (16, 14, 12, 9), (16, 13, 20, 8)],
    5: [(16, 27, 16, 10), (16, 21, 9, 14), (16, 19, 23, 12), (16, 14, 11, 8), (16, 13, 21, 7)],
}

# Blätter: (Ansatz x,y, Winkel, Länge, halbe Breite) – groß, breit-eiförmig
LEAVES = {
    1: [(16, 23, -160, 3, 2.0), (16, 23, -20, 3, 2.0)],
    2: [(16, 25, 172, 4, 2.2), (16, 24, 8, 4, 2.2), (11, 18, -150, 5, 3.0), (21, 17, -30, 5, 3.0),
        (16, 15, -95, 4.5, 2.6)],
    3: [(16, 25, 172, 5, 2.6), (17, 24, 8, 5, 2.6), (10, 15, -155, 6, 3.4), (22, 14, -25, 6, 3.4),
        (16, 11, -95, 5, 3.0)],
    4: [(16, 25, 172, 5, 2.8), (17, 24, 8, 5, 2.8),
        (10, 14, -162, 7, 3.6), (12, 9, -125, 7, 3.6), (16, 10, -92, 5, 3.0),
        (20, 8, -55, 7, 3.6), (22, 13, -18, 7, 3.6)],
    5: [(16, 25, 172, 6, 3.0), (17, 24, 8, 6, 3.0),
        (9, 14, -165, 8, 4.0), (11, 8, -128, 8, 3.8), (16, 10, -92, 6, 3.2),
        (21, 7, -50, 8, 3.8), (23, 12, -15, 8, 4.0)],
}

# Früchte: (Stiel-Start x,y, Oberkante x,y, Länge, Breite, Biegung)
FRUITS = {
    3: [((17, 18), 19, 19, 7, 5, 0.5), ((15, 17), 13, 18, 5, 4, -0.5)],
    4: [((16, 17), 16, 17, 9, 5, 0), ((21, 13), 22, 14, 10, 5, 0.5)],
    5: [((16, 17), 16, 17, 8, 5, 0), ((11, 14), 9, 13, 13, 6, -1), ((21, 13), 23, 12, 13, 6, 1)],
}
BLOOMS = {2: [(12, 21), (20, 20)], 3: [(12, 19), (23, 18)], 4: [(10, 20), (26, 17)], 5: [(26, 17)]}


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
        blade(sp, LEAF, bx, by, ang, L * 1.05, W * 1.1, power=0.65, rib=L >= 5)
    for (x, y) in BLOOMS.get(stage, []):
        star_bloom(sp, x, y)
    for (st, x, y, L, W, bend) in FRUITS.get(stage, []):
        stem(sp, [(st[0], st[1]), (x, y - 1)])
        eggplant(sp, FRUIT, x, y, L, W, bend)
    return sp
