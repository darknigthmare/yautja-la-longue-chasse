import { readFile, writeFile, mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const target = root + "production/modular-weapons-20261207/gameplay/";
const batch = JSON.parse(await readFile(root + "production/modular-weapons-20261207/spec.json", "utf8"));
const raw = JSON.parse(await readFile(root + "app/game/data/producedArsenal.json", "utf8"));
const compiled = await build({ stdin: { contents: `
  export * from './app/game/producedArsenal';
  export * from './app/game/systems/weaponModelGameplay';
  export {effectiveWeaponStats} from './app/game/systems/arsenal';
  export {PRODUCED_WEAPON_FAMILY_IDS} from './app/game/data';
`, loader: "ts", resolveDir: root }, bundle: true, write: false, format: "esm", platform: "node", logLevel: "silent" });
const m = await import("data:text/javascript;base64," + Buffer.from(compiled.outputFiles[0].text).toString("base64"));
const batchIds = new Set(batch.weapons.map(weapon => weapon.modelId ?? weapon.id));
const rawWeapons = raw.entries.filter(entry => entry.binding.kind === "weapon");
const weapons = m.PRODUCED_ARSENAL.filter(entry => entry.binding.kind === "weapon");
const rejectedIds = rawWeapons.filter(entry => !weapons.some(weapon => weapon.id === entry.id)).map(entry => entry.id);
if (rejectedIds.length) throw new Error("Catalogue rejected models: " + rejectedIds.join(", "));
const models = weapons.map(entry => {
  const profile = m.resolveWeaponModelGameplay(entry.binding.id, entry.id);
  const base = m.effectiveWeaponStats(entry.binding.id, 0);
  const attack = m.resolveWeaponModelAttack(entry.binding.id, base, 0, entry.id);
  const charged = m.resolveWeaponModelAttack(entry.binding.id, base, 10, entry.id);
  const utility = ["targeting", "shield", "stabilizer", "recon"].includes(profile.mechanism);
  return {
    id: entry.id, label: entry.label, weaponId: entry.binding.id, includedInThisBatch: batchIds.has(entry.id),
    balanceSource: profile.balanceSource, sourceUrls: entry.sourceUrls, artNote: entry.note,
    profile, levelZeroAttack: { ...attack, damage: utility ? 0 : attack.damage },
    levelZeroFullyChargedAttack: { ...charged, damage: utility ? 0 : charged.damage },
    actualDamagePolicy: utility ? "Aucun dégât : action de support uniquement." : "Dégâts uniquement après collision ou contact validé.",
    persistence: { familyInSave: entry.binding.id, modelInSave: `appearance.producedArsenalSelections.${entry.binding.id}`,
      runtimeMechanism: `player.weaponMechanics.models.${entry.id}` },
  };
});
const report = {
  schemaVersion: 1, date: "2026-12-08", generatedFromProductionCode: true,
  scope: "Modèles réellement compilés dans ce dépôt ; ce registre ne certifie pas l’exhaustivité de toute la franchise.",
  numericPolicy: "Toutes les valeurs sont des choix d’équilibrage de La Longue Chasse. Aucune mesure ou statistique canonique 1:1 n’est revendiquée.",
  visualPolicy: "Les preuves visuelles et la fidélité des maîtres restent séparées de la validation du gameplay.",
  counts: { installedWeaponModels: models.length, batchWeaponModels: models.filter(model => model.includedInThisBatch).length },
  additiveFamilies: m.PRODUCED_WEAPON_FAMILY_IDS,
  unknownVariantPolicy: "Une identité visuelle sans réglage spécifique conserve les mécaniques réelles de sa famille ; aucun pouvoir caché n’est inventé.",
  models,
};
await mkdir(target, { recursive: true });
await writeFile(target + "profiles.json", JSON.stringify(report, null, 2) + "\n");
const focused = models.filter(model => model.includedInThisBatch);
const rows = focused.map(model => `| ${model.label.replaceAll("|", "/")} | \`${model.id}\` | ${model.profile.actions.join(", ")} | ${model.profile.gameplayNote.replaceAll("|", "/")} |`).join("\n");
await writeFile(target + "model-register.md", `# Registre gameplay — 8 décembre 2026

Ce fichier est calculé par \`export-profiles.mjs\` depuis les fonctions employées dans la chasse. Le lot courant contient **${focused.length} modèles d’armes** et le catalogue compilé **${models.length} modèles d’armes**. Les autres équipements restent dans leur système existant.

Toutes les valeurs du fichier JSON voisin sont des valeurs d’équilibrage de **La Longue Chasse**. Les références d’origine identifient les objets ; elles ne certifient pas les dégâts, les coûts, les délais ou les distances du jeu. Les armes non différenciées mécaniquement conservent leur famille, ce qui inclut les variantes d’apparence du Smart Disc.

| Modèle | Identité persistante | Actions réellement exposées | Décision gameplay |
| --- | --- | --- | --- |
${rows}

## Données détaillées et régénération

\`profiles.json\` contient tous les modèles compilés, leurs actions, les coefficients, les attaques au niveau zéro et à charge maximale, les contrôles d’impact, les contraintes mécaniques et leurs liens sources. Les actions de support y ont explicitement zéro dégât. Le registre échoue si une entrée brute est rejetée par le catalogue exécutable.

Après une modification du lot ou des profils :

\`node production/modular-weapons-20261207/gameplay/export-profiles.mjs\`

Les validations et les limites sont décrites dans \`README.md\` du même dossier.\n`);
console.log(JSON.stringify({ installedWeaponModels: models.length, batchWeaponModels: focused.length, rejectedIds }));
