import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";
const output = await build({ entryPoints: ["app/game/systems/archiveDlcMausoleum.ts"], bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" });
const archive = await import("data:text/javascript;base64," + Buffer.from(output.outputFiles[0].text).toString("base64"));
const pack = archive.ARCHIVE_DLC_PACKS.find(item => item.id === "killer-of-killers");
const installed = { schema: 1, id: pack.id, version: pack.version, entry: "index.html", bridge: "yautja-archive-v1", fileCount: 7, sourceSha256: "a".repeat(64) };
const ticket = { ownerCreatedAt: "2026-12-04T12:00:00Z", chronicleId: pack.chronicleId, galleryId: "great", actorX: 180, source: "homeworld" };

test("discovery accepts only the expected runtime version and bridge descriptor", () => {
  assert.equal(archive.hasArchiveDlcInstallation(pack, installed), true);
  for (const invalid of [null, [], {}, { ...installed, id: "prey" }, { ...installed, version: "0.4.0" },
    { ...installed, entry: "https://external.test/game" }, { ...installed, fileCount: 0 }, { ...installed, bridge: "unknown" },
    { ...installed, sourceSha256: "fake" }]) assert.equal(archive.hasArchiveDlcInstallation(pack, invalid), false);
});

test("launch rechecks installation and scopes the existing engine to this hunter", async () => {
  let available = true, inspections = 0;
  const adapter = archive.archiveDlcAdapter(pack, async () => { inspections++; return available; });
  const first = await adapter.start(ticket), second = await adapter.start({ ...ticket, ownerCreatedAt: "second hunter" });
  assert.equal(first.started, true);
  assert.equal(new URL(first.playerUrl, "https://game.test").searchParams.get("owner"), ticket.ownerCreatedAt);
  assert.notEqual(first.playerUrl, second.playerUrl); assert.equal(inspections, 2);
  available = false;
  const missing = await adapter.start(ticket); assert.equal(missing.started, false); assert.equal(missing.playerUrl, undefined);
  assert.equal((await adapter.start({ ...ticket, chronicleId: "prey" })).started, false);
  assert.equal((await adapter.start({ ...ticket, ownerCreatedAt: "" })).started, false);
  assert.equal(adapter.status, "ready", "an installed source player is never promoted to a completed campaign");
});

test("return/error payloads must match the selected pack and hunter", () => {
  const message = { type: archive.ARCHIVE_DLC_RETURN_MESSAGE, id: pack.id, owner: ticket.ownerCreatedAt };
  assert.equal(archive.isArchiveDlcMessage(message, message.type, pack, ticket.ownerCreatedAt), true);
  for (const invalid of [null, { ...message, owner: "other" }, { ...message, id: "prey" }, { ...message, type: "any" }]) {
    assert.equal(archive.isArchiveDlcMessage(invalid, message.type, pack, ticket.ownerCreatedAt), false);
  }
});
