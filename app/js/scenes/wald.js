// Wald – Szene (API und Stilregeln: docs/SZENEN.md).
//
// Ein verwunschener, gemütlicher Wald in Draufsicht (3/4). Der Wald ist in
// Zellen (CW×CH) gegliedert; jede Zelle ist ein eigener „Ort“:
//   huette    – Waldhütte mit Laterne, Feuerstelle, Holzstapel, Pilzkorb (Start)
//   altbaum   – mächtiger alter Baum mit Wurzeln, Baumhöhle (Eule), schlafender Fuchs
//   lichtung  – sonnige Lichtung mit Baumstumpf, Blumen und Sonnen-/Mondstrahl
//   totholz   – umgestürzter, moosiger Baumstamm (Pflanzen wachsen darauf)
//   felsen    – bemooste Felsen (Pflanzen auf und zwischen den Steinen), Spinnennetz
//   hochsitz  – Hochsitz (Pflanze auf der Plattform), Eule nachts
//   rastplatz – Rastplatz mit Stammbank, Wegweiser, Pilzkorb
// Über alle Zellen hinweg laufen ein Bach (mit Ufer, Steinen, Trittsteinen) und
// Waldwege (mit Laub und Holzbrücken). Bäume stehen am oberen Rand jeder Zelle;
// ihr Kronendach liegt als Vordergrund über der Zelle darüber (Lichtflecken).
// Alles ist eine reine Funktion der Zellkoordinaten (c, r) → stabil beim Wachsen.
// Stellplätze liegen an Wurzeln, Ufern, Felsen, auf Stämmen und Lichtungen –
// nie unter Kronen oder hinter Stämmen/Objekten (wird beim Erzeugen geprüft).
import { C, Buf, rgbRamp, mix, sprite } from '../scenekit/draw.js';
import { H, SZ, BUILD, TREE_SIZES, crownDims } from './wald_art.js';
import { gridSequence, overlaps } from '../scenekit/engine.js';
import { rng, noise, pick, int, vnoise, vrow, bayer } from '../scenekit/rng.js';
import { tileLayer, BED_STYLES, paintBed, paintLeaves, paintStones, paintPuddle, paintShadow, embedPieces, fgSlots } from '../scenekit/ground.js';
import { coneBeam } from '../scenekit/light.js';

// --- Maße ---------------------------------------------------------------------
const CW = 128, CH = 104;
const PAD = { top: 46, left: 22, right: 22, bottom: 10 };
const GRID = { cw: CW, ch: CH, aspect: 1.25, start: [1, 2] };
const STRIP = [6, 30]; // Baumfüße am oberen Zellrand (lokal y)

// --- eigene Rampen (Boden) -----------------------------------------------------------------------
const R = Object.fromEntries(Object.entries(H).map(([k, v]) => [k, rgbRamp(v)]));
const FLOOR = {
  moss: rgbRamp(['#1a2a1c', '#283e26', '#34502e', '#446438', '#587a42']),
  litter: rgbRamp(['#2a1e16', '#413024', '#54402e', '#6a5238', '#806646']),
  grass: rgbRamp(['#22381e', '#324e26', '#40622e', '#517436', '#6a8a42']),
  path: rgbRamp(['#3a2a1e', '#56402e', '#6c5238', '#846646', '#9e7e58']),
  bank: rgbRamp(['#1c1612', '#2c221a', '#3a2e22', '#4a3c2c', '#5c4c38']),
};
const WATER_EDGE = mix(R.water[1], R.water[0], 0.4);
const LEAF_COLS = [C.petal_orange[1], C.bw_russet[2], C.petal_yellow[1], C.petal_orange[2], C.bw_russet[3]];

// --- globale Geometrie (Inhaltskoordinaten) --------------------------------------
const STREAM_BASE = CW + 4, STREAM_EVERY = 5 * CW;
const PATH_Y = 80, PATH_HW = 4;

function streamK(x) { return Math.max(0, Math.round((x - STREAM_BASE) / STREAM_EVERY)); }
function streamX(k, y) {
  return STREAM_BASE + k * STREAM_EVERY + Math.round(15 * Math.sin(y / 43 + 0.6 + k * 2.3) + 6 * Math.sin(y / 17 + 2.1 + k));
}
const streamHW = (y) => 6 + Math.round(1.4 * Math.sin(y / 29));
/** Abstand zur Bachmitte und halbe Breite an (x, y). */
function stream(x, y) {
  const k = streamK(x), sx = streamX(k, y);
  return { d: Math.abs(x - sx), dx: x - sx, hw: streamHW(y), k, sx };
}
const hasPath = (r) => ((r % 2) + 2) % 2 === 0;
const rowOf = (y) => Math.floor(y / CH);
function pathY(x, r) {
  return r * CH + PATH_Y + Math.round(9 * Math.sin(x / 53 + r * 1.3) + 3 * Math.sin(x / 19 + r));
}
function pathDist(x, y) {
  const r = rowOf(y);
  return hasPath(r) ? Math.abs(y - pathY(x, r)) : Infinity;
}
/** Holzbrücke, wo der Weg (Reihe r) den Bach k quert. */
function bridgeAt(k, r) {
  const sx = streamX(k, r * CH + PATH_Y), by = pathY(sx, r);
  let x0 = Infinity, x1 = -Infinity;
  for (let y = by - 6; y <= by + 6; y++) {
    const c = streamX(k, y), hw = streamHW(y);
    x0 = Math.min(x0, c - hw); x1 = Math.max(x1, c + hw);
  }
  return { x0: x0 - 5, x1: x1 + 5, y: by, box: { x0: x0 - 6, x1: x1 + 6, y0: by - 13, y1: by + 5 }, z: by + 5 };
}
function bridgesNear(x0, x1, y0, y1) {
  const out = [];
  for (let k = streamK(x0); k <= streamK(x1); k++)
    for (let r = rowOf(y0) - 1; r <= rowOf(y1) + 1; r++) if (hasPath(r)) out.push(bridgeAt(k, r));
  return out;
}

// --- Zellen: Typ, Bäume, Objekte, Stellplätze (rein, gecacht) ------------------------
const TYPES = ['hochsitz', 'altbaum', 'totholz', 'felsen', 'lichtung'];
export function cellType(c, r) {
  if (c === 0 && r === 0) return 'huette';
  const t = TYPES[(((2 * c + 4 * r) % 5) + 5) % 5];
  if (t === 'hochsitz' && ((c + r) % 2 + 2) % 2) return 'rastplatz';
  return t;
}

const treeCache = new Map();
/** Bäume einer Zelle (lokal): {x, base, w, h, size, v, giant, cb (Kronenunterkante)} */
export function treesOf(c, r) {
  const key = `${c},${r}`;
  if (treeCache.has(key)) return treeCache.get(key);
  const type = cellType(c, r);
  const rr = rng(`wald:trees:${c}:${r}`);
  const out = [];
  const X0 = c * CW, Y0 = r * CH;
  const wet = (x, w, base) => {
    for (const y of [base - 30, base - 15, base, base + 4]) {
      const s = stream(X0 + x, Y0 + y);
      if (s.d < s.hw + w / 2 + 5) return true;
    }
    return false;
  };
  if (type === 'altbaum') {
    let x = 60 + int(rr, 0, 10);
    for (let k = 0; k < 6 && wet(x, 64, 62); k++) x += x < 64 ? -10 : 10;
    out.push({ x: Math.min(CW - 34, Math.max(34, x)), base: 62, w: 22, h: 34, size: 2, v: int(rr, 0, 3), giant: true });
  } else {
    const n = type === 'lichtung' ? (rr() < 0.5 ? 1 : 0) : type === 'huette' ? 1 : 1 + (rr() < 0.55 ? 1 : 0);
    for (let k = 0, tries = 0; k < n && tries < 20; tries++) {
      const size = rr() < 0.45 ? 1 : 0;
      const { rx } = TREE_SIZES[size];
      let x = int(rr, rx + 3, CW - rx - 3);
      if (type === 'lichtung') x = rr() < 0.5 ? rx + 3 + int(rr, 0, 6) : CW - rx - 3 - int(rr, 0, 6);
      if (type === 'huette') x = int(rr, 106, CW - rx - 3);
      const base = int(rr, STRIP[0], STRIP[1]);
      const w = size ? 11 + int(rr, 0, 2) : 8 + int(rr, 0, 2);
      if (wet(x, w, base)) continue;
      if (out.some((o) => Math.abs(o.x - x) < 26)) continue;
      out.push({ x, base, w, h: 26 + int(rr, 0, 6), size, v: int(rr, 0, 7), giant: false });
      k++;
    }
  }
  for (const t of out) t.cb = t.base - t.h + (t.giant ? 8 : 5);
  treeCache.set(key, out);
  return out;
}

/** Kronen-Box (lokal zur Zelle des Baums). */
function crownBox(t) {
  const d = crownDims(t.size);
  return { x0: t.x - d.rx - 2, x1: t.x + d.rx + 2, y0: t.cb - d.H + 1, y1: t.cb };
}

const objBox = (kind, x, y) => {
  const [w, h, ax, ay] = SZ[kind];
  return { x0: x - ax, x1: x - ax + w - 1, y0: y - ay, y1: y - ay + h - 1 };
};

const RAISABLE = new Set(['log', 'stump', 'boulder0', 'boulder1', 'boulder2', 'hochsitz', 'wetstone', 'hut']);
const cellCache = new Map();
/**
 * Alles Statische einer Zelle (lokal):
 *  { type, trees, objs: [{kind, v, x, y, z, flip}], occ: [{box, z}], feet: [box], spots, anchors }
 */
