/** V245 regional stories. Narrative data never certifies a field action: native
 * positions, continuous inputs and the hunt combat receipts drive every act. */
import type { SaveGame } from '../types';
import type { OpenWorldStateV225, OpenTravelInputV232, OpenEventV225 } from './homeworldOpenWorldV225';
import type { HomeworldRegionIdV68 } from './homeworldRegionsV68';
import type { RegionalQuestDefinitionV245, RegionalQuestStageV245, RegionalQuestActivityV245, RegionalQuestChoiceV245, RegionalQuestDialogueLineV245, RegionalQuestContactRoleV245 } from './homeworldQuestTypesV245';
import { HOMEWORLD_QUESTS_V245, regionalQuestByIdV245, regionalQuestsForV245 } from './homeworldQuestCatalogueV245';
import { instanceEntrancesV241, instanceZoneV241, activeInstanceZoneV241, instanceCollisionV241 } from './homeworldInstancesV241';
import { roadNetworkCollisionV237 } from './homeworldRoadNetworkV237';
import { terrainRegionV231 } from './homeworldTerrainV231';
import { eliteZoneV242, eliteTerrainAtV242 } from './homeworldEliteZonesV242';
import { eliteAccessV242, hasHuntThreatV242, type HuntEnemySpawnV242 } from './homeworldHuntsV242';
import { regionalHazardAtV243 } from './homeworldRegionalCombatV243';
import { parkedTransportCollisionV238 } from './homeworldTraversalParkingV238';
import { questPointPoolV244, normalizeQuestCampaignV244 } from './homeworldQuestsV244';
import { regionalQuestByIdV244 } from './homeworldQuestCatalogueV244';

export interface RegionalQuestProgressV245 { stage: number; choices: Record<string, string>; encounterKills: string[]; dialogueLine: number }
export interface RegionalQuestSetupV245 { owner: string; progress: Record<string, RegionalQuestProgressV245>; completed: string[]; legacyCompleted: string[] }
export interface RegionalQuestCampaignV245 extends RegionalQuestSetupV245 { version: 245; settledRuns: string[] }
export interface RegionalQuestStudyV245 { key: string; ticks: number; x: number; y: number; health: number }
export interface RegionalQuestSpeechV245 { questId: string; stageId: string; speaker: 'hunter' | 'contact'; name: string; text: string; tick: number }
export interface RegionalQuestCommentaryV245 { questId: string; stageId: string; text: string; tick: number }
export interface RegionalQuestsStateV245 {
  version: 245; setup: RegionalQuestSetupV245; progress: Record<string, RegionalQuestProgressV245>;
  study: RegionalQuestStudyV245 | null; releaseRequired: boolean; choiceHeld: number; log: string;
  lastSpeech: RegionalQuestSpeechV245 | null; lastCommentary: RegionalQuestCommentaryV245 | null;
}
export interface RegionalQuestSiteV245 {
  id: string; questId: string; stageId: string; regionId: HomeworldRegionIdV68;
  zoneId: string | null; x: number; y: number; label: string;
  activity: RegionalQuestActivityV245; discovered: boolean;
}
export interface RegionalQuestInteractionV245 {
  quest: RegionalQuestDefinitionV245; stage: RegionalQuestStageV245; site: RegionalQuestSiteV245;
  ready: boolean; reason: string | null; ticks: number; totalTicks: number; choices: readonly RegionalQuestChoiceV245[];
  dialogueLine: number; lastDialogue: RegionalQuestDialogueLineV245 | null; encounterKills: number;
}
export interface RegionalQuestHistoryV245 { stageId: string; title: string; revelation: string; commentary: string;
  dialogue: RegionalQuestDialogueLineV245[]; choice?: RegionalQuestChoiceV245 }
export interface RegionalQuestJournalEntryV245 {
  quest: RegionalQuestDefinitionV245; stage: RegionalQuestStageV245 | null; site: RegionalQuestSiteV245 | null;
  status: 'active' | 'ready' | 'claimed' | 'legacy'; completedActs: number; choices: Record<string, string>; flags: string[];
  encounterKills: string[]; dialogueLine: number; history: RegionalQuestHistoryV245[];
}
export interface RegionalQuestContactSiteV245 { id: string; name: string; role: string; visualRole: RegionalQuestContactRoleV245;
  regionId: HomeworldRegionIdV68; zoneId: string; x: number; y: number; questIds: string[] }
