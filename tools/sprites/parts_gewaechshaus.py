"""Bauteile für die Region Gewächshaus (Stil „Cozy Chunky“): Beet, Rankhilfen, Blattbüschel,
große glänzende Früchte mit Highlight-Pixel. Licht von oben links, Schatten unten rechts."""
import math
import random

from pixel import Sprite, Layer, OUTLINE, SHADE, BASE, LIGHT, HIGHLIGHT, HOLE
from parts import leaf_frame

SOIL_Y = 27  # hier setzen die Stiele im Beet an


# --- Grundwerkzeuge ----------------------------------------------------------------------

def ell(cx, cy, rx, ry):
    """Pixelmenge einer Ellipse (gleiche Konvention wie Layer.ellipse)."""
    out = set()
    for y in range(math.floor(cy - ry), math.ceil(cy + ry) + 1):
        for x in range(math.floor(cx - rx), math.ceil(cx + rx) + 1):
            if ((x - cx) / max(rx, .01)) ** 2 + ((y - cy) / max(ry, .01)) ** 2 <= 1.0:
                out.add((x, y))
    return out


def shaded(sp, ramp, pts, cx=None, cy=None, rx=None, ry=None, gloss=2, outline=True, split=(0.42, -0.30)):
    """Cell-Shading für eine Pixelmenge: heller Bereich oben links, Schattenbogen unten rechts,
    Glanzpunkt(e) als HIGHLIGHT. Gibt die Ebene zurück."""
    pts = set(pts)
    xs = [p[0] for p in pts]
    ys = [p[1] for p in pts]
    if cx is None:
        cx, cy = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2
        rx, ry = (max(xs) - min(xs) + 1) / 2, (max(ys) - min(ys) + 1) / 2
    lay = sp.layer(ramp, shading=False, outline=outline)
    for (x, y) in pts:
        u, v = (x - cx) / max(rx, .5), (y - cy) / max(ry, .5)
        l = -0.62 * u - 0.78 * v
        t = BASE
        if l > split[0]:
            t = LIGHT
        elif l < split[1]:
            t = SHADE
        lay.px(x, y, t)
    if gloss and rx >= 1.6:
        hx, hy = math.floor(cx - rx * 0.45), math.floor(cy - ry * 0.52)
        cand = [(hx, hy), (hx + 1, hy)]
        if gloss >= 3 and ry >= 2.4:
            cand.append((hx, hy + 1))
        for i, p in enumerate(cand):
            if p in pts:
                lay.px(p[0], p[1], HIGHLIGHT if i == 0 or gloss >= 2 else LIGHT)
    return lay


def paint(sp, ramp, pts, outline=True, light=True):
    """Blatt-/Flächenfüllung mit Auto-Schattierung: helle Hälfte oben links, helle Spitzen
    an der Oben-links-Kante, dunkler Rand unten rechts."""
    pts = set(pts)
    lay = sp.layer(ramp, outline=outline)
    if not pts:
        return lay
    mean = sum(x + y for x, y in pts) / len(pts)
    for (x, y) in pts:
        lay.px(x, y, ("a", LIGHT if (light and x + y < mean - 0.5) else BASE))
    return lay


# --- Beet ----------------------------------------------------------------------------------

def greenhouse_ground(sp: Sprite):
    """Erdbeet mit Holzkante, Fuß endet bei y=31 (Outline). Ruhige Flächen, nur wenige Krümel."""
    pts = ell(15.5, 27.6, 10.6, 2.5)
    soil = sp.layer("gh_earth", shading=False)
    for (x, y) in pts:
        t = BASE
        if (x, y - 1) not in pts:
            t = LIGHT
        elif (x, y + 1) not in pts or (x + 1, y) not in pts:
            t = SHADE
        soil.px(x, y, t)
    for (x, y, t) in ((9, 27, HIGHLIGHT), (22, 27, LIGHT), (12, 28, LIGHT)):
        if (x, y) in pts:
            soil.px(x, y, t)
    board = sp.layer("gh_wood", shading=False)
    for x in range(5, 27):
        board.px(x, 29, LIGHT)
        board.px(x, 30, BASE if x < 25 else SHADE)
    board.px(26, 29, BASE)
    for x in (11, 20):
        board.px(x, 29, SHADE)
        board.px(x, 30, SHADE)
    for x in (7, 15, 23):
        board.px(x, 29, HIGHLIGHT)
    return soil, board


def stake(sp: Sprite, x, y_top, y_bot=28, ramp="gh_wood"):
    """Rankstab: 2 px breit, links hell, rechts dunkler; oben heller Spitzenpunkt."""
    s = sp.layer(ramp, outline=False, shading=False)
    for y in range(y_top + 1, y_bot + 1):
        s.px(x, y, LIGHT)
        s.px(x + 1, y, SHADE)
    s.px(x, y_top, HIGHLIGHT)
    s.px(x + 1, y_top + 1, BASE)
    return s


def bar(sp: Sprite, x0, x1, y, ramp="gh_wood"):
    b = sp.layer(ramp, outline=False, shading=False)
    for x in range(x0, x1 + 1):
        b.px(x, y, LIGHT if y % 2 else BASE)
    return b


def tie(sp: Sprite, x, y, w=3):
    t = sp.layer("gh_cream", outline=False, shading=False)
    for i in range(w):
        t.px(x + i, y, LIGHT if i == 0 else BASE)
    return t


def stem(sp: Sprite, pts, ramp="gh_stem", w=1, tone=SHADE):
    """Stiel als Kurve; w=2: zweispaltig (links heller)."""
    s = sp.layer(ramp, outline=False, shading=False)
    s.curve(pts, tone=BASE if w == 2 else tone)
    if w == 2:
        s2 = sp.layer(ramp, outline=False, shading=False)
        s2.curve([(x + 1, y) for (x, y) in pts], tone=SHADE)
        s3 = sp.layer(ramp, outline=False, shading=False)
        s3.curve(pts, tone=LIGHT)
    return s


def winding_stem(sp: Sprite, x0, y_top, y_bot=SOIL_Y, amp=1.0, freq=0.5, ramp="gh_stem", phase=0.0):
    s = sp.layer(ramp, outline=False, shading=False)
    pts = []
    for y in range(y_bot, y_top - 1, -1):
        x = round(x0 + amp * math.sin((y_bot - y) * freq + phase))
        s.px(x, y, SHADE if (y_bot - y) % 3 else BASE)
        pts.append((x, y))
    return s, pts


def tendril(sp: Sprite, pts, ramp="gh_stem"):
    t = sp.layer(ramp, outline=False, shading=False)
    t.curve(pts, tone=BASE)
    return t


# --- Blätter -------------------------------------------------------------------------------

