/** Original reserve logistics and balancing. Individual names, prices, drop zones and
 * clan rules below are game design, not canonical measurements or film characters. */
import { GAME_RESERVE_GRAND_CATALOGUE } from './gameReserveGrandHunt';
import { ENDGAME_CAPTURE_SOURCES_V2, endgameCaptureEligibleSourceV2 } from './endgameCaptureSourcesV2';
import { endgameCaptureArtV2 } from './endgameCaptureArtV2';
import { reserveCapturedPreyDefinitionV2 } from './reserveCaptureCatalogueV2';
import { reserveExpanseIdV3, reserveOriginalIdV3 } from './reserveHuntExpanseV3';

export type ReserveSpeciesV1 = 'human' | 'alien' | 'yautja' | 'synthetic' | 'flora';
export type ReserveTransportV1 = 'parachute' | 'pod' | 'heavy';
export interface ReserveArtV1 { src: string; kind: 'image' | 'sheet'; columns?: number; rows?: number; frame?: number;
  /** Optional native metadata; historical 6-frame atlases are 256×192 cells. */
  frameWidth?: number; frameHeight?: number; nativeFacing?: -1 | 1; animationFps?: number;
  /** Production provenance does not assert human review or canonical fidelity. */
  origin?: 'native' | 'generated-native-reference' | 'generated-original' | 'procedural'; artisticStatus?: string;
  /** A rendered native model keeps its exact source identity and a separately
   * loadable original body. Optional PNGs never become an expedition barrier. */
  nativeProjection?: { family: 'isles-v9'; identity: string; modelSignature: string; fallback: ReserveArtV1 };
  nativeFrame?: { sourceWidth: number; sourceHeight: number; rect: readonly [number, number, number, number] } }
export interface ReserveWorldV1 {
  id: string; name: string; biome: 'jungle' | 'desert' | 'ice'; description: string; background: string;
  width: number; returnX: number; escapeX: number; capacity: number;
  dropZones: readonly { id: string; label: string; x: number }[];
}
/** These compact, separately versioned preparation grounds use the four existing
 * reserve identities and native art; they do not replace their twelve-sector maps. */
export const RESERVE_HUNT_WORLDS_V1: readonly ReserveWorldV1[] = GAME_RESERVE_GRAND_CATALOGUE.map((world, index) => ({
  id: world.id.replace('-grand-hunt', ''), name: world.name, biome: world.biome,
  description: ['Lisières et jungle humide. Les proies cherchent la navette orientale.',
    'Canopée sombre et terrain de rabattage. L’extraction du clan reste à l’ouest.',
    'Plateau aride et lignes de vue ouvertes. Déploiement près des ravines.',
    'Vallon glaciaire. Les proies suivent la moraine vers leur voie d’évasion.'][index],
  background: world.art.background, width: 4200, returnX: 120, escapeX: 4080, capacity: 12,
  dropZones: [{ id: 'near', label: 'Lisière de dépose', x: 760 }, { id: 'center', label: 'Secteur central', x: 1700 },
    { id: 'far', label: 'Approche de la moraine / des crêtes', x: 2750 }],
}));
export const RESERVE_HUNT_CURRENT_WORLDS_V3: readonly ReserveWorldV1[] = RESERVE_HUNT_WORLDS_V1.map(world => ({
  ...world, id: reserveExpanseIdV3(world.id),
}));
export const reserveWorldV1 = (id: unknown) => RESERVE_HUNT_WORLDS_V1.find(world => world.id === id)
  ?? RESERVE_HUNT_CURRENT_WORLDS_V3.find(world => world.id === id);

