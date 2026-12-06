"""Zusatzrampen für die Region Gewächshaus (Stil „Cozy Chunky“, STYLE2.md).
[outline, shade, base, light, highlight]. Outline = dunkelste Farbe, leicht lila/blau getönt
(nie Schwarz); Schatten kippen ins Kühle (Türkis/Blau/Magenta), Lichter ins Warme."""

EXTRA = {
    # Beet (Erde, Holzkante)
    "gh_earth":          ["#4a2a3a", "#6a4048", "#8c5a4c", "#a87658", "#c8966e"],
    "gh_wood":           ["#5a3a38", "#8a5a40", "#b47848", "#d89a5c", "#f0c080"],
    "gh_cream":          ["#5a4458", "#b09ca4", "#e8d8c2", "#f8eedc", "#fffaf0"],

    # Blattwerk
    "gh_leaf":           ["#3a7a52", "#5aa65a", "#88cc5a", "#b4e46a", "#e0f898"],
    "gh_leaf_deep":      ["#2f6a58", "#4a9a68", "#72c05e", "#9ee06c", "#d0f69a"],
    "gh_stem":           ["#4a8a52", "#6ab05a", "#94d060", "#bce878", "#e2fba0"],
    "gh_cuke":           ["#2f6a52", "#3f9a58", "#6cc652", "#98e262", "#d4faa0"],
    "gh_basil":          ["#336e50", "#4a9e58", "#78cc5a", "#a4e66a", "#d4f89a"],
    "gh_eggplant_leaf":  ["#2f6460", "#3f8a6c", "#62b080", "#8ed0a0", "#c0ecc4"],
    "gh_zucchini_leaf":  ["#2f6a60", "#4a9a74", "#74c488", "#a0e49a", "#d2f8b6"],
    "gh_pea":            ["#2f6a58", "#459a68", "#6cc07a", "#98e090", "#cff6b8"],
    "gh_carrot_leaf":    ["#336e52", "#4aa058", "#7acc5a", "#a8e66a", "#d8f89a"],
    "gh_lettuce":        ["#3a7a52", "#62ae56", "#92d85a", "#bcee72", "#e8ffa8"],
    "gh_lettuce_heart":  ["#4a8a58", "#74c058", "#b0e868", "#d8f898", "#fbffc8"],
    "gh_lettuce_red":    ["#7a2e60", "#a8487a", "#d06c8c", "#ee98ac", "#ffc8d4"],
    "gh_corn_leaf":      ["#336e52", "#4a9e58", "#78cc5a", "#a4e66a", "#d4f89a"],
    "gh_corn_husk":      ["#3a7a52", "#5aaa58", "#86d05a", "#b2e870", "#e0ffa8"],
    "gh_rosemary":       ["#3a6a5a", "#4f8a6c", "#70ac82", "#98cc98", "#c8e8bc"],
    "gh_rosemary_wood":  ["#3a2430", "#6e3d2e", "#96593a", "#b87a4c", "#d9a066"],

    # Blüten
    "gh_petal_white":    ["#5a4a70", "#b8a8d0", "#eee4ee", "#fffafc", "#ffffff"],
    "gh_petal_yellow":   ["#7a3c10", "#d4881a", "#ffc82c", "#ffe45c", "#fff8b0"],
    "gh_petal_orange":   ["#6a2410", "#d04a1a", "#ff8a2c", "#ffb050", "#ffe090"],
    "gh_petal_pink":     ["#6a2a5a", "#c85a90", "#f088b4", "#ffb4d0", "#ffe4ee"],
    "gh_petal_purple":   ["#3c2860", "#7a4cb0", "#a870e0", "#cc9cf4", "#f0d8ff"],
    "gh_petal_lightblue":["#283c8a", "#4c6ee0", "#7ca0ff", "#b0ccff", "#e8f0ff"],

    # Tomaten
    "gh_tomato_red":     ["#4a1030", "#b01830", "#ee3828", "#ff6c48", "#ffc8a8"],
    "gh_tomato_yellow":  ["#5a2a14", "#d08210", "#ffc820", "#ffe450", "#fffab0"],
    "gh_tomato_green":   ["#1b4a3a", "#3f8a3a", "#7ccc48", "#b0ec68", "#e6ffa8"],
    "gh_tomato_unripe":  ["#1b4a3a", "#3f8a3a", "#7ccc48", "#b0ec68", "#e6ffa8"],

    # Chili
    "gh_chili_red":      ["#4a0c2a", "#b01430", "#ee2c2c", "#ff6040", "#ffb090"],
    "gh_chili_yellow":   ["#5a2a14", "#d08a10", "#ffd020", "#ffee58", "#fffcb0"],
    "gh_chili_green":    ["#16404a", "#2a8040", "#52c040", "#90e858", "#d0ffa0"],
    "gh_chili_orange":   ["#5a1a1e", "#c43a1c", "#ff7820", "#ffa840", "#ffe0a0"],
    "gh_chili_unripe":   ["#1b4a3a", "#3a8a38", "#6ccc44", "#a8ec60", "#e4ffa8"],

    # Paprika
    "gh_paprika_red":    ["#4a0c2a", "#b01430", "#ee2c2c", "#ff6040", "#ffd0b8"],
    "gh_paprika_yellow": ["#5a2a14", "#d08a10", "#ffd020", "#ffee58", "#fffcd0"],
    "gh_paprika_orange": ["#5a1a1e", "#c43a1c", "#ff7820", "#ffa840", "#ffe8c0"],
    "gh_paprika_green":  ["#16404a", "#2a8040", "#52c040", "#90e858", "#e0ffb0"],

    # Aubergine, Zucchini
    "gh_aubergine":      ["#1e0c3a", "#3c1a78", "#6a34b0", "#9a5ce0", "#e0c8ff"],
    "gh_zucchini":       ["#1f5a48", "#2f8a54", "#46b45a", "#78d870", "#c4f8a0"],

    # Kürbis, Melone
    "gh_pumpkin_orange": ["#6a1e2a", "#c24020", "#f27a2a", "#ffa840", "#ffe08a"],
    "gh_pumpkin_green":  ["#2a5a50", "#3a8a68", "#5cb484", "#88d8a4", "#bff4c8"],
    "gh_pumpkin_beige":  ["#5a3a3a", "#b88a56", "#e6b878", "#f8d9a0", "#fff2cc"],
    "gh_butternut":      ["#6a4422", "#b07a40", "#dca462", "#f0c688", "#fae4b8"],
    "gh_melon":          ["#2a5a3a", "#4a9a50", "#8cd060", "#c0ec84", "#eaffb8"],
    "gh_melon_stripe":   ["#1f5a40", "#2f8a54", "#46ae60", "#62cc78", "#98ec9c"],

    # Erdbeere
    "gh_strawberry":     ["#4a0c2a", "#b0162c", "#f02c34", "#ff6048", "#ffc0a8"],
    "gh_strawberry_raw": ["#3a5a3a", "#88b058", "#d0e890", "#f0fcc0", "#ffffe8"],
    "gh_strawberry_half": ["#5a1a30", "#d04030", "#ff8048", "#ffa868", "#ffe0b8"],

    # Mais
    "gh_corn_kernel":    ["#7a3a10", "#d89010", "#ffc830", "#ffe058", "#fff8b0"],
    "gh_corn_silk":      ["#5a2030", "#a04a30", "#d88a48", "#f0b868", "#ffe0a0"],
    "gh_corn_tassel":    ["#6a4a28", "#b88a40", "#e4bc5a", "#f8dc84", "#fff4c0"],

    # Wurzelgemüse
    "gh_carrot":         ["#6a1a24", "#c8421a", "#ff7c1c", "#ffa840", "#ffe090"],
    "gh_carrot_yellow":  ["#6a3a14", "#d09010", "#ffcc24", "#ffe85a", "#fffcb0"],
    "gh_carrot_purple":  ["#2a0c3a", "#5a1c78", "#8a38a8", "#b865d0", "#e8b0f0"],
    "gh_radish":         ["#4a0c30", "#b01c40", "#f03a54", "#ff708a", "#ffc4cc"],
    "gh_radish_pink":    ["#5a1c44", "#c04a78", "#f27aa4", "#ffa8c4", "#ffe0ec"],
    "gh_radish_purple":  ["#2a0c40", "#5a1e8a", "#8a3cc0", "#b468e0", "#e8b8ff"],
    "gh_radish_white":   ["#4a4a70", "#a8a8cc", "#e4e4f0", "#fafaff", "#ffffff"],

    # Erbse
    "gh_pea_pod":        ["#3a7a3a", "#5aaa3a", "#88d048", "#b4ec60", "#e4ffa8"],
}


def _lift(h, f=0.28, target=(120, 80, 110)):
    r, g, b = (int(h[i:i + 2], 16) for i in (1, 3, 5))
    return "#%02x%02x%02x" % tuple(round(c + (t - c) * f) for c, t in zip((r, g, b), target))


# Outlines der Früchte/Blüten etwas heller (STYLE3: nie sehr dunkle Massen)
for _k, _v in list(EXTRA.items()):
    if _k.startswith(("gh_tomato", "gh_chili", "gh_paprika", "gh_aubergine", "gh_zucchini", "gh_pumpkin",
                      "gh_butternut", "gh_melon", "gh_strawberry", "gh_carrot", "gh_radish", "gh_petal",
                      "gh_corn_kernel", "gh_corn_silk", "gh_corn_tassel")) and _k not in (
            "gh_zucchini_leaf", "gh_carrot_leaf"):
        EXTRA[_k] = [_lift(_v[0], 0.5 if _k.startswith("gh_petal") else 0.28, (150, 120, 150) if _k.startswith("gh_petal") else (120, 80, 110))] + _v[1:]
