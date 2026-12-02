// V226 — prompts Codex : monde ouvert du monde natal (10 régions), chenil (chiens), recrues du cercle (sidekicks),
// véhicules et montures en vue de dessus 8 directions, hardes. Designs originaux du projet uniquement.
// Usage : node --experimental-strip-types scripts/gen-companions-vehicles-prompts-v226.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const W = homeworldSceneSsrV78().load("app/game/systems/homeworldOpenWorldV225.ts");
const M = homeworldSceneSsrV78().load("app/game/systems/mobility/catalogue.ts");
const H = homeworldSceneSsrV78().load("app/game/systems/huntingHoundsV147.ts");
const CREW = homeworldSceneSsrV78().load("app/game/systems/clanShipCrewNames.ts").CLAN_SHIP_CREW_NAMES;
const companions = JSON.parse(readFileSync("app/game/data/companionCatalogueV56.json", "utf8")).entries;

const ORIGINAL = "Design entièrement original propre au projet « Yautja : La Longue Chasse » : ne reproduire aucun personnage, véhicule, jouet, créature ou décor d’un film, d’une BD ou d’un jeu existant ; ";
const TOP = "pixel-art, vue de dessus légèrement inclinée (3/4 haut, 60°) cohérente avec le monde ouvert V225, lumière du haut-gauche, ombre portée douce au sol, fond transparent, aucun texte. ";
const DIRS = "8 directions (N, NE, E, SE, S, SO, O, NO)";
const out = [];
const add = (group, id, prompt, output, extra = {}) => out.push({ group, id, prompt, output, ...extra });

// 1. Monde ouvert : terrains, routes, portes, capitale, dangers.
for (const r of W.OPEN_REGIONS_V225) {
  add("monde-ouvert", "terrain-" + r.id, ORIGINAL + TOP.replace("fond transparent, ", "") +
    "Jeu de tuiles 64×64 raccordables pour la région « " + r.name + " » du monde natal yautja (couleur dominante " + r.color + ") : 8 tuiles de sol, 4 transitions vers la région voisine, " +
    "6 obstacles infranchissables à la bonne échelle (rochers, piliers, troncs ou éboulis selon la région, rayon 26 à 66 px), 4 décors praticables (herbes, cendres, givre, débris)" +
    (r.hazard ? ", et le danger « " + r.hazard.label + " » en deux états (calme / actif, 4 images d’animation)" : "") + ". Architecture et marques yautja originales (pierre sombre, os gravés, métal patiné).",
    "art-source/v226-monde-ouvert/terrain-" + r.id + ".png");
  add("monde-ouvert", "porte-" + r.id, ORIGINAL + TOP + "Porte de région monumentale vers « " + r.name + " » (256×256), arche yautja de pierre et d’os, bannière du clan régional, lisible de loin.",
    "art-source/v226-monde-ouvert/porte-" + r.id + ".png");
}
add("monde-ouvert", "route-capitale", ORIGINAL + TOP + "Tuiles de route de clan dallée (droite, courbe, croisement, raccord à la terre) et de sentier de frontière balisé de cairns (ouvert / fermé par une herse d’os), 64×64.", "art-source/v226-monde-ouvert/routes-sentiers.png");
add("monde-ouvert", "capitale-pourtour", ORIGINAL + TOP + "Pourtour de la capitale vu de dessus (1300×1300) : remparts circulaires, porte des Forges (sortie des convois), Salle des trophées, Chenil des Pisteurs, aire de chargement.", "art-source/v226-monde-ouvert/capitale-pourtour.png");
for (const v of W.OPEN_CONVOYS_V225) add("monde-ouvert", "convoi-" + v.id, ORIGINAL + TOP + "Poste de chargement / livraison du convoi « " + v.label + " » (192×192) : caisses yautja, arrimages, charge de " + v.kg + " kg lisible.", "art-source/v226-monde-ouvert/convoi-" + v.id + ".png");

// 2. Hardes du monde natal.
for (const h of W.OPEN_HERDS_V225.filter((x, i, a) => a.findIndex(y => y.name === x.name) === i))
  add("hardes", "harde-" + h.region, ORIGINAL + TOP + "Bête de harde « " + h.name + " » du monde natal (64×64), " + DIRS + ", cycles marche 6 images, fuite 6, à terre 1 ; silhouette lisible en groupe de 3 à 5.", "art-source/v226-hardes/" + h.region + ".png");

