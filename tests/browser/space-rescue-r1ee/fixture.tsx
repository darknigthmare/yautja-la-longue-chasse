import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ShipInterior25D from '../../../app/game/ShipInterior25D';
import SpaceRescueTransferSceneR1EE from '../../../app/game/SpaceRescueTransferSceneR1EE';
import ClanShipHub from '../../../app/game/ClanShipHub';
import { exportSave, parseSaveImport } from '../../../app/game/save';
import { actSpaceRoutesV159, spacePersonalShipV159, type SpaceRoutesActionV159,
  type SpaceRoutesResultV159 } from '../../../app/game/systems/spaceRoutesV159';
import { actClanShipDocking, type ClanShipDockingAction } from '../../../app/game/systems/clanShipDocking';
import { spaceRescueCrewProofR1E } from '../../../app/game/systems/spaceRescueCrewProofR1E';
import { spaceRescueCampaignArrivalR1EE, spaceRescuePlayerPresenceR1EE,
  spaceRescuePlayerSuccessorR1EE } from '../../../app/game/systems/spaceRescuePresenceR1EE';
import { spaceRescueClanVisitSuccessorR1E } from '../../../app/game/systems/spaceRescueContinuityR1E';
import { rescueInterventionClearForDepartureR1EF } from '../../../app/game/systems/spaceRescueSortieR1EB';
import type { SaveGame } from '../../../app/game/types';

const STORAGE_KEY = 'qa-space-rescue-r1ee';
type Fixtures = Record<string, SaveGame>;

/** Isolated owner for the real components. Its storage error is injected here;
 * the report must not describe this as a full GameClient campaign run. */
