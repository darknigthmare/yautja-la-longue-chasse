import type { MissionId, MissionResult, SaveGame } from '../types';
import { isShipId, type ShipId } from '../shipCatalogue';
import { chronicleRankAtLeast, getChronicleRank } from './clanChronicle';
import { getHunterSocialStandingV1 } from './hunterSocialStandingV1';
import { companionHasRecruitment, companionObservationRoom, companionResidenceAvailability, companionResidencePresence,
  inspectCompanionResidence, sameCompanionHost, type CompanionHost, type CompanionResidenceObservation } from './companionResidence';
import { isCompanionMasteryEligibleV22, MASTERY_V22_MAX_RECEIPTS } from './companionMasteryV22';
import { expeditionMemberIds, expeditionTrioReady, inspectExpeditionRoster, normalizePlanetInsertionPlan, samePlanetInsertion, type PlanetInsertionPlan } from './planetInsertion';
import { inspectApprenticeMentorshipV2, type ApprenticeMentorshipResultV2, type ApprenticeMentorshipStateV2 } from './apprenticeMentorshipV2';
import { apprenticeProfileV2 } from './apprenticeRosterV2';
import { inspectApprenticeTrialEvidenceV5, inspectApprenticeTrialIntentV5,
  type ApprenticeTrialEvidenceV5, type ApprenticeTrialIntentV5 } from './apprenticeTrialNativeV5';
import { apprenticeCeremonyResponseV5, apprenticeTrialMissionV5, apprenticeTrialProfileV5,
  isApprenticeTrialIdV5, type ApprenticeCeremonyKindV5, type ApprenticeTrialIdV5 } from './apprenticeTrialProfilesV5';

