'use client';

/* eslint-disable @next/next/no-img-element -- native quarter assets preserve their original ratio */
import { memo, useId, useMemo, useState } from 'react';
import type { SaveGame } from './types';
import { MISSION_BY_ID } from './data';
import { shipForId, type ShipId } from './shipCatalogue';
import HunterRigPreview from './HunterRigPreview';
import HoundDepartureV147 from './HoundDepartureV147';
import CadetSparringArenaV24 from './CadetSparringArenaV24';
import CompanionWardrobePanelV21 from './CompanionWardrobePanelV21';
import { expeditionMemberAppearance, expeditionMemberLoadout, type ExpeditionMemberId } from './systems/planetInsertion';
import { ACOLYTE_FORGED_BRACER_V24, acolyteBracerForV24, acolyteBracerAppearanceV24,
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
import { loyaltyMasteryReadoutV26 } from './systems/companionLoyaltyMasteryBridgeV26';
import { companionCloseCombatKitV27, companionCloseCombatLabelV27 } from './systems/companionCloseCombatV27';
import { companionDepartureOfferV29, type CompanionDepartureOfferV29 } from './systems/companionDepartureV29';
import { expeditionMember, EXPEDITION_CARE_COST, EXPEDITION_MEMBER_ATTACK, EXPEDITION_MEMBER_HEALTH } from './systems/planetInsertion';
import { HOUND_KENNEL_NAME_V147, isResidentHoundIdV147 } from './systems/huntingHoundsV147';
import { COMPANION_QUARTER_ART } from './companionQuarterArt';
import { SHIP_INTERIOR_25D_ROOMS, type ShipInterior25dRoomId } from './systems/shipInterior25d';
import { CLAN_SHIP_INTERIOR_ROOMS } from './systems/clanShipInterior';
import type { ClanShipRoomId } from './systems/clanShipDocking';
import { evaluateClanShipAccess } from './systems/clanShipOperations';
import {
  COMPANION_RESIDENCE_DEFINITIONS, actCompanionResidence,
  companionBerthCapacity, companionCareOfferV28, companionHasRecruitment, companionHostLabel,
  companionRecruitmentDefinition, companionResidenceAvailability, companionResidenceDefinition,
  companionResidencePresence, createCompanionResidence, inspectCompanionResidence,
  companionTrainingAvailabilityV24, companionReservedForTrainingV25,
  cadetSparringAvailabilityV24, cadetTrainingStationAvailabilityV25,
  type CompanionCareOfferV28, type CompanionContact, type CompanionHost, type CompanionResident,
  type CompanionResidenceAction, type CompanionResidenceCommand, type CompanionResidenceContext,
  type CompanionResidenceDefinition, type CompanionResidenceObservation, type CompanionResidenceState,
} from './systems/companionResidence';
import { companionWardrobeAppearanceV21, companionWardrobeForV21,
  isOriginalYautjaWardrobeEligibleV21 } from './systems/companionWardrobeV21';
import { companionMasteryRecordForV22, companionMasterySnapshotV22,
  isCompanionMasteryEligibleV22, MASTERY_V22_LEVEL_CAP } from './systems/companionMasteryV22';
import { CADET_DRILL_V23_FATIGUE_CAP, CADET_DRILL_V23_LIMIT, cadetDrillProgramV23,
  cadetTrainingRecordForV23, cadetTrainingProofAvailableV23 } from './systems/companionTrainingV23';
import { CADET_SPARRING_MENTORS_V25, isCadetSparringMentorV25 } from './systems/cadetMentorsV25';
import styles from './CompanionResidencePanel.module.css';
import ApprenticeTrialPanelV5 from './ApprenticeTrialPanelV5';
import { apprenticeTrialRecordForV5, type ApprenticeTrialCommandV5 } from './systems/apprenticeTrialV5';

/** Controlled by the normal campaign writer. The scene supplies live world
 * coordinates, never a menu-selected room pretending to be an inspection. */
export interface CompanionResidenceControlled {
  save: SaveGame;
  selectedShipId: ShipId;
  ownedShipIds: readonly ShipId[];
  onAction: (action: CompanionResidenceAction, observation: CompanionResidenceObservation) => boolean;
  onApprenticeTrialActionV5?: (command: ApprenticeTrialCommandV5) => boolean;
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
const availabilityLabel = { ready: 'Disponible', recovering: 'Soins nécessaires', missing: 'Porté disparu', suspended: 'Accord suspendu', dead: 'Décédé' };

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
  const act = (command: CompanionResidenceCommand): boolean => {
    if (!available) return false;
    const observation = observe();
    const action: CompanionResidenceAction = { ...command, ownerCreatedAt: save.createdAt, expectedRevision: state.revision };
    const preview = actCompanionResidence(action, { ...context(), observation });
    if (!preview.accepted || !observation) { setStatus(preview.message); return false; }
    if (!preview.changed) { setStatus(preview.message); return true; }
    const persisted = controlled.onAction(action, observation);
    setStatus(persisted ? preview.message : 'La campagne n’a pas confirmé cette modification. Consulte l’état de sauvegarde puis rouvre le dossier avant de réessayer.');
    return persisted;
  };
  const navigate = (room: ShipInterior25dRoomId | ClanShipRoomId) => { if (available) onNavigate(room); };
  const stationReady = available && stationId !== null;
  const careContext = open ? context() : null;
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
      {!!save.houndsV147?.hounds.length && <HoundDepartureV147 save={save} shipId={selectedShipId} className={styles.preparation} />}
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
                {' '}{entry.state === 'deceased' ? 'Mort consignée dans cette campagne ; ses archives sont conservées.'
                  : entry.state === 'archived' ? 'Départ déjà archivé.'
                  : entry.state === 'pending-reconciliation' ? 'Échéance atteinte mais ancienne sauvegarde non réconciliée : départ à confirmer avant une nouvelle progression.'
                  : entry.state === 'contact' ? 'Reconnaissance acceptée, pas encore recruté.'
                  : entry.state === 'suspended' ? 'Accord suspendu : pas de combattant actif.'
                  : 'Compagnon en service temporaire.'}
                {entry.state !== 'deceased' && entry.state !== 'archived' && entry.state !== 'pending-reconciliation' && <span> Seuil dans {entry.arrivalsRemaining} arrivée(s) spatiale(s) achevée(s) sur la ligne principale.</span>}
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
          <p>Jungle Hunter (1987), City Hunter (1997), Scar, Celtic, Chopper et Wolf (événements AVP de 2004),
            puis le Crucified/Classic et les chasseurs de la réserve (2010), Fugitive et Upgrade (2018)
            conservent leurs identités et leurs fenêtres historiques. Chaque personnage part lorsque sa mission de film commence.
            Berserker, Falconer, Tracker et Upgrade ne proposent qu’une trêve de fan-game dans la voie Bad Blood,
            jamais un recrutement honorable gratuit. Les équipements filmiques ne changent pas de propriétaire.</p>
          {HISTORICAL_YOUNG_BLOODS_V1.map(person=>{
            const issue=historicalYoungBloodGateV1(save,person.id),contact=state.contacts.find(c=>c.id===person.id);
            return <div key={person.id} data-living-young-blood-offer={person.id}>
              <strong>{person.name} · {person.sourceContinuity} · avant {person.fateYear}</strong>
              <p>Rang {person.requiredRank}, {person.minimumHonor} honneur
                {("factionGate" in person && person.factionGate==="bad-blood")
                  ?" · Pacte Bad Blood exclusivement (alternative non canonique)":""},
                missions {person.requiredMissionIds.join(' + ')} ;
                nouvelle chasse {person.missionId}, score {person.minimumScore} et {person.minimumScans} scans,
                trois épreuves de consentement et alcôve à {COMPANION_RESIDENCE_DEFINITIONS.find(x=>x.id===person.id)?.installationCost} marques.
                Les marques financent l’alcôve, jamais la personne.</p>
              <p>{contact?"Contact : "+contact.stage:issue?"Verrouillé : "+issue:
                "Rencontre possible aux archives : pacte temporaire jusqu'au rite historique."}</p>
            </div>;
          })}
        </details>
        <details data-known-young-blood-recruitment className={styles.preparation}>
          <summary>Acolytes connus et héritiers mémoriels · {KNOWN_YOUNG_BLOOD_COMPANIONS_V1.length} parcours</summary>
          <p>Les représentants mémoriels des chasseurs disparus sont des Yautja ORIGINAUX, sans filiation
            canonique supposée. Ils apparaissent après le destin de Jungle Hunter, City Hunter, Scar/Celtic/Chopper,
            Wolf, Classic, Berserker/Falconer/Tracker et Fugitive/Upgrade. Les pactes des Super Predators
            et leurs successeurs violents exigent la voie Bad Blood et ne sont pas des alliances honorables.
            Exalted et Dark restent des personnages vivants de leur propre continuité, invités seulement dans
            des rencontres alternatives non canoniques.</p>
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
          controlled={controlled} site={site} stationId={stationId} ready={stationReady} atDock={atDock}
          careOffer={careContext ? companionCareOfferV28(careContext, definition.id) : null}
          canNavigate={available} act={act} navigate={navigate} observe={observe} />)}</div>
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

