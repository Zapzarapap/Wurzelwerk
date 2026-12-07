"""Monstera – Pflanzenhandlung. Überarbeitet: unregelmäßig, überlappend, hängende Blätter."""
REGION = "pflanzenhandlung"

import math

from pixel import Sprite, OUTLINE
from parts_pflanzenhandlung import pot, soil_strip, SOIL_Y, PSprite
from parts_pflanzenhandlung import leaf, stem, uv_to_xy


def cut_slits(lay, cells, geom, L, W, ts, depth=0.85, slope=0.3):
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
                if c.vn > 0.5:
                    lay.erase(*q)
                    if c.vn > 0.7:   # Einschnitt am Rand zwei Pixel breit
                        lay.erase(q[0], q[1] + 1)
                else:
                    lay.px(*q, OUTLINE)


# Reihenfolge = Zeichenreihenfolge (hinten -> vorn).
# (Stielfuß x, Ansatz x, Ansatz y, Winkel, Länge, halbe Breite, Biegung, Schlitze, Stielbiegung)
STAGES = {
    1: [(15.5, 15.5, 19.5, -92, 7, 4.0, 0, (), 0)],
    2: [(14.5, 12.0, 14.0, -120, 10.5, 5.6, -4, (0.36, 0.62), 1),
        (17, 20.0, 18.5, -50, 7, 3.9, 8, (), -1)],
    3: [(14.5, 12.0, 12.5, -110, 11, 5.8, 2, (0.32, 0.54, 0.76), 1),
        (16.5, 21.5, 16.5, -36, 8.5, 4.6, 12, (0.46,), -1),
        (14, 9.5, 20, -172, 6.5, 3.8, -20, (), 1)],
    4: [(14.5, 12.0, 11.5, -112, 11.5, 6.0, 0, (0.32, 0.54, 0.76), 1),
        (16.5, 21.5, 14.5, -38, 9.5, 5.0, 10, (0.4, 0.62), -1),
        (14, 9.5, 20, -172, 7, 4.2, -20, (0.5,), 1)],
    5: [(14.5, 10.0, 12.0, -130, 11, 5.8, -6, (0.32, 0.54, 0.76), 1.5),
        (16.5, 21.5, 11.5, -52, 11, 5.8, 8, (0.32, 0.54, 0.76), -1.5),
        (14, 9, 21, -172, 7, 4.2, -22, (0.5,), 0),
        (17.5, 23.5, 21, -14, 7.5, 4.4, 22, (0.46,), -1)],
}


def draw(stage: int) -> Sprite:
    sp = PSprite()
    pot(sp, "ph_pot_white")
    for (sx, bx, by, ang, L, W, bend, splits, sb) in STAGES[stage]:
        stem(sp, sx, SOIL_Y, bx, by, bend=sb)
        lay, cells = leaf(sp, "ph_bonsai_leaf", bx, by, ang, L, W, "heart", bend=bend, midrib=4)
        if splits:
            cut_slits(lay, cells, uv_to_xy(bx, by, ang, L, bend), L, W, splits)
    return sp
