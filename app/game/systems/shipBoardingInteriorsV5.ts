import {
  createShipBoardingV1,
  type ShipBoardingRequestV1, type ShipBoardingV1,
} from "./shipBoardingV1";
import { validateHuntCustomLevelV1, type HuntCustomLevelV1, type HuntTerrainPrimitiveV1 } from "./huntCustomLevelV1";
import {
  validateShipInteriorPlanV5,
  type ShipInteriorPlanV5, type BoardingRoomKindV5, type BoardingFixtureKindV5,
  type BoardingRoomV5, type BoardingFixtureV5,
} from "./shipInteriorPlanV5";
import type { WorldPlatform, WorldClimbable, CoverNode } from "./worldBlueprints";
import { applyShipBoardingCrewV6 } from "./shipBoardingEcologyV6";

/**
 * Extended, ACTUAL geometry and scene plans for ship boarding.
 * Reuses V1's deterministic source-room order and live enemy wave mechanics;
 * adds physical raised walkways, ladders and covers per compartment.
 * Other fixtures are drawn in the game but NOT fake solid locked doors.
 *
 * The original V1 factory is left stable for preexisting saved combat runs.
 * All new actual boarding screens use this richer layout and validated IDs.
 */
export interface DeepShipBoardingV5 extends ShipBoardingV1 {
  interior: ShipInteriorPlanV5;
}

const roomKindFor = (
  source: string, part: number, direction: "attack" | "defence", classId: string,
): BoardingRoomKindV5 => {
  switch (source) {
    case "airlock": case "breach": return "airlock";
    case "exit-airlock": return "extraction";
    case "quarters": return part ? "medbay" : "crew";
    case "corridor": return part === 2 ? "medbay" : part === 1 ? "armory" : "corridor";
    case "crawlway": return part ? "maintenance" : "engineering";
    case "cargo-bay": return part === 2
      ? classId === "fregate-braise" ? "brig" : "trophy"
      : part === 1 ? "hangar" : "cargo";
    case "engine-room": return "reactor";
    case "trophy-hall": return "trophy";
    case "bridge": return "bridge";
    default: return direction === "defence" ? "brig" : "corridor";
  }
};
const labels: Readonly<Record<BoardingRoomKindV5, string>> = {
  airlock: "Sas de pression", crew: "Quartiers d'équipage", corridor: "Coursive d'accès",
  maintenance: "Conduit de maintenance", hangar: "Hangar de navettes",
  cargo: "Soute de fret", medbay: "Infirmerie",
  armory: "Armurerie du bord", reactor: "Cœur du réacteur",
  bridge: "Passerelle tactique", trophy: "Mausolée des trophées",
  brig: "Cellules sécurisées", engineering: "Maintenance des propulseurs",
  extraction: "Sas de retour",
};
const propsFor = (kind: BoardingRoomKindV5): readonly BoardingFixtureKindV5[] => {
  switch (kind) {
    case "airlock": return ["bulkhead", "pressure-panel", "sensor"];
    case "extraction": return ["bulkhead", "emergency-light", "pressure-panel"];
    case "crew": return ["crew-locker", "cryopod", "sensor"];
    case "corridor": return ["sensor", "duct", "bulkhead"];
    case "maintenance": return ["duct", "repair-rig", "sensor"];
    case "engineering": return ["repair-rig", "duct", "pressure-panel"];
    case "hangar": return ["shuttle", "cargo-crate", "holo-console"];
    case "cargo": return ["cargo-crate", "containment-capsule", "sensor"];
    case "medbay": return ["med-table", "cryopod", "pressure-panel"];
    case "armory": return ["hunting-rack", "crew-locker", "holo-console"];
    case "reactor": return ["reactor-core", "repair-rig", "pressure-panel"];
    case "bridge": return ["holo-console", "sensor", "tribal-glyph"];
    case "trophy": return ["trophy-case", "bone-display", "tribal-glyph"];
    case "brig": return ["containment-capsule", "bulkhead", "sensor"];
  }
};

