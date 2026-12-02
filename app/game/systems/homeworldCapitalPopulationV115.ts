import type { HomeworldVec2 } from './homeworldCity';
import type { HomeworldLevelV77 } from './homeworldWorldV77';
import type { HomeworldCivilianRoleV72 } from './homeworldIdentityV72';
import type { HomeworldNpcVariantRoleV84 } from './homeworldNpcVariantsV84';
import type { HomeworldResidentV69 } from './homeworldLifeV69';

export interface HomeworldCapitalPostV115 {
  readonly id: string;
  readonly label: string;
  readonly levelId: HomeworldLevelV77;
  readonly districtId: string;
  readonly point: HomeworldVec2;
  readonly approach: HomeworldVec2;
  readonly origin: string;
  readonly status: 'local-workstation' | 'professional-visitor';
  readonly variantRole: HomeworldNpcVariantRoleV84;
  readonly fallbackRole: HomeworldCivilianRoleV72;
  readonly morphId: HomeworldResidentV69['morphId'];
  readonly source: string;
  readonly work: string;
}
const tribes = 'docs/campagne/planetes-tribus/TRIBUS.md';
/** Original project inhabitants at existing public work courts. The static V84
 * poses have no authored walking/social clips. These records add no collider,
 * service, transaction, saved visit or canonical Yautja community. */
