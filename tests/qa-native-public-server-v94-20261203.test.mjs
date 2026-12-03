/** Transport and source verification only; the tiny fixture bytes are not game artwork. */
import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync, symlinkSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { createServer, request } from "node:http";
import { EventEmitter } from "node:events";
import { createPinnedNativePublicServerV94 } from "../scripts/qa-native-public-server-v94-20261203.mjs";

test("native fixture server serves immutable Git bytes and refuses missing, traversal and symlink resources", async () => {
  const root = mkdtempSync(join(tmpdir(), "ship-native-public-"));
  const git = args => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  let server;
  try {
    mkdirSync(join(root, "public/game"), { recursive: true });
    mkdirSync(join(root, "public/sprites"), { recursive: true });
    const sprite = Buffer.from("legacy-native-sprite-source");
    writeFileSync(join(root, "public/sprites/stand.webp"), sprite);
    const original = Buffer.from("protocol-test-source-bytes");
    writeFileSync(join(root, "public/game/real.webp"), original);
    symlinkSync("real.webp", join(root, "public/game/alias.webp"));
    git(["init", "-q"]); git(["add", "."]);
    git(["-c", "user.name=QA", "-c", "user.email=qa@example.invalid", "commit", "-qm", "test"]);
    const commit = git(["rev-parse", "HEAD"]).trim();
    const publicPrefixes = ["/game/", "/sprites/"];
    const native = createPinnedNativePublicServerV94({ root, sourceCommit: commit, publicPrefixes });
    publicPrefixes.length = 0; // A caller cannot change the validated boundary afterwards.
    // Worktree contents cannot replace the selected source or fabricate sparse leaves.
    writeFileSync(join(root, "public/game/real.webp"), "uncommitted substitute");
    server = createServer(async (req, res) => { if (!await native.serve(req, res)) { res.writeHead(404); res.end(); } });
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    const origin = "http://127.0.0.1:" + server.address().port;
    const fetchRaw = (path, method = "GET") => new Promise((resolve, reject) => {
      const req = request(origin, { path, method }, response => {
        const chunks = [];
        response.on("data", chunk => chunks.push(chunk));
        response.on("end", () => resolve({ status: response.statusCode, headers: response.headers, bytes: Buffer.concat(chunks) }));
      });
      req.on("error", reject); req.end();
    });
    const asset = await fetchRaw("/game/real.webp?cache=off");
    assert.equal(asset.status, 200); assert.equal(asset.headers["content-type"], "image/webp");
    assert.deepEqual(asset.bytes, original);
    const nativeSprite = await fetchRaw("/sprites/stand.webp");
    assert.equal(nativeSprite.status, 200); assert.deepEqual(nativeSprite.bytes, sprite);
    assert.equal((await fetchRaw("/game/real.webp", "HEAD")).bytes.length, 0);
    assert.equal((await fetchRaw("/game/%2e%2e/secret.webp")).status, 403);
    assert.equal((await fetchRaw("/game/alias.webp")).status, 403);
    assert.equal((await fetchRaw("/game/missing.webp")).status, 404);
    assert.equal((await fetchRaw("/game/%ZZ.webp")).status, 400);
    assert.equal((await fetchRaw("/game/real.webp", "POST")).status, 405);
    assert.equal((await fetchRaw("/favicon.ico")).status, 204);
    const evidence = native.evidence();
    assert.equal(evidence.sourceCommit, commit); assert.equal(evidence.assets.length, 2);
    assert.ok(evidence.assets.some(asset => asset.path === "public/sprites/stand.webp"));
    assert.equal(evidence.assets[0].transport, "immutable-git-blob");
    native.assertSuccessful();
    const observed = new EventEmitter(); native.observe(observed, origin);
    observed.emit("response", { url: () => origin + "/game/missing.webp", status: () => 404 });
    assert.throws(() => native.assertSuccessful(), /Requested native resources/);
    assert.throws(() => createPinnedNativePublicServerV94({ root, sourceCommit: "0".repeat(40) }), /selected source commit/);
    assert.throws(() => createPinnedNativePublicServerV94({ root, publicPrefixes: ["/"] }), /allowed native public prefixes/);
  } finally {
    if (server?.listening) await new Promise(resolve => server.close(resolve));
    rmSync(root, { recursive: true, force: true });
  }
});
