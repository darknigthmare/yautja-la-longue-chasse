"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import { normalizeHunterAppearanceV146 } from "./save";

import { useMemo, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { SaveGame } from './types';
import type { ClanShipRoomId } from './systems/clanShipDocking';
import { CLAN_SHIP_INTERIOR_ROOMS } from './systems/clanShipInterior';
import {
  CLAN_SHIP_CONTRACTS, CLAN_SHIP_ONBOARDING_STEPS, CLAN_SHIP_RECRUITS, CLAN_SHIP_COLLECTIVE_ID, CLAN_SHIP_COLLECTIVE_FIELD_ORDERS,
  clanShipCollectiveStation,
  clanShipContract, evaluateClanShipContract, evaluateClanShipOperationsPhase,
  evaluateClanShipRecruit, getClanShipActiveStep,
  type ClanShipNpcId, type ClanShipOperationsAction, type ClanShipOperationsState,
} from './systems/clanShipOperations';
import ClanShipSpaceEncounter from './ClanShipSpaceEncounter';
import { spaceBattleSeedFromTextV1, type SpaceBattleBoardingResultV1 } from './systems/clanShipSpaceBattleV1';
import ClanShipCrewDialogue from './ClanShipCrewDialogue';
import HomeworldNpcSpriteV84 from './HomeworldNpcSpriteV84';
import { CLAN_SHIP_CREW_ART_ROLES, clanShipCrewArtIdentity } from './clanShipCrew';
import { availableClanResidenceCrew, clanResidenceCrewPostRooms, companionHostLabel } from './systems/companionResidence';
import { selectClanShipCrewDialogue, type ClanShipCrewDialogueContext } from './systems/clanShipCrewDialogue';
import { clanShipDialogue } from './systems/clanShipDialogue';
import { useMenuGamepad } from './useMenuGamepad';
import ClanShipCharterV209 from './ClanShipCharterV209';
import ClanHullProjectPanel from './ClanHullProjectPanel';
import ClanWarReturnR2M047Panel from './ClanWarReturnR2M047Panel';
import { warReturnView } from './systems/warReturnR2M047';
import OserisReturnR2M053Panel from './OserisReturnR2M053Panel';
import SuccessorTrialR2M054Panel from './SuccessorTrialR2M054Panel';
import LongMemoryR2M055Panel from './LongMemoryR2M055Panel';
import AncientHearingR2M056Panel from './AncientHearingR2M056Panel';
import { ANCIENT_HEARING_AUDIENCE, ancientHearingView, hasElderChronicleRank, hasLongMemoryHandover } from './systems/ancientHearingR2M056';
import WarCommandIntroR2M036Panel from './WarCommandIntroR2M036Panel';
import { MEMORY_LABELS, longMemoryEvidence, longMemoryView } from './systems/longMemoryR2M055';
import { SUCCESSOR_OUTCOMES, successorTrialPlan, successorTrialView } from './systems/successorTrialR2M054';
import { oserisReturnAvailable, oserisReturnView } from './systems/oserisReturnR2M053';
import { canReviewClanHullProject, type ClanHullProjectCommandV171, type ClanHullProjectResponseV171 } from './systems/clanHullProjectV171';
import { DEK_ALLIANCE_V1, dekClanAllianceAccessV1 } from "./systems/dekClanAllianceV1";
import { galacticChronologyV1 } from "./systems/galacticChronologyV1";
import styles from './ClanShipOperationsPanel.module.css';

interface Props {
  state: ClanShipOperationsState;
  save: SaveGame;
  roomId: ClanShipRoomId;
  suspended: boolean;
  temporarySession?: boolean;
  crewFocus?: ClanShipNpcId | null;
  elderWorkshop?: ReactNode;
  onAction: (action: ClanShipOperationsAction) => boolean;
  onHullProject?: (command: ClanHullProjectCommandV171) => ClanHullProjectResponseV171;
  onClose: () => void;
  onNavigate: (roomId: ClanShipRoomId) => void;
  onClanWar: () => void;
  /** Boarding hand-off of the piloted space battle. Absent: boarding outcomes are resolved by `resolveBoardingPlaceholderV1`. */
  onSpaceBoarding?: (result: SpaceBattleBoardingResultV1) => void;
}
type Tab = 'post' | 'contracts' | 'crew' | 'journal' | 'project' | 'war-return' | 'oseris-return' | 'successor-trial' | 'long-memory' | 'ancient-hearing' | 'war-command-intro' | 'dek-alliance';
const TABS: { id: Tab; label: string }[] = [
  { id: 'post', label: 'Poste & mandat' }, { id: 'contracts', label: 'Opérations' },
  { id: 'crew', label: 'Équipage' }, { id: 'journal', label: 'Chronique' },
  { id: 'project', label: 'Projet collectif' }, { id: 'war-return', label: 'Retour du front' },
  { id: 'oseris-return', label: 'Retour à Oseris-IV' },
  { id: 'successor-trial', label: 'Décision du successeur' },
  { id: 'long-memory', label: 'La longue mémoire' },
  { id: 'ancient-hearing', label: 'Témoignages Ancient' },
  { id: 'war-command-intro', label: 'Commandement de la corniche' },
  { id: 'dek-alliance', label: 'Diplomatie de Genna' },
];
const KINDS = { onboarding: 'Accueil du clan', interior: 'Mission à bord', field: 'Chasse de clan', space: 'Opération spatiale' };
const PHASES = {
  'blooded-required': 'Rite Blooded attendu', welcome: 'Reconnaissance du bord', mandate: 'Audience du conseil',
  operations: 'Mandat d’opération', 'circle-confirmed': 'Cercle confirmé',
};
const CREW_DIALOGUE_CONTEXTS: Record<ClanShipCrewDialogueContext, string> = {
  'missing-proof': 'Le dossier attendu', 'recent-proof': 'La preuve rapportée',
  agreement: 'L’accord du cercle', 'operation-return': 'Le retour d’opération',
  'circle-confirmed': 'Le cercle confirmé',
};

/** Controlled campaign terminal. Only the parent can acknowledge a durable
 * command; closing, tabbing or looking at a card never grants progression. */
export default function ClanShipOperationsPanel({ state, save, roomId, suspended, crewFocus, temporarySession = false, elderWorkshop, onAction, onHullProject, onClose, onNavigate, onClanWar, onSpaceBoarding }: Props) {
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, [save]);
  const projectAvailable = !!onHullProject && !temporarySession && canReviewClanHullProject(save);
  const rootRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [tab, setTab] = useState<Tab>(crewFocus ? 'crew' : roomId === 'conseil' && state.mandateAccepted ? 'contracts' : 'post');
  const [selectedId, setSelectedId] = useState(state.activeContract?.contractId ?? 'space-screening');
  const [feedback, setFeedback] = useState('');
  const [heardDialogue, setHeardDialogue] = useState<string | null>(null);
  const [piloting, setPiloting] = useState(false);
  const phase = evaluateClanShipOperationsPhase(save, state);
  const currentOnboarding = CLAN_SHIP_ONBOARDING_STEPS[state.onboardingStep];
  const activeContract = state.activeContract ? clanShipContract(state.activeContract.contractId) : null;
  const activeStep = getClanShipActiveStep(state);
  const collective = state.activeContract?.collective;
  const collectiveStation = collective?.role ? clanShipCollectiveStation(collective.role) : 'conseil';
  const selection = clanShipContract(selectedId);
  const selectionAccess = selection ? evaluateClanShipContract(state, selection.id, save) : null;
  const atCouncil = roomId === 'conseil';
  const warCommandIntroAvailable = !temporarySession && state.mandateAccepted;
  const completed = new Set(state.completedContracts.map(receipt => receipt.contractId));
  const warReturnAvailable = !temporarySession && completed.has(CLAN_SHIP_COLLECTIVE_ID);
  const oserisAvailable = !temporarySession && state.mandateAccepted && (oserisReturnAvailable(save) || !!state.legacy);
  const successorPlan = !temporarySession && state.mandateAccepted ? successorTrialPlan(save, state.legacy) : null;
  const successorOutcome = successorPlan && state.successorTrial
    ? successorTrialView(successorPlan, state.successorTrial.orders).outcome : null;
  const memory = !temporarySession && state.mandateAccepted
    ? longMemoryEvidence(save.createdAt, save.elderWorkshopV172, state.legacy, state.successorTrial) : null;
  const memoryChoice = memory && state.longMemory?.longMemorySuccess ? longMemoryView(state.longMemory.orders).choice : null;
  const hearingAvailable = memory !== null && hasLongMemoryHandover(state.longMemory);
  const hearing = state.ancientHearing ? ancientHearingView(state.ancientHearing.orders, false) : null;
  const armorerAtWorkshop = tab === 'ancient-hearing' && hearingAvailable &&
    clanResidenceCrewPostRooms(save)['iron-claw'] === 'armurerie';
  const availableCrew = availableClanResidenceCrew(save);
  const collectivePosts = collective ? clanResidenceCrewPostRooms(save) : null;
  useMenuGamepad(rootRef, !suspended && !piloting, 'clan-ship-operations', onClose);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const crew = crewFocus ? rootRef.current?.querySelector<HTMLElement>(`[data-clan-recruit="${crewFocus}"]`) : null;
      if (crew) { crew.scrollIntoView({ block: 'center' }); crew.focus({ preventScroll: true }); }
      else closeRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [crewFocus]);

  const act = (action: ClanShipOperationsAction) => {
    if (suspended) return false;
    const accepted = onAction(action);
    setFeedback(accepted ? temporarySession ? 'Ordre appliqué dans cet essai temporaire.' : 'Ordre confirmé dans le dossier du clan.'
      : 'L’ordre n’a pas été confirmé. Consulte le message puis réessaie depuis l’état actualisé.');
    return accepted;
  };
  const route = (target: ClanShipRoomId) => { if (!suspended) onNavigate(target); };
  const routeButton = (target: ClanShipRoomId, label?: string) => <button type="button" disabled={suspended}
    data-clan-operation-route={target} className={styles.secondary} onClick={() => route(target)}>
    {label ?? `Rejoindre : ${CLAN_SHIP_INTERIOR_ROOMS[target].label}`}
  </button>;
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.defaultPrevented || suspended || (piloting && event.key !== 'Tab')) return;
    if (event.key === 'Escape' && !event.repeat) { event.preventDefault(); event.stopPropagation(); onClose(); return; }
    if (event.key !== 'Tab') return;
    const buttons = Array.from(rootRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],[tabindex="0"]') ?? [])
      .filter(element => !element.closest('[hidden],[inert]') && element.getClientRects().length > 0);
    const first = buttons[0], last = buttons.at(-1);
    if (event.shiftKey && document.activeElement === first && last) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last && first) { event.preventDefault(); first.focus(); }
  };
  useEffect(() => {
    if (suspended || piloting) return;
    const onOrphanEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || event.defaultPrevented ||
          event.target !== document.body && event.target !== document.documentElement) return;
      const root = rootRef.current;
      if (!root || root.closest('[hidden],[inert]') || !root.getClientRects().length ||
          document.querySelector('dialog[open]:modal')) return;
      // Clicking readable non-focusable text can leave focus on body. The
      // visible operations dialog still owns Back; do not affect another modal.
      event.preventDefault(); event.stopPropagation(); onClose();
    };
    document.addEventListener('keydown', onOrphanEscape, true);
    return () => document.removeEventListener('keydown', onOrphanEscape, true);
  }, [onClose, suspended, piloting]);
  const activeSection = activeContract && <article className={styles.activeContract} data-clan-active-contract={activeContract.id}>
    <span className={styles.eyebrow}>ORDRE EN COURS · {KINDS[activeContract.kind]}</span>
    <h3>{activeContract.name}</h3><p>{activeContract.briefing}</p>
    {activeStep && <div className={styles.step}>
      <strong>{activeStep.label}</strong><p>{activeStep.description}</p>
      <span>{CLAN_SHIP_INTERIOR_ROOMS[activeStep.roomId].label} · étape {(state.activeContract?.stepIndex ?? 0) + 1} / {activeContract.steps.length}</span>
      {roomId === activeStep.roomId ? <button type="button" className={styles.primary} disabled={suspended}
        data-clan-interior-step={activeStep.id}
        onClick={() => act({ type: 'interior-step', stepId: activeStep.id, expectedRevision: state.revision })}>{activeStep.label}</button>
        : routeButton(activeStep.roomId)}
    </div>}
    {activeContract.kind === 'field' && <div className={styles.step}>
      <strong>Départ depuis ton vaisseau personnel</strong>
      <p>Rejoins le hangar, embarque sur ton vaisseau puis désamarre. Le bouton « Contrat du clan » du pont ouvre le briefing de la chasse. Le rapport sera reconnu après une réussite répondant aux objectifs.</p>
      {routeButton('hangar', 'Rejoindre le hangar pour préparer le départ')}
    </div>}
    {collective && !state.spaceEncounter && <section className={styles.step} aria-label="Préparation de l’escorte">
      <h4>Équipage et postes</h4>
      <p data-collective-capacity={collective.capacity}>{availableCrew.length + 1} disponibles sur {collective.capacity}, joueur compris.
        {collective.capacity > 7 && ` ${collective.capacity - 7} places supplémentaires sans spécialiste affecté à cette escorte.`}</p>
      <div className={styles.occupancy} role="group" aria-label="Occupation des postes">
        {Array.from({ length: collective.capacity }, (_, index) => {
          const member = index > 0 ? CLAN_SHIP_RECRUITS[index - 1] : undefined;
          const occupied = index === 0 ? !!collective.role : !!(member && collectivePosts?.[member.id]);
          const label = index === 0 ? 'Ton poste' : member?.name ?? `Poste ${index + 1}`;
          // eslint-disable-next-line @next/next/no-img-element -- Native 24×22 occupancy plates retain exact pixels across the game, Vite and SSR renderers.
          return <img key={index} width={24} height={22} src={`/game/interface/postes/${occupied ? 'occupe' : 'vide'}.webp`}
            alt={`${label} · ${occupied ? 'occupé' : 'vide'}`} title={`${label} · ${occupied ? 'occupé' : 'vide'}`} />;
        })}
      </div>
      {collective.role ? <p>Ton poste : {collective.role === 'field' ? 'terrain, au hangar' : 'coordination, au conseil'}.</p>
        : atCouncil ? <div className={styles.missionSteps} role="group" aria-label="Ton rôle pour l’escorte">
          <button type="button" disabled={suspended} className={styles.secondary} data-collective-role="field"
            onClick={() => act({ type: 'collective-role', role: 'field', expectedRevision: state.revision })}>Conduire l’escorte sur le terrain</button>
          <button type="button" disabled={suspended} className={styles.secondary} data-collective-role="coordination"
            onClick={() => act({ type: 'collective-role', role: 'coordination', expectedRevision: state.revision })}>Coordonner depuis le conseil</button>
        </div> : routeButton('conseil', 'Choisir ton rôle au conseil')}
      <ul className={styles.missionSteps}>{CLAN_SHIP_RECRUITS.map(member => {
        const checked = collective.checkedNpcIds.includes(member.id);
        const station = collectivePosts?.[member.id];
        return <li key={member.id}>
          <strong>{member.name} · {member.role}</strong><span>{CLAN_SHIP_INTERIOR_ROOMS[station ?? member.roomId].label} · {
            !station ? 'Indisponible' : checked ? 'Poste vérifié' : 'À vérifier'}</span>
          {station && !checked && (roomId === station ? <button type="button" className={styles.secondary}
            data-collective-check={member.id} disabled={suspended}
            onClick={() => act({ type: 'collective-check', npcId: member.id, expectedRevision: state.revision })}>Vérifier ce poste</button>
            : routeButton(station, `Rejoindre ${member.name}`))}
        </li>;
      })}</ul>
      {collective.role && collective.checkedNpcIds.length === CLAN_SHIP_RECRUITS.length && availableCrew.length === CLAN_SHIP_RECRUITS.length &&
        (roomId === 'hangar' ? <button type="button" className={styles.primary} data-collective-launch data-launch-lights="ready" disabled={suspended}
          onClick={() => act({ type: 'collective-launch', expectedRevision: state.revision })}>Donner le départ de l’escorte</button>
          : routeButton('hangar', 'Gagner le hangar pour le départ'))}
    </section>}
    {state.spaceEncounter && (roomId === collectiveStation ? <ClanShipSpaceEncounter encounter={state.spaceEncounter} suspended={suspended} campaign={save}
      allowedOrders={collective?.role === 'field' ? CLAN_SHIP_COLLECTIVE_FIELD_ORDERS : undefined}
      pilot={activeContract ? { seed: spaceBattleSeedFromTextV1(`${state.ownerCreatedAt}:${activeContract.id}:${state.revision}`), encounterId: activeContract.id } : undefined}
      onPilotingChange={setPiloting} onBoarding={onSpaceBoarding}
      boardingHunter={{ loadout: save.loadout, inventory: save.inventory, appearance: wornAppearance, difficulty: save.settings.difficultyId,
        controlBindings: save.settings.controlBindings, huntAccessibility: save.settings.huntAccessibility,
        reducedGore: save.settings.reducedGore, screenShake: save.settings.screenShake, highContrastVision: save.settings.highContrastVision }}
      onCommand={command => act({ type: 'space-command', command, expectedRevision: state.revision })} />
      : <div className={styles.step}><p>L’engagement reste à son dernier ordre enregistré.</p>{routeButton(collectiveStation, 'Rejoindre le poste de commandement')}</div>)}
    {atCouncil && <button type="button" className={styles.quiet} disabled={suspended}
      data-clan-cancel-contract onClick={() => act({ type: 'cancel-contract', expectedRevision: state.revision })}>
      Clore ce départ sans récompense
    </button>}
  </article>;
  const lastReceipt = state.completedContracts.at(-1);
  const collectiveReturn = state.spaceEncounter?.status === 'victory' &&
    lastReceipt?.contractId === CLAN_SHIP_COLLECTIVE_ID && lastReceipt.proof.kind === 'space'
    ? lastReceipt.proof.collective : undefined;
  const atReportPost = atCouncil || (collectiveReturn?.role != null && roomId === clanShipCollectiveStation(collectiveReturn.role));
  const spaceReport = !activeContract && state.spaceEncounter && atReportPost && <article className={styles.activeContract}
    data-clan-space-report data-collective-report-role={collectiveReturn?.role}>
    <span className={styles.eyebrow}>DERNIER RAPPORT TACTIQUE</span>
    {collectiveReturn && <h3>{clanShipContract(CLAN_SHIP_COLLECTIVE_ID)?.name}</h3>}
    <ClanShipSpaceEncounter encounter={state.spaceEncounter} suspended={suspended} campaign={save}
      onCommand={command => act({ type: 'space-command', command, expectedRevision: state.revision })} />
  </article>;

  return <div className={styles.backdrop}>
    <section ref={rootRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="clan-operations-title"
      className={styles.terminal} onKeyDown={onKeyDown} inert={suspended} data-clan-operations
      data-clan-realtime={piloting ? "active" : undefined}
      data-clan-operations-room={roomId} data-clan-operations-phase={phase} data-clan-operations-revision={state.revision}>
      <header className={styles.header}>
        <div><span className={styles.eyebrow}>CLAN SHIP · {atCouncil ? 'TABLE HOLOGRAPHIQUE DE GUERRE' : CLAN_SHIP_INTERIOR_ROOMS[roomId].label}</span>
          <h2 id="clan-operations-title">{atCouncil ? 'Le cercle de commandement' : 'Dossier du poste'}</h2>
          <p>{PHASES[phase]} <span aria-hidden="true"> / </span> {state.recruitedNpcIds.length} accords conclus <span aria-hidden="true"> / </span> {completed.size} dossiers accomplis</p>
        </div>
        <button ref={closeRef} type="button" className={styles.close} disabled={suspended} data-clan-operations-close onClick={onClose}>Retour au pont <span aria-hidden="true">×</span></button>
      </header>
      <nav className={styles.tabs} aria-label="Dossiers du Clan Ship">
        {TABS.filter(entry => (entry.id !== 'project' || projectAvailable) &&
          (entry.id !== 'war-return' || warReturnAvailable) && (entry.id !== 'oseris-return' || oserisAvailable) &&
          (entry.id !== 'successor-trial' || successorPlan !== null) && (entry.id !== 'long-memory' || memory !== null) &&
          (entry.id !== 'ancient-hearing' || hearingAvailable) &&
          (entry.id !== 'war-command-intro' || warCommandIntroAvailable)).map(entry => <button key={entry.id} type="button" aria-pressed={tab === entry.id} disabled={suspended}
          data-clan-operations-tab={entry.id} onClick={() => { setTab(entry.id); setFeedback(''); }}>{entry.label}</button>)}
      </nav>
      <div className={styles.content}>
        {state.mandateAccepted && ((atCouncil && tab === 'contracts') ||
          ((roomId === 'hangar' || roomId === 'soins') && tab === 'post')) &&
          <ClanShipCharterV209 state={state} room={roomId} available={availableCrew} suspended={suspended}
            navigate={route} act={act} />}

        {tab === 'war-command-intro' && warCommandIntroAvailable && (atCouncil ? <WarCommandIntroR2M036Panel
          record={state.warCommandIntro} disabled={suspended || activeContract !== null}
          onOrder={order => { act({ type: 'war-command-intro', order, expectedRevision: state.revision }); }} /> :
          <section className={styles.step}><h3>Voir le champ depuis les hauteurs</h3>
            <p>Le poste de commandement de la corniche est accessible depuis le conseil.</p>{routeButton('conseil')}
          </section>)}
        {tab === 'ancient-hearing' && hearingAvailable && memory && <AncientHearingR2M056Panel
          state={state.ancientHearing} roomId={roomId} evidence={memory} armorerPresent={armorerAtWorkshop}
          narrativeElder={hasElderChronicleRank(save.prologue?.chronicle)}
          disabled={suspended || activeContract !== null}
          onOrder={order => { act({ type: 'ancient-hearing', order, expectedRevision: state.revision }); }} onNavigate={route} />}
        {tab === 'long-memory' && memory && <LongMemoryR2M055Panel
          state={state.longMemory} evidence={memory} roomId={roomId} disabled={suspended || activeContract !== null}
          onAction={order => { act({ type: 'long-memory', order, expectedRevision: state.revision }); }} onNavigate={route} />}
        {tab === 'successor-trial' && successorPlan && (roomId === 'hangar' ? <SuccessorTrialR2M054Panel
          save={save} plan={successorPlan} record={state.successorTrial} disabled={suspended || activeContract !== null}
          onOrder={(order, position) => act({ type: 'successor-trial', order, position, expectedRevision: state.revision })} /> :
          <section className={styles.step}><h3>La décision du successeur</h3>
            <p>Rejoins le point de départ du successeur au hangar.</p>{routeButton('hangar')}
          </section>)}
        {tab === 'oseris-return' && oserisAvailable && (roomId === 'hangar' ? <OserisReturnR2M053Panel
          save={save} record={state.legacy} disabled={suspended || activeContract !== null || !oserisReturnAvailable(save)}
          onOrder={order => { act({ type: 'oseris-return', order, expectedRevision: state.revision }); }} /> :
          <section className={styles.step}><h3>Un ancien terrain a changé</h3>
            <p>Le départ vers Oseris-IV se prépare au hangar.</p>{routeButton('hangar')}
          </section>)}
        {tab === 'war-return' && warReturnAvailable && (roomId === 'hangar' ? <ClanWarReturnR2M047Panel
          war={state.war} blocked={activeContract !== null} disabled={suspended}
          onOrder={order => { act({ type: 'war-return', order, expectedRevision: state.revision }); }} /> :
          <section className={styles.step}><h3>Ce que la guerre laisse au retour</h3>
            <p>La navette et le relevé de la Passe des Cendres se trouvent au hangar.</p>
            {routeButton('hangar', 'Rejoindre la navette au hangar')}
          </section>)}
        {tab === 'project' && projectAvailable && onHullProject && <ClanHullProjectPanel
          save={save} roomId={roomId} crewFocus={crewFocus} onAction={onHullProject}
          onNavigate={onNavigate} onContracts={() => setTab('contracts')} onClose={onClose}
        />}
        {tab === 'post' && <div className={styles.postLayout}>
          <section className={styles.introduction}>
            <span className={styles.eyebrow}>DU RITE AU MANDAT</span><h3>Une place dans le clan se gagne.</h3>
            <p>Le rite Blooded ouvre les premières sorties sur un vaisseau personnel. Les mandats du conseil se préparent aux postes du Clan Ship, le bien collectif du clan.</p>
            <ol className={styles.onboarding}>
              {CLAN_SHIP_ONBOARDING_STEPS.map((step, index) => <li key={step.id} data-done={index < state.onboardingStep} aria-current={index === state.onboardingStep ? 'step' : undefined}>
                <span>{index < state.onboardingStep ? '✓' : String(index + 1).padStart(2, '0')}</span>
                <div><strong>{step.label}</strong><small>{CLAN_SHIP_INTERIOR_ROOMS[step.roomId].label}</small></div>
              </li>)}
              <li data-done={state.mandateAccepted}><span>{state.mandateAccepted ? '✓' : '04'}</span><div><strong>Recevoir le mandat du conseil</strong><small>Salle du conseil</small></div></li>
            </ol>
            {phase === 'blooded-required' ? <p className={styles.notice}>Achève le rite Blooded de ta chronique avant d’accepter les opérations du clan.</p>
              : currentOnboarding ? <div className={styles.step}><h4>{currentOnboarding.label}</h4><p>{currentOnboarding.description}</p>
                {roomId === currentOnboarding.roomId ? <button type="button" disabled={suspended} className={styles.primary}
                  data-clan-onboard-step={currentOnboarding.id} onClick={() => act({ type: 'onboard-step', stepId: currentOnboarding.id, expectedRevision: state.revision })}>
                  {currentOnboarding.label}
                </button> : routeButton(currentOnboarding.roomId)}
              </div> : !state.mandateAccepted ? <div className={styles.step}><p>Les trois postes ont enregistré ton arrivée. Présente-toi au conseil pour recevoir ton mandat.</p>
                {atCouncil ? <button type="button" className={styles.primary} disabled={suspended} data-clan-accept-mandate
                  onClick={() => act({ type: 'accept-mandate', expectedRevision: state.revision })}>Accepter le mandat d’opération</button> : routeButton('conseil')}
              </div> : <div className={styles.step}><p>Le mandat ouvre les dossiers du clan. Les interventions se réalisent au poste concerné ; les chasses partent depuis ton vaisseau.</p>
                <button type="button" className={styles.primary} disabled={suspended} onClick={() => setTab('contracts')}>Consulter les opérations</button>
              </div>}
          </section>
          <section className={styles.postAside}>{elderWorkshop}
            {activeSection || spaceReport || <div className={styles.empty}><span aria-hidden="true">◈</span><h3>Le bord est à l’écoute</h3><p>Les contrats acceptés, leur prochaine étape et les membres attendus apparaissent ici. Tu peux préparer ton équipement et visiter les salles entre deux opérations.</p></div>}
            {atCouncil && <div className={styles.generalWar}><h3>Guerre des clans</h3><p>Le conseil conserve l’accès aux campagnes stratégiques générales du clan.</p>
              <button type="button" className={styles.secondary} disabled={suspended} data-clan-general-war onClick={onClanWar}>Ouvrir la guerre des clans</button>
            </div>}
          </section>
        </div>}

        {tab === 'contracts' && <>
          {activeSection}
          {spaceReport}
          <div className={styles.operationLayout}>
            <section className={styles.catalogue} aria-label="Contrats du clan">
              {CLAN_SHIP_CONTRACTS.filter(contract => contract.kind !== 'onboarding').map(contract => {
                const access = evaluateClanShipContract(state, contract.id, save);
                return <button key={contract.id} type="button" className={styles.contractCard} disabled={suspended}
                  aria-pressed={selectedId === contract.id} data-clan-contract-card={contract.id} onClick={() => setSelectedId(contract.id)}>
                  <span>{KINDS[contract.kind]}</span><strong>{contract.name}</strong><small>{contract.summary}</small>
                  <em>{completed.has(contract.id) ? 'Accompli' : activeContract?.id === contract.id ? 'En cours' : access.allowed ? 'Disponible' : 'Condition à remplir'}</em>
                </button>;
              })}
            </section>
            {selection && <article className={styles.briefing} data-clan-contract-detail={selection.id}>
              <span className={styles.eyebrow}>{KINDS[selection.kind]}</span><h3>{selection.name}</h3><p>{selection.briefing}</p>
              <dl>{selection.id !== CLAN_SHIP_COLLECTIVE_ID && <div><dt>Récompense unique</dt><dd>{selection.clanMarksReward} marques de clan</dd></div>}
                <div><dt>Attribution</dt><dd>{selection.kind === 'field' ? 'Après une chasse réussie et reconnue' : selection.kind === 'space' ? 'Après l’objectif tactique accompli' : 'Après la dernière intervention enregistrée'}</dd></div>
              </dl>
              {selection.steps.length > 0 && <ol className={styles.missionSteps}>{selection.steps.map(step => <li key={step.id}><strong>{step.label}</strong><span>{CLAN_SHIP_INTERIOR_ROOMS[step.roomId].label}</span></li>)}</ol>}
              {selection.kind === 'field' && <p className={styles.notice}>Objectif : {selection.minimumScans} analyse(s) au cours de la chasse, score d’au moins {selection.minimumScore}. Un ancien record ne valide pas ce contrat.</p>}
              <p className={styles.availability}>{selectionAccess?.reason}</p>
              {atCouncil ? <button type="button" className={styles.primary} disabled={suspended || !selectionAccess?.allowed}
                data-clan-accept-contract={selection.id} onClick={() => act({ type: 'accept-contract', contractId: selection.id, expectedRevision: state.revision })}>
                {completed.has(selection.id) ? 'Dossier accompli' : activeContract?.id === selection.id ? 'Ordre en cours' : 'Accepter cette opération'}
              </button> : routeButton('conseil', 'Rejoindre la table du conseil pour accepter')}
            </article>}
          </div>
        </>}

        {tab === 'dek-alliance' && <section className={styles.step} data-dek-clan-alliance-v1>
  <h3>Ambassade des Badlands · accord avec le clan de Dek</h3>
  <p>Ce pacte concerne un clan indépendant. Dek, Thia et Bud conservent leurs identités,
    leur équipement et leur liberté. Il ne transfère aucun personnage, vaisseau, animal ou canon
    dans l&apos;inventaire du joueur.</p>
  <p>Le film Badlands n&apos;attribue pas d&apos;année exacte : la période après {DEK_ALLIANCE_V1.minimumProposedYear}
    est un repère de fan-game proposé. La ligne galactique actuelle indique
    {" "}{galacticChronologyV1(save).year??"date non attestée"}.</p>
  <p>Dialogue au vrai conseil : accepte l&apos;invitation, accomplis une nouvelle chasse
    {DEK_ALLIANCE_V1.firstMissionId}, remets sa preuve, puis une nouvelle chasse
    {DEK_ALLIANCE_V1.secondMissionId}. Deux conclusions diplomatiques sont possibles.</p>
  <strong>État du pacte : {state.dekAllianceV1?.stage??"aucune invitation acceptée"}</strong>
  {state.dekAllianceV1?.stage==="pledged" && <p>Alliance libre conclue : les chasseurs de Dek restent auprès
    de leur propre clan et aucun droit de propriété n&apos;est créé.</p>}
  {state.dekAllianceV1?.stage==="independent" && <p>Respect mutuel conclu sans engagement d&apos;escouade.</p>}
  {(["contact","first-proof","pledge","independent"] as const).map(order=>{
    const access=save.justice?dekClanAllianceAccessV1(save,state.dekAllianceV1??null,order):
      {allowed:false,reason:"Statut judiciaire indisponible."};
    return <div key={order}>
      <button type="button" disabled={suspended||!atCouncil||!state.circleConfirmed||!access.allowed}
        data-dek-alliance-order={order}
        onClick={()=>act({type:"dek-clan-alliance",order,expectedRevision:state.revision})}>
        {order==="contact"?"Ouvrir le dossier du clan indépendant":
          order==="first-proof"?"Remettre les nouvelles traces de la ruche":
          order==="pledge"?"Signer un pacte libre entre clans":"Confirmer le respect mutuel sans pacte"}
      </button>
      {!access.allowed && <small>{access.reason}</small>}
    </div>;
  })}
  {!atCouncil && <button type="button" onClick={()=>route("conseil")}>Rejoindre le conseil</button>}
</section>}
{tab === 'crew' && <section aria-label="Équipage du Clan Ship">
          <div className={styles.sectionLead}><h3>Les accords du cercle</h3><p>Accomplis leur dossier, puis rencontre-les pour proposer un recrutement. Un nouvel accord ouvre la réserve ; choisis ensuite l’affectation dans le registre des compagnons, au quai. Seuls les membres disponibles au Clan Ship contribuent au départ des opérations spatiales.</p></div>
          <div className={styles.crewGrid}>{CLAN_SHIP_RECRUITS.map(npc => {
            const joined = state.recruitedNpcIds.includes(npc.id);
            const access = evaluateClanShipRecruit(state, npc.id);
            const residence = save.companionResidence?.members.find(member => member.id === npc.id);
            const posting = availableCrew.includes(npc.id) ? 'Disponible au Clan Ship' : residence?.relation === 'suspended' ? 'Affectation suspendue'
              : residence?.assignment ? `Affecté : ${companionHostLabel(residence.assignment)}` : 'Recruté · réserve du réseau';
            const dialogue = selectClanShipCrewDialogue({ ...save, clanShipOperations: state }, npc.id, {
              roomId, focusedNpcId: suspended ? null : crewFocus ?? null,
            });
            const dialogueKey = `${npc.id}:${dialogue.context}:${dialogue.line}:${dialogue.facts.join('|')}`;
            // Physical presence does not disappear during an autosave or pause.
            // Keep the native details and its chosen subject mounted; the child
            // still suspends speech and input through its suspended prop.
            const optionalDialogue = clanShipDialogue(save, npc.id, roomId, 'greeting', true);
            return <article key={npc.id} tabIndex={-1} className={styles.crewCard} data-clan-recruit={npc.id} data-clan-recruit-status={joined ? 'recruited' : access.allowed ? 'available' : 'locked'}>
              <div className={styles.portrait} aria-hidden="true"><div><HomeworldNpcSpriteV84 npcId={clanShipCrewArtIdentity(npc.id)} role={CLAN_SHIP_CREW_ART_ROLES[npc.id]} height={150} /></div></div>
              <div><span className={styles.eyebrow}>{npc.role}</span><h4>{npc.name}</h4><p>{npc.summary}</p>
                {crewFocus === npc.id && dialogue.status !== 'spoken' && <p className={styles.availability}
                  data-clan-crew-dialogue-unavailable={npc.id}>{dialogue.reason}</p>}
                <p className={styles.crewEffect}>Compétence lorsqu’il est affecté et disponible au clan : {npc.effect}</p>
                <small>{dialogue.targetRoomId ? 'Poste de rencontre' : 'Poste habituel'} : {CLAN_SHIP_INTERIOR_ROOMS[dialogue.targetRoomId ?? npc.roomId].label}</small>
                {joined ? <p className={styles.joined}><strong>{posting}</strong><br />Accord de recrutement enregistré.</p> : <><p className={styles.availability}>{access.reason}</p>
                  {access.allowed && roomId === npc.roomId && <button type="button" className={styles.primary} disabled={suspended}
                    data-clan-recruit-action={npc.id} onClick={() => act({ type: 'recruit', npcId: npc.id, expectedRevision: state.revision })}>Proposer un accord de recrutement</button>
                  }</>}
                {dialogue.status === 'route' && dialogue.targetRoomId && roomId !== dialogue.targetRoomId &&
                  routeButton(dialogue.targetRoomId, joined ? `Rejoindre le poste de ${npc.name}` : `Rencontrer ${npc.name}`)}
              </div>
              {dialogue.status === 'spoken' && dialogue.context && dialogue.line && <section className={styles.crewDialogue}
                aria-label={`Échange avec ${npc.name}`} data-clan-crew-dialogue={npc.id}
                data-clan-crew-dialogue-context={dialogue.context}>
                <span className={styles.eyebrow}>{CREW_DIALOGUE_CONTEXTS[dialogue.context]}</span>
                <blockquote id={`clan-crew-dialogue-${npc.id}`}>{dialogue.line}</blockquote>
                {dialogue.facts.length > 0 && <ul className={styles.dialogueFacts} aria-label="Repères du dossier">
                  {dialogue.facts.map(fact => <li key={fact}>{fact}</li>)}
                </ul>}
                <button type="button" className={styles.secondary} disabled={suspended}
                  aria-describedby={`clan-crew-dialogue-${npc.id}`} data-clan-crew-dialogue-ack={npc.id} onClick={() => {
                    if (suspended) return;
                    setHeardDialogue(dialogueKey);
                    setFeedback('Tu prends acte de cet échange.');
                  }}>J’ai entendu</button>
                {heardDialogue === dialogueKey && <small className={styles.dialogueHeard}>Paroles entendues.</small>}
              </section>}
              {optionalDialogue?.present && <details className={styles.conversationDrawer}><summary>Autres sujets avec {npc.name}</summary>
              <ClanShipCrewDialogue save={save} npcId={npc.id} roomId={roomId} suspended={suspended} />
              </details>}
            </article>;
          })}</div>
          {!state.circleConfirmed && state.recruitedNpcIds.length === CLAN_SHIP_RECRUITS.length && <div className={styles.step}>
            <p>Les six membres ont conclu leur accord de recrutement. Présente le cercle au conseil après avoir accompli au moins une chasse de clan et une opération spatiale.</p>
            {atCouncil ? <button type="button" disabled={suspended} className={styles.primary} data-clan-confirm-circle
              onClick={() => act({ type: 'confirm-circle', expectedRevision: state.revision })}>Confirmer le cercle du clan</button> : routeButton('conseil')}
          </div>}
        </section>}

        {tab === 'journal' && <div className={styles.postLayout}>
          <section><span className={styles.eyebrow}>CHRONIQUE DE SERVICE</span><h3>Les preuves du clan</h3>
            {state.completedContracts.length ? <ol className={styles.receipts}>{state.completedContracts.map(receipt => <li key={receipt.contractId}>
              <span aria-hidden="true">✓</span><div><strong>{clanShipContract(receipt.contractId)?.name}</strong>
                {receipt.proof.kind === 'space' && receipt.proof.collective
                  ? <p data-collective-completed>{receipt.proof.collective.role === 'field' ? 'Terrain' : 'Coordination'} · Transport extrait · {receipt.proof.collective.checkedNpcIds.length + 1}/{receipt.proof.collective.capacity} postes affectés</p>
                  : <p>{KINDS[receipt.proof.kind]} · récompense déjà attribuée</p>}</div>
            </li>)}</ol> : <p>Aucun dossier achevé. L’accueil du bord ouvre le premier chapitre.</p>}
            {state.warCommandIntro?.rtsIntroductionResolved && <p className={styles.notice} data-r2-m036-receipt>
              Corniche · retour de la mission de commandement confirmé
            </p>}
            {memoryChoice && <p className={styles.notice} data-r2-m055-receipt>Longue mémoire · {MEMORY_LABELS[memoryChoice]}</p>}
            {hearing?.ready && hearing.audience && <p className={styles.notice} data-r2-m056-receipt>
              Registre de reconnaissance · {ANCIENT_HEARING_AUDIENCE[hearing.audience].label}
            </p>}
            {successorOutcome && <p className={styles.notice} data-r2-m054-receipt>{SUCCESSOR_OUTCOMES[successorOutcome]}</p>}
            {state.legacy?.returnedWorldCompared && <p className={styles.notice} data-oseris-return-receipt>
              Oseris-IV · {oserisReturnView(state.legacy.orders).choice === 'maintain' ? 'Passage de rive entretenu' : 'Canopée adoptée'}
            </p>}
            {state.war?.returnConsequenceSeen && <p className={styles.notice} data-war-return-receipt>
              Passe des Cendres · {warReturnView(state.war.orders).choice === 'reconstruct' ? 'Passage rouvert' : 'Blessés remis à la relève'}
            </p>}
          </section>
          <section className={styles.lore}><span className={styles.eyebrow}>REPÈRES DE LORE</span><h3>La doctrine de ce clan</h3>
            <p>Le rite initiatique, le rôle d’un Ancien et les projections à bord s’appuient sur <cite>Alien vs. Predator</cite>. Les affrontements entre vaisseaux apparaissent aussi dans <cite>The Predator</cite>.</p>
            <p>Cette table, le mandat, les contrats et les six membres d’équipage sont des adaptations originales du projet. Les jauges tactiques servent le jeu ; elles ne décrivent pas les performances canoniques du vaisseau AVP.</p>
            <p>Le conseil t’accorde des responsabilités. Le Clan Ship reste collectif, ton vaisseau reste personnel et le château orbital de Wolf conserve son propre parcours.</p>
            {state.circleConfirmed && <div className={styles.notice}><strong>Cercle confirmé</strong><p>Le conseil reconnaît les opérations accomplies et l’équipage rassemblé.</p></div>}
          </section>
        </div>}
      </div>
      <footer className={styles.footer}><p role="status" aria-live="polite">{feedback || (temporarySession
        ? 'Essai temporaire : les ordres restent en mémoire jusqu’au prochain reset ou changement de destination. Échap : retour au pont.'
        : 'Chaque ordre confirmé est conservé avec ta campagne. Échap : retour au pont.')}</p><span>CLAN SHIP / CONSEIL</span></footer>
    </section>
  </div>;
}
