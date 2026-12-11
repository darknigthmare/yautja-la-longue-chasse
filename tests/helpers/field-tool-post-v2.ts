import type { SaveGame } from "../../app/game/types";
import { HOMEWORLD_BUILDINGS_V77,createHomeworldWorldActorV77 } from "../../app/game/systems/homeworldWorldV77";
import { HOMEWORLD_INTERIORS_V64,isHomeworldInteriorWalkableV64,nearestHomeworldInteriorTargetV64 } from "../../app/game/systems/homeworldInteriorsV64";
import { homeworldBuildingDoorwayV64 } from "../../app/game/systems/homeworldGeometryV64";
import { createHomeworldCheckpointV77,resolveHomeworldLocationV77 } from "../../app/game/systems/homeworldLocationV77";

/** Prepared component-recipe position, never a claimed played journey.
 * Take both the building floor/door and the interaction approach from native geometry. */
export function prepareHomeworldFieldToolPostV2(save:SaveGame,buildingId:"market-armory"|"deep-forge"):SaveGame {
  const building=HOMEWORLD_BUILDINGS_V77.find(item=>item.id===buildingId)!;
  const room=HOMEWORLD_INTERIORS_V64.find(item=>item.buildingId===buildingId)!;
  const point=room.points.find(item=>item.pointId===(buildingId==="deep-forge"?"forge-service":"market-service"))!;
  let local:{x:number;y:number}|null=null;
  for(const radius of [40,48,56,60])for(let i=0;i<16&&!local;i++) {
    const candidate={x:point.x+Math.cos(i*Math.PI/8)*radius,y:point.y+Math.sin(i*Math.PI/8)*radius};
    const target=nearestHomeworldInteriorTargetV64(room,candidate);
    if(isHomeworldInteriorWalkableV64(room,candidate)&&target?.kind==="point"&&target.pointId===point.pointId)local=candidate;
  }
  if(!local)throw new Error("No native walkable post approach for "+buildingId);
  const actor={...createHomeworldWorldActorV77(),...local};
  const exterior={...createHomeworldWorldActorV77(),...homeworldBuildingDoorwayV64(building).approach};
  const checkpoint=createHomeworldCheckpointV77(save.createdAt,building.levelId,actor,buildingId,exterior);
  if(!resolveHomeworldLocationV77(checkpoint,save.createdAt).restored)throw new Error("Native post checkpoint cannot restore "+buildingId);
  return {...save,homeworld:{...save.homeworld,locationV77:checkpoint}};
}
