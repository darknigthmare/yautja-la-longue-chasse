"use client";
import { useState } from 'react';
import type { SaveGame } from './types';
import HomeworldOpenWorldV225, { type OpenWorldExitV225 } from './HomeworldOpenWorldV225';
import type { MobilityWriter } from './systems/mobility/controller';
import type { MobilityCommand } from './systems/mobility/ledger';
import type { OpenTravelSegmentV227 } from './systems/homeworldOpenWorldV225';
import { CANOPY_TRAINING_V262, canopyTrainingAcknowledgedV262, createCanopyTrainingStateV262, reviewCanopyTrainingV262,
  type CanopyTrainingSummaryV262 } from './systems/mobility/canopyTrainingV262';
import styles from './MobilityGarage.module.css';

/** Local lesson until the player explicitly submits the recorded commands to
 * the existing campaign writer. No campaign checkpoint or discovery is saved. */
export default function CanopyFlightSchoolV262({ save, suspended, onCommand, onClose }: {
  save: SaveGame; suspended: boolean; onCommand: MobilityWriter; onClose: (message: string) => void;
}) {
  const [departure] = useState(() => ({ ownerCreatedAt: save.createdAt, revision: save.mobilityV1?.revision ?? 0 }));
  const [attempt, setAttempt] = useState(0);
  const [initial, setInitial] = useState(createCanopyTrainingStateV262);
  const [report, setReport] = useState<{ segments: OpenTravelSegmentV227[]; summary: CanopyTrainingSummaryV262 | null; reason: string } | null>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<MobilityCommand | null>(null);
  const changed = save.createdAt !== departure.ownerCreatedAt || (save.mobilityV1?.revision ?? 0) !== departure.revision;
  const finish = (exit: OpenWorldExitV225) => {
    const segments = exit.segments.map(segment => [...segment] as OpenTravelSegmentV227);
    const review = reviewCanopyTrainingV262(segments);
    setReport({ segments, summary: review.summary, reason: review.reason });
    return { status: 'accepted' as const };
  };
  const confirm = () => {
    if (suspended || changed || !report?.summary) return;
    const command: MobilityCommand = pending ?? { type: 'claim-canopy-v262',
      ownerCreatedAt: departure.ownerCreatedAt, expectedRevision: departure.revision,
      courseId: CANOPY_TRAINING_V262.courseId, expectedCost: CANOPY_TRAINING_V262.marks,
      segments: report.segments.map(segment => [...segment] as OpenTravelSegmentV227) };
    setPending(command);
    try {
      const result = onCommand(command);
      if (!result.accepted) { setMessage(result.message); return; }
      if (!canopyTrainingAcknowledgedV262(result, command)) {
        setMessage('La remise n’est pas confirmée par le registre. Le relevé reste disponible ; actualise le comptoir avant toute autre commande.');
        return;
      }
      onClose(result.message);
    } catch { setMessage('Écriture indisponible : la commande et son relevé sont conservés pour réessayer.'); }
  };
  return <section className={styles.notice} aria-label="Apprentissage du Canopy" data-canopy-school-v262={report ? 'debrief' : 'flight'}>
    <h3>Apprendre les courants de la Jungle des Piliers</h3>
    <p>Planeur d’apprentissage confié au bord des hautes terrasses. Coût de la leçon et de la remise : <strong>0 marque</strong>.</p>
    <p>Utilise « Prendre le vent », traverse un courant pendant au moins deux secondes puis atterris doucement et immobilise-toi.
      La direction, l’inclinaison et le frein utilisent les commandes affichées. Termine la leçon en moins de trois minutes.
      Les interactions E/F, le portage et les sorties vers une autre région ne font pas partie de cette épreuve.</p>
    <p>Le retour présente ton relevé. La remise d’un seul Canopy demande ensuite une confirmation au comptoir ; son usure et sa réserve sont conservées.</p>
    {changed && <p role="alert">Le propriétaire ou le registre a changé pendant la leçon. Reviens au comptoir pour repartir depuis son état actuel.</p>}
    {!initial ? <p role="alert">Le bord d’apprentissage n’est pas disponible dans ce terrain. Aucun planeur n’est accordé.</p>
      : report ? <section data-canopy-school-result-v262={report.summary ? 'ready' : 'incomplete'}>
        <p>{report.reason}</p>
        {report.summary && <>
          <p>Vol : {(report.summary.flightTicks / 60).toFixed(1)} s · courant : {(report.summary.currentTicks / 60).toFixed(1)} s ·
            atterrissage(s) : {report.summary.landings} · état du planeur : {report.summary.condition.toFixed(1)} % · réserve : {report.summary.energy.toFixed(1)} %.</p>
          <button type="button" disabled={suspended || changed} onClick={confirm}>Confirmer l’apprentissage et recevoir le Canopy · 0 marque</button>
        </>}
        <button type="button" disabled={suspended || changed || !!pending} onClick={() => {
          setInitial(createCanopyTrainingStateV262()); setAttempt(value => value + 1); setReport(null); setMessage('');
        }}>Recommencer la leçon</button>
      </section> : <HomeworldOpenWorldV225 key={attempt} modelId={CANOPY_TRAINING_V262.modelId} initialState={initial} canopyTrainingV262
        companions={[]} expeditions={{}} energy={100} condition={100} suspended={suspended || changed}
        playerVisualV246={{ appearance: save.appearance, armorId: save.loadout.armorId, weaponIds: save.loadout.weaponIds,
          gearIds: save.loadout.gearIds, gauntletVariantId: save.gauntletV134?.equippedId }}
        onEnterRegion={() => ({ status: 'gate-refused', message: 'La leçon reste sur le terrain d’entraînement. Utilise le retour pour présenter ton vol.' })}
        onExit={finish} />}
    <p role="status">{message}</p>
    <button type="button" disabled={suspended} onClick={() => onClose('Leçon quittée. Aucune nouvelle remise de Canopy n’a été confirmée.')}>Quitter la leçon</button>
  </section>;
}
