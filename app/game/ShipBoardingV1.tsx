"use client";

import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./ShipBoardingV1.module.css";
import ShipHullImage from "./ShipHullImage";
import { shipForId, shipProfileAssetPath, type ShipId } from "./shipCatalogue";
import { controlActionShortcut } from "./controlBindingLabels";
import { useMenuGamepad } from "./useMenuGamepad";
import { controlBindingsForContext, type ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  createShipBoardingV1, shipBoardingOutcomeV1,
  type ShipBoardingDirectionV1, type ShipBoardingResultV1,
} from "./systems/shipBoardingV1";
import {
  prepareBoardingEscapeV2, prepareBoardingReturnV2, resolveBoardingDepartureV2,
  resolveBoardingWithdrawalV3, resolveBoardingLostV6,
  type BoardingApproachV2, type BoardingEscapeStateV2, type BoardingSabotageV2,
} from "./systems/shipBoardingResolutionV2";
import ShipBoardingEscapeV2 from "./ShipBoardingEscapeV2";
import type { GameMusicContext, GameSfxId } from "./sound";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory } from "./types";
import type { ShipBoardingResumeV4 } from "./systems/shipBoardingResumeV4";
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
  controlBindings?: ControlBindings;
  huntAccessibility?: HuntAccessibilityV112;
  reducedGore?: boolean;
  screenShake?: boolean;
  highContrastVision?: boolean;
  onSound?(sound: GameSfxId): void;
  onMusicContext?(context: GameMusicContext | null): void;
  onComplete(result: ShipBoardingResultV1): void;
  /** Only route-encounter boardings have durable checkpoint ownership. */
  resume?: ShipBoardingResumeV4 | null;
  /** Must confirm the initial checkpoint before the evacuation begins. */
  onEscapeCheckpoint?(state: BoardingEscapeStateV2,
    decision: ShipBoardingResumeV4["decision"], base: ShipBoardingResultV1): boolean;
  onExit?(): void;
}
type Phase = "briefing" | "hunt" | "decision" | "escape" | "departure" | "debrief";

