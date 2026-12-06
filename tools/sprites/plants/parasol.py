"""Parasol (Riesenschirmling) – Wald. Kompakt (Stil „Cozy Chunky“): junge „Trommelschlegel“
(braune Eihüte auf schlankem Stiel), ab Stufe 4 ein flach aufgespannter, heller Schirm mit
braunen Schuppen, dunklem Buckel und Ring am Stiel. Stufe 5 ≈ 20 px hoch (der höchste Pilz)."""
REGION = "wald"

import math
from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_wald import cap_dome, stem_col, GROUND

SC = "wa_parasol"
HUT = "wa_parhut"


def ring(sp, x, y, w):
    r = sp.layer("wa_cream", shading=False)
    x0 = round(x - w / 2)
    r.rect(x0 - 1, y, x0 + w, y, tone=LIGHT)
    r.px(x0 - 1, y + 1, SHADE)
    r.px(x0 + w, y + 1, SHADE)


def drumstick(sp, x, top, rx, ry, w=2, cracks=False):
    """Eihut (top = Oberkante) auf schlankem Stiel."""
    cap_bot = top + round(ry * 2) - 1
    stem_col(sp, "wa_cream", x, cap_bot, GROUND, w=w, shadow=1, bulb=1 if w >= 3 else 0)
    c = sp.layer(SC, shading=False)
    cx, cy = x, top + ry
    for y in range(math.floor(cy - ry), math.ceil(cy + ry)):
        for xx in range(math.floor(cx - rx), math.ceil(cx + rx) + 1):
            u, v = (xx + 0.5 - cx) / rx, (y + 0.5 - cy) / ry
            if u * u + v * v <= 1.0:
                l = -0.55 * u - 0.45 * v
                c.px(xx, y, LIGHT if l > 0.45 else (BASE if l > -0.1 else SHADE))
    t = sp.layer(HUT, outline=False, shading=False)
    if cracks:   # Huthaut reißt unten zu hellen Schuppen auf
        for (dx, dy) in ((-1, 3), (1, 2), (0, 4), (-2, 4)):
            p = (round(x + dx - 0.5), top + dy)
            if p in c.pixels:
                t.px(*p, BASE)
    hl = sp.layer(SC, outline=False, shading=False)
    p = (math.floor(cx - rx * 0.45), top + 1)
    if p in c.pixels:
        hl.px(*p, HIGHLIGHT)


def umbrella(sp, x, cap_bot, rx, ry, w=3, ring_y=None):
    stem_col(sp, "wa_cream", x, cap_bot + 1, GROUND, w=w, shadow=2, bulb=1)
    if ring_y:
        ring(sp, x, ring_y, w)
    # Lamellen: dunkleres Band unter dem Hut
    g = sp.layer("wa_cream", shading=False)
    for xx in range(round(x - rx) + 2, round(x + rx) - 1):
        g.px(xx, cap_bot + 1, SHADE if xx > x else BASE)
    cap, top = cap_dome(sp, HUT, x, cap_bot, rx, ry)
    # dunkler Buckel + Schuppen
    sc = sp.layer(SC, outline=False, shading=False)
    for (dx, dy, t) in ((-1, 0, BASE), (0, 0, SHADE), (-1, 1, BASE), (0, 1, SHADE), (1, 1, SHADE)):
        p = (round(x + dx), top + dy)
        if p in cap.pixels:
            sc.px(*p, t)
    for (dx, dy) in ((-4.5, 3), (-2.5, 4), (3, 3), (4.5, 2), (1, 4), (-6, 4), (6, 4)):
        for k in range(2):
            p = (round(x + dx) + k, top + dy)
            if abs(dx) < rx - 1.2 and p in cap.pixels and p not in sc.pixels:
                sc.px(*p, BASE if dx < 0 else SHADE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        drumstick(sp, 15.5, 22, 2.0, 2.0, w=2)
    elif stage == 2:
        drumstick(sp, 15.5, 18, 2.2, 2.8, w=2)
    elif stage == 3:
        drumstick(sp, 14.5, 12, 3.0, 4.0, w=2, cracks=True)
        drumstick(sp, 22.5, 20, 2.0, 2.2, w=2)
    elif stage == 4:
        umbrella(sp, 13.5, 15, 6.6, 4.4, w=3, ring_y=19)
        drumstick(sp, 24.5, 17, 2.2, 3.0, w=2, cracks=True)
    else:
        umbrella(sp, 14.5, 14, 8.6, 5.2, w=3, ring_y=19)
        drumstick(sp, 26.5, 19, 2.2, 2.8, w=2, cracks=True)
        drumstick(sp, 5.5, 22, 2.0, 2.2, w=2)
    return sp
