/** Actual Amengi host, Homeworld threshold, HuntCanvas and campaign serializer.
 * This deliberately small owner is a browser fixture, not the full GameClient.
 * Memory prehistory is a seeded fixture; gameplay results come only from Canvas. */
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import AmengiCampaignV1 from '../../app/game/AmengiCampaignV1';
import HomeworldHub from '../../app/game/HomeworldHub';
import { defaultSave, loadSaveWithStatus, writeSaveWithStatus } from '../../app/game/save';
import { AMENGI_CAMPAIGN_MISSIONS_V1, amengiNextRunIdV1, beginAmengiMissionV1, recordAmengiMissionReportV1 } from '../../app/game/systems/amengiCampaignV1';
import { createAmengiNativeHuntV1 } from '../../app/game/systems/amengiNativeHuntV1';
import { atBadlandsDesertThresholdV1, badlandsBaseDepartureRefusalV1 } from '../../app/game/systems/badlandsBaseIntegrationV1';
import { HOMEWORLD_POINTS_V77, homeworldWalkableV77 } from '../../app/game/systems/homeworldWorldV77';
import type { SaveGame } from '../../app/game/types';

const query = new URLSearchParams(location.search);
const KEY = 'amengi-native-campaign-qa';
let failWrites = false;
const storage: Storage = {
  get length() { return localStorage.length; }, clear: () => localStorage.clear(),
  key: index => localStorage.key(index), getItem: key => localStorage.getItem(key),
  removeItem: key => localStorage.removeItem(key),
  setItem: (key, value) => {
    if (failWrites) throw new DOMException('Deliberate QA storage failure', 'QuotaExceededError');
    localStorage.setItem(key, value);
  },
};
function initial() {
  const saved = loadSaveWithStatus(storage, KEY);
  if (saved.loaded) return saved.save;
  const baseTime = Date.now() - 600000;
  const owner = new Date(baseTime).toISOString();
  let save = defaultSave(owner);
  save.profile = { ...save.profile, rankId: 'blooded', acquiredRankIdV166: 'blooded', honor: 300 };
  save.settings = { ...save.settings, difficultyId: 'young-blood', screenShake: false, masterVolume: 0 };
  const point = HOMEWORLD_POINTS_V77.find(item => item.regionId === 'glass-desert')!;
  const offset = [[0, 0], [-60, 0], [60, 0], [0, -60], [0, 60]].find(([x, y]) => homeworldWalkableV77(point.levelId, { x: point.x + x, y: point.y + y }))!;
  save.homeworld.locationV77 = { version: 1, layoutRevision: 1, ownerCreatedAt: owner,
    levelId: point.levelId, exterior: { x: point.x + offset[0], y: point.y + offset[1] }, interiorId: null, local: null };
  if (query.get('memory') === '1') {
    for (let i = 1; i <= 7; i++) {
      const key = `AME-P-M${String(i).padStart(2, '0')}` as const;
      const mission = AMENGI_CAMPAIGN_MISSIONS_V1.find(item => item.id === key)!;
      const runId = amengiNextRunIdV1(save.amengiCampaignV1, owner, key)!;
      const active = beginAmengiMissionV1(save.amengiCampaignV1, owner, key, runId, new Date(baseTime + i * 10000).toISOString());
      const progress = recordAmengiMissionReportV1(active, owner, runId, {
        missionId: 'desert-sandmaw', outcome: 'success', kills: 4, scans: 3, elapsedSeconds: 1,
        completedAt: new Date(baseTime + i * 10000 + 1000).toISOString(),
        completedObjectiveIds: mission.runtimeObjectives.map(objective => objective.id),
      });
      if (!progress) throw new Error('Memory prehistory fixture rejected');
      save = { ...save, amengiCampaignV1: progress };
    }
  }
  const written = writeSaveWithStatus(save, storage, KEY);
  if (!written.persisted) throw new Error(`Fixture save refused: ${written.failure}`);
  return written.save;
}
function Host() {
  const [save, setSave] = useState(initial), current = useRef(save);
  const [screen, setScreen] = useState<'homeworld' | 'journal' | 'returned'>(query.get('mode') === 'threshold' ? 'homeworld' : 'journal');
  const [writes, setWrites] = useState(0), [failing, setFailing] = useState(false);
  const persist = (next: SaveGame) => {
    const written = writeSaveWithStatus(next, storage, KEY);
    if (!written.persisted) return false;
    current.current = written.save; setSave(written.save); setWrites(value => value + 1); return true;
  };
  const progress = save.amengiCampaignV1;
  return <>
    <aside data-qa-amengi-screen={screen} data-qa-amengi-writes={writes}
      data-qa-amengi-active={progress?.activeRun?.runId ?? ''} data-qa-amengi-completed={progress?.completedMissionIds.length ?? 0}
      data-qa-amengi-attempts={Object.values(progress?.records ?? {}).reduce((sum, record) => sum + (record?.attempts ?? 0), 0)}
      style={{ position: 'relative', zIndex: 1, padding: 8, background: '#0a0f12', color: '#edf2e8', font: '12px system-ui' }}>
      Recette des composants réels · {screen} · {writes} écritures
      <button type="button" data-qa-storage-fail aria-pressed={failing} onClick={() => { failWrites = !failWrites; setFailing(failWrites); }}>Erreur de stockage : {failing ? 'active' : 'inactive'}</button>
    </aside>
    <script type="application/json" id="qa-amengi-levels">{JSON.stringify(Object.fromEntries(AMENGI_CAMPAIGN_MISSIONS_V1.map(mission => {
      const { level } = createAmengiNativeHuntV1(mission.id);
      return [mission.id, { world: level.world, authoredScene: level.authoredScene }];
    })))}</script>
    {screen === 'homeworld' && <HomeworldHub save={save} selectedShipId="classic-predator-spaceship"
      ephemeralSession suspended={false} onReturnShip={() => setScreen('returned')}
      onService={() => { throw new Error('Unexpected non-Amengi service in the threshold fixture'); }} onNotify={() => {}}
      onProgress={homeworld => persist({ ...current.current, homeworld })}
      onAmengiCampaignV1={() => {
        if (badlandsBaseDepartureRefusalV1(current.current) || !atBadlandsDesertThresholdV1(current.current)) return false;
        setScreen('journal'); return true;
      }} />}
    {screen === 'journal' && <AmengiCampaignV1 save={save} memoryOnly={query.get('memory') === '1'}
      returnLabel="au seuil du Désert de Verre" onExit={() => setScreen(query.get('mode') === 'threshold' ? 'homeworld' : 'returned')}
      onBegin={(missionKey, runId, startedAt) => {
        const progress = beginAmengiMissionV1(current.current.amengiCampaignV1, current.current.createdAt, missionKey, runId, startedAt,
          { origin: 'homeworld', hubLocation: 'homeworld', coastReturn: 'homeworld', stationReturn: 'homeworld' });
        return !!progress && persist({ ...current.current, amengiCampaignV1: progress });
      }} onReport={(runId, report) => {
        const progress = recordAmengiMissionReportV1(current.current.amengiCampaignV1, current.current.createdAt, runId, report);
        return !!progress && persist({ ...current.current, amengiCampaignV1: progress });
      }} />}
    {screen === 'returned' && <p data-qa-amengi-returned>Retour confirmé.</p>}
  </>;
}
createRoot(document.getElementById('root')!).render(<Host />);
