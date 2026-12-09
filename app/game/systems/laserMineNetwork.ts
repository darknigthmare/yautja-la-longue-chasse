/** Physical Wolf mine network. All numbers are La Longue Chasse game balance. */
export const LASER_MINE_TUNING = Object.freeze({ stock: 5, radius: 7, armSeconds: 0.6,
  gravity: 620, maximumLinkPx: 480, energyPerLinkSecond: 2.5, restartEnergy: 5,
  targetCooldownSeconds: 0.65, beamRadius: 2, recoveryReachPx: 70, maximumTrackedTargets: 128 });
export interface LaserMinePoint { x: number; y: number }
export interface LaserMineRect extends LaserMinePoint { width: number; height: number }
export interface LaserMineSurface extends LaserMineRect { id: string; topOnly?: boolean }
export interface LaserMineState extends LaserMinePoint {
  id: number;
  modelId: "wolf-laser-mine-avpr";
  slot: 0 | 1;
  stage: "flying" | "arming" | "armed";
  velocityX: number;
  velocityY: number;
  normalX: number;
  normalY: number;
  surfaceId: string | null;
  armRemainingSeconds: number;
  damage: number;
}
export const LASER_MINE_RECOVERY_LOG_LIMIT_V1 = 64;
export interface LaserMineRecoveryReceiptV1 {
  sequence: number;
  mine: LaserMineState;
  player: LaserMineRect;
  /** Real broken covers at the instant of pickup, before any subsequent destruction. */
  brokenCoverIds: string[];
}
export interface LaserMineNetworkState {
  /** Optional for historical snapshots. New native pickups retain the latest 64 receipts. */
  recoverySequenceV1?: number;
  recoveriesV1?: LaserMineRecoveryReceiptV1[];
  version: 1;
  nextId: number;
  mines: LaserMineState[];
  targetCooldowns: Record<string, number>;
  online: boolean;
}
export interface LaserMineWorld {
  width: number;
  minY: number;
  floorY: number;
  surfaces: readonly LaserMineSurface[];
  /** Supplied by the live world adapter, never inferred from a snapshot. */
  brokenCoverIdsV1?: readonly string[];
  /** Exact native emitter pivots after the same scale/rotation used by the renderer. */
  portsForMine(mine: LaserMineState): readonly LaserMinePoint[];
}
export interface LaserMineLink {
  id: string; aMineId: number; bMineId: number; aPort: number; bPort: number;
  a: LaserMinePoint; b: LaserMinePoint; damage: number;
}
export interface LaserMineTarget extends LaserMineRect { id: string; previous?: LaserMineRect }
const finite = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);
const bounded = (n: unknown, min: number, max: number): n is number => finite(n) && n >= min && n <= max;
const stable = (n: number) => Math.round(n * 1e6) / 1e6;
const object = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const safeId = (v: unknown): v is string => typeof v === "string" && /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,159}$/.test(v) && !["constructor", "prototype"].includes(v);
const length = (a: LaserMinePoint, b: LaserMinePoint) => Math.hypot(a.x - b.x, a.y - b.y);

/** Technical simulation fixture only. These normalized ports are not an art/canonical reference.
 * Production requires the delivered kit's three native emitter pivots instead. */
export function laserMineSimulationPorts(mine: LaserMineState): LaserMinePoint[] {
  const angle = Math.atan2(mine.normalY, mine.normalX) + Math.PI / 2;
  const cos = Math.cos(angle), sin = Math.sin(angle), r = LASER_MINE_TUNING.radius;
  return [[0, -0.75], [-0.65, 0.4], [0.65, 0.4]].map(([x, y]) => ({
    x: mine.x + (x * cos - y * sin) * r, y: mine.y + (x * sin + y * cos) * r,
  }));
}