def blade(sp, ramp, bx, by, ang, L, W, rib=True, power=0.75, base_w=0.5):
    """Spitzes, eiförmiges Blatt (Paprika, Basilikum, Gurke …). Ansatz (bx,by), Richtung ang
    in Grad (0 = rechts, -90 = oben). Helle Hälfte oben links, helle Spitze, Mittelader."""
    a = math.radians(ang)
    pts = {}
    r = int(L + W + 2)
    for y in range(int(by - r), int(by + r) + 1):
        for x in range(int(bx - r), int(bx + r) + 1):
            u, v = leaf_frame(bx, by, a, x + 0.5, y + 0.5)
            if u < -0.2 or u > L:
                continue
            t = max(u, 0) / L
            w = max(base_w, W * math.sin(math.pi * min(1.0, t ** power)) ** 0.85)
            if abs(v) <= w:
                pts[(x, y)] = (u, v)
    if not pts:
        return None
    lay = paint(sp, ramp, pts)
    if rib and L >= 5:
        for i in range(2, int(L * 0.8)):
            p = (math.floor(bx + math.cos(a) * i), math.floor(by + math.sin(a) * i))
            if p in pts:
                lay.px(p[0], p[1], HIGHLIGHT if lay.pixels.get(p) in (("a", LIGHT),) else LIGHT)
    return lay


def blob_leaf(sp, ramp, cx, cy, rx, ry, ang=0.0, tip=True):
    """Ovales, explizit schattiertes Blättchen (Tomate, Erbse, Salat-Herz)."""
    a = math.radians(ang)
    ca, sa = math.cos(a), math.sin(a)
    pts = set()
    R = int(max(rx, ry) + 2)
    for y in range(int(cy - R), int(cy + R) + 1):
        for x in range(int(cx - R), int(cx + R) + 1):
            dx, dy = x - cx, y - cy
            u, v = dx * ca + dy * sa, -dx * sa + dy * ca
            if (u / rx) ** 2 + (v / ry) ** 2 <= 1.0:
                pts.add((x, y))
    return shaded(sp, ramp, pts, cx, cy, rx, ry, gloss=2 if tip else 0, split=(0.25, -0.35))


def clump(sp, ramp, cx, cy, rx, ry, bumps=6, seed=1, hl=True):
    """Blattbüschel: gezackter Klumpen aus überlappenden Rundungen mit hellen Spitzen oben links.
    cy = Mitte; die untere Kante ist flach."""
    rnd = random.Random(seed)
    pts = set()
    for i in range(bumps):
        t = (i + 0.5) / bumps
        ang = math.pi * (1.0 + t)  # oberer Halbkreis
        bx = cx + math.cos(ang) * rx * 0.62
        by = cy + math.sin(ang) * ry * 0.5
        r = max(1.6, min(rx, ry) * (0.5 + 0.12 * rnd.random()))
        pts |= ell(bx, by, r, r * 0.95)
    pts |= ell(cx, cy + ry * 0.15, rx * 0.8, ry * 0.7)
    pts = {p for p in pts if p[1] <= cy + ry * 0.8}
    lay = sp.layer(ramp, shading=False)
    for (x, y) in pts:
        u, v = (x - cx) / rx, (y - cy) / ry
        l = -0.6 * u - 0.8 * v
        t = BASE
        if l > 0.30:
            t = LIGHT
        elif l < -0.45:
            t = SHADE
        if (x, y + 1) not in pts or (x + 1, y) not in pts:
            t = SHADE
        elif ((x, y - 1) not in pts or (x - 1, y) not in pts) and l > -0.1 and hl:
            t = HIGHLIGHT
        lay.px(x, y, t)
    return lay


def compound_leaf(sp: Sprite, ramp, bx, by, d, L, rise, droop, n, size, stem_ramp="gh_stem"):
    """Gefiedertes Blatt (Tomate): Blattstiel + n kräftige Fiederblättchen. d=-1 links, +1 rechts."""
    ex, ey = bx + d * L, by - rise + droop
    stem(sp, [(bx, by), ((bx + ex) / 2, (by + ey) / 2 - 1), (ex, ey)], ramp=stem_ramp)
    for i in range(1, n + 1):
        t = i / n
        px = bx + d * L * t
        py = by - rise * t + droop * t * t
        off = -1.8 if i % 2 else 1.8
        s = size * (0.85 + 0.3 * t) if i < n else size * 1.25
        blob_leaf(sp, ramp, px, py + (0 if i == n else off), s * 1.05, s * 0.85, ang=0 if i == n else (-25 * d if i % 2 else 25 * d))


# --- Früchte --------------------------------------------------------------------------------

def fruit_ball(sp: Sprite, ramp, cx, cy, rx, ry, gloss=True):
    return shaded(sp, ramp, ell(cx, cy, rx, ry), cx, cy, rx, ry, gloss=3 if gloss else 0)


def calyx(sp: Sprite, cx, top_y, w=5, ramp="gh_leaf"):
    """Sternförmiger Kelch oben auf einer Frucht (Mitte cx, oberste Fruchtzeile top_y)."""
    c = sp.layer(ramp, outline=False, shading=False)
    h = w // 2
    for i in range(-h, h + 1):
        c.px(cx + i, top_y, HIGHLIGHT if i < 0 else (LIGHT if i == 0 else BASE))
    if w >= 5:
        c.px(cx - h + 1, top_y + 1, LIGHT)
        c.px(cx + h - 1, top_y + 1, BASE)
        c.px(cx, top_y + 1, BASE)
    c.px(cx, top_y - 1, SHADE)
    return c


def flower(sp: Sprite, x, y, ramp="gh_petal_yellow", center="gh_petal_orange"):
    """Kleine Blüte (Plus-Form mit Ecken-Lichtern), Mitte kräftig gefärbt."""
    f = sp.layer(ramp, shading=False)
    for (dx, dy, t) in ((-1, 0, LIGHT), (0, -1, HIGHLIGHT), (1, 0, BASE), (0, 1, SHADE), (0, 0, BASE)):
        f.px(x + dx, y + dy, t)
    c = sp.layer(center, outline=False, shading=False)
    c.px(x, y, LIGHT)
    return f


def small_bloom(sp: Sprite, x, y, ramp="gh_petal_white", center="gh_petal_yellow"):
    """Fünfzählige Blüte (Erdbeere, Paprika): 3x3 mit gelber Mitte, mit Outline."""
    f = sp.layer(ramp, shading=False)
    for (dx, dy) in ((0, -1), (-1, 0), (1, 0), (-1, 1), (1, 1), (0, 0)):
        f.px(x + dx, y + dy, HIGHLIGHT if (dx, dy) == (0, -1) else (LIGHT if dx <= 0 and dy <= 0 else BASE))
    f.px(x + 1, y + 1, SHADE)
    c = sp.layer(center, outline=False, shading=False)
    c.px(x, y, BASE)
    return f