export function ShipBoardingV1(props: ShipBoardingV1Props) {
  const { direction, shipClassId, seed, enemyName, onComplete, onExit } = props;
  const [phase, setPhase] = useState<Phase>(() => props.resume ? "escape" : "briefing");
  const [approach, setApproach] = useState<BoardingApproachV2>(() => props.resume?.approach ?? "assault");
  const [method, setMethod] = useState<BoardingSabotageV2>("overload");
  const [baseResult, setBaseResult] = useState<ShipBoardingResultV1 | null>(
    () => props.resume?.baseResult ?? null);
  const [result, setResult] = useState<ShipBoardingResultV1 | null>(null);
  const [escape, setEscape] = useState<BoardingEscapeStateV2 | null>(
    () => props.resume?.escape ?? null);
  const [departureChoice, setDepartureChoice] = useState<"claim" | "leave" | "withdraw" | null>(
    () => props.resume?.decision === "sabotage" ? null : props.resume?.decision ?? null);
  const [checkpointError, setCheckpointError] = useState(false);
  const [selectedCrewV6, setSelectedCrewV6] = useState<ExpeditionMemberId[]>([]);
  const eligibleCrewV6 = [...new Set((props.boardingCrewCandidatesV6 ?? [])
    .filter(id => !!expeditionMember(id)))].slice(0, 5);
  const readyCrewV6 = direction === "attack" && !!props.boardingRunIdV6 &&
    selectedCrewV6.length === 2 && selectedCrewV6.every(id => eligibleCrewV6.includes(id));
  const crewPlanV6: PlanetInsertionPlan | undefined = readyCrewV6 ? {
    version: 1, method: "ship", team: "triad",
    memberIds: [selectedCrewV6[0], selectedCrewV6[1]],
  } : undefined;
  // Actual hazard instance from the finished HuntCanvas, not a fictional
  // second set of generated doors. Optional on resumed V4 archives.
  const [worldHazardsV5, setWorldHazardsV5] = useState<MissionResult["boardingWorldHazardsV5"]>();
  const [worldHazardElapsedV5, setWorldHazardElapsedV5] = useState(0);
  /** The exact same 2D platforms, climbables, hazards and player Y as the hunt. */
  const [worldGeometryV7, setWorldGeometryV7] = useState<MissionResult["boardingWorldGeometryV7"]>();
  const effectiveApproach = direction === "attack" ? approach : "assault";
  const boarding = useMemo(
    () => createShipBoardingV1({ direction, shipClassId, seed, enemyName, approach: effectiveApproach }),
    [direction, shipClassId, seed, enemyName, effectiveApproach],
  );
  const { briefing, mission, level, errors, captivesV10 } = boarding;
  const rootRef = useRef<HTMLElement>(null);
  const settled = useRef(false);
  const reported = useRef(false);
  // One original procedural explosion cue synchronized with the CSS space vignette.
  // No extracted sound from films or licensed recordings.
  useEffect(() => {
    if (phase !== "departure" || result?.shipFate !== "destroyed") return;
    const timer = window.setTimeout(() => {
      if (!document.hidden) props.onSound?.("pod-detonate");
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [phase, result?.shipFate, props.onSound]);

  // HuntCanvas and the real-time escape own their gamepads; menu navigation
  // must not steal buttons or synthesize an exit during those phases.
  useMenuGamepad(rootRef, phase !== "hunt" && phase !== "escape",
    "ship-boarding:" + phase + ":" + errors.length,
    () => { if (phase === "briefing" || errors.length > 0) onExit?.(); });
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
        props.playerHullPercent, missionResult.boardingWorldHazardsV5,
        missionResult.boardingHazardElapsedV5 ?? 0, base.boardingCrewWitnessV6,
        missionResult.boardingWorldGeometryV7,base.boardingCaptivesWitnessV10);
      if (props.onEscapeCheckpoint?.(planned, "withdraw", base) === false) {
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
    props.playerHullPercent, props.onEscapeCheckpoint]);
  const finish = useCallback((missionResult: MissionResult) => settle(missionResult, false), [settle]);
  const abort = useCallback((missionResult: MissionResult) => settle(missionResult, true), [settle]);

  const selectDeparture = (decision: "leave" | "claim") => {
    if (!baseResult) return;
    const planned = prepareBoardingReturnV2(briefing.decks, seed, effectiveApproach,
      baseResult.hostileAlertsV2 ?? 0, baseResult.exitVitalsV2,
      baseResult.survivingHostilesV3 ?? [], baseResult.exitPositionV3,
      props.playerHullPercent, worldHazardsV5, worldHazardElapsedV5,
      baseResult.boardingCrewWitnessV6, worldGeometryV7,
      baseResult.boardingCaptivesWitnessV10);
    if (props.onEscapeCheckpoint?.(planned, decision, baseResult) === false) {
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
      props.playerHullPercent, worldHazardsV5, worldHazardElapsedV5,
      baseResult.boardingCrewWitnessV6, worldGeometryV7,
      baseResult.boardingCaptivesWitnessV10);
    if (props.onEscapeCheckpoint?.(state, "sabotage", baseResult) === false) {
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
    if (reported.current || !result) return;
    reported.current = true;
    onComplete(result);
  };

  if (errors.length > 0) {
    return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding" data-ship-boarding-v1="invalid" data-direction={direction}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Abordage impossible</p>
        <h2 className={styles.title}>Le plan des ponts est illisible</h2>
        <p className={styles.lead} role="alert">Le relevé de coque ne permet pas de s’y engager. Aucun combat n’a été joué et aucun résultat n’est consigné.</p>
        {onExit && <div className={styles.actions}><button type="button" className={styles.secondary} onClick={onExit}>Revenir à la passerelle</button></div>}
      </div>
    </section>;
  }

  if (phase === "hunt") {
    return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding" data-ship-boarding-v1="hunt"
      data-direction={direction} data-level-id={level.id} data-approach={effectiveApproach}>
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Ouverture du sas…</p>}>
          <HuntCanvas key={level.id} mission={mission} customLevel={level} encounterRun={boarding.encounterRun}
            boardingCaptivesV10={captivesV10}
            insertionPlan={crewPlanV6} insertionRunId={crewPlanV6 ? props.boardingRunIdV6 : undefined}
            loadout={props.loadout} inventory={props.inventory} appearance={props.appearance} difficulty={props.difficulty}
            controlBindings={props.controlBindings} huntAccessibility={props.huntAccessibility}
            reducedGore={props.reducedGore ?? false} screenShake={props.screenShake ?? true}
            highContrastVision={props.highContrastVision ?? false}
            onSound={props.onSound} onMusicContext={props.onMusicContext} onFinish={finish} onAbort={abort} />
        </Suspense>
      </div>
    </section>;
  }

  if (phase === "escape" && escape) {
    return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding" data-ship-boarding-v1="escape">
      <ShipBoardingEscapeV2 initial={escape} appearance={props.appearance} loadout={props.loadout}
        playerShipId={props.playerShipId}
        world={level.world} withdrawal={departureChoice === "withdraw"}
        onCancelSabotage={cancelSabotage} onFinish={finishEscape} onSound={props.onSound}
        onCheckpoint={state => baseResult && props.onEscapeCheckpoint
          ? props.onEscapeCheckpoint(state,
            state.mission === "sabotage" ? "sabotage" : departureChoice ?? "leave", baseResult)
          : true} />
    </section>;
  }

  if (phase === "decision" && baseResult) {
    return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding"
      data-ship-boarding-v1="decision" data-approach={effectiveApproach}>
      <div className={styles.plate}>
        {checkpointError && <p role="alert" className={styles.honorWarning}>
          Le point de reprise n'a pas été confirmé : vérifie la sauvegarde avant de quitter le vaisseau.
          Relance ton choix pour réessayer.</p>}
        <p className={styles.eyebrow}>{baseResult.outcome === "withdrawn"
          ? "Repli en attente · " : "Mission de chasse accomplie · "}{briefing.shipLabel}</p>
        <h2 className={styles.title}>{baseResult.outcome === "withdrawn"
          ? "Regagne ton sas sans revendiquer la coque" : "Décide du sort du bâtiment"}</h2>
        <p className={styles.lead}>{baseResult.outcome === "withdrawn"
          ? "La chasse est interrompue. Retourne au sas depuis ta dernière position dans la coque. Aucun objectif, navire ou trophée de victoire ne sera revendiqué."
          : "Le maître du bord est défait. Les trophées appartiennent à la chasse, mais la coque, les captifs et les ressources restent des responsabilités distinctes. Ton vaisseau attend à son sas d'amarrage."}</p>
        {baseResult.outcome === "withdrawn" && <button type="button"
          className={styles.primary} onClick={() => {
            const planned = prepareBoardingReturnV2(briefing.decks, seed, effectiveApproach,
              baseResult.hostileAlertsV2 ?? 0, baseResult.exitVitalsV2,
              baseResult.survivingHostilesV3 ?? [], baseResult.exitPositionV3,
              props.playerHullPercent, worldHazardsV5, worldHazardElapsedV5,
      baseResult.boardingCrewWitnessV6, worldGeometryV7,
      baseResult.boardingCaptivesWitnessV10);
            if (props.onEscapeCheckpoint?.(planned, "withdraw", baseResult) === false) {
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
        <h3>Sabotage : armer physiquement les machines</h3>
        <p>Il faut quitter ce sas, traverser jusqu'aux machines ou à la passerelle
          pour programmer le réacteur ou poser les charges sur place. Aucun compte à rebours
          n'est déclenché avant l'armement réel. Une fois la surcharge engagée, regagne
          le premier sas avant la rupture de coque.</p>
        <div className={styles.methodChoices} role="group" aria-label="Méthode de sabotage">
          <button type="button" aria-pressed={method === "overload"} onClick={() => setMethod("overload")}>Surcharge rapide</button>
          <button type="button" aria-pressed={method === "charges"} onClick={() => setMethod("charges")}>Charges de démolition</button>
          <button type="button" aria-pressed={method === "delayed"} onClick={() => setMethod("delayed")}>Surcharge différée</button>
        </div>
        <p className={styles.honorWarning}>Code d'honneur : la destruction ne vaut pas automatiquement un trophée.
          Vérifie les captifs et les non-combattants avant de condamner une coque. Toute violation constatée pendant la
          chasse reste dans le rapport, quelle que soit l'approche choisie.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} onClick={sabotage} data-boarding-departure="sabotage">
            Rejoindre les machines et préparer le sabotage
          </button>
        </div>
        </>}
      </div>
    </section>;
  }

  if (phase === "departure" && result) {
    const destroyed = result.shipFate === "destroyed";
    const escaped = result.outcome !== "lost";
    return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding"
      data-ship-boarding-v1="departure" data-ship-fate={result.shipFate ?? "unknown"}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Vue externe · désamarrage</p>
        <h2 className={styles.title}>{!escaped ? "Perte de la liaison du chasseur" :
          result.outcome === "withdrawn" ? "Retraite effectuée — aucune prise" :
          destroyed ? "Sas verrouillé. Propulsion d'évasion." :
          result.shipFate === "prize" ? "Prise revendiquée — inspection et remorquage à confirmer" : "Le chasseur quitte le bâtiment"}</h2>
        <div className={styles.cinematicSpace} data-destroyed={destroyed}>
          <div className={styles.cinematicEnemyHull} role="img" aria-label={"Coque du " + briefing.shipLabel} />
          {escaped && <div className={styles.cinematicHunterShip}
            data-native-hull={!!props.playerShipId} role="img" aria-label="Vaisseau du chasseur en décollage">
            {props.playerShipId &&
              <ShipHullImage src={shipProfileAssetPath(props.playerShipId)}
                alt={shipForId(props.playerShipId).name} paint={null} />}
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
    return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding"
      data-ship-boarding-v1="debrief" data-direction={direction} data-outcome={result.outcome}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Rapport de bord · {briefing.shipLabel}</p>
        <h2 className={styles.title}>{debrief.title}</h2>
        <p className={styles.lead} role="status">{debrief.body}</p>
        <dl className={styles.ledger}>
          <div><dt>Navire</dt><dd>{briefing.shipLabel}</dd></div>
          <div><dt>{direction === "attack" ? "Maître du bord" : "Chef d'abordage"}</dt><dd>{briefing.bossName}</dd></div>
          <div><dt>Approche</dt><dd>{result.approach === "stealth" ? "Infiltration" : "Assaut"}</dd></div>
          {result.hostileAlertsV2 !== undefined && <div><dt>Alertes ennemies réellement levées</dt>
            <dd>{result.hostileAlertsV2}</dd></div>}
          {result.shipFate && <div><dt>Sort du bâtiment</dt><dd>{fate}</dd></div>}
          {result.escapeSeconds !== undefined &&
            <div><dt>Fuite sous chrono</dt><dd>{result.escapeSeconds} s · protection {result.escapeIntegrity}%</dd></div>}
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
          <button type="button" className={styles.primary} data-ship-boarding-continue onClick={report} autoFocus>
            {direction === "defence" ? "Retourner au poste de commandement" : "Regagner la carte spatiale"}
          </button>
        </div>
      </div>
    </section>;
  }

  return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding"
    data-ship-boarding-v1="briefing" data-direction={direction} data-level-id={level.id}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>{direction === "attack" ? "Ordre d'abordage" : "Alerte de coque"} · {briefing.location}</p>
        <h2 className={styles.title}>{briefing.title}</h2>
        <p className={styles.subtitle}>{briefing.subtitle}</p>
      </header>
      <p className={styles.lead}>{briefing.text}</p>
      {direction === "attack" && <section aria-label="Approche d'abordage">
        <h3>Choisir l'approche</h3>
        <div className={styles.approachChoices}>
          <button type="button" aria-pressed={approach === "stealth"} onClick={() => setApproach("stealth")} data-boarding-approach="stealth">
            Infiltration · présence initiale réduite
          </button>
          <button type="button" aria-pressed={approach === "assault"} onClick={() => setApproach("assault")} data-boarding-approach="assault">
            Assaut direct · résistance maximale
          </button>
        </div>
        <p className={styles.subtitle}>Le camouflage, les sons et les réactions des ennemis restent gérés par le moteur de chasse.
          L'infiltration ne garantit pas une traversée sans être repéré.</p>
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
      <div className={styles.columns}>
        <section>
          <h3>Ce qu'il faut accomplir</h3>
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