export function cellData(c, r) {
  const key = `${c},${r}`;
  if (cellCache.has(key)) return cellCache.get(key);
  const type = cellType(c, r);
  const X0 = c * CW, Y0 = r * CH;
  const trees = treesOf(c, r);
  const below = treesOf(c, r + 1).map((t) => ({ ...t, base: t.base + CH, cb: t.cb + CH }));
  const occ = [], feet = [], anchors = [], keep = [];
  for (const t of [...trees, ...below]) {
    occ.push({ box: crownBox(t), z: Infinity });
    occ.push({ box: { x0: t.x - t.w / 2 - 1, x1: t.x + t.w / 2 + 1, y0: t.base - t.h, y1: t.base - 1 }, z: t.base });
    feet.push({ x0: t.x - t.w / 2 - 3, x1: t.x + t.w / 2 + 3, y0: t.base - 5, y1: t.base + (t.giant ? 5 : 3) });
    if (t.base < CH) anchors.push({ x: t.x, y: t.base + 2, kind: 'root' });
  }
  // Brücken in/nahe der Zelle
  for (const b of bridgesNear(X0 - 40, X0 + CW + 40, Y0 - 20, Y0 + CH + 20)) {
    const bx = { x0: b.box.x0 - X0, x1: b.box.x1 - X0, y0: b.box.y0 - Y0, y1: b.box.y1 - Y0 };
    occ.push({ box: bx, z: b.z - Y0 });
    feet.push(bx);
  }
  const water = (x, y, m = 2) => { const s = stream(X0 + x, Y0 + y); return s.d <= s.hw + m; };
  const onPath = (x, y, m = 1) => pathDist(X0 + x, Y0 + y) <= PATH_HW + m;
  const boxFree = (b, z, opts = {}) => {
    const path = opts.path ?? true;
    if (b.x0 < 2 || b.x1 > CW - 2 || b.y0 < 1 || b.y1 > CH - 2) return false;
    for (const o of occ) if (overlaps(o.box, b) && (o.z === Infinity || o.z > z || overlaps(o.box, { ...b, y0: b.y1 - 4 }))) return false;
    for (const f of feet) if (overlaps(f, b)) return false;
    for (let x = b.x0; x <= b.x1; x += 2) {
      if (!opts.wet && (water(x, b.y1, 2) || water(x, b.y1 - 4, 1))) return false;
      if (path && (onPath(x, b.y1, 1) || onPath(x, b.y1 - 3, 0))) return false;
    }
    return true;
  };
  const objs = [];
  const raised = [];
  const rr = rng(`wald:objs:${c}:${r}`);
  /** Objekt an (x, y) versuchen; bei Kollision um ±dx/±dy verschieben. */
  const place = (kind, x, y, v = 0, opts = {}) => {
    const tries = [[0, 0], [8, 0], [-8, 0], [0, 6], [0, -6], [14, 4], [-14, 4], [16, -6], [-16, -6], [22, 0], [-22, 0], [0, 12], [0, -12]];
    for (const [dx, dy] of tries) {
      const px = x + dx, py = y + dy;
      const b = objBox(kind, px, py);
      if (!boxFree(b, py, opts)) continue;
      const o = { kind, v, x: px, y: py, z: py, flip: !!opts.flip, box: b };
      objs.push(o);
      occ.push({ box: b, z: py });
      feet.push({ x0: b.x0 + 1, x1: b.x1 - 1, y0: b.y0 + 2, y1: b.y1 + 2 });
      anchors.push({ x: px, y: py, kind: opts.anchor || 'floor' });
      if (kind === 'fire' || kind === 'sign') keep.push({ x0: px - 2, x1: px + 2, y0: py - Math.round(SZ[kind][1] * 0.6), y1: py - 3 });
      return o;
    }
    return null;
  };
  const flip = rr() < 0.5;
  const fx = (x) => (flip ? CW - x : x);
  if (type === 'huette') {
    // Lichtung um die Hütte: Hütte, Holzplatz, Wäscheleine, Feuerstelle mit Sitzstämmen, Laterne
    const hut = place('hut', 31, 49, 0, { path: false });
    if (hut) keep.push({ x0: hut.x - 14, x1: hut.x + 17, y0: hut.y - 22, y1: hut.y - 11 });
    place('fire', 72, 72, 0, { path: false });
    place('washline', 100, 56, 0, { path: false });
    place('woodpile', 66, 48, 1);
    place('chop', 52, 60);
    place('bench', 50, 80, 1, { flip: true, path: false });
    place('bench', 94, 80, 0, { path: false });
    place('bucket', 38, 56);
    place('basket', 14, 62, 1);
    place('lanternpost', 24, 74, 0, { path: false });
  } else if (type === 'lichtung') {
    const s = place('stump', fx(64 + int(rr, -14, 14)), 52 + int(rr, -6, 8), int(rr, 0, 2));
    if (s) raised.push({ x: s.x, y: s.y - 8, z: s.y + 0.5, kind: 'stump' });
  } else if (type === 'totholz') {
    const L = place('log', fx(62 + int(rr, -10, 10)), 56 + int(rr, -6, 6), 0, { flip });
    if (L) {
      raised.push({ x: L.x - 12, y: L.y - 9, z: L.y + 0.5, kind: 'log' });
      raised.push({ x: L.x + 9, y: L.y - 9, z: L.y + 0.4, kind: 'log' });
    }
    const st = place('stump', fx(rr() < 0.5 ? 22 : 104), 96, 1);
    if (st) raised.push({ x: st.x, y: st.y - 8, z: st.y + 0.5, kind: 'stump' });
    place('brush', fx(100), 62 + int(rr, -4, 4));
  } else if (type === 'felsen') {
    const a = place('boulder0', fx(44 + int(rr, -8, 8)), 50 + int(rr, -4, 6), int(rr, 0, 2));
    const b = place('boulder1', fx(86 + int(rr, -8, 8)), 64 + int(rr, -4, 6), int(rr, 0, 2));
    place('boulder2', fx(64 + int(rr, -6, 6)), 96, int(rr, 0, 2));
    place('cairn', fx(22), 90);
    if (a) raised.push({ x: a.x - 1, y: a.y - 12, z: a.y + 0.5, kind: 'rock' });
    if (b) raised.push({ x: b.x, y: b.y - 9, z: b.y + 0.5, kind: 'rock' });
  } else if (type === 'hochsitz') {
    const h = place('hochsitz', fx(70 + int(rr, -12, 12)), 70 + int(rr, -4, 4), 0, { flip });
    if (h) raised.push({ x: h.x, y: h.y - 31, z: h.y + 0.5, kind: 'stand' });
    place('woodpile', fx(28), 98, 1);
  } else if (type === 'rastplatz') {
    place('bench', fx(56 + int(rr, -8, 8)), 56, 1);
    place('sign', fx(100), 70 + int(rr, -2, 2));
    place('basket', fx(30), 96, 1);
    place('stumptable', fx(78), 52 + int(rr, -3, 3));
    place('lanternpost', fx(40), 76);
  } else if (type === 'altbaum') {
    if (rr() < 0.6) place('boulder2', fx(rr() < 0.5 ? 18 : 110), 96, int(rr, 0, 2));
  }
  // Trittstein im Bach (Pflanze wächst auf dem Stein)
  for (let k = 0; k < 4; k++) {
    const y = int(rr, 36, CH - 6);
    const s = stream(X0 + 64, Y0 + y), sx = streamX(s.k, Y0 + y) - X0;
    if (sx < 14 || sx > CW - 14) continue;
    if (pathDist(X0 + sx, Y0 + y) < 22) continue;
    const st = place('wetstone', sx + int(rr, -2, 2), y, 0, { path: true, wet: true });
    if (st) { raised.push({ x: st.x, y: st.y - 3, z: st.y + 0.5, kind: 'stone' }); break; }
  }
  // Ufer als Anker (Pflanzen gruppieren sich am Bach)
  for (let y = 26; y < CH; y += 12) {
    const s = stream(X0 + 64, Y0 + y), sx = streamX(s.k, Y0 + y) - X0, hw = streamHW(Y0 + y);
    for (const ex of [sx - hw - 6, sx + hw + 6]) if (ex > 0 && ex < CW) anchors.push({ x: ex, y, kind: 'bank' });
  }
  const d = { type, trees, objs, occ, feet, anchors, keep, X0, Y0 };
  d.spots = makeSpots(c, r, d, raised, water, onPath);
  cellCache.set(key, d);
  return d;
}

const TARGET = { huette: 8, lichtung: 9, altbaum: 7, totholz: 8, felsen: 8, hochsitz: 7, rastplatz: 8 };
const plantBoxAt = (x, y) => ({ x0: x - 13, x1: x + 13, y0: y - 29, y1: y + 1 });

function makeSpots(c, r, d, raised, water, onPath) {
  const rr = rng(`wald:spots:${c}:${r}`);
  const spots = [];
  const clash = (x, y) => spots.some((p) => Math.abs(p.x - x) <= 17 && Math.abs(p.y - y) <= 22);
  const visible = (x, y, z) => {
    const pb = plantBoxAt(x, y);
    for (const o of d.occ) if (o.z > z && overlaps(o.box, pb)) return false;
    return !d.keep.some((k) => overlaps(k, pb));
  };
  const inside = (x, y) => x >= 10 && x <= CW - 10 && y >= 24 && y <= CH - 2;
  for (const s of raised) {
    if (!inside(s.x, s.y) || clash(s.x, s.y) || !visible(s.x, s.y, s.z)) continue;
    spots.push({ ...s });
  }
  const groundOk = (x, y) => {
    if (!inside(x, y) || clash(x, y)) return false;
    if (water(x, y, 5) || onPath(x, y, 2)) return false;
    const fb = { x0: x - 5, x1: x + 5, y0: y - 2, y1: y + 1 };
    if (d.feet.some((f) => overlaps(f, fb))) return false;
    return visible(x, y, y);
  };
  const target = TARGET[d.type];
  for (let k = 0; k < target * 2 && spots.length < target; k++) {
    let best = null, bs = -Infinity;
    for (let t = 0; t < 48; t++) {
      const x = int(rr, 10, CW - 10), y = int(rr, 24, CH - 2);
      const jit = rr();
      if (!groundOk(x, y)) continue;
      let dm = 46;
      for (const p of spots) dm = Math.min(dm, Math.hypot(p.x - x, (p.y - y) * 1.2));
      let da = 60;
      for (const a of d.anchors) da = Math.min(da, Math.hypot(a.x - x, a.y - y));
      const pd = pathDist(d.X0 + x, d.Y0 + y);
      const sc = dm - 0.45 * da + (pd < 12 ? 6 : 0) + jit * 8;
      if (sc > bs) { bs = sc; best = { x, y }; }
    }
    if (!best) break;
    const { x, y } = best;
    let kind = d.type === 'lichtung' ? 'clearing' : 'floor';
    const s = stream(d.X0 + x, d.Y0 + y);
    let near = null, nd = 1e9;
    for (const a of d.anchors) { const dd = Math.hypot(a.x - x, a.y - y); if (dd < nd) { nd = dd; near = a; } }
    if (s.d < s.hw + 14) kind = 'bank';
    else if (near && near.kind === 'root' && nd < 30) kind = 'root';
    else if (pathDist(d.X0 + x, d.Y0 + y) < 12) kind = 'path';
    spots.push({ x, y, kind, ground: kind === 'bank' ? 'bank' : 'moss' });
  }
  return spots;
}

