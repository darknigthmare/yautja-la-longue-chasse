import assert from "node:assert/strict";
import test from "node:test";
import { hasPreyCampaigns, preyAdapter, preyCompleted, preySaveKey } from "../app/game/systems/preyMausoleum.ts";
import { documentPolicy, CSP, APP_ORIGIN, FRAMED_CAMPAIGN_DOCUMENTS } from "../desktop/protocol.mjs";

const ticket = { ownerCreatedAt: "2026-11-06T11:22:33.000Z", galleryId: "first", actorX: 180, chronicleId: "prey", source: "homeworld" };
const manifest = { id: "prey-1719", version: "0.6.0", entry: "index.html", saveSchema: 6 };

test("the installed descriptor identifies the modular pack, version and save schema", () => {
  assert.equal(hasPreyCampaigns(manifest), true);
  for (const bad of [null, [], { ...manifest, id: "predator" }, { ...manifest, entry: "legacy.html" },
    { ...manifest, version: "0.5.0" }, { ...manifest, saveSchema: 5 }]) assert.equal(hasPreyCampaigns(bad), false);
});

test("an adapter opens the pack with this hunter's isolated save slot", async () => {
  const adapter = preyAdapter(false);
  const result = await adapter.start(ticket);
  assert.equal(result.started, true);
  const url = new URL(result.playerUrl, "https://example.test");
  assert.equal(url.pathname, "/game/dlc/prey-1719/index.html");
  assert.equal(new URLSearchParams(url.hash.slice(1)).get("slot"), ticket.ownerCreatedAt);
  assert.notEqual(preySaveKey(ticket.ownerCreatedAt), preySaveKey("second hunter"));
  assert.equal(adapter.status, "ready");
});

test("completion requires every human and Feral chapter in this V6 slot", () => {
  const chapters = (prefix, count) => Array.from({ length: count }, (_, index) => prefix + String(index + 1).padStart(2, "0"));
  const human = chapters("H", 22), feral = chapters("F", 15);
  const save = (human, feral, version = 6) => JSON.stringify({ version, completed: { human, feral } });
  assert.equal(preyAdapter(preyCompleted(save(human, feral))).status, "completed");
  for (const bad of [null, "{", save(human, feral, 5), save(human, Array(15).fill("F01")), save(human.slice(1), feral), save(feral, human)]) {
    assert.equal(preyCompleted(bad), false);
  }
});

test("only the bundled PC game shell frames the PREY document", () => {
  const pack = APP_ORIGIN + "/game/dlc/prey-1719/index.html";
  const framePolicy = documentPolicy(APP_ORIGIN + "/").split("; ").find(rule => rule.startsWith("frame-src "));
  assert.deepEqual(framePolicy.split(" ").slice(1), FRAMED_CAMPAIGN_DOCUMENTS.map(path => APP_ORIGIN + path));
  assert.ok(FRAMED_CAMPAIGN_DOCUMENTS.includes("/game/dlc/prey-1719/index.html"));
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

test("campaign triggers recall the tomahawk and call Sarii or the Feral shield only in active play", async () => {
  const { runInNewContext } = await import("node:vm");
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../dlc/prey-2022/runtime/src/prey-input.js", import.meta.url), "utf8");
  const events = [];
  const pad = { index: 0, axes: [0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
  let pause, menu = false;
  const win = {
    addEventListener(_, handler) { pause = handler; },
    dispatchEvent(event) { events.push([event.type, event.code]); },
  };
  class KeyboardEvent {
    constructor(type, { code }) { this.type = type; this.code = code; }
  }
  const doc = { body: {}, querySelectorAll: () => menu ? [{ querySelectorAll: () => [] }] : [] };
  runInNewContext(source, { window: win, document: doc, navigator: { getGamepads: () => [pad] },
    KeyboardEvent, HTMLSelectElement: class {} });
  const poll = win.PreyInput.handlePad;
  poll();
  pad.buttons[6].pressed = true; poll(); poll();
  assert.deepEqual(events, [["keydown","KeyT"], ["keyup","KeyT"]]);
  menu = true; pad.buttons[7].pressed = true; poll();
  menu = false; poll();
  pause({ detail: true }); poll(); pause({ detail: false }); poll();
  assert.equal(events.length, 2);
  pad.buttons[7].pressed = false; poll(); pad.buttons[7].pressed = true; poll();
  assert.deepEqual(events.slice(2), [["keydown","KeyF"], ["keyup","KeyF"]]);
});
