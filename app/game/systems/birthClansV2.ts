import type { HunterAppearance, HunterBodyMorphId, HunterBodyBuildIdV180, HunterMorphologyProfileIdV185 } from '../types';
import type { OriginIdV151 } from './originsV151';

/** Original upbringing settlements of this campaign. A home (foyer) is a place of
 * upbringing, not a clan: its name never doubles a clan of the Bible or a foreign clan. A sourced appearance is not
 * proof of a canon birthplace, caste, inherited crime, biological sex or age. */
export const BIRTH_CLAN_IDS_V2 = ['canopy', 'arid', 'basalt', 'crags', 'cavern', 'marsh'] as const;
export type BirthClanIdV2 = typeof BIRTH_CLAN_IDS_V2[number];
export interface BirthClanV2 {
  id: BirthClanIdV2; name: string; place: string; atmosphere: string; lineage: string;
  imageSrc: string; palette: readonly [string, string, string];
  heights: readonly number[]; featureX: number; gateX: number; timed: boolean;
  preparation: string; prepared: string; barrier: string; cycle: readonly [string, string, string, string];
  objects: readonly [string, string, string]; gestures: readonly [string, string, string];
}
const clan = (entry: Omit<BirthClanV2, 'imageSrc'>): BirthClanV2 => ({ ...entry, imageSrc: `/game/childhood/v2/clan-${entry.id}.webp` });
export const BIRTH_CLANS_V2: readonly BirthClanV2[] = [
  clan({ id: 'canopy', name: 'Veilleurs de la Canopée', place: 'Les passerelles de la grande racine', lineage: 'Foyer des hautes ramures',
    atmosphere: 'L’exercice relie deux plates-formes au-dessus d’un sous-bois. Le cordage reste à fixer avant le passage.',
    palette: ['#142c26', '#658166', '#d2bd86'], heights: [430, 424, 416, 402, 390, 384, 399, 408, 408], featureX: 2, gateX: 3, timed: false,
    preparation: 'Fixer la corde au tronc', prepared: 'Le cordage est tendu entre les deux appuis.', barrier: 'La traversée attend une corde fixée au tronc marqué.',
    cycle: ['Branches immobiles', 'Feuillage soulevé', 'Feuillage soulevé', 'Branches immobiles'],
    objects: ['Attache de racine', 'Plate-forme opposée', 'Refuge de la ramure'], gestures: ['Éprouver le bois porteur', 'Répartir le poids sur la passerelle', 'Retrouver le guide au refuge'] }),
  clan({ id: 'arid', name: 'Gardiens des Falaises', place: 'La combe des voiles de sable', lineage: 'Foyer des falaises sèches',
    atmosphere: 'Les tentures coupent le sable à l’entrée de la combe. Il faut relever leur cadre et lire l’accalmie avant de franchir le couloir.',
    palette: ['#5b3427', '#b77648', '#ead3a1'], heights: [432, 425, 420, 416, 410, 410, 421, 428, 428], featureX: 3, gateX: 3, timed: true,
    preparation: 'Déployer le voile de protection', prepared: 'Le voile protège le départ ; attends une accalmie pour franchir la combe.', barrier: 'Le voile n’est pas encore fixé à l’entrée du passage.',
    cycle: ['Accalmie visible', 'Accalmie visible', 'Sable dans le passage', 'Sable dans le passage'],
    objects: ['Empreinte abritée', 'Borne ensablée', 'Halte sous la falaise'], gestures: ['Dégager une trace sans l’effacer', 'Rendre visible la borne de retour', 'Rapporter le signal depuis la halte'] }),
  clan({ id: 'basalt', name: 'Garde de Basalte', place: 'Les terrasses de la forge froide', lineage: 'Foyer des grandes terrasses',
    atmosphere: 'Une conduite de l’atelier traverse le parcours surveillé. Fermer la vanne coupe la vapeur avant de déplacer le chargement d’exercice.',
    palette: ['#252a30', '#70574c', '#ffc376'], heights: [438, 438, 422, 422, 404, 404, 386, 386, 386], featureX: 1, gateX: 3, timed: false,
    preparation: 'Fermer la conduite de vapeur', prepared: 'La conduite est fermée ; les terrasses sont praticables.', barrier: 'La vapeur bloque les terrasses : ferme la vanne près du premier appui.',
    cycle: ['Vapeur contenue', 'Vapeur contenue', 'Vapeur contenue', 'Vapeur contenue'],
    objects: ['Chariot d’exercice', 'Contrepoids de pierre', 'Atelier du retour'], gestures: ['Répartir la charge sur le chariot', 'Équilibrer le contrepoids', 'Rendre le matériel à l’atelier'] }),
  clan({ id: 'crags', name: 'Guetteurs du Col', place: 'Le col des pierres suspendues', lineage: 'Foyer des crêtes',
    atmosphere: 'Le pont du col remue au vent. L’ancrage de sécurité doit être attaché, puis le passage attend que les fanions retombent.',
    palette: ['#263340', '#748b94', '#d1d6b7'], heights: [434, 416, 398, 384, 388, 376, 393, 412, 412], featureX: 3, gateX: 3, timed: true,
    preparation: 'Attacher la longe au pont', prepared: 'La longe est attachée. Les fanions indiquent quand le vent retombe.', barrier: 'La longe est encore libre au départ du pont.',
    cycle: ['Fanions retombés', 'Fanions retombés', 'Rafale au col', 'Rafale au col'],
    objects: ['Balise basse', 'Cairn de l’autre versant', 'Abri du col'], gestures: ['Reconnaître le signal du versant', 'Redresser le cairn déplacé', 'Confirmer le retour sous l’abri'] }),
  clan({ id: 'cavern', name: 'Dépositaires du Seuil', place: 'La galerie des pierres ambrées', lineage: 'Foyer des galeries',
    atmosphere: 'Les pierres éclairent l’entrée mais pas le coude de la galerie. Une lampe d’exercice révèle les appuis du passage.',
    palette: ['#27251c', '#827039', '#efce6e'], heights: [428, 428, 420, 413, 413, 422, 428, 421, 421], featureX: 2, gateX: 3, timed: false,
    preparation: 'Prendre et allumer la lampe', prepared: 'La lampe révèle le coude et ses appuis.', barrier: 'Le coude est obscur. Prends la lampe sur le support marqué.',
    cycle: ['Éclat des pierres', 'Éclat des pierres', 'Éclat des pierres', 'Éclat des pierres'],
    objects: ['Relief du seuil', 'Pierre de passage', 'Table des empreintes'], gestures: ['Comparer le relief au toucher', 'Lire la marque dans la lumière', 'Reproduire la marque observée'] }),
  clan({ id: 'marsh', name: 'Sentinelles des Marées', place: 'Le ponton des racines immergées', lineage: 'Foyer des eaux basses',
    atmosphere: 'La marée traverse les racines du village. Le ponton doit être relié à la berge, puis la hauteur de l’eau indique le départ.',
    palette: ['#153a3c', '#53817a', '#c4d29e'], heights: [417, 417, 422, 425, 425, 425, 415, 415, 415], featureX: 3, gateX: 3, timed: true,
    preparation: 'Relier le ponton à la berge', prepared: 'Le ponton est relié. Attends que l’eau découvre les traverses.', barrier: 'Le ponton n’est pas encore relié à la berge.',
    cycle: ['Traverses découvertes', 'Traverses découvertes', 'Eau sur les traverses', 'Eau sur les traverses'],
    objects: ['Flotteur de rive', 'Balise des racines', 'Hutte du rivage'], gestures: ['Vérifier le flotteur de retour', 'Dégager la balise des racines', 'Rejoindre la hutte par le ponton'] }),
];
export interface BirthClanIdentityV2 {
  originId: OriginIdV151; body: HunterBodyMorphId; build: HunterBodyBuildIdV180;
  morphology: HunterMorphologyProfileIdV185 | null; clanId: BirthClanIdV2;
}
const MORPHOLOGIES = [
  'classic-jungle-screen', 'super-berserker-screen', 'feral-prey-screen', 'elder-greyback-screen',
  'alpha-neca-founder', 'spiked-tail-kenner', 'hornhead-life-and-death', 'stalker-kenner-glow',
  'ghost-kenner-series16', 'nightstorm-kenner', 'clan-leader-kenner', 'viper-serpent-clan', 'bionic-phg',
  'stone-heart-borgia', 'broken-tusk-dachande', 'hive-wars-kenner', 'lava-planet-kenner', 'cracked-tusk-kenner',
  'wasp-neca-dead-end', 'armored-lost-neca-variant', 'city-hunter-screen', 'super-falconer-screen',
  'super-tracker-screen', 'assassin-upgrade-screen', 'bone-crown-user-reference',
] as const satisfies readonly HunterMorphologyProfileIdV185[];
const BODIES = ['classic', 'elder', 'super', 'feral', 'huntress', 'young'] as const;
export function birthClanForAppearanceV2(appearance: Partial<HunterAppearance>): BirthClanIdV2 {
  const profile = appearance.morphologyProfileIdV185;
  if (profile === 'feral-prey-screen') return 'arid';
  if (profile && ['super-berserker-screen', 'super-falconer-screen', 'super-tracker-screen', 'assassin-upgrade-screen'].includes(profile)) return 'basalt';
  if (profile && ['spiked-tail-kenner', 'hornhead-life-and-death', 'bone-crown-user-reference'].includes(profile)) return 'crags';
  if (profile && ['alpha-neca-founder', 'stalker-kenner-glow', 'ghost-kenner-series16'].includes(profile)) return 'cavern';
  if (profile && ['viper-serpent-clan', 'hive-wars-kenner', 'wasp-neca-dead-end'].includes(profile)) return 'marsh';
  if (!profile && appearance.bodyMorphId === 'feral') return 'arid';
  if (!profile && appearance.bodyMorphId === 'super') return 'basalt';
  return 'canopy';
}
export function birthClanIdentityV2(originId: OriginIdV151, appearance: Partial<HunterAppearance>): BirthClanIdentityV2 {
  const body = BODIES.includes(appearance.bodyMorphId as HunterBodyMorphId) ? appearance.bodyMorphId! : 'classic';
  const morphology = MORPHOLOGIES.includes(appearance.morphologyProfileIdV185 as HunterMorphologyProfileIdV185) ? appearance.morphologyProfileIdV185! : null;
  const allowedBuilds = body === 'super' ? ['balanced', 'powerful', 'colossal'] : body === 'young' ? ['lean', 'balanced'] : ['lean', 'balanced', 'powerful'];
  const build: HunterBodyBuildIdV180 = allowedBuilds.includes(appearance.bodyBuildIdV180 ?? '') ? appearance.bodyBuildIdV180! : 'balanced';
  return { originId, body, build, morphology, clanId: birthClanForAppearanceV2({ bodyMorphId: body, morphologyProfileIdV185: morphology ?? undefined }) };
}
export function normalizeBirthClanIdentityV2(raw: unknown): BirthClanIdentityV2 | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (!['O1', 'O2', 'O3', 'O4', 'O5', 'O6'].includes(String(value.originId)) ||
    !BODIES.includes(value.body as HunterBodyMorphId) || !['lean', 'balanced', 'powerful', 'colossal'].includes(String(value.build)) ||
    value.morphology !== null && !MORPHOLOGIES.includes(value.morphology as HunterMorphologyProfileIdV185)) return null;
  const identity = birthClanIdentityV2(value.originId as OriginIdV151, { bodyMorphId: value.body as HunterBodyMorphId,
    morphologyProfileIdV185: value.morphology as HunterMorphologyProfileIdV185 | undefined, bodyBuildIdV180: value.build as HunterBodyBuildIdV180 });
  return value.clanId === identity.clanId && value.build === identity.build ? identity : null;
}
export const birthClanV2 = (id: BirthClanIdV2): BirthClanV2 => BIRTH_CLANS_V2.find(entry => entry.id === id)!;
export function sameBirthClanIdentityV2(a: BirthClanIdentityV2, b: BirthClanIdentityV2): boolean {
  return a.originId === b.originId && a.body === b.body && a.build === b.build && a.morphology === b.morphology && a.clanId === b.clanId;
}
