"""Zusatzrampen für die Region Gewächshaus (Stil „Cozy Chunky“, STYLE2.md).
[outline, shade, base, light, highlight]. Outline = dunkelste Farbe, leicht lila/blau getönt
(nie Schwarz); Schatten kippen ins Kühle (Türkis/Blau/Magenta), Lichter ins Warme."""

EXTRA = {
    # Beet (Erde, Holzkante)
    "gh_earth":          ["#34182a", "#58303a", "#7c4a44", "#9c6650", "#c08a68"],
    "gh_wood":           ["#3e2a2c", "#7a4a38", "#a8683f", "#cf8f55", "#ecb878"],
    "gh_cream":          ["#5a4458", "#b09ca4", "#e8d8c2", "#f8eedc", "#fffaf0"],

    # Blattwerk
    "gh_leaf":           ["#1b4a3a", "#2b7a4b", "#3f9e4f", "#62c256", "#9be06a"],
    "gh_leaf_deep":      ["#173b4a", "#1f6a52", "#2f8f4a", "#58b852", "#96dc6a"],
    "gh_stem":           ["#24543a", "#2c7a48", "#3f9e4f", "#78c85a", "#b4ec7c"],
    "gh_cuke":           ["#173b3a", "#1f7a48", "#3ab040", "#74dc52", "#c8ff90"],
    "gh_basil":          ["#1a4a30", "#2e8a3a", "#52b848", "#84dc58", "#c4f47c"],
    "gh_eggplant_leaf":  ["#1a3b4a", "#25605e", "#35886c", "#58b088", "#98e0b0"],
    "gh_zucchini_leaf":  ["#173b4a", "#25746a", "#38a070", "#68cc86", "#b0f4b4"],
    "gh_pea":            ["#17404a", "#1f7a5a", "#3aa86a", "#6cd48c", "#b8f4b8"],
    "gh_carrot_leaf":    ["#173b3a", "#1f7a48", "#38a848", "#6ad050", "#aef07a"],
    "gh_lettuce":        ["#1b4a3a", "#3a9a44", "#74d04c", "#a8ec68", "#e0ffa0"],
    "gh_lettuce_heart":  ["#2a5a3a", "#58b04a", "#a0e060", "#d0f888", "#f8ffc0"],
    "gh_lettuce_red":    ["#3a0e38", "#7a1e5a", "#b83a6a", "#e06888", "#ffb0c0"],
    "gh_corn_leaf":      ["#1a4a3a", "#2b8a4b", "#4cb050", "#7ad45a", "#b4f07a"],
    "gh_corn_husk":      ["#1f5a3a", "#3a9a48", "#6cc850", "#9ce86a", "#d0ffa0"],
    "gh_rosemary":       ["#17403a", "#25705a", "#3a9878", "#68c498", "#a8f0c8"],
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
    "gh_zucchini":       ["#0e3a3a", "#1a6a46", "#2a9a48", "#58c850", "#b8f48a"],

    # Kürbis, Melone
    "gh_pumpkin_orange": ["#6a1e2a", "#c24020", "#f27a2a", "#ffa840", "#ffe08a"],
    "gh_pumpkin_green":  ["#16384a", "#1f6a5a", "#34966a", "#62c488", "#a8f0b8"],
    "gh_pumpkin_beige":  ["#5a3a3a", "#b88a56", "#e6b878", "#f8d9a0", "#fff2cc"],
    "gh_butternut":      ["#6a4422", "#b07a40", "#dca462", "#f0c688", "#fae4b8"],
    "gh_melon":          ["#2a5a3a", "#4a9a50", "#8cd060", "#c0ec84", "#eaffb8"],
    "gh_melon_stripe":   ["#103a30", "#1c6a44", "#2a9650", "#40c060", "#7ee080"],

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
    "gh_pea_pod":        ["#1b4a2a", "#3a9a30", "#6ccc3c", "#a0ec58", "#e0ffa0"],
}
