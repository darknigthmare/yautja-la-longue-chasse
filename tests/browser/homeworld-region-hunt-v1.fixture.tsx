import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { homeworldRegionHunterFromSaveV1 } from "../../app/game/HomeworldRegionHuntV1";
import { defaultSave } from "../../app/game/save";
import type { HomeworldRegionHuntResultV1 } from "../../app/game/systems/homeworldRegionHuntV1";

/**
 * Component host for browser QA of the regional hunt. The hunter is a
 * synthetic default save read through the real save adapter; the lazy
 * full-viewport hand-off, HuntCanvas, the level and the assets are real.
 * Query: ?region=<homeworld region id>&seed=<int>.
 */
const RegionHunt = lazy(() => import("../../app/game/HomeworldRegionHuntV1"));
const query = new URLSearchParams(location.search);
const seed = Number(query.get("seed") ?? 20261205);
const regionId = query.get("region") ?? "cold-crown";
const save = defaultSave("2026-12-05T10:00:00.000Z");
const log = { completions: [] as HomeworldRegionHuntResultV1[], exits: 0 };
(window as unknown as { __homeworldRegionHuntQa: typeof log }).__homeworldRegionHuntQa = log;

function Host() {
  const [done, setDone] = React.useState<string | null>(null);
  if (done) return <p data-homeworld-region-hunt-qa-done={done}>Retour au sentier : {done}</p>;
  return <Suspense fallback={<p>Chargement…</p>}>
    <RegionHunt regionId={regionId} seed={seed} {...homeworldRegionHunterFromSaveV1(save)} screenShake={false}
      onComplete={(result) => { log.completions.push(result); setDone(result.outcome); return true; }}
      onExit={() => { log.exits += 1; setDone("exit"); }} />
  </Suspense>;
}
createRoot(document.getElementById("root")!).render(<Host />);
