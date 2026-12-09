import { MISSION_BY_ID } from "../data";
import { ecologyV8EnemyForId } from "../ecologyV8";
import type { MissionDefinition, MissionId, EnemyWaveDefinition } from "../types";
import { createDeepShipBoardingV5 } from "./shipBoardingInteriorsV5";
import { resolveShipBoardingClassIdV1 } from "./shipBoardingV1";
import { validateHuntCustomLevelV1, type HuntCustomLevelV1 } from "./huntCustomLevelV1";
import { worldBlueprintFor, type WorldBlueprint } from "./worldBlueprints";
import { spaceHuntSiteV4, type SpaceHuntSiteV4 } from "./spaceHuntSitesV4";
import { trophyWallGameplayProfileV5 } from "./trophyWallPreyProfilesV5";
import { trophyWallPreyV5 } from "./trophyWallPreyV5";

/**
 * One instance of a hunt or biomask-memory simulation.
 * Reuses the existing 2D HuntCanvas, ecology V8 and custom-level validator.
 * It does not create fictitious MissionId values, duplicate campaign mission
 * unlocks, mint resources or award the original film's unique trophies.
 */
export interface PlayableSpaceHuntV4 {
  site: SpaceHuntSiteV4;
  mission: MissionDefinition;
  level: HuntCustomLevelV1;
  encounterRun: 2;
  errors: readonly string[];
}

const cache = new Map<string, PlayableSpaceHuntV4>();
const CACHE_LIMIT = 40;

/** Preserve references when cloning authored world geometry for an instance. */
function isolateWorldV4(world: WorldBlueprint, id: string): WorldBlueprint {
  const copy = structuredClone(world);
  const known = new Map<string, string>();
  for (const list of [
    copy.platforms, copy.climbables, copy.hazards, copy.covers,
    copy.surfaces, copy.trapSockets, copy.pits ?? [],
  ]) for (const entry of list) {
    known.set(entry.id, id + "-" + entry.id);
    entry.id = id + "-" + entry.id;
  }
  const routes = copy.routes.map(route => ({
    ...route,
    waypointIds: route.waypointIds.map(waypointId => known.get(waypointId) ?? waypointId),
  }));
  return { ...copy, routes };
}

function backdropForV4(site: SpaceHuntSiteV4): HuntCustomLevelV1["backdrop"] {
  if (site.kind === "station" || site.kind === "derelict" || site.kind === "ship" ||
      (site.kind === "memory" && site.reference === "predator-2")) {
    return {
      variant: "ship-hull",
      palette: {
        bulkhead: "#121e24", rib: "#34474a", conduit: "#56626b", emergency: "#d48b52",
      },
    };
  }
  const biome = MISSION_BY_ID[site.hostMissionId].biome;
  const variant = {
    jungle: "pillar-forest",
    ice: "high-massif",
    volcano: "ash-plain",
    swamp: "shore-cliffs",
    desert: "dune-sea",
    ocean: "shore-cliffs",
    fungal: "pillar-forest",
    ruins: "high-massif",
  } as const;
  return { variant: variant[biome] };
}

function reframeMissionV4(site: SpaceHuntSiteV4, template: MissionDefinition): MissionDefinition {
  const boss = ecologyV8EnemyForId(site.bossSpeciesId);
  if (!boss) throw new RangeError("No bestiary target for " + site.id);
  const isHunter = boss.category === "bad-blood";
  const isHuman = boss.category === "humanoid";
  const wallProfile = site.trophySkullId ? trophyWallGameplayProfileV5(site.trophySkullId) : null;
  const { presentation: _presentation, ...base } = template;
  void _presentation;
  return {
    ...base,
    title: site.title,
    subtitle: site.kind === "memory" ? "Simulation d'archive de biomask" : "Contrat de chasse spatiale",
    planetName: site.location,
    targetName: boss.name,
    targetKind: isHunter ? "yautja" : isHuman ? "human" : "beast",
    briefing: site.description + " " + site.objective +
      " Cette instance emploie la faune déjà représentée dans le jeu ; son apparence exacte doit rester soumise à l'audit artistique.",
    debrief: {
      success: site.kind === "memory"
        ? "Simulation terminée : le dossier de référence est archivé. Aucune mort historique ne change."
        : "La chasse est conclue et le rapport de route rejoint le carnet spatial. Aucun vaisseau ni trophée physique n'est attribué automatiquement.",
      failureHint: "Reconnais le terrain, surveille les signaux et préserve le code de chasse avant d'entrer dans l'arène.",
      nextLead: null,
    },
    prerequisiteMissionId: null,
    baseRewards: { honor: 0, clanMarks: 0 },
    codexUnlockIds: [],
    threatLevel: site.difficulty,
    objectives: template.objectives.map(objective => ({
      ...objective,
      honorBonus: 0,
      label: objective.kind === "scan" ? "Observer les signes de la proie"
        : objective.kind === "recover" ? "Récupérer le relevé de terrain"
        : objective.kind === "boss" ? "Affronter " + boss.name
        : objective.kind === "extract" ? "Regagner le point d'extraction"
        : objective.label,
      description: objective.kind === "scan" ? "Identifier les signatures locales avant le combat."
        : objective.kind === "recover" ? "Consigner les données de l'expédition ; aucune ressource ne change de propriétaire."
        : objective.kind === "boss" ? "Affronter un adversaire capable de rendre les coups."
        : objective.kind === "extract" ? "Rejoindre le sas ou la capsule et conclure la chasse."
        : objective.description,
    })),
    honorRules: template.honorRules.map(rule => ({
      ...rule, bonus: 0,
      label: rule.condition === "target-scanned-before-strike"
        ? "Connaître sa proie" : rule.condition === "no-plasma-on-regular-prey"
          ? "Puissance mesurée" : rule.label,
      description: rule.condition === "target-scanned-before-strike"
        ? "Étudier l'adversaire avant de l'attaquer."
        : rule.condition === "no-plasma-on-regular-prey"
          ? "Épargner les cibles trop faibles pour recevoir un tir lourd."
          : rule.description,
    })),
    enemyWaves: wallProfile
      ? template.enemyWaves.map(wave => ({
          ...wave,
          health: Math.max(1, Math.round(wallProfile.health * 0.32)),
          damage: wallProfile.meleeDamage,
          moveSpeed: wallProfile.moveSpeed,
        }))
      : template.enemyWaves,
    boss: {
      ...template.boss,
      name: boss.name,
      title: wallProfile ? boss.role + " · simulation d'une morphologie inconnue" : boss.role,
      silhouette: isHunter ? "yautja" : isHuman ? "human" : "beast",
      maxHealth: wallProfile?.health ??
        Math.max(100, Math.round(template.boss.maxHealth *
          (site.difficulty === 4 ? 1.15 : site.difficulty === 2 ? 0.8 : 1))),
      moveSpeed: wallProfile?.moveSpeed ?? template.boss.moveSpeed,
      attacks: wallProfile
        ? template.boss.attacks.map(attack => ({
            ...attack,
            damage: Math.max(1, Math.round(
              (attack.behavior === "burst" || attack.behavior === "projectile")
                ? wallProfile.projectileDamage || wallProfile.meleeDamage
                : wallProfile.meleeDamage,
            )),
          }))
        : template.boss.attacks,
    },
    trophy: {
      ...template.trophy,
      name: "Dossier de chasse · " + boss.name,
      targetName: boss.name,
      description: "Rapport de cette instance. Les prises de mission ne rejoignent pas automatiquement l'inventaire de campagne.",
    },
  };
}

