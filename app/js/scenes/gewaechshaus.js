// Gewächshaus – Szene (API und Stilregeln: docs/SZENEN.md, Stilbibel: art/STYLE2.md „Cozy Chunky“).
//
// Ein gemütliches Cottage-Gewächshaus in 3/4-Draufsicht, im selben Stil wie der Wald:
// hinten eine Glaswand mit klaren, hellen Scheiben und cremeweißen Sprossen (dunkle Outline) über
// einem Backsteinsockel mit Fensterbank, darüber je Spalte ein Glasgiebel mit Firstkugel; durch das
// Glas sieht man getönt die Bäume dahinter. Innen warme Dielen bzw. Terrakotta-Fliesen (ruhige
// Flächen, wenige klare Fugen). Jeder Abschnitt ist ein Joch (CW × CH) mit eigener Pflanz-Ecke:
//   start    – Hochbeet, Sitzecke (Ohrensessel, schlafende Katze, Tee, Windlicht), Wasserfass
//   beete    – zwei Hochbeete (Holz, Stein) und ein Kübel
//   werkbank – Pflanztisch mit Rückwand, Werkzeug, Saatschalen; Töpfe davor, Wasserfass
//   rank     – Beet mit Rankgitter, Zinkwanne, Töpfe
//   stellage – Stellage mit drei Brettern voller Töpfe
//   rund     – Rundbeet mit Steinkante, Zinkwanne, Töpfe
// Joche der ersten Reihe tragen die Glaswand: Töpfe auf der Fensterbank, Hängekörbe am Balken
// oder ein Pflanzkasten mit Rankgitter. Lichterkette unter dem Balken (nachts warm).
// Draußen: Wiese, Bäume als Rahmen (Waldbäume), vor dem Haus Gemüsebeete, Weg, Lattenzaun, Laterne.
// Große Möbel und Gefäße sind Hintergrund (immer hinter den Pflanzen); Teile sind nur Deko.
import { Buf, mix } from '../scenekit/draw.js';
import { sprite } from '../scenekit/draw.js';
import { rng, noise, pick, int, vnoise, vrow } from '../scenekit/rng.js';
import { tileLayer } from '../scenekit/ground.js';
import { P, G, mixc, obj, stamp, shade, rawTree, TREE_DIMS } from './gewaechshaus_kit.js';
import { OBJ, BUILD, SZ } from './gewaechshaus_art.js';

// --- Maße ------------------------------------------------------------------------
const CW = 144, CH = 112; // Joch (Boden)
const WALL = 78; // Glaswand-Zone über dem Boden (nur Reihe 0)
const ROOF = 34; // Giebel über der Wand
const PADX = 28, BOT = 70;
const PAD = { top: ROOF, left: PADX, right: PADX, bottom: BOT };
const PV = ROOF + WALL + BOT, PH = 2 * PADX;
// Glaswand (y relativ zum Boden)
const Y_BEAM = -WALL, Y_GLASS0 = -74, Y_GLASS1 = -33, Y_SILL = -32, Y_BRICK = -27;
const GABLE = 28;

// --- Wachstum: Spalten/Reihen so, dass die Welt ungefähr hochkant (≈ 1,45) bleibt -----------------
const TARGET = 1.45, MAXR = 1.58;
let seq = [];
function cellSeq(n) {
  if (seq.length >= n) return seq;
  const out = [[0, 0]];
  let C = 1, R = 1;
  while (out.length < n) {
    const rRow = ((R + 1) * CH + PV) / (C * CW + PH), rCol = (R * CH + PV) / ((C + 1) * CW + PH);
    const dRow = Math.abs(Math.log(rRow / TARGET)), dCol = Math.abs(Math.log(rCol / TARGET));
    if (rRow <= MAXR && dRow <= dCol) { for (let c = 0; c < C; c++) out.push([c, R]); R++; }
    else { for (let r = 0; r < R; r++) out.push([C, r]); C++; }
  }
  seq = out;
  return seq;
}
const cellOf = (i) => (i < seq.length ? seq : cellSeq(Math.max(i + 1, seq.length * 2, 16)))[i];

// --- Pflanz-Ecken ----------------------------------------------------------------------
// Objekte: o = Art, x/y = Lage (lokal Boden), w = Breite bei Objekten mit Anker oben links.
// Spots: [x, y, kind, pot?] – pot: Topfvariante (Zahl), 'big', 'tub' oder 'basket'.
const TYPES = {
  start: {
    objs: [{ o: 'rug', x: 116, y: 62, rx: 22, ry: 8 }, { o: 'bed', x: 10, y: 18, w: 80, h: 32, style: 'wood' }, { o: 'cozy', x: 92, y: 62, w: 50 }, { o: 'barrel', x: 118, y: 106, v: 1 }],
    spots: [[26, 34, 'bed'], [52, 34, 'bed'], [78, 34, 'bed'], [22, 84, 'floor', 'big'], [58, 92, 'floor', 0]],
    deco: [[86, 104], [36, 106]],
  },
  beete: {
    objs: [{ o: 'bed', x: 10, y: 12, w: 124, h: 32, style: 'wood' }, { o: 'bed', x: 10, y: 58, w: 84, h: 32, style: 'stone' }, { o: 'sack', x: 128, y: 56, v: 1 }],
    spots: [[26, 28, 'bed'], [56, 28, 'bed'], [86, 28, 'bed'], [116, 28, 'bed'], [26, 74, 'bed'], [52, 74, 'bed'], [78, 74, 'bed'], [120, 84, 'floor', 'big']],
    deco: [[118, 106], [44, 106], [104, 56]],
  },
  werkbank: {
    objs: [{ o: 'bench', x: 6, y: 26, w: 92 }, { o: 'barrel', x: 122, y: 54, v: 0 }, { o: 'potstack', x: 104, y: 56 }],
    spots: [[20, 18, 'bench', 0], [46, 18, 'bench', 2], [20, 76, 'floor', 1], [52, 76, 'floor', 3], [86, 76, 'floor', 0], [120, 76, 'floor', 4], [36, 102, 'floor', 'big'], [104, 102, 'floor', 0]],
    deco: [[70, 106], [128, 104]],
  },
  rank: {
    objs: [{ o: 'trellis', x: 14, y: 36, w: 116, h: 30 }, { o: 'bed', x: 10, y: 30, w: 124, h: 28, style: 'wood' }, { o: 'sack', x: 128, y: 82, v: 0 }],
    spots: [[26, 44, 'bed'], [58, 44, 'bed'], [90, 44, 'bed'], [122, 44, 'bed'], [72, 96, 'floor', 'tub'], [22, 98, 'floor', 3], [118, 104, 'floor', 1]],
    deco: [[46, 106], [98, 78], [24, 74]],
  },
  stellage: {
    objs: [{ o: 'stand', x: 18, y: 28, w: 108 }],
    spots: [[40, 20, 'stand', 0], [72, 20, 'stand', 2], [104, 20, 'stand', 1], [32, 42, 'stand', 3], [68, 42, 'stand', 0], [108, 42, 'stand', 4], [50, 64, 'stand', 1], [92, 64, 'stand', 0], [128, 102, 'floor', 'big']],
    deco: [[24, 104], [80, 106]],
  },
  rund: {
    objs: [{ o: 'round', x: 72, y: 50, rx: 42, ry: 20 }, { o: 'potstack', x: 20, y: 30 }],
    spots: [[44, 52, 'bed'], [72, 40, 'bed'], [100, 52, 'bed'], [72, 62, 'bed'], [22, 98, 'floor', 'tub'], [124, 98, 'floor', 2], [124, 18, 'floor', 0]],
    deco: [[72, 102], [20, 72], [100, 80]],
  },
};
const ORDER = ['beete', 'werkbank', 'rank', 'stellage', 'rund'];