export function createLaserMineNetwork(): LaserMineNetworkState {
  return { version: 1, nextId: 1, mines: [], targetCooldowns: {}, online: false, recoverySequenceV1: 0, recoveriesV1: [] };
}
export function isLaserMineNetworkSnapshot(raw: unknown): raw is LaserMineNetworkState {
  if (!object(raw) || raw.version !== 1 || !Number.isSafeInteger(raw.nextId) || !bounded(raw.nextId, 1, 1e9) ||
    typeof raw.online !== "boolean" || !Array.isArray(raw.mines) || raw.mines.length > LASER_MINE_TUNING.stock ||
    !object(raw.targetCooldowns) || Object.keys(raw.targetCooldowns).length > LASER_MINE_TUNING.maximumTrackedTargets) return false;
  const ids = new Set<number>();
  for (const mine of raw.mines) {
    if (!object(mine) || !Number.isSafeInteger(mine.id) || !bounded(mine.id, 1, raw.nextId - 1) || ids.has(mine.id) ||
      mine.modelId !== "wolf-laser-mine-avpr" || (mine.slot !== 0 && mine.slot !== 1) ||
      !["flying", "arming", "armed"].includes(String(mine.stage)) ||
      !bounded(mine.x, -1e6, 1e6) || !bounded(mine.y, -1e6, 1e6) ||
      !bounded(mine.velocityX, -1400, 1400) || !bounded(mine.velocityY, -1400, 1400) ||
      !bounded(mine.armRemainingSeconds, 0, LASER_MINE_TUNING.armSeconds) || !bounded(mine.damage, 0, 100)) return false;
    if (mine.stage === "flying") {
      if (mine.surfaceId !== null || mine.normalX !== 0 || mine.normalY !== 0 || mine.armRemainingSeconds !== LASER_MINE_TUNING.armSeconds) return false;
    } else if (!safeId(mine.surfaceId) || !bounded(mine.normalX, -1, 1) || !bounded(mine.normalY, -1, 1) ||
      ![-1, 0, 1].includes(mine.normalX) || ![-1, 0, 1].includes(mine.normalY) ||
      Math.abs(mine.normalX) + Math.abs(mine.normalY) !== 1 || mine.velocityX !== 0 || mine.velocityY !== 0 ||
      (mine.stage === "armed" ? mine.armRemainingSeconds !== 0 : mine.armRemainingSeconds <= 0)) return false;
    ids.add(mine.id);
  }
  if(raw.recoverySequenceV1!==undefined||raw.recoveriesV1!==undefined){
    if(!Number.isSafeInteger(raw.recoverySequenceV1)||!bounded(raw.recoverySequenceV1,0,raw.nextId-1)||
      !Array.isArray(raw.recoveriesV1)||raw.recoveriesV1.length!==Math.min(raw.recoverySequenceV1,LASER_MINE_RECOVERY_LOG_LIMIT_V1))return false;
    const recoveredIds=new Set<number>();
    for(const [index,receipt] of raw.recoveriesV1.entries()){
      if(!object(receipt)||receipt.sequence!==raw.recoverySequenceV1-raw.recoveriesV1.length+index+1||
        !object(receipt.player)||!["x","y"].every(key=>bounded((receipt.player as Record<string,unknown>)[key],-1e6,1e6))||
        !bounded(receipt.player.width,1,2048)||!bounded(receipt.player.height,1,2048)||!object(receipt.mine)||receipt.mine.stage==="flying"||
        !isLaserMineNetworkSnapshot({version:1,nextId:raw.nextId,mines:[receipt.mine],targetCooldowns:{},online:false})||
        ids.has(receipt.mine.id as number)||recoveredIds.has(receipt.mine.id as number)||
        !Array.isArray(receipt.brokenCoverIds)||receipt.brokenCoverIds.length>256||!receipt.brokenCoverIds.every(safeId)||
        new Set(receipt.brokenCoverIds).size!==receipt.brokenCoverIds.length)return false;
      recoveredIds.add(receipt.mine.id as number);
    }
  }
  return (!raw.online || raw.mines.filter(mine => mine.stage === "armed").length >= 2) &&
    Object.entries(raw.targetCooldowns).every(([id, seconds]) => safeId(id) && bounded(seconds, 0, LASER_MINE_TUNING.targetCooldownSeconds));
}
export function cloneLaserMineNetwork(raw: unknown): LaserMineNetworkState {
  return isLaserMineNetworkSnapshot(raw) ? { ...raw, mines: raw.mines.map(mine => ({ ...mine })),
    targetCooldowns: { ...raw.targetCooldowns },
    ...(raw.recoveriesV1?{recoveriesV1:raw.recoveriesV1.map(receipt=>({...receipt,mine:{...receipt.mine},player:{...receipt.player},brokenCoverIds:[...receipt.brokenCoverIds]}))}:{}) } : createLaserMineNetwork();
}

