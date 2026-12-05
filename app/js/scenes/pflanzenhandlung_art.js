// Pflanzenhandlung – Sprites (Möbel, Deko-Gruppen, Kontaktteile, Tiere, Außenteile).
// Gehört zu scenes/pflanzenhandlung.js (API und Stilregeln: docs/SZENEN.md). Alles hier ist
// reine Pixel-Zeichnerei mit Rampen [outline, shade, base, light, highlight]; Licht oben links.
import { PixelArt, OUTLINE, SHADE, BASE, LIGHT, HIGH, C, rgbRamp, slab, post, trap, text, textWidth, fin, sprite, makeCanvas } from '../scenekit/draw.js';
import { noise, bayer } from '../scenekit/rng.js';

// --- Rampen ---------------------------------------------------------------------------
export const HX = {
  cream: ['#7a5a40', '#c8a882', '#e6d2b0', '#f0e2c6', '#f8f0de'],
  sage: ['#3e4a3a', '#7d9476', '#a3b897', '#bccbae', '#d6e0c8'],
  rose: ['#5e3a3a', '#b88a84', '#d8b0a6', '#e6c6bc', '#f2dcd4'],
  ochre: ['#5e4420', '#b8904c', '#d8b06a', '#e6c688', '#f2deb0'],
  teal: ['#24403e', '#4f7a72', '#78a098', '#9cbcb2', '#c4dcd2'],
  brick: ['#4a2a22', '#7e4636', '#a45c44', '#c27a5a', '#dca084'],
  roof: ['#3a1e1c', '#6e3428', '#9a4a34', '#c06a48', '#de9468'],
  slate: ['#1e2430', '#36404e', '#4e5a6a', '#6e7c8c', '#98a6b4'],
  darkwood: ['#2a1a14', '#432a1e', '#5e3c28', '#7a5236', '#966c48'],
  wicker: ['#5a3c1c', '#9a6a34', '#c8944c', '#e0b46c', '#f2d494'],
  brass: ['#4a3410', '#8a6420', '#c09030', '#e0b850', '#f8e090'],
  kraft: ['#5e4224', '#a07c4c', '#c8a472', '#dcc090', '#f0dcb4'],
  chalk: ['#141c1a', '#1f2b28', '#2c3b36', '#3e5048', '#566a60'],
  zinc: ['#2c343c', '#56626c', '#8494a0', '#b4c2cc', '#e2eaee'],
  linen: ['#6a5a4a', '#b8a48a', '#dccbb0', '#f0e6d2', '#fbf6ea'],
  plaster: ['#6a5848', '#b8a68c', '#e0d2b8', '#f0e6d2', '#faf4e8'],
  plasterB: ['#4a5a6a', '#8aa0b0', '#b4c8d2', '#d2e0e6', '#eaf2f4'],
  plasterY: ['#6a4a20', '#c0983c', '#e2c46a', '#f0daa0', '#faf0d0'],
  plasterR: ['#6a3a34', '#b8685c', '#d89488', '#ebb4a8', '#f8d8d0'],
  shutter: ['#1e3a2c', '#2e5e3c', '#3c7a50', '#5a9a66', '#8cc08c'],
  shutterB: ['#1e2a5a', '#30489c', '#4c70d0', '#78a0ec', '#b0ccf8'],
  glass: ['#3a5a6a', '#6a94a8', '#9cc4d4', '#c4e0ea', '#eaf6fa'],
  tabby: ['#4a2a12', '#8a5224', '#c0803c', '#e0a85a', '#f4cf8c'],
  grey: ['#262a34', '#4a5060', '#6e7686', '#9aa2b0', '#c8ced8'],
  black: ['#0c0a10', '#1c1820', '#2c2630', '#403a46', '#5c5462'],
};
export const RH_ = HX; // Hex-Rampen für PixelArt-Ebenen
export const R = Object.fromEntries(Object.entries(HX).map(([k, v]) => [k, rgbRamp(v)]));
R.plank = C.wood;

// --- Maße (Welt-Pixel, lokal im Zimmer) -----------------------------------------------------------
export const RW = 160, RH = 200;
export const CEIL = 6; // Deckenbalken 0..5
export const WALL = 112; // Wandfuß = Beginn Boden
export const SLAB = 194; // Vorderkante Boden (Querschnitt bis RH)
export const ROOF = 40, GROUND = 34;
export const PAD = { top: ROOF + 6, left: 36, right: 36, bottom: GROUND };

// --- Hilfen ----------------------------------------------------------------------------
const rr = (v, i) => ((Math.imul(v * 131 + i * 977 + 13, 2654435761) >>> 9) % 1000) / 1000;

/** Sprite aus Einzelpixeln mit Alpha (weiche Schatten): draw(px(x, y, 'rgba(…)')). */
function alphaArt(w, h, ax, ay, draw, extra = {}) {
  const cv = makeCanvas(w, h), g = cv.getContext('2d');
  draw((x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); });
  return { img: cv, glow: null, ax, ay, ...extra };
}

/** Weicher gedithert auslaufender Schatten (Ellipse): 2 Stärken + Dither am Rand. */
function softShadow(w, h, ax, ay, cx, cy, rx, ry, a = 0.34, rgb = '30,16,10') {
  return alphaArt(w, h, ax, ay, (px) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
      if (d >= 1) continue;
      if (d < 0.55) px(x, y, `rgba(${rgb},${a})`);
      else if (bayer(x, y) < (1 - d) / 0.45) px(x, y, `rgba(${rgb},${a * 0.8})`);
      else if (d < 0.8) px(x, y, `rgba(${rgb},${a * 0.45})`);
    }
  });
}

const spr = (a, ax, ay, extra) => fin(a, ax, ay, extra);

// --- Kontakt-Teile: Schatten, Untersetzer, Matten -------------------------------------------
const CONTACT = {
  // Schatten auf Brettern/Platten (Fußpunkt = unterste Pflanzenzeile), nach rechts unten
  shelf: () => softShadow(26, 7, 13, 5, 15, 3, 10.5, 2.6, 0.34),
  // Schatten auf dem Boden
  floor: () => softShadow(30, 9, 15, 6, 17.5, 4.4, 12, 3.4, 0.36),
  saucer(v) {
    const ramp = ['terracotta', 'petal_white', RH_.slate, RH_.wicker][v % 4];
    const a = new PixelArt(18, 7);
    a.layer(ramp).ellipse(9, 3.4, 7.6, 2.3);
    a.layer(ramp, { outline: false, shading: false }).set(4, 2, HIGH).set(5, 2, LIGHT).set(13, 4, SHADE).set(12, 4, SHADE);
    return spr(a, 9, 4);
  },
  mat(v) {
    const a = new PixelArt(30, 11);
    if (v % 4 === 0) { // Jute-Untersetzer rund
      a.layer(RH_.wicker).ellipse(15, 5.6, 12.2, 3.9);
      const w = a.layer(RH_.wicker, { outline: false, shading: false });
      for (let y = 0; y < 11; y++) for (let x = 0; x < 30; x++) {
        const d = Math.hypot((x + 0.5 - 15) / 12.2, (y + 0.5 - 5.6) / 3.9);
        if (d < 0.97 && ((d > 0.74 && d < 0.86) || (d > 0.4 && d < 0.5)) && (x + y) % 2 === 0) w.set(x, y, d > 0.6 ? SHADE : LIGHT);
        else if (d < 0.97 && (x + y) % 4 === 0) w.set(x, y, HIGH);
      }
    } else if (v % 4 === 1) { // Schiefer-Tablett mit Kieseln
      const t = a.layer(RH_.zinc);
      t.rect(3, 3, 24, 5, BASE);
      const p = a.layer('stone', { outline: false, shading: false });
      for (let x = 5; x < 26; x += 2) p.set(x, 5 + (x % 3 === 0 ? 1 : 0), x % 4 ? BASE : SHADE).set(x + 1, 5, x % 3 ? LIGHT : SHADE);
    } else if (v % 4 === 2) { // Holzscheibe
      a.layer('wood').ellipse(15, 5.6, 11.5, 3.7);
      const r = a.layer('wood', { outline: false, shading: false });
      for (let y = 0; y < 11; y++) for (let x = 0; x < 30; x++) {
        const d = Math.hypot((x + 0.5 - 15) / 11.5, (y + 0.5 - 5.6) / 3.7);
        if (d < 0.95 && (Math.abs(d - 0.55) < 0.07 || Math.abs(d - 0.8) < 0.06)) r.set(x, y, SHADE);
        if (d < 0.2) r.set(x, y, LIGHT);
      }
    } else { // Leinenläufer-Fleck mit Rand
      const l = a.layer(RH_.linen);
      l.ellipse(15, 5.6, 12, 3.8);
      const b = a.layer('terracotta', { outline: false, shading: false });
      for (let x = 5; x < 26; x++) { b.set(x, 2, x % 2 ? BASE : LIGHT); b.set(x, 9, x % 2 ? SHADE : BASE); }
    }
    return spr(a, 15, 6);
  },
};

/** Schatten unter ein fertiges Sprite legen (destination-over), z. B. unter Brettern. */
function under(sp, fn) {
  const g = sp.img.getContext('2d');
  g.globalCompositeOperation = 'destination-over';
  fn((x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); });
  g.globalCompositeOperation = 'source-over';
  return sp;
}
/** Waagerechte Schattenstreifen unter einer Kante: rows = [[dy, alpha]…]; Rand läuft gedithert aus. */
function ledgeShadow(px, x0, x1, y, rows, rgb = '36,20,12') {
  rows.forEach(([dy, a], k) => {
    for (let x = x0; x <= x1; x++) {
      const edge = Math.min(x - x0, x1 - x) < 3 + k;
      if (edge && bayer(x, y + dy) > 0.5) continue;
      px(x, y + dy, `rgba(${rgb},${a})`);
    }
  });
}

/** Blüte (kleiner Kopf mit Outline). */
function bloom(a, x, y, ramp, r = 1.6, ctr = null) {
  a.layer(ramp).ellipse(x, y, r, r);
  if (ctr) a.layer(ctr, { outline: false, shading: false }).set(x, y, BASE);
}
function stems(a, list, ramp = 'stem') {
  const l = a.layer(ramp, { outline: false, shading: false });
  for (const [x0, y0, x1, y1] of list) l.line(x0, y0, x1, y1, SHADE);
}

