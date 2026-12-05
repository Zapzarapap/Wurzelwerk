// Boden, Einbettung und Tiefe (v0.6) – gemeinsame Mittel für alle Orte.
//
// Ziel: Pflanzen sitzen *im* Ort statt auf ihm zu kleben.
//   1. Betten (paintBed): Moos-/Laub-/Gras-/Erdinseln im Hintergrund unter jedem Stellplatz,
//      mit gedithertem Rand, der in den Boden übergeht, und Kontaktschatten nach rechts unten.
//   2. Fuß-Büschel (embedPieces + prop 'foot_*'): kleine Gras-/Moos-/Farn-Büschel als Teile
//      knapp *vor* dem Pflanzenfuß (ragen über den Fußrand).
//   3. softenFoot: macht aus Sprites mit eigenem Moos-/Gras-Fuß (Wald, Wiese) in der App einen
//      Sprite fast ohne Fuß (Fuß-Pixel entfernt, nur ein paar Halme bleiben) – ohne neue
//      Sprite-Sätze. Der Renderer ruft es über das Regionsmodul-Feld `footBlend` auf.
//   4. Boden-/Textur-Helfer: tileLayer (kachelweise gecachte Böden), Flecken, Laub, Pfützen, Steine.
//   5. Vordergrund: fgSlots findet Plätze am Bildrand, die garantiert keine Pflanze verdecken.
// Alles rein bzw. nur von (Seed, Inhaltskoordinaten) abhängig → stabil beim Wachsen.
// Nichts hier zeichnet beim Import – die Funktionen laufen auch in Node (Tests), solange sie
// nicht mit echten Canvas-Bildern (softenFoot) aufgerufen werden.
import { rampAt, mix, C, rgbRamp } from './draw.js';
import { makeCanvas } from '../pixelart.js';
import { RAMPS, hexToRgb } from '../palette.js';
import { noise, vnoise, bayer, rng } from './rng.js';

// --- Kachel-Cache für große pixelweise Böden -------------------------------------------

/**
 * Kachelweise gecachter Boden in Inhaltskoordinaten.
 * fill(tx, ty, data, size) füllt eine size×size-Kachel (RGBA, Uint8ClampedArray) für die
 * Inhaltspixel (tx·size .. tx·size+size−1, ty·size …). Rein in (tx, ty) → die Kachel darf
 * beliebig oft neu berechnet werden. blit(buf, ox, oy) kopiert alle sichtbaren Kacheln
 * in einen Buf, dessen Welt-Ursprung bei (ox, oy) liegt (Welt = Inhalt + o).
 *   const floor = tileLayer(64, (tx, ty, d, S) => { … });
 *   floor.blit(buf, scene.ox, scene.oy);
 */
export function tileLayer(size, fill, { max = 700 } = {}) {
  const cache = new Map();
  const get = (tx, ty) => {
    const key = `${tx},${ty}`;
    let t = cache.get(key);
    if (t) return t;
    if (cache.size > max) cache.clear();
    t = new Uint8ClampedArray(size * size * 4);
    fill(tx, ty, t, size);
    cache.set(key, t);
    return t;
  };
  const blit = (buf, ox, oy) => {
    const { W, H } = buf, bd = buf.d;
    const tx0 = Math.floor(-ox / size), tx1 = Math.floor((W - 1 - ox) / size);
    const ty0 = Math.floor(-oy / size), ty1 = Math.floor((H - 1 - oy) / size);
    for (let ty = ty0; ty <= ty1; ty++)
      for (let tx = tx0; tx <= tx1; tx++) {
        const t = get(tx, ty);
        const xa = Math.max(0, tx * size + ox), xb = Math.min(W, (tx + 1) * size + ox);
        const ya = Math.max(0, ty * size + oy), yb = Math.min(H, (ty + 1) * size + oy);
        for (let y = ya; y < yb; y++) {
          const so = ((y - oy - ty * size) * size + (xa - ox - tx * size)) * 4;
          bd.set(t.subarray(so, so + (xb - xa) * 4), (y * W + xa) * 4);
        }
      }
  };
  return { get, blit, clear: () => cache.clear(), size: () => cache.size };
}

// --- Boden-Helfer (auf Buf) ------------------------------------------------------------------

/** Verstreute Einzelpixel in einem Rechteck: colors = [[rgb, dichte], …] (Dichte 0..1 je Pixel). */
export function speckle(b, x, y, w, h, colors, seed = 0) {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) {
      const n = noise(i, j, seed);
      let acc = 0;
      for (const [rgb, dens] of colors) { acc += dens; if (n < acc) { b.set(i, j, rgb); break; } }
    }
}

