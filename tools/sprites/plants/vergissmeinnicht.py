"""Vergissmeinnicht – Blumenwiese. Niedriges, rundes Polster aus kleinen ovalen Blättern,
übersät mit winzigen hellblauen Blüten mit gelbem Auge; junge Knospen sind rosa."""
REGION = "blumenwiese"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, stamp

VARIANTS = {
    "blau": None,
    "rosa": {"bw_skyblue": "bw_pink"},
    "weiss": {"bw_skyblue": "bw_white"},
}

BY = 29
L_ = "bw_spring"
FL = [".h.",
      "lcb",
      ".bs"]
EYE = {"c": ("bw_gold", HIGHLIGHT)}

# Polster je Stufe: (Breite/2, Höhe)
CUSHION = {1: (3.0, 3.0), 2: (6.0, 5.0), 3: (8.0, 6.0), 4: (10.0, 7.5), 5: (12.0, 9.0)}
# Blüten (x, y)
BLOSSOMS = {
    1: [(16, 24)],
    2: [(11, 23), (16, 21), (20, 24)],
    3: [(9, 23), (14, 20), (19, 19), (22, 23), (12, 26)],
    4: [(7, 24), (11, 20), (16, 17), (21, 19), (25, 23), (13, 25), (19, 24)],
    5: [(5, 24), (9, 20), (13, 16), (18, 13), (23, 17), (27, 23), (11, 24), (16, 21), (21, 24), (25, 20), (7, 17)],
}
BUDS = {2: [(14, 24)], 3: [(17, 23), (7, 26)], 4: [(10, 24), (23, 21)], 5: [(15, 17), (24, 13), (8, 21), (20, 19)]}


def cushion(sp, rx, h):
    """Polster: Kuppel aus mehreren Blattbüscheln, Licht oben links, helle Blattspitzen."""
    mass = sp.layer(L_, shading=False)
    pix = []
    for py in range(int(BY - h - 2), BY + 1):
        for px in range(int(15.5 - rx - 2), int(15.5 + rx + 3)):
            dx, dy = (px + 0.5 - 15.5) / rx, (BY + 0.5 - (py + 0.5)) / h
            if dy < 0:
                continue
            # leicht gebuckelte Kuppelkontur
            bump = 1 + 0.15 * math.sin(dx * 11.0 + 0.6) * (0.4 + dy)
            if dx * dx + dy * dy <= bump:
                pix.append((px, py, dx, dy))
    for (px, py, dx, dy) in pix:
        sl = -(dx + (1 - dy)) * 0.7
        tone = LIGHT if sl > 0.1 else (SHADE if sl < -0.6 else BASE)
        mass.px(px, py, tone)
    det = sp.layer(L_, outline=False, shading=False)
    # Blattspitzen: kurze helle Striche auf der Kuppel, sparsam und geordnet
    k = 0
    for (px, py, dx, dy) in pix:
        if (px * 3 + py * 5) % 11 == 0 and dy > 0.25 and dy < 0.95:
            det.px(px, py, HIGHLIGHT if dx < 0 else LIGHT)
            if (px + 1, py) in mass.pixels and dx < 0:
                det.px(px + 1, py, LIGHT)
    return mass


def blossom(sp, x, y):
    stamp(sp, x, y, FL, "bw_skyblue", EYE)


def pink_bud(sp, x, y):
    b = sp.layer("bw_pink", shading=False)
    b.px(x, y, LIGHT)
    b.px(x, y + 1, BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp, w=7 if stage < 4 else 9)
    rx, h = CUSHION[stage]
    if stage == 1:
        for (bx, a, L) in ((15, -140, 3.5), (17, -40, 3.5), (16, -95, 4.5)):
            leaf_at(sp, L_, bx, BY, a, L, 1.5, power=0.8, base_w=0.4, rib=False)
        thin(sp, [(16, BY - 2), (16, 26), (16, 25)])
        pink_bud(sp, 16, 22)
        return sp
    cushion(sp, rx, h)
    for (x, y) in BUDS[stage]:
        pink_bud(sp, x, y)
    for (x, y) in sorted(BLOSSOMS[stage], key=lambda p: p[1]):
        blossom(sp, x, y)
    return sp
