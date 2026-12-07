// Wald – Szene (API und Stilregeln: docs/SZENEN.md, Stilbibel: art/STYLE2.md „Cozy Chunky“).
//
// Ein freundlicher, heller Märchenwald in Draufsicht (3/4): frisches Gelbgrün, sonnige Lichtungen,
// hohe Fichten mit gestaffelten Ästen, Laubbäume, orange Herbst-Akzentbäume, ein Bach mit Trittsteinen
// und Brücken, Waldwege mit klaren Kanten – und die Waldhütte mit Efeu, Brunnen, Holzstapel und Feuer.
//
// Aufbau: Der Wald ist in Zellen (CW×CH) gegliedert; jede Zelle ist ein eigener „Ort“:
//   huette    – Hütte (Stein+Holz, Ziegeldach), Brunnen, Fässer, Holzstapel, Wäscheleine, Feuerstelle (Start)
//   altbaum   – mächtiger alter Baum mit Wurzeln, Baumhöhle (Eule), Feentür, schlafender Fuchs
//   lichtung  – sonnige Lichtung mit Stümpfen, Blumen, Reh
//   totholz   – umgestürzter, moosiger Baumstamm (Pflanzen wachsen darauf)
//   felsen    – bemooste Felsen, Steinmännchen
//   pilzhain  – drei Baumstümpfe und Moospolster (Pilzplätze)
//   rastplatz – Stammbank, Wegweiser, Stumpftisch mit Kerze, Laterne
// Über alle Zellen hinweg laufen ein Bach (Moosufer, Trittsteine) und Waldwege (mit Holzbrücken).
// Bäume sind z-sortierte Teile (sie stehen hinter Pflanzen, die vor ihnen wachsen) und liegen als Rahmen
// um den Ort. Spots meiden alle Baumkronen, Stämme und Objekte (beim Erzeugen geprüft). Alles ist eine
// reine Funktion der Zellkoordinaten (c, r) → stabil beim Wachsen.
import { Buf, mix, sprite } from '../scenekit/draw.js';
import { P, BUILD, SZ, TREE_DIMS, TRUNK_W, treeDims, SHADOW_RGB } from './wald_art.js';
import { gridSequence, overlaps } from '../scenekit/engine.js';
import { rng, noise, pick, int, vnoise, vrow } from '../scenekit/rng.js';
import { tileLayer, embedPieces, fgSlots } from '../scenekit/ground.js';

// --- Maße ---------------------------------------------------------------------
const CW = 152, CH = 124;
const PAD = { top: 56, left: 34, right: 34, bottom: 18 };
const GRID = { cw: CW, ch: CH, aspect: 1.3, start: [1, 2] };

// --- Boden-Töne (flache Flächen, kein Dithering) -----------------------------------------------
const G = {
  dk: mix(P.gras[1], P.gras[2], 0.55), base: P.gras[2], lt: mix(P.gras[2], P.gras[3], 0.5), sun: P.gras[3],
};
const WATER_EDGE = P.wasser[1];

// --- globale Geometrie (Inhaltskoordinaten) ---------------------------------------------------
const STREAM_BASE = CW, STREAM_EVERY = 5 * CW;
const PATH_Y = 102, PATH_HW = 5;

function streamK(x) { return Math.max(0, Math.round((x - STREAM_BASE) / STREAM_EVERY)); }
function streamX(k, y) {
  return STREAM_BASE + k * STREAM_EVERY + Math.round(14 * Math.sin(y / 46 + 0.6 + k * 2.3) + 5 * Math.sin(y / 19 + 2.1 + k));
}
const streamHW = (y) => 7 + Math.round(1.3 * Math.sin(y / 31));
/** Abstand zur Bachmitte und halbe Breite an (x, y). */
function stream(x, y) {
  const k = streamK(x), sx = streamX(k, y);
  return { d: Math.abs(x - sx), dx: x - sx, hw: streamHW(y), k, sx };
}
const hasPath = (r) => ((r % 2) + 2) % 2 === 0;
const rowOf = (y) => Math.floor(y / CH);
function pathY(x, r) {
  return r * CH + PATH_Y + Math.round(7 * Math.sin(x / 57 + r * 1.3) + 2 * Math.sin(x / 21 + r));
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
  const w = Math.round(x1 - x0 + 14);
  const cx = Math.round((x0 + x1) / 2);
  return { x: cx, y: by + 5, w, box: { x0: cx - w / 2 - 1, x1: cx + w / 2 + 1, y0: by - 15, y1: by + 6 }, z: by + 6 };
}
function bridgesNear(x0, x1, y0, y1) {
  const out = [];
  for (let k = streamK(x0); k <= streamK(x1); k++)
    for (let r = rowOf(y0) - 1; r <= rowOf(y1) + 1; r++) if (hasPath(r)) out.push(bridgeAt(k, r));
  return out;
}

// --- Zellen: Typ, Bäume, Objekte, Stellplätze (rein, gecacht) ------------------------
const TYPES = ['altbaum', 'lichtung', 'totholz', 'felsen', 'pilzhain', 'rastplatz'];
export function cellType(c, r) {
  if (c === 0 && r === 0) return 'huette';
  return TYPES[(((2 * c + 3 * r + 1) % 6) + 6) % 6];
}

/** Fichte: die blaugrüne Variante (3) nur selten (~10 %), sonst 0..2. Ein einziger rng-Zug. */
const spruceV = (rnd) => { const u = rnd(); return u < 0.1 ? 3 : Math.floor((u - 0.1) / 0.3); };

const treeCache = new Map();
/** Bäume einer Zelle (lokal): {kind, v, x, base, w, h, tw, giant} */
export function treesOf(c, r) {
  const key = `${c},${r}`;
  if (treeCache.has(key)) return treeCache.get(key);
  const type = cellType(c, r);
  const rr = rng(`wald:trees:${c}:${r}`);
  const out = [];
  if (r > 0 && cellType(c, r - 1) === 'huette') { treeCache.set(key, out); return out; } // Hof der Hütte bleibt frei
  const X0 = c * CW, Y0 = r * CH;
  const wet = (x, w, base) => {
    for (const y of [base - 40, base - 20, base, base + 6]) {
      const s = stream(X0 + x, Y0 + y);
      if (s.d < s.hw + w / 2 + 3) return true;
    }
    return false;
  };
  const mk = (kind, v, x, base) => { const { w, h } = treeDims(kind, v); return { kind, v, x, base, w, h, tw: TRUNK_W[kind], giant: kind === 'giant' }; };
  if (type === 'altbaum') {
    let x = 70 + int(rr, 0, 12);
    for (let k = 0; k < 8 && wet(x, 88, 80); k++) x += x < 76 ? -9 : 9;
    out.push(mk('giant', 0, Math.min(CW - 46, Math.max(46, x)), 80)); // Fuß vor dem Weg (Krone ragt nicht über den Pfad)
  } else {
    const n = type === 'lichtung' ? (rr() < 0.5 ? 1 : 0) : type === 'huette' ? 1 : 1 + (rr() < 0.5 ? 1 : 0);
    for (let k = 0, tries = 0; k < n && tries < 24; tries++) {
      const roll = rr();
      const kind = roll < 0.56 ? 'spruce' : roll < 0.8 ? 'oak' : 'autumn';
      const v = kind === 'spruce' ? spruceV(rr) : kind === 'oak' ? int(rr, 0, 3) : int(rr, 0, 1);
      const { w } = treeDims(kind, v);
      let x = int(rr, Math.ceil(w / 2) + 3, CW - Math.ceil(w / 2) - 3);
      if (type === 'lichtung') x = rr() < 0.5 ? Math.ceil(w / 2) + 3 + int(rr, 0, 6) : CW - Math.ceil(w / 2) - 3 - int(rr, 0, 6);
      if (type === 'huette') x = int(rr, 118, CW - 26);
      const base = int(rr, 28, 44);
      if (wet(x, w, base)) continue;
      if (out.some((o) => Math.abs(o.x - x) < (o.w + w) * 0.42)) continue;
      out.push(mk(kind, v, x, base));
      k++;
    }
  }
  treeCache.set(key, out);
  return out;
}

