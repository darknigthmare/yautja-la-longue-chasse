import type { RefObject } from 'react';
import type { OpenWorldStateV225 } from './systems/homeworldOpenWorldV225';
import { instanceZoneMetadataV241, type InstanceZoneV241 } from './systems/homeworldInstancesV241';
import type { InstanceWaypointV241, InstanceRouteV241 } from './systems/homeworldInstanceNavigationV241';
import { traversalInstanceWaypointAtMapV241 } from './homeworldTraversalRendererV231';
import styles from './HomeworldOpenWorldV231.module.css';

/** Local cartography shares its accessible destination list with the canvas. */
export default function HomeworldInstancePanelV241({ zone, state, tab, mapRef, waypoint, route, knownDiscoveries, onChoose }: {
  zone: InstanceZoneV241; state: OpenWorldStateV225; tab: 'atlas' | 'journal';
  mapRef: RefObject<HTMLCanvasElement | null>; waypoint: InstanceWaypointV241 | null;
  route: InstanceRouteV241 | null; onChoose: (point: InstanceWaypointV241 | null) => void;
  knownDiscoveries: readonly string[];
}) {
  const local = state.instancesV241;
  const levels = instanceZoneMetadataV241().filter(level => level.complexId === zone.complexId);
  return <>
    <section className={styles.instanceSummary} aria-label="Niveaux du lieu">
      <strong>{zone.kind === 'cave' ? `Sous-sol ${Math.abs(zone.level)}` : 'Accueil du clan'}</strong>
      <span>{zone.kind === 'cave' ? 'Les escaliers relient les galeries. La sortie de la galerie haute rejoint la surface.'
        : 'Traverse le hall pour rejoindre les lieux du clan, ou ressors vers les terres sauvages.'}</span>
      <ol>{levels.map(level => <li key={level.id} aria-current={zone.id === level.id ? 'location' : undefined}>
        {level.label} · {zone.id === level.id ? 'Ici' : knownDiscoveries.includes('instance-' + level.id) ? 'Rapporté au clan' : local?.visitedZones.includes(level.id) ? 'Visité pendant la sortie' : 'À explorer'}
      </li>)}</ol>
    </section>
    {tab === 'atlas' ? <canvas ref={mapRef} width={960} height={720} className={styles.worldMap}
      aria-label={`Carte du niveau ${zone.label}. Les sorties, escaliers et lieux à examiner sont aussi disponibles dans la liste.`}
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
        const known = reported || local?.recordedFeatures.includes(feature.id), rested = feature.kind === 'rest' && local?.restedZones.includes(zone.id);
        return <article key={feature.id} className={styles.journalEntry} data-instance-feature={feature.id} data-recorded={!!known}>
          <span className={styles.siteType}>{feature.kind === 'rest' ? rested ? 'Halte utilisée' : 'Abri · repos disponible' : reported ? 'Rapporté' : known ? 'Relevé de la sortie' : 'À examiner'}</span>
          <h3>{feature.label}</h3><p>{known || rested ? feature.text : 'Rejoins ce point puis utilise E pour l’examiner sur place.'}</p>
          <button type="button" onClick={() => onChoose(feature)} aria-pressed={waypoint?.label === feature.label}>Guider vers ce point</button>
        </article>;
      })}
    </div>}
    <div className={`${styles.destinations} ${styles.instanceDestinations}`} aria-label="Destinations du niveau">
      <h3>Sorties et escaliers</h3>
      {zone.portals.map(portal => <button key={portal.id} type="button" data-instance-portal={portal.id}
        onClick={() => onChoose(portal)} aria-pressed={waypoint?.label === portal.label}>
        <span>{portal.label}</span>{' '}<small>{portal.kind === 'exit' ? 'Retour à la surface' : portal.kind.startsWith('stairs') ? 'Changer de niveau' : 'Accéder aux lieux du clan'}</small>
      </button>)}
      <h3>Lieux du niveau</h3>
      {zone.features.map(feature => <button key={feature.id} type="button" data-instance-destination={feature.id}
        onClick={() => onChoose(feature)} aria-pressed={waypoint?.label === feature.label}>
        <span>{feature.label}</span>{' '}<small>{feature.kind === 'rest' ? local?.restedZones.includes(zone.id) ? 'Repos déjà utilisé' : 'Reprendre son souffle'
          : knownDiscoveries.includes('instance-' + feature.id) ? 'Rapporté au clan' : local?.recordedFeatures.includes(feature.id) ? 'Relevé effectué' : 'À examiner'}</small>
      </button>)}
      {waypoint && <div className={styles.activeWaypoint}><strong>{waypoint.label}</strong>
        <span>{route?.message}</span>{route?.status !== 'blocked' && <span>{Math.round(route?.distance ?? 0).toLocaleString('fr-FR')} u par les galeries</span>}
        <button type="button" onClick={() => onChoose(null)}>Effacer le repère du niveau</button>
      </div>}
    </div>
    <p>Les zones sombres sont des parois ou du vide. Suis les passages praticables et arrête-toi devant une sortie ou un escalier pour utiliser E.</p>
  </>;
}