let seq = [];
const cellOf = (i) => {
  if (i >= seq.length) seq = gridSequence(Math.max(i + 1, seq.length * 2, 16), GRID);
  return seq[i];
};

// --- Deko (rein) ---------------------------------------------------------------------

const FREE = {
  root: [0.85, ['minimush', 'glowmush', 'fern', 'minimush', 'acorns', 'glowmush']],
  bank: [0.75, ['fernbig', 'pebbles', 'fern', 'frog', 'glowmush', 'reed']],
  clearing: [0.8, ['flowers', 'tuft', 'bluebells', 'leafpile', 'flowers']],
  path: [0.6, ['leafpile', 'pinecone', 'flowers', 'tuft']],
  floor: [0.7, ['leafpile', 'minimush', 'pinecone', 'fern', 'twig', 'tuft', 'flowers']],
  log: [0.75, ['minimush', 'pinecone', 'mossclump']],
  rock: [0.8, ['mossclump', 'pinecone', 'glowmush']],
  stump: [1, ['squirrel', 'minimush', 'squirrel']],
  stone: [0.5, ['frog']],
  stand: [1, ['owl']],
};
const DSZ = {
  minimush: [9, 7], glowmush: [9, 8], fern: [15, 11], acorns: [8, 4], pebbles: [11, 5], frog: [8, 6],
  flowers: [11, 8], tuft: [11, 10], leafpile: [12, 6], pinecone: [5, 6], twig: [13, 5], mossclump: [10, 5],
  squirrel: [11, 12], owl: [10, 13], hedgehog: [12, 8], fox: [19, 10], web: [13, 13], mushring: [16, 7],
  fernbig: [22, 16], reed: [9, 19], bluebells: [14, 11],
};
const dbox = (name, x, y, pad = 1) => {
  const [w, h] = DSZ[name] || [10, 10];
  return { x0: x - w / 2 - pad, x1: x + w / 2 + pad, y0: y - h - pad, y1: y + pad };
};

function decorate(s, out) {
  const d = cellData(s.c, s.r);
  const X = s.rect.x, Y = s.rect.y;
  // Objekte
  for (const o of d.objs) out.push({ kind: o.kind, v: o.v, x: X + o.x, y: Y + o.y, z: Y + o.z, flip: o.flip });
  // Eule in der Baumhöhle des alten Baums
  for (const t of d.trees) if (t.giant) {
    out.push({ kind: 'owlhole', x: X + t.x - 3, y: Y + t.base - 18, z: Y + t.base - 0.5, flip: false });
    out.push({ kind: 'fairydoor', v: 0, x: X + t.x + 5, y: Y + t.base - 1, z: Y + t.base - 0.4, flip: false }); // Feentür am Wurzelansatz
  }
  // Deko auf Stellplätzen (verschwindet, wenn dort etwas wächst)
  let animal = false;
  s.spots.forEach((sp) => {
    const r2 = rng(`wald:free:${sp.key}`);
    const [p, list] = FREE[sp.kind] || FREE.floor;
    if (r2() > p) return;
    let name = pick(r2, list);
    if (!animal && d.type === 'altbaum' && (sp.kind === 'root' || sp.kind === 'floor')) { name = 'fox'; animal = true; }
    else if (!animal && d.type === 'totholz' && sp.kind !== 'log' && sp.kind !== 'stump' && sp.kind !== 'stone') { name = 'hedgehog'; animal = true; }
    const x = sp.x, y = sp.y;
    out.push({ kind: name, v: Math.floor(r2() * 3), x, y, z: sp.z, flip: r2() < 0.5, spot: sp.key, yield: true, box: dbox(name, x, y) });
  });
  // Lose Deko (Laub, Farne am Ufer, Pilze, Spinnennetz) – weicht Pflanzen
  const rr = rng(`wald:deco:${s.c}:${s.r}`);
  const placed = [];
  const tryDeco = (name, x, y, v = int(rr, 0, 2)) => {
    const b = dbox(name, x, y, 2);
    if (b.x0 < 1 || b.x1 > CW - 1 || b.y0 < 0) return false;
    if (d.occ.some((o) => overlaps(o.box, b))) return false;
    if (d.feet.some((f) => overlaps(f, b))) return false;
    if (s.spots.some((sp) => overlaps({ x0: sp.lx - 9, x1: sp.lx + 9, y0: sp.ly - 12, y1: sp.ly + 3 }, b))) return false;
    if (placed.some((q) => overlaps(q, b))) return false;
    placed.push(b);
    out.push({ kind: name, v, x: X + x, y: Y + y, z: Y + y - 0.3, flip: rr() < 0.5, yield: true, box: { x0: X + b.x0, x1: X + b.x1, y0: Y + b.y0, y1: Y + b.y1 } });
    return true;
  };
  // Uferbewuchs: Farn, Schilf, Kiesel dicht am Wasser (Farnufer)
  for (let y = 12; y < CH - 2; y += 7) {
    const sy = d.Y0 + y, sx = streamX(streamK(d.X0 + 64), sy) - d.X0, hw = streamHW(sy);
    for (const side of [-1, 1]) {
      const roll = rr(), off = hw + 2 + int(rr, 0, 6), x = sx + side * off;
      if (roll > 0.62 || x < 8 || x > CW - 8) continue;
      if (pathDist(d.X0 + x, sy) <= PATH_HW + 2) continue;
      const name = off < hw + 5 && roll < 0.2 ? 'reed' : roll < 0.45 ? 'fernbig' : 'pebbles';
      tryDeco(name, x, y, name === 'reed' ? int(rr, 0, 2) : int(rr, 0, 2));
    }
  }
  const n = 12;
  for (let k = 0, got = 0; k < n * 3 && got < n; k++) {
    const x = int(rr, 6, CW - 6), y = int(rr, 8, CH - 2);
    const roll = rr();
    const st = stream(d.X0 + x, d.Y0 + y);
    const pd = pathDist(d.X0 + x, d.Y0 + y);
    let name;
    if (st.d <= st.hw + 1) continue;
    if (st.d < st.hw + 7) name = roll < 0.55 ? 'fernbig' : roll < 0.8 ? 'pebbles' : 'tuft';
    else if (pd <= PATH_HW + 1) name = roll < 0.75 ? 'leafpile' : 'pinecone';
    else name = pick(rr, ['leafpile', 'leafpile', 'twig', 'fern', 'tuft', 'minimush', 'pebbles', 'fernbig', 'leafpile', d.type === 'lichtung' ? 'bluebells' : 'fern', d.type === 'lichtung' ? 'flowers' : 'leafpile']);
    if (tryDeco(name, x, y)) got++;
  }
  // Spinnennetz mit Tau zwischen Wurzeln / am Felsen
  if (d.type === 'felsen' || d.type === 'altbaum' || rr() < 0.3) {
    for (let k = 0; k < 10; k++) {
      const x = int(rr, 10, CW - 10), y = int(rr, 30, CH - 4);
      const b = dbox('web', x, y, 1);
      if (d.occ.some((o) => overlaps(o.box, b)) || d.feet.some((f) => overlaps(f, b))) continue;
      const st = stream(d.X0 + x, d.Y0 + y);
      if (st.d < st.hw + 3 || pathDist(d.X0 + x, d.Y0 + y) < PATH_HW + 2) continue;
      if (s.spots.some((sp) => overlaps({ x0: sp.lx - 9, x1: sp.lx + 9, y0: sp.ly - 12, y1: sp.ly + 3 }, b))) continue;
      if (placed.some((q) => overlaps(q, b))) continue;
      out.push({ kind: 'web', v: 0, x: X + x, y: Y + y, z: Y + y - 0.3, flip: rr() < 0.5, yield: true, box: { x0: X + b.x0, x1: X + b.x1, y0: Y + b.y0, y1: Y + b.y1 } });
      break;
    }
  }
}

// --- Modul ---------------------------------------------------------------------------

