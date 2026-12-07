"""Basilikum – Gewächshaus. Ein aufrechter, leicht geschwungener Stiel mit klaren, gegenständigen
Blattpaaren (je zwei große, eiförmige Blätter mit Mittelrippe, nach oben hin kleiner und steiler);
oben ein junges Herzpaar, in Stufe 5 zusätzlich eine weiße Blütenähre."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, BASE, LIGHT, HIGHLIGHT, SHADE
from parts_gewaechshaus import greenhouse_ground, eleaf, bleaf, thin_stem, shaded, ell, small_bloom, bez_pt

LEAF = "gh_basil"

# Stiel (Bezier-Kontrollpunkte) und Blattpaare: (Position 0..1 entlang, Blattlänge, Steilheit in Grad)
SHOOTS = {
    1: ([(16, 27), (16, 24), (16, 21)], [(22, 4.5, 40)], None),
    2: ([(16, 27), (15, 22), (16, 16)], [(23, 7.0, 25), (15, 4.4, 60)], None),
    3: ([(16, 27), (15, 19), (16, 11)], [(23, 8.4, 22), (15, 6.2, 40), (10, 3.8, 75)], None),
    4: ([(16, 27), (15, 17), (16, 8)], [(23, 9.6, 20), (15.5, 7.4, 36), (10, 5.0, 62)], None),
    5: ([(16, 27), (15, 17), (16, 8)], [(23, 10.5, 20), (15.5, 8.2, 36), (10, 5.6, 62)],
        (16, 8, 16, 3)),
}


def pair(sp, x, y, L, steep, flip=1):
    """Gegenständiges Blattpaar: jedes Blatt geht erst nach außen und biegt dann mit der
    Spitze nach oben (kelchförmig). Beide Blätter sitzen leicht versetzt (flip), damit der
    Stiel sichtbar bleibt und die Blätter einzeln lesbar sind."""
    k_up = steep / 90.0          # 0 = flach, 1 = senkrecht
    for sd in (-1, 1):
        k = 1.0 if sd == flip else 0.84
        by = y + (1 if sd == flip else 0) - 1
        out = L * k * (1.0 - 0.45 * k_up)
        up = L * k * (0.25 + 0.7 * k_up)
        ctrl = [(x, by), (x + sd * out * 0.85, by + 0.5), (x + sd * out, by - up)]
        bleaf(sp, LEAF, ctrl, L * 0.235 * k, prof=0.6)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    ctrl, pairs, spike_pts = SHOOTS[stage]
    thin_stem(sp, ctrl)
    for i, (yy, L, steep) in enumerate(pairs):
        # Stiel-x an dieser Höhe suchen
        x = min((bez_pt(ctrl, k / 100) for k in range(101)), key=lambda p: abs(p[1] - yy))[0]
        pair(sp, round(x), round(yy), L, steep, flip=1 if i % 2 == 0 else -1)
    if spike_pts:
        x0, y0, x1, y1 = spike_pts
        thin_stem(sp, [(x0, y0 - 1), (x1, y1)])
        small_bloom(sp, 16, y1 - 1)
        small_bloom(sp, 16, y1 + 2)
    return sp


def spike(sp, x, ytop, ybot, tiers=3):
    """Basilikum-Blütenstand: kurzer grüner Stiel mit einer weißen, glänzenden Blütenähre oben."""
    st = sp.layer(LEAF, outline=False, shading=False)
    for y in range(ytop + 4, ybot + 1):
        st.px(x, y, BASE)
    pts = ell(x, ytop + 2, 1.6, 2.6)
    shaded(sp, "gh_petal_white", pts, x, ytop + 2, 1.6, 2.6, gloss=2)
