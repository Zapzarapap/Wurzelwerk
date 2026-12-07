// Pflanzenhandlung („Wurzelwerk 2“, Stil „Cozy Chunky“, art/STYLE2.md) – ein gemütlicher Fachwerk-Pflanzenladen
// als „Puppenhaus“ im Querschnitt. API und Engine-Regeln: docs/SZENEN.md. Sprites: pflanzenhandlung_art.js,
// Palette: pflanzenhandlung_kit.js.
//
// Jeder Abschnitt ist ein Zimmer (160×200 Welt-Pixel). Zimmer 0 ist der Laden (Schaufenster mit Hängeschild,
// Wandregale, Hängeampel, Theke mit Kasse, Gießstation, Katzenkorb). Danach wächst das Haus im Wechsel um
// Leseecke, Werkstatt, Wintergarten und Treppenhaus – nach oben (Etagen) und zur Seite (Anbauten).
// Stellplätze auf verschiedenen Höhen (Fensterbank, Regalbretter, Hängeampeln, Theke, Ständer, Boden, Stufen);
// jeder hat ein Kontaktteil (flacher grau-lila Schatten, oft Untersetzer/Matte), Töpfe stehen *auf* dem Möbel.
// Außen: Fachwerk-Außenwände mit Efeu (am Boden verwurzelt), Ziegeldach lila-braun mit Moos, Gaube mit
// Blumenkasten, Schornstein; Nachbarhäuser (Putz/Fachwerk, Fensterläden, Blumenkästen, nachts erleuchtete
// Fenster), Gehweg mit klaren Fugen, Bordstein, Kopfsteinstraße, Laternen, Bank, Fahrrad, Kreideschilder;
// Himmel mit sauberen Wolken, Hügel mit Bäumen (am Hang verankert). Kein Dithering, keine Körnung.
// Nacht: warmes Innenlicht (Lampen, Lichterketten, Fenster) vor blauvioletter Gasse.
import { Buf, mix } from '../scenekit/draw.js';
import { gridSequence } from '../scenekit/engine.js';
import { rng, hashString, pick } from '../scenekit/rng.js';
import { RG, SHADOW, h01, mixc } from './pflanzenhandlung_kit.js';
import { S, SIZE, boxOf, hangSign, shopSign, tools, chalkMenu, RW, RH, CEIL, WALL, SLAB, ROOF, GROUND, PAD } from './pflanzenhandlung_art.js';

export { RW, RH };
const K = RG;
const GRID = { cw: RW, ch: RH, aspect: 1.25, start: [1, 1] };
const OUTER = 10; // Fachwerk-Außenwand neben den Randzimmern

// --- Stellplätze (lokal im Zimmer; z lokal, Engine addiert rect.y) ------------------------------------
// Wand-z: Hängeampel 4, Fensterbank 8, Regalebenen gestaffelt (Brett liegt vor den Pflanzen der Ebene
// darunter). Boden: z = y. shadow:false → der Renderer malt keinen Standardstrich; Kontaktteile übernehmen.
const SPOTS = {
  laden: [
    ...[24, 44, 64].map((x) => ({ x, y: 92, z: 8, kind: 'sill' })),
    { x: 86, y: 38, z: 4, kind: 'hang' },
    ...[105, 124, 143].map((x) => ({ x, y: 46, z: 15, kind: 'shelf' })),
    ...[105, 124, 143].map((x) => ({ x, y: 78, z: 11, kind: 'shelf' })),
    { x: 142, y: 150, z: 176.2, kind: 'counter' },
    { x: 62, y: 140, z: 156.2, kind: 'stand' },
    { x: 76, y: 168, kind: 'floor' }, { x: 46, y: 172, kind: 'floor' }, { x: 72, y: 188, kind: 'floor' },
    { x: 104, y: 192, kind: 'floor' }, { x: 134, y: 192, kind: 'floor' },
  ],
  nook: [
    { x: 22, y: 44, z: 14, kind: 'shelf' }, { x: 44, y: 72, z: 12, kind: 'shelf' }, { x: 26, y: 100, z: 10, kind: 'shelf' },
    { x: 82, y: 84, z: 8, kind: 'sill' }, { x: 104, y: 84, z: 8, kind: 'sill' },
    { x: 138, y: 36, z: 4, kind: 'hang' },
    { x: 96, y: 146, z: 160.2, kind: 'table' },
    { x: 18, y: 140, kind: 'floor' }, { x: 16, y: 178, kind: 'floor' }, { x: 42, y: 188, kind: 'floor' },
    { x: 70, y: 180, kind: 'floor' }, { x: 122, y: 192, kind: 'floor' }, { x: 146, y: 188, kind: 'floor' },
  ],
  potting: [
    { x: 20, y: 104, z: 122.2, kind: 'bench' }, { x: 42, y: 104, z: 122.2, kind: 'bench' }, { x: 64, y: 104, z: 122.2, kind: 'bench' },
    { x: 26, y: 66, z: 12, kind: 'shelf' }, { x: 54, y: 66, z: 12, kind: 'shelf' },
    { x: 96, y: 36, z: 4, kind: 'hang' },
    { x: 144, y: 116, z: 164.1, kind: 'ladder' }, { x: 128, y: 136, z: 164.2, kind: 'ladder' }, { x: 112, y: 156, z: 164.3, kind: 'ladder' },
    { x: 20, y: 150, kind: 'floor' }, { x: 72, y: 150, kind: 'floor' }, { x: 46, y: 170, kind: 'floor' },
    { x: 22, y: 188, kind: 'floor' }, { x: 84, y: 188, kind: 'floor' }, { x: 148, y: 186, kind: 'floor' },
  ],
  glass: [
    ...[24, 56, 104, 136].map((x) => ({ x, y: 96, z: 8, kind: 'sill' })),
    { x: 30, y: 38, z: 4, kind: 'hang' }, { x: 80, y: 30, z: 4, kind: 'hang' }, { x: 130, y: 38, z: 4, kind: 'hang' },
    { x: 16, y: 140, kind: 'floor' }, { x: 44, y: 152, kind: 'floor' }, { x: 72, y: 134, kind: 'floor' },
    { x: 146, y: 146, kind: 'floor' }, { x: 20, y: 184, kind: 'floor' }, { x: 52, y: 190, kind: 'floor' },
    { x: 90, y: 190, kind: 'floor' }, { x: 146, y: 188, kind: 'floor' },
  ],
  stairs: [
    { x: 38, y: 85, z: 8, kind: 'step' }, { x: 74, y: 58, z: 8, kind: 'step' }, { x: 110, y: 31, z: 8, kind: 'step' },
    { x: 24, y: 150, kind: 'floor' }, { x: 84, y: 140, kind: 'floor' }, { x: 146, y: 140, kind: 'floor' },
    { x: 52, y: 170, kind: 'floor' }, { x: 110, y: 162, kind: 'floor' }, { x: 20, y: 188, kind: 'floor' },
    { x: 80, y: 188, kind: 'floor' }, { x: 116, y: 192, kind: 'floor' }, { x: 144, y: 186, kind: 'floor' },
  ],
};
const ORDER = ['nook', 'potting', 'glass', 'stairs'];

let seq = [];
const cellOf = (i) => {
  if (i >= seq.length) seq = gridSequence(Math.max(i + 1, seq.length * 2, 16), GRID);
  return seq[i];
};

// Tapeten-Themen pro Zimmer (Wandrampe, Muster, Vertäfelung, Teppich)
export const THEMES = [
  { wall: 'creme', paper: 'sprig', wains: 'salbei', rug: 'oval', rugCols: ['terra', 'creme'] },
  { wall: 'salbei', paper: 'stripe', wains: 'holz', rug: 'kilim', rugCols: ['rot', 'creme'] },
  { wall: 'rose', paper: 'dot', wains: 'salbei', rug: 'round', rugCols: ['petrol', 'creme'] },
  { wall: 'ocker', paper: 'diamond', wains: 'dunkelholz', rug: 'runner', rugCols: ['rosa', 'creme'] },
  { wall: 'petrol', paper: 'stripe', wains: 'holz', rug: 'oval', rugCols: ['ocker', 'creme'] },
];

/** Zimmer i: Typ, Spiegelung, Thema – nur von i abhängig. */
export function roomInfo(i) {
  const [c, r] = cellOf(i);
  const rr = rng(`ph:room:${i}`);
  // je vier Zimmer kommen alle Typen einmal vor, in gemischter Reihenfolge
  const block = Math.floor((i - 1) / ORDER.length), br = rng(`ph:block:${block}`);
  const perm = [...ORDER].map((t) => [br(), t]).sort((a, z) => a[0] - z[0]).map((x) => x[1]);
  if (block === 0) perm.sort((a, z) => ORDER.indexOf(a) - ORDER.indexOf(z)); // Start immer: Leseecke, Werkstatt …
  const type = i === 0 ? 'laden' : perm[(i - 1) % ORDER.length];
  const mirror = i === 0 ? false : rr() < 0.5;
  const theme = i === 0 ? 0 : 1 + ((i - 1 + Math.floor((i - 1) / ORDER.length)) % (THEMES.length - 1));
  return { c, r, type, mirror, theme, seed: hashString(`ph:${i}`) };
}

export default {
  id: 'pflanzenhandlung',
  anchor: 'bottom',
  pad: PAD,
  minSections: 1,
  maxFill: 6,

  section(i) {
    const info = roomInfo(i);
    const mx = (x) => (info.mirror ? RW - x : x);
    const spots = SPOTS[info.type].map((s) => ({ ...s, x: mx(s.x), z: s.z ?? s.y, shadow: false }));
    // Zimmer wachsen nach oben (Etagen) und zur Seite
    return { rect: { x: info.c * RW, y: -(info.r + 1) * RH, w: RW, h: RH }, ...info, spots };
  },

  pieces(scene) {
    const out = [];
    for (const s of scene.sections) furnish(s, out, scene);
    contactPieces(scene, out);
    streetPieces(scene, out);
    return out;
  },

  sprite(p) {
    return S(p.kind, p.v ?? 0, p);
  },

  paint(scene) {
    const { W, H } = scene;
    const b = new Buf(W, H);
    const halos = [], beams = [], smoke = [], anim = [], flicker = [], glints = [];
    const groundY = scene.content.y1 - GROUND;
    const ex = { halos, smoke, anim, flicker, glints };
    paintExterior(b, scene, groundY, ex);
    for (const s of scene.sections) {
      const room = paintRoom(s, scene);
      b.queue.push(['room', room, s]);
      const wx = (x) => s.rect.x + (s.mirror ? RW - x : x);
      for (const h of room.halos) halos.push({ ...h, x: wx(h.x), y: s.rect.y + h.y });
      for (const bm of room.beams) beams.push({ ...bm, pts: bm.pts.map(([x, y]) => [wx(x), s.rect.y + y]) });
      for (const a of room.anim) anim.push({ ...a, x: wx(a.x), y: s.rect.y + a.y });
      for (const f of room.flicker) flicker.push({ ...f, x: wx(f.x), y: s.rect.y + f.y });
      // warmer Raumschein nachts
      halos.push({ x: s.rect.x + RW / 2, y: s.rect.y + 124, r: 100, rgb: [255, 170, 90], a: 0.09 });
    }
    paintRoofs(b, scene, halos, ex);
    const res = finishWithRooms(b);
    // Innenräume werden nachts warm gegradet (Lampenlicht), draußen bleibt es blau
    const indoor = scene.sections.map((s) => ({ x: s.rect.x, y: s.rect.y, w: RW, h: RH }));
    const edges = [
      { side: 'top', size: 26, rgb: [214, 228, 248], a: 0.2, aNight: 0.08 },
      { side: 'bottom', size: 12, rgb: [40, 30, 60], a: 0.22, aNight: 0.3 },
      { side: 'left', size: 12, rgb: [40, 30, 60], a: 0.16, aNight: 0.26 },
      { side: 'right', size: 12, rgb: [40, 30, 60], a: 0.16, aNight: 0.26 },
    ];
    return {
      ...res, halos, beams, indoor, indoorWarm: [232, 180, 132], sky: true, skySeed: 11, outside: [60, 48, 72], edges,
      fx: { smoke, anim, flicker, glints },
    };
  },
};

