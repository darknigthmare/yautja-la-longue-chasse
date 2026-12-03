import type { TrainingArchetypeKeyV214 } from "../trainingArchetypesV214";
import { HOMEWORLD_YOUTH_DIRECTIONS_V74, type HomeworldYouthDirectionV74 } from "./homeworldYouthMotionV74";

const cellWidth = 232, cellHeight = 236;
export function trainingCityAtlasV214(key?: TrainingArchetypeKeyV214) {
  if (!key || key === "classic-balanced") return null;
  return { src: "/game/training/v214/" + key + "/city.png", sourceWidth: cellWidth * 5, sourceHeight: cellHeight * 8 };
}
export function trainingCityFrameV214(direction: HomeworldYouthDirectionV74, moving: boolean, walkIndex: number) {
  const column = moving ? 1 + walkIndex : 0;
  const row = HOMEWORLD_YOUTH_DIRECTIONS_V74.indexOf(direction);
  return { rect: [column * cellWidth, row * cellHeight, cellWidth, cellHeight], pivot: [116, 222], bodyHeight: 164 };
}
