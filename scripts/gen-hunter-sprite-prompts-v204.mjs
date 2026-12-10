/**
 * V204 — génère le catalogue des prompts Codex des sprites du chasseur (corps nus et pièces par vue)
 * à partir du registre V187 (familles × vues) et des corpulences autorisées V180.
 * Usage : node --experimental-strip-types scripts/gen-hunter-sprite-prompts-v204.mjs
 * Sorties : art-source/v187/hunter-parts/PROMPTS_V204.json, docs/art/v204-prompts-codex-corps-pieces.md
 */
import fs from "node:fs";
import { FAMILY_VIEWS_V187, VIEW_CANVAS_V187, VIEW_GROUPS_V187, requiredViewsForFamilyV187, pieceAssetPathV187 } from "../app/game/hunterPartViewsV187.ts";
import { HUNTER_ALLOWED_BUILDS_V180 } from "../app/game/hunterCustomizationV180.ts";
import { MASK_ATTACHMENTS_V188, BELT_ITEM_KINDS_V188, BACKPACK_MODELS_V188 } from "../app/game/hunterAssembliesV188.ts";

const VIEW_TEXT = {
  SR: "strict right side profile, facing right", SL: "strict left side profile, facing left (drawn separately, not mirrored when asymmetric)",
  F: "front view, facing camera", B: "back view, facing away", F34R: "three-quarter front view turned right", F34L: "three-quarter front view turned left",
  B34R: "three-quarter back view turned right", B34L: "three-quarter back view turned left", T: "top-down zenithal view as seen from directly above",
  T25: "high-angle 45 degree isometric view", PF: "bust portrait front", P34: "bust portrait three-quarter", "CU-FACE": "close-up of the head",
  "CU-ARM": "close-up of the left forearm", "CU-BACK": "close-up of shoulders and upper back",
};
// Références 1:1 de la franchise par silhouette (sources : films, Predator: Hunting Grounds, bible V180/V185).
const MORPH = {
  classic: "classic Jungle Hunter Yautja (Predator, 1987), lean muscular build, mottled tan-green skin with dark spots",
  elder: "elder Yautja like Greyback (Predator 2, 1990), grey weathered skin, slightly stooped, long grey dreadlocks",
  super: "Super Predator / Berserker (Predators, 2010), very tall heavy frame, dark charcoal skin, broad shoulders",
  feral: "Feral Predator (Prey, 2022), wiry tall frame, darker green-brown skin, primal proportions",
  huntress: "female Yautja huntress (Predator: Hunting Grounds female body type), athletic frame, mottled skin",
  young: "young blood Yautja (Predator: Badlands, 2025, Dek), smaller adolescent proportions, lighter skin",
};
const BUILD = { lean: "lean tracker build", balanced: "balanced build", powerful: "powerful heavy musculature", colossal: "colossal oversized build" };
const FAMILY = {
  face: "unmasked Yautja head, four mandibles with tusks, deep-set eyes, crest ridges", skin: "skin tone and pattern swatch on the bare body",
  dreads: "Yautja predlocks (dreadlocks), length and volume variant", "dread-ornaments": "metal rings, bone beads and wraps on individual dreadlocks",
  biomask: "Yautja biomask, PHG shape variant, metallic with visor slits", "mask-surface": "biomask with painted warpaint and battle scars",
  "mask-lenses": "biomask lenses and tri-laser emitter, damage variants", plastron: "chest plate and strap harness", epaules: "single shoulder pauldron",
  dos: "back armor and backpack", plasmacaster: "shoulder plasmacaster on articulated arm", gauntlet: "wrist gauntlet with computer display",
  medicomp: "medicomp kit", wristblades: "wristblades housing with twin serrated blades", "shock-gauntlet": "Jotun shock gauntlet (PHG)",
  protheses: "cybernetic prosthetic limb (PHG Bionic)", brassards: "forearm bracers", pagne: "loincloth front and back flaps", tabard: "tabard, belt and hangers",
  cuissard: "thigh armor plate", genou: "knee guard", jambieres: "shin guards and boots", filet: "body fishnet mesh", trophees: "worn trophies, skulls and spines",
  cape: "cape and back cloth",
};
const NEG = "human anatomy, human face, modern clothing, text, logo, watermark, background scenery, cartoon, anime, chibi, blur, cropped, extra limbs";
const style = "2D game sprite, painterly realistic AAA style matching Predator: Hunting Grounds, neutral flat lighting with soft top key, transparent background, clean alpha edges";
const entries = [];
for (const [morph, builds] of Object.entries(HUNTER_ALLOWED_BUILDS_V180)) for (const build of builds) for (const view of requiredViewsForFamilyV187("body")) {
  const c = VIEW_CANVAS_V187[view];
  entries.push({ id: `body/${morph}-${build}/${view}`, task: "V187-06", family: "body", morph, build, view, canvas: `${c.width}x${c.height}`, anchor: c.anchor,
    path: `art-source/v187/hunter-parts/anatomie/${morph}-${build}/${view}/neutral_00_base.png`,
    prompt: `Bare Yautja body, no armor, no mask, only loincloth, ${MORPH[morph]}, ${BUILD[build]}, ${VIEW_TEXT[view]}, full body, feet on ground line at ${c.anchor}, ${style}`, negative: NEG });
}
const TASK = { biomask: "V187-07", dreads: "V187-07", epaules: "V187-07", dos: "V187-07", plasmacaster: "V187-07", cape: "V187-07",
  gauntlet: "V187-09", medicomp: "V187-09", wristblades: "V187-09", "shock-gauntlet": "V187-09", brassards: "V187-09",
  skin: "V187-10", "mask-surface": "V187-10", filet: "V187-10" };
