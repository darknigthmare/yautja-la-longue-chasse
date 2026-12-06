/** V243 · Regional fieldwork in the existing elite territories.
 * Scene motion, combat, portals and the campaign transaction remain owned by
 * their existing systems. Only replayed field evidence reaches settlement.
 */
import { HOMEWORLD_REGION_IDS_V68, HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './homeworldRegionsV68';
import { eliteZoneV242, eliteCollisionV242, eliteRouteAccessV242, eliteTerrainAtV242, type EliteZoneV242 } from './homeworldEliteZonesV242';
import { hasHuntThreatV242, HUNT_REGIONAL_QUARRY_V242, type HuntsStateV242, type HuntRewardV242, type HuntPointV242, type HuntRoleV242 } from './homeworldHuntsV242';

export type HuntDiscoveryPropRoleV243 = 'tracks' | 'survey' | 'mechanism' | 'cache';
export type HuntDiscoveryPatternV243 = 'ordered-tracks' | 'survey-hunt' | 'safe-approach' | 'recovery';
export interface HuntDiscoveryTargetV243 extends HuntPointV242 { zoneId: string; label: string }
export interface HuntDiscoverySiteV243 extends HuntPointV242 {
  id: string; zoneId: string; region: HomeworldRegionIdV68; stageId: string; label: string; description: string; fragment: string;
  propRole: HuntDiscoveryPropRoleV243; prerequisites: readonly string[]; studyTicks: 90; footApproach: number;
}
export interface HuntDiscoveryStageV243 { id: string; label: string; kind: 'site' | 'hunt'; prerequisites: readonly string[]; siteId?: string;
  enemyPrefix?: string; role?: HuntRoleV242; count?: number; target?: HuntDiscoveryTargetV243 }
export interface HuntDiscoveryContractV243 { id: string; region: HomeworldRegionIdV68; zoneId: string; label: string; description: string;
  pattern: HuntDiscoveryPatternV243; stages: readonly HuntDiscoveryStageV243[]; reward: HuntRewardV242 }
export interface HuntContentSetupV243 { owner: string; completedStages: string[]; completedContracts: string[] }
export interface HuntContentCampaignV243 { version: 243; owner: string; settledRuns: string[]; completedStages: string[]; completedContracts: string[] }
export interface HuntContentStudyV243 { siteId: string; ticks: number; start: HuntPointV242; health: number; startedTick: number }
export interface HuntContentStateV243 {
  version: 243; setup: HuntContentSetupV243; completedStages: string[]; observedKills: string[];
  creditedKills: Record<string, string[]>; study: HuntContentStudyV243 | null; releaseRequired: boolean; interactHeld: boolean;
  footDistance: number; lastPlayer: (HuntPointV242 & { zoneId: string | null; mode: 'foot' | 'mount' | 'vehicle'; health: number; tick: number }) | null;
  log: string;
}
export interface HuntContentContextV243 {
  zoneId: string | null; region: HomeworldRegionIdV68 | null;
  player: HuntPointV242 & { health: number; mode: 'foot' | 'mount' | 'vehicle'; speed: number };
  hunts: HuntsStateV242; tick: number;
  input: { interact?: boolean; toggleMobility?: boolean; melee?: boolean; ranged?: boolean; dodge?: boolean };
  collision?: (point: HuntPointV242, radius: number, from?: HuntPointV242) => boolean;
  hazardDamage?: number; dangerous?: boolean;
}
export interface HuntDiscoverySiteViewV243 { site: HuntDiscoverySiteV243; status: 'available' | 'examining' | 'completed' | 'locked';
  reported: boolean; completed: boolean; ticks: number; totalTicks: number; reason: string | null }
export interface HuntDiscoveryInteractionV243 extends HuntDiscoverySiteViewV243 { ready: boolean }
export interface HuntDiscoveryEventV243 { type: 'discovery'; action: 'examining' | 'interrupted' | 'recorded' | 'refused' | 'recalled' | 'objective'; siteId?: string; text: string }
export interface HuntContentContractViewV243 { id: string; region: HomeworldRegionIdV68; label: string; description: string;
  status: 'active' | 'ready' | 'claimed'; steps: { id: string; label: string; done: boolean; siteId?: string; target?: HuntDiscoveryTargetV243; reason?: string }[]; reward: HuntRewardV242 }
export interface HuntContentSettlementV243 { state: HuntContentCampaignV243; honorDelta: number; marksDelta: number; materials: Record<string, number>; lines: string[] }

const distance = (a: HuntPointV242, b: HuntPointV242) => Math.hypot(a.x - b.x, a.y - b.y);
const finite = (point: HuntPointV242) => Number.isFinite(point.x) && Number.isFinite(point.y);
const finitePlayer = (player: HuntContentContextV243['player']) => finite(player) && Number.isFinite(player.health) && Number.isFinite(player.speed);
const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)
  && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const validOwner = (owner: unknown): owner is string => typeof owner === 'string' && owner.length > 0 && owner.length <= 160 && !/[\u0000-\u001f]/.test(owner);
