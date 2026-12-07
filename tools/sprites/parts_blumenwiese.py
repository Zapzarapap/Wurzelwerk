"""Bauteile für die Blumenwiese (Stil „Cozy Chunky“, STYLE2.md).

Alles mit festen Tönen (Cell-Shading), Licht oben links, dunkle farbige Outline je Ebene.
Blüten: `bloom` (Strahlen-/Lappenblüten), `stamp` (handgezeichnete Köpfe), `ball` (Pompon).
Blätter: `blade` (Lanzett-/Spatelblatt mit heller Spitze), `thin`/`stem2` (Stängel).
"""
import math

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT, OUTLINE

LEAF = "bw_leaf"
STEM = "bw_stem"


# --- Geometrie -------------------------------------------------------------------
def bezier(ctrl, n=80):
    out = []
    for i in range(n + 1):
        t = i / n
        p = list(ctrl)
        while len(p) > 1:
            p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(p, p[1:])]
        out.append(p[0])
    return out


def _arc(path):
    seg = [0.0]
    for a_, b_ in zip(path, path[1:]):
        seg.append(seg[-1] + math.hypot(b_[0] - a_[0], b_[1] - a_[1]))
    return seg


def path_px(pts, n=80):
    """Pixelpfad (ohne Doppelte) einer Bezierkurve."""
    out, prev = [], None
    for (x, y) in bezier(pts, n):
        p = (math.floor(x + 0.5), math.floor(y + 0.5))
        if p != prev:
            out.append(p)
            prev = p
    return out


# --- Boden -----------------------------------------------------------------------
def meadow_ground(sp, cx=15.5, w=7):
    """Flacher, ruhiger Wiesenfuß im neuen Gras-Ton. Geometrie wie bisher
    (Ellipse um y = 30.2), nur flacher; ein paar helle Halmspitzen, keine Körnung."""
    g = sp.layer("bw_grass")
    g.ellipse(cx, 30.2, w, 1.55)
    t = sp.layer("bw_grass", outline=False, shading=False)
    for dx in (-w + 2.5, -0.5, w - 3.5):
        p = (round(cx + dx), 29)
        if p in g.pixels:
            t.px(p[0], p[1], HIGHLIGHT)
            if (p[0] - 1, 29) in g.pixels:
                t.px(p[0] - 1, 29, LIGHT)
    return g


# --- Stängel ---------------------------------------------------------------------
def thin(sp, pts, ramp=STEM, tone=BASE, n=60):
    """Dünner Stängel, 1 px, ohne Outline (Linie in mittlerem Grün)."""
    s = sp.layer(ramp, outline=False, shading=False)
    for p in path_px(pts, n):
        s.px(p[0], p[1], tone)
    return s


def stem2(sp, pts, ramp=STEM, n=60):
    """Kräftiger Stängel, 2 px breit: links hell, rechts Schatten, ohne Outline."""
    s = sp.layer(ramp, outline=False, shading=False)
    for (x, y) in path_px(pts, n):
        s.px(x + 1, y, SHADE)
    for (x, y) in path_px(pts, n):
        s.px(x, y, LIGHT if False else BASE)
    return s


