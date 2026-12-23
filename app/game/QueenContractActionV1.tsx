"use client";

import { Suspense, lazy, useRef, useState } from "react";
import styles from "./QueenDescentActionV1.module.css";
import type { QueenDescentActionHunterV1 } from "./QueenDescentActionHandoffV1";
import { controlActionShortcut } from "./controlBindingLabels";
import { controlBindingsForContext } from "./systems/controlBindings";
import { QUEEN_CONTRACT_TEXT_V1, createQueenContractV1, queenContractBriefV1, queenContractReportV1, queenContractSeedV1,
  type QueenContractReportV1 } from "./systems/queenContractV1";
import { queenHuntContractV163, type QueenHuntActiveContractV163 } from "./systems/queenHuntV163";
import type { MissionResult } from "./types";

const HuntCanvas = lazy(() => import("./HuntCanvas"));

export interface QueenContractSettleV1 { settled: boolean; message: string }

/**
 * One hive contract, played: plan → hunt → receipt. The result is handed to `onSettle` as soon
 * as the hunt ends; if the save refuses it, the receipt keeps it and offers to try again.
 */
export default function QueenContractActionV1({ seedKey, contract, hunter, onSettle, onClose }: {
  /** Campaign identity (save creation date). */
  seedKey: string;
  contract: QueenHuntActiveContractV163;
  hunter: QueenDescentActionHunterV1;
  onSettle(report: QueenContractReportV1): QueenContractSettleV1;
  onClose(): void;
}) {
  const text = QUEEN_CONTRACT_TEXT_V1, definition = queenHuntContractV163(contract.contractId)!;
  const brief = queenContractBriefV1(definition.size);
  // Frozen at mount: the hunt runtime needs the same objects for its whole life.
  const [hive] = useState(() => createQueenContractV1(definition.size, queenContractSeedV1(seedKey, contract)));
  const [playing, setPlaying] = useState(false);
  const [end, setEnd] = useState<{ report: QueenContractReportV1; receipt: QueenContractSettleV1 } | null>(null);
  const reported = useRef(false);
  const finish = (result: MissionResult) => {
    if (reported.current) return;
    reported.current = true;
    const report = queenContractReportV1(contract, result);
    setEnd({ report, receipt: onSettle(report) });
  };
  const controls = controlBindingsForContext("hunt", hunter.controlBindings).filter((entry) => text.controlActionIds.includes(entry.actionId));
  const phase = end ? "receipt" : playing ? "hunt" : "plan";
  return <div style={{ position: "fixed", inset: 0, zIndex: 2147483000, overflow: "auto", background: "#050b0a" }}>
    <section className={styles.shell} data-queen-contract-v1={phase} data-level-id={hive.level.id} data-outcome={end?.report.outcome}>
      {phase === "hunt" ? <div className={styles.field}>
        <Suspense fallback={<p className={styles.loading} role="status">La ruche s’ouvre…</p>}>
          <HuntCanvas mission={hive.mission} customLevel={hive.level} encounterRun={hive.encounterRun} {...hunter}
            reducedGore={hunter.reducedGore ?? false} screenShake={hunter.screenShake ?? true}
            highContrastVision={hunter.highContrastVision ?? false} onFinish={finish} onAbort={finish} />
        </Suspense>
      </div> : <div className={styles.plate}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>{definition.label} · {text.location}</p>
          <h2 className={styles.title}>{end ? text.outcomes[end.report.outcome] : hive.mission.subtitle}</h2>
        </header>
        <p className={styles.lead} role={end ? "status" : undefined}>{end ? end.receipt.message : text.briefing}</p>
        {hive.errors.length > 0 && <p className={styles.note} role="alert">Le plan de la ruche est illisible. Le contrat reste ouvert.</p>}
        {!end && <div className={styles.columns}>
          <section><h3>Dans la ruche</h3><p>{brief.content}</p></section>
          <section><h3>Récompense</h3><p>{definition.rewardHonorProposed} d’honneur, {brief.rewards.join(", ").toLowerCase()}</p></section>
          <section><h3>Gestes</h3><dl className={styles.controls}>
            {controls.map((entry) => <div key={entry.actionId}><dt>{entry.label}</dt><dd>{controlActionShortcut(entry.actionId, hunter.controlBindings)}</dd></div>)}
          </dl></section>
        </div>}
        <div className={styles.actions}>
          {end && !end.receipt.settled
            ? <button type="button" className={styles.primary} data-queen-contract-retry
              onClick={() => setEnd({ report: end.report, receipt: onSettle(end.report) })}>Enregistrer à nouveau</button> : null}
          <button type="button" className={end?.receipt.settled ? styles.primary : styles.secondary} data-queen-contract-close onClick={onClose}>Revenir au pont</button>
          {!end && <button type="button" className={styles.primary} data-queen-contract-start disabled={hive.errors.length > 0}
            onClick={() => setPlaying(true)}>Entrer dans la ruche</button>}
        </div>
      </div>}
    </section>
  </div>;
}
