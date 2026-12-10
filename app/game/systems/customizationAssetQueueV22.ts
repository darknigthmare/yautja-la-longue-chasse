import { KNOWN_HUNTER_MODULAR_ART_V1 } from "./knownYoungBloodModularArtV1";
import { KNOWN_YOUNG_BLOOD_COMPANIONS_V1 } from "./knownYoungBloodCompanionsV1";
import { ACOLYTE_PROFILES_V1 } from "./acolyteProfilesV1";
import { RARE_HUNT_COMPANIONS_V1 } from "./rareHuntCompanionsV1";
import { HOUND_CATALOGUE_V147 } from "./houndKennelV147";
import { MOBILITY_CATALOGUE } from "./mobility/catalogue";
import { SHIP_CATALOGUE } from "../shipCatalogue";
import { CLAN_SHIP_INTERIOR_ROOMS } from "./clanShipInterior";
import { RESIDENCE_HOUSES_V149, roomsForHouseV149 } from "./residenceV149";

/**
 * V22 — read-only production backlog derived from ACTUAL source registries.
 *
 * An image URL, a fallback rig, a concept, or a displayed preview is never
 * proof of a 1:1 validated animated sprite. No save mutation, store purchase,
 * hero recruitment, art fabrication or copyright provenance is implied.
 */
export type CustomizationArtKindV22 =
  "acolyte" | "companion" | "hound" | "mount" | "vehicle" |
  "personal-ship" | "clan-ship" | "house";
export type CustomizationArtStageV22 =
  "identity" | "rig" | "piece" | "animation" | "integration";
export type CustomizationArtStatusV22 =
  "source-review" | "sprite-production" | "technical-review";
export type CustomizationArtPriorityV22 = "P0" | "P1" | "P2";

export interface CustomizationArtTaskV22 {
  id: string;
  ownerId: string;
  ownerName: string;
  kind: CustomizationArtKindV22;
  stage: CustomizationArtStageV22;
  priority: CustomizationArtPriorityV22;
  status: CustomizationArtStatusV22;
  task: string;
  view: string;
  source: string;
  /** A source file link/preview is not necessarily a licensed or reviewed sprite. */
  sourceAsset: string | null;
  /** This registry grants no asset a 1:1 certificate. */
  certified1to1: false;
}

export const CUSTOMIZATION_VIEWS_V22 = [
  "left-profile", "right-profile", "back", "front", "maskless",
] as const;
export const CUSTOMIZATION_MORPHS_V22 = [
  "classic", "elder", "super", "feral", "huntress", "young",
] as const;

const ORIGINAL_ANATOMY_PARTS_V22 = [
  "cranium", "eyes", "mandible-left", "mandible-right", "dreads",
  "biomask", "torso-armor", "arm-left", "arm-right",
  "legs", "backpack", "wristblades",
] as const;
const ORIGINAL_ANIMATIONS_V22 = [
  "idle", "walk", "sprint", "jump", "land", "crouch", "climb",
  "aim", "melee", "injured", "cloak", "mask-on", "mask-off", "extraction",
] as const;
const HOUND_ANIMATIONS_V22 = [
  "idle", "track", "run", "sniff", "attack", "leap", "hurt", "down", "recall",
] as const;
const MOUNT_ANIMATIONS_V22 = [
  "idle", "walk", "run", "jump", "turn", "rear", "fear", "injury", "ride", "dismount",
] as const;
const MACHINE_PARTS_V22 = [
  "body", "drive", "steering", "armor", "cargo", "cooling", "rider-seat",
] as const;
const SHIP_PARTS_V22 = [
  "hull", "cockpit", "engine", "landing-gear", "cargo-bay", "airlock",
  "interior-scale", "damage-layer", "cloaking-layer",
] as const;

/** Stable key protects against counting the same art task twice on rerender. */
function idFor(...parts: readonly string[]): string {
  return parts.map(part => encodeURIComponent(part).replaceAll("%", "_")).join(":");
}

