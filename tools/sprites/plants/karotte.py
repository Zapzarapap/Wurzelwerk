"""Karotte – Gewächshaus. Büschel aus fein gefiederten Blattwedeln; schon ab Stufe 1 ein
Rübenansatz, ab Stufe 2 deutlich orange Rübenköpfe, Stufe 5 zusätzlich eine halb herausgezogene
Karotte."""
REGION = "gewaechshaus"

import math

from pixel import Sprite, OUTLINE, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_gewaechshaus import greenhouse_ground, root_shoulder, eleaf, bez_pt, SOIL_Y

VARIANTS = {
    "orange": None,
    "gelb": {"gh_carrot": "gh_carrot_yellow"},
    "lila": {"gh_carrot": "gh_carrot_purple"},
}

LEAF = "gh_carrot_leaf"


def frond(sp, x0, y0, x1, y1, bend=0.0, ll=3.6, gap=2.0, start=0.3):
    """Heller, fein gefiederter Möhrenwedel: dünner heller Stiel als sanfter Bogen, im oberen
    Teil wechselständige schmale Fiederchen, die zur Spitze kürzer werden; ein Wedel = eine
    Silhouette mit gemeinsamer Outline."""
    ctrl = [(x0, y0), ((x0 + x1) / 2 + bend, (y0 + y1) / 2), (x1, y1)]
    samples = [bez_pt(ctrl, i / 120) for i in range(121)]
    arc = [0.0]
    for p, q in zip(samples, samples[1:]):
        arc.append(arc[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
    total = arc[-1]

    def at(sv):
        for i in range(1, len(arc)):
            if arc[i] >= sv:
                p, q = samples[i - 1], samples[i]
                d = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
                return samples[i], ((q[0] - p[0]) / d, (q[1] - p[1]) / d)
        p, q = samples[-2], samples[-1]
        d = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
        return q, ((q[0] - p[0]) / d, (q[1] - p[1]) / d)

    st = sp.layer("gh_stem", outline=False, shading=False)
    lay = sp.layer(LEAF, shading=False, outline=False)
    sv = total * start
    side = 1
    while sv < total - 1.0:
        (px, py), (tx, ty) = at(sv)
        f = (sv - total * start) / max(total * (1 - start), 1)
        Ln = ll * (1.0 - 0.45 * f)
        nx, ny = -ty, tx
        ang = math.radians(50)
        dx = tx * math.cos(ang) + nx * side * math.sin(ang)
        dy = ty * math.cos(ang) + ny * side * math.sin(ang)
        n_ = int(Ln + 0.5)
        for k in range(1, n_ + 1):
            qx, qy = math.floor(px + dx * k + 0.5), math.floor(py + dy * k + 0.5)
            right = dx > 0
            top = (HIGHLIGHT if k >= n_ else LIGHT) if not right else (LIGHT if k >= n_ else BASE)
            lay.px(qx, qy, top)
            if k < n_:   # Fiederchen 2 px dick: Unterseite dunkler
                lay.px(qx, qy + 1, SHADE if right else BASE)
        side = -side
        sv += gap
    (ex, ey), (tx, ty) = at(total)
    for k in range(-2, 2):
        lay.px(math.floor(ex + tx * k + 0.5), math.floor(ey + ty * k + 0.5), HIGHLIGHT if k >= 0 else LIGHT)
    sv = 0.0
    while sv <= total:
        (px, py), _ = at(sv)
        st.px(math.floor(px + 0.5), math.floor(py + 0.5), LIGHT if sv < total * start else BASE)
        sv += 0.4
    return lay


# Wedel je Stufe: (Ansatz x, Spitze x, Spitze y, Bogen, Fiederlänge) – hinten nach vorn
FRONDS = {
    1: [(15, 12, 22, -1, 2.2), (16, 20, 22, 1, 2.2)],
    2: [(14, 8, 17, -1.5, 2.8), (16, 16, 13, 0.0, 3.0), (17, 23, 17, 1.5, 2.8)],
    3: [(12, 5, 15, -2, 3.2), (13, 11, 8, -1, 3.3), (19, 21, 8, 1, 3.3), (20, 27, 15, 2, 3.2)],
    4: [(11, 3, 14, -2, 3.6), (12, 9, 5, -1, 3.6), (18, 22, 4, 1, 3.6), (19, 28, 13, 2, 3.6)],
    5: [(10, 2, 13, -2, 3.8), (11, 7, 4, -1, 3.8), (14, 13, 2, 0, 3.8)],
}

# Rübenköpfe in der Erde: (x, Breite, sichtbare Höhe)
SHOULDERS = {
    1: [(14, 3, 1)],
    2: [(11, 5, 3), (17, 4, 2)],
    3: [(10, 5, 3), (16, 5, 4), (21, 3, 2)],
    4: [(9, 5, 4), (15, 5, 4), (20, 4, 3)],
    5: [(6, 5, 4), (11, 5, 4), (16, 5, 3)],
}


def draw(stage: int) -> Sprite:
    sp = Sprite()
    greenhouse_ground(sp)
    for (x0, tx, ty, bend, pl) in FRONDS[stage]:
        frond(sp, x0, SOIL_Y - 1, tx, ty, bend=bend, ll=pl)
    for (x, w, h) in SHOULDERS.get(stage, []):
        root_shoulder(sp, "gh_carrot", x, SOIL_Y, w, h)
    if stage == 5:
        pulled_carrot(sp, 23, 19)
    return sp


def pulled_carrot(sp, x, y):
    """Halb herausgezogene Karotte, schräg aus der Erde ragend: dicker Kopf mit
    Krautbüschel oben bei (x,y), die Rübe wird nach unten schmaler und steckt mit der
    Spitze noch in der Erde (bei SOIL_Y)."""
    frond(sp, x + 1, y - 1, x + 6, y - 11, bend=1, ll=3.4, start=0.3)
    frond(sp, x, y - 1, x - 2, y - 9, bend=-0.5, ll=3.0, start=0.3)
    body = sp.layer("gh_carrot", shading=False)
    H = SOIL_Y - y + 1
    for j in range(H):
        t = j / max(H - 1, 1)
        cx = x + 1.5 - 3.0 * t          # neigt sich nach rechts oben
        w = 4 if t < 0.35 else (3 if t < 0.75 else 2)
        left = math.floor(cx - w / 2 + 0.5)
        for i in range(w):
            tone = LIGHT if i == 0 else (SHADE if i == w - 1 else BASE)
            body.px(left + i, y + j, tone)
        if j in (2, 5) and w >= 3:      # Querrillen
            body.px(left + w - 2, y + j, SHADE)
    body.px(math.floor(x + 1.5 - 2 + 0.5), y, HIGHLIGHT)
    return body
