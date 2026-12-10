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
  type PlanetaryExpeditionActiveV1, type PlanetaryExpeditionRouteIdV1 } from './systems/planetaryExpeditionV1';
import { validateHuntCustomLevelV1 } from './systems/huntCustomLevelV1';
import { spacePersonalShipV159 } from './systems/spaceRoutesV159';
import type { GameSfxId } from './sound';
import type { MissionResult, SaveGame } from './types';
import styles from './PlanetaryExpeditionV1.module.css';

const HuntCanvas = lazy(() => import('./HuntCanvas'));

export function PlanetaryDestinationDossierV1({ body, save, approach, elapsedGameMs, suspended, onBegin }: {
  body: GalaxyBodyRegistryEntry; save: SaveGame; approach: PlanetaryExpeditionApproachV1;
  elapsedGameMs: number; suspended: boolean;
  onBegin(bodyId: string, routeId: PlanetaryExpeditionRouteIdV1, approach: PlanetaryExpeditionApproachV1): boolean;
}) {
  const definition = planetaryExpeditionDefinitionV1(body.id);
  const access = planetaryExpeditionAccessV1(save, body.id, approach, elapsedGameMs);
  const prior = save.planetaryExpeditionsV1?.bodies[body.id];
  const conditions = planetaryExpeditionConditionsV1(body.id, elapsedGameMs, prior,
    planetaryDepartureConditionsV1(body.id, elapsedGameMs));
  const [refused, setRefused] = useState(false);
  if (!definition) return null;
  return <section className={styles.dossier} data-planetary-dossier-v1={body.id}>
    <p className={styles.eyebrow}>Reconnaissance de surface</p>
    <h3>{definition.region.name}</h3>
    <p>{definition.ecology}</p>
    <p>{conditions?.lightLabel} · {conditions?.windLabel}</p>
    <p className={styles.warning}>{definition.danger}</p>
    <dl className={styles.stats}>
      <div><dt>Sorties rapportées</dt><dd>{prior?.visits ?? 0}</dd></div>
      <div><dt>Sites observés</dt><dd>{prior?.discoveredSiteIds.length ?? 0} / {definition.sites.length}</dd></div>
      <div><dt>Voies reconnues</dt><dd>{prior?.completedRouteIds.length ?? 0} / 2</dd></div>
    </dl>
    <div className={styles.routes}>{definition.routes.map(route => <button key={route.id} type="button"
      data-planetary-route-v1={route.id} disabled={suspended || !access.allowed}
      onClick={() => setRefused(!onBegin(body.id, route.id, approach))}>
      <strong>{route.label}</strong><span>{route.description}</span>
      {prior?.completedRouteIds.includes(route.id) && <em>Relevé déjà rapporté</em>}
    </button>)}</div>
    <p role="status">{access.reason}</p>
    {refused && <p className={styles.warning} role="alert">Le départ n’a pas été confirmé. Vérifie le message de sauvegarde puis réessaie.</p>}
  </section>;
}

