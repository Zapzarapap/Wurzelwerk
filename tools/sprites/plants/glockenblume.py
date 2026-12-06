"""Glockenblume (Campanula) – Blumenwiese. Lockerer Horst aus schlanken, bogig überhängenden
Stielen mit nickenden Glocken (fünf Zipfel, innen dunkel), kleine rundliche Grundblätter
und schmale Stängelblätter. Luftig, nicht dicht."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, stamp, bud as _bud

VARIANTS = {
    "blau": None,
    "lila": {"bw_bellblue": "bw_purple"},
    "weiss": {"bw_bellblue": "bw_white"},
}

BY = 29
BELL = {
    "L": ["..lhb..",
          ".lhbbs.",
          ".lbbbs.",
          "lhbbbbs",
          "lbbbbbs",
          "bbdddbs",
          "sb.s.bs"],
    "M": ["..lb..",
          ".lhbs.",
          ".lbbs.",
          "lbbbbs",
          "bbddbs",
          "sb..bs"],
    "S": [".lb.",
          "lbbs",
          "bddb",
          "s..s"],
}
DK = {"d": ("bw_bellblue", SHADE)}


def bell(sp, x, y, size="L"):
    stamp(sp, x, y, BELL[size], "bw_bellblue", DK)


def arch(sp, x0, x1, top, size, bend):
    """Bogig überhängender Stiel von (x0, BY) hoch und zur Seite; Glocke hängt am Ende."""
    sgn = 1 if x1 >= x0 else -1
    peak_x = x0 + (x1 - x0) * 0.45
    thin(sp, [(x0, BY), (x0 + (x1 - x0) * 0.1, top - 1), (peak_x, top), (x1, top + 2)], n=80)
    bell(sp, x1, top + 2 + {"L": 4, "M": 3.5, "S": 3}[size], size)


def tip(sp, x, y):
    _bud(sp, x, y, "bw_bellblue")


def basal(sp, n, L):
    spec = [(-3, -136, 1.15), (3, -44, 1.15), (0, -96, 0.9)] + ([(-1, -116, 0.8)] if n >= 5 else [])
    for (dx, a, f) in spec:
        leaf_at(sp, "bw_leaf", 15.5 + dx, BY - 1, a, L * f, 2.2, power=0.8, base_w=0.3, rib=True, lift=1.0, bend=-1.2 if a < -90 else 1.2)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    if stage == 1:
        basal(sp, 3, 3.5)
        thin(sp, [(16, BY), (16, 26), (16, 24)])
        _bud(sp, 16, 22, "bw_bellblue")
    elif stage == 2:
        arch(sp, 15, 20, 16, "M", 0)
        thin(sp, [(17, BY), (20, 26), (20, 24)])
        basal(sp, 4, 5.5)
        _bud(sp, 20, 22, "bw_bellblue")
    elif stage == 3:
        arch(sp, 14, 8, 15, "M", 0)
        arch(sp, 16, 23, 12, "L", 0)
        basal(sp, 5, 6)
        thin(sp, [(17, BY), (22, 27), (24, 25)])
        _bud(sp, 24, 24, "bw_bellblue")
    elif stage == 4:
        arch(sp, 14, 7, 14, "M", 0)
        arch(sp, 16, 24, 10, "L", 0)
        arch(sp, 15, 15, 7, "M", 0)
        basal(sp, 5, 6.5)
        thin(sp, [(17, BY), (26, 27), (28, 25)])
        _bud(sp, 28, 24, "bw_bellblue")
    else:
        arch(sp, 14, 6, 14, "M", 0)
        arch(sp, 16, 25, 9, "L", 0)
        arch(sp, 15, 15, 5, "L", 0)
        arch(sp, 16, 28, 18, "S", 0)
        basal(sp, 5, 7)
        thin(sp, [(15, BY), (11, 22), (11, 20)])
        _bud(sp, 11, 19, "bw_bellblue")
    return sp
