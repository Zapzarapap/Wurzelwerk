// Blumenwiese – Szene (API und Stilregeln: docs/SZENEN.md, Stilbibel: art/STYLE2.md „Cozy Chunky“).
//
// Eine helle Cottage-Garten-Idylle in Draufsicht (3/4): frische gelbgrüne Wiese mit gezielten
// Grasbüscheln und klaren Blüten, oben ein Horizont mit weichen Hügeln (saubere Flächen, Feldermosaik,
// Heckenreihen). Ein Bach mit Trittsteinen und Brücken, ein geschwungener Weg, Hecken, Trockenmauern
// mit Moos und Zäune mit Kletterrosen teilen die Wiese in Gärten. Bäume (große Büschel-Laubbäume,
// Obstbäume mit Früchten, Herbst-Akzente, Pappeln) rahmen den Ort.
//
// Aufbau: Zellen CW×CH; jede Zelle ist ein eigener „Garten“ (cellType):
//   hof      – Cottage mit Efeu, Blumenkästen, Fingerhut/Rittersporn, Vorgarten-Beet, Trittsteine (Start)
//   teich    – Teich mit Steg, Seerosen, Schilf, Rohrkolben; Enten und Libellen
//   obst     – Obstwiese: zwei Obstbäume mit Früchten, Leiter, Apfelkorb, Schubkarre
//   bienen   – Bienenstöcke (Strohkörbe, Beuten) mit Lavendelbeet; Bienen am Beet
//   picknick – Schaukelbaum, Picknickdecke mit Korb und Teekanne, Vogelhaus
//   blumen   – Blumenfelder als zusammenhängende Farbflächen (Mohn, Kornblume, Margerite …), Bank, Hase
//   feld     – Weizenfeld mit Vogelscheuche und Heuwagen
//   scheune  – rote Scheune mit Heuluke, Heuballen
// Die obere Kante jeder Zelle (ab Reihe 1) trägt eine Hecke, eine Mauer oder einen Rosenzaun (mit Lücken
// für Bach und Tor). Alles ist eine reine Funktion der Zellkoordinaten (c, r) → stabil beim Wachsen.
import { Buf, mix, sprite } from '../scenekit/draw.js';
import { P, BUILD, RUN, RUN_H, SZ, TRUNK_W, treeDims, SHADOW_RGB } from './blumenwiese_art.js';
import { gridSequence, overlaps } from '../scenekit/engine.js';
import { rng, noise, pick, int, vnoise, vrow } from '../scenekit/rng.js';
import { tileLayer, embedPieces, fgSlots } from '../scenekit/ground.js';

// --- Maße ---------------------------------------------------------------------
const CW = 152, CH = 124;
const PAD = { top: 82, left: 34, right: 34, bottom: 22 };
const GRID = { cw: CW, ch: CH, aspect: 1.15, start: [1, 2] };
const BY = 12; // Fußlinie der Hecke/Mauer/Zaun an der Oberkante einer Zelle
const SPOT_Y0 = 32, SPOT_Y1 = CH - 13;

// --- Boden-Töne (flache Flächen, kein Dithering) ------------------------------------------------
const G = { dk: mix(P.wiese[1], P.wiese[2], 0.5), base: P.wiese[2], lt: mix(P.wiese[2], P.wiese[3], 0.45), sun: P.wiese[3], hi: P.wiese[4] };

// --- globale Geometrie (Inhaltskoordinaten) ---------------------------------------------------
const STREAM_BASE = CW + 24, STREAM_EVERY = 4 * CW, STREAM_TOP = -6;
const PATH_Y = 106, PATH_HW = 5;

function streamK(x) { return Math.max(0, Math.round((x - STREAM_BASE) / STREAM_EVERY)); }
function streamX(k, y) {
  return STREAM_BASE + k * STREAM_EVERY + Math.round(13 * Math.sin(y / 46 + 0.6 + k * 2.3) + 5 * Math.sin(y / 19 + 2.1 + k));
}
const streamHW = (y) => 6 + Math.round(1.2 * Math.sin(y / 31));
function stream(x, y) {
  const k = streamK(x), sx = streamX(k, y);
  if (y < STREAM_TOP) return { d: Infinity, dx: Infinity, hw: 0, k, sx };
  return { d: Math.abs(x - sx), dx: x - sx, hw: streamHW(y), k, sx };
}
const hasPath = (r) => ((r % 2) + 2) % 2 === 0;
const rowOf = (y) => Math.floor(y / CH);
function pathY(x, r) { return r * CH + PATH_Y + Math.round(7 * Math.sin(x / 57 + r * 1.3) + 2 * Math.sin(x / 21 + r)); }
function pathDist(x, y) {
  const r = rowOf(y);
  if (y < 0) return Infinity;
  return hasPath(r) ? Math.abs(y - pathY(x, r)) : Infinity;
}
function bridgeAt(k, r) {
  const sx = streamX(k, r * CH + PATH_Y), by = pathY(sx, r);
  let x0 = Infinity, x1 = -Infinity;
  for (let y = by - 6; y <= by + 6; y++) { const c = streamX(k, y), hw = streamHW(y); x0 = Math.min(x0, c - hw); x1 = Math.max(x1, c + hw); }
  const w = Math.round(x1 - x0 + 14), cx = Math.round((x0 + x1) / 2);
  return { x: cx, y: by + 5, w, box: { x0: cx - w / 2 - 1, x1: cx + w / 2 + 1, y0: by - 15, y1: by + 6 }, z: by + 6 };
}
function bridgesNear(x0, x1, y0, y1) {
  const out = [];
  for (let k = streamK(x0); k <= streamK(x1); k++)
    for (let r = Math.max(0, rowOf(y0) - 1); r <= rowOf(y1) + 1; r++) if (hasPath(r)) out.push(bridgeAt(k, r));
  return out;
}

// --- Zelltypen --------------------------------------------------------------------------------
const TYPES = ['teich', 'obst', 'picknick', 'bienen', 'blumen', 'feld', 'scheune'];
export function cellType(c, r) {
  if (c === 0 && r === 0) return 'hof';
  return TYPES[(((2 * c + 3 * r + 1) % 7) + 7) % 7];
}
const flipOf = (c, r) => !(c === 0 && r === 0) && rng(`bw:flip:${c}:${r}`)() < 0.5;

/** Wasser (lokal) in der Nähe? */
const wetAt = (X0, Y0, x, y, m) => { const s = stream(X0 + x, Y0 + y); return s.d <= s.hw + m; };

const treeCache = new Map();
/** Bäume einer Zelle (lokal): {kind, v, x, base, w, h, tw, flip} */
export function treesOf(c, r) {
  const key = `${c},${r}`;
  if (treeCache.has(key)) return treeCache.get(key);
  const type = cellType(c, r), rr = rng(`bw:trees:${c}:${r}`), flip = flipOf(c, r);
  const X0 = c * CW, Y0 = r * CH, out = [];
  const fx = (x) => (flip ? CW - x : x);
  const wet = (x, w, base) => [base - 40, base - 20, base, base + 6].some((y) => wetAt(X0, Y0, x, y, w / 2 + 3));
  const mk = (kind, v, x, base, f = false) => { const { w, h } = treeDims(kind, v); return { kind, v, x, base, w, h, tw: TRUNK_W[kind], flip: f }; };
  const tryAdd = (kind, v, x0, base) => {
    let x = fx(x0);
    const { w } = treeDims(kind, v);
    for (let k = 0; k < 6 && wet(x, w, base); k++) x += x < CW / 2 ? 8 : -8;
    if (wet(x, w, base)) return;
    x = Math.max(Math.ceil(w / 2) - 8, Math.min(CW - Math.ceil(w / 2) + 8, x));
    if (out.some((o) => Math.abs(o.x - x) < (o.w + w) * 0.42)) return;
    out.push(mk(kind, v, x, base, kind !== 'swing' && rr() < 0.5));
  };
  if (type === 'obst') { tryAdd('fruit', (c + 2 * r) % 4, 38, 54); tryAdd('fruit', (c + 2 * r + 1) % 4, 116, 70); }
  else if (type === 'picknick') { const t = mk('swing', 0, fx(44), 62, flip); if (!wet(t.x, 74, 62)) out.push(t); }
  else if (type === 'teich') { if (rr() < 0.75) tryAdd(rr() < 0.5 ? 'poplar' : 'oak', int(rr, 0, 2), 18, 38); }
  else if (type === 'bienen') tryAdd(rr() < 0.6 ? 'fruit' : 'autumn', int(rr, 0, 3), 22, 44);
  else if (type === 'blumen') { const side = rr() < 0.5 ? 0 : 1; if (rr() < 0.7 && cellType(c, r - 1) !== 'hof') tryAdd(rr() < 0.55 ? 'autumn' : 'oak', int(rr, 0, 2), side ? 132 : 20, 40); }
  else if (type === 'feld') { if (rr() < 0.5) tryAdd('poplar', int(rr, 0, 1), 140, 36); }
  treeCache.set(key, out);
  return out;
}

/** Boxen eines Baums (lokal): Laub (verdeckt Pflanzen dahinter), Stamm/Wurzel (nie Pflanzen) */
function treeBoxes(t) {
  const top = t.base - t.h, f = [];
  if (t.kind === 'swing') {
    const d = t.flip ? -1 : 1, hw = 24;
    f.push({ x0: t.x - hw * 0.62, x1: t.x + hw * 0.62, y0: top, y1: top + t.h * 0.36 }, { x0: t.x - hw, x1: t.x + hw, y0: top + t.h * 0.36, y1: top + t.h * 0.7 });
    const sx0 = t.x + d * 26, sx1 = t.x + d * 48;
    f.push({ x0: Math.min(sx0, sx1), x1: Math.max(sx0, sx1), y0: top + t.h * 0.5, y1: t.base - 6 });
  } else if (t.kind === 'poplar') {
    f.push({ x0: t.x - t.w / 2, x1: t.x + t.w / 2, y0: top, y1: t.base - 14 });
  } else {
    const hw = t.w / 2;
    f.push({ x0: t.x - hw * 0.62, x1: t.x + hw * 0.62, y0: top, y1: top + t.h * 0.38 }, { x0: t.x - hw, x1: t.x + hw, y0: top + t.h * 0.38, y1: top + t.h * 0.7 });
  }
  const crownBottom = f[t.kind === 'swing' ? 1 : f.length - 1].y1;
  const col = { x0: t.x - t.tw / 2 - 1, x1: t.x + t.tw / 2 + 1, y0: crownBottom, y1: t.base };
  const root = { x0: t.x - t.tw / 2 - 3, x1: t.x + t.tw / 2 + 3, y0: t.base - 8, y1: t.base + 4 };
  const seat = t.kind === 'swing' ? f[2] : null;
  return { f, col, root, seat };
}