/** Local scene and report stay mounted until the campaign owner confirms them. */
export default function PlanetaryExpeditionV1({ save, active, suspended, onSound, onCheckpoint, onSuspend, onReport }: {
  save: SaveGame; active: PlanetaryExpeditionActiveV1; suspended: boolean;
  onSound?(sound: GameSfxId): void;
  onCheckpoint(runId: string, payload: HuntPersistencePayload): boolean;
  onSuspend(runId: string, payload?: HuntPersistencePayload): boolean;
  onReport(runId: string, result: MissionResult): boolean;
}) {
  const [departure] = useState(() => ({ active: structuredClone(active), save,
    prior: save.planetaryExpeditionsV1?.bodies[active.bodyId] }));
  const sortie = departure.active;
  const definition = useMemo(() => planetaryExpeditionDefinitionV1(sortie.bodyId), [sortie.bodyId]);
  const level = useMemo(() => buildPlanetaryExpeditionLevelV1(sortie.bodyId, sortie.routeId, departure.prior,
    sortie.elapsedGameMsAtDeparture, sortie.surfaceConditionsAtDeparture), [sortie, departure.prior]);
  const mission = useMemo(() => definition ? planetaryExpeditionMissionV1(sortie.bodyId, sortie.routeId,
    MISSION_BY_ID[definition.hostMissionId], departure.prior, sortie.elapsedGameMsAtDeparture,
    sortie.surfaceConditionsAtDeparture) : null, [definition, sortie, departure.prior]);
  const errors = useMemo(() => level ? validateHuntCustomLevelV1(level) : ['Site indisponible'], [level]);
  const [phase, setPhase] = useState<'briefing' | 'field' | 'report'>('briefing');
  const [result, setResult] = useState<MissionResult | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const resultRef = useRef<MissionResult | null>(null);
  const reporting = useRef(false);
  usePlanetarySceneActivityV1(phase === 'field' && !suspended && !failure);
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
  const identity = { runId: sortie.runId, bodyId: sortie.bodyId, routeId: sortie.routeId };
  const conditions = planetaryExpeditionConditionsV1(sortie.bodyId, sortie.elapsedGameMsAtDeparture,
    departure.prior, sortie.surfaceConditionsAtDeparture);
  return <section className={styles.shell} data-planetary-expedition-v1={phase} data-body={sortie.bodyId}
    data-run-id={sortie.runId} role="dialog" aria-modal="true" aria-label={`Reconnaissance de ${definition.name}`}>
    {phase === 'field' ? <div className={styles.field}>
      <Suspense fallback={<p role="status">Préparation de la descente…</p>}>
        <HuntCanvas key={sortie.runId} mission={mission} customLevel={level} planetarySceneV1={identity}
          encounterRun={sortie.sequence} insertionRunId={sortie.runId}
          insertionShipId={spacePersonalShipV159(frozen).shipId ?? undefined}
          loadout={frozen.loadout} inventory={frozen.inventory} appearance={frozen.appearance}
          heavyWearV146={frozen.customizationV146?.heavyWear}
          difficulty={frozen.settings.difficultyId} controlBindings={frozen.settings.controlBindings}
          huntAccessibility={frozen.settings.huntAccessibility} reducedGore={frozen.settings.reducedGore}
          screenShake={frozen.settings.screenShake} highContrastVision={frozen.settings.highContrastVision}
          externallyPaused={suspended || !!failure} resumeSnapshot={sortie.checkpoint?.snapshot}
          resumeRetryCheckpoint={null} onSound={onSound}
          onPersistHunt={payload => onCheckpoint(sortie.runId, payload)}
          onSuspendHunt={payload => onSuspend(sortie.runId, payload)}
          onResumeFailure={() => setFailure('Ce point de reprise ne peut pas être rétabli. Il reste conservé pour récupération ; aucun redémarrage ne le remplace.')}
          onFinish={settle} onAbort={report => settle({ ...report, outcome: 'abandoned' })} />
      </Suspense>
      {failure && <div className={styles.recovery} role="alert"><p>{failure}</p>
        <button type="button" onClick={() => onSuspend(sortie.runId)}>Conserver et revenir à la carte</button></div>}
    </div> : <div className={styles.plate}>
      <p className={styles.eyebrow}>{phase === 'report' ? 'Journal du retour' : 'Reconnaissance planétaire'}</p>
      <h2>{definition.name}</h2><h3>{definition.region.name}</h3>
      {phase === 'briefing' ? <>
        <p>{mission.briefing}</p>
        <p>{conditions?.lightLabel} · {conditions?.windLabel}</p>
        <p className={styles.warning}>{definition.danger}</p>
        <ol>{level.authoredScene!.objectives.map(objective => <li key={objective.id}>{objective.instruction}</li>)}
          <li>Embarquer à bord de la navette après avoir activé la balise de retour.</li></ol>
        {sortie.checkpoint && <p>Reprise conservée à {Math.floor(sortie.checkpoint.elapsed)} secondes : position, état physique et relevés seront rétablis.</p>}
        <div className={styles.actions}><button type="button" disabled={suspended} onClick={() => setPhase('field')}>
          {sortie.checkpoint ? 'Reprendre sur le terrain' : 'Commencer la descente'}</button>
          <button type="button" disabled={suspended} onClick={() => onSuspend(sortie.runId)}>Conserver et revenir à la carte</button></div>
      </> : <>
        <p>{result?.outcome === 'success' ? 'Extraction accomplie. Les observations sont prêtes à rejoindre le carnet.'
          : 'La sortie est terminée. Les observations faites sur place sont prêtes à rejoindre le carnet.'}</p>
        <ul>{level.authoredScene!.objectives.filter(objective => result?.completedObjectiveIds.includes(objective.id))
          .map(objective => <li key={objective.id}>{objective.label}</li>)}</ul>
        {failure && <p className={styles.warning} role="alert">{failure}</p>}
        <button type="button" disabled={suspended} onClick={report} data-planetary-report-v1>
          {failure ? 'Réessayer l’enregistrement du rapport' : 'Enregistrer et revenir au vaisseau'}</button>
      </>}
    </div>}
  </section>;
}
