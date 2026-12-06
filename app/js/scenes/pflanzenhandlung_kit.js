// Pflanzenhandlung – Palette und Zeichenhilfen im Stil „Cozy Chunky“ (art/STYLE2.md).
//
// Alle Farben der Szene kommen aus den 5er-Rampen hier ([outline, shade, base, light, highlight]):
// saturiert und warm, Schatten mit Farbverschiebung ins Lila/Blau, Outline nie Schwarz.
// PA ist ein PixelArt, dessen Ebenen alte Rampennamen ('wood', 'leaf', 'petal_red' …) auf diese
// Palette umlenken – so haben auch kleine Deko-Teile dieselben Farben wie Hintergrund und Möbel.
// Rein (läuft auch in Node).
import { PixelArt } from '../pixelart.js';
import { hexToRgb } from '../palette.js';

/** Hex-Rampen (für PixelArt-Ebenen). Namen = Bedeutung in der Szene. */
export const HX = {
  // Holz
  holz: ['#3e2a2c', '#7a4a38', '#a8683f', '#cf8f55', '#ecb878'],
  dunkelholz: ['#2c1c2a', '#4c2c32', '#6c3e38', '#8e5844', '#b07a56'],
  balken: ['#2a1a28', '#46283a', '#5e3640', '#7a4a4a', '#9a6658'], // Fachwerk-Balken (rotbraun-lila)
  // Wände / Putz / Tapeten
  creme: ['#5a4450', '#c0a090', '#e8d2b4', '#f6e6ca', '#fff6e2'],
  salbei: ['#2c4a48', '#5c8a76', '#84b08a', '#a8cca0', '#d2eabe'],
  rose: ['#5a2c44', '#b86880', '#e2949e', '#f2b8b2', '#fde0d4'],
  ocker: ['#5a3424', '#c07a34', '#e8a64a', '#f6c86a', '#fee6a0'],
  petrol: ['#1a3a4c', '#2a6a7a', '#3a9290', '#5cb8a8', '#98dcc6'],
  himmelblau: ['#2a3c66', '#5a7cb4', '#88acd8', '#b0cee8', '#dcecf8'],
  // Stein / Dach
  ziegel: ['#34283e', '#5c4660', '#7e5f6a', '#a77a76', '#c99a86'], // Dach lila-braun
  ziegel2: ['#2c2442', '#4a3e64', '#68587c', '#8a7898', '#b29cb6'], // Dach lila-blau (Nachbarn)
  backstein: ['#4a2234', '#8e4038', '#b85a44', '#d87c5a', '#f0a47a'],
  stein: ['#2e2d3e', '#5c5c6e', '#86868f', '#adadb4', '#d6d6d8'],
  pflaster: ['#3c3044', '#76667a', '#a2908e', '#c4b0a2', '#e2d2bc'],
  kopf: ['#3a2c40', '#66566a', '#8a7a86', '#ab9aa0', '#cdbcb8'],
  // Pflanzen / Natur
  gras: ['#24543a', '#3a8244', '#62ad48', '#8fcf5a', '#c1ec7c'],
  laub: ['#1b4a3a', '#2b7a4b', '#3f9e4f', '#62c256', '#9be06a'],
  laubK: ['#1a3b4a', '#25695f', '#2f8f6a', '#4fb585', '#86d6a0'],
  moos: ['#1f4a30', '#3a7a3a', '#6aa83e', '#98cc52', '#c4e872'],
  stiel: ['#24402c', '#3a6a3a', '#5a9444', '#86b858', '#b0d870'],
  erde: ['#33202a', '#583830', '#7a5038', '#9a6a48', '#bc8a60'],
  terra: ['#4e2828', '#8e4a30', '#b9683a', '#d98a4c', '#f0b070'],
  // Material
  messing: ['#5a3418', '#a06a22', '#d8a032', '#f2cc5a', '#fff0a6'],
  zink: ['#2a3450', '#56688a', '#8aa0ba', '#b8cada', '#e8f2f8'],
  glas: ['#24486a', '#3f80b0', '#6cb0dc', '#a2d4ee', '#e2f6fc'],
  wasser: ['#1c4e72', '#2f86a8', '#3fb2d0', '#7ad6e8', '#c8f4f6'],
  tafel: ['#18282e', '#22383a', '#2c4a46', '#3c5e54', '#58806c'],
  kraft: ['#5a3428', '#a06c48', '#cc9a68', '#e4ba88', '#f6dcae'],
  korb: ['#5a3418', '#9a6430', '#c8924a', '#e0b468', '#f4d890'],
  leinen: ['#6a5a6c', '#b8a8b0', '#e0d4cc', '#f4ece2', '#fffaf2'],
  eisen: ['#1c1626', '#2e2438', '#443850', '#5e5068', '#82748c'],
  // Akzente
  rot: ['#5a1830', '#a82a3c', '#e04a4a', '#f47a64', '#fcb494'],
  orange: ['#5a2418', '#b8521e', '#ec7e30', '#f8a858', '#fdd490'],
  gelb: ['#6a4614', '#c98a1e', '#f0be3a', '#f8dc6a', '#fdf2a8'],
  weiss: ['#5e587a', '#aaa4c4', '#dcd8ec', '#f4f2fa', '#ffffff'],
  lila: ['#3c2468', '#7a4cac', '#a878d4', '#c8a0ec', '#e6ccfa'],
  blau: ['#1c2a5a', '#2f4a9a', '#4a6cd0', '#7a9cec', '#b4ccf8'],
  rosa: ['#5a2238', '#b0507a', '#e07ca0', '#f4a8c4', '#fcd6e4'],
  tuerkis: ['#0e4a46', '#1a8078', '#38c8b0', '#7aecd0', '#d4fff0'],
  lampe: ['#6a4a14', '#d89a30', '#ffcf6a', '#ffe9a0', '#fffbe0'],
  // Tiere
  tabby: ['#4a2418', '#a0522a', '#dc8240', '#f4ac64', '#fcd8a0'],
  grau: ['#262838', '#4e5068', '#787c96', '#a2a6bc', '#d0d2e0'],
  schwarz: ['#1a1424', '#2a2236', '#3a3048', '#524660', '#6e6080'],
  spatz: ['#3e2830', '#7a5040', '#a87a58', '#c89c74', '#e8c49a'],
  wolke: ['#6c80b8', '#a4b8e2', '#d4e2f6', '#eef4fc', '#ffffff'],
};

