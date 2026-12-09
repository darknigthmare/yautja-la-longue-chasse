"use client";

import { useEffect, useRef } from "react";
import {
  ARGOS_CAPTIVES, ARGOS_LOCKERS, ARGOS_RESCUE_SECONDS, ARGOS_ROOMS, ARGOS_TICK_SECONDS,
  earthArgosPatrolAtPassage, earthArgosRemainingGear,
  type EarthArgosAction, type EarthArgosJournal, type EarthArgosOrder,
} from "./systems/earthArgosEscape";
import { EarthSign } from "./EarthInstrumentsV210";
import styles from "./EarthOkavangoV171.module.css";
import ArgosBaseSceneV207 from "./ArgosBaseSceneV207";

type Props = {
  journal: EarthArgosJournal;
  blocked: boolean;
  onOrder(order: EarthArgosOrder): boolean;
};
const roomOrder = ["cell", "passage", "control", "roof", "lockers", "lab"] as const;
const formattedTime = (seconds: number) =>
  Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");

export function EarthArgosReportPanel({ journal, blocked, onOrder }: Props) {
  const { report } = journal;
  if (!report) return null;
  const remaining = earthArgosRemainingGear(report);
  return <section className={styles.log} aria-label="Débrief ARGOS" data-earth-argos-report={report.outcome}>
    <h2>{report.outcome === "escaped" ? "Évasion par le toit" : "Sauvetage du clan"}</h2>
    <p>{report.outcome === "escaped" ? "Varga t’observe quitter le toit. « La prochaine fois. »" :
      "L’Ancien te rend ton biomasque. « Tu as été pris. Tu t’en souviendras. »"}</p>
    <p>Honneur perdu · {report.honorLoss}</p>
    {report.captives.length > 0 && <p>Captifs libérés · {report.captives.map(id => ARGOS_CAPTIVES[id]).join(", ")}</p>}
    {report.recoveredLater.length > 0 && <p>Récupérés lors du retour · {report.recoveredLater.map(id => ARGOS_LOCKERS[id]).join(", ")}</p>}
    {remaining.length > 0 && <>
      <details data-earth-traces-technology><summary><EarthSign id="traces" /> Technologie toujours chez ARGOS · {remaining.length}</summary>
        <ul>{remaining.map(id => <li key={id}><EarthSign id="trace-technologie" size={22} /> {ARGOS_LOCKERS[id]}</li>)}</ul>
      </details>
      <button type="button" className="alien-button" disabled={blocked}
        onClick={() => onOrder({ kind: "field-argos", action: { kind: "recover" } })} data-earth-argos-recover>
        Repartir récupérer la technologie
      </button>
    </>}
  </section>;
}

