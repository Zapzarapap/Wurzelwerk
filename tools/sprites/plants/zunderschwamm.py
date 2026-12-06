"""Zunderschwamm – Wald. Alter Baumstumpf mit konsolen-/hufförmigen, gestuften Baumpilzen
(grau-braun, Zuwachszonen als Bänder, helle cremefarbene Wachstumskante). Je Stufe mehr
und größere Konsolen."""
REGION = "wald"

from parts_wald import forest_ground
import math
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT, OUTLINE
from parts_wald import stump, GROUND

F = "wa_zunder"
X0, X1, TOP = 12, 19, 14     # Stumpf


def bracket(sp, x, y, w, h, side):
    """Hufförmige, gestufte Konsole. (x,y): Ansatz oben am Stammrand; w: wie weit sie
    absteht; h: Höhe; side: -1 links, 1 rechts, 0 vorn (symmetrisch).
    Aufgebaut aus übereinanderliegenden Zuwachs-Stufen: oben schmal und dunkler (alt),
    unten am weitesten vorstehend mit heller, cremefarbener Wachstumskante."""
    lay = sp.layer(F, shading=False)
    n = max(1, min(3, round(h / 2.5) + 1))
    rows = h + 1
    tier_of = lambda r: min(n - 1, r * n // rows)
    pts = {}
    for r in range(rows):
        k = tier_of(r)
        ext = w * (0.5 + 0.5 * (k + 1) / n)
        first = r == 0 or tier_of(r - 1) != k
        last = r == rows - 1 or tier_of(r + 1) != k
        e = ext - (0.9 if first and ext > 2 else 0)          # Stufenkante gerundet
        if last and k < n - 1 and ext > 2:
            e -= 0.6
        if side == 0:
            xs = range(math.floor(x - e + 0.5), math.ceil(x + e - 0.5))
        else:
            xs = [x + u * side for u in range(0, max(1, round(e)) + 1)]
        xs = list(xs)
        for i, xx in enumerate(xs):
            outer = (i == len(xs) - 1) if side == 1 else (i == 0) if side == -1 else (i in (0, len(xs) - 1))
            if first:
                tone = LIGHT if k < n - 1 else HIGHLIGHT
            elif last and k < n - 1:
                tone = SHADE
            else:
                tone = BASE if k < n - 1 else LIGHT
            if k == 0 and not first:
                tone = SHADE if last else BASE
            pts[(xx, y + r)] = (tone, k, outer, last)
    for (p, (tone, k, outer, last)) in pts.items():
        lay.px(*p, tone)
    # cremefarbene Wachstumskante: Außenkante + Unterseite der untersten Stufe
    edge = sp.layer(F, outline=False, shading=False)
    for (p, (tone, k, outer, last)) in pts.items():
        if k == n - 1 and (outer or last) and p[0] != x:
            edge.px(*p, HIGHLIGHT if (last and not outer) else LIGHT)
    return lay


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(10 if stage >= 4 else 8))
    if stage == 1:      # niedriger Stumpf, erste kleine Konsole sichtbar
        stump(sp, 13, 18, 22, low=True)
        bracket(sp, 18, 24, 3, 1, 1)
        return sp
    if stage == 2:
        stump(sp, 12, 19, 19, low=True)
        bracket(sp, 19, 22, 4, 2, 1)
        bracket(sp, 12, 25, 3, 1, -1)
        return sp
    stump(sp, X0, X1, TOP + 2 if stage == 3 else TOP, low=True)
    if stage == 3:
        bracket(sp, X1, 19, 4, 2, 1)
        bracket(sp, X0, 22, 4, 2, -1)
    elif stage == 4:
        bracket(sp, X1, 17, 5, 3, 1)
        bracket(sp, X0, 21, 4, 2, -1)
        bracket(sp, 15, 25, 3, 1, 0)
    else:
        bracket(sp, X1, 16, 6, 4, 1)
        bracket(sp, X0, 19, 5, 3, -1)
        bracket(sp, X1, 24, 3, 2, 1)
        bracket(sp, 15, 25, 3, 1, 0)
    return sp
