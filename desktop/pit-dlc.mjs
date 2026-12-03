import fs from "node:fs/promises";
import { constants } from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { APP_ORIGIN, CSP, isAppUrl } from "./protocol.mjs";

const PREFIX = "/game/dlc/the-pit";
const GAME_ID = "yautja-the-pit";
const CONTENT_VERSION = "pit-dlc-v1";
const HASH = /^[0-9a-f]{64}$/;
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const MAX_MANIFEST_BYTES = 4 * 1024 * 1024;
const MAX_ASSET_BYTES = 128 * 1024 * 1024;
const MAX_PACK_BYTES = 2 * 1024 ** 3;
const MIME = {
  ".json": "application/json; charset=utf-8", ".png": "image/png", ".webp": "image/webp",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".avif": "image/avif", ".gif": "image/gif",
};
const REASONS = Object.freeze({
  missing: "Dossier du pack absent.",
  unavailable: "Le pack est inaccessible ou incomplet.",
  link: "Le pack contient un lien ou un chemin non autorisé.",
  manifest: "Le manifeste du pack est invalide ou incompatible.",
  integrity: "L’intégrité du pack ne correspond pas à cette version du jeu.",
  changed: "Le pack a changé pendant sa vérification. Relancez la détection.",
});

class PackError extends Error {
  constructor(code) { super(REASONS[code]); this.code = code; }
}

/** Campaign opponents belong to the renderer. Only optional packs enter the install scanner. */
export async function readPitDistribution(root) {
  const readJson = async file => JSON.parse(await fs.readFile(path.join(root, file), "utf8"));
  const [optional, rivals] = await Promise.all([
    readJson("app/game/systems/pitDlcCatalogue.generated.json"),
    readJson("app/game/data/pitCampaignRivals.json"),
  ]);
  const optionalIds = new Set(optional.packs.map(pack => pack.fighterId));
  if (!Array.isArray(rivals) || !rivals.length ||
      rivals.some(rival => typeof rival.id !== "string" || !ID.test(rival.id) || optionalIds.has(rival.id)) ||
      new Set(rivals.map(rival => rival.id)).size !== rivals.length) {
    throw new Error("The PIT · les rivaux de campagne doivent être distincts du catalogue des DLC.");
  }
  const campaignAssets = [];
  for (const rival of rivals) {
    const folder = "/game/the-pit/campaign-rivals/" + rival.id + "/";
    const art = rival.art;
    for (const [asset, sha256] of [[art?.src, art?.sha256], [art?.portrait, art?.portraitSha256], [art?.motion, art?.motionSha256]]) {
      if (typeof asset !== "string" || !asset.startsWith(folder) || typeof sha256 !== "string" || !HASH.test(sha256) ||
          !/^[a-z0-9_-]+\.(png|webp)$/.test(asset.slice(folder.length))) {
        throw new Error("The PIT · ressource de campagne invalide : " + rival.id);
      }
      campaignAssets.push({ path: asset.slice("/game/".length), sha256 });
    }
  }
  return { campaignAssets, optional };
}

export async function verifyPitCampaignAssets(gameRoot, assets) {
  for (const asset of assets) {
    const bytes = await fs.readFile(path.join(gameRoot, asset.path));
    if (!bytes.length || createHash("sha256").update(bytes).digest("hex") !== asset.sha256) {
      throw new Error("The PIT · empreinte de campagne invalide : " + asset.path);
    }
  }
}

export function pitDlcDirectory({ isPackaged, appPath, executablePath }) {
  return path.join(isPackaged ? path.dirname(executablePath) : appPath, "DLC", "ThePIT");
}

