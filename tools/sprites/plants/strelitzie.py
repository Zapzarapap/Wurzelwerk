"""Strelitzie (Paradiesvogelblume) – Pflanzenhandlung.

Große, paddelförmige, aufrechte Blätter auf langen, steifen Stielen (Fächerwuchs).
Stufe 5 mit Vogelkopf-Blüte: waagerechte Blütenscheide als „Schnabel“, darauf
aufgestellte orange Kelchblätter als „Federschopf“ und blaue Pfeilzunge.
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
    1: [(15.5, 15.5, 20, -86, 7, 1.6, 6, 0)],
    2: [(15, 13.5, 16.5, -110, 9.5, 2.2, -10, 0),
        (16, 18, 19, -62, 7, 1.8, 10, 0)],
    3: [(15, 13, 15, -106, 10, 2.3, -10, 0.5),
        (16.5, 20, 16.5, -54, 8.5, 2.1, 16, -0.5),
        (15.5, 15.5, 19, -84, 6.5, 1.8, 4, 0)],
    4: [(15, 12, 15, -112, 9.5, 2.4, -8, 0.5),
        (17, 22, 17, -52, 8.5, 2.3, 12, -0.5),
        (14, 9.5, 18, -150, 9, 2.3, -22, 0.5),
        (16, 17.5, 18, -84, 7, 2.0, 5, 0)],
    5: [(15, 10.5, 12.5, -114, 11, 2.7, -8, 0.5),
        (17, 24.5, 13, -60, 11, 2.7, 12, -0.5),
        (14, 11, 19.5, -160, 8, 2.4, -20, 0.5),
        (17.5, 22, 19.5, -24, 7.5, 2.3, 18, -0.5)],
}

# Blütenstände: (Stielfuß x, Ansatz x, y, Größe 1..4, Stielbiegung)
FLOWERS = {
    1: [],
    2: [(17.5, 21, 12.5, 2, 0.5)],
    3: [(17.5, 22, 11.5, 3, 0.5)],
    4: [(16, 20, 11.5, 4, 0)],
    5: [(16, 21, 12.5, 5, 0)],
}


def blade(sp, bx, by, ang, L, W, bend):
    veins = rib(BASE, 0.5, 0.02, 0.92) if L >= 6 else (lambda c: None)
    leaf(sp, "ph_strel", bx, by, ang, L, W, "paddle", bend=bend,
         overlays=[("ph_strel_rib", veins)])


# Vogelkopf-Blüte in vier Größen. Je Größe: Schnabel-Länge, Spitzen des orangen Schopfs,
# Pfeilzunge. Schnabel zeigt nach links.
BIRD = {
    1: dict(beak=4, under=0, spikes=[[(-1, -1), (-1, -2)], [(-2, -1), (-3, -2)]], blue=[]),
    2: dict(beak=6, under=3, spikes=[[(-4, -1), (-5, -2)], [(-2, -1), (-2, -2), (-2, -3)], [(0, -1), (1, -2)]],
            blue=[(-3, -1)]),
    3: dict(beak=7, under=4, spikes=[[(-4, -1), (-5, -2), (-5, -3), (-6, -4)],
                                     [(-2, -1), (-2, -2), (-2, -3), (-2, -4), (-1, -5)],
                                     [(0, -1), (1, -2), (2, -3)]],
            blue=[(-3, -1), (-4, -2)]),
    4: dict(beak=8, under=4, spikes=[[(-5, -1), (-6, -2), (-6, -3), (-7, -4), (-7, -5), (-8, -6)],
                                     [(-3, -1), (-3, -2), (-3, -3), (-3, -4), (-2, -5), (-2, -6), (-2, -7)],
                                     [(-1, -1), (0, -2), (1, -3), (2, -4), (3, -4)]],
            blue=[(-4, -1), (-5, -2), (-5, -3)]),
    5: dict(beak=10, under=6, spikes=[[(-6, -1), (-7, -2), (-8, -3), (-8, -4), (-9, -5), (-9, -6), (-10, -7)],
                                      [(-4, -1), (-4, -2), (-4, -3), (-4, -4), (-3, -5), (-3, -6), (-3, -7), (-3, -8)],
                                      [(-1, -1), (0, -2), (1, -3), (2, -4), (3, -5), (4, -5)]],
            blue=[(-5, -1), (-6, -2), (-6, -3), (-7, -4)]),
}


def bird(sp, x, y, size=4):
    """Vogelkopf-Blüte. (x, y) = Ansatz der Scheide am Stiel (Schnabel zeigt nach links)."""
    d = BIRD[size]
    x, y = int(x), int(y)
    sh = sp.layer("ph_strel_spathe")
    sh.rect(x - d["beak"], y, x, y)
    if d["under"]:
        sh.rect(x - d["under"], y + 1, x, y + 1)
    sh.px(x - d["beak"] - 1, y - 1)
    if size >= 3:
        sh.rect(x - d["beak"] + 2, y + 2, x, y + 2)
    for pts in d["spikes"]:
        cr = sp.layer("ph_petal_red")
        for i, (dx, dy) in enumerate(pts):
            cr.px(x + dx, y + dy)
            if size >= 2 and i < len(pts) - 1:
                cr.px(x + dx + 1, y + dy)      # dickere Federn
    if d["blue"]:
        bl = sp.layer("ph_petal_blue")
        for (dx, dy) in d["blue"]:
            bl.px(x + dx, y + dy)
            if size >= 3:
                bl.px(x + dx + 1, y + dy)


def draw(stage: int) -> Sprite:
    sp = PSprite()
    pot(sp, "ph_pot_cream")
    plan = STAGES[stage]
    for (sx, bx, by, size, sb) in FLOWERS[stage]:
        # Blütenstiel hinter den Blättern
        stem(sp, sx, SOIL_Y, bx, by, bend=sb, ramp="ph_strel", thick=1)
    for i, (sx, bx, by, ang, L, W, bend, sb) in enumerate(plan):
        stem(sp, sx, SOIL_Y, bx, by, bend=sb, ramp="ph_strel", thick=2 if L >= 8 else 1)
        blade(sp, bx, by, ang, L, W, bend)
    for (sx, bx, by, size, sb) in FLOWERS[stage]:
        bird(sp, bx, by, size)
    return sp
