// Gewächshaus – Sprites (Teile, Tiere, Vordergrund). Zeichnet Sitzecke, Wasserfass, Werkzeug,
// Rankhilfen, Kaltbeet, Vogelscheuche, Katze, Spatzen und Vordergrund-Grün per PixelArt.
// Layout und Böden liegen in gewaechshaus.js.
import { PixelArt, OUTLINE, SHADE, BASE, LIGHT, HIGH, trap, fin } from '../scenekit/draw.js';

export const HX = {
  iron: ['#1c2a24', '#2c4036', '#3f5a4c', '#5a7a68', '#86a692'],
  ginger: ['#4a1e0e', '#8a3e18', '#c4642a', '#e08a44', '#f4b878'],
  sparrow: ['#3a2a1e', '#5e4632', '#866a4a', '#a88a64', '#cdb48e'],
  zinc: ['#3a4448', '#66747a', '#8e9ca0', '#b4c0c2', '#dae2e2'],
  oak: ['#2e1c12', '#553420', '#7a4c2e', '#9a6a42', '#b88a5c'],
  wicker: ['#5a3c1c', '#9a6a34', '#c8944c', '#e0b46c', '#f2d494'],
  glass: ['#4c6a6a', '#86aaa6', '#b4d2cc', '#d8ece6', '#f6fffc'],
  bamboo: ['#4a3a14', '#8a7226', '#b89a3e', '#d8be5c', '#eedc8a'],
  denim: ['#1c2a4a', '#30487a', '#4a6aa4', '#6e8ec4', '#9ab4de'],
  straw: ['#6a5030', '#b49460', '#d8bc84', '#ecd8a8', '#f8f0d0'],
  fern: ['#12301c', '#1e4a2a', '#2e6a38', '#468c46', '#6cae58'],
};

// Sprite-Maße [w, h] (für Boxen)
export const SZ2 = {
  teatable: [26, 24], stool: [10, 11], catbed: [20, 8], waterbarrel: [22, 28], toolbucket: [24, 34],
  tepee: [22, 44], coldframe: [36, 17], scarecrow: [20, 34], compost: [24, 18],
};

/** Quadratische Kurve (Wedel): Punkte von (x0,y0) über Kontrollpunkt (cx,cy) nach (x1,y1). */
function curve(x0, y0, cx, cy, x1, y1, n = 20) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    out.push([u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1, t]);
  }
  return out;
}

