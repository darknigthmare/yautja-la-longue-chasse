import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import ShipBoardingV1 from "../../app/game/ShipBoardingV1";
import type { HuntPersistencePayload } from "../../app/game/HuntCanvas";
import { defaultSave } from "../../app/game/save";
import { createShipBoardingV1, type ShipBoardingResultV1 } from "../../app/game/systems/shipBoardingV1";
import { captureShipBoardingNativeResumeV13, type ShipBoardingNativeResumeV13 } from "../../app/game/systems/shipBoardingNativeResumeV13";
import type { BoardingNativeActorsV13, BoardingNativeSessionV13 } from "../../app/game/systems/shipBoardingNativeSessionV13";

/** An isolated real host, not a played campaign encounter. Only body/objective
 * poses are arranged; every decision, hold, pickup and pause uses the real UI. */
const scenario = new URLSearchParams(location.search).get("scenario") ?? "continuity";
const owner = "2026-12-08T10:00:00.000Z";
const original = defaultSave(owner);
const boarding = createShipBoardingV1({ direction: "attack", shipClassId: "barge-ecorcheuse", seed: 5, approach: "stealth" });
if (boarding.errors.length || boarding.captivesV10.length !== 1) throw new Error("Authored boarding fixture changed");
const contact = { tripId: "voyage-v159-4", contactId: "browser-qa-native-barge",
  routeId: "route-oseris-cinder", atLeg: 2, shipClassId: "barge-ecorcheuse", seed: boarding.briefing.seed };
const reloadKey = "boarding-native-v13-browser-qa";
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

interface QaEnemy {
  id: string; x: number; y: number; width: number; height: number;
  active: boolean; alive: boolean; health: number; attackCooldown: number;
  velocityX: number; patrolLeft: number; patrolRight: number;
}
interface QaProjectile {
  id: number; x: number; y: number; velocityX: number; velocityY: number;
  radius: number; damage: number; hostile: boolean; color: string;
  life: number; source: "enemy"; weaponId: null; coverGraceSeconds: number;
}
type QaState = Omit<BoardingNativeActorsV13, "enemies"> & {
  phase: string; paused: boolean; nativeBoardingV13?: boolean;
  boardingReturnV13?: BoardingNativeSessionV13; boardingCheckpointBlockedV13?: boolean;
  enemies: QaEnemy[]; projectiles: QaProjectile[]; nextProjectileId: number;
  boss: { health: number; alive: boolean }; trophyCarried: boolean; trophyClaim: unknown;
  trophyVictory: unknown; dropShip: unknown;
};
type QaCanvas = HTMLCanvasElement & { __huntQaState?: QaState };
const liveCanvas = () => [...document.querySelectorAll<QaCanvas>("canvas")].find(canvas => canvas.__huntQaState)!;
const state = () => {
  const game = liveCanvas()?.__huntQaState;
  if (!game) throw new Error("The production QA hook has not exposed HuntCanvas yet");
  return game;
};
let originalCanvas: QaCanvas | null = null;
let originalState: QaState | null = null;
let reloadArchive: ShipBoardingNativeResumeV13 | null = null;
if (scenario === "resume") {
  const serialized = sessionStorage.getItem(reloadKey);
  if (!serialized) throw new Error("A native archive must be captured before the reload scenario");
  reloadArchive = JSON.parse(serialized) as ShipBoardingNativeResumeV13;
}

