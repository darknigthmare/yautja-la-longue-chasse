import test from "node:test";
import { loadRtsV243, runRts17NativeV243 } from "../scripts/qa-clan-war-rts17-v243.mjs";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { homeworldSceneSsrV78 } from "./helpers/homeworld-scene-ssr-v78.mjs";

const qa = homeworldSceneSsrV78();
const { DEFAULT_WAR_RULES_V6: rules } = qa.load("app/game/systems/clanWarBibleV6.ts");
const { RtsMandatePickerV234 } = qa.load("app/game/ClanWarRts25dV234.tsx");
const currentId = "W3-RTS01";
function render(missionChoice, overrides = {}) {
  return renderToStaticMarkup(createElement(RtsMandatePickerV234, {
    rules, currentId, missionChoice, saving: false,
    onSelect() { assert.fail("Un rendu ne doit pas changer la sélection"); },
    onPrepare() { assert.fail("Un aperçu ne doit pas préparer une partie"); },
    ...overrides,
  }));
}
const mandates = rules.entries.filter(row => row.sheet === "Scénarios RTS");
const escaped = text => renderToStaticMarkup(createElement("span", null, text)).slice(6, -7);

test("Le sélecteur RTS annonce les 24 fiches publiques du classeur chargé", () => {
  assert.equal(mandates.length, 24);
  for (const row of mandates) {
    const field = column => row.fields.find(item => item.column === column).value;
    const map = rules.entries.find(item => item.sheet === "Cartes des escarmouches" && item.id === field("C"));
    const html = render(row.id);
    assert.equal((html.match(/<option /g) ?? []).length, 24);
    const selected = html.match(/<option [^>]*selected=""[^>]*>/g);
    assert.equal(selected?.length, 1);
    assert.ok(selected[0].includes(`value="${row.id}"`));
    const description = html.match(/<select [^>]*aria-describedby="([^"]+)"/)?.[1];
    assert.ok(description);
    const preview = html.match(/<div [^>]*role="status"[^>]*>[\s\S]*?<\/div>/)?.[0];
    assert.ok(preview?.includes(`id="${description}"`));
    assert.ok(preview.includes(`data-rts-mandate-preview="${row.id}"`));
    for (const value of [row.title, map.title, field("D"), field("E"), field("G") + " PC max.", "Ravitaillement de départ " + field("H")]) {
      assert.ok(preview.includes(escaped(value)), row.id + " — " + value);
    }
    assert.equal(preview.includes("Mandat en cours · " + currentId), row.id !== currentId);
    assert.match(html, /<button type="button">Préparer ce mandat<\/button>/);
  }
});

test("Une variante importée garde ses propres objectifs sans révéler le déroulé ni les conséquences", () => {
  const id = "W3-RTS24", objective = "Ordre local <retour> & relève";
  const entries = rules.entries.map(row => row.id !== id ? row : {
    ...row, fields: row.fields.map(item => {
      if (item.column === "E") return { ...item, value: objective };
      if (["C", "D", "G", "H"].includes(item.column)) return item;
      return { ...item, value: "CONTENU_RÉSERVÉ" };
    }),
  });
  const html = render(id, { rules: { ...rules, entries }, saving: true });
  assert.ok(html.includes(escaped(objective)));
  assert.doesNotMatch(html, /CONTENU_RÉSERVÉ/);
  assert.match(html, /<button [^>]*disabled=""/);
  const missing = render(id, { rules: { ...rules, entries: entries.filter(row => row.id !== id) } });
  assert.match(missing, /Mandat absent des règles chargées/);
  assert.match(missing, /<button [^>]*disabled=""/);
});

test("Les traces distinguent un départ, un rapport répété, un ancien contrat et une archive incompatible", async () => {
  const api = await loadRtsV243();
  const id = "W3-RTS17";
  const slot = raw => ({ key: "test", raw });
  const empty = render(id, { snapshot: api.createWarRts25dV243(id, rules) });
  assert.match(empty, /Aucune trace de sortie conservée/);
  assert.match(empty, /data-rts-victories="0"/);
  const { snapshots, state } = runRts17NativeV243(api);
  const position = slot(snapshots["same-sled-in-traction"]);
  const won = slot(api.serializeWarRts25dV243(state));
  const before = structuredClone(state);
  const underway = render(id, { slot: position });
  assert.match(underway, /Sortie entamée/);
  assert.match(underway, /data-rts-victories="0"/);
  const html = render(id, { slot: won, snapshot: state, archives: [won, { ...won, key: "old" }, slot("{"), position] });
  assert.match(html, /Mandats remportés · 1 \/ 24/);
  assert.match(html, /Victoire · Sortie entamée/);
  assert.doesNotMatch(html, /W3-RTS17-TRACKED-01/);
  assert.deepEqual(state, before);
  const foreign = render(id, { slot: won, archives: [won], snapshot: state,
    rules: { ...rules, metadata: { ...rules.metadata, sha256: "1".repeat(64) } } });
  assert.match(foreign, /data-rts-victories="0"/);
  assert.match(foreign, /Aucune trace de sortie conservée/);
  const old = api.stepWarRts25dV243(api.restoreWarRts25dV243(
    api.serializeWarRts25dV242(api.createWarRts25dV242(id, rules)), rules), 0.1);
  const historical = render(id, { slot: slot(api.serializeWarRts25dV243(old)) });
  assert.match(historical, /data-rts-victories="0"/);
  assert.match(historical, /Anciennes règles/);
  const forged = JSON.parse(won.raw);
  forged.missionV243.survivor.id = "invented";
  const rejected = render(id, { archives: [slot(JSON.stringify(forged)), slot("invalid")] });
  assert.match(rejected, /Aucune trace de sortie conservée/);
  assert.match(rejected, /data-rts-victories="0"/);
});
