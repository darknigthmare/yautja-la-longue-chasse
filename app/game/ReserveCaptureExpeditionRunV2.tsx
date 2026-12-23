"use client";

import { useState, type ComponentProps } from "react";
import HuntCanvas from "./HuntCanvas";
import type { SaveGame, HunterAppearance } from "./types";
import { wornTrophyHuntV1 } from "./systems/wornTrophyHuntV1";
import { shipReceiptV161 } from "./systems/shipReceiptV161";
import { mimicryCapturedGoalsV276 } from "./systems/mimicryCapturedGoalsV276";
import { reserveCaptureExpeditionSceneV2, type ReserveCaptureExpeditionSessionV2 } from "./systems/reserveCaptureExpeditionV2";
import type { HuntCaptureResultV2 } from "./systems/huntCaptureV2";
import { reserveCaptureBiomaskEntryIssueV3 } from './systems/biomaskReserveEntryV3';
import { previewReserveCaptureBiomaskReconciliationV4, type ReserveCaptureBiomaskReconcileCommandV4 } from './systems/biomaskReserveReconciliationV4';

type CanvasProps = ComponentProps<typeof HuntCanvas>;
export interface ReserveCaptureExpeditionRunPropsV2 {
  save: SaveGame;
  appearance: HunterAppearance;
  session: ReserveCaptureExpeditionSessionV2;
  externallyPaused: boolean;
  onCheckpoint: NonNullable<CanvasProps["onPersistHunt"]>;
  onSuspend: NonNullable<CanvasProps["onSuspendHunt"]>;
  onFinish(result: HuntCaptureResultV2): void;
  onResumeFailure(): void;
  onUnavailableReturn?(runId: string): void;
  onReconcileBiomaskV4?(command: ReserveCaptureBiomaskReconcileCommandV4): boolean;
  onPersistMimicryProgramV276?: CanvasProps["onPersistMimicryProgramV276"];
  createYautjaVocalAudio?: CanvasProps["createYautjaVocalAudio"];
  onSound?: CanvasProps["onSound"];
  onMusicContext?: CanvasProps["onMusicContext"];
}

/** HuntCanvas owns the living scene. A new persisted checkpoint must never
 * change its boot snapshot, mission object or loadout and rerun its setup
 * effect. A real unmount/reload remounts this wrapper with that saved snapshot. */
export default function ReserveCaptureExpeditionRunV2(props: ReserveCaptureExpeditionRunPropsV2) {
  const [entry] = useState(() => ({ save: props.save, appearance: props.session.biomaskV3?.appearance ?? props.appearance, session: props.session,
    biomaskIssue: reserveCaptureBiomaskEntryIssueV3(props.save, props.session, props.appearance),
    reconciliation: previewReserveCaptureBiomaskReconciliationV4(props.save, props.appearance),
    scene: reserveCaptureExpeditionSceneV2(props.session.config), shipId: shipReceiptV161(props.save).receipt?.shipId,
    mimicryCompletedV275: mimicryCapturedGoalsV276(null, props.save.earthV171, props.save.createdAt),
    insertionPlan: { version: 1, method: "ship", team: "solo" } as const }));
  if (entry.biomaskIssue) return <section role="alert" data-biomask-entry-conflict-v3>
    <h3>Reprise du biomask</h3><p>{entry.biomaskIssue}</p>
    {entry.reconciliation.available && props.onReconcileBiomaskV4 ? <div data-biomask-reconciliation-v4>
      <p>{entry.reconciliation.sourceObserved ? `Intégrité de l’archive : ${entry.reconciliation.sourceCondition} %.` : 'Cette ancienne reprise n’avait pas enregistré l’intégrité du masque.'} Registre de la pièce : {entry.reconciliation.registryCondition} %.</p>
      <p>La reprise conservera {entry.reconciliation.condition} % d’intégrité et une copie de l’archive d’origine.</p>
      {entry.reconciliation.location === 'ground' && <p>Le masque restera au sol à son emplacement enregistré. Il faudra le récupérer sur place.</p>}
      {entry.reconciliation.forcedRemoval && <p>Ce masque est hors service. Son retrait commencera à la reprise de la scène.</p>}
      <button type="button" className="alien-button" disabled={props.externallyPaused}
        onClick={() => { if (entry.reconciliation.available) props.onReconcileBiomaskV4?.(entry.reconciliation.command); }}>
        Confirmer la reprise à {entry.reconciliation.condition} %
      </button>
    </div> : <p>{entry.reconciliation.available ? 'La résolution de cette reprise attend son propriétaire.' : entry.reconciliation.message} Tu peux conserver ou exporter l’archive depuis le menu.</p>}
    {props.onUnavailableReturn && <button type="button" onClick={() => props.onUnavailableReturn?.(entry.session.config.sourceRunId)}>Retour au menu sans modifier l’archive</button>}
  </section>;
  if (!entry.scene || !entry.shipId) return <p role="alert">L’expédition attend sa scène et son reçu de vaisseau. Son point de reprise reste conservé.</p>;
  return <HuntCanvas mission={entry.scene.mission} customLevel={entry.scene.level} reserveCaptureV2={entry.session.config}
    biomaskFlightV2={entry.session.biomaskV3?.flight ?? undefined}
    encounterRun={entry.session.config.sourceBatch} insertionRunId={entry.session.config.sourceRunId} insertionShipId={entry.shipId}
    insertionPlan={entry.insertionPlan} explorationProgress={entry.save.exploration}
    mimicryCompletedV275={entry.mimicryCompletedV275} mimicryProfileV276={entry.save.mimicryProfileV276}
    onPersistMimicryProgramV276={props.onPersistMimicryProgramV276}
    loadout={entry.session.loadout} inventory={entry.save.inventory} appearance={entry.appearance}
    heavyWearV146={entry.save.customizationV146?.heavyWear} wornTrophiesV1={wornTrophyHuntV1(entry.save)}
    playerRecoverySpeedV1={entry.session.recoveryV2.moveSpeedMultiplier}
    playerInjuryModeV1={entry.session.recoveryV2.mode}
    playerTraumaEnabledV1
    difficulty={entry.save.settings.difficultyId} controlBindings={entry.save.settings.controlBindings} huntAccessibility={entry.save.settings.huntAccessibility}
    reducedGore={entry.save.settings.reducedGore} screenShake={entry.save.settings.screenShake} highContrastVision={entry.save.settings.highContrastVision}
    firstHuntGuideEnabled={false} resumeSnapshot={entry.session.snapshot} resumeRetryCheckpoint={null}
    externallyPaused={props.externallyPaused} onPersistHunt={props.onCheckpoint} onSuspendHunt={props.onSuspend}
    onFinish={props.onFinish} onAbort={props.onFinish} onResumeFailure={props.onResumeFailure}
    createYautjaVocalAudio={props.createYautjaVocalAudio} onSound={props.onSound} onMusicContext={props.onMusicContext} />;
}