const distance = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
  && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const strings = (v: unknown, max: number): v is string[] => Array.isArray(v) && v.length <= max && v.every(x => typeof x === 'string') && new Set(v).size === v.length;
const ownerValid = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v.length <= 160 && !/[\u0000-\u001f]/.test(v);
const emptyProgress = (): RegionalQuestProgressV245 => ({ stage: 0, choices: {}, encounterKills: [], dialogueLine: 0 });
const cloneProgress = (progress: Record<string, RegionalQuestProgressV245>) => Object.fromEntries(Object.entries(progress).map(([id, p]) => [id, { stage: p.stage, choices: { ...p.choices }, encounterKills: [...p.encounterKills], dialogueLine: p.dialogueLine }]));
const copySetup = (setup: RegionalQuestSetupV245): RegionalQuestSetupV245 => ({ owner: setup.owner, progress: cloneProgress(setup.progress), completed: [...setup.completed], legacyCompleted: [...setup.legacyCompleted] });
const validLegacy = (v: unknown): v is string[] => strings(v, 200) && v.every(id => !!regionalQuestByIdV244(id) && !!regionalQuestByIdV245(id));

/** Choices must belong to completed choice acts. A new stage cannot be forged
 * by adding a future choice or omitting a chapter's prerequisite. */
