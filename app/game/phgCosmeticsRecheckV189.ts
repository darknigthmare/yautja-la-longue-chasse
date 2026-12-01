/**
 * V189 — relevé des cosmétiques PHG manquants (suite du recheck V188).
 * Chaque entrée cite une source publique consultée le 30/11/2026.
 * Ce sont des RÉFÉRENCES : aucun pixel ni UV PHG n'est importé.
 */
export type PhgCosmeticKindV189 = "armor-tint" | "mask-tint" | "skin-pattern-tint" | "weapon-shader" | "trophy" | "mask-shape" | "weapon" | "equipment";
export interface PhgCosmeticV189 {
  readonly id: string; readonly name: string; readonly kind: PhgCosmeticKindV189;
  readonly unlock: string; readonly source: string; readonly alreadyInRepo: boolean;
}
const S = {
  p205: "https://forum.predator.illfonic.com/t/patch-notes-2-05/14947",
  p219: "https://forum.predator.illfonic.com/t/patch-notes-2-19/20975/2",
  june20: "https://blog.playstation.com/2020/06/12/june-free-update-now-live-in-predator-hunting-grounds/",
  skulls: "https://www.gamerevolution.com/guides/644641-predator-hunting-grounds-trophies-how-to-get-skull-cosmetics",
  trophies21: "https://www.avpgalaxy.net/2021/09/15/new-predator-hunting-grounds-trophies-released-including-a-very-familiar-skull/",
  site: "https://predator.illfonic.com/",
  trophyList: "https://forum.predator.illfonic.com/t/trophy-list/9585",
  weapons: "https://www.avpgalaxy.net/games/predator-hunting-grounds/predator-weapons/",
} as const;
const e = (id: string, name: string, kind: PhgCosmeticKindV189, unlock: string, source: string, alreadyInRepo = false): PhgCosmeticV189 =>
  Object.freeze({ id, name, kind, unlock, source, alreadyInRepo });

