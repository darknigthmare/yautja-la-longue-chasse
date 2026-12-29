import {
  mobilityMaintenanceQuoteV266,mobilityServiceQuote,mobilityForgeCoolingOfferV1,wreckArmorOfferV22,
  FORGE_DELIVERY_MARKS,TROPHY_HALL_REFIT_MARKS,type OwnedMobility,type MobilityLedger,
} from '../systems/mobility/garageLedger';
import {MOBILITY_MODULES,mobilityDefinition,type MobilityDefinition} from '../systems/mobility/catalogue';
import {mobilityCourseLayout,type MobilityRoute} from '../systems/mobility/course';
import {DERELICT_RECOVERY_V23 as recovery} from '../systems/mobility/derelictRecoveryV23';
import {CHASSIS_LIMIT_PER_MODEL_V21,chassisCountV21} from '../systems/mobility/chassisV21';
import type {MotorDesk} from './convoy';
import {SLED,BIKE,CARRIER,SKIMMER,type ShopCommand} from './motorLedger';

export type Chassis={record:OwnedMobility;chassisIdV21?:string;name:string};
export type Offer={name:string;hint:string;action?:ShopCommand|'cancel';reason?:string};
export type Departure={id:string;model:string;name:string;tag:string;offer:Offer;route?:MobilityRoute};
export function fleet(l?:MobilityLedger):Chassis[]{
  if(!l)return [];
  const first=l.owned.map(record=>({record,name:'Châssis d’origine'}));
  const others=(l.chassisV21?.entries??[]).map(record=>({record,chassisIdV21:record.chassisIdV21,
    name:'Châssis '+record.chassisIdV21.slice(-4)}));
  const lost=l.derelictV23?.commissioned?.vehicle;
  return [...first,...others,...(lost?[{record:lost,chassisIdV21:lost.chassisIdV21,name:'Châssis du ravin'}]:[])];
}
export const authorization=(d:MotorDesk)=>d.actor.exile?'Sous le coup d’un exil.':
  !d.ledger?.circulationPermit?'Termine l’initiation.':
  d.actor.rankId==='young-blood'?'Rang Blooded requis.':
  d.ledger.recoveryDebt?'Règle le remorquage.':undefined;
