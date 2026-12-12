"use client";
import { useEffect, useRef, useState } from "react";
import type { SaveGame } from "./types";
import { MISSION_BY_ID } from "./data";
import { applyTribunalActionToSaveV147 } from "./save";
import { CHRONICLE_RANK_LABELS } from "./systems/clanChronicle";
import {
  GRAVITY_LABELS_V147, INFRACTIONS_V147, JUDGE_LABELS_V147, REPARATION_TRIAL_RULE_V147, TRACE_KIND_LABELS_V147,
  accusationCaseV147, baseGravityV147, callableWitnesses, defenseTraces, tribunalStatusV147, tribunalExileDeclarationV147,
  deliberateV147, judgeForJurisdictionV147, type TribunalJudgeV147, type InfractionRecordV147, type TribunalActionV147, type TribunalOutcomeV147,
} from "./systems/honorTribunalV147";
import { relayDocketV147, relayOriginalsV147, type TribunalRelayV147 } from "./systems/tribunalRelayV147";
import { tribunalOriginLabelV147, tribunalReceiptOriginV147 } from "./systems/tribunalEvidenceV147";
import { reparationReturnReadyV147 } from "./systems/tribunalReparationHuntV147";
import { getHunterSocialStandingV1 } from "./systems/hunterSocialStandingV1";
import { YautjaTermV67 } from "./YautjaTranslationV67";
import justiceStyles from "./JusticePanel.module.css";
import styles from "./HonorTribunalPanelV147.module.css";

export type TribunalUpdateV147 = Pick<SaveGame, "profile" | "justice" | "tribunalV147">;
export interface HonorTribunalPanelV147Props {
  save: SaveGame;
  /** Must persist the three fields in one transaction and return true only once stored. */
  onCommit: (update: TribunalUpdateV147) => boolean;
  onNotify?: (message: string) => void;
}

const OUTCOME_LABELS: Record<TribunalOutcomeV147, string> = {
  acquitted: "Acte non établi", blame: "Blâme", judgment: "Jugement : réparation et gel du rang", exile: "Exil du clan",
};
const STEP_LABELS = { accusation: "1 · L'accusation", defense: "2 · Tes preuves", witnesses: "3 · Tes témoins", deliberation: "4 · Le verdict" } as const;
const SHOWS_LABELS = { act: "établit l'acte", constraint: "montre une contrainte", contrary: "contredit l'accusation" } as const;
const kindLabel = (kind: string) => INFRACTIONS_V147.find(d => d.id === kind)?.label ?? kind;

const dateLabel = (iso: string) => new Date(iso).toISOString().slice(0, 19).replace("T", " · ") + " UTC";
const authorities = ["clan-elder", "adjudicator"] as const;

