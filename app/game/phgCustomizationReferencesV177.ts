/**
 * V177 — sourced Predator: Hunting Grounds (PHG) body/cosmetic audit.
 * This is an appearance reference and a safe nearest-morph fallback, not a
 * library of extracted PHG meshes or 1:1 approved sprites.
 *
 * Source classes are distinct from biological "races": do not relabel
 * Hunter/Scout/Berserker, DLC characters, cybernetics or NECA figures as species.
 */
import type { HunterAppearance, HunterBodyMorphId } from "./types";
import { hunterBuildAllowedV180 } from "./hunterCustomizationV180";

const S = {
  base: "https://blog.playstation.com/2020/03/24/predator-hunting-grounds-trial-weekend-overview/",
  official: "https://predator.illfonic.com/",
  feral: "https://forum.predator.illfonic.com/t/patch-notes-3-0-0/33939",
  feralSpear: "https://forum.predator.illfonic.com/t/patch-notes-3-0-2-hotfix/34115",
  anubis: "https://forum.predator.illfonic.com/t/patch-notes-3-2-0/36078",
  hunting3: "https://forum.predator.illfonic.com/t/hunting-party-dlc-pack-3/29879",
  dlc: "https://predator.illfonic.com/",
  patch208: "https://forum.predator.illfonic.com/t/patch-notes-2-08/15883",
  patch219: "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975",
  patch239: "https://forum.predator.illfonic.com/t/patch-notes-2-39/27316",
  patch240: "https://forum.predator.illfonic.com/t/patch-notes-2-40/28174",
  patch242: "https://forum.predator.illfonic.com/t/patch-notes-2-42/28894",
  gladiator: "https://forum.predator.illfonic.com/t/gladiator-predator-is-here/34743",
  exalted: "https://forum.predator.illfonic.com/t/exalted-predator-is-here/36265",
  witch: "https://forum.predator.illfonic.com/t/the-witch-predator-has-arrived/36352",
  oni: "https://forum.predator.illfonic.com/t/oni-predator-is-here/36985",
  jotun: "https://forum.predator.illfonic.com/t/the-jotun-predator-has-arrived/37412",
  father: "https://forum.predator.illfonic.com/t/the-father-predator-joins-the-hunt/37649",
} as const;

export interface PhgBodyReferenceV177 {
  readonly id: string;
  readonly label: string;
  readonly closestRuntimeMorph: HunterBodyMorphId;
  readonly silhouette: "agile" | "balanced" | "heavy" | "elder" | "feral" | "augmented";
  readonly sourceUrl: string;
  readonly productionNote: string;
  /** Always a stand-in until class-specific front/back/animation plates pass visual QA. */
  readonly visualStatus: "approximate-existing-body";
}

/** A class-specific shape does not prove a separate Yautja species. */
const body = (
  id: string, label: string, closestRuntimeMorph: HunterBodyMorphId,
  silhouette: PhgBodyReferenceV177["silhouette"], sourceUrl: string, productionNote: string,
): PhgBodyReferenceV177 => ({
  id, label, closestRuntimeMorph, silhouette, sourceUrl, productionNote,
  visualStatus: "approximate-existing-body",
});

/**
 * Six base body/class combinations + 28 other visual references, through 2026-04-28.
 * Male/female here is the game's base model choice, not a lock on customization.
 * Body art for the PHG classes below has NOT been imported or verified 1:1.
 */
