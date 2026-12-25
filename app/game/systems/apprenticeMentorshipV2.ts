import type { MissionId, SaveGame } from '../types';
import { getChronicleRank, chronicleRankAtLeast } from './clanChronicle';
import { getHunterSocialStandingV1 } from './hunterSocialStandingV1';
import { inspectCompanionResidence, companionResidenceAvailability } from './companionResidence';
import { actApprenticeTrialCommandV5, apprenticeTrialReturnSuccessorV5, inspectApprenticeTrialRecordV5,
  validApprenticeTrialCommandV5, type ApprenticeTrialCommandV5, type ApprenticeTrialRecordV5 } from './apprenticeTrialV5';
import { APPRENTICE_MISSION_IDS_V2, APPRENTICE_ROSTER_V2, APPRENTICE_TEACHING_STYLES_V2, apprenticeProfileV2, apprenticeFieldReportLabelV2,
  type ApprenticeProfileV2, type ApprenticeTeachingStyleV2 } from './apprenticeRosterV2';

/** Local learning camps are separate from ship recruitment. Completing camp
 * exercises grants no berth or field receipt. The V3 supervised departure has
 * its own agreement and real native return, after these three teachings. */
export const APPRENTICE_FIELD_ACTIONS_V2 = ['up', 'down', 'left', 'right', 'call', 'observe', 'guide', 'cover', 'rest', 'extract'] as const;
export type ApprenticeFieldActionV2 = typeof APPRENTICE_FIELD_ACTIONS_V2[number];
export const APPRENTICE_FIELD_LIMIT_V2 = 160;
export type ApprenticeMentorshipCommandV2 =
  | { type: 'enroll'; id: string; style: ApprenticeTeachingStyleV2; expectedRevision: number }
  | { type: 'release'; acknowledge: true; expectedRevision: number }
  | { type: 'start-lesson' | 'debrief' | 'abandon'; expectedRevision: number }
  | { type: 'field'; action: ApprenticeFieldActionV2; expectedRevision: number }
  | ApprenticeTrialCommandV5;
export type ApprenticeProofV2 =
  | { kind: 'mentor-report'; missionId: MissionId; encounterRun: number; completions: number; playedAt: string }
  | { kind: 'cadet-drill'; missionId: MissionId; encounterRun: number; runId: string; ordinal: number };
export interface ApprenticeLessonV2 { id: string; stage: number; proof: ApprenticeProofV2; tape: ApprenticeFieldActionV2[] }
export interface ApprenticeRecordV2 {
  id: string; style: ApprenticeTeachingStyleV2; acceptedRevision: number;
  baseline: Record<MissionId, number>; legacyBaseline: number; lessons: ApprenticeLessonV2[]; withdrawals: number;
  trialV5?: ApprenticeTrialRecordV5;
}
export interface ApprenticeMentorshipStateV2 {
  version: 2; ownerCreatedAt: string; revision: number; activeId: string | null;
  records: ApprenticeRecordV2[]; active: ApprenticeLessonV2 | null; lastCommand: ApprenticeMentorshipCommandV2;
}
export type ApprenticeMentorshipResultV2 = { ok: true; state: ApprenticeMentorshipStateV2; message: string } | { ok: false; message: string };
type Point = { x: number; y: number };
export interface ApprenticeFieldV2 {
  mentor: Point; pupil: Point; turn: number; stamina: number; stress: number; cover: number;
  objective: number; observed: boolean; phase: 'field' | 'complete' | 'failed'; message: string; tape: ApprenticeFieldActionV2[];
}
const plain = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value)) && Reflect.ownKeys(value).every(key => typeof key === 'string' &&
    Object.getOwnPropertyDescriptor(value, key)?.enumerable && 'value' in Object.getOwnPropertyDescriptor(value, key)!);
const exact = (value: Record<string, unknown>, keys: readonly string[]) => Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key));
const count = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value < Number.MAX_SAFE_INTEGER;
const date = (value: unknown): value is string => typeof value === 'string' && value.length <= 64 && /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
const safeText = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 160 && value.trim() === value && !/[\x00-\x1f\x7f]/.test(value);
const dense = (value: unknown): value is unknown[] => Array.isArray(value) && Object.getPrototypeOf(value) === Array.prototype &&
  Reflect.ownKeys(value).length === value.length + 1 && Array.from({ length: value.length }, (_, i) => Object.getOwnPropertyDescriptor(value, String(i)))
    .every(d => !!d?.enumerable && 'value' in d);
