import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WARP_TERRAIN_V207, warpStepBlockedV207, warpSentryPoseV207, warpSentrySeesV207, warpAlertStepV207, warpFallbackCellV207 } from "../app/game/systems/warpRealtimeV207.ts";

test("V207 : un obstacle bloque le pas à pied et se franchit d'un saut", () => {
  assert.ok(warpStepBlockedV207("plains", 1, 2, false));
  assert.equal(warpStepBlockedV207("plains", 1, 2, true), null);
  assert.equal(warpStepBlockedV207("plains", 2, 3, false), null, "on repart librement de l'obstacle vers l'avant");
  assert.ok(warpStepBlockedV207("plains", 2, 1, false), "le retour exige aussi un saut");
});

test("V207 : la sentinelle patrouille aller-retour et ne voit que devant elle", () => {
  const s = WARP_TERRAIN_V207.harbor.sentries[0];
  assert.equal(warpSentryPoseV207(s, 0).x, s.from);
  assert.ok(Math.abs(warpSentryPoseV207(s, s.period / 2).x - s.to) < 1e-9);
  assert.equal(warpSentryPoseV207(s, 0.1).facing, 1);
  assert.equal(warpSentryPoseV207(s, s.period * .75).facing, -1);
  assert.ok(warpSentrySeesV207(s, 0, s.from + 1));
  assert.ok(!warpSentrySeesV207(s, 0, s.from - 1), "dans le dos : invisible");
});

test("V207 : la jauge monte sous le regard (deux fois moins vite accroupi), retombe à couvert, alerte à 1", () => {
  const s = WARP_TERRAIN_V207.harbor.sentries[0];
  const standing = warpAlertStepV207("harbor", 0, 0, .3, s.from + 1, false).alert;
  const crouched = warpAlertStepV207("harbor", 0, 0, .3, s.from + 1, true).alert;
  assert.ok(Math.abs(standing - 2 * crouched) < 1e-9);
  assert.ok(warpAlertStepV207("harbor", .5, 0, .3, 0, false).alert < .5);
  assert.ok(warpAlertStepV207("harbor", .95, 0, .3, s.from + 1, false).spotted);
  assert.equal(warpFallbackCellV207(2), 0);
  assert.equal(warpFallbackCellV207(7), 4);
});

test("V207 : les six scènes du Warp branchent saut, obstacles et sentinelles", () => {
  for (const name of ["Plains", "Fjord", "Harbor", "Greyback", "Fortress", "Cliff"]) {
    const src = readFileSync(new URL("../app/game/Warp" + name + "Scene.tsx", import.meta.url), "utf8");
    assert.match(src, /useWarpRealtimeV207\(/, name);
    assert.match(src, /realtimeV207\.gate\(at, at \+ /, name);
    assert.match(src, /<WarpHazardsV207 /, name);
  }
});
