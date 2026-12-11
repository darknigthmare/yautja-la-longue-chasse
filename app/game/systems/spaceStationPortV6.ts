import { GEAR } from "../data";
import { isShipId, type ShipId } from "../shipCatalogue";
import {
  stationRoomServiceV7, stationServiceInReachV7, STATION_ROOM_SERVICES_V7,
} from "./stationRoomServicesV7";
import { galaxyFlightPointFromMapPosition, isGalaxyFlightNear, type GalaxyFlightPoint } from "../galaxyFlight";
import { stationLocationV3, stationProfileV3, type StationReconJournalV3 } from "./spaceStationOpsV3";
import { validPlanetaryGameTimeV1 } from './planetaryOrbitV1';
import type { GearId, MissionId, UpgradeLevel } from "../types";
import {
  stationWalkCanEnterV7, stationWalkNearV7, STATION_INTERIOR_BOUNDS_V7,
  type StationWalkPointV7,
} from "./stationInteriorTraversalV7";

/**
 * REAL dock permission and navigable station interior journal (not a mission
 * teleporter or an alternate owner of credits). Purchase receipts are committed
 * atomically with inventory and marks by GameClient's existing save writer.
 */
export type StationRoomV6 = "airlock" | "concourse" | "market" | "archive" | "hangar" |
  "security" | "engineering" | "observatory" | "sanctuary" | "beacon";
export interface StationRoomSpecV6 {
  id: StationRoomV6;
  label: string;
  description: string;
  links: readonly StationRoomV6[];
}
export interface StationDockSpecV6 {
  stationId: string; title: string;
  rooms: readonly StationRoomSpecV6[];
  commerce: boolean;
  era: readonly [number, number] | null;
}
const room = (id: StationRoomV6, label: string, description: string,
  links: StationRoomV6[]): StationRoomSpecV6 => ({ id, label, description, links });
const STATION_PORTS_V6: Readonly<Record<string, StationDockSpecV6>> = Object.freeze({
  "station-pilgrim-relay": {
    stationId: "station-pilgrim-relay", title: "Relais du Pèlerin",
    era: null, commerce: true,
    rooms: [
      room("airlock", "Sas de transbordement", "Sas ventilé et route de retour vers la coque personnelle.", ["concourse"]),
      room("concourse", "Coursive marchande", "Couloir neutre sous surveillance ; les visiteurs ne sont pas des proies.", ["airlock","market","archive","hangar"]),
      room("market", "Comptoir d'équipement", "Vendeur neutre d'armes de chasse à accès réglementé.", ["concourse"]),
      room("archive", "Archive de navigation", "Plans et légendes des convois connus, sans concession de propriété.", ["concourse"]),
      room("hangar", "Baie de maintenance", "Vue sur les cargos. Aucun navire n'est accordé par simple entrée.", ["concourse"]),
    ],
  },
  "station-watcher-platform": {
    stationId: "station-watcher-platform", title: "Plateforme des Veilleurs",
    era: [2090,2385], commerce: false,
    rooms: [
      room("airlock","Sas automatique","Accès étanche ; aucun soldat humain fictif n'est en faction.",["concourse"]),
      room("concourse","Coursive déserte","Éclairages de secours dans les segments non occupés.",["airlock","archive","engineering"]),
      room("archive","Nœud de télémétrie","Réception des journaux orbitaux d'un habitat abandonné.",["concourse"]),
      room("engineering","Machine de recyclage","Modules de secours non affectés à des services commerciaux.",["concourse"]),
    ],
  },
  "station-acheron-orbital-city": {
    stationId: "station-acheron-orbital-city", title: "Cité orbitale d'Acheron",
    era: [2090,2385], commerce: false,
    rooms: [
      room("airlock","Dock fantôme","Ancien quai civil ; aucune troupe ni victime historique ne revient.",["concourse"]),
      room("concourse","Hall des résidents","Quartiers désaffectés, lumière d'urgence et vannes de sécurité.",["airlock","archive","engineering","observatory"]),
      room("archive","Archive civile","Journaux d'entretien et historiques d'évacuation.",["concourse"]),
      room("engineering","Coursive technique","Circulation d'air irrégulière ; pas de machine appropriable.",["concourse"]),
      room("observatory","Belvédère","Vue lointaine sur Acheron-Sigma et ses débris.",["concourse"]),
    ],
  },
  "station-herd-sanctuary": {
    stationId: "station-herd-sanctuary", title: "Sanctuaire de Harde",
    era: null, commerce: false,
    rooms: [
      room("airlock","Sas du clan","Les gardiens protègent les bêtes de la réserve.",["concourse"]),
      room("concourse","Hall d'observation","Trajets ouverts au personnel autorisé ; enclos inaccessibles.",["airlock","archive","sanctuary"]),
      room("archive","Archives des bêtes","Fiches de protection de la faune, sans prise de spécimen.",["concourse"]),
      room("sanctuary","Galerie vitrée","Observer les enclos sans ouvrir leurs sas.",["concourse"]),
    ],
  },
  "station-vardos-shipyard": {
    stationId: "station-vardos-shipyard", title: "Chantier Vardos",
    era: null, commerce: false,
    rooms: [
      room("airlock","Sas d'urgence","Accès temporaire au dock secondaire, pas de droit de propriété.",["concourse"]),
      room("concourse","Passage de chantier","Chantier contesté : couloirs autorisés seulement.",["airlock","engineering","archive"]),
      room("engineering","Atelier scellé","Machines industrielles désactivées, sans réparation gratuite.",["concourse"]),
      room("archive","Registre des coques","Inventaire des travaux, sans délivrance d'un vaisseau.",["concourse"]),
    ],
  },
  "station-pulsar-beacon": {
    stationId: "station-pulsar-beacon", title: "Phare du Pulsar",
    era: null, commerce: false,
    rooms: [
      room("airlock","Sas de maintenance","Petit sas automatique, aucune présence vivante inventée.",["beacon"]),
      room("beacon","Émetteur principal","Contrôle visuel d'une émission radio permanente.",["airlock","archive"]),
      room("archive","Mémoire de la balise","Relevés neutres de signaux, sans ordre politique ou militaire.",["beacon"]),
    ],
  },
});
export const SPACE_STATION_PORTS_V6 = Object.freeze(Object.values(STATION_PORTS_V6));
export const stationPortSpecV6 = (id: string) => STATION_PORTS_V6[id] ?? null;

