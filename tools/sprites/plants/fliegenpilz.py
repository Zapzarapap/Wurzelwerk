"""Fliegenpilz – Wald. Kompakte Pilzgruppe (Stil „Cozy Chunky“): kräftig roter, glänzender Hut
mit weißen Punkten auf cremefarbenem Stiel mit Stielschatten. Stufe 5 höchstens ≈ 17 px hoch,
dazu 1–2 kleine Geschwister."""
REGION = "wald"

from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_wald import cap_dome, stem_col, GROUND


def mushroom(sp, x, cap_bot, rx, ry, stem_w, ring=False, spots=(), bulb=0):
    """x = Mitte, cap_bot = unterste Hutzeile."""
    stem_col(sp, "wa_cream", x, cap_bot + 1, GROUND, w=stem_w, bulb=bulb, shadow=1 if ry < 4 else 2)
    if ring:
        r = sp.layer("wa_cream", shading=False)
        y = (cap_bot + GROUND) // 2 + 1
        x0 = round(x - stem_w / 2)
        r.rect(x0 - 1, y, x0 + stem_w, y, tone=LIGHT)
        r.px(x0 - 1, y + 1, SHADE)
        r.px(x0 + stem_w, y + 1, SHADE)
    # Lamellen: heller Streifen direkt unter dem Hutrand
    cap, top = cap_dome(sp, "wa_rot", x, cap_bot, rx, ry)
    sp_l = sp.layer("wa_cream", outline=False, shading=False)
    for (dx, dy, big) in spots:
        px, py = round(x + dx), top + dy
        if (px, py) in cap.pixels:
            sp_l.px(px, py, HIGHLIGHT)
            if big and (px + 1, py) in cap.pixels and (px + 1, py - 1) in cap.pixels:
                sp_l.px(px + 1, py, LIGHT)
    return cap


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        # kleiner weißer Knubbel mit roter Kuppe
        stem_col(sp, "wa_cream", 15.5, 26, GROUND, w=3, shadow=0)
        c = sp.layer("wa_rot", shading=False)
        c.rect(15, 24, 16, 25, tone=BASE)
        c.px(15, 24, HIGHLIGHT)
        c.px(16, 25, SHADE)
    elif stage == 2:
        mushroom(sp, 15.5, 24, 3.2, 2.9, 2, spots=((-1, 1, False), (1.5, 2, False)))
    elif stage == 3:
        mushroom(sp, 14.5, 20, 4.4, 3.7, 3, spots=((-2, 1, True), (1, 1, False), (2.5, 2, False)))
        mushroom(sp, 22.5, 25, 2.6, 2.4, 2, spots=((-1, 1, False),))
    elif stage == 4:
        mushroom(sp, 14.5, 18, 5.2, 4.4, 3, ring=False,
                 spots=((-3, 1, True), (0, 1, False), (3, 2, False), (-1, 3, False)))
        mushroom(sp, 23.5, 24, 3.0, 2.7, 2, spots=((-1, 1, False), (1.5, 2, False)))
    else:
        mushroom(sp, 14.5, 17, 6.2, 5.0, 3, ring=False, bulb=1,
                 spots=((-4, 1, True), (-1, 1, False), (3, 1, True), (-3, 3, False), (1, 3, True),
                        (4, 3, False)))
        mushroom(sp, 24.5, 23, 3.4, 3.0, 2, spots=((-1, 1, False), (1.5, 2, False)))
        mushroom(sp, 6.5, 25, 2.4, 2.2, 2, spots=((0, 1, False),))
    return sp
