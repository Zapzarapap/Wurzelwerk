// Blumenwiese – Zeichenwerkzeug (Kopie von wald_kit.js, eigene Palette) für den Stil „Cozy Chunky“ (art/STYLE2.md).
//
// Alles Sichtbare besteht aus Masken (Formen), die mit einer 5er-Rampe gefüllt werden:
//   Outline = dunkelste Farbe der Rampe, 3–4 Töne Cell-Shading, Licht oben links.
// Keine Körnung, kein Dithering. Die Funktionen sind rein (laufen auch in Node).
import { hexToRgb } from '../palette.js';
import { makeCanvas } from '../pixelart.js';
import { rng } from '../scenekit/rng.js';

const hx = (a) => a.map(hexToRgb);

/** Wiesenpalette: Rampen [outline, shade, base, light, highlight] aus art/STYLE2.md (lokal definiert). */
export const P = {
  gras: hx(['#24543a', '#3a8244', '#62ad48', '#8fcf5a', '#c1ec7c']),
  laub: hx(['#1b4a3a', '#2b7a4b', '#3f9e4f', '#62c256', '#9be06a']),
  laubK: hx(['#1a3b4a', '#25695f', '#2f8f6a', '#4fb585', '#86d6a0']),
  fichte: hx(['#173b52', '#1f6a78', '#2f8f86', '#4fb5a4', '#86d6bf']),
  fichteL: hx(['#3c2d52', '#5a4a6e', '#3c8a5a', '#78c77a', '#a8e090']),
  herbst: hx(['#7a2e22', '#b8532a', '#e0803a', '#f0a64e', '#f8cf74']),
  stamm: hx(['#3a2430', '#6e3d2e', '#96593a', '#b87a4c', '#d9a066']),
  stein: hx(['#2e2d3e', '#5c5c6e', '#86868f', '#adadb4', '#d6d6d8']),
  moos: hx(['#1f4a30', '#3a7a3a', '#6aa83e', '#98cc52', '#c4e872']),
  weg: hx(['#5a3434', '#8f5e48', '#b4805e', '#cfa07a', '#e6c398']),
  wasser: hx(['#1c4e72', '#2f86a8', '#3fb2d0', '#7ad6e8', '#c8f4f6']),
  terra: hx(['#4e2828', '#8e4a30', '#b9683a', '#d98a4c', '#f0b070']),
  ziegel: hx(['#34283e', '#5c4660', '#7e5f6a', '#a77a76', '#c99a86']),
  holz: hx(['#3e2a2c', '#7a4a38', '#a8683f', '#cf8f55', '#ecb878']),
  schnitt: hx(['#6e3d2e', '#cf8f55', '#e8b676', '#f4d29a', '#fbe8be']),
  putz: hx(['#4c3c48', '#9a8a8a', '#cdbfae', '#e8dcc6', '#f8f0dc']),
  rot: hx(['#5a1830', '#a82a3c', '#e04a4a', '#f47a64', '#fcb494']),
  gelb: hx(['#6a4614', '#c98a1e', '#f0be3a', '#f8dc6a', '#fdf2a8']),
  weiss: hx(['#5e587a', '#aaa4c4', '#dcd8ec', '#f4f2fa', '#ffffff']),
  lila: hx(['#3c2468', '#7a4cac', '#a878d4', '#c8a0ec', '#e6ccfa']),
  blau: hx(['#1c2a5a', '#2f3f8f', '#4a5cc0', '#7a80e0', '#b4b8f4']),
  rosa: hx(['#5a2238', '#b0507a', '#e07ca0', '#f4a8c4', '#fcd6e4']),
  lampe: hx(['#6a4a14', '#d89a30', '#ffcf6a', '#ffe9a0', '#fffbe0']),
  rehbraun: hx(['#4a2a1c', '#8a5430', '#b8804a', '#d8a468', '#f0c890']),
  fuchs: hx(['#5a2418', '#b0501e', '#e07a30', '#f4a860', '#fcd8a0']),
  eule: hx(['#3c2d40', '#6a5a62', '#947c74', '#b8a08c', '#dcc8ae']),
  dunkel: hx(['#1c1626', '#2e2438', '#443850', '#5e5068', '#82748c']),
  korb: hx(['#5a3418', '#9a6430', '#c8924a', '#e0b468', '#f4d890']),
  leinen: hx(['#6a5a5c', '#b8a8a4', '#dccfc6', '#f2e8de', '#fffaf2']),
  glut: hx(['#7a2a14', '#d4521e', '#f08a2a', '#ffc050', '#fff0a0']),
  leucht: hx(['#0e4a46', '#1a8078', '#38c8b0', '#7aecd0', '#d4fff0']),
  // --- Wiese (eigene Rampen) ---
  wiese: hx(['#2a5a36', '#4a9446', '#6ebe4e', '#98d85e', '#cdf284']),       // Wiesengras, etwas gelber/heller als im Wald
  hecke: hx(['#183e36', '#22644c', '#2e8452', '#4aa65a', '#7cc86c']),       // Hecken (kühler, dichter)
  schiefer: hx(['#2a2040', '#463a62', '#5e5080', '#7a6c9c', '#9e90bc']),    // lila Schieferdach (Referenz 7)
  scheune: hx(['#4a1c26', '#8a2e30', '#b4443a', '#d4664a', '#ec9270']),     // rote Scheune
  weizen: hx(['#6a4818', '#b4842c', '#e0b446', '#f2d06a', '#fbeaa4']),      // Weizen/Ähren
  heu: hx(['#5e4a1e', '#a48a3a', '#ceb45a', '#e6cf7e', '#f6e8b2']),         // Heuballen
  orange: hx(['#6a2a14', '#c25a1e', '#f0862e', '#f8ac52', '#fdd890']),
  kirsche: hx(['#4a1224', '#8e1e34', '#c82e44', '#ec5a5e', '#fca0a0']),
  birne: hx(['#4a4a14', '#8a9a24', '#bcd03c', '#dce864', '#f4f8a8']),
  pflaume: hx(['#2a1a48', '#4a2e78', '#6e48a8', '#9a72cc', '#c8a8ec']),
  farbe_blau: hx(['#1e3450', '#36608a', '#5a8cb8', '#86b4d8', '#c0dcf0']), // gestrichenes Holz (Bienenkasten, Vogelhaus)
  creme: hx(['#5e4e4a', '#b4a08c', '#e4d4b8', '#f4ead4', '#fffaee']),
  huegel1: hx(['#3e7a6a', '#6aa890', '#8cc4a6', '#a8d8b8', '#c6ead0']),     // ferne Hügel (bläulich)
  huegel2: hx(['#3e7a48', '#62a456', '#82c260', '#a2d670', '#c4ea8a']),     // mittlere Hügel
};
export const SHADOW = [91, 84, 112]; // Bodenschatten-Farbe (grau-lila, STYLE2 Regel 6)

