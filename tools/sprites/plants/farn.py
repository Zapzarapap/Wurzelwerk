"""Farn – Wald. Stil „Cozy Chunky“: Büschel gebogener, leicht gewellter Wedel mit dunkler
Mittelrippe und hellen Spitzen; hintere Wedel im kühleren Schatten-Grün. Stufe 1 eingerollter
Wedel (Hinweis), ab Stufe 2 erkennbar, 3–5 wächst nur. Stufe 5 ≈ 22 px hoch."""
REGION = "wald"

from parts_wald import forest_ground
from pixel import Sprite
from parts_wald import crozier, blade_leaf

R = "wa_fern"
D = "wa_fern_dk"


def fr(sp, ctrl, W, back=False):
    blade_leaf(sp, D if back else R, ctrl, W, base_w=0.2, power=0.75, scallop=2.4)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        crozier(sp, R, 15.5, 28, 16, 22, 2.2, direction=1, bend=-1)
    elif stage == 2:
        fr(sp, [(15, 28), (14, 23), (17, 18)], 1.9)
        crozier(sp, R, 18, 28, 22, 23, 2.0, direction=1, bend=-1)
        crozier(sp, R, 13, 28, 9, 24, 1.8, direction=-1, bend=1)
    elif stage == 3:
        fr(sp, [(14, 28), (9, 23), (5, 18)], 1.8, back=True)
        fr(sp, [(17, 28), (22, 23), (26, 18)], 1.8, back=True)
        fr(sp, [(15, 28), (14, 20), (17, 14)], 2.1)
        crozier(sp, R, 17, 28, 20, 22, 2.0, direction=1, bend=1)
    elif stage == 4:
        fr(sp, [(14, 28), (7, 22), (3, 15)], 1.9, back=True)
        fr(sp, [(17, 28), (24, 22), (28, 15)], 1.9, back=True)
        fr(sp, [(15, 28), (11, 18), (11, 10)], 2.2, back=True)
        fr(sp, [(15, 28), (15, 19), (19, 11)], 2.3)
        fr(sp, [(16, 28), (21, 25), (26, 24)], 1.8)
        crozier(sp, R, 16, 28, 18, 21, 1.8, direction=1, bend=1)
    else:
        fr(sp, [(14, 28), (6, 21), (2, 13)], 2.0, back=True)
        fr(sp, [(17, 28), (26, 21), (30, 13)], 2.0, back=True)
        fr(sp, [(15, 28), (9, 18), (8, 10)], 2.2, back=True)
        fr(sp, [(16, 28), (22, 18), (24, 10)], 2.2, back=True)
        fr(sp, [(15, 28), (13, 17), (16, 8)], 2.5)
        fr(sp, [(15, 28), (9, 25), (3, 25)], 1.8)
        fr(sp, [(17, 28), (23, 25), (29, 25)], 1.8)
        crozier(sp, R, 16, 28, 19, 21, 1.8, direction=1, bend=1)
    return sp
