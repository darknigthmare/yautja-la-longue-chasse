import {useState} from 'react';
import {createRoot} from 'react-dom/client';
import ClanShipInterior from '../../app/game/ClanShipInterior';
import ShipInterior25D from '../../app/game/ShipInterior25D';
import {actClanShipDocking,type ClanShipRoomId} from '../../app/game/systems/clanShipDocking';
import type {SaveGame} from '../../app/game/types';
import type {ShipId} from '../../app/game/shipCatalogue';

interface Fixtures {personal:SaveGame;clan:SaveGame;officers:SaveGame;shipId:ShipId}
const fixtures:Fixtures=await fetch('/__npc-medical-data').then(response=>{
 if(!response.ok)throw Error('Missing reviewed fixture data');return response.json();
});
function Scene({name}:{name:keyof Pick<Fixtures,'personal'|'clan'|'officers'>}){
 const [save,setSave]=useState<SaveGame>(()=>structuredClone(fixtures[name]));
 const [room,setRoom]=useState<ClanShipRoomId>(name==='clan'?'soins':'hangar');
 const controlled={save,selectedShipId:fixtures.shipId,ownedShipIds:[fixtures.shipId],onAction:()=>false};
 if(name==='personal')return <ShipInterior25D appearance={save.appearance} loadout={save.loadout}
  companions={controlled} gamepadEnabled={false} autoFocus={false} />;
 return <ClanShipInterior roomId={room} save={save} suspended={false} personalShipId={fixtures.shipId}
  onRoomChange={next=>{
   const docking=save.clanShipDocking;if(!docking)return false;
   const result=actClanShipDocking(docking,{type:'move-room',roomId:next},
    {ownerCreatedAt:save.createdAt,personalShipId:fixtures.shipId});
   if(!result.accepted)return false;
   setSave({...save,clanShipDocking:result.state});setRoom(next);return true;
  }}
  onService={()=>{}} onOperations={()=>{}} onReturnToPersonal={()=>{}} />;
}
function App(){
 const [name,setName]=useState<'clan'|'personal'|'officers'>('clan');
 return <main style={{maxWidth:1500,margin:'0 auto',padding:12,color:'#e4eedf',background:'#071012'}}>
  <p>QA composant natif · recrutement, blessures et extraction préparés par les reducers réels.
   Services externes non exercés ; aucun parcours de campagne navigateur revendiqué.</p>
  <label>Scénario déclaré <select data-qa-medical-case value={name}
   onChange={event=>setName(event.target.value as typeof name)}>
   <option value="clan">Deux patients · Clan Ship</option><option value="personal">Deux patients · vaisseau personnel</option>
   <option value="officers">Six officiers · postes historiques</option>
  </select></label>
  <div data-qa-native-scene={name}><Scene key={name} name={name}/></div>
 </main>;
}
createRoot(document.getElementById('root')!).render(<App/>);