function houseSpan(scene) {
  return { x0: scene.content.x0 + PAD.left, x1: scene.content.x1 - PAD.right };
}

// =====================================================================================================
// Möbel, Deko, Kontaktteile (rein)
// =====================================================================================================

/** Teil in Zimmer-Koordinaten (lx, ly, lz) → Welt; spiegelt mit dem Zimmer. */
const put = (s, kind, lx, ly, lz, extra = {}) => ({
  ...extra, kind, x: s.rect.x + (s.mirror ? RW - lx : lx), y: s.rect.y + ly, z: s.rect.y + lz, flip: !!extra.flip !== s.mirror,
});

/** Deko auf freien Spots, je nach Art: [Wahrscheinlichkeit, Liste]. 'g:' Deko-Gruppen, 'x:' große Teile, sonst Requisiten. */
const FREE = {
  sill: [0.8, ['g:0', 'g:4', 'candle', 'teacup', 'books', 'sprayer', 'jar', 'g:6', 'g:7', 'candle']],
  shelf: [0.88, ['g:1', 'g:2', 'g:3', 'g:5', 'g:7', 'bookpile', 'jar', 'potstack', 'stand', 'g:0', 'g:4', 'candle']],
  counter: [0, []],
  table: [1, ['teacup', 'candle', 'books', 'g:4', 'g:1']],
  bench: [0.85, ['potstack', 'soilbox', 'sprayer', 'can', 'jar', 'g:6', 'g:2']],
  ladder: [0.7, ['potstack', 'jar', 'can', 'books', 'g:2', 'g:6']],
  step: [0.75, ['potstack', 'candle', 'books', 'can', 'g:5', 'g:7']],
  stand: [1, ['potstack', 'jar', 'g:2']],
  floor: [0.78, ['can', 'sack', 'crate', 'potstack', 'stool', 'soilbox', 'books', 'x:bucket', 'x:pouf', 'x:boots', 'x:barrow', 'x:umbrella', 'x:stepl', 'x:soilbin', 'can', 'crate']],
};

function furnish(s, out, scene) {
  const L = SPOTS[s.type];
  const P = (kind, lx, ly, lz, extra) => out.push(put(s, kind, lx, ly, lz, extra));
  const free = new Set(scene.free.filter((f) => f.section === s.index).map((f) => f.key));
  // Deko auf freien Spots (verschwindet, sobald dort eine Pflanze wächst)
  s.spots.forEach((sp, n) => {
    const kind = sp.kind;
    const local = L[n];
    if (kind === 'hang') {
      if (!free.has(sp.key)) {
        // Makramee-Ampel: Schnüre von der Decke zum Topf (hinter der Pflanze)
        out.push({ kind: 'hanger', len: local.y - 8 - CEIL, x: sp.x, y: s.rect.y + CEIL, z: sp.z - 0.05, flip: false });
      } else if (rng(`ph:hang:${sp.key}`)() < 0.9) out.push({ kind: 'p_basket', v: s.index % 2, x: sp.x, y: s.rect.y + CEIL, z: sp.z, flip: false, spot: sp.key });
      return;
    }
    if (!free.has(sp.key)) return;
    if (s.type === 'laden' && kind === 'counter') {
      out.push({ kind: 'bags', v: 1, x: sp.x, y: sp.y, z: sp.z, flip: false, spot: sp.key });
      return;
    }
    const [p, list] = FREE[kind] || FREE.floor;
    const r2 = rng(`ph:free:${s.index}:${local.x}:${local.y}`);
    if (r2() > p) return;
    const name = pick(r2, list);
    const v = Math.floor(r2() * 3);
    const dx = kind === 'floor' ? Math.round((r2() - 0.5) * 6) : 0;
    const x = sp.x + dx, y = sp.y, flip = r2() < 0.5;
    if (name.startsWith('g:')) {
      const gv = Number(name.slice(2));
      out.push({ kind: 'grp', v: gv, x, y, z: sp.z, flip: gv === 6 ? flip : false, spot: sp.key });
    } else if (name.startsWith('x:')) {
      const nm = name.slice(2), vv = nm === 'pouf' || nm === 'catbed' ? v : 0;
      out.push({ kind: nm, v: vv, x, y, z: sp.z, flip, spot: sp.key, yield: true, box: boxOf(nm, x, y) });
    } else {
      const k = 'p_' + name;
      out.push({ kind: k, v, x, y, z: sp.z, flip, spot: sp.key, yield: kind === 'floor', box: boxOf(k, x, y) });
    }
  });

  const yieldPut = (kind, lx, ly, lz, extra) => { const q = put(s, kind, lx, ly, lz, extra); out.push({ ...q, yield: true, box: boxOf(kind, q.x, q.y) }); };
  if (s.type === 'laden') {
    P('board', 124, 78, 10, { v: 0 });
    P('board', 124, 46, 14, { v: 2 });
    P('counter', 124, 176, 176);
    P('register', 114, 150, 176.1);
    P('bags', 100, 150, 176.1, { v: 0 });
    P('bell', 128, 150, 176.1);
    P('pstand', 62, 156, 156, { v: 0 });
    P('sink', 30, 150, 150);
    P('catbed', 20, 190, 190, { v: 1 });
    yieldPut('potrow', 104, 127, 127, { v: 0 });
  } else if (s.type === 'nook') {
    for (const [y, z, v] of [[100, 9, 0], [72, 11, 1], [44, 13, 2]]) P('bookboard', 33, y, z, { v });
    P('lamp', 148, 166, 166);
    P('armchair', 124, 168, 168, { v: (s.theme + 1) % 3, flip: false });
    P('sidetable', 96, 160, 160);
    yieldPut('potrow', 36, 128, 128, { v: 1 });
    yieldPut('p_books', 72, 186, 186, { v: 1 });
  } else if (s.type === 'potting') {
    P('bench', 43, 122, 122);
    P('wallboard', 40, 66, 11);
    P('ladder', 128, 164, 164);
    yieldPut('p_sack', 132, 192, 192, { v: 1 });
  } else if (s.type === 'glass') {
    P('wicker', 118, 166, 166, { flip: false });
    P('roundtable', 92, 170, 170);
    P('p_teacup', 92, 161, 170.1, { v: 1 });
  } else if (s.type === 'stairs') {
    P('bench2', 44, 128, 128);
    P('p_catsit', 34, 120, 128.1, { v: 0 });
  }
}

/**
 * Kontaktteile an jedem Stellplatz: Untersetzer/Matten bleiben immer stehen. Die Pflanzen-Sprites bringen
 * ihren grau-lila Kontaktschatten selbst mit; der flache Szenen-Schatten hängt deshalb am Spot (spot:) und
 * verschwindet, sobald dort eine Pflanze steht – kein doppelter Schatten.
 */
function contactPieces(scene, out) {
  for (const sp of scene.spots) {
    if (sp.kind === 'hang') continue;
    const r = rng(`ph:contact:${sp.section}:${sp.lx}:${sp.ly}`);
    const u = r(), w = Math.floor(r() * 4);
    if (sp.kind === 'floor') {
      if (u < 0.42) out.push({ kind: 'mat', v: w, x: sp.x, y: sp.y + 1, z: sp.z - 0.07, flip: false });
      else {
        out.push({ kind: 'cfloor', v: 0, x: sp.x, y: sp.y, z: sp.z - 0.05, flip: false, spot: sp.key });
      }
    } else {
      out.push({ kind: 'cshelf', v: 0, x: sp.x, y: sp.y, z: sp.z - 0.05, flip: false, spot: sp.key });
    }
  }
}

/** Straßenmöbel und Auslage außen (stabil beim Wachsen: von den Hauskanten aus gezählt). */
function streetPieces(scene, out) {
  const groundY = scene.content.y1 - GROUND;
  const { x0, x1 } = houseSpan(scene);
  const L = [['lamp', 0], ['chalkA', 0], ['bike', 0], ['barrel', 0], ['parkbench', 1], ['lamp', 0], ['chalkA', 2]];
  const Rt = [['buckets', 0], ['lamp', 0], ['parkbench', 0], ['barrel', 0], ['bike', 0], ['chalkA', 1], ['buckets', 2]];
  const place = (list, side) => {
    let x = side < 0 ? x0 - OUTER - 10 : x1 + OUTER + 10;
    list.forEach(([kind, v], k) => {
      const w = kind === 'lamp' ? 14 : SIZE[kind][0];
      x += side * (w / 2 + (k ? 6 : 0));
      const y = groundY + 10 + (kind === 'barrel' || kind === 'buckets' ? 2 : 0) + (k % 2);
      if (x - w / 2 > 2 && x + w / 2 < scene.W - 2) {
        if (kind === 'lamp') out.push({ kind: 'streetlamp', v: 0, x, y: groundY + 14, z: groundY + 14, flip: side < 0 });
        else out.push({ kind, v, x, y, z: y, flip: side > 0 && (kind === 'bike' || kind === 'parkbench') });
      }
      x += side * (w / 2);
    });
  };
  place(L, -1);
  place(Rt, 1);
}

// =====================================================================================================
// Zeichenhilfen (Buf): Formen mit farbiger Outline und Cell-Shading, keine Körnung
// =====================================================================================================

/** Rand-Licht (oben links hell, unten rechts dunkel), k = Saumbreite. */
function rim(x, y, has, k = 2) {
  if (!has(x - 1, y - 1) && !has(x, y - 1) && !has(x - 1, y)) return 4;
  const l = !has(x - 1, y - 1) || !has(x - k, y - k), d = !has(x + 1, y + 1) || !has(x + k, y + k);
  if (l && !d) return 3;
  if (d && !l) return 1;
  return 2;
}

/** Form füllen: inside(x, y) im Rechteck → Outline (ramp[0] bzw. o.oc) + Töne (o.tone → 0..4 oder rgb). */
function shape(b, x0, y0, x1, y1, inside, ramp, o = {}) {
  x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1);
  const W = x1 - x0 + 1, H = y1 - y0 + 1;
  if (W <= 0 || H <= 0) return null;
  const m = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (inside(x + x0, y + y0)) m[y * W + x] = 1;
  const has = (x, y) => { x -= x0; y -= y0; return x >= 0 && y >= 0 && x < W && y < H && m[y * W + x] === 1; };
  const tone = o.tone || ((x, y, h) => rim(x, y, h, o.k ?? 2));
  if (o.outline !== false) {
    const oc = o.oc || ramp[0];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!m[y * W + x]) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(x + x0 + dx, y + y0 + dy)) b.set(x + x0 + dx, y + y0 + dy, oc);
    }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!m[y * W + x]) continue;
    const t = tone(x + x0, y + y0, has);
    b.set(x + x0, y + y0, typeof t === 'number' ? ramp[Math.max(0, Math.min(4, t))] : t);
  }
  return has;
}
const inEll = (cx, cy, rx, ry) => (x, y) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1;
const ell = (b, cx, cy, rx, ry, ramp, o) => shape(b, cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, inEll(cx, cy, rx, ry), ramp, o);
/** Rechteck mit Outline und Licht oben links. */
function box(b, x, y, w, h, ramp, o = {}) {
  return shape(b, x, y, x + w - 1, y + h - 1, (px, py) => px >= x && px < x + w && py >= y && py < y + h, ramp, o);
}
/** Flacher grau-lila Schattenstreifen (Alpha). */
function shadowRect(b, x, y, w, h, a = 0.3) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) b.set(x + i, y + j, SHADOW, Math.round(255 * a));
}
function shadowEll(b, cx, cy, rx, ry, a = 0.32) {
  b.ellipse(cx, cy, rx, ry, SHADOW, Math.round(255 * a * 0.5));
  b.ellipse(cx, cy, rx * 0.7, ry * 0.65, SHADOW, Math.round(255 * a * 0.6));
}

