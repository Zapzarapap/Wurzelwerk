"""Strelitzie (Paradiesvogelblume) – Pflanzenhandlung.

Stil „Elegant“: wenige große Lanzettblätter mit heller Mittelrippe auf dünnen,
leicht geschwungenen Stielen. Vogelkopf-Blüte: schlanke Scheide als Schnabel,
darüber ein Fächer aus 2-3 orangen Blütenblättern, vorn eine blaue Zunge.
"""
REGION = "pflanzenhandlung"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_pflanzenhandlung import pot, soil_strip, SOIL_Y, PSprite
from parts_pflanzenhandlung import leaf, stem, rib

VARIANTS = {
    "orange": {"ph_petal_red": "ph_petal_orange"},
    "gelb": {"ph_petal_red": "ph_petal_yellow"},
}


# (Stielfuß x, Ansatz x, Ansatz y, Winkel, Länge, halbe Breite, Biegung, Stielbiegung)
STAGES = {
    1: [(15.5, 15.5, 19, -88, 7, 1.7, 6, 0)],
    2: [(15, 12.5, 15.5, -108, 10, 2.3, -10, 0.5),
        (16, 20, 17, -60, 8, 2.0, 12, -0.5)],
    3: [(15, 11.5, 14.5, -110, 11, 2.5, -12, 0.5),
        (16.5, 21.5, 15.5, -56, 9.5, 2.2, 16, -0.5),
        (14.5, 9, 19, -158, 8, 2.1, -22, 0.5)],
    4: [(15, 11, 14, -112, 11.5, 2.6, -12, 0.5),
        (17, 22, 15, -54, 10, 2.4, 14, -0.5),
        (14.5, 10, 19.5, -156, 8, 2.1, -20, 0.5),
        (17, 22, 20, -28, 7.5, 2.0, 18, -0.5)],
    5: [(15, 10.5, 15, -114, 12.5, 2.8, -12, 0.5),
        (17, 22.5, 15.5, -54, 11, 2.6, 14, -0.5),
        (14.5, 9.5, 19.5, -156, 8.5, 2.2, -20, 0.5),
        (17, 22.5, 20, -28, 8, 2.1, 18, -0.5)],
}

# Blüte: (Stielfuß x, Stielbiegung, Ansatz x, y, Größe 0..3)
FLOWERS = {
    1: None,
    2: (16, 1.0, 17, 12, 0),
    3: (16, 1.0, 17, 11, 1),
    4: (16, 0.5, 16.5, 10, 2),
    5: (16, 0.5, 16.5, 10, 3),
}
# je Größe: Schnabel-Länge/-Breite, orange Blätter (Winkel, Länge, halbe Breite), Zunge (Länge)
BIRD = {
    0: dict(beak=(4.0, 1.0), petals=[(-80, 4.0, 1.0)], tongue=0),
    1: dict(beak=(5.5, 1.1), petals=[(-62, 5.5, 1.0), (-104, 5.5, 1.0)], tongue=3.0),
    2: dict(beak=(7.0, 1.2), petals=[(-44, 6.5, 1.0), (-82, 7.5, 1.1), (-120, 6.5, 1.0)], tongue=4.0),
    3: dict(beak=(8.0, 1.3), petals=[(-40, 7.5, 1.1), (-80, 9.0, 1.2), (-122, 7.5, 1.1)], tongue=5.0),
}


def blade(sp, bx, by, ang, L, W, bend):
    veins = rib(BASE, 0.5, 0.02, 0.92) if L >= 6 else (lambda c: None)
    leaf(sp, "ph_strel", bx, by, ang, L, W, "lance", bend=bend, tip=True,
         overlays=[("ph_strel_rib", veins)])


def bird(sp, x, y, size):
    """Vogelkopf-Blüte; (x, y) = Ansatz der Scheide am Stiel, Schnabel zeigt nach links oben."""
    d = BIRD[size]
    # Orange Blätter (hinter der Scheide), vom Ansatz aufgefächert
    for ang, L, W in d["petals"]:
        leaf(sp, "ph_petal_red", x + 0.5, y - 1.0, ang, L, W, "lance", bend=8 if ang > -86 else -8,
             midrib=None, tip=True)
    bl, bw = d["beak"]
    leaf(sp, "ph_strel_spathe", x + 2, y + 0.5, -172, bl, bw, "lance", bend=16, midrib=None, tip=False)
    if d["tongue"]:
        leaf(sp, "ph_petal_blue", x - 1, y - 0.5, -150, d["tongue"], 0.8, "lance", bend=-8,
             midrib=None, lit=LIGHT, dark=BASE)


def draw(stage: int) -> Sprite:
    sp = PSprite()
    pot(sp, "ph_pot_cream")
    fl = FLOWERS[stage]
    if fl:
        sx, sb, bx, by, size = fl
        stem(sp, sx, SOIL_Y, bx, by, bend=sb, ramp="ph_strel", thick=1)
    for (sx, bx, by, ang, L, W, bend, sb) in STAGES[stage]:
        stem(sp, sx, SOIL_Y, bx, by, bend=sb, ramp="ph_strel", thick=1)
        blade(sp, bx, by, ang, L, W, bend)
    if fl:
        bird(sp, fl[2], fl[3], fl[4])
    return sp
