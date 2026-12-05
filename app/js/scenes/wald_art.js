// Wald – Sprites (Teile). Zeichnet die Requisiten, Tiere und Pflanzen-Deko des Waldes
// per PixelArt (Rampen oben, Maße SZ). Layout und Boden liegen in wald.js.
import { PixelArt, OUTLINE, SHADE, BASE, LIGHT, HIGH, C, mix, fin } from '../scenekit/draw.js';
import { rng, noise } from '../scenekit/rng.js';

// --- eigene Rampen [outline, shade, base, light, highlight] -----------------------
export const H = {
  bark: ['#24180f', '#3c2a1c', '#56402c', '#70563c', '#8c7050'],
  oldbark: ['#1e1a14', '#36302a', '#4c463a', '#66604e', '#827c66'],
  darkwood: ['#2a1a14', '#432a1e', '#5e3c28', '#7a5236', '#966c48'],
  cut: ['#5e4026', '#a07448', '#c49a64', '#dcb880', '#f0d8a4'],
  roof: ['#1c2618', '#2e4024', '#44582e', '#5e7438', '#7e924a'],
  crown: ['#10241a', '#1a3824', '#26502e', '#386a36', '#568642'],
  crown2: ['#122218', '#1e3622', '#2e4e2a', '#446a34', '#668a44'],
  autumn: ['#3a2410', '#6a4218', '#94622a', '#b8843a', '#d8aa58'],
  wicker: ['#5a3c1c', '#9a6a34', '#c8944c', '#e0b46c', '#f2d494'],
  fox: ['#4a1e0e', '#8a3e18', '#c4642a', '#e08a44', '#f4b878'],
  hedge: ['#2a2018', '#4a3a2c', '#6a5640', '#8a7456', '#aa9472'],
  owl: ['#2c241e', '#54463a', '#7a6852', '#a08a6c', '#c4b090'],
  web: ['#6a7068', '#8a9088', '#a4aaa2', '#c0c6bc', '#e4ead8'],
  fern: ['#14301c', '#22492a', '#326636', '#4a8442', '#70a454'],
  water: ['#1a2c3a', '#24465a', '#2f5e70', '#4a8088', '#8cc0b8'],
};

export const TREE_SIZES = [{ rx: 15, ry: 12 }, { rx: 18, ry: 14 }, { rx: 30, ry: 21 }];
export const crownDims = (size) => { const { rx, ry } = TREE_SIZES[size]; return { rx, ry, W: 2 * rx + 5, H: 2 * ry + 5 }; };

// Sprite-Maße [w, h, ax, ay] der Objekte (für Boxen und Sprites)
export const SZ = {
  hut: [50, 48, 25, 47], fire: [22, 15, 11, 13], bench: [24, 9, 12, 8], woodpile: [20, 16, 10, 15],
  basket: [14, 11, 7, 10], log: [58, 17, 29, 16], stump: [18, 14, 9, 13], boulder0: [26, 18, 13, 17],
  boulder1: [20, 14, 10, 13], boulder2: [13, 9, 6, 8], hochsitz: [28, 58, 14, 57], wetstone: [16, 8, 8, 7],
  sign: [14, 20, 6, 19],
};

// --- Teile (Sprites) -------------------------------------------------------------------

