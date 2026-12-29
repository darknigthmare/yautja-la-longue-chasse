/**
 * V232 · Sites de terrain originaux du monde natal.
 * La géographie V231 reste immuable. Les points d'usage suivent ses approches et
 * ses rampes existantes ; les images n'ajoutent pas de collision invisible.
 */
import type { OpenWorldStateV225, OpenEventV225, EnemyRuntimeV227 } from './homeworldOpenWorldV225';
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import {
  regionDistrictsV231, terrainDistrictApproachV231, terrainFeaturesV231,
  OPEN_WORLD_V231, sampleTerrainV231, type TerrainPointV231,
} from './homeworldTerrainV231';

/** Graphic widths in the unprojected V231 plan. Both the campaign and
 * the spherical surface refer to these original widths. */
export const WAYSTATION_WIDTHS: Readonly<Record<HomeworldRegionIdV68, number>> = {
  'cold-crown': 180, 'storm-chain': 165, 'leviathan-coast': 180, 'forbidden-reserve': 160,
  'luminous-marshes': 175, 'pillar-jungle': 180, 'glass-desert': 180, 'thermal-caves': 160,
  'ash-marches': 170, 'first-city-ruins': 160,
};
export type ExplorationKindV232 = 'camp' | 'vista' | 'cache' | 'archive';
export interface ExplorationSiteV232 extends TerrainPointV231 {
  id: string; districtId: string; region: HomeworldRegionIdV68;
  kind: ExplorationKindV232; label: string; line: string; radius: number;
  spriteId: string; approach: readonly TerrainPointV231[];
}
export interface ExplorationStateV232 {
  visitedSites: string[];
  /** A surveyed district becomes legible on the atlas, without granting a visit. */
  surveyedDistricts: string[];
  restedSites: string[];
  interactionHeld: boolean;
}
export const emptyExplorationV232 = (): ExplorationStateV232 => ({
  visitedSites: [], surveyedDistricts: [], restedSites: [], interactionHeld: false,
});
const CYCLE: readonly ExplorationKindV232[] = ['camp', 'vista', 'cache', 'archive', 'vista', 'cache'];
const LABELS: Record<ExplorationKindV232, string> = {
  camp: 'Halte', vista: 'Vigie', cache: 'Cache', archive: 'Mémoire du clan',
};
/** Local field notes describe this game's landscape, not new franchise canon. */
const NOTES: Record<HomeworldRegionIdV68, readonly string[]> = {
  'cold-crown': [
    'Le foyer est placé sous le vent des dents du glacier. Les cairns signalent le départ de la rampe.',
    'Les crevasses séparent les plateaux. Depuis la vigie, tu relèves les chaussées qui rejoignent les six secteurs.',
    'Des liens tressés et des pointes de métal attendent sous une dalle de givre, à l’abri du ruissellement.',
    'Les marques superposées racontent des retours de chasse. Une entaille tournée vers la vallée signale le passage sûr.',
    'Les strates bleues révèlent la profondeur de la faille. Le pont est le franchissement à privilégier.',
    'La réserve est arrimée à la roche, au-dessus de la neige soufflée. Tu récupères le matériel encore utilisable.',
  ],
  'storm-chain': [
    'La halte occupe le pied du versant, loin de l’aiguille conductrice. Le matériel est relié à la terre.',
    'Les éclairs éclairent successivement les cols. Tu relies les rampes et les ponts au relevé des crêtes.',
    'Une caisse de crampons et de câbles est coincée derrière un bloc de basalte. Ses attaches ont tenu.',
    'Les chasseurs ont gravé la direction des vents dominants. Le métal noirci porte les traces des orages.',
    'Le ravin coupe la ligne directe. Depuis ce palier, la chaussée et son débouché restent visibles.',
    'Des ferrures de récupération sont stockées dans une niche sèche. Leur patine indique un usage régulier.',
  ],
  'leviathan-coast': [
    'Les amarres de la halte sont fixées au-dessus de l’estran. Un écran de roche coupe les embruns.',
    'L’eau dessine les chenaux entre les arches. Tu reportes les gués et les accès de la côte sur l’atlas.',
    'Des cordages et des fanons ont été déposés dans un coffre étanche, hors de portée des vagues ordinaires.',
    'Les marques du rivage distinguent la laisse de mer et les anciennes pistes. Elles servent de mémoire aux retours.',
    'Le promontoire ouvre la vue sur le delta. Les îlots clairs forment les repères entre deux berges.',
    'Le coffre contient des liens de remplacement et des pièces de harpon. Les éléments rouillés restent sur place.',
  ],
  'forbidden-reserve': [
    'La halte se trouve du côté extérieur des anciennes balises. Les abords dégagés permettent de voir arriver une bête.',
    'Les arches de confinement découpent les vallées. Tu relèves les chemins praticables entre les postes.',
    'La réserve du poste contient du câble et des attaches de cage. Une empreinte profonde traverse la poussière voisine.',
    'La plaque consigne le passage des gardiens. Les noms effacés restent associés à leur tour de surveillance.',
    'Depuis le palier, tu distingues les gorges et le ruisseau. Une route contourne les parois infranchissables.',
    'Des segments de filet et des ferrures attendent derrière le montant. Le compartiment est encore verrouillé par une simple clavette.',
  ],
  'luminous-marshes': [
    'La halte repose sur les racines hautes. Le foyer fermé protège les provisions de l’humidité.',
    'La lueur des champignons dessine les îlots. Tu relèves les chaussées qui traversent la tourbière.',
    'La cache contient de la résine sèche et des liens végétaux, protégés dans une enveloppe étanche.',
    'Une stèle basse conserve les signes des veilleurs. Les racines ont repoussé autour du socle sans le renverser.',
    'Les vasques sombres sont profondes ; les bandes de roche claire rejoignent les gués. Le relevé retient ces contrastes.',
    'Le coffre est suspendu au-dessus de la vase. Tu récupères les fibres et la résine encore sèches.',
  ],
  'pillar-jungle': [
    'La halte est adossée à une racine maîtresse. Une ouverture dans la végétation laisse voir l’accès au palier.',
    'Les arbres piliers donnent une échelle à la gorge. Tu reportes les franchissements et les accès à la canopée.',
    'Des liens et des pointes sont rangés sous une racine creuse. Le dépôt ne contient aucun trophée à réclamer.',
    'Les entailles du bois indiquent plusieurs générations de passages. Le clan garde ici la mémoire des retours.',
    'La cascade rejoint un ruisseau encaissé. Depuis ce point, le pont se détache des feuillages.',
    'Une réserve de fibres et de lames brutes est fixée à la base du pilier, loin du courant.',
  ],
  'glass-desert': [
    'Un écran bas coupe le vent chargé d’éclats. Les réserves restent à l’ombre de la mesa.',
    'Les reflets masquent les fissures vues de face. Depuis la vigie, tu relèves leur orientation et les passages.',
    'La caisse contient du métal récupéré et du verre fondu. Le joint de sable a protégé son intérieur.',
    'Les signes de la dalle rappellent le retour d’une caravane. Une marque profonde désigne le col plutôt que la mer d’éclats.',
    'Les aiguilles noires servent de repères stables. La route évite les tranchées de verre au pied de la mesa.',
    'Sous les restes d’une structure, tu récupères des ferrures et des fragments de verre utilisables.',
  ],
  'thermal-caves': [
    'La halte occupe une corniche sèche. Le conduit voisin rejette la vapeur plus loin que le poste.',
    'Les cheminées alternent avec les bassins. Tu reportes les passerelles qui évitent les zones brûlantes.',
    'Des lingots et des attaches sont déposés dans une niche froide. Le soufre a seulement marqué le couvercle.',
    'Les signes des artisans entourent une ancienne jauge de pression. Le poste conserve leur mémoire de la montagne.',
    'La vapeur masque parfois le fond de la gorge. La roche sèche et les rambardes indiquent le passage continu.',
    'Le dépôt contient des plaques métalliques et des pièces de conduit. Les éléments chauffés restent en place.',
  ],
  'ash-marches': [
    'La halte est établie sur une dalle refroidie. Le vent emporte les cendres à l’écart du matériel.',
    'Les bras de lave se rejoignent sous les crêtes. Tu relèves les ponts et les îlots de croûte stable.',
    'Des plaques de métal et des scories triées attendent dans un coffre isolé du sol chaud.',
    'Les gravures survivent sous la cendre. Elles rappellent les passages entretenus par les chasseurs des marches.',
    'La croûte sombre ne suffit pas à garantir un passage. La vigie permet d’identifier la chaussée continue.',
    'Les pièces récupérables sont séparées des déchets brûlants. Tu emportes seulement la réserve refroidie.',
  ],
  'first-city-ruins': [
    'La halte utilise le mur d’une ancienne cour. Les dalles dégagées offrent une sortie de chaque côté.',
    'Les terrasses révèlent l’ancienne trame des rues. Tu reportes les ruptures et les rampes encore praticables.',
    'Le coffre contient des ferrures et des fragments de dalle gravée. Les inscriptions restent lisibles.',
    'La stèle associe des marques de chasse à des noms de clan. Tu en conserves le relevé sans retirer la pierre.',
    'L’aqueduc brisé coupe la cour. Le palier montre le détour qui rejoint les jardins de pierre.',
    'Une réserve a été glissée sous une dalle mobile. Tu récupères le métal sans déplacer les anciens masques.',
  ],
};
const midpoint = (a: TerrainPointV231, b: TerrainPointV231): TerrainPointV231 => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
/** Surveyed detours around intersecting V231 landforms, relative to the district approach.
 * They alter only the route drawn for the new site, never the historical terrain collision. */
