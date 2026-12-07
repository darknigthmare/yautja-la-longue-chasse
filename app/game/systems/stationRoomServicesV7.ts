import type { StationRoomV6 } from "./spaceStationPortV6";
import { stationWalkNearV7, type StationWalkPointV7 } from "./stationInteriorTraversalV7";

/**
 * Station activities available after a real dock and on-foot visit.
 * No fake economy, NPC capture, crew recruitment, ship receipt or film item.
 * Each interaction is unique in the existing V159 station journal.
 */
export type StationRoomServiceKindV7 = "archive" | "repair" | "survey" | "security";
export interface StationRoomServiceV7 {
  id: string;
  stationId: string;
  roomId: StationRoomV6;
  kind: StationRoomServiceKindV7;
  title: string;
  description: string;
  result: string;
  position: StationWalkPointV7;
}
const middle={x:360,y:261} as const;
export const STATION_ROOM_SERVICES_V7: readonly StationRoomServiceV7[] = Object.freeze([
  { id:"pilgrim-archive-index",stationId:"station-pilgrim-relay",roomId:"archive",
    kind:"archive",title:"Déchiffrer le registre des trajets",
    description:"Lire les routes historiques du relais sans réclamer un passage interdit.",
    result:"Index du relais déchiffré : une carte d'archives n'autorise aucun voyage.",
    position:middle },
  { id:"pilgrim-hangar-inspection",stationId:"station-pilgrim-relay",roomId:"hangar",
    kind:"survey",title:"Identifier les coques en réparation",
    description:"Inspecter à distance les silhouettes amarrées, sans en acquérir la propriété.",
    result:"Inspection du hangar inscrite. Aucun chasseur ni vaisseau n'est recruté.",
    position:middle },
  { id:"watcher-archive",stationId:"station-watcher-platform",roomId:"archive",
    kind:"archive",title:"Consulter la mémoire de l'observatoire",
    description:"Récupérer un dossier de télémétrie du poste abandonné.",
    result:"Archives des Veilleurs consultées sans modifier les événements du passé.",
    position:middle },
  { id:"watcher-air-pump",stationId:"station-watcher-platform",roomId:"engineering",
    kind:"repair",title:"Réamorcer le recyclage atmosphérique",
    description:"Mettre en sécurité la machine de traitement d'air automatisée.",
    result:"Filtration de secours stabilisée dans ce compartiment.",
    position:middle },
  { id:"acheron-civil-log",stationId:"station-acheron-orbital-city",roomId:"archive",
    kind:"archive",title:"Lire le journal d'évacuation",
    description:"Consulter des enregistrements civils sans désigner des innocents comme des proies.",
    result:"Journal civil lu. Aucune victime historique n'est réintroduite dans le jeu.",
    position:middle },
  { id:"acheron-pressure-valve",stationId:"station-acheron-orbital-city",roomId:"engineering",
    kind:"repair",title:"Isoler un conduit de pression",
    description:"Fermer une vanne locale de recyclage ; opération de maintenance, pas d'abordage.",
    result:"Vanne isolée ; les compartiments de maintenance sont stabilisés.",
    position:middle },
  { id:"herd-bestiary",stationId:"station-herd-sanctuary",roomId:"archive",
    kind:"archive",title:"Étudier les fiches du bestiaire",
    description:"Cataloguer des espèces protégées sans ouvrir les enclos.",
    result:"Espèces protégées consignées : aucun animal ni trophée transféré.",
    position:middle },
  { id:"herd-enclosure-inspection",stationId:"station-herd-sanctuary",roomId:"sanctuary",
    kind:"survey",title:"Contrôler les barrières de l'enclos",
    description:"Examiner l'état des champs de confinement depuis la galerie vitrée.",
    result:"Inspection des enclos terminée sans perturber les créatures.",
    position:middle },
  { id:"vardos-engineering",stationId:"station-vardos-shipyard",roomId:"engineering",
    kind:"repair",title:"Sécuriser un bras industriel",
    description:"Désarmer la commande d'un bras automatisé pour éviter un accident.",
    result:"Bras industriel sécurisé. Le chantier reste sous son autorité de clan.",
    position:middle },
  { id:"vardos-hull-register",stationId:"station-vardos-shipyard",roomId:"archive",
    kind:"archive",title:"Examiner les plans de coque",
    description:"Comparer les plans de différents navires sans toucher à leurs reçus de propriété.",
    result:"Plans consultés. Aucune coque supplémentaire n'est livrée.",
    position:middle },
  { id:"pulsar-align-beacon",stationId:"station-pulsar-beacon",roomId:"beacon",
    kind:"security",title:"Synchroniser le phare",
    description:"Vérifier le cycle de l'émetteur autonome, sans injecter de fausse route.",
    result:"Émission synchronisée ; le signal a été archivé localement.",
    position:middle },
  { id:"pulsar-memory",stationId:"station-pulsar-beacon",roomId:"archive",
    kind:"archive",title:"Lire les anciens signaux",
    description:"Dépouiller la mémoire du phare, sans décréter la présence d'un Engineer.",
    result:"Spectres des signaux analysés. Aucune identification de race arbitraire.",
    position:middle },
]);
export const stationRoomServiceV7=(id:string)=>
  STATION_ROOM_SERVICES_V7.find(service=>service.id===id)??null;
export const stationServicesInRoomV7=(stationId:string,roomId:StationRoomV6)=>
  STATION_ROOM_SERVICES_V7.filter(service=>service.stationId===stationId&&service.roomId===roomId);
export function stationServiceInReachV7(
  service:StationRoomServiceV7, point:StationWalkPointV7,
):boolean {
  return stationWalkNearV7(service.position,point,43);
}
export function auditStationRoomServicesV7():string[] {
  const issues:string[]=[];
  const ids=new Set<string>();
  for(const service of STATION_ROOM_SERVICES_V7){
    if(ids.has(service.id))issues.push("duplicate "+service.id);
    ids.add(service.id);
    if(!service.title||!service.result||service.position.x<0||service.position.y<0)
      issues.push("invalid "+service.id);
  }
  return issues;
}