// Glaswand-Zone (nur Reihe 0); y relativ zum Boden
const WALLS = {
  hang: { spots: [[22, -40, 'sill', 0], [72, -40, 'sill', 2], [122, -40, 'sill', 1], [47, -52, 'hang', 'basket'], [97, -52, 'hang', 'basket']] },
  sill: { spots: [[18, -40, 'sill', 1], [52, -40, 'sill', 0], [88, -40, 'sill', 3], [124, -40, 'sill', 0]] },
  trough: { spots: [[26, -6, 'trough'], [62, -6, 'trough'], [98, -6, 'trough'], [128, -40, 'sill', 2]] },
};
const WALL_ORDER = ['sill', 'trough', 'hang'];

/** Joch i: Lage, Typ, Spiegelung, Wand – nur von i abhängig. */
export function cellInfo(i) {
  const [c, r] = cellOf(i);
  let type;
  if (i === 0) type = 'start';
  else {
    const block = Math.floor((i - 1) / ORDER.length), br = rng(`gh2:block:${block}`);
    const perm = ORDER.map((t) => [br(), t]).sort((a, z) => a[0] - z[0]).map((x) => x[1]);
    type = block === 0 ? ORDER[i - 1] : perm[(i - 1) % ORDER.length];
  }
  const mirror = i === 0 ? false : rng(`gh2:cell:${i}`)() < 0.5;
  const wall = r === 0 ? (c === 0 ? 'hang' : WALL_ORDER[(c - 1) % 3]) : null;
  const wmirror = r === 0 && c > 0 && rng(`gh2:wm:${c}`)() < 0.5;
  return { c, r, type, mirror, wall, wmirror };
}

const top0 = (r) => (r === 0 ? -WALL : r * CH);
const floorOff = (r) => (r === 0 ? WALL : 0);

export default {
  id: 'gewaechshaus',
  nofoot: true,
  shadow: { dx: 2, dy: 0, a: 0.3, a2: 0.15, rgb: '91,84,112', min: 4, max: 10, grow: 2 },
  anchor: 'top',
  pad: PAD,
  minSections: 1,
  maxFill: 30,

  section(i) {
    const info = cellInfo(i);
    const { c, r } = info;
    const mx = (x) => (info.mirror ? CW - x : x);
    const wx = (x) => (info.wmirror ? CW - x : x);
    const off = floorOff(r);
    const spots = [];
    const add = ([x, y, kind, pot], zone) => {
      const o = { x, y: y + off, kind, ground: 'soil', zone };
      if (pot !== undefined) { o.pot = pot; o.shadow = false; }
      spots.push(o);
    };
    if (r === 0) for (const s of WALLS[info.wall].spots) add([wx(s[0]), s[1], s[2], s[3]], 'wall');
    for (const s of TYPES[info.type].spots) add([mx(s[0]), s[1], s[2], s[3]], 'floor');
    return { rect: { x: c * CW, y: top0(r), w: CW, h: CH + off }, ...info, spots };
  },

  pieces(scene) {
    const out = [];
    const free = new Set(scene.free.map((f) => f.key));
    for (const s of scene.sections) {
      // Deko auf freien Spots: Schildchen, Keimlinge, Schäufelchen
      for (const p of s.spots) {
        if (!free.has(p.key)) continue;
        const r2 = rng(`gh2:free:${p.key}`);
        const u = r2();
        let kind = null;
        if (p.kind === 'hang') kind = u < 0.5 ? 'sprout' : null;
        else if (p.pot !== undefined) kind = u < 0.45 ? 'label' : u < 0.75 ? 'sprout' : null;
        else kind = u < 0.4 ? 'sprout' : u < 0.62 ? 'label' : u < 0.72 ? 'trowel' : null;
        if (!kind) continue;
        const dx = kind === 'sprout' || p.pot !== undefined ? 0 : Math.round((r2() - 0.5) * 6);
        out.push({ kind, v: Math.floor(r2() * 3), x: p.x + dx, y: p.y, z: p.z, spot: p.key });
      }
      // freie Deko auf dem Boden (weicht Pflanzen)
      const T = TYPES[s.type];
      const rr = rng(`gh2:deco:${s.index}`);
      const ox = s.rect.x, oy = s.rect.y + floorOff(s.r);
      for (const [lx, ly] of T.deco) {
        if (rr() > 0.7) continue;
        const x = ox + (s.mirror ? CW - lx : lx), y = oy + ly;
        const kind = pick(rr, ['can', 'can', 'boots', 'harvest', 'can', 'harvest']);
        const v = Math.floor(rr() * 3);
        const [w, h] = SZ[kind];
        out.push({ kind, v, x, y, z: y, flip: rr() < 0.4, yield: true, box: { x0: x - w / 2 - 1, x1: x + w / 2 + 1, y0: y - h - 1, y1: y + 1 } });
      }
    }
    // Draußen: Laterne an der Tür, Rotkehlchen auf dem Zaun, Büsche, Schubkarre, Rahmenbäume
    const g = geom(scene);
    const { ox, oy } = scene;
    out.push({ kind: 'lamppost', v: 0, x: DOOR[1] + 10 + ox, y: g.F + 22 + oy, z: g.F + 22 + oy });
    out.push({ kind: 'robin', v: 0, x: g.robinX + ox, y: g.F + FENCE_Y - 16 + oy, z: g.F + FENCE_Y + oy + 0.5, flip: false });
    if (g.C === 1) out.push({ kind: 'barrow', v: 0, x: g.X1 - 22 + ox, y: g.F + 44 + oy, z: g.F + 44 + oy });
    for (const t of frameTrees(scene, g)) out.push({ kind: t.kind, v: t.v, x: t.x + ox, y: t.y + oy, z: t.y + oy, flip: t.flip });
    for (const bsh of cornerBushes(scene, g)) out.push({ ...bsh, x: bsh.x + ox, y: bsh.y + oy, z: bsh.y + oy });
    return out;
  },

  sprite(p) {
    const b = BUILD[p.kind];
    return b ? sprite(`gh2|${p.kind}|${p.v || 0}`, () => b(p.v || 0)) : null;
  },

  paint(scene) {
    return paintAll(scene);
  },
};

