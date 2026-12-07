"""Bauteile für Waldpflanzen."""
import math

from pixel import Sprite, Layer, OUTLINE, SHADE, BASE, LIGHT, HIGHLIGHT, HOLE
from parts import dome, leaf_frame

GROUND = 28


def forest_ground(sp, w=8):
    """Flaches, ruhiges Moospolster als Fuß (footBlend der App kaschiert ihn).
    Neuer Moos-Farbton, kaum Textur: nur ein paar helle Halmspitzen."""
    g = sp.layer("wa_moos")
    g.ellipse(15.5, 30.2, w, 1.5)
    t = sp.layer("wa_moos", outline=False, shading=False)
    for dx in (-w + 3, -1, w - 4):
        if (round(15.5 + dx), 29) in g.pixels:
            t.px(round(15.5 + dx), 29, HIGHLIGHT)
    return g


def bulb_stem(sp, ramp, cx, y0, y1, hw_top, hw_max, hw_foot, t_max=0.7, lean=0.0):
    """Bauchiger Stiel (Steinpilz): oben schmaler, unten dick, am Fuß wieder etwas schmaler."""
    lay = sp.layer(ramp)
    y0, y1 = round(y0), round(y1)
    H = max(y1 - y0, 1)
    for y in range(y0, y1 + 1):
        t = (y - y0) / H
        if t <= t_max:
            hw = hw_top + (hw_max - hw_top) * math.sin(t / t_max * math.pi / 2)
        else:
            hw = hw_max + (hw_foot - hw_max) * ((t - t_max) / (1 - t_max)) ** 1.4
        c = cx + lean * t
        for x in range(math.floor(c - hw - 1), math.ceil(c + hw) + 2):
            if abs(x + 0.5 - c) <= hw:
                lay.px(x, y)
    return lay


def oval_leaf(sp, ramp, bx, by, ang, L, W):
    """Kleines ovales Blatt (Heidelbeere)."""
    a = math.radians(ang)
    lay = sp.layer(ramp)
    r = int(L + W + 2)
    pts = []
    for y in range(int(by - r), int(by + r) + 1):
        for x in range(int(bx - r), int(bx + r) + 1):
            u, v = leaf_frame(bx, by, a, x + 0.5, y + 0.5)
            if 0 <= u <= L and abs(v) <= W * math.sin(math.pi * (u / L) ** 0.8) + 0.05:
                pts.append((x, y))
    if not pts:
        return lay
    mean = sum(x + y for x, y in pts) / len(pts)
    for (x, y) in pts:
        lay.px(x, y, ("a", LIGHT if x + y < mean - 0.5 else BASE))
    return lay


def ivy_leaf(sp, bx, by, ang, L, ramp="wa_ivy", veins=True):
    """Efeublatt (elegant): große Spitzform mit zwei kleinen Seitenlappen, Mittelrippe,
    zwei Tonhälften. Seitenlappen zuerst, damit die Hauptspitze die Rippe behält."""
    lay = sp.layer(ramp, shading=False)
    if L >= 5:
        for off in (-58, 58):
            elegant_leaf(sp, ramp, bx, by, ang + off, L * 0.62, L * 0.2, p=0.8, q=0.8,
                         rib=False, tip=False, lay=lay, dark_edge=False)
    elegant_leaf(sp, ramp, bx, by, ang, L, L * 0.34, p=0.62, q=0.75, lay=lay, rib=veins)
    return lay


def spiral_pts(x, y, heading_deg, curl_r, turn=2.3 * math.pi, direction=1, shrink=0.8):
    """Punkte einer eingerollten Spitze (Farn). Startet bei (x,y) in Richtung heading."""
    pts = [(x, y)]
    h = math.radians(heading_deg)
    total = 0.0
    ds = 0.4
    S = curl_r * turn * 0.55
    s = 0.0
    while total < turn and len(pts) < 200:
        k = 1.0 / (curl_r * max(0.2, 1 - shrink * s / S))
        h += direction * k * ds
        total += k * ds
        x += math.cos(h) * ds
        y += math.sin(h) * ds
        s += ds
        pts.append((x, y))
    return pts


