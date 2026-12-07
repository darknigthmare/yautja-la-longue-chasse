"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { StationRoomSpecV6, StationRoomV6 } from "./systems/spaceStationPortV6";
import { stationServicesInRoomV7, stationServiceInReachV7 } from "./systems/stationRoomServicesV7";
import {
  residentsInStationRoomV8, residentPositionV8, residentInConversationRangeV8,
} from "./systems/stationResidentsV8";
import {
  stationWalkSpawnV7, stationWalkStepV7, stationRoomDoorsV7,
  stationRoomObstaclesV7, stationWalkCanEnterV7, stationWalkNearV7,
  stationWalkRouteV7, STATION_INTERIOR_BOUNDS_V7,
  type StationWalkPointV7,
} from "./systems/stationInteriorTraversalV7";
import styles from "./StationInteriorTraverseV7.module.css";

/**
 * Player-controlled intra-room locomotion with keyboard, gamepad and touch.
 * The station-move action is invoked ONLY within an adjacent door's radius.
 * Room/visited is saved through V159, while local x/y resets on room entry.
 */
export default function StationInteriorTraverseV7({
  room, rooms, stationId, completedServiceIds, disabled, onEnterRoom, onCounterNearChange, onPositionChange, onServicesNearChange,
}:{
  room: StationRoomSpecV6; rooms: readonly StationRoomSpecV6[];
  stationId:string; completedServiceIds:readonly string[]; disabled: boolean;
  onEnterRoom:(roomId:StationRoomV6, point:StationWalkPointV7)=>void;
  onCounterNearChange?: (near:boolean)=>void;
  onPositionChange?: (point:StationWalkPointV7)=>void;
  onServicesNearChange?: (ids:readonly string[])=>void;
}) {
  const [position,setPosition]=useState<StationWalkPointV7>(stationWalkSpawnV7);
  const positionRef=useRef<StationWalkPointV7>(stationWalkSpawnV7());
  const [facing,setFacing]=useState<"left"|"right">("right");
  const [guidance,setGuidance]=useState<string|null>(null);
  const [residentSeconds,setResidentSeconds]=useState(0);
  const [speakingTo,setSpeakingTo]=useState<string|null>(null);
  const lastResidentPaint=useRef(0);
  const residentElapsed=useRef(0);
  const autoRoute=useRef<StationWalkPointV7[]>([]);
  const keys=useRef(new Set<string>());
  const stage=useRef<HTMLDivElement>(null);
  const counterPrevious=useRef(false);
  const servicesPrevious=useRef("");
  const obstacles=useMemo(()=>stationRoomObstaclesV7(room.id),[room.id]);
  const doors=useMemo(()=>stationRoomDoorsV7(room,rooms),[room,rooms]);
  const services=useMemo(()=>stationServicesInRoomV7(stationId,room.id),[stationId,room.id]);
  const residents=useMemo(()=>residentsInStationRoomV8(stationId,room.id),[stationId,room.id]);
  const activeResident=residents.find(resident=>resident.id===speakingTo)??null;
  useEffect(()=>{
    const start=stationWalkSpawnV7();
    positionRef.current=start;
    setPosition(start);
    onPositionChange?.(start);
    // After a confirmed room transition the keyboard may control walking
    // immediately, without clicking the floor or moving page scroll.
    if (!disabled) stage.current?.focus({preventScroll:true});
    keys.current.clear();
    autoRoute.current=[];
    setGuidance(null);
    setSpeakingTo(null);
    lastResidentPaint.current=0;
    residentElapsed.current=0;
    setResidentSeconds(0);
    counterPrevious.current=false;
    onCounterNearChange?.(false);
    servicesPrevious.current="";
    onServicesNearChange?.([]);
  },[room.id,disabled,onCounterNearChange,onPositionChange,onServicesNearChange]);
  useEffect(()=>{
    if(disabled||speakingTo){keys.current.clear();return;}
    let frame=0,last=0;
    const animate=(now:number)=>{
      const dt=last?Math.min(.08,(now-last)/1000):0;
      last=now;
      residentElapsed.current+=dt;
      // Ambient residents do not simulate while the station view is disabled
      // or a dialogue is open. A 5 Hz pose refresh is enough for CSS motion.
      if(now-lastResidentPaint.current>=200){
        lastResidentPaint.current=now;
        setResidentSeconds(residentElapsed.current);
      }
      const pressed=keys.current;
      let x=Number(pressed.has("right"))-Number(pressed.has("left"));
      let y=Number(pressed.has("down"))-Number(pressed.has("up"));
      const pad=typeof navigator!=="undefined"?navigator.getGamepads?.()[0]:null;
      if(pad?.connected){
        const dx=pad.axes[0]??0,dy=pad.axes[1]??0;
        if(Math.abs(dx)>.25)x=dx;
        if(Math.abs(dy)>.25)y=dy;
      }
      if(x!==0||y!==0){
        autoRoute.current=[];
        const moved=stationWalkStepV7(positionRef.current,{x,y},dt,obstacles);
        positionRef.current=moved;
        onPositionChange?.(moved);
        setPosition(moved);
        if(x<-.15)setFacing("left");
        if(x>.15)setFacing("right");
      } else if(autoRoute.current.length){
        const next=autoRoute.current[0];
        const previous=positionRef.current;
        const dx=next.x-previous.x,dy=next.y-previous.y;
        const distance=Math.hypot(dx,dy);
        if(distance<3){
          autoRoute.current.shift();
        } else {
          const duration=Math.min(dt,distance/STATION_INTERIOR_BOUNDS_V7.speed);
          const moved=stationWalkStepV7(previous,{x:dx,y:dy},duration,obstacles);
          positionRef.current=moved;
          setPosition(moved);
          if(Math.hypot(moved.x-next.x,moved.y-next.y)<3)
            autoRoute.current.shift();
          if(dx<-.15)setFacing("left");
          if(dx>.15)setFacing("right");
        }
      }
      frame=requestAnimationFrame(animate);
    };
    frame=requestAnimationFrame(animate);
    return ()=>cancelAnimationFrame(frame);
  },[disabled,obstacles,speakingTo]);

  const counterNear=room.id==="market"&&stationWalkNearV7(position,{x:360,y:261},43);
  useEffect(()=>{
    onPositionChange?.(position);
    const nearby=services.filter(service=>stationServiceInReachV7(service,position)).map(item=>item.id);
    const nearKey=nearby.join("|");
    if(nearKey!==servicesPrevious.current){
      servicesPrevious.current=nearKey;
      onServicesNearChange?.(nearby);
    }
    if(counterNear!==counterPrevious.current){
      counterPrevious.current=counterNear;
      onCounterNearChange?.(counterNear);
    }
  },[counterNear,position,onCounterNearChange,onPositionChange,onServicesNearChange,services]);
  const parseKey=(name:string):"up"|"down"|"left"|"right"|null=>{
    const k=name.toLowerCase();
    if(["arrowleft","a","q"].includes(k))return "left";
    if(["arrowright","d"].includes(k))return "right";
    if(["arrowup","w","z"].includes(k))return "up";
    if(["arrowdown","s"].includes(k))return "down";
    return null;
  };
  const pointer=(movement:"up"|"down"|"left"|"right",pressed:boolean)=>{
    if(disabled||speakingTo)return;
    if(pressed){keys.current.add(movement);autoRoute.current=[];setGuidance(null);}
    else keys.current.delete(movement);
  };
  const reachable=(target:StationRoomV6)=>
    !disabled&&!speakingTo&&stationWalkCanEnterV7(room,target,positionRef.current,rooms);
  const useDoor=(target:StationRoomV6)=>{
    if(disabled||speakingTo)return;
    if(reachable(target)){
      autoRoute.current=[];
      setGuidance(null);
      onEnterRoom(target,positionRef.current);
      return;
    }
    const door=doors.find(item=>item.target===target);
    if(!door)return;
    const route=stationWalkRouteV7(positionRef.current,door,obstacles);
    autoRoute.current=route;
    setGuidance(route.length
      ? "Approche assistée vers "+door.label+" ; confirme l'entrée au sas une fois à portée."
      : "Aucun trajet praticable vers ce passage ; déplace-toi manuellement.");
    stage.current?.focus({preventScroll:true});
  };

  const talkToResident=(id:string)=>{
    const resident=residents.find(entry=>entry.id===id);
    if(!resident||disabled)return;
    if(residentInConversationRangeV8(resident,residentSeconds,positionRef.current)){
      setSpeakingTo(id);
      autoRoute.current=[];
      keys.current.clear();
      setGuidance(null);
    } else {
      const current=residentPositionV8(resident,residentSeconds);
      const route=stationWalkRouteV7(positionRef.current,current,obstacles);
      autoRoute.current=route;
      setGuidance(route.length
        ? "Approche assistée vers "+resident.name+" ; reparle-lui une fois à portée."
        : "Aucun chemin praticable vers ce personnage.");
      stage.current?.focus({preventScroll:true});
    }
  };

  return <section className={styles.root} data-station-walk-v7={room.id}>
    <div ref={stage} className={styles.stage} tabIndex={0} role="group"
      aria-label={"Explorer à pied le compartiment "+room.label}
      onKeyDown={event=>{
        const direction=parseKey(event.key);
        if(!direction||disabled||speakingTo)return;
        event.preventDefault();event.stopPropagation();
        keys.current.add(direction);
        autoRoute.current=[];
        setGuidance(null);
      }}
      onKeyUp={event=>{
        const direction=parseKey(event.key);
        if(!direction)return;
        event.preventDefault();event.stopPropagation();
        keys.current.delete(direction);
      }}
      onBlur={()=>keys.current.clear()}>
      <div className={styles.roof}><strong>{room.label}</strong><small>{room.id.toUpperCase()} // station sécurisée</small></div>
      <div className={styles.backWall}/>
      <div className={styles.floor}/>
      <div className={styles.grid}>
        {obstacles.map(item=><span key={item.id} className={styles.obstacle}
          data-obstacle={item.type}
          style={{left:(item.x/720*100)+"%",top:(item.y/400*100)+"%",
            width:(item.width/720*100)+"%",height:(item.height/400*100)+"%"}}>
          {item.type==="reactor"?"◉":item.type==="console"?"▤":item.type==="trophy"?"◇":"▣"}
        </span>)}
        {doors.map(door=><button key={door.target} type="button"
          data-stage-door={door.target} className={styles.door}
          style={{left:(door.x/720*100)+"%",top:(door.y/400*100)+"%"}}
          aria-label={(reachable(door.target)?"Entrer dans ":"Marcher vers ")+door.label}
          disabled={disabled}
          onClick={()=>useDoor(door.target)}>
          <span className={styles.doorGlyph}>◈</span>
          <span className={styles.doorLabel}>{door.label}</span>
        </button>)}
        {services.map(service=><span key={service.id} className={styles.service}
          data-station-service-beacon={service.id}
          data-completed={completedServiceIds.includes(service.id)}
          style={{left:(service.position.x/720*100)+"%",
            top:(service.position.y/400*100)+"%"}} aria-hidden="true">
          {completedServiceIds.includes(service.id)?"✓":service.kind==="repair"?"⚙":"◇"} {service.title}
        </span>)}
        {residents.map(resident=>{
          const pose=residentPositionV8(resident,residentSeconds);
          const near=residentInConversationRangeV8(resident,residentSeconds,position);
          return <button type="button" key={resident.id}
            data-station-resident={resident.id} data-resident-look={resident.look}
            data-resident-walking={pose.walking} data-facing={pose.facing}
            className={styles.resident}
            style={{left:(pose.x/720*100)+"%",top:(pose.y/400*100)+"%"}}
            aria-label={(near?"Parler à ":"Approcher ")+resident.name}
            disabled={disabled}
            onClick={()=>talkToResident(resident.id)}>
            <span className={styles.residentHead} aria-hidden="true"/>
            <span className={styles.residentBody} aria-hidden="true"/>
            <span className={styles.residentName}>{resident.name}</span>
          </button>;
        })}
        {room.id==="market"&&<span className={styles.vendor}
          style={{left:"50%",top:"63%"}} aria-hidden="true">
          Comptoir {counterNear?"· À PORTÉE":"· APPROCHER"}
        </span>}
        <div className={styles.hunter} data-figure="yautja" data-facing={facing}
          style={{left:(position.x/720*100)+"%",top:(position.y/400*100)+"%"}}
          aria-hidden="true">
          <span className={styles.dreads}/><span className={styles.mask}/>
          <span className={styles.torso}/><span className={styles.legs}/>
          <span className={styles.plasmaCaster}/>
        </div>
      </div>
    </div>
    <p className={styles.help}>Déplace le Yautja avec les flèches, ZQSD/WASD, une manette ou les commandes tactiles.
      Approche une porte avant d'entrer. Tu peux aussi toucher son nom pour marcher jusqu'à elle,
      puis confirmer l'entrée. La position exacte n'est pas un checkpoint de campagne.</p>
    {guidance&&<p className={styles.guidance} role="status">{guidance}</p>}
    {activeResident&&<section className={styles.dialogue} role="dialog"
      aria-label={"Conversation avec "+activeResident.name} data-station-dialogue={activeResident.id}>
      <strong>{activeResident.name} · {activeResident.role}</strong>
      {activeResident.lines.map((line,i)=><p key={i}>{line}</p>)}
      <button type="button" onClick={()=>{setSpeakingTo(null);stage.current?.focus({preventScroll:true});}}>
        Terminer la conversation
      </button>
    </section>}
    <div className={styles.controls} aria-label="Déplacement à pied dans la station">
      {(["left","up","down","right"] as const).map(direction=><button key={direction}
        type="button" disabled={disabled}
        aria-label={{left:"Marcher vers la gauche",up:"Avancer",down:"Reculer",right:"Marcher vers la droite"}[direction]}
        onPointerDown={event=>{event.currentTarget.setPointerCapture(event.pointerId);pointer(direction,true);stage.current?.focus({preventScroll:true});}}
        onPointerUp={()=>pointer(direction,false)}
        onPointerCancel={()=>pointer(direction,false)}
        onLostPointerCapture={()=>pointer(direction,false)}>
        {{left:"←",up:"↑",down:"↓",right:"→"}[direction]}
      </button>)}
    </div>
    <div className={styles.accessibleDoors} aria-label="Portes et distances du compartiment">
      {doors.map(door=><button key={door.target} type="button" disabled={disabled}
        data-walk-door={door.target}
        onClick={()=>useDoor(door.target)}>
        {door.label} · {reachable(door.target)?"Entrer":"Approcher"}
      </button>)}
    </div>
  </section>;
}