export const mixc = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)];
const clampT = (t) => Math.max(1, Math.min(4, t));

/** RGBA-Pixelpuffer eines Sprites (+ optionale Leucht-Ebene). */
export class Sp {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.gd = null; }
  put(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = (y * this.w + x) * 4;
    this.d[i] = c[0]; this.d[i + 1] = c[1]; this.d[i + 2] = c[2]; this.d[i + 3] = 255;
  }
  /** nur auf leere Pixel */
  under(x, y, c) { if (!this.on(x, y)) this.put(x, y, c); }
  on(x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 0; }
  /** vorhandenes Pixel zur Farbe mischen */
  tint(x, y, c, t) {
    x = Math.round(x); y = Math.round(y);
    if (!this.on(x, y)) return;
    const i = (y * this.w + x) * 4;
    this.d[i] = Math.round(this.d[i] + (c[0] - this.d[i]) * t); this.d[i + 1] = Math.round(this.d[i + 1] + (c[1] - this.d[i + 1]) * t); this.d[i + 2] = Math.round(this.d[i + 2] + (c[2] - this.d[i + 2]) * t);
  }
  /** Leuchtendes Pixel (Fenster, Laterne, Glut): bleibt nachts hell */
  glow(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.gd ||= new Uint8ClampedArray(this.w * this.h * 4);
    const i = (y * this.w + x) * 4;
    this.gd[i] = c[0]; this.gd[i + 1] = c[1]; this.gd[i + 2] = c[2]; this.gd[i + 3] = 255;
  }
  /** → Sprite {img, glow, ax, ay, halo?} (Browser). */
  finish(ax, ay, extra = {}) {
    const mk = (data) => {
      const cv = makeCanvas(this.w, this.h), ctx = cv.getContext('2d');
      const id = ctx.createImageData(this.w, this.h);
      id.data.set(data);
      ctx.putImageData(id, 0, 0);
      return cv;
    };
    return { img: mk(this.d), glow: this.gd ? mk(this.gd) : null, ax, ay, ...extra };
  }
}