/** Kleines Blatt (Efeu/Blumenkasten): 2-3 px Klumpen mit Outline. */
function leaf(b, x, y, ramp = K.laub, big = false) {
  ell(b, x + 0.5, y + 0.5, big ? 2.1 : 1.6, big ? 1.6 : 1.2, ramp);
}
/** Blüte: Kreuz aus 4 Pixeln + Mitte. */
function blossom(b, x, y, ramp, mid = K.gelb[3]) {
  b.set(x - 1, y, ramp[3]); b.set(x + 1, y, ramp[2]); b.set(x, y - 1, ramp[4]); b.set(x, y + 1, ramp[1]); b.set(x, y, mid);
}

/** Efeu, am Boden (x, yBase) verwurzelt, rankt bis yTop; dx-Spielraum w. */
function ivyClimb(b, x, yBase, yTop, w, seed) {
  const n = w > 8 ? 2 : 1 + (seed % 2);
  for (let k = 0; k < n; k++) {
    const x0 = x + Math.round((k / Math.max(1, n - 1) - 0.5) * (w - 4));
    const top = yTop + Math.round(h01(seed, k, 1) * 18);
    let px = x0;
    for (let y = yBase; y >= top; y--) {
      const sx = x0 + Math.round(Math.sin((y + seed * 3 + k * 7) / 6) * 1.6);
      b.set(sx, y, K.stiel[1]);
      if (Math.abs(sx - px) > 1) b.set((sx + px) >> 1, y, K.stiel[1]);
      px = sx;
    }
    let side = k % 2 ? 1 : -1;
    for (let y = yBase - 3; y >= top + 2; y -= 4 + Math.floor(h01(seed, y, k) * 3)) {
      const sx = x0 + Math.round(Math.sin((y + seed * 3 + k * 7) / 6) * 1.6);
      side = -side;
      const ramp = h01(seed, y, k + 3) < 0.35 ? K.laubK : K.laub;
      leaf(b, sx + side * 2, y, ramp, y > top + 10 && h01(seed, y, k + 9) < 0.55);
    }
  }
}

/** Blumenkasten (Holz) mit Blättern und Blüten, Oberkante bei y. */
function flowerBox(b, x, y, w, seed, cols) {
  for (let i = 0; i < w; i += 3) {
    const lx = x + 1 + i, ly = y - 1 - ((i * 7 + seed) % 3 === 0 ? 1 : 0);
    leaf(b, lx, ly, (i + seed) % 4 === 0 ? K.laubK : K.laub, true);
  }
  // hängende Ranke vorn
  for (let i = 2; i < w - 2; i += 6) { b.set(x + i, y + 4, K.laub[2]); b.set(x + i, y + 5, K.laub[3]); b.set(x + i + 1, y + 5, K.laub[0]); }
  box(b, x, y, w, 4, K.holz);
  for (let i = 1; i < w - 1; i += 7) b.set(x + i, y + 2, K.holz[1]);
  for (let i = 1; i < w - 1; i += 4) blossom(b, x + i + 1, y - 3 - ((i + seed) % 2), K[cols[((i >> 2) + seed) % cols.length]]);
}

// =====================================================================================================
// Außen
// =====================================================================================================

function columnTops(scene) {
  const tops = new Map();
  for (const s of scene.sections) {
    const t = tops.get(s.c);
    if (!t || s.rect.y < t.y) tops.set(s.c, { x: s.rect.x, y: s.rect.y });
  }
  return tops;
}

/** Buf.finish mit Zimmer-Bildern (gespiegelt eingesetzt). */
function finishWithRooms(b) {
  const rooms = b.queue.filter((q) => q[0] === 'room');
  b.queue = b.queue.filter((q) => q[0] !== 'room');
  const late = b.queue.filter((q) => q[3] === 'late');
  b.queue = b.queue.filter((q) => q[3] !== 'late');
  const res = b.finish();
  const ctx = res.canvas.getContext('2d'), g = res.glow.getContext('2d');
  for (const [, room, s] of rooms) {
    for (const [dst, src] of [[ctx, room.canvas], [g, room.glow]]) {
      if (s.mirror) {
        dst.save();
        dst.translate(s.rect.x + RW, s.rect.y);
        dst.scale(-1, 1);
        dst.drawImage(src, 0, 0);
        dst.restore();
      } else dst.drawImage(src, s.rect.x, s.rect.y);
    }
  }
  for (const [art, x, y] of late) {
    if (art?.img) {
      ctx.drawImage(art.img, x - art.ax, y - art.ay);
      if (art.glow) g.drawImage(art.glow, x - art.ax, y - art.ay);
    }
  }
  return res;
}

/** Saubere Pixel-Wolke: Haufen aus Ellipsen mit flachem Boden; oben weiß, Bauch hell, Unterseite bläulich. */
function cloud(b, cx, base, w, h, seed) {
  const rnd = rng(`ph:cl:${seed}`);
  const n = 3 + Math.floor(rnd() * 3), puffs = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const r = h * (0.5 + 0.5 * Math.sin(Math.PI * (0.15 + t * 0.7))) * (0.78 + rnd() * 0.25);
    puffs.push({ x: cx - w / 2 + t * w, y: base - r * 0.6, rx: r * 1.25, ry: r });
  }
  const inside = (x, y) => {
    if (y > base) return false;
    for (const p of puffs) if (((x + 0.5 - p.x) / p.rx) ** 2 + ((y + 0.5 - p.y) / p.ry) ** 2 <= 1) return true;
    return false;
  };
  const W = K.wolke;
  shape(b, cx - w / 2 - h * 1.4, base - h * 1.3, cx + w / 2 + h * 1.4, base, inside, W, {
    oc: W[1],
    tone: (x, y, has) => {
      if (y >= base - 1) return 2;
      if (!has(x, y - 1) || !has(x, y - 2)) return x < cx + w * 0.2 ? 4 : 3;
      if (!has(x + 1, y + 1) && y > base - h * 0.6) return 2;
      return 3;
    },
  });
}

function paintClouds(b, scene, groundY) {
  const { W } = scene, ox = scene.ox;
  const cw = 84, ch = 46;
  for (let cy = 1; cy < 16; cy++) {
    const yBase = groundY - 96 - cy * ch;
    if (yBase < 8) break;
    for (let cx = Math.floor(-ox / cw) - 1; cx * cw + ox < W + cw; cx++) {
      const rnd = rng(`ph:cloud:${cx}:${cy}`);
      if (rnd() < 0.45) continue;
      const w = 20 + Math.floor(rnd() * 30), h = 6 + Math.floor(rnd() * 6);
      cloud(b, cx * cw + ox + 14 + Math.floor(rnd() * 50), yBase + Math.floor(rnd() * 22) - 8, w, h, `${cx}:${cy}`);
    }
  }
}

const FAR = [[44, 74, 96], [74, 118, 134], [104, 152, 160], [140, 184, 182], [186, 220, 206]];
const NEAR = K.gras;

/** Kulisse hinter den Häusern: zwei Hügelbänder, Bäume am Hang (verwurzelt), kleine Höfe mit Licht. */
function paintBackdrop(b, scene, groundY, ex) {
  const { W } = scene, cx0 = scene.ox;
  const hill = (x, a, f, p) => Math.round(Math.sin((x - cx0) / f + p) * a + Math.sin((x - cx0) / (f * 0.43) + p * 2) * a * 0.35);
  const t1 = (x) => groundY - 74 + hill(x, 10, 40, 1.3), t2 = (x) => groundY - 42 + hill(x, 7, 27, 4.1);
  for (let x = 0; x < W; x++) {
    const a = t1(x);
    for (let y = a; y < groundY; y++) b.set(x, y, y === a ? FAR[3] : y < a + 3 ? FAR[2] : mix(FAR[2], FAR[1], Math.min(1, (y - a) / 60) > 0.5 ? 0.3 : 0));
  }
  // ferne Bäumchen auf dem ersten Hügel (kleine runde Kronen, an der Hügellinie)
  for (let k = Math.floor(-cx0 / 19) - 1; k * 19 + cx0 < W + 19; k++) {
    if (h01(k, 3, 7) < 0.45) continue;
    const x = k * 19 + cx0 + Math.floor(h01(k, 4, 7) * 10), base = t1(x) + 2, r = 3 + Math.floor(h01(k, 5, 7) * 3);
    ell(b, x + 0.5, base - r + 1, r, r, FAR, { oc: FAR[1], tone: (px, py, has) => (!has(px - 1, py - 1) ? 3 : !has(px + 1, py + 1) ? 1 : 2) });
  }
  for (let x = 0; x < W; x++) {
    const a = t2(x);
    for (let y = a; y < groundY; y++) b.set(x, y, y === a ? NEAR[4] : y < a + 2 ? NEAR[3] : NEAR[2]);
    b.set(x, a - 1, NEAR[0]);
  }
  // Bäume und Höfe am vorderen Hügel
  const step = 36;
  for (let k = Math.floor(-cx0 / step) - 1; k * step + cx0 < W + step; k++) {
    const rr = rng(`ph:backdrop:${k}`);
    const x = k * step + cx0 + Math.floor(rr() * 20);
    const base = t2(x) + 3;
    const kind = rr();
    if (kind < 0.28) {
      const w = 12 + Math.floor(rr() * 5), h = 8 + Math.floor(rr() * 3);
      const wall = [K.creme, K.rose, K.ocker][Math.floor(rr() * 3)];
      box(b, x, base - h, w, h + 2, wall);
      const roof = rr() < 0.5 ? K.ziegel : K.ziegel2;
      shape(b, x - 2, base - h - 7, x + w + 1, base - h - 1, (px, py) => Math.abs(px + 0.5 - (x + w / 2)) <= (w / 2 + 2) * (1 - (base - h - 1 - py) / 7), roof);
      const wx = x + 3 + Math.floor(rr() * (w - 7)), wy = base - h + 3;
      b.rect(wx, wy, 2, 2, K.glas[1]);
      for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) b.glow(wx + i, wy + j, K.lampe[j ? 2 : 3], false);
      ex.halos.push({ x: wx + 1, y: wy + 1, r: 7, rgb: [255, 200, 120], a: 0.3 });
    } else if (kind < 0.9) {
      const r = 5 + Math.floor(rr() * 4), ty = base - 3 - r;
      box(b, x, ty + r - 2, 2, 6, K.holz);
      const ramp = rr() < 0.18 ? K.orange : rr() < 0.5 ? K.laubK : K.laub;
      ell(b, x + 1, ty, r, r * 0.92, ramp);
      ell(b, x - 1, ty - 1, r * 0.55, r * 0.45, ramp, { tone: () => 3, outline: false });
      b.set(x - 2, ty - 2, ramp[4]);
    }
  }
}