const exactKeys = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const strings = (value: unknown, maximum: number): value is string[] => Array.isArray(value) && value.length <= maximum && value.every(item => typeof item === 'string') && new Set(value).size === value.length;
const descriptions: Readonly<Record<HomeworldRegionIdV68, { label: string; description: string; pattern: HuntDiscoveryPatternV243; quarry: 'patrol' | 'boss' | 'giant';
  labels: readonly [string, string, string]; hints: readonly [string, string, string]; fragments: readonly [string, string, string] }>> = {
  'ash-marches': { label: 'Lire la chasse dans les cendres', pattern: 'survey-hunt', quarry: 'boss',
    description: 'Les Maisons des Braises demandent un relevé des vents et du territoire du dominant avant une chasse mesurée.',
    labels: ['Cendres sous la pierre', 'Balise du souffle chaud', 'Mémoire du Brise-Basalte'],
    hints: ['Examine le dépôt protégé pour distinguer le passage récent des anciennes coulées.', 'Relève la direction du souffle avant de provoquer le dominant.', 'Après la chasse, consigne les traces de la proie sans emporter la balise du clan.'],
    fragments: ['La cendre fine recouvre une empreinte lourde. Le bord tourné vers la coulée reste frais : la proie revient par le même passage.', 'Les encoches du clan séparent les rafales courtes du souffle continu. Le relevé est achevé avant l’affrontement.', 'Le retour du dominant est consigné avec le vent observé. La balise et les marques des anciens demeurent en place.'] },
  'glass-desert': { label: 'Les trois traces du verre', pattern: 'ordered-tracks', quarry: 'patrol',
    description: 'Le Peuple des Citernes suit une piste que le sable efface. Lis les trois indices dans l’ordre avant de chasser les fouisseurs du dernier passage.',
    labels: ['Sillage sous la dune', 'Éclats tournés vers le vent', 'Creux du passage enfoui'],
    hints: ['Commence par le sillage conservé au pied de la dalle.', 'Compare les éclats avec la première empreinte.', 'Achève la piste avant d’abattre deux fouisseurs de la patrouille indiquée.'],
    fragments: ['Le sable s’est refermé derrière un corps bas et large. Deux creux parallèles montrent sa direction.', 'Les éclats couchés confirment la même trajectoire. Les débris dressés appartiennent à une tempête plus ancienne.', 'Le sol garde les vibrations de plusieurs passages. La piste mène au territoire des fouisseurs situé plus loin sur cette voie.'] },
  'pillar-jungle': { label: 'Sous les piliers silencieux', pattern: 'survey-hunt', quarry: 'boss',
    description: 'Les Gardiens des Hautes Branches veulent comprendre les points d’appui du dominant avant de reconnaître la chasse.',
    labels: ['Griffes dans la racine', 'Appuis du chasseur couronné', 'Stèle du passage vert'],
    hints: ['Examine les griffures sans couper la racine.', 'Relève les appuis avant d’affronter Griffe des Piliers.', 'Consigne la chasse sur la stèle après la chute du dominant.'],
    fragments: ['Les griffes ont marqué le côté porteur de la racine. L’écorce arrachée appartient à un passage récent.', 'Les appuis se succèdent dans une même direction, à l’écart des supports des demeures du clan.', 'La chasse est reliée aux appuis observés. Les racines et les anciens liens des passerelles ne sont pas prélevés.'] },
  'luminous-marshes': { label: 'Marcher entre les eaux calmes', pattern: 'safe-approach', quarry: 'patrol',
    description: 'Les Veilleurs des Eaux Calmes demandent une approche à pied sans blessure avant le relevé des vasques et la chasse de deux prédateurs du passage.',
    labels: ['Racine des premiers reflets', 'Vasque des lueurs basses', 'Borne de la rive sûre'],
    hints: ['Lis la racine qui marque le début de l’approche.', 'Approche à pied sur au moins 240 unités sans subir de dégâts ni remonter sur un transport.', 'Après la chasse indiquée, relève la borne qui confirme un retour praticable.'],
    fragments: ['Les traces s’arrêtent au-dessus du niveau de l’eau. La racine porte le signe d’un passage utilisé par les pisteurs.', 'Les lueurs suivent une eau lente. Ton approche a conservé la lecture des petites traces du rivage.', 'La borne distingue le passage surélevé des eaux profondes. Ce relevé accompagne la chasse accomplie.'] },
  'storm-chain': { label: 'Les échos des trois vents', pattern: 'ordered-tracks', quarry: 'patrol',
    description: 'Les Veilleurs des Crêtes confrontent trois traces de corniche avant la chasse des prédateurs du défilé.',
    labels: ['Encoche du premier vent', 'Pierre des plumes brisées', 'Balise du dernier écho'],
    hints: ['Relève d’abord la marque abritée du vent.', 'Compare la matière déposée avec l’encoche précédente.', 'Termine le relevé avant de chasser deux prédateurs de la patrouille désignée.'],
    fragments: ['L’encoche retient une poussière qui n’a pas été balayée par la dernière rafale. Le passage est récent.', 'Les débris portent les marques d’une proie entraînée vers le défilé, pas celles d’une chute de pierre.', 'L’orientation des trois indices désigne le même territoire. La balise garde le chemin de retour pour les veilleurs.'] },
  'leviathan-coast': { label: 'Le retour de la marée', pattern: 'safe-approach', quarry: 'patrol',
    description: 'Les Maisons du Rivage confient une lecture des laisses de marée : avance à pied, puis assure le passage par une chasse limitée.',
    labels: ['Laisse sous les fanons', 'Cuvette de la basse eau', 'Marque du retour au rivage'],
    hints: ['Distingue le dépôt marin des traces laissées sur la grève.', 'Rejoins la cuvette à pied sur 240 unités sans blessure ni transport.', 'Après la chasse de deux prédateurs indiqués, consigne la marque du retour.'],
    fragments: ['Les dépôts les plus hauts appartiennent à une ancienne marée. Une trace fraîche passe sous les fanons échoués.', 'La cuvette conserve un filet d’eau calme. Ton approche à pied a permis d’observer le bord sans remuer les dépôts.', 'La marque du clan se lit depuis la terre ferme. Le relevé ne confond pas le passage praticable avec les eaux profondes.'] },
  'thermal-caves': { label: 'La mesure de la roche chaude', pattern: 'recovery', quarry: 'boss',
    description: 'Les Artisans de la Roche Chaude demandent de sécuriser le territoire du dominant avant d’examiner un ancien régulateur, puis de rapporter ses mesures.',
    labels: ['Ordre gravé des artisans', 'Régulateur des fumerolles', 'Table des souffles mesurés'],
    hints: ['Lis la consigne des artisans avant de chasser le dominant.', 'Neutralise le dominant indiqué avant d’examiner ce mécanisme.', 'Compare le relevé du régulateur avec les marques de la table.'],
    fragments: ['La consigne interdit de déplacer le régulateur. Le clan attend une mesure du passage, pas le démontage d’un ouvrage.', 'Après la chasse, le mécanisme peut être étudié à l’arrêt. Les anciennes marques distinguent pression et accalmie.', 'Les intervalles correspondent aux mesures relevées. Le rapport permet aux artisans de préparer une intervention ultérieure.'] },
  'cold-crown': { label: 'La piste sous le dernier givre', pattern: 'ordered-tracks', quarry: 'patrol',
    description: 'Les Maisons du Givre demandent trois observations ordonnées avant la chasse des pisteurs du passage blanc.',
    labels: ['Empreinte sous la congère', 'Échine de neige tassée', 'Pierre du souffle conservé'],
    hints: ['Examine l’empreinte protégée avant les autres indices.', 'Suis le tassement de neige confirmé par la première trace.', 'Achève la piste avant de chasser deux prédateurs de la patrouille désignée.'],
    fragments: ['Le givre couvre les bords, tandis que le fond reste compact. Une proie a franchi ce passage après la dernière chute.', 'Le tassement confirme le poids et la direction observés. Les fissures éloignées appartiennent au mouvement du glacier.', 'La pierre abrite le dernier indice. Les trois observations désignent un territoire de chasse sans ouvrir une nouvelle route sur la glace.'] },
  'first-city-ruins': { label: 'Le registre du colosse', pattern: 'recovery', quarry: 'giant',
    description: 'Les Conservateurs des Anciennes Pierres exigent la neutralisation du Colosse des Colonnes avant tout relevé de son dispositif de veille.',
    labels: ['Sceau des conservateurs', 'Dispositif du colosse arrêté', 'Registre des pierres muettes'],
    hints: ['Lis le sceau qui autorise le relevé sans appropriation des vestiges.', 'Neutralise le Colosse des Colonnes avant d’examiner ce dispositif.', 'Consigne les marques après le relevé du dispositif arrêté.'],
    fragments: ['Le sceau autorise une lecture à distance des sépultures. Les objets des anciens demeurent sous la garde des conservateurs.', 'L’automate neutralisé ne commande plus ce dispositif de veille. Ses marques de réglage sont relevées sans démontage.', 'Le registre relie le mécanisme aux interventions du clan. Tu rapportes une copie des marques, pas un trophée prélevé sur une tombe.'] },
  'forbidden-reserve': { label: 'Les bornes du confinement', pattern: 'safe-approach', quarry: 'patrol',
    description: 'Les Gardiens du Confinement font vérifier les bornes extérieures à pied, puis demandent de dégager un passage sans ouvrir les enclos.',
    labels: ['Borne du seuil observé', 'Lecture des balises basses', 'Sceau extérieur intact'],
    hints: ['Relève la borne extérieure sans toucher aux fermetures des enclos.', 'Parcours 240 unités à pied sans blessure ni transport avant ce relevé.', 'Après la chasse de deux prédateurs désignés, confirme l’intégrité du sceau extérieur.'],
    fragments: ['La borne désigne le passage autorisé aux pisteurs. Aucune instruction ne demande d’ouvrir un sas.', 'Les balises se répondent depuis l’extérieur. Leur lecture à pied confirme la continuité du passage protégé.', 'Le sceau extérieur reste en place. La chasse n’a libéré aucun spécimen et le rapport rejoint le registre des gardiens.'] },
};

