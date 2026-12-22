"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { BOARDING_REACTOR_DISARM_SECONDS_V5, type BoardingEscapeStateV2 } from "./systems/shipBoardingResolutionV2";
import type { BoardingNativeInputV13 } from "./systems/shipBoardingNativeSessionV13";
import { CARGO_LOG_REACH_V19, CARGO_LOG_SECONDS_V19, cargoLogInReachV19 } from "./systems/shipBoardingCargoLogV19";
import { expeditionMember } from "./systems/planetInsertion";
import { BOARDING_CAPTIVE_DEFINITIONS_V10 } from "./systems/shipBoardingCaptivesV10";
import { BOARDING_BREACH_LABELS_V17, boardingAtmosphereV17 } from "./systems/shipBoardingAtmosphereV17";
import styles from "./ShipBoardingV1.module.css";
import instruments from "./ShipBoardingNativeHudV13.module.css";

type Intent = keyof BoardingNativeInputV13;
const timeLabel = (seconds: number) => {
  const total = Math.max(0, Math.ceil(seconds));
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
};
const statusLabel = (status: string) => ({
  active: "en marche", freed: "libéré", restrained: "entravé", downed: "à porter",
  carried: "porté", embarked: "à bord", "left-behind": "laissé sur place", dead: "décédé",
}[status] ?? status);

// Reverse progress increases toward the left of the live hunt. Match the
// tolerances in boardingNativePhysicalV13 and stepBoardingNativeSystemsV13.
// A horizontal bearing alone cannot prove that a console is usable.
function returnBearing(state: BoardingEscapeStateV2, preparing: boolean) {
  const body = state.returnBodyV7;
  const floor = state.returnWorldV7?.floorY;
  const grounded = !!body && body.grounded && !body.climbing && floor !== undefined &&
    Math.abs(body.y + body.height - floor) <= 3;
  const stationary = !!body && Math.abs(body.velocityX) < 1 && Math.abs(body.velocityY) < 1;
  const footing = !grounded ? "Rejoins le plancher" : !stationary ? "Immobilise-toi" : null;
  const atHatch = grounded && state.hatchAtV13 !== undefined &&
    Math.abs(state.progress - state.hatchAtV13) <= 95;
  const consoleAt = state.armingAt - 24;
  const target = preparing ? consoleAt : state.hatchAtV13;
  const deckAt = (position: number) => state.route.find(deck =>
    deck.from <= position && (position < deck.to || position === state.distance && deck.to === state.distance))?.label;
  const consoleDeck = deckAt(consoleAt);
  const name = preparing ? consoleDeck ? "Console · " + consoleDeck : "Console de sabotage" : "Sas d’amarrage";
  const bearing = target === undefined ? "unknown"
    : Math.abs(target - state.progress) <= (preparing ? 34 : 95) ? "here"
      : target > state.progress ? "left" : "right";
  return { name, bearing, footing, atHatch, consoleDeck, deck: deckAt(state.progress) };
}

function currentHold(state: BoardingEscapeStateV2) {
  if (state.cargoLogV19?.copiedAt === null && state.cargoLogV19.holdSeconds > 0)
    return { label: "Copie du registre", elapsed: state.cargoLogV19.holdSeconds, required: CARGO_LOG_SECONDS_V19 };
  if (state.hatchSeconds > 0)
    return { label: "Fermeture du sas", elapsed: state.hatchSeconds, required: state.hatchRequiredSeconds };
  if (state.sabotageArmed && state.disarmHoldSecondsV5)
    return { label: "Désarmement", elapsed: state.disarmHoldSecondsV5, required: BOARDING_REACTOR_DISARM_SECONDS_V5 };
  if (state.valveSeconds > 0) {
    const valve = state.breaches.find(item => !state.sealedBreaches.includes(item.id) &&
      Math.abs(state.progress - (item.from - 24)) <= 34);
    if (valve) return { label: "Fermeture de vanne", elapsed: state.valveSeconds, required: valve.sealRequiredSeconds };
  }
  if (!state.sabotageArmed && state.armingSeconds > 0)
    return { label: "Armement", elapsed: state.armingSeconds, required: state.armingRequiredSeconds };
  return null;
}

function heldInput(held: ReadonlyMap<Intent, ReadonlySet<string>>) {
  const next: BoardingNativeInputV13 = {};
  held.forEach((sources, key) => { if (sources.size) next[key] = true; });
  // HuntCanvas applies the boost only during thrust. A single held
  // control must also work with one finger or one keyboard focus.
  if (next.sprint) next.forward = true;
  return next;
}

/** Additional ship controls over the native hunt; all movement and weapons
 * remain in HuntCanvas. Holds are cleared on blur, hidden tab and unmount. */
