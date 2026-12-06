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
    "bw_grass":    ["#24543a", "#3a8244", "#62ad48", "#8fcf5a", "#c1ec7c"],
    "bw_leaf":     ["#1b4a3a", "#2b7a4b", "#3f9e4f", "#62c256", "#9be06a"],
    "bw_leaf_dk":  ["#173b3e", "#1f6a52", "#2b8a4c", "#4cae56", "#86d66c"],     # Dahlie, Rose
    "bw_stem":     ["#24543a", "#3a8244", "#62ad48", "#8fcf5a", "#c1ec7c"],
    "bw_sage":     ["#1c4a4a", "#2c7a6c", "#4ea486", "#80c8a0", "#b6e8b4"],     # Lavendel, Nelke, Kornblume
    "bw_glaucous": ["#173b52", "#1f6a78", "#2f8f86", "#4fb5a4", "#86d6bf"],     # Tulpe, Iris
    "bw_spring":   ["#1f4a30", "#3a7a3a", "#6aa83e", "#98cc52", "#c4e872"],     # frisches Hellgrün
    "bw_shoot":    ["#4a1c34", "#8c3a40", "#c4604a", "#e88a5c", "#ffbc84"],     # Rosen-Neuaustrieb
    "bw_wood":     ["#3a2430", "#6e3d2e", "#96593a", "#b87a4c", "#d9a066"],     # Wickenstab
}
