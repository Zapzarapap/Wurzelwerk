// Blumenwiese – Sprites (Teile) im Stil „Cozy Chunky“ (art/STYLE2.md): farbige Outline um alles,
// 3–4-Ton-Cell-Shading, Licht oben links, frische leuchtende Farben, keine Körnung.
// Werkzeug/Palette: blumenwiese_kit.js. Layout und Boden: blumenwiese.js.
// Maße: SZ = [Breite, Höhe, ankerX, ankerY] (Anker = Fußpunkt). Bäume: TREE_DIMS (Anker unten Mitte).
import { P, Sp, Mask, paint, clump, rimTone, mixc, rng, SHADOW } from './blumenwiese_kit.js';

export { P };
export const SHADOW_RGB = SHADOW;

export const SZ = {
  cottage: [108, 94, 54, 93], barn: [100, 86, 50, 85], bales: [44, 22, 22, 21], bale: [20, 16, 10, 15],
  scarecrow: [26, 38, 13, 37], hives: [46, 24, 23, 23], hivebox: [16, 21, 8, 20], skep: [15, 15, 7, 14],
  birdhouse: [15, 36, 7, 35], picnic: [32, 14, 16, 13], bench: [30, 16, 15, 15], ladder: [14, 36, 7, 35],
  applebasket: [15, 11, 7, 10], barrow: [30, 18, 15, 17], barrel: [14, 18, 7, 17], lamppost: [12, 36, 4, 35],
  sign: [20, 28, 9, 27], cart: [38, 26, 19, 25], well: [30, 34, 15, 33], reeds: [13, 22, 6, 21], cattail: [11, 24, 5, 23],
  gate: [26, 22, 13, 21], tuft: [13, 11, 6, 10], flowers: [15, 11, 7, 10], daisies: [15, 8, 7, 7], clover: [11, 5, 5, 4],
  pebbles: [13, 6, 6, 5], apples: [12, 5, 6, 4], stump: [22, 15, 11, 14], rock: [24, 16, 12, 15], molehill: [12, 6, 6, 5],
  bush: [30, 21, 15, 20], rosebush: [26, 20, 13, 19], watercan: [14, 10, 7, 9], frog: [9, 7, 4, 6], hedgehog: [13, 9, 6, 8],
  cat: [16, 9, 8, 8], snail: [9, 6, 4, 5], wetstone: [18, 9, 9, 8], jetty: [16, 30, 8, 22],
};
/** Bäume: [w, h] je Art/Variante. Laubbäume ≈ 56–72 breit, 80–100 hoch (STYLE2 Regel 8). */
export const TREE_DIMS = {
  oak: [[66, 94], [72, 100], [62, 88]],
  fruit: [[56, 78], [58, 80], [54, 76], [56, 78]], // Apfel, Birne, Pflaume, Kirsche
  autumn: [[60, 88], [56, 82]],
  poplar: [[30, 98], [28, 90]],
  swing: [[74, 98]],
  bush: [[30, 21]], rosebush: [[26, 20]], bigbush: [[46, 32], [40, 28]], // nur im Rahmen: niedrige Büsche
};
export const TRUNK_W = { oak: 12, fruit: 9, autumn: 11, poplar: 7, swing: 12 };
export const treeDims = (kind, v) => { const l = TREE_DIMS[kind]; const [w, h] = l[v % l.length]; return { w, h }; };

const R = (seed) => rng('bw:art:' + seed);

// --- kleine Zeichner ---------------------------------------------------------------------------
/** Grashalm von (x, y) nach oben, len px, lean = seitlicher Versatz am Ende. */
function blade(sp, x, y, len, lean, ramp = P.wiese, top = 4) {
  for (let i = 0; i < len; i++) {
    const t = i / Math.max(1, len - 1);
    sp.put(Math.round(x + lean * t * t), y - i, i === len - 1 ? ramp[top] : i < 2 ? ramp[1] : ramp[lean < 0 ? 3 : 2]);
  }
}
/** Kleine klare Blüte (Kreuz aus 4 Blättern + Mitte). */
function bloom(sp, x, y, ramp, mid = P.gelb[3]) {
  sp.put(x - 1, y, ramp[3]); sp.put(x + 1, y, ramp[2]); sp.put(x, y - 1, ramp[4]); sp.put(x, y + 1, ramp[2]); sp.put(x, y, mid);
}
/** Größere Blüte mit Outline (Rosen, Mohn): 3×3 + Rand. */
function bigBloom(sp, x, y, ramp, center = null) {
  const M = new Mask(sp.w, sp.h).rect(x - 1, y - 1, 3, 3).add(x - 2, y).add(x + 2, y).add(x, y - 2).add(x, y + 2);
  paint(sp, M, ramp, (xx, yy, m) => (!m.has(xx - 1, yy - 1) && !m.has(xx, yy - 1) ? 4 : !m.has(xx + 1, yy + 1) ? 1 : (xx <= x && yy <= y ? 3 : 2)));
  if (center) sp.put(x, y, center);
  else { sp.put(x, y, ramp[1]); sp.put(x - 1, y - 1, ramp[4]); }
}
/** Kleines Blatt (3 × 2 px mit Outline). */
export function leaf(sp, x, y, ramp) {
  sp.put(x - 1, y, ramp[0]); sp.put(x + 2, y, ramp[0]); sp.put(x, y - 1, ramp[0]); sp.put(x + 1, y - 1, ramp[0]); sp.put(x, y + 1, ramp[0]); sp.put(x + 1, y + 1, ramp[0]);
  sp.put(x, y, ramp[3]); sp.put(x + 1, y, ramp[2]);
}
/** Frucht 2×2 mit Glanzpunkt und Outline unten rechts. */
function fruit(sp, x, y, ramp) {
  sp.put(x, y, ramp[3]); sp.put(x + 1, y, ramp[2]); sp.put(x, y + 1, ramp[2]); sp.put(x + 1, y + 1, ramp[1]);
  sp.put(x + 2, y, ramp[0]); sp.put(x + 2, y + 1, ramp[0]); sp.put(x, y + 2, ramp[0]); sp.put(x + 1, y + 2, ramp[0]); sp.put(x - 1, y + 1, ramp[0]);
  sp.put(x, y - 1, ramp[0]); sp.put(x + 1, y - 1, ramp[0]); sp.put(x - 1, y, ramp[0]);
  sp.put(x, y, ramp[4]);
}
/** Stein-/Felsform: Maske → Cell-Shading (Oberseite hell, Front mittel, Unterseite dunkel). */
function rock(sp, M, cx, cy, rx, ry, ramp = P.stein) {
  paint(sp, M, ramp, (x, y, m) => {
    const lx = (x - cx) / rx, ly = (y - cy) / ry;
    if (!m.has(x - 1, y - 1) && !m.has(x, y - 1)) return 4;
    if (ly < -0.32 && lx < 0.55) return 3;
    if (ly > 0.42 || lx > 0.55) return 1;
    return 2;
  });
}
/** Moosflecken auf einer Form */
function mossOn(sp, base, spots) {
  const mm = new Mask(sp.w, sp.h);
  for (const [x, y, rx, ry] of spots) mm.ell(x, y, rx, ry);
  mm.each((x, y) => { if (!base.has(x, y)) mm.del(x, y); });
  paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3), { outline: P.moos[1] });
}
/** Planke/Balken als Rechteck mit Cell-Shading */
function plank(sp, x, y, w, h, ramp = P.holz, o = {}) {
  const M = new Mask(sp.w, sp.h).rect(x, y, w, h);
  paint(sp, M, ramp, (xx, yy) => (yy === y ? 4 : yy === y + h - 1 ? 1 : xx === x ? 3 : 2), o);
  return M;
}
function post(sp, x, y, w, h, ramp = P.holz, o = {}) {
  const M = new Mask(sp.w, sp.h).rect(x, y, w, h);
  paint(sp, M, ramp, (xx, yy) => (yy === y ? 4 : xx === x ? 3 : xx === x + w - 1 ? 1 : 2), o);
  return M;
}

// =================================================================================================
export const BUILD = {};
const def = (name, fn) => { BUILD[name] = fn; };

// =================================================================================================
//  Bäume
// =================================================================================================
function trunk(sp, cx, base, topY, tw, flare, rnd, ramp = P.stamm, { moss = true } = {}) {
  const M = new Mask(sp.w, sp.h), hw = tw / 2;
  for (let y = Math.round(topY); y <= base; y++) {
    const fl = Math.max(0, flare - (base - y)) * 0.9;
    const w = hw * (0.8 + 0.2 * ((y - topY) / Math.max(1, base - topY))) + fl;
    for (let x = Math.round(cx - w); x < Math.round(cx + w); x++) M.add(x, y);
  }
  for (const [s, len, th] of [[-1, 6, 3], [1, 7, 3.4], [-1, 3, 2], [1, 4, 2]]) {
    if (len > tw * 0.8 + 3) continue;
    const y0 = base - 3;
    for (let i = 0; i <= len; i++) { const t = i / len; M.ell(cx + s * (hw - 2 + i), y0 + t * 3.4, th * (1 - t * 0.7) * 0.5 + 0.5, th * (1 - t * 0.7) * 0.5 + 0.5); }
  }
  const grooves = new Set();
  for (let k = 0; k < Math.max(2, Math.round(tw / 3)); k++) {
    const gx = Math.round(cx - hw + 2 + rnd() * (tw - 4));
    let gy = Math.round(topY) + Math.round(rnd() * 6);
    while (gy < base - 2) { const len = 3 + Math.floor(rnd() * 4); for (let j = 0; j < len; j++) grooves.add(`${gx + (j > 2 ? 1 : 0)},${gy + j}`); gy += len + 4 + Math.floor(rnd() * 7); }
  }
  paint(sp, M, ramp, (x, y) => {
    const u = (x - (cx - hw)) / tw;
    if (grooves.has(`${x},${y}`) && u > 0.2 && u < 0.9) return 1;
    return u < 0.28 ? 3 : u < 0.68 ? 2 : 1;
  });
  for (let y = Math.round(topY); y <= base - 2; y++) {
    const xa = Math.round(cx - hw * (0.8 + 0.2 * ((y - topY) / Math.max(1, base - topY))));
    if (y % 5 !== 0) sp.put(xa, y, ramp[4]);
  }
  if (moss) mossOn(sp, M, [[cx - hw + 1, base - 3, 2.4, 1.8], [cx - hw + 0.5, base - 7, 1.6, 2]]);
  return M;
}

function crownOf(sp, cx, cy, rx, ry, pal, back, rnd, rows) {
  const clumps = [];
  rows.forEach(([ty, xs, rr, shift]) => {
    xs.forEach((tx) => clumps.push({ x: cx + tx * rx + (rnd() - 0.5) * 2.5, y: cy + ty * ry + (rnd() - 0.5) * 2, rx: rr * rx * (0.92 + rnd() * 0.18), ry: rr * rx * (0.82 + rnd() * 0.14), shift }));
  });
  clumps.sort((a, b) => a.y - b.y);
  const U = new Mask(sp.w, sp.h);
  for (const c of clumps) U.union(clump(sp, c.x, c.y, c.rx, c.ry, c.shift < 0 ? back : pal, rnd, { crescent: c.rx > 12 ? 3 : 2, outline: mixc(pal[0], pal[1], 0.5), bumps: Math.round(c.rx * 0.9) }));
  U.each((x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!U.has(x + dx, y + dy)) sp.put(x + dx, y + dy, pal[0]); });
  return U;
}
const mixRamp = (a, b, t) => a.map((c, i) => mixc(c, b[i], t));

