/** V244 regional stories. Narrative data never certifies a field action: native
 * positions, continuous inputs and the hunt combat receipts drive every act. */
import type { SaveGame } from '../types';
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225 } from './homeworldOpenWorldV225';
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { RegionalQuestDefinitionV244, RegionalQuestStageV244, RegionalQuestActivityV244, RegionalQuestChoiceV244 } from './homeworldQuestTypesV244';
import { HOMEWORLD_QUESTS_V244, regionalQuestByIdV244, regionalQuestsForV244 } from './homeworldQuestCatalogueV244';
import { instanceEntrancesV241, instanceZoneV241, activeInstanceZoneV241, instanceCollisionV241 } from './homeworldInstancesV241';
import { roadNetworkRoutesV237, roadNetworkCollisionV237, sampleRoadTerrainV237 } from './homeworldRoadNetworkV237';
import { terrainRegionV231 } from './homeworldTerrainV231';
import { eliteZoneV242, eliteTerrainAtV242, eliteRouteAccessV242 } from './homeworldEliteZonesV242';
import { eliteAccessV242, hasHuntThreatV242, type HuntEnemySpawnV242 } from './homeworldHuntsV242';
import { regionalHazardAtV243 } from './homeworldRegionalCombatV243';
import { parkedTransportCollisionV238 } from './homeworldTraversalParkingV238';
import { explorationSitesV232 } from './homeworldExplorationV232';

export interface RegionalQuestProgressV244 { stage: number; choices: Record<string, string> }
export interface RegionalQuestSetupV244 { owner: string; progress: Record<string, RegionalQuestProgressV244>; completed: string[] }
export interface RegionalQuestCampaignV244 extends RegionalQuestSetupV244 { version: 244; settledRuns: string[] }
export interface RegionalQuestStudyV244 { key: string; ticks: number; x: number; y: number; health: number }
export interface RegionalQuestsStateV244 {
  version: 244; setup: RegionalQuestSetupV244; progress: Record<string, RegionalQuestProgressV244>;
  study: RegionalQuestStudyV244 | null; releaseRequired: boolean; choiceHeld: number; log: string;
}
export interface RegionalQuestSiteV244 {
  id: string; questId: string; stageId: string; regionId: HomeworldRegionIdV68;
  zoneId: string | null; x: number; y: number; label: string;
  activity: RegionalQuestActivityV244; discovered: boolean;
}
export interface RegionalQuestInteractionV244 {
  quest: RegionalQuestDefinitionV244; stage: RegionalQuestStageV244; site: RegionalQuestSiteV244;
  ready: boolean; reason: string | null; ticks: number; totalTicks: number; choices: readonly RegionalQuestChoiceV244[];
}
export interface RegionalQuestJournalEntryV244 {
  quest: RegionalQuestDefinitionV244; stage: RegionalQuestStageV244 | null; site: RegionalQuestSiteV244 | null;
  status: 'active' | 'ready' | 'claimed'; completedActs: number; choices: Record<string, string>; flags: string[];
}
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const strings = (v: unknown, max: number): v is string[] => Array.isArray(v) && v.length <= max && v.every(x => typeof x === 'string') && new Set(v).size === v.length;
const ownerValid = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 160 && !/[\u0000-\u001f]/.test(v);
const cloneProgress = (progress: Record<string, RegionalQuestProgressV244>) => Object.fromEntries(Object.entries(progress).map(([id, p]) => [id, { stage: p.stage, choices: { ...p.choices } }]));
const copySetup = (setup: RegionalQuestSetupV244): RegionalQuestSetupV244 => ({ owner: setup.owner, progress: cloneProgress(setup.progress), completed: [...setup.completed] });

/** Choices must belong to completed choice acts. A new stage cannot be forged
 * by adding a future choice or omitting a chapter's prerequisite. */
