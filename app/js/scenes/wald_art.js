// Wald – Sprites (Teile) im Stil „Cozy Chunky“ (art/STYLE2.md): farbige Outline, Cell-Shading,
// frische Farben, Licht oben links. Bäume liegen in wald_trees.js, Werkzeug in wald_kit.js.
// Layout und Boden: wald.js. Alle Maße stehen in SZ = [Breite, Höhe, ankerX, ankerY] (Anker = Fußpunkt).
import { PixelArt, OUTLINE, SHADE, BASE, LIGHT, HIGH } from '../pixelart.js';
import { fin } from '../scenekit/draw.js';
import { P, Sp, Mask, paint, clump, rimTone, mixc, rng, SHADOW } from './wald_kit.js';
import { TREE_DIMS, TRUNK_W, TREE_BUILD, leaf } from './wald_trees.js';

export { P, TREE_DIMS, TRUNK_W };
export const SHADOW_RGB = SHADOW;

// Rampen für die übernommenen Tiere (PixelArt, Hex)
export const H = {
  deer: ['#4a2a1c', '#8a5430', '#b8804a', '#d8a468', '#f0c890'],
  fox: ['#5a2418', '#b0501e', '#e07a30', '#f4a860', '#fcd8a0'],
  owl: ['#3c2d40', '#6a5a62', '#947c74', '#b8a08c', '#dcc8ae'],
  hedge: ['#3a2a30', '#6a4a40', '#8a6a50', '#a88a64', '#c8aa80'],
  web: ['#6a7068', '#8a9088', '#a4aaa2', '#c0c6bc', '#e4ead8'],
};

export const SZ = {
  hut: [92, 80, 46, 79], fire: [30, 16, 15, 14], bench: [30, 11, 15, 10], woodpile: [30, 22, 15, 21], barrel: [13, 15, 6, 14],
  well: [30, 34, 15, 33], basket: [15, 12, 7, 11], log: [72, 22, 36, 21], stump: [24, 17, 12, 16],
  boulder0: [32, 24, 16, 23], boulder1: [26, 19, 13, 18], boulder2: [17, 12, 8, 11], wetstone: [18, 9, 9, 8],
  sign: [18, 26, 8, 25], lanternpost: [11, 32, 5, 31], washline: [42, 32, 21, 31], chop: [17, 17, 8, 16], bucket: [10, 11, 5, 10],
  stumptable: [20, 22, 10, 21], cairn: [12, 14, 6, 13], brush: [24, 13, 12, 12], fairydoor: [11, 14, 5, 13],
  bush: [30, 20, 15, 19], bushb: [30, 20, 15, 19], fernbig: [26, 17, 13, 16], fern: [18, 13, 9, 12], tuft: [13, 11, 6, 10],
  flowers: [14, 11, 7, 10], bluebells: [15, 12, 7, 11], mossclump: [13, 7, 6, 6], pebbles: [13, 6, 6, 5], leafpile: [13, 7, 6, 6],
  twig: [15, 6, 7, 5], pinecone: [6, 7, 3, 6], acorns: [9, 5, 4, 4], reed: [11, 22, 5, 21], frog: [9, 7, 4, 6], hedgehog: [13, 9, 6, 8],
  fox: [20, 11, 10, 10], owl: [11, 14, 5, 13], owlhole: [10, 9, 4, 8], web: [14, 14, 6, 13], squirrel: [12, 13, 6, 12],
  cart: [34, 24, 17, 23],
};
export const treeDims = (kind, v) => { const l = TREE_DIMS[kind]; const [w, h] = l[v % l.length]; return { w, h }; };

const R = (seed) => rng('wald:art:' + seed);

// --- kleine Zeichner ---------------------------------------------------------------------------

/** Grashalm von (x, y) nach oben, len px, lean = seitlicher Versatz am Ende. */
function blade(sp, x, y, len, lean, ramp = P.gras, top = 4) {
  for (let i = 0; i < len; i++) {
    const t = i / Math.max(1, len - 1);
    sp.put(Math.round(x + lean * t * t), y - i, i === len - 1 ? ramp[top] : i < 2 ? ramp[1] : ramp[lean < 0 ? 3 : 2]);
  }
}
/** Kleine Blüte (5 Pixel + Mitte). */
function bloom(sp, x, y, ramp, mid = P.gelb[3]) {
  sp.put(x - 1, y, ramp[3]); sp.put(x + 1, y, ramp[2]); sp.put(x, y - 1, ramp[4]); sp.put(x, y + 1, ramp[2]); sp.put(x, y, mid);
}
/** Dunkler weicher Kontaktstreifen (nur im Sprite, 1 Ton) */
const shadowRow = (sp, x0, x1, y, c = P.gras[1]) => { for (let x = x0; x <= x1; x++) sp.under(x, y, c); };

/** Stein-/Felsform: Maske → Cell-Shading in drei Flächen (Oberseite hell, Front mittel, Unterseite dunkel). */
function rock(sp, M, cx, cy, rx, ry, rnd, ramp = P.stein) {
  paint(sp, M, ramp, (x, y, m) => {
    const lx = (x - cx) / rx, ly = (y - cy) / ry;
    const top = ly < -0.32 && lx < 0.55;
    if (!m.has(x - 1, y - 1) && !m.has(x, y - 1)) return 4;
    if (top) return 3;
    if (ly > 0.42 || lx > 0.55) return 1;
    return 2;
  });
}
/** Moosflecken auf der Oberseite (mit eigener Outline in der Moosrampe) */
function mossCap(sp, rock, cx, y0, w, rnd, n = 3) {
  const mm = new Mask(sp.w, sp.h);
  for (let k = 0; k < n; k++) mm.ell(cx - w / 2 + (k + rnd() * 0.5) * (w / n), y0 + rnd() * 2 + (k % 2), 2.4 + rnd() * 2.2, 1.4 + rnd() * 1.2);
  mm.each((x, y) => { if (!rock.has(x, y)) mm.del(x, y); });
  paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3), { outline: P.moos[1] });
}

// =================================================================================================
//  Registry
// =================================================================================================
export const BUILD = {};
const def = (name, fn) => { BUILD[name] = fn; };

// --- Bäume ----------------------------------------------------------------------------------
for (const k of Object.keys(TREE_BUILD)) def(k, (v) => TREE_BUILD[k](v));

// --- Felsen, Stumpf, Totholz, Büsche ------------------------------------------------------------
function boulder(size, v) {
  const [w, h, ax, ay] = SZ[`boulder${size}`];
  const sp = new Sp(w, h), rnd = R(`b${size}${v}`);
  const cx = w / 2, cy = h * 0.55, rx = w / 2 - 2, ry = h * 0.42;
  const M = new Mask(w, h);
  M.ell(cx, cy + 1, rx, ry);
  if (size < 2) { M.ell(cx - rx * 0.35, cy - ry * 0.35, rx * 0.62, ry * 0.7); M.ell(cx + rx * 0.5, cy + ry * 0.3, rx * 0.5, ry * 0.62); }
  M.rect(Math.round(cx - rx * 0.7), Math.round(cy + ry * 0.5), Math.round(rx * 1.4), 3);
  rock(sp, M, cx, cy, rx, ry, rnd);
  // Risse
  const crack = [[0.2, -0.1], [0.3, 0.15], [0.28, 0.4]];
  crack.forEach(([a, b]) => { const x = Math.round(cx + rx * a), y = Math.round(cy + ry * b); if (M.has(x, y)) sp.put(x, y, P.stein[1]); });
  mossCap(sp, M, cx - 1, Math.round(h * 0.2), rx * 1.3, rnd, size < 2 ? 4 : 2);
  if (size < 2) { // Moos links an der Flanke + Gräser am Fuß
    sp.put(Math.round(cx - rx + 1), Math.round(cy + 2), P.moos[3]); sp.put(Math.round(cx - rx + 2), Math.round(cy + 3), P.moos[2]);
  }
  // Fußbüschel
  for (const dx of [-rx * 0.8, rx * 0.5]) blade(sp, Math.round(cx + dx), h - 2, 3, dx < 0 ? -1 : 1);
  if (v === 2 && size < 2) { // Leuchtmoos (leuchtet nachts)
    for (const [x, y] of [[cx + rx * 0.6, cy], [cx + rx * 0.7, cy - 2], [cx + rx * 0.55, cy + 3]]) sp.glow(x, y, P.leucht[3]);
    return sp.finish(ax, ay, { halo: { dx: Math.round(rx * 0.6), dy: -Math.round(ry * 0.5), r: 9, rgb: [110, 240, 210], a: 0.3 } });
  }
  return sp.finish(ax, ay);
}
def('boulder0', (v) => boulder(0, v)); def('boulder1', (v) => boulder(1, v)); def('boulder2', (v) => boulder(2, v));
def('wetstone', () => {
  const [w, h, ax, ay] = SZ.wetstone, sp = new Sp(w, h);
  const M = new Mask(w, h).ell(w / 2, 4.5, 7, 3.2);
  rock(sp, M, w / 2, 4.5, 7, 3.2, R('ws'));
  mossCap(sp, M, w / 2 - 1, 2, 8, R('wsm'), 2);
  for (const x of [1, 3, 14, 16]) sp.put(x, 7, P.wasser[3]);
  return sp.finish(ax, ay);
});

