/**
 * Fictional city power network for hosted Earth hunts. Connections are game
 * data, never a model of real electrical equipment. A cut affects only nodes
 * reachable through that control; a second live source still supplies a load.
 * Immutable state is captured by the ordinary hunt checkpoint.
 */
export type EarthPowerNodeKindV1 = 'generator' | 'relay' | 'light' | 'camera' | 'alarm' | 'door' | 'lift';
export interface EarthPowerNodeV1 {
  id: string;
  kind: EarthPowerNodeKindV1;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Emergency devices remain usable; manual doors can be opened from either side. */
  fallback?: 'emergency' | 'manual' | 'open';
  initiallyOff?: boolean;
  hazardIds?: readonly string[];
  primitiveId?: string;
  sprite?: string;
  /** Authored detection rectangle in game coordinates, connected to a local alarm. */
  sensor?: { x: number; y: number; width: number; height: number };
  alarmId?: string;
}
export interface EarthPowerGridV1 {
  version: 1;
  id: string;
  nodes: readonly EarthPowerNodeV1[];
  links: readonly { from: string; to: string }[];
  sectors: readonly { id: string; label: string; x: number; width: number; lightIds: readonly string[] }[];
}
export interface EarthPowerStateV1 {
  version: 1;
  gridId: string;
  disabledIds: string[];
  manualDoorIds: string[];
  changedAt: number;
  lastNodeId: string | null;
}
export interface EarthPowerStatusV1 {
  supplied: boolean;
  operational: boolean;
  mode: 'online' | 'offline' | 'emergency' | 'manual' | 'open';
}
export type EarthPowerBodyV1 = { x: number; y: number; width: number; height: number; grounded?: boolean };
const controls = new Set<EarthPowerNodeKindV1>(['generator', 'relay']);
const kinds = new Set<EarthPowerNodeKindV1>(['generator', 'relay', 'light', 'camera', 'alarm', 'door', 'lift']);
const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const idOk = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,95}$/.test(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

/** Validate untrusted level data before the runtime ever builds the graph. */
export function validateEarthPowerGridV1(value: unknown, world?: {
  width: number; floorY: number; minY?: number; height: number; hazards: readonly { id: string }[];
}, primitiveIds?: readonly string[]): string[] {
  if (value === undefined) return [];
  if (!isRecord(value) || value.version !== 1 || !idOk(value.id) || !Array.isArray(value.nodes) ||
      value.nodes.length < 1 || value.nodes.length > 64 || !Array.isArray(value.links) || value.links.length > 128 ||
      !Array.isArray(value.sectors) || value.sectors.length > 16) return ['powerGridV1 requires a bounded version 1 graph'];
  const errors: string[] = [], ids = new Set<string>(), nodeMap = new Map<string, EarthPowerNodeV1>();
  for (const raw of value.nodes) {
    if (!isRecord(raw) || !idOk(raw.id) || !kinds.has(raw.kind as EarthPowerNodeKindV1) ||
        typeof raw.label !== 'string' || !raw.label.trim() || raw.label.length > 80 ||
        !finite(raw.x) || !finite(raw.y) || !finite(raw.width) || !finite(raw.height) ||
        raw.width < 8 || raw.width > 240 || raw.height < 8 || raw.height > 420) {
      errors.push('powerGridV1 node has invalid identity or geometry'); continue;
    }
    if (ids.has(raw.id)) errors.push(`powerGridV1 duplicate node ${raw.id}`);
    ids.add(raw.id); nodeMap.set(raw.id, raw as unknown as EarthPowerNodeV1);
    if (world && (raw.x < 0 || raw.x + raw.width > world.width || raw.y < (world.minY ?? 0) ||
        raw.y + raw.height > world.height)) errors.push(`powerGridV1 node ${raw.id} lies outside the world`);
    if (raw.initiallyOff !== undefined && (typeof raw.initiallyOff !== 'boolean' || !controls.has(raw.kind as EarthPowerNodeKindV1)))
      errors.push(`powerGridV1 initiallyOff is only for controls: ${raw.id}`);
    if (raw.fallback !== undefined && !['emergency', 'manual', 'open'].includes(raw.fallback as string))
      errors.push(`powerGridV1 invalid fallback for ${raw.id}`);
    if (raw.kind === 'door' && raw.fallback !== 'manual' && raw.fallback !== 'open')
      errors.push(`powerGridV1 door ${raw.id} needs a nonblocking manual/open fallback`);
    if (raw.kind === 'lift' && raw.fallback !== 'emergency')
      errors.push(`powerGridV1 lift ${raw.id} needs emergency power so it never strands a rider`);
    if (raw.primitiveId !== undefined && (!idOk(raw.primitiveId) || !['door', 'lift'].includes(raw.kind as string) ||
        primitiveIds && !primitiveIds.includes(raw.primitiveId as string))) errors.push(`powerGridV1 invalid primitive for ${raw.id}`);
    if (raw.hazardIds !== undefined && (!Array.isArray(raw.hazardIds) || raw.hazardIds.length > 32 ||
        raw.hazardIds.some(id => !idOk(id) || world && !world.hazards.some(hazard => hazard.id === id))))
      errors.push(`powerGridV1 invalid hazard binding for ${raw.id}`);
    if (raw.sprite !== undefined && (typeof raw.sprite !== 'string' || !/^\/(?:assets|game)\/[a-zA-Z0-9/_-]+\.(?:png|webp)$/.test(raw.sprite) || raw.sprite.includes('..')))
      errors.push(`powerGridV1 invalid sprite for ${raw.id}`);
    if (raw.sensor !== undefined && (raw.kind !== 'camera' || !isRecord(raw.sensor) ||
        !finite(raw.sensor.x) || !finite(raw.sensor.y) || !finite(raw.sensor.width) || !finite(raw.sensor.height) ||
        raw.sensor.x < 0 || raw.sensor.width <= 0 || raw.sensor.height <= 0 ||
        world && (raw.sensor.x + raw.sensor.width > world.width || raw.sensor.y < (world.minY ?? 0) ||
          raw.sensor.y + raw.sensor.height > world.height))) errors.push(`powerGridV1 invalid sensor for ${raw.id}`);
  }
  for (const node of nodeMap.values()) if (node.alarmId !== undefined &&
    (node.kind !== 'camera' || nodeMap.get(node.alarmId)?.kind !== 'alarm')) errors.push(`powerGridV1 invalid alarm for ${node.id}`);
  if (!value.nodes.some(raw => isRecord(raw) && raw.kind === 'generator')) errors.push('powerGridV1 needs a source');
  for (const link of value.links) if (!isRecord(link) || !ids.has(link.from as string) || !ids.has(link.to as string) ||
      link.from === link.to || !controls.has(nodeMap.get(link.from as string)?.kind as EarthPowerNodeKindV1))
    errors.push('powerGridV1 links must leave a control and name two existing distinct nodes');
  const sectorIds = new Set<string>();
  for (const sector of value.sectors) {
    if (!isRecord(sector) || !idOk(sector.id) || sectorIds.has(sector.id) || typeof sector.label !== 'string' ||
        sector.label.length > 80 || !finite(sector.x) || !finite(sector.width) || sector.x < 0 || sector.width <= 0 ||
        world && sector.x + sector.width > world.width || !Array.isArray(sector.lightIds) || !sector.lightIds.length ||
        sector.lightIds.length > 16 || sector.lightIds.some(id => nodeMap.get(id)?.kind !== 'light'))
      errors.push('powerGridV1 sector must bind existing light nodes inside the world');
    if (isRecord(sector) && typeof sector.id === 'string') sectorIds.add(sector.id);
  }
  return errors;
}

export function createEarthPowerStateV1(grid: EarthPowerGridV1): EarthPowerStateV1 {
  return { version: 1, gridId: grid.id, disabledIds: grid.nodes.filter(node => controls.has(node.kind) && node.initiallyOff).map(node => node.id),
    manualDoorIds: [], changedAt: 0, lastNodeId: null };
}

/** Missing old fields start supplied; foreign/malformed states are rejected, never trusted. */
export function restoreEarthPowerStateV1(value: unknown, grid: EarthPowerGridV1): EarthPowerStateV1 | null {
  if (value === undefined || value === null) return createEarthPowerStateV1(grid);
  if (!isRecord(value) || value.version !== 1 || value.gridId !== grid.id || !finite(value.changedAt) || value.changedAt < 0 ||
      !Array.isArray(value.disabledIds) || !Array.isArray(value.manualDoorIds) ||
      value.disabledIds.length > grid.nodes.length || value.manualDoorIds.length > grid.nodes.length ||
      new Set(value.disabledIds).size !== value.disabledIds.length || new Set(value.manualDoorIds).size !== value.manualDoorIds.length ||
      value.disabledIds.some(id => !grid.nodes.some(node => node.id === id && controls.has(node.kind))) ||
      value.manualDoorIds.some(id => !grid.nodes.some(node => node.id === id && node.kind === 'door' && node.fallback === 'manual')) ||
      value.lastNodeId !== null && !grid.nodes.some(node => node.id === value.lastNodeId)) return null;
  return { version: 1, gridId: grid.id, disabledIds: [...value.disabledIds] as string[], manualDoorIds: [...value.manualDoorIds] as string[],
    changedAt: value.changedAt, lastNodeId: value.lastNodeId as string | null };
}

const cache = new WeakMap<EarthPowerGridV1, WeakMap<EarthPowerStateV1, ReadonlyMap<string, EarthPowerStatusV1>>>();
/** Reachability, including redundant supplies and relay loops, with no recursive traversal. */
export function earthPowerStatusesV1(grid: EarthPowerGridV1, state: EarthPowerStateV1): ReadonlyMap<string, EarthPowerStatusV1> {
  let states = cache.get(grid);
  if (!states) cache.set(grid, states = new WeakMap());
  const hit = states.get(state); if (hit) return hit;
  const disabled = new Set(state.disabledIds), reached = new Set<string>();
  const pending = grid.nodes.filter(node => node.kind === 'generator' && !disabled.has(node.id)).map(node => node.id);
  const outgoing = new Map<string, string[]>();
  for (const link of grid.links) outgoing.set(link.from, [...(outgoing.get(link.from) ?? []), link.to]);
  for (let index = 0; index < pending.length; index += 1) {
    const id = pending[index];
    if (reached.has(id) || disabled.has(id)) continue;
    reached.add(id);
    for (const next of outgoing.get(id) ?? []) if (!reached.has(next) && !disabled.has(next)) pending.push(next);
  }
  const result = new Map<string, EarthPowerStatusV1>();
  for (const node of grid.nodes) {
    const supplied = reached.has(node.id);
    const manual = node.kind === 'door' && state.manualDoorIds.includes(node.id);
    const mode: EarthPowerStatusV1['mode'] = manual ? 'open' : supplied ? 'online' : node.fallback ?? 'offline';
    result.set(node.id, { supplied, operational: supplied || manual || node.fallback === 'emergency' || node.fallback === 'open', mode });
  }
  states.set(state, result); return result;
}

export function setEarthPowerControlV1(grid: EarthPowerGridV1, state: EarthPowerStateV1,
  nodeId: string, enabled: boolean, elapsed: number): EarthPowerStateV1 {
  if (!grid.nodes.some(node => node.id === nodeId && controls.has(node.kind)) || state.gridId !== grid.id || !finite(elapsed) || elapsed < 0)
    return state;
  const off = state.disabledIds.includes(nodeId);
  if (off !== enabled) return state;
  return { ...state, disabledIds: enabled ? state.disabledIds.filter(id => id !== nodeId) : [...state.disabledIds, nodeId],
    manualDoorIds: [...state.manualDoorIds], changedAt: elapsed, lastNodeId: nodeId };
}

export function nearestEarthPowerControlV1(grid: EarthPowerGridV1, state: EarthPowerStateV1, body: EarthPowerBodyV1): EarthPowerNodeV1 | null {
  if (body.grounded === false) return null;
  const centerX = body.x + body.width / 2, feet = body.y + body.height;
  const statuses = earthPowerStatusesV1(grid, state);
  let nearest: EarthPowerNodeV1 | null = null, best = Infinity;
  for (const node of grid.nodes) {
    const canUse = controls.has(node.kind) || node.kind === 'door' && statuses.get(node.id)?.mode === 'manual';
    if (!canUse || Math.abs(feet - node.y - node.height) > 46) continue;
    const distance = Math.abs(centerX - node.x - node.width / 2);
    if (distance <= node.width / 2 + 100 && distance < best) { nearest = node; best = distance; }
  }
  return nearest;
}

export function interactEarthPowerV1(grid: EarthPowerGridV1, state: EarthPowerStateV1, body: EarthPowerBodyV1, elapsed: number):
  { state: EarthPowerStateV1; node: EarthPowerNodeV1; message: string } | null {
  const node = nearestEarthPowerControlV1(grid, state, body); if (!node || !finite(elapsed) || elapsed < 0) return null;
  if (node.kind === 'door') return {
    state: { ...state, disabledIds: [...state.disabledIds], manualDoorIds: [...state.manualDoorIds, node.id], changedAt: elapsed, lastNodeId: node.id }, node,
    message: `${node.label} : ouverture manuelle. Le passage reste praticable.`,
  };
  const enabled = state.disabledIds.includes(node.id);
  return { state: setEarthPowerControlV1(grid, state, node.id, enabled, elapsed), node,
    message: `${node.label} : ${enabled ? 'courant rétabli' : 'courant coupé'}. Les appareils reliés changent d’état.` };
}

/** Unbound hazards keep their existing behavior. Multiple supplies use any live binding. */
export function earthPowerHazardEnabledV1(grid: EarthPowerGridV1 | undefined, state: EarthPowerStateV1 | undefined, hazardId: string): boolean {
  if (!grid || !state) return true;
  const nodes = grid.nodes.filter(node => node.hazardIds?.includes(hazardId));
  return nodes.length === 0 || nodes.some(node => earthPowerStatusesV1(grid, state).get(node.id)?.operational);
}

/** Optical darkness affects sight only; hearing and thermal perception are untouched. */
export function earthPowerVisibilityV1(grid: EarthPowerGridV1 | undefined, state: EarthPowerStateV1 | undefined, x: number): number {
  if (!grid || !state) return 1;
  const sectors = grid.sectors.filter(sector => x >= sector.x && x <= sector.x + sector.width);
  if (!sectors.length) return 1;
  const statuses = earthPowerStatusesV1(grid, state);
  if (sectors.some(sector => sector.lightIds.some(id => statuses.get(id)?.supplied))) return 1;
  return sectors.some(sector => sector.lightIds.some(id => statuses.get(id)?.operational)) ? .7 : .48;
}

/** A manual/open emergency exit bypasses its normal powered door; lifts retain a battery. */
export function earthPowerPrimitiveEnabledV1(grid: EarthPowerGridV1 | undefined, state: EarthPowerStateV1 | undefined, primitiveId: string): boolean {
  if (!grid || !state) return true;
  const node = grid.nodes.find(item => item.primitiveId === primitiveId);
  if (!node) return true;
  const status = earthPowerStatusesV1(grid, state).get(node.id)!;
  return node.kind !== 'door' || status.mode !== 'open';
}

/** Unpowered door motors ignore an automatic plate. An already opened door
 * stays open; a manual handle can still bypass it from either side. */
export function earthPowerUnpoweredDoorIdsV1(grid: EarthPowerGridV1 | undefined, state: EarthPowerStateV1 | undefined): string[] {
  if (!grid || !state) return [];
  const statuses = earthPowerStatusesV1(grid, state);
  return grid.nodes.flatMap(node => node.kind === 'door' && node.primitiveId && !statuses.get(node.id)?.supplied
    ? [node.primitiveId] : []);
}

/** Cameras report only a visible body inside their authored field. The alarm is
 * a powered link, not omniscient knowledge: the engine shares this one position. */
export function earthPowerCameraContactsV1(grid: EarthPowerGridV1, state: EarthPowerStateV1,
  body: EarthPowerBodyV1, options: { cloaked?: boolean; hazardActive?(id: string): boolean;
    occluded?(from: { x: number; y: number }, to: { x: number; y: number }): boolean } = {}):
  { cameraId: string; alarmId: string; position: { x: number; y: number } }[] {
  if (options.cloaked || ![body.x, body.y, body.width, body.height].every(finite)) return [];
  const statuses = earthPowerStatusesV1(grid, state);
  const position = { x: body.x + body.width / 2, y: body.y + body.height / 2 };
  return grid.nodes.flatMap(node => {
    const sensor = node.sensor;
    if (node.kind !== 'camera' || !sensor || !node.alarmId || !statuses.get(node.id)?.supplied ||
        !statuses.get(node.alarmId)?.supplied || position.x < sensor.x || position.x > sensor.x + sensor.width ||
        position.y < sensor.y || position.y > sensor.y + sensor.height ||
        node.hazardIds?.length && options.hazardActive && !node.hazardIds.some(options.hazardActive) ||
        options.occluded?.({ x: node.x + node.width / 2, y: node.y + node.height }, position)) return [];
    return [{ cameraId: node.id, alarmId: node.alarmId, position }];
  });
}

/** Three authored districts; the hidden interior does not inherit a distant city's power. */
export function createEarthCityPowerGridV1(levelId: string, world: {
  width: number; floorY: number; spawn: { x: number }; hazards: readonly {
    id: string; x: number; y: number; width: number; height: number; kind: string }[];
}, options: { doorPrimitiveId?: string; substationSprite?: string } = {}): EarthPowerGridV1 {
  const gridId = `${levelId}-power`, nodes: EarthPowerNodeV1[] = [], links: { from: string; to: string }[] = [];
  const bands = [{ id: 'street', label: 'Rue et commerces', x: 0, width: world.width * .34 },
    { id: 'roofs', label: 'Toits et accès de service', x: world.width * .34, width: world.width * .33 },
    { id: 'lair', label: 'Galerie sous la ville', x: world.width * .67, width: world.width * .33 }];
  const sourceId = 'city-main';
  nodes.push({ id: sourceId, kind: 'generator', label: 'Poste électrique du quartier', x: world.spawn.x + 320, y: world.floorY - 142,
    width: 138, height: 142, ...(options.substationSprite ? { sprite: options.substationSprite } : {}) });
  for (const band of bands) {
    const relayId = `feeder-${band.id}`;
    nodes.push({ id: relayId, kind: 'relay', label: `Commande · ${band.label}`, x: band.x + band.width * (band.id === 'street' ? .52 : .22),
      y: world.floorY - 88, width: 54, height: 88 });
    links.push({ from: sourceId, to: relayId });
    for (let index = 0; index < 2; index += 1) {
      const id = `${band.id}-light-${index}`;
      nodes.push({ id, kind: 'light', label: `Éclairage · ${band.label}`, x: band.x + band.width * (.3 + index * .42),
        y: world.floorY - 300, width: 42, height: 300, ...(index === 0 ? { fallback: 'emergency' as const } : {}) });
      links.push({ from: relayId, to: id });
    }
    const hazards = world.hazards.filter(hazard => hazard.x >= band.x && hazard.x < band.x + band.width &&
      ['electrical-surge', 'laser-grid'].includes(hazard.kind));
    nodes.push({ id: `${band.id}-alarm`, kind: 'alarm', label: `Alarme · ${band.label}`,
      x: band.x + band.width * .5, y: world.floorY - 175, width: 24, height: 26 });
    links.push({ from: relayId, to: `${band.id}-alarm` });
    hazards.forEach((hazard, index) => {
      const id = `${band.id}-camera-${index}`;
      nodes.push({ id, kind: 'camera', label: `Surveillance · ${band.label}`, alarmId: `${band.id}-alarm`,
        x: hazard.x + hazard.width / 2 - 24, y: Math.max(0, hazard.y - 60), width: 48, height: 26,
        hazardIds: [hazard.id], sensor: { x: hazard.x, y: hazard.y, width: hazard.width, height: hazard.height } });
      links.push({ from: relayId, to: id });
    });
  }
  if (options.doorPrimitiveId) {
    nodes.push({ id: 'service-door', kind: 'door', label: 'Porte de service', x: world.width * .58, y: world.floorY - 180,
      width: 36, height: 180, fallback: 'manual', primitiveId: options.doorPrimitiveId });
    links.push({ from: 'feeder-roofs', to: 'service-door' });
  }
  return { version: 1, id: gridId, nodes, links,
    sectors: bands.map(band => ({ ...band, lightIds: [`${band.id}-light-0`, `${band.id}-light-1`] })) };
}