def bezier(ctrl, n=80):
    out = []
    for i in range(n + 1):
        t = i / n
        p = list(ctrl)
        while len(p) > 1:
            p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(p, p[1:])]
        out.append(p[0])
    return out


def frond(sp, ramp, ctrl, W, curl_r=0.0, direction=1, bare=0.16):
    """Farnwedel als schmale, gebogene Klinge mit leicht gezacktem Rand, dunkler Mittelrippe
    und Fieder-Strichen. curl_r > 0: Spitze ist noch eingerollt."""
    lay = sp.layer(ramp)
    path = bezier(ctrl, 160)
    seglen = [0.0]
    for a_, b_ in zip(path, path[1:]):
        seglen.append(seglen[-1] + math.hypot(b_[0] - a_[0], b_[1] - a_[1]))
    Ltot = seglen[-1]
    curl = []
    if curl_r > 0:
        dx, dy = path[-1][0] - path[-2][0], path[-1][1] - path[-2][1]
        curl = spiral_pts(path[-1][0], path[-1][1], math.degrees(math.atan2(dy, dx)), curl_r,
                          turn=1.9 * math.pi, direction=direction, shrink=0.7)
    pix = {}
    for i in range(len(path)):
        s_ = seglen[i]
        x0, y0 = path[i]
        j, k = min(i + 1, len(path) - 1), max(i - 1, 0)
        tx, ty = path[j][0] - path[k][0], path[j][1] - path[k][1]
        n = math.hypot(tx, ty) or 1
        tx, ty = tx / n, ty / n
        nx, ny = -ty, tx
        rel = (s_ / Ltot - bare) / (1 - bare)
        w = 0.0
        if rel > 0:
            span = 0.62 if curl_r > 0 else 0.97
            w = W * math.sin(math.pi * min(1.0, rel * span + 0.02)) ** 0.8
        weff = w * (1.0 if int(s_ / 1.8) % 2 == 0 else 0.7)
        pix[(round(x0), round(y0))] = SHADE
        tick = (s_ % 2.4) < 0.7
        d = 0.5
        while d <= weff + 0.01:
            for sg in (-1, 1):
                p = (round(x0 + nx * d * sg), round(y0 + ny * d * sg))
                lit = (nx + ny) * sg < 0
                if p not in pix:
                    t = ("a", LIGHT if lit else BASE)
                    if tick and 0.9 <= d <= weff - 0.3 and w >= 1.6:
                        t = SHADE if not lit else BASE
                    pix[p] = t
            d += 0.5
    for (x, y) in curl:
        pix.setdefault((round(x), round(y)), SHADE)
    for p, t in pix.items():
        lay.px(*p, t)
    return lay


def crozier(sp, ramp, x0, y0, x1, y1, curl_r, direction=1, bend=0.0):
    """Eingerollter Farnwedel: Stiel + Spirale, 1 px Linie mit Outline."""
    lay = sp.layer(ramp)
    mx, my = (x0 + x1) / 2 + bend, (y0 + y1) / 2
    path = bezier([(x0, y0), (mx, my), (x1, y1)], 40)
    dx, dy = path[-1][0] - path[-2][0], path[-1][1] - path[-2][1]
    hd = math.degrees(math.atan2(dy, dx))
    pts = path + spiral_pts(x1, y1, hd, curl_r, turn=2.0 * math.pi, direction=direction, shrink=0.75)
    prev = None
    for (x, y) in pts:
        cur = (round(x), round(y))
        if cur != prev:
            lay.px(*cur, ("a", BASE))
            prev = cur
    return lay


def glowshroom(sp, x, base, h, rx, ramp="wa_glow"):
    """Kleiner Glühpilz (leuchtet nachts); alles auf glow-Ebenen."""
    top = base - h
    st = sp.layer(ramp, glow=True, outline=(h >= 4), shading=False)
    sw = 2 if h >= 4 else 1
    for y in range(round(top), round(base) + 1):
        for i in range(sw):
            st.px(round(x - sw / 2 + 0.5) + i, y, LIGHT)
    cap = sp.layer(ramp, glow=True)
    dome(cap, x, top + 1, rx, max(1.5, rx * 0.75))
    hl = sp.layer(ramp, glow=True, outline=False, shading=False)
    cx, cy = round(x - rx * 0.4), round(top + 1 - max(1.5, rx * 0.75) * 0.6)
    if (cx, cy) in cap.pixels:
        hl.px(cx, cy, HIGHLIGHT)
    return cap


