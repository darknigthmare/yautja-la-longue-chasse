/** V240 · Read-only field knowledge for the atlas and journal.
 * Campaign records and the current outing remain separate authorities. This
 * projection never seeds discovery, rest, input replay or settlement rewards.
 */
import { explorationSitesV232, explorationSiteV232, type ExplorationKindV232, type ExplorationInteractionV232 } from './homeworldExplorationV232';
import { regionDistrictsV231 } from './homeworldTerrainV231';
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { OpenEventV225 } from './homeworldOpenWorldV225';

export interface ExplorationKnowledgeStateV240 {
  worldVersion?: number;
  explorationVersion?: number;
  discovered: readonly string[];
  exploration?: {
    surveyedDistricts: readonly string[];
    restedSites: readonly string[];
  };
}
export type ExplorationSiteStatusV240 = 'unexplored' | 'recorded' | 'reported' | 'rested';
export const EXPLORATION_STATUS_LABELS_V240: Readonly<Record<ExplorationSiteStatusV240, string>> = Object.freeze({
  unexplored: 'À explorer', recorded: 'Relevé de la sortie', reported: 'Rapporté', rested: 'Halte utilisée',
});
/** Shared Canvas/DOM lifetime, measured by simulation ticks so pause freezes it. */
export const EXPLORATION_FEEDBACK_TICKS_V240 = 120;
export interface ExplorationSiteKnowledgeV240 {
  siteId: string;
  region: HomeworldRegionIdV68;
  kind: ExplorationKindV232;
  status: ExplorationSiteStatusV240;
  statusLabel: string;
  known: boolean;
  /** Present in the outing's actual discovered array, including a revisit. */
  recorded: boolean;
  /** Present in the already settled campaign discoveries. */
  reported: boolean;
  rested: boolean;
}
export interface ExplorationKnowledgeV240 {
  /** Presentation revision only; never a simulation or save version. */
  version: 240;
  sites: readonly ExplorationSiteKnowledgeV240[];
  bySiteId: Readonly<Record<string, ExplorationSiteKnowledgeV240>>;
  knownSiteIds: readonly string[];
  recordedSiteIds: readonly string[];
  reportedSiteIds: readonly string[];
  chartedDistrictIds: readonly string[];
  outingDistrictIds: readonly string[];
  reportedDistrictIds: readonly string[];
  counts: Readonly<{
    total: number; known: number; unexplored: number;
    /** These source totals can overlap; newlyRecorded excludes reported sites. */
    recorded: number; reported: number; newlyRecorded: number; rested: number;
    charted: number; totalDistricts: number;
  }>;
}

const SITES = explorationSitesV232();
const DISTRICTS = regionDistrictsV231();
const SITE_IDS = new Set(SITES.map(site => site.id));
const DISTRICT_IDS = new Set(DISTRICTS.map(district => district.id));
const active = (state: ExplorationKnowledgeStateV240) => state.worldVersion === 231 && state.explorationVersion === 232;
/** Memory is bounded by the fixed catalogue, even if a campaign also contains
 * other POIs. Unknown, duplicate and foreign identifiers never create records. */
function catalogued(ids: readonly string[], allowed: ReadonlySet<string>): Set<string> {
  const kept = new Set<string>();
  for (const id of ids) if (allowed.has(id)) kept.add(id);
  return kept;
}

export function explorationKnowledgeV240(state: ExplorationKnowledgeStateV240,
  reportedIds: readonly string[] = []): ExplorationKnowledgeV240 | null {
  if (!active(state)) return null;
  const recorded = catalogued(state.discovered, SITE_IDS), reported = catalogued(reportedIds, SITE_IDS);
  const spent = catalogued(state.exploration?.restedSites ?? [], SITE_IDS);
  const outing = catalogued(state.exploration?.surveyedDistricts ?? [], DISTRICT_IDS);
  const reportedRegions = new Set(SITES.filter(site => site.kind === 'vista' && reported.has(site.id)).map(site => site.region));
  const reportedDistricts = DISTRICTS.filter(district => reportedRegions.has(district.region)).map(district => district.id);
  const reportedDistrictSet = new Set(reportedDistricts);
  const sites: ExplorationSiteKnowledgeV240[] = SITES.map(site => {
    const fromOuting = recorded.has(site.id), fromCampaign = reported.has(site.id), known = fromOuting || fromCampaign;
    const rested = known && site.kind === 'camp' && spent.has(site.id);
    const status: ExplorationSiteStatusV240 = rested ? 'rested' : fromCampaign ? 'reported' : fromOuting ? 'recorded' : 'unexplored';
    return Object.freeze({ siteId: site.id, region: site.region, kind: site.kind, status,
      statusLabel: EXPLORATION_STATUS_LABELS_V240[status], known, recorded: fromOuting, reported: fromCampaign, rested });
  });
  const knownSiteIds = sites.filter(site => site.known).map(site => site.siteId);
  const chartedDistrictIds = DISTRICTS.filter(district => outing.has(district.id) || reportedDistrictSet.has(district.id)).map(district => district.id);
  const bySiteId: Record<string, ExplorationSiteKnowledgeV240> = Object.create(null);
  for (const site of sites) bySiteId[site.siteId] = site;
  return Object.freeze({ version: 240 as const, sites: Object.freeze(sites),
    bySiteId: Object.freeze(bySiteId),
    knownSiteIds: Object.freeze(knownSiteIds),
    recordedSiteIds: Object.freeze(sites.filter(site => site.recorded).map(site => site.siteId)),
    reportedSiteIds: Object.freeze(sites.filter(site => site.reported).map(site => site.siteId)),
    chartedDistrictIds: Object.freeze(chartedDistrictIds),
    outingDistrictIds: Object.freeze(DISTRICTS.filter(district => outing.has(district.id)).map(district => district.id)),
    reportedDistrictIds: Object.freeze(reportedDistricts),
    counts: Object.freeze({ total: sites.length, known: knownSiteIds.length, unexplored: sites.length - knownSiteIds.length,
      recorded: recorded.size, reported: reported.size, newlyRecorded: sites.filter(site => site.recorded && !site.reported).length,
      rested: sites.filter(site => site.rested).length, charted: chartedDistrictIds.length, totalDistricts: DISTRICTS.length }),
  });
}

