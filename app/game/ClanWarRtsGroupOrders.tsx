"use client";
import {useId,useMemo,useRef,useState,type KeyboardEvent} from "react";
import type {WarRulesV6} from "./systems/clanWarBibleV6";
import type {WarOperationsStateV115} from "./systems/clanWarOperationsV115";
import {warMissionTerrainV116,warTerrainCellBlockedV116} from "./systems/clanWarMissionTerrainV116";
import {planWarRtsGroupOrder,type WarRtsGroupOrderKind,type WarRtsGroupPoint,type WarRtsGroupFormation} from "./systems/clanWarRtsGroupOrders";
import styles from "./ClanWarRtsGroupOrders.module.css";

const colors=["#ffc887","#f0e4b0","#d4e7e5","#d7b6a0"];
export interface ClanWarRtsGroupOrdersProps {
 world:WarOperationsStateV115;rules:WarRulesV6;blocked:boolean;
 onIssue:(ids:readonly string[],target:WarRtsGroupPoint,kind:WarRtsGroupOrderKind,formation:WarRtsGroupFormation)=>void;
}
/** Planning does not own simulation or storage. The parent recomputes the full
 * command against its latest world ref and commits once through its fence. */
export default function ClanWarRtsGroupOrders({world,rules,blocked,onIssue}:ClanWarRtsGroupOrdersProps){
 const id=useId(),missionId=world.active?.id??"";
 const gridRef=useRef<HTMLDivElement>(null);
 const [selection,setSelection]=useState<{missionId:string;ids:string[]}|null>(null);
 const [rally,setRally]=useState<{missionId:string;x:number;y:number}|null>(null);
 const [kind,setKind]=useState<WarRtsGroupOrderKind>("advance");
 const [formation,setFormation]=useState<WarRtsGroupFormation>("compact");
 const roster=useMemo(()=>world.active?.mode==="rts"?
  world.active.rts?.actors.filter(actor=>actor.side==="ally"&&actor.teamId&&actor.hp>0)??[]:[],[world]);
 const selected=selection?.missionId===missionId?
  selection.ids.filter(teamId=>roster.some(actor=>actor.teamId===teamId)):
  roster.map(actor=>actor.teamId!);
 const target=rally?.missionId===missionId?{x:rally.x,y:rally.y}:{x:7,y:3};
 const plan=planWarRtsGroupOrder(world,selected,target,kind,rules,formation);
 const terrain=useMemo(()=>world.active?.mode==="rts"?
  warMissionTerrainV116(world.active.targetId,rules):null,[world,rules]);
 if(world.active?.mode!=="rts"||!world.active.rts||!terrain)return null;
 const names=(unitId:string)=>rules.units.find(unit=>unit.id===unitId)?.name??unitId;
 const disabled=blocked||!world.active.rts.realtime;
 const changeTarget=(axis:"x"|"y",value:number)=>setRally({missionId,...target,[axis]:value});
 const chooseTarget=(value:WarRtsGroupPoint)=>setRally({missionId,...value});
 const focusTarget=warTerrainCellBlockedV116(terrain,target.x,target.y)?{x:0,y:0}:target;
 const navigate=(event:KeyboardEvent<HTMLButtonElement>,from:WarRtsGroupPoint)=>{
  const delta=({ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1}} as Record<string,WarRtsGroupPoint>)[event.key];
  if(!delta||event.altKey||event.ctrlKey||event.metaKey)return;
  event.preventDefault();event.stopPropagation();
  let next={x:from.x+delta.x,y:from.y+delta.y};
  while(next.x>=0&&next.x<terrain.width&&next.y>=0&&next.y<terrain.height){
   if(!warTerrainCellBlockedV116(terrain,next.x,next.y)){
    chooseTarget(next);
    gridRef.current?.querySelector<HTMLButtonElement>('[data-cell="'+next.x+','+next.y+'"]')?.focus();
    return;
   }
   next={x:next.x+delta.x,y:next.y+delta.y};
  }
 };
 const covered=plan.orders.filter(order=>terrain.cover.includes(order.destination.x+","+order.destination.y)).length;
 return <section className={styles.root} data-testid="war-rts-group-orders" aria-labelledby={id+"-title"}>
  <header className={styles.header}>
   <div><span className={styles.kicker}>LIAISON DE COMMANDE · RTS</span><h4 id={id+"-title"}>Commander un groupe</h4></div>
   <span className={styles.linkState} data-active={!disabled}>{disabled?"LIAISON SUSPENDUE":"LIAISON ACTIVE"}</span>
  </header>
  <p id={id+"-help"}>Deux à quatre détachements, un seul ordre. Désignez un point sur la carte, choisissez la doctrine puis confirmez. Tenir protège les positions actuelles.</p>
  <fieldset disabled={disabled} className={styles.controls}>
   <legend>Détachements du groupe</legend>
   <div className={styles.teams}>{roster.map((actor,index)=><label key={actor.teamId} data-selected={selected.includes(actor.teamId!)}>
    <input type="checkbox" checked={selected.includes(actor.teamId!)}
     onChange={event=>setSelection({missionId,ids:event.target.checked?
      [...selected,actor.teamId!]:selected.filter(teamId=>teamId!==actor.teamId)})}/>
    <span className={styles.teamNumber} aria-hidden="true">{String(index+1).padStart(2,"0")}</span>
    <span><strong>{names(actor.unitId)}</strong><small>{actor.hp} PV · secteur {actor.x}:{actor.y}</small></span>
   </label>)}</div>
   <div className={styles.actions}>
    <label>Ordre
     <select value={kind} onChange={event=>setKind(event.target.value as WarRtsGroupOrderKind)}>
      <option value="advance">Rassembler le groupe</option>
      <option value="hold">Tenir les positions</option>
     </select>
    </label>
    {kind==="advance"&&<>
     <label>Doctrine de rassemblement
      <select value={formation} onChange={event=>setFormation(event.target.value as WarRtsGroupFormation)}>
       <option value="compact">Rassemblement compact</option>
       <option value="cover">Rechercher les couverts</option>
      </select>
     </label>
     <label>Colonne de rassemblement
      <input type="number" min={0} max={8} step={1} value={Number.isFinite(target.x)?target.x:""}
       onChange={event=>changeTarget("x",event.target.value===""?NaN:Number(event.target.value))}/>
     </label>
     <label>Ligne de rassemblement
      <input type="number" min={0} max={5} step={1} value={Number.isFinite(target.y)?target.y:""}
       onChange={event=>changeTarget("y",event.target.value===""?NaN:Number(event.target.value))}/>
     </label>
    </>}
   </div>
  </fieldset>
  {!world.active.rts.realtime&&<p>Activez le temps réel pour coordonner plusieurs détachements dans le même ordre.</p>}
  <div className={styles.tactical}>
   {kind==="advance"&&<div className={styles.targetConsole}>
    <div className={styles.mapHeading}><strong>POINT DE RASSEMBLEMENT</strong><span className={styles.targetReadout}>{Number.isInteger(target.x)&&Number.isInteger(target.y)?target.x+" : "+target.y:"NON DÉFINI"}</span></div>
    <p id={id+"-grid-help"}>Touchez une case libre. Au clavier : Tab pour entrer, flèches pour déplacer le point en évitant les parois. La désignation ne donne aucun ordre.</p>
    <div className={styles.gridScroll}>
     <div ref={gridRef} className={styles.grid} role="grid" aria-label="Choisir le point de rassemblement" aria-describedby={id+"-grid-help"}>
      {Array.from({length:terrain.height},(_,y)=><div key={y} role="row" className={styles.gridRow}>
       {Array.from({length:terrain.width},(_,x)=>{
        const cellId=x+","+y,wall=terrain.walls.includes(cellId),cover=terrain.cover.includes(cellId);
        const actor=world.active!.rts!.actors.find(item=>item.hp>0&&item.x===x&&item.y===y);
        const member=plan.orders.findIndex(order=>order.destination.x===x&&order.destination.y===y);
        const active=target.x===x&&target.y===y;
        return <div key={x} role="gridcell" aria-selected={active}>
         <button type="button" data-cell={cellId} data-testid={"rts-rally-cell-"+x+"-"+y}
          data-ground={wall?"wall":cover?"cover":"open"} data-selected={active}
          disabled={disabled||wall} tabIndex={focusTarget.x===x&&focusTarget.y===y?0:-1}
          aria-label={"Point "+x+", "+y+" · "+(wall?terrain.wallLabel:cover?terrain.coverLabel:"terrain découvert")+
           (actor?" · "+(actor.side==="rival"?"adversaire":"allié"):"")}
          onKeyDown={event=>navigate(event,{x,y})} onClick={()=>chooseTarget({x,y})}>
          {actor?<span className={styles.actor} data-side={actor.side} aria-hidden="true">{actor.side==="rival"?"×":"●"}</span>:cover?<span aria-hidden="true">⌜</span>:null}
          {member>=0&&<span className={styles.destination} data-testid="rts-destination-badge" aria-hidden="true">{roster.findIndex(item=>item.teamId===plan.orders[member].teamId)+1}</span>}
          {active&&<span className={styles.targetMark} aria-hidden="true">+</span>}
         </button>
        </div>;
       })}
      </div>)}
     </div>
    </div>
    <p className={styles.mapKey}><span>⌜ Couvert réel</span><span>● Allié</span><span>× Adversaire</span><span>+ Point désigné</span></p>
   </div>}
   <div className={styles.orderSummary}>
    <span className={styles.kicker}>PROJECTION DES ORDRES</span>
    <p role="status" aria-live="polite" className={styles.status}>{plan.message}</p>
    {plan.valid&&<div className={styles.preview}>
     <svg viewBox="0 0 360 240" role="img" aria-labelledby={id+"-map-title"} aria-describedby={id+"-map-help"}>
      <title id={id+"-map-title"}>Itinéraires accessibles du groupe et positions de rassemblement</title>
      <rect width="360" height="240" fill="#111517"/>
      {Array.from({length:54},(_,index)=>{
       const x=index%9,y=Math.floor(index/9),wall=terrain.walls.includes(x+","+y),cover=terrain.cover.includes(x+","+y);
       return <rect key={index} x={x*40} y={y*40} width="40" height="40"
        fill={wall?"#454443":cover?"#4f4330":"transparent"} stroke="#55514b" strokeWidth=".7"/>;
      })}
      {world.active.rts.actors.filter(actor=>actor.hp>0).map(actor=><circle key={actor.id}
       cx={actor.x*40+20} cy={actor.y*40+20} r={8} fill={actor.side==="rival"?"#f06d5e":"#a9c6c3"}/>)}
      {plan.orders.map((order,index)=><g key={order.teamId} stroke={colors[index%colors.length]} fill="none">
       {order.route.length>1&&<polyline points={order.route.map(step=>(step.x*40+20)+","+(step.y*40+20)).join(" ")}
        strokeWidth="3" strokeLinejoin="round" strokeDasharray={index%2?"7 3":undefined}/>}
       <rect x={order.destination.x*40+7} y={order.destination.y*40+7} width="26" height="26" rx="2" strokeWidth="2"/>
       <text x={order.destination.x*40+20} y={order.destination.y*40+26} textAnchor="middle"
        fill={colors[index%colors.length]} stroke="none" fontSize="18" fontWeight="700">{roster.findIndex(actor=>actor.teamId===order.teamId)+1}</text>
      </g>)}
     </svg>
     <p id={id+"-map-help"}>Trajets accessibles maintenant. Les tirs et les déplacements peuvent interrompre la progression. Un couvert à destination ne protège pas le trajet.</p>
     <ol>{plan.orders.map(order=><li key={order.teamId} value={roster.findIndex(actor=>actor.teamId===order.teamId)+1}>
      {names(order.unitId)} <strong>{order.destination.x}:{order.destination.y}</strong>
      <small>{order.route.length-1} case(s) · {terrain.cover.includes(order.destination.x+","+order.destination.y)?"à couvert":"exposé"}</small>
     </li>)}</ol>
     <p className={styles.coverReceipt}>{covered} / {plan.orders.length} positions à couvert · Aucun tour supplémentaire lors de la confirmation.</p>
    </div>}
    <button type="button" className={styles.confirm} disabled={disabled||!plan.valid} aria-describedby={id+"-help"}
     onClick={()=>onIssue([...selected],{...target},kind,formation)}>
     {kind==="hold"?"Ordonner la défense du groupe":"Confirmer le rassemblement"}
    </button>
   </div>
  </div>
 </section>;
}
