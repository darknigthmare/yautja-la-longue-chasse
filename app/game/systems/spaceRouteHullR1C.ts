import { isShipId, type ShipId } from '../shipCatalogue';

/**
 * SYS-02 R1C — exactly the personal-hull identity obtained from V89/V161.
 * This is a typed extension of spaceRoutesV159, not a second store of ships.
 * Only real piloted-route battles furnish a hull observation.
 *
 * Hull percentages are original balancing units (not measurements of a film
 * vessel). Low hull triggers a safety throttle interlock, NOT a fictional
 * declaration that a specific thruster was physically severed.
 */
export const SPACE_ROUTE_HULL_R1C_VERSION = 1 as const;
export const SPACE_ROUTE_HULL_LIMIT_R1C = 16;
export const SPACE_ROUTE_HULL_RESTRICTED_R1C = 35;
export const SPACE_ROUTE_HULL_CRITICAL_R1C = 15;

export interface SpaceRouteHullR1C {
  version: 1;
  ownerCreatedAt: string;
  hullInstanceId: string;
  shipId: ShipId;
  integrityPercent: number;
  lastBattleTripId: string;
  lastBattleIncidentId: string;
  /** Diagnostic is observation; it does not repair the hull. */
  diagnosed: boolean;
  /** Temporary power reroute allows cautious travel, never heals integrity. */
  stabilized: boolean;
}

export type SpaceRouteHullStatusR1C = 'operational' | 'restricted' | 'critical' | 'disabled';
export interface SpaceRouteHullCarrierR1C { shipId: ShipId | null; instanceId?: string | null }

const record = (v: unknown): v is Record<string, unknown> =>
  v !== null && typeof v === 'object' && !Array.isArray(v) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(v));
const id = (v: unknown): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= 160 &&
  v.trim() === v && !/[\x00-\x1f\x7f]/.test(v);
const percent = (v: unknown): v is number =>
  Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) <= 100;
const fields = ['version', 'ownerCreatedAt', 'hullInstanceId', 'shipId',
  'integrityPercent', 'lastBattleTripId', 'lastBattleIncidentId', 'diagnosed', 'stabilized'] as const;
const exact = (v: Record<string, unknown>) =>
  Object.keys(v).length === fields.length && fields.every(key => Object.hasOwn(v, key));

export function routeHullStatusR1C(integrityPercent: number): SpaceRouteHullStatusR1C {
  if (integrityPercent === 0) return 'disabled';
  if (integrityPercent <= SPACE_ROUTE_HULL_CRITICAL_R1C) return 'critical';
  if (integrityPercent <= SPACE_ROUTE_HULL_RESTRICTED_R1C) return 'restricted';
  return 'operational';
}

/** Malformed or future records are rejected, not silently replaced by fresh hulls. */
export function inspectSpaceRouteHullR1C(raw: unknown, ownerCreatedAt: string): SpaceRouteHullR1C[] | null {
  if (!id(ownerCreatedAt) || !Array.isArray(raw) || raw.length > SPACE_ROUTE_HULL_LIMIT_R1C) return null;
  const result: SpaceRouteHullR1C[] = [];
  for (const value of raw) {
    if (!record(value) || !exact(value) || value.version !== SPACE_ROUTE_HULL_R1C_VERSION ||
      value.ownerCreatedAt !== ownerCreatedAt || !id(value.hullInstanceId) || !isShipId(value.shipId) ||
      !percent(value.integrityPercent) ||
      typeof value.lastBattleTripId !== 'string' || !/^voyage-v159-[1-9][0-9]*$/.test(value.lastBattleTripId) ||
      typeof value.lastBattleIncidentId !== 'string' || !/^SPACE-E(0[1-9]|[12][0-9]|3[0-6])$/.test(value.lastBattleIncidentId) ||
      typeof value.diagnosed !== 'boolean' || typeof value.stabilized !== 'boolean' ||
      (value.stabilized && (!value.diagnosed || Number(value.integrityPercent) === 0 ||
        Number(value.integrityPercent) > SPACE_ROUTE_HULL_RESTRICTED_R1C)) ||
      result.some(entry => entry.hullInstanceId === value.hullInstanceId)) return null;
    result.push({
      version: 1, ownerCreatedAt, hullInstanceId: value.hullInstanceId, shipId: value.shipId,
      integrityPercent: Number(value.integrityPercent), lastBattleTripId: value.lastBattleTripId,
      lastBattleIncidentId: value.lastBattleIncidentId, diagnosed: value.diagnosed,
      stabilized: value.stabilized,
    });
  }
  return result;
}