// --- Rand oben: Hecke / Mauer / Rosenzaun ---------------------------------------------------------
const borderCache = new Map();
/** Läufe an der Oberkante der Zelle (lokal): [{kind, x0, len, v}], dazu ein Tor {x} */
export function borderOf(c, r) {
  const key = `${c},${r}`;
  if (borderCache.has(key)) return borderCache.get(key);
  const out = { runs: [], gate: null };
  borderCache.set(key, out);
  if (r <= 0) return out;
  const rr = rng(`bw:border:${c}:${r}`);
  const t = cellType(c, r), above = cellType(c, r - 1);
  let kind;
  if (above === 'hof') kind = 'fence';
  else if (t === 'feld' || above === 'feld') { const roll = rr(); kind = roll < 0.3 ? 'wall' : roll < 0.45 ? 'hedge' : null; }
  else { const roll = rr(); kind = roll < 0.13 ? 'hedge' : roll < 0.3 ? 'fence' : roll < 0.45 ? 'wall' : null; }
  // nie zwei gleiche Läufe direkt übereinander (Balkenwirkung); kürzere, abwechslungsreiche Abschnitte
  if (kind && above !== 'hof' && borderOf(c, r - 1).runs.some((q) => q.kind === kind)) kind = null;
  if (!kind) return out;
  const X0 = c * CW, Y0 = r * CH;
  // freie Abschnitte: ohne Bach, mit einer Lücke (Tor)
  const gx = int(rr, 30, CW - 56), gw = kind === 'fence' ? 26 : 18;
  const blocked = (x) => wetAt(X0, Y0, x, BY, 5) || wetAt(X0, Y0, x, BY - 8, 5) || (x >= gx && x < gx + gw);
  let x0 = null;
  for (let x = 0; x <= CW; x++) {
    const b = x === CW || blocked(x);
    if (!b && x0 === null) x0 = x;
    if (b && x0 !== null) {
      let len = x - x0, st = x0;
      if (len >= 14) {
        const cap = kind === 'hedge' ? 40 : 62;
        if (len > cap) { const nl = int(rr, Math.round(cap * 0.6), cap); st += int(rr, 0, len - nl); len = nl; }
        out.runs.push({ kind, x0: st, len, v: int(rr, 0, 2) });
      }
      x0 = null;
    }
  }
  if (kind === 'fence' && !blocked(gx - 1) && !blocked(gx + gw)) out.gate = { x: gx + Math.round(gw / 2) };
  return out;
}
function borderBoxes(c, r, dy = 0) {
  const b = borderOf(c, r), out = [];
  for (const run of b.runs) out.push({ box: { x0: run.x0 - 1, x1: run.x0 + run.len + 2, y0: BY - RUN_H[run.kind] + 2 + dy, y1: BY + 2 + dy }, z: BY + dy });
  if (b.gate) out.push({ box: { x0: b.gate.x - 13, x1: b.gate.x + 13, y0: BY - 20 + dy, y1: BY + 2 + dy }, z: BY + dy });
  return out;
}

const objBox = (kind, x, y) => {
  const [w, h, ax, ay] = SZ[kind];
  return { x0: x - ax, x1: x - ax + w - 1, y0: y - ay, y1: y - ay + h - 1 };
};

// --- Zellinhalt ---------------------------------------------------------------------------------
const cellCache = new Map();
/**
 * Alles Statische einer Zelle (lokal):
 *  { type, trees, objs, feat, occ, feet, anchors, keep, spots }
 * feat: { pond, field, lav, patches, blanket, soil, stones, yard }
 */
export function cellData(c, r) {
  const key = `${c},${r}`;
  if (cellCache.has(key)) return cellCache.get(key);
  const type = cellType(c, r), X0 = c * CW, Y0 = r * CH;
  const flip = flipOf(c, r), fx = (x) => (flip ? CW - x : x);
  const rr = rng(`bw:objs:${c}:${r}`);
  const trees = treesOf(c, r);
  const below = treesOf(c, r + 1).map((t) => ({ ...t, base: t.base + CH }));
  const occ = [], feet = [], anchors = [], keep = [];
  for (const t of [...trees, ...below]) {
    const b = treeBoxes(t);
    for (const f of b.f) occ.push({ box: f, z: t.base });
    occ.push({ box: b.col, z: t.base }, { box: b.root, z: Infinity });
    feet.push({ x0: t.x - t.tw / 2 - 4, x1: t.x + t.tw / 2 + 4, y0: t.base - 6, y1: t.base + 4 });
    if (b.seat) feet.push({ ...b.seat, y0: b.seat.y1 - 10, y1: b.seat.y1 + 8 });
    if (t.base < CH) anchors.push({ x: t.x, y: t.base + 4, kind: 'tree' });
  }
  for (const o of [...borderBoxes(c, r), ...borderBoxes(c, r + 1, CH)]) { occ.push(o); feet.push(o.box); }
  for (const run of borderOf(c, r).runs) for (let x = run.x0 + 12; x < run.x0 + run.len - 8; x += 34) anchors.push({ x, y: BY + 20, kind: 'fence', run: run.kind });
  for (const b of bridgesNear(X0 - 40, X0 + CW + 40, Y0 - 20, Y0 + CH + 20)) {
    const bx = { x0: b.box.x0 - X0, x1: b.box.x1 - X0, y0: b.box.y0 - Y0, y1: b.box.y1 - Y0 };
    occ.push({ box: bx, z: b.z - Y0 }); feet.push(bx);
  }
  const water = (x, y, m = 2) => wetAt(X0, Y0, x, y, m);
  const onPath = (x, y, m = 1) => pathDist(X0 + x, Y0 + y) <= PATH_HW + m;
  const feat = { patches: [], soil: null, stones: [], pond: null, field: null, lav: null, blanket: null, yard: null };
  /** Fläche (Ellipse) frei von Bach und Weg? */
  const areaFree = (x, y, rx, ry, m = 6) => {
    for (let a = 0; a < 6.28; a += 0.4) {
      const px = x + Math.cos(a) * (rx + m), py = y + Math.sin(a) * (ry + m);
      if (water(px, py, 3) || onPath(px, py, 2)) return false;
    }
    return !water(x, y, rx);
  };
  const featBlocks = []; // Ellipsen/Rechtecke, auf denen keine Pflanze und kein Objekt steht
  const boxFree = (b, z, opts = {}) => {
    if (b.x0 < 2 || b.x1 > CW - 2 || b.y0 < 1 || b.y1 > CH - 2) return false;
    for (const o of occ) if (overlaps(o.box, b) && (o.z === Infinity || o.z > z || overlaps(o.box, { ...b, y0: b.y1 - 4 }))) return false;
    for (const f of feet) if (overlaps(f, b)) return false;
    if (!opts.feat) for (const f of featBlocks) if (overlaps(f, { ...b, y0: b.y1 - 3 })) return false;
    for (let x = b.x0; x <= b.x1; x += 2) {
      if (water(x, b.y1, 2) || water(x, b.y1 - 4, 1)) return false;
      if (opts.path !== false && (onPath(x, b.y1, 1) || onPath(x, b.y1 - 3, 0))) return false;
    }
    return true;
  };
  const objs = [];
  const add = (kind, x, y, v = 0, opts = {}) => {
    const b = objBox(kind, x, y);
    const o = { kind, v, x, y, z: y + (opts.dz || 0), flip: !!opts.flip, box: b };
    objs.push(o);
    occ.push({ box: b, z: o.z });
    feet.push({ x0: b.x0 + 1, x1: b.x1 - 1, y0: b.y0 + (opts.low ? Math.max(2, b.y1 - b.y0 - 6) : 2), y1: b.y1 + 2 });
    anchors.push({ x, y, kind: opts.anchor || 'obj' });
    return o;
  };
  const place = (kind, x, y, v = 0, opts = {}) => {
    const tries = [[0, 0], [8, 0], [-8, 0], [0, 6], [0, -6], [14, 4], [-14, 4], [16, -6], [-16, -6], [22, 0], [-22, 0], [0, 12], [0, -12], [28, 0], [-28, 0], [10, 14], [-10, 14]];
    for (const [dx, dy] of tries) {
      const px = x + dx, py = y + dy;
      if (!boxFree(objBox(kind, px, py), py, opts)) continue;
      return add(kind, px, py, v, opts);
    }
    return null;
  };
  const ell = (e, m = 0) => ({ x0: e.x - e.rx - m, x1: e.x + e.rx + m, y0: e.y - e.ry - m, y1: e.y + e.ry + m });

  if (type === 'hof') {
    add('cottage', 54, 77, 0);
    keep.push({ x0: 8, x1: 100, y0: -14, y1: 50 });
    feat.soil = { x0: 3, x1: 106, y0: 80, y1: 92, door: 54 };
    for (let k = 0; k < 4; k++) feat.stones.push([54 + (k % 2 ? 2 : -2), 82 + k * 6]);
    feet.push({ x0: 47, x1: 61, y0: 78, y1: 104 });
    place('barrel', 112, 74, 1);
    place('lamppost', 108, 92, 0);
  } else if (type === 'teich') {
    let pond = null;
    for (const px of [76, 66, 86, 56, 96, 46, 106]) {
      const p = { x: fx(px), y: 60, rx: 40, ry: 21 };
      if (areaFree(p.x, p.y, p.rx, p.ry, 8)) { pond = p; break; }
    }
    if (!pond) { const p = { x: fx(70), y: 58, rx: 26, ry: 15 }; if (areaFree(p.x, p.y, p.rx, p.ry, 6)) pond = p; }
    if (pond) {
      feat.pond = pond;
      featBlocks.push(ell(pond, 4));
      feet.push(ell(pond, 2));
      const jx = Math.round(pond.x + (flip ? -1 : 1) * pond.rx * 0.38), jy = Math.round(pond.y + pond.ry * 0.86);
      add('jetty', jx, jy + 2, 18, { low: true });
      objs[objs.length - 1].box = { x0: jx - 8, x1: jx + 8, y0: jy - 20, y1: jy + 4 };
      for (const [a, kind] of [[3.5, 'cattail'], [2.4, 'reeds'], [0.15, 'reeds'], [5.6, 'cattail'], [1.2, 'rock']]) {
        const x = Math.round(pond.x + Math.cos(a) * (pond.rx + 4)), y = Math.round(pond.y + Math.sin(a) * (pond.ry + 4)) + 2;
        const b = objBox(kind, x, y);
        if (b.x0 < 2 || b.x1 > CW - 2 || b.y0 < 1 || b.y1 > CH - 2 || water(x, y, 2) || onPath(x, y, 2)) continue;
        if (occ.some((o) => overlaps(o.box, b) && o.z > y)) continue;
        add(kind, x, y, int(rr, 0, 2), { low: true, dz: kind === 'rock' ? 0 : -0.2 });
      }
    }
    place('bench', fx(rr() < 0.5 ? 34 : 120), 104, 0);
  } else if (type === 'obst') {
    const [t1, t2] = trees;
    if (t1) add('ladder', t1.x + (t1.flip ? -11 : 11), t1.base + 3, 0, { dz: 0.5 });
    if (t2) place('applebasket', t2.x + (t2.x > CW / 2 ? -20 : 20), t2.base + 6, t2.v);
    place('barrow', fx(78), 88, 1);
    feat.patches.push({ x: fx(80), y: 42, rx: 18, ry: 7, kind: 'margerite' });
  } else if (type === 'bienen') {
    let lav = null;
    for (const px of [78, 70, 86, 62, 94]) { const l = { x: fx(px), y: 78, rx: 34, ry: 10 }; if (areaFree(l.x, l.y, l.rx, l.ry, 4)) { lav = l; break; } }
    if (lav) { feat.lav = lav; featBlocks.push(ell(lav, 2)); feet.push(ell(lav, 1)); }
    place('hives', fx(72), 50, 0);
    place('hivebox', fx(118), 52, 0);
    place('hivebox', fx(134), 58, 1);
    place('watercan', fx(40), 60, 0);
  } else if (type === 'picknick') {
    const sw = trees[0];
    let bl = null;
    for (const [px, py] of [[104, 76], [96, 82], [110, 70], [40, 86], [88, 64]]) {
      const b = { x: fx(px) - 16, y: py - 8, w: 32, h: 16 };
      const e = { x: b.x + 16, y: b.y + 8, rx: 16, ry: 8 };
      if (!areaFree(e.x, e.y, e.rx, e.ry, 3)) continue;
      const bb = { x0: b.x - 2, x1: b.x + b.w + 2, y0: b.y - 2, y1: b.y + b.h + 2 };
      if (feet.some((f) => overlaps(f, bb)) || occ.some((o) => o.z > b.y && overlaps(o.box, bb))) continue;
      bl = b; break;
    }
    if (bl) {
      feat.blanket = bl;
      featBlocks.push({ x0: bl.x - 3, x1: bl.x + bl.w + 3, y0: bl.y - 2, y1: bl.y + bl.h + 3 });
      feet.push({ x0: bl.x - 2, x1: bl.x + bl.w + 2, y0: bl.y - 2, y1: bl.y + bl.h + 2 });
      add('picnic', bl.x + 16, bl.y + 11, 0, { low: true });
      keep.push({ x0: bl.x + 2, x1: bl.x + bl.w - 2, y0: bl.y, y1: bl.y + bl.h - 1 }); // Decke bleibt sichtbar
    }
    place('birdhouse', fx(136), 46, 0);
    if (sw) anchors.push({ x: sw.x, y: sw.base + 8, kind: 'tree' });
    feat.patches.push({ x: fx(34), y: 94, rx: 16, ry: 6, kind: 'cosmos' });
  } else if (type === 'blumen') {
    const kinds = ['mohn', 'kornblume', 'margerite', 'butterblume', 'cosmos', 'lavendel'];
    const k0 = int(rr, 0, kinds.length - 1);
    const cand = [[46, 50, 30, 11], [112, 70, 26, 10], [56, 92, 24, 8], [118, 40, 20, 7], [30, 84, 18, 7]];
    let n = 0;
    for (const [px, py, rx, ry] of cand) {
      if (n >= 3) break;
      const p = { x: fx(px), y: py, rx, ry, kind: kinds[(k0 + n * 2) % kinds.length] };
      if (!areaFree(p.x, p.y, p.rx, p.ry, 3)) continue;
      if (featBlocks.some((f) => overlaps(f, ell(p, 3)))) continue;
      if (occ.some((o) => o.z === Infinity && overlaps(o.box, ell(p, 2)))) continue;
      feat.patches.push(p); featBlocks.push(ell(p, 2)); n++;
    }
    place('bench', fx(108), 96, 1);
    place('sign', fx(24), 54, 0);
  } else if (type === 'feld') {
    // Feld auf der Seite ohne Bach
    let x0 = flip ? 46 : 12, x1 = flip ? CW - 12 : CW - 46;
    for (let x = 0; x <= CW; x += 2) if (water(x, 50, 8) || water(x, 30, 8) || water(x, 70, 8)) { if (x < CW / 2) x0 = Math.max(x0, x + 2); else x1 = Math.min(x1, x - 2); }
    if (x1 - x0 > 50) {
      feat.field = { x0, x1, y0: 28, y1: 66 };
      featBlocks.push({ x0: x0 - 2, x1: x1 + 2, y0: 20, y1: 69 });
      const sx = Math.round(x0 + (x1 - x0) * (flip ? 0.3 : 0.62));
      add('scarecrow', sx, 54, 0, { low: true });
    }
    place('cart', fx(118), 100, 0, { feat: true });
    place('bale', fx(30), 96, 0, { feat: true });
  } else if (type === 'scheune') {
    let bx = fx(62);
    for (let k = 0; k < 6 && !boxFree(objBox('barn', bx, 88), 88); k++) bx += flip ? -6 : 6;
    if (boxFree(objBox('barn', bx, 88), 88)) { add('barn', bx, 88, 0); keep.push({ x0: bx - 40, x1: bx + 40, y0: 4, y1: 60 }); feat.yard = { x: bx, y: 92, rx: 22, ry: 4 }; }
    place('bales', fx(130), 70, 0);
    place('barrow', fx(126), 104, 0);
  }
  // Zusätzliches Blumenfeld in Teich-, Feld- und Scheunengärten (Farbfläche, Falter)
  if (['teich', 'feld', 'scheune', 'bienen'].includes(type)) {
    const kinds = ['mohn', 'kornblume', 'margerite', 'butterblume', 'cosmos'];
    for (const [px, py] of [[124, 100], [30, 100], [128, 36], [26, 40], [76, 100]]) {
      const p = { x: fx(px), y: py, rx: 16 + int(rr, 0, 4), ry: 6, kind: kinds[int(rr, 0, kinds.length - 1)] };
      const e = ell(p, 3);
      if (e.x0 < 2 || e.x1 > CW - 2 || !areaFree(p.x, p.y, p.rx, p.ry, 3)) continue;
      if (featBlocks.some((f) => overlaps(f, e)) || feet.some((f) => overlaps(f, e)) || occ.some((o) => o.z > p.y - 10 && overlaps(o.box, e))) continue;
      feat.patches.push(p); featBlocks.push(ell(p, 2));
      break;
    }
  }
  // Trittstein im Bach (Pflanze darf darauf wachsen)
  const raised = [];
  for (let k = 0; k < 4; k++) {
    const y = int(rr, 40, CH - 18);
    const sx = streamX(streamK(X0 + 64), Y0 + y) - X0;
    if (sx < 18 || sx > CW - 18 || pathDist(X0 + sx, Y0 + y) < 24) continue;
    if (!boxFree(objBox('wetstone', sx, y), y, { path: true }) && false) continue;
    const b = objBox('wetstone', sx, y);
    if (occ.some((o) => overlaps(o.box, b)) || feet.some((f) => overlaps(f, b))) continue;
    const st = add('wetstone', sx, y, 0, { low: true });
    raised.push({ x: st.x, y: st.y - 3, z: st.y + 0.5, kind: 'stone', ground: 'stone' });
    break;
  }
  // Ufer als Anker
  for (let y = 30; y < CH; y += 14) {
    const sx = streamX(streamK(X0 + 64), Y0 + y) - X0, hw = streamHW(Y0 + y);
    for (const ex of [sx - hw - 9, sx + hw + 9]) if (ex > 0 && ex < CW) anchors.push({ x: ex, y, kind: 'bank' });
  }
  if (feat.pond) for (let a = 0; a < 6.28; a += 0.7) anchors.push({ x: feat.pond.x + Math.cos(a) * (feat.pond.rx + 10), y: feat.pond.y + Math.sin(a) * (feat.pond.ry + 10), kind: 'pond' });
  for (const p of feat.patches) anchors.push({ x: p.x, y: p.y + p.ry + 10, kind: 'patch' });
  if (feat.lav) anchors.push({ x: feat.lav.x - feat.lav.rx, y: feat.lav.y + 6, kind: 'bed' }, { x: feat.lav.x + feat.lav.rx, y: feat.lav.y + 6, kind: 'bed' });
  if (feat.field) anchors.push({ x: (feat.field.x0 + feat.field.x1) / 2, y: feat.field.y1 + 12, kind: 'field' });
  const d = { type, flip, trees, objs, feat, occ, feet, anchors, keep, featBlocks, X0, Y0 };
  d.spots = makeSpots(c, r, d, raised, water, onPath);
  cellCache.set(key, d);
  return d;
}

