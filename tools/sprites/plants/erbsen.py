"""Erbsen – Gewächshaus. Ein Rankstab in der Mitte, daran windet sich eine klare Ranke; an
wechselnden Knoten wenige große, ovale Fiederblätter (ein großes, ein kleines Blättchen) mit
Mittelrippe, Ranken-Locken, weiße Schmetterlingsblüten und ab Stufe 4 gut sichtbare, hängende
Schoten mit Erbsen."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import (stem, greenhouse_ground, stake, winding_stem, pea_bloom, pea_pod,
                                tendril, bleaf, thin_stem, SOIL_Y)

VARIANTS = {
    "weiss": None,
    "lila": {"gh_petal_white": "gh_petal_purple"},   # violett blühende Sorten (z. B. Kapuzinererbse)
}

LEAF = "gh_pea"
SX = 15   # Stab (x, x+1)

# Stab-Spitze, Ranken-Spitze
TOPS = {2: (13, 11), 3: (8, 6), 4: (4, 2), 5: (2, 0)}

# Blätter: (Knoten-y, Seite, Länge) – wechselseitig, viel Luft dazwischen
NODES = {
    2: [(22, -1, 7.0), (16, 1, 6.5)],
    3: [(23, 1, 8.0), (17, -1, 8.5), (11, 1, 8.0)],
    4: [(23, -1, 8.5), (17, 1, 9.0), (11, -1, 8.5), (6, 1, 6.5)],
    5: [(24, 1, 9.0), (18, -1, 9.5), (12, 1, 9.0), (7, -1, 8.0), (3, 1, 5.5)],
}

# Blüten: (Knoten-y, Seite) – sitzt in der Blattachsel, Gegenseite des Blatts
FLOWERS = {
    2: [(16, -1)],
    3: [(17, 1), (11, -1)],
    4: [(11, 1), (6, -1)],
    5: [(3, -1)],
}

# Schoten: (Knoten-y, Seite, Länge) – hängen an kurzem Stiel auf der Gegenseite des Blatts
PODS = {
    4: [(17, -1, 5), (6, -1, 4)],
    5: [(18, 1, 6), (12, -1, 6), (7, 1, 5)],
}


def pea_leaf(sp, x, y, side, L):
    """Erbsenblatt: kurzer Blattstiel, dann ein großes ovales Blatt mit Mittelrippe, das nach
    außen/oben ragt."""
    sd = side
    bleaf(sp, LEAF, [(x + sd * 2, y), (x + sd * L * 0.6, y - L * 0.12), (x + sd * L * 0.98, y - L * 0.38)],
          L * 0.27, prof=0.8)
    thin_stem(sp, [(x, y), (x + sd * 2, y)], ramp="gh_stem")


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if stage == 1:
        # Keimling: kurzer Stängel, zwei große runde Erbsenblätter, kleine Ranken-Locke
        stem(sp, [(16, SOIL_Y), (16, 22), (16, 19)], tone=2)
        bleaf(sp, LEAF, [(16, 22), (12, 21), (8, 17)], 2.4, prof=0.75)
        bleaf(sp, LEAF, [(16, 21), (20, 20), (24, 16)], 2.6, prof=0.75)
        tendril(sp, [(16, 19), (17, 16), (19, 16), (19, 18)])
        return sp
    s_top, v_top = TOPS[stage]
    stake(sp, SX, s_top, 28)
    _, pts = winding_stem(sp, SX + 0.5, v_top, amp=1.6, freq=0.65, ramp="gh_stem")
    ptd = {y: x for (x, y) in pts}
    for (ny, side, L) in NODES[stage]:
        x = ptd.get(ny, SX)
        pea_leaf(sp, x, ny, side, L)
    # Ranken-Locken an der Spitze und an Knoten
    x, y = pts[-1]
    tendril(sp, [(x, y), (x + 2, y - 2), (x + 4, y - 1), (x + 3, y + 1)])
    for (ny, side, L) in NODES[stage][1::2]:
        x = ptd.get(ny, SX)
        tendril(sp, [(x - side, ny - 1), (x - side * 3, ny - 3), (x - side * 5, ny - 2), (x - side * 4, ny)])
    for (ny, side, L) in PODS.get(stage, []):
        x = ptd.get(ny, SX)
        px = x + side * 4 - (1 if side < 0 else 0)
        thin_stem(sp, [(x, ny), (x + side * 2, ny - 1), (px + 1, ny)], ramp="gh_stem")
        pea_pod(sp, "gh_pea_pod", px, ny + 1, L, 0)
    for (ny, side) in FLOWERS.get(stage, []):
        x = ptd.get(ny, SX)
        fy = max(ny - 2, 3)
        thin_stem(sp, [(x, ny), (x + side * 2, ny - 1), (x + side * 3, fy + 1)], ramp="gh_stem")
        pea_bloom(sp, x + side * 4, fy)
    return sp
