/** Shared physical footprint for a parked transport and its local return guidance. */
export const PARKED_TRANSPORT_RADIUS_V238 = 20;
interface ParkingPointV238 { x: number; y: number }
export function parkedTransportCollisionV238(parked: ParkingPointV238, point: ParkingPointV238,
  actorRadius: number, from: ParkingPointV238 = point): boolean {
  const dx = point.x - from.x, dy = point.y - from.y;
  const t = Math.max(0, Math.min(1, ((parked.x - from.x) * dx + (parked.y - from.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(parked.x - from.x - dx * t, parked.y - from.y - dy * t) < actorRadius + PARKED_TRANSPORT_RADIUS_V238;
}
