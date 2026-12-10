import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import SpaceRescueSortiePanelR1EB from '../../../app/game/SpaceRescueSortiePanelR1EB';
import {exportSave, parseSaveImport} from '../../../app/game/save';
import {actSpaceRoutesV159, spacePersonalShipV159, type SpaceRoutesActionV159,
  type SpaceRoutesResultV159} from '../../../app/game/systems/spaceRoutesV159';
import {spaceRescueCrewProofR1E} from '../../../app/game/systems/spaceRescueCrewProofR1E';
import {inspectRescueHomingR1E} from '../../../app/game/systems/spaceRescueHomingR1E';
import {inspectRescueSortieR1EB} from '../../../app/game/systems/spaceRescueSortieR1EB';
import {rescueInterventionManifestR1EF} from '../../../app/game/systems/spaceRescueInterventionR1EF';
import {activeSpaceRescuePresenceR1EF} from '../../../app/game/systems/spaceRescuePresenceR1EF';
import {spaceRescueContactBlockedV1} from '../../../app/game/systems/spaceTravelBoardingV1';
import type {SaveGame} from '../../../app/game/types';

const STORAGE_KEY = 'qa-space-rescue-intervention-r1ef';

/** Availability disappears during this very mission. Replaying a paid sortie
 * therefore uses its authenticated historical radio proof, never a new roster
 * authorization or a caller-supplied actor checkpoint. */
function inspectCampaign(save: SaveGame) {
  const tripId = save.spaceRoutesV159?.trip?.tripId;
  const record = save.spaceRoutesV159?.rescueSortieLogR1EB?.find(item => item.tripId === tripId);
  const radio = save.spaceRoutesV159?.rescueHomingLogR1E?.find(item => item.tripId === tripId);
  const acknowledged = radio ? inspectRescueHomingR1E(radio, save.createdAt).readout : null;
  if (!record || acknowledged?.phase !== 'acknowledged' || !acknowledged.proof) {
    throw Error('The browser fixture requires the actual paid sortie and its radio acknowledgment.');
  }
  const inspected = inspectRescueSortieR1EB(record, record, acknowledged.proof);
  if (!inspected.record || !inspected.readout) throw Error('Browser sortie journal rejected.');
  return {record:inspected.record, readout:inspected.readout, proof:acknowledged.proof};
}

function Fixture({seed}: {seed:SaveGame}) {
  const [save, setSave] = useState<SaveGame>(() => {
    const stored = localStorage.getItem(STORAGE_KEY) ?? exportSave(seed);
    const imported = parseSaveImport(stored);
    if (!imported.save) throw Error(`Browser checkpoint rejected: ${imported.failure}`);
    inspectCampaign(imported.save);
    localStorage.setItem(STORAGE_KEY, stored);
    return imported.save;
  });
  const current = useRef(save), refuse = useRef(false);
  const dispatched = useRef<SpaceRoutesActionV159[]>([]);
  const pointers = useRef<string[]>([]);
  const action = (command:SpaceRoutesActionV159):SpaceRoutesResultV159 => {
    dispatched.current.push(structuredClone(command));
    const before = current.current;
    const denied = (message:string):SpaceRoutesResultV159 => ({
      accepted:false, changed:false, state:before.spaceRoutesV159 ?? null, message,
    });
    const blocked = spaceRescueContactBlockedV1(before.spaceRoutesV159, command, {
      ownerCreatedAt:before.createdAt, ship:spacePersonalShipV159(before), unsettledBoarding:false,
    });
    if (blocked) return denied(blocked);
    const result = actSpaceRoutesV159(before.spaceRoutesV159, command, {
      ownerCreatedAt:before.createdAt, ship:spacePersonalShipV159(before),
      rescueCrewProof:spaceRescueCrewProofR1E(before), clanMarks:before.profile.clanMarks,
    });
    if (!result.accepted || !result.changed) return result;
    const next = {...before, spaceRoutesV159:result.state ?? undefined,
      profile:{...before.profile, clanMarks:result.clanMarksAfterRescueR1EB ?? before.profile.clanMarks}};
    const serialized = exportSave(next), imported = parseSaveImport(serialized);
    if (!imported.save) throw Error(`Browser action produced an invalid save: ${imported.failure}`);
    // Controlled failure at this harness boundary. Production writeSaveWithStatus
    // and GameClient have separate tests; this is not a full GameClient run.
    try {
      if (refuse.current) throw new DOMException('Injected intervention write refusal', 'QuotaExceededError');
      localStorage.setItem(STORAGE_KEY, serialized);
      if (localStorage.getItem(STORAGE_KEY) !== serialized) throw Error('Stored checkpoint differs.');
    } catch {
      return denied('Intervention non confirmée dans la sauvegarde : aucun acteur n’est déplacé.');
    }
    current.current = imported.save;
    setSave(imported.save);
    return {...result, state:imported.save.spaceRoutesV159 ?? null};
  };
  useEffect(() => {
    const pointer = (event:PointerEvent) => { pointers.current.push(event.pointerType); };
    window.addEventListener('pointerdown', pointer);
    Object.assign(window, {__rescueInterventionQA:{
      snapshot:() => {
        const inspected = inspectCampaign(current.current);
        return {save:structuredClone(current.current), readout:inspected.readout,
          manifest:inspected.readout.intervention
            ? rescueInterventionManifestR1EF(inspected.readout.intervention) : [],
          crewAvailable:!!spaceRescueCrewProofR1E(current.current),
          presence:activeSpaceRescuePresenceR1EF(current.current),
          persisted:localStorage.getItem(STORAGE_KEY),
          dispatched:structuredClone(dispatched.current), pointerTypes:[...pointers.current]};
      },
      refuseWrites:(value:boolean) => { refuse.current = value; },
    }});
    return () => {
      window.removeEventListener('pointerdown', pointer);
      Reflect.deleteProperty(window, '__rescueInterventionQA');
    };
  }, []);
  const inspected = inspectCampaign(save);
  return <main>
    <h1>SYS-02 · intervention intérieure</h1>
    <p>Épreuve isolée des composants et réducteurs de production. Les positions proviennent
      du journal sauvegardé ; les marqueurs sont un plan tactique original.</p>
    <SpaceRescueSortiePanelR1EB origin={inspected.record} ackProof={inspected.proof}
      record={inspected.record} crewReady={!!spaceRescueCrewProofR1E(save)}
      clanMarks={save.profile.clanMarks} onAction={action}/>
  </main>;
}

void fetch('/fixture.json').then(response => response.json()).then((seed:SaveGame) => {
  createRoot(document.getElementById('root')!).render(<Fixture seed={seed}/>);
});