export function validQuestSetupV244(value: unknown): value is RegionalQuestSetupV244 {
  if (!record(value) || !exact(value, ['owner', 'progress', 'completed']) || !ownerValid(value.owner)
    || !record(value.progress) || Object.keys(value.progress).length > HOMEWORLD_QUESTS_V244.length
    || !strings(value.completed, HOMEWORLD_QUESTS_V244.length)) return false;
  const progress = value.progress;
  for (const [id, raw] of Object.entries(progress)) {
    const quest = regionalQuestByIdV244(id);
    if (!quest || !record(raw) || !exact(raw, ['stage', 'choices']) || !Number.isInteger(raw.stage)
      || (raw.stage as number) < 0 || (raw.stage as number) > quest.stages.length || !record(raw.choices)) return false;
    const choiceStages = quest.stages.slice(0, raw.stage as number).filter(s => s.activity === 'choose');
    if (Object.keys(raw.choices).length !== choiceStages.length || !choiceStages.every(s => s.choices?.some(c => c.id === (raw.choices as Record<string, unknown>)[s.id]))) return false;
    if (!quest.prerequisites.every(prerequisite => {
      const prior = progress[prerequisite], definition = regionalQuestByIdV244(prerequisite);
      return definition && record(prior) && prior.stage === definition.stages.length;
    })) return false;
  }
  return value.completed.every(id => {
    const quest = regionalQuestByIdV244(id), p = progress[id];
    return !!quest && record(p) && p.stage === quest.stages.length;
  });
}
export function emptyQuestCampaignV244(owner: string): RegionalQuestCampaignV244 {
  return { version: 244, owner, progress: {}, completed: [], settledRuns: [] };
}
export function normalizeQuestCampaignV244(value: unknown, owner: string): RegionalQuestCampaignV244 | undefined {
  if (!record(value) || !exact(value, ['version', 'owner', 'progress', 'completed', 'settledRuns']) || value.version !== 244 || value.owner !== owner
    || !strings(value.settledRuns, 200) || !value.settledRuns.every(id => /^[\w-]{8,64}$/.test(id))) return undefined;
  const setup = { owner: value.owner, progress: value.progress, completed: value.completed };
  if (!validQuestSetupV244(setup)) return undefined;
  return { version: 244, ...copySetup(setup), settledRuns: [...value.settledRuns] };
}
export function questSetupFromSaveV244(save: Pick<SaveGame, 'createdAt' | 'homeworldQuestsV244'>): RegionalQuestSetupV244 {
  const campaign = normalizeQuestCampaignV244(save.homeworldQuestsV244, save.createdAt) ?? emptyQuestCampaignV244(save.createdAt);
  return { owner: campaign.owner, progress: cloneProgress(campaign.progress), completed: [...campaign.completed] };
}
export function createQuestsV244(setup: RegionalQuestSetupV244): RegionalQuestsStateV244 {
  if (!validQuestSetupV244(setup)) throw new TypeError('V244: invalid quest departure');
  return { version: 244, setup: copySetup(setup), progress: cloneProgress(setup.progress), study: null, releaseRequired: false, choiceHeld: 0, log: '' };
}
export function effectiveQuestStageV244(quest: RegionalQuestDefinitionV244, progress?: RegionalQuestProgressV244): RegionalQuestStageV244 | null {
  const index = progress?.stage ?? 0, stage = quest.stages[index];
  if (!stage) return null;
  const previous = quest.stages[index - 1], selected = previous?.activity === 'choose'
    ? previous.choices?.find(c => c.id === progress?.choices[previous.id]) : undefined;
  return selected ? { ...stage, activity: selected.nextActivity, objective: selected.nextObjective } : stage;
}
export function questFlagsV244(quest: RegionalQuestDefinitionV244, progress: RegionalQuestProgressV244): string[] {
  return quest.stages.flatMap(stage => stage.choices?.filter(c => c.id === progress.choices[stage.id]).map(c => c.flag) ?? []);
}

