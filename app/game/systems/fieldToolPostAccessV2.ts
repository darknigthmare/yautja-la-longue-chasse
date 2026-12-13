import type { SaveGame } from "../types";
import { HOMEWORLD_INTERIORS_V64, nearestHomeworldInteriorTargetV64 } from "./homeworldInteriorsV64";
import { resolveHomeworldLocationV77 } from "./homeworldLocationV77";
import { shipBiomaskWorkshopPresenceV2, type BiomaskWorkshopObservationV2 } from "./biomaskWorkshopAccessV2";
import { shipReceiptV161 } from "./shipReceiptV161";
import { normalizeFieldToolPostV2, type FieldToolPostV2 } from "./fieldToolPostV2";

/** The resolved checkpoint records the real Homeworld actor, including floor,
 * exterior doorway and walkable local coordinates. A remembered menu is not presence. */
export function homeworldFieldToolPostV2(save:SaveGame):FieldToolPostV2|null {
  const location=save.homeworld.locationV77;
  if(!location||location.ownerCreatedAt!==save.createdAt||!location.local)return null;
  const resolved=resolveHomeworldLocationV77(location,save.createdAt);
  if(!resolved.restored||!["deep-forge","market-armory"].includes(resolved.interiorId??""))return null;
  const room=HOMEWORLD_INTERIORS_V64.find(candidate=>candidate.buildingId===resolved.interiorId);
  const target=room?nearestHomeworldInteriorTargetV64(room,resolved.actor):null;
  if(target?.kind!=="point")return null;
  return normalizeFieldToolPostV2({kind:"homeworld",buildingId:resolved.interiorId,pointId:target.pointId});
}
/** Called again for every UI gesture with the mounted actor and freshly read fleet.
 * Only the actually acquired hull has an instance: unlocking a model grants none. */
export function fieldToolPostPresenceV2(save:SaveGame,context:{
  site:"homeworld"|"personal"|"remote";selectedShipId:string;observation:BiomaskWorkshopObservationV2|null;
}):FieldToolPostV2|null {
  if(context.site==="homeworld")return homeworldFieldToolPostV2(save);
  if(context.site!=="personal"||!shipBiomaskWorkshopPresenceV2(context.observation).inInteractionRange)return null;
  const receipt=shipReceiptV161(save).receipt;
  return receipt&&receipt.ownerSaveCreatedAt===save.createdAt&&receipt.shipId===context.selectedShipId
    ?{kind:"personal",shipId:receipt.shipId,instanceId:receipt.instanceId,roomId:"wall-armory",stationId:"wall-armory"}:null;
}
/** Storage successor checks revalidate owner/hull and Homeworld location from the
 * durable predecessor, preventing a move and a reception in the same stale write.
 * Ship proximity remains the live native caller's responsibility, as for biomasks. */
export function fieldToolPostBelongsToSaveV2(save:SaveGame,post:FieldToolPostV2):boolean {
  if(post.kind==="homeworld") {
    const current=homeworldFieldToolPostV2(save);
    return !!current&&JSON.stringify(current)===JSON.stringify(post);
  }
  const receipt=shipReceiptV161(save).receipt;
  return !!receipt&&receipt.ownerSaveCreatedAt===save.createdAt&&
    receipt.shipId===post.shipId&&receipt.instanceId===post.instanceId;
}
