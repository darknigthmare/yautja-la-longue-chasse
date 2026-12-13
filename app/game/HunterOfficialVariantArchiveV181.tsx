"use client";

import { useMemo, useRef, useState } from "react";
import type { HunterAppearance, HunterOfficialSlotV181 } from "./types";
import { hunterMorphologyProfileV185, hunterPartMatchesMorphologyV185 } from "./hunterMorphologyProfilesV185";
import {
  HUNTER_OFFICIAL_SLOTS_V181, HUNTER_OFFICIAL_WORKSHOP_VARIANTS_V181 as HUNTER_OFFICIAL_VARIANTS_V181, officialMaterialAvailableV181,
  hunterOfficialContinuityV184, type HunterOfficialContinuityV184,
  type HunterOfficialIntegrationV181, type HunterOfficialMediaV181,
} from "./hunterOfficialVariantsV181";
import styles from "./HunterOfficialVariantArchiveV181.module.css";
import HunterOfficialPartArtPreviewV215 from "./HunterOfficialPartArtPreviewV215";
import { hunterOfficialPartArtStudyV215 } from "./hunterOfficialPartArtV215";
import { hunterOfficialModularPartV250, hunterOfficialModularPartAppliedV250 } from "./hunterOfficialModularPartsV250";
import { hunterOfficialArsenalLinksV251 } from "./hunterOfficialArsenalLinksV251";
import HunterOfficialArsenalChoicesV251 from "./HunterOfficialArsenalChoicesV251";
import { hunterOfficialNativeBodyTargetV251, hunterOfficialNativePartAppliedV251 } from "./hunterOfficialNativeSelectionV251";
import { feralBackpackReferenceV253, feralBackpackSourceV253 } from "./hunterFeralBackpackV253";
import { hunterOfficialEquipmentV258 } from "./hunterOfficialEquipmentV258";
import { feralMedicompReferenceV258, feralMedicompSourceV258 } from "./feralMedicompV258";
import HunterOfficialEquipmentChoiceV258 from "./HunterOfficialEquipmentChoiceV258";

export const OFFICIAL_SLOT_LABELS_V181: Readonly<Record<HunterOfficialSlotV181, string>> = {
  biomask: "Biomasks",
  "masque-teinte": "Teintes de masque",
  predlocks: "Dreadlocks",
  "dreads-teinte": "Teintes de dreadlocks",
  "peau-motif": "Motifs de peau",
  "peau-teinte": "Teintes de peau",
  "armure-teinte": "Teintes d'armure",
  "armure-piece": "Pièces d'armure",
  visage: "Têtes et visages",
  peinture: "Peintures et cicatrices",
  prosthetique: "Prothèses",
  gauntlet: "Brassards",
  plasmacaster: "Canons d'épaule",
  dos: "Dos et backpacks",
  trophee: "Trophées",
  arme: "Armes et accessoires",
  faceplates: "Plaques d’expression faciale",
  "masque-accessoire": "Masques et plaques amovibles",
  "main-alternative": "Mains interchangeables",
  "arme-secondaire": "Armes et formes secondaires",
  gadget: "Gadgets et compagnons portés",
  bouclier: "Boucliers",
  mandibules: "Mandibules et crocs",
  "tete-alternative": "Têtes complètes alternatives",
  plastron: "Plastrons et zones lumineuses",
  "armure-dos": "Armure dorsale",
  "lames-poignet": "Lames de poignet",
  anatomie: "Variantes anatomiques",
  "bras-gauche": "Avant-bras gauche",
  "bras-droit": "Avant-bras droit",
  "epaule-gauche": "Épaule gauche",
  "epaule-droite": "Épaule droite",
  "dos-ornement": "Fourreaux et accessoires dorsaux",
  projectile: "Projectiles et munitions indépendantes",
};

