import {
  GALAXY_SYSTEM_REGISTRY,
  type GalaxyBodyRegistryEntry,
  type GalaxyRegistryPosition,
} from "../galaxyRegistry";
import { SPACE_HUNT_SITES_V4 } from "./spaceHuntSitesV4";
import { stationPortSpecV6 } from "./spaceStationPortV6";
import { orbitalSignalsInV175, type OrbitalSignalReceiptV175 } from "./orbitalSignalsV175";
import type { StationReconJournalV3 } from "./spaceStationOpsV3";
import { projectPlanetarySystemV1 } from './planetaryOrbitV1';

/**
 * Grounded tactical map overlays. Every plotted coordinate is from a real
 * galaxyRegistry body or an already-authored orbital signal step. Records
 * are advisory: a pin NEVER unlocks a mission, a ship, a station, or travel.
 *
 * In particular, ClanWars V96 procedural worlds have NO canonical orbital
 * coordinates in this registry. They stay in their separate atlas rather
 * than being teleported into a fabricated planetary pin.
 */
export type GalaxyRadarKindV4 =
  | "hunt" | "archive" | "station" | "reserve" | "security" | "signal" | "anomaly";
export type GalaxyRadarEraV4 = "no-era-rule" | "compatible" | "unconfirmed" | "outside-era";
export interface GalaxyRadarContactV4 {
  id: string;
  systemId: string;
  bodyId: string | null;
  kind: GalaxyRadarKindV4;
  title: string;
  detail: string;
  position: Readonly<GalaxyRegistryPosition>;
  count: number;
  /** A displayed threat value comes from the actual hunt contracts. */
  threat: number | null;
  era: GalaxyRadarEraV4;
  surveyed: boolean;
  /** The UI may plot a marker but must not claim this is mission authority. */
  approachable: boolean;
  source: "galaxy-registry" | "space-hunt-v4" | "station-port-v6" | "orbital-signal-v175";
}
export interface GalaxyOperationalRadarContextV4 {
  systemId: string | null;
  confirmedYear: number | null;
  surveyedBodyIds?: readonly string[];
  stationRecon?: StationReconJournalV3;
  orbitalReceipts?: readonly OrbitalSignalReceiptV175[];
  elapsedGameMs?: number;
}
const chronology = (window: readonly [number, number] | null | undefined, year: number | null): GalaxyRadarEraV4 => {
  if (!window) return "no-era-rule";
  if (year === null || !Number.isSafeInteger(year)) return "unconfirmed";
  return year >= window[0] && year <= window[1] ? "compatible" : "outside-era";
};
const recognizedYear = (year: number | null) =>
  typeof year === "number" && Number.isSafeInteger(year) ? year : null;
const RESERVED_PLANET_SYSTEMS = new Set(["system-kaail"]);
const warned = (body: GalaxyBodyRegistryEntry): boolean =>
  /fortifi|militaris|artillerie|tourelles|armé|armes|guerre|hors contrôle/i.test(
    [body.population,body.signal,body.hazard,body.summary].join(" "),
  );
const item = (
  context: GalaxyOperationalRadarContextV4,
  result: Omit<GalaxyRadarContactV4, "systemId" | "surveyed">,
):GalaxyRadarContactV4 => ({
  ...result,systemId:context.systemId!,
  surveyed:!!result.bodyId && !!context.surveyedBodyIds?.includes(result.bodyId),
});

