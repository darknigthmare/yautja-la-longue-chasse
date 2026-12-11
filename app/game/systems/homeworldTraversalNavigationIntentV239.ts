/** V239 · Navigation preferences only. Neither poses, routes nor rewards are trusted here. */
import { OPEN_WORLD_V231 } from './homeworldTerrainV231';
import { explorationSiteV232 } from './homeworldExplorationV232';
import { mobilityDefinition } from './mobility/catalogue';

export interface TraversalNavigationTargetV239 {
  x: number;
  y: number;
  label: string;
  siteId?: string;
  transportId?: string;
  /** Explicit Canopy pickup guidance; advisory only, with no interaction command. */
  canopyPickupV265?: true;
}
export interface TraversalNavigationIntentV239 {
  version: 239;
  target: TraversalNavigationTargetV239 | null;
  /** Previous destination while guiding back to a parked transport; never another transport. */
  interrupted: TraversalNavigationTargetV239 | null;
}

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const exactKeys = (value: Record<string, unknown>, required: readonly string[], optional: readonly string[] = []) =>
  required.every(key => Object.hasOwn(value, key)) && Object.keys(value).every(key => required.includes(key) || optional.includes(key));
const coordinate = (value: unknown, maximum: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= maximum;
const identifier = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,95}$/.test(value);

function validTarget(value: unknown, allowTransport: boolean): value is TraversalNavigationTargetV239 | null {
  if (value === null) return true;
  if (!record(value) || !exactKeys(value, ['x', 'y', 'label'], ['siteId', 'transportId', 'canopyPickupV265']) ||
    !coordinate(value.x, OPEN_WORLD_V231.width) || !coordinate(value.y, OPEN_WORLD_V231.height) ||
    typeof value.label !== 'string' || value.label.length < 1 || value.label.length > 160 || !value.label.trim() || /[\u0000-\u001f\u007f]/.test(value.label)) return false;
  const siteSelected = Object.hasOwn(value, 'siteId'), transportSelected = Object.hasOwn(value, 'transportId');
  if (siteSelected && transportSelected) return false;
  if (Object.hasOwn(value, 'canopyPickupV265') && (value.canopyPickupV265 !== true || siteSelected || transportSelected)) return false;
  if (siteSelected) {
    if (!identifier(value.siteId)) return false;
    const site = explorationSiteV232(value.siteId);
    if (!site || Math.hypot(value.x - site.x, value.y - site.y) > site.radius) return false;
  }
  if (transportSelected) {
    if (!allowTransport || !identifier(value.transportId)) return false;
    const model = mobilityDefinition(value.transportId);
    if (!model || model.acquisitionMode === 'non-pilotable') return false;
  }
  return true;
}

export function validTraversalNavigationIntentV239(value: unknown): value is TraversalNavigationIntentV239 {
  return record(value) && exactKeys(value, ['version', 'target', 'interrupted']) && value.version === 239
    && validTarget(value.target, true) && validTarget(value.interrupted, false)
    && (value.interrupted === null || !!value.target?.transportId);
}

/** Project a typed live waypoint to the persisted fields, excluding renderer kind/key and cached routes. */
export function cloneTraversalNavigationIntentV239(value: TraversalNavigationIntentV239): TraversalNavigationIntentV239 {
  const copy = (target: TraversalNavigationTargetV239 | null): TraversalNavigationTargetV239 | null => target === null ? null : {
    x: target.x, y: target.y, label: target.label,
    ...(target.siteId !== undefined ? { siteId: target.siteId } : {}),
    ...(target.transportId !== undefined ? { transportId: target.transportId } : {}),
    ...(target.canopyPickupV265 === true ? { canopyPickupV265: true as const } : {}),
  };
  return { version: value.version, target: copy(value.target), interrupted: copy(value.interrupted) };
}
