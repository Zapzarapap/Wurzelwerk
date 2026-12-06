"""Aubergine – Gewächshaus. Buschig, große graugrüne Blätter, nickende lila Blüten;
Stufe 5 dunkellila glänzende Früchte mit graugrünem Kelch."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import greenhouse_ground, eggplant, star_bloom, stem, eleaf, thin_stem

LEAF = "gh_eggplant_leaf"
FRUIT = "gh_aubergine"

STEMS = {
    1: [(16, 27), (16, 25), (16, 23)],
    2: [(16, 27), (17, 21), (16, 14)],
    3: [(16, 27), (17, 19), (16, 11)],
    4: [(16, 27), (17, 18), (16, 8)],
    5: [(16, 27), (17, 18), (16, 6)],
}

# Blätter: (Ansatz x,y, Spitze x,y, halbe Breite, Wölbung) – groß, breit-oval
LEAVES = {
    1: [(16, 25, 11, 21, 1.8, 1.0), (16, 25, 21, 21, 1.8, 1.0)],
    2: [(16, 22, 6, 17, 2.8, 1.5), (17, 19, 27, 14, 2.8, 1.5), (16, 14, 15, 6, 2.2, 0.8)],
    3: [(16, 23, 4, 19, 3.3, 2.0), (17, 20, 29, 14, 3.3, 2.0), (16, 15, 5, 8, 3.0, 1.5),
        (16, 12, 25, 5, 2.8, 1.2)],
    4: [(16, 23, 3, 19, 3.6, 2.0), (17, 20, 30, 14, 3.6, 2.0), (16, 14, 4, 7, 3.3, 1.5),
        (16, 11, 28, 4, 3.3, 1.5), (16, 9, 15, 1, 2.4, 0.8)],
    5: [(16, 23, 2, 19, 3.8, 2.0), (17, 20, 30, 14, 3.8, 2.0), (16, 14, 3, 6, 3.5, 1.5),
        (16, 11, 29, 4, 3.5, 1.5), (16, 9, 14, 1, 2.6, 0.8)],
}

# Früchte: (Stiel-Start x,y, Oberkante x,y, Länge, Breite, Biegung)
FRUITS = {
    3: [((17, 18), 19, 19, 7, 5, 0.5), ((15, 17), 13, 18, 5, 4, -0.5)],
    4: [((16, 17), 16, 17, 9, 5, 0), ((21, 13), 22, 14, 10, 5, 0.5)],
    5: [((16, 17), 16, 17, 8, 5, 0), ((11, 14), 9, 13, 13, 6, -1), ((21, 13), 23, 12, 13, 6, 1)],
}
BLOOMS = {2: [(12, 21), (20, 20)], 3: [(12, 19), (23, 18)], 4: [(10, 20), (26, 17)], 5: [(26, 17)]}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    thin_stem(sp, STEMS[stage])
    for (bx, by, ex, ey, W, bend) in LEAVES[stage]:
        eleaf(sp, LEAF, bx, by, ex, ey, W, bend, prof=0.7)
    for (x, y) in BLOOMS.get(stage, []):
        star_bloom(sp, x, y)
    for (st, x, y, L, W, bend) in FRUITS.get(stage, []):
        stem(sp, [(st[0], st[1]), (x, y - 1)], tone=2)
        eggplant(sp, FRUIT, x, y, L, W, bend)
    return sp
