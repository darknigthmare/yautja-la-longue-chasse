/** Actual component bodies/effects with deterministic hook, timer and speech ports.
 * This verifies transient ownership and cleanup, not browser pixels or hydration. */
import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";

const compiled = await build({ stdin: { contents: [
  'export {default as Clock} from "./app/game/EarthExtractionClock";',
  'export {default as News} from "./app/game/EarthHumanNewsV211";',
  'export {createEarthFieldJournal,EARTH_FIELD_ROUTES} from "./app/game/systems/earthFieldJournal";',
  'export {createEarthFieldView} from "./app/game/systems/earthFieldContracts";',
  'export {interceptedEarthNews} from "./app/game/systems/earthNewsV211";',
].join("\n"), loader: "ts", resolveDir: process.cwd() },
  bundle: true, write: false, format: "cjs", platform: "node", jsx: "automatic",
  external: ["react", "react/jsx-runtime"], loader: { ".module.css": "empty" }, logLevel: "warning" });
const packageRequire = createRequire(import.meta.url);

function fixture({ speechAvailable = true } = {}) {
  const slots = [], effects = [], timers = new Map(), visibility = new Set(), spoken = [];
  let cursor = 0, pending = [], effectRunning = false, now = 0, timerId = 0, cancels = 0, failSpeech = false;
  const same = (a, b) => a && b && a.length === b.length && a.every((value, i) => Object.is(value, b[i]));
  const react = {
    useState(initial) {
      const n = cursor++;
      if (!(n in slots)) slots[n] = typeof initial === "function" ? initial() : initial;
      return [slots[n], value => {
        assert.equal(effectRunning, false, "Effects must subscribe or clean up without synchronously resetting React state");
        slots[n] = typeof value === "function" ? value(slots[n]) : value;
      }];
    },
    useRef(initial) { const n = cursor++; return slots[n] ??= { current: initial }; },
    useEffect(fn, deps) { const n = cursor++; if (!effects[n] || !same(effects[n].deps, deps)) pending.push({ n, fn, deps }); },
    useSyncExternalStore(_subscribe, snapshot) { cursor++; return snapshot(); },
  };
  const element = (type, props) => ({ type, props: props ?? {} });
  const document = { hidden: false,
    addEventListener(name, fn) { if (name === "visibilitychange") visibility.add(fn); },
    removeEventListener(name, fn) { if (name === "visibilitychange") visibility.delete(fn); } };
  const speech = { cancel() { cancels++; }, speak(utterance) { if (failSpeech) throw Error("Unavailable native voice"); spoken.push(utterance); } };
  const window = {
    setInterval(fn) { const id = ++timerId; timers.set(id, fn); return id; },
    clearInterval(id) { timers.delete(id); },
    ...(speechAvailable ? { speechSynthesis: speech } : {}),
  };
  const mod = { exports: {} };
  runInNewContext(compiled.outputFiles[0].text, {
    module: mod, exports: mod.exports,
    require: name => name === "react" ? react : name === "react/jsx-runtime"
      ? { jsx: element, jsxs: element, Fragment: "fragment" } : packageRequire(name),
    window, document, performance: { now: () => now },
    SpeechSynthesisUtterance: speechAvailable ? function Utterance(text) { this.text = text; } : undefined,
    TextEncoder, TextDecoder, structuredClone,
  });
  function flush() {
    const work = pending; pending = []; effectRunning = true;
    try {
      for (const { n, fn, deps } of work) {
        effects[n]?.cleanup?.();
        effects[n] = { deps, cleanup: fn() };
      }
    } finally { effectRunning = false; }
  }
  return {
    api: mod.exports, timers, visibility, document, spoken,
    get cancels() { return cancels; }, failSpeech(value) { failSpeech = value; },
    render(component, props, commit = true) { cursor = 0; pending = []; const tree = component(props); if (commit) flush(); return tree; },
    flush, elapse(ms) { now += ms; }, tick(ms) { now += ms; for (const fn of [...timers.values()]) fn(); },
    unmount() { effectRunning = true; try { for (const effect of effects) effect?.cleanup?.(); } finally { effectRunning = false; } },
  };
}
function nodes(node) {
  if (!node || typeof node !== "object") return [];
  if (Array.isArray(node)) return node.flatMap(nodes);
  return [node, ...nodes(node.props?.children)];
}
function text(node) {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node !== "object") return String(node);
  if (Array.isArray(node)) return node.map(text).join("");
  return text(node.props?.children);
}
const button = (tree, label) => nodes(tree).find(node => node.type === "button" && text(node).includes(label));
const displayedTime = tree => text(nodes(tree).find(node => node.type === "time"));

