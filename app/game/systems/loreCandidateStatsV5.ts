import type { LoreGapCandidateV5 } from "./loreCoverageAuditV5";
import { ADDITIONAL_STAT_BLUEPRINTS_V1 } from "./acquisitionStatBlueprintsV1";
import { MOBILITY_CATALOGUE } from "./mobility/catalogue";

/** Non-canonical game-design targets, never damage or ownership grants. */
export interface LoreCandidateStatV5 {
  readonly id: string;
  readonly label: string;
  readonly value: number | string | null;
  readonly unit: string;
  readonly evidence: "design-only" | "source-catalogue" | "missing";
}

const stat = (id: string, label: string, unit: string) => ({ id, label, unit });
const biological = [
  stat("health", "Vie maximale", "PV"), stat("bodyArmor", "Protection biologique", "points"),
  stat("melee", "Dégâts de mêlée", "points"), stat("range", "Portée d'attaque", "u"),
  stat("cooldown", "Cadence", "s"), stat("speed", "Vitesse de marche", "u/s"),
  stat("sprint", "Vitesse de fuite", "u/s"), stat("jump", "Saut", "u"),
  stat("stamina", "Endurance", "points"), stat("staminaRegen", "Récupération", "pt/s"),
  stat("sense", "Perception", "/100"), stat("stealth", "Furtivité", "/100"),
  stat("aggression", "Agressivité", "/100"), stat("fear", "Peur", "/100"),
  stat("resistAcid", "Résistance acide", "%"), stat("resistHeat", "Résistance chaleur", "%"),
  stat("resistCold", "Résistance froid", "%"), stat("resistToxic", "Résistance toxine", "%"),
  stat("mass", "Masse", "kg"), stat("size", "Échelle/collision", "u"),
] as const;
const beast = [
  ...biological,
  stat("detectRadius", "Rayon de détection", "u"),
  stat("chargeDamage", "Dégâts de charge", "points"),
  stat("weakPoint", "Point faible / ouverture", "profil"),
  stat("hitboxStates", "États de hitbox", "profils"),
  stat("territory", "Territoire / biome", "zone"),
  stat("social", "Comportement de meute", "profil"),
  stat("lootSource", "Trophée et provenance", "objet"),
] as const;

