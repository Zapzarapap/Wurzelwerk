"""Salat (Kopfsalat) – Gewächshaus. Rosette aus wenigen großen, breiten Blättern mit
Mittelrippe; ab Stufe 4 schließt sich das hellere Herz, Stufe 5 voller Kopf."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import greenhouse_ground, eleaf, shaded, ell, ruffled_leaf

VARIANTS = {
    "gruen": None,
    "rot": {"gh_lettuce": "gh_lettuce_red"},   # roter Kopfsalat: Außenblätter rötlich
}

OUTER = "gh_lettuce"
HEART = "gh_lettuce_heart"

# Blätter als weiche, rundliche Ovale mit nur sanft gewelltem Rand:
# (Mitte x,y, rx, ry, Winkel) – Winkel zeigt vom Herz nach außen (180+ = links oben)
BACK = {
    1: [],
    2: [(10.5, 22.5, 4.2, 3.0, 215), (21.5, 22.5, 4.2, 3.0, -35)],
    3: [(8.5, 20.5, 5.4, 3.8, 220), (23.5, 20.5, 5.4, 3.8, -40)],
    4: [(8.0, 18.8, 6.2, 4.3, 225), (24.0, 18.8, 6.2, 4.3, -45)],
    5: [(7.5, 17.2, 6.8, 4.8, 228), (24.5, 17.2, 6.8, 4.8, -48)],
}
FRONT = {
    1: [(13, 25.0, 3.4, 2.4, 205), (19, 25.0, 3.4, 2.4, -25)],
    2: [(12.0, 25.0, 3.8, 2.5, 190), (20.0, 25.0, 3.8, 2.5, -10)],
    3: [(10.5, 24.8, 4.6, 2.7, 192), (21.5, 24.8, 4.6, 2.7, -12)],
    4: [(9.5, 24.5, 5.2, 2.9, 194), (22.5, 24.5, 5.2, 2.9, -14)],
    5: [(9.0, 24.2, 5.8, 3.1, 195), (23.0, 24.2, 5.8, 3.1, -15)],
}

# Kopf (hell, rund): (Mitte x,y, rx, ry)
HEADS = {2: (16, 24, 2.4, 2.2), 3: (16, 22.0, 4.0, 4.0), 4: (16, 20.2, 5.6, 5.6), 5: (16, 18.6, 6.8, 6.8)}


def soft_leaf(sp, cx, cy, rx, ry, ang, waves=7, amp=0.05):
    """Rundes, weiches Salatblatt: Oval mit sanft gewelltem Rand, Mittelrippe, zwei Tonhälften
    (obere/linke Hälfte hell), dunkler Saum unten rechts."""
    a = math.radians(ang)
    ca, sa = math.cos(a), math.sin(a)
    R = int(max(rx, ry) + 3)
    pts = {}
    for y in range(int(cy - R), int(cy + R) + 1):
        for x in range(int(cx - R), int(cx + R) + 1):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            u = dx * ca + dy * sa
            v = -dx * sa + dy * ca
            th = math.atan2(v / ry, u / rx)
            r = math.hypot(u / rx, v / ry)
            lim = 1 + amp * math.cos(waves * th) * max(0.0, math.cos(th) * 0.6 + 0.4)
            if r <= lim:
                pts[(x, y)] = (u, v)
    lay = sp.layer(OUTER, shading=False)
    for (x, y), (u, v) in pts.items():
        tone = BASE
        # Lichtseite: Normalenrichtung (nach oben links)
        nx, ny = -sa, ca            # Einheitsnormale der v-Achse
        side = (-nx - ny) * v       # > 0: Richtung Licht
        if side > 0.35:
            tone = LIGHT
        if (x, y + 1) not in pts or (x + 1, y) not in pts:
            tone = SHADE if side < 0.35 else BASE
        lay.px(x, y, tone)
    # Mittelrippe
    for i in range(int(rx * 1.7)):
        p = (math.floor(cx - ca * rx * 0.8 + ca * i + 0.5), math.floor(cy - sa * rx * 0.8 + sa * i + 0.5))
        if p in pts and i < rx * 1.5 and rx >= 3.0:
            lay.px(p[0], p[1], HIGHLIGHT if i < rx * 0.9 else LIGHT)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    for lf in BACK[stage]:
        soft_leaf(sp, *lf)
    hd = HEADS.get(stage)
    if hd:
        cx, cy, rx, ry = hd
        shaded(sp, HEART, ell(cx, cy, rx, ry), cx, cy, rx, ry, gloss=0, split=(0.35, -0.3))
        if stage >= 3:   # geschwungene Blattnähte im Kopf
            pts = ell(cx, cy, rx, ry)
            cr = sp.layer(HEART, outline=False, shading=False)
            for sgn, tone in ((-1, 1), (1, 3)):
                cr.curve([(cx + sgn * 0.5, cy - ry + 1), (cx + sgn * rx * 0.75, cy - ry * 0.1),
                          (cx + sgn * rx * 0.3, cy + ry - 1)], tone=tone)
            for p in list(cr.pixels):
                if p not in pts or p[1] >= cy + ry - 1 or p[1] <= cy - ry:
                    cr.erase(*p)
    for lf in FRONT[stage]:
        soft_leaf(sp, *lf)
    return sp
