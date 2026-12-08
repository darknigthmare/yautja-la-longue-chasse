import {
  interstellarTrafficForV2,
  type InterstellarTrafficContextV2,
  type InterstellarTrafficFactionV2,
  type InterstellarTrafficV2,
} from "./interstellarTrafficV2";
import {
  patrolContactPositionV3,
  trafficWatchForV3,
  SPACE_TRAFFIC_SHADOW_STEPS_V3,
  SPACE_TRAFFIC_WATCH_MAX_V3,
  type SpaceTrafficJournalV3,
  type SpaceTrafficContactReportV3,
} from "./spaceTrafficPatrolV3";
import {
  galaxyFlightPointFromMapPosition,
  galaxyFlightDistance,
  type GalaxyFlightPoint,
} from "../galaxyFlight";

/**
 * SPACE-14 — tactical flight intercept derived from *existing* witnessed
 * patrol ticks and reports. Prediction is a navigation aid, not proof of
 * affiliation, AI combat, ship ownership, or a route boarding encounter.
 *
 * A pilot cannot see a predicted rendezvous until the existing V159-backed
 * traffic journal has at least one valid sequential shadow observation.
 */
export interface SpaceFleetInterceptPredictionV14 {
  id: string;
  label: string;
  faction: InterstellarTrafficFactionV2;
  status: "unidentified" | "identified" | "tracking" | "course-charted";
  current: GalaxyFlightPoint;
  intercept: GalaxyFlightPoint | null;
  nextWatchTick: number;
  headingDegrees: number;
  distanceToContact: number;
  distanceToIntercept: number | null;
  stepsRecorded: number;
  stepsRequired: number;
  nearbyEchoes: number;
  caution: string;
  /** This means the pilot can predict course, never that a fight is authorized. */
  canPlotIntercept: boolean;
  canShadowNow: boolean;
}
const CAUTION: Readonly<Record<InterstellarTrafficFactionV2,string>> = Object.freeze({
  yautja:"Chasseur indépendant ; aucune alliance ou autorisation de chasse présumée.",
  "clan-ship":"Grande coque de clan ; escorte et accueil soumis aux véritables droits du clan.",
  renegade:"Signature suspecte ; l'identité Bad Blood et tout mandat Enforcer restent à établir.",
  "human-civilian":"Cargo civil humain ; interception de navigation sans droit d'attaque.",
  uscm:"Patrouille militaire humaine ; abordage uniquement via une rencontre scénarisée.",
  engineer:"Signature inconnue ; aucune présence Engineer confirmée, aucun contact garanti.",
});
const validPoint=(p:unknown):p is GalaxyFlightPoint=>
  !!p&&typeof p==="object"&&!Array.isArray(p)&&
  typeof (p as GalaxyFlightPoint).x==="number"&&
  Number.isFinite((p as GalaxyFlightPoint).x)&&
  typeof (p as GalaxyFlightPoint).y==="number"&&
  Number.isFinite((p as GalaxyFlightPoint).y);

function identifiedStatus(report:SpaceTrafficContactReportV3|null):
  SpaceFleetInterceptPredictionV14["status"]{
  return !report?"unidentified":report.tracks>=SPACE_TRAFFIC_SHADOW_STEPS_V3
    ?"course-charted":report.tracks>0?"tracking":"identified";
}
const distance=(a:GalaxyFlightPoint,b:GalaxyFlightPoint,aspect:number)=>
  galaxyFlightDistance(
    galaxyFlightPointFromMapPosition(a,aspect),
    galaxyFlightPointFromMapPosition(b,aspect),
  );
function projection(
  contact:InterstellarTrafficV2,
  otherContacts:readonly InterstellarTrafficV2[],
  report:SpaceTrafficContactReportV3|null,
  tick:number,
  player:GalaxyFlightPoint,
  aspect:number,
):SpaceFleetInterceptPredictionV14{
  const current=patrolContactPositionV3(contact,tick);
  const ahead=patrolContactPositionV3(contact,Math.min(tick+1,SPACE_TRAFFIC_WATCH_MAX_V3));
  const status=identifiedStatus(report);
  const canPlotIntercept=!!report&&report.tracks>=1&&tick<SPACE_TRAFFIC_WATCH_MAX_V3 &&
    contact.faction!=="engineer";
  const deltaX=ahead.x-current.x,deltaY=ahead.y-current.y;
  // This is the next recorded watch position, not a fictional continuous
  // physics calculation that promises the contact will be capturable there.
  const echoes=otherContacts.filter(other=>other.id!==contact.id &&
    distance(current,patrolContactPositionV3(other,tick),aspect)<=15).length;
  return {
    id:contact.id,label:contact.label,faction:contact.faction,
    status,current,intercept:canPlotIntercept?ahead:null,
    nextWatchTick:Math.min(tick+1,SPACE_TRAFFIC_WATCH_MAX_V3),
    headingDegrees:Math.round((Math.atan2(deltaY,deltaX)*180/Math.PI+360)%360),
    distanceToContact:Math.round(distance(current,player,aspect)*10)/10,
    distanceToIntercept:canPlotIntercept?Math.round(distance(ahead,player,aspect)*10)/10:null,
    stepsRecorded:report?.tracks??0,
    stepsRequired:SPACE_TRAFFIC_SHADOW_STEPS_V3,
    nearbyEchoes:echoes,
    caution:CAUTION[contact.faction],
    canPlotIntercept,
    canShadowNow:!!report&&report.tracks<SPACE_TRAFFIC_SHADOW_STEPS_V3 &&
      report.lastTrackTick!==tick&&distance(current,player,aspect)<=8,
  };
}

/**
 * Read-only prediction for a *current system* only. The caller must enforce
 * dock/warp/ownership and manual-flight locks before any autopilot action.
 * No Date, Math.random, independent save, award, or imported movie-era ship.
 */
export function spaceFleetInterceptV14(
  context:InterstellarTrafficContextV2,
  journal:readonly SpaceTrafficJournalV3[number][]|null|undefined,
  playerPosition:GalaxyFlightPoint,
  aspect:number,
  contactId:string,
):SpaceFleetInterceptPredictionV14|null{
  if(!validPoint(playerPosition)||!Number.isFinite(aspect)||
     aspect<.25||aspect>10||typeof contactId!=="string"||
     !context.campaignOwner?.trim())return null;
  const contacts=interstellarTrafficForV2(context);
  const contact=contacts.find(item=>item.id===contactId);
  if(!contact)return null;
  const year=context.confirmedYear??null;
  const watch=trafficWatchForV3(journal,context.systemId,year);
  return projection(contact,contacts,
    watch?.reports.find(item=>item.id===contactId)??null,
    watch?.tick??0,playerPosition,aspect);
}
export function auditSpaceFleetInterceptionV14():string[]{
  const errors:string[]=[];
  for(const kind of [
    "yautja","clan-ship","renegade","human-civilian","uscm","engineer",
  ] as const){
    if(!CAUTION[kind]||!CAUTION[kind].length)errors.push("missing legal caution "+kind);
  }
  return errors;
}
