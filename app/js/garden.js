// Orte-Renderer (generisch für alle Regionen, siehe docs/SZENEN.md).
// Die Szene kommt aus scenekit/engine.js (Stellplätze, Deko), Hintergrund und
// Teile zeichnet das Regionsmodul in app/js/scenes/<region>.js.
//
// Ebenen, je einmal in ein Offscreen-Canvas komponiert:
//   0 Himmel (wenn paint() sky: true meldet; scheint durch Löcher im Hintergrund)
//   1 Hintergrund (gegradet)
//   2 Teile + Pflanzen gemeinsam nach z sortiert (gegradet)
//   3 Vordergrund (scene.front, gegradet)
//   4 Licht: Leucht-Masken, Lichthöfe, Strahlen (nachts/tags)
// Innenraum-Zonen (paint() → indoor) werden nachts warm statt blau gegradet.
// Danach mit ganzzahliger (bzw. fein gestufter) Skalierung auf den Bildschirm.
// Animiertes (Glühwürmchen, Falter) malt render() direkt, sparsam (≤ 12 fps).
import { buildScene, hitTest } from './scenekit/engine.js';
import { paintSky, drawGraded, drawHalos, drawBeams, drawMist, drawEdges, tint, indoorMult } from './scenekit/light.js';
import { softenFoot } from './scenekit/ground.js';
import { drawSprite } from './scenekit/draw.js';
import { prop } from './scenekit/props.js';
import { SCENES } from './scenes/index.js';
import { getSprite, NOFOOT_ANCHOR } from './sprites.js';
import { makeCanvas } from './pixelart.js';
import { CONFIG } from './config.js';

// Hintergründe (LRU): Schlüssel wie bisher, aber begrenzt über die Pixelzahl
// (Hintergrund + Leucht-Ebene), statt bei > 6 Einträgen alles zu verwerfen.
// Große Szenen belegen ~8 MB pro Ebene – auf dem iPhone ist Canvas-Speicher knapp.
// Der Wald cacht seinen Boden zusätzlich kachelweise (neue Abschnitte/Filter/Resize
// berechnen nur neue Kacheln).
const bgCache = new Map();
const BG_BUDGET = 9e6; // Pixel
const bgPixels = (bg) => (bg.canvas?.width || 0) * (bg.canvas?.height || 0) * (bg.glow ? 2 : 1);

function background(mod, scene) {
  const key = `${mod.id}|${scene.W}x${scene.H}|${scene.sections.length}|${scene.ox},${scene.oy}`;
  let bg = bgCache.get(key);
  if (bg) {
    bgCache.delete(key); // nach hinten = zuletzt benutzt
    bgCache.set(key, bg);
    return bg;
  }
  bg = mod.paint(scene);
  bg.halos ||= [];
  bg.beams ||= [];
  bg.fx = { fireflies: [], critters: [], glints: [], motes: [], leaves: [], smoke: [], anim: [], flicker: [], ...(bg.fx || {}) };
  bg.mist ||= [];
  bg.edges ||= [];
  let total = bgPixels(bg);
  for (const v of bgCache.values()) total += bgPixels(v);
  for (const [k, v] of bgCache) {
    if (total <= BG_BUDGET) break;
    total -= bgPixels(v);
    bgCache.delete(k);
  }
  bgCache.set(key, bg);
  return bg;
}

/** Sprite eines Teils: gemeinsames Requisit (piece.prop) oder vom Regionsmodul. */
export function pieceSprite(mod, p) {
  if (p.prop) return prop(p.prop, p.v || 0);
  return mod.sprite ? mod.sprite(p) : null;
}

