/**
 * V208 — geste de précision (module pur) : une aiguille balaie le cadran, le joueur agit quand elle
 * est dans la zone. Utilisé pour les gestes d'atelier (ajuster, monter, tester sous charge) au lieu
 * d'un simple bouton. Aucun échec définitif : un geste raté se recommence.
 */
export interface SkillCheckSpecV208 { readonly hits: number; readonly zone: readonly [number, number]; readonly period: number }

/** Position de l'aiguille (0..1) à l'instant t (s), aller-retour. */
export function skillNeedleV208(t: number, period: number): number {
  const p = ((t % period) + period) % period / period;
  return p < .5 ? p * 2 : (1 - p) * 2;
}
export const skillInZoneV208 = (needle: number, zone: readonly [number, number]) => needle >= zone[0] && needle <= zone[1];

/** Zone suivante après une réussite : elle se déplace et se resserre légèrement (geste sous charge). */
export function nextZoneV208(zone: readonly [number, number], hit: number): [number, number] {
  const width = Math.max(.08, (zone[1] - zone[0]) * .85);
  const centre = [.3, .7, .5, .25, .75][hit % 5];
  return [Math.max(0, centre - width / 2), Math.min(1, centre + width / 2)];
}