const ROWS_OAK = [[-0.6, [-0.25, 0.3], 0.3, 0], [-0.22, [-0.64, 0, 0.62], 0.32, 0], [0.16, [-0.8, -0.26, 0.3, 0.8], 0.29, 0], [0.5, [-0.5, 0.05, 0.55], 0.26, -1]];
const ROWS_FRUIT = [[-0.5, [-0.3, 0.3], 0.34, 0], [-0.05, [-0.66, 0, 0.66], 0.33, 0], [0.42, [-0.5, 0.08, 0.6], 0.29, -1]];

function oak(v, swing = false) {
  const [w, h] = swing ? TREE_DIMS.swing[0] : TREE_DIMS.oak[v % 3];
  const sp = new Sp(w, h), rnd = rng(`bw:oak:${v}:${swing}`);
  const cx = swing ? 26 : Math.floor(w / 2), base = h - 1;
  const rx = (swing ? 48 : w) / 2 - 3, ry = Math.round(h * 0.33), cy = ry + 3;
  trunk(sp, cx, base, cy + ry * 0.2, 12, 5, rnd);
  const br = new Mask(w, h);
  br.line(cx - 1, cy + ry * 0.8, cx - rx * 0.42, cy + ry * 0.38, 1.7).line(cx + 1, cy + ry * 0.8, cx + rx * 0.4, cy + ry * 0.45, 1.5);
  if (swing) br.line(cx + 3, cy + ry * 0.95, w - 6, cy + ry * 0.9, 1.6);
  paint(sp, br, P.stamm, (x, y, m) => (!m.has(x - 1, y - 1) ? 3 : !m.has(x + 1, y + 1) ? 1 : 2));
  const back = v === 2 ? P.laubK : mixRamp(P.laub, P.laubK, 0.5);
  crownOf(sp, cx, cy, rx, ry, P.laub, back, rnd, ROWS_OAK);
  if (swing) {
    // Ast nach rechts mit Schaukel (Seile + Brett)
    const bx0 = cx + rx * 0.7, by = Math.round(cy + ry * 0.9);
    const lim = new Mask(w, h); lim.line(bx0, by, w - 5, by + 1, 1.5);
    paint(sp, lim, P.stamm, (x, y, m) => (!m.has(x, y - 1) ? 3 : !m.has(x, y + 1) ? 1 : 2));
    for (const [x, y, rx2] of [[w - 9, by - 3, 5], [w - 16, by - 2, 4]]) clump(sp, x, y, rx2, 3.6, P.laub, rnd, { marks: false, outline: P.laub[0] });
    const sx0 = w - 18, sx1 = w - 8, seatY = base - 9;
    for (let y = by + 2; y < seatY; y++) { sp.put(sx0, y, P.korb[2]); sp.put(sx1, y, P.korb[2]); }
    plank(sp, sx0 - 2, seatY, sx1 - sx0 + 5, 3, P.holz);
  }
  if (v === 1 && !swing) for (const [fx, fy] of [[-0.55, 0.1], [0.4, 0.3], [0.1, -0.4]]) { // ein paar Herbstblätter
    const o = new Mask(w, h).ell(cx + fx * rx, cy + fy * ry, 2.2, 1.6); paint(sp, o, P.herbst, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2));
  }
  return sp.finish(cx, base);
}

const FRUIT = [P.rot, P.birne, P.pflaume, P.kirsche];
function fruitTree(v) {
  const [w, h] = TREE_DIMS.fruit[v % 4];
  const sp = new Sp(w, h), rnd = rng(`bw:fruit:${v}`);
  const cx = Math.floor(w / 2), base = h - 1;
  const rx = w / 2 - 3, ry = Math.round(h * 0.34), cy = ry + 3;
  trunk(sp, cx, base, cy + ry * 0.4, 9, 4, rnd);
  const br = new Mask(w, h);
  br.line(cx, cy + ry * 1.05, cx - rx * 0.5, cy + ry * 0.45, 1.4).line(cx, cy + ry * 1.0, cx + rx * 0.45, cy + ry * 0.4, 1.3);
  paint(sp, br, P.stamm, (x, y, m) => (!m.has(x - 1, y - 1) ? 3 : !m.has(x + 1, y + 1) ? 1 : 2));
  const pal = v === 1 ? mixRamp(P.laub, P.wiese, 0.35) : P.laub;
  const U = crownOf(sp, cx, cy, rx, ry, pal, P.laubK, rnd, ROWS_FRUIT);
  // Früchte: groß, glänzend
  const fr = FRUIT[v % 4];
  const pts = [[-0.62, 0.05], [-0.3, 0.42], [0.05, 0.18], [0.4, 0.45], [0.66, 0.0], [-0.15, -0.35], [0.3, -0.2], [-0.5, -0.3], [0.1, 0.62], [0.55, -0.45]];
  for (const [fx, fy] of pts) {
    const x = Math.round(cx + fx * rx), y = Math.round(cy + fy * ry);
    if (!U.has(x, y) || !U.has(x + 2, y + 2)) continue;
    if (v === 3) { fruit(sp, x, y, fr); fruit(sp, x + 2, y + 1, fr); sp.put(x + 1, y - 2, P.laub[1]); } else fruit(sp, x, y, fr);
  }
  if (v === 2) for (const [fx, fy] of [[-0.2, 0.0], [0.5, 0.2]]) { const x = Math.round(cx + fx * rx), y = Math.round(cy + fy * ry); if (U.has(x, y)) fruit(sp, x, y, fr); }
  return sp.finish(cx, base);
}

function autumnTree(v) {
  const [w, h] = TREE_DIMS.autumn[v % 2];
  const sp = new Sp(w, h), rnd = rng(`bw:autumn:${v}`);
  const cx = Math.floor(w / 2), base = h - 1;
  const rx = w / 2 - 3, ry = Math.round(h * 0.33), cy = ry + 3;
  trunk(sp, cx, base, cy + ry * 0.2, 11, 5, rnd);
  const br = new Mask(w, h);
  br.line(cx - 1, cy + ry * 0.8, cx - rx * 0.42, cy + ry * 0.38, 1.6).line(cx + 1, cy + ry * 0.8, cx + rx * 0.4, cy + ry * 0.45, 1.4);
  paint(sp, br, P.stamm, (x, y, m) => (!m.has(x - 1, y - 1) ? 3 : !m.has(x + 1, y + 1) ? 1 : 2));
  const pal = v ? P.orange : P.herbst;
  crownOf(sp, cx, cy, rx, ry, pal, mixRamp(P.herbst, P.rot, 0.35), rnd, ROWS_OAK);
  return sp.finish(cx, base);
}

function poplar(v) {
  const [w, h] = TREE_DIMS.poplar[v % 2];
  const sp = new Sp(w, h), rnd = rng(`bw:poplar:${v}`);
  const cx = Math.floor(w / 2), base = h - 1;
  trunk(sp, cx, base, base - 16, 7, 3, rnd, P.stamm, { moss: false });
  const U = new Mask(w, h);
  const top = 3, bot = base - 12, n = 7;
  for (let k = 0; k < n; k++) {
    const t = k / (n - 1), y = top + 6 + t * (bot - top - 10);
    const r = (w / 2 - 3) * (0.55 + 0.45 * Math.sin(Math.min(1, t * 1.25 + 0.15) * Math.PI));
    for (const s of k % 2 ? [-1, 1] : [0]) U.union(clump(sp, cx + s * r * 0.42, y, Math.max(4, r * (s ? 0.62 : 0.95)), 6.4, k > n - 3 ? mixRamp(P.laub, P.laubK, 0.5) : P.laub, rnd, { marks: true, outline: mixc(P.laub[0], P.laub[1], 0.5), crescent: 2 }));
  }
  U.each((x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!U.has(x + dx, y + dy)) sp.put(x + dx, y + dy, P.laub[0]); });
  return sp.finish(cx, base);
}

def('oak', (v) => oak(v % 3));
def('swing', () => oak(0, true));
def('fruit', (v) => fruitTree(v % 4));
def('autumn', (v) => autumnTree(v % 2));
def('poplar', (v) => poplar(v % 2));

// =================================================================================================
//  Büsche, Steine, Kleinkram
// =================================================================================================
function bush(v) {
  const [w, h, ax, ay] = SZ.bush, sp = new Sp(w, h), rnd = R('bush' + v);
  const pal = v % 2 ? P.hecke : P.laub;
  const U = new Mask(w, h);
  for (const [x, y, rx, ry] of [[8, 13, 6.5, 5.4], [22, 13, 6.8, 5.6], [15, 10, 9, 6.6], [11, 15, 7, 4.6], [20, 15.5, 7, 4.4]]) U.union(clump(sp, x, y, rx, ry, pal, rnd, { outline: mixc(pal[0], pal[1], 0.5) }));
  U.each((x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!U.has(x + dx, y + dy)) sp.put(x + dx, y + dy, pal[0]); });
  if (v === 2) for (const [x, y] of [[8, 10], [14, 7], [21, 11], [12, 14], [18, 15], [25, 13]]) fruit(sp, x, y, P.blau);
  else if (v === 1) for (const [x, y] of [[9, 9], [16, 6], [22, 10], [13, 13], [19, 14]]) bloom(sp, x, y, P.weiss);
  else if (v === 3) for (const [x, y] of [[8, 10], [15, 7], [22, 11], [12, 14]]) fruit(sp, x, y, P.rot);
  return sp.finish(ax, ay);
}
def('bush', (v) => bush(v % 4));
// Großer Randbusch (nur Rahmen): drei Klumpen, hell, mit Blüten oder Beeren
def('bigbush', (v) => {
  const { w, h } = treeDims('bigbush', v), sp = new Sp(w, h), rnd = R('bigbush' + v), U = new Mask(w, h);
  const pal = v % 2 ? P.laub : P.laubK, s = w / 46;
  for (const [x, y, rx, ry] of [[13, 20, 9, 7.5], [32, 20, 9.5, 7.8], [22, 14, 11, 9], [17, 25, 11, 5], [30, 26, 10, 4.6]]) U.union(clump(sp, x * s, y * s, rx * s, ry * s, pal, rnd, { outline: pal[0], crescent: 2 }));
  U.each((x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!U.has(x + dx, y + dy)) sp.put(x + dx, y + dy, pal[0]); });
  const dots = [[10, 15], [18, 9], [26, 12], [33, 17], [15, 22], [28, 23]];
  for (const [x, y] of dots) { if (v === 0) bloom(sp, Math.round(x * s), Math.round(y * s), P.rosa); else if (v === 1) fruit(sp, Math.round(x * s), Math.round(y * s), P.rot); }
  return sp.finish(Math.round(w / 2), h - 1);
});

