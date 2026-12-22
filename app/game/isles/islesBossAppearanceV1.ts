import type {IslesBossesRulesV1, IslesBossStateV1, IslesBossStepV1} from "./islesBossV1";

const phases = {kost: ["thermal", "gas", "knife"], hale: ["hunter", "broken", "old-man"]} as const;
export type IslesBossPhaseLookV1 = typeof phases[keyof typeof phases][number];
export interface IslesBossAppearanceV1 {
  id: keyof typeof phases;
  phase: IslesBossPhaseLookV1;
  seconds: number;
  phaseSeconds: number;
  heading?: number;
  stride: number;
  walking: boolean;
  sees: boolean;
  gas: boolean;
  fallen: boolean;
  shoulder: boolean;
  action?: string;
  gesture: number;
  flinch: number;
}

/** One transient observer per Isles session. No fields are added to the fight
 * or the profile. A cooldown also starts full on phase entry, so only an
 * actual event may start a gesture. A stationary turn cannot advance gait. */
export function createIslesBossObserverV1() {
  let last: IslesBossStateV1 | undefined, heading: number | undefined;
  let stride = 0, walking = false, impact = -Infinity, actionAt = -Infinity, action: string | undefined;
  function observe(before: IslesBossStateV1, step: IslesBossStepV1, eye: {x: number; z: number}) {
    const b = step.state;
    if (before !== last) { stride = 0; heading = undefined; impact = actionAt = -Infinity; action = undefined; }
    if (b.phase !== before.phase) { actionAt = -Infinity; action = undefined; }
    const distance = Math.hypot(b.x - before.x, b.z - before.z);
    walking = b.status === "fighting" && distance > .0001;
    if (walking) stride = (stride + distance) % 1.48;
    if (b.sees || heading === undefined) heading = Math.atan2(eye.x - b.x, eye.z - b.z);
    if (b.health < before.health || b.parts.shoulderGun < before.parts.shoulderGun) impact = b.seconds;
    for (const event of step.events) if (event.type === "attack" && event.boss === b.boss) {
      action = event.attack; actionAt = b.seconds;
    }
    last = b;
  }
  function frame(rules: IslesBossesRulesV1, b: IslesBossStateV1): IslesBossAppearanceV1 | undefined {
    if ((b.boss !== "kost" && b.boss !== "hale") || b.status === "resolved") return;
    const id = b.boss, phase = phases[id][b.phase];
    if (!phase || phase !== rules.bosses[id]?.phases[b.phase]?.id) return;
    const active = b.status === "fighting", observed = last === b;
    if ((phase === "old-man") !== (b.status === "awaitingChoice") || (b.status === "defeated" && id !== "kost")) return;
    const current = observed && active;
    return {
      id, phase, seconds: b.seconds, phaseSeconds: b.phaseSeconds, heading: observed ? heading : undefined,
      stride: current ? stride : 0, walking: current && walking, sees: active && b.sees,
      gas: active && phase === "gas" && b.gas, fallen: b.status === "defeated",
      shoulder: active && phase === "hunter" && b.parts.shoulderGun > 0,
      action: current ? action : undefined,
      gesture: current ? Math.max(0, 1 - (b.seconds - actionAt) / (phase === "knife" ? .42 : .28)) : 0,
      flinch: current ? Math.max(0, 1 - (b.seconds - impact) / .32) : 0,
    };
  }
  return {observe, frame};
}