const NB = {
  walls: ['creme', 'salbei', 'rose', 'ocker', 'himmelblau', 'creme'],
  doors: ['petrol', 'rot', 'laubK', 'blau'],
  shutters: ['laubK', 'blau', 'petrol', 'rot'],
  roofs: ['ziegel', 'ziegel2', 'ziegel', 'backstein'],
  box: [['rot', 'rosa'], ['gelb', 'orange'], ['lila', 'weiss'], ['rosa', 'weiss']],
};

/** Fenster eines Nachbarhauses: Läden, Glas (nachts warm, wenn lit), Sprossen, Blumenkasten. */
function nbWindow(b, x, y, w, h, ex, wall, o) {
  const sh = K[NB.shutters[o.shut]];
  for (const sx of [x - 5, x + w + 1]) {
    box(b, sx, y, 4, h, sh);
    for (let j = 2; j < h - 1; j += 2) b.hline(sx, sx + 3, y + j, sh[1]);
  }
  box(b, x - 1, y - 1, w + 2, h + 2, K.creme, { tone: () => 3 });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    b.set(x + i, y + j, j < 2 ? K.glas[3] : K.glas[2]);
    if (o.lit) b.glow(x + i, y + j, j < h / 2 ? K.lampe[3] : K.lampe[2], false);
  }
  b.set(x + 1, y + 1, K.glas[4]); b.set(x + 2, y + 1, K.glas[4]); b.set(x + 1, y + 2, K.glas[4]);
  b.vline(x + (w >> 1), y, y + h - 1, K.creme[3]); b.hline(x, x + w - 1, y + (h >> 1), K.creme[3]);
  if (o.lit) ex.halos.push({ x: x + w / 2, y: y + h / 2, r: 14, rgb: [255, 196, 110], a: 0.3 });
  // Sims + Blumenkasten
  b.hline(x - 2, x + w + 1, y + h + 1, K.creme[4]);
  b.hline(x - 2, x + w + 1, y + h + 2, wall[1]);
  if (o.flowers) flowerBox(b, x - 2, y + h + 3, w + 4, o.seed, NB.box[o.box]);
}

/** Reihenhaus mit Giebel, Fenstern, Tür, Kamin. x = linke Kante, w Breite, h Höhe über dem Boden. */
function paintNeighbor(b, x, w, h, groundY, rnd, ex, k) {
  const wall = K[NB.walls[Math.floor(rnd() * NB.walls.length)]];
  const roof = K[NB.roofs[Math.floor(rnd() * NB.roofs.length)]];
  const top = groundY - h, seed = Math.floor(rnd() * 1000);
  const timber = rnd() < 0.5;
  // Wand: flach, Lichtkante links, Schattenkante rechts
  box(b, x, top, w, h, wall, { tone: (px) => (px < x + 2 ? 3 : px > x + w - 3 ? 1 : 2) });
  const mid = top + Math.round(h * 0.46);
  if (timber) {
    const beam = (x0, y0, x1, y1) => { b.line(x0, y0, x1, y1, K.balken[2]); b.line(x0, y0 + 1, x1, y1 + 1, K.balken[0]); };
    for (const yy of [top + 1, mid, groundY - 7]) { b.hline(x, x + w - 1, yy, K.balken[3]); b.hline(x, x + w - 1, yy + 1, K.balken[2]); b.hline(x, x + w - 1, yy + 2, K.balken[0]); }
    for (const xx of [x, x + w - 3]) { b.vline(xx, top, groundY - 6, K.balken[3]); b.vline(xx + 1, top, groundY - 6, K.balken[2]); b.vline(xx + 2, top, groundY - 6, K.balken[0]); }
    beam(x + 3, mid - 1, x + 11, top + 4);
    beam(x + w - 4, mid - 1, x + w - 12, top + 4);
  } else {
    b.hline(x, x + w - 1, mid, wall[4]); b.hline(x, x + w - 1, mid + 1, wall[1]);
  }
  // Sockel aus Steinen mit klaren Fugen
  for (let y = groundY - 5; y < groundY; y++) for (let xx = x; xx < x + w; xx++) {
    const j = y - (groundY - 5), off = j >= 3 ? 3 : 0, cell = Math.floor((xx - x + off) / 6);
    let col = h01(cell, j >= 3 ? 1 : 0, seed) < 0.5 ? K.pflaster[2] : K.pflaster[3];
    if (j === 0) col = K.pflaster[4];
    if (j === 2 || j === 4 || (xx - x + off) % 6 === 0) col = K.pflaster[1];
    b.set(xx, y, col);
  }
  b.vline(x - 1, top, groundY - 1, wall[0]); b.vline(x + w, top, groundY - 1, wall[0]);
  // Dach (Giebel zur Gasse): Ziegelreihen mit hellen Oberkanten, Fugen, Windbrett
  const rh = Math.round(w * 0.46), cx = x + w / 2;
  const inRoof = (px, py) => { const j = top - 1 - py; if (j < 0 || j > rh) return false; const hw = (w / 2 + 3) * (1 - j / (rh + 1)); return px + 0.5 >= cx - hw && px + 0.5 <= cx + hw; };
  shape(b, x - 4, top - rh - 2, x + w + 4, top - 1, inRoof, roof, {
    tone: (px, py, has) => {
      if (!has(px - 1, py) || !has(px + 1, py)) return 3;
      const j = top - 1 - py, row = Math.floor(j / 4), jj = j % 4, off = row % 2 ? 3 : 0;
      if (jj === 0) return 1;
      if ((px + off) % 6 === 0) return 1;
      if (jj === 3) return h01(Math.floor((px + off) / 6), row, seed) < 0.2 ? 4 : 3;
      return 2;
    },
  });
  // Traufschatten an der Wand
  shadowRect(b, x, top, w, 2, 0.35);
  // Gaube / Dachfenster
  if (rh >= 12) {
    const dx = Math.round(cx) - 3, dy = top - 6 - Math.floor(rh * 0.25);
    box(b, dx - 1, dy - 1, 8, 7, K.creme);
    const lit = rnd() < 0.6;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { b.set(dx + i, dy + j, K.glas[2]); if (lit) b.glow(dx + i, dy + j, K.lampe[2], false); }
    b.vline(dx + 3, dy, dy + 4, K.creme[3]);
    shape(b, dx - 3, dy - 6, dx + 9, dy - 1, (px, py) => Math.abs(px + 0.5 - (dx + 3)) <= 6 * (1 - (dy - 1 - py) / 6), roof);
    if (lit) ex.halos.push({ x: dx + 3, y: dy + 2, r: 9, rgb: [255, 196, 110], a: 0.3 });
  }
  // Kamin
  if (rnd() < 0.55) {
    const chx = Math.round(cx + (rnd() < 0.5 ? -1 : 1) * w * 0.24) - 3, chy = top - Math.round(rh * 0.55);
    box(b, chx, chy - 10, 6, 14, K.backstein, { tone: (px, py) => (px === chx ? 3 : px === chx + 5 ? 1 : (py % 3 === 0) ? 1 : 2) });
    box(b, chx - 1, chy - 12, 8, 2, K.stein);
    ex.smoke.push({ x: chx + 3, y: chy - 13, p: rnd() * 6, n: 7, h: 28, a: 0.45 });
  }
  // Fenster und Tür
  const doorLeft = rnd() < 0.5;
  const o = () => ({ shut: Math.floor(rnd() * NB.shutters.length), box: Math.floor(rnd() * NB.box.length), lit: rnd() < 0.62, flowers: rnd() < 0.75, seed: Math.floor(rnd() * 9) });
  const ww = 7, wh = 9, upY = top + Math.round(h * 0.12) + 2, gY = mid + 6;
  const slots = w >= 42 ? [x + 11, x + w - 11 - ww] : [Math.round(cx - ww / 2)];
  for (const sx of slots) nbWindow(b, sx, upY, ww, wh, ex, wall, o());
  const dxs = doorLeft ? x + 6 : x + w - 6 - 9;
  const winx = w >= 42 ? (doorLeft ? x + w - 11 - ww : x + 11) : null;
  if (winx !== null) nbWindow(b, winx, gY, ww, wh - 1, ex, wall, o());
  // Tür mit Bogen, Fensterchen, Klinke, Stufe
  const dr = K[NB.doors[Math.floor(rnd() * NB.doors.length)]], dh = 17, dw = 9, dy = groundY - 5 - dh;
  const inDoor = (px, py) => px >= dxs && px < dxs + dw && py >= dy && py < dy + dh && !(py < dy + 3 && Math.hypot(px + 0.5 - (dxs + dw / 2), py + 0.5 - (dy + 4.5)) > 4.8);
  shape(b, dxs - 1, dy - 1, dxs + dw, dy + dh, inDoor, dr, { tone: (px, py, has) => (!has(px - 1, py) ? 3 : !has(px + 1, py) ? 1 : (py > dy + 8 && (px === dxs + 2 || px === dxs + 6)) ? 1 : 2) });
  const lit = rnd() < 0.6;
  for (let i = 3; i < 6; i++) for (let j = 3; j < 6; j++) { b.set(dxs + i, dy + j, K.glas[2]); if (lit) b.glow(dxs + i, dy + j, K.lampe[2], false); }
  b.set(dxs + 7, dy + 11, K.messing[3]);
  box(b, dxs - 2, groundY - 5, dw + 4, 2, K.stein);
  // Topfpflanzen neben der Tür und Wandlaterne
  const px = doorLeft ? dxs + dw + 4 : dxs - 7;
  for (let i = 0; i < 2; i++) {
    const bx = px + i * 5, by = groundY - 6;
    ell(b, bx + 1.5, by - 6, 2.6, 2.8, i ? K.laubK : K.laub);
    box(b, bx, by - 3, 4, 3, K.terra);
    if (k % 2 && i === 1) b.set(bx + 2, by - 7, K.rosa[3]);
  }
  const lx = doorLeft ? dxs + dw + 2 : dxs - 3;
  b.set(lx, dy + 1, K.eisen[2]); b.set(lx, dy + 2, K.lampe[2]); b.set(lx, dy + 3, K.lampe[2]); b.set(lx, dy + 4, K.eisen[2]);
  b.glow(lx, dy + 2, K.lampe[3], false); b.glow(lx, dy + 3, K.lampe[2], false);
  ex.halos.push({ x: lx, y: dy + 3, r: 14, rgb: [255, 200, 120], a: 0.3 });
  // Efeu an der Hauskante (am Sockel verwurzelt)
  if (rnd() < 0.55) ivyClimb(b, doorLeft ? x + w - 4 : x + 3, groundY - 6, top + Math.round(h * 0.3), 6, seed);
}

function paintNeighbors(b, scene, groundY, ex) {
  const { W } = scene;
  const { x0, x1 } = houseSpan(scene);
  for (const side of [-1, 1]) {
    let edge = side < 0 ? x0 - OUTER : x1 + OUTER;
    for (let k = 0; k < 10; k++) {
      const rnd = rng(`ph:nb:${side}:${k}`);
      const w = 36 + Math.floor(rnd() * 14), h = 58 + Math.floor(rnd() * 34);
      const xa = side < 0 ? edge - w - 1 : edge + 1;
      if (xa > W + 4 || xa + w < -4) break;
      paintNeighbor(b, xa, w, h, groundY, rnd, ex, k);
      edge += side * (w + 2);
    }
  }
}

