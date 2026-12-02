// V230 — prompts Codex du bestiaire régional V229 (40 espèces) et des patrouilles de clan. Designs originaux uniquement.
// Usage : node --experimental-strip-types scripts/gen-bestiary-prompts-v230.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const L = homeworldSceneSsrV78().load("app/game/systems/openWorldLifeV227.ts");
const W = homeworldSceneSsrV78().load("app/game/systems/homeworldOpenWorldV225.ts");
const ORIGINAL = "Créature entièrement originale du monde natal yautja du projet « Yautja : La Longue Chasse » : ne reproduire aucune créature de film, de BD ou de jeu (pas de xénomorphe, pas de chien de film) ; ";
const TOP = "pixel-art vue de dessus inclinée (3/4 haut, 60°) comme le monde ouvert V225, lumière du haut-gauche, ombre douce, fond transparent, aucun texte. ";
const SIZE = { commun: "96×96", meute: "64×64 (3 variantes de taille)", "élite": "160×160", "nommé": "224×224, silhouette unique et mémorable, marques du clan qui l'a nommée" };
const out = [];
for (const [region, list] of Object.entries(L.BESTIARY_V229)) for (const sp of list)
  out.push({ group: region, id: sp.key, output: "art-source/v230-bestiaire/" + region + "/" + sp.key + ".png",
    prompt: ORIGINAL + TOP + "« " + sp.label + " » (" + sp.tier + ") de la région « " + W.openRegionV225(region).name + " », taille " + SIZE[sp.tier] + ". Signe annonciateur visible : « " + sp.warning + " ». " +
      "Comportement « " + sp.behavior + " » : 8 directions, repos ou caché, alerte, attaque, blessé qui fuit, à terre" + (sp.capturable ? ", pris au filet (filet yautja lumineux)" : "") +
      ". Parties récupérables lisibles : " + sp.materials.join(", ") + "." + (sp.tier === "élite" || sp.tier === "nommé" ? " Planche séparée du trophée (crâne nettoyé, 128×128) pour la Salle des trophées." : "") });
for (const p of L.CLAN_PATROLS_V229)
  out.push({ group: "patrouilles", id: p.id, output: "art-source/v230-bestiaire/patrouilles/" + p.id + ".png",
    prompt: "Design original propre au projet ; " + TOP + "Patrouille de trois guerriers yautja du clan de la région « " + W.openRegionV225(p.region).name + " » (armures, couleurs et marques du clan régional de la bible, distinctes du joueur), 96×96, 8 directions : marche, course, combat contre une bête, salut au joueur." });
mkdirSync("art-source/v230-bestiaire", { recursive: true });
writeFileSync("art-source/v230-bestiaire/PROMPTS_V230.json", JSON.stringify({ prompts: out }, null, 1) + "\n");
let md = "# V230 · Prompts Codex — bestiaire régional et patrouilles\n\nGénérés par `scripts/gen-bestiary-prompts-v230.mjs` depuis `BESTIARY_V229`. " + out.length + " prompts ; créatures et guerriers originaux.\n\n";
for (const g of [...new Set(out.map(p => p.group))]) md += "## " + g + "\n\n" + out.filter(p => p.group === g).map(p => "### " + p.id + "\n\n" + p.prompt + "\n\nSortie : `" + p.output + "`\n").join("\n") + "\n";
writeFileSync("docs/art/v230-prompts-codex-bestiaire.md", md);
console.log(out.length);
