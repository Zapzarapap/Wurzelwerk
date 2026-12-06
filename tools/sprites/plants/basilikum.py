"""Basilikum – Gewächshaus. Buschig, glänzende Blätter."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, BASE, LIGHT, HIGHLIGHT, SHADE
from parts_gewaechshaus import greenhouse_ground, eleaf, thin_stem, shaded, ell, small_bloom

LEAF = "gh_basil"

# Triebe: (Kontrollpunkte, [(Position 0..1, Blattlänge)] Blattpaare, Länge des Spitzenblatts)
SHOOTS = {
    1: [([(16, 27), (16, 24), (16, 22)], [], 4.0)],
    2: [([(16, 27), (16, 21), (16, 16)], [(0.5, 5.0)], 4.6)],
    3: [([(16, 27), (16, 19), (16, 11)], [(0.3, 6.4)], 5.0),
        ([(14, 27), (11, 24), (8, 19)], [(0.65, 4.4)], 3.8),
        ([(18, 27), (21, 24), (24, 19)], [(0.65, 4.4)], 3.8)],
    4: [([(16, 27), (16, 17), (16, 8)], [(0.28, 6.8), (0.6, 5.2)], 5.4),
        ([(14, 27), (10, 22), (7, 15)], [(0.62, 4.8)], 4.2),
        ([(18, 27), (22, 22), (25, 15)], [(0.62, 4.8)], 4.2)],
    5: [([(16, 27), (16, 17), (16, 10)], [(0.28, 7.2), (0.62, 5.4)], 5.4),
        ([(14, 27), (9, 21), (6, 13)], [(0.6, 5.2)], 4.6),
        ([(18, 27), (23, 21), (26, 13)], [(0.6, 5.2)], 4.6)],
}


def _pt(pts, t):
    (p0, p1, p2) = pts
    return ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    shoots = SHOOTS[stage]
    for (pts, pairs, top) in shoots:
        thin_stem(sp, pts)
    for (pts, pairs, top) in shoots:
        for (t, size) in pairs:
            x, y = _pt(pts, t)
            eleaf(sp, LEAF, x, y, x - size * 0.85, y - size * 0.7, size * 0.36, 1.0, prof=0.7)
            eleaf(sp, LEAF, x, y, x + size * 0.85, y - size * 0.7, size * 0.36, 1.0, prof=0.7)
        x, y = pts[-1]
        eleaf(sp, LEAF, x, y + 1, x, y - top, top * 0.33, 0.5, prof=0.7)
    if stage == 5:
        # Blütenähre: zwei weiße Blütenetagen am Spitzentrieb
        thin_stem(sp, [(16, 10), (16, 5)])
        small_bloom(sp, 16, 3)
        small_bloom(sp, 16, 6)
    return sp


def spike(sp, x, ytop, ybot, tiers=3):
    """Basilikum-Blütenstand: kurzer grüner Stiel mit einer weißen, glänzenden Blütenähre oben."""
    st = sp.layer(LEAF, outline=False, shading=False)
    for y in range(ytop + 4, ybot + 1):
        st.px(x, y, BASE)
    pts = ell(x, ytop + 2, 1.6, 2.6)
    shaded(sp, "gh_petal_white", pts, x, ytop + 2, 1.6, 2.6, gloss=2)