def('stump', (v) => {
  const [w, h, ax, ay] = SZ.stump, sp = new Sp(w, h), rnd = R('stump' + v);
  const cx = w / 2;
  // Körper mit Wurzelanlauf
  const M = new Mask(w, h);
  for (let y = 6; y <= h - 2; y++) { const fl = Math.max(0, y - (h - 7)) * 0.9; M.rect(Math.round(cx - 7 - fl), y, Math.round(14 + fl * 2), 1); }
  M.ell(cx - 8, h - 3, 3.4, 2).ell(cx + 8.5, h - 3, 3.4, 2);
  paint(sp, M, P.stamm, (x, y) => { const u = (x - (cx - 8)) / 16; if ((x + (y >> 1)) % 4 === 0 && u > 0.2 && y > 9) return 1; return u < 0.28 ? 3 : u < 0.68 ? 2 : 1; });
  // Schnittfläche (heller Ring-Ton) oben
  const T = new Mask(w, h).ell(cx, 5.2, 8.2, 3.9);
  paint(sp, T, P.schnitt, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3));
  // Jahresringe als wenige klare Linien
  const ring = (rx, ry, tone) => { for (let a = 0; a < 6.28; a += 0.12) sp.put(cx + Math.cos(a) * rx, 5.2 + Math.sin(a) * ry, P.schnitt[tone]); };
  ring(5.2, 2.4, 2); ring(2.4, 1.1, 2); sp.put(cx, 5, P.schnitt[1]);
  // Moos links, Pilzring-frei
  const mm = new Mask(w, h).ell(cx - 6, 9, 2.4, 2).ell(cx - 7.5, 12, 1.8, 2.4);
  mm.each((x, y) => { if (!M.has(x, y)) mm.del(x, y); });
  paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3), { outline: P.moos[1] });
  if (v === 1) { sp.put(cx + 9, 10, P.herbst[3]); sp.put(cx + 10, 10, P.herbst[2]); sp.put(cx + 9, 11, P.herbst[1]); }
  blade(sp, 2, h - 1, 3, -1); blade(sp, w - 3, h - 1, 3, 1);
  return sp.finish(ax, ay);
});

def('log', (v) => {
  const [w, h, ax, ay] = SZ.log, sp = new Sp(w, h), rnd = R('log' + v);
  const M = new Mask(w, h);
  for (let x = 4; x <= w - 9; x++) { const wob = Math.sin(x * 0.21) * 0.6; M.rect(x, Math.round(6 + wob), 1, Math.round(13 - wob)); }
  M.rect(2, 8, 3, 7); M.rect(1, 10, 2, 3); // abgebrochenes linkes Ende
  paint(sp, M, P.stamm, (x, y, m) => {
    if (!m.has(x, y - 1) || !m.has(x - 1, y - 1)) return y < 9 ? 4 : 3;
    const ly = (y - 6) / 13;
    if (ly > 0.78) return 1;
    if (ly < 0.3) return 3;
    if (ly > 0.5 && (x * 7 + y * 3) % 11 === 0) return 1;
    return 2;
  });
  // Rindenrillen
  for (let x = 8; x < w - 12; x += 5 + (x % 3)) { const y = 10 + (x % 4); sp.put(x, y, P.stamm[1]); sp.put(x + 1, y + 1, P.stamm[1]); sp.put(x + 1, y + 2, P.stamm[1]); }
  // Schnittfläche rechts
  const E = new Mask(w, h).ell(w - 8, 12.5, 4.6, 6.4);
  paint(sp, E, P.schnitt, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3));
  for (let a = 0; a < 6.28; a += 0.2) { sp.put(w - 8 + Math.cos(a) * 2.6, 12.5 + Math.sin(a) * 3.8, P.schnitt[2]); }
  sp.put(w - 8, 12, P.schnitt[1]); sp.put(w - 8, 13, P.schnitt[1]);
  // Moosdecke oben, hängt unregelmäßig herab
  const mm = new Mask(w, h);
  for (let x = 10; x < w - 14; x++) { const d = Math.sin(x * 0.4) + Math.sin(x * 0.17 + 1); mm.rect(x, 5, 1, Math.round(3 + d * 1.1)); }
  mm.each((x, y) => { if (y > 12) mm.del(x, y); });
  paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) || !m.has(x, y - 1) ? 4 : !m.has(x, y + 1) ? 1 : (x + y) % 6 === 0 ? 3 : 2), { outline: P.moos[0] });
  // Farnwedel, Schichtpilze (klein, am Stamm)
  for (const [x, y, s] of [[18, 5, -1], [44, 5, 1]]) for (let i = 1; i <= 6; i++) { sp.put(x + s * i, y - Math.round(i * 0.7), i % 2 ? P.fichteL[3] : P.laub[3]); sp.put(x + s * i, y + 1 - Math.round(i * 0.7), P.laub[1]); }
  const br = new Mask(w, h); br.rect(30, 17, 4, 2).rect(34, 18, 3, 2);
  paint(sp, br, P.schnitt, (x, y, m) => (!m.has(x, y - 1) ? 4 : 2), { outline: P.stamm[0] });
  blade(sp, 12, h - 1, 3, -1); blade(sp, 30, h - 1, 3, 1); blade(sp, 52, h - 1, 4, 1);
  return sp.finish(ax, ay);
});

function bush(v) {
  const [w, h, ax, ay] = SZ.bush, sp = new Sp(w, h), rnd = R('bush' + v);
  const pal = v % 2 ? P.laubK : P.laub;
  const U = new Mask(w, h);
  const cl = [[7, 12, 6.5, 5.4], [22, 12, 6.8, 5.6], [15, 9, 9, 6.6], [11, 14, 7, 4.6], [20, 14.5, 7, 4.4]];
  for (const [x, y, rx, ry] of cl) U.union(clump(sp, x, y, rx, ry, pal, rnd, { outline: mixc(pal[0], pal[1], 0.5), marks: true }));
  U.each((x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!U.has(x + dx, y + dy)) sp.put(x + dx, y + dy, pal[0]); });
  if (v >= 2) { // Beeren (große glänzende Beeren mit Glanzpunkt)
    const br = v === 2 ? P.blau : P.rot;
    for (const [x, y] of [[8, 9], [14, 6], [21, 10], [12, 13], [18, 14], [25, 13]]) { sp.put(x, y, br[2]); sp.put(x + 1, y, br[1]); sp.put(x, y + 1, br[1]); sp.put(x + 1, y + 1, br[0]); sp.put(x, y, br[4]); }
  } else if (v === 1) {
    for (const [x, y] of [[9, 8], [16, 6], [22, 10], [13, 12]]) bloom(sp, x, y, P.weiss);
  }
  return sp.finish(ax, ay);
}
def('bush', (v) => bush(v % 4)); def('bushb', (v) => bush(2 + (v % 2)));

