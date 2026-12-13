/** Explicit capture policy for native HuntCanvas and Homeworld profiles.
 * Audit: docs/gameplay/reserve-capture-coverage-v2-20261209.md.
 * A profile is NOT an acquisition: its source adapter must replay/verify one
 * real restraint, one individual, the source objective and physical extraction.
 * Endgame's nine sources remain owned by endgameCaptureSourcesV2.
 * Reserve numbers below are original balancing, not native combat statistics.
 */
import { ECOLOGY_V8_ENEMIES, EARTH_FAUNA_V1, ECOLOGY_V8_PLANETS } from '../ecologyV8';
import { BADLANDS_FAUNA_V1 } from '../badlandsFaunaV1';
import { ecologyV8RuntimeProfile } from '../ecologyEncounterV8';
import { ENEMY_V7_DEFINITIONS } from '../enemyRosterV7';
import { HUNT_CREATURE_ART_V242 } from '../homeworldHuntAssetsV242';
import { LIFE_ENEMIES_V227, SPAWN_CAMPS_V229 } from './openWorldLifeV227';
import { homeworldYouthFrameV74 } from './homeworldYouthMotionV74';
import { RESERVE_CAPTURE_EXTENDED_SOURCES_V2 } from './reserveCaptureExtendedSourcesV2';
import { reserveIslesNativeArtV9 } from './reserveIslesNativeArtV9';
import type { LifeEnemyV227 } from './openWorldLifeV227';
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { HuntRoleV242 } from './homeworldHuntsV242';
import type { EnemyArchetype } from '../types';
import type { ReserveArtV1, ReservePreyDefinitionV1 } from './reserveHuntCatalogueV1';

export const RESERVE_CAPTURE_SOURCES_V2 = ['hunt-ecology-v8', 'hunt-legacy-v7', 'hunt-base',
  'homeworld-life-v229', 'homeworld-hunt-v242', 'isles-fauna-v1', 'isles-people-v1', 'isles-verdant-v1',
  'isles-named-v1', 'war-unit-v6', 'war-fauna-v239', 'legacy-reserve-v66', 'legacy-reserve-generic-v2',
  'amengi-native-v1'] as const;
export type ReserveCaptureSourceV2 = typeof RESERVE_CAPTURE_SOURCES_V2[number];
export type ReserveCaptureBodyKindV2 = 'animal' | 'human' | 'yautja' | 'synthetic' | 'flora' | 'alien';
export type ReserveCaptureEligibilityV2 = 'eligible' | 'requires-combat-proof' | 'excluded' | 'unclassified';
export interface ReserveCapturePhysicalV2 {
  width?: number; height?: number; radius?: number; maxHealth?: number; damage?: number; speed?: number;
  healthScale?: number; damageScale?: number; speedScale?: number; eliteMaxHealth?: number;
  mobility?: 'ground' | 'flying' | 'burrowing' | 'stationary'; animationFps?: number;
  speedUnit?: 'metres-per-second' | 'world-per-second';
  /** Explicit 2D transfer scale; source speed still retains its native units. */
  projectionUnitsPerMetre?: number;
  behavior?: string; attackStyle?: 'melee' | 'ranged'; range?: number; squadSize?: number;
  habitat?: 'sea' | 'bank' | 'shore' | 'anywhere' | 'mountain' | 'livestock' | 'settled' | 'land';
  flies?: boolean; swims?: boolean; waterOnly?: boolean;
  /** A native engine behaviour proxy, never the biological identity of a body. */
  combatArchetype?: EnemyArchetype; runtimeKind?: 'human' | 'beast' | 'yautja';
}
export interface ReserveCaptureNativeModelV2 {
  modelId: string; url: string; runUrl?: string; height?: number; length?: number;
  yaw?: number; tint?: string; kit?: string;
}
export interface ReserveCaptureProfileV2 extends ReservePreyDefinitionV1 {
  reserveDefinitionId: string; source: ReserveCaptureSourceV2; definitionId: string;
  /** Nominal definition provenance; the verified occurrence has its actual source location. */
  origin: string; nativeOrigin: string; bodyKind: ReserveCaptureBodyKindV2;
  eligibility: ReserveCaptureEligibilityV2; eligibilityReason: string;
  captureLabel: string; sourcePhysical: Readonly<ReserveCapturePhysicalV2>; harmless: boolean;
  /** Original 3D source, not a claim that the 2D projection reproduces its mesh. */
  nativeModel?: Readonly<ReserveCaptureNativeModelV2>;
  /** Includes controlled SVG transfers of the native procedural fallback. */
  art: ReserveArtV1;
  nativeVisual: 'distinct-image' | 'distinct-sheet' | 'shared-native-image' | 'shared-native-sheet' | 'shared-native-frame' | 'native-fauna-outline' | 'native-yautja' | 'native-isles-volume' | 'native-isles-model';
  artGap: string | null;
}
const list = (value: string): readonly string[] => Object.freeze(value.trim().split(/\s+/));
/** Closed, reviewed definition IDs. New source rows never opt themselves in by
 * category, label, runtimeKind or a substring of their name. */
