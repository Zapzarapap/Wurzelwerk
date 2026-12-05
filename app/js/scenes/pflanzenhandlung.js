// Pflanzenhandlung (v0.6) – ein gemütlicher, lebendiger Pflanzenladen als „Puppenhaus“ im Querschnitt.
// API und Stilregeln: docs/SZENEN.md. Sprites und Kleinteile: pflanzenhandlung_art.js.
//
// Jeder Abschnitt ist ein Zimmer (160×200 Welt-Pixel). Zimmer 0 ist der Laden (Schaufenster mit
// Hängeschild, Wandregale mit Deko-Gruppen, Hängeampel, Theke mit Kasse, Tüten und Glocke,
// Gießstation, Katzenkorb). Danach wächst das Haus im Wechsel um Leseecke, Werkstatt, Wintergarten
// und Treppenhaus – nach oben (Etagen) und zur Seite (Anbauten). Jedes Zimmer hat feste, organisch
// verteilte Stellplätze auf verschiedenen Höhen (Fensterbank, Regalbretter, Hängeampeln, Theke,
// Pflanzenständer, Bodengruppen, Treppenstufen).
// Einbettung: Jeder Stellplatz hat ein Kontaktteil (weicher Schatten nach rechts unten, oft Untersetzer,
// Korbmatte, Schiefertablett oder Holzscheibe) – Töpfe stehen *auf* dem Möbel, nicht davor.
// Außen: Gasse mit Nachbarhäusern (Fensterläden, Blumenkästen), Pflaster, Bordstein, Kopfsteinstraße,
// Laternen, Auslage (Kreideschild, Blumeneimer, Fahrrad, Bank); Himmel mit Wolken, Spatz, Rauch.
// Nacht: warmes Innenlicht (Lampen, Lichterkette, erleuchtete Fenster) vor blauer Gasse.
import { PixelArt, SHADE, BASE, LIGHT, HIGH, C, Buf, rgbRamp, mix, rampAt, ditherPick, text, textWidth } from '../scenekit/draw.js';
import { gridSequence } from '../scenekit/engine.js';
import { rng, noise, vnoise, bayer, hashString, pick } from '../scenekit/rng.js';
import { prop, propBox } from '../scenekit/props.js';
import { fgSlots, paintPuddle, paintLeaves, speckle } from '../scenekit/ground.js';
import { R, RH_, S, SIZE, boxOf, hangSign, shopSign, tools, RW, RH, CEIL, WALL, SLAB, ROOF, GROUND, PAD } from './pflanzenhandlung_art.js';

export { RW, RH };
const GRID = { cw: RW, ch: RH, aspect: 1.25, start: [1, 1] };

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

// Tapeten-Themen pro Zimmer
export const THEMES = [
  { wall: 'cream', paper: 'sprig', wains: 'sage', rug: 'oval', rugCols: ['terracotta', 'cream'] },
  { wall: 'sage', paper: 'stripe', wains: 'wood', rug: 'kilim', rugCols: ['petal_red', 'cream'] },
  { wall: 'rose', paper: 'dot', wains: 'sage', rug: 'round', rugCols: ['leaf_sage', 'cream'] },
  { wall: 'ochre', paper: 'diamond', wains: 'darkwood', rug: 'runner', rugCols: ['rose', 'cream'] },
  { wall: 'teal', paper: 'stripe', wains: 'wood', rug: 'oval', rugCols: ['ochre', 'cream'] },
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

  front(scene) {
    const out = [];
    // Efeu rankt an den Hauskanten und hängt von der Traufe (überlappt leicht)
    const tops = columnTops(scene);
    for (const [c, t] of tops) {
      const rr = rng(`ph:ivy:${c}`);
      const x0 = t.x, x1 = t.x + RW;
      if (rr() < 0.75) out.push({ kind: 'ivy', v: Math.floor(rr() * 3), x: x0 + 1, y: t.y + 2, z: 0, flip: false });
      if (rr() < 0.5) out.push({ kind: 'ivy', v: Math.floor(rr() * 3), x: x1 - 2, y: t.y + 2, z: 0, flip: true });
    }
    // Zweige und Blätter ragen vom Weltrand ins Bild (nur Plätze, an denen nie eine Pflanze steht)
    const rf = rng(`ph:fg:${scene.W}`);
    const { x0, x1 } = houseSpan(scene);
    for (const sl of fgSlots(scene, rf, { sides: ['left', 'right', 'top'], n: 6, w: 22, h: 26, gap: 50, depth: 0.8 })) {
      if (sl.x > x0 - 6 && sl.x < x1 + 6 && sl.side === 'top') continue;
      if (sl.side === 'top' && (sl.x > x0 - 20 && sl.x < x1 + 20)) continue;
      out.push({ kind: 'branch', v: Math.floor(rf() * 3) + (sl.side === 'top' ? 10 : 0), x: sl.x, y: sl.y, z: 1, flip: sl.side === 'right' });
    }
    return out;
  },

  sprite(p) {
    return S(p.kind, p.v ?? 0, p);
  },

  paint(scene) {
    const { W, H } = scene;
    const b = new Buf(W, H);
    const halos = [], beams = [], motes = [], smoke = [], anim = [], flicker = [], glints = [];
    const groundY = scene.content.y1 - GROUND;
    const ex = { halos, smoke, anim, flicker, glints, motes };
    paintExterior(b, scene, groundY, ex);
    for (const s of scene.sections) {
      const room = paintRoom(s, scene);
      b.queue.push(['room', room, s]);
      const wx = (x) => s.rect.x + (s.mirror ? RW - x : x);
      for (const h of room.halos) halos.push({ ...h, x: wx(h.x), y: s.rect.y + h.y });
      for (const bm of room.beams) beams.push({ ...bm, pts: bm.pts.map(([x, y]) => [wx(x), s.rect.y + y]) });
      for (const m of room.motes) motes.push({ ...m, x: wx(m.x), y: s.rect.y + m.y });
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
      { side: 'top', size: 26, rgb: [196, 214, 236], a: 0.22, aNight: 0.1 },
      { side: 'bottom', size: 14, rgb: [14, 12, 16], a: 0.28, aNight: 0.3 },
      { side: 'left', size: 14, rgb: [14, 12, 16], a: 0.2, aNight: 0.26 },
      { side: 'right', size: 14, rgb: [14, 12, 16], a: 0.2, aNight: 0.26 },
    ];
    const mist = [];
    for (let k = 0; k < 3; k++) mist.push({ x: scene.W * (0.2 + k * 0.3), y: groundY - 4, rx: 60, ry: 9, rgb: [226, 220, 210], a: 0.07, aNight: 0.1 });
    return {
      ...res, halos, beams, indoor, indoorWarm: [226, 176, 128], sky: true, skySeed: 11, outside: [70, 52, 40], mist, edges,
      fx: { motes, smoke, anim, flicker, glints },
    };
  },
};

function houseSpan(scene) {
  return { x0: scene.content.x0 + PAD.left, x1: scene.content.x1 - PAD.right };
}

// --- Möbel, Deko, Kontaktteile (rein) -------------------------------------------------------------------

/** Teil in Zimmer-Koordinaten (lx, ly, lz) → Welt; spiegelt mit dem Zimmer. */
const put = (s, kind, lx, ly, lz, extra = {}) => ({
  ...extra, kind, x: s.rect.x + (s.mirror ? RW - lx : lx), y: s.rect.y + ly, z: s.rect.y + lz, flip: !!extra.flip !== s.mirror,
});
const putProp = (s, name, v, lx, ly, lz, extra = {}) => {
  const p = put(s, undefined, lx, ly, lz, extra);
  delete p.kind;
  return { ...p, prop: name, v };
};

/** Frei stehende Deko, die Pflanzen ausweicht: Name → [Sprite-Art, Box-Funktion]. */
const BIG = { sink: 1, barrow: 1, stepl: 1, pouf: 1, bucket: 1, coatrack: 1, boots: 1, umbrella: 1, soilbin: 1, catbed: 1 };

/** Deko auf freien Spots, je nach Art: [Wahrscheinlichkeit, Liste]. Einträge mit 'g:' sind Deko-Gruppen (art), 'x:' eigene Teile. */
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
      } else if (rng(`ph:hang:${sp.key}`)() < 0.9) out.push({ prop: 'basket', v: s.index % 2, x: sp.x, y: s.rect.y + CEIL, z: sp.z, spot: sp.key });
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
      out.push({ prop: name, v, x, y, z: sp.z, flip, spot: sp.key, yield: kind === 'floor', box: propBox(name, x, y) });
    }
  });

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
    // Obstkiste und Topfstapel im Laden (weichen Pflanzen aus)
    { const q = put(s, 'potrow', 104, 127, 127, { v: 0 }); out.push({ ...q, yield: true, box: boxOf('potrow', q.x, q.y) }); }
  } else if (s.type === 'nook') {
    for (const [y, z, v] of [[100, 9, 0], [72, 11, 1], [44, 13, 2]]) P('bookboard', 33, y, z, { v });
    P('lamp', 148, 166, 166);
    P('armchair', 124, 168, 168, { v: (s.theme + 1) % 3, flip: false });
    P('sidetable', 96, 160, 160);
    const bk = putProp(s, 'books', 1, 72, 186, 186);
    { const q = put(s, 'potrow', 36, 128, 128, { v: 1 }); out.push({ ...q, yield: true, box: boxOf('potrow', q.x, q.y) }); }
    out.push({ ...bk, yield: true, box: propBox('books', bk.x, bk.y) });
  } else if (s.type === 'potting') {
    P('bench', 43, 122, 122);
    P('wallboard', 40, 66, 11);
    P('ladder', 128, 164, 164);
    const sk = putProp(s, 'sack', 1, 132, 192, 192);
    out.push({ ...sk, yield: true, box: propBox('sack', sk.x, sk.y) });
  } else if (s.type === 'glass') {
    P('wicker', 118, 166, 166, { flip: false });
    P('roundtable', 92, 170, 170);
    out.push(putProp(s, 'teacup', 1, 92, 161, 170.1));
  } else if (s.type === 'stairs') {
    P('bench2', 44, 128, 128);
    out.push(putProp(s, 'catsit', 0, 34, 120, 128.1));
  }
}

