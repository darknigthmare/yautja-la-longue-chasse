import type { SaveGame } from '../types';
import { inspectClanShipDocking, type ClanShipRoomId } from './clanShipDocking';
import {
  clanShipContract, clanShipRecruit, evaluateClanShipAccess, evaluateClanShipOperationsCampaign,
  inspectClanShipOperations, type ClanShipContractReceipt, type ClanShipNpcId,
} from './clanShipOperations';
import {
  companionResidencePresence, companionUsesLegacyClanPost, evaluateCompanionResidenceCampaign,
  inspectCompanionResidence, type CompanionCampaign,
} from './companionResidence';
import {
  CLAN_SHIP_TROPHY_WITNESSES, clanShipTrophyHearingView, inspectClanShipTrophyHearing,
} from './clanShipTrophyHearing';
import {
  CLAN_SHIP_SPACE_MAX_ENERGY, CLAN_SHIP_SPACE_SCENARIOS,
  type ClanShipSpaceEncounter, type ClanShipSpaceOrder,
} from './clanShipSpaceEncounter';
import { clanShipSealTrustReply } from './clanShipMaintenanceDiagnostics';

/** OPS-B05 / operations-spec §13.1. Original dialogue for this clan, not a
 * universal doctrine. This reader owns no progression, clock or seen counter. */
export const CLAN_SHIP_CREW_DIALOGUE_CONTEXTS = [
  'missing-proof', 'recent-proof', 'agreement', 'operation-return', 'circle-confirmed',
] as const;
export type ClanShipCrewDialogueContext = typeof CLAN_SHIP_CREW_DIALOGUE_CONTEXTS[number];
export type ClanShipCrewDialogueCampaign = CompanionCampaign & Pick<SaveGame, 'clanShipTrophyHearing' | 'clanShipIncidents'>;
export interface ClanShipCrewDialogueContact {
  roomId: ClanShipRoomId;
  /** Supplied only by the physical crew interaction. ClanShipInterior checks
   * service reach before opening the panel with this focused identity. */
  focusedNpcId: ClanShipNpcId | null;
}
export interface ClanShipCrewDialogueView {
  readonly status: 'spoken' | 'route' | 'unavailable' | 'invalid-save' | 'future-version';
  readonly context: ClanShipCrewDialogueContext | null;
  readonly speakerId: ClanShipNpcId;
  readonly speakerName: string;
  readonly line: string | null;
  readonly facts: readonly string[];
  readonly targetRoomId: ClanShipRoomId | null;
  readonly reason: string;
}

