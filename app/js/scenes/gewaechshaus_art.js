// Gewächshaus – Objekte und Sprites im Stil „Cozy Chunky“ (art/STYLE2.md).
//
// OBJ.<name>(…) → {sp, ax, ay}: rohe Pixel (Sp) für den Hintergrund (stamp in gewaechshaus.js) –
//   Hochbeete, Rundbeet, Pflanzkasten, Rankgitter, Pflanztisch, Stellage, Töpfe, Hängekörbe,
//   Wasserfass, Zinkwanne, Sitzecke mit Katze und Tee, Säcke, Außenbeete, Lattenzaun, Büsche.
// BUILD.<kind>(v) → Sprite {img, glow, ax, ay}: Teile (Deko, Bäume, Laterne, Rotkehlchen …).
// Licht oben links, farbige Outline (dunkelster Rampenton), 3–4 Töne, keine Körnung.
import { P, G, Sp, Mask, paint, clump, mixc, rng, obj, raw, box, bloom, leaf, blade, TREE_BUILD, TREE_DIMS } from './gewaechshaus_kit.js';

export { TREE_DIMS };
const R = (seed) => rng('gh2:art:' + seed);
const ret = (sp, ax, ay) => ({ sp, ax, ay });

// =================================================================================================
//  Bausteine
// =================================================================================================

/** Erdfläche (Maske) füllen: ruhiges Mittelbraun, Schatten der Hinterkante, wenige Furchen und Krümel. */
function soilFill(sp, M, seed, { furrow = 7 } = {}) {
  const b = M.bounds(), rnd = R('soil' + seed);
  M.each((x, y) => {
    let t = 2;
    if (!M.has(x, y - 1) || !M.has(x, y - 2)) t = 1; // Hinterkante wirft Schatten
    else if (!M.has(x + 1, y) || !M.has(x, y + 1)) t = 1;
    sp.put(x, y, G.soil[t]);
  });
  // Furchen: kurze waagrechte Striche (klar, 1 px), darüber eine helle Kante
  for (let y = b.y0 + 4; y < b.y1 - 1; y += furrow) {
    for (let x = b.x0 + 2; x < b.x1 - 1; x += 9) {
      const len = 3 + Math.floor(rnd() * 3), xx = x + Math.floor(rnd() * 3);
      for (let i = 0; i < len; i++) if (M.has(xx + i, y) && M.has(xx + i, y + 1)) { sp.put(xx + i, y, G.soil[1]); sp.put(xx + i, y - 1, G.soil[3]); }
    }
  }
  // einzelne helle Krümel
  const n = Math.round(((b.x1 - b.x0) * (b.y1 - b.y0)) / 90);
  for (let k = 0; k < n; k++) {
    const x = Math.round(b.x0 + 2 + rnd() * (b.x1 - b.x0 - 4)), y = Math.round(b.y0 + 3 + rnd() * (b.y1 - b.y0 - 4));
    if (M.has(x, y) && M.has(x + 1, y)) { sp.put(x, y, G.soil[3]); sp.put(x + 1, y, G.soil[1]); }
  }
}

/** Holzbrett (Draufsicht-Fläche + Vorderkante), Licht oben links. */
function board(sp, x, y, w, depth, front, ramp = G.timber, joints = 0) {
  const M = new Mask(sp.w, sp.h).rect(x, y, w, depth + front);
  paint(sp, M, ramp, (px, py) => {
    if (py < y + depth) {
      if (py === y) return 4;
      if (joints && (px - x) % joints === joints - 1) return 2;
      return px - x < 3 ? 4 : 3;
    }
    return py === y + depth ? 2 : 1;
  });
  return M;
}

/** Senkrechter Pfosten/Bein. */
function post(sp, x, y0, y1, w = 3, ramp = G.timber) {
  const M = new Mask(sp.w, sp.h).rect(x, y0, w, y1 - y0 + 1);
  paint(sp, M, ramp, (px) => (px === x ? 3 : px === x + w - 1 ? 1 : 2));
}

/** Kleiner Tontopf direkt in ein Sprite (Mitte cx, Unterkante by). */
function miniPot(sp, cx, by, w = 6, h = 5, ramp = P.terra) {
  const M = new Mask(sp.w, sp.h).poly([[cx - w / 2, by - h], [cx + w / 2, by - h], [cx + w / 2 - 1, by], [cx - w / 2 + 1, by]]);
  paint(sp, M, ramp, (x, y) => (y === by - h ? 4 : x < cx - 1 ? 3 : x > cx + 1 ? 1 : 2));
}

// =================================================================================================
//  Hintergrund-Objekte (rohe Pixel)
// =================================================================================================
export const OBJ = {};

/** Topf: Anker = Erdoberfläche Mitte. v: 0/1 Terrakotta, 2 blau glasiert, 3 creme, 4 mint, 5 Zink-Eimer. big = breiter. */
const POT_RAMPS = [P.terra, P.terra, hx2(P.blau, G.sky, 0.45), P.leinen, G.mint, G.zinc];
function hx2(a, b, t) { return a.map((c, i) => mixc(c, b[i], t)); }
OBJ.pot = (v = 0, big = 0) => obj(`pot|${v}|${big}`, () => {
  const W = big ? 20 : 16, H = big ? 16 : 14, cx = W / 2, sp = new Sp(W, H), ramp = POT_RAMPS[v % POT_RAMPS.length];
  const rw = big ? 16 : 12, bw0 = big ? 14 : 11, bw1 = big ? 10 : 8;
  // Körper
  const body = new Mask(W, H).poly([[cx - bw0 / 2, 4], [cx + bw0 / 2, 4], [cx + bw1 / 2, H - 1], [cx - bw1 / 2, H - 1]]);
  paint(sp, body, ramp, (x, y) => {
    const u = (x + 0.5 - (cx - bw0 / 2)) / bw0;
    if (y === 5 || y === 6) return 1; // Schatten unter dem Rand
    if (v === 0 && y === H - 4) return 1; // Zierrille
    return u < 0.24 ? 3 : u < 0.62 ? 2 : 1;
  });
  for (let y = 7; y < H - 2; y++) sp.put(Math.round(cx - bw0 / 2 + 2), y, ramp[4]); // Glanzkante
  // Rand (Wulst) mit Öffnung
  const rim = new Mask(W, H).rect(cx - rw / 2, 1, rw, 4);
  rim.del(cx - rw / 2, 1).del(cx + rw / 2 - 1, 1);
  paint(sp, rim, ramp, (x, y) => (y === 1 ? 4 : y === 4 ? 2 : x < cx - rw / 2 + 2 ? 4 : 3));
  // Erde in der Öffnung
  for (let x = Math.round(cx - rw / 2 + 2); x < cx + rw / 2 - 2; x++) { sp.put(x, 2, G.soil[1]); sp.put(x, 3, G.soil[2]); }
  sp.put(Math.round(cx - rw / 2 + 3), 3, G.soil[3]);
  return ret(sp, Math.floor(cx), 3);
});