/** 33 slots remain manageable on mobile without hiding any part from the player. */
export const HUNTER_OFFICIAL_SLOT_GROUPS_V182: ReadonlyArray<{
  label: string; ids: readonly HunterOfficialSlotV181[];
}> = [
  { label: "Tête, visage et dreadlocks", ids: [
    "biomask", "masque-teinte", "visage", "faceplates", "tete-alternative",
    "mandibules", "masque-accessoire", "predlocks", "dreads-teinte", "peinture",
  ] },
  { label: "Anatomie, peau et prothèses", ids: [
    "peau-motif", "peau-teinte", "anatomie", "prosthetique", "main-alternative",
  ] },
  { label: "Armures et protection des membres", ids: [
    "armure-piece", "armure-teinte", "plastron", "armure-dos",
    "epaule-gauche", "epaule-droite", "bras-gauche", "bras-droit", "lames-poignet",
  ] },
  { label: "Armes et équipements", ids: [
    "gauntlet", "plasmacaster", "arme", "arme-secondaire", "bouclier", "gadget", "projectile",
  ] },
  { label: "Dos et trophées", ids: ["dos", "dos-ornement", "trophee"] },
];

const INTEGRATION_LABELS: Readonly<Record<HunterOfficialIntegrationV181, string>> = {
  "reuse-module": "Module local disponible",
  "teinte-interpretee": "Étude de teinte applicable",
  "etude-materiau-local": "Étude de matière locale déjà installée (V127/V129/V131/V132)",
  "reference-a-illustrer": "Sprite spécifique manquant",
};

const APPLY_LABELS: Readonly<Record<HunterOfficialIntegrationV181, string>> = {
  "reuse-module": "Appliquer la pièce",
  "teinte-interpretee": "Appliquer la teinte",
  "etude-materiau-local": "Appliquer l’étude locale",
  "reference-a-illustrer": "Conserver comme référence",
};

const CONTINUITY_LABELS_V184: Readonly<Record<HunterOfficialContinuityV184, string>> = {
  "screen-film": "Œuvre cinématographique",
  "screen-deleted": "Scènes supprimées (hors montage cinéma)",
  "comic-expanded": "Comics et univers étendu",
  "crossover": "Crossover (hors films)",
  "licensed-game": "Jeu vidéo sous licence",
  "licensed-figure": "Figurine officielle sous licence — détails non attestés à l’écran",
};

export interface HunterOfficialVariantArchivePropsV181 {
  appearance: HunterAppearance;
  onApply: (id: string, arsenalModelId?: string) => void;
  onRemove?: (referenceId: string) => void;
  disabled?: boolean;
}

const PAGE_SIZE_V252 = 12;

/**
 * Named official variants are not silently passed off as finished 1:1 sprites:
 * every choice displays provenance, actual visual readiness and an action that
 * saves the selection through the caller's existing atomic save mechanism.
 */
