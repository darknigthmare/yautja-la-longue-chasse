import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import ClanWarPanelV85 from '../../app/game/ClanWarPanelV85';
import * as session from '../../app/game/systems/clanWarSessionV85';
import * as war from '../../app/game/systems/clanWarV85';
import * as canyon from '../../app/game/systems/clanWarCanyonV85';
import {defaultSave} from '../../app/game/save';
// Explicit read-only Blooded profile for the free exercise, using the real save
// defaults. No mission, honor, trophy, progression receipt or DLC is awarded.
const save = defaultSave('2026-12-03T00:00:00.094Z');
save.profile = {...save.profile,hunterName:'QA exercise',rankId:'blooded',acquiredRankIdV166:'blooded'};
function Harness() {
  const [mounted,setMounted]=useState(true),[suspended,setSuspended]=useState(false),[inert,setInert]=useState(false),[epoch,setEpoch]=useState(0);
  Object.assign(window, {__warUiV94:{unmount:()=>setMounted(false),suspend:setSuspended,overlay:setInert,remount:()=>{setMounted(true);setEpoch(n=>n+1);}}});
  return <div inert={inert}>{mounted && <ClanWarPanelV85 key={epoch} save={save} suspended={suspended} onClose={()=>setMounted(false)}/>}</div>;
}
Object.assign(window,{__warApiV94:{...session,...war,...canyon}});
createRoot(document.getElementById('root')!).render(<Harness/>);