export interface ApprenticeTrialReceiptV5 { native: ApprenticeTrialEvidenceV5; completedAt: string }
export interface ApprenticeTrialRecordV5 {
  version: 1; acceptedRevision: number; missionId: MissionId; baselineAttempts: number;
  status: 'prepared' | 'awaiting-ceremony' | 'blooded'; receipt: ApprenticeTrialReceiptV5 | null;
  assembly: { host: CompanionHost; witnessId: string; atRevision: number } | null;
  ceremony: { kind: ApprenticeCeremonyKindV5; host: CompanionHost; witnessId: string; atRevision: number } | null;
}
export type ApprenticeTrialCommandV5 = (
  | { type: 'trial-prepare'; id: ApprenticeTrialIdV5 }
  | { type: 'trial-cancel'; id: ApprenticeTrialIdV5 }
  | { type: 'trial-assemble'; id: ApprenticeTrialIdV5; host: CompanionHost; observation: CompanionResidenceObservation }
  | { type: 'trial-recognize'; id: ApprenticeTrialIdV5; kind: ApprenticeCeremonyKindV5 | 'defer';
      host: CompanionHost; observation: CompanionResidenceObservation }
  /** Internal mission settlement only; the ordinary menu reducer refuses it. */
  | { type: 'trial-return'; id: ApprenticeTrialIdV5; receipt: ApprenticeTrialReceiptV5 }
) & { expectedRevision: number };
type Session = { ownerSaveCreatedAt: string; missionId: string; encounterRun: number; runId?: string };
const object = (raw: unknown): raw is Record<string, unknown> => !!raw && typeof raw === 'object' && !Array.isArray(raw);
const exact = (raw: Record<string, unknown>, keys: readonly string[]) => Object.keys(raw).length === keys.length && keys.every(key => Object.hasOwn(raw, key));
const count = (raw: unknown): raw is number => typeof raw === 'number' && Number.isSafeInteger(raw) && raw >= 0 && raw < Number.MAX_SAFE_INTEGER;
const date = (raw: unknown): raw is string => typeof raw === 'string' && raw.length <= 64 && /^\d{4}-\d{2}-\d{2}T/.test(raw) && Number.isFinite(Date.parse(raw));
const equal = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);
function validHost(raw: unknown): raw is CompanionHost {
  return object(raw) && exact(raw, ['kind', 'shipId']) &&
    (raw.kind === 'personal' && isShipId(raw.shipId) || raw.kind === 'clan' && raw.shipId === 'avp-predator-mothership');
}
function receipt(raw: unknown): ApprenticeTrialReceiptV5 | null {
  if (!object(raw) || !exact(raw, ['native', 'completedAt']) || !date(raw.completedAt)) return null;
  const native = inspectApprenticeTrialEvidenceV5(raw.native);
  return native && Date.parse(raw.completedAt) >= Date.parse(native.intent.ownerCreatedAt) ? { native, completedAt: raw.completedAt } : null;
}
export function validApprenticeTrialCommandV5(raw: unknown): raw is ApprenticeTrialCommandV5 {
  if (!object(raw) || !count(raw.expectedRevision) || !isApprenticeTrialIdV5(raw.id)) return false;
  if (raw.type === 'trial-prepare' || raw.type === 'trial-cancel') return exact(raw, ['type', 'id', 'expectedRevision']);
  if (raw.type === 'trial-return') return exact(raw, ['type', 'id', 'receipt', 'expectedRevision']) && receipt(raw.receipt)?.native.intent.id === raw.id;
  return (raw.type === 'trial-recognize' && exact(raw, ['type', 'id', 'kind', 'host', 'observation', 'expectedRevision']) &&
    ['shared', 'quiet', 'defer'].includes(String(raw.kind)) ||
    raw.type === 'trial-assemble' && exact(raw, ['type', 'id', 'host', 'observation', 'expectedRevision'])) &&
    validHost(raw.host) && object(raw.observation) &&
    exact(raw.observation, ['site', 'roomId', 'x', 'y']) && ['personal', 'clan'].includes(String(raw.observation.site)) &&
    typeof raw.observation.roomId === 'string' && typeof raw.observation.x === 'number' && Number.isFinite(raw.observation.x) &&
    typeof raw.observation.y === 'number' && Number.isFinite(raw.observation.y);
}
export function inspectApprenticeTrialRecordV5(raw: unknown, id: string, owner: string, revision: number): ApprenticeTrialRecordV5 | null {
  if (!isApprenticeTrialIdV5(id) || !object(raw) || !exact(raw, ['version', 'acceptedRevision', 'missionId', 'baselineAttempts', 'status', 'receipt', 'assembly', 'ceremony']) ||
      raw.version !== 1 || !count(raw.acceptedRevision) || raw.acceptedRevision < 1 || raw.acceptedRevision > revision ||
      raw.missionId !== apprenticeTrialMissionV5(id) || !count(raw.baselineAttempts) ||
      !['prepared', 'awaiting-ceremony', 'blooded'].includes(String(raw.status))) return null;
  const accepted: ApprenticeTrialRecordV5 = { version: 1, acceptedRevision: raw.acceptedRevision,
    missionId: apprenticeTrialMissionV5(id), baselineAttempts: raw.baselineAttempts,
    status: raw.status as ApprenticeTrialRecordV5['status'], receipt: null, assembly: null, ceremony: null };
  if (raw.status === 'prepared') return raw.receipt === null && raw.assembly === null && raw.ceremony === null ? accepted : null;
  const proof = receipt(raw.receipt), intent = proof?.native.intent;
  if (!proof || !intent || intent.ownerCreatedAt !== owner || intent.id !== id || intent.missionId !== raw.missionId ||
      intent.acceptedRevision !== raw.acceptedRevision || intent.encounterRun < raw.baselineAttempts) return null;
  accepted.receipt = proof;
  if (raw.assembly !== null) {
    const assembly = raw.assembly;
    if (raw.status !== 'awaiting-ceremony' || !object(assembly) || !exact(assembly, ['host', 'witnessId', 'atRevision']) ||
        !validHost(assembly.host) || assembly.witnessId !== intent.witnessId || !count(assembly.atRevision) ||
        assembly.atRevision <= raw.acceptedRevision || assembly.atRevision > revision) return null;
    accepted.assembly = { host: { ...assembly.host }, witnessId: intent.witnessId, atRevision: assembly.atRevision };
  }
  if (raw.status === 'awaiting-ceremony') return raw.ceremony === null ? accepted : null;
  const ceremony = raw.ceremony;
  if (!object(ceremony) || !exact(ceremony, ['kind', 'host', 'witnessId', 'atRevision']) ||
      !['shared', 'quiet'].includes(String(ceremony.kind)) || !validHost(ceremony.host) || ceremony.witnessId !== intent.witnessId ||
      !count(ceremony.atRevision) || ceremony.atRevision <= raw.acceptedRevision || ceremony.atRevision > revision) return null;
  accepted.ceremony = { kind: ceremony.kind as ApprenticeCeremonyKindV5, host: { ...ceremony.host }, witnessId: intent.witnessId, atRevision: ceremony.atRevision };
  return accepted;
}
function officialReason(save: SaveGame): string | null {
  if (save.lifePathsV1?.retirement || save.hardcoreV155?.death || save.blackGodV162?.sacrifice || save.exileFinaleV1?.lastHunt) return 'Cette vie de mentor est close ; la mémoire reste conservée.';
  const rank = save.prologue ? getChronicleRank(save.prologue.chronicle) : save.profile.rankId;
  if (!chronicleRankAtLeast(rank, 'blooded')) return 'Le mentor doit avoir fait reconnaître son propre rite Blooded.';
  const standing = getHunterSocialStandingV1(save);
  return standing.clanTrainingAllowed ? null : 'La reconnaissance officielle attend le rétablissement des droits du mentor.';
}
export function apprenticeTrialPreparationReasonV5(save: SaveGame, id: ApprenticeTrialIdV5): string | null {
  const official = officialReason(save); if (official) return official;
  const mentor = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt);
  if (mentor.status === 'future-version' || mentor.status === 'invalid-save') return 'Le dossier de mentorat est protégé.';
  const record = mentor.state?.records.find(row => row.id === id);
  if (!record || record.lessons.length !== 3 || mentor.state?.activeId !== id) return 'Termine ses trois enseignements et reprends son accord personnel avant de proposer cette épreuve.';
  if (mentor.state.active || save.planetArrivalRun || save.lifePathsV1?.active || save.badBloodPredationV2?.active ||
      save.badBloodNativeV3?.active || save.spaceRoutesV159?.trip || save.reserveHuntV1?.active) return 'Termine l’exercice ou la sortie en cours avant de proposer cette épreuve.';
  const registry = inspectCompanionResidence(save.companionResidence, save.createdAt);
  if (registry.status !== 'valid') return 'Son accord de bord doit être confirmé dans un registre lisible.';
  const member = registry.state?.members.find(row => row.id === id);
  if (!member || !companionHasRecruitment(save, id) || member.relation !== 'active' || !member.installation) return 'Son accord de bord et son alcôve doivent être prêts.';
  if (companionResidenceAvailability(save, member) !== 'ready' || member.deployment || member.refit) return 'L’apprenti doit être vivant, disponible et revenu de sortie.';
  if (registry.state?.loyalty?.some(row => row.id === id && row.status === 'independent')) return 'Son choix d’une route indépendante reste respecté.';
  return null;
}
export function apprenticeTrialAssemblyReasonV5(save: SaveGame, id: ApprenticeTrialIdV5, host: CompanionHost,
  observation: CompanionResidenceObservation | null): string | null {
  const official = officialReason(save); if (official) return official;
  const mentor = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt).state;
  const trial = mentor?.records.find(row => row.id === id)?.trialV5;
  if (!trial || trial.status !== 'awaiting-ceremony' || !trial.receipt) return 'Une épreuve personnelle revenue avec son témoin doit être consignée avant la cérémonie.';
  if (mentor?.active || save.planetArrivalRun || save.spaceRoutesV159?.trip || save.lifePathsV1?.active ||
      save.badBloodPredationV2?.active || save.badBloodNativeV3?.active || save.reserveHuntV1?.active)
    return 'Le retour et les autres opérations doivent être clos avant la cérémonie.';
  const selectedShipId = host.kind === 'personal' ? host.shipId : 'classic-predator-spaceship';
  const room = companionObservationRoom({ save, selectedShipId, ownedShipIds: host.kind === 'personal' ? [host.shipId] : [],
    active: true, site: host.kind, observation });
  if (room !== (host.kind === 'personal' ? 'clan-archives' : 'archives')) return 'Rejoins réellement les archives de la coque où se trouvent l’apprenti et son témoin.';
  const registry = inspectCompanionResidence(save.companionResidence, save.createdAt).state;
  if (mentor?.records.some(row => row.id !== id && row.trialV5?.assembly))
    return 'Une autre assemblée attend sa conclusion aux archives. Termine-la ou diffère sa marque.';
  const witnesses = [id, trial.receipt.native.intent.witnessId];
  const present = companionResidencePresence(save, host);
  for (const person of witnesses) {
    const member = registry?.members.find(row => row.id === person), actor = present.find(row => row.id === person);
    if (!member || !actor?.avatarVisible || !actor.serviceAvailable || actor.trainingActiveV24 || member.relation !== 'active' || member.refit || member.deployment ||
        registry?.trainingV23?.some(row => !!row.active && (row.id === person || row.active.mentorId === person)) ||
        !sameCompanionHost(member.installation?.host, host) || companionResidenceAvailability(save, member) !== 'ready')
      return 'L’apprenti et le témoin revenu de cette même chasse doivent être présents, disponibles et installés sur cette coque. Termine leurs soins ou leur transfert avant le rite.';
  }
  return null;
}
export function apprenticeTrialCeremonyReasonV5(save: SaveGame, id: ApprenticeTrialIdV5, host: CompanionHost,
  observation: CompanionResidenceObservation | null): string | null {
  const reason = apprenticeTrialAssemblyReasonV5(save, id, host, observation); if (reason) return reason;
  const trial = apprenticeTrialRecordForV5(save, id);
  if (!trial?.assembly || !sameCompanionHost(trial.assembly.host, host))
    return 'Invite d’abord l’apprenti et son témoin aux archives pour les réunir devant toi.';
  const room = host.kind === 'personal' ? 'clan-archives' : 'archives';
  const present = companionResidencePresence(save, host);
  return [id, trial.assembly.witnessId].every(person => present.some(actor => actor.id === person && actor.avatarVisible &&
    actor.serviceAvailable && actor.avatarRoomId === room && actor.ceremonyActiveV5)) ? null :
    'L’apprenti et le témoin doivent tous deux avoir rejoint cette assemblée dans les archives.';
}
/** Dismissing an invitation grants no rank and must remain possible when a
 * guest has since left, become unavailable or died. The mentor still visits
 * the real archives of the invited hull; the proof itself is retained. */