export function validQuestSetupV245(value: unknown): value is RegionalQuestSetupV245 {
  if (!record(value) || !exact(value, ['owner', 'progress', 'completed', 'legacyCompleted']) || !ownerValid(value.owner)
    || !record(value.progress) || Object.keys(value.progress).length > HOMEWORLD_QUESTS_V245.length
    || !strings(value.completed, HOMEWORLD_QUESTS_V245.length) || !validLegacy(value.legacyCompleted)) return false;
  const progress = value.progress;
  for (const [id, raw] of Object.entries(progress)) {
    const quest = regionalQuestByIdV245(id);
    if (!quest || !record(raw) || !exact(raw, ['stage', 'choices', 'encounterKills', 'dialogueLine']) || !Number.isInteger(raw.stage)
      || (raw.stage as number) < 0 || (raw.stage as number) > quest.stages.length || !record(raw.choices)
      || !strings(raw.encounterKills, 3) || !Number.isInteger(raw.dialogueLine) || (raw.dialogueLine as number) < 0) return false;
    const choiceStages = quest.stages.slice(0, raw.stage as number).filter(s => s.activity === 'choose');
    if (Object.keys(raw.choices).length !== choiceStages.length || !choiceStages.every(s => s.choices?.some(c => c.id === (raw.choices as Record<string, unknown>)[s.id]))) return false;
    if (!quest.prerequisites.every(prerequisite => {
      const prior = progress[prerequisite], definition = regionalQuestByIdV245(prerequisite);
      return (value.legacyCompleted as string[]).includes(prerequisite) || definition && record(prior) && prior.stage === definition.stages.length;
    })) return false;
    const current = effectiveQuestStageV245(quest, raw as unknown as RegionalQuestProgressV245);
    const ids = current?.activity === 'hunt' ? questEncounterEnemyIdsV245(quest, current) : [];
    if (!raw.encounterKills.every(id => ids.includes(id)) || raw.encounterKills.length >= ids.length && raw.encounterKills.length > 0) return false;
    const lines = current?.dialogue?.length ?? 0;
    if (raw.dialogueLine !== 0 && (!lines || (raw.dialogueLine as number) >= lines)) return false;
  }
  return value.completed.every(id => {
    const quest = regionalQuestByIdV245(id), p = progress[id];
    return !!quest && record(p) && p.stage === quest.stages.length;
  });
}
export function emptyQuestCampaignV245(owner: string, legacyCompleted: readonly string[] = []): RegionalQuestCampaignV245 {
  return { version: 245, owner, progress: {}, completed: [], legacyCompleted: [...legacyCompleted], settledRuns: [] };
}
export function normalizeQuestCampaignV245(value: unknown, owner: string): RegionalQuestCampaignV245 | undefined {
  if (!record(value) || !exact(value, ['version', 'owner', 'progress', 'completed', 'legacyCompleted', 'settledRuns']) || value.version !== 245 || value.owner !== owner
    || !strings(value.settledRuns, 200) || !value.settledRuns.every(id => /^[\w-]{8,64}$/.test(id))) return undefined;
  const setup = { owner: value.owner, progress: value.progress, completed: value.completed, legacyCompleted: value.legacyCompleted };
  if (!validQuestSetupV245(setup)) return undefined;
  return { version: 245, ...copySetup(setup), settledRuns: [...value.settledRuns] };
}
export function questSetupFromSaveV245(save: Pick<SaveGame, 'createdAt' | 'homeworldQuestsV244' | 'homeworldQuestsV245'>): RegionalQuestSetupV245 {
  const campaign = normalizeQuestCampaignV245(save.homeworldQuestsV245, save.createdAt) ?? emptyQuestCampaignV245(save.createdAt);
  const legacy = normalizeQuestCampaignV244(save.homeworldQuestsV244, save.createdAt)?.completed ?? [];
  return { owner: campaign.owner, progress: cloneProgress(campaign.progress), completed: [...campaign.completed],
    legacyCompleted: [...new Set([...campaign.legacyCompleted, ...legacy])].sort() };
}
export function createQuestsV245(setup: RegionalQuestSetupV245): RegionalQuestsStateV245 {
  if (!validQuestSetupV245(setup)) throw new TypeError('V245: invalid quest departure');
  return { version: 245, setup: copySetup(setup), progress: cloneProgress(setup.progress), study: null, releaseRequired: false, choiceHeld: 0, log: '', lastSpeech: null, lastCommentary: null };
}
export function effectiveQuestStageV245(quest: RegionalQuestDefinitionV245, progress?: RegionalQuestProgressV245): RegionalQuestStageV245 | null {
  const index = progress?.stage ?? 0, stage = quest.stages[index];
  if (!stage) return null;
  const previous = quest.stages[index - 1], selected = previous?.activity === 'choose'
    ? previous.choices?.find(c => c.id === progress?.choices[previous.id]) : undefined;
  if (!selected) return stage;
  const effective = { ...stage, activity: selected.nextActivity, objective: selected.nextObjective,
    commentary: selected.nextCommentary ?? stage.commentary };
  delete effective.encounter; delete effective.dialogue;
  if (selected.nextActivity === 'hunt') effective.encounter = selected.nextEncounter;
  return effective;
}
export function questFlagsV245(quest: RegionalQuestDefinitionV245, progress: RegionalQuestProgressV245): string[] {
  return quest.stages.flatMap(stage => stage.choices?.filter(c => c.id === progress.choices[stage.id]).map(c => c.flag) ?? []);
}