/** Boxen eines Baums (lokal zur Zelle): Laub (verdeckt Pflanzen dahinter), Stamm (nie Pflanzen) */
function treeBoxes(t) {
  const hw = t.w / 2, top = t.base - t.h, f = [];
  if (t.kind === 'spruce') {
    const hh = t.h - 9;
    f.push({ x0: t.x - hw * 0.46, x1: t.x + hw * 0.46, y0: top, y1: top + hh * 0.34 }, { x0: t.x - hw * 0.8, x1: t.x + hw * 0.8, y0: top + hh * 0.34, y1: top + hh * 0.67 }, { x0: t.x - hw, x1: t.x + hw, y0: top + hh * 0.67, y1: t.base - 6 });
  } else if (t.kind === 'giant') {
    f.push({ x0: t.x - hw * 0.62, x1: t.x + hw * 0.62, y0: top, y1: top + 30 }, { x0: t.x - hw, x1: t.x + hw, y0: top + 30, y1: top + 80 });
  } else {
    f.push({ x0: t.x - hw * 0.62, x1: t.x + hw * 0.62, y0: top, y1: top + t.h * 0.38 }, { x0: t.x - hw, x1: t.x + hw, y0: top + t.h * 0.38, y1: top + t.h * 0.72 });
  }
  const crownBottom = f[f.length - 1].y1;
  // Stammsäule (dahinter verdeckt) und Wurzelzone (nie Pflanzen)
  const col = { x0: t.x - t.tw / 2 - 1, x1: t.x + t.tw / 2 + 1, y0: crownBottom, y1: t.base };
  const root = { x0: t.x - t.tw / 2 - 2, x1: t.x + t.tw / 2 + 2, y0: t.base - 8, y1: t.base + 4 };
  return { f, col, root };
}

const objBox = (kind, x, y) => {
  const [w, h, ax, ay] = SZ[kind];
  return { x0: x - ax, x1: x - ax + w - 1, y0: y - ay, y1: y - ay + h - 1 };
};

const cellCache = new Map();
/**
 * Alles Statische einer Zelle (lokal):
 *  { type, trees, objs: [{kind, v, x, y, z, flip, box}], occ: [{box, z}], feet: [box], spots, anchors, keep }
 */
export function cellData(c, r) {
  const key = `${c},${r}`;
  if (cellCache.has(key)) return cellCache.get(key);
  const type = cellType(c, r);
  const X0 = c * CW, Y0 = r * CH;
  const trees = treesOf(c, r);
  const below = treesOf(c, r + 1).map((t) => ({ ...t, base: t.base + CH }));
  const occ = [], feet = [], anchors = [], keep = [], rootSpots = [];
  for (const t of [...trees, ...below]) {
    const b = treeBoxes(t);
    for (const f of b.f) occ.push({ box: f, z: t.base });
    occ.push({ box: b.col, z: t.base });
    occ.push({ box: b.root, z: Infinity });
    feet.push({ x0: t.x - t.tw / 2 - 4, x1: t.x + t.tw / 2 + 4, y0: t.base - 6, y1: t.base + (t.giant ? 6 : 4) });
    if (t.base < CH) {
      anchors.push({ x: t.x, y: t.base + 2, kind: 'root' });
      // Stammfuß-Plätze (Pilze/Farn am Baum): rechts und links neben dem Stamm
      const off = t.tw / 2 + (t.giant ? 17 : 13);
      rootSpots.push({ x: Math.round(t.x - off), y: t.base + 5, kind: 'root', ground: 'moss' }, { x: Math.round(t.x + off), y: t.base + 6, kind: 'root', ground: 'moss' });
    }
  }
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
  const objs = [], raised = [];
  const rr = rng(`wald:objs:${c}:${r}`);
  /** Objekt an (x, y) versuchen; bei Kollision verschieben. */
  const place = (kind, x, y, v = 0, opts = {}) => {
    const tries = [[0, 0], [8, 0], [-8, 0], [0, 6], [0, -6], [14, 4], [-14, 4], [16, -6], [-16, -6], [22, 0], [-22, 0], [0, 12], [0, -12], [28, 0], [-28, 0]];
    for (const [dx, dy] of tries) {
      const px = x + dx, py = y + dy;
      const b = objBox(kind, px, py);
      if (!boxFree(b, py, opts)) continue;
      const o = { kind, v, x: px, y: py, z: py, flip: !!opts.flip, box: b };
      objs.push(o);
      occ.push({ box: b, z: py });
      feet.push({ x0: b.x0 + 1, x1: b.x1 - 1, y0: b.y0 + (opts.low ? 4 : 2), y1: b.y1 + 2 });
      anchors.push({ x: px, y: py, kind: opts.anchor || 'floor' });
      if (opts.keep) keep.push({ x0: px - 3, x1: px + 3, y0: py - Math.round(SZ[kind][1] * 0.6), y1: py - 3 });
      return o;
    }
    return null;
  };
  const flip = rr() < 0.5;
  const fx = (x) => (flip ? CW - x : x);
  if (type === 'huette') {
    const hut = place('hut', 50, 84, 0, { path: false });
    if (hut) keep.push({ x0: hut.x - 46, x1: hut.x + 46, y0: hut.y - 78, y1: hut.y - 14 });
    place('well', 134, 62, 0, { path: false });
    place('woodpile', 104, 116, 1, { path: false });
    place('washline', 26, 121, 0, { path: false });
    place('fire', 90, 118, 0, { path: false });
    place('barrel', 141, 92, 0, { path: false });
    place('lanternpost', 60, 100, 0, { path: false });
  } else if (type === 'lichtung') {
    const s = place('stump', fx(76 + int(rr, -16, 16)), 62 + int(rr, -8, 10), int(rr, 0, 2));
    if (s) raised.push({ x: s.x, y: s.y - 11, z: s.y + 0.5, kind: 'stump' });
    place('bush', fx(rr() < 0.5 ? 26 : 126), 82 + int(rr, -6, 8), int(rr, 0, 3));
    place('flowers', fx(54), 94, 1, { low: true });
  } else if (type === 'totholz') {
    const L = place('log', fx(70 + int(rr, -8, 8)), 66 + int(rr, -6, 6), 0, { flip });
    if (L) {
      raised.push({ x: L.x - 17, y: L.y - 12, z: L.y + 0.5, kind: 'log' });
      raised.push({ x: L.x + 13, y: L.y - 12, z: L.y + 0.4, kind: 'log' });
    }
    const st = place('stump', fx(rr() < 0.5 ? 24 : 126), 106, 1);
    if (st) raised.push({ x: st.x, y: st.y - 11, z: st.y + 0.5, kind: 'stump' });
    place('brush', fx(116), 84 + int(rr, -4, 4));
    place('bush', fx(30), 62, 1);
  } else if (type === 'felsen') {
    const a = place('boulder0', fx(52 + int(rr, -8, 8)), 64 + int(rr, -4, 6), int(rr, 0, 2));
    const b = place('boulder1', fx(104 + int(rr, -8, 8)), 84 + int(rr, -4, 6), int(rr, 0, 2));
    place('boulder2', fx(76), 108, int(rr, 0, 2));
    place('cairn', fx(26), 100);
    place('bush', fx(122), 52, 2);
    if (a) raised.push({ x: a.x - 2, y: a.y - 15, z: a.y + 0.5, kind: 'rock' });
    if (b) raised.push({ x: b.x, y: b.y - 11, z: b.y + 0.5, kind: 'rock' });
  } else if (type === 'pilzhain') {
    for (const [x, y, v] of [[40, 66, 0], [100, 82, 1], [66, 108, 0]]) {
      const s = place('stump', fx(x + int(rr, -6, 6)), y + int(rr, -4, 4), v);
      if (s) raised.push({ x: s.x, y: s.y - 11, z: s.y + 0.5, kind: 'stump' });
    }
    place('bush', fx(126), 60, 3);
    place('brush', fx(24), 100);
    place('twig', fx(80), 66);
  } else if (type === 'rastplatz') {
    place('bench', fx(60 + int(rr, -8, 8)), 66, 1);
    place('sign', fx(112), 84 + int(rr, -2, 2));
    place('basket', fx(30), 108, 1);
    place('stumptable', fx(86), 62 + int(rr, -3, 3));
    place('lanternpost', fx(40), 88);
    place('bush', fx(20), 56, 1);
  } else if (type === 'altbaum') {
    if (rr() < 0.7) place('boulder2', fx(rr() < 0.5 ? 22 : 128), 106, int(rr, 0, 2));
    place('bush', fx(rr() < 0.5 ? 28 : 124), 70 + int(rr, -6, 10), int(rr, 0, 3));
  }
  // Trittstein im Bach (Pflanze wächst auf dem Stein)
  for (let k = 0; k < 4; k++) {
    const y = int(rr, 40, CH - 8);
    const s = stream(X0 + 64, Y0 + y), sx = streamX(s.k, Y0 + y) - X0;
    if (sx < 16 || sx > CW - 16) continue;
    if (pathDist(X0 + sx, Y0 + y) < 24) continue;
    const st = place('wetstone', sx + int(rr, -2, 2), y, 0, { path: true, wet: true });
    if (st) { raised.push({ x: st.x, y: st.y - 3, z: st.y + 0.5, kind: 'stone' }); break; }
  }
  // Ufer als Anker (Pflanzen gruppieren sich am Bach)
  for (let y = 28; y < CH; y += 12) {
    const s = stream(X0 + 64, Y0 + y), sx = streamX(s.k, Y0 + y) - X0, hw = streamHW(Y0 + y);
    for (const ex of [sx - hw - 8, sx + hw + 8]) if (ex > 0 && ex < CW) anchors.push({ x: ex, y, kind: 'bank' });
  }
  const d = { type, trees, objs, occ, feet, anchors, keep, X0, Y0, rootSpots };
  d.spots = makeSpots(c, r, d, raised, water, onPath);
  cellCache.set(key, d);
  return d;
}

