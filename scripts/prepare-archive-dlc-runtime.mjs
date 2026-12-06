/** Prepare only the latest recovered players. Source archives remain byte-identical. */
import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import { dirname, extname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import { adaptFilmVisuals } from "./lib/archive-film-visuals-20261204.mjs";
import { adaptAvpFilmVisuals } from "./lib/avp-film-visuals-20261204.mjs";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const CATALOGUE_PATH = "app/game/data/archiveDlcCatalogue.json";
const RUNTIME_EXTENSIONS = new Set([".js", ".css", ".json", ".svg", ".png", ".webp", ".jpg", ".jpeg", ".gif", ".ogg", ".wav", ".mp3", ".mp4", ".woff", ".woff2"]);
const ART_EXTENSIONS = new Set([".svg", ".png", ".webp", ".jpg", ".jpeg", ".gif"]);
const sha256 = value => createHash("sha256").update(value).digest("hex");

/** Serialized into each player's own document; never changes the host window's APIs. */
export function installArchiveDlcBridge(config) {
  "use strict";
  const nativeNow = performance.now.bind(performance);
  const nativeFrame = window.requestAnimationFrame.bind(window);
  const epochStart = Date.now(), clockStart = nativeNow();
  const owner = new URLSearchParams(location.search).get("owner") || "";
  const validOwner = owner.trim().length > 0 && owner.length <= 128;
  const prefix = "yautja.archive-dlc." + config.id + ":" + encodeURIComponent(owner) + ":";
  const frames = new Map(), timers = new Map(), keys = new Map();
  let sequence = 0, pendingFrame = false, failed = !validOwner, booted = false;
  let failureReason = validOwner ? null : "missing-owner";
  let hostPaused = false, hidden = !!document.hidden, frozen = failed || hidden;
  let frozenAt = frozen ? nativeNow() : 0, omitted = 0, pointerTarget = null;
  const now = () => (frozen ? frozenAt : nativeNow()) - omitted;
  const post = type => {
    if (window.parent === window) return;
    window.parent.postMessage({ type, id: config.id, owner }, location.origin === "null" ? "*" : location.origin);
  };
  function syncDocument() {
    if (document.body) document.body.inert = frozen;
    document.documentElement.dataset.archiveState = failed ? "error" : booted ? "ready" : "loading";
    document.documentElement.dataset.archivePaused = frozen ? "true" : "false";
  }
  function releaseInput() {
    // Document listeners (Hopper) and window listeners both receive the release.
    for (const [code, key] of keys) document.dispatchEvent(new KeyboardEvent("keyup", { code, key, bubbles: true }));
    keys.clear();
    if (pointerTarget?.isConnected && typeof PointerEvent === "function") {
      pointerTarget.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true }));
    }
    pointerTarget = null;
    window.dispatchEvent(new Event("blur"));
  }
  function syncPause() {
    const next = failed || hostPaused || hidden;
    if (next !== frozen) {
      if (next) { releaseInput(); frozenAt = nativeNow(); }
      else omitted += nativeNow() - frozenAt;
      frozen = next;
    }
    syncDocument();
  }
  function fail(reason = "runtime-error") {
    failed = true;
    failureReason = String(reason?.message ?? reason?.reason ?? reason);
    syncPause();
    post("yautja:archive-dlc:error");
  }
  function schedule() {
    if (!pendingFrame && !failed && (frames.size || timers.size)) {
      pendingFrame = true;
      nativeFrame(tick);
    }
  }
  function tick() {
    pendingFrame = false;
    if (!frozen) {
      const time = now(), batch = [...frames];
      // Callbacks scheduled inside this frame belong to the next frame; cancellation still applies to this batch.
      for (const [id, callback] of batch) {
        if (frozen) break;
        if (!frames.has(id)) continue;
        frames.delete(id);
        try { callback(time); } catch (error) { fail(error); console.error(error); }
      }
      for (const [id, timer] of [...timers]) {
        if (frozen) break;
        if (!timers.has(id) || timer.at > time) continue;
        if (timer.repeat === null) timers.delete(id);
        else timer.at = time + timer.repeat;
        try { timer.callback(...timer.args); } catch (error) { fail(error); console.error(error); }
      }
    }
    schedule();
  }
  function timer(callback, delay, args, repeat) {
    if (typeof callback !== "function") throw new TypeError("DLC timers require a function");
    const duration = Math.max(0, Math.min(Number(delay) || 0, 2147483647)), id = ++sequence;
    timers.set(id, { callback, at: now() + duration, args, repeat: repeat ? Math.max(1, duration) : null });
    schedule();
    return id;
  }
  function storage(kind) {
    const access = (method, ...args) => {
      if (!validOwner || failed) throw new Error("DLC save slot unavailable");
      try { return window[kind][method](...args); }
      catch (error) { fail(error); throw error; }
    };
    const ownKeys = () => {
      if (!validOwner || failed) throw new Error("DLC save slot unavailable");
      try {
        const area = window[kind], values = [];
        for (let i = 0; i < area.length; i++) {
          const value = area.key(i);
          if (value?.startsWith(prefix)) values.push(value.slice(prefix.length));
        }
        return values;
      } catch (error) { fail(error); throw error; }
    };
    return Object.freeze({
      getItem: key => access("getItem", prefix + String(key)),
      setItem: (key, value) => access("setItem", prefix + String(key), String(value)),
      removeItem: key => access("removeItem", prefix + String(key)),
      clear: () => { for (const key of ownKeys()) access("removeItem", prefix + key); },
      key: index => ownKeys()[index] ?? null,
      get length() { return ownKeys().length; },
    });
  }
  const host = Object.freeze({
    id: config.id, owner, version: config.version,
    get ready() { return validOwner && booted && !failed; },
    get paused() { return frozen; },
    get errorReason() { return failureReason; },
    storage: storage("localStorage"), session: storage("sessionStorage"),
    now, dateNow: () => epochStart + now() - clockStart,
    requestFrame(callback) {
      if (typeof callback !== "function") throw new TypeError("DLC frame requires a function");
      const id = ++sequence; frames.set(id, callback); schedule(); return id;
    },
    cancelFrame(id) { frames.delete(id); },
    setTimeout: (callback, delay, ...args) => timer(callback, delay, args, false),
    setInterval: (callback, delay, ...args) => timer(callback, delay, args, true),
    clearTimeout(id) { timers.delete(id); },
    clearInterval(id) { timers.delete(id); },
    setPaused(value) { hostPaused = value === true; syncPause(); },
    finishBoot() {
      if (!validOwner || !document.querySelector("canvas")) { fail(validOwner ? "missing-canvas" : "missing-owner"); return; }
      booted = true; syncDocument();
    },
    returnToMausoleum() { if (validOwner) post("yautja:archive-dlc:return"); },
  });
  window.YautjaArchiveHost = host;
  window.addEventListener("error", event => { if (event.message) fail(event.message); });
  window.addEventListener("unhandledrejection", fail);
  document.addEventListener("visibilitychange", () => { hidden = !!document.hidden; syncPause(); });
  document.addEventListener("DOMContentLoaded", () => {
    syncDocument();
    if (!validOwner) {
      document.body.inert = false;
      document.body.replaceChildren(Object.assign(document.createElement("p"), {
        textContent: "Ouvre cette chronique depuis le Mausolée pour utiliser la sauvegarde de ton chasseur.",
      }));
    }
  });
  for (const type of ["keydown", "keyup", "pointerdown", "pointerup", "pointercancel", "click", "touchstart"]) {
    window.addEventListener(type, event => {
      if (event.type === "keydown" && event.altKey && event.code === "Escape") {
        event.preventDefault(); event.stopImmediatePropagation(); host.returnToMausoleum(); return;
      }
      if (frozen) { event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (event.type === "keydown") keys.set(event.code, event.key);
      if (event.type === "keyup") keys.delete(event.code);
      if (event.type === "pointerdown") pointerTarget = event.target;
      if (event.type === "pointerup" || event.type === "pointercancel") pointerTarget = null;
    }, { capture: true, passive: false });
  }
  if (config.delegatedActions) {
    const actions = {
      "start-human": () => window.startCampaign("human"),
      "start-predator": () => window.startCampaign("predator"),
      begin: () => window.beginChapter(), next: () => window.nextChapter(),
      menu: () => window.menu(), codex: () => window.openCodex(),
    };
    document.addEventListener("click", event => {
      const control = event.target?.closest?.("[data-archive-action]");
      if (!frozen && control && Object.hasOwn(actions, control.dataset.archiveAction)) actions[control.dataset.archiveAction]();
    });
    document.addEventListener("keydown", event => {
      const control = event.target?.closest?.(".choice[data-archive-action]");
      if (!frozen && control && (event.code === "Enter" || event.code === "Space")) { event.preventDefault(); control.click(); }
    });
  }
  syncDocument();
}

