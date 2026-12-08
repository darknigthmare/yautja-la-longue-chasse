import {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import SpaceRoutesPanelV159 from '../../../app/game/SpaceRoutesPanelV159';
import SpaceRescuePilotPanelR1EC from '../../../app/game/SpaceRescuePilotPanelR1EC';
import {exportSave, parseSaveImport} from '../../../app/game/save';
import {actSpaceRoutesV159, spacePersonalShipV159, type SpaceRoutesActionV159,
  type SpaceRoutesResultV159} from '../../../app/game/systems/spaceRoutesV159';
import {spaceRescueCrewProofR1E} from '../../../app/game/systems/spaceRescueCrewProofR1E';
import {spaceRescueContactBlockedV1} from '../../../app/game/systems/spaceTravelBoardingV1';
import {inspectRescueSortieR1EB} from '../../../app/game/systems/spaceRescueSortieR1EB';
import {inspectRescueHomingR1E} from '../../../app/game/systems/spaceRescueHomingR1E';
import type {SaveGame} from '../../../app/game/types';

const STORAGE_KEY='qa-space-rescue-r1e';
type Fixtures=Record<string,SaveGame>;

function readout(save:SaveGame) {
  const record=save.spaceRoutesV159?.rescueSortieLogR1EB?.[0];
  const radio=save.spaceRoutesV159?.rescueHomingLogR1E?.find(item=>item.tripId===record?.tripId);
  const proof=radio?inspectRescueHomingR1E(radio,save.createdAt).readout?.proof:null;
  return record&&proof?inspectRescueSortieR1EB(record,record,proof).readout:null;
}

function Fixture({fixtures}:{fixtures:Fixtures}) {
  const [save,setSave]=useState<SaveGame>(()=>{
    const stored=localStorage.getItem(STORAGE_KEY);
    if(stored){
      const imported=parseSaveImport(stored);
      if(!imported.save)throw Error(`QA checkpoint rejected: ${imported.failure}`);
      return imported.save;
    }
    localStorage.setItem(STORAGE_KEY,exportSave(fixtures.acknowledged));
    return fixtures.acknowledged;
  });
  const [duplicate,setDuplicate]=useState(false);
  const current=useRef(save),refuse=useRef(false),keys=useRef<string[]>([]);
  const dispatched=useRef<SpaceRoutesActionV159[]>([]);
  const unsettledBoarding=useRef(false);
  const action=(command:SpaceRoutesActionV159):SpaceRoutesResultV159=>{
    dispatched.current.push(structuredClone(command));
    const before=current.current;
    const refused=(message:string):SpaceRoutesResultV159=>({accepted:false,changed:false,
      state:before.spaceRoutesV159??null,message});
    const contactBlock=spaceRescueContactBlockedV1(before.spaceRoutesV159,command,{
      ownerCreatedAt:before.createdAt,ship:spacePersonalShipV159(before),
      unsettledBoarding:unsettledBoarding.current,
    });
    if(contactBlock)return refused(contactBlock);
    const result=actSpaceRoutesV159(before.spaceRoutesV159,command,{
      ownerCreatedAt:before.createdAt,ship:spacePersonalShipV159(before),
      rescueCrewProof:spaceRescueCrewProofR1E(before),clanMarks:before.profile.clanMarks,
    });
    if(!result.accepted||!result.changed)return result;
    // Same transaction boundary as GameClient: route and fee are committed
    // together. This harness injects storage failure; it is not GameClient QA.
    const next={...before,spaceRoutesV159:result.state??undefined,
      profile:{...before.profile,clanMarks:result.clanMarksAfterRescueR1EB??before.profile.clanMarks}};
    const serialized=exportSave(next),imported=parseSaveImport(serialized);
    if(!imported.save)throw Error(`QA action produced invalid save: ${imported.failure}`);
    try{
      if(refuse.current)throw new DOMException('Injected QA storage refusal','QuotaExceededError');
      localStorage.setItem(STORAGE_KEY,serialized);
    }catch{
      return refused('Route ou sortie non confirmée dans la sauvegarde : aucun cotre ni débit n’est accordé.');
    }
    current.current=imported.save;setSave(imported.save);
    return {...result,state:imported.save.spaceRoutesV159??null};
  };
  useEffect(()=>{
    const keyboard=(event:KeyboardEvent)=>{keys.current.push(event.code);};
    window.addEventListener('keydown',keyboard);
    const api={
      snapshot:()=>({save:structuredClone(current.current),readout:readout(current.current),
        persisted:localStorage.getItem(STORAGE_KEY),propagatedKeys:[...keys.current],
        dispatched:structuredClone(dispatched.current),unsettledBoarding:unsettledBoarding.current}),
      refuseWrites:(value:boolean)=>{refuse.current=value;},
      setUnsettledBoarding:(value:boolean)=>{unsettledBoarding.current=value;},
      install:(name:string)=>{
        if(!fixtures[name])throw Error(`Unknown QA fixture ${name}`);
        const checkpoint=parseSaveImport(exportSave(fixtures[name]));
        if(!checkpoint.save)throw Error('Invalid QA fixture');
        refuse.current=false;keys.current=[];dispatched.current=[];unsettledBoarding.current=false;setDuplicate(false);
        localStorage.setItem(STORAGE_KEY,exportSave(checkpoint.save));
        current.current=checkpoint.save;setSave(checkpoint.save);
      },
      duplicatePilot:()=>setDuplicate(true),
    };
    Object.assign(window,{__rescueBrowserQA:api});
    return()=>{window.removeEventListener('keydown',keyboard);Reflect.deleteProperty(window,'__rescueBrowserQA');};
  },[fixtures]);
  const pilot=readout(save);
  return <main>
    <h1>SYS-02 · contrôle navigateur isolé</h1>
    <p>Composants et réducteurs de production ; stockage contrôlé pour cette épreuve.</p>
    <SpaceRoutesPanelV159 ownerCreatedAt={save.createdAt} state={save.spaceRoutesV159??null}
      ship={spacePersonalShipV159(save)} rescueCrewReady={!!spaceRescueCrewProofR1E(save)}
      clanMarks={save.profile.clanMarks} onAction={action}/>
    {duplicate&&pilot&&<aside data-qa-duplicate>
      <SpaceRescuePilotPanelR1EC readout={pilot} disabled send={()=>{}}/>
    </aside>}
  </main>;
}

void fetch('/fixtures.json').then(response=>response.json()).then((fixtures:Fixtures)=>{
  createRoot(document.getElementById('root')!).render(<Fixture fixtures={fixtures}/>);
});
