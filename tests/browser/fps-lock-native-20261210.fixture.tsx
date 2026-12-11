import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import HuntCanvas from '../../app/game/HuntCanvas';
import {defaultSave} from '../../app/game/save';
import {createAmengiNativeHuntV1} from '../../app/game/systems/amengiNativeHuntV1';
import {validateHuntCustomLevelV1, type HuntCustomLevelV1} from '../../app/game/systems/huntCustomLevelV1';
import type {MissionDefinition} from '../../app/game/types';

/** Technical authored encounter, outside the campaign and its inventory.
 * Only declarative level data is supplied before mounting the real HuntCanvas.
 * There is no live state setter, seeded lock, damage, death or terminal outcome.
 */
const source=createAmengiNativeHuntV1('AME-P-M01',1);
if(source.errors.length)throw Error(source.errors.join('\n'));
const original=source.level.authoredScene!.actors.find(actor=>actor.disposition==='hostile');
if(!original)throw Error('The authored source must contain a real native hostile actor');
const actor={...structuredClone(original),x:680,y:source.level.world.floorY,moveSpeed:0,
  patrol:{minX:680,maxX:680},facing:-1 as const};
delete actor.enabledAfter;delete actor.boss;
const checkpointId='qa-lock-unvisited-checkpoint',exitId='qa-lock-unvisited-exit';
const mission:MissionDefinition={...source.mission,title:'Atelier technique · ciblage natif',
  subtitle:'Rencontre de contrôle sans campagne ni récompense',
  briefing:'Observer le ciblage natif, son canon et ses outils par les commandes réelles. Aucun objectif ni retour de campagne n’est amorcé.',
  baseRewards:{honor:0,clanMarks:0},codexUnlockIds:[],honorRules:[],
  objectives:[
    {id:checkpointId,label:'Point de contrôle non visité',description:'Objectif volontairement éloigné de cet essai de ciblage.',kind:'scan',required:true,targetCount:1,honorBonus:0},
    {id:exitId,label:'Retour hors du périmètre de l’essai',description:'Aucune réussite n’est injectée ni attendue par cette fixture.',kind:'extract',required:true,targetCount:1,honorBonus:0},
  ]};
const world={...source.level.world,platforms:[],climbables:[],covers:[],hazards:[],trapSockets:[],pits:[],
  routes:source.level.world.routes.map(route=>({...route,waypointIds:source.level.world.surfaces.map(surface=>surface.id)}))};
const level:HuntCustomLevelV1={id:'qa-fps-lock-authored-native-20261210',world,
  backdrop:source.level.backdrop,materials:source.level.materials,
  authoredScene:{missionKey:'qa-fps-lock-native',actors:[actor],props:[],extractionObjectiveId:exitId,
    objectives:[{id:checkpointId,action:'scan',label:'Point de contrôle non visité',
      instruction:'Cet objectif reste éloigné et n’est pas validé par le protocole de ciblage.',requires:[],targetActorIds:[],
      sites:[{id:'qa-lock-far-site',x:world.width-650,y:world.floorY,radius:90,label:'Point de contrôle éloigné'}]}]}};
const errors=validateHuntCustomLevelV1(level,{missionId:mission.id,recoverCount:0,checkpointCount:3,waveIds:[]});
const save=defaultSave('2026-12-10T20:00:00.000Z');
const metadata=Object.freeze({kind:'technical-authored-native-encounter',sourceMission:'AME-P-M01',
  originalActor:structuredClone(original),actor:structuredClone(actor),level:structuredClone(level),errors,
  declaredOverrides:'Flat supported floor; one existing hostile source at x680 with stationary authored patrol, initially active instead of retaining the source mission objective gate. Native health/damage/controller/sprite retained. No source campaign progress, live mutation or reward.',
  campaignScope:'Not AmengiCampaignV1, ClanWarOperationsV115 or GameClient progression. The default loadout is technical initial input, not a loot grant.'});
Object.assign(window,{__fpsLockNativeFixture:metadata});

function Fixture(){
  const [entered,setEntered]=useState(false),[outcome,setOutcome]=useState('');
  if(errors.length)return <pre data-fps-lock-fixture-errors>{errors.join('\n')}</pre>;
  return <main data-fps-lock-native-fixture>
    <style>{'body{margin:0;background:#0a0c0f;color:#eef6ef;font:14px system-ui}*{box-sizing:border-box}'}</style>
    {!entered?<section><h1>Atelier technique de ciblage natif</h1><p>Une rencontre authored, sans campagne, inventaire attribué ni récompense. L’adversaire et ses pixels proviennent du parcours Amengi existant.</p><button onClick={()=>setEntered(true)}>Entrer dans l’essai natif</button></section>:
      <HuntCanvas mission={mission} customLevel={level} encounterRun={1} loadout={save.loadout}
        inventory={save.inventory} appearance={save.appearance} difficulty={save.settings.difficultyId}
        controlBindings={save.settings.controlBindings} huntAccessibility={save.settings.huntAccessibility}
        reducedGore={true} screenShake={false} highContrastVision={false}
        onFinish={result=>setOutcome(result.outcome)} onAbort={result=>setOutcome(result.outcome)} />}
    <output data-fps-lock-native-outcome>{outcome}</output>
  </main>;
}
createRoot(document.getElementById('root')!).render(<Fixture/>);