/** Kontaktteile an jedem Stellplatz: weicher Schatten, Untersetzer, Matten – bleiben auch bei Belegung stehen. */
function contactPieces(scene, out) {
  for (const sp of scene.spots) {
    if (sp.kind === 'hang') continue;
    const r = rng(`ph:contact:${sp.section}:${sp.lx}:${sp.ly}`);
    const u = r(), w = Math.floor(r() * 4);
    if (sp.kind === 'floor') {
      if (u < 0.42) out.push({ kind: 'mat', v: w, x: sp.x, y: sp.y + 1, z: sp.z - 0.07, flip: false });
      else {
        out.push({ kind: 'cfloor', v: 0, x: sp.x, y: sp.y, z: sp.z - 0.05, flip: false });
        if (u < 0.7) out.push({ kind: 'saucer', v: w, x: sp.x, y: sp.y, z: sp.z - 0.03, flip: false });
      }
    } else {
      out.push({ kind: 'cshelf', v: 0, x: sp.x, y: sp.y, z: sp.z - 0.05, flip: false });
      if (u < 0.55) out.push({ kind: 'saucer', v: w, x: sp.x, y: sp.y, z: sp.z - 0.03, flip: false });
    }
  }
}

/** Straßenmöbel und Auslage außen (Inhaltskoordinaten: stabil beim Wachsen). */
function streetPieces(scene, out) {
  const groundY = scene.content.y1 - GROUND;
  const { x0, x1 } = houseSpan(scene);
  const L = [['lamp', 0], ['chalkA', 0], ['bike', 0], ['barrel', 0], ['parkbench', 1], ['lamp', 0], ['chalkA', 2]];
  const Rt = [['buckets', 0], ['lamp', 0], ['parkbench', 0], ['barrel', 0], ['bike', 0], ['chalkA', 1], ['buckets', 2]];
  const place = (list, side) => {
    let x = side < 0 ? x0 - 18 : x1 + 18;
    list.forEach(([kind, v], k) => {
      const w = kind === 'lamp' ? 14 : SIZE[kind][0];
      x += side * (w / 2 + (k ? 6 : 0));
      const y = groundY + 9 + (kind === 'lamp' ? 5 : kind === 'barrel' || kind === 'buckets' ? 3 : 0) + (k % 2) * 2;
      if (x - w / 2 > 2 && x + w / 2 < scene.W - 2) {
        const flip = side > 0 && kind !== 'chalkA';
        if (kind === 'lamp') out.push({ kind: 'streetlamp', v: 0, x, y: groundY + 12 + (k % 2) * 2, z: groundY + 12, flip: side < 0 });
        else out.push({ kind, v, x, y, z: y, flip: flip && (kind === 'bike' || kind === 'parkbench') });
      }
      x += side * (w / 2);
    });
  };
  place(L, -1);
  place(Rt, 1);
}

// =====================================================================================================
// Hintergrund (paint) – Hilfen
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
    if (art instanceof PixelArt) art.drawTo(ctx, x, y, g);
    else if (art?.img) {
      ctx.drawImage(art.img, x - art.ax, y - art.ay);
      if (art.glow) g.drawImage(art.glow, x - art.ax, y - art.ay);
    }
  }
  return res;
}

const CLOUD = rgbRamp(['#7f98bc', '#a9c0de', '#d0e0f2', '#eaf3fb', '#ffffff']);

/** Pixel-Wolke: Haufen aus Ellipsen mit flachem Boden, oben hell, unten bläulich (gedithert). */
function cloud(b, cx, base, w, h, seed) {
  const rnd = rng(`ph:cl:${seed}`);
  const n = 3 + Math.floor(rnd() * 3), puffs = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const r = h * (0.5 + 0.5 * Math.sin(Math.PI * (0.15 + t * 0.7))) * (0.75 + rnd() * 0.3);
    puffs.push({ x: cx - w / 2 + t * w, y: base - r * 0.62, rx: r * 1.3, ry: r });
  }
  const top = base - h * 1.05;
  for (let y = Math.floor(top); y <= base; y++)
    for (let x = Math.floor(cx - w / 2 - h * 1.4); x <= Math.ceil(cx + w / 2 + h * 1.4); x++) {
      let inside = false;
      for (const p of puffs) if (((x + 0.5 - p.x) / p.rx) ** 2 + ((y + 0.5 - p.y) / p.ry) ** 2 <= 1) { inside = true; break; }
      if (!inside) continue;
      const u = (y - top) / (base - top + 1);
      const t = 4 - u * 2.9 + (noise(x, y, 9) - 0.5) * 0.5 + (x < cx ? 0.12 : -0.1);
      const k = Math.max(0.6, Math.min(3.99, t)), f = k - Math.floor(k);
      b.set(x, y, ditherPick(CLOUD[Math.floor(k)], CLOUD[Math.floor(k) + 1], f, x, y));
    }
}

function paintClouds(b, scene, groundY) {
  const { W } = scene, ox = scene.ox;
  const cw = 78, ch = 46;
  for (let cy = 2; cy < 14; cy++) {
    const yBase = groundY - 96 - cy * ch;
    if (yBase < -10) break;
    for (let cx = Math.floor(-ox / cw) - 1; cx * cw + ox < W + cw; cx++) {
      const rnd = rng(`ph:cloud:${cx}:${cy}`);
      if (rnd() < 0.5) continue;
      const w = 24 + Math.floor(rnd() * 28), h = 7 + Math.floor(rnd() * 6);
      cloud(b, cx * cw + ox + 12 + Math.floor(rnd() * 40), yBase + Math.floor(rnd() * 20) - 8, w, h, `${cx}:${cy}`);
    }
  }
}

/** Kulisse hinter dem Haus: ferne Hügel, Bäume, kleine Häuser mit Licht im Fenster. */
function paintBackdrop(b, scene, groundY, ex) {
  const { W } = scene;
  const cx0 = scene.ox;
  const far = rgbRamp(['#3c5a5a', '#5e8078', '#7c9c8c', '#98b4a0', '#b4ccb4']);
  const near = rgbRamp(['#2e4a32', '#4a6e44', '#628a52', '#7ca462', '#9cc078']);
  const hill = (x, a, f, p) => Math.round(Math.sin((x - cx0) / f + p) * a + Math.sin((x - cx0) / (f * 0.43) + p * 2) * a * 0.35);
  for (let x = 0; x < W; x++) {
    const t1 = groundY - 70 + hill(x, 10, 38, 1.3);
    for (let y = t1; y < groundY; y++) {
      const k = (y - t1) / 30;
      b.set(x, y, y === t1 ? far[3] : ditherPick(far[2], far[3], Math.max(0, 0.5 - k), x, y) === far[3] && noise(x >> 1, y >> 1, 41) > 0.8 ? far[1] : ditherPick(far[2], far[3], Math.max(0, 0.45 - k), x, y));
    }
    const t2 = groundY - 38 + hill(x, 7, 26, 4.1);
    for (let y = t2; y < groundY; y++) b.set(x, y, y === t2 ? near[3] : y === t2 + 1 ? near[2] : noise(x >> 1, y >> 1, 43) > 0.75 ? near[1] : near[2]);
  }
  const step = 34;
  for (let k = Math.floor(-cx0 / step) - 1; k * step + cx0 < W + step; k++) {
    const rr = rng(`ph:backdrop:${k}`);
    const x = k * step + cx0 + Math.floor(rr() * 20);
    const base = groundY - 38 + hill(x, 7, 26, 4.1) + 2;
    const kind = rr();
    if (kind < 0.3) {
      const w = 10 + Math.floor(rr() * 5), h = 7 + Math.floor(rr() * 3);
      b.rect(x, base - h, w, h + 2, rr() < 0.5 ? R.cream[1] : R.rose[1]);
      for (let j = 0; j < 5; j++) b.hline(x - 1 + j, x + w - j, base - h - 1 - j, R.roof[j === 0 ? 0 : 1]);
      const wx = x + 2 + Math.floor(rr() * (w - 5)), wy = base - h + 2;
      b.glow(wx, wy, C.lamp[2]); b.glow(wx + 1, wy, C.lamp[2]); b.glow(wx, wy + 1, C.lamp[1]); b.glow(wx + 1, wy + 1, C.lamp[1]);
      ex.halos.push({ x: wx + 1, y: wy + 1, r: 6, rgb: [255, 200, 120], a: 0.3 });
    } else if (kind < 0.85) {
      const r = 5 + Math.floor(rr() * 4), ty = base - 4 - r;
      b.rect(x, ty + r, 2, 6, C.wood[1]);
      b.ellipse(x + 1, ty, r, r * 0.9, near[0]);
      b.ellipse(x + 1, ty, r - 1, r * 0.9 - 1, near[2]);
      b.ellipse(x - 1, ty - 2, r * 0.5, r * 0.4, near[3]);
    }
  }
}