const APPROACH_DETOURS: Readonly<Record<string, readonly TerrainPointV231[]>> = {
  'thermal-caves-district-2': [{ x: 16, y: 80 }],
  'ash-marches-district-4': [{ x: -208, y: 176 }, { x: 32, y: 336 }, { x: 48, y: 336 }, { x: 0, y: 240 }, { x: 16, y: 224 }],
};
const sites: readonly ExplorationSiteV232[] = Object.freeze(regionDistrictsV231().map((district, index) => {
  const ordinal = index % 6, kind = CYCLE[ordinal], entry = terrainDistrictApproachV231(district);
  const ramp = terrainFeaturesV231().find(f => f.id === district.id + '-rampe')!;
  const bottom = midpoint(ramp.points[0], ramp.points[1]), top = midpoint(ramp.points[2], ramp.points[3]);
  // This V231 ramp is isolated by an overlapping landform at its foot. Keep its
  // lookout on the accessible lower approach instead of opening a false passage.
  const elevated = (kind === 'vista' || kind === 'archive') && district.id !== 'pillar-jungle-district-2';
  const point = elevated ? top : entry;
  const detour = APPROACH_DETOURS[district.id];
  const approach = elevated ? detour ? [entry, ...detour.map(p => ({ x: entry.x + p.x, y: entry.y + p.y })), top] : [entry, bottom, top] : [entry];
  return Object.freeze({ ...point, id: 'field-' + district.id, districtId: district.id, region: district.region, kind,
    label: LABELS[kind] + ' · ' + district.name, line: NOTES[district.region][ordinal], radius: 110,
    // V236 gives the three field functions their own identity; the ten V232 camps remain unchanged.
    spriteId: district.region + (kind === 'camp' ? '-waystation' : '-' + kind), approach: Object.freeze(approach),
  });
}));
const sitesById = new Map(sites.map(site => [site.id, site]));
export const explorationSitesV232 = (region?: HomeworldRegionIdV68): readonly ExplorationSiteV232[] => region ? sites.filter(site => site.region === region) : sites;
export const explorationSiteV232 = (id: string): ExplorationSiteV232 | null => sitesById.get(id) ?? null;
export function nearestExplorationSiteV232(point: TerrainPointV231, maxDistance = 110): ExplorationSiteV232 | null {
  let nearest: ExplorationSiteV232 | null = null, distance = maxDistance;
  for (const site of sites) {
    const candidate = Math.hypot(site.x - point.x, site.y - point.y);
    if (candidate <= distance) { nearest = site; distance = candidate; }
  }
  return nearest;
}
export function explorationProgressV232(discoveredIds: readonly string[], region?: HomeworldRegionIdV68) {
  const pool = explorationSitesV232(region), known = new Set(discoveredIds);
  const visited = pool.filter(site => known.has(site.id));
  return { total: pool.length, discovered: visited.length,
    camps: visited.filter(site => site.kind === 'camp').length, vistas: visited.filter(site => site.kind === 'vista').length,
    caches: visited.filter(site => site.kind === 'cache').length, archives: visited.filter(site => site.kind === 'archive').length };
}

