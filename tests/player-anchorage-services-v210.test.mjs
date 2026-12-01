import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = p => readFileSync(new URL("../" + p, import.meta.url), "utf8");
test("V210 : l'Ancrage mis en service ouvre l'atelier, la galerie et le port d'attache du navire de clan", () => {
  const ui = read("app/game/PlayerAnchorage.tsx");
  assert.match(ui, /state\.commissioned && onService/);
  assert.match(ui, /data-anchorage-service=\{state\.position\}/);
  const client = read("app/game/GameClient.tsx");
  assert.match(client, /onService=\{service => service === "forge" \? openStationScreen\("armory", "deck"\) : service === "gallery" \? openStationScreen\("trophies", "deck"\) : go\("clan-ship"\)\}/);
});
