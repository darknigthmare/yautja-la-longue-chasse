"use client";

import type { ReserveHuntIntakeViewV1 } from "./systems/reserveHuntIntakeV1";
import styles from "./ReserveHuntIntakePanelV1.module.css";

export type ReserveHuntIntakeReadoutV1 = ReserveHuntIntakeViewV1;
export type ReserveHuntCommandResponseV1 = { ok: boolean; message: string; retryable?: boolean };

/** A pending capture is shown from the canonical readout. Rendering this card
 * never converts an older captive count or consumes the source receipt. */
export default function ReserveHuntIntakePanelV1({ intake, blocked = false, onAdmit }: {
  intake?: ReserveHuntIntakeReadoutV1;
  blocked?: boolean;
  onAdmit: (captureId: string, sourceRevision: number) => void;
}) {
  if (!intake || !intake.pending && !intake.issue) return null;
  const pendingCaptures = intake.pendingCaptures ?? (intake.pending ? [intake.pending] : []);
  return <section className={styles.panel} aria-label="Admission d’une capture en stase" data-reserve-intake-v1>
    {intake.issue && <p className={styles.warning} role="alert">{intake.issue}</p>}
    {pendingCaptures.map(pending => <article key={pending.captureId} className={styles.capture} data-reserve-intake-capture={pending.captureId}>
      {pending.art.nativeFrame ? <svg className={styles.portrait} viewBox={pending.art.nativeFrame.rect.join(' ')} role="img" aria-label={pending.name}>
        <image href={pending.art.src} width={pending.art.nativeFrame.sourceWidth} height={pending.art.nativeFrame.sourceHeight} />
      </svg> : pending.art.kind === 'sheet' ? <svg className={styles.portrait} viewBox={`${((pending.art.frame ?? 0) % (pending.art.columns ?? 1)) * 256} ${Math.floor((pending.art.frame ?? 0) / (pending.art.columns ?? 1)) * 256} 256 256`} role="img" aria-label={pending.name}>
        <image href={pending.art.src} width={(pending.art.columns ?? 1) * 256} height={(pending.art.rows ?? 1) * 256} preserveAspectRatio="none" />
      </svg> : <svg className={styles.portrait} viewBox="0 0 256 160" role="img" aria-label={pending.name}>
        <image href={pending.art.src} width="256" height="160" preserveAspectRatio="xMidYMid meet" />
      </svg>}
      <div className={styles.details}>
        <p className={styles.eyebrow}>{pending.containment === 'intact' ? 'UNITÉ INTACTE À BORD' : 'PRISE VIVANTE À BORD'}</p>
        <h4>{pending.name}</h4>
        <p className={styles.origin}>Capture au filet · {pending.origin}</p>
        <p>{pending.description}</p>
        <p className={styles.note}>Cette prise reste à bord tant que son admission n’est pas confirmée. Elle pourra ensuite être choisie pour une chasse Réserve.</p>
        {pending.reason && <p className={styles.warning} role="status">{pending.reason}</p>}
        <button type="button" disabled={blocked || !pending.available || Boolean(intake.issue)}
          data-reserve-intake-admit={pending.captureId}
          onClick={() => onAdmit(pending.captureId, pending.sourceRevision)}>
          {pending.available ? "Admettre en stase" : "Admission en attente"}
        </button>
      </div>
    </article>)}
  </section>;
}