type CompanionGlyphId = 'locked' | 'recruit' | 'assign' | 'on-mission' | 'active' | 'reserve';

function CompanionGlyph({ id }: { id: CompanionGlyphId }) {
  return <img className={styles.statusGlyph} src={`/game/interface/companions/${id}.png`}
    width={24} height={24} alt="" aria-hidden="true" />;
}

function ContactCard({ contact, save, site, stationId, ready, canNavigate, act, navigate }: {
  contact: CompanionContact; save: SaveGame; site: 'personal' | 'clan'; stationId: string | null; ready: boolean; canNavigate: boolean;
  act: (action: CompanionResidenceCommand) => void; navigate: (room: ShipInterior25dRoomId | ClanShipRoomId) => void;
}) {
  const definition = companionRecruitmentDefinition(contact.id)!;
  const ally = companionResidenceDefinition(contact.id)!;
  const historicalContact = historicalYoungBloodV1(contact.id);
  const knownContact = knownYoungBloodProfileV1(contact.id);
  const step = definition.steps[contact.step];
  const archive = site === 'personal' ? 'clan-archives' : 'archives';
  const stepRoom = step ? site === 'personal' ? step.personalRoom : step.clanRoom : archive;
  return <article className={styles.card} data-companion-contact={contact.id} data-contact-stage={contact.stage}>
    <span className={styles.eyebrow}>{definition.world} · {contact.stage === 'discovered' ? 'APPEL DÉCOUVERT' : contact.stage === 'accepted' ? 'RECONNAISSANCE ACCEPTÉE' : 'RAPPORT REÇU'}</span>
    <h5>{contact.stage === 'discovered' && <CompanionGlyph id="locked" />}{contact.stage === 'discovered' ? definition.rumour : ally.name}</h5><p>{definition.briefing}</p>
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
    {knownContact && <p className={styles.requirement}
      data-known-young-blood-gate={contact.id}>
      {knownYoungBloodGateV1(save, knownContact.id)
        ?? 'Conditions préalables remplies ; l’accord exige encore une nouvelle chasse et trois décisions.'}
    </p>}
    {contact.stage === 'discovered' && <button type="button" disabled={!ready || stationId !== archive} data-companion-action={`accept-contact:${contact.id}`}
      onClick={() => act({ type: 'accept-contact', id: contact.id })}>Accepter la reconnaissance</button>}
    {contact.stage === 'accepted' && <><p className={styles.requirement}>{contact.encounterRun !== null ? 'Reconnaissance liée à la chasse en cours. Reprends-la depuis le suivi de campagne.' : `Nouvelle extraction réussie · ${definition.minimumScans} scan(s) · score ${definition.minimumScore} minimum.`}</p>
      <button type="button" disabled={!ready || stationId !== archive || contact.encounterRun !== null} onClick={() => act({ type: 'cancel-contact', id: contact.id })}>Retirer cet appel</button></>}
    {contact.stage === 'proven' && <>
      <p className={styles.receipt}>Rapport du {contact.proof?.completedAt.slice(0, 10)} · {contact.proof?.scans} scans · score {contact.proof?.score}</p>
      {definition.preparationContext && <p className={styles.requirement} data-companion-preparation-context={contact.id}>{definition.preparationContext}</p>}
      {step ? <div className={styles.preparation}><strong>{contact.step + 1} / {definition.steps.length} · {step.title}</strong><p>{step.description}</p>
        <button type="button" disabled={!canNavigate} onClick={() => navigate(stepRoom)}>Rejoindre {roomLabel(site, stepRoom)}</button>
        {step.choices.map(choice => <button type="button" key={choice.id} disabled={!ready || stationId !== stepRoom}
          data-companion-choice={`${contact.id}:${step.id}:${choice.id}`} onClick={() => act({ type: 'prepare-contact', id: contact.id, stepId: step.id, choiceId: choice.id })}>{choice.label}</button>)}
      </div> : <><p className={styles.requirement}>Préparatifs acceptés. Confirme l’alliance aux archives ; l’allié restera en réserve.</p>
        <button type="button" disabled={!ready || stationId !== archive} data-companion-action={`recruit:${contact.id}`} onClick={() => act({ type: 'recruit', id: contact.id })}><CompanionGlyph id="recruit" />Proposer l’accord à {ally.name}</button></>}
    </>}
  </article>;
}

