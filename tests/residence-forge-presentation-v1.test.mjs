import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

const root = fileURLToPath(new URL("../", import.meta.url));
const built = await build({
  stdin: { contents: [
    'export * as presentation from "./app/game/systems/residenceForgePresentationV1.ts";',
    'export * as forge from "./app/game/systems/residenceForgeV1.ts";',
    'export * as residence from "./app/game/systems/residenceV149.ts";',
    'export * as trophies from "./app/game/systems/trophyUsagesV147.ts";',
    'export * as saves from "./app/game/save.ts";',
    'export {default as Scene} from "./app/game/HomeworldResidenceForgeV1.tsx";',
  ].join("\n"), resolveDir: root, loader: "tsx" },
  bundle: true, platform: "node", format: "esm", write: false,
  jsx: "automatic", loader: { ".json": "json" }, logLevel: "silent",
  plugins: [{ name: "css-module-dom-only", setup(build) {
    build.onLoad({ filter: /\.module\.css$/ }, () => ({ contents: "export default {};", loader: "js" }));
  } }],
});
const api = await import("data:text/javascript;base64," +
  Buffer.from(built.outputFiles[0].text).toString("base64"));
const [first, second] = api.residence.RESIDENCE_HOUSES_V149;
const NOW = "2026-12-10T12:00:00.000Z";
const context = (house = first) => ({ rankId: "elite", atHouseId: house.id, atThreshold: true, regionAllowed: () => true });
const checked = change => { assert.equal(change.ok, true, change.reason ?? change.message); return change.state; };
const visible = (residence, house = first) => api.presentation.residenceForgePresentationV1(
  residence, house.regionId, api.residence.houseBuildingIdV149(house));
const fresh = () => {
  const save = api.saves.defaultSave(NOW), residence = api.residence.emptyResidenceV149();
  for (const house of [first, second]) {
    residence.respect[house.communityId] = 100;
    residence.missions[house.id] = { status: "completed", runId: "earned-" + house.id, done: [], choice: 0 };
    residence.rights.push(house.id);
  }
  residence.activeResidenceId = first.id;
  return { ...save, residenceV149: residence };
};
const crafted = () => {
  const trophy = {
    id: "sconce-source", definitionId: "def-sconce-source", targetName: "Proie de recette", targetKind: "beast",
    partId: "skull", condition: "intact", quality: "blooded", missionId: "jungle-vey",
    difficultyId: "hunter", score: 60, claimedAt: NOW,
    workshop: { completedActions: ["clean", "prepare"], bestScore: 10, lastCompletedAt: NOW },
  };
  const save = fresh();
  const exchange = api.trophies.applyTrophyUsageV147({ ...save, trophies: [trophy] },
    { kind: "exchange", trophyId: trophy.id, clanId: "CL7", receive: "materials" }, NOW);
  assert.ok(exchange);
  const result = api.forge.craftResidenceSconceV1(exchange, first.id, "CL7", context());
  assert.equal(result.ok, true, result.message);
  assert.equal(result.save.trophies.length, 0, "the source trophy really left the collection");
  return result.save;
};
const objectId = () => api.forge.residenceForgeObjectIdV1(first.id);
const placed = (save, slot = "display") => ({
  ...save, residenceV149: checked(api.residence.placeObjectV149(save.residenceV149, objectId(), slot, context())),
});
const reloaded = save => {
  const normalized = api.saves.normalizeSave(JSON.parse(JSON.stringify(save)));
  assert.ok(normalized);
  return normalized;
};

test("actual exchange, forge, placement and save reload expose exactly the durable original at its support", () => {
  const raw = crafted();
  assert.deepEqual(visible(raw.residenceV149), [], "a newly carried piece is not installed");
  const save = placed(raw, "memory-1"), before = JSON.stringify(save);
  const views = visible(save.residenceV149);
  assert.equal(views.length, 1);
  assert.equal(views[0].objectId, objectId());
  assert.equal(views[0].slotId, "memory-1");
  assert.equal(views[0].form, "mounted");
  assert.deepEqual(visible(save.residenceV149, second), []);
  assert.deepEqual(visible(reloaded(save).residenceV149), views);
  assert.equal(JSON.stringify(save), before, "presentation never writes or mutates");
  const moved = placed(save, "memory-2");
  assert.equal(visible(moved.residenceV149).length, 1);
  assert.notEqual(visible(moved.residenceV149)[0].x, views[0].x);
});

test("each native slot distinguishes mounted metalwork, an unlit workpiece and closed storage", () => {
  const save = crafted();
  for (const [slot, form] of [
    ["arrival", "stored"], ["memory-1", "mounted"], ["memory-2", "mounted"],
    ["chest", "stored"], ["bench", "workpiece"], ["display", "mounted"],
  ]) {
    const view = visible(placed(save, slot).residenceV149);
    assert.equal(view.length, 1, slot);
    assert.equal(view[0].slotId, slot);
    assert.equal(view[0].form, form);
    assert.ok(view[0].x > 25 && view[0].x < 735 && view[0].y > 35 && view[0].y < 685);
  }
});