export default function EarthArgosEscape({ journal, blocked, onOrder }: Props) {
  const operation = journal.operation;
  const escaping = operation?.kind === "escape";
  const room = operation?.room;
  const heading = useRef<HTMLHeadingElement>(null);
  const order = useRef(onOrder);
  useEffect(() => { order.current = onOrder; }, [onOrder]);
  useEffect(() => {
    if (!blocked) heading.current?.focus({ preventScroll: true });
  }, [room, blocked]);
  useEffect(() => {
    if (blocked || !escaping) return;
    let timer: number | undefined;
    const sync = () => {
      window.clearInterval(timer);
      if (!document.hidden) timer = window.setInterval(() => {
        if (!document.hidden) order.current({ kind: "field-argos", action: { kind: "tick" } });
      }, ARGOS_TICK_SECONDS * 1000);
    };
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      document.removeEventListener("visibilitychange", sync);
      window.clearInterval(timer);
    };
  }, [blocked, escaping]);
  if (!operation) return null;

  const here = ARGOS_ROOMS[operation.room];
  const restrained = operation.kind === "escape" && !operation.freed;
  const lockers = operation.kind === "escape" ? Object.keys(ARGOS_LOCKERS) as (keyof typeof ARGOS_LOCKERS)[] :
    earthArgosRemainingGear(journal.report);
  const act = (action: EarthArgosAction) => onOrder({ kind: "field-argos", action });

  return <section className={styles.log} aria-labelledby="earth-argos-room" data-earth-argos={operation.kind}
    data-earth-argos-room={operation.room}>
    <h2 id="earth-argos-room" tabIndex={-1} ref={heading}>{here.label}</h2>
    <ul className={styles.argosPlan} aria-label="Plan de la base">
      {roomOrder.map(id => <li key={id} data-argos-plan-room={id}
        aria-current={id === operation.room ? "location" : undefined}>{ARGOS_ROOMS[id].label}</li>)}
    </ul>
    <ArgosBaseSceneV207 room={operation.room} patrolInPassage={!restrained && earthArgosPatrolAtPassage(operation)} covered={!!operation.covered}
      restrained={restrained} blocked={blocked} onMove={next => act({ kind: "move", room: next })} onHide={() => act({ kind: "hide" })}
      onUse={() => {
        if (restrained) return act({ kind: "unbind" });
        if (operation.room === "lockers") { const l = lockers.find(x => !operation.gear.includes(x)); if (l) return act({ kind: "locker", locker: l }); }
        if (operation.room === "lab" && operation.kind === "escape") { const c = (Object.keys(ARGOS_CAPTIVES) as (keyof typeof ARGOS_CAPTIVES)[]).find(x => !operation.captives.includes(x)); if (c) return act({ kind: "free", captive: c }); }
        if (operation.room === "control" && !operation.open) return act({ kind: "door" });
        if (operation.room === "roof") return act({ kind: "exit" });
      }} />
    <div className={styles.groundInfo}>
      {operation.kind === "escape" && <p data-earth-argos-clock={operation.seconds}>
        Arrivée du clan · {formattedTime(ARGOS_RESCUE_SECONDS - operation.seconds)}
      </p>}
      <p>Casiers récupérés · {operation.gear.length} / {lockers.length}</p>
    </div>
    <p role="status">{operation.lastEvent}</p>
    {!restrained && (operation.room === "passage" || here.links.some(link => link === "passage")) &&
      <p>{operation.covered ? "Au couvert · prochain passage protégé." :
        earthArgosPatrolAtPassage(operation) ? "Patrouille dans la galerie. Attends à couvert." : "Le passage est libre."}</p>}
    <div className={styles.actions} aria-label="Actions dans la salle">
      {restrained && <button type="button" className="alien-button" disabled={blocked}
        onClick={() => act({ kind: "unbind" })} data-earth-argos-action="unbind">Desserrer les entraves</button>}
      {!restrained && here.links.map(next => <button key={next} type="button" className="ghost-button"
        disabled={blocked || (next === "roof" && !operation.open)} data-earth-argos-go={next}
        onClick={() => act({ kind: "move", room: next })}>{ARGOS_ROOMS[next].label}</button>)}
      {!restrained && operation.room !== "roof" && <button type="button" className="ghost-button"
        disabled={blocked || operation.covered} onClick={() => act({ kind: "hide" })} data-earth-argos-action="hide">Attendre à couvert</button>}
      {operation.room === "lockers" && lockers.map(locker => <button key={locker} type="button" className="alien-button"
        disabled={blocked || operation.gear.includes(locker)} data-earth-argos-locker={locker}
        onClick={() => act({ kind: "locker", locker })}>{ARGOS_LOCKERS[locker]}</button>)}
      {operation.room === "lab" && operation.kind === "escape" &&
        (Object.keys(ARGOS_CAPTIVES) as (keyof typeof ARGOS_CAPTIVES)[]).map(captive =>
          <button key={captive} type="button" className="alien-button" disabled={blocked || operation.captives.includes(captive)}
            data-earth-argos-captive={captive} onClick={() => act({ kind: "free", captive })}>{ARGOS_CAPTIVES[captive]} · Libérer</button>)}
      {operation.room === "control" && !operation.open && <button type="button" className="alien-button" disabled={blocked}
        onClick={() => act({ kind: "door" })} data-earth-argos-action="door">Ouvrir le sas du toit</button>}
      {operation.room === "roof" && <button type="button" className="alien-button"
        disabled={blocked || (operation.kind === "recovery" && !operation.gear.length)} data-earth-argos-action="exit"
        onClick={() => act({ kind: "exit" })}>{operation.kind === "escape" ? "Quitter la base" : "Ramener la technologie à bord"}</button>}
    </div>
  </section>;
}