/** Hängekorb (Weide) mit drei Seilen bis zum Balken (len px darüber). Anker = Erdoberfläche. */
OBJ.basket = (len) => obj(`basket|${len}`, () => {
  const W = 20, H = len + 10, sp = new Sp(W, H), cx = 10, top = len;
  // Seile (hinter dem Korb), Haken oben
  const rope = new Mask(W, H).line(cx, 1, cx - 7, top + 1, 0.5).line(cx, 1, cx + 7, top + 1, 0.5).line(cx, 1, cx, top, 0.5);
  paint(sp, rope, P.korb, (x, y) => (y % 3 === 0 ? 3 : 2), { outline: false });
  sp.put(cx, 0, G.zinc[1]); sp.put(cx - 1, 0, G.zinc[0]); sp.put(cx + 1, 0, G.zinc[0]);
  // Korb: Schale mit Flechtmuster
  const bowl = new Mask(W, H).poly([[2, top + 1], [18, top + 1], [15, top + 8], [5, top + 8]]);
  paint(sp, bowl, P.korb, (x, y) => {
    if (y === top + 1) return 4;
    if ((x + (y % 2 ? 1 : 0)) % 3 === 0) return 1;
    return x < 7 ? 3 : x > 13 ? 1 : 2;
  });
  for (let x = 4; x <= 15; x++) { sp.put(x, top + 2, G.soil[1]); }
  return ret(sp, cx, top + 2);
});

/** Hochbeet (Holz/Stein/Ziegel): w×h inkl. Rand; Erde innen; Vorderfront 7 px. Anker oben links. */
OBJ.bed = (w, h, style = 'wood', seed = 0) => obj(`bed|${w}|${h}|${style}|${seed}`, () => {
  const sp = new Sp(w + 2, h + 2), rnd = R('bed' + seed), F = 7;
  const x0 = 1, y0 = 1, x1 = w, y1 = h; // innen 1..w, 1..h
  const ramp = style === 'stone' ? P.stein : style === 'brick' ? G.brick : G.walnut;
  // Vorderfront
  const front = new Mask(sp.w, sp.h).rect(x0, y1 - F + 1, w, F);
  paint(sp, front, ramp, (x, y) => {
    const ly = y - (y1 - F + 1);
    if (style === 'wood') {
      if (x - x0 < 3 || x1 - x < 3) return x - x0 < 3 ? (x - x0 === 0 ? 3 : 2) : 1; // Eckpfosten
      if (ly === 3) return 1; // Fuge zwischen zwei Bohlen
      if (ly === 0 || ly === 4) return 3;
      return 2;
    }
    if (style === 'stone') {
      const row = ly < 3 ? 0 : 1, off = row ? 4 : 0;
      if (ly === 3 || (x - x0 + off) % 9 === 8) return 1;
      return ly === 0 || ly === 4 ? 3 : 2;
    }
    const row = Math.floor(ly / 3), off = row % 2 ? 3 : 0; // Ziegel
    if (ly % 3 === 2 || (x - x0 + off) % 7 === 6) return 1;
    return ly % 3 === 0 ? 3 : 2;
  });
  // Rand (Draufsicht): Rahmen um die Erde
  const rim = new Mask(sp.w, sp.h).rect(x0, y0, w, h - F);
  const soilM = new Mask(sp.w, sp.h).rect(x0 + 3, y0 + 3, w - 6, h - F - 6);
  rim.minus(soilM);
  paint(sp, rim, ramp, (x, y) => {
    const top = y < y0 + 3, bot = y > y1 - F - 3;
    if (style === 'wood') {
      if (y === y0 || (x === x0 && !bot)) return 4;
      if (bot) return y === y1 - F ? 2 : 3;
      if ((top || bot) && (x - x0) % 23 === 22) return 2;
      return x > x1 - 3 ? 2 : 3;
    }
    if (style === 'stone') {
      if ((top || bot) && (x - x0 + (bot ? 5 : 0)) % 9 === 8) return 1;
      if (!top && !bot && (y - y0) % 7 === 6) return 1;
      return y === y0 || x === x0 ? 4 : x > x1 - 3 ? 2 : 3;
    }
    if ((top || bot) && (x - x0) % 7 === 6) return 1;
    return y === y0 ? 4 : 3;
  });
  soilFill(sp, soilM, seed);
  // Moos an den Steinen
  if (style === 'stone') for (let k = 0; k < 3; k++) {
    const x = Math.round(x0 + 4 + rnd() * (w - 10)), y = y1 - F + 1;
    sp.put(x, y, P.moos[3]); sp.put(x + 1, y, P.moos[2]); sp.put(x + 1, y + 1, P.moos[1]);
  }
  return ret(sp, 0, 0);
});

/** Rundbeet mit Steinkante (rx, ry der Erdfläche). Anker = Mitte der Erdfläche. */
OBJ.round = (rx, ry) => obj(`round|${rx}|${ry}`, () => {
  const W = Math.ceil(rx * 2 + 12), H = Math.ceil(ry * 2 + 14), cx = W / 2, cy = ry + 5, sp = new Sp(W, H);
  const outer = new Mask(W, H).ell(cx, cy, rx + 4, ry + 3.2);
  const front = new Mask(W, H).ell(cx, cy + 4, rx + 4, ry + 3.2);
  front.minus(new Mask(W, H).ell(cx, cy, rx + 4, ry + 3.2).minus(new Mask(W, H).rect(0, Math.round(cy), W, H)));
  front.minus(new Mask(W, H).rect(0, 0, W, Math.round(cy)));
  // Vorderseite der Steinkante (Steine von vorn)
  paint(sp, front, P.stein, (x, y) => {
    const a = Math.atan2((y - cy) / ry, (x - cx) / rx), seg = Math.floor(((a + Math.PI) / (Math.PI * 2)) * 34);
    if (seg % 2 === 0 && (x * 3 + y) % 5 === 0) return 1;
    return outer.has(x, y - 2) ? 2 : 1;
  });
  // Oberseite: Steinring
  const ring = new Mask(W, H).ell(cx, cy, rx + 4, ry + 3.2).minus(new Mask(W, H).ell(cx, cy, rx, ry));
  paint(sp, ring, P.stein, (x, y) => {
    const a = Math.atan2((y - cy) / (ry + 1.6), (x - cx) / (rx + 2)), seg = Math.round(((a + Math.PI) / (Math.PI * 2)) * 30);
    const k = ((a + Math.PI) / (Math.PI * 2)) * 30 - seg;
    if (Math.abs(k) > 0.4) return 1; // Fuge zwischen den Steinen
    return y < cy - ry * 0.3 ? 4 : y < cy + ry * 0.4 ? 3 : 2;
  });
  const soilM = new Mask(W, H).ell(cx, cy, rx, ry);
  soilFill(sp, soilM, rx * 7 + ry, { furrow: 8 });
  // Moos auf der Kante
  for (const [dx, dy] of [[-0.8, 0.5], [0.6, -0.8], [0.9, 0.4]]) {
    const x = Math.round(cx + dx * (rx + 2)), y = Math.round(cy + dy * (ry + 1.6));
    sp.put(x, y, P.moos[3]); sp.put(x + 1, y, P.moos[2]); sp.put(x, y + 1, P.moos[1]);
  }
  return ret(sp, Math.round(cx), Math.round(cy));
});