for (const fam of FAMILY_VIEWS_V187) if (fam.familyId !== "body") for (const view of requiredViewsForFamilyV187(fam.familyId)) {
  const c = VIEW_CANVAS_V187[view];
  const sides = fam.asymmetric ? ["left", "right"] : [null];
  for (const side of sides) entries.push({ id: `${fam.familyId}${side ? "-" + side : ""}/${view}`, task: view === "T" || view === "T25" || view === "PF" || view === "P34" ? "V187-11" : TASK[fam.familyId] ?? "V187-08",
    family: fam.familyId, side, view, canvas: `${c.width}x${c.height}`, anchor: c.anchor, zones: fam.zones,
    path: pieceAssetPathV187({ slot: fam.familyId, pieceId: "{pieceId}" }, view, "idle", 0, "base").replace(/^\/game\/assets\/v187\/actors\/yautja\/hunter/, "art-source/v187/hunter-parts"),
    prompt: `Isolated Yautja ${FAMILY[fam.familyId]}${side ? " for the " + side + " side of the body" : ""}, {PIECE: exact PHG/film name and design}, ${VIEW_TEXT[view]}, positioned as worn on the classic balanced body template, ${style}`,
    negative: NEG, colorMask: "deliver zones.png: R=primary, G=secondary, B=accent, A=emissive" });
}
// V188-06 — sous-pièces composées (vues de forge et de profil).
const SUB = [
  ...["caster-base", "caster-articulation", "caster-segment-barrel", "caster-segment-muzzle"].map(id => [id, "plasmacaster sub-part: " + id.replace("caster-", "").replace("-", " ") + ", AVP/PHG plasmacaster design"]),
  ["wristblade-housing", "wristblade housing box without blades"], ["wristblade-blade", "single serrated wristblade, extension frames retracted/extending/extended"],
  ...BACKPACK_MODELS_V188.map(m => ["backpack-" + m.id, "Yautja backpack model " + m.id + (m.openable ? ", closed and open states with visible inner compartments" : "")]),
  ...MASK_ATTACHMENTS_V188.map(m => ["mask-" + m.id, "biomask attachment " + m.id.replace(/-/g, " ") + " (" + m.kind + ")"]),
  ...BELT_ITEM_KINDS_V188.map(k => ["belt-" + k, "belt-worn item: " + k]),
];
for (const [id, text] of SUB) for (const view of ["SR", "SL", "F", "B", "CU-BACK"]) {
  const c = VIEW_CANVAS_V187[view];
  entries.push({ id: "sub/" + id + "/" + view, task: "V188-06", family: "assembly", view, canvas: c.width + "x" + c.height, anchor: c.anchor,
    path: "art-source/v187/hunter-parts/assemblies/" + id + "/" + view + "/idle_00_base.png",
    prompt: "Isolated Yautja " + text + ", " + VIEW_TEXT[view] + ", scaled to the classic balanced body template, " + style, negative: NEG,
    colorMask: "deliver zones.png: R=primary, G=secondary, B=accent, A=emissive" });
}
fs.mkdirSync("art-source/v187/hunter-parts", { recursive: true });
fs.writeFileSync("art-source/v187/hunter-parts/PROMPTS_V204.json", JSON.stringify({ generated: "2026-12-01", count: entries.length, entries }, null, 1));
const byTask = entries.reduce((a, e) => (a[e.task] = (a[e.task] ?? 0) + 1, a), {});
let md = `# V204 — Prompts Codex : corps nus et pièces du chasseur par vue\n\n> Généré par \`scripts/gen-hunter-sprite-prompts-v204.mjs\` depuis le registre V187 et les corpulences V180. ${entries.length} prompts ; données complètes : \`art-source/v187/hunter-parts/PROMPTS_V204.json\`.\n> Fidélité : silhouettes et pièces 1:1 avec la franchise (films, Predator: Hunting Grounds) ; remplacer {PIECE} par le nom et le design exacts de la pièce PHG (onglet V187_PHG_Noms). Une pièce asymétrique est dessinée de chaque côté, jamais en miroir.\n> Statut à la livraison : \`generated\` ; passage à \`art-reviewed\` après comparaison à la source (règle V180 §10).\n\n## Volume par tâche\n\n| Tâche | Prompts |\n|---|---|\n${Object.entries(byTask).map(([k, v]) => `| ${k} | ${v} |`).join("\n")}\n\n## Négatif commun\n\n${NEG}\n\n## Corps nus (V187-06) — gabarits\n\n| Silhouette | Corpulences | Référence 1:1 |\n|---|---|---|\n${Object.entries(HUNTER_ALLOWED_BUILDS_V180).map(([m, b]) => `| ${m} | ${b.join(", ")} | ${MORPH[m]} |`).join("\n")}\n\n## Pièces — gabarits par famille\n\n| Famille | Vues obligatoires | Asymétrique | Description |\n|---|---|---|---|\n${FAMILY_VIEWS_V187.filter(f => f.familyId !== "body").map(f => `| ${f.familyId} | ${requiredViewsForFamilyV187(f.familyId).join(" ")} | ${f.asymmetric ? "oui" : "non"} | ${FAMILY[f.familyId]} |`).join("\n")}\n\n## Exemple complet\n\n\`\`\`\n${entries[0].prompt}\nNégatif : ${NEG}\nFichier : ${entries[0].path} (${entries[0].canvas})\n\`\`\`\n`;
fs.writeFileSync("docs/art/v204-prompts-codex-corps-pieces.md", md);
console.log(JSON.stringify({ count: entries.length, byTask, views: Object.keys(VIEW_GROUPS_V187).length }));
