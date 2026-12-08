"use client";
/* eslint-disable @next/next/no-img-element -- authored alpha sprites from the game's actual V22/V17 ship kit */

import { useCallback, useEffect, useRef, useState } from "react";
import type { ShipInteriorPlanV5 } from "./systems/shipInteriorPlanV5";
import type { HuntTerrainPrimitiveV1 } from "./systems/huntCustomLevelV1";
import type { ShipBoardingTerrainSnapshotV12 } from "./systems/shipBoardingContinuityV12";
import { isShipId, shipTopAssetPath, shipForId, type ShipId } from "./shipCatalogue";
import { shipBoardingFixtureArtV5 } from "./shipBoardingInteriorArtV5";
import {
  createShipEscapeV9, shipEscapeGatesV9,
  stepShipEscapeV9, type ShipBoardingApproachV9, type ShipEscapeStateV9, type ShipReturnModeV10,
} from "./systems/shipBoardingEscapeV9";
import { shipEscapeCrewContactsV10 } from "./systems/shipEscapeCrewV10";
import { shipEscapeLineOfSightV13 } from "./systems/shipEscapeBulkheadVisionV13";
import { shipEscapeLiftPassagesV11 } from "./systems/shipEscapeDeckV11";
import { shipElevatorFrameV8 } from "./systems/shipElevatorCabinV8";
import styles from "./ShipBoardingEscapeV9.module.css";

type Phase = "escape" | "detonation" | "departure" | "failed";
const keys = ["left","right","sprint","crouch","cloak","interact"] as const;
const EMPTY_ESCAPE_PRIMITIVES_V10:readonly HuntTerrainPrimitiveV1[]=Object.freeze([]);
type Key = typeof keys[number];

/**
 * Actual sideways return through the generated enemy ship after sabotaging
 * its reactor. The clock, guards, alarm, hull breaches, pressure, override
 * panels and health belong to pure V9 rules; this is only their live viewport.
 * Post-escape cinematic is original code art, not footage from any film.
 */
