"use client";

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import styles from "./ShipBoardingV1.module.css";
import ShipHullImage from "./ShipHullImage";
import { shipForId, shipProfileAssetPath, type ShipId } from "./shipCatalogue";
import { controlActionShortcut } from "./controlBindingLabels";
import { useMenuGamepad } from "./useMenuGamepad";
import { controlBindingsForContext, type ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  shipBoardingOutcomeV1,
  type ShipBoardingDirectionV1, type ShipBoardingResultV1,
} from "./systems/shipBoardingV1";
import {
  prepareBoardingEscapeV2, prepareBoardingReturnV2, resolveBoardingDepartureV2,
  resolveBoardingWithdrawalV3, resolveBoardingLostV6,
  type BoardingApproachV2, type BoardingEscapeStateV2, type BoardingSabotageV2,
} from "./systems/shipBoardingResolutionV2";
import { createIntegratedShipBoardingV14 } from "./systems/shipBoardingLayoutV14";
import { boardingCargoReceptionLabelV19, prepareBoardingCargoLogV19 } from "./systems/shipBoardingCargoLogV19";
import ShipBoardingEscapeV2 from "./ShipBoardingEscapeV2";
import ShipBoardingNativeHudV13 from "./ShipBoardingNativeHudV13";
import type { HuntPersistencePayload } from "./HuntCanvas";
import type { GameMusicContext, GameSfxId } from "./sound";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory } from "./types";
import type { ShipBoardingResumeV4 } from "./systems/shipBoardingResumeV4";
import type { ShipBoardingSavedResumeV13 } from "./systems/shipBoardingNativeResumeV13";
import type { BoardingNativeConfigurationV14 } from "./systems/shipBoardingNativeResumeV14";
import type { BoardingNativeTerminalSupportsV14 } from "./systems/shipBoardingSupportCampaignV14";
import type { BoardingNativeInputV13, BoardingNativeReturnRequestV13,
  BoardingNativeSessionV13 } from "./systems/shipBoardingNativeSessionV13";
import { expeditionMember, type ExpeditionMemberId, type PlanetInsertionPlan } from "./systems/planetInsertion";
import { boardingCrewOutcomeV6 } from "./systems/shipBoardingCrewV6";

const HuntCanvas = lazy(() => import("./HuntCanvas"));

/**
 * Space boarding: approach -> live hunt -> chosen disposition -> (optional
 * sabotage and playable return to airlock) -> departure -> single debrief.
 * Doesn't claim campaign active-hunt rewards; its parent settles space stakes.
 * An aborted battle is NOT converted into a successful ship destruction.
 */
export interface ShipBoardingV1Props {
  direction: ShipBoardingDirectionV1;
  shipClassId: string;
  seed: number;
  enemyName: string;
  /** Resolved from the player's actual owned ship; optional for legacy battles. */
  playerShipId?: ShipId;
  /** Compatibility with the authored-space caller; always the player hull. */
  personalShipId?: ShipId | null;
  reducedMotion?: boolean;
  /** The owning screen may yield input to settings, a system dialog or a pause. */
  suspended?: boolean;
  /** A contract can require a prize even when a different departure is possible. */
  contractBrief?: string;
  /** Only the actual HUNTER ship hull %, when handed off from piloted battle. */
  playerHullPercent?: number;
  /** Only physical, ready hunters confirmed aboard the player's actual ship.
   * Candidates come from the campaign's recruited/installed residences. */
  boardingCrewCandidatesV6?: readonly ExpeditionMemberId[];
  /** Exact travel contact lease; a different ship cannot reuse the crew receipt. */
  boardingRunIdV6?: string;
  loadout: Loadout;
  inventory: PlayerInventory;
  appearance: HunterAppearance;
  difficulty: DifficultyId;
  supportSortieV2?: BoardingNativeConfigurationV14["supportSortieV2"];
  fieldSupplyFlightV3?: BoardingNativeConfigurationV14["fieldSupplyFlightV3"];
  biomaskFlightV2?: BoardingNativeConfigurationV14["biomaskFlightV2"];
  controlBindings?: ControlBindings;
  huntAccessibility?: HuntAccessibilityV112;
  reducedGore?: boolean;
  screenShake?: boolean;
  highContrastVision?: boolean;
  onSound?(sound: GameSfxId): void;
  onMusicContext?(context: GameMusicContext | null): void;
  onComplete(result: ShipBoardingResultV1): void;
  /** Only route-encounter boardings have durable checkpoint ownership. */
  resume?: ShipBoardingSavedResumeV13 | null;
  /** Must confirm the initial checkpoint before the evacuation begins. */
  onEscapeCheckpoint?(state: BoardingEscapeStateV2,
    decision: ShipBoardingResumeV4["decision"], base: ShipBoardingResultV1): boolean;
  onNativeCheckpoint?(base: ShipBoardingResultV1, persistence: HuntPersistencePayload): boolean;
  /** One route-owned archive covers the initial combat and its native return. */
  onNativeCheckpointV14?(approach: BoardingApproachV2, configuration: BoardingNativeConfigurationV14,
    base: ShipBoardingResultV1 | null, persistence: HuntPersistencePayload): boolean;
  /** Commits the physical terminal result before its vignette, including a loss. */
  onNativeResult?(result: ShipBoardingResultV1, reports?: BoardingNativeTerminalSupportsV14): boolean;
  onExit?(): void;
}
type Phase = "briefing" | "hunt" | "decision" | "escape" | "departure" | "debrief";

