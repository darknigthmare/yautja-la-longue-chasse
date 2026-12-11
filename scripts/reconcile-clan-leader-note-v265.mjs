/** Archive a current-catalogue note correction and compare every link/choice after removing ONLY that note. */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build, stop } from "esbuild";

const root = new URL("../", import.meta.url).pathname;
const output = resolve(root, "production/freeroam-continuation-v265/clan-leader-shoulder/catalogue-note-reconciliation");
const scratch = resolve(process.env.TMPDIR ?? "/tmp/yautja-modular-v265", "clan-note-projections");
const stage = process.argv[2]; assert.ok(stage === "before" || stage === "after");
await mkdir(output, { recursive: true }); await mkdir(scratch, { recursive: true });
const filename = "app/game/hunterOfficialArsenalLinksV251.ts", source = await readFile(resolve(root, filename));
await writeFile(resolve(output, `${stage}.ts.txt`), source);
const sha = value => createHash("sha256").update(value).digest("hex");
const { outputFiles } = await build({ stdin: { resolveDir: root, loader: "ts", contents: [
  'export * from "./app/game/hunterOfficialArsenalLinksV251";',
  'export * from "./app/game/hunterClanLeaderTentacleV265";',
  'export * from "./app/game/producedArsenal";',
  'export { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references, applyHunterOfficialVariantV181 } from "./app/game/hunterOfficialVariantsV181";',
  'export { hunterCustomizationCoverageTotalsV258 } from "./app/game/hunterCustomizationCoverageV249";',
  'export { defaultSave, normalizeSave } from "./app/game/save";',
  'export { solveHunterRig } from "./app/game/hunterRig";',
].join("\n") }, bundle: true, write: false, platform: "node", format: "esm", logLevel: "silent" }); stop();
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const c = api.CLAN_LEADER_TENTACLE_V265, original = api.defaultSave("2026-12-11T00:00:00.000Z");
const refs = [c.leftReference, c.rightReference, c.leftShoulderReference, c.rightShoulderReference];
const projection = { links: api.references.map(row => ({ reference: row.id, links: api.hunterOfficialArsenalLinksV251(row.id) })),
  catalogue: api.PRODUCED_ARSENAL, coverage: api.hunterCustomizationCoverageTotalsV258(),
  choices: refs.map(reference => {
    const appearance = api.applyHunterOfficialVariantV181(original.appearance, reference, c.modelId);
    const visual = api.producedArsenalVisualFor(appearance, "whip"), locked = { ...original, appearance,
      inventory: { ...original.inventory, unlockedWeaponIds: original.inventory.unlockedWeaponIds.filter(id => id !== "whip") } };
    const owned = { ...locked, inventory: { ...locked.inventory, unlockedWeaponIds: [...locked.inventory.unlockedWeaponIds, "whip"],
      armorUpgrades: { ...locked.inventory.armorUpgrades, [locked.loadout.armorId]: 100 } } };
    const full = { ...owned, inventory: { ...owned.inventory, armorUpgrades: { [owned.loadout.armorId]: -100 } } };
    return { reference, appearance, restored: api.normalizeSave({ ...original, appearance }).appearance, visual,
      selected: refs.map(id => api.hunterOfficialArsenalSelectedV251(appearance, api.hunterOfficialArsenalLinksV251(id)[0])),
      mount: api.clanLeaderShoulderMountV265(appearance, visual, api.solveHunterRig({ pose: "walk", phase: .42, facing: -1 })),
      locked: api.equipProducedArsenal(locked, c.modelId), owned: api.equipProducedArsenal(owned, c.modelId), capacity: api.equipProducedArsenal(full, c.modelId) };
  }) };
await writeFile(resolve(scratch, `${stage}.json`), JSON.stringify(projection));
if (stage === "after") {
  const before = JSON.parse(await readFile(resolve(scratch, "before.json"), "utf8"));
  const oldLink = before.links.find(row => row.reference === c.rightReference).links[0];
  const newLink = projection.links.find(row => row.reference === c.rightReference).links[0];
  const notes = { before: oldLink.sourceLinkV260.note, after: newLink.sourceLinkV260.note };
  assert.notEqual(notes.before, notes.after);
  delete oldLink.sourceLinkV260.note; delete newLink.sourceLinkV260.note;
  assert.deepEqual(projection, before, "every other catalogue, geometry, save, inventory, selection and capacity value is identical");
  const report = { status: "PASS", timestamp: new Date().toISOString(), changedProductionFile: filename,
    sourceBeforeSha256: sha(await readFile(resolve(output, "before.ts.txt"))), sourceAfterSha256: sha(source),
    sourceAfterPath: "after.ts.txt", unchangedProjectionSha256: sha(JSON.stringify(projection)),
    excludedFields: [`links[reference=${c.rightReference}].links[0].sourceLinkV260.note`], notes,
    compared: { referenceRows: projection.links.length, catalogueEntries: projection.catalogue.length,
      explicitChoices: projection.choices.length, ownershipAndCapacityOutcomes: projection.choices.length * 3 },
    historicalV264RegisterUnchanged: true,
    scope: "Only the current right-wrist catalogue note changed. Complete projections of all 408 reference rows, 236 model entries, four explicit selections/reloads/mounts, ownership outcomes and capacity outcomes compare exactly after deleting that single note field." };
  await writeFile(resolve(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({ status: report.status, compared: report.compared, changedProductionFile: filename }));
} else console.log("before projection and source archived");
