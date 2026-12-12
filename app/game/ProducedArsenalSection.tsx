"use client";

/* eslint-disable @next/next/no-img-element */
import { useMemo, useRef, useState } from "react";
import { GEAR_BY_ID, WEAPON_BY_ID } from "./data";
import { badBloodContentAllowedV1, isBadBloodArsenalEntryV1 } from "./systems/badBloodContentV1";
import { PRODUCED_ARSENAL, equipProducedArsenal, producedArsenalEntryVisual,
  selectedProducedArsenal, type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";
import type { SaveGame } from "./types";
import styles from "./ProducedArsenalSection.module.css";
import ModularWeaponInspector from "./ModularWeaponInspector";
import { modularWeaponKit } from "./modularWeapons";
import WeaponModelGameplayDetails from "./WeaponModelGameplayDetails";

const searchText = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const PAGE_SIZE_V252 = 12;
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

function ProducedArsenalCard({ entry, save, disabled, onEquip, viewId, onView }: {
  entry: ProducedArsenalEntry; save: SaveGame; disabled: boolean; onEquip: (id: string) => boolean;
  viewId?: string; onView: (id: string) => void;
}) {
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
        {visual.sourceRect ? <svg role="img" aria-label={entry.label} width="100%" height="166"
          data-produced-asset={visual.id}
          viewBox={`${visual.sourceRect.x} ${visual.sourceRect.y} ${visual.sourceRect.width} ${visual.sourceRect.height}`}>
          <image href={visual.src} width={visual.width} height={visual.height} />
        </svg> : <img src={`/assets/produced-arsenal/previews/${visual.id}.webp`} alt={entry.label} width={visual.width} height={visual.height}
          loading="lazy" decoding="async" data-produced-asset={visual.id} />}
      </a>
    </div>
    <p className={styles.family}>{equipment.name}</p>
    <h3>{entry.label}</h3>
    {entry.visuals.length > 1 && <div className={styles.views} role="group" aria-label={`Vues de ${entry.label}`}>
      {entry.visuals.map((view, index) => <button key={view.id} type="button"
        data-produced-view={view.id} aria-pressed={visual.id === view.id} onClick={() => onView(view.id)}>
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
        : unavailable === "capacity-exceeded" ? "Emport de l’armure insuffisant"
          : unavailable === "era-unavailable" ? "Âge lointain à atteindre"
            : unavailable === "bad-blood-only" ? "Réservé aux Bad Bloods" : "Équiper"}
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
  const [page, setPage] = useState(0);
  // Keep the inspected view as an ID; previous pages do not retain image nodes.
  const [views, setViews] = useState<Readonly<Record<string, string>>>({});
  const resultsHeading = useRef<HTMLParagraphElement>(null);
  const families = useMemo(() => Array.from(new Map(PRODUCED_ARSENAL.map(entry => [entry.binding.id,
    entry.binding.kind === "weapon" ? WEAPON_BY_ID[entry.binding.id].name : GEAR_BY_ID[entry.binding.id].name])).entries())
    .sort((a, b) => a[1].localeCompare(b[1], "fr")), []);
  // Models reserved for Bad Bloods are listed only once the clan has declared the player one.
  const badBlood = badBloodContentAllowedV1(save.justice?.declaration);
  const entries = useMemo(() => PRODUCED_ARSENAL.filter(entry =>
    (badBlood || !isBadBloodArsenalEntryV1(entry.id)) && (family === "all" || entry.binding.id === family)
    && searchText(`${entry.label} ${entry.character} ${entry.family}`).includes(searchText(query.trim()))), [family, query, badBlood]);
  const pages = Math.ceil(entries.length / PAGE_SIZE_V252);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const start = currentPage * PAGE_SIZE_V252;
  const shown = entries.slice(start, start + PAGE_SIZE_V252);
  const changePage = (next: number) => {
    setPage(next);
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: "start" });
  };
  const pagination = (position: "top" | "bottom") => pages > 1 && <nav className={styles.pagination}
    aria-label={`Pages des armes produites${position === "bottom" ? " — bas de liste" : ""}`}>
    <button type="button" disabled={currentPage === 0} onClick={() => changePage(currentPage - 1)}>Page précédente</button>
    <span>Page {currentPage + 1} sur {pages}</span>
    <button type="button" disabled={currentPage + 1 >= pages} onClick={() => changePage(currentPage + 1)}>Page suivante</button>
  </nav>;
  return <section className={styles.section} aria-labelledby="produced-arsenal-title"
    data-produced-gallery-v252 data-gallery-page={currentPage + 1} data-gallery-page-size={PAGE_SIZE_V252}>
    <header className={styles.header}>
      <div><p className={styles.eyebrow}>Collection du clan</p><h2 id="produced-arsenal-title">Armes produites</h2></div>
      <p aria-live="polite">{entries.length} / {PRODUCED_ARSENAL.length} équipements</p>
    </header>
    <p>Choisissez le modèle à porter en chasse. Son visuel et son équipement sont enregistrés ensemble dans votre campagne.</p>
    <div className={styles.filters}>
      <label>Rechercher un modèle<input type="search" value={query} onChange={event => { setQuery(event.target.value); setPage(0); }}
        placeholder="Ahab, Snake, Kwei…" /></label>
      <label>Famille<select value={family} onChange={event => { setFamily(event.target.value); setPage(0); }}>
        <option value="all">Toutes les familles</option>
        {families.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
      </select></label>
    </div>
    <p ref={resultsHeading} tabIndex={-1} className={styles.range} aria-live="polite" data-gallery-range-v252>
      {entries.length ? `Équipements ${start + 1} à ${start + shown.length} sur ${entries.length}` : "Aucun équipement à afficher"}
    </p>
    {pagination("top")}
    {entries.length ? <div className={styles.grid}>{shown.map(entry =>
      <ProducedArsenalCard key={entry.id} entry={entry} save={save} disabled={disabled} onEquip={onEquip}
        viewId={views[entry.id]} onView={id => setViews(current => ({ ...current, [entry.id]: id }))} />)}
    </div> : <p>Aucun équipement ne correspond à cette recherche.</p>}
    {pagination("bottom")}
  </section>;
}
