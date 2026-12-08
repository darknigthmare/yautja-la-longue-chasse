"use client";
/* eslint-disable @next/next/no-img-element -- verified registered local PNGs are shown as texture samples */
import { useEffect, useState } from "react";
import type { HunterAppearance } from "./types";
import {
  CHROMATIC_PALETTE_PRESETS_V115, PHG_CHROMATIC_MATERIALS_V113,
  PHG_DRIVE_CANDIDATES_V120, chromaticAtlasBackgroundV125,
  maskOriginForCustomizationV135, normalizeHunterChromaticsV113,
  chromaticFacilityChannelsV115, resetChromaticFacilityV115,
  type ChromaticFacilityV115, type HunterChromaticsV113,
} from "./hunterChromaticsV113";
import { PHG_RECENT_RELEASES_V125, PHG_FERAL_CORRECTION_V125 } from "./phgRecentReleasesV125";
import { PHG_RECENT_CANDIDATES_V126, PHG_RECENT_UPDATES_V126 } from "./phgRecentMaterialsV126";
import { PHG_HISTORICAL_UNLOCKS_V127, PHG_MENU_SCREENSHOTS_V127 } from "./phgHistoricalMaterialsV127";
import { PHG_OGRE_MASK_CORRECTION_V128 } from "./phgPlatformStudiesV128";
import { PHG_V129_OGRE_MASK,PHG_V129_CLASSES } from "./phgPatchStudiesV129";
import { phgMaterialReferenceV130 } from "./phgReferenceCatalogV130";
import { DECAL_FIELDS_V133,DECAL_ZONES_V133,DECAL_ATLAS_PATH_V133,
  Y_A_U_T_J_A_DECALS_V133,PHG_WARPAINT_EVIDENCE_V133 } from "./yautjaDecalsV133.ts";
import { PHG_BIOMASK_V132_CANDIDATES, maskClassForAppearanceV132, maskMaterialAllowedV132 } from "./phgBiomaskStudiesV132";
import { PHG_OGRE_BIOMASK_ID_V131,
  PHG_OGRE_BIOMASK_SOURCE_V131, alphaMaskEligibleV131 } from "./phgBiomaskTintsV131";
import styles from "./HunterChromaticForgeV113.module.css";
import { HunterPigmentPicker } from "./HunterColorLibrary";

function searchableMaterialText(value: string): string {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("fr");
}

