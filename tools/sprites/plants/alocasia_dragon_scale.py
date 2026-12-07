"""Alocasia Dragon Scale – Pflanzenhandlung. Silbrige, dicke Blätter mit dunkelgrünen eingeprägten Adern, sehr kompakt."""
REGION = "pflanzenhandlung"

from pixel import Sprite, LIGHT, BASE, SHADE, OUTLINE
from parts_pflanzenhandlung import pot, soil_strip, SOIL_Y, PSprite
from parts_pflanzenhandlung import leaf, stem, veins, herringbone, uv_to_xy

# (Stielfuß x, Ansatz x, Ansatz y, Winkel, Länge, halbe Breite, Biegung, jung?, Stielbiegung)
STAGES = {
    1: [(15.5, 15.5, 20, -92, 5.5, 3.6, 0, False, 0)],
    2: [(14.5, 12.5, 17, -122, 7.5, 5.0, -8, False, 1),
        (16.5, 18.5, 18.5, -62, 5, 3.1, 4, True, -0.5)],
    3: [(14.5, 13, 14.5, -108, 8, 5.4, 4, False, 1),
        (15, 9, 20, -168, 6.5, 4.4, -14, False, 1),
        (16.5, 20, 17.5, -35, 7, 4.6, 14, False, -1)],
    4: [(16.5, 20.5, 12.5, -64, 5.5, 3.3, 4, True, -0.5),
        (14.5, 12, 13.5, -112, 8.5, 5.4, 6, False, 1),
        (14, 8, 20, -168, 7.5, 5.0, -18, False, 1),
        (17, 23, 20.5, -14, 7, 4.8, 22, False, -1)],
    5: [(16.5, 21, 11, -66, 6, 3.6, 4, True, -0.5),
        (14.5, 11, 11.5, -112, 9.5, 6.0, 8, False, 1),
        (14, 8.5, 19, -168, 8.5, 5.4, -20, False, 1.5),
        (17, 24, 19.5, -12, 8, 5.0, 26, False, -1)],
}


def draw(stage: int) -> Sprite:
    sp = PSprite()
    pot(sp, "ph_pot_slate")
    for (sx, bx, by, ang, L, W, bend, young, sb) in STAGES[stage]:
        stem(sp, sx, SOIL_Y, bx, by, bend=sb, thick=2 if L >= 7 else 1)
        ramp = "ph_dragon_young" if young else "ph_silver"
        lay, cells = leaf(sp, ramp, bx, by, ang, L, W, "heart", bend=bend)
        n = 0 if W < 3.5 else (1 if W < 4.6 else (2 if W < 5.8 else 3))
        veins(sp, "ph_silver_vein", cells,
              herringbone(L, W, n=n, t0=0.24, t1=0.55, slope=0.9, reach=0.74, gap=0.9),
              tone=OUTLINE if not young else SHADE, geom=uv_to_xy(bx, by, ang, L, bend))
    return sp