// --- Geometrie ---------------------------------------------------------------------------------
const DOOR = [56, 88]; // Türöffnung in der Vorderwand (Spalte 0)
const FENCE_Y = 62; // Zaun-Unterkante unter der Vorderwand
function geom(scene) {
  let C = 1, R = 1;
  for (const s of scene.sections) { C = Math.max(C, s.c + 1); R = Math.max(R, s.r + 1); }
  const X1 = C * CW, F = R * CH;
  const rr = rng(`gh2:robin:${C}`);
  return { C, R, X1, F, robinX: X1 - 16 - int(rr, 0, 2) * 18 };
}

/** Rahmenbäume (Inhaltskoordinaten): links/rechts neben dem Haus und unten unter dem Zaun. */
function frameTrees(scene, g) {
  const { ox, oy, W, H } = scene, out = [];
  const vx0 = -ox, vx1 = W - ox, vy1 = H - oy;
  const STEP = 30;
  for (let gy = Math.floor(-WALL / STEP); gy * STEP < vy1 + 110; gy++)
    for (let gx = Math.floor((vx0 - 40) / STEP); gx * STEP < vx1 + 40; gx++) {
      const h1 = noise(gx, gy, 911), h2 = noise(gx, gy, 912), h3 = noise(gx, gy, 913);
      if (h1 > 0.62) continue;
      const kind = h2 < 0.55 ? 'spruce' : h2 < 0.85 ? 'oak' : 'autumn';
      const v = kind === 'spruce' ? Math.floor(h3 * 4) : kind === 'oak' ? Math.floor(h3 * 4) : Math.floor(h3 * 2);
      const [w, h] = TREE_DIMS[kind][v];
      const x = gx * STEP + Math.round((noise(gx, gy, 914) - 0.5) * 12), y = gy * STEP + Math.round((noise(gx, gy, 915) - 0.5) * 10);
      if (y < -WALL + 30) continue; // oben stehen die Bäume im Hintergrund (hinter dem Glas)
      // nie über dem Haus, dem Vorgarten oder dem Zaun
      const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h;
      const overHouse = x1 > -3 && x0 < g.X1 + 3;
      if (overHouse && y0 < g.F + FENCE_Y + 6) continue;
      if (x1 < vx0 - 2 || x0 > vx1 + 2 || y0 > vy1) continue;
      if (out.some((o) => Math.abs(o.x - x) < (o.w + w) * 0.34 && Math.abs(o.y - y) < 26)) continue;
      out.push({ kind, v, x, y, w, flip: noise(gx, gy, 916) < 0.5 });
    }
  return out;
}

/** Büsche an den unteren Ecken (vor dem Zaun) und neben dem Weg. */
function cornerBushes(scene, g) {
  const out = [];
  out.push({ kind: 'bush', v: 0, x: -8, y: g.F + FENCE_Y + 4 });
  out.push({ kind: 'bushs', v: 1, x: g.X1 + 10, y: g.F + FENCE_Y + 5 });
  out.push({ kind: 'bushs', v: 2, x: DOOR[0] - 14, y: g.F + FENCE_Y + 6 });
  return out;
}

// --- Böden (kachelweise gecacht, Inhaltskoordinaten) ----------------------------------------------
const FT = 64;
const GM = { dk: mix(P.gras[1], P.gras[2], 0.55), base: P.gras[2], lt: mix(P.gras[2], P.gras[3], 0.5), sun: P.gras[3] };

