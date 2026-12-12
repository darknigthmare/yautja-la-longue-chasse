import {
  houseForBuildingV149, normalizeResidenceV149, RESIDENCE_HOUSES_V149,
  type ResidenceSlotIdV149,
} from "./residenceV149";
import { residenceForgeObjectIdV1 } from "./residenceForgeV1";

export interface ResidenceForgePresentationV1 {
  objectId: string;
  label: string;
  origin: string;
  houseId: string;
  slotId: ResidenceSlotIdV149;
  form: "mounted" | "workpiece" | "stored";
  x: number;
  y: number;
}

/** Original presentation sockets for the existing regional house.
 * Wall pieces have no floor footprint; the workpiece and closed boxes sit on
 * existing furniture. These coordinates add no collision or interaction zone.
 * Storage never presents a mounted, glowing sconce through its closed box.
 */
const SOCKETS: Readonly<Record<ResidenceSlotIdV149, {
  x: number; y: number; form: ResidenceForgePresentationV1["form"];
}>> = {
  arrival: { x: 290, y: 565, form: "stored" },
  "memory-1": { x: 160, y: 132, form: "mounted" },
  "memory-2": { x: 380, y: 132, form: "mounted" },
  chest: { x: 145, y: 390, form: "stored" },
  bench: { x: 380, y: 230, form: "workpiece" },
  display: { x: 600, y: 132, form: "mounted" },
};

const FORGED_IDS = new Set(RESIDENCE_HOUSES_V149.map(house => residenceForgeObjectIdV1(house.id)));

/** Read the one durable location of each known original.
 * The current house is resolved from the actual region/building. Its active
 * status and the house in which the piece was forged do not move the object.
 * Carried, unmounted and packed originals are absent from their old support.
 */
export function residenceForgePresentationV1(
  raw: unknown, regionId: string, buildingId: string | null,
): ResidenceForgePresentationV1[] {
  const house = houseForBuildingV149(regionId, buildingId);
  if (!house) return [];
  const residence = normalizeResidenceV149(raw);
  if (!residence) return [];
  const stored = new Map<ResidenceSlotIdV149, number>();
  return residence.objects.flatMap(object => {
    const location = object.location;
    if (!FORGED_IDS.has(object.id) || location.kind !== "room" || location.houseId !== house.id) return [];
    const socket = SOCKETS[location.slotId];
    // Multiple originals may share the unbounded chest. A compact stack stays
    // on that furniture instead of creating more floor obstacles.
    const index = stored.get(location.slotId) ?? 0;
    stored.set(location.slotId, index + 1);
    const offset = socket.form === "stored" ? Math.min(index, 5) * 3 : 0;
    return [{
      objectId: object.id, label: object.label, origin: object.origin,
      houseId: house.id, slotId: location.slotId, form: socket.form,
      x: socket.x + offset, y: socket.y - offset,
    }];
  });
}