export const HOMEWORLD_CAPITAL_POSTS_V115: readonly HomeworldCapitalPostV115[] = [
  { id: 'urban-v84:stable-supplies', label: 'Préparateur des montures', levelId: '0', districtId: 'port',
    point: { x: 3490, y: 4985 }, approach: { x: 3560, y: 4985 }, origin: 'Équipe locale des montures', status: 'local-workstation',
    variantRole: 'stable-keeper', fallbackRole: 'artisan', morphId: 'classic', source: 'app/game/data/homeworldNpcAdditionsV84.json',
    work: 'Je prépare les fournitures des montures dans la cour de chargement et les remets à leur équipe. Chaque animal garde ses soigneurs ; les demandes passent par le service des montures.' },
  { id: 'urban-v84:stable-harness', label: 'Ajusteur des harnais', levelId: '0', districtId: 'port',
    point: { x: 4300, y: 5250 }, approach: { x: 4300, y: 5320 }, origin: 'Équipe locale des montures', status: 'local-workstation',
    variantRole: 'stable-keeper', fallbackRole: 'artisan', morphId: 'classic', source: 'app/game/data/homeworldNpcAdditionsV84.json',
    work: 'Je vérifie les demandes de harnais dans la travée de maintenance et attends leur remise. Les pièces à reprendre restent séparées de celles prêtes à repartir avec les soigneurs.' },
  { id: 'urban-v84:kennel-return', label: 'Responsable du retour au chenil', levelId: '0', districtId: 'port',
    point: { x: 7380, y: 5500 }, approach: { x: 7450, y: 5500 }, origin: 'Équipe locale du chenil', status: 'local-workstation',
    variantRole: 'kennel-handler', fallbackRole: 'guard', morphId: 'classic', source: 'app/game/data/homeworldNpcAdditionsV84.json',
    work: 'Je reçois les consignes des équipes au retour des chasses, à l’écart de la voie du quai. Les chiens de chasse restent avec leurs responsables ; leur préparation passe par le chenil.' },
  { id: 'urban-v84:kennel-care', label: 'Soigneur du chenil', levelId: '0', districtId: 'port',
    point: { x: 7545, y: 5500 }, approach: { x: 7475, y: 5500 }, origin: 'Équipe locale du chenil', status: 'local-workstation',
    variantRole: 'kennel-handler', fallbackRole: 'healer', morphId: 'classic', source: 'app/game/data/homeworldNpcAdditionsV84.json',
    work: 'Je reçois les besoins des chiens de chasse avant leur prochain départ. Le calme et le passage libre permettent aux responsables de travailler auprès d’eux.' },
  { id: 'capital-v115:slums-mechanic', label: 'Mécanicienne · Cour des Forges Basses', levelId: '-1A', districtId: 'undercity',
    point: { x: 4150, y: 2980 }, approach: { x: 4080, y: 2980 }, origin: 'Cour des Forges Basses', status: 'local-workstation',
    variantRole: 'tribe-slums-mechanic', fallbackRole: 'artisan', morphId: 'huntress', source: tribes,
    work: 'Je travaille à la Cour des Forges Basses. Je relève les pièces à reprendre pour les passerelles et les équipements de ces rues basses. La cour de maintenance laisse les charges et les accès dégagés.' },
  { id: 'capital-v115:slums-trader', label: 'Négociant · Cour des Forges Basses', levelId: '-1A', districtId: 'undercity',
    point: { x: 3250, y: 3150 }, approach: { x: 3250, y: 3220 }, origin: 'Cour des Forges Basses', status: 'local-workstation',
    variantRole: 'tribe-slums-trader', fallbackRole: 'witness', morphId: 'classic', source: tribes,
    work: 'Je tiens le relevé des pièces récupérées de la Cour des Forges Basses. Leur provenance et leur état accompagnent chaque demande. Nous comparons les besoins ici, dans la cour des échanges ; cette conversation ne conclut aucune vente.' },
  { id: 'capital-v115:caldera-smelter', label: 'Fondeur en visite · Forges de la Caldeira', levelId: '-1C', districtId: 'convoy-works',
    point: { x: 2126.121377800654, y: 4156.44361879196 }, approach: { x: 2196.121377800654, y: 4156.44361879196 }, origin: 'Forges de la Caldeira', status: 'professional-visitor',
    variantRole: 'tribe-lava-smelter', fallbackRole: 'forge-master', morphId: 'classic', source: tribes,
    work: 'Je viens des Forges de la Caldeira pour comparer les besoins de l’atelier des convois. Les pièces chaudes restent dans les zones de travail protégées ; je relève les ajustements puis retourne à notre communauté.' },
  { id: 'capital-v115:caldera-medic', label: 'Soigneuse en visite · Forges de la Caldeira', levelId: '0', districtId: 'clans',
    point: { x: 3250, y: 1976.5 }, approach: { x: 3250, y: 2046.5 }, origin: 'Forges de la Caldeira', status: 'professional-visitor',
    variantRole: 'tribe-lava-medic', fallbackRole: 'healer', morphId: 'huntress', source: tribes,
    work: 'Je viens des Forges de la Caldeira transmettre les besoins de notre équipe à la maison des soins. Je rapporte ensuite les consignes chez nous. Les soins demandent un examen auprès du service ; un échange dans la rue ne traite pas une blessure.' },
  { id: 'capital-v115:watchers-botanist', label: 'Botaniste en visite · Refuge des Veilleurs', levelId: '-1B', districtId: 'undercity',
    point: { x: 4320, y: 3398.5 }, approach: { x: 4320, y: 3468.5 }, origin: 'Refuge des Veilleurs', status: 'professional-visitor',
    variantRole: 'tribe-darkjungle-botanist', fallbackRole: 'healer', morphId: 'classic', source: tribes,
    work: 'Je viens du Refuge des Veilleurs, dans les cavernes boisées. J’échange ici les observations de notre pépinière et les besoins des cultures souterraines, puis rapporte ces relevés au refuge. Ce lieu public des galeries reste distinct de notre communauté.' },
  { id: 'capital-v115:watchers-guide', label: 'Guide en visite · Refuge des Veilleurs', levelId: '-1C', districtId: 'convoy-works',
    point: { x: 2441.221641027005, y: 4157.810704860716 }, approach: { x: 2371.221641027005, y: 4157.810704860716 }, origin: 'Refuge des Veilleurs', status: 'professional-visitor',
    variantRole: 'tribe-darkjungle-guide', fallbackRole: 'courier', morphId: 'classic', source: tribes,
    work: 'Je viens du Refuge des Veilleurs préparer un retour par les galeries avec les équipes des convois. Je vérifie les accès publics et les consignes du trajet avant de rentrer. Notre refuge souterrain n’est pas le poste de la réserve.' },
];
const byId = new Map(HOMEWORLD_CAPITAL_POSTS_V115.map(post => [post.id, post]));
export function homeworldCapitalPostV115(id: unknown): HomeworldCapitalPostV115 | null {
  return typeof id === 'string' ? byId.get(id) ?? null : null;
}
export function homeworldCapitalVariantRoleV115(id: string): HomeworldNpcVariantRoleV84 | undefined {
  return byId.get(id)?.variantRole;
}