function RelayDossier({ record, relay, canAct, perform }: {
  record: InfractionRecordV147; relay?: TribunalRelayV147; canAct: boolean;
  perform: (action: TribunalActionV147) => void;
}) {
  const competent = judgeForJurisdictionV147(record.jurisdiction);
  const [judge, setJudge] = useState<TribunalJudgeV147>(competent);
  const [confirm, setConfirm] = useState<number | null>(null);
  const { receipts, destroyed, revision } = relayDocketV147(relay, record.id, judge);
  const originals = relayOriginalsV147(record);
  const active = canAct && !destroyed;
  const summons = judge === competent && receipts.find(receipt => receipt.trace.shows === "act");
  if (!originals.length) return canAct ? <p>{!record.source
    ? "Origine non établie. Comparution sur place uniquement."
    : "Aucun relevé du masque à transmettre. Le témoin reste disponible sur place."}</p> : null;

  return <details className={styles.relay} data-tribunal-relay={record.id}>
    <summary>Relais du dossier · {destroyed ? "détruit" : "intact"}</summary>
    <p>Registre local · {dateLabel(record.recordedAt)}. Chaque remise porte sur une seule pièce. Elle ne convoque aucun témoin et ne décide pas du verdict.</p>
    <div role="group" aria-label="Autorité destinataire" className={styles.recipients}>
      {authorities.map(id => <button key={id} type="button" aria-pressed={judge === id}
        onClick={() => { setJudge(id); setConfirm(null); }}>{JUDGE_LABELS_V147[id]}</button>)}
    </div>
    <div className={styles.receipts} data-receipts-for={judge}>
      <strong>{judge === competent ? "Juge compétent" : "Consultation seule"} · {receipts.length} accusé(s)</strong>
      {!receipts.length && <p>Aucune pièce reçue par cette autorité.</p>}
      {receipts.map(r => <p key={r.number}>
        <strong>Accusé n° {r.number}</strong> · {dateLabel(r.at)}<br />
        {tribunalReceiptOriginV147(r.source)} · constat du {dateLabel(r.recordedAt)}<br />
        {r.trace.label} · {SHOWS_LABELS[r.trace.shows]}.
      </p>)}
      {canAct && summons && <button type="button" onClick={() => perform({
        type: "open-received-trial", infractionId: record.id, receipt: summons.number,
      })}>Comparaître sur accusé</button>}
    </div>
    {destroyed && <p>Relais détruit le {dateLabel(destroyed.at)}. Aucun nouvel envoi possible. Les originaux et les accusés subsistent.</p>}
    {active && <div>
      <strong>Pièces locales à transmettre</strong>
      {originals.map(trace => <div key={trace.id} className={styles.remit}>
        <span>{trace.label} · {SHOWS_LABELS[trace.shows]}</span>
        {receipts.some(r => r.trace.id === trace.id) ? <em>Déjà reçue</em>
          : <button type="button" onClick={() => { setConfirm(null); perform({
            type: "transmit-trace", infractionId: record.id, traceId: trace.id, judge, revision,
          }); }}>Transmettre</button>}
      </div>)}
      {confirm === null ? <button type="button" onClick={() => setConfirm(revision)}>Détruire le relais</button>
        : <div className={styles.recipients}>
          <p>Cette destruction est définitive pour les deux destinataires de ce dossier. Seuls les envois déjà confirmés leur resteront acquis.</p>
          <button type="button" onClick={() => setConfirm(null)}>Annuler</button>
          <button type="button" onClick={() => { setConfirm(null); perform({
            type: "destroy-relay", infractionId: record.id, revision: confirm,
          }); }}>Confirmer la destruction</button>
        </div>}
    </div>}
  </details>;
}