export default function HunterOfficialVariantArchiveV181({
  appearance, onApply, onRemove, disabled = false,
}: HunterOfficialVariantArchivePropsV181) {
  const [slot, setSlot] = useState<"all" | HunterOfficialSlotV181>("all");
  const [medium, setMedium] = useState<"all" | HunterOfficialMediaV181>("all");
  const [readiness, setReadiness] = useState<"all" | HunterOfficialIntegrationV181 | "modular-part-v250" | "arsenal-model-v251" | "accessory-v253" | "equipment-v258" | "medical-v258">("all");
  const [lot, setLot] = useState<"all" | "v186" | "v185" | "v184" | "v183" | "v182" | "v181">("all");
  const [continuity, setContinuity] = useState<"all" | HunterOfficialContinuityV184>("all");
  const [search, setSearch] = useState("");
  const [onlyMorphologyV185, setOnlyMorphologyV185] = useState(false);
  const selectedProfileV185 = hunterMorphologyProfileV185(appearance.morphologyProfileIdV185);
  const availableProfilePartsV185 = selectedProfileV185
    ? HUNTER_OFFICIAL_VARIANTS_V181.filter(item =>
      hunterPartMatchesMorphologyV185(item, selectedProfileV185.id)).length
    : 0;
  const [page, setPage] = useState(0);
  const effectiveProfileV252 = onlyMorphologyV185 ? selectedProfileV185?.id ?? null : null;
  const [previousEffectiveProfileV252, setPreviousEffectiveProfileV252] = useState(effectiveProfileV252);
  if (previousEffectiveProfileV252 !== effectiveProfileV252) {
    // Reset the stored page too: clamping alone can revive an old page on return.
    setPreviousEffectiveProfileV252(effectiveProfileV252);
    setPage(0);
  }
  const resultsHeading = useRef<HTMLParagraphElement>(null);

  const filtered = useMemo(() => {
    const query = search.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    const matches = (value: string) =>
      value.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(query);
    return HUNTER_OFFICIAL_VARIANTS_V181.filter(item =>
      (slot === "all" || item.slot === slot) &&
      (medium === "all" || item.media === medium) &&
      (readiness === "all" || (readiness === "modular-part-v250"
        ? !!hunterOfficialModularPartV250(item.id)
        : readiness === "arsenal-model-v251" ? !!hunterOfficialArsenalLinksV251(item.id).length
        : readiness === "accessory-v253" ? feralBackpackReferenceV253(item.id)
        : readiness === "equipment-v258" ? !!hunterOfficialEquipmentV258(item.id)
        : readiness === "medical-v258" ? feralMedicompReferenceV258(item.id)
        : item.integration === readiness && !hunterOfficialModularPartV250(item.id) && !hunterOfficialArsenalLinksV251(item.id).length
          && !feralBackpackReferenceV253(item.id) && !hunterOfficialEquipmentV258(item.id) && !feralMedicompReferenceV258(item.id))) &&
      (lot === "all" ||
        (lot === "v186" ? item.id.startsWith("v186-") :
        lot === "v185" ? item.id.startsWith("v185-") :
        lot === "v184" ? item.id.startsWith("v184-") :
          lot === "v183" ? item.id.startsWith("v183-") :
          lot === "v182" ? item.id.startsWith("v182-") :
          !/^(v182-|v183-|v184-|v185-|v186-)/.test(item.id))) &&
      (continuity === "all" || hunterOfficialContinuityV184(item) === continuity) &&
      (!onlyMorphologyV185 || (selectedProfileV185 && hunterPartMatchesMorphologyV185(item, selectedProfileV185.id))) &&
      (!query || [item.label, item.sourceTitle, item.note, OFFICIAL_SLOT_LABELS_V181[item.slot]]
        .some(matches)));
  }, [slot, medium, readiness, search, lot, continuity, onlyMorphologyV185, selectedProfileV185]);

  const count = (kind: HunterOfficialIntegrationV181) =>
    HUNTER_OFFICIAL_VARIANTS_V181.filter(entry => entry.integration === kind && !hunterOfficialModularPartV250(entry.id)
      && !hunterOfficialArsenalLinksV251(entry.id).length && !feralBackpackReferenceV253(entry.id)
      && !hunterOfficialEquipmentV258(entry.id) && !feralMedicompReferenceV258(entry.id)).length;
  const modularCount = HUNTER_OFFICIAL_VARIANTS_V181.filter(entry => hunterOfficialModularPartV250(entry.id)).length;
  const arsenalCount = HUNTER_OFFICIAL_VARIANTS_V181.filter(entry => !hunterOfficialModularPartV250(entry.id)
    && hunterOfficialArsenalLinksV251(entry.id).length).length;
  const accessoryCount = HUNTER_OFFICIAL_VARIANTS_V181.filter(entry => feralBackpackReferenceV253(entry.id)).length;
  const equipmentCount = HUNTER_OFFICIAL_VARIANTS_V181.filter(entry => hunterOfficialEquipmentV258(entry.id)).length;
  const medicalCount = HUNTER_OFFICIAL_VARIANTS_V181.filter(entry => feralMedicompReferenceV258(entry.id)).length;
  const resetPage = () => setPage(0);
  const pages = Math.ceil(filtered.length / PAGE_SIZE_V252);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const start = currentPage * PAGE_SIZE_V252;
  const shown = filtered.slice(start, start + PAGE_SIZE_V252);
  const changePage = (next: number) => {
    setPage(next);
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: "start" });
  };
  const pagination = (position: "top" | "bottom") => pages > 1 && <nav className={styles.pagination}
    aria-label={`Pages des références officielles${position === "bottom" ? " — bas de liste" : ""}`}>
    <button type="button" disabled={currentPage === 0} onClick={() => changePage(currentPage - 1)}>Page précédente</button>
    <span>Page {currentPage + 1} sur {pages}</span>
    <button type="button" disabled={currentPage + 1 >= pages} onClick={() => changePage(currentPage + 1)}>Page suivante</button>
  </nav>;

  return <section className={styles.archive} aria-label="Archives officielles des pièces Yautja"
    data-hunter-official-parts-v181 data-gallery-page={currentPage + 1} data-gallery-page-size={PAGE_SIZE_V252}>
    <h2>Archives officielles de personnalisation</h2>
    <p className={styles.intro}>
      Films, jeux et figurines : les références documentées sont regroupées par partie du corps.
      Les formes non dessinées sont enregistrables comme choix de référence, mais ne changent
      pas artificiellement le sprite actuellement visible. Les pièces modulaires raccordées,
      les modèles d’arsenal, les accessoires raccordés au corps, les modules locaux et les études de teintes et de matières déjà présentes sont applicables.
      Chaque pièce modulaire indique son corps source et conserve une adaptation à valider.
    </p>
    <p className={styles.counts} role="status">
      <strong>{HUNTER_OFFICIAL_VARIANTS_V181.length}</strong> variantes recensées ·
      {" "}{count("reuse-module")} modules réutilisables ·
      {" "}{modularCount} références avec pièces modulaires ·
      {" "}{arsenalCount} références avec modèles d’arsenal ·
      {" "}{accessoryCount} accessoire dorsal raccordé ·
      {" "}{equipmentCount} équipements portés raccordés ·
      {" "}{medicalCount} apparence d’outil de soin ·
      {" "}{count("teinte-interpretee")} palettes simulées ·
      {" "}{count("etude-materiau-local")} études de matières déjà intégrées ·
      {" "}{count("reference-a-illustrer")} références à illustrer ou à relier
    </p>
    <div className={styles.filters}>
      <label>
        <span>Rechercher une pièce ou un personnage</span>
        <input type="search" value={search} placeholder="Tank, Jotun, NECA, Wolf, AVP…"
          onChange={event => { setSearch(event.target.value); resetPage(); }} />
      </label>
      <label>
        <span>Partie du Yautja</span>
        <select value={slot} onChange={event => { setSlot(event.target.value as typeof slot); resetPage(); }}>
          <option value="all">Toutes les parties</option>
          {HUNTER_OFFICIAL_SLOT_GROUPS_V182.map(group =>
            <optgroup key={group.label} label={group.label}>
              {HUNTER_OFFICIAL_SLOTS_V181.filter(id => group.ids.includes(id)).map(id =>
                <option key={id} value={id}>{OFFICIAL_SLOT_LABELS_V181[id]}</option>)}
            </optgroup>)}
        </select>
      </label>
      <label>
        <span>Lot de références</span>
        <select value={lot} onChange={event => { setLot(event.target.value as typeof lot); resetPage(); }}>
          <option value="all">Toutes les références</option>
          <option value="v186">Variantes NECA V186 (7)</option>
          <option value="v185">Morphologies NECA V185 (37)</option>
          <option value="v184">Manquants confirmés V184 (12)</option>
          <option value="v183">Nouveautés V183 (48)</option>
          <option value="v182">Nouveautés V182 (67)</option>
          <option value="v181">V181 historiques (235)</option>
        </select>
      </label>
      <label>
        <span>Continuité (V183)</span>
        <select value={continuity} onChange={event => { setContinuity(event.target.value as typeof continuity); resetPage(); }}>
          <option value="all">Toutes les continuités</option>
          <option value="screen-film">Films</option>
          <option value="screen-deleted">Scènes supprimées</option>
          <option value="comic-expanded">Comics et univers étendu</option>
          <option value="crossover">Crossovers</option>
          <option value="licensed-game">Jeux vidéo sous licence</option>
          <option value="licensed-figure">Figurines sous licence</option>
        </select>
      </label>
      <label>
        <span>Type de source</span>
        <select value={medium} onChange={event => { setMedium(event.target.value as typeof medium); resetPage(); }}>
          <option value="all">Films, jeux et figurines</option>
          <option value="jeu">Jeux vidéo</option>
          <option value="figurine">Figurines</option>
          <option value="film">Films</option>
        </select>
      </label>
      <label>
        <span>État graphique</span>
        <select value={readiness} onChange={event => { setReadiness(event.target.value as typeof readiness); resetPage(); }}>
          <option value="all">Tous les états</option>
          <option value="reuse-module">Module local disponible</option>
          <option value="modular-part-v250">Pièce modulaire disponible, adaptation à valider</option>
          <option value="arsenal-model-v251">Modèle d’arsenal disponible</option>
          <option value="accessory-v253">Accessoire dorsal disponible</option>
          <option value="equipment-v258">Équipement porté disponible</option>
          <option value="medical-v258">Apparence d’outil de soin disponible</option>
          <option value="teinte-interpretee">Étude de teinte applicable</option>
          <option value="etude-materiau-local">Matière locale existante</option>
          <option value="reference-a-illustrer">Sprite spécifique manquant</option>
        </select>
      </label>
    </div>
    <label className={styles.morphFilter}>
      <input type="checkbox" checked={onlyMorphologyV185}
        disabled={!selectedProfileV185 || availableProfilePartsV185 === 0}
        onChange={event => { setOnlyMorphologyV185(event.target.checked); resetPage(); }} />
      <span>{selectedProfileV185
        ? "Pièces du profil : " + selectedProfileV185.label + " (" + availableProfilePartsV185 + " fiches source)"
        : "Sélectionner d’abord un profil morphologique dans l’atelier"}</span>
    </label>
    <p ref={resultsHeading} tabIndex={-1} className={styles.counter} aria-live="polite" data-gallery-range-v252>
      {filtered.length ? `Références ${start + 1} à ${start + shown.length} sur ${filtered.length}` : "Aucune référence à afficher"}
    </p>
    {pagination("top")}
    {filtered.length === 0 && <p>Aucune pièce pour ces filtres. Essaie une autre source ou une autre partie.</p>}
    <div className={styles.items}>
      {shown.map(item => {
        const selected = appearance.officialSelectionsV181?.[item.slot] === item.id;
        const modular = hunterOfficialModularPartV250(item.id);
        const arsenal = hunterOfficialArsenalLinksV251(item.id);
        const accessory = feralBackpackReferenceV253(item.id) ? feralBackpackSourceV253() : null;
        const equipment = hunterOfficialEquipmentV258(item.id);
        const medicomp = feralMedicompReferenceV258(item.id) ? feralMedicompSourceV258() : null;
        const sameModularBody = !!modular && appearance.userVariant?.variantId === modular.variantId;
        const modularApplied = !!modular && hunterOfficialModularPartAppliedV250(appearance, item.id);
        const nativeTarget = hunterOfficialNativeBodyTargetV251(appearance, item);
        const nativeApplied = selected && hunterOfficialNativePartAppliedV251(appearance, item);
        const canUseMaterial = item.integration !== "etude-materiau-local" || officialMaterialAvailableV181(appearance, item);
        return <article key={item.id} className={styles.item} data-official-part-slot={item.slot}
          data-official-reference-v251={item.id}
          data-visual-integration={item.integration} data-modular-part-v250={modular?.referenceId}
          data-official-arsenal-reference-v251={arsenal.length ? item.id : undefined}
          data-official-accessory-v253={accessory ? item.id : undefined}
          data-official-equipment-reference-v258={equipment ? item.id : undefined}
          data-official-medical-reference-v258={medicomp ? item.id : undefined}>
          <div className={styles.itemHead}>
            <strong>{item.label}</strong>
            <span className={styles.slotLabel}>{OFFICIAL_SLOT_LABELS_V181[item.slot]}</span>
          </div>
          <p className={styles.integration}>
            Origine de référence : {CONTINUITY_LABELS_V184[hunterOfficialContinuityV184(item)]}
          </p>
          <p>{item.sourceTitle} · {item.media} · {item.sourceLevel === "catalogue-secondaire" ?
            "catalogue secondaire" : "source éditeur/fabricant"}</p>
          <p className={styles.integration}>{modular
            ? "Pièce modulaire disponible, adaptation à valider"
            : arsenal.length ? "Modèle d’arsenal disponible, adaptation à valider"
            : accessory ? "Accessoire dorsal disponible, adaptation à valider"
            : equipment ? "Équipement porté disponible, adaptation à valider"
            : medicomp ? "Apparence d’outil de soin disponible, adaptation à valider"
            : item.integration === "reference-a-illustrer" && hunterOfficialPartArtStudyV215(item.id)
            ? "Étude visuelle disponible · sprite équipable à terminer" : INTEGRATION_LABELS[item.integration]}{canUseMaterial ? "" : " · Cette matière de biomask est incompatible avec la classe actuelle ; référence seule"}</p>
          <p>{arsenal.find(link => link.sourceLinkV260)?.sourceLinkV260?.note ?? item.note}</p>
          {modular && <p>
            Corps source : {modular.variant.name}. {modular.parts.length} pièce{modular.parts.length > 1 ? "s" : ""} liée{modular.parts.length > 1 ? "s" : ""}.
            {sameModularBody ? " L’action restaure uniquement ces pièces sur le corps actuel."
              : " L’action charge ce corps et son équipement de base avec les pièces indiquées. Les autres réglages d’apparence sont conservés."}
            {" "}Fidélité 1:1 non certifiée.
          </p>}
          {nativeTarget && <p data-official-native-body-switch-v251>
            Cette pièce utilise le gabarit natif {nativeTarget.label}. L’action remplace le corps modulaire actuel
            par ce gabarit et y applique {item.native?.field === "biomaskId" ? "le masque" : "la pièce"}.
            Les couleurs, les modèles d’arsenal et l’emport sont conservés.
          </p>}
          {!arsenal.length && !accessory && !equipment && !medicomp && <HunterOfficialPartArtPreviewV215 referenceId={item.id} />}
          {equipment && <HunterOfficialEquipmentChoiceV258 referenceId={item.id} visual={equipment.source}
            label={equipment.label} note={equipment.note} applyLabel={equipment.applyLabel} removeLabel={equipment.removeLabel}
            selected={selected} disabled={disabled} onApply={onApply} onRemove={onRemove} />}
          {medicomp && <HunterOfficialEquipmentChoiceV258 referenceId={item.id} visual={medicomp}
            label="Dispositif médical Feral" note="Il apparaît pendant le soin effectif et remplace l’outil de soin standard. Le traitement, ses charges et son efficacité restent identiques."
            applyLabel="Utiliser le dispositif médical Feral" removeLabel="Rétablir l’outil de soin standard"
            selected={selected} disabled={disabled} onApply={onApply} onRemove={onRemove} />}
          {accessory && <div className={styles.arsenalChoices}>
            <div className={styles.arsenalArt}>
              <img src={accessory.src} width={accessory.width} height={accessory.height} loading="lazy" decoding="async"
                alt="Backpack magnétique Feral, source conservée" data-official-accessory-image-v253={accessory.id} />
            </div>
            <p>Porté derrière le torse, avec les mouvements du corps et son camouflage.
              Le choix remplace visuellement la pièce backpack modulaire, qui revient au retrait.
              Il ne change ni les armes ni les capacités. Fidélité 1:1 non certifiée.</p>
            <div className={styles.actions}>
              <button type="button" disabled={disabled || selected} onClick={() => onApply(item.id)}
                aria-pressed={selected}>{selected ? "Backpack Feral déjà porté" : "Porter le backpack Feral"}</button>
              {selected && onRemove && <button type="button" disabled={disabled}
                onClick={() => onRemove(item.id)}>Retirer le backpack Feral</button>}
            </div>
          </div>}
          <HunterOfficialArsenalChoicesV251 appearance={appearance} referenceId={item.id}
            disabled={disabled} onApply={onApply} />
          <div className={styles.actions}>
            {!arsenal.length && !accessory && !equipment && !medicomp && <button type="button" disabled={disabled || (modular ? modularApplied : item.native ? nativeApplied : selected)} onClick={() => onApply(item.id)}>
              {modular ? modularApplied ? "Pièce modulaire déjà en place"
                : sameModularBody ? modular.parts.length > 1 ? "Restaurer les pièces correspondantes" : "Restaurer cette pièce"
                  : "Charger le corps " + modular.variant.name + " avec " + (modular.parts.length > 1 ? "ces pièces" : "cette pièce")
                : nativeTarget ? "Appliquer " + (item.native?.field === "biomaskId" ? "ce masque" : "cette pièce") + " au corps natif « " + nativeTarget.label + " »"
                : item.native ? nativeApplied ? "Pièce native déjà en place" : APPLY_LABELS[item.integration]
                : selected ? "Sélection enregistrée" : canUseMaterial ? APPLY_LABELS[item.integration] : "Conserver comme référence"}
            </button>}
            <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer"
              aria-label={"Ouvrir la référence de " + item.label}>Voir la référence</a>
          </div>
        </article>;
      })}
    </div>
    {pagination("bottom")}
  </section>;
}
