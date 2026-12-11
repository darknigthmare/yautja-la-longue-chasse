"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { SaveGame } from "./types";
import {
  LIFE_PATHS_V1, LIFE_PATH_MISSIONS_V1, LIFE_FIELD_TURN_LIMIT_V1, getLifePathViewV1,
  type LifeFieldActionV1, type LifePathCommandV1,
} from "./systems/lifePathsV1";
import styles from "./LifePathsPanelV1.module.css";
import { activeLifeActivityV2 } from "./systems/lifeActivitiesV2";

export interface LifePathsPanelV1Props {
  save: SaveGame;
  onAction: (command: LifePathCommandV1) => boolean;
  onNavigate: (destination: "justice" | "training" | "clan-chronicle" | "clan-war" | "mausoleum" | "reserve") => void;
  onClose: () => void;
  disabled?: boolean;
  apprenticePanel?: ReactNode;
  badBloodPanel?: ReactNode;
}

type WithoutRevision<T> = T extends unknown ? Omit<T, "expectedRevision"> : never;
type Command = WithoutRevision<LifePathCommandV1>;
type PathId = (typeof LIFE_PATHS_V1)[number]["id"];
type ActiveOperation = NonNullable<ReturnType<typeof getLifePathViewV1>["active"]>;

const DESTINATIONS: readonly { id: Parameters<LifePathsPanelV1Props["onNavigate"]>[0]; label: string; note: string }[] = [
  { id: "justice", label: "Enforcers", note: "Affaires et mandats" },
  { id: "training", label: "Formation", note: "Apprentis et exercices" },
  { id: "clan-chronicle", label: "Chronique", note: "Rites et rangs" },
  { id: "clan-war", label: "Guerres de clans", note: "Territoires et alliances" },
  { id: "reserve", label: "Réserve", note: "Préparer une chasse" },
  { id: "mausoleum", label: "Mausolée", note: "Mémoire et héritage" },
];

const coordinate = (x: number, y: number) => `${String.fromCharCode(65 + x)}${y + 1}`;