const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;
const isAction = (value: unknown): value is ApprenticeFieldActionV2 => APPRENTICE_FIELD_ACTIONS_V2.some(item => item === value);
const isStyle = (value: unknown): value is ApprenticeTeachingStyleV2 => APPRENTICE_TEACHING_STYLES_V2.some(item => item === value);
const refuse = (message: string): ApprenticeMentorshipResultV2 => ({ ok: false, message });
const proofKey = (proof: ApprenticeProofV2) => proof.kind === 'mentor-report'
  ? `${proof.kind}:${proof.missionId}:${proof.completions}` : `${proof.kind}:${proof.missionId}:${proof.encounterRun}:${proof.runId}`;

export function apprenticeLessonPlanV2(profile: ApprenticeProfileV2, stage: number) {
  const walls: readonly Point[][] = [
    [{ x: 3, y: 1 }, { x: 3, y: 2 }, { x: 5, y: 3 }],
    [{ x: 4, y: 1 }, { x: 4, y: 2 }, { x: 2, y: 3 }],
    [{ x: 3, y: 2 }, { x: 4, y: 2 }, { x: 5, y: 2 }],
  ];
  const routes: readonly (readonly Point[])[] = [[{ x: 6, y: 1 }, { x: 7, y: 3 }], [{ x: 7, y: 1 }, { x: 5, y: 4 }], [{ x: 7, y: 3 }, { x: 6, y: 0 }]];
  const statistics = { ...profile.stats };
  // Earned lessons improve one applied faculty, without altering anatomy,
  // native combat damage, social rank or the older companion XP owner.
  if (stage >= 1) statistics.tracking = Math.min(10, statistics.tracking + 1);
  if (stage >= 2) statistics.resolve = Math.min(10, statistics.resolve + 1);
  return { width: 9, height: 5, walls: walls[stage] ?? walls[0], goals: routes[stage] ?? routes[0], exit: { x: 1, y: 3 },
    hazards: [{ x: 4, y: 0 }, { x: 6, y: 3 }, { x: 5, y: 4 }],
    title: profile.chapters[stage] ?? profile.chapters[0], maxStamina: 6 + statistics.endurance,
    maxStress: 3 + Math.floor(statistics.resolve / 2), observeRadius: 1 + Math.floor(statistics.tracking / 3),
    signalRadius: 3 + Math.floor(statistics.resolve / 5), coverSteps: 2 + Math.floor(statistics.agility / 3),
    restGain: 1 + Math.floor(statistics.craft / 3), statistics,
    objectiveLabels: stage === 0 ? ['Relever la piste d’exercice', 'Rapporter le repère au second poste']
      : stage === 1 ? ['Préparer le passage commun', 'Reprendre le matériel du partenaire simulé']
      : ['Choisir puis vérifier son approche', 'Signer le relevé depuis le point observé'] };
}
type Plan = ReturnType<typeof apprenticeLessonPlanV2>;
function free(plan: Plan, p: Point) { return p.x >= 0 && p.y >= 0 && p.x < plan.width && p.y < plan.height && !plan.walls.some(w => same(w, p)); }
/** Grid ray checks the actual wall cells; orders never pass through an opaque
 * partition simply because the UI still displays the learner's position. */