export const PHG_COSMETICS_V189: readonly PhgCosmeticV189[] = Object.freeze([
  // Teintes d'armure
  e("armor-paroxysm", "Paroxysm", "armor-tint", "Field Locker (2.05)", S.p205, true),
  e("armor-tyrant", "Tyrant", "armor-tint", "Field Locker (2.05)", S.p205, true),
  e("armor-warlord", "Warlord", "armor-tint", "Field Locker (2.05)", S.p205, true),
  e("armor-requiem", "Requiem", "armor-tint", "2.19", S.p219, true),
  e("armor-nova", "Nova", "armor-tint", "2.19", S.p219, true),
  e("armor-crimson", "Crimson", "armor-tint", "Mise à jour gratuite juin 2020", S.june20),
  e("armor-sage", "Sage", "armor-tint", "Mise à jour gratuite juin 2020", S.june20),
  e("armor-platinum", "Platinum", "armor-tint", "Niveau 100", S.june20),
  e("armor-golden", "Golden", "armor-tint", "Niveau 150", S.june20),
  // Teintes de masque
  ...["Requiem", "Nova", "Ogre", "Instinct", "Glypic", "Tyrant", "Warlord", "Paroxysm"].map(n => e(`mask-${n.toLowerCase()}`, n, "mask-tint", "2.19", S.p219, true)),
  e("mask-obsidian", "Obsidian", "mask-tint", "Mise à jour gratuite juin 2020", S.june20, true),
  e("mask-platinum", "Platinum", "mask-tint", "Niveau 100", S.june20),
  e("mask-golden", "Golden", "mask-tint", "Niveau 150", S.june20),
  // Teintes de motif de peau
  e("skin-ivy", "Ivy (motif par défaut)", "skin-pattern-tint", "Juin 2020", S.june20, true),
  e("skin-hydra", "Hydra (Raptor)", "skin-pattern-tint", "Juin 2020", S.june20, true),
  e("skin-mottle-ash", "Mottle Ash", "skin-pattern-tint", "2.05", S.p205, true),
  e("skin-raptor-putrid", "Raptor Putrid", "skin-pattern-tint", "2.05", S.p205, true),
  e("skin-shatter-bleak", "Shatter Bleak", "skin-pattern-tint", "2.05", S.p205, true),
  e("skin-shatter-tsunami", "Shatter Tsunami", "skin-pattern-tint", "2.05", S.p205, true),
  e("skin-waves-gator", "Waves (Gator)", "skin-pattern-tint", "2.19", S.p219, true),
  // Armes
  e("weapon-obsidian", "Obsidian (shader d'arme Prédateur)", "weapon-shader", "Juin 2020", S.june20),
  // Formes de masque 2.19
  e("mask-mr-black", "Mr Black", "mask-shape", "2.19", S.p219, true),
  e("mask-city-rebreather", "City Hunter Rebreather", "mask-shape", "2.19", S.p219, true),
  e("mask-saber", "Saber", "mask-shape", "2.19", S.p219, true),
  // Trophées
  e("trophy-massacre-machete", "Massacre Machete", "trophy", "2.19", S.p219, true),
  e("trophy-russian-pernach", "Russian Pernach", "trophy", "2.19", S.p219, true),
  e("trophy-lorenas-amorcito", "Lorena's Amorcito", "trophy", "2.19", S.p219, true),
  e("trophy-prehistoric-mace", "Prehistoric Mace", "trophy", "Sept. 2021", S.trophies21, true),
  e("trophy-prehistoric-knife", "Prehistoric Knife", "trophy", "Sept. 2021", S.trophies21, true),
  e("trophy-alien-hunters", "Alien Hunter's Trophy", "trophy", "Sept. 2021", S.trophies21, true),
  e("trophy-bobcat-skull", "Crâne de lynx (Bobcat skull)", "trophy", "Field Locker, exotique", S.skulls),
  e("trophy-coyote-skull", "Crâne de coyote (Coyote skull)", "trophy", "Field Locker, exotique", S.skulls),
  e("trophy-wolf-skull", "Crâne de loup (Wolf skull)", "trophy", "Field Locker, exotique", S.skulls),
  // Trophées de lancement (liste communautaire, forum officiel IllFonic, juin 2020)
  ...([["african-dagger", "African dagger"], ["flintlock-pistol", "Flintlock pistol"], ["kopesh", "Kopesh"],
    ["nunchuks", "Nunchuks"], ["ottoman-dagger", "Ottoman dagger"], ["samurai-sword", "Samurai sword"],
    ["spartan-spear", "Spartan spear"], ["tomahawk", "Tomahawk"], ["viking-axe", "Viking axe"],
    ["warhammer", "Warhammer"], ["western-revolver", "Western revolver"]] as const)
    .map(([id, name]) => e(`trophy-${id}`, name, "trophy", "Field Locker", S.trophyList)),
  // Arsenal de base du Prédateur (niveau de déblocage)
  ...([["wrist-blades", "Wrist Blades", "départ"], ["plasma-caster", "Plasma Caster", "départ"], ["net-gun", "Net Gun", "niveau 15"],
    ["combistick", "Combistick", "niveau 42"], ["elder-sword", "Elder Sword", "niveau 22"], ["smart-disc", "Smart Disc", "niveau 27"],
    ["handheld-plasmacaster", "Handheld Plasmacaster", "niveau 11"], ["war-club", "War Club", "niveau 54"],
    ["yautja-bow", "Yautja Bow", "niveau 38"], ["self-destruct", "Self-Destruct Device", "départ"]] as const)
    .map(([id, name, lv]) => e(`weapon-${id}`, name, "weapon", lv, S.weapons)),
  ...([["healing-kit", "Healing Kit", "départ"], ["audio-decoy", "Audio Decoy", "niveau 31"], ["bear-trap", "Bear Trap", "niveau 9"],
    ["motion-detector", "Motion Detector", "niveau 49"], ["vision-modes", "Vision Modes", "départ"], ["cloak", "Cloak", "départ"]] as const)
    .map(([id, name, lv]) => e(`equipment-${id}`, name, "equipment", lv, S.weapons)),
]);

/** Ce qui reste non nommé publiquement : à relever directement en jeu. */
export const PHG_OPEN_GAPS_V189 = Object.freeze([
  { what: "16 teintes d'armure du DLC Samurai", source: S.site },
  { what: "16 teintes d'armure du DLC City Hunter + 9 teintes d'arme", source: S.site },
  { what: "Teintes d'armure des autres DLC (nombre non publié)", source: S.site },
  { what: "Trophée par défaut (non nommé dans la liste communautaire) et éventuels ajouts après 2021", source: S.trophyList },
]);

/** PHG accroche les trophées au dos / à la ceinture : point d'attache requis. */
export const PHG_TROPHY_MOUNT_V189 = "back-hanging" as const;