type Point = { x: number; y: number };
const pointPools = new Map<string, readonly Point[]>();
const along = (points: readonly Point[], offset: number): Point => {
  for (let i = 1; i < points.length; i++) {
    const length = distance(points[i - 1], points[i]);
    if (offset <= length) { const t = length ? offset / length : 0; return { x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
      y: points[i - 1].y + (points[i].y - points[i - 1].y) * t }; }
    offset -= length;
  }
  return { ...points[points.length - 1] };
};
function pool(regionId: HomeworldRegionIdV68, zoneId: string | null): readonly Point[] {
  const key = zoneId ?? 'surface-' + regionId, cached = pointPools.get(key); if (cached) return cached;
  const candidates: Point[] = [], points: Point[] = [];
  const zone = zoneId ? instanceZoneV241(zoneId) : null;
  if (zoneId && !zone) throw new Error('V244: unknown quest zone ' + zoneId);
  const elite = zone?.kind === 'elite-wilds' ? eliteZoneV242(zone.id) : null;
  if (!zone || elite) {
    const routes = elite ? elite.routes : roadNetworkRoutesV237().filter(r => r.regions.includes(regionId) && r.allowedModes.includes('foot'));
    for (const route of routes) {
      const length = route.points.slice(1).reduce((sum, p, i) => sum + distance(route.points[i], p), 0);
      for (let d = 430; d < length - 250; d += elite ? 620 : 530) candidates.push(along(route.points, d));
    }
  } else {
    for (const floor of zone.floors) for (let y = floor.y + 110; y < floor.y + floor.height - 70; y += 220)
      for (let x = floor.x + 110; x < floor.x + floor.width - 70; x += 220) candidates.push({ x, y });
  }
  const entrances = !zone ? instanceEntrancesV241({ huntsVersion: 242 }) : [];
  const oldSites = !zone ? explorationSitesV232(regionId) : [];
  for (const p of candidates) {
    if (points.some(other => distance(p, other) < 210)) continue;
    if (zone) {
      if (instanceCollisionV241(zone, p, 45) || distance(p, zone.spawn) < 380
        || [...zone.portals, ...zone.features].some(other => distance(p, other) < 240)) continue;
      if (elite && (eliteTerrainAtV242(elite, p, 0).damage > 0 || eliteRouteAccessV242(elite, p, 'foot', 45).blocked)) continue;
    } else if (terrainRegionV231(p) !== regionId
      || Array.from({ length: 8 }, (_, i) => ({ x: p.x + Math.cos(i * Math.PI / 4) * 150, y: p.y + Math.sin(i * Math.PI / 4) * 150 }))
        .some(nearby => terrainRegionV231(nearby) !== regionId)
      || roadNetworkCollisionV237(p, 45, 'foot') || sampleRoadTerrainV237(p).damage > 0
      || entrances.some(other => distance(p, other) < 340 || distance(p, other.approach) < 250)
      || oldSites.some(other => distance(p, other) < 260)) continue;
    points.push(Object.freeze(p));
  }
  if (points.length < 20) throw new Error('V244: fewer than twenty supported quest points in ' + key + ' (' + points.length + ')');
  pointPools.set(key, Object.freeze(points)); return points;
}
/** Geometry only: later content revisions share these proven walkable anchors.
 * No historical catalogue, command or stage rule is changed by this export. */