export default function ShipBoardingNativeHudV13({ state, checkpointError, paused = false, onInput }: {
  state: BoardingEscapeStateV2;
  checkpointError: boolean;
  paused?: boolean;
  onInput(input: BoardingNativeInputV13): void;
}) {
  const held = useRef(new Map<Intent, Set<string>>());
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());
  const inputRef = useRef(onInput);
  useEffect(() => { inputRef.current = onInput; }, [onInput]);
  const [confirmLeave, setConfirmLeave] = useState<"crew" | "captives" | null>(null);
  const emit = useCallback(() => {
    inputRef.current(heldInput(held.current));
  }, []);
  const clear = useCallback(() => { held.current.clear(); emit(); }, [emit]);
  useEffect(() => {
    const hidden = () => { if (document.hidden) clear(); };
    const pauseKey = (event: globalThis.KeyboardEvent) => { if (event.code === "Escape") clear(); };
    const activeTimers = timers.current;
    window.addEventListener("blur", clear);
    window.addEventListener("gamepaddisconnected", clear);
    window.addEventListener("keydown", pauseKey);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("blur", clear);
      window.removeEventListener("gamepaddisconnected", clear);
      window.removeEventListener("keydown", pauseKey);
      document.removeEventListener("visibilitychange", hidden);
      activeTimers.forEach(timer => clearTimeout(timer));
      clear();
    };
  }, [clear]);
  useEffect(() => { if (checkpointError || paused) clear(); }, [checkpointError, paused, clear]);
  useEffect(() => {
    // A removed hold button may never receive its pointerup or keyup.
    if (state.hatchSealed || state.reactorDisarmedV5 || state.status !== "running") clear();
  }, [state.hatchSealed, state.reactorDisarmedV5, state.status, clear]);
  const hold = useCallback((intent: Intent, source: string, active: boolean) => {
    const sources = held.current.get(intent) ?? new Set<string>();
    if (active) sources.add(source); else sources.delete(source);
    if (sources.size) held.current.set(intent, sources); else held.current.delete(intent);
    emit();
  }, [emit]);
  const pulse = useCallback((intent: Intent) => {
    hold(intent, "pulse", true);
    const timer = setTimeout(() => { hold(intent, "pulse", false); timers.current.delete(timer); }, 100);
    timers.current.add(timer);
  }, [hold]);
  const controls = useCallback((intent: Intent) => ({
    onPointerDown: (event: PointerEvent<HTMLButtonElement>) => {
      event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
      hold(intent, "pointer:" + event.pointerId, true);
    },
    onPointerUp: (event: PointerEvent<HTMLButtonElement>) => hold(intent, "pointer:" + event.pointerId, false),
    onPointerCancel: (event: PointerEvent<HTMLButtonElement>) => hold(intent, "pointer:" + event.pointerId, false),
    onLostPointerCapture: (event: PointerEvent<HTMLButtonElement>) => hold(intent, "pointer:" + event.pointerId, false),
    onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault(); event.stopPropagation();
      if (!event.repeat) hold(intent, "key:" + event.key, true);
    },
    onKeyUp: (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault(); event.stopPropagation(); hold(intent, "key:" + event.key, false);
    },
    onBlur: () => { held.current.delete(intent); emit(); },
  }), [hold, emit]);
  const armed = state.mission === "sabotage" && state.sabotageArmed;
  const preparing = state.mission === "sabotage" && !state.sabotageArmed;
  const route = returnBearing(state, preparing);
  const action = currentHold(state);
  const crew = state.crewV6 ?? [], captives = state.captivesV10 ?? [];
  const crewPending = crew.some(member => member.status !== "embarked" && member.status !== "left-behind");
  const captivesPending = captives.some(actor => !["embarked", "left-behind", "dead"].includes(actor.status));
  const canAct = state.status === "running" && !checkpointError && !paused;
  const atmosphere = boardingAtmosphereV17(state);
  const passengers = [
    ...crew.map(member => ({ ...member, name: expeditionMember(member.id)?.name ?? member.id })),
    ...captives.map(actor => ({ ...actor,
      name: BOARDING_CAPTIVE_DEFINITIONS_V10.find(def => def.id === actor.id)?.name ?? actor.id })),
  ];
  const carrying = passengers.find(person => person.status === "carried");
  const log = state.cargoLogV19;
  const canCopy = log?.copiedAt === null && cargoLogInReachV19(state);
  useEffect(() => {
    if (!canCopy && held.current.delete("copyCargoLog")) emit();
  }, [canCopy, emit]);
  const cargoHint = !log ? null : log.copiedAt !== null ? "Registre copié"
    : state.hatchSealed ? "Registre laissé en soute"
      : Math.abs(log.at - state.progress) > CARGO_LOG_REACH_V19
        ? (log.at > state.progress ? "Registre en soute à gauche" : "Registre en soute à droite")
        : carrying ? "Registre · mains libres requises" : route.footing ? "Registre · " + route.footing : "Lecteur de la soute à portée";
  const left = passengers.filter(person => person.status === "left-behind");
  const waiting = crewPending || captivesPending;
  const canEmbark = !!carrying || crew.some(member => member.status === "active") ||
    captives.some(actor => actor.status === "freed");
  const objective = state.status === "lost" ? "Liaison perdue" : state.status === "docked" ? "Navire dégagé"
    : checkpointError ? "Sauvegarde refusée" : paused ? "Retour en pause"
      : state.hatchSealed ? "Maintiens la poussée" : route.name;
  const guidance = !canAct || state.hatchSealed ? null
    : route.bearing === "unknown" ? "Repère le sas d’entrée"
      : route.bearing === "left" ? "À gauche" : route.bearing === "right" ? "À droite"
        : route.footing ?? (preparing ? "Maintiens Interagir pour armer"
          : carrying ? "Embarque " + carrying.name + " avec Interagir"
            : canEmbark ? "Embarque les personnes proches avec Interagir"
              : waiting ? "Ramène les blessés et les captifs au sas"
                : "Maintiens Interagir pour fermer le sas");
  const valveDirection = atmosphere.nearestValve?.direction === "here" ? route.footing ?? "Maintiens Interagir pour isoler"
    : atmosphere.nearestValve?.direction === "left" ? "à gauche" : "à droite";
  return <aside className={styles.nativeBar + " " + instruments.panel} aria-label="Retour au vaisseau" data-boarding-native-hud-v13
    data-sabotage-armed={armed} data-hatch-sealed={state.hatchSealed} data-boarding-native-status={state.status}
    data-boarding-open-breaches={atmosphere.active.length} data-boarding-atmosphere-state={atmosphere.state}>
    <div className={styles.nativeHeading}>
      <div className={instruments.compass}>
        <p className={styles.eyebrow} data-boarding-current-deck>{state.hatchSealed ? "Désamarrage" :
          (preparing ? "Sabotage" : "Retour") + (route.deck ? " · " + route.deck : "")}</p>
        <div className={instruments.bearing} role="status" aria-atomic="true" data-boarding-objective>
          {guidance && <span aria-hidden="true" data-bearing={route.bearing}>
            {route.bearing === "left" ? "←" : route.bearing === "right" ? "→" : route.bearing === "here" ? "◎" : "?"}
          </span>}
          <strong>{objective}</strong>{guidance && <span>{guidance}</span>}
        </div>
      </div>
      <div className={styles.nativeReadings + " " + instruments.readings}>
        {cargoHint && <span data-boarding-cargo-log-v19>{cargoHint}</span>}
        {state.hostileAlerts > 0 && <span data-boarding-alerts>Alertes déclenchées · {state.hostileAlerts}</span>}
        <span className={instruments.oxygen}>
          <span aria-hidden="true">O₂ <strong>{Math.ceil(state.oxygenPercent)} %</strong></span>
          <meter min={0} max={100} value={state.oxygenPercent} aria-label="Réserve respiratoire" />
        </span>
        <span data-boarding-native-clock>{armed ? "Rupture dans " + timeLabel(state.secondsLeft)
          : state.reactorDisarmedV5 ? "Réacteur désarmé" : preparing ? "Sabotage à armer" :
            state.hatchSealed ? "Sas fermé" : "Sas ouvert"}</span>
      </div>
    </div>
    {(atmosphere.active.length > 0 || atmosphere.isolatedCount > 0 || atmosphere.state === "recovering") && !state.hatchSealed &&
      <div className={styles.nativeAtmosphere + " " + instruments.atmosphere} data-boarding-atmosphere-v17>
        {atmosphere.active.map(breach => <span key={breach.id} data-boarding-breach-v17={breach.id}
          data-breach-kind={breach.kind} data-breach-exposed={atmosphere.exposed.some(item => item.id === breach.id)}>
          <strong>{BOARDING_BREACH_LABELS_V17[breach.kind]}</strong>
          {atmosphere.exposed.some(item => item.id === breach.id) ? " · exposition en cours" : " · fuite active"}
        </span>)}
        {atmosphere.nearestValve && <span data-boarding-nearest-valve>Vanne · {valveDirection}</span>}
        {atmosphere.active.length === 0 && atmosphere.isolatedCount > 0 && <span>Brèches isolées</span>}
        {atmosphere.state === "recovering" && <span>Réserve en récupération</span>}
      </div>}
    {checkpointError && <div role="alert" className={styles.honorWarning}>
      Échec de la sauvegarde du point de reprise. La simulation est suspendue. La dernière archive confirmée est conservée.
      <button type="button" className={styles.secondary} onClick={() => pulse("retryCheckpoint")}>Réessayer la sauvegarde</button>
    </div>}
    <p className={styles.nativeEvent} role="status">{state.event}</p>
    {state.hatchSealed ? <div className={styles.nativeActions}>
      <progress max={state.requiredSeparation} value={state.shipSeparation} aria-label="Distance de sécurité" />
      <button type="button" disabled={!canAct} {...controls("forward")} data-native-intent="thrust">Poussée · maintenir</button>
      <button type="button" disabled={!canAct} {...controls("sprint")} data-native-intent="boost">Poussée renforcée · maintenir</button>
    </div> : <>
      <div className={styles.nativeActions + " " + instruments.operations}>
        <button type="button" disabled={!canAct} {...controls("interact")} data-native-intent="interact">Interagir · maintenir</button>
        {canCopy && <button type="button" disabled={!canAct} {...controls("copyCargoLog")} data-native-intent="copy-cargo-log">
          Copier le registre · maintenir</button>}
        {armed && <button type="button" disabled={!canAct} {...controls("disarm")} data-native-intent="disarm">
          Désarmer · {route.consoleDeck ?? "Console"} · maintenir</button>}
        {preparing && <button type="button" disabled={!canAct} onClick={() => pulse("cancelSabotage")}>Renoncer au sabotage</button>}
        {carrying && <button type="button" disabled={!canAct} onClick={() => { clear(); pulse("dropPassenger"); }}
          data-native-intent="drop-passenger">Déposer · {carrying.name}</button>}
        {crewPending && <>
          <button type="button" disabled={!canAct} onClick={() => pulse("recallCrew")}>Rassembler les acolytes</button>
          {!carrying && <button type="button" disabled={!canAct} onClick={() => pulse("carryCrew")} data-native-intent="carry-crew">Porter un acolyte blessé</button>}
        </>}
        {captivesPending && <>
          {captives.some(person => person.status === "restrained") &&
            <button type="button" disabled={!canAct} onClick={() => pulse("releaseCaptive")} data-native-intent="release">Libérer le captif proche</button>}
          {!carrying && <button type="button" disabled={!canAct} onClick={() => pulse("carryCaptive")} data-native-intent="carry-captive">Porter un captif blessé</button>}
        </>}
      </div>
      {action && <div className={instruments.hold} data-native-hold-progress>
        <span>{action.label}</span>
        <progress value={action.elapsed} max={action.required} aria-label={action.label} />
        <span>{String(Math.floor(action.elapsed * 10) / 10).replace(".", ",")} / {String(action.required).replace(".", ",")} s</span>
      </div>}
    </>}
    {passengers.length > 0 && <details className={styles.nativePassengers + " " + instruments.passengers}>
      <summary>Équipage et captifs · {passengers.filter(person => person.status === "embarked").length} / {passengers.length} à bord
        {carrying && <strong data-boarding-carried> · Tu portes {carrying.name}</strong>}
        {left.length > 0 && <strong data-boarding-left> · Abandon · {left.map(person => person.name).join(", ")}</strong>}
      </summary>
      <ul>{passengers.map(person => <li key={person.id}>{person.name} · {statusLabel(person.status)} · {Math.ceil(person.health)} PV</li>)}</ul>
      {!state.hatchSealed && waiting && !route.atHatch && <p>Rejoins le sas au niveau du plancher pour embarquer le groupe ou confirmer un abandon.</p>}
      {!state.hatchSealed && waiting && route.atHatch && <div className={styles.nativeActions}>
        {crewPending && <button type="button" disabled={!canAct} onClick={() => { clear(); setConfirmLeave("crew"); }}>Laisser les acolytes restants…</button>}
        {captivesPending && <button type="button" disabled={!canAct} onClick={() => { clear(); setConfirmLeave("captives"); }}>Laisser les captifs restants…</button>}
      </div>}
    </details>}
    {confirmLeave && route.atHatch && !state.hatchSealed && (confirmLeave === "crew" ? crewPending : captivesPending) && <div className={styles.honorWarning} role="group" aria-label="Confirmer l'abandon">
      <p>{confirmLeave === "crew" ? "Les acolytes non embarqués" : "Les captifs non embarqués"} resteront dans la coque hostile. Leur sauvetage ne sera pas crédité.</p>
      <button type="button" disabled={!canAct} className={styles.secondary} onClick={() => {
        pulse(confirmLeave === "crew" ? "leaveCrew" : "leaveCaptives"); setConfirmLeave(null);
      }}>Confirmer cet abandon</button>
      <button type="button" className={styles.secondary} onClick={() => setConfirmLeave(null)}>Continuer le sauvetage</button>
    </div>}
  </aside>;
}
