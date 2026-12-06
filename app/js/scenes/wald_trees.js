// Wald – Bäume im Stil „Cozy Chunky“: Fichten mit gestaffelten Ästen, Laubbäume mit Blattklumpen,
// Herbstbäume (orange) und der Riesenbaum. Sprite-Fuß = unten Mitte (ax = Breite/2, ay = Höhe − 1).
import { P, Sp, Mask, paint, clump, mixc, rng } from './wald_kit.js';

/** Maße [w, h] je Baumart und Variante (für Boxen/Layout; Fichte 36–48 breit, 78–106 hoch). */
export const TREE_DIMS = {
  spruce: [[38, 80], [44, 94], [48, 106], [42, 88]],
  oak: [[60, 88], [68, 98], [58, 84], [64, 92]],
  autumn: [[62, 90], [58, 84]],
  giant: [[88, 128]],
};
/** Stammbreite am Boden (für Fuß-Boxen). */
export const TRUNK_W = { spruce: 8, oak: 12, autumn: 11, giant: 24 };

// --- Stamm ----------------------------------------------------------------------------------
function trunk(sp, cx, base, topY, tw, flare, rnd, ramp = P.stamm, { moss = true, ivy = false, hollow = false } = {}) {
  const M = new Mask(sp.w, sp.h);
  const hw = tw / 2;
  for (let y = topY; y <= base; y++) {
    const fl = Math.max(0, flare - (base - y)) * 0.9;
    const w = hw * (0.82 + 0.18 * ((y - topY) / Math.max(1, base - topY))) + fl;
    for (let x = Math.round(cx - w); x < Math.round(cx + w); x++) M.add(x, y);
  }
  // Wurzelnasen
  const roots = [[-1, 7, 3], [1, 8, 4], [-1, 4, 2], [1, 5, 2]];
  for (const [s, len, th] of roots) {
    if (len > tw * 0.8 + 4) continue;
    const y0 = base - 4;
    for (let i = 0; i <= len; i++) { const t = i / len; M.ell(cx + s * (hw - 2 + i), y0 + t * 4.2 + t * t * 1, th * (1 - t * 0.7) * 0.5 + 0.5, th * (1 - t * 0.7) * 0.5 + 0.5); }
  }
  const b = M.bounds();
  const grooves = new Set();
  for (let k = 0; k < Math.max(2, Math.round(tw / 3)); k++) {
    const gx = Math.round(cx - hw + 2 + rnd() * (tw - 4));
    let gy = topY + Math.round(rnd() * 8);
    while (gy < base - 2) { const len = 3 + Math.floor(rnd() * 5); for (let j = 0; j < len; j++) grooves.add(`${gx + (j > 2 ? 1 : 0)},${gy + j}`); gy += len + 4 + Math.floor(rnd() * 8); }
  }
  paint(sp, M, ramp, (x, y) => {
    const u = (x - (cx - hw)) / tw;
    if (grooves.has(`${x},${y}`) && u > 0.2 && u < 0.9) return 1;
    if (hollow && false) return 2;
    return u < 0.26 ? 3 : u < 0.66 ? 2 : 1;
  });
  // helle Rindenkante links, dunkle Kante rechts (nur an der Außenseite)
  for (let y = topY; y <= base - 2; y += 1) {
    const [xa] = [Math.round(cx - hw * (0.82 + 0.18 * ((y - topY) / Math.max(1, base - topY))))];
    if (y % 5 !== 0) sp.put(xa, y, ramp[4]);
  }
  if (moss) {
    // Moos auf der Wetterseite links unten
    const mm = new Mask(sp.w, sp.h);
    for (let k = 0; k < Math.max(2, Math.round(tw / 4)); k++) {
      mm.ell(b.x0 + 1 + rnd() * 3, base - 3 - rnd() * (tw * 0.9), 1.4 + rnd() * 1.6, 1.2 + rnd() * 1.6);
    }
    mm.each((x, y) => { if (!M.has(x, y)) mm.del(x, y); });
    paint(sp, mm, P.moos, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : !m.has(x + 1, y + 1) ? 1 : 3), { outline: false });
  }
  if (ivy) {
    // Efeu: Ranke an der rechten Seite mit Blättern
    let x = cx + hw - 3;
    for (let y = base - 3; y > topY + 4; y -= 2) {
      x += rnd() < 0.5 ? 1 : -1; x = Math.max(cx - 1, Math.min(cx + hw - 1, x));
      sp.put(x, y, P.laub[1]);
      if (y % 4 === 0) leaf(sp, x + (rnd() < 0.5 ? -2 : 1), y - 1, P.laub);
    }
  }
  return M;
}