function fillMeadow(tx, ty, t) {
  const X0 = tx * FT, Y0 = ty * FT;
  const put = (x, y, col) => {
    const lx = x - X0, ly = y - Y0;
    if (lx < 0 || ly < 0 || lx >= FT || ly >= FT) return;
    const i = (ly * FT + lx) * 4;
    t[i] = col[0]; t[i + 1] = col[1]; t[i + 2] = col[2]; t[i + 3] = 255;
  };
  for (let ly = 0; ly < FT; ly++) {
    const cy = Y0 + ly;
    const v52 = vrow(52, 21, cy), v22 = vrow(22, 22, cy);
    for (let lx = 0; lx < FT; lx++) {
      const cx = X0 + lx;
      const m = v52(cx) * 0.68 + v22(cx) * 0.32;
      const col = m < 0.37 ? GM.dk : m < 0.64 ? GM.base : m < 0.8 ? GM.lt : GM.sun;
      const i = (ly * FT + lx) * 4;
      t[i] = col[0]; t[i + 1] = col[1]; t[i + 2] = col[2]; t[i + 3] = 255;
    }
  }
  const GR = 18;
  for (let gy = Math.floor((Y0 - 12) / GR); gy <= Math.floor((Y0 + FT + 12) / GR); gy++)
    for (let gx = Math.floor((X0 - 12) / GR); gx <= Math.floor((X0 + FT + 12) / GR); gx++) {
      if (noise(gx, gy, 301) > 0.72) continue;
      const x = gx * GR + 3 + Math.floor(noise(gx, gy, 302) * (GR - 6)), y = gy * GR + 5 + Math.floor(noise(gx, gy, 303) * (GR - 8));
      const k = noise(gx, gy, 304);
      if (k < 0.4) tuftAt(put, x, y, noise(gx, gy, 305));
      else if (k < 0.66) flowerAt(put, x, y, Math.floor(noise(gx, gy, 306) * 4), noise(gx, gy, 307) < 0.5);
      else if (k < 0.86) cloverAt(put, x, y);
      else stoneAt(put, x, y);
    }
}
function tuftAt(put, x, y, h) {
  const bl = [[-3, 3, -1], [-1, 5, 0], [1, 4, 1], [3, 3, 1], [h < 0.5 ? -4 : 4, 2, h < 0.5 ? -1 : 1]];
  for (const [dx, len, lean] of bl) for (let i = 0; i < len; i++) put(x + dx + (i >= len - 2 ? lean : 0), y - i, i === len - 1 ? P.gras[4] : i < 2 ? P.gras[1] : P.gras[3]);
  for (let dx = -3; dx <= 3; dx++) put(x + dx, y + 1, P.gras[1]);
}
function flowerAt(put, x, y, kind, pair) {
  const Rm = [P.weiss, P.gelb, P.rosa, P.lila][kind];
  const one = (fx, fy) => {
    put(fx, fy + 3, P.gras[1]); put(fx, fy + 2, P.gras[1]); put(fx - 1, fy + 3, P.gras[3]);
    put(fx - 1, fy, Rm[3]); put(fx + 1, fy, Rm[2]); put(fx, fy - 1, Rm[4]); put(fx, fy + 1, Rm[2]); put(fx, fy, P.gelb[3]);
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
}
const meadowLayer = tileLayer(FT, fillMeadow, { max: 700 });

/** Innenboden: Spalten abwechselnd Dielen (warm) und Terrakotta-Fliesen – ruhig, wenige klare Fugen. */
const PL = { a: G.plank[2], b: mix(G.plank[2], G.plank[3], 0.35), seam: G.plank[1], hi: mix(G.plank[3], G.plank[4], 0.5) };
const TL = { a: G.tile[3], b: G.tile[4], c: G.tile[2], seam: mix(G.tile[1], G.tile[0], 0.2), hi: G.tile[4] };
function fillFloor(tx, ty, t) {
  const X0 = tx * FT, Y0 = ty * FT;
  for (let ly = 0; ly < FT; ly++) {
    const cy = Y0 + ly;
    for (let lx = 0; lx < FT; lx++) {
      const cx = X0 + lx, c = Math.floor(cx / CW);
      let col;
      if (((c % 2) + 2) % 2 === 0) {
        // Dielen: 7 px hoch, Stoßfugen versetzt
        const row = Math.floor(cy / 7), yy = ((cy % 7) + 7) % 7;
        const off = Math.floor(noise(row, 0, 41) * 60), seg = Math.floor((cx + off) / 60), xx = (((cx + off) % 60) + 60) % 60;
        if (yy === 6) col = PL.seam;
        else if (xx === 0) col = PL.seam;
        else {
          col = noise(row, seg, 42) < 0.3 ? PL.b : PL.a;
          if (yy === 0 && noise(row, seg, 43) < 0.5) col = PL.hi;
        }
      } else {
        // Fliesen 16 × 12, Fuge dunkel, Oberkante heller
        const row = Math.floor(cy / 12), yy = ((cy % 12) + 12) % 12, xo = row % 2 ? 8 : 0;
        const colI = Math.floor((cx + xo) / 16), xx = (((cx + xo) % 16) + 16) % 16;
        if (yy === 11 || xx === 15) col = TL.seam;
        else {
          const n = noise(colI, row, 44);
          col = n < 0.22 ? TL.b : n > 0.86 ? TL.c : TL.a;
          if (yy === 0 && xx < 14) col = mix(col, TL.hi, 0.45);
        }
      }
      const i = (ly * FT + lx) * 4;
      t[i] = col[0]; t[i + 1] = col[1]; t[i + 2] = col[2]; t[i + 3] = 255;
    }
  }
}
const floorLayer = tileLayer(FT, fillFloor, { max: 500 });

/** Ausschnitt einer Kachelebene in den Buf kopieren (Welt-Rechteck x, y, w, h). */
function blitRect(layer, b, ox, oy, x, y, w, h) {
  const xa = Math.max(0, x), xb = Math.min(b.W, x + w), ya = Math.max(0, y), yb = Math.min(b.H, y + h);
  for (let wy = ya; wy < yb; wy++) {
    const cy = wy - oy, ty = Math.floor(cy / FT), ly = cy - ty * FT;
    for (let wx = xa; wx < xb;) {
      const cx = wx - ox, tx = Math.floor(cx / FT), lx = cx - tx * FT;
      const n = Math.min(FT - lx, xb - wx);
      const t = layer.get(tx, ty), so = (ly * FT + lx) * 4;
      b.d.set(t.subarray(so, so + n * 4), (wy * b.W + wx) * 4);
      wx += n;
    }
  }
}

// --- Hintergrund ---------------------------------------------------------------------------------

function paintAll(scene) {
  const { W, H, ox, oy } = scene;
  const b = new Buf(W, H);
  const halos = [], beams = [], critters = [], smoke = [];
  const g = geom(scene);
  const { X1, F } = g;
  const wx = (x) => x + ox, wy = (y) => y + oy;

  // 1) Wiese
  meadowLayer.blit(b, ox, oy);

  // 2) Baumreihe hinter dem Haus (Hintergrund – das Glas tönt sie)
  const vx0 = -ox, vx1 = W - ox;
  const back = [];
  for (let k = Math.floor((vx0 - 40) / 26); k * 26 < vx1 + 40; k++) {
    const h1 = noise(k, 0, 801), h2 = noise(k, 1, 802);
    const kind = h1 < 0.5 ? 'spruce' : h1 < 0.82 ? 'oak' : 'autumn';
    const v = Math.floor(h2 * (kind === 'autumn' ? 2 : 4));
    const x = k * 26 + Math.round((noise(k, 2, 803) - 0.5) * 10), base = -WALL + 30 + Math.round(noise(k, 3, 804) * 22);
    back.push({ kind, v, x, base });
  }
  back.sort((a, z) => a.base - z.base);
  for (const t of back) {
    const [tw] = TREE_DIMS[t.kind][t.v];
    shade(b, wx(t.x + 4), wy(t.base + 1), tw * 0.42, 5);
    stamp(b, rawTree(t.kind, t.v), wx(t.x), wy(t.base));
  }
  // Büsche entlang der Hauswände draußen
  for (let k = 0; k < 2; k++) {
    const x = k ? X1 + 14 : -14;
    for (let y = 0; y < F; y += 46) {
      const v = Math.floor(noise(x, y, 805) * 4);
      stamp(b, OBJ.bush(v, 24, 17), wx(x), wy(y + 30));
    }
  }

  // 3) Vorgarten: Weg, Gemüsebeete, Zaun
  paintGarden(b, scene, g, critters);

  // 4) Haus
  // Boden
  blitRect(floorLayer, b, ox, oy, wx(0), wy(0), X1, F);
  // Kontaktschatten unter der Rückwand
  for (let x = 0; x < X1; x++) for (let k = 0; k < 4; k++) b.mixAt(wx(x), wy(k), P.dunkel[1], 0.34 - k * 0.08);
  paintBackWall(b, scene, g, beams);
  paintSideWalls(b, scene, g);
  paintFrontWall(b, scene, g);

  // 5) Pflanz-Ecken
  const cozy = [];
  for (const s of scene.sections) paintBay(b, s, cozy);
  // Gefäße und Beetmulden unter den Spots
  for (const sp of scene.spots) paintSpot(b, sp);
  for (const c of cozy) {
    halos.push({ x: c.x + 43, y: c.y - 19, r: 16, rgb: [255, 190, 110], a: 0.34 });
    smoke.push({ x: c.x + 45, y: c.y - 19, p: 0.2, n: 3, h: 9, a: 0.35, rgb: [236, 236, 240] });
  }

  // 6) Lichterkette unter dem Balken
  paintLights(b, scene, g, halos);

  const { canvas, glow } = b.finish();
  const indoor = [{ x: wx(-6), y: wy(Y_BEAM), w: X1 + 12, h: F - Y_BEAM + 12 }];
  const fireflies = [];
  const rf = rng(`gh2:ff:${W}:${H}`);
  for (let k = 0; k < 6; k++) fireflies.push({ x: wx(int(rf, -20, X1 + 20)), y: wy(F + FENCE_Y + 4 + int(rf, 0, 30)), p: rf() * 6.28 });
  const edges = [
    { side: 'top', size: 26, rgb: [214, 238, 200], a: 0.12, aNight: 0.08 },
    { side: 'left', size: 18, rgb: [40, 40, 80], a: 0.18, aNight: 0.14 },
    { side: 'right', size: 18, rgb: [40, 40, 80], a: 0.18, aNight: 0.14 },
    { side: 'bottom', size: 22, rgb: [40, 40, 80], a: 0.2, aNight: 0.16 },
  ];
  return {
    canvas, glow, indoor, indoorWarm: [226, 178, 128], indoorSoft: 0.55, halos, beams, edges,
    fx: { fireflies: fireflies.filter((f) => f.y < H - 4), critters, glints: [], motes: [], leaves: [], smoke, flicker: [], anim: [] },
    outside: [70, 130, 70],
  };
}

// --- Glaswand, Giebel, Sockel ----------------------------------------------------------------------

/** Glas: Untergrund aufhellen und ins Kühle ziehen (klare, helle Scheibe). */
function glassPx(b, x, y, t = 0.58) { b.mixAt(x, y, G.glass[3], t); }

/** Sprosse (senkrecht), w px breit inkl. Outline. */
function vbar(b, x, y0, y1, w = 4) {
  for (let y = y0; y <= y1; y++) {
    b.set(x, y, G.frame[0]); b.set(x + w - 1, y, G.frame[0]);
    for (let i = 1; i < w - 1; i++) b.set(x + i, y, i === 1 ? G.frame[4] : i === w - 2 ? G.frame[1] : G.frame[2]);
  }
}
/** Sprosse (waagrecht). */
function hbar(b, x0, x1, y, h = 4) {
  for (let x = x0; x <= x1; x++) {
    b.set(x, y, G.frame[0]); b.set(x, y + h - 1, G.frame[0]);
    for (let j = 1; j < h - 1; j++) b.set(x, y + j, j === 1 ? G.frame[4] : j === h - 2 ? G.frame[1] : G.frame[2]);
  }
}

function paintBackWall(b, scene, g, beams) {
  const { ox, oy } = scene, { X1, C } = g;
  const X = (x) => x + ox, Y = (y) => y + oy;
  // Giebel je Spalte (Glas mit Sprossen, Firstkugel)
  for (let c = 0; c < C; c++) {
    const x0 = c * CW - 3, x1 = (c + 1) * CW + 3, mid = (x0 + x1) / 2, half = (x1 - x0) / 2;
    const slope = (x) => Math.round(Y_BEAM - GABLE * (1 - Math.abs(x + 0.5 - mid) / half));
    for (let x = x0; x <= x1; x++) {
      const ys = slope(x);
      for (let y = ys + 3; y < Y_BEAM; y++) glassPx(b, X(x), Y(y), 0.5);
      // Ortgang (Rahmen entlang der Schräge)
      b.set(X(x), Y(ys - 1), G.frame[0]);
      b.set(X(x), Y(ys), G.frame[4]);
      b.set(X(x), Y(ys + 1), G.frame[2]);
      b.set(X(x), Y(ys + 2), G.frame[1]);
      b.set(X(x), Y(ys + 3), G.frame[0]);
    }
    // senkrechte Sprossen im Giebel
    for (const f of [0.25, 0.5, 0.75]) {
      const x = Math.round(x0 + (x1 - x0) * f) - 1, ys = slope(x + 1);
      vbar(b, X(x), Y(ys + 3), Y(Y_BEAM - 1), f === 0.5 ? 4 : 3);
    }
    // Glanzstreifen im Giebel
    const gx = Math.round(x0 + (x1 - x0) * 0.36);
    for (let i = 0; i < 7; i++) b.mixAt(X(gx + i), Y(Y_BEAM - 4 - i), G.glass[4], 0.7);
    // Firstkugel
    b.ellipse(X(mid), Y(Y_BEAM - GABLE - 3), 2.6, 2.6, G.frame[0]);
    b.ellipse(X(mid), Y(Y_BEAM - GABLE - 3), 1.6, 1.6, G.frame[2]);
    b.set(X(mid - 1), Y(Y_BEAM - GABLE - 4), G.frame[4]);
    // Sonnenstrahlen durch das Glas mit Lichtfleck auf dem Boden (nur tags)
    const bx = c * CW + 34 + (c % 2) * 18;
    beams.push({ pts: [[X(bx), Y(Y_BEAM - 14)], [X(bx + 30), Y(Y_BEAM - 14)], [X(bx + 64), Y(36)], [X(bx + 26), Y(36)]], rgb: [255, 236, 170], a: 0.13, when: 'day', soft: 3 });
    beams.push({ pts: [[X(bx + 22), Y(24)], [X(bx + 66), Y(24)], [X(bx + 72), Y(42)], [X(bx + 18), Y(42)]], rgb: [255, 230, 160], a: 0.16, when: 'day', soft: 3 });
  }
  // Glasfläche der Wand
  for (let y = Y_GLASS0; y <= Y_GLASS1; y++) for (let x = -3; x < X1 + 3; x++) glassPx(b, X(x), Y(y));
  // obere Scheibenkante heller
  for (let x = -3; x < X1 + 3; x++) b.mixAt(X(x), Y(Y_GLASS0), G.glass[4], 0.5);
  // Sprossen: Pfosten alle 24 px, Spaltenpfosten breiter, Kämpfer
  for (let x = 0; x <= X1; x += 24) {
    const main = x % CW === 0;
    vbar(b, X(x - (main ? 3 : 2)), Y(Y_GLASS0), Y(Y_GLASS1), main ? 6 : 4);
  }
  hbar(b, X(-3), X(X1 + 2), Y(-56), 3);
  // Glanzstreifen (wenige, klar)
  for (let x = 0; x < X1; x += 24) {
    const k = Math.round(x / 24);
    if (noise(k, 0, 71) > 0.45) continue;
    const sx = x + 6 + Math.floor(noise(k, 1, 72) * 6), sy = Y_GLASS0 + 3 + Math.floor(noise(k, 2, 73) * 4);
    for (let i = 0; i < 8; i++) { b.mixAt(X(sx + i), Y(sy + 8 - i), G.glass[4], 0.75); b.mixAt(X(sx + i + 1), Y(sy + 8 - i), G.glass[4], 0.5); }
    for (let i = 0; i < 3; i++) b.mixAt(X(sx + 6 + i), Y(sy + 12 - i), G.glass[4], 0.6);
  }
  // Wandbalken (Pfette)
  hbar(b, X(-8), X(X1 + 7), Y(Y_BEAM), 4);
  // Fensterbank
  for (let x = -6; x < X1 + 6; x++) {
    b.set(X(x), Y(Y_SILL - 1), P.holz[0]);
    b.set(X(x), Y(Y_SILL), P.holz[4]);
    b.set(X(x), Y(Y_SILL + 1), x % 30 === 29 ? P.holz[2] : P.holz[3]);
    b.set(X(x), Y(Y_SILL + 2), P.holz[3]);
    b.set(X(x), Y(Y_SILL + 3), P.holz[1]);
    b.set(X(x), Y(Y_SILL + 4), P.holz[0]);
  }
  // Sockel: oben salbeigrüne Paneele mit Zierleiste, unten nur noch eine niedrige Backsteinreihe (gemischte Töne)
  for (let y = Y_BRICK; y < 0; y++) {
    const ry = y - Y_BRICK;
    for (let x = -3; x < X1 + 3; x++) {
      let col;
      if (ry === 0) col = G.frame[1];
      else if (ry === 1) col = G.frame[4];
      else if (ry === 2) col = G.frame[3];
      else if (ry < 15) {
        // Paneele: senkrechte Bretter à 8 px, Fuge dunkler, Licht links im Brett
        const xx = ((x % 8) + 8) % 8, k = Math.floor(x / 8);
        const tone = noise(k, 0, 62) < 0.3 ? 3 : 2;
        col = xx === 7 ? G.panel[1] : xx === 0 ? G.panel[3] : G.panel[tone];
        if (ry === 3) col = mix(col, G.panel[1], 0.45);
        if (ry === 4) col = mix(col, G.panel[1], 0.2);
      } else if (ry === 15) col = G.frame[0];
      else if (ry === 16) col = G.frame[2];
      else if (ry === 17) col = G.frame[1];
      else col = brickPx(x, ry - 18, 0);
      b.set(X(x), Y(y), col);
    }
  }
  for (let x = -3; x < X1 + 3; x++) b.set(X(x), Y(-1), G.brick[0]);
}

/** Ein Pixel einer Backsteinwand aus gemischten Tönen (Rosé, Mauve, Blaugrau); ry = Zeile, 4 px je Schicht. */
function brickPx(x, ry, seed) {
  const row = Math.floor(ry / 4), yy = ry % 4, off = row % 2 ? 6 : 0;
  const xx = (((x + off) % 12) + 12) % 12, k = Math.floor((x + off) / 12);
  const n = noise(k, row, 61 + seed);
  const ramp = n < 0.42 ? G.brick : n < 0.72 ? G.brickB : G.brickC;
  if (yy === 3 || xx === 11) return mix(ramp[1], G.brickB[1], 0.4);
  const m = noise(k, row, 63 + seed);
  const t = yy === 0 ? (xx < 4 ? 4 : 3) : m < 0.2 ? 3 : m > 0.88 ? 1 : 2;
  return ramp[t];
}

function paintSideWalls(b, scene, g) {
  const { ox, oy } = scene, { X1, F } = g;
  const X = (x) => x + ox, Y = (y) => y + oy;
  for (const side of [0, 1]) {
    const x0 = side ? X1 : -6;
    // Eckpfosten an der Glaswand
    vbar(b, X(side ? X1 - 1 : -5), Y(Y_BEAM), Y(-1), 6);
    // Seitenwand: Ziegelkrone von oben, Licht links
    for (let y = 0; y < F + 10; y++) {
      for (let i = 0; i < 6; i++) {
        const rp = [G.brick, G.brickB, G.brickC][Math.floor(noise(Math.floor(y / 10), side, 64) * 3)];
        let col = i === 0 || i === 5 ? rp[0] : i === 1 ? rp[4] : i === 4 ? rp[1] : rp[3];
        if (i > 0 && i < 5 && ((y % 10) === 9)) col = rp[1];
        b.set(X(x0 + i), Y(y), col);
      }
    }
    // schmaler Glasstreifen der Seitenwand nach außen
    for (let y = Y_BEAM; y < F + 4; y++) for (let i = 0; i < 4; i++) {
      const x = side ? X1 + 6 + i : -10 + i;
      if (i === (side ? 3 : 0)) b.set(X(x), Y(y), G.frame[0]);
      else glassPx(b, X(x), Y(y), 0.5);
    }
    for (let y = 0; y < F + 4; y += 28) hbar(b, X(side ? X1 + 5 : -11), X(side ? X1 + 10 : -6), Y(y), 3);
  }
}

function paintFrontWall(b, scene, g) {
  const { ox, oy } = scene, { X1, F } = g;
  const X = (x) => x + ox, Y = (y) => y + oy;
  for (let x = -6; x < X1 + 6; x++) {
    const door = x >= DOOR[0] && x < DOOR[1];
    if (door) continue;
    // Abdeckung (Holz) + Ziegel
    b.set(X(x), Y(F - 1), P.holz[0]);
    b.set(X(x), Y(F), P.holz[4]);
    b.set(X(x), Y(F + 1), P.holz[3]);
    b.set(X(x), Y(F + 2), P.holz[1]);
    for (let y = F + 3; y < F + 12; y++) {
      let col = brickPx(x, y - F - 3, 7);
      if (y === F + 11) col = G.brick[0];
      b.set(X(x), Y(y), col);
    }
  }
  // Türschwelle (Stein) und Fußmatte
  for (let x = DOOR[0]; x < DOOR[1]; x++) {
    for (let y = F + 2; y < F + 10; y++) b.set(X(x), Y(y), y === F + 2 ? P.stein[4] : y === F + 9 ? P.stein[0] : y < F + 5 ? P.stein[3] : P.stein[2]);
  }
  for (const x of [DOOR[0] - 1, DOOR[1]]) for (let y = F - 1; y < F + 12; y++) b.set(X(x), Y(y), G.brick[0]);
  for (let y = F - 9; y < F - 1; y++) for (let x = DOOR[0] + 6; x < DOOR[1] - 6; x++) {
    const e = y === F - 9 || y === F - 2 || x === DOOR[0] + 6 || x === DOOR[1] - 7;
    b.set(X(x), Y(y), e ? P.korb[0] : (x + y) % 3 === 0 ? P.korb[2] : P.korb[3]);
  }
}

// --- Vorgarten --------------------------------------------------------------------------------------

function paintGarden(b, scene, g, critters) {
  const { ox, oy, H } = scene, { X1, F } = g;
  const X = (x) => x + ox, Y = (y) => y + oy;
  // Weg aus der Tür nach unten (Kies mit klarer Kante, Trittplatten)
  const yEnd = H - oy;
  const pc = (y) => (DOOR[0] + DOOR[1]) / 2 + Math.round(3 * Math.sin((y - F) / 23));
  for (let y = F + 10; y < yEnd; y++) {
    const c = pc(y), hw = 12;
    for (let x = Math.round(c - hw - 1); x <= Math.round(c + hw); x++) {
      const d = Math.abs(x + 0.5 - c);
      let col = d > hw ? GM.dk : d > hw - 1 ? P.weg[1] : x < c - hw + 3 ? P.weg[3] : P.weg[2];
      b.set(X(x), Y(y), col);
    }
  }
  for (let y = F + 16; y < yEnd; y += 13) {
    const c = pc(y) + ((y / 13) % 2 ? -3 : 3);
    b.ellipse(X(c + 1), Y(y + 1), 6.5, 3.2, P.weg[1]);
    b.ellipse(X(c), Y(y), 6.2, 3, P.stein[0]);
    b.ellipse(X(c), Y(y), 5.4, 2.3, P.stein[2]);
    b.ellipse(X(c - 1), Y(y - 1), 3.6, 1.2, P.stein[3]);
  }
  // Außenbereich: abwechslungsreiche Reihe aus Beeten (Gemüse/Blumen, versch. Größen), Kompost, Vogelscheuche, Bank, Regentonne …
  const zones = [[6, DOOR[0] - 8], [DOOR[1] + 12, X1 - 4]];
  let idx = 0, lastKind = '', lastBed = -1, sinceSpecial = 9;
  const GY = F + 18; // Standlinie: Oberkante der Beete
  const SPECIAL = ['compost', 'scarecrow', 'bench', 'barrel'];
  for (const [z0, z1] of zones) {
    let x = z0 + Math.round(noise(z0, 0, 820) * 3);
    while (z1 - x >= 24) {
      const room = z1 - x, n = noise(idx, 0, 821), n2 = noise(idx, 1, 822);
      let kind = n < 0.5 ? 'bed' : SPECIAL[Math.floor(n2 * SPECIAL.length)];
      if (idx % 4 === 2 && sinceSpecial > 2) kind = SPECIAL[Math.floor(noise(idx, 2, 823) * SPECIAL.length)];
      if (kind !== 'bed' && (sinceSpecial < 1 || kind === lastKind)) kind = 'bed';
      const need = { compost: 30, scarecrow: 24, bench: 36, barrel: 24, bed: 30 }[kind];
      if (room < need) kind = 'bed';
      let used = 0;
      if (kind === 'bed') {
        const ws = [30, 38, 46, 58, 70].filter((w) => w <= room);
        const w = ws[Math.floor(noise(idx, 3, 824) * ws.length)];
        let v = Math.floor(noise(idx, 4, 825) * 8);
        if (v === lastBed) v = (v + 3) % 8;
        lastBed = v;
        const h = [18, 20, 22][Math.floor(noise(idx, 5, 826) * 3)];
        const dy = Math.floor(noise(idx, 6, 827) * 6) - 1; // -1..4: Außenreihe gestaffelt (Tiefe)
        shade(b, X(x + w / 2 + 3), Y(GY + dy + h + 1), w / 2 + 2, 3);
        stamp(b, OBJ.outbed(w, v, h), X(x), Y(GY + dy));
        // kleine Zugabe an der Beetkante (am Boden): Gießkanne, Stiefel, Sack oder Blümchen
        const extra = Math.floor(noise(idx, 7, 828) * 6);
        const ex = x + (noise(idx, 8, 829) < 0.5 ? 3 : w - 12), ey = GY + dy + h + 5;
        if (extra === 0) { shade(b, X(ex + 4), Y(ey), 6, 2); stamp(b, OBJ.part('can', idx % 3), X(ex + 6), Y(ey)); }
        else if (extra === 1) { stamp(b, OBJ.part('boots', idx % 2), X(ex + 5), Y(ey - 1)); }
        else if (extra === 2) { stamp(b, OBJ.flowers(idx), X(ex + 5), Y(ey)); }
        if (critters.length < 3 && (v === 3 || v === 4 || v === 6) && w >= 38) critters.push({ x: X(x + w / 2), y: Y(GY + dy - 3), p: idx * 1.7 + 0.4, rgb: v === 3 ? [255, 232, 140] : [236, 240, 250], rgb2: v === 3 ? [230, 170, 70] : [168, 190, 230] });
        used = w;
        sinceSpecial++;
      } else if (kind === 'compost') {
        shade(b, X(x + 17), Y(GY + 25), 15, 3); stamp(b, OBJ.compost(), X(x + 15), Y(GY + 24)); used = 30; sinceSpecial = 0;
      } else if (kind === 'scarecrow') {
        shade(b, X(x + 14), Y(GY + 23), 8, 2.4); stamp(b, OBJ.scarecrow(), X(x + 12), Y(GY + 22));
        stamp(b, OBJ.flowers(idx + 2), X(x + 3), Y(GY + 24)); used = 24; sinceSpecial = 0;
      } else if (kind === 'bench') {
        shade(b, X(x + 20), Y(GY + 24), 19, 3.4); stamp(b, OBJ.gbench(34), X(x), Y(GY + 22)); used = 36; sinceSpecial = 0;
      } else {
        shade(b, X(x + 15), Y(GY + 25), 11, 3); stamp(b, OBJ.barrel(1), X(x + 12), Y(GY + 24));
        stamp(b, OBJ.part('can', 1), X(x + 4), Y(GY + 26)); used = 24; sinceSpecial = 0;
      }
      lastKind = kind; idx++;
      const gap = 6 + Math.floor(noise(idx, 9, 830) * 7);
      if (gap >= 10 && room - used - gap > 24) stamp(b, OBJ.flowers(idx + 1), X(x + used + 5), Y(GY + 22));
      x += used + gap;
    }
  }
  // Blumen am Wegrand
  stamp(b, OBJ.flowers(0), X(DOOR[0] - 4), Y(F + 46));
  stamp(b, OBJ.flowers(2), X(DOOR[1] + 6), Y(F + 44));
  // Lattenzaun über die ganze Breite, Tor am Weg
  const fx0 = -ox - 8, fw = scene.W + 16;
  const gc = pc(F + FENCE_Y);
  stamp(b, OBJ.fence(fw, Math.round(gc - 14 - fx0), Math.round(gc + 14 - fx0)), X(fx0), Y(F + FENCE_Y));
}

// --- Joche ------------------------------------------------------------------------------------------

function paintBay(b, s, cozy) {
  const T = TYPES[s.type];
  const fx = s.rect.x, fy = s.rect.y + floorOff(s.r);
  const M = s.mirror;
  // Wandzone (Reihe 0): Pflanzkasten mit Rankgitter
  if (s.r === 0 && s.wall === 'trough') {
    const tx = s.wmirror ? fx + CW - 8 - 110 : fx + 8;
    stamp(b, OBJ.trellis(106, 50), tx + 2, fy - 12);
    shade(b, tx + 58, fy + 6, 56, 3);
    stamp(b, OBJ.trough(110), tx, fy - 12);
  }
  for (const o of T.objs) {
    const w = o.w || 0;
    const tl = ['bed', 'bench', 'stand', 'trellis'].includes(o.o);
    let x = o.x;
    if (M) x = tl ? CW - o.x - w : o.o === 'cozy' ? CW - o.x - w : CW - o.x;
    x += fx;
    const y = fy + o.y;
    switch (o.o) {
      case 'bed': shade(b, x + w / 2 + 3, y + o.h + 1, w / 2 + 2, 3); stamp(b, OBJ.bed(w, o.h, o.style, s.index % 3), x, y); break;
      case 'trellis': stamp(b, OBJ.trellis(w, o.h), x, y); break;
      case 'bench': shade(b, x + w / 2 + 3, y + 30, w / 2 + 2, 4); stamp(b, OBJ.bench(w, true), x, y); break;
      case 'stand': shade(b, x + w / 2 + 3, y + 57, w / 2 + 1, 4); stamp(b, OBJ.stand(w), x, y); break;
      case 'barrel': shade(b, x + 3, y, 12, 3); stamp(b, OBJ.barrel(o.v), x, y); break;
      case 'round': shade(b, x + 3, y + o.ry + 6, o.rx + 4, 4); stamp(b, OBJ.round(o.rx, o.ry), x, y); break;
      case 'rug': stamp(b, OBJ.rug(o.rx, o.ry), M ? fx + CW - o.x : x, y); break;
      case 'cozy': shade(b, x + 20, y, 22, 4); stamp(b, OBJ.cozy(), x, y); cozy.push({ x, y }); break;
      case 'sack': shade(b, x + 2, y, 8, 2); stamp(b, OBJ.sack(o.v), x, y); break;
      case 'potstack': shade(b, x + 2, y, 7, 2); stamp(b, OBJ.potstack(), x, y); break;
      default: break;
    }
  }
}

/** Gefäß/Erdmulde unter einem Spot (immer da, auch wenn er frei ist). */
function paintSpot(b, sp) {
  const { x, y } = sp;
  if (sp.pot === 'basket') { stamp(b, OBJ.basket(21), x, y); return; }
  if (sp.pot === 'tub') { shade(b, x + 3, y + 11, 12, 3); stamp(b, OBJ.tub(), x, y); return; }
  if (sp.pot === 'big') { shade(b, x + 3, y + 12, 9, 2.6); stamp(b, OBJ.pot(0, 1), x, y); return; }
  if (sp.pot !== undefined) {
    const v = sp.pot;
    if (sp.kind !== 'sill') shade(b, x + 3, y + 10, 7, 2.2);
    stamp(b, OBJ.pot(v), x, y);
    return;
  }
  // Pflanzmulde in der Beeterde: kleiner Hügel, Licht oben links
  const rx = 7, ry = 2.4;
  for (let py = Math.floor(y - ry - 1); py <= Math.ceil(y + ry + 1); py++)
    for (let px = Math.floor(x - rx - 1); px <= Math.ceil(x + rx + 1); px++) {
      const d = ((px + 0.5 - x) / rx) ** 2 + ((py + 0.5 - y) / ry) ** 2;
      if (d > 1) continue;
      const up = ((px + 0.5 - x) / rx) ** 2 + ((py - 0.5 - y) / ry) ** 2 > 1;
      const dn = ((px + 0.5 - x) / rx) ** 2 + ((py + 1.5 - y) / ry) ** 2 > 1;
      b.set(px, py, up ? G.soil[3] : dn ? G.soil[1] : G.soil[2]);
    }
}

/** Lichterkette in Bögen unter dem Wandbalken; Birnchen leuchten nachts. */
function paintLights(b, scene, g, halos) {
  const { ox, oy } = scene, { X1 } = g;
  const X = (x) => x + ox, Y = (y) => y + oy;
  const SEG = 48, cols = [P.lampe[3], P.gelb[3], P.lampe[4], P.rosa[3]];
  for (let x0 = 0; x0 < X1; x0 += SEG) {
    const sag = 6;
    let k = 0;
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, x = x0 + i, y = Y_BEAM + 4 + Math.round(sag * Math.sin(Math.PI * t));
      b.set(X(x), Y(y), P.dunkel[1]);
      if (i % 8 === 4) {
        const c = cols[(k++ + x0 / SEG) % cols.length];
        b.set(X(x), Y(y + 1), P.dunkel[2]);
        b.glow(X(x), Y(y + 2), c); b.glow(X(x + 1), Y(y + 2), c); b.glow(X(x), Y(y + 3), c); b.glow(X(x + 1), Y(y + 3), mixc(c, P.lampe[1], 0.4));
      }
    }
    halos.push({ x: X(x0 + SEG / 2), y: Y(Y_BEAM + 12), r: 26, rgb: [255, 196, 120], a: 0.2 });
  }
}