function ResidentCard({ definition, member, state, controlled, site, stationId, ready, atDock,
  careOffer, canNavigate = ready, act, navigate, observe }: {
  definition: CompanionResidenceDefinition; member?: CompanionResident; state: CompanionResidenceState;
  controlled: CompanionResidenceControlled; site: 'personal' | 'clan'; stationId: string | null; ready: boolean; atDock: boolean;
  careOffer?: CompanionCareOfferV28 | null; canNavigate?: boolean;
  act: (action: CompanionResidenceCommand) => boolean; navigate: (room: ShipInterior25dRoomId | ClanShipRoomId) => void;
  observe: () => CompanionResidenceObservation | null;
}) {
  const [destination, setDestination] = useState(site === 'clan' ? 'clan' : `personal:${controlled.selectedShipId}`);
  const selectId = useId();
  const { save, ownedShipIds } = controlled;
  const personalTrial = apprenticeTrialRecordForV5(save, definition.id);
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
  const originalAppearance = cadet ? acolyteAppearanceV1(cadet.id) : rare ? rareHuntAppearanceV1(rare.id)
    : knownYoungBlood ? knownYoungBloodAppearanceV1(knownYoungBlood.id) : null;
  const wornAppearance = originalAppearance && customWardrobe
    ? acolyteBracerAppearanceV24(companionWardrobeAppearanceV21(originalAppearance, wardrobe), bracer)
    : originalAppearance;
  const reservedForTraining = companionReservedForTrainingV25(state, definition.id);
  const legacy=knownYoungBlood?historicalLegacyConnectionV1(save,knownYoungBlood.id):null;
  const historicalYoungBlood=historicalYoungBloodV1(definition.id);
  const historicalDeadline = historicalYoungBlood
    ? historicalCompanionDeadlinesV13(save).entries.find(entry => entry.id === definition.id) : null;
  const historicalLoyaltyClosedV13 = historicalDeadline?.state === 'deceased' ||
    historicalDeadline?.state === 'archived' || historicalDeadline?.state === 'pending-reconciliation';
  const farewell=historicalFarewellScriptV1(definition.id);
  const farewellRecord=state.historicalFarewellsV1?.find(record=>record.id===definition.id);
  const farewellStep=farewell?.steps[farewellRecord?.choiceIds.length??0];
  const farewellWindow=farewell?historicalFarewellWindowV1(save,farewell.id):null;
  const loyaltyContract = companionLoyaltyContractV1(definition.id);
  const loyalty = state.loyalty?.find(entry => entry.id === definition.id);
  const loyaltyChapter = loyalty ? loyaltyChapterForV1(loyalty) : null;
  const fieldIdentityV27=expeditionMember(definition.id);
  const departureV29 = fieldIdentityV27 ? companionDepartureOfferV29({ save,
    selectedShipId: controlled.selectedShipId, ownedShipIds, active: false }, fieldIdentityV27.id) : null;
  const approachKitV27=fieldIdentityV27
    ? companionCloseCombatKitV27(fieldIdentityV27.id,"follow") : null;
  const holdKitV27=fieldIdentityV27
    ? companionCloseCombatKitV27(fieldIdentityV27.id,"hold") : null;
  const mastery = isCompanionMasteryEligibleV22(definition.id)
    ? companionMasterySnapshotV22(definition.id, companionMasteryRecordForV22(state, definition.id))
    : null;
  const drillProgram = cadet ? cadetDrillProgramV23(cadet.id) : null;
  const training = cadet ? cadetTrainingRecordForV23(state, cadet.id) : null;
  const nextDrillProof = cadet ? cadetTrainingProofAvailableV23(
    companionMasteryRecordForV22(state,cadet.id)?.receipts ?? [],training) : null;
  const drillRoom = site === 'personal' ? 'training-arena' : 'entrainement';
  const trainingHost: CompanionHost = site === 'personal'
    ? { kind:'personal', shipId:controlled.selectedShipId }
    : { kind:'clan', shipId:'avp-predator-mothership' };
  const drillAvailability = cadet ? companionTrainingAvailabilityV24(save, trainingHost, cadet.id) : null;
  const activeSparringMentorId = training?.active?.arenaV24 && isCadetSparringMentorV25(training.active.mentorId)
    ? training.active.mentorId : null;
  const sparringAvailability = cadet && activeSparringMentorId
    ? cadetSparringAvailabilityV24(save, trainingHost, cadet.id, activeSparringMentorId) : null;
  const trainingStationAvailability = cadet ? cadetTrainingStationAvailabilityV25(save, trainingHost, cadet.id) : null;
  const drillStationReady = ready && stationId === drillRoom && !!drillAvailability?.allowed;
  const drillStartReady = drillStationReady && !!trainingStationAvailability?.allowed && !!nextDrillProof &&
    (training?.fatigue ?? 0) < CADET_DRILL_V23_FATIGUE_CAP &&
    (training?.completed.length ?? 0) < CADET_DRILL_V23_LIMIT;
  const sparringReady = drillStationReady && !!sparringAvailability?.allowed &&
    (!training?.active || training.active.site === site && training.active.shipId === trainingHost.shipId);
  const loyaltyRoom = site === 'personal' ? 'clan-archives' : 'archives';
  const canDebrief = ready && stationId === loyaltyRoom && member?.relation === 'active' && !member.deployment &&
    companionResidenceAvailability(controlled.save, member) === 'ready';
  const availability = member ? companionResidenceAvailability(save, member) : definition.source === 'triad'
    ? save.expeditionRoster?.members.find(entry => entry.id === definition.id)?.availability ?? 'missing' : 'ready';
  const deathV4 = save.expeditionRoster?.members.find(entry => entry.id === definition.id)?.deathV4;
  const atBracerArmory=ready && availability==='ready' && member?.relation==='active' &&
    !!member.installation && !member.deployment && !member.refit && !reservedForTraining &&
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
  const hasPost = !!(member?.assignment || historicClan || oldTriad?.assignedShipId);
  const statusGlyph = deployment && availability !== 'dead' ? 'on-mission' : availability === 'ready' ? (hasPost ? 'active' : 'reserve') : null;
  const ships = [...new Set(ownedShipIds)].filter(shipId => companionBerthCapacity({ kind: 'personal', shipId }, state) > 0);
  const target: CompanionHost = destination === 'clan' ? { kind: 'clan', shipId: 'avp-predator-mothership' } : { kind: 'personal', shipId: destination.slice(9) as ShipId };
  return <article className={styles.card} data-companion-member={definition.id} data-companion-availability={availability}>
    <header className={styles.cardHeading}><div><span className={styles.eyebrow}>{personalTrial?.status === 'blooded' ? 'Blooded · Chasseur du cercle' : definition.role}</span><h5>{definition.name}</h5></div><span className={styles.badge}>{statusGlyph && <CompanionGlyph id={statusGlyph} />}{deployment && availability !== 'dead' ? 'En mission' : availabilityLabel[availability]}</span></header>
    {deathV4 && <p className={styles.requirement} data-companion-memorial-v4={definition.id}>
      Décès confirmé après une exposition prolongée à la lave. Son identité, sa tenue et ses acquis demeurent dans ce dossier.
      Aucun soin ni rapatriement ne permet son retour ; son emplacement peut être libéré après clôture de la sortie.
    </p>}
    <dl className={styles.facts}><div><dt>Affectation</dt><dd>{assignment}</dd></div><div><dt>Quartier</dt><dd>{member?.installation ? definition.moduleLabel : 'Aucune installation personnelle'}</dd></div></dl>
    {reservedForTraining && <p className={styles.requirement} data-companion-training-reservation-v25={definition.id}>
      Ce chasseur participe à une séance au cercle. Termine ou annule la séance avant de modifier sa tenue ou son brassard.
    </p>}
    {departureV29 && <CompanionDepartureSectionV29 offer={departureV29} selectedShipId={controlled.selectedShipId}
      host={site === 'personal' ? { kind: 'personal', shipId: controlled.selectedShipId }
        : { kind: 'clan', shipId: 'avp-predator-mothership' }}
      canNavigate={canNavigate} navigate={navigate} />}
    {fieldIdentityV27 && approachKitV27 && holdKitV27 && <section
      className={styles.preparation} data-companion-kit-v27={fieldIdentityV27.id}>
      <strong>Équipement de mêlée</strong>
      <p>{EXPEDITION_MEMBER_HEALTH[fieldIdentityV27.id]} PV ·
        {' '}{EXPEDITION_MEMBER_ATTACK[fieldIdentityV27.id].damage} dégâts de base ·
        {' '}{EXPEDITION_MEMBER_ATTACK[fieldIdentityV27.id].cooldown} s entre les frappes, avant les bonus de maîtrise.</p>
      <p>Suivre / Couvrir : {companionCloseCombatLabelV27(approachKitV27)}
        {' '}(portée {approachKitV27.reach}).
        {' '}Tenir / Regrouper / Extraire : {companionCloseCombatLabelV27(holdKitV27)}
        {' '}(portée {holdKitV27.reach}).</p>
      <p>Le compagnon adapte sa garde à tes ordres avec les armes de son équipement.</p>
    </section>}
    {mastery && <section className={styles.preparation} data-companion-mastery-v22={definition.id}>
      <strong>Maîtrise personnelle · niveau {mastery.level} / {MASTERY_V22_LEVEL_CAP}</strong>
      <p>{mastery.xp} XP de terrain, {mastery.hunts} chasses terminées avec extraction vivante.
        {mastery.nextLevelXp === null ? ' Maîtrise maximale atteinte.' :
          ' Prochain niveau à ' + mastery.nextLevelXp + ' XP.'}</p>
      <p>Technique maîtrisée : +{mastery.damageBonus} dégât(s) sur les coups d’assistance,
        cadence ×{mastery.attackCooldownMultiplier.toFixed(2)}.
        Bonus issu uniquement de la campagne, distinct du serment et de la couleur d’armure.</p>
      <p>{mastery.unlockedMilestones.length
        ? 'Rites de terrain : ' + mastery.unlockedMilestones.join(' · ')
        : 'Première étape : revenir vivant d’une chasse en escouade.'}</p>
      {!member?.installation && <p>Un quartier actif et le déploiement réel restent nécessaires pour acquérir davantage de maîtrise.</p>}
    </section>}
    {customWardrobe && wardrobeBase && wardrobeLoadout && member && <CompanionWardrobePanelV21
      key={definition.id + ':' + state.revision}
      id={definition.id} name={definition.name} appearance={wardrobeBase}
      loadout={wardrobeLoadout} saved={wardrobe} forgedBracer={bracer}
      canCommit={ready && !!member.installation && member.relation === 'active' &&
        !member.deployment && !member.refit && !reservedForTraining && availability === 'ready' &&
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
      {historicalDeadline?.state === 'deceased'
        ? 'Sa mort est déjà consignée dans cette campagne ; son dossier conserve les actes accomplis.'
        : <>Son départ pour {historicalYoungBlood.sourceContinuity} en {historicalYoungBlood.fateYear}
          reste obligatoire ; aucun trophée historique n’est transféré au joueur.</>}
    </p>}
    {historicalDeadline && <p className={styles.requirement}
      data-historical-loyalty-deadline={historicalDeadline.id}>
      {historicalDeadline.state === 'deceased' ? 'Mort consignée : les preuves restent conservées, sans nouvel échange ni départ.' :
        historicalDeadline.state === 'archived' ? 'Archive de départ : les preuves restent conservées.' :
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
        Elles n’inventent ni survie alternative, ni objet, ni nouvelle animation certifiée 1:1.</p>
      <p data-historical-farewell-progress={farewell.id}>
        {farewellRecord?.choiceIds.length??0} / {farewell.steps.length} entretiens enregistrés.
        {historicalDeadline?.state === 'deceased'
          ? " Les entretiens antérieurs demeurent au dossier ; aucun nouvel échange n’est proposé."
          : farewellRecord?.choiceIds.length===farewell.steps.length
            ?" Adieux accomplis : le serment restera dans les archives après son départ."
            : " Le chasseur doit être présent, disponible et libre de mission."}
      </p>
      {farewellStep && historicalDeadline?.state !== 'deceased' && <>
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
      {!farewellStep && <p>{historicalDeadline?.state === 'deceased'
        ? 'Les conversations accomplies restent consultables dans sa mémoire.'
        : 'Ces conversations restent consultables après son départ, mais ne peuvent pas empêcher le film.'}</p>}
    </section>}
    {knownYoungBlood && <>
      <figure className={styles.preview} data-known-young-blood-rig={knownYoungBlood.id}>
        <HunterRigPreview appearance={wornAppearance ?? knownYoungBloodAppearanceV1(knownYoungBlood.id)}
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
        {" "}Entretiens d’adieux consignés : {legacy.farewellChoicesRecorded} / {legacy.farewellChoicesTotal}.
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
      <p>Les armes, le biomask et l’expérience du chasseur historique ne sont pas hérités automatiquement.
        Ce nouveau personnage conserve son identité et sa loyauté personnelles.</p>
    </section>}
    {rare && <>
      <figure className={styles.preview} data-companion-rare-rig={rare.id}>
        <HunterRigPreview appearance={wornAppearance ?? rareHuntAppearanceV1(rare.id)} {...rareHuntLoadoutV1(rare.id)}
          size={148} pose="idle" phase={0} speed={0} facing={1} label={rare.name} />
        <figcaption>{rare.discipline} · chasse compatible avec le roster existant, art spécifique 1:1 à produire</figcaption>
      </figure>
      <p className={styles.hint} data-companion-rare-policy={rare.id}>
        Recrue rare et unique de création originale ; {rare.sourceCharacter} conserve son identité et sa continuité.
        Statistiques : {rare.health} PV, {rare.attack.damage} dégâts, {rare.attack.cooldown} s entre attaques.
        Les conditions de rang, de chasses, de justice et de serment restent obligatoires.
      </p>
    </>}
    {personalTrial && <ApprenticeTrialPanelV5 save={save} id={definition.id} host={trainingHost} observe={observe}
      onAction={controlled.onApprenticeTrialActionV5} disabled={!ready}
      onOpenArchives={() => navigate(loyaltyRoom)} />}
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
      {loyalty && <p data-companion-loyalty-mastery-v26={definition.id}>
        Débriefs reconnus : {loyaltyMasteryReadoutV26(loyalty).confirmedChapters}/6.
        Maîtrise de loyauté : +{loyaltyMasteryReadoutV26(loyalty).damageCandidate} dégâts potentiels
        (ne se cumule pas avec les +0 à +4 de maîtrise de terrain).
        {loyaltyMasteryReadoutV26(loyalty).awaitingDebrief
          ? ' Une chasse achevée attend encore sa décision aux archives.'
          : ''}
        {loyalty.status==='independent'
          ? ' Allié indépendant : mémoire conservée, aucun bonus d’escouade.'
          : historicalLoyaltyClosedV13
            ? ' Archive historique : ce chasseur ne combat plus dans ta triade.'
            : ' Applicable uniquement si le compagnon, son accord, sa coque et son alcôve sont valides.'}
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
          Chasse de terrain : {MISSION_BY_ID[loyaltyChapter.missionId].title} · score minimum {loyaltyChapter.requiredScore} · {loyaltyChapter.requiredScans} scans de groupe.
          La présence réelle de {definition.name} dans les deux partenaires est obligatoire.
        </p>
        <p>{loyaltyChapter.fieldChallenge}</p>
        {loyalty.status === 'active' && <p>{historicalLoyaltyClosedV13
          ? 'Épisode interrompu par la chronologie : aucune nouvelle chasse de ce compagnon historique ne peut être engagée.'
          : 'Pars avec ce compagnon, termine la chasse indiquée et reviens pour le débrief. La simple réussite antérieure ne suffit pas.'}</p>}
        {loyalty.status === 'awaiting-debrief' && <>
          <p>Preuve enregistrée : {loyalty.receipts.at(-1)?.completedAt.slice(0,10)} · {loyalty.receipts.at(-1)?.score} points.
            {loyaltyChapter.objective}</p>
          {loyaltyChapter.chapter === 6 && <p>Votre décision conclut ces six retours. Le serment maintient son accord de chasse ; une route indépendante conserve toute son histoire, mais ferme ses départs dans ta triade.</p>}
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
    {cadet && drillProgram && <section className={styles.preparation}
      data-cadet-drill-v23={cadet.id} data-cadet-drill-active={training?.active ? 'yes' : 'no'}>
      <strong>Entraînement tactique · {drillProgram.title}</strong>
      <p>Une nouvelle extraction vivante avec ce cadet ouvre une séance au cercle.
        Choisis un instructeur recruté, installé et disponible à bord pour encadrer l’exercice mobile.</p>
      <p>Doctrine : {training?.completed.length ? (drillProgram.specialty === 'tracking' ? 'Pistage' : 'Arrière-garde') + ' · confirmée' :
        'non acquise'} · Séances : {training?.completed.length ?? 0}
        {' '}· Fatigue : {training?.fatigue ?? 0}/{CADET_DRILL_V23_FATIGUE_CAP}.
        La fatigue baisse uniquement après une nouvelle extraction réussie.</p>
      {training?.active?.arenaV24 && activeSparringMentorId ? <>
        <CadetSparringArenaV24 key={`${cadet.id}:${training.active.arenaV24.startedRevision}:${activeSparringMentorId}`}
          cadetId={cadet.id} sessionRevision={training.active.arenaV24.startedRevision}
          mentorId={activeSparringMentorId}
          appearance={wornAppearance ?? acolyteAppearanceV1(cadet.id)} enabled={sparringReady}
          onComplete={tape=>act({type:'finish-cadet-sparring',id:cadet.id,
            startedRevision:training.active!.arenaV24!.startedRevision,tape})}
          onCancel={()=>act({type:'cancel-cadet-drill',id:cadet.id})} />
        {!sparringReady && <p role="status">{!sparringAvailability?.allowed
          ? sparringAvailability?.reason : 'Reviens au cercle du vaisseau où la séance a commencé.'}</p>}
        {!sparringReady && <button type="button" disabled={!ready}
          data-cadet-drill-cancel={cadet.id}
          onClick={()=>act({type:'cancel-cadet-drill',id:cadet.id})}>Libérer la séance et sa preuve de chasse</button>}
      </> : training?.active ? <>
        <p>Exercice en cours : {training.active.proof.missionId} · tentative
          {' '}{training.active.proof.encounterRun} · étape
          {' '}{training.active.choiceIds.length+1}/{drillProgram.stages.length}.
          Il doit se terminer dans le même vaisseau.</p>
        {drillProgram.stages[training.active.choiceIds.length] &&
          <div className={styles.preparation}>
            <strong>{drillProgram.stages[training.active.choiceIds.length].title}</strong>
            <p>{drillProgram.stages[training.active.choiceIds.length].description}</p>
            {drillProgram.stages[training.active.choiceIds.length].choices.map(choice =>
              <button type="button" key={choice.id} disabled={!drillStationReady}
                data-cadet-drill-choice={cadet.id + ':' + choice.id}
                onClick={()=>act({type:'cadet-drill-choice',id:cadet.id,
                  stepId:drillProgram.stages[training.active!.choiceIds.length].id,
                  choiceId:choice.id})}>{choice.label}</button>)}
          </div>}
        <button type="button" disabled={!ready}
          data-cadet-drill-cancel={cadet.id}
          onClick={()=>act({type:'cancel-cadet-drill',id:cadet.id})}>Annuler l’exercice sans crédit</button>
      </> : <>
        <p>{nextDrillProof
          ? 'Nouvelle preuve disponible : '+nextDrillProof.missionId+' · tentative '+nextDrillProof.encounterRun
          : 'Aucune nouvelle preuve : repars en chasse avec ce cadet et extrais-le vivant.'}</p>
        {!trainingStationAvailability?.allowed && <p role="status">{trainingStationAvailability?.reason}</p>}
        {(training?.completed.length ?? 0) >= CADET_DRILL_V23_LIMIT &&
          <p>Le dossier a atteint sa limite de séances vérifiées.</p>}
        {CADET_SPARRING_MENTORS_V25.map(mentor => {
          const availability = cadetSparringAvailabilityV24(save, trainingHost, cadet.id, mentor.id);
          return <div key={mentor.id} className={styles.preparation}
            data-cadet-mentor-choice={`${cadet.id}:${mentor.id}`}>
            <strong>{mentor.name} · {mentor.role}</strong>
            <p>{mentor.summary}</p>
            <p data-cadet-mentor-availability={mentor.id}>{availability.reason}</p>
            <button type="button" disabled={!drillStartReady || !availability.allowed}
              data-cadet-sparring-begin={cadet.id} data-cadet-sparring-mentor={mentor.id}
              onClick={()=>act({type:'begin-cadet-sparring',id:cadet.id,mentorId:mentor.id})}>
              Exercice mobile avec {mentor.name}
            </button>
          </div>;
        })}
        <button type="button" disabled={!drillStartReady}
          data-cadet-drill-begin={cadet.id}
          onClick={()=>act({type:'begin-cadet-drill',id:cadet.id})}>Guider les trois situations tactiques</button>
      </>}
      {!drillStationReady && <button type="button" disabled={!ready}
        onClick={()=>navigate(drillRoom)}>Rejoindre le cercle d’entraînement</button>}
      {CADET_SPARRING_MENTORS_V25.map(mentor => {
        const completed = training?.completed.filter(receipt => receipt.mentorId === mentor.id).length ?? 0;
        return completed > 0 ? <p key={mentor.id} data-cadet-sparring-completed={cadet.id}
          data-cadet-sparring-completed-mentor={mentor.id}>
          Exercices mobiles validés avec {mentor.name} : {completed}.
        </p> : null;
      })}
    </section>}
    {cadet && <>
      <figure className={styles.preview} data-companion-acolyte-rig={cadet.id}>
        <HunterRigPreview appearance={wornAppearance ?? acolyteAppearanceV1(cadet.id)} {...acolyteLoadoutV1(cadet.id)}
          size={148} pose="idle" phase={0} speed={0} facing={1} label={cadet.name} />
        <figcaption>{cadet.discipline} · rig jeune Yautja natif · équipement d’apprentissage</figcaption>
      </figure>
      <p className={styles.hint} data-acolyte-loyalty-design={cadet.loyaltyArcId}>Trois épreuves d’accueil puis accord et alcôve payée avant toute chasse en trio. Six contrats personnels utilisant les missions existantes et l’XP de coopération vérifié sont disponibles ; six nouveaux niveaux narratifs et les talents avancés restent à produire.</p>
    </>}
    {art && member?.relation === 'active' && <figure className={styles.preview}><img src={art.src} alt={definition.moduleLabel} loading="lazy" decoding="async" width={art.sourceWidth} height={art.sourceHeight} /><figcaption>{definition.moduleLabel} · installation confirmée</figcaption></figure>}
    {!definition.fieldReady && <p className={styles.hint}>Accueil à bord et présence au réseau. Ce compagnon ne peut pas être ajouté à une équipe de chasse.</p>}
    {careOffer && <CompanionCareSectionV28 offer={careOffer} clanMarks={save.profile.clanMarks}
      host={site === 'personal' ? { kind: 'personal', shipId: controlled.selectedShipId }
        : { kind: 'clan', shipId: 'avp-predator-mothership' }}
      canNavigate={canNavigate} act={act} navigate={navigate} />}
    {availability === 'recovering' && isResidentHoundIdV147(definition.id) &&
      <p className={styles.requirement} data-companion-kennel-care-v28={definition.id}>
        Fais soigner {definition.name} au {HOUND_KENNEL_NAME_V147}. Rejoins le chenil depuis la cité.
      </p>}
    {refit ? <div className={styles.refit}>
      <strong>{refit.stage === 'funded' ? 'Fournitures réservées' : 'Réaménagement programmé'}</strong><p>{companionHostLabel(refit.host)} · {refit.stage === 'funded' ? refit.reservedMarks : definition.installationCost} marques{refit.stage === 'funded' ? ' en réserve' : ' à réserver'}</p>
      <p>L’affectation précédente reste active jusqu’à la confirmation des travaux.</p>
      <div className={styles.actions}><button type="button" disabled={!ready || !atDock || !!deployment || availability === 'missing' || availability === 'suspended' || availability === 'dead'}
        data-companion-action={`${refit.stage === 'funded' ? 'complete-refit' : 'fund-refit'}:${definition.id}`}
        onClick={() => act({ type: refit.stage === 'funded' ? 'complete-refit' : 'fund-refit', id: definition.id })}>{refit.stage === 'funded' ? 'Confirmer les travaux' : 'Réserver les fournitures'}</button>
        <button type="button" disabled={!ready} data-companion-action={`cancel-refit:${definition.id}`} onClick={() => act({ type: 'cancel-refit', id: definition.id })}>Annuler{refit.reservedMarks ? ' et rembourser' : ''}</button></div>
    </div> : <>
      <label className={styles.destination} htmlFor={selectId}><span><CompanionGlyph id="assign" />Préparer une affectation</span><select id={selectId} value={destination} disabled={!ready || !!deployment || availability === 'suspended' || availability === 'missing' || availability === 'dead'} onChange={event => setDestination(event.target.value)}>
        {ships.map(shipId => <option key={shipId} value={`personal:${shipId}`}>{shipForId(shipId).name} · personnel</option>)}
        <option value="clan" disabled={!save.clanShipOperations?.mandateAccepted}>Clan Ship · vaisseau du clan</option>
      </select></label>
      <button type="button" disabled={!ready || !!deployment || availability === 'suspended' || availability === 'missing' || availability === 'dead'} data-companion-action={`plan-refit:${definition.id}`}
        onClick={() => act({ type: 'plan-refit', id: definition.id, host: target })}>Programmer le quartier · {definition.installationCost} marques</button>
      <div className={styles.actions}>
        {(member?.assignment || historicClan || oldTriad?.assignedShipId) && <button type="button" disabled={!ready || !atDock || !!deployment} onClick={() => act({ type: 'reserve', id: definition.id })}><CompanionGlyph id="reserve" />{availability === 'dead' ? 'Libérer le quartier · conserver le dossier' : 'Placer en réserve'}</button>}
        {availability !== 'dead' && (member?.assignment || historicClan || member?.relation === 'suspended') && <button type="button" disabled={!ready || !atDock || !!deployment}
          onClick={() => act({ type: member?.relation === 'suspended' ? 'resume' : 'suspend', id: definition.id })}>{member?.relation === 'suspended' ? 'Reprendre l’accord' : 'Suspendre l’affectation'}</button>}
      </div>
    </>}
  </article>;
}

function CompanionDepartureSectionV29({ offer, selectedShipId, host, canNavigate, navigate }: {
  offer: CompanionDepartureOfferV29; selectedShipId: ShipId; host: CompanionHost; canNavigate: boolean;
  navigate: (room: ShipInterior25dRoomId | ClanShipRoomId) => void;
}) {
  // Medical offers retain their own price, physical confirmation and route.
  const action = offer.nextAction?.kind !== 'care' ? offer.nextAction : null;
  const location = action?.location;
  const sameHost = location?.site === host.kind && location.host.shipId === host.shipId;
  return <section className={styles.preparation} data-companion-departure-v29={offer.id}
    data-companion-departure-status={offer.status}>
    <strong>{offer.ready ? 'Prêt pour la triade' : 'Préparation avant la chasse'}</strong>
    <p>Coque de départ : {shipForId(selectedShipId).name}.</p>
    <p>{offer.reason}</p>
    {action && location && <>
      <p>Étape suivante : {action.label}. Poste : {roomLabel(location.site, location.roomId)} · {companionHostLabel(location.host)}.</p>
      {sameHost && <button type="button" disabled={!canNavigate}
        data-companion-departure-navigate-v29={offer.id}
        onClick={() => { if (canNavigate) navigate(location.roomId); }}>
        Rejoindre {roomLabel(location.site, location.roomId)}
      </button>}
    </>}
  </section>;
}

function CompanionCareSectionV28({ offer, clanMarks, host, canNavigate, act, navigate }: {
  offer: CompanionCareOfferV28; clanMarks: number; host: CompanionHost; canNavigate: boolean;
  act: (action: CompanionResidenceCommand) => void;
  navigate: (room: ShipInterior25dRoomId | ClanShipRoomId) => void;
}) {
  const missing = offer.expectedAvailability === 'missing';
  const location = offer.location;
  const sameHost = location?.site === host.kind && location.host.shipId === host.shipId;
  return <section className={styles.preparation} data-companion-care-v28={offer.id}
    data-companion-care-stage={offer.expectedAvailability}>
    <strong>{missing ? 'Rapatriement du clan' : 'Soins du clan'}</strong>
    <p>{offer.cost} marques · {clanMarks} marques disponibles.</p>
    {location && <p>Poste requis : {roomLabel(location.site, location.roomId)} · {companionHostLabel(location.host)}.</p>}
    {missing && <p>Après le rapatriement, des soins de {EXPEDITION_CARE_COST.recovering} marques
      seront encore nécessaires à la baie médicale.</p>}
    {!offer.allowed && <p className={styles.requirement} data-companion-care-reason-v28>{offer.reason}</p>}
    <div className={styles.actions}>
      <button type="button" disabled={!offer.allowed} data-companion-action={`care-expedition:${offer.id}`}
        onClick={() => { if (offer.allowed) act({ type: 'care-expedition', id: offer.id,
          expectedAvailability: offer.expectedAvailability }); }}>
        {missing ? 'Confirmer le rapatriement' : 'Faire soigner'} · {offer.cost} marques
      </button>
      {!offer.allowed && location && sameHost && <button type="button" disabled={!canNavigate}
        data-companion-care-navigate-v28={offer.id}
        onClick={() => { if (canNavigate) navigate(location.roomId); }}>
        Rejoindre {roomLabel(location.site, location.roomId)}
      </button>}
    </div>
  </section>;
}