const NB = {
  walls: ['plaster', 'plasterB', 'plasterY', 'plasterR', 'plaster', 'plasterY'],
  doors: [R.teal, R.brick, R.shutter, R.slate],
  shutters: [R.shutter, R.shutterB, R.shutter, R.brick],
  roofs: [R.roof, R.slate, R.roof, R.brick],
  box: [['petal_red', 'petal_pink'], ['petal_yellow', 'petal_orange'], ['petal_purple', 'petal_white'], ['petal_pink', 'petal_white']],
};

/** Fenster eines Nachbarhauses: Läden, Glas (nachts leuchtend, wenn lit), Sprossen, Blumenkasten. */
function nbWindow(b, x, y, w, h, rnd, ex, wall, o) {
  const sh = NB.shutters[o.shut], fl = NB.box[o.box];
  // Läden
  for (const sx of [x - 4, x + w + 1]) {
    for (let j = 0; j < h; j++) for (let i = 0; i < 3; i++) b.set(sx + i, y + j, i === 0 ? sh[3] : i === 2 ? sh[1] : j % 3 === 1 ? sh[1] : sh[2]);
    b.vline(sx - 1, y - 1, y + h, sh[0]); b.vline(sx + 3, y - 1, y + h, sh[0]);
    b.hline(sx, sx + 2, y - 1, sh[0]); b.hline(sx, sx + 2, y + h, sh[0]);
  }
  b.rect(x - 1, y - 1, w + 2, h + 2, wall[4]);
  b.hline(x - 1, x + w, y - 1, R.cream[3]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const lit = o.lit;
    const col = lit ? (j < h / 2 ? C.lamp[3] : C.lamp[2]) : mix(R.glass[2], R.glass[1], j / h * 0.6);
    if (lit) b.glow(x + i, y + j, col); else b.set(x + i, y + j, (i + j) % 7 === 0 && i < w / 2 ? R.glass[4] : col);
  }
  b.vline(x + (w >> 1), y, y + h - 1, wall[4]); b.hline(x, x + w - 1, y + (h >> 1), wall[4]);
  if (o.lit) { ex.halos.push({ x: x + w / 2, y: y + h / 2, r: 14, rgb: [255, 196, 110], a: 0.3 }); }
  // Vorhang-Zipfel
  if (o.lit) for (let j = 0; j < h - 3; j++) { b.set(x, y + j, R.rose[2]); if (j < h / 2) b.set(x + w - 1, y + j, R.rose[2]); }
  // Brett + Blumenkasten
  b.hline(x - 2, x + w + 1, y + h, R.cream[3]);
  b.hline(x - 2, x + w + 1, y + h + 1, wall[1]);
  const by = y + h + 2;
  b.rect(x - 2, by, w + 4, 3, C.wood[2]);
  b.hline(x - 2, x + w + 1, by, C.wood[3]);
  b.hline(x - 2, x + w + 1, by + 2, C.wood[0]);
  for (let i = -2; i < w + 2; i++) {
    const nz = noise(x + i, by, 3);
    b.set(x + i, by - 1, nz > 0.3 ? C.leaf[2] : C.leaf[1]);
    if (nz > 0.45) { b.set(x + i, by - 2, nz > 0.8 ? C[fl[0]][3] : C.leaf[3]); }
    if (nz > 0.7) b.set(x + i, by - 3, C[fl[i & 1 ? 0 : 1]][i & 2 ? 3 : 2]);
    if (nz < 0.22) { b.set(x + i, by + 3, C.leaf[2]); if (nz < 0.1) b.set(x + i, by + 4, C.leaf[1]); }
  }
}

/** Reihenhaus-Fassade mit Dach, Fenstern, Tür, Kamin. x = linke Kante, w Breite, h Höhe über dem Boden. */
function paintNeighbor(b, x, w, h, groundY, rnd, ex, k) {
  const wall = R[NB.walls[Math.floor(rnd() * NB.walls.length)]];
  const roof = NB.roofs[Math.floor(rnd() * NB.roofs.length)];
  const top = groundY - h, seed = Math.floor(rnd() * 1000);
  for (let y = top; y < groundY; y++) for (let xx = x; xx < x + w; xx++) {
    const n = noise(xx, y, seed);
    let col = wall[2];
    if (n > 0.93) col = wall[3]; else if (n < 0.05) col = wall[1];
    if (vnoise(xx, y, 9, seed) > 0.68) col = mix(col, wall[1], 0.22);
    if (xx === x) col = wall[3]; else if (xx === x + w - 1) col = wall[1];
    b.set(xx, y, col);
  }
  b.vline(x - 1, top, groundY - 1, wall[0]);
  // Gurtband zwischen den Geschossen und Sockel
  const mid = top + Math.round(h * 0.46);
  b.hline(x, x + w - 1, mid, wall[4]); b.hline(x, x + w - 1, mid + 1, wall[1]);
  for (let y = groundY - 5; y < groundY; y++) for (let xx = x; xx < x + w; xx++) b.set(xx, y, y === groundY - 5 ? C.stone[3] : (xx + (y & 1) * 3) % 6 === 0 ? C.stone[1] : noise(xx >> 1, y, 5) > 0.5 ? C.stone[2] : mix(C.stone[2], wall[2], 0.3));
  // Dach (Giebel zur Gasse)
  const rh = Math.round(w * 0.46);
  const cx = x + w / 2;
  for (let j = 0; j <= rh; j++) {
    const hw = (w / 2 + 2) * (1 - j / (rh + 1));
    for (let xx = Math.ceil(cx - hw); xx <= Math.floor(cx + hw - 1); xx++) {
      const row = Math.floor(j / 3), off = row % 2 ? 2 : 0;
      let col = roof[2];
      if (j % 3 === 0) col = roof[1]; else if ((xx + off) % 5 === 0) col = roof[1]; else if (j % 3 === 2) col = roof[3];
      if (xx === Math.ceil(cx - hw) || xx === Math.floor(cx + hw - 1)) col = roof[0];
      b.set(xx, top - 1 - j, col);
    }
  }
  b.hline(Math.ceil(cx - (w / 2 + 2)) - 0, Math.floor(cx + w / 2 + 1), top, C.wood[0]);
  b.hline(Math.ceil(cx - (w / 2 + 2)) + 1, Math.floor(cx + w / 2), top - 1, C.wood[3]);
  // Dachfenster
  if (rh >= 12) {
    const dx = Math.round(cx) - 1, dy = top - 7 - Math.floor(rh * 0.2);
    b.rect(dx - 2, dy - 3, 7, 7, R.cream[3]);
    b.rect(dx - 1, dy - 2, 5, 5, R.cream[0]);
    const lit = rnd() < 0.6;
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { if (lit) b.glow(dx - 1 + i + 0, dy - 2 + j, C.lamp[2]); else b.set(dx - 1 + i, dy - 2 + j, R.glass[2]); }
    if (lit) ex.halos.push({ x: dx + 1, y: dy, r: 9, rgb: [255, 196, 110], a: 0.3 });
  }
  // Kamin
  if (rnd() < 0.55) {
    const chx = Math.round(cx + (rnd() < 0.5 ? -1 : 1) * w * 0.22), chy = top - Math.round(rh * 0.55);
    for (let y = chy - 9; y < chy + 6; y++) for (let xx = chx; xx < chx + 6; xx++) b.set(xx, y, xx === chx ? R.brick[0] : xx === chx + 5 ? R.brick[1] : (y + (xx & 1)) % 3 === 0 ? R.brick[1] : R.brick[2]);
    b.hline(chx - 1, chx + 6, chy - 10, C.stone[3]); b.hline(chx - 1, chx + 6, chy - 9, C.stone[1]);
    ex.smoke.push({ x: chx + 3, y: chy - 11, p: rnd() * 6, n: 7, h: 28, a: 0.5 });
  }
  // Fenster und Tür
  const doorLeft = rnd() < 0.5, o = () => ({ shut: Math.floor(rnd() * NB.shutters.length), box: Math.floor(rnd() * NB.box.length), lit: rnd() < 0.62 });
  const ww = 7, wh = 9, upY = top + Math.round(h * 0.12) + 1, gY = mid + 7;
  const slots = w >= 42 ? [x + 11, x + w - 11 - ww] : [Math.round(cx - ww / 2)];
  for (const sx of slots) nbWindow(b, sx, upY, ww, wh, rnd, ex, wall, o());
  const dxs = doorLeft ? x + 6 : x + w - 6 - 9;
  const winx = w >= 42 ? (doorLeft ? x + w - 11 - ww : x + 11) : null;
  if (winx !== null) nbWindow(b, winx, gY, ww, wh - 1, rnd, ex, wall, o());
  // Tür mit Bogen, Fensterchen, Klinke, Stufen
  const dr = NB.doors[Math.floor(rnd() * NB.doors.length)], dh = 17, dw = 9, dy = groundY - 5 - dh;
  b.rect(dxs - 1, dy - 2, dw + 2, dh + 2, R.cream[4]);
  for (let j = 0; j < dh; j++) for (let i = 0; i < dw; i++) {
    const arch = j < 3 && Math.hypot(i - 4, j - 3) > 4.6;
    b.set(dxs + i, dy + j, arch ? wall[2] : i === 0 ? dr[3] : i === dw - 1 ? dr[1] : (j > 8 && (i === 2 || i === 6)) ? dr[1] : dr[2]);
  }
  const lit = rnd() < 0.6;
  for (let i = 2; i < 7; i++) for (let j = 2; j < 6; j++) { if (lit) b.glow(dxs + i, dy + j, C.lamp[2]); else b.set(dxs + i, dy + j, R.glass[2]); }
  b.vline(dxs + 4, dy + 2, dy + 5, dr[1]);
  b.set(dxs + 7, dy + 11, C.lamp[3]);
  if (lit) ex.halos.push({ x: dxs + 4, y: dy + 4, r: 12, rgb: [255, 196, 110], a: 0.26 });
  b.hline(dxs - 2, dxs + dw + 1, groundY - 5, C.stone[3]);
  // Topfpflanzen neben der Tür und Wandlaterne
  const px = doorLeft ? dxs + dw + 3 : dxs - 6;
  for (let i = 0; i < 2; i++) {
    const bx = px + i * 4, by = groundY - 6;
    b.rect(bx, by - 3, 3, 3, C.terracotta[2]); b.hline(bx, bx + 2, by - 3, C.terracotta[3]);
    b.ellipse(bx + 1.5, by - 6, 2.6, 3, C.leaf[2]); b.set(bx + 1, by - 8, C.leaf[4]); b.set(bx, by - 6, C.leaf[3]);
    if (i === 1 && k % 2) { b.set(bx + 2, by - 7, C.petal_pink[3]); b.set(bx + 1, by - 5, C.petal_pink[2]); }
  }
  const lx = doorLeft ? dxs + dw + 3 : dxs - 3;
  b.glow(lx, dy + 2, C.lamp[2]); b.glow(lx, dy + 3, C.lamp[1]); b.set(lx, dy + 1, C.dark[3]); b.set(lx, dy + 4, C.dark[3]);
  ex.halos.push({ x: lx, y: dy + 3, r: 14, rgb: [255, 200, 120], a: 0.3 });
  // Rosenranke an der Wand
  if (rnd() < 0.6) {
    const rx = x + 1 + Math.floor(rnd() * 3);
    for (let j = 0; j < 22; j++) for (let i = 0; i < 3; i++) if (noise(rx + i, groundY - 6 - j, seed + 7) > 0.35 + j / 40) { b.set(rx + i, groundY - 6 - j, noise(i, j, seed) > 0.8 ? C.petal_pink[3] : noise(i, j, seed + 1) > 0.5 ? C.leaf[2] : C.leaf[1]); }
  }
}