function visible(plan: Plan, a: Point, b: Point) {
  let x = a.x, y = a.y; const dx = Math.abs(b.x - x), dy = Math.abs(b.y - y), sx = x < b.x ? 1 : -1, sy = y < b.y ? 1 : -1;
  let err = dx - dy;
  while (x !== b.x || y !== b.y) {
    const e = err * 2; if (e > -dy) { err -= dy; x += sx; } if (e < dx) { err += dx; y += sy; }
    if (!free(plan, { x, y })) return false;
  }
  return true;
}
function stepToward(plan: Plan, from: Point, target: Point): Point | null {
  if (same(from, target)) return { ...from };
  const queue: { p: Point; first: Point | null }[] = [{ p: from, first: null }], seen = new Set([`${from.x},${from.y}`]);
  for (let i = 0; i < queue.length; i++) {
    for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
      const p = { x: queue[i].p.x + dx, y: queue[i].p.y + dy }, key = `${p.x},${p.y}`;
      if (!free(plan, p) || seen.has(key)) continue;
      const first = queue[i].first ?? p; if (same(p, target)) return first;
      seen.add(key); queue.push({ p, first });
    }
  }
  return null;
}
export function createApprenticeFieldV2(profile: ApprenticeProfileV2, stage: number): ApprenticeFieldV2 {
  const plan = apprenticeLessonPlanV2(profile, stage);
  return { mentor: { x: 1, y: 3 }, pupil: { x: 0, y: 3 }, turn: 0, stamina: plan.maxStamina, stress: 0, cover: 0,
    objective: 0, observed: false, phase: 'field', message: `${profile.name} attend ton premier signal. Rejoins un angle d’observation, puis laisse-lui accomplir le trajet.`, tape: [] };
}
export function stepApprenticeFieldV2(profile: ApprenticeProfileV2, stage: number, before: ApprenticeFieldV2, action: ApprenticeFieldActionV2): ApprenticeFieldV2 | null {
  if (!isAction(action) || before.phase !== 'field' || before.tape.length >= APPRENTICE_FIELD_LIMIT_V2) return null;
  const plan = apprenticeLessonPlanV2(profile, stage), goal = plan.goals[before.objective];
  const next: ApprenticeFieldV2 = { ...before, mentor: { ...before.mentor }, pupil: { ...before.pupil }, turn: before.turn + 1, tape: [...before.tape, action] };
  const canSignal = distance(before.mentor, before.pupil) <= plan.signalRadius && visible(plan, before.mentor, before.pupil);
  if (['up', 'down', 'left', 'right'].includes(action)) {
    const delta = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[action as 'up' | 'down' | 'left' | 'right'];
    const target = { x: before.mentor.x + delta[0], y: before.mentor.y + delta[1] };
    if (!free(plan, target)) return null;
    next.mentor = target; next.message = canSignal ? 'Tu changes d’appui. L’apprenti garde sa position jusqu’au signal reçu.' : 'Tu changes d’appui pour retrouver une ligne de signal.';
  } else if (action === 'observe') {
    if (!canSignal || !goal || before.observed || distance(before.mentor, goal) > plan.observeRadius || !visible(plan, before.mentor, goal)) return null;
    next.observed = true; next.message = `${profile.name} reçoit un repère vérifié : ${plan.objectiveLabels[before.objective].toLowerCase()}.`;
  } else if (action === 'cover') {
    if (!canSignal || before.cover === plan.coverSteps) return null;
    next.cover = plan.coverSteps; next.message = `Tu gardes l’angle annoncé pour ${plan.coverSteps} déplacements de l’apprenti.`;
  } else if (action === 'rest') {
    if (distance(before.mentor, before.pupil) > 1 || before.stamina >= plan.maxStamina && before.stress === 0) return null;
    next.stamina = Math.min(plan.maxStamina, before.stamina + plan.restGain); next.stress = Math.max(0, before.stress - 1);
    next.message = profile.reactions.caution + ' Vous reprenez le souffle côte à côte.';
  } else if (action === 'extract') {
    if (goal || !same(before.mentor, plan.exit) || distance(before.pupil, plan.exit) > 1) return null;
    next.phase = 'complete'; next.message = `${profile.name} est revenu avec toi. Le débrief reste à consigner.`;
  } else {
    if (!canSignal || before.stamina < 1) return null;
    const target = action === 'call' ? before.mentor : goal;
    if (!target || action === 'guide' && !before.observed) return null;
    const position = stepToward(plan, before.pupil, target);
    if (!position || action === 'call' && same(position, before.pupil)) return null;
    next.pupil = position;
    if (!same(position, before.pupil)) {
      next.stamina--;
      const exposed = plan.hazards.some(p => same(p, position)) && (next.turn + stage) % 4 === 0;
      if (exposed && before.cover === 0) { next.stress++; next.message = profile.reactions.setback; }
      else next.message = action === 'call' ? `${profile.name} rejoint ton appui par un passage praticable.` : profile.reactions.confidence;
      next.cover = Math.max(0, before.cover - 1);
    }
    if (action === 'guide' && goal && same(position, goal)) {
      next.objective++; next.observed = false;
      next.message = `${plan.objectiveLabels[before.objective]} : accompli par ${profile.name}. ${next.objective === plan.goals.length ? 'Revenez ensemble au point de départ.' : 'Cherche un angle sur le repère suivant.'}`;
    }
  }
  if (next.phase === 'field' && (next.turn >= APPRENTICE_FIELD_LIMIT_V2 || next.stress >= plan.maxStress)) {
    next.phase = 'failed'; next.message = 'L’instructeur arrête l’exercice. Repliez-vous avant de reprendre ; aucun rite ni mise à mort n’est attribué.';
  }
  return next;
}
export function replayApprenticeFieldV2(id: string, stage: number, tape: unknown): ApprenticeFieldV2 | null {
  const profile = apprenticeProfileV2(id);
  if (!profile || !count(stage) || stage > 2 || !dense(tape) || tape.length > APPRENTICE_FIELD_LIMIT_V2 || !tape.every(isAction)) return null;
  let run = createApprenticeFieldV2(profile, stage);
  for (const action of tape) { const next = stepApprenticeFieldV2(profile, stage, run, action); if (!next) return null; run = next; }
  return run;
}