def _arc(path):
    seg = [0.0]
    for a_, b_ in zip(path, path[1:]):
        seg.append(seg[-1] + math.hypot(b_[0] - a_[0], b_[1] - a_[1]))
    return seg


def _at(path, seg, s):
    """Punkt + Einheitstangente bei Bogenlänge s."""
    s = max(0.0, min(s, seg[-1]))
    i = 1
    while i < len(seg) - 1 and seg[i] < s:
        i += 1
    a_, b_ = path[i - 1], path[i]
    L = (seg[i] - seg[i - 1]) or 1e-6
    f = (s - seg[i - 1]) / L
    x, y = a_[0] + (b_[0] - a_[0]) * f, a_[1] + (b_[1] - a_[1]) * f
    tx, ty = (b_[0] - a_[0]) / L, (b_[1] - a_[1]) / L
    return x, y, tx, ty


def pinnate_frond(sp, ramp, ctrl, W, depth=0, curl_r=0.0, direction=1, bare=0.16,
                  spacing=2.8, fwd=0.8, sag=0.0, edge=False):
    """Gefiederter Farnwedel: 1-px-Mittelrippe + einzelne Fiederblättchen als kurze
    schräge Striche (zur Spitze hin geneigt), beidseitig um 1 px versetzt, Lücken
    dazwischen, keine durchgehende Outline. Länge der Fiedern lanzettlich: an Basis
    und Spitze kurz, im unteren Drittel am längsten.
    depth: 0 = vorn (hell), 1 = Mitte, 2 = hinten (dunkel) – damit Überlappungen lesbar bleiben.
    sag: Fiedern hängen zusätzlich nach unten (für überhängende Wedel).
    curl_r > 0: Spitze noch eingerollt (junger Wedel)."""
    lay = sp.layer(ramp, outline=False, shading=False)
    path = bezier(ctrl, 300)
    seg = _arc(path)
    Ltot = seg[-1]
    lit_t, dk_t, rib_t, tip_t = [(LIGHT, BASE, SHADE, HIGHLIGHT),
                                 (BASE, SHADE, SHADE, LIGHT),
                                 (SHADE, SHADE, OUTLINE, BASE)][depth]
    pix = {}

    def put(p, t, force=False):
        if force or p not in pix:
            pix[p] = t

    s0 = bare * Ltot
    span = Ltot - s0 - (0.5 if curl_r <= 0 else 0.0)
    for sg in (-1, 1):
        s = s0 + (0.0 if sg == -1 else spacing * 0.5)
        while s < Ltot - 0.6:
            rel = (s - s0) / max(span, 1)
            if curl_r > 0:
                ln = W * math.sin(math.pi * min(1.0, 0.12 + rel * 0.62)) ** 0.7
            else:
                ln = W * math.sin(math.pi * min(1.0, 0.14 + rel * 0.86)) ** 0.65
            x0, y0, tx, ty = _at(path, seg, s)
            nx, ny = -ty * sg, tx * sg
            dx, dy = nx + tx * fwd, ny + ty * fwd + sag
            n = math.hypot(dx, dy) or 1
            dx, dy = dx / n, dy / n
            lit = (dx + dy) < 0.05
            base_t = lit_t if lit else dk_t
            # Fieder als schmale Ellipse (Flächenfüllung -> saubere Pixelform)
            hl = max(0.8, ln / 2 + 0.25)
            hw = 1.0 if ln >= 2.2 else 0.75
            cx, cy = x0 + dx * (hl + 0.35), y0 + dy * (hl + 0.35)
            for yy in range(math.floor(cy - hl - 2), math.ceil(cy + hl + 2)):
                for xx in range(math.floor(cx - hl - 2), math.ceil(cx + hl + 2)):
                    ux, uy = xx + 0.5 - cx, yy + 0.5 - cy
                    u, v = ux * dx + uy * dy, -ux * dy + uy * dx
                    if (u / hl) ** 2 + (v / hw) ** 2 <= 1.0:
                        tip = u > hl - 1.0 and ln >= 3.5 and lit
                        tone_ = tip_t if tip else base_t
                        if edge and not tip and ln >= 2.2 and (u / hl) ** 2 + (v / hw) ** 2 > 0.5 \
                                and (not lit or (ux + uy) > 0):
                            tone_ = SHADE if depth == 0 else OUTLINE   # dunklere Fiederkante
                        put((xx, yy), tone_)
            s += spacing
    for i in range(len(path)):
        put((round(path[i][0]), round(path[i][1])), rib_t, force=True)
    if curl_r > 0:
        dx, dy = path[-1][0] - path[-6][0], path[-1][1] - path[-6][1]
        curl = spiral_pts(path[-1][0], path[-1][1], math.degrees(math.atan2(dy, dx)), curl_r,
                          turn=1.9 * math.pi, direction=direction, shrink=0.7)
        for (cx, cy) in curl:
            put((round(cx), round(cy)), rib_t, force=True)
    for p, t in pix.items():
        lay.px(*p, t)
    return lay


