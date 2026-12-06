"""Kürbis – Gewächshaus. Kriechend, große runde, nur leicht gelappte Blätter auf langen
Stielen, Ranken, große Trichterblüte; Stufe 5 flacher, gerippter Kürbis."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, LIGHT, BASE
from parts_gewaechshaus import (stem, ell, shaded, greenhouse_ground, eleaf, thin_stem, pumpkin_fruit, tendril, SOIL_Y)

VARIANTS = {
    "orange": None,
    "gruen": {"gh_pumpkin_orange": "gh_pumpkin_green"},
    "beige": {"gh_pumpkin_orange": "gh_pumpkin_beige"},
}

LEAF = "gh_leaf"
UP = -math.pi / 2


def vine(sp, pts):
    return thin_stem(sp, pts)


def leaf(sp, x, y, R, tilt=0.0):
    """Großes, breites, leicht gewölbtes Kürbisblatt mit Mittelrippe (Mitte x,y)."""
    a = UP + tilt
    dx, dy = math.cos(a), math.sin(a)
    eleaf(sp, LEAF, x - dx * R * 0.9, y - dy * R * 0.9, x + dx * R * 1.1, y + dy * R * 1.1, R * 0.8, 0.8 * (1 if tilt >= 0 else -1), prof=0.75)


def bloom(sp, x, y):
    """Große gelb-orange Trichterblüte von schräg oben."""
    pts = ell(x, y, 2.6, 2.0)
    shaded(sp, "gh_petal_yellow", pts, x, y, 2.6, 2.0, gloss=2)
    c = sp.layer("gh_petal_orange", outline=False, shading=False)
    c.px(math.floor(x), math.floor(y), LIGHT)
    c.px(math.floor(x), math.floor(y) + 1, BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if stage == 1:
        stem(sp, [(16, 27), (16, 23)])
        eleaf(sp, LEAF, 16, 24, 10, 21, 2.4, 1.0, prof=0.8)
        eleaf(sp, LEAF, 16, 24, 22, 20, 2.4, 1.0, prof=0.8)
    elif stage == 2:
        vine(sp, [(19, 27), (15, 25), (10, 26), (6, 26)])
        stem(sp, [(18, 26), (21, 18)])
        stem(sp, [(14, 25), (11, 16)])
        leaf(sp, 21.5, 16.5, 4.4, 0.3)
        leaf(sp, 11, 14, 4.6, -0.2)
        pumpkin_fruit(sp, "gh_pumpkin_orange", 9.5, 23.8, 3.2, 2.3, ribs=3, dimple=0.2, stem_dx=1)
        bloom(sp, 19, 22)
    elif stage == 3:
        vine(sp, [(21, 27), (16, 25), (9, 26), (5, 26)])
        stem(sp, [(19, 26), (22, 16)])
        stem(sp, [(14, 25), (11, 12)])
        leaf(sp, 22.5, 14.5, 5.3, 0.3)
        leaf(sp, 11, 10.5, 5.6, -0.2)
        pumpkin_fruit(sp, "gh_pumpkin_orange", 10, 23.4, 4.8, 3.2, ribs=4, stem_dx=1)
        leaf(sp, 26, 22.5, 3.4, 0.4)
        bloom(sp, 18, 21)
    elif stage == 4:
        vine(sp, [(24, 27), (18, 25), (9, 26), (4, 26)])
        stem(sp, [(21, 26), (23, 14)])
        stem(sp, [(16, 25), (12, 10)])
        leaf(sp, 23.5, 12.5, 6.2, 0.3)
        leaf(sp, 11.5, 8.5, 6.4, -0.25)
        pumpkin_fruit(sp, "gh_pumpkin_orange", 11, 23.0, 6.6, 4.1, ribs=5, dimple=0.18, stem_dx=1)
        leaf(sp, 26, 22.5, 3.8, 0.4)
        bloom(sp, 20, 20.5)
        tendril(sp, [(5, 26), (3, 24), (4, 22), (6, 23)])
    else:
        vine(sp, [(26, 27), (20, 25), (10, 26), (3, 26)])
        stem(sp, [(22, 25), (24, 13)])
        stem(sp, [(17, 25), (11, 9)])
        leaf(sp, 24, 11, 6.8, 0.3)
        leaf(sp, 10.5, 8.5, 7.0, -0.25)
        pumpkin_fruit(sp, "gh_pumpkin_orange", 13.5, 22.3, 9.0, 5.1, ribs=6, dimple=0.14, stem_dx=1)
        leaf(sp, 26, 21, 4.4, 0.45)
        bloom(sp, 25, 15.5)
        tendril(sp, [(4, 25), (2, 22), (3, 20), (5, 21)])
    return sp
