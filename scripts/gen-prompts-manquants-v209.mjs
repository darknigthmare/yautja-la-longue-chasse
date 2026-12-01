/**
 * V209 — catalogue des prompts Codex encore manquants, généré depuis les données du jeu.
 * Usage : node --experimental-strip-types scripts/gen-prompts-manquants-v209.mjs
 * Sortie : docs/art/v209-prompts-codex-manquants.md
 */
import fs from "node:fs";
import { homeworldSceneSsrV78 } from "../tests/helpers/homeworld-scene-ssr-v78.mjs";
const qa = homeworldSceneSsrV78();
const { EARTH_FICHE_HUNT_CONTRACTS_V208 } = qa.load("app/game/systems/earthFieldHuntsFichesV208.ts");
const { WARP_TERRAIN_V207 } = qa.load("app/game/systems/warpRealtimeV207.ts");
const { MISSIONS } = qa.load("app/game/data.ts");
const decor = JSON.parse(fs.readFileSync("art-source/v19-missing/PROMPTS_V209.json", "utf8"));
const NEG = "text, logo, watermark, UI, frame, cropped, extra limbs, blurry, cartoon, anime";
const STYLE = "painterly realistic 2D game sprite, strict side profile, transparent background, consistent upper-left key light";
const ERA = { fjord: "Viking-age Norse lookout, 841 AD, wool tunic, round shield, torch", fortress: "Norse fortress gate guard, 9th century, spear and mail", cliff: "",
  harbor: "1715 Caribbean harbour watchman, tricorn, musket, lantern", plains: "1719 French fur trapper of the Great Plains (Prey, 2022), musket, fur coat",
  greyback: "pirate lantern bearer in a 1715 cove (Predator 2 Greyback flintlock lore), cutlass" };
const md = [];
md.push("# V209 — Prompts Codex manquants (générés)", "", "> 1er décembre 2026. Fidélité 1:1 à la franchise pour ce qui est connu (films, Predator: Hunting Grounds, comics) ; créations du projet sinon, signalées. Négatif commun : *" + NEG + "*.", "");
// A. Décor V19
const byBiome = decor.entries.reduce((a, e) => ((a[e.biome] ??= []).push(e), a), {});
md.push("## A. Décors V19 sans rendu natif (" + decor.missing + " / " + decor.total + ")", "", "Prompts complets (déjà rédigés dans le catalogue V19) : `art-source/v19-missing/PROMPTS_V209.json` — chemin source (`masterPath`, fond chroma) et chemin runtime pour chaque élément.", "", "| Biome | Planète | Éléments | Exemples |", "|---|---|---|---|");
for (const [b, list] of Object.entries(byBiome)) md.push("| " + b + " | " + list[0].planet + " | " + list.length + " | " + [...new Set(list.map(e => e.label.split(" — ")[0]))].slice(0, 5).join(", ") + " |");
// B. Cibles des chasses terrestres
md.push("", "## B. Cibles des 47 chasses terrestres (V208)", "", "Sprite de combat 384 × 384 (bêtes : 512 × 320), poses : idle, charge, garde, danger, fuite, à terre. Chemin : `public/game/earth/hunts/<contrat>/<pose>.webp`.", "", "| Contrat | Région | Cible | Prompt |", "|---|---|---|---|");
for (const c of EARTH_FICHE_HUNT_CONTRACTS_V208) {
  const beast = c.hunt.trophy.startsWith("Trophée signature ·") && !/chef|héritier|synthétique|élève/i.test(c.hunt.target);
  const who = beast ? "real-world " + c.hunt.target + " (" + c.region + "), wild animal, accurate anatomy" : "present-day human antagonist " + c.hunt.target + " in " + c.region + ", " + c.hunt.rule.toLowerCase();
  md.push("| " + c.hunt.sourceId + " | " + c.region + " | " + c.hunt.target + " | *" + who + ", {POSE}, " + STYLE + "* |");
}
// C. Sentinelles Warp
md.push("", "## C. Sentinelles d'époque du Warp (V207)", "", "| Scène | Sentinelle | Prompt |", "|---|---|---|");
for (const [k, t] of Object.entries(WARP_TERRAIN_V207)) for (const s of t.sentries) md.push("| " + k + " | " + s.label + " | *" + ERA[k] + ", patrolling, walking and alert poses, " + STYLE + "* |");
// D. Masques Brisés
const pit = fs.readFileSync("docs/the-pit/LES_MASQUES_BRISES_V1.md", "utf8");
const table = pit.slice(pit.indexOf("## Dix combattants"), pit.indexOf("### ", pit.indexOf("## Dix combattants")));
const rows = [...table.matchAll(/^\| ([^|]+) \| ([^|]+) \| ([^|]+) \|$/gm)].map(m => m.slice(1).map(x => x.trim())).filter(r => r[0] !== "Combattant" && !r[0].startsWith("---") && r.length === 3 && /^[A-ZÉ]/.test(r[0]) && r[2].startsWith("L"));
md.push("", "## D. The PIT — Les Masques Brisés (20 combattants)", "", "Création originale du projet (rivaux et héros Yautja). Profil droit (le combat de THE PIT est en vue latérale), animations idle, marche, garde, spéciaux, super, KO. Toile 256 × 384, sol 366.", "", "| Combattant | Rôle | Rival | Prompt |", "|---|---|---|---|");
for (const [name, role, rival] of rows) md.push("| " + name + " | " + role + " | " + rival + " | *original Yautja fighter " + name + ", " + role.toLowerCase() + " Broken Masks arena clan, cracked ceremonial biomask, {ANIMATION}, " + STYLE + "* ; rival *" + rival + ", rogue Yautja, darker trophies* |");
// E. VFX de boss et d'ambiance
md.push("", "## E. Effets de boss et d'ambiance des huit chasses", "", "Planches d'effets 1024 × 256 (8 images), additifs sur fond noir. Chemin : `public/game/vfx/v209/<planete>/<effet>.webp`.", "", "| Planète | Boss | Effets à produire |", "|---|---|---|");
for (const m of MISSIONS) md.push("| " + m.planetName + " | " + (m.boss?.name ?? m.boss?.label ?? "—") + " | ambiance (particules du biome), annonce d'attaque, impact, mort du boss, extraction |");
fs.writeFileSync("docs/art/v209-prompts-codex-manquants.md", md.join("\n") + "\n");
console.log(JSON.stringify({ decor: decor.missing, hunts: EARTH_FICHE_HUNT_CONTRACTS_V208.length, pit: rows.length, missions: MISSIONS.length }));
