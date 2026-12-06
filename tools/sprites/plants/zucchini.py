"""Zucchini – Gewächshaus. Kompakter Busch ohne Ranken: sehr große, spitz gelappte,
silbrig gefleckte Blätter auf dicken Stielen rund um die Mitte, große gelbe
Trichterblüte; Stufe 5 dunkelgrüne Zucchini, die vorne auf der Erde liegen."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, LIGHT, HIGHLIGHT
from parts_gewaechshaus import (stem, paint, greenhouse_ground, eleaf, thin_stem, trumpet_bloom, lying_squash,
                                TRUMPET_BIG, TRUMPET_SMALL, SOIL_Y)

LEAF = "gh_zucchini_leaf"
FRUIT = "gh_zucchini"
UP = -math.pi / 2
CX, CY = 16, 25  # Herz der Pflanze


def leaf(sp, x, y, R, tilt=0.0):
    """Große, spitz gelappte Blätter: Mittellappen + zwei seitliche, mit Rippen."""
    a0 = UP + tilt
    bx, by = x - math.cos(a0) * R * 0.6, y - math.sin(a0) * R * 0.6
    for da, ln, w in ((-0.9, 1.0, 0.36), (0.9, 1.0, 0.36), (0.0, 1.5, 0.46)):
        a = a0 + da
        eleaf(sp, LEAF, bx, by, bx + math.cos(a) * R * ln, by + math.sin(a) * R * ln, R * w, 0.6 * (1 if da >= 0 else -1), prof=0.8)


def petiole(sp, x, y, bend=0.0):
    thin_stem(sp, [(CX, CY), ((CX + x) / 2 + bend, (CY + y) / 2 + 1), (x, y)])


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if stage == 1:
        stem(sp, [(16, 27), (16, 23)])
        eleaf(sp, LEAF, 16, 24, 9, 21, 2.0, 1.0, prof=0.8)
        eleaf(sp, LEAF, 16, 24, 23, 21, 2.0, 1.0, prof=0.8)
    elif stage == 2:
        petiole(sp, 10, 18, -1)
        petiole(sp, 22, 17, 1)
        petiole(sp, 16, 14, 0)
        leaf(sp, 9.5, 17, 4.0, -0.5)
        leaf(sp, 22.5, 16, 4.2, 0.5)
        leaf(sp, 16, 12.5, 4.4, 0.0)
        trumpet_bloom(sp, 14, 20, TRUMPET_SMALL)
    elif stage == 3:
        petiole(sp, 9, 16, -1)
        petiole(sp, 23, 15, 1)
        petiole(sp, 16, 12, 0)
        petiole(sp, 5, 23, 0)
        leaf(sp, 8.5, 15, 5.0, -0.5)
        leaf(sp, 23.5, 14, 5.2, 0.5)
        leaf(sp, 16, 10, 5.4, 0.0)
        leaf(sp, 4.5, 22, 3.4, -1.0)
        lying_squash(sp, FRUIT, 19, 25, 24.5, h=2.6, blossom=True)
        trumpet_bloom(sp, 12, 19, TRUMPET_BIG)
    elif stage == 4:
        petiole(sp, 8, 15, -1)
        petiole(sp, 24, 14, 1)
        petiole(sp, 16, 10, 0)
        petiole(sp, 5, 22, 0)
        leaf(sp, 16, 8.5, 5.8, 0.0)
        leaf(sp, 7.5, 13.5, 5.6, -0.55)
        leaf(sp, 24.5, 12.5, 5.6, 0.55)
        leaf(sp, 5, 21.5, 3.8, -1.0)
        lying_squash(sp, FRUIT, 18, 26, 24.5, h=3.2, blossom=True)
        trumpet_bloom(sp, 12, 18, TRUMPET_BIG)
    else:
        petiole(sp, 7, 14, -1)
        petiole(sp, 25, 13, 1)
        petiole(sp, 16, 10, 0)
        petiole(sp, 4, 21, 0)
        petiole(sp, 28, 20, 0)
        leaf(sp, 16, 9, 6.2, 0.05)
        leaf(sp, 6.5, 12.5, 6.0, -0.55)
        leaf(sp, 25.5, 11.5, 6.0, 0.6)
        leaf(sp, 3.5, 20.5, 3.8, -1.1)
        leaf(sp, 28, 19.5, 3.6, 1.1)
        trumpet_bloom(sp, 13, 17, TRUMPET_BIG)
        lying_squash(sp, FRUIT, 19, 28, 23.5, h=3.8, stem_left=True)
        lying_squash(sp, FRUIT, 4, 12, 24.5, h=3.4, stem_left=False)
    return sp
