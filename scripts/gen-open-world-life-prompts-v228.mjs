// V228 — prompts Codex des zones vivantes (prédateurs, lieux, voyageurs, pillards), générés depuis openWorldLifeV227.
// Usage : node --experimental-strip-types scripts/gen-open-world-life-prompts-v228.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const L = homeworldSceneSsrV78().load("app/game/systems/openWorldLifeV227.ts");
const W = homeworldSceneSsrV78().load("app/game/systems/homeworldOpenWorldV225.ts");
const ORIGINAL = "Design entièrement original propre au projet « Yautja : La Longue Chasse » (aucune reprise d’un film, d’une BD, d’un jouet ou d’un jeu existant) ; ";
const TOP = "pixel-art vue de dessus inclinée (3/4 haut, 60°) cohérente avec le monde ouvert V225, lumière du haut-gauche, ombre douce, fond transparent, aucun texte. ";
const STATES = {
  burrow: "états : sous le sable (bosse qui se déplace), tremblement (sol fissuré, 4 images), jaillissement (6 images), attaque, blessé qui replonge",
  ambush: "états : caché dans le décor (silhouette à peine visible), bond d’embuscade (6 images), attaque, fuite blessée",
  pack: "états : course en groupe, encerclement, morsure, fuite ; prévoir 3 variantes de taille pour la meute",
  dive: "états : planement haut (ombre au sol seule), piqué (6 images), frappe, remontée",
  submerged: "états : sous l’eau (lueurs qui s’éteignent), émergence, attaque, retour sous l’eau",
  camp: "états : au camp (assis, garde), alerte, charge, combat, fuite",
  surge: "effet : la mer se retire (8 images) puis déferle (8 images), écume, zone de danger lisible",
  "herd-guard": "états : broute, menace (gratte le sol), charge, combat, retour à la harde",
};
const out = [];
for (const e of L.LIFE_ENEMIES_V227) {
  const region = W.openRegionV225(e.region).name;
  out.push({ group: "menaces", id: e.id, output: "art-source/v228-zones-vivantes/menaces/" + e.id + ".png",
    prompt: ORIGINAL + TOP + "Menace « " + e.label + " » de la région « " + region + " » du monde natal yautja (" + (e.count > 1 ? "groupe de " + e.count : "solitaire") + ", taille de 96 à 192 px selon l’espèce). Signe annonciateur à rendre visible : « " + e.warning + " ». 8 directions ; " + STATES[e.behavior] + "." });
}
for (const p of L.LIFE_POIS_V227) {
  out.push({ group: "lieux", id: p.id, output: "art-source/v228-zones-vivantes/lieux/" + p.id + ".png",
    prompt: ORIGINAL + TOP + "Lieu « " + p.label + " » (" + p.kind + ") dans la région « " + W.openRegionV225(p.region).name + " », 384×384, architecture yautja du clan régional (pierre, os, métal patiné, bannières), lisible de loin ; " +
      (p.kind === "village" || p.kind === "camp" ? "feu ou abri où l’on se repose, 2 à 4 habitants en sprites séparés (repos, travail, salut)" : p.kind === "cache" ? "objet ou épave à fouiller, version fouillée" : p.kind === "vigie" ? "tour ou point haut, version de nuit" : "autel ou monument, lueur rituelle") + ". Ambiance : « " + p.line + " »" });
}
for (const t of L.LIFE_TRAVELLERS_V227)
  out.push({ group: "voyageurs", id: t.id, output: "art-source/v228-zones-vivantes/voyageurs/" + t.id + ".png",
    prompt: ORIGINAL + TOP + "Voyageurs de route « " + t.label + " » (clan de la région « " + W.openRegionV225(t.region).name + " ») : 2 à 3 Yautja originaux avec leur charge ou monture de bât, 8 directions, marche, arrêt pour parler (geste), 96×96." });
out.push({ group: "voyageurs", id: "pillards-bad-blood", output: "art-source/v228-zones-vivantes/voyageurs/pillards.png",
  prompt: ORIGINAL + TOP + "Pillards Bad Blood du monde natal : deux renégats yautja originaux, armures dépareillées et trophées volés, sur engins légers bricolés ; 8 directions, poursuite, abordage du convoi, chute. 128×128." });
mkdirSync("art-source/v228-zones-vivantes", { recursive: true });
writeFileSync("art-source/v228-zones-vivantes/PROMPTS_V228.json", JSON.stringify({ prompts: out }, null, 1) + "\n");
let md = "# V228 · Prompts Codex — zones vivantes du monde ouvert\n\nGénérés par `scripts/gen-open-world-life-prompts-v228.mjs` depuis `app/game/systems/openWorldLifeV227.ts`. " + out.length + " prompts. Designs originaux uniquement.\n\n";
for (const g of ["menaces", "lieux", "voyageurs"]) {
  const list = out.filter(p => p.group === g);
  md += "## " + g + " (" + list.length + ")\n\n" + list.map(p => "### " + p.id + "\n\n" + p.prompt + "\n\nSortie : `" + p.output + "`\n").join("\n") + "\n";
}
writeFileSync("docs/art/v228-prompts-codex-zones-vivantes.md", md);
console.log(out.length);