/** Segment against a rectangle, including the first contacted outward normal. */
function rectangleHit(a: LaserMinePoint, b: LaserMinePoint, rect: LaserMineRect, radius = 0) {
  const min = [rect.x - radius, rect.y - radius], max = [rect.x + rect.width + radius, rect.y + rect.height + radius];
  const from = [a.x, a.y], delta = [b.x - a.x, b.y - a.y];
  let enter = 0, exit = 1, axis = -1, sign = 0;
  for (let i = 0; i < 2; i++) {
    if (Math.abs(delta[i]) < 1e-10) { if (from[i] < min[i] || from[i] > max[i]) return null; continue; }
    let near = (min[i] - from[i]) / delta[i], far = (max[i] - from[i]) / delta[i];
    if (near > far) [near, far] = [far, near];
    if (near >= enter) { enter = near; axis = i; sign = delta[i] > 0 ? -1 : 1; }
    exit = Math.min(exit, far);
    if (enter > exit) return null;
  }
  return enter >= 0 && enter <= 1 && exit >= 0 ? { time: enter,
    normalX: axis === 0 ? sign : 0, normalY: axis === 1 ? sign : 0 } : null;
}
function allSurfaces(world: LaserMineWorld): LaserMineSurface[] {
  return [...world.surfaces, { id: "world-floor", x: 0, y: world.floorY, width: world.width, height: 100, topOnly: true }];
}
function anchorExists(mine: LaserMineState, world: LaserMineWorld): boolean {
  const surface = allSurfaces(world).find(item => item.id === mine.surfaceId);
  if (!surface) return false;
  const r = LASER_MINE_TUNING.radius, epsilon = 0.01;
  if (mine.normalY === -1) return Math.abs(mine.y - (surface.y - r)) < epsilon && mine.x >= surface.x - r && mine.x <= surface.x + surface.width + r;
  if (surface.topOnly) return false;
  if (mine.normalY === 1) return Math.abs(mine.y - (surface.y + surface.height + r)) < epsilon && mine.x >= surface.x - r && mine.x <= surface.x + surface.width + r;
  return Math.abs(mine.x - (mine.normalX === -1 ? surface.x - r : surface.x + surface.width + r)) < epsilon &&
    mine.y >= surface.y - r && mine.y <= surface.y + surface.height + r;
}
export function laserMineGeometryValid(network: LaserMineNetworkState, world: LaserMineWorld): boolean {
  return network.mines.every(mine => mine.x >= LASER_MINE_TUNING.radius && mine.x <= world.width - LASER_MINE_TUNING.radius &&
    mine.y >= world.minY - 100 && mine.y <= world.floorY + LASER_MINE_TUNING.radius &&
    (mine.stage === "flying" || anchorExists(mine, world)));
}
export function requestLaserMineThrow(raw: unknown, request: {
  origin: LaserMinePoint; angle: number; speed: number; slot: 0 | 1; damage: number; ammo: number;
}, world: LaserMineWorld): { state: LaserMineNetworkState; accepted: boolean; reason: string } {
  const state = cloneLaserMineNetwork(raw);
  if (state.mines.length >= LASER_MINE_TUNING.stock || !Number.isInteger(request.ammo) || request.ammo < 1 ||
    request.ammo + state.mines.filter(mine => mine.slot === request.slot).length > LASER_MINE_TUNING.stock ||
    state.nextId >= 1e9) return { state, accepted: false, reason: "empty" };
  if (request.slot !== 0 && request.slot !== 1) return { state, accepted: false, reason: "blocked" };
  if (!finite(request.angle) || !bounded(request.speed, 1, 1400) || !bounded(request.damage, 0, 100) ||
    !bounded(request.origin.x, LASER_MINE_TUNING.radius, world.width - LASER_MINE_TUNING.radius) ||
    !bounded(request.origin.y, world.minY, world.floorY - LASER_MINE_TUNING.radius)) return { state, accepted: false, reason: "blocked" };
  if (world.surfaces.some(s => !s.topOnly && request.origin.x >= s.x - LASER_MINE_TUNING.radius &&
    request.origin.x <= s.x + s.width + LASER_MINE_TUNING.radius && request.origin.y >= s.y - LASER_MINE_TUNING.radius &&
    request.origin.y <= s.y + s.height + LASER_MINE_TUNING.radius)) return { state, accepted: false, reason: "blocked" };
  state.mines.push({ id: state.nextId++, modelId: "wolf-laser-mine-avpr", slot: request.slot, ...request.origin,
    stage: "flying", velocityX: stable(Math.cos(request.angle) * request.speed), velocityY: stable(Math.sin(request.angle) * request.speed),
    surfaceId: null, normalX: 0, normalY: 0, armRemainingSeconds: LASER_MINE_TUNING.armSeconds, damage: request.damage });
  return { state, accepted: true, reason: "launched" };
}

