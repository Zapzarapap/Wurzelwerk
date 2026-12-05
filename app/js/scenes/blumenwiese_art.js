// Blumenwiese – Kunst (v0.6): Wiesenboden (Kachel-Cache), Horizont mit Dunst, Bodenflecken
// und alle neuen Sprites (Deko-Gruppen, Vordergrund, Tiere). Die Szenenlogik steht in blumenwiese.js.
import { PixelArt, OUTLINE, SHADE, BASE, LIGHT, HIGH, C, rgbRamp, mix, fin, ditherPick } from '../scenekit/draw.js';
import { noise, int, vnoise, vrow, bayer, rng } from '../scenekit/rng.js';
import { tileLayer } from '../scenekit/ground.js';

export const SEED = 7151;

// --- Rampen ----------------------------------------------------------------------------------
export const HX = {
  straw: ['#5a3c14', '#9a7030', '#c89a48', '#e2bc6a', '#f4dc98'],
  roof: ['#3a1e1c', '#6e3428', '#9a4a34', '#c06a48', '#de9468'],
  darkwood: ['#2a1a14', '#432a1e', '#5e3c28', '#7a5236', '#966c48'],
  wicker: ['#5a3c1c', '#9a6a34', '#c8944c', '#e0b46c', '#f2d494'],
  linen: ['#6a5848', '#b8a68c', '#e0d2b8', '#f0e6d2', '#faf4e8'],
  towel: ['#2c4466', '#4a6e9a', '#7a9cc6', '#a6c2e0', '#d4e4f2'],
  fg: ['#16281c', '#233f28', '#325c36', '#447844', '#5c9454'],
  paint: ['#2a4a3a', '#3e6e58', '#58927a', '#7cb49a', '#a8d4bc'],
  rose: ['#5a1c2c', '#9a3048', '#c8506a', '#e47c92', '#f8b4c0'],
  glass: ['#1c3a2c', '#2c5e44', '#46865e', '#74b088', '#b4dcc0'],
};
export const MEADOW = rgbRamp(['#2c5634', '#3c7440', '#4a8646', '#58964c', '#68a654']);
export const SUN = [134, 184, 90];
export const GRAIN = rgbRamp(['#6a4a18', '#b08a36', '#d2ac52', '#e6c66e', '#f4e09a']);
const FAR = rgbRamp(['#4a6a6a', '#6a8e88', '#86a698', '#a2bcaa', '#bcd0bc']);
const MID = rgbRamp(['#3e6050', '#587e62', '#729a6e', '#8cb27c', '#a8c890']);
const NEAR = rgbRamp(['#24402c', '#2f5a3a', '#3e6e44', '#56884e', '#78a462']);
const HAZE = [214, 228, 228];
export const NEARC = NEAR;
const PATCHWORK = [rgbRamp(['#587e50', '#6e9658', '#86ae64', '#9cc274', '#b4d68c']), rgbRamp(['#8a7a3e', '#a89448', '#c4ae5a', '#dcc672', '#ecdc92']), rgbRamp(['#7a9a4a', '#92b058', '#aac868', '#c2da80', '#d8ea9e']), rgbRamp(['#6a7e5a', '#80966a', '#98ae7c', '#b0c490', '#c8d8a8'])];

// Blüten (Boden-Decals): [hell, mittel, dunkel, Glanz]
const FLOWER_GROUPS = [
  [C.petal_white[3], C.petal_white[2], C.petal_white[1], C.petal_white[4]],
  [C.petal_yellow[3], C.petal_yellow[2], C.petal_yellow[1], C.petal_yellow[4]],
  [C.petal_pink[3], C.petal_pink[2], C.petal_pink[1], C.petal_pink[4]],
  [C.petal_blue[3], C.petal_blue[2], C.petal_blue[1], C.petal_blue[4]],
  [C.petal_purple[3], C.petal_purple[2], C.petal_purple[1], C.petal_purple[4]],
  [C.petal_orange[3], C.petal_orange[2], C.petal_orange[1], C.petal_orange[4]],
];

// --- Wiesenboden: kachelweise gecacht (Inhaltskoordinaten) ---------------------------------
const FT = 64;
const CELL_W = 12, CELL_H = 10;