/** A saved active run keeps its deterministic identity on reload. */
export function createPlayableSpaceHuntV4(
  siteId: string,
  runSequence: number,
): PlayableSpaceHuntV4 | null {
  const site = spaceHuntSiteV4(siteId);
  if (!site || !Number.isSafeInteger(runSequence) || runSequence < 1 || runSequence > 256)
    return null;
  const key = site.id + "|" + runSequence;
  const existing = cache.get(key);
  if (existing) return existing;

  const shortId = "sh4-" + site.id + "-" + runSequence.toString(16);
  const skullSource = site.trophySkullId ? trophyWallPreyV5(site.trophySkullId) : null;
  const interior = site.kind === "station" || site.kind === "derelict" || site.kind === "ship" ||
    (site.kind === "memory" && site.reference === "predator-2");
  const boardingClass = site.shipClassId ??
    (site.hostMissionId === "volcano-bad-blood" ? "barge-ecorcheuse" : "rodeur-epine");
  if (site.shipClassId && resolveShipBoardingClassIdV1(site.shipClassId).fallback) return null;
  const templateBoarding = interior
    ? createDeepShipBoardingV5({ direction: "attack", shipClassId: boardingClass, seed: runSequence, enemyName: site.title })
    : null;
  // A station/ship hull supplies the REAL physical interior, but must never
  // silently replace the site's recorded host mission with the carrier's
  // unrelated template. Keep specialist ship crew moves on authored V4 ship
  // contracts, while biomask memories and derelicts retain their own host
  // combat. In all cases the custom WorldBlueprint belongs to the SAME
  // MissionId used by HuntCanvas checkpoints and archived reports.
  const sourceMission = site.kind === "ship" && templateBoarding
    ? templateBoarding.mission
    : MISSION_BY_ID[site.hostMissionId as MissionId];
  const mission = reframeMissionV4(site, {
    ...sourceMission, id: site.hostMissionId,
  });
  const world = isolateWorldV4(
    templateBoarding?.level.world ?? worldBlueprintFor(site.hostMissionId),
    shortId,
  );
  const level: HuntCustomLevelV1 = {
    id: shortId,
    world: { ...world, missionId: site.hostMissionId },
    backdrop: backdropForV4(site),
    ...(templateBoarding?.level.shipInterior ? { shipInterior: templateBoarding.level.shipInterior } : {}),
    // Carry real doors, gravity lifts and vacuum repair pads into space-site
    // boarding instances. A decorative room plan alone is not a playable hull.
    ...(templateBoarding?.level.terrain ? { terrain: templateBoarding.level.terrain } : {}),
    // A confirmed Xenomorph or other identified species keeps its original
    // V8 art route; the new skeletal illustration is ONLY for mysterious skulls.
    ...(site.trophySkullId && skullSource &&
      (skullSource.certainty === "unidentified" || skullSource.certainty === "likely")
      ? { skullAnalogueV6: { skullId: site.trophySkullId } } : {}),
    roster: {
      waveSpecies: Object.fromEntries(
        mission.enemyWaves.map((wave: EnemyWaveDefinition) => [wave.id, site.waveSpeciesId]),
      ),
      bossSpecies: site.bossSpeciesId,
    },
  };
  const errors = validateHuntCustomLevelV1(level, {
    missionId: mission.id,
    waveIds: mission.enemyWaves.map(wave => wave.id),
    recoverCount: mission.objectives.find(objective => objective.kind === "recover")?.targetCount ?? 0,
    checkpointCount: 4,
  });
  const result: PlayableSpaceHuntV4 = { site, mission, level, errors, encounterRun: 2 };
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(key, result);
  return result;
}
