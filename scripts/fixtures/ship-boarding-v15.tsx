import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import SpaceTravelBoardingHandoffV1 from "../../app/game/SpaceTravelBoardingHandoffV1";
import type { HuntPersistencePayload } from "../../app/game/HuntCanvas";
import { loadSaveWithStatus, writeSaveWithStatus, reconcileSaveWrite, type SaveWriteResult } from "../../app/game/save";
import type { SaveGame } from "../../app/game/types";
import { createShipBoardingV1, type ShipBoardingResultV1 } from "../../app/game/systems/shipBoardingV1";
import { prepareShipBoardingNativeCheckpointV14 } from "../../app/game/systems/shipBoardingCampaignCheckpointV14";
import { prepareSpaceTravelContactSettlementV15 } from "../../app/game/systems/shipBoardingCampaignSettlementV15";
import { captureShipBoardingNativeResumeV14, type BoardingNativeConfigurationV14, type ShipBoardingNativeResumeV14 } from "../../app/game/systems/shipBoardingNativeResumeV14";
import type { BoardingNativeActorsV13, BoardingNativeSessionV13 } from "../../app/game/systems/shipBoardingNativeSessionV13";
import { settleBoardingSupportV14, type BoardingNativeTerminalSupportsV14 } from "../../app/game/systems/shipBoardingSupportCampaignV14";
import type { BoardingApproachV2 } from "../../app/game/systems/shipBoardingResolutionV2";
import { actSpaceRoutesV159, pendingSpaceIncidentV159, spacePersonalShipV159 } from "../../app/game/systems/spaceRoutesV159";
import { pendingSpaceTravelContactV1 } from "../../app/game/systems/spaceTravelBoardingV1";
import { eligibleShipBoardingCrewV6 } from "../../app/game/systems/shipBoardingCrewEligibilityV6";
import { companionResidencePresence } from "../../app/game/systems/companionResidence";
import { createBoardingCampaignV15 } from "./ship-boarding-campaign-v15";

/** Actual Handoff, native simulation and campaign settlement; controlled actor
 * poses isolate return mechanics. The second page owns an independently loaded
 * campaign and the genuine native receipt, without rendering a second Canvas. */
const scenario = new URLSearchParams(location.search).get("scenario") ?? "success";
const saveKey = "boarding-native-v15-browser-campaign";
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
const original = createBoardingCampaignV15();
const owner = original.createdAt;
const contact = pendingSpaceTravelContactV1(original.spaceRoutesV159, spacePersonalShipV159(original))!;
const boarding = createShipBoardingV1({ direction: contact.direction, shipClassId: contact.shipClassId,
  seed: contact.seed, enemyName: contact.shipName, approach: "stealth" });
if (contact.contactId !== "ecorcheuse-peau-morte" || contact.seed !== 2393234835 ||
    boarding.errors.length || boarding.captivesV10.length !== 1) throw new Error("The authored campaign fixture changed");

let failWrites = false;
let failVerificationOnce = false;
let pendingVerificationFailure = false;
let primaryWrites = 0;
const storage: Storage = {
  get length() { return localStorage.length; },
  key: index => localStorage.key(index),
  getItem: key => {
    if (key === saveKey && pendingVerificationFailure) {
      pendingVerificationFailure = false;
      throw new DOMException("Controlled verification read failure", "SecurityError");
    }
    return localStorage.getItem(key);
  },
  setItem: (key, value) => {
    if (failWrites) throw new DOMException("Controlled unavailable storage", "QuotaExceededError");
    localStorage.setItem(key, value);
    if (key === saveKey) {
      primaryWrites++;
      if (failVerificationOnce) { failVerificationOnce = false; pendingVerificationFailure = true; }
    }
  },
  removeItem: key => localStorage.removeItem(key),
  clear: () => localStorage.clear(),
};
const isReload = ["resume", "settled", "peer"].includes(scenario);
const initialWrite = isReload ? null : writeSaveWithStatus(original, storage, saveKey);
if (initialWrite && !initialWrite.persisted) throw new Error("Initial campaign write failed: " + initialWrite.failure);
const loaded = loadSaveWithStatus(storage, saveKey);
if (!loaded.loaded || loaded.save.createdAt !== owner) throw new Error("The real campaign load failed: " + loaded.failure);
let currentSave = loaded.save;
let pendingWrite: { attempt: SaveWriteResult; updateSerialized: string } | null = null;

