"""Calathea orbifolia – Pflanzenhandlung.

Große, breit-ovale bis runde Blätter in sattem Grün mit kräftigen silbrigen
Querstreifen (von der Mittelrippe schräg zum Rand). Buschig: alle Stiele
kommen aus der Mitte, Blätter stehen schräg aufrecht und überlappen sich.
"""
REGION = "pflanzenhandlung"

from pixel import Sprite, LIGHT, BASE, SHADE, HIGHLIGHT
from parts_pflanzenhandlung import pot, soil_strip, SOIL_Y, PSprite
from parts_pflanzenhandlung import leaf, stem, veins, uv_to_xy

# (Stielfuß x, Ansatz x, Ansatz y, Winkel, Länge, halbe Breite, Biegung, Stielbiegung)
STAGES = {
    1: [(15.5, 15.5, 20, -95, 7, 2.8, 4, 0)],
    2: [(15, 13.5, 16.5, -110, 10, 3.8, -6, 0.5),
        (16, 19, 18.5, -55, 8.5, 3.3, 8, -0.5)],
    3: [(15, 14, 14.5, -105, 10.5, 4.0, -4, 0.5),
        (16, 19.5, 16.5, -52, 9.5, 3.7, 10, -0.5),
        (15, 11, 19.5, -148, 8, 3.2, -14, 0.5)],
    4: [(15, 13.5, 13, -104, 11, 4.1, -4, 0.5),
        (16, 19.5, 15, -60, 10.5, 3.9, 8, -0.5),
        (15, 10.5, 18.5, -146, 9.5, 3.7, -16, 1),
        (16, 21.5, 20.5, -22, 8.5, 3.4, 18, -1)],
    5: [(15, 12.5, 12, -108, 12, 4.4, -4, 0.5),
        (16, 20, 12, -66, 11.5, 4.2, 6, -0.5),
        (15, 10, 18, -146, 10, 4.0, -16, 1),
        (16, 22, 19, -28, 10, 3.8, 16, -1)],
}


def stripes(L, W, spacing=2.2, slope=0.45):
    """Silberne Querstreifen: von der Mittelrippe schräg nach außen/vorn, beidseitig."""
    lines = []
    u = L * 0.12
    while u < L * 0.86:
        for sgn in (1, -1):
            lines.append(((u, sgn * 0.6), (u + slope * W, sgn * W)))
        u += spacing
    return lines


def draw(stage: int) -> Sprite:
    sp = PSprite()
    pot(sp, "ph_pot_white")
    for (sx, bx, by, ang, L, W, bend, sb) in STAGES[stage]:
        stem(sp, sx, SOIL_Y, bx, by, bend=sb)
        lay, cells = leaf(sp, "ph_cal_orb", bx, by, ang, L, W, "round", bend=bend, midrib=LIGHT)
        if L >= 6:
            geom = uv_to_xy(bx, by, ang, L, bend)
            veins(sp, "ph_cal_stripe", cells, stripes(L, W, spacing=3.0 if L >= 9 else 3.2),
                  tone=BASE, geom=geom)
    return sp
