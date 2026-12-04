import type { RefObject } from 'react';
import type { OpenWorldStateV225 } from './systems/homeworldOpenWorldV225';
import { instanceZoneMetadataV241, type InstanceZoneV241 } from './systems/homeworldInstancesV241';
import type { InstanceWaypointV241, InstanceRouteV241 } from './systems/homeworldInstanceNavigationV241';
import { traversalInstanceWaypointAtMapV241 } from './homeworldTraversalRendererV231';
import { eliteZoneV242 } from './systems/homeworldEliteZonesV242';
import styles from './HomeworldOpenWorldV231.module.css';
import eliteStyles from './HomeworldElitePanelV242.module.css';

/** Local cartography shares its accessible destination list with the canvas. */
export default function HomeworldInstancePanelV241({ zone, state, tab, mapRef, waypoint, route, knownDiscoveries, onChoose }: {
  zone: InstanceZoneV241; state: OpenWorldStateV225; tab: 'atlas' | 'journal';
  mapRef: RefObject<HTMLCanvasElement | null>; waypoint: InstanceWaypointV241 | null;
  route: InstanceRouteV241 | null; onChoose: (point: InstanceWaypointV241 | null) => void;
  knownDiscoveries: readonly string[];
}) {
  const local = state.instancesV241;
  const levels = instanceZoneMetadataV241(state).filter(level => level.complexId === zone.complexId);
  const elite = zone.kind === 'elite-wilds' ? eliteZoneV242(zone.id) : null;
  const parked = elite && state.mode === 'foot' && local?.returnPoint?.transportEntered ? state.mobilityV238?.parked : null;
  const enemies = state.huntsV242?.zones[zone.id]?.enemies ?? [];
  const rested = (featureId: string) => !!local?.restedZones.includes(elite ? featureId : zone.id);
  const chosen = (point: InstanceWaypointV241) => waypoint?.x === point.x && waypoint?.y === point.y && waypoint?.label === point.label;
  return <>
    <section className={styles.instanceSummary} aria-label={elite ? 'Territoire de grande chasse' : 'Niveaux du lieu'}>
      <strong>{elite ? 'Territoire élite · plein air' : zone.kind === 'cave' ? `Sous-sol ${Math.abs(zone.level)}` : 'Accueil du clan'}</strong>
      <span>{elite ? 'Six secteurs reliés par une boucle de pistes, des corniches et des corridors naturels. Le camp de retour rejoint la région d’origine.'
        : zone.kind === 'cave' ? 'Les escaliers relient les galeries. La sortie de la galerie haute rejoint la surface.'
        : 'Traverse le hall pour rejoindre les lieux du clan, ou ressors vers les terres sauvages.'}</span>
      <ol>{levels.map(level => <li key={level.id} aria-current={zone.id === level.id ? 'location' : undefined}>
        {level.label} · {zone.id === level.id ? 'Ici' : knownDiscoveries.includes('instance-' + level.id) ? 'Rapporté au clan' : local?.visitedZones.includes(level.id) ? 'Visité pendant la sortie' : 'À explorer'}
      </li>)}</ol>
    </section>
    {elite && <section className={eliteStyles.legend} aria-label="Voies du territoire élite">
      <h3>Choisir son passage</h3>
      <ul><li><span data-road="wide" aria-hidden="true" />Grande piste · pied, monture et véhicule</li>
        <li><span data-road="foot" aria-hidden="true" />Corniche · à pied uniquement</li>
        <li><span data-road="mount" aria-hidden="true" />Appuis séparés · monture uniquement</li>
        <li><span data-road="natural" aria-hidden="true" />Corridor naturel · praticable sans route tracée au sol</li></ul>
      <p>Le guidage tient compte de ton déplacement actuel : {state.mode === 'foot' ? 'à pied' : state.mode === 'mount' ? 'en monture' : 'en véhicule'}.
        {' '}{local?.returnPoint?.transportEntered ? 'Reprends le transport entré avec toi avant de franchir le passage de retour.' : state.modelId !== 'foot' ? 'Ton transport attend dans la région d’origine.' : 'Le retour se fait par le camp de départ.'}</p>
    </section>}
    {tab === 'atlas' ? <canvas ref={mapRef} width={960} height={720} className={styles.worldMap}
      aria-label={`Carte ${elite ? 'du territoire' : 'du niveau'} ${zone.label}. Les ${elite ? 'secteurs, grandes proies, camps et sorties' : 'sorties, escaliers et lieux à examiner'} sont aussi disponibles dans la liste.`}
      onClick={event => {
        const canvas = event.currentTarget, bounds = canvas.getBoundingClientRect();
        const scale = Math.min(bounds.width / canvas.width, bounds.height / canvas.height);
        const width = canvas.width * scale, height = canvas.height * scale;
        const point = traversalInstanceWaypointAtMapV241(state,
          (event.clientX - bounds.left - (bounds.width - width) / 2) / width,
          (event.clientY - bounds.top - (bounds.height - height) / 2) / height, canvas.width, canvas.height);
        if (point) onChoose(point);
      }} /> : <div className={styles.journalEntries} aria-label="Carnet du lieu">
      {zone.features.map(feature => {
        const reported = knownDiscoveries.includes('instance-' + feature.id);
        const known = reported || local?.recordedFeatures.includes(feature.id), usedRest = feature.kind === 'rest' && rested(feature.id);
        return <article key={feature.id} className={styles.journalEntry} data-instance-feature={feature.id} data-recorded={!!known}>
          <span className={styles.siteType}>{feature.kind === 'rest' ? usedRest ? 'Halte utilisée' : 'Abri · repos disponible' : reported ? 'Rapporté' : known ? 'Relevé de la sortie' : 'À examiner'}</span>
          <h3>{feature.label}</h3><p>{known || usedRest ? feature.text : 'Rejoins ce point puis utilise E pour l’examiner sur place.'}</p>
          <button type="button" onClick={() => onChoose(feature)} aria-pressed={chosen(feature)}>Guider vers ce point</button>
        </article>;
      })}
    </div>}
    <div className={`${styles.destinations} ${styles.instanceDestinations}`} aria-label={elite ? 'Destinations du territoire' : 'Destinations du niveau'}>
      <h3>{elite ? 'Retour dans la région' : 'Sorties et escaliers'}</h3>
      {zone.portals.map(portal => <button key={portal.id} type="button" data-instance-portal={portal.id}
        onClick={() => onChoose(portal)} aria-pressed={chosen(portal)}>
        <span>{portal.label}</span>{' '}<small>{portal.kind === 'exit' ? elite ? 'Rejoindre le seuil de départ' : 'Retour à la surface' : portal.kind.startsWith('stairs') ? 'Changer de niveau' : 'Accéder aux lieux du clan'}</small>
      </button>)}
      {parked && <><h3>Transport garé</h3><button type="button" data-elite-transport-v242
        onClick={() => onChoose({ ...parked.approach, label: state.isMount ? 'Reprendre la monture' : 'Reprendre le véhicule' })}>
        <span>{state.isMount ? 'Rejoindre la monture' : 'Rejoindre le véhicule'}</span><small>État {parked.condition.toFixed(1)} % · réserve {parked.energy.toFixed(1)} % · F une fois à l’arrêt</small>
      </button></>}
      <h3>{elite ? 'Camps et relevés du territoire' : 'Lieux du niveau'}</h3>
      {zone.features.map(feature => <button key={feature.id} type="button" data-instance-destination={feature.id}
        onClick={() => onChoose(feature)} aria-pressed={chosen(feature)}>
        <span>{feature.label}</span>{' '}<small>{feature.kind === 'rest' ? rested(feature.id) ? 'Repos déjà utilisé' : elite ? 'Une halte disponible dans ce camp' : 'Reprendre son souffle'
          : knownDiscoveries.includes('instance-' + feature.id) ? 'Rapporté au clan' : local?.recordedFeatures.includes(feature.id) ? 'Relevé effectué' : 'À examiner'}</small>
      </button>)}
      {elite && <><h3>Secteurs et grandes proies</h3>
        {elite.districts.map(district => <button type="button" key={district.id} data-elite-sector-v242={district.id}
          onClick={() => onChoose(district)} aria-pressed={chosen(district)}><span>{district.label}</span>
          <small>{district.tier === 'world-boss' ? 'Territoire du boss mondial' : district.tier === 'giant' ? 'Arène du géant' : district.tier === 'boss' ? 'Domaine du dominant' : 'Secteur de chasse et de relevé'}</small>
        </button>)}
        {elite.encounters.filter(site => site.kind !== 'patrol').map(site => {
          const enemy = enemies.find(value => value.id === site.id), target = { x: site.x, y: site.y, label: enemy?.label ?? site.label };
          return <button type="button" key={site.id} data-elite-quarry-v242={site.id} onClick={() => onChoose(target)} aria-pressed={chosen(target)}>
            <span>{target.label}</span><small>{site.kind === 'world-boss' ? 'Boss mondial' : site.kind === 'giant' ? 'Géant' : 'Dominant'} · {enemy?.phase === 'down' ? 'Abattu pendant cette sortie' : enemy?.phase === 'sealed' ? 'Dormant · vaincre le dominant et le géant' : 'Rejoindre son territoire'}</small>
          </button>;
        })}
        <details className={eliteStyles.patrols}><summary>Territoires des patrouilles · {elite.encounters.filter(site => site.kind === 'patrol').length}</summary>
          {elite.encounters.filter(site => site.kind === 'patrol').map(site => {
            const guards = enemies.filter(enemy => enemy.id.startsWith(site.id + '-guard-'));
            const remaining = guards.filter(enemy => enemy.hp > 0).length;
            return <button type="button" key={site.id} data-elite-patrol-v242={site.id} onClick={() => onChoose(site)} aria-pressed={chosen(site)}>
              <span>{site.label}</span><small>{guards.length ? `${remaining} / ${guards.length} prédateurs encore présents` : 'Point de chasse'}</small>
            </button>;
          })}
        </details></>}
      {waypoint && <div className={styles.activeWaypoint}><strong>{waypoint.label}</strong>
        <span>{route?.message}</span>{route?.status !== 'blocked' && <span>{Math.round(route?.distance ?? 0).toLocaleString('fr-FR')} u {elite ? 'par les voies praticables' : 'par les galeries'}</span>}
        <button type="button" onClick={() => onChoose(null)}>Effacer le repère {elite ? 'du territoire' : 'du niveau'}</button>
      </div>}
    </div>
    <p>{elite ? 'Les failles, eaux profondes et coulées imposent des passages. Les fumerolles et spores alternent danger et accalmie. Arrête-toi et écarte les menaces avant d’utiliser E ; descends pour examiner les stèles ou te reposer.'
      : 'Les zones sombres sont des parois ou du vide. Suis les passages praticables et arrête-toi devant une sortie ou un escalier pour utiliser E.'}</p>
  </>;
}
