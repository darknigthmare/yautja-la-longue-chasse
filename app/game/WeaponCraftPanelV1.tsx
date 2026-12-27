"use client";
import { useState } from "react";
import { WEAPONS } from "./data";
import { effectiveWeaponStats } from "./systems/arsenal";
import { CRAFT_BRANCHES_V1, CRAFT_BRANCH_LABELS_V1, CRAFT_MATERIALS_V1, craftStepsV1, craftStockV1, hasWeaponCraftV1, quoteWeaponCraftV1,
  spendableHonorV1, type CraftBranchV1, type CraftEffectV1, type CraftMaterialV1, type CraftQuoteV1 } from "./systems/weaponCraftV1";
import type { SaveGame, WeaponId } from "./types";
import styles from "./WeaponCraftPanelV1.module.css";

const EFFECTS: Readonly<Record<keyof CraftEffectV1, string>> = {
  damage: "Dégâts", heavyDamage: "Coup lourd", cooldownSeconds: "Délai", rangePx: "Portée", projectileSpeedPx: "Vitesse du projectile",
  staminaCost: "Endurance", energyCost: "Énergie", noise: "Bruit", splash: "Souffle", hits: "Proie touchée",
};
const change = (key: string, value: number) => key === "hits" ? `+${value}` : `${value > 1 ? "+" : "−"}${Math.round(Math.abs(value - 1) * 100)} %`;
const costText = (quote: CraftQuoteV1) => [`${quote.honor} honneur`,
  ...(Object.entries(quote.materials) as [CraftMaterialV1, number][]).map(([kind, amount]) => `${amount} ${CRAFT_MATERIALS_V1[kind].name.toLowerCase()}`)].join(" · ");
const REFUSALS: Readonly<Record<NonNullable<CraftQuoteV1["refusal"]>, (quote: CraftQuoteV1) => string>> = {
  "no-tree": () => "Aucune pièce pour cette arme", locked: () => "Arme non acquise", done: () => "Montée",
  previous: () => "Première pièce requise", level: quote => `Forge niveau ${quote.level} requise`,
  honor: () => "Honneur insuffisant", materials: () => "Matériaux insuffisants", unreadable: () => "Registre illisible, conservé tel quel",
};

/** The workshop tree. `onForge` only answers true once the write is confirmed. */
export default function WeaponCraftPanelV1({ save, disabled, onForge }: {
  save: SaveGame; disabled: boolean;
  onForge(weaponId: WeaponId, branch: CraftBranchV1, step: 1 | 2): { ok: boolean; message: string };
}) {
  const weapons = WEAPONS.filter(weapon => hasWeaponCraftV1(weapon.id) && save.inventory.unlockedWeaponIds.includes(weapon.id));
  const [picked, setPicked] = useState<WeaponId>(save.loadout.weaponIds[0]), [message, setMessage] = useState("");
  const weapon = weapons.find(({ id }) => id === picked) ?? weapons[0];
  if (!weapon) return null;
  const stock = craftStockV1(save.inventory), steps = craftStepsV1(save.inventory, weapon.id), stats = effectiveWeaponStats(weapon.id, save.inventory.weaponUpgrades[weapon.id] ?? 0, save.inventory.weaponCraftV1);
  return (
    <section className={styles.panel} data-weapon-craft-v1={weapon.id} aria-labelledby="weapon-craft-title">
      <h2 id="weapon-craft-title">Arbre d&apos;amélioration</h2>
      <p className={styles.lead}>Trois branches par arme, payées en honneur et avec les prises du dépôt. Une seule branche porte la seconde pièce :
        en monter une autre démonte la précédente. La forge prend d&apos;abord les prises les plus abîmées, puis la réserve. Trophées exposés et prises sur l&apos;établi restent intacts.</p>
      <ul className={styles.stock} aria-label="Réserve de la forge">
        <li><b data-craft-honor>{spendableHonorV1(save.profile)}</b> honneur au-dessus de ton rang</li>
        {(Object.keys(CRAFT_MATERIALS_V1) as CraftMaterialV1[]).map(kind => <li key={kind} data-craft-stock={kind} title={`Sources : ${CRAFT_MATERIALS_V1[kind].source}`}>
          <b>{stock[kind]}</b> {CRAFT_MATERIALS_V1[kind].name}</li>)}
      </ul>
      <label className={styles.pick}>Arme
        <select value={weapon.id} onChange={event => { setPicked(event.target.value as WeaponId); setMessage(""); }}>
          {weapons.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <p className={styles.status}>Dégâts {Math.round(stats.damage)} · coup lourd {Math.round(stats.heavyDamage)} · délai {stats.cooldownSeconds.toFixed(2).replace(".", ",")} s
        {stats.craft?.noise && stats.craft.noise !== 1 ? ` · bruit ${change("noise", stats.craft.noise)}` : ""}</p>
      <div className={styles.tree}>
        {CRAFT_BRANCHES_V1.map(branch => <div key={branch} className={styles.branch}>
          <h3>{CRAFT_BRANCH_LABELS_V1[branch]}</h3>
          {([1, 2] as const).map(step => {
            const quote = quoteWeaponCraftV1(save, weapon.id, branch, step), rung = quote.rung;
            return rung && <article key={step} className={styles.rung} data-owned={steps[branch] >= step} data-craft-rung={`${branch}-${step}`}>
              <h4>{rung.name}</h4>
              <p>{rung.text}</p>
              <ul className={styles.effects}>
                {(Object.entries(rung.effect) as [keyof CraftEffectV1, number][]).map(([key, value]) => <li key={key}>{EFFECTS[key]} {change(key, value)}</li>)}
              </ul>
              {quote.refusal !== "done" && <p className={styles.cost}>{costText(quote)}</p>}
              <button type="button" className="ghost-button" disabled={disabled || quote.refusal !== null}
                onClick={() => setMessage(onForge(weapon.id, branch, step).message)}>
                {quote.refusal ? REFUSALS[quote.refusal](quote) : quote.replaces ? `Monter et démonter « ${CRAFT_BRANCH_LABELS_V1[quote.replaces]} »` : "Monter la pièce"}
              </button>
            </article>;
          })}
        </div>)}
      </div>
      <p role="status" className={styles.status}>{message}</p>
    </section>
  );
}