export { pool as questPointPoolV244 };
export function questStageSiteV244(quest: RegionalQuestDefinitionV244, progress?: RegionalQuestProgressV244): RegionalQuestSiteV244 | null {
  const index = progress?.stage ?? 0, stage = effectiveQuestStageV244(quest, progress); if (!stage) return null;
  const zoneId = stage.location === 'surface' ? null : stage.location === 'upper' ? `cave-${quest.regionId}-upper`
    : stage.location === 'deep' ? `cave-${quest.regionId}-lower` : stage.location === 'elite' ? `elite-${quest.regionId}`
      : instanceEntrancesV241().find(e => e.kind === 'clan-hall' && e.region === quest.regionId)!.zoneId;
  // The regional hall keeps one reception point per story irrespective of its
  // number of acts. Two simultaneous returns cannot cover the same contact.
  const candidates = pool(quest.regionId, zoneId), offset = stage.activity === 'return' ? 5 * 23 : index * 23;
  const point = candidates[(quest.number - 1 + offset) % candidates.length];
  return { ...point, id: quest.id + ':' + stage.id, questId: quest.id, stageId: stage.id, regionId: quest.regionId, zoneId,
    label: progress ? stage.title : quest.discovery.kind === 'signal' ? 'Signal interrompu' : quest.discovery.kind === 'witness' ? 'Marque de témoin'
      : quest.discovery.kind === 'remains' ? 'Vestige de chasse' : quest.discovery.kind === 'encounter' ? 'Passage occupé' : 'Piste inhabituelle',
    activity: stage.activity, discovered: !!progress };
}
function prerequisitesMet(quest: RegionalQuestDefinitionV244, state: RegionalQuestsStateV244): boolean {
  return quest.prerequisites.every(id => state.progress[id]?.stage === regionalQuestByIdV244(id)?.stages.length);
}
export function questSitesForWorldV244(world: OpenWorldStateV225): RegionalQuestSiteV244[] {
  if (world.questVersion !== 244 || !world.questsV244 || !world.huntsV242) return [];
  const zone = activeInstanceZoneV241(world), region = zone?.region ?? terrainRegionV231(world);
  if (!region) return [];
  return regionalQuestsForV244(region).flatMap(quest => {
    if (!prerequisitesMet(quest, world.questsV244!) || quest.tier === 'elite' && !eliteAccessV242(world.huntsV242!.progression, region).allowed) return [];
    const site = questStageSiteV244(quest, world.questsV244!.progress[quest.id]);
    return site && site.zoneId === (zone?.id ?? null) ? [site] : [];
  });
}
const requiredTicks = (activity: RegionalQuestActivityV244) => activity === 'observe' ? 180 : activity === 'recover' ? 120 : activity === 'return' ? 60 : activity === 'inspect' ? 90 : 0;
export function questInteractionForWorldV244(world: OpenWorldStateV225): RegionalQuestInteractionV244 | null {
  const quests = world.questsV244; if (world.questVersion !== 244 || !quests) return null;
  const site = questSitesForWorldV244(world).filter(s => s.activity !== 'hunt' && distance(world, s) <= 260)
    .sort((a, b) => distance(world, a) - distance(world, b) || a.id.localeCompare(b.id))[0];
  if (!site) return null;
  const quest = regionalQuestByIdV244(site.questId)!, stage = effectiveQuestStageV244(quest, quests.progress[quest.id])!, zone = activeInstanceZoneV241(world);
  const collision = (p: Point, radius: number, from?: Point) => (zone ? instanceCollisionV241(zone, p, radius, from)
    : roadNetworkCollisionV237(p, radius, 'foot', from)) || !!world.mobilityV238?.parked
      && (!zone || !!world.instancesV241?.returnPoint?.transportEntered) && parkedTransportCollisionV238(world.mobilityV238.parked, p, radius, from);
  const danger = zone ? hasHuntThreatV242(world.huntsV242, zone.id, world) || !!world.huntsV242 && !!regionalHazardAtV243(world.huntsV242, zone.id, world, collision, 12)
    : Object.values(world.enemies).some(enemy => enemy.hp > 0 && ['warning', 'attack'].includes(enemy.phase) && distance(world, enemy) < 500);
  const reason = world.health <= 0 ? 'Le chasseur ne peut plus agir.' : world.mode !== 'foot' ? 'Descends pour examiner la piste.'
    : distance(world, site) > 105 ? 'Approche le repère.' : Math.abs(world.speed) > 2 ? 'Immobilise-toi.'
      : collision(site, 5, world) ? 'Rejoins le repère par un passage dégagé.' : danger ? 'Écarte la menace avant de poursuivre.'
        : quests.releaseRequired ? 'Relâche E avant le prochain acte.' : null;
  return { quest, stage, site, ready: reason === null, reason, ticks: quests.study?.key === site.id ? quests.study.ticks : 0,
    totalTicks: requiredTicks(stage.activity), choices: stage.choices ?? [] };
}
export function questJournalV244(world: OpenWorldStateV225, region?: HomeworldRegionIdV68): RegionalQuestJournalEntryV244[] {
  const state = world.questsV244; if (world.questVersion !== 244 || !state) return [];
  return (region ? regionalQuestsForV244(region) : HOMEWORLD_QUESTS_V244).flatMap(quest => {
    const progress = state.progress[quest.id]; if (!progress) return [];
    return [{ quest, stage: effectiveQuestStageV244(quest, progress), site: questStageSiteV244(quest, progress),
      status: state.setup.completed.includes(quest.id) ? 'claimed' as const : progress.stage === quest.stages.length ? 'ready' as const : 'active' as const,
      completedActs: progress.stage, choices: { ...progress.choices }, flags: questFlagsV244(quest, progress) }];
  });
}
export const questEnemyIdV244 = (site: RegionalQuestSiteV244) => `${site.zoneId}-quest-${site.questId}-${site.stageId}`;
/** Only objectives actually discovered and reached can add a native hostile.
 * One distinct enemy per act prevents earlier kills from skipping a new story. */