function fillFloor(tx, ty, d, S) {
  const x0 = tx * S, y0 = ty * S;
  for (let ly = 0; ly < S; ly++) {
    const cy = y0 + ly;
    const hA = vrow(96, SEED + 3, cy), hB = vrow(40, SEED + 4, cy), hC = vrow(15, SEED + 5, cy), m7 = vrow(7, SEED + 6, cy);
    const sA = vrow(96, SEED + 3, cy - 4), sB = vrow(96, SEED + 3, cy + 4), wet = vrow(52, SEED + 7, cy);
    for (let lx = 0; lx < S; lx++) {
      const cx = x0 + lx;
      const hill = hA(cx) * 0.55 + hB(cx) * 0.3 + hC(cx) * 0.15;
      const lit = sB(cx + 4) - sA(cx - 4); // Hang zeigt nach links oben → heller
      let t = 1.55 + (hill - 0.5) * 2.3 + lit * 4.2 + (m7(cx) - 0.5) * 1.15 + (wet(cx) > 0.7 ? -0.35 : 0);
      t = Math.max(0.1, Math.min(3.85, t));
      const k = Math.floor(t);
      let col = bayer(cx, cy) < t - k ? MEADOW[k + 1] : MEADOW[k];
      // Halme: hell oben, dunkler Schatten rechts unten
      if (noise(cx, cy, SEED + 11) > 0.962) col = MEADOW[4];
      else if (noise(cx, cy - 1, SEED + 11) > 0.962) col = MEADOW[3];
      else if (noise(cx - 1, cy - 1, SEED + 11) > 0.962) col = MEADOW[1];
      else if (noise(cx, cy, SEED + 12) > 0.978) col = MEADOW[0];
      else if (noise(cx, cy + 1, SEED + 12) > 0.978) col = MEADOW[1];
      else if (noise(cx, cy, SEED + 13) > 0.9988) col = FLOWER_GROUPS[Math.floor(noise(cx, cy, 14) * 5)][0];
      const i = (ly * S + lx) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
    }
  }
  // Decals: Blumengruppen, Grasbüschel, Klee, Steinchen (Zellen, die in die Kachel ragen)
  const put = (x, y, rgb) => {
    const lx = x - x0, ly = y - y0;
    if (lx < 0 || ly < 0 || lx >= S || ly >= S) return;
    const i = (ly * S + lx) * 4;
    d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; d[i + 3] = 255;
  };
  for (let j = Math.floor((y0 - 10) / CELL_H); j <= Math.floor((y0 + S + 4) / CELL_H); j++)
    for (let i = Math.floor((x0 - 10) / CELL_W); i <= Math.floor((x0 + S + 10) / CELL_W); i++) {
      const px = i * CELL_W + Math.floor(noise(i, j, 201) * CELL_W), py = j * CELL_H + Math.floor(noise(i, j, 202) * CELL_H);
      const r = noise(i, j, 200);
      if (r < 0.14) {
        const grp = FLOWER_GROUPS[Math.floor(vnoise(px, py, 70, SEED + 20) * 6) % 6];
        const n = 3 + Math.floor(noise(i, j, 203) * 4);
        for (let k = 0; k < n; k++) {
          const fx = px + Math.round((noise(i, j, 210 + k) - 0.5) * 9), fy = py + Math.round((noise(i, j, 230 + k) - 0.5) * 5);
          put(fx, fy + 1, MEADOW[1]); put(fx - 1, fy + 1, MEADOW[3]);
          put(fx, fy, grp[k % 3 === 2 ? 1 : 0]); put(fx + 1, fy, grp[1]); put(fx, fy - 1, grp[3]);
        }
      } else if (r < 0.26) {
        // Grasbüschel: fächerförmig
        const h = 3 + Math.floor(noise(i, j, 204) * 2);
        for (const [dx, hh, lean] of [[-2, h - 1, -1], [0, h, 0], [2, h - 1, 1], [-1, h - 2, 0], [1, h - 2, 0]]) {
          for (let u = 0; u < hh; u++) put(px + dx + (u > 1 ? lean : 0), py - u, u === hh - 1 ? MEADOW[4] : dx <= 0 ? MEADOW[3] : MEADOW[2]);
          put(px + dx, py + 1, MEADOW[0]);
        }
      } else if (r < 0.31) {
        // Kleeblätter
        for (const [dx, dy] of [[0, 0], [2, 1], [-2, 1]]) { put(px + dx, py + dy, MEADOW[4]); put(px + dx + 1, py + dy, MEADOW[3]); put(px + dx, py + dy + 1, MEADOW[1]); }
        if (noise(i, j, 205) > 0.55) put(px + 1, py - 1, C.petal_white[4]);
      } else if (r < 0.335) {
        // Steinchen
        put(px, py, C.stone[2]); put(px + 1, py, C.stone[1]); put(px - 1, py, C.stone[3]); put(px, py - 1, C.stone[3]); put(px + 1, py + 1, MEADOW[0]);
      } else if (r < 0.355) {
        // Gänseblümchen groß
        put(px, py, C.petal_yellow[3]);
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) put(px + dx, py + dy, C.petal_white[4]);
        put(px, py + 2, MEADOW[1]);
      }
    }
}
export const floorLayer = tileLayer(FT, fillFloor, { max: 600 });

// --- Horizont: ruhige, dunstige Ebenen -------------------------------------------------------

