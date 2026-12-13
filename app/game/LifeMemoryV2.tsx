"use client";

import { useId } from 'react';
import type { SaveGame } from './types';
import { successionReadoutV6 } from './systems/successionV6';
import { getBadBloodPredationViewV2 } from './systems/badBloodPredationV2';
import { getBadBloodNativeViewV3 } from './systems/badBloodNativeV3';
import styles from './LifePathsPanelV1.module.css';

/** Read-only memory shared by retirement, Hardcore death and the sacrifice.
 * It neither advances an apprentice nor transfers a living person as loot. */
export default function LifeMemoryV2({ save }: { save: SaveGame }) {
  const uid = useId(), life = successionReadoutV6(save), predation = getBadBloodPredationViewV2(save);
  const nativePredation = getBadBloodNativeViewV3(save);
  const mentorshipNotice = life.memoryWarning;
  if (!life.birthClan && !life.apprentices.length && !predation.state && !predation.lockedReason && !mentorshipNotice && !nativePredation.state && !nativePredation.lockedReason) return null;
  return <section className={styles.archiveSection} aria-labelledby={`${uid}-title`} data-life-memory-v2>
    <h3 id={`${uid}-title`}>Liens et actes conservés</h3>
    {life.birthClan && <p><strong>Foyer d’enfance :</strong> {life.birthClan}</p>}
    {mentorshipNotice && <p role="alert">{mentorshipNotice}</p>}
    {life.apprentices.length > 0 && <>
      <p>Les accords et les enseignements demeurent associés à ce chasseur.</p>
      <ul className={styles.archiveOperations} data-life-memory-apprentices>{life.apprentices.map(pupil => <li key={pupil.id} data-memory-rite-v6={pupil.personalRite}>
        <strong>{pupil.name}</strong><p>{pupil.stage} · confiance au dernier relevé : {pupil.trust}/100.</p>
        {pupil.proof && <p>{pupil.proof.mission} · retour personnel enregistré le {pupil.proof.returnedAt.slice(0, 10)} · témoin : {pupil.proof.witness}{pupil.proof.ceremony ? ` · reconnaissance ${pupil.proof.ceremony === 'shared' ? 'partagée' : 'sobre'}` : ''}.</p>}
        {pupil.availability && <p>{pupil.availability}.</p>}
        {pupil.priorCourse && <p>Parcours du cadet de bord conservé : {pupil.priorCourse.stage} · confiance : {pupil.priorCourse.trust}/100.</p>}
      </li>)}</ul>
    </>}
    {predation.lockedReason ? <p role="alert">{predation.lockedReason}</p> : predation.state && <div data-life-memory-predation>
      <p><strong>{predation.label}</strong> · {predation.attacks} agression(s) délibérée(s), {predation.kills} mort(s) établie(s).</p>
      <ul>{predation.targets.filter(target => target.outcome !== 'unmet').map(target => <li key={target.id}>
        {target.name} · {target.clan} · {target.outcome === 'killed' ? 'mort consignée' : 'retiré sous protection'}.
      </li>)}</ul>
      <p>Les faits transmis aux clans et leurs conséquences restent dans le dossier du chasseur.</p>
    </div>}
    {nativePredation.lockedReason ? <p role="alert">{nativePredation.lockedReason}</p> : nativePredation.state && <div data-life-memory-native-predation-v3>
      <p><strong>Rencontres dans les passages de Yautja Prime</strong> · {nativePredation.assaults} agression(s) délibérée(s), {nativePredation.murders} mort(s) établie(s).</p>
      <ul>{nativePredation.targets.filter(target => target.outcome !== 'unmet').map(target => <li key={target.id}>
        {target.name} · {target.clan} · {target.outcome === 'killed' ? 'mort consignée' : target.outcome === 'active' ? 'agression enregistrée, sortie encore ouverte' : target.outcome === 'unharmed' ? 'personne non agressée avant la mort du chasseur' : 'survivant retiré sous protection'}.
      </li>)}</ul>
      <p>{nativePredation.state.peacefulReturns} retour(s) constaté(s) sans agression. Les cibles et les prises d’autres chasseurs ne sont pas transmises comme héritage.</p>
    </div>}
  </section>;
}
