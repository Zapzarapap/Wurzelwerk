"""Erbsen – Gewächshaus. Zwei Ranken klettern an Reisigzweigen hoch: kleine runde,
bläulich-grüne Fiederblättchen, Ranken-Locken, weiße Schmetterlingsblüten; ab Stufe 4
erste, in Stufe 5 viele hängende grüne Schoten."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import (stem, blob_leaf, greenhouse_ground, brushwood, winding_stem, pea_bloom, pea_pod,
                                tendril, SOIL_Y)

VARIANTS = {
    "weiss": None,
    "lila": {"gh_petal_white": "gh_petal_purple"},   # violett blühende Sorten (z. B. Kapuzinererbse)
}

LEAF = "gh_pea"

# Reisig: (x unten, x oben, y oben, Seitenzweige)
TWIGS = {
    2: [(12, 10, 13, [(0.5, -2, -2)]), (20, 22, 14, [(0.45, 2, -2)])],
    3: [(12, 9, 7, [(0.4, -3, -2), (0.75, 2, -3)]),
        (20, 23, 8, [(0.35, 3, -2), (0.7, -2, -3)])],
    4: [(12, 8, 3, [(0.35, -3, -2), (0.65, 3, -3), (0.85, -2, -2)]),
        (20, 24, 3, [(0.3, 3, -2), (0.6, -3, -3), (0.85, 2, -2)])],
    5: [(12, 8, 1, [(0.3, -3, -2), (0.6, 3, -3), (0.9, -3, -2)]),
        (20, 24, 1, [(0.3, 3, -2), (0.55, -3, -3), (0.9, 3, -2)])],
}

# Ranken: (x Mitte, y oben, Phase)
VINES = {
    1: [(15.5, 22, 0.0)],
    2: [(11.5, 13, 0.0), (20.5, 14, 2.0)],
    3: [(10.5, 8, 0.0), (21.5, 9, 2.0)],
    4: [(10.0, 5, 0.0), (22.0, 6, 2.0)],
    5: [(10.0, 4, 0.0), (22.0, 5, 2.0)],
}

FLOWERS = {
    2: [(8, 16), (24, 18)],
    3: [(7, 11), (25, 13), (14, 17)],
    4: [(6, 8), (26, 10), (14, 17)],
    5: [(6, 6), (26, 9), (11, 21), (17, 16)],
}

# Schoten: (x, y, Länge, Schwung)
PODS = {
    2: [(13, 18, 3, 0)],
    3: [(12, 18, 4, 0), (21, 14, 4, 0)],
    4: [(5, 13, 5, -1), (13, 14, 5, -1), (25, 15, 5, 1), (18, 9, 4, 1)],
    5: [(5, 12, 6, -1), (13, 13, 6, -1), (18, 8, 5, 1), (25, 15, 6, 1), (16, 19, 5, 0)],
}


def leaflet_pair(sp, x, y, r, side):
    """Ein Blatt an einem Knoten: kurzer Blattstiel, zwei runde Fiederblättchen
    (oben größer), dazu ein kleines Nebenblatt am Stängel. side = Richtung."""
    stem(sp, [(x, y), (x + side * 3, y - 2)])
    for (dx, dy, rr) in ((side * 3.4, -2.8, r * 1.2), (side * 2.0, 0.6, r * 0.9)):
        blob_leaf(sp, LEAF, x + dx, y + dy, rr, rr * 0.85)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    for (xb, xt, yt, tw) in TWIGS.get(stage, []):
        brushwood(sp, xb, SOIL_Y + 1, xt, yt, tw)
    if stage == 1:
        # Keimling: kurzer Stängel, zwei große runde Erbsenblätter, Ranken-Locke
        stem(sp, [(15, SOIL_Y), (15, 21), (16, 18)])
        blob_leaf(sp, LEAF, 12.5, 20.5, 2.6, 2.1, ang=-20)
        blob_leaf(sp, LEAF, 19.5, 19.5, 2.8, 2.2, ang=20)
        stem(sp, [(14, 22), (13, 21)])
        stem(sp, [(17, 21), (18, 20)])
        tendril(sp, [(16, 18), (17, 15), (19, 15), (19, 17)])
        return sp
    for vi, (vx, vtop, ph) in enumerate(VINES[stage]):
        _, pts = winding_stem(sp, vx, vtop, amp=1.0 if stage > 1 else 0, freq=0.6, phase=ph)
        r = 1.7 if stage <= 2 else 1.5
        step = 5 if stage >= 3 else 6
        for k, (x, y) in enumerate(pts[2::step]):
            side = 1 if (k + vi) % 2 == 0 else -1
            if stage == 1:
                side = 1 if k % 2 == 0 else -1
            leaflet_pair(sp, x, y, r if k < len(pts) // step - 1 else r * 0.8, side)
        # Ranken-Locke an der Spitze
        x, y = pts[-1]
        if stage >= 2:
            d = -1 if vi == 0 else 1
            tendril(sp, [(x, y), (x + d * 2, y - 2), (x + d * 3, y)])
    if stage >= 3:
        for (vx, vtop, ph) in VINES[stage]:
            for yy in range(vtop + 5, SOIL_Y - 4, 6):
                d = -1 if vx < 16 else 1
                tendril(sp, [(vx + d, yy), (vx + d * 3, yy - 1), (vx + d * 3, yy + 1)])
    for (x, y, L, b) in PODS.get(stage, []):
        pea_pod(sp, "gh_pea_pod", x, y, L, b)
    for (x, y) in FLOWERS.get(stage, []):
        pea_bloom(sp, x, y)
    return sp
