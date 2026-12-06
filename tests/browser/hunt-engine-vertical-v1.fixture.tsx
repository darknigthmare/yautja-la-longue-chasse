import React, { Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import { homeworldRegionHunterFromSaveV1 } from "../../app/game/HomeworldRegionHuntV1";
import { defaultSave } from "../../app/game/save";
import { createHomeworldRegionHuntV1 } from "../../app/game/systems/homeworldRegionHuntV1";

/**
 * Browser QA host for the hunt engine V1 extensions (pits, tall world and
 * vertical camera, region species and boss, solid cover, thin ice) on the
 * real cold-crown level, real HuntCanvas and real assets.
 *
 * QA-only staging, never used by the game: `?spawnX=<px>` moves the insertion
 * point (to film the climb or the Alpha's cirque without minutes of headless
 * walking) and `?huntTarget=0` lets the Alpha wake without the pack kills.
 * Both edit the cached hunt object before it mounts.
 * Query: ?seed=<int>&spawnX=<px>&huntTarget=<int>.
 */
const RegionHunt = lazy(() => import("../../app/game/HomeworldRegionHuntV1"));
const query = new URLSearchParams(location.search);
const seed = Number(query.get("seed") ?? 62);
const hunt = createHomeworldRegionHuntV1({ regionId: "cold-crown", seed })!;
const world = hunt.level.world as { spawn: { x: number; y: number } };
if (query.get("spawnX")) world.spawn = { x: Number(query.get("spawnX")), y: world.spawn.y };
if (query.get("huntTarget")) {
  for (const objective of hunt.mission.objectives) {
    if (objective.kind === "hunt") (objective as { targetCount: number }).targetCount = Number(query.get("huntTarget"));
  }
}
const save = defaultSave("2026-12-06T10:00:00.000Z");

function Host() {
  return <Suspense fallback={<p>Chargement…</p>}>
    <RegionHunt regionId="cold-crown" seed={seed} {...homeworldRegionHunterFromSaveV1(save)} screenShake={false}
      onComplete={() => undefined} onExit={() => undefined} />
  </Suspense>;
}
createRoot(document.getElementById("root")!).render(<Host />);
