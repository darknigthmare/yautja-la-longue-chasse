"use client";

import { Suspense, lazy, useMemo, useRef, useState } from 'react';
import type { GalaxyBodyRegistryEntry } from './galaxyRegistry';
import { MISSION_BY_ID } from './data';
import type { HuntPersistencePayload } from './HuntCanvas';
import { usePlanetarySceneActivityV1 } from './PlanetaryClockContextV1';
import { planetaryExpeditionAccessV1, planetaryDepartureConditionsV1,
  type PlanetaryExpeditionApproachV1 } from './systems/planetaryCampaignV1';
import { buildPlanetaryExpeditionLevelV1, planetaryExpeditionDefinitionV1,
  planetaryExpeditionMissionV1, planetaryExpeditionConditionsV1,
  type PlanetaryExpeditionRouteIdV1 } from './systems/planetaryExpeditionV1';
import { buildPlanetaryExpeditionLevelV2, normalizePlanetaryExpeditionsV2, planetaryExpeditionMissionV2,
  planetaryLogisticsV2, planetaryRegionAvailableV2, planetaryRegionProgressV2,
  type PlanetaryDepartureCommandV2 } from './systems/planetaryExpeditionV2';
import { isPlanetaryExpeditionActiveV2, isPlanetaryExpeditionActiveV3, isPlanetaryExpeditionActiveV4,
  type PlanetaryActiveSceneV2 } from './systems/planetaryJournalV2';
import { buildPlanetaryExpeditionLevelV3, normalizePlanetaryExpeditionsV3, planetaryExpeditionMissionV3,
  planetaryLogisticsV3, planetaryRegionProgressV3, checkpointPlanetaryExpeditionV3 } from './systems/planetaryExpeditionV3';
import { buildPlanetaryExpeditionLevelV4, normalizePlanetaryExpeditionsV4, planetaryExpeditionMissionV4,
  planetaryExpeditionIdentityV4, planetaryLogisticsV4, planetaryRegionProgressV4,
  checkpointPlanetaryExpeditionV4 } from './systems/planetaryExpeditionV4';
import { FIELD_SUPPLY_IDS_V3, restoreFieldSupplyV3, type FieldSupplyAmountsV3 } from './systems/fieldSupplyV3';
import { planetaryCampCargoAccessV1, planetaryCampReloadAccessV1, planetaryCampMedicalAccessV1,
  planetaryCampCommandChangesNativeV1, PLANETARY_CAMP_CARGO_LABELS_V1,
  type PlanetaryCampCargoCommandV1 } from './systems/planetaryCampCargoV1';
import PlanetaryCampCargoPanelV1 from './PlanetaryCampCargoPanelV1';
import { planetaryFaunaEncounterV3 } from './systems/planetaryFaunaV3';
import { planetaryFaunaEncountersV4 } from './systems/planetaryFaunaV4';
import { planetaryRegionV2, planetaryRegionsV2, type PlanetaryRegionV2 } from './systems/planetaryRegionsV2';
import { validateHuntCustomLevelV1 } from './systems/huntCustomLevelV1';
import { spacePersonalShipV159 } from './systems/spaceRoutesV159';
import type { GameSfxId } from './sound';
import type { MissionResult, SaveGame } from './types';
import { wornTrophyHuntV1 } from './systems/wornTrophyHuntV1';
import styles from './PlanetaryExpeditionV1.module.css';

const HuntCanvas = lazy(() => import('./HuntCanvas'));
export type PlanetaryDepartureOptionsV2 = Pick<PlanetaryDepartureCommandV2, 'regionId' | 'insertionSiteId' | 'allocateCampKit'> & {
  campCargo?: FieldSupplyAmountsV3;
};
const EMPTY_CARGO_V1: Readonly<FieldSupplyAmountsV3> = Object.freeze({ 'wolf-trace-syringe': 0, 'wolf-cleaner': 0 });
const interiorDanger = (region: Readonly<PlanetaryRegionV2> | null, surfaceWarning: string) => {
  if (region?.kind !== 'interior') return surfaceWarning;
  if (region.terrain === 'storm' || region.terrain === 'ice-shelf' || region.terrain === 'ruins' || region.terrain === 'dunes')
    return 'Débris instables dans le passage bas ; observe leur cycle ou utilise les banquettes.';
  if (region.terrain === 'karst' || region.terrain === 'tidal')
    return 'Montées d’eau dans le passage bas ; observe le cycle et rejoins les appuis hauts.';
  if (region.terrain === 'basalt' || region.terrain === 'industrial')
    return 'Vapeur intermittente dans la galerie ; attends l’accalmie ou emprunte les appuis hauts.';
  if (region.terrain === 'fungal') return 'Spores intermittentes dans la galerie basse ; les banquettes permettent le contournement.';
  return 'Boue et racines humides dans le passage bas ; les appuis hauts évitent le ralentissement.';
};

