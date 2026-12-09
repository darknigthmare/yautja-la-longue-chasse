/** Reviewed Amengi roles from integration 5ea6c7ac, not a transfer of campaign
 * actors. Only the six repeated present-day hostile roles may appear in a NEW
 * non-quest capture encounter. All ancestral-memory bodies remain unavailable.
 * Combat statistics are snapshots of amengiNativeHuntV1's actual actor factory;
 * the catalogue tests compare these rows with that factory and its sprites.
 */
import sourceSprites from '../../../public/game/amengi-v1/runtime/manifest.json';
import productionSprites from '../../../public/game/amengi-v1/production-v2/manifest.json';
import type { ReserveCaptureExtendedSourceV2 } from './reserveCaptureExtendedSourcesV2';
import type { ReserveTransportV1 } from './reserveHuntCatalogueV1';

type AmengiRoleV2 = `P${'01'|'02'|'03'|'04'|'05'|'06'|'07'|'08'|'09'|'10'}`
  | `I${'01'|'02'|'03'|'04'|'05'|'06'|'07'|'08'|'09'|'10'}`;
type NativeCombatV2 = 'bad-blood-initiate' | 'rifle-soldier' | null;
type AmengiPolicyV2 = 'repeatable-present' | 'neutral' | 'quest-boss' | 'memory';
type AmengiRowV2 = readonly [AmengiRoleV2, string, number, number, number, NativeCombatV2,
  number, 1 | 2 | 3 | 4 | 5, AmengiPolicyV2, ReserveTransportV1];

/** Closed enumeration. Adding art or a new native role never grants capture
 * permission automatically. The I07 snapshot is its authored A-M03 boss body;
 * its smaller A-M08 support occurrence is also protected by the memory policy. */
const ROWS: readonly AmengiRowV2[] = [
  ['P01', 'Éclaireur des cendres — ennemi', 68, 8, 118, 'bad-blood-initiate', 142, 2, 'repeatable-present', 'pod'],
  ['P02', 'Sentinelle des failles — ennemi', 102, 12, 87, 'bad-blood-initiate', 142, 3, 'repeatable-present', 'pod'],
  ['P03', 'Récupérateur de reliques — ennemi / fuyard', 86, 10, 98, 'bad-blood-initiate', 142, 2, 'repeatable-present', 'pod'],
  ['P04', 'Sapeur des citernes — ennemi', 95, 10, 76, 'rifle-soldier', 142, 2, 'repeatable-present', 'parachute'],
  ['P05', 'Porte-carapace — ennemi lourd', 172, 16, 62, 'bad-blood-initiate', 158, 4, 'repeatable-present', 'heavy'],
  ['P06', 'Guetteur voilé — ennemi', 90, 11, 76, 'rifle-soldier', 142, 3, 'repeatable-present', 'parachute'],
  ['P07', 'Soigne-mue — PNJ défensif', 1, 0, 0, null, 142, 1, 'neutral', 'pod'],
  ['P08', 'Maître des tunnels — mini-boss', 460, 19, 96, 'bad-blood-initiate', 178, 5, 'quest-boss', 'heavy'],
  ['P09', 'Archiviste dissident — PNJ', 1, 0, 0, null, 142, 1, 'neutral', 'pod'],
  ['P10', 'Prétendant de cendre — boss', 580, 23, 100, 'bad-blood-initiate', 178, 5, 'quest-boss', 'heavy'],
  ['I01', 'Garde de procession — ennemi', 90, 10, 93, 'bad-blood-initiate', 142, 2, 'memory', 'pod'],
  ['I02', 'Lancier des fosses — ennemi', 113, 13, 99, 'bad-blood-initiate', 142, 3, 'memory', 'pod'],
  ['I03', 'Vigile à faisceau — ennemi', 104, 13, 75, 'rifle-soldier', 142, 3, 'memory', 'parachute'],
  ['I04', 'Rabatteur d’arène — ennemi', 109, 12, 116, 'bad-blood-initiate', 142, 3, 'memory', 'pod'],
  ['I05', 'Maître des entraves — mini-boss', 137, 12, 75, 'rifle-soldier', 142, 3, 'memory', 'parachute'],
  ['I06', 'Technicien des forges — ennemi / PNJ désarmable', 93, 10, 82, 'rifle-soldier', 142, 2, 'memory', 'parachute'],
  ['I07', 'Assaillant de carapace — ennemi lourd', 360, 20, 85, 'bad-blood-initiate', 178, 5, 'memory', 'heavy'],
  ['I08', 'Champion de la cour — boss de combat', 620, 23, 117, 'bad-blood-initiate', 178, 5, 'memory', 'heavy'],
  ['I09', 'Prélat des registres — commandant / mini-boss', 119, 12, 70, 'rifle-soldier', 142, 3, 'memory', 'parachute'],
  ['I10', 'Régent de la fosse — boss', 690, 25, 82, 'bad-blood-initiate', 178, 5, 'memory', 'heavy'],
];
const REASONS: Readonly<Record<AmengiPolicyV2, string>> = {
  'repeatable-present': 'Rôle hostile générique du présent ; seule une nouvelle occurrence répétable hors quête peut fournir une prise.',
  neutral: 'Interlocuteur neutre du parcours natif, sans corps combattant ; non-combattant protégé.',
  'quest-boss': 'Boss nommé dont la défaite est un objectif du parcours Amengi ; aucune nouvelle occurrence de capture autorisée.',
  memory: 'Acteur d’une reconstitution ancestrale avec extraction mémoire ; aucune prise physique du présent.',
};
const sprites = new Map(sourceSprites.assets.map(asset => [asset.id, asset]));
const calibrated = new Map(productionSprites.masters.map(asset => [asset.id, asset.sprite]));

