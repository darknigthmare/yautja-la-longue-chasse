import { build } from "esbuild";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: [
    'export * from "./app/game/hunterCustomizationCoverageV249.ts";',
    'export { HUNTER_MORPHOLOGY_PROFILES_V185 } from "./app/game/hunterMorphologyProfilesV185.ts";',
    'export { USER_HUNTER_VARIANTS, USER_HUNTER_PARTS, USER_HUNTER_ACCESSORY_COLLECTIONS } from "./app/game/userHunterVariants.ts";',
  ].join("\n"), resolveDir: root, loader: "ts" },
  bundle: true, write: false, format: "esm", platform: "node", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const rows = api.hunterCustomizationCoverageV249();
const columns = ["slot", "referenceCount", "runtimeModuleCount", "modularReferenceCount", "arsenalReferenceCount", "accessoryReferenceCount", "tintStudyCount", "materialStudyCount", "referenceOnlyCount", "producedStudyCount", "missingArtCount"];
const csv = [columns.join(","), ...rows.map(row => columns.map(key => row[key]).join(","))].join("\n") + "\n";
const target = new URL("../docs/customisation-yautja-v249-coverage.csv", import.meta.url);
if (process.argv.includes("--check")) {
  if (await readFile(target, "utf8") !== csv) throw new Error("Workshop coverage differs from the checked-in ledger");
} else await writeFile(target, csv);
const totals = Object.fromEntries(columns.slice(1).map(key => [key, rows.reduce((sum, row) => sum + row[key], 0)]));
console.log(JSON.stringify({ slots: rows.length, profiles: api.HUNTER_MORPHOLOGY_PROFILES_V185.length,
  modularVariants: api.USER_HUNTER_VARIANTS.length, modularPartRecords: api.USER_HUNTER_PARTS.length,
  accessoryCollections: api.USER_HUNTER_ACCESSORY_COLLECTIONS.length, totals,
  note: "Source catalog records; modularReferenceCount, arsenalReferenceCount and accessoryReferenceCount count exact live links once per source, including multi-part kits or multiple models. Accessories retain their own body attachments without becoming weapon models. producedStudyCount counts only remaining unlinked studies. No human 1:1 validation is inferred. Unlinked art is not proof that no asset exists in another catalog.",
}, null, 2));