/** Malt Himmelsloch + drei Hügelreihen + Hecke. → top[x] (erste Pixel der Wiese). */
export function paintHorizon(b, scene, halos) {
  const { W, H, ox, oy } = scene;
  const hz = oy;
  const top = new Int16Array(W);
  const yFar = (cx) => hz - 37 + Math.round(Math.sin(cx / 53 + 1.2) * 5 + Math.sin(cx / 19 + 0.4) * 1.4);
  const yMid = (cx) => hz - 27 + Math.round(Math.sin(cx / 37 + 2.2) * 4 + Math.sin(cx / 13) * 1.1);
  const yNear = (cx) => hz - 15 + Math.round(Math.sin(cx / 29 + 3.1) * 3.5 + Math.sin(cx / 11) * 1.1);
  for (let x = 0; x < W; x++) {
    const cx = x - ox;
    const f0 = yFar(cx), m0 = yMid(cx), n0 = yNear(cx);
    b.clear(x, 0, 1, Math.max(0, Math.min(H, hz - 3)));
    for (let y = Math.max(0, f0); y < m0 && y < H; y++) {
      const k = y - f0;
      const base = ditherPick(FAR[2], FAR[3], Math.min(1, k / 9), cx, y);
      b.set(x, y, k === 0 ? mix(FAR[3], HAZE, 0.45) : mix(base, HAZE, 0.38));
    }
    for (let y = Math.max(0, m0); y < n0 && y < H; y++) {
      const k = y - m0;
      // Flickenteppich ferner Felder: Streifen in Blickrichtung, stark entsättigt
      const row = Math.floor(k / 4), band = Math.floor((cx + k * 1.4) / (13 + (row % 3) * 4));
      const pal = PATCHWORK[Math.floor(noise(band, row, SEED + 40) * 4) % 4];
      const tone = k === 0 ? 3 : (noise(cx >> 1, y, SEED + 41) > 0.85 ? 1 : 2);
      b.set(x, y, mix(pal[tone], HAZE, k === 0 ? 0.4 : 0.26));
    }
    for (let y = Math.max(0, n0); y < hz - 3 && y < H; y++) {
      const k = y - n0;
      b.set(x, y, mix(k === 0 ? NEAR[3] : ditherPick(NEAR[2], NEAR[1], Math.min(0.5, k / 24), cx, y), HAZE, k === 0 ? 0.2 : 0.1));
    }
    top[x] = Math.max(0, hz - 3 - Math.round(Math.abs(Math.sin(cx / 5.3)) * 2));
  }
  // kleine Bäume, Hecken und Gehöfte auf den Hügeln (Inhaltskoordinaten → stabil)
  for (let k = Math.floor(-ox / 26) - 1; k * 26 + ox < W + 26; k++) {
    const rr = rng(`bw:backdrop2:${k}`);
    const x = k * 26 + ox + int(rr, 0, 16), cx = x - ox;
    const onMid = rr() < 0.55;
    const baseY = (onMid ? yMid(cx) : yNear(cx)) + 3;
    const kind = rr();
    const hz2 = onMid ? 0.38 : 0.16;
    if (kind < 0.2) {
      const w = onMid ? 6 : 8, h = onMid ? 4 : 5;
      const wall = mix(HX_PLASTER[onMid ? 1 : 2], HAZE, hz2), roof = mix(C.terracotta[2], HAZE, hz2);
      b.rect(x, baseY - h, w, h + 1, wall);
      for (let j = 0; j < 3; j++) b.hline(x - 1 + j, x + w - j, baseY - h - 1 - j, j === 0 ? mix(C.terracotta[1], HAZE, hz2) : roof);
      const wx = x + 2, wy = baseY - h + 1;
      b.glow(wx, wy, C.lamp[2]); b.glow(wx + 1, wy, C.lamp[1]);
      halos.push({ x: wx + 1, y: wy, r: 6, rgb: [255, 200, 120], a: 0.26 });
    } else if (kind < 0.85) {
      const r = (onMid ? 2.6 : 4) + int(rr, 0, 2), ty = baseY - 2 - r;
      b.rect(x, ty + r - 1, 1, 4, mix(C.wood[1], HAZE, hz2));
      b.ellipse(x + 0.5, ty, r, r * 0.9, mix(NEAR[1], HAZE, hz2));
      b.ellipse(x + 0.5, ty, r - 1, r * 0.9 - 1, mix(NEAR[2], HAZE, hz2 * 0.9));
      b.set(Math.round(x - r * 0.4), Math.round(ty - r * 0.45), mix(NEAR[4], HAZE, hz2 * 0.8));
    }
  }
  // Hecke am Wiesenrand mit Blüten
  for (let x = 0; x < W; x++) {
    const cx = x - ox;
    const bump = Math.round(Math.abs(Math.sin(cx / 5.3)) * 2);
    const h = 3 + bump + Math.round(Math.sin(cx / 2.3) * 0.6);
    for (let k = 0; k < h; k++) {
      const y = hz - 3 + k - bump;
      if (y < 0 || y >= H) continue;
      b.set(x, y, k === 0 ? NEAR[3] : noise(cx, y - hz, SEED + 7) > 0.7 ? NEAR[1] : NEAR[2]);
    }
    const yb = hz + h - 3 - bump;
    if (yb >= 0 && yb < H) b.set(x, yb, mix(NEAR[0], MEADOW[1], 0.4));
    if (noise(cx, 1, SEED + 8) > 0.9) b.set(x, hz - 2, noise(cx, 2, SEED) > 0.5 ? C.petal_white[3] : C.petal_pink[3]);
  }
  return top;
}
const HX_PLASTER = rgbRamp(HX.linen);

// --- Bodenflecken ---------------------------------------------------------------------------

/** Fleck mit gedithertem, ausgefranstem Rand; fn(x, y, alteFarbe, d) → neue Farbe. */
export function patch(b, cx, cy, rx, ry, seed, fn) {
  for (let y = Math.floor(cy - ry - 3); y <= cy + ry + 3; y++)
    for (let x = Math.floor(cx - rx - 3); x <= cx + rx + 3; x++) {
      const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + (vnoise(x, y, 4, seed) - 0.5) * 0.45;
      if (d >= 1) continue;
      if (d > 0.62 && bayer(x, y) >= (1 - d) / 0.38) continue;
      const g = b.get(x, y);
      if (g) b.set(x, y, fn(x, y, g, d));
    }
}

/** gemähte, helle Stelle mit Streifen */
export function mown(b, cx, cy, rx, ry, seed) {
  patch(b, cx, cy, rx, ry, seed, (x, y, g) => mix(g, SUN, (y >> 1) % 2 ? 0.3 : 0.14));
}