/** Form (Maske) in Sprite-Koordinaten. */
export class Mask {
  constructor(w, h) { this.w = w; this.h = h; this.a = new Uint8Array(w * h); }
  has(x, y) { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < this.w && y < this.h && this.a[y * this.w + x] === 1; }
  add(x, y) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = 1; return this; }
  del(x, y) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.a[y * this.w + x] = 0; return this; }
  ell(cx, cy, rx, ry) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / Math.max(rx, 0.5), dy = (y + 0.5 - cy) / Math.max(ry, 0.5);
        if (dx * dx + dy * dy <= 1) this.add(x, y);
      }
    return this;
  }
  rect(x, y, w, h) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.add(x + i, y + j); return this; }
  /** Strecke mit Dicke (Scheibe je Schritt) */
  line(x0, y0, x1, y1, r = 0.6) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1) * 2;
    for (let i = 0; i <= n; i++) this.ell(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, r, r);
    return this;
  }
  /** Polygon (Scanline) */
  poly(pts) {
    let y0 = Infinity, y1 = -Infinity;
    for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= yy && by > yy) || (by <= yy && ay > yy)) xs.push(ax + ((yy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((p, q) => p - q);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.add(x, y);
    }
    return this;
  }
  union(o) { for (let i = 0; i < this.a.length; i++) if (o.a[i]) this.a[i] = 1; return this; }
  minus(o) { for (let i = 0; i < this.a.length; i++) if (o.a[i]) this.a[i] = 0; return this; }
  each(fn) { for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.a[y * this.w + x]) fn(x, y); }
  bounds() {
    let x0 = Infinity, y0 = Infinity, x1 = -1, y1 = -1;
    this.each((x, y) => { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); });
    return { x0, y0, x1, y1 };
  }
  /** Zeilenweise Spanne (kleinstes/größtes y) je Spalte */
  colSpan(x) { let a = -1, b = -1; for (let y = 0; y < this.h; y++) if (this.a[y * this.w + x]) { if (a < 0) a = y; b = y; } return [a, b]; }
}

// --- Tonfunktionen (Cell-Shading, Licht oben links) ------------------------------------

/** Rand-Licht: heller Saum oben links, dunkler Saum unten rechts (k = Saumbreite). */
export const rimTone = (k = 2, hi = true) => (x, y, M) => {
  const l = !M.has(x - 1, y - 1) || (k > 1 && !M.has(x - k, y - k)), d = !M.has(x + 1, y + 1) || (k > 1 && !M.has(x + k, y + k));
  if (hi && !M.has(x - 1, y - 1) && !M.has(x, y - 1) && !M.has(x - 1, y)) return 4;
  if (l && !d) return 3;
  if (d && !l) return 1;
  return 2;
};
/** Gleicher Ton überall */
export const flat = (t) => () => t;

/**
 * Maske füllen: Outline (1 px, ramp[0] oder o.outline) außen herum, danach Töne.
 * tone(x, y, M) → 0..4 (Rampenindex) oder [r,g,b]. o.outline === false: ohne Umriss.
 */
