import type { StationRoomV6 } from "./spaceStationPortV6";
import { stationWalkNearV7, type StationWalkPointV7 } from "./stationInteriorTraversalV7";

/**
 * Original neutral residents — NOT historical crew members resurrected from
 * Predator or Alien films. Human archives remain uninhabited. A resident is
 * an ambient encounter, not an automatically recruited companion or vendor.
 */
export type StationResidentRoleV8 = "warden" | "merchant" | "technician" |
  "archivist" | "guardian" | "repair-drone" | "security-drone";
export type StationResidentLookV8 = "yautja" | "alien" | "synthetic" | "drone";
export interface StationResidentV8 {
  id: string;
  stationId: string;
  roomId: StationRoomV6;
  name: string;
  role: StationResidentRoleV8;
  look: StationResidentLookV8;
  patrol: { from: StationWalkPointV7; to: StationWalkPointV7; periodSeconds: number };
  lines: readonly string[];
}
export const STATION_RESIDENTS_V8: readonly StationResidentV8[] = Object.freeze([
  {
    id:"pilgrim-warden",stationId:"station-pilgrim-relay",roomId:"concourse",
    name:"Gardien du Pèlerin",role:"warden",look:"yautja",
    patrol:{from:{x:218,y:315},to:{x:468,y:315},periodSeconds:9},
    lines:[
      "Le Relais du Pèlerin accueille les chasseurs qui respectent les passages neutres.",
      "Aucun trophée ne justifie d'attaquer un marchand sans défense.",
    ],
  },
  {
    id:"pilgrim-merchant",stationId:"station-pilgrim-relay",roomId:"market",
    name:"Courtière de matériel",role:"merchant",look:"alien",
    patrol:{from:{x:458,y:301},to:{x:473,y:301},periodSeconds:11},
    lines:[
      "Mes outils améliorent les équipements que tu possèdes déjà.",
      "Je ne vends ni coques, ni chasseurs, ni trophées volés : consulte le comptoir.",
    ],
  },
  {
    id:"pilgrim-pilot",stationId:"station-pilgrim-relay",roomId:"hangar",
    name:"Technicien du quai",role:"technician",look:"alien",
    patrol:{from:{x:232,y:311},to:{x:499,y:311},periodSeconds:12},
    lines:[
      "Les navires dans cette baie ont des propriétaires. Regarde, mais ne touche pas.",
      "Un plan de coque ne remplace pas un reçu d'acquisition.",
    ],
  },
  {
    id:"watcher-drone",stationId:"station-watcher-platform",roomId:"concourse",
    name:"Drone de ronde inactif",role:"security-drone",look:"drone",
    patrol:{from:{x:245,y:316},to:{x:485,y:316},periodSeconds:13},
    lines:[
      "PROTOCOLE ARCHIVE : dernier relais civil hors ligne.",
      "ACCÈS INVITÉ : seuls les journaux de télémétrie non protégés restent consultables.",
    ],
  },
  {
    id:"watcher-repair",stationId:"station-watcher-platform",roomId:"engineering",
    name:"Automate du recycleur",role:"repair-drone",look:"drone",
    patrol:{from:{x:456,y:314},to:{x:482,y:314},periodSeconds:8},
    lines:[
      "COLMATAGE LOCAL DISPONIBLE : active le terminal de recyclage.",
      "Les compartiments des résidents ne doivent pas être considérés comme occupés.",
    ],
  },
  {
    id:"acheron-sentinel",stationId:"station-acheron-orbital-city",roomId:"concourse",
    name:"Sentinelle de conservation",role:"security-drone",look:"synthetic",
    patrol:{from:{x:235,y:316},to:{x:487,y:316},periodSeconds:12},
    lines:[
      "Ce quartier est fermé. Le registre d'évacuation est disponible aux archives.",
      "Aucun résident actif n'est enregistré par la mémoire de cette station.",
    ],
  },
  {
    id:"herd-guardian",stationId:"station-herd-sanctuary",roomId:"concourse",
    name:"Garde de la Harde",role:"guardian",look:"yautja",
    patrol:{from:{x:225,y:314},to:{x:491,y:314},periodSeconds:10},
    lines:[
      "La réserve protège ses jeunes et ses espèces fragiles. Ici, l'honneur se mesure à la retenue.",
      "Les seules proies autorisées sont celles que les maîtres de chasse ont reconnues.",
    ],
  },
  {
    id:"herd-archivist",stationId:"station-herd-sanctuary",roomId:"archive",
    name:"Conservatrice de la Harde",role:"archivist",look:"yautja",
    patrol:{from:{x:468,y:306},to:{x:486,y:306},periodSeconds:11},
    lines:[
      "Chaque masque contient la mémoire de ses traques. Aucun crâne inconnu ne reçoit un nom sans preuve.",
      "Les anciennes espèces des tableaux de chasse ne sont pas toutes identifiées.",
    ],
  },
  {
    id:"vardos-warden",stationId:"station-vardos-shipyard",roomId:"concourse",
    name:"Maître de quart Vardos",role:"warden",look:"yautja",
    patrol:{from:{x:227,y:312},to:{x:496,y:312},periodSeconds:11},
    lines:[
      "Vardos est un chantier disputé. Ne revendique pas ce qui n'appartient pas à ton clan.",
      "La possession d'une coque est attestée par le reçu du chantier.",
    ],
  },
  {
    id:"vardos-maintenance",stationId:"station-vardos-shipyard",roomId:"engineering",
    name:"Drone de maintenance",role:"repair-drone",look:"drone",
    patrol:{from:{x:457,y:313},to:{x:486,y:313},periodSeconds:10},
    lines:[
      "BRAS INDUSTRIEL EN ALERTE. Consulte le terminal de sécurité avant toute réparation.",
      "Un traitement local ne débloque pas de réparation gratuite du vaisseau.",
    ],
  },
  {
    id:"pulsar-servitor",stationId:"station-pulsar-beacon",roomId:"beacon",
    name:"Serviteur du phare",role:"repair-drone",look:"drone",
    patrol:{from:{x:453,y:307},to:{x:479,y:307},periodSeconds:13},
    lines:[
      "PHARE ACTIF : séquence répétitive, origine des anciens signaux non déterminée.",
      "Aucune présence biologique n'est confirmée sur ce relais automatique.",
    ],
  },
]);