// --- Farne, Gräser, Blumen -------------------------------------------------------------------
function frondMask(M, x0, y0, x1, y1, bend, leafR) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - bend * Math.sin(t * Math.PI);
    M.ell(x, y, 0.55 + leafR * Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI) * 0.9, 0.55 + leafR * 0.5 * Math.sin(Math.min(1, t * 1.15 + 0.1) * Math.PI));
  }
}
function fernPlant(sp, cx, by, rad, hgt, rnd, pal = P.laub) {
  const fr = [[-1, 0.15], [-0.7, 0.62], [-0.28, 0.95], [0.28, 0.95], [0.7, 0.62], [1, 0.15], [0, 0.78]];
  fr.forEach(([dx, hh], i) => {
    const M = new Mask(sp.w, sp.h);
    frondMask(M, cx, by, cx + dx * rad, by - hh * hgt, 2.2 - Math.abs(dx), 1.6);
    paint(sp, M, pal, (x, y, m) => (!m.has(x - 1, y - 1) && !m.has(x, y - 1) ? 4 : !m.has(x - 1, y - 1) || !m.has(x, y - 1) ? 3 : !m.has(x + 1, y + 1) ? 1 : (x < cx ? 3 : 2)));
  });
}
def('fernbig', (v) => { const [w, h, ax, ay] = SZ.fernbig, sp = new Sp(w, h); fernPlant(sp, w / 2, h - 2, 11, 13, R('fb' + v), v === 2 ? P.laubK : P.laub); return sp.finish(ax, ay); });
def('fern', (v) => { const [w, h, ax, ay] = SZ.fern, sp = new Sp(w, h); fernPlant(sp, w / 2, h - 2, 7.5, 9.5, R('f' + v), v === 2 ? P.laubK : P.laub); return sp.finish(ax, ay); });
def('fernsway', (v) => {
  const sp = new Sp(24, 18), sh = [-1, 0, 1][v % 3];
  const cx = 12, by = 16;
  const fr = [[-1, 0.2], [-0.7, 0.65], [-0.3, 0.95], [0.3, 0.95], [0.7, 0.65], [1, 0.2], [0, 0.8]];
  fr.forEach(([dx, hh]) => {
    const M = new Mask(24, 18);
    frondMask(M, cx, by, cx + dx * 10.5 + (hh > 0.5 ? sh : 0), by - hh * 12.5 - (v % 3 === 1 && hh > 0.7 ? 1 : 0), 2.2 - Math.abs(dx), 1.5);
    paint(sp, M, P.laub, (x, y, m) => (!m.has(x - 1, y - 1) && !m.has(x, y - 1) ? 4 : !m.has(x - 1, y - 1) || !m.has(x, y - 1) ? 3 : !m.has(x + 1, y + 1) ? 1 : (x < cx ? 3 : 2)));
  });
  return sp.finish(12, 17);
});
def('tuft', (v) => {
  const [w, h, ax, ay] = SZ.tuft, sp = new Sp(w, h);
  const bl = [[2, 5, -2], [4, 8, -1], [6, 10, 0], [8, 8, 1], [10, 5, 2], [5, 6, -1], [7, 7, 1]];
  const pal = v === 1 ? P.moos : P.gras;
  for (const [x, len, lean] of bl) { const M = new Mask(w, h); for (let i = 0; i < len; i++) M.add(x + lean * (i / len) * (i / len) * 2, h - 2 - i); blade(sp, x, h - 2, len, lean * 2, pal); }
  for (let x = 2; x <= 10; x++) sp.put(x, h - 1, pal[0]);
  return sp.finish(ax, ay);
});
def('flowers', (v) => {
  const [w, h, ax, ay] = SZ.flowers, sp = new Sp(w, h);
  const cols = [P.weiss, P.rosa, P.gelb][v % 3];
  for (const [x, top, c] of [[3, 3, cols], [7, 1, v === 1 ? P.weiss : cols], [11, 4, cols]]) { for (let y = top + 2; y < h - 1; y++) sp.put(x, y, P.gras[1]); bloom(sp, x, top + 1, c, P.gelb[3]); sp.put(x - 1, h - 3, P.gras[3]); sp.put(x + 1, h - 4, P.gras[2]); }
  for (let x = 1; x <= 12; x++) sp.put(x, h - 1, P.gras[0]);
  return sp.finish(ax, ay);
});
def('bluebells', () => {
  const [w, h, ax, ay] = SZ.bluebells, sp = new Sp(w, h);
  for (const [x, top] of [[3, 3], [7, 1], [12, 4]]) {
    for (let y = top + 1; y < h - 1; y++) sp.put(x + (y > top + 3 ? 0 : 1), y, P.gras[1]);
    for (let i = 0; i < 3; i++) { sp.put(x - 1 + (i % 2) * 2, top + 1 + i, P.blau[3 - (i % 2)]); sp.put(x + (i % 2) * 2, top + 1 + i, P.blau[2]); }
    sp.put(x, top, P.blau[4]);
  }
  for (const x of [2, 6, 9, 13]) blade(sp, x, h - 2, 3, x < 7 ? -1 : 1);
  for (let x = 1; x <= 13; x++) sp.put(x, h - 1, P.gras[0]);
  return sp.finish(ax, ay);
});
def('mossclump', () => {
  const [w, h, ax, ay] = SZ.mossclump, sp = new Sp(w, h);
  const M = new Mask(w, h).ell(6.5, 4, 5.6, 2.6).ell(4, 3, 2.6, 2);
  paint(sp, M, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) && !m.has(x, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : (x + y) % 4 === 0 ? 3 : 2));
  return sp.finish(ax, ay);
});
def('pebbles', (v) => {
  const [w, h, ax, ay] = SZ.pebbles, sp = new Sp(w, h);
  for (const [x, y, rx, ry, ok] of [[4, 3.2, 2.8, 1.9, 1], [9, 3.6, 2, 1.5, v !== 1]]) {
    if (!ok) continue; const M = new Mask(w, h).ell(x, y, rx, ry);
    paint(sp, M, P.stein, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : !m.has(xx + 1, yy + 1) ? 1 : 2));
  }
  sp.put(3, 1, P.moos[3]); sp.put(4, 1, P.moos[2]);
  return sp.finish(ax, ay);
});
def('leafpile', (v) => {
  const [w, h, ax, ay] = SZ.leafpile, sp = new Sp(w, h), rnd = R('lp' + v);
  const cols = [P.herbst, P.holz, P.gelb];
  for (let i = 0; i < 7; i++) {
    const x = 1 + Math.floor(rnd() * 10), y = 1 + Math.floor(rnd() * 4), c = cols[i % 3];
    sp.put(x - 1, y, c[0]); sp.put(x + 2, y, c[0]); sp.put(x, y - 1, c[0]); sp.put(x + 1, y - 1, c[0]); sp.put(x, y + 1, c[0]); sp.put(x + 1, y + 1, c[0]);
    sp.put(x, y, c[3]); sp.put(x + 1, y, c[2]);
  }
  return sp.finish(ax, ay);
});
def('twig', (v) => {
  const [w, h, ax, ay] = SZ.twig, sp = new Sp(w, h);
  const M = new Mask(w, h).line(1, 4, 12, 2.6, 0.8).line(6, 3.5, 9, 1, 0.5);
  if (v) M.line(9, 3, 13, 4.5, 0.5);
  paint(sp, M, P.stamm, (x, y, m) => (!m.has(x, y - 1) ? 3 : 2));
  return sp.finish(ax, ay);
});
def('pinecone', () => {
  const [w, h, ax, ay] = SZ.pinecone, sp = new Sp(w, h), M = new Mask(w, h).ell(3, 3.5, 2, 2.6);
  paint(sp, M, P.stamm, (x, y, m) => ((x + y) % 2 ? (!m.has(x - 1, y - 1) ? 3 : 2) : 1));
  return sp.finish(ax, ay);
});
def('acorns', () => {
  const [w, h, ax, ay] = SZ.acorns, sp = new Sp(w, h);
  for (const x of [2, 6]) { const M = new Mask(w, h).ell(x, 2.6, 1.6, 1.5); paint(sp, M, P.holz, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : yy < 2 ? 1 : 3)); sp.put(x, 0, P.stamm[1]); }
  return sp.finish(ax, ay);
});
def('reed', (v) => {
  const [w, h, ax, ay] = SZ.reed, sp = new Sp(w, h);
  const sw = (v % 3) - 1;
  for (const [x0, top, k] of [[2, 3, 0], [5, 0, 1], [8, 5, 2]]) {
    for (let y = h - 1; y >= top; y--) { const t = (h - 1 - y) / (h - 1 - top); sp.put(Math.round(x0 + sw * t * 1.5), y, y > h - 3 ? P.moos[1] : k === 1 ? P.moos[3] : P.moos[2]); }
    if (k !== 2) { const x = Math.round(x0 + sw * 1.5); for (let j = 0; j < 4; j++) { sp.put(x, top + j, P.stamm[2]); sp.put(x + 1, top + j, P.stamm[1]); } sp.put(x, top - 1, P.stamm[3]); sp.put(x, top, P.stamm[4]); }
  }
  for (const [x, y, l] of [[1, 12, -1], [9, 10, 1], [3, 15, -1]]) blade(sp, x, y + 4, 5, l, P.moos);
  return sp.finish(ax, ay);
});
def('frog', () => {
  const [w, h, ax, ay] = SZ.frog, sp = new Sp(w, h);
  const M = new Mask(w, h).ell(4.5, 4, 3.2, 2).rect(1, 5, 2, 1).rect(6, 5, 2, 1);
  paint(sp, M, P.laub, rimTone(1));
  sp.put(3, 2, P.weiss[4]); sp.put(6, 2, P.weiss[4]); sp.put(3, 3, P.dunkel[0]); sp.put(6, 3, P.dunkel[0]);
  return sp.finish(ax, ay);
});
def('hedgehog', () => {
  const [w, h, ax, ay] = SZ.hedgehog, sp = new Sp(w, h);
  const M = new Mask(w, h).ell(6, 4.8, 5, 3.4);
  paint(sp, M, P.stamm, (x, y, m) => ((x + y * 2) % 3 === 0 ? (!m.has(x - 1, y - 1) ? 4 : 3) : !m.has(x + 1, y + 1) ? 1 : 2));
  const F = new Mask(w, h).ell(10.5, 6, 2.4, 1.8);
  paint(sp, F, P.rehbraun, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3));
  sp.put(11, 5, P.dunkel[0]); sp.put(13, 6, P.dunkel[0]);
  return sp.finish(ax, ay);
});
def('fox', () => {
  const [w, h, ax, ay] = SZ.fox, sp = new Sp(w, h);
  const B = new Mask(w, h).ell(10, 6.4, 8, 3.8); paint(sp, B, P.fuchs, rimTone(2));
  const Hd = new Mask(w, h).ell(4.5, 6.6, 3.2, 2.8).poly([[2, 4], [3, 1.5], [5, 4]]).poly([[5, 4], [6.5, 2], [7.5, 4.5]]); paint(sp, Hd, P.fuchs, rimTone(1));
  const T = new Mask(w, h).ell(11, 8.4, 8, 1.8); paint(sp, T, P.fuchs, (x, y, m) => (x > 14 ? 4 : !m.has(x + 1, y + 1) ? 1 : 3));
  for (const x of [16, 17, 18]) sp.put(x, 8, P.weiss[3]);
  sp.put(3, 7, P.dunkel[0]); sp.put(1, 8, P.dunkel[0]); sp.put(2, 6, P.dunkel[0]);
  return sp.finish(ax, ay);
});
def('squirrel', () => squirrel(0));
function squirrel(v) {
  const sp = new Sp(14, 14), lift = v % 3 === 1 ? 2 : 0, dy = v % 3 === 2 ? 1 : 0;
  const T = new Mask(14, 14).ell(2.5, 7 + lift * 0.4, 2.6, 5).ell(3.5, 3.4 + lift * 0.5, 2.4, 2.8);
  paint(sp, T, P.fuchs, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y) ? 1 : 3));
  const B = new Mask(14, 14).ell(7.5, 9.6, 2.5, 3.2).ell(8.2, 5.5 + dy, 2.2, 2); B.add(7, 3 + dy).add(9, 3 + dy);
  paint(sp, B, P.rehbraun, rimTone(1));
  sp.put(9, 5 + dy, P.dunkel[0]); sp.put(8, 10, P.weiss[3]); sp.put(8, 11, P.weiss[2]);
  sp.put(10, 8, P.holz[3]); sp.put(11, 8, P.holz[2]);
  return sp.finish(7, 13);
}
def('squirrelanim', (v) => squirrel(v));
def('owl', () => nightEyes(owlSprite(), [[4, 6], [7, 6]], 5, 13, { dx: 0, dy: -8, r: 6, rgb: [255, 220, 130], a: 0.25 }));
def('owlhole', () => {
  const sp = new Sp(10, 9);
  const B = new Mask(10, 9).ell(5, 5.2, 3.4, 3).add(2, 1).add(3, 1).add(7, 1).add(8, 1).add(2, 2).add(8, 2);
  paint(sp, B, P.eule, rimTone(1));
  for (let x = 3; x <= 7; x++) { sp.put(x, 4, P.eule[4]); sp.put(x, 5, P.eule[4]); }
  sp.put(4, 5, P.dunkel[0]); sp.put(6, 5, P.dunkel[0]); sp.put(5, 6, P.holz[3]);
  return nightEyes(sp, [[4, 5], [6, 5]], 4, 8, { dx: 0, dy: -4, r: 6, rgb: [255, 220, 130], a: 0.25 });
});
function owlSprite() {
  const sp = new Sp(11, 14);
  const B = new Mask(11, 14).ell(5.5, 8.5, 3.8, 4.8).add(2, 2).add(3, 2).add(8, 2).add(7, 2).add(2, 3).add(8, 3).ell(5.5, 5.4, 3.6, 2.6);
  paint(sp, B, P.eule, rimTone(1));
  for (let x = 3; x <= 8; x++) { sp.put(x, 5, P.eule[4]); sp.put(x, 6, P.eule[4]); }
  sp.put(4, 6, P.dunkel[0]); sp.put(7, 6, P.dunkel[0]); sp.put(5, 7, P.holz[3]); sp.put(6, 7, P.holz[3]);
  for (const [x, y] of [[4, 9], [6, 10], [4, 11], [7, 12]]) sp.put(x, y, P.eule[1]);
  return sp;
}
function nightEyes(sp, eyes, ax, ay, halo) {
  for (const [x, y] of eyes) sp.glow(x, y, P.lampe[2]);
  return sp.finish(ax, ay, { halo });
}
def('web', () => {
  const [w, h, ax, ay] = SZ.web, sp = new Sp(w, h), cx = 7, cy = 6;
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; for (let r = 1; r <= 6; r++) sp.put(cx + Math.cos(a) * r, cy + Math.sin(a) * r, P.weiss[1]); }
  for (const rad of [2.5, 4.5]) for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; sp.put(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, P.weiss[3]); }
  for (const [x, y] of [[4, 6], [10, 5], [7, 10], [9, 9], [6, 2]]) sp.glow(x, y, P.weiss[4]);
  return sp.finish(ax, ay);
});

