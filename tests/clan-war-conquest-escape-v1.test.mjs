import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Browser recette 2026-12-06 (scripts/qa-victories-conquest-v1.mjs, case field-retreat): Escape inside a battle-campaign
// field action reached GameClient's clan-war Back (document listener) before the hunt pause (window listener); the player
// left clan war and the mission run was dropped. GameClient yields while a `[data-war-realtime-run]` layer is mounted:
// the conquest full-screen layer (hunt, Pit, field action) must carry that marker.
const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("the conquest full-screen run layer carries the marker GameClient's Escape guard yields to", () => {
  const conquest = read("app/game/ClanWarConquestV1.tsx");
  const portal = conquest.match(/createPortal\(<div className=\{styles\.fullscreen\}[^>]*>/)?.[0] ?? "";
  assert.match(portal, /data-war-realtime-run="conquest"/, portal);
  assert.match(read("app/game/GameClient.tsx"), /if \(document\.querySelector\("\[data-war-realtime-run\]"\)\) return;/);
});
