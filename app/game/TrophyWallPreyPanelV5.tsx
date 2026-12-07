"use client";

/* eslint-disable @next/next/no-img-element -- uses native alpha runtime trophy assets already in the repository */
import { useMemo, useState } from "react";
import { FRANCHISE_TROPHY_ARCHIVE_ASSETS } from "./franchiseTrophyRegistry";
import {
  TROPHY_WALL_PREY_V5,
  TROPHY_WALL_SOURCE_META_V5,
  trophyWallVisualIdV5,
  type TrophyWallSourceV5,
} from "./systems/trophyWallPreyV5";
import { trophyWallGameplayProfileV5 } from "./systems/trophyWallPreyProfilesV5";
import { TROPHY_WALL_HUNTS_V5 } from "./systems/trophyWallHuntsV5";
import {
  TROPHY_WALL_UNMAPPED_CRANIAL_ART_V5,
  TROPHY_WALL_ARCHIVE_COVERAGE_V5,
} from "./systems/trophyWallAssetCoverageV5";
import styles from "./TrophyWallPreyPanelV5.module.css";

const visualById = new Map(FRANCHISE_TROPHY_ARCHIVE_ASSETS.map(entry => [entry.id, entry]));
const sources: readonly TrophyWallSourceV5[] = [
  "lost-tribe-predator-2", "avpr-scout-ship", "badlands-kwei-ship", "primal-hunt-ancient-room",
];
const confidenceLabel = {
  confirmed: "Identité confirmée",
  likely: "Ressemblance plausible",
  unidentified: "Espèce inconnue",
  crossover: "Clin d'œil identifié",
} as const;

