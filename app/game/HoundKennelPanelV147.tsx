"use client";

/* eslint-disable @next/next/no-img-element -- original catalogue sprite bytes, same source as the companion register */

import { useId, useState } from "react";
import type { SaveGame } from "./types";
import { HOUND_HARNESS_FORGE_V18, houndHarnessForgeQuoteV18 } from "./systems/houndHarnessForgeV18";
import { TROPHY_EXCHANGE_CLANS_V147 } from "./systems/trophyUsagesV147";
import {
  HOUND_BOND_MAX_V147, HOUND_KENNEL_LOCATION_V147, HOUND_KENNEL_NAME_V147, HOUNDS_MAX_V147,
  nextBondThresholdV147, houndAptitudeV147, houndOrdersV147, HOUND_APTITUDES_V147, isResidentHoundIdV147,
  type HoundV147, type HuntingHoundsV147,
} from "./systems/huntingHoundsV147";
import {
  FIELD_HOUND_SPRITE_V147, HOUND_KENNEL_ADOPTION_PRICE_V147, HOUND_NAME_MAX_V147,
  houndCatalogueEntryV147, kennelCandidatesV147, residentHoundAdmittedV147,
  type HoundKennelActionV147, type KennelAdmissionsV147,
} from "./systems/houndKennelV147";
import AnimalAppearanceEditor from "./AnimalAppearanceEditor";
import styles from "./HoundKennelPanelV147.module.css";

export type { HoundKennelActionV147 } from "./systems/houndKennelV147";

interface Props {
  hounds?: HuntingHoundsV147 | null;
  clanMarks: number;
  brecheAdmitted?: boolean;
  residentAdmissions?: KennelAdmissionsV147;
  disabled?: boolean;
  forgeSave?: SaveGame;
  onForgeHarness?(houndId:string,clanId:string):boolean;
  /** Returns true only once the save confirmed the write. */
  onAction(action: HoundKennelActionV147): boolean;
}

const FIELD_HOUND_ART = { imagePath: FIELD_HOUND_SPRITE_V147 };

const CONDITION_LABEL: Record<HoundV147["condition"], string> = {
  ready: "Prêt à chasser",
  wounded: "Blessé · ne part pas en chasse",
  dead: "Mort · ne revient pas",
};

