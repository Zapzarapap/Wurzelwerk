// v0.6: gemeinsame Einbettungs-Helfer (scenekit/ground.js) und Wald-Rework.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Buf } from '../js/scenekit/draw.js';
import { paintBed, paintShadow, paintPuddle, embedPieces, fgSlots, tileLayer, softenFoot } from '../js/scenekit/ground.js';
import { vnoise, vrow, bayer, rng } from '../js/scenekit/rng.js';
import { PROP_NAMES } from '../js/scenekit/props.js';
import { buildScene } from '../js/scenekit/engine.js';
import { SCENES } from '../js/scenes/index.js';

const mk = (n) => Array.from({ length: n }, (_, i) => ({ id: `q-${i}`, createdAt: 1000 + i }));
const sum = (d) => { let h = 0; for (let i = 0; i < d.length; i++) h = (h * 31 + d[i]) >>> 0; return h; };

test('vrow = vnoise, bayer liegt in (0,1) und ist ausgewogen', () => {
  for (const [x, y] of [[3, 5], [40, 17], [-9, 22]]) assert.ok(Math.abs(vrow(7, 3, y)(x) - vnoise(x, y, 7, 3)) < 1e-9);
  let on = 0;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = bayer(x, y); assert.ok(v > 0 && v < 1); if (v < 0.5) on++; }
  assert.equal(on, 8);
});

test('paintBed: deterministisch, bleibt im Rahmen, skip wird beachtet', () => {
  const mkBuf = () => { const b = new Buf(60, 30); b.rect(0, 0, 60, 30, [60, 80, 50]); return b; };
  const a = mkBuf(), c = mkBuf();
  paintBed(a, 30, 16, { style: 'moss', rx: 12, ry: 4.5, seed: 4 });
  paintBed(c, 30, 16, { style: 'moss', rx: 12, ry: 4.5, seed: 4 });
  assert.equal(sum(a.d), sum(c.d));
  assert.notEqual(sum(a.d), sum(mkBuf().d), 'malt etwas');
  const d = mkBuf();
  paintBed(d, 30, 16, { style: 'leaf', rx: 12, ry: 4.5, seed: 4, skip: () => true });
  assert.equal(sum(d.d), sum(mkBuf().d), 'skip: alles ausgelassen');
  for (const st of ['moss', 'grass', 'leaf', 'soil', 'pebble']) paintBed(mkBuf(), 30, 16, { style: st });
  paintShadow(mkBuf(), 30, 16, 8, 3);
  paintPuddle(mkBuf(), 30, 16, 6, 2, { moon: true });
});

test('tileLayer: Kacheln werden nur einmal berechnet und passen zu den Weltkoordinaten', () => {
  let calls = 0;
  const L = tileLayer(8, (tx, ty, t, S) => { calls++; for (let i = 0; i < S * S; i++) { t[i * 4] = (tx * 8 + (i % S)) & 255; t[i * 4 + 1] = (ty * 8 + Math.floor(i / S)) & 255; t[i * 4 + 3] = 255; } });
  const b = new Buf(20, 20);
  L.blit(b, 3, 5);
  const first = calls;
  L.blit(b, 3, 5);
  assert.equal(calls, first);
  assert.deepEqual([b.d[(7 * 20 + 9) * 4], b.d[(7 * 20 + 9) * 4 + 1]], [(9 - 3) & 255, (7 - 5) & 255]);
});

test('Foot-Büschel und Vordergrund: Props vorhanden, fgSlots meiden alle Spots', () => {
  for (const n of ['foot_moss', 'foot_grass', 'foot_fern', 'foot_leaf', 'foot_stone', 'foot_flower', 'foot_clover']) assert.ok(PROP_NAMES.includes(n), n);
  const sc = buildScene(SCENES.wald, mk(30), { W: 260, H: 420 });
  const slots = fgSlots(sc, rng('t'), { sides: ['bottom', 'left', 'right', 'top'], n: 12, w: 30, h: 20 });
  assert.ok(slots.length >= 4);
  for (const sl of slots) {
    const box = sl.side === 'bottom' ? { x0: sl.x - sl.w / 2, x1: sl.x + sl.w / 2, y0: sl.y - sl.h, y1: sl.y }
      : sl.side === 'top' ? { x0: sl.x - sl.w / 2, x1: sl.x + sl.w / 2, y0: sl.y, y1: sl.y + sl.h }
        : sl.side === 'left' ? { x0: sl.x, x1: sl.x + sl.w, y0: sl.y - sl.h, y1: sl.y } : { x0: sl.x - sl.w, x1: sl.x, y0: sl.y - sl.h, y1: sl.y };
    for (const s of sc.spots) assert.ok(box.x1 < s.x - 12 || box.x0 > s.x + 12 || box.y1 < s.y - 26 || box.y0 > s.y + 3, `${sl.side} verdeckt Spot ${s.key}`);
  }
});

test('embedPieces: ein Büschel-Paar je Spot, stabil, vor der Pflanze (z)', () => {
  const sc = buildScene(SCENES.wald, mk(10));
  const plan = () => ({ feet: [{ prop: 'foot_moss' }, { prop: 'foot_fern' }] });
  const a = embedPieces(sc, plan), b = embedPieces(sc, plan);
  assert.equal(a.length, sc.spots.length * 2);
  assert.deepEqual(a, b);
  const bySpot = new Map(sc.spots.map((s) => [`${s.x},${s.y}`, s]));
  for (const p of a) {
    const s = [...bySpot.values()].find((q) => Math.abs(q.x - p.x) <= 9 && p.y === q.y + 1 && p.z > q.z);
    assert.ok(s, 'Büschel gehört zu einem Spot und liegt davor');
  }
});

test('softenFoot ohne echtes Canvas fällt auf das Original zurück', () => {
  const img = { width: 32, height: 32 };
  const prev = globalThis.document;
  globalThis.document = { createElement: () => { throw new Error('kein Canvas'); } };
  try { assert.equal(softenFoot(img).img, img); } finally { globalThis.document = prev; }
});

test('Wald: Einbettung eingeschaltet, Feentür/Tiere/Vordergrund-Teile haben Sprites', async () => {
  const R = SCENES.wald;
  assert.ok(R.footBlend && R.shadow);
  globalThis.document ||= { createElement: () => ({ width: 1, height: 1, getContext: () => new Proxy({}, { get: () => () => ({ data: new Uint8ClampedArray(4) }) }) }) };
  const sc = buildScene(R, mk(20), { W: 220, H: 360 });
  const kinds = new Set([...sc.pieces, ...sc.front].map((p) => p.kind || p.prop));
  for (const k of ['washline', 'foot_moss', 'fgfern']) assert.ok(kinds.has(k), k);
  assert.ok(sc.front.some((p) => p.z === 1), 'Vordergrund über den Kronen');
});
