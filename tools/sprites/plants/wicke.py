"""Duftwicke – Blumenwiese. Rankende Pflanze an einem kleinen Holzstab mit Querlatte:
Stängel winden sich am Stab hoch, gefiederte Blattpaare, feine eingerollte Ranken,
Schmetterlingsblüten (großes rundes Fahnenblatt, kleines Schiffchen) in Büscheln
an kurzen Stielen."""
REGION = "blumenwiese"

import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_blumenwiese import meadow_ground, thin, leaf_at, stamp


def stalk(sp, x0, y0, x1, y1, bend=0.0, tone=BASE, ramp="bw_stem"):
    thin(sp, [(x0, y0), ((x0 + x1) / 2 + bend, (y0 + y1) / 2), (x1, y1)], ramp=ramp, tone=tone)


VARIANTS = {
    "rosa": {"bw_red": "bw_pink"},
    "lila": {"bw_red": "bw_purple"},
    "weiss": {"bw_red": "bw_white"},
    "rot": None,
}

BY = 29
PX = 15  # Stab (2 px breit: PX, PX+1)

# Schmetterlingsblüte schräg von der Seite: rundes Fahnenblatt oben, Schiffchen unten (k)
FLOWER = {
    "L": [".lhb.",
          "lhhbs",
          "lhbbs",
          ".kbs.",
          "..s.."],
    "M": [".hb.",
          "lhbs",
          "lhbs",
          ".ks."],
    "S": ["lhb",
          "lbs",
          ".k."],
}
KX = {"k": ("bw_red", HIGHLIGHT)}


def stake_x(stick, y, top):
    """x-Position eines Stabs (unten xb, oben xt) auf Höhe y."""
    xb, xt = stick
    t = (BY - y) / max(1, BY - top)
    return xb + (xt - xb) * t


def stakes(sp, sticks, top):
    """Rankhilfe: ein bis zwei schräge Holzstäbe (Wigwam), oben zusammengebunden."""
    for stick in sticks:
        s = sp.layer("bw_wood")
        for y in range(top, BY + 1):
            x = math.floor(stake_x(stick, y, top) + 0.5)
            s.px(x, y)
            if y > top:
                s.px(x + 1, y)
        hl = sp.layer("bw_wood", outline=False, shading=False)
        for y in range(top + 2, BY, 3):
            hl.px(math.floor(stake_x(stick, y, top) + 0.5), y, LIGHT)
    if len(sticks) > 1:  # Bindung oben
        b = sp.layer("bw_white", outline=False, shading=False)
        x = math.floor(stake_x(sticks[0], top + 2, top) + 0.5)
        b.px(x, top + 2, BASE)
        b.px(x + 1, top + 2, SHADE)


VINES = []


def vine(sp, stick, y1, amp=2.0, phase=0.0, period=7.0):
    """Windender Stängel um einen Stab (Sinus), bis Höhe y1."""
    VINES.append((stick, y1, amp, phase, period))


def vines(sp, top, front):
    """Hintere Windungen dunkel hinter dem Holz, vordere hell davor."""
    lay = sp.layer("bw_stem", outline=False, shading=False)
    for (stick, y1, amp, phase, period) in VINES:
        for i in range(int((BY - y1) * 3) + 1):
            y = BY - i / 3
            th = (BY - y) / period * 2 * math.pi + phase
            if (math.cos(th) > 0) != front:
                continue
            x = stake_x(stick, y, top) + 0.5 + amp * math.sin(th)
            lay.px(math.floor(x + 0.5), math.floor(y + 0.5), BASE if front else SHADE)


def leaflets(sp, x, y, ang, s=1.0):
    """Blattpaar der Wicke: zwei ovale Fiederblättchen an kurzem Stiel, dazu eine Ranke."""
    a = math.radians(ang)
    ex, ey = x + math.cos(a) * 2 * s, y + math.sin(a) * 2 * s
    stalk(sp, x, y, ex, ey, tone=BASE)
    for d in (-42, 42):
        leaf_at(sp, "bw_leaf", ex, ey, ang + d, 6.0 * s, 1.9 * s, power=0.8, base_w=0.3, rib=True, lift=1.0, tip_light=True)