function paintNeighbors(b, scene, groundY, ex) {
  const { W } = scene;
  const { x0, x1 } = houseSpan(scene);
  for (const side of [-1, 1]) {
    let edge = side < 0 ? x0 : x1;
    for (let k = 0; k < 10; k++) {
      const rnd = rng(`ph:nb:${side}:${k}`);
      const w = 34 + Math.floor(rnd() * 14), h = 56 + Math.floor(rnd() * 34);
      const xa = side < 0 ? edge - w : edge;
      if (xa > W + 4 || xa + w < -4) break;
      paintNeighbor(b, xa, w, h, groundY, rnd, ex, k);
      edge += side * w;
    }
  }
}

/** Straße: Pflaster, Bordstein, Kopfsteinpflaster; Moos in den Fugen, Pfützen, Laub. */
function paintStreet(b, scene, groundY, ex) {
  const { W, H } = scene, ox = scene.ox;
  const stoneW = rgbRamp(['#4a423c', '#6e6258', '#8e8072', '#aa9c8a', '#c8baa6']);
  const cob = rgbRamp(['#2e2a2c', '#46403e', '#5e5650', '#7a7066', '#968a7c']);
  for (let y = groundY; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y - groundY, xi = x - ox;
    let col;
    if (k < 3) col = k === 0 ? C.stone[0] : k === 1 ? C.stone[2] : C.stone[1];
    else if (k < 19) {
      const row = Math.floor((k - 3) / 5), off = row % 2 ? 6 : 0, cell = Math.floor((xi + off) / 12);
      const n = noise(cell, row, 31), inRow = (k - 3) % 5;
      const edge = inRow === 4 || (xi + off) % 12 === 0;
      col = n > 0.66 ? stoneW[3] : n > 0.33 ? stoneW[2] : mix(stoneW[2], R.wicker[2], 0.22);
      if (inRow === 0 && !edge) col = mix(col, stoneW[4], 0.3);
      if (noise(xi, y, 4) > 0.94) col = mix(col, stoneW[4], 0.4);
      if (edge) col = noise(xi, y, 8) > 0.85 ? C.moss[2] : stoneW[1];
      if (k < 7) col = mix(col, [20, 14, 12], 0.3 * (1 - (k - 3) / 4)); // Schatten am Sockel
    } else if (k < 21) col = k === 19 ? stoneW[4] : k === 20 ? stoneW[2] : stoneW[1];
    else {
      const row = Math.floor((k - 21) / 3), off = row % 2 ? 2 : 0, cell = Math.floor((xi + off) / 5);
      const n = noise(cell, row, 71), inRow = (k - 21) % 3;
      col = n > 0.7 ? cob[3] : n > 0.35 ? cob[2] : cob[1];
      if (inRow === 2 || (xi + off) % 5 === 0) col = cob[0];
      else if (inRow === 0) col = mix(col, cob[4], 0.2);
      if (k === 21) col = mix(col, [10, 8, 10], 0.5);
    }
    b.set(x, y, col);
  }
  // Gras und Blümchen in den Fugen am Sockel
  for (let x = 0; x < W; x++) {
    const xi = x - ox;
    if (noise(xi, 3, 12) > 0.8) { b.set(x, groundY - 1, C.leaf[3]); b.set(x, groundY - 2, C.leaf[4]); if (noise(xi, 4, 12) > 0.7) b.set(x, groundY - 3, noise(xi, 5, 12) > 0.5 ? C.petal_yellow[3] : C.petal_white[3]); }
  }
  // Pfützen auf der Straße (Himmel spiegelt, Mondglanz) und Laub am Bordstein
  for (let i = 0; i < 4; i++) {
    const rr = rng(`ph:pud:${i}`), cx = Math.floor(rr() * 200) + i * 160 + ox, cy = groundY + 26 + Math.floor(rr() * 5);
    if (cx < W - 10) paintPuddle(b, cx, cy, 8 + rr() * 5, 2, { rgb: [70, 86, 98], shine: [200, 218, 232], moon: true, seed: i });
  }
  for (let i = 0; i < 6; i++) {
    const rr = rng(`ph:lv:${i}`), cx = Math.floor(rr() * 140) + i * 90 + ox;
    paintLeaves(b, cx, groundY + 17 + Math.floor(rr() * 3), 14, 3, 6, [C.petal_orange[2], C.bw_russet[3], C.petal_yellow[2]], i);
  }
  // Glitzern in den Pfützen und Tau-Glanz
  for (let i = 0; i < 6; i++) { const rr = rng(`ph:gl:${i}`); ex.glints.push({ x: Math.floor(rr() * W), y: groundY + 22 + Math.floor(rr() * 10), p: rr() * 6 }); }
}

/** Sockel unter den Häusern (Steinstufe) und Hausecken. */
function paintPlinth(b, scene, groundY) {
  for (const [, t] of columnTops(scene)) {
    for (let x = t.x - 2; x < t.x + RW + 2; x++) {
      b.set(x, groundY, C.stone[0]);
      b.set(x, groundY + 1, C.stone[3]);
      b.set(x, groundY + 2, C.stone[2]);
      b.set(x, groundY + 3, C.stone[1]);
    }
  }
}

function paintExterior(b, scene, groundY, ex) {
  paintClouds(b, scene, groundY);
  paintBackdrop(b, scene, groundY, ex);
  paintNeighbors(b, scene, groundY, ex);
  paintStreet(b, scene, groundY, ex);
  paintPlinth(b, scene, groundY);
  // Spatz auf dem Ladenschild
  void speckle;
}

