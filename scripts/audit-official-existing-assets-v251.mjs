/** Exact source-ID audit; a close label or a fixed full-body illustration is not a rig binding. */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(root, "production/freeroam-modular-presence-20261208/official-arsenal-v251");
const { outputFiles } = await build({ stdin: { contents: [
  'export { HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as references } from "./app/game/hunterOfficialVariantsV181.ts";',
  'export { hunterOfficialArsenalLinksV251 } from "./app/game/hunterOfficialArsenalLinksV251.ts";',
  'export { hunterOfficialModularPartV250 } from "./app/game/hunterOfficialModularPartsV250.ts";',
  'export { hunterOfficialPartArtStudyV215 } from "./app/game/hunterOfficialPartArtV215.ts";',
  'export { hunterCustomizationCoverageV249 } from "./app/game/hunterCustomizationCoverageV249.ts";',
  'export { USER_HUNTER_VARIANTS, USER_HUNTER_PARTS, USER_HUNTER_ACCESSORY_COLLECTIONS } from "./app/game/userHunterVariants.ts";',
  'export { findBiomaskEdition } from "./app/game/biomaskEditions.ts";',
  'export { PRODUCED_ARSENAL } from "./app/game/producedArsenal.ts";',
].join("\n"), resolveDir: root, loader: "ts" }, bundle: true, write: false,
platform: "node", format: "esm", target: "es2022", logLevel: "silent" });
const api = await import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
const remaining = api.references.filter(item => item.integration === "reference-a-illustrer"
  && !api.hunterOfficialModularPartV250(item.id) && !api.hunterOfficialArsenalLinksV251(item.id).length
  && !api.hunterOfficialPartArtStudyV215(item.id));
const matches = new Map(remaining.map(item => [item.id, []]));
const manifests = execFileSync("rg", ["--files", "app/game", "-g", "*.json"], { cwd: root, encoding: "utf8" })
  .trim().split("\n").filter(Boolean).sort();
