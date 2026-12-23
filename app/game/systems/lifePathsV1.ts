import type { SaveGame } from '../types';
import { getChronicleRank, getChronicleFunctions, chronicleRankAtLeast, CHRONICLE_RANK_LABELS } from './clanChronicle';
import { getHunterSocialStandingV1 } from './hunterSocialStandingV1';
import { originV151 } from './originsV151';
import { conquestReceiptR2M037 } from './warConquestR2M037';
import { inspectCompanionResidence } from './companionResidence';
import { normalizeHeritageV152 } from './heritageV152';
import { normalizeClanLeaderV212 } from './clanLeaderV212';
import { activeLifeActivitiesV2 } from './lifeActivitiesV2';
import { inspectApprenticeMentorshipV2, apprenticeTrustV2 } from './apprenticeMentorshipV2';
import { apprenticeProfileV2 } from './apprenticeRosterV2';
import { apprenticeLifeReadoutV8 } from './apprenticeLifeReadoutV8';
import { birthClanV2 } from './birthClansV2';
import { LIFE_PATHS_V1, LIFE_PATH_MISSIONS_V1, lifePathMissionV1, type LifePathIdV1, type LifePathMissionV1 } from './lifePathContentV1';
export { LIFE_PATHS_V1, LIFE_PATH_MISSIONS_V1, LIFE_PATH_IDS_V1, lifePathMissionV1 } from './lifePathContentV1';
export type { LifePathIdV1, LifePathMissionV1 } from './lifePathContentV1';

/** Titles, justice, cadets, rites and property keep their existing owners.
 * This additive journal records only the new career operations. */
export const LIFE_FIELD_ACTIONS_V1 = ['up', 'down', 'left', 'right', 'interact', 'wait', 'extract'] as const;
export type LifeFieldActionV1 = typeof LIFE_FIELD_ACTIONS_V1[number];
export const LIFE_FIELD_TURN_LIMIT_V1 = 96;
export interface LifeFieldRunV1 {
  x: number; y: number; turn: number; health: number; done: string[];
  phase: 'field' | 'complete' | 'failed'; log: string; history: LifeFieldActionV1[];
}
export type LifePathCommandV1 =
  | { type: 'start'; missionId: string; expectedRevision: number }
  | { type: 'field'; action: LifeFieldActionV1; expectedRevision: number }
  | { type: 'abandon' | 'settle'; expectedRevision: number }
  | { type: 'federate'; name: string; expectedRevision: number }
  | { type: 'retire'; acknowledge: true; expectedRevision: number };