export default {
  id: 'wald',
  // v0.6 Einbettung: Moos-Fuß der Pflanzen-Sprites wird in der App entfernt (softenFoot), stattdessen
  // Betten im Hintergrund, Fuß-Büschel davor und ein Kontaktschatten nach rechts unten.
  footBlend: { ramps: ['moss'], row0: 26, keep: 0.2 },
  shadow: { dx: 2, dy: 0, a: 0.34, a2: 0.17, rgb: '14,18,12', min: 4, max: 11, grow: 2 },
  anchor: 'center',
  pad: PAD,
  minSections: 2,
  maxFill: 24,

  section(i) {
    const [c, r] = cellOf(i);
    const d = cellData(c, r);
    return { rect: { x: c * CW, y: r * CH, w: CW, h: CH }, c, r, type: d.type, spots: d.spots.map((s) => ({ ...s })) };
  },

  pieces(scene) {
    const out = [];
    for (const s of scene.sections) decorate(s, out);
    out.push(...embedPieces(scene, (sp) => bedPlan(sp, scene)));
    return out;
  },

  front(scene) {
    const out = [];
    const { W, H, ox, oy } = scene;
    const c0 = Math.floor(-ox / CW) - 1, c1 = Math.floor((W - ox) / CW) + 1;
    const r0 = Math.floor(-oy / CH) - 1, r1 = Math.floor((H - oy) / CH) + 2;
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++)
        for (const t of treesOf(c, r)) {
          const x = c * CW + t.x + ox, y = r * CH + t.cb + oy;
          const dm = crownDims(t.size);
          if (x + dm.rx < -4 || x - dm.rx > W + 4 || y < -4 || y - dm.H > H + 4) continue;
          out.push({ kind: 'crown', v: t.size * 10 + (t.v % 8), x, y, z: 0, flip: t.v % 2 === 1 });
        }
    // Vordergrund: dunkle Farnwedel/Gräser vom unteren Rand, Laubzweige von den Seiten und von oben
    // (nur dort, wo nie ein Stellplatz liegt – verdeckt keine Pflanze und keine Tippfläche)
    const rf = rng('wald:fg');
    const kinds = { bottom: ['fgfern', 'fggrass', 'fgfern'], left: ['fgbough'], right: ['fgbough'], top: ['fgbranch'] };
    const dims = { bottom: [40, 26], left: [40, 22], right: [40, 22], top: [34, 28] };
    for (const side of ['bottom', 'left', 'right', 'top']) {
      const [w, h] = dims[side];
      const n = side === 'bottom' ? Math.max(3, Math.round(W / 55)) : side === 'top' ? 2 : 2;
      for (const sl of fgSlots(scene, rf, { sides: [side], n, w, h, gap: side === 'bottom' ? 26 : 50, depth: 0.75 }))
        out.push({ kind: pick(rf, kinds[side]), v: int(rf, 0, 1), x: sl.x, y: sl.y, z: 1, flip: side === 'right' });
    }
    return out;
  },

  sprite(p) {
    const b = BUILD[p.kind];
    return b ? sprite(`wa|${p.kind}|${p.v || 0}`, () => b(p.v || 0)) : null;
  },

  paint(scene) {
    return paintForest(scene);
  },
};

// --- Einbettung (v0.6) ----------------------------------------------------------------------

const RAISED = new Set(['log', 'stump', 'rock', 'stand', 'stone']);
const PATHSTYLE = { ramp: FLOOR.path, alt: FLOOR.litter, specks: [FLOOR.path[4], C.stone[2]], blades: FLOOR.grass, dark: FLOOR.path[0] };
/**
 * Bett und Fuß-Büschel eines Stellplatzes – nur von der Position (Inhaltskoordinaten) und der Art
 * abhängig, damit Hintergrund (Bett) und Teile (Büschel) zusammenpassen.
 */
function bedPlan(sp, scene) {
  const rnd = rng(`wald:plan:${sp.x - scene.ox}:${sp.y - scene.oy}`);
  const v = () => Math.floor(rnd() * 6);
  if (RAISED.has(sp.kind)) return { bed: null, feet: [{ prop: 'foot_moss', v: v() }, ...(rnd() < 0.5 ? [{ prop: rnd() < 0.5 ? 'foot_fern' : 'foot_clover', v: v() }] : [])] };
  const rx = 11 + Math.round(rnd() * 4), ry = 4.2 + rnd() * 0.8;
  switch (sp.kind) {
    case 'root': return { bed: { style: 'leaf', rx: rx + 1, ry, blades: 3 }, feet: [{ prop: 'foot_moss', v: v() }, { prop: rnd() < 0.5 ? 'foot_leaf' : 'foot_fern', v: v() }] };
    case 'clearing': return { bed: { style: 'grass', rx, ry, blades: 6 }, feet: [{ prop: 'foot_grass', v: v() }, { prop: rnd() < 0.5 ? 'foot_flower' : 'foot_clover', v: v() }] };
    case 'path': return { bed: { style: 'grass', rx: rx - 2, ry: ry - 0.5, blades: 4 }, feet: [{ prop: 'foot_grass', v: v() }, { prop: 'foot_stone', v: v() }] };
    case 'bank': return { bed: { style: 'moss', rx, ry, blades: 3, pebbles: true }, feet: [{ prop: 'foot_fern', v: v() }, { prop: rnd() < 0.6 ? 'foot_stone' : 'foot_moss', v: v() }] };
    default: return rnd() < 0.6
      ? { bed: { style: 'moss', rx, ry, blades: 5 }, feet: [{ prop: 'foot_moss', v: v() }, { prop: rnd() < 0.5 ? 'foot_fern' : 'foot_clover', v: v() }] }
      : { bed: { style: 'leaf', rx, ry, blades: 3 }, feet: [{ prop: 'foot_moss', v: v() }, { prop: rnd() < 0.5 ? 'foot_leaf' : 'foot_grass', v: v() }] };
  }
}

/** Pixel (Welt) liegt im Wasser, auf dem Weg: dort wird kein Bett gemalt. */
const wetSkip = (ox, oy) => (px, py) => {
  const cx = px - ox, cy = py - oy, st = stream(cx, cy);
  return st.d <= st.hw + 2 || pathDist(cx, cy) <= PATH_HW;
};

const S = (kind, v = 0) => sprite(`wa|${kind}|${v}`, () => BUILD[kind](v));

/** Boxen (Inhaltskoordinaten), die Tiere/Wedel meiden: Stellplätze (Pflanzenfläche), Objekte, Kronen, Stämme. */
function blockedBoxes(c, r, has = () => true) {
  const out = [];
  for (let rr = r - 1; rr <= r + 1; rr++)
    for (let cc = c - 1; cc <= c + 1; cc++) {
      const X0 = cc * CW, Y0 = rr * CH, d = cellData(cc, rr);
      if (!has(cc, rr)) { for (const t of d.trees) { const cb = crownBox(t); out.push({ x0: X0 + cb.x0, x1: X0 + cb.x1, y0: Y0 + cb.y0, y1: Y0 + cb.y1 + 2 }, { x0: X0 + t.x - t.w, x1: X0 + t.x + t.w, y0: Y0 + t.base - t.h, y1: Y0 + t.base + 4 }); } continue; }
      for (const sp of d.spots) out.push({ x0: X0 + sp.x - 15, x1: X0 + sp.x + 15, y0: Y0 + sp.y - 30, y1: Y0 + sp.y + 5 });
      for (const o of d.objs) out.push({ x0: X0 + o.box.x0 - 2, x1: X0 + o.box.x1 + 2, y0: Y0 + o.box.y0 - 2, y1: Y0 + o.box.y1 + 3 });
      for (const t of d.trees) {
        const cb = crownBox(t);
        out.push({ x0: X0 + cb.x0, x1: X0 + cb.x1, y0: Y0 + cb.y0, y1: Y0 + cb.y1 + 2 });
        out.push({ x0: X0 + t.x - t.w, x1: X0 + t.x + t.w, y0: Y0 + t.base - t.h, y1: Y0 + t.base + 4 });
      }
    }
  return out;
}

/** Animierte Tiere und Wedel (Inhaltskoordinaten → Welt), nur an Stellen, wo nie etwas anderes steht. */
function animItems(scene, c0, c1, r0, r1) {
  const { ox, oy } = scene, out = [];
  const secs = new Set(scene.sections.map((q) => `${q.c},${q.r}`)), has = (c, r) => secs.has(`${c},${r}`);
  const fl = [S('fireflame', 0), S('fireflame', 1), S('fireflame', 2)];
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r);
    for (const o of d.objs) {
      const x = sec.rect.x + o.x, y = sec.rect.y + o.y;
      if (o.kind === 'fire') out.push({ x, y: y - 3, frames: fl, seq: [0, 1, 2, 1, 0, 2, 1, 2], fps: 6, p: 0.3, when: 'always' });
      if (o.kind === 'woodpile') out.push({ x: x + 3, y: y - 11, frames: [S('squirrelanim', 0), S('squirrelanim', 1), S('squirrelanim', 2)], seq: [0, 0, 0, 1, 1, 0, 0, 2, 2, 2, 0, 0, 1], fps: 1.6, p: 0.2, when: 'day' });
    }
  }
  // Rehe am linken Waldrand (Reihe 1, 5, 9 …), in der Ferne – morgens/abends
  const deerF = [S('deer', 0), S('deer', 1), S('deer', 2)];
  for (let r = Math.max(1, r0); r <= r1; r++) {
    if (r % 4 !== 1) continue;
    const blk = blockedBoxes(0, r, has);
    let done = false;
    for (let y = r * CH + 36; y <= r * CH + CH + 20 && !done; y += 2)
      for (const dx of [-8, -13]) {
        const box = { x0: dx - 13, x1: dx + 14, y0: y - 20, y1: y + 2 };
        if (blk.some((b) => overlaps(b, box))) continue;
        out.push({ x: dx + ox, y: y + oy, frames: deerF, seq: [1, 1, 1, 1, 0, 0, 2, 0, 1, 1, 1, 1, 1, 0], fps: 0.7, p: r * 0.37, when: 'day' });
        done = true;
        break;
      }
  }
  // Farne und Schilf wiegen sich im Wind (am Ufer)
  const sw = [S('fernsway', 0), S('fernsway', 1), S('fernsway', 2)];
  for (let r = r0; r <= r1; r++)
    for (let k = streamK(-ox); k <= streamK(scene.W - ox); k++) {
      const rr = rng(`wald:sway:${k}:${r}`);
      const c = Math.floor(streamX(k, r * CH + 50) / CW);
      const blk = blockedBoxes(c, r, has);
      for (let j = 0; j < 3; j++) {
        const y = r * CH + 14 + j * 32 + int(rr, 0, 10), sx = streamX(k, y), hw = streamHW(y);
        const x = sx + (rr() < 0.5 ? -1 : 1) * (hw + 4 + int(rr, 0, 5));
        if (pathDist(x, y) <= PATH_HW + 3) continue;
        const box = { x0: x - 10, x1: x + 10, y0: y - 14, y1: y + 2 };
        if (blk.some((b) => overlaps(b, box))) continue;
        out.push({ x: x + ox, y: y + oy, frames: sw, seq: [1, 0, 1, 2], fps: 0.9, p: rr(), when: 'always' });
      }
    }
  return out.filter((q) => q.x > -16 && q.x < scene.W + 16 && q.y > 2 && q.y < scene.H + 24);
}