def blade_leaf(sp, ramp, ctrl, W, base_w=0.25, power=0.8, rib=True, veins=0, tip=1.0, lit_side=None,
               tip_light=True, scallop=0.0):
    """Breites, längliches Blatt entlang einer Bezierkurve (Maiglöckchen, Bärlauch).
    W: halbe Breite an der breitesten Stelle; base_w: relative Breite am Grund (Blattscheide);
    veins: Anzahl paralleler heller Längsnerven je Seite; tip: <1 kürzt die Spitze ab.
    Die zum Licht (oben links) zeigende Hälfte wird heller, Mittelrippe dunkel."""
    lay = sp.layer(ramp)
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
            side = (px - path[bi][0]) * (-ty) + (py - path[bi][1]) * tx  # signed dist
            # Projektion entlang der Achse fürs Spitzen-Ende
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
            tone = ("a", LIGHT if lit else BASE)
            if tip_light and lit and t > 0.8:
                tone = HIGHLIGHT          # helle Blattspitze (Licht oben links)
            if veins and w >= 2.0 and 0.12 < t < 0.92:
                for vk in range(1, veins + 1):
                    if abs(abs(side) - w * vk / (veins + 1)) < 0.35:
                        tone = HIGHLIGHT if lit else LIGHT
            lay.px(x, y, tone)
    if rib:
        for i in range(int(len(path) * 0.04), int(len(path) * 0.88)):
            p = (math.floor(path[i][0]), math.floor(path[i][1]))
            if p in lay.pixels:
                lay.px(*p, SHADE)
    return lay


def stump(sp, x0, x1, top, low=False):
    """Stamm (x0..x1) mit Wurzelanlauf in drei Tönen (links Licht, rechts Schatten) und
    wenigen Rindenlinien. low=True: Stumpf mit heller Schnittfläche samt Jahresring;
    sonst abgebrochener Stamm mit gezackter Bruchkante."""
    b = sp.layer("wa_wood", shading=False)
    w = x1 - x0 + 1
    for y in range(top, GROUND + 1):
        flare = 2 if y >= GROUND - 1 else (1 if y >= GROUND - 3 else 0)
        for x in range(x0 - flare, x1 + flare + 1):
            if x <= x0 + 1 and x < x0 + w / 2:
                tone = LIGHT if x <= x0 else BASE
            elif x >= x1:
                tone = SHADE
            else:
                tone = BASE
            b.px(x, y, tone)
    if not low:
        prof = [-3, -4, -2, -1, 0, -1, 1, 2, 1, 2]
        for k in range(w):
            c = prof[min(k, len(prof) - 1)]
            if c > 0:
                for y in range(top, top + c):
                    b.erase(x0 + k, y)
            else:
                for y in range(top + c, top):
                    b.px(x0 + k, y, LIGHT if k < w / 2 else BASE)
    r = sp.layer("wa_wood", outline=False, shading=False)
    for k, x in enumerate(range(x0 + 2, x1, 2)):
        y = top + 3 + (k * 2) % 3
        while y < GROUND - 2:
            seg = 3 + (k + y) % 2
            for yy in range(y, min(y + seg, GROUND - 2)):
                if (x, yy) in b.pixels:
                    r.px(x, yy, SHADE)
            y += seg + 3
    if low:
        top_face = sp.layer("wa_holz")
        cx = (x0 + x1) / 2 + 0.5
        top_face.ellipse(cx, top - 0.3, w / 2 - 0.2, 1.5)
        rings = sp.layer("wa_holz", outline=False, shading=False)
        for dx in range(-1, 1):
            rings.px(round(cx + dx - 0.5), top, SHADE)
        rings.px(round(cx - 2), top - 1, HIGHLIGHT)
    return b