export default function ShipBoardingEscapeV9({
  plan,approach,mode="sabotage",pressurePrimitives=EMPTY_ESCAPE_PRIMITIVES_V10,
  initialTerrainV12=null,personalShipId=null,onComplete,reducedMotion=false,
  interactButton=1,cloakButton=3,
}:{
  plan:ShipInteriorPlanV5;
  approach:ShipBoardingApproachV9;
  mode?:ShipReturnModeV10;
  pressurePrimitives?:readonly HuntTerrainPrimitiveV1[];
  /** Scene-local snapshot of native HuntCanvas terrain, never a second save. */
  initialTerrainV12?:ShipBoardingTerrainSnapshotV12|null;
  /** Only the actual acquired V159 hull (never enemy ship or historical prop). */
  personalShipId?:ShipId|null;
  onComplete:(result:{escaped:boolean;secondsLeft:number;alarmCount:number})=>void;
  reducedMotion?:boolean;
  interactButton?:number;
  cloakButton?:number;
}){
  const [game,setGame]=useState<ShipEscapeStateV9>(()=>createShipEscapeV9(plan,approach,mode,pressurePrimitives,initialTerrainV12));
  const gameRef=useRef(game);
  const [phase,setPhase]=useState<Phase>("escape");
  const phaseRef=useRef<Phase>("escape");
  const [warning,setWarning]=useState<string|null>(null);
  const [finishedCinema,setFinishedCinema]=useState(false);
  const [personalHullImageFailed,setPersonalHullImageFailed]=useState(false);
  const filmClock=useRef(0);
  const input=useRef<Record<Key,boolean>>({left:false,right:false,sprint:false,crouch:false,cloak:false,interact:false});
  const root=useRef<HTMLElement>(null);
  const stage=useRef<HTMLDivElement>(null);
  const [viewport,setViewport]=useState(920);
  const reported=useRef(false);
  useEffect(()=>{
    root.current?.focus({preventScroll:true});
    const measure=()=>setViewport(Math.max(320,stage.current?.clientWidth??920));
    measure();window.addEventListener("resize",measure);
    return ()=>window.removeEventListener("resize",measure);
  },[]);
  const report=useCallback((escaped:boolean)=>{
    if(reported.current)return;
    reported.current=true;
    onComplete({escaped,secondsLeft:escaped?Math.max(.1,Math.round(gameRef.current.secondsLeft*10)/10):0,
      alarmCount:gameRef.current.alarmCount});
  },[onComplete]);
  useEffect(()=>{
    let frame=0,last=0;
    const advance=(now:number)=>{
      const dt=last?Math.min(.08,(now-last)/1000):0;
      last=now;
      if(phaseRef.current==="escape"&&dt>0){
        const pad=typeof navigator!=="undefined"?navigator.getGamepads?.()[0]:null;
        let move=Number(input.current.right)-Number(input.current.left);
        if(pad?.connected){
          const stick=pad.axes[0]??0;
          if(Math.abs(stick)>.3)move=stick;
        }
        const sprint=input.current.sprint||!!pad?.buttons[7]?.pressed;
        const interact=input.current.interact||!!pad?.buttons[interactButton]?.pressed;
        const crouch=input.current.crouch||!!pad?.buttons[0]?.pressed;
        const cloak=input.current.cloak||!!pad?.buttons[cloakButton]?.pressed;
        const result=stepShipEscapeV9(gameRef.current,{move,sprint,interact,crouch,cloak},dt,plan,pressurePrimitives);
        gameRef.current=result.state;
        setGame(result.state);
        setWarning(result.warning);
        if(result.completed){
          phaseRef.current=result.state.status==="escaped"?(mode==="intact"?"departure":"detonation"):"failed";
          setPhase(phaseRef.current);
          input.current={left:false,right:false,sprint:false,crouch:false,cloak:false,interact:false};
        }
      }else if(phaseRef.current==="detonation"||phaseRef.current==="departure"){
        filmClock.current=Math.min(4.5,filmClock.current+dt);
        if(filmClock.current>=4.5)setFinishedCinema(true);
      }
      frame=requestAnimationFrame(advance);
    };
    frame=requestAnimationFrame(advance);
    return ()=>cancelAnimationFrame(frame);
  },[plan,interactButton,cloakButton,mode,pressurePrimitives]);
  const keyOf=(raw:string):Key|null=>{
    const k=raw.toLowerCase();
    if(["arrowleft","q","a"].includes(k))return "left";
    if(["arrowright","d"].includes(k))return "right";
    if(k==="shift")return "sprint";
    if(["c","control"].includes(k))return "crouch";
    if(k==="f")return "cloak";
    if(["e","enter"," "].includes(k))return "interact";
    return null;
  };
  const setControl=(name:Key,pressed:boolean)=>{input.current[name]=pressed;};
  const cameraX=Math.max(0,Math.min(Math.max(0,plan.width-viewport),game.x-viewport*.37));
  const arming=game.status==="arming";
  const gates=shipEscapeGatesV9(plan);
  const guards=shipEscapeCrewContactsV10(plan,game.elapsed,approach,game.alarm);
  const liftStationsV11=shipEscapeLiftPassagesV11(plan,pressurePrimitives,
    game.startingX,game.shuttleX);
  const confirmedHull=isShipId(personalShipId)?personalShipId:null;
  const confirmedHullName=confirmedHull?shipForId(confirmedHull).name:"Navette du chasseur";
  const repairPads=pressurePrimitives.flatMap(primitive=>{
    if(primitive.kind!=="vacuum-leak")return [];
    const plate=pressurePrimitives.find(item=>
      item.kind==="pressure-plate"&&item.id===primitive.sealPlateId);
    return plate?[{
      id:primitive.id,
      x:plate.x+plate.width/2,
      patched:game.sealedLeakTimesV10[primitive.id]!==undefined,
    }]:[];
  });

  return <section ref={root} tabIndex={0} className={styles.root}
    data-ship-escape-v9={phase} data-approach={approach} data-return-mode-v10={mode}
    onKeyDown={event=>{const key=keyOf(event.key);if(!key)return;
      event.preventDefault();event.stopPropagation();setControl(key,true);}}
    onKeyUp={event=>{const key=keyOf(event.key);if(!key)return;
      event.preventDefault();event.stopPropagation();setControl(key,false);}}
    onBlur={event=>{
      if(!event.currentTarget.contains(event.relatedTarget as Node|null))
        input.current={left:false,right:false,sprint:false,crouch:false,cloak:false,interact:false};
    }}>
    <header className={styles.header}>
      <strong>{phase==="escape"?(mode==="intact"?"RETOUR AU VAISSEAU PERSONNEL":
        arming?"ARMER LE RÉACTEUR — ACCÈS AUX COMMANDES":"SABOTAGE — ÉVACUATION DU NAVIRE"):
        phase==="detonation"?"EXTRACTION CONFIRMÉE":
        phase==="departure"?"DÉPART CONFIRMÉ — COQUE ENNEMIE ÉPARGNÉE":"ÉVACUATION ÉCHOUÉE"}</strong>
      <span>{approach==="furtif"?"Approche discrète":"Assaut frontal"}
        {phase==="escape"?(mode==="intact"?" · aucune charge posée":arming?" · pose de surcharge":" · T−"+Math.ceil(game.secondsLeft)+"s"):""}</span>
    </header>
    {phase==="escape"&&<>
      <div className={styles.status} aria-live="off">
        <span>{mode==="intact"?"Coque ennemie laissée intacte":arming?"Surcharge non amorcée":"Réacteur T−"+Math.ceil(game.secondsLeft)+" s"}</span>
        <span>Intégrité {Math.ceil(game.health)}%</span>
        <span data-ship-pressure-v10>Pression locale {game.pressurePercentV10}%</span>
        <span>Alerte {Math.ceil(game.alarm)}%</span>
        <span data-evac-guards-v10>Patrouilles {guards.length}</span>
        <span>Endurance {Math.ceil(game.stamina)}%</span>
        <span data-wrist-cloak-v14={game.cloakedV14}>
          Camouflage {game.cloakedV14?"ACTIF":"INACTIF"} · charge {Math.ceil(game.cloakChargeV14)}%
        </span>
        {liftStationsV11.length>0&&<span data-ship-deck-v11>
          Pont {game.deckV11} · {game.completedLiftIdsV11.length}/{liftStationsV11.length} cabine(s)
        </span>}
      </div>
      <div ref={stage} className={styles.stage} role="img"
        aria-label="Coursives du navire saboté : retour en deux dimensions au sas de la navette vers la gauche.">
        <div className={styles.world} style={{width:plan.width,
          transform:"translateX(-"+cameraX+"px)"}}>
          {plan.rooms.map(room=><div key={room.id} className={styles.room}
            data-room={room.kind} data-pressure={room.atmosphere}
            style={{left:room.startX,width:room.width}}>
            <span className={styles.roomTitle}>{room.title}</span>
            <span className={styles.roomDetail}>{room.deckLevel} // {room.atmosphere}</span>
          </div>)}
          {arming&&<div className={styles.reactorConsole}
            data-reactor-overload-v9 style={{left:game.startingX+42}}>
            <span>RÉACTEUR</span><strong>{Math.ceil(game.armingSeconds/(
              approach==="furtif"?2.8:1.9)*100)}%</strong>
          </div>}
          {plan.fixtures.map(fixture=>{
            const art=shipBoardingFixtureArtV5(fixture.kind);
            return art&&<img key={fixture.id} className={styles.asset}
              src={art.path} alt="" aria-hidden="true"
              data-escape-ship-fixture={fixture.kind}
              style={{
                left:fixture.x, top:(fixture.y/720*100)+"%",
                width:fixture.width, height:(fixture.height/720*100)+"%",
              }} />;
          })}
          {liftStationsV11.map(lift=><div key={lift.id}
            className={styles.deckLiftV11}
            data-deck-lift-v11={lift.id}
            data-lift-completed={game.completedLiftIdsV11.includes(lift.id)}
            data-lift-active={game.activeLiftIdV11===lift.id}
            data-lift-stop={shipElevatorFrameV8(lift,624,game.elapsed).phase}
            style={{left:lift.x-18,width:lift.width+36}}>
            <span className={styles.liftRailV11}/>
            <span className={styles.liftCabinV11}
              style={{bottom:Math.round(
                shipElevatorFrameV8(lift,624,game.elapsed).progress*140)+"px"}}/>
            <strong>{lift.from.toUpperCase()} → {lift.to.toUpperCase()}</strong>
            <small>{game.completedLiftIdsV11.includes(lift.id)
              ?"PASSAGE EFFECTUÉ":game.activeLiftIdV11===lift.id
              ?"DESCENTE EN COURS":shipElevatorFrameV8(lift,624,game.elapsed).phase==="upper-stop"
              ?"INTERAGIR POUR EMBARQUER":"ATTENDRE L'ÉTAGE HAUT"}</small>
          </div>)}
          {repairPads.map(item=><div key={item.id} className={styles.pressureRepair}
            data-pressure-repair-v10={item.id}
            data-patched={item.patched}
            style={{left:item.x-30}}>
            <span>{item.patched?"PRESSION STABILISÉE":"FUITE · VANNE"}</span>
            {game.activeRepairIdV10===item.id&&
              <i style={{width:Math.min(100,game.repairSecondsV10/1.35*100)+"%"}}/>}
          </div>)}
          <div className={styles.shuttle} style={{left:game.shuttleX-50}}>
            <span>◀ TON VAISSEAU</span>
          </div>
          {gates.filter(gate=>!game.openedGateIds.includes(gate.id)).map(gate=>
            <div className={styles.gate} key={gate.id} data-escape-gate={gate.id}
              style={{left:gate.x-13}}>
              <span>SAS</span>
              <i style={{height:(game.activeGateId===gate.id?
                game.overrideSeconds/gate.overrideSeconds:0)*100+"%"}}/>
            </div>)}
          {guards.map(guard=><div className={styles.guard} key={guard.id}
            data-guard-doctrine-v10={guard.doctrine}
            data-reinforcement-v10={guard.reinforcement}
            data-occluded-v13={!shipEscapeLineOfSightV13(
              plan,game.openedGateIds,guard.x,game.x,
            ).clear}
            style={{left:guard.x}} aria-hidden="true"
            title={guard.label}><span/><i/></div>)}
          <div className={styles.yautja}
            style={{left:game.x,bottom:game.activeLiftIdV11
              ? 25+game.liftProgressV11*140:25}}
            data-running={game.stamina<99} data-crouch={input.current.crouch}
            data-cloaked-v14={game.cloakedV14} aria-hidden="true">
            <span className={styles.head}/><span className={styles.torso}/>
            <span className={styles.legs}/>
          </div>
        </div>
      </div>
      <p className={styles.help}>{mode==="intact"
        ? "Rejoins réellement ta navette sans saboter la coque. Marche discrètement : C / Ctrl pour te baisser, F pour activer le camouflage optique, Maj pour courir. E force un sas, colmate une fuite ou embarque dans une cabine à l'étage supérieur : l'alerte et les blessures restent possibles."
        : arming
        ? "Maintiens d'abord E / Interagir au cœur du réacteur pour amorcer la surcharge. Le chrono ne démarre qu'après la pose."
        : "Rejoins ta navette à gauche avant la destruction. ←/→ ou Q/D : marcher, C : se baisser, F : camouflage optique, Maj : sprinter. Maintiens E à un sas, à une vanne de fuite, ou dans une vraie cabine lorsque son étage supérieur est ouvert. Les cabines descendent entre les ponts."}</p>
      <div className={styles.controls}>
        {keys.map(name=><button type="button" key={name}
          aria-label={{left:"Marcher vers la gauche",right:"Marcher vers la droite",
            sprint:"Courir",crouch:"Avancer accroupi",cloak:"Basculer le camouflage optique",
            interact:"Interagir : sas, vanne ou cabine"}[name]}
          onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);
            setControl(name,true);root.current?.focus({preventScroll:true});}}
          onPointerUp={()=>setControl(name,false)}
          onPointerCancel={()=>setControl(name,false)}
          onLostPointerCapture={()=>setControl(name,false)}>
          {{left:"←",right:"→",sprint:"SPRINT",crouch:"BAS",cloak:"CAMO",interact:"SAS"}[name]}
        </button>)}
      </div>
      {warning&&<p className={styles.warning} role="status">{warning}</p>}
      {mode==="intact"?<p className={styles.warning} role="status">
        Retour non chronométré : plus le bruit attire de gardes, plus le retrait devient dangereux.
      </p>:arming?
        <progress className={styles.timer} value={game.armingSeconds}
          max={approach==="furtif"?2.8:1.9} aria-label="Armement de la surcharge du réacteur"/>:
        <progress className={styles.timer} value={game.secondsLeft} max={game.totalSeconds}
          aria-label="Compte à rebours avant l'explosion"/>}
    </>}
    {(phase==="detonation"||phase==="departure")&&<div className={styles.cinematic}
      data-boarding-explosion-v9={mode==="sabotage"} data-return-intact={mode==="intact"}
      data-reduced-motion={reducedMotion}>
      <div className={styles.stars}/>
      <div className={styles.enemyShip}><span className={styles.bridge}/></div>
      {mode==="sabotage"&&<div className={styles.blast}/>}
      <div className={styles.playerShuttle} data-personal-hull-v10={confirmedHull??"unidentified"}
        aria-label={"Départ à bord de "+confirmedHullName}>
        {confirmedHull&&!personalHullImageFailed&&
          <img src={shipTopAssetPath(confirmedHull)} alt=""
            className={styles.personalHullArtV10} onError={()=>setPersonalHullImageFailed(true)}/>}
      </div>
      <div className={styles.cinematicCaption}>{mode==="intact"
        ?"RETOUR CONFIRMÉ · COQUE ENNEMIE PRÉSERVÉE"
        :"DÉTONATION CONFIRMÉE · LA NAVETTE QUITTE LA ZONE"}</div>
      <div className={styles.ending}>
        <p>{mode==="intact"
          ? "Le chasseur s'est retiré par les vrais sas et rejoint "+confirmedHullName+". La coque ennemie est laissée intacte et aucun transfert de propriété n'est accordé."
          : "Le navire ennemi se disloque. Tu t'es extrait à bord de ta navette avant l'onde de choc. Aucun vaisseau adverse n'est attribué au joueur."}</p>
        <button type="button" data-ship-escape-v9-success
          disabled={!finishedCinema} onClick={()=>report(true)}>
          {finishedCinema?"Regagner le vaisseau personnel":mode==="intact"?"Départ de la navette…":"Explosion en cours…"}
        </button>
      </div>
    </div>}
    {phase==="failed"&&<div className={styles.failure}>
      <h2>{mode==="sabotage"&&game.status==="expired"?
        "La surcharge s'est déclenchée avant le retour":
        "Le chasseur est hors combat dans les coursives"}</h2>
      <p>L'extraction principale a échoué : aucune victoire, prime ou propriété n'est attribuée.
        Ce résultat est un échec de chasse et non une mort canonique automatiquement imposée
        au personnage de campagne. Le système de récupération est encore à développer.</p>
      <button type="button" data-ship-escape-v9-failed onClick={()=>report(false)}>
        Consigner la perte de bord
      </button>
    </div>}
  </section>;
}