function inspect(value, file, location = "$", parents = []) {
  if (typeof value === "string" && matches.has(value)) {
    const owner = [...parents].reverse().find(item => !Array.isArray(item)
      && [item.src, item.rig, item.assetPath, item.file].some(path => typeof path === "string"));
    if (owner) matches.get(value).push({ file, location, ownerId: owner.id ?? owner.key ?? null,
      src: owner.src ?? owner.rig ?? owner.assetPath ?? owner.file, role: owner.role ?? null });
  } else if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(value)) inspect(nested, file, location + "." + key, [...parents, value]);
  }
}
let manifestBytes = 0;
for (const file of manifests) {
  const contents = readFileSync(resolve(root, file), "utf8");
  manifestBytes += Buffer.byteLength(contents);
  inspect(JSON.parse(contents), file);
}
function localArt(src) {
  const file = typeof src === "string" && src.startsWith("/") ? resolve(root, "public", "." + src) : null;
  if (!file || !existsSync(file)) return { availableLocally: false };
  const bytes = readFileSync(file);
  return { availableLocally: true, bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
}
const rows = remaining.map(reference => ({ ...reference,
  exactAssetMatches: matches.get(reference.id).map(match => ({ ...match, ...localArt(match.src),
    modelUses: api.PRODUCED_ARSENAL.flatMap(entry => entry.visuals.filter(visual => visual.src === match.src)
      .map(visual => ({ modelId: entry.id, binding: entry.binding, role: visual.role, state: visual.state }))),
  })),
  nextStep: matches.get(reference.id).length ? "Existing source-matched art still needs an appropriate runtime binding, placement or state; no substitution."
    : "No exact source ID on an image record was found in the inspected manifests. Find and verify an existing source match or produce the distinct missing parts; names alone are insufficient.",
}));
const categorySummary = api.hunterCustomizationCoverageV249().map(row => ({ slot: row.slot,
  remaining: row.missingArtCount,
  exactExistingArtReferences: rows.filter(item => item.slot === row.slot && item.exactAssetMatches.length).length,
  noExactImageIdentityFound: rows.filter(item => item.slot === row.slot && !item.exactAssetMatches.length).length,
})).filter(row => row.remaining);
const maskIds = [
  "v182-viper-masque-accessoire-viper-biomask-amovible",
  "v182-kenner13-masque-accessoire-scavage-biomask-amovible",
  "v185-spiked-tail-kenner-masque-accessoire-spiked-tail-biomask-orne-de-pointes",
  "v185-stalker-kenner-glow-masque-accessoire-stalker-kenner-biomask-amovible",
  "v185-ghost-kenner-series16-masque-accessoire-ghost-kenner-biomask-amovible",
];
const nativeMasks = maskIds.map(id => {
  const reference = api.references.find(item => item.id === id);
  const edition = api.findBiomaskEdition(reference.native.value);
  return { referenceId: id, label: reference.label, slot: reference.slot, sourceTitle: reference.sourceTitle,
    sourceUrl: reference.sourceUrl, editionKey: edition.key, editionSource: edition.source,
    officialIds: edition.officialIds, src: edition.face, placement: edition.placement, ...localArt(edition.face),
    runtimeScope: "Registered native body only; explicit conversion from a modular body. No cross-body skull registration inferred.",
  };
});
const arsenalRows = api.references.filter(reference => api.hunterOfficialArsenalLinksV251(reference.id).length)
  .map(reference => ({ referenceId: reference.id, label: reference.label, slot: reference.slot, sourceUrl: reference.sourceUrl,
    models: api.hunterOfficialArsenalLinksV251(reference.id).map(link => ({ id: link.entry.id, label: link.entry.label,
      binding: link.entry.binding, defaultAssetId: link.entry.defaultAssetId, sourceUrls: link.entry.sourceUrls,
      visuals: link.visuals.map(visual => ({ id: visual.id, src: visual.src, role: visual.role, state: visual.state,
        referenceIds: visual.referenceIds, sourceUrls: visual.sourceUrls, sha256: visual.sha256 })),
    })),
  }));
mkdirSync(out, { recursive: true });
writeFileSync(resolve(out, "exact-source-links.json"), JSON.stringify({ status: "integrated-existing-art",
  artStatus: "generated-unvalidated", canonicalFidelity: "not-certified-1-to-1", references: arsenalRows.length,
  choices: arsenalRows.reduce((total, row) => total + row.models.length, 0),
  uniqueModels: new Set(arsenalRows.flatMap(row => row.models.map(model => model.id))).size,
  uniqueImages: new Set(arsenalRows.flatMap(row => row.models.flatMap(model => model.visuals.map(image => image.id)))).size,
  rows: arsenalRows,
}, null, 2) + "\n");
writeFileSync(resolve(out, "remaining-asset-audit.json"), JSON.stringify({
  scope: "Exact source-ID audit of image records in the listed runtime JSON manifests. This does not inspect every project image visually or other Git branches, and does not certify 1:1 art.",
  remaining: rows.length, scannedManifests: manifests.length, manifestBytes, manifests,
  runtimeCatalogues: { modularBodies: api.USER_HUNTER_VARIANTS.length, modularParts: api.USER_HUNTER_PARTS.length,
    accessoryCollections: api.USER_HUNTER_ACCESSORY_COLLECTIONS.length, arsenalModels: api.PRODUCED_ARSENAL.length },
  exactExistingArtReferences: rows.filter(row => row.exactAssetMatches.length).length,
  noExactImageIdentityFound: rows.filter(row => !row.exactAssetMatches.length).length,
  categorySummary, rows,
}, null, 2) + "\n");
writeFileSync(resolve(out, "native-mask-source-links.json"), JSON.stringify({ nativeMaskReferencesAdded: nativeMasks.length,
  manifest: "app/game/data/biomaskEditionsArchives.json", mappings: nativeMasks,
}, null, 2) + "\n");
console.log(JSON.stringify({ output: relative(root, out), remaining: rows.length, scannedManifests: manifests.length,
  exactExistingArtReferences: rows.filter(row => row.exactAssetMatches.length).length,
  noExactImageIdentityFound: rows.filter(row => !row.exactAssetMatches.length).length, nativeMasks: nativeMasks.length,
  missingMatchedImages: rows.flatMap(row => row.exactAssetMatches).filter(match => !match.availableLocally).map(match => match.src),
  categorySummary,
}, null, 2));
