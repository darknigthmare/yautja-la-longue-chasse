import assert from "node:assert/strict";
import test from "node:test";
import { hasPreyCampaigns, preyAdapter, preyCompleted, preyReturnTicket, preySaveKey } from "../app/game/systems/preyMausoleum.ts";
import { documentPolicy, CSP, APP_ORIGIN } from "../desktop/protocol.mjs";

const ticket = { ownerCreatedAt: "2026-11-06T11:22:33.000Z", galleryId: "first", actorX: 180, chronicleId: "prey", source: "homeworld" };
const manifest = { id: "prey-1719", version: "0.6.0", entry: "index.html", saveSchema: 6 };

test("the installed descriptor identifies the modular pack, version and save schema", () => {
  assert.equal(hasPreyCampaigns(manifest), true);
  for (const bad of [null, [], { ...manifest, id: "predator" }, { ...manifest, entry: "legacy.html" },
    { ...manifest, version: "0.5.0" }, { ...manifest, saveSchema: 5 }]) assert.equal(hasPreyCampaigns(bad), false);
});

test("an adapter opens the pack with this hunter's isolated save slot", async () => {
  let target;
  const adapter = preyAdapter(false, url => { target = url; });
  assert.deepEqual(await adapter.start(ticket), { started: true });
  const url = new URL(target, "https://example.test");
  assert.equal(url.pathname, "/game/dlc/prey-1719/index.html");
  assert.equal(new URLSearchParams(url.hash.slice(1)).get("slot"), ticket.ownerCreatedAt);
  assert.notEqual(preySaveKey(ticket.ownerCreatedAt), preySaveKey("second hunter"));
  assert.equal(adapter.status, "ready");
});

test("completion requires every human and Feral chapter in this V6 slot", () => {
  const chapters = (prefix, count) => Array.from({ length: count }, (_, index) => prefix + String(index + 1).padStart(2, "0"));
  const human = chapters("H", 22), feral = chapters("F", 15);
  const save = (human, feral, version = 6) => JSON.stringify({ version, completed: { human, feral } });
  assert.equal(preyAdapter(preyCompleted(save(human, feral)), () => {}).status, "completed");
  for (const bad of [null, "{", save(human, feral, 5), save(human, Array(15).fill("F01")), save(human.slice(1), feral), save(feral, human)]) {
    assert.equal(preyCompleted(bad), false);
  }
});

test("recovery accepts only the matching hunter, source and valid pedestal position", () => {
  const read = incoming => preyReturnTicket(JSON.stringify(incoming), ticket.ownerCreatedAt, ticket.source);
  assert.deepEqual(read(ticket), ticket);
  for (const invalid of [null, { ...ticket, ownerCreatedAt: "another" }, { ...ticket, actorX: 999 }, { ...ticket, source: "menu" }, { ...ticket, chronicleId: "avp" }]) {
    assert.equal(read(invalid), null);
  }
});

test("only the bundled PC game shell frames the PREY document", () => {
  const pack = APP_ORIGIN + "/game/dlc/prey-1719/index.html";
  assert.ok(documentPolicy(APP_ORIGIN + "/").includes("frame-src " + pack + ";"));
  assert.ok(documentPolicy(pack).includes("frame-ancestors 'self';"));
  for (const page of ["https://example.com/", APP_ORIGIN + "/pit-lab", APP_ORIGIN + "/game/another.html"]) {
    assert.equal(documentPolicy(page), CSP);
  }
});

test("keyboard traversal and pad selection work on the opening menu without a running chapter", async () => {
  const { runInNewContext } = await import("node:vm");
  const { readFile } = await import("node:fs/promises");
  const code = await readFile(new URL("../dlc/prey-2022/runtime/src/prey-input.js", import.meta.url), "utf8");
  let active = null, start = null, exit = false;
  function button(id) {
    const control = { focus() { active = control; }, click() { start = id; }, getClientRects: () => [1] };
    return control;
  }
  const controls = [button("human"), button("feral")];
  const menu = { id: "menu", querySelectorAll: () => controls };
  const doc = { querySelectorAll: () => [menu], get activeElement() { return active; } };
  const pad = { index: 0, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
  let suspend;
  doc.body = { inert: false };
  const win = { addEventListener(type, listener) { if (type === "prey-1719:pause") suspend = listener; }, parent: { postMessage(message) { exit = message === "prey-1719:return"; } } };
  runInNewContext(code, { window: win, document: doc, location: { hash: "#slot=test" }, URLSearchParams,
    navigator: { getGamepads: () => [pad] }, HTMLSelectElement: class {} });
  const input = win.PreyInput;
  suspend({ detail: true });
  assert.equal(input.paused(), true); assert.equal(doc.body.inert, true);
  suspend({ detail: false });
  assert.equal(input.paused(), false); assert.equal(doc.body.inert, false);
  assert.equal(input.menuKeys({ code: "Tab", preventDefault() { throw Error("focus trapped"); } }), true);
  // Holding accept when entering from the host must not start the wrong campaign.
  pad.buttons[0].pressed = true;
  input.handlePad();
  assert.equal(start, null);
  const tap = i => { pad.buttons[i].pressed = true; input.handlePad(); pad.buttons[i].pressed = false; input.handlePad(); };
  pad.buttons[0].pressed = false; input.handlePad();
  tap(13); tap(13); tap(0);
  assert.equal(start, "feral");
  tap(8); assert.equal(exit, true);
});
