"use client";

/* eslint-disable @next/next/no-img-element -- native alpha ship previews use catalogue art */

import { lazy, Suspense, useMemo, useState } from "react";
import { GALAXY_SYSTEM_REGISTRY } from "./galaxyRegistry";
import { WAR_PLANETS_V96 } from "./systems/clanWarPlanetsV96";
import { SPACE_HUNT_SITES_V4 } from "./systems/spaceHuntSitesV4";
import { SHIP_CATALOGUE, shipTopAssetPath } from "./shipCatalogue";
import { GAME_RESERVE_CATALOGUE_V109 } from "./systems/gameReserveExpeditionV109";
import { GAME_RESERVE_GRAND_CATALOGUE } from "./systems/gameReserveGrandHunt";
import { INTERSTELLAR_TEMPORAL_RULES_V2 } from "./systems/interstellarTrafficV2";
import type { ShipBoardingClosureRecordV9 } from "./systems/shipBoardingAftermathV9";
import styles from "./InterstellarAtlasV2.module.css";
const TrophyWallPreyPanelV5 = lazy(() => import("./TrophyWallPreyPanelV5"));

type Tab = "cranes" | "chasses" | "abordages" | "flottes" | "fronts" | "reserves" | "stations" | "chronologie";

export interface InterstellarAtlasV2Props {
  onOpenClanWar?: (planetId?: string) => void;
  onOpenReserveDossier?: () => void;
  onLocateStation: (systemId: string, bodyId: string) => void;
  onLocateHunt?: (systemId: string, bodyId: string) => void;
  activeReserveId?: string | null;
  confirmedYear?: number | null;
  boardingClosuresV9?: readonly ShipBoardingClosureRecordV9[];
}

const STATIONS = GALAXY_SYSTEM_REGISTRY.flatMap(system =>
  system.bodies.filter(body => body.type === "station").map(body => ({
    systemId: system.id,
    systemName: system.name,
    id: body.id,
    name: body.name,
    summary: body.summary,
    environment: body.environment,
    population: body.population,
  })),
);

const LEGACY_RESERVES = [
  { id: "vharuun-first-expedition", name: "Vharuun · première expédition", biome: "jungle" },
  { id: "vharuun-lookout-expedition", name: "Vharuun · poste de guet", biome: "jungle" },
  { id: "vharuun-transect-expedition", name: "Vharuun · transect", biome: "jungle" },
  { id: "kesh-watch-expedition", name: "Kesh · vigie", biome: "jungle" },
] as const;

