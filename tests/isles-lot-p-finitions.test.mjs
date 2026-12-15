// ISLES-LOT-P-FINITIONS · finishing touches after the browser acceptance run of 15 December 2026
// (production/qa/evidence/isles-recette-lots-20261215/README.md, defects 1 and 3, and the missing QA hooks).
// Source checks of the stylesheet and of the QA hooks; the look itself is proven by the screenshots of
// production/qa/evidence/isles-lot-p-20261215/.
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {test} from "node:test";

const css = () => readFile("app/game/IslesModeV1.module.css", "utf8");

test("I-SC-01: an open field panel moves the scene dialog into the free band on its left", async () => {
  const play = await css();
  assert.match(play, /\.play\{--isles-field-panel-w:min\(470px,calc\(100% - 24px\)\)\}/, "one width shared by the panel and the dialog");
  const block = play.slice(play.indexOf("ISLES-LOT-P (I-SC-01)"));
  assert.match(block, /@media\(min-width:721px\)\{/, "only where the panel is a side drawer, not a full-screen sheet");
  assert.match(block, /\.play:has\(\.fieldPanel\) :is\(\[data-isles-scene\],\[data-isles-suite-subtitle\],\[data-isles-hud-caption\],\[data-isles-gray-choice\]\)\{left:calc\(\(100% - var\(--isles-field-panel-w\) - 12px\) \/ 2\)/);
  assert.match(block, /max-width:calc\(100% - var\(--isles-field-panel-w\) - 48px\)/, "the dialog ends 12px short of the panel");
  assert.match(block, /-webkit-line-clamp:3/, "the narrower dialog keeps a third line");
});

test("the armoury toggle is clear of the drawer rail in the Bio-mask layout", async () => {
  const play = await css();
  const rail = play.match(/\.play\[data-isles-hud-layout=biomask\] \.rail\{position:absolute;right:8px;top:50%[^}]*z-index:5/);
  assert.ok(rail, "the rail stays on the right edge, centred, above the toggles");
  const rules = [...play.matchAll(/(@media\(max-height:480px\)\{)?\.play\[data-isles-hud-layout=biomask\] \.armurerieToggle\{([^}]*)\}/g)];
  const base = rules.find(rule => !rule[1]), compact = rules.find(rule => rule[1]);
  assert.ok(base && compact, "one placement for tall screens, one for short ones");
  assert.match(base[2], /right:76px/, "left of the 60px-wide rail, as the clan box");
  assert.doesNotMatch(base[2], /right:8px/, "never under the rail on a tall screen");
  assert.match(compact[2], /top:calc\(var\(--isles-hud-top,60px\) \+ 190px\)/, "below the rail where the rail climbs to the top");
});
