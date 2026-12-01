import assert from "node:assert/strict";
import test from "node:test";
import {createRequire} from "node:module";
import {homeworldSceneSsrV78} from "./helpers/homeworld-scene-ssr-v78.mjs";

const require = createRequire(import.meta.url);
const {createElement} = require("react");
const {renderToStaticMarkup} = require("react-dom/server");
const qa = homeworldSceneSsrV78();
const route = qa.load("app/game/systems/homeworldRouteM034.ts");
const Diagram = qa.load("app/game/HomeworldRouteDiagramM034.tsx").default;
const {HomeworldRouteJournalM034, HomeworldRouteBoardingM034} = qa.load("app/game/HomeworldRouteM034.tsx");
const ids = ["oseris-hunt", "nivalis-hunt", "kaail-survey", "pilgrim-relay"];
const branches = origin => ids.map(id => {
  const {body, itinerary} = route.homeworldRouteFactsM034(origin, id);
  return {id, name:body.name, itinerary};
});
const render = (component, props) => renderToStaticMarkup(createElement(component,props));

test("M034 draws each actual segment once, highlights the designated branch independently of the preview and preserves local destinations", () => {
  for (const origin of ["system-oseris","system-tempest","system-serekh"]) {
    const rows = branches(origin);
    const html = render(Diagram,{origin,branches:rows,planned:"kaail-survey",preview:"pilgrim-relay"});
    const actual = [...html.matchAll(/data-segment="([^"]+)"/g)].map(m=>m[1]);
    assert.deepEqual(actual.sort(),[...new Set(rows.flatMap(row=>row.itinerary.segments.map(segment=>segment.route.id)))].sort());
    assert.match(html,/data-route-target="kaail-survey" data-emphasis="retained"/);
    assert.match(html,/data-route-target="pilgrim-relay" data-emphasis="preview"/);
    assert.match(html,/data-route-target="nivalis-hunt" data-emphasis="available"/);
  }
  const local = rows => render(Diagram,{origin:"system-oseris",branches:rows.filter(row=>row.id==="oseris-hunt"),planned:"oseris-hunt"});
  assert.doesNotMatch(local(branches("system-oseris")),/data-segment=/);
  assert.match(local(branches("system-oseris")),/destination locale/i);
});

test("M034 journal and boarding manifest reopen the selected native route",()=>{
  const planned={version:1,ownerCreatedAt:"2026-11-28T09:00:00Z",hullInstanceId:"test",originSystemId:"system-oseris",destinationId:"pilgrim-relay",phase:"planned"};
  for(const component of [HomeworldRouteJournalM034,HomeworldRouteBoardingM034]){
    const html=render(component,{route:planned,disabled:false,onAction(){},onGuide(){}});
    assert.match(html,/data-route-target="pilgrim-relay" data-emphasis="retained"/);
    assert.equal((html.match(/data-route-target=/g)??[]).length,1);
    assert.match(html,/Route désignée/);
  }
});