# --- Cozy-Chunky-Pilzbauteile (explizit schattiert, Cell-Shading) ---------------

def cap_dome(sp, ramp, cx, base_y, rx, ry, flat=0.0, hl=True, rim_shade=True):
    """Pilzhut als obere Ellipsenhälfte mit festen Tönen (Licht oben links).
    base_y = unterste Hutzeile (inklusive). Gibt (Ebene, oberste Zeile) zurück."""
    lay = sp.layer(ramp, shading=False)
    ys = []
    for y in range(math.floor(base_y - ry), base_y + 1):
        for x in range(math.floor(cx - rx), math.ceil(cx + rx) + 1):
            u = (x + 0.5 - cx) / rx
            v = (base_y + 1 - (y + 0.5)) / ry
            if u * u + v * v <= 1.0 + 0.001 and v >= 0:
                l = -0.55 * u + 0.45 * v
                tone = LIGHT if l > 0.5 else (BASE if l > -0.05 else SHADE)
                if rim_shade and y == base_y and u > -0.2:
                    tone = SHADE
                lay.px(x, y, tone)
                ys.append(y)
    top = min(ys) if ys else base_y
    if hl and rx >= 2.4:
        hx = math.floor(cx - rx * 0.45)
        for (px, py) in ((hx, top + 1), (hx + 1, top)):
            if (px, py) in lay.pixels:
                lay.px(px, py, HIGHLIGHT)
        if rx >= 4.2 and (hx - 1, top + 2) in lay.pixels:
            lay.px(hx - 1, top + 2, HIGHLIGHT)
    return lay, top


def stem_col(sp, ramp, cx, y0, y1, w=2, bulb=0, shadow=1, ground_flare=True):
    """Pilzstiel (Breite w) von y0 bis y1; links hell, rechts Schatten, direkt unter
    dem Hut ein Schattenstreifen (Stielschatten). bulb: Knolle unten (+px je Seite)."""
    lay = sp.layer(ramp, shading=False)
    x0 = math.floor(cx - w / 2 + 0.5)
    for y in range(y0, y1 + 1):
        extra = bulb if (y >= y1 - max(1, bulb) and bulb) else 0
        a, b = x0 - (extra if w >= 2 else 0), x0 + w - 1 + extra
        for x in range(a, b + 1):
            if y < y0 + shadow:
                tone = SHADE
            elif x == a:
                tone = LIGHT
            elif x == b and b > a:
                tone = SHADE
            else:
                tone = BASE
            lay.px(x, y, tone)
    return lay


# --- Stil „Elegant“ (STYLE3_PLANTS.md): wenige große Blätter, Mittelrippe, zwei Tonhälften ----

def leaf_axis(x, y, ang, L, bend=0.0, ds=0.2):
    """Gebogene Blattachse: Start (x,y), Richtung ang (Grad, 0 = rechts, -90 = oben),
    bend = Gesamtdrehung (Grad) bis zur Spitze (+ = im Uhrzeigersinn). Liefert (pts, seg)."""
    pts = [(x, y)]
    n = max(2, int(L / ds))
    h = math.radians(ang)
    for i in range(n):
        t = i / n
        hh = h + math.radians(bend) * (t + 0.5 / n)
        x += math.cos(hh) * L / n
        y += math.sin(hh) * L / n
        pts.append((x, y))
    seg = [L * i / n for i in range(n + 1)]
    return pts, seg