function along(points: readonly HuntPointV242[], offset: number): HuntPointV242 {
  const lengths = points.slice(1).map((point, index) => distance(points[index], point));
  const total = lengths.reduce((a, b) => a + b, 0), desired = Math.max(0, Math.min(total, offset < 0 ? total + offset : offset));
  let remaining = desired;
  for (let i = 0; i < lengths.length; i++) { if (remaining <= lengths[i] || i === lengths.length - 1) {
    const t = remaining / (lengths[i] || 1); return { x: points[i].x + (points[i + 1].x - points[i].x) * t, y: points[i].y + (points[i + 1].y - points[i].y) * t }; } remaining -= lengths[i]; }
  return { ...points[0] };
}
function safeSite(zone: EliteZoneV242, candidate: HuntPointV242): HuntPointV242 {
  // Search only the small authored approach; never move a site to another area.
  for (const radius of [0, 40, 80, 120]) for (let k = 0; k < (radius ? 16 : 1); k++) {
    const point = { x: candidate.x + Math.cos(k * Math.PI / 8) * radius, y: candidate.y + Math.sin(k * Math.PI / 8) * radius };
    if (!eliteCollisionV242(zone, point, 16) && !eliteRouteAccessV242(zone, point, 'foot', 16).blocked && eliteTerrainAtV242(zone, point, 0).damage === 0
      && [...zone.portals, ...zone.features].every(feature => distance(feature, point) > 220)) return point;
  }
  throw new Error('V243: no safe fieldwork point in ' + zone.id);
}
let catalogue: { sites: readonly HuntDiscoverySiteV243[]; contracts: readonly HuntDiscoveryContractV243[] } | null = null;
function buildCatalogue() {
  const sites: HuntDiscoverySiteV243[] = [], contracts: HuntDiscoveryContractV243[] = [];
  for (const region of HOMEWORLD_REGION_IDS_V68) {
    const zone = eliteZoneV242('elite-' + region)!, content = descriptions[region], id = 'discovery-' + region;
    const siteIds = [0, 1, 2].map(index => id + '-site-' + (index + 1)), huntId = id + '-hunt';
    const route1Length = zone.routes[1].points.slice(1).reduce((sum, p, i) => sum + distance(zone.routes[1].points[i], p), 0);
    const patrol = zone.encounters.find(site => site.id === zone.id + '-patrol-1')!;
    const quarry = content.quarry === 'patrol' ? patrol : zone.encounters.find(site => site.kind === content.quarry)!;
    const positions = content.pattern === 'ordered-tracks'
      ? [along(zone.routes[0].points, 480), along(zone.routes[1].points, 1200), along(zone.routes[1].points, route1Length / 2 - 900)]
      : content.pattern === 'safe-approach'
        ? [along(zone.routes[0].points, 480), along(zone.routes[1].points, route1Length / 2 - 900), along(zone.routes[1].points, route1Length / 2 + 900)]
        : content.pattern === 'survey-hunt'
          ? [along(zone.routes[0].points, 480), along(zone.routes[1].points, -1100), along(zone.routes[2].points, 480)]
          : [along(zone.routes[0].points, 480), along(zone.routes[content.quarry === 'giant' ? 4 : 2].points, 480), along(zone.routes[content.quarry === 'giant' ? 4 : 2].points, 1600)];
    const order = content.pattern === 'ordered-tracks' ? [siteIds[0], siteIds[1], siteIds[2], huntId]
      : content.pattern === 'recovery' ? [siteIds[0], huntId, siteIds[1], siteIds[2]] : [siteIds[0], siteIds[1], huntId, siteIds[2]];
    const prerequisites = (stage: string) => order.indexOf(stage) > 0 ? [order[order.indexOf(stage) - 1]] : [];
    const role: HuntRoleV242 = content.quarry === 'patrol' ? 'guard' : content.quarry;
    const stages: HuntDiscoveryStageV243[] = order.map(stage => stage === huntId ? { id: stage, kind: 'hunt', prerequisites: prerequisites(stage),
      label: content.quarry === 'patrol' ? 'Chasser deux prédateurs après les relevés · ' + quarry.label : 'Neutraliser ' + HUNT_REGIONAL_QUARRY_V242[region][content.quarry] + ' après le relevé préalable',
      enemyPrefix: content.quarry === 'patrol' ? quarry.id + '-guard-' : quarry.id, role, count: content.quarry === 'patrol' ? 2 : 1,
      target: Object.freeze({ zoneId: zone.id, x: quarry.x, y: quarry.y, label: content.quarry === 'patrol' ? quarry.label : HUNT_REGIONAL_QUARRY_V242[region][content.quarry] }) }
      : { id: stage, label: content.labels[siteIds.indexOf(stage)], kind: 'site', siteId: stage, prerequisites: prerequisites(stage) });
    for (let index = 0; index < 3; index++) sites.push(Object.freeze({ ...safeSite(zone, positions[index]), id: siteIds[index], stageId: siteIds[index], zoneId: zone.id,
      region, label: content.labels[index], description: content.hints[index], fragment: content.fragments[index],
      propRole: content.pattern === 'ordered-tracks' ? 'tracks' : content.pattern === 'recovery' && index === 1 ? 'mechanism' : index === 2 ? 'cache' : 'survey',
      prerequisites: Object.freeze(prerequisites(siteIds[index])), studyTicks: 90, footApproach: content.pattern === 'safe-approach' && index === 1 ? 240 : 0 }));
    contracts.push(Object.freeze({ id, region, zoneId: zone.id, label: content.label, description: content.description, pattern: content.pattern,
      stages: Object.freeze(stages.map(stage => Object.freeze({ ...stage, prerequisites: Object.freeze([...stage.prerequisites]) }))),
      reward: Object.freeze({ honor: content.quarry === 'giant' ? 42 : content.quarry === 'boss' ? 30 : 22,
        marks: content.quarry === 'giant' ? 28 : content.quarry === 'boss' ? 20 : 14, materials: Object.freeze({ [HUNT_REGIONAL_QUARRY_V242[region].material]: content.quarry === 'giant' ? 3 : 2 }) }) }));
  }
  return Object.freeze({ sites: Object.freeze(sites), contracts: Object.freeze(contracts) });
}
const data = () => catalogue ??= buildCatalogue();
export const huntDiscoverySitesV243 = (zoneId?: string): readonly HuntDiscoverySiteV243[] => zoneId ? data().sites.filter(site => site.zoneId === zoneId) : data().sites;
export const huntDiscoverySiteV243 = (id: string): HuntDiscoverySiteV243 | null => data().sites.find(site => site.id === id) ?? null;
export const huntDiscoveryContractsV243 = (): readonly HuntDiscoveryContractV243[] => data().contracts;
const stageMap = () => new Map(data().contracts.flatMap(contract => contract.stages.map(stage => [stage.id, stage] as const)));
function closedStages(stages: readonly string[]): boolean {
  const definitions = stageMap(), known = new Set(stages);
  return stages.every(id => definitions.has(id) && definitions.get(id)!.prerequisites.every(prerequisite => known.has(prerequisite)));
}
function validProgress(stages: unknown, contracts: unknown): stages is string[] {
  return strings(stages, 40) && strings(contracts, 10) && closedStages(stages) && contracts.every(id => {
    const contract = data().contracts.find(item => item.id === id); return contract && contract.stages.every(stage => stages.includes(stage.id));
  });
}
export function validHuntContentSetupV243(value: unknown): value is HuntContentSetupV243 {
  return record(value) && exactKeys(value, ['owner', 'completedStages', 'completedContracts']) && validOwner(value.owner) && validProgress(value.completedStages, value.completedContracts);
}
export function normalizeHuntContentCampaignV243(value: unknown, owner: string): HuntContentCampaignV243 | undefined {
  if (!record(value) || !exactKeys(value, ['version', 'owner', 'settledRuns', 'completedStages', 'completedContracts']) || value.version !== 243 || value.owner !== owner || !validOwner(owner)
    || !strings(value.settledRuns, 200) || !value.settledRuns.every(id => /^[\w-]{8,64}$/.test(id)) || !validProgress(value.completedStages, value.completedContracts)) return undefined;
  return { version: 243, owner, settledRuns: [...value.settledRuns], completedStages: [...value.completedStages], completedContracts: [...value.completedContracts as string[]] };
}
export function huntContentSetupFromCampaignV243(value: unknown, owner: string): HuntContentSetupV243 {
  if (!validOwner(owner)) throw new TypeError('V243: invalid campaign owner');
  const saved = normalizeHuntContentCampaignV243(value, owner);
  return { owner, completedStages: [...saved?.completedStages ?? []], completedContracts: [...saved?.completedContracts ?? []] };
}
export function createHuntContentV243(setup: HuntContentSetupV243): HuntContentStateV243 {
  if (!validHuntContentSetupV243(setup)) throw new TypeError('V243: invalid fieldwork setup');
  return { version: 243, setup: { owner: setup.owner, completedStages: [...setup.completedStages], completedContracts: [...setup.completedContracts] },
    completedStages: [], observedKills: [], creditedKills: {}, study: null, releaseRequired: false, interactHeld: false, footDistance: 0, lastPlayer: null, log: '' };
}
const completed = (content: HuntContentStateV243, stageId: string) => content.setup.completedStages.includes(stageId) || content.completedStages.includes(stageId);
export function huntDiscoverySiteViewV243(content: HuntContentStateV243, site: HuntDiscoverySiteV243): HuntDiscoverySiteViewV243 {
  const done = completed(content, site.stageId), missing = site.prerequisites.find(id => !completed(content, id));
  const examining = content.study?.siteId === site.id;
  return { site, status: done ? 'completed' : missing ? 'locked' : examining ? 'examining' : 'available',
    reported: content.setup.completedStages.includes(site.stageId), completed: done, ticks: done ? site.studyTicks : examining ? content.study!.ticks : 0,
    totalTicks: site.studyTicks, reason: missing ? 'Termine d’abord : ' + (stageMap().get(missing)?.label ?? 'le relevé précédent') + '.' : null };
}
export function huntContentInteractionV243(content: HuntContentStateV243, context: HuntContentContextV243): HuntDiscoveryInteractionV243 | null {
  if (!context.zoneId || !context.region || context.zoneId !== 'elite-' + context.region || !finitePlayer(context.player)) return null;
  const nearby = huntDiscoverySitesV243(context.zoneId).map(site => ({ site, gap: distance(site, context.player) }))
    .filter(item => item.gap <= 240).sort((a, b) => a.gap - b.gap)[0];
  if (!nearby) return null;
  const view = huntDiscoverySiteViewV243(content, nearby.site), player = context.player;
  let reason = view.reason;
  if (!reason && nearby.gap > 92) reason = 'Rejoins le point de relevé.';
  if (!reason && player.health <= 0) reason = 'La sortie est terminée.';
  if (!reason && player.mode !== 'foot') reason = 'Descends de ton transport pour examiner ce point.';
  if (!reason && Math.abs(player.speed) >= 3) reason = 'Immobilise-toi pour examiner les traces.';
  if (!reason && (context.dangerous || (context.hazardDamage ?? 0) > 0)) reason = 'Attends hors de la zone dangereuse avant le relevé.';
  if (!reason && hasHuntThreatV242(context.hunts, context.zoneId, player)) reason = 'Écarte les menaces avant d’examiner ce point.';
  if (!reason && context.collision?.(nearby.site, 12, player)) reason = 'Rejoins le point par son accès dégagé.';
  if (!reason && !view.completed && nearby.site.footApproach > content.footDistance) reason = `Approche à pied sans blessure : ${Math.floor(content.footDistance)} / ${nearby.site.footApproach} u.`;
  return { ...view, ready: reason === null, reason };
}
function huntStageReason(content: HuntContentStateV243, stage: HuntDiscoveryStageV243): string | undefined {
  if (stage.kind !== 'hunt' || completed(content, stage.id)) return undefined;
  const killed = content.observedKills.filter(id => stage.role === 'guard' ? id.startsWith(stage.enemyPrefix!) : id === stage.enemyPrefix);
  const credited = content.creditedKills[stage.id]?.length ?? 0;
  if (killed.length > credited) {
    if ((stage.role === 'guard' ? 3 : 1) - killed.length < stage.count! - credited)
      return 'La proie a été abattue avant l’ouverture de cette étape. Rapporte les relevés conservés, puis accomplis cette chasse lors d’une nouvelle sortie.';
    return 'Une prise antérieure aux relevés ne compte pas. Il reste assez de prédateurs dans cette patrouille pour achever l’étape.';
  }
  return 'Seules les prises accomplies après les relevés requis comptent pour cette étape.';
}
export function huntContentContractViewsV243(content: HuntContentStateV243, region?: HomeworldRegionIdV68): HuntContentContractViewV243[] {
  return data().contracts.filter(contract => !region || contract.region === region).map(contract => ({ id: contract.id, region: contract.region, label: contract.label,
    description: contract.description, reward: contract.reward, status: content.setup.completedContracts.includes(contract.id) ? 'claimed'
      : contract.stages.every(stage => completed(content, stage.id)) ? 'ready' : 'active',
    steps: contract.stages.map(stage => ({ id: stage.id, label: stage.label, done: completed(content, stage.id), ...(stage.siteId ? { siteId: stage.siteId } : {}),
      ...(stage.target ? { target: stage.target } : {}), ...(huntStageReason(content, stage) ? { reason: huntStageReason(content, stage) } : {}) })) }));
}