// Reh – drei Posen (aufmerksam, äsend, Kopf hoch) – Tier mit Outline in der Fellrampe
function deerSprite(v) {
  const a = new PixelArt(28, 24);
  const pose = v % 3, o = 3;
  const lg = a.layer(H.deer, { outline: false, shading: false });
  for (const [x, back] of [[5, 1], [6, 0], [15, 0], [16, 0], [9, 1], [13, 1]]) for (let y = 13 + o; y <= 19 + o; y++) lg.set(x, y, y > 18 + o ? OUTLINE : back ? SHADE : BASE);
  a.layer(H.deer).ellipse(10.5, 10.5 + o, 8, 3.9);
  a.layer(H.deer, { outline: false, shading: false }).ellipse(11, 12.6 + o, 5.6, 1.4, HIGH);
  a.layer(H.web, { outline: false, shading: false }).ellipse(3.6, 9.6 + o, 1.6, 2.4, HIGH).set(2, 11 + o, LIGHT);
  a.layer(H.deer, { outline: false, shading: false }).set(8, 8 + o, LIGHT).set(11, 7 + o, LIGHT).set(14, 8 + o, LIGHT).set(10, 9 + o, LIGHT).set(13, 10 + o, SHADE);
  const nk = a.layer(H.deer), head = a.layer(H.deer);
  if (pose === 1) {
    for (let i = 0; i <= 6; i++) nk.ellipse(15.5 + i * 0.75, 9 + o + i * 0.95, 2.1, 1.9);
    head.ellipse(22, 16 + o, 2.7, 1.8); head.ellipse(24.2, 17 + o, 1.5, 1.1); head.set(20, 13 + o).set(19, 12 + o);
    a.layer(H.hedge, { outline: false, shading: false }).set(25, 17 + o, BASE).set(22, 15 + o, BASE);
  } else {
    for (let i = 0; i <= 6; i++) nk.ellipse(15.5 + i * 0.6, 8 + o - i * 0.95, 2.1, 1.9);
    head.ellipse(20.5, 2.4 + o, 2.7, 1.8); head.ellipse(23, 3.4 + o, 1.6, 1.1);
    head.set(19, o).set(19, o - 1).set(pose === 2 ? 17 : 18, pose === 2 ? o - 1 : o);
    a.layer(H.deer, { outline: false, shading: false }).set(21, 1 + o, LIGHT).set(21, 3 + o, SHADE);
    a.layer(H.hedge, { outline: false, shading: false }).set(24, 3 + o, BASE).set(21, 2 + o, BASE);
    a.layer(H.web, { outline: false, shading: false }).set(20, 4 + o, LIGHT).set(21, 4 + o, LIGHT);
  }
  return fin(a, 13, 19 + o);
}
def('deer', (v) => deerSprite(v));

