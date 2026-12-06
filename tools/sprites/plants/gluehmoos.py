"""Glühmoos – Wald (selten). Moospolster mit türkis leuchtenden Glühpilzen (glow-Ebenen)."""
REGION = "wald"

from parts_wald import forest_ground
from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_wald import glowshroom


def mound(sp, blobs, speckle_seed=3):
    m = sp.layer("wa_moos")
    for (cx, cy, rx, ry) in blobs:
        m.ellipse(cx, cy, rx, ry)
    # Moostextur
    t = sp.layer("wa_moos", outline=False, shading=False)
    import random
    r = random.Random(speckle_seed)
    pts = sorted(m.pixels)
    for (x, y) in pts:
        if (x, y - 1) in m.pixels and (x, y + 1) in m.pixels and r.random() < 0.08:
            t.px(x, y, LIGHT)
    return m


def top_y(m, x):
    ys = [y for (px, y) in m.pixels if px == round(x)]
    return min(ys) if ys else 28


def spore(sp, x, y, tone=HIGHLIGHT):
    g = sp.layer("wa_glow", glow=True, outline=False, shading=False)
    g.px(x, y, tone)


def draw(stage: int) -> Sprite:
    sp = Sprite()
    forest_ground(sp, w=(9 if stage >= 4 else 7))
    if stage == 1:
        m = mound(sp, [(15.5, 28, 4.0, 2.2)])
        glowshroom(sp, 15, top_y(m, 15) + 1, 3, 1.8)
    elif stage == 2:
        m = mound(sp, [(14.5, 27.5, 5.5, 2.8), (19.5, 28, 3.2, 2.0)])
        glowshroom(sp, 13, top_y(m, 13) + 1, 4, 2.2)
        glowshroom(sp, 18, top_y(m, 18) + 1, 3, 1.8)
    elif stage == 3:
        m = mound(sp, [(14, 27, 7, 3.4), (20, 27.8, 4, 2.4)])
        glowshroom(sp, 10, top_y(m, 10) + 1, 4, 2.2)
        glowshroom(sp, 15, top_y(m, 15) + 1, 6, 2.6)
        glowshroom(sp, 20, top_y(m, 20) + 1, 3, 1.9)
        spore(sp, 13, 17)
    elif stage == 4:
        m = mound(sp, [(15, 26.5, 8.5, 4), (22, 27.5, 4, 2.8)])
        glowshroom(sp, 10, top_y(m, 10) + 1, 4, 2.2)
        glowshroom(sp, 15, top_y(m, 15) + 1, 8, 2.8)
        glowshroom(sp, 21, top_y(m, 21) + 1, 5, 2.3)
        spore(sp, 12, 13)
        spore(sp, 19, 11, LIGHT)
    else:
        m = mound(sp, [(15.5, 26, 10, 4.6), (7, 27.5, 4, 2.8), (24, 27.5, 4, 2.8)])
        glowshroom(sp, 8, top_y(m, 8) + 1, 4, 2.1)
        glowshroom(sp, 13, top_y(m, 13) + 1, 7, 2.6)
        glowshroom(sp, 18, top_y(m, 18) + 1, 9, 3.0)
        glowshroom(sp, 23, top_y(m, 23) + 1, 5, 2.3)
        spore(sp, 10, 13)
        spore(sp, 16, 9, LIGHT)
        spore(sp, 22, 12)
        spore(sp, 26, 16, LIGHT)
    return sp
