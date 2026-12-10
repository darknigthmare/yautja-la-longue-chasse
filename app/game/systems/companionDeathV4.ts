import type { MissionId } from '../types';
import { MISSION_BY_ID } from '../data';
import type { ExpeditionMemberId } from './planetInsertion';
import { isHazardActive, type WorldBlueprint, type WorldRect } from './worldBlueprints';

/** A campaign balance rule, not a biological claim: a fallen hunter can still
 * be stabilised during twelve continuous simulated seconds in active lava. */
export const COMPANION_LAVA_RESCUE_SECONDS_V4 = 12;

export interface CompanionDeathReceiptV4 {
  version: 1;
  memberId: ExpeditionMemberId;
  runId: string;
  missionId: MissionId;
  encounterRun: number;
  cause: 'lava-exposure';
  hazardId: string;
  exposureSeconds: 12;
  atSeconds: number;
  x: number;
  y: number;
}

export interface CompanionMortalityV4 {
  version: 1;
  runId: string;
  missionId: MissionId;
  encounterRun: number;
  exposures: { memberId: ExpeditionMemberId; hazardId: string; seconds: number }[];
  deaths: CompanionDeathReceiptV4[];
}

type MortalityBodyV4 = WorldRect & { id: ExpeditionMemberId; health: number; status: string;
  velocityX: number; velocityY: number; climbing: boolean; attackFlash: number; jumpTargetX: number | null };
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 160 && !/[\x00-\x1f\x7f]/.test(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const contact = (body: WorldRect, hazard: WorldRect) => body.x < hazard.x + hazard.width && body.x + body.width > hazard.x &&
  body.y < hazard.y + hazard.height && body.y + body.height > hazard.y;

export function validCompanionDeathReceiptV4(raw: unknown, expected?: {
  memberId?: string; runId?: string; missionId?: string; encounterRun?: number;
}): raw is CompanionDeathReceiptV4 {
  return object(raw) && exact(raw, ['version', 'memberId', 'runId', 'missionId', 'encounterRun', 'cause', 'hazardId', 'exposureSeconds', 'atSeconds', 'x', 'y']) &&
    raw.version === 1 && Number.isSafeInteger(raw.encounterRun) && (raw.encounterRun as number) >= 0 && text(raw.memberId) && text(raw.runId) && text(raw.missionId) && Object.hasOwn(MISSION_BY_ID, raw.missionId) && raw.cause === 'lava-exposure' &&
    text(raw.hazardId) && raw.exposureSeconds === COMPANION_LAVA_RESCUE_SECONDS_V4 &&
    finite(raw.atSeconds) && raw.atSeconds + 1e-8 >= COMPANION_LAVA_RESCUE_SECONDS_V4 && raw.atSeconds <= 10_000_000 &&
    finite(raw.x) && raw.x >= 0 && raw.x <= 10_000_000 && finite(raw.y) && Math.abs(raw.y) <= 10_000_000 &&
    (!expected?.memberId || raw.memberId === expected.memberId) && (!expected?.runId || raw.runId === expected.runId) &&
    (!expected?.missionId || raw.missionId === expected.missionId) &&
    (expected?.encounterRun === undefined || raw.encounterRun === expected.encounterRun);
}

export function sameCompanionDeathV4(a: CompanionDeathReceiptV4, b: CompanionDeathReceiptV4): boolean {
  return ['version', 'memberId', 'runId', 'missionId', 'encounterRun', 'cause', 'hazardId', 'exposureSeconds', 'atSeconds', 'x', 'y']
    .every(key => a[key as keyof CompanionDeathReceiptV4] === b[key as keyof CompanionDeathReceiptV4]);
}

export function createCompanionMortalityV4(runId: string, missionId: MissionId, encounterRun: number): CompanionMortalityV4 {
  if (!text(runId) || !text(missionId) || !Number.isSafeInteger(encounterRun) || encounterRun < 0) throw new TypeError('Une sortie réelle est requise pour le registre des compagnons.');
  return { version: 1, runId, missionId, encounterRun, exposures: [], deaths: [] };
}

export function cloneCompanionMortalityV4(state: CompanionMortalityV4): CompanionMortalityV4 {
  return { ...state, exposures: state.exposures.map(row => ({ ...row })), deaths: state.deaths.map(row => ({ ...row })) };
}

/** The native decoder checks actual actors and the authored hazard. A zero-HP
 * body without a terminal receipt stays downed, including all older archives. */
export function restoreCompanionMortalityV4(raw: unknown, bodies: readonly MortalityBodyV4[], world: WorldBlueprint): CompanionMortalityV4 | null {
  if (!object(raw) || !exact(raw, ['version', 'runId', 'missionId', 'encounterRun', 'exposures', 'deaths']) || raw.version !== 1 ||
      !text(raw.runId) || raw.missionId !== world.missionId || !Number.isSafeInteger(raw.encounterRun) || (raw.encounterRun as number) < 0 || !Array.isArray(raw.exposures) || !Array.isArray(raw.deaths) ||
      raw.exposures.length > bodies.length || raw.deaths.length > bodies.length) return null;
  const deaths: CompanionDeathReceiptV4[] = [];
  for (const item of raw.deaths) {
    if (!validCompanionDeathReceiptV4(item, { runId: raw.runId, missionId: world.missionId, encounterRun: raw.encounterRun as number }) || deaths.some(row => row.memberId === item.memberId)) return null;
    const body = bodies.find(row => row.id === item.memberId), hazard = world.hazards.find(row => row.id === item.hazardId);
    if (!body || body.status !== 'dead' || body.health !== 0 || !hazard || hazard.kind !== 'lava' || hazard.damagePerSecond <= 0 ||
        !isHazardActive(hazard, item.atSeconds) || !contact({ ...body, x: item.x, y: item.y }, hazard) ||
        body.x !== item.x || body.y !== item.y || body.velocityX !== 0 || body.velocityY !== 0 || body.climbing) return null;
    deaths.push({ ...item });
  }
  if (bodies.some(body => body.status === 'dead' && !deaths.some(row => row.memberId === body.id))) return null;
  const exposures: CompanionMortalityV4['exposures'] = [];
  for (const row of raw.exposures) {
    if (!object(row) || !exact(row, ['memberId', 'hazardId', 'seconds']) || !text(row.memberId) || !text(row.hazardId) ||
        !finite(row.seconds) || row.seconds <= 0 || row.seconds >= COMPANION_LAVA_RESCUE_SECONDS_V4 ||
        exposures.some(old => old.memberId === row.memberId) || deaths.some(old => old.memberId === row.memberId)) return null;
    const body = bodies.find(body => body.id === row.memberId), hazard = world.hazards.find(hazard => hazard.id === row.hazardId);
    if (!body || !['downed', 'left-behind'].includes(body.status) || body.health !== 0 || !hazard || hazard.kind !== 'lava' || hazard.damagePerSecond <= 0 || !contact(body, hazard)) return null;
    exposures.push({ memberId: body.id, hazardId: row.hazardId, seconds: row.seconds });
  }
  return { version: 1, runId: raw.runId, missionId: world.missionId, encounterRun: raw.encounterRun as number, exposures, deaths };
}

export function applyCompanionDeathBodyV4(body: MortalityBodyV4, receipt: CompanionDeathReceiptV4): void {
  body.health = 0; body.status = 'dead'; body.x = receipt.x; body.y = receipt.y;
  body.velocityX = 0; body.velocityY = 0; body.climbing = false; body.attackFlash = 0; body.jumpTargetX = null;
}

/** Called only by the active simulation tick. No wall clock, background
 * timer, ordinary hit, abandon action or missing status can kill an ally. */
export function stepCompanionMortalityV4(state: CompanionMortalityV4, bodies: readonly MortalityBodyV4[],
  world: WorldBlueprint, delta: number, elapsed: number): CompanionDeathReceiptV4[] {
  if (!Number.isFinite(delta) || delta <= 0 || !Number.isFinite(elapsed) || elapsed < 0 || state.missionId !== world.missionId) return [];
  const dt = Math.min(.1, delta), fresh: CompanionDeathReceiptV4[] = [], exposures: CompanionMortalityV4['exposures'] = [];
  for (const body of bodies) {
    if (!['downed', 'left-behind'].includes(body.status) || body.health !== 0 || state.deaths.some(row => row.memberId === body.id)) continue;
    const hazard = world.hazards.find(row => row.kind === 'lava' && row.damagePerSecond > 0 && isHazardActive(row, elapsed) && contact(body, row));
    if (!hazard) continue;
    const old = state.exposures.find(row => row.memberId === body.id && row.hazardId === hazard.id);
    const seconds = Math.min(COMPANION_LAVA_RESCUE_SECONDS_V4, (old?.seconds ?? 0) + dt);
    if (seconds + 1e-8 < COMPANION_LAVA_RESCUE_SECONDS_V4) { exposures.push({ memberId: body.id, hazardId: hazard.id, seconds }); continue; }
    const receipt: CompanionDeathReceiptV4 = { version: 1, memberId: body.id, runId: state.runId, missionId: state.missionId, encounterRun: state.encounterRun,
      cause: 'lava-exposure', hazardId: hazard.id, exposureSeconds: COMPANION_LAVA_RESCUE_SECONDS_V4, atSeconds: elapsed, x: body.x, y: body.y };
    applyCompanionDeathBodyV4(body, receipt); state.deaths.push(receipt); fresh.push(receipt);
  }
  state.exposures = exposures;
  return fresh;
}

/** Overlay only an already confirmed receipt for this exact expedition. This
 * protects retry/reload even when campaign commit preceded a sidecar failure. */
export function retainCompanionDeathsV4(state: CompanionMortalityV4, bodies: readonly MortalityBodyV4[],
  receipts: readonly CompanionDeathReceiptV4[], world: WorldBlueprint): boolean {
  if (new Set(receipts.map(row => row.memberId)).size !== receipts.length) return false;
  for (const receipt of receipts) {
    if (!validCompanionDeathReceiptV4(receipt, { runId: state.runId, missionId: state.missionId, encounterRun: state.encounterRun })) return false;
    const body = bodies.find(row => row.id === receipt.memberId), old = state.deaths.find(row => row.memberId === receipt.memberId);
    const hazard = world.hazards.find(row => row.id === receipt.hazardId);
    if (!body || old && !sameCompanionDeathV4(old, receipt) || !hazard || hazard.kind !== 'lava' || hazard.damagePerSecond <= 0 ||
        !isHazardActive(hazard, receipt.atSeconds) || !contact({ ...body, x: receipt.x, y: receipt.y }, hazard)) return false;
  }
  for (const receipt of receipts) {
    const body = bodies.find(row => row.id === receipt.memberId)!;
    if (!state.deaths.some(row => row.memberId === receipt.memberId)) state.deaths.push({ ...receipt });
    applyCompanionDeathBodyV4(body, receipt);
  }
  state.exposures = state.exposures.filter(row => !state.deaths.some(death => death.memberId === row.memberId));
  return true;
}