const TARGET = { huette: 8, lichtung: 11, altbaum: 10, totholz: 10, felsen: 10, pilzhain: 10, rastplatz: 10 };
const plantBoxAt = (x, y) => ({ x0: x - 13, x1: x + 13, y0: y - 29, y1: y + 1 });

function makeSpots(c, r, d, raised, water, onPath) {
  const rr = rng(`wald:spots:${c}:${r}`);
  const spots = [];
  const [cx, cy] = d.type === 'huette' ? [14, 16] : [17, 22]; // Hof der Hütte ist eng: etwas dichter
  const clash = (x, y) => spots.some((p) => Math.abs(p.x - x) <= cx && Math.abs(p.y - y) <= cy);
  const visible = (x, y, z) => {
    const pb = plantBoxAt(x, y);
    for (const o of d.occ) if (o.z > z && overlaps(o.box, pb)) return false;
    return !d.keep.some((k) => overlaps(k, pb));
  };
  const inside = (x, y) => x >= 15 && x <= CW - 15 && y >= 30 && y <= CH - 3;
  for (const s of raised) {
    if (!inside(s.x, s.y) || clash(s.x, s.y) || !visible(s.x, s.y, s.z)) continue;
    spots.push({ ...s });
  }
  const groundOk = (x, y) => {
    if (!inside(x, y) || clash(x, y)) return false;
    if (water(x, y, 5) || onPath(x, y, 2)) return false;
    const fb = { x0: x - 5, x1: x + 5, y0: y - 2, y1: y + 1 };
    if (d.feet.some((f) => overlaps(f, fb))) return false;
    if (d.occ.some((o) => o.z === Infinity && overlaps(o.box, plantBoxAt(x, y)))) return false;
    return visible(x, y, y);
  };
  // Stammfuß-Plätze zuerst (Pilze/Farne am Baum)
  for (const s of d.rootSpots) if (groundOk(s.x, s.y) && rr() < 0.8) spots.push({ ...s });
  const target = TARGET[d.type];
  for (let k = 0; k < target * 2 && spots.length < target; k++) {
    let best = null, bs = -Infinity;
    for (let t = 0; t < 56; t++) {
      const x = int(rr, 15, CW - 15), y = int(rr, 30, CH - 3);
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
    let kind = d.type === 'lichtung' ? 'clearing' : 'floor';
    const s = stream(d.X0 + x, d.Y0 + y);
    let near = null, nd = 1e9;
    for (const a of d.anchors) { const dd = Math.hypot(a.x - x, a.y - y); if (dd < nd) { nd = dd; near = a; } }
    if (s.d < s.hw + 16) kind = 'bank';
    else if (near && near.kind === 'root' && nd < 32) kind = 'root';
    else if (pathDist(d.X0 + x, d.Y0 + y) < 14) kind = 'path';
    spots.push({ x, y, kind, ground: kind === 'bank' ? 'bank' : 'moss' });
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
  root: [0.8, ['fern', 'mossclump', 'acorns', 'tuft', 'fern']],
  bank: [0.75, ['fernbig', 'pebbles', 'fern', 'frog', 'reed']],
  clearing: [0.85, ['flowers', 'tuft', 'bluebells', 'flowers', 'tuft']],
  path: [0.6, ['tuft', 'pinecone', 'flowers']],
  floor: [0.7, ['tuft', 'leafpile', 'pinecone', 'fern', 'twig', 'tuft', 'flowers', 'mossclump']],
  log: [0.7, ['mossclump', 'pinecone']],
  rock: [0.8, ['mossclump', 'pinecone']],
  stump: [0.6, ['acorns', 'pinecone', 'mossclump']],
  stone: [0.5, ['frog']],
};
const dbox = (name, x, y, pad = 1) => {
  const [w, h] = SZ[name] || [10, 10];
  return { x0: x - w / 2 - pad, x1: x + w / 2 + pad, y0: y - h - pad, y1: y + pad };
};

/** Blumenflecken je Zelle (rein): für Deko und Schmetterlinge → [{x, y, v}] lokal */
export function flowerPatches(c, r) {
  const t = cellType(c, r);
  if (t !== 'lichtung' && t !== 'huette') return [];
  const rr = rng(`wald:patch:${c}:${r}`);
  const n = t === 'lichtung' ? 3 : 2;
  const out = [];
  for (let k = 0; k < n; k++) out.push({ x: t === 'huette' ? int(rr, 100, 136) : int(rr, 24, CW - 24), y: int(rr, 40, CH - 14), v: k });
  return out;
}

function decorate(s, out) {
  const d = cellData(s.c, s.r);
  const X = s.rect.x, Y = s.rect.y;
  for (const o of d.objs) out.push({ kind: o.kind, v: o.v, x: X + o.x, y: Y + o.y, z: Y + o.z, flip: o.flip });
  // Eule in der Baumhöhle und Feentür am Wurzelansatz des alten Baums
  for (const t of d.trees) if (t.giant) {
    out.push({ kind: 'owlhole', x: X + t.x - 3, y: Y + t.base - 22, z: Y + t.base + 0.5, flip: false });
    out.push({ kind: 'fairydoor', v: 0, x: X + t.x + 11, y: Y + t.base + 1, z: Y + t.base + 0.6, flip: false });
  }
  // Deko auf Stellplätzen (verschwindet, wenn dort etwas wächst)
  let animal = false;
  s.spots.forEach((sp) => {
    const r2 = rng(`wald:free:${sp.key}`);
    const [p, list] = FREE[sp.kind] || FREE.floor;
    if (r2() > p) return;
    let name = pick(r2, list);
    if (!animal && d.type === 'altbaum' && (sp.kind === 'root' || sp.kind === 'floor')) { name = 'fox'; animal = true; }
    else if (!animal && d.type === 'totholz' && sp.kind === 'floor') { name = 'hedgehog'; animal = true; }
    out.push({ kind: name, v: Math.floor(r2() * 3), x: sp.x, y: sp.y, z: sp.z, flip: r2() < 0.5, spot: sp.key, yield: true, box: dbox(name, sp.x, sp.y) });
  });
  // Lose Deko (Farne am Ufer, Gräser, Blumen) – weicht Pflanzen
  const rr = rng(`wald:deco:${s.c}:${s.r}`);
  const placed = [];
  const spotBoxes = s.spots.map((sp) => ({ x0: sp.lx - 12, x1: sp.lx + 12, y0: sp.ly - 18, y1: sp.ly + 4 }));
  const tryDeco = (name, x, y, v = int(rr, 0, 2)) => {
    const b = dbox(name, x, y, 2);
    if (b.x0 < 1 || b.x1 > CW - 1 || b.y0 < 0) return false;
    if (d.occ.some((o) => overlaps(o.box, b))) return false;
    if (d.feet.some((f) => overlaps(f, b))) return false;
    if (spotBoxes.some((sb) => overlaps(sb, b))) return false;
    if (placed.some((q) => overlaps(q, b))) return false;
    placed.push(b);
    out.push({ kind: name, v, x: X + x, y: Y + y, z: Y + y - 0.3, flip: rr() < 0.5, yield: true, box: { x0: X + b.x0, x1: X + b.x1, y0: Y + b.y0, y1: Y + b.y1 } });
    return true;
  };
  // Uferbewuchs
  for (let y = 14; y < CH - 2; y += 8) {
    const sy = d.Y0 + y, sx = streamX(streamK(d.X0 + 64), sy) - d.X0, hw = streamHW(sy);
    for (const side of [-1, 1]) {
      const roll = rr(), off = hw + 3 + int(rr, 0, 7), x = sx + side * off;
      if (roll > 0.55 || x < 8 || x > CW - 8) continue;
      if (pathDist(d.X0 + x, sy) <= PATH_HW + 2) continue;
      const name = off < hw + 6 && roll < 0.18 ? 'reed' : roll < 0.4 ? 'fernbig' : 'pebbles';
      tryDeco(name, x, y);
    }
  }
  for (const f of flowerPatches(s.c, s.r)) { tryDeco(f.v % 2 ? 'bluebells' : 'flowers', f.x, f.y, f.v); tryDeco('flowers', f.x + 10, f.y + 4, f.v + 1); }
  const n = 14;
  for (let k = 0, got = 0; k < n * 3 && got < n; k++) {
    const x = int(rr, 6, CW - 6), y = int(rr, 10, CH - 2);
    const roll = rr();
    const st = stream(d.X0 + x, d.Y0 + y);
    const pd = pathDist(d.X0 + x, d.Y0 + y);
    let name;
    if (st.d <= st.hw + 1) continue;
    if (st.d < st.hw + 9) name = roll < 0.5 ? 'fernbig' : roll < 0.8 ? 'pebbles' : 'tuft';
    else if (pd <= PATH_HW + 1) name = roll < 0.6 ? 'tuft' : 'pinecone';
    else name = pick(rr, ['tuft', 'tuft', 'twig', 'fern', 'tuft', 'pebbles', 'fernbig', 'leafpile', 'mossclump', 'tuft']);
    if (tryDeco(name, x, y)) got++;
  }
  // Spinnennetz mit Tau
  if (d.type === 'felsen' || d.type === 'altbaum') {
    for (let k = 0; k < 10; k++) {
      const x = int(rr, 12, CW - 12), y = int(rr, 36, CH - 6), b = dbox('web', x, y, 1);
      if (d.occ.some((o) => overlaps(o.box, b)) || d.feet.some((f) => overlaps(f, b)) || spotBoxes.some((sb) => overlaps(sb, b)) || placed.some((q) => overlaps(q, b))) continue;
      const st = stream(d.X0 + x, d.Y0 + y);
      if (st.d < st.hw + 4 || pathDist(d.X0 + x, d.Y0 + y) < PATH_HW + 3) continue;
      out.push({ kind: 'web', v: 0, x: X + x, y: Y + y, z: Y + y - 0.3, flip: rr() < 0.5, yield: true, box: { x0: X + b.x0, x1: X + b.x1, y0: Y + b.y0, y1: Y + b.y1 } });
      break;
    }
  }
}

// --- Rahmen: Bäume um den Ort ----------------------------------------------------------------------

/** Rahmenbäume links/rechts/oben (Inhaltskoordinaten) – reine Funktion von Ausdehnung und Sichtbereich. */
function frameTrees(C, R, vx0, vx1, vy0, vy1) {
  const out = [];
  const x0 = -PAD.left, x1 = C * CW + PAD.right;
  const pickTree = (rnd, inner) => {
    const roll = rnd();
    if (roll < 0.58) return ['spruce', spruceV(rnd)];
    if (roll < 0.82 && !inner) return ['oak', int(rnd, 0, 3)];
    return roll < 0.9 ? ['autumn', int(rnd, 0, 1)] : ['spruce', int(rnd, 0, 2)];
  };
  // links / rechts (Spalten j = 0 innen … nach außen)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const xc = side < 0 ? x0 - 2 - j * 30 : x1 + 2 + j * 30;
      if (xc < vx0 - 50 || xc > vx1 + 50) continue;
      const rnd = rng(`wald:frame:${side}:${j}:${side < 0 ? 0 : C}`);
      for (let y = -PAD.top - 100 + (j % 2) * 17; y < R * CH + PAD.bottom + 110; y += 34 + int(rnd, 0, 8)) {
        const [kind, v] = pickTree(rnd, j === 0);
        const jx = int(rnd, -5, 5), base = y + int(rnd, -4, 4);
        if (base < vy0 - 10 || base - 110 > vy1) continue;
        out.push({ kind, v, x: xc + jx, y: base, flip: rnd() < 0.5 });
      }
    }
  }
  // oben (Reihen j = 0 vorn … nach hinten)
  for (let j = 0; j < 5; j++) {
    const yb = -10 - j * 22;
    if (yb < vy0 - 10) continue;
    const rnd = rng(`wald:frametop:${j}:${C}`);
    for (let x = x0 - 70 + (j % 2) * 16; x < x1 + 70; x += 30 + int(rnd, 0, 8)) {
      const [kind, v] = pickTree(rnd, false);
      const bx = x + int(rnd, -5, 5);
      if (bx < vx0 - 50 || bx > vx1 + 50) continue;
      out.push({ kind, v, x: bx, y: yb + int(rnd, -4, 4), flip: rnd() < 0.5 });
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
  id: 'wald',
  // Einbettung: Moos-Fuß der Pflanzen-Sprites wird in der App entfernt (softenFoot), stattdessen
  // Betten im Hintergrund, Fuß-Büschel davor und ein Kontaktschatten nach rechts unten.
  footBlend: { ramps: ['moss'], row0: 26, keep: 0.2 },
  shadow: { dx: 2, dy: 0, a: 0.32, a2: 0.16, rgb: '91,84,112', min: 4, max: 11, grow: 2 },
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
    // Bäume der Zellen (auch die Reihe unter dem Ort – sie ragen als Rahmen ins Bild)
    for (let r = 0; r <= R; r++)
      for (let c = 0; c < C; c++)
        for (const t of treesOf(c, r)) {
          const x = c * CW + t.x + ox, y = r * CH + t.base + oy;
          if (x + t.w / 2 < -2 || x - t.w / 2 > W + 2 || y - t.h > H + 2 || y < -2) continue;
          out.push({ kind: t.kind, v: t.v, x, y, z: y, flip: (t.x + t.v + r) % 2 === 1 });
        }
    for (const t of frameTrees(C, R, -ox, W - ox, -oy, H - oy)) {
      const x = t.x + ox, y = t.y + oy, d = treeDims(t.kind, t.v);
      if (x + d.w / 2 < -2 || x - d.w / 2 > W + 2 || y - d.h > H + 2 || y < -2) continue;
      out.push({ kind: t.kind, v: t.v, x, y, z: y - 0.01, flip: t.flip });
    }
    // Brücken
    for (const b of bridgesNear(-ox - 40, W - ox + 40, -oy - 20, H - oy + 20)) out.push({ kind: 'bridge', v: b.w, x: b.x + ox, y: b.y + oy, z: b.z + oy, flip: false });
    // Fuß-Büschel der Stellplätze (kind foot_* aus wald_art.js)
    for (const p of embedPieces(scene, (sp) => bedPlan(sp, scene))) out.push({ ...p, kind: p.prop, prop: undefined });
    return out;
  },

  front(scene) {
    const out = [];
    const rf = rng('wald:fg');
    const { W } = scene;
    const kinds = { bottom: ['fgfern', 'fggrass', 'fgfern'], left: ['fgbough'], right: ['fgbough'], top: ['fgbranch'] };
    const dims = { bottom: [46, 30], left: [44, 26], right: [44, 26], top: [36, 30] };
    for (const side of ['bottom', 'left', 'right', 'top']) {
      const [w, h] = dims[side];
      const n = side === 'bottom' ? Math.max(3, Math.round(W / 70)) : 2;
      for (const sl of fgSlots(scene, rf, { sides: [side], n, w, h, gap: side === 'bottom' ? 34 : 60, depth: 0.7 }))
        out.push({ kind: pick(rf, kinds[side]), v: int(rf, 0, 1), x: sl.x, y: sl.y, z: 1, flip: side === 'right' });
    }
    return out;
  },

  sprite(p) {
    const k = p.kind === 'bridge' ? `bridge|${p.v}` : `${p.kind}|${p.v || 0}`;
    const b = BUILD[p.kind];
    return b ? sprite(`wa2|${k}`, () => b(p.v || 0)) : null;
  },

  paint(scene) {
    return paintForest(scene);
  },
};

// --- Einbettung ----------------------------------------------------------------------------------

const RAISED = new Set(['log', 'stump', 'rock', 'stand', 'stone']);
/** Bett und Fuß-Büschel eines Stellplatzes – nur von Position und Art abhängig (Hintergrund und Teile passen zusammen). */
function bedPlan(sp, scene) {
  const rnd = rng(`wald:plan:${sp.x - scene.ox}:${sp.y - scene.oy}`);
  const v = () => Math.floor(rnd() * 6);
  if (RAISED.has(sp.kind)) return { bed: null, feet: [{ prop: 'foot_moss', v: v() }, ...(rnd() < 0.5 ? [{ prop: rnd() < 0.5 ? 'foot_fern' : 'foot_clover', v: v() }] : [])] };
  const rx = 11 + Math.round(rnd() * 3), ry = 4.4 + rnd() * 0.8;
  switch (sp.kind) {
    case 'root': return { bed: { style: 'leaf', rx: rx + 1, ry }, feet: [{ prop: 'foot_moss', v: v() }, { prop: rnd() < 0.5 ? 'foot_leaf' : 'foot_fern', v: v() }] };
    case 'clearing': return { bed: { style: 'flower', rx, ry }, feet: [{ prop: 'foot_grass', v: v() }, { prop: rnd() < 0.5 ? 'foot_flower' : 'foot_clover', v: v() }] };
    case 'path': return { bed: { style: 'flower', rx: rx - 2, ry: ry - 0.5 }, feet: [{ prop: 'foot_grass', v: v() }, { prop: 'foot_stone', v: v() }] };
    case 'bank': return { bed: { style: 'moss', rx, ry, pebbles: true }, feet: [{ prop: 'foot_fern', v: v() }, { prop: rnd() < 0.6 ? 'foot_stone' : 'foot_moss', v: v() }] };
    default: return rnd() < 0.6
      ? { bed: { style: 'moss', rx, ry }, feet: [{ prop: 'foot_moss', v: v() }, { prop: rnd() < 0.5 ? 'foot_fern' : 'foot_clover', v: v() }] }
      : { bed: { style: 'leaf', rx, ry }, feet: [{ prop: 'foot_moss', v: v() }, { prop: rnd() < 0.5 ? 'foot_leaf' : 'foot_grass', v: v() }] };
  }
}

const BED = {
  moss: { fill: mix(P.moos[1], P.moos[2], 0.5), lit: P.moos[2], rim: P.moos[3], dark: P.moos[1] },
  leaf: { fill: mix(P.weg[1], P.weg[2], 0.35), lit: P.weg[2], rim: P.weg[3], dark: P.weg[1] },
  flower: { fill: G.lt, lit: G.sun, rim: P.gras[4], dark: G.dk },
};

/** Flaches Bett unter einer Pflanze: sauberer Rand, Licht oben links, Kontaktschatten rechts unten. */
function paintBed(b, x, y, o) {
  const st = BED[o.style] || BED.moss, rx = o.rx, ry = o.ry, seed = o.seed, cy = y - 1;
  const inside = (px, py, k = 1) => {
    const d = Math.hypot((px + 0.5 - x) / (rx * k), (py + 0.5 - cy) / (ry * k)) + (vnoise(px, py, 5, seed) - 0.5) * 0.34;
    return d < 1;
  };
  // Kontaktschatten (flach, grau-lila 35 %)
  for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry + 3); py++)
    for (let px = Math.floor(x - rx); px <= Math.ceil(x + rx + 4); px++) {
      if (o.skip && o.skip(px, py)) continue;
      const d = Math.hypot((px - 1.5 - x) / (rx + 2), (py - 1 - cy) / (ry + 1.6));
      if (d < 1) b.mixAt(px, py, SHADOW_RGB, 0.32);
    }
  for (let py = Math.floor(cy - ry - 2); py <= Math.ceil(cy + ry + 2); py++)
    for (let px = Math.floor(x - rx - 2); px <= Math.ceil(x + rx + 2); px++) {
      if (o.skip && o.skip(px, py)) continue;
      if (!inside(px, py)) continue;
      let col = st.fill;
      const up = !inside(px - 1, py - 1) || !inside(px, py - 1), dn = !inside(px + 1, py + 1) || !inside(px, py + 1);
      if (up && !dn) col = st.rim;
      else if (dn && !up) col = st.dark;
      else if (vnoise(px, py, 7, seed + 3) > 0.7) col = st.lit;
      b.set(px, py, col);
    }
  // ein paar gezielte Halme/Blättchen
  const rr = rng(`bed:${seed}:${x}:${y}`);
  const n = o.style === 'leaf' ? 0 : 2;
  for (let k = 0; k < n; k++) {
    const bx = Math.round(x - rx * 0.6 + rr() * rx * 1.2), by = Math.round(cy + 1 + rr() * 1.4);
    if (o.skip && o.skip(bx, by)) continue;
    b.set(bx, by, P.gras[1]); b.set(bx, by - 1, P.gras[3]); b.set(bx + 1, by - 2, P.gras[4]);
  }
  if (o.style === 'leaf') for (let k = 0; k < 4; k++) {
    const bx = Math.round(x - rx * 0.7 + rr() * rx * 1.4), by = Math.round(cy - ry * 0.4 + rr() * ry * 1.3);
    if (!inside(bx, by) || (o.skip && o.skip(bx, by))) continue;
    const c = [P.herbst, P.gelb, P.holz][k % 3];
    b.set(bx, by, c[3]); b.set(bx + 1, by, c[2]);
  }
}

