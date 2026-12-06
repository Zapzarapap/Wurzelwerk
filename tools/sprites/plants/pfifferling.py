"""Pfifferling – Wald. Kompakt (Stil „Cozy Chunky“): leuchtend dottergelbe Trichter mit
welligem Rand und kurzem Stiel, in kleinen Gruppen (1–3). Stufe 5 ≈ 14 px hoch."""
REGION = "wald"

import math
from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_wald import GROUND

R = "wa_pfiffer"


def chanterelle(sp, x, rx, h, lean=0.0):
    """x: Mitte am Boden; rx: halbe Hutbreite; h: Gesamthöhe. Trichter mit explizit
    schattierter Fläche, heller Randlippe und dunklem Mulden-Innenraum."""
    top = GROUND - h
    sw = max(1.0, rx * 0.34)
    funnel = max(2, round(h * 0.55))
    body = sp.layer(R, shading=False)
    cx_at = lambda y: x + lean * (GROUND - y) / max(h, 1)
    for y in range(top, GROUND + 1):
        t = (y - top) / funnel
        hw = sw + (rx - sw) * (1 - t) ** 1.1 if t <= 1 else sw
        c = cx_at(y)
        for xx in range(math.floor(c - hw - 1), math.ceil(c + hw) + 2):
            if abs(xx + 0.5 - c) <= hw:
                rel = (xx + 0.5 - c) / max(hw, 1)
                tone = LIGHT if rel < -0.35 else (SHADE if rel > 0.45 else BASE)
                body.px(xx, y, tone)
    xs = sorted(px for (px, py) in body.pixels if py == top)
    # Mulde: oberste Zeile in der Mitte dunkler (Trichteröffnung), Rand hell
    if rx >= 2.4:
        for i, px in enumerate(xs):
            if 0 < i < len(xs) - 1:
                body.px(px, top, SHADE if rx >= 3.4 else BASE)
        body.px(xs[0], top, HIGHLIGHT)
        if len(xs) > 3:
            body.px(xs[1], top + 1, HIGHLIGHT) if (xs[1], top + 1) in body.pixels else None
        if rx >= 3.4:
            body.erase(xs[-1], top)
    # Leisten (Falten) zum Stiel
    if rx >= 3.4:
        rid = sp.layer(R, outline=False, shading=False)
        for f in (-0.35, 0.3):
            for y in range(top + 2, top + funnel + 2):
                p = (round(cx_at(y) + f * rx * (1 - (y - top) / (funnel + 2)) - 0.5), y)
                if p in body.pixels:
                    rid.px(*p, SHADE if f > 0 else BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        chanterelle(sp, 15.5, 2.2, 4)
    elif stage == 2:
        chanterelle(sp, 17, 3.0, 6, lean=0.5)
        chanterelle(sp, 11, 2.0, 4, lean=-0.3)
    elif stage == 3:
        chanterelle(sp, 17.5, 4.0, 8, lean=0.8)
        chanterelle(sp, 10, 2.8, 5, lean=-0.6)
        chanterelle(sp, 23.5, 2.0, 4)
    elif stage == 4:
        chanterelle(sp, 17, 4.6, 10, lean=0.8)
        chanterelle(sp, 9, 3.2, 7, lean=-1.0)
        chanterelle(sp, 24.5, 2.6, 5, lean=0.5)
    else:
        chanterelle(sp, 16.5, 5.2, 12, lean=0.8)
        chanterelle(sp, 7.5, 3.6, 8, lean=-1.2)
        chanterelle(sp, 24.5, 3.4, 7, lean=1.0)
        chanterelle(sp, 12, 2.0, 4)
    return sp
