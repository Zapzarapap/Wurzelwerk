"""Farn – Wald. Stil „Cozy Chunky“: Büschel gebogener, leicht gewellter Wedel mit dunkler
Mittelrippe und hellen Spitzen; hintere Wedel im kühleren Schatten-Grün. Stufe 1 eingerollter
Wedel (Hinweis), ab Stufe 2 erkennbar, 3–5 wächst nur. Stufe 5 ≈ 22 px hoch."""
REGION = "wald"

from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_wald import crozier, blade_leaf, bezier, elegant_leaf, leaf_axis, pinnate_frond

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


def arch(sp, x, y, ang, L, W, bend, back=False, depth=None):
    """Eleganter Bogenwedel: geschwungene Rippe mit zwei Reihen Fiederblättchen
    (obere Hälfte hell, untere dunkler), Lücken dazwischen -> luftig."""
    pts, seg = leaf_axis(x, y, ang, L, bend)
    n = len(pts) - 1
    ctrl = [pts[0], pts[n // 3], pts[2 * n // 3], pts[n]]
    d = depth if depth is not None else (1 if back else 0)
    pinnate_frond(sp, D if d else R, ctrl, W * 0.95, depth=d, bare=0.12, spacing=2.2, fwd=1.1, edge=True)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        crozier(sp, R, 15.5, 28, 16, 22, 2.2, direction=1, bend=-1)
    elif stage == 2:
        arch(sp, 15, 28, -88, 13, 2.6, 50)
        crozier(sp, R, 12, 28, 9, 23, 1.8, direction=-1, bend=1)
    elif stage == 3:
        arch(sp, 14, 28, -122, 15, 2.6, -35, back=True)
        arch(sp, 17, 28, -58, 15, 2.6, 35, back=True)
        arch(sp, 15, 28, -92, 18, 3.0, 50)
    elif stage == 4:
        arch(sp, 13, 28, -128, 18, 2.8, -40, back=True)
        arch(sp, 18, 28, -52, 18, 2.8, 40, back=True)
        arch(sp, 14, 28, -102, 21, 3.0, -35)
        arch(sp, 17, 28, -80, 22, 3.2, 45)
    else:
        arch(sp, 12, 28, -132, 19, 2.8, -40, back=True)
        arch(sp, 19, 28, -48, 19, 2.8, 40, back=True)
        arch(sp, 14, 28, -108, 24, 3.2, -35, back=True)
        arch(sp, 16, 28, -78, 24, 3.2, 40, back=True)
        arch(sp, 15, 28, -92, 25, 3.4, 45)
    return sp
