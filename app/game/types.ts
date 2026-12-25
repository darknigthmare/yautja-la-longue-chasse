import type {FieldSpecimenV112,HarvestInventoryV112} from "./systems/harvestInventoryV112";
import type { HuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import type { HunterChromaticsV113 } from "./hunterChromaticsV113";
import type { HunterAssembliesV188 } from "./hunterAssembliesV188";
import type { HunterArmorPlateStyles } from "./hunterArmorAppearance";
import type { HunterSkinToneId } from "./hunterSkinTones";
import type { HunterPieceColorsV146, HunterLightsV146, HunterPieceIdV146 } from "./hunterPiecesV146";
import type { HunterMarksDisplayV146, SkinPatternIdV146, CustomizationV146 } from "./systems/hunterCustomizationV146";
import type { HoundHuntReportV147, HuntingHoundsV147 } from "./systems/huntingHoundsV147";
import type { HuntSupportFacilitiesV2, HuntSupportSortieReportV2 } from "./systems/huntSupportFacilitiesV2";
import type { FieldSupplyV3, FieldSupplyReportV3 } from "./systems/fieldSupplyV3";
import type { BiomaskCampaignV2, BiomaskSortieReportV2 } from "./systems/biomaskCampaignV2";
/**
 * Shared game contracts.
 *
 * These interfaces deliberately contain serializable values only. React owns
 * menus and persistence, while the Canvas runtime can freely copy the mission
 * definitions into its own mutable simulation state.
 */

import type { ControlBindings } from "./systems/controlBindings";
import type { HomeworldProgress } from "./systems/homeworld";
import type { SoloV66Campaign } from "./systems/campaignSoloV66";
import type { SoloV67Campaign } from "./systems/campaignSoloV67";
import type { SoloV68Campaign } from "./systems/campaignSoloV68";
import type { SoloV69Campaign } from "./systems/campaignSoloV69";
import type { SoloV70Campaign } from "./systems/campaignSoloV70";
import type { SoloV90Campaign } from "./systems/campaignSoloV90";
import type { HunterSpeeder } from "./systems/hunterSpeeder";
import type { HomeworldRegionStateV68 } from "./systems/homeworldRegionsV68";
import type { HomeworldPassageStateV67 } from "./systems/homeworldPassageV67";
import type { GameReserveV66State } from "./systems/gameReserveV66";
import type { YouthCampaignProgress } from "./systems/youthCampaign";
import type { NurseryCampaignProgress } from "./systems/nurseryCampaign";
import type { JusticeProgress } from "./systems/justice";
import type { ShipPreparationStateV88 } from "./systems/shipPreparationV88";
import type { ShipAcquisitionStateV89 } from "./systems/shipAcquisitionV89";

// ---------------------------------------------------------------------------
// Stable content identifiers
// ---------------------------------------------------------------------------

export type MissionId =
  | "jungle-vey"
  | "ice-cryostalker"
  | "volcano-bad-blood"
  | "swamp-hydra"
  | "desert-sandmaw"
  | "ocean-leviathan"
  | "fungal-hivemind"
  | "ruins-ancient-guardian";

export type BiomeId =
  | "jungle"
  | "ice"
  | "volcano"
  | "swamp"
  | "desert"
  | "ocean"
  | "fungal"
  | "ruins";

export type WeaponId =
  | "wristblades"
  | "combistick"
  | "plasma-caster"
  | "smart-disc"
  | "yautja-bow"
  | "polearm"
  | "sword"
  | "heavy-melee"
  | "rifle"
  | "energy-rifle"
  | "wrist-cannon"
  | "spear-gun"
  | "shuriken"
  | "hook"
  | "grappling-hook"
  | "whip"
  | "wrist-gauntlet"
  | "recon-drone"
  | "laser-mine"
  | "wrist-shield"
  | "articulated-arm";

/** Permanent field tools are carried independently of the two charged gear slots. */
export type FieldToolId = "flaying-tool";

export type GearId =
  | "netgun"
  | "motion-sensor"
  | "audio-decoy"
  | "snare"
  | "wolf-trace-syringe"
  | "wolf-cleaner";

export type ArmorId = "scout" | "hunter" | "berserker";

export type DifficultyId = "young-blood" | "hunter" | "elite" | "elder";

export type RankId = "young-blood" | "blooded" | "elite" | "elder";

export type CodexEntryId =
  | "yautja-honor"
  | "biomask"
  | "cloaking-device"
  | "osiris-jungle"
  | "commandante-vey"
  | "nivalis-ice"
  | "cryostalker"
  | "cinder-volcano"
  | "bad-blood"
  | "naraka-swamp"
  | "mire-hydra"
  | "serekh-desert"
  | "sandmaw"
  | "pelagos-ocean"
  | "abyss-leviathan"
  | "mycora-fungal"
  | "hivemind"
  | "acheron-ruins"
  | "ancient-guardian";

export type TrophyQuality = "worthy" | "blooded" | "elite" | "flawless";

export type MissionOutcome = "success" | "failed" | "abandoned";

export type MissionProgressStatus = "locked" | "available" | "completed";

export type UpgradeLevel = 0 | 1 | 2;

/** Permanent traversal unlocks, independent of mission scores and equipment. */
export type ExplorationAbilityId =
  | "aerial-boost"
  | "thermal-resistance"
  | "acid-protection"
  | "cutting-blade"
  | "aquatic-respirator"
  | "spore-vision"
  | "ancient-tech-detection";

export interface ExplorationProgress {
  abilityIds: ExplorationAbilityId[];
  openedGateIds: string[];
  secretIds: string[];
  discoveredRoomIds: string[];
}

export type HunterSkinId = HunterSkinToneId;

export type HunterBodyMorphId =
  | "classic"
  | "elder"
  | "super"
  | "feral"
  | "huntress"
  | "young";

/** V180: corpulence indépendante de la silhouette/référence canonique. */
/** V181: references from official franchise media. A selected reference is not a validated sprite. */
export type HunterOfficialSlotV181 =
  | "biomask" | "masque-teinte" | "predlocks" | "dreads-teinte"
  | "peau-motif" | "peau-teinte" | "armure-teinte" | "armure-piece"
  | "visage" | "peinture" | "prosthetique" | "gauntlet"
  | "plasmacaster" | "dos" | "trophee" | "arme"
  | "faceplates" | "masque-accessoire" | "main-alternative"
  | "arme-secondaire" | "gadget" | "bouclier"
  | "mandibules" | "tete-alternative" | "plastron" | "armure-dos"
  | "lames-poignet" | "anatomie" | "bras-gauche" | "bras-droit"
  | "epaule-gauche" | "epaule-droite" | "dos-ornement" | "projectile";
export type HunterOfficialSelectionsV181 = Partial<Record<HunterOfficialSlotV181, string>>;

/** V185: sourced morphological individuals/families, never 17 proven biological species. */
export type HunterMorphologyProfileIdV185 =
  | "classic-jungle-screen" | "super-berserker-screen" | "feral-prey-screen"
  | "elder-greyback-screen"
  | "alpha-neca-founder" | "spiked-tail-kenner" | "hornhead-life-and-death"
  | "stalker-kenner-glow" | "ghost-kenner-series16" | "nightstorm-kenner"
  | "clan-leader-kenner" | "viper-serpent-clan" | "bionic-phg"
  | "stone-heart-borgia" | "broken-tusk-dachande" | "hive-wars-kenner"
  | "lava-planet-kenner" | "cracked-tusk-kenner"
  | "wasp-neca-dead-end" | "armored-lost-neca-variant"
  | "city-hunter-screen" | "super-falconer-screen" | "super-tracker-screen"
  | "assassin-upgrade-screen" | "bone-crown-user-reference";

export type HunterBodyBuildIdV180 = "lean" | "balanced" | "powerful" | "colossal";
export type HunterDreadAdornmentIdV180 = "none" | "bronze-rings" | "bone-bands" | "trophy-ties" | "clan-wraps";
export type HunterFaceMandiblesIdV180 = "natural" | "scarred" | "broken-tusk" | "asymmetric";
/** Cosmetic tooth shapes deform the selected head's own pixels; they grant no combat stats. */
export type HunterFaceTusksIdV264 = "natural" | "long" | "hooked" | "broken-left" | "broken-right";
export type HunterFaceEyesIdV180 = "natural" | "clouded" | "scarred";
export type HunterBackpackIdV180 = "none" | "field-pack" | "trophy-frame" | "caster-rack" | "survival-pack";
export type HunterBackArmorIdV180 = "none" | "spine-plates" | "ceremonial" | "reinforced" | "bone";
export type HunterCyberLimbIdV180 = "none" | "clan-forged" | "bionic-hunter" | "field-repair" | "relic";
export type HunterCyberEyeIdV180 = "none" | "optic-replacement" | "clan-sensor";
export interface HunterCyberneticsV180 {
  leftArm?: HunterCyberLimbIdV180;
  rightArm?: HunterCyberLimbIdV180;
  leftLeg?: HunterCyberLimbIdV180;
  rightLeg?: HunterCyberLimbIdV180;
  leftEye?: HunterCyberEyeIdV180;
  rightEye?: HunterCyberEyeIdV180;
}

export type HunterArmorStyleId =
  | "classic"
  | "city"
  | "avp"
  | "super"
  | "feral";

export type HunterPresetId =
  | "custom"
  | "jungle-hunter"
  | "city-hunter"
  | "greyback"
  | "boar"
  | "shaman"
  | "lost-borg"
  | "snake"
  | "warrior"
  | "guardian"
  | "lost-scout"
  | "lost-stalker"
  | "scar"
  | "celtic"
  | "chopper"
  | "avp-elder"
  | "ancient-warrior"
  | "temple-guard"
  | "youngblood"
  | "wolf"
  | "bull"
  | "bonegrill"
  | "classic-captive"
  | "berserker"
  | "falconer"
  | "tracker"
  | "fugitive"
  | "assassin"
  | "emissary-one"
  | "emissary-two"
  | "feral-hunter"
  | "kok-jotun"
  | "kok-oni"
  | "kok-pilot"
  | "kok-warlord"
  | "kok-captive"
  | "kok-arena-guard"
  | "dek"
  | "kwei"
  | "dek-father"
  | "scarface"
  | "stone-heart"
  | "alpha"
  | "samurai"
  | "valkyrie"
  | "cleopatra"
  | "bionic"
  | "witch"
  | "broken-tusk"
  | "ahab"
  | "big-mama"
  | "enforcer"
  | "bad-blood-comic"
  | "hashori";

export type BiomaskId =
  | import("./biomaskEditions.ts").EquippedBiomaskEditionId
  | "jungle"
  | "city"
  | "elder"
  | "scar"
  | "celtic"
  | "chopper"
  | "wolf"
  | "feral"
  | "boar"
  | "snake"
  | "falconer"
  | "berserker"
  | "fugitive"
  | "dek"
  | "enforcer"
  | "clan-voile-argent"
  | "clan-cuivre-remparts"
  | "clan-entrelacs-forge"
  | "clan-os-grave"
  | "clan-cendre-balafree"
  | "clan-arete-acier"
  | "clan-veilleur-cendres"
  | "clan-carapace-sombre"
  | "clan-filigrane-cuivre"
  | "clan-patine-dunes"
  | "clan-gardien-ivoire"
  | "concept-v133-requiem"
  | "concept-v133-nova"
  | "concept-v133-instinct"
  | "concept-v133-glypic"
  | "concept-v133-tyrant"
  | "concept-v133-warlord"
  | "concept-v133-paroxysm";

export type DreadStyleId =
  | "classic"
  | "ringed"
  | "braided"
  | "veteran"
  | "elder"
  | "temple"
  | "feral"
  | "huntress"
  | "thick"
  | "thin"
  | "swept"
  | "crest";

export type DreadTintId = "obsidian" | "umber" | "ashen" | "copper" | "bone" | "moss" | "blue-black";

/** The preserved V3 head is an original clan design, not a named film likeness. */
export type HunterHeadStyleId = "reference" | "legacy-clan";

export type ArmorTintId = "gunmetal" | "bronze" | "obsidian" | "crimson" | "rust" | "bone" | "jade";

export type LaserColorId = "crimson" | "electric" | "amber" | "violet" | "cyan";

export type TrophyAdornmentId = "none" | "skull-spine";

export type TrophyPartId =
  | "skull"
  | "skull-and-spine"
  | "mask"
  | "insignia";

export type TrophyCondition = "damaged" | "intact" | "pristine";

// ---------------------------------------------------------------------------
// Player loadout and equipment definitions
// ---------------------------------------------------------------------------

export interface Loadout {
  armorId: ArmorId;
  weaponIds: [WeaponId, WeaponId];
  gearIds: [GearId, GearId];
}

export interface HunterAppearance {
  presetId: HunterPresetId;
  bodyMorphId: HunterBodyMorphId;
  headStyleId?: HunterHeadStyleId;
  skinId: HunterSkinId;
  biomaskId: BiomaskId | null;
  /** Independent registration per mask × actual head/body; absent retains historical fits. */
  biomaskFitsV1?: import("./biomaskFitProfilesV1").BiomaskFitProfilesV1;
  dreadStyleId: DreadStyleId;
  dreadTintId: DreadTintId;
  armorStyleId: HunterArmorStyleId;
  /** V181: franchise reference ids per slot, saved separately from real rendered parts. */
  officialSelectionsV181?: HunterOfficialSelectionsV181;
  /** Independent archived knee-guard sources; cosmetic, optional and normalised. */
  kneeGuardsV259?: import("./hunterKneeGuardsV259").HunterKneeGuardSelectionsV259;
  /** Stable produced model IDs, independent of image revisions and gameplay unlocks. */
  producedArsenalSelections?: Partial<Record<WeaponId | GearId, string>>;
  /** Explicit socket choice for the same Clan Leader item; absent preserves its historical left wrist. */
  clanLeaderTentacleMountV264?: "right";
  /** Explicit upper-chest socket; no old reference alone activates this adaptation. */
  clanLeaderTentacleMountV265?: import("./hunterClanLeaderTentacleV265").ClanLeaderShoulderMountV265;
  /** V5 weapon finish IDs, independent of equipped model, animation and combat. */
  weaponSkinsV5?: import("./hunterWeaponSkinsV5").HunterWeaponSkinSelectionsV5;
  /** User-reference character and replaceable parts; cosmetic only, normalized by save.ts. */
  userVariant?: import("./userHunterVariants").UserHunterVariantSelection;
  /** V180: options additionnelles, jamais de nouveaux sprites certifiés sans contrôle artistique. */
  /** V185 source profile for existing rig; not a claim of a new Yautja race or 1:1 sprite. */
  morphologyProfileIdV185?: HunterMorphologyProfileIdV185;
  bodyBuildIdV180?: HunterBodyBuildIdV180;
  dreadAdornmentIdV180?: HunterDreadAdornmentIdV180;
  faceMandiblesIdV180?: HunterFaceMandiblesIdV180;
  faceTusksIdV264?: HunterFaceTusksIdV264;
  faceEyesIdV180?: HunterFaceEyesIdV180;
  backpackIdV180?: HunterBackpackIdV180;
  backArmorIdV180?: HunterBackArmorIdV180;
  cyberneticsV180?: HunterCyberneticsV180;
  /** V188: pièces composées (caster, lames, sac, accroches de masque, ceinture, tri-laser, couleurs des dreads). Optionnel. */
  assembliesV188?: HunterAssembliesV188;
  /** Optional silhouette overrides; the actual equipped armor lives in Loadout. */
  armorPlateStyles?: HunterArmorPlateStyles;
  armorTintId: ArmorTintId;
  trophyAdornmentId: TrophyAdornmentId;
  /** Optional on legacy/preset objects; persistence always supplies a value. */
  laserColorId?: LaserColorId;
  /** Optional for legacy V1-V112 saves; normalized by save.ts. */
  chromaticsV113?: HunterChromaticsV113;
  /** V146: per-piece colours in three zones plus light; absent = channel colours. */
  piecesV146?: HunterPieceColorsV146;
  /** V146: recoloured glowing effects (laser, plasma, display...). */
  lightsV146?: HunterLightsV146;
  /** Optional cosmetic presets. Runtime pulses and audio clocks are never saved. */
  effectsV267?: import("./biomaskStealthEffectsV267").YautjaEffectsPreferences;
  /** V146: earned marks the player chose to show, with their colour. */
  marksV146?: HunterMarksDisplayV146;
  /** V146: skin pattern layer (earned), null = none. */
  skinPatternIdV146?: SkinPatternIdV146 | null;
  /** V177: PHG reference only; selected existing silhouette is still an approximation. */
  phgBodyReferenceIdV177?: string;
}

export interface ContentUnlock {
  minimumHonor: number;
  requiredMissionId: MissionId | null;
}

export interface WeaponDefinition {
  id: WeaponId;
  name: string;
  shortName: string;
  description: string;
  attackType: "melee" | "ranged" | "hybrid";
  role: string;
  weight: number;
  honorPower: 1 | 2 | 3;
  damage: number;
  heavyDamage: number;
  cooldownMs: number;
  rangePx: number;
  projectileSpeedPx: number;
  staminaCost: number;
  energyCost: number;
  ammo: number | null;
  color: string;
  unlock: ContentUnlock;
  upgradeCosts: [number, number];
}

export interface GearDefinition {
  id: GearId;
  name: string;
  description: string;
  role: string;
  weight: number;
  charges: number;
  durationSeconds: number;
  rangePx: number;
  color: string;
  unlock: ContentUnlock;
  upgradeCosts: [number, number];
}

export interface ArmorDefinition {
  id: ArmorId;
  name: string;
  description: string;
  maxHealth: number;
  maxStamina: number;
  maxEnergy: number;
  moveSpeedMultiplier: number;
  energyRegenMultiplier: number;
  meleeDamageMultiplier: number;
  carryingCapacity: number;
  medicompCharges: number;
  color: string;
  unlock: ContentUnlock;
  upgradeCosts: [number, number];
}

export interface DifficultyDefinition {
  id: DifficultyId;
  name: string;
  description: string;
  enemyHealthMultiplier: number;
  enemyDamageMultiplier: number;
  detectionMultiplier: number;
  rewardMultiplier: number;
  checkpointCount: number;
  medicompModifier: number;
  unlockedByDefault: boolean;
}

// ---------------------------------------------------------------------------
// Mission content consumed by the Canvas runtime
// ---------------------------------------------------------------------------

export interface MissionReward {
  honor: number;
  clanMarks: number;
}

export interface MissionPalette {
  sky: string;
  haze: string;
  ground: string;
  platform: string;
  accent: string;
  danger: string;
}

export type ObjectiveKind =
  | "scan"
  | "hunt"
  | "recover"
  | "survive"
  | "boss"
  | "extract";

export interface MissionObjectiveDefinition {
  id: string;
  label: string;
  description: string;
  kind: ObjectiveKind;
  required: boolean;
  targetCount: number;
  honorBonus: number;
}

export type HonorRuleKind =
  | "scan-target"
  | "no-collateral"
  | "weapon-restraint"
  | "recover-technology"
  | "accept-duel"
  | "no-second-wind";

export type HonorRuleCondition =
  | "target-scanned-before-strike"
  | "scan-objective-complete"
  | "recover-objective-complete"
  | "no-plasma-on-regular-prey"
  | "environmental-armor-break"
  | "duel-kept"
  | "purge-stopped"
  | "no-second-wind"
  /** Hunt code: never kill an unarmed, disarmed or surrendered human. */
  | "no-defenseless-kill";

export interface HonorRuleDefinition {
  id: string;
  label: string;
  description: string;
  kind: HonorRuleKind;
  /** Runtime fact that resolves this authored rule. */
  condition: HonorRuleCondition;
  bonus: number;
  violationPenalty: number;
}

/**
 * Campaign hunt code shared by every hunt (BIBLE_DE_CAMPAGNE.md, « Honneur, Bad
 * Blood et Enforcer » › « Les infractions » and « Économie chiffrée »).
 */
export interface HuntHonorCodeDefinition {
  /** « Tuer une proie sans défense ou indigne » : gain annulé + infraction. */
  defenselessKill: HonorRuleDefinition;
  /** Tribunal kind (honorTribunalV147 `INFRACTION_KINDS_V147`) named by the violation event. */
  infractionKind: "kill-defenseless-or-unworthy";
  /** Ecology or roster ids of humans carrying no weapon (none today: every hunted human is armed). */
  unarmedHumanEnemyIds: readonly string[];
  /** The cloak no longer drops when attacking; these attacks make it flicker briefly. */
  cloakDisturbance: {
    /** Flicker duration after a blade strike or a shoulder-cannon shot. */
    seconds: number;
    /** Added to the cloaked visibility (0..1) while flickering; still capped below an uncloaked hunter. */
    visibility: number;
    /** Hunter alpha drawn while flickering (presentation). */
    flickerAlpha: number;
    /** Ranged weapons whose shot disturbs the cloak; every melee strike always does. */
    rangedWeaponIds: readonly WeaponId[];
  };
}

export type EnemyArchetype =
  | "rifle-soldier"
  | "scout"
  | "heavy"
  | "cryostalker-runner"
  | "cryostalker-brute"
  | "razor-hound"
  | "bad-blood-initiate";

export interface EnemyWaveDefinition {
  id: string;
  trigger: "start" | "objective" | "boss-phase";
  triggerId: string | null;
  archetype: EnemyArchetype;
  count: number;
  health: number;
  damage: number;
  moveSpeed: number;
  threatLevel: 1 | 2 | 3;
  spawnDelaySeconds: number;
}

export interface BossAttackDefinition {
  id: string;
  label: string;
  damage: number;
  cooldownSeconds: number;
  rangePx: number;
  telegraphMs: number;
  behavior:
    | "projectile"
    | "burst"
    | "charge"
    | "melee"
    | "disc"
    | "plasma"
    | "area";
}

export interface BossPhaseDefinition {
  id: string;
  label: string;
  startsAtHealthRatio: number;
  behavior: string;
  hazard: string;
  speedMultiplier: number;
  damageMultiplier: number;
}

export interface BossDefinition {
  name: string;
  title: string;
  maxHealth: number;
  moveSpeed: number;
  threatLevel: 4;
  color: string;
  silhouette: "human" | "beast" | "yautja";
  attacks: BossAttackDefinition[];
  phases: BossPhaseDefinition[];
  trophyWindowSeconds: number;
}

export interface TrophyDefinition {
  id: string;
  name: string;
  description: string;
  targetName: string;
  /** Physical object removed during the mission and carried to extraction. */
  partId: TrophyPartId;
  icon: string;
}

export interface MissionDebriefDefinition {
  success: string;
  failureHint: string;
  nextLead: string | null;
}

/** Two Earth investigations reuse native scan, recovery and extraction slots.
 * Marker coordinates are in the physical world, not the register's grid. */
export interface EarthEvidenceV1 {
  scans: { x: number; y: number; label: string }[];
  interaction: { x: number; y: number; label: string };
  window: { period: number; open: readonly number[]; label: string; secondsPerTurn: number };
  report: string;
}

export interface MissionDefinition {
  earthEvidenceV1?: EarthEvidenceV1;
  id: MissionId;
  order: number;
  title: string;
  subtitle: string;
  planetName: string;
  biome: BiomeId;
  targetName: string;
  targetKind: "human" | "beast" | "yautja";
  briefing: string;
  debrief: MissionDebriefDefinition;
  presentation?: {
    backgroundPath: string;
    backgroundLayout: "single";
    revealAnnouncement?: string;
  };
  threatLevel: 1 | 2 | 3 | 4;
  prerequisiteMissionId: MissionId | null;
  recommendedArmorId: ArmorId;
  recommendedWeaponIds: WeaponId[];
  parTimeSeconds: number;
  baseRewards: MissionReward;
  palette: MissionPalette;
  objectives: MissionObjectiveDefinition[];
  honorRules: HonorRuleDefinition[];
  enemyWaves: EnemyWaveDefinition[];
  boss: BossDefinition;
  trophy: TrophyDefinition;
  codexUnlockIds: CodexEntryId[];
}

// ---------------------------------------------------------------------------
// Runtime-to-meta result contract
// ---------------------------------------------------------------------------

export interface HonorEvent {
  id: string;
  label: string;
  value: number;
  kind: "honorable-kill" | "scan" | "objective" | "violation" | "duel";
  /** Electronic recording at the time of this violation. Absent on legacy reports. */
  maskRecordingV147?: boolean;
}

export interface TrophyClaim {
  /** Unique physical-claim identifier supplied by the mission runtime. */
  id: string;
  /** Stable content definition used to select the trophy artwork/model. */
  definitionId: string;
  /** Enemy-roster identity for secondary V18 claims; absent on Apex trophies. */
  sourceEnemyId?: string;
  targetName: string;
  targetKind: "human" | "beast" | "yautja";
  partId: TrophyPartId;
  condition: TrophyCondition;
  quality: TrophyQuality;
}

export interface MissionResult {
  /** Ordered, persistent regional contacts from an explicitly versioned V4 sortie. */
  planetaryEncounterReportV4?: import("./systems/planetaryFaunaV4").PlanetaryEncounterReportV4;
  /** Physical fauna observed in one regional expedition, including surviving wounds. */
  planetaryEncounterReportV3?: import("./systems/planetaryFaunaV3").PlanetaryEncounterReportV3;
  /** Unique hostiles which really raised an alert on a custom ship boarding. Zero
   * means no raised alerts recorded, NOT a proof of an unseen or pacifist run. */
  boardingHostileAlertsV2?: number;
  /** Health/energy observed at the actual ship airlock extraction. Not part
   * of normal campaign hunts; the return must not refill the hunter. */
  boardingExitVitalsV2?: {
    health: number; maxHealth: number; energy: number; maxEnergy: number;
  };
  /** V3 only: living, active hostiles positioned on the *actual* boarding
   * hull when the outbound hunt concluded. Never invents actors or loot. */
  boardingExitPositionV3?: { x: number; worldWidth: number };
  /** V5.2: world hazard geometry actually active in the outgoing HuntCanvas hull.
   * Raw authored fixtures, NOT generated return sentries or imaginary doors. */
  /** V6: only companions whose bodies were active in this HuntCanvas boarding
   * are eligible to appear on the return. Not a colony dropship manifest. */
  boardingCrewWitnessV6?: {
    runId: string;
    plan: import("./systems/planetInsertion").PlanetInsertionPlan;
    members: {
      id: import("./systems/planetInsertion").ExpeditionMemberId;
      x: number; y: number; health: number; maxHealth: number;
      status: import("./systems/huntInsertion").HuntCompanionStatus;
      order: import("./systems/huntInsertion").HuntCompanionOrder;
    }[];
  };
  /** V7: one exact authored 2D world and hunter physical body at the outbound
   * extraction checkpoint; never regenerated independently on the return. */
  boardingWorldGeometryV7?: import("./systems/shipBoardingReturnPhysicsV7").BoardingReturnWorldSourceV7;
  /** V10: eyewitness report from actual original captive bodies in HuntCanvas. */
  boardingCaptivesWitnessV10?: import("./systems/shipBoardingCaptivesV10").BoardingCaptiveWitnessV10;
  boardingWorldHazardsV5?: {
    id: string; kind: string; x: number; y: number; width: number; height: number;
    damagePerSecond: number;
    cycle: { periodSeconds: number; activeSeconds: number; phaseSeconds: number } | null;
  }[];
  /** Simulation time of the same HuntCanvas at exit, for timed real hazards. */
  boardingHazardElapsedV5?: number;
  boardingHostilesV3?: {
    id: string;
    kind: "human" | "beast" | "yautja";
    archetype: string;
    x: number;
    /** V9: actual centre height and body height of this same surviving enemy. */
    yV9?: number;
    heightV9?: number;
    health: number;
    maxHealth: number;
    damage: number;
  }[];
  /** Actual companion extraction, bound to the live mission lease. */
  insertionOutcome?: import("./systems/huntInsertion").HuntInsertionOutcome;
  /** One prepared apprentice's own observed field proof, distinct from group score. */
  apprenticeTrialV5?: import("./systems/apprenticeTrialNativeV5").ApprenticeTrialEvidenceV5;
  missionId: MissionId;
  difficultyId: DifficultyId;
  outcome: MissionOutcome;
  /** SYS-01: only a boarded return without an Apex claim; not the quick abandon button. */
  physicalExtractionV1?: boolean;
  /** Observed target identity, injury and flight; not a new character. */
  preyContinuityV1?: import("./systems/huntPreyContinuityV1").PreyContinuityV1;
  score: number;
  elapsedSeconds: number;
  completedObjectiveIds: string[];
  honorEvents: HonorEvent[];
  /** Legacy aggregate quality remains authoritative for scoring. */
  trophyQuality: TrophyQuality | null;
  /** Empty when no removable trophy part was claimed. */
  trophyClaims: TrophyClaim[];
  /** Finite anatomical specimens are delivered only after successful extraction. */
  specimensV112?: FieldSpecimenV112[];
  /** IDs of actual completed operations; wear is applied once, including failed hunts. */
  toolUseIdsV112?: string[];
  /** Monotone actual encounter index, matching missionProgress.attempts at launch. */
  harvestEncounterRunV112?: number;
  kills: number;
  scans: number;
  /** Stable V7/V8 roster identities encountered during this hunt. */
  discoveredEnemyIds?: string[];
  /** Permanent discoveries survive success, death and voluntary extraction. */
  exploration?: ExplorationProgress;
  secondWindUsed: boolean;
  /** One observed, authored Guardian weapon-arm strike; bound to this encounter. */
  playerAnatomicalTraumaV1?: import("./systems/playerProstheticsCombatV1").PlayerAnatomicalTraumaV1;
  /** V146: armour pieces cracked by heavy hits; applied once to the campaign. */
  wearV146?: { heavyPieces: HunterPieceIdV146[] };
  /** V147: the hound that joined this hunt (orders carried out, wound, death). */
  houndV147?: HoundHuntReportV147;
  /** V2: actual scout return, bound to the campaign's owner and sortie run lease. */
  supportSortieV2?: HuntSupportSortieReportV2;
  /** V3: unused Wolf doses read from the native arsenal, bound to the departure. */
  fieldSupplyV3?: FieldSupplyReportV3;
  /** V2: exact carried/lost mask and damage, bound to its campaign departure. */
  biomaskCampaignV2?: BiomaskSortieReportV2;
  /** Actual physical mask at exit, including a V1 hunt launched before campaign wear tracking. */
  biomaskRuntimeV1?: import("./systems/biomaskLifecycleV1").BiomaskLifecycleV1 | null;
  completedAt: string;
}

// ---------------------------------------------------------------------------
// Versioned persistence model
// ---------------------------------------------------------------------------

export interface TrophyRecord extends TrophyClaim {
  missionId: MissionId;
  difficultyId: DifficultyId;
  score: number;
  claimedAt: string;
  /** Ritual work is persisted only after at least one workshop mini-game. */
  workshop?: {
    completedActions: Array<"clean" | "prepare" | "display" | "rite">;
    bestScore: number;
    lastCompletedAt: string;
  };
}

export interface MissionProgress {
  /** SYS-01 R3: last known unique Apex prey after a physical return. */
  preyContinuityV1?: import("./systems/huntPreyContinuityV1").PreyContinuityV1;
  /** SYS-01: last actually boarded tactical withdrawal; old saves have none. */
  lastPhysicalRetreatV1?: import("./systems/huntRetreatV1").ConfirmedHuntRetreatV1;
  status: MissionProgressStatus;
  attempts: number;
  completions: number;
  bestScore: number;
  bestTimeSeconds: number | null;
  bestDifficultyId: DifficultyId | null;
  completedObjectiveIds: string[];
  lastPlayedAt: string | null;
}

export interface PlayerProfile {
  hunterName: string;
  rankId: RankId;
  /**
   * V166 : rang acquis, jamais perdu quand l'honneur redescend (bible). Absent
   * d'une sauvegarde antérieure : la migration garde le rang qu'elle affichait.
   */
  acquiredRankIdV166?: RankId;
  /** Preserved pilot receipts pending support for their narrative rites. */
  rankTrialsV168?: unknown;
  honor: number;
  clanMarks: number;
  playTimeSeconds: number;
}

/** Pieces mounted by the workshop tree. Absent until the first one; only one branch a weapon reaches step 2. */
export interface WeaponCraftV1 {
  version: 1;
  weapons: Partial<Record<WeaponId, Record<"power" | "stealth" | "utility", 0 | 1 | 2>>>;
}

export interface PlayerInventory {
  weaponCraftV1?: WeaponCraftV1;
  /** Additive V112 ledger; missing old data migrates to an empty depot and sharp tool. */
  harvestV112?: HarvestInventoryV112;
  /** Purchased once at the armory; absence in an older save grants nothing. */
  fieldToolIds: FieldToolId[];
  unlockedWeaponIds: WeaponId[];
  unlockedGearIds: GearId[];
  unlockedArmorIds: ArmorId[];
  weaponUpgrades: Record<WeaponId, UpgradeLevel>;
  gearUpgrades: Record<GearId, UpgradeLevel>;
  armorUpgrades: Record<ArmorId, UpgradeLevel>;
}

export interface CodexProgress {
  unlockedEntryIds: CodexEntryId[];
  scanCounts: Partial<Record<CodexEntryId, number>>;
  /** Validated V7/V8 roster identities permanently revealed in the bestiary. */
  discoveredEnemyIds: string[];
}

export interface GameStatistics {
  missionsStarted: number;
  missionsCompleted: number;
  missionsFailed: number;
  totalKills: number;
  totalScans: number;
  secondWindsUsed: number;
  bestHuntStreak: number;
  currentHuntStreak: number;
}

export interface GameSettings {
  /** Optional on legacy saves; normalizer supplies a complete, versioned profile. */
  huntAccessibility?: HuntAccessibilityV112;
  difficultyId: DifficultyId;
  masterVolume: number;
  musicVolume: number;
  effectsVolume: number;
  screenShake: boolean;
  reducedGore: boolean;
  highContrastVision: boolean;
  controlBindings: ControlBindings;
}

export interface SaveGame {
  /** Active-play astronomy. Legacy campaigns begin at zero without offline catch-up. */
  planetaryClockV1?: import("./systems/planetaryClockV1").PlanetaryClockV1;
  /** Reconnaissance owns its own scene receipts, never campaign hunt rewards. */
  planetaryExpeditionsV1?: import("./systems/planetaryJournalV2").PlanetaryExpeditionJournalV2;
  /** Sealed, owned field supplies transported to regional camps; never native ammunition. */
  planetaryCampCargoV1?: import("./systems/planetaryCampCargoV1").PlanetaryCampCargoV1;
  /** Life careers use existing justice, cadets and war proofs; absent on legacy saves. */
  lifePathsV1?: import("./systems/lifePathsV1").LifePathsStateV1 | null;
  /** Individual apprentices and replayed training, separate from a ship berth. */
  apprenticeMentorshipV2?: import("./systems/apprenticeMentorshipV2").ApprenticeMentorshipStateV2 | null;
  /** Deliberate predation and its causal judicial record. */
  badBloodPredationV2?: import("./systems/badBloodPredationV2").BadBloodPredationStateV2 | null;
  /** Native hosted predation: its own sortie identity, causal justice and exact field resume. */
  badBloodNativeV3?: import("./systems/badBloodNativeV3").BadBloodNativeStateV3 | null;
  /** Received warrants and a physical interception bound to one exact departure. */
  enforcerPursuitV5?: import("./systems/enforcerPursuitV5").EnforcerPursuitStateV5 | null;
  pitCareer?: import("./systems/pitCampaignCareerSave").PitCareerProgress;
  /** Medical reconstruction and voluntary implants, bound to this campaign owner. */
  prostheticsV1?: import("./systems/playerProstheticsV1").PlayerProstheticsStateV1 | null;
  /** Optional pedagogical workshop; never a harvested trophy or promotion. */
  trophyTutorialV6?: import("./systems/trophyTutorialV6").TrophyTutorialStateV6 | null;
  /** Physical PLAN08 expedition, with distinct victory, crest and debrief receipts. */
  buriedCradle?: import("./systems/buriedCradleCampaign").BuriedCradleCampaign | null;
  elderPassageJudgmentV168?: import("./systems/elderPassageJudgmentV168").ElderPassageJudgmentV168 | null;
  elderMentoringV168?: import("./systems/elderMentoringV168").ElderMentoringV168 | null;
  elderAssemblyV168?: import("./systems/elderAssemblyV168").ElderAssemblyV168 | null;
  elderWorkshopV172?: import("./systems/elderWorkshopV172").ElderWorkshopV172 | null;
  eliteMasteryV170?: import("./systems/eliteMasteryV170").EliteMasteryV170 | null;
  /** Explicit residence, installed quarters and physical presence of recruited companions. */
  companionResidence?: import("./systems/companionResidence").CompanionResidenceState | null;
  /** Replayed physical incidents at the existing clan terminals, OPS-B01/B02/B03. */
  clanShipIncidents?: import("./systems/clanShipIncidents").ClanShipIncidentsState | null;
  /** Optional C-37 invitations and common hearing; historical incident receipts stay unchanged. */
  clanShipTrophyHearing?: import("./systems/clanShipTrophyHearing").ClanShipTrophyHearingState | null;
  /** Optional physical OPS-B04 return; existing incident/audience journals keep their meaning. */
  clanShipReturnEscort?: import("./systems/clanShipReturnEscort").ClanShipReturnEscortState | null;
  /** Optional owner-bound mobility register; legacy saves receive no property or permit. */
  mobilityV1?: import("./systems/mobility/ledger").MobilityLedger | null;
  /** Optional MOB-012 mount register (V153), separate from mobilityV1; written only once a mount action is confirmed. */
  mountsV153?: import("./systems/mobility/mountsV153").MountsV153 | null;
  /** Optional V156 mounted rides on the convoy yard, separate from mobilityV1; mountsV153 changes only on return. */
  mountRidesV156?: import("./systems/mobility/mountRidingV156").MountRidesV156 | null;
  /** Null preserves pre-prologue adult campaigns without retroactive narrative proof. */
  prologue: NurseryCampaignProgress | null;
  /** Actual Unblooded exercises and equipment; never the adult starter loadout. */
  youthTraining: YouthCampaignProgress | null;
  soloV66?: SoloV66Campaign | null;
  /** The unaccompanied trial is independent of the earlier supervised tracks. */
  soloV67?: SoloV67Campaign | null;
  soloV68?: SoloV68Campaign | null;
  soloV69?: SoloV69Campaign | null;
  /** First act of the original clan temple; independent of the later Blooded rite. */
  soloV70?: SoloV70Campaign | null;
  /** Local preparation only; never substitutes for a Blooded rite. */
  soloV90?: SoloV90Campaign | null;
  bloodedTempleV174?: import("./systems/bloodedTempleV174").BloodedTempleV174 | null;
  eliteRecognitionV174?: import("./systems/eliteRecognitionV174").EliteRecognitionV174 | null;
  quatzaRij?: import("./systems/quatzaRij").QuatzaRijCampaign | null;
  homeworldRegionV68?: HomeworldRegionStateV68 | null;
  parkedSpeeder?: HunterSpeeder | null;
  /** Physical city/biome connector; separate from expedition evidence. */
  homeworldPassageV67?: HomeworldPassageStateV67 | null;
  gameReserveV66?: GameReserveV66State | null;
  lastLooks?: import("./systems/lastLooks").LastLooksLedger;
  /** Managed reserve hunts: owned stasis occupants, a frozen manifest and its live field session. */
  reserveHuntV1?: import("./systems/reserveHuntV1").ReserveHuntStateV1 | null;
  /** Played, extracted source individuals awaiting atomic admission in managed stasis. */
  reserveCaptureIntakeV2?: import("./systems/reserveCaptureIntakeV2").ReserveCaptureIntakeV2 | null;
  reserveCaptureExpeditionV2?: import("./systems/reserveCaptureExpeditionV2").ReserveCaptureExpeditionSessionV2 | null;
  reserveSurvey?: import("./systems/reserveSurvey").ReserveSurveyRecord | null;
  /** Physical station inspections only; no hull acquisition or travel credit. */
  shipPreparationV88?: ShipPreparationStateV88 | null;
  /** Owner-bound physical shipyard work; no ownership without real rights. */
  shipAcquisitionV89?: ShipAcquisitionStateV89 | null;
  /** Visit to the AVP clan mothership; independent from the player's selected hull. */
  clanShipDocking?: import("./systems/clanShipDocking").ClanShipDockingState | null;
  /** Clan mandate, accepted contracts and recruited crew share the campaign transaction. */
  clanShipOperations?: import("./systems/clanShipOperations").ClanShipOperationsState | null;
  clanHullProjectV171?: import("./systems/clanHullProjectV171").ClanHullProjectV171 | null;
  /** Separate orbital castle visit, bound to this campaign and its personal hull. */
  wolfCastle?: import("./systems/wolfCastle").WolfCastleVisit | null;
  /** Arrival and frozen start configuration are written in one campaign transaction. */
  planetArrival?: import("./systems/planetArrival").PlanetArrivalState | null;
  planetArrivalRun?: import("./systems/planetArrivalRun").PlanetArrivalRun | null;
  /** Explicit campaign recruitment and readiness; never the tutorial's Saar/Vek duo. */
  expeditionRoster?: import("./systems/planetInsertion").ExpeditionRoster | null;
  shipInsertionEnergy?: import("./systems/shipInsertionEnergy").ShipInsertionEnergy | null;
  shipAppearance?: import("./systems/shipAppearance").ShipAppearance;
  playerAnchorage?: import("./systems/playerAnchorage").PlayerAnchorage;
  /** V212 : ruches écrites et voie du clan (Clan Leader, bible L-08) ; absent des anciennes sauvegardes. */
  clanLeaderV212?: import("./systems/clanLeaderV212").ClanLeaderV212;
  /** V213 : réserve (captifs, intrus), Warlord, Adjudicator (Reine Mère), Philosopher. */
  endgameV213?: import("./systems/endgameV213").EndgameV213;
  /** V229 : registre des terres sauvages du monde natal (honneur, matériaux, trophées, captures, lieux). */
  homeworldWildsV229?: import("./systems/homeworldWildsV229").HomeworldWildsV229;
  /** Played Badlands coastal sorties; separate from historical campaign missions. */
  badlandsNativeV1?: import("./systems/badlandsNativeProgressV1").BadlandsNativeProgressV1;
  /** Two Amengi chronicles, bound to this campaign; memory equipment is never saved here. */
  amengiCampaignV1?: import("./systems/amengiCampaignV1").AmengiCampaignProgressV1;
  homeworldHuntsV242?: import("./systems/homeworldHuntsV242").HuntsCampaignStateV242;
  homeworldHuntContentV243?: import("./systems/homeworldHuntDiscoveryV243").HuntContentCampaignV243;
  homeworldQuestsV244?: import("./systems/homeworldQuestsV244").RegionalQuestCampaignV244;
  homeworldQuestsV245?: import("./systems/homeworldQuestsV245").RegionalQuestCampaignV245;
  /** V134: versioned cosmetic gauntlet, research claims and owner binding; older saves may omit. */
  gauntletV134?: import("./systems/gauntletCampaignV134").GauntletCampaignV134 | null;
  /** V146: outfits, mode outfits, clan palette, earned cosmetics, heavy wear. */
  customizationV146?: CustomizationV146 | null;
  warNarrativeR2M035?: import("./systems/warNarrativeR2M035").WarNarrativeR2M035 | null;
  warConquestR2M037?: import("./systems/warConquestR2M037").WarConquestR2M037 | null;
  /** V147: trophy usages (display, worn, exchange ledger, studies); written after a first usage. */
  trophyUsagesV147?: import("./systems/trophyUsagesV147").TrophyUsagesV147 | null;
  /** V147: recruited hunting hounds, bond, wounds and permanent deaths. */
  houndsV147?: HuntingHoundsV147 | null;
  /** V2: owner-bound aviary/drone reserves; absence alone permits legacy migration. */
  supportFacilitiesV2?: HuntSupportFacilitiesV2;
  /** V3: Wolf case stocks at the depot; carried doses belong to native arsenal slots. */
  fieldSupplyV3?: FieldSupplyV3;
  /** V2: per-piece mask integrity and paid workshop receipts; absence alone permits legacy migration. */
  biomaskCampaignV2?: BiomaskCampaignV2;
  /** V147: infractions, played trials, verdicts, rank freeze and exile; older saves may omit. */
  tribunalV147?: import("./systems/honorTribunalV147").HonorTribunalV147 | null;
  /** V149: first residence, local respect, moves (BUILD5-07). Absent until first used. */
  residenceV149?: import("./systems/residenceV149").ResidenceStateV149 | null;
  /** V150: guests, room states and reminders of the residence (BUILD5-08). Absent until first used. */
  residenceLifeV150?: import("./systems/residenceLifeV150").ResidenceLifeV150 | null;
  /** V151 / STATE5-01: player origin O1..O6, set at character creation, plus origin transitions and relations. */
  originV151?: import("./systems/originsV151").OriginStateV151 | null;
  legacyFinaleR2?: import("./systems/legacyFinaleR2").LegacyFinaleR2 | null;
  /** V154: residence scenes S1–S3 played (gestures, decision, material use inscribed). Absent until first used. */
  residenceScenesV154?: import("./systems/residenceScenesV154").ResidenceScenesV154 | null;
  /** V158: voie originals (owner, single location, provenance mission) and the house material reserve. Absent until first used. */
  pathObjectsV158?: import("./systems/pathObjectsV158").PathObjectsV158 | null;
  /** V152: legs scellé (partie qui transmet) et héritage reçu (nouvelle partie). Absent tant qu'il n'est pas utilisé. */
  heritageV152?: import("./systems/heritageV152").HeritageStateV152 | null;
  /** V155: mode Hardcore choisi à la création (fixé) et mort définitive. Absent sur une partie normale. */
  hardcoreV155?: import("./systems/hardcoreV155").HardcoreStateV155 | null;
  /** V162: épreuve finale Black God (hors canon), victoire et sacrifice qui clôt la chronique. Absent tant qu'il n'est pas utilisé. */
  blackGodV162?: import("./systems/blackGodV162").BlackGodStateV162 | null;
  /** Exile finale: the three endings of a hunter who stayed Bad Blood; a lost last hunt closes the chronicle. Absent until the rendezvous. */
  exileFinaleV1?: import("./systems/exileFinaleStateV1").ExileFinaleStateV1 | null;
  /** V159: routes spatiales typées, voyage engagé et position du vaisseau (STATE5-18/19); absent des anciennes sauvegardes. */
  spaceRoutesV159?: import("./systems/spaceRoutesV159").SpaceRoutesStateV159 | null;
  /** V2: verified fate of boarded route contacts; independent of ship ownership. */
  spaceBoardingJournalV2?: import("./systems/shipBoardingJournalV2").ShipBoardingJournalV2 | null;
  /** V4: one validated ongoing evacuation bound to the route encounter.
   * This is a checkpoint only; never a ship prize or mission reward. */
  spaceBoardingResumeV4?: import("./systems/shipBoardingResumeV4").ShipBoardingSavedResumeV13 | null;
  /** Owner-bound journal of the independent first interstellar journey. */
  firstInterstellarV173?: import("./systems/firstInterstellarV173").FirstInterstellarStateV173 | null;
  /** Optional survey journal tied to the registered hull and R2-M023 return. */
  earthV171?: import("./systems/earthOkavangoV171").EarthOkavangoStateV171 | null;
  /** V276: confirmed trap programming, isolated to this campaign; no deployed devices or free recordings. */
  mimicryProfileV276?: import("./systems/mimicryProfileV276").MimicryProfileV276 | null;
  /** V160 : mini-arcs Lost Tribe / Serpent Clan, champ additif créé à la première épreuve acceptée. */
  minorArcsV160?: import("./systems/minorArcsV160").MinorArcsV160 | null;
  /** V163: contrats Queen Hunt et jalon firstQueenResolved ; champ additif, absent des anciennes sauvegardes. */
  queenHuntV163?: import("./systems/queenHuntV163").QueenHuntStateV163 | null;
  /** V165 : quête commune, module, branches Warp, voyage engagé et état de branche ; absent sur les anciennes sauvegardes. */
  warpEpochsV165?: import("./systems/warpEpochsV165").WarpEpochsStateV165 | null;
  /** V164 : branche Warp Tantalus 2204 (voyage, retour réservé, choix Echo-8) ; absente des anciennes sauvegardes. */
  tantalusV164?: import("./systems/tantalusV164").TantalusLedgerV164 | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  profile: PlayerProfile;
  inventory: PlayerInventory;
  loadout: Loadout;
  appearance: HunterAppearance;
  /** One persistent actor/profile identity across views; absent on legacy saves. */
  appearanceIdentityV3?: import("./systems/hunterAppearanceIdentityV3").HunterAppearanceIdentityV3;
  missionProgress: Record<MissionId, MissionProgress>;
  trophies: TrophyRecord[];
  codex: CodexProgress;
  exploration: ExplorationProgress;
  statistics: GameStatistics;
  settings: GameSettings;
  storyCompleted: boolean;
  /** Homeworld is a separate social destination; it does not replace campaign hunts. */
  homeworld: HomeworldProgress;
  /** Evidence and warrants are independent of honor and versus matches. */
  justice: JusticeProgress;
  /** Receipts for honour settled with its owning campaign. Unknown archives stay intact until inspected. */
  honorSourcesV169?: unknown;
}