def('rosebush', (v) => {
  const [w, h, ax, ay] = SZ.rosebush, sp = new Sp(w, h), rnd = R('rb' + v);
  const U = new Mask(w, h);
  for (const [x, y, rx, ry] of [[8, 12, 6, 5], [18, 12, 6.5, 5.2], [13, 9, 7.5, 6], [13, 15, 8, 4]]) U.union(clump(sp, x, y, rx, ry, P.laub, rnd, { outline: P.laub[0], marks: false }));
  const rc = [P.rosa, P.rot, P.weiss][v % 3];
  for (const [x, y] of [[7, 9], [13, 6], [19, 9], [10, 13], [17, 14], [22, 12]]) bigBloom(sp, x, y, rc);
  return sp.finish(ax, ay);
});

def('rock', (v) => {
  const [w, h, ax, ay] = SZ.rock, sp = new Sp(w, h);
  const cx = w / 2, cy = h * 0.58, rx = w / 2 - 2, ry = h * 0.4;
  const M = new Mask(w, h).ell(cx, cy, rx, ry).ell(cx - 3, cy - 2, rx * 0.6, ry * 0.7).rect(Math.round(cx - rx * 0.7), Math.round(cy + ry * 0.4), Math.round(rx * 1.4), 2);
  rock(sp, M, cx, cy, rx, ry);
  mossOn(sp, M, [[cx - 4, 4, 4, 1.8], [cx + 3, 4.5, 3, 1.4]]);
  for (const dx of [-rx * 0.8, rx * 0.6]) blade(sp, Math.round(cx + dx), h - 1, 3, dx < 0 ? -1 : 1);
  if (v) { sp.put(cx + 4, cy, P.stein[1]); sp.put(cx + 5, cy + 1, P.stein[1]); }
  return sp.finish(ax, ay);
});
def('wetstone', () => {
  const [w, h, ax, ay] = SZ.wetstone, sp = new Sp(w, h);
  const M = new Mask(w, h).ell(w / 2, 4.5, 7, 3.2);
  rock(sp, M, w / 2, 4.5, 7, 3.2);
  mossOn(sp, M, [[w / 2 - 2, 2.5, 3, 1.2]]);
  for (const x of [1, 3, 14, 16]) sp.put(x, 7, P.wasser[3]);
  return sp.finish(ax, ay);
});
def('stump', (v) => {
  const [w, h, ax, ay] = SZ.stump, sp = new Sp(w, h), cx = w / 2;
  const M = new Mask(w, h);
  for (let y = 5; y <= h - 2; y++) { const fl = Math.max(0, y - (h - 6)) * 0.9; M.rect(Math.round(cx - 6 - fl), y, Math.round(12 + fl * 2), 1); }
  paint(sp, M, P.stamm, (x, y) => { const u = (x - (cx - 7)) / 14; if ((x + (y >> 1)) % 4 === 0 && u > 0.2 && y > 8) return 1; return u < 0.28 ? 3 : u < 0.68 ? 2 : 1; });
  const T = new Mask(w, h).ell(cx, 4.6, 7, 3.4);
  paint(sp, T, P.schnitt, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3));
  for (let a = 0; a < 6.28; a += 0.14) sp.put(cx + Math.cos(a) * 4.2, 4.6 + Math.sin(a) * 1.9, P.schnitt[2]);
  mossOn(sp, M, [[cx - 5, 9, 2.2, 2]]);
  blade(sp, 2, h - 1, 3, -1); blade(sp, w - 3, h - 1, 3, 1);
  if (v) bloom(sp, cx + 7, h - 4, P.weiss);
  return sp.finish(ax, ay);
});
def('tuft', (v) => {
  const [w, h, ax, ay] = SZ.tuft, sp = new Sp(w, h);
  for (const [x, len, lean] of [[2, 5, -2], [4, 8, -1], [6, 10, 0], [8, 8, 1], [10, 5, 2], [5, 6, -1], [7, 7, 1]]) blade(sp, x, h - 2, len - (v % 2), lean * 2);
  for (let x = 2; x <= 10; x++) sp.put(x, h - 1, P.wiese[0]);
  return sp.finish(ax, ay);
});
const FLOWER_SETS = [[P.weiss, P.weiss, P.gelb], [P.rosa, P.weiss, P.rosa], [P.gelb, P.gelb, P.orange], [P.lila, P.blau, P.lila], [P.rot, P.rot, P.gelb], [P.blau, P.weiss, P.blau]];
def('flowers', (v) => {
  const [w, h, ax, ay] = SZ.flowers, sp = new Sp(w, h);
  const cols = FLOWER_SETS[v % FLOWER_SETS.length];
  for (const [x, top, k] of [[3, 3, 0], [7, 1, 1], [11, 4, 2]]) {
    for (let y = top + 2; y < h - 1; y++) sp.put(x, y, P.wiese[1]);
    sp.put(x - 1, h - 3, P.wiese[3]); sp.put(x + 1, h - 4, P.wiese[2]);
    bigBloom(sp, x, top + 1, cols[k], k === 1 || cols[k] === P.weiss ? P.gelb[3] : null);
  }
  for (let x = 1; x <= 13; x++) sp.put(x, h - 1, P.wiese[0]);
  return sp.finish(ax, ay);
});
def('daisies', (v) => {
  const [w, h, ax, ay] = SZ.daisies, sp = new Sp(w, h);
  for (const [x, y] of [[3, 3], [8, 2], [12, 4], [6, 5]]) { sp.put(x, y + 1, P.wiese[1]); bloom(sp, x, y, v % 2 ? P.gelb : P.weiss, v % 2 ? P.orange[2] : P.gelb[3]); }
  for (let x = 1; x <= 13; x++) sp.under(x, h - 1, P.wiese[1]);
  return sp.finish(ax, ay);
});
def('clover', () => {
  const [w, h, ax, ay] = SZ.clover, sp = new Sp(w, h);
  for (const [x, y] of [[2, 2], [5, 1], [8, 2]]) { sp.put(x, y, P.wiese[4]); sp.put(x + 1, y, P.wiese[3]); sp.put(x, y + 1, P.wiese[2]); sp.put(x + 1, y + 1, P.wiese[1]); sp.put(x - 1, y, P.wiese[0]); sp.put(x + 2, y + 1, P.wiese[0]); }
  bloom(sp, 6, 1, P.rosa, P.rosa[4]);
  return sp.finish(ax, ay);
});
def('pebbles', (v) => {
  const [w, h, ax, ay] = SZ.pebbles, sp = new Sp(w, h);
  for (const [x, y, rx, ry, ok] of [[4, 3.2, 2.8, 1.9, 1], [9, 3.6, 2, 1.5, v !== 1]]) {
    if (!ok) continue;
    const M = new Mask(w, h).ell(x, y, rx, ry);
    paint(sp, M, P.stein, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : !m.has(xx + 1, yy + 1) ? 1 : 2));
  }
  sp.put(3, 1, P.moos[3]); sp.put(4, 1, P.moos[2]);
  return sp.finish(ax, ay);
});
def('apples', (v) => {
  const [w, h, ax, ay] = SZ.apples, sp = new Sp(w, h), fr = FRUIT[v % 4];
  fruit(sp, 2, 1, fr); fruit(sp, 7, 2, fr);
  return sp.finish(ax, ay);
});
def('molehill', () => {
  const [w, h, ax, ay] = SZ.molehill, sp = new Sp(w, h);
  const M = new Mask(w, h).ell(6, 4, 5, 2.6);
  paint(sp, M, P.weg, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : (x + y) % 4 === 0 ? 3 : 2));
  return sp.finish(ax, ay);
});
def('watercan', () => {
  const [w, h, ax, ay] = SZ.watercan, sp = new Sp(w, h);
  const B = new Mask(w, h).rect(3, 3, 7, 6);
  paint(sp, B, P.farbe_blau, (x, y) => (y === 3 ? 4 : x === 3 ? 3 : x === 9 ? 1 : 2));
  const sp2 = new Mask(w, h).line(10, 6, 13, 2, 0.6); paint(sp, sp2, P.farbe_blau, () => 2);
  for (let x = 4; x <= 8; x++) sp.put(x, 1 + (x === 4 || x === 8 ? 1 : 0), P.farbe_blau[1]);
  return sp.finish(ax, ay);
});
def('frog', () => {
  const [w, h, ax, ay] = SZ.frog, sp = new Sp(w, h);
  const M = new Mask(w, h).ell(4.5, 4, 3.2, 2).rect(1, 5, 2, 1).rect(6, 5, 2, 1);
  paint(sp, M, P.wiese, rimTone(1));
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
def('cat', () => { // schlafende Katze (eingerollt)
  const [w, h, ax, ay] = SZ.cat, sp = new Sp(w, h);
  const B = new Mask(w, h).ell(8, 5, 6.5, 3.4); paint(sp, B, P.orange, rimTone(2));
  const Hd = new Mask(w, h).ell(3.6, 4.6, 2.8, 2.4).add(2, 1).add(2, 2).add(5, 2); paint(sp, Hd, P.orange, rimTone(1));
  for (const x of [7, 10, 12]) sp.put(x, 3, P.orange[1]);
  sp.put(3, 5, P.orange[0]); sp.put(4, 5, P.orange[0]);
  const T = new Mask(w, h).ell(9, 7.4, 5, 1.2); paint(sp, T, P.orange, (x) => (x < 7 ? 4 : 3));
  return sp.finish(ax, ay);
});
def('snail', () => {
  const [w, h, ax, ay] = SZ.snail, sp = new Sp(w, h);
  const S = new Mask(w, h).ell(5, 2.8, 2.6, 2.4); paint(sp, S, P.holz, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : (x + y) % 3 === 0 ? 1 : 3));
  for (let x = 1; x <= 8; x++) sp.put(x, 5, x < 3 ? P.creme[3] : P.creme[2]);
  sp.put(1, 3, P.creme[1]); sp.put(1, 4, P.creme[2]);
  return sp.finish(ax, ay);
});

// =================================================================================================
//  Hof: Cottage (Referenz 7) – Stein, lila Schieferdach mit Efeu, Gaube, orange Laibungen,
//  Blumenkästen, Fingerhut und Rittersporn am Haus, Rundbogentür, Laterne
// =================================================================================================
function spikeFlower(sp, x, base, hgt, ramp, rnd) {
  for (let y = base; y > base - hgt + 3; y--) sp.put(x, y, P.laub[1]);
  for (let i = 0; i < hgt - 3; i += 2) {
    const y = base - 4 - i, wd = i < hgt * 0.5 ? 1 : 0;
    const t = i % 4 === 0;
    sp.put(x - 1 - (t ? wd : 0), y, ramp[0]); sp.put(x + 1 + (t ? 0 : wd), y, ramp[0]);
    sp.put(x - (t ? wd : 0), y, ramp[i < 4 ? 2 : 3]); sp.put(x + (t ? 0 : wd), y, ramp[2]);
    sp.put(x, y - 1, ramp[i > hgt - 6 ? 4 : 3]);
  }
  sp.put(x, base - hgt + 1, ramp[0]);
  for (const s of [-1, 1]) { leaf(sp, x + s * 2 - (s < 0 ? 1 : 0), base - 1, P.laub); }
}

function cottage() {
  const [w, h, ax, ay] = SZ.cottage, sp = new Sp(w, h), rnd = R('cottage');
  const GY = h - 1;
  // Schornstein
  const CHM = new Mask(w, h).rect(72, 3, 11, 26);
  paint(sp, CHM, P.stein, (x, y) => {
    const u = (x - 72) / 11, row = Math.floor((y - 3) / 4), off = row % 2 ? 3 : 0;
    if ((y - 3) % 4 === 3) return 1;
    if ((x - 72 + off) % 6 === 5) return 1;
    return u < 0.3 ? 3 : u > 0.7 ? 1 : 2;
  });
  plank(sp, 70, 1, 15, 3, P.stein);
  mossOn(sp, new Mask(w, h).rect(70, 0, 15, 4), [[74, 1, 3, 1.4], [80, 1.4, 2, 1]]);
  // Dach (lila Schiefer)
  const RF = new Mask(w, h).poly([[17, 13], [91, 13], [106, 52], [1, 52]]);
  paint(sp, RF, P.schiefer, (x, y) => {
    const row = Math.floor((y - 13) / 5), off = row % 2 ? 4 : 0, ry = (y - 13) % 5, cxx = (x + off) % 8;
    if (ry === 4) return 1;
    if (cxx === 7) return 1;
    if (ry === 0) return cxx < 4 ? 4 : 3;
    if (x > 72 && ry > 1) return 1;
    return ry === 3 ? 1 : cxx < 3 ? 3 : 2;
  });
  for (let x = 2; x < 105; x += 8) { sp.put(x + 3, 52, P.schiefer[0]); sp.put(x + 4, 52, P.schiefer[0]); }
  for (let x = 17; x <= 91; x++) { sp.put(x, 12, P.schiefer[0]); sp.put(x, 13, x % 8 < 4 ? P.schiefer[4] : P.schiefer[3]); }
  // Traufbalken (orange Holz)
  for (let x = 1; x <= 106; x++) { sp.put(x, 53, P.holz[0]); sp.put(x, 54, P.holz[4]); sp.put(x, 55, P.holz[3]); sp.put(x, 56, P.holz[1]); }
  // Gaube mit Fenster
  const gx = 30, gy = 20;
  paint(sp, new Mask(w, h).rect(gx, gy + 6, 20, 18), P.holz, (x) => (x - gx < 3 ? 3 : x - gx > 16 ? 1 : 2));
  paint(sp, new Mask(w, h).poly([[gx - 3, gy + 7], [gx + 10, gy - 2], [gx + 23, gy + 7]]), P.schiefer, (x, y, m) => (!m.has(x - 1, y - 1) && x < gx + 10 ? 4 : x > gx + 10 ? 1 : 3));
  for (let x = gx - 3; x <= gx + 23; x++) { sp.put(x, gy + 8, P.holz[0]); sp.put(x, gy + 7, P.holz[4]); }
  paint(sp, new Mask(w, h).rect(gx + 4, gy + 11, 12, 11), P.laubK, () => 1, { outline: P.holz[0] });
  for (let y = gy + 11; y <= gy + 21; y++) for (let x = gx + 4; x <= gx + 15; x++) { const c = y < gy + 14 ? P.lampe[3] : P.lampe[2]; sp.put(x, y, mixc(P.blau[1], P.laubK[1], 0.5)); sp.glow(x, y, c); }
  for (let y = gy + 11; y <= gy + 21; y++) { sp.put(gx + 9, y, P.hecke[1]); sp.put(gx + 10, y, P.hecke[2]); }
  for (let x = gx + 4; x <= gx + 15; x++) sp.put(x, gy + 16, P.hecke[1]);
  for (let y = gy + 11; y < gy + 14; y++) sp.put(gx + 4, y, P.blau[3]);
  // Mauer (Stein)
  const WL = new Mask(w, h).rect(6, 57, 96, GY - 57);
  paint(sp, WL, P.stein, (x, y) => {
    const row = Math.floor((y - 57) / 5), off = row % 2 ? 6 : 0, ry = (y - 57) % 5, cxx = (x - 6 + off) % 12;
    if (ry === 4) return 1;
    if (cxx === 11) return 1;
    if (ry === 0) return 3;
    if (x > 84) return cxx < 4 ? 2 : 1;
    return cxx < 3 && ry < 3 ? 3 : 2;
  });
  for (let x = 6; x <= 101; x++) { sp.tint(x, 57, P.schiefer[0], 0.55); sp.tint(x, 58, P.schiefer[0], 0.35); }
  for (let x = 6; x <= 101; x++) { sp.put(x, GY - 1, P.stein[1]); sp.put(x, GY, P.stein[0]); }
  // Fenster mit orangen Laibungen + Blumenkasten
  const win = (x0, y0, ww, hh, box) => {
    paint(sp, new Mask(w, h).rect(x0 - 3, y0 - 3, ww + 6, hh + 6), P.terra, (x, y) => (y < y0 - 1 ? 4 : x < x0 - 1 ? 3 : x >= x0 + ww + 1 ? 1 : y >= y0 + hh + 1 ? 1 : ((x + y) % 4 === 0 ? 2 : 3)));
    for (let y = y0; y < y0 + hh; y++) for (let x = x0; x < x0 + ww; x++) { sp.put(x, y, P.blau[1]); sp.glow(x, y, y < y0 + 3 ? P.lampe[3] : P.lampe[2]); }
    for (let y = y0; y < y0 + hh; y++) { sp.put(x0 + Math.floor(ww / 2), y, P.hecke[1]); }
    for (let x = x0; x < x0 + ww; x++) { sp.put(x, y0 + Math.floor(hh / 2), P.hecke[1]); sp.put(x, y0 - 1, P.hecke[0]); }
    for (let y = y0; y < y0 + 3; y++) { sp.put(x0, y, P.blau[4]); sp.put(x0 + 1, y0, P.blau[3]); }
    if (box) {
      plank(sp, x0 - 4, y0 + hh + 3, ww + 8, 4, P.terra);
      for (let x = x0 - 3; x <= x0 + ww + 3; x += 2) { sp.put(x, y0 + hh + 2, P.laub[2]); sp.put(x + 1, y0 + hh + 1, P.laub[3]); }
      const cs = [P.rot, P.weiss, P.gelb, P.rosa];
      for (let k = 0, x = x0 - 2; x <= x0 + ww + 2; x += 4, k++) bloom(sp, x, y0 + hh + (k % 2 ? 0 : 1), cs[k % 4]);
      for (const x of [x0 - 2, x0 + ww + 1]) { sp.put(x, y0 + hh + 7, P.laub[2]); sp.put(x, y0 + hh + 8, P.laub[1]); }
    }
  };
  win(16, 63, 13, 11, true);
  win(78, 63, 12, 11, true);
  // Tür: Rundbogen, Holzbohlen, Steinbogen
  const dx0 = 47, dw = 14;
  paint(sp, new Mask(w, h).rect(dx0 - 3, 64, dw + 6, GY - 64).ell(dx0 + dw / 2, 66, dw / 2 + 3, 6), P.stein, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : (x + y) % 5 === 0 ? 1 : 3));
  const D = new Mask(w, h).rect(dx0, 67, dw, GY - 68).ell(dx0 + dw / 2, 68, dw / 2, 4.5);
  paint(sp, D, P.holz, (x, y) => ((x - dx0) % 4 === 3 ? 1 : y > 72 && (y - 66) % 8 === 0 ? 1 : x - dx0 < 3 ? 3 : x - dx0 > 10 ? 1 : 2), { outline: P.holz[0] });
  sp.put(dx0 + 10, 78, P.gelb[3]); sp.put(dx0 + 10, 79, P.gelb[2]);
  for (let y = 69; y < 72; y++) for (let x = dx0 + 5; x < dx0 + 9; x++) { sp.put(x, y, P.lampe[2]); sp.glow(x, y, P.lampe[2]); }
  plank(sp, dx0 - 4, GY - 2, dw + 8, 3, P.stein);
  // Laterne neben der Tür
  paint(sp, new Mask(w, h).rect(65, 67, 5, 7), P.dunkel, () => 2);
  for (let y = 68; y < 73; y++) for (let x = 66; x < 69; x++) { sp.put(x, y, P.lampe[3]); sp.glow(x, y, P.lampe[y < 70 ? 4 : 3]); }
  sp.put(67, 65, P.dunkel[0]); sp.put(67, 66, P.dunkel[1]);
  // Efeu: über das Dach links und an den Ecken (große Blätter wie in Referenz 7)
  const ivy = (x0, ybot, ytop, sway) => {
    let x = x0;
    for (let y = ybot; y > ytop; y--) {
      x += (rnd() < 0.3 ? (rnd() < 0.5 ? -1 : 1) : 0) + (y % 10 === 0 ? sway : 0); x = Math.max(x0 - 5, Math.min(x0 + 5, x));
      sp.put(x, y, P.laub[1]);
      if (y % 3 === 0) leaf(sp, x + (y % 6 === 0 ? 1 : -3), y - 1, y % 9 === 0 ? P.wiese : P.laub);
    }
  };
  ivy(9, GY - 4, 30, 1); ivy(14, 50, 18, 1); ivy(100, GY - 6, 44, -1); ivy(24, 46, 26, 1);
  for (const [x, y] of [[4, 58], [7, 54], [3, 66], [102, 60], [98, 54], [20, 40], [12, 36]]) leaf(sp, x, y, P.laub);
  // Fingerhut (rosa/lila) und Rittersporn (blau) am Haus, Büsche am Fuß
  for (const [x, y, rx, ry] of [[9, GY - 4, 6, 4.4], [33, GY - 3, 5, 3.4], [72, GY - 3, 5, 3.4], [96, GY - 4, 6.5, 4.6]]) clump(sp, x, y, rx, ry, P.laub, rnd, { outline: P.laub[0], marks: false });
  spikeFlower(sp, 36, GY - 3, 20, P.rosa, rnd); spikeFlower(sp, 40, GY - 2, 15, P.lila, rnd);
  spikeFlower(sp, 70, GY - 2, 18, P.blau, rnd); spikeFlower(sp, 74, GY - 3, 14, P.farbe_blau, rnd);
  spikeFlower(sp, 4, GY - 3, 16, P.rosa, rnd);
  for (const [x, y, c] of [[9, GY - 7, P.weiss], [96, GY - 8, P.gelb], [99, GY - 5, P.weiss], [31, GY - 5, P.weiss]]) bloom(sp, x, y, c);
  for (const x of [16, 22, 28, 82, 88]) blade(sp, x, GY - 1, 3 + (x % 3), x % 2 ? 1 : -1);
  return sp.finish(ax, ay, { halo: { dx: 0, dy: -26, r: 34, rgb: [255, 200, 120], a: 0.3 } });
}
def('cottage', () => cottage());