const TARGET = { hof: 8, teich: 9, obst: 10, bienen: 10, picknick: 10, blumen: 10, feld: 9, scheune: 9 };
const plantBoxAt = (x, y) => ({ x0: x - 13, x1: x + 13, y0: y - 29, y1: y + 1 });

function makeSpots(c, r, d, raised, water, onPath) {
  const rr = rng(`bw:spots:${c}:${r}`);
  const spots = [];
  const clash = (x, y) => spots.some((p) => Math.abs(p.x - x) <= 17 && Math.abs(p.y - y) <= 22);
  const visible = (x, y, z) => {
    const pb = plantBoxAt(x, y);
    for (const o of d.occ) if (o.z > z && overlaps(o.box, pb)) return false;
    return !d.keep.some((k) => overlaps(k, pb));
  };
  const inside = (x, y) => x >= 15 && x <= CW - 15 && y >= SPOT_Y0 && y <= SPOT_Y1;
  for (const s of raised) if (inside(s.x, s.y) && !clash(s.x, s.y) && visible(s.x, s.y, s.z)) spots.push({ ...s });
  const groundOk = (x, y) => {
    if (!inside(x, y) || clash(x, y)) return false;
    if (water(x, y, 5) || onPath(x, y, 2)) return false;
    const fb = { x0: x - 5, x1: x + 5, y0: y - 2, y1: y + 1 };
    if (d.feet.some((f) => overlaps(f, fb))) return false;
    if (d.featBlocks.some((f) => overlaps(f, fb))) return false;
    if (d.occ.some((o) => o.z === Infinity && overlaps(o.box, plantBoxAt(x, y)))) return false;
    return visible(x, y, y);
  };
  // Vorgarten des Cottage: feste Beetplätze vor dem Haus
  if (d.feat.soil) for (const x of [15, 33, 80, 98]) if (groundOk(x, 88)) spots.push({ x, y: 88, kind: 'bed', ground: 'soil' });
  const target = TARGET[d.type];
  for (let k = 0; k < target * 2 && spots.length < target; k++) {
    let best = null, bs = -Infinity;
    for (let t = 0; t < 56; t++) {
      const x = int(rr, 15, CW - 15), y = int(rr, SPOT_Y0, SPOT_Y1);
      const jit = rr();
      if (!groundOk(x, y)) continue;
      let dm = 46;
      for (const p of spots) dm = Math.min(dm, Math.hypot(p.x - x, (p.y - y) * 1.2));
      let da = 60;
      for (const a of d.anchors) da = Math.min(da, Math.hypot(a.x - x, a.y - y));
      const pd = pathDist(d.X0 + x, d.Y0 + y);
      const sc = dm - 0.4 * da + (pd < 14 ? 6 : 0) + jit * 8;
      if (sc > bs) { bs = sc; best = { x, y }; }
    }
    if (!best) break;
    const { x, y } = best;
    let near = null, nd = 1e9;
    for (const a of d.anchors) { const dd = Math.hypot(a.x - x, a.y - y); if (dd < nd) { nd = dd; near = a; } }
    const s = stream(d.X0 + x, d.Y0 + y);
    let kind = 'meadow';
    if (s.d < s.hw + 16) kind = 'bank';
    else if (near && near.kind === 'pond' && nd < 22) kind = 'bank';
    else if (near && near.kind === 'bed' && nd < 30) kind = 'bed';
    else if (near && near.kind === 'field' && nd < 60 && d.feat.field && y < d.feat.field.y1 + 22) kind = 'field';
    else if (near && near.kind === 'fence' && nd < 24) kind = 'fence';
    else if (pathDist(d.X0 + x, d.Y0 + y) < 14) kind = 'path';
    else if (d.feat.soil && y > 80 && y < 96) kind = 'bed';
    spots.push({ x, y, kind, ground: kind === 'bed' ? 'soil' : kind === 'bank' ? 'bank' : 'grass' });
  }
  return spots;
}

let seq = [];
const cellOf = (i) => {
  if (i >= seq.length) seq = gridSequence(Math.max(i + 1, seq.length * 2, 16), GRID);
  return seq[i];
};

// --- Deko (rein) ---------------------------------------------------------------------------------
const FREE = {
  meadow: [0.75, ['daisies', 'flowers', 'tuft', 'clover', 'flowers', 'molehill', 'daisies', 'snail']],
  bank: [0.7, ['pebbles', 'frog', 'tuft', 'reeds']],
  bed: [0.75, ['watercan', 'tuft', 'flowers', 'snail']],
  field: [0.6, ['tuft', 'flowers', 'daisies']],
  fence: [0.7, ['flowers', 'rosebush', 'tuft', 'daisies']],
  path: [0.55, ['pebbles', 'tuft', 'daisies']],
  stone: [0.5, ['frog']],
};
const dbox = (name, x, y, pad = 1) => {
  const [w, h] = SZ[name] || [10, 10];
  return { x0: x - w / 2 - pad, x1: x + w / 2 + pad, y0: y - h - pad, y1: y + pad };
};

