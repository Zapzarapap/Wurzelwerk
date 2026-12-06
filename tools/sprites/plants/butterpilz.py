"""Butterpilz – Wald. Kompakt (Stil „Cozy Chunky“): flacher, gelbbraun glänzender Hut,
schlanker Stiel mit hängendem Ring. Stufe 5 ≈ 16 px hoch, mit zwei kleinen Geschwistern."""
REGION = "wald"

from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_wald import cap_dome, stem_col, GROUND


def butter(sp, x, cap_bot, rx, ry, w=3, ring=True):
    stem_col(sp, "wa_cream", x, cap_bot + 1, GROUND, w=w, shadow=1)
    if ring and GROUND - cap_bot >= 7:
        r = sp.layer("wa_cream", shading=False)
        y = cap_bot + 3
        x0 = round(x - w / 2)
        r.rect(x0 - 1, y, x0 + w, y, tone=LIGHT)
        r.px(x0 - 1, y + 1, SHADE)
        r.px(x0 + w, y + 1, SHADE)
    # gelbe Röhren unter dem Hutrand
    pores = sp.layer("wa_pfiffer", shading=False)
    for xx in range(round(x - rx) + 1, round(x + rx) - 1):
        pores.px(xx, cap_bot + 1, LIGHT if xx < x else BASE)
    cap, top = cap_dome(sp, "wa_butter", x, cap_bot, rx, ry)
    # nasser Glanz
    if rx >= 4:
        g = sp.layer("wa_butter", outline=False, shading=False)
        for p in ((round(x - rx * 0.5), top + 1), (round(x - rx * 0.5) + 1, top + 1), (round(x + rx * 0.35), top + 1)):
            if p in cap.pixels:
                g.px(*p, HIGHLIGHT)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        stem_col(sp, "wa_cream", 15.5, 26, GROUND, w=2, shadow=0)
        cap_dome(sp, "wa_butter", 15.5, 25, 3.0, 2.0)
    elif stage == 2:
        butter(sp, 15.5, 23, 4.0, 2.6, ring=False)
    elif stage == 3:
        butter(sp, 15.5, 20, 5.4, 3.2)
    elif stage == 4:
        butter(sp, 14.5, 18, 6.4, 3.6)
        butter(sp, 24.5, 24, 3.2, 2.2, w=2, ring=False)
    else:
        butter(sp, 15.5, 16, 7.4, 4.2, w=4)
        butter(sp, 6.5, 24, 3.4, 2.4, w=2, ring=False)
        butter(sp, 25.5, 22, 4.0, 2.6, w=2, ring=False)
    return sp