function safeAssetPath(value) {
  if (typeof value !== "string" || value.length > 1024 || !value.startsWith("assets/") ||
    /[\\%:#?\x00-\x1f\x7f]/.test(value)) return false;
  const parts = value.split("/");
  if (parts.some((part) => !part || part === "." || part === ".." || part.length > 255 ||
    part.startsWith(".") || /[. ]$/.test(part) || /^\s/.test(part) ||
    /[<>"|*]/.test(part) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) return false;
  return Object.hasOwn(MIME, path.posix.extname(value).toLowerCase());
}

function catalogueEntries(catalogue) {
  if (!catalogue || catalogue.schemaVersion !== 1 || catalogue.gameId !== GAME_ID ||
    catalogue.contentVersion !== CONTENT_VERSION || !Array.isArray(catalogue.packs) ||
    catalogue.packs.length === 0 || catalogue.packs.length > 256) return null;
  const result = new Map();
  const fighters = new Set();
  const arenas = new Set();
  for (const pack of catalogue.packs) {
    if (!pack || typeof pack.fighterId !== "string" || !ID.test(pack.fighterId) ||
      pack.id !== "pit-" + pack.fighterId || result.has(pack.id) || fighters.has(pack.fighterId) ||
      !HASH.test(pack.manifestSha256) || !Array.isArray(pack.stageIds) || !pack.stageIds.length ||
      pack.stageIds.length > 16 || pack.stageIds.some((id) => typeof id !== "string" ||
        !id.startsWith("arena-dlc-" + pack.fighterId + "-") || !ID.test(id) || arenas.has(id)) ||
      new Set(pack.stageIds).size !== pack.stageIds.length) return null;
    fighters.add(pack.fighterId);
    pack.stageIds.forEach((id) => arenas.add(id));
    result.set(pack.id, Object.freeze({
      id: pack.id, fighterId: pack.fighterId, manifestSha256: pack.manifestSha256,
      stageIds: Object.freeze([...pack.stageIds]),
    }));
  }
  return result;
}

function manifestEntries(manifest, known) {
  if (!manifest || manifest.schemaVersion !== 1 || manifest.gameId !== GAME_ID ||
    manifest.contentVersion !== CONTENT_VERSION || manifest.id !== known.id ||
    manifest.fighterId !== known.fighterId || !Array.isArray(manifest.stageIds) ||
    JSON.stringify(manifest.stageIds) !== JSON.stringify(known.stageIds) ||
    !Array.isArray(manifest.files) || manifest.files.length === 0 || manifest.files.length > 4096) {
    throw new PackError("manifest");
  }
  const entries = new Map();
  const caseInsensitivePaths = new Set();
  let total = 0;
  for (const file of manifest.files) {
    if (!file || !safeAssetPath(file.path) || !Number.isSafeInteger(file.size) || file.size < 1 ||
      file.size > MAX_ASSET_BYTES || typeof file.sha256 !== "string" || !HASH.test(file.sha256) ||
      caseInsensitivePaths.has(file.path.toLowerCase())) throw new PackError("manifest");
    total += file.size;
    if (total > MAX_PACK_BYTES) throw new PackError("manifest");
    caseInsensitivePaths.add(file.path.toLowerCase());
    entries.set(file.path, { path: file.path, size: file.size, sha256: file.sha256 });
  }
  return entries;
}

function signature(stat) {
  return [stat.dev, stat.ino, stat.mode, stat.nlink, stat.size, stat.mtimeNs, stat.ctimeNs].join(":");
}

function samePath(a, b) {
  return process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/** Check every component: final-file O_NOFOLLOW alone cannot protect parent folders. */
async function inspectPath(root, relative, kind) {
  let current = root;
  let stat = await fs.lstat(current, { bigint: true });
  if (stat.isSymbolicLink() || !stat.isDirectory() || !samePath(await fs.realpath(current), root)) {
    throw new PackError("link");
  }
  const parts = relative.split("/");
  for (let index = 0; index < parts.length; index += 1) {
    current = path.join(current, parts[index]);
    stat = await fs.lstat(current, { bigint: true });
    const directory = index < parts.length - 1 || kind === "directory";
    if (stat.isSymbolicLink() || (directory ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1n)) {
      throw new PackError("link");
    }
  }
  if (!samePath(await fs.realpath(current), current)) throw new PackError("link");
  return { absolute: current, stat };
}

function reply(body, status = 200, method = "GET", type = "text/plain; charset=utf-8") {
  const bytes = body === null ? null : Buffer.isBuffer(body) ? body : Buffer.from(body);
  const headers = {
    "Content-Type": type, "Content-Security-Policy": CSP, "X-Content-Type-Options": "nosniff",
    "Cache-Control": "no-store", "Content-Length": String(bytes?.byteLength ?? 0),
  };
  if (status === 405) headers.Allow = "GET, HEAD";
  return new Response(method === "HEAD" ? null : bytes, { status, headers });
}

/** Recognise the entire namespace, including malformed paths, so renderer fallback never exposes a pack. */
function requestPath(value) {
  let url;
  try { url = new URL(value); } catch { return null; }
  const raw = /^[a-z][a-z\d+.-]*:\/\/[^/?#]*([^?#]*)/i.exec(value)?.[1] ?? url.pathname;
  let decoded;
  try { decoded = decodeURIComponent(raw); } catch {
    return raw.startsWith(PREFIX) || url.pathname.startsWith(PREFIX) ? false : null;
  }
  const belongs = (name) => name === PREFIX || name.startsWith(PREFIX + "/");
  if (!belongs(decoded) && !belongs(raw) && !belongs(url.pathname)) return null;
  if (!isAppUrl(value) || /[\\%:#?\x00-\x1f\x7f]/.test(decoded) ||
    decoded.split("/").slice(1).some((part) => !part || part === "." || part === "..")) return false;
  return decoded;
}

/** All disk access stays in Electron's main process; only status JSON and approved bytes cross the protocol. */
export function createPitDlcService({ dlcRoot, catalogue, now = () => new Date() }) {
  const root = path.resolve(dlcRoot);
  const known = catalogueEntries(catalogue);
  // Cache hashes, never the installation status. Every request still checks all paths and file signatures.
  const hashes = new Map();

  function clearPackCache(id) {
    for (const key of hashes.keys()) if (key.startsWith(id + "/")) hashes.delete(key);
  }

  async function verifiedFile(relative, expected, { bytes = false, maxBytes = MAX_ASSET_BYTES } = {}) {
    const before = await inspectPath(root, relative, "file");
    if (before.stat.size > BigInt(maxBytes) || (expected?.size !== undefined && before.stat.size !== BigInt(expected.size))) {
      throw new PackError("integrity");
    }
    const initialSignature = signature(before.stat);
    const cached = hashes.get(relative);
    if (!bytes && cached?.signature === initialSignature && cached.sha256 === expected?.sha256) return null;
    const handle = await fs.open(before.absolute, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    try {
      if (signature(await handle.stat({ bigint: true })) !== initialSignature) throw new PackError("changed");
      const digest = createHash("sha256");
      const chunks = bytes ? [] : null;
      let length = 0;
      for await (const chunk of handle.createReadStream({ autoClose: false })) {
        length += chunk.length;
        if (length > maxBytes) throw new PackError("integrity");
        digest.update(chunk);
        if (chunks) chunks.push(chunk);
      }
      const sha256 = digest.digest("hex");
      const after = await inspectPath(root, relative, "file");
      if (signature(await handle.stat({ bigint: true })) !== initialSignature ||
        signature(after.stat) !== initialSignature || BigInt(length) !== before.stat.size) throw new PackError("changed");
      if (expected?.sha256 && sha256 !== expected.sha256) throw new PackError("integrity");
      hashes.set(relative, { signature: initialSignature, sha256 });
      return chunks ? Buffer.concat(chunks, length) : null;
    } finally { await handle.close(); }
  }

  async function inspectPack(pack) {
    try {
      try { await inspectPath(root, pack.id, "directory"); } catch (error) {
        if (error.code === "ENOENT") return { id: pack.id, status: "missing", reason: REASONS.missing };
        throw error;
      }
      const bytes = await verifiedFile(pack.id + "/manifest.json", { sha256: pack.manifestSha256 }, { bytes: true, maxBytes: MAX_MANIFEST_BYTES });
      let manifest;
      try { manifest = JSON.parse(bytes.toString("utf8")); } catch { throw new PackError("manifest"); }
      const files = manifestEntries(manifest, pack);
      for (const file of files.values()) await verifiedFile(pack.id + "/" + file.path, file);
      return { id: pack.id, status: "installed", files };
    } catch (error) {
      clearPackCache(pack.id);
      return { id: pack.id, status: "invalid", reason: error instanceof PackError ? error.message : REASONS.unavailable };
    }
  }

  async function scan() {
    if (!known) return { schemaVersion: 1, packs: [], checkedAt: now().toISOString(), error: "Catalogue DLC indisponible." };
    const queue = [...known.values()];
    const packs = new Array(queue.length);
    let index = 0;
    await Promise.all(Array.from({ length: Math.min(4, queue.length) }, async () => {
      while (index < queue.length) {
        const at = index++;
        const checked = await inspectPack(queue[at]);
        if (checked.status === "missing") clearPackCache(checked.id);
        packs[at] = { id: checked.id, status: checked.status, ...(checked.reason ? { reason: checked.reason } : {}) };
      }
    }));
    return { schemaVersion: 1, packs, checkedAt: now().toISOString() };
  }

  async function handle(request) {
    const pathname = requestPath(request.url);
    if (pathname === null) return null;
    const method = request.method ?? "GET";
    if (pathname === false) return reply("Accès DLC refusé", 403, method);
    if (!["GET", "HEAD"].includes(method)) return reply("Méthode refusée", 405, method);
    if (pathname === PREFIX + "/status.json") {
      return reply(JSON.stringify(await scan()), known ? 200 : 503, method, MIME[".json"]);
    }
    if (!known) return reply("Catalogue DLC indisponible", 503, method);
    const route = pathname.slice(PREFIX.length + 1).split("/");
    const pack = known.get(route.shift());
    const asset = route.join("/");
    if (!pack || !safeAssetPath(asset)) return reply("Contenu DLC introuvable", 404, method);
    const checked = await inspectPack(pack);
    const file = checked.status === "installed" ? checked.files.get(asset) : null;
    if (!file) return reply("Contenu DLC indisponible", 404, method);
    try {
      // Read and rehash the exact response bytes; a replacement after scan must not be served.
      const bytes = await verifiedFile(pack.id + "/" + asset, file, { bytes: true });
      return reply(bytes, 200, method, MIME[path.posix.extname(asset).toLowerCase()]);
    } catch {
      clearPackCache(pack.id);
      return reply("Contenu DLC indisponible", 404, method);
    }
  }

  return Object.freeze({ scan, handle });
}

export const PIT_DLC_STATUS_URL = APP_ORIGIN + PREFIX + "/status.json";