function validCommand(value: unknown): value is ApprenticeMentorshipCommandV2 {
  if (validApprenticeTrialCommandV5(value)) return true;
  if (!plain(value) || !count(value.expectedRevision)) return false;
  if (value.type === 'enroll') return exact(value, ['type', 'id', 'style', 'expectedRevision']) && !!apprenticeProfileV2(value.id) && isStyle(value.style);
  if (value.type === 'release') return exact(value, ['type', 'acknowledge', 'expectedRevision']) && value.acknowledge === true;
  if (value.type === 'field') return exact(value, ['type', 'action', 'expectedRevision']) && isAction(value.action);
  return ['start-lesson', 'debrief', 'abandon'].includes(String(value.type)) && exact(value, ['type', 'expectedRevision']);
}
function validProof(value: unknown, profile: ApprenticeProfileV2, record: ApprenticeRecordV2, owner: string): value is ApprenticeProofV2 {
  if (!plain(value) || !APPRENTICE_MISSION_IDS_V2.some(m => m === value.missionId) || !count(value.encounterRun)) return false;
  if (value.kind === 'mentor-report') return !profile.legacyCadet && value.missionId === profile.missionId &&
    exact(value, ['kind', 'missionId', 'encounterRun', 'completions', 'playedAt']) && count(value.completions) && value.completions > record.baseline[profile.missionId] &&
    value.encounterRun >= value.completions && date(value.playedAt) && Date.parse(value.playedAt) >= Date.parse(owner);
  return value.kind === 'cadet-drill' && !!profile.legacyCadet && exact(value, ['kind', 'missionId', 'encounterRun', 'runId', 'ordinal']) &&
    safeText(value.runId) && count(value.ordinal) && value.ordinal > record.legacyBaseline;
}
function validLesson(value: unknown, record: ApprenticeRecordV2, stage: number, owner: string, complete: boolean): value is ApprenticeLessonV2 {
  if (!plain(value) || !exact(value, ['id', 'stage', 'proof', 'tape']) || value.id !== record.id || value.stage !== stage) return false;
  const profile = apprenticeProfileV2(record.id)!, run = replayApprenticeFieldV2(record.id, stage, value.tape);
  return validProof(value.proof, profile, record, owner) && !!run && (!complete || run.phase === 'complete');
}
export function inspectApprenticeMentorshipV2(raw: unknown, ownerCreatedAt: string): {
  status: 'absent' | 'valid' | 'future-version' | 'invalid-save'; state: ApprenticeMentorshipStateV2 | null;
} {
  if (raw == null) return { status: 'absent', state: null };
  const invalid = { status: 'invalid-save', state: null } as const;
  if (!plain(raw)) return invalid;
  if (typeof raw.version === 'number' && raw.version > 2) return { status: 'future-version', state: null };
  if (!exact(raw, ['version', 'ownerCreatedAt', 'revision', 'activeId', 'records', 'active', 'lastCommand']) || raw.version !== 2 ||
      raw.ownerCreatedAt !== ownerCreatedAt || !date(ownerCreatedAt) || !count(raw.revision) || raw.revision < 1 ||
      !dense(raw.records) || raw.records.length > APPRENTICE_ROSTER_V2.length || !validCommand(raw.lastCommand) ||
      raw.lastCommand.expectedRevision !== raw.revision - 1) return invalid;
  const records: ApprenticeRecordV2[] = [], used = new Set<string>();
  for (const value of raw.records) {
    if (plain(value) && plain(value.trialV5) && typeof value.trialV5.version === 'number' && value.trialV5.version > 1)
      return { status: 'future-version', state: null };
    if (!plain(value) || !exact(value, ['id', 'style', 'acceptedRevision', 'baseline', 'legacyBaseline', 'lessons', 'withdrawals',
      ...(Object.hasOwn(value, 'trialV5') ? ['trialV5'] : [])]) ||
        !apprenticeProfileV2(value.id) || records.some(r => r.id === value.id) || !isStyle(value.style) || !count(value.acceptedRevision) || value.acceptedRevision < 1 || value.acceptedRevision > raw.revision ||
        !plain(value.baseline) || !exact(value.baseline, APPRENTICE_MISSION_IDS_V2) || !Object.values(value.baseline).every(count) ||
        !count(value.legacyBaseline) || value.legacyBaseline > 128 || !dense(value.lessons) || value.lessons.length > 3 || !count(value.withdrawals) || value.withdrawals > 999) return invalid;
    const record = value as unknown as ApprenticeRecordV2;
    for (let i = 0; i < record.lessons.length; i++) {
      if (!validLesson(record.lessons[i], record, i, ownerCreatedAt, true)) return invalid;
      const key = proofKey(record.lessons[i].proof); if (used.has(key)) return invalid; used.add(key);
    }
    if (Object.hasOwn(value, 'trialV5') && (record.lessons.length !== 3 || !inspectApprenticeTrialRecordV5(value.trialV5, record.id, ownerCreatedAt, raw.revision))) return invalid;
    records.push(JSON.parse(JSON.stringify(record)) as ApprenticeRecordV2);
  }
  if (raw.activeId !== null && (typeof raw.activeId !== 'string' || !records.some(r => r.id === raw.activeId))) return invalid;
  if (raw.active !== null) {
    const record = records.find(r => r.id === raw.activeId);
    if (!record || record.lessons.length >= 3 || !validLesson(raw.active, record, record.lessons.length, ownerCreatedAt, false) || used.has(proofKey(raw.active.proof))) return invalid;
  }
  return { status: 'valid', state: { version: 2, ownerCreatedAt, revision: raw.revision, activeId: raw.activeId as string | null,
    records, active: raw.active ? JSON.parse(JSON.stringify(raw.active)) as ApprenticeLessonV2 : null, lastCommand: { ...raw.lastCommand } } };
}

