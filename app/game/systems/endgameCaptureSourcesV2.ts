/** Eligibility is attached to these played Endgame encounters, never inferred
 * from a species name, an old stock counter or the opponent of a completed quest.
 * Each mission below opens a NEW endemic encounter after its actual completion.
 * The mission's boss, mandatory death and rescue subject remain untouched. */
const repeatableFauna = {
  admissible: true, repeatable: true, species: 'alien', unique: false,
  questBlocking: false, mandatoryDeath: false, rescueSubject: false, noncombatant: false,
  source: 'endgame-capture', encounter: 'new-repeatable-encounter',
  reason: 'Faune dangereuse rencontrée à nouveau, immobilisée au filet et embarquée vivante.',
} as const;

export const ENDGAME_CAPTURE_SOURCES_V2 = Object.freeze({
  cryostalker: Object.freeze({ ...repeatableFauna, captive: 'cryostalker', label: 'Cryostalker',
    origin: 'Nivalis-K', reserveDefinitionId: 'nivalis-cryostalker' } as const),
  'dune-burrower': Object.freeze({ ...repeatableFauna, captive: 'dune-burrower', label: 'Fouisseur des dunes',
    origin: 'Serekh-9', reserveDefinitionId: 'serekh-dune-burrower' } as const),
  mercenary: Object.freeze({ ...repeatableFauna, captive: 'mercenary', label: 'Mercenaire armé', species: 'human',
    origin: 'Terre', reserveDefinitionId: 'earth-armed-mercenary',
    reason: 'Combattant armé générique, sans rôle unique ni objectif de quête, embarqué vivant.' } as const),
  'canopy-prowler': Object.freeze({ ...repeatableFauna, captive: 'canopy-prowler', label: 'Rôdeur de canopée',
    origin: 'Oseris-IV', reserveDefinitionId: 'oseris-canopy-prowler' } as const),
  'ash-salamander': Object.freeze({ ...repeatableFauna, captive: 'ash-salamander', label: 'Salamandre des cendres',
    origin: 'Cinder-12', reserveDefinitionId: 'cinder-ash-salamander' } as const),
  'mire-hydra-young': Object.freeze({ ...repeatableFauna, captive: 'mire-hydra-young', label: 'Jeune hydre de vase',
    origin: 'Naraka-Delta', reserveDefinitionId: 'naraka-mire-hydra-young' } as const),
  'reef-stalker': Object.freeze({ ...repeatableFauna, captive: 'reef-stalker', label: 'Traqueur récifal',
    origin: 'Pelagos-M', reserveDefinitionId: 'pelagos-reef-stalker' } as const),
  'spore-bearer': Object.freeze({ ...repeatableFauna, captive: 'spore-bearer', label: 'Porteur de spores',
    origin: 'Mycora-V', reserveDefinitionId: 'mycora-spore-bearer' } as const),
  'obsidian-sentry': Object.freeze({ ...repeatableFauna, captive: 'obsidian-sentry', label: 'Sentinelle d’obsidienne',
    origin: 'Acheron-Sigma', reserveDefinitionId: 'acheron-obsidian-sentry' } as const),
  civilian: Object.freeze({ ...repeatableFauna, captive: 'civilian', label: 'Civil désarmé', species: 'human',
    origin: 'Terre', reserveDefinitionId: null, admissible: false, noncombatant: true,
    reason: 'Un civil désarmé ne constitue pas une prise admissible pour la Réserve.' } as const),
});

export type EndgameCaptureSourceV2 = (typeof ENDGAME_CAPTURE_SOURCES_V2)[keyof typeof ENDGAME_CAPTURE_SOURCES_V2];
export type EndgameCaptureEligibleSourceV2 = Extract<EndgameCaptureSourceV2, { admissible: true }>;
export type EndgameCaptureEligibleIdV2 = EndgameCaptureEligibleSourceV2['captive'];

export function endgameCaptureSourceV2(type: unknown): EndgameCaptureSourceV2 | null {
  return typeof type === 'string' && Object.hasOwn(ENDGAME_CAPTURE_SOURCES_V2, type)
    ? ENDGAME_CAPTURE_SOURCES_V2[type as keyof typeof ENDGAME_CAPTURE_SOURCES_V2] : null;
}

export function endgameCaptureEligibleSourceV2(type: unknown): EndgameCaptureEligibleSourceV2 | null {
  const source = endgameCaptureSourceV2(type);
  return source?.admissible ? source : null;
}

/** These IDs name the COMPLETED mission which revealed a fresh approach. They
 * do not authorize a receipt for its defeated boss or for a quest objective. */
export const ENDGAME_MISSION_CAPTURE_SOURCES_V2 = Object.freeze({
  'jungle-vey': 'canopy-prowler', 'ice-cryostalker': 'cryostalker', 'volcano-bad-blood': 'ash-salamander',
  'swamp-hydra': 'mire-hydra-young', 'desert-sandmaw': 'dune-burrower', 'ocean-leviathan': 'reef-stalker',
  'fungal-hivemind': 'spore-bearer', 'ruins-ancient-guardian': 'obsidian-sentry',
} as const satisfies Readonly<Record<string, EndgameCaptureEligibleIdV2>>);
export type EndgameCaptureMissionIdV2 = keyof typeof ENDGAME_MISSION_CAPTURE_SOURCES_V2;

export function endgameMissionCaptureSourceV2(missionId: unknown): EndgameCaptureEligibleSourceV2 | null {
  return typeof missionId === 'string' && Object.hasOwn(ENDGAME_MISSION_CAPTURE_SOURCES_V2, missionId)
    ? endgameCaptureEligibleSourceV2(ENDGAME_MISSION_CAPTURE_SOURCES_V2[missionId as EndgameCaptureMissionIdV2]) : null;
}