/** Pixel (Welt) liegt im Wasser oder auf dem Weg: dort wird kein Bett gemalt. */
const wetSkip = (ox, oy) => (px, py) => {
  const cx = px - ox, cy = py - oy, st = stream(cx, cy);
  return st.d <= st.hw + 2 || pathDist(cx, cy) <= PATH_HW;
};

const S = (kind, v = 0) => sprite(`wa2|${kind}|${v}`, () => BUILD[kind](v));

/** Boxen (Inhaltskoordinaten), die Tiere/Wedel meiden: Stellplätze, Objekte, Kronen, Stämme. */
function blockedBoxes(c, r) {
  const out = [];
  for (let rr = r - 1; rr <= r + 2; rr++)
    for (let cc = c - 1; cc <= c + 1; cc++) {
      const X0 = cc * CW, Y0 = rr * CH, d = cellData(cc, rr);
      const sh = (b) => ({ x0: X0 + b.x0, x1: X0 + b.x1, y0: Y0 + b.y0, y1: Y0 + b.y1 });
      for (const sp of d.spots) out.push({ x0: X0 + sp.x - 15, x1: X0 + sp.x + 15, y0: Y0 + sp.y - 32, y1: Y0 + sp.y + 6 });
      for (const o of d.objs) out.push({ x0: X0 + o.box.x0 - 2, x1: X0 + o.box.x1 + 2, y0: Y0 + o.box.y0 - 2, y1: Y0 + o.box.y1 + 3 });
      for (const t of d.trees) { const b = treeBoxes(t); for (const f of b.f) out.push(sh({ ...f, y1: f.y1 + 4 })); out.push(sh(b.col), sh(b.root)); }
    }
  return out;
}