export default function InterstellarAtlasV2({
  onOpenClanWar,
  onOpenReserveDossier,
  onLocateStation,
  onLocateHunt,
  activeReserveId,
  confirmedYear,
  boardingClosuresV9,
}: InterstellarAtlasV2Props) {
  const [tab, setTab] = useState<Tab>("cranes");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const normalized = query.trim().toLocaleLowerCase("fr");
  const warPlanets = useMemo(() =>
    WAR_PLANETS_V96.filter(planet => [planet.name, planet.subtitle, planet.landBiome]
      .some(text => text.toLocaleLowerCase("fr").includes(normalized))),
    [normalized]);
  const filteredFleet = useMemo(() => SHIP_CATALOGUE.filter(ship =>
    [ship.name, ship.role, ship.media, ship.originLabel, ship.id]
      .some(value => value.toLocaleLowerCase("fr").includes(normalized))),
    [normalized]);
  const fleetPageSize = 10;
  const fleetPages = Math.max(1, Math.ceil(filteredFleet.length / fleetPageSize));
  const shownFleet = filteredFleet.slice(Math.min(page, fleetPages - 1) * fleetPageSize,
    (Math.min(page, fleetPages - 1) + 1) * fleetPageSize);
  const pageSize = 9;
  const pages = Math.max(1, Math.ceil(warPlanets.length / pageSize));
  const shown = warPlanets.slice(Math.min(page, pages - 1) * pageSize, (Math.min(page, pages - 1) + 1) * pageSize);
  const reserves = [...LEGACY_RESERVES, ...GAME_RESERVE_CATALOGUE_V109, ...GAME_RESERVE_GRAND_CATALOGUE];
  return (
    <section className={styles.root} aria-labelledby="interstellar-theatre-title" data-interstellar-theatre-v2>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>Dossiers tactiques // données réelles du jeu</p>
          <h2 id="interstellar-theatre-title">Théâtres de chasse et relais spatiaux</h2>
          <p>Les atlas stratégiques ne sont pas des coordonnées astronomiques. Une fiche de planète n'autorise ni téléportation ni propriété.</p>
        </div>
      </header>
      <div role="tablist" className={styles.tabs} aria-label="Catégories de l’atlas interstellaire">
        {([
          ["cranes", "Origine des crânes"],
          ["chasses", "Sites de chasse"],
          ["abordages", "Journal d’abordage"],
          ["flottes", "Flottes Yautja"],
          ["fronts", "Guerre des clans"],
          ["reserves", "Réserves de chasse"],
          ["stations", "Stations & relais"],
          ["chronologie", "Époques & contacts"],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id}
            className={tab === id ? styles.active : ""} onClick={() => { setTab(id); setQuery(""); setPage(0); }}>
            {label}
          </button>
        ))}
      </div>

      {tab === "cranes" && (
        <div role="tabpanel" className={styles.content} data-skull-atlas-tab>
          <Suspense fallback={<p role="status">Ouverture des archives des crânes…</p>}>
            <TrophyWallPreyPanelV5 onLocateHunt={onLocateHunt} />
          </Suspense>
        </div>
      )}

      {tab === "abordages" && (
        <div role="tabpanel" className={styles.content} data-space-boardings-v9>
          <p>Les résultats proviennent de véritables contacts de route réglés et enregistrés
            avec leur voyage. Les deux issues d'un abordage réussi exigent désormais
            un retour physique vers la navette personnelle. Une coque détruite
            ne devient pas capturée et ne donne pas de prime de prise.</p>
          <p data-boarding-v10-stats>
            {(boardingClosuresV9 ?? []).filter(entry=>entry.aftermath.fate==="intact").length} retrait(s) confirmés coque intacte
            {" · "}{(boardingClosuresV9 ?? []).filter(entry=>entry.aftermath.fate==="destroyed").length} destruction(s) après extraction
            {" · "}{(boardingClosuresV9 ?? []).filter(entry=>
              entry.aftermath.fate==="lost-in-blast"||entry.aftermath.fate==="lost-on-retreat").length} extraction(s) manquées.
          </p>
          <div className={styles.grid}>
            {(boardingClosuresV9 ?? []).length === 0 && <p>Aucun retour de mission d’abordage n’a encore été archivé.</p>}
            {(boardingClosuresV9 ?? []).slice().reverse().map(record => (
              <article key={record.tripId} className={styles.item} data-boarding-closure-v9={record.aftermath.fate}>
                <span className={styles.stationMark} aria-hidden="true">
                  {record.aftermath.fate === "destroyed" ? "✶" : record.aftermath.fate === "intact" ? "◇" : "×"}
                </span>
                <div>
                  <h3>{record.aftermath.fate === "destroyed" ? "Réacteur saboté et explosion" :
                    record.aftermath.fate === "intact" ? "Retour confirmé · coque ennemie intacte" :
                    record.aftermath.fate === "lost-on-retreat" ? "Retour manqué · coque ennemie intacte" :
                    "Retraite perdue dans l'explosion"}</h3>
                  <small>{record.tripId} · {record.contactId} · coque {record.shipClassId}</small>
                  <p>{record.aftermath.approach === "furtif" ? "Approche furtive" : "Assaut frontal"}
                    {" · "}Alarmes majeures : {record.aftermath.alarmCount}</p>
                  <p>{record.aftermath.secondsLeft !== null
                    ? "Chronomètre à la conclusion : " + record.aftermath.secondsLeft + " s"
                    : record.aftermath.fate==="lost-on-retreat"
                    ? "Retour échoué sans sabotage : la coque ennemie n'a pas explosé."
                    : "Retrait par la navette réussi sans autodestruction."}</p>
                  <small>Conséquence enregistrée dans le carnet du voyage. Aucun trophée ou vaisseau
                    historique n’est créé par ce rapport.</small>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "chasses" && (
        <div role="tabpanel" className={styles.content} data-theatre-hunts>
          <p>Les {SPACE_HUNT_SITES_V4.length} chasses spatiales sont des activités du moteur de combat 2D.
            Les lieux de planète, station et épave sont des instances du jeu ;
            les souvenirs de films sont des simulations de biomask, pas des réécritures de la chronologie.</p>
          <div className={styles.grid}>
            {SPACE_HUNT_SITES_V4.map(site => {
              const system = GALAXY_SYSTEM_REGISTRY.find(item => item.id === site.systemId);
              return <article key={site.id} className={styles.item} data-space-hunt-archive={site.id}>
                <span className={styles.stationMark} aria-hidden="true">{site.kind === "memory" ? "⌁" :
                  site.kind === "planet" ? "◉" : site.kind === "derelict" ? "◇" : "⌖"}</span>
                <div>
                  <h3>{site.title}</h3>
                  <small>{site.location} · {system?.name ?? site.systemId}</small>
                  <p>{site.description}</p>
                  <small>Menace {site.difficulty}/4 · {site.kind === "memory"
                    ? "Épreuve d'archive" : site.kind === "planet"
                      ? "Planète du registre" : site.kind === "station" ? "Station" :
                      site.kind === "ship" ? "Navire à aborder" : "Épave originale"}</small>
                  <button type="button" disabled={!onLocateHunt}
                    onClick={() => onLocateHunt?.(site.systemId, site.anchorBodyId)}
                    data-locate-space-hunt={site.id}>Voir cette chasse sur la carte stellaire</button>
                </div>
              </article>;
            })}
          </div>
          <p className={styles.caution}>Un site éloigné exige le vrai voyage V159. Un contrat en orbite demande un balayage ou un relevé de station et une approche réelle ; aucun passage instantané.</p>
        </div>
      )}

      {tab === "flottes" && (
        <div role="tabpanel" className={styles.content} data-theatre-fleets>
          <div className={styles.toolbar}>
            <p><strong>{SHIP_CATALOGUE.length} profils de coques</strong> du catalogue de vaisseaux, avec provenance, rôle et vue de dessus enregistrés. Une classe ou une variante n'est pas une coque NPC possédée.</p>
            <label>Rechercher un modèle
              <input value={query} onChange={event => { setQuery(event.target.value); setPage(0); }}
                placeholder="Vaisseau, rôle, œuvre…" />
            </label>
          </div>
          <div className={styles.grid}>
            {shownFleet.map(ship => (
              <article key={ship.id} className={styles.item} data-catalogue-ship={ship.id}>
                <img className={styles.shipPreview} src={shipTopAssetPath(ship.id)}
                  alt={"Vue de dessus de " + ship.name} loading="lazy" />
                <div>
                  <h3>{ship.name}</h3>
                  <p>{ship.originLabel}</p>
                  <small>{ship.role} · {ship.media} · {ship.projectOriginal ? "adaptation originale" : ship.canonTier}</small>
                  <small>{ship.selectable ? "Choix de coque référencé" : "Fiche patrimoniale, non sélectionnable"}</small>
                </div>
              </article>
            ))}
          </div>
          {!shownFleet.length && <p>Aucun profil ne correspond à la recherche.</p>}
          <div className={styles.pagination}>
            <button type="button" disabled={page === 0} onClick={() => setPage(current => Math.max(0, current - 1))}>Précédent</button>
            <span>Page {Math.min(page, fleetPages - 1) + 1}/{fleetPages}</span>
            <button type="button" disabled={page >= fleetPages - 1} onClick={() => setPage(current => Math.min(fleetPages - 1, current + 1))}>Suivant</button>
          </div>
          <p className={styles.caution}>Les vrais contacts en vol sont limités aux coques anonymes et aux rencontres autorisées ; les appareils historiques uniques restent dans l'archive tant que leur scénario n'existe pas.</p>
        </div>
      )}

      {tab === "fronts" && (
        <div role="tabpanel" className={styles.content} data-theatre-fronts>
          <div className={styles.toolbar}>
            <p><strong>{WAR_PLANETS_V96.length} planètes</strong> dans le registre du mode ClanWars, avec régions, territoires et biomes déjà définis.</p>
            <label>Rechercher un front
              <input value={query} onChange={event => { setQuery(event.target.value); setPage(0); }}
                placeholder="Nom, biome ou région" />
            </label>
          </div>
          <div className={styles.grid}>
            {shown.map(planet => (
              <article key={planet.id} className={styles.item} data-war-planet={planet.id}>
                <span className={styles.planetDisc} aria-hidden="true"
                  style={{ background: "radial-gradient(circle at 30% 28%, " + planet.surface.accent + ", " + planet.surface.base + " 60%, " + planet.surface.deep + ")" }} />
                <div>
                  <h3>{planet.name}</h3>
                  <p>{planet.subtitle}</p>
                  <small>{planet.regions.length} régions · {planet.territories.length} territoires · {planet.landBiome}</small>
                  <button type="button" disabled={!onOpenClanWar} data-open-war-planet={planet.id}
                    onClick={() => onOpenClanWar?.(planet.id)}>Ouvrir ce front dans ClanWars</button>
                </div>
              </article>
            ))}
          </div>
          {!warPlanets.length && <p>Aucun front correspondant à cette recherche.</p>}
          <div className={styles.toolbar}>
            <div className={styles.pagination}>
              <button type="button" disabled={page === 0} onClick={() => setPage(current => Math.max(0, current - 1))}>Précédent</button>
              <span>Page {Math.min(page, pages - 1) + 1}/{pages}</span>
              <button type="button" disabled={page >= pages - 1} onClick={() => setPage(current => Math.min(pages - 1, current + 1))}>Suivant</button>
            </div>
            <button type="button" className={styles.action} disabled={!onOpenClanWar}
              onClick={() => onOpenClanWar?.()}>
              Ouvrir le véritable théâtre ClanWars
            </button>
          </div>
          <p className={styles.caution}>Les 30 mondes restent administrés par ClanWars ; aucune orbite, position stellaire ou trajet ne leur a été attribué artificiellement.</p>
        </div>
      )}

      {tab === "reserves" && (
        <div role="tabpanel" className={styles.content} data-theatre-reserves>
          <p>Réserves jouables et expéditions du catalogue existant. Reprise et sélection depuis le véritable dossier de campagne pour préserver les checkpoints.</p>
          <div className={styles.grid}>
            {reserves.map(reserve => (
              <article key={reserve.id} className={styles.item} data-reserve={reserve.id}>
                <span className={styles.reserveMark} aria-hidden="true">⌖</span>
                <div>
                  <h3>{reserve.name}</h3>
                  <small>{reserve.biome} · {activeReserveId === reserve.id ? "Expédition enregistrée" : "Dossier de réserve"}</small>
                </div>
              </article>
            ))}
          </div>
          <button type="button" className={styles.action} disabled={!onOpenReserveDossier} onClick={onOpenReserveDossier}>
            Ouvrir le dossier des expéditions
          </button>
          <p className={styles.caution}>L'accès d'une réserve dépend toujours du rang, du vaisseau et de la sauvegarde. Ce catalogue n'insère aucun corps céleste fictif dans un système.</p>
        </div>
      )}

      {tab === "stations" && (
        <div role="tabpanel" className={styles.content} data-theatre-stations>
          <p>Stations fixes déjà présentes dans le registre de la carte. Leur consultation ne crée pas de mission ni de droit d'accostage.</p>
          <div className={styles.grid}>
            {STATIONS.map(station => (
              <article key={station.id} className={styles.item} data-space-station={station.id}>
                <span className={styles.stationMark} aria-hidden="true">◇</span>
                <div>
                  <h3>{station.name}</h3>
                  <small>{station.systemName}</small>
                  <p>{station.summary}</p>
                  <button type="button" onClick={() => onLocateStation(station.systemId, station.id)}>
                    Localiser sur la carte stellaire
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "chronologie" && (
        <div role="tabpanel" className={styles.content} data-theatre-epochs>
          <p>Une fiche historique n’est pas un contact présent : seuls les voyages dont l'époque est réellement confirmée par le jeu peuvent faire apparaître des navires de cette période.</p>
          <p className={styles.caution}>Époque active du voyage : {confirmedYear == null ? "non établie — silhouettes humaines et Engineer interdites sur la carte active" : confirmedYear}</p>
          <div className={styles.grid}>
            <article className={styles.item}>
              <h3>Vaisseaux de chasse Yautja</h3>
              <p>Éclaireurs, chasseurs solitaires, escortes, grandes coques de clan et bâtiments renégats. Utilisent les vrais profils du catalogue de vaisseaux.</p>
              <small>Disponibles en observation à toute époque ; ni propriété ni abordage accordés.</small>
            </article>
            {Object.entries(INTERSTELLAR_TEMPORAL_RULES_V2).map(([id, window]) => (
              <article key={id} className={styles.item} data-epoch-kind={id}>
                <h3>{window.title}</h3>
                <p>Période de référence : {window.min}–{window.max}. Visibilité soumise à une époque **confirmée**, jamais à un filtre décoratif.</p>
                <small>{confirmedYear != null && confirmedYear >= window.min && confirmedYear <= window.max
                  ? "Fenêtre temporelle compatible" : "Archive uniquement"}</small>
              </article>
            ))}
            <article className={styles.item}>
              <h3>Engineer · contact exceptionnel</h3>
              <p>Le motif en fer à cheval d'une ancienne coque ne prouve pas sa présence dans un système fictif. La signature rare apparaît non identifiée ; ni combat ni récompense ne sont inventés.</p>
              <small>Référence consultative, pas un vaisseau construit en fidélité 1:1.</small>
            </article>
          </div>
        </div>
      )}
    </section>
  );
}