/** Kleines Efeu-/Laubblatt (3 × 2 px mit Outline-Pixel). */
export function leaf(sp, x, y, ramp) {
  sp.put(x - 1, y, ramp[0]); sp.put(x + 2, y, ramp[0]); sp.put(x, y - 1, ramp[0]); sp.put(x + 1, y - 1, ramp[0]); sp.put(x, y + 1, ramp[0]); sp.put(x + 1, y + 1, ramp[0]);
  sp.put(x, y, ramp[3]); sp.put(x + 1, y, ramp[2]);
}

// --- Fichte ---------------------------------------------------------------------------------
function spruce(v) {
  const [w, h] = TREE_DIMS.spruce[v];
  const sp = new Sp(w, h);
  const rnd = rng(`wald:spruce:${v}`);
  const pal = v === 3 ? P.fichte : P.fichteL;
  const cx = Math.floor(w / 2), base = h - 1, hw = Math.floor(w / 2) - 2;
  const trunkVis = 12;
  trunk(sp, cx, base, 12, 6.5, 4, rnd, P.stamm, { moss: v !== 1 });
  const nW = v === 0 ? 5 : v === 2 ? 7 : 6;
  const yLow = base - trunkVis - 9, yTop = 12;
  const step = (yLow - yTop) / (nW - 1);
  for (let k = 0; k < nW; k++) {
    const kk = k / (nW - 1);
    const yw = yLow - k * step;
    const len = hw * (1 - kk * 0.74) + (k === nW - 1 ? 1 : 2);
    const th = 6.2 - 3.2 * kk;
    const nb = k < nW * 0.5 ? 3 : 2;
    const list = [];
    for (const s of [-1, 1]) for (let j = 0; j < nb; j++) list.push({ s, j });
    // obere (kurze) Äste zuerst, untere (lange, hängende) davor
    list.sort((p, q) => p.j - q.j || (p.s - q.s));
    for (const { s, j } of list) {
      const f = nb > 1 ? j / (nb - 1) : 1;
      const y0 = yw - 4.2 + j * 4.4 + (s > 0 ? 2 : 0) + (rnd() - 0.5);
      const L = len * (0.6 + 0.4 * f) * (0.94 + rnd() * 0.1);
      const droop = 0.26 + 0.2 * f + rnd() * 0.05;
      const M = new Mask(w, h);
      const n = Math.ceil(L * 1.5);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const x = cx + s * (0.5 + (L - 0.5) * t), y = y0 + L * (0.08 * t + droop * t * t);
        const r = (th * (1 - 0.74 * Math.pow(t, 1.1)) + 0.9) * (0.88 + rnd() * 0.24);
        M.ell(x, y, r, r * 0.95);
      }
      const add = [];
      M.each((x, y) => { if (!M.has(x, y + 1) && ((x + (s > 0 ? 1 : 0)) % 3 === 0 ? rnd() < 0.85 : rnd() < 0.2)) { add.push([x, y + 1]); if ((x % 3 === 0) && rnd() < 0.5) add.push([x + s, y + 2]); } if (!M.has(x, y - 1) && rnd() < 0.1) add.push([x, y - 1]); });
      const tx = Math.round(cx + s * L), ty = Math.round(y0 + L * (0.08 + droop));
      add.push([tx + s, ty + 1], [tx + s * 2, ty + 2], [tx, ty + 2]);
      for (const [x, y] of add) M.add(x, y);
      const top = new Int16Array(w).fill(-1), bot = new Int16Array(w).fill(-1);
      for (let x = 0; x < w; x++) { const [a, b] = M.colSpan(x); top[x] = a; bot[x] = b; }
      paint(sp, M, pal, (x, y) => {
        const a = top[x], b = bot[x], t = (y - a) / Math.max(1, b - a + 1);
        const tt = t + (x - cx) / hw * 0.09;
        const tip = Math.abs(x - cx) > L * 0.72;
        if (tip && s < 0 && t < 0.4) return 4;
        if (!tip && s < 0 && t < 0.16 && Math.abs(x - cx) > L * 0.3) return 4;
        return tt < 0.36 ? 3 : tt < 0.68 ? 2 : 1;
      });
    }
  }
  // Spitze
  const T = new Mask(w, h).poly([[cx, 1], [cx - 2.4, 10], [cx + 2.4, 10]]).ell(cx, 7, 2.2, 4);
  paint(sp, T, pal, (x, y, m) => (x < cx ? (y < 5 ? 4 : 3) : x === cx ? 2 : 1));
  return sp.finish(cx, base);
}