export function apprenticeTrialDeferReasonV5(save: SaveGame, id: ApprenticeTrialIdV5, host: CompanionHost,
  observation: CompanionResidenceObservation | null): string | null {
  const mentor = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt);
  const trial = mentor.state?.records.find(row => row.id === id)?.trialV5;
  if (!trial || trial.status !== 'awaiting-ceremony' || !trial.assembly || !sameCompanionHost(trial.assembly.host, host))
    return 'Aucune assemblée de cette épreuve n’attend sur cette coque.';
  if (mentor.state?.active || save.planetArrivalRun || save.spaceRoutesV159?.trip || save.lifePathsV1?.active ||
      save.badBloodPredationV2?.active || save.badBloodNativeV3?.active || save.reserveHuntV1?.active)
    return 'Termine la sortie ou l’opération active avant de reporter cette assemblée.';
  const selectedShipId = host.kind === 'personal' ? host.shipId : 'classic-predator-spaceship';
  const room = companionObservationRoom({ save, selectedShipId, ownedShipIds: host.kind === 'personal' ? [host.shipId] : [],
    active: true, site: host.kind, observation });
  return room === (host.kind === 'personal' ? 'clan-archives' : 'archives') ? null
    : 'Rejoins les archives de la coque invitée pour reporter l’assemblée sans perdre son épreuve.';
}
/** A location projection only. The residence ledger still validates the real
 * recruits, ship assignment, health and competing training reservations. */