/** Pflanzkasten vor der Sockelmauer (w lang). Anker oben links. */
OBJ.trough = (w) => obj(`trough|${w}`, () => OBJ.bed(w, 17, 'wood', 7));

/** Rankgitter (Holz, Rautengitter) w×h, Anker unten links. */
OBJ.trellis = (w, h) => obj(`trellis|${w}|${h}`, () => {
  const sp = new Sp(w + 2, h + 2), M = new Mask(sp.w, sp.h);
  for (let k = -h; k < w + h; k += 12) { M.line(1 + k, h, 1 + k + h, 1, 0.5); M.line(1 + k, 1, 1 + k + h, h, 0.5); }
  M.each((x, y) => { if (x < 2 || x > w - 1 || y < 2 || y > h) M.del(x, y); });
  M.rect(1, 1, 3, h).rect(w - 2, 1, 3, h).rect(1, 1, w, 2);
  paint(sp, M, G.timber, (x, y, m) => (x <= 3 || x >= w - 2 ? (x === 1 || x === w - 2 ? 3 : 2) : y <= 2 ? (y === 1 ? 4 : 2) : !m.has(x - 1, y - 1) ? 4 : 3));
  return ret(sp, 1, h + 1);
});

/** Pflanztisch (Werkbank) mit Rückwand, Werkzeug, Saatschalen, unterem Brett mit Töpfen/Sack. Anker oben links. */
OBJ.bench = (w, trays = true) => obj(`bench|${w}|${trays}`, () => {
  const H = 46, sp = new Sp(w + 2, H), rnd = R('bench' + w);
  const TOP = 16; // Arbeitsfläche (Oberkante)
  // Rückwand mit Werkzeug
  const back = new Mask(sp.w, sp.h).rect(3, 2, w - 4, TOP - 2);
  paint(sp, back, G.timber, (x, y) => (y === 2 ? 4 : (y - 2) % 5 === 4 ? 1 : x < 6 ? 3 : 2));
  // Werkzeug an Haken: Schaufel, Rechen, Schere
  const tools = new Mask(sp.w, sp.h);
  tools.rect(12, 4, 1, 7).rect(11, 10, 3, 4);
  tools.rect(24, 4, 1, 8).rect(21, 11, 7, 1);
  paint(sp, tools, G.zinc, (x, y) => (y < 9 ? 2 : 3));
  for (let x = 21; x <= 27; x += 2) sp.put(x, 12, G.zinc[1]);
  sp.put(12, 4, G.timber[3]); sp.put(12, 5, G.timber[3]); sp.put(12, 6, G.timber[2]); sp.put(24, 5, G.timber[3]); sp.put(24, 6, G.timber[2]); sp.put(24, 7, G.timber[2]);
  // kleines Bord mit Gläsern
  const shelf = new Mask(sp.w, sp.h).rect(w - 34, 7, 26, 2);
  paint(sp, shelf, G.timber, (x, y) => (y === 7 ? 4 : 1));
  for (const [x, c] of [[w - 31, P.gelb], [w - 25, P.rot], [w - 19, P.lila], [w - 14, P.gelb]]) {
    const j = new Mask(sp.w, sp.h).rect(x, 3, 4, 4);
    paint(sp, j, G.glass, (xx, yy) => (yy === 3 ? 4 : xx === x ? 3 : 2));
    sp.put(x + 1, 5, c[2]); sp.put(x + 2, 5, c[2]); sp.put(x + 1, 6, c[1]); sp.put(x + 2, 6, c[1]);
  }
  // Beine
  for (const x of [3, w - 4]) post(sp, x, TOP + 5, H - 2, 3, G.timber);
  for (const x of [8, w - 9]) post(sp, x, TOP + 5, H - 4, 2, G.timber);
  // unteres Brett mit Töpfen und Sack
  board(sp, 4, H - 11, w - 6, 3, 2, G.timber);
  const sack = new Mask(sp.w, sp.h).poly([[10, H - 11], [11, H - 21], [14, H - 23], [21, H - 22], [23, H - 11]]);
  paint(sp, sack, P.leinen, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : x > 19 ? 2 : 3));
  for (let x = 13; x <= 19; x++) sp.put(x, H - 16, P.gras[2]);
  for (const cx of [32, 38, 44]) miniPot(sp, cx, H - 11, 6, 5);
  miniPot(sp, 38, H - 15, 6, 4);
  miniPot(sp, 38, H - 18, 6, 3);
  // Arbeitsfläche
  board(sp, 1, TOP, w, 5, 3, G.timber, 14);
  // Saatschalen mit Keimlingen
  if (trays) for (const tx of w > 110 ? [w - 50, w - 27] : [w - 27]) {
    const T = new Mask(sp.w, sp.h).rect(tx, TOP - 2, 22, 6);
    paint(sp, T, P.dunkel, (x, y) => (y === TOP - 2 ? 4 : y === TOP + 3 ? 1 : 3));
    for (let y = TOP - 1; y <= TOP + 2; y++) for (let x = tx + 1; x < tx + 21; x++) sp.put(x, y, (x - tx) % 4 === 0 ? G.soil[1] : G.soil[2]);
    for (let x = tx + 2; x < tx + 21; x += 4) for (const y of [TOP - 1, TOP + 2]) {
      if (rnd() < 0.15) continue;
      sp.put(x, y - 1, P.gras[3]); sp.put(x + 1, y - 2, P.gras[4]); sp.put(x - 1, y - 2, P.gras[4]);
    }
  }
  // Gießkännchen auf der Fläche
  return ret(sp, 0, TOP);
});