export interface ExplorationInteractionV232 { site: ExplorationSiteV232; action: string; ready: boolean; reason: string | null }
/** Shared with the actual melee branch. Warning/dormant/retreating or distant
 * enemies do not consume the strike action. The HUD accounts for the cooldown
 * decrement at the beginning of the next simulation step. */
export function footMeleePriorityV232(state: Pick<OpenWorldStateV225, 'x' | 'y' | 'mode' | 'hitCooldownLife'>,
  enemy: Pick<EnemyRuntimeV227, 'x' | 'y' | 'phase'>, cooldownBudget = 0): boolean {
  return state.mode === 'foot' && enemy.phase === 'attack' && Math.hypot(enemy.x - state.x, enemy.y - state.y) < 75
    && Math.max(0, state.hitCooldownLife - cooldownBudget) === 0;
}
export type ExplorationWorldV232 = Pick<OpenWorldStateV225, 'x' | 'y' | 'explorationVersion' | 'worldVersion'
  | 'exploration' | 'discovered' | 'speed' | 'mode' | 'health' | 'condition' | 'enemies' | 'hitCooldownLife'
  | 'log' | 'energy' | 'heat' | 'looted' | 'prayed'>;
/** One rule for the simulation and its contextual prompt. The walkable route must reach the same elevation. */
export function explorationInteractionV232(state: ExplorationWorldV232, terrainSample: typeof sampleTerrainV231 = sampleTerrainV231): ExplorationInteractionV232 | null {
  if (state.explorationVersion !== 232 || state.worldVersion !== 231 || !state.exploration) return null;
  const site = nearestExplorationSiteV232(state, 300); if (!site) return null;
  const known = state.discovered.includes(site.id), spent = state.exploration?.restedSites.includes(site.id);
  const action = site.kind === 'camp' ? spent ? 'Relire la halte' : 'Se reposer'
    : known ? 'Relire le relevé' : site.kind === 'vista' ? 'Relever le paysage' : site.kind === 'cache' ? 'Fouiller la cache' : 'Honorer la mémoire';
  let reason: string | null = null;
  if (Math.hypot(site.x - state.x, site.y - state.y) > site.radius) reason = 'Approche-toi du poste.';
  else if (Math.abs(terrainSample(state).elevation - terrainSample(site).elevation) > 18) reason = 'Rejoins le poste par la rampe.';
  else if (Math.abs(state.speed) >= 8) reason = 'Immobilise-toi pour interagir.';
  else if (state.mode === 'foot' ? state.health <= 0 : state.condition <= 0) reason = 'La traversée est terminée.';
  else if (Object.values(state.enemies).some(enemy => footMeleePriorityV232(state, enemy, OPEN_WORLD_V231.step)))
    reason = 'Écarte la menace avant d’examiner le poste.';
  else if (site.kind === 'camp' && !spent) {
    if (terrainSample(state).damage > 0) reason = 'Gagne un sol sûr avant de te reposer.';
    else if (Object.values(state.enemies).some(enemy => (enemy.phase === 'attack' || enemy.phase === 'warning') && Math.hypot(enemy.x - state.x, enemy.y - state.y) <= 700))
      reason = 'Une menace est trop proche pour te reposer.';
  }
  return { site, action, ready: reason === null, reason };
}