function paintRoofs(b, scene, halos, ex) {
  const tops = columnTops(scene);
  const list = [...tops.entries()].sort((a, z) => a[0] - z[0]);
  for (const [c, t] of list) {
    const x0 = t.x - 6, x1 = t.x + RW + 5, yb = t.y - 1; // Traufe
    const h = ROOF - 6;
    const roofRamp = c % 2 ? R.slate : R.roof;
    for (let y = 0; y < h; y++) {
      const yy = yb - y;
      const inset = Math.round(y * 1.15);
      const xa = x0 + inset, xz = x1 - inset;
      if (xa > xz) break;
      for (let x = xa; x <= xz; x++) {
        const row = Math.floor(y / 4), off = row % 2 ? 3 : 0;
        let col = roofRamp[2];
        if (y % 4 === 0) col = roofRamp[1];
        else if ((x + off) % 6 === 0) col = roofRamp[1];
        else if (y % 4 === 3) col = roofRamp[3];
        // einzelne Ziegel heller/dunkler, Moos an der Kante
        const nz = noise(Math.floor((x + off) / 6), row, 17 + c);
        if (nz > 0.9 && y % 4 !== 0) col = roofRamp[3];
        else if (nz < 0.08 && y % 4 !== 0) col = mix(col, roofRamp[1], 0.5);
        if (y < 3 && noise(x, y, 6) > 0.86) col = C.moss[2];
        if (x === xa || x === xz) col = roofRamp[0];
        b.set(x, yy, col);
      }
    }
    b.hline(x0 - 1, x1 + 1, yb + 1, C.wood[0]);
    b.hline(x0, x1, yb, C.wood[3]);
    const ty = yb - h;
    b.hline(x0 + Math.round(h * 1.15) - 1, x1 - Math.round(h * 1.15) + 1, ty, roofRamp[0]);
    // Gaube mit rundem Fenster (leuchtet nachts)
    const cx = t.x + RW / 2 + (c % 2 ? 14 : -10), cy = yb - 21;
    b.rect(cx - 9, cy - 9, 19, 14, R.cream[2]);
    for (let x = cx - 11; x <= cx + 11; x++) { const k = Math.abs(x - cx); b.set(x, cy - 10 + Math.floor(k / 2), roofRamp[0]); b.set(x, cy - 9 + Math.floor(k / 2), roofRamp[3]); }
    b.rect(cx - 9, cy + 5, 19, 1, C.wood[0]);
    b.vline(cx - 10, cy - 7, cy + 4, R.cream[0]);
    b.vline(cx + 10, cy - 7, cy + 4, R.cream[0]);
    b.ellipse(cx + 0.5, cy - 0.5, 4.6, 4.6, C.wood[0]);
    b.ellipse(cx + 0.5, cy - 0.5, 3.6, 3.6, C.lamp[2]);
    for (let y = cy - 4; y <= cy + 3; y++) for (let x = cx - 4; x <= cx + 4; x++) {
      const d = (x + 0.5 - cx - 0.5) ** 2 + (y + 0.5 - cy + 0.5) ** 2;
      if (d <= 13) b.glow(x, y, y < cy - 1 ? C.lamp[3] : C.lamp[2]);
    }
    b.vline(cx, cy - 4, cy + 3, C.wood[1]);
    b.hline(cx - 4, cx + 4, cy, C.wood[1]);
    // Blumenkasten unter dem Gaubenfenster
    b.rect(cx - 7, cy + 6, 15, 3, C.wood[2]); b.hline(cx - 7, cx + 7, cy + 6, C.wood[3]); b.hline(cx - 7, cx + 7, cy + 8, C.wood[0]);
    for (let i = -7; i <= 7; i++) { const nz = noise(cx + i, 6, 5 + c); b.set(cx + i, cy + 5, nz > 0.3 ? C.leaf[2] : C.leaf[1]); if (nz > 0.55) b.set(cx + i, cy + 4, C[['petal_pink', 'petal_red', 'petal_white'][(i + 9) % 3]][3]); if (nz < 0.3) b.set(cx + i, cy + 9, C.leaf[2]); }
    halos.push({ x: cx + 0.5, y: cy, r: 16, rgb: [255, 196, 110] });
    // Schornstein (erste Spalte)
    if (c === list[0][0]) {
      const sx = t.x + RW - 40, sy = ty + 6;
      for (let y = sy - 10; y < yb - 14; y++) for (let x = sx; x < sx + 10; x++) {
        const row = y - sy, off = Math.floor(row / 3) % 2 ? 2 : 0;
        b.set(x, y, x === sx ? R.brick[0] : x === sx + 9 ? R.brick[1] : row % 3 === 2 || (x + off) % 5 === 0 ? R.brick[1] : R.brick[2]);
      }
      b.rect(sx - 1, sy - 12, 12, 2, C.stone[2]);
      b.hline(sx - 1, sx + 10, sy - 12, C.stone[3]);
      b.hline(sx - 1, sx + 10, sy - 11, C.stone[1]);
      ex.smoke.push({ x: sx + 5, y: sy - 14, p: 0.3, n: 9, h: 34, a: 0.6 });
    }
  }
  // Ladenschild auf dem Dach über der Traufe der ersten Spalte, Spatz darauf
  const t0 = tops.get(scene.sections[0].c);
  const ss = shopSign();
  b.art(ss, t0.x + RW / 2, t0.y - 14, 'late');
  const sx = t0.x + RW / 2 - 26, sy = t0.y - 14;
  ex.anim.push({ x: sx, y: sy + 1, frames: [S('sparrow', 0, { f: 0 }), S('sparrow', 0, { f: 1 }), S('sparrow', 0, { f: 2 })], seq: [0, 0, 0, 2, 2, 0, 0, 1, 0, 1, 0, 0, 0, 2], fps: 1.4, p: 0.3, when: 'day' });
}

// =====================================================================================================
// Hintergrund: Zimmer
// =====================================================================================================

const roomCache = new Map();
function paintRoom(s) {
  const hit = roomCache.get(s.index);
  if (hit) { roomCache.delete(s.index); roomCache.set(s.index, hit); return hit; }
  const b = new Buf(RW, RH);
  const th = THEMES[s.theme];
  const room = { halos: [], beams: [], motes: [], anim: [], flicker: [] };
  const rr = rng(`ph:paint:${s.index}`);
  paintWall(b, th, s.seed);
  paintFloor(b, s.type === 'glass' ? 'tiles' : s.type === 'potting' ? 'boards' : 'planks', s.seed);
  // Teppich
  if (s.type === 'laden') rug(b, 'oval', 70, 172, 40, 13, th.rugCols, s.seed);
  else if (s.type === 'nook') rug(b, th.rug === 'oval' ? 'kilim' : th.rug, 110, 177, 38, 12, th.rugCols, s.seed);
  else if (s.type === 'stairs') rug(b, th.rug === 'kilim' ? 'runner' : th.rug, 96, 170, 40, 11, th.rugCols, s.seed);
  else if (s.type === 'glass') rug(b, th.rug === 'oval' ? 'round' : th.rug, 72, 168, 40, 12, th.rugCols, s.seed);
  else rug(b, 'kilim', 70, 178, 24, 8, ['leaf_sage', 'cream'], s.seed); // Fußmatte
  ROOMS[s.type](b, s, room, rr);
  fairyLights(b, 6, RW - 7, CEIL + 1, s.seed, room);
  frame(b);
  const res = b.finish();
  const out = { ...res, ...room };
  roomCache.set(s.index, out);
  if (roomCache.size > 64) roomCache.delete(roomCache.keys().next().value);
  return out;
}

function paintWall(b, th, seed) {
  const w = R[th.wall];
  for (let y = CEIL; y < WALL; y++)
    for (let x = 0; x < RW; x++) {
      let col = w[2];
      if (th.paper === 'stripe') col = x % 10 < 4 ? w[3] : w[2];
      else if (th.paper === 'dot') col = (x + (Math.floor(y / 8) % 2) * 4) % 8 === 0 && y % 8 === 3 ? w[4] : w[2];
      else if (th.paper === 'diamond') col = (x + y) % 12 === 0 || (x - y + 1200) % 12 === 0 ? w[3] : w[2];
      else if (th.paper === 'sprig') {
        const cx = (x + (Math.floor(y / 10) % 2) * 6) % 12, cy = y % 10;
        col = (cx === 5 && cy >= 3 && cy <= 5) ? w[1] : (cx === 4 || cx === 6) && cy === 4 ? C.leaf_sage[3] : w[2];
      }
      if (noise(x, y, seed) > 0.96) col = w[3];
      // Raumtiefe: unter der Decke und in den Ecken dunkler (gedithert), Tapete vergilbt fleckig
      const dTop = (y - CEIL) / 16, dSide = Math.min(x, RW - 1 - x) / 14;
      const shade = Math.max(0, 1 - dTop) * 0.7 + Math.max(0, 1 - dSide) * 0.55;
      if (shade > 0 && bayer(x, y) < shade) col = mix(col, w[1], 0.55);
      else if (vnoise(x, y, 14, seed) > 0.72 && bayer(x + 1, y) < 0.35) col = mix(col, w[1], 0.2);
      b.set(x, y, col);
    }
  b.hline(0, RW - 1, CEIL, w[1]);
  // Vertäfelung unten
  const top = WALL - 22;
  const wr = th.wains === 'wood' ? C.wood : R[th.wains] || C.wood;
  for (let y = top; y < WALL; y++)
    for (let x = 0; x < RW; x++) {
      const k = x % 16;
      let col = wr[2];
      if (k === 0) col = wr[1];
      else if (k === 1) col = wr[3];
      else if (y > top + 3 && y < WALL - 6 && (k === 3 || k === 14)) col = k === 3 ? wr[1] : wr[3];
      else if (noise(x, y >> 2, seed + 9) > 0.86) col = wr[3];
      if (y > top + 2 && bayer(x, y) < (y - top) / 40) col = mix(col, wr[1], 0.35);
      b.set(x, y, col);
    }
  b.hline(0, RW - 1, top - 2, wr[3]);
  b.hline(0, RW - 1, top - 1, wr[4]);
  b.hline(0, RW - 1, top, wr[0]);
  for (let x = 0; x < RW; x++) b.mixAt(x, top + 1, [20, 12, 8], 0.25);
  // Fußleiste
  b.rect(0, WALL - 4, RW, 3, C.wood[2]);
  b.hline(0, RW - 1, WALL - 4, C.wood[3]);
  b.hline(0, RW - 1, WALL - 1, C.wood[0]);
}