function decorate(s, out) {
  const d = cellData(s.c, s.r);
  const X = s.rect.x, Y = s.rect.y;
  for (const o of d.objs) out.push({ kind: o.kind, v: o.v, x: X + o.x, y: Y + o.y, z: Y + o.z, flip: o.flip });
  let critter = false;
  s.spots.forEach((sp) => {
    const r2 = rng(`bw:free:${sp.key}`);
    const [p, list] = FREE[sp.kind] || FREE.meadow;
    if (r2() > p) return;
    let name = pick(r2, list);
    if (name === 'hedgehog' || name === 'snail' || name === 'frog') { if (critter) name = 'tuft'; critter = true; }
    if (d.type === 'obst' && sp.kind === 'meadow' && r2() < 0.5) name = 'apples';
    if (d.type === 'hof' && sp.kind === 'meadow' && !critter) { name = 'cat'; critter = true; }
    out.push({ kind: name, v: Math.floor(r2() * 4), x: sp.x, y: sp.y, z: sp.z, flip: r2() < 0.5, spot: sp.key, yield: true, box: dbox(name, sp.x, sp.y) });
  });
  // lose Deko: Gräser, Blumen, Klee, Kiesel – weicht Pflanzen
  const rr = rng(`bw:deco:${s.c}:${s.r}`);
  const placed = [];
  const spotBoxes = s.spots.map((sp) => ({ x0: sp.lx - 12, x1: sp.lx + 12, y0: sp.ly - 18, y1: sp.ly + 4 }));
  const tryDeco = (name, x, y, v = int(rr, 0, 3)) => {
    const b = dbox(name, x, y, 2);
    if (b.x0 < 1 || b.x1 > CW - 1 || b.y0 < 0) return false;
    if (d.occ.some((o) => overlaps(o.box, b))) return false;
    if (d.feet.some((f) => overlaps(f, b))) return false;
    if (d.featBlocks.some((f) => overlaps(f, b))) return false;
    if (spotBoxes.some((sb) => overlaps(sb, b))) return false;
    if (placed.some((q) => overlaps(q, b))) return false;
    placed.push(b);
    out.push({ kind: name, v, x: X + x, y: Y + y, z: Y + y - 0.3, flip: rr() < 0.5, yield: true, box: { x0: X + b.x0, x1: X + b.x1, y0: Y + b.y0, y1: Y + b.y1 } });
    return true;
  };
  // Uferbewuchs am Bach
  for (let y = 14; y < CH - 2; y += 9) {
    const sy = d.Y0 + y, sx = streamX(streamK(d.X0 + 64), sy) - d.X0, hw = streamHW(sy);
    for (const side of [-1, 1]) {
      const roll = rr(), off = hw + 3 + int(rr, 0, 6), x = sx + side * off;
      if (roll > 0.5 || x < 8 || x > CW - 8 || pathDist(d.X0 + x, sy) <= PATH_HW + 2) continue;
      tryDeco(roll < 0.2 ? 'reeds' : roll < 0.35 ? 'cattail' : 'pebbles', x, y);
    }
  }
  const n = 12;
  for (let k = 0, got = 0; k < n * 3 && got < n; k++) {
    const x = int(rr, 6, CW - 6), y = int(rr, 18, CH - 2), roll = rr();
    const st = stream(d.X0 + x, d.Y0 + y), pd = pathDist(d.X0 + x, d.Y0 + y);
    if (st.d <= st.hw + 2) continue;
    let name;
    if (st.d < st.hw + 9) name = roll < 0.5 ? 'pebbles' : 'tuft';
    else if (pd <= PATH_HW + 1) name = roll < 0.6 ? 'pebbles' : 'daisies';
    else name = pick(rr, ['tuft', 'daisies', 'flowers', 'clover', 'tuft', 'flowers', 'daisies', 'pebbles']);
    if (tryDeco(name, x, y)) got++;
  }
}

// --- Rahmen: Bäume links/rechts --------------------------------------------------------------------
function frameTrees(C, R, vx0, vx1, vy0, vy1) {
  const out = [];
  const x0 = -PAD.left, x1 = C * CW + PAD.right;
  // Mischung: viele niedrige Büsche, dazwischen einzelne Bäume (kleine Obstbäume häufiger als Eichen)
  const pickPiece = (rnd, outer) => {
    const roll = rnd();
    if (roll < 0.2) return ['bigbush', int(rnd, 0, 1)];
    if (roll < 0.36) return ['bush', int(rnd, 0, 3)];
    if (roll < 0.44) return ['rosebush', int(rnd, 0, 2)];
    if (roll < 0.62) return ['fruit', int(rnd, 0, 3)];
    if (roll < 0.74) return outer ? ['oak', int(rnd, 0, 2)] : ['poplar', int(rnd, 0, 1)];
    if (roll < 0.86) return ['autumn', int(rnd, 0, 1)];
    return ['poplar', int(rnd, 0, 1)];
  };
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const xc = side < 0 ? x0 - 2 - j * 40 : x1 + 2 + j * 40;
      if (xc < vx0 - 50 || xc > vx1 + 50) continue;
      const rnd = rng(`bw:frame2:${side}:${j}:${side < 0 ? 0 : C}`);
      for (let y = -20 + j * 26; y < R * CH + PAD.bottom + 110; y += 46 + int(rnd, 0, 26)) {
        const [kind, v] = pickPiece(rnd, j > 0);
        const jx = int(rnd, -6, 6), base = y + int(rnd, -6, 6), fl = rnd() < 0.5, gap = rnd();
        // Lücken mit Blick auf Wiese und Hügel: innere Reihe oft leer, äußere Reihe seltener
        // linker Rand bei großem Garten etwas dichter; bei kleinem Garten auf breitem Bildschirm sparsamer
        const gp = (j === 0 ? 0.3 : j === 1 ? 0.2 : 0.08) + (side < 0 && C >= 4 ? -0.12 : 0) + (C <= 2 && vx1 - vx0 > x1 - x0 + 80 ? 0.16 : 0);
        if (gap < Math.max(0, gp)) continue;
        // die innere Reihe nimmt nur Büsche und kleine Bäume (hoher Baum erst weiter außen)
        if (j === 0 && (kind === 'oak' || kind === 'autumn' || kind === 'poplar') && rnd() < 0.6) continue;
        if (base < vy0 - 10 || base - 110 > vy1) continue;
        out.push({ kind, v, x: xc + jx, y: base, flip: fl });
      }
    }
  }
  return out;
}

const gridDims = (scene) => {
  let C = 1, R = 1;
  for (const s of scene.sections) { C = Math.max(C, s.c + 1); R = Math.max(R, s.r + 1); }
  return { C, R };
};

// --- Modul ---------------------------------------------------------------------------------------
export default {
  id: 'blumenwiese',
  // Einbettung: der neue Wiesen-Fuß (meadow_ground, Rampe bw_grass) ist flach und im selben Grünton
  // wie die Wiese – er bleibt stehen (kein footBlend: bw_grass ist keine App-Rampe). Dazu Betten im
  // Hintergrund, Fuß-Büschel davor und ein Kontaktschatten.
  shadow: { dx: 2, dy: 0, a: 0.3, a2: 0.15, rgb: '91,84,112', min: 4, max: 10, grow: 2 },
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
    const { ox, oy, W, H } = scene;
    const { C, R } = gridDims(scene);
    for (const s of scene.sections) decorate(s, out);
    for (let r = 0; r <= R; r++)
      for (let c = 0; c < C; c++) {
        for (const t of treesOf(c, r)) {
          const x = c * CW + t.x + ox, y = r * CH + t.base + oy;
          if (x + t.w < -2 || x - t.w > W + 2 || y - t.h > H + 2 || y < -2) continue;
          out.push({ kind: t.kind, v: t.v, x, y, z: y, flip: t.flip });
        }
        const b = borderOf(c, r), X = c * CW + ox, Y = r * CH + oy;
        for (const run of b.runs) out.push({ kind: run.kind, len: run.len, v: run.v, x: X + run.x0, y: Y + BY, z: Y + BY, flip: false });
        if (b.gate) out.push({ kind: 'gate', v: 0, x: X + b.gate.x, y: Y + BY, z: Y + BY, flip: false });
        // Objekte der Reihe unter dem Ort (ragen als Rahmen ins Bild): nur große, ohne Spots
        if (r === R) for (const o of cellData(c, r).objs) if (['barn', 'bales', 'hives', 'cart'].includes(o.kind)) out.push({ kind: o.kind, v: o.v, x: X + o.x, y: Y + o.y, z: Y + o.z, flip: o.flip });
      }
    for (const t of frameTrees(C, R, -ox, W - ox, -oy, H - oy)) {
      const x = t.x + ox, y = t.y + oy, d = treeDims(t.kind, t.v);
      if (x + d.w / 2 < -2 || x - d.w / 2 > W + 2 || y - d.h > H + 2 || y < -2) continue;
      out.push({ kind: t.kind, v: t.v, x, y, z: y - 0.01, flip: t.flip });
    }
    for (const b of bridgesNear(-ox - 40, W - ox + 40, -oy - 20, H - oy + 20)) out.push({ kind: 'bridge', v: b.w, x: b.x + ox, y: b.y + oy, z: b.z + oy, flip: false });
    for (const p of embedPieces(scene, (sp) => bedPlan(sp, scene))) out.push({ ...p, kind: p.prop, prop: undefined });
    return out;
  },

  front(scene) {
    const out = [];
    const rf = rng('bw:fg');
    const { W } = scene;
    const n = Math.max(3, Math.round(W / 64));
    for (const sl of fgSlots(scene, rf, { sides: ['bottom'], n, w: 34, h: 26, gap: 30, depth: 0.7 }))
      out.push({ kind: pick(rf, ['fggrass', 'fgflower', 'fggrass', 'fgbush']), v: int(rf, 0, 3), x: sl.x, y: sl.y, z: 1, flip: rf() < 0.5 });
    return out;
  },

  sprite(p) {
    if (RUN[p.kind]) return sprite(`bw3|${p.kind}|${p.len}|${p.v || 0}`, () => RUN[p.kind](p.len, p.v || 0));
    const k = p.kind === 'bridge' || p.kind === 'jetty' ? `${p.kind}|${p.v}` : `${p.kind}|${p.v || 0}`;
    const b = BUILD[p.kind];
    return b ? sprite(`bw3|${k}`, () => b(p.v || 0)) : null;
  },

  paint(scene) {
    return paintMeadow(scene);
  },
};

// --- Einbettung ----------------------------------------------------------------------------------
function bedPlan(sp, scene) {
  const rnd = rng(`bw:plan:${sp.x - scene.ox}:${sp.y - scene.oy}`);
  const v = () => Math.floor(rnd() * 6);
  if (sp.kind === 'stone') return { bed: null, feet: [{ prop: 'foot_stone', v: v() }] };
  const rx = 10 + Math.round(rnd() * 3), ry = 4 + rnd() * 0.8;
  switch (sp.kind) {
    case 'bed': return { bed: { style: 'soil', rx, ry }, feet: [{ prop: 'foot_soil', v: v() }, { prop: rnd() < 0.5 ? 'foot_grass' : 'foot_clover', v: v() }] };
    case 'bank': return { bed: { style: 'bank', rx, ry, pebbles: true }, feet: [{ prop: 'foot_grass', v: v() }, { prop: 'foot_stone', v: v() }] };
    case 'field': return { bed: { style: 'straw', rx, ry }, feet: [{ prop: 'foot_straw', v: v() }, { prop: 'foot_flower', v: v() }] };
    case 'path': return { bed: { style: 'grass', rx: rx - 2, ry: ry - 0.5 }, feet: [{ prop: 'foot_grass', v: v() }, { prop: 'foot_stone', v: v() }] };
    case 'fence': return { bed: { style: 'grass', rx, ry }, feet: [{ prop: 'foot_flower', v: v() }, { prop: 'foot_grass', v: v() }] };
    default: return { bed: { style: 'grass', rx, ry }, feet: [{ prop: 'foot_grass', v: v() }, { prop: rnd() < 0.55 ? 'foot_flower' : 'foot_clover', v: v() }] };
  }
}

