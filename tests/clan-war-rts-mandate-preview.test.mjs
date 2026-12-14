import test from "node:test";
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