export function customizationAssetQueueV22(): readonly CustomizationArtTaskV22[] {
  const jobs: CustomizationArtTaskV22[] = [];
  const memorials = KNOWN_YOUNG_BLOOD_COMPANIONS_V1.filter(actor => actor.sourceStatus.startsWith("original-memorial"));
  const modularActors = new Set<string>(KNOWN_HUNTER_MODULAR_ART_V1.map(actor => actor.actorId));
  const seen = new Set<string>();
  const add = (
    kind: CustomizationArtKindV22, ownerId: string, ownerName: string,
    stage: CustomizationArtStageV22, priority: CustomizationArtPriorityV22,
    status: CustomizationArtStatusV22, task: string, view: string,
    source: string, sourceAsset: string | null = null,
  ): void => {
    const id = idFor(kind, ownerId, stage, view, task);
    if (seen.has(id)) throw new Error("Duplicate production ticket: " + id);
    seen.add(id);
    jobs.push({
      id, kind, ownerId, ownerName, stage, priority, status, task, view, source,
      sourceAsset, certified1to1: false,
    });
  };

  // Each known source actor gets a unique look, matching its own film/game.
  // Source characters and memorial heirs must NEVER share a new ownership ID.
  for (const actor of KNOWN_HUNTER_MODULAR_ART_V1) {
    const memorial = memorials.find(profile => profile.id === actor.actorId);
    const ownerName = memorial?.name ?? actor.actorId;
    const source = memorial ? "Original memorial character / knownYoungBloodCompanionsV1; historical reference: " + memorial.sourceCharacter : actor.source;
    if (memorial) add("companion", actor.actorId, ownerName, "identity", "P0", "source-review",
      "Approve the original successor's own design and modular requirements", "reference", source);
    for (const morph of CUSTOMIZATION_MORPHS_V22) {
      add("companion", actor.actorId, ownerName, "rig", "P0",
        "technical-review", "Actor-specific anchors / anatomy: " + morph,
        morph, source);
    }
    for (const part of actor.parts) {
      for (const view of CUSTOMIZATION_VIEWS_V22) {
        const ready = Boolean(part.sourceAssetPath && part.sourceScale &&
          part.sourcePerspective && typeof part.pivotX === "number" && Number.isFinite(part.pivotX) &&
          typeof part.pivotY === "number" && Number.isFinite(part.pivotY) && part.frameCount > 0);
        add("companion", actor.actorId, ownerName, "piece", "P0",
          ready ? "technical-review" : "sprite-production",
          "Separate part: " + part.id + " / attach " + part.attachment, view, source,
          part.sourceAssetPath);
      }
    }
    for (const action of actor.actions)
      for (const view of CUSTOMIZATION_VIEWS_V22)
        add("companion", actor.actorId, ownerName, "animation", "P0",
          "sprite-production", "Action: " + action, view, source);
    add("companion", actor.actorId, ownerName, "integration", "P0",
      "technical-review", "Game hitboxes, pivots, body scale and gameplay proof",
      "in-game", source);
  }

  // Original successors have their own identity and design work; the source
  // actor's modular blueprint cannot certify a memorial character's body/kit.
  // All these actors already exist. This backlog does not recruit or grant one.
  const originals = [
    ...ACOLYTE_PROFILES_V1.map(actor => ({
      kind: "acolyte" as const, id: actor.id, name: actor.name,
      source: "Original character / acolyteProfilesV1",
    })),
    ...RARE_HUNT_COMPANIONS_V1.map(actor => ({
      kind: "companion" as const, id: actor.id, name: actor.name,
      source: "Original character / rareHuntCompanionsV1",
    })),
    ...memorials.filter(actor => !modularActors.has(actor.id)).map(actor => ({
      kind: "companion" as const, id: actor.id, name: actor.name,
      source: "Original memorial character / knownYoungBloodCompanionsV1; historical reference: " + actor.sourceCharacter,
    })),
  ];
  for (const actor of originals) {
    add(actor.kind, actor.id, actor.name, "identity", "P0",
      "source-review", "Approve original design, silhouette and identity", "reference", actor.source);
    for (const part of ORIGINAL_ANATOMY_PARTS_V22)
      for (const view of CUSTOMIZATION_VIEWS_V22)
        add(actor.kind, actor.id, actor.name, "piece", "P0",
          "sprite-production", "Separated anatomical/gear part: " + part,
          view, actor.source);
    for (const action of ORIGINAL_ANIMATIONS_V22)
      for (const view of CUSTOMIZATION_VIEWS_V22)
        add(actor.kind, actor.id, actor.name, "animation", "P0",
          "sprite-production", "Action: " + action, view, actor.source);
    for (const morph of CUSTOMIZATION_MORPHS_V22)
      add(actor.kind, actor.id, actor.name, "rig", "P0",
        "technical-review", "Original body and attachment calibration: " + morph,
        morph, actor.source);
  }

  // Canine appearances are by catalogue species, never by duplicating every
  // acquired pet or manufacturing a new animal when a coat changes.
  for (const dog of HOUND_CATALOGUE_V147) {
    add("hound", dog.id, dog.name, "identity", "P1",
      "source-review", "Verify breed shape, coat and harness source", "reference",
      "houndKennelV147", dog.imagePath);
    for (const view of ["left-profile", "right-profile", "back", "front"]) {
      add("hound", dog.id, dog.name, "piece", "P1",
        "technical-review", "Independent body, coat and forged-harness attachment",
        view, "huntingHoundsV147 / houndHarnessForgeV18", dog.imagePath);
      for (const action of HOUND_ANIMATIONS_V22)
        add("hound", dog.id, dog.name, "animation", "P1",
          "sprite-production", "Action: " + action, view, "huntingHoundsV147");
    }
  }

  for (const model of MOBILITY_CATALOGUE) {
    if (model.kind === "mount") {
      add("mount", model.id, model.name, "identity", "P1",
        "source-review", "Verify anatomy, recruitment and biome",
        "reference", "mobility/catalogue", model.previewPath);
      for (const view of ["left-profile", "right-profile", "front", "back"]) {
        for (const part of ["body", "saddle", "bridle", "rider-overlay"])
          add("mount", model.id, model.name, "piece", "P1",
            "technical-review", "Independent mount part: " + part,
            view, "mobility/mountsV153 / mountSaddleForgeV19", model.previewPath);
        for (const action of MOUNT_ANIMATIONS_V22)
          add("mount", model.id, model.name, "animation", "P1",
            "sprite-production", "Action: " + action, view, "mobility/mountsV153");
      }
    } else {
      add("vehicle", model.id, model.name, "identity", "P1",
        "source-review", "Audit source and real ownership per chassis",
        "reference", "mobility/catalogue / chassisV21", model.previewPath);
      for (const view of ["left-profile", "right-profile", "front", "back"]) {
        for (const part of MACHINE_PARTS_V22)
          add("vehicle", model.id, model.name, "piece", "P1",
            "technical-review", "Chassis/module layer: " + part,
            view, "mobility/ledger / vehicleLiveryV20 / chassisV21", model.previewPath);
        for (const action of ["idle", "accelerate", "brake", "turn", "damage"])
          add("vehicle", model.id, model.name, "animation", "P1",
            "sprite-production", "Action: " + action, view, "mobility/controller");
      }
    }
  }

  // Ship models and actual owned hulls are distinct. These are MODEL-level
  // tasks; never evidence of a personally acquired ship or its passengers.
  for (const ship of SHIP_CATALOGUE) {
    const kind = ship.id === "avp-predator-mothership" ? "clan-ship" : "personal-ship";
    add(kind, ship.id, ship.name, "identity", "P1",
      "source-review", "Validate silhouette, scale and media provenance",
      "reference", "shipCatalogue / shipAppearance");
    for (const view of ["left-profile", "right-profile", "top", "front", "back"]) {
      for (const part of SHIP_PARTS_V22)
        add(kind, ship.id, ship.name, "piece", "P1",
          "technical-review", "Hull/component: " + part,
          view, "shipCatalogue / shipInteriorPlanV5");
      for (const action of ["approach", "thrust", "brake", "dock", "undock", "damage", "escape"])
        add(kind, ship.id, ship.name, "animation", "P1",
          "sprite-production", "Motion/FX: " + action, view, "spaceRoutesV159");
    }
  }
  // Collective ship rooms are not purchasable personal cabins.
  for (const room of Object.values(CLAN_SHIP_INTERIOR_ROOMS)) {
    add("clan-ship", "avp-predator-mothership", room.label, "integration", "P1",
      "technical-review", "Physical room services, occupants and transitions",
      room.id, "clanShipInterior / companionResidence");
  }

  for (const house of RESIDENCE_HOUSES_V149) {
    add("house", house.id, house.title, "identity", "P2",
      "source-review", "Match actual region, building and property rights",
      "reference", "residenceV149");
    for (const view of ["exterior", "interior", "roof", "dusk"]) {
      add("house", house.id, house.title, "piece", "P2",
        "technical-review", "House layout and environmental lighting",
        view, "residenceV149");
    }
    for (const room of roomsForHouseV149(house.id))
      add("house", house.id, house.title, "integration", "P2",
        "technical-review", "Furniture slots and movement: " + room.id,
        room.id, "residenceV149 / residenceForgeV1");
  }

  return jobs;
}

