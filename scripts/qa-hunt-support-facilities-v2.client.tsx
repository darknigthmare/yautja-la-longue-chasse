/** Browser fixture for the actual ClanShipHub, spatial controller and facility
 * engine. Its isolated localStorage adapter is not the production GameClient. */
import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ClanShipHub from '../app/game/ClanShipHub';
import { defaultSave } from '../app/game/save';
import { actClanShipDocking, createClanShipDockingState, type ClanShipDockingState } from '../app/game/systems/clanShipDocking';
import { CLAN_SHIP_INTERIOR_ROOMS, observeClanShipSupportFacilityV2, type ClanShipSupportFacilityObservationV2 } from '../app/game/systems/clanShipInterior';
import { applyHuntSupportFacilityV2, cloneHuntSupportFacilitiesV2, createHuntSupportFacilitiesV2, stepHuntSupportFacilityV2,
  type HuntSupportFacilitiesV2, type HuntSupportFacilityCommandV2 } from '../app/game/systems/huntSupportFacilitiesV2';
import type { HuntScoutKindV1 } from '../app/game/systems/huntScoutV1';
import { initializeFieldSupplyV3, applyFieldSupplyRestockV3, type FieldSupplyV3, type FieldSupplyRestockCommandV3 } from '../app/game/systems/fieldSupplyV3';

const owner = '2026-12-08T12:00:00.000Z';
const storageKey = 'yautja-qa-support-facilities-v2';
const unlockedKinds: HuntScoutKindV1[] = ['falconer-drone', 'witch-scout-drone-phg', 'clan-wing-scout-original'];
const fixtureSave = defaultSave(owner);
fixtureSave.profile.hunterName = 'Revue des installations';
const fieldAccess = { ownerCreatedAt: owner, unlockedGearIds: ['wolf-trace-syringe', 'wolf-cleaner'],
  capacities: { 'wolf-trace-syringe': 3, 'wolf-cleaner': 2 } };
