"""Monstera – Pflanzenhandlung. Überarbeitet: unregelmäßig, überlappend, hängende Blätter."""
REGION = "pflanzenhandlung"

import math

from pixel import Sprite, OUTLINE
from parts_pflanzenhandlung import pot, soil_strip, SOIL_Y, PSprite
from parts_pflanzenhandlung import leaf, stem, uv_to_xy


def cut_slits(lay, cells, geom, L, W, ts, depth=0.8, slope=0.22):
    """Monstera-Schlitze als dunkle Linien vom Blattrand Richtung Mittelrippe.

    ts: Positionen (Anteil von L) an der Mittelrippe; jeder Schlitz läuft schräg
    nach außen Richtung Spitze. Innen bleibt es eine Outline-farbene Linie, am
    Rand wird die Randzelle entfernt, so dass eine saubere Kerbe entsteht."""
    for tk in ts:
        u0 = tk * L
        for sgn in (1, -1):
            path = []
            for i in range(0, 40):
                f = i / 39
                v = sgn * (W * (1 - depth) + f * (W * depth + 1.0))
                x, y = geom(u0 + slope * abs(v), v)
                q = (math.floor(x), math.floor(y))
                if q not in path:
                    path.append(q)
            for q in path:
                c = cells.get(q)
                if c is None or c.t > 0.93:
                    continue
                if c.vn > 0.74:
                    lay.erase(*q)
                else:
                    lay.px(*q, OUTLINE)


# Reihenfolge = Zeichenreihenfolge (hinten -> vorn).
# (Stielfuß x, Ansatz x, Ansatz y, Winkel, Länge, halbe Breite, Biegung, Schlitze, Stielbiegung)
STAGES = {
    1: [(15.5, 15.5, 19.5, -92, 7, 4.0, 0, (), 0)],
    2: [(14.5, 12.0, 14.0, -120, 10.5, 5.6, -4, (0.36, 0.62), 1),
        (17, 20.0, 18.5, -50, 7, 3.9, 8, (), -1)],
    3: [(15, 12.5, 13.0, -106, 10.5, 5.8, 2, (0.32, 0.54, 0.76), 1),
        (16.5, 21.5, 17.0, -30, 8.0, 4.6, 12, (0.46,), -1),
        (14, 9, 19.5, -170, 6.5, 4.0, -20, (), 1)],
    4: [(15, 12.5, 12.0, -110, 11, 6.0, 0, (0.32, 0.54, 0.76), 1),
        (16.5, 21, 14.5, -38, 9, 5.0, 10, (0.4, 0.62), -1),
        (14, 9, 19.5, -172, 7.5, 4.4, -20, (0.5,), 1.5)],
    5: [(14.5, 10, 12.5, -128, 10.5, 5.8, -6, (0.32, 0.54, 0.76), 1.5),
        (16.5, 21.5, 12, -54, 10.5, 5.8, 8, (0.32, 0.54, 0.76), -1),
        (15.5, 15.5, 16.5, -92, 5.5, 3.2, 0, (), 0),
        (17.5, 23.5, 20.5, -12, 7.5, 4.4, 22, (0.46,), -1),
        (14, 8.5, 21, -170, 7.0, 4.2, -22, (0.5,), 0)],
}


def draw(stage: int) -> Sprite:
    sp = PSprite()
    pot(sp)
    for (sx, bx, by, ang, L, W, bend, splits, sb) in STAGES[stage]:
        stem(sp, sx, SOIL_Y, bx, by, bend=sb)
        lay, cells = leaf(sp, "ph_bonsai_leaf", bx, by, ang, L, W, "heart", bend=bend, midrib=4)
        if splits:
            cut_slits(lay, cells, uv_to_xy(bx, by, ang, L, bend), L, W, splits)
    return sp