export interface LifePathReceiptV1 { missionId: string; history: LifeFieldActionV1[] }
export interface LifePathsStateV1 {
  version: 1; ownerCreatedAt: string; revision: number;
  completed: LifePathReceiptV1[]; active: LifePathReceiptV1 | null;
  failureCounts: Record<string, number>; federationName: string | null;
  retirement: { testamentId: string; at: string } | null;
  /** One-step validation at the existing save transaction boundary. */
  lastCommand: LifePathCommandV1;
}
export type LifePathResultV1 = { ok: true; state: LifePathsStateV1; message: string } | { ok: false; message: string };
const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const exact = (v: Record<string, unknown>, keys: readonly string[]) => Object.keys(v).length === keys.length && keys.every(k => Object.hasOwn(v, k));
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 && v < Number.MAX_SAFE_INTEGER;
const date = (v: unknown): v is string => typeof v === 'string' && v.length <= 64 && /^\d{4}-\d{2}-\d{2}T/.test(v) && Number.isFinite(Date.parse(v));
const isAction = (v: unknown): v is LifeFieldActionV1 => LIFE_FIELD_ACTIONS_V1.some(action => action === v);
const cleanName = (v: string) => v.normalize('NFC').replace(/[^\p{L}\p{N}’' -]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
const refuse = (message: string): LifePathResultV1 => ({ ok: false, message });

export function lifeFieldStartV1(mission: LifePathMissionV1): LifeFieldRunV1 {
  return { ...mission.start, turn: 0, health: 4, done: [], phase: 'field', log: mission.brief, history: [] };
}
/** Invalid inputs never advance time or become replayable proof. */
export function lifeFieldStepV1(mission: LifePathMissionV1, prior: LifeFieldRunV1, action: LifeFieldActionV1): LifeFieldRunV1 | null {
  if (!isAction(action) || prior.phase !== 'field' || prior.history.length >= LIFE_FIELD_TURN_LIMIT_V1) return null;
  const next = { ...prior, done: [...prior.done], history: [...prior.history, action], turn: prior.turn + 1, log: '' };
  if (action === 'extract') {
    if (prior.x !== mission.exit.x || prior.y !== mission.exit.y || !mission.objectives.every(o => prior.done.includes(o.id))) return null;
    next.phase = 'complete'; next.log = 'Retour confirmé. Présente le compte rendu pour inscrire cette opération.';
    return next;
  }
  if (action === 'interact') {
    const objective = mission.objectives.find(o => !prior.done.includes(o.id));
    if (!objective || Math.abs(objective.x - prior.x) + Math.abs(objective.y - prior.y) > 1) return null;
    next.done.push(objective.id); next.log = objective.label + ' : accompli.';
  } else if (action === 'wait') next.log = 'Tu observes le rythme du danger.';
  else {
    const [dx, dy] = action === 'up' ? [0, -1] : action === 'down' ? [0, 1] : action === 'left' ? [-1, 0] : [1, 0];
    const x = prior.x + dx, y = prior.y + dy;
    if (x < 0 || y < 0 || x >= mission.width || y >= mission.height || mission.walls.some(p => p.x === x && p.y === y)) return null;
    next.x = x; next.y = y; next.log = 'Tu changes de position.';
  }
  if (mission.hazards.some(p => p.x === next.x && p.y === next.y && p.active.includes(next.turn % p.period))) {
    next.health--; next.log += ' Le danger ferme le passage : tu perds une marge de sécurité.';
  }
  if (next.health <= 0 || next.turn >= LIFE_FIELD_TURN_LIMIT_V1) {
    next.phase = 'failed'; next.log = 'La sortie doit être interrompue. Le groupe se retire ; aucune réussite n’est attribuée.';
  }
  return next;
}
export function replayLifeFieldV1(missionId: string, history: unknown): LifeFieldRunV1 | null {
  const mission = lifePathMissionV1(missionId);
  if (!mission || !Array.isArray(history) || history.length > LIFE_FIELD_TURN_LIMIT_V1) return null;
  let run = lifeFieldStartV1(mission);
  for (const action of history) {
    if (!isAction(action)) return null;
    const next = lifeFieldStepV1(mission, run, action);
    if (!next) return null;
    run = next;
  }
  return run;
}
function validCommand(raw: unknown): raw is LifePathCommandV1 {
  if (!plain(raw) || !count(raw.expectedRevision)) return false;
  if (raw.type === 'start') return exact(raw, ['type', 'missionId', 'expectedRevision']) && !!lifePathMissionV1(raw.missionId);
  if (raw.type === 'field') return exact(raw, ['type', 'action', 'expectedRevision']) && isAction(raw.action);
  if (raw.type === 'settle' || raw.type === 'abandon') return exact(raw, ['type', 'expectedRevision']);
  if (raw.type === 'federate') return exact(raw, ['type', 'name', 'expectedRevision']) && typeof raw.name === 'string' && raw.name.length <= 200;
  return raw.type === 'retire' && exact(raw, ['type', 'acknowledge', 'expectedRevision']) && raw.acknowledge === true;
}
export function inspectLifePathsV1(raw: unknown, ownerCreatedAt: string): {
  status: 'absent' | 'valid' | 'future-version' | 'invalid-save'; state: LifePathsStateV1 | null;
} {
  if (raw == null) return { status: 'absent', state: null };
  const invalid = { status: 'invalid-save', state: null } as const;
  if (!plain(raw)) return invalid;
  if (typeof raw.version === 'number' && raw.version > 1) return { status: 'future-version', state: null };
  if (!exact(raw, ['version', 'ownerCreatedAt', 'revision', 'completed', 'active', 'failureCounts', 'federationName', 'retirement', 'lastCommand']) ||
      raw.version !== 1 || raw.ownerCreatedAt !== ownerCreatedAt || !date(ownerCreatedAt) || !count(raw.revision) || raw.revision < 1 ||
      !Array.isArray(raw.completed) || raw.completed.length > LIFE_PATH_MISSIONS_V1.length || !plain(raw.failureCounts) || !validCommand(raw.lastCommand) ||
      raw.lastCommand.expectedRevision !== raw.revision - 1) return invalid;
  const completed: LifePathReceiptV1[] = [];
  for (const receipt of raw.completed) {
    if (!plain(receipt) || !exact(receipt, ['missionId', 'history']) || typeof receipt.missionId !== 'string' || completed.some(r => r.missionId === receipt.missionId)) return invalid;
    const mission = lifePathMissionV1(receipt.missionId), run = replayLifeFieldV1(receipt.missionId, receipt.history);
    if (!mission || run?.phase !== 'complete' || mission.prerequisite && !completed.some(r => r.missionId === mission.prerequisite)) return invalid;
    completed.push({ missionId: mission.id, history: run.history });
  }
  const failureCounts: Record<string, number> = {};
  for (const [id, value] of Object.entries(raw.failureCounts)) {
    if (!lifePathMissionV1(id) || !count(value) || value < 1 || value > 999) return invalid;
    failureCounts[id] = value;
  }
  let active: LifePathReceiptV1 | null = null;
  if (raw.active !== null) {
    const a = raw.active;
    if (!plain(a) || !exact(a, ['missionId', 'history']) || typeof a.missionId !== 'string' || completed.some(r => r.missionId === a.missionId)) return invalid;
    const mission = lifePathMissionV1(a.missionId), run = replayLifeFieldV1(a.missionId, a.history);
    if (!mission || !run || mission.prerequisite && !completed.some(r => r.missionId === mission.prerequisite)) return invalid;
    active = { missionId: mission.id, history: run.history };
  }
  const federationName = raw.federationName;
  if (federationName !== null && (typeof federationName !== 'string' || federationName.length < 3 || cleanName(federationName) !== federationName ||
      !['FE-01', 'FE-02', 'FE-03'].every(id => completed.some(r => r.missionId === id)))) return invalid;
  let retirement: LifePathsStateV1['retirement'] = null;
  if (raw.retirement !== null) {
    const r = raw.retirement;
    if (!plain(r) || !exact(r, ['testamentId', 'at']) || typeof r.testamentId !== 'string' || !r.testamentId.trim() || r.testamentId.length > 200 || !date(r.at) ||
        Date.parse(r.at) < Date.parse(ownerCreatedAt) || active || raw.lastCommand.type !== 'retire') return invalid;
    retirement = { testamentId: r.testamentId, at: r.at };
  }
  if (!retirement && raw.lastCommand.type === 'retire') return invalid;
  return { status: 'valid', state: { version: 1, ownerCreatedAt, revision: raw.revision, completed, active, failureCounts,
    federationName: federationName as string | null, retirement, lastCommand: { ...raw.lastCommand } } };
}

const campaignRank = (save: SaveGame) => save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.rankId;
const completed = (state: LifePathsStateV1 | null, id: string) => state?.completed.some(r => r.missionId === id) === true;
export const lifePathRetiredV1 = (save: Pick<SaveGame, 'createdAt' | 'lifePathsV1'>) =>
  !!inspectLifePathsV1(save.lifePathsV1, save.createdAt).state?.retirement;
function campaignClosed(save: SaveGame) {
  return !!save.hardcoreV155?.death || !!save.blackGodV162?.sacrifice || !!save.exileFinaleV1?.lastHunt || lifePathRetiredV1(save);
}
function residenceOf(save: SaveGame) { return inspectCompanionResidence(save.companionResidence, save.createdAt).state; }
const leadsClan = (save: SaveGame) => normalizeClanLeaderV212(save.clanLeaderV212, save.createdAt)?.leads === true;
/** True when this save already holds a receipt or an engaged operation for the office. */
function officeBegun(save: SaveGame, path: LifePathIdV1) {
  const state = inspectLifePathsV1(save.lifePathsV1, save.createdAt).state;
  return !!state && (state.completed.some(r => lifePathMissionV1(r.missionId)?.pathId === path) ||
    (!!state.active && lifePathMissionV1(state.active.missionId)?.pathId === path));
}
function pathReasons(save: SaveGame, path: LifePathIdV1): string[] {
  const social = getHunterSocialStandingV1(save), rank = campaignRank(save), reasons: string[] = [];
  if (activeLifeActivitiesV2(save).some(activity => activity !== 'career')) reasons.push('Termine la séance ou la traque engagée avant une autre opération.');
  if (campaignClosed(save)) reasons.push('Cette vie de chasseur est close. La chronique demeure consultable.');
  if (!social.personalHuntsAllowed) reasons.push('Résous la détention avant une sortie.');
  if (!chronicleRankAtLeast(rank, 'blooded')) reasons.push('Ton rite Blooded doit être reconnu avant ces responsabilités.');
  if (save.spaceRoutesV159?.trip || save.planetArrivalRun || save.reserveHuntV1?.active) reasons.push('Termine la sortie ou le voyage engagé avant cette opération.');
  if (path === 'bad-blood' && !social.badBlood) reasons.push('Aucune déclaration Bad Blood n’est établie. La carrière ne crée pas une faute.');
  if (path === 'exile' && social.exile === 'none') reasons.push('Aucun exil volontaire ni bannissement n’est inscrit.');
  if (['enforcer', 'mentor', 'adjutant', 'federation'].includes(path) && !social.clanOfficeAllowed) reasons.push(...social.reasons);
  // Bible de campagne, table des rangs : mandats d'Enforcer au rang Adjutant, mentorat au rang Elder.
  // Une fonction déjà exercée dans cette sauvegarde reste ouverte : le seuil ne retire aucun acquis.
  if (path === 'enforcer' && !chronicleRankAtLeast(rank, 'adjutant') && !officeBegun(save, path)) reasons.push('Les mandats d’Enforcer s’ouvrent au rang Adjutant.');
  if (path === 'mentor' && !chronicleRankAtLeast(rank, 'elder') && !officeBegun(save, path)) reasons.push('Le mentorat s’ouvre au rang Elder.');
  if (path === 'enforcer' && save.statistics.missionsCompleted < 3) reasons.push('Accomplis trois chasses avant l’épreuve du conseil.');
  if (path === 'mentor' && !residenceOf(save)?.members.some(m => ['cadet-sable', 'cadet-cendre'].includes(m.id) && m.relation === 'active') &&
      !inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt).state?.activeId)
    reasons.push('Choisis un des vingt apprentis et établis son accord dans le cercle de formation. Les deux cadets de bord gardent leur recrutement propre.');
  if (path === 'adjutant' && !getChronicleFunctions(save.prologue?.chronicle).includes('adjutant')) reasons.push('Ramène ton premier pack et reçois la nomination Adjutant de ton instructeur.');
  if (path === 'federation') {
    if (!leadsClan(save)) reasons.push('Deviens chef de ton clan par une des trois voies existantes.');
    if (!conquestReceiptR2M037(save)) reasons.push('Achève la campagne de conquête de Korthas ; les exercices libres de guerre ne valent pas campagne.');
  }
  return [...new Set(reasons)];
}
function missionReasons(save: SaveGame, state: LifePathsStateV1 | null, mission: LifePathMissionV1, resuming = false) {
  const reasons = pathReasons(save, mission.pathId);
  if (completed(state, mission.id)) reasons.push('Cette opération a déjà été inscrite.');
  if (state?.active && (!resuming || state.active.missionId !== mission.id)) reasons.push('Termine ou abandonne l’opération engagée.');
  if (mission.prerequisite && !completed(state, mission.prerequisite)) reasons.push('Accomplis d’abord ' + lifePathMissionV1(mission.prerequisite)!.title + '.');
  if (mission.apprenticeId) {
    const residence = residenceOf(save), cadet = residence?.members.find(m => m.id === mission.apprenticeId);
    if (!cadet || cadet.relation !== 'active') reasons.push('Cet apprenti doit être recruté et maintenir son accord.');
    if (cadet?.deployment || cadet?.refit) reasons.push('L’apprenti est déjà affecté ou son installation est en cours.');
    const training = residence?.trainingV23?.find(t => t.id === mission.apprenticeId);
    if (training?.active) reasons.push('Termine la séance de formation déjà engagée avec cet apprenti.');
    if ((training?.completed.length ?? 0) < (mission.trainingProofs ?? 1)) reasons.push(`Présente ${mission.trainingProofs} séance(s) validée(s) avec ce cadet, chacune appuyée par une chasse réelle avec retour vivant.`);
  }
  return reasons;
}
function retirementGate(save: SaveGame, state: LifePathsStateV1 | null) {
  const testament = normalizeHeritageV152(save.heritageV152, save.createdAt)?.testament;
  const reason = campaignClosed(save) ? 'Cette chronique est déjà close.'
    : state?.active || activeLifeActivitiesV2(save).length > 0 ? 'Termine ou abandonne l’opération en cours.'
    : getHunterSocialStandingV1(save).detained ? 'Résous la détention avant de transmettre ta charge.'
    : !chronicleRankAtLeast(campaignRank(save), 'elder') ? 'La retraite volontaire s’ouvre au rang Elder.'
    : !testament || testament.trigger !== 'elder-retirement' ? 'Scelle d’abord le legs de retraite au mausolée.'
    : save.spaceRoutesV159?.trip || save.planetArrivalRun || save.reserveHuntV1?.active || save.companionResidence?.members.some(m => m.deployment)
      ? 'Ramène les chasseurs et termine tous les voyages avant la transmission.' : '';
  return { allowed: !reason, reason, testament };
}
function federationView(save: SaveGame, state: LifePathsStateV1 | null) {
  const members = LIFE_PATH_MISSIONS_V1.filter(m => m.ally && completed(state, m.id)).map(m => m.ally!);
  const failures = Object.entries(state?.failureCounts ?? {}).filter(([id]) => lifePathMissionV1(id)?.pathId === 'federation').reduce((n, [, value]) => n + value, 0);
  // A retreat can weaken confidence, never permanently prevent ratification.
  // Each earned accord still restores a substantial part of that confidence.
  const cohesion = Math.max(0, Math.min(100, 40 + members.length * 20 - Math.min(30, failures * 5)));
  return { name: state?.federationName ?? null, members, cohesion,
    mandate: !!state?.federationName && members.length === 3 && cohesion >= 40 && leadsClan(save) && !!conquestReceiptR2M037(save) && getHunterSocialStandingV1(save).clanOfficeAllowed && !campaignClosed(save) };
}
export function getLifePathViewV1(save: SaveGame) {
  const inspection = inspectLifePathsV1(save.lifePathsV1, save.createdAt), state = inspection.state;
  const social = getHunterSocialStandingV1(save), rank = campaignRank(save), federation = federationView(save, state);
  const childhood = save.prologue?.checkpoint?.opening?.birthPreludeV1;
  const birthClan = childhood?.version === 2 ? birthClanV2(childhood.identity.clanId) : null;
  const roles: string[] = [];
  if (getChronicleFunctions(save.prologue?.chronicle).includes('adjutant')) roles.push('Adjutant');
  if (completed(state, 'EN-01')) roles.push(social.clanOfficeAllowed ? 'Enforcer mandaté' : 'Enforcer · mandat suspendu');
  if (leadsClan(save)) roles.push('Chef de clan');
  if (state?.federationName) roles.push(federation.mandate ? 'Chef de fédération' : 'Fédération · mandat suspendu');
  const apprentices: { id: string; name: string; stage: string; trust: number; priorCourse?: { stage: string; trust: number } }[] = (['cadet-sable', 'cadet-cendre'] as const).filter(id => residenceOf(save)?.members.some(m => m.id === id)).map(id => {
    const missions = LIFE_PATH_MISSIONS_V1.filter(m => m.apprenticeId === id);
    const steps = missions.filter(m => completed(state, m.id)).length;
    const failures = missions.reduce((n, m) => n + (state?.failureCounts[m.id] ?? 0), 0);
    return { id: id as string, name: id === 'cadet-sable' ? 'Saar-Kesh' : 'Vrakh-Sen',
      stage: ['Apprentissage consenti', 'Lecture de piste', 'Responsabilité collective', 'Discipline autonome · rite Blooded distinct'][steps],
      trust: Math.max(0, Math.min(100, 40 + steps * 20 - Math.min(30, failures * 5))) };
  });
  const mentorship = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt).state;
  for (const record of mentorship?.records ?? []) {
    const profile = apprenticeProfileV2(record.id)!;
    const pupil = { id: record.id, name: profile.name,
      stage: ['Accord personnel', 'Lecture et repères', 'Responsabilité du partenaire', 'Prêt pour une épreuve personnelle · rite distinct'][record.lessons.length],
      trust: apprenticeTrustV2(profile, record) };
    if (mentorship?.activeId !== record.id) pupil.stage += ' · accord suspendu';
    const index = apprentices.findIndex(item => item.id === record.id);
    if (index >= 0) apprentices[index] = { ...pupil, priorCourse: { stage: apprentices[index].stage, trust: apprentices[index].trust } };
    else apprentices.push(pupil);
  }
  if (apprentices.length) roles.push(social.clanTrainingAllowed && (mentorship?.activeId || residenceOf(save)?.members.some(m => apprentices.some(a => a.id === m.id) && m.relation === 'active'))
    ? 'Mentor' : 'Mentorat officiel suspendu');
  const lockedReason = inspection.status === 'future-version' ? 'Cette archive provient d’une version plus récente. Elle reste intacte.'
    : inspection.status === 'invalid-save' ? 'Le journal de vie doit être récupéré avant une nouvelle action.' : null;
  const activeMission = state?.active ? lifePathMissionV1(state.active.missionId) : null;
  const activeRun = state?.active ? replayLifeFieldV1(state.active.missionId, state.active.history) : null;
  const apprenticeMemory = apprenticeLifeReadoutV8(save, apprentices);
  return { state, revision: state?.revision ?? 0, lockedReason,
    identity: { name: save.profile.hunterName, rank: rank ? CHRONICLE_RANK_LABELS[rank] : 'Reconnaissance à établir',
      origin: originV151(save.originV151?.originId)?.title ?? 'Origine historique conservée',
      birthClan: birthClan ? `${birthClan.name} · ${birthClan.place}` : null,
      status: social.badBlood ? 'Bad Blood' : social.exile !== 'none' ? 'Exilé' : social.accused ? 'Accusé · dossier ouvert' : social.conditional ? 'Liberté sous conditions' : 'Chasseur reconnu',
      lifeStage: state?.retirement ? 'Retraite · chronique close' : save.hardcoreV155?.death ? 'Mort en chasse' : save.blackGodV162?.sacrifice ? 'Héritage après le sacrifice' : save.exileFinaleV1?.lastHunt ? 'Mort dans la dernière traque'
        : rank === 'youngling' ? 'Naissance et enfance' : rank === 'unblooded' || rank === 'young-blood' ? 'Formation' : rank === 'elder' || rank === 'ancient' ? 'Ancienneté et transmission' : 'Vie de chasseur', roles },
    paths: LIFE_PATHS_V1.map(path => { const reasons = pathReasons(save, path.id); return { id: path.id, available: !lockedReason && !reasons.length,
      reasons: lockedReason ? [lockedReason, ...reasons] : reasons,
      active: path.id === 'bad-blood' ? social.badBlood : path.id === 'exile' ? social.exile !== 'none' : path.id === 'enforcer' ? completed(state, 'EN-01')
        : path.id === 'mentor' ? apprentices.length > 0 : path.id === 'adjutant' ? roles.includes('Adjutant') : !!state?.federationName }; }),
    missions: LIFE_PATH_MISSIONS_V1.map(mission => { const reasons = missionReasons(save, state, mission); return { id: mission.id,
      available: !lockedReason && !reasons.length, reasons: lockedReason ? [lockedReason, ...reasons] : reasons, completed: completed(state, mission.id) }; }),
    active: activeMission && activeRun ? { mission: activeMission, run: activeRun } : null,
    apprentices: apprenticeMemory.apprentices, memoryWarning: apprenticeMemory.memoryWarning,
    federation, retirement: retirementGate(save, state),
    recent: (state?.completed ?? []).slice(-5).reverse().map(r => lifePathMissionV1(r.missionId)!.completionText) };
}

