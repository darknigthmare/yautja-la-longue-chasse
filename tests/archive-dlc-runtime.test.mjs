import assert from "node:assert/strict";
import test from "node:test";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { adaptArchiveSource, buildArchiveDlcFiles, installArchiveDlcBridge } from "../scripts/prepare-archive-dlc-runtime.mjs";

function store() {
  const entries = new Map();
  return {
    entries, get length() { return entries.size; }, key: i => [...entries.keys()][i] ?? null,
    getItem: key => entries.get(key) ?? null,
    setItem(key, value) { entries.set(key, String(value)); }, removeItem(key) { entries.delete(key); },
  };
}
function environment(owner = "hunter-one", area = store()) {
  let time = 1000, frameId = 0;
  const nativeFrames = new Map(), listeners = new Map(), docListeners = new Map(), messages = [];
  class BrowserEvent {
    constructor(type, data = {}) { this.type = type; Object.assign(this, data); }
    preventDefault() { this.defaultPrevented = true; }
    stopImmediatePropagation() { this.stopped = true; }
  }
  const dispatch = (collection, event, capture) => {
    for (const entry of collection.get(event.type) ?? []) {
      if (capture !== undefined && entry.capture !== capture) continue;
      entry.listener(event); if (event.stopped) break;
    }
  };
  const add = (collection, type, listener, options) => collection.set(type, [...collection.get(type) ?? [], {
    listener, capture: options === true || options?.capture === true,
  }]);
  const document = {
    hidden: false, body: { inert: false }, documentElement: { dataset: {} },
    addEventListener: (type, listener, options) => add(docListeners, type, listener, options),
    dispatchEvent(event) {
      event.target = document;
      dispatch(listeners, event, true);
      if (!event.stopped) dispatch(docListeners, event, true);
      if (!event.stopped) dispatch(docListeners, event, false);
      if (event.bubbles && !event.stopped) dispatch(listeners, event, false);
      return !event.defaultPrevented;
    },
    querySelector: () => ({}),
  };
  const window = {
    localStorage: area, sessionStorage: store(), parent: { postMessage: value => messages.push(value) },
    requestAnimationFrame(callback) { const id = ++frameId; nativeFrames.set(id, callback); return id; },
    addEventListener: (type, listener, options) => add(listeners, type, listener, options),
    dispatchEvent: event => dispatch(listeners, event),
  };
  runInNewContext(`(${installArchiveDlcBridge.toString()})({id:'test-pack',version:'1.0.0'});`, {
    window, document, URLSearchParams, location: { search: "?owner=" + encodeURIComponent(owner), origin: "https://game.test" },
    performance: { now: () => time }, Event: BrowserEvent, KeyboardEvent: BrowserEvent, console,
  });
  const api = window.YautjaArchiveHost;
  return {
    api, window, document, messages, area,
    pressKey(code, key) { document.dispatchEvent(new BrowserEvent("keydown", { code, key, bubbles: true })); },
    advance(ms) {
      time += ms;
      const callbacks = [...nativeFrames.values()]; nativeFrames.clear();
      for (const callback of callbacks) callback(time);
    },
    hidden(value) { document.hidden = value; dispatch(docListeners, new BrowserEvent("visibilitychange")); },
  };
}

test("each hunter's legacy migration, writes and clear stay inside that hunter's DLC namespace", () => {
  const shared = store(), first = environment("hunter-one", shared), second = environment("hunter-two", shared);
  shared.setItem("old-game-key", "unassigned-standalone-save");
  assert.equal(first.api.storage.getItem("old-game-key"), null);
  first.api.storage.setItem("old-game-key", "first"); second.api.storage.setItem("old-game-key", "second");
  assert.equal(first.api.storage.getItem("old-game-key"), "first");
  assert.equal(second.api.storage.getItem("old-game-key"), "second");
  first.api.storage.clear();
  assert.equal(first.api.storage.length, 0);
  assert.equal(second.api.storage.getItem("old-game-key"), "second");
  assert.equal(shared.getItem("old-game-key"), "unassigned-standalone-save");
});

test("host pause and hidden tabs freeze animation time, delayed actions and interval time without a resume jump", () => {
  const scene = environment(), { api } = scene, callbacks = [];
  api.finishBoot();
  const start = api.now(), date = api.dateNow();
  api.setTimeout(() => callbacks.push("timeout"), 100);
  const interval = api.setInterval(() => callbacks.push("interval"), 200);
  api.requestFrame(time => callbacks.push(time - start));
  scene.advance(40);
  assert.deepEqual(callbacks, [40]);
  api.setPaused(true); scene.advance(30000);
  assert.equal(api.now() - start, 40); assert.equal(api.dateNow() - date, 40);
  assert.equal(scene.document.body.inert, true);
  api.setPaused(false); scene.advance(59);
  assert.deepEqual(callbacks, [40]);
  scene.advance(1); assert.deepEqual(callbacks, [40, "timeout"]);
  scene.hidden(true); scene.advance(10000); scene.hidden(false); scene.advance(100);
  assert.deepEqual(callbacks, [40, "timeout", "interval"]);
  api.clearInterval(interval); scene.advance(1000);
  assert.deepEqual(callbacks, [40, "timeout", "interval"]);
});