export function stepHuntContentV243(previous: HuntContentStateV243, context: HuntContentContextV243): { content: HuntContentStateV243; consumed: boolean; events: HuntDiscoveryEventV243[] } {
  const events: HuntDiscoveryEventV243[] = [], player = context.player, input = context.input, held = !!input.interact;
  const content: HuntContentStateV243 = { ...previous, completedStages: [...previous.completedStages], observedKills: [...previous.observedKills],
    creditedKills: Object.fromEntries(Object.entries(previous.creditedKills).map(([id, kills]) => [id, [...kills]])),
    study: previous.study ? { ...previous.study, start: { ...previous.study.start } } : null, interactHeld: held };
  const previousPose = previous.lastPlayer, consecutive = previousPose?.tick === context.tick - 1;
  const healthyFoot = finitePlayer(player) && player.mode === 'foot' && player.health > 0 && !context.dangerous && !(context.hazardDamage ?? 0)
    && (!context.zoneId || !hasHuntThreatV242(context.hunts, context.zoneId, player));
  const continuedFoot = healthyFoot && consecutive && previousPose?.zoneId === context.zoneId && previousPose.mode === 'foot' && player.health >= previousPose.health;
  const walked = continuedFoot ? distance(previousPose, player) : 0;
  content.footDistance = continuedFoot && walked < 300 ? Math.min(240, previous.footDistance + walked) : 0;
  content.lastPlayer = { x: player.x, y: player.y, zoneId: context.zoneId, mode: player.mode, health: player.health, tick: context.tick };
  const newKills = context.hunts.kills.filter(id => !previous.observedKills.includes(id));
  content.observedKills = [...new Set([...previous.observedKills, ...context.hunts.kills])];
  for (const contract of data().contracts) {
    if (contract.zoneId !== context.zoneId || contract.region !== context.region || content.setup.completedContracts.includes(contract.id)) continue;
    const stage = contract.stages.find(step => step.kind === 'hunt')!;
    if (completed(content, stage.id) || !stage.prerequisites.every(id => completed(content, id))) continue;
    const credited = content.creditedKills[stage.id] ?? [];
    for (const id of newKills) {
      const enemy = context.hunts.zones[contract.zoneId]?.enemies.find(candidate => candidate.id === id);
      if (!enemy || enemy.hp > 0 || enemy.phase !== 'down' || enemy.role !== stage.role || (stage.role === 'guard' ? !id.startsWith(stage.enemyPrefix!) : id !== stage.enemyPrefix)) continue;
      if (!credited.includes(id)) credited.push(id);
    }
    if (credited.length) content.creditedKills[stage.id] = credited;
    if (credited.length >= stage.count!) { content.completedStages.push(stage.id); content.log = stage.label + ' · accompli.';
      events.push({ type: 'discovery', action: 'objective', text: content.log }); }
  }
  const interaction = huntContentInteractionV243(content, context);
  let consumed = held && (content.releaseRequired || !!interaction && distance(player, interaction.site) <= 120 || !!previous.study);
  if (!held) content.releaseRequired = false;
  const acting = !!input.toggleMobility || !!input.melee || !!input.ranged || !!input.dodge;
  const interrupted = content.study && (!held || acting || !interaction?.ready || interaction.site.id !== content.study.siteId || !consecutive
    || distance(player, content.study.start) > 2 || player.health < content.study.health || !!previousPose && player.health < previousPose.health || !finitePlayer(player));
  if (interrupted) { content.log = 'Examen interrompu. Reprends le relevé à l’arrêt et hors de danger.';
    events.push({ type: 'discovery', action: 'interrupted', siteId: content.study!.siteId, text: content.log }); content.study = null; }
  if (held && !acting && !content.releaseRequired && interaction && distance(player, interaction.site) <= 120) {
    consumed = true;
    if (!interaction.ready) {
      if (!previous.interactHeld && !interrupted) { content.log = interaction.reason!; events.push({ type: 'discovery', action: 'refused', siteId: interaction.site.id, text: content.log }); }
    } else if (interaction.completed) {
      content.log = interaction.site.fragment; content.releaseRequired = true;
      events.push({ type: 'discovery', action: 'recalled', siteId: interaction.site.id, text: content.log });
    } else if (!interrupted) {
      if (!content.study) { content.study = { siteId: interaction.site.id, ticks: 0, start: { x: player.x, y: player.y }, health: player.health, startedTick: context.tick };
        content.log = 'Examen · ' + interaction.site.label + '. Maintiens E sans bouger.'; events.push({ type: 'discovery', action: 'examining', siteId: interaction.site.id, text: content.log }); }
      content.study.ticks++;
      if (content.study.ticks >= interaction.site.studyTicks) {
        if (!completed(content, interaction.site.stageId)) content.completedStages.push(interaction.site.stageId);
        if (interaction.site.stageId.endsWith('-site-1')) content.footDistance = 0;
        content.study = null; content.releaseRequired = true; content.log = interaction.site.fragment;
        events.push({ type: 'discovery', action: 'recorded', siteId: interaction.site.id, text: content.log });
      }
    }
  }
  return { content, consumed, events };
}