export function PlanetaryDestinationDossierV1({ body, save, approach, elapsedGameMs, suspended, onBegin }: {
  body: GalaxyBodyRegistryEntry; save: SaveGame; approach: PlanetaryExpeditionApproachV1;
  elapsedGameMs: number; suspended: boolean;
  onBegin(bodyId: string, routeId: PlanetaryExpeditionRouteIdV1, approach: PlanetaryExpeditionApproachV1,
    options: PlanetaryDepartureOptionsV2): boolean;
}) {
  const definition = planetaryExpeditionDefinitionV1(body.id);
  const access = planetaryExpeditionAccessV1(save, body.id, approach, elapsedGameMs);
  const journal = useMemo(() => save.planetaryExpeditionsV1?.version === 4
    ? normalizePlanetaryExpeditionsV4(save.planetaryExpeditionsV1, save.createdAt)
    : normalizePlanetaryExpeditionsV3(save.planetaryExpeditionsV1, save.createdAt) ??
    normalizePlanetaryExpeditionsV2(save.planetaryExpeditionsV1, save.createdAt),
    [save.planetaryExpeditionsV1, save.createdAt]);
  const regions = planetaryRegionsV2(body.id);
  const [selectedRegionId, setSelectedRegionId] = useState(`${body.id}-region-1`);
  const [insertionSiteId, setInsertionSiteId] = useState<'landing' | 'camp'>('landing');
  const [allocateCampKit, setAllocateCampKit] = useState(false);
  const [campCargo, setCampCargo] = useState<FieldSupplyAmountsV3>(() => ({ ...EMPTY_CARGO_V1 }));
  const supplies = save.fieldSupplyV3 ? restoreFieldSupplyV3(save.fieldSupplyV3, save.createdAt) : null;
  const selected = regions.find(region => region.id === selectedRegionId) ?? regions[0];
  const priorBody = journal?.bodies[body.id];
  const prior = selected ? planetaryRegionProgressV2(priorBody, selected.id) : null;
  const fauna = selected && journal?.version === 3
    ? planetaryRegionProgressV3(journal.bodies[body.id], selected.id).fauna : null;
  const knownFauna = fauna?.observed ? planetaryFaunaEncounterV3(body.id, selected.id) : null;
  const contacts = selected && journal?.version === 4
    ? planetaryRegionProgressV4(journal.bodies[body.id], selected.id).contacts : null;
  const knownContacts = contacts?.filter(contact => contact.observed || contact.healthRatio < 1) ?? [];
  const encounterDefinitions = selected && contacts ? planetaryFaunaEncountersV4(body.id, selected.id) ?? [] : [];
  const available = selected ? planetaryRegionAvailableV2(priorBody, selected.id) : false;
  const logistics = journal?.version === 4 ? planetaryLogisticsV4(journal, body.id)
    : journal?.version === 3 ? planetaryLogisticsV3(journal, body.id)
    : journal ? planetaryLogisticsV2(journal, body.id) : null;
  const conditions = planetaryExpeditionConditionsV1(body.id, elapsedGameMs, undefined,
    planetaryDepartureConditionsV1(body.id, elapsedGameMs));
  const [refused, setRefused] = useState(false);
  if (!definition || !selected || !prior) return null;
  const installationAllowed = !prior.campEstablished && (logistics?.available ?? 0) > 0;
  const chooseRegion = (regionId: string) => {
    setSelectedRegionId(regionId); setInsertionSiteId('landing'); setAllocateCampKit(false); setRefused(false);
  };
  // A return can record the route even if the hunter left without extracting.
  // Read only the normalized journal belonging to this campaign.
  const surveyed = regions.map(region => ({
    region, open: planetaryRegionAvailableV2(priorBody, region.id),
    progress: planetaryRegionProgressV2(priorBody, region.id),
  }));
  const mapped = surveyed.reduce((n, r) => n + r.progress.completedRouteIds.length, 0);
  const returned = surveyed.filter(r => r.progress.extractions > 0).length;
  const next = surveyed.find(r => r.open && !r.progress.extractions) ??
    surveyed.find(r => r.open && r.progress.completedRouteIds.length < 2);
  return <section className={styles.dossier} data-planetary-dossier-v1={body.id}>
    <p className={styles.eyebrow}>Régions et campements</p>
    <p data-planetary-survey-v2>Voies reconnues sur ce monde · {mapped} / {regions.length * 2}
      <br />Régions avec retour par navette · {returned} / {regions.length}</p>
    {next && next.region.id !== selected.id && <button type="button" disabled={suspended}
      data-planetary-resume-region-v2={next.region.id} onClick={() => chooseRegion(next.region.id)}>
      {next.progress.extractions ? 'Reprendre la voie manquante' : 'Poursuivre le relevé'} · {next.region.name}
    </button>}
    <div className={styles.regions} role="group" aria-label="Région à explorer">
      {surveyed.map(({ region, open, progress }) => {
        return <button key={region.id} type="button" data-planetary-region-v2={region.id}
          aria-pressed={selected.id === region.id} disabled={suspended}
          onClick={() => chooseRegion(region.id)}>
          <strong>{region.index}. {open ? region.name : 'Région non révélée'}</strong>
          {open && <span>{region.kind === 'interior' ? 'Intérieur avec retour par le porche' : 'Région de surface'}
            {' · '}{progress.completedRouteIds.length} / 2 voies</span>}
          <em>{!open ? 'Relevé précédent requis' : progress.extractions > 0 ? 'Relevé rapporté' :
            progress.visited ? 'Visite sans extraction' : 'Accès ouvert'}</em>
        </button>;
      })}
    </div>
    {!available ? <p className={styles.warning} role="status">Rapporte le relevé de la région {selected.index - 1} à la navette pour ouvrir cet accès.</p> : <>
    <h3>{selected.name}</h3>
    <p>{selected.description} {prior.visited ? selected.ecology : 'Aucune visite enregistrée par le clan.'}</p>
    {prior.visits > 0 && <p data-planetary-latest-v2>Dernière sortie · {prior.lastOutcome === 'success'
      ? 'retour par navette' : prior.lastOutcome === 'abandoned' ? 'repli sans extraction' : 'expédition échouée'}</p>}
    <p>{conditions?.lightLabel} · {selected.kind === 'interior' ? 'Galerie abritée des rafales ; arrivée à l’extérieur.' : conditions?.windLabel}</p>
    <p className={styles.warning}>{interiorDanger(selected, definition.danger)}</p>
    <dl className={styles.stats}>
      <div><dt>Retours de cette région</dt><dd>{prior.extractions}</dd></div>
      <div><dt>Voies reconnues</dt><dd>{prior.completedRouteIds.length} / 2</dd></div>
      <div><dt>Caches rapportées sur ce monde</dt><dd>{logistics?.earned ?? 0} / 3</dd></div>
      <div><dt>Kits disponibles</dt><dd data-planetary-kits-v2>{logistics?.available ?? 0}</dd></div>
    </dl>
    {contacts ? <div className={styles.logistics} data-planetary-fauna-v4>
      <h4>Rencontres de cette région</h4>
      {knownContacts.length ? <ul>{knownContacts.map(contact => <li key={contact.actorId} data-planetary-contact-v4={contact.actorId}>
        <strong>{contact.observed ? encounterDefinitions.find(entry => entry.actorId === contact.actorId)?.label ?? 'Contact identifié'
          : 'Contact non identifié'}</strong>
        <p>{contact.observed ? 'Observation inscrite au carnet.' : 'Aucune observation enregistrée.'}
          {' '}{contact.healthRatio === 0 ? 'Individu neutralisé ; il ne réapparaîtra pas lors du prochain retour.'
            : contact.healthRatio < 1 ? 'Individu blessé au dernier retour ; ses blessures sont conservées.'
              : 'Aucune blessure enregistrée au dernier retour.'}</p>
      </li>)}</ul> : <p>Aucun contact identifié ici. Le scan demande un contact actif, proche et visible.</p>}
      <p>Les animaux et les menaces rencontrés restent liés à ce lieu. Leur observation et leur combat sont facultatifs
        pour rapporter le relevé et quitter la région.</p>
    </div> : <div className={styles.logistics} data-planetary-fauna-v3>
      <h4>Observations de la faune</h4>
      <p>{knownFauna ? `${knownFauna.label} — observation vivante inscrite au carnet.`
        : 'Aucune espèce identifiée ici. Le scan demande un animal vivant, proche et visible.'}</p>
      {fauna && (fauna.observed || fauna.healthRatio === 0) && <p>
        {fauna.healthRatio === 0 ? 'Cet individu a été neutralisé ; il ne réapparaîtra pas lors du prochain retour.'
          : fauna.healthRatio < 1 ? 'Individu blessé au dernier retour ; ses blessures sont conservées.'
            : 'Aucune blessure enregistrée au dernier retour.'}
      </p>}
      <p>Observer ou affronter la faune reste facultatif pour rapporter le relevé et quitter la région.</p>
    </div>}
    <div className={styles.logistics}>
      <h4>{prior.campEstablished ? 'Camp établi' : 'Préparer un camp'}</h4>
      <p>{prior.campEstablished
        ? 'Ce camp permet une insertion près de l’abri et un repérage plus rapide lors des retours.'
        : 'Rapporte une cache à la navette pour obtenir un kit. Un kit réservé sera installé en maintenant la position dans l’abri.'}</p>
      {prior.campEstablished && <p data-planetary-camp-medical-stock-v1>
        Réserve médicale : {save.planetaryCampCargoV1?.camps[selected.id]?.medicomps ?? 0} charge(s) de Medicomp dans ce camp.
        Tu peux y laisser une charge de ton équipement ou en reprendre une lors de la visite.
      </p>}
      <fieldset disabled={suspended || !access.allowed || !available}>
        <legend>Point d’arrivée</legend>
        <label><input type="radio" name={`insertion-${body.id}`} value="landing" checked={insertionSiteId === 'landing'}
          onChange={() => setInsertionSiteId('landing')} /> Zone d’atterrissage</label>
        <label><input type="radio" name={`insertion-${body.id}`} value="camp" checked={insertionSiteId === 'camp'}
          disabled={!prior.campEstablished} onChange={() => setInsertionSiteId('camp')} /> Camp établi</label>
        <label className={styles.kit}><input type="checkbox" data-planetary-camp-kit-v2
          checked={allocateCampKit && installationAllowed} disabled={!installationAllowed}
          onChange={event => setAllocateCampKit(event.target.checked)} /> Réserver un kit pour ce camp</label>
      </fieldset>
      <p>{priorBody?.claimedCacheRegionIds.includes(selected.id)
        ? 'La cache de cette région a déjà été rapportée.' : 'Une cache peut être récupérée ici puis rapportée à la navette.'}</p>
    </div>
    <div className={styles.logistics} data-planetary-camp-loading-v1>
      <h4>Transport vers les camps</h4>
      <p>Emporte des doses scellées de ta mallette pour les déposer dans un camp établi.
        Un retour par la navette ramène les doses encore portées à la mallette du vaisseau.</p>
      <fieldset disabled={suspended || !access.allowed || !available || !!supplies?.activeSortie}>
        <legend>Chargement au départ</legend>
        {FIELD_SUPPLY_IDS_V3.map(gearId => {
          const owned = save.inventory.unlockedGearIds.includes(gearId) ? supplies?.supplies[gearId] ?? 0 : 0;
          const stored = save.planetaryCampCargoV1?.camps[selected.id]?.supplies[gearId] ?? 0;
          return <label key={gearId} className={styles.cargoLoad}>
            <span>{PLANETARY_CAMP_CARGO_LABELS_V1[gearId]}<small>{owned} à bord · {stored} dans ce camp</small></span>
            <input type="number" min={0} max={owned} step={1} value={campCargo[gearId]}
              aria-label={`${PLANETARY_CAMP_CARGO_LABELS_V1[gearId]} à transporter`} data-planetary-camp-load-v1={gearId}
              disabled={owned === 0} onChange={event => {
                const quantity = Math.min(owned, Math.max(0, Math.floor(Number(event.target.value) || 0)));
                setCampCargo(previous => ({ ...previous, [gearId]: quantity })); setRefused(false);
              }} />
          </label>;
        })}
      </fieldset>
      {!supplies && <p>Prépare tes doses à la mallette de la baie de reconnaissance avant de les transporter.</p>}
      <p className={styles.warning}>Lors d’un abandon hors navette ou d’une défaite, les doses portées sont perdues.
        Les doses déjà déposées dans un camp y restent.</p>
    </div>
    <div className={styles.routes}>{definition.routes.map(route => <button key={route.id} type="button"
      data-planetary-route-v1={route.id} disabled={suspended || !access.allowed || !available || !journal}
      onClick={() => setRefused(!onBegin(body.id, route.id, approach, { regionId: selected.id,
        insertionSiteId, allocateCampKit: allocateCampKit && installationAllowed,
        ...(FIELD_SUPPLY_IDS_V3.some(id => campCargo[id] > 0) ? { campCargo: { ...campCargo } } : {}) }))}>
      <strong>{route.id === 'low' ? selected.lowRoute : selected.highRoute}</strong><span>{route.description}</span>
      {prior.completedRouteIds.includes(route.id) && <em>Voie déjà reconnue</em>}
    </button>)}</div>
    <p role="status">{access.reason}</p>
    {refused && <p className={styles.warning} role="alert">Le départ n’a pas été confirmé. Vérifie le message de sauvegarde puis réessaie.</p>}
    </>}
  </section>;
}

