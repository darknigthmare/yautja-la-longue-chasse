"use client";

import { useMemo, useState } from "react";
import HomeworldRegionalWatchV86 from "../game/HomeworldRegionalWatchV86";
import { regionalWatchArtV86, type RegionalWatchQueryV86 } from "../game/systems/homeworldRegionalWatchArtV86";
import {
  HOMEWORLD_REGION_IDS_V68, HOMEWORLD_REGIONS_V68, REGION_TRACK_IDS_V68, acknowledgeHomeworldRegionEventV68,
  createHomeworldRegionV68, normalizeHomeworldRegionV68, stepHomeworldRegionV68, type HomeworldRegionIdV68,
} from "../game/systems/homeworldRegionsV68";
import styles from "./regional-watch-exercise.module.css";

const regions = HOMEWORLD_REGION_IDS_V68;

/** The investigation is prepared, not the receipt. Use the actual guide
 * interaction, acknowledgement and decoder, with no campaign storage port. */
export function prepareWatchComparison(regionId: HomeworldRegionIdV68) {
  const definition = HOMEWORLD_REGIONS_V68[regionId];
  const resident = definition.residents.find(item => item.id === "watcher-b");
  const guide = definition.residents.find(item => item.id === "guide");
  if (!resident || !guide) return null;
  const start = createHomeworldRegionV68(regionId, "dev-watch-" + regionId, true);
  const tracking = REGION_TRACK_IDS_V68.includes(regionId);
  const ready = normalizeHomeworldRegionV68({
    ...start, tick: 7200, walked: 14000, actor: { ...start.actor, x: guide.x, y: guide.y + 95 },
    greeted: ["guide"], traces: ["trail-1", "trail-2", "trail-3"],
    observedTicks: tracking ? 90 : 0, eventReceipts: [tracking ? "track" : "survey"],
  });
  if (!ready) return null;
  const pending = stepHomeworldRegionV68(ready, { interact: true });
  if (pending.pendingFieldEvent?.action !== "report" || pending.eventReceipts.includes("report")) return null;
  const received = normalizeHomeworldRegionV68(acknowledgeHomeworldRegionEventV68(pending));
  if (!received?.eventReceipts.includes("report") || received.pendingFieldEvent) return null;
  const query = { regionId, clanName: definition.clan, resident };
  return {
    resident, definition,
    before: { ...query, reportReceived: pending.eventReceipts.includes("report") },
    after: { ...query, reportReceived: received.eventReceipts.includes("report") },
  };
}

function Uniform({ query, title }: { query: RegionalWatchQueryV86; title: string }) {
  const art = regionalWatchArtV86(query);
  return <figure className={styles.uniform} data-watch-phase={query.reportReceived ? "received" : "pending"}>
    <h3>{title}</h3>
    <div className={styles.stage}>
      <div className={styles.origin} data-watch-origin>
        <HomeworldRegionalWatchV86 query={query}>
          <span className={styles.missing} role="status">Visuel indisponible</span>
        </HomeworldRegionalWatchV86>
      </div>
    </div>
    <figcaption>{art?.label ?? "Tenue non attribuée"}
      {art && <small>Ancrage de semelle · {art.pivotPixels.x}, {art.pivotPixels.y} px</small>}
    </figcaption>
  </figure>;
}

export default function RegionalWatchExercise({ suspended, onClose, initialRegion = regions[0] }: {
  suspended: boolean;
  onClose: () => void;
  initialRegion?: HomeworldRegionIdV68;
}) {
  const [regionId, setRegion] = useState(initialRegion);
  const [showReceipt, setShowReceipt] = useState(true);
  const comparison = useMemo(() => prepareWatchComparison(regionId), [regionId]);
  const index = regions.indexOf(regionId);
  function selectRegion(id: HomeworldRegionIdV68) {
    if (!suspended) { setRegion(id); setShowReceipt(true); }
  }
  return <section className={styles.watch} data-dev-watch={regionId} aria-label="Relève du poste ouest">
    <div className={styles.heading}>
      <div><small>POSTE OUEST · {index + 1} / {regions.length}</small><h2>Relève de la veilleuse</h2></div>
      <button type="button" onClick={onClose} disabled={suspended} data-watch-close>Retour aux lieux</button>
    </div>
    <div className={styles.controls}>
      <button type="button" aria-label="Clan précédent" disabled={suspended} data-watch-prev
        onClick={() => selectRegion(regions[(index + regions.length - 1) % regions.length])}>‹</button>
      <select aria-label="Clan" value={regionId} disabled={suspended} data-watch-clan
        onChange={event => {
          const selected = regions.find(id => id === event.target.value);
          if (selected) selectRegion(selected);
        }}>
        {regions.map(id => <option value={id} key={id}>{HOMEWORLD_REGIONS_V68[id].clan}</option>)}
      </select>
      <button type="button" aria-label="Clan suivant" disabled={suspended} data-watch-next
        onClick={() => selectRegion(regions[(index + 1) % regions.length])}>›</button>
    </div>
    {comparison ? <>
      <p className={styles.post} aria-live="polite">
        {comparison.definition.village} · {comparison.resident.name}, {comparison.resident.role} · {comparison.resident.x}, {comparison.resident.y}
      </p>
      <div className={styles.pair}>
        <Uniform query={comparison.before} title="Avant confirmation" />
        <Uniform query={showReceipt ? comparison.after : comparison.before} title={showReceipt ? "Rapport reçu" : "En attente"} />
      </div>
      <div className={styles.bottom}>
        <button type="button" data-watch-toggle disabled={suspended} onClick={() => setShowReceipt(value => !value)}>
          {showReceipt ? "Revoir l’attente" : "Confirmer le rapport"}
        </button>
        <p role="status">{showReceipt ? "Le pisteur a reçu le rapport. La même veilleuse passe en tenue de guet." :
          "Sans confirmation du pisteur, la tenue de sentinelle reste en place."}</p>
      </div>
      <p className={styles.note}>Essai temporaire avec relevés préparés. Le repère indique la semelle estimée sur le dessin d’origine. Les deux tenues gardent la même hauteur de corps.</p>
    </> : <p role="alert">Ce poste ne peut pas être reconstitué. Choisis un autre clan.</p>}
  </section>;
}
