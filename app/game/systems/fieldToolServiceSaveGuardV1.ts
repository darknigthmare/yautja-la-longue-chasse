import { fieldToolPostBelongsToSaveV2 } from "./fieldToolPostAccessV2";
import type { SaveGame } from "../types";
import { normalizeHarvestInventoryV112 } from "./harvestInventoryV112";
import { actFieldToolServiceV1, depositFieldToolServiceV1, fieldToolServiceRequestV1 } from "./fieldToolServiceV1";
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);

/** Re-read storage before this guard. Browser observation alone is insufficient:
 * an old SaveGame cannot erase a paid order after another screen loaded it.
 * Pure successor check; no save.ts import, storage access or clock.
 */
export function preservesFieldToolServiceV1(previous:SaveGame,next:SaveGame):boolean {
  const before=normalizeHarvestInventoryV112(previous.inventory.harvestV112);
  const after=normalizeHarvestInventoryV112(next.inventory.harvestV112);
  if(!before || !after)return false;
  const order=before.fieldToolServiceV1,successor=after.fieldToolServiceV1;
  if(!order && !successor)return true;
  if(previous.createdAt!==next.createdAt || !previous.inventory.fieldToolIds.includes("flaying-tool") ||
    !next.inventory.fieldToolIds.includes("flaying-tool") || !successor)return false;
  if(!order) {
    const paid={...after};delete paid.fieldToolServiceV1;
    if(successor.postV2&&(successor.postV2.origin!=="deposit"||
      !fieldToolPostBelongsToSaveV2(previous,successor.postV2.post)))return false;
    const expected=depositFieldToolServiceV1(previous,paid,successor.source,
      {atForge:true,...(successor.postV2?{post:successor.postV2.post}:{})});
    return expected.ok && same(expected.save.inventory.harvestV112,after);
  }
  if(successor.revision===order.revision) {
    return same(order,successor) && (order.status==="received" || before.toolCondition===after.toolCondition) &&
      before.reinforcedTool===after.reinforcedTool &&
      same(before.forgedToolReceiptV1,after.forgedToolReceiptV1);
  }
  if(successor.revision!==order.revision+1 || successor.lastAction==="deposit")return false;
  if(successor.postV2&&!fieldToolPostBelongsToSaveV2(previous,successor.postV2.post))return false;
  const expected=actFieldToolServiceV1(previous,"tool-service-"+successor.lastAction,
    fieldToolServiceRequestV1(order),{atForge:true,...(successor.postV2?{post:successor.postV2.post}:{})});
  return expected.ok && same(expected.save.inventory.harvestV112,after);
}