export function routeHullForShipR1C(
  records: readonly SpaceRouteHullR1C[] | null | undefined, ship: SpaceRouteHullCarrierR1C,
): SpaceRouteHullR1C | null {
  if (!ship.instanceId || !ship.shipId || !Array.isArray(records)) return null;
  return records.find(entry => entry.hullInstanceId === ship.instanceId && entry.shipId === ship.shipId) ?? null;
}

export interface SpaceRouteHullBattleEvidenceR1C {
  ownerCreatedAt: string;
  hullInstanceId: string;
  shipId: ShipId;
  tripId: string;
  incidentId: string;
  /** Percentage from spaceBattleResultV1, not an invented damage penalty. */
  hullLeft: number;
}

export function recordSpaceRouteBattleHullR1C(
  existing: readonly SpaceRouteHullR1C[] | undefined,
  evidence: SpaceRouteHullBattleEvidenceR1C,
): SpaceRouteHullR1C[] | null {
  if (!id(evidence.ownerCreatedAt) || !id(evidence.hullInstanceId) || !isShipId(evidence.shipId) ||
    !percent(evidence.hullLeft) || !/^voyage-v159-[1-9][0-9]*$/.test(evidence.tripId) ||
    !/^SPACE-E(0[1-9]|[12][0-9]|3[0-6])$/.test(evidence.incidentId)) return null;
  const parsed = inspectSpaceRouteHullR1C(existing ?? [], evidence.ownerCreatedAt);
  if (!parsed) return null;
  const prior = routeHullForShipR1C(parsed, {shipId: evidence.shipId, instanceId: evidence.hullInstanceId});
  if (prior && prior.lastBattleTripId === evidence.tripId &&
      prior.lastBattleIncidentId === evidence.incidentId) return null;
  // Battle continuity must never heal a previously damaged hull.
  const nextPercent = Math.min(prior?.integrityPercent ?? 100, evidence.hullLeft);
  if (!prior && nextPercent === 100) return parsed; // full hull needs no extra save record
  if (prior && nextPercent === prior.integrityPercent) return parsed; // no new damage, keep stabilization
  if (!prior && parsed.length >= SPACE_ROUTE_HULL_LIMIT_R1C) return null;
  const record: SpaceRouteHullR1C = {
    version: 1, ownerCreatedAt: evidence.ownerCreatedAt,
    hullInstanceId: evidence.hullInstanceId, shipId: evidence.shipId,
    integrityPercent: nextPercent, lastBattleTripId: evidence.tripId,
    lastBattleIncidentId: evidence.incidentId, diagnosed: false, stabilized: false,
  };
  return [...parsed.filter(entry => entry.hullInstanceId !== evidence.hullInstanceId), record];
}

/** Crew checks and reroutes available power, but cannot create or consume parts. */
export function serviceSpaceRouteHullR1C(
  records: readonly SpaceRouteHullR1C[] | undefined, ownerCreatedAt: string,
  ship: SpaceRouteHullCarrierR1C, action: 'diagnose' | 'stabilize',
): { records: SpaceRouteHullR1C[]; message: string } | null {
  const validated = inspectSpaceRouteHullR1C(records ?? [], ownerCreatedAt);
  const target = routeHullForShipR1C(validated, ship);
  if (!validated || !target || target.integrityPercent === 0) return null;
  if (action === 'diagnose') {
    if (target.diagnosed) return null;
    const updated = {...target, diagnosed: true};
    return { records: validated.map(item => item.hullInstanceId === target.hullInstanceId ? updated : item),
      message: 'Diagnostic confirmé : coque mesurée, accès aux commandes de sécurité. Aucune réparation effectuée.' };
  }
  if (action !== 'stabilize' || !target.diagnosed || target.stabilized ||
    routeHullStatusR1C(target.integrityPercent) === 'operational') return null;
  const updated = {...target, stabilized: true};
  return { records: validated.map(item => item.hullInstanceId === target.hullInstanceId ? updated : item),
    message: 'Poussée reconfigurée en mode dégradé : navigation prudente possible sans regagner un seul point de coque.' };
}
