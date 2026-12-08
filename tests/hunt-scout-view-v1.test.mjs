import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(import.meta.url);
const ids = ["falconer-flight-right", "falconer-flight-left", "witch-scout-drone-phg", "clan-wing-scout-flight-right", "clan-wing-scout-flight-down-right", "clan-wing-scout-perched-right"];
// Synthetic image metadata isolates renderer behaviour while image generation
// runs in parallel. This suite does not certify production bitmap availability.
const fixture = { schemaVersion: 1, assets: ids.map(id => ({ id, src: `/fixture/${id}.png`, width: 256, height: 128,
  bounds: { x: 64, y: 32, width: 128, height: 64 }, pivot: { x: 128, y: 64 },
  nativeFacing: id === "falconer-flight-left" ? "left" : "right", artStatus: "existing-unvalidated", sourceUrls: [], sha256: "fixture" })) };
const bundle = await build({ stdin: { contents: `
  export { default as HuntScoutOrdersV1 } from './app/game/HuntScoutOrdersV1.tsx';
  export * from './app/game/huntScoutRenderingV1.ts';
  export * from './app/game/systems/huntScoutV1.ts';
`, resolveDir: root, loader: "ts" }, bundle: true, packages: "external", format: "cjs", platform: "node", target: "es2022",
  jsx: "automatic", outfile: "hunt-scout-view-v1.cjs", write: false, logLevel: "silent",
  plugins: [{ name: "synthetic-art-metadata", setup(build) {
    build.onLoad({ filter: /huntSupportArtV1\.json$/ }, () => ({ contents: JSON.stringify(fixture), loader: "json" }));
  } }],
});
const loaded = { exports: {} };
new Function("require", "module", "exports", bundle.outputFiles.find(file => file.path.endsWith(".cjs")).text)(require, loaded, loaded.exports);
const m = loaded.exports;
const owner = { x: 100, y: 200, facing: 1 };
const make = (kind = "falconer-drone", patch = {}) => ({ ...m.createHuntScoutV1(kind, owner), phase: "following", deploymentSerial: 1,
  x: 240, y: 120, elapsedSeconds: 2, resource: 0.75, ...patch });
