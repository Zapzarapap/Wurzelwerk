"""Zusatzrampen der Region Pflanzenhandlung – Stil „Elegant“ (STYLE3_PLANTS.md).

Je Rampe: [outline, shade, base, light, highlight]. Heller, frischer, gelblicher Grünton
in den Lichtern (Gelbgrün -> mittleres Grün -> gedämpftes Blaugrün im Schatten). Outline
= ein gedecktes, mittleres Grün/Blau (nie Schwarz, keine dunklen Massen). Blatt: eine
Hälfte LIGHT, die andere BASE; Mittelrippe HIGHLIGHT.
"""

EXTRA = {
    # --- Töpfe & Erde (schlicht, 3 Töne + Lichtkante, gedeckte Outline) ------------
    "ph_terra":        ["#8a4a3c", "#b8663f", "#d98250", "#ee9d68", "#fbc592"],
    "ph_soil":         ["#46303a", "#5c4040", "#74524a", "#90685a", "#ae846c"],
    "ph_pot_slate":    ["#56628a", "#7886b0", "#9ba8cc", "#bfcae4", "#e6edf8"],
    "ph_pot_cream":    ["#a8826e", "#d8b49a", "#f0d8ba", "#fff0d6", "#ffffff"],
    "ph_pot_sage":     ["#487468", "#6ea58c", "#94c8a8", "#bbe2c4", "#e2f6dc"],
    "ph_pot_white":    ["#747c94", "#a8afc4", "#dde0ea", "#f4f6fa", "#ffffff"],
    "ph_pot_pink":     ["#a2566c", "#d4849c", "#eeaabe", "#ffcdd8", "#fff0f2"],
    "ph_pot_blue":     ["#4e6a86", "#7494b0", "#9cb8cc", "#c2d8e4", "#eaf6fa"],
    "ph_moss":         ["#4a7a3c", "#6aa046", "#8cc050", "#aedc66", "#d4f28c"],
    "ph_spine":        ["#9a7a60", "#e0bc9c", "#f8e8c0", "#fff6d8", "#ffffff"],

    # --- Blütenfarben (Varianten tauschen diese Rampen) -------------------------
    "ph_petal_red":    ["#9a2a44", "#d04048", "#f05a48", "#ff8660", "#ffb890"],
    "ph_petal_orange": ["#a2401e", "#d86a22", "#f69030", "#ffb448", "#ffdc84"],
    "ph_petal_yellow": ["#a8741c", "#e0ae26", "#f8d23c", "#ffe864", "#fff8a8"],
    "ph_petal_pink":   ["#a63a70", "#d8649a", "#f290b8", "#ffb4d0", "#ffdcea"],
    "ph_petal_white":  ["#7a76a8", "#b4aedc", "#ece6f6", "#fcf8ff", "#ffffff"],
    "ph_petal_purple": ["#583a98", "#8458c4", "#a87ce0", "#c8a0f4", "#ecd0ff"],
    "ph_petal_blue":   ["#3048a8", "#4c6cd4", "#6c94f0", "#98baff", "#c8e0ff"],

    # Alocasia Black Velvet: tiefes (aber helleres) Blaugrün, helle Adern, rötlicher Neuaustrieb
    "ph_velvet":       ["#2a5a5a", "#33746a", "#468c6c", "#62aa78", "#8ccb94"],
    "ph_velvet_new":   ["#8a3a48", "#c05048", "#e07050", "#f89a62", "#ffc88a"],
    "ph_vein_white":   ["#7ab8a4", "#b4e4cc", "#e0fae8", "#f6fff2", "#ffffff"],

    # Alocasia Dragon Scale: silbriges Mint, grüne Adern; junge Blätter grüner
    "ph_silver":       ["#4c8a8c", "#6aa8a0", "#9ccdb4", "#c4ecc8", "#eeffe2"],
    "ph_silver_vein":  ["#3c7a62", "#4a9a68", "#5eb470", "#7cca78", "#a4e090"],
    "ph_dragon_young": ["#3c8a62", "#56a86a", "#80c874", "#aee48a", "#d6f8a8"],

    # Jewel Alocasia: sattes Grün, helle Felder, dunklere Adern
    "ph_jewel":        ["#2c7a56", "#3e9a58", "#5ab852", "#88d460", "#b8ec78"],
    "ph_jewel_light":  ["#4a9a68", "#6cba70", "#94d47c", "#bcec92", "#e0fcb4"],
    "ph_jewel_dark":   ["#1e5e48", "#2a7a50", "#3a9856", "#52b05a", "#72c868"],

    # Mask Alocasia: glänzend blaugrün, helle Adern
    "ph_mask":         ["#2a6a62", "#34866a", "#48a46c", "#6cc480", "#98e098"],
    "ph_mask_vein":    ["#5aa08a", "#92d4b0", "#c4f2d0", "#e4fce8", "#ffffff"],

    # Calathea orbifolia: hellgrün + silbrige Streifen
    "ph_cal_orb":      ["#2c7a5e", "#43995a", "#66b854", "#90d466", "#bcee80"],
    "ph_cal_stripe":   ["#7abc98", "#a4dcae", "#c8f0c0", "#e2fad0", "#f8ffe8"],

    # Calathea lancifolia: hellgrün, dunkle Flecken, purpurne Unterseite
    "ph_cal_lan":      ["#2c7a5c", "#459a58", "#6cba52", "#98d664", "#c4f080"],
    "ph_cal_spot":     ["#2a6a50", "#2e8454", "#3a9a58", "#4aae60", "#68c470"],
    "ph_cal_purple":   ["#5a3a82", "#7e56a8", "#a074c0", "#c498d4", "#e8c4ec"],

    # Kaktus
    "ph_cactus":       ["#2c7a62", "#42996a", "#62b868", "#8cd472", "#bcee8c"],

    # Echeverie (blaugrüne Rosette, rosa Spitzen)
    "ph_echev":        ["#47808c", "#5e9ca4", "#82bcb4", "#a8dcc4", "#d0f6dc"],
    "ph_echev_l":      ["#5a949c", "#78b2b0", "#9cd0c0", "#bff0d2", "#e6fff2"],
    "ph_echev_pink":   ["#a04664", "#d46c88", "#ee94a4", "#ffb8bc", "#ffdcd8"],
    "ph_echev_dk":     ["#47808c", "#5e9ca4", "#82bcb4", "#a8dcc4", "#d0f6dc"],   # Außenblätter
    "ph_echev_in":     ["#5a949c", "#78b2b0", "#9cd0c0", "#bff0d2", "#e6fff2"],   # Innenblätter
    "ph_echev_pup":    ["#47808c", "#78b2b0", "#9cd0c0", "#bff0d2", "#e6fff2"],   # Ableger

    # Pilea: frisches, glänzendes Grün
    "ph_pilea":        ["#2c7a56", "#44a052", "#68c058", "#94dc66", "#c8f68c"],

    # Strelitzie: blaugrüne Blätter, gelbgrüne Mittelrippe; Blütenscheide grün-purpur
    "ph_strel":        ["#2a6e5a", "#3e8e62", "#5ab06c", "#84cc78", "#b4e690"],
    "ph_strel_rib":    ["#74a04c", "#a0c85a", "#c6e270", "#e0f58e", "#f6ffbc"],
    "ph_strel_spathe": ["#5a3e78", "#7a5c98", "#5e9a60", "#88c470", "#b8e690"],

    # Bonsai: warme Rinde, glasierte Schale
    "ph_bark":         ["#5a3a40", "#7c5448", "#a07458", "#c89a70", "#e8c294"],
    "ph_bonsai_dish":  ["#3a5a7a", "#5a84a4", "#7eaac0", "#a4cad6", "#d0eaf0"],
    "ph_bonsai_leaf":  ["#2c7a56", "#44a052", "#68c058", "#94dc66", "#c8f68c"],

    # Venusfliegenfalle: frisches Gelbgrün, rote Falleninnenseite
    "ph_vft":          ["#38804a", "#52a246", "#78c24e", "#a4de5a", "#d4f67c"],
    "ph_vft_red":      ["#8a2a4c", "#c04048", "#e0605a", "#f48c68", "#ffb890"],

    # Orchidee (Phalaenopsis)
    "ph_orchid_leaf":  ["#2a7258", "#3e9a5a", "#5cb860", "#84d470", "#b0ee8a"],
    "ph_orchid_root":  ["#6a8a84", "#98b8ac", "#bcd8c8", "#dcf0e0", "#f6fff8"],
    "ph_orchid_lip":   ["#8a2e70", "#bc4890", "#da68a8", "#f090c4", "#ffbcdc"],
    "ph_bamboo":       ["#8a6a3c", "#b4924a", "#d4b05c", "#ecca78", "#fae8a8"],
    "ph_stem":         ["#3a8454", "#5aa850", "#80c458", "#a8de66", "#d0f488"],

    # Efeutute (Pothos)
    "ph_pothos":       ["#2c7a56", "#44a052", "#68c058", "#94dc66", "#c8f68c"],
    "ph_pothos_var":   ["#a89030", "#d4b83c", "#eed458", "#f8ea84", "#fffcb8"],
    "ph_vine":         ["#3a8a52", "#58aa52", "#80c658", "#a8de68", "#cef48c"],

    # Gummibaum: glänzendes Grün, helle Mittelrippe, rote Blattscheide
    "ph_ficus":        ["#2a6e5a", "#3a8c60", "#52a866", "#78c47a", "#a6e0a0"],
    "ph_ficus_rib":    ["#88a850", "#b0cc5e", "#d0e478", "#e8f698", "#f8ffc4"],
    "ph_ficus_sheath": ["#8a3050", "#c04858", "#e06a68", "#f4948a", "#ffbca8"],
    "ph_ficus_trunk":  ["#6a4a48", "#8c6a58", "#b08a68", "#d0aa80", "#ecca9c"],

    # Bogenhanf: blaugrün mit hellen Querbändern, gelber Rand
    "ph_sans":         ["#2a6e60", "#3a8c68", "#52a874", "#74c48a", "#9ee0a6"],
    "ph_sans_band":    ["#5a9a84", "#80bc9c", "#a8dab4", "#c8f0cc", "#e4fcdc"],
    "ph_sans_rim":     ["#a88020", "#d8aa2c", "#f0cc48", "#fae070", "#fff4a8"],

    # Anthurie: glänzend frischgrüne Blätter, cremegelber Kolben
    "ph_anth_leaf":    ["#2a6a5e", "#368a62", "#4aa868", "#6cc47c", "#98e0a0"],
    "ph_anth_spadix":  ["#a8802c", "#d8aa48", "#f0cc68", "#fae08c", "#fff8c8"],

    # Philodendron Pink Princess: blaugrün, kräftig rosa Panaschierung
    "ph_pink_leaf":    ["#2a5e62", "#347a62", "#468e68", "#62aa76", "#8ac690"],
    "ph_pink_var":     ["#a8407a", "#d4649c", "#f090bc", "#ffb8d4", "#ffe0ee"],
    "ph_pink_stem":    ["#8a3a58", "#b4546a", "#d07480", "#e8949a", "#f8b8b8"],
    "ph_moss_pole":    ["#5a4a38", "#7a6a40", "#9e9250", "#bcb468", "#d8d490"],
}