export const BUILD = {
  crown(v) {
    const size = Math.floor(v / 10), vv = v % 10;
    const { rx, ry, W, H: Hh } = crownDims(size);
    const a = new PixelArt(W, Hh);
    const cx = rx + 2, cy = Hh - ry - 3;
    const ramp = vv === 3 || vv === 6 ? H.crown2 : H.crown;
    const rr = rng(`wald:crown:${v}`);
    // Umriss: Hauptellipse + Lappen + kleine Blattbögen am Rand
    const blob = a.layer(ramp);
    blob.ellipse(cx, cy, rx - 3, ry - 2.5);
    const lobes = size === 2 ? 9 : 6;
    for (let k = 0; k < lobes; k++) {
      const ang = (k / lobes) * Math.PI * 2 + rr() * 0.5;
      blob.ellipse(cx + Math.cos(ang) * (rx - 6), cy + Math.sin(ang) * (ry - 5), 5 + rr() * (size === 2 ? 4 : 2), 4 + rr() * 2.5);
    }
    // Blattbüschel (oben links hell, unten rechts dunkel), von oben nach unten überlappend
    const pts = [];
    const step = size === 2 ? 8 : 7;
    for (let y = cy - ry; y <= cy + ry; y += step - 1)
      for (let x = cx - rx; x <= cx + rx; x += step) {
        const px = Math.round(x + (rr() - 0.5) * 3 + ((y / (step - 1)) % 2) * 2), py = Math.round(y + (rr() - 0.5) * 2);
        if (blob.has(px, py) && blob.has(px, py + 2)) pts.push([px, py]);
      }
    const autumn = vv === 2 || vv === 5;
    const cl = a.layer(ramp, { outline: false, shading: false });
    const al = a.layer(H.autumn, { outline: false, shading: false });
    const arc = (px, py, r0, from, to, tone) => {
      for (let k = 0; k <= 10; k++) {
        const ang = from + ((to - from) * k) / 10;
        const x = Math.round(px + Math.cos(ang) * r0), y = Math.round(py + Math.sin(ang) * r0 * 0.7);
        if (blob.has(x, y) && blob.has(x, y - 1) && blob.has(x, y + 1)) cl.set(x, y, tone);
      }
    };
    for (const [px, py] of pts) {
      const r0 = size === 2 ? 4.2 : 3.4;
      const l = (px - cx) / rx + (py - cy) / ry;
      if (l < -0.3) {
        arc(px, py, r0, Math.PI * 1.05, Math.PI * 1.75, LIGHT);
        if (blob.has(px - 1, py - 2)) cl.set(px - 1, py - 2, HIGH);
        arc(px, py + 0.5, r0, Math.PI * 0.2, Math.PI * 0.7, BASE);
      } else if (l < 0.5) {
        arc(px, py, r0, Math.PI * 1.15, Math.PI * 1.65, LIGHT);
        arc(px, py, r0, Math.PI * 0.15, Math.PI * 0.85, SHADE);
      } else arc(px, py, r0, Math.PI * 0.1, Math.PI * 0.9, SHADE);
    }
    // Herbstblätter / Lichttupfer (einzelne Pixel)
    for (let k = 0; k < (size === 2 ? 16 : 7); k++) {
      const px = Math.round(cx - rx * 0.7 + rr() * rx * 1.2), py = Math.round(cy - ry * 0.75 + rr() * ry * 1.1);
      if (!blob.has(px, py) || !blob.has(px, py - 1)) continue;
      if (autumn) al.set(px, py, rr() < 0.5 ? LIGHT : BASE);
      else cl.set(px, py, HIGH);
    }
    // Unterseite dunkel (Schatten unter dem Laub)
    const und = a.layer(ramp, { outline: false, shading: false });
    for (let x = 0; x < W; x++) for (let y = Hh - 1; y > 0; y--) if (blob.has(x, y)) { und.set(x, y, SHADE); if (blob.has(x, y - 1)) und.set(x, y - 1, SHADE); break; }
    return fin(a, cx, Hh - 1);
  },

  hut() {
    const [w, h, ax, ay] = SZ.hut;
    const a = new PixelArt(w, h);
    // Schornstein (hinter dem Dach)
    const ch = a.layer('stone');
    ch.rect(36, 3, 5, 12);
    a.layer('stone', { outline: false, shading: false }).set(37, 5, SHADE).set(39, 8, SHADE).set(37, 11, SHADE).rect(35, 2, 7, 1, LIGHT);
    const smoke = a.layer('petal_white', { outline: false, shading: false });
    smoke.set(38, 0, LIGHT).set(39, 0, BASE).set(37, 1, BASE);
    // Fundament
    a.layer('stone').rect(5, 44, 40, 2);
    a.layer('stone', { outline: false, shading: false }).set(9, 45, SHADE).set(18, 44, LIGHT).set(28, 45, SHADE).set(37, 44, LIGHT);
    // Blockwand
    const wall = a.layer(H.bark, { shading: false });
    for (let y = 24; y <= 43; y++) {
      const k = (y - 24) % 4;
      wall.rect(6, y, 38, 1, k === 0 ? LIGHT : k === 3 ? OUTLINE : k === 2 ? SHADE : BASE);
    }
    // Balkenköpfe an den Ecken
    const ends = a.layer(H.cut, { shading: false });
    for (let y = 24; y <= 40; y += 4) {
      ends.rect(3, y, 3, 3, BASE).set(3, y, LIGHT).set(4, y + 1, SHADE);
      ends.rect(44, y, 3, 3, BASE).set(44, y, LIGHT).set(45, y + 1, SHADE);
    }
    // Giebel (senkrechte Bretter)
    const gab = a.layer(H.darkwood, { shading: false, outline: false });
    for (let y = 9; y <= 23; y++) {
      const hw = Math.round((y - 7) * 1.25);
      for (let x = 25 - hw; x <= 25 + hw; x++) gab.set(x, y, x % 4 === 1 ? SHADE : y < 12 ? LIGHT : BASE);
    }
    // Dachfenster rund (leuchtet)
    a.layer(H.darkwood).ellipse(25, 16, 3, 3);
    const aw = a.layer('lamp', { outline: false, shading: false, glow: true });
    aw.ellipse(25, 16, 2, 2, BASE).set(24, 15, HIGH).set(25, 15, LIGHT);
    // Dach (bemooste Schindeln), zwei Schrägen
    const roof = a.layer(H.roof);
    for (let x = 1; x <= 49; x++) {
      const dist = Math.abs(x - 25);
      const yt = 3 + Math.round(dist * 0.85);
      if (yt > 26) continue;
      for (let j = 0; j < 5; j++) roof.set(x, yt + j);
    }
    const sh = a.layer(H.roof, { outline: false, shading: false });
    for (let x = 2; x <= 48; x++) {
      const dist = Math.abs(x - 25), yt = 3 + Math.round(dist * 0.85);
      if (yt > 25) continue;
      if ((x + (dist % 2) * 2) % 4 === 0) sh.set(x, yt + 3, SHADE);
      if (noise(x, 1, 51) > 0.6) sh.set(x, yt, HIGH);
      sh.set(x, yt + 4, SHADE);
    }
    const moss = a.layer('wa_moos', { outline: false });
    for (const [x, y] of [[12, 13], [13, 13], [16, 10], [34, 11], [35, 11], [40, 15], [8, 17], [44, 19]]) moss.set(x, y, LIGHT).set(x, y + 1);
    // Tür
    const door = a.layer(H.darkwood);
    door.rect(11, 29, 9, 15);
    const dp = a.layer(H.darkwood, { outline: false, shading: false });
    for (let y = 30; y <= 43; y++) { dp.set(13, y, SHADE); dp.set(16, y, SHADE); }
    dp.rect(11, 33, 9, 1, LIGHT).rect(11, 39, 9, 1, LIGHT);
    a.layer('lamp', { outline: false, shading: false }).set(18, 37, SHADE);
    // Laterne neben der Tür (leuchtet)
    a.layer('dark', { outline: false, shading: false }).set(23, 26, HIGH).set(24, 26, HIGH).set(23, 27, HIGH);
    const lf = a.layer('dark');
    lf.rect(22, 28, 3, 4, HIGH);
    const lg = a.layer('lamp', { outline: false, shading: false, glow: true });
    lg.set(23, 29, HIGH).set(23, 30, BASE);
    // Fenster mit Fensterladen und Blumenkasten
    a.layer('leaf_sage').rect(27, 28, 2, 8).rect(41, 28, 2, 8);
    const fr = a.layer(H.cut);
    fr.rect(29, 28, 12, 9);
    const gl = a.layer('lamp', { outline: false, shading: false, glow: true });
    gl.rect(30, 29, 10, 7, BASE);
    gl.rect(30, 29, 4, 3, LIGHT).set(30, 29, HIGH);
    const mull = a.layer(H.cut, { outline: false, shading: false });
    mull.rect(34, 29, 1, 7, SHADE).rect(30, 32, 10, 1, SHADE);
    const box = a.layer(H.darkwood);
    box.rect(28, 37, 14, 2);
    const fl = a.layer('petal_red', { outline: false, shading: false });
    fl.set(29, 36, LIGHT).set(32, 35, BASE).set(36, 36, LIGHT).set(39, 35, BASE);
    a.layer('petal_white', { outline: false, shading: false }).set(31, 36, HIGH).set(34, 35, LIGHT).set(38, 36, HIGH);
    a.layer('leaf', { outline: false, shading: false }).set(30, 36, BASE).set(33, 36, BASE).set(35, 36, SHADE).set(37, 36, BASE).set(40, 36, SHADE);
    return fin(a, ax, ay, { halo: { dx: 10, dy: -15, r: 18, rgb: [255, 196, 110], a: 0.3 } });
  },

  fire() {
    const [w, h, ax, ay] = SZ.fire;
    const a = new PixelArt(w, h);
    // Glut/Asche
    a.layer('dark', { outline: false, shading: false }).ellipse(11, 10, 7, 2.6, HIGH);
    // Holzscheite
    const lg = a.layer('wood');
    lg.line(5, 11, 15, 7).line(5, 7, 16, 11);
    // (Flammen: animierte Bildfolge fireflame, siehe wald.js fx.anim)
    const emb = a.layer('petal_orange', { outline: false, shading: false, glow: true });
    emb.set(8, 9, BASE).set(11, 8, LIGHT).set(13, 9, BASE).set(10, 10, SHADE);
    // Steinring
    const st = a.layer('stone');
    for (let k = 0; k < 11; k++) {
      const ang = (k / 11) * Math.PI * 2;
      const x = 11 + Math.cos(ang) * 8.4, y = 10 + Math.sin(ang) * 2.8;
      if (Math.sin(ang) < -0.3 && k % 2) continue;
      st.rect(Math.round(x) - 1, Math.round(y), 2, 2);
    }
    return fin(a, ax, ay, { halo: { dx: 0, dy: -6, r: 24, rgb: [255, 170, 80], a: 0.42 } });
  },

  bench(v) {
    const [w, h, ax, ay] = SZ.bench;
    const a = new PixelArt(w, h);
    const lg = a.layer(H.bark);
    lg.rect(2, 2, 18, 4);
    const tex = a.layer(H.bark, { outline: false, shading: false });
    for (let x = 4; x < 19; x += 4) tex.set(x, 3, SHADE).set(x + 1, 4, SHADE);
    const end = a.layer(H.cut);
    end.ellipse(20.5, 4, 1.6, 2.4);
    a.layer(H.cut, { outline: false, shading: false }).set(20, 4, SHADE);
    a.layer(H.bark).rect(4, 6, 2, 1).rect(16, 6, 2, 1);
    if (v) a.layer('wa_moos', { outline: false }).rect(6, 1, 5, 1);
    else a.layer('petal_white', { outline: false, shading: false }).set(8, 1, SHADE);
    return fin(a, ax, ay);
  },

  woodpile(v) {
    const [w, h, ax, ay] = SZ.woodpile;
    const a = new PixelArt(w, h);
    const rows = v ? [[3, 12, 4], [5, 8, 3], [7, 4, 2]] : [[2, 12, 4], [4, 8, 4], [6, 4, 3]];
    for (const [x0, y, n] of rows)
      for (let k = 0; k < n; k++) {
        const l = a.layer(H.cut);
        l.ellipse(x0 + k * 4 + 1.5, y, 1.9, 1.9);
        a.layer(H.cut, { outline: false, shading: false }).set(x0 + k * 4 + 1, y, SHADE).set(x0 + k * 4, y - 1, HIGH);
      }
    const p = a.layer(H.darkwood);
    p.rect(1, 3, 1, 12).rect(18, 3, 1, 12);
    a.layer('wa_moos', { outline: false }).set(6, 2).set(7, 2).set(12, 2);
    return fin(a, ax, ay);
  },

  basket(v) {
    const [w, h, ax, ay] = SZ.basket;
    const a = new PixelArt(w, h);
    // Pilze im Korb
    const caps = a.layer(v ? 'gh_butternut' : 'cap_red');
    caps.ellipse(5, 4, 2.4, 1.6).ellipse(9, 3.5, 2.2, 1.6);
    a.layer('petal_white', { outline: false, shading: false }).set(4, 3, HIGH).set(9, 3, HIGH);
    a.layer(H.wicker, { outline: false, shading: false }).line(2, 5, 7, 0, LIGHT).line(7, 0, 12, 5, LIGHT);
    const k = a.layer(H.wicker);
    k.rect(2, 5, 11, 5);
    const wv = a.layer(H.wicker, { outline: false, shading: false });
    for (let x = 2; x < 13; x++) for (let y = 5; y < 10; y++) if ((x + y) % 3 === 0) wv.set(x, y, SHADE);
    wv.rect(2, 5, 11, 1, HIGH);
    return fin(a, ax, ay);
  },

  log(v) {
    const [w, h, ax, ay] = SZ.log;
    const a = new PixelArt(w, h);
    // Stamm
    const lg = a.layer(H.bark);
    lg.rect(3, 5, 48, 10);
    // abgebrochenes Ende links
    lg.set(2, 7).set(2, 8).set(1, 9).set(2, 11);
    const tex = a.layer(H.bark, { outline: false, shading: false });
    for (let x = 4; x < 50; x++) {
      if (noise(x, 2, 61) > 0.7) tex.set(x, 9 + (x % 2), SHADE);
      if (noise(x, 3, 61) > 0.75) tex.set(x, 12, SHADE);
      tex.set(x, 14, SHADE);
      if (noise(x, 4, 61) > 0.8) tex.set(x, 7, LIGHT);
    }
    // Schnittfläche rechts
    const end = a.layer(H.cut);
    end.ellipse(52, 10, 3.2, 5.4);
    const rings = a.layer(H.cut, { outline: false, shading: false });
    rings.ellipse(52, 10, 1.6, 3, SHADE).set(52, 10, BASE).set(51, 7, HIGH);
    // Moosdecke oben (hängt unregelmäßig herab)
    const moss = a.layer('wa_moos');
    for (let x = 6; x < 46; x++) {
      const dn = noise(x >> 1, 5, 62);
      const yb = 6 + (dn > 0.7 ? 2 : dn > 0.4 ? 1 : 0);
      if (noise(x, 6, 63) > 0.92) continue;
      for (let y = 4; y <= yb; y++) moss.set(x, y);
    }
    const mh = a.layer('wa_moos', { outline: false, shading: false });
    for (let x = 7; x < 45; x += 3) mh.set(x + (x % 2), 4, HIGH);
    // kleine Konsolenpilze an der Seite und ein Farnwedel
    const br = a.layer('gh_pumpkin_beige');
    br.rect(30, 11, 3, 1).rect(34, 12, 2, 1);
    const fern = a.layer(H.fern, { outline: false, shading: false });
    fern.line(12, 4, 9, 0, BASE).set(10, 2, LIGHT).set(8, 1, LIGHT).set(11, 1, BASE).set(9, 3, BASE);
    if (v) a.layer('cap_red').ellipse(40, 4, 1.5, 1);
    return fin(a, ax, ay);
  },

  stump(v) {
    const [w, h, ax, ay] = SZ.stump;
    const a = new PixelArt(w, h);
    const bk = a.layer(H.bark);
    bk.rect(3, 4, 12, 8);
    bk.rect(1, 10, 3, 2).rect(14, 10, 3, 2);
    const tex = a.layer(H.bark, { outline: false, shading: false });
    for (const x of [5, 8, 11]) for (let y = 6; y <= 11; y++) if ((x + y) % 3) tex.set(x, y, SHADE);
    const top = a.layer(H.cut);
    top.ellipse(9, 3.5, 6, 2.2);
    const rings = a.layer(H.cut, { outline: false, shading: false });
    rings.ellipse(9, 3.5, 3.2, 1.1, SHADE).set(9, 3, BASE).set(5, 3, HIGH);
    a.layer('wa_moos', { outline: false }).rect(3, 7, 2, 4).set(5, 10);
    if (v === 2) a.layer('cap_red').set(14, 8).set(15, 8);
    if (v === 1) a.layer('gh_pumpkin_beige').rect(14, 6, 2, 1);
    return fin(a, ax, ay);
  },

  boulder0(v) { return boulder(0, v); },
  boulder1(v) { return boulder(1, v); },
  boulder2(v) { return boulder(2, v); },

  hochsitz() {
    const [w, h, ax, ay] = SZ.hochsitz;
    const a = new PixelArt(w, h);
    // hintere Beine
    const back = a.layer(H.darkwood);
    back.rect(7, 26, 2, 26).rect(19, 26, 2, 26);
    // Plattform
    const pl = a.layer(H.bark);
    pl.rect(3, 24, 22, 4);
    const pt = a.layer(H.bark, { outline: false, shading: false });
    for (let x = 4; x < 24; x += 3) pt.set(x, 25, SHADE);
    pt.rect(3, 24, 22, 1, HIGH);
    // Geländer
    const rail = a.layer(H.bark);
    rail.rect(3, 14, 2, 10).rect(23, 14, 2, 10).rect(3, 14, 22, 2);
    a.layer(H.bark, { outline: false, shading: false }).rect(5, 14, 18, 1, LIGHT);
    // vordere Beine (schräg nach außen)
    const legs = a.layer(H.bark);
    legs.line(4, 28, 2, 55).line(5, 28, 3, 55).line(23, 28, 25, 55).line(24, 28, 26, 55);
    // Leiter
    const lad = a.layer(H.cut);
    lad.line(10, 28, 9, 55).line(17, 28, 18, 55);
    for (let y = 32; y <= 53; y += 5) lad.line(10, y, 17, y);
    a.layer('wa_moos', { outline: false }).rect(2, 53, 3, 2).rect(24, 53, 3, 2);
    return fin(a, ax, ay);
  },

  wetstone(v) {
    const [w, h, ax, ay] = SZ.wetstone;
    const a = new PixelArt(w, h);
    a.layer(H.water, { outline: false, shading: false }).rect(1, 5, 14, 2, LIGHT).set(0, 6, HIGH).set(15, 6, HIGH);
    a.layer('stone').ellipse(8, 4, 6.4, 2.6);
    a.layer('wa_moos', { outline: false }).ellipse(6.5, 3, 3, 1);
    void v;
    return fin(a, ax, ay);
  },

  sign() {
    const [w, h, ax, ay] = SZ.sign;
    const a = new PixelArt(w, h);
    a.layer(H.darkwood).rect(5, 3, 2, 16);
    const b1 = a.layer(H.cut);
    b1.rect(1, 4, 11, 3).set(12, 5);
    const b2 = a.layer(H.cut);
    b2.rect(2, 9, 10, 3).set(1, 10);
    const t = a.layer(H.darkwood, { outline: false, shading: false });
    for (const x of [3, 5, 7, 9]) t.set(x, 5, SHADE);
    for (const x of [4, 6, 8]) t.set(x, 10, SHADE);
    a.layer('wa_moos', { outline: false }).rect(4, 18, 4, 1).set(5, 17);
    return fin(a, ax, ay);
  },

  // --- kleine Deko -------------------------------------------------------------------
  minimush(v) {
    const a = new PixelArt(9, 7);
    const ramp = ['gh_butternut', 'bw_russet', 'gh_pumpkin_beige'][v % 3];
    a.layer('cream').rect(2, 4, 1, 2).rect(6, 3, 1, 3);
    const cp = a.layer(ramp);
    cp.ellipse(2.5, 3, 1.8, 1).ellipse(6.5, 2, 2.2, 1.2);
    a.layer('cream', { outline: false, shading: false }).set(4, 5, LIGHT);
    a.layer(ramp, { outline: false, shading: false }).set(4, 4, BASE).set(4, 3, LIGHT);
    return fin(a, 4, 6);
  },
  glowmush(v) {
    const a = new PixelArt(9, 8);
    a.layer('cream').rect(3, 4, 1, 3).rect(6, 5, 1, 2);
    const g = a.layer('wa_glow', { glow: true });
    g.ellipse(3.5, 3, 2.2, 1.3).ellipse(6.5, 4.4, 1.5, 0.9);
    if (v) g.set(1, 6);
    a.layer('wa_moos', { outline: false, shading: false }).rect(1, 7, 7, 1, BASE);
    return fin(a, 4, 7, { halo: { dx: 0, dy: -4, r: 10, rgb: [110, 240, 210], a: 0.32 } });
  },
  fern(v) {
    const a = new PixelArt(15, 11);
    const f = a.layer(v === 2 ? H.crown2 : H.fern, { outline: false, shading: false });
    const fronds = [[7, 10, 1, 2], [7, 10, 13, 3], [7, 10, 4, 0], [7, 10, 10, 0], [7, 10, 7, 1]];
    for (const [x0, y0, x1, y1] of fronds) {
      f.line(x0, y0, x1, y1, SHADE);
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 1; i < n; i += 2) {
        const px = Math.round(x0 + ((x1 - x0) * i) / n), py = Math.round(y0 + ((y1 - y0) * i) / n);
        f.set(px - 1, py, x1 < x0 ? LIGHT : BASE).set(px + 1, py, x1 < x0 ? BASE : LIGHT).set(px, py - 1, HIGH);
      }
    }
    f.set(6, 10, OUTLINE).set(7, 10, OUTLINE).set(8, 10, OUTLINE);
    return fin(a, 7, 10);
  },
  acorns() {
    const a = new PixelArt(8, 4);
    a.layer('gh_butternut').set(1, 2).set(5, 2);
    a.layer('wood').set(1, 1).set(5, 1).set(6, 1);
    return fin(a, 4, 3);
  },
  pebbles(v) {
    const a = new PixelArt(11, 5);
    const s = a.layer('stone');
    s.ellipse(3, 2.6, 2, 1.3);
    if (v !== 1) s.ellipse(7.5, 3, 1.4, 1);
    a.layer('stone').set(9, 3);
    return fin(a, 5, 4);
  },
  frog() {
    const a = new PixelArt(8, 6);
    const f = a.layer('leaf');
    f.rect(2, 2, 4, 3).set(1, 4).set(6, 4);
    a.layer('cream', { outline: false, shading: false }).set(2, 2, HIGH).set(5, 2, HIGH);
    a.layer('dark', { outline: false, shading: false }).set(2, 1, BASE).set(5, 1, BASE);
    return fin(a, 4, 5);
  },
  flowers(v) {
    const a = new PixelArt(11, 8);
    a.layer('stem', { outline: false, shading: false }).line(2, 7, 2, 4, BASE).line(5, 7, 6, 3, SHADE).line(8, 7, 8, 5, BASE);
    a.layer('leaf', { outline: false, shading: false }).set(3, 6, LIGHT).set(7, 6, BASE).set(4, 7, BASE);
    const ramp = ['petal_white', 'petal_purple', 'petal_white'][v % 3];
    const p = a.layer(ramp, { outline: false, shading: false });
    for (const [x, y] of [[2, 3], [6, 2], [8, 4]]) p.set(x - 1, y, LIGHT).set(x + 1, y, BASE).set(x, y - 1, HIGH).set(x, y + 1, BASE);
    const ctr = a.layer('petal_yellow', { outline: false, shading: false });
    for (const [x, y] of [[2, 3], [6, 2], [8, 4]]) ctr.set(x, y, LIGHT);
    return fin(a, 5, 7);
  },
  tuft(v) {
    const a = new PixelArt(11, 10);
    const g = a.layer(v === 1 ? H.fern : 'wa_moos', { outline: false, shading: false });
    for (const [tx, ty] of [[1, 3], [3, 0], [5, 1], [8, 2], [9, 5], [4, 3], [2, 6], [7, 5]]) {
      g.line(5, 9, tx, ty, tx < 5 ? LIGHT : BASE);
      g.set(tx, ty, HIGH);
    }
    g.set(4, 9, SHADE).set(5, 9, OUTLINE).set(6, 9, SHADE);
    return fin(a, 5, 9);
  },
  leafpile(v) {
    const a = new PixelArt(12, 6);
    const ramps = ['petal_orange', 'bw_russet', 'petal_yellow'];
    for (let i = 0; i < 8; i++) {
      const n = Math.floor(noise(i, v, 71) * 1e6);
      const x = 1 + (n % 9), y = 1 + ((n >> 4) % 4);
      a.layer(ramps[(n >> 8) % 3], { outline: false, shading: false }).set(x, y, LIGHT).set(x + 1, y, BASE).set(x, y + 1, SHADE);
    }
    return fin(a, 6, 5);
  },
  pinecone() {
    const a = new PixelArt(5, 6);
    const p = a.layer('wood');
    p.rect(1, 1, 3, 4);
    a.layer('wood', { outline: false, shading: false }).set(1, 2, HIGH).set(3, 3, SHADE).set(2, 4, SHADE);
    return fin(a, 2, 5);
  },
  twig(v) {
    const a = new PixelArt(13, 5);
    const t = a.layer(H.bark, { outline: false, shading: false });
    t.line(1, 3, 11, 2, BASE).line(5, 3, 7, 1, LIGHT);
    if (v) t.line(8, 2, 10, 0, BASE);
    a.layer(H.bark, { outline: false, shading: false }).line(2, 4, 11, 3, OUTLINE);
    if (v === 2) a.layer('leaf', { outline: false, shading: false }).set(10, 1, LIGHT);
    return fin(a, 6, 4);
  },
  mossclump() {
    const a = new PixelArt(10, 5);
    a.layer('wa_moos').ellipse(5, 3, 3.6, 1.6);
    a.layer('wa_moos', { outline: false, shading: false }).set(3, 2, HIGH).set(6, 2, LIGHT);
    return fin(a, 5, 4);
  },
  squirrel() {
    const a = new PixelArt(11, 12);
    a.layer('petal_orange').rect(1, 3, 2, 6).rect(2, 1, 2, 3).set(4, 1).set(3, 9);
    a.layer('petal_orange', { outline: false, shading: false }).set(2, 1, HIGH).set(1, 4, LIGHT).set(1, 5, LIGHT);
    const body = a.layer('bw_russet');
    body.rect(5, 6, 3, 5);
    body.set(4, 8).set(4, 9).set(8, 10);
    const head = a.layer('bw_russet');
    head.rect(6, 3, 3, 3).set(9, 5, LIGHT);
    head.set(6, 2, BASE);
    a.layer('cream', { outline: false, shading: false }).set(7, 7, LIGHT).set(7, 8, LIGHT).set(7, 9, BASE);
    a.layer('dark', { outline: false, shading: false }).set(8, 4, BASE);
    a.layer('gh_butternut', { outline: false, shading: false }).set(9, 7, BASE);
    return fin(a, 6, 11);
  },
  hedgehog() {
    const a = new PixelArt(12, 8);
    const b = a.layer(H.hedge);
    b.ellipse(5.5, 4.5, 4.6, 2.8);
    const sp = a.layer(H.hedge, { outline: false, shading: false });
    for (let x = 2; x <= 9; x++) for (let y = 2; y <= 6; y++) if ((x + y * 2) % 3 === 0 && b.has(x, y)) sp.set(x, y, (x + y) % 2 ? SHADE : HIGH);
    const face = a.layer('gh_pumpkin_beige');
    face.rect(9, 4, 2, 2).set(11, 5);
    a.layer('dark', { outline: false, shading: false }).set(10, 4, BASE).set(12, 5, BASE);
    return fin(a, 6, 7);
  },
  fox() {
    // schlafender Fuchs, eingerollt, Schwanz um die Nase
    const a = new PixelArt(19, 10);
    const body = a.layer(H.fox);
    body.ellipse(9, 5.5, 7, 3.6);
    const head = a.layer(H.fox);
    head.ellipse(4.5, 5.5, 3, 2.6);
    head.set(3, 2).set(5, 2);
    const tail = a.layer(H.fox);
    tail.ellipse(10, 7.2, 7.5, 1.8);
    a.layer('cream', { outline: false, shading: false }).set(15, 7, HIGH).set(16, 7, HIGH).set(17, 7, LIGHT).set(3, 7, LIGHT).set(4, 7, HIGH);
    a.layer('dark', { outline: false, shading: false }).set(4, 5, HIGH).set(5, 5, HIGH).set(1, 6, BASE).set(3, 3, BASE).set(5, 3, BASE);
    return fin(a, 9, 9);
  },
  owl() {
    // Eule auf dem Geländer: tags schläft sie, nachts leuchten die Augen
    const a = new PixelArt(10, 13);
    const b = a.layer(H.owl);
    b.ellipse(5, 7.5, 3.4, 4.4);
    b.set(2, 2).set(8, 2);
    const fc = a.layer(H.owl, { outline: false, shading: false });
    fc.rect(3, 4, 5, 3, HIGH);
    for (const [x, y] of [[4, 8], [6, 9], [4, 10], [6, 11]]) fc.set(x, y, SHADE);
    a.layer('dark', { outline: false, shading: false }).set(4, 5, LIGHT).set(6, 5, LIGHT);
    a.layer('gh_butternut', { outline: false, shading: false }).set(5, 6, SHADE).set(4, 12, BASE).set(6, 12, BASE);
    // Augen tags geschlossen; die offenen Augen liegen nur in der Leucht-Ebene (nachts)
    return nightEyes(a, [[4, 5], [6, 5]], 5, 12, { dx: 0, dy: -7, r: 6, rgb: [255, 220, 130], a: 0.25 });
  },
  owlhole() {
    // Kopf der Eule in der Baumhöhle: tags schlafend (Linien), nachts offene Augen
    const a = new PixelArt(9, 8);
    const h = a.layer(H.owl);
    h.ellipse(4, 4.5, 2.8, 2.6);
    h.set(2, 1).set(6, 1);
    a.layer(H.owl, { outline: false, shading: false }).rect(2, 3, 5, 2, HIGH);
    a.layer('dark', { outline: false, shading: false }).set(3, 4, LIGHT).set(5, 4, LIGHT);
    a.layer('gh_butternut', { outline: false, shading: false }).set(4, 5, SHADE);
    return nightEyes(a, [[3, 4], [5, 4]], 4, 7, { dx: 0, dy: -3, r: 6, rgb: [255, 220, 130], a: 0.25 });
  },
  web() {
    // Spinnennetz mit Tautropfen (glitzern nachts)
    const a = new PixelArt(13, 13);
    const twig = a.layer(H.bark, { outline: false, shading: false });
    twig.line(0, 12, 2, 0, BASE).line(12, 12, 11, 1, SHADE);
    const w = a.layer(H.web, { outline: false, shading: false });
    const cx = 6.5, cy = 5.5;
    for (let k = 0; k < 8; k++) {
      const ang = (k / 8) * Math.PI * 2;
      w.line(Math.round(cx), Math.round(cy), Math.round(cx + Math.cos(ang) * 5), Math.round(cy + Math.sin(ang) * 5), SHADE);
    }
    for (const rad of [2, 4]) for (let k = 0; k < 16; k++) {
      const ang = (k / 16) * Math.PI * 2;
      w.set(Math.round(cx + Math.cos(ang) * rad), Math.round(cy + Math.sin(ang) * rad), BASE);
    }
    const dew = a.layer(H.web, { outline: false, shading: false, glow: true });
    for (const [x, y] of [[3, 5], [9, 4], [6, 9], [8, 8], [5, 2]]) dew.set(x, y, HIGH);
    return fin(a, 6, 12);
  },
};

