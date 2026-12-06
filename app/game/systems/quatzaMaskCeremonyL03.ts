/**
 * L-03 — La cérémonie du masque (docs/campagne/BIBLE_DE_CAMPAGNE.md,
 * « Campagne révisée lore 1:1 », L-02/L-03; user decision of 5 December 2026).
 *
 * After the trio presented the Quatza-Rij skin and skull to the clan witness,
 * the Elders wear the ceremonial mask (Quatza-Rij skin and bone, three circles
 * on the brow, no laser sight), the trio presents the skull, the Elders name
 * the three hunters adult members of the clan and the player receives the
 * three circles. Validation: Young Blood (`quatza-rij-mask-ceremony`).
 *
 * The scene is short: its gestures stay local until the final one, which is
 * replayed here in full and written once (evidence + rite). Leaving midway
 * restarts the ceremony; nothing partial is saved.
 */
import type { SaveGame } from '../types';
import {
  CHRONICLE_EVIDENCE, CHRONICLE_RITES, chronicleUsesLegacyRiteOrder, getChronicleRank, normalizeClanChronicle,
  performChronicleRite, recordChronicleEvidence, type ClanChronicle,
} from './clanChronicle';
import { rankTrialsBlockedV147 } from './honorTribunalV147';
import {
  QUATZA_COMPANION_NAMES, inspectQuatzaRij, quatzaCampaignMatchesSave, replayQuatzaAttempt,
} from './quatzaRij';

/** Hall positions (world x, px). Tuning data for the scene layout. */
export const QUATZA_MASK_CEREMONY_POSTS = { entry: 90, altar: 360, elders: 640, brazier: 900 } as const;
export const QUATZA_MASK_CEREMONY_WIDTH = 1040;
export const QUATZA_MASK_CEREMONY_STEP = 30;
export const QUATZA_MASK_CEREMONY_REACH = 48;

export const QUATZA_MASK_CEREMONY_ACTIONS = [
  'present-skull', 'kneel-before-masks', 'hear-naming', 'receive-circles',
] as const;
export type QuatzaMaskCeremonyAction = typeof QUATZA_MASK_CEREMONY_ACTIONS[number];
export type QuatzaMaskCeremonyGesture = { type: 'walk'; direction: -1 | 1 } | { type: 'act'; action: QuatzaMaskCeremonyAction };
export interface QuatzaMaskCeremonyState { x: number; done: QuatzaMaskCeremonyAction[] }

const ACTION_POST: Record<QuatzaMaskCeremonyAction, keyof typeof QUATZA_MASK_CEREMONY_POSTS> = {
  'present-skull': 'altar', 'kneel-before-masks': 'elders', 'hear-naming': 'elders', 'receive-circles': 'brazier',
};
export const QUATZA_MASK_CEREMONY_LABELS: Record<QuatzaMaskCeremonyAction, string> = {
  'present-skull': 'Poser le crâne du Quatza-Rij sur l’autel',
  'kneel-before-masks': 'S’agenouiller devant les Anciens masqués',
  'hear-naming': 'Écouter la nomination de la triade',
  'receive-circles': 'Recevoir les trois cercles sur l’armure',
};
export const QUATZA_MASK_CEREMONY_NOTICES: Record<QuatzaMaskCeremonyAction, string> = {
  'present-skull': 'Le crâne repose sur l’autel, la peau tendue à ses côtés. Les braseros s’élèvent.',
  'kneel-before-masks': 'Les trois Anciens portent le masque cérémoniel : peau et os du Quatza-Rij, trois cercles au front, aucune visée.',
  'hear-naming': 'Les Anciens nomment les trois chasseurs membres adultes du clan.',
  'receive-circles': 'Les trois cercles, marque d’unité de la triade, sont tracés sur ton armure. Tu es Young Blood.',
};

export function createQuatzaMaskCeremonyState(): QuatzaMaskCeremonyState {
  return { x: QUATZA_MASK_CEREMONY_POSTS.entry, done: [] };
}

/** Next ordered action, or null when the ceremony is complete. */
export function nextQuatzaMaskCeremonyAction(state: QuatzaMaskCeremonyState): QuatzaMaskCeremonyAction | null {
  return QUATZA_MASK_CEREMONY_ACTIONS[state.done.length] ?? null;
}

/** True when the next gesture can be performed from the hunter's position. */
export function quatzaMaskCeremonyActionInReach(state: QuatzaMaskCeremonyState): boolean {
  const action = nextQuatzaMaskCeremonyAction(state);
  return !!action && Math.abs(state.x - QUATZA_MASK_CEREMONY_POSTS[ACTION_POST[action]]) <= QUATZA_MASK_CEREMONY_REACH;
}