/** Blumeneimer-Sträuße: v = Sorte. Zeichnet n Stängel mit Köpfen in einen Eimer bei (cx, top). */
function bunch(a, cx, top, v, k) {
  const kinds = [
    { ramp: ['petal_pink', 'petal_red', 'petal_yellow', 'petal_pink'], r: 1.7 },
    { ramp: ['petal_white', 'petal_white', 'petal_yellow', 'petal_pink'], r: 1.9, ctr: 'petal_yellow' },
    { ramp: ['petal_purple', 'petal_purple', 'petal_blue', 'petal_purple'], r: 1.4 },
    { ramp: ['petal_yellow', 'petal_orange', 'petal_yellow', 'petal_orange'], r: 2.1, ctr: 'wood' },
  ];
  const d = kinds[(v + k) % kinds.length];
  const heads = [[-3, 9], [0, 12], [3, 8], [-1, 7], [2, 11]];
  const sl = [];
  heads.forEach(([dx, h], i) => sl.push([cx + Math.round(dx / 2), top + 2, cx + dx, top - h + 3]));
  stems(a, sl);
  const leaf = a.layer('leaf', { outline: false, shading: false });
  for (const [dx, h] of heads.slice(0, 3)) leaf.set(cx + Math.round(dx / 2) + (dx < 0 ? -1 : 1), top - Math.round(h / 3), LIGHT);
  heads.forEach(([dx, h], i) => bloom(a, cx + dx, top - h + 2, d.ramp[i % d.ramp.length], d.r - (i % 2) * 0.3, d.ctr));
}