/** Animierte Tiere und Wedel (Inhaltskoordinaten → Welt), nur an Stellen, wo nie etwas anderes steht. */
function animItems(scene) {
  const { ox, oy, W, H } = scene, out = [];
  const fl = [S('fireflame', 0), S('fireflame', 1), S('fireflame', 2)];
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r);
    for (const o of d.objs) {
      const x = sec.rect.x + o.x, y = sec.rect.y + o.y;
      if (o.kind === 'fire') out.push({ x: x + 1, y: y - 3, frames: fl, seq: [0, 1, 2, 1, 0, 2, 1, 2], fps: 6, p: 0.3, when: 'always' });
      if (o.kind === 'woodpile') out.push({ x: x + 2, y: y - 19, frames: [S('squirrelanim', 0), S('squirrelanim', 1), S('squirrelanim', 2)], seq: [0, 0, 0, 1, 1, 0, 0, 2, 2, 2, 0, 0, 1], fps: 1.6, p: 0.2, when: 'day' });
    }
    // Reh auf der Lichtung (an einem festen, freien Platz)
    if (sec.type === 'lichtung') {
      const blk = blockedBoxes(sec.c, sec.r);
      const deerF = [S('deer', 0), S('deer', 1), S('deer', 2)];
      let done = false;
      for (let y = 70; y <= CH - 8 && !done; y += 4)
        for (let x = 30; x <= CW - 30 && !done; x += 6) {
          const cx = sec.c * CW + x, cy = sec.r * CH + y;
          const box = { x0: cx - 16, x1: cx + 16, y0: cy - 24, y1: cy + 3 };
          if (stream(cx, cy).d < stream(cx, cy).hw + 12 || pathDist(cx, cy) < PATH_HW + 6) continue;
          if (blk.some((b) => overlaps(b, box))) continue;
          out.push({ x: cx + ox, y: cy + oy, frames: deerF, seq: [1, 1, 1, 1, 0, 0, 2, 0, 1, 1, 1, 1, 1, 0], fps: 0.7, p: sec.r * 0.37, when: 'day' });
          done = true;
        }
    }
  }
  // Farne wiegen sich im Wind (am Ufer)
  const sw = [S('fernsway', 0), S('fernsway', 1), S('fernsway', 2)];
  const { C, R } = gridDims(scene);
  for (let r = 0; r < R; r++)
    for (let k = streamK(-ox); k <= streamK(W - ox); k++) {
      const rr = rng(`wald:sway:${k}:${r}`);
      const c = Math.floor(streamX(k, r * CH + 50) / CW);
      if (c < 0 || c >= C) continue;
      const blk = blockedBoxes(c, r);
      for (let j = 0; j < 3; j++) {
        const y = r * CH + 16 + j * 38 + int(rr, 0, 10), sx = streamX(k, y), hw = streamHW(y);
        const x = sx + (rr() < 0.5 ? -1 : 1) * (hw + 6 + int(rr, 0, 4));
        if (pathDist(x, y) <= PATH_HW + 4) continue;
        const box = { x0: x - 12, x1: x + 12, y0: y - 17, y1: y + 3 };
        if (blk.some((b) => overlaps(b, box))) continue;
        out.push({ x: x + ox, y: y + oy, frames: sw, seq: [1, 0, 1, 2], fps: 0.9, p: rr(), when: 'always' });
      }
    }
  return out.filter((q) => q.x > -16 && q.x < W + 16 && q.y > 2 && q.y < H + 24);
}