export function questEnemySpawnsForWorldV244(world: OpenWorldStateV225): HuntEnemySpawnV242[] {
  return questSitesForWorldV244(world).filter(site => site.discovered && site.activity === 'hunt' && site.zoneId && distance(world, site) < 900)
    .map(site => ({ x: site.x, y: site.y, id: questEnemyIdV244(site), role: 'guard' as const }));
}
export function activeQuestEnemyIdsV244(world: OpenWorldStateV225): string[] {
  return questSitesForWorldV244(world).filter(site => site.discovered && site.activity === 'hunt').map(questEnemyIdV244);
}

/** Exactly one act per simulation step. Holding E through completion cannot
 * consume another quest, a portal or a chapter. */
export function stepQuestsForWorldV244(world: OpenWorldStateV225, input: OpenTravelInputV232, events: OpenEventV225[]): boolean {
  const previous = world.questsV244; if (world.questVersion !== 244 || !previous) return false;
  const state: RegionalQuestsStateV244 = { ...previous, study: previous.study ? { ...previous.study } : null };
  world.questsV244 = state;
  const choice = input.questChoice ?? 0, choicePressed = choice !== 0 && previous.choiceHeld === 0;
  state.choiceHeld = choice;
  if (!input.interact && choice === 0) state.releaseRequired = false;
  const addEvent = (action: 'discovered' | 'examining' | 'interrupted' | 'act' | 'choice' | 'complete', questId: string, text: string) => {
    state.log = text; world.log = text; events.push({ type: 'quest', action, questId, text });
  };
  const advance = (quest: RegionalQuestDefinitionV244, selected?: RegionalQuestChoiceV244) => {
    const current = state.progress[quest.id] ?? { stage: 0, choices: {} }, stage = effectiveQuestStageV244(quest, current)!;
    const next = { stage: current.stage + 1, choices: { ...current.choices, ...(selected ? { [stage.id]: selected.id } : {}) } };
    state.progress = { ...state.progress, [quest.id]: next }; state.study = null; state.releaseRequired = true;
    addEvent(selected ? 'choice' : next.stage === quest.stages.length ? 'complete' : 'act', quest.id,
      selected ? selected.consequence : next.stage === quest.stages.length ? `${quest.title} · ${quest.reward.recognition} Consigne cette sortie pour conserver la reconnaissance.` : stage.revelation);
  };
  if (world.health <= 0) { state.study = null; return false; }
  // The key remains owned even after the completed point disappears from the
  // nearby list. Walking onto a portal or a V243 clue with E still held must
  // never turn that same hold into a second interaction.
  if (state.releaseRequired && (!!input.interact || choice !== 0)) { state.study = null; return true; }
  const sites = questSitesForWorldV244(world);
  for (const site of sites) if (site.discovered && site.activity === 'hunt' && site.zoneId) {
    const id = questEnemyIdV244(site), enemy = world.huntsV242?.zones[site.zoneId]?.enemies.find(e => e.id === id);
    if (enemy?.hp === 0 && enemy.phase === 'down' && world.huntsV242?.kills.includes(id)) {
      advance(regionalQuestByIdV244(site.questId)!); return !!input.interact || choice !== 0;
    }
  }
  const interaction = questInteractionForWorldV244(world), near = !!interaction && distance(world, interaction.site) <= 105;
  const disturbed = !!input.toggleMobility || !!input.melee || !!input.ranged || !!input.dodge || events.some(e => e.type === 'hit' || e.type === 'enemy-down');
  const continuous = !state.study || interaction?.site.id === state.study.key && distance(world, state.study) <= 4 && world.health >= state.study.health;
  if (!interaction?.ready || disturbed || !continuous || !input.interact && interaction.stage.activity !== 'choose') {
    if (state.study) addEvent('interrupted', interaction?.quest.id ?? '', 'Examen interrompu. Les actes déjà accomplis restent dans le carnet de cette sortie.');
    state.study = null;
    return near && (!!input.interact || choice !== 0);
  }
  if (interaction.stage.activity === 'choose') {
    if (choicePressed) {
      const selected = interaction.choices[choice - 1];
      if (selected) advance(interaction.quest, selected);
    }
    return near && (!!input.interact || choice !== 0);
  }
  if (!state.progress[interaction.quest.id]) {
    state.progress = { ...state.progress, [interaction.quest.id]: { stage: 0, choices: {} } };
    addEvent('discovered', interaction.quest.id, `${interaction.quest.title} · ${interaction.quest.discovery.text}`);
  }
  if (!state.study) state.study = { key: interaction.site.id, ticks: 0, x: world.x, y: world.y, health: world.health };
  state.study.ticks++;
  if (state.study.ticks === 1) addEvent('examining', interaction.quest.id, interaction.stage.objective);
  if (state.study.ticks >= interaction.totalTicks) advance(interaction.quest);
  return true;
}

