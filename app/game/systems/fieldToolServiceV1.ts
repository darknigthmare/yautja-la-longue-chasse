import { normalizeFieldToolPostV2, sameFieldToolPostV2, type FieldToolPostV2 } from "./fieldToolPostV2";
import type { SaveGame } from "../types";
import { normalizeHarvestInventoryV112, type HarvestInventoryV112, type FieldToolServiceV1 } from "./harvestInventoryV112";

export const FIELD_TOOL_SERVICE_ID_V1 = "flaying-tool-reinforcement-v1";
export const FIELD_TOOL_SERVICE_WORK_V1 = 3;
export type FieldToolServiceActionV1 = "tool-service-work" | "tool-service-pause" | "tool-service-resume" | "tool-service-receive" | "tool-service-take-charge";
export interface FieldToolServiceContextV1 {atForge:boolean;post?:FieldToolPostV2|null}
export interface FieldToolServiceResultV1 { ok:boolean; save:SaveGame; message:string }
export const fieldToolServiceRequestV1=(order:FieldToolServiceV1):string=>order.id+"@"+order.revision;
const key=(row:HarvestInventoryV112["archive"][number])=>JSON.stringify([row.speciesId,row.partId]);

/** Accept exactly the native two-unit debit, preserving both recipes' quality rounding.
 * No new stock, specimen, sharpness, marks or upgrade can enter with the order.
 */
export function depositFieldToolServiceV1(
  save:SaveGame, paid:HarvestInventoryV112, source:FieldToolServiceV1["source"], context:FieldToolServiceContextV1,
):FieldToolServiceResultV1 {
  const refuse=(message:string):FieldToolServiceResultV1=>({ok:false,save,message});
  const ledger=normalizeHarvestInventoryV112(save.inventory.harvestV112);
  const normalizedPaid=normalizeHarvestInventoryV112(paid);
  if(!context.atForge)return refuse("Rejoins un poste de forge : aucun outil n'est déposé ici.");
  const post=context.post===undefined?undefined:normalizeFieldToolPostV2(context.post);
  if(context.post!==undefined&&!post)return refuse("Aucun poste physique confirmé : outil et matières restent disponibles.");
  if(!ledger || !normalizedPaid || !save.inventory.fieldToolIds.includes("flaying-tool"))
    return refuse("Outil ou registre indisponible : aucun matériau dépensé.");
  if(ledger.reinforcedTool || ledger.fieldToolServiceV1)return refuse("Un renfort ou une commande existe déjà : aucun second débit.");
  if(!["bone","CL7","CL15"].includes(source))return refuse("Recette de renfort inconnue.");
  if(JSON.stringify({...ledger,archive:[]})!==JSON.stringify({...normalizedPaid,archive:[]}))
    return refuse("Le devis modifie autre chose que les matières : dépôt refusé.");
  const materials:FieldToolServiceV1["materials"]=[];
  for(const before of ledger.archive) {
    const after=normalizedPaid.archive.find(row=>key(row)===key(before));
    if(after && (after.label!==before.label || after.count>before.count))return refuse("Débit de forge incohérent.");
    const removed=before.count-(after?.count??0);
    if(!removed) {
      if(after?.qualityTotal!==before.qualityTotal)return refuse("Qualité de matière modifiée sans débit.");
      continue;
    }
    if(source==="bone" ? before.partId!=="bone" :
      before.speciesId!=="echange-clan-v147" || before.partId!==source)return refuse("Le lot ne correspond pas au devis.");
    const remaining=before.count-removed;
    const expectedQuality=remaining===0?0:source==="bone"
      ? Number((BigInt(before.qualityTotal)*BigInt(remaining)+BigInt(before.count)/BigInt(2))/BigInt(before.count))
      : before.qualityTotal-Math.floor(before.qualityTotal*removed/before.count);
    if((after?.qualityTotal??0)!==expectedQuality)return refuse("La qualité retirée ne correspond pas à la recette.");
    materials.push({...before,count:removed,qualityTotal:before.qualityTotal-expectedQuality});
  }
  if(normalizedPaid.archive.some(row=>!ledger.archive.some(before=>key(before)===key(row))) ||
    materials.reduce((sum,row)=>sum+row.count,0)!==2)return refuse("Deux matières exactes sont requises, sans nouveau lot.");
  const order:FieldToolServiceV1={version:1,id:FIELD_TOOL_SERVICE_ID_V1,source,status:"working",
    workDone:0,revision:0,lastAction:"deposit",materials,
    ...(post?{postV2:{version:2 as const,post,origin:"deposit" as const}}:{})};
  const next=normalizeHarvestInventoryV112({...normalizedPaid,fieldToolServiceV1:order});
  if(!next)return refuse("Commande non conservable : outil et matières restent à leur place.");
  return {ok:true,save:{...save,inventory:{...save.inventory,harvestV112:next}},
    message:"Flaying Tool déposé à la forge ; deux matières réservées et payées. Trois gestes puis une remise sont nécessaires. Aucun renfort installé."};
}

