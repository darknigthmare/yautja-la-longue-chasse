// V225 — rendu de recette : la traversée au départ des Forges puis en approche du Désert de Verre.
import { drawOpenWorldV225 } from "../app/game/HomeworldOpenWorldV225";
import { createOpenWorldV225, openRegionV225, stepOpenWorldV225 } from "../app/game/systems/homeworldOpenWorldV225";
const idle = { throttle: 0 as const, steer: 0 as const, brake: false, boost: false, interact: false };
let s = createOpenWorldV225("sand_skimmer", { convoy: "dunes-crossing", expeditions: { "glass-desert": 1, "ash-marches": 1 },
  companions: [{ kind: "hound", id: "breche", name: "Brèche", bond: 60 }, { kind: "recruit", id: "cold-trace", name: "Trace Froide", bond: 100 }] });
const target = openRegionV225("glass-desert").gate;
for (let i = 0; i < 60 * 40; i++) {
  const want = Math.atan2(target.y - s.y, target.x - s.x), d = Math.atan2(Math.sin(want - s.heading), Math.cos(want - s.heading));
  s = stepOpenWorldV225(s, { ...idle, throttle: 1, steer: Math.abs(d) < .05 ? 0 : d > 0 ? 1 : -1 }).state;
}
drawOpenWorldV225(document.getElementById("c") as HTMLCanvasElement, s);
