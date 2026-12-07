"""Bonsai – Pflanzenhandlung.

Knorriger Baum mit geschwungenem, sich verjüngendem Stamm, sichtbaren Wurzelansätzen
und weichen Wolkenkronen aus je 3-4 runden Büscheln mit hellen Spitzen. Steht in einer flachen, glasierten
Bonsai-Schale statt im Standardtopf (Fuß endet wie der Topf bei y = 31).
"""
REGION = "pflanzenhandlung"

import math

from parts_pflanzenhandlung import PSprite
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT

SOIL = 26  # Erdoberkante in der Schale


def dish(sp):
    body = sp.layer("ph_bonsai_dish")
    body.rect(6, 27, 25, 29)
    for x in (7, 8, 23, 24):
        body.px(x, 30)
    rim = sp.layer("ph_bonsai_dish")
    rim.rect(5, 26, 26, 26)
    s = sp.layer("soil", outline=False, shading=False)
    s.rect(7, 26, 24, 26, tone=SHADE)
    return body, rim


def _bez(pts, t):
    p = list(pts)
    while len(p) > 1:
        p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(p, p[1:])]
    return p[0]


def limb(lay, pts, r0, r1, steps=60):
    """Sich verjüngender Ast/Stamm entlang einer Bezier-Kurve (Radius r0 -> r1)."""
    for i in range(steps + 1):
        t = i / steps
        x, y = _bez(pts, t)
        r = r0 + (r1 - r0) * t
        for yy in range(math.floor(y - r), math.ceil(y + r) + 1):
            for xx in range(math.floor(x - r), math.ceil(x + r) + 1):
                if (xx + 0.5 - x) ** 2 + (yy + 0.5 - y) ** 2 <= r * r + 0.15:
                    lay.px(xx, yy)


def pad(sp, cx, cy, rx, ry, seed=0):
    """Weiche Wolkenkrone aus 3-4 runden Büscheln. Jedes Büschel: Licht links oben,
    Schatten rechts unten, helle Spitzen am oberen Rand. Eine Outline um die ganze Wolke."""
    lay = sp.layer("ph_bonsai_leaf", shading=False)
    tufts = [(cx - rx * 0.55, cy + ry * 0.25, rx * 0.5, ry * 0.85),
             (cx + rx * 0.55, cy + ry * 0.3, rx * 0.5, ry * 0.8),
             (cx - rx * 0.1, cy - ry * 0.35, rx * 0.55, ry * 0.95)]
    if rx > 4.4:
        tufts.insert(1, (cx + rx * 0.05, cy + ry * 0.55, rx * 0.45, ry * 0.6))
    if seed % 2:
        tufts = tufts[::-1][:1] + tufts[:-1][::-1] if False else tufts
    for (tx, ty, trx, try_) in tufts:
        for y in range(int(ty - try_ - 1), int(ty + try_) + 2):
            for x in range(int(tx - trx - 1), int(tx + trx) + 2):
                dx = (x + 0.5 - tx) / trx
                dy = (y + 0.5 - ty) / try_
                if dx * dx + dy * dy > 1.0:
                    continue
                k = dx * 0.7 + dy
                tone = HIGHLIGHT if k < -1.05 else LIGHT if k < -0.3 else BASE if k < 0.55 else SHADE
                lay.px(x, y, tone)
    return lay


# Je Stufe: Stamm (Kontrollpunkte, r0, r1), Äste [(Kontrollpunkte, r0, r1)], Polster [(cx, cy, rx, ry)]
STAGES = {
    1: dict(trunk=([(15.5, SOIL), (13.5, 23.5), (16, 21)], 1.0, 0.6),
            branches=[], pads=[(16, 19, 4.2, 2.6)], roots=False, moss=[(12, 25.6, 1.6)]),
    2: dict(trunk=([(14.5, SOIL), (11, 21.5), (18, 18), (15, 14)], 1.3, 0.65),
            branches=[([(16.5, 18.5), (19.5, 17.5), (21.5, 16.5)], 0.7, 0.5)],
            pads=[(15, 11.5, 5.0, 3.0), (22, 14.5, 4.4, 2.5)], roots=True,
            moss=[(10.5, 25.6, 2.2), (20, 25.6, 1.6)]),
    3: dict(trunk=([(14.5, SOIL), (10.5, 21), (18.5, 17), (14.5, 11)], 1.5, 0.7),
            branches=[([(17, 17.5), (20, 16.5), (22.5, 15)], 0.8, 0.5),
                      ([(12, 21), (9.5, 19.5), (7.5, 19)], 0.8, 0.5)],
            pads=[(14.5, 8.5, 5.4, 3.0), (23, 12.5, 4.6, 2.6), (7.5, 16.5, 4.4, 2.4)],
            roots=True, moss=[(10, 25.6, 2.4), (20.5, 25.6, 2.0)]),
    4: dict(trunk=([(14, SOIL), (9.5, 20), (20, 16), (14.5, 8.5)], 1.6, 0.7),
            branches=[([(17, 16.5), (21, 15), (23.5, 13)], 0.9, 0.5),
                      ([(11.5, 21), (8.5, 19.5), (6.5, 18.5)], 0.9, 0.5)],
            pads=[(14, 6.5, 5.8, 3.2), (24, 10.5, 4.8, 2.6), (6.5, 15.5, 4.6, 2.5)],
            roots=True, moss=[(10, 25.6, 2.4), (20.5, 25.6, 2.0)]),
    5: dict(trunk=([(14, SOIL), (8.5, 19.5), (21.5, 15), (14, 6.5)], 1.8, 0.7),
            branches=[([(17.5, 16), (22, 14), (25, 12)], 1.0, 0.5),
                      ([(11, 20.5), (7.5, 19), (5.5, 17)], 1.0, 0.5),
                      ([(14.5, 10.5), (11, 9), (9, 8)], 0.7, 0.4)],
            pads=[(15, 4.5, 6.0, 3.3), (25, 9.5, 5.0, 2.8), (6, 13.5, 4.8, 2.6), (9, 6.5, 3.6, 2.0)],
            roots=True, moss=[(10, 25.6, 2.6), (21, 25.6, 2.2)]),
}


def draw(stage: int) -> Sprite:
    sp = PSprite()
    dish(sp)
    plan = STAGES[stage]
    for (mx, my, mr) in plan["moss"]:
        m = sp.layer("ph_moss")
        m.ellipse(mx, my, mr, 0.8)
    bark = sp.layer("ph_bark")
    pts, r0, r1 = plan["trunk"]
    limb(bark, pts, r0, r1)
    if plan["roots"]:
        bx = pts[0][0]
        limb(bark, [(bx - 1, SOIL - 1), (bx - 3, SOIL - 0.5), (bx - 4.5, SOIL)], 0.9, 0.4)
        limb(bark, [(bx + 1, SOIL - 1), (bx + 3, SOIL - 0.6), (bx + 4, SOIL)], 0.9, 0.4)
    for (bpts, b0, b1) in plan["branches"]:
        limb(bark, bpts, b0, b1)
    # Rindenstruktur: dunkle Längsrisse
    tex = sp.layer("ph_bark", outline=False, shading=False)
    for i in range(6, 54, 7):
        x, y = _bez(pts, i / 60)
        p = (int(x + (0.6 if i % 2 else -0.4)), int(y))
        if p in bark.pixels:
            tex.px(*p, SHADE)
    for k, (cx, cy, rx, ry) in enumerate(plan["pads"]):
        pad(sp, cx, cy, rx, ry, seed=k)
    return sp