export const RESERVE_CAPTURE_AMENGI_SOURCES_V2: readonly ReserveCaptureExtendedSourceV2[] = Object.freeze(
  ROWS.map(([id, role, maxHealth, damage, speed, combatArchetype, height, danger, policy, reserveTransport]) => {
    const definitionId = `AME-${id}`, source = sprites.get(definitionId);
    if (!source) throw new Error('Missing reviewed native Amengi role: ' + definitionId);
    const master = calibrated.get(definitionId);
    const [left, top, right, bottom] = source.inspection.visibleBounds;
    const sx = source.width / source.inspection.width, sy = source.height / source.inspection.height;
    const bounds = master?.bounds ?? { x: left * sx, y: top * sy, width: (right - left) * sx, height: (bottom - top) * sy };
    const memory = policy === 'memory';
    return {
      source: 'amengi-native-v1', definitionId, name: source.name, role,
      description: policy === 'repeatable-present'
        ? 'Nouvel individu Amengi du présent, issu d’un rôle hostile répété. Aucun acteur ni objectif de sa campagne n’est déplacé.'
        : REASONS[policy],
      nativeOrigin: memory ? 'Mémoire du reliquaire · reconstitution originale' : 'Yautja Prime · Littoral des Strates',
      locationId: memory ? 'amengi-reliquary-memory' : 'amengi-strata-coast',
      bodyKind: 'alien', danger, reserveTransport, harmless: damage === 0,
      sourcePhysical: { maxHealth, damage, speed, speedUnit: 'world-per-second',
        width: Math.min(130, Math.max(66, height * bounds.width / bounds.height)), height,
        mobility: speed === 0 ? 'stationary' : 'ground',
        attackStyle: combatArchetype === 'rifle-soldier' ? 'ranged' : 'melee',
        ...(combatArchetype ? { combatArchetype, runtimeKind: combatArchetype === 'rifle-soldier' ? 'human' : 'yautja' } : {}) },
      nativeArt: { src: master?.src ?? source.src, kind: 'image', nativeFrame: {
        sourceWidth: master?.width ?? source.width, sourceHeight: master?.height ?? source.height,
        rect: [bounds.x, bounds.y, bounds.width, bounds.height],
      } },
      nativeVisual: 'distinct-image', eligibility: policy === 'repeatable-present' ? 'eligible' : 'excluded', reason: REASONS[policy],
    } satisfies ReserveCaptureExtendedSourceV2;
  }),
);
