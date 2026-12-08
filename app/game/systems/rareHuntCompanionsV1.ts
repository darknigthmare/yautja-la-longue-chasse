import type { HunterAppearance, Loadout, MissionId, RankId, SaveGame } from "../types";
import { rankIndexV166 } from "./honorProgressionV166";

export const RARE_HUNT_COMPANIONS_V1 = [
  {
    id: "serpent-vanguard", name: "Sevrak · Lame du Serpent",
    role: "Champion original du clan du Serpent", sourceCharacter: "Viper Predator",
    sourceStatus: "original-new-individual-not-viper", reference:
      "https://necaonline.com/2014/09/closer-look-viper-predator-action-figure-series-12/",
    rarity: "élite", targetLevel: 31, requiredRank: "elite" as RankId,
    minimumHonor: 5000, requiredMissionIds: ["jungle-vey", "ruins-ancient-guardian"] as readonly MissionId[],
    missionId: "fungal-hivemind" as MissionId, minimumScore: 80, minimumScans: 3,
    allowedJustice: ["recognized", "conditional"] as const,
    discipline: "Lames de poignet et traque de ruches",
    description: "Sevrak a juré de protéger sa propre meute du Serpent. Il admire les lames de Viper, mais n'est ni Viper, ni son parent attesté. Il demande une preuve de maîtrise contre la ruche avant toute alliance.",
    health: 145, attack: { damage: 15, cooldown: 1.65 },
    appearance: { bodyMorphId: "classic", skinId: "ochre-mottle", armorTintId: "gunmetal",
      dreadStyleId: "ringed", armorStyleId: "classic", laserColorId: "amber" },
    loadout: { armorId: "hunter", weaponIds: ["wristblades", "combistick"],
      gearIds: ["motion-sensor", "snare"] },
    statFocus: ["melee", "tracking", "hive-response", "discipline"],
    limitation: "Les doubles wristblades NECA et le véritable Blade Fighter restent à animer/certifier en 1:1 ; pas de propriété de véhicule automatique.",
  },
  {
    id: "cinder-warden", name: "Cendre-de-Fer · Veilleur des Cendres",
    role: "Chasseur original du rite de confinement", sourceCharacter: "Wolf",
    sourceStatus: "original-memorial-bearer-not-wolf", reference:
      "https://www.20thcenturystudios.com/movies/aliens-vs-predator-requiem",
    rarity: "élite", targetLevel: 31, requiredRank: "elite" as RankId,
    minimumHonor: 5000, requiredMissionIds: ["fungal-hivemind", "ice-cryostalker"] as readonly MissionId[],
    missionId: "volcano-bad-blood" as MissionId, minimumScore: 85, minimumScans: 3,
    allowedJustice: ["recognized", "conditional"] as const,
    discipline: "Confinement, extraction et traque sous pression",
    description: "Un autre Yautja, gardien de mémoires du rite de confinement, cherche les traces d'une infestation. Son lien à Wolf est un serment original du jeu, jamais une filiation historique établie. Wolf reste mort.",
    health: 155, attack: { damage: 12, cooldown: 1.5 },
    appearance: { bodyMorphId: "classic", skinId: "ashen-mottle", armorTintId: "gunmetal",
      dreadStyleId: "veteran", armorStyleId: "classic", laserColorId: "cyan" },
    loadout: { armorId: "hunter", weaponIds: ["combistick", "wristblades"],
      gearIds: ["motion-sensor", "snare"] },
    statFocus: ["defense", "containment", "tracking", "extraction"],
    limitation: "Les équipements spécialisés et le biomask de Wolf ne sont PAS automatiquement transférés à un autre chasseur.",
  },
] as const;

export type RareHuntCompanionIdV1 = (typeof RARE_HUNT_COMPANIONS_V1)[number]["id"];
export const rareHuntCompanionProfileV1 = (id: unknown) =>
  RARE_HUNT_COMPANIONS_V1.find(profile => profile.id === id);
export const isRareHuntCompanionV1 = (id: unknown): id is RareHuntCompanionIdV1 =>
  rareHuntCompanionProfileV1(id) !== undefined;

type RareCampaign = Pick<SaveGame, "profile" | "missionProgress" | "justice">;
export function rareHuntCompanionGateV1(save: RareCampaign, id: RareHuntCompanionIdV1): string | null {
  const profile = rareHuntCompanionProfileV1(id)!;
  // Use the rank actually recorded by the current career system. V166 may
  // promote at an honor threshold; separate mission/justice/personal gates
  // still apply here. Do not claim a new rite-validation mechanic.
  const earned = save.profile.acquiredRankIdV166 ?? save.profile.rankId;
  if (rankIndexV166(earned) < rankIndexV166(profile.requiredRank))
    return "Rang Elite enregistré dans la progression de carrière requis.";
  if (save.profile.honor < profile.minimumHonor)
    return "L'honneur actuel doit atteindre " + profile.minimumHonor + " avant cette alliance rare.";
  if (!profile.allowedJustice.includes(save.justice.declaration as "recognized" | "conditional"))
    return "Statut judiciaire reconnu ou conditionnel requis ; ni exil ni Bad Blood automatique.";
  for (const missionId of profile.requiredMissionIds)
    if (save.missionProgress[missionId]?.status !== "completed")
      return "Dossier de chasse préalable non accompli : " + missionId + ".";
  return null;
}

export function rareHuntAppearanceV1(id: RareHuntCompanionIdV1): HunterAppearance {
  const rare = rareHuntCompanionProfileV1(id)!;
  return {
    presetId: "custom", bodyMorphId: rare.appearance.bodyMorphId, headStyleId: "legacy-clan",
    skinId: rare.appearance.skinId, biomaskId: "jungle",
    dreadStyleId: rare.appearance.dreadStyleId, dreadTintId: "obsidian",
    armorStyleId: rare.appearance.armorStyleId, armorTintId: rare.appearance.armorTintId,
    trophyAdornmentId: "none", laserColorId: rare.appearance.laserColorId,
  };
}

export function rareHuntLoadoutV1(id: RareHuntCompanionIdV1): Loadout {
  const rare = rareHuntCompanionProfileV1(id)!;
  return {
    armorId: rare.loadout.armorId,
    weaponIds: [rare.loadout.weaponIds[0], rare.loadout.weaponIds[1]],
    gearIds: [rare.loadout.gearIds[0], rare.loadout.gearIds[1]],
  };
}
