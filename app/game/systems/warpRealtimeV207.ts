/**
 * V207 — couche temps réel des scènes du Warp : obstacles à franchir d'un saut et sentinelles
 * humaines qui patrouillent avec un champ de vision. Module pur (horloge injectée), testable.
 *
 * Fidélité : les Yautja traquent sans être vus (camouflage, approche basse) ; être repéré ne tue pas
 * ici, la sentinelle donne l'alerte et le chasseur se replie au couvert précédent. Les époques et
 * leurs humains suivent la bible Warp (W-01 Scandinavie 841, W-03 port de 1715, W-04 Grandes Plaines
 * 1719 de *Prey*, WGB crique de Greyback, guet de la falaise).
 */
export type WarpSceneKeyV207 = "fjord" | "fortress" | "cliff" | "harbor" | "plains" | "greyback";

export interface WarpObstacleV207 { readonly cell: number; readonly label: string }
export interface WarpSentryV207 {
  readonly id: string; readonly label: string;
  /** Patrouille aller-retour entre deux cases, période en secondes. */
  readonly from: number; readonly to: number; readonly period: number;
  /** Portée du regard en cases, dans le sens de marche. */
  readonly sight: number;
}
export interface WarpTerrainV207 { readonly obstacles: readonly WarpObstacleV207[]; readonly sentries: readonly WarpSentryV207[] }

export const WARP_TERRAIN_V207: Readonly<Record<WarpSceneKeyV207, WarpTerrainV207>> = Object.freeze({
  fjord: { obstacles: [{ cell: 3, label: "Rocher glissant" }], sentries: [{ id: "fjord-watch", label: "Guetteur au flambeau", from: 6, to: 9, period: 9, sight: 2 }] },
  fortress: { obstacles: [{ cell: 2, label: "Palissade basse" }], sentries: [{ id: "gate-guard", label: "Garde de la porte", from: 4, to: 7, period: 8, sight: 2 }] },
  cliff: { obstacles: [{ cell: 2, label: "Éboulis" }, { cell: 5, label: "Crevasse" }], sentries: [] },
  harbor: { obstacles: [{ cell: 2, label: "Tonneaux" }], sentries: [{ id: "dock-watch", label: "Vigie du quai", from: 4, to: 8, period: 10, sight: 2 }] },
  plains: { obstacles: [{ cell: 2, label: "Tronc couché" }], sentries: [{ id: "trapper", label: "Trappeur", from: 5, to: 8, period: 11, sight: 2 }] },
  greyback: { obstacles: [{ cell: 2, label: "Filets à sécher" }], sentries: [{ id: "lantern", label: "Porteur de lanterne", from: 5, to: 8, period: 9, sight: 2 }] },
});

/** Durée d'un saut (s) : pendant ce temps, un obstacle se franchit. */
export const WARP_JUMP_SECONDS_V207 = 0.6;
/** Exposition (s) avant l'alerte, debout ; accroupi, la jauge monte deux fois moins vite. */
export const WARP_ALERT_SECONDS_V207 = 1.2;

export function warpStepBlockedV207(key: WarpSceneKeyV207, from: number, to: number, airborne: boolean): WarpObstacleV207 | null {
  if (airborne || to === from) return null;
  const lo = Math.min(from, to), hi = Math.max(from, to);
  return WARP_TERRAIN_V207[key].obstacles.find(o => o.cell > lo && o.cell <= hi && (to > from ? o.cell === to : o.cell === from)) ?? null;
}

/** Position et sens de la sentinelle à l'instant t (s). */
export function warpSentryPoseV207(s: WarpSentryV207, t: number) {
  const phase = ((t % s.period) + s.period) % s.period / s.period;
  const outbound = phase < .5;
  const k = outbound ? phase * 2 : (1 - phase) * 2;
  return { x: s.from + (s.to - s.from) * k, facing: (outbound ? (s.to >= s.from ? 1 : -1) : (s.to >= s.from ? -1 : 1)) as -1 | 1 };
}

export function warpSentrySeesV207(s: WarpSentryV207, t: number, at: number): boolean {
  const pose = warpSentryPoseV207(s, t);
  const d = (at - pose.x) * pose.facing;
  return d >= 0 && d <= s.sight;
}

/** Avance la jauge d'alerte (0..1) d'un pas de temps dt. */
export function warpAlertStepV207(key: WarpSceneKeyV207, alert: number, t: number, dt: number, at: number, crouched: boolean) {
  const seen = WARP_TERRAIN_V207[key].sentries.find(s => warpSentrySeesV207(s, t, at)) ?? null;
  const rate = (crouched ? .5 : 1) / WARP_ALERT_SECONDS_V207;
  const next = seen ? Math.min(1, alert + rate * dt) : Math.max(0, alert - dt / WARP_ALERT_SECONDS_V207);
  return { alert: next, seenBy: seen, spotted: next >= 1 };
}

/** Case de repli après une alerte : trois cases en arrière, jamais avant l'ancre. */
export const warpFallbackCellV207 = (at: number) => Math.max(0, at - 3);