def star_bloom(sp: Sprite, x, y, ramp="gh_petal_purple", center="gh_petal_yellow"):
    f = sp.layer(ramp, shading=False)
    for (dx, dy, t) in ((0, -1, HIGHLIGHT), (-1, 0, LIGHT), (1, 0, BASE), (0, 1, BASE), (-1, -1, LIGHT),
                        (1, 1, SHADE), (0, 0, BASE), (1, -1, BASE), (-1, 1, BASE)):
        f.px(x + dx, y + dy, t)
    c = sp.layer(center, outline=False, shading=False)
    c.px(x, y, LIGHT)
    return f


def pumpkin_fruit(sp: Sprite, ramp, cx, cy, rx, ry, ribs=5, dimple=0.22, stem_ramp="gh_leaf_deep",
                  stem_dx=1):
    """Flacher, gerippter Kürbis mit eingesenktem Stielansatz; Rippen als klare Linien."""
    pts = set()
    for y in range(math.floor(cy - ry) - 1, math.ceil(cy + ry) + 1):
        for x in range(math.floor(cx - rx) - 1, math.ceil(cx + rx) + 1):
            dx = (x + 0.5 - cx) / rx
            dy = (y + 0.5 - cy) / ry
            if abs(dx) ** 2.3 + abs(dy) ** 2 > 1:
                continue
            if dy < 0 and dy < -1 + dimple * max(0.0, 1 - abs(dx) / 0.38):
                continue
            pts.add((x, y))
    f = sp.layer(ramp, shading=False)
    rows = {}
    for (x, y) in pts:
        rows.setdefault(y, []).append(x)
    ks = [math.sin(math.pi * (i / ribs - 0.5)) for i in range(1, ribs)]
    for y, xs in rows.items():
        x0, x1 = min(xs), max(xs)
        mid, half = (x0 + x1 + 1) / 2, (x1 - x0 + 1) / 2
        dy = (y + 0.5 - cy) / ry
        for x in xs:
            u = (x + 0.5 - mid) / half
            t = BASE
            if u < -0.25 and dy < 0.35:
                t = LIGHT
            if u > 0.55 or dy > 0.6:
                t = SHADE
            if (x, y + 1) not in pts:
                t = SHADE
            f.px(x, y, t)
        for k in ks:
            gx = math.floor(mid + k * half * 0.92)
            if x0 < gx < x1 and dy < 0.7 and (gx, y + 1) in pts and (gx, y - 1) in pts:
                f.px(gx, y, SHADE)
                if k < 0.3 and dy < 0.35 and gx + 1 < x1:
                    f.px(gx + 1, y, LIGHT)
    hx, hy = round(cx - rx * 0.55 - 0.5), round(cy - ry * 0.45 - 0.5)
    for (px, py, t) in ((hx, hy, HIGHLIGHT), (hx + 1, hy, HIGHLIGHT), (hx, hy + 1, HIGHLIGHT)):
        if (px, py) in pts:
            f.px(px, py, t)
    top = min(y for (x, y) in pts if abs(x + 0.5 - cx) < 1.2)
    s = sp.layer(stem_ramp, shading=False)
    sx = math.floor(cx)
    s.px(sx, top, BASE)
    s.px(sx, top - 1, LIGHT)
    s.px(sx + stem_dx, top - 1, BASE)
    s.px(sx + stem_dx, top - 2, LIGHT)
    return f


def striped_fruit(sp: Sprite, ramp, stripe_ramp, cx, cy, rx, ry, ks, stem=True):
    """Gestreifte Melone: helle Schale mit dunkelgrünen Streifen, großer Glanz."""
    pts = ell(cx, cy, rx, ry)
    f = shaded(sp, ramp, pts, cx, cy, rx, ry, gloss=0)
    st = sp.layer(stripe_ramp, outline=False, shading=False)
    for k in ks:
        for y in range(math.floor(cy - ry), math.ceil(cy + ry) + 1):
            dyn = (y + 0.5 - cy) / ry
            if abs(dyn) >= 0.96:
                continue
            x = round(cx + k * rx * math.sqrt(1 - dyn * dyn) - 0.5)
            if (x, y) in pts and (x - 1, y) in pts and (x + 1, y) in pts and (x, y - 1) in pts and (x, y + 1) in pts:
                u = (x - cx) / rx
                st.px(x, y, SHADE if u > 0.1 else BASE)
                if rx >= 4.5 and abs(u) < 0.8:
                    st.px(x + 1, y, SHADE if u > 0.1 else BASE) if (x + 2, y) in pts else None
    hl = sp.layer(ramp, outline=False, shading=False)
    gx, gy = round(cx - rx * 0.5 - 0.5), round(cy - ry * 0.55 - 0.5)
    for (px, py, t) in ((gx, gy, HIGHLIGHT), (gx + 1, gy, HIGHLIGHT), (gx, gy + 1, HIGHLIGHT), (gx - 1, gy + 1, LIGHT)):
        if (px, py) in pts:
            hl.px(px, py, t)
    if stem:
        s = sp.layer("gh_leaf_deep", outline=False, shading=False)
        top = math.floor(cy - ry)
        s.px(round(cx - 0.5), top - 1, SHADE)
        s.px(round(cx - 0.5), top, SHADE)
    return f


def lobed_leaf(lay: Layer, cx, cy, R, lobes=5, depth=0.1, rot=-math.pi / 2, flat=0.9,
               sinus=0.38, veins=True, sharp=1.0):
    """Handförmig gelapptes Blatt (Kürbis, Melone, Zucchini) mit Stielbucht; helle Adern."""
    r_max = int(R + 2)
    shape = set()
    base_th = rot + math.pi
    for y in range(int(cy - r_max), int(cy + r_max) + 1):
        for x in range(int(cx - r_max), int(cx + r_max) + 1):
            dx, dy = x + 0.5 - cx, (y + 0.5 - cy) / flat
            r = math.hypot(dx, dy)
            th = math.atan2(dy, dx)
            c = math.cos(lobes * (th - rot))
            k = ((c + 1) / 2) ** sharp
            lim = R * (1 - depth + depth * (2 * k - 1))
            dth = math.atan2(math.sin(th - base_th), math.cos(th - base_th))
            if sinus and abs(dth) < sinus and r > R * 0.25:
                continue
            if r <= lim:
                shape.add((x, y))
    for (x, y) in shape:
        dx, dy = x + 0.5 - cx, (y + 0.5 - cy)
        lit = (dx + dy) < -0.1 * R
        lay.px(x, y, ("a", LIGHT if lit else BASE))
    if veins:
        for kk in range(lobes):
            th = rot + 2 * math.pi * kk / lobes
            dth = math.atan2(math.sin(th - base_th), math.cos(th - base_th))
            if abs(dth) < 2.0:
                continue
            for i in range(1, int(R * 0.72)):
                p = (math.floor(cx + math.cos(th) * i), math.floor(cy + math.sin(th) * i * flat))
                if p in shape and lay.pixels.get(p) not in (OUTLINE, HOLE):
                    lay.px(*p, HIGHLIGHT if lay.pixels[p] == ("a", LIGHT) else LIGHT)
    return shape