/** Pure, ordered step. Returns null for an out-of-order or out-of-reach gesture. */
export function stepQuatzaMaskCeremony(state: QuatzaMaskCeremonyState, gesture: QuatzaMaskCeremonyGesture): QuatzaMaskCeremonyState | null {
  if (gesture.type === 'walk') {
    if (gesture.direction !== 1 && gesture.direction !== -1) return null;
    const x = Math.min(QUATZA_MASK_CEREMONY_WIDTH - 40, Math.max(40, state.x + gesture.direction * QUATZA_MASK_CEREMONY_STEP));
    return { x, done: [...state.done] };
  }
  if (gesture.action !== nextQuatzaMaskCeremonyAction(state) || !quatzaMaskCeremonyActionInReach(state)) return null;
  return { x: state.x, done: [...state.done, gesture.action] };
}

export function replayQuatzaMaskCeremony(gestures: readonly QuatzaMaskCeremonyGesture[]): QuatzaMaskCeremonyState | null {
  if (!Array.isArray(gestures) || gestures.length > 400) return null;
  let state: QuatzaMaskCeremonyState | null = createQuatzaMaskCeremonyState();
  for (const gesture of gestures) {
    state = state && stepQuatzaMaskCeremony(state, gesture);
    if (!state) return null;
  }
  return state;
}

function triadExpedition(save: SaveGame) {
  return inspectQuatzaRij(save.quatzaRij, save.createdAt).state?.expeditions.triad ?? null;
}

/** Names of the two partners who returned with the player (Saar and Vek by default). */
export function quatzaMaskCeremonyPartners(save: SaveGame): string[] {
  const attempt = triadExpedition(save)?.attempts.at(-1);
  if (!attempt) return [QUATZA_COMPANION_NAMES.saar, QUATZA_COMPANION_NAMES.vek];
  return replayQuatzaAttempt('triad', attempt.input, attempt.returnRules, attempt.roster).companions
    .map(ally => QUATZA_COMPANION_NAMES[ally.id]);
}

/** The trio returned and presented both the companions and the trophy to the witness. */
export function quatzaTriadPresentedL03(save: SaveGame): boolean {
  const triad = triadExpedition(save);
  return triad?.attempts.at(-1)?.phase === 'delivered' && triad.presentations?.includes('companions') === true &&
    triad.presentations.includes('trophy') && quatzaCampaignMatchesSave(save);
}

export function quatzaMaskCeremonyHeldL03(save: SaveGame): boolean {
  return !!save.prologue && normalizeClanChronicle(save.prologue.chronicle).rites.some(rite => rite.id === 'quatza-rij-mask-ceremony');
}

/** Open only on the Bible order, as Unblooded, once the trio's return was witnessed. */
export function quatzaMaskCeremonyReadyL03(save: SaveGame): boolean {
  if (!save.prologue || rankTrialsBlockedV147(save.tribunalV147)) return false;
  const chronicle = save.prologue.chronicle;
  return !chronicleUsesLegacyRiteOrder(chronicle) && getChronicleRank(chronicle) === 'unblooded' &&
    normalizeClanChronicle(chronicle).rites.length === 1 && quatzaTriadPresentedL03(save);
}

export type QuatzaMaskCeremonyResult = { ok: false; message: string } | { ok: true; prologue: NonNullable<SaveGame['prologue']>; message: string };

/** Replays the full ceremony, then files the Quatza-Rij proof and the Young Blood rite once. */
export function completeQuatzaMaskCeremonyL03(save: SaveGame, gestures: readonly QuatzaMaskCeremonyGesture[]): QuatzaMaskCeremonyResult {
  if (!save.prologue || !quatzaMaskCeremonyReadyL03(save)) return { ok: false, message: 'La cérémonie attend le retour témoigné de la triade.' };
  const state = replayQuatzaMaskCeremony(gestures);
  if (!state || nextQuatzaMaskCeremonyAction(state) !== null) return { ok: false, message: 'La cérémonie n’a pas suivi son ordre. Recommence depuis l’entrée.' };
  let chronicle: ClanChronicle = save.prologue.chronicle;
  const proof = CHRONICLE_EVIDENCE.find(item => item.id === 'quatza-rij-triad-hunt')!;
  const filed = recordChronicleEvidence(chronicle, { id: proof.id, sourceId: proof.sourceId });
  if (!filed.accepted) return { ok: false, message: 'Le registre du clan refuse la preuve du Quatza-Rij.' };
  chronicle = filed.state;
  const definition = CHRONICLE_RITES.find(rite => rite.id === 'quatza-rij-mask-ceremony')!;
  const rite = performChronicleRite(chronicle, { id: definition.id, sourceId: definition.sourceId });
  if (!rite.accepted) return { ok: false, message: 'Les Anciens ne peuvent pas encore nommer la triade.' };
  return { ok: true, prologue: { ...save.prologue, chronicle: rite.state }, message: QUATZA_MASK_CEREMONY_NOTICES['receive-circles'] };
}
