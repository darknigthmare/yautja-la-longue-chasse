import assert from "node:assert/strict";
import test from "node:test";
import { build } from "esbuild";

/** R2-M039 real-time launch (2026-12-06): offered beside the dock officer only, never stored. */
const bundle = await build({
  stdin: { contents: "export * from './app/game/systems/homeworldReturnRealtimeM039';", resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, platform: "node", format: "esm", target: "es2022", logLevel: "silent",
});
const api = await import("data:text/javascript;base64," + Buffer.from(bundle.outputFiles[0].text).toString("base64"));
const CREATED = "2026-11-30T08:00:00.000Z";
const stateAt = (phase) => ({ version: 1, ownerCreatedAt: CREATED, huntIds: ["jungle-vey", "ice-cryostalker"], phase });
const hunts = [{ id: "jungle-vey", planetName: "Vey" }, { id: "ice-cryostalker", planetName: "Cryo" }, { id: "other", planetName: "Ailleurs" }];

test("the launch is offered only at the dock officer while the repair is under way", () => {
  for (const phase of ["assigned", "part-ready", "mounted"]) {
    assert.equal(api.homeworldReturnActionLaunchM039V1("officer", stateAt(phase), CREATED, hunts)?.places.join(), "Vey,Cryo", phase);
    assert.equal(api.homeworldReturnActionLaunchM039V1("artisan", stateAt(phase), CREATED, hunts), null, phase);
  }
  for (const phase of ["commissioned", "reported"]) assert.equal(api.homeworldReturnActionLaunchM039V1("officer", stateAt(phase), CREATED, hunts), null);
  assert.equal(api.homeworldReturnActionLaunchM039V1("officer", undefined, CREATED, hunts), null);
  assert.equal(api.homeworldReturnActionLaunchM039V1("officer", stateAt("assigned"), "other-save", hunts), null);
  assert.equal(api.homeworldReturnActionLaunchM039V1(null, stateAt("assigned"), CREATED, hunts), null);
});

test("the residents comment only the hunts recorded on the receipt, and the level builds", () => {
  const launch = api.homeworldReturnActionLaunchM039V1("officer", stateAt("assigned"), CREATED, hunts);
  assert.deepEqual(launch.places, ["Vey", "Cryo"]);
  const level = api.createHomeworldReturnActionM039V1(launch.places);
  assert.deepEqual(level.errors, []);
  assert.match(level.briefing.text, /Vey, Cryo/);
  assert.doesNotMatch(level.briefing.text, /Ailleurs/);
});