function createPlanV5(base: ShipBoardingV1): ShipInteriorPlanV5 {
  const rooms: BoardingRoomV5[] = [];
  let cursor = 0;
  base.briefing.decks.forEach((deck, deckIndex) => {
    const canSplit = deck.width >= 700 && deckIndex > 0 &&
      deckIndex < base.briefing.decks.length - 2;
    const thirds = canSplit && (deck.kind === "corridor" || deck.kind === "cargo-bay");
    const parts = thirds ? [0.34, 0.33, 0.33] : canSplit ? [0.53, 0.47] : [1];
    let remainingWidth = deck.width;
    const portions = parts.map((share, part) => {
      const width = part === parts.length - 1 ? remainingWidth : Math.round(deck.width * share);
      remainingWidth -= width;
      return width;
    });
    portions.forEach((width, part) => {
      const kind = roomKindFor(deck.kind, part, base.briefing.direction, base.briefing.shipClassId);
      const heavy = kind === "reactor" || kind === "trophy" || kind === "bridge";
      const room: BoardingRoomV5 = {
        id: "room-" + deckIndex + "-" + part,
        sourceDeck: deck.kind, kind, title: labels[kind],
        startX: cursor, width,
        deckLevel: heavy ? "command" : part === 1 ? "upper" : "lower",
        resistance: heavy ? "heavy" : kind === "armory" || kind === "hangar" ? "medium" : "light",
        atmosphere: kind === "reactor" || kind === "engineering" ? "low-pressure" :
          kind === "cargo" || kind === "brig" ? "contaminated" : "stable",
        objectives: kind === "trophy" ? ["Observer les prises", "Préserver le code Yautja"] :
          kind === "reactor" ? ["Contourner les fuites", "Garder le cœur stable"] :
          kind === "hangar" ? ["Traverser les navettes", "Éviter le tir croisé"] :
          kind === "bridge" ? ["Défaire le chef du bord", "Rejoindre le sas"] :
          kind === "medbay" ? ["Sécuriser les systèmes médicaux"] :
          kind === "airlock" ? ["Contrôler le sas"] : ["Observer la trajectoire ennemie"],
      };
      rooms.push(room);
      cursor += width;
    });
  });
  const fixtures: BoardingFixtureV5[] = [];
  for (const room of rooms) {
    const props = propsFor(room.kind);
    props.forEach((kind, index) => {
      const width = kind === "shuttle" ? 140 : kind === "reactor-core" ? 105 :
        kind === "trophy-case" ? 105 : kind === "holo-console" ? 80 :
        kind === "bulkhead" ? 44 : 70;
      const x = Math.round(room.startX + 25 + index * (room.width - 100) / 3);
      fixtures.push({
        id: room.id + "-fixture-" + index,
        roomId: room.id,
        kind, x, y: kind === "duct" ? 215 :
          kind === "emergency-light" ? 180 : kind === "tribal-glyph" ? 250 : 425,
        width, height: kind === "shuttle" ? 95 : kind === "reactor-core" ? 170 : 115,
        collisionOwner: "visual",
      });
    });
  }
  return {
    version: 1, classId: base.briefing.shipClassId, direction: base.briefing.direction,
    width: base.level.world.width, rooms, fixtures,
    doorways: rooms.slice(0, -1).map((room, index) => {
      // Every fourth middle bulkhead is *actually* sealed and controlled by
      // an upstream pressure plate, with no possible spawn/exit softlock.
      const sealed = index >= 2 && index < rooms.length - 3 && (index + 1) % 4 === 0;
      return {
        x: room.startX + room.width,
        leftRoomId: room.id, rightRoomId: rooms[index + 1].id,
        locked: sealed,
        plateId: sealed ? "sh5-plate-" + index : null,
      };
    }),
  };
}

