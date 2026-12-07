"""Paprika – Gewächshaus. Kräftiger Busch mit breiten, glänzenden Blättern;
Stufe 4 grüne, Stufe 5 große reife Paprika in Blockform."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import (greenhouse_ground, bell_pepper, small_bloom, stem, eleaf, thin_stem,
                                PEPPER_BIG, PEPPER_MID, PEPPER_SMALL, SOIL_Y)

VARIANTS = {
    "rot": None,
    "gelb": {"gh_paprika_red": "gh_paprika_yellow"},
    "orange": {"gh_paprika_red": "gh_paprika_orange"},
    "gruen": {"gh_paprika_red": "gh_paprika_green"},
}

LEAF = "gh_leaf_deep"
UNRIPE = "gh_paprika_green"

# Hauptstängel (Kontrollpunkte, leichte Kurve)
STEMS = {
    1: [(16, 27), (16, 25), (16, 23)],
    2: [(16, 27), (17, 21), (16, 14)],
    3: [(16, 27), (17, 19), (16, 11)],
    4: [(16, 27), (17, 18), (16, 8)],
    5: [(16, 27), (17, 18), (16, 6)],
}

# Blätter: (Ansatz x,y, Spitze x,y, halbe Breite, Wölbung) – breit-eiförmig, vorn spitz, schräg nach
# oben/außen gehalten (Paprika: kurze, breite, glänzende Blätter, im Gegensatz zu den langen,
# schlanken Chili-Blättern und den großen, welligen Aubergine-Blättern)
LEAVES = {
    1: [(16, 25, 11, 21, 1.7, 1.0), (16, 25, 21, 21, 1.7, 1.0)],
    2: [(16, 22, 8, 17, 2.7, 1.2), (17, 19, 25, 14, 2.7, 1.2), (16, 14, 15, 7, 2.2, 0.6)],
    3: [(16, 23, 6, 19, 3.3, 1.5), (17, 20, 27, 15, 3.3, 1.5), (16, 15, 8, 9, 3.1, 1.2),
        (16, 12, 24, 6, 3.0, 1.0)],
    4: [(16, 23, 5, 19, 3.7, 1.8), (17, 20, 28, 15, 3.7, 1.8), (16, 14, 7, 8, 3.4, 1.4),
        (16, 11, 26, 5, 3.4, 1.2), (16, 9, 15, 1, 2.5, 0.5)],
    5: [(16, 23, 4, 19, 4.0, 2.0), (17, 20, 29, 15, 4.0, 2.0), (16, 14, 6, 7, 3.6, 1.5),
        (16, 11, 27, 5, 3.6, 1.3), (16, 9, 15, 1, 2.6, 0.5)],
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




def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    thin_stem(sp, STEMS[stage])
    for (bx, by, ex, ey, W, bend) in LEAVES[stage]:
        eleaf(sp, LEAF, bx, by, ex, ey, W, bend, prof=0.55)
    for (st, (x, y), tpl, lean, ripe) in FRUITS.get(stage, []):
        W = len(tpl[0])
        stem(sp, [(st[0], st[1]), (x + (W - 1) // 2 + lean, y - 2)], tone=2)
        bell_pepper(sp, "gh_paprika_red" if ripe else UNRIPE, x, y, tpl, lean=lean)
    if stage == 2:
        small_bloom(sp, 14, 22)
    if stage == 3:
        small_bloom(sp, 15, 20)
    if stage == 4:
        small_bloom(sp, 17, 18)
    return sp