export function departures(d:MotorDesk){
  const l=d.ledger,list:Departure[]=[],owned=fleet(l);
  const primary=(id:string)=>owned.find(t=>t.record.id===id&&!t.chassisIdV21);
  const add=(model:string,route:MobilityRoute|undefined,name:string,hint:string,options:{
    loaned?:boolean;need?:string;slot?:Chassis;tag?:string;
  }={})=>{
    const {loaned=false,slot,need}=options;
    const def=mobilityCourseLayout(route),lesson=loaned&&model===SLED,frame=slot??primary(model);
    const reason=d.actor.exile?'Sous le coup d’un exil.':lesson?undefined:
      authorization(d)??need??(!loaned&&!frame?'Châssis personnel requis.':
        !loaned&&frame&&(frame.record.energy<10||frame.record.condition<25)?'Rends-toi à l’atelier.':undefined);
    const ref=slot?.chassisIdV21;
    list.push({model,id:route??(lesson?'lesson':ref??model),route,name,
      tag:options.tag??(loaned?'Prêt':'Personnel')+' · '+def.cargo.kg+' kg',
      offer:{name:lesson?'Réserver le Grav-Sled':'Réserver au dépôt',hint,reason,
        action:{type:'start',modelId:model,loaned,route,...(ref?{chassisIdV21:ref}:{})}}});
  };
  add(SLED,undefined,'Initiation au Grav-Sled',
    'Suis les balises 1 et 2, arrête-toi pour charger 25 kg, puis franchis la troisième. Décharge au dépôt avec au moins 50 % de coque après 10 s de conduite.',
    {loaned:true,tag:l?.circulationPermit?'Rejouer · 25 kg':'Premier départ · 25 kg'});
  for(const slot of owned){
    if(slot.record.id===CARRIER||slot.record.id===SKIMMER)continue;
    add(slot.record.id,undefined,slot.record.id===SLED?'Essai du Grav-Sled':'Essai du glisseur',
      'Éprouve le freinage, la poussée et la tenue sur sol meuble. Ce châssis conserve son usure et sa charge.',
      {slot,tag:slot.name});
  }
  const bike=primary(BIKE)?.record,carrier=primary(CARRIER)?.record;
  add(BIKE,'forge-delivery','Livraison des Forges',
    'Remonte par le quai, embarque la caisse de 25 kg et reviens par la troisième balise. Gain unique de '+FORGE_DELIVERY_MARKS+' marques et un échangeur à retirer à l’atelier.',
    {need:l?.forgeDelivery?'Livraison déjà honorée.':undefined});
  add(BIKE,'wreck-recovery','Ravin des épaves',
    'Récupère un assemblage de blindage au-delà du sol meuble et rapporte-le au dépôt. L’atelier peut greffer cette pièce sur une machine.',
    {need:l?.wreckSalvageV22?'Pièce déjà rapportée.':bike&&(bike.condition<65||bike.energy<70)?'Coque à 65 % et énergie à 70 % requises.':undefined});
  const transport='Transporte le coffre de 75 kg du quai à la remise. Prévois une distance de freinage supérieure une fois chargé.';
  add(CARRIER,'trophy-convoy','Porteur du clan',transport,
    {loaned:true,need:!d.actor.display?'Expose une prise au mur des trophées du vaisseau.':undefined});
  if(carrier){
    add(CARRIER,'trophy-convoy','Porteur personnel',transport);
    list.at(-1)!.id='own-carrier';
  }
  const permit=l?.derelictV23;
  add(CARRIER,'derelict-haul','Ravin des Anciens',
    'Attelle les 150 kg au deuxième quai. Laisse la remorque s’aligner. Son intégrité doit rester à 35 % ou plus au retour.',
    {need:permit?.recovered?'Carcasse déjà rapportée.':!carrier?'Agrandis la salle des trophées du vaisseau.':
      !permit?'Demande le mandat au comptoir.':carrier.condition<70||carrier.energy<80?'Coque à 70 % et énergie à 80 % requises.':undefined});
  add(SKIMMER,'dunes-crossing','Piste des dunes','Sur le sable la poussée reste franche. Sur la roche, compense le vent de travers.',
    {need:!l?.sandSkimmer?d.mandibles?'Retire le Skimmer au comptoir des Forges.':'Mandibules de la Matriarche de Serekh-9 requises.':undefined});
  return list;
}
export function exchanges(d:MotorDesk):Offer[]{
  const l=d.ledger,gift=l?.trainingReward,fee=l?.recoveryDebt;
  const need=authorization(d),bike=mobilityDefinition(BIKE)!;
  const count=l?chassisCountV21(l,BIKE):0,permit=l?.derelictV23;
  const out:Offer[]=[];
  if(fee)out.push({name:'Régler le remorquage',hint:'Solde les sorties de secours avant une autre commande.',
    action:{type:'settle-recovery',expectedCost:fee}});
  if(gift?.status!=='claimed')out.push({name:'Recevoir le Grav-Sled',
    hint:'Le clan te confie le châssis du premier tour accompli au rang Blooded, avec son usure et sa réserve réelles.',
    action:gift?{type:'claim-training',rewardRunId:gift.runId}:undefined,reason:need??(!gift?'Refais l’initiation au rang Blooded.':undefined)});
  out.push({name:count?'Échanger pour un autre châssis':'Obtenir le glisseur de clan',
    hint:'Un exemplaire indépendant avec son propre noyau, son compteur, ses modules et sa livrée.',
    action:{type:count?'buy-chassis-v21':'buy',modelId:BIKE,expectedCost:bike.purchasePrice!},
    reason:need??(count>=CHASSIS_LIMIT_PER_MODEL_V21?'Trois exemplaires déjà inscrits.':undefined)});
  if(!l?.sandSkimmer)out.push({name:'Recevoir le Skimmer des dunes',
    hint:'Après le retour de Serekh-9, le clan confie le Skimmer au vainqueur. Les mandibules restent au mur du hangar.',
    action:d.mandibles?{type:'claim-sand-skimmer',trophyId:d.mandibles.trophyId}:undefined,
    reason:need??(!d.mandibles?'Achève la chasse de la Matriarche et rejoins l’orbite.':undefined)});
  if(!l?.trophyHallRefit)out.push({name:'Porteur personnel',
    hint:'Sur le vaisseau, expose une prise puis investis '+TROPHY_HALL_REFIT_MARKS+' marques près du mur. Deux alcôves et un porteur accompagnent les travaux.'});
  if(!permit)out.push({name:'Demander le mandat des Anciens',
    hint:'Le clan examine ta conduite avant de te confier une carcasse à récupérer.',
    action:{type:'authorize-derelict-v23'},reason:need??(!count||!l?.trophyHallRefit||count>=CHASSIS_LIMIT_PER_MODEL_V21||
      d.actor.honor<recovery.requiredHonor?'Porteur, glisseur, emplacement libre et 100 d’honneur requis.':undefined)});
  if(permit?.recovered&&!permit.commissioned&&!permit.returnedToClan){
    const runId=permit.recovered.runId;
    out.push({name:'Restaurer la carcasse',hint:'Le châssis entre au hangar à 20 % de coque et 5 % d’énergie. Il faut encore le remettre en état.',
      reason:need,action:{type:'commission-derelict-v23',runId,expectedCost:recovery.restorationMarks}},
      {name:'Restituer la carcasse au clan',hint:'Le maître des Forges reprend définitivement la carcasse, sans attribution de châssis.',
        reason:need,action:{type:'return-derelict-to-clan-v23',runId}});
  }
  return out;
}
export function workOrders(l:MobilityLedger,slot:Chassis):Offer[]{
  const {record:v,chassisIdV21:id}=slot,modelId=v.id;
  const q={modelId,...(id?{chassisIdV21:id}:{})},offers:Offer[]=[];
  const both=mobilityMaintenanceQuoteV266(l,modelId,id);
  if(both){
    if(both.repairCost&&both.rechargeCost)offers.push({name:'Entretien complet',
      hint:'Réparer et recharger ensemble. Une seule inscription au registre.',
      action:{type:'maintenance-v266',...q,expectedCost:both.total,expectedRepairCost:both.repairCost,expectedRechargeCost:both.rechargeCost}});
    if(both.repairCost)offers.push({name:'Réparer',hint:'Restaure la coque.',action:{type:'repair',...q,expectedCost:both.repairCost}});
    if(both.rechargeCost)offers.push({name:'Recharger',hint:'Remplit la réserve du noyau.',action:{type:'recharge',...q,expectedCost:both.rechargeCost}});
  }
  const cooling=mobilityForgeCoolingOfferV1(l),armor=wreckArmorOfferV22(l,modelId,id);
  if(cooling.eligible&&cooling.runId&&modelId===BIKE&&!id)offers.push({name:'Monter l’échangeur de livraison',
    hint:'La pièce gagnée à la livraison améliore le refroidissement du glisseur d’origine.',
    action:{type:'claim-forge-cooling',runId:cooling.runId}});
  if(armor.eligible&&armor.runId)offers.push({name:'Greffer le blindage récupéré',hint:'La refonte consomme l’assemblage du ravin.',
    action:{type:'install-wreck-armor-v22',...q,runId:armor.runId,expectedCost:armor.cost}});
  for(const m of MOBILITY_MODULES){
    const n=v.upgrades[m.id];
    const expectedCost=mobilityServiceQuote(l,modelId,'upgrade',m.id,id);
    offers.push({name:m.name+' · '+n+'/3',hint:m.description.replace(' ; ','. ').replace(' : ',' · '),
      action:expectedCost!==null?{type:'upgrade',...q,module:m.id,expectedCost}:undefined,reason:n===3?'Niveau maximal.':undefined});
  }
  return offers;
}
export const rankOf=(d:MobilityDefinition)=>d.minimumRank==='blooded'?'Blooded':d.minimumRank==='elite'?'Elite':'Elder';
