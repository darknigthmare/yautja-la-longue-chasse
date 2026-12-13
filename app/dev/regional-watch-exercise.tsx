"use client";

import { useId, useMemo, useState } from "react";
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

type ImageState = "loading" | "ready" | "missing";

function Uniform({ query, title, onImage }: {
  query: RegionalWatchQueryV86;
  title: string;
  onImage: (state: ImageState) => void;
}) {
  const art = regionalWatchArtV86(query);
  return <figure className={styles.uniform} data-watch-phase={query.reportReceived ? "received" : "pending"}>
    <h3>{title}</h3>
    <div className={styles.stage} onErrorCapture={() => onImage("missing")} onLoadCapture={event => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement)) return;
      onImage(art && image.getAttribute("src") === art.src && image.naturalWidth === art.width &&
        image.naturalHeight === art.height && image.dataset.sourceRoleV86 === art.sourceRole ? "ready" : "missing");
    }}>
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

type Comparison = NonNullable<ReturnType<typeof prepareWatchComparison>>;

function WatchPair({ comparison, suspended, marked, onMark }: {
  comparison: Comparison;
  suspended: boolean;
  marked: boolean;
  onMark: () => void;
}) {
  const [showReceipt, setShowReceipt] = useState(true);
  const [left, setLeft] = useState<ImageState>("loading");
  const [right, setRight] = useState<ImageState>("loading");
  const rightQuery = showReceipt ? comparison.after : comparison.before;
  const missing = left === "missing" || right === "missing" ||
    !regionalWatchArtV86(comparison.before) || !regionalWatchArtV86(rightQuery);
  const ready = showReceipt && !missing && left === "ready" && right === "ready";
  return <>
    <p className={styles.post} aria-live="polite">
      {comparison.definition.village} · {comparison.resident.name}, {comparison.resident.role} · {comparison.resident.x}, {comparison.resident.y}
    </p>
    <div className={styles.pair}>
      <Uniform query={comparison.before} title="Avant confirmation" onImage={setLeft} />
      <Uniform key={showReceipt ? "after" : "before"} query={rightQuery}
        title={showReceipt ? "Rapport reçu" : "En attente"} onImage={setRight} />
    </div>
    <div className={styles.bottom}>
      <button type="button" data-watch-toggle disabled={suspended} onClick={() => {
        setRight("loading");
        setShowReceipt(value => !value);
      }}>{showReceipt ? "Revoir l’attente" : "Confirmer le rapport"}</button>
      <button type="button" data-watch-mark aria-pressed={marked} disabled={suspended || (!ready && !marked)}
        onClick={onMark}>{marked ? "Retirer la marque" : "Marquer comme comparé"}</button>
      <p role="status" data-watch-readiness={missing ? "missing" : ready ? "ready" : "waiting"}>
        {missing ? "Une tenue manque. Reviens sur ce poste pour réessayer." :
          !showReceipt ? "Sans confirmation du pisteur, la tenue de sentinelle reste en place." :
          !ready ? "Chargement des deux tenues…" :
          "Rapport reçu. Compare la tenue de guet à droite et la position des pieds sur les deux repères."}
      </p>
    </div>
  </>;
}

export function watchPostForKey(current: HomeworldRegionIdV68, key: string) {
  const index = regions.indexOf(current);
  switch (key) {
    case "ArrowLeft":
    case "ArrowUp": return regions[(index + regions.length - 1) % regions.length];
    case "ArrowRight":
    case "ArrowDown": return regions[(index + 1) % regions.length];
    case "Home": return regions[0];
    case "End": return regions[regions.length - 1];
    default: return undefined;
  }
}

export default function RegionalWatchExercise({ suspended, onClose, initialRegion = regions[0] }: {
  suspended: boolean;
  onClose: () => void;
  initialRegion?: HomeworldRegionIdV68;
}) {
  const [regionId, setRegion] = useState(initialRegion);
  const [marked, setMarked] = useState<readonly HomeworldRegionIdV68[]>([]);
  const helpId = useId();
  const comparison = useMemo(() => prepareWatchComparison(regionId), [regionId]);
  const index = regions.indexOf(regionId);
  function selectRegion(id: HomeworldRegionIdV68) {
    if (!suspended) setRegion(id);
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
    <div className={styles.tour}>
      <div className={styles.count} role="status" data-watch-count={marked.length}>
        <strong>{marked.length} / {regions.length}</strong>
        {marked.length === regions.length ? "Tous les postes comparés pour cette séance" : "Postes comparés pendant cette séance"}
      </div>
      <div className={styles.posts} role="radiogroup" aria-label="Postes des clans" aria-describedby={helpId}
        onKeyDown={event => {
          if (suspended || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.nativeEvent.isComposing) return;
          const next = watchPostForKey(regionId, event.key);
          if (!next) return;
          event.preventDefault();
          selectRegion(next);
          event.currentTarget.querySelector<HTMLButtonElement>('[data-watch-post="' + next + '"]')?.focus();
        }}>
        {regions.map((id, position) => {
          const checked = marked.includes(id);
          return <button key={id} type="button" role="radio" data-watch-post={id}
            aria-label={`Poste ${position + 1} · ${HOMEWORLD_REGIONS_V68[id].clan} · ${checked ? "comparé" : "à comparer"}`}
            aria-checked={id === regionId} tabIndex={id === regionId ? 0 : -1} disabled={suspended}
            data-watch-marked={checked} onClick={() => selectRegion(id)}>
            <span aria-hidden="true">{position + 1}{checked && <b>✓</b>}</span>
          </button>;
        })}
      </div>
      <p id={helpId}>Sur les numéros, utilise les flèches pour changer de clan, Début et Fin pour aller aux extrémités. Chaque coche indique une comparaison que tu as marquée.</p>
    </div>
    {comparison ? <WatchPair key={regionId} comparison={comparison} suspended={suspended} marked={marked.includes(regionId)}
      onMark={() => setMarked(previous => previous.includes(regionId)
        ? previous.filter(id => id !== regionId) : [...previous, regionId])} />
      : <p role="alert">Ce poste ne peut pas être reconstitué. Choisis un autre clan.</p>}
    <p className={styles.note}>Essai sans sauvegarde avec relevés préparés. Quitter ou recommencer efface les coches. Le point doré situe la semelle estimée sur le dessin d’origine. Les deux tenues gardent la même hauteur de corps.</p>
  </section>;
}