/** V147: playable Chenil des Pisteurs (recruit, choose for the next hunt, heal). */
export default function HoundKennelPanelV147({ hounds, clanMarks, brecheAdmitted = false, residentAdmissions,
  disabled = false, forgeSave, onForgeHarness, onAction }: Props) {
  const titleId = useId(), nameId = useId();
  const admissions = residentAdmissions ?? brecheAdmitted;
  const candidates = kennelCandidatesV147(hounds, admissions);
  const roster = hounds?.hounds ?? [];
  const living = roster.filter(hound => hound.condition !== "dead");
  const fallen = roster.filter(hound => hound.condition === "dead");
  const available = candidates.filter(candidate => candidate.status === "available");
  const [selectedId, setSelectedId] = useState<string | null>(() => available[0]?.id ?? null);
  const [name, setName] = useState("");
  const selected = available.find(candidate => candidate.id === selectedId);
  const full = roster.length >= HOUNDS_MAX_V147;
  const isNamedResident = isResidentHoundIdV147(selected?.id);
  const selectedAptitude = houndAptitudeV147(selected?.id);
  const canAfford = isNamedResident || clanMarks >= HOUND_KENNEL_ADOPTION_PRICE_V147;
  const activeId = hounds?.activeHoundId ?? null;

  return <section className={styles.kennel} aria-labelledby={titleId} data-hound-kennel-v147={HOUND_KENNEL_LOCATION_V147}>
    <header>
      <p className={styles.eyebrow}>{HOUND_KENNEL_NAME_V147.toUpperCase()} · {HOUND_KENNEL_LOCATION_V147}</p>
      <h3 id={titleId}>Tes chiens de chasse</h3>
    </header>
    <p className={styles.notice}>Un seul chien t’accompagne en chasse. Le lien monte avec les ordres menés à terme.
      Les soins sont gratuits. Le registre garde la trace des chiens tombés.</p>

    {living.length === 0
      ? <p className={styles.empty} data-hound-kennel-empty>Aucun chien ne marche avec toi. Choisis-en un au registre ci-dessous.</p>
      : <ul className={styles.roster}>
        {living.map(hound => {
          const next = nextBondThresholdV147(hound.bond);
          const aptitude = houndAptitudeV147(hound.catalogueId);
          const orders = houndOrdersV147(aptitude).filter(order => order.defined && hound.bond >= order.bond).map(order => order.label).join(", ");
          const chosen = hound.id === activeId;
          const blocked = isResidentHoundIdV147(hound.catalogueId) && !residentHoundAdmittedV147(admissions, hound.catalogueId);
          return <li key={hound.id} data-hound-id={hound.id} data-condition={hound.condition} data-chosen={chosen}>
            <div className={styles.row}><strong>{hound.name}</strong><span>{blocked && hound.condition === "ready"
              ? "Indisponible sur cette coque" : CONDITION_LABEL[hound.condition]}</span></div>
            {aptitude && <p className={styles.bond}>{HOUND_APTITUDES_V147[aptitude].label}</p>}
            {blocked && <p className={styles.notice}>Au quai, vérifie l’accord et l’habitat de {hound.name} sur la coque choisie.</p>}
            <p className={styles.bond}>Lien {hound.bond} / {HOUND_BOND_MAX_V147}{next !== null ? ` · prochain seuil ${next}` : ""} · Ordres : {orders}</p>
            {forgeSave && onForgeHarness && <details data-hound-forge-harness-v18={hound.id}>
              <summary>Forger un harnais de chasse · {hound.forgeHarnessV18?"installé":"à débloquer"}</summary>
              <p className={styles.notice}>Tier {HOUND_HARNESS_FORGE_V18.tier} · niveau conseillé {HOUND_HARNESS_FORGE_V18.recommendedLevel}
                (équilibrage original). BOND {HOUND_HARNESS_FORGE_V18.requiredBond}/100 requis.
                Deux unités d’un même clan, +{HOUND_HARNESS_FORGE_V18.healthBonus} PV en chasse.
                La couleur du harnais reste une personnalisation cosmétique indépendante.</p>
              {hound.forgeHarnessV18 && <p className={styles.notice}>
                Reçu installé : {hound.forgeHarnessV18.clanId} · {hound.forgeHarnessV18.materialUnits} unités.
                Le renfort est lié à {hound.name} et ne peut pas être transféré à un autre animal.
              </p>}
              {TROPHY_EXCHANGE_CLANS_V147.filter(clan=>
                (HOUND_HARNESS_FORGE_V18.allowedClanIds as readonly string[]).includes(clan.id)
              ).map(clan=>{
                const offer=houndHarnessForgeQuoteV18(forgeSave,hound.id,clan.id,{
                  atKennel:true,residentAdmitted:!blocked,
                });
                return <div key={clan.id} data-hound-forge-clan={clan.id}>
                  <p className={styles.bond}>{clan.name} · réserve {offer.availableUnits}/{offer.requiredUnits}</p>
                  <p className={styles.notice}>{offer.reason}</p>
                  <button type="button" disabled={disabled||blocked||!offer.ok}
                    onClick={()=>onForgeHarness(hound.id,clan.id)}>
                    {hound.forgeHarnessV18?"Harnais déjà monté":"Forger avec "+clan.name}
                  </button>
                </div>;
              })}
            </details>}
            <div className={styles.actions}>
              {chosen
                ? <button type="button" disabled={disabled} data-hound-kennel-action="unchoose"
                    onClick={() => onAction({ type: "choose", houndId: null })}>Laisser au chenil</button>
                : hound.condition === "ready" && <button type="button" disabled={disabled || blocked} data-hound-kennel-action="choose"
                    onClick={() => onAction({ type: "choose", houndId: hound.id })}>Emmener à la prochaine chasse</button>}
              {hound.condition === "wounded" &&
                <button type="button" disabled={disabled || blocked} data-hound-kennel-action="heal"
                  onClick={() => onAction({ type: "heal", houndId: hound.id })}>Faire soigner</button>}
              {chosen && !blocked && <span className={styles.chosen}>{hound.condition === "ready"
                ? "T’accompagne à la prochaine chasse" : "Choisi, mais blessé : il reste au chenil"}</span>}
            </div>
            <AnimalAppearanceEditor name={hound.name} saved={hound.appearance}
              sprite={houndCatalogueEntryV147(hound.catalogueId) ?? FIELD_HOUND_ART}
              disabled={disabled || blocked}
              onSave={appearance => onAction({ type: "customize", houndId: hound.id, appearance })} />
          </li>;
        })}
      </ul>}

    {fallen.length > 0 && <details data-hound-kennel-archive>
      <summary>Chiens tombés en chasse ({fallen.length})</summary>
      <ul className={styles.roster}>
        {fallen.map(hound => <li key={hound.id} data-hound-id={hound.id} data-condition={hound.condition}>
          <div className={styles.row}><strong>{hound.name}</strong><span>{CONDITION_LABEL.dead}</span></div>
          {hound.diedAt && hound.diedAt !== new Date(0).toISOString() &&
            <time className={styles.bond} dateTime={hound.diedAt}>
              {new Intl.DateTimeFormat("fr", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(hound.diedAt))}
            </time>}
        </li>)}
      </ul>
    </details>}

    <h4 className={styles.subtitle}>Registre du chenil</h4>
    <p className={styles.notice} data-hound-kennel-balance>Solde {clanMarks} Marques de clan · Adoption {HOUND_KENNEL_ADOPTION_PRICE_V147} Marques</p>
    {available.length === 0
      ? <p className={styles.empty}>Le registre n’a plus de chien à te confier.</p>
      : <div className={styles.recruit}>
        <div className={styles.choices} role="group" aria-label="Chiens du registre">
          {available.map(candidate => <button key={candidate.id} type="button" disabled={disabled}
            aria-pressed={candidate.id === selectedId} data-hound-kennel-candidate={candidate.id}
            onClick={() => { setSelectedId(candidate.id); setName(""); }}>{candidate.name}</button>)}
        </div>
        {selected ? <>
          <figure className={styles.portrait}>
            <img key={selected.id} src={selected.imagePath} alt={selected.description}
              width={selected.width} height={selected.height} decoding="async" />
            <figcaption>{selected.description}</figcaption>
          </figure>
          {selectedAptitude && <p className={styles.notice} data-hound-kennel-aptitude={selectedAptitude}>
            <strong>{HOUND_APTITUDES_V147[selectedAptitude].label}.</strong> {HOUND_APTITUDES_V147[selectedAptitude].description}
            {" "}Au lien 100, {HOUND_APTITUDES_V147[selectedAptitude].signatureLabel.toLocaleLowerCase("fr")} devient disponible.
          </p>}
          <form className={styles.form} onSubmit={event => {
            event.preventDefault();
            if (disabled || full || !canAfford) return;
            if (onAction({ type: "recruit", catalogueId: selected.id, name: name.trim() })) { setSelectedId(null); setName(""); }
          }}>
            {!isNamedResident && <>
              <label htmlFor={nameId}>Nom du chien (facultatif)</label>
              <input id={nameId} type="text" value={name} maxLength={HOUND_NAME_MAX_V147} disabled={disabled}
                placeholder={selected.name} autoComplete="off" onChange={event => setName(event.target.value)} />
            </>}
            <button type="submit" disabled={disabled || full || !canAfford} data-hound-kennel-action="recruit">
              {isNamedResident ? `Inscrire ${selected.name} au registre de chasse`
                : `Adopter ${name.trim() || selected.name} · ${HOUND_KENNEL_ADOPTION_PRICE_V147} Marques`}
            </button>
          </form>
        </> : <p className={styles.notice}>Sélectionne un chien pour ouvrir sa fiche.</p>}
        {full && <p role="status">Le chenil ne te confie pas plus de {HOUNDS_MAX_V147} chiens.</p>}
        {selected && !canAfford && <p role="status">Il te manque {HOUND_KENNEL_ADOPTION_PRICE_V147 - clanMarks} Marques de clan.</p>}
      </div>}
  </section>;
}
