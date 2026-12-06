"""Basilikum – Gewächshaus. Buschig, glänzende Blätter."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, BASE, LIGHT, HIGHLIGHT, SHADE
from parts_gewaechshaus import greenhouse_ground, stem, blade, clump, shaded, ell, SOIL_Y

LEAF = "gh_basil"

# (Stiel-Start x,y, Ansatz x,y, Winkel, Länge, halbe Breite) – von hinten nach vorne
LEAVES = {
    1: [(15, 25, 13, 24, -172, 4.2, 2.1), (16, 25, 18, 24, -8, 4.2, 2.1),
        (15, 22, 14, 20, -125, 3.0, 1.5), (16, 22, 17, 20, -55, 3.0, 1.5)],
    2: [(15, 26, 12, 25, -170, 5.2, 2.5), (16, 26, 19, 25, -10, 5.2, 2.5),
        (15, 22, 12, 20, -150, 5.0, 2.4), (16, 22, 19, 20, -30, 5.0, 2.4),
        (15, 18, 13, 15, -118, 4.4, 2.1), (16, 18, 18, 15, -62, 4.4, 2.1)],
    3: [(15, 21, 13, 14, -110, 5.5, 3.0), (16, 20, 18, 13, -65, 5.5, 3.0),
        (15, 27, 9, 22, -165, 6.5, 3.4), (16, 27, 22, 21, -15, 6.5, 3.4),
        (15, 24, 11, 17, -145, 5.5, 3.2), (16, 24, 20, 17, -35, 5.5, 3.2),
        (16, 27, 18, 24, 40, 4, 2.8)],
    4: [(15, 18, 14, 10, -108, 5, 2.8), (16, 17, 18, 9, -70, 5, 2.8),
        (15, 22, 11, 15, -138, 6, 3.4), (16, 21, 20, 14, -42, 6, 3.4),
        (15, 27, 9, 22, -168, 7, 3.6), (16, 27, 22, 21, -12, 6, 3.4),
        (15, 25, 13, 19, -148, 5, 3.2), (16, 25, 18, 19, -28, 5, 3.0),
        (16, 27, 18, 24, 40, 4, 2.8)],
    5: [(15, 16, 15, 9, -112, 5, 2.8), (16, 15, 18, 7, -72, 6, 3.0),
        (15, 19, 11, 12, -140, 6, 3.4), (16, 19, 20, 11, -40, 7, 3.6),
        (15, 22, 10, 16, -165, 7, 3.8), (16, 22, 22, 16, -28, 6, 3.4),
        (15, 27, 9, 22, -170, 7, 3.8), (16, 27, 23, 21, -8, 6, 3.6),
        (15, 25, 13, 17, -125, 6, 3.4), (16, 25, 19, 18, -60, 6, 3.2),
        (15, 27, 10, 25, 155, 5, 3.2), (16, 27, 21, 24, 15, 5, 3.2),
        (15, 27, 14, 22, -150, 5, 3.0)],
}
STEMS = {  # Hauptstiele (x0,y0 -> x1,y1)
    1: [(15, 27, 15, 21)],
    2: [(15, 27, 15, 16), (16, 27, 16, 15)],
    3: [(15, 27, 14, 16), (16, 27, 17, 15)],
    4: [(15, 27, 14, 11), (16, 27, 18, 10)],
    5: [(15, 27, 15, 9), (16, 27, 17, 8)],
}


CLUMP = {3: (21, 6, 4), 4: (19, 7, 6), 5: (18, 8, 7)}


def gloss(sp, bx, by, ang, L):
    a = math.radians(ang)
    ca, sa = math.cos(a), math.sin(a)
    px, py = bx + ca * L * 0.45, by + sa * L * 0.45
    # Seite zum Licht (oben links)
    nx, ny = -sa, ca
    if nx + ny > 0:
        nx, ny = -nx, -ny
    g = sp.layer(LEAF, outline=False, shading=False)
    g.px(round(px + nx * 1.2 - 0.5), round(py + ny * 1.2 - 0.5), HIGHLIGHT)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    if stage >= 3:
        cy, rx, ry = CLUMP[stage]
        clump(sp, "gh_basil", 16, cy, rx, ry, bumps=6 if stage < 5 else 8, seed=stage + 3)
    for (x0, y0, x1, y1) in STEMS[stage]:
        stem(sp, [(x0, y0), (x1, y1)])
    for (sx, sy, bx, by, ang, L, W) in LEAVES[stage]:
        stem(sp, [(sx, sy), (bx, by)])
    for (sx, sy, bx, by, ang, L, W) in LEAVES[stage]:
        blade(sp, LEAF, bx, by, ang, L * 1.1, W * 1.0, rib=L >= 5, power=0.7)
    if stage == 5:
        # Blütenähren: weiße Lippenblüten in Etagen, grüne Hochblätter dazwischen
        stem(sp, [(16, 9), (16, 6)])
        spike(sp, 16, 0, 9)
        spike(sp, 11, 4, 11)
    return sp


def spike(sp, x, ytop, ybot, tiers=3):
    """Basilikum-Blütenstand: kurzer grüner Stiel mit einer weißen, glänzenden Blütenähre oben."""
    st = sp.layer(LEAF, outline=False, shading=False)
    for y in range(ytop + 4, ybot + 1):
        st.px(x, y, BASE)
    pts = ell(x, ytop + 2, 1.6, 2.6)
    shaded(sp, "gh_petal_white", pts, x, ytop + 2, 1.6, 2.6, gloss=2)
