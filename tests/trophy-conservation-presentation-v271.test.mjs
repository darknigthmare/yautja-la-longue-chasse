import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { build } from "esbuild";

const bundle = await build({
  stdin: { contents: `
    export {ConservationSpecimenV271} from "./ConservationSpecimenV271";
    export {HUMAN_SKULL_PREY_IDS_V270} from "./systems/anatomyHarvestV112";
    export {ENEMY_V7_DEFINITIONS} from "./enemyRosterV7";
    export {ECOLOGY_V8_ENEMIES} from "./ecologyV8";
  `, resolveDir: fileURLToPath(new URL("../app/game/", import.meta.url)), loader: "tsx" },
  bundle: true, write: false, platform: "node", format: "cjs", jsx: "automatic",
  loader: { ".module.css": "empty" }, external: ["react", "react/jsx-runtime"], logLevel: "silent",
});
const compiled = { exports: {} };
runInNewContext(bundle.outputFiles[0].text, { module: compiled, exports: compiled.exports, require: createRequire(import.meta.url) });
const api = compiled.exports;
const render = (speciesId, options = {}) => renderToStaticMarkup(createElement(api.ConservationSpecimenV271, {
  item: { speciesId, partId: "skull", stage: "raw", ...options.item },
  ...Object.fromEntries(Object.entries(options).filter(([key]) => key !== "item")),
}));

test("the detailed workshop art is restricted to the same 34 allowed human skull sources across the actual enemy catalogs", () => {
  const allowed = new Set(api.HUMAN_SKULL_PREY_IDS_V270);
  assert.equal(allowed.size, 34);
  const ids = new Set([...allowed, ...api.ENEMY_V7_DEFINITIONS.map(enemy => enemy.id),
    ...api.ECOLOGY_V8_ENEMIES.map(enemy => enemy.id), "unknown-human", "clan-exchange-material"]);
  for (const id of ids) {
    const markup = render(id, { reducedGore: false });
    assert.equal(markup.includes('data-specimen-art="human-skull"'), allowed.has(id), id);
    assert.equal((markup.match(/<image /g) ?? []).length, allowed.has(id) ? 9 : 0, id);
  }
  for (const id of allowed) {
    const legacyHide = render(id, { reducedGore: false, item: { partId: "hide" } });
    assert.doesNotMatch(legacyHide, /<image |data-conservation-anatomy/);
  }
});

test("default and explicit reduced violence omit anatomical resources for raw, prepared and archived human previews", () => {
  for (const id of api.HUMAN_SKULL_PREY_IDS_V270) {
    for (const stage of ["raw", "cleaned", "treated", "dried", "mounted"]) {
      for (const options of [{}, { reducedGore: true }, { reducedGore: true, compact: true }]) {
        const markup = render(id, { ...options, item: { stage } });
        assert.match(markup, /data-specimen-art="reduced"/);
        assert.doesNotMatch(markup, /<image |human-skull\.png|trophy-spine\.webp/);
        assert.equal(markup.includes("data-conservation-mounted"), stage === "mounted");
      }
    }
  }
});

test("an old counted reserve without an anatomical record never invents a detailed intact specimen", () => {
  for (const [speciesId,partId] of [
    ['colonial-marine','skull'],['weyland-synth','head'],['weyland-synth','eye'],
    ['bad-blood-duelist','mandible'],['xeno-drone','jaw'],['hell-hound-stalker','jaw'],
  ]) {
    const markup=render(speciesId,{reducedGore:false,anatomyUnrecordedV285:true,item:{partId,stage:'mounted'}});
    assert.match(markup,/data-specimen-art="unrecorded"/);
    assert.match(markup,/data-conservation-mounted/);
    assert.doesNotMatch(markup,/<image |data-anatomy-sprite-v284|data-conservation-anatomy/);
  }
});

test("preparing a human forearm retires its raw flesh crop and preserves the registered anatomy", () => {
  for(const speciesId of api.HUMAN_SKULL_PREY_IDS_V270){
    const raw=render(speciesId,{reducedGore:false,item:{partId:'limb',stage:'raw'}});
    assert.match(raw,/data-conservation-raw-part="limb"/);
    assert.match(raw,/flayed-human\.png/);
    for(const stage of ['cleaned','treated','dried','mounted']){
      const prepared=render(speciesId,{reducedGore:false,item:{partId:'limb',stage}});
      assert.doesNotMatch(prepared,/flayed-human\.png|data-conservation-raw-part/);
      assert.match(prepared,/data-anatomy-family-v282="human"/);
      assert.match(prepared,/data-anatomy-part-v282="limb"/);
      assert.equal(prepared.includes('data-conservation-mounted'),stage==='mounted');
    }
  }
});
