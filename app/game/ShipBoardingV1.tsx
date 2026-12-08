"use client";

import { Suspense, lazy, useCallback, useMemo, useRef, useState } from "react";
import styles from "./ShipBoardingV1.module.css";
import { controlActionShortcut } from "./controlBindingLabels";
import { useMenuGamepad } from "./useMenuGamepad";
import { controlBindingsForContext, type ControlBindings } from "./systems/controlBindings";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  shipBoardingOutcomeV1,
  type ShipBoardingDirectionV1, type ShipBoardingResultV1,
} from "./systems/shipBoardingV1";
import type { GameMusicContext, GameSfxId } from "./sound";
import { createDeepShipBoardingV5 } from "./systems/shipBoardingInteriorsV5";
import {
  tuneShipBoardingApproachV9,
  type ShipBoardingApproachV9,
} from "./systems/shipBoardingEscapeV9";
import type { DifficultyId, HunterAppearance, Loadout, MissionResult, PlayerInventory } from "./types";
import type { ShipId } from "./shipCatalogue";
import { boardingTerrainContinuityV12, type ShipBoardingTerrainSnapshotV12 } from "./systems/shipBoardingContinuityV12";

const HuntCanvas = lazy(() => import("./HuntCanvas"));
const ShipBoardingEscapeV9 = lazy(() => import("./ShipBoardingEscapeV9"));

/**
 * Ship boarding on foot (V1): diegetic briefing → real-time hunt level inside
 * the ship → debrief. Space exploration only; it never touches the campaign
 * active-hunt slot, mission progress or rewards.
 *
 * `onComplete` fires exactly once, when the player leaves the debrief.
 * `onExit` (attack only) lets the player cast off from the briefing before any
 * fighting; it reports no result. Main thread, client component.
 *
 * @example
 * <ShipBoardingV1 {...spaceBattleBoardingToShipBoardingV1(battleResult)} loadout={save.loadout}
 *   inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
 *   reducedGore={save.settings.reducedGore} screenShake={save.settings.screenShake}
 *   highContrastVision={save.settings.highContrastVision}
 *   onComplete={(result) => record(shipBoardingToEncounterOutcomeV1(result), result.dishonour)} />
 */
export interface ShipBoardingV1Props {
  direction: ShipBoardingDirectionV1;
  /** Space-battle enemy class id; unknown ids fall back to the default class. */
  shipClassId: string;
  seed: number;
  /** Display name of the hostile ship. */
  enemyName: string;
  loadout: Loadout;
  inventory: PlayerInventory;
  appearance: HunterAppearance;
  difficulty: DifficultyId;
  controlBindings?: ControlBindings;
  huntAccessibility?: HuntAccessibilityV112;
  reducedGore?: boolean;
  screenShake?: boolean;
  highContrastVision?: boolean;
  reducedMotion?: boolean;
  /** The actual personal hull from the authenticated V159 receipt, never the attacked ship. */
  personalShipId?: ShipId | null;
  onSound?(sound: GameSfxId): void;
  onMusicContext?(context: GameMusicContext | null): void;
  onComplete(result: ShipBoardingResultV1): void;
  onExit?(): void;
}

type Phase = "briefing" | "hunt" | "decision" | "escape" | "debrief";