/** A stable derived map view; never a new ledger or random encounter table. */
export function galaxyOperationalContactsV4(
  context: GalaxyOperationalRadarContextV4,
):readonly GalaxyRadarContactV4[] {
  const system = GALAXY_SYSTEM_REGISTRY.find(entry=>entry.id===context.systemId);
  if (!system) return [];
  const output: GalaxyRadarContactV4[] = [];
  const bodies = context.elapsedGameMs === undefined ? system.bodies
    : projectPlanetarySystemV1(system.bodies, context.elapsedGameMs);
  for (const body of bodies) {
    const sites = SPACE_HUNT_SITES_V4.filter(site=>
      site.systemId===system.id && site.anchorBodyId===body.id);
    for (const kind of ["physical","memory"] as const) {
      const match = sites.filter(site=>kind==="physical"?site.kind!=="memory":site.kind==="memory");
      if(!match.length)continue;
      const eraLocked = match.filter(site=>site.requiredEra &&
        chronology(site.requiredEra,recognizedYear(context.confirmedYear))!=="compatible");
      const era: GalaxyRadarEraV4 = eraLocked.length===match.length
        ? chronology(match.find(site=>site.requiredEra)?.requiredEra??null,recognizedYear(context.confirmedYear))
        : "no-era-rule";
      output.push(item(context,{
        id:(kind==="memory"?"archive:":"hunt:")+body.id,bodyId:body.id,
        kind:kind==="memory"?"archive":"hunt",
        title:kind==="memory"?"Archives de biomask · "+body.name:"Chasses physiques · "+body.name,
        detail:kind==="memory"
          ? "Simulations de proies et de crânes : aucune créature historique ressuscitée."
          : "Terrains du moteur 2D : exploration, affrontement et extraction selon contrat.",
        position:body.position,count:match.length,
        threat:Math.max(...match.map(site=>site.difficulty)),
        era,approachable:true,source:"space-hunt-v4",
      }));
    }
    const port=body.type==="station"?stationPortSpecV6(body.id):null;
    if(port){
      const recorded=context.stationRecon?.find(entry=>entry.stationId===body.id);
      const era=chronology(port.era,recognizedYear(context.confirmedYear));
      output.push(item(context,{
        id:"port:"+body.id,bodyId:body.id,kind:"station",
        title:port.title,
        detail:(port.commerce?"Comptoir autorisé. ":"Aucun commerce certifié. ")+
          "Relevé orbital "+(recorded?.stage??0)+"/3 · "+
          port.rooms.length+" salles navigables.",
        position:body.position,count:port.rooms.length,threat:null,
        era,approachable:era!=="outside-era"&&era!=="unconfirmed",
        source:"station-port-v6",
      }));
    }
    // A reserve is inferred ONLY from an explicitly reserve-designated
    // system's authored planet. No ClanWars V96 planet is invented here.
    if(RESERVED_PLANET_SYSTEMS.has(system.id) &&
       (body.type==="planet"||body.type==="moon")){
      output.push(item(context,{
        id:"reserve:"+body.id,bodyId:body.id,kind:"reserve",
        title:body.name+" · territoire de réserve",
        detail:body.summary+" Dossier de réserve, pas accès libre aux enclos.",
        position:body.position,count:1,threat:null,era:"no-era-rule",
        approachable:true,source:"galaxy-registry",
      }));
    }
    if(warned(body) && body.type!=="station"){
      output.push(item(context,{
        id:"security:"+body.id,bodyId:body.id,kind:"security",
        title:body.name+" · sécurité armée",
        detail:body.hazard+" Ce marqueur n'est pas une planète ClanWars V96 automatiquement visitable.",
        position:body.position,count:1,threat:null,era:"no-era-rule",
        approachable:true,source:"galaxy-registry",
      }));
    }
    if(body.type==="anomaly"){
      output.push(item(context,{
        id:"anomaly:"+body.id,bodyId:body.id,kind:"anomaly",
        title:body.name+" · anomalie répertoriée",
        detail:body.signal+" Aucune attribution Engineer ou autre race sans preuve.",
        position:body.position,count:1,threat:null,era:"no-era-rule",
        approachable:true,source:"galaxy-registry",
      }));
    }
  }
  for(const signal of orbitalSignalsInV175(system.id)){
    const receipt=context.orbitalReceipts?.find(row=>row.signalId===signal.id);
    const step=signal.steps[receipt?.observations.length??0];
    if(!step)continue;
    output.push(item(context,{
      id:"signal:"+signal.id,bodyId:null,kind:"signal",
      title:signal.title,detail:step.label+" · relevé "+(receipt?.observations.length??0)+
        "/"+signal.steps.length+". Aucun trophée ou droit d'embarquement automatique.",
      position:step.position,count:1,threat:null,era:"no-era-rule",
      approachable:true,source:"orbital-signal-v175",
    }));
  }
  return output;
}
export function galaxyRadarSummaryV4(contacts:readonly GalaxyRadarContactV4[]) {
  const count=(kind:GalaxyRadarKindV4)=>contacts.filter(x=>x.kind===kind).reduce((sum,x)=>sum+x.count,0);
  return Object.freeze({
    hunts:count("hunt"),archives:count("archive"),
    ports:contacts.filter(x=>x.kind==="station").length,
    reserves:count("reserve"),security:count("security"),
    signals:contacts.filter(x=>x.kind==="signal").length,
    eraLocked:contacts.filter(x=>x.era==="unconfirmed"||x.era==="outside-era").length,
  });
}
export function auditGalaxyOperationalRadarV4():readonly string[]{
  const errors:string[]=[];
  for(const system of GALAXY_SYSTEM_REGISTRY){
    const contacts=galaxyOperationalContactsV4({systemId:system.id,confirmedYear:null});
    const ids=new Set<string>();
    for(const entry of contacts){
      if(ids.has(entry.id))errors.push("duplicate radar ID "+entry.id);
      ids.add(entry.id);
      if(entry.bodyId && !system.bodies.some(body=>body.id===entry.bodyId))
        errors.push("nonexistent body "+entry.id);
      if(!Number.isFinite(entry.position.x)||!Number.isFinite(entry.position.y)||
         entry.position.x<0||entry.position.x>100||
         entry.position.y<0||entry.position.y>100)
        errors.push("invalid map coordinate "+entry.id);
      if(entry.count<1||entry.era==="outside-era")
        errors.push("invalid neutral-era radar quantity "+entry.id);
    }
  }
  return errors;
}