const BED = {
  grass: { fill: G.lt, lit: G.sun, rim: G.hi, dark: G.dk },
  soil: { fill: P.weg[1], lit: P.weg[2], rim: P.weg[3], dark: P.weg[0] },
  bank: { fill: mix(P.moos[1], P.moos[2], 0.5), lit: P.moos[2], rim: P.moos[3], dark: P.moos[1] },
  straw: { fill: P.weizen[2], lit: P.weizen[3], rim: P.weizen[4], dark: P.weizen[1] },
};

/** Flaches Bett unter einer Pflanze: sauberer Rand, Licht oben links, Kontaktschatten rechts unten. */
function paintBed(b, x, y, o) {
  const st = BED[o.style] || BED.grass, rx = o.rx, ry = o.ry, seed = o.seed, cy = y - 1;
  const inside = (px, py) => Math.hypot((px + 0.5 - x) / rx, (py + 0.5 - cy) / ry) + (vnoise(px, py, 5, seed) - 0.5) * 0.3 < 1;
  for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry + 3); py++)
    for (let px = Math.floor(x - rx); px <= Math.ceil(x + rx + 4); px++) {
      if (o.skip && o.skip(px, py)) continue;
      if (Math.hypot((px - 1.5 - x) / (rx + 2), (py - 1 - cy) / (ry + 1.6)) < 1) b.mixAt(px, py, SHADOW_RGB, 0.3);
    }
  for (let py = Math.floor(cy - ry - 2); py <= Math.ceil(cy + ry + 2); py++)
    for (let px = Math.floor(x - rx - 2); px <= Math.ceil(x + rx + 2); px++) {
      if ((o.skip && o.skip(px, py)) || !inside(px, py)) continue;
      let col = st.fill;
      const up = !inside(px - 1, py - 1) || !inside(px, py - 1), dn = !inside(px + 1, py + 1) || !inside(px, py + 1);
      if (up && !dn) col = st.rim;
      else if (dn && !up) col = st.dark;
      else if (vnoise(px, py, 7, seed + 3) > 0.7) col = st.lit;
      b.set(px, py, col);
    }
  const rr = rng(`bwbed:${seed}:${x}:${y}`);
  if (o.style === 'soil') for (let k = 0; k < 3; k++) { const bx = Math.round(x - rx * 0.6 + rr() * rx * 1.2), by = Math.round(cy - 1 + rr() * 2); if (inside(bx, by)) { b.set(bx, by, P.weg[0]); b.set(bx + 1, by, P.weg[2]); } }
  else for (let k = 0; k < 2; k++) {
    const bx = Math.round(x - rx * 0.6 + rr() * rx * 1.2), by = Math.round(cy + 1 + rr() * 1.4);
    if (o.skip && o.skip(bx, by)) continue;
    b.set(bx, by, P.wiese[1]); b.set(bx, by - 1, P.wiese[3]); b.set(bx + 1, by - 2, P.wiese[4]);
  }
}
const wetSkip = (ox, oy) => (px, py) => {
  const cx = px - ox, cy = py - oy, st = stream(cx, cy);
  return st.d <= st.hw + 2 || pathDist(cx, cy) <= PATH_HW;
};

const S = (kind, v = 0) => sprite(`bw3|${kind}|${v}`, () => BUILD[kind](v));

// --- Boden (kachelweise gecacht, rein in den Inhaltskoordinaten) ------------------------------------
const FT = 64, GRID_F = 18;
const hash2 = (x, y, s) => noise(x, y, s);

// Horizont (Inhaltskoordinaten y < 0): ferne Hügel, mittlere Hügel mit Feldermosaik, Wiese
const yFar = (x) => -66 + Math.round(8 * Math.sin(x / 83 + 1) + 4 * Math.sin(x / 31 + 2));
const yMid = (x) => -44 + Math.round(6 * Math.sin(x / 61) + 3 * Math.sin(x / 23 + 1));
const yNear = (x) => -22 + Math.round(4 * Math.sin(x / 47 + 2) + 2 * Math.sin(x / 17));
const FIELD_COLS = [P.huegel2[3], P.weizen[3], P.huegel2[2], P.wiese[3], P.weizen[2], P.huegel2[3]];

function fillFloor(tx, ty, t) {
  const X0 = tx * FT, Y0 = ty * FT;
  const put = (x, y, col) => {
    const lx = x - X0, ly = y - Y0;
    if (lx < 0 || ly < 0 || lx >= FT || ly >= FT) return;
    const i = (ly * FT + lx) * 4;
    t[i] = col[0]; t[i + 1] = col[1]; t[i + 2] = col[2]; t[i + 3] = 255;
  };
  const kOf = new Int32Array(FT);
  for (let lx = 0; lx < FT; lx++) kOf[lx] = streamK(X0 + lx);
  const kMin = kOf[0], kMax = kOf[FT - 1];
  const sxOf = new Float64Array(kMax - kMin + 1), pyOf = new Float64Array(FT);
  const hF = new Int32Array(FT), hM = new Int32Array(FT), hN = new Int32Array(FT);
  for (let lx = 0; lx < FT; lx++) { hF[lx] = yFar(X0 + lx); hM[lx] = yMid(X0 + lx); hN[lx] = yNear(X0 + lx); }
  let pyRow = null;
  for (let ly = 0; ly < FT; ly++) {
    const cy = Y0 + ly;
    const prow = rowOf(cy), onPathRow = cy >= 0 && hasPath(prow);
    if (onPathRow && pyRow !== prow) { for (let lx = 0; lx < FT; lx++) pyOf[lx] = pathY(X0 + lx, prow); pyRow = prow; }
    for (let k = kMin; k <= kMax; k++) sxOf[k - kMin] = streamX(k, cy);
    const hw = streamHW(cy);
    const v52 = vrow(56, 11, cy), v22 = vrow(24, 12, cy), v9 = vrow(9, 13, cy);
    for (let lx = 0; lx < FT; lx++) {
      const cx = X0 + lx;
      let col;
      if (cy < hN[lx]) {
        // Horizont
        if (cy < hF[lx]) continue; // Himmel (durchsichtig)
        if (cy < hM[lx]) { // ferne Hügel
          const d = cy - hF[lx];
          col = d === 0 ? P.huegel1[2] : d < 2 ? P.huegel1[4] : d < 7 ? P.huegel1[3] : P.huegel1[2];
        } else { // mittlere Hügel mit Feldern und Heckenreihen
          const d = cy - hM[lx];
          if (d === 0) col = P.huegel2[1];
          else if (d < 2) col = P.huegel2[4];
          else {
            const band = Math.floor((cy + 60) / 7), fxw = 26 + (band % 3) * 6;
            const fi = Math.floor((cx + band * 17) / fxw);
            col = FIELD_COLS[Math.floor(hash2(fi, band, 61) * FIELD_COLS.length)];
            if ((cy + 60) % 7 === 0 || (cx + band * 17) % fxw === 0) col = P.hecke[2];
          }
        }
      } else {
        const dn = cy - hN[lx];
        const m = v52(cx) * 0.68 + v22(cx) * 0.32;
        col = m < 0.36 ? G.dk : m < 0.64 ? G.base : m < 0.8 ? G.lt : G.sun;
        if (cy < 0) col = dn === 0 ? P.wiese[1] : dn < 3 ? G.sun : G.lt;
        if (onPathRow) {
          const pd = Math.abs(cy - pyOf[lx]), hwp = PATH_HW + (v9(cx) - 0.5) * 1.6;
          if (pd <= hwp + 1) {
            if (pd > hwp) col = G.dk;
            else if (pd > hwp - 1) col = P.weg[1];
            else {
              col = P.weg[3];
              if (cy < pyOf[lx] && pd > hwp - 2.2) col = P.weg[4];
              else if (cy > pyOf[lx] && pd > hwp - 2) col = P.weg[2];
            }
          }
        }
        const sdx = cx - sxOf[kOf[lx] - kMin], sd = Math.abs(sdx);
        if (cy >= STREAM_TOP && sd <= hw + 2.5) {
          if (sd <= hw) {
            col = P.wasser[2];
            if (sd > hw - 1.6 || (sdx < 0 && sd > hw - 3)) col = P.wasser[1];
            else if (noise(cx, Math.floor(cy / 6), 31) > 0.93 && cy % 6 < 3) col = P.wasser[3];
          } else if (sd <= hw + 1.4) col = sdx < 0 ? P.weg[1] : mix(P.weg[1], P.weg[2], 0.4);
          else col = G.dk;
        }
      }
      const i = (ly * FT + lx) * 4;
      t[i] = col[0]; t[i + 1] = col[1]; t[i + 2] = col[2]; t[i + 3] = 255;
    }
  }
  // Ferne Bäumchen auf den Hügeln (runde Kronen mit Outline) – rein aus x
  for (let gx = Math.floor((X0 - 10) / 22); gx <= Math.floor((X0 + FT + 10) / 22); gx++) {
    for (const layer of [0, 1]) {
      const hsh = hash2(gx, layer, 71);
      if (hsh > (layer ? 0.55 : 0.4)) continue;
      const x = gx * 22 + Math.floor(hash2(gx, layer, 72) * 18);
      const by = layer ? yMid(x) + 4 + Math.floor(hash2(gx, 1, 73) * 3) * 7 : yFar(x) + 3;
      if (by < Y0 - 12 || by > Y0 + FT + 4) continue;
      const pal = layer ? (hsh < 0.15 ? P.laub : P.hecke) : P.huegel1;
      const r = layer ? 3 + (hsh < 0.3 ? 1 : 0) : 2.6;
      for (let yy = Math.floor(by - r * 2 - 2); yy <= by; yy++)
        for (let xx = Math.floor(x - r - 1); xx <= Math.ceil(x + r + 1); xx++) {
          const dx = (xx + 0.5 - x) / r, dy = (yy + 0.5 - (by - r - 1)) / r, dd = dx * dx + dy * dy;
          if (dd <= 1) put(xx, yy, dx + dy < -0.6 ? pal[4] : dx + dy < 0 ? pal[3] : pal[2]);
          else if (dd <= 1.6) { const ex = (xx + 0.5 - x) / (r + 1), ey = (yy + 0.5 - (by - r - 1)) / (r + 1); if (ex * ex + ey * ey <= 1) put(xx, yy, pal[layer ? 0 : 1]); }
        }
      if (layer) { put(x, by + 1, P.stamm[1]); put(x, by, P.stamm[1]); put(x + 1, by + 1, P.hecke[0]); }
    }
  }
  if (Y0 + FT < -4) return;
  // Gezielte Bodendetails: Grasbüschel, Blüten, Klee, Steine
  const gx0 = Math.floor((X0 - 12) / GRID_F), gx1 = Math.floor((X0 + FT + 12) / GRID_F);
  const gy0 = Math.floor((Y0 - 12) / GRID_F), gy1 = Math.floor((Y0 + FT + 12) / GRID_F);
  for (let gy = gy0; gy <= gy1; gy++)
    for (let gx = gx0; gx <= gx1; gx++) {
      if (hash2(gx, gy, 201) > 0.8) continue;
      const x = gx * GRID_F + 3 + Math.floor(hash2(gx, gy, 202) * (GRID_F - 6)), y = gy * GRID_F + 5 + Math.floor(hash2(gx, gy, 203) * (GRID_F - 8));
      if (y < yNear(x) + 6) continue;
      const st = stream(x, y);
      if (st.d < st.hw + 4 || pathDist(x, y) < PATH_HW + 3) continue;
      const k = hash2(gx, gy, 204);
      if (k < 0.36) tuftAt(put, x, y, hash2(gx, gy, 205));
      else if (k < 0.72) flowerAt(put, x, y, Math.floor(hash2(gx, gy, 206) * 6), hash2(gx, gy, 207) < 0.6);
      else if (k < 0.88) cloverAt(put, x, y);
      else stoneAt(put, x, y);
    }
}