// --- Boden (kachelweise gecacht, rein in den Inhaltskoordinaten) ------------------------------------

/** Sonnige Lichtungen (heller, gelbgrüner) – Ellipse pro Zelltyp, lokal. */
function clearingOf(c, r) {
  const t = cellType(c, r);
  if (t === 'lichtung') return { x: 76, y: 70, rx: 62, ry: 40 };
  if (t === 'huette') return { x: 76, y: 78, rx: 70, ry: 40 };
  if (t === 'rastplatz') return { x: 76, y: 72, rx: 48, ry: 30 };
  return null;
}

const FT = 64; // Kachelgröße Boden (Inhaltskoordinaten)
const GRID_F = 20; // Raster der gezielt gesetzten Bodendetails

const hash2 = (x, y, s) => noise(x, y, s);

function fillFloor(tx, ty, t) {
  const X0 = tx * FT, Y0 = ty * FT;
  const clear = [];
  for (let r = Math.floor(Y0 / CH) - 1; r <= Math.floor((Y0 + FT - 1) / CH) + 1; r++)
    for (let c = Math.floor(X0 / CW) - 1; c <= Math.floor((X0 + FT - 1) / CW) + 1; c++) {
      const cl = clearingOf(c, r);
      if (cl) clear.push({ ...cl, x: c * CW + cl.x, y: r * CH + cl.y });
    }
  const kOf = new Int32Array(FT);
  for (let lx = 0; lx < FT; lx++) kOf[lx] = streamK(X0 + lx);
  const kMin = kOf[0], kMax = kOf[FT - 1];
  const sxOf = new Float64Array(kMax - kMin + 1);
  const pyOf = new Float64Array(FT);
  let pyRow = null;
  const put = (x, y, col) => {
    const lx = x - X0, ly = y - Y0;
    if (lx < 0 || ly < 0 || lx >= FT || ly >= FT) return;
    const i = (ly * FT + lx) * 4;
    t[i] = col[0]; t[i + 1] = col[1]; t[i + 2] = col[2]; t[i + 3] = 255;
  };
  for (let ly = 0; ly < FT; ly++) {
    const cy = Y0 + ly;
    const prow = rowOf(cy), onPathRow = hasPath(prow);
    if (onPathRow && pyRow !== prow) { for (let lx = 0; lx < FT; lx++) pyOf[lx] = pathY(X0 + lx, prow); pyRow = prow; }
    for (let k = kMin; k <= kMax; k++) sxOf[k - kMin] = streamX(k, cy);
    const hw = streamHW(cy);
    const v52 = vrow(52, 11, cy), v22 = vrow(22, 12, cy), v9 = vrow(9, 13, cy), v14 = vrow(14, 14, cy);
    for (let lx = 0; lx < FT; lx++) {
      const cx = X0 + lx;
      // große ruhige Tonflächen (klare Kanten, keine Körnung)
      const m = v52(cx) * 0.68 + v22(cx) * 0.32;
      let col = m < 0.37 ? G.dk : m < 0.64 ? G.base : m < 0.8 ? G.lt : G.sun;
      // Lichtung: sonnig, mit unregelmäßigem Rand
      for (const cl of clear) {
        const dd = ((cx - cl.x) / cl.rx) ** 2 + ((cy - cl.y) / cl.ry) ** 2 + (v14(cx) - 0.5) * 0.3;
        if (dd < 1) { col = dd < 0.42 ? G.sun : dd < 0.8 ? G.lt : (col === G.dk ? G.base : col); break; }
      }
      // Weg: klare Kanten (dunkle Randlinie innen, grüner Saum außen)
      if (onPathRow) {
        const pd = Math.abs(cy - pyOf[lx]), hwp = PATH_HW + (v9(cx) - 0.5) * 1.6;
        if (pd <= hwp + 1) {
          if (pd > hwp) col = G.dk;
          else if (pd > hwp - 1) col = P.weg[1];
          else {
            col = P.weg[2];
            if (cy < pyOf[lx] && pd > hwp - 2.2) col = P.weg[3]; // oberer Rand heller (Licht)
            else if (cy > pyOf[lx] && pd > hwp - 2) col = mix(P.weg[2], P.weg[1], 0.55);
          }
        }
      }
      // Bach: Wasser, Moosufer
      const sdx = cx - sxOf[kOf[lx] - kMin], sd = Math.abs(sdx);
      if (sd <= hw + 2.5) {
        if (sd <= hw) {
          col = P.wasser[2];
          if (sd > hw - 1.6 || (sdx < 0 && sd > hw - 3)) col = P.wasser[1];
          else if (noise(cx, Math.floor(cy / 6), 31) > 0.93 && cy % 6 < 3) col = P.wasser[3];
          else if (noise(cx, cy, 33) > 0.996) col = P.wasser[4];
        } else if (sd <= hw + 1.4) col = sdx < 0 ? P.weg[1] : mix(P.weg[1], P.weg[2], 0.4);
        else col = G.dk;
      }
      const i = (ly * FT + lx) * 4;
      t[i] = col[0]; t[i + 1] = col[1]; t[i + 2] = col[2]; t[i + 3] = 255;
    }
  }
  // Gezielt gesetzte Details: Grasbüschel, Blümchen, Klee, Steine, Moosflecken
  const gx0 = Math.floor((X0 - 12) / GRID_F), gx1 = Math.floor((X0 + FT + 12) / GRID_F);
  const gy0 = Math.floor((Y0 - 12) / GRID_F), gy1 = Math.floor((Y0 + FT + 12) / GRID_F);
  for (let gy = gy0; gy <= gy1; gy++)
    for (let gx = gx0; gx <= gx1; gx++) {
      const rnd = hash2(gx, gy, 201);
      if (rnd > 0.78) continue;
      const x = gx * GRID_F + 3 + Math.floor(hash2(gx, gy, 202) * (GRID_F - 6)), y = gy * GRID_F + 5 + Math.floor(hash2(gx, gy, 203) * (GRID_F - 8));
      const st = stream(x, y);
      if (st.d < st.hw + 4 || pathDist(x, y) < PATH_HW + 3) continue;
      let sunny = false;
      for (const cl of clear) if (((x - cl.x) / cl.rx) ** 2 + ((y - cl.y) / cl.ry) ** 2 < 0.9) { sunny = true; break; }
      const k = hash2(gx, gy, 204), pk = sunny ? 0.28 : 0.1;
      if (k < 0.44 - pk * 0.3) tuftAt(put, x, y, hash2(gx, gy, 205));
      else if (k < 0.44 + pk) flowerAt(put, x, y, Math.floor(hash2(gx, gy, 206) * 4), hash2(gx, gy, 207) < 0.5);
      else if (k < 0.62 + pk) cloverAt(put, x, y);
      else if (k < 0.7 + pk) stoneAt(put, x, y);
      else if (k < 0.8 + pk && !sunny) mossAt(put, x, y);
    }
}

