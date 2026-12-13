import assert from "node:assert/strict";
import test from "node:test";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const scene = "app/dev/boarding-exercise.tsx";
const { DEV_BOARDING_CONTACTS } = qa.load(scene);
const { createIntegratedShipBoardingV14 } = qa.load("app/game/systems/shipBoardingLayoutV14.ts");
const { createDevSave, resolveDevDestination } = qa.load("app/dev/destinations.ts");

test("the same temporary link opens the two boarding contacts and no prefilled result", () => {
  const destination = resolveDevDestination("dev-space-boarding");
  assert.equal(destination.exercise, "space-boarding");
  const save = createDevSave(destination);
  const before = JSON.stringify(save);
  const html = qa.render(scene, { save, suspended: false });
  assert.match(html, /data-dev-boarding-open/);
  assert.match(html, /Barge écorcheuse/);
  assert.match(html, /Rôdeur Épine/);
  assert.doesNotMatch(html, /data-dev-boarding-result|data-space-boarding-turn/);
  const paused = qa.render(scene, { save, suspended: true });
  assert.match(paused, /<select[^>]*disabled/);
  assert.match(paused, /<button[^>]*disabled/);
  assert.equal(JSON.stringify(save), before);
  const { filterDevRecentAdditions } = qa.load("app/dev/recent-additions.ts");
  const entry = filterDevRecentAdditions("abordage 2D", "session").find(item => item.id === "boarding");
  assert.equal(entry.action.destinationId, destination.id);
  assert.equal(entry.source, "docs/ship-boarding-realtime-20261213.md");
  assert.match(entry.sourceCommit, /^[a-f0-9]{40}$/);
});

test("both attack approaches have an actual cargo captive and defence has its own breaching party", () => {
  for (const [direction, approach] of [["attack", "assault"], ["attack", "stealth"], ["defence", "assault"]]) {
    const contact = DEV_BOARDING_CONTACTS[direction];
    const { briefing, level, errors, captivesV10, interior } = createIntegratedShipBoardingV14({ ...contact, approach });
    assert.deepEqual(errors, []);
    assert.equal(briefing.classFallback, false);
    assert.equal(briefing.direction, direction);
    assert.equal(level.shipInterior, interior);
    assert.match(level.id, /^ship-boarding-/);
    assert.ok(level.world.platforms.length && level.world.climbables.length);
    if (direction === "attack") {
      assert.equal(briefing.decks[0].kind, "airlock");
      const cargo = briefing.decks.find(deck => deck.kind === "cargo-bay");
      assert.ok(cargo);
      assert.equal(captivesV10.length, 1);
      assert.equal(captivesV10[0].status, "restrained");
      assert.ok(captivesV10[0].x >= cargo.startX && captivesV10[0].x < cargo.startX + cargo.width);
    } else {
      assert.equal(briefing.decks[0].kind, "quarters");
      assert.equal(briefing.decks.at(-1).kind, "breach");
      assert.deepEqual(captivesV10, []);
    }
  }
});
