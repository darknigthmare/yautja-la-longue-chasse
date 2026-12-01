import { ARGOS_ROOMS } from "./earthArgosEscape";

/** V207 — disposition du plan de la base ARGOS et voisinage directionnel (module pur). */
export type ArgosRoomV207 = "cell" | "passage" | "lockers" | "lab" | "control" | "roof";
export const ARGOS_LAYOUT_V207: Readonly<Record<ArgosRoomV207, { x: number; y: number }>> = Object.freeze({
  cell: { x: 90, y: 150 }, passage: { x: 300, y: 150 }, lockers: { x: 300, y: 50 }, lab: { x: 510, y: 50 },
  control: { x: 510, y: 250 }, roof: { x: 690, y: 250 },
});

/** Salle voisine dans la direction demandée (la plus alignée), ou null. */
export function argosNeighbourV207(room: ArgosRoomV207, dx: number, dy: number): ArgosRoomV207 | null {
  const here = ARGOS_LAYOUT_V207[room];
  let best: ArgosRoomV207 | null = null, score = 0.3;
  for (const next of ARGOS_ROOMS[room].links as readonly ArgosRoomV207[]) {
    const p = ARGOS_LAYOUT_V207[next], vx = p.x - here.x, vy = p.y - here.y, len = Math.hypot(vx, vy) || 1;
    const s = (vx * dx + vy * dy) / len;
    if (s > score) { score = s; best = next; }
  }
  return best;
}