export interface ReservePreyDefinitionV1 {
  id: string; name: string; species: ReserveSpeciesV1; description: string; role: string;
  danger: 1 | 2 | 3 | 4 | 5; transport: ReserveTransportV1; cargo: number; price: number;
  art: ReserveArtV1; maxHealth: number; speed: number; damage: number; range: number;
  /** Explicit combat provenance; a player cannot manufacture guilt by changing the menu. */
  enemyStatus: 'combatant' | 'wild' | 'hostile-yautja';
}
const sheet = (group: string, id: string): ReserveArtV1 => ({
  src: `/game/sprites/v7/enemies/${group}/${id}-sheet.png`, kind: 'sheet', columns: 6, rows: 1, frame: 0,
});
export const RESERVE_HUNT_OFFERS_V1: readonly ReservePreyDefinitionV1[] = [
  { id: 'sere-voss', name: 'Sere Voss', species: 'human', role: 'Éclaireuse armée',
    description: 'Éclaireuse des frontières. Son fusil est conservé dans un casier scellé ; elle cherche une issue dès la dépose.',
    danger: 2, transport: 'parachute', cargo: 1, price: 110, art: sheet('humanoid-badblood', 'frontier-raider'),
    maxHealth: 70, speed: 58, damage: 5, range: 300, enemyStatus: 'combatant' },
  { id: 'marek-toll', name: 'Marek Toll', species: 'human', role: 'Vétéran de milice',
    description: 'Vétéran capturé en armes par le convoyeur. Il tire sur les poursuivants pendant son repli vers la navette.',
    danger: 2, transport: 'parachute', cargo: 1, price: 130, art: sheet('humanoid-badblood', 'colonial-marine'),
    maxHealth: 85, speed: 52, damage: 6, range: 320, enemyStatus: 'combatant' },
  { id: 'ilya-rhen', name: 'Ilya Rhen', species: 'human', role: 'Tireuse de précision',
    description: 'Tireuse aguerrie. Son fusil de précision lui permet de riposter à longue distance avant de gagner l’extraction.',
    danger: 3, transport: 'parachute', cargo: 1, price: 160, art: sheet('humanoid-badblood', 'colonial-sniper'),
    maxHealth: 65, speed: 48, damage: 8, range: 430, enemyStatus: 'combatant' },
  { id: 'oren-kest', name: 'Oren Kest', species: 'human', role: 'Mercenaire de frontière',
    description: 'Mercenaire mobile, habitué aux replis sous le feu. Il gagne rapidement du terrain quand la voie d’évasion est libre.',
    danger: 2, transport: 'parachute', cargo: 1, price: 120, art: sheet('humanoid-badblood', 'frontier-raider'),
    maxHealth: 75, speed: 64, damage: 5, range: 280, enemyStatus: 'combatant' },
  { id: 'ghost-amber', name: 'Spectre d’ambre', species: 'alien', role: 'Brute River Ghost',
    description: 'Brute puissante qui charge à courte distance. Ses griffes restent dangereuses même après le retrait de tout équipement.',
    danger: 4, transport: 'pod', cargo: 2, price: 240, art: sheet('fauna', 'river-ghost-brute'),
    maxHealth: 130, speed: 77, damage: 11, range: 74, enemyStatus: 'wild' },
  { id: 'hound-obsidian', name: 'Croc d’obsidienne', species: 'alien', role: 'Hell-Hound sauvage',
    description: 'Chien sauvage rapide et agressif à l’approche d’une cible. Il n’obéit à aucun signal de rappel du chenil.',
    danger: 3, transport: 'pod', cargo: 2, price: 190, art: sheet('fauna', 'hell-hound-stalker'),
    maxHealth: 95, speed: 94, damage: 8, range: 70, enemyStatus: 'wild' },
  { id: 'cryo-slate', name: 'Griffe d’ardoise', species: 'alien', role: 'Cryostalker alpha',
    description: 'Prédateur massif aux coups dévastateurs. Son gabarit exige une nacelle renforcée et une approche prudente.',
    danger: 4, transport: 'heavy', cargo: 3, price: 280, art: sheet('fauna', 'cryostalker-alpha'),
    maxHealth: 165, speed: 61, damage: 13, range: 78, enemyStatus: 'wild' },
  { id: 'ghost-dusk', name: 'Spectre du déclin', species: 'alien', role: 'Brute River Ghost',
    description: 'Brute endurante, plus résistante que rapide. Elle se retourne contre tout chasseur qui s’approche trop près.',
    danger: 4, transport: 'pod', cargo: 2, price: 260, art: sheet('fauna', 'river-ghost-brute'),
    maxHealth: 145, speed: 71, damage: 12, range: 74, enemyStatus: 'wild' },
  { id: 'khar-vek', name: 'Khar’Vek', species: 'yautja', role: 'Rival hostile · maître-filet',
    description: 'Combattant d’un clan adverse, capturé en armes. Le contrat de transfert confirme son statut d’ennemi déclaré.',
    danger: 4, transport: 'pod', cargo: 2, price: 330, art: sheet('humanoid-badblood', 'bad-blood-netmaster'),
    maxHealth: 150, speed: 64, damage: 10, range: 250, enemyStatus: 'hostile-yautja' },
  { id: 'vek-thaar', name: 'Vek’Thaar', species: 'yautja', role: 'Rival hostile · traqueur',
    description: 'Traqueur ennemi robuste et rapide, remis par un autre groupe de chasse. Son déploiement relève d’une doctrine de guerre.',
    danger: 5, transport: 'pod', cargo: 2, price: 380, art: sheet('humanoid-badblood', 'bad-blood-cloaked-stalker'),
    maxHealth: 175, speed: 79, damage: 12, range: 280, enemyStatus: 'hostile-yautja' },
] as const;
/** A source-captured animal keeps its species and origin. This definition is not
 * a convoy offer, a renamed named alpha, or a new native spawn in the Reserve. */
