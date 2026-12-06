"""Chili – Gewächshaus. Buschig verzweigt, ab Stufe 4 grüne, in Stufe 5 reife Schoten."""
REGION = "gewaechshaus"

from pixel import Sprite
from parts_gewaechshaus import clump, greenhouse_ground, chili_pod, stem, blade, small_bloom

VARIANTS = {
    "rot": None,
    "gelb": {"gh_chili_red": "gh_chili_yellow"},
    "gruen": {"gh_chili_red": "gh_chili_green"},
    "orange": {"gh_chili_red": "gh_chili_orange"},
}

LEAF = "gh_leaf_deep"

# Stiele (x0, y0, x1, y1)
STEMS = {
    1: [(15, 27, 16, 23)],
    2: [(15, 27, 15, 15), (15, 22, 11, 18), (16, 20, 20, 16)],
    3: [(15, 27, 15, 12), (15, 21, 10, 14), (16, 19, 21, 13), (15, 14, 13, 10)],
    4: [(15, 27, 15, 10), (15, 20, 10, 13), (16, 19, 21, 12), (15, 14, 12, 8), (16, 13, 19, 8)],
    5: [(15, 27, 15, 9), (15, 19, 8, 12), (16, 18, 23, 11), (15, 13, 10, 7), (16, 12, 21, 6)],
}

# Blätter: (Ansatz x, y, Winkel, Länge, halbe Breite) – schmal-eiförmig, spitz
LEAVES = {
    1: [(16, 23, -150, 3.8, 1.2), (16, 23, -30, 3.8, 1.2)],
    2: [(15, 25, 165, 3.6, 1.7), (16, 24, 15, 3.6, 1.7), (11, 18, -160, 4.6, 1.9),
        (20, 16, -20, 4.6, 1.9), (15, 16, -100, 4.6, 1.9), (13, 20, -130, 3.6, 1.7),
        (18, 17, -50, 3.6, 1.7)],
    3: [(15, 24, 165, 4, 1.9), (16, 23, 18, 4, 1.9),
        (10, 14, -165, 5, 2.0), (10, 14, -120, 4.5, 1.9), (13, 10, -140, 5, 2.0),
        (15, 12, -100, 5, 1.9), (21, 13, -15, 5, 2.0), (21, 13, -62, 4.5, 1.8),
        (15, 12, -60, 4, 1.8)],
    4: [(15, 24, 165, 4, 1.9), (16, 23, 18, 4, 1.9),
        (10, 13, -168, 5, 2.0), (10, 13, -122, 5, 1.9),
        (12, 9, -150, 5, 2.0), (15, 11, -100, 5, 1.9), (15, 11, -62, 4, 1.8),
        (19, 8, -40, 5, 2.0), (21, 12, -12, 5, 2.0), (21, 12, -60, 4, 1.8)],
    5: [(15, 24, 165, 4, 1.9), (16, 23, 18, 4, 1.9),
        (8, 12, -172, 6, 2.1), (8, 12, -125, 5, 2.0),
        (10, 7, -152, 6, 2.1), (10, 7, -82, 5, 1.9),
        (15, 9, -112, 5, 1.9), (16, 9, -62, 5, 1.9),
        (21, 6, -28, 6, 2.1), (21, 6, -108, 4, 1.8),
        (23, 11, -8, 6, 2.1), (23, 11, -55, 5, 2.0)],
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


CLUMP = {3: (16, 5, 4), 4: (13, 6, 5), 5: (12, 8, 6)}  # Blattmasse hinter den Blättern


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if stage >= 3:
        cy, rx, ry = CLUMP[stage]
        clump(sp, LEAF, 16, cy, rx, ry, bumps=6 if stage < 5 else 8, seed=stage)
    for (x0, y0, x1, y1) in STEMS[stage]:
        stem(sp, [(x0, y0), (x1, y1)], w=2 if (x0, y0) == (15, 27) else 1)
    for (bx, by, ang, L, W) in LEAVES[stage]:
        blade(sp, LEAF, bx, by, ang, L * 1.1, W * 1.25, rib=L >= 5)
    for (st, x, y, L, bend, W, col) in PODS.get(stage, []):
        stem(sp, [(st[0], st[1]), (x, y - 1)])
        chili_pod(sp, "gh_chili_red" if col else "gh_chili_unripe", x, y, L, bend, W)
    if stage == 5:
        chili_pod(sp, "gh_chili_unripe", 15, 20, 5, -0.5, 3)
    flowers = {2: ((13, 22), (19, 19)), 3: ((13, 19), (19, 17)), 4: ((13, 17),), 5: ()}
    for (x, y) in flowers.get(stage, ()):
        small_bloom(sp, x, y)
    return sp
