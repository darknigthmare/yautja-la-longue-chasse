"use client";

import { useId } from 'react';
import { expeditionMember } from './systems/planetInsertion';
import type { ApprenticeTrialFieldGuidanceV7 } from './systems/apprenticeTrialGuidanceV7';
import styles from './ApprenticeTrialFieldHudV7.module.css';

/** Read-only presentation of the native field diagnostic. The live frame must
 * not announce every meter, strike or health change to a screen reader. */
export default function ApprenticeTrialFieldHudV7({ guidance }: { guidance: ApprenticeTrialFieldGuidanceV7 }) {
  const uid = useId(), { readout, witness } = guidance;
  const progress = Math.min(100, Math.max(0, Math.floor(readout.value / readout.target * 100)));
  const progressLabel = readout.unit === 's'
    ? `${Math.floor(readout.value * 10) / 10} / ${readout.target} s`
    : `${progress} %`;
  const toneLabel = { progress: 'En cours', ready: 'Retour à préparer', retry: 'Épreuve à reprendre', blocked: 'Geste interrompu' }[guidance.tone];
  const witnessSummary = { watching: 'proie en vue', 'out-of-sight': 'proie hors de vue', downed: 'à stabiliser',
    unavailable: 'retour impossible', recorded: 'coup décisif observé', unconfirmed: 'vue à confirmer' }[witness.state];
  return <section className={styles.hud} aria-label="Épreuve personnelle de l’apprenti"
    aria-describedby={`${uid}-guidance`} data-apprentice-trial-hud-v5
    data-apprentice-guidance-v7={guidance.code} data-apprentice-guidance-tone-v7={guidance.tone}>
    <header className={styles.header}>
      <div className={styles.identity}>
        <p className={styles.eyebrow}>Épreuve personnelle · {expeditionMember(readout.id)?.name ?? 'Apprenti'}</p>
        <strong className={styles.title}>{readout.title}</strong>
      </div>
      <span className={styles.badge}>{toneLabel}</span>
    </header>
    <div className={styles.guidance} id={`${uid}-guidance`}>
      <strong data-apprentice-guidance-title-v7>{guidance.title}</strong>
      <p className={styles.detail} data-apprentice-care-v7={guidance.care === guidance.detail ? '' : undefined}>{guidance.detail}</p>
    </div>
    <div className={styles.progressRow}>
      <label htmlFor={`${uid}-progress`}>Geste personnel</label>
      <span className={styles.measure}>{progressLabel}</span>
      <progress id={`${uid}-progress`} className={styles.progress} aria-label="Geste personnel accompli"
        aria-valuetext={progressLabel} value={readout.value} max={readout.target} />
    </div>
    <dl className={styles.facts}>
      <div data-apprentice-witness-v7={witness.state}>
        <dt>Témoin</dt>
        <dd>{guidance.detail === witness.label ? `${witness.name} · ${witnessSummary}` : witness.label}</dd>
      </div>
      {guidance.damage && <div data-apprentice-damage-v7={guidance.damage.possible ? 'possible' : 'insufficient'}>
        <dt>Actes personnels</dt>
        <dd>{readout.strikes} frappe{readout.strikes === 1 ? '' : 's'} · {readout.damageShare} % des dégâts de cette proie</dd>
      </div>}
    </dl>
    {guidance.combat && <p className={styles.combat} data-apprentice-combat-v7>{guidance.combat}</p>}
    {guidance.care && guidance.care !== guidance.detail && <p className={styles.care} data-apprentice-care-v7>{guidance.care}</p>}
  </section>;
}