// --- Hintergrund -------------------------------------------------------------------

/** Lichtung (helleres Gras) – Ellipse pro Zelltyp, lokal. */
function clearingOf(c, r) {
  const t = cellType(c, r);
  if (t === 'lichtung') return { x: 64, y: 58, rx: 50, ry: 36 };
  if (t === 'huette') return { x: 70, y: 66, rx: 52, ry: 28 };
  if (t === 'rastplatz') return { x: 60, y: 62, rx: 38, ry: 24 };
  return null;
}

const FT = 64; // Kachelgröße Boden (Inhaltskoordinaten)
const toneCache = new Map();
const tones = (ramp) => {
  let t = toneCache.get(ramp);
  if (!t) toneCache.set(ramp, (t = [mix(ramp[2], ramp[1], 0.32), mix(ramp[2], ramp[3], 0.32)]));
  return t;
};

/**
 * Waldboden einer FT×FT-Kachel (Inhaltskoordinaten, RGBA): Moos/Laub, Lichtungen,
 * Weg, Bach, Sonnenflecken. Lichtungen und Flecken werden pro Zelle in fester
 * Reihenfolge (Reihe, Spalte) geprüft; erster Treffer gewinnt.
 */
function fillFloor(tx, ty, t) {
  const X0 = tx * FT, Y0 = ty * FT;
  // Zellen um die Kachel (Ellipsen reichen höchstens in die Nachbarzelle)
  const clear = [], flecks = [];
  for (let r = Math.floor(Y0 / CH) - 1; r <= Math.floor((Y0 + FT - 1) / CH) + 1; r++)
    for (let c = Math.floor(X0 / CW) - 1; c <= Math.floor((X0 + FT - 1) / CW) + 1; c++) {
      const cl = clearingOf(c, r);
      if (cl) clear.push({ ...cl, x: c * CW + cl.x, y: r * CH + cl.y });
      const rr = rng(`wald:fleck:${c}:${r}`);
      for (let k = 0; k < 5; k++) flecks.push({ x: c * CW + int(rr, 0, CW), y: r * CH + int(rr, 0, CH), rx: 4 + int(rr, 0, 7), ry: 2 + int(rr, 0, 3) });
    }
  // Pro 16er-Feld nur die Ellipsen, die es berühren können (Reihenfolge bleibt).
  // Lichtungsrand: Rauschen ±0.25 → Radius·√1.25.
  const BIN = 16, NB = FT / BIN;
  const binOf = (list, grow) => {
    const bins = Array.from({ length: NB * NB }, () => []);
    for (const e of list) {
      const ex = e.rx * grow + 1, ey = e.ry * grow + 1;
      const bx0 = Math.max(0, Math.floor((e.x - X0 - ex) / BIN)), bx1 = Math.min(NB - 1, Math.floor((e.x - X0 + ex) / BIN));
      const by0 = Math.max(0, Math.floor((e.y - Y0 - ey) / BIN)), by1 = Math.min(NB - 1, Math.floor((e.y - Y0 + ey) / BIN));
      for (let by = by0; by <= by1; by++) for (let bx = bx0; bx <= bx1; bx++) bins[by * NB + bx].push(e);
    }
    return bins;
  };
  const clearBins = binOf(clear, Math.sqrt(1.25)), fleckBins = binOf(flecks, 1);
  // Weg/Bach-Geometrie pro Spalte bzw. Zeile (gleiche Formeln wie pathDist/stream)
  const kOf = new Int32Array(FT);
  for (let lx = 0; lx < FT; lx++) kOf[lx] = streamK(X0 + lx);
  const kMin = kOf[0], kMax = kOf[FT - 1];
  const sxOf = new Float64Array(kMax - kMin + 1);
  const pyOf = new Float64Array(FT);
  let pyRow = null;
  for (let ly = 0; ly < FT; ly++) {
    const cy = Y0 + ly;
    const brow = (ly >> 4) * NB;
    const prow = rowOf(cy), onPathRow = hasPath(prow);
    if (onPathRow && pyRow !== prow) { for (let lx = 0; lx < FT; lx++) pyOf[lx] = pathY(X0 + lx, prow); pyRow = prow; }
    for (let k = kMin; k <= kMax; k++) sxOf[k - kMin] = streamX(k, cy);
    const hw = streamHW(cy);
    const v22 = vrow(22, 11, cy), v7 = vrow(7, 12, cy), v6 = vrow(6, 15, cy), v40 = vrow(40, 9, cy), v3 = vrow(3, 8, cy);
    for (let lx = 0; lx < FT; lx++) {
      const cx = X0 + lx;
      const bi = brow + (lx >> 4);
      const m = v22(cx) + (v7(cx) - 0.5) * 0.35;
      const f = noise(cx >> 1, cy >> 1, 13);
      let ramp;
      if (m > 0.54) ramp = FLOOR.moss;
      else if (m < 0.4) ramp = FLOOR.litter;
      else ramp = bayer(cx, cy) < (m - 0.4) / 0.14 ? FLOOR.moss : FLOOR.litter; // geordneter Übergang
      // Lichtung: Gras mit weichem Rand
      const cls = clearBins[bi];
      if (cls.length) {
        const nz = (v6(cx) - 0.5) * 0.5;
        for (const cl of cls) {
          const dd = ((cx - cl.x) / cl.rx) ** 2 + ((cy - cl.y) / cl.ry) ** 2 + nz;
          if (dd < 1) { ramp = dd < 0.8 || noise(cx, cy, 16) > 0.5 ? FLOOR.grass : ramp; break; }
        }
      }
      // Ton: Feinkorn + große, ruhige Hell/Dunkel-Flächen (im Raster gedithert)
      let tn = f < 0.2 ? -1 : f > 0.84 ? 1 : 0;
      const tv = v40(cx);
      if ((tv < 0.3 || tv > 0.72) && bayer(cx + 1, cy) < 0.5) tn = tv < 0.3 ? -1 : 1;
      if (ramp === FLOOR.moss && v3(cx) > 0.7 && noise(cx, cy, 79) > 0.5) tn = 1; // Moospolster
      let col = tn < 0 ? tones(ramp)[0] : tn > 0 ? tones(ramp)[1] : ramp[2];
      if (ramp === FLOOR.litter && noise(cx, cy >> 1, 81) > 0.958) col = FLOOR.litter[3]; // Nadeln/Zweiglein
      const sp = noise(cx, cy, 17);
      if (ramp !== FLOOR.grass) {
        if (sp > 0.986) col = mix(col, pick(() => noise(cx, cy, 18), LEAF_COLS), 0.55);
        else if (sp < 0.008) col = mix(col, FLOOR.litter[4], 0.5);
      } else if (sp > 0.992) col = mix(col, C.petal_white[3], 0.5);
      else if (sp > 0.975) col = ramp[3];
      // Weg mit Laub
      const pd = onPathRow ? Math.abs(cy - pyOf[lx]) : Infinity;
      if (pd <= PATH_HW + 1) {
        const edge = pd > PATH_HW - 0.5;
        if (!edge || noise(cx, cy, 19) > 0.45) {
          const pf = noise(cx >> 1, cy, 20);
          col = pf < 0.25 ? FLOOR.path[1] : pf > 0.8 ? FLOOR.path[3] : FLOOR.path[2];
          if (pd <= 1 && noise(cx >> 2, cy, 21) > 0.6) col = mix(col, FLOOR.path[3], 0.5);
          if (noise(cx >> 1, cy >> 1, 82) > 0.972) col = FLOOR.path[4]; // eingetretene Kiesel
          if (pd <= 1.5 && noise(cx >> 2, cy, 83) > 0.86) col = FLOOR.grass[2]; // Grasstreifen in der Mitte
          const lv = noise(cx, cy, 22);
          if (lv > 0.94) col = mix(col, LEAF_COLS[Math.floor(noise(cx, cy, 23) * LEAF_COLS.length)], 0.7);
        } else if (noise(cx, cy, 84) > 0.88) col = FLOOR.grass[3]; // Grasbüschel am Rand
        if (pd === PATH_HW + 1 && cy < pyOf[lx]) col = mix(col, FLOOR.moss[0], 0.25);
      }
      // Bach
      const sdx = cx - sxOf[kOf[lx] - kMin], sd = Math.abs(sdx);
      if (sd <= hw + 2) {
        if (sd <= hw) {
          const depth = 1 - sd / hw;
          let wc = depth > 0.55 ? R.water[1] : R.water[2];
          if (sd >= hw - 0.5) wc = R.water[1];
          const ws = noise(cx, cy >> 1, 24), wl = noise(cx, (cy + (cx >> 2)) >> 2, 25); // Strömungsstreifen (senkrecht)
          if (wl > 0.84 && depth > 0.2) wc = R.water[3];
          if (ws > 0.985) wc = R.water[4];
          if (sdx < 0 && sd > hw - 1.5) wc = WATER_EDGE; // Schattenkante links oben
          col = wc;
        } else col = sd <= hw + 1 ? FLOOR.bank[1] : mix(FLOOR.bank[2], col, 0.4);
      }
      // Sonnenflecken (tags hell, gegradet nachts dunkel)
      if (ramp !== FLOOR.grass && sd > hw + 2) {
        for (const fl of fleckBins[bi]) {
          const dd = ((cx - fl.x) / fl.rx) ** 2 + ((cy - fl.y) / fl.ry) ** 2;
          if (dd < 1) { col = mix(col, [196, 186, 112], dd < 0.45 ? (bayer(cx, cy) < 0.65 ? 0.22 : 0.1) : (bayer(cx, cy) < 0.4 ? 0.12 : 0)); break; }
        }
      }
      const i = (ly * FT + lx) * 4;
      t[i] = col[0]; t[i + 1] = col[1]; t[i + 2] = col[2]; t[i + 3] = 255;
    }
  }
}
const floorLayer = tileLayer(FT, fillFloor, { max: 700 }); // ≈ 11 MB

