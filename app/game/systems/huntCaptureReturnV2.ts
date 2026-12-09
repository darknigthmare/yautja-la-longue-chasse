import { GEAR_BY_ID } from '../data';
import { HUNTER_PIECE_IDS_V146, type HunterPieceIdV146 } from '../hunterPiecesV146';
import type { GearId } from '../types';
import { isFieldSupplyIdV3 } from './fieldSupplyV3';

/** Ordinary HuntCanvas charges belong to one sortie. This exact exit readout
 * preserves their consumption without pretending they are Wolf depot stock. */
export interface HuntCaptureGearReturnV2 {
  slotIndex: 0 | 1; gearId: GearId; charges: number; maxCharges: number;
}
export interface HuntCaptureReturnV2 {
  version: 2; sourceRunId: string; tick: number; outcome: 'failed' | 'abandoned'; physicallyExtracted: boolean;
  health: number; maxHealth: number; energy: number; maxEnergy: number; medicomps: number; secondWindUsed: boolean;
  heavyPieces: HunterPieceIdV146[]; gearSlots: [HuntCaptureGearReturnV2, HuntCaptureGearReturnV2];
}
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const integer = (value: unknown, min = 0, max = 1_000_000_000): value is number => Number.isSafeInteger(value) && (value as number) >= min && (value as number) <= max;
const number = (value: unknown, min = 0): value is number => typeof value === 'number' && Number.isFinite(value) && value >= min && value <= 1_000_000;

/** The native wear reducer saturates each piece at three. Retaining those
 * first three real hits is bounded and has exactly the same campaign effect. */
export function huntCaptureHeavyPiecesV2(raw: readonly HunterPieceIdV146[]): HunterPieceIdV146[] {
  const counts = new Map<HunterPieceIdV146, number>();
  return raw.filter(id => {
    const count = counts.get(id) ?? 0;
    if (count >= 3) return false;
    counts.set(id, count + 1); return true;
  });
}
export function readHuntCaptureReturnV2(raw: unknown): HuntCaptureReturnV2 | null {
  if (!record(raw) || !exact(raw, ['version', 'sourceRunId', 'tick', 'outcome', 'physicallyExtracted', 'health', 'maxHealth',
    'energy', 'maxEnergy', 'medicomps', 'secondWindUsed', 'heavyPieces', 'gearSlots']) || raw.version !== 2 ||
      typeof raw.sourceRunId !== 'string' || raw.sourceRunId.length > 240 || !raw.sourceRunId.startsWith('reserve-capture:') ||
      !integer(raw.tick) || !['failed', 'abandoned'].includes(String(raw.outcome)) || typeof raw.physicallyExtracted !== 'boolean' ||
      !number(raw.health) || !number(raw.maxHealth, 1) || raw.health > raw.maxHealth || !number(raw.energy) || !number(raw.maxEnergy, 1) || raw.energy > raw.maxEnergy ||
      !integer(raw.medicomps, 0, 100) || typeof raw.secondWindUsed !== 'boolean' ||
      raw.outcome === 'failed' && (raw.health !== 0 || raw.physicallyExtracted) || raw.outcome === 'abandoned' && raw.health <= 0 ||
      !Array.isArray(raw.heavyPieces) || raw.heavyPieces.length > HUNTER_PIECE_IDS_V146.length * 3 ||
      !raw.heavyPieces.every(id => (HUNTER_PIECE_IDS_V146 as readonly unknown[]).includes(id)) ||
      !Array.isArray(raw.gearSlots) || raw.gearSlots.length !== 2) return null;
  const heavyPieces = raw.heavyPieces as HunterPieceIdV146[];
  if (huntCaptureHeavyPiecesV2(heavyPieces).length !== heavyPieces.length) return null;
  const slots: HuntCaptureGearReturnV2[] = [];
  for (let index = 0; index < 2; index++) {
    const slot = raw.gearSlots[index];
    if (!record(slot) || !exact(slot, ['slotIndex', 'gearId', 'charges', 'maxCharges']) || slot.slotIndex !== index ||
        typeof slot.gearId !== 'string' || !Object.hasOwn(GEAR_BY_ID, slot.gearId) || isFieldSupplyIdV3(slot.gearId) ||
        !integer(slot.charges, 0, 100) || !integer(slot.maxCharges, 1, 100) || slot.charges > slot.maxCharges) return null;
    slots.push({ slotIndex: index as 0 | 1, gearId: slot.gearId as GearId, charges: slot.charges, maxCharges: slot.maxCharges });
  }
  if (slots[0].gearId === slots[1].gearId || !slots.some(slot => slot.gearId === 'netgun')) return null;
  return { version: 2, sourceRunId: raw.sourceRunId, tick: raw.tick, outcome: raw.outcome as HuntCaptureReturnV2['outcome'],
    physicallyExtracted: raw.physicallyExtracted, health: raw.health, maxHealth: raw.maxHealth, energy: raw.energy, maxEnergy: raw.maxEnergy,
    medicomps: raw.medicomps, secondWindUsed: raw.secondWindUsed, heavyPieces: [...heavyPieces], gearSlots: slots as HuntCaptureReturnV2['gearSlots'] };
}