function FieldOperation({ active, blocked, onCommand }: {
  active: ActiveOperation;
  blocked: boolean;
  onCommand: (command: Command) => void;
}) {
  const uid = useId();
  const [leaving, setLeaving] = useState(false);
  const { mission, run } = active;
  const playing = run.phase === "field";
  const next = mission.objectives.find(objective => !run.done.includes(objective.id));
  const canInteract = !!next && Math.abs(next.x - run.x) + Math.abs(next.y - run.y) <= 1;
  const atExit = run.x === mission.exit.x && run.y === mission.exit.y;
  const canExtract = !next && atExit;
  const fieldBlocked = blocked || !playing;
  const dangerNext = (hazard: (typeof mission.hazards)[number]) => hazard.active.includes((run.turn + 1) % hazard.period);
  const isWall = (x: number, y: number) => mission.walls.some(wall => wall.x === x && wall.y === y);
  const canMove = (x: number, y: number) => x >= 0 && y >= 0 && x < mission.width && y < mission.height && !isWall(x, y);
  const move = (action: LifeFieldActionV1) => { if (!fieldBlocked) onCommand({ type: "field", action }); };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat || fieldBlocked) return;
    const actions: Record<string, LifeFieldActionV1> = {
      ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
      z: "up", w: "up", s: "down", q: "left", a: "left", d: "right", e: "interact", " ": "wait", x: "extract",
    };
    const action = actions[event.key] ?? actions[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    if ((action === "interact" && !canInteract) || (action === "extract" && !canExtract)) return;
    move(action);
  };

  return <section className={styles.operation} aria-labelledby={`${uid}-title`} data-life-field={mission.id} data-phase={run.phase}>
    <header className={styles.operationHeader}>
      <div><p className={styles.eyebrow}>Opération tactique · terrain</p><h3 id={`${uid}-title`}>{mission.title}</h3></div>
      <span className={styles.stateTag} data-state={run.phase}>{playing ? "En cours" : run.phase === "complete" ? "Retour à consigner" : "Repli nécessaire"}</span>
    </header>
    <p className={styles.brief}>{mission.brief}</p>
    <div className={styles.fieldMetrics}>
      <div><span>Position</span><strong>{coordinate(run.x, run.y)}</strong></div>
      <div><span>Temps d’opération</span><strong>{run.turn} <small>/ {LIFE_FIELD_TURN_LIMIT_V1} gestes</small></strong></div>
      <div><span>Marges de sécurité</span><div className={styles.health} role="meter" aria-label="Marges de sécurité de l’opération" aria-valuemin={0} aria-valuemax={4} aria-valuenow={run.health}>
        {Array.from({ length: 4 }, (_, index) => <i key={index} data-filled={index < run.health} />)}<span>{run.health}/4</span>
      </div></div>
    </div>

    <div className={styles.fieldLayout}>
      <div>
        <div className={styles.mapFocus} tabIndex={0} onKeyDown={onKeyDown} role="group"
          aria-label="Commandes du terrain de l’opération" aria-describedby={`${uid}-keys`} data-life-field-controls>
          <svg className={styles.map} viewBox="-24 -22 648 446" role="img" aria-labelledby={`${uid}-map-title ${uid}-map-desc`}>
            <title id={`${uid}-map-title`}>Plan de {mission.title}</title>
            <desc id={`${uid}-map-desc`}>Terrain de six colonnes et quatre lignes. Vous êtes en {coordinate(run.x, run.y)}.
              {next ? ` Prochain objectif : ${next.label}, en ${coordinate(next.x, next.y)}.` : " Tous les objectifs sont accomplis."}
              {` Extraction en ${coordinate(mission.exit.x, mission.exit.y)}. Les cases rouges seront dangereuses après le prochain geste.`}
            </desc>
            <defs>
              <pattern id={`${uid}-floor`} width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="currentColor" strokeWidth="0.5" /></pattern>
              <pattern id={`${uid}-danger`} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V12" stroke="#d4865b" strokeWidth="3" /></pattern>
            </defs>
            <rect width="600" height="400" fill={`url(#${uid}-floor)`} className={styles.mapFloor} />
            {Array.from({ length: mission.width * mission.height }, (_, index) => {
              const x = index % mission.width, y = Math.floor(index / mission.width);
              const reachable = Math.abs(x - run.x) + Math.abs(y - run.y) === 1 && canMove(x, y);
              return <rect key={index} x={x * 100 + 3} y={y * 100 + 3} width="94" height="94" rx="3" className={styles.mapCell} data-reachable={playing && reachable} />;
            })}
            {Array.from({ length: mission.width }, (_, x) => <text key={`column-${x}`} x={x * 100 + 50} y="-6" className={styles.coordinate}>{String.fromCharCode(65 + x)}</text>)}
            {Array.from({ length: mission.height }, (_, y) => <text key={`row-${y}`} x="-12" y={y * 100 + 55} className={styles.coordinate}>{y + 1}</text>)}
            {mission.walls.map(wall => <g key={`wall-${wall.x}-${wall.y}`} transform={`translate(${wall.x * 100},${wall.y * 100})`} className={styles.mapWall}>
              <path d="M12 30L33 13L76 18L89 51L78 85L27 88L10 61Z" /><path d="M33 13L43 44L76 18M43 44L27 88M43 44L89 51" className={styles.wallEdges} />
            </g>)}
            {mission.hazards.map(hazard => <g key={`hazard-${hazard.x}-${hazard.y}`} className={styles.mapHazard} data-active={dangerNext(hazard)}>
              <rect x={hazard.x * 100 + 8} y={hazard.y * 100 + 8} width="84" height="84" rx="2" fill={`url(#${uid}-danger)`} />
              <text x={hazard.x * 100 + 84} y={hazard.y * 100 + 27}>!</text>
            </g>)}
            <g transform={`translate(${mission.exit.x * 100},${mission.exit.y * 100})`} className={styles.exit}>
              <path d="M15 35V15H35M65 15H85V35M85 65V85H65M35 85H15V65" /><text x="50" y="87">EXFIL</text>
            </g>
            {mission.objectives.map((objective, index) => <g key={objective.id} transform={`translate(${objective.x * 100 + 50},${objective.y * 100 + 50})`}
              className={styles.mapObjective} data-done={run.done.includes(objective.id)} data-next={next?.id === objective.id}>
              <path d="M0 -25L25 0L0 25L-25 0Z" /><text y="6">{run.done.includes(objective.id) ? "✓" : index + 1}</text>
            </g>)}
            <g transform={`translate(${run.x * 100 + 50},${run.y * 100 + 50})`} className={styles.player}>
              <circle r="34" /><path d="M0 -24L17 17L0 9L-17 17Z" /><circle r="4" />
            </g>
          </svg>
        </div>
        <p id={`${uid}-keys`} className={styles.keyHint}>Activez le plan au clavier : flèches ou ZQSD pour avancer, E pour agir, espace pour attendre, X pour extraire.</p>
        <div className={styles.legend} aria-label="Légende du terrain">
          <span><i data-symbol="hunter" />Vous</span><span><i data-symbol="objective" />Objectif</span><span><i data-symbol="hazard" />Danger au prochain geste</span><span><i data-symbol="exit" />Extraction</span>
        </div>
      </div>
      <div className={styles.fieldOrders}>
        <p className={styles.eyebrow}>Objectifs de l’opération</p>
        <ol className={styles.objectives}>{mission.objectives.map((objective, index) => <li key={objective.id} data-done={run.done.includes(objective.id)} data-next={next?.id === objective.id}>
          <span className={styles.objectiveNumber} aria-hidden="true">{run.done.includes(objective.id) ? "✓" : index + 1}</span>
          <div><strong>{objective.label}</strong><span>{coordinate(objective.x, objective.y)} · {run.done.includes(objective.id) ? "Accompli" : next?.id === objective.id ? "Prochain geste" : "À venir"}</span></div>
        </li>)}</ol>
        {playing && <>
          <div className={styles.dpad} aria-label="Déplacement sur le terrain">
            <button type="button" className={styles.up} aria-label="Avancer vers le nord" title="Nord · ↑ / Z" disabled={fieldBlocked || !canMove(run.x, run.y - 1)} onClick={() => move("up")}>↑</button>
            <button type="button" className={styles.left} aria-label="Avancer vers l’ouest" title="Ouest · ← / Q" disabled={fieldBlocked || !canMove(run.x - 1, run.y)} onClick={() => move("left")}>←</button>
            <span className={styles.dpadCenter} aria-hidden="true">{coordinate(run.x, run.y)}</span>
            <button type="button" className={styles.right} aria-label="Avancer vers l’est" title="Est · → / D" disabled={fieldBlocked || !canMove(run.x + 1, run.y)} onClick={() => move("right")}>→</button>
            <button type="button" className={styles.down} aria-label="Avancer vers le sud" title="Sud · ↓ / S" disabled={fieldBlocked || !canMove(run.x, run.y + 1)} onClick={() => move("down")}>↓</button>
          </div>
          <div className={styles.fieldActions}>
            <button type="button" className={styles.primary} disabled={fieldBlocked || !canInteract} onClick={() => move("interact")} title={next ? "Approchez l’objectif, sur sa case ou juste à côté. Touche E." : "Tous les objectifs sont accomplis."}>Accomplir le geste <kbd>E</kbd></button>
            <button type="button" disabled={fieldBlocked} onClick={() => move("wait")}>Attendre une pulsation <kbd>Espace</kbd></button>
            <button type="button" disabled={fieldBlocked || !canExtract} onClick={() => move("extract")} title="Accomplissez les objectifs et rejoignez la case d’extraction.">Rejoindre le point de retour <kbd>X</kbd></button>
          </div>
          <p className={styles.fieldHint}>{next ? "Le geste s’accomplit sur la case indiquée ou depuis une case voisine." : `Les objectifs sont accomplis. Revenez en ${coordinate(mission.exit.x, mission.exit.y)} pour extraire.`}</p>
        </>}
      </div>
    </div>
    <p className={styles.fieldLog} role="status" aria-live="polite">{run.log}</p>
    {run.phase === "complete" && <div className={styles.returnReport}><p>Les objectifs et le retour sont accomplis. Présentez le compte rendu pour faire reconnaître cette opération.</p><button type="button" className={styles.primary} disabled={blocked} onClick={() => onCommand({ type: "settle" })}>Consigner le retour</button></div>}
    {run.phase === "failed" && <div className={styles.returnReport}><p>Cette tentative s’arrête ici. Revenez au dossier pour préparer une nouvelle sortie.</p><button type="button" disabled={blocked} onClick={() => onCommand({ type: "abandon" })}>Revenir au dossier</button></div>}
    {playing && <div className={styles.withdrawal}>
      {!leaving ? <button type="button" className={styles.quiet} disabled={blocked} onClick={() => setLeaving(true)}>Préparer le repli</button> : <>
        <p>Quitter cette opération abandonne sa progression en cours. Les preuves des missions déjà consignées restent acquises.</p>
        <div className={styles.actions}><button type="button" disabled={blocked} onClick={() => onCommand({ type: "abandon" })}>Confirmer le repli</button><button type="button" onClick={() => setLeaving(false)}>Rester sur le terrain</button></div>
      </>}
    </div>}
  </section>;
}