// =================================================================================================
//  Hütte (Referenzbild 1 und 7): Stein + Holz, lila-braunes Ziegeldach, Efeu, Blumenkasten, Schornstein
// =================================================================================================
function hut() {
  const [w, h, ax, ay] = SZ.hut, sp = new Sp(w, h), rnd = R('hut');
  const GY = h - 1; // Boden
  // --- Schornstein (hinter dem Dach)
  const CH = new Mask(w, h).rect(64, 2, 10, 24);
  paint(sp, CH, P.stein, (x, y, m) => {
    const u = (x - 64) / 10, row = Math.floor((y - 2) / 4), off = row % 2 ? 3 : 0;
    if ((y - 2) % 4 === 3) return 1;
    if ((x - 64 + off) % 6 === 5) return 1;
    return u < 0.3 ? 3 : u > 0.7 ? 1 : 2;
  });
  const cap = new Mask(w, h).rect(62, 0, 14, 3);
  paint(sp, cap, P.stein, (x, y, m) => (y === 0 ? 4 : y === 1 ? 3 : 1));
  const cm = new Mask(w, h).ell(66, 0.2, 3, 1.4).ell(72, 0.8, 2, 1.2);
  paint(sp, cm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3), { outline: P.moos[1] });
  // --- Dach: große Fläche (Parallelogramm-Trapez) mit Ziegelreihen
  const RF = new Mask(w, h).poly([[14, 11], [78, 11], [91, 43], [1, 43]]);
  for (let x = 1; x <= 90; x += 1) { const m = ((x * 5) % 7 === 0) ? 1 : 0; if (RF.has(x, 43)) RF.add(x, 44 + (x % 4 === 1 ? 1 : 0) + m * 0); }
  paint(sp, RF, P.ziegel, (x, y, m) => {
    const row = Math.floor((y - 11) / 5), off = row % 2 ? 4 : 0;
    const ry = (y - 11) % 5, cxx = (x + off) % 8;
    if (ry === 4) return 1;                    // Fuge unter jeder Reihe
    if (cxx === 7) return 1;                   // senkrechte Fuge
    if (ry === 0) return cxx < 4 ? 4 : 3;      // helle Oberkante der Ziegel
    if (x > 60 && ry > 1) return 1;            // rechter Teil im Schatten (Farbverschiebung ins Lila)
    return ry === 3 ? 1 : cxx < 3 ? 3 : 2;
  });
  // Ziegel-Rundungen unten (Biberschwanz): kleine Bögen entlang der letzten Reihe
  for (let x = 2; x < 90; x += 8) { sp.put(x + 3, 44, P.ziegel[0]); sp.put(x + 4, 44, P.ziegel[0]); }
  // Dachfirst
  for (let x = 14; x <= 78; x++) { sp.put(x, 10, P.holz[0]); sp.put(x, 11, x % 8 < 4 ? P.holz[3] : P.holz[2]); }
  // Traufbalken
  for (let x = 1; x <= 90; x++) { sp.put(x, 45, P.holz[0]); sp.put(x, 46, P.holz[3]); sp.put(x, 47, P.holz[2]); sp.put(x, 48, P.holz[1]); }
  for (let x = 2; x <= 89; x += 6) sp.put(x, 47, P.holz[1]);
  // Moos auf dem Dach (links oben, Farbfleck mit Outline)
  const mm = new Mask(w, h);
  for (const [x, y, rx, ry] of [[9, 40, 4, 2], [20, 38, 3, 1.6], [84, 38, 3, 1.8], [30, 13, 3, 1.4]]) mm.ell(x, y, rx, ry);
  mm.each((x, y) => { if (!RF.has(x, y)) mm.del(x, y); });
  paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3), { outline: P.moos[1] });
  // --- Gaube mit Fenster (ZIEGELDACH-Gaube, orange Holzrahmen)
  const gx = 26, gy = 20;
  const gb = new Mask(w, h).rect(gx, gy + 6, 18, 17);
  paint(sp, gb, P.holz, (x, y, m) => (x - gx < 3 ? 3 : x - gx > 14 ? 1 : 2));
  const gr = new Mask(w, h).poly([[gx - 2, gy + 7], [gx + 9, gy - 1], [gx + 20, gy + 7]]);
  paint(sp, gr, P.ziegel, (x, y, m) => (!m.has(x - 1, y - 1) && x < gx + 9 ? 4 : x > gx + 9 ? 1 : 3));
  for (let x = gx - 2; x <= gx + 20; x++) { sp.put(x, gy + 8, P.holz[0]); sp.put(x, gy + 7, P.holz[3]); }
  // Gaubenfenster
  const gw = new Mask(w, h).rect(gx + 4, gy + 10, 10, 11);
  paint(sp, gw, P.blau, (x, y, m) => (y === gy + 10 ? 3 : (x + y) % 5 === 0 ? 3 : 1), { outline: P.holz[0] });
  for (let y = gy + 10; y <= gy + 20; y++) for (let x = gx + 4; x <= gx + 13; x++) sp.glow(x, y, (y < gy + 13 ? P.lampe[3] : P.lampe[2]));
  for (let y = gy + 10; y <= gy + 20; y++) { sp.put(gx + 9, y, P.holz[1]); sp.put(gx + 8, y, P.holz[2]); }
  for (let x = gx + 4; x <= gx + 13; x++) sp.put(x, gy + 15, P.holz[1]);
  // --- Mauer (Stein), unten fast die ganze Breite
  const WL = new Mask(w, h).rect(4, 49, 84, 29);
  paint(sp, WL, P.stein, (x, y, m) => {
    const row = Math.floor((y - 49) / 5), off = row % 2 ? 6 : 0;
    const ry = (y - 49) % 5, cxx = (x - 4 + off) % 12;
    if (ry === 4) return 1;
    if (cxx === 11) return 1;
    if (ry === 0) return 3;
    if (x > 70) return cxx < 4 ? 2 : 1;
    return cxx < 3 && ry < 3 ? 3 : ((x * 7 + y * 13) % 11 === 0 ? 4 : 2);
  });
  // Eck-Holzbalken (Fachwerk) und Sockel
  for (const x0 of [4, 85]) for (let y = 49; y <= GY - 1; y++) { sp.put(x0, y, P.holz[3]); sp.put(x0 + 1, y, P.holz[2]); sp.put(x0 + 2, y, P.holz[1]); }
  for (let x = 4; x <= 87; x++) { sp.put(x, GY - 2, P.stein[1]); sp.put(x, GY - 1, P.stein[0]); sp.put(x, GY, P.stein[0]); }
  // Dachschatten auf der Wand
  for (let x = 5; x <= 86; x++) { sp.tint(x, 49, P.ziegel[0], 0.6); sp.tint(x, 50, P.ziegel[0], 0.4); sp.tint(x, 51, P.ziegel[1], 0.25); }
  // --- Fenster links mit Läden und Blumenkasten
  const win = (x0, y0, ww, hh) => {
    const fr = new Mask(w, h).rect(x0 - 2, y0 - 2, ww + 4, hh + 4);
    paint(sp, fr, P.holz, (x, y, m) => (y < y0 ? 4 : x < x0 ? 3 : x >= x0 + ww ? 1 : y >= y0 + hh ? 1 : 2));
    for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + ww; x++) { sp.put(x, y, y < y0 + 3 ? P.blau[2] : P.blau[1]); sp.glow(x, y, y < y0 + 3 ? P.lampe[3] : P.lampe[2]); }
    for (let y = y0; y < y0 + hh; y++) { sp.put(x0 + Math.floor(ww / 2), y, P.holz[1]); }
    for (let x = x0; x < x0 + ww; x++) sp.put(x, y0 + Math.floor(hh / 2), P.holz[1]);
    for (let y = y0; y < y0 + 3; y++) sp.put(x0, y, P.blau[4]);
  };
  win(12, 55, 12, 10);
  win(70, 56, 9, 9);
  // Blumenkasten (Terrakotta) mit Blüten
  const bx = new Mask(w, h).rect(9, 68, 18, 5);
  paint(sp, bx, P.terra, (x, y, m) => (y === 68 ? 4 : y === 72 ? 1 : x < 12 ? 3 : (x + y) % 6 === 0 ? 3 : 2));
  for (let x = 10; x <= 26; x += 2) { sp.put(x, 67, P.laub[2]); sp.put(x + 1, 66, P.laub[3]); }
  for (const [x, y, c] of [[11, 65, P.rot], [14, 64, P.gelb], [17, 65, P.weiss], [20, 64, P.rot], [23, 65, P.gelb], [26, 64, P.rosa]]) bloom(sp, x, y, c);
  // --- Tür (Bogen, Holzbohlen) mit Stufen
  const D = new Mask(w, h).rect(46, 57, 14, 20).ell(53, 58, 7, 5);
  paint(sp, D, P.holz, (x, y, m) => {
    if ((x - 46) % 4 === 3) return 1;
    if (y > 64 && (y - 57) % 7 === 0) return 1;
    return x - 46 < 3 ? 3 : x - 46 > 10 ? 1 : 2;
  }, { outline: P.holz[0] });
  const arch = new Mask(w, h).rect(45, 55, 16, 3).ell(53, 56, 9, 6);
  for (let a = Math.PI; a <= Math.PI * 2; a += 0.12) { sp.put(53 + Math.cos(a) * 8, 57 + Math.sin(a) * 7, P.holz[4]); }
  sp.put(57, 67, P.gelb[3]); sp.put(57, 68, P.gelb[2]); // Klinke
  const wd = new Mask(w, h).rect(50, 61, 5, 4); // Türfenster (leuchtet)
  for (let y = 61; y < 65; y++) for (let x = 50; x < 55; x++) { sp.put(x, y, P.lampe[2]); sp.glow(x, y, P.lampe[2]); }
  for (let x = 50; x <= 54; x++) sp.put(x, 61, P.holz[0]);
  // Steinstufen
  const st = new Mask(w, h).rect(43, 76, 20, 3);
  paint(sp, st, P.stein, (x, y, m) => (y === 76 ? 4 : y === 78 ? 1 : (x % 7 === 0 ? 1 : 3)));
  // --- Laterne neben der Tür
  const ln = new Mask(w, h).rect(62, 60, 4, 6);
  paint(sp, ln, P.dunkel, (x, y, m) => 2);
  for (let y = 61; y < 65; y++) for (let x = 63; x < 65; x++) { sp.put(x, y, P.lampe[3]); sp.glow(x, y, P.lampe[3]); }
  sp.put(63, 58, P.dunkel[0]); sp.put(64, 58, P.dunkel[0]); sp.put(63, 59, P.dunkel[1]);
  // --- Efeu: Ranken von unten links bis zum Dach, und rechts an der Ecke
  const vine = (x0, ytop, sway) => {
    let x = x0;
    for (let y = GY - 3; y > ytop; y--) {
      x += (rnd() < 0.35 ? (rnd() < 0.5 ? -1 : 1) : 0) + (y % 9 === 0 ? sway : 0); x = Math.max(x0 - 4, Math.min(x0 + 4, x));
      sp.put(x, y, P.laub[1]);
      if (y % 3 === 0) leaf(sp, x + (y % 6 === 0 ? 1 : -3), y - 1, P.laub);
    }
  };
  vine(7, 24, 1); vine(86, 42, -1);
  for (const [x, y] of [[2, 52], [6, 48], [3, 60], [88, 52], [84, 58]]) leaf(sp, x, y, P.laub);
  // Büsche am Fuß (verbinden das Haus mit dem Boden)
  for (const [x, y, rx, ry] of [[7, GY - 4, 5.5, 4], [30, GY - 2, 4.5, 3], [78, GY - 4, 6, 4.4], [68, GY - 1, 4, 3]]) {
    const m = clump(sp, x, y, rx, ry, P.laub, rnd, { outline: P.laub[0], marks: false });
  }
  for (const [x, y, c] of [[30, GY - 4, P.rosa], [78, GY - 7, P.weiss], [7, GY - 7, P.gelb]]) bloom(sp, x, y, c);
  // Gräser an der Kante
  for (const x of [14, 20, 36, 40, 64, 70, 82]) blade(sp, x, GY - 1, 3 + (x % 3), x % 2 ? 1 : -1);
  return sp.finish(ax, ay, { halo: { dx: 2, dy: -22, r: 30, rgb: [255, 200, 120], a: 0.34 } });
}
def('hut', () => hut());