export function apprenticeTrialAssemblyForV5(save: Pick<SaveGame, 'createdAt' | 'apprenticeMentorshipV2'>, host: CompanionHost) {
  const state = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt).state;
  const assemblies = state?.records.filter(row => row.trialV5?.status === 'awaiting-ceremony' && row.trialV5.assembly) ?? [];
  const row = assemblies.length === 1 ? assemblies[0] : null;
  return row && isApprenticeTrialIdV5(row.id) && row.trialV5?.assembly && sameCompanionHost(row.trialV5.assembly.host, host)
    ? { id: row.id, witnessId: row.trialV5.receipt!.native.intent.witnessId } : null;
}
export function actApprenticeTrialCommandV5(save: SaveGame, prior: ApprenticeMentorshipStateV2 | null,
  next: ApprenticeMentorshipStateV2, command: ApprenticeTrialCommandV5): ApprenticeMentorshipResultV2 {
  const fail = (message: string): ApprenticeMentorshipResultV2 => ({ ok: false, message });
  const record = next.records.find(row => row.id === command.id);
  if (!prior || !record) return fail('Cet apprentissage doit être accepté et accompli avant son épreuve.');
  if (command.type === 'trial-return') return fail('Une conversation ne peut pas fabriquer un retour de terrain.');
  if (command.type === 'trial-prepare') {
    const reason = apprenticeTrialPreparationReasonV5(save, command.id); if (reason) return fail(reason);
    if (record.trialV5) return fail('Son épreuve possède déjà un dossier. Reprends-le sans créer une seconde marque.');
    record.trialV5 = { version: 1, acceptedRevision: next.revision, missionId: apprenticeTrialMissionV5(command.id),
      baselineAttempts: save.missionProgress[apprenticeTrialMissionV5(command.id)].attempts, status: 'prepared', receipt: null, assembly: null, ceremony: null };
    return { ok: true, state: next, message: apprenticeTrialProfileV5(command.id)!.invitation };
  }
  if (command.type === 'trial-cancel') {
    const reason = apprenticeTrialPreparationReasonV5(save, command.id); if (reason) return fail(reason);
    if (record.trialV5?.status !== 'prepared') return fail('Seule une épreuve sans preuve consignée peut être retirée.');
    delete record.trialV5;
    return { ok: true, state: next, message: 'La proposition est retirée. Ses enseignements et ses anciennes sorties restent conservés ; aucune marque n’est attribuée.' };
  }
  const trial = record.trialV5!;
  if (command.type === 'trial-assemble') {
    const reason = apprenticeTrialAssemblyReasonV5(save, command.id, command.host, command.observation); if (reason) return fail(reason);
    if (trial.assembly) return fail('Cette assemblée est déjà invitée. Reprends-la aux archives de cette coque.');
    trial.assembly = { host: { ...command.host }, witnessId: trial.receipt!.native.intent.witnessId, atRevision: next.revision };
    return { ok: true, state: next, message: `${apprenticeProfileV2(command.id)!.name} et son témoin rejoignent les archives. La marque attend encore votre choix.` };
  }
  const reason = command.kind === 'defer' ? apprenticeTrialDeferReasonV5(save, command.id, command.host, command.observation)
    : apprenticeTrialCeremonyReasonV5(save, command.id, command.host, command.observation);
  if (reason) return fail(reason);
  trial.assembly = null;
  if (command.kind === 'defer') return { ok: true, state: next, message: `L’assemblée de ${apprenticeProfileV2(command.id)!.name} est reportée. L’invitation est levée et son épreuve reste conservée ; aucune marque n’est attribuée.` };
  trial.status = 'blooded'; trial.ceremony = { kind: command.kind, host: { ...command.host },
    witnessId: trial.receipt!.native.intent.witnessId, atRevision: next.revision };
  if (next.activeId === command.id) next.activeId = null;
  return { ok: true, state: next, message: apprenticeCeremonyResponseV5(command.id, command.kind) };
}

