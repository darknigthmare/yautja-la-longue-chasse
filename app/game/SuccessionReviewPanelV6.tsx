"use client";

import { useId, useState } from 'react';
import type { SuccessionReadoutV6 } from './systems/successionV6';
import styles from './SuccessionReviewPanelV6.module.css';

export interface SuccessionReviewPanelV6Props {
  readout: SuccessionReadoutV6; sourceSlotId: number; targetSlotId: number;
  heirName: string; originLabel: string; bodyLabel?: string; hardcore?: boolean;
  busy?: boolean; message?: string | null;
  onConfirm: () => void; onCancel: () => void;
}
const dateLabel = (iso: string) => new Date(iso).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'medium', timeStyle: 'short' });

/** This view asks for a decision. Its readout is not evidence that the slot
 * stayed unchanged: the actual campaign service checks that at confirmation. */
export default function SuccessionReviewPanelV6({ readout, sourceSlotId, targetSlotId, heirName, originLabel,
  bodyLabel, hardcore = false, busy = false, message, onConfirm, onCancel }: SuccessionReviewPanelV6Props) {
  const uid = useId(), [acceptedSnapshot, setAcceptedSnapshot] = useState<string | null>(null);
  const snapshot = JSON.stringify({ readout, sourceSlotId, targetSlotId, heirName, originLabel, bodyLabel, hardcore });
  const accepted = acceptedSnapshot === snapshot, testament = readout.testament;
  return <section className={styles.panel} aria-labelledby={`${uid}-title`} data-succession-review-v6
    data-succession-status={readout.status} data-source-slot={sourceSlotId} data-target-slot={targetSlotId}>
    <header className={styles.header}>
      <p className={styles.eyebrow}>Archives des lignées · transmission</p>
      <h2 id={`${uid}-title`}>Une nouvelle vie après {readout.hunterName}</h2>
      <p>{readout.closure?.label ?? readout.reason}</p>
    </header>
    {!readout.allowed && <p className={styles.notice} role="alert">{readout.reason}</p>}
    <div className={styles.columns}>
      <section className={styles.card} aria-labelledby={`${uid}-source`}>
        <p className={styles.eyebrow}>Partie {sourceSlotId} · chronique conservée</p>
        <h3 id={`${uid}-source`}>{readout.hunterName}</h3>
        <dl><div><dt>Rang reconnu</dt><dd>{readout.rank}</dd></div>
          <div><dt>Origine</dt><dd>{readout.origin}</dd></div>
          {readout.birthClan && <div><dt>Foyer d’enfance</dt><dd>{readout.birthClan}</dd></div>}
          {readout.closure && <div><dt>Clôture confirmée</dt><dd>{dateLabel(readout.closure.at)}</dd></div>}
        </dl>
        {readout.historicalRoles.length > 0 && <p>Fonctions conservées dans sa mémoire : {readout.historicalRoles.join(', ')}.</p>}
      </section>
      <section className={styles.card} aria-labelledby={`${uid}-heir`}>
        <p className={styles.eyebrow}>Partie {targetSlotId} · nouvelle chronique</p>
        <h3 id={`${uid}-heir`}>{heirName.trim() || 'Chasseur sans nom'}</h3>
        <dl><div><dt>Départ</dt><dd>Naissance et enfance dans son propre foyer</dd></div>
          <div><dt>Origine choisie</dt><dd>{originLabel}</dd></div>
          {bodyLabel && <div><dt>Corps choisi</dt><dd>{bodyLabel}</dd></div>}
          <div><dt>Mode</dt><dd>{hardcore ? 'Hardcore · mort définitive' : 'Campagne normale'}</dd></div>
        </dl>
        <p>Son rang et ses premières reconnaissances se construisent au cours de cette nouvelle vie.</p>
      </section>
    </div>
    {testament && <section className={styles.legacy} aria-labelledby={`${uid}-legacy`}>
      <h3 id={`${uid}-legacy`}>Le legs qui sera reçu</h3>
      <ul><li><strong>{readout.maskLabel}</strong>{testament.maskId ? ' · conservé au mausolée de la lignée.' : ' dans ce testament.'}</li>
        <li><strong>{readout.weaponLabel}</strong>{testament.weaponId ? ' · disponible aux Archives des Lignées ; son port attend le rang requis.' : ' dans ce testament.'}</li>
        <li>Le nom et la légende de {testament.legend.hunterName.trim() || readout.hunterName}.</li>
        <li><strong>{readout.bonusHonor} d’honneur de départ</strong> {readout.bonusHonor ? ' · bonus d’héritage existant, appliqué une seule fois.' : ' · un banni tombé dans la dernière traque ne laisse que sa légende.'}</li>
      </ul>
      <p className={styles.detail}>État au scellement du {dateLabel(testament.sealedAt)} : {testament.legend.missionsCompleted} chasse(s), {testament.legend.trophyCount} trophée(s), {testament.legend.honor} d’honneur. Ce relevé demeure celui du testament.</p>
    </section>}
    {readout.apprentices.length > 0 && <details className={styles.memory} data-succession-apprentices>
      <summary>Les {readout.apprentices.length} apprentissage(s) conservés dans sa chronique</summary>
      <ul>{readout.apprentices.map(pupil => <li key={pupil.id} data-memory-apprentice={pupil.id} data-memory-rite={pupil.personalRite}>
        <strong>{pupil.name}</strong><p>{pupil.stage}{pupil.availability ? ` · ${pupil.availability}` : ''}.</p>
        {pupil.proof && <p className={styles.detail}>{pupil.proof.mission} · retour du {dateLabel(pupil.proof.returnedAt)} · témoin : {pupil.proof.witness}{pupil.proof.ceremony ? ` · reconnaissance ${pupil.proof.ceremony === 'shared' ? 'partagée' : 'sobre'}` : ''}.</p>}
      </li>)}</ul>
    </details>}
    {readout.memoryWarning && <p className={styles.notice}>{readout.memoryWarning}</p>}
    <p className={styles.detail}>Les compagnons, leurs accords, les trophées et les fonctions acquises restent dans la chronique de {readout.hunterName}. La transmission est un usage des clans de La Longue Chasse.</p>
    <label className={styles.acceptance} htmlFor={`${uid}-confirm`}>
      <input id={`${uid}-confirm`} type="checkbox" checked={accepted} disabled={busy || !readout.allowed}
        data-succession-accept onChange={event => setAcceptedSnapshot(event.target.checked ? snapshot : null)} />
      <span>Je choisis ce legs pour cette nouvelle vie. Je conserve la partie {sourceSlotId} et je crée le descendant dans la partie {targetSlotId}.</span>
    </label>
    <div className={styles.actions}>
      <button type="button" className={styles.primary} disabled={busy || !readout.allowed || !accepted}
        data-succession-confirm onClick={() => { if (!busy && readout.allowed && accepted) onConfirm(); }}>Créer le descendant et commencer son enfance</button>
      <button type="button" className={styles.cancel} disabled={busy} data-succession-cancel onClick={onCancel}>Revenir aux choix</button>
    </div>
    {message && <p className={styles.notice} role="status" data-succession-message>{message}</p>}
  </section>;
}