export const residentsInStationRoomV8 = (stationId:string,roomId:StationRoomV6) =>
  STATION_RESIDENTS_V8.filter(item=>item.stationId===stationId&&item.roomId===roomId);

const clamp01=(n:number)=>Math.max(0,Math.min(1,n));
export function residentPositionV8(
  resident:StationResidentV8, elapsedSeconds:number,
):StationWalkPointV7 & { facing:"left"|"right"; walking:boolean } {
  const period=resident.patrol.periodSeconds;
  const half=period/2;
  const t=Number.isFinite(elapsedSeconds)&&Number.isFinite(period)&&period>0
    ? ((elapsedSeconds%period)+period)%period:0;
  const forward=t<half;
  const ratio=forward?t/half:1-(t-half)/half;
  const eased=clamp01(ratio)*clamp01(ratio)*(3-2*clamp01(ratio));
  return {
    x:resident.patrol.from.x+(resident.patrol.to.x-resident.patrol.from.x)*eased,
    y:resident.patrol.from.y+(resident.patrol.to.y-resident.patrol.from.y)*eased,
    facing:forward?"right":"left",
    walking:Math.abs(resident.patrol.to.x-resident.patrol.from.x)>40 &&
      ratio>.025&&ratio<.975,
  };
}
export function residentInConversationRangeV8(
  resident:StationResidentV8,elapsedSeconds:number,walker:StationWalkPointV7,
):boolean {
  return stationWalkNearV7(residentPositionV8(resident,elapsedSeconds),walker,54);
}
export function auditStationResidentsV8():string[] {
  const issues:string[]=[];
  const ids=new Set<string>();
  for(const resident of STATION_RESIDENTS_V8){
    if(ids.has(resident.id)||!resident.lines.length||resident.lines.some(line=>!line))
      issues.push("invalid or duplicate resident: "+resident.id);
    ids.add(resident.id);
    for(const point of [resident.patrol.from,resident.patrol.to]){
      if(point.x<195||point.x>510||point.y<270||point.y>350)
        issues.push("resident out of walkable patrol zone: "+resident.id);
    }
  }
  return issues;
}