function paintForest(scene) {
  const { W, H, ox, oy } = scene;
  const b = new Buf(W, H);
  const halos = [], beams = [], fireflies = [];
  const secSet = new Set(scene.sections.map((s) => `${s.c},${s.r}`));
  const c0 = Math.floor(-ox / CW) - 1, c1 = Math.floor((W - ox) / CW) + 1;
  const r0 = Math.floor(-oy / CH) - 1, r1 = Math.floor((H - oy) / CH) + 1;
  const cont = scene.content;

  // Boden: reine Funktion der Inhaltskoordinaten → kachelweise gecacht (floorTile);
  // bei neuem Abschnitt, Filterwechsel oder Resize werden nur neue Kacheln berechnet.
  const bd = b.d;
  floorLayer.blit(b, ox, oy);
  // tiefer Wald außerhalb des Inhalts etwas dunkler
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (x < cont.x0 || x >= cont.x1 || y < cont.y0 || y >= cont.y1) {
        const dd = Math.max(cont.x0 - x, x - cont.x1 + 1, cont.y0 - y, y - cont.y1 + 1);
        const i = (y * W + x) * 4;
        const col = mix([bd[i], bd[i + 1], bd[i + 2]], [14, 20, 16], Math.min(0.32, 0.08 + dd * 0.012));
        bd[i] = col[0]; bd[i + 1] = col[1]; bd[i + 2] = col[2];
      } else x = cont.x1 - 1;
    }

  const W2 = (cx, cy) => [cx + ox, cy + oy];

  // Bodendecker: Grashalme, kleine Farnwedel, Kleeblätter, Moospolster (flach, hinter allem)
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      const rr = rng(`wald:cover:${c}:${r}`);
      const grassy = !!clearingOf(c, r);
      for (let k = 0; k < 46; k++) {
        const cx = c * CW + int(rr, 0, CW - 1), cy = r * CH + int(rr, 0, CH - 1);
        const kind = rr();
        const st = stream(cx, cy);
        if (st.d < st.hw + 3 || pathDist(cx, cy) < PATH_HW + 2) continue;
        const [x, y] = W2(cx, cy);
        if (kind < 0.55) {
          const g = grassy ? FLOOR.grass : FLOOR.moss;
          b.set(x, y, g[3]); b.set(x, y - 1, g[4]);
          b.set(x - 1, y, g[2]); b.set(x - 2, y - 1, g[3]);
          b.set(x + 1, y, g[2]); b.set(x + 2, y - 1, g[3]);
          b.set(x, y + 1, mix(g[1], g[0], 0.4));
        } else if (kind < 0.72) {
          const f = R.fern;
          for (let i = 0; i < 5; i++) { b.set(x - i, y - Math.floor(i / 2), f[i % 2 ? 3 : 2]); b.set(x + i, y - Math.floor(i / 2), f[i % 2 ? 2 : 1]); }
          b.set(x, y - 1, f[3]); b.set(x, y + 1, f[0]);
        } else if (kind < 0.84) {
          const g = C.wa_moos;
          b.set(x, y, g[3]); b.set(x + 1, y, g[2]); b.set(x, y + 1, g[2]); b.set(x + 1, y + 1, g[1]);
          b.set(x + 3, y + 1, g[3]); b.set(x + 4, y + 1, g[2]);
        } else if (kind < 0.92) {
          // Moospolster
          b.ellipse(x, y, 3.2, 1.6, mix(FLOOR.moss[3], C.wa_moos[2], 0.5));
          b.set(x - 1, y - 1, C.wa_moos[3]); b.set(x + 1, y - 1, C.wa_moos[3]);
        } else {
          // Blüten im Moos (Buschwindröschen / Waldveilchen)
          const pc = rr() < 0.6 ? C.petal_white : C.petal_purple;
          b.set(x, y, pc[3]); b.set(x + 1, y, pc[2]); b.set(x, y - 1, pc[4]); b.set(x, y + 1, FLOOR.moss[1]);
        }
      }
    }

  // Einbettung: Trampelplatz an Hütte und Feuer, Laubkreise, Beete (Inseln) unter allen Stellplätzen, Pfützen
  const skip = wetSkip(ox, oy);
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r);
    const hut = d.objs.find((o) => o.kind === 'hut'), fire = d.objs.find((o) => o.kind === 'fire');
    if (fire) {
      const [fx, fy] = [sec.rect.x + fire.x, sec.rect.y + fire.y];
      paintBed(b, fx, fy + 3, { style: PATHSTYLE, rx: 27, ry: 9, blades: 0, seed: 5, skip, shadow: false, mixRim: 0.7 });
      paintStones(b, fx, fy + 2, 22, 6, 7, sec.c * 3 + sec.r, C.stone, FLOOR.moss);
    }
    if (hut) {
      const [hx, hy] = [sec.rect.x + hut.x, sec.rect.y + hut.y];
      paintBed(b, hx - 8, hy + 4, { style: PATHSTYLE, rx: 15, ry: 4.6, blades: 0, seed: 9, skip, shadow: false, mixRim: 0.7 });
      if (fire) {
        // Trittplatten von der Tür zur Feuerstelle
        const [fx, fy] = [sec.rect.x + fire.x, sec.rect.y + fire.y];
        for (let i = 0; i < 6; i++) {
          const u = i / 5, x = Math.round(hx - 9 + (fx - 19 - (hx - 9)) * u + (noise(i, 3, 91) - 0.5) * 3), y = Math.round(hy + 8 + (fy - 1 - (hy + 8)) * u + (noise(i, 4, 91) - 0.5) * 2);
          b.ellipse(x + 1, y + 1, 3.6, 2, [12, 14, 10], 110);
          b.ellipse(x, y, 3.4, 1.9, C.stone[0]);
          b.ellipse(x, y - 0.3, 2.7, 1.3, i % 2 ? C.stone[2] : mix(C.stone[2], FLOOR.moss[3], 0.3));
          b.set(x - 2, y - 1, C.stone[3]); b.set(x - 1, y - 1, C.stone[3]);
        }
      }
    }
  }
  for (const sp of scene.spots) {
    const p = bedPlan(sp, scene);
    if (!p.bed) continue;
    const rnd = rng(`wald:bedseed:${sp.x - ox}:${sp.y - oy}`);
    paintBed(b, sp.x, sp.y, { seed: Math.floor(rnd() * 1e6), skip, ...p.bed });
    if (p.bed.pebbles) paintStones(b, sp.x + 2, sp.y + 1, p.bed.rx - 3, 2, 3, sp.x + sp.y, C.stone, FLOOR.moss);
  }
  for (let r = r0; r <= r1; r++)
    if (hasPath(r))
      for (let c = c0; c <= c1; c++) {
        const rr = rng(`wald:pud:${c}:${r}`);
        if (rr() > 0.55) continue;
        const cx = c * CW + int(rr, 20, CW - 20), cy = pathY(cx, r) + int(rr, -1, 1);
        if (stream(cx, cy).d < stream(cx, cy).hw + 14) continue;
        const [x, y] = W2(cx, cy);
        paintPuddle(b, x, y, 4 + Math.floor(rr() * 3), 1.7, { seed: c * 7 + r, moon: true, rgb: [56, 78, 92] });
      }

  // Ufersteine und Wasserglanz (nachts Mondglitzern)
  {
    const yA = -oy - 2, yB = H - oy + 2;
    for (let k = streamK(-ox); k <= streamK(W - ox); k++)
      for (let cy = yA; cy < yB; cy += 3) {
        const rr = rng(`wald:bank:${k}:${cy}`);
        const sx = streamX(k, cy), hw = streamHW(cy);
        if (rr() < 0.32) {
          const side = rr() < 0.5 ? -1 : 1;
          const [x, y] = W2(sx + side * (hw + 1 + int(rr, -1, 1)), cy);
          const rx = 1.5 + rr() * 2, ry = 1 + rr();
          b.ellipse(x, y, rx + 0.6, ry + 0.6, C.stone[0]);
          b.ellipse(x, y, rx, ry, rr() < 0.4 ? C.stone[2] : mix(C.stone[2], FLOOR.moss[3], 0.4));
          b.set(Math.round(x - rx * 0.5), Math.round(y - ry * 0.5), C.stone[3]);
        }
        if (rr() < 0.08) {
          const [x, y] = W2(sx + int(rr, -hw + 2, hw - 2), cy);
          b.glow(x, y, [150, 180, 210], false);
          b.glow(x + 1, y, [110, 140, 180], false);
        }
      }
  }

  // Trittsteine quer durch den Bach (Reihen ohne Weg/Brücke)
  for (let k = streamK(-ox); k <= streamK(W - ox); k++)
    for (let r = r0; r <= r1; r++) {
      if (hasPath(r)) continue;
      const rr = rng(`wald:cross:${k}:${r}`);
      if (rr() > 0.8) continue;
      const y0 = r * CH + 26 + int(rr, 0, 40), n = 5;
      for (let i = 0; i < n; i++) {
        const yy = y0 + (i % 2 ? 1 : -1) * (rr() < 0.5 ? 1 : 0), sx = streamX(k, yy), hw = streamHW(yy);
        const [x, y] = W2(sx + Math.round(((i - (n - 1) / 2) / ((n - 1) / 2)) * (hw + 3)), yy);
        b.set(x - 4, y, R.water[3]); b.set(x + 4, y + 1, R.water[3]); b.set(x - 3, y + 2, R.water[4]);
        b.ellipse(x + 1, y + 1.4, 3.8, 2.2, R.water[0], 150);
        b.ellipse(x, y, 3.3, 2, C.stone[0]);
        b.ellipse(x, y - 0.3, 2.6, 1.4, i % 2 ? C.stone[2] : C.stone[1]);
        b.set(x - 2, y - 1, C.stone[3]); b.set(x - 1, y - 1, C.stone[4]);
        if (rr() < 0.5) b.set(x + 1, y - 1, C.wa_moos[3]);
      }
    }

  // Brücken
  for (const br of bridgesNear(-ox - 40, W - ox + 40, -oy - 20, H - oy + 20)) paintBridge(b, br, ox, oy);

  // Bäume: Schatten, Wurzeln, Stämme
  const treeList = [];
  for (let r = r0; r <= r1 + 1; r++)
    for (let c = c0; c <= c1; c++)
      for (const t of treesOf(c, r)) treeList.push({ ...t, cx: c * CW + t.x, cbase: r * CH + t.base, c, r });
  treeList.sort((a, z) => a.cbase - z.cbase);
  for (const t of treeList) paintTree(b, t, ox, oy, halos);

  // Unterholz in Zellen ohne Abschnitt (Waldrand)
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      if (secSet.has(`${c},${r}`)) continue;
      const rr = rng(`wald:bush:${c}:${r}`);
      const d = { occ: [], feet: [] };
      for (const t of [...treesOf(c, r)]) d.feet.push({ x0: t.x - t.w, x1: t.x + t.w, y0: t.base - t.h, y1: t.base + 4 });
      for (let k = 0; k < 4; k++) {
        const x = int(rr, 12, CW - 12), y = int(rr, 18, CH - 4);
        const rx = 7 + int(rr, 0, 6), ry = 5 + int(rr, 0, 3);
        const st = stream(c * CW + x, r * CH + y);
        if (st.d < st.hw + rx + 3 || pathDist(c * CW + x, r * CH + y) < PATH_HW + ry + 3) continue;
        if (d.feet.some((f) => overlaps(f, { x0: x - rx, x1: x + rx, y0: y - ry * 2, y1: y }))) continue;
        const [wx, wy] = W2(c * CW + x, r * CH + y);
        paintBush(b, wx, wy, rx, ry, rr);
      }
    }

  // Hütte: Laterne + Fenster leuchten (Hütte steht immer in Zelle 0,0)
  for (const s of scene.sections) {
    const d = cellData(s.c, s.r);
    for (const o of d.objs) {
      const x = s.rect.x + o.x, y = s.rect.y + o.y;
      if (o.kind === 'hut') {
        halos.push({ x: x - 2, y: y - 18, r: 20, rgb: [255, 196, 110], a: 0.4 });
        halos.push({ x: x + 9, y: y - 16, r: 26, rgb: [255, 180, 100], a: 0.22 });
      }
      if (o.kind === 'fire') halos.push({ x, y: y - 6, r: 40, rgb: [255, 140, 60], a: 0.26 });
    }
  }

  // Strahlen: weiche Lichtkegel von links oben (Sonne tags, Mond nachts), Staub darin
  const motes = [];
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      const t = cellType(c, r);
      const rr = rng(`wald:beam:${c}:${r}`);
      const [x, y] = W2(c * CW, r * CH);
      if (t === 'lichtung' || t === 'huette' || rr() < 0.25) {
        const big = t === 'lichtung' || t === 'huette';
        const bx = x + (t === 'lichtung' ? 40 : t === 'huette' ? 56 : int(rr, 20, 90)), w = big ? 14 : 7 + int(rr, 0, 5);
        const top = y - 30, len = (t === 'lichtung' ? 110 : 90), lean = Math.round(len * 0.3);
        beams.push(coneBeam({ x: bx, y: top, len, w0: w, w1: w + 5, lean, rgb: [255, 232, 160], a: big ? 0.24 : 0.13, when: 'day', soft: 3 }));
        beams.push(coneBeam({ x: bx + 4, y: top, len, w0: w - 4, w1: w + 2, lean, rgb: [160, 186, 255], a: big ? 0.17 : 0.1, when: 'night', soft: 3 }));
        if (big) for (let k = 0; k < 7; k++) {
          const u = 0.15 + rr() * 0.75;
          motes.push({ x: Math.round(bx + w / 2 + lean * u + (rr() - 0.5) * w), y: Math.round(top + len * u), p: rr() * 6.28 });
        }
      }
    }
  // Nebel/Dunst: bodennah über dem Bach und zwischen den Stämmen (nachts dichter)
  const mist = [];
  for (let k = streamK(-ox); k <= streamK(W - ox); k++)
    for (let r = r0; r <= r1; r++) {
      const rr = rng(`wald:fog:${k}:${r}`);
      for (let j = 0; j < 2; j++) {
        const cy = r * CH + int(rr, 10, CH - 10), sx = streamX(k, cy);
        const [x, y] = W2(sx, cy);
        mist.push({ x, y: y + 2, rx: 38 + int(rr, 0, 26), ry: 11 + int(rr, 0, 6), rgb: [198, 214, 222], a: 0.09, aNight: 0.3 });
      }
    }
  for (let r = r0; r <= r1; r++)
    for (let c = c0; c <= c1; c++) {
      const rr = rng(`wald:groundmist:${c}:${r}`);
      if (rr() < 0.45) continue;
      const [x, y] = W2(c * CW + int(rr, 10, CW - 10), r * CH + int(rr, 40, CH - 10));
      mist.push({ x, y, rx: 44 + int(rr, 0, 20), ry: 10 + int(rr, 0, 6), rgb: [186, 204, 196], a: 0.06, aNight: 0.17 });
    }

  // Glitzern auf dem Wasser, fallende Blätter, Schornstein- und Feuerrauch
  const glints = [], leaves = [], smoke = [];
  for (let k = streamK(-ox); k <= streamK(W - ox); k++)
    for (let cy = -oy; cy < H - oy; cy += 9) {
      const rr = rng(`wald:glint:${k}:${cy}`);
      if (rr() < 0.62) continue;
      const sx = streamX(k, cy), hw = streamHW(cy);
      const [x, y] = W2(sx + int(rr, -hw + 2, hw - 2), cy);
      if (x > 0 && x < W) glints.push({ x, y, p: rr() * 6.28 });
    }
  const rl = rng(`wald:leaves:${W}:${H}`);
  for (let k = 0; k < Math.min(10, Math.max(4, Math.round((W * H) / 9000))); k++)
    leaves.push({ x: int(rl, 6, W - 6), y: int(rl, 0, Math.max(1, H - 40)), p: rl() * 6.28, h: 28 + int(rl, 0, 20), fall: 24 + int(rl, 0, 14), rgb: pick(rl, LEAF_COLS) });
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r);
    for (const o of d.objs) {
      const x = sec.rect.x + o.x, y = sec.rect.y + o.y;
      if (o.kind === 'hut') smoke.push({ x: x + 13, y: y - 46, p: 0.1, n: 9, h: 34, a: 0.7 });
      if (o.kind === 'fire') smoke.push({ x: x + 1, y: y - 12, p: 0.55, n: 4, h: 22, a: 0.3, rgb: [150, 150, 156] });
    }
  }
  const flicker = [];
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r);
    for (const o of d.objs) if (o.kind === 'fire') flicker.push({ x: sec.rect.x + o.x, y: sec.rect.y + o.y - 6, r: 46, rgb: [255, 150, 70], a: 0.2, p: sec.c * 2 + sec.r });
  }

  // Schmetterlinge auf Lichtung und an der Hütte (tags)
  const critters = [];
  for (const sec of scene.sections) {
    if (sec.type !== 'lichtung' && sec.type !== 'huette') continue;
    const rr = rng(`wald:butter:${sec.c}:${sec.r}`);
    for (let k = 0; k < 2; k++) critters.push({
      x: sec.rect.x + int(rr, 30, CW - 20), y: sec.rect.y + int(rr, 40, CH - 24), p: rr() * 6.28,
      rgb: k ? [255, 232, 140] : [236, 240, 250], rgb2: k ? [230, 170, 70] : [168, 190, 230],
    });
  }

  // Glühwürmchen: am Bach, auf Lichtungen, zwischen den Bäumen, bei der Hütte
  const rf = rng(`wald:ff:${W}:${H}:${ox}:${oy}`);
  const nff = Math.min(22, Math.max(8, Math.round((W * H) / 4200)));
  for (let k = 0; k < nff; k++) {
    let x = int(rf, 8, W - 8), y = int(rf, 12, H - 8);
    if (k % 3 === 0) {
      const s = stream(x - ox, y - oy);
      if (s.sx + ox > 0 && s.sx + ox < W) x = s.sx + ox + int(rf, -16, 16);
    } else if (k % 3 === 1) {
      const sec = scene.sections[k % Math.min(2, scene.sections.length)];
      x = sec.rect.x + int(rf, 8, CW - 8); y = sec.rect.y + int(rf, 36, CH - 6);
    }
    fireflies.push({ x, y, p: rf() * Math.PI * 2 });
  }

  const { canvas, glow } = b.finish();
  const fx = { fireflies, critters, glints, motes, leaves, smoke, flicker, anim: animItems(scene, c0, c1, r0, r1) };
  const edges = [
    { side: 'top', size: 46, rgb: [190, 208, 196], a: 0.3, aNight: 0.2 }, // Dunst im Hintergrund
    { side: 'left', size: 26, rgb: [8, 14, 10], a: 0.34, aNight: 0.18 },
    { side: 'right', size: 26, rgb: [8, 14, 10], a: 0.34, aNight: 0.18 },
    { side: 'bottom', size: 30, rgb: [8, 14, 10], a: 0.38, aNight: 0.2 },
  ];
  return { canvas, glow, halos, beams, mist, edges, fx, outside: [16, 22, 18] };
}