/** Sprite, dessen Augen nur nachts (Leucht-Ebene) offen sind. */
function nightEyes(a, eyes, ax, ay, halo) {
  const g = new PixelArt(a.w, a.h);
  const l = g.layer('lamp', { outline: false, shading: false });
  for (const [x, y] of eyes) l.set(x, y, BASE);
  return { img: a.toCanvas().img, glow: g.toCanvas().img, ax, ay, halo };
}

function boulder(size, v) {
  const [w, h, ax, ay] = SZ[`boulder${size}`];
  const a = new PixelArt(w, h);
  const rx = w / 2 - 1.5, ry = h / 2 - 1.2;
  const s = a.layer('stone');
  s.ellipse(w / 2, h / 2 + 0.5, rx, ry);
  if (size < 2) s.ellipse(w / 2 + rx * 0.45, h / 2 + ry * 0.35, rx * 0.55, ry * 0.6);
  // Risse und Flechten
  const t = a.layer('stone', { outline: false, shading: false });
  t.line(Math.round(w * 0.55), Math.round(h * 0.35), Math.round(w * 0.62), Math.round(h * 0.75), SHADE);
  if (v === 1) t.set(Math.round(w * 0.3), Math.round(h * 0.6), HIGH).set(Math.round(w * 0.35), Math.round(h * 0.62), HIGH);
  // Moosdecke
  const m = a.layer('wa_moos');
  m.ellipse(w / 2 - 1, h * 0.32, rx * 0.8, ry * 0.42);
  if (size < 2) m.rect(Math.round(w * 0.2), Math.round(h * 0.35), 2, 3);
  a.layer('wa_moos', { outline: false, shading: false }).set(Math.round(w * 0.35), Math.round(h * 0.22), HIGH).set(Math.round(w * 0.55), Math.round(h * 0.2), HIGH);
  if (v === 2 && size < 2) {
    a.layer('wa_glow', { glow: true }).set(Math.round(w * 0.82), Math.round(h * 0.7)).set(Math.round(w * 0.86), Math.round(h * 0.62));
    return fin(a, ax, ay, { halo: { dx: Math.round(w * 0.34), dy: -Math.round(h * 0.35), r: 8, rgb: [110, 240, 210], a: 0.3 } });
  }
  return fin(a, ax, ay);
}