export default function HunterChromaticForgeV113({
  appearance, homeworld = false, facility, disabled = false, onCommit, onPreview,
}: {
  appearance: HunterAppearance;
  homeworld?: boolean;
  facility?: ChromaticFacilityV115;
  disabled?: boolean;
  onCommit: (value: HunterChromaticsV113) => boolean;
  /** Draft-only display; this callback never writes a campaign archive. */
  onPreview?: (value: HunterChromaticsV113 | null) => void;
}) {
  const station = facility ?? (homeworld ? "forge" : "ship");
  const [draft, setDraft] = useState(() => normalizeHunterChromaticsV113(appearance.chromaticsV113));
  const [message, setMessage] = useState("");
  const [skinMaterialSearch, setSkinMaterialSearch] = useState("");
  useEffect(() => { onPreview?.(draft); }, [draft, onPreview]);
  useEffect(() => () => onPreview?.(null), [onPreview]);

  const change = (field: keyof HunterChromaticsV113, value: string | null) => {
    setDraft(current => normalizeHunterChromaticsV113({ ...current, [field]: value }));
    setMessage("");
  };
  const changeMask = (field: "maskHex" | "maskMaterialId", value: string | null) => {
    setDraft(current => normalizeHunterChromaticsV113({
      ...current, [field]: value,
      maskOriginId: maskOriginForCustomizationV135(appearance),
    }));
    setMessage("");
  };
  const alphaMask = alphaMaskEligibleV131({ ...appearance, chromaticsV113: draft });
  const maskClass = maskClassForAppearanceV132({ ...appearance, chromaticsV113: draft });
  const maskChoices = PHG_CHROMATIC_MATERIALS_V113.filter(item =>
    item.channel === "biomask" && item.status === "integrated" && (
      item.id === PHG_OGRE_BIOMASK_ID_V131
        ? alphaMask : maskMaterialAllowedV132(
            { ...appearance, chromaticsV113: draft }, item.id
          )
    ));
  const selectedMask = maskChoices.find(item => item.id === draft.maskMaterialId);
  const remainingMaskStudies = PHG_BIOMASK_V132_CANDIDATES.filter(item => item.status === "drive-only").length;
  const dirty = JSON.stringify(draft) !== JSON.stringify(normalizeHunterChromaticsV113(appearance.chromaticsV113));

  return <section className={styles.forge} aria-label="Ateliers chromatiques du Yautja" data-hunter-chromatics-v113>
    <header className={styles.heading}>
      <span>V113 · Ateliers du clan</span>
      <h2>{station === "lab" ? "Analyseur de chromatophores · Maison des soins"
        : station === "forge" ? "Teinturerie et forge des parures"
        : "Établis chromatiques du chasseur"}</h2>
      <p>{station === "lab"
        ? "Les soigneurs analysent les motifs de peau et appliquent des pigments superficiels. Aucune réécriture instantanée de l’ADN n’est attribuée aux Yautja."
        : station === "forge"
          ? "Les artisans travaillent les ligatures des dreadlocks, les étoffes du clan et les patines des plaques. La pigmentation biologique appartient à la Maison des soins."
          : "Le quartier du chasseur conserve un nuancier d’entretien de ses équipements et de son apparence. Les soins complets et l’artisanat traditionnel restent disponibles à Homeworld."}</p>
      <p>Les fichiers PHG disponibles ici sont des <strong>matières 2D reconstituées</strong>. Les dégradés restent masqués par la vraie silhouette Yautja ; aucune texture extraite ni correspondance UV 1:1 officielle n’est revendiquée.</p>
    </header>
    <details className={styles.releaseNotes}>
      <summary>Archives PHG · mises à jour officielles 2025–2026</summary>
      <p>Ces dates, classes et équipements sont confirmés dans les notes officielles.
        Les matières du jeu sont des reconstructions, pas des cartes UV certifiées 1:1.</p>
      <ul>
        {PHG_RECENT_RELEASES_V125.map(release => <li key={release.id}>
          <strong>{release.predator}</strong> · {release.releasedOn} · patch {release.patch}
          {" · "}{release.featuredEquipment}{" "}
          <a href={release.sourceUrl} target="_blank" rel="noopener noreferrer">Note officielle</a>
        </li>)}
      </ul>
      <p>Dernières actualités : {PHG_RECENT_UPDATES_V126.map(update =>
        <span key={update.date}>{update.date} · {update.title} · <a href={update.url} target="_blank" rel="noopener noreferrer">Source</a>. </span>
      )}</p>
      <p>Feral · peau Default : modification dans le patch {PHG_FERAL_CORRECTION_V125.patch}
        {" ("}{PHG_FERAL_CORRECTION_V125.date}{")"}. L’étude V125 et le matériau antérieur
        sont conservés séparément ; les pixels officiels restent à vérifier.</p>
    </details>
    <details className={styles.releaseNotes}>
      <summary>Archives PHG 2020–2022 · Aurora, Terror, Slice, Virus</summary>
      <p>Les niveaux ci-dessous sont ceux de PHG d’origine et ne changent pas le rang de notre chasseur.
        Les études restent des matières 2D non certifiées 1:1.</p>
      <ul>{PHG_HISTORICAL_UNLOCKS_V127.map(item => <li key={item.id}>
        <strong>{item.label}</strong> · patch {item.patch}
        {item.level === null ? "" : " · niveau PHG " + item.level}{" "}
        <a href={item.sourceUrl} target="_blank" rel="noopener noreferrer">Note officielle</a>
      </li>)}</ul>
      <p>Correction archivistique : Ogre ({PHG_OGRE_MASK_CORRECTION_V128.patch}) est une teinte de <strong>biomask Alpha Predator</strong>, pas une peinture d’armure.
        Le calque biomask dédié devra être prêt avant sa sélection.</p>
      <p>Exiled Marbled/Bronze, Steam, Epic et PlayStation : quatre études V128 ajoutées ; seule la première dispose d’une capture de menu nommée.
        Les palettes ne sont pas des textures PHG extraites ni certifiées 1:1.</p>
      <p>V129 : Mottle Dread est une teinte de <strong>peau</strong> pour {PHG_V129_CLASSES.mottleDread.length} classes de PHG, Waves/Gator concerne {PHG_V129_CLASSES.gatorWaves.length} classes. La matière Tank reste une étude sans géométrie de predlocks propre.</p>
      <p>Ogre V129 : biomask Alpha Predator uniquement ({PHG_V129_OGRE_MASK.patch}). Cette étude ne peut pas devenir une peinture de plaques ni de peau.</p>
      <p>Captures d’écran où le nom de la variante est visible :</p>
      <ul>{PHG_MENU_SCREENSHOTS_V127.map(item => <li key={item.name}>
        <a href={item.url} target="_blank" rel="noopener noreferrer">{item.name}</a>
        {" · UV et pixels non certifiés"}
      </li>)}</ul>
    </details>
    <div className={styles.grid}>
      {chromaticFacilityChannelsV115(station).map(channel => {
        const activeColor = draft[channel.colorKey];
        const choices = PHG_CHROMATIC_MATERIALS_V113.filter(item => item.channel === channel.id && item.status === "integrated");
        const pending = PHG_DRIVE_CANDIDATES_V120.filter(item => item.channel === channel.id && item.status === "drive-only").length
          + PHG_RECENT_CANDIDATES_V126.filter(item => item.channel === channel.id && item.status === "drive-only").length;
        const selectedMaterial = choices.find(item => item.id === draft[channel.materialKey]);
        const query = channel.id === "skin" ? searchableMaterialText(skinMaterialSearch.trim()) : "";
        const listed = query ? choices.filter(item => item.id === selectedMaterial?.id ||
          query.split(/\s+/).every(word =>
            searchableMaterialText(`${item.label} ${item.sourceFile}`).includes(word))) : choices;
        const sourceReference = phgMaterialReferenceV130(selectedMaterial?.id);
        return <fieldset className={styles.station} key={channel.id} disabled={disabled}>
          <legend>{channel.label}</legend>
          <p>{channel.subtitle}</p>
          <div className={styles.colorRow}>
            <label htmlFor={"chromatic-color-" + channel.id}>Pigment libre</label>
            <input id={"chromatic-color-" + channel.id} type="color"
              value={activeColor ?? channel.naturalHex}
              onChange={event => change(channel.colorKey, event.target.value)}
              aria-label={"Choisir la teinte " + channel.label} />
            <button type="button" onClick={() => change(channel.colorKey, null)}
              aria-label={"Retrouver la teinte de base " + channel.label}>Naturel</button>
          </div>
          <p className={styles.paletteCaption}>Nuancier du clan · interprétations originales</p>
          <div className={styles.paletteSamples} role="group" aria-label={"Nuancier rapide — " + channel.label}>
            {CHROMATIC_PALETTE_PRESETS_V115.filter(sample => sample.channel === channel.id).map(sample => (
              <button type="button" className={styles.paletteButton} key={sample.hex}
                aria-pressed={activeColor === sample.hex}
                onClick={() => change(channel.colorKey, sample.hex)}>
                <span className={styles.paletteSwatch} style={{ backgroundColor: sample.hex }} aria-hidden="true" />
                <span>{sample.label}</span>
              </button>
            ))}
          </div>
          <HunterPigmentPicker label="Pigment commun · toutes les palettes Yautja" disabled={disabled}
            initialChannel={channel.id} currentHex={activeColor}
            onPick={hex => change(channel.colorKey, hex)} />
          <small>Les couleurs propres à une pièce restent prioritaires. L’onglet « Pigments et palettes » de l’Atelier des pièces permet de les remplacer ensemble.</small>
          {channel.id === "skin" && <>
            <label className={styles.materialLabel} htmlFor="skin-material-search">Rechercher une matière de peau</label>
            <input className={styles.skinMaterialSearch} id="skin-material-search" type="search"
              value={skinMaterialSearch} onChange={event => setSkinMaterialSearch(event.target.value)} />
            {query && <small>{listed.length ? `${listed.length} matière${listed.length > 1 ? "s" : ""} affichée${listed.length > 1 ? "s" : ""}` : "Aucun résultat."}</small>}
          </>}
          <label className={styles.materialLabel} htmlFor={"chromatic-material-" + channel.id}>Matière de surface</label>
          <select id={"chromatic-material-" + channel.id} value={draft[channel.materialKey] ?? ""}
            onChange={event => change(channel.materialKey, event.target.value || null)}>
            <option value="">Matière du rig d’origine</option>
            {listed.filter(item => !item.atlas).map(item =>
              <option key={item.id} value={item.id}>{item.label}{item.evidence === "provisional" ? " · provisoire" : ""}</option>
            )}
            {listed.some(item => item.atlas) && <optgroup label="Études V125–V129 — reconstructions non certifiées 1:1">
              {listed.filter(item => item.atlas).map(item =>
                <option key={item.id} value={item.id}>{item.label}</option>
              )}
            </optgroup>}
          </select>
          {selectedMaterial?.src && <div className={styles.materialPreview} data-selected-material-id={selectedMaterial.id}>
            {selectedMaterial.atlas
              ? <span aria-hidden="true" className={styles.atlasSwatch} style={{
                  backgroundImage: 'url("' + selectedMaterial.src + '")',
                  ...chromaticAtlasBackgroundV125(selectedMaterial.atlas, false),
                }} />
              : <img src={selectedMaterial.src} alt="" loading="lazy" decoding="async" />}
            <span><strong>{selectedMaterial.label}</strong>
              <small>{selectedMaterial.evidence === "provisional" ? "Étude provisoire — fidélité artistique non validée" : "Matière plane reconstituée — UV non certifiées 1:1"}</small>
              {sourceReference && <small>
                <a href={sourceReference.url} target="_blank" rel="noopener noreferrer">Voir la référence {sourceReference.kind}</a>
                {" · "}{sourceReference.caveat}
              </small>}
            </span>
          </div>}
          {!selectedMaterial && <small>Calque d’origine conservé sans texture de remplacement.</small>}
          {pending > 0 && <small>{pending} matière(s) PHG vérifiée(s) sur Drive, non installée(s) dans ce jeu. L’import local V120/V126 vérifie les octets avant activation ; la fidélité UV 1:1 reste non certifiée.</small>}
        </fieldset>;
      })}
      {station !== "lab" && appearance.biomaskId && <fieldset
        className={styles.station} disabled={disabled} data-phg-biomask-workshop-v131>
        <legend>Atelier des biomasks · patines de coque</legend>
        <p>La coque portée est indépendante de la peau, des dreads et de l’armure.
          Tu peux combiner une finition de coque, un pigment et un décalco du clan.
          Le motif Ogre de PHG (patch 2.19) appartient à l’Alpha Predator ;
          sa matière V129 est une étude non certifiée 1:1.</p>
        <div className={styles.colorRow}>
          <label htmlFor="chromatic-mask-color-v131">Pigment libre du masque</label>
          <input id="chromatic-mask-color-v131" type="color"
            value={draft.maskHex ?? "#92908c"}
            onChange={event => changeMask("maskHex", event.target.value)}
            aria-label="Teinte du biomask portée uniquement sur la coque" />
          <button type="button" onClick={() => changeMask("maskHex", null)}>
            Teinte naturelle
          </button>
        </div>
        <HunterPigmentPicker label="Pigment commun du masque · toutes les palettes Yautja" disabled={disabled}
          initialChannel="biomask" currentHex={draft.maskHex} onPick={hex => changeMask("maskHex", hex)} />
        <label className={styles.materialLabel} htmlFor="chromatic-mask-material-v131">
          Finition de coque PHG
        </label>
        <select id="chromatic-mask-material-v131" value={selectedMask?.id ?? ""}
          onChange={event => changeMask("maskMaterialId", event.target.value || null)}>
          <option value="">Coque native du masque</option>
          {maskChoices.map(item =>
            <option value={item.id} key={item.id}>{item.label} · provisoire</option>
          )}
        </select>
        {selectedMask?.src && <div className={styles.materialPreview}
          data-selected-material-id={selectedMask.id}>
          <span aria-hidden="true" className={styles.atlasSwatch} style={{
            backgroundImage: 'url("' + selectedMask.src + '")',
            ...(selectedMask.atlas ? chromaticAtlasBackgroundV125(selectedMask.atlas, false)
              : { backgroundSize: "cover", backgroundPosition: "center" }),
          }} />
          <span><strong>{selectedMask.label}</strong>
            <small>Matière originale provisoire : masque seulement, UV 1:1 non certifiées.</small>
            <a href={PHG_OGRE_BIOMASK_SOURCE_V131} target="_blank" rel="noopener noreferrer">
              Noms et classes officiels · patch 2.19
            </a>
          </span>
        </div>}
        {!alphaMask && <small>Ogre réservé au biomask Alpha PHG. Les autres masques
          peuvent recevoir un pigment libre du clan, sans usurper le nom Ogre.</small>}
        <small>{remainingMaskStudies} études de biomask V132 encore à installer.
          {maskClass ? " Famille de biomask : " + maskClass + "." : ""}
          Les sept finitions nommées de V132 sont des reconstructions originales :
          aucune couleur officielle ni carte UV n’est certifiée.</small>
        <small>Requiem et Nova sont aussi des <strong>teintes d’armure PHG distinctes</strong> :
          leurs textures d’armure ne sont pas encore certifiées ni installées dans ce canal.
          Les six Warpaints PHG sont également des cosmétiques séparés des motifs originaux du clan.</small>
      </fieldset>}
    </div>
    <div className={styles.grid} data-yautja-decal-atelier-v133>
      {DECAL_ZONES_V133.filter(zone =>
        station==="ship" || (station==="lab" ? zone==="face" || zone==="body"
          : zone==="biomask" || zone==="armor"))
        .filter(zone=>zone!=="biomask" || appearance.biomaskId!==null).map(zone=>{
        const key=DECAL_FIELDS_V133[zone];
        const selected=Y_A_U_T_J_A_DECALS_V133.find(item=>item.id===draft[key]&&item.zone===zone);
        const zoneItems=Y_A_U_T_J_A_DECALS_V133.filter(item=>item.zone===zone);
        return <fieldset key={zone} className={styles.station} disabled={disabled} data-decal-zone={zone}>
          <legend>Décalcomanies · {zone}</legend>
          <p>Marques du clan, études originales compatibles avec la silhouette V3.
            Ce ne sont pas les pixels UV de PHG.</p>
          <label htmlFor={"decal-v133-"+zone}>Motif du calque</label>
          <select id={"decal-v133-"+zone} value={draft[key]??""}
            onChange={event=>change(key,event.target.value||null)}>
            <option value="">Aucun decal</option>
            {zoneItems.map(item=><option value={item.id} key={item.id}>{item.label}</option>)}
          </select>
          {selected && <div className={styles.materialPreview} data-selected-decal-id={selected.id}>
            <span className={styles.atlasSwatch} aria-hidden="true" style={{
              backgroundImage:'url("'+DECAL_ATLAS_PATH_V133+'")',
              ...chromaticAtlasBackgroundV125(selected.atlas,false),
            }} />
            <span><strong>{selected.label}</strong><small>Calque {zone} uniquement ; source originale V133.</small></span>
          </div>}
        </fieldset>;
      })}
      <p>PHG comporte aussi les noms de Warpaint {PHG_WARPAINT_EVIDENCE_V133.officialNames.join(", ")}.
        <a href={PHG_WARPAINT_EVIDENCE_V133.url} target="_blank" rel="noopener noreferrer">
          Note 2.19
        </a>. Nos motifs originaux ne sont pas présentés comme des copies 1:1.</p>
    </div>
    <div className={styles.actions}>
      {dirty && <p className={styles.draftHint}>Prévisualisation en direct sur le rig. Les modifications ne sont pas enregistrées avant validation.</p>}
      <button type="button" disabled={disabled || !dirty} onClick={() => {
        if (onCommit(draft)) setMessage("Nouvelle parure enregistrée pour ce chasseur.");
        else setMessage("Sauvegarde non confirmée ; conserve ton ancienne palette et réessaie.");
      }}>Valider les couleurs et matières</button>
      <button type="button" disabled={disabled} onClick={() => {
        setDraft(current => resetChromaticFacilityV115(current, station));
        setMessage("Matières naturelles de ce poste préparées ; valide pour les enregistrer.");
      }}>Retrouver les matières de ce poste</button>
      {message && <p role="status">{message}</p>}
    </div>
  </section>;
}