/** Straße: Gehwegplatten mit klaren Fugen, Bordstein, Kopfsteinpflaster; Pfützen, Gras in Fugen. */
function paintStreet(b, scene, groundY, ex) {
  const { W, H } = scene, ox = scene.ox;
  const PF = K.pflaster, KO = K.kopf;
  for (let y = groundY; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y - groundY, xi = x - ox;
    let col;
    if (k < 16) {
      const row = Math.floor(k / 8), off = row % 2 ? 7 : 0, cell = Math.floor((xi + off) / 14), inX = (((xi + off) % 14) + 14) % 14, inY = k % 8;
      col = h01(cell, row, 31) < 0.35 ? mix(PF[2], PF[3], 0.45) : PF[2];
      if (inY === 0 || inX === 1) col = PF[3];
      if (inY === 7 || inX === 0) col = PF[1];
      if (k < 2) col = mix(col, SHADOW, 0.35);
    } else if (k < 20) col = [PF[4], PF[3], PF[1], KO[0]][k - 16];
    else {
      const kk = k - 20, row = Math.floor(kk / 5), off = (row % 2) * 4, cell = Math.floor((xi + off) / 7), inX = (((xi + off) % 7) + 7) % 7, inY = kk % 5;
      const t = h01(cell, row, 71);
      col = t < 0.3 ? KO[1] : t < 0.8 ? KO[2] : KO[3];
      if (inY === 0 && inX > 1 && inX < 6) col = mix(col, KO[4], 0.5);
      if (inY === 3) col = mix(col, KO[1], 0.5);
      if (inY === 4 || inX === 0) col = KO[0];
      if (kk < 2) col = mix(col, KO[0], 0.4);
    }
    b.set(x, y, col);
  }
  // Grasbüschel und Blümchen in den Fugen am Hausfuß und zwischen den Platten (verwurzelt)
  const tuft = (x, y, k) => {
    const blades = [[-3, -2], [-2, -4], [-1, -5], [0, -3], [1, -5], [2, -3], [3, -2]];
    for (const [dx, dy] of blades) {
      const n = -dy;
      for (let i = 0; i < n; i++) b.set(x + Math.round((dx * i) / n), y - i, i === n - 1 ? K.gras[4] : dx < 0 ? K.gras[3] : K.gras[2]);
    }
    b.hline(x - 2, x + 2, y, K.gras[1]); b.hline(x - 3, x + 3, y + 1, K.gras[0]);
    if (h01(k, 3, 12) < 0.45) blossom(b, x + 2, y - 6, [K.weiss, K.gelb, K.rosa][k % 3 < 0 ? 0 : k % 3]);
  };
  for (let k = Math.floor(-ox / 29) - 1; k * 29 + ox < W + 29; k++) {
    if (h01(k, 1, 12) < 0.45) continue;
    const x = k * 29 + ox + Math.floor(h01(k, 2, 12) * 20);
    tuft(x, h01(k, 5, 12) < 0.6 ? groundY + 1 : groundY + 15, k);
  }
  // Pfützen auf der Straße (Himmel spiegelt)
  for (let i = 0; i < 4; i++) {
    const rr = rng(`ph:pud:${i}`), cx = Math.floor(rr() * 200) + i * 170 + ox, cy = groundY + 27 + Math.floor(rr() * 4);
    if (cx > W - 10) continue;
    const rx = 7 + rr() * 5;
    ell(b, cx, cy, rx, 2.4, [KO[0], mix(K.glas[1], KO[1], 0.3), mix(K.glas[2], KO[2], 0.25), K.glas[3], K.glas[4]], { oc: KO[0], tone: (x, y, has) => (!has(x, y - 1) ? 1 : 2) });
    b.hline(Math.round(cx - rx * 0.4), Math.round(cx - rx * 0.1), Math.round(cy), K.glas[3]);
    ex.glints.push({ x: Math.round(cx - rx * 0.2), y: Math.round(cy), p: rr() * 6 });
  }
  // ein paar Herbstblätter am Bordstein (liegen auf dem Boden)
  for (let i = 0; i < 6; i++) {
    const rr = rng(`ph:lv:${i}`), x = Math.floor(rr() * 140) + i * 90 + ox, y = groundY + 18 + Math.floor(rr() * 2);
    const c = [K.orange, K.gelb, K.rot][i % 3];
    b.set(x, y, c[2]); b.set(x + 1, y, c[3]); b.set(x, y + 1, c[1]);
  }
}

/** Fachwerk-Außenwände links und rechts des Hauses, mit Efeu und Blumenkasten. */
function paintOuterWalls(b, scene, groundY, ex) {
  const tops = [...columnTops(scene).entries()].sort((a, z) => a[0] - z[0]);
  const first = tops[0][1], last = tops[tops.length - 1][1];
  for (const [t, side] of [[first, -1], [last, 1]]) {
    const x = side < 0 ? t.x - OUTER : t.x + RW, w = OUTER, y0 = t.y;
    box(b, x, y0, w, groundY - y0, K.creme, { tone: (px) => (px === x ? 3 : px === x + w - 1 ? 1 : 2) });
    // Balken: Stiele an beiden Kanten, Riegel je Etage, Streben
    const vb = (xx) => { b.vline(xx, y0, groundY - 1, K.balken[3]); b.vline(xx + 1, y0, groundY - 1, K.balken[2]); b.vline(xx + 2, y0, groundY - 1, K.balken[0]); };
    vb(side < 0 ? x : x + w - 3);
    for (let yy = y0; yy < groundY; yy += RH / 2) {
      b.hline(x, x + w - 1, yy, K.balken[3]); b.hline(x, x + w - 1, yy + 1, K.balken[2]); b.hline(x, x + w - 1, yy + 2, K.balken[0]);
      const a = side < 0 ? x + 3 : x, d = side < 0 ? 1 : -1;
      for (let j = 0; j < 7; j++) { b.set(a + (d > 0 ? j : w - 4 - j), yy + 3 + j * 2, K.balken[2]); b.set(a + (d > 0 ? j : w - 4 - j), yy + 4 + j * 2, K.balken[0]); }
    }
    b.vline(x - 1, y0, groundY - 1, K.balken[0]); b.vline(x + w, y0, groundY - 1, K.balken[0]);
    // Obergeschoss: kleines Fenster mit Läden, Blumenkasten und Wandlaterne (Fachwerkfeld unter dem ersten Riegel)
    const wy = y0 + 7, wx = x + (w >> 1) - 2;
    box(b, wx - 1, wy - 1, 6, 8, K.creme, { tone: () => 3 });
    for (let j = 0; j < 6; j++) for (let i = 0; i < 4; i++) { b.set(wx + i, wy + j, j < 2 ? K.glas[3] : K.glas[2]); b.glow(wx + i, wy + j, j < 3 ? K.lampe[3] : K.lampe[2], false); }
    b.vline(wx + 2, wy, wy + 5, K.creme[3]);
    box(b, wx - 3, wy, 2, 6, K.salbei); box(b, wx + 5, wy, 2, 6, K.salbei);
    flowerBox(b, wx - 2, wy + 8, 8, side + 2, ['rosa', 'rot', 'weiss']);
    ex.halos.push({ x: wx + 2, y: wy + 3, r: 10, rgb: [255, 196, 110], a: 0.25 });
    const lx = side < 0 ? x + 3 : x + w - 4, ly = y0 + RH / 2 + 8;
    b.set(lx, ly, K.eisen[2]); b.set(lx, ly + 1, K.lampe[2]); b.set(lx, ly + 2, K.lampe[3]); b.glow(lx, ly + 1, K.lampe[3], false);
    ex.halos.push({ x: lx, y: ly + 1, r: 10, rgb: [255, 200, 120], a: 0.25 });
    // Efeu: am Sockel verwurzelt, rankt bis zum Obergeschoss
    ivyClimb(b, side < 0 ? x + 3 : x + w - 4, groundY - 5, y0 + 18, 6, side < 0 ? 17 : 29);
  }
  // Sockel unter dem ganzen Haus
  const xa = first.x - OUTER - 2, xb = last.x + RW + OUTER + 1;
  for (let x = xa; x <= xb; x++) {
    const cell = Math.floor((x - xa) / 9);
    b.set(x, groundY - 4, K.stein[0]);
    b.set(x, groundY - 3, K.stein[4]);
    b.set(x, groundY - 2, (x - xa) % 9 === 0 ? K.stein[1] : h01(cell, 1, 9) < 0.5 ? K.stein[2] : K.stein[3]);
    b.set(x, groundY - 1, K.stein[1]);
  }
  b.vline(xa - 1, groundY - 4, groundY - 1, K.stein[0]); b.vline(xb + 1, groundY - 4, groundY - 1, K.stein[0]);
  void ex;
}

function paintExterior(b, scene, groundY, ex) {
  paintClouds(b, scene, groundY);
  paintBackdrop(b, scene, groundY, ex);
  paintNeighbors(b, scene, groundY, ex);
  paintStreet(b, scene, groundY, ex);
  paintOuterWalls(b, scene, groundY, ex);
}