type Point = { x: number; y: number };
function stageZoneId(quest: RegionalQuestDefinitionV245, stage: RegionalQuestStageV245): string | null {
  return stage.location === 'surface' ? null : stage.location === 'upper' ? `cave-${quest.regionId}-upper`
    : stage.location === 'deep' ? `cave-${quest.regionId}-lower` : stage.location === 'elite' ? `elite-${quest.regionId}`
      : instanceEntrancesV241().find(e => e.kind === 'clan-hall' && e.region === quest.regionId)!.zoneId;
}
function contactPoint(quest: RegionalQuestDefinitionV245): Point & { zoneId: string; id: string } {
  const zoneId = instanceEntrancesV241().find(e => e.kind === 'clan-hall' && e.region === quest.regionId)!.zoneId;
  const names = [...new Set(regionalQuestsForV245(quest.regionId).map(q => q.contact.name))].sort();
  const points = questPointPoolV244(quest.regionId, zoneId), index = names.indexOf(quest.contact.name);
  if (index < 0 || names.length > points.length) throw new Error('V245: unsupported hall contact');
  return { ...points[(index + 5 * 23) % points.length], zoneId, id: `${quest.regionId}:${quest.contact.name}` };
}
export function questStageSiteV245(quest: RegionalQuestDefinitionV245, progress?: RegionalQuestProgressV245): RegionalQuestSiteV245 | null {
  const index = progress?.stage ?? 0, stage = effectiveQuestStageV245(quest, progress); if (!stage) return null;
  const zoneId = stageZoneId(quest, stage), candidates = questPointPoolV244(quest.regionId, zoneId);
  const point = stage.activity === 'talk' || stage.activity === 'return' ? contactPoint(quest)
    : candidates[(quest.number - 1 + index * 23) % candidates.length];
  return { ...point, id: quest.id + ':' + stage.id, questId: quest.id, stageId: stage.id, regionId: quest.regionId, zoneId,
    label: stage.activity === 'talk' || stage.activity === 'return' ? quest.contact.name : progress ? stage.title : quest.discovery.kind === 'signal' ? 'Signal interrompu' : quest.discovery.kind === 'witness' ? 'Marque de témoin'
      : quest.discovery.kind === 'remains' ? 'Vestige de chasse' : quest.discovery.kind === 'encounter' ? 'Passage occupé' : 'Piste inhabituelle',
    activity: stage.activity, discovered: !!progress };
}
function prerequisitesMet(quest: RegionalQuestDefinitionV245, state: RegionalQuestsStateV245): boolean {
  return quest.prerequisites.every(id => state.setup.legacyCompleted.includes(id) || state.progress[id]?.stage === regionalQuestByIdV245(id)?.stages.length);
}
export function questSitesForWorldV245(world: OpenWorldStateV225): RegionalQuestSiteV245[] {
  if (world.questVersion !== 245 || !world.questsV245 || !world.huntsV242) return [];
  const zone = activeInstanceZoneV241(world), region = zone?.region ?? terrainRegionV231(world);
  if (!region) return [];
  return regionalQuestsForV245(region).flatMap(quest => {
    if (world.questsV245!.setup.legacyCompleted.includes(quest.id) && !world.questsV245!.progress[quest.id]) return [];
    if (!prerequisitesMet(quest, world.questsV245!) || quest.tier === 'elite' && !eliteAccessV242(world.huntsV242!.progression, region).allowed) return [];
    const site = questStageSiteV245(quest, world.questsV245!.progress[quest.id]);
    return site && site.zoneId === (zone?.id ?? null) ? [site] : [];
  });
}
/** The actual actors drawn in the hall. A discovered contact remains at the
 * same safe anchor while the hunter is away; no radio or invisible speaker. */
