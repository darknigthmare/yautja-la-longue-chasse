import type { HunterAppearance, Loadout } from '../types';
import { apprenticeAppearanceV2, apprenticePreviewLoadoutV2, apprenticeProfileV2 } from './apprenticeRosterV2';

/** Same eighteen ORIGINAL adult Unblooded, now using the native expedition
 * body, loadout, combat and return owners. This catalogue grants no contract,
 * berth, field receipt, rite or resurrection. Legacy cadets remain untouched. */
export const NATIVE_APPRENTICE_IDS_V3 = [
  'apprentice-kaira', 'apprentice-drauk', 'apprentice-selka', 'apprentice-torek',
  'apprentice-yhara', 'apprentice-keshri', 'apprentice-vorr', 'apprentice-mahka',
  'apprentice-narek', 'apprentice-tseya', 'apprentice-rekhan', 'apprentice-veyra',
  'apprentice-orrak', 'apprentice-syra', 'apprentice-korr', 'apprentice-azhra',
  'apprentice-rhaak', 'apprentice-velka',
] as const;
export type NativeApprenticeIdV3 = typeof NATIVE_APPRENTICE_IDS_V3[number];
export const isNativeApprenticeV3 = (id: unknown): id is NativeApprenticeIdV3 =>
  NATIVE_APPRENTICE_IDS_V3.some(candidate => candidate === id);
export const NATIVE_APPRENTICES_V3 = NATIVE_APPRENTICE_IDS_V3.map(id => {
  const profile = apprenticeProfileV2(id)!;
  return { id, name: profile.name, role: `Apprenti Unblooded · ${profile.specialty}`,
    color: profile.accent, invitation: 'Consigne les trois enseignements, maintiens son accord personnel, puis prépare avec lui la reconnaissance et son alcôve. La sortie reste supervisée ; aucun rite Blooded n’est attribué.',
    health: 60 + profile.stats.endurance * 4 + profile.stats.resolve,
    attack: { cooldown: Math.round((2.65 - profile.stats.agility * 0.06) * 100) / 100,
      damage: 4 + Math.floor(profile.stats.resolve / 4) } };
});
export const nativeApprenticeV3 = (id: unknown) => NATIVE_APPRENTICES_V3.find(profile => profile.id === id);
export const NATIVE_APPRENTICE_HEALTH_V3 = Object.fromEntries(NATIVE_APPRENTICES_V3.map(p => [p.id, p.health])) as Record<NativeApprenticeIdV3, number>;
export const NATIVE_APPRENTICE_ATTACK_V3 = Object.fromEntries(NATIVE_APPRENTICES_V3.map(p => [p.id, { ...p.attack }])) as Record<NativeApprenticeIdV3, { cooldown: number; damage: number }>;
export const nativeApprenticeAppearanceV3 = (id: NativeApprenticeIdV3): HunterAppearance => apprenticeAppearanceV2(id)!;
export const nativeApprenticeLoadoutV3 = (id: NativeApprenticeIdV3): Loadout => apprenticePreviewLoadoutV2(id)!;
