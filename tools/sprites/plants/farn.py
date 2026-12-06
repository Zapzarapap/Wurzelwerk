"""Farn – Wald. Stil „Cozy Chunky“: Büschel gebogener, leicht gewellter Wedel mit dunkler
Mittelrippe und hellen Spitzen; hintere Wedel im kühleren Schatten-Grün. Stufe 1 eingerollter
Wedel (Hinweis), ab Stufe 2 erkennbar, 3–5 wächst nur. Stufe 5 ≈ 22 px hoch."""
REGION = "wald"

from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_wald import crozier, blade_leaf, bezier

R = "wa_fern"
D = "wa_fern_dk"


def fr(sp, ctrl, W, back=False, step=2.0):
    """Gefiederter, bogenförmiger Wedel: geschwungene Mittelrippe (dunkel) mit Fiederblättchen
    beidseitig, nach vorn geneigt, zur Spitze hin kürzer; obere Fiederhälften heller,
    Spitzen hell. Lücken zwischen den Fiedern füllt die Outline -> klarer Sägerand."""
    import math
    path = bezier(ctrl, 120)
    seg = [0.0]
    for p0, p1 in zip(path, path[1:]):
        seg.append(seg[-1] + math.hypot(p1[0] - p0[0], p1[1] - p0[1]))
    total = seg[-1]
    lay = sp.layer(D if back else R)
    n = int(total / step)
    for i in range(1, n + 1):
        t = i / (n + 1)
        target = t * total
        j = min(range(len(seg)), key=lambda q: abs(seg[q] - target))
        j0, j1 = max(j - 2, 0), min(j + 2, len(path) - 1)
        tx, ty = path[j1][0] - path[j0][0], path[j1][1] - path[j0][1]
        nn = math.hypot(tx, ty) or 1
        tx, ty = tx / nn, ty / nn
        px, py = path[j]
        ln = W * (0.35 + 0.65 * math.sin(math.pi * min(1.0, t * 0.92 + 0.05) ** 0.9)) * (1.0 - 0.25 * t)
        if t < 0.18:
            ln *= 0.5 + t / 0.36
        for side in (1, -1):
            nx, ny = -ty * side, tx * side
            lean = 1.2          # nach vorn zur Spitze geneigt
            dx, dy = nx + tx * lean, ny + ty * lean
            dn = math.hypot(dx, dy)
            dx, dy = dx / dn, dy / dn
            for k in range(1, int(round(ln)) + 1):
                q = (math.floor(px + dx * k), math.floor(py + dy * k))
                up = dy < 0.1
                tone = ("a", LIGHT if (up and k >= ln - 1) else BASE)
                lay.px(q[0], q[1], tone)
    # Mittelrippe und Spitze
    for (x, y) in path:
        lay.px(math.floor(x), math.floor(y), SHADE)
    tx_, ty_ = path[-1]
    lay.px(math.floor(tx_), math.floor(ty_), ("a", LIGHT))
    return lay


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        crozier(sp, R, 15.5, 28, 16, 22, 2.2, direction=1, bend=-1)
    elif stage == 2:
        fr(sp, [(15, 28), (15, 23), (17, 19), (21, 20)], 2.6)
        crozier(sp, R, 13, 28, 9, 24, 1.8, direction=-1, bend=1)
    elif stage == 3:
        fr(sp, [(14, 28), (10, 24), (6, 21), (3, 25)], 2.6, back=True)
        fr(sp, [(17, 28), (21, 24), (25, 21), (28, 25)], 2.6, back=True)
        fr(sp, [(15, 28), (14, 21), (16, 15), (21, 16)], 3.0)
        crozier(sp, R, 17, 28, 20, 22, 2.0, direction=1, bend=1)
    elif stage == 4:
        fr(sp, [(14, 28), (8, 24), (4, 19), (1, 24)], 2.8, back=True)
        fr(sp, [(17, 28), (23, 24), (27, 19), (30, 24)], 2.8, back=True)
        fr(sp, [(14, 28), (10, 21), (10, 14), (14, 11)], 3.0, back=True)
        fr(sp, [(16, 28), (17, 20), (19, 14), (25, 14)], 3.2)
        crozier(sp, R, 16, 28, 17, 22, 1.8, direction=1, bend=1)
    else:
        fr(sp, [(14, 28), (7, 24), (3, 18), (0, 24)], 3.0, back=True)
        fr(sp, [(17, 28), (24, 24), (28, 18), (31, 24)], 3.0, back=True)
        fr(sp, [(14, 28), (9, 20), (9, 12), (13, 8)], 3.2, back=True)
        fr(sp, [(17, 28), (21, 20), (23, 12), (28, 11)], 3.2, back=True)
        fr(sp, [(15, 28), (13, 19), (15, 10), (21, 8)], 3.6)
        crozier(sp, R, 17, 28, 19, 22, 1.8, direction=1, bend=1)
    return sp
