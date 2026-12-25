"use client";

import { Suspense, lazy, useState } from "react";
import type { QueenContractSettleV1 } from "./QueenContractActionV1";
import { queenContractBriefV1, type QueenContractReportV1 } from "./systems/queenContractV1";
import {
  QUEEN_HUNT_CONTRACTS_V163, QUEEN_HUNT_RANK_NOTE_V163, queenHuntContractV163,
  type QueenHuntAccessV163, type QueenHuntActiveContractV163, type QueenHuntStateV163,
} from "./systems/queenHuntV163";
import QueenDescentScene, { type QueenDescentInPersonV1 } from "./QueenDescentScene";
import type { QueenDescentAction } from "./systems/queenDescent";

// Lazy: the hive pulls the whole hunt runtime.
const QueenContractActionV1 = lazy(() => import("./QueenContractActionV1"));

export interface QueenHuntPanelV163Props {
  access: QueenHuntAccessV163;
  state: QueenHuntStateV163 | null;
  /** Why the hunter cannot leave for the active contract (no room for its rewards), or null. */
  departureRefusal: string | null;
  busy: boolean;
  onTake(contractId: string): void;
  onAbandon(): void;
  /** Writes the result of a played hive once. */
  onSettle(report: QueenContractReportV1): QueenContractSettleV1;
  onDescent(action: QueenDescentAction, revision: number): void;
  /** Hunter and campaign identity for the hives played on foot; absent, only the button Descent is offered. */
  descentInPerson?: QueenDescentInPersonV1;
  onClose(): void;
}

const OUTCOME_LABELS = { reussi: "réussi", echoue: "échoué", replie: "repli" } as const;
const FIRST_QUEEN_LABELS = { non_resolu: "non résolu", reussi: "réussi", echoue: "échoué", replie: "repli" } as const;

export default function QueenHuntPanelV163({ access, state, departureRefusal, busy, onTake, onAbandon, onSettle, onDescent, descentInPerson, onClose }: QueenHuntPanelV163Props) {
  const active = state?.activeContract ? queenHuntContractV163(state.activeContract.contractId) : null;
  const results = state?.results ?? [];
  // Frozen at departure: the register closes the contract while its receipt is still on screen.
  const [playing, setPlaying] = useState<QueenHuntActiveContractV163 | null>(null);
  return (
    <section className="screen panel-screen" aria-labelledby="queen-hunt-title" data-queen-hunt-v163>
      <div className="screen-safe">
        <p className="eyebrow">Mode Queen Hunt · contrats de ruche</p>
        <h1 id="queen-hunt-title">Queen Hunt</h1>
        <p>{QUEEN_HUNT_RANK_NOTE_V163}</p>
        {!access.allowed && (
          <div role="status" data-queen-hunt-locked>
            <h2>Accès aux contrats fermé</h2>
            <ul>{access.missing.map(item => <li key={item}>{item}</li>)}</ul>
          </div>
        )}
        <h2>Contrats de ruche</h2>
        <ul data-queen-hunt-contracts>
          {QUEEN_HUNT_CONTRACTS_V163.map(contract => (
            <li key={contract.id} data-queen-hunt-size={contract.size}>
              <h3>{contract.label}</h3>
              <p>{queenContractBriefV1(contract.size).content} Environ {contract.durationMinutes} min.</p>
              <p>Récompense : {contract.rewardHonorProposed} d’honneur, {queenContractBriefV1(contract.size).rewards.join(", ").toLowerCase()}.</p>
              <button type="button" className="ghost-button" disabled={busy || !access.allowed || !!state?.activeContract || !!state?.descent?.run}
                onClick={() => onTake(contract.id)}>Prendre ce contrat</button>
            </li>
          ))}
        </ul>
        <p>Tue la reine, prends son crâne et ressors vivant. Un repli ou une mort referme le contrat sans récompense.</p>
        {active && state?.activeContract && (
          <div data-queen-hunt-active>
            <h2>Contrat en cours : {active.label}</h2>
            {departureRefusal && <p role="status">{departureRefusal}</p>}
            <button type="button" className="primary-button" data-queen-contract-launch disabled={busy || !descentInPerson || !!departureRefusal}
              onClick={() => setPlaying(state.activeContract)}>Partir pour la ruche</button>
            {" "}
            <button type="button" className="ghost-button" disabled={busy} onClick={onAbandon}>Rendre le contrat</button>
          </div>
        )}
        {playing && descentInPerson && (
          <Suspense fallback={<p role="status">La ruche s’ouvre…</p>}>
            <QueenContractActionV1 seedKey={descentInPerson.seedKey} contract={playing} hunter={descentInPerson.hunter}
              onSettle={onSettle} onClose={() => setPlaying(null)} />
          </Suspense>
        )}
        {active && <p>Règle ou rends le contrat avant d’entrer dans la Descente.</p>}
        <QueenDescentScene state={state?.descent} locked={!access.allowed || !!active} busy={busy} onAction={onDescent} inPerson={descentInPerson} />
        <h2>Première reine (jalon commun)</h2>
        <p data-first-queen-resolved={state?.firstQueenResolved.value ?? "non_resolu"}>
          firstQueenResolved : {FIRST_QUEEN_LABELS[state?.firstQueenResolved.value ?? "non_resolu"]}. Seule la reine active de XP-Z12
          (Xeno Prime · Le Berceau enfoui) écrit ce jalon ; le vestige XP-Z09 et les contrats de ruche ne l’écrivent jamais.
        </p>
        <h2>Registre des contrats</h2>
        {results.length === 0 ? <p>Aucun contrat réglé.</p> : (
          <ol data-queen-hunt-results>
            {results.slice(-10).reverse().map(r => (
              <li key={r.eventId}>{queenHuntContractV163(r.contractId)?.label} · {OUTCOME_LABELS[r.outcome]} · score {r.score}
                {r.queenSlain ? " · reine tuée" : ""}</li>
            ))}
          </ol>
        )}
        <button type="button" className="ghost-button" onClick={onClose}>Retour au pont</button>
      </div>
    </section>
  );
}