export function questContactsForWorldV245(world: OpenWorldStateV225): RegionalQuestContactSiteV245[] {
  const state = world.questsV245, zone = activeInstanceZoneV241(world);
  if (world.questVersion !== 245 || !state || zone?.kind !== 'clan-hall' || !zone.region) return [];
  const contacts = new Map<string, RegionalQuestContactSiteV245>();
  for (const quest of regionalQuestsForV245(zone.region)) {
    if (state.setup.legacyCompleted.includes(quest.id) && !state.progress[quest.id]) continue;
    if (!prerequisitesMet(quest, state) || quest.tier === 'elite' && (!world.huntsV242 || !eliteAccessV242(world.huntsV242.progression, quest.regionId).allowed)) continue;
    if (!state.progress[quest.id] && quest.stages[0]?.activity !== 'talk') continue;
    const point = contactPoint(quest), previous = contacts.get(point.id);
    if (previous) { previous.questIds.push(quest.id); continue; }
    contacts.set(point.id, { ...point, ...quest.contact, regionId: quest.regionId, questIds: [quest.id] });
  }
  return [...contacts.values()];
}
const requiredTicks = (activity: RegionalQuestActivityV245) => activity === 'observe' ? 180 : activity === 'recover' ? 120 : activity === 'inspect' ? 90 : 0;
export function questInteractionForWorldV245(world: OpenWorldStateV225): RegionalQuestInteractionV245 | null {
  const quests = world.questsV245; if (world.questVersion !== 245 || !quests) return null;
  const site = questSitesForWorldV245(world).filter(s => s.activity !== 'hunt' && distance(world, s) <= 260)
    .sort((a, b) => distance(world, a) - distance(world, b)
      || Number(b.activity === 'return') - Number(a.activity === 'return') || Number(b.discovered) - Number(a.discovered) || a.id.localeCompare(b.id))[0];
  if (!site) return null;
  const quest = regionalQuestByIdV245(site.questId)!, stage = effectiveQuestStageV245(quest, quests.progress[quest.id])!, zone = activeInstanceZoneV241(world);
  const collision = (p: Point, radius: number, from?: Point) => (zone ? instanceCollisionV241(zone, p, radius, from)
    : roadNetworkCollisionV237(p, radius, 'foot', from)) || !!world.mobilityV238?.parked
      && (!zone || !!world.instancesV241?.returnPoint?.transportEntered) && parkedTransportCollisionV238(world.mobilityV238.parked, p, radius, from);
  const danger = zone ? hasHuntThreatV242(world.huntsV242, zone.id, world) || !!world.huntsV242 && !!regionalHazardAtV243(world.huntsV242, zone.id, world, collision, 12)
    : Object.values(world.enemies).some(enemy => enemy.hp > 0 && ['warning', 'attack'].includes(enemy.phase) && distance(world, enemy) < 500);
  const contactRequired = stage.activity === 'talk' || stage.activity === 'return';
  const contact = contactRequired ? questContactsForWorldV245(world).find(c => c.questIds.includes(quest.id)) : null;
  const reason = world.health <= 0 ? 'Le chasseur ne peut plus agir.' : world.mode !== 'foot' ? 'Descends pour examiner la piste.'
    : distance(world, site) > 105 ? 'Approche le repère.' : Math.abs(world.speed) > 2 ? 'Immobilise-toi.'
      : collision(site, 5, world) ? 'Rejoins le repère par un passage dégagé.' : danger ? 'Écarte la menace avant de poursuivre.'
        : contactRequired && (!contact || contact.zoneId !== zone?.id || distance(world, contact) > 105) ? 'Rejoins ton interlocuteur dans le hall.'
        : quests.releaseRequired ? 'Relâche E avant le prochain acte.' : null;
  const progress = quests.progress[quest.id], dialogueLine = progress?.dialogueLine ?? 0;
  return { quest, stage, site, ready: reason === null, reason, ticks: quests.study?.key === site.id ? quests.study.ticks : 0,
    totalTicks: requiredTicks(stage.activity), choices: stage.choices ?? [], dialogueLine,
    lastDialogue: dialogueLine > 0 ? stage.dialogue?.[dialogueLine - 1] ?? null : null, encounterKills: progress?.encounterKills.length ?? 0 };
}
function history(quest: RegionalQuestDefinitionV245, progress: RegionalQuestProgressV245): RegionalQuestHistoryV245[] {
  return quest.stages.slice(0, progress.stage + (progress.dialogueLine > 0 ? 1 : 0)).map((_, index) => {
    const stage = effectiveQuestStageV245(quest, { ...progress, stage: index })!;
    const choice = stage.choices?.find(c => c.id === progress.choices[stage.id]), complete = index < progress.stage;
    return { stageId: stage.id, title: stage.title, revelation: complete ? stage.revelation : '', commentary: complete ? stage.commentary : '',
      dialogue: stage.dialogue?.slice(0, complete ? stage.dialogue.length : progress.dialogueLine).map(line => ({ ...line })) ?? [], ...(choice ? { choice } : {}) };
  });
}
export function questJournalV245(world: OpenWorldStateV225, region?: HomeworldRegionIdV68): RegionalQuestJournalEntryV245[] {
  const state = world.questsV245; if (world.questVersion !== 245 || !state) return [];
  return (region ? regionalQuestsForV245(region) : HOMEWORLD_QUESTS_V245).flatMap<RegionalQuestJournalEntryV245>(quest => {
    const progress = state.progress[quest.id];
    if (!progress) return state.setup.legacyCompleted.includes(quest.id) ? [{ quest, stage: null, site: null, status: 'legacy' as const,
      completedActs: 0, choices: {}, flags: [], encounterKills: [], dialogueLine: 0, history: [] }] : [];
    return [{ quest, stage: effectiveQuestStageV245(quest, progress), site: questStageSiteV245(quest, progress),
      status: state.setup.completed.includes(quest.id) ? 'claimed' as const : progress.stage === quest.stages.length ? 'ready' as const : 'active' as const,
      completedActs: progress.stage, choices: { ...progress.choices }, flags: questFlagsV245(quest, progress),
      encounterKills: [...progress.encounterKills], dialogueLine: progress.dialogueLine, history: history(quest, progress) }];
  });
}
export const questEnemyIdV245 = (site: Pick<RegionalQuestSiteV245, 'zoneId' | 'questId' | 'stageId'>, member: number) => `${site.zoneId}-quest-v245-${site.questId}-${site.stageId}-${member}`;
export function questEncounterEnemyIdsV245(quest: RegionalQuestDefinitionV245, stage: RegionalQuestStageV245): string[] {
  return stage.activity === 'hunt' && stage.encounter ? Array.from({ length: stage.encounter.count }, (_, i) => questEnemyIdV245({ zoneId: stageZoneId(quest, stage), questId: quest.id, stageId: stage.id }, i + 1)) : [];
}
/** Only discovered, reached objectives add native fauna. The nearest roster
 * creates up to three distinct members; existing bodies and reported quarry
 * are never respawned or repositioned by the narrative system. */