const qa = {
  scenario, accept: true, terminalAccepted: true, clonedPropRenders: 0,
  samples: [] as { phase: string; decision: string | null; elapsed: number; valid: boolean; accepted: boolean }[],
  finished: [] as ShipBoardingResultV1[], sounds: [] as string[],
  terminalSamples: [] as { result: ShipBoardingResultV1; accepted: boolean }[],
  latest: reloadArchive,
  fixture: { seed: boarding.briefing.seed, levelId: boarding.level.id, worldWidth: boarding.level.world.width,
    captiveId: boarding.captivesV10[0].id, platforms: boarding.level.world.platforms.length,
    ladders: boarding.level.world.climbables.length, contact },
  rememberIdentity() { originalCanvas = liveCanvas(); originalState = state(); },
  identity() { return { canvas: originalCanvas === liveCanvas(), game: originalState === state() }; },
  observe() {
    const game = state();
    return clone({ elapsed: game.elapsed, phase: game.phase, paused: game.paused,
      native: game.nativeBoardingV13, blocked: game.boardingCheckpointBlockedV13 === true,
      player: game.player, session: game.boardingReturnV13 ?? null,
      enemies: game.enemies, projectiles: game.projectiles,
      crew: game.insertion.companions, captives: game.boardingCaptivesV10 ?? [] });
  },
  prepareExtraction() {
    const game = state();
    if (game.boardingReturnV13) throw new Error("Fixture preparation is only allowed before the native decision");
    game.phase = "extraction";
    game.boss.health = 0; game.boss.alive = false;
    game.trophyCarried = true;
    game.trophyClaim = { id: "boarding-browser-qa-claim", definitionId: boarding.mission.trophy.id,
      targetName: boarding.mission.boss.name, targetKind: "human", partId: "skull", condition: "intact", quality: "pristine" };
    game.trophyVictory = null; game.dropShip = null;
    Object.assign(game.player, { x: game.world.extraction.x - game.player.width / 2,
      y: game.world.extraction.y - game.player.height, velocityX: 0, velocityY: 0, grounded: true, climbing: false });
    // Keep an actual guard and a controlled shot alive across the handoff.
    // A long cooldown isolates UI holds without replacing any enemy agent.
    for (const enemy of game.enemies) enemy.attackCooldown = 60;
    const guard = game.enemies.find(enemy => enemy.alive);
    if (guard) {
      guard.active = true; guard.x = Math.max(100, game.player.x - 600);
      guard.y = game.world.floorY - guard.height;
      guard.patrolLeft = Math.max(0, guard.x - 100); guard.patrolRight = guard.x + 150;
    }
    game.projectiles.push({ id: 900_013, x: game.world.width / 2, y: (game.world.minY ?? 0) + 64,
      velocityX: 80, velocityY: 0, radius: 5, damage: 12, hostile: true, color: "#ffffff",
      life: 60, source: "enemy", weaponId: null, coverGraceSeconds: 0 });
    game.nextProjectileId = Math.max(game.nextProjectileId, 900_014);
    for (const [index, actor] of (game.boardingCaptivesV10 ?? []).entries()) {
      Object.assign(actor, { x: Math.max(20, game.player.x - 400 - index * 80),
        y: game.world.floorY - actor.height, velocityX: 0, velocityY: 0, grounded: true });
      if (scenario.startsWith("carry")) { actor.health = 0; actor.status = "downed"; }
    }
    if (scenario.startsWith("carry")) for (const [index, member] of game.insertion.companions.entries()) {
      Object.assign(member, { x: game.player.x - 30 - index * 100, y: game.world.floorY - member.height,
        velocityX: 0, velocityY: 0, grounded: true, climbing: false, order: "hold" });
      if (index === 0) { member.health = 0; member.status = "downed"; }
    }
  },
  placePlayer(target: "hatch" | "console") {
    const game = state(), escape = game.boardingReturnV13?.escape;
    if (!escape) throw new Error("Native return must exist before staging a console/hatch pose");
    const centerX = target === "hatch" ? game.insertion.origin.x : game.world.width - (escape.armingAt - 24);
    Object.assign(game.player, { x: centerX - game.player.width / 2, y: game.world.floorY - game.player.height,
      velocityX: 0, velocityY: 0, grounded: true, climbing: false });
  },
  placeCaptiveNearPlayer() {
    const game = state();
    for (const actor of game.boardingCaptivesV10 ?? []) Object.assign(actor, {
      x: game.player.x + game.player.width / 2 - actor.width / 2,
      y: game.world.floorY - actor.height, velocityX: 0, velocityY: 0, grounded: true,
    });
  },
  saveForReload() {
    if (!qa.latest) throw new Error("No accepted production native checkpoint to reload");
    sessionStorage.setItem(reloadKey, JSON.stringify(qa.latest));
    return clone(qa.latest);
  },
};
(window as unknown as { __HUNT_QA_EXPOSE__: boolean; qa: typeof qa }).__HUNT_QA_EXPOSE__ = true;
(window as unknown as { qa: typeof qa }).qa = qa;

function Fixture() {
  const [frame, setFrame] = useState({ save: clone(original), resume: reloadArchive });
  const checkpoint = (base: ShipBoardingResultV1, persistence: HuntPersistencePayload) => {
    const checked = captureShipBoardingNativeResumeV13(owner, contact, "stealth", base, persistence);
    const session = persistence.snapshot.checkpoint as unknown as { boardingReturnV13: BoardingNativeSessionV13 };
    const accepted = qa.accept && !!checked;
    qa.samples.push({ phase: session.boardingReturnV13.phase, decision: session.boardingReturnV13.decision,
      elapsed: persistence.elapsed, valid: !!checked, accepted });
    if (accepted) {
      qa.latest = checked;
      qa.clonedPropRenders++;
      // Reproduce GameClient's durable transaction: fresh parent objects must
      // not restart the one live native simulation or remount its Canvas.
      setFrame(current => ({ save: clone(current.save), resume: clone(checked) }));
    }
    return accepted;
  };
  return <main data-qa-scenario={scenario}>
    <ShipBoardingV1 direction="attack" shipClassId={contact.shipClassId} seed={contact.seed}
      enemyName="Barge de QA native" playerHullPercent={100}
      boardingCrewCandidatesV6={["karhek", "saketh"]}
      boardingRunIdV6={"boarding-v6:" + contact.tripId + ":" + contact.contactId}
      loadout={frame.save.loadout} inventory={frame.save.inventory} appearance={frame.save.appearance}
      difficulty="hunter" controlBindings={frame.save.settings.controlBindings}
      reducedGore screenShake={false} resume={frame.resume}
      onNativeCheckpoint={checkpoint} onSound={sound => qa.sounds.push(sound)}
      onNativeResult={result => {
        qa.terminalSamples.push({ result: clone(result), accepted: qa.terminalAccepted });
        return qa.terminalAccepted;
      }}
      onComplete={result => qa.finished.push(clone(result))} />
  </main>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