function paintFloor(b, kind, seed) {
  for (let y = WALL; y < SLAB; y++)
    for (let x = 0; x < RW; x++) {
      let col;
      if (kind === 'tiles') {
        const tx = Math.floor(x / 10), ty = Math.floor((y - WALL) / 8);
        const dark = (tx + ty) % 2;
        col = dark ? mix(C.terracotta[3], C.gh_pumpkin_beige[2], 0.45) : C.gh_pumpkin_beige[3];
        const wear = noise(tx, ty, seed + 4);
        if (wear > 0.7) col = mix(col, C.gh_pumpkin_beige[4], 0.35); else if (wear < 0.2) col = mix(col, C.terracotta[2], 0.25);
        if ((x % 10 === 9) || ((y - WALL) % 8 === 7)) col = C.gh_pumpkin_beige[1];
        else if (x % 10 === 0 || (y - WALL) % 8 === 0) col = mix(col, [255, 250, 230], 0.25);
        else if (noise(x, y, seed) > 0.9) col = dark ? C.terracotta[3] : C.gh_pumpkin_beige[4];
        if (vnoise(x, y, 18, seed) > 0.7 && bayer(x, y) < 0.3) col = mix(col, C.moss[2], 0.15);
      } else {
        const ph = kind === 'boards' ? 8 : 6;
        const ramp = kind === 'boards' ? R.darkwood : C.wood;
        const row = Math.floor((y - WALL) / ph);
        const segLen = 46 + ((row * 13) % 22), off = (row * 37) % segLen, seg = Math.floor((x + off) / segLen);
        const tone = noise(seg, row, seed + 11);
        let col0 = tone > 0.7 ? mix(ramp[2], ramp[3], 0.55) : tone > 0.45 ? ramp[2] : tone > 0.2 ? mix(ramp[2], ramp[1], 0.3) : mix(ramp[2], ramp[1], 0.5);
        const inRow = (y - WALL) % ph;
        const grain = noise(x >> 3, y, seed + row);
        col = grain > 0.86 ? mix(col0, ramp[1], 0.35) : grain < 0.1 ? mix(col0, ramp[3], 0.5) : col0;
        if (inRow === 0) col = mix(col, ramp[3], 0.35);
        if (inRow === ph - 1) col = mix(ramp[1], ramp[2], 0.3);
        if ((x + off) % segLen === 0) col = mix(ramp[1], ramp[2], 0.3);
        // Nägel und Astlöcher
        if ((x + off) % segLen === 3 && (inRow === 2 || inRow === ph - 3)) col = ramp[0];
        if (noise(seg, row, seed + 33) > 0.93 && Math.abs((x + off) % segLen - segLen / 2) < 3 && Math.abs(inRow - ph / 2) < 1.6) col = ramp[1];
        // Fußboden: vorn leicht heller, hinten (Wand) dunkler
        const dWall = (y - WALL) / 16;
        if (dWall < 1 && bayer(x, y) < (1 - dWall) * 0.4) col = mix(col, [24, 14, 10], 0.22);
      }
      b.set(x, y, col);
    }
  for (let x = 0; x < RW; x++) { b.set(x, WALL, C.dark[2], 120); b.set(x, WALL + 1, C.dark[3], 60); }
}

/** Teppich: 'oval' (Streifenrand), 'round' (geflochten), 'kilim' (Rauten), 'runner' (Streifen). */
function rug(b, kind, cx, cy, rx, ry, [outer, inner], seed) {
  const o = R[outer] || C[outer], n = R[inner] || C[inner];
  const rect = kind === 'kilim' || kind === 'runner';
  for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++)
    for (let x = Math.floor(cx - rx - 4); x <= cx + rx + 4; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      let d;
      if (rect) d = Math.max(Math.abs(dx), Math.abs(dy) * 1.02);
      else d = Math.hypot(dx, dy);
      if (d > 1.04) continue;
      let col;
      if (d > 0.98) col = o[0];
      else if (kind === 'oval') {
        col = d > 0.8 ? o[2] : n[3];
        if (d > 0.8 && (x + y) % 4 === 0) col = o[3];
        if (d > 0.74 && d <= 0.8) col = o[1];
        if (d <= 0.18) col = (x + y) % 2 ? o[3] : n[4];
        else if (d < 0.6 && d > 0.45 && (x + y) % 3 === 0) col = o[3];
      } else if (kind === 'round') {
        const ring = Math.floor(d * 7);
        col = [o[2], n[3], o[3], n[2], o[1], n[4], o[2]][ring % 7];
        if ((x * 2 + y) % 4 === 0) col = mix(col, o[1], 0.3);
      } else if (kind === 'kilim') {
        col = n[3];
        if (d > 0.78) col = o[2];
        if (d > 0.7 && d <= 0.78) col = o[1];
        const u = Math.abs(((x - cx) % 8 + 8) % 8 - 4) + Math.abs(((y - cy) % 6 + 6) % 6 - 3) * 1.3;
        if (d < 0.66 && u < 2.1) col = o[3];
        else if (d < 0.66 && u < 2.8) col = o[1];
        if (d < 0.66 && (x - cx) % 8 === 0 && (y - cy) % 6 === 0) col = n[4];
      } else {
        col = Math.floor((x - cx + rx) / 5) % 2 ? o[2] : n[3];
        if (d > 0.82) col = o[1];
        if ((x + y) % 5 === 0 && d < 0.8) col = mix(col, o[3], 0.4);
      }
      if (d > 0.9 && dy > 0.25 && bayer(x, y) < 0.5) col = mix(col, [20, 12, 8], 0.2); // Schattenkante unten
      b.set(x, y, col);
    }
  // Fransen links und rechts bzw. oben und unten
  if (rect) for (let y = Math.floor(cy - ry + 1); y < cy + ry; y += 2) { b.set(Math.round(cx - rx - 1), y, n[1]); b.set(Math.round(cx - rx - 2), y, n[2]); b.set(Math.round(cx + rx + 0), y, n[1]); b.set(Math.round(cx + rx + 1), y, n[2]); }
  else for (let x = Math.floor(cx - rx + 5); x <= cx + rx - 5; x += 2) b.set(x, Math.round(cy - ry - 2 + 0.5 * Math.abs(x - cx) / rx), n[1]);
  void seed;
}

function fairyLights(b, x0, x1, y, seed, room) {
  const span = 26;
  const cols = [[255, 210, 122], [255, 176, 160], [190, 232, 255], [200, 255, 170]];
  for (let x = x0; x <= x1; x++) {
    const t = ((x - x0) % span) / span;
    const yy = y + Math.round(Math.sin(t * Math.PI) * 3);
    b.set(x, yy, C.dark[3]);
    if ((x - x0) % 5 === 2) {
      const c = cols[((x - x0) / 5 | 0) % cols.length];
      b.set(x, yy + 1, mix(c, [120, 90, 60], 0.35));
      b.glow(x, yy + 1, c, false);
      if ((x - x0) % 20 === 2) room.halos.push({ x, y: yy + 1, r: 9, rgb: c, a: 0.32 });
    }
  }
  void seed;
}

function frame(b) {
  // Deckenbalken (Boden der Etage darüber) mit Maserung und Eisenwinkeln
  for (let y = 0; y < CEIL; y++) for (let x = 0; x < RW; x++) b.set(x, y, y === 0 ? R.darkwood[0] : y === CEIL - 1 ? R.darkwood[0] : y === 1 ? R.darkwood[3] : noise(x >> 2, y, 3) > 0.8 ? R.darkwood[1] : R.darkwood[2]);
  for (let x = 8; x < RW; x += 24) for (let y = 1; y < CEIL - 1; y++) b.set(x, y, R.darkwood[1]);
  // Boden-Querschnitt (Puppenhaus-Kante)
  for (let y = SLAB; y < RH; y++) for (let x = 0; x < RW; x++) {
    let col = R.darkwood[2];
    if (y === SLAB) col = C.wood[4];
    else if (y === SLAB + 1) col = C.wood[3];
    else if (y === RH - 1) col = R.darkwood[0];
    else if ((x + (y > SLAB + 3 ? 6 : 0)) % 12 === 0) col = R.darkwood[1];
    b.set(x, y, col);
  }
  // Seitenwände: Ziegel im Querschnitt
  for (const x0 of [0, RW - 4])
    for (let y = 0; y < RH; y++) for (let x = x0; x < x0 + 4; x++) {
      const row = Math.floor(y / 3), off = row % 2 ? 2 : 0;
      let col = (y % 3 === 2 || (x + off) % 4 === 0) ? R.brick[1] : noise(x, y, 5) > 0.85 ? R.brick[3] : R.brick[2];
      if (x === x0) col = R.brick[0];
      if (x === x0 + 3) col = R.brick[0];
      b.set(x, y, col);
    }
}

/** Fenster mit Löchern für den Himmel. */
function windowAt(b, x, y, w, h, opts = {}) {
  const fr = opts.paint ? R.cream : C.wood;
  b.rect(x - 3, y - 3, w + 6, h + 6, fr[0]);
  b.rect(x - 2, y - 2, w + 4, h + 4, fr[3]);
  b.hline(x - 2, x + w + 1, y - 2, fr[4]);
  b.rect(x - 1, y - 1, w + 2, h + 2, fr[1]);
  b.clear(x, y, w, h);
  // Spiegelung im Glas
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if ((i + j) % 11 === 0 && i < w / 2) b.set(x + i, y + j, [255, 255, 255], 46);
  const bars = opts.bars ?? [Math.floor(w / 2)];
  for (const bx of bars) b.vline(x + bx, y, y + h - 1, fr[2]);
  for (const by of opts.hbars ?? [Math.floor(h / 2)]) b.hline(x, x + w - 1, y + by, fr[2]);
}

function sill(b, x0, x1, sy) {
  for (let x = x0; x <= x1; x++) {
    b.set(x, sy - 3, C.wood[0]);
    b.set(x, sy - 2, C.wood[2]);
    b.set(x, sy - 1, C.wood[3]);
    b.set(x, sy, C.wood[3]);
    b.set(x, sy + 1, C.wood[4]);
    b.set(x, sy + 2, C.wood[2]);
    b.set(x, sy + 3, C.wood[0]);
    b.set(x, sy + 4, C.dark[3], 90);
    if (noise(x, sy, 7) > 0.8) b.set(x, sy - 1, C.wood[4]);
  }
  for (let y = sy - 3; y <= sy + 3; y++) { b.set(x0, y, C.wood[0]); b.set(x1, y, C.wood[0]); }
  for (let x = x0 + 1; x < x1; x++) { b.mixAt(x, sy + 5, [20, 12, 8], 0.2); b.mixAt(x, sy + 6, [20, 12, 8], 0.1); }
}