/** Wording only: the production interaction retains its exact availability and
 * refusal reason. Campaign knowledge must neither advertise another first loot
 * nor consume the current outing's rest opportunity. */
export function explorationInteractionPresentationV240(interaction: ExplorationInteractionV232 | null,
  knowledge: ExplorationKnowledgeV240 | null): ExplorationInteractionV232 | null {
  if (!interaction || !knowledge?.bySiteId[interaction.site.id]?.known || interaction.site.kind === 'camp') return interaction;
  const action = interaction.site.kind === 'cache' ? 'Consulter la cache'
    : interaction.site.kind === 'archive' ? 'Relire la mémoire' : 'Relire le relevé';
  return { ...interaction, action };
}

export interface ExplorationFeedbackV240 {
  siteId: string;
  kind: ExplorationKindV232;
  x: number;
  y: number;
  label: string;
  tick: number;
  action: 'recorded' | 'rested' | 'reread';
}

/** Shared Canvas/DOM confirmation. It describes the accepted gesture, never
 * promises a gain; a previously reported site is presented as a consultation. */
export function explorationFeedbackLabelV240(feedback: ExplorationFeedbackV240,
  knowledge?: ExplorationKnowledgeV240 | null): string {
  if (feedback.action === 'rested') return 'Halte utilisée';
  if (feedback.kind === 'camp') return 'Halte consultée';
  const consulted = feedback.action === 'reread' || knowledge?.bySiteId[feedback.siteId]?.reported === true;
  if (feedback.kind === 'cache') return consulted ? 'Cache consultée' : 'Cache fouillée';
  if (feedback.kind === 'archive') return consulted ? 'Mémoire relue' : 'Mémoire honorée';
  return consulted ? 'Relevé consulté' : 'Paysage relevé';
}

/** Derive one local visual signal from one accepted production step. Camp
 * refusals also use a rest event, so text/event type alone is insufficient:
 * an actual new rested-site entry is required. No replay or restored snapshot
 * is advanced here, and a held interaction without an event produces nothing. */
export function explorationFeedbackV240(before: ExplorationKnowledgeStateV240 & { tick: number },
  after: ExplorationKnowledgeStateV240 & { tick: number }, events: readonly OpenEventV225[]): ExplorationFeedbackV240 | null {
  if (!active(before) || !active(after) || !Number.isSafeInteger(before.tick) || after.tick !== before.tick + 1) return null;
  const discovered = catalogued(after.discovered, SITE_IDS);
  const make = (siteId: string, action: ExplorationFeedbackV240['action']): ExplorationFeedbackV240 | null => {
    const site = explorationSiteV232(siteId);
    return site && discovered.has(siteId) ? Object.freeze({ siteId, kind: site.kind, x: site.x, y: site.y,
      label: site.label, tick: after.tick, action }) : null;
  };
  if (events.some(event => event.type === 'rest')) {
    const previous = catalogued(before.exploration?.restedSites ?? [], SITE_IDS);
    const current = catalogued(after.exploration?.restedSites ?? [], SITE_IDS);
    for (const site of SITES) if (site.kind === 'camp' && current.has(site.id) && !previous.has(site.id)) {
      const feedback = make(site.id, 'rested'); if (feedback) return feedback;
    }
  }
  for (const event of events) if (event.type === 'poi' && SITE_IDS.has(event.poi)) {
    const feedback = make(event.poi, before.discovered.includes(event.poi) ? 'reread' : 'recorded');
    if (feedback) return feedback;
  }
  return null;
}
