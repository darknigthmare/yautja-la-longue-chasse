'use client';

/* eslint-disable @next/next/no-img-element -- native quarter assets preserve their original ratio */
import { memo, useId, useMemo, useState } from 'react';
import type { SaveGame } from './types';
import { shipForId, type ShipId } from './shipCatalogue';
import HunterRigPreview from './HunterRigPreview';
import CompanionWardrobePanelV21 from './CompanionWardrobePanelV21';
import { isOriginalYautjaWardrobeEligibleV21, companionWardrobeAppearanceV21, companionWardrobeForV21 } from './systems/companionWardrobeV21';
import { expeditionMemberAppearance, expeditionMemberLoadout, type ExpeditionMemberId } from './systems/planetInsertion';
import { ACOLYTE_FORGED_BRACER_V24, acolyteBracerForV24,
  acolyteBracerMaterialQuoteV24, acolyteBracerConditionV25,
  acolyteBracerRepairQuoteV25 } from './systems/companionBracerV24';
import { TROPHY_EXCHANGE_CLANS_V147 } from './systems/trophyUsagesV147';
import { acolyteAppearanceV1, acolyteLoadoutV1, acolyteProfileV1 } from './systems/acolyteProfilesV1';
import { RARE_HUNT_COMPANIONS_V1, rareHuntAppearanceV1, rareHuntLoadoutV1, rareHuntCompanionProfileV1, rareHuntCompanionGateV1 } from './systems/rareHuntCompanionsV1';
import { KNOWN_YOUNG_BLOOD_COMPANIONS_V1, KNOWN_YOUNG_BLOOD_DEFERRED_V1, knownYoungBloodProfileV1, knownYoungBloodGateV1, knownYoungBloodAppearanceV1, knownYoungBloodLoadoutV1 } from './systems/knownYoungBloodCompanionsV1';
import { HISTORICAL_YOUNG_BLOODS_V1, historicalYoungBloodV1, historicalYoungBloodGateV1 } from './systems/historicalYoungBloodsV1';
import GalacticChronologyPanelV1 from './GalacticChronologyPanelV1';
import { historicalCompanionDeadlinesV13 } from './systems/historicalCompanionDeadlinesV13';
import { historicalFarewellScriptV1, historicalFarewellWindowV1 } from './systems/historicalFarewellsV1';
import { historicalLegacyConnectionV1 } from './systems/historicalLegacyConnectionsV1';
import { companionLoyaltyContractV1, loyaltyChapterForV1, loyaltyExperienceV1, loyaltyCooperationLevelV1 } from './systems/companionLoyaltyContractsV1';
import { COMPANION_QUARTER_ART } from './companionQuarterArt';
import { SHIP_INTERIOR_25D_ROOMS, type ShipInterior25dRoomId } from './systems/shipInterior25d';
import { CLAN_SHIP_INTERIOR_ROOMS } from './systems/clanShipInterior';
import type { ClanShipRoomId } from './systems/clanShipDocking';
import { evaluateClanShipAccess } from './systems/clanShipOperations';
import {
  COMPANION_RESIDENCE_DEFINITIONS, actCompanionResidence,
  companionBerthCapacity, companionHasRecruitment, companionHostLabel,
  companionRecruitmentDefinition, companionResidenceAvailability, companionResidenceDefinition,
  companionResidencePresence, createCompanionResidence, inspectCompanionResidence,
  type CompanionContact, type CompanionHost, type CompanionResident,
  type CompanionResidenceAction, type CompanionResidenceCommand, type CompanionResidenceContext,
  type CompanionResidenceDefinition, type CompanionResidenceObservation, type CompanionResidenceState,
} from './systems/companionResidence';
import styles from './CompanionResidencePanel.module.css';

/** Controlled by the normal campaign writer. The scene supplies live world
 * coordinates, never a menu-selected room pretending to be an inspection. */
export interface CompanionResidenceControlled {
  save: SaveGame;
  selectedShipId: ShipId;
  ownedShipIds: readonly ShipId[];
  onAction: (action: CompanionResidenceAction, observation: CompanionResidenceObservation) => boolean;
}
export interface CompanionResidencePanelProps {
  controlled: CompanionResidenceControlled;
  site: 'personal' | 'clan';
  suspended: boolean;
  stationId: string | null;
  observe: () => CompanionResidenceObservation | null;
  onNavigate: (roomId: ShipInterior25dRoomId | ClanShipRoomId) => void;
}
const roomLabel = (site: 'personal' | 'clan', room: string): string => site === 'personal'
  ? SHIP_INTERIOR_25D_ROOMS[room as ShipInterior25dRoomId]?.label ?? room
  : CLAN_SHIP_INTERIOR_ROOMS[room as ClanShipRoomId]?.label ?? room;
const availabilityLabel = { ready: 'Disponible', recovering: 'En soins', missing: 'Porté disparu', suspended: 'Accord suspendu', dead: 'Décédé' };