/** hohes Gras mit Samenständen und Wildblumen */
export function tallGrass(b, cx, cy, rx, ry, seed) {
  patch(b, cx, cy, rx, ry, seed, (x, y, g) => {
    const n = noise(x, Math.floor((y + (x % 3)) / 3), seed);
    const tip = (y + (x % 3)) % 3 === 0;
    if (n > 0.55) return tip ? mix(MEADOW[4], C.leaf[4], 0.3) : mix(MEADOW[3], MEADOW[2], 0.3);
    if (n < 0.2) return MEADOW[0];
    return tip ? MEADOW[2] : mix(MEADOW[1], MEADOW[0], 0.3);
  });
  for (let k = 0; k < (rx * ry) / 14; k++) {
    const x = Math.round(cx + (noise(k, 1, seed) - 0.5) * rx * 1.6), y = Math.round(cy + (noise(k, 2, seed) - 0.5) * ry * 1.6);
    const g = b.get(x, y);
    if (!g) continue;
    if (k % 4 === 0) { b.set(x, y, FLOWER_GROUPS[k % 3 === 0 ? 5 : 3][0]); b.set(x, y + 1, MEADOW[1]); } else { b.set(x, y, GRAIN[3]); b.set(x, y + 1, GRAIN[2]); b.set(x, y + 2, MEADOW[1]); }
  }
}

/** Blumenteppich (Farbgruppe col) mit Schatten unter jeder Blüte; weiße Blüten leuchten nachts leicht (Mondblumen). */
export function blooms(b, cx, cy, rx, ry, col, seed, ox, oy) {
  const grp = FLOWER_GROUPS[col % FLOWER_GROUPS.length], alt = FLOWER_GROUPS[(col + 3) % FLOWER_GROUPS.length];
  patch(b, cx, cy, rx, ry, seed, (x, y, g, d) => {
    const n = noise(x - ox, y - oy, seed + 1);
    const dens = 0.22 * (1 - d * 0.5);
    if (n < dens * 0.22) return alt[0];
    if (n < dens) return grp[n < dens * 0.6 ? 0 : 1];
    if (n < dens + 0.09) return mix(g, MEADOW[3], 0.45);
    if (n > 0.97) return MEADOW[0];
    return g;
  });
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 2; y++)
    for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
      const g = b.get(x, y);
      if (!g) continue;
      const hit = (c) => g[0] === c[0] && g[1] === c[1] && g[2] === c[2];
      if (hit(grp[0]) || hit(grp[1]) || hit(alt[0])) {
        const u = b.get(x, y + 1);
        if (u && !hit(grp[0]) && !(u[0] === grp[0][0] && u[1] === grp[0][1])) b.set(x, y + 1, MEADOW[1]);
        if (hit(grp[0]) && col === 0 && noise(x, y, seed + 9) > 0.85) b.glow(x, y, [226, 236, 255]);
      }
    }
}

export function shade(b, cx, cy, rx, ry, k) {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const d = Math.hypot((x + 0.5 - cx) / Math.max(rx, 0.5), (y + 0.5 - cy) / Math.max(ry, 0.5));
      if (d > 1) continue;
      if (d > 0.7 && bayer(x, y) >= (1 - d) / 0.3) continue;
      b.mixAt(x, y, [24, 40, 36], k);
    }
}

/** Geländestufe: sanfte Hangkante (Licht oben, Schatten darunter) – gibt der Wiese Ebenen. */
export function ridge(b, x0, y0, len, seed, bend = 3) {
  for (let i = 0; i < len; i++) {
    const x = x0 + i, e = Math.min(i, len - 1 - i), amp = Math.min(1, e / 10);
    const y = Math.round(y0 + Math.sin(i / 17 + seed) * bend + Math.sin(i / 7 + seed * 2) * 0.8);
    for (let k = 0; k <= 5; k++) {
      const cov = amp * (k === 0 ? 1 : 1 - k / 6);
      if (k > 0 && bayer(x + k, y + k) >= cov * 0.9) continue;
      if (k === 0) { const g = b.get(x, y - 1); if (g && amp > 0.4) b.set(x, y - 1, mix(g, SUN, 0.45)); }
      b.mixAt(x, y + k, [22, 44, 34], k === 0 ? 0.42 * amp : 0.3 * amp);
    }
  }
}

// --- Sprites -------------------------------------------------------------------------------

/** Halm von (bx, by) nach (tx, ty), unten gerade, oben geneigt. tones = [unten, Mitte, Spitze] */
function blade(l, bx, by, tx, ty, tones) {
  const n = Math.max(2, Math.abs(by - ty));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    l.set(bx + (tx - bx) * t * t, by + (ty - by) * t, t < 0.34 ? tones[0] : t < 0.78 ? tones[1] : tones[2]);
  }
}

const dot = (a, ramp, x, y, tone, o = {}) => a.layer(ramp, { outline: false, shading: false, ...o }).set(x, y, tone);