const ACTIONS = new Map([
  ["startCampaign('human')", "start-human"], ["startCampaign('predator')", "start-predator"],
  ["beginChapter()", "begin"], ["nextChapter()", "next"], ["menu()", "menu"], ["openCodex()", "codex"],
]);

export function adaptArchiveSource(source, pack) {
  let code = adaptFilmVisuals(source, pack.id);
  if (pack.id === "avp-2004-predator") code = adaptAvpFilmVisuals(code);
  if (pack.id === "killer-of-killers" && code.includes("new ResizeObserver(resize).observe(canvas)")) {
    // The recovered player resized its observed canvas synchronously and caused a ResizeObserver loop.
    const originalResize = 'function resize(){const r=canvas.getBoundingClientRect();canvas.width=Math.max(1,Math.floor(r.width*DPR));canvas.height=Math.max(1,Math.floor(r.height*DPR))}new ResizeObserver(resize).observe(canvas);';
    if (!code.includes(originalResize)) throw new Error("Killer of Killers resize source changed");
    code = code.replace(originalResize, 'function resize(){const r=canvas.getBoundingClientRect(),width=Math.max(1,Math.floor(r.width*DPR)),height=Math.max(1,Math.floor(r.height*DPR));if(canvas.width!==width)canvas.width=width;if(canvas.height!==height)canvas.height=height}let archiveResizeQueued=false;new ResizeObserver(()=>{if(archiveResizeQueued)return;archiveResizeQueued=true;requestAnimationFrame(()=>{archiveResizeQueued=false;resize()})}).observe(canvas);');
  }
  if (pack.delegatedActions) {
    code = code.replace(/\bonclick="([^"]*)"/g, (original, action) => {
      const id = ACTIONS.get(action);
      if (!id) throw new Error(`${pack.id}: unrecognized inline action ${action}`);
      return `data-archive-action="${id}"`;
    });
  }
  const api = "window.YautjaArchiveHost";
  code = code.replace(/\b(?:window\.)?localStorage\./g, `${api}.storage.`)
    .replace(/\b(?:window\.)?sessionStorage\./g, `${api}.session.`)
    .replace(/\bperformance\.now\s*\(/g, `${api}.now(`);
  for (const [sourceName, targetName] of [["requestAnimationFrame", "requestFrame"], ["cancelAnimationFrame", "cancelFrame"],
    ["setTimeout", "setTimeout"], ["clearTimeout", "clearTimeout"], ["setInterval", "setInterval"], ["clearInterval", "clearInterval"]]) {
    code = code.replace(new RegExp(`(?<![\\w$.])(?:window\\.)?${sourceName}\\s*\\(`, "g"), `${api}.${targetName}(`);
  }
  if (pack.virtualDateNow) code = code.replace(/\bDate\.now\s*\(/g, `${api}.dateNow(`);
  if (/\son[a-z]+\s*=["']|\beval\s*\(|\bnew\s+Function\s*\(/i.test(code)) throw new Error(`${pack.id}: unsupported inline execution`);
  return code;
}

function safeChild(root, path) {
  if (typeof path !== "string" || !path || isAbsolute(path) || path.includes("\\")) throw new Error("Invalid runtime path");
  const target = resolve(root, path), displacement = relative(root, target);
  if (displacement === ".." || displacement.startsWith(".." + sep)) throw new Error("Runtime path escapes source");
  return target;
}

export async function buildArchiveDlcFiles(pack, root = ROOT) {
  if (!/^[a-z0-9-]+$/.test(pack.id) || !pack.version || !Array.isArray(pack.include)) throw new Error("Invalid runtime catalogue");
  const sourceRoot = safeChild(root, pack.sourceRoot), files = new Map();
  const sourceEntry = safeChild(sourceRoot, pack.entry);
  if (!(await lstat(sourceEntry)).isFile() || (await lstat(sourceEntry)).isSymbolicLink()) throw new Error("Invalid player entry");
  const original = await readFile(sourceEntry);
  let html = original.toString("utf8");
  if (!/<canvas\b/i.test(html) || !/<head\b/i.test(html) || !/<\/body>/i.test(html)) throw new Error(`${pack.id}: no standalone game document`);
  async function collect(path, fromRoot = sourceRoot, artOnly = false) {
    const absolute = safeChild(fromRoot, path), info = await lstat(absolute);
    if (info.isSymbolicLink()) throw new Error(`${pack.id}: symlink in runtime`);
    if (info.isDirectory()) {
      for (const entry of (await readdir(absolute)).sort()) await collect(path + "/" + entry, fromRoot, artOnly);
    } else if (info.isFile() && RUNTIME_EXTENSIONS.has(extname(path))) {
      if (artOnly && !ART_EXTENSIONS.has(extname(path))) throw new Error(`${pack.id}: recovered overlay must contain only images`);
      if (files.has(path)) throw new Error(`${pack.id}: recovered overlay cannot replace a latest runtime file: ${path}`);
      const content = await readFile(absolute);
      const prepared = extname(path) === ".js" ? adaptArchiveSource(content.toString("utf8"), pack) : content;
      if (extname(path) === ".js") new Script(prepared, { filename: path });
      files.set(path, prepared);
    } else throw new Error(`${pack.id}: non-runtime file ${path}`);
  }
  for (const path of pack.include) await collect(path);
  if (pack.assetOverlays !== undefined && !Array.isArray(pack.assetOverlays)) throw new Error("Invalid asset overlays");
  for (const overlay of pack.assetOverlays ?? []) {
    const overlayRoot = safeChild(root, overlay.sourceRoot), info = await lstat(overlayRoot);
    if (info.isSymbolicLink() || !info.isDirectory() || !Array.isArray(overlay.include)) throw new Error("Invalid asset overlay source");
    for (const path of overlay.include) await collect(path, overlayRoot, true);
  }
  // Folder players declare their local images instead of inflating inline scripts with base64.
  // Read only the files named by the build receipt, and preserve their exact encoded bytes.
  const runtimeMarkers = [...html.matchAll(/<meta\s+name=["']yautja-runtime-manifest["']\s+content=["']([^"']+)["']\s*\/?>/gi)];
  if (runtimeMarkers.length > 1) throw new Error(`${pack.id}: duplicate runtime manifest`);
  if (runtimeMarkers.length) {
    const manifestPath = runtimeMarkers[0][1];
    if (manifestPath !== "ASSET_BUILD.json") throw new Error(`${pack.id}: unsupported runtime manifest path`);
    const manifestFile = safeChild(sourceRoot, manifestPath), manifestInfo = await lstat(manifestFile);
    if (!manifestInfo.isFile() || manifestInfo.isSymbolicLink()) throw new Error(`${pack.id}: invalid runtime manifest file`);
    const manifestBytes = await readFile(manifestFile), build = JSON.parse(manifestBytes.toString("utf8"));
    if (build.schema !== "yautja-local-image-runtime/1" || build.delivery !== "relative-images" || build.entry !== pack.entry
      || !Array.isArray(build.files) || !build.files.length) throw new Error(`${pack.id}: invalid local image build receipt`);
    const entries = new Map();
    for (const item of build.files) {
      if (!item || typeof item.path !== "string" || entries.has(item.path) || !Number.isSafeInteger(item.bytes) || item.bytes < 1
        || !/^[a-f0-9]{64}$/.test(item.sha256 ?? "")) throw new Error(`${pack.id}: invalid or duplicate runtime file receipt`);
      entries.set(item.path, item);
    }
    const entryReceipt = entries.get(pack.entry);
    if (!entryReceipt || entryReceipt.bytes !== original.length || entryReceipt.sha256 !== sha256(original)) throw new Error(`${pack.id}: player does not match its runtime receipt; rebuild the DLC`);
    const imageRootInfo = await lstat(safeChild(sourceRoot, "runtime-assets"));
    if (!imageRootInfo.isDirectory() || imageRootInfo.isSymbolicLink()) throw new Error(`${pack.id}: symlink or invalid runtime image directory`);
    for (const [path, receipt] of entries) {
      if (path === pack.entry) continue;
      if (!/^runtime-assets\/[a-z0-9][a-z0-9-]*\.webp$/.test(path)) throw new Error(`${pack.id}: invalid local runtime image path ${path}`);
      const absolute = safeChild(sourceRoot, path), info = await lstat(absolute);
      if (!info.isFile() || info.isSymbolicLink()) throw new Error(`${pack.id}: symlink or invalid runtime image ${path}`);
      const content = await readFile(absolute);
      if (content.length !== receipt.bytes || sha256(content) !== receipt.sha256) throw new Error(`${pack.id}: runtime image does not match its receipt: ${path}`);
      if (files.has(path) && sha256(files.get(path)) !== receipt.sha256) throw new Error(`${pack.id}: included runtime image differs from its receipt: ${path}`);
      files.set(path, content);
    }
    if (files.has(manifestPath) && sha256(files.get(manifestPath)) !== sha256(manifestBytes)) throw new Error(`${pack.id}: conflicting runtime manifest`);
    files.set(manifestPath, manifestBytes);
  }
  let inlineIndex = 0;
  html = html.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (whole, attributes, code) => {
    if (/\bsrc\s*=/i.test(attributes)) return whole;
    if (/\btype\s*=\s*["'](?!text\/javascript|application\/javascript)/i.test(attributes)) {
      throw new Error(`${pack.id}: unsupported inline script type`);
    }
    const path = `archive-inline-${++inlineIndex}.js`, prepared = adaptArchiveSource(code, pack);
    new Script(prepared, { filename: path }); files.set(path, prepared);
    return `<script${attributes} src="${path}"></script>`;
  });
  html = adaptArchiveSource(html, pack);
  html = html.replace(/<html\b/i, `<html data-yautja-archive="${pack.id}"`)
    .replace(/<head\b[^>]*>/i, match => match + '<script src="archive-host.js"></script>')
    .replace(/<\/body>/i, '<script src="archive-ready.js"></script></body>');
  files.set("archive-host.js", `(${installArchiveDlcBridge.toString()})(${JSON.stringify({ id: pack.id, version: pack.version, delegatedActions: !!pack.delegatedActions })});\n`);
  files.set("archive-ready.js", "window.YautjaArchiveHost.finishBoot();\n");
  files.set("index.html", html);
  for (const match of html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)=["']([^"']+)["']/gi)) {
    const path = match[1].replace(/^\.\//, "").split(/[?#]/)[0];
    if (!files.has(path)) throw new Error(`${pack.id}: missing or external script/style ${path}`);
  }
  if (/<script\b[^>]*>(?!\s*<\/script>)[\s\S]*?<\/script>/i.test(html)) throw new Error(`${pack.id}: script remained inline`);
  const descriptor = {
    schema: 1, id: pack.id, version: pack.version, entry: "index.html", bridge: "yautja-archive-v1",
    fileCount: files.size, sourceSha256: sha256(original),
    files: [...files].map(([path, bytes]) => ({ path, bytes: Buffer.byteLength(bytes), sha256: sha256(bytes) })),
  };
  files.set("installed.json", JSON.stringify(descriptor, null, 2) + "\n");
  return files;
}

export async function prepareArchiveDlcRuntime({ root = ROOT, outputRoot = resolve(root, "public/game/dlc"), ids, catalogue } = {}) {
  const packs = catalogue ?? JSON.parse(await readFile(resolve(root, CATALOGUE_PATH), "utf8"));
  const selected = ids?.length ? packs.filter(pack => ids.includes(pack.id)) : packs;
  if (ids?.some(id => !selected.some(pack => pack.id === id))) throw new Error("Unknown DLC requested");
  const results = [];
  for (const pack of selected) {
    // Validate before touching an installed directory. No historical installers execute.
    const files = await buildArchiveDlcFiles(pack, root);
    await mkdir(outputRoot, { recursive: true });
    const target = safeChild(outputRoot, pack.id), temporary = target + ".preparing-" + randomUUID();
    const previous = target + ".previous-" + randomUUID();
    let replaced = false;
    try {
      for (const [path, content] of files) {
        const destination = safeChild(temporary, path);
        await mkdir(dirname(destination), { recursive: true });
        await writeFile(destination, content);
      }
      try { await rename(target, previous); replaced = true; } catch (error) { if (error.code !== "ENOENT") throw error; }
      try { await rename(temporary, target); }
      catch (error) { if (replaced) await rename(previous, target); throw error; }
      if (replaced) await rm(previous, { recursive: true });
      results.push({ id: pack.id, version: pack.version, files: files.size });
    } finally { await rm(temporary, { recursive: true, force: true }); }
  }
  return results;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const ids = process.argv.slice(2);
  for (const result of await prepareArchiveDlcRuntime({ ids })) console.log(`${result.id} ${result.version} : ${result.files} fichiers de jeu préparés.`);
}