export const RESERVE_CAPTURE_AUDITED_ECOLOGY_IDS_V2: readonly string[] = Object.freeze([
  ...list(`oseris-iv--canopy-razorwing oseris-iv--amber-jaw-stalker oseris-iv--vineback-grazer oseris-iv--mist-pouncer oseris-iv--drumcrest-herdling oseris-iv--mirror-chameleon oseris-iv--root-burrower oseris-iv--thunder-macaque oseris-iv--needle-frog oseris-iv--coil-serpent oseris-iv--carnivore-vine oseris-iv--spore-bloom oseris-iv--sentinel-orchid oseris-iv--strangler-fig oseris-iv--dart-pod oseris-iv--walking-mangrove oseris-iv--resin-trap oseris-iv--vey-jungle-marine oseris-iv--owlf-counterhunter oseris-iv--canopy-sniper oseris-iv--frontier-poacher oseris-iv--corporate-juggernaut oseris-iv--jungle-smuggler-drone oseris-iv--jungle-xeno-scout`),
  ...list(`nivalis-k--cryostalker-alpha-spawn nivalis-k--kalisk-juvenile nivalis-k--lv1201-rimewing nivalis-k--razorback-grazer nivalis-k--ice-bore nivalis-k--rime-claw nivalis-k--frost-manta nivalis-k--glacier-ram nivalis-k--pale-burrower nivalis-k--aurora-leech nivalis-k--snow-prowler nivalis-k--brine-crawler nivalis-k--heat-lichen nivalis-k--thermal-pod nivalis-k--crystal-reed nivalis-k--snow-bloom nivalis-k--antifreeze-kelp nivalis-k--ice-salvager nivalis-k--cryo-prospector nivalis-k--refinery-trooper nivalis-k--xenobiologist-field nivalis-k--rime-automaton nivalis-k--frost-xeno nivalis-k--mining-exosuit`),
  ...list(`cinder-12--hell-hound-stalker cinder-12--river-ghost-brute cinder-12--volcanic-ashmaw cinder-12--ember-crawler cinder-12--lava-skimmer cinder-12--basalt-ram cinder-12--magma-tick cinder-12--smoke-wyvern cinder-12--slag-beetle cinder-12--razor-reed cinder-12--grapple-root cinder-12--acid-pitcher cinder-12--cinder-orchid cinder-12--cinder-bulb cinder-12--glass-thorn cinder-12--bad-blood-duelist cinder-12--bad-blood-plasma-gunner cinder-12--bad-blood-netmaster cinder-12--bad-blood-cloaked-stalker cinder-12--bad-blood-trophy-butcher cinder-12--bad-blood-initiate cinder-12--bad-blood-trapper cinder-12--ash-recovery-synth cinder-12--scorch-xeno`),
  ...list(`naraka-delta--delta-hydra-juvenile naraka-delta--bog-stalker naraka-delta--fen-leaper naraka-delta--iron-croc naraka-delta--sludge-eel naraka-delta--blood-mosquito naraka-delta--mire-shell naraka-delta--reed-cat naraka-delta--lantern-toad naraka-delta--hook-beak naraka-delta--mud-crusher-crab naraka-delta--strangler-lotus naraka-delta--gas-bladder naraka-delta--blood-reed naraka-delta--floating-jaw naraka-delta--snap-root naraka-delta--corpse-blossom naraka-delta--mirror-moss naraka-delta--marsh-poacher naraka-delta--delta-surveyor naraka-delta--field-medic-naraka naraka-delta--mud-sniper naraka-delta--swamp-xeno-spitter naraka-delta--drowned-synth`),
  ...list(`serekh-9--sandmaw-juvenile serekh-9--dune-strider serekh-9--glass-scorpion serekh-9--sun-vulture serekh-9--dust-jackal serekh-9--burrow-snake serekh-9--armored-scarab serekh-9--mirage-cat serekh-9--boneback-carrier serekh-9--quill-lizard serekh-9--salt-ram serekh-9--water-thief-cactus serekh-9--razor-tumbleweed serekh-9--hook-aloe serekh-9--sleeping-bulb serekh-9--root-mine serekh-9--dune-raider serekh-9--silica-miner serekh-9--caravan-guard serekh-9--corporate-desert-ranger serekh-9--fossil-archaeologist serekh-9--desert-temple-guardian serekh-9--excavation-drone serekh-9--fossil-parasite`),
  ...list(`pelagos-m--leviathan-spawn pelagos-m--reef-stalker pelagos-m--wavefin pelagos-m--armor-crab pelagos-m--storm-eel pelagos-m--hunter-manta pelagos-m--razor-shark pelagos-m--tide-octopus pelagos-m--shellback pelagos-m--skygull pelagos-m--deep-lantern pelagos-m--foam-crawler pelagos-m--siren-kelp pelagos-m--harpoon-coral pelagos-m--venom-anemone pelagos-m--walking-reef pelagos-m--bladder-vine pelagos-m--glass-sponge pelagos-m--pelagic-diver pelagos-m--rig-security pelagos-m--abyss-harpooner pelagos-m--tide-smuggler pelagos-m--swimmer-xeno pelagos-m--salvage-synth`),
  ...list(`mycora-v--spore-hound mycora-v--mycelial-brute mycora-v--puff-crawler mycora-v--cap-mimic mycora-v--thread-leech mycora-v--rot-grazer mycora-v--glow-moth mycora-v--mold-ape mycora-v--hive-node mycora-v--spore-turret mycora-v--walking-fungus mycora-v--neural-liana mycora-v--acid-puffball mycora-v--corpse-cap mycora-v--web-mold mycora-v--echo-mushroom mycora-v--queen-hypha mycora-v--infected-colonist mycora-v--spore-cultist mycora-v--quarantine-trooper mycora-v--fungal-xeno mycora-v--assimilated-synth mycora-v--hive-avatar mycora-v--sterilization-mech`),
  ...list(`acheron-sigma--ruin-bat acheron-sigma--stone-crawler acheron-sigma--vault-rat acheron-sigma--glyph-serpent acheron-sigma--dust-lion acheron-sigma--bronze-beetle acheron-sigma--relic-mimic acheron-sigma--cable-ivy acheron-sigma--stone-orchid acheron-sigma--archive-mold acheron-sigma--crystal-creeper acheron-sigma--relic-raider acheron-sigma--corporate-archaeologist acheron-sigma--mercenary-guardian acheron-sigma--ruin-zealot acheron-sigma--combat-engineer acheron-sigma--relic-thief-bad-blood acheron-sigma--clan-deserter acheron-sigma--trophy-seeker acheron-sigma--ancient-guardian acheron-sigma--sentinel-drone acheron-sigma--temple-xeno acheron-sigma--war-construct acheron-sigma--nanite-swarm`),
  ...list(`common--interplanetary-scavenger common--spore-tick common--colonial-patrol common--weyland-security-synth common--wandering-xeno-drone common--bad-blood-scout`),
  ...list(`earth--nile-crocodile earth--saltwater-crocodile earth--black-maned-lion earth--jaguar earth--leopard`),
  ...list('badlands--prime-beetle badlands--prime-scorpion badlands--prime-lizard badlands--prime-serpent'),
]);
export const RESERVE_CAPTURE_AUDITED_V7_IDS_V2 = list(`hell-hound-stalker river-ghost-brute kalisk-juvenile cryostalker-alpha lv1201-winged-vermin razorback-grazer amber-mire-lurker bonecrest-ravager canopy-razorwing volcanic-ashmaw carnivore-vine spore-bloom razor-reed grapple-root acid-pitcher sentinel-orchid colonial-marine owlf-commando colonial-sniper frontier-raider corporate-heavy bad-blood-duelist bad-blood-plasma-gunner bad-blood-netmaster bad-blood-cloaked-stalker bad-blood-trophy-butcher xeno-drone xeno-praetorian weyland-synth ancient-guardian`);