// --- Laubbaum -------------------------------------------------------------------------------
function crownOf(sp, cx, cy, rx, ry, pal, back, rnd, rows) {
  const clumps = [];
  rows.forEach(([ty, xs, rr, shift], j) => {
    xs.forEach((tx, i) => {
      clumps.push({ x: cx + tx * rx + (rnd() - 0.5) * 2.5, y: cy + ty * ry + (rnd() - 0.5) * 2, rx: rr * rx * (0.92 + rnd() * 0.18), ry: rr * rx * (0.82 + rnd() * 0.14), shift, j, i });
    });
  });
  clumps.sort((a, b) => a.y - b.y);
  const U = new Mask(sp.w, sp.h);
  for (const c of clumps) {
    const m = clump(sp, c.x, c.y, c.rx, c.ry, c.shift < 0 ? back : pal, rnd, { shift: c.shift < 0 ? 0 : c.shift, crescent: c.rx > 12 ? 3 : 2, outline: mixc(pal[0], pal[1], 0.5), bumps: Math.round(c.rx * 0.9) });
    U.union(m);
  }
  // Außenkontur in der dunkelsten Farbe
  U.each((x, y) => { for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!U.has(x + dx, y + dy)) sp.put(x + dx, y + dy, pal[0]); });
}

function oak(kind, v) {
  const [w, h] = TREE_DIMS[kind][v];
  const sp = new Sp(w, h);
  const rnd = rng(`wald:${kind}:${v}`);
  const aut = kind === 'autumn';
  const pal = aut ? (v === 1 ? P.herbst : P.herbst) : v === 1 ? P.laub : v === 3 ? P.laub : P.laub;
  const back = aut ? mixRamp(P.herbst, P.rot, 0.35) : v === 2 || v === 3 ? P.laubK : P.laub;
  const cx = Math.floor(w / 2), base = h - 1;
  const rx = w / 2 - 3, ry = Math.round(h * 0.33);
  const cy = ry + 3;
  trunk(sp, cx, base, cy + ry * 0.2, 11, 5, rnd, P.stamm, { moss: true, ivy: v === 0 && !aut });
  // Astgabeln unter der Krone
  const br = new Mask(w, h);
  br.line(cx - 1, cy + ry * 0.8, cx - rx * 0.42, cy + ry * 0.38, 1.7).line(cx + 1, cy + ry * 0.8, cx + rx * 0.4, cy + ry * 0.45, 1.5);
  paint(sp, br, P.stamm, (x, y, m) => (!m.has(x - 1, y - 1) ? 3 : !m.has(x + 1, y + 1) ? 1 : 2));
  const rows = aut
    ? [[-0.62, [-0.2, 0.3], 0.3, 0], [-0.22, [-0.62, 0, 0.62], 0.31, 0], [0.18, [-0.78, -0.22, 0.34, 0.8], 0.29, 0], [0.5, [-0.48, 0.1, 0.55], 0.27, -1]]
    : [[-0.6, [-0.25, 0.3], 0.3, 0], [-0.22, [-0.64, 0, 0.62], 0.32, 0], [0.16, [-0.8, -0.26, 0.3, 0.8], 0.29, 0], [0.5, [-0.5, 0.05, 0.55], 0.26, -1]];
  crownOf(sp, cx, cy, rx, ry, pal, back, rnd, rows);
  // Herbstakzente im Grün: einzelne orange Blätter
  if (!aut && v === 2) {
    const o = new Mask(w, h); o.ell(cx - rx * 0.35, cy - ry * 0.1, 2, 1.6).ell(cx + rx * 0.45, cy + ry * 0.25, 2, 1.4);
    paint(sp, o, P.herbst, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2));
  }
  // Blüten/Früchte am Laubbaum (v 1): kleine rote Äpfel
  if (!aut && v === 1) for (const [fx, fy] of [[-0.5, 0.1], [0.3, 0.3], [0.7, -0.15], [-0.1, -0.3]]) {
    const x = Math.round(cx + fx * rx), y = Math.round(cy + fy * ry);
    sp.put(x, y, P.rot[2]); sp.put(x + 1, y, P.rot[1]); sp.put(x, y - 1, P.rot[4]); sp.put(x + 1, y + 1, P.rot[0]);
  }
  return sp.finish(cx, base);
}
const mixRamp = (a, b, t) => a.map((c, i) => mixc(c, b[i], t));

