import { GALAXY_SYSTEM_REGISTRY } from "../galaxyRegistry";
import {
  SPACE_ROUTES_V159, type SpaceItineraryV159, type SpaceRouteTypeV159,
} from "./spaceRoutesV159";

/** Advisory plans on the existing V159 route graph; never commits a journey. */
export type SpaceCoursePreferenceV3 = "rapide" | "prudent" | "clan";
export const SPACE_COURSE_PREFERENCES_V3 = Object.freeze({
  rapide: { label: "Le plus court", description: "Priorise le nombre d'étapes avant les incidents." },
  prudent: { label: "Route prudente", description: "Évite autant que possible les liaisons exposées et interdites." },
  clan: { label: "Voies de clan", description: "Favorise les liaisons de clan et évite les zones non reconnues." },
} as const);

const penalties: Readonly<Record<SpaceCoursePreferenceV3, Readonly<Record<SpaceRouteTypeV159, number>>>> = {
  rapide: { clan: 0, humaine: 0, sauvage: 0, interdite: 0 },
  prudent: { clan: 0, humaine: 2, sauvage: 5, interdite: 10 },
  clan: { clan: 0, humaine: 5, sauvage: 9, interdite: 16 },
};

export interface SpaceItineraryProfileV3 extends SpaceItineraryV159 {
  preference: SpaceCoursePreferenceV3;
  /** Planning weights; neither canonical difficulty nor a paid travel resource. */
  riskWeight: number;
  score: number;
  hazardousSegments: number;
}

/** Deterministic Dijkstra on 12 source systems; route rights stay with V159. */
export function planSpaceCourseV3(
  from: string,
  to: string,
  preference: SpaceCoursePreferenceV3,
): SpaceItineraryProfileV3 | null {
  const valid = new Set(GALAXY_SYSTEM_REGISTRY.map(system => system.id));
  if (!valid.has(from) || !valid.has(to) || !Object.hasOwn(penalties, preference)) return null;
  type Node = SpaceItineraryProfileV3;
  const frontier = new Map<string, Node>([[from, {
    preference, legs: 0, segments: [], riskWeight: 0, score: 0, hazardousSegments: 0,
  }]]);
  const settled = new Set<string>();
  while (frontier.size > 0) {
    const [current, path] = [...frontier].sort(([a, x], [b, y]) =>
      x.score - y.score || x.legs - y.legs || a.localeCompare(b))[0];
    if (current === to) return path;
    frontier.delete(current);
    settled.add(current);
    for (const route of SPACE_ROUTES_V159) {
      if (!route.systems.includes(current)) continue;
      const next = route.systems[0] === current ? route.systems[1] : route.systems[0];
      if (settled.has(next)) continue;
      const risk = penalties[preference][route.type];
      const score = path.score + route.legs + risk;
      const existing = frontier.get(next);
      if (existing && (existing.score < score ||
          (existing.score === score && existing.legs <= path.legs + route.legs))) continue;
      frontier.set(next, {
        preference,
        legs: path.legs + route.legs,
        riskWeight: path.riskWeight + risk,
        score,
        hazardousSegments: path.hazardousSegments +
          (route.type === "sauvage" || route.type === "interdite" ? 1 : 0),
        segments: [...path.segments, { route, fromSystemId: current, toSystemId: next }],
      });
    }
  }
  return null;
}