export function questEnemySpawnsForWorldV245(world: OpenWorldStateV225): HuntEnemySpawnV242[] {
  const site = questSitesForWorldV245(world).filter(site => site.discovered && site.activity === 'hunt' && site.zoneId && distance(world, site) < 900)
    .sort((a, b) => distance(world, a) - distance(world, b) || a.id.localeCompare(b.id))[0];
  if (!site) return [];
  const quest = regionalQuestByIdV245(site.questId)!, progress = world.questsV245!.progress[quest.id], stage = effectiveQuestStageV245(quest, progress)!;
  const zone = instanceZoneV241(site.zoneId!)!, elite = zone.kind === 'elite-wilds' ? eliteZoneV242(zone.id) : null;
  const existing = world.huntsV242?.zones[site.zoneId!]?.enemies ?? [];
  const points: Point[] = [];
  return questEncounterEnemyIdsV245(quest, stage).filter(id => !progress.encounterKills.includes(id)
    && !existing.some(enemy => enemy.id === id) && !world.huntsV242?.kills.includes(id)).map(id => {
    let point: Point | null = null;
    for (const radius of [0, 100, 180, 260, 340, 420]) {
      for (let a = 0; a < (radius ? 16 : 1); a++) {
        const candidate = { x: site.x + Math.cos(a * Math.PI / 8) * radius, y: site.y + Math.sin(a * Math.PI / 8) * radius };
        if (distance(candidate, zone.spawn) < 340 || distance(candidate, world) < 120 || points.some(other => distance(other, candidate) < 90)
          || instanceCollisionV241(zone, candidate, 30) || instanceCollisionV241(zone, candidate, 25, site)
          || elite && eliteTerrainAtV242(elite, candidate, world.tick).damage > 0) continue;
        point = candidate; break;
      }
      if (point) break;
    }
    if (!point) throw new Error('V245: no reachable space for a quest quarry ' + id);
    points.push(point); return { ...point, id, role: 'guard' as const };
  });
}
export function activeQuestEnemyIdsV245(world: OpenWorldStateV225): string[] {
  return questSitesForWorldV245(world).filter(site => site.discovered && site.activity === 'hunt').flatMap(site => {
    const quest = regionalQuestByIdV245(site.questId)!;
    return questEncounterEnemyIdsV245(quest, effectiveQuestStageV245(quest, world.questsV245!.progress[quest.id])!);
  });
}
export function questEncounterForWorldV245(world: OpenWorldStateV225): {
  quest: RegionalQuestDefinitionV245; stage: RegionalQuestStageV245; site: RegionalQuestSiteV245; kills: number; total: number;
} | null {
  const site = questSitesForWorldV245(world).filter(s => s.discovered && s.activity === 'hunt' && distance(world, s) < 900)
    .sort((a, b) => distance(world, a) - distance(world, b) || a.id.localeCompare(b.id))[0];
  if (!site) return null;
  const quest = regionalQuestByIdV245(site.questId)!, progress = world.questsV245!.progress[quest.id], stage = effectiveQuestStageV245(quest, progress)!;
  return { quest, stage, site, kills: progress.encounterKills.length, total: stage.encounter?.count ?? 0 };
}