function tuftAt(put, x, y, h) {
  const bl = [[-3, 3, -1], [-1, 5, 0], [1, 4, 1], [3, 3, 1], [h < 0.5 ? -4 : 4, 2, h < 0.5 ? -1 : 1]];
  for (const [dx, len, lean] of bl) for (let i = 0; i < len; i++) put(x + dx + (i >= len - 2 ? lean : 0), y - i, i === len - 1 ? P.wiese[4] : i < 2 ? P.wiese[1] : P.wiese[3]);
  for (let dx = -3; dx <= 3; dx++) put(x + dx, y + 1, P.wiese[1]);
}
const FL = [P.weiss, P.gelb, P.rosa, P.lila, P.weiss, P.blau];
function flowerAt(put, x, y, kind, pair) {
  const R = FL[kind];
  const one = (fx, fy) => {
    put(fx, fy + 3, P.wiese[1]); put(fx, fy + 2, P.wiese[1]); put(fx - 1, fy + 3, P.wiese[3]);
    put(fx - 1, fy, R[3]); put(fx + 1, fy, R[2]); put(fx, fy - 1, R[4]); put(fx, fy + 1, R[2]); put(fx, fy, R === P.gelb ? P.orange[2] : P.gelb[3]);
    put(fx - 2, fy, R[0]); put(fx + 2, fy, R[0]); put(fx, fy - 2, R[0]); put(fx - 1, fy + 1, R[0]); put(fx + 1, fy + 1, R[0]); put(fx - 1, fy - 1, R[0]); put(fx + 1, fy - 1, R[0]);
  };
  one(x, y);
  if (pair) one(x + 6, y + 2);
}
function cloverAt(put, x, y) {
  for (const [dx, dy] of [[-3, 0], [0, -1], [3, 1], [-1, 2]]) { put(x + dx, y + dy, P.wiese[4]); put(x + dx + 1, y + dy, P.wiese[3]); put(x + dx, y + dy + 1, P.wiese[1]); put(x + dx + 1, y + dy + 1, P.wiese[1]); }
}
function stoneAt(put, x, y) {
  for (const [dx, dy] of [[-2, -1], [-1, -1], [0, -1], [1, -1], [-3, 0], [2, 0], [-3, 1], [2, 1], [-2, 2], [-1, 2], [0, 2], [1, 2]]) put(x + dx, y + dy, P.stein[0]);
  for (const [dx, dy, c] of [[-2, 0, 3], [-1, 0, 4], [0, 0, 3], [1, 0, 2], [-2, 1, 2], [-1, 1, 2], [0, 1, 1], [1, 1, 1]]) put(x + dx, y + dy, P.stein[c]);
}

const floorLayer = tileLayer(FT, fillFloor, { max: 700 });

// --- Flächen der Gärten (Buf, Weltkoordinaten) ---------------------------------------------------
function stone(b, x, y, rx, ry, moss) {
  b.ellipse(x + 1, y + 1, rx + 0.8, ry + 0.8, SHADOW_RGB, 90);
  b.ellipse(x, y, rx + 0.6, ry + 0.6, P.stein[0]);
  b.ellipse(x, y, rx, ry, P.stein[2]);
  b.ellipse(x + 0.6, y + 0.6, rx * 0.7, ry * 0.6, P.stein[1]);
  b.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.5, ry * 0.4, P.stein[3]);
  b.set(Math.round(x - rx * 0.5), Math.round(y - ry * 0.5), P.stein[4]);
  if (moss) { b.set(Math.round(x - rx * 0.2), Math.round(y - ry * 0.9), P.moos[3]); b.set(Math.round(x + rx * 0.2), Math.round(y - ry * 0.8), P.moos[2]); }
}

/** Ellipse mit leicht welligem Rand: inside(px, py) */
const blob = (cx, cy, rx, ry, seed, amp = 0.16) => (px, py) => Math.hypot((px + 0.5 - cx) / rx, (py + 0.5 - cy) / ry) + (vnoise(px, py, 6, seed) - 0.5) * amp < 1;

function paintPond(b, p, seed, glints, fx) {
  const { x: cx, y: cy, rx, ry } = p;
  const inW = blob(cx, cy, rx, ry, seed, 0.1);
  const inS = blob(cx, cy, rx + 3, ry + 2.4, seed, 0.1);
  for (let py = Math.floor(cy - ry - 4); py <= Math.ceil(cy + ry + 4); py++)
    for (let px = Math.floor(cx - rx - 5); px <= Math.ceil(cx + rx + 5); px++) {
      if (inW(px, py)) {
        let col = P.wasser[2];
        if (!inW(px, py - 2) || !inW(px, py - 1)) col = P.wasser[0];
        else if (!inW(px, py - 4) || !inW(px - 3, py - 3)) col = P.wasser[1];
        else if (!inW(px, py + 1)) col = P.wasser[3];
        b.set(px, py, col);
      } else if (inS(px, py)) {
        const top = py < cy;
        b.set(px, py, top ? (inS(px, py - 1) ? P.weg[2] : P.weg[3]) : (inW(px, py - 1) ? P.wiese[4] : G.dk));
      }
    }
  // Glanzlinien
  const rr = rng(`bw:pond:${seed}`);
  for (let k = 0; k < 7; k++) {
    const a = rr() * 6.28, d = 0.2 + rr() * 0.55, x = Math.round(cx + Math.cos(a) * rx * d), y = Math.round(cy + Math.sin(a) * ry * d);
    const L = 2 + Math.floor(rr() * 4);
    for (let i = 0; i < L; i++) if (inW(x + i, y)) b.set(x + i, y, i === 0 ? P.wasser[4] : P.wasser[3]);
    glints.push({ x: x + 1, y, p: rr() * 6.28 });
  }
  // Seerosen: Blätter mit Kerbe, ein paar Blüten
  for (let k = 0; k < 9; k++) {
    const a = rr() * 6.28, d = 0.35 + rr() * 0.5, x = Math.round(cx + Math.cos(a) * rx * d), y = Math.round(cy + Math.sin(a) * ry * d);
    if (!inW(x - 4, y) || !inW(x + 4, y) || !inW(x, y - 3) || !inW(x, y + 3)) continue;
    if (Math.abs(x - fx.jx) < 10 && y > fx.jy - 24) continue;
    const big = rr() < 0.5, prx = big ? 3.6 : 2.6, pry = big ? 2 : 1.5;
    b.ellipse(x + 0.5, y + 1.5, prx + 0.6, pry + 0.5, P.wasser[1]);
    b.ellipse(x, y, prx + 0.6, pry + 0.6, P.laub[0]);
    b.ellipse(x, y, prx, pry, P.laub[2]);
    b.ellipse(x - 0.8, y - 0.5, prx * 0.55, pry * 0.5, P.laub[3]);
    b.set(x + 1, y, P.wasser[2]); b.set(x + 2, y - (big ? 1 : 0), P.wasser[2]);
    if (rr() < 0.45) { const c = rr() < 0.6 ? P.rosa : P.weiss; b.set(x - 1, y - 1, c[3]); b.set(x, y - 1, c[4]); b.set(x - 2, y - 1, c[2]); b.set(x - 1, y - 2, c[4]); b.set(x - 1, y, c[2]); b.set(x - 1, y - 1, P.gelb[3]); }
  }
  // Ufersteine
  for (let k = 0; k < 6; k++) {
    const a = 0.3 + k * 1.05 + rr() * 0.4, x = cx + Math.cos(a) * (rx + 2), y = cy + Math.sin(a) * (ry + 1.5);
    if (Math.abs(x - fx.jx) < 12 && y > cy) continue;
    stone(b, Math.round(x), Math.round(y), 2.2 + rr() * 1.4, 1.4 + rr() * 0.5, rr() < 0.5);
  }
}

function paintField(b, f, seed) {
  const { x0, x1, y0, y1 } = f;
  const inF = (px, py) => {
    const e = (vnoise(px, py, 9, seed) - 0.5) * 3;
    if (py < y0 + e * 0.5 || py > y1 + e * 0.5 || px < x0 + e || px > x1 - e) return false;
    const cr = 6, dx = Math.max(0, x0 + cr - px, px - (x1 - cr)), dy = Math.max(0, y0 + cr - py, py - (y1 - cr));
    return dx * dx + dy * dy <= cr * cr;
  };
  for (let py = y0 - 4; py <= y1 + 4; py++)
    for (let px = x0 - 4; px <= x1 + 4; px++) {
      if (!inF(px, py)) {
        // Ährenkranz oben (über die Kante)
        if (inF(px, py + 1) && px % 3 === 0) { b.set(px, py, P.weizen[3]); b.set(px, py - 1, P.weizen[4]); b.set(px - 1, py, P.weizen[0]); b.set(px + 1, py, P.weizen[0]); b.set(px, py - 2, P.weizen[0]); }
        else if (inF(px, py - 1)) b.set(px, py, P.weizen[0]);
        else if (inF(px + 1, py) || inF(px - 1, py)) b.set(px, py, P.weizen[0]);
        continue;
      }
      const j = (py - y0) % 4, row = Math.floor((py - y0) / 4);
      let col = P.weizen[2];
      if (j === 0) col = (px + row * 2) % 3 === 0 ? P.weizen[4] : P.weizen[3];
      else if (j === 3) col = (px + row) % 3 === 1 ? P.weizen[2] : P.weizen[1];
      if (!inF(px - 1, py) || !inF(px, py - 1)) col = P.weizen[4];
      else if (!inF(px + 1, py) || !inF(px, py + 1)) col = P.weizen[1];
      b.set(px, py, col);
    }
  // Mohn und Kornblumen im Feld (klare Blüten)
  const rr = rng(`bw:field:${seed}`);
  for (let k = 0; k < (x1 - x0) / 7; k++) {
    const x = Math.round(x0 + 4 + rr() * (x1 - x0 - 8)), y = Math.round(y0 + 3 + rr() * (y1 - y0 - 6));
    if (!inF(x - 2, y) || !inF(x + 2, y + 2)) continue;
    const c = rr() < 0.65 ? P.rot : P.blau;
    b.set(x - 1, y, c[3]); b.set(x + 1, y, c[2]); b.set(x, y - 1, c[4]); b.set(x, y + 1, c[1]); b.set(x, y, c === P.rot ? P.dunkel[1] : c[1]);
  }
}