/** Weicher Kontaktschatten (gedithert) auf den vorhandenen Boden: Ellipse, nach rechts unten verschoben. */
export function paintShadow(b, x, y, rx, ry, { dx = 2, dy = 1, t = 0.4, rgb = [12, 16, 12], skip = null } = {}) {
  const cx = x + dx, cy = y + dy;
  for (let py = Math.floor(cy - ry - 1); py <= Math.ceil(cy + ry + 1); py++)
    for (let px = Math.floor(cx - rx - 1); px <= Math.ceil(cx + rx + 1); px++) {
      const d = Math.hypot((px + 0.5 - cx) / rx, (py + 0.5 - cy) / ry);
      if (d >= 1 || (skip && skip(px, py))) continue;
      b.mixAt(px, py, rgb, d < 0.6 ? t : bayer(px, py) < (1 - d) / 0.4 ? t * 0.8 : 0);
    }
}

/** Bett-Stile: ramp (Hauptton), alt (zweiter Ton, im Wechsel), specks (helle Tupfer), blades (Halme), dark (Randschatten). */
export const BED_STYLES = {
  moss: { ramp: C.moss, alt: C.wa_moos, specks: [C.moss[4], C.wa_moos[4]], blades: C.moss, dark: C.moss[0] },
  grass: { ramp: C.leaf, alt: C.moss, specks: [C.leaf[4], C.petal_yellow[3]], blades: C.leaf, dark: C.leaf[0] },
  leaf: { ramp: rgbRamp(['#3a2814', '#5a3e22', '#7a5630', '#946a3a', '#b08448']), alt: C.moss, specks: [C.petal_orange[2], C.bw_russet[3], C.petal_yellow[2]], blades: C.moss, dark: [36, 26, 16] },
  soil: { ramp: C.soil, alt: C.gh_earth, specks: [C.soil[4], C.stone[2]], blades: C.moss, dark: C.soil[0] },
  pebble: { ramp: C.stone, alt: C.moss, specks: [C.stone[4], C.stone[0]], blades: C.moss, dark: C.stone[0] },
};

/**
 * Bett (Insel) unter einer Pflanze – direkt in den Hintergrund-Buf:
 *   paintBed(b, x, y, { style: 'moss', rx: 13, ry: 4.5, seed: 7 })
 * (x, y) = Fußpunkt der Pflanze (Welt). Rand dithert in den Boden aus, unten rechts
 * dunkler (Volumen), vorher fällt ein Kontaktschatten nach rechts unten.
 * Optionen: style (Name aus BED_STYLES oder Objekt), rx, ry, seed, shadow (false = aus),
 * skip(px, py) → true: Pixel auslassen (z. B. Wasser, Brücke),
 * blades (Anzahl kleiner Halme/Wedel im Bett, Standard 5), mixRim (0..1, wie weit der Rand
 * in den Boden übergeht, Standard 0.45).
 */
