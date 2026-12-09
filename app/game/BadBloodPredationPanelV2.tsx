"use client";
import { useState, type KeyboardEvent, type ReactNode } from "react";
import type { SaveGame } from "./types";
import { getBadBloodPredationViewV2, predationFieldStepV2, type BadBloodPredationCommandV2, type PredationActionV2 } from "./systems/badBloodPredationV2";
import styles from "./BadBloodPredationPanelV2.module.css";

export interface BadBloodPredationPanelV2Props {
  save: SaveGame;
  onCommand: (command: BadBloodPredationCommandV2) => { ok: boolean; message: string };
  disabled?: boolean;
  /** Native hunts are hosted by the campaign owner and keep their own durable return. */
  nativePanel?: ReactNode;
}
const actionLabels: Record<PredationActionV2, string> = { up: "Avancer", down: "Reculer", left: "Gauche", right: "Droite", observe: "Identifier le chasseur", attack: "Déclencher l’agression", strike: "Frapper", guard: "Parer", jam: "Déployer un leurre", wait: "Observer le rythme", extract: "Rejoindre la sortie", withdraw: "Rompre le contact" };
const keys: Record<string, PredationActionV2> = { ArrowUp: "up", z: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", q: "left", a: "left", ArrowRight: "right", d: "right", e: "observe", f: "strike", g: "guard", " ": "wait", x: "extract" };
export default function BadBloodPredationPanelV2({ save, onCommand, disabled = false, nativePanel }: BadBloodPredationPanelV2Props) {
  const view = getBadBloodPredationViewV2(save), active = view.active;
  const [message, setMessage] = useState("");
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const [confirmAttack, setConfirmAttack] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const send = (command: BadBloodPredationCommandV2) => {
    if (disabled) return;
    let response: { ok: boolean; message: string };
    try { response = onCommand(command); }
    catch { response = { ok: false, message: "L’enregistrement n’a pas été confirmé. Le dernier état conservé reste affiché." }; }
    setMessage(response.message);
    if (response.ok) { setPendingTarget(null); setConfirmAttack(false); setConfirmWithdraw(false); }
  };
  const field = (action: PredationActionV2) => send({ type: "field", action, expectedRevision: view.revision });
  const possible = (action: PredationActionV2) => !!active && !!predationFieldStepV2(active.target, active.run, action, active.encounter.heatAtStart);
  const keyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (disabled || event.altKey || event.ctrlKey || event.metaKey || event.repeat || !active || active.run.phase !== "field" || confirmAttack || confirmWithdraw) return;
    const action = keys[event.key] ?? keys[event.key.toLowerCase()];
    if (!action) return; event.preventDefault(); if (possible(action)) field(action);
  };
  const pending = view.targets.find(target => target.id === pendingTarget);
  return <section className={styles.panel} aria-labelledby="predation-heading" data-predation-panel="v2" data-predation-disabled={disabled}>
    <header className={styles.header}><div><p className={styles.eyebrow}>La voie sans code</p><h2 id="predation-heading">Chasser les siens</h2><p>{view.label}</p></div><div className={styles.counts}><span>{view.attacks} agression{view.attacks > 1 ? "s" : ""}</span><span>{view.kills} mort{view.kills > 1 ? "s" : ""}</span><span>{active?.run.cells ?? view.cells} circuit{(active?.run.cells ?? view.cells) > 1 ? "s" : ""}</span></div></header>
    <p>Un Bad Blood peut choisir de tuer d’autres Yautja sans respecter leurs prises ni leurs engagements. Ces quatre rencontres opposent ton chasseur à des adultes qui ne l’ont ni défié ni attaqué. Un duel reconnu, la défense ou un mandat restent des situations distinctes.</p>
    <p id="predation-status" className={styles.status} role="status" aria-live="polite">{disabled ? "Commandes temporairement suspendues. La dernière position enregistrée reste affichée." : message || view.lockedReason || active?.run.log || "Choisis une approche. Tu peux toujours repartir avant le premier coup."}</p>
    {!active && <>
      {view.startReason && <p className={styles.note}>{view.startReason}</p>}
      <div className={styles.roster}>{view.targets.map(target => <article key={target.id} className={styles.target} data-outcome={target.outcome}>
        <p className={styles.eyebrow}>{target.clan}</p><h3>{target.name}</h3><p className={styles.role}>{target.role}</p><h4>{target.place}</h4><p>{target.brief}</p>
        <p className={styles.note}>Le biomasque de ce chasseur relie l’agression à ton identité et la transmet à son relais.</p>
        {target.reason && <p>{target.reason}</p>}
        <button type="button" disabled={disabled || !target.available} onClick={() => setPendingTarget(target.id)}>Examiner cette approche</button>
      </article>)}</div>
      {pending && <section className={styles.confirm} role="group" aria-labelledby="predation-approach-confirm"><h3 id="predation-approach-confirm">Approcher {pending.name}</h3><p>Entrer dans le secteur ne t’attribue aucune faute. Le premier coup sera un choix séparé, puis ses conséquences seront conservées même si tu te retires.</p><div className={styles.actions}><button type="button" disabled={disabled} onClick={() => send({ type: "start", targetId: pending.id, acknowledge: true, expectedRevision: view.revision })}>Entrer dans le secteur</button><button type="button" disabled={disabled} onClick={() => setPendingTarget(null)}>Rester ici</button></div></section>}
    </>}
    {active && <section className={styles.encounter} aria-label={`Approche de ${active.target.name}`}>
      <div className={styles.fieldHeading}><div><h3>{active.target.place}</h3><p>{active.target.name} · {active.target.clan}</p></div><p>{active.run.attacked ? active.run.killed ? "Chasseur mort · dossier transmis" : "Agression en cours · dossier transmis" : "Chasseur neutre · aucune agression"}</p></div>
      <dl className={styles.metrics}><div><dt>Appuis disponibles</dt><dd>{active.run.health} / 8</dd></div><div><dt>Résistance adverse</dt><dd>{active.run.targetHealth} / {active.target.health}</dd></div><div><dt>Tour</dt><dd>{active.run.turn} / 120</dd></div><div><dt>Traque Enforcer</dt><dd>{active.encounter.heatAtStart + 1} / 5</dd></div></dl>
      <div className={styles.mapWrap}><svg role="application" aria-label="Terrain de prédation. Flèches ou ZQSD pour se déplacer, E identifier, F frapper, G parer, espace observer, X sortir." aria-describedby="predation-status" aria-disabled={disabled} tabIndex={disabled ? -1 : 0} viewBox="0 0 640 480" onKeyDown={keyDown} data-predation-field="true" data-predation-turn={active.run.turn} data-predation-phase={active.run.phase}>
        <defs><pattern id="predation-grid" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#151f20" stroke="#344244" strokeWidth="1" /></pattern></defs>
        <rect width="640" height="480" rx="8" fill="url(#predation-grid)" />
        {active.target.walls.map(p => <g key={`w${p.x},${p.y}`}><rect x={p.x * 80 + 7} y={p.y * 80 + 7} width="66" height="66" rx="9" fill="#505958" stroke="#747e77" /><path d={`M${p.x * 80 + 14} ${p.y * 80 + 22} l25 8 20 -13 M${p.x * 80 + 40} ${p.y * 80 + 30} l-8 35`} stroke="#293235" strokeWidth="4" /></g>)}
        {active.target.cover.map(p => <g key={`c${p.x},${p.y}`}><rect x={p.x * 80 + 9} y={p.y * 80 + 9} width="62" height="62" rx="24" fill="#304b3d" stroke="#69856a" strokeDasharray="5 5" /><text x={p.x * 80 + 40} y={p.y * 80 + 45} textAnchor="middle" fill="#d1e4c4" fontSize="12">ABRI</text></g>)}
        <rect x="8" y="408" width="64" height="64" rx="5" fill="#153d36" stroke="#6ecca5" strokeWidth="3" /><text x="40" y="447" textAnchor="middle" fill="#bcebd6" fontSize="12">SORTIE</text>
        <g transform={`translate(${active.run.target.x * 80 + 40} ${active.run.target.y * 80 + 40})`} aria-label={active.run.killed ? "Chasseur mort" : active.target.name}>
          <circle r="24" fill={active.run.killed ? "#333b3d" : active.run.attacked ? "#843c35" : "#6e6553"} stroke={active.run.killed ? "#949b93" : active.target.accent} strokeWidth="3" />
          <path d="M-14 -12 L14 -12 11 8 0 18 -11 8 Z M-9 -4 L-3 -1 M3 -1 L9 -4" fill="none" stroke="#eee3cd" strokeWidth="3" />
          {active.run.killed && <path d="M-16 -16 L16 16 M16 -16 L-16 16" stroke="#bbb" strokeWidth="4" />}
        </g>
        <g transform={`translate(${active.run.x * 80 + 40} ${active.run.y * 80 + 40})`}><circle r="22" fill="#244f4b" stroke="#b6f0cb" strokeWidth="3" /><path d="M0 -15 L13 10 H-13Z" fill="#b6f0cb" /><text y="37" textAnchor="middle" fill="#ddf5e1" fontSize="12">TOI</text></g>
      </svg></div>
      <p className={styles.note}>Les abris absorbent les balayages des Enforcers. La garde au moment de la riposte ouvre une frappe plus forte. Les appuis sont les marges de cette rencontre, pas une blessure anatomique.</p>
      {active.run.attacked && !active.run.killed && <p className={styles.telegraph}>{active.run.opening ? "Ouverture dans sa garde : frappe maintenant." : (active.run.turn + 1) % 3 === 0 ? "Riposte annoncée au prochain temps : pare ou déplace-toi." : "Il se replace ; lis sa prochaine riposte."}</p>}
      {active.run.phase === "field" ? <>
        <div className={styles.movement} aria-label="Déplacements"><button type="button" aria-label={actionLabels.up} disabled={disabled || !possible("up")} onClick={() => field("up")}>↑</button><div>{(["left", "down", "right"] as const).map(action => <button key={action} type="button" aria-label={actionLabels[action]} disabled={disabled || !possible(action)} onClick={() => field(action)}>{action === "left" ? "←" : action === "right" ? "→" : "↓"}</button>)}</div></div>
        <div className={styles.actions}>{(["observe", "strike", "guard", "jam", "wait", "extract"] as const).map(action => <button key={action} type="button" disabled={disabled || !possible(action)} onClick={() => field(action)}>{actionLabels[action]}{action === "jam" ? ` · ${active.run.cells}` : ""}</button>)}</div>
        {!active.run.attacked && <button className={styles.danger} type="button" disabled={disabled || !possible("attack")} onClick={() => setConfirmAttack(true)}>Choisir d’attaquer ce Yautja</button>}
        <button type="button" disabled={disabled} onClick={() => setConfirmWithdraw(true)}>Quitter l’approche sans butin</button>
      </> : <div className={styles.actions}><button type="button" disabled={disabled} onClick={() => send({ type: "settle", expectedRevision: view.revision })}>{active.run.phase === "complete" ? "Enregistrer le retour · 2 circuits" : "Clore la rencontre sans butin"}</button></div>}
      {confirmAttack && <section className={styles.confirm} role="group" aria-labelledby="predation-attack-confirm"><h3 id="predation-attack-confirm">Attaquer hors code</h3><p>{active.target.name} ne t’a pas défié. Le premier coup coûte jusqu’à 120 d’honneur, crée une preuve transmise et te fait déclarer Bad Blood par le clan. Sa mort coûtera jusqu’à 380 supplémentaires. Ton mandat, ton mentorat officiel et tes charges de clan seront suspendus. Une retraite n’effacera pas l’acte.</p><div className={styles.actions}><button className={styles.danger} type="button" disabled={disabled || !possible("attack")} onClick={() => field("attack")}>Attaquer délibérément</button><button type="button" disabled={disabled} onClick={() => setConfirmAttack(false)}>Replier les lames</button></div></section>}
      {confirmWithdraw && <section className={styles.confirm} role="group" aria-labelledby="predation-withdraw-confirm"><h3 id="predation-withdraw-confirm">Rompre le contact</h3><p>Aucun butin ne sera récupéré. {active.run.attacked ? "Le dossier reste transmis. Une cible encore vivante part sous protection et ne redevient pas disponible." : "Tu n’as pas attaqué ce chasseur : aucun crime ne sera créé."}</p><div className={styles.actions}><button type="button" disabled={disabled} onClick={() => send({ type: "withdraw", expectedRevision: view.revision })}>Confirmer le repli</button><button type="button" disabled={disabled} onClick={() => setConfirmWithdraw(false)}>Rester dans l’approche</button></div></section>}
    </section>}
    {nativePanel}
    <details className={styles.rules}><summary>Droits, conséquences et ressources clandestines</summary><ul>{view.consequences.map(line => <li key={line}>{line}</li>)}</ul><p>Ces rencontres et leurs barèmes appartiennent à La Longue Chasse. L’appellation Bad Blood ne désigne pas une race et n’impose pas à tous les renégats le même comportement.</p></details>
  </section>;
}
