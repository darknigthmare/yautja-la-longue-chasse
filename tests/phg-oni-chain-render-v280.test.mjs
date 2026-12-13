import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const bundle = await build({ stdin: { contents: `
  export * from './app/game/systems/phgOniChainRenderingV280.ts';
  export {createVisionCanvasContext, withVisionSignature} from './app/game/visionCanvas.ts';
`, loader: "ts", resolveDir: root }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const shot = (overrides = {}) => ({ weaponId: "whip", weaponModelId: "oni-chain-whip-phg", hostile: false,
  x: 130, y: 80, life: .8, launchDelaySeconds: 0, ...overrides });
const origin = Object.freeze({ x: 10, y: 30 });

function recorder() {
  const paints = [], commands = [], path = [], stack = [];
  const styleKeys = ["globalAlpha", "strokeStyle", "fillStyle", "lineWidth", "lineCap", "lineJoin",
    "shadowBlur", "shadowColor", "shadowOffsetX", "shadowOffsetY", "globalCompositeOperation"];
  const ctx = { paints, commands, globalAlpha: .8, strokeStyle: "#123456", fillStyle: "#654321", lineWidth: 4,
    lineCap: "butt", lineJoin: "miter", shadowBlur: 7, shadowColor: "#abcdef",
    shadowOffsetX: 2, shadowOffsetY: 3, globalCompositeOperation: "source-over",
    save() { stack.push(Object.fromEntries(styleKeys.map(key => [key, this[key]]))); commands.push(["save"]); },
    restore() { Object.assign(this, stack.pop()); commands.push(["restore"]); },
    translate(...values) { commands.push(["translate", ...values]); },
    rotate(...values) { commands.push(["rotate", ...values]); },
    beginPath() { path.length = 0; commands.push(["beginPath"]); },
    moveTo(...values) { path.push(["move", ...values]); commands.push(["move", ...values]); },
    lineTo(...values) { path.push(["line", ...values]); commands.push(["line", ...values]); },
    closePath() { path.push(["close"]); commands.push(["close"]); },
    stroke() { paints.push({ color: this.strokeStyle, width: this.lineWidth, alpha: this.globalAlpha,
      shadow: this.shadowBlur, path: structuredClone(path) }); },
    fillRect(...rect) { paints.push({ color: this.fillStyle, rect }); },
  };
  return { ctx, styles: () => Object.fromEntries(styleKeys.map(key => [key, ctx[key]])), stack };
}

test("Oni's deployed chain follows the real endpoints with alternating metallic links and no state mutation", () => {
  const r = recorder(), projectile = Object.freeze(shot()), before = r.styles();
  const links = m.drawOniChainWhipV280(r.ctx, origin, projectile);
  assert.ok(links > 1 && links <= 96);
  assert.equal(r.ctx.paints.length, 3);
  const outline = r.ctx.paints[0].path;
  assert.equal(outline.filter(command => command[0] === "close").length, links);
  assert.deepEqual(outline[0], ["move", 0, 0]);
  assert.deepEqual(outline.at(-3), ["line", 130, 0]);
  assert.ok(Math.abs(outline[1][2]) > Math.abs(outline[6][2]), "successive links expose broad and narrow faces");
  assert.deepEqual(r.ctx.paints[1].path, outline);
  assert.equal(r.ctx.paints[0].shadow, 0);
  assert.deepEqual(r.ctx.commands.find(command => command[0] === "translate"), ["translate", origin.x, origin.y]);
  assert.equal(r.ctx.commands.find(command => command[0] === "rotate")[1], Math.atan2(50, 120));
  assert.deepEqual(r.styles(), before); assert.equal(r.stack.length, 0);
  assert.deepEqual(projectile, shot());
});

test("reduced motion retains the chain geometry and removes fine glints without an independent animation clock", () => {
  const normal = recorder(), reduced = recorder(), repeated = recorder();
  const count = m.drawOniChainWhipV280(normal.ctx, origin, shot());
  assert.equal(m.drawOniChainWhipV280(reduced.ctx, origin, shot(), { reducedMotion: true }), count);
  assert.equal(reduced.ctx.paints.length, 2);
  assert.deepEqual(reduced.ctx.paints, normal.ctx.paints.slice(0, 2));
  m.drawOniChainWhipV280(repeated.ctx, origin, shot({ life: .1 }), { reducedMotion: true });
  assert.deepEqual(repeated.ctx.paints, reduced.ctx.paints);
});

test("zero-length, nonfinite, inactive and unrelated projectiles issue no canvas work", () => {
  const inputs = [shot({ x: origin.x, y: origin.y }), shot({ x: NaN }), shot({ y: Infinity }),
    shot({ x: -Infinity }), shot({ weaponModelId: "wolf-chain-whip-avpr" }), shot({ weaponId: "wrist-cannon" }),
    shot({ hostile: true }), shot({ spentPickup: true }), shot({ launchDelaySeconds: .01 }),
    shot({ launchDelaySeconds: NaN }), shot({ life: 0 }), shot({ life: Infinity })];
  for (const projectile of inputs) {
    const r = recorder(); assert.equal(m.drawOniChainWhipV280(r.ctx, origin, projectile), 0);
    assert.equal(r.ctx.commands.length, 0); assert.equal(r.ctx.paints.length, 0);
  }
  for (const badOrigin of [{ x: NaN, y: 0 }, { x: 0, y: Infinity }, { x: -1e308, y: 0 }]) {
    const r = recorder(); assert.equal(m.drawOniChainWhipV280(r.ctx, badOrigin, shot({ x: 1e308, y: 0 })), 0);
    assert.equal(r.ctx.commands.length, 0);
  }
  for (const alpha of [0, -1, NaN, Infinity]) {
    const r = recorder(); assert.equal(m.drawOniChainWhipV280(r.ctx, origin, shot(), { alpha }), 0);
  }
});

test("draw cost stays bounded even for very long valid segments and all submitted coordinates remain finite", () => {
  for (const [x, y] of [[.5, 0], [0, 450], [-480, -150], [1e6, 1e6], [1e308, 1e308]]) {
    const r = recorder(); const count = m.drawOniChainWhipV280(r.ctx, { x: 0, y: 0 }, shot({ x, y }));
    assert.ok(count >= 1 && count <= 96);
    assert.equal(r.ctx.paints.length, 3);
    assert.ok(r.ctx.commands.length <= 640, "no per-pixel or unbounded per-distance loop");
    for (const command of r.ctx.commands) assert.ok(command.slice(1).every(Number.isFinite), command.join(","));
    for (const paint of r.ctx.paints) assert.ok([paint.width, paint.alpha].every(Number.isFinite));
  }
});

test("all four vision modes keep the physical payload signature and restore the surrounding material", () => {
  const colors = new Map();
  for (const mode of ["normal", "thermal", "electro", "predtech"]) {
    const r = recorder(), spectral = m.createVisionCanvasContext(r.ctx, mode), before = r.styles();
    m.withVisionSignature(spectral, { material: "fire", heat: 1, electrical: 1, predtech: 0 }, () => {
      spectral.fillStyle = "#ffffff"; spectral.fillRect(0, 0, 1, 1);
      m.drawOniChainWhipV280(spectral, origin, shot());
      spectral.fillRect(2, 0, 1, 1);
    });
    assert.equal(r.ctx.paints[0].color, r.ctx.paints.at(-1).color);
    assert.notEqual(r.ctx.paints[2].color, r.ctx.paints[0].color);
    colors.set(mode, r.ctx.paints[2].color);
    assert.equal(r.ctx.globalAlpha, before.globalAlpha); assert.equal(r.ctx.lineWidth, before.lineWidth);
    assert.equal(r.ctx.shadowBlur, before.shadowBlur); assert.equal(r.stack.length, 0);
  }
  assert.equal(new Set(colors.values()).size, 4, "normal steel does not bypass spectral recoloring");
});

test("an interrupted draw restores canvas state and the caller's vision signature", () => {
  const r = recorder(), spectral = m.createVisionCanvasContext(r.ctx, "thermal"), before = r.styles();
  r.ctx.stroke = () => { throw new Error("interrupted paint"); };
  m.withVisionSignature(spectral, { material: "fire", heat: 1 }, () => {
    spectral.fillStyle = "#ffffff"; spectral.fillRect(0, 0, 1, 1);
    assert.throws(() => m.drawOniChainWhipV280(spectral, origin, shot()), /interrupted paint/);
    spectral.fillRect(2, 0, 1, 1);
  });
  assert.equal(r.ctx.paints[0].color, r.ctx.paints[1].color);
  assert.equal(r.ctx.globalAlpha, before.globalAlpha); assert.equal(r.ctx.lineWidth, before.lineWidth);
  assert.equal(r.stack.length, 0);
});