/** Recheck the actual campaign for every gesture and debrief. A suspended
 * mandate can be abandoned, never completed using an old open panel. */
export function actLifePathV1(save: SaveGame, command: LifePathCommandV1, now = new Date().toISOString()): LifePathResultV1 {
  if (!validCommand(command)) return refuse('Ordre de carrière invalide.');
  const inspection = inspectLifePathsV1(save.lifePathsV1, save.createdAt);
  if (inspection.status !== 'absent' && inspection.status !== 'valid') return refuse('Le journal de carrière est protégé ; aucune progression n’est remplacée.');
  const prior = inspection.state;
  if (command.expectedRevision !== (prior?.revision ?? 0)) return refuse('Le dossier a changé. Relis la situation avant cet ordre.');
  if ((prior?.revision ?? 0) >= Number.MAX_SAFE_INTEGER - 1) return refuse('Le journal a atteint sa limite de révision. Aucune donnée n’est remplacée.');
  if (campaignClosed(save)) return refuse('Cette vie est close. La chronique et le legs restent conservés.');
  const next: LifePathsStateV1 = prior ? { ...prior, completed: [...prior.completed], failureCounts: { ...prior.failureCounts }, lastCommand: { ...command }, revision: prior.revision + 1 }
    : { version: 1, ownerCreatedAt: save.createdAt, revision: 1, completed: [], active: null, failureCounts: {}, federationName: null, retirement: null, lastCommand: { ...command } };
  const done = (message: string): LifePathResultV1 => ({ ok: true, state: next, message });
  if (command.type === 'abandon') {
    if (!prior?.active) return refuse('Aucune opération n’est engagée.');
    next.failureCounts[prior.active.missionId] = Math.min(999, (next.failureCounts[prior.active.missionId] ?? 0) + 1);
    next.active = null;
    return done('Retour ordonné. Les chasseurs restent vivants ; aucun succès ni objet n’est attribué.');
  }
  if (command.type === 'start') {
    const mission = lifePathMissionV1(command.missionId)!;
    const reasons = missionReasons(save, prior, mission);
    if (reasons.length) return refuse(reasons[0]);
    next.active = { missionId: mission.id, history: [] };
    return done('Opération engagée : ' + mission.title + '.');
  }
  if (command.type === 'federate') {
    const reasons = pathReasons(save, 'federation'), federation = federationView(save, prior), name = cleanName(command.name);
    if (reasons.length) return refuse(reasons[0]);
    if (prior?.active) return refuse('Rentre de l’opération engagée avant le conseil.');
    if (prior?.federationName) return refuse('La fédération est déjà ratifiée.');
    if (federation.members.length !== 3 || federation.cohesion < 40) return refuse('Trois accords et une cohésion suffisante sont nécessaires.');
    if (name.length < 3) return refuse('Donne à la fédération un nom d’au moins trois caractères.');
    next.federationName = name;
    return done('Les trois chefs ratifient « ' + name + ' ». Ils conservent leurs clans ; tu reçois le mandat commun.');
  }
  if (command.type === 'retire') {
    const gate = retirementGate(save, prior);
    if (!gate.allowed || !gate.testament) return refuse(gate.reason);
    if (!date(now) || Date.parse(now) < Date.parse(save.createdAt) || Date.parse(now) < Date.parse(gate.testament.sealedAt)) return refuse('Date de clôture invalide.');
    next.retirement = { testamentId: gate.testament.id, at: now };
    return done('La vie active de ce chasseur est close. Son legs demeure disponible pour une nouvelle lignée.');
  }
  if (!prior?.active) return refuse('Aucune opération n’est engagée.');
  const mission = lifePathMissionV1(prior.active.missionId)!;
  const reasons = missionReasons(save, prior, mission, true);
  if (reasons.length) return refuse(reasons[0]);
  const run = replayLifeFieldV1(mission.id, prior.active.history)!;
  if (command.type === 'field') {
    const advanced = lifeFieldStepV1(mission, run, command.action);
    if (!advanced) return refuse('Ce geste n’est pas possible ici. Rejoins l’objectif suivant, puis le point de retour.');
    next.active = { missionId: mission.id, history: advanced.history };
    return done(advanced.log);
  }
  if (run.phase !== 'complete') return refuse('Le retour avec les trois objectifs doit être joué avant le compte rendu.');
  next.completed.push({ missionId: mission.id, history: [...run.history] }); next.active = null;
  return done(mission.completionText);
}