// =================================================================================================
//  Scheune (rot, Holz mit weißen Balken, Heuluke)
// =================================================================================================
def('barn', () => {
  const [w, h, ax, ay] = SZ.barn, sp = new Sp(w, h), rnd = R('barn');
  const GY = h - 1, x0 = 8, x1 = 92;
  // Wand
  const WL = new Mask(w, h).rect(x0, 40, x1 - x0, GY - 40).poly([[x0, 41], [50, 14], [x1, 41]]);
  paint(sp, WL, P.scheune, (x, y) => ((x - x0) % 5 === 4 ? 1 : x < 22 ? 3 : x > 80 ? 1 : (y % 13 === 0 && x % 5 === 2 ? 1 : 2)));
  // Satteldach mit Knick (Mansarde): Ziegel
  const RF = new Mask(w, h).poly([[50, 2], [16, 18], [2, 44], [x0 + 4, 44], [50, 12], [x1 - 4, 44], [98, 44], [84, 18]]);
  paint(sp, RF, P.ziegel, (x, y, m) => {
    if (!m.has(x - 1, y - 1) && !m.has(x, y - 1)) return 4;
    if ((y + (x > 50 ? 0 : 2)) % 4 === 0) return 1;
    return x < 50 ? 3 : 2;
  });
  for (let k = 0; k < 6; k++) mossOn(sp, RF, [[12 + k * 15 + rnd() * 4, 30 + (k % 3) * 4, 2.6, 1.3]]);
  // Giebeldreieck innen + Heuluke
  const lx = 41, ly = 24;
  paint(sp, new Mask(w, h).rect(lx, ly, 18, 14), P.dunkel, () => 1, { outline: P.creme[1] });
  for (let x = lx - 1; x <= lx + 18; x++) { sp.put(x, ly - 1, P.creme[3]); sp.put(x, ly + 14, P.creme[2]); }
  for (let y = ly; y < ly + 14; y++) { sp.put(lx - 1, y, P.creme[3]); sp.put(lx + 18, y, P.creme[1]); }
  const hay = new Mask(w, h).rect(lx + 1, ly + 7, 16, 7).ell(lx + 9, ly + 8, 7, 3);
  paint(sp, hay, P.heu, (x, y, m) => (!m.has(x, y - 1) ? 4 : (x + y) % 3 === 0 ? 2 : 3), { outline: false });
  for (const [x, y] of [[lx + 2, ly + 13], [lx + 7, ly + 14], [lx + 14, ly + 14]]) { sp.put(x, y + 1, P.heu[3]); sp.put(x + 1, y + 2, P.heu[2]); }
  // Tor mit weißem X
  const tx = 34, tw = 32, ty = 52;
  paint(sp, new Mask(w, h).rect(tx, ty, tw, GY - ty), P.scheune, (x) => ((x - tx) % 4 === 3 ? 0 : x < tx + 3 ? 2 : 1), { outline: P.creme[1] });
  const X = new Mask(w, h);
  for (const half of [0, 1]) {
    const a = tx + half * (tw / 2), b = a + tw / 2 - 1;
    X.line(a + 1, ty + 1, b - 1, GY - 2, 0.6).line(b - 1, ty + 1, a + 1, GY - 2, 0.6).rect(a, ty, tw / 2, 2).rect(a, GY - 2, tw / 2, 2).rect(a, ty, 2, GY - ty).rect(b - 1, ty, 2, GY - ty);
  }
  X.each((x, y) => sp.put(x, y, x < tx + 4 || y === ty ? P.creme[4] : P.creme[2]));
  // Ecken weiß, kleines Fenster
  for (const xx of [x0, x1 - 3]) for (let y = 41; y < GY; y++) { sp.put(xx, y, P.creme[3]); sp.put(xx + 1, y, P.creme[2]); sp.put(xx + 2, y, P.creme[1]); }
  for (const wx of [16, 76]) {
    paint(sp, new Mask(w, h).rect(wx, 54, 9, 9), P.creme, (x, y) => (y === 54 ? 4 : 2));
    for (let y = 56; y < 61; y++) for (let x = wx + 2; x < wx + 7; x++) { sp.put(x, y, P.blau[1]); sp.glow(x, y, P.lampe[2]); }
    sp.put(wx + 2, 56, P.blau[3]); for (let y = 56; y < 61; y++) sp.put(wx + 4, y, P.creme[2]);
  }
  for (let x = x0; x < x1; x++) { sp.tint(x, 44, P.ziegel[0], 0.5); sp.tint(x, 45, P.ziegel[0], 0.3); }
  // Gras + Heu am Fuß
  for (const x of [10, 14, 26, 70, 84, 88]) blade(sp, x, GY, 3 + (x % 3), x % 2 ? 1 : -1);
  for (const [x, y] of [[30, GY - 1], [68, GY]]) { sp.put(x, y, P.heu[3]); sp.put(x + 1, y, P.heu[2]); sp.put(x + 2, y - 1, P.heu[3]); }
  return sp.finish(ax, ay, { halo: { dx: 0, dy: -24, r: 22, rgb: [255, 200, 120], a: 0.18 } });
});