export const RESERVE_CAPTURE_AUDITED_LIFE_IDS_V2 = list(`verre-fouisseur-1 verre-fouisseur-2 verre-fouisseur-3 cendre-charognards cendre-brouteur piliers-traqueur-1 piliers-traqueur-2 marais-carapace marais-sangsues orages-planeur rivage-carapace rivage-houle givre-meute thermes-ver ruines-badbloods reserve-echappe camp-glass-desert-0-0 camp-glass-desert-0-1 camp-glass-desert-0-2 camp-glass-desert-0-3 camp-glass-desert-1-0 camp-glass-desert-1-1 camp-glass-desert-1-2 camp-glass-desert-1-3 camp-glass-desert-2-0 camp-glass-desert-2-1 camp-glass-desert-2-2 camp-glass-desert-2-3 nomme-reine-des-sables camp-ash-marches-0-0 camp-ash-marches-0-1 camp-ash-marches-0-2 camp-ash-marches-0-3 camp-ash-marches-1-0 camp-ash-marches-1-1 camp-ash-marches-1-2 camp-ash-marches-1-3 camp-ash-marches-2-0 camp-ash-marches-2-1 camp-ash-marches-2-2 camp-ash-marches-2-3 nomme-seigneur-coulees camp-pillar-jungle-0-0 camp-pillar-jungle-0-1 camp-pillar-jungle-0-2 camp-pillar-jungle-0-3 camp-pillar-jungle-1-0 camp-pillar-jungle-1-1 camp-pillar-jungle-1-2 camp-pillar-jungle-1-3 camp-pillar-jungle-2-0 camp-pillar-jungle-2-1 camp-pillar-jungle-2-2 camp-pillar-jungle-2-3 nomme-dhu-saal camp-luminous-marshes-0-0 camp-luminous-marshes-0-1 camp-luminous-marshes-0-2 camp-luminous-marshes-0-3 camp-luminous-marshes-1-0 camp-luminous-marshes-1-1 camp-luminous-marshes-1-2 camp-luminous-marshes-1-3 camp-luminous-marshes-2-0 camp-luminous-marshes-2-1 camp-luminous-marshes-2-2 camp-luminous-marshes-2-3 nomme-neth-yra camp-storm-chain-0-0 camp-storm-chain-0-1 camp-storm-chain-0-2 camp-storm-chain-0-3 camp-storm-chain-1-0 camp-storm-chain-1-1 camp-storm-chain-1-2 camp-storm-chain-1-3 camp-storm-chain-2-0 camp-storm-chain-2-1 camp-storm-chain-2-2 camp-storm-chain-2-3 nomme-krav-ul camp-leviathan-coast-0-0 camp-leviathan-coast-0-1 camp-leviathan-coast-0-2 camp-leviathan-coast-0-3 camp-leviathan-coast-1-0 camp-leviathan-coast-1-1 camp-leviathan-coast-1-2 camp-leviathan-coast-1-3 camp-leviathan-coast-2-0 camp-leviathan-coast-2-1 camp-leviathan-coast-2-2 camp-leviathan-coast-2-3 nomme-thal-meq camp-cold-crown-0-0 camp-cold-crown-0-1 camp-cold-crown-0-2 camp-cold-crown-0-3 camp-cold-crown-1-0 camp-cold-crown-1-1 camp-cold-crown-1-2 camp-cold-crown-1-3 camp-cold-crown-2-0 camp-cold-crown-2-1 camp-cold-crown-2-2 camp-cold-crown-2-3 nomme-ysk-aru camp-thermal-caves-0-0 camp-thermal-caves-0-1 camp-thermal-caves-0-2 camp-thermal-caves-0-3 camp-thermal-caves-1-0 camp-thermal-caves-1-1 camp-thermal-caves-1-2 camp-thermal-caves-1-3 camp-thermal-caves-2-0 camp-thermal-caves-2-1 camp-thermal-caves-2-2 camp-thermal-caves-2-3 nomme-ghur-eth nomme-oth-kesar camp-forbidden-reserve-0-0 camp-forbidden-reserve-0-1 camp-forbidden-reserve-0-2 camp-forbidden-reserve-0-3 camp-forbidden-reserve-1-0 camp-forbidden-reserve-1-1 camp-forbidden-reserve-1-2 camp-forbidden-reserve-1-3 camp-forbidden-reserve-2-0 camp-forbidden-reserve-2-1 camp-forbidden-reserve-2-2 camp-forbidden-reserve-2-3 nomme-zhar-vos pillard-bad-blood`);
/** Exact authored IDs whose CURRENT traversal renderer selects a native atlas.
 * Kept explicit: no semantic classifier can grant capture permission. */
