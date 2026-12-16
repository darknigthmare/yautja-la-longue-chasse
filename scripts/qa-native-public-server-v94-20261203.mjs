/** Native fixture resources are read from immutable Git blobs, including sparse leaves.
 * No generated pixel, missing-image replacement or filesystem alias is served. */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";

const mime = {
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml", ".gif": "image/gif", ".avif": "image/avif",
  ".json": "application/json;charset=utf-8", ".woff2": "font/woff2",
  ".mp3": "audio/mpeg", ".ogg": "audio/ogg", ".wav": "audio/wav",
};
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

export function createPinnedNativePublicServerV94({ root, sourceCommit = process.env.SHIP_TRAINING_SOURCE_COMMIT, publicPrefixes = ["/game/"] }) {
  assert.ok(Array.isArray(publicPrefixes) && publicPrefixes.length > 0 && publicPrefixes.length <= 2 &&
    new Set(publicPrefixes).size === publicPrefixes.length && publicPrefixes.every(prefix => ["/game/", "/sprites/"].includes(prefix)),
    "Only the allowed native public prefixes can be served");
  const prefixes = [...publicPrefixes];
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  assert.match(head, /^[a-f0-9]{40}$/);
  if (sourceCommit) assert.equal(head, sourceCommit, "Ship fixture must run the selected source commit");
  sourceCommit = head;
  const assets = new Map(), cache = new Map(), serverErrors = [], httpErrors = [];
  let cachedBytes = 0;
  function refuse(response, status, message) {
    response.writeHead(status, { "content-type": "text/plain;charset=utf-8", "cache-control": "no-store" });
    response.end(message);
    return true;
  }
  async function serve(request, response) {
    const rawPath = (request.url ?? "/").split("?")[0];
    if (rawPath === "/favicon.ico") { response.writeHead(204); response.end(); return true; }
    if (!prefixes.some(prefix => rawPath.startsWith(prefix))) return false;
    try {
      if (request.method !== "GET" && request.method !== "HEAD") return refuse(response, 405, "Read-only fixture");
      let decoded;
      try { decoded = decodeURIComponent(rawPath); }
      catch { return refuse(response, 400, "Invalid URL encoding"); }
      const parts = decoded.slice(1).split("/");
      if (!prefixes.some(prefix => decoded.startsWith(prefix)) || decoded.includes("\0") || decoded.includes("\\") ||
          parts.some(part => !part || part === "." || part === "..")) {
        return refuse(response, 403, "Non-literal public path");
      }
      const gitPath = "public" + decoded;
      let asset = cache.get(gitPath);
      if (!asset) {
        const entry = execFileSync("git", ["ls-tree", "-z", sourceCommit, "--", gitPath], { cwd: root, encoding: "utf8" });
        if (!entry) return refuse(response, 404, "Missing committed public resource");
        const pin = /^(100644|100755) blob ([a-f0-9]{40})\t(.+)$/.exec(entry.endsWith("\0") ? entry.slice(0, -1) : "");
        if (!pin || pin[3] !== gitPath) return refuse(response, 403, "Public resource must be a regular Git blob");
        const bytes = execFileSync("git", ["cat-file", "blob", pin[2]], { cwd: root, maxBuffer: 32 * 1024 * 1024 });
        const gitBlob = createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
        assert.equal(gitBlob, pin[2], "Native resource differs from the selected Git blob");
        const extension = /\.[a-z0-9]+$/i.exec(gitPath)?.[0].toLowerCase();
        const metadata = { path: gitPath, mode: pin[1], bytes: bytes.length, gitBlob, sha256: digest(bytes), transport: "immutable-git-blob" };
        assets.set(gitPath, metadata);
        asset = { bytes, contentType: mime[extension] ?? "application/octet-stream" };
        while (cachedBytes + bytes.length > 64 * 1024 * 1024 && cache.size) {
          const first = cache.keys().next().value;
          cachedBytes -= cache.get(first).bytes.length; cache.delete(first);
        }
        cache.set(gitPath, asset); cachedBytes += bytes.length;
      }
      response.writeHead(200, {
        "content-type": asset.contentType, "content-length": asset.bytes.length,
        "cache-control": "no-store", "x-content-type-options": "nosniff",
      });
      response.end(request.method === "HEAD" ? undefined : asset.bytes);
      return true;
    } catch (error) {
      serverErrors.push({ path: rawPath, message: error instanceof Error ? error.message : String(error) });
      return refuse(response, 500, "Native Git resource verification failed");
    }
  }
  /** In-flight same-origin requests per observed page (Request objects), so a
   * proof can let lazy loads (GLB models, audio) finish before teardown. */
  const inFlight = new WeakMap();
  function observe(page, origin) {
    const pending = new Set();
    inFlight.set(page, pending);
    const sameOrigin = request => new URL(request.url()).origin === origin;
    page.on("request", request => { if (sameOrigin(request)) pending.add(request); });
    page.on("requestfinished", request => pending.delete(request));
    page.on("requestfailed", request => pending.delete(request));
    page.on("close", () => pending.clear());
    page.on("response", response => {
      if (new URL(response.url()).origin === origin && response.status() >= 400) {
        httpErrors.push({ status: response.status(), url: response.url() });
      }
    });
    page.on("requestfailed", request => {
      if (new URL(request.url()).origin === origin) httpErrors.push({ url: request.url(), failure: request.failure()?.errorText });
    });
  }
  async function ready(page) {
    await page.waitForFunction(() => [...document.images].every(image => image.complete && image.naturalWidth > 0), null, { timeout: 15000 });
  }
  /** Waits (bounded) until no same-origin request of an observed page has been
   * in flight for `quietMs`. It never throws and never filters failures: the
   * result is evidence, and `assertSuccessful` stays the only verdict. */
  async function settled(page, { timeout = 30000, quietMs = 750, poll = 50 } = {}) {
    const pending = inFlight.get(page);
    assert.ok(pending, "settled() requires observe(page, origin) first");
    const started = Date.now();
    let quietSince = pending.size ? null : started;
    for (;;) {
      const now = Date.now();
      if (pending.size) quietSince = null;
      else if (quietSince === null) quietSince = now;
      if (quietSince !== null && now - quietSince >= quietMs) {
        return { settled: true, waitedMilliseconds: now - started, pending: [] };
      }
      if (now - started >= timeout) {
        return { settled: false, waitedMilliseconds: now - started, pending: [...pending].map(request => request.url()) };
      }
      await new Promise(resolve => setTimeout(resolve, poll));
    }
  }
  function evidence() {
    return { sourceCommit, publicPrefixes: [...prefixes], scope: "Exact committed public bytes served from Git; no visual fidelity or full campaign certification",
      assets: [...assets.values()], serverErrors: [...serverErrors], httpErrors: [...httpErrors] };
  }
  function assertSuccessful() {
    assert.deepEqual(serverErrors, [], "Native resource verification must succeed");
    assert.deepEqual(httpErrors, [], "Requested native resources must return successfully");
    assert.ok(assets.size > 0, "The fixture must exercise actual committed artwork");
  }
  return { serve, observe, ready, settled, evidence, assertSuccessful };
}