// =================================================================================================
//  Requisiten der Lichtung
// =================================================================================================
def('fire', () => {
  const [w, h, ax, ay] = SZ.fire, sp = new Sp(w, h), rnd = R('fire');
  // Glutbett
  const as = new Mask(w, h).ell(15, 8, 10, 4);
  paint(sp, as, P.dunkel, (x, y, m) => 2, { outline: false });
  // Scheite
  const lg = new Mask(w, h).line(8, 11, 22, 6, 1.6).line(8, 6, 22, 11, 1.6);
  paint(sp, lg, P.stamm, (x, y, m) => (!m.has(x, y - 1) ? 3 : !m.has(x, y + 1) ? 1 : 2));
  for (const [x, y] of [[13, 8], [16, 9], [19, 8], [15, 7]]) sp.glow(x, y, P.glut[2]);
  for (const [x, y] of [[14, 8], [17, 8]]) sp.put(x, y, P.glut[3]);
  // Steinring (Steine mit Licht oben links)
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2, x = 15 + Math.cos(a) * 11, y = 9 + Math.sin(a) * 4.2;
    if (Math.sin(a) < -0.45 && k % 2) continue;
    const M = new Mask(w, h).ell(x, y, 2.3, 1.8);
    paint(sp, M, P.stein, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : !m.has(xx + 1, yy + 1) ? 1 : 2));
  }
  return sp.finish(ax, ay, { halo: { dx: 0, dy: -6, r: 26, rgb: [255, 170, 80], a: 0.42 } });
});
for (let v = 0; v < 3; v++) { /* Flammen unten */ }
def('fireflame', (v) => {
  const sp = new Sp(11, 13);
  const tips = [[[5, 1], [3, 4], [7, 4], [2, 6]], [[5, 0], [4, 3], [7, 3], [8, 6]], [[4, 1], [6, 2], [3, 5], [7, 5]]][v % 3];
  const M = new Mask(11, 13).ell(5.5, 9, 3.4, 3.4);
  for (const [x, y] of tips) for (let yy = y; yy <= 9; yy++) M.add(x, yy);
  M.each((x, y) => { sp.glow(x, y, y < 4 ? P.glut[3] : y < 7 ? P.glut[2] : P.glut[1]); sp.put(x, y, y < 4 ? P.glut[3] : y < 7 ? P.glut[2] : P.glut[1]); });
  for (let y = 6; y <= 10; y++) for (let x = 4; x <= 6; x++) { sp.put(x, y, y < 8 ? P.glut[4] : P.glut[3]); sp.glow(x, y, y < 8 ? P.glut[4] : P.glut[3]); }
  return sp.finish(5, 11);
});

def('bench', (v) => {
  const [w, h, ax, ay] = SZ.bench, sp = new Sp(w, h);
  const M = new Mask(w, h).rect(2, 2, 24, 5);
  paint(sp, M, P.stamm, (x, y, m) => (y === 2 ? 3 : y >= 6 ? 1 : (x % 6 === 2 ? 1 : 2)));
  const E = new Mask(w, h).ell(26.5, 4.5, 2, 3);
  paint(sp, E, P.schnitt, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3));
  const lg = new Mask(w, h).rect(5, 7, 3, 3).rect(20, 7, 3, 3);
  paint(sp, lg, P.stamm, (x, y) => (y === 7 ? 1 : 2));
  if (v) { const mm = new Mask(w, h).ell(8, 2, 4, 1.5); mm.each((x, y) => { if (!M.has(x, y)) mm.del(x, y); }); paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3), { outline: P.moos[1] }); }
  return sp.finish(ax, ay);
});

def('woodpile', (v) => {
  const [w, h, ax, ay] = SZ.woodpile, sp = new Sp(w, h);
  // Rückwand/Balken
  const posts = new Mask(w, h).rect(1, 6, 2, 15).rect(27, 6, 2, 15);
  paint(sp, posts, P.holz, (x, y) => (x < 2 ? 3 : 2));
  const rows = [[3, 18, 6], [5, 13, 5], [8, 8, 4]];
  rows.forEach(([x0, y, n], r) => { for (let k = 0; k < n; k++) {
    const M = new Mask(w, h).ell(x0 + k * 4.8 + 2.4, y, 2.7, 2.7);
    paint(sp, M, P.stamm, (x, yy, m) => (!m.has(x - 1, yy - 1) ? 3 : 2));
    const cx = x0 + k * 4.8 + 2.4;
    for (let a = 0; a < 6.28; a += 0.5) sp.put(cx + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, P.schnitt[(k + r) % 2 ? 3 : 2]);
    sp.put(cx - 0.5, y - 0.5, P.schnitt[4]);
  } });
  // Dach
  const roof = new Mask(w, h).poly([[0, 7], [15, 0.5], [30, 7]]).rect(0, 6, 30, 2);
  paint(sp, roof, P.ziegel, (x, y, m) => (!m.has(x - 1, y - 1) && x < 15 ? 4 : y > 6 ? 1 : x > 15 ? 1 : (y % 3 === 0 ? 1 : 2)));
  if (v) for (const [x, y] of [[4, 5], [7, 4], [12, 3]]) sp.put(x, y, P.moos[3]);
  // Axt-freie Rindenhäufchen
  for (const x of [2, 12, 25]) blade(sp, x, h - 1, 3, x < 14 ? -1 : 1);
  return sp.finish(ax, ay);
});

def('barrel', (v) => {
  const [w, h, ax, ay] = SZ.barrel, sp = new Sp(w, h);
  const M = new Mask(w, h); for (let y = 2; y < h - 1; y++) { const t = (y - 2) / (h - 3), hw = 5 + Math.sin(t * Math.PI) * 1.4; M.rect(Math.round(6 - hw), y, Math.round(hw * 2), 1); }
  paint(sp, M, P.holz, (x, y, m) => ((x - 1) % 3 === 2 ? 1 : x < 4 ? 3 : x > 8 ? 1 : 2));
  for (const y of [4, h - 5]) for (let x = 1; x < 12; x++) if (M.has(x, y)) { sp.put(x, y, P.dunkel[2]); sp.put(x, y + 1, x < 5 ? P.dunkel[3] : P.dunkel[1]); }
  const T = new Mask(w, h).ell(6, 2.4, 4.6, 2); paint(sp, T, P.schnitt, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2));
  if (v) for (let x = 3; x < 9; x++) sp.put(x, 2, P.wasser[3]);
  return sp.finish(ax, ay);
});

def('well', () => {
  const [w, h, ax, ay] = SZ.well, sp = new Sp(w, h);
  // hintere Pfosten
  const posts = new Mask(w, h).rect(4, 8, 3, 18).rect(23, 8, 3, 18);
  paint(sp, posts, P.holz, (x, y) => (x < 5 || (x > 22 && x < 24) ? 3 : 2));
  // Dach
  const roof = new Mask(w, h).poly([[1, 10], [15, 1], [29, 10]]).rect(1, 9, 28, 2);
  paint(sp, roof, P.ziegel, (x, y, m) => (!m.has(x - 1, y - 1) && x < 15 ? 4 : x > 15 ? 1 : (y % 3 === 0 ? 1 : 2)));
  // Rolle + Seil + Eimer
  for (let y = 11; y <= 17; y++) sp.put(15, y, P.korb[2]);
  const bk = new Mask(w, h).rect(13, 17, 5, 4); paint(sp, bk, P.holz, (x, y) => (y === 17 ? 3 : 2));
  // Brunnenring (Steine)
  const ring = new Mask(w, h).ell(15, 24, 12, 7).rect(3, 24, 24, 8);
  paint(sp, ring, P.stein, (x, y, m) => {
    const row = Math.floor((y - 20) / 4), off = row % 2 ? 4 : 0;
    if ((y - 20) % 4 === 3 && y > 25) return 1;
    if ((x + off) % 8 === 7 && y > 25) return 1;
    if (y < 22) return !m.has(x - 1, y - 1) ? 4 : 3;
    return x < 8 ? 3 : x > 21 ? 1 : 2;
  });
  const inner = new Mask(w, h).ell(15, 22.6, 8.6, 3.6);
  for (let y = 19; y <= 26; y++) for (let x = 5; x <= 25; x++) if (inner.has(x, y)) sp.put(x, y, y < 22 ? P.wasser[1] : P.wasser[2]);
  sp.put(11, 22, P.wasser[4]); sp.put(12, 22, P.wasser[3]);
  const mm = new Mask(w, h).ell(6, 29, 3.2, 2); mm.each((x, y) => { if (!ring.has(x, y)) mm.del(x, y); });
  paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3), { outline: P.moos[1] });
  for (const x of [1, 27]) blade(sp, x, h - 1, 3, x < 14 ? -1 : 1);
  return sp.finish(ax, ay);
});

def('basket', (v) => {
  const [w, h, ax, ay] = SZ.basket, sp = new Sp(w, h);
  // Pilze im Korb (klein)
  for (const [x, y, c] of [[5, 4, v ? P.holz : P.rot], [10, 3, P.schnitt]]) {
    const M = new Mask(w, h).ell(x, y, 2.8, 1.8); paint(sp, M, c, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : yy > y ? 1 : 3));
    if (c === P.rot) { sp.put(x - 1, y - 1, P.weiss[4]); sp.put(x + 1, y, P.weiss[3]); }
  }
  const K = new Mask(w, h).rect(2, 6, 11, 5);
  paint(sp, K, P.korb, (x, y, m) => (y === 6 ? 4 : (x + y) % 3 === 0 ? 1 : x < 5 ? 3 : 2));
  for (let a = 0; a < 7; a++) { sp.put(2 + a, 3 - Math.round(Math.sin((a / 6) * Math.PI) * 2.4) + 3, P.korb[3]); }
  return sp.finish(ax, ay);
});

