# Wurzelwerk – Stilbibel 2 („Cozy Chunky“, Dezember 2026)

Ziel: Der Look von Cozy-Farming-Pixel-Art (Stardew-Valley-Familie, moderne Indie-Pixel-Art-Illustrationen). Referenzen des Nutzers (Niklas) – bitte ansehen: `/home/claude/ref2/*.jpg` (7 Bilder)
(Haus im Wald mit Herbstbäumen und Felsen; Beerensträucher; Topfpflanzen-Raster mit Terrakotta-Töpfen; Fichte/Farn/Stein/Baumstumpf; „Tailside“-Zimmerpflanzen; drei Fichten; Cottage mit Efeu, Bach und Trittsteinen).
Es wird NUR das Gefühl und die Zeichenweise übernommen, keine Motive/Figuren kopiert.

## Warum der bisherige Stand „nach einem anderen Spiel“ aussah
Zu dunkel und erdig, viel Körnung/Dithering/Speckles auf Böden und Himmel, weiche Baumkronen-Flecken ohne Outline, Schatten nur „dunkler“ statt Farbverschiebung.

## Verbindliche Regeln

1. **Saturiert und leuchtend.** Gras = frisches Gelbgrün, Licht = warmes Gelb, Schatten kippen ins Blau/Türkis/Lila (Farbverschiebung), nicht einfach dunkler. Tagsüber freundlich und hell; die Nacht bleibt dunkler, aber nie schwarz.
2. **Saubere Formen, kein Rauschen.** Objekte bestehen aus 3–4 klaren Tönen in zusammenhängenden Flächen (Cell-Shading). Kein Dithering und keine zufällige Körnung auf Böden, Himmel, Wänden. Textur nur gezielt: einzelne Grasbüschel, Blütenpunkte, Steine, Wegkanten, Maserung als wenige klare Linien. Große Flächen sind ruhig.
3. **Farbige Outline um alles** (Bäume, Büsche, Blätter-Klumpen, Steine, Möbel, Häuser, Pflanzen, Pilze): immer die dunkelste Farbe der jeweiligen Rampe (leicht lila/blau-getönt), nie reines Schwarz. 1 px.
4. **Laub als Büschel.** Blätter/Nadeln bilden gezackte Klumpen mit hellen Spitzen oben links (Licht oben links); Bäume mit gestaffelten Ästen (Fichte) bzw. Blattklumpen (Laubbaum), Stamm mit 3 Tönen und Wurzelanlauf. Keine weichen Wolken-Kronen.
5. **Lesbarkeit zuerst:** wenige große, klar lesbare Formen statt vieler kleiner. Silhouetten funktionieren auch bei 1×.
6. **Boden-Schatten:** weicher ovaler Schatten in Grau-Lila `#5b5470` (Alpha ~35 %) rechts unten unter jedem Objekt/Pflanze, keine harten schwarzen Schatten.
7. **Dichte, erzählende Szenen:** zusammengehörige Gruppen (Haus + Efeu + Blumenkasten + Stein + Fass), Wege mit klaren Kanten, Bach mit Trittsteinen, Bäume als Rahmen, Moos auf Steinen und Dächern, gezielte Herbst-Akzentbäume (orange) im Wald. Außen herum darf eine Vignette dunkeln.
8. **Größenverhältnisse (wichtig):** Bäume sind groß und hoch (Fichte ≈ 40–48 px breit, 80–110 px hoch; Laubbaum ≈ 56–72 px breit, 80–100 px hoch). Pflanzen sind klein dagegen. **Pilze sind klein** (Stufe 5 höchstens ≈ 16–18 px hoch, Gruppen aus 2–3 kleinen Pilzen erlaubt), Farne ≈ 22 px, Beersträucher ≈ 24 px, Blumen ≈ 20–24 px. Kein Pilz ist je größer als ein Baumstumpf-Durchmesser. Pflanzen-Sprites bleiben 32×32-Frames (unten mittig), aber der sichtbare Inhalt füllt den Frame nur dort ganz aus, wo es die Art verlangt.
9. **Pflanzen-Sprites (Wald-Probe, später alle):** Topf-/Boden-Fuß nur wo nötig; Terrakotta-Töpfe mit 3 warmen Tönen und runder Kante; große gut lesbare Blüten/Früchte; Beeren groß und glänzend mit Highlight-Pixel (siehe Beerensträucher-Referenz); Blätter mit hellen Spitzen. Variantenfarben bleiben erhalten.
10. **Animation sparsam** (Regeln aus SZENEN.md bleiben): keine frei umherfliegenden Objekte ohne Ort; Lichtstrahlen nur, wenn sie sichtbar aus einer Baumkrone/einem Fenster kommen; Schmetterlinge nur an Blumen.

## Paletten-Rampen (outline, shade, base, light, highlight) – gesampelt/abgeleitet aus den Referenzen

| Name | outline | shade | base | light | highlight |
|---|---|---|---|---|---|
| gras | #24543a | #3a8244 | #62ad48 | #8fcf5a | #c1ec7c |
| laub (Büsche/Laubbäume) | #1b4a3a | #2b7a4b | #3f9e4f | #62c256 | #9be06a |
| laub_kuehl (Schattenlaub) | #1a3b4a | #25695f | #2f8f6a | #4fb585 | #86d6a0 |
| fichte (blaugrün) | #173b52 | #1f6a78 | #2f8f86 | #4fb5a4 | #86d6bf |
| fichte_lila (Schatten) | #3c2d52 | #5a4a6e | #3c8a5a | #78c77a | #a8e090 |
| herbst | #7a2e22 | #b8532a | #e0803a | #f0a64e | #f8cf74 |
| stamm | #3a2430 | #6e3d2e | #96593a | #b87a4c | #d9a066 |
| stein | #2e2d3e | #5c5c6e | #86868f | #adadb4 | #d6d6d8 |
| moos | #1f4a30 | #3a7a3a | #6aa83e | #98cc52 | #c4e872 |
| erde_weg | #5a3434 | #8f5e48 | #b4805e | #cfa07a | #e6c398 |
| wasser | #1c4e72 | #2f86a8 | #3fb2d0 | #7ad6e8 | #c8f4f6 |
| terrakotta | #4e2828 | #8e4a30 | #b9683a | #d98a4c | #f0b070 |
| ziegel_dach (lila-braun) | #34283e | #5c4660 | #7e5f6a | #a77a76 | #c99a86 |
| holz_warm | #3e2a2c | #7a4a38 | #a8683f | #cf8f55 | #ecb878 |
| pilz_rot / pilz_braun / pilz_gelb | je eine eigene Rampe, kräftig, mit weißen Punkten (Fliegenpilz) |
| beere_blau | #1c2a5a | #2f3f8f | #4a5cc0 | #7a80e0 | #b4b8f4 |

Nacht: Das bestehende Grading bleibt (kühl, dunkel), aber Leuchtendes bleibt hell und die Nachtfarbe ist ein dunkles Blau/Violett, kein Schwarz.

## Prüfen
- Vorher/Nachher-Screens und Referenz-Vergleich: sieht es „aus einem Guss“ mit den Referenzbildern aus? Keine Körnung, klare Outline, leuchtende Farben, richtige Größenverhältnisse.
- Tests: `node --test app/tests/*.test.mjs` grün; `python3 tools/check_overflow.py` 0 Verstöße.