/** Stellage: drei gestaffelte Bretter (Abstand 22 px), seitliche Leiterpfosten. Anker = linke Oberkante Brett 1. */
OBJ.stand = (w) => obj(`stand|${w}`, () => {
  const H = 62, sp = new Sp(w + 2, H);
  // hintere Pfosten
  for (const x of [3, w - 4]) post(sp, x, 0, 50, 2, G.timber);
  for (let k = 0; k < 3; k++) {
    const y = 4 + k * 22;
    if (k > 0) for (const x of [1, w - 3]) post(sp, x, y - 2, y + 16, 3, G.timber);
    board(sp, 1, y, w, 4, 2, G.timber, 18);
  }
  // vordere Beine
  for (const x of [1, w - 3]) post(sp, x, 54, H - 2, 3, G.timber);
  return ret(sp, 1, 4);
});

/** Wasserfass mit Eisenbändern und Wasserspiegel. Anker unten Mitte. */
OBJ.barrel = (v = 0) => obj(`barrel|${v}`, () => {
  const W = 24, H = 28, sp = new Sp(W, H), cx = 12;
  const body = new Mask(W, H);
  for (let y = 4; y < H - 1; y++) { const t = (y - 4) / (H - 6), hw = 9 + Math.sin(t * Math.PI) * 1.5; body.rect(Math.round(cx - hw), y, Math.round(hw * 2), 1); }
  paint(sp, body, G.timber, (x, y) => {
    const u = (x - 2) / 20;
    if ((x - 1) % 4 === 0) return u < 0.3 ? 2 : 1; // Dauben-Fugen
    return u < 0.28 ? 3 : u < 0.66 ? 2 : 1;
  });
  for (const y of [8, H - 7]) for (let x = 1; x < W - 1; x++) if (body.has(x, y)) { sp.put(x, y, x < 8 ? G.zinc[3] : G.zinc[2]); sp.put(x, y + 1, G.zinc[1]); }
  // Oberkante + Wasser
  const top = new Mask(W, H).ell(cx, 4.5, 10, 3.2);
  paint(sp, top, G.timber, () => 3);
  const water = new Mask(W, H).ell(cx, 4.8, 8, 2.2);
  paint(sp, water, P.wasser, (x, y) => (y <= 4 && x < cx ? 3 : 2), { outline: G.timber[1] });
  sp.put(cx - 3, 4, P.wasser[4]); sp.put(cx - 2, 4, P.wasser[4]); sp.put(cx + 3, 5, P.wasser[3]);
  // Zapfhahn
  if (v === 1) { sp.put(cx + 6, 18, G.zinc[3]); sp.put(cx + 7, 18, G.zinc[2]); sp.put(cx + 8, 19, G.zinc[1]); }
  return ret(sp, cx, H - 1);
});

/** Zinkwanne mit Erde. Anker = Erdoberfläche Mitte. */
OBJ.tub = () => obj('tub', () => {
  const W = 26, H = 16, sp = new Sp(W, H), cx = 13;
  const body = new Mask(W, H).poly([[2, 4], [24, 4], [22, 14], [4, 14]]);
  paint(sp, body, G.zinc, (x, y) => (y === 9 ? 1 : x < 7 ? 3 : x > 18 ? 1 : 2));
  for (const x of [2, 23]) { sp.put(x - (x < 10 ? 1 : -1), 6, G.zinc[0]); sp.put(x - (x < 10 ? 1 : -1), 7, G.zinc[2]); } // Griffe
  const rim = new Mask(W, H).ell(cx, 4, 11.5, 3);
  paint(sp, rim, G.zinc, (x, y) => (y <= 2 ? 4 : 3));
  const soil = new Mask(W, H).ell(cx, 4.3, 9.5, 2);
  soilFill(sp, soil, 3);
  return ret(sp, cx, 4);
});

/** Erdsack (Jute) mit Aufdruck. Anker unten Mitte. */
OBJ.sack = (v = 0) => obj(`sack|${v}`, () => {
  const W = 16, H = 16, sp = new Sp(W, H);
  const M = new Mask(W, H).poly([[2, 15], [3, 5], [5, 2], [11, 2], [13, 5], [14, 15]]);
  paint(sp, M, P.leinen, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : x > 10 ? 2 : 3));
  for (let x = 5; x <= 11; x++) sp.put(x, 3, P.leinen[1]);
  const lab = v ? P.gras : P.terra;
  for (let y = 8; y <= 10; y++) for (let x = 5; x <= 10; x++) sp.put(x, y, y === 8 ? lab[3] : lab[2]);
  return ret(sp, 8, 15);
});

/** Topfstapel (leere Tontöpfe). Anker unten Mitte. */
OBJ.potstack = () => obj('potstack', () => {
  const sp = new Sp(14, 16);
  miniPot(sp, 7, 15, 10, 6);
  miniPot(sp, 7, 10, 10, 4);
  miniPot(sp, 7, 7, 10, 4);
  return ret(sp, 7, 15);
});

