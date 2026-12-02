"use client";
import {useId,useMemo,useState} from "react";
import type {WarRulesV6} from "./systems/clanWarBibleV6";
import type {WarOperationsStateV115} from "./systems/clanWarOperationsV115";
import {warMissionTerrainV116} from "./systems/clanWarMissionTerrainV116";
import {planWarRtsGroupOrder,type WarRtsGroupOrderKind,type WarRtsGroupPoint} from "./systems/clanWarRtsGroupOrders";
import styles from "./ClanWarRtsGroupOrders.module.css";

const colors=["#9be9bd","#f0cf79","#8fcbef","#d6b1f5"];
export interface ClanWarRtsGroupOrdersProps {
 world:WarOperationsStateV115;rules:WarRulesV6;blocked:boolean;
 onIssue:(ids:readonly string[],target:WarRtsGroupPoint,kind:WarRtsGroupOrderKind)=>void;
}
/** Local planning controls only. The parent recomputes the order against its
 * latest world ref and owns the same single fenced commit as individual orders. */
export default function ClanWarRtsGroupOrders({world,rules,blocked,onIssue}:ClanWarRtsGroupOrdersProps){
 const id=useId(),missionId=world.active?.id??"";
 const [selection,setSelection]=useState<{missionId:string;ids:string[]}|null>(null);
 const [rally,setRally]=useState<{missionId:string;x:number;y:number}|null>(null);
 const [kind,setKind]=useState<WarRtsGroupOrderKind>("advance");
 const roster=useMemo(()=>world.active?.mode==="rts"?
  world.active.rts?.actors.filter(actor=>actor.side==="ally"&&actor.teamId&&actor.hp>0)??[]:[],[world]);
 const selected=selection?.missionId===missionId?
  selection.ids.filter(teamId=>roster.some(actor=>actor.teamId===teamId)):
  roster.map(actor=>actor.teamId!);
 const target=rally?.missionId===missionId?{x:rally.x,y:rally.y}:{x:7,y:3};
 const plan=planWarRtsGroupOrder(world,selected,target,kind,rules);
 const terrain=useMemo(()=>world.active?.mode==="rts"?
  warMissionTerrainV116(world.active.targetId,rules):null,[world,rules]);
 if(world.active?.mode!=="rts"||!world.active.rts||!terrain)return null;
 const names=(unitId:string)=>rules.units.find(unit=>unit.id===unitId)?.name??unitId;
 const disabled=blocked||!world.active.rts.realtime;
 const changeTarget=(axis:"x"|"y",value:number)=>setRally({missionId,...target,[axis]:value});
 return <section className={styles.root} data-testid="war-rts-group-orders" aria-labelledby={id+"-title"}>
  <h4 id={id+"-title"}>Commander un groupe</h4>
  <p id={id+"-help"}>Choisissez deux à quatre détachements. Le rassemblement attribue une position libre à chacun ; tenir protège leurs positions actuelles.</p>
  <fieldset disabled={disabled} className={styles.controls}>
   <legend>Détachements du groupe</legend>
   <div className={styles.teams}>{roster.map((actor,index)=><label key={actor.teamId}>
    <input type="checkbox" checked={selected.includes(actor.teamId!)}
     onChange={event=>setSelection({missionId,ids:event.target.checked?
      [...selected,actor.teamId!]:selected.filter(teamId=>teamId!==actor.teamId)})}/>
    <span><strong>{index+1}. {names(actor.unitId)}</strong><small>{actor.unitId} · {actor.hp} PV · ({actor.x},{actor.y})</small></span>
   </label>)}</div>
   <div className={styles.actions}>
    <label>Ordre
     <select value={kind} onChange={event=>setKind(event.target.value as WarRtsGroupOrderKind)}>
      <option value="advance">Rassembler le groupe</option>
      <option value="hold">Tenir les positions</option>
     </select>
    </label>
    {kind==="advance"&&<>
     <label>Colonne de rassemblement
      <input type="number" min={0} max={8} step={1} value={Number.isFinite(target.x)?target.x:""}
       onChange={event=>changeTarget("x",event.target.value===""?NaN:Number(event.target.value))}/>
     </label>
     <label>Ligne de rassemblement
      <input type="number" min={0} max={5} step={1} value={Number.isFinite(target.y)?target.y:""}
       onChange={event=>changeTarget("y",event.target.value===""?NaN:Number(event.target.value))}/>
     </label>
    </>}
    <button type="button" disabled={disabled||!plan.valid} aria-describedby={id+"-help"}
     onClick={()=>onIssue([...selected],{...target},kind)}>
     {kind==="hold"?"Ordonner la défense du groupe":"Confirmer le rassemblement"}
    </button>
   </div>
  </fieldset>
  {!world.active.rts.realtime&&<p>Activez le temps réel pour coordonner plusieurs détachements dans le même ordre.</p>}
  <p role="status" aria-live="polite" className={styles.status}>{plan.message}</p>
  {plan.valid&&<div className={styles.preview}>
   <svg viewBox="0 0 360 240" role="img" aria-labelledby={id+"-map-title"} aria-describedby={id+"-map-help"}>
    <title id={id+"-map-title"}>Itinéraires accessibles du groupe et positions de rassemblement</title>
    <rect width="360" height="240" fill="#10201d"/>
    {Array.from({length:54},(_,index)=>{
     const x=index%9,y=Math.floor(index/9),wall=terrain.walls.includes(x+","+y),cover=terrain.cover.includes(x+","+y);
     return <rect key={index} x={x*40} y={y*40} width="40" height="40"
      fill={wall?"#5c655c":cover?"#354d40":"transparent"} stroke="#54665a" strokeWidth=".7"/>;
    })}
    {world.active.rts.actors.filter(actor=>actor.hp>0).map(actor=><circle key={actor.id}
     cx={actor.x*40+20} cy={actor.y*40+20} r={8} fill={actor.side==="rival"?"#da9a91":"#5f9c82"}/>)}
    {plan.orders.map((order,index)=><g key={order.teamId} stroke={colors[index%colors.length]} fill="none">
     {order.route.length>1&&<polyline points={order.route.map(step=>(step.x*40+20)+","+(step.y*40+20)).join(" ")}
      strokeWidth="3" strokeLinejoin="round" strokeDasharray={index%2?"7 3":undefined}/>}
     <rect x={order.destination.x*40+7} y={order.destination.y*40+7} width="26" height="26" rx="4" strokeWidth="2"/>
     <text x={order.destination.x*40+20} y={order.destination.y*40+26} textAnchor="middle"
      fill={colors[index%colors.length]} stroke="none" fontSize="18" fontWeight="700">{roster.findIndex(actor=>actor.teamId===order.teamId)+1}</text>
    </g>)}
   </svg>
   <div>
    <p id={id+"-map-help"}>Trajets accessibles à cet instant. Les tirs, les déplacements adverses et les autres équipes peuvent interrompre la progression ; les objectifs demandent toujours leurs actions habituelles.</p>
    <ol>{plan.orders.map(order=><li key={order.teamId} value={roster.findIndex(actor=>actor.teamId===order.teamId)+1}>
     {names(order.unitId)} : ({order.destination.x},{order.destination.y}) · {order.route.length-1} case(s)
    </li>)}</ol>
    <p>Aucun tour supplémentaire ne passe lors de la confirmation.</p>
   </div>
  </div>}
 </section>;
}