// --- Möbel und Deko ---------------------------------------------------------------------------
export const BUILD = {
  /** Wandbrett mit Konsolen und Schattenwurf (v: 0 Holz, 1 dunkel, 2 gestrichen). Anker = Mitte, Oberkante-Linie. */
  board(v = 0) {
    const ramp = [C.wood && 'wood', RH_.darkwood, RH_.cream][v % 3];
    const a = new PixelArt(68, 16);
    const br = a.layer(v % 3 === 1 ? 'wood' : RH_.darkwood, { outline: false, shading: false });
    for (const x of [8, 57]) {
      const dir = x < 33 ? 1 : -1;
      br.line(x, 6, x, 12, SHADE).line(x + dir, 6, x + dir, 11, BASE).line(x, 12, x + dir * 5, 6, OUTLINE);
      br.set(x + dir * 2, 9, LIGHT);
    }
    slab(a.layer(ramp), 1, 66, 2, 3);
    const g = a.layer(ramp, { outline: false, shading: false });
    for (let x = 4; x < 64; x += 7) g.set(x + (x % 3), 1, SHADE).set(x + 2, 0, LIGHT);
    const sp = fin(a, 34, 2);
    return under(sp, (px) => ledgeShadow(px, 3, 64, 6, [[1, 0.22], [2, 0.14], [3, 0.07]]));
  },
  wallboard() {
    const a = new PixelArt(68, 16);
    const br = a.layer('wood', { outline: false, shading: false });
    for (const x of [8, 57]) br.line(x, 6, x, 13, SHADE).line(x, 13, x + (x < 30 ? 5 : -5), 6, BASE);
    slab(a.layer('wood'), 1, 66, 2, 3);
    return under(fin(a, 34, 2), (px) => ledgeShadow(px, 3, 64, 6, [[1, 0.2], [2, 0.12]]));
  },
  bookboard() {
    const a = new PixelArt(54, 6);
    slab(a.layer(RH_.darkwood), 1, 52, 2, 3);
    return fin(a, 27, 2);
  },
  /** Theke (Platte bei Zeile 2 = Pflanzen-y), Schubladen, Füllungen, Messingknäufe. Anker = Mitte unten. */
  counter() {
    const a = new PixelArt(64, 33);
    const body = a.layer('wood');
    for (let y = 5; y <= 28; y++) for (let x = 3; x <= 60; x++) body.set(x, y, x === 3 ? LIGHT : x === 60 ? SHADE : BASE);
    const pn = a.layer('wood', { outline: false, shading: false });
    for (let i = 0; i < 5; i++) {
      const x0 = 5 + i * 11.2 | 0;
      // Schublade
      for (let x = x0; x < x0 + 10; x++) { pn.set(x, 6, SHADE); pn.set(x, 10, LIGHT); }
      for (let y = 6; y <= 10; y++) { pn.set(x0, y, SHADE); pn.set(x0 + 9, y, LIGHT); }
      // Tür darunter, eingelassen
      for (let x = x0; x < x0 + 10; x++) { pn.set(x, 13, SHADE); pn.set(x, 25, LIGHT); }
      for (let y = 13; y <= 25; y++) { pn.set(x0, y, SHADE); pn.set(x0 + 9, y, LIGHT); }
      for (let y = 15; y <= 23; y++) for (let x = x0 + 2; x < x0 + 8; x++) if ((x + y) % 5 === 0) pn.set(x, y, SHADE);
    }
    const kn = a.layer(RH_.brass, { outline: false, shading: false });
    for (let i = 0; i < 5; i++) { const x0 = 5 + i * 11.2 | 0; kn.set(x0 + 4, 8, HIGH).set(x0 + 5, 8, BASE).set(x0 + 4, 18, i % 2 ? LIGHT : BASE); }
    // grüne Zierleiste mit Blattmuster
    const band = a.layer('leaf_deep', { outline: false, shading: false });
    for (let x = 4; x <= 59; x++) band.set(x, 11, BASE).set(x, 12, x % 4 === 0 ? LIGHT : SHADE);
    // Sockel
    const kick = a.layer(RH_.darkwood, { outline: false, shading: false });
    for (let x = 4; x <= 59; x++) kick.set(x, 26, BASE).set(x, 27, SHADE).set(x, 28, OUTLINE);
    slab(a.layer(RH_.darkwood), 0, 63, 2, 2);
    const grain = a.layer(RH_.darkwood, { outline: false, shading: false });
    for (const x of [7, 19, 22, 38, 51, 55]) grain.set(x, 1, LIGHT).set(x + 1, 1, LIGHT).set(x + 3, 2, SHADE);
    const sp = fin(a, 32, 28);
    return under(sp, (px) => { ledgeShadow(px, 3, 62, 29, [[0, 0.3], [1, 0.16]]); });
  },
  register() {
    const a = new PixelArt(18, 16);
    a.layer(RH_.brass).rect(2, 9, 14, 5);
    const bd = a.layer('cream');
    bd.rect(4, 5, 10, 4);
    const kk = a.layer('cream', { outline: false, shading: false });
    for (let x = 5; x <= 12; x += 2) { kk.set(x, 6, SHADE); kk.set(x, 8, x % 4 ? SHADE : LIGHT); }
    const d = a.layer('dark');
    d.rect(9, 1, 7, 3);
    a.layer('wa_glow', { outline: false, shading: false, glow: true }).rect(10, 2, 5, 1, LIGHT);
    a.layer('petal_white', { outline: false, shading: false }).rect(4, 1, 2, 4, BASE).set(4, 0, LIGHT).set(5, 0, HIGH);
    const dr = a.layer(RH_.brass, { outline: false, shading: false });
    for (let x = 4; x <= 13; x++) dr.set(x, 11, SHADE);
    dr.set(8, 10, HIGH).set(9, 10, HIGH);
    for (let x = 3; x <= 14; x++) dr.set(x, 9, x < 9 ? LIGHT : BASE);
    return fin(a, 9, 14, { halo: { dx: 3, dy: -12, r: 7, rgb: [120, 240, 210], a: 0.22 } });
  },
  bell() {
    const a = new PixelArt(8, 7);
    a.layer('wood').rect(1, 5, 6, 1);
    const d = a.layer(RH_.brass);
    d.ellipse(4, 4, 2.5, 2);
    d.set(4, 1, HIGH);
    return fin(a, 4, 6);
  },
  /** Kraftpapiertüten: v0 gestapelt (flach), v1 stehende Tüte mit Pflanzenspitze. */
  bags(v) {
    if (v % 2 === 0) {
      const a = new PixelArt(20, 11);
      for (let k = 0; k < 3; k++) a.layer(RH_.kraft).rect(1 + (k === 1 ? 1 : 0), 7 - k * 3, 15 - (k === 2 ? 1 : 0), 3);
      const cr = a.layer(RH_.kraft, { outline: false, shading: false });
      for (let k = 0; k < 3; k++) for (let x = 3; x < 15; x += 4) cr.set(x + (k % 2), 8 - k * 3, HIGH).set(x + (k % 2) + 1, 8 - k * 3, LIGHT);
      const t = a.layer(RH_.kraft, { outline: false, shading: false });
      for (let x = 2; x < 16; x++) t.set(x, 1, HIGH);
      t.set(16, 8, SHADE).set(16, 5, SHADE);
      const lf = a.layer('leaf_deep', { outline: false, shading: false });
      lf.set(6, 1, BASE).set(7, 0, LIGHT).set(7, 1, BASE).set(8, 1, SHADE);
      a.layer('cream', { outline: false, shading: false }).set(12, 1, HIGH).set(13, 1, HIGH).set(14, 1, LIGHT);
      return fin(a, 10, 10);
    }
    const a = new PixelArt(14, 20);
    const lv = a.layer('leaf');
    lv.ellipse(5, 3, 2.2, 2.2).ellipse(8, 5, 2, 1.8).ellipse(3, 6, 1.6, 1.4);
    stems(a, [[6, 6, 6, 9]]);
    a.layer(RH_.kraft).rect(2, 9, 9, 10);
    const t = a.layer(RH_.kraft, { outline: false, shading: false });
    for (let x = 3; x <= 10; x++) t.set(x, 9, HIGH).set(x, 10, LIGHT);
    for (let y = 11; y < 19; y++) t.set(10, y, SHADE);
    const lf = a.layer('leaf_deep', { outline: false, shading: false });
    lf.set(5, 14, BASE).set(6, 13, LIGHT).set(6, 14, BASE).set(7, 14, SHADE).set(6, 15, SHADE);
    const rope = a.layer('cream', { outline: false, shading: false });
    rope.set(4, 8, BASE).set(5, 7, LIGHT).set(6, 7, LIGHT).set(7, 7, LIGHT).set(8, 8, BASE);
    return fin(a, 7, 19);
  },
  scale() {
    const a = new PixelArt(14, 13);
    a.layer(RH_.brass).ellipse(7, 11, 5.2, 1.6);
    a.layer(RH_.brass).rect(6, 5, 2, 6);
    a.layer(RH_.zinc).ellipse(7, 3.4, 5.6, 1.5);
    const d = a.layer('cream');
    d.ellipse(7, 8, 2.1, 2.1);
    a.layer('dark', { outline: false, shading: false }).set(7, 7, BASE).set(8, 8, BASE);
    return fin(a, 7, 12);
  },
  /** Gießstation: Fliesenspiegel, Zink-Becken mit Messinghahn, Gießkanne, Schlauchrolle, Unterschrank. Anker = Mitte unten. */
  sink() {
    const a = new PixelArt(44, 50);
    const t = a.layer('cream', { outline: false, shading: false });
    for (let y = 0; y < 17; y++) for (let x = 2; x < 42; x++) t.set(x, y, y % 5 === 4 || x % 7 === 1 ? SHADE : (x + y) % 11 === 0 ? HIGH : LIGHT);
    for (let x = 2; x < 42; x++) t.set(x, 0, BASE);
    const frame = a.layer('wood', { outline: false, shading: false });
    for (let y = 0; y < 17; y++) frame.set(1, y, OUTLINE).set(42, y, OUTLINE);
    // Hahn
    const pipe = a.layer(RH_.brass, { outline: false, shading: false });
    for (let y = 5; y <= 12; y++) pipe.set(19, y, y % 4 ? BASE : LIGHT).set(20, y, SHADE);
    pipe.set(19, 4, LIGHT).set(20, 4, BASE).set(21, 4, BASE).set(22, 4, BASE).set(23, 4, SHADE).set(23, 5, BASE).set(23, 6, SHADE).set(22, 7, HIGH);
    pipe.set(17, 5, HIGH).set(18, 5, BASE).set(21, 5, HIGH);
    // Platte
    slab(a.layer('wood'), 0, 43, 19, 2);
    // Becken
    a.layer(RH_.zinc).ellipse(22, 19, 10.5, 2.7);
    const w = a.layer('bw_skyblue', { outline: false, shading: false });
    w.rect(14, 18, 16, 2, BASE).rect(16, 17, 11, 1, SHADE);
    w.set(17, 18, HIGH).set(18, 18, HIGH).set(25, 19, LIGHT);
    // Tropfen am Hahn
    a.layer('bw_skyblue', { outline: false, shading: false }).set(23, 8, HIGH);
    // Gießkanne rechts
    const can = a.layer(RH_.zinc);
    can.rect(35, 12, 6, 6);
    a.layer(RH_.zinc, { outline: false, shading: false }).line(34, 16, 31, 11, BASE).line(35, 16, 32, 11, LIGHT).set(30, 10, SHADE).set(31, 10, HIGH)
      .line(36, 10, 40, 10, SHADE).set(36, 11, SHADE).set(40, 11, SHADE).set(38, 14, HIGH).set(37, 13, HIGH);
    // Schlauchrolle links
    const hose = a.layer('leaf', { outline: false, shading: false });
    for (let y = 8; y <= 18; y++) for (let x = 2; x <= 12; x++) {
      const d = Math.hypot(x + 0.5 - 7, (y + 0.5 - 13) * 1.05);
      if (d < 5.6 && d > 2.2) hose.set(x, y, d > 4.6 ? SHADE : d > 3.4 ? BASE : LIGHT);
      else if (d <= 2.2 && d > 1.6) hose.set(x, y, OUTLINE);
    }
    a.layer(RH_.brass, { outline: false, shading: false }).set(12, 12, HIGH).set(12, 13, BASE).set(13, 13, SHADE);
    // Unterschrank: zwei Türen, Griffe, Holzsockel
    const body = a.layer('wood');
    for (let y = 22; y <= 47; y++) for (let x = 2; x <= 41; x++) body.set(x, y, x === 2 ? LIGHT : x === 41 ? SHADE : BASE);
    const d = a.layer('wood', { outline: false, shading: false });
    for (const x0 of [4, 23]) {
      for (let x = x0; x < x0 + 17; x++) { d.set(x, 24, SHADE); d.set(x, 44, LIGHT); }
      for (let y = 24; y <= 44; y++) { d.set(x0, y, SHADE); d.set(x0 + 16, y, LIGHT); }
      for (let y = 27; y < 42; y += 2) for (let x = x0 + 3; x < x0 + 14; x++) if ((x * 3 + y) % 7 === 0) d.set(x, y, SHADE);
    }
    a.layer(RH_.brass, { outline: false, shading: false }).set(19, 33, HIGH).set(20, 33, BASE).set(19, 34, BASE).set(26, 33, HIGH).set(25, 33, BASE).set(25, 34, BASE);
    const k = a.layer(RH_.darkwood, { outline: false, shading: false });
    for (let x = 3; x <= 40; x++) k.set(x, 45, BASE).set(x, 46, SHADE).set(x, 47, OUTLINE);
    const sp = fin(a, 22, 47);
    return under(sp, (px) => ledgeShadow(px, 3, 40, 48, [[0, 0.3], [1, 0.14]]));
  },
  /** Kreideaufsteller (A-Schild); v: 0 OFFEN, 1 NEU, 2 TIPP. */
  chalkA(v) {
    const a = new PixelArt(28, 38);
    const legs = a.layer('wood', { outline: false, shading: false });
    legs.line(5, 26, 2, 36, SHADE).line(6, 26, 3, 36, BASE).line(22, 26, 25, 36, OUTLINE).line(21, 26, 24, 36, SHADE);
    legs.set(2, 37, OUTLINE).set(3, 37, OUTLINE).set(24, 37, OUTLINE).set(25, 37, OUTLINE);
    const fr = a.layer('wood');
    fr.rect(3, 2, 22, 26);
    const bd = a.layer(RH_.chalk, { outline: false, shading: false });
    bd.rect(5, 4, 18, 22, BASE);
    for (let y = 4; y < 26; y++) for (let x = 5; x < 23; x++) if (noise(x, y, 5 + v) > 0.93) bd.set(x, y, LIGHT);
    for (let x = 5; x < 23; x++) bd.set(x, 4, SHADE);
    const ch = a.layer('petal_white', { outline: false, shading: false });
    const gr = a.layer('leaf', { outline: false, shading: false });
    const pk = a.layer('petal_pink', { outline: false, shading: false });
    const yl = a.layer('petal_yellow', { outline: false, shading: false });
    const txt = ['OFFEN', 'NEU', 'TIPP'][v % 3];
    text(ch, 14 - Math.floor(textWidth(txt) / 2) + 1, 6, txt, HIGH);
    if (v % 3 === 0) { // Herz + Blatt + Sonne
      for (const [x, y] of [[8, 14], [10, 14], [7, 15], [8, 15], [9, 15], [10, 15], [11, 15], [8, 16], [9, 16], [10, 16], [9, 17]]) pk.set(x, y, LIGHT);
      for (const [x, y] of [[16, 19], [17, 18], [18, 17], [17, 17], [16, 18], [17, 19], [17, 20], [17, 21]]) gr.set(x, y, LIGHT);
      yl.set(19, 13, HIGH).set(20, 14, LIGHT).set(18, 14, LIGHT).set(19, 15, HIGH).set(19, 14, BASE);
      ch.line(7, 22, 21, 22, SHADE);
    } else if (v % 3 === 1) { // Topf mit Pflanze + Punkte
      for (const [x, y] of [[11, 17], [12, 17], [13, 17], [14, 17], [15, 17], [11, 18], [12, 18], [13, 18], [14, 18], [15, 18], [12, 19], [13, 19], [14, 19]]) ch.set(x, y, BASE);
      for (const [x, y] of [[13, 15], [13, 14], [12, 13], [11, 12], [14, 13], [15, 12], [13, 12], [13, 11], [12, 14], [14, 14]]) gr.set(x, y, LIGHT);
      for (const x of [8, 12, 16, 20]) yl.set(x, 22, BASE);
    } else { // Wasser-Tropfen + Sonne
      for (const [x, y] of [[8, 13], [8, 14], [7, 15], [8, 15], [9, 15], [7, 16], [8, 16], [9, 16], [8, 17]]) ch.set(x, y, LIGHT);
      for (const [x, y] of [[17, 14], [17, 18], [15, 16], [19, 16], [16, 15], [18, 15], [16, 17], [18, 17], [17, 16]]) yl.set(x, y, x === 17 && y === 16 ? HIGH : BASE);
      gr.line(7, 22, 21, 22, SHADE);
    }
    const sp = fin(a, 14, 36);
    return under(sp, (px) => ledgeShadow(px, 3, 26, 37, [[0, 0.26], [1, 0.12]]));
  },
  /** Blumeneimer-Auslage (Zinkeimer mit Sträußen); v 0..3. */
  buckets(v) {
    const a = new PixelArt(34, 34);
    const xs = [9, 17, 26], tops = [20, 23, 21];
    xs.forEach((cx, k) => {
      bunch(a, cx, tops[k] + 2, v, k);
      const b = a.layer(RH_.zinc);
      trap(b, cx, tops[k] + 3, tops[k] + 10, 10, 8);
      const rim = a.layer(RH_.zinc, { outline: false, shading: false });
      for (let x = cx - 5; x <= cx + 4; x++) rim.set(x, tops[k] + 3, HIGH);
      rim.set(cx - 3, tops[k] + 6, LIGHT).set(cx - 3, tops[k] + 7, LIGHT);
    });
    const sp = fin(a, 17, 33);
    return under(sp, (px) => ledgeShadow(px, 4, 31, 33, [[0, 0.3], [-1, 0.2]]));
  },
  /** Parkbank draußen, v0 leer, v1 mit Buch und Tasse. */
  parkbench(v) {
    const a = new PixelArt(40, 22);
    const legs = a.layer(RH_.black, { outline: false, shading: false });
    for (const x of [4, 33]) legs.line(x, 9, x, 20, BASE).line(x + 1, 9, x + 1, 20, SHADE).set(x - 1, 21, OUTLINE).set(x, 21, OUTLINE).set(x + 1, 21, OUTLINE).set(x + 2, 21, OUTLINE);
    legs.line(4, 5, 4, 10, BASE).line(33, 5, 33, 10, BASE);
    const back = a.layer('wood');
    for (let k = 0; k < 3; k++) back.rect(2, 2 + k * 3, 36, 2, BASE);
    const seat = a.layer('wood');
    seat.rect(1, 12, 38, 2, LIGHT).rect(1, 15, 38, 2, BASE);
    a.layer('wood', { outline: false, shading: false }).rect(2, 11, 36, 1, HIGH);
    if (v % 2) {
      a.layer('petal_blue').rect(8, 9, 7, 2);
      a.layer('cream', { outline: false, shading: false }).rect(9, 9, 5, 1, HIGH);
      a.layer('petal_white').rect(27, 8, 3, 3);
      a.layer('soil', { outline: false, shading: false }).set(28, 8, BASE);
    }
    const sp = fin(a, 20, 21);
    return under(sp, (px) => ledgeShadow(px, 2, 38, 22, [[0, 0.28], [1, 0.12]], '20,24,20'));
  },
  /** Regentonne mit Fallrohr und Kanne, Anker = Mitte unten. */
  barrel() {
    const a = new PixelArt(26, 34);
    const pipe = a.layer(RH_.zinc, { outline: false, shading: false });
    for (let y = 0; y < 14; y++) pipe.set(20, y, SHADE).set(21, y, BASE).set(22, y, y % 5 === 0 ? HIGH : LIGHT);
    pipe.set(18, 13, SHADE).set(19, 13, BASE).set(19, 14, BASE).set(20, 14, SHADE);
    const bar = a.layer('wood');
    trap(bar, 12, 14, 31, 18, 17);
    const st = a.layer('wood', { outline: false, shading: false });
    for (let y = 15; y < 31; y++) for (let x = 4; x < 21; x++) if ((x - 4) % 4 === 3) st.set(x, y, SHADE); else if ((x - 4) % 4 === 0) st.set(x, y, LIGHT);
    const hp = a.layer(RH_.zinc, { outline: false, shading: false });
    for (const y of [17, 28]) for (let x = 3; x < 22; x++) hp.set(x, y, x < 8 ? LIGHT : x > 18 ? SHADE : BASE).set(x, y + 1, SHADE);
    a.layer(RH_.zinc).ellipse(12, 14.5, 8.8, 1.7);
    a.layer('bw_skyblue', { outline: false, shading: false }).rect(7, 14, 10, 1, SHADE).set(9, 14, HIGH).set(10, 14, LIGHT);
    const sp = fin(a, 12, 32);
    return under(sp, (px) => ledgeShadow(px, 3, 23, 33, [[0, 0.28], [-0 + 1, 0.12]], '20,24,20'));
  },
  /** Fahrrad mit Blumenkorb (Anker = Mitte unten). */
  bike() {
    const a = new PixelArt(34, 22);
    const ring = (cx, cy) => {
      const w = a.layer(RH_.black, { outline: false, shading: false });
      for (let y = cy - 7; y <= cy + 7; y++) for (let x = cx - 7; x <= cx + 7; x++) {
        const d = Math.hypot(x - cx, y - cy);
        if (d > 5.1 && d < 6.6) w.set(x, y, x < cx && y < cy ? LIGHT : BASE);
        else if (d <= 5.1 && d > 4.4) w.set(x, y, SHADE);
      }
      const sp = a.layer(RH_.zinc, { outline: false, shading: false });
      for (let k = 0; k < 4; k++) { const an = (k * Math.PI) / 4; sp.line(Math.round(cx - Math.cos(an) * 4.5), Math.round(cy - Math.sin(an) * 4.5), Math.round(cx + Math.cos(an) * 4.5), Math.round(cy + Math.sin(an) * 4.5), SHADE); }
      a.layer(RH_.brass, { outline: false, shading: false }).set(cx, cy, HIGH);
    };
    ring(7, 14); ring(26, 14);
    const fr = a.layer('petal_red', { outline: false, shading: false });
    fr.line(7, 14, 13, 6, BASE).line(13, 6, 22, 6, LIGHT).line(22, 6, 26, 14, BASE).line(13, 6, 16, 14, SHADE).line(16, 14, 7, 14, BASE).line(16, 14, 22, 6, SHADE);
    fr.line(22, 6, 24, 2, BASE).line(23, 2, 27, 2, SHADE).set(14, 4, OUTLINE);
    a.layer(RH_.black, { outline: false, shading: false }).line(11, 4, 15, 4, BASE).line(13, 5, 13, 6, BASE);
    // Korb vorn mit Blumen
    stems(a, [[28, 5, 28, 1], [30, 5, 31, 0], [32, 6, 33, 2], [29, 5, 29, 2]]);
    a.layer(RH_.wicker).rect(27, 6, 7, 4);
    const w = a.layer(RH_.wicker, { outline: false, shading: false });
    w.set(28, 7, SHADE).set(30, 7, SHADE).set(32, 7, SHADE).set(29, 8, LIGHT).set(31, 8, LIGHT);
    bloom(a, 28, 1, 'petal_pink', 1.3);
    bloom(a, 31, 0, 'petal_yellow', 1.3);
    bloom(a, 33, 2, 'petal_white', 1.3);
    bloom(a, 29, 3, 'petal_purple', 1.2);
    const sp = fin(a, 16, 20);
    return under(sp, (px) => ledgeShadow(px, 4, 31, 21, [[0, 0.25]], '20,24,20'));
  },
  /** Straßenlaterne mit hängendem Blumenkorb (leuchtet), Anker = Fuß Mitte. */
  streetlamp() {
    const a = new PixelArt(26, 58);
    const pole = a.layer(RH_.black);
    pole.rect(4, 12, 2, 41);
    pole.rect(2, 52, 6, 4);
    pole.rect(3, 50, 4, 2);
    const head = a.layer(RH_.black);
    head.rect(1, 3, 8, 2);
    head.rect(2, 10, 6, 1);
    head.set(4, 1).set(5, 1).set(4, 2).set(5, 2);
    const g = a.layer('lamp', { outline: false, shading: false, glow: true });
    g.rect(2, 5, 6, 5, BASE);
    g.rect(3, 5, 2, 3, HIGH);
    const fr = a.layer(RH_.black, { outline: false, shading: false });
    for (let y = 5; y <= 9; y++) fr.set(1, y, LIGHT).set(8, y, LIGHT).set(5, y, BASE);
    // Arm mit Haken und Blumenkorb
    const arm = a.layer(RH_.black, { outline: false, shading: false });
    arm.line(5, 19, 16, 19, BASE).line(5, 20, 16, 20, SHADE).line(5, 24, 12, 19, SHADE).set(16, 20, BASE).set(16, 21, BASE);
    const ch = a.layer(RH_.black, { outline: false, shading: false });
    ch.line(16, 21, 13, 25, BASE).line(16, 21, 19, 25, BASE);
    stems(a, [[14, 26, 12, 30], [17, 26, 18, 30], [16, 26, 16, 31], [19, 26, 21, 29]]);
    a.layer('leaf').ellipse(11, 29, 1.8, 1.6).ellipse(18, 30, 1.8, 1.6).ellipse(21, 28, 1.5, 1.4).ellipse(16, 31, 1.6, 1.6);
    a.layer(RH_.wicker).rect(12, 25, 8, 3);
    a.layer(RH_.wicker, { outline: false, shading: false }).set(13, 26, SHADE).set(15, 26, SHADE).set(17, 26, SHADE).set(14, 27, LIGHT).set(16, 27, LIGHT);
    bloom(a, 13, 24, 'petal_pink', 1.4);
    bloom(a, 16, 23, 'petal_white', 1.4);
    bloom(a, 19, 24, 'petal_pink', 1.3);
    bloom(a, 15, 22, 'petal_purple', 1.1);
    return fin(a, 5, 55, { halo: { dx: 0, dy: -46, r: 34, rgb: [255, 200, 120], a: 0.34 } });
  },
  /** Bodenkissen mit Korbrand (Katzenbett); v Farbe. Anker = Mitte unten. */
  catbed(v) {
    const a = new PixelArt(30, 13);
    a.layer(RH_.wicker).ellipse(15, 8.2, 12.6, 4.4);
    const w = a.layer(RH_.wicker, { outline: false, shading: false });
    for (let x = 4; x < 27; x++) for (const y of [9, 11]) if ((x + y) % 3 === 0) w.set(x, y, SHADE); else if ((x + y) % 3 === 1) w.set(x, y, LIGHT);
    a.layer([RH_.rose, RH_.sage, RH_.ochre][v % 3]).ellipse(15, 6.4, 9.6, 2.9);
    const c = a.layer([RH_.rose, RH_.sage, RH_.ochre][v % 3], { outline: false, shading: false });
    for (let x = 8; x < 23; x += 3) c.set(x, 6, SHADE);
    c.set(11, 5, HIGH).set(12, 5, HIGH);
    const sp = fin(a, 15, 12);
    return under(sp, (px) => ledgeShadow(px, 4, 27, 13, [[0, 0.28]]));
  },
  pouf(v) {
    const ramp = [RH_.rose, RH_.teal, RH_.ochre][v % 3];
    const a = new PixelArt(18, 12);
    a.layer(ramp).ellipse(9, 6, 7.6, 4.6);
    const s = a.layer(ramp, { outline: false, shading: false });
    s.line(9, 2, 9, 10, SHADE).line(4, 4, 6, 9, SHADE).line(14, 4, 12, 9, SHADE).set(8, 3, HIGH).set(7, 4, HIGH).set(9, 6, LIGHT);
    return fin(a, 9, 10);
  },
  bucket() {
    const a = new PixelArt(14, 15);
    a.layer(RH_.zinc, { outline: false, shading: false }).set(2, 3, SHADE).set(1, 4, SHADE).set(1, 5, SHADE).set(11, 3, SHADE).set(12, 4, SHADE).set(12, 5, SHADE).line(2, 2, 11, 2, SHADE).line(3, 1, 10, 1, SHADE);
    trap(a.layer(RH_.zinc), 7, 5, 13, 11, 8);
    a.layer(RH_.zinc, { outline: false, shading: false }).line(3, 5, 10, 5, HIGH).line(4, 8, 4, 11, LIGHT).line(3, 7, 10, 7, SHADE);
    a.layer('bw_skyblue', { outline: false, shading: false }).set(5, 5, LIGHT).set(6, 5, BASE);
    return fin(a, 7, 14);
  },
  barrow() {
    const a = new PixelArt(34, 21);
    const hd = a.layer('wood', { outline: false, shading: false });
    hd.line(0, 8, 9, 10, LIGHT).line(0, 9, 9, 11, SHADE).line(24, 11, 31, 8, BASE);
    const leg = a.layer('wood', { outline: false, shading: false });
    leg.line(8, 12, 6, 19, SHADE).line(9, 12, 7, 19, OUTLINE).set(5, 19, OUTLINE).set(6, 19, OUTLINE).set(7, 19, OUTLINE);
    // Töpfe in der Wanne
    for (const [cx, w, top] of [[13, 7, 2], [19, 8, 0], [25, 6, 4]]) trap(a.layer('terracotta'), cx, top, top + 6, w, w - 2);
    const tray = a.layer(RH_.zinc);
    trap(tray, 19, 7, 14, 22, 15);
    a.layer(RH_.zinc, { outline: false, shading: false }).line(9, 7, 28, 7, HIGH).line(10, 8, 27, 8, LIGHT).line(11, 13, 24, 13, SHADE);
    const wh = a.layer(RH_.black);
    wh.ellipse(26, 16, 3.4, 3.4);
    a.layer(RH_.zinc, { outline: false, shading: false }).set(26, 16, HIGH).set(26, 15, LIGHT);
    return fin(a, 17, 19);
  },
  stepl() {
    const a = new PixelArt(22, 30);
    const r = a.layer('wood', { outline: false, shading: false });
    r.line(5, 4, 2, 28, LIGHT).line(6, 4, 3, 28, BASE).line(16, 4, 19, 28, SHADE).line(17, 4, 20, 28, OUTLINE);
    for (const [y, x0, x1] of [[9, 5, 17], [15, 4, 18], [21, 3, 19]]) slab(a.layer('wood'), x0, x1, y, 2);
    a.layer(RH_.brass, { outline: false, shading: false }).set(8, 9, HIGH).set(14, 9, HIGH);
    return fin(a, 11, 28);
  },
  /** Katze (Bildfolge); v Fell, f Bild 0..3: schläft eingerollt (Atmen, Schwanzspitze, Ohr). */
  catsleep(v, p) {
    const f = p?.f ?? 0;
    const ramp = [RH_.tabby, RH_.grey, RH_.black, RH_.cream][v % 4];
    const a = new PixelArt(22, 11);
    const br = f === 1 ? 0.5 : 0;
    a.layer(ramp).ellipse(11, 6.6 - br * 0.5, 7.6, 3.4 + br);
    const st = a.layer(ramp, { outline: false, shading: false });
    for (const [x, y] of [[9, 4], [11, 3], [13, 4], [15, 5]]) st.set(x, y, v % 4 === 3 ? BASE : SHADE);
    st.set(10, 4 - (f === 1 ? 1 : 0), LIGHT).set(12, 4 - (f === 1 ? 1 : 0), LIGHT);
    const hd = a.layer(ramp);
    hd.ellipse(5, 7, 3, 2.5);
    hd.set(3, 3, BASE).set(3, 4, BASE).set(7, 3, BASE).set(7, 4, BASE);
    if (f === 3) hd.set(7, 2, BASE);
    a.layer('petal_pink', { outline: false, shading: false }).set(3, 4, LIGHT).set(7, 4, LIGHT);
    const face = a.layer(RH_.black, { outline: false, shading: false });
    face.set(4, 7, BASE).set(5, 7, BASE).set(6, 7, BASE);
    a.layer('petal_pink', { outline: false, shading: false }).set(5, 8, LIGHT);
    const tail = a.layer(ramp);
    tail.line(8, 9, 15, 9, LIGHT);
    tail.line(15, 9, 18, 8 - (f === 2 ? 2 : 0), BASE);
    if (f === 2) tail.set(18, 5, BASE);
    return fin(a, 11, 10);
  },
  /** Spatz (Bildfolge): f 0 sitzt, 1 pickt, 2 schaut. */
  sparrow(v, p) {
    const f = p?.f ?? 0;
    const a = new PixelArt(11, 9);
    const hy = f === 1 ? 4 : 2;
    a.layer(RH_.tabby).ellipse(5.5, 5.5, 3.6, 2.6);
    a.layer(RH_.tabby).ellipse(f === 1 ? 8.5 : 8, hy + 1, 1.8, 1.7);
    const w = a.layer(RH_.grey, { outline: false, shading: false });
    w.set(4, 5, SHADE).set(5, 5, BASE).set(3, 6, SHADE).set(4, 6, BASE).set(1, 7, OUTLINE).set(2, 7, SHADE);
    a.layer('cream', { outline: false, shading: false }).set(6, 7, LIGHT).set(7, 6, LIGHT);
    a.layer('petal_yellow', { outline: false, shading: false }).set(f === 1 ? 10 : 10, hy + 1, BASE);
    a.layer(RH_.black, { outline: false, shading: false }).set(f === 1 ? 8 : 8, hy, BASE);
    a.layer(RH_.black, { outline: false, shading: false }).set(5, 8, OUTLINE).set(6, 8, OUTLINE);
    return fin(a, 5, 8);
  },

  // --- Deko-Gruppen für Regalbretter, Fensterbänke, Theke (je ≤ 18 px breit) ------------------------
  /** v: 0 Stecklinge in Gläsern, 1 Bücher + Kerze, 2 Topftrio mit Schildchen, 3 Samenkiste, 4 Teekanne + Tasse,
   *  5 Laterne + Buch, 6 Kelle + Handschuhe + Garn, 7 Keramikvogel + Buch. Anker = Mitte unten. */
  grp(v) {
    v %= 8;
    if (v === 0) {
      const a = new PixelArt(20, 15);
      const jars = [[1, 6, 5, 8, 4], [7, 4, 6, 10, 5], [14, 7, 4, 7, 3]];
      jars.forEach(([x, y, w, h, wl], i) => {
        stems(a, [[x + Math.floor(w / 2), y + 1, x + Math.floor(w / 2) + (i - 1), y - 4 - i]]);
        a.layer('leaf').ellipse(x + Math.floor(w / 2) + (i - 1), y - 4 - i, 1.9, 1.6);
        if (i === 1) a.layer('leaf').ellipse(x + 1, y - 1, 1.5, 1.2);
        a.layer('bw_skyblue', { shading: false }).rect(x, y + 1, w, h - 1, LIGHT);
        const water = a.layer('bw_skyblue', { outline: false, shading: false });
        water.rect(x + 1, y + h - wl, w - 2, wl - 1, BASE);
        water.set(x + 1, y + h - wl, HIGH);
        a.layer('cream', { outline: false, shading: false }).set(x + 2, y + h - 3, HIGH).set(x + 3, y + h - 2, LIGHT).set(x + 1, y + h - 2, LIGHT);
      });
      return fin(a, 10, 14);
    }
    if (v === 1) {
      const a = new PixelArt(18, 16);
      const cols = [['petal_red', 12], ['leaf_deep', 11], ['petal_blue', 10]];
      cols.forEach(([r, w], k) => {
        a.layer(r).rect(1 + (k === 1 ? 2 : 0), 11 - k * 3, w, 3);
        a.layer('cream', { outline: false, shading: false }).set(w + (k === 1 ? 2 : 0), 12 - k * 3, LIGHT).set(w + (k === 1 ? 2 : 0), 11 - k * 3 + 1, BASE);
        a.layer(r, { outline: false, shading: false }).set(4, 11 - k * 3, HIGH);
      });
      a.layer('cream').rect(6, 0 + 1, 3, 3);
      a.layer('lamp', { outline: false, shading: false, glow: true }).set(7, 0, LIGHT);
      a.layer(RH_.brass, { outline: false, shading: false }).set(6, 4, SHADE).set(8, 4, SHADE);
      const sp = fin(a, 9, 14, { halo: { dx: -2, dy: -13, r: 11, rgb: [255, 196, 110], a: 0.3 } });
      return sp;
    }
    if (v === 2) {
      const a = new PixelArt(20, 13);
      trap(a.layer('terracotta'), 5, 5, 11, 7, 5);
      a.layer('terracotta').rect(1, 3, 9, 2);
      trap(a.layer('terracotta'), 12, 3, 11, 9, 6);
      a.layer('terracotta').rect(7, 1, 11, 2);
      trap(a.layer('terracotta'), 18, 7, 11, 5, 4);
      a.layer('soil', { outline: false, shading: false }).rect(2, 3, 7, 1, SHADE).rect(8, 1, 9, 1, SHADE);
      a.layer('wood', { outline: false, shading: false }).line(14, 0, 14, 5, BASE);
      a.layer('cream').rect(13, -0 + 0, 3, 2);
      return fin(a, 10, 12);
    }
    if (v === 3) {
      const a = new PixelArt(16, 14);
      const cols = ['petal_red', 'petal_yellow', 'leaf', 'petal_blue', 'petal_pink'];
      cols.forEach((c, i) => {
        a.layer(c).rect(2 + i * 2.2 | 0, 1 + (i % 2), 3, 6);
        a.layer('cream', { outline: false, shading: false }).set((3 + i * 2.2) | 0, 3 + (i % 2), HIGH);
      });
      a.layer('wood').rect(1, 7, 13, 6);
      const f = a.layer('wood', { outline: false, shading: false });
      for (let x = 2; x < 14; x++) f.set(x, 7, HIGH).set(x, 12, SHADE);
      a.layer('cream', { outline: false, shading: false }).rect(5, 9, 6, 2, LIGHT).set(7, 10, SHADE);
      return fin(a, 8, 13);
    }
    if (v === 4) {
      const a = new PixelArt(18, 12);
      const tp = a.layer('petal_white');
      tp.ellipse(6, 7, 4, 3).rect(4, 3, 5, 1);
      a.layer('petal_white').set(6, 1, BASE).set(6, 2, BASE);
      a.layer('petal_blue', { outline: false, shading: false }).set(4, 6, BASE).set(5, 6, LIGHT).set(8, 5, SHADE);
      a.layer('petal_white', { outline: false, shading: false }).line(10, 6, 11, 4, LIGHT).line(2, 6, 0, 4, SHADE).set(11, 3, HIGH);
      a.layer('petal_white').rect(12, 6, 4, 4);
      a.layer('petal_blue', { outline: false, shading: false }).set(13, 7, BASE).set(14, 7, SHADE);
      a.layer('soil', { outline: false, shading: false }).set(13, 6, BASE).set(14, 6, LIGHT);
      a.layer('petal_white', { outline: false, shading: false }).set(17, 7, SHADE).set(17, 8, SHADE);
      const st = a.layer('petal_white', { outline: false, shading: false });
      st.set(13, 4, HIGH).set(14, 3, LIGHT).set(13, 2, HIGH);
      return fin(a, 9, 10);
    }
    if (v === 5) {
      const a = new PixelArt(16, 17);
      a.layer(RH_.cream).rect(1, 12, 12, 3);
      a.layer('petal_blue', { outline: false, shading: false }).rect(2, 12, 10, 1, LIGHT);
      a.layer(RH_.black, { outline: false, shading: false }).set(5, 0, BASE).set(6, 0, BASE).set(5, 1, BASE).set(6, 1, BASE);
      const f = a.layer(RH_.black);
      f.rect(3, 4, 6, 8, HIGH);
      f.rect(4, 2, 4, 2, LIGHT);
      const g = a.layer('lamp', { outline: false, shading: false, glow: true });
      g.rect(4, 5, 4, 5, BASE).rect(5, 5, 2, 3, HIGH);
      const fr = a.layer(RH_.black, { outline: false, shading: false });
      for (let y = 5; y <= 10; y++) fr.set(3, y, LIGHT).set(8, y, LIGHT);
      return fin(a, 7, 14, { halo: { dx: 0, dy: -8, r: 16, rgb: [255, 200, 120], a: 0.32 } });
    }
    if (v === 6) {
      const a = new PixelArt(20, 10);
      a.layer('petal_yellow').rect(1, 3, 5, 5).rect(0, 1, 1, 3).rect(2, 0, 1, 3).rect(4, 0, 1, 3);
      a.layer('gh_pumpkin_beige').ellipse(10.5, 5.5, 3.5, 3);
      a.layer('gh_pumpkin_beige', { outline: false, shading: false }).set(10, 4, SHADE).set(11, 6, SHADE).set(9, 6, SHADE).line(13, 7, 15, 9, BASE);
      a.layer('wood', { outline: false, shading: false }).line(15, 2, 18, 7, LIGHT).line(16, 2, 19, 7, SHADE);
      a.layer(RH_.slate).rect(14, 1, 3, 2);
      return fin(a, 10, 9);
    }
    const a = new PixelArt(16, 14);
    a.layer(RH_.cream).rect(1, 10, 13, 3);
    a.layer('petal_blue', { outline: false, shading: false }).rect(2, 10, 11, 1, LIGHT);
    const bd = a.layer('petal_blue');
    bd.ellipse(6, 7, 2.8, 2.4);
    bd.set(3, 4, BASE).set(4, 5, BASE);
    bd.ellipse(9, 4.5, 1.6, 1.4);
    bd.set(11, 4, BASE);
    a.layer('petal_yellow', { outline: false, shading: false }).set(11, 4, BASE).set(9, 4, OUTLINE);
    a.layer('petal_blue', { outline: false, shading: false }).line(2, 9, 0, 11, SHADE).set(5, 6, LIGHT).set(6, 6, HIGH);
    a.layer('petal_white', { outline: false, shading: false }).set(7, 8, HIGH).set(6, 8, LIGHT);
    return fin(a, 8, 12);
  },

  /** Wanddeko für Zimmer-Hintergründe (Anker = oben Mitte): 0 Makramee, 1 Trockenblumen, 2 Kranz, 3 Stickrahmen, 4 Wimpelkette. */
  wall(v) {
    v %= 5;
    if (v === 0) {
      const a = new PixelArt(22, 34);
      a.layer('wood', { outline: false, shading: false }).line(1, 2, 20, 2, BASE).line(1, 1, 20, 1, LIGHT).set(0, 2, SHADE).set(21, 2, SHADE);
      const r = a.layer('cream', { outline: false, shading: false });
      for (let x = 2; x < 20; x += 2) {
        const len = 8 + ((x * 7) % 5) * 3;
        r.line(x, 3, x, 3 + len, x % 4 ? LIGHT : BASE);
        r.set(x, 3 + len + 1, HIGH);
      }
      // Rautenmuster
      for (let k = 0; k < 4; k++) for (const [x, y] of [[4 + k * 3, 7 + (k % 2) * 3], [5 + k * 3, 8 + (k % 2) * 3], [3 + k * 3, 8 + (k % 2) * 3], [4 + k * 3, 9 + (k % 2) * 3]]) if (x > 2 && x < 19) r.set(x, y, SHADE);
      a.layer('wood', { outline: false, shading: false }).set(4, 14, BASE);
      for (let x = 3; x < 19; x += 3) a.layer('leaf', { outline: false, shading: false }).set(x, 20 + (x % 2), BASE);
      return fin(a, 11, 0);
    }
    if (v === 1) {
      const a = new PixelArt(20, 20);
      a.layer('wood', { outline: false, shading: false }).line(2, 1, 17, 1, SHADE);
      const cols = ['petal_pink', 'petal_yellow', 'petal_purple', 'petal_orange'];
      for (let k = 0; k < 4; k++) {
        const x = 3 + k * 4;
        a.layer('stem', { outline: false, shading: false }).line(x, 2, x + (k % 2 ? 1 : -1), 10, SHADE);
        a.layer('cream', { outline: false, shading: false }).set(x, 2, HIGH).set(x, 3, LIGHT);
        const c = a.layer(cols[k], { outline: false, shading: false });
        c.ellipse(x + (k % 2 ? 1 : -1), 12, 1.8, 2.3, BASE);
        c.set(x + (k % 2 ? 1 : -1), 11, HIGH);
      }
      return fin(a, 10, 0);
    }
    if (v === 2) {
      const a = new PixelArt(20, 20);
      const w = a.layer('leaf_sage', { outline: false, shading: false });
      for (let y = 0; y < 20; y++) for (let x = 0; x < 20; x++) {
        const d = Math.hypot(x + 0.5 - 10, y + 0.5 - 10);
        if (d > 5.6 && d < 9) w.set(x, y, noise(x, y, 4) > 0.55 ? LIGHT : noise(x, y, 6) > 0.5 ? BASE : SHADE);
      }
      a.layer('petal_white', { outline: false, shading: false }).set(5, 5, HIGH).set(14, 6, HIGH).set(15, 14, LIGHT).set(6, 15, HIGH);
      a.layer('petal_pink', { outline: false, shading: false }).set(10, 17, BASE).set(11, 17, LIGHT).set(9, 17, SHADE);
      a.layer('cream', { outline: false, shading: false }).set(10, 1, LIGHT);
      return fin(a, 10, 0);
    }
    if (v === 3) {
      const a = new PixelArt(16, 18);
      const hp = a.layer('wood');
      hp.ellipse(8, 9, 7, 7);
      const c = a.layer(RH_.linen, { outline: false, shading: false });
      c.ellipse(8, 9, 5.6, 5.6, LIGHT);
      stems(a, [[8, 13, 8, 8]]);
      const l = a.layer('leaf', { outline: false, shading: false });
      for (const [x, y] of [[7, 8], [9, 7], [6, 10], [10, 9], [8, 6]]) l.set(x, y, BASE).set(x + 1, y, LIGHT);
      a.layer('terracotta', { outline: false, shading: false }).rect(6, 13, 5, 2, BASE).set(6, 13, LIGHT);
      a.layer('wood', { outline: false, shading: false }).set(8, 0, LIGHT).set(8, 1, BASE);
      return fin(a, 8, 0);
    }
    const a = new PixelArt(36, 12);
    a.layer(RH_.cream, { outline: false, shading: false }).line(0, 1, 35, 1, SHADE);
    const cols = ['petal_red', 'petal_yellow', 'leaf', 'petal_blue', 'petal_pink', 'petal_orange'];
    for (let k = 0; k < 6; k++) {
      const x = 1 + k * 6, c = a.layer(cols[k], { outline: false, shading: false });
      for (let j = 0; j < 5; j++) for (let i = 0; i < 5 - j * 1.1; i++) c.set(x + i + Math.floor(j / 2), 2 + j + Math.round(Math.sin(k) * 0), j === 0 ? LIGHT : i === 0 ? LIGHT : BASE);
    }
    return fin(a, 18, 0);
  },

  /** Garderobe: Haken-Ständer mit Hut, Tasche und Schürze (Anker = Fuß Mitte). */
  coatrack() {
    const a = new PixelArt(22, 46);
    const p = a.layer('wood', { outline: false, shading: false });
    for (let y = 4; y < 43; y++) p.set(10, y, LIGHT).set(11, y, SHADE);
    p.set(10, 3, HIGH).set(11, 3, LIGHT);
    for (const [x0, x1, y] of [[3, 10, 7], [11, 18, 7], [4, 10, 14], [11, 17, 14]]) { p.line(x0, y + 3, x1, y, BASE); }
    const foot = a.layer('wood');
    foot.ellipse(10.5, 43.5, 5.5, 1.6);
    foot.line(5, 44, 4, 45, SHADE);
    // Schürze
    const ap = a.layer('leaf_deep');
    ap.rect(3, 12, 6, 12);
    a.layer('cream', { outline: false, shading: false }).rect(4, 16, 4, 4, LIGHT).set(5, 17, SHADE);
    // Strohhut
    const hat = a.layer(RH_.wicker);
    hat.ellipse(15, 15, 5, 1.4);
    hat.ellipse(15, 13, 2.6, 2);
    a.layer('petal_red', { outline: false, shading: false }).rect(13, 14, 5, 1, BASE);
    // Stofftasche
    const bg = a.layer(RH_.linen);
    bg.rect(13, 20, 6, 8);
    a.layer(RH_.linen, { outline: false, shading: false }).line(14, 20, 15, 16, SHADE).line(17, 20, 16, 16, SHADE);
    a.layer('leaf_deep', { outline: false, shading: false }).set(15, 24, BASE).set(16, 23, LIGHT).set(16, 24, BASE).set(17, 24, SHADE);
    return fin(a, 10, 44);
  },
  boots() {
    const a = new PixelArt(22, 18);
    for (const [x0, flip] of [[1, 0], [11, 1]]) {
      const b = a.layer('petal_yellow');
      b.rect(x0 + 1, 3, 5, 10);
      b.rect(x0 + (flip ? -1 : 1), 11, 8, 3);
      a.layer('petal_yellow', { outline: false, shading: false }).set(x0 + 2, 4, HIGH).set(x0 + 2, 5, HIGH).set(x0 + 2, 6, LIGHT);
      a.layer('soil', { outline: false, shading: false }).rect(x0 + 1, 3, 5, 1, SHADE);
    }
    stems(a, [[4, 3, 3, 0], [7, 3, 8, 1], [14, 3, 15, 0], [16, 3, 18, 2]]);
    const l = a.layer('leaf');
    l.ellipse(3, 0.5, 1.7, 1.2).ellipse(8, 1, 1.7, 1.2).ellipse(15, 0.5, 1.7, 1.2).ellipse(18, 2, 1.6, 1.2);
    return fin(a, 11, 16);
  },
  umbrella() {
    const a = new PixelArt(14, 26);
    a.layer(RH_.black, { outline: false, shading: false }).line(5, 1, 7, 20, BASE).line(8, 3, 6, 20, SHADE);
    a.layer('petal_blue').ellipse(5, 3, 3.5, 2.4);
    a.layer('petal_blue', { outline: false, shading: false }).set(3, 2, LIGHT).set(4, 2, HIGH).set(7, 3, SHADE);
    a.layer('wood', { outline: false, shading: false }).line(9, 2, 9, 7, LIGHT).set(10, 1, LIGHT).set(11, 1, BASE);
    const pot = a.layer(RH_.zinc);
    trap(pot, 7, 17, 24, 10, 8);
    a.layer(RH_.zinc, { outline: false, shading: false }).line(3, 17, 10, 17, HIGH).line(4, 19, 4, 23, LIGHT);
    return fin(a, 7, 24);
  },
  soilbin() {
    const a = new PixelArt(28, 18);
    const s = a.layer('soil');
    s.ellipse(14, 4, 9.5, 2.2);
    const soil = a.layer('soil', { outline: false, shading: false });
    for (let x = 6; x < 23; x++) soil.set(x, 3, noise(x, 3, 3) > 0.5 ? LIGHT : BASE).set(x, 4, noise(x, 4, 9) > 0.6 ? HIGH : SHADE);
    const box = a.layer('wood');
    for (let y = 5; y <= 15; y++) for (let x = 2; x <= 25; x++) box.set(x, y, x === 2 ? LIGHT : x === 25 ? SHADE : BASE);
    const pl = a.layer('wood', { outline: false, shading: false });
    for (const y of [8, 11, 14]) for (let x = 3; x < 25; x++) pl.set(x, y, SHADE);
    for (let x = 3; x < 25; x++) pl.set(x, 5, HIGH);
    a.layer(RH_.zinc, { outline: false, shading: false }).rect(18, 1, 2, 3, BASE).set(19, 0, HIGH).line(18, 4, 22, 5, SHADE);
    return fin(a, 14, 16);
  },
  pstand(v) {
    // Pflanzenständer (Hocker mit Spreizbeinen), Platte 16 px über dem Boden
    const a = new PixelArt(18, 20);
    const legs = a.layer(v ? 'wood' : RH_.darkwood, { outline: false, shading: false });
    legs.line(4, 5, 2, 19, SHADE).line(13, 5, 15, 19, OUTLINE).line(8, 6, 8, 18, BASE).line(3, 14, 14, 14, SHADE);
    legs.set(2, 19, OUTLINE).set(15, 19, OUTLINE);
    slab(a.layer(v ? 'wood' : RH_.darkwood), 2, 15, 3, 2);
    return fin(a, 8, 19);
  },
  hanger(v, p) {
    // Makramee-Schnüre von der Decke bis knapp über den Topfrand
    const len = Math.max(6, p.len || 20);
    const a = new PixelArt(22, len + 2);
    const c = a.layer('gh_pumpkin_beige', { outline: false, shading: false });
    for (let y = 0; y <= len; y++) {
      const t = y / len;
      c.set(11, Math.min(y, 3), LIGHT);
      if (y > 3) {
        c.set(Math.round(11 - t * 8), y, y % 3 ? LIGHT : SHADE);
        c.set(Math.round(11 + t * 8), y, y % 3 ? BASE : SHADE);
      }
    }
    c.rect(10, 3, 3, 2, SHADE);
    for (let x = 4; x <= 18; x += 2) c.set(x, len - 2, HIGH);
    return fin(a, 11, 0);
  },
  armchair(v) {
    const a = new PixelArt(30, 26);
    const ramp = [RH_.sage, RH_.rose, RH_.ochre][v % 3];
    const back = a.layer(ramp);
    back.rect(5, 1, 20, 13);
    back.ellipse(15, 2, 10, 2.5);
    const tuft = a.layer(ramp, { outline: false, shading: false });
    for (const x of [9, 15, 21]) tuft.set(x, 6, SHADE).set(x, 10, SHADE);
    const seat = a.layer(ramp);
    seat.rect(6, 13, 18, 5, LIGHT);
    seat.rect(6, 18, 18, 4, SHADE);
    for (let x = 6; x < 24; x++) seat.set(x, 13, HIGH);
    const arms = a.layer(ramp);
    arms.rect(1, 10, 6, 12);
    arms.rect(23, 10, 6, 12);
    arms.ellipse(4, 10, 3, 1.5).ellipse(26, 10, 3, 1.5);
    const legs = a.layer('wood', { outline: false, shading: false });
    for (const x of [3, 4, 25, 26]) legs.set(x, 23, x % 2 ? SHADE : OUTLINE).set(x, 24, OUTLINE);
    // Decke über der Lehne
    const bl = a.layer('petal_red', { outline: false, shading: false });
    for (let y = 1; y <= 9; y++) bl.set(22, y, y % 2 ? BASE : LIGHT).set(23, y, SHADE);
    for (let x = 18; x <= 23; x++) bl.set(x, 1, LIGHT);
    return fin(a, 15, 24);
  },
  lamp() {
    // Stehlampe mit Stoffschirm (leuchtet), Anker = Fuß
    const a = new PixelArt(16, 66);
    const pole = a.layer(RH_.brass, { outline: false, shading: false });
    for (let y = 12; y <= 62; y++) pole.set(8, y, y % 9 === 0 ? HIGH : BASE);
    const foot = a.layer(RH_.brass);
    foot.ellipse(8, 63, 4.5, 1.5);
    const shade = a.layer('cream');
    trap(shade, 8, 2, 11, 8, 13);
    const sg = a.layer('lamp', { outline: false, shading: false, glow: true });
    for (let x = 4; x <= 12; x++) sg.set(x, 12, BASE);
    sg.rect(6, 4, 5, 6, LIGHT);
    const fringe = a.layer('cream', { outline: false, shading: false });
    for (let x = 2; x <= 14; x += 2) fringe.set(x, 12, SHADE);
    return fin(a, 8, 64, { halo: { dx: 0, dy: -56, r: 34, rgb: [255, 196, 120] } });
  },
  sidetable() {
    // Beistelltisch rund, Platte 14 px hoch
    const a = new PixelArt(22, 18);
    const legs = a.layer('wood', { outline: false, shading: false });
    legs.line(11, 5, 11, 16, BASE).line(10, 5, 10, 16, LIGHT);
    legs.line(6, 17, 15, 17, SHADE);
    const top = a.layer('wood');
    top.ellipse(11, 3, 9, 2.4);
    a.layer('wood', { outline: false, shading: false }).rect(3, 5, 17, 1, SHADE);
    return fin(a, 11, 17);
  },
  bench() {
    // Pflanztisch an der Wand, Platte bei y-18, unten Ablage mit Töpfen/Erde
    const a = new PixelArt(80, 22);
    const legs = a.layer(RH_.darkwood);
    post(legs, 3, 4, 20);
    post(legs, 74, 4, 20);
    const shelf = a.layer('wood');
    for (let x = 4; x <= 76; x++) shelf.set(x, 15, LIGHT).set(x, 16, SHADE);
    const stuff = a.layer('terracotta');
    trap(stuff, 14, 10, 14, 7, 5);
    trap(stuff, 22, 11, 14, 6, 5);
    const sk = a.layer('gh_butternut');
    sk.rect(46, 8, 9, 7);
    a.layer('cream', { outline: false, shading: false }).rect(48, 10, 5, 3, LIGHT);
    a.layer('soil', { outline: false, shading: false }).rect(60, 12, 10, 3, BASE).set(62, 12, LIGHT).set(66, 13, HIGH);
    slab(a.layer('wood'), 0, 79, 2, 3);
    // Erdkrümel auf der Platte
    a.layer('soil', { outline: false, shading: false }).set(30, 0, BASE).set(31, 0, LIGHT).set(52, 0, BASE).set(72, 1, BASE);
    return fin(a, 40, 20);
  },
  ladder() {
    // Treppenregal mit drei Stufen nach hinten rechts; Anker = Mitte unten (x 128 lokal)
    const a = new PixelArt(52, 54);
    const ax = 24, ay = 52; // lokale Mitte
    const steps = [[-16, -8], [0, -28], [16, -48]]; // (dx, Topfboden relativ) – passend zu den Spots
    const rails = a.layer('wood');
    rails.line(ax - 22, ay, ax + 22, ay - 50, LIGHT);
    rails.line(ax - 20, ay, ax + 24, ay - 50, BASE);
    const legs = a.layer('wood', { outline: false, shading: false });
    legs.line(ax + 24, ay - 49, ax + 24, ay, SHADE).line(ax + 25, ay - 49, ax + 25, ay, OUTLINE);
    for (const [dx, dy] of steps) slab(a.layer('wood'), ax + dx - 9, ax + dx + 9, ay + dy, 2);
    return fin(a, ax, ay);
  },
  wicker() {
    // Korbsessel (Pfauenstuhl)
    const a = new PixelArt(30, 34);
    const back = a.layer(RH_.wicker);
    back.ellipse(15, 11, 13, 11);
    const weave = a.layer(RH_.wicker, { outline: false, shading: false });
    for (let y = 2; y <= 20; y++) for (let x = 3; x <= 27; x++) {
      const d = ((x + 0.5 - 15) / 12) ** 2 + ((y + 0.5 - 11) / 10) ** 2;
      if (d < 1 && (x + y) % 3 === 0) weave.set(x, y, d > 0.6 ? SHADE : LIGHT);
    }
    const seat = a.layer(RH_.wicker);
    seat.ellipse(15, 21, 10, 3);
    const cush = a.layer(RH_.teal);
    cush.ellipse(15, 19.5, 8, 2.2);
    const base = a.layer(RH_.wicker);
    trap(base, 15, 24, 31, 8, 14);
    return fin(a, 15, 32);
  },
  roundtable() {
    const a = new PixelArt(20, 12);
    a.layer(RH_.wicker, { outline: false, shading: false }).line(10, 4, 10, 11, BASE).line(6, 11, 14, 11, SHADE);
    a.layer('petal_white').ellipse(10, 2.5, 8, 2);
    return fin(a, 10, 11);
  },
  bench2() {
    // Sitzbank im Treppenhaus mit Kissen
    const a = new PixelArt(34, 16);
    const legs = a.layer('wood', { outline: false, shading: false });
    for (const x of [4, 29]) legs.line(x, 8, x, 15, SHADE).line(x + 1, 8, x + 1, 15, OUTLINE);
    slab(a.layer('wood'), 1, 32, 7, 3);
    a.layer(RH_.rose).ellipse(10, 4.5, 6, 2.5);
    return fin(a, 17, 15);
  },
  ivy(v) {
    // Efeu von der Traufe, Anker = oben links (gespiegelt rechts)
    const len = 22 + v * 9;
    const a = new PixelArt(10, len + 4);
    const st = a.layer('stem', { outline: false, shading: false });
    for (let y = 0; y < len; y++) st.set(2 + Math.round(Math.sin(y / 4) * 1.4), y, SHADE);
    const lv = a.layer(v === 1 ? 'leaf' : 'leaf_deep');
    for (let y = 2; y < len; y += 4) {
      const x = 2 + Math.round(Math.sin(y / 4) * 1.4);
      lv.rect(x + (y % 8 ? 1 : -1), y, 2, 2);
    }
    return fin(a, 2, 0);
  },
  /** Topfreihe mit Lücken (v0 leere Töpfe, einer mit Keimling) bzw. Anzuchtschale mit Setzlingen (v1). Anker = Mitte unten. */
  potrow(v) {
    if (v % 2 === 0) {
      const a = new PixelArt(34, 14);
      const list = [[4, 8, 8], [14, 9, 10], [26, 7, 8], [31, 5, 6]];
      list.forEach(([cx, w, h], i) => {
        const l = a.layer('terracotta');
        trap(l, cx, 13 - h + 3, 12, w, w - 3);
        l.rect(cx - Math.floor(w / 2) - (i === 1 ? 0 : 0), 13 - h + 1, w + 1, 2);
        a.layer('soil', { outline: false, shading: false }).rect(cx - Math.floor(w / 2) + 1, 13 - h + 1, w - 1, 1, SHADE);
      });
      stems(a, [[14, 5, 14, 2]]);
      a.layer('leaf').ellipse(13, 2, 1.6, 1.2).ellipse(16, 2, 1.6, 1.2);
      return fin(a, 17, 13);
    }
    const a = new PixelArt(28, 12);
    const tr = a.layer('wood');
    tr.rect(1, 6, 26, 5);
    const so = a.layer('soil', { outline: false, shading: false });
    for (let x = 2; x < 26; x++) so.set(x, 6, x % 3 ? BASE : LIGHT);
    for (let x = 3; x < 26; x += 4) { stems(a, [[x, 6, x, 3]]); a.layer('leaf', { outline: false, shading: false }).set(x - 1, 3, LIGHT).set(x + 1, 3, BASE).set(x, 2, HIGH); }
    a.layer('cream').rect(22, 0, 3, 4);
    a.layer('wood', { outline: false, shading: false }).line(23, 3, 23, 6, SHADE);
    return fin(a, 14, 11);
  },

  /** Vordergrund-Zweig (ragt vom Weltrand ins Bild, Twig sitzt am Rand): v = Variante (0..2), +10 = von oben.
   *  Anker: Seite links unten am Rand (rechts: gespiegelt), oben: Mitte oben. */
  branch(v) {
    const top = v >= 10, k = v % 10;
    const fg = ['#0e2416', '#1a3e24', '#2a5c34', '#3e7c46', '#5c9c5a'];
    const a = new PixelArt(28, 30);
    const tw = a.layer(['#1a1210', '#2a1c16', '#3e2a20', '#54382a', '#704e3a'], { outline: false, shading: false });
    let pts;
    if (top) {
      tw.line(14, 0, 12 + k, 8, BASE).line(12 + k, 8, 15 - k, 17, SHADE).line(13, 5, 6, 10, SHADE).line(14, 7, 21, 12, SHADE);
      pts = [[13, 2], [8, 8], [5, 12], [19, 10], [22, 14], [12 + k, 12], [15 - k, 19], [11, 18], [17, 22]];
    } else {
      tw.line(0, 24, 8, 21 - k, BASE).line(8, 21 - k, 17, 13, SHADE).line(17, 13, 24, 8 + k, SHADE).line(10, 20 - k, 12, 26, SHADE).line(17, 13, 20, 20, SHADE);
      pts = [[3, 22], [8, 17 - k], [12, 24], [14, 11], [20, 8], [21, 17], [24, 12 + k], [18, 4], [26, 6], [10, 14]];
    }
    pts.forEach(([x, y], i) => {
      a.layer(fg).ellipse(x + (i % 2), y, 3.6, 2.5);
      a.layer(fg, { outline: false, shading: false }).set(x - 1, y - 1, LIGHT).set(x, y - 1, HIGH).set(x + 1, y, BASE).set(x - 2, y, i % 3 ? BASE : SHADE);
    });
    const bl = top ? [[8, 9], [21, 13], [13, 20]] : [[5, 20], [15, 10], [22, 15]];
    bl.forEach(([x, y], i) => { if ((i + k) % 3 !== 2) a.layer(i % 2 ? 'petal_white' : 'petal_pink', { outline: false, shading: false }).set(x, y, HIGH).set(x + 1, y, LIGHT).set(x, y + 1, BASE); });
    return fin(a, top ? 14 : 0, top ? 0 : 29);
  },
};
Object.assign(BUILD, { cshelf: CONTACT.shelf, cfloor: CONTACT.floor, saucer: CONTACT.saucer, mat: CONTACT.mat });