export class GardenRenderer {
  constructor(canvas, { onTap } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onTap = onTap;
    // Pan/Zoom nur, wenn CONFIG.garden.ortZoomEnabled; sonst feste Ansicht "ganzer Ort"
    this.zoomEnabled = !!CONFIG.garden.ortZoomEnabled;
    this.world = null;
    this.scene = null;
    this.light = null;
    this.cam = { s: 1, ox: 0, oy: 0 };
    this.userMoved = false;
    this.pointers = new Map();
    this.gesture = null;
    this.dpr = 1;
    this.selected = null;
    this.token = 0;
    this._bind();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  destroy() {
    clearTimeout(this.relayoutT);
    this.ro.disconnect();
    cancelAnimationFrame(this.raf);
    this.destroyed = true;
  }

  // --- Daten ---------------------------------------------------------------
  async setData(region, plants, light) {
    const token = ++this.token;
    this.region = region;
    this.plants = plants;
    this.light = light;
    const mod = SCENES[region] || SCENES.pflanzenhandlung;
    // Erst die eigentliche Fläche, dann so erweitern, dass sie den Bildschirm füllt
    const base = buildScene(mod, plants);
    const s = this.chooseScale(base.W, base.H);
    const cw = this.canvas.width, ch = this.canvas.height;
    const scene = cw > 1 && ch > 1 ? buildScene(mod, plants, { W: Math.floor(cw / s), H: Math.floor(ch / s) }) : base;
    scene.scale = s;
    this.viewKey = `${cw}x${ch}`;
    const sprites = await Promise.all(scene.items.map((it) =>
      getSprite(it.plant.species, it.plant.stage, it.plant.variant, { nofoot: !!(it.spot.nofoot ?? mod.nofoot) })));
    if (token !== this.token || this.destroyed) return;
    scene.items.forEach((it, i) => (it.sprite = sprites[i]));
    const sizeChanged = !this.scene || this.scene.W !== scene.W || this.scene.H !== scene.H;
    this.mod = mod;
    this.scene = scene;
    this.bg = background(mod, scene);
    if (this.selected) this.selected = scene.items.find((it) => it.plant.id === this.selected.plant.id) || null;
    this.compose();
    if (!this.zoomEnabled || sizeChanged || !this.userMoved) this.fit();
    else this.render();
  }

  setLight(light) {
    this.light = light;
    if (this.scene) {
      this.compose();
      this.render();
    }
  }

  compose() {
    const { W, H, items, pieces, front } = this.scene;
    const L = this.light, mod = this.mod, bg = this.bg;
    if (!this.world || this.world.width !== W || this.world.height !== H) {
      this.world = makeCanvas(W, H);
      this.layer = makeCanvas(W, H);
      this.tmp = makeCanvas(W, H);
    }
    const c = this.world.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.globalCompositeOperation = 'source-over';
    c.globalAlpha = 1;
    c.clearRect(0, 0, W, H);
    // 0 + 1) Himmel, Hintergrund
    if (bg.sky) paintSky(c, W, H, L, bg.skySeed || 7);
    const zones = bg.indoor || null;
    let inMult = zones ? indoorMult(L, bg.indoorWarm) : null;
    // Glashaus streut das Licht: Morgen-/Abendtönung innen abschwächen (nur tags, nachts unverändert)
    if (inMult && bg.indoorSoft) { const k = bg.indoorSoft * (1 - Math.min(1, L.glow * 1.5)); inMult = inMult.map((v) => Math.round(v + (255 - v) * k)); }
    drawGraded(c, bg.canvas, L, this.tmp, zones, inMult);

    // 2) Teile und Pflanzen nach z
    const o = this.layer.getContext('2d');
    o.imageSmoothingEnabled = false;
    const glowList = [];
    const drawPlant = (ctx, it, img) => {
      const x = it.x - 16, y = it.y - (it.sprite.nofoot ? NOFOOT_ANCHOR : 31);
      if (it.flip) {
        ctx.save();
        ctx.translate(x + 32, y);
        ctx.scale(-1, 1);
        ctx.drawImage(img, 0, 0);
        ctx.restore();
      } else ctx.drawImage(img, x, y);
    };
    // v0.6: Region kann den Pflanzenfuß weichzeichnen (footBlend: Fuß-Pixel entfernen, siehe
    // scenekit/ground.js softenFoot) und einen Kontaktschatten (shadow) statt des Standardstrichs wählen.
    const shadowOf = (e, footW) => {
      const sh = mod.shadow;
      if (!sh) {
        o.fillStyle = 'rgba(30,20,16,0.2)';
        o.fillRect(e.x - 6, e.y, 12, 1);
        return;
      }
      const rx = Math.max(sh.min ?? 4, Math.min(sh.max ?? 11, Math.round(footW / 2 + (sh.grow ?? 2)))), x = e.x + (sh.dx ?? 2), y = e.y + (sh.dy ?? 0);
      const rgb = sh.rgb || '18,14,16';
      o.fillStyle = `rgba(${rgb},${sh.a2 ?? 0.16})`; // weicher Außenring
      o.fillRect(x - rx - 1, y, rx * 2 + 2, 1);
      o.fillRect(x - rx, y - 1, rx * 2, 1);
      o.fillRect(x - rx + 1, y + 1, rx * 2 - 2, 1);
      o.fillStyle = `rgba(${rgb},${sh.a ?? 0.3})`; // dunkler Kern
      o.fillRect(x - rx + 2, y, rx * 2 - 3, 1);
      o.fillRect(x - rx + 4, y + 1, Math.max(0, rx * 2 - 7), 1);
    };
    const drawList = (list) => {
      o.globalCompositeOperation = 'source-over';
      o.clearRect(0, 0, W, H);
      for (const e of list) {
        if (e.plant) {
          const soft = mod.footBlend && !e.sprite.nofoot && !e.sprite.placeholder ? softenFoot(e.sprite.img, mod.footBlend === true ? {} : mod.footBlend) : null;
          if (e.spot.shadow !== false) shadowOf(e, soft ? soft.footW : 14);
          drawPlant(o, e, soft ? soft.img : e.sprite.img);
          if (e.sprite.glow) glowList.push(['plant', e]);
          continue;
        }
        const sp = pieceSprite(mod, e);
        if (!sp) continue;
        drawSprite(o, sp.img, sp, e.x, e.y, e.flip);
        if (sp.glow || sp.halo) glowList.push(['piece', e, sp]);
      }
      drawGraded(c, this.layer, L, this.tmp, zones, inMult);
    };
    const objs = [...pieces, ...items].sort((a, b) => a.z - b.z || (a.plant ? 1 : 0) - (b.plant ? 1 : 0));
    drawList(objs);
    // 2b) Nebel/Dunst zwischen Boden-Ebene und Vordergrund
    if (bg.mist.length) drawMist(c, bg.mist, L);
    // 3) Vordergrund
    if (front.length) drawList(front);
    // 3b) Randverläufe (Dunst oben, Vignette)
    if (bg.edges.length) drawEdges(c, W, H, bg.edges, L);

    // 4) Licht
    if (bg.beams.length) drawBeams(c, bg.beams, L);
    if (L.glow > 0.01) {
      c.globalAlpha = L.glow;
      c.drawImage(bg.glow, 0, 0);
      const halos = [...bg.halos];
      for (const [kind, e, sp] of glowList) {
        if (kind === 'plant') {
          drawPlant(c, e, e.sprite.glow);
          halos.push({ x: e.x, y: e.y - 8, r: 14, rgb: [170, 255, 200] });
        } else {
          if (sp.glow) drawSprite(c, sp.glow, sp, e.x, e.y, e.flip);
          if (sp.halo) halos.push({ ...sp.halo, x: e.x + (e.flip ? -sp.halo.dx : sp.halo.dx), y: e.y + sp.halo.dy });
        }
      }
      c.globalAlpha = 1;
      drawHalos(c, halos, L.glow);
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    this._animate();
  }

  // --- Kamera --------------------------------------------------------------
  /**
   * Maßstab (Geräte-Pixel pro Welt-Pixel), mit dem eine W×H-Welt ganz zu sehen ist.
   * Ab 4 ganzzahlig (scharf), darunter fein gestuft, damit große Orte nicht
   * auf die Hälfte schrumpfen. Die Welt wird danach auf Bildschirmgröße erweitert.
   */
  chooseScale(W, H) {
    const cw = this.canvas.width, ch = this.canvas.height;
    const s = Math.min(cw / W, ch / H);
    if (!(s > 0) || !Number.isFinite(s)) return 1;
    if (s >= 4) return Math.floor(s);
    return Math.max(0.5, Math.floor(s * 8) / 8);
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    this.dpr = Math.max(1, Math.round(window.devicePixelRatio || 1));
    const w = Math.max(1, Math.round(r.width * this.dpr)), h = Math.max(1, Math.round(r.height * this.dpr));
    if (this.canvas.width === w && this.canvas.height === h) return;
    const cx = this.canvas.width / 2, cy = this.canvas.height / 2;
    this.canvas.width = w;
    this.canvas.height = h;
    if (this.plants && this.viewKey !== `${w}x${h}`) {
      clearTimeout(this.relayoutT);
      this.relayoutT = setTimeout(() => this.setData(this.region, this.plants, this.light), 60);
    }
    if (!this.zoomEnabled || !this.userMoved) this.fit();
    else {
      this.cam.ox += Math.round(w / 2 - cx);
      this.cam.oy += Math.round(h / 2 - cy);
      this.render();
    }
  }

  fitScale() {
    if (!this.scene) return 1;
    const { W, H, scale } = this.scene;
    if (scale && W * scale <= this.canvas.width + 0.5 && H * scale <= this.canvas.height + 0.5) return scale;
    return this.chooseScale(W, H);
  }

  limits() {
    const f = this.fitScale();
    return { min: f, max: Math.max(f * 6, 14 * this.dpr) };
  }

  fit() {
    if (!this.scene) return this.render();
    const s = this.fitScale();
    const { W, H } = this.scene;
    this.cam = { s, ox: Math.round((this.canvas.width - W * s) / 2), oy: Math.round((this.canvas.height - H * s) / 2) };
    this.userMoved = false;
    this.render();
  }

  clamp() {
    if (!this.scene) return;
    const { W, H } = this.scene, { s } = this.cam;
    const cw = this.canvas.width, ch = this.canvas.height, pad = 48 * this.dpr;
    const cl = (v, ww, cc) => {
      const lo = Math.min(0, cc - ww) - pad, hi = Math.max(0, cc - ww) + pad;
      return Math.round(Math.max(lo, Math.min(hi, v)));
    };
    this.cam.ox = cl(this.cam.ox, W * s, cw);
    this.cam.oy = cl(this.cam.oy, H * s, ch);
  }

  zoomAt(s, px, py, anchor = null) {
    if (!this.zoomEnabled) return;
    const { min, max } = this.limits();
    s = Math.min(max, s);
    s = s <= min + 1e-6 ? min : Math.max(min, s >= 2 ? Math.round(s) : Math.round(s * 4) / 4);
    const wx = anchor ? anchor.wx : (px - this.cam.ox) / this.cam.s;
    const wy = anchor ? anchor.wy : (py - this.cam.oy) / this.cam.s;
    this.cam.s = s;
    this.cam.ox = Math.round(px - wx * s);
    this.cam.oy = Math.round(py - wy * s);
    this.userMoved = true;
    this.clamp();
    this.render();
  }

  zoomBy(f) {
    if (!this.zoomEnabled) return;
    const s = this.cam.s;
    let n = s * f >= 2 ? Math.round(s * f) : s * f;
    if (Math.abs(n - s) < 0.01) n = s + (f > 1 ? 1 : -1);
    this.zoomAt(n, this.canvas.width / 2, this.canvas.height / 2);
  }

  _pt(e) {
    const r = this.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * this.dpr, y: (e.clientY - r.top) * this.dpr };
  }

  _bind() {
    const cv = this.canvas;
    if (!this.zoomEnabled) return this._bindFixed();
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId);
      const p = this._pt(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 1) {
        this.gesture = { type: 'pan', start: p, cam: { ...this.cam }, moved: 0, t: performance.now() };
      } else if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        this.gesture = {
          type: 'pinch',
          dist: Math.hypot(a.x - b.x, a.y - b.y) || 1,
          s: this.cam.s,
          anchor: { wx: (mid.x - this.cam.ox) / this.cam.s, wy: (mid.y - this.cam.oy) / this.cam.s },
          moved: 99,
        };
      }
    });
    cv.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      const p = this._pt(e);
      this.pointers.set(e.pointerId, p);
      const g = this.gesture;
      if (!g) return;
      if (g.type === 'pan' && this.pointers.size === 1) {
        const dx = p.x - g.start.x, dy = p.y - g.start.y;
        g.moved = Math.max(g.moved, Math.hypot(dx, dy));
        if (g.moved > 6 * this.dpr) {
          this.cam.ox = Math.round(g.cam.ox + dx);
          this.cam.oy = Math.round(g.cam.oy + dy);
          this.userMoved = true;
          this.clamp();
          this.render();
        }
      } else if (g.type === 'pinch' && this.pointers.size >= 2) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        this.zoomAt(g.s * (d / g.dist), mid.x, mid.y, g.anchor);
      }
    });
    const up = (e) => {
      const g = this.gesture;
      const p = this.pointers.get(e.pointerId);
      this.pointers.delete(e.pointerId);
      if (g && g.type === 'pan' && g.moved <= 6 * this.dpr && e.type === 'pointerup' && p) this._tap(p);
      if (this.pointers.size === 1) {
        const [q] = [...this.pointers.values()];
        this.gesture = { type: 'pan', start: q, cam: { ...this.cam }, moved: 99 };
      } else if (this.pointers.size === 0) this.gesture = null;
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault();
      const p = this._pt(e);
      const s = this.cam.s;
      let n = s * (e.deltaY < 0 ? 1.25 : 0.8);
      if (n >= 2) n = Math.round(n);
      if (Math.abs(n - s) < 0.01) n = s + (e.deltaY < 0 ? 1 : -1);
      this.zoomAt(n, p.x, p.y);
    }, { passive: false });
    cv.addEventListener('dblclick', (e) => {
      const p = this._pt(e);
      this.zoomAt(this.cam.s * 2, p.x, p.y);
    });
  }

  /** Feste Ansicht: nur Tippen (kein Pan/Pinch/Rad/Doppeltipp). Mehrfinger-Berührung zählt nicht als Tippen. */
  _bindFixed() {
    const cv = this.canvas;
    let start = null, multi = false;
    cv.addEventListener('pointerdown', (e) => {
      this.pointers.set(e.pointerId, this._pt(e));
      if (this.pointers.size > 1) multi = true;
      start = this.pointers.size === 1 ? { p: this._pt(e), id: e.pointerId } : null;
    });
    cv.addEventListener('pointermove', (e) => {
      if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, this._pt(e));
    });
    const up = (e) => {
      const p = this._pt(e);
      this.pointers.delete(e.pointerId);
      const ok = start && start.id === e.pointerId && !multi && e.type === 'pointerup'
        && Math.hypot(p.x - start.p.x, p.y - start.p.y) <= 10 * this.dpr;
      if (this.pointers.size === 0) { multi = false; start = null; }
      if (ok) this._tap(p);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    // iOS-Safari-Pinch/Doppeltipp-Zoom der Seite über der Fläche verhindern
    for (const t of ['gesturestart', 'gesturechange']) cv.addEventListener(t, (e) => e.preventDefault());
  }

  _tap(p) {
    if (!this.scene) return;
    const wx = (p.x - this.cam.ox) / this.cam.s, wy = (p.y - this.cam.oy) / this.cam.s;
    // Fingertoleranz ≈ 6 CSS-px, in Welt-Pixeln (1…6)
    const tol = Math.max(1, Math.min(6, Math.round((6 * this.dpr) / this.cam.s)));
    const hit = hitTest(this.scene.items, wx, wy, { tol });
    this.selected = hit;
    this.render();
    this.onTap?.(hit);
  }

  // --- Zeichnen ------------------------------------------------------------
  render() {
    const c = this.ctx, cv = this.canvas;
    c.imageSmoothingEnabled = false;
    const L = this.light;
    const out = this.bg?.outside || [60, 46, 40];
    const m = L?.mult || [255, 255, 255];
    // Rand außerhalb der Welt: Himmelsfarbe (Szenen mit Himmel) bzw. gegradete Randfarbe
    c.fillStyle = this.bg?.sky && L ? `rgb(${L.sky.join(',')})` : `rgb(${out.map((v, i) => Math.round((v * m[i]) / 255)).join(',')})`;
    c.fillRect(0, 0, cv.width, cv.height);
    if (!this.world) return;
    const { s, ox, oy } = this.cam;
    c.drawImage(this.world, ox, oy, Math.round(this.world.width * s), Math.round(this.world.height * s));
    const wr = (x, y, w, hh) => {
      const x0 = Math.round(ox + x * s), y0 = Math.round(oy + y * s);
      c.fillRect(x0, y0, Math.round(ox + (x + w) * s) - x0, Math.round(oy + (y + hh) * s) - y0);
    };
    const fx = this.bg.fx;
    const t = this.still ? 0 : performance.now() / 1000;
    // Glühwürmchen (nachts)
    if (L && L.glow > 0.3 && fx.fireflies.length) {
      for (const f of fx.fireflies) {
        const a = Math.max(0, Math.sin(t * 1.3 + f.p * 3)) * L.glow;
        if (a < 0.05) continue;
        const x = f.x + Math.round(Math.sin(t * 0.4 + f.p) * 3), y = f.y + Math.round(Math.cos(t * 0.3 + f.p) * 2);
        c.fillStyle = `rgba(220,255,140,${a * 0.25})`;
        wr(x - 1, y - 1, 3, 3);
        c.fillStyle = `rgba(240,255,170,${a})`;
        wr(x, y, 1, 1);
      }
    }
    // Falter und Bienen (tagsüber)
    if (L && fx.critters.length && L.glow < 0.5) {
      const a = 1 - L.glow * 2;
      const px = (x, y, rgb) => { c.fillStyle = tint(rgb, L, a); wr(x, y, 1, 1); };
      for (const f of fx.critters) {
        if (f.bee) {
          const x = Math.round(f.x + Math.sin(t * 0.7 + f.p) * 9 + Math.sin(t * 5 + f.p) * 1);
          const y = Math.round(f.y + Math.cos(t * 0.9 + f.p) * 5);
          px(x, y, [230, 180, 40]);
          px(x + 1, y, [50, 36, 30]);
          if (Math.floor(t * 12 + f.p) % 2) px(x, y - 1, [240, 244, 255]);
        } else {
          const x = Math.round(f.x + Math.sin(t * 0.35 + f.p) * 14);
          const y = Math.round(f.y + Math.sin(t * 0.5 + f.p * 2) * 6 + Math.sin(t * 2.1 + f.p) * 1.5);
          const open = Math.floor(t * 4 + f.p) % 2 === 0;
          px(x, y, [60, 40, 40]);
          px(x, y + 1, [60, 40, 40]);
          if (open) { px(x - 1, y, f.rgb); px(x + 1, y, f.rgb); px(x - 1, y + 1, f.rgb2); px(x + 1, y + 1, f.rgb2); }
          else { px(x - 1, y - 1, f.rgb); px(x + 1, y - 1, f.rgb); }
        }
      }
    }
    if (L) this._fx2(c, fx, t, L, wr);
    if (this.selected) {
      const it = this.selected;
      c.fillStyle = 'rgba(255,248,220,0.9)';
      wr(it.x - 5, it.y + 2, 10, 1);
    }
  }

  /** Auf Licht abgestimmte Kopie eines Sprites (cache je Licht), für animierte Teile über der Welt. */
  _graded(sp) {
    const L = this.light, k = L.mult.join(',');
    this._gc ||= new WeakMap();
    let e = this._gc.get(sp);
    if (e && e.k === k) return e.c;
    const w = sp.img.width, h = sp.img.height, cv = makeCanvas(w, h), x = cv.getContext('2d');
    x.drawImage(sp.img, 0, 0);
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = `rgb(${L.mult.join(',')})`;
    x.fillRect(0, 0, w, h);
    x.globalCompositeOperation = 'destination-in';
    x.drawImage(sp.img, 0, 0);
    this._gc.set(sp, { k, c: cv });
    return cv;
  }

  /**
   * Weitere kleine Animationen (v0.6, alle sparsam, ≤ 12 fps, ohne Bewegung bei reduced-motion):
   *  fx.glints  [{x,y,p,rgb?}]            Glitzerpixel (Wasser, Tau): tags warm, nachts mondhell
   *  fx.motes   [{x,y,p,w?,h?}]           Pollen/Staub in der Luft (nur tags)
   *  fx.leaves  [{x,y,p,fall?,rgb?}]      fallende Blätter (nur tags/Dämmerung)
   *  fx.smoke   [{x,y,p,n?,h?}]           aufsteigender Rauch (Schornstein, Feuer)
   *  fx.flicker [{x,y,r,rgb,a?,p}]        flackerndes Licht (nachts additiv)
   *  fx.anim    [{x,y,frames:[sprite],seq?,fps?,p?,when?}]  Bildfolgen (Tiere, Wedel im Wind, Flammen);
   *             sprite = {img, glow?, ax, ay}; when 'day' | 'night' | 'always'
   */
  _fx2(c, fx, t, L, wr) {
    const day = 1 - L.glow * 2;
    if (fx.glints.length) {
      for (const g of fx.glints) {
        const ph = (Math.sin(t * 0.9 + g.p * 7) + Math.sin(t * 1.7 + g.p * 3)) / 2;
        if (ph < 0.35) continue;
        c.fillStyle = L.glow > 0.3 ? `rgba(${(g.rgb || [190, 214, 240]).join(',')},${0.85 * ph})` : tint(g.rgb || [255, 250, 220], L, 0.8 * ph);
        wr(g.x, g.y, 1, 1);
      }
    }
    if (day > 0.05 && fx.motes.length) {
      for (const m of fx.motes) {
        const x = Math.round(m.x + Math.sin(t * 0.25 + m.p * 5) * 5 + Math.sin(t * 0.7 + m.p) * 1.5);
        const y = Math.round(m.y + Math.cos(t * 0.2 + m.p * 3) * 4 + ((t * 0.8 + m.p * 9) % 9) * 0.3);
        const a = (0.25 + 0.5 * Math.max(0, Math.sin(t * 0.8 + m.p * 11))) * Math.min(1, day);
        c.fillStyle = tint(m.rgb || [255, 246, 200], L, a);
        wr(x, y, 1, 1);
      }
    }
    if (day > 0.05 && fx.leaves.length) {
      for (const l of fx.leaves) {
        const per = l.fall ?? 26, u = ((t / per + l.p * 3.1) % 1 + 1) % 1;
        const x = Math.round(l.x + Math.sin(u * 14 + l.p * 9) * 7 + u * 6), y = Math.round(l.y + u * (l.h ?? 34));
        const a = Math.min(1, Math.min(u * 6, (1 - u) * 6)) * Math.min(1, day);
        const rgb = l.rgb || [200, 120, 50];
        c.fillStyle = tint(rgb, L, a);
        wr(x, y, 1, 1);
        c.fillStyle = tint([rgb[0] * 0.7, rgb[1] * 0.7, rgb[2] * 0.7], L, a);
        wr(x + (Math.floor(u * 10) % 2 ? 1 : -1), y, 1, 1);
      }
    }
    for (const s of fx.smoke) {
      const n = s.n ?? 8, h = s.h ?? 30;
      for (let i = 0; i < n; i++) {
        const u = ((t / 9 + i / n + s.p) % 1 + 1) % 1;
        const x = Math.round(s.x + Math.sin(u * 5 + s.p * 7 + i) * (1 + u * 3.5)), y = Math.round(s.y - u * h);
        const a = Math.sin(Math.PI * u) * (s.a ?? 0.55);
        const sz = u > 0.62 ? 3 : u > 0.3 ? 2 : 1;
        c.fillStyle = tint(s.rgb || [214, 216, 222], L, a);
        wr(x, y, sz, sz);
        if (sz > 1) { c.fillStyle = tint(s.rgb || [214, 216, 222], L, a * 0.5); wr(x - 1, y + 1, 1, 1); wr(x + sz, y, 1, 1); }
      }
    }
    if (L.glow > 0.2) {
      for (const f of fx.flicker) {
        const k = 0.8 + 0.2 * Math.sin(t * 9 + f.p * 5) * Math.sin(t * 5.3 + f.p) + 0.06 * Math.sin(t * 23 + f.p);
        const a = (f.a ?? 0.2) * L.glow * k, r = Math.round(f.r * (0.94 + 0.06 * k));
        const p = (v) => Math.round(v * this.cam.s + 0);
        const gr = c.createRadialGradient(this.cam.ox + f.x * this.cam.s, this.cam.oy + f.y * this.cam.s, 0, this.cam.ox + f.x * this.cam.s, this.cam.oy + f.y * this.cam.s, p(r));
        gr.addColorStop(0, `rgba(${f.rgb.join(',')},${a})`);
        gr.addColorStop(1, `rgba(${f.rgb.join(',')},0)`);
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = gr;
        const cx = this.cam.ox + f.x * this.cam.s, cy = this.cam.oy + f.y * this.cam.s, rr = p(r);
        c.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
        c.restore();
      }
    }
    const { s: sc, ox, oy } = this.cam;
    for (const a of fx.anim) {
      const vis = a.when === 'night' ? L.glow > 0.35 : a.when === 'day' ? L.glow < 0.6 : true;
      if (!vis || !a.frames?.length) continue;
      const seq = a.seq || a.frames.map((_, i) => i), fps = a.fps ?? 2;
      const idx = seq[Math.floor(t * fps + (a.p || 0) * 10) % seq.length];
      const sp = a.frames[idx];
      if (!sp?.img) continue;
      const x0 = Math.round(ox + (a.x - sp.ax) * sc), y0 = Math.round(oy + (a.y - sp.ay) * sc);
      const w = Math.round(sp.img.width * sc), h = Math.round(sp.img.height * sc);
      c.drawImage(this._graded(sp), x0, y0, w, h);
      if (sp.glow && L.glow > 0.05) {
        c.globalAlpha = L.glow;
        c.drawImage(sp.glow, x0, y0, w, h);
        c.globalAlpha = 1;
      }
    }
  }

  /** Läuft irgendeine Animation zur aktuellen Lichtstimmung? */
  _fxActive() {
    const fx = this.bg?.fx, L = this.light;
    if (!fx || !L) return false;
    const night = L.glow > 0.3, day = L.glow < 0.5;
    return !!((night && fx.fireflies.length) || (day && fx.critters.length) || fx.glints.length || (day && (fx.motes.length || fx.leaves.length))
      || fx.smoke.length || (L.glow > 0.2 && fx.flicker.length) || fx.anim.some((a) => (a.when === 'night' ? L.glow > 0.35 : a.when === 'day' ? L.glow < 0.6 : true)));
  }

  _animate() {
    cancelAnimationFrame(this.raf);
    this.still = !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!this._fxActive() || this.still) return;
    const night = this.light?.glow > 0.3 && this.bg.fx.fireflies.length;
    const step = night ? 80 : 100;
    let last = 0;
    const loop = (t) => {
      if (this.destroyed) return;
      if (t - last > step && !document.hidden && this.canvas.isConnected) {
        last = t;
        this.render();
      }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }
}
