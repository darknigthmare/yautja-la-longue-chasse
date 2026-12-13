/** Bounded, monotone acknowledgements. Pruning detail never makes an old number eligible again. */
export const EARTH_REALTIME_RECEIPT_HISTORY_V1 = 16;
export interface EarthRealtimeSettlementContextV1 { owner: string; hullInstanceId: string; sequence: number }
export interface EarthRealtimeReceiptIdentityV1 extends EarthRealtimeSettlementContextV1 {
  version: 1; runId: string; levelId: string;
}
export interface EarthRealtimeReceiptRecordV1 {
  sequence: number; runId: string; levelId: string; fingerprint: string; beforeOrders: number; afterOrders: number;
}
export interface EarthRealtimeReceiptLedgerV1 { version: 1; nextSequence: number; recent: EarthRealtimeReceiptRecordV1[] }
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value: unknown, max = 160): value is string => typeof value === 'string' && value.length > 0 && value.length <= max;
const integer = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const keys = (value: Record<string, unknown>, expected: string[]) => Object.keys(value).sort().join('|') === [...expected].sort().join('|');
export function readEarthRealtimeIdentityV1(value: unknown): EarthRealtimeReceiptIdentityV1 | null {
  if (!record(value) || !keys(value, ['version', 'owner', 'hullInstanceId', 'sequence', 'runId', 'levelId'])
      || value.version !== 1 || !text(value.owner, 64) || !Number.isFinite(Date.parse(value.owner))
      || !text(value.hullInstanceId) || !integer(value.sequence) || value.sequence < 1 || value.sequence >= Number.MAX_SAFE_INTEGER
      || !text(value.runId) || !/^earth-[A-Za-z0-9._:-]+$/.test(value.runId) || !text(value.levelId)) return null;
  return { version: 1, owner: value.owner, hullInstanceId: value.hullInstanceId, sequence: value.sequence,
    runId: value.runId, levelId: value.levelId };
}
/** Canonical terminal content, excluding the separately checked campaign/run identity. */
export function earthRealtimeReceiptFingerprintV1(value: unknown): string | null {
  if (!record(value)) return null;
  const { settlementV1: _identity, ...receipt } = value;
  if (receipt.mission === 'okavango' && keys(receipt, ['mission', 'outcome', 'zone'])
      && (receipt.outcome === 'returned' || receipt.outcome === 'aborted') && (receipt.zone === 'papyrus' || receipt.zone === 'bank'))
    return JSON.stringify({ mission: receipt.mission, outcome: receipt.outcome, zone: receipt.zone });
  if (receipt.mission === 'argos' && keys(receipt, ['mission', 'outcome', 'gear', 'captives', 'ticks'])
      && (receipt.outcome === 'escaped' || receipt.outcome === 'rescued') && integer(receipt.ticks) && receipt.ticks <= 4096
      && Array.isArray(receipt.gear) && receipt.gear.length <= 3 && new Set(receipt.gear).size === receipt.gear.length
      && receipt.gear.every(x => ['mask', 'gauntlet', 'arsenal'].includes(x))
      && Array.isArray(receipt.captives) && receipt.captives.length <= 2 && new Set(receipt.captives).size === receipt.captives.length
      && receipt.captives.every(x => ['fauna', 'hunter'].includes(x)))
    return JSON.stringify({ mission: receipt.mission, outcome: receipt.outcome, gear: [...receipt.gear].sort(),
      captives: [...receipt.captives].sort(), ticks: receipt.ticks });
  if (receipt.mission === 'contract' && keys(receipt, ['mission', 'contractId', 'stage', 'choices'])
      && text(receipt.contractId, 120) && ['archived', 'withdrawn', 'captured'].includes(String(receipt.stage))
      && record(receipt.choices) && Object.keys(receipt.choices).length <= 32
      && Object.entries(receipt.choices).every(([key, choice]) => text(key, 120) && text(choice, 120))) {
    const fingerprint = JSON.stringify({ mission: receipt.mission, contractId: receipt.contractId, stage: receipt.stage,
      choices: Object.fromEntries(Object.entries(receipt.choices).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0)) });
    return fingerprint.length <= 8192 ? fingerprint : null;
  }
  return null;
}
export function readEarthRealtimeLedgerV1(value: unknown, orderCount: number): EarthRealtimeReceiptLedgerV1 | null {
  if (!record(value) || !keys(value, ['version', 'nextSequence', 'recent']) || value.version !== 1
      || !integer(value.nextSequence) || value.nextSequence < 2 || value.nextSequence > Number.MAX_SAFE_INTEGER
      || !Array.isArray(value.recent) || value.recent.length !== Math.min(value.nextSequence - 1, EARTH_REALTIME_RECEIPT_HISTORY_V1)) return null;
  const recent: EarthRealtimeReceiptRecordV1[] = [], runs = new Set<string>();
  for (const [index, raw] of value.recent.entries()) {
    if (!record(raw) || !keys(raw, ['sequence', 'runId', 'levelId', 'fingerprint', 'beforeOrders', 'afterOrders'])
        || raw.sequence !== value.nextSequence - value.recent.length + index || !text(raw.runId)
        || !/^earth-[A-Za-z0-9._:-]+$/.test(raw.runId) || runs.has(raw.runId) || !text(raw.levelId)
        || !text(raw.fingerprint, 8192) || !integer(raw.beforeOrders) || !integer(raw.afterOrders)
        || raw.beforeOrders > raw.afterOrders || raw.afterOrders > orderCount
        || (recent.length > 0 && raw.beforeOrders < recent[recent.length - 1].afterOrders)) return null;
    try { if (earthRealtimeReceiptFingerprintV1(JSON.parse(raw.fingerprint)) !== raw.fingerprint) return null; }
    catch { return null; }
    recent.push({ sequence: raw.sequence, runId: raw.runId, levelId: raw.levelId, fingerprint: raw.fingerprint,
      beforeOrders: raw.beforeOrders, afterOrders: raw.afterOrders });
    runs.add(raw.runId);
  }
  return { version: 1, nextSequence: value.nextSequence, recent };
}
export function appendEarthRealtimeReceiptV1(before: EarthRealtimeReceiptLedgerV1 | undefined,
  receipt: EarthRealtimeReceiptRecordV1): EarthRealtimeReceiptLedgerV1 {
  return { version: 1, nextSequence: receipt.sequence + 1,
    recent: [...(before?.recent ?? []), receipt].slice(-EARTH_REALTIME_RECEIPT_HISTORY_V1) };
}