test("extraction clock discards old transient frames immediately and stale timer callbacks cannot issue orders", () => {
  const f = fixture(), orders = [], onOrder = order => { orders.push(order.kind); return true; };
  const props = { zone: "bank", seconds: 0, blocked: false, atPickup: false, onOrder };
  let tree = f.render(f.api.Clock, props);
  assert.equal(displayedTime(tree), "30:00");
  f.tick(1100); tree = f.render(f.api.Clock, props);
  assert.equal(displayedTime(tree), "29:59");
  const oldTimer = [...f.timers.values()][0];
  const next = { ...props, seconds: 15 };
  tree = f.render(f.api.Clock, next, false);
  assert.equal(displayedTime(tree), "29:45", "New source seconds must not inherit the previous interval offset before effects");
  f.flush(); f.elapse(30000); oldTimer();
  assert.equal(orders.length, 0, "A removed interval cannot submit a stale window-tick");
  f.tick(1000); assert.deepEqual(orders, ["window-tick"]);
  f.tick(5000); tree = f.render(f.api.Clock, next); assert.equal(displayedTime(tree), "29:40");
  tree = f.render(f.api.Clock, { ...next, blocked: true }, false);
  assert.equal(displayedTime(tree), "29:45"); f.flush();
  assert.equal(f.timers.size, 0);
  tree = f.render(f.api.Clock, next);
  assert.equal(displayedTime(tree), "29:45", "blocked false → true → false must not revive the five-second frame");
  tree = f.render(f.api.Clock, { ...props, zone: "papyrus" });
  assert.equal(displayedTime(tree), "20:00");
  f.document.hidden = true; f.tick(60000);
  assert.equal(orders.length, 1, "Hidden time cannot advance the expedition");
  f.document.hidden = false; for (const listener of f.visibility) listener();
  f.tick(1000); tree = f.render(f.api.Clock, { ...props, zone: "papyrus" });
  assert.equal(displayedTime(tree), "19:59");
  const last = [...f.timers.values()][0]; f.unmount(); f.elapse(60000); last();
  assert.equal(orders.length, 1); assert.equal(f.timers.size, 0); assert.equal(f.visibility.size, 0);
});

function newsProps(api, era = "E1") {
  assert.ok(Array.isArray(api.EARTH_FIELD_ROUTES) && api.EARTH_FIELD_ROUTES.length >= 3, "Use the canonical field journal routes");
  const journal = api.createEarthFieldJournal();
  // Canonical contracts/views seed already-debriefed reports for the speech UI.
  // This fixture does not claim that a field hunt was played here.
  for (const [i, route] of api.EARTH_FIELD_ROUTES.slice(0, 3).entries()) {
    journal.archives[route.id] = { ...api.createEarthFieldView(route), stage: "archived", exitIndice: i ? 82 : 19 };
  }
  const bulletins = api.interceptedEarthNews(journal, era);
  assert.ok(bulletins.length > 0, "The fixture must expose real delayed bulletin data");
  assert.ok(bulletins.every(item => typeof item.text === "string" && item.text.length > 0), "Every displayed bulletin uses its authored edition");
  return { journal, era };
}
test("a previous news item cannot cancel or update a newly owned utterance, including delayed cleanup", () => {
  const f = fixture(), props = newsProps(f.api);
  let tree = f.render(f.api.News, props);
  const listen = button(tree, "Écouter la transcription"); assert.ok(listen);
  listen.props.onClick(); const old = f.spoken[0];
  tree = f.render(f.api.News, props); assert.ok(button(tree, "Arrêter la lecture"));
  const next = { ...props, era: "E3" };
  tree = f.render(f.api.News, next, false);
  assert.ok(button(tree, "Écouter la transcription"), "A new edition must not show the old edition's speaking state");
  button(tree, "Écouter la transcription").props.onClick();
  const current = f.spoken[1]; assert.ok(current); assert.equal(f.cancels, 1);
  f.flush(); assert.equal(f.cancels, 1, "Old passive cleanup must not cancel the new edition's voice");
  old.onerror(); old.onend();
  tree = f.render(f.api.News, next);
  assert.ok(button(tree, "Arrêter la lecture")); assert.equal(text(tree).includes("indisponible sur cet appareil"), false);
  current.onerror(); tree = f.render(f.api.News, next);
  assert.ok(text(tree).includes("La voix de lecture est indisponible sur cet appareil."));
  nodes(tree).find(node => node.type === "details").props.onToggle({ currentTarget: { open: false } });
  tree = f.render(f.api.News, next); assert.equal(text(tree).includes("indisponible sur cet appareil"), false);
  f.failSpeech(true); button(tree, "Écouter la transcription").props.onClick();
  tree = f.render(f.api.News, next); assert.ok(text(tree).includes("indisponible sur cet appareil"));
  f.unmount();
});
test("news A → B → A does not revive cancelled speech or an old voice error", () => {
  const f = fixture(), a = newsProps(f.api), b = { ...a, era: "E3" };
  let tree = f.render(f.api.News, a);
  button(tree, "Écouter la transcription").props.onClick();
  tree = f.render(f.api.News, a); assert.ok(button(tree, "Arrêter la lecture"));
  const old = f.spoken[0];
  f.render(f.api.News, b);
  tree = f.render(f.api.News, a);
  assert.ok(button(tree, "Écouter la transcription"), "Returning to the first era must not display a cancelled utterance as speaking");
  old.onerror(); tree = f.render(f.api.News, a);
  assert.equal(text(tree).includes("indisponible sur cet appareil"), false);
  button(tree, "Écouter la transcription").props.onClick();
  f.spoken[1].onerror(); tree = f.render(f.api.News, a);
  assert.ok(text(tree).includes("indisponible sur cet appareil"));
  f.render(f.api.News, b); tree = f.render(f.api.News, a);
  assert.equal(text(tree).includes("indisponible sur cet appareil"), false);
  f.unmount();
});
test("unsupported speech capability keeps transcripts readable without exposing an unavailable voice action", () => {
  const f = fixture({ speechAvailable: false }), props = newsProps(f.api);
  const tree = f.render(f.api.News, props);
  assert.equal(button(tree, "Écouter la transcription"), undefined);
  assert.ok(text(tree).includes("Nouvelles humaines")); f.unmount();
});
