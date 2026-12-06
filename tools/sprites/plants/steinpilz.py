"""Steinpilz – Wald. Kompakt (Stil „Cozy Chunky“): kräftig brauner, glänzender Hut, dicker
bauchiger cremefarbener Stiel mit Stielschatten. Stufe 5 ≈ 17 px hoch, mit zwei kleinen Geschwistern."""
REGION = "wald"

from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_wald import cap_dome, stem_col, GROUND


def porcini(sp, x, cap_bot, rx, ry, w=3, bulb=1, net=False):
    """cap_bot = unterste Hutzeile; Stiel dick, unten Knolle."""
    st = stem_col(sp, "wa_cream", x, cap_bot + 1, GROUND, w=w, bulb=bulb, shadow=2 if ry >= 4 else 1)
    # helles Röhrenband (Unterseite) unter dem Hutrand
    pores = sp.layer("wa_cream", shading=False)
    for xx in range(round(x - rx) + 2, round(x + rx) - 1):
        pores.px(xx, cap_bot + 1, HIGHLIGHT if xx < x else LIGHT)
    cap, top = cap_dome(sp, "wa_stein", x, cap_bot, rx, ry)
    # helle Huthaut-Flecken (Maserung) oben
    if rx >= 5:
        t = sp.layer("wa_stein", outline=False, shading=False)
        for (dx, dy) in ((1.5, 1), (3, 2), (-0.5, 2)):
            p = (round(x + dx), top + dy)
            if p in cap.pixels:
                t.px(*p, LIGHT)
    if net and w >= 3:
        n = sp.layer("wa_cream", outline=False, shading=False)
        for (px, py) in st.pixels:
            if cap_bot + 3 < py < cap_bot + 7 and (px + py) % 2 == 0 and st.pixels[(px, py)] != SHADE:
                n.px(px, py, HIGHLIGHT)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        stem_col(sp, "wa_cream", 15.5, 26, GROUND, w=3, shadow=0)
        cap_dome(sp, "wa_stein", 15.5, 25, 2.8, 2.2)
    elif stage == 2:
        porcini(sp, 15.5, 23, 3.8, 3.2, w=3, bulb=0)
    elif stage == 3:
        porcini(sp, 15.5, 21, 5.2, 4.2, w=4, bulb=0)
    elif stage == 4:
        porcini(sp, 14.5, 20, 6.2, 5.0, w=4, bulb=1)
        porcini(sp, 23.5, 25, 3.0, 2.8, w=3, bulb=0)
    else:
        porcini(sp, 15.5, 18, 7.4, 5.8, w=5, bulb=1, net=True)
        porcini(sp, 6.5, 25, 3.2, 2.8, w=3, bulb=0)
        porcini(sp, 25.5, 23, 3.8, 3.2, w=3, bulb=0)
    return sp
