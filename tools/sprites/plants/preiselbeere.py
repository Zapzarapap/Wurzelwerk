"""Preiselbeere – Wald. Niedriger, dichter, immergrüner Zwergstrauch: kurze, aufrechte,
bräunliche Triebe, dicht besetzt mit kleinen, ledrigen, dunkelgrünen, glänzenden
ovalen Blättern (Glanzpunkt). Stufe 4 nickende rosa-weiße Glöckchen in Trauben an den
Triebspitzen, Stufe 5 leuchtend scharlachrote Beeren in dichten Trauben.
Gegenüber der Heidelbeere: dunkleres, dichteres Laub, braune statt grüne Zweige,
breiter und niedriger, Beeren rot und in Trauben statt einzeln."""
REGION = "wald"

from parts_wald import forest_ground
import math
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT, OUTLINE
from parts import leaf_frame
from parts_wald import elegant_leaf, curve_stem

LEAF = "wa_preisel"
BERRY = "wa_preibee"
FLOWER = "wa_anemone_rosa"

VARIANTS = {
    "rosa": None,
    "weiss": {"wa_anemone_rosa": "wa_anemone"},
}


def twig(sp, pts):
    s = sp.layer("wa_wood", outline=False, shading=False)
    for a, b in zip(pts, pts[1:]):
        s.line(*a, *b, tone=SHADE)
    return s


def leaf(sp, x, y, ang, L=3.0, W=1.5):
    """Kleines ledriges Oval mit Glanzpunkt (Licht oben links)."""
    a = math.radians(ang)
    lay = sp.layer(LEAF)
    r = int(L + W + 2)
    pts = []
    for yy in range(int(y - r), int(y + r) + 1):
        for xx in range(int(x - r), int(x + r) + 1):
            u, v = leaf_frame(x, y, a, xx + 0.5, yy + 0.5)
            if 0 <= u <= L and abs(v) <= W * math.sin(math.pi * min(1.0, (u / L) ** 0.9 * 0.96 + 0.03)) ** 0.7:
                pts.append((xx, yy))
    if not pts:
        return lay
    mean = sum(px + py for px, py in pts) / len(pts)
    for (px, py) in pts:
        lay.px(px, py, ("a", LIGHT if px + py < mean - 0.6 else BASE))
    # Glanzpunkt: der Pixel ganz oben links
    g = min(pts, key=lambda p: (p[0] + p[1] * 1.3))
    if len(pts) >= 4:
        lay.px(*g, HIGHLIGHT)
    return lay


def shoot(sp, x0, top_x, top_y, leaves, lean=0):
    """Aufrechter, leicht geschwungener Trieb mit wenigen größeren Ovalblättern
    (wechselständig, schräg aufwärts), Endblatt an der Spitze."""
    mx = (x0 + top_x) / 2 + (1 if lean > 0 else -1 if lean < 0 else 0)
    curve_stem(sp, [(x0, 28), (mx, (28 + top_y) / 2), (top_x, top_y)], ramp="wa_wood", tone=LIGHT)
    n = max(1, leaves - 1)
    pts = []
    for i in range(n):
        t = 0.3 + 0.55 * i / max(n - 1, 1)
        x = x0 + (top_x - x0) * t
        y = 28 + (top_y - 28) * t
        side = -1 if i % 2 == 0 else 1
        ang = -90 + side * 52 + lean * 0.5
        pts.append((x, y, ang, 6.5 - 1.2 * t))
    for (x, y, ang, L) in pts:
        elegant_leaf(sp, LEAF, x, y, ang, L, 2.7 if L > 5 else 2.3, bend=(ang + 90) * 0.15,
                     p=0.7, q=0.8, tail=0.05)
    elegant_leaf(sp, LEAF, top_x, top_y + 0.5, -90 + lean * 0.4, 6.0, 2.4, p=0.7, q=0.8, tail=0.05)


def bells(sp, x, y, offs):
    """Nickende Glöckchen in einer kurzen Traube an der Triebspitze (x, y).
    offs: (dx, dy) je Glöckchen. Glocke: 2 px breit, 3 px hoch, unten Mündung."""
    st = sp.layer("wa_wood", outline=False, shading=False)
    for (dx, dy) in offs:
        st.line(x, y, x + dx, y + dy - 1, tone=BASE)
    for (dx, dy) in offs:
        f = sp.layer(FLOWER, shading=False)
        bx, by = x + dx, y + dy
        f.px(bx, by, HIGHLIGHT)
        f.px(bx, by + 1, HIGHLIGHT)
        f.px(bx + 1, by + 1, LIGHT)
        f.px(bx, by + 2, LIGHT)
        f.px(bx + 1, by + 2, BASE)
        f.px(bx - 1, by + 2, LIGHT)     # ausgestellter Saum


def cluster(sp, x, y, spots, ripe=2):
    """Dichte Beerentraube. spots: (dx, dy) – jede Beere 2×2 + Outline = runde Kugel,
    eigene Ebene, damit sich Beeren gegenseitig überlappen; Glanzpunkt oben links."""
    st = sp.layer("wa_wood", outline=False, shading=False)
    for (dx, dy) in spots:
        st.line(x, y, x + dx, y + dy - 1, tone=SHADE)
    for (dx, dy) in sorted(spots, key=lambda s: s[1]):
        b = sp.layer({0: "wa_anemone", 1: "wa_anemone_rosa", 2: BERRY}[ripe], shading=False)
        bx, by = x + dx, y + dy
        b.px(bx, by, HIGHLIGHT)
        b.px(bx + 1, by, LIGHT)
        b.px(bx, by + 1, BASE)
        b.px(bx + 1, by + 1, SHADE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(12 if stage >= 4 else 10 if stage == 3 else 8))
    if stage == 1:
        shoot(sp, 15, 15, 23, 2)
        bells(sp, 15, 23, [(1, 1)])
    elif stage == 2:
        shoot(sp, 14, 12, 20, 2, lean=-6)
        shoot(sp, 17, 20, 22, 2, lean=8)
        bells(sp, 12, 20, [(-2, 1), (1, 1)])
        bells(sp, 20, 22, [(2, 1)])
    elif stage == 3:
        shoot(sp, 12, 8, 19, 3, lean=-10)
        shoot(sp, 19, 23, 18, 3, lean=10)
        bells(sp, 8, 18, [(-2, 1), (1, 1)])
        bells(sp, 23, 17, [(2, 1), (-1, 3)])
        shoot(sp, 15, 15, 14, 3)
        bells(sp, 15, 13, [(-2, 1), (1, 1)])
    elif stage == 4:
        shoot(sp, 11, 6, 18, 3, lean=-12)
        shoot(sp, 20, 25, 17, 3, lean=12)
        shoot(sp, 15, 15, 9, 3, lean=0)
        bells(sp, 15, 8, [(-3, 1), (1, 1), (-1, 4)])
        bells(sp, 6, 17, [(-1, 1), (2, 2)])
        bells(sp, 25, 16, [(1, 1), (-2, 3)])
    else:
        shoot(sp, 11, 6, 18, 3, lean=-12)
        shoot(sp, 20, 25, 17, 3, lean=12)
        shoot(sp, 15, 15, 9, 3, lean=0)
        cluster(sp, 15, 8, [(-2, 1), (1, 2), (-1, 4)])
        cluster(sp, 6, 17, [(-1, 1), (1, 3)])
        cluster(sp, 25, 16, [(0, 1), (-2, 3)])
    return sp
