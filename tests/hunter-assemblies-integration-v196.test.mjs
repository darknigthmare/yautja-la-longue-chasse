import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("V196 : assembliesV188 branché dans types, sauvegarde, choix et forge", () => {
  assert.match(read("app/game/types.ts"), /assembliesV188\?: HunterAssembliesV188;/);
  const save = read("app/game/save.ts");
  assert.match(save, /normalizeAssembliesV188\(source\.assembliesV188\)/);
  assert.match(save, /assembliesV188 !== undefined\)\) appearance\.presetId = "custom"/);
  assert.match(read("app/game/hunterLookAppearance.ts"), /\| "assembliesV188"/);
  assert.match(read("app/game/HunterLookBasics.tsx"), /<HunterAssembliesForgeV188[\s\S]*choose\("assembliesV188", next\)/);
  assert.match(read("app/game/GameClient.tsx"), /assemblyProgressV188=\{progressFromSaveV196\(save\)\}/);
  assert.match(read("app/game/HunterLookBasics.tsx"), /progress=\{assemblyProgressV188\}/);
});

test("V198 : établi diégétique — tiroirs (tablist), bulles d'aide (popover), sous-sections des pièces", () => {
  const look = read("app/game/HunterLookBasics.tsx");
  assert.match(look, /role="tablist"/);
  assert.match(look, /aria-selected=\{drawer === d\.id\}/);
  assert.match(look, /popoverTarget=\{id\}/);
  assert.match(look, /data-forge-diegetic/);
  const forge = read("app/game/HunterAssembliesForgeV188.tsx");
  assert.match(forge, /aria-pressed=\{section === id\}/);
  assert.match(read("app/game/HunterLookBasics.module.css"), /prefers-reduced-motion/);
});
