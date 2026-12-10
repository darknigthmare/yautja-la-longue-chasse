import assert from "node:assert/strict";
import test from "node:test";
import { resolveFpsTargetingPresentationV1 as resolve } from "../app/game/fps/fpsTargetingPresentationV1.ts";

const base = (patch = {}) => ({ width: 1278, height: 640, seconds: 1.2,
  reticle: { x: 700, y: 380 }, worn: true, jammed: false, laserActive: true, plasmaLock: null, ...patch });
const lock = (progress = .4) => ({ point: { x: 800, y: 470 }, progress });
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test("La pose est pure, copie son centre source et reste identique pendant une pause", () => {
  const input = Object.freeze(base({ reticle: Object.freeze({ x: 700, y: 380 }),
    plasmaLock: Object.freeze({ point: Object.freeze({ x: 800, y: 470 }), progress: .4 }) }));
  const before = structuredClone(input), pose = resolve(input);
  assert.deepEqual(input, before);
  assert.deepEqual(resolve(input), pose);
  assert.notEqual(pose.aimPixels, input.plasmaLock.point);
  assert.deepEqual(pose.aimPixels, input.plasmaLock.point);
  assert.deepEqual(pose.aimNormalized, { x: 800 / 1278, y: 470 / 640 });
  const later = resolve({ ...input, seconds: input.seconds + .08 });
  assert.notDeepEqual(later.points, pose.points);
  assert.deepEqual(later.aimPixels, pose.aimPixels, "the cannon axis ignores point animation");
  assert.equal(later.progress, .4);
});

test("Masque absent, brouillage ou laser coupé réinitialisent toute présentation", () => {
  for (const patch of [{ worn: false }, { jammed: true }, { laserActive: false }, { width: 0 }, { height: -1 }, { width: Infinity }, { height: NaN }]) {
    assert.deepEqual(resolve(base({ plasmaLock: lock(1), ...patch })), {
      phase: "off", aimPixels: null, aimNormalized: null, points: [], triangle: null, progress: null,
    });
  }
});

test("Les trois points cherchent autour d'un seul réticule sans verrouillage créé par le temps", () => {
  for (const seconds of [0, .38, 2, 10000, Number.MAX_VALUE]) {
    const pose = resolve(base({ seconds }));
    assert.equal(pose.phase, "searching");
    assert.equal(pose.progress, null);
    assert.equal(pose.triangle, null);
    assert.equal(pose.points.length, 3);
    assert.deepEqual(pose.aimPixels, { x: 700, y: 380 });
    assert.equal(new Set(pose.points.map(p => `${p.x},${p.y}`)).size, 3);
    assert.ok(pose.points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y) && distance(p, pose.aimPixels) < 30));
  }
  assert.notDeepEqual(resolve(base({ seconds: 0 })).points, resolve(base({ seconds: .2 })).points);
});

test("L'acquisition suit seulement le progress natif ; le triangle se ferme à exactement1", () => {
  for (const progress of [0, .2, .5, .99, .999999]) {
    const pose = resolve(base({ plasmaLock: lock(progress), seconds: 9999 }));
    assert.equal(pose.phase, "acquiring");
    assert.equal(pose.progress, progress);
    assert.equal(pose.triangle, null);
    assert.deepEqual(pose.aimPixels, { x: 800, y: 470 });
  }
  const first = resolve(base({ plasmaLock: lock(1) }));
  assert.equal(first.phase, "locked");
  assert.equal(first.progress, 1);
  assert.equal(first.triangle, first.points);
  assert.deepEqual(resolve(base({ plasmaLock: lock(1), seconds: 120000 })), first, "a completed triangle never wanders");
  const centroid = first.points.reduce((p, q) => ({ x: p.x + q.x / 3, y: p.y + q.y / 3 }), { x: 0, y: 0 });
  assert.ok(distance(centroid, first.aimPixels) < 1e-8);
  const lengths = first.points.map((p, i) => distance(p, first.points[(i + 1) % 3]));
  assert.ok(Math.max(...lengths) - Math.min(...lengths) < 1e-8);
  for (const seconds of [0, 1, 3]) {
    const phases = [0, .5, 1].map(progress => resolve(base({ plasmaLock: lock(progress), seconds })));
    for (let i = 0; i < 3; i++) assert.ok(distance(phases[0].points[i], first.aimPixels) > distance(phases[1].points[i], first.aimPixels) && distance(phases[1].points[i], first.aimPixels) > distance(phases[2].points[i], first.aimPixels));
  }
});