/** RGB-Rampen (für Buf). */
export const RG = Object.fromEntries(Object.entries(HX).map(([k, v]) => [k, v.map(hexToRgb)]));

/** Alte Rampennamen → neue Palette. */
const MAP = {
  wood: HX.holz, leaf: HX.laub, leaf_deep: HX.laubK, leaf_sage: HX.salbei, stem: HX.stiel, moss: HX.moos, wa_moos: HX.moos,
  soil: HX.erde, terracotta: HX.terra, cream: HX.creme, dark: HX.eisen, lamp: HX.lampe, glow: HX.lampe, stone: HX.stein,
  petal_red: HX.rot, cap_red: HX.rot, rot: HX.rot, petal_orange: HX.orange, petal_pink: HX.rosa, petal_white: HX.weiss,
  petal_yellow: HX.gelb, gelb: HX.gelb, petal_blue: HX.blau, petal_purple: HX.lila, bw_skyblue: HX.wasser, bw_white: HX.weiss,
  bw_russet: HX.orange, bw_dandelion: HX.gelb, gh_butternut: HX.kraft, gh_pumpkin_beige: HX.leinen, gh_earth: HX.erde,
  gh_corn_kernel: HX.gelb, ph_pot_slate: HX.ziegel2, wa_glow: HX.tuerkis,
};
export const ramp = (r) => (typeof r === 'string' ? HX[r] || MAP[r] || HX.laub : r);

/** PixelArt mit Palettenumlenkung. */
export class PA extends PixelArt {
  layer(r, opts = {}) { return super.layer(ramp(r), opts); }
}

/** Bodenschatten (STYLE2 Regel 6): grau-lila, ~35 %. */
export const SHADOW = [91, 84, 112];
export const SHADOW_CSS = '91,84,112';

export const mixc = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];

/** Ganzzahliger Hash 0..1 (ohne Rauschen-Optik: nur für Ton-Wahl ganzer Flächen). */
export function h01(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