const LIFE_NATIVE_SHEETS_V2: Readonly<Record<string, string>> = Object.freeze({
  'verre-fouisseur-1': 'serekh-9/burrow-snake',
  'verre-fouisseur-2': 'serekh-9/burrow-snake',
  'cendre-brouteur': 'cinder-12/basalt-ram',
  'piliers-traqueur-1': 'oseris-iv/amber-jaw-stalker',
  'piliers-traqueur-2': 'oseris-iv/amber-jaw-stalker',
  'marais-carapace': 'naraka-delta/mire-shell',
  'orages-planeur': 'cinder-12/smoke-wyvern',
  'rivage-carapace': 'pelagos-m/shellback',
  'givre-meute': 'nivalis-k/snow-prowler',
  'camp-glass-desert-0-2': 'serekh-9/burrow-snake',
  'camp-glass-desert-1-1': 'serekh-9/burrow-snake',
  'camp-ash-marches-0-2': 'cinder-12/basalt-ram',
  'camp-ash-marches-1-1': 'cinder-12/basalt-ram',
  'camp-pillar-jungle-0-0': 'oseris-iv/amber-jaw-stalker',
  'camp-pillar-jungle-0-2': 'oseris-iv/amber-jaw-stalker',
  'camp-pillar-jungle-0-3': 'oseris-iv/amber-jaw-stalker',
  'camp-pillar-jungle-1-1': 'oseris-iv/amber-jaw-stalker',
  'camp-pillar-jungle-1-2': 'oseris-iv/amber-jaw-stalker',
  'camp-pillar-jungle-2-0': 'oseris-iv/amber-jaw-stalker',
  'camp-pillar-jungle-2-1': 'oseris-iv/amber-jaw-stalker',
  'camp-pillar-jungle-2-3': 'oseris-iv/amber-jaw-stalker',
  'camp-luminous-marshes-0-1': 'naraka-delta/mire-shell',
  'camp-luminous-marshes-0-2': 'naraka-delta/mire-shell',
  'camp-luminous-marshes-1-0': 'naraka-delta/mire-shell',
  'camp-luminous-marshes-1-1': 'naraka-delta/mire-shell',
  'camp-luminous-marshes-1-3': 'naraka-delta/mire-shell',
  'camp-luminous-marshes-2-2': 'naraka-delta/mire-shell',
  'camp-storm-chain-0-0': 'cinder-12/smoke-wyvern',
  'camp-storm-chain-0-2': 'cinder-12/smoke-wyvern',
  'camp-storm-chain-0-3': 'cinder-12/smoke-wyvern',
  'camp-storm-chain-1-1': 'cinder-12/smoke-wyvern',
  'camp-storm-chain-1-2': 'cinder-12/smoke-wyvern',
  'camp-storm-chain-2-0': 'cinder-12/smoke-wyvern',
  'camp-storm-chain-2-1': 'cinder-12/smoke-wyvern',
  'camp-storm-chain-2-3': 'cinder-12/smoke-wyvern',
  'camp-leviathan-coast-0-1': 'pelagos-m/shellback',
  'camp-leviathan-coast-1-0': 'pelagos-m/shellback',
  'camp-leviathan-coast-1-3': 'pelagos-m/shellback',
  'camp-leviathan-coast-2-2': 'pelagos-m/shellback',
  'camp-cold-crown-0-0': 'nivalis-k/snow-prowler',
  'camp-cold-crown-0-3': 'nivalis-k/snow-prowler',
  'camp-cold-crown-1-2': 'nivalis-k/snow-prowler',
  'camp-cold-crown-2-0': 'nivalis-k/snow-prowler',
  'camp-cold-crown-2-1': 'nivalis-k/snow-prowler',
  'camp-cold-crown-2-3': 'nivalis-k/snow-prowler',
});
const UNIQUE_LIFE_IDS = new Set(list('nomme-reine-des-sables nomme-seigneur-coulees nomme-dhu-saal nomme-neth-yra nomme-krav-ul nomme-thal-meq nomme-ysk-aru nomme-ghur-eth nomme-oth-kesar nomme-zhar-vos'));
/** Audited native data snapshots avoid a dependency cycle with either capture engine. */
const HUNT_QUARRY = {
  'ash-marches': { guard: 'Traqueur des scories', boss: 'Brise-Basalte', giant: 'Dos-de-Fournaise', worldBoss: 'L’Ancien des Coulées', material: 'plaques de basalte vivant' },
  'glass-desert': { guard: 'Fouisseur des éclats', boss: 'Mâchoire de Verre', giant: 'Briseur de Dunes', worldBoss: 'L’Ancien sous les Miroirs', material: 'écailles vitrifiées' },
  'pillar-jungle': { guard: 'Traqueur des racines', boss: 'Griffe des Piliers', giant: 'Porte-Canopée', worldBoss: 'Le Patriarche des Racines', material: 'tendons de traqueur' },
  'luminous-marshes': { guard: 'Carapace des eaux sombres', boss: 'Veilleuse des Vasques', giant: 'Porte-Racines', worldBoss: 'La Matriarche des Eaux Noires', material: 'plaques bioluminescentes' },
  'storm-chain': { guard: 'Chasseur des corniches', boss: 'Serre des Trois Vents', giant: 'Aile-de-Basalte', worldBoss: 'L’Ancien des Orages', material: 'crêtes conductrices' },
  'leviathan-coast': { guard: 'Chasseur des récifs', boss: 'Brise-Marée', giant: 'Dos des Profondeurs', worldBoss: 'Le Grand Veilleur du Ressac', material: 'carapaces du rivage' },
  'thermal-caves': { guard: 'Rampant des fumerolles', boss: 'Gueule des Forges Basses', giant: 'Porte-Cheminées', worldBoss: 'Le Cœur de la Roche Chaude', material: 'plaques thermorésistantes' },
  'cold-crown': { guard: 'Pisteur du givre noir', boss: 'Croc du Dernier Givre', giant: 'Échine des Hautes Neiges', worldBoss: 'Le Patriarche du Glacier', material: 'fourrures isolantes' },
  'first-city-ruins': { guard: 'Traqueur des jardins de pierre', boss: 'Serpent des Soubassements', giant: 'Colosse des Colonnes', worldBoss: 'La Sentinelle des Premières Chasses', material: 'crêtes minéralisées' },
  'forbidden-reserve': { guard: 'Prédateur du vallon isolé', boss: 'Griffe du Confinement', giant: 'Briseur de l’Arche', worldBoss: 'L’Apex de la Roche-Voilée', material: 'plaques de prédateur confiné' },
} as const;
const HUNT_STATS = {
  guard: { hp: 82, eliteHp: 190, radius: 25, speed: 99, damage: 9, notice: 520, leash: 1100, windup: 48, recovery: 62 },
  boss: { hp: 380, eliteHp: 620, radius: 54, speed: 90, damage: 18, notice: 650, leash: 1200, windup: 66, recovery: 104 },
  giant: { hp: 1000, eliteHp: 1000, radius: 105, speed: 77, damage: 27, notice: 1050, leash: 1900, windup: 96, recovery: 125 },
  'world-boss': { hp: 1700, eliteHp: 1700, radius: 150, speed: 81, damage: 34, notice: 1400, leash: 2500, windup: 112, recovery: 138 },
} as const;

const REGION_NAMES: Readonly<Record<HomeworldRegionIdV68, string>> = Object.freeze({
  'ash-marches': 'Marches de Cendre', 'glass-desert': 'Désert de Verre', 'pillar-jungle': 'Jungle des Piliers',
  'luminous-marshes': 'Marais Luminescents', 'storm-chain': 'Chaîne des Orages', 'leviathan-coast': 'Côte des Léviathans',
  'thermal-caves': 'Grottes Thermiques', 'cold-crown': 'Couronne Froide', 'first-city-ruins': 'Ruines de la Première Cité',
  'forbidden-reserve': 'Réserve Interdite',
});
const PLANET_NAMES = Object.fromEntries(ECOLOGY_V8_PLANETS.map(planet => [planet.id, planet.name]));
const MISSION_ORIGINS: Readonly<Record<string, string>> = Object.freeze(Object.fromEntries(
  ECOLOGY_V8_PLANETS.map(planet => [planet.missionId, planet.name])));