test("pause and hidden tabs release held keys once for both document and window listeners before freezing input", () => {
  for (const reason of ["host", "hidden"]) {
    const scene = environment(), documentKeys = new Set(), windowKeys = new Set(), released = [];
    scene.api.finishBoot();
    for (const [target, down] of [[scene.document, documentKeys], [scene.window, windowKeys]]) {
      target.addEventListener("keydown", event => down.add(event.code));
      target.addEventListener("keyup", event => { down.delete(event.code); released.push([target === scene.document ? "document" : "window", event.code, event.key]); });
    }
    scene.pressKey("ArrowRight", "ArrowRight"); scene.pressKey("KeyD", "d");
    assert.deepEqual([...documentKeys], ["ArrowRight", "KeyD"]);
    assert.deepEqual([...windowKeys], ["ArrowRight", "KeyD"]);
    if (reason === "host") scene.api.setPaused(true); else scene.hidden(true);
    assert.equal(documentKeys.size, 0, reason + ": document keyup listener releases movement");
    assert.equal(windowKeys.size, 0, reason + ": window keyup listener still receives the event");
    assert.deepEqual(released, [["document", "ArrowRight", "ArrowRight"], ["window", "ArrowRight", "ArrowRight"], ["document", "KeyD", "d"], ["window", "KeyD", "d"]]);
    scene.pressKey("ArrowRight", "ArrowRight");
    assert.equal(documentKeys.size, 0, "input remains blocked while paused");
    if (reason === "host") scene.api.setPaused(false); else scene.hidden(false);
    assert.equal(documentKeys.size, 0, "resume does not restore a held direction");
    scene.pressKey("ArrowRight", "ArrowRight");
    assert.equal(documentKeys.has("ArrowRight"), true, "a fresh press can move again");
  }
});

test("frame cancellation applies within a frame and a paused frame is retained for resume", () => {
  const scene = environment(), { api } = scene, called = [];
  let second;
  api.requestFrame(() => { called.push("first"); api.cancelFrame(second); api.setPaused(true); });
  second = api.requestFrame(() => called.push("cancelled"));
  api.requestFrame(() => called.push("retained"));
  scene.advance(16); assert.deepEqual(called, ["first"]);
  api.setPaused(false); scene.advance(16); assert.deepEqual(called, ["first", "retained"]);
});

test("missing owners and failed persistence cannot advertise a ready or running game", () => {
  const blocked = environment(""); blocked.api.finishBoot();
  let advanced = false;
  blocked.api.requestFrame(() => { advanced = true; }); blocked.advance(1000);
  assert.equal(blocked.api.ready, false); assert.equal(advanced, false);
  assert.throws(() => blocked.api.storage.getItem("save"));
  const scene = environment(); scene.api.finishBoot(); assert.equal(scene.api.ready, true);
  scene.area.setItem = () => { throw new Error("quota"); };
  assert.throws(() => scene.api.storage.setItem("save", "value"), /quota/);
  assert.equal(scene.api.ready, false); assert.equal(scene.api.paused, true);
  assert.equal(scene.messages.at(-1).type, "yautja:archive-dlc:error");
});

test("return messages identify the pack and hunter and runtime errors stop further callbacks", () => {
  const scene = environment("owner"), { api } = scene;
  api.finishBoot(); api.returnToMausoleum();
  assert.equal(scene.messages[0].type, "yautja:archive-dlc:return");
  assert.equal(scene.messages[0].id, "test-pack"); assert.equal(scene.messages[0].owner, "owner");
  scene.window.dispatchEvent({ type: "error", message: "missing game function" });
  assert.equal(api.ready, false); assert.equal(api.paused, true);
});

test("all seven latest source players prepare with local scripts, no inline handlers and matching receipts", async () => {
  const packs = JSON.parse(await readFile(new URL("../app/game/data/archiveDlcCatalogue.json", import.meta.url), "utf8"));
  assert.equal(packs.length, 7);
  for (const pack of packs) {
    const files = await buildArchiveDlcFiles(pack);
    const html = files.get("index.html"), descriptor = JSON.parse(files.get("installed.json"));
    assert.equal(descriptor.fileCount, files.size - 1);
    assert.equal(descriptor.version, pack.version);
    assert.match(html, /src="archive-host.js"/);
    assert.doesNotMatch(html, /\son[a-z]+\s*=["']/i);
    for (const file of descriptor.files) {
      assert.equal(createHash("sha256").update(files.get(file.path)).digest("hex"), file.sha256, pack.id + "/" + file.path);
    }
  }
});

test("preparation rejects unsupported event code, path traversal and symlink resources", async () => {
  assert.throws(() => adaptArchiveSource('<button onclick="unknown()">', { id: "test", delegatedActions: true }), /unrecognized/);
  const root = await mkdtemp(join(tmpdir(), "yautja-archive-test-"));
  try {
    await mkdir(join(root, "source"));
    await writeFile(join(root, "source/index.html"), '<html><head></head><body><canvas></canvas><script>window.ok=true;</script></body></html>');
    const pack = { id: "test", version: "1", sourceRoot: "source", entry: "index.html", include: [] };
    await assert.rejects(() => buildArchiveDlcFiles({ ...pack, entry: "../../escape.html" }, root), /escapes/);
    await writeFile(join(root, "outside.js"), "window.ok=true;");
    await symlink(join(root, "outside.js"), join(root, "source/linked.js"));
    await assert.rejects(() => buildArchiveDlcFiles({ ...pack, include: ["linked.js"] }, root), /symlink/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