export default function LifePathsPanelV1({ save, onAction, onNavigate, onClose, disabled = false, apprenticePanel, badBloodPanel }: LifePathsPanelV1Props) {
  const uid = useId();
  const view = getLifePathViewV1(save);
  const activeActivity = activeLifeActivityV2(save);
  const [selected, setSelected] = useState<PathId>(() => activeActivity === "predation" ? "bad-blood" : view.active?.mission.pathId ?? "mentor");
  const [feedback, setFeedback] = useState("");
  const [federationName, setFederationName] = useState(view.federation.name ?? "");
  const [retiring, setRetiring] = useState(false);
  const [retirementAcknowledged, setRetirementAcknowledged] = useState(false);
  const acceptedRevision = useRef<number | null>(null);
  const operationContainer = useRef<HTMLDivElement>(null);
  const focusNewOperation = useRef(false);
  const blocked = disabled || !!view.lockedReason || activeActivity === "mentorship" || activeActivity === "predation";
  const definition = LIFE_PATHS_V1.find(path => path.id === selected) ?? LIFE_PATHS_V1[0];
  const path = view.paths.find(item => item.id === definition.id);
  const missions = LIFE_PATH_MISSIONS_V1.filter(mission => mission.pathId === definition.id);

  useEffect(() => {
    if (!focusNewOperation.current || !view.active) return;
    const container = operationContainer.current;
    container?.scrollIntoView({ block: "start" });
    container?.querySelector<HTMLDivElement>("[data-life-field-controls]")?.focus({ preventScroll: true });
    focusNewOperation.current = false;
  }, [view.active]);

  function act(command: Command) {
    if (blocked || acceptedRevision.current === view.revision) return;
    let accepted = false;
    try { accepted = onAction({ ...command, expectedRevision: view.revision } as LifePathCommandV1); }
    catch { /* An unacknowledged write never updates the visible career. */ }
    if (!accepted) {
      setFeedback("Ce geste n’a pas été confirmé. Relisez les conditions et votre dossier avant de réessayer.");
      return;
    }
    acceptedRevision.current = view.revision;
    setFeedback("");
    if (command.type === "start") focusNewOperation.current = true;
    if (command.type === "retire") { setRetiring(false); setRetirementAcknowledged(false); }
  }

  return <section className={styles.panel} aria-labelledby={`${uid}-title`} data-life-paths="v1">
    <header className={styles.header}>
      <div className={styles.headerIdentity}><span className={styles.insignia} aria-hidden="true"><i /><i /><i /></span>
        <div><p className={styles.eyebrow}>Chronique du clan · dossier de vie</p><h2 id={`${uid}-title`}>{view.identity.name}</h2><p className={styles.subtitle}>Chaque chasse laisse une trace. Chaque engagement ouvre une voie.</p></div>
      </div>
      <button type="button" className={styles.close} onClick={onClose}>Fermer <span aria-hidden="true">×</span></button>
    </header>

    <dl className={styles.identity}>
      <div><dt>Origine</dt><dd>{view.identity.origin}{view.identity.birthClan && <small className={styles.birthClan}>{view.identity.birthClan}</small>}</dd></div>
      <div><dt>Étape du parcours</dt><dd>{view.identity.lifeStage}</dd></div>
      <div><dt>Rang reconnu</dt><dd>{view.identity.rank}</dd></div>
      <div><dt>Statut</dt><dd>{view.identity.status}</dd></div>
    </dl>
    <div className={styles.roles}><span>Fonctions reconnues</span>{view.identity.roles.length ? view.identity.roles.map(role => <strong key={role}>{role}</strong>) : <strong>Chasseur sans fonction attribuée</strong>}</div>
    {view.lockedReason && <p className={styles.notice} role="alert">{view.lockedReason}</p>}
    {feedback && <p className={styles.notice} role="status" aria-live="polite">{feedback}</p>}

    {view.active && <div ref={operationContainer}><FieldOperation key={view.active.mission.id} active={view.active} blocked={blocked} onCommand={act} /></div>}
    {activeActivity === "mentorship" && apprenticePanel}
    {activeActivity === "predation" && badBloodPanel}

    <div className={styles.journey}>
      <nav className={styles.pathNav} aria-label="Voies de la vie du chasseur">
        <p className={styles.eyebrow}>Choisir une voie à examiner</p>
        {LIFE_PATHS_V1.map((item, index) => {
          const access = view.paths.find(candidate => candidate.id === item.id);
          return <button type="button" key={item.id} className={styles.pathButton} aria-pressed={definition.id === item.id} aria-controls={`${uid}-path-detail`}
            onClick={() => { setSelected(item.id); setFeedback(""); }} data-life-path={item.id}>
            <span className={styles.pathNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <span><strong>{item.label}</strong><small>{access?.active ? "Voie active" : access?.available ? "Conditions réunies" : "Conditions à réunir"}</small></span>
            <i aria-hidden="true">›</i>
          </button>;
        })}
        <p className={styles.pathNote}>Vos fonctions peuvent se cumuler. Votre origine, votre rang et votre statut gardent leur propre histoire.</p>
      </nav>

      <div className={styles.pathDetail} id={`${uid}-path-detail`}>
        <header className={styles.pathHeading}><div><p className={styles.eyebrow}>Voie de vie</p><h3>{definition.label}</h3></div><span className={styles.stateTag} data-state={path?.active ? "complete" : "field"}>{path?.active ? "Reconnue" : "À construire"}</span></header>
        <p className={styles.pathSummary}>{definition.summary}</p>
        {path && !path.available && path.reasons.length > 0 && <div className={styles.requirement}><strong>{definition.id === "bad-blood" ? "Pour les opérations de contre-chasse" : "Avant de vous engager"}</strong><ul>{path.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul></div>}
        <div className={styles.facets}>
          {([{ label: "Accéder à cette voie", items: definition.entry }, { label: "Droits et responsabilités", items: definition.rights },
            { label: "Ce qu’elle vous apporte", items: definition.advantages }, { label: "Ce qu’elle engage", items: definition.costs }]).map(facet => <section key={facet.label} className={styles.facet}>
            <h4>{facet.label}</h4><ul>{facet.items.map(item => <li key={item}>{item}</li>)}</ul>
          </section>)}
        </div>

        {definition.id === "mentor" && activeActivity !== "mentorship" && apprenticePanel}
        {definition.id === "bad-blood" && activeActivity !== "predation" && badBloodPanel}

        <section className={styles.missions} aria-labelledby={`${uid}-missions`}>
          <div className={styles.sectionHeading}><h4 id={`${uid}-missions`}>{definition.id === "mentor" ? "Missions des cadets de bord" : definition.id === "bad-blood" ? "Survivre aux contre-chasses" : "Missions de la voie"}</h4><span>Départ · terrain · retour</span></div>
          {missions.length ? missions.map(mission => {
            const access = view.missions.find(item => item.id === mission.id);
            const running = view.active?.mission.id === mission.id;
            return <article className={styles.mission} key={mission.id} data-life-mission={mission.id}>
              <div><p className={styles.missionStatus}>{access?.completed ? "Preuve consignée" : running ? view.active?.run.phase === "complete" ? "Compte rendu attendu" : "Opération en cours" : "Opération tactique"}</p><h5>{mission.title}</h5><p>{mission.brief}</p></div>
              {access?.completed ? <span className={styles.completed}>Accomplie <span aria-hidden="true">✓</span></span> : <button type="button" className={styles.primary} disabled={blocked || !access?.available || !!view.active}
                onClick={() => act({ type: "start", missionId: mission.id })}>{running ? view.active?.run.phase === "complete" ? "Retour à consigner" : "Sur le terrain" : "Préparer le départ"}</button>}
              {!access?.completed && access?.reasons.length ? <ul className={styles.missionReasons}>{access.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul> : null}
              {!access?.completed && view.active && !running && <p className={styles.missionReasons}>Revenez de l’opération en cours avant une nouvelle sortie.</p>}
            </article>;
          }) : <p className={styles.muted}>Consultez les engagements de cette voie auprès du clan.</p>}
        </section>

        {definition.id === "federation" && <section className={styles.federation} aria-labelledby={`${uid}-federation`}>
          <h4 id={`${uid}-federation`}>{view.federation.name || "Le serment des clans"}</h4>
          <p>{view.federation.members.length ? `Clans engagés : ${view.federation.members.join(" · ")}.` : "Aucun clan n’a encore engagé son nom à vos côtés."}</p>
          <p>Cohésion : <strong>{view.federation.cohesion}/100</strong> · {view.federation.mandate ? "Mandat reconnu" : view.federation.name ? "Mandat suspendu" : "Mandat à réunir"}</p>
          {!view.federation.name && <form className={styles.federationForm} onSubmit={event => { event.preventDefault(); act({ type: "federate", name: federationName.trim() }); }}>
            <label htmlFor={`${uid}-federation-name`}>Nom de la fédération</label>
            <div><input id={`${uid}-federation-name`} value={federationName} onChange={event => setFederationName(event.target.value)} maxLength={40} disabled={blocked} placeholder="Un nom porté par les clans" autoComplete="off" />
              <button type="submit" disabled={blocked || !path?.available || !!view.active || view.federation.members.length !== 3 || view.federation.cohesion < 40 || federationName.trim().length < 3}>Présenter le serment</button></div>
            <p className={styles.fieldHint}>La ratification demande trois accords, une cohésion d’au moins 40 et un nom d’au moins trois caractères. Revenez de toute opération avant le conseil.</p>
          </form>}
        </section>}
        <details className={styles.lore}><summary>Tradition et provenance de cette voie</summary><p>{definition.lore}</p></details>
      </div>
    </div>

    {view.memoryWarning && <p className={styles.notice} role="alert" data-life-memory-warning-v8>{view.memoryWarning}</p>}
    {view.apprentices.length > 0 && <section className={styles.apprentices} aria-labelledby={`${uid}-apprentices`} data-life-apprentices-v8>
      <div className={styles.sectionHeading}><h3 id={`${uid}-apprentices`}>Ceux que vous avez accompagnés</h3><span>{view.apprentices.length} lien{view.apprentices.length > 1 ? "s" : ""} de transmission</span></div>
      <div className={styles.apprenticeList}>{view.apprentices.map(apprentice => <article key={apprentice.id} data-life-apprentice-v8={apprentice.id} data-personal-rite-v8={apprentice.personalRite}><span className={styles.apprenticeMark} aria-hidden="true">◇</span><div><h4>{apprentice.name}</h4><p>{apprentice.stage} · confiance au dernier relevé : {apprentice.trust}/100</p>
        {apprentice.personalRite === "awaiting-ceremony" && <p>Rang conservé : Unblooded. La reconnaissance aux archives reste à accomplir.</p>}
        {apprentice.proof && <p data-life-apprentice-proof-v8>{apprentice.proof.mission} · retour personnel enregistré le {apprentice.proof.returnedAt.slice(0, 10)} · témoin : {apprentice.proof.witness}{apprentice.proof.ceremony ? ` · reconnaissance ${apprentice.proof.ceremony === "shared" ? "partagée" : "sobre"}` : ""}.</p>}
        {apprentice.availability && <p data-life-apprentice-availability-v8>{apprentice.availability}.</p>}
        {apprentice.priorCourse && <p>Cadet de bord : {apprentice.priorCourse.stage} · confiance conservée : {apprentice.priorCourse.trust}/100</p>}
      </div></article>)}</div>
    </section>}

    <nav className={styles.destinations} aria-label="Lieux et registres de la vie du clan">{DESTINATIONS.map(destination => <button type="button" key={destination.id} onClick={() => onNavigate(destination.id)}><strong>{destination.label} <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 10L10 2M3 2H10V9" fill="none" stroke="currentColor" strokeWidth="1.3" /></svg></strong><small>{destination.note}</small></button>)}</nav>

    {view.recent.length > 0 && <details className={styles.history}><summary>Dernières traces de votre vie</summary><ol>{view.recent.map((entry, index) => <li key={`${index}-${entry}`}>{entry}</li>)}</ol></details>}

    <section className={styles.legacy} aria-labelledby={`${uid}-legacy`}>
      <div><p className={styles.eyebrow}>Quand vient le temps de transmettre</p><h3 id={`${uid}-legacy`}>Laisser une trace</h3><p>Le mausolée garde la mémoire de vos chasses. Relisez votre testament avant de clore cette vie.</p></div>
      <div className={styles.actions}><button type="button" onClick={() => onNavigate("mausoleum")}>Consulter le mausolée</button><button type="button" className={styles.quiet} disabled={blocked || !view.retirement.allowed} onClick={() => { setRetiring(true); setRetirementAcknowledged(false); }}>Examiner la fin de vie</button></div>
      {!view.retirement.allowed && view.retirement.reason && <p className={styles.legacyReason}>{view.retirement.reason}</p>}
      {retiring && <div className={styles.retirement} role="group" aria-labelledby={`${uid}-retirement-title`}>
        <h4 id={`${uid}-retirement-title`}>Terminer cette vie de chasseur</h4><p>Ce choix clôt votre parcours actif. Vos actes et votre testament restent dans la mémoire de cette partie. Vous pourrez consulter cette chronique, sans poursuivre cette carrière.</p>
        <label><input type="checkbox" checked={retirementAcknowledged} onChange={event => setRetirementAcknowledged(event.target.checked)} disabled={blocked} /><span>J’ai relu mon testament et je choisis de terminer cette vie de chasseur.</span></label>
        <div className={styles.actions}><button type="button" className={styles.finalChoice} disabled={blocked || !view.retirement.allowed || !retirementAcknowledged} onClick={() => act({ type: "retire", acknowledge: true })}>Terminer cette vie de chasseur</button><button type="button" onClick={() => { setRetiring(false); setRetirementAcknowledged(false); }}>Poursuivre ma chasse</button></div>
      </div>}
    </section>
  </section>;
}