export function laserMineLinks(network: LaserMineNetworkState, world: LaserMineWorld): LaserMineLink[] {
  const mines = network.mines.filter(mine => mine.stage === "armed" && anchorExists(mine, world)).sort((a, b) => a.id - b.id);
  const candidates: LaserMineLink[] = [];
  for (let i = 0; i < mines.length; i++) for (let j = i + 1; j < mines.length; j++) {
    const a = mines[i], b = mines[j], portsA = world.portsForMine(a), portsB = world.portsForMine(b);
    if (portsA.length !== 3 || portsB.length !== 3) continue;
    for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) {
      const start = portsA[p], end = portsB[q], span = length(start, end);
      if (!finite(span) || span < 24 || span > LASER_MINE_TUNING.maximumLinkPx) continue;
      if (world.surfaces.some(surface => !surface.topOnly && rectangleHit(start, end, surface) !== null)) continue;
      candidates.push({ id: `${a.id}:${b.id}`, aMineId: a.id, bMineId: b.id, aPort: p, bPort: q,
        a: start, b: end, damage: Math.min(a.damage, b.damage) });
    }
  }
  candidates.sort((a, b) => length(a.a, a.b) - length(b.a, b.b) || a.aMineId - b.aMineId || a.bMineId - b.bMineId || a.aPort - b.aPort || a.bPort - b.bPort);
  const pairs = new Set<string>(), ports = new Set<string>(), links: LaserMineLink[] = [];
  for (const candidate of candidates) {
    const a = `${candidate.aMineId}:${candidate.aPort}`, b = `${candidate.bMineId}:${candidate.bPort}`;
    if (pairs.has(candidate.id) || ports.has(a) || ports.has(b)) continue;
    pairs.add(candidate.id); ports.add(a); ports.add(b); links.push(candidate);
  }
  return links;
}