/** Dächer: Ziegel lila-braun mit Moos, Traufe mit Rinne, Gaube mit Rundfenster und Blumenkasten, Schornstein, Ladenschild. */
function paintRoofs(b, scene, halos, ex) {
  const tops = columnTops(scene);
  const list = [...tops.entries()].sort((a, z) => a[0] - z[0]);
  const cFirst = list[0][0], cLast = list[list.length - 1][0];
  const Z = K.ziegel;
  for (const [c, t] of list) {
    const x0 = t.x - 6 - (c === cFirst ? OUTER : 0), x1 = t.x + RW + 5 + (c === cLast ? OUTER : 0), yb = t.y - 2; // Traufe
    const h = ROOF - 6, slope = 1.15, seed = 17 + c;
    const inRoof = (x, y) => { const j = yb - y; if (j < 0 || j >= h) return false; const ins = Math.round(j * slope); return x >= x0 + ins && x <= x1 - ins; };
    shape(b, x0, yb - h, x1, yb, inRoof, Z, {
      tone: (x, y, has) => {
        if (!has(x, y - 1)) return 0;
        if (!has(x - 1, y) || !has(x - 2, y)) return 4; // Windbrett links (Licht)
        if (!has(x + 1, y) || !has(x + 2, y)) return 1;
        const j = yb - y, row = Math.floor(j / 5), jj = j % 5, off = row % 2 ? 4 : 0, cell = Math.floor((x + off) / 8);
        if (jj === 0) return 1; // Unterkante der Ziegelreihe
        if ((x + off) % 8 === 0 && jj < 4) return 1; // Stoßfuge
        const t2 = h01(cell, row, seed);
        if (jj === 4) return 3;
        return t2 < 0.12 ? 3 : 2;
      },
    });
    // First
    const ty = yb - h + 1, ins = Math.round((h - 1) * slope);
    b.hline(x0 + ins, x1 - ins, ty - 1, Z[0]); b.hline(x0 + ins + 1, x1 - ins - 1, ty, Z[4]);
    // Moospolster auf den Ziegeln (mit eigener Outline)
    for (let k = 0; k < 5; k++) {
      const r = rng(`ph:moss:${c}:${k}`);
      const mx = x0 + 14 + r() * (x1 - x0 - 28), my = yb - 2 - 5 * Math.floor(r() * 4);
      if (!inRoof(Math.round(mx) - 5, my) || !inRoof(Math.round(mx) + 5, my)) continue;
      const parts = [[0, 0, 3 + r() * 2, 1.6], [-3 - r() * 2, 0.6, 2 + r(), 1.3], [3 + r() * 2, 0.8, 1.8 + r(), 1.2]];
      shape(b, mx - 12, my - 4, mx + 12, my + 4, (x, y) => parts.some(([dx, dy, rx, ry]) => inEll(mx + dx, my + dy, rx, ry)(x, y)), K.moos, {
        oc: K.moos[1], tone: (x, y, has) => (!has(x, y - 1) ? (has(x - 1, y) ? 4 : 3) : !has(x, y + 1) ? 2 : 3),
      });
    }
    // Traufe: Brett + Zinkrinne
    b.hline(x0 - 1, x1 + 1, yb + 1, K.holz[0]);
    b.hline(x0, x1, yb, K.holz[3]);
    b.hline(x0 - 1, x1 + 1, yb + 2, K.zink[3]); b.hline(x0 - 1, x1 + 1, yb + 3, K.zink[1]); b.hline(x0 - 1, x1 + 1, yb + 4, K.zink[0]);
    b.set(x0 - 2, yb + 2, K.zink[0]); b.set(x0 - 2, yb + 3, K.zink[0]); b.set(x1 + 2, yb + 2, K.zink[0]); b.set(x1 + 2, yb + 3, K.zink[0]);
    // Gaube mit Rundfenster (Glas tags blau, nachts warm) und Blumenkasten
    const cx = c === scene.sections[0].c ? t.x + 36 : t.x + RW / 2 + (c % 2 ? 18 : -18), cy = yb - 22;
    box(b, cx - 9, cy - 8, 19, 14, K.creme, { tone: (x) => (x <= cx - 8 ? 3 : x >= cx + 9 ? 1 : 2) });
    shape(b, cx - 13, cy - 19, cx + 14, cy - 8, (x, y) => Math.abs(x + 0.5 - (cx + 0.5)) <= 13 * (1 - (cy - 8 - y) / 11), Z, {
      tone: (x, y, has) => (!has(x - 1, y) || !has(x + 1, y) ? (x < cx ? 4 : 1) : (cy - 8 - y) % 4 === 0 ? 1 : 2),
    });
    ell(b, cx + 0.5, cy - 0.5, 4.6, 4.6, K.holz);
    for (let y = cy - 4; y <= cy + 3; y++) for (let x = cx - 4; x <= cx + 4; x++) {
      if ((x + 0.5 - cx - 0.5) ** 2 + (y + 0.5 - cy + 0.5) ** 2 > 12.5) continue;
      b.set(x, y, y < cy - 1 ? K.glas[3] : K.glas[2]);
      b.glow(x, y, y < cy - 1 ? K.lampe[3] : K.lampe[2], false);
    }
    b.set(cx - 2, cy - 3, K.glas[4]);
    b.vline(cx, cy - 4, cy + 3, K.holz[2]); b.hline(cx - 4, cx + 4, cy, K.holz[2]);
    shadowRect(b, cx - 9, cy - 8, 19, 1, 0.4);
    flowerBox(b, cx - 8, cy + 6, 17, c, ['rosa', 'rot', 'weiss']);
    halos.push({ x: cx + 0.5, y: cy, r: 16, rgb: [255, 196, 110] });
    // Schornstein (erste Spalte)
    if (c === cFirst) {
      const sx = t.x + RW - 40, sy = ty + 4;
      box(b, sx, sy - 10, 10, yb - 14 - (sy - 10), K.backstein, {
        tone: (x, y) => { const row = y - sy, off = Math.floor(row / 3) % 2 ? 2 : 0; if (x === sx) return 3; if (x === sx + 9) return 1; return row % 3 === 2 || (x + off) % 5 === 0 ? 1 : 2; },
      });
      box(b, sx - 1, sy - 13, 12, 3, K.stein);
      ex.smoke.push({ x: sx + 5, y: sy - 15, p: 0.3, n: 9, h: 34, a: 0.55 });
    }
  }
  // Ladenschild über der Traufe der ersten Spalte, Spatz darauf
  const t0 = tops.get(scene.sections[0].c);
  b.art(shopSign(), t0.x + RW / 2, t0.y - 15, 'late');
  const sx = t0.x + RW / 2 - 27, sy = t0.y - 15;
  ex.anim.push({ x: sx, y: sy + 1, frames: [S('sparrow', 0, { f: 0 }), S('sparrow', 0, { f: 1 }), S('sparrow', 0, { f: 2 })], seq: [0, 0, 0, 2, 2, 0, 0, 1, 0, 1, 0, 0, 0, 2], fps: 1.4, p: 0.3, when: 'day' });
}

// =====================================================================================================
// Zimmer
// =====================================================================================================

const roomCache = new Map();
function paintRoom(s) {
  const hit = roomCache.get(s.index);
  if (hit) { roomCache.delete(s.index); roomCache.set(s.index, hit); return hit; }
  const b = new Buf(RW, RH);
  const th = THEMES[s.theme];
  const room = { halos: [], beams: [], anim: [], flicker: [] };
  const rr = rng(`ph:paint:${s.index}`);
  paintWall(b, th, s.type);
  paintFloor(b, s.type === 'glass' ? 'tiles' : s.type === 'potting' ? 'boards' : 'planks', s.seed);
  if (s.type === 'laden') rug(b, 'oval', 70, 172, 40, 13, th.rugCols);
  else if (s.type === 'nook') rug(b, th.rug === 'oval' ? 'kilim' : th.rug, 110, 177, 38, 12, th.rugCols);
  else if (s.type === 'stairs') rug(b, th.rug === 'kilim' ? 'runner' : th.rug, 96, 170, 40, 11, th.rugCols);
  else if (s.type === 'glass') rug(b, th.rug === 'oval' ? 'round' : th.rug, 72, 168, 40, 12, th.rugCols);
  else rug(b, 'kilim', 70, 178, 24, 8, ['salbei', 'creme']); // Fußmatte
  ROOMS[s.type](b, s, room, rr);
  fairyLights(b, 6, RW - 7, CEIL + 1, s.seed, room);
  frame(b);
  const res = b.finish();
  const out = { ...res, ...room };
  roomCache.set(s.index, out);
  if (roomCache.size > 64) roomCache.delete(roomCache.keys().next().value);
  return out;
}

const WAINS = WALL - 24;

function paintWall(b, th, type) {
  const w = K[th.wall];
  const base = w[2], soft = mix(w[2], w[3], 0.55), deep = mix(w[2], w[1], 0.4);
  for (let y = CEIL; y < WAINS; y++)
    for (let x = 0; x < RW; x++) {
      let col = base;
      if (th.paper === 'stripe') col = x % 14 < 6 ? soft : base;
      else if (th.paper === 'dot') { const ox = (Math.floor(y / 10) % 2) * 6, dx = (x + ox) % 12, dy = y % 10; if ((dx === 5 || dx === 6) && (dy === 4 || dy === 5)) col = w[3]; if (dx === 5 && dy === 4) col = w[4]; }
      else if (th.paper === 'diamond') col = (x + y) % 14 === 0 || (x - y + 1400) % 14 === 0 ? soft : base;
      else if (th.paper === 'sprig') {
        const ox = (Math.floor(y / 14) % 2) * 8, dx = (x + ox) % 16, dy = y % 14;
        if (dx === 7 && dy >= 5 && dy <= 8) col = K.salbei[1];
        else if ((dx === 6 && dy === 6) || (dx === 8 && dy === 5)) col = K.salbei[2];
        else if ((dx === 5 && dy === 6) || (dx === 9 && dy === 5)) col = K.salbei[3];
        else if (dx === 7 && dy === 4) col = K.rosa[3];
      }
      // Raumtiefe: flache Schattenbänder unter der Decke und in den Ecken
      if (y < CEIL + 4 || x < 7 || x > RW - 8) col = mix(col, deep, 0.6);
      b.set(x, y, col);
    }
  if (type === 'glass') return;
  // Vertäfelung: Rahmen und vertiefte Füllungen (Licht oben links → Füllung oben/links im Schatten)
  const wr = K[th.wains] || K.holz;
  for (let y = WAINS; y < WALL - 4; y++)
    for (let x = 0; x < RW; x++) {
      const k = x % 26, j = y - WAINS;
      let col = wr[2];
      if (j < 3) col = j === 0 ? wr[4] : j === 1 ? wr[3] : wr[1];
      else if (k < 3) col = k === 0 ? wr[1] : k === 1 ? wr[3] : wr[2];
      else if (j === 3 || j === WALL - 5 - WAINS) col = j === 3 ? wr[1] : wr[3];
      else if (k === 3 || k === 4) col = wr[1];
      else if (k === 25) col = wr[3];
      else col = mix(wr[2], wr[3], 0.2);
      b.set(x, y, col);
    }
  b.hline(0, RW - 1, WAINS - 1, wr[0]);
  shadowRect(b, 0, WAINS + 3, RW, 1, 0.22);
  // Fußleiste
  b.hline(0, RW - 1, WALL - 4, K.holz[0]);
  b.hline(0, RW - 1, WALL - 3, K.holz[3]);
  b.hline(0, RW - 1, WALL - 2, K.holz[2]);
  b.hline(0, RW - 1, WALL - 1, K.holz[1]);
}

const BOARDS = [[62, 42, 52], [124, 82, 66], [160, 112, 86], [190, 142, 108], [220, 178, 136]];

function paintFloor(b, kind, seed) {
  for (let y = WALL; y < SLAB; y++)
    for (let x = 0; x < RW; x++) {
      let col;
      const j = y - WALL;
      if (kind === 'tiles') {
        const tx = Math.floor(x / 10), ty = Math.floor(j / 8), ix = x % 10, iy = j % 8;
        const dark = (tx + ty) % 2;
        col = dark ? K.terra[3] : K.creme[3];
        if (iy === 0 || ix === 0) col = dark ? K.terra[4] : K.creme[4];
        if (iy === 7 || ix === 9) col = dark ? K.terra[2] : K.creme[2];
        if ((iy === 7 && ix === 9)) col = K.creme[1];
      } else {
        const ph = kind === 'boards' ? 8 : 6;
        const ramp = kind === 'boards' ? BOARDS : K.holz;
        const row = Math.floor(j / ph);
        const segLen = 40 + ((row * 13) % 22), off = (row * 37) % segLen, seg = Math.floor((x + off) / segLen);
        const t = h01(seg, row, seed);
        const col0 = t > 0.66 ? mix(ramp[2], ramp[3], 0.45) : t > 0.33 ? ramp[2] : mix(ramp[2], ramp[1], 0.25);
        const inRow = j % ph, inSeg = (x + off) % segLen;
        col = col0;
        if (inRow === 0) col = mix(col0, ramp[3], 0.55);
        if (inRow === ph - 1 || inSeg === 0) col = ramp[1];
        if (inSeg === 3 && inRow === 2) col = ramp[1]; // Nagel
        if (inSeg === 1 && inRow < ph - 1) col = mix(col0, ramp[3], 0.35);
      }
      if (j < 3) col = mix(col, SHADOW, 0.32); // Schatten an der Fußleiste
      b.set(x, y, col);
    }
}

