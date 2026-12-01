// V224 — prompts Codex des 30 terrains de prologue (O1–O5, M01–M06) + 3 épilogues R2-M060, générés depuis les plans V219.
// Usage : node --experimental-strip-types scripts/gen-prologue-terrain-prompts-v224.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const L = homeworldSceneSsrV78().load("app/game/systems/originPrologueLayoutsV219.ts").ORIGIN_PROLOGUE_LAYOUTS_V219;
const S = homeworldSceneSsrV78().load("app/game/systems/originProloguesV219.ts");

const STYLE = "Pixel-art 2,5D vu de trois quarts haut (angle 35°), design original propre au projet (aucune reprise d'un film ou d'un jeu existant), " +
  "architecture yautja du Homeworld du projet : pierre volcanique sombre, os sculptés, métal patiné, lueurs ambre et vert froid ; lumière du haut-gauche ; palette de la bible art ; aucun texte, aucun personnage.";
const HAZ = { "O1-M02": "chaleur du four (dalles rougeoyantes)", "O1-M04": "jarres brûlantes fumantes", "O2-M06": "rafales de vent (poussière soulevée)",
  "O3-M01": "dalles fissurées qui s'affaissent", "O3-M02": "jets de vapeur intermittents", "O3-M03": "planches de pont suspendu qui tanguent",
  "O3-M04": "gravats qui tombent du plafond effondré", "O4-M01": "sacs d'entraînement suspendus qui balancent", "O5-M01": "poutre mobile basculante" };

function prompt(id, l) {
  const w = l.rows[0].length, h = l.rows.length;
  const walls = l.rows.join("").split("").filter(c => c === "#").length;
  const objects = Object.entries(l.objects).map(([k, o]) => k + " = " + o.label + (o.forbidden ? " (à NE PAS toucher, visuellement distinct)" : "")).join(" ; ");
  const patrols = Object.values(l.patrols ?? {}).map(p => p.label).join(", ");
  const gates = /[=+]/.test(l.rows.join("")) ? " Passages fermés (=, +) : grille, porte ou corde relevée, avec une version « ouverte »." : "";
  const scene = S.prologueSceneV219(id);
  return { id, size: { cols: w, rows: h, tile: 64, px: [w * 64, h * 64 + 96] },
    output: { background: "art-source/v224-prologue-terrains/" + id + "-fond.png", props: "art-source/v224-prologue-terrains/" + id + "-props.png" },
    layout: l.rows,
    prompt: STYLE + " Terrain « " + (scene?.title ?? id) + " » (" + id + ") : " + (scene?.situation ?? l.brief) +
      " Grille de " + w + " × " + h + " cases de 64 px, lisible en jeu : suivre exactement ce plan (S départ, G arrivée, # mur ou obstacle infranchissable — " + walls + " cases, . sol praticable" +
      (l.rows.join("").includes("~") ? ", ~ " + (HAZ[id] ?? "danger rythmé") + " (deux états : calme / actif)" : "") + ")." + gates +
      " Objets à poser sur leurs cases, en planche de props séparée (fond transparent, 64×64 chacun) : " + objects + "." +
      (patrols ? " Éléments mobiles à prévoir en sprites séparés 4 directions : " + patrols + "." : "") +
      " Repère d'arrivée discret (sol marqué), pas d'interface dessinée." };
}
const ids = [...["O1", "O2", "O3", "O4", "O5"].flatMap(o => S.prologueMissionIdsV219(o)), "R2-M060-partir", "R2-M060-accueillir", "R2-M060-transmettre"];
const out = ids.map(id => prompt(id, L[id]));
mkdirSync("art-source/v224-prologue-terrains", { recursive: true });
writeFileSync("art-source/v224-prologue-terrains/PROMPTS_V224.json", JSON.stringify({ style: STYLE, prompts: out }, null, 1) + "\n");
let md = "# V224 · Prompts Codex — terrains des prologues de voie (O1–O5) et épilogues R2-M060\n\n" +
  "Générés par `scripts/gen-prologue-terrain-prompts-v224.mjs` depuis les plans jouables V219/V222 (`app/game/systems/originPrologueLayoutsV219.ts`). " +
  "Chaque terrain : un fond (`-fond.png`, " + "grille × 64 px + 96 px de ciel/arrière-plan) et une planche de props (`-props.png`). Les plans sont « proposés ».\n\n" +
  "**Style commun :** " + STYLE + "\n\n";
for (const p of out) md += "## " + p.id + "\n\n```\n" + p.layout.join("\n") + "\n```\n\n" + p.prompt + "\n\nSorties : `" + p.output.background + "`, `" + p.output.props + "`\n\n";
writeFileSync("docs/art/v224-prompts-codex-terrains-prologues.md", md);
console.log(out.length + " prompts");