const MISSING: Record<ClanShipNpcId, string> = {
  'ash-scar': 'Place tes cibles. Ensuite, viens à la galerie regarder ce qu’a fait la proie. Laquelle de tes cibles aurait pu faire de même ?',
  'star-watch': 'Avant d’y envoyer les suivants, je veux voir ce qui passe sous la glace. Rapporte-moi les images de ton retour.',
  'iron-claw': 'Regarde les marques sur ces armes, puis cherche leurs porteurs aux archives. Je veux pouvoir rendre à chacun la sienne.',
  'cold-trace': 'Mes images d’Oseris-IV datent de ma chasse. Prends la demande, regarde où passe la proie aujourd’hui et reviens me la montrer.',
  'black-suture': 'Viens voir où je pose mes outils. Puis marche du hangar jusqu’ici. Aurais-tu encore assez de place avec le poids d’un autre sur l’épaule ?',
  'threshold-guard': 'Lis les verrous au sas. Aux soins, cherche le même lot. Laisse les deux relevés aux archives, puis reviens regarder la fermeture avec moi.',
};
const PROVEN: Record<ClanShipNpcId, string> = {
  'ash-scar': 'Tu es revenu des trophées avec une raison de placer tes cibles ainsi. Si tu veux d’un second regard à l’exercice, demande-moi.',
  'star-watch': 'Tu as parcouru la route sous la glace. Étale ta carte à côté de la mienne. Veux-tu que je prépare la prochaine traversée avec toi ?',
  'iron-claw': 'Cette marque, je la reconnais. Tu as retrouvé à qui revient la lame. Veux-tu que je veille sur les armes de ton cercle ?',
  'cold-trace': 'Sur tes images d’Oseris-IV, j’aimerais te montrer où mon regard s’arrête. Tu voudrais d’un pisteur aux archives de ton cercle ?',
  'black-suture': 'Tu as fait le trajet depuis le hangar. Tu sais combien de place il faut me garder. Veux-tu de moi pour préparer tes retours ?',
  'threshold-guard': 'Tu es revenu au sas après les archives. C’est ce dernier regard sur les verrous que j’attendais. Veux-tu que je tienne le seuil ?',
};
const AGREED: Record<ClanShipNpcId, string> = {
  'ash-scar': 'Au prochain exercice, tu places la première cible. Je te dirai ce que je vois de là où se tiendrait ta proie.',
  'star-watch': 'Avant le prochain départ, viens tracer le retour avec moi. Là où ta main hésite, je veux savoir ce que tu as vu.',
  'iron-claw': 'Quand tu me confies une lame du cercle, montre-moi la marque de la main à laquelle je devrai la rendre.',
  'cold-trace': 'La prochaine fois que tu me montreras une prise, laisse tourner l’image un peu avant qu’elle entre dans ton champ. C’est là que commence ma chasse.',
  'black-suture': 'Quand tu rentreras, laisse-moi un côté du passage. Même si tu peux encore marcher, celui qui s’appuie sur toi aura besoin de cette place.',
  'threshold-guard': 'Notre accord tient. À ton retour, annonce ce que tu ramènes tant que la prise se trouve encore de ton côté du seuil.',
};
const CIRCLE: Record<ClanShipNpcId, string> = {
  'ash-scar': 'Nous sommes du même cercle, à présent. La prochaine fois que je poserai les cibles, tu me diras à ton tour laquelle te paraît mal placée.',
  'star-watch': 'Le cercle a sa navigatrice. Qui a déjà traversé cette glace ? Qu’il vienne près de la carte, il y a une route que je veux lui montrer.',
  'iron-claw': 'Le cercle me confie ses armes. Si deux lames se ressemblent, retourne-les. Tu connais maintenant les marques que je cherche.',
  'cold-trace': 'Nous avons un cercle. Quand deux des nôtres reviendront de la même chasse, j’aimerais voir ce que chacun a suivi des yeux.',
  'black-suture': 'Que le cercle vienne voir le passage depuis le hangar. Je veux pouvoir le prendre à deux de front, même quand vos prises seront à bord.',
  'threshold-guard': 'Le conseil a reconnu notre cercle. Quand le premier des nôtres franchira le sas, qui restera avec la prise ? Convenons-en avant de partir.',
};
const ORDERS: Record<ClanShipSpaceOrder, string> = {
  scan: 'analyse', manoeuvre: 'manœuvre', recharge: 'répartition d’énergie', brace: 'écran', disrupt: 'neutralisation des moteurs',
  fire: 'tir', board: 'abordage', extract: 'extraction', withdraw: 'repli',
};
const outcome = (encounter: ClanShipSpaceEncounter): string => encounter.status === 'victory' ? 'victoire'
  : encounter.status === 'withdrawn' ? 'repli' : 'défaite';
const outcomeWithArticle = (encounter: ClanShipSpaceEncounter): string => encounter.status === 'withdrawn' ? 'un repli' : `une ${outcome(encounter)}`;

