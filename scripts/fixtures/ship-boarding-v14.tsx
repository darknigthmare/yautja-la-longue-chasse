import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import SpaceTravelBoardingHandoffV1 from "../../app/game/SpaceTravelBoardingHandoffV1";
import type { HuntPersistencePayload } from "../../app/game/HuntCanvas";
import { defaultSave, loadSaveWithStatus, writeSaveWithStatus } from "../../app/game/save";
import type { SaveGame } from "../../app/game/types";
import { createShipBoardingV1, type ShipBoardingResultV1 } from "../../app/game/systems/shipBoardingV1";
import { prepareShipBoardingNativeCheckpointV14 } from "../../app/game/systems/shipBoardingCampaignCheckpointV14";
import type { BoardingNativeConfigurationV14, ShipBoardingNativeResumeV14 } from "../../app/game/systems/shipBoardingNativeResumeV14";
import type { BoardingNativeActorsV13, BoardingNativeSessionV13 } from "../../app/game/systems/shipBoardingNativeSessionV13";
import type { BoardingApproachV2 } from "../../app/game/systems/shipBoardingResolutionV2";
import { actSpaceRoutesV159, pendingSpaceIncidentV159, spacePersonalShipV159 } from "../../app/game/systems/spaceRoutesV159";
import { pendingSpaceTravelContactV1, resolveSpaceTravelContactV1 } from "../../app/game/systems/spaceTravelBoardingV1";
import { actShipAcquisitionV89, SHIP_ACQUISITION_BINDING_V89, shipAcquisitionSceneFactsV89 } from "../../app/game/systems/shipAcquisitionV89";
import { shipAcquisitionAuthorityV161 } from "../../app/game/systems/shipReceiptV161";

/** Real Handoff, native Canvas, campaign checkpoint owner and campaign storage.
 * Acquisition/route reducers establish an actual pending contact. Combat poses
 * and the supplied triad are controlled; this does not certify recruitment,
 * GameClient journal/roster settlement or a fully played campaign encounter. */
const scenario = new URLSearchParams(location.search).get("scenario") ?? "outbound";
const owner = "2026-12-08T10:00:00.024Z";
const saveKey = "boarding-native-v14-browser-campaign";
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));

function campaignAtContact(): SaveGame {
  let save = defaultSave(owner);
  save.profile.honor = 250;
  save.profile.rankId = "blooded";
  save.profile.clanMarks = 100;
  save.settings.difficultyId = "hunter";
  const context = { save, active: true, focused: true, suspended: false,
    ...shipAcquisitionSceneFactsV89(), authority: shipAcquisitionAuthorityV161(save) };
  let acquired = save.shipAcquisitionV89 ?? null;
  const act = (action: Parameters<typeof actShipAcquisitionV89>[1]) => {
    const result = actShipAcquisitionV89(acquired, action, context);
    if (!result.accepted) throw new Error(result.message);
    acquired = result.state;
  };
  const walk = (x: number) => {
    for (let guard = 0; (acquired?.actor.x ?? SHIP_ACQUISITION_BINDING_V89.spawnX) !== x; guard++) {
      if (guard > 1000) throw new Error("Ship receipt fixture walk did not reach its authored target");
      act({ kind: "walk", direction: x > (acquired?.actor.x ?? SHIP_ACQUISITION_BINDING_V89.spawnX) ? 1 : -1 });
    }
  };
  act({ kind: "intent", option: "A" }); walk(480); act({ kind: "inspect-hull" });
  walk(792); act({ kind: "inspect-load" }); walk(1080); act({ kind: "test-sas" });
  act({ kind: "align-latch", direction: 1 }); act({ kind: "align-latch", direction: 1 });
  act({ kind: "seat-latch" }); act({ kind: "lock-latch" }); act({ kind: "test-sas" });
  walk(144); act({ kind: "report" }); act({ kind: "request-rights" }); walk(SHIP_ACQUISITION_BINDING_V89.entryX);
  save = { ...save, shipAcquisitionV89: acquired };
  const routeContext = { ownerCreatedAt: owner, ship: spacePersonalShipV159(save) };
  if (!routeContext.ship.owned) throw new Error("The campaign must own the real V161 ship receipt");
  const route = (action: Parameters<typeof actSpaceRoutesV159>[1]) => {
    const result = actSpaceRoutesV159(save.spaceRoutesV159, action, routeContext);
    if (!result.accepted) throw new Error(result.message);
    save = { ...save, spaceRoutesV159: result.state };
  };
  route({ kind: "engage", routeId: "route-oseris-cinder" });
  for (let step = 0; save.spaceRoutesV159?.trip; step++) {
    if (step > 20) throw new Error("The first campaign voyage did not finish");
    if (pendingSpaceTravelContactV1(save.spaceRoutesV159, routeContext.ship)) throw new Error("The fixed first voyage should meet no contact");
    route(pendingSpaceIncidentV159(save.spaceRoutesV159 ?? null) ? { kind: "choose", option: 0 } : { kind: "advance" });
  }
  route({ kind: "engage", routeId: "route-cinder-pelagos" });
  for (let step = 0; !pendingSpaceTravelContactV1(save.spaceRoutesV159, routeContext.ship); step++) {
    if (step > 20) throw new Error("The pending boarding contact was not reached");
    route(pendingSpaceIncidentV159(save.spaceRoutesV159 ?? null) ? { kind: "choose", option: 0 } : { kind: "advance" });
  }
  return save;
}