function bale(sp, cx, by, rnd) {
  // runder Heuballen von vorn (Spirale) + Oberseite
  const M = new Mask(sp.w, sp.h).ell(cx, by - 7, 9, 7).rect(Math.round(cx - 9), by - 7, 18, 7);
  paint(sp, M, P.heu, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : y > by - 3 ? 1 : x > cx + 5 ? 1 : (x + y) % 5 === 0 ? 2 : 3));
  const F = new Mask(sp.w, sp.h).ell(cx - 2, by - 6, 5.8, 5.6);
  paint(sp, F, P.heu, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3));
  for (let a = 0; a < 12.5; a += 0.3) { const r = 0.6 + a * 0.32; sp.put(cx - 2 + Math.cos(a) * r, by - 6 + Math.sin(a) * r * 0.95, P.heu[2]); }
  for (const x of [cx - 9, cx + 8]) blade(sp, x, by, 3, x < cx ? -1 : 1);
}
def('bale', () => { const [w, h, ax, ay] = SZ.bale, sp = new Sp(w, h); bale(sp, 10, 15, R('bale')); return sp.finish(ax, ay); });
def('bales', () => {
  const [w, h, ax, ay] = SZ.bales, sp = new Sp(w, h), rnd = R('bales');
  bale(sp, 31, 15, rnd); bale(sp, 12, 21, rnd); bale(sp, 31, 21, rnd);
  return sp.finish(ax, ay);
});

def('scarecrow', () => {
  const [w, h, ax, ay] = SZ.scarecrow, sp = new Sp(w, h);
  post(sp, 12, 10, 3, 27, P.holz);
  plank(sp, 2, 15, 22, 3, P.holz);
  // Hemd (kariert blau) + Ärmel mit Strohbüscheln
  const S = new Mask(w, h).rect(7, 13, 13, 12).rect(3, 14, 21, 5);
  paint(sp, S, P.farbe_blau, (x, y) => ((x % 4 === 0 || y % 4 === 0) ? 1 : x < 10 ? 3 : 2));
  for (const [x, y, d] of [[2, 16, -1], [24, 16, 1]]) for (let i = 0; i < 3; i++) { sp.put(x + d * i, y - 1 + i, P.heu[3]); sp.put(x + d * i, y + i, P.heu[2]); }
  for (let x = 9; x <= 18; x += 3) { sp.put(x, 26, P.heu[3]); sp.put(x, 27, P.heu[2]); }
  // Kopf (Sack) + Strohhut
  const Hd = new Mask(w, h).ell(13.5, 9, 4, 3.6);
  paint(sp, Hd, P.leinen, rimTone(1));
  sp.put(12, 9, P.dunkel[1]); sp.put(15, 9, P.dunkel[1]); for (let x = 12; x <= 15; x++) sp.put(x, 11, P.holz[1]);
  plank(sp, 6, 5, 16, 2, P.weizen);
  const HT = new Mask(w, h).rect(9, 1, 10, 4); paint(sp, HT, P.weizen, (x, y) => (y === 1 ? 4 : x < 11 ? 3 : 2));
  for (let x = 9; x <= 18; x++) sp.put(x, 4, P.rot[2]);
  // Flicken
  sp.put(9, 20, P.rot[2]); sp.put(10, 20, P.rot[3]); sp.put(9, 21, P.rot[1]);
  return sp.finish(ax, ay);
});

// =================================================================================================
//  Bienen: Bank mit Bienenkörben (Stroh), einzelne Beute (gestrichen), Vogelhaus
// =================================================================================================
function skep(sp, cx, by) {
  const M = new Mask(sp.w, sp.h);
  for (let k = 0; k < 4; k++) M.ell(cx, by - 2 - k * 3, 6.4 - k * 1.2 - (k === 3 ? 0.6 : 0), 2.2);
  M.ell(cx, by - 12, 2.6, 2);
  paint(sp, M, P.korb, (x, y, m) => (!m.has(x - 1, y - 1) && !m.has(x, y - 1) ? 4 : !m.has(x, y + 1) ? 1 : x < cx - 2 ? 3 : x > cx + 3 ? 1 : 2));
  for (let k = 1; k < 4; k++) for (let x = cx - 6 + k; x <= cx + 6 - k; x++) if (M.has(x, by - 1 - k * 3)) sp.put(x, by - 1 - k * 3, P.korb[1]);
  for (let y = by - 3; y <= by - 1; y++) for (let x = cx - 1; x <= cx + 1; x++) sp.put(x, y, P.dunkel[0]);
}
def('skep', () => { const [w, h, ax, ay] = SZ.skep, sp = new Sp(w, h); skep(sp, 7, 14); return sp.finish(ax, ay); });
def('hives', () => {
  const [w, h, ax, ay] = SZ.hives, sp = new Sp(w, h);
  post(sp, 4, 15, 3, 8, P.holz); post(sp, 38, 15, 3, 8, P.holz);
  plank(sp, 1, 13, 44, 3, P.holz);
  skep(sp, 9, 13); skep(sp, 23, 13); skep(sp, 37, 13);
  for (const x of [2, 20, 43]) blade(sp, x, h - 1, 3 + (x % 2), x < 20 ? -1 : 1);
  return sp.finish(ax, ay);
});
def('hivebox', (v) => {
  const [w, h, ax, ay] = SZ.hivebox, sp = new Sp(w, h), col = v % 2 ? P.creme : P.farbe_blau;
  post(sp, 3, 16, 2, 5, P.holz); post(sp, 11, 16, 2, 5, P.holz);
  for (let k = 0; k < 2; k++) plank(sp, 2, 7 + k * 5, 12, 5, col);
  const L = new Mask(w, h).poly([[1, 7], [8, 2], [15, 7]]);
  paint(sp, L, P.ziegel, (x, y, m) => (!m.has(x - 1, y - 1) && x < 8 ? 4 : x > 8 ? 1 : 3));
  for (let x = 6; x <= 9; x++) sp.put(x, 15, P.dunkel[0]);
  plank(sp, 5, 16, 6, 1, P.holz);
  return sp.finish(ax, ay);
});
def('birdhouse', (v) => {
  const [w, h, ax, ay] = SZ.birdhouse, sp = new Sp(w, h), col = v % 2 ? P.farbe_blau : P.terra;
  post(sp, 6, 15, 3, 20, P.holz);
  const B = new Mask(w, h).rect(2, 6, 11, 10);
  paint(sp, B, col, (x, y) => (x === 2 ? 3 : x === 12 ? 1 : y === 15 ? 1 : 2));
  const roof = new Mask(w, h).poly([[0, 7], [7.5, 0], [15, 7]]).rect(0, 6, 15, 2);
  paint(sp, roof, P.schiefer, (x, y, m) => (!m.has(x - 1, y - 1) && x < 8 ? 4 : x > 8 ? 1 : y > 6 ? 1 : 3));
  mossOn(sp, roof, [[4, 4, 2, 1.2]]);
  const hole = new Mask(w, h).ell(7.5, 10, 1.8, 1.8); hole.each((x, y) => sp.put(x, y, P.dunkel[0]));
  plank(sp, 6, 13, 3, 1, P.holz);
  for (const x of [4, 10]) blade(sp, x, h - 1, 3, x < 7 ? -1 : 1);
  return sp.finish(ax, ay);
});

