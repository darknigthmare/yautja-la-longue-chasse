"use client";

import { Suspense, lazy, useEffect, useRef, useState, type PointerEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { HunterAppearance, Loadout } from "./types";
import type { GameSfxId } from "./sound";
import type { WorldBlueprint } from "./systems/worldBlueprints";
import { expeditionMember, expeditionMemberAppearance, expeditionMemberLoadout } from "./systems/planetInsertion";
import { BOARDING_CAPTIVE_DEFINITIONS_V10 } from "./systems/shipBoardingCaptivesV10";
import { boardingCaptiveRouteHintV11 } from "./systems/shipBoardingCaptiveNavigationV11";
import ShipHullImage from "./ShipHullImage";
import { shipForId, shipProfileAssetPath, type ShipId } from "./shipCatalogue";
const HunterRigPreview = lazy(() => import("./HunterRigPreview"));
import {
  BOARDING_REACTOR_DISARM_SECONDS_V5, cancelBoardingSabotageV3,
  nextBoardingEscapeHazardV2, stepBoardingEscapeV2,
  type BoardingEscapeInputV2, type BoardingEscapeStateV2,
} from "./systems/shipBoardingResolutionV2";
import styles from "./ShipBoardingV1.module.css";

const asTime = (seconds: number) => {
  const remaining = Math.max(0, Math.ceil(seconds));
  return Math.floor(remaining / 60) + ":" + String(remaining % 60).padStart(2, "0");
};

interface Props {
  initial: BoardingEscapeStateV2;
  appearance: HunterAppearance;
  loadout: Loadout;
  playerShipId?: ShipId;
  /** A live mission-abort retreat starts from the actual hunter position. */
  withdrawal?: boolean;
  /** Same authored geometry as the outward HuntCanvas mission, projected
   * into the reverse route. This is a visual spatial registration only. */
  world?: WorldBlueprint;
  onFinish(state: BoardingEscapeStateV2): void;
  /** Synchronous acknowledgement for a durable, owner-bound checkpoint.
   * Never displays success when the game save refuses the write. */
  onCheckpoint?(state: BoardingEscapeStateV2): boolean;
  onCancelSabotage?(): void;
  onSound?(id: GameSfxId): void;
}

/**
 * Playable return through the SAME procedural decks visited on the hunt.
 * Keyboard, gamepad and holdable touch controls share the same pure simulation.
 * Browser backgrounding pauses simulation, including the reactor clock.
 */
export default function ShipBoardingEscapeV2({
  initial, onFinish, appearance, loadout, world, onSound, withdrawal = false, onCancelSabotage,
  playerShipId, onCheckpoint,
}: Props) {
  const [state, setState] = useState(initial);
  const activeState = useRef(initial);
  const checkpointRef = useRef(onCheckpoint);
  const lastCheckpointAt = useRef(0);
  const [checkpointError, setCheckpointError] = useState(false);
  const [confirmLeaveCrewV6, setConfirmLeaveCrewV6] = useState(false);
  const [confirmLeaveCaptivesV10,setConfirmLeaveCaptivesV10]=useState(false);
  useEffect(() => { activeState.current = state; }, [state]);
  const disarmReported = useRef(false);
  useEffect(() => {
    if (!state.reactorDisarmedV5 || disarmReported.current) return;
    disarmReported.current = true;
    onCancelSabotage?.();
    checkpoint(state);
  }, [state.reactorDisarmedV5]);
  useEffect(() => { checkpointRef.current = onCheckpoint; }, [onCheckpoint]);
  const checkpoint = (snapshot: BoardingEscapeStateV2) => {
    if (!checkpointRef.current || snapshot.status !== "running") return true;
    const accepted = checkpointRef.current(snapshot);
    setCheckpointError(accepted === false);
    lastCheckpointAt.current = performance.now();
    return accepted !== false;
  };
  useEffect(() => {
    if (state.status !== "running") return;
    const now = performance.now();
    if (lastCheckpointAt.current === 0) lastCheckpointAt.current = now;
    else if (now - lastCheckpointAt.current >= 4_000) checkpoint(state);
  }, [state]);
  const [facing, setFacing] = useState<1 | -1>(1);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  const lastPaintedPosition = useRef(initial.progress);
  const pressed = useRef(new Set<string>());
  const rootRef = useRef<HTMLElement>(null);
  useEffect(() => { rootRef.current?.focus({ preventScroll: true }); }, []);
  const touch = useRef(new Set<string>());
  const reported = useRef(false);
  const lastSoundEvent = useRef(initial.event);
  const burnSoundPlayed = useRef(false);
  const soundRef = useRef(onSound);
  useEffect(() => { soundRef.current = onSound; }, [onSound]);
  useEffect(() => {
    if (state.mission === "sabotage" && state.sabotageArmed) {
      soundRef.current?.("pod-arm");
      soundRef.current?.("vacuum-field-warning");
    }
  }, [state.mission, state.sabotageArmed]);
  const finishRef = useRef(onFinish);
  useEffect(() => { finishRef.current = onFinish; }, [onFinish]);

  useEffect(() => {
    const clearHeld = () => { pressed.current.clear(); touch.current.clear(); };
    const down = (event: KeyboardEvent) => {
      if (event.code === "Escape") {
        if (!event.repeat) {
          event.preventDefault();
          clearHeld();
          setPaused(value => !value);
        }
        return;
      }
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(event.code)) event.preventDefault();
      if (!pausedRef.current) pressed.current.add(event.code);
    };
    const up = (event: KeyboardEvent) => pressed.current.delete(event.code);
    const blur = () => {
      clearHeld();
      setPaused(true);
      checkpoint(activeState.current);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    let last = performance.now();
    let lastPadPause = false;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const pad = navigator.getGamepads?.()[0];
      const padPause = !!pad?.buttons[9]?.pressed;
      if (padPause && !lastPadPause) {
        clearHeld(); setPaused(value => !value);
      }
      lastPadPause = padPause;
      if (document.hidden || pausedRef.current || padPause) { last = now; return; }
      const dt = Math.min(0.12, Math.max(0, (now - last) / 1000));
      last = now;
      const axis = pad?.axes?.[0] ?? 0;
      const held = (code: string) => pressed.current.has(code) || touch.current.has(code);
      const input: BoardingEscapeInputV2 = {
        forward: held("ArrowRight") || held("KeyD") || held("forward") || axis > 0.45 || !!pad?.buttons[15]?.pressed,
        backward: held("ArrowLeft") || held("KeyQ") || held("KeyA") || held("backward") || axis < -0.45 || !!pad?.buttons[14]?.pressed,
        sprint: held("ShiftLeft") || held("ShiftRight") || held("sprint") || !!pad?.buttons[7]?.pressed,
        interact: held("KeyE") || held("Space") || held("interact") || !!pad?.buttons[0]?.pressed,
        cloak: held("KeyC") || held("cloak") || !!pad?.buttons[4]?.pressed,
        repel: held("KeyF") || held("KeyJ") || held("repel") || !!pad?.buttons[2]?.pressed,
        disarm: held("KeyR") || held("disarm") || !!pad?.buttons[3]?.pressed,
        recallCrew: held("KeyV") || held("recallCrew") || !!pad?.buttons[12]?.pressed,
        carryCrew: held("KeyG") || held("carryCrew") || !!pad?.buttons[1]?.pressed,
        releaseCaptive:held("KeyT")||held("releaseCaptive"),
        carryCaptive:held("KeyH")||held("carryCaptive"),
        jump: held("KeyZ") || held("KeyW") || held("jump") || !!pad?.buttons[5]?.pressed,
        climbUp: held("ArrowUp") || held("climbUp") || !!pad?.buttons[12]?.pressed,
        climbDown: held("ArrowDown") || held("climbDown") || !!pad?.buttons[13]?.pressed,
      };
      if (input.forward !== input.backward) setFacing(input.forward ? 1 : -1);
      setState(previous => stepBoardingEscapeV2(previous, input, dt));
    }, 80);
    const visibility = () => {
      last = performance.now();
      if (document.hidden) blur();
    };
    const pagehide = () => checkpoint(activeState.current);
    window.addEventListener("pagehide", pagehide);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      window.removeEventListener("pagehide", pagehide);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (state.hatchSealed && !burnSoundPlayed.current) {
      burnSoundPlayed.current = true;
      soundRef.current?.("vacuum-energy");
    }
  }, [state.hatchSealed]);

  useEffect(() => {
    if (state.event === lastSoundEvent.current) return;
    lastSoundEvent.current = state.event;
    if (state.status === "lost") soundRef.current?.("defeat");
    else if (state.status === "docked") soundRef.current?.("objective");
    else if (state.event.includes("Vapeur")) soundRef.current?.("hit");
    else if (state.event.includes("Verrou")) soundRef.current?.("field-secure");
    else if (state.event.includes("Vanne de sécurité")) soundRef.current?.("field-secure");
    else if (state.event.includes("Réacteur désarmé")) soundRef.current?.("field-secure");
    else if (state.event.includes("dépressurisé")) soundRef.current?.("vacuum-field-warning");
    else if (state.event.includes("Incendie") || state.event.includes("cryogénique")) soundRef.current?.("hit");
    else if (state.event.includes("Adversaire repoussé")) soundRef.current?.("slash");
    else if (state.event.includes("hostile survivant contourné")) soundRef.current?.("cloak-on");
    else if (state.event.includes("Cloison")) soundRef.current?.("vacuum-impact");
  }, [state.event, state.status]);

  useEffect(() => {
    if (state.status === "running" || reported.current) return;
    reported.current = true;
    finishRef.current(state);
  }, [state]);

  const moving = Math.abs(state.progress - lastPaintedPosition.current) > 0.05;
  useEffect(() => { lastPaintedPosition.current = state.progress; }, [state.progress]);
  // Pixel-to-world registration shared by deck partitions, gantries,
  // reactor fixtures and security obstacles. The actor remains under
  // a fixed follow-camera while the hull moves behind them.
  const PIXELS_PER_WORLD_UNIT = .43;
  const screenX = (routeX: number) =>
    "calc(36% + " + ((routeX - state.progress) * PIXELS_PER_WORLD_UNIT).toFixed(2) + "px)";
  const atDockingHatch = state.progress >= state.distance &&
    state.status === "running" && !state.hatchSealed &&
    (!state.returnWorldV7 || !!state.returnBodyV7 &&
      state.returnBodyV7.grounded &&
      Math.abs(state.returnBodyV7.y + state.returnBodyV7.height -
        state.returnWorldV7.floorY) <= 3);
  const escapingInShip = state.hatchSealed && state.status === "running";
  const physicalRiseV7 = state.returnWorldV7 && state.returnBodyV7
    ? Math.max(0, state.returnWorldV7.floorY -
      (state.returnBodyV7.y + state.returnBodyV7.height)) : 0;
  const unaccountedCrewV6 = state.crewV6?.filter(member =>
    member.status !== "embarked" && member.status !== "left-behind") ?? [];
  const unaccountedCaptivesV10=state.captivesV10?.filter(actor=>
    actor.status!=="embarked"&&actor.status!=="left-behind"&&actor.status!=="dead")??[];
  const sabotage = state.mission === "sabotage";
  const armedSabotage = sabotage && state.sabotageArmed;
  const pending = nextBoardingEscapeHazardV2(state);
  const breach = state.sabotageArmed || state.reactorDisarmedV5
    ? state.breaches.find(item => !state.sealedBreaches.includes(item.id) &&
      state.progress >= item.from - 180 && state.progress <= item.to + 45) : null;
  const contact = state.contacts.find(enemy => enemy.status === "active" &&
    Math.abs(enemy.at - state.progress) <= 100) ?? null;
  const blockingHazard = pending && (pending.kind === "bulkhead" || pending.kind === "security") &&
    state.progress >= pending.at - 75 &&
    state.progress <= pending.at + 35 ? pending : null;
  const room = state.route.find(deck => state.progress >= deck.from && state.progress < deck.to) ?? state.route.at(-1);
  const hold = (key: string) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!pausedRef.current) touch.current.add(key);
    },
    onPointerUp: () => touch.current.delete(key),
    onPointerCancel: () => touch.current.delete(key),
    onLostPointerCapture: () => touch.current.delete(key),
  });

  return <section ref={rootRef} tabIndex={-1} className={styles.escapeShell}
    data-ship-boarding-v2="escape" data-escape-status={state.status} data-escape-paused={paused}
    onKeyDownCapture={(event: ReactKeyboardEvent<HTMLElement>) => {
      // The parent ClanShip operations dialog also owns Escape. Capture here
      // before it bubbles, otherwise pausing would close the entire boarding.
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      pressed.current.clear(); touch.current.clear();
      setPaused(value => !value);
    }}>
    <div className={styles.escapeHeader}>
      <div>
        <p className={styles.eyebrow}>{sabotage ? "Code d'urgence · Réacteur instable" :
          withdrawal ? "Retraite · chasse abandonnée" : "Extraction · SAS de retour"}</p>
        <h2 className={styles.title}>{sabotage ?
          state.sabotageArmed ? "Réacteur condamné : cours jusqu'au navire !" :
            "Infiltre les machines et arme le sabotage" :
          withdrawal ? "Bats en retraite vers le sas. La chasse n'est pas gagnée." :
          "La chasse est terminée. Regagne ton navire."}</h2>
        <p className={styles.subtitle}>Pont actuel : {room?.label ?? "Coursive"} · Le sas de retour est à l'autre extrémité.</p>
      </div>
      <button type="button" className={styles.escapePauseButton}
        data-escape-pause aria-pressed={paused}
        onClick={() => {
          pressed.current.clear(); touch.current.clear();
          if (!paused) checkpoint(state);
          setPaused(value => !value);
        }}>
        {paused ? "Reprendre" : "Pause"}
      </button>
      {sabotage && <div className={styles.escapeClock} role="timer"
        aria-label={state.sabotageArmed ? "Temps avant destruction" : "Chronomètre non déclenché"}>
        <span>{state.sabotageArmed ? "Destruction dans" : "Réacteur non armé"}</span>
        <strong>{state.sabotageArmed ? asTime(state.secondsLeft) : "EN ATTENTE"}</strong>
      </div>}
    </div>
    {sabotage && !state.sabotageArmed && state.status === "running" &&
      <div className={styles.escapeCancellation}>
        <span>La destruction n'est pas encore engagée : tu peux laisser ce navire intact.</span>
        <button type="button" data-boarding-cancel-sabotage onClick={() => {
          pressed.current.clear(); touch.current.clear();
          const next = cancelBoardingSabotageV3(state);
          setState(next);
          onCancelSabotage?.();
          checkpoint(next);
        }}>Renoncer au sabotage et rentrer sans détruire la coque</button>
      </div>}
    {sabotage && state.sabotageArmed && !state.hatchSealed &&
      <div className={styles.escapeArming} data-boarding-disarm>
        <strong>Désarmement d’urgence · retour à la console des machines</strong>
        <span>Option risquée : reviens physiquement au terminal à {Math.max(0, Math.round(Math.abs(state.armingAt - 24 - state.progress)))} unités,
          immobilise-toi et maintiens R / Y pendant {BOARDING_REACTOR_DISARM_SECONDS_V5.toFixed(1)} s.
          La destruction n’est annulée qu’une fois l’opération terminée ; le compte à rebours continue.</span>
        <progress aria-label="Désarmement manuel du réacteur" max={BOARDING_REACTOR_DISARM_SECONDS_V5}
          value={state.disarmHoldSecondsV5 ?? 0} />
      </div>}
    {state.reactorDisarmedV5 && <p role="status" className={styles.escapeCancellation}>
      Réacteur désarmé à la console. Le compte à rebours est arrêté, mais les brèches restent dangereuses dans la coque.
      {state.hatchSealed ? " Termine le désamarrage et l'éloignement du navire." : " Regagne le sas."}
    </p>}
    {state.crewV6 && !state.hatchSealed && <div className={styles.escapeDocking}
      data-boarding-crew-v6 role="group" aria-label="Évacuation des acolytes">
      <strong>Escouade réelle · {state.crewV6.filter(m => m.status === "embarked").length}
        /{state.crewV6.length} embarqués</strong>
      {state.crewV6.map(member => <span key={member.id} data-crew-state={member.status}>
        {expeditionMember(member.id)?.name} · {member.status === "embarked" ? "embarquée" :
          member.status === "left-behind" ? "laissée à bord" :
          member.status === "carried" ? "portée par le chasseur" :
          member.status === "downed" ? "blessure grave, porter à portée" :
          member.order === "hold" ? "en position, ordonne suivre" : "en mouvement"} ·
        Santé {Math.round(member.health)}/{member.maxHealth} ·
        {Math.round(Math.max(0, state.distance - member.at))} unités du sas
        {member.physicalBodyV8 && state.returnWorldV7 &&
          <> · hauteur {Math.round(state.returnWorldV7.floorY -
            (member.physicalBodyV8.y + member.physicalBodyV8.height))} unités
            {member.physicalBodyV8.climbing ? " · en escalade" : ""}</>}
      </span>)}
      {unaccountedCrewV6.length > 0 && <span>Le sas restera verrouillé tant que ces membres ne seront
        pas physiquement embarqués ou explicitement laissés derrière.</span>}
      {atDockingHatch && unaccountedCrewV6.length > 0 && !confirmLeaveCrewV6 &&
        <button type="button" className={styles.escapeCrewLeaveButton} disabled={paused}
          onClick={() => setConfirmLeaveCrewV6(true)}>Envisager de partir sans les membres absents</button>}
      {atDockingHatch && unaccountedCrewV6.length > 0 && confirmLeaveCrewV6 &&
        <div className={styles.escapeCancellation}>
          <strong>Confirmer l'abandon de {unaccountedCrewV6.length} acolyte(s) ?</strong>
          <span>Ils ne seront pas sauvés par le rapport. Leur statut en campagne deviendra
            « porté disparu » après une sauvegarde réellement confirmée.</span>
          <button type="button" disabled={paused} onClick={() => {
            pressed.current.clear(); touch.current.clear();
            // A permanent loss must be committed to the owner-bound save
            // BEFORE the confirmation disappears from the screen.
            const next = stepBoardingEscapeV2(activeState.current, {leaveCrew:true}, .08);
            if (next === activeState.current || !checkpoint(next)) return;
            activeState.current = next;
            setState(next);
            setConfirmLeaveCrewV6(false);
          }}>Confirmer le départ sans eux</button>
          <button type="button" onClick={() => setConfirmLeaveCrewV6(false)}>Annuler</button>
        </div>}
    </div>}
    {state.captivesV10?.length && !state.hatchSealed && <div className={styles.escapeDocking}
      data-boarding-captives-v10 role="group" aria-label="Secours des captifs">
      <strong>Vie à bord · {state.captivesV10.filter(a=>a.status==="embarked").length}
        /{state.captivesV10.length} captif(s) évacué(s)</strong>
      {state.captivesV10.map(actor=><span key={actor.id} data-captive-status={actor.status}>
        {BOARDING_CAPTIVE_DEFINITIONS_V10.find(d=>d.id===actor.id)?.name??"Captif"}
        · {actor.status==="restrained"?"toujours entravé":
          actor.status==="freed"?"libéré, en route":
          actor.status==="carried"?"transporté":
          actor.status==="downed"?"inconscient":
          actor.status==="embarked"?"embarqué":
          actor.status==="left-behind"?"laissé à bord":"décédé"}
        · Santé {Math.round(actor.health)}/{actor.maxHealth}
        · {Math.round(Math.max(0,state.distance-actor.body.x-actor.body.width/2))} unités du sas
        {actor.status==="freed"&&state.returnWorldV7&&state.returnBodyV7&&
          <em> · {boardingCaptiveRouteHintV11(
            actor.body,state.returnBodyV7,state.returnWorldV7)==="direct-ladder"
              ?"Échelle repérée, passage à vérifier"
              :boardingCaptiveRouteHintV11(
                actor.body,state.returnBodyV7,state.returnWorldV7)==="no-direct-ladder"
                ?"Autre étage : aucun passage direct repéré":"Même niveau, accès à vérifier"}</em>}
      </span>)}
      {unaccountedCaptivesV10.length>0&&<span>Un captif présent dans la coque
        doit être physiquement évacué ou explicitement abandonné pour sceller le sas.</span>}
      {atDockingHatch&&unaccountedCaptivesV10.length>0&&!confirmLeaveCaptivesV10&&
        <button type="button" className={styles.escapeCrewLeaveButton} disabled={paused}
          onClick={()=>setConfirmLeaveCaptivesV10(true)}>
          Décider du départ sans les captifs restants
        </button>}
      {atDockingHatch&&unaccountedCaptivesV10.length>0&&confirmLeaveCaptivesV10&&
        <div className={styles.escapeCancellation}>
          <strong>Confirmer l'abandon de {unaccountedCaptivesV10.length} captif(s) ?</strong>
          <span>Leurs vies ne seront pas créditées comme sauvées. {armedSabotage
            ? "La destruction prévue du bâtiment ne suffira pas à confirmer leur décès."
            : "Le rapport les indiquera comme manquants."}</span>
          <button type="button" disabled={paused} onClick={()=>{
            pressed.current.clear();touch.current.clear();
            const next=stepBoardingEscapeV2(activeState.current,{leaveCaptives:true},.08);
            if(next===activeState.current||!checkpoint(next))return;
            activeState.current=next;setState(next);setConfirmLeaveCaptivesV10(false);
          }}>Confirmer le départ sans eux</button>
          <button type="button" onClick={()=>setConfirmLeaveCaptivesV10(false)}>Annuler</button>
        </div>}
    </div>}
    {escapingInShip && <div className={styles.escapeDocking} data-boarding-escape-thrust>
      <strong>{armedSabotage ? "Propulsion d'évasion · sécurité des débris" :
        "Départ du navire · distance de sécurité"}</strong>
      <span>Le sas est scellé. Maintiens D / → pour quitter l'amarrage et éloigner ton navire.
        Maj active une poussée plus forte. {armedSabotage
          ? "Le compte à rebours continue jusqu'à la distance de sécurité."
          : "Garde le cap jusqu'à la distance de sécurité pour terminer le départ."}</span>
      <progress aria-label="Distance de sécurité du vaisseau"
        value={state.shipSeparation} max={state.requiredSeparation} />
    </div>}
    {atDockingHatch && <div className={styles.escapeDocking} data-boarding-airlock-interlock>
      <strong>Sas d'amarrage — fermeture manuelle</strong>
      <span>Maintiens E / A pour fermer la trappe, égaliser la pression et rejoindre ton propre navire.
        {armedSabotage
          ? " Le compte à rebours continue : ton navire devra encore s'éloigner à distance de sécurité."
          : " Une fois le sas scellé, maintiens D / → pour désamarrer et t'éloigner de la coque."}</span>
      <progress aria-label="Fermeture du sas d'amarrage"
        value={state.hatchSeconds} max={state.hatchRequiredSeconds} />
    </div>}
    {checkpointError && <p className={styles.honorWarning} role="alert">
      Point de reprise non enregistré. Le jeu continue, mais la progression récente risque
      d'être perdue si cette fenêtre est fermée. Vérifie la sauvegarde avant de quitter.
    </p>}
    {paused && <div className={styles.escapePaused} role="status">
      <strong>Évacuation suspendue</strong>
      <span>Le chronomètre et les dangers sont gelés. Appuie sur Échap, Start ou Reprendre.</span>
    </div>}
    {sabotage && !state.sabotageArmed && <div className={styles.escapeArming}
      data-boarding-arming={state.method}>
      <strong>Console des machines · {Math.max(0, Math.round(state.armingAt - state.progress))} unités</strong>
      <span>Rejoins le terminal de sabotage, puis maintiens E / A pendant
        {state.armingRequiredSeconds.toFixed(1)} s pour programmer la destruction.</span>
      <progress aria-label="Armement du réacteur" max={state.armingRequiredSeconds}
        value={state.armingSeconds} />
    </div>}
    <div className={styles.escapeStats}>
      <span>État du chasseur : {state.integrity}%</span>
      <span>Camouflage : {Math.round(state.energyPercent)}% {state.cloaked ? "· actif" : ""}</span>
      {(sabotage || state.reactorDisarmedV5) && <span>Réserve atmosphérique : {Math.round(state.oxygenPercent)}%</span>}
      {state.hatchSealed && <span>Intégrité de ton navire : {state.playerHullPercent}%</span>}
      <span>Alertes réelles de l'équipage : {state.hostileAlerts}</span>
      <span>Adversaires survivants sur le trajet : {state.contacts.filter(enemy => enemy.status === "active").length}</span>
      {state.nativeHazardsV5 !== undefined &&
        <span>Dangers de pont issus de la chasse : {state.nativeHazardsV5.length} ·
          aucun obstacle supplémentaire inventé</span>}
      {state.returnWorldV7 && <span data-real-boarding-return-v7>
        Retour 2D : {state.returnWorldV7.platforms.length} plateformes,
        {state.returnWorldV7.climbables.length} échelles/chaînes ·
        altitude {Math.round(physicalRiseV7)} unités ·
        {state.returnBodyV7?.grounded ? " au sol" : " en déplacement vertical"}
      </span>}
      <span>Progression : {Math.round(state.progress / state.distance * 100)}%</span>
      <span>{sabotage ? "Sabotage " + (state.sabotageArmed ? "armé" : "à préparer") + " : " +
        (state.method === "overload" ? "Surcharge immédiate" :
        state.method === "delayed" ? "Surcharge différée" : "Charges de démolition") :
        withdrawal ? "Retraite · aucun objectif récompensé" :
        "Retour normal · sans explosion"}</span>
    </div>
    <div className={styles.escapeStage} data-stage-deck={room?.kind ?? "corridor"} data-emergency={sabotage}
      data-return-physics-v7={!!state.returnWorldV7}
      data-ship-launch={state.hatchSealed}
      aria-label={"Coursive d'évacuation : " + (room?.label ?? "pont de retour")}>
      <div className={styles.escapeRibs} aria-hidden="true"
        style={{ backgroundPositionX: -(state.progress * PIXELS_PER_WORLD_UNIT) % 133 }} />
      {state.route.map(deck => <div key={deck.from} className={styles.escapePhysicalDeck}
        aria-hidden="true" data-physical-deck={deck.kind}
        style={{ left: screenX(deck.from), width: (deck.to - deck.from) * PIXELS_PER_WORLD_UNIT }}>
        <span>{deck.label}</span>
      </div>)}
      {(state.returnWorldV7?.platforms ?? world?.platforms ?? []).map(platform =>
        <div key={platform.id} className={styles.escapePhysicalGantry} aria-hidden="true"
          data-real-platform-v8={!!state.returnWorldV7}
          data-platform-collision={platform.collision}
          style={{ left: screenX(state.returnWorldV7 ? platform.x :
              world!.width - platform.x - platform.width),
            bottom: 42 + ((state.returnWorldV7?.floorY ?? world!.floorY) - platform.y) *
              PIXELS_PER_WORLD_UNIT,
            width: platform.width * PIXELS_PER_WORLD_UNIT,
            height: Math.max(7, platform.height * PIXELS_PER_WORLD_UNIT) }} />)}
      {state.returnWorldV7?.climbables.map(ladder => <div key={ladder.id}
        className={styles.escapePhysicalLadderV8} aria-hidden="true"
        data-real-ladder-v8={ladder.kind}
        style={{ left: screenX(ladder.x),
          bottom: 42 + (state.returnWorldV7!.floorY-ladder.y-ladder.height)*PIXELS_PER_WORLD_UNIT,
          height: ladder.height*PIXELS_PER_WORLD_UNIT,
          width: Math.max(12,ladder.width*PIXELS_PER_WORLD_UNIT) }} />)}
      {(state.returnWorldV7?.hazards ?? world?.hazards ?? []).map(hazard =>
        <div key={hazard.id} className={styles.escapePhysicalFixture} aria-hidden="true"
          data-native-hazard-v5={!!state.returnWorldV7 ||
            state.nativeHazardsV5?.some(item => item.id === hazard.id) === true}
          style={{ left: screenX(state.returnWorldV7 ? hazard.x :
              world!.width-hazard.x-hazard.width),
            bottom: 42 + ((state.returnWorldV7?.floorY ?? world!.floorY) -
              hazard.y-hazard.height)*PIXELS_PER_WORLD_UNIT,
            width: Math.max(12,hazard.width*PIXELS_PER_WORLD_UNIT),
            height: Math.max(14,hazard.height*PIXELS_PER_WORLD_UNIT) }} />)}
      {(state.sabotageArmed || state.reactorDisarmedV5) && state.breaches.map(item =>
        <div key={item.id} className={styles.escapePressureZone} aria-hidden="true"
          data-pressure-type={item.kind} data-sealed={state.sealedBreaches.includes(item.id)}
          style={{ left: screenX(item.from),
            width: (item.to - item.from) * PIXELS_PER_WORLD_UNIT }}>
          <span>{item.kind === "vacuum" ? "VIDE" : item.kind === "fire" ? "INCENDIE" : "CRYO"}</span>
        </div>)}
      {breach && <div className={styles.escapePressureValve} aria-hidden="true"
        style={{ left: screenX(breach.from - 24) }}>◆</div>}
      {state.crewV6?.filter(member => member.status !== "embarked" &&
        member.status !== "left-behind" && member.status !== "carried" &&
        Math.abs(member.at - state.progress) < 630).map(member =>
        <div key={member.id} className={styles.escapeCrewRig}
          data-crew-actor={member.id} data-crew-status={member.status}
          style={{ left: screenX(member.at),
            ...(member.physicalBodyV8 && state.returnWorldV7 ? {
              bottom: 35 + (state.returnWorldV7.floorY -
                (member.physicalBodyV8.y+member.physicalBodyV8.height)) *
                PIXELS_PER_WORLD_UNIT,
            } : {}),
          }}>
          <Suspense fallback={<span>{expeditionMember(member.id)?.name}</span>}>
            <HunterRigPreview appearance={expeditionMemberAppearance(member.id)}
              armorId={expeditionMemberLoadout(member.id).armorId}
              weaponIds={expeditionMemberLoadout(member.id).weaponIds}
              gearIds={expeditionMemberLoadout(member.id).gearIds}
              size={80} pose={member.status === "active" && member.order === "follow" ? "run" : "idle"}
              phase={(member.at % 170) / 170} facing={1}
              label={expeditionMember(member.id)?.name ?? "Acolyte Yautja"} />
          </Suspense>
        </div>)}
      {state.captivesV10?.filter(a=>a.status!=="embarked"&&a.status!=="left-behind"&&
          Math.abs(a.body.x+a.body.width/2-state.progress)<630).map(a=>
        <div key={a.id} className={styles.escapeCaptiveRigV10}
          data-captive-actor={a.id} data-captive-status={a.status}
          style={{left:screenX(a.body.x+a.body.width/2),
            bottom:40+(state.returnWorldV7?
              state.returnWorldV7.floorY-a.body.y-a.body.height:0)*PIXELS_PER_WORLD_UNIT}}>
          <span aria-hidden="true">♟</span>
        </div>)}
      {state.contacts.filter(enemy =>
        Math.abs(enemy.at - state.progress) < 630).map(enemy =>
        <div className={styles.escapeStageContact} key={enemy.id}
          aria-hidden="true" data-contact-kind={enemy.kind}
          data-contact-status={enemy.status}
          data-observed-height-v9={enemy.yV9 !== undefined}
          style={{ left: screenX(enemy.at),
            ...(state.returnWorldV7 && enemy.yV9 !== undefined &&
                enemy.heightV9 !== undefined ? {
              bottom: 40 + (state.returnWorldV7.floorY -
                enemy.yV9 - enemy.heightV9/2) * PIXELS_PER_WORLD_UNIT,
            } : {}),
          }}>
          <span>{enemy.kind === "human" ? "H" : enemy.kind === "yautja" ? "Y" : "?"}</span>
        </div>)}
      {sabotage && !state.sabotageArmed && Math.abs(state.armingAt - state.progress) < 630 &&
        <div className={styles.escapeArmingConsole} aria-hidden="true"
          style={{ left: screenX(state.armingAt) }}>⚙</div>}
      {sabotage && state.sabotageArmed && <div className={styles.escapeEmergencyLamp} aria-hidden="true" />}
      <div className={styles.escapeStageGround} aria-hidden="true" />
      {pending && Math.abs(pending.at - state.progress) < 560 && (
        <div className={styles.escapeStageObstacle} data-obstacle={pending.kind}
          aria-hidden="true"
          style={{ left: screenX(pending.at) }}>
          {pending.kind === "steam" ? "〰" : "⛨"}
        </div>
      )}
      <div className={styles.escapeRig} data-moving={moving} data-cloaked={state.cloaked}
        style={state.returnWorldV7 ? {bottom: 27 + physicalRiseV7 * PIXELS_PER_WORLD_UNIT} : undefined}>
        <Suspense fallback={<span className={styles.escapeRigFallback}>Chasseur</span>}>
          <HunterRigPreview appearance={appearance} armorId={loadout.armorId} weaponIds={loadout.weaponIds}
            gearIds={loadout.gearIds} size={124} pose={moving ? "run" : "idle"}
            phase={(state.progress % 190) / 190} facing={facing}
            label="Chasseur Yautja dans la coursive" />
        </Suspense>
      </div>
      <div className={styles.escapeStageOverlay} aria-hidden="true" />
      {state.hatchSealed && <div className={styles.escapeShipBurn}
        data-escape-ship-distance={Math.round(state.shipSeparation)}
        role="img" aria-label={armedSabotage
          ? "Éloignement du vaisseau du chasseur hors du rayon de débris"
          : "Désamarrage et départ du vaisseau du chasseur"}>
        <div className={styles.escapeBurnTarget} aria-hidden="true" />
        <div className={styles.escapeBurnHunter} aria-hidden="true"
          data-native-hull={!!playerShipId}
          style={{ transform: "translateX(" +
            (state.shipSeparation / state.requiredSeparation * 110).toFixed(1) + "px)" }}>
          {playerShipId && <ShipHullImage src={shipProfileAssetPath(playerShipId)}
            alt={shipForId(playerShipId).name} paint={null} />}
        </div>
      </div>}
    </div>
    <div className={styles.escapeCorridor} role="img"
      aria-label={"Plan d'évacuation : " + state.route.map(deck => deck.label).join(", ")}>
      <div className={styles.escapeRoute}>
        {state.route.map((deck, index) =>
          <div key={index} className={styles.escapeRoom} style={{ width: deck.to / state.distance * 100 - deck.from / state.distance * 100 + "%" }}>
            <span>{deck.label}</span>
          </div>)}
      </div>
      {state.hazards.map(hazard => <span key={hazard.id} className={styles.escapeHazard}
        data-cleared={state.cleared.includes(hazard.id)} data-kind={hazard.kind}
        style={{ left: hazard.at / state.distance * 100 + "%" }}
        title={hazard.label} aria-hidden="true" />)}
      <span className={styles.escapeActor} style={{ left: state.progress / state.distance * 100 + "%" }} aria-hidden="true" />
    </div>
    <div className={styles.escapeEvent} role="status">
      <strong>{escapingInShip ? "Sas verrouillé · poussée d'évasion encore nécessaire." :
        atDockingHatch ? "Sas atteint · fermeture et pressurisation encore nécessaires." :
        breach ? breach.label + " · Vanne E / A ou traversée risquée." :
        blockingHazard ? blockingHazard.label + " · Maintenir Interaction pour dégager le passage." :
        pending?.kind === "steam" && Math.abs(pending.at - state.progress) < 150 ?
          "Attention : vapeur brûlante dans la coursive." :
        pending?.kind === "sentry" && Math.abs(pending.at - state.progress) < 180 ?
          "Tourelle armée : maintien du camouflage recommandé." : "Direction : sas d'amarrage du chasseur."}</strong>
      <p>{state.event}</p>
      {contact && <p data-boarding-survivor={contact.id}>
        {contact.kind === "human" ? "Combattant survivant" :
          contact.kind === "yautja" ? "Chasseur adverse survivant" : "Créature hostile survivante"} ·
        {contact.status === "active" ? " Maintenir F / X pour repousser. " : ""}
        {contact.kind === "human" ? "Camouflage possible." :
          "Camouflage seul insuffisant face aux sens de cette proie."}
      </p>}
      {contact && <progress aria-label="Riposte contre un hostile survivant"
        value={contact.encounterSeconds} max={.65 + contact.healthRatio * 1.15} />}
      {breach && <progress aria-label="Isolation du compartiment" value={state.valveSeconds}
        max={breach.sealRequiredSeconds} />}
      {blockingHazard && <progress aria-label="Ouverture du passage" value={state.cuttingSeconds} max={blockingHazard.holdSeconds} />}
    </div>
    <div className={styles.escapeControls}>
      <button type="button" {...hold("backward")}>Reculer · Q / ←</button>
      <button type="button" {...hold("forward")}>
        {state.hatchSealed ? "Propulser le navire · D / →" : "Courir vers le sas · D / →"}
      </button>
      <button type="button" {...hold("sprint")}>
        {state.hatchSealed ? "Poussée maximale · Maj" : "Sprint · Maj"}
      </button>
      <button type="button" {...hold("interact")}>Forcer / pirater · E</button>
      <button type="button" {...hold("cloak")}>Camouflage · C</button>
      <button type="button" {...hold("repel")}>Repousser · F / X</button>
      {sabotage && state.sabotageArmed && <button type="button" {...hold("disarm")}>Désarmer au terminal · R / Y</button>}
      {state.returnWorldV7 && !state.hatchSealed && <>
        <button type="button" {...hold("jump")}>Sauter · Z / W / RB</button>
        <button type="button" {...hold("climbUp")}>Monter · ↑ / Haut</button>
        <button type="button" {...hold("climbDown")}>Descendre · ↓ / Bas</button>
      </>}
      {unaccountedCaptivesV10.length>0&&!state.hatchSealed&&<>
        <button type="button" {...hold("releaseCaptive")}>Libérer des entraves · T</button>
        <button type="button" {...hold("carryCaptive")}>Porter un captif blessé · H</button>
      </>}
      {unaccountedCrewV6.length > 0 && !state.hatchSealed && <>
        <button type="button" {...hold("recallCrew")}>Ordonner suivre · V / Haut</button>
        <button type="button" {...hold("carryCrew")}>Porter un blessé à portée · G / B</button>
      </>}
    </div>
    <p className={styles.escapeHelp}>Maintiens D ou → pour avancer, Maj pour sprinter, E près d'une porte pour l'ouvrir.
      Échap ou Start permet de suspendre et reprendre la simulation sans perdre le temps restant.
      Dans une zone dépressurisée, coupe une vanne avec E / A pour éviter les dégâts, ou traverse rapidement.
      Arrivé au sas, maintiens E / A pour sceller la trappe, puis D / → pour t'éloigner.
      La mission se termine seulement lorsque la distance de sécurité est atteinte.
      Manette : stick horizontal, gâchette droite, A pour interagir, X pour repousser, LB pour se camoufler.
      Maintiens C pour traverser une tourelle en restant invisible, mais conserve suffisamment d'énergie.
      R / Y est réservé au désarmement manuel après armement et seulement à la console d’origine.
      Sur le parcours 2D, Z ou W / RB permet de sauter au-dessus des plateformes;
      ↑ et ↓ à portée d'une échelle actionnent l'escalade. Le même solveur
      de collisions que la chasse initiale bloque les murs et les planchers.
      Les membres de la triade avancent physiquement selon leur vitesse : ralentis pour les retrouver,
      rappelle-les avec V ou porte un blessé avec G à proximité. L'interaction E au sas
      confirme leur embarquement réel. Partir sans eux exige une confirmation distincte.
      Les touches tactiles se maintiennent.
      Le chrono se suspend si la fenêtre n'est plus active.</p>
  </section>;
}