/** Teppich mit Outline: 'oval' (Streifenrand), 'round' (Ringe), 'kilim' (Rauten), 'runner' (Streifen). */
function rug(b, kind, cx, cy, rx, ry, [outer, inner]) {
  const o = K[outer], n = K[inner];
  const rect = kind === 'kilim' || kind === 'runner';
  const dist = (x, y) => { const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry; return rect ? Math.max(Math.abs(dx), Math.abs(dy)) : Math.hypot(dx, dy); };
  shadowEll(b, cx + 3, cy + 2, rx + 1, ry + 1, 0.25);
  shape(b, cx - rx - 2, cy - ry - 2, cx + rx + 2, cy + ry + 2, (x, y) => dist(x, y) <= 1, o, {
    tone: (x, y, has) => {
      const d = dist(x, y), dy = (y + 0.5 - cy) / ry;
      if (d > 0.84) return dy > 0.3 ? o[1] : o[2];
      if (kind === 'oval') return d > 0.74 ? n[4] : d > 0.48 ? n[3] : d > 0.38 ? o[3] : d > 0.18 ? n[3] : o[2];
      if (kind === 'round') return [o[2], n[3], o[3], n[4], o[2], n[3]][Math.floor(d * 6) % 6];
      if (kind === 'kilim') {
        if (d > 0.74) return n[4];
        const u = Math.abs((((x - cx) % 10) + 10) % 10 - 5) + Math.abs((((y - cy) % 8) + 8) % 8 - 4) * 1.25;
        return u < 2 ? o[3] : u < 3 ? o[2] : n[3];
      }
      return Math.floor((x - cx + rx) / 6) % 2 ? o[3] : n[3];
    },
  });
  // Fransen
  if (rect) for (let y = Math.floor(cy - ry + 1); y < cy + ry; y += 2) { b.set(Math.round(cx - rx - 2), y, n[2]); b.set(Math.round(cx + rx + 1), y, n[2]); }
}

function fairyLights(b, x0, x1, y, seed, room) {
  const span = 26;
  const cols = [[255, 214, 122], [255, 160, 170], [150, 220, 255], [190, 255, 160]];
  for (let x = x0; x <= x1; x++) {
    const t = ((x - x0) % span) / span;
    const yy = y + Math.round(Math.sin(t * Math.PI) * 3);
    b.set(x, yy, K.eisen[3]);
    if ((x - x0) % 5 === 2) {
      const c = cols[((x - x0) / 5 | 0) % cols.length];
      b.set(x, yy + 1, mixc(c, K.eisen[3], 0.25));
      b.glow(x, yy + 1, c, false);
      if ((x - x0) % 20 === 2) room.halos.push({ x, y: yy + 1, r: 9, rgb: c, a: 0.32 });
    }
  }
  void seed;
}

/** Deckenbalken, Boden-Querschnitt, Fachwerk-Ständer an den Seiten. */
function frame(b) {
  const D = K.dunkelholz;
  const rows = [D[0], D[3], D[2], D[2], D[1], D[0]];
  for (let y = 0; y < CEIL; y++) b.hline(0, RW - 1, y, rows[y]);
  for (let x = 12; x < RW - 8; x += 36) { b.rect(x, 1, 6, 4, D[3]); b.hline(x, x + 5, 4, D[1]); b.vline(x + 5, 1, 4, D[1]); b.set(x + 1, 2, D[4]); }
  shadowRect(b, 4, CEIL, RW - 8, 2, 0.25);
  // Boden-Querschnitt (Puppenhaus-Kante)
  const slabRows = [K.holz[4], K.holz[3], D[2], D[2], D[1], D[0]];
  for (let y = SLAB; y < RH; y++) for (let x = 0; x < RW; x++) {
    let col = slabRows[y - SLAB];
    if (y > SLAB + 1 && y < RH - 1 && (x + (y > SLAB + 3 ? 10 : 0)) % 20 === 0) col = D[1];
    b.set(x, y, col);
  }
  // Seitliche Fachwerk-Ständer
  for (const x0 of [0, RW - 4]) {
    for (let y = 0; y < RH; y++) {
      b.set(x0, y, K.balken[0]); b.set(x0 + 1, y, K.balken[3]); b.set(x0 + 2, y, K.balken[2]); b.set(x0 + 3, y, K.balken[0]);
    }
    for (let y = 20; y < RH - 10; y += 46) { b.set(x0 + 1, y, K.balken[4]); b.set(x0 + 2, y + 1, K.balken[1]); }
  }
}

/** Fenster mit Loch für den Himmel. Rahmen: gestrichen (creme) oder Holz. */
function windowAt(b, x, y, w, h, opts = {}) {
  const fr = opts.paint ? K.creme : K.holz;
  box(b, x - 3, y - 3, w + 6, h + 6, fr, { tone: (px, py) => (px < x - 1 || py < y - 1 ? (px < x - 2 || py < y - 2 ? 4 : 3) : 1) });
  b.clear(x, y, w, h);
  // Spiegelung im Glas: zwei kurze Diagonalen
  for (let i = 0; i < Math.min(w, h) / 3; i++) { b.set(x + 3 + i, y + h * 0.4 - i, [255, 255, 255], 70); b.set(x + 6 + i, y + h * 0.4 - i, [255, 255, 255], 40); }
  for (const bx of opts.bars ?? [Math.floor(w / 2)]) { b.vline(x + bx, y, y + h - 1, fr[2]); b.vline(x + bx - 1, y, y + h - 1, fr[3]); }
  for (const by of opts.hbars ?? [Math.floor(h / 2)]) { b.hline(x, x + w - 1, y + by, fr[2]); b.hline(x, x + w - 1, y + by - 1, fr[3]); }
}

function sill(b, x0, x1, sy) {
  const H = K.holz;
  const rows = [H[0], H[4], H[3], H[3], H[2], H[1], H[0]];
  for (let k = 0; k < rows.length; k++) b.hline(x0, x1, sy - 3 + k, rows[k]);
  for (let y = sy - 3; y <= sy + 3; y++) { b.set(x0, y, H[0]); b.set(x1, y, H[0]); }
  shadowRect(b, x0 + 1, sy + 4, x1 - x0 - 1, 2, 0.28);
}

function curtain(b, x, y, h, ramp, left) {
  const xs = left ? x : x - 6;
  shape(b, xs, y, xs + 6, y + h, (px, py) => {
    const j = py - y; if (j < 0 || j > h) return false;
    const wv = 6 - Math.round(Math.sin((j / h) * Math.PI) * 2.2) - (j > h * 0.55 ? 1 : 0);
    const i = left ? px - x : x - px;
    return i >= 0 && i < wv;
  }, ramp, { tone: (px, py) => { const i = left ? px - x : x - px; return i % 3 === 0 ? 3 : i % 3 === 1 ? 2 : 1; } });
  const ty = y + Math.round(h * 0.55);
  for (let i = 0; i < 5; i++) b.set(left ? x + i : x - i, ty, K.messing[3]);
}

function sconce(b, x, y, room) {
  box(b, x - 1, y + 3, 3, 3, K.messing);
  shape(b, x - 3, y - 2, x + 3, y + 2, (px, py) => py >= y - 1 && py <= y + 2 && Math.abs(px - x) <= 2 + (py - y > 0 ? 0 : -1 + (py - y + 1)), K.lampe, { tone: (px, py) => (py < y + 1 ? 4 : 3) });
  for (let i = -2; i <= 2; i++) b.glow(x + i, y + 1, K.lampe[3], false);
  for (let i = -1; i <= 1; i++) b.glow(x + i, y, K.lampe[4], false);
  room.halos.push({ x: x + 0.5, y: y + 1, r: 22, rgb: [255, 196, 120], a: 0.36 });
  room.flicker.push({ x: x + 0.5, y: y + 1, r: 16, rgb: [255, 190, 110], a: 0.1, p: x * 0.13 });
}

function clock(b, cx, cy) {
  ell(b, cx + 0.5, cy + 0.5, 6, 6, K.holz);
  ell(b, cx + 0.5, cy + 0.5, 4.4, 4.4, K.creme, { tone: () => 3, oc: K.holz[1] });
  b.vline(cx, cy - 3, cy, K.eisen[2]);
  b.hline(cx, cx + 2, cy, K.eisen[2]);
  for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) b.set(cx + dx, cy + dy, K.holz[1]);
  b.vline(cx, cy + 7, cy + 13, K.messing[1]);
  ell(b, cx + 0.5, cy + 15, 2, 2, K.messing);
}

function seedDrawers(b, x, y) {
  box(b, x - 1, y - 1, 46, 29, K.holz, { tone: () => 1 });
  const cols = [K.rot, K.gelb, K.laub, K.blau];
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const x0 = x + i * 11, y0 = y + j * 9;
    box(b, x0 + 1, y0 + 1, 9, 7, K.holz, { outline: false, tone: (px, py) => (py === y0 + 1 ? 4 : px === x0 + 9 ? 2 : 3) });
    b.hline(x0 + 4, x0 + 6, y0 + 5, K.messing[2]);
    b.set(x0 + 3, y0 + 3, cols[(i + j) % 4][2]);
    b.set(x0 + 4, y0 + 3, K.leinen[3]); b.set(x0 + 5, y0 + 3, K.leinen[3]); b.set(x0 + 6, y0 + 3, K.leinen[3]);
  }
  shadowRect(b, x, y + 28, 45, 2, 0.25);
}

/** Regalwand: gestrichene Lamellen als ruhiger Hintergrund hinter den Brettern (Pflanzen heben sich ab). */
function shelfWall(b, x0, y0, x1, y1, ramp = K.petrol) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = (x - x0) % 9;
    let col = k === 0 ? ramp[1] : k === 1 ? ramp[3] : ramp[2];
    if (y < y0 + 3) col = mix(col, ramp[1], 0.5);
    b.set(x, y, col);
  }
  box(b, x0 - 3, y0 - 3, x1 - x0 + 7, 3, K.holz);
  for (let y = y0; y <= y1 + 1; y++) { b.set(x0 - 2, y, K.holz[3]); b.set(x0 - 1, y, K.holz[1]); b.set(x0 - 3, y, K.holz[0]); b.set(x1 + 1, y, K.holz[0]); }
}

/** Efeu an einem senkrechten Pfosten, unten auf dem Kniestock verwurzelt. */
function ivyPost(b, x, y0, y1, seed) {
  for (let y = y1; y >= y0; y--) b.set(x + Math.round(Math.sin((y + seed) / 5)), y, K.stiel[1]);
  for (let y = y1 - 2; y >= y0; y -= 3) leaf(b, x + Math.round(Math.sin((y + seed) / 5)) + ((y >> 1) % 2 ? 2 : -2), y, h01(seed, y) < 0.3 ? K.laubK : K.laub);
}

/** Wäscheleine zwischen zwei Haken mit Geschirrtüchern. */
function washline(b, x0, x1, y) {
  b.set(x0, y - 1, K.messing[2]); b.set(x1, y - 1, K.messing[2]);
  const pts = [];
  for (let x = x0; x <= x1; x++) { const t = (x - x0) / (x1 - x0); const yy = y + Math.round(Math.sin(t * Math.PI) * 4); pts.push(yy); b.set(x, yy, K.leinen[1]); }
  const cloths = [[0.16, K.leinen, 8, 10], [0.42, K.rot, 7, 9], [0.68, K.blau, 8, 11]];
  for (const [t, ramp, w, h] of cloths) {
    const cx = Math.round(x0 + t * (x1 - x0)), yy = pts[cx - x0];
    box(b, cx, yy + 1, w, h, ramp);
    for (let i = 1; i < w; i += 3) b.vline(cx + i, yy + 2, yy + h - 1, ramp[3]);
    b.hline(cx, cx + w - 1, yy + h - 2, ramp === K.leinen ? K.rot[2] : K.leinen[3]);
    b.set(cx + 1, yy, K.holz[2]); b.set(cx + w - 2, yy, K.holz[2]);
  }
}

/** Sonnenstrahl durchs Fenster bis auf den Boden (mit Lichtfleck). */
function windowBeams(room, pts, a, night = null) {
  room.beams.push({ pts, rgb: [255, 236, 190], a, when: 'day', soft: 3 });
  if (night) room.beams.push({ pts: night, rgb: [190, 205, 255], a: 0.06, when: 'night', soft: 2 });
}