function tuftAt(put, x, y, h) {
  const bl = [[-3, 3, -1], [-1, 5, 0], [1, 4, 1], [3, 3, 1], [h < 0.5 ? -4 : 4, 2, h < 0.5 ? -1 : 1]];
  for (const [dx, len, lean] of bl) for (let i = 0; i < len; i++) put(x + dx + (i >= len - 2 ? lean : 0), y - i, i === len - 1 ? P.gras[4] : i < 2 ? P.gras[1] : P.gras[3]);
  for (let dx = -3; dx <= 3; dx++) put(x + dx, y + 1, P.gras[1]);
}
function flowerAt(put, x, y, kind, pair) {
  const R = [P.weiss, P.gelb, P.rosa, P.lila][kind];
  const one = (fx, fy) => {
    put(fx, fy + 3, P.gras[1]); put(fx, fy + 2, P.gras[1]); put(fx - 1, fy + 3, P.gras[3]);
    put(fx - 1, fy, R[3]); put(fx + 1, fy, R[2]); put(fx, fy - 1, R[4]); put(fx, fy + 1, R[2]); put(fx, fy, P.gelb[3]);
  };
  one(x, y);
  if (pair) one(x + 5, y + 2);
}
function cloverAt(put, x, y) {
  for (const [dx, dy] of [[-3, 0], [0, -1], [3, 1], [-1, 2]]) { put(x + dx, y + dy, P.gras[4]); put(x + dx + 1, y + dy, P.gras[3]); put(x + dx, y + dy + 1, P.gras[1]); put(x + dx + 1, y + dy + 1, P.gras[1]); }
}
function stoneAt(put, x, y) {
  for (const [dx, dy] of [[-2, -1], [-1, -1], [0, -1], [1, -1], [-3, 0], [2, 0], [-3, 1], [2, 1], [-2, 2], [-1, 2], [0, 2], [1, 2]]) put(x + dx, y + dy, P.stein[0]);
  for (const [dx, dy, c] of [[-2, 0, 3], [-1, 0, 4], [0, 0, 3], [1, 0, 2], [-2, 1, 2], [-1, 1, 2], [0, 1, 1], [1, 1, 1]]) put(x + dx, y + dy, P.stein[c]);
  put(x - 1, y - 1, P.moos[3]); put(x, y - 1, P.moos[2]);
}
function mossAt(put, x, y) {
  const rows = [[-3, 3], [-4, 4], [-4, 4], [-3, 3]];
  rows.forEach(([a, b], j) => { for (let dx = a; dx <= b; dx++) put(x + dx, y - 1 + j, j === 0 ? P.moos[3] : j === 3 ? P.moos[1] : P.moos[2]); });
  put(x - 2, y, P.moos[4]); put(x, y - 1, P.moos[4]); put(x + 2, y + 1, P.moos[3]);
}

const floorLayer = tileLayer(FT, fillFloor, { max: 700 });

// --- Hintergrund ---------------------------------------------------------------------------------

/** Kleine Steine mit Outline und Licht oben links (Trittsteine, Ufer, Pfade). */
function stone(b, x, y, rx, ry, moss) {
  b.ellipse(x + 1, y + 1, rx + 0.8, ry + 0.8, SHADOW_RGB, 90);
  b.ellipse(x, y, rx + 0.6, ry + 0.6, P.stein[0]);
  b.ellipse(x, y, rx, ry, P.stein[2]);
  b.ellipse(x + 0.6, y + 0.6, rx * 0.7, ry * 0.6, P.stein[1]);
  b.ellipse(x - rx * 0.3, y - ry * 0.35, rx * 0.5, ry * 0.4, P.stein[3]);
  b.set(Math.round(x - rx * 0.5), Math.round(y - ry * 0.5), P.stein[4]);
  if (moss) { b.set(Math.round(x - rx * 0.2), Math.round(y - ry * 0.9), P.moos[3]); b.set(Math.round(x + rx * 0.2), Math.round(y - ry * 0.8), P.moos[2]); }
}