/** Called only after the parent transaction has replayed the native input stream.
 * A rescue/death discards new quest progress and can never award the story. */
export function settleQuestsV244(previous: unknown, owner: string, runId: string, quests: RegionalQuestsStateV244,
  outcome: { health: number; returned: boolean }): { state: RegionalQuestCampaignV244; marksDelta: number; lines: string[] } | null {
  if (!ownerValid(owner) || !/^[\w-]{8,64}$/.test(runId) || !Number.isFinite(outcome.health) || quests.version !== 244 || quests.setup.owner !== owner) return null;
  const campaign = previous === undefined ? emptyQuestCampaignV244(owner) : normalizeQuestCampaignV244(previous, owner);
  if (!campaign || !validQuestSetupV244(quests.setup)) return null;
  if (campaign.settledRuns.includes(runId)) return { state: campaign, marksDelta: 0, lines: [] };
  const currentSetup = { owner, progress: campaign.progress, completed: campaign.completed };
  if (JSON.stringify(currentSetup) !== JSON.stringify(quests.setup)) return null;
  const candidate = { owner, progress: quests.progress, completed: campaign.completed };
  if (!validQuestSetupV244(candidate)) return null;
  const state: RegionalQuestCampaignV244 = { ...campaign, progress: cloneProgress(campaign.progress), completed: [...campaign.completed],
    settledRuns: [...campaign.settledRuns, runId].slice(-200) };
  if (!outcome.returned || outcome.health <= 0) return { state, marksDelta: 0, lines: ['Récits de cette sortie non rapportés : les nouveaux actes et choix ne sont pas consignés.'] };
  state.progress = cloneProgress(quests.progress);
  let marksDelta = 0;
  const lines: string[] = [];
  for (const quest of HOMEWORLD_QUESTS_V244) if (state.progress[quest.id]?.stage === quest.stages.length && !state.completed.includes(quest.id)) {
    state.completed.push(quest.id); marksDelta += quest.reward.marks; lines.push(`${quest.title} : ${quest.reward.recognition} (+${quest.reward.marks} marques).`);
  }
  if (!lines.length && Object.keys(state.progress).length) lines.push('Les actes et choix des récits en cours sont conservés pour une prochaine sortie.');
  return { state, marksDelta, lines };
}