export default memo(function CompanionResidencePanel({ controlled, site, suspended, stationId, observe, onNavigate }: CompanionResidencePanelProps) {
  const { save, selectedShipId, ownedShipIds } = controlled;
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const headingId = useId();
  const inspection = useMemo(() => inspectCompanionResidence(save.companionResidence, save.createdAt), [save.companionResidence, save.createdAt]);
  const state = inspection.state ?? createCompanionResidence(save.createdAt);
  const historicalDeadlines = useMemo(() => historicalCompanionDeadlinesV13(save),
    [save]);
  const access = evaluateClanShipAccess(save);
  const available = !suspended && access.allowed && !['future-version', 'invalid-save'].includes(inspection.status);
  const target: CompanionHost = site === 'personal' ? { kind: 'personal', shipId: selectedShipId } : { kind: 'clan', shipId: 'avp-predator-mothership' };
  const known = COMPANION_RESIDENCE_DEFINITIONS.filter(definition => companionHasRecruitment(save, definition.id));
  const present = companionResidencePresence(save, target);
  const archiveRoom = site === 'personal' ? 'clan-archives' : 'archives';
  const refitRoom = site === 'personal' ? 'launch-airlock' : 'hangar';
  const context = (): CompanionResidenceContext => ({ save, selectedShipId, ownedShipIds, active: available, site, observation: observe() });
  const docking = save.clanShipDocking;
  const atDock = site === 'clan' ? stationId === 'hangar' && docking?.status === 'aboard' && docking.ownerCreatedAt === save.createdAt
    : stationId === 'launch-airlock' && docking?.ownerCreatedAt === save.createdAt && ['docked', 'aboard'].includes(docking.status) && docking.personalShipId === selectedShipId;
  const act = (command: CompanionResidenceCommand) => {
    if (!available) return;
    const observation = observe();
    const action: CompanionResidenceAction = { ...command, ownerCreatedAt: save.createdAt, expectedRevision: state.revision };
    const preview = actCompanionResidence(action, { ...context(), observation });
    if (!preview.accepted || !observation) { setStatus(preview.message); return; }
    if (!preview.changed) { setStatus(preview.message); return; }
    const persisted = controlled.onAction(action, observation);
    setStatus(persisted ? preview.message : 'La campagne n’a pas confirmé cette modification. Consulte l’état de sauvegarde puis rouvre le dossier avant de réessayer.');
  };
  const navigate = (room: ShipInterior25dRoomId | ClanShipRoomId) => { if (available) onNavigate(room); };
  const stationReady = available && stationId !== null;
  return <details className={styles.panel} data-companion-residence-panel data-companion-site={site}
    onToggle={event => setOpen(event.currentTarget.open)}>
    <summary><span>Compagnons <small>Accords et quartiers</small></span>
      <span className={styles.summaryCount}>{known.length} recruté{known.length > 1 ? 's' : ''} · {present.filter(member => member.quarterVisible).length} quartier{present.filter(member => member.quarterVisible).length > 1 ? 's' : ''} ici</span>
    </summary>
    {open && <div className={styles.content} aria-labelledby={headingId}>
      <header className={styles.heading}>
        <div><span className={styles.eyebrow}>RÉSEAU DU CHASSEUR</span><h3 id={headingId}>{companionHostLabel(target)}</h3>
          <p>Un accord ouvre la réserve. Les quartiers et l’arrivée à bord sont confirmés au quai, pour une seule coque à la fois.</p></div>
        <div className={styles.balance}><strong>{save.profile.clanMarks}</strong><span>marques disponibles</span></div>
      </header>
      {!available && <p className={styles.notice}>{suspended ? 'La scène est suspendue pendant cette consultation.' : !access.allowed ? access.reason : 'Ce registre nécessite une récupération avant toute modification.'}</p>}
      <div className={styles.routeBar}>
        <p>{stationId ? `Poste à portée : ${roomLabel(site, stationId)}.` : 'Approche un poste de bord pour confirmer une décision.'}
          {atDock ? ' Le quai permet de réserver et terminer les travaux.' : ' Au sas personnel, le vaisseau doit être amarré au Clan Ship.'}</p>
        <button type="button" disabled={!available} onClick={() => navigate(archiveRoom)}>Rejoindre les archives</button>
        <button type="button" disabled={!available} onClick={() => navigate(refitRoom)}>Rejoindre le quai</button>
      </div>
      <section className={styles.section} aria-label="Appels et recrutements">
        <GalacticChronologyPanelV1 save={save} />
        <details className={styles.preparation} data-historical-companion-deadlines-v13>
          <summary>Échéances et loyautés historiques · {historicalDeadlines.status === 'ready'
            ? historicalDeadlines.entries.filter(entry => entry.state === 'active' || entry.state === 'contact' || entry.state === 'suspended').length
            : '—'} dossier(s)</summary>
          {historicalDeadlines.status === 'pre-space' && <p>La date de campagne n’est pas établie avant le premier voyage spatial réellement enregistré. Aucun compte à rebours inventé.</p>}
          {historicalDeadlines.status === 'invalid-save' && <p role="status">Les registres historiques ne peuvent pas être lus en sécurité. Vérifie la sauvegarde avant de décider d’une transition.</p>}
          {historicalDeadlines.status === 'ready' && <>
            {historicalDeadlines.entries.length === 0 && <p>Aucun chasseur historique recruté ou en reconnaissance : les noms du codex ne comptent pas comme compagnons.</p>}
            {historicalDeadlines.entries.length > 0 && <ul>
              {historicalDeadlines.entries.map(entry => <li key={entry.id}
                data-historical-deadline-id={entry.id} data-historical-deadline-state={entry.state}>
                <strong>{entry.name}</strong> · {entry.film} · échéance {entry.fateYear}.
                {' '}{entry.state === 'archived' ? 'Départ déjà archivé.'
                  : entry.state === 'pending-reconciliation' ? 'Échéance atteinte mais ancienne sauvegarde non réconciliée : départ à confirmer avant une nouvelle progression.'
                  : entry.state === 'contact' ? 'Reconnaissance acceptée, pas encore recruté.'
                  : entry.state === 'suspended' ? 'Accord suspendu : pas de combattant actif.'
                  : 'Compagnon en service temporaire.'}
                {entry.state !== 'archived' && entry.state !== 'pending-reconciliation' && <span> Seuil dans {entry.arrivalsRemaining} arrivée(s) spatiale(s) achevée(s) sur la ligne principale.</span>}
                {entry.nextArrivalCrossesThreshold && <strong> Le prochain voyage achevé franchit son échéance.</strong>}
                {entry.loyaltyTotal > 0 && <span> Loyauté : {entry.loyaltyCompleted} / {entry.loyaltyTotal} chapitres conclus.
                  {entry.loyaltyPendingDebrief ? ' Débrief à terminer aux archives avant le départ.'
                    : entry.nextHunt && entry.state === 'active' ? ' Prochaine chasse : ' + entry.nextHunt.title + ' (' + entry.nextHunt.missionId + ').'
                    : entry.loyaltyEnding ? ' Serment ou indépendance déjà enregistré.' : ''}
                </span>}
                {entry.state === 'archived' && <span> Une voie mémorielle originale peut s’ouvrir sous conditions ; aucun retour automatique de l’acteur.</span>}
              </li>)}
            </ul>}
            <p>Compte en arrivées réelles, jamais en minutes : un rang sans avance d’année ne retire personne. Les chapitres inachevés ne deviennent pas jouables rétroactivement après le départ.</p>
          </>}
        </details>
        <div className={styles.sectionTitle}><h4>Appels du réseau</h4>
          <button type="button" data-companion-action="discover" disabled={!stationReady || stationId !== archiveRoom} onClick={() => act({ type: 'discover' })}>Consulter les appels</button></div>
        <p className={styles.hint}>Les routes déjà reconnues peuvent révéler un appel. Accepte la reconnaissance avant de repartir : un ancien rapport n’établit pas ce nouvel accord.</p>
        <details data-companion-elite-recruitment className={styles.preparation}>
           <summary>Recrues rares · contrats Elite et conditions de découverte</summary>
           <p>Les personnages connus ne sont ni vendus ni ressuscités. Sevrak et Cendre-de-Fer sont des Yautja originaux distincts de leurs références historiques.</p>
           {RARE_HUNT_COMPANIONS_V1.map(profile => {
             const issue=rareHuntCompanionGateV1(save,profile.id);
             const contact=state.contacts.find(entry=>entry.id===profile.id);
             return <div key={profile.id} data-rare-hunter-offer={profile.id}>
               <strong>{profile.name} · niveau de conception {profile.targetLevel}</strong>
               <p>{profile.description}</p>
               <p>Prérequis : rang Elite, {profile.minimumHonor} honneur, {profile.requiredMissionIds.join(' + ')}.
                 Nouvelle chasse : {profile.missionId}, {profile.minimumScans} scans et score {profile.minimumScore} ; trois épreuves puis
                 alcôve de {COMPANION_RESIDENCE_DEFINITIONS.find(entry=>entry.id===profile.id)?.installationCost} marques.</p>
               <p>{contact ? 'Appel enregistré · '+contact.stage :
                  issue ? 'Verrouillé : '+issue : 'Préconditions remplies. Consulte les appels aux archives pour découvrir ce contrat.'}</p>
             </div>;
           })}
         </details>
        <details data-living-young-blood-recruitment className={styles.preparation}>
          <summary>Chasseurs historiques avant leur film · {HISTORICAL_YOUNG_BLOODS_V1.length} individus</summary>
          <p>Jungle Hunter peut accompagner avant 1987, City Hunter avant 1997, puis Scar, Celtic et Chopper
            jusqu’au rite de 2004. Chacun repart dans sa propre continuité à l’année correspondante. Son représentant original
            n’apparaît qu’après cette échéance ; les masques et armes du mort ne sont jamais copiés comme récompenses.</p>
          {HISTORICAL_YOUNG_BLOODS_V1.map(person=>{
            const issue=historicalYoungBloodGateV1(save,person.id),contact=state.contacts.find(c=>c.id===person.id);
            return <div key={person.id} data-living-young-blood-offer={person.id}>
              <strong>{person.name} · {person.sourceContinuity} · avant {person.fateYear}</strong>
              <p>Rang Blooded, {person.minimumHonor} honneur, {person.requiredMissionIds.join(' + ')} ;
                nouvelle chasse {person.missionId}, score {person.minimumScore} et {person.minimumScans} scans,
                trois épreuves puis alcôve à 25 marques.</p>
              <p>{contact?"Contact : "+contact.stage:issue?"Verrouillé : "+issue:
                "Rencontre possible aux archives : pacte temporaire jusqu'au rite historique."}</p>
            </div>;
          })}
        </details>
        <details data-known-young-blood-recruitment className={styles.preparation}>
          <summary>Acolytes connus et héritiers mémoriels · {KNOWN_YOUNG_BLOOD_COMPANIONS_V1.length} parcours</summary>
          <p>Trois Young Blood d’AVP 2004 sont morts ; leurs représentants sont des personnages originaux sans filiation canonique imposée.
            Exalted et Dark restent des individus historiques connus : leur collaboration est une histoire alternative du fan-game, pas une réécriture officielle.
            Jungle Hunter et City Hunter possèdent également des représentants originaux qui n’apparaissent qu’après 1987/1997.</p>
          {KNOWN_YOUNG_BLOOD_COMPANIONS_V1.map(profile=>{
            const issue=knownYoungBloodGateV1(save,profile.id),contact=state.contacts.find(row=>row.id===profile.id);
            return <div key={profile.id} data-known-young-blood-offer={profile.id}>
              <strong>{profile.name} · niveau conseillé {profile.targetLevel} · {profile.rarity}</strong>
              <p>{profile.description}</p>
              <p>Prérequis : {profile.requiredRank}, {profile.minimumHonor} honneur,
                {profile.requiredMissionIds.join(' + ')}.
                Nouvelle chasse {profile.missionId} : score {profile.minimumScore}, {profile.minimumScans} scans,
                trois décisions et quartier à 45 marques.</p>
              <p>{contact?'Appel enregistré · '+contact.stage:issue?'Verrouillé : '+issue:
                'Conditions préalables remplies. Consulte les appels pour découvrir le contrat.'}</p>
            </div>;
          })}
          <p>Personnages non attribuables automatiquement : {KNOWN_YOUNG_BLOOD_DEFERRED_V1.map(x=>x.sourceId).join(', ')}.
            Les apparitions dans le Warp et les métiers de garde restent leurs propres chantiers.</p>
        </details>
        {state.contacts.filter(contact => contact.stage !== 'recruited').length === 0 && <p className={styles.empty}>Aucun appel en cours. Les archives restent le point de contact du réseau.</p>}
        <div className={styles.grid}>{state.contacts.filter(contact => contact.stage !== 'recruited').map(contact => <ContactCard key={contact.id}
          contact={contact} save={save} site={site} stationId={stationId} ready={stationReady} canNavigate={available} act={act} navigate={navigate} />)}</div>
      </section>
      <section className={styles.section} aria-label="Alliés recrutés">
        <div className={styles.sectionTitle}><h4>Accords de recrutement</h4><span>{known.length} accord{known.length > 1 ? 's' : ''}</span></div>
        {known.length === 0 && <p className={styles.empty}>Aucun allié recruté. Le rang et la découverte d’un dossier ne font apparaître personne à bord.</p>}
        <div className={styles.grid}>{known.map(definition => <ResidentCard key={`${definition.id}:${selectedShipId}:${site}`}
          definition={definition} member={state.members.find(member => member.id === definition.id)} state={state}
          controlled={controlled} site={site} stationId={stationId} ready={stationReady} atDock={atDock} act={act} navigate={navigate} />)}</div>
      </section>
      {site === 'clan' && <section className={styles.capacity} aria-label="Capacité des quartiers du clan">
        <div><h4>Ponts du clan · {state.clanCapacity} personnes</h4><p>Joueur compris : {state.clanCapacity - 1} emplacements pour les alliés. Les capacités 7 / 13 / 19 n’attribuent aucun occupant.</p></div>
        {state.clanCapacity < 19 && <button type="button" disabled={!available || !atDock || !save.clanShipOperations?.mandateAccepted || state.clanCapacity === 13 && !save.clanShipOperations.circleConfirmed}
          data-companion-action="expand-clan-quarters" onClick={() => act({ type: 'expand-clan-quarters' })}>
          Aménager le palier {state.clanCapacity === 7 ? 13 : 19} · {state.clanCapacity === 7 ? 120 : 240} marques</button>}
      </section>}
      <p role="status" aria-live="polite" className={styles.status}>{status || 'Les décisions sont confirmées uniquement après l’enregistrement de la campagne.'}</p>
    </div>}
  </details>;
});

