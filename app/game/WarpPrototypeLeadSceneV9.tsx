"use client";

import { useId, useState, type KeyboardEvent } from "react";
import type { SaveGame } from "./types";
import { WarpWalker } from "./WarpCommonSceneR2";
import {
  actWarpPrototypeLeadV9, inspectWarpPrototypeLeadV9, warpPrototypeLeadAccessV9, warpPrototypeLeadViewV9,
  WARP_PROTOTYPE_LEAD_BACKGROUND_V9, WARP_PROTOTYPE_LEAD_CONCLUSIONS_V9,
  WARP_PROTOTYPE_LEAD_LIMIT_V9, WARP_PROTOTYPE_LEAD_POSTS_V9,
  type WarpPrototypeLeadCommandV9, type WarpPrototypeLeadContextV9,
} from "./systems/warpPrototypeLeadV9";
import shared from "./WarpCommonSceneR2.module.css";
import styles from "./WarpPrototypeLeadSceneV9.module.css";

export interface WarpPrototypeLeadSceneV9Props {
  record: unknown;
  identity: Pick<SaveGame, "appearance" | "loadout">;
  context: WarpPrototypeLeadContextV9;
  /** True only after the parent has confirmed the exact campaign write. */
  onCommand(command: WarpPrototypeLeadCommandV9): boolean;
}
type PendingLeadCommandV9 = { command: WarpPrototypeLeadCommandV9; ownerCreatedAt: string; hullInstanceId: string | null };
type LeadIntentV9 = WarpPrototypeLeadCommandV9 extends infer Command
  ? Command extends WarpPrototypeLeadCommandV9 ? Omit<Command, "expectedRevision"> : never : never;

/** The visible actor always reads its saved position. There is no optimistic
 * movement, independent clock or acknowledgement that invents an observation. */