export function paintBed(b, x, y, o = {}) {
  const st = typeof o.style === 'object' ? o.style : BED_STYLES[o.style || 'moss'] || BED_STYLES.moss;
  const rx = o.rx ?? 13, ry = o.ry ?? 4.5, seed = o.seed ?? 1;
  const cy = y - 1;
  if (o.shadow !== false) paintShadow(b, x + 1, cy + 1, rx + 1.5, ry + 1.2, { dx: 2, dy: 1, t: 0.34, skip: o.skip });
  const mixRim = o.mixRim ?? 0.45;
  for (let py = Math.floor(cy - ry - 2); py <= Math.ceil(cy + ry + 2); py++)
    for (let px = Math.floor(x - rx - 2); px <= Math.ceil(x + rx + 2); px++) {
      const d0 = Math.hypot((px + 0.5 - x) / rx, (py + 0.5 - cy) / ry);
      if (d0 > 1.35) continue;
      const d = d0 + (vnoise(px, py, 5, seed) - 0.5) * 0.55 + (noise(px, py, seed + 1) - 0.5) * 0.14;
      if (d >= 1 || (o.skip && o.skip(px, py))) continue;
      const cov = d < 0.55 ? 1 : (1 - d) / 0.45;
      if (cov < 1 && bayer(px, py) >= cov) continue;
      // Ton: links oben heller, unten rechts dunkler, dazu ruhiges Rauschen
      const lean = ((py - cy) / ry) * 0.45 + ((px - x) / rx) * 0.3;
      let t = 2 + (vnoise(px, py, 6, seed + 3) - 0.5) * 1.5 - lean;
      const n = noise(px, py, seed + 2);
      let col;
      if (vnoise(px, py, 9, seed + 4) > 0.64 && st.alt) col = rampAt(st.alt, t + 0.1);
      else col = rampAt(st.ramp, t);
      if (n > 0.955) col = st.specks[Math.floor(noise(px, py, seed + 5) * st.specks.length)];
      else if (n < 0.04) col = mix(col, st.dark, 0.5);
      // Rand: dunkel (unten rechts) / in den Boden gemischt
      if (d > 0.82) {
        if (lean > 0.1) col = mix(col, st.dark, 0.35);
        const under = b.get(px, py);
        if (under && bayer(px + 1, py) < mixRim * ((d - 0.82) / 0.18)) col = mix(col, under, 0.55);
      }
      b.set(px, py, col);
    }
  // kleine Halme / Blättchen im Bett (Struktur, nicht nur Fläche)
  const rr = rng(`bed:${seed}:${x}:${y}`);
  const nb = o.blades ?? 5;
  for (let k = 0; k < nb; k++) {
    const a = rr() * Math.PI * 2, rad = 0.3 + rr() * 0.55;
    const bx = Math.round(x + Math.cos(a) * rx * rad), by = Math.round(cy + Math.sin(a) * ry * rad) + 1;
    if (o.skip && o.skip(bx, by)) continue;
    const h = 1 + Math.floor(rr() * 2);
    const bl = st.blades;
    b.set(bx, by, bl[1]);
    for (let j = 1; j <= h; j++) b.set(bx + (j > 1 ? (rr() < 0.5 ? -1 : 1) : 0), by - j, bl[j === h ? 4 : 3]);
  }
}

/** Laub streuen (kleine 2-px-Blätter in 2–3 Herbsttönen) in einer Ellipse. */
export function paintLeaves(b, cx, cy, rx, ry, n, cols, seed = 0) {
  const rr = rng(`leaves:${seed}:${cx}:${cy}`);
  for (let k = 0; k < n; k++) {
    const a = rr() * Math.PI * 2, r = Math.sqrt(rr());
    const x = Math.round(cx + Math.cos(a) * rx * r), y = Math.round(cy + Math.sin(a) * ry * r);
    const col = cols[Math.floor(rr() * cols.length)];
    b.set(x, y, col);
    if (rr() < 0.6) b.set(x + (rr() < 0.5 ? 1 : -1), y, mix(col, [20, 14, 10], 0.25));
  }
}

/** Kleine Steine (je 1–3 Ellipsen mit Licht oben links, Schatten rechts unten). */
export function paintStones(b, cx, cy, rx, ry, n, seed = 0, ramp = C.stone, moss = null) {
  const rr = rng(`stones:${seed}:${cx}:${cy}`);
  for (let k = 0; k < n; k++) {
    const x = Math.round(cx + (rr() * 2 - 1) * rx), y = Math.round(cy + (rr() * 2 - 1) * ry);
    const sx = 1.2 + rr() * 1.6, sy = 0.9 + rr() * 0.7;
    b.ellipse(x + 1, y + 1, sx + 0.4, sy + 0.4, [12, 14, 12], 120);
    b.ellipse(x, y, sx + 0.5, sy + 0.5, ramp[0]);
    b.ellipse(x, y, sx, sy, rr() < 0.4 ? ramp[2] : ramp[1]);
    b.set(Math.round(x - sx * 0.4), Math.round(y - sy * 0.5), ramp[3]);
    if (moss && rr() < 0.45) b.set(Math.round(x - sx * 0.2), Math.round(y - sy * 0.8), moss[3]);
  }
}

/**
 * Pfütze: Wasser-Ellipse mit gedithertem Rand, Himmels-/Mondglanz.
 * opts: { rgb (Wasserfarbe), shine (Glanzfarbe), moon (true: Glanz leuchtet nachts) }
 */
