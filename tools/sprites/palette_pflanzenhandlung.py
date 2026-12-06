"""Zusatzrampen der Region Pflanzenhandlung – Stil „Cozy Chunky“ (STYLE2.md).

Je Rampe: [outline, shade, base, light, highlight]. Outline = dunkelste Farbe, kühl
(blau/lila/türkis) getönt, nie Schwarz. Schatten kippen ins Blau/Türkis, Lichter ins
warme Gelbgrün. Alles gesättigt; Muster-Rampen (Adern, Streifen) leuchten hell.
"""

EXTRA = {
    # --- Töpfe & Erde ---------------------------------------------------------
    "ph_terra":        ["#4a2230", "#8e4a34", "#bc683c", "#dc8c4e", "#f8b878"],
    "ph_soil":         ["#2e1a30", "#442a38", "#5c3c40", "#7a5650", "#9a7460"],
    "ph_pot_slate":    ["#2a2a50", "#4a4e80", "#6c76a4", "#98a4c8", "#cad4ec"],
    "ph_pot_cream":    ["#6a4458", "#c09488", "#ecd0b0", "#fce8c6", "#fffaea"],
    "ph_pot_sage":     ["#27484a", "#477e72", "#72b094", "#a2d8ae", "#d4f6d0"],
    "ph_moss":         ["#1f4a30", "#3a7a3a", "#6aa83e", "#98cc52", "#c4e872"],
    "ph_spine":        ["#7a5a50", "#d8b494", "#f8e4b8", "#fff4d0", "#ffffff"],

    # --- Blütenfarben (Varianten tauschen diese Rampen) -------------------------
    "ph_petal_red":    ["#5a0e30", "#b01c3a", "#e83a3a", "#ff6a4a", "#ffac84"],
    "ph_petal_orange": ["#62201c", "#c04a1c", "#f27a24", "#ffa83c", "#ffd878"],
    "ph_petal_yellow": ["#6a4410", "#c8941c", "#f6c830", "#ffe45a", "#fff6a0"],
    "ph_petal_pink":   ["#6a1a50", "#c8447c", "#f078a8", "#ffa8c8", "#ffd8e8"],
    "ph_petal_white":  ["#4e4a78", "#a49ccc", "#e8e0f4", "#fcf8ff", "#ffffff"],
    "ph_petal_purple": ["#34166a", "#6a3aac", "#9a62d8", "#c08cf0", "#e6c4ff"],
    "ph_petal_blue":   ["#1c2a7a", "#3048c0", "#4c78ec", "#7cacff", "#bcdcff"],

    # Alocasia Black Velvet: tiefes Blaugrün, leuchtend weiße Adern, rötlicher Neuaustrieb
    "ph_velvet":       ["#0b1f2e", "#0f3a40", "#17604f", "#24865a", "#46b46c"],
    "ph_velvet_new":   ["#4a1a3a", "#8a2e48", "#c8483c", "#ee7a4a", "#ffb878"],
    "ph_vein_white":   ["#5a9a88", "#9ad4c0", "#d8f8e4", "#f2fff0", "#ffffff"],

    # Alocasia Dragon Scale: silbriges Mint, dunkelgrüne Adern; junge Blätter grüner
    "ph_silver":       ["#1f4a56", "#4c8c94", "#86c4b0", "#b4e6c4", "#e6ffe0"],
    "ph_silver_vein":  ["#0f3a3a", "#1a5e48", "#2e8a54", "#4cb060", "#80d878"],
    "ph_dragon_young": ["#1b5a4a", "#2f9060", "#58c070", "#8ee080", "#c8f8a0"],

    # Jewel Alocasia: sattes Grün, helle Felder, tiefe dunkle Adern
    "ph_jewel":        ["#0e3a38", "#1c6a48", "#2f9e4a", "#54c455", "#94e868"],
    "ph_jewel_light":  ["#2a7a58", "#4cae6c", "#7ad07a", "#a8ea8e", "#d8fcb4"],
    "ph_jewel_dark":   ["#082a2a", "#0e4a38", "#146a42", "#1c8850", "#2ca862"],

    # Mask Alocasia: glänzend dunkles Blaugrün, helle Adern
    "ph_mask":         ["#0c2a36", "#13524a", "#1e7a58", "#36a468", "#62d082"],
    "ph_mask_vein":    ["#3a8a7a", "#78c8a8", "#b4f0c8", "#dcfce4", "#ffffff"],

    # Calathea orbifolia: hellgrün + silbrige Streifen
    "ph_cal_orb":      ["#1a4a44", "#2a7e58", "#46ac52", "#74d062", "#b0f080"],
    "ph_cal_stripe":   ["#5aa88a", "#8ad4a4", "#bcf0b8", "#dcfccc", "#f4ffe0"],

    # Calathea lancifolia: hellgrün, dunkle Flecken, purpurne Unterseite
    "ph_cal_lan":      ["#1b4a3e", "#2e8456", "#54b24e", "#84d462", "#bcf27e"],
    "ph_cal_spot":     ["#0e3a30", "#175a3a", "#22784a", "#2e9458", "#48b470"],
    "ph_cal_purple":   ["#34204e", "#62388a", "#8e56b0", "#b57cc8", "#e0aee8"],

    # Kaktus
    "ph_cactus":       ["#17404a", "#2a7a5e", "#44ac62", "#72d070", "#b4f08a"],

    # Echeverie (blaugrüne Rosette, rosa Spitzen)
    "ph_echev":        ["#2a4a66", "#3a7898", "#58a8b0", "#82d0c0", "#c0f4d8"],
    "ph_echev_l":      ["#3a6a88", "#5498a8", "#7cc8bc", "#a8e8cc", "#d8fff0"],
    "ph_echev_pink":   ["#6a2048", "#b04464", "#e07088", "#f8a0aa", "#ffd0d0"],
    "ph_echev_dk":     ["#2a4666", "#3a7898", "#58a8b0", "#82d0c0", "#c0f4d8"],   # Außenblätter
    "ph_echev_in":     ["#3a6a88", "#5498a8", "#7cc8bc", "#a8e8cc", "#d8fff0"],   # Innenblätter
    "ph_echev_pup":    ["#2a4666", "#5498a8", "#7cc8bc", "#a8e8cc", "#d8fff0"],   # Ableger

    # Pilea: frisches, glänzendes Grün
    "ph_pilea":        ["#17483a", "#2a8a48", "#46b84a", "#78dc58", "#c4fa8c"],

    # Strelitzie: blaugrüne Blätter, gelbgrüne Mittelrippe; Blütenscheide grün-purpur
    "ph_strel":        ["#143e4a", "#24705e", "#3a9c68", "#62c47a", "#a0ea9a"],
    "ph_strel_rib":    ["#4e7a3a", "#86b04a", "#bede62", "#dcf488", "#f4ffb8"],
    "ph_strel_spathe": ["#3a1e4e", "#5a3e72", "#4e8a58", "#7cbc64", "#b4e48a"],

    # Bonsai: warme Rinde, glasierte Schale
    "ph_bark":         ["#34202e", "#5e3a40", "#8a5a48", "#b8825a", "#e0b07e"],
    "ph_bonsai_dish":  ["#1a3250", "#2a5a7a", "#3e86a0", "#68b4c0", "#a8e0e0"],
    "ph_bonsai_leaf":  ["#1b4a3a", "#2b7a4b", "#3f9e4f", "#62c256", "#9be06a"],

    # Venusfliegenfalle: frisches Gelbgrün, rote Falleninnenseite
    "ph_vft":          ["#1c4a30", "#357a34", "#5eae3c", "#92d44c", "#cef272"],
    "ph_vft_red":      ["#4a1038", "#8e1e40", "#d03a40", "#ee6a4a", "#ffa070"],

    # Orchidee (Phalaenopsis)
    "ph_orchid_leaf":  ["#123e3a", "#1e6e48", "#2e9a4c", "#52c25a", "#92ea7c"],
    "ph_orchid_root":  ["#4a5e5e", "#80a09a", "#b0d0c0", "#d4ecdc", "#f2fff4"],
    "ph_orchid_lip":   ["#4a1048", "#841a5e", "#c0307a", "#e45a98", "#ffa0c8"],
    "ph_bamboo":       ["#5a3a20", "#8e6a30", "#bc9444", "#e0be64", "#f8e898"],
    "ph_stem":         ["#1c4a3a", "#2f8044", "#58b04c", "#8ad656", "#c4f27c"],

    # Efeutute (Pothos)
    "ph_pothos":       ["#17443a", "#2a8248", "#48b048", "#7ad458", "#bcf47c"],
    "ph_pothos_var":   ["#7a6a20", "#c4a830", "#ecd04a", "#f8e878", "#fffab0"],
    "ph_vine":         ["#2a5a3a", "#3e8a40", "#66b44a", "#9ad85c", "#c8f27c"],

    # Gummibaum: dunkles, glänzendes Grün, helle Mittelrippe, rote Blattscheide
    "ph_ficus":        ["#0c2a36", "#145248", "#1f7a54", "#38a468", "#8ae0a0"],
    "ph_ficus_rib":    ["#5a7a3a", "#98b44e", "#c8dc6c", "#e4f294", "#f8ffc4"],
    "ph_ficus_sheath": ["#4a1038", "#8e1e48", "#cc3c52", "#ee6a6a", "#ffa890"],
    "ph_ficus_trunk":  ["#34202e", "#5e4040", "#8a6450", "#b49066", "#dcba86"],

    # Bogenhanf: blaugrün mit hellen Querbändern, gelber Rand
    "ph_sans":         ["#12384a", "#1e6a5e", "#2e9066", "#4cb878", "#86e0a0"],
    "ph_sans_band":    ["#3a7a6a", "#5aa488", "#88cca0", "#b4eebc", "#dcfcd0"],
    "ph_sans_rim":     ["#7a5a14", "#c49a24", "#ecc43a", "#fadc64", "#fff4a0"],

    # Anthurie: glänzend tiefgrüne Blätter, cremegelber Kolben
    "ph_anth_leaf":    ["#0c2c38", "#145a4a", "#1e8454", "#36ac66", "#78d890"],
    "ph_anth_spadix":  ["#7a5a20", "#c4943a", "#ecc058", "#fadc84", "#fff6c0"],

    # Philodendron Pink Princess: dunkles Blaugrün, kräftig rosa Panaschierung
    "ph_pink_leaf":    ["#12263a", "#1c4a4a", "#2a6e52", "#40965e", "#6cc07c"],
    "ph_pink_var":     ["#7a2a52", "#c8508a", "#f080b0", "#ffb0d0", "#ffe0ee"],
    "ph_pink_stem":    ["#4a1a3a", "#823050", "#b44a62", "#d8707c", "#f4a0a0"],
    "ph_moss_pole":    ["#3a2a28", "#5a4a30", "#7e7038", "#a4a050", "#cccc78"],
}
