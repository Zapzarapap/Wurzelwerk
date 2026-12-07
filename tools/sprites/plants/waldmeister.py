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


def whorl(sp, x, y, L=4.0, n=7, rot=0.0, squash=0.5):
    L = L * 1.3 + 0.5
    """Blattstern (Quirl): n schmale Lanzettblätter (1 px, ohne Outline) strahlen aus dem
    Stängelknoten, leicht von oben gesehen (Ellipse). Hintere Blätter dunkel, vordere hell
    mit hellerer Spitze -> klare Sternsilhouette mit Luft zwischen den Strahlen."""
    back = sp.layer(L_RAMP, outline=False, shading=False)
    front = sp.layer(L_RAMP, outline=False, shading=False)
    for i in range(n):
        a = math.radians(rot + 360.0 * i / n + 180.0 / n)
        c, s_ = math.cos(a), math.sin(a)
        ex, ey = x + c * L, y + s_ * L * squash
        is_back = s_ < -0.15
        lay = back if is_back else front
        steps = max(2, int(round(L)))
        for k in range(1, steps + 1):
            t = k / steps
            px_, py_ = round(x + c * L * t), round(y + s_ * L * squash * t)
            if is_back:
                tone = BASE if t > 0.6 else SHADE
            else:
                tone = HIGHLIGHT if k == steps else (LIGHT if t > 0.45 else BASE)
            lay.px(px_, py_, tone)
        # Blatt leicht verbreitert: zweiter Pixel unter der Spitzenhälfte (Lanzettform)
        if steps >= 3:
            mx, my = round(x + c * L * 0.55), round(y + s_ * L * squash * 0.55) + 1
            if (mx, my) not in lay.pixels:
                lay.px(mx, my, SHADE if is_back else BASE)
    front.px(x, y, SHADE)
    front.px(x, y + 1, SHADE)
    return front


def bud(sp, x, y):
    b = sp.layer("wa_anemone", shading=False)
    b.px(x, y, LIGHT)
    b.px(x + 1, y + 1, BASE)


def cyme(sp, x, y, spots, buds=False):
    """Lockere Trugdolde: dünne Blütenstielchen, daran winzige weiße Sternblüten (Kreuz,
    gelbe Mitte, ohne Outline), jede klar einzeln lesbar. spots: (dx, dy, big)."""
    st = sp.layer("wa_stem", outline=False, shading=False)
    f = sp.layer("wa_anemone", outline=False, shading=False)
    c = sp.layer("wa_pfiffer", outline=False, shading=False)
    for (dx, dy, big) in spots:
        st.line(x, y, x + dx, y + dy + 1, tone=BASE)
    for (dx, dy, big) in spots:
        fx, fy = x + dx, y + dy
        if buds:
            f.px(fx, fy, HIGHLIGHT)
            f.px(fx, fy + 1, SHADE)
            continue
        for ex, ey, t in ((0, -1, HIGHLIGHT), (-1, 0, HIGHLIGHT), (1, 0, LIGHT), (0, 1, LIGHT)):
            f.px(fx + ex, fy + ey, t)
        f.px(fx - 1, fy + 1, SHADE)
        f.px(fx + 1, fy + 1, SHADE)
        c.px(fx, fy, HIGHLIGHT)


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
        plant(sp, 15, 15, 21, [(0.8, 3.0, 0)])
    elif stage == 2:
        plant(sp, 13, 13, 15, [(0.5, 3.2, 20), (0.95, 3.4, 0)])
        plant(sp, 21, 21, 22, [(0.8, 2.8, 20)])
    elif stage == 3:
        plant(sp, 8, 8, 20, [(0.9, 3.0, 20)], buds=[(0, -2, 0)])
        plant(sp, 16, 16, 7, [(0.45, 3.6, 0), (0.95, 3.2, 20)],
              flower=[(-2, -1, 1), (2, -1, 1), (0, -3, 1)])
        plant(sp, 24, 24, 19, [(0.45, 3.0, 20), (0.95, 2.8, 0)])
    elif stage == 4:
        plant(sp, 6, 6, 17, [(0.5, 3.2, 20), (0.95, 3.0, 0)], buds=[(0, -2, 0), (-1, -1, 0)])
        plant(sp, 15, 15, 5, [(0.38, 4.0, 0), (0.7, 3.6, 20), (1.0, 3.0, 0)],
              flower=[(-2, -1, 1), (2, -1, 1), (0, -3, 1)])
        plant(sp, 25, 25, 13, [(0.45, 3.4, 20), (0.95, 3.0, 0)],
              flower=[(-1, -2, 1), (2, -1, 1)])
    else:
        plant(sp, 5, 5, 14, [(0.45, 3.4, 0), (0.95, 3.0, 20)], flower=[(-1, -2, 1), (1, -1, 1)])
        plant(sp, 14, 14, 4, [(0.35, 4.2, 20), (0.65, 3.8, 0), (1.0, 3.0, 20)],
              flower=[(-3, -1, 1), (3, -1, 1), (0, -3, 1)])
        plant(sp, 24, 24, 9, [(0.4, 3.6, 0), (0.72, 3.2, 20), (1.0, 2.6, 0)],
              flower=[(-2, -2, 1), (2, -1, 1)])
        plant(sp, 29, 29, 19, [(0.6, 2.8, 20), (1.0, 2.4, 0)])
    return sp
