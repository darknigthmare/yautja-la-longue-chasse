"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import type { HunterAppearance } from "./types";
import { USER_HUNTER_PARTS, selectUserHunterPart, userHunterPartOwnerName, userHunterVariantParts } from "./userHunterVariants";
import styles from "./HunterLookBasics.module.css";

/** The existing authored hair cutouts can be selected without leaving the hair
 * drawer or replacing the whole body. The renderer keeps its retargeting rules. */
export default function HunterWorkshopHairV264({ appearance, disabled, onChange }: {
  appearance: HunterAppearance; disabled: boolean; onChange: (appearance: HunterAppearance) => void;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(12);
  const current = userHunterVariantParts(appearance).find(part => part.slot === "dreads");
  const search = query.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
  const parts = USER_HUNTER_PARTS.filter(part => part.slot === "dreads" &&
    `${part.name} ${userHunterPartOwnerName(part)}`.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr").includes(search));
  if (!appearance.userVariant) return null;
  return <section className={styles.hairLibrary} aria-label="Coiffures modulaires disponibles">
    <label className={styles.control}>Rechercher une coiffure
      <input type="search" value={query} placeholder="Nom du chasseur, coiffure…"
        onChange={event => { setQuery(event.target.value); setLimit(12); }} />
    </label>
    <p className={styles.inspectionNote}>{parts.length} coiffures avec sprite indépendant. Coiffure portée : {current ? userHunterPartOwnerName(current) : "aucune"}.</p>
    <div className={styles.hairGrid}>
      {parts.slice(0, limit).map(part => <button type="button" key={part.id} className={styles.hairCard}
        disabled={disabled} aria-pressed={current?.id === part.id} data-workshop-hair={part.id}
        onClick={() => onChange(selectUserHunterPart(appearance, "dreads", part.id))}>
        <img src={part.src} alt="" loading="lazy" draggable={false} />
        <span>{userHunterPartOwnerName(part)}</span>
      </button>)}
    </div>
    {!parts.length && <p role="status">Aucune coiffure ne correspond à cette recherche.</p>}
    <div className={styles.segments}>
      {parts.length > limit && <button type="button" className={styles.segment} onClick={() => setLimit(value => value + 12)}>Afficher 12 autres coiffures</button>}
      <button type="button" className={styles.segment} disabled={disabled} onClick={() => onChange(selectUserHunterPart(appearance, "dreads", undefined))}>Coiffure d’origine</button>
      <button type="button" className={styles.segment} disabled={disabled || !current} onClick={() => onChange(selectUserHunterPart(appearance, "dreads", null))}>Retirer les mèches</button>
    </div>
  </section>;
}