export default function TrophyWallPreyPanelV5({
  onLocateHunt,
}: {
  onLocateHunt?: (systemId: string, bodyId: string) => void;
}) {
  const [collection, setCollection] = useState<TrophyWallSourceV5>("lost-tribe-predator-2");
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [showOtherSkulls, setShowOtherSkulls] = useState(false);
  const [otherPage, setOtherPage] = useState(0);
  const normalized = query.trim().toLocaleLowerCase("fr");
  const remainingArt = useMemo(() => TROPHY_WALL_UNMAPPED_CRANIAL_ART_V5.filter(asset =>
    [asset.name, asset.id, ...asset.appearances.map(appearance => appearance.work)]
      .some(value => value.toLocaleLowerCase("fr").includes(normalized))),
    [normalized]);
  const remainingPages = Math.max(1, Math.ceil(remainingArt.length / 12));
  const currentPage = Math.min(otherPage, remainingPages - 1);
  const skulls = useMemo(() => TROPHY_WALL_PREY_V5.filter(prey =>
    prey.source === collection && [prey.skullLabel, prey.attribution, prey.id, prey.evidence]
      .some(value => value.toLocaleLowerCase("fr").includes(normalized))),
    [collection, normalized]);

  return <section className={styles.root} data-trophy-wall-prey-v5 aria-labelledby="skull-origin-title">
    <header className={styles.header}>
      <div>
        <p className={styles.eyebrow}>Archives de biomask // morphologie et chasse</p>
        <h3 id="skull-origin-title">À qui appartenaient les crânes ?</h3>
        <p>Les crânes photographiés dans les films sont des preuves de formes anatomiques, mais pas toujours d'espèces nommées.
          Cette archive réconcilie les trophées déjà dessinés dans le projet et les <strong>proies analogues jouables</strong>.</p>
      </div>
      <span>{TROPHY_WALL_PREY_V5.length} entrées · {TROPHY_WALL_HUNTS_V5.length} chasses d'étude</span>
    </header>

    <div className={styles.controls}>
      <label htmlFor="trophy-wall-source-v5">Tableau de chasse
        <select id="trophy-wall-source-v5" value={collection}
          onChange={event => { setCollection(event.target.value as TrophyWallSourceV5); setExpanded(null); }}>
          {sources.map(source => <option key={source} value={source}>
            {TROPHY_WALL_SOURCE_META_V5[source].label} · {TROPHY_WALL_SOURCE_META_V5[source].filmOrGame}
          </option>)}
        </select>
      </label>
      <label htmlFor="trophy-wall-search-v5">Identifier un crâne
        <input id="trophy-wall-search-v5" value={query} onChange={event => setQuery(event.target.value)}
          placeholder="Mandibules, Reine, Alien…" />
      </label>
      <a href={TROPHY_WALL_SOURCE_META_V5[collection].sourceUrl} target="_blank" rel="noopener noreferrer">
        Source du tableau
      </a>
    </div>

    <div className={styles.grid}>
      {skulls.map(prey => {
        const image = visualById.get(trophyWallVisualIdV5(prey.id) ?? "");
        const profile = trophyWallGameplayProfileV5(prey.id);
        const hunt = TROPHY_WALL_HUNTS_V5.find(site => site.trophySkullId === prey.id);
        const showDetails = expanded === prey.id;
        return <article className={styles.card} key={prey.id} data-skull-owner={prey.id}
          data-attribution={prey.certainty}>
          <div className={styles.visual}>
            {image?.available ? <img src={image.runtimeUrl} alt={"Étude visuelle du trophée : " + image.name}
              loading="lazy" /> : <span aria-hidden="true">◈</span>}
          </div>
          <div className={styles.content}>
            <p className={styles.eyebrow}>Trophée {prey.order} · {prey.anatomy} · {confidenceLabel[prey.certainty]}</p>
            <h4>{prey.skullLabel}</h4>
            <p><strong>Proie :</strong> {prey.attribution}</p>
            <p>{prey.evidence}</p>
            <small>{image?.available
              ? "Art de crâne présent (" + image.id + ") · la fidélité 1:1 de la proie vivante n'est pas certifiée"
              : "Visuel de crâne à reconstituer"}</small>
            <div className={styles.actions}>
              {hunt && <button type="button" disabled={!onLocateHunt}
                data-start-skull-hunt={prey.id} onClick={() => onLocateHunt?.(hunt.systemId, hunt.anchorBodyId)}>
                Rejoindre la chasse d'étude
              </button>}
              <button type="button" onClick={() => setExpanded(current => current === prey.id ? null : prey.id)}
                aria-expanded={showDetails} aria-controls={"skull-stats-" + prey.id}>
                {showDetails ? "Masquer la fiche" : "Fiche anatomique et combat"}
              </button>
            </div>
            {showDetails && <div className={styles.details} id={"skull-stats-" + prey.id}>
              <p><strong>Source :</strong> {TROPHY_WALL_SOURCE_META_V5[prey.source].filmOrGame}.
                Toutes les statistiques sont des projections pour une <strong>créature originale analogue</strong>,
                jamais des caractéristiques canoniques officielles.</p>
              {profile ? <>
                <dl>
                  <div><dt>Niveau</dt><dd>{profile.level}</dd></div>
                  <div><dt>Vie</dt><dd>{profile.health}</dd></div>
                  <div><dt>Armure</dt><dd>{profile.armor}</dd></div>
                  <div><dt>Endurance</dt><dd>{profile.stamina}</dd></div>
                  <div><dt>Vitesse</dt><dd>{profile.moveSpeed}</dd></div>
                  <div><dt>Dégâts de mêlée</dt><dd>{profile.meleeDamage}</dd></div>
                  <div><dt>Dégâts à distance</dt><dd>{profile.projectileDamage}</dd></div>
                  <div><dt>Portée de détection</dt><dd>{profile.detectionRange}</dd></div>
                  <div><dt>Traque</dt><dd>{profile.tracking}/100</dd></div>
                  <div><dt>Furtivité</dt><dd>{profile.stealth}/100</dd></div>
                  <div><dt>Signature thermique</dt><dd>{profile.thermalSignature}/100</dd></div>
                  <div><dt>Résistance acide</dt><dd>{profile.acidResistance}/100</dd></div>
                  <div><dt>Résistance toxine</dt><dd>{profile.toxinResistance}/100</dd></div>
                  <div><dt>Résistance énergie</dt><dd>{profile.energyResistance}/100</dd></div>
                  <div><dt>Résistance étourdissement</dt><dd>{profile.staggerResistance}/100</dd></div>
                </dl>
                <p><strong>Attaques :</strong> {profile.attacks.join(" · ")}</p>
                <p><strong>Contre-jeu :</strong> {profile.counterplay}</p>
                <p><strong>Espèce de jeu actuelle :</strong> {prey.playableAnalogue}. Ses sprites V8 sont des modèles d'essai,
                  et non le corps supposé du crâne identifié.</p>
              </> : <p>Aucune chasse de cet individu n'est autorisée : archive seulement.
                Pas de mort civile, de vaisseau de film ni de crossover unique répliqué.</p>}
            </div>}
          </div>
        </article>;
      })}
      {!skulls.length && <p>Aucun trophée ne correspond à la recherche pour cette collection.</p>}
    </div>
    <section className={styles.extraArchive} aria-label="Autres crânes et spécimens de la franchise à réconcilier"
      data-unmapped-skulls-v5>
      <div className={styles.header}>
        <div>
          <h4>Autres trophées et crânes à analyser</h4>
          <p>Le dépôt contient {TROPHY_WALL_ARCHIVE_COVERAGE_V5.archiveAssets} références visuelles de trophées de franchise,
            dont {TROPHY_WALL_ARCHIVE_COVERAGE_V5.distinctMappedArt} visuels distincts reliés à nos dossiers de crânes.
            Le reste demeure consultable sans lui inventer une espèce, une planète ou une chasse.</p>
        </div>
        <button type="button" className={styles.archiveToggle} aria-expanded={showOtherSkulls}
          onClick={() => setShowOtherSkulls(value => !value)}>
          {showOtherSkulls ? "Masquer les références en attente" : "Voir les autres crânes et reliques"}
        </button>
      </div>
      {showOtherSkulls && <>
        <div className={styles.grid}>
          {remainingArt.slice(currentPage * 12, (currentPage + 1) * 12).map(asset => (
            <article key={asset.id} className={styles.card} data-unclassified-art={asset.id}>
              <div className={styles.visual}>
                <img src={asset.runtimeUrl} alt={"Référence artistique : " + asset.name} loading="lazy" />
              </div>
              <div className={styles.content}>
                <h4>{asset.name}</h4>
                <p>{asset.appearances.map(a => a.work).join(" · ")}</p>
                <small>Asset disponible : {asset.available ? "oui" : "non"} · Attribution biologique non validée.
                  Les visuels du dépôt ne certifient pas la forme du corps vivant.</small>
              </div>
            </article>
          ))}
        </div>
        <div className={styles.archivePagination}>
          <button type="button" disabled={currentPage === 0} onClick={() => setOtherPage(n => Math.max(0, n - 1))}>Précédent</button>
          <span>Page {currentPage + 1}/{remainingPages} · {remainingArt.length} références</span>
          <button type="button" disabled={currentPage >= remainingPages - 1}
            onClick={() => setOtherPage(n => Math.min(remainingPages - 1, n + 1))}>Suivant</button>
        </div>
      </>}
    </section>
    <p className={styles.warning}>Ne pas confondre « crâne visuellement présent », « proie identifiée » et « proie 2D fidèlement modélisée ». Les deux derniers états exigent respectivement une source canonique et un audit d'assets.</p>
  </section>;
}
