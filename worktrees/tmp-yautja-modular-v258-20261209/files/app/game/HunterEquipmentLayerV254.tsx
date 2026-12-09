import WristComputerLayerV254 from "./WristComputerLayerV254";
import FeralShieldLayerV254 from "./FeralShieldLayerV254";
import LasershotClawLayerV254 from "./LasershotClawLayerV254";
import BoarChestLayerV258 from "./BoarChestLayerV258";
import type { HunterEquipmentDrawV254 } from "./hunterEquipmentV254";

/** Kept under the same opacity and depth group as the actor. */
export function HunterEquipmentLayerV254({ draw }: { draw: HunterEquipmentDrawV254 }) {
  if (draw.kind === "armor-overlay") return <BoarChestLayerV258 layer={draw.layer} />;
  if (draw.kind === "wrist-computer") return <>{draw.assembly.layers.map(layer =>
    <WristComputerLayerV254 key={layer.id} layer={layer} />)}</>;
  return draw.kind === "shield" ? <FeralShieldLayerV254 layer={draw.layer} /> : <LasershotClawLayerV254 layer={draw.layer} />;
}