function Fixture({ fixtures }: { fixtures: Fixtures }) {
  const [save, setSave] = useState<SaveGame>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const imported = parseSaveImport(stored);
      if (!imported.save) throw Error(`QA checkpoint rejected: ${imported.failure}`);
      return imported.save;
    }
    localStorage.setItem(STORAGE_KEY, exportSave(fixtures.open));
    return fixtures.open;
  });
  const current = useRef(save), refuse = useRef(false);
  const dispatched = useRef<Array<SpaceRoutesActionV159 | ClanShipDockingAction>>([]);
  const [suspended, setSuspended] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [notification, setNotification] = useState('');
  const commit = (next: SaveGame): boolean => {
    if (!spaceRescuePlayerSuccessorR1EE(current.current, next) ||
      !spaceRescueClanVisitSuccessorR1E(current.current, next)) throw Error('Campaign successor guard rejected fixture action');
    const serialized = exportSave(next), imported = parseSaveImport(serialized);
    if (!imported.save) throw Error(`QA action produced invalid save: ${imported.failure}`);
    try {
      if (refuse.current) throw new DOMException('Injected QA storage refusal', 'QuotaExceededError');
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch { return false; }
    current.current = imported.save; setSave(imported.save); return true;
  };
  const action = (command: SpaceRoutesActionV159): SpaceRoutesResultV159 => {
    dispatched.current.push(structuredClone(command));
    const before = current.current;
    const rejected = (message: string): SpaceRoutesResultV159 => ({ accepted: false, changed: false,
      state: before.spaceRoutesV159 ?? null, message });
    if (suspended) return rejected('Pont suspendu.');
    const result = actSpaceRoutesV159(before.spaceRoutesV159, command, {
      ownerCreatedAt: before.createdAt, ship: spacePersonalShipV159(before),
      rescueCrewProof: spaceRescueCrewProofR1E(before), clanMarks: before.profile.clanMarks,
    });
    if (!result.accepted || !result.changed) return result;
    const next = spaceRescueCampaignArrivalR1EE({ ...before, spaceRoutesV159: result.state ?? undefined,
      profile: { ...before.profile, clanMarks: result.clanMarksAfterRescueR1EB ?? before.profile.clanMarks } });
    if (!commit(next)) return rejected('Passage non confirmé dans la sauvegarde. Réessaie depuis le dernier seuil.');
    return { ...result, state: current.current.spaceRoutesV159 ?? null };
  };
  const clanAction = (command: ClanShipDockingAction): boolean => {
    dispatched.current.push(structuredClone(command));
    const before = current.current;
    if (!before.clanShipDocking || suspended) return false;
    const result = actClanShipDocking(before.clanShipDocking, command, {
      ownerCreatedAt: before.createdAt, personalShipId: before.clanShipDocking.personalShipId,
    });
    return result.accepted && (!result.changed || commit({ ...before, clanShipDocking: result.state }));
  };
  useEffect(() => {
    const api = {
      snapshot: () => ({ save: structuredClone(current.current), presence: spaceRescuePlayerPresenceR1EE(current.current),
        persisted: localStorage.getItem(STORAGE_KEY), dispatched: structuredClone(dispatched.current) }),
      refuseWrites: (value: boolean) => { refuse.current = value; },
      setSuspended,
      install: (name: string) => {
        if (!fixtures[name]) throw Error(`Unknown QA fixture ${name}`);
        const checkpoint = parseSaveImport(exportSave(fixtures[name]));
        if (!checkpoint.save) throw Error('Invalid QA fixture');
        refuse.current = false; dispatched.current = []; setSuspended(false); setNotification('');
        localStorage.setItem(STORAGE_KEY, exportSave(checkpoint.save));
        current.current = checkpoint.save; setSave(checkpoint.save); setGeneration(value => value + 1);
      },
    };
    Object.assign(window, { __rescuePlayerBrowserQA: api });
    return () => { Reflect.deleteProperty(window, '__rescuePlayerBrowserQA'); };
  }, [fixtures]);
  const presence = spaceRescuePlayerPresenceR1EE(save);
  const source = presence.readout?.intervention?.player.kind === 'source' &&
    rescueInterventionClearForDepartureR1EF(presence.readout) ? presence.readout.intervention.player : null;
  const screen = presence.activeTransfer ? 'transfer' : presence.clanArrival ? 'clan' : 'deck';
  return <main data-qa-screen={screen}>
    <header className="qa-heading"><h1>SYS-02 · parcours du chasseur</h1>
      <button type="button" data-qa-pause onClick={() => setSuspended(value => !value)}>{suspended ? 'Reprendre' : 'Pause'}</button></header>
    <p>Scènes et réducteurs de production dans un hôte de vérification isolé.</p>
    <div key={generation}>
      {presence.activeTransfer && presence.readout
        ? <SpaceRescueTransferSceneR1EE save={save} readout={presence.readout} suspended={suspended} onAction={action} />
        : presence.clanArrival && save.clanShipDocking
          ? <ClanShipHub state={save.clanShipDocking} save={save} selectedShipId={save.clanShipDocking.personalShipId}
            suspended={suspended} onAction={clanAction} onService={() => setNotification('Service consulté.')}
            onExit={() => setNotification('Sortie du hangar demandée.')} onOpenSettings={() => setSuspended(true)}
            onHullRepairR1D={() => { throw Error('Absent hull maintenance must not be offered'); }} />
          : <ShipInterior25D appearance={save.appearance} loadout={save.loadout} suspended={suspended}
            controlBindings={save.settings.controlBindings} showShortcuts
            rescueTransfer={{
              restoreKey: presence.player?.stage === 'cancelled' ? `${presence.missionId}:${presence.record?.orders.length}`
                : source ? `${presence.missionId}:intervention:${presence.readout?.interventionOrdersUsed}` : undefined,
              restoreSource: presence.player ? undefined : source ?? undefined,
              onBegin: observation => action({ kind: 'rescue-sortie', command: 'player-transfer-enter', observation }).accepted,
            }}
            onOpenMap={() => setNotification('Carte consultée.')}
            onOpenArmory={() => {}} onOpenTrophies={() => {}} onOpenArchives={() => {}}
            onOpenAppearanceForge={() => {}} onOpenMedbay={() => {}} onOpenTraining={() => {}}
            onOpenAirlock={() => { throw Error('Rescue entry must use the observed airlock callback'); }}
            onNotify={setNotification} />}
    </div>
    {notification && <p role="status">{notification}</p>}
  </main>;
}

void fetch('/fixtures.json').then(response => response.json()).then((fixtures: Fixtures) => {
  createRoot(document.getElementById('root')!).render(<Fixture fixtures={fixtures} />);
});
