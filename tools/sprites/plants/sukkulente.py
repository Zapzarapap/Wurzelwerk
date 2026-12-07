"""Sukkulente (Echeverie) – Pflanzenhandlung, Stil „Elegant“.

Rosette aus wenigen großen, dicken, löffelförmigen leaf()-Blättern: hinten
aufrechte Blätter, seitlich ausladende, vorn kurze, nach außen kippende. Zwei
Tonhälften + helle Mittelrippe, Spitzen mit rosa Akzent. Ab Stufe 4 ein kleiner
Ableger am Topfrand.
"""
REGION = "pflanzenhandlung"

from pixel import Sprite, SHADE, BASE, LIGHT, HIGHLIGHT
from parts_pflanzenhandlung import pot, PSprite, leaf

OUT, MID, PUP = "ph_echev_dk", "ph_echev_in", "ph_echev_pup"

# (Ansatz x, y, Winkel, Länge, halbe Breite, Biegung, Rampe)   Reihenfolge hinten -> vorn
STAGES = {
    1: [(15.5, 23, -92, 5, 1.8, 0, MID),
        (14.5, 23, -140, 5, 1.8, -8, OUT), (16.5, 23, -40, 5, 1.8, 8, OUT)],
    2: [(15.5, 22, -92, 8, 2.5, 3, MID),
        (14.5, 23, -145, 8, 2.5, -14, OUT), (16.5, 23, -35, 8, 2.5, 14, OUT),
        (15.5, 23, -118, 6, 2.0, -5, MID)],
    3: [(15.5, 22, -90, 10, 2.8, 3, MID),
        (14.5, 23, -140, 10, 2.9, -16, OUT), (16.5, 23, -40, 10, 2.9, 16, OUT),
        (15, 23, -118, 8, 2.5, -5, MID), (16, 23, -64, 8, 2.5, 5, MID)],
    4: [(15.5, 21, -90, 11.5, 3.0, 3, MID),
        (14.5, 23, -142, 11.5, 3.0, -18, OUT), (16.5, 23, -38, 11.5, 3.0, 18, OUT),
        (15, 22.5, -118, 9.5, 2.7, -6, MID), (16, 22.5, -62, 9.5, 2.7, 6, MID),
        (14.5, 23, -172, 7, 2.4, -12, OUT)],
    5: [(15.5, 21, -90, 13, 3.2, 3, MID),
        (14.5, 23, -145, 12.5, 3.2, -20, OUT), (16.5, 23, -35, 12.5, 3.2, 20, OUT),
        (15, 22.5, -118, 10.5, 2.9, -6, MID), (16, 22.5, -62, 10.5, 2.9, 6, MID),
        (14.5, 23, -172, 8, 2.5, -14, OUT), (17, 23, -12, 7, 2.5, 14, OUT)],
}


def pink_tip(c):
    return "p" if c.t > 0.8 and c.W >= 2.4 or c.t > 0.76 else None


def blade(sp, bx, by, ang, L, W, bend, ramp):
    tip = lambda c: (LIGHT if c.lit else BASE) if c.t > 0.76 else None
    # flaches Blatt (Löffelprofil = dick), Spitze rosa
    leaf(sp, ramp, bx, by, ang, L, W, "point", bend=bend,
         midrib=HIGHLIGHT if L >= 8 else None,
         overlays=[("ph_echev_pink", lambda c: tip(c) if L >= 6 else None)])


def pup(sp, x, y):
    for (dx, ang, bend) in ((-1, -150, -8), (1, -30, 8), (0, -92, 0)):
        leaf(sp, PUP, x + dx, y, ang, 4.2, 1.6, "spoon", bend=bend, midrib=None,
             overlays=[("ph_echev_pink", lambda c: BASE if c.t > 0.84 else None)])


def draw(stage: int) -> Sprite:
    sp = PSprite()
    pot(sp, "ph_pot_cream")
    if stage >= 4:   # Ableger hinter der Mutterrosette, rechts am Topfrand
        pup(sp, 27 if stage == 4 else 28, 23.5)
    for (bx, by, ang, L, W, bend, ramp) in STAGES[stage]:
        blade(sp, bx, by, ang, L, W, bend, ramp)
    return sp
