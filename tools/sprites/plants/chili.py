"""Chili – Gewächshaus. Buschig verzweigt, ab Stufe 4 grüne, in Stufe 5 reife Schoten."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import greenhouse_ground, chili_pod, stem, eleaf, bleaf, thin_stem, small_bloom

VARIANTS = {
    "rot": None,
    "gelb": {"gh_chili_red": "gh_chili_yellow"},
    "gruen": {"gh_chili_red": "gh_chili_green"},
    "orange": {"gh_chili_red": "gh_chili_orange"},
}

LEAF = "gh_leaf_deep"

# Hauptstängel (Kontrollpunkte)
STEMS = {
    1: [(15, 27), (15, 25), (16, 23)],
    2: [(15, 27), (16, 21), (15, 14)],
    3: [(15, 27), (16, 19), (15, 11)],
    4: [(15, 27), (16, 18), (15, 8)],
    5: [(15, 27), (16, 17), (15, 6)],
}

# Blätter: (Ansatz x,y, Spitze x,y, halbe Breite, Bogenhöhe) – lang, schmal, lanzettlich; die
# Blätter steigen als Bogen an und lassen die Spitze hängen (Chili: schlank und überhängend, im
# Gegensatz zu den breiten Paprika- und den großen, welligen Aubergine-Blättern)
LEAVES = {
    1: [(15, 25, 9, 22, 1.2, 2.0), (16, 25, 22, 22, 1.2, 2.0)],
    2: [(15, 22, 6, 18, 1.6, 3.0), (16, 18, 25, 14, 1.6, 3.0), (15, 14, 15, 7, 1.4, 0.8)],
    3: [(15, 23, 4, 19, 1.7, 3.8), (16, 19, 28, 15, 1.7, 3.8), (15, 15, 6, 10, 1.6, 3.2),
        (15, 12, 25, 7, 1.6, 3.2), (15, 10, 14, 3, 1.3, 0.6)],
    4: [(15, 23, 3, 19, 1.8, 4.2), (16, 19, 29, 15, 1.8, 4.2), (15, 15, 5, 9, 1.7, 3.6),
        (15, 12, 26, 6, 1.7, 3.6), (15, 8, 14, 1, 1.4, 0.6)],
    5: [(15, 23, 2, 18, 1.9, 4.6), (16, 19, 30, 14, 1.9, 4.6), (15, 15, 4, 8, 1.8, 4.0),
        (15, 12, 27, 5, 1.8, 4.0), (15, 8, 14, 1, 1.5, 0.6)],
}
# Schoten: (Stiel-Start x,y, Oberkante x, y, Länge, Biegung, Breite, farbig?)
# Variantenfarbe ab Stufe 2; dazwischen noch grüne, junge Schoten.
PODS = {
    2: [((11, 18), 9, 19, 6, -0.5, 3, True)],
    3: [((11, 15), 10, 16, 8, -0.5, 4, True), ((21, 14), 21, 15, 6, 0.5, 3, False)],
    4: [((10, 14), 9, 15, 10, -1, 4, True), ((21, 13), 22, 14, 10, 1, 4, True),
        ((16, 18), 16, 19, 6, 0.5, 3, False)],
    5: [((8, 12), 6, 13, 11, -1, 4, True), ((12, 16), 12, 17, 9, 0, 4, True),
        ((20, 13), 20, 14, 10, 0.5, 4, True), ((23, 11), 26, 12, 11, 1, 4, True)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    thin_stem(sp, STEMS[stage])
    for (bx, by, ex, ey, W, bend) in LEAVES[stage]:
        bleaf(sp, LEAF, [(bx, by), ((bx + ex) / 2, (by + ey) / 2 - bend), (ex, ey)], W, prof=0.9)
    for (st, x, y, L, bend, W, col) in PODS.get(stage, []):
        stem(sp, [(st[0], st[1]), (x, y - 1)], tone=2)
        chili_pod(sp, "gh_chili_red" if col else "gh_chili_unripe", x, y, L, bend, W)
    if stage == 5:
        chili_pod(sp, "gh_chili_unripe", 15, 20, 5, -0.5, 3)
    flowers = {2: ((13, 22), (19, 19)), 3: ((13, 19), (19, 17)), 4: ((13, 17),), 5: ()}
    for (x, y) in flowers.get(stage, ()):
        small_bloom(sp, x, y)
    return sp
