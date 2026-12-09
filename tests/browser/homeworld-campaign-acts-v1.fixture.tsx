import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import HomeworldCampaignActsPanelV1 from "../../app/game/HomeworldCampaignActsPanelV1";
import { homeworldRegionHunterFromSaveV1 } from "../../app/game/HomeworldRegionHuntV1";
import { defaultSave } from "../../app/game/save";
import { defaultHomeworldProgress, type HomeworldProgress } from "../../app/game/systems/homeworld";
import {
  HOMEWORLD_CAMPAIGN_ACTS_DATA_V1, chooseHomeworldCampaignStepV1, homeworldCampaignStatusV1, recordHomeworldCampaignHuntV1,
} from "../../app/game/systems/homeworldCampaignActsV1";

/**
 * Component host for browser QA of the five-act campaign (V1). The progress is
 * synthetic (city scenes marked done, campaign steps played through the real
 * pure functions); the panel, the regional hunt hand-off, HuntCanvas and the
 * assets are real. This is NOT the hub: the panel is shown over a plain page.
 * Query: ?view=start | choice | verdict | hunt&step=<hunt step id>&seed=<int>.
 */
const RegionHunt = lazy(() => import("../../app/game/HomeworldRegionHuntV1"));
const query = new URLSearchParams(location.search);
const view = query.get("view") ?? "start";
const AT = "2026-12-06T09:30:00.000Z";
const save = defaultSave("2026-12-05T10:00:00.000Z");

function cityScenesDone(): HomeworldProgress {
  const progress = defaultHomeworldProgress();
  progress.evidenceIds = ["suspect-trophy", "memory-register", "undercity-testimony"];
  progress.expeditions = { "ash-marches": { reportedAt: AT } as never, "glass-desert": { reportedAt: AT } as never };
  progress.audienceOutcome = "protected-witness";
  progress.inquiry = { ...progress.inquiry, convoyReviewed: true, archiveReviewed: true, approach: "protect-source", followupVerified: true, audienceFiled: true };
  return progress;
}
/** Play the campaign (first option of each choice, clean hunts) until `stopAt` is current. */
function playUntil(progress: HomeworldProgress, stopAt: string): HomeworldProgress {
  for (let guard = 0; guard < 40; guard += 1) {
    const current = homeworldCampaignStatusV1(progress).current;
    if (!current || current.stepId === stopAt) return progress;
    const step = HOMEWORLD_CAMPAIGN_ACTS_DATA_V1.acts.flatMap((act) => act.steps).find((item) => item.id === current.stepId)!;
    const result = step.kind === "choice" ? chooseHomeworldCampaignStepV1(progress, step.id, step.options![0].id, AT)
      : recordHomeworldCampaignHuntV1(progress, step.id, { regionId: step.regionId!, outcome: "trophy-taken", dishonour: 0 }, { seed: 7, at: AT });
    if (!result.ledger) return progress;
    progress = { ...progress, campaignActsV1: result.ledger };
  }
  return progress;
}
const initial = view === "start" ? defaultHomeworldProgress()
  : view === "choice" ? playUntil(cityScenesDone(), "act3-accusation")
    : view === "verdict" ? playUntil(cityScenesDone(), "act5-verdict") : defaultHomeworldProgress();
const log = { commits: 0, completions: [] as unknown[] };
(window as unknown as { __campaignActsQa: typeof log }).__campaignActsQa = log;

function PanelHost() {
  const [progress, setProgress] = React.useState(initial);
  return <div style={{ position: "relative", minHeight: "100vh", background: "linear-gradient(#1b1712,#0c0b09)" }}>
    <p style={{ position: "absolute", left: 16, top: 12, color: "#8c8578", margin: 0 }}>Banc d’essai du panneau d’actes (hors cité)</p>
    <HomeworldCampaignActsPanelV1 progress={progress} defaultOpen
      onCommit={(ledger) => { log.commits += 1; setProgress({ ...progress, campaignActsV1: ledger }); return true; }} />
  </div>;
}
function HuntHost() {
  const stepId = query.get("step") ?? "act1-flanc-marque";
  const step = HOMEWORLD_CAMPAIGN_ACTS_DATA_V1.acts.flatMap((act) => act.steps).find((item) => item.id === stepId);
  return <Suspense fallback={<p>Chargement…</p>}>
    <RegionHunt regionId={step?.regionId ?? "ash-marches"} seed={Number(query.get("seed") ?? 7)} campaignStepId={stepId}
      {...homeworldRegionHunterFromSaveV1(save)} screenShake={false}
      onComplete={(result) => { log.completions.push(result); return true; }} onExit={() => undefined} />
  </Suspense>;
}
createRoot(document.getElementById("root")!).render(view === "hunt" ? <HuntHost /> : <PanelHost />);