export function customizationArtQueueSummaryV22(
  jobs: readonly CustomizationArtTaskV22[] = customizationAssetQueueV22(),
) {
  const kinds: readonly CustomizationArtKindV22[] = [
    "acolyte", "companion", "hound", "mount", "vehicle",
    "personal-ship", "clan-ship", "house",
  ];
  return {
    tickets: jobs.length,
    owners: new Set(jobs.map(entry => entry.kind + ":" + entry.ownerId)).size,
    byKind: Object.fromEntries(kinds.map(kind =>
      [kind, jobs.filter(entry => entry.kind === kind).length])) as
        Record<CustomizationArtKindV22, number>,
    production: jobs.filter(entry => entry.status === "sprite-production").length,
    sourceReview: jobs.filter(entry => entry.status === "source-review").length,
    technicalReview: jobs.filter(entry => entry.status === "technical-review").length,
    certified1to1: jobs.filter(entry => entry.certified1to1).length,
  };
}

export function findCustomizationAssetTasksV22(
  jobs: readonly CustomizationArtTaskV22[],
  options: {
    query?: string; kind?: CustomizationArtKindV22; status?: CustomizationArtStatusV22;
    stage?: CustomizationArtStageV22;
  } = {},
): CustomizationArtTaskV22[] {
  const q = (options.query ?? "").trim().toLocaleLowerCase("fr");
  return jobs.filter(item =>
    (!options.kind || item.kind === options.kind) &&
    (!options.status || item.status === options.status) &&
    (!options.stage || item.stage === options.stage) &&
    (!q || [item.ownerId, item.ownerName, item.task, item.source, item.view, item.id]
      .some(value => value.toLocaleLowerCase("fr").includes(q))));
}
