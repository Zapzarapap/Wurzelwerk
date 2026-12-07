"""Aubergine – Gewächshaus. Buschig, große graugrüne Blätter, nickende lila Blüten;
Stufe 5 dunkellila glänzende Früchte mit graugrünem Kelch."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import greenhouse_ground, eggplant, star_bloom, stem, eleaf, bleaf, thin_stem

LEAF = "gh_eggplant_leaf"
FRUIT = "gh_aubergine"

STEMS = {
    1: [(16, 27), (16, 25), (16, 23)],
    2: [(16, 27), (17, 21), (16, 14)],
    3: [(16, 27), (17, 19), (16, 11)],
    4: [(16, 27), (17, 18), (16, 8)],
    5: [(16, 27), (17, 18), (16, 6)],
}

# Blätter: (Ansatz x,y, Spitze x,y, halbe Breite, Bogenhöhe) – groß, breit-oval mit weich gewelltem
# Rand und kräftiger heller Mittelrippe, schwer überhängend (Aubergine: große, wellige Blätter,
# im Gegensatz zu den schlanken Chili- und den eiförmigen Paprika-Blättern)
LEAVES = {
    1: [(16, 25, 11, 22, 1.9, 1.5), (16, 25, 21, 22, 1.9, 1.5)],
    2: [(16, 22, 6, 19, 3.0, 2.5), (17, 19, 27, 16, 3.0, 2.5), (16, 14, 15, 6, 2.3, 0.8)],
    3: [(16, 23, 4, 20, 3.6, 3.0), (17, 20, 29, 16, 3.6, 3.0), (16, 15, 5, 9, 3.3, 2.5),
        (16, 12, 26, 6, 3.1, 2.2)],
    4: [(16, 23, 3, 20, 4.0, 3.2), (17, 20, 30, 16, 4.0, 3.2), (16, 14, 4, 8, 3.6, 2.6),
        (16, 11, 28, 5, 3.6, 2.6), (16, 9, 15, 1, 2.6, 0.8)],
    5: [(16, 23, 2, 20, 4.3, 3.4), (17, 20, 30, 16, 4.3, 3.4), (16, 14, 3, 7, 3.9, 2.8),
        (16, 11, 29, 4, 3.9, 2.8), (16, 9, 14, 1, 2.8, 0.8)],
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
        bleaf(sp, LEAF, [(bx, by), ((bx + ex) / 2, (by + ey) / 2 - bend), (ex, ey)], W, prof=0.8,
              wave=(0.2, 3.5) if W >= 3.0 else None)
    for (x, y) in BLOOMS.get(stage, []):
        star_bloom(sp, x, y)
    for (st, x, y, L, W, bend) in FRUITS.get(stage, []):
        stem(sp, [(st[0], st[1]), (x, y - 1)], tone=2)
        eggplant(sp, FRUIT, x, y, L, W, bend)
    return sp
