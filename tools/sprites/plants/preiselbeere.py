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


def at(x0, top_x, top_y, t):
    """Punkt am Trieb (t = 0 Fuß, 1 Spitze)."""
    return round(x0 + (top_x - x0) * t), round(28 + (top_y - 28) * t)


def shoot(sp, x0, top_x, top_y, leaves, lean=0):
    """Aufrechter, leicht geschwungener Trieb mit wenigen größeren Ovalblättern
    (wechselständig, schräg aufwärts, viel Luft), Endblatt an der Spitze."""
    mx = (x0 + top_x) / 2 + (1 if lean > 0 else -1 if lean < 0 else 0)
    curve_stem(sp, [(x0, 28), (mx, (28 + top_y) / 2), (top_x, top_y)], ramp="wa_wood", tone=LIGHT)
    n = max(1, leaves - 1)
    for i in range(n):
        t = 0.58 + 0.3 * i / max(n - 1, 1) if n > 1 else 0.68
        x = x0 + (top_x - x0) * t
        y = 28 + (top_y - 28) * t
        side = -1 if i % 2 == 0 else 1
        ang = -90 + side * 55 + lean * 0.5
        L = 6.6 - 1.0 * t
        elegant_leaf(sp, LEAF, x, y, ang, L, 2.6, bend=side * 12,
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


def hang(sp, x0, top_x, top_y, t, side, kind):
    """Frucht/Blüte hängt an eigenem Stielchen unter den Blättern seitlich vom Trieb."""
    x, y = at(x0, top_x, top_y, t)
    if kind == "bell":
        bells(sp, x, y, [(side * 2 - (1 if side < 0 else 0), 1)])
    else:
        cluster(sp, x, y, [(side * 3 - (1 if side < 0 else 0), 1), (side * 2 - (1 if side < 0 else 0), 3)])


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(12 if stage >= 4 else 10 if stage == 3 else 8))
    k = "berry" if stage >= 5 else "bell"
    if stage == 1:
        shoot(sp, 15, 15, 22, 2)
        hang(sp, 15, 15, 22, 0.5, 1, "bell")
    elif stage == 2:
        shoot(sp, 13, 11, 18, 2, lean=-6)
        shoot(sp, 18, 21, 21, 2, lean=8)
        hang(sp, 13, 11, 18, 0.45, 1, "bell")
        hang(sp, 18, 21, 21, 0.5, -1, "bell")
    elif stage == 3:
        shoot(sp, 11, 6, 17, 3, lean=-10)
        shoot(sp, 20, 25, 17, 3, lean=10)
        hang(sp, 11, 6, 17, 0.45, 1, "bell")
        hang(sp, 20, 25, 17, 0.45, -1, "bell")
        hang(sp, 20, 25, 17, 0.5, 1, "bell")
    elif stage == 4:
        shoot(sp, 10, 5, 16, 3, lean=-12)
        shoot(sp, 21, 26, 16, 3, lean=12)
        shoot(sp, 15, 15, 6, 3, lean=0)
        hang(sp, 10, 5, 16, 0.45, 1, "bell")
        hang(sp, 21, 26, 16, 0.45, -1, "bell")
        hang(sp, 15, 15, 6, 0.42, -1, "bell")
        hang(sp, 15, 15, 6, 0.5, 1, "bell")
    else:
        shoot(sp, 10, 5, 16, 3, lean=-12)
        shoot(sp, 21, 26, 16, 3, lean=12)
        shoot(sp, 15, 15, 6, 3, lean=0)
        hang(sp, 10, 5, 16, 0.45, 1, "berry")
        hang(sp, 21, 26, 16, 0.45, -1, "berry")
        hang(sp, 15, 15, 6, 0.42, -1, "berry")
        hang(sp, 15, 15, 6, 0.5, 1, "berry")
    return sp