/** Exactly one act per simulation step. Holding E through completion cannot
 * consume another quest, a portal or a chapter. */
export function stepQuestsForWorldV245(world: OpenWorldStateV225, input: OpenTravelInputV232, events: OpenEventV225[]): boolean {
  const previous = world.questsV245; if (world.questVersion !== 245 || !previous) return false;
  const state: RegionalQuestsStateV245 = { ...previous, study: previous.study ? { ...previous.study } : null };
  world.questsV245 = state;
  const choice = input.questChoice ?? 0, choicePressed = choice !== 0 && previous.choiceHeld === 0;
  state.choiceHeld = choice;
  if (!input.interact && choice === 0) state.releaseRequired = false;
  const addEvent = (action: 'discovered' | 'examining' | 'interrupted' | 'act' | 'choice' | 'complete' | 'dialogue' | 'take', questId: string, text: string) => {
    state.log = text; world.log = text; events.push({ type: 'quest', action, questId, text });
  };
  const advance = (quest: RegionalQuestDefinitionV245, selected?: RegionalQuestChoiceV245) => {
    const current = state.progress[quest.id] ?? emptyProgress(), stage = effectiveQuestStageV245(quest, current)!;
    const next = { stage: current.stage + 1, choices: { ...current.choices, ...(selected ? { [stage.id]: selected.id } : {}) }, encounterKills: [], dialogueLine: 0 };
    state.progress = { ...state.progress, [quest.id]: next }; state.study = null; state.releaseRequired = true;
    state.lastCommentary = { questId: quest.id, stageId: stage.id, text: stage.commentary, tick: world.tick };
    addEvent(selected ? 'choice' : next.stage === quest.stages.length ? 'complete' : 'act', quest.id,
      selected ? selected.consequence : next.stage === quest.stages.length ? `${quest.title} · ${quest.reward.recognition} Consigne cette sortie pour conserver la reconnaissance.` : stage.revelation);
  };
  if (world.health <= 0) { state.study = null; return false; }
  const sites = questSitesForWorldV245(world);
  for (const site of sites) if (site.discovered && site.activity === 'hunt' && site.zoneId) {
    const quest = regionalQuestByIdV245(site.questId)!, progress = state.progress[quest.id], stage = effectiveQuestStageV245(quest, progress)!;
    const ids = questEncounterEnemyIdsV245(quest, stage), enemies = world.huntsV242?.zones[site.zoneId]?.enemies;
    const earned = ids.filter(id => !progress.encounterKills.includes(id) && world.huntsV242?.kills.includes(id)
      && enemies?.some(enemy => enemy.id === id && enemy.hp === 0 && enemy.phase === 'down'));
    if (earned.length) {
      const next = { ...progress, encounterKills: [...progress.encounterKills, ...earned] };
      state.progress = { ...state.progress, [quest.id]: next };
      addEvent('take', quest.id, `${quest.title} · ${next.encounterKills.length}/${ids.length} prises de cette rencontre.`);
      if (next.encounterKills.length === ids.length) { advance(quest); return !!input.interact || choice !== 0; }
    }
  }
  // A held conversation/action key never leaks into another story, clue or
  // portal. Combat receipts above are independent physical defeats, not E.
  if (state.releaseRequired && (!!input.interact || choice !== 0)) { state.study = null; return true; }
  const interaction = questInteractionForWorldV245(world), near = !!interaction && distance(world, interaction.site) <= 105;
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
    state.progress = { ...state.progress, [interaction.quest.id]: emptyProgress() };
    addEvent('discovered', interaction.quest.id, `${interaction.quest.title} · ${interaction.quest.discovery.text}`);
  }
  if (interaction.stage.activity === 'talk' || interaction.stage.activity === 'return') {
    const progress = state.progress[interaction.quest.id], line = interaction.stage.dialogue?.[progress.dialogueLine];
    if (!line) return true;
    state.lastSpeech = { questId: interaction.quest.id, stageId: interaction.stage.id, ...line,
      name: line.speaker === 'contact' ? interaction.quest.contact.name : 'Le chasseur', tick: world.tick };
    state.progress = { ...state.progress, [interaction.quest.id]: { ...progress, dialogueLine: progress.dialogueLine + 1 } };
    state.study = null; state.releaseRequired = true;
    addEvent('dialogue', interaction.quest.id, `${state.lastSpeech.name} : ${line.text}`);
    if (progress.dialogueLine + 1 === interaction.stage.dialogue!.length) advance(interaction.quest);
    return true;
  }
  if (!state.study) state.study = { key: interaction.site.id, ticks: 0, x: world.x, y: world.y, health: world.health };
  state.study.ticks++;
  if (state.study.ticks === 1) addEvent('examining', interaction.quest.id, interaction.stage.objective);
  if (state.study.ticks >= interaction.totalTicks) advance(interaction.quest);
  return true;
}

