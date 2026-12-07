// Gewächshaus – Zeichenwerkzeug und Palette im Stil „Cozy Chunky“ (art/STYLE2.md).
//
// Baut auf dem Wald-Werkzeug auf (wald_kit.js: Masken, Cell-Shading, Blattklumpen – nur benutzt,
// nicht verändert) und ergänzt:
//   G        – eigene Rampen des Gewächshauses [outline, shade, base, light, highlight]
//   obj()    – Hintergrund-Objekt als roher Pixelpuffer (Sp), gecacht → stamp() in den Hintergrund-Buf
//   rawTree  – die Waldbäume als rohe Pixel (für die Baumreihe hinter dem Glas)
// Alles ist rein (läuft auch in Node, ohne Canvas).
import { hexToRgb } from '../palette.js';
import { P, Sp, Mask, paint, clump, rimTone, flat, mixc, rng, SHADOW } from './wald_kit.js';
import { TREE_BUILD, TREE_DIMS } from './wald_trees.js';

export { P, Sp, Mask, paint, clump, rimTone, flat, mixc, rng, SHADOW, TREE_BUILD, TREE_DIMS };

const hx = (a) => a.map(hexToRgb);

/** Gewächshaus-Rampen (zusätzlich zu P aus dem Wald). */
export const G = {
  frame: hx(['#2b3048', '#8a93a8', '#d4dad0', '#eef1e6', '#ffffff']), // cremeweiß gestrichene Sprossen
  glass: hx(['#2b3048', '#6fb2c2', '#a2dce4', '#cdf2f2', '#f4ffff']),
  brick: hx(['#3e2234', '#74384a', '#a0505a', '#be7070', '#dc9a92']), // Backstein, ins Rosé/Weinrote gekühlt
  brickB: hx(['#3a2a3e', '#645064', '#8e6e78', '#aa8c92', '#cdb2b4']), // staubiger Mauve-Stein
  brickC: hx(['#2e3448', '#56627c', '#7e8ea2', '#a2b2c0', '#cad6de']), // blaugrauer Klinker
  walnut: hx(['#382a34', '#684a4a', '#8c6a58', '#b08e70', '#d6bc98']), // gedecktes Nussholz für Beete
  panel: hx(['#2c4044', '#4a7a70', '#78a894', '#a2cbb0', '#d2eacc']), // salbeigrüne Wandpaneele
  timber: hx(['#33283a', '#665056', '#8c7266', '#b09484', '#d4bca8']), // gedecktes, kühles Holz für Möbel
  plank: hx(['#4a3844', '#8c7468', '#bca68a', '#d6c4a4', '#eee2c4']), // helle Eiche
  tile: hx(['#444e50', '#86a096', '#b6cbb8', '#d4e2cc', '#eef4e0']), // Creme/Grün-Grau
  soil: hx(['#2a1a24', '#4a2e2c', '#6a4232', '#865a40', '#a67852']),
  zinc: hx(['#2e3448', '#62708a', '#8e9cb0', '#b8c4d2', '#e4ecf2']),
  mint: hx(['#1c3a3e', '#2f6a5e', '#3f8f72', '#62b48c', '#9ad8ac']),
  sky: hx(['#1c3a5a', '#3a78a8', '#5fa8d4', '#8ccbe8', '#c8ecf8']),
  sand: hx(['#5a4034', '#a8825e', '#d0ae82', '#e6cca0', '#f6e6c4']),
  sage: hx(['#24403a', '#4a7460', '#6e9a7c', '#94bc98', '#c2e0b8']),
  tabby: hx(['#4a2418', '#9a4a1e', '#d27a34', '#eca45a', '#f8d494']),
  plaid: hx(['#3a2440', '#7a3a4a', '#b0544e', '#d47c62', '#f0b08a']),
  mustard: hx(['#5a3a14', '#a8741e', '#d8a43a', '#ecc45a', '#f8e49a']),
};
export const GROUT = mixc(G.tile[4], G.sand[3], 0.5);

// --- Objekte als rohe Pixel ---------------------------------------------------------------------

