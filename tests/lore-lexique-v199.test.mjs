/**
 * V199 — lexique lore Yautja : les textes affichés côté Yautja n'emploient plus le vocabulaire
 * administratif ou marchand humain (permis, garage, achat, prêt, devis, police…).
 * Les identifiants, clés de sauvegarde et mécaniques restent inchangés.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const catalogue = dir => readdirSync(new URL("../" + dir, import.meta.url)).filter(f => f.endsWith(".json")).map(f => dir + "/" + f);

const FILES = [
  "app/game/MobilityGarage.tsx", "app/game/MobilityDrivingYard.tsx",
  "app/game/systems/mobility/ledger.ts", "app/game/systems/mobility/garageLedger.ts", "app/game/systems/mobility/controller.ts",
  "app/game/systems/mobility/mountsV153.ts", "app/game/systems/mobility/mountExpeditionsV153.ts",
  "app/game/systems/mobility/mountExpeditionsXVII.ts", "app/game/HomeworldHub.tsx", "app/game/GameClient.tsx",
  "app/game/HomeworldSideStoryV66.tsx", "app/game/systems/homeworldSideStoryV66.ts", "app/game/TrophyUsagesV147.tsx",
  "app/game/shipCatalogue.ts", "app/game/systems/pathObjectsV158.ts", "app/game/systems/huntRitesRuntimeV77.ts",
  "app/dev/updates.ts", "app/dev/services.tsx", "app/dev/native-paths.tsx",
  ...catalogue("app/game/systems/mobility/catalogue-source"), ...catalogue("docs/campagne/mobilite/catalogue"),
];

const FORBIDDEN = [
  /permis de circulation/i, /Permis :/, /\b(?:au|le|du|mon) garage\b/i, /Confirmer l’achat/, /prêt de formation/i,
  /Prêt du porteur/i, /moto du clan/i, /\bMoto antigrav/i, /Skiff-prison/, /Dette de remorquage/i, /\bdevis\b/i,
  /Commande aux Forges/, /numéro de lot/, /inscription administrative/, /Appareil policier/, /Poursuite judiciaire/,
  /chasse illégale/, /ville légale/, /marché légal/, /cité légale/, /Modèles vendus/, /achète la moto/i,
  /acheté à \$\{house/, /Acheter le Flaying Tool/,
];

test("V199 : aucun terme hors contexte dans les textes Yautja corrigés", () => {
  for (const file of FILES) {
    const text = read(file);
    for (const rx of FORBIDDEN) assert.doesNotMatch(text, rx, file + " contient encore " + rx);
  }
});

test("V199 : les identifiants et clés de sauvegarde ne changent pas", () => {
  const ledger = read("app/game/systems/mobility/ledger.ts");
  assert.match(ledger, /circulationPermit/);
  assert.match(read("app/game/systems/mobility/catalogue.ts"), /'purchase'/);
  assert.match(read("app/game/systems/mobility/catalogue.ts"), /'training-loan'/);
  for (const id of ["clan_hoverbike", "hunter_hoverbike", "enforcer_pursuit_bike", "enforcer_prison_skiff"]) {
    assert.match(read("docs/campagne/mobilite/catalogue/" + (id === "enforcer_prison_skiff" ? "31-40" : id === "enforcer_pursuit_bike" ? "21-30" : "01-10") + ".json"), new RegExp('"id":"' + id + '"'));
  }
  assert.match(read("app/game/MobilityGarage.tsx"), /data-mobility-garage/);
});

test("V199 : nouveaux libellés présents et lexique relié à la bible", () => {
  assert.match(read("app/game/MobilityGarage.tsx"), /Marque de pilote : /);
  assert.match(read("app/game/MobilityGarage.tsx"), /Confirmer l’échange · /);
  assert.match(read("app/game/HomeworldHub.tsx"), /Ouvrir le comptoir et le hangar/);
  assert.match(read("docs/campagne/mobilite/catalogue/01-10.json"), /"name":"Glisseur antigrav de clan"/);
  assert.match(read("docs/campagne/mobilite/catalogue/31-40.json"), /"name":"Skiff à captifs Enforcer"/);
  const lexique = read("docs/campagne/LEXIQUE_LORE_YAUTJA.md");
  for (const term of ["marque de pilote", "hangar", "échange", "estimation", "glisseur", "captif"]) assert.match(lexique, new RegExp(term, "i"));
  assert.match(read("docs/campagne/BIBLE_DE_CAMPAGNE.md"), /\(LEXIQUE_LORE_YAUTJA\.md\)/);
  assert.match(read("docs/campagne/BIBLE_DE_CAMPAGNE.md"), /Glisseur du clan et livraison des Forges/);
});