export function paintPuddle(b, x, y, rx, ry, o = {}) {
  const water = o.rgb || [58, 84, 98], shine = o.shine || [170, 200, 212], seed = o.seed ?? 1;
  for (let py = Math.floor(y - ry - 2); py <= Math.ceil(y + ry + 2); py++)
    for (let px = Math.floor(x - rx - 2); px <= Math.ceil(x + rx + 2); px++) {
      const d = Math.hypot((px + 0.5 - x) / rx, (py + 0.5 - y) / ry) + (noise(px, py, seed) - 0.5) * 0.25;
      if (d >= 1.12) continue;
      if (d >= 1) { b.mixAt(px, py, [24, 20, 16], 0.5); continue; } // feuchter Rand
      let col = (py - y) / ry > 0.35 ? mix(water, [30, 46, 58], 0.4) : water;
      if (py < y - ry * 0.25 && px < x + rx * 0.3 && noise(px >> 1, py, seed + 3) > 0.45) col = mix(water, shine, 0.55);
      b.set(px, py, col);
    }
  const gx = Math.round(x - rx * 0.35), gy = Math.round(y - ry * 0.45);
  if (o.moon) { b.glow(gx, gy, shine); b.glow(gx + 1, gy, mix(shine, water, 0.4)); } else { b.set(gx, gy, shine); b.set(gx + 1, gy, mix(shine, water, 0.4)); }
}

// --- Fuß-Übergang: Sprites ohne eigenen Fuß ---------------------------------------------------

const footCache = new WeakMap();
const rampKeys = new Map();
const rgbKey = (r, g, bl) => (r << 16) | (g << 8) | bl;
function footColors(ramps) {
  const key = ramps.join('|');
  let m = rampKeys.get(key);
  if (!m) {
    m = new Map();
    for (const name of ramps) (RAMPS[name] || []).forEach((hex, tone) => { const [r, g, bl] = hexToRgb(hex); m.set(rgbKey(r, g, bl), tone); });
    rampKeys.set(key, m);
  }
  return m;
}

/**
 * Pflanzen-Sprite „ohne Fuß“: entfernt die Pixel des eingebauten Moos-/Gras-Fußes (Pixel, die exakt
 * zu den Rampen gehören, ab Zeile row0) – übrig bleiben nur wenige helle Halme (Anteil keep).
 * Ergebnis (je Bild einmal gecacht): { img, footW } – footW = Breite der untersten Pflanzenzeilen
 * (für Kontaktschatten). Ohne Canvas (Node) oder bei Fehlern: Originalbild.
 *   softenFoot(sprite.img, { ramps: ['moss'], row0: 26 })
 */
export function softenFoot(img, { ramps = ['moss'], row0 = 26, keep = 0.2 } = {}) {
  const hit = footCache.get(img);
  if (hit) return hit;
  let res = { img, footW: 10 };
  try {
    const w = img.width || 32, h = img.height || 32;
    const cv = makeCanvas(w, h), ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0);
    const id = ctx.getImageData(0, 0, w, h), d = id.data;
    const cols = footColors(ramps);
    for (let y = row0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        if (d[i + 3] < 40) continue;
        const tone = cols.get(rgbKey(d[i], d[i + 1], d[i + 2]));
        if (tone === undefined) continue;
        if (tone >= 3 && noise(x, y, 77) < keep) continue; // ein paar helle Halme bleiben
        d[i + 3] = 0;
      }
    ctx.putImageData(id, 0, 0);
    // Breite der untersten drei Zeilen mit Pflanze
    let last = -1;
    for (let y = h - 1; y >= 0 && last < 0; y--) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { last = y; break; }
    let fw = 0;
    for (let y = Math.max(0, last - 2); y <= last; y++) {
      let x0 = w, x1 = -1;
      for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
      if (x1 >= 0) fw = Math.max(fw, x1 - x0 + 1);
    }
    res = { img: cv, footW: Math.max(3, fw), last };
  } catch { /* ohne Canvas: Original */ }
  footCache.set(img, res);
  return res;
}

// --- Einbettung pro Stellplatz ----------------------------------------------------------------

/**
 * Hintergrund-Betten für alle Stellplätze der Szene (auch freie – sie zeigen, wo etwas wachsen kann).
 * plan(spot, rnd) → { bed: { style, rx, ry, blades, … } | null } (null: kein Bett, z. B. auf Stamm/Fels)
 * rnd = rng(`<region>:bed:<x>:<y>`) in Inhaltskoordinaten (stabil beim Wachsen).
 *   paintBeds(b, scene, (s, rnd) => ({ bed: { style: 'moss', rx: 11 + rnd() * 4 } }))
 */