function cross(a: LaserMinePoint, b: LaserMinePoint, c: LaserMinePoint) {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}
/** Convex hull of the swept actor rectangle prevents tunnelling and diagonal AABB false hits. */
export function laserMineLinkHitsTarget(link: Pick<LaserMineLink, "a" | "b">, target: LaserMineTarget): boolean {
  const validRect = (rect: LaserMineRect) => [rect.x, rect.y, rect.width, rect.height].every(finite) && rect.width > 0 && rect.height > 0;
  if (!validRect(target) || target.previous && !validRect(target.previous) ||
    ![link.a.x, link.a.y, link.b.x, link.b.y].every(finite)) return false;
  const r = LASER_MINE_TUNING.beamRadius;
  const corners = (box: LaserMineRect) => [{ x: box.x - r, y: box.y - r }, { x: box.x + box.width + r, y: box.y - r },
    { x: box.x + box.width + r, y: box.y + box.height + r }, { x: box.x - r, y: box.y + box.height + r }];
  const points = [...corners(target.previous ?? target), ...corners(target)].sort((a, b) => a.x - b.x || a.y - b.y);
  const lower: LaserMinePoint[] = [], upper: LaserMinePoint[] = [];
  for (const point of points) { while (lower.length > 1 && cross(lower.at(-2)!, lower.at(-1)!, point) <= 0) lower.pop(); lower.push(point); }
  for (const point of [...points].reverse()) { while (upper.length > 1 && cross(upper.at(-2)!, upper.at(-1)!, point) <= 0) upper.pop(); upper.push(point); }
  const hull = [...lower.slice(0, -1), ...upper.slice(0, -1)];
  const inside = (p: LaserMinePoint) => hull.every((a, i) => cross(a, hull[(i + 1) % hull.length], p) >= -1e-8);
  if (inside(link.a) || inside(link.b)) return true;
  return hull.some((a, i) => {
    const b = hull[(i + 1) % hull.length];
    return cross(link.a, link.b, a) * cross(link.a, link.b, b) <= 0 && cross(a, b, link.a) * cross(a, b, link.b) <= 0 &&
      Math.max(Math.min(a.x, b.x), Math.min(link.a.x, link.b.x)) <= Math.min(Math.max(a.x, b.x), Math.max(link.a.x, link.b.x)) &&
      Math.max(Math.min(a.y, b.y), Math.min(link.a.y, link.b.y)) <= Math.min(Math.max(a.y, b.y), Math.max(link.a.y, link.b.y));
  });
}