// The owner retains one exact write receipt until it is reconciled. This small
// adapter mirrors persistSocialProgress; the exact GameClient closures have a
// separate behavioral integration suite.
function commit(update: Partial<SaveGame>): { accepted: boolean; failure: string | null; reconciled: boolean } {
  const updateSerialized = JSON.stringify(update);
  if (pendingWrite) {
    const pending = pendingWrite;
    const recovered = reconcileSaveWrite(pending.attempt, currentSave.createdAt, storage, saveKey);
    if (recovered.status === "refused") return { accepted: false, failure: recovered.failure, reconciled: false };
    pendingWrite = null;
    if (recovered.status === "confirmed") {
      currentSave = recovered.save;
      return { accepted: pending.updateSerialized === updateSerialized,
        failure: pending.updateSerialized === updateSerialized ? null : "owner-refreshed", reconciled: true };
    }
  }
  const written = writeSaveWithStatus({ ...currentSave, ...update }, storage, saveKey);
  if (!written.persisted) {
    if (written.failure === "write-failed") pendingWrite = { attempt: written, updateSerialized };
    return { accepted: false, failure: written.failure, reconciled: false };
  }
  currentSave = written.save;
  return { accepted: true, failure: null, reconciled: false };
}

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
  if (!game) throw new Error("Native Canvas is not available");
  return game;
};
let originalCanvas: QaCanvas | null = null;
let originalState: QaState | null = null;
let peerReceipt: ShipBoardingResultV1 | null = null;
const campaignView = (save: SaveGame) => {
  const shipId = spacePersonalShipV159(save).shipId;
  return clone({ owner: save.createdAt, checkpoint: save.spaceBoardingResumeV4 ?? null,
    routes: save.spaceRoutesV159, clanMarks: save.profile.clanMarks,
    journal: save.spaceBoardingJournalV2 ?? null, roster: save.expeditionRoster ?? null,
    residence: save.companionResidence ?? null,
    eligible: eligibleShipBoardingCrewV6(save, shipId),
    presence: shipId ? companionResidencePresence(save, { kind: "personal", shipId }).map(item => ({
      id: item.id, location: item.location, availability: item.availability, serviceAvailable: item.serviceAvailable,
    })) : [],
    pending: pendingSpaceTravelContactV1(save.spaceRoutesV159, spacePersonalShipV159(save)) });
};

