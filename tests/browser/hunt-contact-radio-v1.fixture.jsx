import {useLayoutEffect,useRef,useState} from "react";
import {createRoot} from "react-dom/client";
import HuntCanvas,{__contactRadioNativeV1 as native} from "hunt-contact-native-v1";
import {defaultSave} from "../../app/game/save";
import {MISSION_BY_ID} from "../../app/game/data";

const save=defaultSave("2026-12-10T00:00:00.000Z");
const mission=MISSION_BY_ID["jungle-vey"];
const audit={runtime:null,old:null,mounts:0,events:[],lastKey:"",persisted:0};
window.__contactRadioQaV1=audit;
function summary(g){
 return {elapsed:g.elapsed,paused:g.paused,phase:g.phase,
  player:{x:g.player.x,y:g.player.y},
  network:JSON.parse(JSON.stringify(g.contactRadioV1)),
  brains:Object.fromEntries(["radio-A","radio-B","radio-C","radio-D"].map(id=>[id,g.aiBrains[id]?{
    mode:g.aiBrains[id].mode,lostContactSeconds:g.aiBrains[id].lostContactSeconds,
    lastKnownTarget:g.aiBrains[id].lastKnownTarget}:null]))};
}
function Fixture(){
 const [generation,setGeneration]=useState(0),[snapshot,setSnapshot]=useState(null);
 const resume=useRef(null);
 useLayoutEffect(()=>{
  window.__onContactRadioMountV1=handle=>{
   audit.runtime=handle;audit.mounts++;
   if(resume.current)return;
   const g=handle.game;
   // Declared four-post fixture: ordinary native human actors, flat local
   // terrain and zero damage. This does not represent a played campaign.
   g.world={...g.world,platforms:[],hazards:[],covers:[],climbables:[]};
   g.enemies=[1230,1450,1670,2060].map((x,i)=>native.makeEnemy("radio-"+["A","B","C","D"][i],
     "rifle-soldier",mission.id,x,g.world.width,100,0,0,1,1));
   g.enemies.forEach((enemy,i)=>{enemy.facing=i===0?-1:1;});
   g.spawnedWaves=new Set(mission.enemyWaves.map(w=>w.id));
   g.boss.active=false;g.scanNodes=[];g.recoveryNodes=[];
   Object.assign(g.player,{x:1100,y:g.world.floorY-g.player.height,
    previousY:g.world.floorY-g.player.height,velocityX:0,velocityY:0,
    grounded:true,climbing:false,climbZoneId:null,cloaked:false});
  };
  window.__onContactRadioTickV1=game=>{
   const s=summary(game),key=JSON.stringify(s.network.messages.map(m=>[m.id,m.dueAt,m.receivedAt,m.acknowledgedAt]));
   if(key!==audit.lastKey){audit.lastKey=key;audit.events.push(s);if(audit.events.length>32)audit.events.shift();}
  };
  audit.read=()=>audit.runtime?summary(audit.runtime.game):null;
  audit.old=()=>audit.previous?{alive:audit.previous.alive,elapsed:audit.previous.game.elapsed}:null;
  return()=>{delete window.__onContactRadioMountV1;delete window.__onContactRadioTickV1;};
 },[]);
 function remount(){
  const g=audit.runtime.game;
  const candidate=native.serializeActiveHuntCheckpoint(native.captureCheckpoint(g,"resume"),g.nextCheckpointIndex);
  if(!candidate||!native.deserializeActiveHuntCheckpoint(candidate))throw Error("Native checkpoint refused");
  localStorage.setItem("qa-contact-radio-v1",JSON.stringify(candidate));
  const stored=JSON.parse(localStorage.getItem("qa-contact-radio-v1"));
  if(!native.deserializeActiveHuntCheckpoint(stored))throw Error("Stored native checkpoint refused");
  resume.current=stored;audit.previous=audit.runtime;setSnapshot(stored);setGeneration(n=>n+1);
 }
 return <main><h1>Radio locale · hôte HuntCanvas réel</h1>
  <p>Recette déclarée : quatre gardes humains natifs dont un au-delà du premier contact, terrain plat et dégâts nuls. Les décisions, transmissions, horloges et reprises sont celles du jeu. Aucune campagne entière ni fidélité artistique qualifiée.</p>
  <button type="button" onClick={remount}>Recharger le point natif</button>
  <HuntCanvas key={generation} mission={mission} encounterRun={101}
   loadout={save.loadout} inventory={save.inventory} appearance={save.appearance}
   difficulty={save.settings.difficultyId} controlBindings={save.settings.controlBindings}
   huntAccessibility={save.settings.huntAccessibility} reducedGore={true} screenShake={false}
   highContrastVision={false} explorationProgress={save.exploration} resumeSnapshot={snapshot}
   onFinish={()=>{}} onAbort={()=>{}} onPersistHunt={()=>{audit.persisted++;}}
   onSuspendHunt={()=>{audit.persisted++;}}/>
 </main>;
}
createRoot(document.getElementById("root")).render(<Fixture/>);