export const RESERVE_HUNT_CAPTURE_PREY_V1: readonly ReservePreyDefinitionV1[] = [
  { id: 'nivalis-cryostalker', name: 'Cryostalker de Nivalis-K', species: 'alien', role: 'Prédateur glaciaire',
    description: 'Individu immobilisé au filet sur Nivalis-K, puis ramené vivant. Sa provenance suit ses déploiements et ses recaptures.',
    danger: 4, transport: 'heavy', cargo: 3, price: 0,
    art: { src: '/game/sprites/cryostalker.webp', kind: 'image' },
    maxHealth: 140, speed: 70, damage: 10, range: 80, enemyStatus: 'wild' },
  ...Object.values(ENDGAME_CAPTURE_SOURCES_V2).flatMap(source => source.admissible && source.captive !== 'cryostalker' ? [{
    id: source.reserveDefinitionId, name: `${source.label} · ${source.origin}`, species: source.species,
    role: source.species === 'human' ? 'Combattant armé générique' : 'Créature endémique', description: source.reason,
    danger: 3 as const, transport: source.species === 'human' ? 'parachute' as const : 'pod' as const,
    cargo: source.species === 'human' ? 1 : 2, price: 0, art: endgameCaptureArtV2(source.captive),
    maxHealth: source.species === 'human' ? 85 : 120, speed: source.species === 'human' ? 58 : 70,
    damage: source.species === 'human' ? 7 : 10, range: source.species === 'human' ? 300 : 80,
    enemyStatus: source.species === 'human' ? 'combatant' as const : 'wild' as const,
  }] : []),
];
export const reserveMarketPreyV1 = (id: unknown) => RESERVE_HUNT_OFFERS_V1.find(prey => prey.id === id);
export const reservePreyV1 = (id: unknown): ReservePreyDefinitionV1 | undefined => reserveMarketPreyV1(id) ?? RESERVE_HUNT_CAPTURE_PREY_V1.find(prey => prey.id === id) ?? reserveCapturedPreyDefinitionV2(id) ?? undefined;
export const reserveEndgamePreyIdV2 = (captive: unknown) => endgameCaptureEligibleSourceV2(captive)?.reserveDefinitionId;
export const reservePreyNaturalWeaponsV2 = (id: unknown) => ['alien', 'flora'].includes(reservePreyV1(id)?.species ?? '');
export const reservePreyContainmentV2 = (id: unknown) => ['synthetic', 'flora'].includes(reservePreyV1(id)?.species ?? '') ? 'intact' : 'vivant';
export function reservePreyLabelV1(definitionId: string, instanceId: string): string {
  const definition = reservePreyV1(definitionId), name = definition?.name ?? definitionId;
  if (instanceId.startsWith('stasis:') || instanceId.startsWith('shipment:')) {
    const shipment = Number(instanceId.split(':')[1]);
    return shipment === 1 ? `${name} · convoi 1` : `${definition?.role ?? name} · C${shipment}-${String(RESERVE_HUNT_OFFERS_V1.findIndex(prey => prey.id === definitionId) + 1).padStart(2, '0')}`;
  }
  if (instanceId.startsWith('native:')) return `${name} · trace ${instanceId.split(':').at(-2)}`;
  if (instanceId.startsWith('capture:endgame:') || instanceId.startsWith('capture:field:'))
    return `${name} · prise ${instanceId.split(':').at(-1)}`;
  return name;
}
export const RESERVE_TRANSPORT_LABELS_V1: Record<ReserveTransportV1, string> = {
  parachute: 'Harnais parachute', pod: 'Capsule freinée', heavy: 'Nacelle lourde',
};
export const RESERVE_STASIS_CAPACITY_V1 = 16;
export const RESERVE_HUNT_MAX_PREY_V1 = 8;
export function reserveNativePreyV1(worldId: string): ReservePreyDefinitionV1 {
  const original = reserveOriginalIdV3(worldId);
  return reservePreyV1(original === 'iskhel' ? 'cryo-slate' : original === 'avar-kesh' ? 'ghost-amber' : 'hound-obsidian')!;
}
