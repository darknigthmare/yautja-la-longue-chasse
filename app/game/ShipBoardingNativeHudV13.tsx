"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { BoardingEscapeStateV2 } from "./systems/shipBoardingResolutionV2";
import type { BoardingNativeInputV13 } from "./systems/shipBoardingNativeSessionV13";
import { expeditionMember } from "./systems/planetInsertion";
import { BOARDING_CAPTIVE_DEFINITIONS_V10 } from "./systems/shipBoardingCaptivesV10";
import { BOARDING_BREACH_LABELS_V17, boardingAtmosphereV17 } from "./systems/shipBoardingAtmosphereV17";
import styles from "./ShipBoardingV1.module.css";

type Intent = keyof BoardingNativeInputV13;
const timeLabel = (seconds: number) => {
  const total = Math.max(0, Math.ceil(seconds));
  return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
};
const statusLabel = (status: string) => ({
  active: "en marche", freed: "libéré", restrained: "entravé", downed: "à porter",
  carried: "porté", embarked: "à bord", "left-behind": "laissé à bord", dead: "décédé",
}[status] ?? status);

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
    const next: BoardingNativeInputV13 = {};
    held.current.forEach((sources, key) => { if (sources.size) next[key] = true; });
    inputRef.current(next);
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
      event.preventDefault(); event.stopPropagation(); hold(intent, "key:" + event.key, true);
    },
    onKeyUp: (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key !== " " && event.key !== "Enter") return;
      event.preventDefault(); event.stopPropagation(); hold(intent, "key:" + event.key, false);
    },
    onBlur: () => { held.current.delete(intent); emit(); },
  }), [hold, emit]);
  const armed = state.mission === "sabotage" && state.sabotageArmed;
  const preparing = state.mission === "sabotage" && !state.sabotageArmed;
  const target = preparing ? state.armingAt - 24 : state.hatchAtV13 ?? state.distance;
  const targetLabel = preparing ? "Machines" : "Sas d'amarrage";
  const direction = Math.abs(target - state.progress) <= (preparing ? 34 : 95)
    ? "à cette position — vérifie le plancher" : target > state.progress ? "à gauche" : "à droite";
  const crew = state.crewV6 ?? [], captives = state.captivesV10 ?? [];
  const crewPending = crew.some(member => member.status !== "embarked" && member.status !== "left-behind");
  const captivesPending = captives.some(actor => !["embarked", "left-behind", "dead"].includes(actor.status));
  const canAct = state.status === "running" && !checkpointError && !paused;
  const atmosphere = boardingAtmosphereV17(state);
  const valveDirection = atmosphere.nearestValve?.direction === "here" ? "à cette position · au plancher"
    : atmosphere.nearestValve?.direction === "left" ? "à gauche" : "à droite";
  return <aside className={styles.nativeBar} aria-label="Retour au vaisseau" data-boarding-native-hud-v13
    data-sabotage-armed={armed} data-hatch-sealed={state.hatchSealed} data-boarding-native-status={state.status}
    data-boarding-open-breaches={atmosphere.active.length} data-boarding-atmosphere-state={atmosphere.state}>
    <div className={styles.nativeHeading}>
      <div><p className={styles.eyebrow}>{state.hatchSealed ? "Désamarrage" : "Retour au vaisseau"}</p>
        <strong>{state.hatchSealed ? "Éloigne ton navire de la coque" : targetLabel + " · " + direction}</strong></div>
      <div className={styles.nativeReadings}>
        <span>Réserve respiratoire <strong>{Math.ceil(state.oxygenPercent)} %</strong></span>
        <span data-boarding-native-clock>{armed ? "Rupture dans " + timeLabel(state.secondsLeft)
          : state.reactorDisarmedV5 ? "Réacteur désarmé" : preparing ? "Sabotage à armer" : "Coque intacte"}</span>
      </div>
    </div>
    {(atmosphere.active.length > 0 || state.reactorDisarmedV5 || atmosphere.state === "recovering") && !state.hatchSealed &&
      <div className={styles.nativeAtmosphere} data-boarding-atmosphere-v17>
        <p><strong>{atmosphere.active.length > 0
          ? `${atmosphere.active.length} compartiment${atmosphere.active.length > 1 ? "s" : ""} dangereux`
          : "Brèches isolées"}</strong>
          {state.reactorDisarmedV5 && atmosphere.active.length > 0 && " · Le désarmement n’a pas fermé les fuites."}
          {atmosphere.state === "recovering" && " · Réserve respiratoire en récupération."}</p>
        {atmosphere.active.length > 0 && <ul aria-label="Compartiments à isoler">
          {atmosphere.active.map(breach => <li key={breach.id} data-boarding-breach-v17={breach.id}
            data-breach-kind={breach.kind} data-breach-exposed={atmosphere.exposed.some(item => item.id === breach.id)}>
            {BOARDING_BREACH_LABELS_V17[breach.kind]}
            {atmosphere.exposed.some(item => item.id === breach.id) ? " · exposition en cours" : " · fuite active"}
          </li>)}
        </ul>}
        {atmosphere.nearestValve && <p data-boarding-nearest-valve>
          Vanne la plus proche : {valveDirection}. Maintiens l’interaction pour isoler le compartiment.
        </p>}
      </div>}
    {checkpointError && <div role="alert" className={styles.honorWarning}>
      La sauvegarde a refusé le point de reprise. La simulation est suspendue ; la dernière archive confirmée reste conservée.
      <button type="button" className={styles.secondary} onClick={() => pulse("retryCheckpoint")}>Réessayer la sauvegarde</button>
    </div>}
    <p className={styles.nativeEvent} role="status">{state.event}</p>
    {state.hatchSealed ? <div className={styles.nativeActions}>
      <progress max={state.requiredSeparation} value={state.shipSeparation} aria-label="Distance de sécurité" />
      <button type="button" disabled={!canAct} {...controls("forward")} data-native-intent="thrust">Poussée · maintenir</button>
      <button type="button" disabled={!canAct} {...controls("sprint")}>Surcroît de poussée · maintenir</button>
    </div> : <>
      <div className={styles.nativeActions}>
        <button type="button" disabled={!canAct} {...controls("interact")} data-native-intent="interact">Interagir · maintenir</button>
        {armed && <button type="button" disabled={!canAct} {...controls("disarm")} data-native-intent="disarm">Désarmer aux machines · maintenir</button>}
        {preparing && <button type="button" disabled={!canAct} onClick={() => pulse("cancelSabotage")}>Renoncer au sabotage</button>}
        {crew.length > 0 && <>
          <button type="button" disabled={!canAct} onClick={() => pulse("recallCrew")}>Rassembler les acolytes</button>
          <button type="button" disabled={!canAct} onClick={() => pulse("carryCrew")} data-native-intent="carry-crew">Porter un acolyte blessé</button>
        </>}
        {captives.length > 0 && <>
          <button type="button" disabled={!canAct} onClick={() => pulse("releaseCaptive")} data-native-intent="release">Libérer le captif proche</button>
          <button type="button" disabled={!canAct} onClick={() => pulse("carryCaptive")} data-native-intent="carry-captive">Porter un captif blessé</button>
        </>}
      </div>
      {(state.armingSeconds > 0 || (state.disarmHoldSecondsV5 ?? 0) > 0 || state.valveSeconds > 0 || state.hatchSeconds > 0) &&
        <p className={styles.nativeHold} data-native-hold-progress>
          {state.hatchSeconds > 0 ? "Fermeture du sas : " + state.hatchSeconds.toFixed(1) + " / " + state.hatchRequiredSeconds + " s"
            : (state.disarmHoldSecondsV5 ?? 0) > 0 ? "Désarmement : " + state.disarmHoldSecondsV5!.toFixed(1) + " / 5,5 s"
              : state.valveSeconds > 0 ? "Fermeture de vanne : " + state.valveSeconds.toFixed(1) + " s"
                : "Armement : " + state.armingSeconds.toFixed(1) + " / " + state.armingRequiredSeconds + " s"}
        </p>}
    </>}
    {(crew.length > 0 || captives.length > 0) && <details className={styles.nativePassengers}>
      <summary>Équipage et captifs · {crew.filter(member => member.status === "embarked").length +
        captives.filter(actor => actor.status === "embarked").length} / {crew.length + captives.length} à bord</summary>
      <ul>{crew.map(member => <li key={member.id}>{expeditionMember(member.id)?.name ?? member.id} : {statusLabel(member.status)} · {Math.ceil(member.health)} PV</li>)}
        {captives.map(actor => <li key={actor.id}>{BOARDING_CAPTIVE_DEFINITIONS_V10.find(d => d.id === actor.id)?.name ?? actor.id} : {statusLabel(actor.status)} · {Math.ceil(actor.health)} PV</li>)}</ul>
      {!state.hatchSealed && <div className={styles.nativeActions}>
        {crewPending && <button type="button" disabled={!canAct} onClick={() => { clear(); setConfirmLeave("crew"); }}>Laisser les acolytes restants…</button>}
        {captivesPending && <button type="button" disabled={!canAct} onClick={() => { clear(); setConfirmLeave("captives"); }}>Laisser les captifs restants…</button>}
      </div>}
    </details>}
    {confirmLeave && <div className={styles.honorWarning} role="group" aria-label="Confirmer l'abandon">
      <p>{confirmLeave === "crew" ? "Les acolytes non embarqués" : "Les captifs non embarqués"} resteront dans la coque hostile. Leur sauvetage ne sera pas crédité.</p>
      <button type="button" disabled={!canAct} className={styles.secondary} onClick={() => {
        pulse(confirmLeave === "crew" ? "leaveCrew" : "leaveCaptives"); setConfirmLeave(null);
      }}>Confirmer cet abandon</button>
      <button type="button" className={styles.secondary} onClick={() => setConfirmLeave(null)}>Continuer le sauvetage</button>
    </div>}
  </aside>;
}
