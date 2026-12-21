import assert from "node:assert/strict";
import { test } from "node:test";
import source from "../app/game/data/flagshipHullsV1.json" with { type: "json" };
import { SHIP_CATALOGUE, SHIP_CATALOGUE_PAGE_SIZE, SHIP_IDS } from "../app/game/shipCatalogue.ts";
import { FLAGSHIP_HULL_IDS } from "../app/game/systems/flagshipHulls.ts";
import {
  FLAGSHIP_HANGAR_LABELS,
  flagshipHangarCard,
  hangarPageForShip,
  hangarSelection,
  hangarShips,
} from "../app/game/systems/flagshipHangar.ts";

const otherIds = SHIP_IDS.filter(id => !FLAGSHIP_HULL_IDS.includes(id));
const expectedOrder = [...FLAGSHIP_HULL_IDS, ...otherIds];

test("les quatre coques ouvrent le registre, sans perte, doublon ni mutation du catalogue", () => {
  assert.deepEqual(hangarShips("flagship").map(ship => ship.id), FLAGSHIP_HULL_IDS);
  const all = hangarShips("all").map(ship => ship.id);
  assert.deepEqual(all, expectedOrder);
  assert.equal(all.length, SHIP_CATALOGUE.length);
  assert.equal(new Set(all).size, SHIP_CATALOGUE.length);
  assert.deepEqual(SHIP_CATALOGUE.map(ship => ship.id), SHIP_IDS);
});

test("chaque filtre par média conserve les entrées et l’ordre du catalogue", () => {
  for (const media of new Set(SHIP_CATALOGUE.map(ship => ship.media))) {
    assert.deepEqual(hangarShips(media), SHIP_CATALOGUE.filter(ship => ship.media === media), media);
  }
});

test("Tous : chaque ShipId est sur la page annoncée dans l’ordre du hangar", () => {
  const all = hangarShips("all");
  for (const [index, id] of expectedOrder.entries()) {
    const page = hangarPageForShip(all, id);
    assert.equal(page, Math.floor(index / SHIP_CATALOGUE_PAGE_SIZE), id);
    const start = page * SHIP_CATALOGUE_PAGE_SIZE;
    assert.ok(all.slice(start, start + SHIP_CATALOGUE_PAGE_SIZE).some(ship => ship.id === id), id);
  }
});

test("l’ouverture et le recalage suivent la coque active, même si elle a changé de page", () => {
  for (const id of FLAGSHIP_HULL_IDS) {
    assert.deepEqual(hangarSelection(id), { media: "flagship", inspectedShipId: id });
  }
  for (const id of otherIds) {
    assert.deepEqual(hangarSelection(id), { media: "all", inspectedShipId: id });
  }
  // L’ancienne page du catalogue ne contient plus ce vaisseau dans « Tous ».
  const { media, inspectedShipId } = hangarSelection("game-preserve-ship");
  assert.equal(hangarPageForShip(SHIP_CATALOGUE, inspectedShipId), 0);
  assert.equal(hangarPageForShip(hangarShips(media), inspectedShipId), 1);
});

test("les annexes, variantes et autres vaisseaux n’empruntent pas la fiche de la classique", () => {
  for (const id of [...otherIds, "inconnu"]) assert.equal(flagshipHangarCard(id), null, id);
});

test("la fiche indique les mètres, la référence et les cinq écarts signés sans erreur d’arrondi", () => {
  const [classic, wolf, feral, kwei] = FLAGSHIP_HULL_IDS.map(flagshipHangarCard);
  assert.equal(classic.dimensions, "longueur 12 m · largeur 7,4 m · hauteur 3,6 m");
  assert.equal(kwei.dimensions, "longueur 15 m · largeur 12 m · hauteur 5 m");
  assert.deepEqual(classic.flight.map(([, value]) => value), Array(5).fill("référence"));
  assert.deepEqual(wolf.flight, [
    ["Poussée", "+8 %"], ["Virage", "+20 %"], ["Traînée", "-10 %"],
    ["Vol stationnaire", "-8 %"], ["Masse", "-20 %"],
  ]);
  assert.deepEqual(feral.flight.map(([, value]) => value), ["-14 %", "+4 %", "+14 %", "+20 %", "+6 %"]);
  assert.deepEqual(kwei.flight.map(([, value]) => value), ["+20 %", "-14 %", "+8 %", "+10 %", "+18 %"]);
});

test("chaque mot-clé de la fiche V1 et chaque couleur de cabine ont un libellé français visible", () => {
  for (const { id, label, silhouette, cockpit, interior, flightNote } of source.hulls) {
    const card = flagshipHangarCard(id);
    assert.equal(card.label, label);
    assert.equal(card.flightNote, flightNote);
    const terms = {
      silhouette: silhouette.features,
      cockpit: [cockpit.seat, ...cockpit.displays, ...cockpit.props],
      interior: [interior.theme, interior.light, interior.wall, interior.floor, ...interior.props],
    };
    for (const [section, keys] of Object.entries(terms)) {
      for (const key of keys) {
        const translation = FLAGSHIP_HANGAR_LABELS[key];
        assert.ok(translation?.trim(), `${id} : traduction absente pour ${key}`);
        assert.ok(card[section].includes(translation), `${id} : ${key} absent de ${section}`);
        assert.ok(!card[section].includes(key), `${id} : mot-clé brut ${key}`);
      }
    }
  }
  assert.match(flagshipHangarCard("wolf-ship").cockpit, /siège individuel à dossier haut/);
  assert.match(flagshipHangarCard("kwei-ship").cockpit, /fauteuil de commandement/);
});