/** See {@link ShipBoardingV1Props}. */
export function ShipBoardingV1(props: ShipBoardingV1Props) {
  const { direction, shipClassId, seed, enemyName, onComplete, onExit } = props;
  const boarding = useMemo(() => createDeepShipBoardingV5({ direction, shipClassId, seed, enemyName }),
    [direction, shipClassId, seed, enemyName]);
  const { briefing, mission, level, errors, interior } = boarding;
  const cabinCount = level.terrain?.primitives?.filter(p => p.kind === "ship-cabin-lift").length ?? 0;
  const breachCount = level.terrain?.primitives?.filter(p => p.kind === "vacuum-leak").length ?? 0;
  const magneticLiftCount = level.terrain?.primitives?.filter(p => p.kind === "ship-gravlift").length ?? 0;
  const [phase, setPhase] = useState<Phase>("briefing");
  const [approach, setApproach] = useState<ShipBoardingApproachV9>("furtif");
  const [returnModeV10,setReturnModeV10] = useState<"intact"|"sabotage">("intact");
  const [terrainAtVictoryV12,setTerrainAtVictoryV12]=useState<ShipBoardingTerrainSnapshotV12|null>(null);
  const approachMission = useMemo(() => tuneShipBoardingApproachV9(mission,approach),[mission,approach]);
  const [result, setResult] = useState<ShipBoardingResultV1 | null>(null);
  const rootRef = useRef<HTMLElement>(null);
  // Pad on the briefing and debrief plates (A confirms, B casts off like the exit button, d-pad focus).
  // During the hunt phase HuntCanvas owns the pad, pause menu included.
  useMenuGamepad(rootRef, phase !== "hunt" && phase !== "escape", `ship-boarding:${phase}:${errors.length}`, () => { if (phase === "briefing" || errors.length > 0) onExit?.(); });
  const settled = useRef(false);
  const reported = useRef(false);
  const controls = useMemo(() => {
    const entries = controlBindingsForContext("hunt", props.controlBindings);
    return briefing.controlActionIds.flatMap((actionId) => {
      const entry = entries.find((item) => item.actionId === actionId);
      return entry ? [{ id: entry.actionId, label: entry.label, keys: controlActionShortcut(entry.actionId, props.controlBindings) }] : [];
    });
  }, [briefing.controlActionIds, props.controlBindings]);

  const settle = useCallback((missionResult: MissionResult, aborted: boolean) => {
    if (settled.current) return;
    settled.current = true;
    const combat=shipBoardingOutcomeV1(aborted ? { ...missionResult, outcome: "abandoned" } : missionResult, direction);
    setResult(combat);
    setPhase(direction==="attack"&&combat.outcome==="captured"?"decision":"debrief");
  }, [direction]);
  const finish = useCallback((missionResult: MissionResult) => settle(missionResult, false), [settle]);
  const abort = useCallback((missionResult: MissionResult) => settle(missionResult, true), [settle]);
  const leaveIntact = () => {
    if(!result || result.outcome!=="captured" || phase!=="decision")return;
    setReturnModeV10("intact");
    setPhase("escape");
  };
  const startSabotage = () => {
    if(!result || result.outcome!=="captured" || phase!=="decision")return;
    setReturnModeV10("sabotage");
    setPhase("escape");
  };
  const finishEvacuation = (escape:{escaped:boolean;secondsLeft:number;alarmCount:number}) => {
    if(!result || result.outcome!=="captured" || phase!=="escape")return;
    const aftermathV9={
      approach,
      fate:returnModeV10==="intact"
        ? (escape.escaped?"intact" as const:"lost-on-retreat" as const)
        : (escape.escaped?"destroyed" as const:"lost-in-blast" as const),
      secondsLeft:returnModeV10==="intact"?null:escape.escaped?escape.secondsLeft:0,
      alarmCount:escape.alarmCount,
    };
    setResult({
      ...result,
      outcome:escape.escaped?"captured":"lost",
      aftermathV9,
    });
    setPhase("debrief");
  };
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
    return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding" data-ship-boarding-v1="hunt" data-direction={direction} data-level-id={level.id}>
      <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">Ouverture du sas…</p>}>
          <HuntCanvas key={level.id+"-"+approach} mission={approachMission} customLevel={level} encounterRun={boarding.encounterRun}
            loadout={props.loadout} inventory={props.inventory} appearance={props.appearance} difficulty={props.difficulty}
            controlBindings={props.controlBindings} huntAccessibility={props.huntAccessibility}
            reducedGore={props.reducedGore ?? false} screenShake={props.screenShake ?? true}
            highContrastVision={props.highContrastVision ?? false}
            onSound={props.onSound} onMusicContext={props.onMusicContext} onFinish={finish} onAbort={abort}
            onBoardingTerrainV12={setTerrainAtVictoryV12} />
        </Suspense>
      </div>
    </section>;
  }

  if (phase === "decision" && result?.outcome==="captured") {
    const nativeExit=boardingTerrainContinuityV12(
      interior,level.terrain?.primitives??[],"intact",terrainAtVictoryV12,
    );
    return <section ref={rootRef} className={styles.shell} data-ship-boarding-v1="decision"
      data-direction={direction} data-approach={approach}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Maître du bord neutralisé · décision de chasse</p>
        <h2 className={styles.title}>Comment terminer cet abordage ?</h2>
        <p className={styles.lead}>Le navire ennemi est temporairement sécurisé. Les deux issues exigent de
          rejoindre physiquement ta navette par les coursives et sas du navire.
          Laisser la coque intacte évite le compte à rebours, alors qu'une
          surcharge du réacteur attire des renforts. Aucune coque adverse
          n'est attribuée sans reçu de propriété.</p>
        <dl className={styles.ledger} data-board-continuity-v12>
          <div><dt>Intégrité du chasseur</dt><dd>{nativeExit.hunterHealthPercent}%</dd></div>
          <div><dt>Endurance restante</dt><dd>{nativeExit.hunterStaminaPercent}%</dd></div>
          <div><dt>Énergie d'équipement restante</dt><dd>{nativeExit.hunterEnergyPercent}%</dd></div>
          <div><dt>Camouflage en fin de chasse</dt><dd>{nativeExit.hunterCloaked?"Actif":"Inactif"}</dd></div>
          <div><dt>Cloisons déjà déverrouillées</dt><dd>{nativeExit.alreadyOpenDoors}</dd></div>
          <div><dt>Fuites déjà réparées</dt><dd>{nativeExit.alreadySealedLeaks}</dd></div>
        </dl>
        <p>Ces états viennent de la chasse précédente. Une surcharge peut
          réenclencher des cloisons de sécurité, mais les fuites colmatées
          restent réparées. Aucun choix ne rend gratuitement la santé ou l'endurance.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.secondary} data-boarding-v9-intact
            data-boarding-return-v10 onClick={leaveIntact}>
            Rejoindre la navette · coque ennemie intacte
          </button>
          <button type="button" className={styles.primary} data-boarding-v9-sabotage
            onClick={startSabotage}>Saboter le réacteur · évacuation sous chrono</button>
        </div>
      </div>
    </section>;
  }
  if (phase === "escape" && result?.outcome==="captured") {
    return <section ref={rootRef} className={styles.shell} data-ship-boarding-v1="escape"
      data-direction={direction}>
      <Suspense fallback={<p role="status">Activation de la surcharge, ouverture des issues de secours…</p>}>
        <ShipBoardingEscapeV9 key={returnModeV10} plan={interior} approach={approach}
          mode={returnModeV10} pressurePrimitives={level.terrain?.primitives}
          initialTerrainV12={terrainAtVictoryV12}
          personalShipId={props.personalShipId}
          reducedMotion={props.reducedMotion ?? false}
          interactButton={props.huntAccessibility?.gamepadButtons.interact ?? 1}
          cloakButton={props.huntAccessibility?.gamepadButtons.cloak ?? 3}
          onComplete={finishEvacuation} />
      </Suspense>
    </section>;
  }

  if (phase === "debrief" && result) {
    const ending=result.aftermathV9?.fate;
    const text = ending==="destroyed"
      ? {title:"Retour confirmé · navire détruit",body:"La navette a quitté les coursives avant l'explosion. Le navire ennemi ne peut plus être capturé ni pillé."}
      : ending==="lost-in-blast"
      ? {title:"Surcharge et évacuation manquée",body:"La navette n'a pas été atteinte avant l'explosion. La chasse est perdue sans butin ni prime ; le destin du personnage suit encore les règles de campagne."}
      : ending==="lost-on-retreat"
      ? {title:"Retrait manqué",body:"Le chasseur n'a pas regagné son propre vaisseau. L'ennemi reste intact, sans aucune prise."}
      : ending==="intact"
      ? {title:"Retour à bord",body:"Le chasseur est revenu physiquement à sa navette. Le navire ennemi est laissé intact."}
      : briefing.debrief[result.outcome] ?? { title: "Abordage terminé", body: "" };
    return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding" data-ship-boarding-v1="debrief" data-direction={direction} data-outcome={result.outcome}>
      <div className={styles.plate}>
        <p className={styles.eyebrow}>Rapport de bord · {briefing.shipLabel}</p>
        <h2 className={styles.title}>{text.title}</h2>
        <p className={styles.lead} role="status">{text.body}</p>
        <dl className={styles.ledger}>
          <div><dt>Navire</dt><dd>{briefing.shipLabel}</dd></div>
          <div><dt>{direction === "attack" ? "Maître du bord" : "Chef d’abordage"}</dt><dd>{briefing.bossName}</dd></div>
          {result.aftermathV9 && <div data-boarding-aftermath-v9={result.aftermathV9.fate}>
            <dt>Sort du navire</dt><dd>{result.aftermathV9.fate==="destroyed"?"Détruit après évacuation":
              result.aftermathV9.fate==="intact"?"Resté intact":
              result.aftermathV9.fate==="lost-on-retreat"?"Intact · retrait échoué":"Détruit avant extraction"}</dd>
            <dt>Approche</dt><dd>{result.aftermathV9.approach==="furtif"?"Furtive":"Assaut frontal"}</dd>
            <dt>Alerte</dt><dd>{result.aftermathV9.alarmCount} alarme(s) majeure(s)</dd>
          </div>}
          <div data-dishonour={result.dishonour}><dt>Marques de déshonneur</dt>
            <dd>{result.dishonour === 0 ? "Aucune" : result.dishonour}</dd></div>
        </dl>
        <div className={styles.actions}>
          <button type="button" className={styles.primary} data-ship-boarding-continue onClick={report} autoFocus>Regagner la passerelle</button>
        </div>
      </div>
    </section>;
  }

  return <section ref={rootRef} className={styles.shell} data-gamepad-scene-v1="boarding" data-ship-boarding-v1="briefing" data-direction={direction} data-level-id={level.id}>
    <div className={styles.plate}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>{direction === "attack" ? "Ordre d’abordage" : "Alerte de coque"} · {briefing.location}</p>
        <h2 className={styles.title}>{briefing.title}</h2>
        <p className={styles.subtitle}>{briefing.subtitle}</p>
      </header>
      <p className={styles.lead}>{briefing.text}</p>
      <div className={styles.hull} role="img"
        aria-label={`Plan des ponts : ${briefing.decks.map((deck) => deck.label).join(", ")}`}>
        {briefing.decks.map((deck, index) => <div key={index} className={styles.deck} data-deck={deck.kind}
          style={{ flexGrow: deck.width }}><span>{deck.label}</span></div>)}
      </div>
      <details className={styles.interiorPlan} data-boarding-interior-v5>
        <summary>Plan complet du bord · {interior.rooms.length} compartiments, {interior.doorways.length} passages, {interior.doorways.filter(door => door.locked).length} sas scellés</summary>
        <p data-board-systems-v8>
          {cabinCount} cabine(s) mobile(s) · {magneticLiftCount} champ(s) de levage · {breachCount} fuite(s) de pression potentielle(s).
          Les cabines ont deux arrêts et transportent le chasseur lorsqu'il se tient sur leur plateforme.
          Les compartiments perdent de l'air si une fuite reste active ; une cloison scellée limite la propagation.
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
      </details>
      <div className={styles.columns}>
        <section>
          <h3>Ce qu’il faut accomplir</h3>
          <ol className={styles.objectives}>
            {briefing.objectives.map((objective) => <li key={objective.id}>
              <strong>{objective.label}</strong><span>{objective.description}</span></li>)}
          </ol>
        </section>
        <section>
          <h3>À bord</h3>
          <dl className={styles.ledger}>
            <div><dt>Équipage</dt><dd>{briefing.crew}</dd></div>
            <div><dt>{direction === "attack" ? "Maître du bord" : "Chef d’abordage"}</dt><dd>{briefing.bossName}</dd></div>
          </dl>
          <h3>Le code</h3>
          <ul className={styles.code}>{briefing.honourCode.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
        <section>
          <h3>Gestes</h3>
          <dl className={styles.controls}>
            {controls.map((control) => <div key={control.id}><dt>{control.label}</dt><dd>{control.keys}</dd></div>)}
          </dl>
        </section>
      </div>
      {direction === "attack" && <div className={styles.boardingStyleV9}
        aria-label="Approche de l'abordage" data-boarding-approach-v9>
        <h3>Choisir la méthode d'abordage</h3>
        <button type="button" aria-pressed={approach==="furtif"} onClick={()=>setApproach("furtif")}>
          Furtif · patrouilles réduites, alerte plus tardive
        </button>
        <button type="button" aria-pressed={approach==="assaut"} onClick={()=>setApproach("assaut")}>
          Assaut · renforts immédiats, résistance plus forte
        </button>
        <p>Cette décision modifie les véritables vagues ennemies dans le moteur HuntCanvas.
          Le choix du sabotage se fera après la victoire, et l'extraction restera obligatoire.</p>
      </div>}
      <div className={styles.actions}>
        {direction === "attack" && onExit &&
          <button type="button" className={styles.secondary} data-ship-boarding-exit onClick={onExit}>Larguer les grappins</button>}
        <button type="button" className={styles.primary} data-ship-boarding-start onClick={() => setPhase("hunt")} autoFocus>
          {direction === "attack" ? "Franchir le sas" : "Aux postes de défense"}
        </button>
      </div>
    </div>
  </section>;
}

export default ShipBoardingV1;