def('chop', () => {
  const [w, h, ax, ay] = SZ.chop, sp = new Sp(w, h);
  const M = new Mask(w, h).rect(3, 8, 11, 7).rect(2, 13, 2, 3).rect(13, 13, 2, 3);
  paint(sp, M, P.stamm, (x, y) => (x < 6 ? 3 : x > 11 ? 1 : (x % 3 === 0 ? 1 : 2)));
  const T = new Mask(w, h).ell(8.5, 8, 6.2, 2.6); paint(sp, T, P.schnitt, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3));
  const ax2 = new Mask(w, h).line(10, 7, 13, 1, 0.7); paint(sp, ax2, P.holz, (x, y, m) => 2);
  const hd = new Mask(w, h).rect(10, 1, 5, 3); paint(sp, hd, P.stein, (x, y, m) => (y === 1 ? 4 : x > 12 ? 1 : 3));
  return sp.finish(ax, ay);
});
def('bucket', () => {
  const [w, h, ax, ay] = SZ.bucket, sp = new Sp(w, h);
  for (let a = Math.PI; a <= Math.PI * 2; a += 0.2) sp.put(5 + Math.cos(a) * 3.4, 3 + Math.sin(a) * 2.6, P.dunkel[3]);
  const M = new Mask(w, h).rect(1, 3, 8, 7);
  paint(sp, M, P.holz, (x, y) => (y === 3 ? 4 : x < 3 ? 3 : x > 6 ? 1 : (x === 4 ? 1 : 2)));
  for (let x = 1; x <= 8; x++) { sp.put(x, 5, P.dunkel[3]); sp.put(x, 9, P.dunkel[2]); }
  for (let x = 2; x <= 7; x++) sp.put(x, 3, P.wasser[3]);
  return sp.finish(ax, ay);
});
def('lanternpost', () => {
  const [w, h, ax, ay] = SZ.lanternpost, sp = new Sp(w, h);
  const M = new Mask(w, h).rect(3, 6, 3, 25).rect(3, 5, 7, 2);
  paint(sp, M, P.holz, (x, y) => (x < 4 ? 3 : x === 5 ? 1 : 2));
  const L = new Mask(w, h).rect(7, 8, 4, 7);
  paint(sp, L, P.dunkel, () => 2);
  for (let y = 9; y < 14; y++) for (let x = 8; x < 10; x++) { sp.put(x, y, y < 11 ? P.lampe[4] : P.lampe[2]); sp.glow(x, y, y < 11 ? P.lampe[4] : P.lampe[3]); }
  sp.put(8, 6, P.dunkel[0]); sp.put(9, 6, P.dunkel[0]);
  const mm = new Mask(w, h).ell(4, 29, 3.2, 1.8); paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3), { outline: P.moos[1] });
  for (const x of [2, 8]) blade(sp, x, h - 1, 3, x < 5 ? -1 : 1);
  return sp.finish(ax, ay, { halo: { dx: 3, dy: -17, r: 24, rgb: [255, 196, 110], a: 0.4 } });
});
def('stumptable', () => {
  const [w, h, ax, ay] = SZ.stumptable, sp = new Sp(w, h);
  const M = new Mask(w, h).rect(3, 9, 13, 11).rect(1, 17, 3, 4).rect(15, 17, 3, 4);
  paint(sp, M, P.stamm, (x, y) => (x < 6 ? 3 : x > 13 ? 1 : (x % 3 === 0 ? 1 : 2)));
  const T = new Mask(w, h).ell(9.5, 9, 8, 3.2); paint(sp, T, P.schnitt, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3));
  const cup = new Mask(w, h).rect(4, 3, 5, 5); paint(sp, cup, P.terra, (x, y) => (y === 3 ? 4 : x < 6 ? 3 : 2));
  sp.put(9, 4, P.terra[1]); sp.put(9, 5, P.terra[1]);
  const can = new Mask(w, h).rect(12, 4, 2, 4); paint(sp, can, P.leinen, (x, y) => (y === 4 ? 4 : 3));
  sp.glow(12, 2, P.lampe[3]); sp.glow(12, 3, P.lampe[2]); sp.put(12, 2, P.lampe[3]); sp.put(12, 3, P.lampe[2]);
  return sp.finish(ax, ay, { halo: { dx: 2, dy: -14, r: 14, rgb: [255, 200, 120], a: 0.3 } });
});
def('cairn', () => {
  const [w, h, ax, ay] = SZ.cairn, sp = new Sp(w, h);
  for (const [x, y, rx, ry] of [[6, 11, 5, 2.6], [6, 7.6, 3.8, 2.2], [6, 4.4, 2.5, 1.8]]) {
    const M = new Mask(w, h).ell(x, y, rx, ry);
    paint(sp, M, P.stein, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : !m.has(xx + 1, yy + 1) ? 1 : 2));
  }
  sp.put(3, 11, P.moos[3]); sp.put(4, 11, P.moos[2]);
  return sp.finish(ax, ay);
});
def('brush', () => {
  const [w, h, ax, ay] = SZ.brush, sp = new Sp(w, h);
  const M = new Mask(w, h).line(2, 9, 21, 5, 1.1).line(3, 6, 18, 10, 1).line(6, 10, 22, 9, 1).line(5, 4, 14, 8, 0.9).line(9, 3, 13, 9, 0.9);
  paint(sp, M, P.stamm, (x, y, m) => (!m.has(x, y - 1) || !m.has(x - 1, y - 1) ? 3 : !m.has(x, y + 1) ? 1 : 2));
  const lf = new Mask(w, h).ell(8, 6, 2.2, 1.4).ell(17, 7, 2, 1.3).ell(12, 4, 1.8, 1.2); lf.each((x, y) => { if (!M.has(x, y) && false) lf.del(x, y); });
  paint(sp, lf, P.herbst, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2));
  blade(sp, 4, h - 1, 3, -1); blade(sp, 20, h - 1, 3, 1);
  return sp.finish(ax, ay);
});
def('sign', () => {
  const [w, h, ax, ay] = SZ.sign, sp = new Sp(w, h);
  const post = new Mask(w, h).rect(7, 3, 3, 22); paint(sp, post, P.holz, (x) => (x < 8 ? 3 : x > 8 ? 1 : 2));
  for (const [y, len, dir] of [[5, 12, 1], [12, 11, -1]]) {
    const x0 = dir > 0 ? 3 : 4;
    const b = new Mask(w, h).rect(x0, y, len, 5); if (dir > 0) b.add(x0 + len, y + 2).add(x0 + len, y + 1).add(x0 + len + 1, y + 2); else b.add(x0 - 1, y + 2).add(x0 - 1, y + 1).add(x0 - 2, y + 2);
    paint(sp, b, P.schnitt, (x, yy, m) => (yy === y ? 4 : yy === y + 4 ? 1 : 3));
    for (let i = 0; i < 3; i++) { sp.put(x0 + 2 + i * 3, y + 2, P.holz[1]); sp.put(x0 + 3 + i * 3, y + 3, P.holz[1]); }
  }
  const mm = new Mask(w, h).ell(8, 24, 4, 1.6); paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3), { outline: P.moos[1] });
  return sp.finish(ax, ay);
});
def('washline', () => {
  const [w, h, ax, ay] = SZ.washline, sp = new Sp(w, h);
  for (const x of [3, 37]) { const M = new Mask(w, h).rect(x, 3, 3, 28); paint(sp, M, P.holz, (xx) => (xx === x ? 3 : xx === x + 2 ? 1 : 2)); }
  for (let x = 6; x <= 37; x++) sp.put(x, 5 + Math.round(Math.sin(((x - 6) / 31) * Math.PI) * 2), P.dunkel[3]);
  const cloth = (x0, ww, hh, ramp, stripe) => {
    const y0 = 7 + Math.round(Math.sin(((x0 + ww / 2 - 6) / 31) * Math.PI) * 2);
    const M = new Mask(w, h).rect(x0, y0, ww, hh);
    paint(sp, M, ramp, (x, y) => (y === y0 ? 4 : x === x0 ? 3 : x === x0 + ww - 1 ? 1 : (stripe && (y - y0) % 4 === 2 ? 3 : 2)));
    sp.put(x0 + 1, y0 - 1, P.holz[3]); sp.put(x0 + ww - 2, y0 - 1, P.holz[3]);
  };
  cloth(9, 9, 10, P.leinen, false); cloth(21, 6, 12, P.terra, true); cloth(29, 5, 8, P.laubK, false);
  for (const x of [2, 39]) blade(sp, x, h - 1, 3, x < 20 ? -1 : 1);
  return sp.finish(ax, ay);
});
def('fairydoor', () => {
  const [w, h, ax, ay] = SZ.fairydoor, sp = new Sp(w, h);
  const D = new Mask(w, h).ell(5.5, 6.5, 4.2, 5.4).rect(1, 7, 9, 6);
  paint(sp, D, P.holz, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : x > 7 ? 1 : 2));
  const in2 = new Mask(w, h).ell(5.5, 7, 2.8, 3.6).rect(3, 7, 5, 4);
  in2.each((x, y) => { sp.put(x, y, P.laubK[3]); });
  for (const [x, y] of [[5, 5], [6, 5]]) sp.glow(x, y, P.lampe[3]);
  sp.put(7, 9, P.gelb[3]); sp.put(4, 6, P.laubK[4]);
  for (const x of [0, 10]) blade(sp, x, h - 1, 3, x < 5 ? -1 : 1);
  return sp.finish(ax, ay, { halo: { dx: 0, dy: -7, r: 9, rgb: [255, 210, 130], a: 0.3 } });
});