/** Sprite (gecacht): S('counter'), S('grp', 3), S('catsleep', 1, { f: 2 }) … */
export function S(kind, v = 0, p = {}) {
  if (!BUILD[kind]) return null;
  return sprite(`ph|${kind}|${v}|${p.len ?? ''}|${p.f ?? ''}`, () => BUILD[kind](v, p));
}

/** Größen [w, h] (Ausweichboxen für frei stehende Deko). */
export const SIZE = {
  sink: [44, 50], barrow: [34, 21], stepl: [22, 30], pouf: [18, 12], bucket: [14, 15], catbed: [30, 13], coatrack: [22, 46],
  boots: [22, 18], umbrella: [14, 26], soilbin: [28, 18], bags: [18, 12], scale: [14, 13], grp: [20, 15], chalkA: [28, 38],
  potrow: [34, 14], buckets: [34, 34], parkbench: [40, 22], barrel: [26, 34], bike: [34, 22],
};
export function boxOf(name, x, y, pad = 1) {
  const [w, h] = SIZE[name] || [12, 12];
  return { x0: x - w / 2 - pad, x1: x + w / 2 + pad, y0: y - h - pad, y1: y + pad };
}

// --- Schilder (Texte) -------------------------------------------------------------------------------

/** Hängeschild im Fenster (Anker: Mitte oben). */
export function hangSign(str) {
  const w = textWidth(str) + 6;
  const a = new PixelArt(w + 2, 16);
  const ch = a.layer(RH_.black, { outline: false, shading: false });
  ch.line(Math.floor(w / 2) + 1, 0, 3, 5, BASE).line(Math.floor(w / 2) + 1, 0, w - 1, 5, BASE);
  a.layer('wood').rect(1, 5, w, 8);
  a.layer('cream', { outline: false, shading: false }).rect(2, 6, w - 2, 6, LIGHT);
  text(a.layer('leaf_deep', { outline: false, shading: false }), 4, 7, str, BASE);
  return fin(a, Math.floor((w + 2) / 2), 0);
}

