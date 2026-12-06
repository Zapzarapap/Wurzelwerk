"""Rampen für die Blumenwiese (Stil „Cozy Chunky“, STYLE2.md).
Je Rampe: [outline, shade, base, light, highlight]. Outline = dunkelste Farbe, leicht
lila/blau getönt (nie Schwarz); Schatten kippen ins Kühle bzw. in die Nachbarfarbe,
Lichter ins Warme. Weiß bekommt einen warmen Creme-Schatten (nicht grau)."""

EXTRA = {
    # --- Blütenfarben (Varianten tauschen nur diese Namen) ------------------------
    "bw_red":      ["#4a1236", "#b0203e", "#e83a34", "#ff6e48", "#ffaa7c"],
    "bw_orange":   ["#5a2030", "#c8442c", "#f58626", "#ffac3c", "#ffd878"],
    "bw_pink":     ["#5a1a50", "#c24c8c", "#f27eb4", "#ffaacc", "#ffd8ea"],
    "bw_yellow":   ["#6a3a1c", "#dc941c", "#fdc928", "#ffe656", "#fff8a8"],
    "bw_blue":     ["#1c2062", "#3a4cc2", "#4e7cf0", "#82aaff", "#c4deff"],
    "bw_purple":   ["#34185e", "#6c3eb6", "#9c64e2", "#be8ef6", "#e6d0fe"],
    "bw_white":    ["#8c6474", "#ecd2b8", "#fff3e0", "#fffaf0", "#ffffff"],
    # --- Spezialfarben einzelner Arten --------------------------------------------
    "bw_lavender": ["#2c1c5e", "#5c44b4", "#8c72e6", "#b6a2fa", "#e2d6ff"],
    "bw_russet":   ["#3c1026", "#8e2c26", "#c64a2c", "#ee7438", "#ffa85a"],
    "bw_skyblue":  ["#1c3a7c", "#3c70ca", "#6aaaf6", "#9acfff", "#d6f0ff"],
    "bw_bellblue": ["#242072", "#4642c4", "#6e6af2", "#9e9aff", "#d2d0ff"],
    "bw_foxglove": ["#4a1452", "#a43a96", "#d664c2", "#ee94da", "#fecaf2"],
    "bw_spot":     ["#2a0e30", "#521a4e", "#7a2a68", "#9c4488", "#c066a8"],
    "bw_dark":     ["#1c1030", "#2e1a4a", "#46306c", "#6a4e94", "#9c82c4"],     # Mohnmitte
    "bw_disc":     ["#2c1230", "#5a2a36", "#8c4a2e", "#b66c3a", "#dc9850"],     # Sonnenblumenscheibe
    "bw_gold":     ["#6a3a1c", "#dc941c", "#fdc928", "#ffe656", "#fff8a8"],     # gelbe Blütenmitte
    # --- Grün: Gras, Laub, Stängel ------------------------------------------------
    "bw_grass":    ["#38794e", "#459a4e", "#5eb454", "#80cc62", "#a6e282"],
    "bw_leaf":     ["#2f7050", "#459a5c", "#78c25a", "#a4dc68", "#d6f28c"],
    "bw_leaf_dk":  ["#2c6652", "#3f8c5e", "#62b062", "#88cc6c", "#b6e686"],     # Dahlie, Rose
    "bw_stem":     ["#3a7a56", "#5aa85c", "#8cd062", "#b4e46e", "#dcf592"],
    "bw_sage":     ["#2f6a62", "#4c9a84", "#7cc4a0", "#a8e0b4", "#d4f4c8"],     # Lavendel, Nelke, Kornblume
    "bw_glaucous": ["#2c6478", "#3f8e92", "#68b8a8", "#94d6bc", "#c6f0d2"],     # Tulpe, Iris
    "bw_spring":   ["#3a7a4c", "#5ea84e", "#8cd05a", "#b4e86a", "#ddf892"],     # frisches Hellgrün
    "bw_shoot":    ["#4a1c34", "#8c3a40", "#c4604a", "#e88a5c", "#ffbc84"],     # Rosen-Neuaustrieb
    "bw_wood":     ["#3a2430", "#6e3d2e", "#96593a", "#b87a4c", "#d9a066"],     # Wickenstab
}


def _mix(a, b, t):
    ca = [int(a[i:i + 2], 16) for i in (1, 3, 5)]
    cb = [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#%02x%02x%02x" % tuple(round(x + (y - x) * t) for x, y in zip(ca, cb))


# Stil „Elegant“ (STYLE3_PLANTS.md): Outlines der Blüten/Sondertöne nicht mehr fast schwarz.
for _k, _r in EXTRA.items():
    if _k in ("bw_dark", "bw_spot", "bw_disc", "bw_wood"):
        _r[0] = _mix(_r[0], _r[1], 0.3)
    elif not _k.startswith(("bw_grass", "bw_leaf", "bw_stem", "bw_sage", "bw_glaucous", "bw_spring")):
        _r[0] = _mix(_r[0], _r[1], 0.45)