/** Local scene and report stay mounted until the campaign owner confirms them. */
export default function PlanetaryExpeditionV1({ save, active, suspended, onSound, onCheckpoint, onSuspend, onReport, onCampTransfer }: {
  save: SaveGame; active: PlanetaryActiveSceneV2; suspended: boolean;
  onSound?(sound: GameSfxId): void;
  onCheckpoint(runId: string, payload: HuntPersistencePayload): boolean;
  onSuspend(runId: string, payload?: HuntPersistencePayload): boolean;
  onReport(runId: string, result: MissionResult): boolean;
  onCampTransfer?(command: PlanetaryCampCargoCommandV1): boolean;
}) {
  const [departure] = useState(() => ({ active: structuredClone(active), save,
    prior: save.planetaryExpeditionsV1?.version === 1 ? save.planetaryExpeditionsV1.bodies[active.bodyId] : undefined }));
  const sortie = departure.active;
  // Ordinary checkpoints must never reconstruct the running scene. A camp
  // native transfer is different: its confirmed receipt owns one new snapshot.
  // Adjust this component's state before rendering children so the frozen
  // departure stays intact while the paused host receives the exact new charge.
  const [nativeResume, setNativeResume] = useState(() => ({
    revision: save.planetaryCampCargoV1?.revision ?? 0,
    snapshot: sortie.checkpoint?.snapshot,
  }));
  const campOperation = save.planetaryCampCargoV1?.lastOperation;
  const liveSortie = save.planetaryExpeditionsV1?.active;
  if (campOperation?.kind === 'transfer' && planetaryCampCommandChangesNativeV1(campOperation.command)
    && campOperation.command.runId === sortie.runId && campOperation.revision > nativeResume.revision
    && liveSortie?.runId === sortie.runId && liveSortie.checkpoint) {
    setNativeResume({ revision: campOperation.revision, snapshot: liveSortie.checkpoint.snapshot });
  }
  const definition = useMemo(() => planetaryExpeditionDefinitionV1(sortie.bodyId), [sortie.bodyId]);
  const level = useMemo(() => isPlanetaryExpeditionActiveV4(sortie) ? buildPlanetaryExpeditionLevelV4(sortie)
    : isPlanetaryExpeditionActiveV3(sortie) ? buildPlanetaryExpeditionLevelV3(sortie)
    : isPlanetaryExpeditionActiveV2(sortie) ? buildPlanetaryExpeditionLevelV2(sortie)
    : buildPlanetaryExpeditionLevelV1(sortie.bodyId, sortie.routeId, departure.prior,
    sortie.elapsedGameMsAtDeparture, sortie.surfaceConditionsAtDeparture), [sortie, departure.prior]);
  const mission = useMemo(() => definition ? isPlanetaryExpeditionActiveV4(sortie)
    ? planetaryExpeditionMissionV4(sortie, MISSION_BY_ID[definition.hostMissionId]) : isPlanetaryExpeditionActiveV3(sortie)
    ? planetaryExpeditionMissionV3(sortie, MISSION_BY_ID[definition.hostMissionId]) : isPlanetaryExpeditionActiveV2(sortie)
    ? planetaryExpeditionMissionV2(sortie, MISSION_BY_ID[definition.hostMissionId]) : planetaryExpeditionMissionV1(sortie.bodyId, sortie.routeId,
    MISSION_BY_ID[definition.hostMissionId], departure.prior, sortie.elapsedGameMsAtDeparture,
    sortie.surfaceConditionsAtDeparture) : null, [definition, sortie, departure.prior]);
  const errors = useMemo(() => level ? validateHuntCustomLevelV1(level) : ['Site indisponible'], [level]);
  const [phase, setPhase] = useState<'briefing' | 'field' | 'report'>('briefing');
  const [result, setResult] = useState<MissionResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const [campOpen, setCampOpen] = useState(false);
  const resultRef = useRef<MissionResult | null>(null);
  const reporting = useRef(false);
  usePlanetarySceneActivityV1(phase === 'field' && !suspended && !failure && !campOpen);
  const settle = (report: MissionResult) => {
    if (resultRef.current) return;
    resultRef.current = report; setResult(report); setPhase('report'); setFailure(null);
  };
  const report = () => {
    if (!result || reporting.current || suspended) return;
    reporting.current = true;
    let confirmed = false;
    try { confirmed = onReport(sortie.runId, result) === true; }
    catch { confirmed = false; }
    finally {
      if (!confirmed) { reporting.current = false; setFailure('Le rapport attend son enregistrement. Réessaie pour conserver ces mêmes observations.'); }
    }
  };
  if (!level || !mission || !definition || errors.length) return <section className={styles.shell} role="dialog" aria-modal="true" aria-label="Reconnaissance indisponible">
    <div className={styles.plate}><h2>Le relevé du terrain ne peut pas être ouvert</h2>
      <p role="alert">La sortie reste conservée. Aucun nouveau départ n’a remplacé sa progression.</p>
      <button type="button" onClick={() => onSuspend(sortie.runId)}>Revenir à la carte</button></div>
  </section>;
  const frozen = departure.save;
  const regional = isPlanetaryExpeditionActiveV2(sortie);
  const region = regional ? planetaryRegionV2(sortie.bodyId, sortie.regionId) : null;
  const identity = { runId: sortie.runId, bodyId: sortie.bodyId, routeId: sortie.routeId,
    ...(regional ? { regionId: sortie.regionId } : {}) };
  const identityV3 = isPlanetaryExpeditionActiveV3(sortie) ? { version: 3 as const,
    runId: sortie.runId, bodyId: sortie.bodyId, regionId: sortie.regionId, routeId: sortie.routeId } : undefined;
  const identityV4 = isPlanetaryExpeditionActiveV4(sortie) ? planetaryExpeditionIdentityV4(sortie) : undefined;
  const observedContact = result?.planetaryEncounterReportV3?.actors[0];
  const reportedContacts = result?.planetaryEncounterReportV4?.actors.filter(contact => contact.active || contact.scanned || !contact.alive) ?? [];
  const encounterDefinitions = identityV4 ? planetaryFaunaEncountersV4(sortie.bodyId, identityV4.regionId) ?? [] : [];
  const conditions = planetaryExpeditionConditionsV1(sortie.bodyId, sortie.elapsedGameMsAtDeparture,
    departure.prior, sortie.surfaceConditionsAtDeparture);
  const campAccess = planetaryCampCargoAccessV1(save);
  const campReload = planetaryCampReloadAccessV1(save);
  const campMedical = planetaryCampMedicalAccessV1(save);
  const cargoActive = save.planetaryCampCargoV1?.active?.runId === sortie.runId;
  const carried = cargoActive ? save.planetaryCampCargoV1!.active!.carried : EMPTY_CARGO_V1;
  const stored = regional ? save.planetaryCampCargoV1?.camps[sortie.regionId]?.supplies ?? EMPTY_CARGO_V1 : EMPTY_CARGO_V1;
  const { depositLimits, withdrawLimits } = campAccess;
  const openCamp = (payload: HuntPersistencePayload): boolean => {
    if (!onCampTransfer || !cargoActive || suspended || failure || !(identityV3 || identityV4)) return false;
    const checked = (identityV4 ? checkpointPlanetaryExpeditionV4 : checkpointPlanetaryExpeditionV3)(
      save.planetaryExpeditionsV1, save.createdAt, sortie.runId, payload);
    if (!checked.accepted || !planetaryCampCargoAccessV1({ ...save, planetaryExpeditionsV1: checked.state }).allowed) return false;
    setCampOpen(true); return true;
  };
  return <section className={styles.shell} data-planetary-expedition-v1={phase} data-body={sortie.bodyId}
    data-run-id={sortie.runId} role="dialog" aria-modal="true" aria-label={`Reconnaissance de ${definition.name}`}>
    {phase === 'field' ? <div className={styles.field}>
      <Suspense fallback={<p role="status">Préparation de la descente…</p>}>
        <HuntCanvas key={sortie.runId} mission={mission} customLevel={level}
          planetarySceneV1={identityV3 || identityV4 ? undefined : identity} planetarySceneV3={identityV3} planetarySceneV4={identityV4}
          encounterRun={sortie.sequence} insertionRunId={sortie.runId}
          insertionShipId={spacePersonalShipV159(frozen).shipId ?? undefined}
          loadout={frozen.loadout} inventory={frozen.inventory} appearance={frozen.appearance}
          heavyWearV146={frozen.customizationV146?.heavyWear} wornTrophiesV1={wornTrophyHuntV1(frozen)}
          difficulty={frozen.settings.difficultyId} controlBindings={frozen.settings.controlBindings}
          huntAccessibility={frozen.settings.huntAccessibility} reducedGore={frozen.settings.reducedGore}
          screenShake={frozen.settings.screenShake} highContrastVision={frozen.settings.highContrastVision}
          externallyPaused={suspended || !!failure || campOpen} resumeSnapshot={nativeResume.snapshot}
          resumeRetryCheckpoint={null} onSound={onSound}
          onPersistHunt={payload => onCheckpoint(sortie.runId, payload)}
          onSuspendHunt={payload => onSuspend(sortie.runId, payload)}
          planetaryCampCargoV1={cargoActive && onCampTransfer ? { allowed: campAccess.allowed, open: campOpen,
            reason: campAccess.reason, onOpen: openCamp } : undefined}
          onResumeFailure={() => setFailure('Ce point de reprise ne peut pas être rétabli. Il reste conservé pour récupération ; aucun redémarrage ne le remplace.')}
          onFinish={settle} onAbort={report => settle({ ...report, outcome: 'abandoned' })} />
      </Suspense>
      {campOpen && cargoActive && onCampTransfer && <PlanetaryCampCargoPanelV1 regionName={region?.name ?? definition.name}
        runId={sortie.runId} revision={save.planetaryCampCargoV1!.revision} carried={carried} stored={stored}
        depositLimits={depositLimits} withdrawLimits={withdrawLimits} reload={campReload} medical={campMedical}
        suspended={suspended || !!failure}
        onTransfer={onCampTransfer} onClose={() => setCampOpen(false)} />}
      {failure && <div className={styles.recovery} role="alert"><p>{failure}</p>
        <button type="button" onClick={() => onSuspend(sortie.runId)}>Conserver et revenir à la carte</button></div>}
    </div> : <div className={styles.plate}>
      <p className={styles.eyebrow}>{phase === 'report' ? 'Journal du retour' : 'Reconnaissance planétaire'}</p>
      <h2>{definition.name}</h2><h3>{region?.name ?? definition.region.name}</h3>
      {phase === 'briefing' ? <>
        <p>{mission.briefing}</p>
        <p>{conditions?.lightLabel} · {region?.kind === 'interior' ? 'Galerie abritée des rafales ; retour par le même porche.' : conditions?.windLabel}</p>
        <p className={styles.warning}>{interiorDanger(region, definition.danger)}</p>
        {identityV3 && <p>La faune se déplace et peut réagir à ta présence. Observe un animal vivant à portée et sans obstacle
          pour l’identifier ; cette observation est facultative. Les blessures et les neutralisations restent enregistrées après le retour.</p>}
        {identityV4 && <p>Les animaux et les menaces de cette région peuvent réagir à ta présence. Observe un contact actif
          à portée et sans obstacle pour l’identifier ; cette observation est facultative. Chaque individu conserve ses blessures
          et sa neutralisation après le retour, quelle que soit la voie empruntée.</p>}
        {regional && <p>{sortie.insertionSiteId === 'camp' ? 'Insertion près du camp établi.' : 'Insertion dans la zone d’atterrissage.'}
          {' '}{sortie.allocatedCampKit ? 'Un kit est réservé : l’installation prend huit secondes dans l’abri.'
            : sortie.campEstablishedAtDeparture ? 'L’abri du camp est déjà préparé.' : 'Aucun kit réservé pour cette sortie.'}</p>}
        {cargoActive && <p data-planetary-camp-manifest-v1>Chargement scellé : {carried['wolf-trace-syringe']} prélèvement(s) de traçage
          et {carried['wolf-cleaner']} dose(s) de dissolvant. Rejoins l’abri d’un camp établi puis ouvre son dépôt depuis la pause.
          Les doses portées seront perdues en cas d’abandon hors navette ou de défaite ; celles déposées resteront au camp.</p>}
        <ol>{level.authoredScene!.objectives.map(objective => <li key={objective.id}>{objective.instruction}</li>)}
          <li>Embarquer à bord de la navette après avoir activé la balise de retour.</li></ol>
        {sortie.checkpoint && <p>Reprise conservée à {Math.floor(sortie.checkpoint.elapsed)} secondes : position, état physique et relevés seront rétablis.</p>}
        <div className={styles.actions}><button type="button" disabled={suspended} onClick={() => setPhase('field')}>
          {sortie.checkpoint ? 'Reprendre sur le terrain' : 'Commencer la descente'}</button>
          <button type="button" disabled={suspended} onClick={() => onSuspend(sortie.runId)}>Conserver et revenir à la carte</button></div>
      </> : <>
        <p>{result?.outcome === 'success' ? 'Extraction accomplie. Les observations sont prêtes à rejoindre le carnet.'
          : 'La sortie est terminée. Les observations faites sur place sont prêtes à rejoindre le carnet.'}</p>
        {regional && <p>{result?.outcome === 'success' && sortie.cacheAvailableAtDeparture
          ? 'La cache rapportée sera créditée une seule fois avec ce rapport.'
          : 'Les camps installés restent sur place. Toute réservation inutilisée est libérée ; aucune nouvelle cache n’est créditée sans extraction.'}</p>}
        <ul>{level.authoredScene!.objectives.filter(objective => result?.completedObjectiveIds.includes(objective.id))
          .map(objective => <li key={objective.id}>{objective.label}</li>)}</ul>
        {observedContact && <section data-planetary-fauna-report-v3>
          <h4>Rencontre sur le terrain</h4>
          <p>{observedContact.scanned
            ? `${planetaryFaunaEncounterV3(sortie.bodyId, identityV3!.regionId)?.label ?? 'Animal'} : observation conservée.`
            : 'Aucune observation vivante enregistrée pour cet individu.'}</p>
          <p>{!observedContact.alive ? 'Individu neutralisé. Cette perte restera enregistrée.'
            : observedContact.health < observedContact.maxHealth ? 'Individu encore vivant ; ses blessures seront conservées.'
              : 'Aucune blessure infligée à cet individu.'}</p>
        </section>}
        {identityV4 && <section data-planetary-fauna-report-v4>
          <h4>Rencontres sur le terrain</h4>
          {reportedContacts.length ? <ul>{reportedContacts.map(contact => <li key={contact.actorId} data-planetary-contact-report-v4={contact.actorId}>
            <strong>{contact.scanned ? encounterDefinitions.find(entry => entry.actorId === contact.actorId)?.label ?? 'Contact identifié'
              : 'Contact non identifié'}</strong>
            <p>{contact.scanned ? 'Observation conservée.' : 'Aucune observation enregistrée pour cet individu.'}
              {' '}{!contact.alive ? 'Individu neutralisé. Cette perte restera enregistrée.'
                : contact.health < contact.maxHealth ? 'Individu encore actif ; ses blessures seront conservées.'
                  : 'Aucune blessure infligée à cet individu.'}</p>
          </li>)}</ul> : <p>Aucun contact actif relevé pendant cette sortie.</p>}
        </section>}
        {failure && <p className={styles.warning} role="alert">{failure}</p>}
        <button type="button" disabled={suspended} onClick={report} data-planetary-report-v1>
          {failure ? 'Réessayer l’enregistrement du rapport' : 'Enregistrer et revenir au vaisseau'}</button>
      </>}
    </div>}
  </section>;
}