function returnLine(id: ClanShipNpcId, encounter: ClanShipSpaceEncounter, hasRequiredProof: boolean): string {
  switch (id) {
    case 'ash-scar': return encounter.status === 'withdrawn'
      ? 'Tu as ordonné le repli. Qu’est-ce qui t’a décidé à revenir ? Choisis ce moment pour notre prochain exercice.'
      : encounter.history.includes('board')
        ? `Tu as donné l’ordre d’abordage. Cela s’est terminé par ${outcomeWithArticle(encounter)}. Quel ordre aurais-tu voulu essayer avant de passer à bord ?`
        : `Tu reviens après ${outcomeWithArticle(encounter)}. Choisis l’instant que tu voudrais rejouer aux cibles. C’est là que je veux reprendre avec toi.`;
    case 'star-watch': return hasRequiredProof
      ? 'Voici le trajet de la formation. Ton relevé sous la glace est là aussi. Lequel veux-tu étaler sur la table en premier ?'
      : 'Montre-moi le trajet de la formation. Pour la route sous la glace, le relevé reste à rapporter. Je garde cette carte de côté.';
    case 'iron-claw': return 'Je vois ce qu’il restait d’énergie à la formation. Pour te dire ce qu’une pièce a supporté, il me faut la pièce en main.';
    case 'cold-trace': return `Cela s’est terminé par ${outcomeWithArticle(encounter)}. Reprends le contact sur ton écran. Jusqu’où l’as-tu vraiment vu ?`;
    case 'black-suture':
      if (encounter.status === 'withdrawn')
        return 'Vous avez fait demi-tour. Si quelqu’un a besoin d’une épaule pour passer le sas, appelle-moi dès l’amarrage.';
      if (encounter.status === 'victory')
        return 'Vous avez eu ce que vous cherchiez. Laissez-moi juste assez de place pour marcher à côté de celui qui rentrera le dernier.';
      return 'La table annonce la défaite. As-tu pu joindre ceux qui rentrent ? Je voudrais savoir combien de places garder près de moi.';
    case 'threshold-guard': return encounter.kind === 'recovery' && encounter.status === 'victory'
      ? 'La récupération et son extraction sont confirmées. Garde la capsule de ton côté du sas. Sais-tu déjà ce qu’elle contient ?'
      : `Tu annonces ${outcomeWithArticle(encounter)}. Avant d’ouvrir, j’ai besoin de savoir ce qui demande à passer avec toi.`;
  }
}

function proofFacts(receipt: ClanShipContractReceipt): string {
  const definition = clanShipContract(receipt.contractId)!;
  const proof = receipt.proof;
  if (proof.kind === 'field') {
    const completed = new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', dateStyle: 'long', timeStyle: 'short' }).format(new Date(proof.completedAt));
    return `${definition.name} : score ${proof.score}/100, ${proof.scans} ${proof.scans === 1 ? 'scan' : 'scans'}, retour enregistré le ${completed} UTC.`;
  }
  if (proof.kind === 'interior' || proof.kind === 'onboarding') return `${definition.name} : ${proof.stepIds.length} étapes confirmées.`;
  return `${definition.name} : victoire tactique confirmée.`;
}

function returnFacts(encounter: ClanShipSpaceEncounter): string[] {
  const scenario = CLAN_SHIP_SPACE_SCENARIOS[encounter.kind];
  return [
    `${scenario.title} : ${outcome(encounter)}.`,
    `Intégrité de la formation : ${encounter.formationIntegrity}/100 ; ${scenario.assetLabel} : ${encounter.assetIntegrity}/100.`,
    `Énergie restante : ${encounter.energy}/${CLAN_SHIP_SPACE_MAX_ENERGY} ; analyses : ${encounter.scanLevel}/2 ; tours : ${encounter.turn}.`,
    `Ordres consignés : ${encounter.history.map(order => ORDERS[order]).join(' → ')}.`,
  ];
}

/** Priority is explicit and independent of elapsed/offline time:
 * circle > retained terminal spatial return > agreement > required receipts >
 * missing proof. Starting another contract clears the retained encounter in
 * the existing owner; we never reconstruct a newer return from old statistics.
 * Circle keeps that terminal return as secondary facts, never as its headline.
 * Identical saved facts yield identical text; reading does not record a visit. */
