"""Fingerhut – Blumenwiese. Breite weiche Blattrosette, darüber eine hohe Blütenkerze mit
hängenden Glocken (gefleckter Schlund), oben grüne Knospen."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, stem2, leaf_at, stamp, bud as _bud

VARIANTS = {
    "lila": None,
    "weiss": {"bw_foxglove": "bw_white"},
    "rosa": {"bw_foxglove": "bw_pink"},
}

BY = 29
L_ = "bw_leaf"
SP = {"d": ("bw_spot", BASE)}
BELL = {
    "M": [".lbb.",
          "lhbbs",
          "lbbbs",
          "bbbbs",
          "bddbs",
          "s.s.s"],
    "S": [".lb.",
          "lbbs",
          "lbbs",
          "bdbs"],
}


def bell(sp, x, y, size="M"):
    stamp(sp, x, y, BELL[size], "bw_foxglove", SP)


def rosette(sp, n, L):
    """Wenige große, lanzettliche Blätter, die steil aufragen und außen leicht überhängen."""
    spec = [(-4, -124, 1.0, -1.8), (4, -56, 1.0, 1.8), (0, -94, 1.1, 0.6)] + \
           ([(-2, -108, 0.85, -1.0)] if n >= 5 else []) + ([(2, -74, 0.85, 1.0)] if n >= 7 else [])
    for (dx, a, f, bend) in spec:
        leaf_at(sp, L_, 15.5 + dx, BY - 1, a, L * f * 1.15, 2.3, power=0.85, base_w=0.25, rib=True, lift=1.0,
                bend=bend, tip_light=True)


def spire(sp, top, bells, buds=(), n=3, L=6):
    """Blütenkerze: Stängel von BY bis top, dann Blattrosette, davor die Glocken (wechselseitig)."""
    stem2(sp, [(15, BY), (15, (BY + top) / 2), (15, top)])
    rosette(sp, n, L)
    for (x, y, s) in bells:
        bell(sp, x, y, s)
    for (x, y) in buds:
        _bud(sp, x, y, "bw_leaf", calyx="bw_leaf")


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp, w=8 if stage >= 4 else 7)
    if stage == 1:
        thin(sp, [(16, BY), (16, 26), (16, 24)])
        rosette(sp, 3, 4)
        _bud(sp, 16, 22, "bw_foxglove")
    elif stage == 2:
        spire(sp, 17, [(11, 22, "S"), (19, 24, "S")], buds=[(15, 16)], n=4, L=7.5)
    elif stage == 3:
        spire(sp, 12, [(11, 18, "M"), (19, 21, "M"), (11, 24, "M"), (19, 15, "S")], buds=[(15, 9)], n=5, L=8)
    elif stage == 4:
        spire(sp, 8, [(11, 14, "M"), (19, 17, "M"), (11, 20, "M"), (19, 23, "M"), (18, 11, "S")], buds=[(15, 5)], n=6, L=8.5)
    else:
        spire(sp, 4, [(11, 11, "M"), (19, 14, "M"), (11, 17, "M"), (19, 20, "M"), (11, 23, "M"), (19, 26, "M"), (18, 8, "S")],
              buds=[(15, 3)], n=7, L=9)
    return sp