/** Freeze this only at a NEW accepted native departure. Existing checkpoints
 * without this intent must never be retrofitted with an accepted trial. */
export function apprenticeTrialIntentForHuntV5(save: SaveGame, plan: PlanetInsertionPlan, shipId: ShipId,
  binding: { runId: string; missionId: MissionId; encounterRun: number }): ApprenticeTrialIntentV5 | null {
  const mentor = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt).state;
  const id = mentor?.activeId;
  if (!isApprenticeTrialIdV5(id) || apprenticeTrialPreparationReasonV5(save, id) || plan.team !== 'triad' ||
      !expeditionTrioReady(save.expeditionRoster, save.createdAt, shipId, plan)) return null;
  const trial = mentor!.records.find(row => row.id === id)?.trialV5, selected = expeditionMemberIds(plan);
  if (!trial || trial.status !== 'prepared' || trial.missionId !== binding.missionId || !selected.includes(id) ||
      save.missionProgress[binding.missionId].attempts !== binding.encounterRun || binding.encounterRun < trial.baselineAttempts) return null;
  const witnessId = selected.find(member => member !== id); if (!witnessId) return null;
  const registry = inspectCompanionResidence(save.companionResidence, save.createdAt).state;
  if (![id, witnessId].every(memberId => registry?.members.some(member => member.id === memberId &&
      member.relation === 'active' && !member.refit && !member.deployment && member.installation?.host.kind === 'personal' &&
      member.installation.host.shipId === shipId && companionResidenceAvailability(save, member) === 'ready'))) return null;
  return inspectApprenticeTrialIntentV5({ version: 1, ownerCreatedAt: save.createdAt, id, missionId: binding.missionId,
    acceptedRevision: trial.acceptedRevision, runId: binding.runId, encounterRun: binding.encounterRun, witnessId });
}
export function apprenticeTrialIntentForResumeV5(save: SaveGame, raw: unknown, plan: PlanetInsertionPlan, shipId: ShipId,
  binding: { runId: string; missionId: MissionId; encounterRun: number }): ApprenticeTrialIntentV5 | null {
  const intent = inspectApprenticeTrialIntentV5(raw), arrival = save.planetArrival, run = save.planetArrivalRun;
  const trial = intent ? apprenticeTrialRecordForV5(save, intent.id) : null;
  if (!intent || !trial || trial.status !== 'prepared' || intent.acceptedRevision !== trial.acceptedRevision ||
      intent.ownerCreatedAt !== save.createdAt || intent.runId !== binding.runId || intent.missionId !== binding.missionId ||
      intent.encounterRun !== binding.encounterRun || intent.encounterRun < trial.baselineAttempts ||
      save.missionProgress[intent.missionId].attempts !== intent.encounterRun || !arrival || !run ||
      arrival.runId !== intent.runId || arrival.missionId !== intent.missionId || arrival.encounterRun !== intent.encounterRun ||
      arrival.personalShipId !== shipId || !samePlanetInsertion(arrival.insertion, plan) || plan.team !== 'triad' ||
      ![intent.id, intent.witnessId].every(id => expeditionMemberIds(plan).includes(id)) ||
      !equal(run.configuration.apprenticeTrialV5, intent)) return null;
  return intent;
}
function admittedReturn(before: SaveGame, progressed: SaveGame, proof: ApprenticeTrialReceiptV5): boolean {
  const intent = proof.native.intent, trial = inspectApprenticeMentorshipV2(before.apprenticeMentorshipV2, before.createdAt).state?.records.find(row => row.id === intent.id)?.trialV5;
  const arrival = before.planetArrival, run = before.planetArrivalRun;
  if (!trial || trial.status !== 'prepared' || !equal(trial.acceptedRevision, intent.acceptedRevision) || before.createdAt !== progressed.createdAt ||
      intent.ownerCreatedAt !== before.createdAt || intent.encounterRun < trial.baselineAttempts || !arrival || !run || arrival.status !== 'complete' ||
      arrival.runId !== intent.runId || arrival.missionId !== intent.missionId || arrival.encounterRun !== intent.encounterRun ||
      run.runId !== intent.runId || !equal(inspectApprenticeTrialIntentV5(run.configuration.apprenticeTrialV5), intent)) return false;
  const oldProgress = before.missionProgress[intent.missionId], newProgress = progressed.missionProgress[intent.missionId];
  if (oldProgress.attempts !== intent.encounterRun || newProgress.attempts !== oldProgress.attempts + 1 ||
      newProgress.completions !== oldProgress.completions + 1 || newProgress.lastPlayedAt !== proof.completedAt) return false;
  const rosterBefore = inspectExpeditionRoster(before.expeditionRoster, before.createdAt).state;
  const rosterAfter = inspectExpeditionRoster(progressed.expeditionRoster, progressed.createdAt).state;
  if (!rosterBefore || !rosterAfter || rosterBefore.settledRunIds.includes(intent.runId) || !rosterAfter.settledRunIds.includes(intent.runId) ||
      ![intent.id, intent.witnessId].every(id => rosterAfter.members.some(member => member.id === id && ['ready', 'recovering'].includes(member.availability)))) return false;
  const residenceBefore = inspectCompanionResidence(before.companionResidence, before.createdAt).state;
  const residenceAfter = inspectCompanionResidence(progressed.companionResidence, progressed.createdAt).state;
  if (![intent.id, intent.witnessId].every(id => residenceBefore?.members.some(member => member.id === id &&
      member.deployment?.missionId === intent.missionId && member.deployment.encounterRun === intent.encounterRun))) return false;
  const receipts = residenceAfter?.masteryV22?.find(record => record.id === intent.id)?.receipts ?? [];
  if (receipts.some(row => row.runId === intent.runId && row.missionId === intent.missionId &&
      row.encounterRun === intent.encounterRun && row.completedAt === proof.completedAt)) return true;
  // V22 stops adding at its fixed cap. The current successful paired return
  // was still validated above; a full unchanged ledger cannot erase that act.
  const priorReceipts = residenceBefore?.masteryV22?.find(record => record.id === intent.id)?.receipts ?? [];
  return receipts.length === MASTERY_V22_MAX_RECEIPTS && equal(priorReceipts, receipts);
}
function commitReturn(before: SaveGame, progressed: SaveGame, proof: ApprenticeTrialReceiptV5): ApprenticeMentorshipResultV2 {
  const prior = inspectApprenticeMentorshipV2(before.apprenticeMentorshipV2, before.createdAt).state;
  if (!prior || prior.revision >= Number.MAX_SAFE_INTEGER - 1 || !admittedReturn(before, progressed, proof))
    return { ok: false, message: 'La preuve personnelle ne correspond pas au départ accepté et aux deux retours vivants.' };
  const next: ApprenticeMentorshipStateV2 = JSON.parse(JSON.stringify(prior));
  next.revision++; next.lastCommand = { type: 'trial-return', id: proof.native.intent.id, receipt: proof, expectedRevision: prior.revision };
  const trial = next.records.find(row => row.id === proof.native.intent.id)!.trialV5!;
  trial.status = 'awaiting-ceremony'; trial.receipt = proof;
  return { ok: true, state: next, message: 'Son épreuve personnelle et le retour du témoin sont consignés. La marque attend encore son choix et la cérémonie aux archives.' };
}
export function settleApprenticeTrialV5(before: SaveGame, progressed: SaveGame, result: MissionResult, session: Session | null): ApprenticeMentorshipResultV2 | null {
  const native = inspectApprenticeTrialEvidenceV5(result.apprenticeTrialV5);
  if (!native) return null;
  const intent = native.intent, outcome = result.insertionOutcome;
  if (result.outcome !== 'success' || result.missionId !== intent.missionId || !session || session.ownerSaveCreatedAt !== before.createdAt ||
      session.runId !== intent.runId || session.missionId !== intent.missionId || session.encounterRun !== intent.encounterRun ||
      !outcome || outcome.runId !== intent.runId || outcome.plan.team !== 'triad' ||
      ![intent.id, intent.witnessId].every(id => expeditionMemberIds(outcome.plan).includes(id) && outcome.extracted.includes(id) &&
        outcome.members.some(member => member.id === id && member.status === 'extracted' && member.health > 0))) return null;
  const proof = receipt({ native, completedAt: result.completedAt });
  return proof ? commitReturn(before, progressed, proof) : null;
}
export function apprenticeTrialReturnSuccessorV5(previous: SaveGame, requested: SaveGame): boolean {
  const state = inspectApprenticeMentorshipV2(requested.apprenticeMentorshipV2, previous.createdAt).state;
  if (state?.lastCommand.type !== 'trial-return') return false;
  const replay = commitReturn(previous, requested, state.lastCommand.receipt);
  return replay.ok && equal(replay.state, state);
}
export function apprenticeTrialRecordForV5(save: Pick<SaveGame, 'createdAt' | 'apprenticeMentorshipV2'>, id: string) {
  return inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt).state?.records.find(row => row.id === id)?.trialV5 ?? null;
}