function closed(save: SaveGame) { return !!save.hardcoreV155?.death || !!save.blackGodV162?.sacrifice || !!save.exileFinaleV1?.lastHunt || !!save.lifePathsV1?.retirement; }
function teachingReasons(save: SaveGame) {
  const reasons: string[] = [], standing = getHunterSocialStandingV1(save), rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.rankId;
  if (closed(save)) reasons.push('Cette vie de chasseur est close ; les apprentissages restent consultables.');
  // Bible de campagne, table des rangs : le mentorat s'ouvre au rang Elder.
  // Un cercle déjà ouvert dans cette sauvegarde reste accessible : le seuil ne retire aucun acquis.
  const begun = Object.keys(inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt).state?.records ?? {}).length > 0;
  if (!chronicleRankAtLeast(rank, begun ? 'blooded' : 'elder')) reasons.push(begun
    ? 'Fais reconnaître ton rite Blooded avant de prendre un apprenti.' : 'Le mentorat s’ouvre au rang Elder.');
  if (!standing.clanTrainingAllowed) reasons.push(...standing.reasons);
  if (save.lifePathsV1?.active || save.badBloodPredationV2?.active || save.badBloodNativeV3?.active || save.spaceRoutesV159?.trip || save.planetArrivalRun || save.reserveHuntV1?.active)
    reasons.push('Termine la sortie ou l’opération engagée avant de rejoindre le cercle.');
  return [...new Set(reasons)];
}
function cadetReasons(save: SaveGame, profile: ApprenticeProfileV2) {
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
  if (residence.status === 'future-version' || residence.status === 'invalid-save') return ['Le registre des compagnons doit être récupéré avant la formation.'];
  const member = residence.state?.members.find(m => m.id === (profile.legacyCadet ?? profile.id)), training = residence.state?.trainingV23?.find(t => t.id === profile.legacyCadet);
  if (!profile.legacyCadet && !member) return [];
  if (!member || member.relation !== 'active') return ['Cet apprenti doit d’abord maintenir l’accord acquis dans le réseau des compagnons.'];
  const availability = companionResidenceAvailability(save, member);
  if (availability !== 'ready') return [availability === 'recovering' ? 'L’apprenti doit achever ses soins avant de reprendre l’exercice.'
    : availability === 'dead' ? 'Cet apprenti est mort ; son dossier demeure dans la mémoire du clan.' : 'Cet apprenti n’est pas actuellement disponible au cercle.'];
  if (member.deployment || member.refit || training?.active) return ['Ce cadet est déjà engagé en sortie, en installation ou dans une séance.'];
  return [];
}
function freshProof(save: SaveGame, state: ApprenticeMentorshipStateV2 | null, record: ApprenticeRecordV2): ApprenticeProofV2 | null {
  const profile = apprenticeProfileV2(record.id)!, used = new Set((state?.records ?? []).flatMap(r => r.lessons.map(l => proofKey(l.proof))));
  if (state?.active) used.add(proofKey(state.active.proof));
  if (profile.legacyCadet) {
    const training = inspectCompanionResidence(save.companionResidence, save.createdAt).state?.trainingV23?.find(t => t.id === profile.legacyCadet);
    for (let i = record.legacyBaseline; i < (training?.completed.length ?? 0); i++) {
      const p = training!.completed[i].proof;
      const proof: ApprenticeProofV2 = { kind: 'cadet-drill', missionId: p.missionId, encounterRun: p.encounterRun, runId: p.runId, ordinal: i + 1 };
      if (!used.has(proofKey(proof))) return proof;
    }
    return null;
  }
  const progress = save.missionProgress[profile.missionId];
  if (!progress || !date(progress.lastPlayedAt)) return null;
  const proof: ApprenticeProofV2 = { kind: 'mentor-report', missionId: profile.missionId, encounterRun: progress.attempts,
    completions: progress.completions, playedAt: progress.lastPlayedAt };
  return validProof(proof, profile, record, save.createdAt) && !used.has(proofKey(proof)) ? proof : null;
}
function proofStillPresent(save: SaveGame, lesson: ApprenticeLessonV2) {
  const profile = apprenticeProfileV2(lesson.id)!, p = lesson.proof;
  if (p.kind === 'mentor-report') {
    const progress = save.missionProgress[p.missionId];
    return !!progress && progress.completions >= p.completions && progress.attempts >= p.encounterRun;
  }
  const receipt = inspectCompanionResidence(save.companionResidence, save.createdAt).state?.trainingV23?.find(t => t.id === profile.legacyCadet)?.completed[p.ordinal - 1];
  return !!receipt && receipt.proof.missionId === p.missionId && receipt.proof.encounterRun === p.encounterRun && receipt.proof.runId === p.runId;
}
export function apprenticeTrustV2(profile: ApprenticeProfileV2, record: ApprenticeRecordV2) {
  return Math.max(0, Math.min(100, (profile.preferredStyle === record.style ? 60 : 50) + record.lessons.length * 10 - Math.min(20, record.withdrawals * 4)));
}
export function getApprenticeMentorshipViewV2(save: SaveGame) {
  const inspection = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt), state = inspection.state;
  const protectedReason = inspection.status === 'future-version' ? 'Ce mentorat vient d’une version plus récente ; il reste intact.'
    : inspection.status === 'invalid-save' ? 'Ce mentorat doit être récupéré avant une nouvelle action.' : null;
  const reasons = teachingReasons(save), activeRecord = state?.records.find(r => r.id === state.activeId) ?? null;
  const activeProfile = activeRecord ? apprenticeProfileV2(activeRecord.id)! : null;
  const candidates = APPRENTICE_ROSTER_V2.map(profile => {
    const record = state?.records.find(r => r.id === profile.id) ?? null;
    const blocked = [...(protectedReason ? [protectedReason] : []), ...reasons, ...cadetReasons(save, profile)];
    if (record?.trialV5?.status === 'blooded') blocked.push('Son rite personnel Blooded est reconnu. Son dossier et ses retours restent consultables.');
    if (state?.activeId && state.activeId !== profile.id) blocked.push('Un apprenti reçoit déjà ton attention. Conclus ou suspends cet accord avant d’en accepter un autre.');
    if (state?.activeId === profile.id) blocked.push('Cet accord est déjà actif.');
    return { profile, record, trust: record ? apprenticeTrustV2(profile, record) : null, available: !blocked.length, reasons: blocked,
      status: record?.trialV5?.status === 'blooded' ? 'Blooded · épreuve et cérémonie personnelles reconnues'
        : record?.trialV5?.status === 'awaiting-ceremony' ? 'Épreuve personnelle revenue · marque à choisir'
          : record?.trialV5?.status === 'prepared' ? 'Épreuve personnelle acceptée · prochain départ'
            : record?.lessons.length === 3 ? 'Prêt pour une épreuve personnelle · rite non attribué' : state?.activeId === profile.id ? 'Apprentissage actif' : record ? 'Accord suspendu · progression conservée' : 'Rencontre possible' };
  });
  const proof = activeRecord && activeRecord.lessons.length < 3 ? freshProof(save, state, activeRecord) : null;
  const sessionReasons = [...(protectedReason ? [protectedReason] : []), ...reasons, ...(activeProfile ? cadetReasons(save, activeProfile) : ['Choisis d’abord un apprenti.'])];
  if (activeRecord?.lessons.length === 3) sessionReasons.push('Ces trois enseignements sont accomplis. Son rite Blooded doit encore être gagné dans une épreuve personnelle.');
  if (state?.active) sessionReasons.push('La séance engagée doit être terminée ou abandonnée.');
  if (activeRecord && !proof && !state?.active && activeRecord.lessons.length < 3) sessionReasons.push(activeProfile?.legacyCadet
    ? 'Rapporte une nouvelle séance du cercle des compagnons pour ce cadet, appuyée sur son retour vivant de chasse.'
    : `Rapporte une nouvelle victoire : ${apprenticeFieldReportLabelV2(activeProfile!)}. Le candidat restera au camp ; ton rapport servira à préparer l’exercice.`);
  return { state, revision: state?.revision ?? 0, protectedReason, reasons, candidates, activeRecord, activeProfile,
    availableProof: proof, canStart: !sessionReasons.length, startReasons: sessionReasons,
    active: state?.active && activeProfile ? { lesson: state.active, profile: activeProfile, plan: apprenticeLessonPlanV2(activeProfile, state.active.stage),
      run: replayApprenticeFieldV2(state.active.id, state.active.stage, state.active.tape)! } : null };
}

