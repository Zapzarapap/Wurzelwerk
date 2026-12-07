"""Lavendel – Blumenwiese. Buschiger blaugrüner Unterbau aus Nadelblättern, darüber lange
kahle Stiele mit Blütenähren in Etagen (unten mit Lücken, oben dichter)."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at

VARIANTS = {
    "lila": None,
    "weiss": {"bw_lavender": "bw_white"},
    "rosa": {"bw_lavender": "bw_pink"},
}

BY = 29
SAGE = "bw_sage"


def spike(sp, x0, y0, x1, y1, bend=0.0):
    """Schlanke Blütenähre aus einzelnen Blüten: kleine 2x2-Blüten, die links/rechts
    versetzt gestapelt sind (klare Einzelblüten, Stiel dazwischen sichtbar), links hell,
    rechts Schatten, oben eine kleine Knospe mit Lichtpunkt."""
    lay = sp.layer("bw_lavender", shading=False)
    n = int(y0 - y1)
    k = 0
    y = int(y0)
    top = int(y1)
    while y > top + 1:
        cx = round(x1 + (1 if k % 2 else 0))
        for dy in (0, 1):
            lay.px(cx - 1, y - dy, LIGHT if dy == 1 else BASE)
            lay.px(cx, y - dy, BASE if dy == 1 else SHADE)
        k += 1
        y -= 2
    cx = round(x1)
    lay.px(cx, top + 1, LIGHT)
    lay.px(cx, top, HIGHLIGHT)
    return lay


def stalk(sp, x0, x1, ytop, ybase=BY, bend=0.0):
    thin(sp, [(x0, ybase), ((x0 + x1) / 2 + bend, (ybase + ytop) / 2), (x1, ytop)], ramp=SAGE, tone=BASE)


def bush(sp, n, L):
    spec = [(-3, -145, 1.0), (3, -35, 1.0), (-1, -118, 1.1), (1, -62, 1.1), (0, -92, 1.15), (-5, -162, 0.8),
            (5, -18, 0.8)][:min(n, 5)]
    for (dx, a, f) in spec:
        leaf_at(sp, SAGE, 15.5 + dx, BY, a, L * f, 1.4, power=0.85, base_w=0.4, rib=False)


# Ähren je Stufe: (Fuß x, Spitze x, Basis y der Blüte, Spitze y, Biegung)
SPIKES = {
    1: [(16, 16, 25, 21, 0)],
    2: [(15, 14, 22, 14, 0.5), (18, 20, 24, 17, -0.5)],
    3: [(14, 11, 21, 10, 0.8), (16, 16, 19, 6, 0), (18, 22, 22, 12, -0.8)],
    4: [(13, 8, 21, 8, 1), (16, 15, 18, 3, 0.3), (19, 23, 21, 8, -1)],
    5: [(12, 6, 21, 10, 1), (14, 11, 18, 4, 0.8), (17, 18, 17, 2, 0), (19, 24, 21, 8, -0.8)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    sp_ = SPIKES[stage]
    for (fx, tx, yb, yt, bend) in sp_:
        stalk(sp, fx, tx, yb, bend=bend)
    bush(sp, [3, 5, 7, 8, 9][stage - 1], [4.5, 6, 7, 8, 9][stage - 1])
    for (fx, tx, yb, yt, bend) in sp_:
        spike(sp, tx, yb, tx, yt, bend=0)
    return sp
