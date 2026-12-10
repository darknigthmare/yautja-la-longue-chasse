import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import SpaceRescueSortiePanelR1EB from '../../../app/game/SpaceRescueSortiePanelR1EB';
import {loadSaveWithStatus, writeSaveWithStatus} from '../../../app/game/save';
import {actSpaceRoutesV159, spacePersonalShipV159, type SpaceRoutesActionV159,
  type SpaceRoutesResultV159} from '../../../app/game/systems/spaceRoutesV159';
import {spaceRescueCrewProofR1E} from '../../../app/game/systems/spaceRescueCrewProofR1E';
import {inspectRescueHomingR1E} from '../../../app/game/systems/spaceRescueHomingR1E';
import {inspectRescueSortieR1EB} from '../../../app/game/systems/spaceRescueSortieR1EB';
import {rescueInterventionManifestR1EF} from '../../../app/game/systems/spaceRescueInterventionR1EF';
import {activeSpaceRescuePresenceR1EF} from '../../../app/game/systems/spaceRescuePresenceR1EF';
import {spaceRescueContactBlockedV1} from '../../../app/game/systems/spaceTravelBoardingV1';
import type {SaveGame} from '../../../app/game/types';

const STORAGE_KEY = 'qa-space-rescue-transport-r1eg';

function inspectCampaign(save:SaveGame) {
  const tripId = save.spaceRoutesV159?.trip?.tripId;
  const record = save.spaceRoutesV159?.rescueSortieLogR1EB?.find(item=>item.tripId===tripId);
  const radio = save.spaceRoutesV159?.rescueHomingLogR1E?.find(item=>item.tripId===tripId);
  const acknowledgment = radio ? inspectRescueHomingR1E(radio,save.createdAt).readout : null;
  if (!record || acknowledgment?.phase!=='acknowledged' || !acknowledgment.proof) {
    throw Error('A real paid sortie and historical radio receipt are required.');
  }
  const inspected = inspectRescueSortieR1EB(record,record,acknowledgment.proof);
  if (!inspected.record || !inspected.readout) throw Error('The saved sortie cannot be replayed.');
  return {record:inspected.record,readout:inspected.readout,proof:acknowledgment.proof};
}

function Fixture({seed}:{seed:SaveGame}) {
  const fault = useRef<'none'|'throw'|'drop'>('none');
  // The actual production writer receives this Storage adapter. Only failure
  // injection differs from ordinary localStorage; confirmed bytes are real.
  const [storage] = useState<Storage>(()=>({
    get length() { return localStorage.length; },
    key:index=>localStorage.key(index),
    getItem:key=>localStorage.getItem(key),
    setItem:(key,value)=>{
      if (key===STORAGE_KEY && fault.current==='throw') throw new DOMException('Injected quota','QuotaExceededError');
      if (key===STORAGE_KEY && fault.current==='drop') return;
      localStorage.setItem(key,value);
    },
    removeItem:key=>localStorage.removeItem(key),
    clear:()=>localStorage.clear(),
  }));
  const [save,setSave] = useState<SaveGame>(()=>{
    if (storage.getItem(STORAGE_KEY)===null) {
      const written = writeSaveWithStatus(seed,storage,STORAGE_KEY);
      if (!written.persisted) throw Error(`Cannot prepare the browser checkpoint: ${written.failure}`);
    }
    const loaded = loadSaveWithStatus(storage,STORAGE_KEY);
    if (!loaded.loaded) throw Error(`Cannot load the browser checkpoint: ${loaded.failure}`);
    inspectCampaign(loaded.save);
    return loaded.save;
  });
  const current = useRef(save);
  const dispatched = useRef<Array<{action:SpaceRoutesActionV159;clanActor:unknown}>>([]);
  const pointerTypes = useRef<string[]>([]);
  const action = (command:SpaceRoutesActionV159):SpaceRoutesResultV159=>{
    const actor = document.querySelector<HTMLElement>('[data-clan-interior]');
    dispatched.current.push({action:structuredClone(command),clanActor:actor ? {
      roomId:actor.dataset.interiorRoom,x:Number(actor.dataset.interiorActorX),y:Number(actor.dataset.interiorActorY),
    } : null});
    const before = current.current;
    const denied = (message:string):SpaceRoutesResultV159=>({
      accepted:false,changed:false,state:before.spaceRoutesV159 ?? null,message,
    });
    const contact = spaceRescueContactBlockedV1(before.spaceRoutesV159,command,{
      ownerCreatedAt:before.createdAt,ship:spacePersonalShipV159(before),unsettledBoarding:false,
    });
    if (contact) return denied(contact);
    const result = actSpaceRoutesV159(before.spaceRoutesV159,command,{
      ownerCreatedAt:before.createdAt,ship:spacePersonalShipV159(before),
      rescueCrewProof:spaceRescueCrewProofR1E(before),clanMarks:before.profile.clanMarks,
    });
    if (!result.accepted || !result.changed) return result;
    const candidate = {...before,spaceRoutesV159:result.state ?? undefined,
      profile:{...before.profile,clanMarks:result.clanMarksAfterRescueR1EB ?? before.profile.clanMarks}};
    const written = writeSaveWithStatus(candidate,storage,STORAGE_KEY);
    if (!written.persisted) return denied(`Transport non confirmé dans la sauvegarde (${written.failure}).`);
    current.current = written.save;
    setSave(written.save);
    return {...result,state:written.save.spaceRoutesV159 ?? null};
  };
  useEffect(()=>{
    const pointer = (event:PointerEvent)=>{ pointerTypes.current.push(event.pointerType); };
    window.addEventListener('pointerdown',pointer);
    Object.assign(window,{__rescueTransportQA:{
      snapshot:()=>{
        const inspected = inspectCampaign(current.current);
        return {save:structuredClone(current.current),readout:inspected.readout,
          manifest:inspected.readout.intervention
            ? rescueInterventionManifestR1EF(inspected.readout.intervention) : [],
          crewAvailable:!!spaceRescueCrewProofR1E(current.current),
          presence:activeSpaceRescuePresenceR1EF(current.current),
          persisted:storage.getItem(STORAGE_KEY),dispatched:structuredClone(dispatched.current),
          pointerTypes:[...pointerTypes.current]};
      },
      storageFault:(value:'none'|'throw'|'drop')=>{ fault.current=value; },
    }});
    return ()=>{
      window.removeEventListener('pointerdown',pointer);
      Reflect.deleteProperty(window,'__rescueTransportQA');
    };
  },[storage]);
  const inspected = inspectCampaign(save);
  return <main>
    <h1>SYS-02 · passage du chasseur et retour vers sa coque</h1>
    <p>Composants, déplacement intérieur, réducteurs et écrivain de sauvegarde de production.
      Ce banc isolé ne constitue pas un parcours intégral de GameClient.</p>
    <SpaceRescueSortiePanelR1EB origin={inspected.record} ackProof={inspected.proof}
      record={inspected.record} crewReady={!!spaceRescueCrewProofR1E(save)} save={save}
      clanMarks={save.profile.clanMarks} onAction={action}/>
  </main>;
}

void fetch('/fixture.json').then(response=>response.json()).then((seed:SaveGame)=>{
  createRoot(document.getElementById('root')!).render(<Fixture seed={seed}/>);
});
