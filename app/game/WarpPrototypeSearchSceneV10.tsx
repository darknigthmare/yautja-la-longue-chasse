"use client";

/* eslint-disable @next/next/no-img-element -- native map art is shared with GalaxyMapPanel */
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { galaxyShipTopDownPose } from "./galaxyFlight";
import { GALAXY_SYSTEM_REGISTRY } from "./galaxyRegistry";
import { galaxySystemBackgroundPath } from "./galaxyVisuals";
import { shipForId, shipTopAssetPath, type ShipId } from "./shipCatalogue";
import ShipHullImage from "./ShipHullImage";
import {
  actWarpPrototypeSearchV10, inspectWarpPrototypeSearchV10, warpPrototypeSearchAccessV10,
  warpPrototypeSearchViewV10, WARP_PROTOTYPE_SEARCH_TICK_MS_V10,
  type WarpPrototypeSearchCommandV10, type WarpPrototypeSearchContextV10,
} from "./systems/warpPrototypeSearchV10";
import styles from "./WarpPrototypeSearchSceneV10.module.css";

export interface WarpPrototypeSearchSceneV10Props {
  record: unknown;
  context: WarpPrototypeSearchContextV10;
  shipId: ShipId;
  shipHullPaint?: string | null;
  suspended?: boolean;
  /** Acknowledges the exact campaign transaction, including its readback. */
  onCommand(command: WarpPrototypeSearchCommandV10): boolean;
  onLeave?(): void;
}

type Intent = WarpPrototypeSearchCommandV10 extends infer Command
  ? Command extends WarpPrototypeSearchCommandV10 ? Omit<Command, "expectedRevision"> : never : never;
type Pending = { command: WarpPrototypeSearchCommandV10; ownerCreatedAt: string; hullInstanceId: string | null;
  beforeJournal: string; afterJournal: string };
type Session = { ownerCreatedAt: string; hullInstanceId: string | null; journal: string };
type Direction = { x: -1 | 0 | 1; y: -1 | 0 | 1 };
const OSERIS = GALAXY_SYSTEM_REGISTRY.find(system => system.id === "system-oseris")!;
const DIRECTIONS: ReadonlyArray<{ id: string; label: string; arrow: string; input: Direction }> = [
  { id: "up", label: "Propulser vers le haut", arrow: "↑", input: { x: 0, y: -1 } },
  { id: "left", label: "Propulser vers la gauche", arrow: "←", input: { x: -1, y: 0 } },
  { id: "down", label: "Propulser vers le bas", arrow: "↓", input: { x: 0, y: 1 } },
  { id: "right", label: "Propulser vers la droite", arrow: "→", input: { x: 1, y: 0 } },
];
const directionForKey = (key: string): Direction | null => {
  if (["ArrowLeft", "a", "q"].includes(key)) return { x: -1, y: 0 };
  if (["ArrowRight", "d"].includes(key)) return { x: 1, y: 0 };
  if (["ArrowUp", "w", "z"].includes(key)) return { x: 0, y: -1 };
  if (["ArrowDown", "s"].includes(key)) return { x: 0, y: 1 };
  return null;
};

/** The journal owns both clocks and positions. The UI sends one bounded native
 * flight step per pulse, never wall-clock catch-up or an optimistic coordinate.
 * A failed or foreign transaction suspends the controller before another pulse. */