export const RESERVE_CAPTURE_SOURCE_LOCATIONS_V2: Readonly<Record<string, string>> = Object.freeze({
  ...PLANET_NAMES, earth: 'Terre', 'badlands-prime-coast': 'Yautja Prime · Côte de Badlands',
  ...Object.fromEntries(Object.entries(REGION_NAMES).map(([region, name]) => ['homeworld-' + region, 'Yautja Prime · ' + name])),
  'boarding-rodeur-epine': 'Abordage · Rôdeur Épine', 'boarding-barge-ecorcheuse': 'Abordage · Barge Écorcheuse',
  'boarding-fregate-braise': 'Abordage · Frégate Braise', 'boarding-escorte-coloniale': 'Abordage · Escorte coloniale',
  'boarding-transport-synth': 'Abordage · Transport synthétique', 'boarding-brouilleur-renegat': 'Abordage · Brouilleur renégat',
  'isles-archipelago': 'Terre · The Isles', 'isles-verdant': 'Terre · The Isles · Verdant',
  'war-clans-frontier': 'Frontière des clans · nouvelle rencontre',
  'legacy-vharuun': 'Vharuun', 'legacy-avar-kesh': 'Avar’Kesh',
  'legacy-khar-duun': 'Khar-Duun', 'legacy-iskhel': 'Iskhel',
  'legacy-reserve-approach': 'Réserves de chasse · nouvelle approche',
  'amengi-strata-coast': 'Yautja Prime · Littoral des Strates',
  'amengi-reliquary-memory': 'Mémoire du reliquaire · reconstitution originale',
});
export function reserveCaptureOriginV2(sourceLocationId: unknown): string | null {
  return typeof sourceLocationId === 'string' && Object.hasOwn(RESERVE_CAPTURE_SOURCE_LOCATIONS_V2, sourceLocationId)
    ? RESERVE_CAPTURE_SOURCE_LOCATIONS_V2[sourceLocationId] : null;
}

const SYNTHETIC_V8 = new Set(list(`oseris-iv--jungle-smuggler-drone nivalis-k--rime-automaton
  nivalis-k--mining-exosuit cinder-12--ash-recovery-synth naraka-delta--drowned-synth
  serekh-9--desert-temple-guardian serekh-9--excavation-drone pelagos-m--salvage-synth
  mycora-v--assimilated-synth mycora-v--sterilization-mech acheron-sigma--ancient-guardian
  acheron-sigma--sentinel-drone acheron-sigma--war-construct acheron-sigma--nanite-swarm common--weyland-security-synth`));
const ORGANIC_OTHER_V8 = new Set(list(`oseris-iv--jungle-xeno-scout nivalis-k--frost-xeno cinder-12--scorch-xeno
  naraka-delta--swamp-xeno-spitter serekh-9--fossil-parasite pelagos-m--swimmer-xeno mycora-v--fungal-xeno
  acheron-sigma--temple-xeno common--wandering-xeno-drone`));
/** These source descriptions establish an occupation or indirect support, but
 * do not establish an armed, hostile individual. A real witnessed attack may
 * establish that fact in an adapter which actually records it. */
const NEEDS_COMBAT_PROOF_V8 = new Set(list(`naraka-delta--delta-surveyor naraka-delta--field-medic-naraka
  serekh-9--corporate-desert-ranger mycora-v--infected-colonist acheron-sigma--relic-raider
  acheron-sigma--corporate-archaeologist`));
const ecologyReviewed = new Set(RESERVE_CAPTURE_AUDITED_ECOLOGY_IDS_V2);
const v7Reviewed = new Set(RESERVE_CAPTURE_AUDITED_V7_IDS_V2);
const lifeReviewed = new Set(RESERVE_CAPTURE_AUDITED_LIFE_IDS_V2);
const sheet = (src: string): ReserveArtV1 => ({ src, kind: 'sheet', columns: 6, rows: 1, frame: 0 });
const nativeYautja = homeworldYouthFrameV74({ seconds: 0, moving: false, lastDirection: 'e' });
const nativeYautjaArt: ReserveArtV1 = Object.freeze({ src: nativeYautja.source.src, kind: 'image', nativeFrame: Object.freeze({
  sourceWidth: nativeYautja.source.sourceWidth, sourceHeight: nativeYautja.source.sourceHeight,
  rect: Object.freeze([nativeYautja.frame.rect[0], nativeYautja.frame.rect[1], nativeYautja.frame.rect[2], nativeYautja.frame.rect[3]] as const),
}) });

/** Transfers the exact fallback primitives of drawFauna/drawHunter in
 * homeworldTraversalRendererV231. This is native procedural art, not a new
 * species illustration or an artistically validated individual portrait. */
export function reserveNativeArtV2(kind: 'fauna' | 'yautja'): ReserveArtV1 {
  const radius = kind === 'fauna' ? 26 : 16;
  const shape = kind === 'fauna'
    ? '<ellipse cx="0" cy="-9" rx="19" ry="11" fill="none" stroke="#e18a65" stroke-width="2"/>'
    : '<circle cx="0" cy="-14" r="12" fill="none" stroke="#ded6b5" stroke-width="2"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -32 64 48">'
    + '<ellipse cx="' + radius * .12 + '" cy="' + radius * .08 + '" rx="' + radius + '" ry="' + radius * .36
    + '" fill="#0b100e" fill-opacity="0.3333333333"/>' + shape + '</svg>';
  return Object.freeze({ src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), kind: 'image' });
}

/** Original Reserve balancing by threat. Native values remain separately
 * available in sourcePhysical and must never be treated as capture evidence. */
