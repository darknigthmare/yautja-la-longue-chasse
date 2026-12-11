"use client";

import { useState } from "react";
import { GEAR_BY_ID, WEAPON_BY_ID } from "./data";
import {
  HUNTER_WEAPON_SKINS_V5, hunterWeaponSkinV5, isWeaponSkinEquipmentIdV5,
  resolveHunterWeaponSkinV5, type HunterWeaponSkinIdV5, type WeaponSkinEquipmentIdV5,
} from "./hunterWeaponSkinsV5";
import type { GearId, HunterAppearance, WeaponId } from "./types";
import styles from "./hunter-weapon-skins-v5.module.css";

export type WeaponSkinChoiceV5 = HunterWeaponSkinIdV5 | null | "inherit";

/** Controlled editor: follows its owner's draft; the Forge owns persistence. */
export default function HunterWeaponSkinControlsV5({
  appearance, weaponIds, gearIds, disabled = false, onSelect,
}: {
  appearance: HunterAppearance;
  weaponIds: readonly WeaponId[];
  gearIds: readonly GearId[];
  disabled?: boolean;
  onSelect: (equipmentId: WeaponSkinEquipmentIdV5, choice: WeaponSkinChoiceV5) => void;
}) {
  const [selectedEquipment, setSelectedEquipment] = useState<WeaponSkinEquipmentIdV5>("plasma-caster");
  const equipment = [...new Set([...weaponIds, ...gearIds])].filter(isWeaponSkinEquipmentIdV5);
  const equipmentId = equipment.find(id => id === selectedEquipment) ?? equipment[0];
  if (!equipmentId) return null;
  const selected = resolveHunterWeaponSkinV5(appearance, equipmentId);
  const label = (id: WeaponSkinEquipmentIdV5) => id === "netgun" ? GEAR_BY_ID.netgun.name : WEAPON_BY_ID[id].name;
  const value = selected.mode === "original" ? "original" : selected.skinId ?? "inherit";
  return <section className={styles.panel} aria-label="Habillages cosmétiques des armes" data-weapon-skin-control
    data-weapon-skin-equipment={equipmentId} data-weapon-skin-id={selected.skinId ?? ""} data-weapon-skin-mode={selected.mode}>
    <header><h3>Habillages d’armes</h3><p>Une finition propre à chaque arme, conservée avec ton apparence.</p></header>
    <fieldset disabled={disabled}>
      <label>Arme équipée<select aria-label="Arme à habiller" value={equipmentId}
        onChange={event => { if (isWeaponSkinEquipmentIdV5(event.target.value)) setSelectedEquipment(event.target.value); }}>
        {equipment.map(id => <option key={id} value={id}>{label(id)}</option>)}
      </select></label>
      <label>Habillage<select aria-label="Skin de l’arme" value={value}
        onChange={event => {
          const next = event.target.value;
          if (next === "inherit") onSelect(equipmentId, "inherit");
          else if (next === "original") onSelect(equipmentId, null);
          else { const skin = hunterWeaponSkinV5(next); if (skin) onSelect(equipmentId, skin.id); }
        }}>
        <option value="inherit">Couleurs habituelles</option><option value="original">Sans habillage ajouté</option>
        {HUNTER_WEAPON_SKINS_V5.map(skin => <option key={skin.id} value={skin.id}>{skin.label}</option>)}
      </select></label>
    </fieldset>
    <div className={styles.selection} aria-live="polite">
      {selected.skin && <span className={styles.swatches} aria-label="Palette proposée par cet habillage">
        {(["primary", "secondary", "accent"] as const).map(zone => <span key={zone}
          style={{ backgroundColor: selected.skin!.colors[zone] ?? "transparent" }} />)}
      </span>}
      <p>{selected.skin?.description ?? "L’arme conserve ses réglages de couleur habituels."}</p>
    </div>
    <p className={styles.note}>Le modèle et ses caractéristiques restent conservés. Tes couleurs manuelles sont prioritaires.
      Ces trois finitions sont des créations du jeu.</p>
  </section>;
}