export default function WarpPrototypeLeadSceneV9({ record: raw, identity, context, onCommand }: WarpPrototypeLeadSceneV9Props) {
  const titleId = useId(), descriptionId = useId();
  const [opened, setOpened] = useState(false);
  const [paused, setPaused] = useState(false);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<PendingLeadCommandV9 | null>(null);
  const inspection = inspectWarpPrototypeLeadV9(raw, context.ownerCreatedAt);
  const record = inspection.state, view = warpPrototypeLeadViewV9(record);
  const blocked = warpPrototypeLeadAccessV9(context, record);
  const protectedRecord = inspection.status === "future-version" || inspection.status === "invalid-save";
  const stalePending = !!pending && (pending.ownerCreatedAt !== context.ownerCreatedAt || pending.hullInstanceId !== context.hullInstanceId ||
    (record?.revision ?? 0) !== pending.command.expectedRevision &&
      !(record?.revision === pending.command.expectedRevision + 1 && JSON.stringify(record.lastCommand) === JSON.stringify(pending.command)));
  const stopped = !!blocked || paused || !!pending || protectedRecord;

  function commit(command: WarpPrototypeLeadCommandV9): boolean {
    if (pending && stalePending) { setNotice("Le relevé confirmé a changé. Reprends ce relevé avant une nouvelle action."); return false; }
    const evaluated = actWarpPrototypeLeadV9(raw, context, command);
    if (!evaluated.accepted) { setNotice(evaluated.message); return false; }
    if (!onCommand(command)) {
      setPending({ command, ownerCreatedAt: context.ownerCreatedAt, hullInstanceId: context.hullInstanceId });
      setNotice("Ce geste attend la confirmation de la sauvegarde. La position et les observations affichées restent celles du dernier relevé confirmé.");
      return false;
    }
    setPending(null); setNotice(evaluated.message);
    if (command.type === "start") { setOpened(true); setPaused(false); }
    if (command.type === "report") setOpened(false);
    return true;
  }
  function send(intent: LeadIntentV9) {
    if (stopped) return;
    commit({ ...intent, expectedRevision: record?.revision ?? 0 } as WarpPrototypeLeadCommandV9);
  }
  function walkKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget || stopped || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault(); send({ type: "walk", direction: event.key === "ArrowLeft" ? -1 : 1 });
    } else if (event.key.toLowerCase() === "e" && view.nextPost) {
      event.preventDefault(); send({ type: "observe", postId: view.nextPost.id });
    }
  }

  return <section className={styles.investigation} aria-labelledby={titleId}
    data-warp-prototype-v9={protectedRecord ? "protected" : view.status}
    data-warp-prototype-position={view.position}>
    <h3 id={titleId}>Le relevé du prototype</h3>
    <p>L’Observatoire conserve les traces d’un départ. Compare la console du signal, le registre du vaisseau et le relais de sortie, puis rapporte ce que tu as pu établir.</p>
    {protectedRecord ? <p role="alert">Ce relevé ne peut pas être relu avec cette campagne. Son contenu reste conservé ; reprends une archive compatible avant de poursuivre.</p> : <>
      {blocked && <p className={styles.notice} role="status">{blocked}</p>}
      {pending && <div className={styles.recovery} role="alert">
        <p>Enregistrement en attente. Le même geste peut être présenté de nouveau ; aucun autre déplacement n’est engagé pendant cette attente.</p>
        {stalePending ? <button type="button" data-warp-prototype-reconcile onClick={() => {
          setPending(null); setNotice("Le relevé confirmé est affiché. L’ancien ordre local n’est pas rejoué.");
        }}>Reprendre le relevé confirmé</button>
          : <button type="button" data-warp-prototype-retry onClick={() => commit(pending.command)}>Réessayer l’enregistrement</button>}
      </div>}
      {view.status === "absent" && <button type="button" disabled={stopped} data-warp-prototype-start
        onClick={() => send({ type: "start" })}>Entrer dans l’Observatoire</button>}
      {record?.status === "field" && !opened && <div className={shared.actions}>
        <p>{view.observations.length} observation(s) consignée(s). Ta position dans l’Observatoire est conservée.</p>
        <button type="button" disabled={!!blocked || !!pending} data-warp-prototype-resume
          onClick={() => { setOpened(true); setPaused(false); }}>Reprendre le relevé</button>
      </div>}
      {record?.status === "field" && opened && <>
        <div className={shared.actions}>
          <button type="button" data-warp-prototype-pause onClick={() => setPaused(value => !value)}>
            {paused ? "Reprendre la marche" : "Mettre le relevé en pause"}</button>
          <button type="button" data-warp-prototype-dossier onClick={() => setOpened(false)}>Revenir au dossier</button>
        </div>
        {paused && <p role="status">Relevé en pause. Les déplacements et les postes attendent la reprise.</p>}
        <p id={descriptionId}>Flèches gauche et droite sur la passerelle pour marcher ; E pour lire le poste indiqué. Les boutons permettent les mêmes gestes au toucher.</p>
        <div className={shared.walkway + " " + styles.walkway} style={{ backgroundImage: "url(" + WARP_PROTOTYPE_LEAD_BACKGROUND_V9 + ")" }}
          tabIndex={0} role="group" aria-label="Passerelle de l’Observatoire" aria-describedby={descriptionId}
          onKeyDown={walkKey} data-warp-prototype-walkway>
          <span className={styles.entry}>Table d’entrée</span>
          {WARP_PROTOTYPE_LEAD_POSTS_V9.map(post => <span className={shared.post + " " + styles.post} key={post.id}
            style={{ left: 6 + 88 * post.position / WARP_PROTOTYPE_LEAD_LIMIT_V9 + "%" }}
            data-near={Math.abs(view.position - post.position) <= 1}>{post.title}</span>)}
          <WarpWalker identity={identity} position={view.position} facing={view.facing} />
        </div>
        <div className={shared.actions}>
          <button type="button" disabled={stopped || view.position === 0} data-warp-prototype-walk="left"
            onClick={() => send({ type: "walk", direction: -1 })}>Marcher à gauche</button>
          <button type="button" disabled={stopped || view.position === WARP_PROTOTYPE_LEAD_LIMIT_V9} data-warp-prototype-walk="right"
            onClick={() => send({ type: "walk", direction: 1 })}>Marcher à droite</button>
          {view.nextPost && <button type="button" disabled={stopped || Math.abs(view.position - view.nextPost.position) > 1}
            data-warp-prototype-observe={view.nextPost.id}
            onClick={() => { if (view.nextPost) send({ type: "observe", postId: view.nextPost.id }); }}>
            Relever · {view.nextPost.title}</button>}
        </div>
        {view.nextPost && <p>Prochain relevé : {view.nextPost.title}.</p>}
        {view.observations.length === 3 && !view.canReport && <p>Les trois signatures ont été relevées. Reviens à la table d’entrée pour déposer ta conclusion.</p>}
        {view.canReport && <fieldset className={styles.conclusions} disabled={stopped}>
          <legend>Que permettent d’établir les trois relevés ?</legend>
          {WARP_PROTOTYPE_LEAD_CONCLUSIONS_V9.map(choice => <button key={choice.id} type="button"
            data-warp-prototype-report={choice.id}
            onClick={() => send({ type: "report", conclusion: choice.id })}>{choice.label}</button>)}
        </fieldset>}
      </>}
      {view.observations.length > 0 && <div className={styles.dossier} data-warp-prototype-observations>
        <h4>Observations consignées</h4>
        <ol>{view.observations.map(post => <li key={post.id}><strong>{post.title}</strong> — {post.reading}</li>)}</ol>
      </div>}
      {view.conclusion && <div className={styles.dossier} data-warp-prototype-conclusion>
        <h4>Piste enregistrée</h4><p>{view.conclusion}</p>
        <p>La suite devra retrouver le prototype et établir les responsabilités de son départ.</p>
      </div>}
      {notice && <p className={styles.notice} role="status" aria-live="polite">{notice}</p>}
    </>}
    <details className={styles.provenance}>
      <summary>À propos de cette piste</summary>
      <p>Les postes, la signature OR-7 et leurs relevés sont créés pour La Longue Chasse. L’enquête ouvre le dossier du prototype volé décrit dans la campagne. Les biographies NECA inspirent les personnages de l’arc ; elles ne décrivent pas cette investigation.</p>
    </details>
  </section>;
}
