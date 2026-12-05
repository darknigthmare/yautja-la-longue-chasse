import type { WarRtsEffectV234 } from "./clanWarRts25dV234";

/** Local presentation receipts. They do not apply damage or change a save. */
export interface CombatShotReceiptV237 {
  eventId: number;
  at: number;
  facing: number;
}
export interface CombatPresentationV237 {
  missionId: string;
  time: number;
  nextEffect: number;
  shots: Map<string, CombatShotReceiptV237>;
}
interface CombatFrameStateV237 {
  mission: { id: string };
  time: number;
  nextEffect: number;
  effects: WarRtsEffectV234[];
}

/** Preserve a committed strike for its animation after its short projectile
 * effect has expired. Initial/reloaded frames never replay historical shots.
 * Simulation time keeps animations still during a tactical pause. */
export function updateCombatPresentationV237(previous: CombatPresentationV237 | undefined, state: CombatFrameStateV237): CombatPresentationV237 {
  if (!previous || previous.missionId !== state.mission.id || state.time < previous.time ||
    state.time - previous.time > 1 || state.nextEffect < previous.nextEffect) {
    return { missionId: state.mission.id, time: state.time, nextEffect: state.nextEffect, shots: new Map() };
  }
  for (const [id, shot] of previous.shots) if (state.time - shot.at > 1.2) previous.shots.delete(id);
  for (const effect of state.effects) {
    if (effect.kind !== "shot" || !effect.sourceId || effect.id < previous.nextEffect) continue;
    previous.shots.set(effect.sourceId, {
      eventId: effect.id,
      at: state.time - Math.max(0, .22 - effect.life),
      facing: Math.atan2((effect.toY ?? effect.y) - effect.y, (effect.toX ?? effect.x) - effect.x),
    });
  }
  previous.time = state.time;
  previous.nextEffect = state.nextEffect;
  return previous;
}

/** Only U15's dedicated net command may play its net-launch animation. */
export function combatShotSemanticV237(unitId: string): string {
  return unitId === "W3-U07" ? "spear-strike" : unitId === "W3-U08" ? "wrist-blade-strike" : unitId === "W3-U09" ? "disc-throw" : unitId === "W3-U10" ? "shield-bash" : unitId === "W3-U11" ? "spear-thrust" : unitId === "W3-U14" ? "plasma-shot" : unitId === "W3-U26" ? "wrist-slash" : "ranged-shot";
}

/** Translucent fog is presentation, not an information boundary. A muzzle or
 * tracer must not reveal an enemy that the simulation cannot currently see. */
export function combatEffectVisibleV237(effect: WarRtsEffectV234, visibleEnemyIds: ReadonlySet<string>, pointVisible: boolean): boolean {
  if (effect.kind === "shot" && effect.side === "enemy") return !!effect.sourceId && visibleEnemyIds.has(effect.sourceId);
  if (effect.kind === "impact") return pointVisible;
  return effect.side === "ally" || pointVisible;
}