const BALANCE = {
  1: { maxHealth: 60, speed: 55, damage: 4, range: 60 },
  2: { maxHealth: 90, speed: 65, damage: 7, range: 75 },
  3: { maxHealth: 125, speed: 75, damage: 10, range: 90 },
  4: { maxHealth: 175, speed: 65, damage: 14, range: 100 },
  5: { maxHealth: 220, speed: 60, damage: 17, range: 115 },
} as const;
function makeProfile(source: ReserveCaptureSourceV2, definitionId: string, name: string, role: string,
  description: string, origin: string, bodyKind: ReserveCaptureBodyKindV2, danger: 1 | 2 | 3 | 4 | 5,
  art: ReserveArtV1, nativeVisual: ReserveCaptureProfileV2['nativeVisual'], sourcePhysical: ReserveCapturePhysicalV2,
  eligibility: ReserveCaptureEligibilityV2 = 'eligible', reason = '',
  transportOverride?: ReservePreyDefinitionV1['transport']): ReserveCaptureProfileV2 {
  const reserveDefinitionId = 'source-' + source + '-' + definitionId.toLowerCase();
  const harmless = (bodyKind === 'animal' || bodyKind === 'alien') && sourcePhysical.damage === 0;
  const ranged = bodyKind === 'human' || bodyKind === 'yautja' || bodyKind === 'synthetic'
    || bodyKind === 'alien' && sourcePhysical.attackStyle === 'ranged';
  const transport = transportOverride ?? (bodyKind === 'human' ? 'parachute' : danger >= 4 ? 'heavy' : 'pod');
  const artGap = nativeVisual === 'native-fauna-outline'
    ? 'Forme elliptique du renderer source ; cette espèce ne possède pas de portrait individuel natif.'
    : nativeVisual === 'native-yautja'
      ? 'Repère procédural de secours du renderer source ; le corps V74 complet demande son cadrage natif.'
      : nativeVisual === 'native-isles-volume'
        ? 'Projection des volumes procéduraux natifs de The Isles ; la silhouette du modèle GLB spécifique n’est pas reproduite ni validée artistiquement.'
        : nativeVisual === 'native-isles-model'
          ? 'Deux vues fixes du modèle natif ; cycles de déplacement, attaque, impact, contention, stase et mort encore à produire. Revue artistique humaine en attente.' : null;
  const frozenArt = Object.freeze({ ...art, ...(art.nativeFrame ? { nativeFrame: Object.freeze({ ...art.nativeFrame,
    rect: Object.freeze([...art.nativeFrame.rect]) as readonly [number, number, number, number] }) } : {}) });
  return Object.freeze({ id: reserveDefinitionId, reserveDefinitionId, source, definitionId, name, role, description,
    origin, nativeOrigin: origin, bodyKind, eligibility, eligibilityReason: reason || (eligibility === 'eligible'
      ? 'Profil examiné ; seule une occurrence admissible réellement neutralisée et extraite fournit une prise.'
      : 'Profil non classifié : aucune capture autorisée.'),
    species: bodyKind === 'animal' ? 'alien' : bodyKind, danger, transport,
    cargo: transport === 'heavy' ? 3 : transport === 'pod' ? 2 : 1, price: 0,
    ...BALANCE[danger], damage: harmless ? 0 : BALANCE[danger].damage,
    speed: sourcePhysical.mobility === 'stationary' ? 0 : BALANCE[danger].speed,
    range: ranged ? 280 + danger * 25 : BALANCE[danger].range,
    enemyStatus: bodyKind === 'yautja' ? 'hostile-yautja' : bodyKind === 'animal' || bodyKind === 'flora' ? 'wild' : 'combatant',
    art: frozenArt, nativeVisual, artGap, harmless, sourcePhysical: Object.freeze({ ...sourcePhysical }),
    captureLabel: bodyKind === 'synthetic' || bodyKind === 'flora' ? 'Neutraliser et embarquer intact' : 'Capturer et embarquer vivant',
  });
}

const ecologyProfiles = [...ECOLOGY_V8_ENEMIES, ...EARTH_FAUNA_V1, ...BADLANDS_FAUNA_V1].map(definition => {
  const runtime = ecologyV8RuntimeProfile(definition);
  const bodyKind: ReserveCaptureBodyKindV2 = SYNTHETIC_V8.has(definition.id) ? 'synthetic'
    : definition.id === 'mycora-v--hive-avatar' || definition.category === 'flora' ? 'flora'
      : definition.category === 'humanoid' ? 'human' : definition.category === 'bad-blood' ? 'yautja' : 'animal';
  const knownOther = definition.category !== 'other' || SYNTHETIC_V8.has(definition.id)
    || ORGANIC_OTHER_V8.has(definition.id) || definition.id === 'mycora-v--hive-avatar';
  const eligibility: ReserveCaptureEligibilityV2 = !ecologyReviewed.has(definition.id) || !knownOther ? 'unclassified'
    : NEEDS_COMBAT_PROOF_V8.has(definition.id) ? 'requires-combat-proof' : 'eligible';
  const origin = definition.distribution === 'earth' ? 'Terre'
    : definition.distribution === 'badlands' ? 'Yautja Prime · Côte de Badlands'
      : definition.homePlanetId ? PLANET_NAMES[definition.homePlanetId] : 'Mondes de chasse · espèce itinérante';
  return makeProfile('hunt-ecology-v8', definition.id, definition.name, definition.role, definition.behavior,
    origin, bodyKind, definition.threat, definition.singleSpriteV1
      ? { src: definition.sheetPath, kind: 'image', nativeFacing: definition.singleSpriteV1.facing }
      : { ...sheet(definition.sheetPath), frameWidth: 256, frameHeight: 192, animationFps: runtime.animationFps },
    definition.singleSpriteV1 ? 'distinct-image' : 'distinct-sheet', runtime, eligibility,
    eligibility === 'requires-combat-proof' ? 'Le dossier ne prouve pas un individu armé ; une hostilité effectivement enregistrée est requise.' : '');
});
const legacyProfiles = ENEMY_V7_DEFINITIONS.map(definition => {
  const bodyKind: ReserveCaptureBodyKindV2 = definition.id === 'weyland-synth' || definition.id === 'ancient-guardian' ? 'synthetic'
    : definition.category === 'flora' ? 'flora' : definition.category === 'humanoid' ? 'human'
      : definition.category === 'bad-blood' ? 'yautja' : 'animal';
  return makeProfile('hunt-legacy-v7', definition.id, definition.name, definition.role, definition.behavior,
    MISSION_ORIGINS[definition.missionId], bodyKind, definition.threat,
    { ...sheet(definition.sheetPath), frameWidth: 256, frameHeight: 192, animationFps: definition.animationFps }, 'distinct-sheet',
    { width: definition.width, height: definition.height, animationFps: definition.animationFps },
    v7Reviewed.has(definition.id) ? 'eligible' : 'unclassified');
});

const BASE_DEFINITIONS = [
  ['rifle-soldier', 'Soldat au fusil', 'human', 2, 'rifle-soldier'],
  ['scout', 'Éclaireur armé', 'human', 1, 'scout'],
  ['heavy', 'Soldat lourd', 'human', 3, 'heavy'],
  ['cryostalker-runner', 'Cryostalker coureur', 'animal', 2, 'cryostalker-runner'],
  ['cryostalker-brute', 'Cryostalker massif', 'animal', 3, 'cryostalker-brute'],
  ['razor-hound', 'Razor-Hound', 'animal', 2, 'cryostalker-runner'],
  ['bad-blood-initiate', 'Initié Bad Blood hostile', 'yautja', 3, 'bad-blood-initiate'],
] as const;
const baseProfiles = BASE_DEFINITIONS.map(([id, name, bodyKind, danger, spriteId]) =>
  makeProfile('hunt-base', id, name, 'Adversaire du roster historique', 'Profil de combat historique ; mission et rôle vérifiés pour chaque individu.',
    'Campagnes de chasse · source de l’occurrence', bodyKind, danger, { src: '/game/sprites/v4/' + spriteId + '.png', kind: 'image' },
    id === 'razor-hound' ? 'shared-native-image' : 'distinct-image',
    { width: bodyKind === 'animal' ? 104 : bodyKind === 'yautja' ? 74 : 66, height: bodyKind === 'animal' ? 84 : bodyKind === 'yautja' ? 112 : 94 }));