// =================================================================================================
//  Picknick, Möbel, Kleinteile
// =================================================================================================
def('picnic', () => { // Korb, Teekanne, Tassen, Teller mit Erdbeeren (steht auf der gemalten Decke)
  const [w, h, ax, ay] = SZ.picnic, sp = new Sp(w, h);
  const K = new Mask(w, h).rect(2, 6, 12, 7);
  paint(sp, K, P.korb, (x, y) => (y === 6 ? 4 : (x + y) % 3 === 0 ? 1 : x < 5 ? 3 : 2));
  for (let a = 0; a <= 8; a++) sp.put(3 + a, 5 - Math.round(Math.sin((a / 8) * Math.PI) * 4), P.korb[a < 4 ? 3 : 1]);
  for (let x = 3; x <= 12; x++) sp.put(x, 7, x % 2 ? P.rot[2] : P.weiss[3]);
  const T = new Mask(w, h).ell(20, 9, 3.6, 3).rect(17, 9, 7, 3);
  paint(sp, T, P.weiss, rimTone(1));
  sp.put(24, 8, P.weiss[1]); sp.put(25, 7, P.weiss[1]); sp.put(20, 5, P.weiss[2]); sp.put(16, 9, P.weiss[1]);
  for (let x = 18; x <= 22; x++) sp.put(x, 9, P.farbe_blau[2]);
  const Pl = new Mask(w, h).ell(28, 11, 3.4, 1.6); paint(sp, Pl, P.weiss, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 3));
  fruit(sp, 26, 9, P.rot); fruit(sp, 29, 10, P.rot); sp.put(27, 8, P.laub[3]); sp.put(30, 9, P.laub[3]);
  return sp.finish(ax, ay);
});
def('bench', (v) => {
  const [w, h, ax, ay] = SZ.bench, sp = new Sp(w, h);
  for (const x of [4, 24]) post(sp, x, 3, 2, 12, P.holz);
  plank(sp, 2, 2, 26, 2, P.holz); plank(sp, 2, 5, 26, 2, P.holz);
  plank(sp, 1, 9, 28, 3, P.holz);
  for (const x of [3, 25]) post(sp, x, 12, 2, 3, P.holz);
  if (v) { for (let x = 6; x < 13; x++) sp.put(x, 8, P.rot[2]); sp.put(6, 7, P.rot[3]); }
  for (const x of [1, 28]) blade(sp, x, h - 1, 3, x < 14 ? -1 : 1);
  return sp.finish(ax, ay);
});
def('ladder', () => { // lehnt am Obstbaum
  const [w, h, ax, ay] = SZ.ladder, sp = new Sp(w, h);
  const M = new Mask(w, h).line(2, h - 1, 7, 1, 0.7).line(8, h - 1, 12, 1, 0.7);
  for (let k = 0; k < 6; k++) { const y = h - 4 - k * 5.4, t = (h - 1 - y) / (h - 2); M.line(2.4 + 5 * t, y, 8.2 + 4 * t, y, 0.5); }
  paint(sp, M, P.holz, (x, y, m) => (!m.has(x, y - 1) ? 4 : !m.has(x + 1, y) ? 1 : 2));
  return sp.finish(ax, ay);
});
def('applebasket', (v) => {
  const [w, h, ax, ay] = SZ.applebasket, sp = new Sp(w, h), fr = FRUIT[v % 4];
  for (const [x, y] of [[3, 2], [6, 1], [9, 2], [5, 3], [8, 3]]) fruit(sp, x, y, fr);
  const K = new Mask(w, h).rect(2, 5, 11, 5);
  paint(sp, K, P.korb, (x, y) => (y === 5 ? 4 : (x + y) % 3 === 0 ? 1 : x < 5 ? 3 : 2));
  return sp.finish(ax, ay);
});
def('barrow', (v) => {
  const [w, h, ax, ay] = SZ.barrow, sp = new Sp(w, h);
  const H = new Mask(w, h).line(1, 9, 8, 11, 0.6).line(19, 11, 28, 7, 0.6);
  paint(sp, H, P.holz, () => 2);
  const T = new Mask(w, h).poly([[6, 5], [24, 5], [21, 13], [9, 13]]);
  paint(sp, T, P.farbe_blau, (x, y) => (y === 5 ? 4 : x < 10 ? 3 : x > 19 ? 1 : 2));
  if (v % 2) for (const [x, y] of [[9, 3], [13, 2], [17, 3], [20, 4]]) bloom(sp, x, y, [P.rot, P.gelb, P.weiss, P.rosa][x % 4]);
  else { const D = new Mask(w, h).ell(15, 5, 8, 2.4); paint(sp, D, P.weg, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2)); }
  const Wh = new Mask(w, h).ell(23, 14, 3.2, 3.2); paint(sp, Wh, P.dunkel, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2));
  sp.put(23, 14, P.holz[3]);
  post(sp, 11, 13, 2, 4, P.holz);
  return sp.finish(ax, ay);
});
def('barrel', (v) => {
  const [w, h, ax, ay] = SZ.barrel, sp = new Sp(w, h);
  const M = new Mask(w, h); for (let y = 3; y < h - 1; y++) { const t = (y - 3) / (h - 4), hw = 5.4 + Math.sin(t * Math.PI) * 1.4; M.rect(Math.round(7 - hw), y, Math.round(hw * 2), 1); }
  paint(sp, M, P.holz, (x) => ((x - 1) % 3 === 2 ? 1 : x < 5 ? 3 : x > 9 ? 1 : 2));
  for (const y of [5, h - 5]) for (let x = 0; x < 14; x++) if (M.has(x, y)) { sp.put(x, y, P.dunkel[2]); sp.put(x, y + 1, x < 6 ? P.dunkel[3] : P.dunkel[1]); }
  const T = new Mask(w, h).ell(7, 3, 5.2, 2); paint(sp, T, P.wasser, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2), { outline: P.holz[0] });
  if (v) { sp.put(9, 2, P.laub[3]); leaf(sp, 4, 2, P.laub); }
  return sp.finish(ax, ay);
});
def('lamppost', () => {
  const [w, h, ax, ay] = SZ.lamppost, sp = new Sp(w, h);
  post(sp, 3, 6, 3, 29, P.dunkel);
  plank(sp, 3, 5, 8, 2, P.dunkel);
  paint(sp, new Mask(w, h).rect(7, 8, 4, 7), P.dunkel, () => 2);
  for (let y = 9; y < 14; y++) for (let x = 8; x < 10; x++) { sp.put(x, y, y < 11 ? P.lampe[4] : P.lampe[2]); sp.glow(x, y, y < 11 ? P.lampe[4] : P.lampe[3]); }
  for (const x of [2, 7]) blade(sp, x, h - 1, 3, x < 5 ? -1 : 1);
  return sp.finish(ax, ay, { halo: { dx: 5, dy: -24, r: 26, rgb: [255, 196, 110], a: 0.4 } });
});
def('sign', () => {
  const [w, h, ax, ay] = SZ.sign, sp = new Sp(w, h);
  post(sp, 8, 3, 3, 24, P.holz);
  for (const [y, len, dir] of [[5, 13, 1], [12, 12, -1]]) {
    const x0 = dir > 0 ? 3 : 4;
    const b = new Mask(w, h).rect(x0, y, len, 5); if (dir > 0) b.add(x0 + len, y + 2).add(x0 + len, y + 1).add(x0 + len + 1, y + 2); else b.add(x0 - 1, y + 2).add(x0 - 1, y + 1).add(x0 - 2, y + 2);
    paint(sp, b, P.schnitt, (x, yy) => (yy === y ? 4 : yy === y + 4 ? 1 : 3));
    for (let i = 0; i < 3; i++) { sp.put(x0 + 2 + i * 3, y + 2, P.holz[1]); sp.put(x0 + 3 + i * 3, y + 3, P.holz[1]); }
  }
  leaf(sp, 7, 22, P.laub); leaf(sp, 11, 19, P.laub); bloom(sp, 13, 22, P.rosa);
  return sp.finish(ax, ay);
});
def('cart', () => { // Heuwagen
  const [w, h, ax, ay] = SZ.cart, sp = new Sp(w, h);
  const hay = new Mask(w, h).ell(17, 8, 15, 6).rect(3, 8, 29, 6);
  paint(sp, hay, P.heu, (x, y, m) => (!m.has(x - 1, y - 1) && !m.has(x, y - 1) ? 4 : (x * 3 + y) % 7 === 0 ? 2 : y > 11 ? 2 : 3));
  plank(sp, 2, 14, 31, 4, P.holz);
  const D = new Mask(w, h).line(32, 16, 37, 20, 0.6); paint(sp, D, P.holz, () => 2);
  for (const x of [8, 26]) { const Wh = new Mask(w, h).ell(x, 20, 4.6, 4.6); paint(sp, Wh, P.holz, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : !m.has(xx + 1, yy + 1) ? 1 : 2)); sp.put(x, 20, P.dunkel[1]); for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) sp.put(x + dx, 20 + dy, P.holz[1]); }
  return sp.finish(ax, ay);
});
def('well', () => {
  const [w, h, ax, ay] = SZ.well, sp = new Sp(w, h);
  post(sp, 4, 8, 3, 18, P.holz); post(sp, 23, 8, 3, 18, P.holz);
  const roof = new Mask(w, h).poly([[1, 10], [15, 1], [29, 10]]).rect(1, 9, 28, 2);
  paint(sp, roof, P.schiefer, (x, y, m) => (!m.has(x - 1, y - 1) && x < 15 ? 4 : x > 15 ? 1 : (y % 3 === 0 ? 1 : 2)));
  for (let y = 11; y <= 17; y++) sp.put(15, y, P.korb[2]);
  plank(sp, 13, 17, 5, 4, P.holz);
  const ring = new Mask(w, h).ell(15, 24, 12, 7).rect(3, 24, 24, 8);
  paint(sp, ring, P.stein, (x, y, m) => {
    const row = Math.floor((y - 20) / 4), off = row % 2 ? 4 : 0;
    if ((y - 20) % 4 === 3 && y > 25) return 1;
    if ((x + off) % 8 === 7 && y > 25) return 1;
    if (y < 22) return !m.has(x - 1, y - 1) ? 4 : 3;
    return x < 8 ? 3 : x > 21 ? 1 : 2;
  });
  const inner = new Mask(w, h).ell(15, 22.6, 8.6, 3.6);
  inner.each((x, y) => { if (y >= 19 && y <= 26) sp.put(x, y, y < 22 ? P.wasser[1] : P.wasser[2]); });
  mossOn(sp, ring, [[6, 29, 3.2, 2]]);
  return sp.finish(ax, ay);
});
def('reeds', (v) => {
  const [w, h, ax, ay] = SZ.reeds, sp = new Sp(w, h), sw = (v % 3) - 1;
  for (const [x0, top, k] of [[2, 4, 0], [5, 0, 1], [8, 6, 2], [10, 3, 0]]) {
    for (let y = h - 1; y >= top; y--) { const t = (h - 1 - y) / (h - 1 - top); sp.put(Math.round(x0 + sw * t * 1.5), y, y > h - 3 ? P.wiese[1] : k === 1 ? P.wiese[3] : P.wiese[2]); }
    sp.put(Math.round(x0 + sw * 1.5), top, P.wiese[4]);
  }
  for (const [x, y, l] of [[1, 12, -1], [9, 10, 1], [4, 15, -1]]) blade(sp, x, y + 4, 5, l);
  return sp.finish(ax, ay);
});
def('cattail', (v) => {
  const [w, h, ax, ay] = SZ.cattail, sp = new Sp(w, h), sw = (v % 2) ? 1 : -1;
  for (const [x0, top, k] of [[2, 6, 0], [5, 1, 1], [8, 5, 2]]) {
    for (let y = h - 1; y >= top; y--) { const t = (h - 1 - y) / (h - 1 - top); sp.put(Math.round(x0 + sw * t), y, y > h - 3 ? P.moos[1] : k === 1 ? P.moos[3] : P.moos[2]); }
    if (k !== 2) { const x = Math.round(x0 + sw); for (let j = 0; j < 5; j++) { sp.put(x, top + 1 + j, P.stamm[2]); sp.put(x + 1, top + 1 + j, P.stamm[1]); } sp.put(x, top, P.stamm[3]); sp.put(x, top + 1, P.stamm[4]); }
  }
  for (const [x, y, l] of [[1, 14, -1], [9, 12, 1]]) blade(sp, x, y + 4, 6, l * 2, P.moos);
  return sp.finish(ax, ay);
});
def('gate', () => {
  const [w, h, ax, ay] = SZ.gate, sp = new Sp(w, h);
  post(sp, 1, 3, 4, 18, P.holz); post(sp, 21, 3, 4, 18, P.holz);
  for (let x = 6; x <= 19; x += 3) post(sp, x, 7, 2, 12, P.creme);
  plank(sp, 5, 9, 16, 2, P.creme); plank(sp, 5, 15, 16, 2, P.creme);
  for (const x of [3, 23]) { const C = new Mask(w, h).ell(x, 3, 2.6, 1.8); paint(sp, C, P.holz, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : 2)); }
  return sp.finish(ax, ay);
});

