"use client";

/* Catalogued cutouts and controlled procedural source images stay unmodified. */
/* eslint-disable @next/next/no-img-element */

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import type { SaveGame } from "./types";
import { GEAR_BY_ID } from "./data";
import { useMenuGamepad } from "./useMenuGamepad";
import { normalizeHuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import type { ReserveCaptureBodyKindV2, ReserveCaptureProfileV2, ReserveCaptureSourceV2 } from "./systems/reserveCaptureCatalogueV2";
import type { reserveCaptureExpeditionReadoutV2 } from "./systems/reserveCaptureExpeditionV2";
import { filterReserveCaptureCatalogueV3, reserveCaptureAvailabilityV3, RESERVE_CAPTURE_AVAILABILITY_FILTERS_V3,
  type ReserveCaptureAvailabilityFilterV3 } from "./systems/reserveCaptureAvailabilityV3";
import { reserveArtNativeFrameStyleV1 } from "./reserveArtFrameV1";
import styles from "./ReserveCaptureExpeditionPanelV2.module.css";

type Readout = ReturnType<typeof reserveCaptureExpeditionReadoutV2>;
type Profile = Readout["profiles"][number];
export interface ReserveCaptureExpeditionPanelPropsV2 {
  save: SaveGame;
  readout: Readout;
  blocked?: boolean;
  pendingWrite?: boolean;
  message?: string;
  failure?: string;
  scene?: ReactNode;
  onLaunch(source: ReserveCaptureSourceV2, definitionId: string): void;
  onSettle(): void;
  onRetry(): void;
  onClose(): void;
}
const BODY_NAMES: Record<ReserveCaptureBodyKindV2, string> = { animal: "Faune", human: "Humains", yautja: "Yautja", alien: "Aliens conscients", synthetic: "Synthétiques", flora: "Flore" };
const SOURCE_NAMES: Record<ReserveCaptureSourceV2, string> = {
  "hunt-ecology-v8": "Écologies planétaires", "hunt-legacy-v7": "Rencontres de chasse", "hunt-base": "Pistes de campagne",
  "homeworld-life-v229": "Vie sauvage de Homeworld", "homeworld-hunt-v242": "Traques de Homeworld",
  "isles-fauna-v1": "Faune des îles", "isles-people-v1": "Rencontres des îles", "isles-verdant-v1": "Écosystème verdoyant",
  "isles-named-v1": "Figures des îles", "war-unit-v6": "Unités des fronts", "war-fauna-v239": "Faune des fronts",
  "legacy-reserve-v66": "Territoires de la Réserve", "legacy-reserve-generic-v2": "Pistes de la Réserve",
  "amengi-native-v1": "Rencontres Amengi",
};
const PAGE_SIZE = 18;
function ProfileArt({ profile }: { profile: ReserveCaptureProfileV2 }) {
  const crop = reserveArtNativeFrameStyleV1(profile.art, 230, 230);
  if (crop) return <span className={styles.cutout} role="img" aria-label={profile.name} data-reserve-native-frame={profile.art.nativeFrame!.rect.join(":")} style={crop} />;
  const columns = profile.art.columns ?? 1;
  return profile.art.kind === "sheet" ? <span className={styles.cutout} role="img" aria-label={profile.name} style={{ width: 230, height: 172.5,
    backgroundImage: `url("${profile.art.src}")`, backgroundSize: `${columns * 100}% 100%`, backgroundPosition: "0 0" }} />
    : <img src={profile.art.src} alt={profile.name} className={styles.image} draggable={false} />;
}

/** Selection prepares a physical sortie. No catalogue button delivers a captive
 * and the scene remains mounted while its exact writer attempt is unresolved. */
export default function ReserveCaptureExpeditionPanelV2({ save, readout, blocked = false, pendingWrite = false, message = "", failure = "",
  scene, onLaunch, onSettle, onRetry, onClose }: ReserveCaptureExpeditionPanelPropsV2) {
  const panel = useRef<HTMLElement>(null);
  const reasonId = useId();
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState<ReserveCaptureBodyKindV2 | "all">("all");
  const [sourceFilter, setSourceFilter] = useState<ReserveCaptureSourceV2 | "all">("all");
  const [availability, setAvailability] = useState<ReserveCaptureAvailabilityFilterV3>("all");
  const [page, setPage] = useState(0), [selectedId, setSelectedId] = useState<string | null>(null);
  const session = readout.session, active = !!session && session.status !== "settled";
  const sessionProfile = session ? readout.profiles.find(profile => profile.source === session.config.profileSource && profile.definitionId === session.config.profileDefinitionId) : undefined;
  const selection = useMemo(() => filterReserveCaptureCatalogueV3(readout.profiles, { query, family, source: sourceFilter, availability }),
    [readout.profiles, query, family, sourceFilter, availability]);
  const filtered = selection.profiles;
  const selected = (active ? sessionProfile : undefined) ?? filtered.find(profile => profile.reserveDefinitionId === selectedId)
    ?? filtered.find(profile => profile.reserveDefinitionId === sessionProfile?.reserveDefinitionId)
    ?? filtered.find(profile => reserveCaptureAvailabilityV3(profile).launchable) ?? filtered[0];
  const selectedAvailability = selected ? reserveCaptureAvailabilityV3(selected) : null;
  const intact = selected?.bodyKind === "synthetic" || selected?.bodyKind === "flora";
  const currentPage = Math.min(page, Math.max(0, Math.ceil(filtered.length / PAGE_SIZE) - 1));
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const inputLocked = blocked || pendingWrite || active;
  const buttons = normalizeHuntAccessibilityV112(save.settings.huntAccessibility).gamepadButtons;
  useMenuGamepad(panel, (!scene || pendingWrite) && !blocked, `reserve-capture:${session?.config.sourceRunId ?? "prepare"}:${session?.status ?? "prepare"}:${pendingWrite ? "writer" : "view"}`, () => { if (!active && !pendingWrite) onClose(); },
    { confirmButton: buttons.jump, backButton: buttons.interact });
  useEffect(() => {
    if (!pendingWrite || blocked) return;
    const request = requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>("[data-capture-expedition-retry]")?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(request);
  }, [pendingWrite, blocked]);
  const profileButton = (profile: Profile) => {
    const state = reserveCaptureAvailabilityV3(profile);
    return <button key={profile.reserveDefinitionId} type="button" className={styles.profile}
    aria-pressed={selected?.reserveDefinitionId === profile.reserveDefinitionId} disabled={inputLocked}
    data-capture-profile={profile.reserveDefinitionId} data-capture-profile-available={profile.available}
    data-capture-profile-status={state.status}
    onClick={() => setSelectedId(profile.reserveDefinitionId)}>
    <span>{BODY_NAMES[profile.bodyKind]} · {profile.origin}</span><strong>{profile.name}</strong><small>{profile.role}</small>
    <em>{state.label}</em><small className={styles.profileReason}>{state.reason}</small>
    {state.condition && <small className={styles.profileCondition}>{state.condition}</small>}
  </button>;
  };
  return <section ref={panel} className={styles.panel} aria-label="Expéditions de capture pour la Réserve" data-reserve-capture-expedition-v2
    data-capture-session-status={session?.status ?? "none"} data-capture-session-run={session?.config.sourceRunId ?? ""}
    data-capture-write-pending={pendingWrite}>
    <header className={styles.header}><div><p className={styles.eyebrow}>RÉSERVE · {intact ? "CAPTURE INTACTE" : "PRISE VIVANTE"}</p><h2>{session?.status === "active" ? "Expédition de capture" : session?.status === "terminal" ? "Retour de capture" : "Préparer une expédition"}</h2>
      <p>{active ? `${selected?.name ?? "Cible de l’expédition"} · ${session.config.origin}` : "Choisis une rencontre, prépare le filet et ramène la même prise au vaisseau."}</p></div>
      <button type="button" onClick={onClose} disabled={blocked || pendingWrite || active} data-capture-expedition-back>Retour à la Réserve</button>
    </header>
    {session?.status === "active" && <p className={styles.supplyNote}>Les nouveaux réglages de commandes, d’accessibilité et d’effets visuels prendront effet au prochain chargement de cette sortie.</p>}
    {(failure || message) && <div className={failure ? styles.failure : styles.notice} role={failure ? "alert" : "status"}>
      <p>{failure || message}</p>{pendingWrite && <button type="button" onClick={onRetry} disabled={blocked} data-capture-expedition-retry>Réessayer l’enregistrement</button>}
    </div>}
    {scene ? <div className={styles.scene} inert={pendingWrite || blocked || !!failure} data-reserve-capture-live-scene>{scene}</div> : session?.status === "terminal" ? <article className={styles.return}>
      <p className={styles.eyebrow}>{session.outcome === "captured" ? intact ? "UNITÉ EMBARQUÉE INTACTE" : "PRISE EMBARQUÉE VIVANTE" : session.outcome === "failed" ? "SORTIE INTERROMPUE" : "REPLI SANS PRISE"}</p>
      <h3>{selected?.name ?? "Retour d’expédition"}</h3>
      <p>{session.outcome === "captured" ? "Le filet, la prise et l’embarquement sont enregistrés. Consigne ce retour pour retrouver cet individu dans les prises en attente de stase."
        : "Le retour clôt cette expédition sans ajouter de captif à la Réserve."}</p>
      {session.returnReportV2 && <p>État au retour : {Math.round(session.returnReportV2.health)} / {session.returnReportV2.maxHealth} de santé,
        {" "}{Math.round(session.returnReportV2.energy)} / {session.returnReportV2.maxEnergy} d’énergie. {session.returnReportV2.gearSlots.map(slot => `${GEAR_BY_ID[slot.gearId].name} : ${slot.charges} / ${slot.maxCharges}`).join(" · ")}.</p>}
      <button type="button" disabled={blocked || pendingWrite} onClick={onSettle} data-capture-expedition-settle>
        {session.outcome === "captured" ? "Consigner la prise à bord" : "Confirmer le retour"}</button>
    </article> : session?.status === "active" ? <p className={styles.failure} role="alert">La scène de cette expédition n’est pas disponible. Son point de reprise reste conservé.</p> : <>
      {session?.status === "settled" && <p className={styles.notice} role="status">{session.outcome === "captured" ? "La prise est à bord. Reviens à la Réserve pour l’admettre en stase." : "Le retour précédent est consigné."}</p>}
      <div className={styles.rules}><span><b>1</b> cible par expédition</span><span>Filet possédé · paquetage de sortie</span><span>Retour physique au vaisseau</span></div>
      <p className={styles.supplyNote}>Les outils ordinaires retrouvent leur charge au départ d’une nouvelle sortie. Leur consommation est conservée lorsque tu reprends cette même expédition.</p>
      <p className={styles.supplyNote}>{readout.medical.modeLabel} · {readout.medical.movementPenaltyPercent ? `Mobilité réduite de ${readout.medical.movementPenaltyPercent} % par les blessures actuelles.` : "Mobilité normale au départ."}</p>
      {readout.issue && <p className={styles.failure} role="status">{readout.issue}</p>}
      <div className={styles.prepare}>
        <div className={styles.catalogue}>
          <div className={styles.filters}>
            <label>Rechercher une proie<input type="search" value={query} disabled={inputLocked} placeholder="Nom, origine, rôle ou motif" onChange={event => { setQuery(event.target.value); setPage(0); }} /></label>
            <label>Famille<select value={family} disabled={inputLocked} onChange={event => { setFamily(event.target.value as ReserveCaptureBodyKindV2 | "all"); setPage(0); }}><option value="all">Toutes les familles</option>{Object.entries(BODY_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
            <label>Provenance<select value={sourceFilter} disabled={inputLocked} onChange={event => { setSourceFilter(event.target.value as ReserveCaptureSourceV2 | "all"); setPage(0); }}><option value="all">Toutes les pistes</option>{Object.entries(SOURCE_NAMES).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
            <label className={styles.availabilityFilter}>État de la piste<select value={availability} disabled={inputLocked} data-capture-availability-filter
              onChange={event => { setAvailability(event.target.value as ReserveCaptureAvailabilityFilterV3); setPage(0); }}>
              <option value="all">Tous les états ({selection.total})</option>
              {RESERVE_CAPTURE_AVAILABILITY_FILTERS_V3.map(item => <option key={item.id} value={item.id}>{item.label} ({selection.counts[item.id]})</option>)}
            </select></label>
          </div>
          <div className={styles.catalogueHeading} role="status" aria-live="polite" aria-atomic="true" data-capture-filter-results>
            <strong>{filtered.length} profils</strong><span>{availability === "all" ? "Choisis une fiche pour préparer l’approche." : RESERVE_CAPTURE_AVAILABILITY_FILTERS_V3.find(item => item.id === availability)?.label}</span>
          </div>
          <p className={styles.catalogueNote}>Une approche disponible ouvre une sortie : la prise doit être capturée puis ramenée au vaisseau.</p>
          <div className={styles.grid}>{visible.map(profileButton)}</div>
          {!visible.length && <div className={styles.empty}><p>Aucun profil ne correspond à ces filtres.</p>
            <button type="button" disabled={inputLocked} onClick={() => { setQuery(""); setFamily("all"); setSourceFilter("all"); setAvailability("all"); setPage(0); }}>Effacer les filtres</button>
          </div>}
          <div className={styles.pagination}><button type="button" disabled={inputLocked || currentPage === 0} onClick={() => setPage(currentPage - 1)}>Précédents</button>
            <span>Page {currentPage + 1} / {Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))}</span>
            <button type="button" disabled={inputLocked || (currentPage + 1) * PAGE_SIZE >= filtered.length} onClick={() => setPage(currentPage + 1)}>Suivants</button></div>
        </div>
        {selected && <aside className={styles.selected} aria-label={`Préparation : ${selected.name}`} data-capture-selected={selected.reserveDefinitionId}>
          <div className={styles.portrait}><ProfileArt profile={selected} /></div><p className={styles.eyebrow}>{selected.origin}</p><h3>{selected.name}</h3><p className={styles.role}>{selected.role}</p>
          <p>{selected.description}</p><p className={styles.method}>{selected.captureLabel} · filet et sécurisation à portée.</p>
          {selectedAvailability && <div id={reasonId} className={selectedAvailability.launchable ? styles.condition : styles.failure}
            data-capture-selected-status={selectedAvailability.status}>
            <strong>{selectedAvailability.label}</strong><p>{selectedAvailability.reason}</p>
            {selectedAvailability.condition && <p className={styles.requiredCondition}>{selectedAvailability.condition}</p>}
          </div>}
          <p className={styles.protectionNote}>Les personnages uniques, les alliés et non-combattants, ainsi que les cibles liées à une quête bloquante ou à une mort imposée restent exclus de la capture.</p>
          <button type="button" disabled={inputLocked || !selectedAvailability?.launchable} aria-describedby={reasonId}
            onClick={() => { if (selectedAvailability?.launchable) onLaunch(selected.source, selected.definitionId); }} data-capture-expedition-launch>
            {intact ? "Partir neutraliser cette unité" : "Partir capturer cette proie"}</button>
          {selected.artGap && <small className={styles.artNote}>{selected.artGap}</small>}
        </aside>}
      </div>
    </>}
  </section>;
}
