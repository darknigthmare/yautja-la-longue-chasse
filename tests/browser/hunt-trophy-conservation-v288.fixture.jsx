import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {flushSync} from 'react-dom';
import ConservationPanelV112 from '../../app/game/ConservationPanelV112';
import {createToothTrophyScenarioV287 as createToothTrophyScenarioV288} from '../helpers/huntTrophyTeethV287.mjs';
import {huntTrophySpriteArtV284,HUNT_TROPHY_SPRITE_ART_V284} from '../../app/game/systems/huntTrophySpriteArtV284';
import {harvestArchiveKeyV285} from '../../app/game/systems/harvestInventoryV112';

const storageKey='qa-hunt-trophy-conservation-v288';
const model=createToothTrophyScenarioV288();
let fieldPayload=null,harvested=false,delivered=false,reloadCount=0,history=[];
const previous=localStorage.getItem(storageKey);
if(previous){
  const saved=JSON.parse(previous);model.restore(saved.campaign);
  fieldPayload=saved.fieldPayload;harvested=!!saved.harvested;delivered=!!saved.delivered;
  history=saved.history??[];reloadCount=(saved.reloadCount??0)+1;
  history.push({kind:'browser-reload',reloadCount});
}
function persist(){
  // Campaign bytes use the actual exporter and importer; the surrounding QA
  // envelope preserves the real original terminal payload for replay probes.
  const campaign=model.roundtrip();
  localStorage.setItem(storageKey,JSON.stringify({campaign,fieldPayload,harvested,delivered,history,reloadCount}));
  if(JSON.parse(localStorage.getItem(storageKey)).campaign!==campaign)throw Error('The saved campaign must be durable before repaint');
}
let repaint=()=>{};
function record(kind,details={}){history.push({kind,...details});persist();repaint();}
function harvest(){model.harvest();fieldPayload=model.deliveryPayload();harvested=true;record('real-rites-completed',{items:fieldPayload.items.length,receipts:fieldPayload.uses.length});}
function deliver(){
  const result=model.deliver(fieldPayload);if(result.ok)delivered=true;
  record('delivery',{ok:result.ok,reason:result.reason,returnedRiteHonor:result.returnedRiteHonor??0});return result;
}
function conserve(action,id){
  const before=model.save.profile.clanMarks,result=model.act(action,id);
  record('conservation',{action,id,ok:result.ok,message:result.message,beforeMarks:before,afterMarks:model.save.profile.clanMarks});
  return {ok:result.ok,message:result.message};
}
function snapshot(){
  const state=model.snapshot();
  return {...state,harvested,delivered,reloadCount,history,fieldPayload,steps:model.steps,
    storedCampaignValid:!!localStorage.getItem(storageKey),
    desiredImages:state.ledger.specimens.map(item=>({id:item.id,stage:item.stage,imageSrc:huntTrophySpriteArtV284(item.speciesId,item.partId,
      {stage:item.stage,excludedPartIds:item.anatomyV282?.excludedPartIds,reducedGore:false})?.imageSrc??null})),
    archiveImages:state.ledger.archive.map(entry=>({key:harvestArchiveKeyV285(entry),speciesId:entry.speciesId,partId:entry.partId,
      excludedPartIds:entry.anatomyV282?.excludedPartIds??null,
      imageSrc:entry.anatomyV282?huntTrophySpriteArtV284(entry.speciesId,entry.partId,
        {stage:'mounted',excludedPartIds:entry.anatomyV282.excludedPartIds,reducedGore:false})?.imageSrc??null:null}))};
}
function appearance(){
  const inspect=element=>({
    imageHrefs:[...element.querySelectorAll('image')].map(image=>image.getAttribute('href')),
    loaded:!!element.querySelector('[data-anatomy-sprite-loaded-v284="true"]'),
    registeredHref:element.querySelector('[data-anatomy-sprite-v284]')?.getAttribute('data-anatomy-sprite-v284')??null,
    stage:element.querySelector('[data-specimen-stage]')?.getAttribute('data-specimen-stage')??null,
    quantityLabel:element.querySelector('[data-specimen-quantity-v287]')?.textContent??null,
    imageClipPaths:[...element.querySelectorAll('image')].map(image=>image.getAttribute('clip-path')),
    clipPolygons:[...element.querySelectorAll('clipPath')].map(clip=>({id:clip.id,units:clip.getAttribute('clipPathUnits'),points:clip.querySelector('polygon')?.getAttribute('points')})),
    fallbackVisible:[...element.querySelectorAll('[data-anatomy-fallback-v284]')].some(node=>getComputedStyle(node).display!=='none'),
    missingLabel:element.querySelector('[data-specimen-missing-v282]')?.textContent??null,
    mountedFrame:!!element.querySelector('[data-conservation-mounted]'),
  });
  return {cards:[...document.querySelectorAll('[data-specimen-id-v112]')].map(element=>({id:element.getAttribute('data-specimen-id-v112'),...inspect(element)})),
    archive:[...document.querySelectorAll('[data-conservation-reserve-key-v285]')].map(element=>({
      key:element.getAttribute('data-conservation-reserve-key-v285'),...inspect(element),
      reserveMissing:element.querySelector('[data-reserve-missing-v285]')?.textContent??null}))};
}
function Fixture(){
  const [,setSerial]=useState(0);
  useEffect(()=>{repaint=()=>flushSync(()=>setSerial(serial=>serial+1));
    window.huntTrophyConservationV288.ready=true;
    return()=>{repaint=()=>{};window.huntTrophyConservationV288.ready=false;};
  },[]);
  return <main id="conservation-v288">
    <header className="qa-header"><h1>V288 · Dents séparées et mâchoires de référence</h1>
      <p>Proies vaincues et capital de départ contrôlés. Prélèvements, reçus, retour, jobs, marques et sauvegardes utilisent les fonctions de production.</p>
      <div className="qa-controls">
        <button disabled={harvested} onClick={harvest}>Prélever les pièces du scénario</button>
        <button disabled={!harvested||delivered} onClick={deliver}>Déposer à l’atelier</button>
        <button disabled={!delivered} onClick={deliver}>Rejouer le même retour</button>
        <button disabled={!delivered} onClick={()=>record('explicit-save-roundtrip')}>Exporter puis réimporter la campagne</button>
      </div>
      <p data-qa-summary>{model.save.profile.clanMarks} marques · {model.save.inventory.harvestV112.specimens.length} prises à l’atelier · {reloadCount} rechargement(s) navigateur</p>
    </header>
    <div id="native-conservation-panel-v285"><ConservationPanelV112 inventory={model.save.inventory}
      clanMarks={model.save.profile.clanMarks} reducedGore={false} reducedMotion onAction={conserve}/></div>
  </main>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
window.huntTrophyConservationV288={ready:false,snapshot,appearance,
  registrations:()=>HUNT_TROPHY_SPRITE_ART_V284,
  teethNative:async()=>{const scenario=await import('./hunt-trophy-teeth-native-v288.mjs');return scenario.runToothTrophiesNativeV288();},
  // Negative callback replay probes use the same dispatcher as native buttons.
  replayAction:(action,id)=>conserve(action,id)};