function ContactCard({ contact, save, site, stationId, ready, canNavigate, act, navigate }: {
  contact: CompanionContact; save: SaveGame; site: 'personal' | 'clan'; stationId: string | null; ready: boolean; canNavigate: boolean;
  act: (action: CompanionResidenceCommand) => void; navigate: (room: ShipInterior25dRoomId | ClanShipRoomId) => void;
}) {
  const definition = companionRecruitmentDefinition(contact.id)!;
  const ally = companionResidenceDefinition(contact.id)!;
  const historicalContact = historicalYoungBloodV1(contact.id);
  const step = definition.steps[contact.step];
  const archive = site === 'personal' ? 'clan-archives' : 'archives';
  const stepRoom = step ? site === 'personal' ? step.personalRoom : step.clanRoom : archive;
  return <article className={styles.card} data-companion-contact={contact.id} data-contact-stage={contact.stage}>
    <span className={styles.eyebrow}>{definition.world} · {contact.stage === 'discovered' ? 'APPEL DÉCOUVERT' : contact.stage === 'accepted' ? 'RECONNAISSANCE ACCEPTÉE' : 'RAPPORT REÇU'}</span>
    <h5>{contact.stage === 'discovered' ? definition.rumour : ally.name}</h5><p>{definition.briefing}</p>
    {rareHuntCompanionProfileV1(contact.id) && <p className={styles.requirement}
      data-companion-rare-gate={contact.id}>
      Rang Elite · 5 000 honneur · plusieurs missions achevées · 3 scans et score élevé à la nouvelle chasse.
      {rareHuntCompanionGateV1(save, contact.id as "serpent-vanguard" | "cinder-warden")
        ? " Condition manquante : " + rareHuntCompanionGateV1(save, contact.id as "serpent-vanguard" | "cinder-warden")
        : " Tu remplis les conditions préalables au contrat."}
    </p>}
    {historicalContact && <p className={styles.requirement}
      data-historical-young-blood-gate={contact.id}>
      {historicalYoungBloodGateV1(save, historicalContact.id)
        ?? 'Chasse et trois préparations nécessaires ; départ prévu pour ' +
          historicalContact.sourceContinuity + ' en ' + historicalContact.fateYear + '.'}
    </p>}
    {knownYoungBloodProfileV1(contact.id) && <p className={styles.requirement}
      data-known-young-blood-gate={contact.id}>
      {knownYoungBloodGateV1(save, contact.id as 'avp-scar-memory' | 'avp-celtic-memory' |
        'avp-chopper-memory' | 'phg-exalted-guest' | 'avp-dark-guest')
        ?? 'Conditions préalables remplies ; l’accord exige encore une nouvelle chasse et trois décisions.'}
    </p>}
    {contact.stage === 'discovered' && <button type="button" disabled={!ready || stationId !== archive} data-companion-action={`accept-contact:${contact.id}`}
      onClick={() => act({ type: 'accept-contact', id: contact.id })}>Accepter la reconnaissance</button>}
    {contact.stage === 'accepted' && <><p className={styles.requirement}>{contact.encounterRun !== null ? 'Reconnaissance liée à la chasse en cours. Reprends-la depuis le suivi de campagne.' : `Nouvelle extraction réussie · ${definition.minimumScans} scan(s) · score ${definition.minimumScore} minimum.`}</p>
      <button type="button" disabled={!ready || stationId !== archive || contact.encounterRun !== null} onClick={() => act({ type: 'cancel-contact', id: contact.id })}>Retirer cet appel</button></>}
    {contact.stage === 'proven' && <>
      <p className={styles.receipt}>Rapport du {contact.proof?.completedAt.slice(0, 10)} · {contact.proof?.scans} scans · score {contact.proof?.score}</p>
      {step ? <div className={styles.preparation}><strong>{contact.step + 1} / {definition.steps.length} · {step.title}</strong><p>{step.description}</p>
        <button type="button" disabled={!canNavigate} onClick={() => navigate(stepRoom)}>Rejoindre {roomLabel(site, stepRoom)}</button>
        {step.choices.map(choice => <button type="button" key={choice.id} disabled={!ready || stationId !== stepRoom}
          data-companion-choice={`${contact.id}:${step.id}:${choice.id}`} onClick={() => act({ type: 'prepare-contact', id: contact.id, stepId: step.id, choiceId: choice.id })}>{choice.label}</button>)}
      </div> : <><p className={styles.requirement}>Préparatifs acceptés. Confirme l’alliance aux archives ; l’allié restera en réserve.</p>
        <button type="button" disabled={!ready || stationId !== archive} data-companion-action={`recruit:${contact.id}`} onClick={() => act({ type: 'recruit', id: contact.id })}>Proposer l’accord à {ally.name}</button></>}
    </>}
  </article>;
}