const PATCH = {
  mohn: { c: P.rot, mid: P.dunkel[1] }, kornblume: { c: P.blau, mid: P.blau[1] }, margerite: { c: P.weiss, mid: P.gelb[3] },
  butterblume: { c: P.gelb, mid: P.orange[2] }, cosmos: { c: P.rosa, mid: P.gelb[3] }, lavendel: { c: P.lila, spike: true },
};
/** Blumenfeld: zusammenhängende Farbfläche – Laubpolster mit dichten, klaren Blüten. */
function paintPatch(b, p, seed) {
  const inP = blob(p.x, p.y, p.rx, p.ry, seed, 0.22);
  for (let py = Math.floor(p.y - p.ry - 3); py <= Math.ceil(p.y + p.ry + 3); py++)
    for (let px = Math.floor(p.x - p.rx - 3); px <= Math.ceil(p.x + p.rx + 3); px++) {
      if (!inP(px, py)) { if (inP(px - 1, py - 1) || inP(px, py - 1)) b.mixAt(px, py, SHADOW_RGB, 0.3); continue; }
      let col = P.laub[2];
      if (!inP(px, py + 1)) col = P.laub[0];
      else if (!inP(px + 1, py + 1)) col = P.laub[1];
      else if (!inP(px - 1, py - 1) || !inP(px, py - 1)) col = P.laub[3];
      b.set(px, py, col);
    }
  const st = PATCH[p.kind] || PATCH.mohn, c = st.c;
  for (let gy = Math.floor(p.y - p.ry); gy <= p.y + p.ry; gy += 3)
    for (let gx = Math.floor(p.x - p.rx) + ((gy & 1) ? 2 : 0); gx <= p.x + p.rx; gx += 4) {
      const x = gx + Math.round((hash2(gx, gy, seed) - 0.5) * 2), y = gy + Math.round((hash2(gx, gy, seed + 1) - 0.5) * 1.4);
      if (!inP(x - 1, y) || !inP(x + 1, y + 1) || !inP(x, y - 1)) continue;
      if (st.spike) { b.set(x, y - 2, c[4]); b.set(x, y - 1, c[3]); b.set(x, y, c[2]); b.set(x + 1, y - 1, c[1]); b.set(x + 1, y, c[1]); b.set(x - 1, y - 1, c[0]); continue; }
      b.set(x - 1, y, c[3]); b.set(x + 1, y, c[2]); b.set(x, y - 1, c[4]); b.set(x, y + 1, c[1]); b.set(x, y, st.mid);
      b.set(x + 1, y + 1, c[0]);
    }
}

function paintLavender(b, l, seed) {
  const inB = blob(l.x, l.y, l.rx, l.ry, seed, 0.12);
  for (let py = Math.floor(l.y - l.ry - 2); py <= Math.ceil(l.y + l.ry + 3); py++)
    for (let px = Math.floor(l.x - l.rx - 2); px <= Math.ceil(l.x + l.rx + 2); px++) {
      if (!inB(px, py)) { if (inB(px, py - 1)) b.set(px, py, P.weg[0]); continue; }
      b.set(px, py, !inB(px, py - 1) ? P.weg[3] : !inB(px, py + 1) ? P.weg[1] : (px + py * 3) % 11 === 0 ? P.weg[1] : P.weg[2]);
    }
  for (let row = 0; row < 3; row++) {
    const yy = Math.round(l.y - l.ry * 0.55 + row * l.ry * 0.62);
    for (let x = Math.round(l.x - l.rx + 5 + (row % 2) * 4); x < l.x + l.rx - 4; x += 8) {
      if (!inB(x - 4, yy) || !inB(x + 4, yy)) continue;
      b.ellipse(x, yy, 4.4, 2.6, P.laubK[0]);
      b.ellipse(x, yy, 3.6, 1.9, P.laubK[2]);
      b.ellipse(x - 1, yy - 0.6, 2, 1, P.laubK[3]);
      for (const dx of [-3, -1, 1, 3]) { const top = yy - 4 - (dx === -1 || dx === 1 ? 1 : 0); b.set(x + dx, top, P.lila[4]); b.set(x + dx, top + 1, P.lila[3]); b.set(x + dx, top + 2, P.lila[2]); b.set(x + dx + 1, top + 1, P.lila[0]); }
    }
  }
}

function paintBlanket(b, bl) {
  const { x, y, w, h } = bl;
  for (let yy = y + 1; yy <= y + h + 1; yy++) for (let xx = x + 2; xx <= x + w + 2; xx++) b.mixAt(xx, yy, SHADOW_RGB, 0.3);
  for (let yy = y; yy < y + h; yy++)
    for (let xx = x; xx < x + w; xx++) {
      const chk = (Math.floor((xx - x) / 4) + Math.floor((yy - y) / 4)) % 2 === 0;
      let col = chk ? P.rot[2] : P.weiss[3];
      if (yy === y) col = chk ? P.rot[3] : P.weiss[4];
      if (yy === y + h - 1 || xx === x + w - 1) col = chk ? P.rot[1] : P.weiss[1];
      if (xx === x || yy === y + h - 1 || xx === x + w - 1 || yy === y) if (xx === x + w - 1 || yy === y + h - 1) col = P.rot[0];
      b.set(xx, yy, col);
    }
  for (let yy = y + 1; yy < y + h - 1; yy += 2) { b.set(x - 1, yy, P.weiss[2]); b.set(x + w, yy, P.weiss[1]); }
}

function paintSoil(b, s, X, Y) {
  for (let py = Y + s.y0; py <= Y + s.y1; py++)
    for (let px = X + s.x0; px <= X + s.x1; px++) {
      const ly = py - Y, lx = px - X;
      const e = (vnoise(px, py, 5, 41) - 0.5) * 2.4;
      if (lx < s.x0 + 2 + e || lx > s.x1 - 2 - e || ly > s.y1 - 1 + e * 0.5) { if (ly <= s.y1 + 1) b.set(px, py, G.dk); continue; }
      b.set(px, py, ly === s.y0 ? P.weg[0] : ly < s.y0 + 2 ? P.weg[1] : (px * 3 + py * 7) % 13 === 0 ? P.weg[1] : (ly > s.y1 - 3 ? P.weg[3] : P.weg[2]));
    }
}

// --- Hintergrund ---------------------------------------------------------------------------------
function paintMeadow(scene) {
  const { W, H, ox, oy } = scene;
  const b = new Buf(W, H);
  const halos = [], fireflies = [], critters = [], glints = [], smoke = [], mist = [], flicker = [];
  const { C, R } = gridDims(scene);
  floorLayer.blit(b, ox, oy);
  const skip = wetSkip(ox, oy);

  // Baumschatten (flach, grau-lila, nach rechts unten)
  const shadowOf = (cx, base, kind, w) => {
    const rxs = kind === 'poplar' ? w * 0.5 : w * 0.44, rys = 6;
    const x = cx + ox + Math.round(rxs * 0.3), y = base + oy + 1;
    for (let py = Math.floor(y - rys); py <= Math.ceil(y + rys); py++)
      for (let px = Math.floor(x - rxs); px <= Math.ceil(x + rxs); px++)
        if (Math.hypot((px + 0.5 - x) / rxs, (py + 0.5 - y) / rys) < 1 && !skip(px, py)) b.mixAt(px, py, SHADOW_RGB, 0.32);
  };
  for (let r = 0; r <= R; r++) for (let c = 0; c < C; c++) for (const t of treesOf(c, r)) shadowOf(c * CW + t.x + (t.kind === 'swing' ? (t.flip ? -6 : 6) : 0), r * CH + t.base, t.kind, t.kind === 'swing' ? 56 : t.w);
  for (const t of frameTrees(C, R, -ox, W - ox, -oy, H - oy)) shadowOf(t.x, t.y, t.kind, treeDims(t.kind, t.v).w);

  // Gärten der Zellen
  for (let r = 0; r <= R; r++)
    for (let c = 0; c < C; c++) {
      const d = cellData(c, r), X = c * CW + ox, Y = r * CH + oy, f = d.feat, seed = c * 31 + r * 17 + 5;
      const inRows = r < R;
      for (const o of d.objs) { // Objektschatten
        const [w] = SZ[o.kind] || [0];
        if (['cottage', 'barn', 'hives', 'bales', 'cart', 'scarecrow', 'birdhouse', 'lamppost', 'barrow', 'bench', 'hivebox', 'barrel', 'sign'].includes(o.kind)) {
          const rx = Math.max(5, w * 0.48), cx = X + o.x + Math.round(rx * 0.18), cy = Y + o.y + 1;
          for (let py = cy - 3; py <= cy + 4; py++) for (let px = Math.floor(cx - rx); px <= cx + rx; px++) if (Math.hypot((px - cx) / rx, (py - cy - 0.5) / 4) < 1 && !skip(px, py)) b.mixAt(px, py, SHADOW_RGB, 0.3);
        }
      }
      if (!inRows && r > 0) continue; // Reihe unter dem Ort: nur Schatten
      if (f.soil) {
        paintSoil(b, f.soil, X, Y);
        for (const [sx, sy] of f.stones) stone(b, X + sx, Y + sy, 3.4, 1.9, sy % 2 === 0);
        // Trittplatten weiter bis zum Weg
        for (let yy = f.soil.y1 + 4; yy < pathY(c * CW + 54, r) - r * CH - 3; yy += 6) stone(b, X + 54 + (yy % 12 ? 1 : -1), Y + yy, 3.2, 1.8, false);
      }
      if (f.yard) for (let py = -6; py <= 6; py++) for (let px = -f.yard.rx - 3; px <= f.yard.rx + 3; px++) {
        const dd = Math.hypot(px / f.yard.rx, py / f.yard.ry) + (vnoise(X + px, Y + py, 5, 9) - 0.5) * 0.3;
        if (dd < 1) b.set(X + f.yard.x + px, Y + f.yard.y + py, py < -f.yard.ry * 0.4 ? P.weg[3] : P.weg[2]);
        else if (dd < 1.15) b.set(X + f.yard.x + px, Y + f.yard.y + py, P.weg[1]);
      }
      if (f.field) paintField(b, { x0: X + f.field.x0, x1: X + f.field.x1, y0: Y + f.field.y0, y1: Y + f.field.y1 }, seed);
      if (f.lav) paintLavender(b, { ...f.lav, x: X + f.lav.x, y: Y + f.lav.y }, seed);
      for (const p of f.patches) paintPatch(b, { ...p, x: X + p.x, y: Y + p.y }, seed + p.x);
      if (f.blanket) paintBlanket(b, { ...f.blanket, x: X + f.blanket.x, y: Y + f.blanket.y });
      if (f.pond) {
        const j = d.objs.find((o) => o.kind === 'jetty');
        paintPond(b, { ...f.pond, x: X + f.pond.x, y: Y + f.pond.y }, seed, glints, { jx: j ? X + j.x : -999, jy: j ? Y + j.y : 0 });
        mist.push({ x: X + f.pond.x, y: Y + f.pond.y, rx: f.pond.rx + 16, ry: f.pond.ry * 0.7, rgb: [214, 232, 240], a: 0, aNight: 0.18 });
      }
    }
  // Betten unter allen Stellplätzen
  for (const sp of scene.spots) {
    const p = bedPlan(sp, scene);
    if (!p.bed) continue;
    const rnd = rng(`bw:bedseed:${sp.x - ox}:${sp.y - oy}`);
    paintBed(b, sp.x, sp.y, { seed: Math.floor(rnd() * 1e6), skip, ...p.bed });
    if (p.bed.pebbles) for (const dx of [-8, 7]) stone(b, sp.x + dx, sp.y + 1, 1.8, 1.2, true);
  }
  // Bach: Quelle am Hügel, Ufersteine, Trittsteine
  const W2 = (cx, cy) => [cx + ox, cy + oy];
  for (let k = streamK(-ox); k <= streamK(W - ox); k++) {
    const sx = streamX(k, STREAM_TOP);
    for (const [dx, dy, rx, ry] of [[-9, 0, 3.4, 2], [8, -1, 3, 1.8], [-4, -3, 2.6, 1.6], [4, -4, 2.4, 1.4]]) { const [x, y] = W2(sx + dx, STREAM_TOP + dy); stone(b, x, y, rx, ry, true); }
    for (let cy = Math.max(-oy - 2, STREAM_TOP + 4); cy < H - oy + 2; cy += 4) {
      const rr = rng(`bw:bank:${k}:${cy}`), sxx = streamX(k, cy), hw = streamHW(cy);
      if (rr() < 0.22) { const side = rr() < 0.5 ? -1 : 1; const [x, y] = W2(sxx + side * (hw + 2 + int(rr, 0, 1)), cy); stone(b, x, y, 2 + rr() * 1.4, 1.3 + rr() * 0.6, rr() < 0.5); }
    }
    for (let r = Math.max(0, Math.floor(-oy / CH) - 1); r <= Math.floor((H - oy) / CH) + 1; r++) {
      if (hasPath(r)) continue;
      const rr = rng(`bw:cross:${k}:${r}`);
      if (rr() > 0.8) continue;
      const y0 = r * CH + 36 + int(rr, 0, 50), n = 5;
      for (let i = 0; i < n; i++) {
        const yy = y0 + (i % 2 ? 1 : -1) * (rr() < 0.5 ? 1 : 0), sxx = streamX(k, yy), hw = streamHW(yy);
        const [x, y] = W2(sxx + Math.round(((i - (n - 1) / 2) / ((n - 1) / 2)) * (hw + 2)), yy);
        b.ellipse(x, y + 2, 4.4, 1.6, P.wasser[1], 140);
        stone(b, x, y, 3.4, 2.2, i % 2 === 1);
      }
    }
    for (let cy = -oy; cy < H - oy; cy += 10) {
      const rr = rng(`bw:glint:${k}:${cy}`);
      if (rr() < 0.6 || cy < STREAM_TOP + 4) continue;
      const sxx = streamX(k, cy), hw = streamHW(cy), [x, y] = W2(sxx + int(rr, -hw + 2, hw - 2), cy);
      if (x > 0 && x < W) glints.push({ x, y, p: rr() * 6.28 });
    }
  }
  // Leben und Licht je Zelle
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r), X = sec.rect.x, Y = sec.rect.y, f = d.feat;
    for (const o of d.objs) if (o.kind === 'cottage') smoke.push({ x: X + o.x + 24, y: Y + o.y - 93, p: 0.1, n: 9, h: 34, a: 0.6 });
    // Schmetterlinge an Blumenfeldern/Beeten, Bienen am Lavendel und an den Stöcken
    f.patches.forEach((p, k) => critters.push({ x: X + p.x + (k % 2 ? 4 : -4), y: Y + p.y - 6, p: k * 1.7 + sec.c, rgb: [[255, 232, 140], [236, 240, 250], [250, 180, 200]][k % 3], rgb2: [[230, 170, 70], [168, 190, 230], [220, 120, 160]][k % 3] }));
    if (f.lav) for (let k = 0; k < 3; k++) critters.push({ x: X + f.lav.x - 18 + k * 18, y: Y + f.lav.y - 6, p: k * 2.1 + sec.r, bee: true });
    if (f.lav) critters.push({ x: X + f.lav.x, y: Y + f.lav.y - 10, p: 3.3, rgb: [200, 170, 250], rgb2: [150, 120, 220] });
    for (const o of d.objs) if (o.kind === 'hives' || o.kind === 'hivebox') critters.push({ x: X + o.x, y: Y + o.y - 16, p: o.x * 0.1, bee: true });
    if (f.soil) critters.push({ x: X + 30, y: Y + 76, p: 1.1, rgb: [255, 240, 150], rgb2: [235, 190, 80] });
    // Glühwürmchen am Teich und Bach
    if (f.pond) for (let k = 0; k < 5; k++) fireflies.push({ x: X + f.pond.x - f.pond.rx + k * f.pond.rx * 0.5, y: Y + f.pond.y - f.pond.ry - 6 + (k % 2) * 10, p: k * 1.3 + sec.c });
  }
  const rf = rng(`bw:ff:${W}:${H}:${ox}:${oy}`);
  const nff = Math.min(18, Math.max(6, Math.round((W * H) / 6000)));
  for (let k = 0; k < nff; k++) {
    let x = int(rf, 8, W - 8); const y = int(rf, Math.max(12, oy + 6), H - 8);
    if (k % 2 === 0) { const s = stream(x - ox, y - oy); if (s.sx + ox > 0 && s.sx + ox < W) x = s.sx + ox + int(rf, -16, 16); }
    fireflies.push({ x, y, p: rf() * Math.PI * 2 });
  }
  // Dunst über den fernen Hügeln
  for (let k = Math.floor(-ox / 120) - 1; k * 120 + ox < W + 120; k++) {
    const rr = rng(`bw:haze:${k}`);
    mist.push({ x: k * 120 + ox + int(rr, 0, 60), y: oy - 50 + int(rr, 0, 8), rx: 90 + int(rr, 0, 30), ry: 7 + int(rr, 0, 3), rgb: [232, 242, 246], a: 0.14, aNight: 0.12 });
  }

  const { canvas, glow } = b.finish();
  const fx = { fireflies, critters, glints, motes: [], leaves: [], smoke, flicker, anim: animItems(scene) };
  const edges = [
    { side: 'top', size: 30, rgb: [226, 240, 246], a: 0.18, aNight: 0.06 },
    { side: 'left', size: 18, rgb: [40, 44, 84], a: 0.16, aNight: 0.14 },
    { side: 'right', size: 18, rgb: [40, 44, 84], a: 0.16, aNight: 0.14 },
    { side: 'bottom', size: 22, rgb: [40, 44, 84], a: 0.2, aNight: 0.16 },
  ];
  return { canvas, glow, halos, beams: [], mist, edges, fx, sky: true, skySeed: 23, outside: [98, 170, 80] };
}