function giant() {
  const [w, h] = TREE_DIMS.giant[0];
  const sp = new Sp(w, h);
  const rnd = rng('wald:giant');
  const cx = Math.floor(w / 2), base = h - 1;
  const rx = w / 2 - 3, ry = 36, cy = ry + 3;
  // mächtiger Stamm
  trunk(sp, cx, base, cy + 8, 24, 11, rnd, P.stamm, { moss: true, ivy: true });
  // Astgabeln
  const br = new Mask(w, h);
  br.line(cx - 6, cy + 30, cx - 30, cy + 14, 3.4).line(cx + 6, cy + 30, cx + 28, cy + 16, 3).line(cx, cy + 34, cx - 2, cy + 10, 4);
  paint(sp, br, P.stamm, (x, y, m) => (!m.has(x - 2, y - 2) ? 3 : !m.has(x + 2, y + 2) ? 1 : 2));
  // Baumhöhle
  const hole = new Mask(w, h).ell(cx - 3, base - 30, 5.5, 8.5);
  paint(sp, hole, P.dunkel, (x, y, m) => (!m.has(x - 1, y - 1) ? 2 : 0), { outline: P.stamm[0] });
  for (let i = -5; i <= 5; i++) sp.put(cx - 3 + i, base - 21, P.stamm[3]);
  const rows = [[-0.62, [-0.3, 0.28], 0.28, 0], [-0.3, [-0.7, -0.1, 0.5], 0.29, 0], [0.04, [-0.88, -0.38, 0.2, 0.72], 0.28, 0], [0.34, [-0.78, -0.24, 0.34, 0.86], 0.27, 0], [0.62, [-0.56, 0, 0.58], 0.25, -1]];
  crownOf(sp, cx, cy, rx, ry, P.laub, P.laubK, rnd, rows);
  // Orange Herbstblätter im alten Baum
  const o = new Mask(w, h); o.ell(cx - 16, cy - 8, 3, 2.4).ell(cx + 22, cy + 6, 3, 2.2).ell(cx + 4, cy - 22, 2.6, 2);
  paint(sp, o, P.herbst, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2));
  return sp.finish(cx, base);
}

export const TREE_BUILD = {
  spruce: (v) => spruce(v % 4),
  oak: (v) => oak('oak', v % 4),
  autumn: (v) => oak('autumn', v % 2),
  giant: () => giant(),
};