const original = campaignAtContact();
const contact = pendingSpaceTravelContactV1(original.spaceRoutesV159, spacePersonalShipV159(original))!;
const boarding = createShipBoardingV1({ direction: contact.direction, shipClassId: contact.shipClassId,
  seed: contact.seed, enemyName: contact.shipName, approach: "stealth" });
if (contact.contactId !== "ecorcheuse-peau-morte" || contact.seed !== 2393234835 ||
    boarding.errors.length || boarding.captivesV10.length !== 1) throw new Error("The authored campaign boarding fixture changed");

let failWrites = false;
let failDecisionWrites = false;
let decisionWrite = false;
const storage: Storage = {
  get length() { return sessionStorage.length; },
  key: index => sessionStorage.key(index),
  getItem: key => sessionStorage.getItem(key),
  setItem: (key, value) => {
    if (failWrites || failDecisionWrites && decisionWrite) throw new DOMException("Controlled unavailable storage", "QuotaExceededError");
    sessionStorage.setItem(key, value);
  },
  removeItem: key => sessionStorage.removeItem(key),
  clear: () => sessionStorage.clear(),
};
const isReload = scenario === "resume" || scenario === "settled";
const initialWrite = isReload ? null : writeSaveWithStatus(original, storage, saveKey);
if (initialWrite && !initialWrite.persisted) throw new Error("Initial campaign write failed: " + initialWrite.failure);
const loaded = loadSaveWithStatus(storage, saveKey);
if (!loaded.loaded || loaded.save.createdAt !== owner) throw new Error("Campaign did not survive its real load boundary: " + loaded.failure);
let currentSave = loaded.save;
failWrites = scenario === "initial-refusal";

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
type QaState = Omit<BoardingNativeActorsV13, "enemies" | "player"> & {
  player: BoardingNativeActorsV13["player"] & { invulnerability: number };
  arsenal: { difficultyId: string };
  phase: string; paused: boolean; nativeBoardingV13?: boolean; secondWindUsed: boolean; damageTaken: number;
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
type CheckpointInput = { approach: BoardingApproachV2; configuration: BoardingNativeConfigurationV14;
  base: ShipBoardingResultV1 | null; persistence: HuntPersistencePayload };
let firstInput: CheckpointInput | null = null;
let lastInput: CheckpointInput | null = null;
let externalBytes: string | null = null;

const qa = {
  scenario, loadedCampaign: loaded.loaded, clonedPropRenders: 0, suspended: 0,
  samples: [] as { phase: string; elapsed: number; valid: boolean; accepted: boolean; failure: string | null }[],
  terminalSamples: [] as { result: ShipBoardingResultV1; accepted: boolean; failure: string | null; native: unknown }[],
  finished: [] as ShipBoardingResultV1[], sounds: [] as string[],
  latest: (currentSave.spaceBoardingResumeV4 ?? null) as ShipBoardingNativeResumeV14 | null,
  fixture: { owner, contact, seed: boarding.briefing.seed, levelId: boarding.level.id,
    worldWidth: boarding.level.world.width, captiveId: boarding.captivesV10[0].id,
    shipReceipt: spacePersonalShipV159(currentSave), approach: "stealth" },
  setWriteFailure(value: boolean) { failWrites = value; },
  setDecisionWriteFailure(value: boolean) { failDecisionWrites = value; },
  rememberIdentity() { originalCanvas = liveCanvas(); originalState = state(); },
  identity() { return { canvas: originalCanvas === liveCanvas(), game: originalState === state() }; },
  observe() {
    const game = state();
    return clone({ elapsed: game.elapsed, phase: game.phase, paused: game.paused, native: game.nativeBoardingV13,
      blocked: game.boardingCheckpointBlockedV13 === true, secondWindUsed: game.secondWindUsed, damageTaken: game.damageTaken,
      player: game.player, arsenal: game.arsenal, session: game.boardingReturnV13 ?? null, enemies: game.enemies,
      projectiles: game.projectiles, crew: game.insertion.companions, captives: game.boardingCaptivesV10 ?? [] });
  },
  disk() {
    const serialized = storage.getItem(saveKey);
    if (!serialized) throw new Error("Durable campaign disappeared");
    const save = JSON.parse(serialized) as SaveGame;
    return clone({ owner: save.createdAt, checkpoint: save.spaceBoardingResumeV4 ?? null,
      routes: save.spaceRoutesV159, clanMarks: save.profile.clanMarks,
      pending: pendingSpaceTravelContactV1(save.spaceRoutesV159, spacePersonalShipV159(save)) });
  },
  stageCombat() {
    const game = state();
    if (game.boardingReturnV13) throw new Error("Combat arrangement must happen before the decision");
    const guard = game.enemies.find(enemy => enemy.alive && enemy !== game.boss);
    if (!guard) throw new Error("The authored boarding has no living guard");
    for (const enemy of game.enemies) enemy.attackCooldown = 60;
    Object.assign(guard, { active: true, x: game.player.x + 850, y: game.world.floorY - guard.height,
      patrolLeft: game.player.x + 750, patrolRight: game.player.x + 1050 });
    if (game.insertion.companions[0]) game.insertion.companions[0].health -= 23;
    if (game.boardingCaptivesV10?.[0]) game.boardingCaptivesV10[0].health -= 11;
    game.projectiles.push({ id: 900_014, x: game.world.width / 2, y: (game.world.minY ?? 0) + 64,
      velocityX: 30, velocityY: 0, radius: 5, damage: 12, hostile: true, color: "#ffffff",
      life: 120, source: "enemy", weaponId: null, coverGraceSeconds: 0 });
    game.player.invulnerability = 0;
    game.projectiles.push({ id: 900_015, x: game.player.x + game.player.width / 2,
      y: game.player.y + game.player.height / 2, velocityX: 0, velocityY: 0, radius: 7, damage: 17,
      hostile: true, color: "#ffffff", life: 10, source: "enemy", weaponId: null, coverGraceSeconds: 0 });
    game.nextProjectileId = Math.max(game.nextProjectileId, 900_016);
    return clone({ guardId: guard.id, guardX: guard.x, health: game.player.health, damageTaken: game.damageTaken });
  },
  prepareExtraction() {
    const game = state();
    if (game.boardingReturnV13) throw new Error("The native objective is already decided");
    const previous = qa.latest?.nativeV14;
    if (!previous) throw new Error("The objective pose needs an acknowledged outbound archive");
    const previousPlayer = (previous.snapshot.checkpoint as { player: { x: number; y: number } }).player;
    const elapsed = game.elapsed - previous.elapsed;
    const x = game.world.extraction.x - game.player.width / 2;
    const y = game.world.extraction.y - game.player.height;
    // Controlled objective setup still respects the production displacement
    // lease. Let the real clock advance; never forge elapsed or disable checks.
    if (Math.abs(x - previousPlayer.x) > 2000 * elapsed + 120 ||
        Math.abs(y - previousPlayer.y) > 1500 * elapsed + 220) return false;
    game.phase = "extraction";
    game.boss.health = 0; game.boss.alive = false;
    game.trophyCarried = true;
    game.trophyClaim = { id: "boarding-v14-browser-qa-claim", definitionId: boarding.mission.trophy.id,
      targetName: boarding.mission.boss.name, targetKind: "human", partId: "skull", condition: "intact", quality: "pristine" };
    game.trophyVictory = null; game.dropShip = null;
    Object.assign(game.player, { x, y, velocityX: 0, velocityY: 0, grounded: true, climbing: false });
    for (const enemy of game.enemies) enemy.attackCooldown = 60;
    return true;
  },
  fatalNativeHit() {
    const game = state();
    game.secondWindUsed = true; game.player.invulnerability = 0;
    game.projectiles.push({ id: 900_016, x: game.player.x + game.player.width / 2,
      y: game.player.y + game.player.height / 2, velocityX: 0, velocityY: 0, radius: 10,
      damage: game.player.maxHealth * 3, hostile: true, color: "#ffffff", life: 10,
      source: "enemy", weaponId: null, coverGraceSeconds: 0 });
    game.nextProjectileId = Math.max(game.nextProjectileId, 900_017);
  },
  verifyOwnerRefusals() {
    if (!firstInput || !lastInput || !qa.latest) throw new Error("Live accepted checkpoints are required");
    const before = storage.getItem(saveKey), input = lastInput;
    const prepare = (save: SaveGame, useContact = contact, useInput = input) =>
      prepareShipBoardingNativeCheckpointV14(save, useContact, useInput.approach, useInput.configuration, useInput.base, useInput.persistence);
    const foreign = clone(currentSave);
    (foreign.spaceBoardingResumeV4 as ShipBoardingNativeResumeV14).ownerCreatedAt = "2026-12-07T10:00:00.000Z";
    const changedConfiguration = clone(input);
    changedConfiguration.configuration.difficulty = "elder";
    const settled = clone(currentSave);
    if (!settled.spaceRoutesV159?.trip) throw new Error("The contact must still own its voyage");
    settled.spaceRoutesV159.trip.legsDone++;
    const cases = { foreignArchive: prepare(foreign) === null,
      wrongContact: prepare(currentSave, { ...contact, seed: contact.seed + 1 }) === null,
      staleFrame: prepare(currentSave, contact, firstInput) === null,
      changedConfiguration: prepare(currentSave, contact, changedConfiguration) === null,
      settledContact: prepare(settled) === null };
    return { ...cases, durableBytesUnchanged: before === storage.getItem(saveKey) };
  },
  injectExternalWrite() {
    const bytes = sessionStorage.getItem(saveKey);
    if (!bytes) throw new Error("A durable campaign is required before the other-tab write");
    const external = JSON.parse(bytes) as SaveGame;
    external.profile.hunterName = "Modification confirmée dans une autre session";
    external.updatedAt = "2026-12-08T12:00:00.000Z";
    externalBytes = JSON.stringify(external);
    sessionStorage.setItem(saveKey, externalBytes);
    return { changed: externalBytes !== bytes };
  },
  externalWritePreserved() { return externalBytes !== null && sessionStorage.getItem(saveKey) === externalBytes; },
};
(window as unknown as { __HUNT_QA_EXPOSE__: boolean; qa: typeof qa }).__HUNT_QA_EXPOSE__ = true;
(window as unknown as { qa: typeof qa }).qa = qa;

function Fixture() {
  const [frame, setFrame] = useState({ save: clone(currentSave), resume: qa.latest });
  const [open, setOpen] = useState(scenario !== "settled");
  const checkpoint = (approach: BoardingApproachV2, configuration: BoardingNativeConfigurationV14,
    base: ShipBoardingResultV1 | null, persistence: HuntPersistencePayload) => {
    const input = clone({ approach, configuration, base, persistence });
    firstInput ??= input;
    lastInput = input;
    const checked = prepareShipBoardingNativeCheckpointV14(currentSave, contact, approach, configuration, base, persistence);
    decisionWrite = checked?.nativeV14.phase === "decision";
    const written = checked ? writeSaveWithStatus({ ...currentSave, spaceBoardingResumeV4: checked }, storage, saveKey) : null;
    decisionWrite = false;
    const accepted = written?.persisted === true;
    qa.samples.push({ phase: checked?.nativeV14.phase ?? (base ? "decision/return" : "hunt"),
      elapsed: persistence.elapsed, valid: !!checked, accepted, failure: written?.failure ?? (checked ? null : "owner-refused") });
    if (written?.persisted && checked) {
      currentSave = written.save;
      qa.latest = checked;
      qa.clonedPropRenders++;
      setFrame({ save: clone(currentSave), resume: clone(checked) });
    }
    return accepted;
  };
  const result = (outcome: ShipBoardingResultV1) => {
    const native = liveCanvas()?.__huntQaState ? qa.observe() : null;
    const resolved = resolveSpaceTravelContactV1(currentSave.spaceRoutesV159, currentSave.profile.clanMarks,
      { kind: "boarding", contactId: contact.contactId, tripId: contact.tripId, result: outcome },
      { ownerCreatedAt: currentSave.createdAt, ship: spacePersonalShipV159(currentSave) });
    const written = resolved.accepted ? writeSaveWithStatus({ ...currentSave, spaceRoutesV159: resolved.state,
      profile: { ...currentSave.profile, clanMarks: resolved.clanMarks }, spaceBoardingResumeV4: null }, storage, saveKey) : null;
    qa.terminalSamples.push({ result: clone(outcome), accepted: written?.persisted === true,
      failure: written?.failure ?? (resolved.accepted ? null : "contact-refused"), native });
    if (written?.persisted) { currentSave = written.save; qa.latest = null; }
    return written?.persisted === true;
  };
  return <main data-qa-scenario={scenario}>
    {open ? <SpaceTravelBoardingHandoffV1 contact={contact}
      hunter={{ loadout: frame.save.loadout, inventory: frame.save.inventory, appearance: frame.save.appearance,
        difficulty: scenario === "resume" ? "elder" : frame.save.settings.difficultyId,
        controlBindings: frame.save.settings.controlBindings, reducedGore: true, screenShake: false,
        playerShipId: spacePersonalShipV159(frame.save).shipId ?? undefined,
        boardingCrewCandidatesV6: ["karhek", "saketh"], onSound: sound => qa.sounds.push(sound) }}
      resume={frame.resume} onNativeCheckpointV14={checkpoint} onNativeResult={result}
      onExit={() => { qa.suspended++; setOpen(false); }}
      onComplete={outcome => { qa.finished.push(clone(outcome)); setOpen(false); }} />
      : <section data-qa-suspended data-qa-campaign-settled={scenario === "settled"}>
        <h1>{scenario === "settled" ? "Contact réglé dans la campagne" : "Abordage suspendu après écriture confirmée"}</h1>
      </section>}
  </main>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
