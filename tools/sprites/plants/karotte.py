"""Karotte – Gewächshaus. Büschel aus fein gefiederten Blattwedeln; schon ab Stufe 1 ein
Rübenansatz, ab Stufe 2 deutlich orange Rübenköpfe, Stufe 5 zusätzlich eine halb herausgezogene
Karotte."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, OUTLINE, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import greenhouse_ground, feather_frond, root_shoulder, SOIL_Y

VARIANTS = {
    "orange": None,
    "gelb": {"gh_carrot": "gh_carrot_yellow"},
    "lila": {"gh_carrot": "gh_carrot_purple"},
}

LEAF = "gh_carrot_leaf"

# Wedel: (Ansatz x, Spitze x,y, Bogen, Fiederlänge) – hinten nach vorn
FRONDS = {
    1: [(15, 12, 22, -1, 1.3), (16, 19, 21, 1, 1.3)],
    2: [(15, 9, 17, -1.5, 2.0), (16, 22, 18, 1.5, 2.0)],
    3: [(15, 7, 13, -2, 2.4), (16, 16, 8, 0.5, 2.4), (16, 25, 13, 2, 2.4)],
    4: [(15, 5, 10, -2, 2.8), (16, 15, 3, -0.5, 2.8), (16, 27, 9, 2, 2.8)],
    5: [(15, 4, 8, -2, 3.0), (16, 13, 1, -0.5, 3.0), (16, 22, 4, 1, 3.0)],
}

# Rübenköpfe in der Erde: (x, Breite, sichtbare Höhe)
SHOULDERS = {
    1: [(14, 3, 1)],
    2: [(11, 5, 3), (17, 4, 2)],
    3: [(10, 5, 3), (16, 5, 4), (21, 3, 2)],
    4: [(9, 5, 4), (15, 5, 4), (20, 4, 3)],
    5: [(6, 5, 4), (11, 5, 4), (16, 5, 3)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    for (x0, tx, ty, bend, pl) in FRONDS[stage]:
        feather_frond(sp, LEAF, x0, SOIL_Y - 1, tx, ty, bend=bend, pinna=pl)
    for (x, w, h) in SHOULDERS.get(stage, []):
        root_shoulder(sp, "gh_carrot", x, SOIL_Y, w, h)
    if stage == 5:
        pulled_carrot(sp, 23, 19)
    return sp


def pulled_carrot(sp, x, y):
    """Halb herausgezogene Karotte, schräg aus der Erde ragend: dicker Kopf mit
    Krautbüschel oben bei (x,y), die Rübe wird nach unten schmaler und steckt mit der
    Spitze noch in der Erde (bei SOIL_Y)."""
    feather_frond(sp, LEAF, x + 1, y - 1, x + 5, y - 9, bend=1, pinna=1.8, start=0.35)
    feather_frond(sp, LEAF, x, y - 1, x - 2, y - 8, bend=-0.5, pinna=1.6, start=0.35)
    body = sp.layer("gh_carrot", shading=False)
    H = SOIL_Y - y + 1
    for j in range(H):
        t = j / max(H - 1, 1)
        cx = x + 1.5 - 3.0 * t          # neigt sich nach rechts oben
        w = 4 if t < 0.35 else (3 if t < 0.75 else 2)
        left = math.floor(cx - w / 2 + 0.5)
        for i in range(w):
            tone = LIGHT if i == 0 else (SHADE if i == w - 1 else BASE)
            body.px(left + i, y + j, tone)
        if j in (2, 5) and w >= 3:      # Querrillen
            body.px(left + w - 2, y + j, SHADE)
    body.px(math.floor(x + 1.5 - 2 + 0.5), y, HIGHLIGHT)
    return body