export default function WarpPrototypeSearchSceneV10({ record: raw, context, shipId, shipHullPaint = null,
  suspended = false, onCommand, onLeave }: WarpPrototypeSearchSceneV10Props) {
  const titleId = useId(), helpId = useId();
  const stageRef = useRef<HTMLDivElement | null>(null);
  const keysRef = useRef(new Set<string>());
  const touchRef = useRef<Direction | null>(null);
  const brakingRef = useRef(false);
  const busyRef = useRef(false);
  const pulseRef = useRef<() => void>(() => undefined);
  const [running, setRunning] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [notice, setNotice] = useState("");
  const inspection = inspectWarpPrototypeSearchV10(raw, context.ownerCreatedAt);
  const record = inspection.state, view = warpPrototypeSearchViewV10(record);
  // Inspection rebuilds the canonical journal. Compare that content, not raw
  // JSON key order or a revision that two alternate archives may share.
  const journal = JSON.stringify(record);
  const protectedRecord = inspection.status === "future-version" || inspection.status === "invalid-save";
  const blocked = warpPrototypeSearchAccessV10(context, record);
  const active = !!record && view.phase !== "reported";
  const scopeMatches = !!session && session.ownerCreatedAt === context.ownerCreatedAt &&
    session.hullInstanceId === context.hullInstanceId && session.journal === journal;
  const stalePending = !!pending && (protectedRecord || pending.ownerCreatedAt !== context.ownerCreatedAt ||
    pending.hullInstanceId !== context.hullInstanceId || journal !== pending.beforeJournal && journal !== pending.afterJournal);
  const flying = running && active && scopeMatches && !pending && !blocked && !protectedRecord && !suspended;
  // Losing the confirmed context cancels this controller, including a restored
  // archive, a foreign revision or an enclosing menu. Its later restoration
  // does not authorize restarting a held input or automatic course.
  if (running && !flying) setRunning(false);
  const controlsStopped = !flying;
  const ship = shipForId(shipId);
  const pose = galaxyShipTopDownPose(view.flight.heading);
  const flight = view.flight;
  const sensorRange = !view.echoCleared ? 5 : !view.beaconRecovered ? 4 : !view.sourceIdentified ? 7 : 4;
  const sensorLimit = !view.echoCleared ? "2" : !view.beaconRecovered ? "1,5" : !view.sourceIdentified ? "3" : "2 en vitesse relative";

  const clearInputs = useCallback(() => {
    keysRef.current.clear(); touchRef.current = null; brakingRef.current = false;
  }, []);
  const pause = useCallback(() => { clearInputs(); setRunning(false); }, [clearInputs]);

  useEffect(() => {
    const hidden = () => { if (document.hidden) pause(); };
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [pause]);
  useEffect(() => { if (!flying) clearInputs(); }, [clearInputs, flying]);

  function commit(command: WarpPrototypeSearchCommandV10): boolean {
    if (busyRef.current || suspended || protectedRecord) return false;
    if (pending && stalePending) {
      setNotice("La sortie confirmée a changé. Reprends ce relevé avant de donner un nouvel ordre."); return false;
    }
    const evaluated = actWarpPrototypeSearchV10(raw, context, command);
    if (!evaluated.accepted) { setNotice(evaluated.message); return false; }
    const afterJournal = JSON.stringify(evaluated.state);
    busyRef.current = true;
    let confirmed = false;
    try { confirmed = onCommand(command); } catch { confirmed = false; }
    finally { busyRef.current = false; }
    if (!confirmed) {
      pause(); setPending({ command, ownerCreatedAt: context.ownerCreatedAt, hullInstanceId: context.hullInstanceId,
        beforeJournal: journal, afterJournal });
      setNotice("La sauvegarde n’a pas confirmé cet ordre. Le vol reste arrêté sur le dernier relevé confirmé.");
      return false;
    }
    setPending(null);
    setSession({ ownerCreatedAt: context.ownerCreatedAt, hullInstanceId: context.hullInstanceId,
      journal: afterJournal });
    if (!["fly", "brake", "hold-approach"].includes(command.type)) setNotice(evaluated.message);
    if (command.type === "hold-approach") setNotice("");
    if (command.type === "start") { setRunning(true); requestAnimationFrame(() => stageRef.current?.focus()); }
    if (command.type === "report") pause();
    return true;
  }
  function send(intent: Intent) {
    if (controlsStopped) return false;
    return commit({ ...intent, expectedRevision: record?.revision ?? 0 } as WarpPrototypeSearchCommandV10);
  }
  function resume() {
    if (!active || pending || blocked || protectedRecord || suspended) return;
    clearInputs();
    setSession({ ownerCreatedAt: context.ownerCreatedAt, hullInstanceId: context.hullInstanceId, journal });
    setRunning(true); setNotice(""); requestAnimationFrame(() => stageRef.current?.focus());
  }
  function pulse() {
    if (!flying || busyRef.current || view.canReport) return;
    if (brakingRef.current) { send({ type: "brake" }); return; }
    let x = touchRef.current?.x ?? 0, y = touchRef.current?.y ?? 0;
    for (const key of keysRef.current) {
      const direction = directionForKey(key);
      if (direction) { x += direction.x; y += direction.y; }
    }
    send({ type: "fly", x: Math.sign(x) as -1 | 0 | 1, y: Math.sign(y) as -1 | 0 | 1, ticks: 1 });
  }
  useEffect(() => { pulseRef.current = pulse; });
  useEffect(() => {
    const timer = window.setInterval(() => pulseRef.current(), WARP_PROTOTYPE_SEARCH_TICK_MS_V10);
    return () => window.clearInterval(timer);
  }, []);

  function sensorAction() {
    if (view.canInspectEcho) return send({ type: "inspect-echo" });
    if (view.canRecoverBeacon) return send({ type: "recover-beacon" });
    if (view.canSampleSource) return send({ type: "sample-source" });
    if (view.canHoldApproach) return send({ type: "hold-approach" });
    setNotice("Rapproche la coque de la cible, puis ralentis pour obtenir un relevé stable.");
    return false;
  }
  function flightKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === "Escape") { event.preventDefault(); pause(); return; }
    if (controlsStopped) return;
    const direction = directionForKey(key);
    if (direction) {
      event.preventDefault();
      if (!keysRef.current.has(key)) { keysRef.current.add(key); send({ type: "fly", ...direction, ticks: 1 }); }
    } else if (key === " ") {
      event.preventDefault();
      if (!brakingRef.current) { brakingRef.current = true; send({ type: "brake" }); }
    } else if (key === "e" && !event.repeat) { event.preventDefault(); sensorAction(); }
  }
  function releaseKey(event: KeyboardEvent<HTMLDivElement>) {
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    keysRef.current.delete(key);
    if (key === " ") brakingRef.current = false;
  }
  function beginDirection(event: PointerEvent<HTMLButtonElement>, input: Direction) {
    if (controlsStopped) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    touchRef.current = input; send({ type: "fly", ...input, ticks: 1 });
  }
  function beginBrake(event: PointerEvent<HTMLButtonElement>) {
    if (controlsStopped) return;
    event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId);
    brakingRef.current = true; send({ type: "brake" });
  }
  const canBegin = !protectedRecord && !pending && !suspended && !blocked &&
    (!record || view.phase === "reported" && view.outcome === "withdrawn");

  return <section className={styles.scene} aria-labelledby={titleId}
    data-warp-search-v10={protectedRecord ? "protected" : view.phase}
    data-warp-search-running={String(flying)} data-warp-search-revision={record?.revision ?? 0}
    data-warp-search-tick={view.tick} data-warp-search-x={flight.position.x}
    data-warp-search-y={flight.position.y} data-warp-search-speed={view.speed}>
    <header className={styles.heading}>
      <div><p className={styles.eyebrow}>Oseris · Ceinture Saal</p><h3 id={titleId}>Dans les débris de Saal</h3></div>
      <span className={styles.shipName}>{ship.shortName}</span>
    </header>
    <p className={styles.introduction}>La signature OR-7 conduit vers les routes minières. Écarte le faux écho, récupère la balise et recoupe la source mobile avant de revenir avec tes relevés.</p>
    {protectedRecord && <p className={styles.warning} role="alert">Cette sortie ne peut pas être relue avec cette version ou cette campagne. Son archive est conservée ; reprends une archive compatible pour continuer.</p>}
    {blocked && !protectedRecord && <p className={styles.warning} role="status">{blocked}</p>}
    {pending && <div className={styles.recovery} role="alert">
      <strong>Ordre en attente de confirmation</strong>
      <p>La coque reste au dernier point confirmé. Aucun nouvel ordre de vol ne part pendant cette attente.</p>
      {stalePending ? <button type="button" data-warp-search-reconcile onClick={() => {
        pause(); setPending(null); setSession(null); setNotice("Le relevé confirmé est affiché. L’ancien ordre local n’est pas rejoué.");
      }}>Reprendre le relevé confirmé</button> : <button type="button" data-warp-search-retry
        disabled={suspended || protectedRecord} onClick={() => commit(pending.command)}>Réessayer le même ordre</button>}
    </div>}
    {(!record && !protectedRecord || view.phase === "reported" && view.outcome === "withdrawn") ?
      <div className={styles.departure}>
        <p>{view.outcome === "withdrawn" ? "La sortie précédente s’est terminée au point de retour. Les indices statiques restent consignés ; la source mobile devra être retrouvée." :
          "Choisis le cadre du relevé. L’appui du Conseil fournit une comparaison de signature ; une recherche indépendante demande une mesure supplémentaire."}</p>
        <div className={styles.actions}>
          <button type="button" disabled={!canBegin || !context.councilAllowed} data-warp-search-start="council"
            onClick={() => commit({ type: "start", intent: "council", expectedRevision: record?.revision ?? 0 })}>Partir avec le relevé du Conseil</button>
          <button type="button" disabled={!canBegin} data-warp-search-start="independent"
            onClick={() => commit({ type: "start", intent: "independent", expectedRevision: record?.revision ?? 0 })}>Mener une recherche indépendante</button>
        </div>
      </div> : null}
    {record && !protectedRecord && <>
      <div className={styles.toolbar}>
        <span className={styles.flightStatus} data-running={flying}>{view.phase === "reported" ? "Sortie consignée" : flying ?
          flight.mode === "autopilot" ? "Cap suivi · pilotage automatique" : "Pilotage manuel" : "Vol en pause"}</span>
        {active && (flying ? <button type="button" data-warp-search-pause onClick={pause}>Pause</button> :
          <button type="button" data-warp-search-resume disabled={!!pending || !!blocked || suspended} onClick={resume}>Reprendre le vol</button>)}
        {onLeave && <button type="button" data-warp-search-leave onClick={() => { pause(); onLeave(); }}>Revenir au dossier</button>}
      </div>
      {active && !flying && !pending && <p className={styles.pauseNote} role="status">{suspended ?
        "Commandes suspendues par la campagne." : session && !scopeMatches ?
          "La sortie confirmée a changé. Vérifie sa position puis reprends le vol." :
          "La position, l’inertie et le déplacement de la source sont conservés jusqu’à la reprise."}</p>}
      <div className={styles.cockpit}>
        <div className={styles.navigation}>
          <div ref={stageRef} className={styles.map} tabIndex={0} role="group" aria-label="Pilotage orbital dans la ceinture Saal"
            aria-describedby={helpId} onKeyDown={flightKey} onKeyUp={releaseKey} onBlur={clearInputs}
            data-warp-search-map data-mode={flight.mode} data-paused={!flying}>
            <img className={styles.backdrop} src={galaxySystemBackgroundPath(OSERIS)} alt="" aria-hidden="true" draggable={false} />
            <div className={styles.mapGrid} aria-hidden="true" />
            <span className={styles.mapCaption} aria-hidden="true">SAAL / RELEVÉ LOCAL</span>
            <svg className={styles.plot} viewBox="0 0 100 100" aria-hidden="true" focusable="false">
              {view.targets.filter(target => target.id === flight.targetId).map(target =>
                <line key={target.id} x1={flight.position.x} y1={flight.position.y} x2={target.position.x} y2={target.position.y} />)}
            </svg>
            {view.targets.map(target => <button type="button" key={target.id} className={styles.target}
              data-warp-search-target={target.id} data-observed={target.observed} data-selected={flight.targetId === target.id}
              data-side={target.position.x > 65 ? "right" : target.position.x < 25 ? "left" : "center"}
              style={{ left: target.position.x + "%", top: target.position.y + "%" }}
              disabled={controlsStopped || view.phase === "returning" && target.id !== "return"}
              aria-label={"Tracer un cap vers " + target.title}
              onClick={() => send(target.id === "return" ? { type: "return" } : { type: "plot", target: target.id })}>
              <span className={styles.targetGlyph} aria-hidden="true">{target.id === "return" ? "⌂" : target.id === "beacon" ? "◇" : target.id === "source" ? "◎" : "×"}</span>
              <span className={styles.targetLabel}>{target.title}</span>
            </button>)}
            <span className={styles.sensorRadius} aria-hidden="true" style={{ left: flight.position.x + "%", top: flight.position.y + "%", width: sensorRange * 2 + "%" }} />
            <span className={styles.ship} data-warp-search-ship={shipId}
              style={{ left: flight.position.x + "%", top: flight.position.y + "%", transform: "translate(-50%, -50%) rotate(" + pose.rotationDegrees + "deg)" }}>
              <ShipHullImage src={shipTopAssetPath(shipId)} alt={ship.name} paint={shipHullPaint} />
            </span>
            <span className={styles.shipLabel} aria-hidden="true" data-side={flight.position.x > 80 ? "right" : "center"}
              style={{ left: flight.position.x + "%", top: flight.position.y + "%" }}>Votre coque</span>
            <span className={styles.coordinates} aria-hidden="true">{flight.position.x.toFixed(1)} / {flight.position.y.toFixed(1)}</span>
          </div>
          <p id={helpId} className={styles.help}>Flèches, ZQSD ou WASD : propulsion. Espace : freiner et couper le cap automatique. E : relever à portée. Échap : pause. Les boutons offrent les mêmes gestes au toucher.</p>
          <div className={styles.pilotControls} aria-label="Commandes de pilotage">
            <div className={styles.directionPad}>
              {DIRECTIONS.map(direction => <button type="button" key={direction.id} className={styles[direction.id]}
                aria-label={direction.label} data-warp-search-thrust={direction.id} disabled={controlsStopped}
                onPointerDown={event => beginDirection(event, direction.input)}
                onPointerUp={() => { touchRef.current = null; }} onPointerCancel={clearInputs} onLostPointerCapture={() => { touchRef.current = null; }}
                onClick={event => { if (event.detail === 0) send({ type: "fly", ...direction.input, ticks: 1 }); }}>{direction.arrow}</button>)}
            </div>
            <button type="button" className={styles.brake} data-warp-search-brake disabled={controlsStopped}
              onPointerDown={beginBrake} onPointerUp={() => { brakingRef.current = false; }} onPointerCancel={clearInputs}
              onLostPointerCapture={() => { brakingRef.current = false; }}
              onClick={event => { if (event.detail === 0) send({ type: "brake" }); }}>Freiner<span>Couper le cap · dissiper l’inertie</span></button>
          </div>
        </div>
        <aside className={styles.instruments} aria-label="Capteurs et relevés">
          <dl className={styles.telemetry}>
            <div><dt>Vitesse</dt><dd data-warp-search-velocity>{view.speed.toFixed(1)} <small>u/s</small></dd></div>
            <div><dt>Temps de vol</dt><dd>{(view.tick * WARP_PROTOTYPE_SEARCH_TICK_MS_V10 / 1000).toFixed(1)} <small>s</small></dd></div>
          </dl>
          <p className={styles.hint} data-warp-search-hint>{view.hint}</p>
          <div className={styles.targets} aria-label="Caps disponibles">
            {view.targets.filter(target => target.id !== "return").map(target => <button type="button" key={target.id}
              data-warp-search-plot={target.id} disabled={controlsStopped || view.phase === "returning"}
              onClick={() => send({ type: "plot", target: target.id })}>
              <span>{target.title}</span><small>{Math.hypot(target.position.x - flight.position.x, target.position.y - flight.position.y).toFixed(1)} u</small>
            </button>)}
          </div>
          <div className={styles.sensorActions}>
            <button type="button" disabled={controlsStopped || !view.canInspectEcho} data-warp-search-inspect="echo"
              onClick={() => send({ type: "inspect-echo" })}>{view.echoCleared ? "Faux écho écarté" : "Examiner l’écho"}</button>
            <button type="button" disabled={controlsStopped || !view.canRecoverBeacon} data-warp-search-inspect="beacon"
              onClick={() => send({ type: "recover-beacon" })}>{view.beaconRecovered ? "Balise récupérée" : "Récupérer la balise"}</button>
            <button type="button" disabled={controlsStopped || !view.canSampleSource} data-warp-search-inspect="source"
              onClick={() => send({ type: "sample-source" })}>Recouper la source · {view.sourceSampleCount}/{view.samplesRequired}</button>
            <button type="button" disabled={controlsStopped || !view.canHoldApproach} data-warp-search-hold
              onClick={() => send({ type: "hold-approach" })}>{view.approachHeld ? "Approche confirmée" : view.holdRequested ? "Approche en cours" : "Maintenir l’approche"}</button>
          </div>
          <p className={styles.sensorHelp}>Portée du prochain relevé : {sensorRange} u. Vitesse maximale : {sensorLimit} u/s.
            {view.beaconRecovered && !view.sourceIdentified ? " Entre deux mesures, laisse passer deux secondes de vol et déplace ton point d’observation d’au moins deux unités." :
              view.sourceIdentified ? " Reste deux secondes dans le sillage pour confirmer l’approche." : " Le cercle autour de la coque indique cette portée."}</p>
          {view.sourceIdentified && <div className={styles.approach} data-warp-search-approach={view.approachHeld ? "held" : "identified"}>
            <span>{view.approachHeld ? "Rendez-vous confirmé" : "Signature du prototype recoupée"}</span>
            <progress value={view.approachHeld ? view.holdRequired : view.holdTicks} max={view.holdRequired} aria-label="Tenue d’approche" />
            <small>{view.approachHeld ? "Les coordonnées sont conservées dans le relevé." : `${view.holdTicks}/${view.holdRequired} intervalles stables dans le sillage.`}</small>
          </div>}
          {active && <div className={styles.returnActions}>
            <button type="button" disabled={controlsStopped || view.phase === "returning"} data-warp-search-return
              onClick={() => send({ type: "return" })}>{view.approachHeld ? "Revenir avec les relevés" : "Interrompre et revenir"}</button>
            <button type="button" disabled={controlsStopped || !view.canReport} data-warp-search-report
              onClick={() => send({ type: "report" })}>Consigner la sortie au retour</button>
          </div>}
        </aside>
      </div>
      {view.phase === "reported" && <div className={styles.conclusion} data-warp-search-conclusion={view.outcome}>
        <h4>{view.outcome === "complete" ? "La piste a désormais un point de rencontre" : "La coque est revenue de la ceinture"}</h4>
        <p>{view.outcome === "complete" ? "Les mesures recoupées et la tenue d’approche sont rapportées. Le relevé conserve le dernier contact observé ; il ne livre ni l’identité du pilote, ni un abordage déjà accompli." :
          "La sortie est close au point de retour. Tu peux repartir pour rechercher la source ; les observations déjà établies restent conservées."}</p>
      </div>}
    </>}
    {notice && <p className={styles.notice} role="status" aria-live="polite" data-warp-search-notice>{notice}</p>}
    <details className={styles.provenance}><summary>Le relevé de Saal</summary>
      <p>La signature OR-7 et cette sortie sont créées pour La Longue Chasse. La coque affichée est celle du chasseur. Le contact recherché reste un repère de capteur : son apparence et son pilote ne sont pas établis par ce relevé.</p>
    </details>
  </section>;
}