const OBJ = new Map();
/** Gecachtes Hintergrund-Objekt: build() → {sp, ax, ay}. */
export function obj(key, build) {
  let o = OBJ.get(key);
  if (!o) { o = build(); OBJ.set(key, o); }
  return o;
}

/** Objekt in den Hintergrund-Buf kopieren (Anker bei x, y; flip = gespiegelt um den Anker). */
export function stamp(b, o, x, y, flip = false) {
  const { sp, ax, ay } = o, d = sp.d, g = sp.gd, w = sp.w;
  x = Math.round(x); y = Math.round(y);
  for (let j = 0; j < sp.h; j++) {
    const wy = y - ay + j;
    if (wy < 0 || wy >= b.H) continue;
    for (let i = 0; i < w; i++) {
      const k = (j * w + i) * 4;
      if (!d[k + 3]) continue;
      const wx = flip ? x + ax - i : x - ax + i;
      if (wx < 0 || wx >= b.W) continue;
      const c = [d[k], d[k + 1], d[k + 2]];
      if (g && g[k + 3]) b.glow(wx, wy, [g[k], g[k + 1], g[k + 2]], false);
      b.set(wx, wy, c);
    }
  }
}

/** Builder, die ein fertiges Sprite liefern (sp.finish), als rohe Pixel abgreifen. */
export function raw(build) {
  const f = Sp.prototype.finish;
  let out = null;
  Sp.prototype.finish = function (ax, ay) { out = { sp: this, ax, ay }; return out; };
  try { build(); } finally { Sp.prototype.finish = f; }
  return out;
}
export const rawTree = (kind, v) => obj(`tree|${kind}|${v}`, () => raw(() => TREE_BUILD[kind](v)));

/** Weicher Bodenschatten (grau-lila, flach) als Ellipse in den Buf. */
export function shade(b, x, y, rx, ry, t = 0.32, skip = null) {
  for (let py = Math.floor(y - ry); py <= Math.ceil(y + ry); py++)
    for (let px = Math.floor(x - rx); px <= Math.ceil(x + rx); px++) {
      const d = ((px + 0.5 - x) / rx) ** 2 + ((py + 0.5 - y) / ry) ** 2;
      if (d < 1 && !(skip && skip(px, py))) b.mixAt(px, py, SHADOW, t);
    }
}

/** Kasten-Maske (x, y, w, h) mit optional abgerundeten Ecken. */
export function box(M, x, y, w, h, round = 0) {
  M.rect(x, y, w, h);
  if (round) for (const [cx, cy] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) M.del(cx, cy);
  return M;
}

/** Kleine Blüte (5 Pixel + Mitte). */
export function bloom(sp, x, y, ramp, mid = P.gelb[3]) {
  sp.put(x - 1, y, ramp[3]); sp.put(x + 1, y, ramp[2]); sp.put(x, y - 1, ramp[4]); sp.put(x, y + 1, ramp[2]); sp.put(x, y, mid);
}

/** Blatt (3 × 2 px mit Outline). */
export function leaf(sp, x, y, ramp = P.laub) {
  for (const [dx, dy] of [[-1, 0], [2, 0], [0, -1], [1, -1], [0, 1], [1, 1]]) sp.put(x + dx, y + dy, ramp[0]);
  sp.put(x, y, ramp[3]); sp.put(x + 1, y, ramp[2]);
}

/** Grashalm von (x, y) nach oben. */
export function blade(sp, x, y, len, lean, ramp = P.gras) {
  for (let i = 0; i < len; i++) {
    const t = i / Math.max(1, len - 1);
    sp.put(Math.round(x + lean * t * t), y - i, i === len - 1 ? ramp[4] : i < 2 ? ramp[1] : ramp[lean < 0 ? 3 : 2]);
  }
}

/** Ton für Bretter/Kästen: oben hell, links Licht, rechts/unten Schatten. */
export const boxTone = (x0, y0, w, h) => (x, y) => {
  if (y === y0) return 4;
  if (x === x0) return 3;
  if (x === x0 + w - 1 || y === y0 + h - 1) return 1;
  return 2;
};
