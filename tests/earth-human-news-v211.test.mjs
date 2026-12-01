import assert from "node:assert/strict";
import test from "node:test";
import {build} from "esbuild";

const source = await build({stdin: {contents: `
  export * from "./app/game/systems/earthNewsV211";
  export * from "./app/game/systems/earthFieldJournal";
  export * from "./app/game/systems/earthFieldContracts";
  export * from "./app/game/data/earthNewsV211";`, loader: "ts", resolveDir: process.cwd()},
  bundle: true, write: false, format: "esm", platform: "node"});
const N = await import("data:text/javascript;base64," + Buffer.from(source.outputFiles[0].text).toString("base64"));

test("30 intercepts have 90 distinct written editions in the supported eras", () => {
  assert.deepEqual(N.NEWS_BANDS.map(band => band.length), [6, 6, 6, 6, 6]);
  for (const band of N.NEWS_BANDS) assert.deepEqual(new Set(band.map(s => s.medium)), new Set(["journal", "radio", "rumeur"]));
  const editions = N.NEWS_BANDS.flat(2).flatMap(s => s.editions);
  assert.equal(new Set(editions).size, 90);
});

test("receipt waits one to two subsequent debriefs and uses the sealed Indice and reception era", () => {
  const journal = N.createEarthFieldJournal();
  const routes = N.EARTH_FIELD_ROUTES.slice(0, 4);
  const stamp = (contract, score) => ({...N.createEarthFieldView(contract), stage: "archived", exitIndice: score});
  journal.archives[routes[0].id] = stamp(routes[0], 19);
  assert.equal(N.interceptedEarthNews(journal, "E1").length, 0);
  for (const route of routes.slice(1, 3)) journal.archives[route.id] = stamp(route, 82);
  const first = era => N.interceptedEarthNews(journal, era).find(i => i.id === routes[0].id);
  assert.ok(first("E1"));
  journal.indice = 100;
  assert.ok(N.NEWS_BANDS[0].some(template => template.title === first("E3").title));
  assert.notEqual(first("E1").text, first("E4").text);
  assert.equal(first("E1").region, routes[0].region);
  assert.ok(!N.interceptedEarthNews(journal, "E1").some(item => item.id === routes[2].id));
  journal.archives[routes[3].id] = stamp(routes[3], 98);
  assert.deepEqual(first("E1"), N.interceptedEarthNews(structuredClone(journal), "E1").find(item => item.id === routes[0].id));
});
