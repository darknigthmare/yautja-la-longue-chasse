import { CARGO_LOG_REACH_V19 } from "./shipBoardingCargoLogV19";
import type { WorldBlueprint, WorldRect } from "./worldBlueprints";
import { overlapsSolidPlatform, resolvePlatformMotion } from "./platformCollision";
import { huntInsertionLineOfSight, type HuntInsertionState } from "./huntInsertion";
import { freeBoardingCaptiveV10, type BoardingCaptiveActorV10 } from "./shipBoardingCaptivesV10";
import type { BoardingEscapeInputV2, BoardingEscapeStateV2 } from "./shipBoardingResolutionV2";
import type { BoardingReturnBodyV7 } from "./shipBoardingReturnPhysicsV7";

/** This is metadata around the live HuntCanvas actors, never another world. */
export type BoardingNativeDecisionV13 = "claim" | "leave" | "sabotage" | "withdraw";
export interface BoardingNativeSessionV13 {
  version: 1;
  phase: "decision" | "return";
  outcome: "success" | "abandoned";
  decision: BoardingNativeDecisionV13 | null;
  escape: BoardingEscapeStateV2 | null;
}
export interface BoardingNativeInputV13 extends BoardingEscapeInputV2 {
  copyCargoLog?: boolean;
  /** Renunciation is possible only before physically arming the console. */
  cancelSabotage?: boolean;
  /** Return the current casualty to a real support, without healing or boarding. */
  dropPassenger?: boolean;
  /** Retry a refused durable event; acceptance still leaves an explicit pause. */
  retryCheckpoint?: boolean;
}
export interface BoardingNativeReturnRequestV13 {
  id: number;
  decision: BoardingNativeDecisionV13;
  initial: BoardingEscapeStateV2;
}
export interface BoardingNativePhysicalV13 {
  progress: number;
  atHatch: boolean;
  atFloorConsole: boolean;
  cargoLogVisibleV19?: boolean;
  stationary: boolean;
  integrity: number;
  energyPercent: number;
  cloaked: boolean;
  crewV6: BoardingEscapeStateV2["crewV6"];
  captivesV10: BoardingEscapeStateV2["captivesV10"];
}
interface NativeBodyV13 extends WorldRect {
  velocityX: number;
  velocityY: number;
  grounded: boolean;
  climbing?: boolean;
}
export interface BoardingNativeActorsV13 {
  world: WorldBlueprint;
  player: NativeBodyV13 & {
    health: number; maxHealth: number; energy: number; maxEnergy: number;
    cloaked: boolean; facing: -1 | 1;
  };
  insertion: HuntInsertionState;
  boardingCaptivesV10?: BoardingCaptiveActorV10[];
  enemies: readonly (WorldRect & {
    id: string; kind: "human" | "beast" | "yautja"; archetype: string;
    active: boolean; alive: boolean; boss: boolean;
    health: number; maxHealth: number; damage: number;
  })[];
  elapsed: number;
  boardingRaisedAlertIdsV13?: readonly string[];
  brokenPillarIds?: ReadonlySet<string>;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const center = (body: WorldRect) => ({ x: body.x + body.width / 2, y: body.y + body.height / 2 });
const transported = (status: string | undefined) =>
  status === "carried" || status === "embarked" || status === "left-behind";

export function boardingNativePassengerStatusV13(
  session: BoardingNativeSessionV13 | undefined,
  kind: "crew" | "captive", id: string,
): string | undefined {
  const escape = session?.escape;
  return kind === "crew" ? escape?.crewV6?.find(actor => actor.id === id)?.status
    : escape?.captivesV10?.find(actor => actor.id === id)?.status;
}

/** Carried/boarded people have one physical owner; their normal actor tick is skipped. */
export function boardingNativePassengerOnDeckV13(
  session: BoardingNativeSessionV13 | undefined,
  kind: "crew" | "captive", id: string,
): boolean {
  return !transported(boardingNativePassengerStatusV13(session, kind, id));
}

export function projectBoardingNativeBodyV13(body: NativeBodyV13, width: number): BoardingReturnBodyV7 {
  return {
    x: width - body.x - body.width, y: body.y, width: body.width, height: body.height,
    velocityX: -body.velocityX, velocityY: body.velocityY,
    grounded: body.grounded, climbing: body.climbing ?? false,
  };
}

/** A pickup attaches the observed body; it never heals it or recreates it. */
export function boardingNativeCarriedPoseV13(
  body: Pick<WorldRect, "width" | "height">,
  player: NativeBodyV13, world: Pick<WorldBlueprint, "width" | "floorY" | "minY">,
): Pick<NativeBodyV13, "x" | "y" | "velocityX" | "velocityY" | "grounded" | "climbing"> {
  return {
    x: clamp(player.x + player.width / 2 - body.width / 2, 0, world.width - body.width),
    y: clamp(player.y + player.height - body.height, (world.minY ?? 0) - 500, world.floorY - body.height),
    velocityX: player.velocityX, velocityY: player.velocityY,
    grounded: player.grounded, climbing: player.climbing ?? false,
  };
}

export function boardingNativeAtHatchV13(actors: BoardingNativeActorsV13): boolean {
  const { player, world, insertion } = actors;
  return player.grounded && !player.climbing &&
    Math.abs(player.y + player.height - world.floorY) <= 3 &&
    Math.abs(center(player).x - insertion.origin.x) <= 95;
}

function nativePickupReachV13(body: NativeBodyV13, actors: BoardingNativeActorsV13): boolean {
  const { player, world } = actors;
  if (!player.grounded || player.climbing || !body.grounded || body.climbing ||
      Math.abs(body.y + body.height - player.y - player.height) > 24) return false;
  const a = center(player), b = center(body);
  return Math.hypot(a.x - b.x, a.y - b.y) <= 120 && huntInsertionLineOfSight(a, b, world,
    world.covers.filter(cover => !actors.brokenPillarIds?.has(cover.id)));
}

function nativePassengerAtHatchV13(body: NativeBodyV13, actors: BoardingNativeActorsV13): boolean {
  return body.grounded && !body.climbing &&
    Math.abs(body.y + body.height - actors.world.floorY) <= 3 &&
    Math.abs(center(body).x - actors.insertion.origin.x) <= 145 &&
    huntInsertionLineOfSight(center(actors.player), center(body), actors.world,
      actors.world.covers.filter(cover => !actors.brokenPillarIds?.has(cover.id)));
}

/** Read-only projection. Positions, health and clocks always come from HuntCanvas. */
export function projectBoardingNativeEscapeV13(
  escape: BoardingEscapeStateV2, actors: BoardingNativeActorsV13,
): BoardingEscapeStateV2 {
  const { player, world } = actors;
  const crewV6 = escape.crewV6 === undefined ? undefined : actors.insertion.companions.map(member => {
    const previous = escape.crewV6?.find(actor => actor.id === member.id);
    const status = previous?.status === "carried" && member.health > 0 ? "active" :
      transported(previous?.status) ? previous!.status :
      member.status === "left-behind" ? "left-behind" : member.health <= 0 ? "downed" : "active";
    return {
      id: member.id, at: world.width - center(member).x,
      health: member.health, maxHealth: member.maxHealth,
      // V6 records return movement only; keep the live tactical order untouched.
      order: member.order === "hold" || member.order === "guard" ? "hold" as const : "follow" as const,
      status: status as NonNullable<BoardingEscapeStateV2["crewV6"]>[number]["status"],
      physicalBodyV8: projectBoardingNativeBodyV13(member, world.width), damageRemainderV8: previous?.damageRemainderV8 ?? 0,
    };
  });
  const captivesV10 = escape.captivesV10 === undefined ? undefined :
    (actors.boardingCaptivesV10 ?? []).map(captive => {
      const previous = escape.captivesV10?.find(actor => actor.id === captive.id);
      return {
        id: captive.id, health: captive.health, maxHealth: captive.maxHealth,
        status: transported(previous?.status) ? previous!.status : captive.status,
        body: projectBoardingNativeBodyV13(captive, world.width), damageRemainder: previous?.damageRemainder ?? 0,
      } as NonNullable<BoardingEscapeStateV2["captivesV10"]>[number];
    });
  // All contacts are actual live native agents. No abstract repel or duplicate damage.
  const contacts = actors.enemies.filter(enemy => enemy.active && enemy.alive && !enemy.boss && enemy.health > 0)
    .map(enemy => ({
      id: enemy.id, kind: enemy.kind, archetype: enemy.archetype,
      at: world.width - center(enemy).x, yV9: center(enemy).y, heightV9: enemy.height,
      healthRatio: clamp(enemy.health / enemy.maxHealth, 0, 1), damage: enemy.damage,
      status: escape.status === "docked" ? "evaded" as const : "active" as const,
      encounterSeconds: 0, retaliationSeconds: 0,
    })).slice(0, 30);
  return {
    ...escape, progress: clamp(world.width - center(player).x, 0, world.width),
    hatchAtV13: world.width - actors.insertion.origin.x,
    integrity: clamp(player.health / player.maxHealth * 100, 0, 100),
    hostileAlerts: actors.boardingRaisedAlertIdsV13?.length ?? escape.hostileAlerts,
    energyPercent: clamp(player.energy / player.maxEnergy * 100, 0, 100), cloaked: player.cloaked,
    nativeElapsedV5: actors.elapsed, returnBodyV7: projectBoardingNativeBodyV13(player, world.width),
    ...(crewV6 === undefined ? {} : { crewV6 }), ...(captivesV10 === undefined ? {} : { captivesV10 }),
    contacts,
  };
}

/** Deliberate commands and attachment only. Walking, gravity, AI and damage stay native. */
export function commandBoardingNativePassengersV13(
  escape: BoardingEscapeStateV2, actors: BoardingNativeActorsV13, input: BoardingNativeInputV13,
): BoardingEscapeStateV2 {
  if (escape.hatchSealed || escape.status !== "running") return projectBoardingNativeEscapeV13(escape, actors);
  if (input.releaseCaptive && actors.boardingCaptivesV10) {
    const onDeck = actors.boardingCaptivesV10.filter(captive =>
      !transported(escape.captivesV10?.find(passenger => passenger.id === captive.id)?.status));
    freeBoardingCaptiveV10(onDeck, actors.player, actors.world, actors.brokenPillarIds);
  }
  // A simultaneous hatch interaction must observe the release on this tick.
  const next = projectBoardingNativeEscapeV13(escape, actors);
  if (input.recallCrew) for (const member of actors.insertion.companions) {
    if (member.status === "active") member.order = "follow";
  }
  const crew = next.crewV6?.map(actor => ({ ...actor }));
  const captives = next.captivesV10?.map(actor => ({ ...actor }));
  const carriedCrew = crew?.some(actor => actor.status === "carried");
  const carriedCaptive = captives?.some(actor => actor.status === "carried");
  if (!input.dropPassenger && (input.carryCrew || input.carryCaptive)) {
    if (!carriedCrew && !carriedCaptive) {
      const member = input.carryCrew && crew?.find(actor => actor.status === "downed" &&
        actors.insertion.companions.some(body => body.id === actor.id && nativePickupReachV13(body, actors)));
      const passenger = member || (input.carryCaptive && captives?.find(actor => actor.status === "downed" &&
        actors.boardingCaptivesV10?.some(body => body.id === actor.id && nativePickupReachV13(body, actors))));
      if (passenger) {
        passenger.status = "carried";
        next.event = "Tu portes un blessé. Ramène-le au sas ou dépose-le sur un appui stable.";
      }
    } else if (carriedCrew && input.carryCaptive || carriedCaptive && input.carryCrew) {
      next.event = "Tu portes déjà un blessé. Dépose-le ou embarque-le avant d’en prendre un autre.";
    }
  }
  // Test the attached casualty's own footprint. At the lip of a catwalk the
  // wider hunter can still be grounded while a narrower body has no support.
  function drop(body: NativeBodyV13): "carried" | "downed" {
    const { player, world } = actors;
    if (!player.grounded || player.climbing || Math.abs(player.velocityX) >= 1 ||
        Math.abs(player.velocityY) >= 1 || overlapsSolidPlatform(body, world.platforms) ||
        !resolvePlatformMotion(body, body, world.platforms, world.floorY).grounded) {
      next.event = "Impossible de déposer le blessé ici. Immobilise-toi sur un appui stable.";
      return "carried";
    }
    body.velocityX = 0;
    body.velocityY = 0;
    next.event = "Blessé déposé. Il reste sur ce pont et doit encore rejoindre le sas.";
    return "downed";
  }
  const atHatch = boardingNativeAtHatchV13(actors);
  for (const passenger of crew ?? []) {
    const body = actors.insertion.companions.find(member => member.id === passenger.id)!;
    if (passenger.status === "carried") {
      Object.assign(body, boardingNativeCarriedPoseV13(body, actors.player, actors.world));
      if (input.dropPassenger) { passenger.status = drop(body); continue; }
    }
    if (atHatch && input.interact && (passenger.status === "active" || passenger.status === "carried") &&
        nativePassengerAtHatchV13(body, actors)) passenger.status = "embarked";
    if (atHatch && input.leaveCrew && passenger.status !== "embarked") {
      passenger.status = "left-behind"; body.status = "left-behind";
      body.velocityX = 0; body.velocityY = 0; body.climbing = false;
    }
  }
  for (const passenger of captives ?? []) {
    const body = actors.boardingCaptivesV10!.find(captive => captive.id === passenger.id)!;
    if (passenger.status === "carried") {
      const { x, y, velocityX, velocityY, grounded } = boardingNativeCarriedPoseV13(body, actors.player, actors.world);
      Object.assign(body, { x, y, velocityX, velocityY, grounded });
      if (input.dropPassenger) { passenger.status = drop(body); continue; }
    }
    if (atHatch && input.interact && (passenger.status === "freed" || passenger.status === "carried") &&
        nativePassengerAtHatchV13(body, actors)) passenger.status = "embarked";
    if (atHatch && input.leaveCaptives && passenger.status !== "embarked" && passenger.status !== "dead") {
      passenger.status = "left-behind"; body.velocityX = 0; body.velocityY = 0;
    }
  }
  return projectBoardingNativeEscapeV13({ ...next,
    ...(crew === undefined ? {} : { crewV6: crew }),
    ...(captives === undefined ? {} : { captivesV10: captives }),
  }, actors);
}

export function boardingNativePhysicalV13(
  escape: BoardingEscapeStateV2, actors: BoardingNativeActorsV13,
): BoardingNativePhysicalV13 {
  return {
    progress: escape.progress, atHatch: boardingNativeAtHatchV13(actors),
    cargoLogVisibleV19: !!escape.cargoLogV19 && escape.cargoLogV19.copiedAt === null &&
      Math.abs(escape.progress - escape.cargoLogV19.at) <= CARGO_LOG_REACH_V19 &&
      huntInsertionLineOfSight(center(actors.player),
        { x: actors.world.width - escape.cargoLogV19.at, y: actors.world.floorY - 60 }, actors.world,
        actors.world.covers.filter(cover => !actors.brokenPillarIds?.has(cover.id))),
    atFloorConsole: actors.player.grounded && !actors.player.climbing &&
      Math.abs(actors.player.y + actors.player.height - actors.world.floorY) <= 3,
    stationary: Math.abs(actors.player.velocityX) < 1 && Math.abs(actors.player.velocityY) < 1,
    integrity: escape.integrity, energyPercent: escape.energyPercent, cloaked: escape.cloaked,
    crewV6: escape.crewV6, captivesV10: escape.captivesV10,
  };
}