export const PHG_BODY_REFERENCES_V177: readonly PhgBodyReferenceV177[] = Object.freeze([
  body("hunter-m", "Hunter — modèle masculin", "classic", "balanced", S.base, "Base équilibrée ; affiner torse, nuque et hanches sur vues PHG"),
  body("hunter-f", "Hunter — modèle féminin", "huntress", "balanced", S.base, "Retrouver gabarit de chasseuse sans imposer une armure"),
  body("scout-m", "Scout — modèle masculin", "young", "agile", S.base, "Un Scout adulte est plus élancé qu'un Young Blood : plaque dédiée nécessaire"),
  body("scout-f", "Scout — modèle féminin", "huntress", "agile", S.base, "Silhouette Scout féminine distincte de la Huntress générale"),
  body("berserker-m", "Berserker — modèle masculin", "super", "heavy", S.base, "Le Super Predator n'est pas anatomiquement le Berserker PHG"),
  body("berserker-f", "Berserker — modèle féminin", "huntress", "heavy", S.base, "Manque une morphologie lourde féminine ; ne pas étirer la Huntress"),
  body("jungle-hunter-87", "Jungle Hunter '87", "classic", "balanced", S.official, "Refaire anatomie, visage et casque depuis le personnage, non le seul plastron"),
  body("city-hunter-97", "City Hunter '97", "classic", "balanced", S.official, "Contrôler tête, mandibules et bassin, séparément du biomask"),
  body("elder", "Elder / Greyback", "elder", "elder", S.patch219, "Conserver la stature d'ancien et les predlocks distincts"),
  body("alpha", "Alpha Predator", "elder", "elder", S.patch219, "Tête et proportions Alpha dédiées ; corps Elder provisoire"),
  body("samurai", "Samurai", "classic", "balanced", S.official, "Armure et silhouette Samurai ne doivent pas être fusionnées"),
  body("viking", "Viking", "super", "heavy", S.official, "Gabarit imposant + épaules et chevelure propres"),
  body("valkyrie", "Valkyrie", "huntress", "balanced", S.official, "Épaules et casque Valkyrie distincts"),
  body("cleopatra", "Cleopatra", "huntress", "balanced", S.official, "Silhouette, ornementation et bijoux égyptiens distincts"),
  body("amazon", "Amazon", "huntress", "heavy", S.official, "Morphologie robuste propre, non simple recoloration"),
  body("pirate", "Pirate", "classic", "balanced", S.official, "Costume asymétrique et tête indépendants"),
  body("exiled", "Exiled", "classic", "agile", S.official, "Texture et armure insulaire / chaînes séparées du corps"),
  body("mr-black", "Mr. Black", "super", "heavy", S.official, "Tête Super Predator spécifique + grand biomask"),
  body("falconer", "Falconer", "young", "agile", S.official, "Corpulence Super Predator plus fine que Mr. Black"),
  body("captured", "Captured", "classic", "balanced", S.official, "Ne pas confondre masque et silhouette du prisonnier"),
  body("wolf", "Wolf", "elder", "elder", S.official, "Vieillissement, cicatrices faciales, asymétrie de l'armure"),
  body("emissary", "Emissary", "classic", "balanced", S.official, "Équipement inspiré de l'armée humaine, anatomie distincte"),
  body("bionic", "Bionic", "super", "augmented", S.patch242, "Séparer prothèse, attaches, bras sain et asymétrie"),
  body("scar", "Scar", "young", "balanced", S.hunting3, "Gabarit AVP adulte jeune et visage sans masque"),
  body("celtic", "Celtic", "super", "heavy", S.hunting3, "Gros plastron AVP et proportions tête/épaules propres"),
  body("chopper", "Chopper", "young", "balanced", S.hunting3, "Visage et casque AVP spécifiques"),
  body("feral", "Feral", "feral", "feral", S.feral, "Origine et proportions de Prey ; conserver sans casque"),
  body("gladiator", "Gladiator", "super", "heavy", S.gladiator, "Carrure d'arène, armure inspirée du spectacle humain"),
  body("anubis", "Anubis", "elder", "elder", S.anubis, "Ancien de lignée cérémonielle ; masque et Eye of Ra indépendants"),
  body("exalted", "Exalted", "huntress", "agile", S.exalted, "Morphologie jeune et armes jumelles distinctes"),
  body("witch", "Witch", "huntress", "agile", S.witch, "Scout féminine à matériaux os et peau, pas une espèce"),
  body("oni", "Oni", "young", "agile", S.oni, "PHG décrit explicitement une forme élancée et discrète"),
  body("jotun", "Jotun / Grendel", "super", "augmented", S.jotun, "Prothèse de main confirmée ; main et Shock Gauntlet séparés"),
  body("father", "Father", "elder", "elder", S.father, "Chef ancien ; ne pas présumer d'une identité hors PHG"),
]);

export function phgBodyReferenceV177(value: unknown): PhgBodyReferenceV177 | undefined {
  return typeof value === "string" ? PHG_BODY_REFERENCES_V177.find(item => item.id === value) : undefined;
}