function paintForest(scene) {
  const { W, H, ox, oy } = scene;
  const b = new Buf(W, H);
  const halos = [], fireflies = [];
  const { C, R } = gridDims(scene);
  floorLayer.blit(b, ox, oy);
  const W2 = (cx, cy) => [cx + ox, cy + oy];
  const skip = wetSkip(ox, oy);

  // Baumschatten (flach, grau-lila, nach rechts unten)
  const shadowOf = (cx, base, t) => {
    const rxs = t.kind === 'giant' ? 46 : t.kind === 'spruce' ? t.w * 0.46 : t.w * 0.44, rys = t.kind === 'giant' ? 10 : 6.2;
    const x = cx + ox + Math.round(rxs * 0.28), y = base + oy + 1;
    for (let py = Math.floor(y - rys); py <= Math.ceil(y + rys); py++)
      for (let px = Math.floor(x - rxs); px <= Math.ceil(x + rxs); px++) {
        const d = Math.hypot((px + 0.5 - x) / rxs, (py + 0.5 - y) / rys);
        if (d < 1 && !skip(px, py)) b.mixAt(px, py, SHADOW_RGB, 0.34);
      }
  };
  for (let r = 0; r <= R; r++) for (let c = 0; c < C; c++) for (const t of treesOf(c, r)) shadowOf(c * CW + t.x, r * CH + t.base, t);
  for (const t of frameTrees(C, R, -ox, W - ox, -oy, H - oy)) shadowOf(t.x, t.y, { kind: t.kind, w: treeDims(t.kind, t.v).w });

  // Hütte: Trampelplatz, Trittplatten, Feuerstelle
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r);
    const hut = d.objs.find((o) => o.kind === 'hut'), fire = d.objs.find((o) => o.kind === 'fire');
    const patch = (cx, cy, rx, ry, seed) => {
      for (let py = Math.floor(cy - ry - 2); py <= Math.ceil(cy + ry + 2); py++)
        for (let px = Math.floor(cx - rx - 2); px <= Math.ceil(cx + rx + 2); px++) {
          const d0 = Math.hypot((px + 0.5 - cx) / rx, (py + 0.5 - cy) / ry) + (vnoise(px, py, 6, seed) - 0.5) * 0.3;
          if (d0 > 1.12 || skip(px, py)) continue;
          if (d0 >= 1) b.set(px, py, G.dk);
          else if (d0 > 0.88) b.set(px, py, P.weg[1]);
          else b.set(px, py, py < cy - ry * 0.35 ? P.weg[3] : py > cy + ry * 0.4 ? mix(P.weg[2], P.weg[1], 0.5) : P.weg[2]);
        }
    };
    if (hut) { const [hx, hy] = [sec.rect.x + hut.x, sec.rect.y + hut.y]; patch(hx + 6, hy + 3, 26, 5.4, 4); }
    if (fire) {
      const [fx, fy] = [sec.rect.x + fire.x, sec.rect.y + fire.y];
      patch(fx, fy + 2, 24, 8.5, 5);
      for (const [dx, dy] of [[-18, 4], [-6, 6], [10, 5], [20, 2], [-14, -2]]) stone(b, fx + dx, fy + dy, 1.8, 1.2, false);
    }
    if (hut && fire) {
      const [hx, hy, fx, fy] = [sec.rect.x + hut.x, sec.rect.y + hut.y, sec.rect.x + fire.x, sec.rect.y + fire.y];
      for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5; stone(b, Math.round(hx + 4 + (fx - hx - 12) * u + (noise(i, 3, 91) - 0.5) * 3), Math.round(hy + 6 + (fy - hy - 8) * u), 3.2, 1.8, i % 2 === 0); }
    }
  }
  // Beete unter allen Stellplätzen
  for (const sp of scene.spots) {
    const p = bedPlan(sp, scene);
    if (!p.bed) continue;
    const rnd = rng(`wald:bedseed:${sp.x - ox}:${sp.y - oy}`);
    paintBed(b, sp.x, sp.y, { seed: Math.floor(rnd() * 1e6), skip, ...p.bed });
    if (p.bed.pebbles) for (const dx of [-8, 6]) stone(b, sp.x + dx, sp.y + 1, 1.8, 1.2, true);
  }
  // Ufersteine und Wasserglanz
  {
    const yA = -oy - 2, yB = H - oy + 2;
    for (let k = streamK(-ox); k <= streamK(W - ox); k++)
      for (let cy = yA; cy < yB; cy += 4) {
        const rr = rng(`wald:bank:${k}:${cy}`);
        const sx = streamX(k, cy), hw = streamHW(cy);
        if (rr() < 0.28) {
          const side = rr() < 0.5 ? -1 : 1;
          const [x, y] = W2(sx + side * (hw + 2 + int(rr, 0, 1)), cy);
          stone(b, x, y, 2 + rr() * 1.6, 1.4 + rr() * 0.7, rr() < 0.5);
        }
      }
  }
  // Trittsteine quer durch den Bach (Reihen ohne Weg/Brücke)
  for (let k = streamK(-ox); k <= streamK(W - ox); k++)
    for (let r = Math.floor(-oy / CH) - 1; r <= Math.floor((H - oy) / CH) + 1; r++) {
      if (hasPath(r)) continue;
      const rr = rng(`wald:cross:${k}:${r}`);
      if (rr() > 0.85) continue;
      const y0 = r * CH + 30 + int(rr, 0, 50), n = 5;
      for (let i = 0; i < n; i++) {
        const yy = y0 + (i % 2 ? 1 : -1) * (rr() < 0.5 ? 1 : 0), sx = streamX(k, yy), hw = streamHW(yy);
        const [x, y] = W2(sx + Math.round(((i - (n - 1) / 2) / ((n - 1) / 2)) * (hw + 2)), yy);
        b.ellipse(x, y + 2, 4.4, 1.6, P.wasser[1], 140);
        stone(b, x, y, 3.4, 2.2, i % 2 === 1);
      }
    }
  // Lichthöfe: Hütte, Feuer
  for (const s of scene.sections) {
    const d = cellData(s.c, s.r);
    for (const o of d.objs) {
      const x = s.rect.x + o.x, y = s.rect.y + o.y;
      if (o.kind === 'fire') halos.push({ x, y: y - 6, r: 44, rgb: [255, 140, 60], a: 0.28 });
    }
  }
  // Nebel nur nachts (zart, über dem Bach)
  const mist = [];
  for (let k = streamK(-ox); k <= streamK(W - ox); k++)
    for (let r = Math.floor(-oy / CH); r <= Math.floor((H - oy) / CH); r++) {
      const rr = rng(`wald:fog:${k}:${r}`);
      const cy = r * CH + int(rr, 20, CH - 20), sx = streamX(k, cy);
      const [x, y] = W2(sx, cy);
      mist.push({ x, y: y + 2, rx: 40 + int(rr, 0, 24), ry: 10 + int(rr, 0, 5), rgb: [210, 232, 236], a: 0, aNight: 0.2 });
    }
  // Glitzern auf dem Wasser
  const glints = [], smoke = [], flicker = [];
  for (let k = streamK(-ox); k <= streamK(W - ox); k++)
    for (let cy = -oy; cy < H - oy; cy += 10) {
      const rr = rng(`wald:glint:${k}:${cy}`);
      if (rr() < 0.6) continue;
      const sx = streamX(k, cy), hw = streamHW(cy);
      const [x, y] = W2(sx + int(rr, -hw + 2, hw - 2), cy);
      if (x > 0 && x < W) glints.push({ x, y, p: rr() * 6.28 });
    }
  for (const sec of scene.sections) {
    const d = cellData(sec.c, sec.r);
    for (const o of d.objs) {
      const x = sec.rect.x + o.x, y = sec.rect.y + o.y;
      if (o.kind === 'hut') smoke.push({ x: x + 22, y: y - 77, p: 0.1, n: 9, h: 36, a: 0.7 });
      if (o.kind === 'fire') { smoke.push({ x: x + 1, y: y - 13, p: 0.55, n: 4, h: 24, a: 0.3, rgb: [170, 170, 176] }); flicker.push({ x, y: y - 6, r: 50, rgb: [255, 150, 70], a: 0.22, p: sec.c * 2 + sec.r }); }
    }
  }
  // Schmetterlinge nur an Blumenflecken (tags)
  const critters = [];
  for (const sec of scene.sections) {
    const fl = flowerPatches(sec.c, sec.r);
    fl.forEach((f, k) => {
      if (k > 1) return;
      critters.push({ x: sec.rect.x + f.x, y: sec.rect.y + f.y - 8, p: f.v * 1.7 + sec.c, rgb: k ? [255, 232, 140] : [236, 240, 250], rgb2: k ? [230, 170, 70] : [168, 190, 230] });
    });
  }
  // Glühwürmchen (nur nachts sichtbar): am Bach und auf den Lichtungen
  const rf = rng(`wald:ff:${W}:${H}:${ox}:${oy}`);
  const nff = Math.min(22, Math.max(8, Math.round((W * H) / 4200)));
  for (let k = 0; k < nff; k++) {
    let x = int(rf, 8, W - 8), y = int(rf, 12, H - 8);
    if (k % 3 === 0) { const s = stream(x - ox, y - oy); if (s.sx + ox > 0 && s.sx + ox < W) x = s.sx + ox + int(rf, -16, 16); }
    fireflies.push({ x, y, p: rf() * Math.PI * 2 });
  }

  const { canvas, glow } = b.finish();
  const fx = { fireflies, critters, glints, motes: [], leaves: [], smoke, flicker, anim: animItems(scene) };
  const edges = [
    { side: 'top', size: 34, rgb: [214, 238, 200], a: 0.16, aNight: 0.1 }, // Dunst im Hintergrund
    { side: 'left', size: 20, rgb: [40, 40, 80], a: 0.2, aNight: 0.16 },
    { side: 'right', size: 20, rgb: [40, 40, 80], a: 0.2, aNight: 0.16 },
    { side: 'bottom', size: 24, rgb: [40, 40, 80], a: 0.24, aNight: 0.18 },
  ];
  return { canvas, glow, halos, beams: [], mist, edges, fx, outside: [46, 94, 56] };
}