const qa = {
  scenario, loadedCampaign: loaded.loaded, clonedPropRenders: 0, suspended: 0,
  samples: [] as { phase: string; elapsed: number; valid: boolean; accepted: boolean; failure: string | null; reconciled: boolean }[],
  routeSamples: [] as { accepted: boolean; action: string; message: string; primaryWrites: number }[],
  terminalSamples: [] as { result: ShipBoardingResultV1; accepted: boolean; failure: string | null;
    reconciled: boolean; primaryWrites: number; native: unknown; message: string }[],
  finished: [] as ShipBoardingResultV1[], sounds: [] as string[],
  storageEvents: [] as { key: string | null; oldBytes: number; newBytes: number }[],
  lastRefusal: null as unknown,
  latest: (currentSave.spaceBoardingResumeV4 ?? null) as ShipBoardingNativeResumeV14 | null,
  fixture: { owner, contact, seed: boarding.briefing.seed, levelId: boarding.level.id,
    worldWidth: boarding.level.world.width, captiveId: boarding.captivesV10[0].id,
    shipReceipt: spacePersonalShipV159(currentSave), approach: "stealth", initial: campaignView(currentSave) },
  setWriteFailure(value: boolean) { failWrites = value; },
  failNextVerification() { failVerificationOnce = true; },
  writeCount() { return primaryWrites; },
  rememberIdentity() { originalCanvas = liveCanvas(); originalState = state(); },
  identity() { return { canvas: originalCanvas === liveCanvas(), game: originalState === state() }; },
  observe() {
    const game = state();
    return clone({ elapsed: game.elapsed, phase: game.phase, paused: game.paused,
      blocked: game.boardingCheckpointBlockedV13 === true, secondWindUsed: game.secondWindUsed,
      player: game.player, session: game.boardingReturnV13 ?? null, enemies: game.enemies,
      projectiles: game.projectiles, crew: game.insertion.companions, captives: game.boardingCaptivesV10 ?? [] });
  },
  disk() {
    const serialized = localStorage.getItem(saveKey);
    if (!serialized) throw new Error("Durable campaign disappeared");
    return campaignView(JSON.parse(serialized) as SaveGame);
  },
  durableBytes() { return localStorage.getItem(saveKey); },
  memory() { return campaignView(currentSave); },
  prepareExtraction() {
    const game = state();
    if (game.boardingReturnV13) throw new Error("The native objective is already decided");
    const previous = qa.latest?.nativeV14;
    if (!previous) throw new Error("The objective pose needs an acknowledged outbound archive");
    const previousPlayer = (previous.snapshot.checkpoint as { player: { x: number; y: number } }).player;
    const elapsed = game.elapsed - previous.elapsed;
    const x = game.world.extraction.x - game.player.width / 2;
    const y = game.world.extraction.y - game.player.height;
    if (Math.abs(x - previousPlayer.x) > 2000 * elapsed + 120 ||
        Math.abs(y - previousPlayer.y) > 1500 * elapsed + 220) return false;
    game.phase = "extraction";
    game.boss.health = 0; game.boss.alive = false;
    game.trophyCarried = true;
    game.trophyClaim = { id: "boarding-v15-browser-qa-claim", definitionId: boarding.mission.trophy.id,
      targetName: boarding.mission.boss.name, targetKind: "human", partId: "skull", condition: "intact", quality: "pristine" };
    game.trophyVictory = null; game.dropShip = null;
    Object.assign(game.player, { x, y, velocityX: 0, velocityY: 0, grounded: true, climbing: false });
    if (game.insertion.companions[0]) game.insertion.companions[0].health -= 23;
    for (const enemy of game.enemies) enemy.attackCooldown = 60;
    return true;
  },
  arrangeFloorStop(destination: "reader" | "console" | "breach") {
    const game = state(), previous = qa.latest?.nativeV14;
    const escape = game.boardingReturnV13?.escape;
    if (!previous || !escape) throw new Error("A confirmed native return is required");
    const breach = escape.breaches.find(item => item.kind === "vacuum" && !escape.sealedBreaches.includes(item.id));
    const at = destination === "reader" ? escape.cargoLogV19?.at
      : destination === "console" ? escape.armingAt - 24
        : breach && (breach.from + breach.to) / 2;
    if (at === undefined) throw new Error("No authored stop for " + destination);
    const from = (previous.snapshot.checkpoint as { player: { x: number; y: number } }).player;
    const elapsed = game.elapsed - previous.elapsed;
    const x = game.world.width - at - game.player.width / 2;
    const y = game.world.floorY - game.player.height;
    if (Math.abs(x - from.x) > 2000 * elapsed + 120 || Math.abs(y - from.y) > 1500 * elapsed + 220) return false;
    Object.assign(game.player, { x, y, velocityX: 0, velocityY: 0, grounded: true, climbing: false });
    for (const enemy of game.enemies) enemy.attackCooldown = 60;
    return true;
  },
  arrangeHatch() {
    const game = state(), previous = qa.latest?.nativeV14;
    if (!previous || game.boardingReturnV13?.phase !== "return") throw new Error("A confirmed native return is required");
    const cp = previous.snapshot.checkpoint as unknown as { player: { x: number; y: number };
      insertion: { companions: { id: string; x: number; y: number }[] };
      boardingCaptivesV10: { id: string; x: number; y: number }[] };
    const elapsed = game.elapsed - previous.elapsed;
    const x = game.insertion.origin.x - game.player.width / 2;
    const y = game.world.floorY - game.player.height;
    const positions = [{ actor: game.player, from: cp.player, x, y },
      ...game.insertion.companions.map((actor, index) => ({ actor,
        from: cp.insertion.companions.find(item => item.id === actor.id)!,
        x: game.insertion.origin.x - actor.width / 2 - 24 - index * 24,
        y: game.world.floorY - actor.height })),
      ...(game.boardingCaptivesV10 ?? []).map(actor => ({ actor,
        from: cp.boardingCaptivesV10.find(item => item.id === actor.id)!,
        x: game.insertion.origin.x - actor.width / 2,
        y: game.world.floorY - actor.height }))];
    if (positions.some(pose => Math.abs(pose.x - pose.from.x) > 2000 * elapsed + 120 ||
        Math.abs(pose.y - pose.from.y) > 1500 * elapsed + 220)) return false;
    for (const pose of positions) {
      Object.assign(pose.actor, { x: pose.x, y: pose.y, velocityX: 0, velocityY: 0, grounded: true });
      // Captives have an exact authored schema without a climbing field.
      if ("climbing" in pose.actor) pose.actor.climbing = false;
    }
    for (const member of game.insertion.companions) member.order = "hold";
    for (const enemy of game.enemies) enemy.attackCooldown = 60;
    return true;
  },
  fatalNativeHit() {
    const game = state();
    game.secondWindUsed = true; game.player.invulnerability = 0;
    game.projectiles.push({ id: 900_015, x: game.player.x + game.player.width / 2,
      y: game.player.y + game.player.height / 2, velocityX: 0, velocityY: 0, radius: 10,
      damage: game.player.maxHealth * 3, hostile: true, color: "#ffffff", life: 10,
      source: "enemy", weaponId: null, coverGraceSeconds: 0 });
    game.nextProjectileId = Math.max(game.nextProjectileId, 900_016);
  },
  supplyPeerReceipt(result: ShipBoardingResultV1) { peerReceipt = clone(result); },
  continueRoute() {
    if (currentSave.spaceBoardingResumeV4 || pendingSpaceTravelContactV1(currentSave.spaceRoutesV159, spacePersonalShipV159(currentSave)))
      throw new Error("The peer must confirm the complete encounter before continuing its voyage");
    const action = pendingSpaceIncidentV159(currentSave.spaceRoutesV159 ?? null)
      ? { kind: "choose" as const, option: 0 as const } : { kind: "advance" as const };
    const next = actSpaceRoutesV159(currentSave.spaceRoutesV159, action,
      { ownerCreatedAt: currentSave.createdAt, ship: spacePersonalShipV159(currentSave) });
    const written = next.accepted && next.changed ? commit({ spaceRoutesV159: next.state }) : null;
    qa.routeSamples.push({ action: action.kind, accepted: written?.accepted === true, message: next.message, primaryWrites });
    return written?.accepted === true;
  },
  retryOutcome(result: ShipBoardingResultV1) { return settle(result, undefined, false); },
};
window.addEventListener("storage", event => {
  if (event.storageArea === localStorage && event.key === saveKey)
    qa.storageEvents.push({ key: event.key, oldBytes: event.oldValue?.length ?? 0, newBytes: event.newValue?.length ?? 0 });
});
(window as unknown as { __HUNT_QA_EXPOSE__: boolean; qa: typeof qa }).__HUNT_QA_EXPOSE__ = true;
(window as unknown as { qa: typeof qa }).qa = qa;