function lifeProfile(definition: LifeEnemyV227): ReserveCaptureProfileV2 {
  const yautja = definition.id === 'ruines-badbloods' || definition.id === 'pillard-bad-blood';
  const unique = UNIQUE_LIFE_IDS.has(definition.id);
  // The surge is an environmental attack, not a nettable whole animal. Its
  // authored identity, rather than a health heuristic, closes that profile.
  const hazard = definition.id === 'rivage-houle' || definition.behavior === 'surge';
  const nativeSheet = LIFE_NATIVE_SHEETS_V2[definition.id];
  const danger = definition.tier === 'nommé' ? 5 : definition.tier === 'élite' ? 4
    : definition.hp >= 200 ? 3 : definition.hp >= 80 ? 2 : 1;
  return makeProfile('homeworld-life-v229', definition.id, definition.label, yautja ? 'Adversaire Bad Blood' : definition.behavior,
    definition.warning, 'Yautja Prime · ' + REGION_NAMES[definition.region], yautja ? 'yautja' : 'animal', danger,
    nativeSheet ? sheet('/game/sprites/v8/ecology/' + nativeSheet + '-sheet.png') : yautja ? nativeYautjaArt : reserveNativeArtV2('fauna'),
    nativeSheet ? 'shared-native-sheet' : yautja ? 'shared-native-frame' : 'native-fauna-outline',
    { maxHealth: definition.hp, damage: definition.damage, speed: definition.speed,
      mobility: definition.behavior === 'dive' ? 'flying' : definition.behavior === 'burrow' ? 'burrowing' : definition.behavior === 'surge' ? 'stationary' : 'ground' },
    !lifeReviewed.has(definition.id) ? 'unclassified' : unique || hazard ? 'excluded' : 'eligible',
    unique ? 'Individu explicitement nommé et unique au registre des trophées.'
      : hazard ? 'La houle est un événement de terrain, sans corps entier neutralisable.' : '');
}
const lifeProfiles = [...LIFE_ENEMIES_V227, ...SPAWN_CAMPS_V229].map(lifeProfile);
lifeProfiles.push(lifeProfile({ id: 'pillard-bad-blood', region: 'first-city-ruins', label: 'Pillard Bad Blood',
  behavior: 'pack', count: 1, hp: 110, damage: 12, speed: 200, aggro: 9999, warning: 'Pillard hostile réellement apparu dans la traversée.',
  at: { f: 0, side: 0 }, tell: 0, capturable: false }));

const HUNT_ROLES: readonly HuntRoleV242[] = ['guard', 'boss', 'giant', 'world-boss'];
/** These thirty identities were selectable before their native lifetime
 * contracts were enforced. Only historical readers may retain those issued
 * configurations/receipts; this list never authorizes a fresh occurrence. */
const historicalNamedHuntsV242 = new Set([
  'ash-marches', 'glass-desert', 'pillar-jungle', 'luminous-marshes', 'storm-chain',
  'leviathan-coast', 'thermal-caves', 'cold-crown', 'first-city-ruins', 'forbidden-reserve',
].flatMap(region => ['boss', 'giant', 'world-boss'].map(role => region + '-' + role)));
export function reserveCaptureHistoricalNamedV242(source: unknown, definitionId: unknown): boolean {
  return source === 'homeworld-hunt-v242' && typeof definitionId === 'string' && historicalNamedHuntsV242.has(definitionId);
}
const huntProfiles = (Object.keys(HUNT_QUARRY) as HomeworldRegionIdV68[]).flatMap(region => HUNT_ROLES.map(role => {
  const source = HUNT_CREATURE_ART_V242[region][role], stats = HUNT_STATS[role];
  const bodyKind: ReserveCaptureBodyKindV2 = region === 'first-city-ruins' && (role === 'giant' || role === 'world-boss') ? 'synthetic'
    : region === 'pillar-jungle' && (role === 'giant' || role === 'world-boss') ? 'flora' : 'animal';
  const quarry = HUNT_QUARRY[region], name = role === 'world-boss' ? quarry.worldBoss : quarry[role];
  return makeProfile('homeworld-hunt-v242', region + '-' + role, name, role,
    'Corps du moteur de chasse régional ; tout contrat exigeant sa mort ferme cette occurrence.',
    'Yautja Prime · ' + REGION_NAMES[region], bodyKind, role === 'guard' ? 2 : role === 'boss' ? 3 : role === 'giant' ? 4 : 5,
    sheet(source.src), 'shared-native-sheet', { radius: stats.radius, maxHealth: stats.hp, eliteMaxHealth: stats.eliteHp,
      damage: stats.damage, speed: stats.speed, width: stats.radius * 2, height: stats.radius * 2 },
    role === 'guard' ? 'eligible' : 'excluded', role === 'guard' ? ''
      : `${name} est une identité nommée à trophée unique. Sa mort ou sa neutralisation clôt un contrat régional ; aucun nouveau départ de capture n’est autorisé.`);
}));

/** Orthographic transfer of buildPrey/buildHuman in islesSceneV1, expressed in
 * centimetres. These are the renderer's native fallback boxes, not invented
 * species art and not a rendering of the optional GLB. The expedition adapter
 * uses the explicitly declared 60 world units per metre for size and speed. */