function curtain(b, x, y, h, ramp, left) {
  for (let j = 0; j < h; j++) {
    const w = 5 - Math.round(Math.sin((j / h) * Math.PI) * 2) - (j > h * 0.55 ? 1 : 0);
    for (let i = 0; i < w; i++) {
      const xx = left ? x + i : x - i;
      b.set(xx, y + j, i === w - 1 ? ramp[0] : (i + j) % 3 === 0 ? ramp[1] : i === 0 ? ramp[3] : ramp[2]);
    }
  }
  const ty = y + Math.round(h * 0.55);
  for (let i = 0; i < 4; i++) b.set(left ? x + i : x - i, ty, C.petal_yellow[2]);
}

function sconce(b, x, y, room) {
  b.rect(x - 1, y + 3, 3, 3, rgbRamp(RH_.brass)[1]);
  b.set(x, y + 6, C.dark[2]);
  for (let i = -2; i <= 2; i++) b.glow(x + i, y + 1, C.lamp[2]);
  for (let i = -1; i <= 1; i++) { b.glow(x + i, y, C.lamp[3]); b.glow(x + i, y + 2, C.lamp[1]); }
  b.hline(x - 3, x + 3, y - 1, C.petal_white[1]);
  room.halos.push({ x: x + 0.5, y: y + 1, r: 22, rgb: [255, 196, 120], a: 0.36 });
  room.flicker.push({ x: x + 0.5, y: y + 1, r: 16, rgb: [255, 190, 110], a: 0.1, p: x * 0.13 });
}

/** Staubkörnchen im Lichtstrahl (Viereck oben links/rechts, unten rechts/links). */
function beamMotes(room, rnd, pts, n) {
  const [p0, p1, p2, p3] = pts;
  for (let i = 0; i < n; i++) {
    const t = 0.08 + rnd() * 0.8, u = rnd();
    const l = [p0[0] + (p3[0] - p0[0]) * t, p0[1] + (p3[1] - p0[1]) * t], r = [p1[0] + (p2[0] - p1[0]) * t, p1[1] + (p2[1] - p1[1]) * t];
    room.motes.push({ x: Math.round(l[0] + (r[0] - l[0]) * u), y: Math.round(l[1] + (r[1] - l[1]) * u), p: rnd() * 6.28 });
  }
}

/** Kleine Tafel mit Kreide (PixelArt, oben links). */
function chalkMenu(w, h, rows) {
  const a = new PixelArt(w, h);
  a.layer('wood').rect(0, 0, w, h);
  const bd = a.layer(RH_.chalk, { outline: false, shading: false });
  bd.rect(2, 2, w - 4, h - 4, BASE);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) if (noise(x, y, 17) > 0.93) bd.set(x, y, LIGHT);
  const ch = a.layer('petal_white', { outline: false, shading: false });
  const gr = a.layer('leaf', { outline: false, shading: false });
  const pk = a.layer('petal_pink', { outline: false, shading: false });
  const yl = a.layer('petal_yellow', { outline: false, shading: false });
  let y = 4;
  for (const r of rows) {
    if (r.t) { text(ch, r.cx ?? 4, y, r.t, HIGH); y += 7; continue; }
    // Zeile mit Symbol, gepunkteter Linie und Preis
    const sym = r.s === 'leaf' ? gr : r.s === 'heart' ? pk : yl;
    sym.set(4, y + 1, LIGHT).set(5, y, LIGHT).set(5, y + 1, BASE).set(5, y + 2, SHADE).set(6, y + 1, LIGHT);
    for (let x = 9; x < w - 12; x += 2) ch.set(x, y + 3, SHADE);
    if (r.n) text(ch, w - 10, y, r.n, HIGH);
    y += 6;
  }
  return a;
}

function clock(b, cx, cy) {
  b.ellipse(cx + 0.5, cy + 0.5, 7, 7, C.wood[0]);
  b.ellipse(cx + 0.5, cy + 0.5, 6, 6, C.wood[3]);
  b.ellipse(cx + 0.5, cy + 0.5, 5, 5, C.cream[3]);
  b.vline(cx, cy - 3, cy, C.dark[2]);
  b.hline(cx, cx + 2, cy, C.dark[2]);
  for (const [dx, dy] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) b.set(cx + dx, cy + dy, C.wood[1]);
  b.vline(cx, cy + 7, cy + 14, C.lamp[1]);
  b.ellipse(cx + 0.5, cy + 15, 2, 2, C.lamp[2]);
}

function seedDrawers(b, x, y) {
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) {
    const x0 = x + i * 11, y0 = y + j * 9;
    for (let yy = 0; yy < 9; yy++) for (let xx = 0; xx < 11; xx++) {
      const edge = xx === 0 || yy === 0;
      b.set(x0 + xx, y0 + yy, edge ? C.wood[0] : yy === 1 ? C.wood[3] : C.wood[2]);
    }
    b.hline(x0 + 4, x0 + 6, y0 + 5, C.lamp[1]);
    b.set(x0 + 3, y0 + 3, [C.petal_red, C.petal_yellow, C.leaf, C.petal_blue][(i + j) % 4][2]);
    b.set(x0 + 4, y0 + 3, C.cream[3]); b.set(x0 + 5, y0 + 3, C.cream[3]);
  }
  b.rect(x, y + 27, 45, 1, C.wood[0]);
}

/** Regalwand: gestrichene Lamellen als ruhiger Hintergrund hinter den Brettern (Pflanzen heben sich ab). */
function shelfWall(b, x0, y0, x1, y1, ramp = R.teal) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = (x - x0) % 7;
    let col = k === 0 ? ramp[1] : k === 1 ? ramp[3] : ramp[2];
    if (noise(x, y, 61) > 0.95) col = ramp[3];
    const d = (y - y0) / (y1 - y0);
    if (bayer(x, y) < d * 0.35) col = mix(col, ramp[1], 0.4);
    b.set(x, y, col);
  }
  for (let y = y0 - 2; y <= y1 + 1; y++) { b.set(x0 - 1, y, C.wood[0]); b.set(x0 - 2, y, C.wood[3]); b.set(x1 + 1, y, C.wood[0]); }
  for (let x = x0 - 2; x <= x1 + 1; x++) { b.set(x, y0 - 2, C.wood[0]); b.set(x, y0 - 1, C.wood[3]); b.set(x, y0, C.wood[1]); }
}

/** Efeu an einem senkrechten Fensterpfosten. */
function ivyAlong(b, x, y0, y1, seed) {
  for (let y = y0; y < y1; y++) {
    const n = noise(x, y, seed);
    if (n > 0.55) {
      const dx = n > 0.78 ? 1 : -1;
      b.set(x + dx, y, n > 0.9 ? C.leaf[4] : n > 0.68 ? C.leaf[3] : C.leaf[2]);
      if (n > 0.8) b.set(x + dx * 2, y + 1, C.leaf[1]);
    }
    if (y % 2 === 0) b.set(x, y, C.stem[1]);
  }
}