export interface StationDockSessionV6 {
  stationId: string; shipId: ShipId; roomId: StationRoomV6; visited: StationRoomV6[];
}
export interface StationPurchaseReceiptV6 {
  purchaseId: string; stationId: string; shipId: ShipId; gearId: GearId; level: 1 | 2; cost: number;
}
export interface StationServiceReceiptV7 {
  serviceId: string; stationId: string; roomId: StationRoomV6;
}
export interface StationPortJournalV6 {
  version: 1; sequence: number; active: StationDockSessionV6 | null; receipts: StationPurchaseReceiptV6[];
  /** Additive V7 station terminal interactions; older V6 saves omit it. */
  servicesV7?: StationServiceReceiptV7[];
}
export const STATION_PORT_RECEIPT_LIMIT_V6 = 24;
export const createStationPortJournalV6 = (): StationPortJournalV6 =>
  ({ version: 1, sequence: 0, active: null, receipts: [] });
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) &&
  [Object.prototype,null].includes(Object.getPrototypeOf(value));
const exact = (value: Record<string, unknown>, keys: readonly string[]) =>
  Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));
const count = (v: unknown,max: number): v is number =>
  typeof v === "number" && Number.isSafeInteger(v) && v >= 0 && v <= max;

/** Same gear-upgrade prices and item behavior as the native armory; not a second unlock path. */
/** Floor coordinates are supplied from the controlled walker, not the ship's orbital viewport. */
function validStationFloorV7(point:unknown):point is StationWalkPointV7 {
  if (!record(point) || !exact(point,["x","y"])) return false;
  const bounds=STATION_INTERIOR_BOUNDS_V7;
  return typeof point.x==="number"&&Number.isFinite(point.x)&&
    typeof point.y==="number"&&Number.isFinite(point.y)&&
    point.x>=bounds.left&&point.x<=bounds.right&&
    point.y>=bounds.back&&point.y<=bounds.front;
}