/** Only swaps the existing six-morph runtime plate; it does not fabricate PHG pixels. */
export function applyPhgBodyReferenceV177(appearance: HunterAppearance, id: string): HunterAppearance {
  if (id === "") {
    return { ...appearance, presetId: "custom", phgBodyReferenceIdV177: undefined };
  }
  const reference = phgBodyReferenceV177(id);
  if (!reference) return appearance;
  const next: HunterAppearance = { ...appearance, presetId: "custom",
    bodyMorphId: reference.closestRuntimeMorph, phgBodyReferenceIdV177: reference.id };
  // The chosen PHG identity replaces a previously selected film / figure profile.
  delete next.morphologyProfileIdV185;
  // An explicit valid native reference must actually replace the modular body
  // that would otherwise hide its rig and invalidate the reference on reload.
  delete next.userVariant;
  // Keep the draft and persisted appearance on the same supported anatomy.
  if (next.bodyBuildIdV180 && !hunterBuildAllowedV180(next.bodyMorphId, next.bodyBuildIdV180)) {
    delete next.bodyBuildIdV180;
  }
  return next;
}

export type PhgCoverageV177 = "existing-partial" | "reference-only";
export type PhgSlotOriginV177 = "phg-category" | "project-expansion";
export interface PhgCosmeticGapV177 {
  readonly id: string;
  readonly label: string;
  readonly status: PhgCoverageV177;
  readonly origin: PhgSlotOriginV177;
  readonly existing: string;
  readonly missing: string;
  readonly referenceUrl: string;
}
/**
 * "phg-category" means the category/feature is evidenced in PHG, not that PHG
 * has a per-piece editor for it. "project-expansion" means requested granularity
 * that PHG itself does not support as a swappable cosmetic category.
 */
