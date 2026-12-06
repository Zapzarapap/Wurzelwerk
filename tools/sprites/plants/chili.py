"""Chili – Gewächshaus. Buschig verzweigt, ab Stufe 4 grüne, in Stufe 5 reife Schoten."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import greenhouse_ground, chili_pod, stem, eleaf, thin_stem, small_bloom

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

# Blätter: (Ansatz x,y, Spitze x,y, halbe Breite, Wölbung) – schlank, lanzettlich, spitz
LEAVES = {
    1: [(15, 25, 10, 21, 1.4, 1.0), (16, 25, 21, 21, 1.4, 1.0)],
    2: [(15, 22, 6, 16, 2.0, 1.5), (16, 19, 25, 14, 2.0, 1.5), (15, 14, 15, 6, 1.7, 0.8)],
    3: [(15, 22, 4, 18, 2.2, 1.8), (16, 20, 27, 15, 2.2, 1.8), (15, 15, 6, 8, 2.1, 1.5),
        (15, 12, 24, 6, 2.0, 1.2)],
    4: [(15, 22, 4, 18, 2.4, 1.8), (16, 20, 28, 15, 2.4, 1.8), (15, 14, 5, 7, 2.3, 1.5),
        (15, 11, 26, 4, 2.3, 1.5), (15, 9, 14, 1, 1.8, 0.8)],
    5: [(15, 22, 3, 17, 2.6, 1.8), (16, 19, 29, 14, 2.6, 1.8), (15, 14, 4, 6, 2.4, 1.5),
        (15, 11, 27, 4, 2.4, 1.5), (15, 8, 13, 1, 1.9, 0.8)],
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
        eleaf(sp, LEAF, bx, by, ex, ey, W, bend, prof=0.7)
    for (st, x, y, L, bend, W, col) in PODS.get(stage, []):
        stem(sp, [(st[0], st[1]), (x, y - 1)], tone=2)
        chili_pod(sp, "gh_chili_red" if col else "gh_chili_unripe", x, y, L, bend, W)
    if stage == 5:
        chili_pod(sp, "gh_chili_unripe", 15, 20, 5, -0.5, 3)
    flowers = {2: ((13, 22), (19, 19)), 3: ((13, 19), (19, 17)), 4: ((13, 17),), 5: ()}
    for (x, y) in flowers.get(stage, ()):
        small_bloom(sp, x, y)
    return sp
