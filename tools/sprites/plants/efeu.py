"""Efeu – Wald. Dunkelgrüne gelappte Blätter; kriecht erst über den Boden, klettert dann
an einem abgebrochenen Baumstamm hoch und hängt in Stufe 5 oben über."""
REGION = "wald"

from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts import stalk
from parts_wald import ivy_leaf, stump, GROUND


def vine(sp, pts, bend=0.0):
    for (a, b) in zip(pts, pts[1:]):
        stalk(sp, a[0], a[1], b[0], b[1], bend=bend, ramp="wa_ivy", tone=SHADE)


def leaves(sp, spec):
    for (x, y, ang, L) in spec:
        ivy_leaf(sp, x, y, ang, L)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    if stage == 1:
        forest_ground(sp)
        vine(sp, [(15, 28), (13, 26)])
        leaves(sp, [(13, 26, -125, 6.5)])
    elif stage == 2:
        forest_ground(sp, w=9)
        vine(sp, [(10, 28), (15, 26), (21, 28)], bend=-1)
        leaves(sp, [(10, 28, -150, 7), (21, 28, -35, 7), (15, 26, -88, 7.5)])
    elif stage == 3:
        forest_ground(sp, w=10)
        stump(sp, 17, 24, 21, low=True)
        vine(sp, [(5, 28), (10, 27), (15, 28), (18, 25)], bend=-1)
        leaves(sp, [(6, 28, -150, 8), (11, 27, -100, 9), (18, 25, -140, 6.5), (19, 21, -70, 7)])
    elif stage == 4:
        forest_ground(sp, w=11)
        stump(sp, 16, 23, 10)
        vine(sp, [(3, 28), (8, 27), (13, 28), (17, 25), (22, 21), (17, 17), (20, 13)], bend=-1)
        vine(sp, [(23, 27), (27, 28)])
        leaves(sp, [(5, 28, -155, 8), (9, 27, -100, 9.5), (27, 28, -25, 8),
                    (17, 25, -165, 7), (22, 21, -20, 7.5), (17, 17, -150, 6.5), (20, 13, -75, 6.5)])
    else:
        forest_ground(sp, w=12)
        stump(sp, 15, 22, 12)
        vine(sp, [(2, 28), (7, 27), (12, 28), (16, 26), (22, 22), (15, 19), (22, 16), (16, 13), (18, 9)], bend=-1)
        vine(sp, [(19, 8), (24, 9), (26, 13), (26, 18)], bend=1)
        vine(sp, [(15, 8), (12, 10), (11, 15)], bend=-1)
        leaves(sp, [
            (5, 28, -150, 8), (8, 27, -105, 10), (27, 28, -25, 8.5),
            (16, 26, -165, 7), (22, 22, -20, 7.5), (15, 19, -160, 7), (22, 16, -25, 7),
            (16, 13, -150, 6.5), (18, 9, -85, 7),
            (24, 9, -35, 6.5), (12, 10, -150, 6),
        ])
    return sp