export const PHG_COSMETIC_GAPS_V177: readonly PhgCosmeticGapV177[] = Object.freeze([
  { id:"body", label:"Corpulence / silhouette",status:"existing-partial",origin:"phg-category",existing:"6 silhouettes, choix de gabarit de référence",missing:"Nouveaux dessins pour Scout adulte, Berserker féminin, Oni, Jotun, Father, etc. en 2 orientations",referenceUrl:S.base },
  { id:"face",label:"Tête sans masque / mandibules / yeux",status:"existing-partial",origin:"phg-category",existing:"Visage découvert, 2 variantes de tête, couleurs",missing:"Têtes PHG spécifiques, os, mâchoires, yeux, cicatrices faciales",referenceUrl:S.official },
  { id:"skin",label:"Peau, tons et motifs",status:"existing-partial",origin:"phg-category",existing:"8 bases, motifs de projet et pigments",missing:"Motifs PHG authentifiés et palettes par classe : Gator, Mottle, Aurora, Terror, Slice, Virus",referenceUrl:S.patch208 },
  { id:"dreads",label:"Predlocks, longueurs et volumes",status:"existing-partial",origin:"phg-category",existing:"8 coiffures et couleurs",missing:"Thicker/Thinner, Alpha, Young Blood, Viking, Tank et nouvelles géométries par classe",referenceUrl:S.patch239 },
  { id:"dread-ornaments",label:"Anneaux, os, gaines, tresses par mèche",status:"existing-partial",origin:"project-expansion",existing:"Quelques coiffures avec anneaux peints",missing:"Accessoires détachés sur chaque mèche, attaches visibles de dos",referenceUrl:S.patch239 },
  { id:"biomask",label:"Biomask : formes et visière",status:"existing-partial",origin:"phg-category",existing:"Masques, concepts et retrait",missing:"Modèles PHG restants, variantes Rebreather / Bone / Tank / Mr. Black",referenceUrl:S.patch219 },
  { id:"mask-surface",label:"Mask shaders, warpaints et scars",status:"existing-partial",origin:"phg-category",existing:"Teintes et calques de marques partiels",missing:"Masques de zone par modèle, pigments officiels et compatibilités",referenceUrl:S.patch219 },
  { id:"mask-lenses",label:"Verres, laser et détérioration du biomask",status:"existing-partial",origin:"project-expansion",existing:"Laser / teintes / dommages",missing:"Vitrages par modèle, destruction sur vues avant/arrière",referenceUrl:S.official },
  { id:"plastron",label:"Plastron / thorax / sangles",status:"existing-partial",origin:"project-expansion",existing:"4 plaques de poitrine, teintes 3 zones",missing:"Styles PHG par classe, harnais séparés, sangles indépendantes",referenceUrl:S.official },
  { id:"epaules",label:"Épaulettes gauche et droite",status:"existing-partial",origin:"project-expansion",existing:"4 styles d'épaule, même famille dans le rig",missing:"Épaulières réellement asymétriques, attaches et supports de canon",referenceUrl:S.official },
  { id:"dos",label:"Dorsale / backpack",status:"reference-only",origin:"project-expansion",existing:"Points d'ancrage de l'équipement",missing:"Sprite dorsal de dos, sac, modules d'énergie, attaches et câbles",referenceUrl:S.official },
  { id:"plasmacaster",label:"Plasmacaster / épaulette / bras articulé",status:"existing-partial",origin:"project-expansion",existing:"Canon et couleurs de pièces",missing:"Variantes de canon/joug/laser séparées par classe, vues arrière",referenceUrl:S.official },
  { id:"gauntlet",label:"Gauntlet : boîtier, capot, afficheur",status:"existing-partial",origin:"project-expansion",existing:"Catalogue V132, rig V139, teintes V146",missing:"Façades et mécanismes PHG vérifiés 1:1, animations d'ouverture/fermeture",referenceUrl:S.official },
  { id:"medicomp",label:"Medicomp / kit médical",status:"reference-only",origin:"project-expansion",existing:"Fonction de soins en jeu",missing:"Outil médical détaché du gauntlet, injecteur, consommable et animations",referenceUrl:S.official },
  { id:"wristblades",label:"Wristblades / logement / lames",status:"existing-partial",origin:"project-expansion",existing:"Wristblades sur l'autre avant-bras, couleurs",missing:"Longueurs, nombres, pointes et cinématique d'extension indépendantes",referenceUrl:S.official },
  { id:"shock-gauntlet",label:"Shock Gauntlet Jotun",status:"reference-only",origin:"phg-category",existing:"Aucun asset propre validé",missing:"Arme PHG spécifique : onde sonique, boîtier, VFX et gameplay, distincte du medicomp",referenceUrl:S.jotun },
  { id:"protheses",label:"Prothèses cybernétiques",status:"reference-only",origin:"phg-category",existing:"Références Bionic / Jotun",missing:"Bras, main, articulation, prises, cicatrice et variantes de finition",referenceUrl:S.jotun },
  { id:"brassards",label:"Brassards des deux bras",status:"existing-partial",origin:"project-expansion",existing:"Bracer, gauntlet, wristblades",missing:"Géométries indépendantes gauche/droite et raccord avec prothèse",referenceUrl:S.official },
  { id:"pagne",label:"Pagne avant / arrière",status:"existing-partial",origin:"project-expansion",existing:"Belt, pagne, couleurs",missing:"Étoffes avant et arrière indépendantes, mouvement de tissu",referenceUrl:S.official },
  { id:"tabard",label:"Tabard, ceinture, suspentes",status:"reference-only",origin:"project-expansion",existing:"Ceinture et pagne communs",missing:"Tabards rigides ou textiles, longueur et motif indépendants",referenceUrl:S.official },
  { id:"cuissard",label:"Cuissards gauche / droite",status:"existing-partial",origin:"project-expansion",existing:"Couleurs et plaque de cuisse",missing:"Silhouettes asymétriques par type de corps",referenceUrl:S.official },
  { id:"genou",label:"Genouillères gauche / droite",status:"existing-partial",origin:"project-expansion",existing:"Pièce genou et pigments",missing:"Familles de plaques physiques et articulation",referenceUrl:S.official },
  { id:"jambieres",label:"Jambières, tibias, bottes",status:"existing-partial",origin:"project-expansion",existing:"Jambière teinte et offsets par corps",missing:"Géométries propres PHG, griffes, fixations et variantes de bottes",referenceUrl:S.official },
  { id:"filet",label:"Filet corporel",status:"existing-partial",origin:"project-expansion",existing:"Calques filet selon morph",missing:"Densité, déchirures et couleurs localisées",referenceUrl:S.official },
  { id:"trophees",label:"Trophées et décorations portées",status:"existing-partial",origin:"phg-category",existing:"Trophées et parures",missing:"Points d'attache sur hanche, poitrine, dos et animation",referenceUrl:S.patch219 },
  { id:"cape",label:"Cape et tissus dorsaux",status:"reference-only",origin:"project-expansion",existing:"Entrée couleur cape dans le catalogue",missing:"Sprite de dos, simulation, masquage et poses",referenceUrl:S.official },
]);