export function ShipBoardingV1(props: ShipBoardingV1Props) {
  const { direction, shipClassId, seed, enemyName, onComplete, onExit,
    onNativeCheckpoint, onNativeCheckpointV14, onNativeResult, onEscapeCheckpoint, onSound, playerHullPercent } = props;
  const [initialResume] = useState(props.resume ?? null);
  const legacyResume = initialResume?.version === 1 ? initialResume : null;
  const nativeResume = initialResume?.version === 2 ? initialResume : null;
  const nativeResumeV14 = initialResume?.version === 3 ? initialResume : null;
  const nativeSnapshot = nativeResumeV14?.nativeV14.snapshot ?? nativeResume?.nativeV13.snapshot;
  const [configuration] = useState<BoardingNativeConfigurationV14>(() => JSON.parse(JSON.stringify(
    nativeResumeV14?.configuration ?? { loadout: props.loadout, inventory: props.inventory,
      appearance: props.appearance, difficulty: props.difficulty,
      ...(!initialResume && props.supportSortieV2 ? { supportSortieV2: props.supportSortieV2 } : {}),
      ...(!initialResume && props.fieldSupplyFlightV3 ? { fieldSupplyFlightV3: props.fieldSupplyFlightV3 } : {}),
      ...(!initialResume && props.biomaskFlightV2 ? { biomaskFlightV2: props.biomaskFlightV2 } : {}) },
  )) as BoardingNativeConfigurationV14);
  // Campaign writes normalize/clone these objects. Their new identities must
  // never recreate the native engine, reset projectiles or replay insertion.
  const [runtime] = useState(() => ({ ...configuration, controlBindings: props.controlBindings,
    huntAccessibility: props.huntAccessibility, reducedGore: props.reducedGore ?? false,
    screenShake: props.screenShake ?? true, highContrastVision: props.highContrastVision ?? false }));
  const [nativeSession, setNativeSession] = useState<BoardingNativeSessionV13 | null>(() =>
    nativeSnapshot ? (nativeSnapshot.checkpoint as unknown as {
      boardingReturnV13?: BoardingNativeSessionV13;
    }).boardingReturnV13 ?? null : null);
  const nativeSessionRef = useRef(nativeSession);
  const nativeEnabled = direction === "attack" && !legacyResume;
  const [nativeDurableV14] = useState(nativeEnabled && !nativeResume && !!onNativeCheckpointV14);
  const [nativeRequest, setNativeRequest] = useState<BoardingNativeReturnRequestV13>();
  const nativeRequestId = useRef(0);
  const [nativeInput, setNativeInput] = useState<BoardingNativeInputV13>({});
  const [nativePaused, setNativePaused] = useState(!!nativeSnapshot);
  const [nativeResumeError, setNativeResumeError] = useState(!!nativeResumeV14 && (!onNativeCheckpointV14 || !onNativeResult));
  const [nativeResultSaveError, setNativeResultSaveError] = useState(false);
  const nativeResultCommitted = useRef(false);
  const terminalSupportReportsV14 = useRef<BoardingNativeTerminalSupportsV14 | undefined>(undefined);
  const nativeOutboundTerminalV14 = useRef(false);
  const [phase, setPhase] = useState<Phase>(() => nativeResumeV14?.nativeV14.phase === "hunt" ? "hunt" :
    nativeSession?.phase === "decision" ? "decision" : initialResume ? "escape" : "briefing");
  const [approach, setApproach] = useState<BoardingApproachV2>(() => initialResume?.approach ?? "assault");
  const [method, setMethod] = useState<BoardingSabotageV2>("overload");
  const [baseResult, setBaseResult] = useState<ShipBoardingResultV1 | null>(
    () => initialResume?.baseResult ?? null);
  const baseResultRef = useRef(baseResult);
  const nativeDecisionPersistenceV14 = useRef<HuntPersistencePayload | null>(null);
  const [result, setResult] = useState<ShipBoardingResultV1 | null>(null);
  const [escape, setEscape] = useState<BoardingEscapeStateV2 | null>(
    () => legacyResume?.escape ?? nativeSession?.escape ?? null);
  const [departureChoice, setDepartureChoice] = useState<"claim" | "leave" | "withdraw" | null>(
    () => { const choice = legacyResume?.decision ?? nativeSession?.decision;
      return choice === "sabotage" ? null : choice ?? null; });
  const [checkpointError, setCheckpointError] = useState(false);
  const [selectedCrewV6, setSelectedCrewV6] = useState<ExpeditionMemberId[]>([]);
  const eligibleCrewV6 = [...new Set((props.boardingCrewCandidatesV6 ?? [])
    .filter(id => !!expeditionMember(id)))].slice(0, 5);
  const readyCrewV6 = direction === "attack" && !!props.boardingRunIdV6 &&
    selectedCrewV6.length === 2 && selectedCrewV6.every(id => eligibleCrewV6.includes(id));
  const crewPlanV6 = useMemo<PlanetInsertionPlan | undefined>(() => {
    if (nativeResumeV14) return (nativeResumeV14.nativeV14.snapshot.checkpoint as unknown as {
      insertion: { plan: PlanetInsertionPlan };
    }).insertion.plan;
    return nativeResume?.baseResult.boardingCrewWitnessV6?.plan ?? (readyCrewV6 ? {
      version: 1, method: "ship", team: "triad", memberIds: [selectedCrewV6[0], selectedCrewV6[1]],
    } : undefined);
  }, [nativeResumeV14, nativeResume, readyCrewV6, selectedCrewV6]);
  // Actual hazard instance from the finished HuntCanvas, not a fictional
  // second set of generated doors. Optional on resumed V4 archives.
  const [worldHazardsV5, setWorldHazardsV5] = useState<MissionResult["boardingWorldHazardsV5"]>();
  const [worldHazardElapsedV5, setWorldHazardElapsedV5] = useState(nativeResumeV14?.nativeV14.elapsed ?? nativeResume?.nativeV13.elapsed ?? 0);
  /** The exact same 2D platforms, climbables, hazards and player Y as the hunt. */
  const [worldGeometryV7, setWorldGeometryV7] = useState<MissionResult["boardingWorldGeometryV7"]>();
  const effectiveApproach = direction === "attack" ? approach : "assault";
  const boarding = useMemo(
    () => createIntegratedShipBoardingV14({ direction, shipClassId, seed, enemyName, approach: effectiveApproach },
      nativeSnapshot?.checkpoint, !!legacyResume),
    [direction, shipClassId, seed, enemyName, effectiveApproach, nativeSnapshot, legacyResume],
  );
  const { briefing, mission, level, errors, captivesV10, interior } = boarding;
  const cargoLog = useMemo(() => nativeDurableV14 && shipClassId === "barge-ecorcheuse"
    ? prepareBoardingCargoLogV19(boarding) : undefined, [boarding, nativeDurableV14, shipClassId]);
  const playerShipId = props.playerShipId ?? props.personalShipId ?? undefined;
  const cabinCount = level.terrain?.primitives?.filter(p => p.kind === "ship-cabin-lift").length ?? 0;
  const breachCount = level.terrain?.primitives?.filter(p => p.kind === "vacuum-leak").length ?? 0;
  const magneticLiftCount = level.terrain?.primitives?.filter(p => p.kind === "ship-gravlift").length ?? 0;
  const restoredPlayer = nativeSnapshot ? (nativeSnapshot.checkpoint as unknown as {
    player: NonNullable<MissionResult["boardingWorldGeometryV7"]>["player"];
  }).player : null;
  const returnGeometry = worldGeometryV7 ?? (restoredPlayer ? {
    width: level.world.width, floorY: level.world.floorY, minY: level.world.minY ?? 0, player: restoredPlayer,
    platforms: level.world.platforms.map(({ id, x, y, width, height, collision }) => ({ id, x, y, width, height, collision })),
    climbables: level.world.climbables.map(({ id, kind, x, y, width, height }) => ({ id, kind, x, y, width, height })),
    hazards: level.world.hazards.map(({ id, kind, x, y, width, height, damagePerSecond, cycle }) =>
      ({ id, kind, x, y, width, height, damagePerSecond, cycle: cycle ?? null })),
  } : undefined);
  const returnHazards = worldHazardsV5 ?? (nativeSnapshot ? returnGeometry?.hazards : undefined);
  const rootRef = useRef<HTMLElement>(null);
  const settled = useRef(false);
  const reported = useRef(false);
  const nativeFinished = useRef(false);
  // One original procedural explosion cue synchronized with the CSS space vignette.
  // No extracted sound from films or licensed recordings.
  useEffect(() => {
    if (props.suspended || phase !== "departure" || result?.shipFate !== "destroyed") return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) onSound?.("pod-detonate");
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [phase, result?.shipFate, onSound, props.suspended]);

  // HuntCanvas and the real-time escape own their gamepads; menu navigation
  // must not steal buttons or synthesize an exit during those phases.
  useMenuGamepad(rootRef, !props.suspended && phase !== "hunt" && phase !== "escape",
    "ship-boarding:" + phase + ":" + errors.length,
    () => { if ((phase === "briefing" && direction === "attack") || errors.length > 0) onExit?.(); });
  const controls = useMemo(() => {
    const entries = controlBindingsForContext("hunt", props.controlBindings);
    return briefing.controlActionIds.flatMap(actionId => {
      const entry = entries.find(item => item.actionId === actionId);
      return entry ? [{ id: entry.actionId, label: entry.label, keys: controlActionShortcut(entry.actionId, props.controlBindings) }] : [];
    });
  }, [briefing.controlActionIds, props.controlBindings]);

  const settle = useCallback((missionResult: MissionResult, aborted: boolean) => {
    if (settled.current) return;
    settled.current = true;
    setWorldHazardsV5(missionResult.boardingWorldHazardsV5);
    setWorldHazardElapsedV5(missionResult.boardingHazardElapsedV5 ?? 0);
    setWorldGeometryV7(missionResult.boardingWorldGeometryV7);
    const base = shipBoardingOutcomeV1(
      aborted ? { ...missionResult, outcome: "abandoned" } : missionResult, direction,
    );
    if (base.outcome === "captured" && direction === "attack") {
      setBaseResult(base);
      setPhase("decision");
    } else if (base.outcome === "withdrawn" && direction === "attack") {
      // Aborting a hunt does not teleport the hunter back to their bridge.
      // Resume at the exact x recorded by the live HuntCanvas engine.
      const planned = prepareBoardingReturnV2(briefing.decks, seed, effectiveApproach,
        base.hostileAlertsV2 ?? 0, base.exitVitalsV2,
        base.survivingHostilesV3 ?? [], base.exitPositionV3,
        playerHullPercent, missionResult.boardingWorldHazardsV5,
        missionResult.boardingHazardElapsedV5 ?? 0, base.boardingCrewWitnessV6,
        missionResult.boardingWorldGeometryV7,base.boardingCaptivesWitnessV10);
      if (onEscapeCheckpoint?.(planned, "withdraw", base) === false) {
        setCheckpointError(true);
        setBaseResult(base);
        setPhase("decision");
        return;
      }
      setCheckpointError(false);
      setBaseResult(base);
      setDepartureChoice("withdraw");
      setEscape(planned);
      setPhase("escape");
    } else {
      setResult({ ...base, approach: effectiveApproach,
        ...(base.boardingCaptivesWitnessV10 ? {
          boardingCaptivesOutcomeV10:{
            rescued:[],
            missing:base.boardingCaptivesWitnessV10.actors.filter(a=>a.status!=="dead").map(a=>a.id),
            dead:base.boardingCaptivesWitnessV10.actors.filter(a=>a.status==="dead").map(a=>a.id),
          },
        } : {}),
        ...(base.boardingCrewWitnessV6
          ? { boardingCrewOutcomeV6: boardingCrewOutcomeV6(base.boardingCrewWitnessV6, undefined, false) }
          : {}) });
      setPhase("debrief");
    }
  }, [direction, effectiveApproach, briefing.decks, seed,
    playerHullPercent, onEscapeCheckpoint]);
  const finish = useCallback((missionResult: MissionResult) => settle(missionResult, false), [settle]);
  const abort = useCallback((missionResult: MissionResult) => settle(missionResult, true), [settle]);

  const nativeCheckpoint = useCallback((persistence: HuntPersistencePayload) => {
    // A terminal transaction has taken ownership. The last Canvas frame must
    // not put a running checkpoint back after that transaction cleared it.
    if (nativeFinished.current) return true;
    const base = baseResultRef.current;
    const accepted = nativeDurableV14
      ? !!onNativeResult && onNativeCheckpointV14?.(effectiveApproach, configuration, base, persistence) === true
      : !!base && onNativeCheckpoint?.(base, persistence) !== false;
    setCheckpointError(!accepted);
    return accepted;
  }, [nativeDurableV14, onNativeResult, onNativeCheckpointV14, effectiveApproach, configuration, onNativeCheckpoint]);
  const nativeDecision = useCallback(({ report, persistence }: {
    report: MissionResult; persistence: HuntPersistencePayload;
  }) => {
    // Resuming a decision must preserve its original witness and completion
    // timestamp. The fresh engine report only supplies current world geometry.
    const base = baseResultRef.current ?? { ...shipBoardingOutcomeV1(report, direction), approach: effectiveApproach };
    baseResultRef.current = base;
    nativeDecisionPersistenceV14.current = persistence;
    setBaseResult(base);
    setWorldHazardsV5(report.boardingWorldHazardsV5);
    setWorldHazardElapsedV5(report.boardingHazardElapsedV5 ?? persistence.elapsed);
    setWorldGeometryV7(report.boardingWorldGeometryV7);
    setPhase("decision");
    nativeCheckpoint(persistence);
  }, [direction, effectiveApproach, nativeCheckpoint]);
  const nativeState = useCallback((session: BoardingNativeSessionV13, paused = false) => {
    if (nativeFinished.current) return;
    nativeSessionRef.current = session;
    setNativeSession(session);
    setNativePaused(paused);
    setEscape(session.escape);
    if (session.phase === "return") {
      setPhase("escape");
      setDepartureChoice(session.decision === "sabotage" ? null : session.decision);
    }
  }, []);
  const requestNativeReturn = (decision: BoardingNativeReturnRequestV13["decision"], planned: BoardingEscapeStateV2) => {
    // A refused disposition snapshot cannot be skipped by saving its return.
    // Confirm the original decision first, then let Canvas preflight departure.
    if (nativeDurableV14 && checkpointError && (!nativeDecisionPersistenceV14.current ||
        !nativeCheckpoint(nativeDecisionPersistenceV14.current))) return;
    setCheckpointError(false);
    setNativeInput({});
    const initial = cargoLog && planned.captivesV10?.length === 1 ? { ...planned, cargoLogV19: cargoLog } : planned;
    setNativeRequest({ id: ++nativeRequestId.current, decision, initial });
  };
  const commitNativeResult = useCallback((outcome: ShipBoardingResultV1, reports?: BoardingNativeTerminalSupportsV14): boolean => {
    if (reports) terminalSupportReportsV14.current = JSON.parse(JSON.stringify(reports)) as BoardingNativeTerminalSupportsV14;
    if (nativeResultCommitted.current) return true;
    if (!onNativeResult) return true;
    const accepted = onNativeResult(outcome, terminalSupportReportsV14.current);
    nativeResultCommitted.current = accepted;
    setNativeResultSaveError(!accepted);
    return accepted;
  }, [onNativeResult]);
  const finishNativeHuntV14 = useCallback((report: MissionResult) => {
    if (nativeFinished.current || !nativeDurableV14) return;
    if (report.outcome !== "failed") { setNativeResumeError(true); return; }
    const base = shipBoardingOutcomeV1(report, direction);
    const outcome: ShipBoardingResultV1 = { ...base, approach: effectiveApproach,
      ...(base.boardingCaptivesWitnessV10 ? {
        boardingCaptivesOutcomeV10: {
          rescued: [],
          missing: base.boardingCaptivesWitnessV10.actors.filter(actor => actor.status !== "dead").map(actor => actor.id),
          dead: base.boardingCaptivesWitnessV10.actors.filter(actor => actor.status === "dead").map(actor => actor.id),
        },
      } : {}),
      ...(base.boardingCrewWitnessV6 ? {
        boardingCrewOutcomeV6: boardingCrewOutcomeV6(base.boardingCrewWitnessV6, undefined, false),
      } : {}),
    };
    nativeFinished.current = true;
    nativeOutboundTerminalV14.current = true;
    settled.current = true;
    setResult(outcome);
    commitNativeResult(outcome, { supportSortieV2: report.supportSortieV2, fieldSupplyV3: report.fieldSupplyV3,
      biomaskCampaignV2: report.biomaskCampaignV2, biomaskRuntimeV1: report.biomaskRuntimeV1 });
    setPhase("debrief");
  }, [nativeDurableV14, direction, effectiveApproach, commitNativeResult]);
  const finishNative = useCallback(({ report, escape: finalEscape }: {
    report: MissionResult; escape: BoardingEscapeStateV2;
  }) => {
    const observed = baseResultRef.current;
    if (!observed || nativeFinished.current) return;
    const terminal = shipBoardingOutcomeV1(report, direction);
    const sourceCrew = observed.boardingCrewWitnessV6;
    const finalCrew = terminal.boardingCrewWitnessV6;
    if (Boolean(sourceCrew) !== Boolean(finalCrew) || sourceCrew && finalCrew &&
        (sourceCrew.runId !== finalCrew.runId || JSON.stringify(sourceCrew.plan) !== JSON.stringify(finalCrew.plan) ||
          sourceCrew.members.some((member, index) => member.id !== finalCrew.members[index]?.id))) {
      setNativeResumeError(true); return;
    }
    // The final native witness includes real aid/medicomp and wounds during the
    // return. It is not a fabricated health increase in the interim V4 engine.
    const base: ShipBoardingResultV1 = { ...observed,
      dishonour: Math.max(observed.dishonour, terminal.dishonour),
      hostileAlertsV2: terminal.hostileAlertsV2 ?? observed.hostileAlertsV2,
      ...(finalCrew ? { boardingCrewWitnessV6: finalCrew } : {}),
      ...(terminal.boardingCaptivesWitnessV10 ? { boardingCaptivesWitnessV10: terminal.boardingCaptivesWitnessV10 } : {}),
    };
    const decision = observed.outcome === "withdrawn" ? "withdraw" : finalEscape.mission === "sabotage" ? "sabotage"
      : nativeSessionRef.current?.decision === "claim" && !finalEscape.reactorDisarmedV5 ? "claim" : "leave";
    const outcome = decision === "withdraw" ? resolveBoardingWithdrawalV3(base, effectiveApproach, finalEscape)
      : decision === "sabotage" ? resolveBoardingDepartureV2(base, "sabotage", effectiveApproach, finalEscape)
        : finalEscape.status === "lost" ? resolveBoardingLostV6(base, effectiveApproach, finalEscape)
          : resolveBoardingDepartureV2(base, decision, effectiveApproach, finalEscape);
    nativeFinished.current = true;
    setResult(outcome);
    setPhase(commitNativeResult(outcome, { supportSortieV2: report.supportSortieV2,
      fieldSupplyV3: report.fieldSupplyV3, biomaskCampaignV2: report.biomaskCampaignV2,
      biomaskRuntimeV1: report.biomaskRuntimeV1 }) ? "departure" : "debrief");
  }, [direction, effectiveApproach, commitNativeResult]);

  const selectDeparture = (decision: "leave" | "claim") => {
    if (!baseResult) return;
    const planned = prepareBoardingReturnV2(briefing.decks, seed, effectiveApproach,
      baseResult.hostileAlertsV2 ?? 0, baseResult.exitVitalsV2,
      baseResult.survivingHostilesV3 ?? [], baseResult.exitPositionV3,
      playerHullPercent, returnHazards, worldHazardElapsedV5,
      baseResult.boardingCrewWitnessV6, returnGeometry,
      baseResult.boardingCaptivesWitnessV10);
    if (nativeEnabled) { requestNativeReturn(decision, planned); return; }
    if (onEscapeCheckpoint?.(planned, decision, baseResult) === false) {
      setCheckpointError(true);
      return;
    }
    setCheckpointError(false);
    setDepartureChoice(decision);
    setEscape(planned);
    setPhase("escape");
  };
  const sabotage = () => {
    if (!baseResult) return;
    const state = prepareBoardingEscapeV2(briefing.decks, seed, method, effectiveApproach,
      baseResult.hostileAlertsV2 ?? 0, baseResult.exitVitalsV2,
      baseResult.survivingHostilesV3 ?? [], baseResult.exitPositionV3,
      playerHullPercent, returnHazards, worldHazardElapsedV5,
      baseResult.boardingCrewWitnessV6, returnGeometry,
      baseResult.boardingCaptivesWitnessV10);
    if (nativeEnabled) { requestNativeReturn("sabotage", state); return; }
    if (onEscapeCheckpoint?.(state, "sabotage", baseResult) === false) {
      setCheckpointError(true);
      return;
    }
    setCheckpointError(false);
    setDepartureChoice(null);
    setEscape(state);
    setPhase("escape");
  };
  const cancelSabotage = useCallback(() => {
    // Renunciation before armament, or a real 5.5-second disarm at the machine
    // afterwards, both leave the hostile hull intact without fabricating loot.
    setDepartureChoice("leave");
  }, []);
  const finishEscape = useCallback((state: BoardingEscapeStateV2) => {
    if (!baseResult) return;
    const outcome = departureChoice === "withdraw"
      ? resolveBoardingWithdrawalV3(baseResult, effectiveApproach, state)
      : departureChoice
        ? (state.status === "docked"
          ? resolveBoardingDepartureV2(baseResult, departureChoice, effectiveApproach, state)
          : resolveBoardingLostV6(baseResult, effectiveApproach, state))
        : resolveBoardingDepartureV2(baseResult, "sabotage", effectiveApproach, state);
    setResult(outcome);
    setPhase("departure");
  }, [baseResult, effectiveApproach, departureChoice]);
  const report = () => {
    if (props.suspended || reported.current || !result || nativeResultSaveError) return;
    reported.current = true;
    onComplete(result);
  };

  // The same element path, key and frozen runtime props survive the decision
  // overlay and return HUD. Only an explicit resume mounts a restored instance.
  const liveView = (overlay?: ReactNode) => <section ref={rootRef} inert={props.suspended || undefined} className={styles.shell}
    data-gamepad-scene-v1="boarding" data-ship-boarding-v1={phase} data-boarding-native-v13={nativeEnabled}
    data-direction={direction} data-level-id={level.id} data-approach={effectiveApproach}>
    <div key="return-hud">{nativeEnabled && phase === "escape" && nativeSession?.escape &&
      <ShipBoardingNativeHudV13 state={nativeSession.escape} checkpointError={checkpointError} paused={nativePaused || !!props.suspended} onInput={setNativeInput} />}</div>
    <div key="live-canvas" className={styles.field} inert={phase === "decision" || nativeResumeError ? true : undefined}
      aria-hidden={phase === "decision" || nativeResumeError ? true : undefined}>
      <Suspense fallback={<p className={styles.loading} role="status">Ouverture du sas…</p>}>
        <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={boarding.encounterRun}
          boardingCaptivesV10={captivesV10}
          boardingDecksV16={briefing.decks}
          insertionPlan={crewPlanV6} insertionRunId={crewPlanV6?.team === "triad" ?
            nativeResume?.baseResult.boardingCrewWitnessV6?.runId ?? props.boardingRunIdV6 : undefined}
          {...runtime} nativeBoardingV13={nativeEnabled}
          externallyPaused={nativeEnabled && phase === "decision" || nativeResumeError || !!props.suspended}
          resumeSnapshot={nativeSnapshot} resumeRetryCheckpoint={null}
          boardingReturnRequestV13={nativeRequest} boardingInputV13={nativeInput}
          onBoardingDecisionV13={nativeDecision} onBoardingStateV13={nativeState}
          onBoardingCheckpointV13={nativeCheckpoint} onBoardingFinishV13={finishNative}
          onBoardingHuntCheckpointV14={nativeDurableV14 ? nativeCheckpoint : undefined}
          onBoardingHuntFinishV14={nativeDurableV14 ? finishNativeHuntV14 : undefined}
          onBoardingSuspendV13={(nativeDurableV14 || onNativeCheckpoint) && onExit ? onExit : undefined}
          onResumeFailure={() => setNativeResumeError(true)}
          onSound={onSound} onMusicContext={props.onMusicContext} onFinish={finish} onAbort={abort} />
      </Suspense>
    </div>
    {overlay}
    {nativeResumeError && <div className={styles.nativeDecision} role="alert">
      <div className={styles.plate}><h2>L’état de cet abordage ne peut pas être validé</h2>
        <p>La sauvegarde enregistrée reste conservée. Aucun résultat ni récompense n’a été validé.</p>
        {onExit && <button type="button" className={styles.secondary} onClick={onExit}>Retour à la carte spatiale</button>}
      </div>
    </div>}
  </section>;

  if (errors.length > 0) {
    return <section ref={rootRef} inert={props.suspended || undefined} className={styles.shell} data-gamepad-scene-v1="boarding" data-ship-boarding-v1="invalid" data-direction={direction}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Abordage impossible</p>
        <h2 className={styles.title}>Le plan des ponts est illisible</h2>
        <p className={styles.lead} role="alert">Le relevé de coque ne permet pas de s’y engager. Aucun combat n’a été joué et aucun résultat n’est consigné.</p>
        {onExit && <div className={styles.actions}><button type="button" className={styles.secondary} onClick={onExit}>Revenir à la passerelle</button></div>}
      </div>
    </section>;
  }

  if (phase === "hunt") {
    return liveView();
  }

  if (phase === "escape" && escape) {
    if (nativeEnabled) return liveView();
    return <section ref={rootRef} inert={props.suspended || undefined} className={styles.shell} data-gamepad-scene-v1="boarding" data-ship-boarding-v1="escape">
      <ShipBoardingEscapeV2 initial={escape} appearance={props.appearance} loadout={props.loadout}
        playerShipId={playerShipId}
        world={level.world} withdrawal={departureChoice === "withdraw"}
        onCancelSabotage={cancelSabotage} onFinish={finishEscape} onSound={onSound}
        onCheckpoint={state => baseResult && onEscapeCheckpoint
          ? onEscapeCheckpoint(state,
            state.mission === "sabotage" ? "sabotage" : departureChoice ?? "leave", baseResult)
          : true} />
    </section>;
  }

  if (phase === "decision" && baseResult) {
    const panel = <div className={nativeEnabled ? styles.nativeDecision : undefined}>
      <div className={styles.plate}>
        {checkpointError && <p role="alert" className={styles.honorWarning} data-boarding-decision-save-refused>
          Le point de reprise n’a pas été confirmé : vérifie la sauvegarde avant de quitter le vaisseau.
          Relance ton choix pour réessayer.</p>}
        <p className={styles.eyebrow}>{baseResult.outcome === "withdrawn"
          ? "Repli en attente · " : "Mission de chasse accomplie · "}{briefing.shipLabel}</p>
        <h2 className={styles.title}>{baseResult.outcome === "withdrawn"
          ? "Regagne ton sas sans revendiquer la coque" : "Décide du sort du bâtiment"}</h2>
        <p className={styles.lead}>{baseResult.outcome === "withdrawn"
          ? "La chasse est interrompue. Retourne au sas depuis ta dernière position dans la coque. Aucun objectif, navire ou trophée de victoire ne sera revendiqué."
          : "Le maître du bord est défait. Les trophées appartiennent à la chasse, mais la coque, les captifs et les ressources restent des responsabilités distinctes. Ton vaisseau attend à son sas d'amarrage."}</p>
        {cargoLog && <p className={styles.subtitle}>Sur le retour, le lecteur de la soute donne accès au registre.
          Il faut avoir les mains libres pour le copier. Si tu portes un blessé, dépose-le sur un appui stable ou
          embarque-le avant de revenir.</p>}
        {props.contractBrief && baseResult.outcome !== "withdrawn" &&
          <p className={styles.honorWarning} data-boarding-contract>{props.contractBrief}</p>}
        {baseResult.outcome === "withdrawn" && <button type="button"
          className={styles.primary} onClick={() => {
            const planned = prepareBoardingReturnV2(briefing.decks, seed, effectiveApproach,
              baseResult.hostileAlertsV2 ?? 0, baseResult.exitVitalsV2,
              baseResult.survivingHostilesV3 ?? [], baseResult.exitPositionV3,
              playerHullPercent, returnHazards, worldHazardElapsedV5,
      baseResult.boardingCrewWitnessV6, returnGeometry,
      baseResult.boardingCaptivesWitnessV10);
            if (nativeEnabled) { requestNativeReturn("withdraw", planned); return; }
            if (onEscapeCheckpoint?.(planned, "withdraw", baseResult) === false) {
              setCheckpointError(true); return;
            }
            setCheckpointError(false); setDepartureChoice("withdraw"); setEscape(planned); setPhase("escape");
          }}>Retraite physique vers le sas</button>}
        {baseResult.outcome === "captured" && <div className={styles.departureChoices}>
          <button type="button" onClick={() => selectDeparture("leave")} data-boarding-departure="leave">
            <strong>Extraction discrète</strong>
            <small>Fermer les sas, quitter le bâtiment intact et regagner la carte spatiale.</small>
          </button>
          <button type="button" onClick={() => selectDeparture("claim")} data-boarding-departure="claim">
            <strong>Revendiquer la prise</strong>
            <small>Sécuriser la passerelle et remettre le bâtiment sous garde du clan.</small>
          </button>
        </div>}
        {baseResult.outcome === "captured" && <>
        <h3>Sabotage à la console du bord</h3>
        <p>Il faut quitter ce sas, traverser jusqu’aux machines ou à la passerelle
          pour programmer le réacteur ou poser les charges sur place. Aucun compte à rebours
          n’est déclenché avant l’armement réel. Une fois la surcharge engagée, regagne
          le premier sas avant la rupture de coque.</p>
        <div className={styles.methodChoices} role="group" aria-label="Méthode de sabotage">
          <button type="button" aria-pressed={method === "overload"} onClick={() => setMethod("overload")}>Surcharge rapide</button>
          <button type="button" aria-pressed={method === "charges"} onClick={() => setMethod("charges")}>Charges de démolition</button>
          <button type="button" aria-pressed={method === "delayed"} onClick={() => setMethod("delayed")}>Surcharge différée</button>
        </div>
        <p className={styles.honorWarning}>Code d’honneur : la destruction ne vaut pas automatiquement un trophée.
          Vérifie les captifs et les non-combattants avant de condamner une coque. Toute violation constatée pendant la
          chasse reste dans le rapport, quelle que soit l’approche choisie.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={sabotage} data-boarding-departure="sabotage">
            Rejoindre la console et préparer le sabotage
          </button>
        </div>
        </>}
      </div>
    </div>;
    return nativeEnabled ? liveView(panel) : <section ref={rootRef} inert={props.suspended || undefined} className={styles.shell}
      data-gamepad-scene-v1="boarding" data-ship-boarding-v1="decision" data-approach={effectiveApproach}>{panel}</section>;
  }

  if (phase === "departure" && result) {
    const destroyed = result.shipFate === "destroyed";
    const escaped = result.outcome !== "lost";
    return <section ref={rootRef} inert={props.suspended || undefined} className={styles.shell} data-gamepad-scene-v1="boarding"
      data-ship-boarding-v1="departure" data-reduced-motion={props.reducedMotion === true} data-ship-fate={result.shipFate ?? "unknown"}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Vue externe · désamarrage</p>
        <h2 className={styles.title}>{!escaped ? "Perte de la liaison du chasseur" :
          result.outcome === "withdrawn" ? "Retraite effectuée — aucune prise" :
          destroyed ? "Sas verrouillé. Propulsion d'évasion." :
          result.shipFate === "prize" ? "Prise revendiquée — inspection et remorquage à confirmer" : "Le chasseur quitte le bâtiment"}</h2>
        <div className={styles.cinematicSpace} data-destroyed={destroyed}>
          <div className={styles.cinematicEnemyHull} role="img" aria-label={"Coque du " + briefing.shipLabel} />
          {escaped && <div className={styles.cinematicHunterShip}
            data-native-hull={!!playerShipId} role="img" aria-label="Vaisseau du chasseur en décollage">
            {playerShipId &&
              <ShipHullImage src={shipProfileAssetPath(playerShipId)}
                alt={shipForId(playerShipId).name} paint={null} />}
          </div>}
          {destroyed && <div className={styles.cinematicBlast} role="img" aria-label="Explosion de la coque sabotée" />}
        </div>
        <p className={styles.lead} role="status">{!escaped ?
          (destroyed ? "La rupture du réacteur survient avant l'évacuation. L'opération est perdue." :
            "Le chasseur tombe avant de rejoindre son navire. Le sort du bâtiment demeure incertain.") :
          result.outcome === "withdrawn" ?
            "Le chasseur rejoint son bâtiment. Objectifs abandonnés : aucune prise ni trophée supplémentaire n'est confirmé." :
          destroyed ? "Le navire s'éloigne du rayon de débris. Derrière lui, le bâtiment saboté se disloque." :
          result.shipFate === "prize" ? "La passerelle est sécurisée. Le chasseur transmet une déclaration de prise. Son intégration à la flotte reste à confirmer par le clan." :
          "Tous les sas sont refermés. Le bâtiment reste intact et le chasseur reprend sa route."}</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={() => setPhase("debrief")} data-boarding-cinematic-continue>
            Voir le rapport final
          </button>
        </div>
      </div>
    </section>;
  }

  if (phase === "debrief" && result) {
    const debrief = briefing.debrief[result.outcome] ??
      (result.outcome === "destroyed" ? { title: "Bâtiment détruit", body: "Évacuation réussie et coque ennemie perdue." } :
        result.outcome === "extracted" ? { title: "Retour au vaisseau", body: "Chasse achevée sans détruire le bâtiment." } :
        { title: "Abordage terminé", body: "" });
    const fate = result.shipFate === "destroyed" ? "Détruit" :
      result.shipFate === "spared" ? "Épargné" : result.shipFate === "prize" ? "Prise déclarée" :
      result.shipFate === "undetermined" ? "Non confirmé" : "Non consigné";
    return <section ref={rootRef} inert={props.suspended || undefined} className={styles.shell} data-gamepad-scene-v1="boarding"
      data-ship-boarding-v1="debrief" data-direction={direction} data-outcome={result.outcome}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Rapport de bord · {briefing.shipLabel}</p>
        <h2 className={styles.title}>{debrief.title}</h2>
        <p className={styles.lead} role="status">{debrief.body}</p>
        {nativeResultSaveError && <div role="alert" className={styles.honorWarning} data-boarding-result-save-refused>
          <p>Le résultat de cet abordage n’a pas pu être enregistré. La partie est terminée ; garde cet écran ouvert et réessaie la sauvegarde avant de quitter.</p>
          <button type="button" className={styles.primary} onClick={() => {
            if (commitNativeResult(result)) setPhase(nativeOutboundTerminalV14.current ? "debrief" : "departure");
          }}>Réessayer l’enregistrement du résultat</button>
        </div>}
        <dl className={styles.ledger}>
          <div><dt>Navire</dt><dd>{briefing.shipLabel}</dd></div>
          <div><dt>{direction === "attack" ? "Maître du bord" : "Chef d'abordage"}</dt><dd>{briefing.bossName}</dd></div>
          <div><dt>Approche</dt><dd>{result.approach === "stealth" ? "Infiltration" : "Assaut"}</dd></div>
          {result.hostileAlertsV2 !== undefined && <div><dt>Alertes ennemies réellement levées</dt>
            <dd>{result.hostileAlertsV2}</dd></div>}
          {result.shipFate && <div><dt>Sort du bâtiment</dt><dd>{fate}</dd></div>}
          {result.escapeSeconds !== undefined &&
            <div><dt>Fuite sous chrono</dt><dd>{result.escapeSeconds} s · protection {result.escapeIntegrity}%</dd></div>}
          {result.cargoReturnV19 && !nativeResultSaveError && <div data-boarding-cargo-reception-v19>
            <dt>La soute sous écoute</dt><dd>{boardingCargoReceptionLabelV19(result.cargoReturnV19)}</dd>
          </div>}
          {result.boardingCaptivesOutcomeV10 && <div data-boarding-captives-outcome-v10>
            <dt>Vie prisonnière présente sur cette coque</dt>
            <dd>{result.boardingCaptivesOutcomeV10.rescued.length} captif(s) véritablement embarqué(s)
              · {result.boardingCaptivesOutcomeV10.missing.length} laissé(s) ou non localisé(s)
              · {result.boardingCaptivesOutcomeV10.dead.length} mort(s) confirmé(s)
            </dd>
          </div>}
          {result.boardingCrewOutcomeV6 && <div data-boarding-crew-outcome-v6>
            <dt>Acolytes physiquement évacués</dt>
            <dd>{result.boardingCrewOutcomeV6.extracted.length} embarqués ·
              {result.boardingCrewOutcomeV6.leftBehind.length} laissés ou portés disparus
              {result.boardingCrewOutcomeV6.members.map(member =>
                <span key={member.id}> · {expeditionMember(member.id)?.name} :
                  {member.status === "extracted" ? " à bord" : " sort non confirmé"}</span>)}
            </dd>
          </div>}
          {result.reactorDisarmedV5 && <div data-boarding-disarm-receipt><dt>Désarmement du réacteur</dt>
            <dd>Effectué physiquement au terminal · aucune destruction attribuée</dd></div>}
          {result.sabotageMethod && <div><dt>Sabotage</dt><dd>{result.sabotageMethod === "overload" ? "Surcharge" :
            result.sabotageMethod === "charges" ? "Charges" : "Différé"}</dd></div>}
          <div data-dishonour={result.dishonour}><dt>Marques de déshonneur</dt>
            <dd>{result.dishonour === 0 ? "Aucune" : result.dishonour}</dd></div>
        </dl>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-ship-boarding-continue onClick={report} autoFocus
            disabled={nativeResultSaveError}>
            {props.contractBrief || direction === "defence" ? "Retourner au poste de commandement" : "Regagner la carte spatiale"}
          </button>
        </div>
      </div>
    </section>;
  }

  return <section ref={rootRef} inert={props.suspended || undefined} className={styles.shell} data-gamepad-scene-v1="boarding"
    data-ship-boarding-v1="briefing" data-direction={direction} data-level-id={level.id}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>{direction === "attack" ? "Ordre d'abordage" : "Alerte de coque"} · {briefing.location}</p>
        <h2 className={styles.title}>{briefing.title}</h2>
        <p className={styles.subtitle}>{briefing.subtitle}</p>
      </header>
      <p className={styles.lead}>{briefing.text}</p>
      {props.contractBrief && <p className={styles.subtitle} data-boarding-contract>{props.contractBrief}</p>}
      {cargoLog && <p className={styles.subtitle} data-boarding-cargo-briefing-v19>
        <strong>La soute sous écoute</strong> · Un captif est retenu en soute. Approche-toi pour le libérer.
        Au retour, tu peux aussi copier le registre des entrées au lecteur de la soute.
        Ramène la copie ou le captif au sas, ou les deux. Seul le dégagement du navire confirme leur arrivée.
      </p>}
      {nativeDurableV14 && <p className={styles.subtitle} data-boarding-continuity-v14>
        Cet abordage engage une seule rencontre. Tu peux suspendre le combat après confirmation de la sauvegarde,
        puis reprendre avec le même équipement et les mêmes blessures. Une mort définitive clôt cet abordage.
      </p>}
      {direction === "attack" && <section aria-label="Approche d'abordage">
        <h3>Choisir l’approche</h3>
        <div className={styles.approachChoices}>
          <button type="button" aria-pressed={approach === "stealth"} onClick={() => setApproach("stealth")} data-boarding-approach="stealth">
            Infiltration · présence initiale réduite
          </button>
          <button type="button" aria-pressed={approach === "assault"} onClick={() => setApproach("assault")} data-boarding-approach="assault">
            Assaut direct · résistance maximale
          </button>
        </div>
        <p className={styles.subtitle}>Le camouflage, les sons et les réactions des ennemis restent gérés par le moteur de chasse.
          L’infiltration ne garantit pas une traversée sans être repéré.</p>
      </section>}
      {direction === "attack" && eligibleCrewV6.length > 0 && <section data-boarding-crew-v6>
        <h3>Escouade embarquée au sas — au choix</h3>
        <p>Seuls les chasseurs réellement recrutés, affectés, disponibles et installés sur ton navire
          peuvent être sélectionnés. Pars seul ou avec exactement deux membres de ta triade.
          Ils seront physiquement présents dans la chasse, pourront être blessés, et leur extraction
          restera à confirmer au retour. Aucune apparition automatique depuis la réserve.</p>
        <div className={styles.approachChoices}>
          {eligibleCrewV6.map(id => <button key={id} type="button" aria-pressed={selectedCrewV6.includes(id)}
            data-boarding-crew-select={id} onClick={() => setSelectedCrewV6(current =>
              current.includes(id) ? current.filter(item => item !== id) :
                current.length < 2 ? [...current, id] : current)}>
            {expeditionMember(id)?.name} · {expeditionMember(id)?.role}
          </button>)}
          <button type="button" onClick={() => setSelectedCrewV6([])}
            aria-pressed={selectedCrewV6.length === 0}>Partir seul</button>
        </div>
        {selectedCrewV6.length === 1 && <p role="status">Choisis un second membre ou pars seul : le modèle
          de triade physique requiert deux chasseurs.</p>}
      </section>}
      <div className={styles.hull} role="img"
        aria-label={"Plan des ponts : " + briefing.decks.map(deck => deck.label).join(", ")}>
        {briefing.decks.map((deck, index) => <div key={index} className={styles.deck} data-deck={deck.kind}
          style={{ flexGrow: deck.width }}><span>{deck.label}</span></div>)}
      </div>
      {interior && <details className={styles.interiorPlan} data-boarding-interior-v5>
        <summary>Plan complet du bord · {interior.rooms.length} compartiments, {interior.doorways.length} passages, {interior.doorways.filter(door => door.locked).length} sas scellés</summary>
        <p data-board-systems-v8>
          {cabinCount} cabine(s) mobile(s) · {magneticLiftCount} champ(s) de levage · {breachCount} fuite(s) de pression potentielle(s).
          Les cabines ont deux arrêts et transportent le chasseur lorsqu’il se tient sur leur plateforme.
          Les compartiments perdent de l’air si une fuite reste active ; une cloison scellée limite la propagation.
          Approche la dalle de réparation pour colmater le conduit.
        </p>
        <p>Les passerelles, échelles, couvertures, portes scellées et dalles de pression sont de vrais éléments du moteur de combat.
          Marche sur la dalle avant le sas pour le déverrouiller ; les panneaux et trophées restent décoratifs.</p>
        <ol>
          {interior.rooms.map(room => <li key={room.id} data-interior-room={room.kind}>
            <strong>{room.title}</strong>
            <small>{room.deckLevel} · {room.atmosphere} · résistance {room.resistance}</small>
            <span>{room.objectives.join(" · ")}</span>
          </li>)}
        </ol>
      </details>}
      <div className={styles.columns}>
        <section>
          <h3>Ce qu’il faut accomplir</h3>
          <ol className={styles.objectives}>
            {briefing.objectives.map(objective => <li key={objective.id}>
              <strong>{objective.label}</strong><span>{objective.description}</span></li>)}
          </ol>
        </section>
        <section>
          <h3>À bord</h3>
          <dl className={styles.ledger}>
            <div><dt>Équipage</dt><dd>{briefing.crew}</dd></div>
            <div><dt>{direction === "attack" ? "Maître du bord" : "Chef d'abordage"}</dt><dd>{briefing.bossName}</dd></div>
          </dl>
          <h3>Le code</h3>
          <ul className={styles.code}>{briefing.honourCode.map(line => <li key={line}>{line}</li>)}</ul>
        </section>
        <section>
          <h3>Gestes</h3>
          <dl className={styles.controls}>
            {controls.map(control => <div key={control.id}><dt>{control.label}</dt><dd>{control.keys}</dd></div>)}
          </dl>
        </section>
      </div>
      <div className={styles.actions}>
        {direction === "attack" && onExit &&
          <button type="button" className={styles.secondary} data-ship-boarding-exit onClick={onExit}>Larguer les grappins</button>}
        <button type="button" className={styles.primary} data-ship-boarding-start
          disabled={selectedCrewV6.length === 1 || selectedCrewV6.length === 2 && !readyCrewV6}
          onClick={() => setPhase("hunt")} autoFocus>
          {direction === "attack" ? "Franchir le sas" : "Aux postes de défense"}
        </button>
      </div>
    </div>
  </section>;
}

export default ShipBoardingV1;