export function reserveNativeIslesArtV2(kind: 'animal' | 'human', vest = '#5a3a34', armed = true): ReserveArtV1 {
  const coat = /^#[a-fA-F0-9]{6}$/.test(vest) ? vest : '#5a3a34';
  const human = '<rect x="-22" y="-80" width="20" height="80" fill="#4d5640"/>'
    + '<rect x="2" y="-80" width="20" height="80" fill="#4d5640"/>'
    + '<rect x="-25" y="-143" width="50" height="62" fill="' + coat + '"/>'
    + '<rect x="-13" y="-171" width="26" height="26" fill="#c79a74"/>'
    + (armed ? '<rect x="16" y="-119" width="8" height="8" fill="#22221f"/>' : '');
  const animal = '<rect x="-65" y="-85" width="130" height="60" fill="#5a4334"/>'
    + '<rect x="60" y="-81" width="50" height="42" fill="#5a4334"/>'
    + '<rect x="104" y="-51" width="8" height="6" fill="#e8dfc8"/>';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'
    + (kind === 'human' ? '-25 -171 50 171' : '-65 -85 177 85') + '">'
    + (kind === 'human' ? human : animal) + '</svg>';
  return Object.freeze({ src: 'data:image/svg+xml,' + encodeURIComponent(svg), kind: 'image' });
}
const extendedProfiles = RESERVE_CAPTURE_EXTENDED_SOURCES_V2.map(definition => {
  const fallback = definition.nativeArt ?? reserveNativeIslesArtV2(definition.bodyKind === 'human' ? 'human' : 'animal',
    definition.nativeVest, definition.bodyKind !== 'human' || definition.sourcePhysical.damage !== 0);
  const nativeArt = !definition.nativeArt && definition.bodyKind === 'animal'
    ? reserveIslesNativeArtV9(definition, fallback) : null;
  const art = nativeArt ?? fallback;
  const profile = makeProfile(definition.source, definition.definitionId, definition.name, definition.role,
    definition.description, definition.nativeOrigin, definition.bodyKind, definition.danger, art,
    nativeArt ? 'native-isles-model' : definition.nativeVisual,
    definition.sourcePhysical, definition.eligibility, definition.reason, definition.reserveTransport);
  return definition.nativeModel ? Object.freeze({ ...profile, nativeModel: Object.freeze({ ...definition.nativeModel }) }) : profile;
});

export const RESERVE_CAPTURE_PROFILES_V2: readonly ReserveCaptureProfileV2[] = Object.freeze([
  ...ecologyProfiles, ...legacyProfiles, ...baseProfiles, ...lifeProfiles, ...huntProfiles, ...extendedProfiles,
]);
const bySource = new Map(RESERVE_CAPTURE_PROFILES_V2.map(profile => [profile.source + '/' + profile.definitionId, profile]));
const byReserveId = new Map(RESERVE_CAPTURE_PROFILES_V2.map(profile => [profile.reserveDefinitionId, profile]));
export function reserveCaptureDefinitionV2(source: unknown, definitionId: unknown): ReserveCaptureProfileV2 | null {
  return typeof source === 'string' && typeof definitionId === 'string' ? bySource.get(source + '/' + definitionId) ?? null : null;
}
export function reserveCapturedPreyDefinitionV2(reserveDefinitionId: unknown): ReserveCaptureProfileV2 | null {
  return typeof reserveDefinitionId === 'string' ? byReserveId.get(reserveDefinitionId) ?? null : null;
}

/** All exclusions are required, not optional booleans. This is policy only:
 * callers still have to prove actual restraint, extraction and source replay.
 * Never accept a raw menu or imported flag as an engine witness. */
export interface ReserveCaptureOccurrenceV2 {
  source: ReserveCaptureSourceV2; definitionId: string; runtimeId: string; runId: string; generation: number;
  sourceLocationId: string; origin: string; authoredRole: 'hostile' | 'wild';
  repeatable: boolean; unique: boolean; questBlocking: boolean; mandatoryDeath: boolean;
  rescueSubject: boolean; noncombatant: boolean; allied: boolean; simulated: boolean;
  combatEvidence: 'authored-armed' | 'witnessed-hostility' | 'not-required';
  /** Required when a source cannot establish combatant status from its authored record. */
  hostilityWitness?: { actorId: string; target: 'player'; tick: number };
}
export interface ReserveCapturePolicyResultV2 { admissible: boolean; reason: string; profile: ReserveCaptureProfileV2 | null }
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
const identity = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 180 && !/[\u0000-\u001f]/.test(value);
export function evaluateReserveCaptureOccurrenceV2(value: unknown): ReserveCapturePolicyResultV2 {
  const refuse = (reason: string, profile: ReserveCaptureProfileV2 | null = null) => ({ admissible: false, reason, profile });
  if (!record(value)) return refuse('Aucune occurrence source vérifiable.');
  const profile = reserveCaptureDefinitionV2(value.source, value.definitionId);
  if (!profile) return refuse('Profil source inconnu.');
  if (profile.eligibility === 'unclassified' || profile.eligibility === 'excluded') return refuse(profile.eligibilityReason, profile);
  if (!identity(value.runtimeId) || !identity(value.runId) || !Number.isSafeInteger(value.generation)
    || (value.generation as number) < 0 || (value.generation as number) > 1_000_000) return refuse('Identité individuelle ou génération de source invalide.', profile);
  if (value.repeatable !== true || !['hostile', 'wild'].includes(String(value.authoredRole))) return refuse('Cette occurrence répétable n’est pas déclarée comme adversaire ou faune.', profile);
  for (const key of ['unique', 'questBlocking', 'mandatoryDeath', 'rescueSubject', 'noncombatant', 'allied', 'simulated'] as const) {
    if (value[key] !== false) return refuse('Occurrence protégée ou rôle inconnu : ' + key + '.', profile);
  }
  const origin = reserveCaptureOriginV2(value.sourceLocationId);
  if (!origin || value.origin !== origin) return refuse('L’origine ne correspond pas au lieu canonique de la rencontre.', profile);
  if ((profile.source === 'homeworld-life-v229' && profile.definitionId !== 'pillard-bad-blood' || profile.source === 'homeworld-hunt-v242')
    && origin !== profile.nativeOrigin) return refuse('Cette créature appartient à une autre région du monde natal.', profile);
  if (profile.source === 'amengi-native-v1' && origin !== profile.nativeOrigin) return refuse('Cette rencontre Amengi doit conserver son lieu et son époque natifs.', profile);
  if (!['authored-armed', 'witnessed-hostility', 'not-required'].includes(String(value.combatEvidence))) return refuse('Statut combattant non vérifié.', profile);
  if ((profile.bodyKind === 'human' || profile.bodyKind === 'yautja' || profile.bodyKind === 'alien')
    && value.combatEvidence === 'not-required') return refuse('Un statut combattant est requis pour cet individu.', profile);
  if (profile.eligibility === 'requires-combat-proof' && value.combatEvidence !== 'witnessed-hostility') return refuse(profile.eligibilityReason, profile);
  if (value.combatEvidence === 'witnessed-hostility') {
    const witness = value.hostilityWitness;
    if (!record(witness) || witness.actorId !== value.runtimeId || witness.target !== 'player'
      || !Number.isSafeInteger(witness.tick) || (witness.tick as number) < 0) return refuse('Aucune hostilité constatée pour cet individu précis.', profile);
  }
  return { admissible: true, reason: 'Occurrence admissible ; la neutralisation et le retour doivent encore être prouvés par le moteur source.', profile };
}