# --- Blätter ---------------------------------------------------------------------
def blade(sp, ramp, ctrl, W, base_w=0.25, power=0.8, rib=True, veins=0, tip=1.0, lit_side=None,
          tip_light=False, scallop=0.0, outline=True):
    """Lanzett-/Spatelblatt entlang einer Bezierkurve. Lichtseite (oben links) = LIGHT,
    andere Seite BASE, helle Spitze, dunkle Mittelrippe. W = halbe Breite."""
    lay = sp.layer(ramp, outline=outline, shading=False)
    path = bezier(ctrl, 160)
    seg = _arc(path)
    L = seg[-1]

    def width(t):
        core = math.sin(math.pi * min(1.0, t ** 0.85)) ** power
        return W * max(base_w * (1 - t) ** 2 if t < 0.3 else 0.0, core)

    xs = [p[0] for p in path]
    ys = [p[1] for p in path]
    x0, x1 = int(min(xs) - W - 2), int(max(xs) + W + 2)
    y0, y1 = int(min(ys) - W - 2), int(max(ys) + W + 2)
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            px, py = x + 0.5, y + 0.5
            best, bi = 1e9, 0
            for i in range(0, len(path), 2):
                d = (path[i][0] - px) ** 2 + (path[i][1] - py) ** 2
                if d < best:
                    best, bi = d, i
            t = seg[bi] / L
            if t > tip:
                continue
            j, k = min(bi + 2, len(path) - 1), max(bi - 2, 0)
            tx, ty = path[j][0] - path[k][0], path[j][1] - path[k][1]
            n = math.hypot(tx, ty) or 1
            tx, ty = tx / n, ty / n
            side = (px - path[bi][0]) * (-ty) + (py - path[bi][1]) * tx
            along = (px - path[bi][0]) * tx + (py - path[bi][1]) * ty
            if bi >= len(path) - 2 and along > 0.3:
                continue
            if bi == 0 and along < -0.3:
                continue
            w = width(t)
            if scallop and w > 1.2:
                w *= 1.0 if int(seg[bi] / scallop) % 2 == 0 else 0.72
            if abs(side) > w + 0.05:
                continue
            nx, ny = -ty, tx
            lit = (side * (nx + ny)) < 0 if lit_side is None else (side * lit_side > 0)
            tone = LIGHT if lit else BASE
            if tip_light and t > 0.78 and (lit or w < 1.2):
                tone = HIGHLIGHT
            if veins and w >= 2.0 and 0.12 < t < 0.92:
                for vk in range(1, veins + 1):
                    if abs(abs(side) - w * vk / (veins + 1)) < 0.35:
                        tone = HIGHLIGHT if lit else LIGHT
            lay.px(x, y, tone)
    if rib and W >= 1.9:
        for i in range(int(len(path) * 0.05), int(len(path) * 0.80)):
            p = (math.floor(path[i][0]), math.floor(path[i][1]))
            if p in lay.pixels:
                lay.px(*p, HIGHLIGHT)
    return lay


LIFT = 0.9  # Stil „Elegant“: Blätter richten sich etwas mehr auf (weniger flach am Boden)


def leaf_at(sp, ramp, bx, by, ang, L, W, bend=0.0, lift=None, **kw):
    """Blatt, das bei (bx,by) ansetzt und in Richtung ang (Grad, 0=rechts, -90=oben) zeigt."""
    lf = LIFT if lift is None else lift
    d = ((ang + 90 + 180) % 360) - 180
    ang = -90 + d * lf
    a = math.radians(ang)
    ex, ey = bx + math.cos(a) * L, by + math.sin(a) * L
    nx, ny = -math.sin(a), math.cos(a)
    mx, my = (bx + ex) / 2 + nx * bend, (by + ey) / 2 + ny * bend
    return blade(sp, ramp, [(bx, by), (mx, my), (ex, ey)], W, **kw)


def grass_tuft(sp, ramp, bx, by, spec, **kw):
    """Büschel aus Blättern. spec: Liste (dx, ang, L, W[, bend])."""
    for s in spec:
        dx, ang, L, W = s[:4]
        bend = s[4] if len(s) > 4 else 0.0
        leaf_at(sp, ramp, bx + dx, by, ang, L, W, bend=bend, **kw)


# --- Handgezeichnete Pixel-Stempel -----------------------------------------------
STAMP_TONES = {"o": OUTLINE, "s": SHADE, "b": BASE, "l": LIGHT, "h": HIGHLIGHT}


