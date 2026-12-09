import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ClanShipHub from '../../../app/game/ClanShipHub';
import SpaceRescueRecoverySceneR1EH from '../../../app/game/SpaceRescueRecoverySceneR1EH';
import ShipInterior25D from '../../../app/game/ShipInterior25D';
import SpaceRoutesPanelV159 from '../../../app/game/SpaceRoutesPanelV159';
import { loadSaveWithStatus, writeSaveWithStatus } from '../../../app/game/save';
import { actSpaceRoutesV159, spacePersonalShipV159, type SpaceRoutesActionV159,
  type SpaceRoutesResultV159 } from '../../../app/game/systems/spaceRoutesV159';
import { actClanShipDocking, type ClanShipDockingAction } from '../../../app/game/systems/clanShipDocking';
import { spaceRescueCrewProofR1E } from '../../../app/game/systems/spaceRescueCrewProofR1E';
import { spaceRescuePlayerPresenceR1EE } from '../../../app/game/systems/spaceRescuePresenceR1EE';
import { currentSpaceRescueRecoveryR1EH, spaceRescueRecoveryCampaignR1EH,
  spaceRescueRecoveryOwnsSceneR1EH } from '../../../app/game/systems/spaceRescueRecoveryPresenceR1EH';
import { spaceRescueContactBlockedV1 } from '../../../app/game/systems/spaceTravelBoardingV1';
import type { SaveGame } from '../../../app/game/types';

const STORAGE_KEY = 'qa-space-rescue-recovery-r1eh';
type Fixtures = Record<string, SaveGame>;
const arrivalContext = (save: SaveGame) => save.clanShipDocking?.status === 'aboard' && save.clanShipDocking.arrival ? {
  missionId: save.clanShipDocking.arrival.missionId,
  craftInstanceId: save.clanShipDocking.arrival.craftInstanceId,
  roomId: save.clanShipDocking.roomId,
} : null;

/** Real components and the production writer. Only fixture installation and
 * injected Storage faults belong to this isolated owner, never to the game. */
