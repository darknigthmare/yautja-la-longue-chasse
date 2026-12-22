import assert from "node:assert/strict";
import { test } from "node:test";
import { drawHuntLiquidV1, drawHuntSurgeV1, huntLiquidCrestV1, HUNT_LIQUID_LOOKS_V1 } from "../app/game/huntLiquidsV1.ts";

const KINDS = Object.keys(HUNT_LIQUID_LOOKS_V1);
function observe() {
  const calls = [];
  const ctx = new Proxy({}, { get: (_, name) => name === "createLinearGradient" ? (...args) => { calls.push([name, ...args]); return { addColorStop() {} }; } : (...args) => calls.push([name, ...args]),
    set: (_, name, value) => { calls.push([name, value]); return true; } });
  return { ctx, calls };
}
/** Horizontal extent of the points drawn outside the clipped inside of the water. */
function reach(calls) {
  const xs = []; let depth = 0;
  for (const [name, ...a] of calls) {
    if (name === "save") depth++; if (name === "restore") depth--;
    if (depth > 1) continue;
    if (name === "moveTo" || name === "lineTo") xs.push(a[0]); if (name === "arc" || name === "ellipse") xs.push(a[0] - a[2], a[0] + a[2]);
  }
  return [Math.min(...xs), Math.max(...xs)];
}
const RECT = { x: 100, y: 50, width: 300, depth: 40 };

test("chaque liquide reste dans sa bande et rend le contexte comme il l'a reçu", () => {
  for (const kind of KINDS) for (const time of [0, 1.7, 9.3, 40.1]) {
    const { ctx, calls } = observe(); drawHuntLiquidV1(ctx, kind, RECT, { time });
    const [left, right] = reach(calls);
    assert.ok(left >= 99.9 && right <= 400.1, `${kind} à ${time} : ${left} – ${right}`);
    assert.equal(calls.filter(([name]) => name === "save").length, calls.filter(([name]) => name === "restore").length);
    assert.ok(calls.every(([, ...a]) => a.every(value => typeof value !== "number" || Number.isFinite(value))));
  }
});

test("la houle reste faible et le même lieu garde la même vague quand la caméra avance", () => {
  for (const kind of KINDS) for (let x = 0; x < 900; x += 13) assert.ok(Math.abs(huntLiquidCrestV1(kind, x, 3)) <= HUNT_LIQUID_LOOKS_V1[kind].swell + 1e-9);
  const glints = view => { const { ctx, calls } = observe(); drawHuntLiquidV1(ctx, "water", { x: 0, y: 50, width: 4000, depth: 40 }, { time: 2, view }); return calls.filter(([name, x]) => name === "ellipse" && x > 1100 && x < 1700).map(call => call.slice(0, 3).join()); };
  assert.deepEqual(glints({ left: 1000, right: 1800 }), glints({ left: 1040, right: 1840 }));
});

test("hors de l'écran, rien n'est dessiné ; à l'écran, seule la partie visible l'est", () => {
  const { ctx, calls } = observe(); drawHuntLiquidV1(ctx, "water", RECT, { time: 1, view: { left: 2000, right: 3000 } }); assert.deepEqual(calls, []);
  const count = view => { const seen = observe(); drawHuntLiquidV1(seen.ctx, "lava", { x: 0, y: 0, width: 20000, depth: 40 }, { time: 1, view }); return seen.calls.length; };
  assert.ok(count({ left: 5000, right: 6000 }) < 2500);
});

test("une vague qui avance ne dépasse pas son front", () => {
  for (const front of [40, 180, 390]) for (const time of [0.3, 2.2]) {
    const { ctx, calls } = observe(); drawHuntSurgeV1(ctx, { width: 390, height: 64, front, lift: .7, originX: 900 }, true, time, { line: "#fff", tint: "#000" });
    const lines = calls.filter(([name]) => name === "lineTo").map(call => call[1]); assert.ok(Math.max(...lines) <= front + 1e-9);
  }
});

test("un bassin arrondi descend jusqu'au sol à ses deux bouts et ne dessine rien autour", () => {
  for (const kind of KINDS) {
    const { ctx, calls } = observe(); drawHuntLiquidV1(ctx, kind, RECT, { time: 2, taper: { width: 30, drop: 40 }, fade: true });
    const points = calls.filter(([name]) => name === "moveTo" || name === "lineTo");
    assert.ok(points.filter(([, x]) => x === RECT.x || x === RECT.x + RECT.width).every(([, , y]) => y >= RECT.y + RECT.depth - HUNT_LIQUID_LOOKS_V1[kind].swell), kind);
    assert.equal(calls.some(([name]) => name === "fillRect"), false);
  }
});