const ROOMS = {
  laden(b, s, room, rr) {
    shelfWall(b, 92, 12, 155, 90);
    // Schaufenster mit Gardinen, OFFEN-Schild, Fensterbank
    windowAt(b, 12, 18, 64, 66, { bars: [21, 42], hbars: [24] });
    curtain(b, 10, 16, 40, R.rose, true);
    curtain(b, 78, 16, 40, R.rose, false);
    b.hline(8, 80, 15, C.wood[1]);
    b.hline(8, 80, 14, C.wood[3]);
    for (const x of [9, 79]) b.set(x, 14, C.petal_yellow[3]);
    b.art(hangSign('OFFEN'), 44, 22);
    sill(b, 8, 80, 92);
    // Sonnenstrahlen durchs Schaufenster + Staub
    const bm1 = [[14, 20], [74, 20], [134, 186], [58, 186]], bm2 = [[30, 20], [58, 20], [102, 186], [72, 186]];
    room.beams.push({ pts: bm1, rgb: [255, 236, 190], a: 0.12, when: 'day', soft: 3 });
    room.beams.push({ pts: bm2, rgb: [255, 240, 205], a: 0.08, when: 'day', soft: 2 });
    room.beams.push({ pts: [[20, 20], [70, 20], [96, 120], [34, 120]], rgb: [190, 205, 255], a: 0.07, when: 'night', soft: 2 });
    beamMotes(room, rr, bm1, 16);
    // Konsolen, Leuchte, Bilder, Wanddeko
    sconce(b, 86, 56, room);
    b.art(prop('frame', 1), 86, 92 - 6);
    b.art(chalkMenu(32, 24, [{ t: 'PREISE', cx: 7 }, { s: 'leaf', n: '10' }, { s: 'heart', n: '1' }]), 102, 90);
    b.art(prop('frame', 2), 140, 98);
    // Katze im Korb schläft (atmet, Schwanzspitze, Ohr)
    room.anim.push({ x: 20, y: 187, frames: [0, 1, 2, 3].map((f) => S('catsleep', 0, { f })), seq: [0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 1, 0, 0, 1, 1, 3, 1, 0], fps: 0.9, p: 0.1, when: 'always' });
  },
  nook(b, s, room, rr) {
    // Bücherregal (Rückwand mit Büchern), Bretter kommen als Teile
    const x0 = 8, x1 = 58;
    for (let y = 16; y < WALL; y++) for (let x = x0; x <= x1; x++) b.set(x, y, x === x0 || x === x1 ? R.darkwood[0] : (x - x0) % 12 === 11 ? R.darkwood[1] : R.darkwood[2]);
    b.rect(x0 - 1, 14, x1 - x0 + 3, 3, C.wood[2]);
    b.hline(x0 - 1, x1 + 1, 14, C.wood[3]);
    const bookCols = [C.petal_red, C.leaf_deep, C.petal_blue, R.ochre, C.cream, C.terracotta, C.petal_purple, C.leaf_sage];
    const brr = rng(`ph:books:${s.index}`);
    for (const [yb, skip] of [[44, [16, 30]], [72, [38, 52]], [100, [18, 34]]]) {
      let x = x0 + 2;
      while (x < x1 - 2) {
        const w = 2 + Math.floor(brr() * 2), h = 8 + Math.floor(brr() * 6);
        if (x + w >= skip[0] && x <= skip[1]) { x = skip[1] + 1; continue; }
        const col = bookCols[Math.floor(brr() * bookCols.length)];
        const lean = brr() < 0.1;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) b.set(x + i + (lean ? Math.floor(j / 5) - 1 : 0), yb - 3 - j, i === 0 ? col[3] : i === w - 1 ? col[1] : col[2]);
        if (h > 9) b.hline(x, x + w - 1, yb - 3 - h + 3, col[4]);
        x += w + (brr() < 0.15 ? 2 : 0);
      }
    }
    // Fenster mit Fenstersitz
    windowAt(b, 70, 26, 44, 50, { bars: [22], hbars: [20] });
    curtain(b, 68, 24, 34, R.sage, true);
    curtain(b, 116, 24, 34, R.sage, false);
    b.hline(64, 120, 22, C.wood[1]);
    sill(b, 66, 118, 84);
    // Sitzkissen-Bank unter dem Fenster mit Plaid und Kissen
    b.rect(66, 96, 52, 12, C.wood[2]);
    b.hline(66, 117, 96, C.wood[3]);
    for (let x = 66; x < 118; x += 13) b.vline(x, 98, 106, C.wood[1]);
    b.rect(68, 92, 48, 5, R.rose[2]);
    b.hline(68, 115, 92, R.rose[3]);
    b.hline(68, 115, 96, R.rose[1]);
    for (let x = 69; x < 115; x += 4) b.set(x, 94, R.rose[1]);
    b.rect(104, 88, 8, 6, R.teal[2]); b.hline(104, 111, 88, R.teal[3]); b.vline(111, 88, 93, R.teal[1]); b.set(107, 90, R.teal[4]);
    // Uhr und Bilder
    clock(b, 140, 70);
    b.art(S('wall', 1), 145, 44);
    b.art(prop('frame', 2), 132, 102 - 10);
    b.art(prop('frame', 0), 148, 100 - 10);
    const bm = [[72, 28], [112, 28], [150, 186], [104, 186]];
    room.beams.push({ pts: bm, rgb: [255, 236, 190], a: 0.11, when: 'day', soft: 3 });
    room.beams.push({ pts: [[76, 30], [108, 30], [130, 120], [98, 120]], rgb: [190, 205, 255], a: 0.07, when: 'night', soft: 2 });
    beamMotes(room, rr, bm, 12);
    // Katze schläft auf dem Fenstersitz
    room.anim.push({ x: 92, y: 95, frames: [0, 1, 2, 3].map((f) => S('catsleep', 1 + (s.index % 3), { f })), seq: [0, 0, 1, 1, 0, 0, 1, 1, 3, 1, 0, 0, 1, 1, 2, 2], fps: 0.9, p: (s.index % 7) * 0.13, when: 'always' });
  },
  potting(b, s, room, rr) {
    // Lochwand mit Werkzeug
    const x0 = 10, x1 = 74, y0 = 24, y1 = 56;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let col = C.gh_pumpkin_beige[2];
      if (x === x0 || y === y0) col = C.gh_pumpkin_beige[3];
      if (x === x1 || y === y1) col = C.gh_pumpkin_beige[0];
      else if ((x - x0) % 4 === 2 && (y - y0) % 4 === 2) col = C.gh_pumpkin_beige[1];
      b.set(x, y, col);
    }
    b.art(tools(), x0 + 3, y0 + 2);
    // rundes Fenster
    for (let y = 22; y <= 58; y++) for (let x = 108; x <= 144; x++) {
      const d = Math.hypot(x + 0.5 - 126, y + 0.5 - 40);
      if (d <= 18) b.set(x, y, d > 16.5 ? C.wood[0] : d > 15 ? C.wood[3] : C.wood[1]);
    }
    for (let y = 26; y <= 54; y++) for (let x = 112; x <= 140; x++) if (Math.hypot(x + 0.5 - 126, y + 0.5 - 40) <= 14) b.clear(x, y);
    b.vline(126, 26, 54, C.wood[2]);
    b.hline(112, 140, 40, C.wood[2]);
    const bm = [[114, 30], [138, 30], [158, 186], [120, 186]];
    room.beams.push({ pts: bm, rgb: [255, 236, 190], a: 0.1, when: 'day', soft: 3 });
    room.beams.push({ pts: [[116, 32], [136, 32], [150, 130], [124, 130]], rgb: [190, 205, 255], a: 0.07, when: 'night', soft: 2 });
    beamMotes(room, rr, bm, 10);
    seedDrawers(b, 106, 70);
    sconce(b, 86, 60, room);
    b.art(S('wall', 4), 126, 11);
    b.art(prop('stand', 1), 150, 98);
    b.art(chalkMenu(24, 20, [{ s: 'leaf' }, { s: 'heart' }, { s: 'sun' }]), 80, 74);
  },
  glass(b, s, room, rr) {
    // Glaswand mit Sprossen (weiß lackiert), Kniestock aus Ziegeln
    const gy0 = 9, gy1 = 92;
    b.clear(5, gy0, RW - 10, gy1 - gy0);
    for (let y = gy0; y < gy1; y++) for (let x = 5; x < RW - 5; x++) if ((x + y) % 13 === 0 && y > 30) b.set(x, y, [255, 255, 255], 44);
    const fr = R.cream;
    for (let x = 5; x < RW - 5; x += 25) { b.vline(x, gy0, gy1, fr[3]); b.vline(x + 1, gy0, gy1, fr[1]); }
    b.vline(RW - 6, gy0, gy1, fr[1]);
    for (const y of [gy0, 36, 64]) { b.hline(5, RW - 6, y, fr[3]); b.hline(5, RW - 6, y + 1, fr[1]); }
    for (let x = 5; x < RW - 5; x++) { const k = (x - 5) % 25; b.set(x, gy0 + 2 + Math.round(Math.abs(k - 12) / 4), fr[2]); }
    for (let y = gy1; y < WALL; y++) for (let x = 0; x < RW; x++) {
      const row = y - gy1, off = Math.floor(row / 4) % 2 ? 4 : 0;
      b.set(x, y, row % 4 === 3 || (x + off) % 8 === 0 ? R.brick[1] : noise(x, y, s.seed) > 0.85 ? R.brick[3] : R.brick[2]);
    }
    // Efeu rankt an zwei Pfosten
    for (const x of [5 + 25 * (1 + (s.index % 2)), 5 + 25 * 4]) ivyAlong(b, x + 2, 12, 56, s.seed + x);
    sill(b, 4, RW - 5, 96);
    const bm = [[10, 12], [150, 12], [160, 190], [40, 190]];
    room.beams.push({ pts: bm, rgb: [255, 240, 200], a: 0.09, when: 'day', soft: 3 });
    room.beams.push({ pts: [[30, 12], [130, 12], [140, 150], [50, 150]], rgb: [190, 205, 255], a: 0.06, when: 'night', soft: 2 });
    beamMotes(room, rr, bm, 18);
    // Lampions an einer Schnur
    for (const lx of [55, 105]) {
      b.vline(lx, CEIL, CEIL + 8, C.dark[3]);
      for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) < 3 - (j === 0 || j === 5 ? 1 : 0)) b.glow(lx + i, CEIL + 9 + j, j < 2 ? C.lamp[3] : C.lamp[2]);
      room.halos.push({ x: lx + 0.5, y: CEIL + 12, r: 20, rgb: [255, 200, 120], a: 0.34 });
    }
  },
  stairs(b, s, room) {
    // Treppe an der Rückwand, von links unten nach rechts oben durch die Decke
    const steps = 12;
    for (let i = 0; i < steps; i++) {
      const sx = 8 + i * 12, top = WALL - 9 * (i + 1);
      for (let x = sx; x < sx + 12; x++) {
        b.set(x, top - 2, C.wood[2]);
        b.set(x, top - 1, C.wood[3]);
        b.set(x, top, C.wood[3]);
        b.set(x, top + 1, C.wood[4]);
        for (let y = top + 2; y < top + 9; y++) b.set(x, y, y === top + 2 ? C.wood[1] : C.wood[2]);
        for (let y = top + 9; y < WALL - 4; y++) b.set(x, y, (x + y) % 9 === 0 ? R.darkwood[1] : R.darkwood[2]);
      }
      b.vline(sx, top - 2, top + 8, C.wood[1]);
      if (i % 2 === 0) b.vline(sx + 6, top - 14, top - 3, C.wood[1]);
    }
    b.line(8, WALL - 9 - 14, 8 + 12 * steps, WALL - 9 * (steps + 1) - 14, C.wood[3]);
    b.line(8, WALL - 9 - 13, 8 + 12 * steps, WALL - 9 * (steps + 1) - 13, C.wood[1]);
    // Unter der Treppe: Schrank mit Tür und Herz
    b.rect(14, 80, 40, WALL - 84, R.darkwood[1]);
    b.rect(16, 82, 18, WALL - 88, C.wood[2]);
    b.rect(36, 82, 16, WALL - 88, C.wood[2]);
    b.set(32, 96, C.lamp[2]); b.set(38, 96, C.lamp[2]);
    b.art(prop('frame', 0), 30, 50);
    b.art(prop('frame', 2), 62, 26);
    b.art(prop('stand', 1), 136, 98);
    sconce(b, 100, 70, room);
  },
};