function addPhysicalCoverAndGalleriesV5(level: HuntCustomLevelV1, plan: ShipInteriorPlanV5): HuntCustomLevelV1 {
  const platforms: WorldPlatform[] = [...level.world.platforms];
  const climbables: WorldClimbable[] = [...level.world.climbables];
  const covers: CoverNode[] = [...level.world.covers];
  for (const [index, room] of plan.rooms.entries()) {
    // All gallery collisions are one-way, leaving the full ground route free.
    // Avoid the first/last rooms and the boss arena to preserve combat timings.
    if (room.kind === "extraction" || room.kind === "airlock" ||
        room.kind === "reactor" || room.kind === "bridge" || room.kind === "trophy")
      continue;
    if (room.width >= 240 && index % 2 === 0) {
      const x = room.startX + Math.max(38, Math.round(room.width * 0.15));
      const y = 362;
      const width = Math.min(175, Math.round(room.width * 0.56));
      if (x + width < room.startX + room.width - 15) {
        platforms.push({
          id: level.id + "-gallery-" + index, x, y, width, height: 22,
          material: "metal", routeId: "ground", collision: "one-way",
          noiseMultiplier: 1.28, trackPersistence: 0.03,
        });
        climbables.push({
          id: level.id + "-ladder-" + index, kind: "ladder",
          x: x + 18, y, width: 34, height: level.world.floorY - y, routeId: "ground",
          climbSpeedMultiplier: 1.05, staminaPerSecond: 2,
          dismounts: [{ x: x + 48, y }],
        });
      }
    }
    if (room.width >= 235 && room.kind !== "medbay" && room.kind !== "crew") {
      const x = room.startX + Math.round(room.width * 0.15);
      covers.push({
        id: level.id + "-bulkhead-cover-" + index,
        x, y: level.world.floorY - 79, width: 90, height: 79,
        routeId: "ground", protection: 0.8, approach: "either", destructible: true,
      });
    }
  }
  // Working gravity lift: x/z world positions overlap the elevated walkway.
  // The combat runtime applies vertical liftSpeed and the actual one-way
  // platform, so the hunter can enter the upper gallery without teleporting.
  const liftPrimitives: HuntTerrainPrimitiveV1[] = plan.rooms.flatMap((room, index): HuntTerrainPrimitiveV1[] => {
    const gallery = platforms.find(item => item.id === level.id + "-gallery-" + index);
    if (!gallery) return [];
    const x = Math.round(gallery.x + 14);
    const width = Math.min(90, gallery.width - 28);
    // Keep previously authored V5/classic hull geometry and checkpoints
    // stable. Full cabins belong to the three newly added original hulls;
    // earlier ship classes retain their existing gravlift mechanics.
    const modernCabin = ["escorte-coloniale", "transport-synth", "brouilleur-renegat"].includes(plan.classId);
    if (modernCabin && index % 2 === 0) return [{
      kind: "ship-cabin-lift" as const,
      id: "sh8-cabin-" + index,
      x, width,
      rise: level.world.floorY - gallery.y,
      periodSeconds: 14,
      travelSeconds: 4,
      dwellSeconds: 3,
      phase: 0,
    }];
    return [{
      kind: "ship-gravlift" as const,
      id: "sh5-lift-" + index,
      x, width,
      height: level.world.floorY - gallery.y + 32,
      lift: 370,
      cycle: { periodSeconds: 9, activeSeconds: 7, phase: index % 3 },
    }];
  });
  // Intermittent breaches in empty/industrial rooms. A repair pressure plate
  // AFTER the leak is required; its completion latches the breach closed.
  const pressurePrimitives: HuntTerrainPrimitiveV1[] = plan.rooms.flatMap((room, index) => {
    if (!["maintenance", "engineering", "cargo", "reactor"].includes(room.kind) ||
        room.width < 340 || room.startX + room.width > level.world.bossArena.x - 60 ||
        room.startX < level.world.spawn.x + 310) return [];
    const x = Math.round(room.startX + Math.max(65, room.width * 0.16));
    const width = Math.min(105, Math.round(room.width * 0.26));
    const plateX = Math.round(x + width + 52);
    if (plateX + 58 >= room.startX + room.width - 15) return [];
    const plateId = "sh5-pressure-" + index;
    return [
      { kind: "vacuum-leak" as const, id: "sh5-breach-" + index,
        x, width, height: 235,
        force: index % 2 ? -310 : 310,
        damagePerSecond: 9 + (index % 3) * 3,
        cycle: { periodSeconds: 11, activeSeconds: 8, phase: 0 },
        sealPlateId: plateId,
      },
      { kind: "pressure-plate" as const, id: plateId, x: plateX, width: 58 },
    ];
  });
  const sealPrimitives: HuntTerrainPrimitiveV1[] = plan.doorways.flatMap((door, index) =>
    door.locked && door.plateId ? [
      {
        kind: "pressure-plate" as const,
        id: door.plateId,
        x: Math.round(door.x - 156),
        width: 58,
      },
      {
        kind: "sealed-door" as const,
        id: "sh5-sealed-" + index,
        x: Math.round(door.x - 26),
        width: 52,
        height: 236,
        plateId: door.plateId,
      },
    ] : []);
  const primitives = [...(level.terrain?.primitives ?? []), ...sealPrimitives,
    ...liftPrimitives, ...pressurePrimitives];
  return {
    ...level,
    world: { ...level.world, platforms, climbables, covers },
    ...(primitives.length ? {
      terrain: { ...level.terrain, primitives },
    } : {}),
    shipInterior: plan,
  };
}

const cache = new Map<string, DeepShipBoardingV5>();
const CACHE_LIMIT = 48;

export function createDeepShipBoardingV5(request: ShipBoardingRequestV1): DeepShipBoardingV5 {
  const base = createShipBoardingV1(request);
  const key = base.level.id + "|" + base.briefing.shipLabel + "|" + base.briefing.direction + "|" + (request.approach ?? "assault");
  const cached = cache.get(key);
  if (cached) return cached;
  const interior = createPlanV5(base);
  const layout = addPhysicalCoverAndGalleriesV5(base.level, interior);
  const crew = applyShipBoardingCrewV6(base.briefing.shipClassId, base.mission, layout);
  const errors = [...base.errors, ...crew.errors, ...validateShipInteriorPlanV5(interior),
    ...validateHuntCustomLevelV1(crew.level, {
      ...base.host,
      waveIds: crew.mission.enemyWaves.map(wave => wave.id),
    })];
  const briefing = { ...base.briefing, bossName: crew.mission.boss.name,
    bossTitle: crew.mission.boss.title,
    objectives: crew.mission.objectives.map(item => ({
      id: item.id, label: item.label, description: item.description,
    })) };
  const result: DeepShipBoardingV5 = { ...base, mission: crew.mission, level: crew.level, briefing, errors, interior };
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value as string);
  cache.set(key, result);
  return result;
}