/** Import consistency is checked against the existing campaign owners. The
 * rolling expedition list keeps only 64 runs; permanent V22 receipts remain
 * authoritative after that window. A full V22 ledger stops accepting new
 * receipts, so the trial's own permanent receipt preserves later acts.
 * This is not a signature against file edits. */
export function apprenticeTrialCampaignConsistencyV5(save: SaveGame): { allowed: boolean; reason: string } {
  const refuse = (reason: string) => ({ allowed: false, reason });
  const configuration = save.planetArrivalRun?.configuration;
  if (configuration?.apprenticeTrialV5 !== undefined) {
    const arrival = save.planetArrival, plan = normalizePlanetInsertionPlan(configuration.insertion);
    if (!arrival || !plan || !isShipId(configuration.insertionShipId) ||
        !apprenticeTrialIntentForResumeV5(save, configuration.apprenticeTrialV5, plan, configuration.insertionShipId,
          { runId: arrival.runId, missionId: arrival.missionId, encounterRun: arrival.encounterRun }))
      return refuse('La proposition d’épreuve figée ne correspond pas au départ réellement conservé dans cette campagne.');
  }
  const mentor = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt);
  const records = mentor.state?.records.filter(row => row.trialV5) ?? [];
  if (!records.length) return { allowed: true, reason: 'Aucune épreuve individuelle à recouper.' };
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt).state;
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt).state;
  if (!residence || !roster) return refuse('Une épreuve individuelle exige ses registres de résidence et d’expédition.');
  if (records.filter(row => row.trialV5?.assembly).length > 1) return refuse('Une seule assemblée personnelle peut être ouverte à la fois.');
  for (const record of records) {
    const trial = record.trialV5!, progress = save.missionProgress[trial.missionId];
    if (!progress || progress.attempts < trial.baselineAttempts || !residence.members.some(row => row.id === record.id))
      return refuse('La proposition d’épreuve ne correspond pas à son accord et à la progression de cette campagne.');
    if (!trial.receipt) continue;
    const proof = trial.receipt, intent = proof.native.intent;
    if (progress.attempts <= intent.encounterRun || progress.completions < 1 || progress.status !== 'completed' ||
        ![intent.id, intent.witnessId].every(id => roster.members.some(row => row.id === id)) ||
        !roster.settledRunIds.includes(intent.runId) && roster.settledRunIds.length < 64)
      return refuse('Le retour de l’épreuve individuelle manque dans la progression ou dans le registre d’expédition.');
    for (const id of [intent.id, intent.witnessId]) {
      if (!isCompanionMasteryEligibleV22(id)) continue;
      const receipts = residence.masteryV22?.find(row => row.id === id)?.receipts ?? [];
      const present = receipts.some(row => row.runId === intent.runId && row.missionId === intent.missionId &&
        row.encounterRun === intent.encounterRun && row.completedAt === proof.completedAt);
      if (!present && receipts.length < MASTERY_V22_MAX_RECEIPTS)
        return refuse('La preuve individuelle ne retrouve pas le retour vivant de l’apprenti ou de son témoin dans leurs propres acquis.');
    }
  }
  return { allowed: true, reason: 'Épreuves recoupées avec les retours personnels et la campagne.' };
}