export function paint(sp, M, ramp, tone = rimTone(2), o = {}) {
  if (o.outline !== false) {
    const oc = o.outline || ramp[0];
    M.each((x, y) => {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!M.has(nx, ny)) sp.put(nx, ny, oc);
      }
    });
  }
  const sh = o.shift || 0;
  M.each((x, y) => {
    let t = tone(x, y, M);
    if (typeof t === 'number') { if (sh) t = clampT(t + sh); t = ramp[t]; }
    sp.put(x, y, t);
  });
}

/**
 * Blattklumpen: Ellipse mit Ausbuchtungen (Zacken), Licht-Sichel oben links, Schattensichel unten rechts,
 * dazu ein paar Blattbögen. Zeichnet mit Outline. → Maske.
 */
export function clump(sp, cx, cy, rx, ry, ramp, rnd, { shift = 0, bumps = null, marks = true, outline = null, crescent = 3 } = {}) {
  const M = new Mask(sp.w, sp.h);
  // Blattklumpen-Umriss: Ellipse, deren Rand wie eine Wolke gescallopt ist (Spitzen nach innen zwischen den Bögen)
  const per = Math.PI * (rx + ry), nsc = Math.max(5, Math.round(per / (bumps ? 4.2 : 4.6))), ph = rnd() * 6.28, amp = Math.min(0.22, 3.2 / Math.max(rx, ry) + 0.06);
  const ph2 = rnd() * 6.28;
  for (let y = Math.floor(cy - ry * 1.3); y <= Math.ceil(cy + ry * 1.3); y++)
    for (let x = Math.floor(cx - rx * 1.3); x <= Math.ceil(cx + rx * 1.3); x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, d = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
      const lim = 1 - amp + amp * Math.abs(Math.sin((nsc * th) / 2 + ph)) * 1.6 + 0.05 * Math.sin(3 * th + ph2);
      if (d <= lim) M.add(x, y);
    }
  const c = crescent;
  paint(sp, M, ramp, (x, y, m) => {
    const a1 = !m.has(x - 1, y - 1), a3 = !m.has(x - c, y - c), b3 = !m.has(x + c, y + c), b1 = !m.has(x + 1, y + 1);
    if (a1 && !m.has(x, y - 1) && !m.has(x - 1, y)) return 4;
    if (a3 && !b3) return 3;
    if (b3 && !a3) return 1;
    if (b1 && !a1 && b3) return 1;
    return 2;
  }, { shift, outline: outline || undefined });
  if (marks) {
    // Blattbögen: kleine dunkle Bögen im Mittelton, helle Tupfer im Licht
    const b = M.bounds();
    const cnt = Math.max(2, Math.round((rx * ry) / 38));
    for (let k = 0; k < cnt; k++) {
      const x = Math.round(b.x0 + 2 + rnd() * (b.x1 - b.x0 - 4)), y = Math.round(b.y0 + 3 + rnd() * (b.y1 - b.y0 - 5));
      if (!M.has(x, y) || !M.has(x + 2, y + 1) || !M.has(x - 1, y - 1) || !M.has(x + 3, y + 2)) continue;
      const lit = (x - cx) / rx + (y - cy) / ry < -0.1;
      if (lit) { sp.put(x, y, ramp[clampT(3 + shift)]); sp.put(x + 1, y, ramp[clampT(3 + shift)]); sp.put(x - 1, y + 1, ramp[clampT(3 + shift)]); }
      else { sp.put(x, y, ramp[clampT(1 + shift)]); sp.put(x + 1, y + 1, ramp[clampT(1 + shift)]); sp.put(x + 2, y + 1, ramp[clampT(1 + shift)]); }
    }
  }
  return M;
}

/** Bodenschatten-Ellipse unter ein Sprite (leicht, 35 %): als halbtransparent gemischte Pixel NICHT möglich → wird im Boden gemalt. */

export { rng };