const ROOMS = {
  laden(b, s, room) {
    shelfWall(b, 92, 12, 155, 90);
    // Schaufenster mit Gardinen, OFFEN-Schild, Fensterbank
    windowAt(b, 12, 18, 64, 66, { bars: [21, 42], hbars: [24], paint: true });
    b.hline(8, 80, 14, K.messing[3]); b.hline(8, 80, 15, K.messing[1]);
    curtain(b, 10, 16, 42, K.rose, true);
    curtain(b, 78, 16, 42, K.rose, false);
    b.art(hangSign('OFFEN'), 44, 22);
    sill(b, 8, 80, 92);
    windowBeams(room, [[14, 20], [74, 20], [134, 186], [58, 186]], 0.12, [[20, 20], [70, 20], [96, 120], [34, 120]]);
    room.beams.push({ pts: [[30, 20], [58, 20], [102, 186], [72, 186]], rgb: [255, 240, 205], a: 0.07, when: 'day', soft: 2 });
    sconce(b, 86, 56, room);
    b.art(S('p_frame', 1), 86, 86);
    b.art(chalkMenu(32, 24, [{ t: 'PREISE', cx: 7 }, { s: 'leaf', n: '10' }, { s: 'heart', n: '1' }]), 102, 90);
    b.art(S('p_frame', 2), 140, 98);
    // Katze im Korb schläft (atmet, Schwanzspitze, Ohr)
    room.anim.push({ x: 20, y: 187, frames: [0, 1, 2, 3].map((f) => S('catsleep', 0, { f })), seq: [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 1, 0, 0, 1, 1, 3, 1, 0], fps: 0.9, p: 0.1, when: 'always' });
  },
  nook(b, s, room) {
    // Bücherregal (Rückwand mit Büchern), Bretter kommen als Teile
    const x0 = 8, x1 = 58, D = K.dunkelholz;
    box(b, x0, 16, x1 - x0 + 1, WALL - 16, D, { tone: (x) => ((x - x0) % 12 === 11 ? 1 : 2) });
    box(b, x0 - 1, 13, x1 - x0 + 3, 3, K.holz);
    const bookCols = [K.rot, K.laubK, K.blau, K.ocker, K.creme, K.terra, K.lila, K.petrol];
    const brr = rng(`ph:books:${s.index}`);
    for (const [yb, skip] of [[44, [16, 30]], [72, [38, 52]], [100, [18, 34]]]) {
      shadowRect(b, x0 + 1, yb - 16, x1 - x0 - 1, 2, 0.3);
      let x = x0 + 2;
      while (x < x1 - 3) {
        const w = 3 + Math.floor(brr() * 2), h = 8 + Math.floor(brr() * 6);
        if (x + w >= skip[0] && x <= skip[1]) { x = skip[1] + 1; continue; }
        const col = bookCols[Math.floor(brr() * bookCols.length)];
        box(b, x, yb - 2 - h, w - 1, h, col, { oc: col[0], tone: (px, py) => (px === x ? 3 : py === yb - 2 - h + 2 ? 4 : 2) });
        x += w + (brr() < 0.15 ? 2 : 0);
      }
    }
    // Fenster mit Fenstersitz
    windowAt(b, 70, 26, 44, 50, { bars: [22], hbars: [20], paint: true });
    b.hline(64, 120, 22, K.messing[3]);
    curtain(b, 68, 24, 34, K.salbei, true);
    curtain(b, 116, 24, 34, K.salbei, false);
    sill(b, 66, 118, 84);
    box(b, 66, 97, 52, 12, K.holz, { tone: (x, y) => (y === 97 ? 4 : (x - 66) % 13 === 0 ? 1 : 2) });
    box(b, 68, 92, 48, 5, K.rose, { tone: (x, y) => (y === 92 ? 4 : y === 96 ? 1 : (x % 4 === 1 && y === 94) ? 1 : 3) });
    box(b, 104, 87, 8, 6, K.petrol);
    // Uhr und Bilder
    clock(b, 140, 70);
    b.art(S('wall', 1), 145, 44);
    b.art(S('p_frame', 2), 132, 92);
    b.art(S('p_frame', 0), 148, 90);
    windowBeams(room, [[72, 28], [112, 28], [150, 186], [104, 186]], 0.11, [[76, 30], [108, 30], [130, 120], [98, 120]]);
    // Katze schläft auf dem Fenstersitz
    room.anim.push({ x: 92, y: 95, frames: [0, 1, 2, 3].map((f) => S('catsleep', 1 + (s.index % 3), { f })), seq: [0, 0, 1, 1, 0, 0, 1, 1, 3, 1, 0, 0, 1, 1, 2, 2], fps: 0.9, p: (s.index % 7) * 0.13, when: 'always' });
  },
  potting(b, s, room) {
    // Lochwand mit Werkzeug
    const x0 = 10, x1 = 74, y0 = 24, y1 = 56;
    box(b, x0, y0, x1 - x0 + 1, y1 - y0 + 1, K.leinen, { tone: (x, y) => ((x - x0) % 4 === 2 && (y - y0) % 4 === 2 ? 1 : (x === x0 || y === y0) ? 4 : 3) });
    shadowRect(b, x0 + 1, y1 + 2, x1 - x0, 2, 0.25);
    b.art(tools(), x0 + 3, y0 + 2);
    // rundes Fenster
    ell(b, 126, 40, 18, 18, K.holz, { tone: (x, y) => ((x - 126) + (y - 40) < -6 ? 3 : 2) });
    for (let y = 26; y <= 54; y++) for (let x = 112; x <= 140; x++) if (Math.hypot(x + 0.5 - 126, y + 0.5 - 40) <= 14) b.clear(x, y);
    b.vline(126, 26, 54, K.holz[2]); b.vline(125, 26, 54, K.holz[3]);
    b.hline(112, 140, 40, K.holz[2]); b.hline(112, 140, 39, K.holz[3]);
    windowBeams(room, [[114, 30], [138, 30], [158, 186], [120, 186]], 0.1, [[116, 32], [136, 32], [150, 130], [124, 130]]);
    seedDrawers(b, 106, 70);
    sconce(b, 86, 60, room);
    b.art(S('wall', 4), 126, 11);
    b.art(S('p_stand', 1), 150, 98);
    b.art(chalkMenu(24, 20, [{ s: 'leaf' }, { s: 'heart' }, { s: 'sun' }]), 80, 74);
  },
  glass(b, s, room) {
    // Glaswand mit weißen Sprossen, Kniestock aus Ziegeln
    const gy0 = 9, gy1 = 92;
    b.clear(5, gy0, RW - 10, gy1 - gy0);
    const fr = K.creme;
    for (let x = 5; x < RW - 5; x += 25) { b.vline(x, gy0, gy1, fr[4]); b.vline(x + 1, gy0, gy1, fr[2]); b.vline(x + 2, gy0, gy1, fr[0]); }
    b.vline(RW - 6, gy0, gy1, fr[2]); b.vline(RW - 5, gy0, gy1, fr[0]);
    for (const y of [gy0, 36, 64]) { b.hline(5, RW - 6, y, fr[4]); b.hline(5, RW - 6, y + 1, fr[2]); b.hline(5, RW - 6, y + 2, fr[0]); }
    for (let x = 5; x < RW - 5; x++) { const k = (x - 5) % 25; if (k > 2) b.set(x, gy0 + 3 + Math.round(Math.abs(k - 13) / 4), fr[3]); }
    // Spiegelungen
    for (let k = 0; k < 6; k++) { const x = 10 + k * 25; for (let i = 0; i < 6; i++) b.set(x + i, 56 - i, [255, 255, 255], 60); }
    for (let y = gy1; y < WALL; y++) for (let x = 0; x < RW; x++) {
      const row = y - gy1, off = Math.floor(row / 4) % 2 ? 5 : 0, cell = Math.floor((x + off) / 10);
      let col = h01(cell, Math.floor(row / 4), s.seed) < 0.25 ? K.backstein[3] : K.backstein[2];
      if (row % 4 === 0) col = mix(col, K.backstein[4], 0.4);
      if (row % 4 === 3 || (x + off) % 10 === 0) col = K.backstein[1];
      b.set(x, y, col);
    }
    for (const x of [5 + 25 * (1 + (s.index % 2)), 5 + 25 * 4]) ivyPost(b, x + 4, 14, gy1 - 1, s.seed + x);
    sill(b, 4, RW - 5, 96);
    windowBeams(room, [[10, 12], [150, 12], [160, 190], [40, 190]], 0.09, [[30, 12], [130, 12], [140, 150], [50, 150]]);
    // Lampions an einer Schnur
    for (const lx of [55, 105]) {
      b.vline(lx, CEIL, CEIL + 8, K.eisen[3]);
      ell(b, lx + 0.5, CEIL + 12, 3, 3.4, K.lampe, { tone: (x, y) => (y < CEIL + 11 ? 4 : 3) });
      for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) if (inEll(lx + 0.5, CEIL + 12, 3, 3.4)(lx + i, CEIL + 9 + j)) b.glow(lx + i, CEIL + 9 + j, j < 3 ? K.lampe[4] : K.lampe[3], false);
      room.halos.push({ x: lx + 0.5, y: CEIL + 12, r: 20, rgb: [255, 200, 120], a: 0.34 });
    }
  },
  stairs(b, s, room) {
    // Treppe an der Rückwand, von links unten nach rechts oben durch die Decke
    const steps = 12, H = K.holz, D = K.dunkelholz;
    for (let i = 0; i < steps; i++) {
      const sx = 8 + i * 12, top = WALL - 9 * (i + 1);
      for (let x = sx; x < sx + 12; x++) {
        b.set(x, top - 3, H[0]);
        b.set(x, top - 2, H[4]);
        b.set(x, top - 1, H[3]);
        b.set(x, top, H[3]);
        b.set(x, top + 1, H[1]);
        for (let y = top + 2; y < top + 9; y++) b.set(x, y, y === top + 2 ? H[0] : y < top + 4 ? D[2] : D[3]);
        for (let y = top + 9; y < WALL - 4; y++) b.set(x, y, (x - sx) === 0 ? D[1] : D[2]);
      }
      b.vline(sx, top - 2, top + 8, H[1]);
      if (i % 2 === 0) { b.vline(sx + 6, top - 15, top - 3, H[1]); b.vline(sx + 5, top - 15, top - 3, H[3]); }
    }
    for (const [dy, c] of [[-16, H[0]], [-15, H[4]], [-14, H[2]], [-13, H[0]]]) b.line(8, WALL - 9 + dy, 8 + 12 * steps, WALL - 9 * (steps + 1) + dy, c);
    // Unter der Treppe: Schrank mit Tür und Herz
    box(b, 14, 80, 40, WALL - 84, D);
    box(b, 16, 82, 17, WALL - 88, H);
    box(b, 35, 82, 17, WALL - 88, H);
    b.set(31, 96, K.messing[3]); b.set(37, 96, K.messing[3]);
    for (const [x, y] of [[23, 88], [25, 88], [22, 89], [23, 89], [24, 89], [25, 89], [26, 89], [23, 90], [24, 90], [25, 90], [24, 91]]) b.set(x, y, K.rot[2]);
    washline(b, 8, 58, 14);
    b.art(S('p_frame', 0), 30, 50);
    b.art(S('p_frame', 2), 70, 30);
    b.art(S('p_stand', 1), 136, 98);
    sconce(b, 100, 70, room);
  },
};