function paintBridge(b, br, ox, oy) {
  const x0 = br.x0 + ox, x1 = br.x1 + ox, y = br.y + oy;
  const P = R.cut, D = R.darkwood;
  // Schatten aufs Wasser
  for (let x = x0 + 1; x <= x1 + 1; x++) b.set(x, y + 5, mix(R.water[0], R.water[1], 0.3));
  // Bohlen (quer), Deck y-4..y+3
  for (let x = x0; x <= x1; x++) {
    const k = (x - x0) % 4;
    for (let j = -4; j <= 3; j++) {
      let col = k === 3 ? D[1] : j === -4 ? D[3] : j === 3 ? D[1] : noise(x, j, 31) > 0.8 ? mix(D[2], D[3], 0.5) : D[2];
      if (k === 0 && j > -4 && j < 3) col = mix(D[2], D[3], 0.6);
      b.set(x, y + j, col);
    }
    b.set(x, y + 4, D[0]);
  }
  // Längsbalken vorn
  b.hline(x0, x1, y + 3, D[1]);
  // Geländer hinten: Pfosten + Handlauf
  const posts = [x0 + 1, Math.round((x0 + x1) / 2), x1 - 1];
  for (const px of posts) {
    for (let j = -12; j <= -5; j++) { b.set(px, y + j, D[3]); b.set(px + 1, y + j, D[1]); }
    b.set(px, y - 13, D[0]); b.set(px + 1, y - 13, D[0]);
  }
  for (let x = x0; x <= x1 + 1; x++) { b.set(x, y - 11, P[2]); b.set(x, y - 10, D[1]); b.set(x, y - 12, D[0]); }
  // Moos und Laub auf der Brücke
  for (let x = x0; x <= x1; x++) if (noise(x, y, 33) > 0.85) b.set(x, y - 4, C.wa_moos[3]);
  for (let k = 0; k < 4; k++) {
    const lx = x0 + 2 + Math.floor(noise(k, y, 34) * (x1 - x0 - 4)), ly = y - 2 + Math.floor(noise(k, y, 35) * 4);
    b.set(lx, ly, LEAF_COLS[k % LEAF_COLS.length]);
  }
}