// =================================================================================================
//  Läufe (Länge in p.len): Zaun mit Rosen, Trockenmauer mit Moos, Hecke. Anker links unten.
// =================================================================================================
export const RUN_H = { fence: 20, wall: 12, hedge: 14 };
function fenceRun(len, v) {
  const h = RUN_H.fence, sp = new Sp(len + 4, h), rnd = R('fence' + len + ':' + v), by = h - 2;
  const posts = [];
  for (let x = 1; x <= len - 2; x += 12) posts.push(x);
  if (posts[posts.length - 1] < len - 4) posts.push(len - 2);
  for (const x of posts) post(sp, x, 5, 3, by - 4, P.holz);
  for (const ry of [8, 14]) plank(sp, 0, ry, len + 2, 2, P.holz);
  for (const x of posts) { sp.put(x, 4, P.holz[0]); sp.put(x + 1, 4, P.holz[0]); sp.put(x + 2, 4, P.holz[0]); sp.put(x, 5, P.holz[4]); sp.put(x + 1, 5, P.holz[4]); }
  // Kletterrosen: Blattklumpen an den Latten, große Rosenblüten
  const rc = [P.rosa, P.rot, P.weiss][v % 3];
  for (let x = 6; x < len - 4; x += 9 + Math.floor(rnd() * 6)) {
    if (rnd() < 0.3) continue;
    const y = 9 + rnd() * 5;
    clump(sp, x, y, 4.6 + rnd() * 1.6, 3.4, P.laub, rnd, { marks: false, outline: P.laub[0] });
    bigBloom(sp, Math.round(x - 2 + rnd() * 2), Math.round(y - 1), rc);
    if (rnd() < 0.7) bigBloom(sp, Math.round(x + 2), Math.round(y + 1.5), rnd() < 0.5 ? rc : P.weiss);
  }
  for (let x = 2; x < len; x += 3 + Math.floor(rnd() * 3)) blade(sp, x, by + 1, 2 + Math.floor(rnd() * 3), rnd() < 0.5 ? -1 : 1);
  return sp.finish(1, by);
}
function wallRun(len, v) {
  const h = RUN_H.wall, sp = new Sp(len + 4, h), rnd = R('wall' + len + ':' + v), by = h - 2;
  const all = new Mask(sp.w, sp.h);
  const rows = [[by - 2, 3.6, 2.2], [by - 6, 3.2, 2.1]];
  rows.forEach(([cy, rx, ry], r) => {
    for (let x = 1 + (r % 2) * 3 + rx; x < len - 1; x += rx * 2 + 0.6 + rnd() * 1.2) {
      const rx2 = rx * (0.8 + rnd() * 0.4), M = new Mask(sp.w, sp.h).ell(x, cy, rx2, ry);
      M.each((xx, yy) => { if (xx < 1 || xx > len) M.del(xx, yy); });
      rock(sp, M, x, cy, rx2, ry);
      all.union(M);
    }
  });
  // Moospolster oben + Flecken
  const moss = [];
  for (let x = 2; x < len - 2; x += 5 + rnd() * 7) moss.push([x, by - 7.5 + rnd() * 1.2, 2.6 + rnd() * 2.4, 1.4 + rnd() * 0.6]);
  for (let k = 0; k < len / 18; k++) moss.push([4 + rnd() * (len - 8), by - 4 + rnd() * 3, 1.6, 1.1]);
  mossOn(sp, all, moss);
  for (let x = 2; x < len; x += 4 + Math.floor(rnd() * 4)) blade(sp, x, by + 1, 2 + Math.floor(rnd() * 3), rnd() < 0.5 ? -1 : 1);
  if (v % 2) for (let x = 8; x < len - 6; x += 18 + Math.floor(rnd() * 10)) bloom(sp, x, by - 1, [P.gelb, P.weiss, P.lila][x % 3]);
  return sp.finish(1, by);
}
function hedgeRun(len, v) {
  // niedrige, helle Hecken in drei Spielarten: v0 geschnittene Buchsreihe, v1 Blühhecke, v2 Strauchreihe mit Lücken
  const h = RUN_H.hedge, sp = new Sp(len + 4, h), rnd = R('hedge' + len + ':' + v), by = h - 2;
  const U = new Mask(sp.w, sp.h), L = P.laub;
  if (v % 3 === 2) {
    for (let x = 5; x < len - 3; x += 11 + Math.floor(rnd() * 5)) {
      const rx = 4.6 + rnd() * 1.8, cy = by - 4 - rnd() * 1.5;
      U.union(clump(sp, x, cy, rx, 4.4, L, rnd, { marks: true, outline: L[0], crescent: 2 }));
      if (rnd() < 0.6) bloom(sp, Math.round(x + rnd() * 3 - 1), Math.round(cy - 1), [P.gelb, P.weiss, P.rosa][Math.floor(rnd() * 3)]);
    }
  } else {
    const hh = v % 3 === 1 ? 6 : 5;
    const body = new Mask(sp.w, sp.h).rect(1, by - hh, len, hh);
    paint(sp, body, L, (x, y) => (y > by - 2 ? 1 : 2), { outline: false });
    U.union(body);
    for (let x = 3; x < len - 1; x += 6 + rnd() * 3) U.union(clump(sp, x, by - hh + 0.5 + rnd(), 4.4 + rnd() * 1.2, 3.4, L, rnd, { marks: true, outline: L[0], crescent: 2 }));
  }
  U.each((x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!U.has(x + dx, y + dy)) sp.put(x + dx, y + dy, L[0]); });
  if (v % 3 === 1) for (let x = 4; x < len - 3; x += 5 + Math.floor(rnd() * 4)) { const y = by - 7 + Math.floor(rnd() * 6); if (U.has(x, y)) bloom(sp, x, y, [P.rosa, P.weiss, P.lila][Math.floor(x / 9) % 3]); }
  for (let x = 2; x < len; x += 4 + Math.floor(rnd() * 4)) blade(sp, x, by + 1, 2 + Math.floor(rnd() * 2), rnd() < 0.5 ? -1 : 1);
  return sp.finish(1, by);
}
export const RUN = { fence: fenceRun, wall: wallRun, hedge: hedgeRun };

// Brücke über den Bach: v = Spannweite
def('bridge', (v) => {
  const w = Math.max(28, v), h = 26, sp = new Sp(w, h);
  for (const x0 of [0, w - 5]) paint(sp, new Mask(w, h).rect(x0, 10, 5, 12), P.stein, (x, y) => (y === 10 ? 4 : x === x0 ? 3 : 2));
  const top = 3;
  for (const px of [2, Math.floor(w / 2) - 1, w - 5]) post(sp, px, top, 3, 12, P.holz);
  plank(sp, 1, top + 2, w - 2, 3, P.holz);
  const dk = new Mask(w, h).rect(0, 13, w, 8);
  paint(sp, dk, P.holz, (x, y) => (y === 13 ? 4 : y >= 20 ? 1 : (x % 5 === 4 ? 1 : (x % 5 === 0 ? 3 : 2))));
  for (let x = 0; x < w; x++) { sp.put(x, 21, P.holz[0]); sp.put(x, 22, P.holz[1]); }
  for (let x = 3; x < w - 3; x += 6) { leaf(sp, x, top + 6, P.laub); if (x % 12 === 3) bigBloom(sp, x + 2, top + 5, P.rosa); }
  return sp.finish(Math.floor(w / 2), 21);
});
// Steg in den Teich (v = Länge nach oben), Anker = Ufer unten Mitte
def('jetty', (v) => {
  const L = Math.max(14, v), w = 16, h = L + 8, sp = new Sp(w, h);
  for (const [x, y] of [[1, 2], [12, 2], [1, Math.round(L / 2)], [12, Math.round(L / 2)]]) { post(sp, x, y, 3, 7, P.stamm); for (let k = 0; k < 3; k++) sp.put(x + k, y + 7, P.wasser[3]); }
  for (let y = 1; y < L + 4; y += 3) plank(sp, 2, y, 12, 3, P.holz);
  for (let y = 1; y < L + 4; y += 6) sp.put(7 + (y % 4), y + 1, P.holz[1]);
  paint(sp, new Mask(w, h).rect(11, 0, 3, 4), P.korb, (x, y) => (y === 0 ? 4 : 2)); // Eimer/Angelkiste
  return sp.finish(8, L + 4);
});

