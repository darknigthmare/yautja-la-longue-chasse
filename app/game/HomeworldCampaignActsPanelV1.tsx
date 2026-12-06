"use client";

import { useState } from "react";
import styles from "./HomeworldCampaignActsPanelV1.module.css";
import {
  HOMEWORLD_CAMPAIGN_ACTS_DATA_V1, chooseHomeworldCampaignStepV1, homeworldCampaignStatusV1,
  type HomeworldCampaignActsV1, type HomeworldCampaignProgressV1,
} from "./systems/homeworldCampaignActsV1";

/**
 * Hub act panel of the five-act Homeworld campaign (V1): the five acts with
 * their state, the current act's steps and the next step's hint. A choice step
 * shows its options; the decision is written through `onCommit` (the hub's
 * durable homeworld write) and its consequence is announced only when the
 * write is confirmed. Hunt steps are taken at the region's gate in the city
 * (the hunt then carries the campaign briefing). Client component; imports no
 * `react-dom` API.
 *
 * @example
 * <HomeworldCampaignActsPanelV1 progress={save.homeworld}
 *   onCommit={(ledger) => persistProgress({ ...save.homeworld, campaignActsV1: ledger })} />
 */
export interface HomeworldCampaignActsPanelV1Props {
  progress: HomeworldCampaignProgressV1;
  /** Persist the new ledger; return false when the durable write failed (nothing is announced). */
  onCommit(ledger: HomeworldCampaignActsV1): boolean;
  disabled?: boolean;
  /** Start unfolded (QA fixtures); the hub starts folded so the city stays visible. */
  defaultOpen?: boolean;
}

const ROMAN = ["I", "II", "III", "IV", "V"];
const KIND_LABEL = { city: "Cité", hunt: "Chasse", choice: "Décision" } as const;

export default function HomeworldCampaignActsPanelV1({ progress, onCommit, disabled = false, defaultOpen = false }: HomeworldCampaignActsPanelV1Props) {
  const [notice, setNotice] = useState<string | null>(null);
  const status = homeworldCampaignStatusV1(progress);
  const currentIndex = status.acts.findIndex((act) => act.status === "current");
  const shownIndex = currentIndex >= 0 ? currentIndex : status.acts.length - 1;
  const act = status.acts[shownIndex];
  const current = status.current;
  const stepDef = current ? HOMEWORLD_CAMPAIGN_ACTS_DATA_V1.acts[shownIndex].steps.find((step) => step.id === current.stepId) : undefined;
  const nextStep = act.steps.find((step) => step.status === "current");
  const choose = (optionId: string) => {
    if (!current || disabled) return;
    const result = chooseHomeworldCampaignStepV1(progress, current.stepId, optionId, new Date().toISOString());
    if (!result.ok || !result.ledger) { setNotice(result.message); return; }
    setNotice(onCommit(result.ledger) ? result.message : "Décision non enregistrée. La sauvegarde précédente est conservée.");
  };
  const verdictLabel = status.verdict
    ? HOMEWORLD_CAMPAIGN_ACTS_DATA_V1.acts.at(-1)?.steps.at(-1)?.options?.find((option) => option.id === status.verdict)?.label ?? null : null;

  return <details className={styles.panel} open={defaultOpen} data-homeworld-campaign-acts-v1={act.id}
    data-homeworld-campaign-step={current?.stepId ?? "complete"}>
    <summary className={styles.summary}>
      <span className={styles.eyebrow}>Campagne · Acte {ROMAN[shownIndex]}</span>
      <strong>{status.complete ? "Campagne achevée" : nextStep?.title ?? act.title}</strong>
    </summary>
    <ol className={styles.acts} aria-label="Actes de la campagne">
      {status.acts.map((item, index) => <li key={item.id} data-status={item.status} aria-current={index === shownIndex ? "step" : undefined}>
        <span>{ROMAN[index]}</span>{item.title}</li>)}
    </ol>
    <h3 className={styles.title}>Acte {ROMAN[shownIndex]} · {act.title}</h3>
    <p className={styles.summaryText}>{act.summary}</p>
    <ol className={styles.steps}>
      {act.steps.map((step) => <li key={step.id} data-status={step.status} data-kind={step.kind}>
        <span className={styles.kind}>{KIND_LABEL[step.kind]}</span>
        <span>{step.title}{step.choice ? ` — ${HOMEWORLD_CAMPAIGN_ACTS_DATA_V1.acts[shownIndex].steps.find((def) => def.id === step.id)?.options?.find((option) => option.id === step.choice)?.label ?? ""}` : ""}</span>
      </li>)}
    </ol>
    {current && nextStep && <div className={styles.next} role="status">
      <strong>Prochaine étape</strong>
      <p>{nextStep.hint}</p>
      {stepDef?.kind === "hunt" && <p className={styles.condition}>{stepDef.objective}</p>}
      {stepDef?.kind === "choice" && <div className={styles.options}>
        {stepDef.options?.map((option) => <button key={option.id} type="button" disabled={disabled}
          data-homeworld-campaign-option={option.id} onClick={() => choose(option.id)}>{option.label}</button>)}
      </div>}
    </div>}
    {status.complete && <div className={styles.next} role="status">
      <strong>Verdict</strong>
      <p>{verdictLabel ?? "Décision consignée"}. Aucune couronne n’est remise : la cité garde son roi et son conseil.</p>
    </div>}
    {status.rewards.length > 0 && <ul className={styles.rewards} aria-label="Acquis de campagne">
      {status.rewards.map((reward) => <li key={reward.id} title={reward.description}>{reward.label}</li>)}
    </ul>}
    {notice && <p className={styles.notice} role="status">{notice}</p>}
  </details>;
}
