/** Stable identities of existing physical posts. No station is created by a screen name. */
export type FieldToolPostV2 =
  | {kind:"homeworld";buildingId:"deep-forge";pointId:"forge-service"}
  | {kind:"homeworld";buildingId:"market-armory";pointId:"market-service"}
  | {kind:"personal";shipId:string;instanceId:string;roomId:"wall-armory";stationId:"wall-armory"};
export interface FieldToolPostReceiptV2 {
  version:2; post:FieldToolPostV2; origin:"deposit"|"unrecorded";
}
const object=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const id=(v:unknown):v is string=>typeof v==="string"&&v.length>0&&v.length<=256&&![...v].some(char=>char.charCodeAt(0)<32);
export function normalizeFieldToolPostV2(raw:unknown):FieldToolPostV2|null {
  if(!object(raw))return null;
  if(raw.kind==="homeworld"&&Object.keys(raw).length===3) {
    if(raw.buildingId==="deep-forge"&&raw.pointId==="forge-service")
      return {kind:"homeworld",buildingId:"deep-forge",pointId:"forge-service"};
    if(raw.buildingId==="market-armory"&&raw.pointId==="market-service")
      return {kind:"homeworld",buildingId:"market-armory",pointId:"market-service"};
  }
  if(raw.kind==="personal"&&Object.keys(raw).length===5&&id(raw.shipId)&&id(raw.instanceId)&&
    raw.roomId==="wall-armory"&&raw.stationId==="wall-armory")
    return {kind:"personal",shipId:raw.shipId,instanceId:raw.instanceId,roomId:"wall-armory",stationId:"wall-armory"};
  return null;
}
export function normalizeFieldToolPostReceiptV2(raw:unknown):FieldToolPostReceiptV2|null {
  if(!object(raw)||Object.keys(raw).length!==3||raw.version!==2||
    typeof raw.origin!=="string"||!["deposit","unrecorded"].includes(raw.origin))return null;
  const post=normalizeFieldToolPostV2(raw.post);
  return post?{version:2,post,origin:raw.origin as FieldToolPostReceiptV2["origin"]}:null;
}
export function sameFieldToolPostV2(a:FieldToolPostV2|null|undefined,b:FieldToolPostV2|null|undefined):boolean {
  return !!a&&!!b&&JSON.stringify(a)===JSON.stringify(b);
}
export function fieldToolPostLabelV2(post:FieldToolPostV2):string {
  return post.kind==="personal"?"Armurerie de ton vaisseau personnel":
    post.buildingId==="deep-forge"?"Atelier des parures · poste des Forges":"Échoppe d’équipement · poste de l’artisan";
}
