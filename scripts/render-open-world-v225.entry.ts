// V225/V227 — rendu de recette : traversée du Désert de Verre, tremblement d'un grand fouisseur, recrues et chien.
import { drawOpenWorldV225 } from "../app/game/HomeworldOpenWorldV225";
import { createOpenWorldV225, lifeAnchorV227, stepOpenWorldV225 } from "../app/game/systems/homeworldOpenWorldV225";
const idle = { throttle: 0 as const, steer: 0 as const, brake: false, boost: false, interact: false };
const a = lifeAnchorV227("glass-desert", { f: .18, side: 600 });
let s = createOpenWorldV225("sand_skimmer", { convoy: "dunes-crossing", expeditions: { "glass-desert": 1, "ash-marches": 1 },
  companions: [{ kind: "hound", id: "breche", name: "Brèche", bond: 60 }, { kind: "recruit", id: "cold-trace", name: "Trace Froide", bond: 100 }] });
s = { ...s, x: a.x + 260, y: a.y + 40, companions: s.companions.map((c, i) => ({ ...c, x: a.x + 360 + i * 40, y: a.y + 90 })) };
for (let i = 0; i < 130; i++) s = stepOpenWorldV225(s, idle).state;
drawOpenWorldV225(document.getElementById("c") as HTMLCanvasElement, s);