// --- Tiere (animiert, nur an festen Plätzen, über denen nie etwas anderes steht) -------------------
function blockedBoxes(c, r) {
  const out = [];
  for (let rr = r - 1; rr <= r + 1; rr++)
    for (let cc = c - 1; cc <= c + 1; cc++) {
      if (rr < 0 || cc < 0) continue;
      const X0 = cc * CW, Y0 = rr * CH, d = cellData(cc, rr);
      const sh = (b) => ({ x0: X0 + b.x0, x1: X0 + b.x1, y0: Y0 + b.y0, y1: Y0 + b.y1 });
      for (const sp of d.spots) out.push({ x0: X0 + sp.x - 15, x1: X0 + sp.x + 15, y0: Y0 + sp.y - 32, y1: Y0 + sp.y + 6 });
      for (const o of d.objs) out.push(sh({ x0: o.box.x0 - 2, x1: o.box.x1 + 2, y0: o.box.y0 - 2, y1: o.box.y1 + 3 }));
      for (const f of d.featBlocks) out.push(sh(f));
      for (const t of d.trees) { const b = treeBoxes(t); for (const f of b.f) out.push(sh({ ...f, y1: f.y1 + 4 })); out.push(sh(b.col), sh(b.root)); }
      for (const o of borderBoxes(cc, rr)) out.push(sh(o.box));
    }
  return out;
}

function animItems(scene) {
  const { ox, oy, W, H } = scene, out = [];
  const birdF = [S('bird', 0), S('bird', 1), S('bird', 2)];
  const hareF = [S('hare', 0), S('hare', 1), S('hare', 2)];
  const flyF = [S('dragonfly', 0), S('dragonfly', 1)];
  const duckF = [S('duck', 0), S('duck', 1), S('duck', 2)];
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r), X = sec.rect.x, Y = sec.rect.y, rr = rng(`bw:anim:${sec.c}:${sec.r}`);
    // Vögel auf einem Zaunpfosten / Mauer / Vogelhaus
    const runs = borderOf(sec.c, sec.r).runs.filter((q) => q.kind !== 'hedge' && q.len > 30);
    if (runs.length && rr() < 0.75) {
      const run = runs[0];
      const px = run.kind === 'fence' ? run.x0 + 1 + 12 * Math.min(2, Math.floor((run.len - 4) / 12) - 1) + 1 : run.x0 + Math.round(run.len / 2);
      const top = run.kind === 'fence' ? BY - 16 : BY - 11;
      out.push({ x: X + px, y: Y + top, frames: birdF, seq: [0, 0, 0, 1, 0, 0, 2, 0, 1, 1, 0, 0], fps: 1.5, p: rr(), when: 'day' });
    }
    for (const o of d.objs) if (o.kind === 'birdhouse') out.push({ x: X + o.x + 3, y: Y + o.y - 35, frames: birdF, seq: [0, 0, 1, 0, 2, 0, 0, 0, 1], fps: 1.3, p: rr() + 1, when: 'day' });
    // Teich: Ente und Libellen über dem Wasser (obere Hälfte, keine Pflanze darüber)
    if (d.feat.pond) {
      const p = d.feat.pond, CX = sec.c * CW, CY = sec.r * CH;
      const blk = blockedBoxes(sec.c, sec.r).filter((q) => !(q.x0 >= CX + p.x - p.rx - 6 && q.x1 <= CX + p.x + p.rx + 6 && q.y0 >= CY + p.y - p.ry - 6 && q.y1 <= CY + p.y + p.ry + 6));
      const free = (x, y, w, h) => !blk.some((q) => overlaps(q, { x0: x - ox - w, x1: x - ox + w, y0: y - oy - h, y1: y - oy + 2 }));
      const dx = d.flip ? 1 : -1;
      const dk = [X + p.x + dx * Math.round(p.rx * 0.3), Y + p.y - Math.round(p.ry * 0.2)];
      if (free(dk[0], dk[1], 8, 10)) out.push({ x: dk[0], y: dk[1], frames: duckF, seq: [0, 0, 0, 1, 0, 0, 2, 2, 0], fps: 1.2, p: rr(), when: 'day' });
      for (let k = 0; k < 2; k++) {
        const x = X + p.x + Math.round((k ? 0.35 : -0.1) * p.rx * -dx), y = Y + p.y - Math.round(p.ry * (k ? 0.55 : 0.1)) - 6;
        if (free(x, y, 7, 8)) out.push({ x, y, frames: flyF, seq: [0, 1], fps: 10, p: rr() * 6, when: 'day' });
      }
    }
    // Hase an einem festen freien Platz (Blumen-, Obst-, Picknickgarten)
    if (['blumen', 'obst', 'picknick', 'feld'].includes(d.type)) {
      const blk = blockedBoxes(sec.c, sec.r);
      let done = false;
      for (let y = 60; y <= CH - 14 && !done; y += 5)
        for (let x = 24; x <= CW - 24 && !done; x += 7) {
          const cx = X + (d.flip ? CW - x : x), cy = Y + y;
          const box = { x0: cx - 12, x1: cx + 12, y0: cy - 18, y1: cy + 3 };
          const s = stream(cx - ox, cy - oy);
          if (s.d < s.hw + 10 || pathDist(cx - ox, cy - oy) < PATH_HW + 5) continue;
          const bx = { x0: box.x0 - ox, x1: box.x1 - ox, y0: box.y0 - oy, y1: box.y1 - oy };
          if (blk.some((q) => overlaps(q, bx))) continue;
          out.push({ x: cx, y: cy, frames: hareF, seq: [0, 0, 0, 0, 1, 0, 0, 2, 2, 2, 0, 0, 0, 1, 0, 2, 2], fps: 1.4, p: rr(), when: 'day' });
          done = true;
        }
    }
  }
  return out.filter((q) => q.x > -16 && q.x < W + 16 && q.y > 2 && q.y < H + 24);
}
