import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import ts from "typescript";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url)), require = createRequire(import.meta.url);
const bundle = await build({ stdin: { resolveDir: root, loader: "ts", contents: `
  export * from './app/game/hunterCampaignGauntletSelectionV258';
  export * from './app/game/hunterWristComputerV254';
  export * from './app/game/hunterDorsalImageRetryV258';
  export { defaultSave } from './app/game/save';
  export { gauntletByIdV132 } from './app/game/systems/clanWarGauntletCatalogV132';
  export { default as Locker } from './app/game/ClanWarGauntletLockerV132';
` }, bundle: true, packages: "external", loader: { ".css": "empty" }, platform: "node", format: "cjs", target: "es2022", jsx: "automatic", write: false, logLevel: "silent" });
const loaded = { exports: {} }; new Function("require", "module", "exports", bundle.outputFiles[0].text)(require, loaded, loaded.exports);
const m = loaded.exports;
const save = m.defaultSave("2026-12-09T00:00:00.000Z");
save.appearance = m.selectWristComputerV254({ ...save.appearance,
  officialSelectionsV181: { dos: "other-backpack", bouclier: "other-shield" } }, m.WRIST_COMPUTER_PROFILES_V254[1].referenceId);

test("a denied campaign choice retains the visual, while a valid one removes only the owned wrist override", () => {
  const denied = m.hunterCampaignGauntletSelectionV258(save, "not-a-real-gauntlet");
  assert.equal(denied.ok, false); assert.strictEqual(denied.appearance, save.appearance);
  const allowed = m.hunterCampaignGauntletSelectionV258(save, "jungle-hunter");
  assert.ok(allowed.ok && allowed.archive);
  assert.equal(allowed.appearance.officialSelectionsV181.gauntlet, undefined);
  assert.equal(allowed.appearance.officialSelectionsV181.dos, "other-backpack");
  assert.equal(allowed.appearance.officialSelectionsV181.bouclier, "other-shield");
  assert.equal(save.appearance.officialSelectionsV181.gauntlet, m.WRIST_COMPUTER_PROFILES_V254[1].referenceId);
});

test("the actual GameClient callback commits appearance and archive together and emits no success side effects on write failure", () => {
  const source = readFileSync(root + "app/game/GameClient.tsx", "utf8");
  const start = source.indexOf("const equipGauntletCampaignV134 = (id:string):boolean=>{");
  assert.ok(start >= 0);
  const end = source.indexOf("\n  };", start) + 5;
  const code = ts.transpileModule(source.slice(start, end), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.None } }).outputText;
  for (const accept of [false, true]) {
    const writes = [], effects = [], notices = [];
    const callback = runInNewContext(`${code}\nequipGauntletCampaignV134`, {
      ...m, saveRef: { current: save }, persistSocialProgress(update) { writes.push(update); return accept; },
      hunterGauntlet: { equip(id) { effects.push(["equip", id]); } },
      playGauntletSignal(theme) { effects.push(["sound", theme]); }, setToast(message) { notices.push(message); },
    });
    assert.equal(callback("jungle-hunter"), accept); assert.equal(writes.length, 1);
    assert.deepEqual(Object.keys(writes[0]).sort(), ["appearance", "gauntletV134"]);
    assert.equal(writes[0].appearance.officialSelectionsV181.gauntlet, undefined);
    assert.equal(writes[0].gauntletV134.equippedId, "jungle-hunter");
    assert.equal(effects.length, accept ? 2 : 0); assert.equal(notices.length, accept ? 1 : 0);
  }
});

test("the already selected campaign model can be explicitly reapplied while an independent wrist computer owns its display", () => {
  const render = active => renderToStaticMarkup(createElement(m.Locker, {
    hunterRank: "elder", equippedId: "jungle-hunter", onEquip() { return false; }, modularWristComputerActive: active,
  }));
  const row = html => html.split('data-gauntlet-model="jungle-hunter"')[1].split("</article>")[0];
  assert.match(row(render(false)), /disabled=""[^>]*aria-label="Équiper Jungle Hunter"/);
  assert.doesNotMatch(row(render(true)), /disabled=""[^>]*aria-label="Équiper Jungle Hunter"/);
});

test("dorsal loading retries use fresh bounded URLs and preserve the latest one across remounts", () => {
  const src = "/assets/produced-arsenal/feral-backpack.png";
  assert.equal(m.dorsalImageSourceV258(src), src);
  const first = m.retryDorsalImageV258(src, src);
  assert.notEqual(first, src); assert.equal(m.dorsalImageSourceV258(src), first);
  assert.equal(m.retryDorsalImageV258(src, src), first, "stale source error does not consume another attempt");
  const second = m.retryDorsalImageV258(src, first);
  assert.notEqual(second, first);
  for (let i = 0; i < 30; i++) assert.equal(m.retryDorsalImageV258(src, second), second);
  assert.equal(m.dorsalImageSourceV258(src), second);
  assert.equal(m.DORSAL_IMAGE_RETRY_LIMIT_V258, 2);
  assert.equal(m.DORSAL_IMAGE_CACHE_LIMIT_V258, 3);
});