/** Sitzecke: Ohrensessel mit schlafender Katze, Beistelltisch mit Teekanne, Tasse und Windlicht. Anker unten links. */
OBJ.cozy = () => obj('cozy', () => {
  const W = 50, H = 40, sp = new Sp(W, H), rnd = R('cozy');
  const ch = G.mustard;
  // Rückenlehne
  const back = new Mask(W, H).rect(3, 3, 26, 16).ell(16, 5, 13, 4);
  paint(sp, back, ch, (x, y, m) => (!m.has(x, y - 1) ? 4 : x < 7 ? 3 : x > 25 ? 1 : (x - 3) % 8 === 7 ? 1 : 2));
  // Sitzkissen (Karo-Decke)
  const seat = new Mask(W, H).rect(5, 19, 22, 7);
  paint(sp, seat, G.plaid, (x, y) => (y === 19 ? 4 : (x % 4 === 0 || y % 4 === 0) ? 1 : 3));
  // Armlehnen
  for (const x0 of [1, 25]) {
    const A = new Mask(W, H).rect(x0, 14, 6, 17).ell(x0 + 3, 14, 3, 2);
    paint(sp, A, ch, (x, y, m) => (!m.has(x, y - 1) ? 4 : x === x0 ? 3 : x === x0 + 5 ? 1 : 2));
  }
  // Front
  const fr = new Mask(W, H).rect(7, 26, 18, 6);
  paint(sp, fr, ch, (x, y) => (y === 26 ? 3 : 1));
  for (const x of [3, 28]) { sp.put(x, 33, G.timber[1]); sp.put(x, 34, G.timber[0]); }
  // Katze, eingerollt auf dem Kissen
  const cat = new Mask(W, H).ell(16, 19, 7.5, 4).ell(10.5, 17.5, 3.4, 3);
  paint(sp, cat, G.tabby, (x, y, m) => {
    if (!m.has(x - 1, y - 1) && !m.has(x, y - 1)) return 4;
    if ((x + 1) % 4 === 0 && x > 12 && y < 21) return 1; // Streifen
    return y > 20 ? 2 : 3;
  });
  sp.put(9, 14, G.tabby[0]); sp.put(9, 15, G.tabby[3]); sp.put(12, 14, G.tabby[0]); sp.put(12, 15, G.tabby[3]); // Ohren
  sp.put(9, 18, G.tabby[0]); sp.put(10, 18, G.tabby[0]); sp.put(12, 18, G.tabby[0]); // geschlossene Augen
  sp.put(11, 19, P.rosa[2]);
  for (let x = 10; x <= 21; x++) sp.put(x, 22, x < 15 ? G.tabby[1] : G.tabby[0]); // Schwanz um den Körper
  sp.put(9, 21, G.tabby[2]); sp.put(10, 21, G.tabby[3]);
  // Beistelltisch
  const leg = new Mask(W, H).rect(40, 22, 2, 12).rect(37, 33, 8, 1);
  paint(sp, leg, G.timber, (x) => (x === 40 ? 3 : 1));
  const top = new Mask(W, H).ell(41, 21, 8, 3);
  paint(sp, top, G.timber, (x, y) => (y <= 19 ? 4 : y >= 23 ? 1 : 3));
  // Teekanne
  const pot = new Mask(W, H).ell(38, 16.5, 3.4, 2.8).rect(41, 16, 2, 1);
  paint(sp, pot, P.blau, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : x > 39 ? 2 : 3));
  sp.put(38, 13, P.blau[0]); sp.put(38, 14, P.blau[3]);
  // Tasse
  const cup = new Mask(W, H).rect(44, 17, 3, 3);
  paint(sp, cup, P.weiss, (x, y) => (y === 17 ? 3 : 2));
  sp.put(45, 17, G.timber[1]); sp.put(47, 18, P.weiss[1]);
  // Windlicht (Kerze im Glas) – Lichtquelle
  const lan = new Mask(W, H).rect(42, 12, 3, 5);
  paint(sp, lan, G.glass, () => 3);
  sp.put(43, 15, P.lampe[3]); sp.put(43, 14, P.lampe[4]); sp.glow(43, 15, P.lampe[3]); sp.glow(43, 14, P.lampe[4]);
  void rnd;
  return ret(sp, 0, 34);
});

/** Flickenteppich (rund, Karo-Rand) – Anker Mitte. */
OBJ.rug = (rx, ry) => obj(`rug|${rx}|${ry}`, () => {
  const W = rx * 2 + 4, H = ry * 2 + 4, sp = new Sp(W, H), cx = W / 2, cy = H / 2;
  const M = new Mask(W, H).ell(cx, cy, rx, ry);
  paint(sp, M, G.sage, (x, y, m) => {
    const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
    if (d > 0.72) return (x + y) % 3 === 0 ? 1 : 3;
    if (d > 0.5) return 2;
    return d > 0.2 ? 3 : 4;
  });
  return ret(sp, Math.round(cx), Math.round(cy));
});

// --- Draußen --------------------------------------------------------------------------------------

/** Gemüsebeet draußen (niedrige Holzkante), mit Kohl/Salat/Möhren als kleine, ruhige Deko. */
/** Außenbeet: Holzrahmen mit Gemüse oder Blumen. kind bestimmt die Bepflanzung, h die Tiefe. Anker = links oben am Rahmen. */
export const OUTBED_KINDS = ['kohl', 'moehre', 'tomate', 'sonne', 'blumen', 'kuerbis', 'lavendel', 'bohnen'];
OBJ.outbed = (w, kind = 0, h = 20) => obj(`outbed|${w}|${kind}|${h}`, () => {
  const T = 12, k = OUTBED_KINDS[kind % OUTBED_KINDS.length];
  const sp = new Sp(w + 2, h + 2 + T), rnd = R('outbed' + w + kind + h);
  const put = (x, y, c) => sp.put(x, y + T, c);
  const M = new Mask(sp.w, sp.h).rect(1, 1 + T, w, h - 3);
  const soilM = new Mask(sp.w, sp.h).rect(3, 3 + T, w - 4, h - 7);
  const front = new Mask(sp.w, sp.h).rect(1, h - 2 + T, w, 3);
  paint(sp, front, G.walnut, (x) => ((x - 1) % 16 === 15 ? 1 : 2));
  paint(sp, M.minus(soilM), G.walnut, (x, y) => (y === 1 + T ? 4 : y >= h - 4 + T ? 3 : x === 1 ? 4 : 3));
  soilFill(sp, soilM, w + kind + h, { furrow: 6 });
  const rows = h >= 21 ? [6, 12, 16] : h >= 18 ? [6, 12] : [8];
  const rowY = (i) => rows[Math.min(i, rows.length - 1)];
  const jit = () => Math.round((rnd() - 0.5) * 2);
  const stakes = (xx, y0, len, c = G.walnut) => { for (let i = 0; i < len; i++) put(xx, y0 - i, c[i === len - 1 ? 4 : 2]); };
  const cab = (xx, y, pal, r1 = 3.4, r2 = 2.6) => { clump(sp, xx, y + T - 1, r1, r2, pal, rnd, { marks: false, crescent: 1 }); put(xx - 1, y - 2, pal[4]); };
  const fill = (row, step, fn) => { for (let x = 7; x < w - 3; x += step) fn(x + jit(), rowY(row), x); };
  if (k === 'kohl') {
    fill(0, 9, (x, y) => cab(x, y, P.laubK));
    fill(1, 9, (x, y) => cab(x + 4, y, P.gras, 3, 2.2));
    if (rows.length > 2) fill(2, 8, (x, y) => cab(x, y, P.gras, 2.6, 2));
  } else if (k === 'moehre') {
    rows.forEach((y) => {
      for (let x = 7; x < w - 3; x += 6) {
        const xx = x + jit();
        for (const [dx, dy] of [[-1, -1], [0, -3], [1, -2], [1, -1], [0, -2]]) put(xx + dx, y + dy, P.gras[dy < -2 ? 4 : 3]);
        put(xx, y, P.herbst[2]); put(xx + 1, y, P.herbst[1]);
      }
    });
  } else if (k === 'tomate') {
    fill(0, 11, (x, y) => {
      stakes(x, y + 1, 11);
      for (const [dx, dy, c] of [[-1, -3, 2], [1, -5, 3], [-1, -7, 2], [1, -9, 3], [0, -4, 3]]) { put(x + dx, y + dy, P.laub[c]); put(x + dx * 2, y + dy, P.laub[c - 1]); }
      for (const [dx, dy] of [[-2, -3], [2, -5], [-2, -7]]) { put(x + dx, y + dy, P.rot[3]); put(x + dx, y + dy + 1, P.rot[1]); }
    });
    if (rows.length > 1) fill(1, 9, (x, y) => cab(x + 3, y + 1, P.gras, 3, 2));
  } else if (k === 'sonne') {
    fill(0, 12, (x, y) => {
      stakes(x, y + 1, 11, P.gras);
      put(x - 1, y - 4, P.laub[3]); put(x + 1, y - 6, P.laub[3]);
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > 3) continue;
        const core = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
        put(x + dx, y - 11 + dy, core ? P.stamm[1] : dx < 0 ? P.gelb[4] : P.gelb[2]);
      }
    });
    if (rows.length > 1) fill(1, 9, (x, y) => cab(x + 4, y, P.gras, 3, 2.2));
  } else if (k === 'blumen') {
    const cols = [P.rosa, P.weiss, P.gelb, P.lila, P.rot];
    rows.forEach((y, i) => {
      for (let x = 6; x < w - 3; x += 5) {
        const c = cols[Math.floor(rnd() * cols.length)];
        const len = 3 + Math.floor(rnd() * 3) + (i === 0 ? 2 : 0);
        for (let q = 0; q < len; q++) put(x, y - q, P.gras[q > 1 ? 2 : 1]);
        put(x + 1, y - 2, P.gras[3]);
        bloom({ put }, x, y - len - 1, c);
      }
    });
  } else if (k === 'kuerbis') {
    fill(0, 15, (x, y) => {
      cab(x, y, P.laub, 4.4, 3);
      for (let dy = 0; dy < 4; dy++) for (let dx = -3; dx <= 3; dx++) {
        if (dy === 0 && Math.abs(dx) === 3) continue;
        if (dy === 3 && Math.abs(dx) === 3) continue;
        put(x + 6 + dx, y + 2 + dy, dy === 0 ? P.herbst[3] : dx < -1 ? P.herbst[3] : dx > 1 ? P.herbst[1] : P.herbst[2]);
      }
      put(x + 6, y + 1, P.gras[1]);
    });
    if (rows.length > 1) fill(1, 12, (x, y) => cab(x + 5, y + 1, P.gras, 3, 2));
  } else if (k === 'lavendel') {
    rows.forEach((y, i) => {
      for (let x = 6 + i * 3; x < w - 3; x += 7) {
        cab(x, y + 1, P.gras, 3.2, 2);
        for (const dx of [-2, 0, 2]) for (let q = 0; q < 4; q++) put(x + dx, y - 2 - q, q === 3 ? P.lila[4] : q > 1 ? P.lila[2] : P.lila[1]);
      }
    });
  } else { // bohnen: Stangen-Tipi
    fill(0, 14, (x, y) => {
      for (let q = 0; q < 11; q++) { put(x - 3 + Math.round(q * 0.27), y + 1 - q, G.walnut[2]); put(x + 3 - Math.round(q * 0.27), y + 1 - q, G.walnut[3]); }
      for (const [dx, dy] of [[-2, -2], [2, -3], [-1, -5], [1, -6], [0, -8], [-2, -9]]) { put(x + dx, y + dy, P.laub[3]); put(x + dx + 1, y + dy, P.laub[2]); }
    });
    if (rows.length > 1) fill(1, 10, (x, y) => cab(x + 5, y, P.laubK, 3, 2.2));
  }
  return ret(sp, 0, T);
});