// Brücke: v = Spannweite (Bachbreite + Ufer), Planken quer über den Bach (Wasser läuft senkrecht darunter durch)
def('bridge', (v) => {
  const w = Math.max(28, v), h = 26, sp = new Sp(w, h);
  // Schatten aufs Wasser (flach) und Auflager
  for (const x0 of [0, w - 5]) { const M = new Mask(w, h).rect(x0, 10, 5, 12); paint(sp, M, P.stein, (x, y) => (y === 10 ? 4 : x === x0 ? 3 : 2)); }
  // Geländer hinten
  const top = 3;
  for (const px of [2, Math.floor(w / 2) - 1, w - 5]) { const M = new Mask(w, h).rect(px, top, 3, 12); paint(sp, M, P.holz, (x) => (x === px ? 3 : x === px + 2 ? 1 : 2)); }
  const rail = new Mask(w, h).rect(1, top + 2, w - 2, 3);
  paint(sp, rail, P.holz, (x, y) => (y === top + 2 ? 4 : y === top + 4 ? 1 : 3));
  // Bohlen (Deck, 3/4-Ansicht)
  const dk = new Mask(w, h).rect(0, 13, w, 8);
  paint(sp, dk, P.holz, (x, y) => (y === 13 ? 4 : y >= 20 ? 1 : (x % 5 === 4 ? 1 : (x % 5 === 0 ? 3 : 2))));
  for (let x = 0; x < w; x += 5) { sp.put(x + 2, 16, P.holz[1]); sp.put(x + 2, 18, P.holz[1]); }
  // vordere Längsbalken
  for (let x = 0; x < w; x++) { sp.put(x, 21, P.holz[0]); sp.put(x, 22, P.holz[1]); }
  // Moos + Laub
  for (const x of [4, 9, w - 10, w - 6]) { sp.put(x, 13, P.moos[3]); sp.put(x + 1, 13, P.moos[2]); }
  sp.put(Math.floor(w / 2), 15, P.herbst[2]); sp.put(Math.floor(w / 2) + 1, 15, P.herbst[1]);
  // Efeu am Geländer
  for (let x = 3; x < w - 3; x += 4) { sp.put(x, top + 6, P.laub[2]); if (x % 8 === 3) sp.put(x, top + 7, P.laub[3]); }
  return sp.finish(Math.floor(w / 2), 21);
});

// --- Fuß-Büschel (Einbettung der Pflanzen): Anker = Fußpunkt Mitte -------------------------------------
function foot(kind, v) {
  const sp = new Sp(14, 9), rnd = R(`foot${kind}${v}`);
  const by = 7, dir = v % 2 ? 1 : -1;
  if (kind === 'moss') {
    const M = new Mask(14, 9).ell(7, 6, 5.4, 2.2).ell(4 + (v % 3), 5, 2.6, 1.8).ell(10, 5.6, 2.4, 1.6);
    paint(sp, M, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) && !m.has(x, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : ((x + y) % 5 === 0 ? 3 : 2)));
  } else if (kind === 'grass') {
    for (let i = 0; i < 6; i++) blade(sp, 2 + i * 2 + (v % 2), by, 3 + ((i * 5 + v) % 4), ((i + v) % 3 - 1) * 1.5);
    for (let x = 2; x <= 12; x++) sp.put(x, by + 1, P.gras[0]);
  } else if (kind === 'fern') {
    const sp2 = fernTuft(v);
    return sp2;
  } else if (kind === 'leaf') {
    const cols = [P.herbst, P.holz, P.gelb];
    for (let i = 0; i < 4; i++) { const x = 2 + Math.floor(rnd() * 9), y = 5 + Math.floor(rnd() * 3), c = cols[(i + v) % 3]; sp.put(x, y, c[3]); sp.put(x + 1, y, c[2]); sp.put(x, y + 1, c[1]); sp.put(x - 1, y, c[0]); sp.put(x + 2, y, c[0]); }
  } else if (kind === 'stone') {
    for (const [x, y, rx, ry] of [[4, 6, 2.8, 1.7], [9.5, 6.4, 2, 1.3]]) { const M = new Mask(14, 9).ell(x, y, rx, ry); paint(sp, M, P.stein, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : !m.has(xx + 1, yy + 1) ? 1 : 2)); }
    sp.put(3, 4, P.moos[3]); sp.put(4, 4, P.moos[2]);
  } else if (kind === 'flower') {
    const cols = [P.weiss, P.gelb, P.rosa, P.weiss, P.lila, P.gelb][v % 6];
    for (let i = 0; i < 4; i++) blade(sp, 2 + i * 3, by, 2 + (i % 2), i % 2 ? 1 : -1);
    for (const [x, y] of [[3, 3], [9, 2]]) { sp.put(x, y + 1, P.gras[1]); sp.put(x, y + 2, P.gras[1]); bloom(sp, x, y, cols); }
  } else {
    for (const [x, y] of [[2, 5], [6, 4], [10, 5]]) { sp.put(x, y, P.gras[3]); sp.put(x + 1, y, P.gras[2]); sp.put(x, y + 1, P.gras[2]); sp.put(x + 1, y + 1, P.gras[1]); sp.put(x - 1, y, P.gras[0]); sp.put(x + 2, y + 1, P.gras[0]); }
  }
  return sp.finish(7, 8);
}
function fernTuft(v) {
  const sp = new Sp(14, 9);
  for (const [dx, hh] of [[-1, 0.5], [-0.5, 0.95], [0.5, 0.9], [1, 0.5]]) {
    const M = new Mask(14, 9); frondMask(M, 7, 8, 7 + dx * 6, 8 - hh * 7, 1, 1);
    paint(sp, M, P.laub, (x, y, m) => (!m.has(x - 1, y - 1) ? 3 : !m.has(x + 1, y + 1) ? 1 : 2));
  }
  return sp.finish(7, 8);
}
for (const k of ['moss', 'grass', 'fern', 'leaf', 'stone', 'flower', 'clover']) def(`foot_${k}`, (v) => foot(k, v));

// --- Vordergrund (ragt vom Rand ins Bild; frisch, aber etwas dunkler/kühler als der Boden) ------------
const FG = [P.laubK[0], P.laub[1], P.laub[2], P.laub[3], P.laub[4]];
def('fgfern', (v) => {
  const sp = new Sp(46, 30), cx = 23;
  const sets = [[[-1, 0.55], [-0.7, 0.9], [-0.35, 1], [0.1, 1.05], [0.5, 0.92], [0.85, 0.7], [1, 0.4]], [[-1, 0.4], [-0.6, 0.8], [-0.2, 1], [0.25, 0.95], [0.65, 0.85], [1, 0.5]]][v % 2];
  sets.forEach(([dx, hh]) => {
    const M = new Mask(46, 30); frondMask(M, cx, 29, cx + dx * 22, 29 - hh * 25, 3 - Math.abs(dx) * 1.5, 2.2);
    paint(sp, M, FG, (x, y, m) => (!m.has(x - 1, y - 1) && !m.has(x, y - 1) ? 4 : !m.has(x - 1, y - 1) || !m.has(x, y - 1) ? 3 : !m.has(x + 1, y + 1) ? 1 : (x < cx ? 3 : 2)));
  });
  return sp.finish(cx, 29);
});
def('fggrass', (v) => {
  const sp = new Sp(30, 24), n = 11;
  for (let i = 0; i < n; i++) {
    const x = 2 + i * 2.5 + ((i * 7 + v) % 3) * 0.5, hh = 9 + ((i * 5 + v * 3) % 12), lean = (((i + v) % 3) - 1) * 1.2 + (i - n / 2) * 0.4;
    blade(sp, Math.round(x), 23, hh, lean, [FG[0], FG[1], FG[2], FG[3], FG[4]]);
    sp.put(Math.round(x) + 1, 23, FG[0]);
  }
  return sp.finish(15, 23);
});
def('fgbough', (v) => {
  const sp = new Sp(44, 26), rnd = R('bough' + v), py = v % 2 ? 14 : 10;
  const M = new Mask(44, 26);
  for (let x = 0; x < 38; x++) { const y = py + Math.sin(x / 9) * 2 + x * 0.06; M.ell(x, y, 1.3, 1.3); }
  paint(sp, M, P.stamm, (x, y, m) => (!m.has(x, y - 1) ? 3 : !m.has(x, y + 1) ? 1 : 2));
  for (let k = 0; k < 11; k++) {
    const x = 6 + k * 3, y = py + Math.sin(x / 9) * 2 + x * 0.06 + (rnd() < 0.5 ? -1 : 1) * (3 + rnd() * 4);
    clump(sp, x, y, 4.4, 3, k % 3 ? P.laub : P.laubK, rnd, { marks: false, bumps: 4 });
  }
  return sp.finish(0, py + 2);
});
def('fgbranch', (v) => {
  const sp = new Sp(36, 30), rnd = R('branch' + v);
  const M = new Mask(36, 30);
  for (let i = 0; i < 32; i++) M.ell(i * 0.92, i * 0.46 + Math.sin(i / 5) * 1.2, 1.2, 1.2);
  paint(sp, M, P.stamm, (x, y, m) => (!m.has(x, y - 1) ? 3 : !m.has(x, y + 1) ? 1 : 2));
  for (let k = 0; k < 9; k++) { const i = 6 + k * 3, x = i * 0.92 + (rnd() - 0.5) * 3, y = i * 0.46 + 4 + rnd() * 8; clump(sp, x, y, 4.2, 2.8, k % 3 ? P.laub : P.laubK, rnd, { marks: false, bumps: 4 }); }
  return sp.finish(0, 0);
});

// Verzeichnis der Namen (für Tests/Prüfungen)
export const KINDS = Object.keys(BUILD);
