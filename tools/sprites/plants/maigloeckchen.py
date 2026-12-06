"""Maiglöckchen – Wald. Zwei breite, aufrechte Blätter mit Scheide am Grund; ein
bogig überhängender Stiel mit nickenden weißen Glöckchen (selten rosa)."""
REGION = "wald"

from parts_wald import forest_ground
import math
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT, OUTLINE
from parts_wald import blade_leaf, bezier, _arc, _at, elegant_leaf

VARIANTS = {
    "weiss": None,
    "rosa": {"wa_anemone": "wa_anemone_rosa"},
}

LEAF = "wa_leaf"
BELL = "wa_anemone"


def raceme(sp, ctrl, bells):
    """Blütenstiel (1 px) + Glöckchen. bells: Liste (bx, size) mit bx = x-Position am oberen Stielbogen, size 0 = grüne Knospe, 1 = kleine Glocke, 2 = große Glocke."""
    path = bezier(ctrl, 200)
    seg = _arc(path)
    st = sp.layer("wa_stem", outline=False, shading=False)
    prev = None
    for (x, y) in path:
        p = (round(x), round(y))
        if p != prev:
            st.px(*p, SHADE)
            prev = p
    for (bx, size) in bells:
        # Punkt auf dem oberen/absteigenden Teil des Stiels mit x ≈ bx
        i0 = len(path) // 3
        x, y = min(path[i0:], key=lambda q: abs(q[0] - bx))
        x, y = round(x), round(y)
        # kurzes Blütenstielchen nach unten
        ped = sp.layer("wa_stem", outline=False, shading=False)
        ped.px(x, y + 1, SHADE)
        by = y + 2
        if size == 2:
            ped.px(x, y + 2, SHADE)
            by = y + 3
        if size == 0:
            b = sp.layer("wa_stem")
            b.px(x, by, LIGHT)
            continue
        b = sp.layer(BELL, shading=False)
        if size == 1:
            b.px(x, by, HIGHLIGHT)
            b.px(x, by + 1, LIGHT)
        else:
            b.px(x, by, HIGHLIGHT)
            b.px(x - 1, by + 1, HIGHLIGHT)
            b.px(x, by + 1, HIGHLIGHT)
            b.px(x + 1, by + 1, LIGHT)
            b.px(x - 1, by + 2, LIGHT)
            b.px(x, by + 2, BASE)         # Glockenmündung
            b.px(x + 1, by + 2, LIGHT)


def sheath(sp, cx, cy, rx):
    """Helle, rosa-cremefarbene Blattscheide am Grund (typisch für Maiglöckchen)."""
    s = sp.layer("wa_cream")
    s.ellipse(cx, cy + 0.3, rx, 1.0)


def lf(sp, x, y, ang, L, W, bend=0.0):
    elegant_leaf(sp, LEAF, x, y, ang, L, W, bend=bend, p=0.7, q=0.75, tail=0.12)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(10 if stage >= 4 else 8))
    if stage == 1:
        lf(sp, 16, 28, -90, 8, 1.8)
    elif stage == 2:
        raceme(sp, [(17, 27), (19, 20), (23, 18), (25, 21)], [(22, 1), (24, 1), (25, 0)])
        lf(sp, 15, 28, -105, 11, 2.8, bend=-12)
        lf(sp, 16, 28, -132, 8, 2.2, bend=-8)
    elif stage == 3:
        raceme(sp, [(17, 27), (18, 17), (22, 14), (26, 18)], [(20, 1), (23, 2), (25, 1), (26, 0)])
        lf(sp, 15, 28, -105, 14, 3.2, bend=-14)
        lf(sp, 15, 28, -135, 12, 3.0, bend=-10)
    elif stage == 4:
        raceme(sp, [(17, 27), (18, 11), (24, 9), (28, 14)], [(20, 2), (25, 1), (28, 0)])
        lf(sp, 15, 28, -100, 20, 3.8, bend=-22)
        lf(sp, 15, 28, -136, 15, 3.4, bend=-10)
    else:
        raceme(sp, [(18, 27), (19, 9), (25, 6), (30, 15)], [(20, 2), (25, 2), (28, 1), (30, 0)])
        lf(sp, 14, 28, -100, 22, 4.0, bend=-24)
        lf(sp, 15, 28, -138, 17, 3.6, bend=-10)
        lf(sp, 18, 28, -40, 10, 2.6, bend=18)
    return sp