function ResidentCard({ definition, member, state, controlled, site, stationId, ready, atDock, act, navigate }: {
  definition: CompanionResidenceDefinition; member?: CompanionResident; state: CompanionResidenceState;
  controlled: CompanionResidenceControlled; site: 'personal' | 'clan'; stationId: string | null; ready: boolean; atDock: boolean;
  act: (action: CompanionResidenceCommand) => void; navigate: (room: ShipInterior25dRoomId | ClanShipRoomId) => void;
}) {
  const [destination, setDestination] = useState(site === 'clan' ? 'clan' : `personal:${controlled.selectedShipId}`);
  const selectId = useId();
  const { save, ownedShipIds } = controlled;
  const cadet = acolyteProfileV1(definition.id);
  const customWardrobe = isOriginalYautjaWardrobeEligibleV21(definition.id);
  const wardrobeBase = customWardrobe ? expeditionMemberAppearance(definition.id as ExpeditionMemberId) : null;
  const wardrobeLoadout = customWardrobe ? expeditionMemberLoadout(definition.id as ExpeditionMemberId) : null;
  const wardrobe = customWardrobe ? companionWardrobeForV21(state,definition.id) : null;
  const bracer = customWardrobe ? acolyteBracerForV24(state,definition.id) : null;
  const bracerCondition=bracer ? acolyteBracerConditionV25(bracer) : null;
  const bracerRepair=bracer ? acolyteBracerRepairQuoteV25(save.inventory,bracer) : null;

  const rare = rareHuntCompanionProfileV1(definition.id);
  const knownYoungBlood = knownYoungBloodProfileV1(definition.id);
  const legacy=knownYoungBlood?historicalLegacyConnectionV1(save,knownYoungBlood.id):null;
  const historicalYoungBlood=historicalYoungBloodV1(definition.id);
  const historicalDeadline = historicalYoungBlood
    ? historicalCompanionDeadlinesV13(save).entries.find(entry => entry.id === definition.id) : null;
  const historicalLoyaltyClosedV13 = historicalDeadline?.state === 'archived' ||
    historicalDeadline?.state === 'pending-reconciliation';
  const farewell=historicalFarewellScriptV1(definition.id);
  const farewellRecord=state.historicalFarewellsV1?.find(record=>record.id===definition.id);
  const farewellStep=farewell?.steps[farewellRecord?.choiceIds.length??0];
  const farewellWindow=farewell?historicalFarewellWindowV1(save,farewell.id):null;
  const loyaltyContract = companionLoyaltyContractV1(definition.id);
  const loyalty = state.loyalty?.find(entry => entry.id === definition.id);
  const loyaltyChapter = loyalty ? loyaltyChapterForV1(loyalty) : null;
  const loyaltyRoom = site === 'personal' ? 'clan-archives' : 'archives';
  const canDebrief = ready && stationId === loyaltyRoom && member?.relation === 'active' && !member.deployment &&
    companionResidenceAvailability(controlled.save, member) === 'ready';
  const availability = member ? companionResidenceAvailability(save, member) : definition.source === 'triad'
    ? save.expeditionRoster?.members.find(entry => entry.id === definition.id)?.availability ?? 'missing' : 'ready';
  const atBracerArmory=ready && availability==='ready' && member?.relation==='active' &&
    !!member.installation && !member.deployment && !member.refit &&
    stationId === (site==='personal'?'wall-armory':'armurerie') &&
    (site==='personal' ? member.installation.host.kind==='personal' &&
      member.installation.host.shipId===controlled.selectedShipId
    : member.installation.host.kind==='clan');
  const oldTriad = definition.source === 'triad' ? save.expeditionRoster?.members.find(entry => entry.id === definition.id) : null;
  const historicClan = definition.source === 'clan' && (!member || member.legacyClanPost);
  const assignment = member?.assignment ? companionHostLabel(member.assignment) : historicClan ? 'Poste historique du Clan Ship' : oldTriad?.assignedShipId ? `${shipForId(oldTriad.assignedShipId).name} · affectation antérieure` : 'Réserve du réseau';
  const refit = member?.refit;
  const artKey = member?.installation?.module;
  const art = artKey && artKey in COMPANION_QUARTER_ART ? COMPANION_QUARTER_ART[artKey as keyof typeof COMPANION_QUARTER_ART] : null;
  const deployment = member?.deployment;
  const ships = [...new Set(ownedShipIds)].filter(shipId => companionBerthCapacity({ kind: 'personal', shipId }, state) > 0);
  const target: CompanionHost = destination === 'clan' ? { kind: 'clan', shipId: 'avp-predator-mothership' } : { kind: 'personal', shipId: destination.slice(9) as ShipId };
  return <article className={styles.card} data-companion-member={definition.id} data-companion-availability={availability}>
    <header className={styles.cardHeading}><div><span className={styles.eyebrow}>{definition.role}</span><h5>{definition.name}</h5></div><span className={styles.badge}>{deployment ? 'En mission' : availabilityLabel[availability]}</span></header>
    <dl className={styles.facts}><div><dt>Affectation</dt><dd>{assignment}</dd></div><div><dt>Quartier</dt><dd>{member?.installation ? definition.moduleLabel : 'Aucune installation personnelle'}</dd></div></dl>
    {customWardrobe && wardrobeBase && wardrobeLoadout && member && <CompanionWardrobePanelV21
      id={definition.id} name={definition.name} appearance={wardrobeBase}
      loadout={wardrobeLoadout} saved={wardrobe} forgedBracer={bracer}
      canCommit={ready && !!member.installation && member.relation === 'active' &&
        !member.deployment && !member.refit && availability === 'ready' &&
        (site === 'personal' ? member.assignment?.kind === 'personal' &&
          member.assignment.shipId === controlled.selectedShipId && stationId === 'appearance-forge'
          : member.assignment?.kind === 'clan' && stationId === 'armurerie')}
      onApply={(style,expectedStyle)=>act({type:'set-wardrobe',id:definition.id,style,expectedStyle})}
      onNavigate={()=>navigate(site === 'personal' ? 'appearance-forge' : 'armurerie')}
    />}
    {customWardrobe && member && <section className={styles.preparation}
      data-companion-bracer-v24={definition.id}>
      <strong>Brassard personnel forgé · {ACOLYTE_FORGED_BRACER_V24.label}</strong>
      <p>Cette pièce originale est liée à {definition.name} et utilise le brassard déjà présent
        dans son rig. Elle demande trois matériaux réellement échangés avec un clan forgeron.
        Aucun nouveau masque, canon plasma, bonus d’armure ni rang n’est créé.</p>
      <p>Tier {ACOLYTE_FORGED_BRACER_V24.tier} · niveau conseillé
        {ACOLYTE_FORGED_BRACER_V24.recommendedLevel} (équilibrage proposé, non XP).</p>
      {bracer ? <>
        <p data-acolyte-bracer-receipt={bracer.id}>Reçu unique :
          {bracer.clanId} · {bracer.materialUnits} matériaux ·
          {bracer.worn?' porté actuellement':' rangé au quartier'}.</p>
        <label className={styles.requirement} data-acolyte-bracer-condition-v25={definition.id}>
          Condition du brassard · {bracerCondition}/100
          <meter min={0} max={100} low={20} high={60} optimum={100}
            value={bracerCondition??100} aria-label="Condition du brassard forgé" />
        </label>
        <p>{bracerCondition===0
          ? 'Brassard hors service : retour à la forge obligatoire avant de pouvoir le porter.'
          : 'Usure appliquée uniquement au retour d’une mission avec cet Acolyte extrait vivant.'}</p>
        {bracer.lastWearV25 && <p>
          Dernière mission usante : {bracer.lastWearV25.missionId} ·
          perte {bracer.lastWearV25.loss} points, reçu d’extraction conservé.
        </p>}
        <button type="button" disabled={!atBracerArmory || (!bracer.worn && bracerCondition===0)}
          onClick={()=>act({type:'set-bracer-worn',id:definition.id,worn:!bracer.worn,
            expectedWorn:bracer.worn})}>
          {bracer.worn?'Ranger le brassard':'Équiper le brassard'}
        </button>
        {bracerRepair && <div data-acolyte-bracer-repair-v25={definition.id}>
          <p>Réparation au métal du clan d’origine · {bracerRepair.available}/
            {bracerRepair.required} matériau · restauration de
            {bracerRepair.restored-bracerRepair.current} points.</p>
          <p>{bracerRepair.reason}</p>
          <button type="button" disabled={!atBracerArmory||!bracerRepair.eligible}
            onClick={()=>act({type:'repair-bracer',id:definition.id,
              expectedConditionV25:bracerCondition??100})}>
            Réparer le brassard · 1 matériau
          </button>
        </div>}
      </> : <>
        <p>La fabrication s’effectue à l’armurerie de la coque où se trouve son vrai quartier.
          Un vêtement du catalogue ne constitue pas un objet possédé.</p>
        {TROPHY_EXCHANGE_CLANS_V147.filter(clan=>
          (ACOLYTE_FORGED_BRACER_V24.allowedClanIds as readonly string[]).includes(clan.id)
        ).map(clan=>{
          const quote=acolyteBracerMaterialQuoteV24(save.inventory,clan.id);
          const physicallyPresent=atBracerArmory;
          return <div key={clan.id} data-acolyte-bracer-clan={clan.id}>
            <p>{clan.name} · {quote.available}/{quote.required} matériaux</p>
            <p>{quote.reason}</p>
            <button type="button" disabled={!physicallyPresent||!quote.eligible}
              onClick={()=>act({type:'forge-bracer',id:definition.id,
                clanId:clan.id === 'CL7' ? 'CL7' : 'CL15'})}>
              Forger et attribuer le brassard
            </button>
          </div>;
        })}
      </>}
      <button type="button" disabled={!ready}
        onClick={()=>navigate(site==='personal'?'wall-armory':'armurerie')}>
        Rejoindre l’armurerie de la coque
      </button>
    </section>}
    {historicalYoungBlood && <p className={styles.hint}
      data-historical-young-blood-member={historicalYoungBlood.id}>
      {historicalYoungBlood.name} · personnage historique avant {historicalYoungBlood.fateYear}.
      Utilise le preset film existant et son kit projeté sur deux emplacements.
      Son départ pour {historicalYoungBlood.sourceContinuity} en {historicalYoungBlood.fateYear}
      reste obligatoire ; aucun trophée historique n’est transféré au joueur.
    </p>}
    {historicalDeadline && <p className={styles.requirement}
      data-historical-loyalty-deadline={historicalDeadline.id}>
      {historicalDeadline.state === 'archived' ? 'Archive de départ : les preuves restent conservées.' :
        historicalDeadline.state === 'pending-reconciliation' ? 'Échéance atteinte, mais départ historique encore à réconcilier dans la sauvegarde.' :
        historicalDeadline.state === 'suspended' ? 'Accord suspendu : ce combattant n’est plus en service.' :
        'Échéance dans ' + historicalDeadline.arrivalsRemaining + ' arrivée(s) achevée(s).'}
      {' '}Chapitres personnels conclus : {historicalDeadline.loyaltyCompleted} / {historicalDeadline.loyaltyTotal}.
      {historicalDeadline.loyaltyPendingDebrief ? ' Le retour aux archives pour le débrief est prioritaire.' : ''}
      {historicalDeadline.nextArrivalCrossesThreshold ? ' La prochaine arrivée franchit la date de son film.' : ''}
    </p>}
    {farewell && <section data-historical-farewell={farewell.id} className={styles.preparation}>
      <strong>Adieux historiques : {farewell.title}</strong>
      <p>Trois conversations originales du fan-game, aux archives avant la date du film.
        Elles n'inventent ni survie alternative, ni objet, ni nouvelle animation certifiée 1:1.</p>
      <p data-historical-farewell-progress={farewell.id}>
        {farewellRecord?.choiceIds.length??0} / {farewell.steps.length} entretiens enregistrés.
        {farewellRecord?.choiceIds.length===farewell.steps.length
          ?" Adieux accomplis : le serment restera dans les archives après son départ."
          : " Le chasseur doit être présent, disponible et libre de mission."}
      </p>
      {farewellStep && <>
        <strong>{farewellStep.title}</strong>
        <p>{farewellStep.description}</p>
        <p>{farewellWindow?.reason}</p>
        {farewellStep.choices.map(choice=><button type="button" key={choice.id}
          data-historical-farewell-choice={farewell.id+':'+farewellStep.id+':'+choice.id}
          disabled={!canDebrief||!farewellWindow?.available||historicalLoyaltyClosedV13}
          onClick={()=>act({type:'historical-farewell-choice',id:farewell.id,
            stepId:farewellStep.id,choiceId:choice.id})}>{choice.label}</button>)}
        {(!canDebrief||!farewellWindow?.available) && !historicalLoyaltyClosedV13 &&
          <button type="button" disabled={!ready} onClick={()=>navigate(loyaltyRoom)}>
            Rejoindre les archives du clan pour les adieux
          </button>}
      </>}
      {!farewellStep && <p>Ces conversations restent consultables après son départ, mais ne peuvent pas empêcher le film.</p>}
    </section>}
    {knownYoungBlood && <>
      <figure className={styles.preview} data-known-young-blood-rig={knownYoungBlood.id}>
        <HunterRigPreview appearance={companionWardrobeAppearanceV21(knownYoungBloodAppearanceV1(knownYoungBlood.id),wardrobe)}
          {...knownYoungBloodLoadoutV1(knownYoungBlood.id)}
          size={148} pose="idle" phase={0} speed={0} facing={1} label={knownYoungBlood.name} />
        <figcaption>{knownYoungBlood.discipline} · rig de secours existant ; art unique 1:1 encore à réaliser.</figcaption>
      </figure>
      <p className={styles.hint} data-known-young-blood-status={knownYoungBlood.id}>
        {knownYoungBlood.sourceStatus.startsWith('original')
          ? 'Yautja original distinct de '+knownYoungBlood.sourceCharacter+' (décédé).'
          : 'Personnage connu invité d’une quête alternative non canonique, sans perte de grade.'}
        Statistiques actuelles : {knownYoungBlood.health} PV, {knownYoungBlood.attack.damage} dégâts,
        cadence {knownYoungBlood.attack.cooldown} s. Ses armes historiques uniques demandent encore le rig dédié.
      </p>
    </>}
    {legacy && legacy.historyKnownToPlayer && <section className={styles.preparation}
      data-historical-legacy={legacy.successorId} data-memorial-evidence={legacy.state}>
      <strong>Héritage du clan : {legacy.sourceName} · {legacy.sourceFilm}</strong>
      <p>{legacy.intro}</p>
      <p>{legacy.motivation}</p>
      <p><em>Dialogue original à produire : « {legacy.voiceLine} »</em></p>
      <p>Source historique déjà rencontrée par le joueur :
        {legacy.playerMetSource?" oui, dossier réel conservé.":" non, uniquement sources externes et mémoire collective."}
        {" "}Entretiens d'adieux consignés : {legacy.farewellChoicesRecorded} / {legacy.farewellChoicesTotal}.
        {" "}Chapitres de loyauté historiques conservés : {legacy.originalLoyaltyChapters} / 6.
      </p>
      <p data-heir-loyalty-progress={legacy.successorId}>
        Loyauté propre à cet héritier : {legacy.heirLoyaltyChapters} / 6 chapitre(s) conclu(s).
        {legacy.heirLoyaltyStatus==="pledged"?" Serment de chasse personnel accompli.":
          legacy.heirLoyaltyStatus==="independent"?" Ce chasseur a choisi sa propre route.":
          legacy.heirLoyaltyStatus==="awaiting-debrief"?" Débrief de chasse encore à effectuer aux archives.":""}
      </p>
      {legacy.nextHeirHunt && <p>Prochaine chasse personnelle propre au nouveau Yautja :
        {" "}{legacy.nextHeirHunt}. Son accord et son déploiement restent soumis à leurs propres conditions.</p>}
      <p>Les armes, le biomask et l'expérience du chasseur historique ne sont pas hérités automatiquement.
        Ce nouveau personnage conserve son identité et sa loyauté personnelles.</p>
    </section>}
    {rare && <>
      <figure className={styles.preview} data-companion-rare-rig={rare.id}>
        <HunterRigPreview appearance={companionWardrobeAppearanceV21(rareHuntAppearanceV1(rare.id),wardrobe)} {...rareHuntLoadoutV1(rare.id)}
          size={148} pose="idle" phase={0} speed={0} facing={1} label={rare.name} />
        <figcaption>{rare.discipline} · chasse compatible avec le roster existant, art spécifique 1:1 à produire</figcaption>
      </figure>
      <p className={styles.hint} data-companion-rare-policy={rare.id}>
        Recrue rare et unique de création originale ; {rare.sourceCharacter} conserve son identité et sa continuité.
        Statistiques : {rare.health} PV, {rare.attack.damage} dégâts, {rare.attack.cooldown} s entre attaques.
        Les conditions de rang, de chasses, de justice et de serment restent obligatoires.
      </p>
    </>}
    {loyaltyContract && <section data-companion-loyalty={definition.id} className={styles.preparation}>
      <strong>Histoire personnelle : {loyaltyContract.title}</strong>
      <p>{loyaltyContract.preface}</p>
      {historicalLoyaltyClosedV13 && <p data-historical-loyalty-archived={definition.id}>
        Ce dossier appartient maintenant à l’histoire de la campagne.
        Ses reçus restent visibles, mais les chapitres restants ne se valident pas sans la présence du vrai chasseur.
        Un successeur original possède son propre contrat et ne reçoit pas automatiquement cette loyauté.
      </p>}
      {loyalty && <p data-loyalty-earned-xp={loyaltyExperienceV1(loyalty)}>
        Coopération : niveau {loyaltyCooperationLevelV1(loyalty)} / 50 · {loyaltyExperienceV1(loyalty)} XP issus de chasses vérifiées.
        Ce niveau ne remplace ni son rang, ni son physique, ni les bonus de combat.
      </p>}
      {!loyalty && <>
        <p>Six chasses de loyauté avec ce Yautja physiquement présent dans la triade, suivies de six débriefs aux archives. Aucun score ancien ne valide une étape.</p>
        <button type="button" disabled={!canDebrief || historicalLoyaltyClosedV13} data-companion-loyalty-start={definition.id}
          onClick={()=>act({ type:'begin-loyalty',id:loyaltyContract.id })}>Commencer son histoire</button>
        {!canDebrief && <button type="button" disabled={!ready} onClick={()=>navigate(loyaltyRoom)}>Rejoindre les archives du clan</button>}
      </>}
      {loyalty && loyaltyChapter && <>
        <p data-loyalty-chapter={loyaltyChapter.questId}>
          Chapitre {loyaltyChapter.chapter} / 6 · {loyaltyChapter.title}.
          Chasse de terrain : {loyaltyChapter.missionId} · score minimum {loyaltyChapter.requiredScore} · {loyaltyChapter.requiredScans} scans.
          La présence réelle de {definition.name} dans les deux partenaires est obligatoire.
        </p>
        <p>{loyaltyChapter.fieldChallenge}</p>
        {loyalty.status === 'active' && <p>{historicalLoyaltyClosedV13
          ? 'Épisode interrompu par la chronologie : aucune nouvelle chasse de ce compagnon historique ne peut être engagée.'
          : 'Pars avec ce compagnon, termine la chasse indiquée et reviens pour le débrief. La simple réussite antérieure ne suffit pas.'}</p>}
        {loyalty.status === 'awaiting-debrief' && <>
          <p>Preuve enregistrée : {loyalty.receipts.at(-1)?.completedAt.slice(0,10)} · {loyalty.receipts.at(-1)?.score} points.
            {loyaltyChapter.objective}</p>
          {loyaltyChapter.choiceOptions.map(choice=><button type="button" key={choice.id} disabled={!canDebrief}
            data-companion-loyalty-choice={loyaltyChapter.questId+':'+choice.id}
            onClick={()=>act({type:'loyalty-respond',id:loyaltyContract.id,choiceId:choice.id})}>{choice.label}</button>)}
          {!canDebrief && <button type="button" disabled={!ready} onClick={()=>navigate(loyaltyRoom)}>Retourner aux archives pour conclure</button>}
        </>}
      </>}
      {loyalty && !loyaltyChapter && <p data-companion-loyalty-ending={loyalty.status}>
        {loyalty.status === 'pledged'
          ? 'Serment de chasse personnel conclu, sans transfert du personnage ou de ses biens.'
          : 'Partenaire reconnu mais indépendant : il conserve ses propres décisions.'}
        Les {loyalty.receipts.length} preuves de terrain restent enregistrées et ne donnent aucun bonus fantôme en son absence.
      </p>}
    </section>}
    {cadet && <>
      <figure className={styles.preview} data-companion-acolyte-rig={cadet.id}>
        <HunterRigPreview appearance={companionWardrobeAppearanceV21(acolyteAppearanceV1(cadet.id),wardrobe)} {...acolyteLoadoutV1(cadet.id)}
          size={148} pose="idle" phase={0} speed={0} facing={1} label={cadet.name} />
        <figcaption>{cadet.discipline} · rig jeune Yautja natif · équipement d’apprentissage</figcaption>
      </figure>
      <p className={styles.hint} data-acolyte-loyalty-design={cadet.loyaltyArcId}>Trois épreuves d’accueil puis accord et alcôve payée avant toute chasse en trio. Six contrats personnels utilisant les missions existantes et l’XP de coopération vérifié sont disponibles ; six nouveaux niveaux narratifs et les talents avancés restent à produire.</p>
    </>}
    {art && member?.relation === 'active' && <figure className={styles.preview}><img src={art.src} alt={definition.moduleLabel} loading="lazy" decoding="async" width={art.sourceWidth} height={art.sourceHeight} /><figcaption>{definition.moduleLabel} · installation confirmée</figcaption></figure>}
    <p className={styles.hint}>{definition.fieldReady ? "Les chasseurs de la triade et les cadets reconnus ne sont disponibles qu’après accord, installation et affectation sur la coque de départ." : 'Accueil à bord et présence au réseau. Ce compagnon ne peut pas être ajouté à une équipe de chasse.'}</p>
    {availability === 'recovering' && <button type="button" onClick={() => navigate(site === 'personal' ? 'medical-bay' : 'soins')}>Rejoindre les soins</button>}
    {refit ? <div className={styles.refit}>
      <strong>{refit.stage === 'funded' ? 'Fournitures réservées' : 'Réaménagement programmé'}</strong><p>{companionHostLabel(refit.host)} · {refit.stage === 'funded' ? refit.reservedMarks : definition.installationCost} marques{refit.stage === 'funded' ? ' en réserve' : ' à réserver'}</p>
      <p>L’affectation précédente reste active jusqu’à la confirmation des travaux.</p>
      <div className={styles.actions}><button type="button" disabled={!ready || !atDock || !!deployment || availability === 'missing' || availability === 'suspended'}
        data-companion-action={`${refit.stage === 'funded' ? 'complete-refit' : 'fund-refit'}:${definition.id}`}
        onClick={() => act({ type: refit.stage === 'funded' ? 'complete-refit' : 'fund-refit', id: definition.id })}>{refit.stage === 'funded' ? 'Confirmer les travaux' : 'Réserver les fournitures'}</button>
        <button type="button" disabled={!ready} data-companion-action={`cancel-refit:${definition.id}`} onClick={() => act({ type: 'cancel-refit', id: definition.id })}>Annuler{refit.reservedMarks ? ' et rembourser' : ''}</button></div>
    </div> : <>
      <label className={styles.destination} htmlFor={selectId}>Préparer une affectation<select id={selectId} value={destination} disabled={!ready || !!deployment || availability === 'suspended' || availability === 'missing'} onChange={event => setDestination(event.target.value)}>
        {ships.map(shipId => <option key={shipId} value={`personal:${shipId}`}>{shipForId(shipId).name} · personnel</option>)}
        <option value="clan" disabled={!save.clanShipOperations?.mandateAccepted}>Clan Ship · vaisseau du clan</option>
      </select></label>
      <button type="button" disabled={!ready || !!deployment || availability === 'suspended' || availability === 'missing'} data-companion-action={`plan-refit:${definition.id}`}
        onClick={() => act({ type: 'plan-refit', id: definition.id, host: target })}>Programmer le quartier · {definition.installationCost} marques</button>
      <div className={styles.actions}>
        {(member?.assignment || historicClan || oldTriad?.assignedShipId) && <button type="button" disabled={!ready || !atDock || !!deployment} onClick={() => act({ type: 'reserve', id: definition.id })}>Placer en réserve</button>}
        {(member?.assignment || historicClan || member?.relation === 'suspended') && <button type="button" disabled={!ready || !atDock || !!deployment}
          onClick={() => act({ type: member?.relation === 'suspended' ? 'resume' : 'suspend', id: definition.id })}>{member?.relation === 'suspended' ? 'Reprendre l’accord' : 'Suspendre l’affectation'}</button>}
      </div>
    </>}
  </article>;
}