export const BUILD2 = {
  // --- Vordergrund (dunkler, ragt ins Bild) ---
  fgblades(v) {
    const a = new PixelArt(30, 28);
    const l = a.layer(HX.fg, { outline: false, shading: false });
    const n = 10;
    for (let k = 0; k < n; k++) {
      const bx = 9 + Math.round(noise(k, 1, v + 5) * 11), tx = 1 + Math.round((k / (n - 1)) * 27), ty = 2 + Math.round(noise(k, 2, v + 5) * 14);
      blade(l, bx, 27, tx, ty, tx < bx ? [SHADE, BASE, LIGHT] : [SHADE, BASE, BASE]);
    }
    for (let x = 6; x <= 22; x++) if (noise(x, v, 8) > 0.35) l.set(x, 27, OUTLINE);
    if (v % 2 === 0) {
      const sd = a.layer(HX.straw, { outline: false, shading: false });
      for (const [x, y] of [[3, 4], [14, 2], [25, 6]]) { sd.set(x, y, LIGHT).set(x, y + 1, BASE).set(x - 1, y + 1, SHADE); }
    }
    return fin(a, 15, 27);
  },
  fgflower(v) {
    // hohe Blume im Vordergrund: 0 Margerite, 1 Mohn, 2 Kornblume
    const a = new PixelArt(26, 36);
    const l = a.layer(HX.fg, { outline: false, shading: false });
    const heads = [[8, 7], [16, 3], [20, 12]];
    heads.forEach(([hx, hy], k) => blade(l, 11 + k * 2, 35, hx, hy + 2, [SHADE, BASE, BASE]));
    for (const [x, y, d] of [[4, 28, -1], [20, 29, 1], [9, 31, -1]]) { l.line(12, 35, x, y, BASE); l.set(x + d, y - 1, LIGHT); l.set(x, y - 1, LIGHT); }
    heads.forEach(([hx, hy], k) => {
      const kind = (v + k) % 3;
      if (kind === 0) {
        const p = a.layer('petal_white', { outline: false, shading: false });
        for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) p.set(hx + dx, hy + dy, (dx + dy) % 2 ? HIGH : LIGHT);
        a.layer('petal_yellow', { outline: false, shading: false }).rect(hx - 1, hy - 1, 3, 3, BASE).set(hx - 1, hy - 1, LIGHT);
      } else if (kind === 1) {
        const p = a.layer('petal_red', { outline: false, shading: false });
        p.rect(hx - 2, hy - 2, 5, 4, BASE).rect(hx - 1, hy - 3, 3, 1, LIGHT).set(hx - 2, hy - 2, LIGHT).set(hx + 2, hy + 1, SHADE).set(hx - 1, hy + 2, SHADE).set(hx, hy + 2, SHADE);
        a.layer('dark', { outline: false, shading: false }).set(hx, hy - 1, BASE).set(hx - 1, hy, SHADE).set(hx, hy, SHADE);
      } else {
        const p = a.layer('petal_blue', { outline: false, shading: false });
        for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) p.set(hx + dx, hy + dy, dx < 0 || dy < 0 ? LIGHT : BASE);
        a.layer('petal_purple', { outline: false, shading: false }).set(hx, hy, LIGHT).set(hx + 1, hy, BASE);
      }
    });
    return fin(a, 13, 35);
  },

  // --- Deko-Gruppen ---
  clothesline() {
    const a = new PixelArt(44, 31);
    a.layer('wood').rect(1, 5, 2, 25).rect(40, 5, 2, 25);
    const ln = a.layer(HX.linen, { outline: false, shading: false });
    for (let x = 3; x <= 40; x++) ln.set(x, 6 + Math.round(Math.sin(((x - 3) / 37) * Math.PI) * 3), SHADE);
    const sag = (x) => 6 + Math.round(Math.sin(((x - 3) / 37) * Math.PI) * 3);
    // Handtuch (gestreift)
    const t = a.layer('petal_blue');
    t.rect(8, sag(8) + 1, 8, 11);
    const st = a.layer('petal_white', { outline: false, shading: false });
    for (let y = sag(8) + 3; y < sag(8) + 11; y += 3) for (let x = 9; x < 15; x++) st.set(x, y, HIGH);
    // Hemd
    const sh = a.layer('petal_red');
    sh.rect(20, sag(20) + 1, 8, 8).rect(18, sag(20) + 1, 2, 4).rect(28, sag(20) + 1, 2, 4);
    a.layer('petal_white', { outline: false, shading: false }).set(23, sag(23) + 2, HIGH).set(24, sag(24) + 2, HIGH);
    // Socken
    a.layer('cream').rect(32, sag(32) + 1, 2, 5);
    a.layer('petal_yellow').rect(35, sag(35) + 1, 2, 5);
    a.layer('petal_pink', { outline: false, shading: false }).set(32, sag(32) + 5, BASE).set(35, sag(35) + 5, BASE);
    const pin = a.layer('wood', { outline: false, shading: false });
    for (const x of [8, 15, 20, 27, 32, 36]) pin.set(x, sag(x), LIGHT);
    a.layer('leaf', { outline: false, shading: false }).set(0, 28, BASE).set(3, 28, LIGHT).set(39, 28, BASE).set(43, 27, LIGHT).set(42, 29, BASE);
    return fin(a, 22, 30);
  },
  wheelbarrow(v) {
    const a = new PixelArt(24, 15);
    a.layer('wood').line(15, 4, 22, 9, BASE).line(14, 6, 21, 11, BASE);
    a.layer('wood').rect(14, 9, 2, 5);
    const tub = a.layer(HX.paint);
    for (let y = 3; y <= 9; y++) { const ins = Math.floor((y - 3) / 2.6); for (let x = 3 + ins; x <= 18 - ins; x++) tub.set(x, y); }
    a.layer(HX.paint, { outline: false, shading: false }).rect(4, 3, 14, 1, HIGH);
    const w = a.layer('dark');
    w.ellipse(4.5, 11, 2.7, 2.7);
    a.layer('stone', { outline: false, shading: false }).set(4, 11, LIGHT).set(5, 11, BASE);
    // Ladung
    if (v === 0) {
      a.layer('soil', { outline: false, shading: false }).rect(5, 2, 12, 2, BASE);
      const cols = ['petal_pink', 'petal_yellow', 'petal_white', 'petal_purple', 'petal_red'];
      [[5, 0], [8, 1], [11, 0], [14, 1], [16, 0]].forEach(([x, y], k) => {
        dot(a, 'leaf', x, y + 2, BASE); dot(a, 'leaf', x + 1, y + 2, LIGHT);
        const p = a.layer(cols[k], { outline: false, shading: false }); p.set(x, y, LIGHT).set(x + 1, y, BASE).set(x, y - 1 + 1, HIGH);
      });
    } else if (v === 1) {
      a.layer('soil').rect(5, 1, 12, 3, BASE);
      a.layer('soil', { outline: false, shading: false }).rect(6, 1, 4, 1, LIGHT).set(13, 2, SHADE);
      dot(a, 'leaf', 8, 0, LIGHT); dot(a, 'leaf', 9, 0, BASE); dot(a, 'leaf', 14, -1, LIGHT);
    } else {
      for (const [x, y] of [[5, 1], [8, 0], [11, 1], [14, 0], [7, 2], [12, 2], [16, 2]]) {
        a.layer('cap_red', { shading: false }).rect(x, y, 3, 3, BASE);
        a.layer('cap_red', { outline: false, shading: false }).set(x, y, HIGH).set(x + 2, y + 2, SHADE);
      }
    }
    return fin(a, 12, 14);
  },
  spade() {
    const a = new PixelArt(8, 17);
    a.layer('wood').rect(3, 2, 2, 10).rect(1, 1, 6, 2);
    a.layer('stone').rect(2, 12, 4, 4);
    a.layer('stone', { outline: false, shading: false }).set(2, 12, HIGH).set(3, 12, LIGHT);
    a.layer('soil', { outline: false, shading: false }).set(1, 15, BASE).set(6, 15, SHADE).set(2, 16, LIGHT);
    return fin(a, 4, 16);
  },
  rosebush(v) {
    const a = new PixelArt(18, 17);
    const lf = a.layer('leaf');
    lf.ellipse(9, 10, 7, 5.5).ellipse(5, 11, 4, 3.5).ellipse(13, 11, 4, 3.5);
    const hl = a.layer('leaf', { outline: false, shading: false });
    for (const [x, y] of [[6, 7], [10, 6], [12, 9], [4, 10], [8, 12]]) hl.set(x, y, LIGHT).set(x + 1, y, HIGH);
    for (const [x, y] of [[13, 12], [9, 14], [5, 13]]) hl.set(x, y, SHADE);
    const ramp = [HX.rose, 'petal_white', 'petal_yellow'][v % 3];
    const pos = [[5, 6], [10, 4], [14, 8], [8, 9], [4, 11], [12, 12]];
    pos.forEach(([x, y], k) => {
      const r = a.layer(ramp, { outline: false, shading: false });
      r.set(x, y, LIGHT).set(x + 1, y, BASE).set(x, y + 1, BASE).set(x + 1, y + 1, SHADE);
      if (k % 2 === 0) r.set(x, y - 1, HIGH);
    });
    a.layer('wood', { outline: false, shading: false }).set(8, 15, SHADE).set(9, 15, OUTLINE);
    return fin(a, 9, 15);
  },
  lavender(v) {
    const a = new PixelArt(13, 13);
    const st = a.layer('leaf_sage', { outline: false, shading: false });
    const ramp = v % 2 ? 'petal_pink' : 'petal_purple';
    [[2, 2], [4, 0], [6, 3], [8, 0], [10, 2], [5, 5], [7, 6]].forEach(([tx, ty], k) => {
      st.line(6, 12, tx + 1, ty + 3, k % 2 ? BASE : LIGHT);
      const f = a.layer(ramp, { outline: false, shading: false });
      f.set(tx + 1, ty, LIGHT).set(tx + 1, ty + 1, BASE).set(tx + 1, ty + 2, k % 2 ? SHADE : BASE).set(tx, ty + 1, SHADE);
    });
    for (let x = 4; x <= 8; x++) st.set(x, 12, SHADE);
    st.set(3, 11, LIGHT).set(9, 11, BASE);
    return fin(a, 6, 12);
  },
  applebasket() {
    const a = new PixelArt(14, 11);
    a.layer(HX.wicker).rect(2, 5, 10, 5);
    const wv = a.layer(HX.wicker, { outline: false, shading: false });
    for (let y = 6; y <= 9; y++) for (let x = 3; x <= 10; x++) if ((x + y) % 3 === 0) wv.set(x, y, SHADE);
    for (const [x, y] of [[3, 2], [6, 1], [9, 2], [5, 3], [8, 4]]) {
      a.layer('cap_red').rect(x, y, 3, 3, BASE);
      a.layer('cap_red', { outline: false, shading: false }).set(x, y, HIGH).set(x + 2, y + 2, SHADE);
    }
    dot(a, 'leaf', 7, 0, LIGHT);
    return fin(a, 7, 10);
  },
  ladder() {
    const a = new PixelArt(14, 36);
    const l = a.layer('wood');
    l.line(2, 35, 4, 2, BASE).line(3, 35, 5, 2, LIGHT).line(9, 35, 11, 2, BASE).line(10, 35, 12, 2, SHADE);
    for (let k = 0; k < 7; k++) { const y = 31 - k * 4.4, x0 = 3 + (31 - y) * 0.06; l.line(Math.round(x0), Math.round(y), Math.round(x0 + 7), Math.round(y), k % 2 ? BASE : LIGHT); }
    dot(a, 'leaf', 1, 34, BASE); dot(a, 'leaf', 2, 33, LIGHT); dot(a, 'leaf', 11, 34, BASE);
    return fin(a, 6, 35);
  },
  bucket() {
    const a = new PixelArt(9, 10);
    a.layer('stone', { shading: false }).line(2, 4, 4, 0, HIGH).line(4, 0, 6, 4, HIGH);
    const b = a.layer('stone');
    for (let y = 3; y <= 8; y++) for (let x = 1 + Math.floor((y - 3) / 3); x <= 7 - Math.floor((y - 3) / 3); x++) b.set(x, y);
    dot(a, 'petal_blue', 2, 3, LIGHT); dot(a, 'petal_blue', 3, 3, HIGH); dot(a, 'petal_blue', 5, 3, BASE);
    return fin(a, 4, 9);
  },
  fishrod() {
    const a = new PixelArt(20, 22);
    a.layer('wood', { shading: false }).line(1, 21, 15, 2, BASE);
    const ln = a.layer(HX.linen, { outline: false, shading: false });
    ln.line(16, 2, 18, 12, SHADE).set(18, 13, LIGHT);
    a.layer('petal_red', { outline: false, shading: false }).set(18, 14, LIGHT).set(18, 15, BASE);
    a.layer('stone', { outline: false, shading: false }).set(8, 12, LIGHT).set(9, 11, BASE);
    return fin(a, 1, 21);
  },
  birdbath() {
    const a = new PixelArt(14, 18);
    const s = a.layer('stone');
    s.rect(5, 9, 4, 7).rect(3, 15, 8, 2);
    s.ellipse(7, 7, 6, 2.4);
    a.layer(['#1e3a4a', '#2e5a6e', '#3f7a8a', '#62a0aa', '#a6d4d0'], { outline: false, shading: false }).ellipse(7, 6.4, 4.8, 1.3, BASE).set(5, 6, LIGHT).set(6, 6, HIGH);
    dot(a, 'moss', 4, 16, LIGHT); dot(a, 'moss', 9, 16, BASE);
    return fin(a, 7, 17);
  },
  flowerbarrel(v) {
    const a = new PixelArt(16, 15);
    const cols = [['petal_pink', 'petal_white', 'petal_yellow'], ['petal_purple', 'petal_white', 'petal_pink'], ['petal_yellow', 'petal_orange', 'petal_white']][v % 3];
    dot(a, 'leaf', 3, 4, LIGHT);
    const lf = a.layer('leaf'); lf.ellipse(8, 5, 6.5, 3);
    cols.forEach((c, k) => { for (const [x, y] of [[3 + k * 4, 2 + (k % 2)], [6 + k * 3, 4 - (k % 2)], [10 - k * 2, 3]]) a.layer(c, { outline: false, shading: false }).set(x, y, LIGHT).set(x + 1, y, BASE).set(x, y - 1, HIGH); });
    const b = a.layer('wood'); b.rect(2, 7, 12, 7);
    const bands = a.layer('dark', { outline: false, shading: false });
    for (let x = 2; x < 14; x++) { bands.set(x, 8, HIGH); bands.set(x, 12, HIGH); }
    const st = a.layer('wood', { outline: false, shading: false });
    for (let y = 7; y <= 13; y++) if (y !== 8 && y !== 12) st.set(5, y, SHADE).set(9, y, SHADE).set(3, y, LIGHT);
    return fin(a, 8, 14);
  },
  flowerpot(v) {
    const a = new PixelArt(11, 12);
    const lf = a.layer('leaf'); lf.ellipse(5.5, 4, 4.4, 2.6);
    const cols = ['petal_red', 'petal_pink', 'petal_white'][v % 3];
    for (const [x, y] of [[2, 2], [5, 1], [8, 3], [4, 4], [7, 0]]) a.layer(cols, { outline: false, shading: false }).set(x, y, LIGHT).set(x + 1, y, BASE).set(x, y - 1, HIGH);
    const p = a.layer('terracotta');
    for (let y = 6; y <= 10; y++) for (let x = 2 + (y > 8 ? 1 : 0); x <= 8 - (y > 8 ? 1 : 0); x++) p.set(x, y);
    a.layer('terracotta', { outline: false, shading: false }).rect(2, 6, 7, 1, HIGH);
    return fin(a, 5, 10);
  },
  hat() {
    const a = new PixelArt(13, 7);
    a.layer(HX.straw).ellipse(6.5, 4.5, 6, 2);
    a.layer(HX.straw).ellipse(6.5, 3, 3.2, 2);
    a.layer('petal_red', { outline: false, shading: false }).rect(3, 3, 7, 1, BASE).set(3, 3, LIGHT);
    return fin(a, 6, 6);
  },
  bread() {
    const a = new PixelArt(12, 7);
    a.layer('wood').rect(0, 4, 12, 2);
    a.layer(HX.straw).ellipse(5, 3, 4.2, 2.2);
    a.layer(HX.straw, { outline: false, shading: false }).set(3, 1, HIGH).set(5, 1, LIGHT).set(7, 2, LIGHT).set(4, 2, SHADE).set(6, 3, SHADE);
    a.layer('stone', { shading: false }).rect(9, 2, 3, 1, LIGHT);
    return fin(a, 6, 6);
  },
  bottle() {
    const a = new PixelArt(6, 12);
    a.layer(HX.glass).rect(1, 4, 4, 7).rect(2, 1, 2, 4);
    a.layer(HX.glass, { outline: false, shading: false }).set(1, 5, HIGH).set(1, 7, LIGHT).set(4, 9, SHADE);
    a.layer('wood').rect(2, 0, 2, 1);
    a.layer('cream', { outline: false, shading: false }).rect(1, 7, 4, 2, BASE);
    return fin(a, 3, 11);
  },
  // --- Tiere (Anim) ---
  dragonfly(v) {
    const a = new PixelArt(13, 9);
    a.layer('petal_blue', { outline: false, shading: false }).set(4, 4, LIGHT).set(5, 4, BASE).set(6, 4, BASE).set(7, 4, SHADE).set(8, 4, LIGHT).set(9, 4, BASE).set(10, 4, SHADE).set(3, 4, HIGH);
    a.layer('petal_blue', { outline: false, shading: false }).set(3, 3, SHADE).set(2, 4, SHADE);
    const w = a.layer('petal_white', { outline: false, shading: false });
    if (v === 0) { w.set(5, 2, HIGH).set(6, 1, HIGH).set(7, 2, LIGHT).set(4, 3, LIGHT).set(6, 3, LIGHT); }
    else { w.set(5, 6, HIGH).set(6, 7, HIGH).set(7, 6, LIGHT).set(4, 5, LIGHT).set(6, 5, LIGHT); }
    return fin(a, 6, 4);
  },
  hare(v) {
    const a = new PixelArt(14, 12);
    const ramp = 'gh_butternut';
    a.layer(ramp).ellipse(8, 8, 4, 3);
    const hd = a.layer(ramp);
    if (v === 2) { hd.ellipse(3.5, 8, 2.2, 1.9); hd.rect(4, 4, 1, 3).rect(6, 5, 1, 2); }
    else { hd.ellipse(4.5, 5, 2.2, 2); hd.rect(4, 0, 1, 4).rect(v === 1 ? 5 : 6, v === 1 ? 2 : 0, 1, v === 1 ? 2 : 4); }
    a.layer('petal_white', { outline: false, shading: false }).set(12, 8, HIGH).set(12, 9, LIGHT);
    a.layer('dark', { outline: false, shading: false }).set(v === 2 ? 3 : 4, v === 2 ? 8 : 5, LIGHT);
    a.layer('petal_pink', { outline: false, shading: false }).set(v === 2 ? 1 : 2, v === 2 ? 9 : 6, BASE);
    a.layer(ramp, { outline: false, shading: false }).set(6, 7, LIGHT).set(7, 6, LIGHT).set(10, 10, SHADE);
    return fin(a, 7, 11);
  },
  sparrow(v) {
    const a = new PixelArt(11, 9);
    const y = v === 2 ? -1 : 0;
    a.layer('bw_russet').ellipse(5, 5.5 + y, 3.2, 2);
    a.layer('bw_russet').line(0, 6 + y, 3, 5 + y, SHADE);
    const hd = a.layer('bw_russet');
    if (v === 1) hd.ellipse(8, 6, 1.7, 1.5); else hd.ellipse(7.5, 3.6 + y, 1.7, 1.5);
    a.layer('petal_yellow', { outline: false, shading: false }).set(v === 1 ? 10 : 9, v === 1 ? 7 : 4 + y, BASE);
    a.layer('cream', { outline: false, shading: false }).set(5, 6 + y, LIGHT).set(6, 6 + y, BASE);
    a.layer('dark', { outline: false, shading: false }).set(v === 1 ? 8 : 7, v === 1 ? 5 : 3 + y, LIGHT);
    a.layer('wood', { outline: false, shading: false }).set(4, 8, SHADE).set(6, 8, SHADE);
    return fin(a, 5, 8);
  },
  sway(v) {
    const a = new PixelArt(16, 14);
    const g = a.layer('leaf', { outline: false, shading: false });
    const lean = (v - 1) * 1.6;
    [[2, 7], [4, 4], [6, 1], [8, 0], [10, 3], [12, 6], [5, 9], [9, 8]].forEach(([tx, ty], k) => {
      const dx = Math.round(lean * (1 - ty / 11));
      blade(g, 8, 13, tx + 1 + dx, ty + 1, k % 2 ? [SHADE, BASE, LIGHT] : [SHADE, LIGHT, HIGH]);
    });
    const sd = a.layer(HX.straw, { outline: false, shading: false });
    sd.set(8 + Math.round(lean), 0, LIGHT).set(8 + Math.round(lean), 1, BASE).set(6 + Math.round(lean), 1, BASE);
    for (let x = 6; x <= 10; x++) g.set(x, 13, OUTLINE);
    return fin(a, 8, 13);
  },
};
export const SIZE2 = {
  clothesline: [44, 31, 22], wheelbarrow: [24, 15, 12], spade: [8, 17, 4], rosebush: [18, 17, 9], lavender: [13, 13, 6], applebasket: [14, 11, 7],
  ladder: [14, 36, 6], bucket: [9, 10, 4], fishrod: [20, 22, 1], birdbath: [14, 18, 7], flowerbarrel: [16, 15, 8], flowerpot: [11, 12, 5],
  hat: [13, 7, 6], bread: [12, 7, 6], bottle: [6, 12, 3],
};