// =================================================================================================
//  Tiere (animiert, an festen Plätzen)
// =================================================================================================
function hare(v) { // sitzender Hase, Posen: 0 sitzt, 1 Ohren hoch/Kopf hoch, 2 frisst
  const sp = new Sp(16, 14), pose = v % 3, F = P.rehbraun;
  const B = new Mask(16, 14).ell(9, 9.6, 5.4, 3.6).ell(12.4, 9.8, 2.6, 2.6);
  paint(sp, B, F, rimTone(2));
  const hx = pose === 2 ? 4.2 : 5, hy = pose === 2 ? 10 : pose === 1 ? 6.4 : 7.4;
  const Hd = new Mask(16, 14).ell(hx, hy, 2.8, 2.3);
  const ear = pose === 1 ? [[hx + 0.5, hy - 2, hx + 1.5, hy - 7], [hx + 2, hy - 2, hx + 3.4, hy - 6.4]] : pose === 2 ? [[hx + 1, hy - 1.5, hx + 5, hy - 4]] : [[hx + 1, hy - 2, hx + 3.6, hy - 6], [hx + 2, hy - 1.5, hx + 5.4, hy - 4.6]];
  for (const [a, b, c, d] of ear) Hd.line(a, b, c, d, 0.6);
  paint(sp, Hd, F, rimTone(1));
  sp.put(Math.round(hx - 1), Math.round(hy - 0.5), P.dunkel[0]); sp.put(Math.round(hx - 2.4), Math.round(hy + 0.6), P.rosa[2]);
  sp.put(14, 8, P.weiss[4]); sp.put(15, 9, P.weiss[3]); sp.put(14, 9, P.weiss[3]);
  for (const x of [7, 10]) { sp.put(x, 13, F[0]); sp.put(x + 1, 13, F[0]); }
  if (pose === 2) { sp.put(1, 12, P.wiese[3]); sp.put(2, 11, P.wiese[4]); }
  return sp.finish(8, 13);
}
def('hare', (v) => hare(v));
function bird(v) { // Rotkehlchen auf Zaun/Ast: 0 sitzt, 1 pickt/dreht Kopf, 2 Schwanz hoch
  const sp = new Sp(9, 8), pose = v % 3;
  const B = new Mask(9, 8).ell(4.6, 4.6, 3, 2.4);
  paint(sp, B, P.rehbraun, rimTone(1));
  const hx = pose === 1 ? 2.2 : 2.6, hy = pose === 1 ? 3.4 : 2.4;
  const Hd = new Mask(9, 8).ell(hx, hy, 1.8, 1.6); paint(sp, Hd, P.rehbraun, rimTone(1));
  sp.put(Math.round(hx - 1), Math.round(hy), P.dunkel[0]); sp.put(Math.round(hx - 2), Math.round(hy + 0.5), P.gelb[1]);
  sp.put(2, 5, P.orange[2]); sp.put(3, 5, P.orange[3]); sp.put(3, 4, P.orange[2]); sp.put(2, 4, pose === 1 ? P.orange[2] : P.orange[3]);
  const ty = pose === 2 ? 2 : 4;
  sp.put(7, ty, P.rehbraun[1]); sp.put(8, ty - 1, P.rehbraun[0]); sp.put(8, ty, P.rehbraun[0]);
  sp.put(4, 7, P.dunkel[1]); sp.put(5, 7, P.dunkel[1]);
  return sp.finish(4, 7);
}
def('bird', (v) => bird(v));
function dragonfly(v) {
  const sp = new Sp(11, 7);
  for (let x = 2; x <= 9; x++) sp.put(x, 3, x < 4 ? P.farbe_blau[3] : P.leucht[2]);
  sp.put(1, 3, P.farbe_blau[1]); sp.put(10, 3, P.leucht[1]);
  const up = v % 2 === 0, wc = mixc(P.weiss[4], P.wasser[4], 0.5);
  for (const dx of [3, 5]) { sp.put(dx, up ? 1 : 2, wc); sp.put(dx + 1, up ? 0 : 2, wc); sp.put(dx, up ? 5 : 4, wc); sp.put(dx + 1, up ? 6 : 4, wc); }
  return sp.finish(5, 6);
}
def('dragonfly', (v) => dragonfly(v));
function duck(v) {
  const sp = new Sp(14, 10), pose = v % 3;
  const B = new Mask(14, 10).ell(7.5, 6, 5, 2.6).add(12, 4).add(12, 5);
  paint(sp, B, P.leinen, rimTone(2));
  const hx = pose === 1 ? 3 : 4, hy = pose === 2 ? 5 : 2.8;
  const Hd = new Mask(14, 10).ell(hx, hy, 1.9, 1.8).rect(hx, Math.round(hy), 2, 3);
  paint(sp, Hd, P.hecke, rimTone(1));
  sp.put(hx - 2, Math.round(hy), P.orange[2]); sp.put(hx - 3, Math.round(hy), P.orange[3]); sp.put(hx - 1, Math.round(hy) - 1, P.dunkel[0]);
  for (let x = 6; x <= 10; x++) sp.put(x, 6, P.leinen[1]);
  for (let x = 2; x <= 13; x++) sp.put(x, 9, x % 3 ? P.wasser[3] : P.wasser[4]);
  return sp.finish(7, 9);
}
def('duck', (v) => duck(v));
function grassSway(v) {
  const sp = new Sp(18, 16), sh = [-1, 0, 1][v % 3];
  for (const [x, len, lean] of [[3, 8, -2], [5, 12, -1], [7, 14, 0], [9, 11, 1], [11, 13, 1], [13, 9, 2], [8, 9, -1]]) blade(sp, x, 15, len, lean * 1.5 + sh * (len > 10 ? 1.5 : 0.8));
  bloom(sp, 7 + sh * 2, 2, P.weiss);
  return sp.finish(8, 15);
}
def('sway', (v) => grassSway(v));

// =================================================================================================
//  Fuß-Büschel (Einbettung der Pflanzen) – Anker = Fußpunkt Mitte
// =================================================================================================
function foot(kind, v) {
  const sp = new Sp(14, 9), rnd = R(`foot${kind}${v}`), by = 7;
  if (kind === 'grass') {
    for (let i = 0; i < 6; i++) blade(sp, 2 + i * 2 + (v % 2), by, 3 + ((i * 5 + v) % 4), ((i + v) % 3 - 1) * 1.5);
    for (let x = 2; x <= 12; x++) sp.put(x, by + 1, P.wiese[1]);
  } else if (kind === 'flower') {
    const cols = [P.weiss, P.gelb, P.rosa, P.weiss, P.lila, P.blau][v % 6];
    for (let i = 0; i < 4; i++) blade(sp, 2 + i * 3, by, 2 + (i % 2), i % 2 ? 1 : -1);
    for (const [x, y] of [[3, 3], [10, 2]]) { sp.put(x, y + 1, P.wiese[1]); sp.put(x, y + 2, P.wiese[1]); bloom(sp, x, y, cols); }
  } else if (kind === 'stone') {
    for (const [x, y, rx, ry] of [[4, 6, 2.8, 1.7], [9.5, 6.4, 2, 1.3]]) { const M = new Mask(14, 9).ell(x, y, rx, ry); paint(sp, M, P.stein, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : !m.has(xx + 1, yy + 1) ? 1 : 2)); }
    blade(sp, 7, by + 1, 3, 1);
  } else if (kind === 'soil') {
    const M = new Mask(14, 9).ell(7, 6.6, 5.6, 1.8);
    paint(sp, M, P.weg, (x, y, m) => (!m.has(x, y - 1) ? 3 : 2));
    for (const x of [3, 11]) blade(sp, x, by, 3, x < 7 ? -1 : 1);
  } else if (kind === 'straw') {
    for (let i = 0; i < 5; i++) blade(sp, 2 + i * 2.5, by, 3 + ((i + v) % 3), ((i + v) % 3 - 1) * 1.5, P.weizen);
  } else { // clover
    for (const [x, y] of [[2, 5], [6, 4], [10, 5]]) { sp.put(x, y, P.wiese[3]); sp.put(x + 1, y, P.wiese[2]); sp.put(x, y + 1, P.wiese[2]); sp.put(x + 1, y + 1, P.wiese[1]); sp.put(x - 1, y, P.wiese[0]); sp.put(x + 2, y + 1, P.wiese[0]); }
    if (v % 2) bloom(sp, 6, 2, P.rosa, P.rosa[4]);
  }
  return sp.finish(7, 8);
}
for (const k of ['grass', 'flower', 'stone', 'soil', 'straw', 'clover']) def(`foot_${k}`, (v) => foot(k, v));

// =================================================================================================
//  Vordergrund (vom unteren Rand ins Bild, am Boden verankert)
// =================================================================================================
const FG = [P.hecke[0], P.laub[1], P.laub[2], P.laub[3], P.laub[4]];
def('fggrass', (v) => {
  const sp = new Sp(30, 24), n = 11;
  for (let i = 0; i < n; i++) {
    const x = 2 + i * 2.5 + ((i * 7 + v) % 3) * 0.5, hh = 9 + ((i * 5 + v * 3) % 12), lean = (((i + v) % 3) - 1) * 1.2 + (i - n / 2) * 0.4;
    blade(sp, Math.round(x), 23, hh, lean, FG);
    sp.put(Math.round(x) + 1, 23, FG[0]);
  }
  return sp.finish(15, 23);
});
def('fgflower', (v) => {
  const sp = new Sp(30, 28);
  for (let i = 0; i < 9; i++) { const x = 3 + i * 3, hh = 8 + ((i * 7 + v) % 9); blade(sp, x, 27, hh, ((i % 3) - 1) * 1.4, FG); }
  const c = [P.rot, P.weiss, P.gelb, P.lila][v % 4];
  for (const [x, y] of [[8, 9], [16, 5], [23, 10]]) { for (let yy = y + 2; yy < 27; yy++) sp.put(x, yy, FG[1]); bigBloom(sp, x, y, c, c === P.weiss ? P.gelb[3] : null); }
  return sp.finish(15, 27);
});
def('fgbush', (v) => {
  const sp = new Sp(44, 26), rnd = R('fgbush' + v);
  const U = new Mask(44, 26);
  for (const [x, y, rx, ry] of [[10, 16, 9, 7], [24, 13, 11, 8], [36, 17, 8, 6.4], [20, 21, 12, 5]]) U.union(clump(sp, x, y, rx, ry, k(v) ? P.hecke : P.laub, rnd, { outline: P.hecke[0] }));
  if (v % 2) for (const [x, y] of [[12, 12], [24, 8], [33, 14]]) bigBloom(sp, x, y, P.rosa);
  return sp.finish(22, 25);
  function k(q) { return q % 3 === 0; }
});

export const KINDS = Object.keys(BUILD);