export const LORE_SPECIALIZED_STAT_BLUEPRINTS_V5 = {
  "fauna-boss": [
    ...beast, stat("phases", "Phases du boss", "phases"),
    stat("regeneration", "Régénération biologique", "PV/s"),
    stat("stagger", "Seuil d'étourdissement", "points"),
    stat("enrage", "Changement d'agressivité", "seuil"),
    stat("arenaScale", "Taille de l'arène", "u"),
    stat("areaAttack", "Dégâts de zone", "points"),
    stat("breakableParts", "Parties détachables", "pièces"),
  ],
  "fauna-enemy": [
    ...beast, stat("spawning", "Conditions de rencontre", "biomes"),
    stat("tamingPolicy", "Domestication possible ?", "statut"),
    stat("injury", "Blessures appliquées", "points"),
    stat("escape", "Comportement de fuite", "stratégie"),
  ],
  "fauna-companion": [
    ...beast, stat("bond", "Confiance / lien spécifique", "/100"),
    stat("obedience", "Réponse aux ordres", "/100"),
    stat("healthState", "État de soins", "état"),
    stat("growth", "Stade de croissance", "âge"),
    stat("shelledRoll", "Déplacement en boule / carapace", "profil"),
    stat("protect", "Protection d'allié", "points"),
    stat("habitat", "Habitat autorisé", "lieu"),
    stat("food", "Nourriture", "type"),
    stat("transport", "Mode d'embarquement", "contraintes"),
    stat("deathPolicy", "Règle de décès / rappel", "statut"),
  ],
  "hazard-flora": [
    stat("contactDamage", "Dégâts au contact", "points"),
    stat("damageType", "Nature des dégâts", "type"),
    stat("collision", "Gabarit de collision", "u"),
    stat("attackRange", "Portée de l'attaque", "u"),
    stat("triggerRadius", "Rayon de déclenchement", "u"),
    stat("triggerLatency", "Réaction de la plante", "s"),
    stat("attackCooldown", "Cadence du piège", "s"),
    stat("grapple", "Force d'agrippement", "points"),
    stat("release", "Temps de libération", "s"),
    stat("breakStrength", "Seuil de bris", "points"),
    stat("health", "Résistance organique", "PV"),
    stat("resistFire", "Résistance au feu", "%"),
    stat("resistAcid", "Résistance acide", "%"),
    stat("regrowth", "Temps de repousse", "cycles"),
    stat("spread", "Propagation", "u"),
    stat("hazardZone", "Surface dangereuse", "u²"),
    stat("animation", "Segments animés", "parties"),
    stat("biomes", "Biomes et altitude", "zones"),
    stat("lightResponse", "Réponse à la lumière", "type"),
    stat("loot", "Récupération biologique", "objets"),
    stat("worldPersistence", "Persistance des coupes", "état"),
  ],
  "weapon-asset": [
    stat("damage", "Dégâts directs", "points"), stat("damageType", "Type de dégâts", "type"),
    stat("dps", "Dégâts par seconde", "DPS"), stat("reach", "Portée", "u"),
    stat("windup", "Temps de préparation", "ms"), stat("recovery", "Récupération", "ms"),
    stat("cooldown", "Cadence", "s"), stat("staminaCost", "Coût endurance", "points"),
    stat("energyCost", "Consommation énergie", "points"),
    stat("armorPenetration", "Pénétration de protection", "%"),
    stat("hitbox", "Hitbox / segments", "parties"), stat("grapple", "Force de traction", "points"),
    stat("sweepRadius", "Rayon d'attaque", "u"), stat("projectileSpeed", "Vitesse projectile", "u/s"),
    stat("stagger", "Étourdissement", "ms"), stat("knockback", "Repoussement", "u"),
    stat("status", "Effet spécial", "statut"), stat("heat", "Surchauffe", "points"),
    stat("durability", "Durabilité", "%"), stat("ammo", "Charges", "nombre"),
    stat("hands", "Mains nécessaires", "nombre"), stat("rigPoints", "Pivots d'armes", "points"),
    stat("techTier", "Palier technologique", "palier"),
    stat("sourceVersion", "Version canonique de l'arme", "œuvre"),
    stat("animationCount", "Animations propres", "clips"),
  ],
  "gear-asset": [
    stat("scanRadius", "Rayon de détection", "u"), stat("battery", "Énergie stockée", "points"),
    stat("duration", "Durée de déploiement", "s"), stat("cooldown", "Temps de recharge", "s"),
    stat("stealth", "Signature furtive", "%"), stat("signalRange", "Portée de liaison", "u"),
    stat("speed", "Vitesse autonome", "u/s"), stat("flightHeight", "Altitude", "u"),
    stat("camera", "Angle de détection", "degrés"), stat("targets", "Cibles marquées", "nombre"),
    stat("health", "Intégrité", "PV"), stat("armor", "Protection", "points"),
    stat("jamResistance", "Résistance au brouillage", "%"),
    stat("markDuration", "Durée du marquage", "s"),
    stat("targetPolicy", "Cibles autorisées", "statut"),
    stat("remoteOrders", "Commandes disponibles", "ordres"),
    stat("components", "Pièces modulaires", "parties"),
    stat("repair", "Coût de réparation", "ressources"),
    stat("ammo", "Charges consommables", "nombre"),
    stat("rigPlacement", "Point d'ancrage", "pivot"),
    stat("visibility", "Effet de camouflage", "type"),
    stat("animationCount", "Animations propres", "clips"),
  ],
} as const;

/** Audit checklists use a distinct production namespace; they do not
 * overwrite live gameplay fields and no unimplemented number becomes zero. */
export function loreCandidateStatsV5(entry: LoreGapCandidateV5): readonly LoreCandidateStatV5[] {
  const name = entry.balancing.statsBlueprintKind;
  const generic = ADDITIONAL_STAT_BLUEPRINTS_V1[name as keyof typeof ADDITIONAL_STAT_BLUEPRINTS_V1];
  const specific = LORE_SPECIALIZED_STAT_BLUEPRINTS_V5[name as keyof typeof LORE_SPECIALIZED_STAT_BLUEPRINTS_V5];
  const source = generic ?? specific ?? [];
  const unique = new Set<string>();
  const entries: LoreCandidateStatV5[] = [];
  for (const field of source) {
    if (unique.has(field.id)) continue;
    unique.add(field.id);
    entries.push({ id: field.id, label: field.label, unit: field.unit, value: null, evidence: "design-only" });
  }
  // Existing real model *catalogue indices* may be displayed as source facts,
  // but they are NOT attributes of a new creature or playable actor.
  const sourceModel = MOBILITY_CATALOGUE.find(model => model.id === entry.existing.mobilityModelId);
  if (sourceModel) {
    for (const [id,value] of Object.entries(sourceModel.stats)) {
      const key = "source-model-" + id;
      if (unique.has(key)) continue;
      unique.add(key);
      entries.push({ id:key,label:"Indice du modèle déjà catalogué · "+id,value,unit:"/10",evidence:"source-catalogue" });
    }
  }
  return entries;
}