export function actApprenticeMentorshipV2(save: SaveGame, command: ApprenticeMentorshipCommandV2): ApprenticeMentorshipResultV2 {
  if (!validCommand(command)) return refuse('Ordre de mentorat invalide.');
  const inspection = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt), prior = inspection.state;
  if (!date(save.createdAt) || inspection.status !== 'absent' && inspection.status !== 'valid') return refuse('Le registre des apprentis est protégé.');
  if (command.expectedRevision !== (prior?.revision ?? 0)) return refuse('Ce dossier a changé. Relis-le avant ce geste.');
  if ((prior?.revision ?? 0) >= Number.MAX_SAFE_INTEGER - 1) return refuse('La limite de révision est atteinte.');
  if (closed(save)) return refuse('Cette vie active est close ; le mentorat reste dans la chronique.');
  const next: ApprenticeMentorshipStateV2 = prior ? JSON.parse(JSON.stringify(prior)) as ApprenticeMentorshipStateV2
    : { version: 2, ownerCreatedAt: save.createdAt, revision: 0, activeId: null, records: [], active: null, lastCommand: command };
  next.revision++; next.lastCommand = { ...command };
  const done = (message: string): ApprenticeMentorshipResultV2 => ({ ok: true, state: next, message });
  if (validApprenticeTrialCommandV5(command)) return actApprenticeTrialCommandV5(save, prior, next, command);
  if (command.type === 'abandon') {
    if (!prior?.active) return refuse('Aucune séance engagée.');
    const record = next.records.find(r => r.id === prior.active!.id)!; record.withdrawals = Math.min(999, record.withdrawals + 1); next.active = null;
    return done('Exercice interrompu. Les deux participants reviennent ; la preuve disponible peut servir à une nouvelle tentative.');
  }
  if (command.type === 'release') {
    if (!prior?.activeId || prior.active) return refuse(prior?.active ? 'Ramenez les deux participants avant de suspendre l’accord.' : 'Aucun accord actif.');
    const deployed = inspectCompanionResidence(save.companionResidence, save.createdAt).state?.members.find(m => m.id === prior.activeId)?.deployment;
    if (deployed || save.planetArrival?.insertion?.memberIds?.some(id => id === prior.activeId))
      return refuse('Confirme le retour de la sortie supervisée avant de suspendre cet accord.');
    next.activeId = null; return done('L’apprenti conserve son histoire et ses exercices. Il pourra accepter de reprendre cette formation ; aucun rang ne lui a été acheté.');
  }
  const reasons = teachingReasons(save); if (reasons.length) return refuse(reasons[0]);
  if (command.type === 'enroll') {
    const profile = apprenticeProfileV2(command.id)!, locked = cadetReasons(save, profile); if (locked.length) return refuse(locked[0]);
    if (prior?.activeId || prior?.active) return refuse('Un seul accord d’apprentissage personnel peut être actif à la fois.');
    const existing = next.records.find(r => r.id === profile.id);
    if (existing?.trialV5?.status === 'blooded') return refuse('Ce rite personnel est déjà reconnu. Choisis un autre apprentissage ; ses acquis restent conservés.');
    if (existing && existing.style !== command.style) return refuse('La méthode choisie et la progression de cet accord restent conservées à la reprise.');
    if (!existing) {
      const baseline = Object.fromEntries(APPRENTICE_MISSION_IDS_V2.map(mission => [mission, save.missionProgress[mission]?.completions ?? 0])) as Record<MissionId, number>;
      const legacyBaseline = profile.legacyCadet ? inspectCompanionResidence(save.companionResidence, save.createdAt).state?.trainingV23?.find(t => t.id === profile.legacyCadet)?.completed.length ?? 0 : 0;
      next.records.push({ id: profile.id, style: command.style, acceptedRevision: next.revision, baseline, legacyBaseline, lessons: [], withdrawals: 0 });
    }
    next.activeId = profile.id;
    return done(`${profile.name} accepte cet accord. ${profile.preferredStyle === command.style ? 'La méthode proposée rejoint ce que cet individu demande.' : 'La méthode diffère de sa préférence ; vous devrez éprouver cet accord dans les gestes.'}`);
  }
  const record = next.records.find(r => r.id === next.activeId), profile = record ? apprenticeProfileV2(record.id) : null;
  if (!record || !profile) return refuse('Aucun apprenti n’a accepté ton enseignement.');
  const locked = cadetReasons(save, profile); if (locked.length) return refuse(locked[0]);
  if (command.type === 'start-lesson') {
    if (prior?.active || record.lessons.length >= 3) return refuse('Cette séance ne peut pas commencer dans l’état actuel de l’accord.');
    const proof = freshProof(save, prior, record); if (!proof) return refuse(profile.legacyCadet ? 'Une nouvelle séance du cercle des compagnons propre à ce cadet est nécessaire.' : 'Une nouvelle victoire de chasse du mentor est nécessaire pour préparer cet exercice.');
    next.active = { id: profile.id, stage: record.lessons.length, proof, tape: [] };
    return done(`${profile.chapters[record.lessons.length]} : les deux participants rejoignent le cercle d’exercice.`);
  }
  if (!prior?.active) return refuse('Aucune séance n’est engagée.');
  if (!proofStillPresent(save, prior.active)) return refuse('Le retour de chasse lié à cette séance n’est plus présent. Replie l’exercice avant de réparer le dossier.');
  const run = replayApprenticeFieldV2(profile.id, prior.active.stage, prior.active.tape)!;
  if (command.type === 'field') {
    const field = stepApprenticeFieldV2(profile, prior.active.stage, run, command.action);
    if (!field) return refuse('Ce geste n’est pas possible : vérifie la ligne de vue, la distance, le souffle et le repère suivant.');
    next.active!.tape = field.tape; return done(field.message);
  }
  if (run.phase !== 'complete') return refuse('Les deux objectifs et le retour commun doivent être joués avant le débrief.');
  record.lessons.push(JSON.parse(JSON.stringify(prior.active)) as ApprenticeLessonV2); next.active = null;
  return done(`${profile.reactions.confidence} ${record.lessons.length === 3 ? 'Les trois enseignements sont consignés. Il reste à gagner son propre rite Blooded ; cette formation ne le prononce pas.' : 'Cette leçon est consignée. La suivante attend un nouveau retour réel.'}`);
}
/** Same transaction discipline as the existing life ledger: imports cannot
 * replace a tape by a completion flag, clear an agreement or replay a payout. */
export function apprenticeMentorshipSuccessorV2(previous: SaveGame, requested: SaveGame): boolean {
  if (JSON.stringify(previous.apprenticeMentorshipV2 ?? null) === JSON.stringify(requested.apprenticeMentorshipV2 ?? null)) return true;
  if (previous.createdAt !== requested.createdAt) return false;
  const inspection = inspectApprenticeMentorshipV2(requested.apprenticeMentorshipV2, previous.createdAt);
  if (!inspection.state) return false;
  if (inspection.state.lastCommand.type === 'trial-return') return apprenticeTrialReturnSuccessorV5(previous, requested);
  const result = actApprenticeMentorshipV2(previous, inspection.state.lastCommand);
  return result.ok && JSON.stringify(result.state) === JSON.stringify(inspection.state);
}