def elegant_leaf(sp, ramp, x, y, ang, L, W, bend=0.0, p=0.8, q=0.7, tail=0.0, rib=True,
                 tip=True, scallop=0.0, lay=None, flip=False, rib_tone=HIGHLIGHT, dark_edge=True,
                 stem=0.0):
    """Großes Blatt: Lanzette/Oval entlang gebogener Achse. Lichtseite (oben links) = LIGHT,
    andere Hälfte = BASE, unterer Rand eine Spur SHADE, Mittelrippe hell (ab W >= 2.2).
    p < 1 verschiebt die breiteste Stelle zur Basis, q > 1 macht die Form spitzer.
    tail: relative Länge eines schmalen Blattstiels am Grund (0..0.3).
    scallop: >0 gezackter Rand (Farn), Wert = Zackenabstand in px."""
    own = lay is None
    if own:
        lay = sp.layer(ramp, shading=False)
    pts, seg = leaf_axis(x, y, ang, L, bend)
    xs = [a for a, _ in pts]
    ys = [b for _, b in pts]
    x0, x1 = int(min(xs) - W - 2), int(max(xs) + W + 2)
    y0, y1 = int(min(ys) - W - 2), int(max(ys) + W + 2)
    n = len(pts) - 1
    mine = {}

    def width(t):
        if t < tail:
            return 0.45
        u = (t - tail) / (1 - tail)
        return W * math.sin(math.pi * min(1.0, max(0.0, u) ** p)) ** q

    for yy in range(y0, y1 + 1):
        for xx in range(x0, x1 + 1):
            px, py = xx + 0.5, yy + 0.5
            best, bi = 1e9, 0
            for i in range(0, n + 1, 2):
                d = (pts[i][0] - px) ** 2 + (pts[i][1] - py) ** 2
                if d < best:
                    best, bi = d, i
            j, k = min(bi + 2, n), max(bi - 2, 0)
            tx, ty = pts[j][0] - pts[k][0], pts[j][1] - pts[k][1]
            nn = math.hypot(tx, ty) or 1
            tx, ty = tx / nn, ty / nn
            v = (px - pts[bi][0]) * (-ty) + (py - pts[bi][1]) * tx
            along = (px - pts[bi][0]) * tx + (py - pts[bi][1]) * ty
            if bi >= n - 1 and along > 0.2:
                continue
            if bi == 0 and along < -0.2:
                continue
            t = seg[bi] / L
            w = width(t)
            if scallop and t > tail + 0.08:
                w *= 1.0 if int(seg[bi] / scallop) % 2 == 0 else 0.62
            if abs(v) > w + 0.02:
                continue
            nx, ny = -ty, tx
            lit = (v * (nx + ny) < 0)
            if flip:
                lit = not lit
            if t < tail:
                tone = LIGHT
            elif rib and W >= 2.2 and abs(v) < 0.55 and 0.08 < t < 0.9:
                tone = rib_tone
            else:
                tone = LIGHT if lit else BASE
                if dark_edge and not lit and abs(v) > w - 0.75 and W >= 2.4 and t > 0.15:
                    tone = SHADE
                if tip and lit and t > 0.84:
                    tone = HIGHLIGHT
            mine[(xx, yy)] = tone
    for pxl, tone in mine.items():
        lay.px(pxl[0], pxl[1], tone)
    return lay


def curve_stem(sp, pts, ramp="wa_stem", tone=LIGHT, n=80):
    """Dünner geschwungener 1-px-Stiel (hell) ohne Outline."""
    s = sp.layer(ramp, outline=False, shading=False)
    prev = None
    for (x, y) in bezier(pts, n):
        p_ = (math.floor(x), math.floor(y))
        if p_ != prev:
            s.px(*p_, tone)
            prev = p_
    return s