test("Une cible perdue ou invalide ne laisse aucun triangle ni centre fantôme", () => {
  const locked = resolve(base({ plasmaLock: lock(1) }));
  for (const plasmaLock of [null, { ...lock(), progress: NaN }, { ...lock(), progress: -1 }, { ...lock(), progress: 1.1 }, { ...lock(), point: { x: -1, y: 470 } }, { ...lock(), point: { x: Infinity, y: 470 } }]) {
    const reset = resolve(base({ plasmaLock }));
    assert.equal(reset.phase, "searching");
    assert.deepEqual(reset.aimPixels, { x: 700, y: 380 });
    assert.notDeepEqual(reset.aimPixels, locked.aimPixels);
    assert.equal(reset.triangle, null);
    assert.equal(reset.progress, null);
  }
  const switched = resolve(base({ plasmaLock: { point: { x: 300, y: 280 }, progress: .1 } }));
  assert.deepEqual(switched.aimPixels, { x: 300, y: 280 });
  assert.equal(switched.phase, "acquiring");
  assert.equal(resolve(base({ reticle: { x: NaN, y: 380 } })).phase, "off");
});

test("Pixels physiques et normalisés concordent en bureau, 390 et double densité", () => {
  for (const [width, height] of [[1278, 640], [390, 844], [390, 270]]) {
    const input = base({ width, height, reticle: { x: width * .7, y: height * .6 }, plasmaLock: null });
    const a = resolve(input), b = resolve({ ...input, width: width * 2, height: height * 2,
      reticle: { x: input.reticle.x * 2, y: input.reticle.y * 2 } });
    assert.deepEqual(a.aimNormalized, b.aimNormalized);
    assert.deepEqual(b.points, a.points.map(p => ({ x: p.x * 2, y: p.y * 2 })));
    assert.deepEqual(b.aimPixels, { x: a.aimPixels.x * 2, y: a.aimPixels.y * 2 });
  }
});

test("Le point réel de tir est autoritaire : aucune pré-aimantation silencieuse du canon", () => {
  const firePoint = Object.freeze({ x: 700, y: 380 });
  const acquiring = resolve(base({ firePoint, plasmaLock: lock(.6) }));
  assert.equal(acquiring.phase, "acquiring");
  assert.deepEqual(acquiring.aimPixels, firePoint, "manual firing point remains authoritative before native lock completion");
  assert.notDeepEqual(acquiring.aimPixels, lock().point);
  assert.deepEqual(acquiring.aimNormalized, { x: 700 / 1278, y: 380 / 640 });
  const committed = resolve(base({ firePoint: lock(1).point, plasmaLock: lock(1) }));
  assert.equal(committed.phase, "locked");
  assert.deepEqual(committed.aimPixels, lock(1).point);
  assert.equal(committed.triangle, committed.points);
  for (const point of [{ x: -1, y: 380 }, { x: 99999, y: 380 }, { x: NaN, y: 380 }]) {
    assert.equal(resolve(base({ firePoint: point, plasmaLock: lock(1) })).phase, "off", "an unavailable firing point cannot be replaced by an attractive target");
  }
  assert.deepEqual(resolve(base({ firePoint, plasmaLock: null })).aimPixels, firePoint);
  assert.deepEqual(firePoint, { x: 700, y: 380 });
});
