import { TROPHY_WALL_PREY_V5, TROPHY_WALL_PLAYABLE_ANALOGUES_V5, TROPHY_WALL_SOURCE_META_V5, type TrophyWallPreyV5 } from "./trophyWallPreyV5";
import type { SpaceHuntSiteV4, SpaceHuntReferenceV4 } from "./spaceHuntSitesV4";
import type { MissionId } from "../types";

/**
 * Hunting the living analogue of an unidentified trophy is an independent,
 * explicitly ORIGINAL simulated species-study. It does NOT mean the skull's
 * unknown species has been identified by the film, nor that the previous
 * owner of a unique skull is alive again.
 */
const locationFor = (prey: TrophyWallPreyV5) => {
  if (prey.source === "badlands-kwei-ship")
    return { systemId: "system-kaail", anchorBodyId: "station-herd-sanctuary",
      location: "Sanctuaire de Harde · mémoire de Kwei" };
  if (prey.source === "avpr-scout-ship")
    return { systemId: "system-acheron", anchorBodyId: "station-acheron-orbital-city",
      location: "Cité Acheron · salle d'archives AVP-R" };
  return { systemId: "system-serekh", anchorBodyId: "station-pilgrim-relay",
    location: "Relais du Pèlerin · archives des trophées" };
};
const referenceFor = (prey: TrophyWallPreyV5): SpaceHuntReferenceV4 => {
  switch (prey.source) {
    case "lost-tribe-predator-2": return "predator-2";
    case "avpr-scout-ship": return "avpr-2007";
    case "badlands-kwei-ship": return "badlands";
    case "primal-hunt-ancient-room": return "avp2-primal-hunt";
  }
};
const hostFor = (enemyId: string): MissionId => {
  const name = enemyId.split("--")[0];
  switch (name) {
    case "oseris-iv": return "jungle-vey";
    case "nivalis-k": return "ice-cryostalker";
    case "cinder-12": return "volcano-bad-blood";
    case "naraka-delta": return "swamp-hydra";
    case "serekh-9": return "desert-sandmaw";
    case "pelagos-m": return "ocean-leviathan";
    case "mycora-v": return "fungal-hivemind";
    default: return "ruins-ancient-guardian";
  }
};
const releaseYearFor = (prey: TrophyWallPreyV5): number | null => {
  if (prey.source === "lost-tribe-predator-2") return 1997; // film setting, not 1990 release
  return null; // release date != historical era of the recovered skull
};

export const TROPHY_WALL_HUNTS_V5: readonly SpaceHuntSiteV4[] =
  TROPHY_WALL_PLAYABLE_ANALOGUES_V5.map(prey => {
    const original = locationFor(prey);
    return {
      id: "sh-wall-" + prey.id,
      title: "Origine d'un crâne · " + prey.skullLabel,
      systemId: original.systemId,
      anchorBodyId: original.anchorBodyId,
      kind: "memory",
      hostMissionId: hostFor(prey.playableAnalogue!),
      waveSpeciesId: prey.playableAnalogue!,
      bossSpeciesId: prey.playableAnalogue!,
      description: "Simulation de morphologie tirée du trophée « " + prey.skullLabel +
        " ». " + prey.evidence +
        " La proie vivante jouable est un analogue original V8, et non une espèce du film officiellement identifiée.",
      location: original.location,
      objective: "Relever la biométrie, affronter l'analogue dans un biotope reconstitué, puis extraire les dernières données.",
      reference: referenceFor(prey),
      referenceYear: releaseYearFor(prey),
      difficulty: prey.threat,
      original: true,
      trophySkullId: prey.id,
    };
  });

export const TROPHY_WALL_PREY_HUNT_COVERAGE_V5 = Object.freeze({
  sourceCollections: Object.values(TROPHY_WALL_SOURCE_META_V5).length,
  skullEntries: TROPHY_WALL_PREY_V5.length,
  playableOriginalAnalogues: TROPHY_WALL_HUNTS_V5.length,
  archiveOnly: TROPHY_WALL_PREY_V5.length - TROPHY_WALL_PLAYABLE_ANALOGUES_V5.length,
});
