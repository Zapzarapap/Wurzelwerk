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
    """Blütenähre: Kette aus kleinen Quirlen (Bündel aus 3 und 2 Pixeln im Wechsel), links hell,
    rechts Schatten, Spitze mit Lichtpunkt. Stiel (1 px) führt von (x0, y0) bis zur Ähre."""
    lay = sp.layer("bw_lavender", shading=False)
    n = int(y0 - y1)
    for i in range(n + 1):
        y = int(y0 - i)
        t = i / max(n, 1)
        cx = x0 + (x1 - x0) * t + bend * 4 * t * (1 - t)
        wide = (i % 2 == 0) and i < n - 1
        xs = [round(cx) - 1, round(cx)] + ([round(cx) + 1] if wide else [])
        for j, x in enumerate(xs):
            tone = LIGHT if j == 0 else (SHADE if j == len(xs) - 1 else BASE)
            if i % 4 == 1 and j == 0:
                tone = BASE
            lay.px(x, y, tone)
    top = (round(x1), int(y1))
    lay.px(top[0], top[1] - 1, HIGHLIGHT)
    return lay


def stalk(sp, x0, x1, ytop, ybase=BY, bend=0.0):
    thin(sp, [(x0, ybase), ((x0 + x1) / 2 + bend, (ybase + ytop) / 2), (x1, ytop)], ramp=SAGE, tone=BASE)


def bush(sp, n, L):
    spec = [(-3, -145, 1.0), (3, -35, 1.0), (-1, -118, 1.1), (1, -62, 1.1), (0, -92, 1.15), (-5, -162, 0.8),
            (5, -18, 0.8), (-2, -102, 0.9), (2, -78, 0.9)][:n]
    for (dx, a, f) in spec:
        leaf_at(sp, SAGE, 15.5 + dx, BY, a, L * f, 1.0, power=0.9, base_w=0.5, rib=False)


# Ähren je Stufe: (Fuß x, Spitze x, Basis y der Blüte, Spitze y, Biegung)
SPIKES = {
    1: [(16, 16, 25, 22, 0)],
    2: [(15, 15, 21, 15, 0.5), (18, 20, 23, 18, -0.5)],
    3: [(14, 12, 20, 11, 0.8), (16, 16, 19, 8, 0), (18, 21, 21, 13, -0.8)],
    4: [(13, 9, 19, 9, 1), (15, 13, 17, 5, 0.5), (17, 19, 17, 5, -0.5), (19, 24, 19, 9, -1)],
    5: [(12, 7, 20, 10, 1), (14, 11, 17, 5, 0.8), (16, 16, 16, 3, 0), (18, 21, 17, 5, -0.8), (20, 25, 20, 10, -1),
        (15, 14, 22, 13, 0)],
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
