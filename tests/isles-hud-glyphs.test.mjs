import assert from "node:assert/strict";
import {readFile, readdir} from "node:fs/promises";
import {test} from "node:test";
import {createRequire} from "node:module";
import {build} from "esbuild";

const require = createRequire(import.meta.url);
const {createElement} = require("react");
const {renderToStaticMarkup} = require("react-dom/server");
const source = async path => JSON.parse(await readFile(path, "utf8"));
const reverse = await source("app/game/data/islesReverseHuntV1.json");
const verdant = await source("app/game/data/islesFreeHuntV1.json");
const archipelago = await source("app/game/data/islesLivingWorldV1.json");
const kit = await build({stdin: {contents: 'export * from "./app/game/IslesHudGlyph"; export {default as Atlas} from "./app/game/IslesProfileAtlas"; export {defaultIslesProfileV1} from "./app/game/isles/islesSaveV1";', resolveDir: process.cwd()},
  platform: "node", bundle: true, write: false, format: "cjs", jsx: "automatic", external: ["react", "react/*"],
  plugins: [{name: "css-modules", setup(build) {
    build.onLoad({filter: /\.module\.css$/}, () => ({contents: "export default {};", loader: "js"}));
  }}]});
const mod = {};
new Function("exports", "module", "require", kit.outputFiles[0].text)(mod, mod, require);
const {ISLES_HUD_ICONS, IslesAlertMarks, IslesHudGlyph, Atlas, defaultIslesProfileV1} = mod.exports;

test("each listed glyph has an editable source and a distinct 128px RGBA sprite", async () => {
  assert.deepEqual([...ISLES_HUD_ICONS.role].sort(), [...reverse.roleOrder].sort());
  assert.deepEqual([...ISLES_HUD_ICONS.piece].sort(), reverse.pieces.map(item => item.id).sort());
  const expected = Object.entries(ISLES_HUD_ICONS).flatMap(([group, ids]) => ids.map(id => group + "-" + id)).sort();
  assert.deepEqual((await readdir("public/game/hud/isles")).sort(), expected.map(id => id + ".png"));
  const bits = new Set();
  for (const icon of expected) {
    const png = await readFile("public/game/hud/isles/" + icon + ".png");
    assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), 128);
    assert.equal(png.readUInt32BE(20), 128);
    assert.equal(png[25], 6);
    assert.ok(!bits.has(png.toString("base64")), icon);
    bits.add(png.toString("base64"));
    assert.match(await readFile("art-source/isles-hud/" + icon + ".svg", "utf8"), /viewBox="0 0 64 64"/);
    assert.ok(renderToStaticMarkup(createElement(IslesHudGlyph, {icon})).includes("/game/hud/isles/" + icon + ".png"));
  }
});

test("Verdant and the archipelago display only the alert tiers their simulation can emit", () => {
  for (const max of [verdant.alert.max, archipelago.people.alert.max]) {
    for (let level = 0; level <= max; level++) {
      const html = renderToStaticMarkup(createElement(IslesAlertMarks, {level, max}));
      assert.ok(html.includes("Alerte " + level + " sur " + max));
      assert.equal((html.match(/data-on="true"/g) ?? []).length, level);
      assert.equal((html.match(/data-isles-glyph=/g) ?? []).length, max);
      if (level === 5) assert.match(html, /ARGOS/);
    }
  }
});

test("the archive reveals only recorded chapters and recovered engravings", () => {
  const profile = defaultIslesProfileV1();
  const empty = renderToStaticMarkup(createElement(Atlas, {profile}));
  assert.ok(!empty.includes("pirogues"));
  assert.equal((empty.match(/Gravure inconnue/g) ?? []).length, 50);
  profile.fragments.push("F01");
  profile.missions["I-MP-01"] = "done";
  profile.honor = 1500;
  const saved = renderToStaticMarkup(createElement(Atlas, {profile}));
  assert.match(saved, /pirogues/);
  assert.match(saved, /L’appât · consigné/);
  assert.ok(!saved.includes(verdant.fragments[1].text));
  assert.match(saved, /Réputation 3 sur 10/);
  assert.match(saved, /F01.webp/);
  assert.doesNotMatch(saved, /F02.webp|F50.webp|La chasse ancienne est reconstituée/);
  profile.fragments = Array.from({length: 50}, (_, i) => "F" + String(i + 1).padStart(2, "0"));
  const complete = renderToStaticMarkup(createElement(Atlas, {profile}));
  assert.match(complete, /La chasse ancienne est reconstituée/);
  assert.match(complete, /Sœur-de-Pierre nous regarde/);
  assert.equal((complete.match(/data-isles-fragment=/g) ?? []).length, 50);
  assert.doesNotMatch(complete, /Gravure inconnue/);
});