/** Kompostkasten (Latten, Haufen mit Schalen). Anker unten Mitte. */
OBJ.compost = () => obj('compost', () => {
  const W = 30, H = 22, sp = new Sp(W, H), rnd = R('compost');
  const heap = new Mask(W, H).ell(15, 9, 12, 6).rect(4, 9, 22, 6);
  paint(sp, heap, G.soil, (x, y, m) => (!m.has(x, y - 1) ? 3 : x > 20 ? 1 : 2));
  for (let i = 0; i < 9; i++) {
    const x = 6 + Math.floor(rnd() * 18), y = 5 + Math.floor(rnd() * 8);
    if (heap.has(x, y)) sp.put(x, y, [P.herbst[3], P.gras[3], P.gelb[3], P.rot[3]][i % 4]);
  }
  for (const x of [1, 26]) post(sp, x, 3, 20, 3, G.walnut);
  board(sp, 4, 11, 22, 0, 8, G.walnut);
  board(sp, 4, 16, 22, 0, 4, G.walnut);
  return ret(sp, 15, 20);
});

/** Vogelscheuche im Beet (Pfahl in der Erde, Hut, Strohhände). Anker unten Mitte am Pfahl. */
OBJ.scarecrow = () => obj('scarecrow', () => {
  const W = 24, H = 34, sp = new Sp(W, H), cx = 12;
  const mound = new Mask(W, H).ell(cx, 31, 7, 2.4);
  paint(sp, mound, G.soil, (x, y) => (y < 31 ? 3 : 2));
  post(sp, cx - 1, 9, 32, 3, G.walnut);
  board(sp, 2, 12, 20, 0, 2, G.walnut); // Querstange
  const shirt = new Mask(W, H).rect(7, 12, 10, 9);
  paint(sp, shirt, G.plaid, (x, y) => (y === 12 ? 4 : x < 10 ? 3 : x > 14 ? 1 : (x + y) % 4 < 1 ? 1 : 2));
  for (const [x, dir] of [[1, -1], [22, 1]]) for (let i = 0; i < 4; i++) { sp.put(x + dir * (i % 2), 10 + i, P.gelb[i % 2 ? 2 : 3]); }
  for (const [x, y] of [[8, 21], [11, 21], [14, 21], [9, 22], [13, 22]]) sp.put(x, y, P.gelb[3]);
  const head = new Mask(W, H).ell(cx, 7, 4, 4);
  paint(sp, head, P.leinen, (x, y) => (x < cx - 1 && y < 7 ? 4 : x > cx + 1 ? 2 : 3));
  sp.put(cx - 2, 7, P.dunkel[1]); sp.put(cx + 2, 7, P.dunkel[1]); sp.put(cx - 1, 9, P.rot[1]); sp.put(cx, 9, P.rot[1]); sp.put(cx + 1, 9, P.rot[1]);
  const brim = new Mask(W, H).rect(5, 3, 14, 2);
  paint(sp, brim, G.mustard, (x, y) => (y === 3 ? 4 : 2));
  const crown = new Mask(W, H).rect(8, -0 + 0, 8, 3);
  paint(sp, crown, G.mustard, (x, y) => (y === 0 ? 4 : x > 12 ? 1 : 3));
  for (let x = 8; x < 16; x++) sp.put(x, 2, P.rot[2]);
  return ret(sp, cx, 32);
});