/** Each UI command names the stable order and expected revision.
 * An immediate retry acknowledges the same effect rather than performing it twice.
 */
export function actFieldToolServiceV1(
  save:SaveGame, action:string, request:string, context:FieldToolServiceContextV1,
):FieldToolServiceResultV1 {
  const refuse=(message:string):FieldToolServiceResultV1=>({ok:false,save,message});
  const ledger=normalizeHarvestInventoryV112(save.inventory.harvestV112),order=ledger?.fieldToolServiceV1;
  if(!context.atForge)return refuse("Rejoins le poste de forge pour reprendre ou recevoir cet outil.");
  if(!ledger || !order || !save.inventory.fieldToolIds.includes("flaying-tool"))
    return refuse("Aucune commande recevable pour cet outil.");
  const command=action==="tool-service-work"?"work":action==="tool-service-pause"?"pause":
    action==="tool-service-resume"?"resume":action==="tool-service-receive"?"receive":
    action==="tool-service-take-charge"?"take-charge":null;
  if(!command)return refuse("Geste de forge inconnu.");
  const post=context.post===undefined?undefined:normalizeFieldToolPostV2(context.post);
  if(order.postV2&&!sameFieldToolPostV2(order.postV2.post,post))
    return refuse("Cet outil reste au poste de dépôt. Rejoins ce même lieu pour travailler ou recevoir l’outil.");
  if(!order.postV2&&context.post!==undefined&&command!=="take-charge")
    return refuse("Le lieu de cette ancienne commande n’a pas été consigné. Choisis explicitement de la reprendre ici.");
  if(order.revision>0 && request===order.id+"@"+(order.revision-1) && order.lastAction===command)
    return {ok:true,save,message:"Ce même geste est déjà enregistré. Aucun nouveau coût ni travail ajouté."};
  if(request!==fieldToolServiceRequestV1(order))return refuse("La commande a changé. Relis son état avant un nouveau geste.");
  if(order.revision===Number.MAX_SAFE_INTEGER)return refuse("Le registre est plein ; l'outil reste conservé au poste.");
  if(command==="take-charge") {
    if(order.postV2||!post||order.status==="received")return refuse("Cette commande ne peut pas être prise en charge ici.");
    const next=normalizeHarvestInventoryV112({...ledger,fieldToolServiceV1:{...order,
      revision:order.revision+1,lastAction:"take-charge",postV2:{version:2,post,origin:"unrecorded"}}});
    return next?{ok:true,save:{...save,inventory:{...save.inventory,harvestV112:next}},
      message:"Commande reprise à ce poste. Origine non consignée ; outil, matières payées et travail conservés sans nouveau coût."}:
      refuse("La prise en charge n’est pas conservable ; la commande reste intacte.");
  }
  if(command==="work" && order.status!=="working" ||
    command==="pause" && order.status!=="working" ||
    command==="resume" && order.status!=="paused" ||
    command==="receive" && order.status!=="ready")return refuse("Ce geste ne correspond pas à l'état du travail.");
  const workDone=order.workDone+(command==="work"?1:0);
  const status:FieldToolServiceV1["status"]=command==="receive"?"received":command==="pause"?"paused":
    workDone===FIELD_TOOL_SERVICE_WORK_V1?"ready":"working";
  const updated:FieldToolServiceV1={...order,status,workDone,revision:order.revision+1,lastAction:command};
  const next=normalizeHarvestInventoryV112({...ledger,fieldToolServiceV1:updated,
    ...(command==="receive"?{reinforcedTool:true as const,...(order.source!=="bone"
      ?{forgedToolReceiptV1:{version:1 as const,clanId:order.source,materialUnits:2 as const}}:{})}:{})});
  if(!next)return refuse("Le registre refuse ce geste ; l'outil et les matières restent conservés.");
  return {ok:true,save:{...save,inventory:{...save.inventory,harvestV112:next}},
    message:command==="receive"?"Flaying Tool remis et renfort installé. Usure 5 → 4 ; état du tranchant conservé.":
      command==="pause"?"Travail suspendu. Outil, matières payées et gestes conservés au poste.":
      command==="resume"?"Travail repris sans nouveau paiement.":
      status==="ready"?"Renfort terminé. Reprends le Flaying Tool au poste pour l'installer.":
      "Geste enregistré "+workDone+"/"+FIELD_TOOL_SERVICE_WORK_V1+"."};
}