export const STATION_SHOP_V6: readonly {
  gearId: GearId; stationId: "station-pilgrim-relay";
}[] = Object.freeze([
  {gearId:"motion-sensor",stationId:"station-pilgrim-relay"},
  {gearId:"audio-decoy",stationId:"station-pilgrim-relay"},
  {gearId:"netgun",stationId:"station-pilgrim-relay"},
  {gearId:"snare",stationId:"station-pilgrim-relay"},
]);
export const stationShopListingV6 = (gearId: string) =>
  STATION_SHOP_V6.find(item => item.gearId === gearId) ?? null;

export function readStationPortV6(raw: unknown): StationPortJournalV6 | null {
  if (!record(raw) || !exact(raw,["version","sequence","active","receipts",
        ...(Object.hasOwn(raw,"servicesV7")?["servicesV7"]:[])]) ||
      raw.version !== 1 || !count(raw.sequence,1024) || !Array.isArray(raw.receipts) ||
      raw.receipts.length > STATION_PORT_RECEIPT_LIMIT_V6) return null;
  const receipts: StationPurchaseReceiptV6[]=[];
  let previous=0;
  for (const item of raw.receipts) {
    if (!record(item) || !exact(item,["purchaseId","stationId","shipId","gearId","level","cost"]) ||
        !isShipId(item.shipId) || !stationPortSpecV6(String(item.stationId)) ||
        !/^port-v6-[1-9][0-9]*$/.test(String(item.purchaseId))) return null;
    const listing=stationShopListingV6(String(item.gearId));
    const n=Number(String(item.purchaseId).slice(8));
    const gear = GEAR.find(entry => entry.id === item.gearId);
    if (!listing || item.stationId !== listing.stationId || !gear ||
        !count(item.level,2) || item.level===0 ||
        item.cost !== gear.upgradeCosts[(item.level as 1|2)-1] ||
        !count(n,1024) || n<=previous || n>raw.sequence ||
        receipts.some(r=>r.gearId===item.gearId && r.level>=Number(item.level)))
      return null;
    previous=n;
    receipts.push({purchaseId:String(item.purchaseId),stationId:String(item.stationId),
      shipId:item.shipId,gearId:listing.gearId,level:item.level as 1|2,cost:item.cost as number});
  }
  let active:StationDockSessionV6|null=null;
  if (raw.active !== null) {
    const a=raw.active;
    if (!record(a) || !exact(a,["stationId","shipId","roomId","visited"]) ||
        !isShipId(a.shipId) || !Array.isArray(a.visited) || a.visited.length>12) return null;
    const port=stationPortSpecV6(String(a.stationId));
    if (!port || !port.rooms.some(r=>r.id===a.roomId) || a.visited[0] !== "airlock" ||
        new Set(a.visited).size !== a.visited.length ||
        !a.visited.every(id=>port.rooms.some(r=>r.id===id)) ||
        !a.visited.includes(a.roomId)) return null;
    // Every newly discovered compartment must connect to the already visited
    // graph. A forged save cannot leap from the airlock to an unlinked store,
    // reactor or protected sanctuary, even when all room IDs are real.
    const reachable = new Set<StationRoomV6>(["airlock"]);
    for (const visitedId of a.visited.slice(1) as StationRoomV6[]) {
      const links = port.rooms.find(room => room.id === visitedId)?.links ?? [];
      if (!links.some(link => reachable.has(link))) return null;
      reachable.add(visitedId);
    }
    active={stationId:port.stationId,shipId:a.shipId,roomId:a.roomId as StationRoomV6,
      visited:a.visited as StationRoomV6[]};
  }
  if (raw.sequence===0 && receipts.length) return null;
  let servicesV7:StationServiceReceiptV7[]|null=null;
  if(Object.hasOwn(raw,"servicesV7")) {
    if(!Array.isArray(raw.servicesV7) || raw.servicesV7.length>STATION_ROOM_SERVICES_V7.length)
      return null;
    servicesV7=[];
    for(const row of raw.servicesV7){
      if(!record(row)||!exact(row,["serviceId","stationId","roomId"])||
        typeof row.serviceId!=="string")return null;
      const service=stationRoomServiceV7(row.serviceId);
      if(!service||row.stationId!==service.stationId||row.roomId!==service.roomId||
        servicesV7.some(entry=>entry.serviceId===service.id))return null;
      servicesV7.push({serviceId:service.id,stationId:service.stationId,roomId:service.roomId});
    }
  }
  return {version:1,sequence:raw.sequence,active,receipts,
    ...(servicesV7?{servicesV7}:{})};
}
export type StationPortActionV6 =
  | {kind:"station-dock";stationId:string;flightHull:ShipId;position:GalaxyFlightPoint;aspect:number}
  | {kind:"station-move";roomId:StationRoomV6;flightHull:ShipId;position:StationWalkPointV7}
  | {kind:"station-undock";flightHull:ShipId}
  | {kind:"station-purchase";gearId:GearId;flightHull:ShipId;position:StationWalkPointV7}
  | {kind:"station-service";serviceId:string;flightHull:ShipId;position:StationWalkPointV7};