/** Played trial (bible : « Tribunal et sanctions »). Shown with the justice dossier. */
export default function HonorTribunalPanelV147({ save, onCommit, onNotify }: HonorTribunalPanelV147Props) {
  const current = useRef(save);
  const [message, setMessage] = useState("");
  useEffect(() => { current.current = save; }, [save]);
  const tribunal = save.tribunalV147 ?? null;
  const status = tribunalStatusV147(tribunal);
  const standing = getHunterSocialStandingV1(save);
  const trial = tribunal?.trial ?? null;
  const infraction = trial ? tribunal!.infractions.find(i => i.id === trial.infractionId) ?? null : null;
  const pending = tribunal?.infractions.filter(i => !i.verdictId) ?? [];
  const reparationHunt = tribunal?.reparation?.hunt;
  const reparationMission = reparationHunt ? MISSION_BY_ID[reparationHunt.missionId] : null;
  const reparationReady = reparationReturnReadyV147(tribunal, save.createdAt, save.missionProgress, save.updatedAt);

  const perform = (action: TribunalActionV147) => {
    const { update, result } = applyTribunalActionToSaveV147(current.current, action);
    if (result.ok && result.changed) {
      let stored = false;
      try { stored = onCommit(update); } catch { /* Nothing is announced before durable acknowledgement. */ }
      if (!stored) {
        setMessage(action.type === "transmit-trace" || action.type === "destroy-relay"
          ? "Écriture refusée. Le relais et les accusés restent inchangés."
          : "Enregistrement non confirmé : le procès reste à l'étape précédente.");
        return;
      }
      current.current = { ...current.current, ...update };
    }
    setMessage(result.message); onNotify?.(result.message);
  };

  const renderRelay = (record?: InfractionRecordV147) => record && <RelayDossier
    key={record.id} record={record} relay={tribunal?.relay} perform={perform}
    canAct={!trial && !record.verdictId && !status.definitiveExile} />;

  const renderCase = (i: InfractionRecordV147) => <article key={i.id}>
    <h4>{kindLabel(i.kind)}</h4>
    <p>{JUDGE_LABELS_V147[i.jurisdiction === "inter-clan" ? "adjudicator" : "clan-elder"]} juge cette affaire {i.jurisdiction === "inter-clan" ? "entre clans" : "interne"}. Barème : {GRAVITY_LABELS_V147[baseGravityV147(tribunal!, i)]}.</p>
    <p>{tribunalOriginLabelV147(i)}</p>
    <p>{i.witnesses.length} témoin(s) et {i.traces.length} trace(s) enregistrés.</p>
    {renderRelay(i)}
    <button type="button" disabled={status.definitiveExile} onClick={() => perform({ type: "open-trial", infractionId: i.id })}>Comparaître</button>
  </article>;

  const balance = tribunal && trial?.step === "deliberation" ? deliberateV147(tribunal, trial) : null;

  return <section className={`${justiceStyles.group} ${styles.tribunal}`} aria-labelledby="tribunal-v147-heading" data-tribunal-v147={status.label}>
    <p className={justiceStyles.eyebrow}>CODE D&apos;HONNEUR · TRIBUNAL DU CLAN</p>
    <h3 id="tribunal-v147-heading">Tribunal et sanctions</h3>
    <dl className={justiceStyles.metrics}>
      <div><dt>Statut</dt><dd>{status.label}</dd></div>
      <div><dt>Honneur · <YautjaTermV67 term="yin-tekai" /></dt><dd>{save.profile.honor}</dd></div>
      <div><dt>Rang</dt><dd>{CHRONICLE_RANK_LABELS[save.profile.rankId]}{status.frozen ? " · gelé" : ""}</dd></div>
      <div><dt>Seconde chance</dt><dd>{tribunal?.secondChanceUsed ? "Déjà donnée" : "Disponible"}</dd></div>
    </dl>
    <details className={styles.history}><summary>Droits et charges auprès du clan</summary>
      <p>{standing.clanOfficeAllowed ? "Tu peux présenter une candidature à une charge du clan. Le rang, les épreuves et le mandat propre à cette charge restent nécessaires."
        : "Les nouvelles charges officielles sont suspendues. Les rangs, trophées et actes déjà reconnus restent dans ta chronique."}</p>
      {standing.reasons.length > 0 && <ul>{standing.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>}
      <p>L’exil volontaire ne crée aucun crime. Une prothèse réparatrice, une défaite ou une apparence particulière ne déclarent pas un Bad Blood.</p>
    </details>
    <p role="status" aria-live="polite" className={justiceStyles.message}>{message || (pending.length
      ? "Les relevés conservés restent à présenter. Chaque affaire est jugée sur les pièces et les témoins entendus au procès ; aucun verdict n'est prononcé avant ta comparution."
      : tribunal?.verdicts.length ? "Toutes les affaires enregistrées ont été jugées. Leurs pièces et leurs verdicts restent au dossier."
      : "Aucune infraction enregistrée. Le tribunal ne juge que des actes établis, avec leurs témoins et leurs traces.")}</p>

    {!trial && pending.length > 0 && <div className={justiceStyles.cards}>
      {pending.slice(0, 4).map(renderCase)}
      {pending.length > 4 && <details className={styles.history}>
        <summary>Autres affaires en attente ({pending.length - 4})</summary>
        {pending.slice(4).map(renderCase)}
      </details>}
    </div>}

    {trial && infraction && <>
      {trial.summonsReceipt && <p>Comparution sur accusé n° {trial.summonsReceipt} · {JUDGE_LABELS_V147[trial.judge]}</p>}
      {renderRelay(infraction)}
    </>}
    {trial && infraction && status.trialAdjourned && <section className={justiceStyles.confirm} aria-labelledby="tribunal-v147-adjourned">
      <h4 id="tribunal-v147-adjourned">Audience ajournée · {kindLabel(infraction.kind)}</h4>
      <p>{JUDGE_LABELS_V147[trial.judge]} reprendra à l’étape « {STEP_LABELS[trial.step]} ». Les pièces et les témoignages déjà entendus restent conservés. Aucun verdict n’a été prononcé dans cette affaire.</p>
      <button type="button" onClick={() => perform({ type: "resume-trial" })}>Reprendre l&apos;audience</button>
    </section>}

    {trial && infraction && !status.trialAdjourned && <section className={justiceStyles.confirm} aria-labelledby="tribunal-v147-trial">
      <h4 id="tribunal-v147-trial">Procès · {kindLabel(infraction.kind)}</h4>
      <p>{tribunalOriginLabelV147(infraction)}</p>
      <p>{JUDGE_LABELS_V147[trial.judge]} préside. Barème : {GRAVITY_LABELS_V147[baseGravityV147(tribunal!, infraction)]}.</p>
      <ol className={styles.steps}>{(Object.keys(STEP_LABELS) as (keyof typeof STEP_LABELS)[]).map(step =>
        <li key={step} aria-current={trial.step === step ? "step" : undefined}>{STEP_LABELS[step]}</li>)}</ol>

      {trial.step === "accusation" && <div className={justiceStyles.actions}>
        <button type="button" onClick={() => perform({ type: "hear-accusation" })}>Entendre l&apos;accusation</button>
      </div>}

      {trial.step !== "accusation" && <div className={styles.columns}>
        <div><h4>Pièces de l&apos;accusation</h4><ul>
          {accusationCaseV147(infraction).traces.map(t => <li key={t.id}>{TRACE_KIND_LABELS_V147[t.kind]} · {t.label}
            {t.copyOf && <em> · copie de « {infraction.traces.find(item => item.id === t.copyOf)?.label} »</em>}</li>)}
          {accusationCaseV147(infraction).witnesses.map(w => <li key={w.id}>Témoin à charge · {w.name}</li>)}
          {!accusationCaseV147(infraction).traces.length && !accusationCaseV147(infraction).witnesses.length && <li>Aucune pièce présentée.</li>}
        </ul></div>
        <div><h4>Ta défense</h4><ul>
          {defenseTraces(infraction).map(t => <li key={t.id}>{TRACE_KIND_LABELS_V147[t.kind]} · {t.label}
            {t.refutes && <em> · vise uniquement « {infraction.traces.find(item => item.id === t.refutes)?.label} »</em>}
            {trial.presentedTraceIds.includes(t.id) ? <strong> — présentée, {SHOWS_LABELS[t.shows]}</strong>
              : trial.step === "defense" && <button type="button" onClick={() => perform({ type: "present-evidence", traceId: t.id })}>Présenter</button>}
          </li>)}
          {!defenseTraces(infraction).length && <li>Aucune pièce à ta décharge au dossier.</li>}
          {callableWitnesses(infraction).map(w => <li key={w.id}>Témoin · {w.name} ({w.role === "companion" ? "compagnon" : w.role === "pack" ? "pack" : "témoin initial"})
            {trial.calledWitnessIds.includes(w.id) ? <strong> — {w.account === "confirms-player" ? "confirme ta version" : "ne confirme pas"}</strong>
              : trial.step === "witnesses" && <button type="button" onClick={() => perform({ type: "call-witness", witnessId: w.id })}>Appeler</button>}
          </li>)}
        </ul></div>
      </div>}

      {trial.step === "defense" && <div className={justiceStyles.actions}><button type="button" onClick={() => perform({ type: "close-evidence" })}>Clore la présentation des preuves</button></div>}
      {trial.step === "witnesses" && <div className={justiceStyles.actions}><button type="button" onClick={() => perform({ type: "close-witnesses" })}>Clore l&apos;audition des témoins</button></div>}
      {balance && <p>Éléments à charge retenus contre toi · <strong>{balance.accusationItems}</strong>.
        {balance.dismissed > 0 && <> Observations réfutées · {balance.dismissed}.</>}
        {balance.autonomous && <> Le clan distingue ton commandement du geste du jeune.</>}</p>}
      {trial.step === "deliberation" && <div className={justiceStyles.actions}><button type="button" onClick={() => perform({ type: "hear-verdict" })}>Entendre le verdict</button></div>}
      <div className={justiceStyles.actions}><button type="button" onClick={() => perform({ type: "adjourn-trial" })}>Ajourner l&apos;audience</button></div>
      <p>Un procès bien mené (preuve d&apos;une contrainte et témoin qui confirme) peut faire descendre la peine d&apos;un cran. Une copie ne compte qu&apos;avec son original. Une réfutation ciblée écarte uniquement la pièce désignée et ses copies. Sans élément retenu contre toi, le clan ne prononce aucune peine.</p>
    </section>}

    {tribunal?.reparation && <section className={justiceStyles.detention} aria-labelledby="tribunal-v147-reparation">
      <h4 id="tribunal-v147-reparation">{tribunal.reparation.kind === "imposed" ? "Épreuve imposée" : "Épreuve de réparation"}</h4>
      <p>{REPARATION_TRIAL_RULE_V147}</p>
      {!reparationHunt && <p>Ton prochain départ engagera l&apos;épreuve. Les chasses anciennes ne permettent pas d&apos;en établir le déroulement.</p>}
      {reparationHunt && reparationMission && <>
        <p><strong>{reparationMission.title}</strong> · {reparationHunt.outcome === "active" ? "chasse engagée, retour attendu"
          : reparationReady ? "retour recevable — présente-le au tribunal"
          : reparationHunt.outcome === "conduct-breached" ? "retour accompli, mais les consignes de l’épreuve ne sont pas toutes établies"
          : reparationHunt.outcome === "abandoned" ? "repli — tu peux repartir pour l’épreuve" : "échec — tu peux repartir pour l’épreuve"}.</p>
        <ul>{reparationMission.honorRules.map(rule => <li key={rule.id}>{rule.label}{rule.violationPenalty === 0 ? " (bonus facultatif)" : ""}</li>)}</ul>
        {reparationHunt.outcome === "conduct-breached" && <p>Le gel reste en place. Engage une nouvelle chasse et respecte ses consignes.</p>}
      </>}
      <button type="button" disabled={!reparationReady} onClick={() => perform({ type: "complete-reparation" })}>Présenter l&apos;épreuve accomplie</button>
    </section>}

    {tribunal?.exile && <section className={justiceStyles.detention} aria-labelledby="tribunal-v147-exile">
      <h4 id="tribunal-v147-exile">{status.label}</h4>
      {tribunalExileDeclarationV147(tribunal) === "bad-blood" ? <p><YautjaTermV67 term="ic-jit" /> · déclaration prononcée pour les faits établis.</p>
        : <p>Cette exclusion du clan ne te déclare pas Bad Blood.</p>}
      <p>L&apos;accès à la cité et au navire de clan est fermé. Tes rangs restent écrits, mais tu ne peux plus en gagner dans le clan.</p>
      {status.canSurrender && <button type="button" onClick={() => perform({ type: "surrender" })}>Se rendre au clan (seule seconde chance)</button>}
    </section>}

    {tribunal && tribunal.verdicts.length > 0 && <details className={styles.history}><summary>Verdicts rendus ({tribunal.verdicts.length})</summary><ul>
      {tribunal.verdicts.map(v => <li key={v.id}>{kindLabel(tribunal.infractions.find(i => i.id === v.infractionId)?.kind ?? "")} · {OUTCOME_LABELS[v.outcome]}{v.reduced ? " (peine descendue d'un cran)" : ""}{v.definitive ? " · définitif" : ""} · −{v.honorLost} honneur · {JUDGE_LABELS_V147[v.judge]}
        <p>{tribunalOriginLabelV147(tribunal.infractions.find(i => i.id === v.infractionId))}</p>
        {renderRelay(tribunal.infractions.find(i => i.id === v.infractionId))}</li>)}
    </ul></details>}

    <p className={justiceStyles.limit}>Le biomasque porté peut conserver une trace de chasse, de duel contre Mira ou Strand, ou de l’arène de la réserve. Pour une sortie du pack, le clan distingue l’acte du jeune de l’ordre donné.</p>
  </section>;
}