// =====================================================================================
// v0.6 – neue Teile: Lichtungs-Requisiten, Tiere (Bildfolgen), Vordergrund
// =====================================================================================
H.fg = ['#08140e', '#0e2016', '#16301e', '#224628', '#34603a']; // Vordergrund: dunkler als der Boden
H.deer = ['#34200f', '#654022', '#8f5c30', '#b8844c', '#dcb078'];
H.cloth = ['#6a5a4a', '#b8a48a', '#dccbb0', '#f0e6d2', '#fbf6ea'];
Object.assign(SZ, {
  washline: [36, 26, 18, 25], chop: [14, 14, 7, 13], bucket: [9, 10, 4, 9], lanternpost: [9, 26, 4, 25],
  stumptable: [16, 18, 8, 17], cairn: [9, 11, 4, 10], brush: [20, 11, 10, 10], fairydoor: [9, 12, 4, 11],
  reed: [9, 19, 4, 18], fernbig: [22, 16, 11, 15], bluebells: [14, 11, 7, 10],
});

/** Farnwedel als Bogen: von (x0,y0) nach (x1,y1), Fiederblättchen links/rechts. */
function frond(l, x0, y0, x1, y1, bend, leaf = 2, tones = [LIGHT, BASE, HIGH]) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) + 1;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = Math.round(x0 + (x1 - x0) * u + bend * Math.sin(u * Math.PI) * 0.0), y = Math.round(y0 + (y1 - y0) * u - bend * Math.sin(u * Math.PI));
    l.set(x, y, SHADE);
    if (i > 1 && i < n - 1 && i % 2 === 0) {
      const w = Math.max(1, Math.round(leaf * Math.sin(Math.min(1, u * 1.1 + 0.15) * Math.PI * 0.8)));
      for (let k = 1; k <= w; k++) { l.set(x - k, y + (k > 1 ? 0 : 0), tones[0]); l.set(x + k, y + 1, tones[1]); }
    }
  }
  l.set(x1, y1, tones[2]);
}