export interface StationPortContextV6 {
  systemId:string; shipId:ShipId; confirmedYear:number|null;
  stationRecon:StationReconJournalV3;
  marks:number; honor:number;
  unlockedGearIds: readonly GearId[];
  gearUpgrades: Readonly<Record<GearId,UpgradeLevel>>;
  completedMissionIds: readonly MissionId[];
  elapsedGameMs?: number;
}
export interface StationPortDecisionV6 {
  accepted:boolean; journal:StationPortJournalV6; message:string;
  purchase?:{gearId:GearId;nextLevel:1|2;cost:number};
}
export function actStationPortV6(
  original:StationPortJournalV6, action:StationPortActionV6, ctx:StationPortContextV6,
):StationPortDecisionV6 {
  const deny=(message:string):StationPortDecisionV6=>({accepted:false,journal:original,message});
  if(action.flightHull!==ctx.shipId)return deny("Le manifeste du port exige la coque réellement acquise.");
  if(action.kind==="station-dock") {
    if(ctx.elapsedGameMs!==undefined&&!validPlanetaryGameTimeV1(ctx.elapsedGameMs))
      return deny("Temps de navigation invalide.");
    if(original.active)return deny("Un autre accostage est déjà ouvert.");
    const port=stationPortSpecV6(action.stationId);
    const station=stationLocationV3(action.stationId,ctx.elapsedGameMs),profile=stationProfileV3(action.stationId);
    if(!port||!station||!profile||station.systemId!==ctx.systemId)return deny("Station hors de ce système.");
    if(port.era && (!Number.isSafeInteger(ctx.confirmedYear) ||
       ctx.confirmedYear!<port.era[0]||ctx.confirmedYear!>port.era[1]))
      return deny("Accostage interdit sans époque réellement confirmée.");
    const recon=ctx.stationRecon.find(entry=>entry.stationId===port.stationId);
    if(recon?.stage!==3||recon.shipId!==ctx.shipId)
      return deny("Termine les trois gestes de reconnaissance de station avec cette coque.");
    if(!record(action.position)||!Number.isFinite(action.position.x)||!Number.isFinite(action.position.y)||
        !Number.isFinite(action.aspect)||action.aspect<0.25||action.aspect>10||
        !isGalaxyFlightNear(galaxyFlightPointFromMapPosition(action.position,action.aspect),
          galaxyFlightPointFromMapPosition(station.station.position,action.aspect),7))
      return deny("Approche physiquement le sas de la station avant d'accoster.");
    return {accepted:true,journal:{...original,
      active:{stationId:port.stationId,shipId:ctx.shipId,roomId:"airlock",visited:["airlock"]}},
      message:"Sas autorisé : "+port.title+". Les compartiments sont accessibles depuis l'intérieur."};
  }
  const active=original.active;
  if(!active||active.shipId!==ctx.shipId||!stationPortSpecV6(active.stationId))
    return deny("Aucun accostage valide pour ce navire.");
  if(active.stationId!==stationLocationV3(active.stationId)?.station.id)
    return deny("Port d'origine disparu.");
  if(ctx.systemId!==stationLocationV3(active.stationId)?.systemId)
    return deny("Le port ne se trouve plus dans le système actif.");
  if(action.kind==="station-undock" && active.roomId!=="airlock")
    return deny("Rejoins le sas d'accès avant de désamarrer ; aucune téléportation depuis une autre salle.");
  if(action.kind==="station-undock")return{
    accepted:true,journal:{...original,active:null},message:"Désamarrage effectué ; voyage spatial de nouveau autorisé."};
  const port=stationPortSpecV6(active.stationId)!;
  if(action.kind==="station-move") {
    const current=port.rooms.find(r=>r.id===active.roomId);
    if(!current?.links.includes(action.roomId) || !port.rooms.some(r=>r.id===action.roomId))
      return deny("Cette salle n'est pas reliée au compartiment actuel.");
    if(!validStationFloorV7(action.position) ||
        !stationWalkCanEnterV7(current,action.roomId,action.position,port.rooms))
      return deny("La porte n'est pas à portée de la position du Yautja dans ce compartiment.");
    return {accepted:true,journal:{...original,active:{...active,roomId:action.roomId,
      visited:active.visited.includes(action.roomId)?active.visited:[...active.visited,action.roomId]}},
      message:"Compartiment atteint : "+port.rooms.find(r=>r.id===action.roomId)!.label};
  }
  if(action.kind==="station-service") {
    const service=stationRoomServiceV7(action.serviceId);
    if(!service||service.stationId!==active.stationId||service.roomId!==active.roomId)
      return deny("Ce terminal n'existe pas dans le compartiment accessible.");
    if(!validStationFloorV7(action.position)||!stationServiceInReachV7(service,action.position))
      return deny("Approche le terminal de ce compartiment pour l'utiliser.");
    if(original.servicesV7?.some(item=>item.serviceId===service.id))
      return deny("Cet enregistrement est déjà archivé dans le journal de station.");
    if((original.servicesV7?.length??0)>=STATION_ROOM_SERVICES_V7.length)
      return deny("Le carnet d'opérations de station est complet.");
    const receipt:StationServiceReceiptV7={serviceId:service.id,
      stationId:service.stationId,roomId:service.roomId};
    return {accepted:true,journal:{...original,servicesV7:[...(original.servicesV7??[]),receipt]},
      message:service.result};
  }
  if(active.roomId!=="market"||!port.commerce)return deny("Une amélioration doit être acquise au comptoir autorisé.");
  if(!validStationFloorV7(action.position)||
      !stationWalkNearV7(action.position,{x:360,y:261},43))
    return deny("Approche réellement le comptoir avant de payer cet équipement.");
  const listing=stationShopListingV6(action.gearId);
  const gear=GEAR.find(item=>item.id===action.gearId);
  if(!listing||listing.stationId!==port.stationId||!gear)return deny("Amélioration inconnue dans ce comptoir.");
  if(!ctx.unlockedGearIds.includes(gear.id))return deny("Cet équipement n'a pas encore été débloqué dans la campagne.");
  const current=ctx.gearUpgrades[gear.id];
  if(!count(current,2))return deny("Niveau d'équipement invalide.");
  if(current===2)return deny("Amélioration maximale déjà atteinte.");
  const nextLevel=(current+1) as 1|2;
  const cost=gear.upgradeCosts[current as 0|1];
  if(!Number.isSafeInteger(ctx.marks)||ctx.marks<cost)return deny("Marques de clan insuffisantes.");
  if(original.receipts.some(item=>item.gearId===gear.id&&item.level>=nextLevel))
    return deny("Ce palier d'amélioration est déjà enregistré : aucun second débit.");
  if(original.sequence>=1024||original.receipts.length>=STATION_PORT_RECEIPT_LIMIT_V6)
    return deny("Le registre d'achats est plein.");
  const seq=original.sequence+1;
  return {accepted:true,journal:{...original,sequence:seq,
    receipts:[...original.receipts,{purchaseId:"port-v6-"+seq,stationId:port.stationId,
      shipId:ctx.shipId,gearId:gear.id,level:nextLevel,cost}]},
    message:gear.name+" amélioré au palier "+nextLevel+" pour "+cost+" marques.",
    purchase:{gearId:gear.id,nextLevel,cost}};
}
