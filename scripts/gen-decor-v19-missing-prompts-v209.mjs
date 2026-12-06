/**
 * V209 — liste les éléments de décor V19 sans rendu natif et exporte leur prompt Codex (déjà rédigé dans le catalogue V19).
 * Usage : node --experimental-strip-types scripts/gen-decor-v19-missing-prompts-v209.mjs
 */
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const qa = homeworldSceneSsrV78();
const { ENVIRONMENT_PROP_SPECS } = qa.load("app/game/environmentPropCatalogue.ts");
const { ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS } = qa.load("app/game/environmentPropAvailabilityData.ts");
const have = new Set(ENVIRONMENT_PROP_AVAILABLE_RUNTIME_IDS);
const missing = ENVIRONMENT_PROP_SPECS.filter(s => !have.has(s.runtimeId ?? s.id));
const out = missing.map(s => ({ id: s.id, biome: s.biomeId, planet: s.planetName, role: s.role, label: s.label, chroma: s.chroma, masterPath: s.masterPath, runtimePath: s.runtimePath, prompt: s.prompt }));
fs.mkdirSync("art-source/v19-missing", { recursive: true });
fs.writeFileSync("art-source/v19-missing/PROMPTS_V209.json", JSON.stringify({ total: ENVIRONMENT_PROP_SPECS.length, available: have.size, missing: out.length, entries: out }, null, 1));
const byBiome = out.reduce((a, e) => (a[e.biome] = (a[e.biome] ?? 0) + 1, a), {});
console.log(JSON.stringify({ total: ENVIRONMENT_PROP_SPECS.length, available: have.size, missing: out.length, byBiome, keys: Object.keys(ENVIRONMENT_PROP_SPECS[0]) }));
