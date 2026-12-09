/** Native component QA only. The Homeworld, hunt, arsenal and garage are real;
 * the owner below is a synthetic campaign, not the full GameClient controller. */
import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HomeworldHub from '../../app/game/HomeworldHub';
import BadlandsNativeHuntV1 from '../../app/game/BadlandsNativeHuntV1';
import MobilityGarage from '../../app/game/MobilityGarage';
import { defaultSave, writeSaveWithStatus } from '../../app/game/save';
import type { SaveGame } from '../../app/game/types';
import { atBadlandsDesertThresholdV1, badlandsBaseDepartureRefusalV1, badlandsEquipmentEraV1 } from '../../app/game/systems/badlandsBaseIntegrationV1';
import { badlandsNativeReportSavePatchV1 } from '../../app/game/systems/badlandsNativeProgressV1';
import { HOMEWORLD_POINTS_V77, homeworldWalkableV77 } from '../../app/game/systems/homeworldWorldV77';
import { createSpaceRoutesV159, SPACE_ROUTES_V159 } from '../../app/game/systems/spaceRoutesV159';
import { createMobilityLedger, actMobility, type MobilityCommand } from '../../app/game/systems/mobility/ledger';
import { equipProducedArsenal } from '../../app/game/producedArsenal';

const OWNER = '2026-12-09T08:00:00.000Z';
const query = new URLSearchParams(location.search);
const initialScreen = query.get('mode') === 'skiff' ? 'mobility' : query.get('mode') === 'hunt' ? 'hunt' : 'homeworld';
function initial() {
  let save = defaultSave(OWNER);
  save.profile = { ...save.profile, rankId: 'blooded', acquiredRankIdV166: 'blooded', honor: 300, clanMarks: 1000 };
  save.settings = { ...save.settings, masterVolume: 0, screenShake: false };
  const point = HOMEWORLD_POINTS_V77.find(item => item.regionId === 'glass-desert')!;
  const positions = [[0, 0], [-60, 0], [60, 0], [0, -60], [0, 60]];
  const offset = positions.find(([x, y]) => homeworldWalkableV77(point.levelId, { x: point.x + x, y: point.y + y }))!;
  if (!offset) throw new Error('No walkable desert threshold');
  save.homeworld.locationV77 = { version: 1, layoutRevision: 1, ownerCreatedAt: OWNER,
    levelId: point.levelId, exterior: { x: point.x + offset[0], y: point.y + offset[1] }, interiorId: null, local: null };
  if (query.get('future') === '1' || initialScreen === 'mobility') {
    const r = SPACE_ROUTES_V159[0];
    save.spaceRoutesV159 = { ...createSpaceRoutesV159(OWNER), tripSequence: 220,
      location: { kind: 'system', systemId: r.systems[1] }, currentSystemId: r.systems[1],
      arrivals: [{ tripId: 'voyage-v159-220', routeId: r.id, fromSystemId: r.systems[0], toSystemId: r.systems[1], legs: r.legs }] };
  }
  if (initialScreen === 'mobility') {
    save.mobilityV1 = { ...createMobilityLedger(OWNER), circulationPermit: true };
    const bought = actMobility(save, { type: 'buy', modelId: 'clan_hoverbike', expectedCost: 420,
      ownerCreatedAt: OWNER, expectedRevision: 0 });
    if (!bought.accepted || !bought.state) throw new Error(bought.message);
    save = { ...save, mobilityV1: bought.state, profile: { ...save.profile, clanMarks: bought.clanMarks } };
  }
  const written = writeSaveWithStatus(save);
  if (!written.persisted) throw new Error(written.failure ?? 'QA save not written');
  return written.save;
}
function Host() {
  const [save, setSave] = useState(initial), current = useRef(save);
  const [screen, setScreen] = useState<'homeworld' | 'mobility' | 'hunt'>(initialScreen);
  const [notice, setNotice] = useState(''), [writes, setWrites] = useState(0);
  const persist = (next: SaveGame) => {
    const written = writeSaveWithStatus(next);
    if (!written.persisted) return false;
    current.current = written.save; setSave(written.save); setWrites(count => count + 1); return true;
  };
  const command = (order: MobilityCommand) => {
    const result = actMobility(current.current, order);
    if (!result.accepted || !result.state) return result;
    if (!persist({ ...current.current, mobilityV1: result.state,
      profile: { ...current.current.profile, clanMarks: result.clanMarks } })) {
      return { accepted: false, state: current.current.mobilityV1 ?? null, message: 'Écriture non confirmée' };
    }
    return { accepted: true, state: current.current.mobilityV1 ?? null, message: result.message };
  };
  return <><output data-qa-badlands-screen={screen} data-qa-writes={writes}
    data-qa-attempts={save.badlandsNativeV1?.attempts ?? 0} style={{ display: 'block', padding: 8 }}>
    Recette des composants natifs · {notice}
  </output>
  {screen === 'homeworld' && <HomeworldHub save={save} selectedShipId="classic-predator-spaceship"
    suspended={false} ephemeralSession onNotify={setNotice} onReturnShip={() => setNotice('Retour vaisseau')}
    onProgress={homeworld => persist({ ...current.current, homeworld })}
    onService={service => { if (service === 'mobility') setScreen('mobility'); }}
    onBadlandsCoastV1={() => {
      if (badlandsBaseDepartureRefusalV1(current.current) || !atBadlandsDesertThresholdV1(current.current)) return false;
      setScreen('hunt'); return true;
    }} />}
  {screen === 'hunt' && <BadlandsNativeHuntV1 save={save} returnLabel="au seuil du Désert de Verre"
    onExit={() => setScreen('homeworld')}
    onEquip={id => {
      if (!badlandsEquipmentEraV1(current.current).available) return false;
      const selected = equipProducedArsenal(current.current, id);
      return selected.ok && persist(selected.save);
    }}
    onReport={result => {
      const patch = badlandsNativeReportSavePatchV1(current.current, result);
      if (!patch || !persist({ ...current.current, ...patch })) return false;
      setScreen('homeworld'); return true;
    }} />}
  {screen === 'mobility' && <MobilityGarage save={save} onCommand={command} onClose={() => setScreen('homeworld')} />}
  </>;
}
createRoot(document.getElementById('root')!).render(<Host />);