function settle(outcome: ShipBoardingResultV1, reports?: BoardingNativeTerminalSupportsV14, includeNative = true) {
  const native = includeNative && liveCanvas()?.__huntQaState ? qa.observe() : null;
  const prepared = prepareSpaceTravelContactSettlementV15(currentSave,
    { kind: "boarding", contactId: contact.contactId, tripId: contact.tripId, result: outcome }, contact);
  const support = currentSave.spaceBoardingResumeV4?.version === 3
    ? settleBoardingSupportV14(currentSave, contact, currentSave.spaceBoardingResumeV4.configuration, outcome, reports)
    : { ok: true, patch: {}, message: "" };
  const result = prepared.accepted && support.ok ? commit({ ...prepared.patch, ...support.patch })
    : { accepted: false, failure: "owner-refused", reconciled: false };
  qa.terminalSamples.push({ result: clone(outcome), ...result, primaryWrites, native, message: support.ok ? prepared.message : support.message });
  if (result.accepted) qa.latest = null;
  return result.accepted;
}

function Fixture() {
  const [frame, setFrame] = useState({ save: clone(currentSave), resume: qa.latest });
  const [open, setOpen] = useState(!["settled", "peer"].includes(scenario));
  const [, refresh] = useState(0);
  const checkpoint = (approach: BoardingApproachV2, configuration: BoardingNativeConfigurationV14,
    base: ShipBoardingResultV1 | null, persistence: HuntPersistencePayload) => {
    const checked = prepareShipBoardingNativeCheckpointV14(currentSave, contact, approach, configuration, base, persistence);
    const result = checked ? commit({ spaceBoardingResumeV4: checked }) : { accepted: false, failure: "owner-refused", reconciled: false };
    if (!result.accepted) {
      const capture = captureShipBoardingNativeResumeV14(currentSave.createdAt, contact, approach, configuration, base, persistence);
      qa.lastRefusal = clone({ previous: currentSave.spaceBoardingResumeV4, input: { approach, configuration, base, persistence } });
      console.info("V15 checkpoint refusal " + JSON.stringify({ failure: result.failure,
        captureValid: !!capture, previousPhase: qa.latest?.nativeV14.phase,
        previousElapsed: qa.latest?.nativeV14.elapsed, elapsed: persistence.elapsed }));
    }
    qa.samples.push({ phase: checked?.nativeV14.phase ?? (base ? "decision/return" : "hunt"),
      elapsed: persistence.elapsed, valid: !!checked, ...result });
    if (result.accepted && checked) {
      qa.latest = checked; qa.clonedPropRenders++;
      setFrame({ save: clone(currentSave), resume: clone(checked) });
    }
    return result.accepted;
  };
  const summary = campaignView(currentSave);
  return <main data-qa-scenario={scenario}>
    {open ? <SpaceTravelBoardingHandoffV1 contact={contact}
      hunter={{ loadout: frame.save.loadout, inventory: frame.save.inventory, appearance: frame.save.appearance,
        difficulty: frame.save.settings.difficultyId, controlBindings: frame.save.settings.controlBindings,
        reducedGore: true, screenShake: false, playerShipId: spacePersonalShipV159(frame.save).shipId ?? undefined,
        boardingCrewCandidatesV6: eligibleShipBoardingCrewV6(frame.save, spacePersonalShipV159(frame.save).shipId),
        onSound: sound => qa.sounds.push(sound) }}
      resume={frame.resume} onNativeCheckpointV14={checkpoint} onNativeResult={settle}
      onExit={() => { qa.suspended++; setOpen(false); }}
      onComplete={outcome => { qa.finished.push(clone(outcome)); setOpen(false); }} />
      : <section data-qa-campaign-summary data-qa-campaign-settled={!summary.pending}>
        <h1>{summary.pending ? "Campagne chargée dans une seconde page" : "Contact réglé dans la campagne"}</h1>
        <p>Marques du clan : <strong data-qa-marks>{summary.clanMarks}</strong></p>
        <p>Rencontres au journal : <strong data-qa-journal-count>{summary.journal?.entries.length ?? 0}</strong></p>
        <p>Reprise active : <strong>{summary.checkpoint?.version === 3 ? summary.checkpoint.nativeV14.phase : "aucune"}</strong></p>
        <ul>{summary.roster?.members.map(member => <li key={member.id}>{member.id} : {member.availability}</li>)}</ul>
        {scenario === "peer" && <><button type="button" data-qa-peer-settle onClick={() => {
          if (!peerReceipt) throw new Error("The peer requires the actual native result");
          settle(peerReceipt, undefined, false); refresh(value => value + 1);
        }}>Enregistrer le retour dans la campagne</button>
          <button type="button" data-qa-peer-route disabled={!!summary.pending || !!summary.checkpoint} onClick={() => {
            qa.continueRoute(); refresh(value => value + 1);
          }}>Poursuivre la route</button></>}
      </section>}
  </main>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