export function stepLaserMineNetwork(raw: unknown, world: LaserMineWorld, options: {
  deltaSeconds: number; energy: number; jammed: boolean; targets: readonly LaserMineTarget[];
}): { state: LaserMineNetworkState; energy: number; links: LaserMineLink[]; hits: { targetId: string; damage: number }[] } {
  const state = cloneLaserMineNetwork(raw), delta = finite(options.deltaSeconds) ? Math.max(0, options.deltaSeconds) : 0;
  let energy = finite(options.energy) ? Math.max(0, options.energy) : 0;
  if (!delta) return { state, energy, links: state.online ? laserMineLinks(state, world) : [], hits: [] };
  const surfaces = allSurfaces(world), radius = LASER_MINE_TUNING.radius;
  for (const mine of state.mines) {
    if (mine.stage !== "flying" && !anchorExists(mine, world)) Object.assign(mine, {
      stage: "flying", surfaceId: null, normalX: 0, normalY: 0, armRemainingSeconds: LASER_MINE_TUNING.armSeconds });
    let remaining = delta;
    while (mine.stage === "flying" && remaining > 1e-8) {
      const dt = Math.min(remaining, 1 / 30), start = { x: mine.x, y: mine.y };
      mine.velocityY = Math.min(1400, mine.velocityY + LASER_MINE_TUNING.gravity * dt);
      const end = { x: Math.max(radius, Math.min(world.width - radius, mine.x + mine.velocityX * dt)),
        y: Math.max(world.minY - 90, mine.y + mine.velocityY * dt) };
      const impacts = surfaces.map(surface => {
        if (surface.topOnly && (end.y <= start.y || start.y > surface.y - radius + 1e-6)) return null;
        const hit = rectangleHit(start, end, surface, radius);
        return hit && (hit.normalX || hit.normalY) && (!surface.topOnly || hit.normalY === -1) ? { surface, ...hit } : null;
      }).filter((hit): hit is NonNullable<typeof hit> => hit !== null).sort((a, b) => a.time - b.time);
      const impact = impacts[0];
      if (impact) {
        mine.x = stable(start.x + (end.x - start.x) * impact.time); mine.y = stable(start.y + (end.y - start.y) * impact.time);
        mine.velocityX = 0; mine.velocityY = 0; mine.normalX = impact.normalX; mine.normalY = impact.normalY;
        mine.surfaceId = impact.surface.id; mine.stage = "arming";
        remaining -= dt * impact.time;
      } else {
        mine.x = stable(end.x); mine.y = stable(end.y); remaining -= dt;
        if (mine.x === radius || mine.x === world.width - radius) mine.velocityX = 0;
      }
    }
    if (mine.stage === "arming") {
      mine.armRemainingSeconds = stable(Math.max(0, mine.armRemainingSeconds - remaining));
      if (mine.armRemainingSeconds === 0) mine.stage = "armed";
    }
  }
  state.targetCooldowns = Object.fromEntries(Object.entries(state.targetCooldowns)
    .map(([id, seconds]) => [id, stable(Math.max(0, seconds - delta))] as const).filter(([, seconds]) => seconds > 0));
  const links = laserMineLinks(state, world), cost = links.length * LASER_MINE_TUNING.energyPerLinkSecond * delta;
  if (!links.length || options.jammed || !state.online && energy < LASER_MINE_TUNING.restartEnergy) state.online = false;
  else if (energy + 1e-9 < cost) { energy = 0; state.online = false; }
  else { state.online = true; energy = stable(Math.max(0, energy - cost)); }
  const hits: { targetId: string; damage: number }[] = [];
  let trackedTargets = Object.keys(state.targetCooldowns).length;
  if (state.online) for (const target of options.targets) {
    if (!safeId(target.id) || (state.targetCooldowns[target.id] ?? 0) > 0) continue;
    // Defer a new contact if its cooldown cannot be tracked. Never emit an
    // untracked hit or produce a snapshot that discards the network next tick.
    if (trackedTargets >= LASER_MINE_TUNING.maximumTrackedTargets) continue;
    const touching = links.filter(link => laserMineLinkHitsTarget(link, target));
    if (!touching.length) continue;
    hits.push({ targetId: target.id, damage: Math.max(...touching.map(link => link.damage)) });
    state.targetCooldowns[target.id] = LASER_MINE_TUNING.targetCooldownSeconds;
    trackedTargets += 1;
  }
  return { state, energy, links: state.online ? links : [], hits };
}

export function recoverLaserMine(raw: unknown, player: LaserMineRect, ammo: readonly number[], world: LaserMineWorld): {
  state: LaserMineNetworkState; recovered: LaserMineState | null;
} {
  const state = cloneLaserMineNetwork(raw), center = { x: player.x + player.width / 2, y: player.y + player.height / 2 };
  const mine = state.mines.filter(m => m.stage !== "flying" && ammo[m.slot] >= 0 && ammo[m.slot] < LASER_MINE_TUNING.stock)
    .filter(m => Math.hypot(Math.max(0, Math.abs(m.x - center.x) - player.width / 2),
      Math.max(0, Math.abs(m.y - center.y) - player.height / 2)) <= LASER_MINE_TUNING.recoveryReachPx &&
      !world.surfaces.some(s => !s.topOnly && rectangleHit(center, m, s) !== null))
    .sort((a, b) => length(a, center) - length(b, center))[0];
  if (!mine) return { state, recovered: null };
  state.mines = state.mines.filter(item => item.id !== mine.id);
  state.recoverySequenceV1=(state.recoverySequenceV1??0)+1;
  const receipt:LaserMineRecoveryReceiptV1={sequence:state.recoverySequenceV1,mine:{...mine},
    player:{x:player.x,y:player.y,width:player.width,height:player.height},brokenCoverIds:[...(world.brokenCoverIdsV1??[])]};
  state.recoveriesV1=[...(state.recoveriesV1??[]),receipt].slice(-LASER_MINE_RECOVERY_LOG_LIMIT_V1);
  if (state.mines.filter(item => item.stage === "armed").length < 2) state.online = false;
  return { state, recovered: mine };
}