const bank = () => Object.fromEntries(ids.map(id => [id, { id, naturalWidth: 256, naturalHeight: 128 }]));
function render(state, extra = {}) {
  return renderToStaticMarkup(createElement(m.HuntScoutOrdersV1, { scout: state, kind: state?.kind ?? "falconer-drone", owner,
    disabled: false, onCommand() {}, ...extra }));
}
function buttons(html) {
  return [...html.matchAll(/<button\b([^>]*)>(.*?)<\/button>/g)].map(([, attributes, text]) => ({ attributes, text,
    command: attributes.match(/data-scout-command="([^"]+)"/)?.[1], disabled: /\bdisabled(?:=|\s|$)/.test(attributes) }));
}
function canvas() {
  const calls = [], stack = [];
  const stateKeys = ["globalAlpha", "shadowColor", "shadowBlur", "shadowOffsetX", "shadowOffsetY", "strokeStyle", "fillStyle", "lineWidth", "lineJoin", "font", "textAlign", "textBaseline"];
  const ctx = { globalAlpha: 1, shadowColor: "rgba(0, 0, 0, 0)", shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
    save() { stack.push(Object.fromEntries(stateKeys.map(key => [key, this[key]]))); }, restore() { Object.assign(this, stack.pop()); },
    translate(x, y) { calls.push({ type: "translate", x, y }); }, rotate(angle) { calls.push({ type: "rotate", angle }); },
    scale(x, y) { calls.push({ type: "scale", x, y }); },
    drawImage(image, ...args) { calls.push({ type: "image", id: image.id, args, opacity: this.globalAlpha, shadowBlur: this.shadowBlur }); },
    beginPath() {}, moveTo(x, y) { calls.push({ type: "move", x, y }); }, lineTo() {}, stroke() {},
    setLineDash(dash) { calls.push({ type: "dash", dash }); }, arc(x, y, radius) { calls.push({ type: "arc", x, y, radius }); },
    fillText(text, x, y) { calls.push({ type: "text", text, x, y }); },
    strokeText(text, x, y) { calls.push({ type: "text-outline", text, x, y, color: this.strokeStyle, width: this.lineWidth }); },
  };
  return { ctx, calls, stack };
}

test("the actual command component exposes deployed orders, resources and active status in French", () => {
  const html = render(make());
  assert.match(html, /Batterie 75 %/); assert.match(html, /PV 35 \/ 35/);
  assert.deepEqual(buttons(html).map(button => button.command), ["follow", "hold", "scout", "patrol", "recall"]);
  assert.equal(buttons(html).find(button => button.command === "recall").text, "Rappeler");
  assert.ok(buttons(html).find(button => button.command === "follow").attributes.includes('aria-pressed="true"'));
  assert.ok(buttons(html).every(button => !button.disabled));
});

test("Witch uses disposable wording, preserves reserve display and permits a spare after a destroyed unit", () => {
  const state = make("witch-scout-drone-phg", { charges: 1, cloaked: true });
  const html = render(state);
  assert.match(html, /1 unité en réserve/); assert.match(html, /Camouflage actif/);
  assert.equal(buttons(html).find(button => button.command === "recall").text, "Désactiver");
  const spent = render({ ...state, phase: "spent", health: 0, cloaked: false });
  assert.deepEqual(buttons(spent).map(button => [button.command, button.disabled]), [["deploy", false]]);
  const empty = render({ ...state, phase: "spent", charges: 0, cloaked: false });
  assert.equal(buttons(empty)[0].disabled, true);
});

test("absent or docked scouts expose launch, with injury, exhaustion and parent pause respected", () => {
  assert.deepEqual(buttons(render(null)).map(button => [button.command, button.disabled]), [["deploy", false]]);
  for (const patch of [{ health: 0 }, { resource: 0.2 }]) assert.equal(buttons(render(make("falconer-drone", { phase: "docked", ...patch })))[0].disabled, true);
  assert.ok(buttons(render(make(), { disabled: true })).every(button => button.disabled));
  assert.ok(buttons(render(make(), { kind: "clan-wing-scout-original" })).every(button => button.disabled), "mismatched view cannot issue an order for a stale model");
});

test("loss of link, deployment and recovery distance produce usable command gates", () => {
  assert.ok(buttons(render(make("falconer-drone", { linkLostSeconds: 0.5 }))).every(button => button.disabled));
  const deploying = buttons(render(make("falconer-drone", { phase: "deploying" })));
  assert.ok(deploying.filter(button => button.command !== "recall").every(button => button.disabled));
  assert.equal(deploying.find(button => button.command === "recall").disabled, false);
  const grounded = make("falconer-drone", { phase: "landed", x: 300, y: 280 });
  assert.equal(buttons(render(grounded))[0].disabled, true);
  assert.equal(buttons(render(grounded, { owner: { x: 310, y: 265, facing: 1 } }))[0].disabled, false);
});

test("point selection invokes the host picker first, then sends a copied selected world point for either order", () => {
  const state = make(), commands = [], requests = [];
  const props = { scout: state, kind: state.kind, owner, onCommand: command => commands.push(command),
    onRequestTarget: type => requests.push(type) };
  const find = (element, command) => {
    if (!element || typeof element !== "object") return null;
    if (element.props?.["data-scout-command"] === command) return element;
    return [element.props?.children].flat(Infinity).map(child => find(child, command)).find(Boolean);
  };
  const choosing = m.HuntScoutOrdersV1(props);
  find(choosing, "scout").props.onClick(); find(choosing, "patrol").props.onClick();
  assert.deepEqual(requests, ["scout", "patrol"]); assert.deepEqual(commands, []);
  const target = { x: 437, y: 112 }, selected = m.HuntScoutOrdersV1({ ...props, target });
  find(selected, "scout").props.onClick(); find(selected, "patrol").props.onClick();
  assert.deepEqual(commands, [{ type: "scout", point: { x: 437, y: 112 } }, { type: "patrol", point: { x: 437, y: 112 } }]);
  commands[0].point.x = 0;
  assert.deepEqual(target, { x: 437, y: 112 }); assert.deepEqual(commands[1].point, target);
  find(selected, "choose-point").props.onClick(); assert.deepEqual(requests, ["scout", "patrol", "scout"]);
});

test("selected-point previews show actual reserve and refuse only the blocked order", () => {
  const state = make(), target = { x: 430, y: 168 };
  const world = { owner, targets: [], obstacles: [{ x: 490, y: 100, width: 30, height: 100 }],
    bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 400 } };
  const orderPreviews = Object.fromEntries(["scout", "patrol"].map(type => [type, m.previewHuntScoutOrderV4(state, { type, point: target }, world)]));
  const html = render(state, { target, orderPreviews, onRequestTarget() {} });
  assert.match(html, /Reconnaître ici/); assert.match(html, /Patrouiller ici/); assert.match(html, /Changer de point/);
  assert.match(html, /réserve minimale \d+ %/); assert.match(html, /retour estimé \d+ s/);
  assert.match(html, /Aucun passage aérien dégagé pour cet ordre/);
  assert.equal(buttons(html).find(button => button.command === "scout").disabled, false);
  assert.equal(buttons(html).find(button => button.command === "patrol").disabled, true);
  assert.equal(buttons(html).find(button => button.command === "recall").disabled, false);
  assert.ok(buttons(render(state, { target, orderPreviews, onRequestTarget() {}, disabled: true })).every(button => button.disabled));
});

test("a disposable point preview describes the spent drone without promising a return or a stock refund", () => {
  const state = make("witch-scout-drone-phg", { charges: 1, cloaked: true }), target = { x: 430, y: 168 };
  const world = { owner, targets: [], obstacles: [], bounds: { minX: 0, maxX: 1800, minY: 0, maxY: 400 } };
  const orderPreviews = { scout: m.previewHuntScoutOrderV4(state, { type: "scout", point: target }, world) };
  const html = render(state, { target, orderPreviews });
  assert.match(html, /1 unité en réserve/); assert.match(html, /réserve minimale/);
  assert.doesNotMatch(html, /retour estimé/); assert.match(html, /Ce drone jetable ne revient pas en réserve/);
  assert.equal(state.charges, 1);
});

test("Falconer uses separate native directional images at its physical position without mirroring", () => {
  for (const facing of [-1, 1]) {
    const state = make("falconer-drone", { facing }), art = bank(), c = canvas();
    assert.equal(m.drawHuntScoutV1(c.ctx, art, state), true);
    assert.deepEqual(c.calls.filter(call => call.type === "translate"), [{ type: "translate", x: 240, y: 120 }]);
    assert.deepEqual(c.calls.filter(call => call.type === "scale"), [{ type: "scale", x: 1, y: 1 }]);
    assert.equal(c.calls.find(call => call.type === "image").id, facing === -1 ? "falconer-flight-left" : "falconer-flight-right");
    assert.equal(c.ctx.globalAlpha, 1); assert.equal(c.stack.length, 0);
  }
});

test("animal animation selects real loaded images and falls back to one fixed drawing when a pose is absent", () => {
  const art = bank();
  const up = make("clan-wing-scout-original", { elapsedSeconds: 0.1 });
  const down = { ...up, elapsedSeconds: 0.3 };
  assert.equal(m.huntScoutSpriteIdV1(art, up), "clan-wing-scout-flight-right");
  assert.equal(m.huntScoutSpriteIdV1(art, down), "clan-wing-scout-flight-down-right");
  delete art["clan-wing-scout-flight-down-right"];
  assert.equal(m.huntScoutSpriteIdV1(art, down), "clan-wing-scout-flight-right");
  assert.equal(m.huntScoutSpriteIdV1(art, { ...up, phase: "docked" }), "clan-wing-scout-perched-right");
  assert.equal(m.huntScoutSpriteIdV1({}, up), null);
});

test("markers draw the recorded positions and age, survive stowing until expiry and never read live target locations", () => {
  const state = make("falconer-drone", { phase: "docked", elapsedSeconds: 2,
    observations: [{ targetId: "prey", x: 501, y: 201, observedAt: 1, expiresAt: 4 }] });
  const c = canvas();
  assert.equal(m.drawHuntScoutV1(c.ctx, bank(), state), false);
  assert.deepEqual(c.calls.filter(call => call.type === "text"), [{ type: "text", text: "Dernière vue · 1,0 s", x: 501, y: 186 }]);
  assert.deepEqual(c.calls.filter(call => call.type === "text-outline"), [{ type: "text-outline", text: "Dernière vue · 1,0 s", x: 501, y: 186, color: "#071014", width: 2.2 }]);
  assert.equal(c.calls.filter(call => call.type === "image").length, 0);
  const active = canvas(); m.drawHuntScoutV1(active.ctx, bank(), { ...state, phase: "following" });
  assert.equal(active.calls.find(call => call.type === "image").shadowBlur, 0, "observation shadow does not leak onto the body bitmap");
  assert.equal(active.ctx.shadowBlur, 0);
  const expired = canvas();
  m.drawHuntScoutV1(expired.ctx, bank(), { ...state, elapsedSeconds: 4.1 });
  assert.equal(expired.calls.filter(call => call.type === "text").length, 0);
});

test("cloak applies to the bitmap, pulse remains discreet, and absent or invalid images never become procedural substitutes", () => {
  const state = make("witch-scout-drone-phg", { cloaked: true, pulseVisualSeconds: 0.15 }), c = canvas();
  assert.equal(m.drawHuntScoutV1(c.ctx, bank(), state), true);
  assert.equal(c.calls.find(call => call.type === "image").opacity, 0.24);
  assert.deepEqual(c.calls.find(call => call.type === "arc"), { type: "arc", x: state.x, y: state.y, radius: 30.5 });
  const invalid = bank(); invalid[state.kind] = { id: state.kind, naturalWidth: 100, naturalHeight: 100 };
  const missing = canvas();
  assert.equal(m.drawHuntScoutV1(missing.ctx, invalid, { ...state, pulseVisualSeconds: 0 }), false);
  assert.equal(missing.calls.filter(call => call.type === "image").length, 0);
  assert.equal(missing.ctx.globalAlpha, 1); assert.equal(missing.stack.length, 0);
});