function paintBush(b, x, y, rx, ry, rr) {
  const ramp = R.crown2;
  const lobes = [[0, -ry, rx, ry], [-rx * 0.55, -ry * 0.7, rx * 0.6, ry * 0.8], [rx * 0.55, -ry * 0.6, rx * 0.6, ry * 0.75]];
  for (const [dx, dy, a, c] of lobes) b.ellipse(x + dx, y + dy, a + 1, c + 1, ramp[0]);
  for (const [dx, dy, a, c] of lobes) b.ellipse(x + dx, y + dy, a, c, ramp[2]);
  for (const [dx, dy, a, c] of lobes) b.ellipse(x + dx - a * 0.25, y + dy - c * 0.35, a * 0.55, c * 0.5, ramp[3]);
  for (let k = 0; k < 6; k++) {
    const px = Math.round(x - rx + rr() * rx * 2), py = Math.round(y - ry * 2 + rr() * ry * 2);
    if (b.get(px, py)) b.set(px, py, rr() < 0.5 ? ramp[4] : ramp[1]);
  }
  for (let xx = Math.round(x - rx); xx <= x + rx; xx++) b.set(xx, Math.round(y + 1), mix(FLOOR.moss[0], FLOOR.moss[1], 0.4));
  if (rr() < 0.35) for (let k = 0; k < 3; k++) {
    const px = Math.round(x - rx * 0.6 + rr() * rx * 1.2), py = Math.round(y - ry * 1.4 + rr() * ry);
    b.set(px, py, C.petal_red[2]); b.set(px, py - 1, C.petal_red[4]);
  }
}

/** Baum (Stamm + Wurzeln) in den Hintergrund. */
function paintTree(b, t, ox, oy, halos) {
  const x = t.cx + ox, base = t.cbase + oy;
  const ramp = t.giant ? R.oldbark : R.bark;
  const hw = t.w / 2;
  const top = base - t.h;
  // Laubkreis und dunkle Erde um den Fuß (Boden um den Baum)
  paintBed(b, x, base + 1, { style: 'leaf', rx: hw + (t.giant ? 22 : 9), ry: t.giant ? 7.5 : 4.6, blades: 0, shadow: false, seed: t.cx * 3 + t.c, mixRim: 0.7, skip: wetSkip(ox, oy) });
  // Schatten rechts unten
  for (let j = 0; j < 4; j++)
    for (let i = -hw; i <= hw + t.w * 1.4; i++) {
      const xx = Math.round(x + i + 2), yy = base + j - 1;
      if (((i - t.w * 0.2) / (hw + t.w * 0.9)) ** 2 + ((j - 1.5) / 2.6) ** 2 > 1) continue;
      const c = b.get(xx, yy);
      if (c) b.set(xx, yy, mix(c, [10, 14, 10], 0.35));
    }
  // Wurzeln
  const rr = rng(`wald:roots:${t.c}:${t.r}:${t.x}`);
  const nRoots = t.giant ? 6 : 3 + int(rr, 0, 1);
  const roots = [];
  for (let k = 0; k < nRoots; k++) {
    const side = k % 2 ? 1 : -1;
    const len = (t.giant ? 14 : 5) + int(rr, 0, t.giant ? 12 : 6);
    const sx = x + side * (hw - 1 - int(rr, 0, Math.max(1, Math.floor(hw / 2))));
    const ex = sx + side * len, ey = base + int(rr, 0, t.giant ? 6 : 3);
    roots.push([sx, base - 3 - int(rr, 0, 3), ex, ey, t.giant ? 5 : 3]);
  }
  for (const [sx, sy, ex, ey, th] of roots) {
    const n = Math.max(Math.abs(ex - sx), Math.abs(ey - sy), 1);
    for (let i = 0; i <= n; i++) {
      const u = i / n, px = Math.round(sx + (ex - sx) * u), py = Math.round(sy + (ey - sy) * u);
      const thick = Math.max(1, Math.round(th * (1 - u * 0.7)));
      for (let j = 0; j < thick; j++) b.set(px, py + j, j === 0 ? ramp[3] : j === thick - 1 ? ramp[1] : ramp[2]);
      b.set(px, py + thick, ramp[0]);
      if (u < 0.6) b.set(px, py - 1, ramp[0]);
    }
  }
  // Stamm
  for (let y = top; y <= base; y++) {
    const flare = Math.max(0, 4 - (base - y)) * (t.giant ? 1.2 : 0.7);
    const xa = Math.round(x - hw - flare), xz = Math.round(x + hw + flare);
    for (let xx = xa; xx <= xz; xx++) {
      const u = (xx - xa) / Math.max(1, xz - xa);
      let col = u < 0.18 ? ramp[3] : u < 0.62 ? ramp[2] : ramp[1];
      const groove = noise(xx, (y + (xx % 3) * 2) >> 2, 41);
      if (groove > 0.78) col = mix(col, ramp[1], 0.7);
      else if (groove < 0.08 && u < 0.6) col = mix(col, ramp[4], 0.35);
      // Moos auf der Wetterseite (links unten)
      if (u < 0.45 && base - y < (t.giant ? 16 : 9) && noise(xx >> 1, y >> 1, 42) > 0.45) col = u < 0.15 ? C.wa_moos[3] : C.wa_moos[2];
      if (xx === xa || xx === xz) col = ramp[0];
      b.set(xx, y, col);
    }
  }
  // Baumhöhle (alter Baum) – die Eule darin ist ein eigenes Teil
  if (t.giant) {
    const hx = x - 3, hy = base - 18;
    b.ellipse(hx, hy - 3, 4.5, 6, ramp[0]);
    b.ellipse(hx, hy - 3, 3.5, 5, [26, 20, 18]);
    for (let i = -3; i <= 3; i++) b.set(hx + i, hy + 2, ramp[3]);
    // Leuchtpilze zwischen den Wurzeln (nachts hell)
    const gl = rng(`wald:gl:${t.c}:${t.r}`);
    for (let k = 0; k < 3; k++) {
      const [sx, sy, ex, ey] = roots[int(gl, 0, roots.length - 1)];
      const u = 0.3 + gl() * 0.5, px = Math.round(sx + (ex - sx) * u), py = Math.round(sy + (ey - sy) * u) - 1;
      for (const [dx, dy, tone] of [[0, 0, 3], [1, 0, 2], [0, -1, 4], [-1, 0, 2]]) b.glow(px + dx, py + dy, C.wa_glow[tone]);
      b.set(px, py + 1, C.cream[2]);
      halos.push({ x: px, y: py, r: 9, rgb: [110, 240, 210], a: 0.3 });
    }
  }
  // Leuchtpilze am Fuß mancher Bäume
  if (!t.giant && rr() < 0.3) {
    const side = rr() < 0.5 ? -1 : 1, px = Math.round(x + side * (hw + 3)), py = base + 1;
    for (const [dx, dy, tone] of [[0, 0, 3], [1, 0, 2], [0, -1, 4], [-1, 0, 2], [3, 1, 3], [3, 0, 4]]) b.glow(px + dx * side, py + dy, C.wa_glow[tone]);
    b.set(px, py + 1, C.cream[2]); b.set(px + 3 * side, py + 2, C.cream[2]);
    halos.push({ x: px, y: py, r: 8, rgb: [110, 240, 210], a: 0.26 });
  }
  // Baumpilze (Zunder-Konsolen) an manchen Stämmen – ragen seitlich heraus
  if (!t.giant && rr() < 0.4) {
    const fy = top + 10 + int(rr, 0, Math.max(1, t.h - 20)), side = rr() < 0.5 ? -1 : 1;
    const ex = side < 0 ? Math.round(x - hw) : Math.round(x + hw);
    const F = C.gh_butternut;
    for (let k = 0; k < (rr() < 0.5 ? 2 : 1); k++) {
      const yy = fy + k * 5, len = 3 - k;
      for (let i = 0; i <= len; i++) {
        const px = ex + side * i;
        b.set(px, yy - 1, i === len ? F[0] : F[4]);
        b.set(px, yy, i === len ? F[0] : F[2]);
        b.set(px, yy + 1, F[0]);
      }
      b.set(ex + side * (len + 1), yy, F[0]);
    }
  }
}