def stamp(sp, x, y, art, ramp, extra=None, outline=True, flip=False, out_ramp=None):
    """Kleines Motiv pixelgenau setzen (Mitte auf (x, y)).
    o/s/b/l/h = Ton der Hauptrampe, '.' = leer, extra = {zeichen: (rampe, ton)}."""
    extra = extra or {}
    h, w = len(art), max(len(r) for r in art)
    x0, y0 = int(round(x - w / 2)), int(round(y - h / 2))
    sil = sp.layer(out_ramp or ramp, outline=outline, shading=False)
    layers = {}
    for j, row in enumerate(art):
        for i, ch in enumerate(row):
            if ch in ". ":
                continue
            px = x0 + ((w - 1 - i) if flip else i)
            py = y0 + j
            if ch in STAMP_TONES:
                if out_ramp and out_ramp != ramp:
                    sil.px(px, py, BASE)
                    layers.setdefault(ramp, sp.layer(ramp, outline=False, shading=False)).px(px, py, STAMP_TONES[ch])
                else:
                    sil.px(px, py, STAMP_TONES[ch])
            elif ch in extra:
                r, t = extra[ch]
                sil.px(px, py, BASE)
                layers.setdefault(r, sp.layer(r, outline=False, shading=False)).px(px, py, t)
    return sil


# --- Rundblüten -------------------------------------------------------------------
def _tone_dir(lit):
    return LIGHT if lit > 0.3 else (SHADE if lit < -0.35 else BASE)


def bloom(sp, ramp, x, y, R, n, rot=0.0, ysc=1.0, depth=0.3, ctr=None, rc=0.0, valley=True,
          rim=True, outline=True, ctr_outline=True, shade_t=-0.6):
    """Lappen-/Strahlenblüte: n runde Blütenblätter, jedes als Fläche in einem festen Ton
    (Licht oben links), dunkle Tallinie dazwischen, heller Rand oben links.
    ctr = (Rampe, Radius) für die Blütenmitte."""
    lay = sp.layer(ramp, outline=outline, shading=False)
    step = 2 * math.pi / n
    Ri = int(R) + 2
    for py in range(int(y - Ri), int(y + Ri) + 1):
        for px in range(int(x - Ri), int(x + Ri) + 1):
            dx, dy = px + 0.5 - x, (py + 0.5 - y) / ysc
            d = math.hypot(dx, dy)
            th = math.atan2(dy, dx)
            ph = ((th - rot) / step) % 1.0
            lobe = 0.5 + 0.5 * math.cos(2 * math.pi * ph)   # 1 = Blattmitte, 0 = Tal
            rad = R * (1 - depth * (1 - lobe) ** 0.9)
            if d > rad:
                continue
            sl = -(dx + dy) / max(d, 0.01) * min(1.0, d / R * 1.15)
            tone = LIGHT if sl > 0.32 else (SHADE if sl < shade_t else BASE)
            if sl > 0.8 and d > R * 0.55:
                tone = HIGHLIGHT
            if valley and R >= 4 and lobe < 0.1 and d > rc + 1.5 and tone > SHADE:
                tone = tone - 1
            lay.px(px, py, max(SHADE, tone))
    if ctr:
        cr, rr = ctr
        c = sp.layer(cr, outline=ctr_outline, shading=False)
        for py in range(int(y - rr - 2), int(y + rr + 3)):
            for px in range(int(x - rr - 2), int(x + rr + 3)):
                dx, dy = px + 0.5 - x, (py + 0.5 - y) / ysc
                d = math.hypot(dx, dy)
                if d <= rr:
                    lit = -(dx + dy) / max(d, 0.01)
                    c.px(px, py, LIGHT if (lit > 0.35) else (SHADE if lit < -0.45 else BASE))
        if rr >= 1.5:
            hp = (int(math.floor(x - rr * 0.45)), int(math.floor(y - rr * 0.45)))
            if hp in c.pixels:
                c.px(hp[0], hp[1], HIGHLIGHT)
    return lay