type Fixture = { state: HuntSupportFacilitiesV2; fieldSupplies: FieldSupplyV3; clanMarks: number; docking: ClanShipDockingState; writes: number };
function context(observation: ClanShipSupportFacilityObservationV2, paused = false) { return { ...observation, paused, unlockedKinds }; }
function initialFixture(): Fixture {
  const stored = localStorage.getItem(storageKey);
  if (stored) return JSON.parse(stored) as Fixture;
  let state = createHuntSupportFacilitiesV2(owner), clanMarks = 200;
  for (const kind of unlockedKinds) {
    const roomId = kind === 'clan-wing-scout-original' ? 'voliere' : 'reconnaissance';
    const at = observeClanShipSupportFacilityV2(roomId, CLAN_SHIP_INTERIOR_ROOMS[roomId].servicePoint, owner, true)!;
    const result = applyHuntSupportFacilityV2(state, { type: 'obtain', kind, expectedRevision: state.revision }, context(at), clanMarks);
    if (!result.ok) throw new Error(result.message);
    state = result.state; clanMarks = result.clanMarks;
  }
  state.animals['clan-wing-scout-original']!.health = 22;
  state.animals['clan-wing-scout-original']!.endurance = 0.6;
  state.machines['falconer-drone']!.health = 20;
  state.machines['falconer-drone']!.resource = 0.2;
  state.machines['witch-scout-drone-phg']!.charges = 1;
  const docking = { ...createClanShipDockingState(owner, 'classic-predator-spaceship'), status: 'aboard' as const };
  const fieldSupplies = initializeFieldSupplyV3(undefined, fieldAccess).state!;
  fieldSupplies.supplies = { 'wolf-trace-syringe': 1, 'wolf-cleaner': 0 };
  const fixture = { state, fieldSupplies, clanMarks, docking, writes: 0 };
  localStorage.setItem(storageKey, JSON.stringify(fixture)); return fixture;
}
function Review() {
  const [fixture, setFixture] = useState(initialFixture);
  const current = useRef(fixture), draft = useRef(fixture.state), unflushedSeconds = useRef(0);
  const [paused, setPaused] = useState(false), pauseRef = useRef(false);
  const [failing, setFailing] = useState(false), failureRef = useRef(false);
  const [blocked, setBlocked] = useState(false), blockedRef = useRef(false);
  const [feedback, setFeedback] = useState('Fixture enregistrée dans un registre de test isolé.');
  const save = { ...fixtureSave, profile: { ...fixtureSave.profile, clanMarks: fixture.clanMarks }, clanShipDocking: fixture.docking };
  const commit = (next: Fixture) => {
    if (failureRef.current) { blockedRef.current = true; setBlocked(true); setFeedback('Écriture de fixture refusée : état confirmé conservé.'); return false; }
    const persisted = { ...next, writes: current.current.writes + 1 };
    localStorage.setItem(storageKey, JSON.stringify(persisted));
    current.current = persisted; draft.current = persisted.state; unflushedSeconds.current = 0;
    blockedRef.current = false; setBlocked(false); setFixture(persisted); return true;
  };
  const flush = () => draft.current === current.current.state || commit({ ...current.current, state: draft.current });
  const act = (command: HuntSupportFacilityCommandV2, at: ClanShipSupportFacilityObservationV2) => {
    if (pauseRef.current || at.roomId !== current.current.docking.roomId) return { ok: false, message: 'Scène inactive.' };
    if (!flush()) return { ok: false, message: 'Écriture de fixture refusée.' };
    const result = applyHuntSupportFacilityV2(current.current.state, command, context(at), current.current.clanMarks);
    if (!result.ok) return result;
    const ok = commit({ ...current.current, state: result.state, clanMarks: result.clanMarks });
    return { ok, message: ok ? result.message : 'Écriture refusée : ressources inchangées.' };
  };
  const advance = (seconds: number, at: ClanShipSupportFacilityObservationV2) => {
    if (blockedRef.current || at.roomId !== current.current.docking.roomId) return;
    const next = stepHuntSupportFacilityV2(draft.current, seconds, context(at, pauseRef.current));
    if (next === draft.current) return;
    draft.current = next; unflushedSeconds.current += seconds;
    if (unflushedSeconds.current >= 1 || !next.operation) {
      commit({ ...current.current, state: next });
    }
  };
  const restock = (command: FieldSupplyRestockCommandV3, at: ClanShipSupportFacilityObservationV2) => {
    if (blockedRef.current || pauseRef.current || at.roomId !== current.current.docking.roomId) return { ok: false, message: 'Scène inactive.' };
    if (!flush()) return { ok: false, message: 'Écriture de fixture refusée.' };
    const result = applyFieldSupplyRestockV3(current.current.fieldSupplies, command,
      { ...at, ...fieldAccess, paused: pauseRef.current, huntActive: false }, current.current.clanMarks);
    if (!result.ok) return result;
    const ok = commit({ ...current.current, fieldSupplies: result.state, clanMarks: result.clanMarks });
    return { ok, message: ok ? result.message : 'Écriture refusée : stock et marques inchangés.' };
  };
  useEffect(() => {
    Object.assign(window, { HuntSupportFacilitiesReviewV2: { snapshot: () => ({ ...structuredClone(current.current),
      draft: cloneHuntSupportFacilitiesV2(draft.current), paused: pauseRef.current, failing: failureRef.current,
      hasFocus: document.hasFocus(), blocked: blockedRef.current }) } });
  }, []);
  return <main><header className="qa-heading"><div><small>REVUE NAVIGATEUR · FIXTURE ISOLÉE</small>
    <h1>Volière et baie de reconnaissance</h1><p>Vrais composants, déplacements et services. La sauvegarde ci-dessous appartient au harnais de revue.</p></div>
    <div><button data-qa-pause onClick={() => { flush(); pauseRef.current = !pauseRef.current; setPaused(pauseRef.current); }}>
      {paused ? 'Reprendre' : 'Mettre en pause'}</button>
      <button data-qa-write-failure aria-pressed={failing} onClick={() => { failureRef.current = !failureRef.current; setFailing(failureRef.current); }}>
        {failing ? 'Rétablir les écritures' : 'Simuler une écriture refusée'}</button></div><p role="status">{feedback}</p></header>
    <ClanShipHub state={fixture.docking} save={save} selectedShipId="classic-predator-spaceship" suspended={paused} temporarySession
      onAction={action => { if (!flush()) return false;
        const result = actClanShipDocking(current.current.docking, action, { ownerCreatedAt: owner, personalShipId: 'classic-predator-spaceship' });
        return result.accepted && commit({ ...current.current, docking: result.state }); }}
      onService={service => setFeedback(`Service historique : ${service}`)} onExit={() => setFeedback('Sortie de la fixture.')}
      onOpenSettings={() => { flush(); pauseRef.current = true; setPaused(true); }}
      supportFacilities={{ state: fixture.state, clanMarks: fixture.clanMarks, unlockedKinds, onAction: act,
        onAdvance: advance, onCheckpoint: flush, checkpointFailed: blocked, onRetry: flush,
        fieldSupplies: { state: fixture.fieldSupplies, clanMarks: fixture.clanMarks, capacities: fieldAccess.capacities,
          unlockedGearIds: fieldAccess.unlockedGearIds, equippedGearIds: fieldAccess.unlockedGearIds, onRestock: restock, blocked } }} />
  </main>;
}
createRoot(document.getElementById('review')!).render(<Review />);
