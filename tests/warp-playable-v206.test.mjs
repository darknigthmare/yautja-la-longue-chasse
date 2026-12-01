import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { warpKeyDirectionV206 } from "../app/game/useWarpPlayableV206.ts";

test("V206 : A/Q/← reculent, D/→ avancent, les autres touches ne bougent pas", () => {
  for (const k of ["a", "A", "q", "ArrowLeft"]) assert.equal(warpKeyDirectionV206(k), -1);
  for (const k of ["d", "D", "ArrowRight"]) assert.equal(warpKeyDirectionV206(k), 1);
  for (const k of ["e", "c", " ", "Enter"]) assert.equal(warpKeyDirectionV206(k), 0);
});

test("V206 : le panneau Warp branche les commandes continues et le rappel des touches pendant un voyage", () => {
  const panel = readFileSync(new URL("../app/game/WarpEpochsPanelV165.tsx", import.meta.url), "utf8");
  assert.match(panel, /useWarpPlayableV206\(playRootV206, !!state\.activeWarpTripId\)/);
  assert.match(panel, /<section ref=\{playRootV206\}/);
  assert.match(panel, /controlsHintV206/);
});
