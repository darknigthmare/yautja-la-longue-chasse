import type {WarRulesV6} from "./clanWarBibleV6";
import type {OuterFocusV115,WarOperationsStateV115} from "./clanWarOperationsV115";
import {warOuterRouteChoicesV142} from "./clanWarOuterChoicesV142";
import {planWarOuterIncidentsV140} from "./clanWarOpenBacklogV140";
import {warOuterDispatchDurationV115} from "./clanWarOuterTimelineV115";

export interface WarOuterFocusBriefV115 {
  focus:OuterFocusV115;label:string;capacity:number;basis:string;effect:string;
}
export interface WarOuterBriefingV115 {
  targetId:string;targetName:string;commandPoints:number;upkeepRav:number;
  availableRav:number;fitMembers:number;fullMembers:number;readinessPercent:number;
  selectedRouteId:string|null;durationMs:number|null;routeNames:string[];
  incidents:{passageId:string;passageName:string;sourceNote:string;severity:number}[];
  routes:{id:string;cost:number;durationMs:number;passageCount:number;primary:boolean}[];
  focuses:WarOuterFocusBriefV115[];
  briefing:{intel:boolean;weakened:boolean;escorted:boolean;pressure:number};
  teamRows:{id:string;name:string;fitMembers:number;fullMembers:number;fatigue:number;engaged:boolean}[];
}
/** Public preparation only: never calls the outcome resolver, consumes RAV,
 * reserves a team or infers hidden opposition. It is not a win probability. */
export function buildWarOuterBriefingV115(
  state:WarOperationsStateV115,rules:WarRulesV6,targetId:string,
  teamIds:readonly string[],selectedPassageIds?:readonly string[],
):WarOuterBriefingV115|null {
  const territory=rules.territories.find(site=>site.id===targetId);
  if(state.sourceSha!==rules.metadata.sha256||!territory||targetId===state.baseId||
    !Array.isArray(teamIds)||teamIds.length<1||teamIds.length>4||
    new Set(teamIds).size!==teamIds.length)return null;
  const selected=teamIds.map(id=>{
    const team=state.teams.find(item=>item.id===id);
    const unit=rules.units.find(item=>item.id===team?.unitId);
    return team&&unit?{team,unit}:null;
  });
  if(selected.some(item=>!item))return null;
  const rows=selected.map(item=>{
    const {team,unit}=item!;
    const fitMembers=team.members.filter(member=>member.status==="fit").length;
    const readiness=fitMembers/Math.max(1,unit.fullMembers)*
      Math.max(.5,1-team.fatigue/200);
    return {team,unit,fitMembers,readiness};
  });
  const commandPoints=rows.reduce((sum,row)=>sum+row.unit.commandPoints,0);
  const routes=commandPoints>0&&commandPoints<=rules.parameters.pc_cap_1?
    warOuterRouteChoicesV142(state.baseId,targetId,commandPoints,rules):[];
  const primary=routes.find(route=>route.isPrimary);
  const chosen=selectedPassageIds===undefined?primary:
    routes.find(route=>route.passageIds.join("|")===selectedPassageIds.join("|"));
  const escorted=state.escortedIds.includes(targetId);
  const duration=(route:{passageIds:readonly string[];cost:number})=>
    warOuterDispatchDurationV115(route.passageIds.length,route.cost,primary?.cost??route.cost,escorted);
  const upkeepRav=rows.reduce((sum,row)=>sum+row.unit.upkeepRav,0);
  const fullMembers=rows.reduce((sum,row)=>sum+row.unit.fullMembers,0);
  const fitMembers=rows.reduce((sum,row)=>sum+row.fitMembers,0);
  const scout=rows.reduce((sum,row)=>sum+(row.unit.mobility*2+row.unit.range)*row.readiness,0);
  const shield=rows.reduce((sum,row)=>sum+(row.unit.defense+row.unit.mobility*.5)*row.readiness,0);
  const assault=rows.reduce((sum,row)=>sum+(row.unit.attack+row.unit.defense*.3)*row.readiness,0);
  return {
    targetId,targetName:territory.name,commandPoints,upkeepRav,
    availableRav:state.rav,fitMembers,fullMembers,
    readinessPercent:Math.round(100*rows.reduce((sum,row)=>sum+
      row.readiness*row.unit.fullMembers,0)/Math.max(1,fullMembers)),
    selectedRouteId:chosen?.id??null,durationMs:chosen?duration(chosen):null,
    routeNames:chosen?.passageIds.map(id=>rules.passages.find(passage=>passage.id===id)?.name??id)??[],
    incidents:chosen?planWarOuterIncidentsV140({id:"public-briefing",routeIds:chosen.passageIds},rules).incidents:[],
    routes:routes.map(route=>({id:route.id,cost:route.cost,durationMs:duration(route),
      passageCount:route.passageIds.length,primary:route.isPrimary})),
    briefing:{intel:state.intelIds.includes(targetId),weakened:state.weakenedIds.includes(targetId),
      escorted,pressure:state.pressure[targetId]??0},
    focuses:[
      {focus:"recon",label:"Reconnaissance",capacity:Math.round(scout*1.4),
        basis:"Mobilité et portée, pondérées par les effectifs et la fatigue.",
        effect:"En cas de réussite : renseigner le théâtre pour les prochains départs."},
      {focus:"escort",label:"Protection de passage",capacity:Math.round(shield*.9),
        basis:"Défense et mobilité, pondérées par les effectifs et la fatigue.",
        effect:"En cas de réussite : reconnaître une route d'escorte pour les prochains convois."},
      {focus:"intercept",label:"Interception",capacity:Math.round(assault*.9),
        basis:"Attaque et défense, pondérées par les effectifs et la fatigue.",
        effect:"En cas de réussite : accroître la pression d'exercice sur ce théâtre."},
    ],
    teamRows:rows.map(({team,unit,fitMembers})=>({id:team.id,name:unit.name,
      fitMembers,fullMembers:unit.fullMembers,fatigue:team.fatigue,engaged:Boolean(state.assignments[team.id])})),
  };
}
