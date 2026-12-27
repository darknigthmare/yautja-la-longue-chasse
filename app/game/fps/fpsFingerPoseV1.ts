import type { FpsGripRoleV1 } from "./fpsGripProfilesV1";

// Curl at the end of the reach. The last, completely closed pose comes
// from the registered object-specific hand. Order is thumb to little finger.
export type FpsFingerPoseV1 = readonly [number, number, number, number, number];
const tension: Record<FpsGripRoleV1, FpsFingerPoseV1> = {
  "free-open": [.16,.16,.22,.35,.45],
  "mounted-relaxed": [.2,.14,.28,.46,.54],
  "wrist-braced-fist": [.91,.98,1,1,1],
  "wrist-control": [.44,.03,.87,.96,1],
  "pistol-trigger": [.64,.19,.91,.98,1],
  "rifle-trigger": [.72,.09,.78,.91,.96],
  "rifle-support": [.52,.45,.51,.58,.66],
  "vertical-foregrip": [.75,.72,.87,.93,.91],
  "shaft-rear": [.81,.84,.93,.98,.98],
  "shaft-forward": [.68,.6,.71,.76,.83],
  "blade-hilt": [.84,.65,.95,1,1],
  "disc-rim": [.57,.47,.74,.91,.95],
  "shuriken-hub": [.7,.62,.97,.56,.27],
  "bow-grip": [.72,.52,.79,.78,.65],
  "bow-string": [.8,.78,.92,.44,.28],
  "whip-handle": [.69,.55,.81,.95,1],
  "hook-handle": [.83,.79,.86,.92,.98],
  "palm-device": [.63,.38,.48,.56,.71],
  "syringe-pinch": [.82,.68,.37,.31,.41],
  "canister-grip": [.73,.42,.71,.83,.88],
  "launcher-grip": [.62,.27,.68,.74,.82],
  "transverse-bar": [.78,.81,.82,.83,.84],
  "axial-stock": [.47,.41,.62,.75,.9],
  "organic-wrap": [.64,.5,.75,.86,.77],
  "curved-wrap": [.75,.57,.67,.91,.95],
  "cylinder-cradle": [.49,.35,.42,.49,.56],
};
const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/** The outer fingers close first around a handle. The thumb opposes last.
 * A fine pinch reverses that order. On release the claw tips extend in turn. */
export function fpsFingerReachV1(role: FpsGripRoleV1, reach: number, release: boolean): FpsFingerPoseV1 {
  const pinch = role === "bow-string" || role === "syringe-pinch" || role === "shuriken-hub" || role === "disc-rim";
  const digit = (i: number) => {
    const order = pinch ? [1,0,2,3,4][i] : 4 - i;
    const opening = 1 - smooth((reach - .04 - .023 * (4 - order)) / (release ? .45 : .18));
    const closing = release ? 0 : smooth((reach - .20 - .027 * order) / .20);
    return .012 + .96 * tension[role][i] * Math.max(opening, closing);
  };
  return [digit(0),digit(1),digit(2),digit(3),digit(4)];
}

/** Only the visible free claws react to the load. Lateral contact hands
 * and one-piece foregrounds retain their measured handle and bore. */
export function fpsFingerGuardV1(role: FpsGripRoleV1, attack: number, charge: number): FpsFingerPoseV1 {
  const load = Math.max(smooth(charge), Math.sin(Math.PI * smooth(attack)));
  const curl = (i: number) => .08 + .49 * tension[role][i] + .35 * load;
  return [curl(0),curl(1),curl(2),0,0];
}