def serrated_oval(lay: Layer, cx, cy, rx, ry, ang=0.0, teeth=True, vein=True):
    """Ovales Blättchen mit gezähntem Rand (Erdbeere, Radieschen)."""
    a = math.radians(ang)
    ca, sa = math.cos(a), math.sin(a)
    pts = set()
    R = int(max(rx, ry) + 2)
    for y in range(int(cy - R), int(cy + R) + 1):
        for x in range(int(cx - R), int(cx + R) + 1):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            u = dx * ca + dy * sa
            v = -dx * sa + dy * ca
            if (u / rx) ** 2 + (v / ry) ** 2 <= 1:
                pts.add((x, y))
    for (x, y) in pts:
        dx, dy = x + 0.5 - cx, y + 0.5 - cy
        lay.px(x, y, ("a", LIGHT if dx + dy < -0.3 else BASE))
    if teeth:
        cut = []
        for (x, y) in pts:
            edge = sum((x + ex, y + ey) not in pts for ex, ey in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            if edge == 1 and (x + y) % 2 == 0 and (dx * ca + dy * sa) > rx * 0.25:
                cut.append((x, y))
        for p in cut:
            lay.erase(*p)
            pts.discard(p)
    if vein:
        for i in range(0, int(rx)):
            p = (math.floor(cx - ca * 0.3 + ca * i * 0.8), math.floor(cy - sa * 0.3 + sa * i * 0.8))
            if p in pts:
                lay.px(*p, HIGHLIGHT if i < rx * 0.5 else LIGHT)
    return pts


def trifoliate(sp: Sprite, ramp, x, y, ang, size=2.6, spread=52):
    """Dreiteiliges Blatt: Mittelblättchen in Richtung ang, zwei seitliche schräg darunter."""
    out = []
    for da, k, s in ((-spread, 0.88, 0.9), (spread, 0.88, 0.9), (0, 1.0, 1.0)):
        a = math.radians(ang + da)
        d = size * k * 0.95
        lay = sp.layer(ramp)
        serrated_oval(lay, x + math.cos(a) * d, y + math.sin(a) * d, size * s, size * s * 0.74, ang + da)
        out.append(lay)
    return out


# --- Erdbeere, Paprika, Chili, Aubergine ----------------------------------------------------

BERRY_BIG = ["XXXXXX", "XXXXXX", "XXXXXX", ".XXXX.", ".XXXX.", "..XX..", "..XX.."][:6]
BERRY_MID = ["XXXXX", "XXXXX", "XXXXX", ".XXX.", "..X.."]
BERRY_SMALL = ["XXX", "XXX", ".X."]
SEEDS = {6: ((1, 2), (4, 2), (3, 4), (2, 1)), 5: ((3, 1), (1, 2), (3, 3)), 3: ((1, 1),)}


def strawberry(sp: Sprite, ramp, x, y, tpl=BERRY_BIG, seeds=True, calyx_ramp="gh_leaf"):
    """Große glänzende Erdbeere nach Schablone ((x,y) = linke obere Ecke), gelbe Nüsschen."""
    W = len(tpl[0])
    pts = {(x + i, y + j) for j, row in enumerate(tpl) for i, ch in enumerate(row) if ch == "X"}
    cx, cy = x + W / 2 - 0.5, y + len(tpl) / 2 - 0.5
    lay = shaded(sp, ramp, pts, cx, cy, W / 2, len(tpl) / 2, gloss=3, split=(0.35, -0.2))
    if seeds:
        sd = sp.layer("gh_petal_yellow", outline=False, shading=False)
        for (i, j) in SEEDS.get(W, ()):
            if (x + i, y + j) in pts:
                sd.px(x + i, y + j, HIGHLIGHT)
    c = sp.layer(calyx_ramp, outline=False, shading=False)
    for i in range(-1, W + 1):
        if i % 2 == (0 if W % 2 else 1) or i in (-1, W):
            c.px(x + i, y, BASE if i not in (-1, W) else SHADE)
    c.px(x + W // 2, y - 1, LIGHT)
    return lay


PEPPER_BIG = [".XXXXXX.", "XXXXXXXX", "XXXXXXXX", "XXXXXXXX", "XXXXXXXX", "XXXXXXXX", ".XXXXXX.", "..XX.XX."]
PEPPER_MID = [".XXXXX.", "XXXXXXX", "XXXXXXX", "XXXXXXX", "XXXXXXX", ".XX.XX."]
PEPPER_SMALL = [".XXX.", "XXXXX", "XXXXX", "XXXXX", ".XXX."]


def bell_pepper(sp: Sprite, ramp, x, y, tpl=PEPPER_BIG, calyx_ramp="gh_leaf_deep", lean=1):
    """Glänzende Paprika (Blockform, unten gelappt, helle Glanzstreifen) mit Kelch und Stiel."""
    W = len(tpl[0])
    H = len(tpl)
    pts = {(x + i, y + j) for j, r in enumerate(tpl) for i, c in enumerate(r) if c == "X"}
    lay = sp.layer(ramp, shading=False)
    crease = W // 2 if W % 2 == 0 else W // 2
    for (px, py) in pts:
        i, j = px - x, py - y
        t = BASE
        if i <= 1 and j < H - 2:
            t = LIGHT
        if i >= W - 2 or (px, py + 1) not in pts:
            t = SHADE
        if W >= 6 and i == crease and 1 < j < H - 2:
            t = SHADE
        lay.px(px, py, t)
    for j in range(1, max(2, H - 4)):
        if (x + 1, y + j) in pts:
            lay.px(x + 1, y + j, HIGHLIGHT if j <= 3 else LIGHT)
    c = sp.layer(calyx_ramp, shading=False)
    mid = x + (W - 1) // 2
    for i in range(-1, 2):
        c.px(mid + i, y, BASE if i else LIGHT)
    c.px(mid, y - 1, LIGHT)
    c.px(mid + lean, y - 2, BASE)
    return lay


def chili_pod(sp: Sprite, ramp, x, y, L, bend=0.0, W=3, cap="gh_leaf_deep"):
    """Schlanke, glänzende, hängende Chilischote, läuft spitz zu und krümmt sich leicht.
    (x,y) = Mitte der Oberkante."""
    pts = {}
    for i in range(L):
        t = i / max(L - 1, 1)
        w = W if t < 0.4 else (max(W - 1, 2) if t < 0.8 else 1)
        cxx = x + bend * t * t
        left = math.floor(cxx - w / 2 + 0.5)
        for k in range(w):
            pts[(left + k, y + i)] = (k, w)
    lay = sp.layer(ramp, shading=False)
    for (px, py), (k, w) in pts.items():
        t = BASE
        if w == 1:
            t = SHADE
        elif k == 0:
            t = LIGHT
        elif k == w - 1:
            t = SHADE
        lay.px(px, py, t)
    left0 = min(p[0] for p in pts if p[1] == y)
    lay.px(left0, y + 1, HIGHLIGHT)
    if L >= 6:
        lay.px(left0, y + 2, HIGHLIGHT)
        if W >= 3:
            lay.px(left0, y + 3, LIGHT)
    c = sp.layer(cap, shading=False)
    for px in range(left0 - 1, left0 + W + 1):
        c.px(px, y, BASE if left0 <= px < left0 + W else SHADE)
    c.px(left0, y, LIGHT)
    c.px(left0 + W // 2, y - 1, LIGHT)
    return lay


def eggplant(sp: Sprite, ramp, x, y, L=10, W=5, bend=0.0, calyx_ramp="gh_eggplant_leaf"):
    """Hängende, glänzende Aubergine (oben schmal, unten bauchig) mit großer Kelchkappe.
    (x,y) = Mitte der Oberkante."""
    rows = []
    for i in range(L):
        t = (i + 0.5) / L
        hw = W / 2 * (0.4 + 0.6 * min(1.0, t / 0.62) ** 0.9)
        if t > 0.74:
            k = (t - 0.74) / 0.26
            hw *= math.sqrt(max(0.0, 1 - k * k)) * 0.85 + 0.15
        c = x + bend * t * t
        left, right = math.floor(c - hw + 0.5), math.floor(c + hw - 0.5)
        if right < left:
            right = left
        rows.append((y + i, left, right))
    pts = {(px, py) for (py, l, r) in rows for px in range(l, r + 1)}
    lay = sp.layer(ramp, shading=False)
    for (py, l, r) in rows:
        for px in range(l, r + 1):
            t = BASE
            if px <= l + (1 if r - l >= 3 else 0):
                t = LIGHT
            if px == r or (px, py + 1) not in pts:
                t = SHADE
            lay.px(px, py, t)
    for (py, l, r) in rows[2:int(L * 0.7)]:
        if r - l >= 2:
            lay.px(l + 1, py, HIGHLIGHT if py - y < L * 0.5 else LIGHT)
    c = sp.layer(calyx_ramp, shading=False)
    l0, r0 = rows[0][1], rows[0][2]
    for px in range(l0 - 1, r0 + 2):
        c.px(px, y, LIGHT if px <= l0 else BASE)
        c.px(px, y + 1, BASE if px < r0 else SHADE) if (px in (l0 - 1, r0 + 1, (l0 + r0) // 2)) else None
    c.px(l0, y + 2, BASE)
    c.px((l0 + r0) // 2, y - 1, LIGHT)
    c.px((l0 + r0) // 2, y - 2, BASE)
    return lay


TRUMPET_BIG = [".X.X.X.", "XXXXXXX", ".XXXXX.", "..XXX..", "...X..."]
TRUMPET_SMALL = ["X.X.X", "XXXXX", ".XXX.", "..X.."]


def trumpet_bloom(sp: Sprite, x, y, tpl=TRUMPET_BIG, ramp="gh_petal_yellow", throat="gh_petal_orange"):
    """Große, nach oben offene Trichterblüte (Zucchini). (x,y) = linke obere Ecke."""
    f = sp.layer(ramp, shading=False)
    W = len(tpl[0])
    for j, row in enumerate(tpl):
        for i, ch in enumerate(row):
            if ch == "X":
                t = BASE
                if j <= 1 and i < W // 2:
                    t = LIGHT
                if j >= 2 and i > W // 2 - 1:
                    t = SHADE
                if j >= 2 and i <= W // 2 - 1:
                    t = BASE
                f.px(x + i, y + j, t)
    t = sp.layer(throat, outline=False, shading=False)
    for i in range(W // 2 - 1, W // 2 + 2):
        t.px(x + i, y + 1, LIGHT if i != W // 2 else BASE)
    f.px(x + 1, y + 1, HIGHLIGHT)
    return f


def lying_squash(sp: Sprite, ramp, x0, x1, yc, h=3.6, stem_left=True, speckle=True, blossom=True):
    """Liegende Zucchini (waagerechter Zylinder), glänzend, hellere Sprenkel; Stielende schmaler,
    am Blütenende ein Rest der gelben Blüte. yc = Mittellinie."""
    L = x1 - x0
    pts = set()
    for x in range(x0, x1 + 1):
        t = (x - x0) / max(L, 1)
        if not stem_left:
            t = 1 - t
        r = h / 2 * (0.72 + 0.28 * min(1.0, t / 0.35))
        if t > 0.9:
            r *= 0.8
        for y in range(math.floor(yc - r + 0.5), math.floor(yc + r + 0.5)):
            pts.add((x, y))
    lay = sp.layer(ramp, shading=False)
    top = min(y for (x, y) in pts)
    for (x, y) in pts:
        t = BASE
        if y <= top + (1 if h >= 3.2 else 0) and (x, y - 1) not in pts or ((x, y - 1) not in pts):
            t = LIGHT
        if (x, y + 1) not in pts:
            t = SHADE
        lay.px(x, y, t)
    if speckle:
        for (x, y) in sorted(pts):
            if (x, y - 1) in pts and (x, y + 1) in pts and (x * 3 + y) % 5 == 0:
                lay.px(x, y, LIGHT)
    for x in range(x0 + 1, x1 - 1, 3):
        if (x, top) in pts:
            lay.px(x, top, HIGHLIGHT)
            if (x + 1, top) in pts:
                lay.px(x + 1, top, HIGHLIGHT)
    sx = x0 - 1 if stem_left else x1 + 1
    st = sp.layer("gh_leaf_deep", shading=False)
    st.px(sx, math.floor(yc) - 1, LIGHT)
    st.px(sx, math.floor(yc), BASE)
    if blossom:
        bx = x1 + 1 if stem_left else x0 - 1
        b = sp.layer("gh_petal_yellow", shading=False)
        b.px(bx, math.floor(yc) - 1, HIGHLIGHT)
        b.px(bx, math.floor(yc), BASE)
    return lay


# --- Mais -----------------------------------------------------------------------------------

def ribbon_leaf(sp: Sprite, ramp, pts, wide=0.55, steps=80, width=1.5):
    """Langes, bandförmiges Blatt (Mais) entlang einer Bezier-Kurve, am Ansatz breit, zur Spitze
    schmal; Oberkante hell, Unterkante dunkel, Spitze Highlight."""
    def bez(t):
        p = list(pts)
        while len(p) > 1:
            p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(p, p[1:])]
        return p[0]
    cells = {}
    prev = None
    for i in range(steps + 1):
        t = i / steps
        x, y = bez(t)
        x2, y2 = bez(min(1.0, t + 0.02))
        x1_, y1_ = bez(max(0.0, t - 0.02))
        tx, ty = x2 - x1_, y2 - y1_
        n = math.hypot(tx, ty) or 1
        nx, ny = -ty / n, tx / n
        w = max(0.4, width * (1 - t ** 1.3) * (1.0 if t < wide else 0.85))
        d = -w
        while d <= w + 0.01:
            px, py = math.floor(x + nx * d), math.floor(y + ny * d)
            cells[(px, py)] = (t, d)
            d += 0.5
    lay = sp.layer(ramp, shading=False)
    pset = set(cells)
    tipt = max(t for (t, d) in cells.values())
    for p, (t, d) in cells.items():
        x, y = p
        tone = BASE
        if (x, y - 1) not in pset or (x - 1, y) not in pset:
            tone = LIGHT
        if (x, y + 1) not in pset or (x + 1, y) not in pset:
            tone = SHADE if tone == BASE else tone
        if t > 0.86 and tone != SHADE:
            tone = HIGHLIGHT
        lay.px(x, y, tone)
    return lay


def corn_stalk(sp: Sprite, x, y_top, y_bot=SOIL_Y, ramp="gh_corn_leaf", nodes=()):
    """Maisstängel, 2 px breit, mit helleren Knoten."""
    s = sp.layer(ramp, shading=False)
    for y in range(y_top, y_bot + 1):
        s.px(x, y, LIGHT)
        s.px(x + 1, y, SHADE)
    for ny in nodes:
        if y_top < ny <= y_bot:
            s.px(x, ny, HIGHLIGHT)
            s.px(x + 1, ny, BASE)
    return s


def corn_tassel(sp: Sprite, x, y_top, branches=((-4, 3), (4, 3), (-3, 5), (3, 5)), spike=5,
                ramp="gh_corn_tassel"):
    """Fahne: Mittelähre + seitlich bogig überhängende Ästchen."""
    t = sp.layer(ramp, outline=False, shading=False)
    for i in range(spike):
        t.px(x, y_top + i, HIGHLIGHT if i % 2 == 0 else BASE)
        if i % 2 == 0 and 0 < i < spike - 1:
            t.px(x - 1, y_top + i, LIGHT)
    for (dx, depth) in branches:
        y0 = y_top + depth
        d = 1 if dx > 0 else -1
        n = abs(dx)
        for k in range(1, n + 1):
            yy = y0 - (1 if 1 < k < n else 0) + (1 if k == n else 0)
            t.px(x + d * k, yy, HIGHLIGHT if k % 2 else LIGHT)
            if k == n:
                t.px(x + d * k, yy + 1, BASE)
    return t


def corn_ear(sp: Sprite, x, y_bot, H=8, lean=1, husk="gh_corn_husk", kernel="gh_corn_kernel",
             silk="gh_corn_silk"):
    """Kräftiger Maiskolben, schräg vom Stängel abstehend: leuchtend gelbe Körner (Schachbrett),
    grüne Hüllblätter, oben Seide. (x, y_bot) = Ansatz am Stängel."""
    rows = []
    for i in range(H):
        t = i / (H - 1)
        cx = x + lean * (0.8 + t * 2.0)
        w = 2 if (t < 0.1 or t > 0.88) else 4
        left = math.floor(cx - w / 2 + 0.5)
        rows.append((y_bot - i, left, w, t))
    pts = {(left + j, y) for (y, left, w, t) in rows for j in range(w)}
    k = sp.layer(kernel, shading=False)
    for (y, left, w, t) in rows:
        if t < 0.2:
            continue
        for j in range(w):
            tone = LIGHT if (j + y) % 2 == 0 else BASE
            if j == w - 1 and w >= 3:
                tone = BASE if (j + y) % 2 == 0 else SHADE
            k.px(left + j, y, tone)
    y, left, w, t = rows[-1]
    k.px(left, y, HIGHLIGHT)
    if len(rows) > 4:
        y3, l3, w3, _ = rows[-3]
        k.px(l3, y3, HIGHLIGHT)
    h = sp.layer(husk, shading=False)
    for (y, left, w, t) in rows:
        if t <= 0.3:
            for j in range(w):
                h.px(left + j, y, LIGHT if j == 0 else (SHADE if j == w - 1 else BASE))
        elif t < 0.62:
            side = left if lean > 0 else left + w - 1
            h.px(side, y, BASE if lean > 0 else SHADE)
    y0, left0, w0, _ = rows[2]
    h.px(left0 + (w0 if lean > 0 else -1), y0 - 1, HIGHLIGHT)
    s = sp.layer(silk, outline=False, shading=False)
    y, left, w, t = rows[-1]
    tip = left + (w - 1 if lean > 0 else 0)
    s.px(tip, y - 1, BASE)
    s.px(tip + lean, y - 2, HIGHLIGHT)
    s.px(tip + lean, y - 1, LIGHT)
    s.px(tip + 2 * lean, y - 1, BASE)
    return k


# --- Wurzelgemüse, Salat, Erbsen, Kräuter ---------------------------------------------------

def feather_frond(sp: Sprite, ramp, x0, y0, x1, y1, bend=0.0, pinna=2.0, rachis="gh_stem",
                  start=0.45, gap=2):
    """Fein gefiederter Karottenwedel: nackter Blattstiel als Bogen, ab `start` wechselständige
    Fiedern, die zur Spitze kleiner werden; helle Spitzen."""
    mx, my = (x0 + x1) / 2 + bend, (y0 + y1) / 2
    pts = [(x0, y0), (mx, my), (x1, y1)]

    def bez(t):
        a = (pts[0][0] + (pts[1][0] - pts[0][0]) * t, pts[0][1] + (pts[1][1] - pts[0][1]) * t)
        b = (pts[1][0] + (pts[2][0] - pts[1][0]) * t, pts[1][1] + (pts[2][1] - pts[1][1]) * t)
        return a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t

    samples = [bez(i / 200) for i in range(201)]
    arc = [0.0]
    for a, b in zip(samples, samples[1:]):
        arc.append(arc[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
    total = arc[-1]

    def at(s):
        for i in range(1, len(arc)):
            if arc[i] >= s:
                return samples[i], (samples[i][0] - samples[i - 1][0], samples[i][1] - samples[i - 1][1])
        return samples[-1], (samples[-1][0] - samples[-2][0], samples[-1][1] - samples[-2][1])

    lay = sp.layer(ramp)
    s0 = total * start
    side = 1 if (x1 - x0) >= 0 else -1
    s = s0
    while s < total - 0.5:
        (px, py), (dx, dy) = at(s)
        d = math.hypot(dx, dy) or 1
        dx, dy = dx / d, dy / d
        f = (s - s0) / max(total - s0, 1)
        L = pinna * (1.0 - 0.55 * f)
        for sd in ((side,) if f > 0.15 else (side, -side)):
            nx, ny = -dy * sd, dx * sd
            for k in range(1, int(round(L)) + 1):
                fx = px + nx * k + dx * k * 0.7
                fy = py + ny * k + dy * k * 0.7
                lay.px(math.floor(fx), math.floor(fy), ("a", LIGHT if (nx + ny) < 0 else BASE))
                if k >= 2 and L >= 2.4:   # dicker Fiederansatz -> klumpiger
                    lay.px(math.floor(fx - nx * 0.9), math.floor(fy - ny * 0.9 + 1), ("a", BASE))
        side = -side
        s += gap
    s = s0
    while s <= total:
        (px, py), _ = at(s)
        lay.px(math.floor(px), math.floor(py), ("a", BASE))
        s += 0.5
    (ex, ey), _ = at(total)
    lay.px(math.floor(ex), math.floor(ey), ("a", LIGHT))
    r = sp.layer(rachis, outline=False, shading=False)
    s = 0.0
    while s < s0:
        (px, py), _ = at(s)
        r.px(math.floor(px), math.floor(py), BASE)
        s += 0.5
    return lay


def root_shoulder(sp: Sprite, ramp, x, y_soil, w, h):
    """Rübenkopf, der aus der Erde schaut (w px breit, h px sichtbar, oben gewölbt)."""
    lay = sp.layer(ramp, shading=False)
    for j in range(h):
        y = y_soil - j
        inset = 1 if (j == h - 1 and w >= 3) else 0
        for i in range(inset, w - inset):
            tone = BASE
            if i <= inset:
                tone = LIGHT
            if i == w - 1 - inset:
                tone = SHADE
            lay.px(x + i, y, tone)
    lay.px(x + 1, y_soil - h + 1, HIGHLIGHT)
    if h >= 3:
        lay.px(x + 1, y_soil - h + 2, HIGHLIGHT)
    return lay


def ruffled_leaf(lay: Layer, cx, cy, rx, ry, ang=0.0, waves=11, amp=0.07, vein=True):
    """Rundliches Blatt mit gewelltem Rand (Salat); Kräuselrand wechselt hell/dunkel."""
    a = math.radians(ang)
    ca, sa = math.cos(a), math.sin(a)
    pts = set()
    R = int(max(rx, ry) * (1 + amp) + 2)
    for y in range(int(cy - R), int(cy + R) + 1):
        for x in range(int(cx - R), int(cx + R) + 1):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            u = dx * ca + dy * sa
            v = -dx * sa + dy * ca
            th = math.atan2(v / ry, u / rx)
            r = math.hypot(u / rx, v / ry)
            k = max(0.0, math.cos(th))
            lim = 1 + amp * k * math.cos(waves * th)
            if r <= lim:
                pts.add((x, y))
    if rx >= 2.8:
        cut = []
        for (x, y) in pts:
            edge = sum((x + ex, y + ey) not in pts for ex, ey in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            if edge >= 1 and (x + y) % 3 == 0 and (dx * ca + dy * sa) > rx * 0.15:
                cut.append((x, y))
        for p in cut:
            pts.discard(p)
    for (x, y) in pts:
        dx, dy = x + 0.5 - cx, y + 0.5 - cy
        lit = dx + dy < -0.15 * (rx + ry)
        lay.px(x, y, ("a", LIGHT if lit else BASE))
    for (x, y) in pts:
        nb = [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
        if all(q in pts for q in nb):
            inner2 = all((x + ex, y) in pts for ex in (-2, 2)) and all((x, y + ey) in pts for ey in (-2, 2))
            if inner2:
                continue
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            if dx * ca + dy * sa > rx * 0.1:
                lay.px(x, y, ("a", LIGHT) if (x + 2 * y) % 3 != 0 else ("a", BASE))
    if vein:
        L = int(rx * 1.5)
        for i in range(L):
            p = (math.floor(cx - ca * rx * 0.75 + ca * i), math.floor(cy - sa * rx * 0.75 + sa * i))
            if p in pts:
                lay.px(*p, HIGHLIGHT if i < L * 0.6 else ("a", LIGHT))
    return pts


def brushwood(sp: Sprite, x0, y_bot, x1, y_top, twigs=(), ramp="gh_wood"):
    """Reisig-Zweig als Rankhilfe (links heller, rechts dunkler)."""
    s = sp.layer(ramp, outline=False, shading=False)
    s.line(x0, y_bot, x1, y_top, BASE)
    for y in range(y_top, y_bot + 1, 3):
        t = (y_bot - y) / max(y_bot - y_top, 1)
        x = round(x0 + (x1 - x0) * t)
        s.px(x, y, LIGHT)
    for (t, dx, dy) in twigs:
        bx = x0 + (x1 - x0) * t
        by = y_bot - (y_bot - y_top) * t
        s.line(round(bx), round(by), round(bx + dx), round(by + dy), SHADE)
    s.px(x1, y_top, HIGHLIGHT)
    return s


def pea_bloom(sp: Sprite, x, y, ramp="gh_petal_white", calyx_ramp="gh_pea"):
    f = sp.layer(ramp, shading=False)
    for (dx, dy, t) in ((-1, -1, LIGHT), (0, -1, HIGHLIGHT), (1, -1, BASE), (-1, 0, LIGHT),
                        (0, 0, BASE), (1, 0, BASE), (0, 1, SHADE), (1, 1, BASE)):
        f.px(x + dx, y + dy, t)
    c = sp.layer(calyx_ramp, outline=False, shading=False)
    c.px(x - 1, y + 1, BASE)
    return f


def pea_pod(sp: Sprite, ramp, x, y, L=6, bend=0.0, peas=True):
    """Große, hängende, glänzende Erbsenschote (3 px breit) mit Erbsen-Wölbungen."""
    cols = []
    pts = set()
    for i in range(L):
        t = i / max(L - 1, 1)
        xx = x + round(bend * t * t)
        w = 3 if i < L - 1 else 2
        cols.append((xx, y + i, w))
        for k in range(w):
            pts.add((xx + k, y + i))
    lay = sp.layer(ramp, shading=False)
    for (px, py) in pts:
        t = BASE
        xx = [c for c in cols if c[1] == py][0][0]
        if px == xx:
            t = LIGHT
        elif px == xx + 2 or (px, py + 1) not in pts:
            t = SHADE
        lay.px(px, py, t)
    if peas:
        for i in range(1, L - 1, 2):
            xx, yy, w = cols[i]
            lay.px(xx, yy, HIGHLIGHT)
            lay.px(xx + 1, yy, LIGHT)
    c = sp.layer("gh_pea", outline=False, shading=False)
    c.px(x, y - 1, BASE)
    c.px(x + 1, y - 1, SHADE)
    return lay


def spike_blade(sp, ramp, bx, by, ex, ey, W=1.4):
    """Schmales, spitzes Nadel-/Grasblatt von (bx,by) nach (ex,ey) (Rosmarin)."""
    ang = math.degrees(math.atan2(ey - by, ex - bx))
    L = math.hypot(ex - bx, ey - by)
    return blade(sp, ramp, bx, by, ang, L, W, rib=False, power=0.6, base_w=0.5)


# --- STYLE3 „Elegant“: wenige große Blätter mit Mittelrippe und zwei Tonhälften ---------------

def _bez(p0, p1, p2, t):
    return ((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0],
            (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1])


def eleaf(sp, ramp, bx, by, ex, ey, W, bend=0.0, prof=0.8, rib=True, split=True, shade_edge=True,
          outline=True, tipw=0.0, into=None):
    """Elegantes Blatt entlang einer leicht gebogenen Achse (Ansatz -> Spitze).
    W = halbe Breite, bend = seitliche Auslenkung der Achse (px), prof < 1: eiförmig (Bauch am
    Ansatz), prof > 1: Bauch zur Spitze. Zur Lichtseite (oben links) liegt die helle Hälfte
    (LIGHT), die andere ist BASE; Mittelrippe als HIGHLIGHT-Linie, Schattenrand unten rechts."""
    dx, dy = ex - bx, ey - by
    L = math.hypot(dx, dy) or 1.0
    nx, ny = -dy / L, dx / L
    sg = -1.0 if ny > 0.05 else 1.0   # bend > 0: Achse wölbt sich nach oben (Spitze hängt leicht)
    mid = ((bx + ex) / 2 + nx * bend * sg, (by + ey) / 2 + ny * bend * sg)
    lit = 1 if (-nx - ny) > 0 else -1  # Vorzeichen von v auf der Lichtseite
    pts = {}
    axis = []
    n = max(12, int(L * 4))
    for i in range(n + 1):
        t = i / n
        ax, ay = _bez((bx, by), mid, (ex, ey), t)
        e = 0.02
        a2 = _bez((bx, by), mid, (ex, ey), min(1.0, t + e))
        a1 = _bez((bx, by), mid, (ex, ey), max(0.0, t - e))
        tx, ty = a2[0] - a1[0], a2[1] - a1[1]
        tl = math.hypot(tx, ty) or 1.0
        px_, py_ = -ty / tl, tx / tl
        w = W * math.sin(math.pi * (t ** prof)) ** 0.85
        w = max(w, 0.45 if t < 0.97 else tipw)
        axis.append((t, round(ax), round(ay)))
        k = int(w / 0.3) + 1
        for j in range(-k, k + 1):
            v = w * j / k
            p = (round(ax + px_ * v), round(ay + py_ * v))
            if p not in pts:
                pts[p] = (t, v, w)
    lay = into if into is not None else sp.layer(ramp, shading=False, outline=outline)
    for p, (t, v, w) in pts.items():
        tone = LIGHT if (v * lit > 0.15 and split) else BASE
        if v * lit < -0.15 and shade_edge and w >= 1.6 and abs(v) > w - 0.9:
            tone = SHADE
        lay.px(p[0], p[1], tone)
    if rib and L >= 5 and W >= 1.5:
        for (t, x, y) in axis:
            if 0.1 < t < 0.9 and (x, y) in pts:
                lay.px(x, y, HIGHLIGHT)
    return lay


def thin_stem(sp, pts, ramp="gh_stem", tone=BASE):
    """Dünner (1 px) heller geschwungener Stiel."""
    s = sp.layer(ramp, outline=False, shading=False)
    s.curve(pts, tone=tone)
    return s


# --- STYLE3, Erweiterung: Blätter entlang beliebiger Bezier-Achsen --------------------------

def bez_pt(ctrl, t):
    """Punkt einer Bezier-Kurve beliebigen Grades (de Casteljau)."""
    p = list(ctrl)
    while len(p) > 1:
        p = [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) for a, b in zip(p, p[1:])]
    return p[0]


def bleaf(sp, ramp, ctrl, W, prof=0.8, rib=True, split=True, shade_edge=True, outline=True,
          tipw=0.0, wave=None, into=None, rib_tone=HIGHLIGHT, minw=0.45):
    """Blatt entlang einer Bezier-Achse (Kontrollpunkte `ctrl`, Ansatz -> Spitze), z. B. ein
    bogig überhängendes Maisblatt. W = halbe Breite, prof < 1: Bauch nahe am Ansatz.
    wave=(Amplitude, Frequenz): gewellter Rand (Aubergine). Zwei Tonhälften: oben links LIGHT,
    unten rechts BASE (+ dunkler Randsaum), Mittelrippe als dünne Linie."""
    n = 64
    samples = []
    for i in range(n + 1):
        t = i / n
        ax, ay = bez_pt(ctrl, t)
        a2 = bez_pt(ctrl, min(1.0, t + 0.015))
        a1 = bez_pt(ctrl, max(0.0, t - 0.015))
        tx, ty = a2[0] - a1[0], a2[1] - a1[1]
        tl = math.hypot(tx, ty) or 1.0
        samples.append((t, ax, ay, -ty / tl, tx / tl))
    mean = sum(-nx - ny for (_, _, _, nx, ny) in samples) / len(samples)
    lit = 1 if mean >= 0 else -1
    pts = {}
    for (t, ax, ay, nx, ny) in samples:
        w = W * math.sin(math.pi * (t ** prof)) ** 0.85
        if wave:
            w *= 1 + wave[0] * math.sin(2 * math.pi * wave[1] * t)
        w = max(w, minw if t < 0.97 else tipw)
        k = int(w / 0.3) + 1
        for j in range(-k, k + 1):
            v = w * j / k
            p = (math.floor(ax + nx * v + 0.5), math.floor(ay + ny * v + 0.5))
            if p not in pts or abs(v) < abs(pts[p][1]):
                pts[p] = (t, v, w)
    lay = into if into is not None else sp.layer(ramp, shading=False, outline=outline)
    for p, (t, v, w) in pts.items():
        tone = LIGHT if (v * lit > 0.15 and split) else BASE
        if v * lit < -0.15 and shade_edge and w >= 1.6 and abs(v) > w - 0.9:
            tone = SHADE
        lay.px(p[0], p[1], tone)
    if rib and W >= 1.5:
        for (t, ax, ay, nx, ny) in samples:
            p = (math.floor(ax + 0.5), math.floor(ay + 0.5))
            if 0.08 < t < 0.92 and p in pts:
                lay.px(p[0], p[1], rib_tone)
    return lay
