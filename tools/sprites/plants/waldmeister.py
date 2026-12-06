"""Waldmeister – Wald. Lockerer Teppich aufrechter Stängel; die schmalen, spitzen Blätter
stehen in Quirlen (6–8 je Etage) und bilden von schräg oben gesehen kleine Sterne,
mehrere Etagen übereinander. Stufe 4 weiße Knospen, Stufe 5 lockere Trugdolden
winziger weißer, vierzähliger Sternblüten."""
REGION = "wald"

from parts_wald import forest_ground
import math
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT, OUTLINE
from parts_wald import elegant_leaf

L_RAMP = "wa_meister"


def stem(sp, x0, y0, x1, y1):
    s = sp.layer("wa_stem", outline=False, shading=False)
    s.line(x0, y0, x1, y1, tone=LIGHT)
    return s


def whorl(sp, x, y, L=4.0, n=7, rot=0.0, squash=0.34):
    """Blattquirl (elegant): drei große, schmale Lanzettblätter, die sich fächerartig
    seitlich und schräg nach oben ausbreiten; Etagen wechseln den Winkel."""
    k = L / 4.0
    angs = (-165, -15, -100) if int(rot) // 20 % 2 == 0 else (-150, -30, -128)
    lay = sp.layer(L_RAMP, shading=False)
    for a_, f in zip(angs, (1.0, 1.0, 0.75)):
        elegant_leaf(sp, L_RAMP, x, y, a_, 6.0 * k * f + 0.5, 1.9 * k + 0.2, bend=(-10 if a_ < -90 else 10),
                     p=0.7, q=0.8, dark_edge=False, lay=lay, rib=False, tip=True)
    return lay


def bud(sp, x, y):
    b = sp.layer("wa_anemone", shading=False)
    b.px(x, y, LIGHT)
    b.px(x + 1, y + 1, BASE)


def cyme(sp, x, y, spots, buds=False):
    """Lockere Trugdolde: kleines grünes Polster aus Blütenstielchen (mit Outline),
    darauf winzige weiße Blütchen ohne Outline -> zartes weißes Wölkchen.
    spots: (dx, dy, big) relativ zur Stängelspitze; big = Blütchen als kleines Kreuz."""
    st = sp.layer("wa_stem", outline=False, shading=False)
    pad = sp.layer(L_RAMP, outline=False, shading=False)
    for (dx, dy, big) in spots:
        st.line(x, y, x + dx, y + dy + 1, tone=BASE)
        for ex, ey in ((0, 0), (0, -1), (-1, 0), (1, 0), (0, 1)):
            q = (x + dx + ex, y + dy + ey)
            if q not in pad.pixels:
                pad.px(*q, OUTLINE if ey > 0 or ex > 0 else SHADE)
    f = sp.layer("wa_anemone", outline=True, shading=False)
    for (dx, dy, big) in spots:
        if buds:
            f.px(x + dx, y + dy, HIGHLIGHT)
            f.px(x + dx - 1, y + dy, BASE)
            continue
        f.px(x + dx, y + dy, HIGHLIGHT)
        f.px(x + dx - 1, y + dy, LIGHT)
        f.px(x + dx + 1, y + dy, BASE)
        f.px(x + dx, y + dy - 1, HIGHLIGHT)
        f.px(x + dx, y + dy + 1, BASE)
        f.px(x + dx - 1, y + dy - 1, LIGHT)
        f.px(x + dx + 1, y + dy - 1, LIGHT)
        f.px(x + dx - 1, y + dy + 1, BASE)
        f.px(x + dx + 1, y + dy + 1, SHADE)
    c = sp.layer("wa_pfiffer", outline=False, shading=False)
    for (dx, dy, big) in spots:
        if big and not buds:
            c.px(x + dx, y + dy, HIGHLIGHT)


def plant(sp, x0, top_x, top_y, whorls, flower=None, buds=()):
    """Ein Stängel von (x0, 28) bis (top_x, top_y); whorls: Liste (t, L, rot) entlang
    des Stängels (t = 0 Fuß, 1 Spitze), von unten nach oben gezeichnet."""
    stem(sp, x0, 28, top_x, top_y)
    for (t, L, rot) in whorls:
        wx = round(x0 + (top_x - x0) * t)
        wy = round(28 + (top_y - 28) * t)
        whorl(sp, wx, wy, L=L, rot=rot, n=(6 if L < 3 else 8 if L >= 3.6 else 7))
    if buds:
        cyme(sp, top_x, top_y, buds, buds=True)
    if flower:
        cyme(sp, top_x, top_y, flower)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(12 if stage >= 4 else 9 if stage == 3 else 8))
    if stage == 1:
        plant(sp, 15, 15, 22, [(0.7, 3.6, 0)])
    elif stage == 2:
        plant(sp, 13, 13, 17, [(0.6, 4.0, 0)], buds=[(0, -2, 0)])
        plant(sp, 20, 20, 23, [(0.8, 3.2, 20)])
    elif stage == 3:
        plant(sp, 9, 8, 21, [(0.7, 3.8, 20)], buds=[(0, -2, 0)])
        plant(sp, 16, 16, 11, [(0.55, 4.4, 0)], flower=[(-1, -2, 1), (1, -2, 1)])
        plant(sp, 23, 24, 22, [(0.8, 3.4, 0)])
    elif stage == 4:
        plant(sp, 7, 6, 19, [(0.65, 4.0, 20)], buds=[(0, -2, 0), (-1, -1, 0)])
        plant(sp, 15, 15, 9, [(0.5, 4.6, 0), (0.85, 3.2, 20)], flower=[(-2, -2, 1), (1, -2, 1)])
        plant(sp, 24, 25, 17, [(0.6, 4.2, 0)], flower=[(0, -2, 1), (2, -1, 1)])
    else:
        plant(sp, 6, 5, 17, [(0.6, 4.2, 0)], flower=[(-1, -2, 1), (1, -2, 1)])
        plant(sp, 14, 13, 8, [(0.45, 4.8, 20), (0.82, 3.4, 0)],
              flower=[(-2, -2, 1), (1, -2, 1), (0, -4, 1)])
        plant(sp, 22, 23, 12, [(0.55, 4.4, 0)], flower=[(-1, -2, 1), (2, -2, 1)])
        plant(sp, 27, 27, 21, [(0.8, 3.0, 20)])
    return sp
