import type { ProducedArsenalEntry } from "./producedArsenal";
import type { UpgradeLevel } from "./types";
import { effectiveWeaponStats } from "./systems/arsenal";
import { resolveWeaponModelAttack, resolveWeaponModelGameplay } from "./systems/weaponModelGameplay";
import styles from "./ProducedArsenalSection.module.css";

const number = (value: number) => value.toLocaleString("fr", { maximumFractionDigits: 2 });

/** Use the combat resolvers, so model tuning and saved upgrades stay visible together. */
export default function WeaponModelGameplayDetails({ entry, level = 0 }: {
  entry: ProducedArsenalEntry; level?: UpgradeLevel;
}) {
  if (entry.binding.kind !== "weapon") return null;
  const weaponId = entry.binding.id;
  const profile = resolveWeaponModelGameplay(weaponId, entry.id);
  const base = effectiveWeaponStats(weaponId, level);
  const attack = resolveWeaponModelAttack(weaponId, base, 0, entry.id);
  const charged = resolveWeaponModelAttack(weaponId, base, Number.MAX_SAFE_INTEGER, entry.id);
  // Match the native support actions and exported register: the family base
  // damage belongs to damaging variants such as Jotun, not its targeting modules.
  const utility = ["targeting", "shield", "stabilizer", "recon"].includes(profile.mechanism);
  const value = (normal: number, full = normal) => charged.chargeRatio > 0 && normal !== full
    ? `${number(normal)} → ${number(full)}` : number(normal);
  const wristSide = entry.visuals.find(visual => visual.id === entry.defaultAssetId)?.registration.wristSide;
  return <details className={styles.details} data-weapon-gameplay={entry.id} data-upgrade-level={base.upgradeLevel}>
    <summary>Actions et valeurs du modèle</summary>
    <p>{profile.actions.join(" · ")}</p>
    {wristSide && <p>Montage : avant-bras {wristSide === "left" ? "gauche" : "droit"}.</p>}
    <p>Valeurs du jeu, amélioration niveau {base.upgradeLevel}, avant les bonus d’armure et de situation.
      {charged.chargeRatio > 0 && " La flèche va du tir simple à la charge maximale."}</p>
    <dl className={styles.mechanismStats}>
      <dt>Dégâts de base</dt><dd data-weapon-stat="damage">{value(utility ? 0 : attack.damage, utility ? 0 : charged.damage)}</dd>
      <dt>Récupération</dt><dd data-weapon-stat="cooldown">{value(attack.cooldownSeconds, charged.cooldownSeconds)} s</dd>
      {attack.meleeReachPx > 0 && <><dt>Allonge</dt><dd data-weapon-stat="reach">{value(attack.meleeReachPx, charged.meleeReachPx)} px</dd></>}
      {attack.rangePx > 0 && <><dt>Portée</dt><dd data-weapon-stat="range">{value(attack.rangePx, charged.rangePx)} px</dd></>}
      {attack.projectileSpeedPx > 0 && <><dt>Vitesse du projectile</dt><dd>{value(attack.projectileSpeedPx, charged.projectileSpeedPx)} px/s</dd></>}
      <dt>Énergie</dt><dd data-weapon-stat="energy">{value(attack.energyCost, charged.energyCost)}</dd>
      <dt>Endurance</dt><dd>{value(attack.staminaCost, charged.staminaCost)}</dd>
      {base.ammo !== null && <><dt>Munitions initiales</dt><dd>{base.ammo}</dd></>}
      {profile.magazineCapacity > 0 && <><dt>Chargeur</dt><dd>{profile.magazineCapacity} tirs</dd>
        <dt>Recharge</dt><dd>{number(profile.reloadSeconds)} s</dd></>}
      {profile.heatPerUse > 0 && <><dt>Chaleur par usage</dt><dd>{number(profile.heatPerUse)} / 100</dd>
        <dt>Refroidissement</dt><dd>{number(profile.coolingPerSecond)} / s</dd></>}
      {profile.deploySeconds > 0 && <><dt>Déploiement</dt><dd>{number(profile.deploySeconds)} s</dd></>}
      {profile.burstCount > 1 && <><dt>Salve</dt><dd>{profile.burstCount} projectiles</dd>
        <dt>Intervalle de salve</dt><dd>{number(profile.burstIntervalSeconds)} s</dd></>}
      {profile.restrainSeconds > 0 && <><dt>Immobilisation</dt><dd>{number(profile.restrainSeconds)} s</dd></>}
      {profile.pullSpeedPx > 0 && <><dt>Traction</dt><dd>{number(profile.pullSpeedPx)} px/s</dd></>}
      {profile.pushSpeedPx > 0 && <><dt>Recul de la cible</dt><dd>{number(profile.pushSpeedPx)} px/s</dd></>}
      {profile.maxTargetHits !== null && <><dt>Cibles par attaque</dt><dd>{profile.maxTargetHits}</dd></>}
      {profile.bleeding && <><dt>Saignement par entaille</dt><dd>{number(profile.bleeding.damagePerPulse)} dégâts / {number(profile.bleeding.intervalSeconds)} s</dd>
        <dt>Durée du saignement</dt><dd>{number(profile.bleeding.durationSeconds)} s</dd>
        <dt>Entailles cumulables</dt><dd>{profile.bleeding.maxStacks}</dd></>}
    </dl>
    <p>{profile.gameplayNote}</p>
  </details>;
}
