"""Hexenring – Wald (selten). Kreis kleiner lila Pilze auf einem Moosfleck, schräg von oben
gesehen. Stufe 1 nur ein paar Pilze, Stufe 5 geschlossener Ring mit leuchtenden Sporen
(glow-Ebenen) und leicht leuchtenden Hutlichtern."""
REGION = "wald"

from parts_wald import forest_ground
import math
import random
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT, OUTLINE
from parts import dome

CX = 15.5
# Ringgröße je Stufe: (rx, ry, cy)
RING = {1: (5.0, 2.4, 26.5), 2: (6.6, 3.1, 26.0), 3: (8.0, 3.7, 25.5), 4: (9.4, 4.3, 25.0), 5: (10.4, 4.9, 24.6)}

# Reihenfolge, in der die Pilze erscheinen (Winkel in Grad, 90 = vorn)
ANGLES = {
    1: [120, 60, 200],
    2: [125, 65, 190, 10],
    3: [110, 70, 150, 30, 200],
    4: [100, 60, 140, 20, 180, 235, 305],
    5: [105, 70, 140, 35, 175, 0, 215, 320, 255],
}


def moss_patch(sp, stage):
    RX, RY, CY = RING[stage]
    m = sp.layer("wa_moos")
    rx, ry = RX + 2.6, RY + 1.8
    m.ellipse(CX, CY + 0.8, rx, ry)
    t = sp.layer("wa_moos", outline=False, shading=False)
    r = random.Random(7)
    for (x, y) in sorted(m.pixels):
        dx, dy = (x + 0.5 - CX) / RX, (y + 0.5 - CY) / RY
        d = math.hypot(dx, dy)
        if abs(d - 1) < 0.22 and stage >= 2:
            t.px(x, y, SHADE)                      # dunkler, sattgrüner Ringstreifen
        elif r.random() < 0.07 and (x, y - 1) in m.pixels:
            t.px(x, y, LIGHT)
    return m


def shroom(sp, x, y, s, glow=False):
    """Kleiner Pilz mit Fußpunkt (x,y); s = 0 klein … 2 groß."""
    h = (2, 3, 4)[s]
    rx = (1.3, 1.7, 2.1)[s]
    st = sp.layer("wa_cream", outline=(s >= 1), shading=False)
    for yy in range(y - h + 1, y + 1):
        st.px(x, yy, LIGHT)
    cap = sp.layer("wa_hexe")
    dome(cap, x + 0.5, y - h + 1, rx, max(1.2, rx * 0.75))
    hl = sp.layer("wa_spore" if glow else "wa_hexe", glow=glow, outline=False, shading=False)
    top = min(py for (_, py) in cap.pixels)
    hx = x if rx < 2 else x - 1
    if (hx, top) in cap.pixels:
        hl.px(hx, top, HIGHLIGHT if not glow else LIGHT)


def spore(sp, x, y, tone=HIGHLIGHT, big=False):
    g = sp.layer("wa_spore", glow=True, outline=False, shading=False)
    g.px(x, y, tone)
    if big:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            g.px(x + dx, y + dy, SHADE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    moss_patch(sp, stage)
    RX, RY, CY = RING[stage]
    pts = []
    for k, ang in enumerate(ANGLES[stage]):
        a = math.radians(ang)
        x = CX + RX * math.cos(a)
        y = CY + RY * math.sin(a)
        front = math.sin(a)                         # -1 hinten … 1 vorn
        s = 2 if front > 0.5 else (1 if front > -0.5 else 0)
        if stage <= 2:
            s = min(s, 1)
        if k % 4 == 3 and s > 0:
            s -= 1                                   # nicht alle gleich groß
        pts.append((round(y), round(x - 0.5), s, k))
    for (y, x, s, k) in sorted(pts):
        shroom(sp, x, y, s, glow=(stage >= 4 and k % 3 == 0))
    # Sporen schweben über dem Ring
    if stage >= 3:
        sp_pts = {3: [(13, 19), (19, 18)],
                  4: [(10, 18), (17, 15), (22, 18), (14, 13)],
                  5: [(9, 16), (15, 13), (21, 15), (12, 10), (19, 9), (24, 12), (6, 19), (16, 19)]}[stage]
        for i, (x, y) in enumerate(sp_pts):
            spore(sp, x, y, HIGHLIGHT if i % 2 == 0 else LIGHT, big=(stage == 5 and i in (1, 4)))
    return sp