/** Gartenbank (salbeigrün lackiert). Anker unten links. */
OBJ.gbench = (w = 34) => obj(`gbench|${w}`, () => {
  const H = 22, sp = new Sp(w + 2, H);
  for (const x of [3, w - 4]) post(sp, x, 11, H - 2, 3, G.panel);
  for (const x of [3, w - 4]) post(sp, x, 2, 11, 2, G.panel);
  board(sp, 1, 3, w, 0, 3, G.panel);
  board(sp, 1, 7, w, 0, 2, G.panel);
  board(sp, 0, 11, w + 2, 4, 2, G.panel);
  return ret(sp, 0, H - 1);
});

/** Fertige Sprites aus BUILD (Gießkanne, Stiefel …) als Hintergrund-Objekte. */
OBJ.part = (name, v = 0) => obj(`part|${name}|${v}`, () => raw(() => BUILD[name](v)));

/** Lattenzaun (cremeweiß), Länge w, Anker unten links. gate: Lücke [g0, g1) für das Tor. */
OBJ.fence = (w, g0 = -1, g1 = -1) => obj(`fence|${w}|${g0}|${g1}`, () => {
  const H = 17, sp = new Sp(w + 2, H + 1), M = new Mask(sp.w, sp.h);
  const inGate = (x) => x >= g0 && x < g1;
  // Querlatten
  for (const y of [6, 12]) for (let x = 1; x <= w; x++) if (!inGate(x)) M.rect(x, y, 1, 2);
  // Latten mit Spitze
  for (let x = 2; x < w - 1; x += 6) {
    if (inGate(x) || inGate(x + 3)) continue;
    M.rect(x, 3, 3, H - 3).add(x + 1, 2);
  }
  paint(sp, M, G.frame, (x, y, m) => {
    if (y >= 6 && y <= 7 && !m.has(x, 5)) return y === 6 ? 3 : 1;
    if (y >= 12 && y <= 13 && !m.has(x, 11)) return y === 12 ? 3 : 1;
    if (!m.has(x - 1, y)) return 4;
    if (!m.has(x + 1, y)) return 1;
    return y > H - 4 ? 2 : 3;
  });
  // Torpfosten
  if (g0 >= 0) for (const x of [g0 - 3, g1]) {
    const Pm = new Mask(sp.w, sp.h).rect(x, 1, 4, H - 1);
    paint(sp, Pm, G.frame, (xx, yy) => (yy === 1 ? 4 : xx === x ? 3 : xx === x + 3 ? 1 : 2));
    sp.put(x + 1, 0, G.frame[0]); sp.put(x + 2, 0, G.frame[0]);
  }
  return ret(sp, 1, H);
});

/** Busch (Büschel-Stil) mit Blüten, Anker unten Mitte. v: Farbe der Blüten. */
OBJ.bush = (v = 0, w = 30, h = 20) => obj(`bush|${v}|${w}|${h}`, () => {
  const sp = new Sp(w, h), rnd = R('bush' + v + w), cx = w / 2;
  const pal = v % 3 === 2 ? P.laubK : P.laub;
  for (const [dx, dy, rx, ry] of [[-0.25, 0.55, 0.3, 0.42], [0.25, 0.55, 0.3, 0.42], [0, 0.35, 0.36, 0.42]])
    clump(sp, cx + dx * w, dy * h + 1, rx * w, ry * h, pal, rnd, { outline: pal[0], marks: true });
  const fl = [P.rosa, P.weiss, P.gelb, P.lila][v % 4];
  for (let k = 0; k < 5; k++) bloom(sp, Math.round(cx + (rnd() - 0.5) * w * 0.6), Math.round(h * 0.25 + rnd() * h * 0.45), fl);
  return ret(sp, Math.round(cx), h - 1);
});

/** Blumenbüschel am Wegrand (klein). */
OBJ.flowers = (v = 0) => obj(`flowers|${v}`, () => {
  const sp = new Sp(14, 12), rnd = R('fl' + v);
  for (const [x, len, lean] of [[3, 5, -1], [5, 7, 0], [8, 6, 1], [10, 4, 1], [6, 4, -1]]) blade(sp, x, 11, len, lean);
  const fl = [P.rosa, P.weiss, P.gelb, P.lila, P.rot][v % 5];
  for (const [x, y] of [[4, 5], [8, 4], [10, 7]]) bloom(sp, x, y, fl);
  void rnd;
  return ret(sp, 7, 11);
});

// =================================================================================================
//  Teile (Sprites)
// =================================================================================================
export const BUILD = {};
const def = (name, fn) => { BUILD[name] = fn; };
const fin = (o) => o.sp.finish(o.ax, o.ay);

for (const k of Object.keys(TREE_BUILD)) def(k, (v) => TREE_BUILD[k](v));

/** Pflanzschild (Holzstab mit Etikett). */
def('label', (v) => {
  const sp = new Sp(7, 11);
  const M = new Mask(7, 11).rect(3, 4, 1, 7);
  paint(sp, M, P.holz, () => 3);
  const L = new Mask(7, 11).rect(1, 1, 5, 4);
  paint(sp, L, v % 2 ? P.weiss : G.sand, (x, y) => (y === 1 ? 4 : 3));
  const c = [P.rot, P.gras, P.gelb][v % 3];
  sp.put(2, 3, c[2]); sp.put(3, 3, c[2]); sp.put(4, 2, c[1]);
  return sp.finish(3, 10);
});

/** Keimling (zwei Keimblätter). */
def('sprout', (v) => {
  const sp = new Sp(9, 7);
  const st = new Mask(9, 7).rect(4, 3, 1, 4);
  paint(sp, st, P.gras, () => 2, { outline: false });
  for (const [x, y, r] of [[2, 2, P.gras], [6, 2, P.gras]]) leaf(sp, x - (x < 4 ? 0 : 1), y, r);
  if (v % 2) { sp.put(4, 1, P.gras[4]); sp.put(4, 0, P.gras[0]); }
  return sp.finish(4, 6);
});

/** Pflanzschaufel, in der Erde steckend. */
def('trowel', () => {
  const sp = new Sp(8, 12);
  const h = new Mask(8, 12).rect(3, 1, 2, 5);
  paint(sp, h, P.holz, (x) => (x === 3 ? 3 : 2));
  const b = new Mask(8, 12).poly([[2, 6], [6, 6], [5, 11], [3, 11]]);
  paint(sp, b, G.zinc, (x) => (x < 4 ? 4 : 2));
  return sp.finish(4, 10);
});