Object.assign(BUILD, {
  washline() {
    const [w, h, ax, ay] = SZ.washline;
    const a = new PixelArt(w, h);
    const pole = a.layer(H.darkwood);
    pole.rect(2, 3, 2, 22).rect(32, 3, 2, 22);
    pole.set(1, 3).set(4, 3).set(31, 3).set(34, 3);
    // Leine (hängt in der Mitte leicht durch)
    const ln = a.layer(H.hedge, { outline: false, shading: false });
    for (let x = 4; x <= 31; x++) ln.set(x, 4 + Math.round(Math.sin(((x - 4) / 27) * Math.PI) * 1.6), x % 3 ? LIGHT : BASE);
    // Hemd
    const sh = a.layer(H.cloth);
    sh.rect(9, 7, 8, 9).rect(7, 7, 2, 4).rect(17, 7, 2, 4);
    a.layer(H.cloth, { outline: false, shading: false }).set(12, 7, SHADE).set(13, 7, SHADE).set(12, 8, SHADE).set(11, 12, SHADE).set(14, 13, SHADE);
    // Handtuch (terracotta, mit Streifen)
    const tw = a.layer('terracotta');
    tw.rect(21, 7, 6, 10);
    a.layer('cream', { outline: false, shading: false }).rect(21, 11, 6, 1, LIGHT).rect(21, 14, 6, 1, LIGHT);
    // kleines Tuch (salbei)
    a.layer('leaf_sage').rect(29, 7, 3, 6);
    // Wäscheklammern
    const pn = a.layer('wood', { outline: false, shading: false });
    for (const x of [10, 15, 22, 25, 30]) pn.set(x, 5, BASE).set(x, 6, SHADE);
    // Pfostenfüße mit Moos und Stein
    a.layer('wa_moos', { outline: false }).set(1, 24).set(2, 24).set(4, 24).set(31, 24).set(34, 24);
    a.layer('stone').set(33, 25).set(34, 25).set(1, 25);
    return fin(a, ax, ay);
  },
  chop() {
    const [w, h, ax, ay] = SZ.chop;
    const a = new PixelArt(w, h);
    const bk = a.layer(H.bark);
    bk.rect(2, 7, 10, 6).rect(1, 11, 2, 2).rect(11, 11, 2, 2);
    const tex = a.layer(H.bark, { outline: false, shading: false });
    for (const x of [4, 7, 10]) for (let y = 8; y <= 12; y++) if ((x + y) % 3) tex.set(x, y, SHADE);
    a.layer(H.cut).ellipse(7, 7, 5.6, 2.2);
    a.layer(H.cut, { outline: false, shading: false }).ellipse(7, 7, 3, 1.1, SHADE).set(7, 7, BASE).set(4, 7, HIGH);
    // Axt steckt im Klotz
    a.layer('wood').line(9, 6, 12, 0);
    a.layer('stone').rect(9, 1, 4, 3);
    a.layer('stone', { outline: false, shading: false }).set(9, 1, HIGH).set(10, 1, LIGHT).set(12, 3, SHADE);
    a.layer(H.cut, { outline: false, shading: false }).set(1, 13, BASE).set(12, 13, LIGHT);
    return fin(a, ax, ay);
  },
  bucket() {
    const [w, h, ax, ay] = SZ.bucket;
    const a = new PixelArt(w, h);
    a.layer('dark', { outline: false, shading: false }).line(1, 3, 3, 0, HIGH).line(3, 0, 5, 0, HIGH).line(5, 0, 7, 3, HIGH);
    const b = a.layer(H.bark);
    b.rect(1, 3, 7, 6);
    a.layer(H.bark, { outline: false, shading: false }).rect(1, 3, 7, 1, LIGHT).set(3, 5, SHADE).set(3, 6, SHADE).set(6, 5, SHADE).set(6, 6, SHADE);
    a.layer('stone', { outline: false, shading: false }).rect(1, 5, 7, 1, LIGHT).rect(1, 8, 7, 1, BASE);
    a.layer(H.water, { outline: false, shading: false }).rect(2, 3, 5, 1, LIGHT).set(3, 3, HIGH);
    return fin(a, ax, ay);
  },
  lanternpost() {
    const [w, h, ax, ay] = SZ.lanternpost;
    const a = new PixelArt(w, h);
    a.layer(H.darkwood).rect(3, 5, 2, 20).rect(3, 5, 6, 1);
    a.layer(H.darkwood, { outline: false, shading: false }).set(4, 8, SHADE).set(4, 14, SHADE).set(3, 12, HIGH);
    a.layer('dark', { outline: false, shading: false }).set(7, 6, HIGH).set(7, 7, HIGH);
    const lf = a.layer('dark');
    lf.rect(6, 8, 3, 5);
    const g = a.layer('lamp', { outline: false, shading: false, glow: true });
    g.rect(7, 9, 1, 3, BASE).set(7, 9, HIGH).set(7, 10, LIGHT);
    a.layer('wa_moos', { outline: false }).set(2, 24).set(3, 24).set(5, 24).set(4, 23);
    a.layer('stone').set(5, 25).set(6, 25);
    return fin(a, ax, ay, { halo: { dx: 3, dy: -14, r: 20, rgb: [255, 196, 110], a: 0.36 } });
  },
  stumptable() {
    const [w, h, ax, ay] = SZ.stumptable;
    const a = new PixelArt(w, h);
    const bk = a.layer(H.bark);
    bk.rect(3, 9, 10, 8).rect(1, 15, 3, 2).rect(12, 15, 3, 2);
    const tex = a.layer(H.bark, { outline: false, shading: false });
    for (const x of [5, 8, 11]) for (let y = 11; y <= 16; y++) if ((x + y) % 3) tex.set(x, y, SHADE);
    a.layer(H.cut).ellipse(8, 8.5, 6.4, 2.6);
    a.layer(H.cut, { outline: false, shading: false }).ellipse(8, 8.5, 3.6, 1.3, SHADE).set(8, 8, BASE).set(4, 8, HIGH);
    a.layer('wa_moos', { outline: false }).rect(3, 12, 2, 3).set(5, 15);
    // Tasse
    a.layer('terracotta').rect(3, 4, 4, 4);
    a.layer('cream', { outline: false, shading: false }).set(4, 4, HIGH).set(5, 4, LIGHT);
    a.layer('terracotta').set(7, 5).set(7, 6);
    // Kerze mit Flamme
    a.layer('cream').rect(10, 4, 2, 4);
    const fl = a.layer('lamp', { outline: false, shading: false, glow: true });
    fl.set(10, 2, BASE).set(10, 3, HIGH).set(11, 3, LIGHT);
    return fin(a, ax, ay, { halo: { dx: 2, dy: -12, r: 14, rgb: [255, 200, 120], a: 0.3 } });
  },
  cairn() {
    const [w, h, ax, ay] = SZ.cairn;
    const a = new PixelArt(w, h);
    for (const [cx, cy, rx, ry] of [[4.5, 8, 4, 2.2], [4, 5, 3, 1.8], [4.5, 2.6, 2, 1.4]]) {
      a.layer('stone').ellipse(cx, cy, rx, ry);
      a.layer('stone', { outline: false, shading: false }).set(Math.round(cx - rx * 0.5), Math.round(cy - ry * 0.5), HIGH);
    }
    a.layer('wa_moos', { outline: false }).set(2, 9).set(3, 9).set(6, 10);
    return fin(a, ax, ay);
  },
  brush() {
    const [w, h, ax, ay] = SZ.brush;
    const a = new PixelArt(w, h);
    const t = a.layer(H.bark, { outline: false, shading: false });
    for (const [x0, y0, x1, y1] of [[1, 8, 17, 4], [2, 5, 15, 9], [4, 9, 19, 8], [3, 3, 12, 7], [6, 2, 11, 8]]) { t.line(x0, y0, x1, y1, BASE); t.line(x0, y0 + 1, x1, y1 + 1, OUTLINE); }
    t.set(5, 5, LIGHT).set(11, 6, LIGHT).set(14, 5, HIGH).set(9, 8, LIGHT);
    const lf = a.layer('wa_moos', { outline: false, shading: false });
    lf.set(8, 6, BASE).set(9, 6, LIGHT).set(15, 7, BASE).set(4, 7, LIGHT);
    a.layer('petal_orange', { outline: false, shading: false }).set(12, 4, BASE).set(13, 4, SHADE).set(6, 8, LIGHT);
    return fin(a, ax, ay);
  },
  fairydoor() {
    const [w, h, ax, ay] = SZ.fairydoor;
    const a = new PixelArt(w, h);
    a.layer(H.darkwood).ellipse(4.5, 5.5, 3.6, 4.6).rect(1, 6, 7, 5);
    a.layer('leaf_sage', { outline: false, shading: false }).ellipse(4.5, 6, 2.4, 3.4, BASE).rect(2, 6, 5, 4, BASE);
    a.layer('leaf_sage', { outline: false, shading: false }).set(3, 4, LIGHT).set(3, 5, LIGHT).set(6, 9, SHADE).set(6, 8, SHADE);
    const g = a.layer('lamp', { outline: false, shading: false, glow: true });
    g.set(4, 4, BASE).set(5, 4, BASE).set(4, 5, LIGHT);
    a.layer('petal_yellow', { outline: false, shading: false }).set(6, 8, HIGH);
    a.layer('stone').set(2, 11).set(3, 11).set(4, 11);
    a.layer('wa_moos', { outline: false }).set(0, 10).set(8, 10).set(7, 11);
    return fin(a, ax, ay, { halo: { dx: 0, dy: -7, r: 9, rgb: [255, 210, 130], a: 0.3 } });
  },
  reed(v) {
    const [w, h, ax, ay] = SZ.reed;
    const a = new PixelArt(w, h);
    const st = a.layer('stem', { outline: false, shading: false });
    const sw = v % 3 - 1; // Neigung der Halme
    const stems = [[2, 2 + sw, 5], [4, 4 + sw, 1], [6, 7 + sw, 6]];
    for (const [x0, x1, top] of stems)
      for (let y = ay; y >= top; y--) st.set(Math.round(x0 + ((x1 - x0) * (ay - y)) / Math.max(1, ay - top)), y, y > ay - 2 ? SHADE : x0 < 4 ? LIGHT : BASE);
    st.set(1, 9, LIGHT).set(0, 8, BASE).set(7, 11, LIGHT).set(8, 10, BASE);
    // Rohrkolben (dunkelbraun, schmal)
    const ck = a.layer('bw_russet');
    ck.rect(4 + sw, 0, 1, 3).rect(2 + sw, 4, 1, 2);
    a.layer(H.water, { outline: false, shading: false }).set(3, 18, LIGHT).set(5, 18, BASE);
    return fin(a, ax, ay);
  },
  fernbig(v) {
    const [w, h, ax, ay] = SZ.fernbig;
    const a = new PixelArt(w, h);
    const ramp = v === 2 ? H.crown2 : H.fern;
    const l = a.layer(ramp, { outline: false, shading: false });
    // Fächer aus acht Wedeln
    const fr = [[11, 15, 1, 8, 3], [11, 15, 3, 3, 2], [11, 15, 7, 0, 1], [11, 15, 11, 0, 0], [11, 15, 15, 1, 1], [11, 15, 19, 4, 2], [11, 15, 21, 9, 3], [11, 15, 5, 10, 2]];
    for (const [x0, y0, x1, y1, bd] of fr) frond(l, x0, y0, x1, y1, bd, 2);
    l.set(10, 15, OUTLINE).set(11, 15, OUTLINE).set(12, 15, OUTLINE).set(11, 14, SHADE);
    return fin(a, ax, ay);
  },
  bluebells() {
    const [w, h, ax, ay] = SZ.bluebells;
    const a = new PixelArt(w, h);
    const st = a.layer('stem', { outline: false, shading: false });
    for (const [x, top] of [[3, 3], [7, 1], [11, 4]]) st.line(x, ay, x + (x > 6 ? 1 : -1), top, SHADE);
    const bl = a.layer('petal_blue', { outline: false, shading: false });
    for (const [x, y] of [[2, 3], [3, 4], [1, 5], [6, 1], [7, 2], [8, 3], [6, 4], [11, 4], [12, 5], [10, 6]]) bl.set(x, y, (x + y) % 3 ? BASE : LIGHT);
    bl.set(7, 0, HIGH).set(3, 2, HIGH);
    a.layer('leaf', { outline: false, shading: false }).set(4, 8, BASE).set(5, 9, LIGHT).set(9, 8, BASE).set(8, 9, SHADE).set(2, 9, SHADE);
    return fin(a, ax, ay);
  },

  // --- Flammen (animierte Bildfolge über der Feuerstelle; leuchten) --------------------
  fireflame(v) {
    const a = new PixelArt(9, 11);
    const f1 = a.layer('petal_orange', { outline: false, shading: false, glow: true });
    const tips = [[[4, 1], [3, 3], [5, 4], [2, 5], [6, 5]], [[4, 0], [5, 2], [3, 4], [6, 4], [2, 6]], [[3, 1], [4, 3], [5, 3], [6, 5], [2, 5]]][v % 3];
    for (const [x, y0] of tips) for (let y = y0; y <= 8; y++) f1.set(x, y, y < y0 + 2 ? LIGHT : y > 6 ? SHADE : BASE);
    for (let x = 3; x <= 5; x++) for (let y = 5; y <= 8; y++) f1.set(x, y, y > 6 ? BASE : LIGHT);
    const f2 = a.layer('lamp', { outline: false, shading: false, glow: true });
    f2.set(4, 6, HIGH).set(4, 5, LIGHT).set(4, 7, HIGH).set(3, 7, LIGHT).set(5, 7, LIGHT).set(4, 4 - (v % 2), LIGHT);
    return fin(a, 4, 9, {});
  },

  // --- Tiere ----------------------------------------------------------------------------------
  /** Reh (v: 0 aufmerksam, 1 äsend, 2 Kopf hoch/Ohr zuckt). Blickrichtung rechts; Anker = Hufe Mitte. */
  deer(v) {
    const a = new PixelArt(28, 24);
    const pose = v % 3, o = 3; // o: Platz oben für Ohren
    // Beine (hinten dunkler), kurz und kräftig
    const lg = a.layer(H.deer, { outline: false, shading: false });
    for (const [x, back] of [[5, 1], [6, 0], [15, 0], [16, 0], [9, 1], [13, 1]]) {
      for (let y = 13 + o; y <= 19 + o; y++) lg.set(x, y, y > 18 + o ? OUTLINE : back ? SHADE : BASE);
    }
    // Rumpf, Bauch, heller Spiegel
    a.layer(H.deer).ellipse(10.5, 10.5 + o, 8, 3.9);
    a.layer(H.deer, { outline: false, shading: false }).ellipse(11, 12.6 + o, 5.6, 1.4, HIGH);
    a.layer('cream', { outline: false, shading: false }).ellipse(3.6, 9.6 + o, 1.6, 2.4, HIGH).set(2, 11 + o, LIGHT);
    a.layer(H.deer, { outline: false, shading: false }).set(8, 8 + o, LIGHT).set(11, 7 + o, LIGHT).set(14, 8 + o, LIGHT).set(10, 9 + o, LIGHT).set(13, 10 + o, SHADE);
    // Hals + Kopf
    const nk = a.layer(H.deer);
    const head = a.layer(H.deer);
    if (pose === 1) {
      for (let i = 0; i <= 6; i++) nk.ellipse(15.5 + i * 0.75, 9 + o + i * 0.95, 2.1, 1.9);
      head.ellipse(22, 16 + o, 2.7, 1.8);
      head.ellipse(24.2, 17 + o, 1.5, 1.1);
      head.set(20, 13 + o).set(19, 12 + o);
      a.layer('dark', { outline: false, shading: false }).set(25, 17 + o, BASE).set(22, 15 + o, BASE);
    } else {
      for (let i = 0; i <= 6; i++) nk.ellipse(15.5 + i * 0.6, 8 + o - i * 0.95, 2.1, 1.9);
      head.ellipse(20.5, 2.4 + o, 2.7, 1.8);
      head.ellipse(23, 3.4 + o, 1.6, 1.1);
      head.set(19, o).set(19, o - 1).set(pose === 2 ? 17 : 18, pose === 2 ? o - 1 : o);
      a.layer(H.deer, { outline: false, shading: false }).set(21, 1 + o, LIGHT).set(21, 3 + o, SHADE);
      a.layer('dark', { outline: false, shading: false }).set(24, 3 + o, BASE).set(21, 2 + o, BASE);
      a.layer('cream', { outline: false, shading: false }).set(20, 4 + o, LIGHT).set(21, 4 + o, LIGHT);
    }
    return fin(a, 13, 19 + o);
  },
  /** Eichhörnchen auf dem Holzstapel (v 0: Schwanz hoch, 1: Schwanz eingerollt, 2: knabbert). */
  squirrelanim(v) {
    const a = new PixelArt(13, 14);
    const lift = v % 3 === 1 ? 2 : 0;
    const tail = a.layer('petal_orange');
    tail.rect(1, 4 + lift, 2, 6 - lift).rect(2, 2 + lift, 2, 3).set(4, 2 + lift).set(3, 10);
    a.layer('petal_orange', { outline: false, shading: false }).set(2, 2 + lift, HIGH).set(1, 5 + lift, LIGHT).set(1, 6 + lift, LIGHT);
    const body = a.layer('bw_russet');
    body.rect(5, 7, 3, 5).set(4, 9).set(4, 10).set(8, 11);
    const head = a.layer('bw_russet');
    const dy = v % 3 === 2 ? 1 : 0;
    head.rect(6, 4 + dy, 3, 3).set(9, 6 + dy, LIGHT).set(6, 3 + dy, BASE).set(8, 3 + dy, BASE);
    a.layer('cream', { outline: false, shading: false }).set(7, 8, LIGHT).set(7, 9, LIGHT).set(7, 10, BASE);
    a.layer('dark', { outline: false, shading: false }).set(8, 5 + dy, BASE);
    a.layer('gh_butternut', { outline: false, shading: false }).set(9, 8, BASE).set(10, 8, LIGHT);
    return fin(a, 6, 12);
  },
  /** Farn im Wind (3 Bilder: leicht links / aufrecht / leicht rechts). */
  fernsway(v) {
    const a = new PixelArt(17, 13);
    const l = a.layer(H.fern, { outline: false, shading: false });
    const sh = [-1, 0, 1][v % 3];
    for (const [x1, y1, bd] of [[2, 6, 2], [4, 1, 1], [8, 0, 0], [12, 1, 1], [15, 5, 2], [8, 3, 0]]) frond(l, 8, 12, x1 + (y1 < 4 ? sh : 0), y1 + (v % 3 === 1 && y1 < 3 ? 1 : 0), bd, 2);
    l.set(7, 12, OUTLINE).set(8, 12, OUTLINE).set(9, 12, OUTLINE);
    return fin(a, 8, 12);
  },

  // --- Vordergrund (dunkel, ragt ins Bild; kein Tipp-Ziel) ----------------------------------
  /** Farnwedel-Gruppe vom unteren Rand (Wurzel unten Mitte). */
  fgfern(v) {
    const a = new PixelArt(40, 26);
    const l = a.layer(H.fg, { outline: false, shading: false });
    const sets = [
      [[20, 25, 2, 16, 4], [20, 25, 7, 6, 3], [20, 25, 14, 1, 2], [20, 25, 21, 0, 1], [20, 25, 29, 3, 2], [20, 25, 35, 11, 3], [20, 25, 38, 19, 3]],
      [[20, 25, 4, 20, 3], [20, 25, 10, 8, 4], [20, 25, 17, 2, 2], [20, 25, 25, 2, 2], [20, 25, 31, 7, 3], [20, 25, 36, 15, 3]],
    ][v % 2];
    for (const [x0, y0, x1, y1, bd] of sets) frond(l, x0, y0, x1, y1, bd, 3, [LIGHT, BASE, HIGH]);
    l.rect(18, 25, 5, 1, OUTLINE);
    return fin(a, 20, 25);
  },
  /** hohe Gräser vom unteren Rand. */
  fggrass(v) {
    const a = new PixelArt(26, 22);
    const l = a.layer(H.fg, { outline: false, shading: false });
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = 2 + i * 2.4 + ((i * 7 + v) % 3) * 0.5, hh = 8 + ((i * 5 + v * 3) % 12), lean = ((i + v) % 3 - 1) * 0.5 + (i - n / 2) * 0.18;
      for (let j = 0; j < hh; j++) l.set(x + lean * (j / hh) * 6 * (j / hh), 21 - j, j > hh - 3 ? HIGH : j % 4 === 0 ? LIGHT : i % 2 ? BASE : SHADE);
    }
    l.rect(1, 21, 24, 1, OUTLINE);
    return fin(a, 13, 21);
  },
  /** Laubzweig von der Seite (Wurzel links Mitte; für rechts spiegeln). */
  fgbough(v) {
    const a = new PixelArt(40, 22);
    const br = a.layer(H.darkwood, { outline: false, shading: false });
    const py = v % 2 ? 12 : 9;
    for (let x = 0; x < 34; x++) { const y = Math.round(py + Math.sin(x / 9) * 2 + x * 0.06); br.set(x, y, SHADE).set(x, y + 1, OUTLINE); if (x % 5 === 0) br.set(x, y - 1, BASE); }
    const lf = a.layer(H.fg, { outline: false, shading: false });
    const rr = rng(`wald:bough:${v}`);
    for (let k = 0; k < 13; k++) {
      const x = 5 + k * 2.6 + rr() * 2, y = Math.round(py + Math.sin(x / 9) * 2 + x * 0.06) + (rr() < 0.5 ? -1 : 1) * (2 + rr() * 5);
      lf.ellipse(x, y, 2.6, 1.5, k % 3 ? BASE : SHADE);
      lf.set(Math.round(x - 1), Math.round(y - 1), LIGHT);
      if (k % 4 === 0) lf.set(Math.round(x), Math.round(y - 1), HIGH);
    }
    return fin(a, 0, py + 2);
  },
  /** hängender Zweig von oben (Wurzel oben links). */
  fgbranch(v) {
    const a = new PixelArt(34, 28);
    const br = a.layer(H.darkwood, { outline: false, shading: false });
    for (let i = 0; i < 30; i++) { const x = Math.round(i * 0.9), y = Math.round(i * 0.45 + Math.sin(i / 5) * 1.2); br.set(x, y, SHADE).set(x, y + 1, OUTLINE); if (i % 4 === 0) br.set(x, y - 1, BASE); }
    const lf = a.layer(H.fg, { outline: false, shading: false });
    const rr = rng(`wald:branch:${v}`);
    for (let k = 0; k < 12; k++) {
      const i = 5 + k * 2, x = Math.round(i * 0.9) + (rr() - 0.5) * 3, y = Math.round(i * 0.45) + 3 + rr() * 8;
      lf.ellipse(x, y, 2.5, 1.6, k % 3 ? BASE : SHADE);
      lf.set(Math.round(x - 1), Math.round(y - 1), LIGHT);
      if (k % 3 === 1) lf.set(Math.round(x), Math.round(y + 2), SHADE);
    }
    return fin(a, 0, 0);
  },
});
