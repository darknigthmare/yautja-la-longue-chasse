import type { solveModularWeapon } from "../modularWeapons";
import type { FpsHandsItemV1, FpsHandsQuadV1 } from "./fpsHandsV1";

type Link = ReturnType<typeof solveModularWeapon>[number];

// Right endpoints of the uninterrupted alpha > 1/2 contacts on the five
// native horizontal cuts, measured in the coordinate system of each master.
const contactEnds: Readonly<Record<string, readonly [number, number]>> = {
  "jungle-articulated-arm": [649, 960],
  "wolf-articulated-arm": [612, 893],
  "scar-articulated-arm-avp": [493, 895],
  "celtic-articulated-arm-avp": [647, 796],
  "chopper-articulated-arm-avp": [845, 862],
};

/** The original cuts meet exactly at full extension. As the hinge turns,
 * the plates overlap on one side and open a wedge on the other. Continue
 * the fixed plate's own edge behind that wedge, following both matrices.
 * The pivot, rigid links and the full-image fallback remain untouched.
 */
export function fpsSupportHingeV1(model: FpsHandsItemV1, links: readonly Link[]) {
  const pose = model.whipOrSupport;
  if (!pose?.base || pose.deployment >= 1) return null;
  const end = contactEnds[pose.id];
  if (!end) return null;
  const parentIndex = links.findIndex(link => link.part.parentId === null);
  const parent = links[parentIndex];
  if (!parent) return null;
  const child = links.find(link => link.part.parentId === parent.part.id && link.part.joint.type === "hinge");
  if (!child) return null;
  const [right, seam] = end, left = child.part.pivot.x - 2;
  const rect = parent.part.sourceRect;
  if (left < rect.x || right <= left || right >= rect.x + rect.width ||
    seam < rect.y || seam + 5 > rect.y + rect.height) return null;
  const point = ({ masterMatrix: a }: Link, x: number, y: number) =>
    model.sourcePoint(a.a * x + a.c * y + a.e, a.b * x + a.d * y + a.f);
  // Three source pixels under each plate cover the antialiased edge.
  const quad: FpsHandsQuadV1 = [
    point(child, left, seam - 3), point(child, right, seam - 3),
    point(parent, right, seam + 3), point(parent, left, seam + 3),
  ];
  return { parentIndex, crop: [left - rect.x, seam - rect.y, right - left, 5] as const, quad };
}