def ball(sp, ramp, x, y, r):
    """Pompon/Kugelblüte (Dahlie): Kugel aus versetzten Schuppenreihen (Ziegelmuster aus
    dunkleren Fugenpunkten), Licht oben links, Schatten unten rechts."""
    lay = sp.layer(ramp, shading=False)
    ri = int(r) + 2
    for py in range(int(y - ri), int(y + ri) + 1):
        for px in range(int(x - ri), int(x + ri) + 1):
            dx, dy = px + 0.5 - x, py + 0.5 - y
            d = math.hypot(dx, dy)
            if d > r:
                continue
            lit = -(dx + dy) / max(d, 0.01) * min(1.0, d / r * 1.3)
            tone = LIGHT if lit > 0.32 else (SHADE if lit < -0.62 else BASE)
            if lit > 0.78 and d > r * 0.35:
                tone = HIGHLIGHT
            if d < r - 0.7 and r >= 3.5 and py % 3 == 0 and (px + ((py // 3) % 2) * 2) % 4 < 2 and tone > SHADE:
                tone = SHADE if tone <= BASE else BASE
            lay.px(px, py, tone)
    return lay


def petals(sp, ramp, x, y, R, n, w, r0=0.0, rot=0.0, ysc=1.0, tip=1.0):
    """Blütenkranz aus n einzeln umrandeten, spitz zulaufenden Blütenblättern (Sonnenblume,
    Kornblume, Ringelblume). Reihenfolge: Schattenseite zuerst, Lichtseite oben drauf.
    R = Außenradius, w = halbe Blattbreite, r0 = Innenradius (Ansatz)."""
    order = []
    for k in range(n):
        ang = rot + k * 2 * math.pi / n
        lit = -(math.cos(ang) + math.sin(ang) * ysc) / math.sqrt(2)
        order.append((lit, ang))
    order.sort()
    for lit, ang in order:
        lay = sp.layer(ramp, shading=True)
        ca, sa = math.cos(ang), math.sin(ang * 1.0)
        L = R - r0
        for py in range(int(y - R - 2), int(y + R + 3)):
            for px in range(int(x - R - 2), int(x + R + 3)):
                dx, dy = px + 0.5 - x, (py + 0.5 - y) / ysc
                u = dx * ca + dy * sa
                v = -dx * sa + dy * ca
                t = (u - r0) / L
                if t < 0 or t > 1.0:
                    continue
                ww = w * (0.55 + 0.45 * math.sin(math.pi * min(1.0, t * 0.9 + 0.1))) * (1 - 0.55 * max(0, t - 0.55) / 0.45 * tip)
                if abs(v) <= ww:
                    base = LIGHT if lit > 0.2 else (SHADE if lit < -0.55 else BASE)
                    lay.px(px, py, ("a", base))


def petal_blob(sp, ramp, cx, cy, rx, ry, tip=0.5, tilt=0.0, light=LIGHT, dark=BASE, hl=True, flip=False):
    """Kelchblatt (Tulpe, Lilie-Knospe, Rose): Ellipse mit spitzem Oberende, links hell, rechts
    dunkler (Auto-Schattierung der Ebene setzt Licht oben links / Schatten unten rechts)."""
    lay = sp.layer(ramp)
    pts = []
    for py in range(int(cy - ry - 2), int(cy + ry + 3)):
        for px in range(int(cx - rx - 3), int(cx + rx + 4)):
            v = (py + 0.5 - cy) / ry
            if abs(v) > 1:
                continue
            vv = -v if flip else v
            hw = rx * math.sqrt(max(0.0, 1 - v * v)) * (1 - tip * ((1 - vv) / 2) ** 1.6)
            c = cx + tilt * (-v) * 0.5
            u = px + 0.5 - c
            if abs(u) <= hw + 0.01:
                pts.append((px, py, u, hw))
    for (px, py, u, hw) in pts:
        t = light if u < hw * 0.1 else dark
        lay.px(px, py, ("a", t))
    if hl and pts:
        top = min(pts, key=lambda p: (p[1], abs(p[2] + 0.5)))
        q = (int(top[0]), int(top[1]) + 1)
        h = sp.layer(ramp, outline=False, shading=False)
        h.px(int(cx - rx * 0.45), int(cy - ry * 0.35), HIGHLIGHT)
    return lay


def rose_head(sp, ramp, x, y, r):
    """Rosenblüte von vorn: Kugel mit spiralig eingerollten Blütenblättern (Cell-Shading)."""
    lay = sp.layer(ramp, shading=False)
    ry = r * 0.92
    inside = set()
    for py in range(int(y - ry - 2), int(y + ry + 3)):
        for px in range(int(x - r - 2), int(x + r + 3)):
            dx, dy = (px + 0.5 - x) / r, (py + 0.5 - y) / ry
            d = math.hypot(dx, dy)
            if d > 1.0:
                continue
            inside.add((px, py))
            sl = -(dx + dy) / max(d, 0.01) * min(1.0, d * 1.2)
            lay.px(px, py, LIGHT if sl > 0.38 else (SHADE if sl < -0.72 else BASE))
    sw = sp.layer(ramp, outline=False, shading=False)
    for (f, ox, oy, a0, a1) in ((0.72, 0.10, 0.12, 0.4, 5.6), (0.42, -0.10, -0.02, 3.2, 8.6)):
        cx, cy = x + ox * r, y + oy * r
        steps = int(2 * math.pi * f * r * 1.6)
        for i in range(steps + 1):
            a = a0 + (a1 - a0) * i / max(steps, 1)
            p = (math.floor(cx + math.cos(a) * f * r), math.floor(cy + math.sin(a) * f * ry))
            if p in inside:
                cur = lay.pixels.get(p, BASE)
                sw.px(p[0], p[1], SHADE if cur >= BASE else OUTLINE)
    if r >= 3.2:
        hp = (int(math.floor(x - r * 0.5)), int(math.floor(y - ry * 0.55)))
        if hp in inside:
            sw.px(hp[0], hp[1], HIGHLIGHT)
    return lay


def bud(sp, x, y, ramp, calyx="bw_leaf", blue_extra=True):
    """Kleine geschlossene Knospe (3x4) mit grünem Kelch und farbiger Spitze."""
    c = sp.layer(calyx, shading=False)
    xi, yi = int(x), int(y)
    for (dx, dy, t) in ((-1, 1, LIGHT), (0, 1, BASE), (1, 1, SHADE), (0, 2, SHADE)):
        c.px(xi + dx, yi + dy, t)
    b = sp.layer(ramp, shading=False)
    for (dx, dy, t) in ((0, -1, LIGHT), (-1, 0, LIGHT), (0, 0, BASE), (1, 0, SHADE)):
        b.px(xi + dx, yi + dy, t)
    return b


# --- Stil „Elegant“: saubere, glatte Blüten ---------------------------------------
def soft_ring(sp, ramp, x, y, R, n, depth=0.16, rot=0.0, ysc=1.0, valley=0.0, outline=True,
              hl=True, tone_shift=0):
    """Glatter Blütenkranz: weich gerundete Silhouette (n flache Lappen), nur drei große
    Tonflächen (Licht oben links, Basis, Schatten unten rechts), kein Rauschen. valley > 0
    setzt dünne dunkle Blattfugen ab Radius valley*R bis zum Rand."""
    lay = sp.layer(ramp, outline=outline, shading=False)
    step = 2 * math.pi / n
    Ri = int(R) + 2
    fixed = {}
    for py in range(int(y - Ri), int(y + Ri) + 1):
        for px in range(int(x - Ri), int(x + Ri) + 1):
            dx, dy = px + 0.5 - x, (py + 0.5 - y) / ysc
            d = math.hypot(dx, dy)
            th = math.atan2(dy, dx)
            ph = ((th - rot) / step) % 1.0
            lobe = 0.5 + 0.5 * math.cos(2 * math.pi * ph)
            rad = R * (1 - depth * (1 - lobe) ** 1.5)
            if d > rad:
                continue
            s = -(dx + dy) * 0.7071 / R
            tone = LIGHT if s > 0.18 else (SHADE if s < -0.52 else BASE)
            if hl and s > 0.62 and d > R - 1.7:
                tone = HIGHLIGHT
            if valley and lobe < 0.07 and d > valley * R:
                tone = max(SHADE, tone - 1) if tone > SHADE else SHADE
            tone = max(SHADE, min(HIGHLIGHT, tone + tone_shift))
            fixed[(px, py)] = tone
    for p, t in fixed.items():
        lay.px(p[0], p[1], t)
    return lay


def dot(sp, ramp, x, y, r, outline=False):
    """Kleine runde Blütenmitte mit Licht oben links."""
    c = sp.layer(ramp, outline=outline, shading=False)
    for py in range(int(y - r - 2), int(y + r + 3)):
        for px in range(int(x - r - 2), int(x + r + 3)):
            dx, dy = px + 0.5 - x, py + 0.5 - y
            d = math.hypot(dx, dy)
            if d <= r:
                s = -(dx + dy)
                c.px(px, py, LIGHT if s > 0.6 else (SHADE if s < -0.9 else BASE))
    return c


def two_ring_flower(sp, ramp, x, y, R, n=8, n2=6, depth=0.2, ctr=None, ctr_r=1.2, inner=0.6,
                    rot=None, ysc=1.0, spokes=True, hl=True, rim=False):
    """Blüte aus zwei klar getrennten Blütenblatt-Kränzen: weich gelappter äußerer Kranz
    (Lichthälfte oben links, Basis, schmale Schattenkante), darin ein heller innerer Kranz,
    der von einer dünnen Schattenlinie umgeben ist; dünne Fugen trennen die äußeren Blätter."""
    if rot is None:
        rot = math.pi / n  # Fugen auf den Achsen -> flache, runde Silhouette
    lay = sp.layer(ramp, outline=True, shading=False)
    step = 2 * math.pi / n
    step2 = 2 * math.pi / n2
    ir = R * inner
    ix, iy = x - 0.3, y - 0.3
    Ri = int(R) + 2
    cells = {}
    for py in range(int(y - Ri), int(y + Ri) + 1):
        for px in range(int(x - Ri), int(x + Ri) + 1):
            dx, dy = px + 0.5 - x, (py + 0.5 - y) / ysc
            d = math.hypot(dx, dy)
            th = math.atan2(dy, dx)
            lobe = 0.5 + 0.5 * math.cos(((th - rot) / step) * 2 * math.pi)
            rad = R * (1 - depth * (1 - lobe) ** 1.5)
            if d > rad:
                continue
            s_ = -(dx + dy) * 0.7071 / R
            tone = LIGHT if s_ > 0.38 else (SHADE if s_ < -0.5 else BASE)
            if rim:
                tone = LIGHT if s_ > 0.55 else (SHADE if s_ < -0.35 else BASE)
            if spokes and R >= 3.8 and d > ir + 1.2 and lobe < 0.12:
                tone = SHADE if tone != LIGHT else BASE
            # innerer Kranz
            jx, jy = px + 0.5 - ix, (py + 0.5 - iy) / ysc
            dj = math.hypot(jx, jy)
            lobe2 = 0.5 + 0.5 * math.cos(((math.atan2(jy, jx) - rot - step / 2) / step2) * 2 * math.pi)
            r2 = ir * (1 - (depth + 0.1) * (1 - lobe2) ** 1.5)
            if dj <= r2:
                s2 = -(jx + jy) * 0.7071 / ir
                if rim:
                    tone = HIGHLIGHT if s2 > 0.55 else (LIGHT if s2 > -0.1 else BASE)
                else:
                    tone = HIGHLIGHT if s2 > 0.3 else (LIGHT if s2 > -0.45 else BASE)
            elif dj <= r2 + (1.25 if rim else 1.0):
                tone = SHADE
            elif rim and d > rad - 1.3 and s_ > 0.3:
                tone = HIGHLIGHT   # Lichtkante des äußeren Kranzes
            cells[(px, py)] = tone
    for p_, t in cells.items():
        lay.px(p_[0], p_[1], t)
    if ctr:
        dot(sp, ctr, ix, iy, ctr_r)
    return lay
