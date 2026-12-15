import { isShipId, shipForId } from '../shipCatalogue';
import { CLAN_SHIP_RECRUITS, evaluateClanShipAccess, inspectClanShipOperations } from './clanShipOperations';
import { isHistoricalYoungBloodV1, historicalYoungBloodGateV1 } from './historicalYoungBloodsV1';
import { historicalCompanionDeadlinesV13 } from './historicalCompanionDeadlinesV13';
import { isKnownYoungBloodV1, knownYoungBloodGateV1 } from './knownYoungBloodCompanionsV1';
import { isRareHuntCompanionV1, rareHuntCompanionGateV1 } from './rareHuntCompanionsV1';
import { isNativeApprenticeV3 } from './apprenticeNativeV3';
import { apprenticeDepartureGateV3 } from './apprenticeDepartureV3';
import { expeditionMember, inspectExpeditionRoster, isExpeditionCrewId, type ExpeditionMemberId } from './planetInsertion';
import { companionBerthCapacity, companionCareOfferV28, companionHasRecruitment, companionRecruitmentDefinition,
  companionResidenceDefinition, createCompanionResidence, evaluateCompanionResidenceCampaign,
  expeditionBoardingIssue, expeditionCrewMatchesCabins, inspectCompanionResidence, registerInstalledExpeditionCrew,
  type CompanionCareOfferV28, type CompanionHost, type CompanionResidenceContext, type CompanionResidentId } from './companionResidence';

export type CompanionDepartureContextV29 = Pick<CompanionResidenceContext,
  'save' | 'selectedShipId' | 'ownedShipIds' | 'active'>;
export type CompanionDepartureStatusV29 = 'ready' | 'recovering' | 'missing' | 'legacy-assignment' |
  'quarter-required' | 'registration-required' | 'refit-planned' | 'refit-funded' | 'other-ship' |
  'suspended' | 'mission' | 'independent' | 'historical-unavailable' | 'unrecruited' | 'unavailable' | 'invalid';
export interface CompanionDepartureNextActionV29 {
  kind: 'care' | 'quarters' | 'select-ship' | 'recruitment' | 'archives';
  label: string;
  /** Final destination. The caller must still resolve docking and hull changes
   * through their normal navigation, without selecting a hull or moving actors. */
  location: NonNullable<CompanionCareOfferV28['location']>;
  expectedAvailability?: 'recovering' | 'missing';
}
export interface CompanionDepartureOfferV29 {
  id: ExpeditionMemberId;
  status: CompanionDepartureStatusV29;
  ready: boolean;
  reason: string;
  /** These are the original briefing operations, never substitutes for the
   * residence transaction of an already managed companion. */
  legacy: { canRecruit: boolean; canAssign: boolean; canReserve: boolean };
  canRegisterInstalled: boolean;
  nextAction: CompanionDepartureNextActionV29 | null;
}

/** Read the real boarding decision and expose the existing way to resolve it.
 * `active` means the caller's actual briefing session permits commands. Other
 * screens can pass false and still read readiness and navigation destinations. */