function Fixture({ fixtures }: { fixtures: Fixtures }) {
  const fault = useRef<'none' | 'throw' | 'drop'>('none');
  const [storage] = useState<Storage>(() => ({
    get length() { return localStorage.length; },
    key: index => localStorage.key(index), getItem: key => localStorage.getItem(key),
    setItem: (key, value) => {
      if (key === STORAGE_KEY && fault.current === 'throw') throw new DOMException('Injected quota', 'QuotaExceededError');
      if (key === STORAGE_KEY && fault.current === 'drop') return;
      localStorage.setItem(key, value);
    },
    removeItem: key => localStorage.removeItem(key), clear: () => localStorage.clear(),
  }));
  const [save, setSave] = useState<SaveGame>(() => {
    if (storage.getItem(STORAGE_KEY) === null) {
      const written = writeSaveWithStatus(fixtures.received, storage, STORAGE_KEY);
      if (!written.persisted) throw Error(`Cannot prepare recovery: ${written.failure}`);
    }
    const loaded = loadSaveWithStatus(storage, STORAGE_KEY);
    if (!loaded.loaded) throw Error(`Cannot reload recovery: ${loaded.failure}`);
    return loaded.save;
  });
  const current = useRef(save);
  const dispatched = useRef<Array<{ action: SpaceRoutesActionV159 | ClanShipDockingAction; actor: unknown }>>([]);
  const [generation, setGeneration] = useState(0);
  const [suspended, setSuspended] = useState(false);
  const [routeOpen, setRouteOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const commit = (candidate: SaveGame) => {
    const written = writeSaveWithStatus(candidate, storage, STORAGE_KEY);
    if (!written.persisted) return false;
    current.current = written.save; setSave(written.save); return true;
  };
  const action = (command: SpaceRoutesActionV159): SpaceRoutesResultV159 => {
    const actor = document.querySelector<HTMLElement>('[data-clan-interior],[data-recovery-walk-space]');
    dispatched.current.push({ action: structuredClone(command), actor: actor ? {
      roomId: actor.dataset.interiorRoom, x: Number(actor.dataset.interiorActorX ?? actor.dataset.playerX),
      y: Number(actor.dataset.interiorActorY ?? actor.dataset.playerY),
    } : null });
    const before = current.current;
    const refused = (message: string): SpaceRoutesResultV159 => ({
      accepted: false, changed: false, state: before.spaceRoutesV159 ?? null, message,
    });
    if (suspended) return refused('Déplacements suspendus.');
    const blocked = spaceRescueContactBlockedV1(before.spaceRoutesV159, command, {
      ownerCreatedAt: before.createdAt, ship: spacePersonalShipV159(before),
    });
    if (blocked) return refused(blocked);
    const result = actSpaceRoutesV159(before.spaceRoutesV159, command, {
      ownerCreatedAt: before.createdAt, ship: spacePersonalShipV159(before),
      clanMarks: before.profile.clanMarks, rescueCrewProof: spaceRescueCrewProofR1E(before),
      rescueRecoveryArrival: arrivalContext(before),
    });
    if (!result.accepted || !result.changed) return result;
    const candidate = spaceRescueRecoveryCampaignR1EH({ ...before, spaceRoutesV159: result.state ?? undefined,
      profile: { ...before.profile, clanMarks: result.clanMarksAfterRescueR1EB ?? before.profile.clanMarks } });
    if (!commit(candidate)) return refused('Récupération non confirmée dans la sauvegarde. Le dernier seuil reste conservé.');
    return { ...result, state: current.current.spaceRoutesV159 ?? null };
  };
  const clanAction = (command: ClanShipDockingAction): boolean => {
    dispatched.current.push({ action: structuredClone(command), actor: null });
    const before = current.current;
    if (!before.clanShipDocking || suspended) return false;
    const result = actClanShipDocking(before.clanShipDocking, command, {
      ownerCreatedAt: before.createdAt, personalShipId: before.clanShipDocking.personalShipId,
    });
    return result.accepted && (!result.changed || commit({ ...before, clanShipDocking: result.state }));
  };
  useEffect(() => {
    Object.assign(window, { __rescueRecoveryQA: {
      snapshot: () => ({ save: structuredClone(current.current), mission: currentSpaceRescueRecoveryR1EH(current.current),
        presence: spaceRescuePlayerPresenceR1EE(current.current), crewReady: !!spaceRescueCrewProofR1E(current.current),
        persisted: storage.getItem(STORAGE_KEY), dispatched: structuredClone(dispatched.current) }),
      storageFault: (value: 'none' | 'throw' | 'drop') => { fault.current = value; },
      setSuspended,
      install: (name: string) => {
        if (!fixtures[name]) throw Error(`Unknown recovery fixture ${name}`);
        fault.current = 'none';
        storage.removeItem(STORAGE_KEY); storage.removeItem(`${STORAGE_KEY}.backup`);
        // Each named fixture is a fresh, independent campaign. Re-observe the
        // cleared storage before seeding it; normal actions retain the writer's
        // stale-tab and journal-successor guards throughout their scenario.
        loadSaveWithStatus(storage, STORAGE_KEY);
        const installed = writeSaveWithStatus(fixtures[name], storage, STORAGE_KEY);
        if (!installed.persisted) throw Error(`Cannot install ${name}: ${installed.failure}`);
        current.current = installed.save; setSave(installed.save);
        dispatched.current = []; setSuspended(false); setRouteOpen(false); setNotice(''); setGeneration(value => value + 1);
      },
    } });
    return () => { Reflect.deleteProperty(window, '__rescueRecoveryQA'); };
    // Installation is a test-only reset of the independently seeded scenario.
  }, [fixtures, storage]);
  const mission = currentSpaceRescueRecoveryR1EH(save);
  const presence = spaceRescuePlayerPresenceR1EE(save);
  const active = spaceRescueRecoveryOwnsSceneR1EH(mission);
  const screen = active ? 'recovery' : presence.clanArrival ? 'clan' : routeOpen ? 'route' : 'deck';
  const proposal = !active && presence.clanArrival ? actSpaceRoutesV159(save.spaceRoutesV159,
    { kind: 'rescue-recovery', command: 'reserve' }, {
      ownerCreatedAt: save.createdAt, ship: spacePersonalShipV159(save),
      clanMarks: save.profile.clanMarks, rescueCrewProof: spaceRescueCrewProofR1E(save),
      rescueRecoveryArrival: arrivalContext(save),
    }) : null;
  return <main data-qa-recovery-screen={screen}>
    <header className="qa-heading"><h1>SYS-02 · retour vers la coque</h1>
      <button type="button" data-qa-pause onClick={() => setSuspended(value => !value)}>{suspended ? 'Reprendre' : 'Pause'}</button></header>
    <div key={generation}>
      {active && mission ? <SpaceRescueRecoverySceneR1EH save={save} readout={mission.readout} suspended={suspended} onAction={action} />
        : presence.clanArrival && save.clanShipDocking ? <ClanShipHub save={save} state={save.clanShipDocking}
          selectedShipId={save.clanShipDocking.personalShipId} suspended={suspended} onAction={clanAction}
          onService={() => setNotice('Service du clan consulté.')} onExit={() => setNotice('Sortie du clan demandée.')}
          onOpenSettings={() => setSuspended(true)} onHullRepairR1D={() => { throw Error('Absent hull repair must stay hidden'); }}
          rescueRecovery={{ readout: mission?.readout ?? null, refusal: proposal?.accepted ? null : proposal?.message, onAction: action }} />
          : routeOpen ? <SpaceRoutesPanelV159 ownerCreatedAt={save.createdAt} save={save} state={save.spaceRoutesV159 ?? null}
            ship={spacePersonalShipV159(save)} disabled={suspended} onAction={action}
            clanMarks={save.profile.clanMarks} rescueCrewReady={!!spaceRescueCrewProofR1E(save)} />
            : <ShipInterior25D appearance={save.appearance} loadout={save.loadout} suspended={suspended}
              controlBindings={save.settings.controlBindings} showShortcuts
              rescueTransfer={mission?.readout.phase === 'closed-returned'
                ? { restoreKey: `${mission.record.missionId}:recovered-airlock` } : undefined}
              onOpenMap={() => setRouteOpen(true)} onOpenArmory={() => {}} onOpenTrophies={() => {}}
              onOpenArchives={() => {}} onOpenAppearanceForge={() => {}} onOpenMedbay={() => {}}
              onOpenTraining={() => {}} onOpenAirlock={() => setNotice('Sas personnel retrouvé.')}
              onNotify={setNotice} />}
    </div>
    {notice && <p role="status">{notice}</p>}
  </main>;
}

void fetch('/fixtures.json').then(response => response.json()).then((fixtures: Fixtures) => {
  createRoot(document.getElementById('root')!).render(<Fixture fixtures={fixtures} />);
});
