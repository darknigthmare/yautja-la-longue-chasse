import type { PieceColorsV146 } from "../hunterPiecesV146.ts";
import {gauntletRigSpriteV139,type GauntletRigPartV139} from "./gauntletRigSpritesV139.ts";

/** V141: cosmetic-only mission asset resolver. Loads the chosen model's real
 * V139 rig source and falls back to the existing V3 sprite if it is missing.
 * No access to player state, rewards, mission time or battle rules. */
export async function loadGauntletRigPartV141<T>(
  modelId:string,
  part:GauntletRigPartV139,
  load:(url:string)=>Promise<T|null>,
  legacyPath:string,
  livery?:PieceColorsV146,
):Promise<T|null>{
  const factory = gauntletRigSpriteV139(modelId, part);
  const custom = gauntletRigSpriteV139(modelId, part, livery);
  if (custom !== factory) {
    try {
      const image = await load(custom);
      if (image !== null) return image;
    } catch { /* Keep the worn model if a custom sprite cannot load. */ }
  }
  try{
    const preferred=await load(factory);
    if(preferred!==null) return preferred;
  }catch { /* Missing optional art should not abort the hunt. */ }
  try{return await load(legacyPath);}catch{return null;}
}