export function selectClanShipCrewDialogue(save: ClanShipCrewDialogueCampaign, npcId: ClanShipNpcId,
  contact: ClanShipCrewDialogueContact): ClanShipCrewDialogueView {
  const npc = clanShipRecruit(npcId);
  const closed = (status: ClanShipCrewDialogueView['status'], reason: string, targetRoomId: ClanShipRoomId | null = null): ClanShipCrewDialogueView => ({
    status, context: null, speakerId: npcId, speakerName: npc?.name ?? '', line: null, facts: [], targetRoomId, reason,
  });
  try {
    if (!npc || !save || !contact) return closed('invalid-save', 'Le dossier de cet interlocuteur ne peut pas être relu.');
    const inspected = inspectClanShipOperations(save.clanShipOperations, save.createdAt);
    if (inspected.status === 'future-version') return closed('future-version', 'Ce dossier d’opérations appartient à une version plus récente.');
    if (inspected.status === 'invalid-save') return closed('invalid-save', 'Le dossier d’opérations doit être récupéré avant cet entretien.');
    const state = inspected.state;
    if (!state) return closed('unavailable', 'Le dossier d’opérations du clan n’est pas disponible.');
    if (!evaluateClanShipOperationsCampaign(state, save).allowed) return closed('invalid-save', 'Les preuves ne correspondent pas à cette campagne.');
    if (!evaluateClanShipAccess(save).allowed) return closed('unavailable', 'L’accès aux opérations demande le rite Blooded reconnu dans la chronique.');
    const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
    if (residence.status === 'future-version') return closed('future-version', 'Le registre de présence appartient à une version plus récente.');
    if (residence.status === 'invalid-save' || residence.state && !evaluateCompanionResidenceCampaign(residence.state, save).allowed)
      return closed('invalid-save', 'Le registre de présence doit être récupéré avant cet entretien.');
    const hearing = inspectClanShipTrophyHearing(save.clanShipTrophyHearing, save.createdAt);
    if (hearing.status === 'future-version') return closed('future-version', 'Le dossier d’audience appartient à une version plus récente.');
    if (hearing.status === 'invalid-save') return closed('invalid-save', 'Le dossier d’audience doit être récupéré avant cet entretien.');
    const meeting = clanShipTrophyHearingView(hearing.state);
    if (CLAN_SHIP_TROPHY_WITNESSES.some(id => id === npcId) && meeting.gathered && !meeting.completed)
      return closed('unavailable', 'Ce témoin participe à l’audience dans la galerie des trophées.');
    const resident = companionResidencePresence(save, { kind: 'clan', shipId: 'avp-predator-mothership' })
      .find(member => member.id === npcId && member.avatarVisible && member.serviceAvailable);
    const post = companionUsesLegacyClanPost(save, npcId) ? npc.roomId : resident?.avatarRoomId;
    if (!post) return closed('unavailable', 'Ce membre n’est pas disponible à un poste du Clan Ship. Consulte son affectation.');
    const targetRoomId = post as ClanShipRoomId;
    const docking = inspectClanShipDocking(save.clanShipDocking, save.createdAt);
    if (docking.status === 'future-version') return closed('future-version', 'Le registre d’amarrage appartient à une version plus récente.');
    if (docking.status === 'invalid-save') return closed('invalid-save', 'Le registre d’amarrage doit être récupéré avant cet entretien.');
    if (docking.state?.status !== 'aboard' || docking.state.roomId !== targetRoomId || contact.roomId !== targetRoomId || contact.focusedNpcId !== npcId)
      return closed('route', `Rejoins ${npc.name} à son poste et adresse-toi à lui.`, targetRoomId);
    const receipts = npc.requiredContractIds.flatMap(id => state.completedContracts.filter(receipt => receipt.contractId === id));
    const returned = state.spaceEncounter && state.spaceEncounter.status !== 'active' ? state.spaceEncounter : null;
    const context: ClanShipCrewDialogueContext = state.circleConfirmed ? 'circle-confirmed' : returned ? 'operation-return'
      : state.recruitedNpcIds.includes(npcId) ? 'agreement' : receipts.length === npc.requiredContractIds.length ? 'recent-proof' : 'missing-proof';
    const baseLine = context === 'circle-confirmed' ? CIRCLE[npcId] : context === 'operation-return' ? returnLine(npcId, returned!, receipts.length === npc.requiredContractIds.length)
      : context === 'agreement' ? AGREED[npcId] : context === 'recent-proof' ? PROVEN[npcId] : MISSING[npcId];
    const trust = clanShipSealTrustReply(save, npcId, contact);
    const line = trust ? `${baseLine} ${trust.line}` : baseLine;
    const facts = receipts.map(proofFacts);
    if (context === 'missing-proof') facts.push(...npc.requiredContractIds.filter(id => !receipts.some(receipt => receipt.contractId === id))
      .map(id => `Preuve attendue : ${clanShipContract(id)!.name}.`));
    if (returned && (context === 'operation-return' || context === 'circle-confirmed')) facts.push(...returnFacts(returned));
    if (trust) facts.push(trust.fact);
    return { status: 'spoken', context, speakerId: npcId, speakerName: npc.name, line, facts, targetRoomId, reason: 'Entretien au poste disponible.' };
  } catch {
    // Reading refused/hostile data never normalizes it into a fresh success.
    return closed('invalid-save', 'Les données de cet entretien ne peuvent pas être relues.');
  }
}