export function paintBeds(b, scene, plan, salt = 'bed') {
  for (const s of scene.spots) {
    const rnd = rng(`${scene.region}:${salt}:${s.x - scene.ox}:${s.y - scene.oy}`);
    const p = plan(s, rnd);
    if (!p || !p.bed) continue;
    paintBed(b, s.x, s.y, { seed: Math.floor(rnd() * 1e6), ...p.bed });
  }
}

/**
 * Fuß-Büschel-Teile für alle Stellplätze (kommen vor dem Pflanzenfuß, ragen über den Fußrand):
 * plan(spot, rnd) → { feet: [{ prop: 'foot_moss', v?, dx, dy? }, …] }.
 * Standard-Versatz: ±5..9 px seitlich, 1 px unter dem Fußpunkt (so decken sie nur den Fußrand,
 * nie die Pflanze). Rückgabe: Teile für pieces() – ohne spot/yield, sie bleiben auch bei Belegung.
 *   pieces.push(...embedPieces(scene, (s, rnd) => ({ feet: [{ prop: 'foot_moss' }, { prop: 'foot_fern' }] })))
 */
export function embedPieces(scene, plan, salt = 'feet') {
  const out = [];
  for (const s of scene.spots) {
    const rnd = rng(`${scene.region}:${salt}:${s.x - scene.ox}:${s.y - scene.oy}`);
    const p = plan(s, rnd);
    if (!p?.feet) continue;
    p.feet.forEach((f, k) => {
      const side = k % 2 ? 1 : -1;
      const dx = f.dx ?? side * (5 + Math.floor(rnd() * 5));
      out.push({
        prop: f.prop, v: f.v ?? Math.floor(rnd() * 6), x: s.x + dx, y: s.y + (f.dy ?? 1),
        z: s.z + 0.02 + k * 0.001, flip: f.flip ?? dx > 0,
      });
    });
  }
  return out;
}

// --- Vordergrund ------------------------------------------------------------------------------

/**
 * Plätze für Vordergrund-Elemente an den Rändern der Welt (Farnwedel, Äste, Gräser …), die
 * garantiert keine (auch keine spätere) Pflanze und keine Tipp-Fläche berühren: alle Spots
 * (frei oder belegt) werden mit Sicherheitsrand gemieden.
 *   fgSlots(scene, rng('wald:fg'), { sides: ['bottom','left','right','top'], n: 10, w: 26, h: 18 })
 * → [{ x, y, side, w, h }]: x/y = Anker (bottom/left/right: unterer Rand-Mittelpunkt des Elements,
 * top: oberer Rand), side sagt, von wo es ins Bild ragt (Sprites ggf. spiegeln: right → flip).
 */
export function fgSlots(scene, rnd, { sides = ['bottom', 'left', 'right'], n = 10, w = 26, h = 18, gap = 14, margin = 5, depth = 0.7 } = {}) {
  const { W, H } = scene;
  const boxes = scene.spots.map((s) => ({ x0: s.x - 12 - margin, x1: s.x + 12 + margin, y0: s.y - 26 - margin, y1: s.y + 3 + margin }));
  const out = [];
  const hit = (b) => boxes.some((q) => !(q.x1 < b.x0 || q.x0 > b.x1 || q.y1 < b.y0 || q.y0 > b.y1))
    || out.some((o) => Math.abs(o.x - b.cx) < gap && Math.abs(o.y - b.cy) < gap);
  for (let k = 0, tries = 0; out.length < n && tries < n * 14; tries++) {
    const side = sides[k % sides.length];
    let x, y, b;
    if (side === 'bottom') { x = Math.round(w / 2 + rnd() * (W - w)); y = H + Math.floor(rnd() * 3); b = { x0: x - w / 2, x1: x + w / 2, y0: y - h * depth, y1: y }; }
    else if (side === 'top') { x = Math.round(w / 2 + rnd() * (W - w)); y = -Math.floor(rnd() * 3); b = { x0: x - w / 2, x1: x + w / 2, y0: y, y1: y + h * depth }; }
    else if (side === 'left') { x = Math.floor(rnd() * 3); y = Math.round(h + rnd() * (H - h * 1.5)); b = { x0: x, x1: x + w * depth, y0: y - h, y1: y }; }
    else { x = W - Math.floor(rnd() * 3); y = Math.round(h + rnd() * (H - h * 1.5)); b = { x0: x - w * depth, x1: x, y0: y - h, y1: y }; }
    b.cx = x; b.cy = y;
    if (hit(b)) continue;
    out.push({ x, y, side, w, h });
    k++;
  }
  return out;
}