/** Reject stale panels, reward fabrication, deletion and edited outcomes at
 * the existing save boundary. Local integrity, not multiplayer anti-cheat. */
export function lifePathsSuccessorV1(previous: SaveGame, requested: SaveGame): boolean {
  const before = previous.lifePathsV1 ?? null, after = requested.lifePathsV1 ?? null;
  if (JSON.stringify(before) === JSON.stringify(after)) return true;
  const inspected = inspectLifePathsV1(after, previous.createdAt);
  if (!inspected.state || inspected.status !== 'valid' || requested.createdAt !== previous.createdAt) return false;
  const result = actLifePathV1(previous, inspected.state.lastCommand, inspected.state.retirement?.at ?? previous.updatedAt);
  return result.ok && JSON.stringify(result.state) === JSON.stringify(inspected.state);
}
/** A retired slot remains an archive; only settings may be adjusted in place. */
export function retiredLifeWriteAllowedV1(previous: SaveGame, requested: SaveGame): boolean {
  if (!lifePathRetiredV1(previous)) return true;
  const withoutSettings = (save: SaveGame) => { const { settings: _settings, updatedAt: _updatedAt, ...rest } = save; void _settings; void _updatedAt; return rest; };
  return JSON.stringify(withoutSettings(previous)) === JSON.stringify(withoutSettings(requested));
}