export function companionDepartureOfferV29(context: CompanionDepartureContextV29,
  id: CompanionResidentId): CompanionDepartureOfferV29 | null {
  const identity = expeditionMember(id), definition = companionResidenceDefinition(id);
  if (!identity || !definition?.fieldReady) return null;
  const { save, selectedShipId, ownedShipIds } = context;
  const legacy = { canRecruit: false, canAssign: false, canReserve: false };
  const report = (status: CompanionDepartureStatusV29, reason: string,
    nextAction: CompanionDepartureNextActionV29 | null = null, canRegisterInstalled = false): CompanionDepartureOfferV29 => ({
    id: identity.id, status, ready: status === 'ready', reason, legacy: { ...legacy }, canRegisterInstalled, nextAction,
  });
  const residence = inspectCompanionResidence(save.companionResidence, save.createdAt);
  const roster = inspectExpeditionRoster(save.expeditionRoster, save.createdAt);
  const clan = inspectClanShipOperations(save.clanShipOperations, save.createdAt);
  if ([residence.status, roster.status, clan.status].some(status => status === 'invalid-save' || status === 'future-version'))
    return report('invalid', 'Les registres de campagne doivent être récupérés avant de préparer cet embarquement.');
  if (!isShipId(selectedShipId) || !ownedShipIds.includes(selectedShipId))
    return report('invalid', 'La coque sélectionnée doit être connue et appartenir à cette campagne.');
  const access = evaluateClanShipAccess(save);
  if (!access.allowed) return report('unavailable', access.reason);
  const state = residence.state ?? createCompanionResidence(save.createdAt);
  const campaign = evaluateCompanionResidenceCampaign(state, save);
  if (!campaign.allowed || !expeditionCrewMatchesCabins(save))
    return report('invalid', campaign.allowed ? 'Les places de terrain ne correspondent pas aux accords et quartiers réels.' : campaign.reason);

  const entry = roster.state?.members.find(member => member.id === identity.id);
  const member = state.members.find(candidate => candidate.id === identity.id);
  const recruited = companionHasRecruitment(save, identity.id);
  const issue = expeditionBoardingIssue(save, identity.id, selectedShipId);
  if (entry?.availability === 'dead') {
    legacy.canReserve = context.active && !isExpeditionCrewId(identity.id) && !member &&
      !!entry.assignedShipId && !save.planetArrival;
    return report('unavailable', 'Ce compagnon est décédé. Son dossier demeure consultable ; aucun soin ni nouvelle affectation ne le ramène.');
  }
  const personalHost: CompanionHost = { kind: 'personal', shipId: selectedShipId };
  const clanHost: CompanionHost = { kind: 'clan', shipId: 'avp-predator-mothership' };
  const atClan = save.clanShipDocking?.ownerCreatedAt === save.createdAt && save.clanShipDocking.status === 'aboard';
  const quay = (host: CompanionHost, label = 'Gérer au quai'): CompanionDepartureNextActionV29 => ({
    kind: 'quarters', label,
    location: host.kind === 'clan' || atClan && host.shipId === selectedShipId && save.clanShipDocking?.personalShipId === host.shipId
      ? { site: 'clan', roomId: 'hangar', host: clanHost }
      : { site: 'personal', roomId: 'launch-airlock', host: { ...host } },
  });
  const otherHull = (host: CompanionHost, label = 'Rejoindre sa coque'): CompanionDepartureNextActionV29 => ({
    kind: 'select-ship', label, location: { site: 'personal', roomId: 'launch-airlock', host: { ...host } },
  });
  const historical = isHistoricalYoungBloodV1(identity.id) ? historicalYoungBloodGateV1(save, identity.id) : null;
  if (historical) return report('historical-unavailable', historical);
  const sourceGate = isRareHuntCompanionV1(identity.id) ? rareHuntCompanionGateV1(save, identity.id)
    : isKnownYoungBloodV1(identity.id) ? knownYoungBloodGateV1(save, identity.id) : null;
  if (sourceGate) return report('unavailable', sourceGate);
  if (member?.deployment || save.planetArrival || clan.state?.spaceEncounter?.status === 'active')
    return report('mission', 'Termine ou reprends la sortie engagée avant de modifier cette préparation.');
  if (member?.refit) {
    const refit = member.refit;
    return report(refit.stage === 'funded' ? 'refit-funded' : 'refit-planned',
      refit.stage === 'funded' ? 'Les fournitures sont déjà réservées. Confirme les travaux au quai de leur destination.'
        : 'Un réaménagement est prévu. Réserve les fournitures ou annule ce projet au quai.',
      quay(refit.host, refit.stage === 'funded' ? 'Rejoindre les travaux à confirmer' : 'Rejoindre le réaménagement'));
  }
  if (member?.relation === 'suspended')
    return report('suspended', 'L’accord est suspendu. Sa reprise doit être confirmée au quai.',
      quay(member.assignment ?? personalHost, 'Reprendre l’accord au quai'));

  const legacyMember = !isExpeditionCrewId(identity.id) && !member;
  legacy.canRecruit = context.active && legacyMember && !entry;
  legacy.canAssign = context.active && legacyMember && !!entry && entry.availability === 'ready' && entry.assignedShipId !== selectedShipId;
  // Voluntary reserve remains legal for an injured or missing legacy hunter;
  // it preserves that medical state and does not pay for treatment.
  legacy.canReserve = context.active && legacyMember && !!entry?.assignedShipId;
  if (entry?.availability === 'recovering' || entry?.availability === 'missing') {
    const care = companionCareOfferV28({ ...context, active: false, site: 'personal', observation: null }, identity.id);
    return report(entry.availability, entry.availability === 'missing'
      ? 'Un rapatriement est nécessaire, puis des soins distincts, avant son prochain départ.'
      : 'Ce chasseur doit recevoir ses soins avant de pouvoir embarquer.', care?.location ? {
      kind: 'care', label: entry.availability === 'missing' ? 'Organiser le rapatriement' : 'Rejoindre les soins',
      location: care.location, expectedAvailability: entry.availability,
    } : null);
  }
  if (state.loyalty?.some(arc => arc.id === identity.id && arc.status === 'independent'))
    return report('independent', 'Ce chasseur a choisi une alliance indépendante : une affectation ne le réintègre pas automatiquement dans la triade.');
  if (isNativeApprenticeV3(identity.id)) {
    const apprenticeGate = apprenticeDepartureGateV3(save, identity.id);
    if (apprenticeGate) return report('unavailable', apprenticeGate);
  }
  if (!recruited) {
    if (legacyMember) return report('unrecruited', 'Ce partenaire peut accepter son recrutement depuis le briefing.');
    const contact = state.contacts.find(candidate => candidate.id === identity.id);
    const recruitment = companionRecruitmentDefinition(identity.id);
    const step = contact?.stage === 'proven' ? recruitment?.steps[contact.step] : undefined;
    const clanRecruit = CLAN_SHIP_RECRUITS.find(candidate => candidate.id === identity.id);
    const location: CompanionDepartureNextActionV29['location'] = clanRecruit
      ? { site: 'clan', roomId: clanRecruit.roomId, host: clanHost }
      : atClan ? { site: 'clan', roomId: step?.clanRoom ?? 'archives', host: clanHost }
        : { site: 'personal', roomId: step?.personalRoom ?? 'clan-archives', host: personalHost };
    return report('unrecruited', 'Le contrat de ce chasseur doit être réellement accepté avant son affectation.',
      { kind: 'recruitment', label: 'Rejoindre son dossier de recrutement', location });
  }
  if (!entry && registerInstalledExpeditionCrew(save, identity.id, selectedShipId))
    return report('registration-required', 'Son alcôve est déjà équipée sur cette coque. Confirme son inscription de terrain dans le briefing.',
      null, context.active);
  if (legacyMember && entry && entry.assignedShipId !== selectedShipId)
    return report('legacy-assignment', 'Propose à ce partenaire son affectation à la coque sélectionnée depuis le briefing.');
  if (member?.assignment?.kind === 'personal' && member.assignment.shipId !== selectedShipId) {
    if (!ownedShipIds.includes(member.assignment.shipId))
      return report('unavailable', 'La coque affectée à ce chasseur ne fait pas partie des navires disponibles de cette campagne.');
    return report('other-ship', `Son quartier est installé sur ${shipForId(member.assignment.shipId).name}. Rejoins cette coque ou prépare un transfert au quai.`,
      otherHull(member.assignment));
  }
  if (issue && (isExpeditionCrewId(identity.id) || member)) {
    if (!member?.installation || member.assignment?.kind !== 'personal') {
      const compatible = ownedShipIds.find(shipId => isShipId(shipId) &&
        companionBerthCapacity({ kind: 'personal', shipId }, state) > 0);
      if (companionBerthCapacity(personalHost, state) === 0) return report('quarter-required',
        'La coque sélectionnée ne possède pas de quartier compatible. Choisis un navire permettant cette installation.',
        compatible ? otherHull({ kind: 'personal', shipId: compatible }, 'Choisir une coque avec quartier') : null);
      return report('quarter-required', member?.assignment?.kind === 'clan'
        ? 'Son quartier reste au Clan Ship. Une affectation et une installation personnelles sont nécessaires pour ce départ.'
        : 'Prépare et confirme son quartier sur la coque de départ. Le rétablissement médical ne crée aucune affectation.',
      quay(personalHost, 'Préparer son quartier de départ'));
    }
  }
  if (issue) return report('unavailable', issue);
  // Briefing and quarters share the same arrival clock. Receiving a report
  // or taking leave is voluntary and still requires the player at the archives.
  const imminent = isHistoricalYoungBloodV1(identity.id)
    ? historicalCompanionDeadlinesV13(save).entries.find(entry => entry.id === identity.id && entry.nextArrivalCrossesThreshold)
    : undefined;
  const notice = imminent
    ? ` Ce compagnon quittera l’équipage à la prochaine arrivée sur la ligne principale, en ${imminent.fateYear}.`
    : '';
  const ready = `Prêt à embarquer sur ${shipForId(selectedShipId).name}.${notice}`;
  const debrief = state.loyalty?.some(arc => arc.id === identity.id && arc.status === 'awaiting-debrief');
  const farewell = imminent?.farewellAvailable && imminent.farewellCompleted < imminent.farewellTotal;
  if (debrief || farewell) {
    return report('ready', ready + (debrief ? ' Un rapport de chasse personnelle attend ta réponse aux archives.'
      : ' Tu peux lui faire tes adieux aux archives avant ce voyage.'), {
      kind: 'archives',
      label: debrief ? 'Débriefer aux archives' : 'Rejoindre les archives pour les adieux',
      location: atClan ? { site: 'clan', roomId: 'archives', host: clanHost }
        : { site: 'personal', roomId: 'clan-archives', host: personalHost },
    });
  }
  return report('ready', ready, member ? quay(member.assignment ?? personalHost) : null);
}