/** Called only after combat/door priority. A held key consumes the site interaction without repeating it. */
export function interactExplorationV232(state: ExplorationWorldV232, pressed: boolean, events: OpenEventV225[],
  terrainSample: typeof sampleTerrainV231 = sampleTerrainV231): boolean {
  const interaction = explorationInteractionV232(state, terrainSample);
  if (!interaction || Math.hypot(state.x - interaction.site.x, state.y - interaction.site.y) > interaction.site.radius) return false;
  if (!pressed) return true;
  const { site } = interaction;
  if (!interaction.ready) { state.log = interaction.reason!; events.push({ type: 'rest', text: state.log }); return true; }
  const exploration = state.exploration!;
  const fresh = !state.discovered.includes(site.id);
  if (fresh) { state.discovered.push(site.id); exploration.visitedSites.push(site.id); }
  if (site.kind === 'camp' && !exploration.restedSites.includes(site.id)) {
    exploration.restedSites.push(site.id);
    if (state.mode === 'foot') state.health = Math.min(100, state.health + 25);
    if (state.mode !== 'vehicle') state.energy = Math.min(100, state.energy + 35);
    state.heat = Math.max(0, state.heat - 45);
    const benefit = state.mode === 'vehicle' ? 'Le moteur refroidit, sans recharge ni réparation.'
      : state.mode === 'mount' ? 'La monture reprend son souffle ; ses blessures nécessitent toujours des soins.'
      : 'Tu soignes tes plaies et reprends ton souffle.';
    state.log = site.label + ' : halte utilisée pour cette sortie. ' + benefit + ' ' + site.line;
    events.push({ type: 'rest', text: state.log });
  } else {
    if (fresh && site.kind === 'vista') for (const district of regionDistrictsV231(site.region))
      if (!exploration.surveyedDistricts.includes(district.id)) exploration.surveyedDistricts.push(district.id);
    if (fresh && site.kind === 'cache') state.looted.push(site.id);
    if (fresh && site.kind === 'archive') state.prayed.push(site.id);
    state.log = site.label + ' : ' + site.line;
    events.push({ type: 'poi', poi: site.id, text: state.log });
  }
  return true;
}

const CACHE_MATERIALS: Record<HomeworldRegionIdV68, Readonly<Record<string, number>>> = {
  'cold-crown': { 'liens tressés': 2, 'métal récupéré': 1 },
  'storm-chain': { 'câbles': 2, 'métal récupéré': 2 },
  'leviathan-coast': { 'cordages': 2, 'fanons': 1 },
  'forbidden-reserve': { 'segments de filet': 2, 'métal récupéré': 1 },
  'luminous-marshes': { 'résine': 2, 'fibres': 2 },
  'pillar-jungle': { 'fibres': 3, 'métal récupéré': 1 },
  'glass-desert': { 'verre fondu': 2, 'métal récupéré': 2 },
  'thermal-caves': { 'lingots': 2, 'métal récupéré': 1 },
  'ash-marches': { 'scories triées': 2, 'métal récupéré': 2 },
  'first-city-ruins': { 'fragments gravés': 1, 'métal récupéré': 2 },
};
export function explorationCacheLootV232(id: string): Readonly<Record<string, number>> | null {
  const site = sitesById.get(id); return site?.kind === 'cache' ? CACHE_MATERIALS[site.region] : null;
}