/** Gießkanne (v 0 Zink, 1 mint, 2 terrakotta-rot). */
def('can', (v) => {
  const W = 20, H = 14, sp = new Sp(W, H), ramp = [G.zinc, G.mint, P.rot][v % 3];
  const spout = new Mask(W, H).line(13, 8, 18, 3, 0.7);
  paint(sp, spout, ramp, () => 2);
  const rose = new Mask(W, H).rect(17, 2, 2, 2);
  paint(sp, rose, ramp, () => 3);
  const body = new Mask(W, H).rect(4, 5, 10, 8);
  paint(sp, body, ramp, (x, y) => (y === 5 ? 4 : x < 6 ? 3 : x > 11 ? 1 : 2));
  const hd = new Mask(W, H);
  for (let a = Math.PI; a <= Math.PI * 2; a += 0.15) hd.add(Math.round(9 + Math.cos(a) * 5), Math.round(5 + Math.sin(a) * 4));
  paint(sp, hd, ramp, () => 2);
  sp.put(1, 9, ramp[0]); sp.put(2, 8, ramp[2]); sp.put(2, 9, ramp[1]); sp.put(3, 8, ramp[2]);
  return sp.finish(9, 13);
});

/** Gummistiefel (gelb/grün). */
def('boots', (v) => {
  const W = 14, H = 12, sp = new Sp(W, H), ramp = v % 2 ? G.mint : P.gelb;
  for (const x0 of [1, 7]) {
    const M = new Mask(W, H).rect(x0 + 1, 1, 4, 8).rect(x0, 8, 6, 3);
    paint(sp, M, ramp, (x, y) => (y === 1 ? 4 : x === x0 + 1 || x === x0 ? 3 : y > 8 ? 1 : 2));
  }
  return sp.finish(7, 11);
});

/** Erntekorb mit Tomaten/Möhren. */
def('harvest', (v) => {
  const W = 18, H = 12, sp = new Sp(W, H), rnd = R('harv' + v);
  const fr = [P.rot, P.herbst, P.gelb][v % 3];
  for (const [x, y] of [[6, 4], [10, 3], [13, 5], [8, 6]]) {
    const M = new Mask(W, H).ell(x, y, 2.4, 2);
    paint(sp, M, fr, (xx, yy, m) => (!m.has(xx - 1, yy - 1) ? 4 : 2));
  }
  sp.put(10, 1, P.gras[3]); sp.put(11, 1, P.gras[2]);
  const b = new Mask(W, H).poly([[2, 6], [16, 6], [14, 11], [4, 11]]);
  paint(sp, b, P.korb, (x, y) => (y === 6 ? 4 : (x + y) % 3 === 0 ? 1 : x < 6 ? 3 : 2));
  void rnd;
  return sp.finish(9, 11);
});

/** Laternenpfahl (schwarz-blau, warmes Glas) – Lichtquelle. */
def('lamppost', () => {
  const W = 11, H = 32, sp = new Sp(W, H);
  const pole = new Mask(W, H).rect(5, 10, 2, 21).rect(3, 29, 6, 2);
  paint(sp, pole, P.dunkel, (x) => (x === 5 ? 4 : 2));
  const cage = new Mask(W, H).rect(2, 2, 8, 8);
  paint(sp, cage, P.dunkel, (x, y) => (y === 2 || y === 9 ? 3 : 1));
  for (let y = 4; y <= 8; y++) for (let x = 3; x <= 8; x++) { const c = x === 5 || x === 6 ? P.lampe[4] : P.lampe[3]; sp.put(x, y, c); sp.glow(x, y, c); }
  for (let x = 1; x <= 10; x++) sp.put(x, 2, P.dunkel[x < 4 ? 4 : 2]);
  sp.put(5, 0, P.dunkel[0]); sp.put(5, 1, P.dunkel[3]); sp.put(6, 1, P.dunkel[2]);
  return sp.finish(5, 31, { halo: { dx: 0, dy: -25, r: 30, rgb: [255, 200, 120], a: 0.4 } });
});

/** Rotkehlchen (sitzt, Anker = Füße). */
def('robin', (v) => {
  const W = 9, H = 8, sp = new Sp(W, H);
  const M = new Mask(W, H).ell(4, 4, 3, 2.6).ell(6, 2.5, 1.8, 1.8);
  paint(sp, M, P.rehbraun, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2));
  for (const [x, y] of [[5, 4], [6, 4], [5, 5], [4, 5]]) sp.put(x, y, P.herbst[2]);
  sp.put(6, 2, P.dunkel[0]); sp.put(8, 3, P.gelb[1]);
  sp.put(1, 3, P.rehbraun[1]); sp.put(0, 3, P.rehbraun[0]);
  sp.put(4, 7, P.dunkel[1]); sp.put(5, 7, P.dunkel[1]);
  if (v) sp.put(6, 2, P.rehbraun[3]); // blinzelt
  return sp.finish(4, 7);
});

/** Gartenbank draußen (Holz). */
def('gbench', () => {
  const W = 30, H = 16, sp = new Sp(W, H);
  const back = new Mask(W, H).rect(2, 1, 26, 3).rect(2, 5, 26, 2);
  paint(sp, back, G.mint, (x, y) => (y === 1 || y === 5 ? 4 : 2));
  board(sp, 1, 8, 28, 2, 2, G.mint);
  for (const x of [3, 25]) post(sp, x, 12, 15, 2, G.mint);
  return sp.finish(15, 15);
});

/** Schubkarre. */
def('barrow', () => {
  const W = 30, H = 17, sp = new Sp(W, H), rnd = R('barrow');
  const tub = new Mask(W, H).poly([[4, 3], [22, 3], [19, 11], [7, 11]]);
  paint(sp, tub, P.rot, (x, y) => (y === 3 ? 4 : x < 9 ? 3 : x > 17 ? 1 : 2));
  for (let x = 6; x <= 20; x++) { sp.put(x, 4, G.soil[2]); sp.put(x, 5, G.soil[1]); }
  clump(sp, 11, 3, 3.5, 2.4, P.laubK, rnd, { marks: false, crescent: 1 });
  const wh = new Mask(W, H).ell(6, 13, 3, 3);
  paint(sp, wh, P.dunkel, (x, y, m) => (!m.has(x - 1, y - 1) ? 4 : 2));
  const hd = new Mask(W, H).line(20, 8, 29, 12, 0.6).rect(17, 11, 1, 5);
  paint(sp, hd, P.holz, () => 2);
  return sp.finish(14, 16);
});

/** Kleiner Busch als Teil (unten an den Ecken des Gartens). */
def('bush', (v) => fin(OBJ.bush(v, 30, 20)));
def('bushs', (v) => fin(OBJ.bush(v + 1, 22, 15)));

export const SZ = {
  label: [7, 11], sprout: [9, 7], trowel: [8, 12], can: [20, 14], boots: [14, 12], harvest: [18, 12],
  lamppost: [11, 32], robin: [9, 8], gbench: [30, 16], barrow: [30, 17], bush: [30, 20], bushs: [22, 15],
};
