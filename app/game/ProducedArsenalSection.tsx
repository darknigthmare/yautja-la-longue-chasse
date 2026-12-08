"use client";

/* eslint-disable @next/next/no-img-element */
import { useMemo, useState } from "react";
import { GEAR_BY_ID, WEAPON_BY_ID } from "./data";
import { PRODUCED_ARSENAL, equipProducedArsenal, producedArsenalEntryVisual,
  selectedProducedArsenal, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";
import type { SaveGame } from "./types";
import styles from "./ProducedArsenalSection.module.css";
import ModularWeaponInspector from "./ModularWeaponInspector";
import { modularWeaponKit } from "./modularWeapons";
import WeaponModelGameplayDetails from "./WeaponModelGameplayDetails";

const searchText = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const viewLabel = (visual: ProducedArsenalVisual, index: number) => {
  if (visual.role === "component") return "Pièce détachée";
  if (visual.role === "projectile") return "Projectile";
  if (visual.role === "support") return "Support";
  if (visual.role === "effect") return "Décharge";
  if (visual.role === "sheath") return "Fourreau";
  if (visual.role === "paired") return "Seconde lame";
  if (visual.state === "folded") return "Replié";
  if (visual.state === "coiled") return "Enroulé";
  if (visual.state === "extended" || visual.state === "deployed") return "Déployé";
  if (visual.role === "alternate") return "Autre face";
  return index === 0 ? "Vue principale" : `Vue ${index + 1}`;
};

function ProducedArsenalCard({ entry, save, disabled, onEquip }: {
  entry: ProducedArsenalEntry; save: SaveGame; disabled: boolean; onEquip: (id: string) => boolean;
}) {
  const [viewId, setViewId] = useState(entry.defaultAssetId);
  const [partsOpen, setPartsOpen] = useState(false);
  const visual = entry.visuals.find(view => view.id === viewId) ?? producedArsenalEntryVisual(entry);
  const equipment = entry.binding.kind === "weapon" ? WEAPON_BY_ID[entry.binding.id] : GEAR_BY_ID[entry.binding.id];
  const equipped = (entry.binding.kind === "weapon" ? save.loadout.weaponIds.includes(entry.binding.id)
    : save.loadout.gearIds.includes(entry.binding.id))
    && selectedProducedArsenal(save.appearance, entry.binding.id)?.id === entry.id;
  const choice = equipProducedArsenal(save, entry.id);
  const unavailable = !choice.ok ? choice.failure : null;
  const upgradeLevel = entry.binding.kind === "weapon" ? save.inventory.weaponUpgrades[entry.binding.id] : 0;
  const kit = modularWeaponKit(visual.id);
  return <article className={`${styles.card} ${equipped ? styles.equipped : ""}`} data-produced-arsenal={entry.id}>
    <div className={styles.art}>
      <a href={visual.src} target="_blank" rel="noreferrer" aria-label={`Ouvrir la vue complète de ${entry.label}`}>
        <img src={`/assets/produced-arsenal/previews/${visual.id}.webp`} alt={entry.label} width={visual.width} height={visual.height}
          loading="lazy" decoding="async" data-produced-asset={visual.id} />
      </a>
    </div>
    <p className={styles.family}>{equipment.name}</p>
    <h3>{entry.label}</h3>
    {entry.visuals.length > 1 && <div className={styles.views} role="group" aria-label={`Vues de ${entry.label}`}>
      {entry.visuals.map((view, index) => <button key={view.id} type="button"
        data-produced-view={view.id} aria-pressed={visual.id === view.id} onClick={() => setViewId(view.id)}>
        {viewLabel(view, index)}
      </button>)}
    </div>}
    {visual.role === "component" && <p className={styles.description}>Pièce séparée de cet équipement ; le modèle complet reste équipé en chasse.</p>}
    <p className={styles.description}>{equipment.description}</p>
    {entry.binding.id==='plasma-caster'&&kit?.includesMount&&<p className={styles.description}>
      Ce modèle comprend son propre support d’épaule et remplace le bras séparé de l’équipement.</p>}
    <WeaponModelGameplayDetails entry={entry} level={upgradeLevel}/>
    {kit && <details className={styles.details} onToggle={event => setPartsOpen(event.currentTarget.open)}
      data-produced-parts={entry.id}>
      <summary>Vue complète et {kit.parts.length} pièces séparées</summary>
      {partsOpen && <ModularWeaponInspector visualId={visual.id} upgradeLevel={upgradeLevel}/>}
    </details>}
    <button className={`button ${styles.equip}`} type="button" aria-label={`Équiper ${entry.label}`}
      disabled={disabled || equipped || !!unavailable} onClick={() => onEquip(entry.id)}>
      {equipped ? "Équipé" : unavailable === "locked" ? save.profile.honor < equipment.unlock.minimumHonor
        ? `${equipment.unlock.minimumHonor} honneur requis` : "Famille à débloquer en campagne"
        : unavailable === "capacity-exceeded" ? "Emport de l’armure insuffisant" : "Équiper"}
    </button>
    <details className={styles.details}>
      <summary>Référence et variantes</summary>
      <p>{entry.note}</p>
      <p>Les vues et les états appartiennent au même équipement. Le choix de vue dans cette fiche sert à l’examiner.</p>
      {entry.sourceUrls.slice(0, 3).map((url, index) => <a key={url} href={url} target="_blank" rel="noreferrer">
        Référence {index + 1}
      </a>)}
    </details>
  </article>;
}

export default function ProducedArsenalSection({ save, disabled = false, onEquip }: {
  save: SaveGame; disabled?: boolean; onEquip: (id: string) => boolean;
}) {
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("all");
  const families = useMemo(() => Array.from(new Map(PRODUCED_ARSENAL.map(entry => [entry.binding.id,
    entry.binding.kind === "weapon" ? WEAPON_BY_ID[entry.binding.id].name : GEAR_BY_ID[entry.binding.id].name])).entries())
    .sort((a, b) => a[1].localeCompare(b[1], "fr")), []);
  const entries = useMemo(() => PRODUCED_ARSENAL.filter(entry =>
    (family === "all" || entry.binding.id === family)
    && searchText(`${entry.label} ${entry.character} ${entry.family}`).includes(searchText(query.trim()))), [family, query]);
  return <section className={styles.section} aria-labelledby="produced-arsenal-title">
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>Collection du clan</p><h2 id="produced-arsenal-title">Armes produites</h2></div>
      <p aria-live="polite">{entries.length} / {PRODUCED_ARSENAL.length} équipements</p>
    </header>
    <p>Choisissez le modèle à porter en chasse. Son visuel et son équipement sont enregistrés ensemble dans votre campagne.</p>
    <div className={styles.filters}>
      <label>Rechercher un modèle<input type="search" value={query} onChange={event => setQuery(event.target.value)}
        placeholder="Ahab, Snake, Kwei…" /></label>
      <label>Famille<select value={family} onChange={event => setFamily(event.target.value)}>
        <option value="all">Toutes les familles</option>
        {families.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
    </div>
    {entries.length ? <div className={styles.grid}>{entries.map(entry =>
      <ProducedArsenalCard key={entry.id} entry={entry} save={save} disabled={disabled} onEquip={onEquip} />)}
    </div> : <p>Aucun équipement ne correspond à cette recherche.</p>}
  </section>;
}
