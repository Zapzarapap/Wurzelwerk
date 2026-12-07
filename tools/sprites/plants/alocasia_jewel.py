"""Jewel Alocasia – Pflanzenhandlung. Sattes Grün, zwei Tonhälften, klare helle Adern (Mittelrippe + Fischgrät), luftig."""
REGION = "pflanzenhandlung"

from pixel import Sprite, LIGHT, BASE, SHADE, HIGHLIGHT
from parts_pflanzenhandlung import pot, soil_strip, SOIL_Y, PSprite
from parts_pflanzenhandlung import leaf, stem, veins, uv_to_xy, herringbone

# (Stielfuß x, Ansatz x, Ansatz y, Winkel, Länge, halbe Breite, Biegung, jung?, Stielbiegung)
STAGES = {
    1: [(15.5, 15.5, 19.5, -92, 6.5, 3.2, 0, False, 0)],
    2: [(14, 13, 16, -125, 8, 4.0, -8, False, 1),
        (16.5, 19.5, 18, -52, 7, 3.4, 8, False, -1),
        (15.5, 16, 19.5, -85, 4.5, 2.3, 0, True, 0)],
    3: [(13, 12, 12.5, -105, 8.5, 4.0, 6, False, 1),
        (17.5, 19.5, 14.5, -65, 7.5, 3.6, 4, False, -1),
        (13.5, 9.5, 18.5, -155, 7, 3.4, -18, False, 1)],
    4: [(13, 11, 11.5, -112, 10, 3.8, 6, False, 1),
        (17.5, 21, 13, -62, 9, 3.5, 4, False, -1),
        (13.5, 8.5, 18.5, -158, 8, 3.3, -18, False, 1),
        (16.5, 23, 19, -22, 8, 3.3, 16, False, -1)],
    5: [(13, 11, 10, -110, 11, 4.0, 6, False, 1),
        (17.5, 21.5, 11, -66, 10.5, 3.8, -4, False, -1),
        (13.5, 8, 17, -156, 9, 3.5, -18, False, 1),
        (17, 24, 17.5, -24, 9, 3.5, 14, False, -1.5),
        (15.5, 15.5, 6, -90, 6, 2.6, 0, True, 0)],
}


def draw(stage: int) -> Sprite:
    sp = PSprite()
    pot(sp)
    for (sx, bx, by, ang, L, W, bend, young, sb) in STAGES[stage]:
        stem(sp, sx, SOIL_Y, bx, by, bend=sb, thick=1)
        if young:
            leaf(sp, "ph_jewel", bx, by, ang, L, W, "heart", bend=bend, lit=LIGHT + 1, dark=LIGHT, midrib=4)
            continue
        lay, cells = leaf(sp, "ph_jewel", bx, by, ang, L, W, "heart", bend=bend, midrib=None)
        geom = uv_to_xy(bx, by, ang, L, bend)
        veins(sp, "ph_jewel_light", cells, herringbone(L, W, n=3 if L >= 10 else (2 if L >= 8 else 1), t0=0.22, t1=0.55, slope=1.0,
                                                       reach=0.8, rib_t=0.9), tone=HIGHLIGHT, geom=geom)
    return sp