/** Ladenschild auf dem Dach (Anker = Mitte oben). */
export function shopSign() {
  const str = 'WURZELWERK';
  const w = textWidth(str) + 12;
  const a = new PixelArt(w + 4, 13);
  a.layer('wood').rect(2, 2, w, 9);
  const pl = a.layer('leaf_deep', { outline: false, shading: false });
  pl.rect(3, 3, w - 2, 7, BASE);
  for (let x = 3; x < w + 1; x++) pl.set(x, 3, LIGHT);
  text(a.layer('cream', { outline: false, shading: false }), 8, 4, str, HIGH);
  const lf = a.layer('leaf', { outline: false, shading: false });
  lf.set(4, 6, LIGHT).set(5, 5, HIGH).set(5, 6, BASE).set(4, 7, SHADE);
  lf.set(w - 1, 6, LIGHT).set(w - 2, 5, HIGH).set(w - 2, 6, BASE).set(w - 1, 7, SHADE);
  return { ...a.toCanvas(), ax: Math.floor((w + 4) / 2), ay: 0 };
}

/** Werkzeugwand (Schaufel, Rechen, Schere, Handschuhe, Garn, Harke) – oben links verankert. */
export function tools() {
  const a = new PixelArt(60, 30);
  a.layer('wood', { outline: false, shading: false }).line(6, 1, 6, 18, LIGHT).line(7, 1, 7, 18, SHADE);
  const bl = a.layer('ph_pot_slate');
  bl.rect(4, 18, 6, 7);
  bl.set(5, 25, BASE).set(6, 26, BASE).set(7, 25, BASE);
  a.layer('wood', { outline: false, shading: false }).line(16, 1, 16, 20, LIGHT);
  const rk = a.layer('dark');
  rk.rect(12, 21, 9, 1);
  for (let x = 12; x <= 20; x += 2) rk.set(x, 22, LIGHT);
  a.layer('ph_pot_slate', { outline: false, shading: false }).line(26, 3, 30, 11, HIGH).line(30, 3, 26, 11, LIGHT);
  a.layer('petal_red').rect(25, 12, 2, 2).rect(29, 12, 2, 2);
  const gl = a.layer('petal_yellow');
  gl.rect(36, 4, 5, 8).rect(35, 2, 1, 3).rect(37, 1, 1, 3).rect(39, 1, 1, 3);
  a.layer('gh_pumpkin_beige').ellipse(50, 6, 3.5, 3.5);
  a.layer('gh_pumpkin_beige', { outline: false, shading: false }).set(50, 6, SHADE).line(53, 7, 55, 14, BASE);
  a.layer('wood', { outline: false, shading: false }).line(46, 14, 46, 22, LIGHT);
  const hk = a.layer('ph_pot_slate');
  hk.rect(44, 22, 5, 1);
  hk.set(44, 23).set(46, 23).set(48, 23);
  return a;
}
export { PixelArt, OUTLINE, SHADE, BASE, LIGHT, HIGH, C };