test("unmounting and packing clear the old support; cancelling restores that same original after reload", () => {
  let save = placed(crafted());
  save.residenceV149 = checked(api.residence.startTransferV149(save.residenceV149, second.id, context()));
  assert.equal(visible(save.residenceV149).length, 1, "preparing a move does not remove an installed piece");
  save.residenceV149 = checked(api.residence.unmountDisplayedObjectV149(save.residenceV149, objectId(), context()));
  assert.deepEqual(visible(reloaded(save).residenceV149), []);
  save.residenceV149 = checked(api.residence.packObjectV149(save.residenceV149, objectId(), context()));
  assert.deepEqual(visible(save.residenceV149), []);
  save.residenceV149 = checked(api.residence.cancelTransferV149(reloaded(save).residenceV149, context()));
  assert.equal(visible(save.residenceV149)[0].objectId, objectId());
  assert.equal(visible(save.residenceV149)[0].slotId, "display");
  assert.equal(save.residenceV149.objects.length, 1);
});

test("a real departure and arrival move the original to the destination box, then its chosen new support", () => {
  let save = placed(crafted());
  save.residenceV149 = checked(api.residence.startTransferV149(save.residenceV149, second.id, context()));
  save.residenceV149 = checked(api.residence.unmountDisplayedObjectV149(save.residenceV149, objectId(), context()));
  save.residenceV149 = checked(api.residence.packObjectV149(save.residenceV149, objectId(), context()));
  save.residenceV149 = checked(api.residence.confirmDepartureV149(save.residenceV149, context()));
  save = reloaded(save);
  assert.deepEqual(visible(save.residenceV149), []);
  assert.deepEqual(visible(save.residenceV149, second), [], "no arrival exists while the container is travelling");
  save.residenceV149 = checked(api.residence.confirmArrivalV149(save.residenceV149, context(second)));
  assert.deepEqual(visible(save.residenceV149), []);
  const arrived = visible(save.residenceV149, second);
  assert.equal(arrived.length, 1);
  assert.equal(arrived[0].objectId, objectId(), "the forging house does not replace the unique identity");
  assert.equal(arrived[0].slotId, "arrival");
  assert.equal(arrived[0].form, "stored");
  save.residenceV149 = checked(api.residence.placeObjectV149(save.residenceV149, objectId(), "memory-1", context(second)));
  assert.equal(visible(reloaded(save).residenceV149, second)[0].form, "mounted");
  assert.equal(save.residenceV149.objects.length, 1);
});

test("unknown objects, forged prefixes, other buildings, future records and malformed locations stay invisible", () => {
  const save = placed(crafted()), original = save.residenceV149.objects[0];
  const altered = { ...save.residenceV149, objects: [
    { ...original, id: "house-forge:invented:" + api.forge.RESIDENCE_FORGE_V1.recipeId },
    { ...original, id: original.id + ":duplicate" },
    { ...original, id: "ordinary-bowl" },
  ] };
  assert.deepEqual(visible(altered), []);
  assert.deepEqual(api.presentation.residenceForgePresentationV1(save.residenceV149, first.regionId, "forge"), []);
  assert.deepEqual(api.presentation.residenceForgePresentationV1(save.residenceV149, "unknown", "house-n-0"), []);
  assert.deepEqual(visible({ ...save.residenceV149, version: 99 }), []);
  assert.deepEqual(visible({ ...save.residenceV149, objects: [{ ...original, location: { kind: "room", houseId: first.id, slotId: "invented" } }] }), []);
  assert.deepEqual(visible({ ...save.residenceV149, objects: [original, original] }), visible(save.residenceV149),
    "the production normalizer suppresses a duplicate original");
});

test("the React scene exposes the exact identity, slot, projection and closed-box description", () => {
  const render = save => renderToStaticMarkup(createElement(api.Scene, {
    residence: save.residenceV149, regionId: first.regionId,
    buildingId: api.residence.houseBuildingIdV149(first),
    project: ({ x, y }) => ({ x: x + 7, y: y * .5 }),
  }));
  const save = placed(crafted(), "display"), view = visible(save.residenceV149)[0], html = render(save);
  assert.ok(html.includes('data-residence-forged-object-v1="' + objectId() + '"'));
  assert.ok(html.includes('data-residence-forged-slot-v1="display"'));
  assert.ok(html.includes('left:' + (view.x + 7) + 'px'));
  assert.ok(html.includes('top:' + (view.y * .5) + 'px'));
  assert.ok(html.includes('z-index:' + view.y));
  const box = render(placed(crafted(), "chest"));
  assert.match(box, /Coffret fermé/);
  assert.match(box, /data-residence-forged-form-v1="stored"/);
  assert.doesNotMatch(box, /#e5bd75/);
  assert.equal(render(crafted()), "");
});
