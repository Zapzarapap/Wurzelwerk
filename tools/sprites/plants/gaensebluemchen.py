"""Gänseblümchen – Blumenwiese. Strahlend weiße Blüten (warmer Creme-Schatten) mit
goldener Mitte, rosa Knospen, Rosette aus hellgrünen Spatelblättern."""
REGION = "blumenwiese"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, bloom

BY = 29
L_ = "bw_spring"

ROSETTE = {
    1: [(-1, -130, 4.5, 1.6), (1, -50, 4.5, 1.6)],
    2: [(-1, -138, 5.5, 1.9), (1, -42, 5.5, 1.9), (0, -92, 4.5, 1.5)],
    3: [(-2, -142, 6.5, 2.1), (2, -38, 6.5, 2.1), (-1, -112, 6, 1.9), (1, -68, 6, 1.9)],
    4: [(-3, -146, 7.5, 2.3), (3, -34, 7.5, 2.3), (-1, -116, 7, 2.0), (1, -64, 7, 2.0), (0, -92, 5, 1.7)],
    5: [(-4, -148, 8.5, 2.5), (4, -32, 8.5, 2.5), (-2, -118, 7.5, 2.2), (2, -62, 7.5, 2.2), (0, -92, 5.5, 1.8)],
}
# Blüten (x, y, Radius) und Knospen (x, y)
FLOWERS = {
    1: [],
    2: [(12, 21, 3.0), (20, 20, 3.2)],
    3: [(10, 19, 3.4), (21, 17, 3.7)],
    4: [(9, 17, 3.8), (21, 12, 4.0), (26, 22, 3.0)],
    5: [(11, 9, 4.8), (22, 13, 4.4), (5, 19, 3.8), (26, 22, 3.2), (16, 17, 3.2)],
}
BUDS = {1: [(16, 24)], 2: [(16, 22)], 3: [(16, 21), (26, 24)], 4: [(16, 20)], 5: [(16, 22), (14, 4)]}
BUDS[5] = [(26, 17), (7, 11)]


def daisy(sp, x, y, r):
    n = 8
    bloom(sp, "bw_white", x, y, r, n, rot=0.4, depth=0.16 if r < 4 else 0.22, ctr=("bw_gold", 1.2 if r < 4 else 1.6),
          rc=1.2, valley=r >= 4.4, rim=False)


def bud(sp, x, y):
    c = sp.layer(L_, shading=False)
    for dx, t in ((-1, LIGHT), (0, BASE), (1, SHADE)):
        c.px(x + dx, y + 2, t)
    b = sp.layer("bw_white", shading=False)
    for (dx, dy, t) in ((0, -1, HIGHLIGHT), (-1, 0, LIGHT), (0, 0, BASE), (1, 0, SHADE), (0, 1, BASE), (-1, 1, LIGHT), (1, 1, SHADE)):
        b.px(x + dx, y + dy, t)
    p = sp.layer("bw_pink", outline=False, shading=False)
    p.px(x, y - 1, LIGHT)
    p.px(x + 1, y, BASE)
    p.px(x, y + 1, BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    meadow_ground(sp)
    fl = sorted(FLOWERS[stage], key=lambda f: f[1])
    for i, (x, y, r) in enumerate(fl):
        sx = 14 + (i * 2) % 5
        thin(sp, [(sx, BY), ((sx + x) / 2 - (x - sx) * 0.15, (BY + y) / 2), (x, y + r * 0.7)])
    for i, (x, y) in enumerate(BUDS[stage]):
        sx = 15 + (i * 3) % 4
        thin(sp, [(sx, BY), ((sx + x) / 2, (BY + y) / 2), (x, y + 2)])
    for (dx, a, L, W) in ROSETTE[stage]:
        leaf_at(sp, L_, 15.5 + dx, BY, a, L, W, power=0.8, base_w=0.2, rib=L >= 8)
    for (x, y) in BUDS[stage]:
        bud(sp, x, y)
    for (x, y, r) in fl:
        daisy(sp, x, y, r)
    return sp