def tendril(sp, x, y, side=1, n=1):
    """Feine, am Ende eingerollte Ranke."""
    t = sp.layer("bw_stem", outline=False, shading=False)
    pts = [(0, 0), (1, -1), (2, -1), (3, -2), (3, -3), (2, -3)] if n else [(0, 0), (1, -1), (2, -2), (2, -3), (1, -3)]
    for (dx, dy) in pts:
        t.px(round(x) + dx * side, round(y) + dy, LIGHT)


def cluster(sp, x, y, side, sizes):
    """Blütenbüschel: Stiel nach außen/oben, Blüten daran versetzt."""
    ex, ey = x + side * 4, y - 3
    stalk(sp, x, y, ex, ey, bend=-side * 0.6, tone=BASE)
    for i, size in enumerate(sizes):
        fx = ex + side * (1.5 + i * 1.5)
        fy = ey - 1 + i * 4
        stamp(sp, fx, fy, FLOWER[size], "bw_red", KX, flip=side < 0)


def frame(sp, sticks, top):
    vines(sp, top, front=False)
    stakes(sp, sticks, top)
    vines(sp, top, front=True)


def crossbar(sp, y, x0, x1):
    """Dünne Querlatte oben am Stab (1 px, helles Holz), kleine Bindung in der Mitte."""
    b = sp.layer("bw_wood", shading=False)
    for x in range(x0, x1 + 1):
        b.px(x, y, LIGHT if x < (x0 + x1) // 2 else BASE)
    t = sp.layer("bw_white", outline=False, shading=False)
    t.px(PX, y, BASE)
    t.px(PX + 1, y, SHADE)


def hang(sp, x, y, n=2):
    """Frei hängende Ranke von der Querlatte (luftig, 1 px)."""
    t = sp.layer("bw_stem", outline=False, shading=False)
    for i in range(n):
        t.px(x + (1 if i in (1, 2) else 0), y + i, LIGHT if i == 0 else BASE)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    VINES.clear()
    meadow_ground(sp, w=8 if stage >= 4 else (8 if stage == 3 else 7))
    st = [(PX, PX)]
    if stage == 1:
        vine(sp, st[0], 23, amp=1.4)
        frame(sp, st, 18)
        leaflets(sp, 15, 27, -155, 0.9)
        leaflets(sp, 16, 25, -30, 0.85)
        cluster(sp, 16, 23, 1, ["S"])
    elif stage == 2:
        vine(sp, st[0], 17, amp=2.0)
        frame(sp, st, 11)
        leaflets(sp, 15, 27, -160, 1.0)
        leaflets(sp, 16, 24, -25, 1.0)
        cluster(sp, 16, 19, 1, ["M"])
        cluster(sp, 15, 23, -1, ["S"])
    elif stage == 3:
        vine(sp, st[0], 11, amp=2.0)
        frame(sp, st, 7)
        leaflets(sp, 15, 27, -162, 1.05)
        leaflets(sp, 16, 23, -22, 1.0)
        tendril(sp, 12, 11, -1)
        cluster(sp, 16, 18, 1, ["L"])
        cluster(sp, 15, 14, -1, ["M", "S"])
    elif stage == 4:
        vine(sp, st[0], 7, amp=2.2)
        frame(sp, st, 3)
        crossbar(sp, 7, 9, 22)
        leaflets(sp, 15, 27, -165, 1.1)
        leaflets(sp, 16, 22, -20, 1.0)
        leaflets(sp, 15, 17, -155, 0.9)
        tendril(sp, 10, 8, -1)
        tendril(sp, 22, 9, 1, 0)
        cluster(sp, 16, 12, 1, ["L", "M"])
        cluster(sp, 15, 18, -1, ["M", "S"])
    else:
        vine(sp, st[0], 4, amp=2.4)
        vine(sp, st[0], 14, amp=2.0, phase=3.2)
        frame(sp, st, 1)
        crossbar(sp, 6, 6, 25)
        hang(sp, 6, 7, 3)
        hang(sp, 25, 7, 2)
        leaflets(sp, 15, 27, -168, 1.15)
        leaflets(sp, 16, 23, -16, 1.05)
        leaflets(sp, 15, 18, -150, 0.95)
        tendril(sp, 12, 5, -1)
        tendril(sp, 20, 5, 1, 0)
        cluster(sp, 16, 10, 1, ["L", "M"])
        cluster(sp, 15, 13, -1, ["L", "S"])
        cluster(sp, 16, 21, 1, ["M"])
    return sp