// 3. Chenil : chiens de chasse (aptitudes et ordres de la bible).
for (const c of companions) {
  if (c.id.startsWith("user-")) continue; // source fournie par l'utilisateur : pas de nouveau design généré ici.
  const apt = H.houndAptitudeV147(c.id);
  add("chenil", "chien-" + c.id, ORIGINAL + TOP + "Chien de chasse yautja « " + c.name + " » : " + c.description + " Aptitude : " + (apt ? H.HOUND_APTITUDES_V147[apt].label : "—") + ". " +
    "Planche 96×96 par image, " + DIRS + " : repos, trot, course, pister (museau au sol), rabattre (course latérale), attaquer (bond), blessé (boiterie), au pied ; plus un portrait 256×256 pour le Chenil des Pisteurs.",
    "art-source/v226-chenil/" + c.id + ".png");
}
for (const id of H.RESIDENT_HOUND_IDS_V147)
  add("chenil", "chien-" + id, ORIGINAL + TOP + "Chien résident du chenil « " + id + " » (aptitude " + H.HOUND_APTITUDES_V147[H.houndAptitudeV147(id)].label + "), même planche que les autres chiens ; marque personnelle distincte.", "art-source/v226-chenil/" + id + ".png");

// 4. Recrues du cercle (sidekicks).
for (const [id, name] of Object.entries(CREW))
  add("recrues", "recrue-" + id, ORIGINAL + TOP + "Chasseur yautja recrue du cercle " + name + " : silhouette, armure et masque originaux propres au projet, distincts du joueur et des autres recrues (épithète traduite en motifs). " +
    "Planche 96×96, " + DIRS + " : marche, course, accroupi, signal d’alerte (bras levé), à dos de monture, à bord d’un engin ; plus un portrait 256×256.", "art-source/v226-recrues/" + id + ".png");

// 5. Véhicules et montures du catalogue, en vue de dessus pour le monde ouvert.
for (const d of M.MOBILITY_CATALOGUE) {
  if (d.acquisitionMode === "non-pilotable") continue;
  add(d.kind === "mount" ? "montures" : "vehicules", d.id, ORIGINAL + TOP + (d.kind === "mount" ? "Monture" : "Engin") + " « " + d.name + " » (" + d.family + ", " + d.crew + ", " + d.dimensions + ") : " + d.silhouette +
    " Rôle : " + d.role + " Terrains : " + d.biomes.join(", ") + ". Échelle : 1 m = 8 px. " + DIRS + " ; " +
    (d.kind === "mount" ? "pas, trot, galop, charge, monté (cavalier yautja générique), monté avec chargement." : "à l’arrêt, en marche, poussée (traînée lumineuse), chargé (caisses arrimées), endommagé (fumée).") +
    " Ne pas reproduire de produit dérivé existant : interpréter librement.", "art-source/v226-mobilite/" + String(d.index).padStart(2, "0") + "_" + d.id + "__topdown.png", { index: d.index });
}

mkdirSync("art-source/v226-compagnons-mobilite", { recursive: true });
writeFileSync("art-source/v226-compagnons-mobilite/PROMPTS_V226.json", JSON.stringify({ prompts: out }, null, 1) + "\n");
const groups = [...new Set(out.map(p => p.group))];
let md = "# V226 · Prompts Codex — monde ouvert, chenil, recrues, véhicules et montures\n\nGénérés par `scripts/gen-companions-vehicles-prompts-v226.mjs` depuis les données du jeu (monde ouvert V225, catalogue de mobilité, chenil V147, cercle du vaisseau). " + out.length + " prompts. Tous demandent un design original : aucune reprise d’un film, d’un jouet ou d’un jeu. Le chien de la source utilisateur (`user-preddog-2018`) n’est pas regénéré.\n\n";
for (const g of groups) {
  const list = out.filter(p => p.group === g);
  md += "## " + g + " (" + list.length + ")\n\n";
  for (const p of list) md += "### " + p.id + "\n\n" + p.prompt + "\n\nSortie : `" + p.output + "`\n\n";
}
writeFileSync("docs/art/v226-prompts-codex-compagnons-vehicules.md", md);
console.log(groups.map(g => g + ":" + out.filter(p => p.group === g).length).join(" "), "total", out.length);