export const ART = {
  /** Kleiner Bistrotisch mit Decke, Teekanne, Tassen und Kerze. */
  teatable() {
    const a = new PixelArt(26, 24);
    const leg = a.layer(HX.iron, { outline: false, shading: false });
    leg.line(7, 12, 5, 23, LIGHT).line(19, 12, 21, 23, SHADE).line(13, 13, 13, 23, BASE);
    leg.line(4, 23, 7, 23, BASE).line(19, 23, 22, 23, SHADE).line(11, 23, 15, 23, BASE);
    const top = a.layer('cream');
    top.ellipse(13, 9, 11, 3.6);
    const cl = a.layer('petal_red', { outline: false, shading: false });
    for (let y = 6; y <= 12; y++) for (let x = 3; x <= 23; x++) {
      const dx = (x + 0.5 - 13) / 11, dy = (y + 0.5 - 9) / 3.6;
      if (dx * dx + dy * dy < 0.82 && (x + y * 2) % 5 === 0) cl.set(x, y, LIGHT);
    }
    const pot = a.layer('terracotta');
    pot.ellipse(9, 6, 3.4, 2.6);
    a.layer('terracotta', { outline: false, shading: false }).line(12, 5, 14, 3, LIGHT).set(9, 3, HIGH).set(8, 4, LIGHT);
    a.layer('terracotta', { outline: false, shading: false }).set(5, 5, SHADE).set(5, 6, SHADE);
    a.layer('petal_white').rect(15, 7, 3, 2);
    a.layer('petal_white').rect(19, 9, 3, 2);
    a.layer('petal_yellow', { outline: false, shading: false }).set(16, 7, LIGHT).set(20, 9, LIGHT);
    a.layer('cream').rect(13, 4, 1, 3);
    a.layer('lamp', { outline: false, shading: false, glow: true }).set(13, 3, HIGH).set(13, 2, LIGHT);
    return fin(a, 13, 23);
  },
  stool(v = 0) {
    const a = new PixelArt(10, 11);
    const leg = a.layer('wood', { outline: false, shading: false });
    leg.line(2, 4, 1, 10, SHADE).line(7, 4, 8, 10, SHADE).line(4, 5, 4, 10, LIGHT);
    a.layer(v % 2 ? 'wood' : 'petal_red').ellipse(5, 3, 4.4, 2.2);
    a.layer(v % 2 ? 'wood' : 'petal_red', { outline: false, shading: false }).set(3, 2, HIGH).set(4, 2, LIGHT);
    return fin(a, 5, 10);
  },
  catbed() {
    const a = new PixelArt(20, 8);
    a.layer(HX.wicker).ellipse(10, 4.5, 9.2, 3.4);
    const w = a.layer(HX.wicker, { outline: false, shading: false });
    for (let x = 2; x <= 17; x++) w.set(x, 6, x % 2 ? SHADE : BASE);
    a.layer('petal_blue', { outline: false, shading: false }).ellipse(10, 3.6, 7, 2, BASE);
    a.layer('petal_blue', { outline: false, shading: false }).line(4, 3, 9, 2, LIGHT);
    return fin(a, 10, 7);
  },
  /** Rote Katze, eingerollt (Bildfolge: Atmen, Ohr zuckt, Schwanzspitze). */
  catsleep(v = 0) {
    const a = new PixelArt(16, 11);
    const up = v === 1 ? 1 : 0;
    const b = a.layer(HX.ginger);
    b.ellipse(9, 7 - up * 0.5, 5.6, 3 + up * 0.6);
    const h = a.layer(HX.ginger);
    h.ellipse(4, 7, 2.5, 2.2);
    h.set(2, 4).set(3, 4).set(6, 4 - (v === 2 ? 1 : 0)).set(5, 4);
    const t = a.layer(HX.ginger);
    t.line(5, 9, 10, 10, LIGHT).line(10, 10, 14, 8, BASE);
    if (v === 2) t.set(14, 7).set(15, 6);
    const st = a.layer(HX.ginger, { outline: false, shading: false });
    for (const x of [8, 10, 12]) st.set(x, 4 + 1 - up, SHADE).set(x, 5 + 1 - up, SHADE);
    a.layer('dark', { outline: false, shading: false }).set(2, 7, v === 1 ? LIGHT : HIGH).set(3, 7, v === 1 ? LIGHT : HIGH);
    a.layer('petal_pink', { outline: false, shading: false }).set(3, 8, LIGHT).set(3, 5, LIGHT);
    return fin(a, 8, 10);
  },
  /** Spatz (0 aufrecht, 1 pickt, 2 schaut), Anker = Füße. */
  sparrow(v = 0) {
    const a = new PixelArt(10, 8);
    const b = a.layer(HX.sparrow);
    const dy = v === 1 ? 1 : 0;
    b.ellipse(4.5, 4 + dy * 0.4, 2.8, 2.2);
    b.ellipse(v === 1 ? 7.5 : 6.5, 2.5 + dy * 1.5, 1.7, 1.6);
    b.set(1, 4).set(0, 5);
    a.layer(HX.sparrow, { outline: false, shading: false }).set(4, 3, HIGH).set(5, 4, LIGHT).set(3, 5, SHADE);
    a.layer('petal_yellow', { outline: false, shading: false }).set(v === 1 ? 9 : 8, 3 + dy, LIGHT);
    a.layer('dark', { outline: false, shading: false }).set(v === 1 ? 8 : 7, 2 + dy, HIGH).set(4, 7, LIGHT).set(5, 7, LIGHT);
    return fin(a, 4, 7);
  },
  waterbarrel() {
    const a = new PixelArt(22, 28);
    const b = a.layer(HX.oak, { shading: false });
    for (let y = 5; y <= 26; y++) for (let x = 2; x <= 17; x++) b.set(x, y, x === 2 || x === 3 ? LIGHT : x >= 16 ? SHADE : (x % 4 === 1 ? SHADE : BASE));
    const hoop = a.layer('dark', { outline: false, shading: false });
    for (const y of [8, 15, 23]) for (let x = 2; x <= 17; x++) hoop.set(x, y, x < 7 ? HIGH : LIGHT);
    const wt = a.layer('bw_skyblue', { outline: false, shading: false });
    for (let x = 3; x <= 16; x++) wt.set(x, 4, x < 8 ? HIGH : LIGHT).set(x, 5, BASE);
    const lid = a.layer(HX.oak, { outline: false, shading: false });
    for (let x = 2; x <= 17; x++) lid.set(x, 3, HIGH);
    const z = a.layer(HX.zinc);
    z.rect(17, 19, 4, 2);
    z.rect(19, 21, 2, 3);
    a.layer(HX.zinc, { outline: false, shading: false }).set(17, 19, HIGH).set(20, 23, SHADE);
    a.layer('bw_skyblue', { outline: false, shading: false }).set(20, 25, LIGHT).set(20, 26, BASE);
    return fin(a, 10, 27);
  },
  /** Zinkeimer mit Spaten, Rechen und Hacke. */
  toolbucket() {
    const a = new PixelArt(24, 34);
    const hd = a.layer('wood', { outline: false, shading: false });
    hd.line(8, 24, 7, 6, LIGHT).line(9, 24, 8, 6, SHADE);
    hd.line(14, 24, 15, 9, LIGHT).line(15, 24, 16, 9, SHADE);
    hd.line(19, 24, 18, 11, LIGHT).line(20, 24, 19, 11, SHADE);
    const sp = a.layer(HX.zinc);
    sp.rect(5, 3, 5, 2); // D-Griff
    const rk = a.layer(HX.zinc);
    rk.rect(12, 6, 7, 2);
    for (const x of [12, 14, 16, 18]) rk.set(x, 5);
    const ho = a.layer(HX.zinc);
    ho.rect(16, 8, 4, 2).set(20, 9).set(21, 10);
    const bk = a.layer(HX.zinc, { shading: false });
    for (let y = 22; y <= 32; y++) {
      const hw = 8 + Math.round((y - 22) * -0.25);
      for (let x = 12 - hw; x < 12 + hw; x++) bk.set(x, y, x < 12 - hw + 3 ? LIGHT : x > 12 + hw - 4 ? SHADE : BASE);
    }
    const rim = a.layer(HX.zinc, { outline: false, shading: false });
    for (let x = 4; x < 20; x++) rim.set(x, 22, HIGH).set(x, 26, SHADE);
    return fin(a, 12, 33);
  },
  /** Rankhilfe aus Bambusstäben mit Bohnen- oder Wickenranken (v 0 Bohne, 1 Wicke). */
  tepee(v = 0) {
    const a = new PixelArt(22, 44);
    const p = a.layer(HX.bamboo, { outline: false, shading: false });
    p.line(3, 43, 11, 3, LIGHT).line(4, 43, 12, 3, BASE);
    p.line(19, 43, 11, 3, SHADE).line(18, 43, 10, 3, BASE);
    p.line(11, 41, 11, 3, BASE);
    for (const y of [12, 22, 32]) { p.set(Math.round(11 - (y - 3) * 0.2), y, HIGH); }
    a.layer('cream', { outline: false, shading: false }).rect(9, 8, 5, 1, LIGHT).set(10, 9, BASE);
    const lv = a.layer('leaf', { outline: false, shading: false });
    for (let y = 38; y >= 12; y -= 3) {
      const k = (38 - y) / 3, off = Math.round((43 - y) * 0.2);
      const x = k % 2 ? 11 - off + 1 : 11 + off - 2;
      lv.rect(x - 1, y, 2, 2, k % 3 ? BASE : LIGHT).set(x - 2 + (k % 2) * 3, y + 1, SHADE);
    }
    const fl = a.layer(v ? 'petal_pink' : 'petal_red', { outline: false, shading: false });
    for (const [x, y] of [[8, 30], [14, 24], [9, 18], [13, 36], [11, 14]]) fl.set(x, y, LIGHT).set(x + 1, y, BASE);
    return fin(a, 11, 43);
  },
  /** Kaltbeet: Holzkasten mit schrägem Glasdeckel. */
  coldframe() {
    const a = new PixelArt(36, 17);
    const bx = a.layer('wood', { shading: false });
    for (let y = 9; y <= 15; y++) for (let x = 1; x <= 34; x++) bx.set(x, y, y === 9 ? HIGH : (y - 10) % 3 === 2 ? SHADE : x === 1 ? LIGHT : x === 34 ? SHADE : BASE);
    const gl = a.layer(HX.glass, { outline: false, shading: false });
    for (let y = 2; y <= 8; y++) for (let x = 3; x <= 32; x++) gl.set(x, y, y === 2 ? LIGHT : (x + y * 2) % 11 < 2 ? HIGH : BASE);
    const fr = a.layer('wood', { outline: false, shading: false });
    for (let x = 2; x <= 33; x++) fr.set(x, 1, LIGHT).set(x, 9, BASE);
    for (const x of [2, 12, 22, 33]) for (let y = 1; y <= 9; y++) fr.set(x, y, x < 10 ? LIGHT : SHADE);
    const gr = a.layer('leaf', { outline: false, shading: false });
    for (let x = 4; x <= 31; x += 3) gr.set(x, 7, x % 2 ? LIGHT : BASE).set(x + 1, 8, SHADE);
    a.layer('dark', { outline: false, shading: false }).rect(2, 16, 33, 1, LIGHT);
    return fin(a, 18, 16);
  },
  scarecrow() {
    const a = new PixelArt(20, 34);
    const pl = a.layer('wood', { outline: false, shading: false });
    pl.line(10, 13, 10, 33, BASE).line(9, 13, 9, 33, LIGHT);
    pl.line(1, 16, 19, 16, BASE).line(1, 15, 19, 15, LIGHT);
    const sh = a.layer(HX.denim);
    sh.rect(6, 14, 9, 8);
    a.layer('petal_yellow', { outline: false, shading: false }).rect(8, 17, 3, 3, BASE).set(8, 17, LIGHT);
    const st = a.layer(HX.straw, { outline: false, shading: false });
    for (const [x, y] of [[0, 15], [0, 17], [1, 18], [19, 15], [19, 17], [18, 18], [7, 23], [9, 24], [12, 23], [10, 23]]) st.set(x, y, LIGHT).set(x + (x < 10 ? 1 : -1), y, BASE);
    const hd = a.layer(HX.straw);
    hd.ellipse(10, 9.5, 3.2, 3.2);
    a.layer('dark', { outline: false, shading: false }).set(9, 9, HIGH).set(12, 9, HIGH).set(10, 11, LIGHT).set(11, 11, LIGHT);
    const hat = a.layer('wood');
    hat.ellipse(10, 6.4, 6.4, 1.6);
    hat.rect(7, 1, 6, 5);
    a.layer('petal_red', { outline: false, shading: false }).rect(7, 5, 6, 1, BASE);
    a.layer('petal_yellow', { outline: false, shading: false }).set(13, 4, LIGHT);
    return fin(a, 10, 33);
  },
  compost() {
    const a = new PixelArt(24, 18);
    const sl = a.layer('wood', { shading: false });
    for (let y = 7; y <= 16; y++) for (let x = 1; x <= 22; x++) sl.set(x, y, (y - 7) % 3 === 2 ? SHADE : x === 1 ? LIGHT : x === 22 ? SHADE : (x % 5 === 3 ? BASE : LIGHT));
    const heap = a.layer('gh_earth');
    heap.ellipse(12, 6, 10, 3.2);
    const lf = a.layer('leaf', { outline: false, shading: false });
    for (const [x, y] of [[6, 4], [10, 3], [15, 4], [18, 5], [9, 6]]) lf.set(x, y, LIGHT).set(x + 1, y, BASE);
    const pe = a.layer('petal_orange', { outline: false, shading: false });
    pe.set(13, 4, LIGHT).set(14, 5, BASE);
    return fin(a, 12, 17);
  },
  // --- Vordergrund (ragt ins Bild) ---------------------------------------------------
  /** Palmwedel von unten (Anker: unten Mitte). */
  fgpalm(v = 0) {
    const a = new PixelArt(46, 34);
    const fr = a.layer(HX.fern);
    const fronds = v % 2
      ? [[23, 33, 10, 8, 3, 18], [23, 33, 20, 2, 18, 4], [23, 33, 36, 6, 43, 20]]
      : [[23, 33, 8, 14, 2, 24], [23, 33, 15, 4, 10, 6], [23, 33, 31, 3, 36, 8], [23, 33, 40, 14, 44, 26]];
    for (const [x0, y0, cx, cy, x1, y1] of fronds) {
      const pts = curve(x0, y0, cx, cy, x1, y1, 24);
      pts.forEach(([x, y, t], i) => {
        fr.set(x, y);
        if (i < 4) return;
        const nx = i + 1 < pts.length ? pts[i + 1][0] - x : 0, ny = i + 1 < pts.length ? pts[i + 1][1] - y : -1;
        const len = Math.hypot(nx, ny) || 1, px = -ny / len, py = nx / len;
        const ll = 3.4 * (1 - t * 0.5);
        if (i % 2 === 0) { fr.set(x + px * ll, y + py * ll); fr.set(x + px * ll * 0.5, y + py * ll * 0.5); }
        else { fr.set(x - px * ll, y - py * ll); fr.set(x - px * ll * 0.5, y - py * ll * 0.5); }
      });
    }
    return fin(a, 23, 33);
  },
  /** Topf mit großen Blättern am unteren Rand (Anker: unten Mitte). */
  fgpot(v = 0) {
    const a = new PixelArt(34, 36);
    const lv = a.layer(v % 2 ? 'leaf' : 'leaf_deep');
    const leaves = v % 2
      ? [[10, 14, 5.5, 3.6], [17, 8, 5, 3.4], [24, 13, 5.5, 3.6], [6, 20, 4.4, 3], [28, 20, 4.4, 3], [17, 16, 4.6, 3.4]]
      : [[8, 16, 6, 3.8], [17, 9, 5.6, 4], [26, 15, 6, 3.8], [12, 22, 5, 3.2], [23, 22, 5, 3.2]];
    for (const [x, y, rx, ry] of leaves) lv.ellipse(x, y, rx, ry);
    const vn = a.layer(v % 2 ? 'leaf' : 'leaf_deep', { outline: false, shading: false });
    for (const [x, y] of leaves) vn.line(17, 27, x, y, SHADE);
    const pt = a.layer(v % 2 ? ['#24324a', '#41587a', '#5e7aa0', '#86a2c4', '#b6cce2'] : 'terracotta');
    trap(pt, 17, 26, 35, 16, 11);
    const rim = a.layer(v % 2 ? ['#24324a', '#41587a', '#5e7aa0', '#86a2c4', '#b6cce2'] : 'terracotta', { outline: false, shading: false });
    for (let x = 9; x <= 24; x++) rim.set(x, 26, HIGH).set(x, 27, LIGHT);
    return fin(a, 17, 35);
  },
  /** Hängende Ranke von oben (Anker: oben Mitte, ay = 0). */
  fgvine(v = 0) {
    const a = new PixelArt(16, 36);
    const st = a.layer('stem', { outline: false, shading: false });
    const len = 24 + (v % 2) * 8;
    for (let y = 0; y < len; y++) st.set(8 + Math.round(Math.sin(y / 5 + v) * 2), y, y % 3 ? BASE : SHADE);
    const lv = a.layer('leaf_deep');
    for (let y = 4; y < len; y += 5) {
      const x = 8 + Math.round(Math.sin(y / 5 + v) * 2), side = (y / 5) % 2 ? 1 : -1;
      lv.ellipse(x + side * 3, y + 1, 2.8, 2);
    }
    lv.ellipse(8 + Math.round(Math.sin(len / 5 + v) * 2), len + 1, 2.2, 2.4);
    return fin(a, 8, 0);
  },
  /** Blattzweig von der Seite (Anker: unten Mitte; Seiten-Slots spiegeln). */
  fgsprig(v = 0) {
    const a = new PixelArt(34, 20);
    const st = a.layer('stem', { outline: false, shading: false });
    const pts = curve(0, 12 + v, 14, 4, 30, 14, 20);
    pts.forEach(([x, y]) => st.set(x, y, BASE));
    const lv = a.layer('leaf_deep');
    pts.forEach(([x, y], i) => { if (i % 3 === 1) lv.ellipse(x + 1, y + (i % 2 ? -3 : 3), 3.4, 2.2); });
    lv.ellipse(31, 15, 3, 2.2);
    return fin(a, 17, 19);
  },
};