/** Only the caller's physically returned, replayed outing can supply evidence.
 * Invalid/foreign campaign data is refused rather than silently resetting a ledger. */
export function settleHuntContentV243(previous: unknown, owner: string, runId: string, content: HuntContentStateV243,
  result: { health: number; returned: boolean }): HuntContentSettlementV243 | null {
  const saved: HuntContentCampaignV243 | undefined = previous === undefined || previous === null ? { version: 243, owner, settledRuns: [], completedStages: [], completedContracts: [] }
    : normalizeHuntContentCampaignV243(previous, owner);
  if (!saved || !validOwner(owner) || !/^[\w-]{8,64}$/.test(runId) || saved.settledRuns.includes(runId) || content.version !== 243
    || !validHuntContentSetupV243(content.setup) || content.setup.owner !== owner || !Number.isFinite(result.health)
    || typeof result.returned !== 'boolean' || !strings(content.completedStages, 40)
    || !closedStages([...new Set([...content.setup.completedStages, ...content.completedStages])])
    || !content.setup.completedStages.every(id => saved.completedStages.includes(id)) || !content.setup.completedContracts.every(id => saved.completedContracts.includes(id))) return null;
  const state: HuntContentCampaignV243 = { version: 243, owner, settledRuns: [...saved.settledRuns, runId].slice(-200),
    completedStages: [...saved.completedStages], completedContracts: [...saved.completedContracts] };
  const settled: HuntContentSettlementV243 = { state, honorDelta: 0, marksDelta: 0, materials: {}, lines: [] };
  if (!result.returned || result.health <= 0) { settled.lines.push('Les relevés de cette sortie ne sont pas consignés après un secours ou une défaite.'); return settled; }
  for (const stage of content.completedStages) if (!state.completedStages.includes(stage)) state.completedStages.push(stage);
  for (const contract of data().contracts) if (!state.completedContracts.includes(contract.id) && contract.stages.every(stage => state.completedStages.includes(stage.id))) {
    state.completedContracts.push(contract.id); settled.honorDelta += contract.reward.honor; settled.marksDelta += contract.reward.marks;
    for (const [material, amount] of Object.entries(contract.reward.materials)) settled.materials[material] = (settled.materials[material] ?? 0) + amount;
    settled.lines.push('Relevé rapporté : ' + contract.label + ' · ' + HOMEWORLD_REGIONS_V68[contract.region].clan + '.');
  }
  if (!settled.lines.length && content.completedStages.some(stage => !saved.completedStages.includes(stage))) settled.lines.push('Les étapes de relevé sont consignées ; les engagements restants demeurent au carnet.');
  return settled;
}
