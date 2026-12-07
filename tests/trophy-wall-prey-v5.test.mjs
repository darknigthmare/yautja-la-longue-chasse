import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const skulls = qa.load("app/game/systems/trophyWallPreyV5.ts");
const hunted = qa.load("app/game/systems/trophyWallHuntsV5.ts");
const profiles = qa.load("app/game/systems/trophyWallPreyProfilesV5.ts");
const catalogue = qa.load("app/game/systems/spaceHuntSitesV4.ts");
const playable = qa.load("app/game/systems/spaceHuntPlayableV4.ts");
const ecology = qa.load("app/game/ecologyV8.ts");
const trophyAssets = qa.load("app/game/franchiseTrophyRegistry.ts");

test("23 film/game trophy skulls have a genuine source, unique position and confidence status", () => {
  assert.equal(skulls.TROPHY_WALL_PREY_V5.length, 23);
  assert.deepEqual(skulls.auditTrophyWallPreyV5(), []);
  assert.equal(new Set(skulls.TROPHY_WALL_PREY_V5.map(item => item.id)).size, 23);
  assert.deepEqual([
    skulls.trophyWallPreyInV5("lost-tribe-predator-2").length,
    skulls.trophyWallPreyInV5("avpr-scout-ship").length,
    skulls.trophyWallPreyInV5("badlands-kwei-ship").length,
    skulls.trophyWallPreyInV5("primal-hunt-ancient-room").length,
  ], [6, 3, 11, 3]);
  assert.equal(skulls.trophyWallPreyV5("p2-alien-warrior").certainty, "confirmed");
  assert.equal(skulls.trophyWallPreyV5("p2-mutated-saurian").certainty, "unidentified");
  assert.equal(skulls.trophyWallPreyV5("avpr-jockey").certainty, "unidentified");
  assert.equal(skulls.trophyWallPreyV5("badlands-harvester").certainty, "crossover");
});

test("reuses 23 visual IDs from already generated franchise trophy pack (not new false 1:1 art)", () => {
  const visual = new Map(trophyAssets.FRANCHISE_TROPHY_ARCHIVE_ASSETS.map(item => [item.id, item]));
  assert(trophyAssets.FRANCHISE_TROPHY_ARCHIVE_ASSETS.length >= 90);
  for (const item of skulls.TROPHY_WALL_PREY_V5) {
    const id = skulls.trophyWallVisualIdV5(item.id);
    assert(id, item.id);
    const asset = visual.get(id);
    assert(asset, id);
    assert.equal(asset.available, true, id);
    assert.match(asset.runtimeUrl, /^\/game\//);
  }
  assert.equal(skulls.trophyWallVisualIdV5("nonexistent"), null);
});

test("human skulls and Harvester crossover do not become automatically huntable aliens", () => {
  const forbidden = ["p2-human-spine", "badlands-human", "primal-hunt-humans", "badlands-harvester"];
  for (const id of forbidden) {
    assert.equal(skulls.trophyWallPreyV5(id).playableAnalogue, null);
    assert.equal(profiles.trophyWallGameplayProfileV5(id), null);
    assert(!hunted.TROPHY_WALL_HUNTS_V5.some(site => site.trophySkullId === id));
  }
  assert.equal(skulls.TROPHY_WALL_PLAYABLE_ANALOGUES_V5.length, 19);
  assert.equal(hunted.TROPHY_WALL_HUNTS_V5.length, 19);
  assert.equal(catalogue.SPACE_HUNT_SITES_V4.length, 41);
});

test("all 19 prey analogues have a real non-flora V8 species, full bounded stats and game-original mission", () => {
  for (const entry of skulls.TROPHY_WALL_PLAYABLE_ANALOGUES_V5) {
    const species = ecology.ecologyV8EnemyForId(entry.playableAnalogue);
    assert(species, entry.id);
    assert.notEqual(species.category, "flora");
    const profile = profiles.trophyWallGameplayProfileV5(entry.id);
    assert(profile && profile.level >= 1 && profile.level <= 60);
    assert(profile.health > 0 && profile.armor > 0);
    assert(profile.moveSpeed > 0 && profile.meleeDamage > 0);
    assert(profile.detectionRange > 0);
    for (const key of ["tracking", "stealth", "thermalSignature", "acidResistance",
      "toxinResistance", "energyResistance", "staggerResistance"]) {
      assert(profile[key] >= 0 && profile[key] <= 100, entry.id + "/" + key);
    }
    const mission = hunted.TROPHY_WALL_HUNTS_V5.find(site => site.trophySkullId === entry.id);
    assert(mission?.kind === "memory");
    assert.equal(mission.original, true);
    assert.equal(mission.bossSpeciesId, entry.playableAnalogue);
    assert.equal(catalogue.spaceHuntSiteV4(mission.id)?.trophySkullId, entry.id);
    const level = playable.createPlayableSpaceHuntV4(mission.id, 1);
    assert(level, mission.id);
    assert.deepEqual(level.errors, [], mission.id + ": " + level.errors.join("; "));
    assert.equal(level.mission.boss.maxHealth, profile.health);
    assert.equal(level.mission.boss.moveSpeed, profile.moveSpeed);
    assert(level.mission.boss.attacks.every(attack => attack.damage > 0));
    assert.deepEqual(level.mission.baseRewards, { honor: 0, clanMarks: 0 });
  }
});

test("gallery displays actual trophy art, provenance, uncertainty and links to real memory hunts", () => {
  const src = fs.readFileSync("app/game/TrophyWallPreyPanelV5.tsx", "utf8");
  const atlas = fs.readFileSync("app/game/InterstellarAtlasV2.tsx", "utf8");
  assert.match(src, /FRANCHISE_TROPHY_ARCHIVE_ASSETS/);
  assert.match(src, /data-skull-owner=/);
  assert.match(src, /data-start-skull-hunt=/);
  assert.match(src, /trophyWallGameplayProfileV5/);
  assert.match(atlas, /TrophyWallPreyPanelV5/);
  assert.match(atlas, /Origine des crânes/);
  assert.match(src, /fidélité 1:1 de la proie vivante n'est pas certifiée/);
});


test("archive reconciles all 92 franchise trophy images and exposes the remaining unmatched cranial art", () => {
  const coverage = qa.load("app/game/systems/trophyWallAssetCoverageV5.ts");
  assert.deepEqual(coverage.trophyWallArchiveMissingV5(), []);
  assert.equal(coverage.TROPHY_WALL_ARCHIVE_COVERAGE_V5.archiveAssets, 92);
  assert.equal(coverage.TROPHY_WALL_ARCHIVE_COVERAGE_V5.archiveAvailable, 92);
  assert.equal(coverage.TROPHY_WALL_ARCHIVE_COVERAGE_V5.mappedSkullOwnerDossiers, 23);
  assert(coverage.TROPHY_WALL_ARCHIVE_COVERAGE_V5.distinctMappedArt > 0);
  assert(coverage.TROPHY_WALL_UNMAPPED_ART_V5.length > 0);
  assert(coverage.TROPHY_WALL_UNMAPPED_CRANIAL_ART_V5.length > 0);
  assert(coverage.TROPHY_WALL_UNMAPPED_CRANIAL_ART_V5.every(item =>
    item.runtimeUrl.startsWith("/game/") && item.available));
  const component = fs.readFileSync("app/game/TrophyWallPreyPanelV5.tsx", "utf8");
  assert.match(component, /data-unmapped-skulls-v5/);
  assert.match(component, /data-unclassified-art=/);
  assert.match(component, /TROPHY_WALL_ARCHIVE_COVERAGE_V5/);
});