export type PhgNamedCosmeticV177 = {
  readonly id: string;
  readonly label: string;
  readonly category: "mask-shape"|"mask-tint"|"armor-tint"|"skin-pattern"|"predlocks"|"warpaint"|"weapon"|"gear";
  readonly sourceUrl: string;
  readonly runtime: "reference-only";
};

/** Confirmed PHG names, NOT certified game assets. Distinguish categories sharing labels. */
export const PHG_NAMED_REFERENCES_V177: readonly PhgNamedCosmeticV177[] = Object.freeze([
  {id:"mask-mr-black",label:"Mr. Black",category:"mask-shape",sourceUrl:S.patch219,runtime:"reference-only"},
  {id:"mask-city-rebreather",label:"City Hunter Rebreather",category:"mask-shape",sourceUrl:S.patch219,runtime:"reference-only"},
  {id:"mask-saber",label:"Saber",category:"mask-shape",sourceUrl:S.patch219,runtime:"reference-only"},
  {id:"mask-tank",label:"Tank",category:"mask-shape",sourceUrl:S.patch240,runtime:"reference-only"},
  {id:"mask-bone",label:"Bone",category:"mask-shape",sourceUrl:S.patch242,runtime:"reference-only"},
  ...["Requiem","Nova"].map(label=>({id:"armor-"+label.toLowerCase(),label,category:"armor-tint" as const,sourceUrl:S.patch219,runtime:"reference-only" as const})),
  ...["Requiem","Nova","Ogre","Instinct","Glypic","Tyrant","Warlord","Paroxysm"].map(label=>({id:"mask-tint-"+label.toLowerCase(),label,category:"mask-tint" as const,sourceUrl:S.patch219,runtime:"reference-only" as const})),
  ...["Terror","Slice","Virus"].map(label=>({id:"skin-"+label.toLowerCase(),label,category:"skin-pattern" as const,sourceUrl:S.patch208,runtime:"reference-only" as const})),
  {id:"skin-waves-gator",label:"Waves (Gator)",category:"skin-pattern",sourceUrl:S.patch219,runtime:"reference-only"},
  {id:"skin-aurora",label:"Aurora",category:"skin-pattern",sourceUrl:S.patch239,runtime:"reference-only"},
  {id:"skin-mottle-dread",label:"Mottle/Dread",category:"skin-pattern",sourceUrl:S.patch208,runtime:"reference-only"},
  {id:"predlocks-tank",label:"Tank",category:"predlocks",sourceUrl:S.patch240,runtime:"reference-only"},
  ...["Waves","Sun","Erode","Cortex","Retch","Attend"].map(label=>({id:"warpaint-"+label.toLowerCase(),label,category:"warpaint" as const,sourceUrl:S.patch219,runtime:"reference-only" as const})),
  {id:"weapon-shock-gauntlet",label:"Shock Gauntlet",category:"weapon",sourceUrl:S.jotun,runtime:"reference-only"},
  {id:"weapon-eye-of-ra",label:"Eye of Ra (Anubis)",category:"weapon",sourceUrl:S.anubis,runtime:"reference-only"},
  {id:"weapon-dual-swords",label:"Dual Swords",category:"weapon",sourceUrl:S.exalted,runtime:"reference-only"},
  {id:"weapon-feral-spear",label:"Feral Spear",category:"weapon",sourceUrl:S.feralSpear,runtime:"reference-only"},
  {id:"gear-witch-drone",label:"Drone (Witch)",category:"gear",sourceUrl:S.witch,runtime:"reference-only"},
  {id:"weapon-yautja-sword",label:"Yautja Sword",category:"weapon",sourceUrl:S.father,runtime:"reference-only"},
]);