/** Called only after the parent transaction has replayed the native input stream.
 * A rescue/death discards new quest progress and can never award the story. */
export function settleQuestsV245(previous: unknown, owner: string, runId: string, quests: RegionalQuestsStateV245,
  outcome: { health: number; returned: boolean; legacyCompleted?: readonly string[] }): { state: RegionalQuestCampaignV245; marksDelta: number; lines: string[] } | null {
  if (!ownerValid(owner) || !/^[\w-]{8,64}$/.test(runId) || !Number.isFinite(outcome.health) || quests.version !== 245 || quests.setup.owner !== owner) return null;
  const campaign = previous === undefined ? emptyQuestCampaignV245(owner) : normalizeQuestCampaignV245(previous, owner);
  if (!campaign || !validQuestSetupV245(quests.setup)) return null;
  if (campaign.settledRuns.includes(runId)) return { state: campaign, marksDelta: 0, lines: [] };
  const legacyCompleted = [...new Set([...campaign.legacyCompleted, ...(outcome.legacyCompleted ?? [])])].sort();
  if (!validLegacy(legacyCompleted)) return null;
  const currentSetup = { owner, progress: campaign.progress, completed: campaign.completed, legacyCompleted };
  if (JSON.stringify(currentSetup) !== JSON.stringify(quests.setup)) return null;
  const candidate = { owner, progress: quests.progress, completed: campaign.completed, legacyCompleted };
  if (!validQuestSetupV245(candidate)) return null;
  const state: RegionalQuestCampaignV245 = { ...campaign, progress: cloneProgress(campaign.progress), completed: [...campaign.completed], legacyCompleted,
    settledRuns: [...campaign.settledRuns, runId].slice(-200) };
  if (!outcome.returned || outcome.health <= 0) return { state, marksDelta: 0, lines: ['Récits de cette sortie non rapportés : les nouveaux actes et choix ne sont pas consignés.'] };
  state.progress = cloneProgress(quests.progress);
  let marksDelta = 0;
  const lines: string[] = [];
  for (const quest of HOMEWORLD_QUESTS_V245) if (state.progress[quest.id]?.stage === quest.stages.length && !state.completed.includes(quest.id)) {
    state.completed.push(quest.id);
    const award = state.legacyCompleted.includes(quest.id) ? 0 : quest.reward.marks;
    marksDelta += award;
    lines.push(`${quest.title} : ${quest.reward.recognition}${award ? ` (+${award} marques).` : ' (engagement déjà reconnu en V244, sans seconde récompense).'}`);
  }
  if (!lines.length && Object.keys(state.progress).length) lines.push('Les actes et choix des récits en cours sont conservés pour une prochaine sortie.');
  return { state, marksDelta, lines };
}
