"use client";

import { useMemo, useState } from "react";
import { GALAXY_SYSTEM_REGISTRY } from "./galaxyRegistry";
import { projectPlanetarySystemV1 } from './systems/planetaryOrbitV1';
import {
  galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint,
} from "./galaxyFlight";
import {
  SPACE_HUNT_SITES_V4, type SpaceHuntKindV4, type SpaceHuntSiteV4,
} from "./systems/spaceHuntSitesV4";
import {
  spaceHuntAccessV4, SPACE_HUNT_APPROACH_RANGE_V4,
} from "./systems/spaceHuntCampaignV4";
import type {
  SpaceRoutesActionV159, SpaceRoutesResultV159, SpaceRoutesStateV159,
} from "./systems/spaceRoutesV159";
import styles from "./SpaceHuntBoardV4.module.css";

const categories: readonly { id: SpaceHuntKindV4 | "all"; title: string }[] = [
  { id: "all", title: "Toutes" },
  { id: "planet", title: "Mondes" },
  { id: "station", title: "Stations" },
  { id: "derelict", title: "Épaves" },
  { id: "ship", title: "Vaisseaux à aborder" },
  { id: "memory", title: "Échos des films" },
];

export default function SpaceHuntBoardV4({
  displayedSystemId, routes, selectedShipId, actualShipId, disabled,
  flightPosition, aspect, confirmedYear, elapsedGameMs, onApproach, onAction,
}: {
  displayedSystemId: string | null;
  routes: SpaceRoutesStateV159 | null;
  selectedShipId: string;
  actualShipId: string | null;
  disabled: boolean;
  flightPosition: GalaxyFlightPoint;
  aspect: number;
  confirmedYear: number | null;
  elapsedGameMs?: number;
  onApproach: (bodyId: string, label: string) => void;
  onAction: (action: SpaceRoutesActionV159) => SpaceRoutesResultV159;
}) {
  const [filter, setFilter] = useState<SpaceHuntKindV4 | "all">("all");
  const [message, setMessage] = useState<string | null>(null);
  const local = useMemo(() => SPACE_HUNT_SITES_V4.filter(site =>
    site.systemId === displayedSystemId && (filter === "all" || site.kind === filter)),
    [displayedSystemId, filter]);
  if (!displayedSystemId || !routes) return null;
  const system = GALAXY_SYSTEM_REGISTRY.find(entry => entry.id === displayedSystemId);
  const bodies = system && (elapsedGameMs === undefined ? system.bodies : projectPlanetarySystemV1(system.bodies, elapsedGameMs));
  const currentSystemId = routes.currentSystemId;
  const owned = actualShipId && actualShipId === selectedShipId;
  const completed = routes.spaceHuntsV4?.reports ?? [];
  const completedIds = new Set(completed.filter(report => report.outcome === "success").map(report => report.siteId));
  const starts = (site: SpaceHuntSiteV4) => {
    if (!owned || disabled) return;
    const result = onAction({
      kind: "space-hunt-start",
      siteId: site.id,
      flightHull: selectedShipId,
      position: flightPosition,
      aspect,
    });
    setMessage(result.message);
  };
  return <section className={styles.root} aria-labelledby="space-hunts-title" data-space-hunts-v4>
    <div className={styles.heading}>
      <div>
        <p className={styles.eyebrow}>Ordres de chasse // instances réelles</p>
        <h2 id="space-hunts-title">Sites de chasse de {system?.name ?? displayedSystemId}</h2>
        <p>Chasses 2D et épreuves de mémoire. Les archives de films sont des simulations, pas des rencontres historiques reconstituées à l'identique.</p>
      </div>
      <span className={styles.count}>{completedIds.size} succès archivé(s)</span>
    </div>
    <div className={styles.filters} aria-label="Catégories de chasse">
      {categories.map(option => <button key={option.id} type="button"
        aria-pressed={filter === option.id}
        className={filter === option.id ? styles.pressed : ""}
        onClick={() => setFilter(option.id)}>{option.title}</button>)}
    </div>
    <div className={styles.grid}>
      {local.map(site => {
        const anchor = bodies?.find(body => body.id === site.anchorBodyId);
        const access = spaceHuntAccessV4(site, {
          currentSystemId, shipId: actualShipId ?? "", confirmedYear,
          surveyRecords: routes.galaxySurveys ?? [], stationReceipts: routes.stationReconV3 ?? [],
        });
        const near = !!anchor && isGalaxyFlightNear(
          galaxyFlightPointFromMapPosition(flightPosition, aspect),
          galaxyFlightPointFromMapPosition(anchor.position, aspect),
          SPACE_HUNT_APPROACH_RANGE_V4,
        );
        const available = !disabled && !!owned && access.allowed && near && !routes.spaceHuntsV4?.active && !routes.trip;
        const missing = disabled ? "Poste suspendu par la campagne."
          : !owned ? "Le vaisseau acquis doit être sélectionné."
          : routes.trip ? "Termine le trajet en cours."
          : routes.spaceHuntsV4?.active ? "Une chasse est déjà engagée."
          : !access.allowed ? access.reason
          : !near ? "Rejoins la position d'ancrage en vol." : null;
        return <article key={site.id} className={styles.site} data-hunt-site={site.id}
          data-kind={site.kind} data-access={available ? "ready" : "locked"}>
          <div className={styles.siteHeading}>
            <span className={styles.category}>{site.kind === "memory" ? "Simulation d'archive" :
              site.kind === "planet" ? "Chasse planétaire" : site.kind === "station" ? "Station" :
              site.kind === "ship" ? "Vaisseau à aborder" : "Épave à explorer"}</span>
            {completedIds.has(site.id) && <span className={styles.completed}>Rapport archivé</span>}
          </div>
          <h3>{site.title}</h3>
          <p>{site.description}</p>
          <dl>
            <div><dt>Lieu</dt><dd>{site.location}</dd></div>
            <div><dt>Menace</dt><dd>{site.difficulty}/4</dd></div>
            {site.requiredEra && <div><dt>Époque requise</dt><dd>{site.requiredEra[0]}–{site.requiredEra[1]}</dd></div>}
            {site.reference !== "none" && <div><dt>Clin d'œil</dt><dd>{site.reference}</dd></div>}
          </dl>
          <div className={styles.actions}>
            <button type="button" disabled={disabled || !owned || near}
              onClick={() => onApproach(site.anchorBodyId, site.location)}>
              {near ? "À portée" : "Approcher"}
            </button>
            <button type="button" className={styles.launch} data-launch-space-hunt={site.id}
              disabled={!available} onClick={() => starts(site)}>
              {site.kind === "ship" ? "Préparer l'abordage" : "Préparer la chasse"}</button>
          </div>
          {missing && <small className={styles.reason}>{missing}</small>}
        </article>;
      })}
      {!local.length && <p>Aucun site de cette catégorie enregistré dans ce système. Sélectionne une autre famille ou visite un autre système.</p>}
    </div>
    {message && <p className={styles.status} role="status">{message}</p>}
    <p className={styles.footer}>Les rapports de chasse n'attribuent ni XP, ni monnaie, ni vaisseau, ni trophée physique avant leur raccordement aux systèmes de récompenses réellement possédés. Les personnages uniques des films ne peuvent pas être tués à nouveau.</p>
  </section>;
}
