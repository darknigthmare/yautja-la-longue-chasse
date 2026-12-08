"use client";

import {useEffect, useId, useRef, useState} from 'react';
import ClanShipInterior from './ClanShipInterior';
import {ARMOR_BY_ID, MISSION_BY_ID, WEAPON_BY_ID} from './data';
import {shipForId} from './shipCatalogue';
import type {MissionId, SaveGame} from './types';
import type {ClanShipRoomId} from './systems/clanShipDocking';
import {CLAN_SHIP_INTERIOR_ROOMS, CLAN_SHIP_INTERIOR_ROOM_ORDER, clanShipInteriorRoomRoute} from './systems/clanShipInterior';
import {clanShipContract} from './systems/clanShipOperations';
import {tribunalAccessV147} from './systems/honorTribunalV147';
import {RESCUE_CUTTER_R1EB, type RescueSortieReadoutR1EB} from './systems/spaceRescueSortieR1EB';
import {RESCUE_TRANSPORT_PRICE_R1EG, RESCUE_TRANSPORT_VISIT_ORDERS_R1EG,
  rescueTransportCanConfirmR1EG, nextRescueTransportStepR1EG} from './systems/spaceRescueTransportR1EG';
import {spaceSystemNameV159, type SpaceRoutesActionV159} from './systems/spaceRoutesV159';
import styles from './SpaceRescueTransportPanelR1EG.module.css';

const PHASE_LABELS: Record<string, string> = {
  'to-clan':'Passage vers le Clan Ship',
  'clan-docked':'Cotre arrivé au Clan Ship',
  'clan-visit':'Accueil au Clan Ship',
  'to-source':'Retour vers ta coque',
  'source-docked':'Sas de ta coque rejoint',
  'returning-empty':'Dernier retour du cotre au clan',
  closed:'Passage et retour terminés',
};

/** The saved sortie owns transport and room transitions. ClanShipInterior
 * owns only its existing local walking controller; no docking DTO is forged. */
export default function SpaceRescueTransportPanelR1EG({readout, save, clanMarks, disabled, send}: {
  readout: RescueSortieReadoutR1EB;
  save?: SaveGame;
  clanMarks?: number;
  disabled: boolean;
  send: (action: SpaceRoutesActionV159) => boolean;
}) {
  const titleId = useId();
  const stationTitleId = useId();
  const interiorRef = useRef<HTMLDivElement>(null);
  const stationRef = useRef<HTMLElement>(null);
  const [targetRoomId, setTargetRoomId] = useState<ClanShipRoomId | null>(null);
  const [stationOpen, setStationOpen] = useState<ClanShipRoomId | null>(null);
  const [notice, setNotice] = useState('');
  const transport = readout.transport;
  const canConfirm = rescueTransportCanConfirmR1EG(readout);
  const roomId = transport?.roomId ?? 'hangar';
  const visiting = transport?.phase === 'clan-visit';
  const campaign = save?.createdAt === readout.intervention?.ownerCreatedAt ? save : undefined;
  const clanAccess = !save || tribunalAccessV147(save.tribunalV147).clanShip;
  const returnOnly = !!transport && (transport.visitSteps >= RESCUE_TRANSPORT_VISIT_ORDERS_R1EG || !clanAccess);
  const next = transport ? nextRescueTransportStepR1EG(readout) : null;
  const sourceTrip = campaign?.spaceRoutesV159?.trip;
  const sourceHull = campaign?.spaceRoutesV159?.hullConditionsR1C?.find(hull =>
    hull.hullInstanceId === readout.intervention?.hullInstanceId);
  const playerLocation = readout.intervention?.player.kind;

  useEffect(() => {
    if (!visiting || disabled) return;
    const frame = requestAnimationFrame(() => {
      if (stationOpen) stationRef.current?.focus({preventScroll:true});
      else interiorRef.current?.querySelector<HTMLElement>('[data-interior-world]')?.focus({preventScroll:true});
    });
    return () => cancelAnimationFrame(frame);
  }, [visiting, disabled, stationOpen, roomId]);

  if (!transport && !canConfirm) return null;
  const act = (command: 'transport-confirm' | 'transport-step' | 'transport-disembark-clan' |
    'transport-reboard' | 'transport-disembark-source'): boolean => {
    if (disabled) return false;
    const accepted = send({kind:'rescue-sortie', command});
    if (accepted) setNotice('');
    else setNotice('Cette étape n’a pas été confirmée. Ta dernière position enregistrée reste conservée ; vérifie le message de la mission avant de réessayer.');
    return accepted;
  };
  const moveRoom = (destination: ClanShipRoomId): boolean => {
    if (disabled || !visiting || !campaign || stationOpen) return false;
    if (returnOnly && clanShipInteriorRoomRoute(roomId, 'hangar')[1] !== destination) {
      setNotice('Rejoins le cotre par le chemin du hangar pour poursuivre ton retour.');
      return false;
    }
    return send({kind:'rescue-sortie', command:'transport-room', roomId:destination});
  };
  const openStation = () => {
    if (disabled || !visiting) return;
    if (!clanAccess && roomId !== 'hangar') {
      setNotice('Les services du clan sont fermés. Ton passage de retour par le cotre reste disponible.');
      setTargetRoomId('hangar');
      return;
    }
    setTargetRoomId(null);
    setStationOpen(roomId);
  };
  const boardForReturn = () => {
    if (roomId === 'hangar' && stationOpen === 'hangar' && act('transport-reboard')) setStationOpen(null);
  };

  return <section className={styles.panel} aria-labelledby={titleId} data-rescue-transport-r1eg
    data-transport-phase={transport?.phase ?? 'unconfirmed'} data-transport-player-location={playerLocation}>
    <p className={styles.eyebrow}>COTRE / PASSAGE DU CHASSEUR</p>
    <h4 id={titleId}>{transport ? PHASE_LABELS[transport.phase] : 'Rejoindre le Clan Ship et revenir à ta coque'}</h4>
    <div className={styles.locations}>
      <div><span>Toi</span><strong>{playerLocation === 'clan' ? `Au Clan Ship · ${CLAN_SHIP_INTERIOR_ROOMS[roomId].label}`
        : playerLocation === 'cutter' ? 'À bord du cotre de secours' : 'Dans ta coque personnelle'}</strong></div>
      <div><span>Ta coque personnelle</span><strong>{sourceTrip ? shipForId(sourceTrip.manifest.shipId).name : 'Coque du signal de détresse'}</strong>
        <p>{sourceTrip ? `Sur la route ${spaceSystemNameV159(sourceTrip.fromSystemId)} → ${spaceSystemNameV159(sourceTrip.toSystemId)}`
          : 'Conservée à la position du signal de détresse'}{sourceHull ? ` · intégrité ${sourceHull.integrityPercent} %` : ''}.</p></div>
    </div>

    {!transport ? <>
      <p>Le chasseur et Suture Noire sont à bord. Prépare le passage jusqu’au clan et un retour
        vers ta coque : <strong>{RESCUE_TRANSPORT_PRICE_R1EG} marques supplémentaires</strong>.
        La recharge du cotre au clan est comprise et les trois spécialistes restent affectés
        jusqu’à la fin du retour.</p>
      <p>Ta coque reste sur sa route. Tu reviendras par le même cotre, même si ton solde de marques est ensuite nul.</p>
      <p>Solde disponible : <strong>{clanMarks ?? 'indisponible'}</strong>.</p>
      {!campaign && <p role="status">Reprends la campagne confirmée pour préparer ce passage et accéder à son accueil au clan.</p>}
      {!clanAccess && <p className={styles.notice} role="status">L’accès au Clan Ship est fermé par le tribunal.
        Le repli vers ta coque reste disponible ; ce passage ne peut pas être réservé.</p>}
      <button type="button" className={styles.primary} data-rescue-transport-confirm
        disabled={disabled || !campaign || !clanAccess || clanMarks === undefined || clanMarks < RESCUE_TRANSPORT_PRICE_R1EG}
        onClick={() => act('transport-confirm')}>Préparer mon passage et mon retour — {RESCUE_TRANSPORT_PRICE_R1EG} marques</button>
    </> : <>
      <dl className={styles.metrics}>
        <div><dt>Préparation du passage</dt><dd>{transport.feeMarks} marques payées</dd></div>
        <div><dt>Équipage</dt><dd>{transport.phase === 'closed' ? 'Revenu au clan, mission terminée' : 'Réservé au passage et au retour'}</dd></div>
        <div><dt>Carburant du retour</dt><dd>{transport.returnFuelLoaded ? 'Recharge au clan enregistrée' : 'Recharge au clan comprise dans la préparation'}</dd></div>
      </dl>
      {transport.phase === 'clan-docked' && <div className={styles.arrival}>
        <p>Le cotre a rejoint le hangar. Tu es encore à son bord ; descends pour accéder à l’accueil du clan.</p>
        <button type="button" className={styles.primary} disabled={disabled} data-rescue-disembark-clan
          onClick={() => act('transport-disembark-clan')}>Débarquer au Clan Ship</button>
      </div>}
      {visiting && <section className={styles.visit} data-rescue-passenger-clan data-rescue-clan-room={roomId}
        aria-label="Accueil du chasseur arrivé par le cotre">
        <p>Parcours les salles du clan et consulte les dossiers aux postes. Le cotre t’attend au hangar pour te ramener à ta coque.</p>
        {returnOnly && <p className={styles.notice} role="status">Rejoins maintenant le cotre.
          L’itinéraire vers le hangar reste disponible.</p>}
        {campaign ? <>
          <nav className={styles.rooms} aria-label="Itinéraires à pied dans le Clan Ship">
            {CLAN_SHIP_INTERIOR_ROOM_ORDER.map(id => <button key={id} type="button"
              className={styles.roomButton} disabled={disabled || !!stationOpen || returnOnly && id !== 'hangar'}
              aria-current={roomId === id ? 'location' : undefined}
              aria-pressed={targetRoomId === id} data-rescue-clan-room-target={id}
              onClick={() => setTargetRoomId(id)}>{CLAN_SHIP_INTERIOR_ROOMS[id].label}
              {roomId === id && <span>Tu es ici</span>}</button>)}
          </nav>
          <div className={styles.interior} ref={interiorRef}>
            <ClanShipInterior roomId={roomId} save={campaign} suspended={disabled || !!stationOpen}
              onRoomChange={moveRoom} onService={openStation} onReturnToPersonal={openStation}
              targetRoomId={targetRoomId} onNavigateTarget={setTargetRoomId}
              onTargetReached={() => setTargetRoomId(null)} onTargetCancelled={() => setTargetRoomId(null)}
              passengerTransport={{vesselName:RESCUE_CUTTER_R1EB.name,
                serviceLabel:roomId === 'hangar' ? 'Rejoindre le cotre de retour' : 'Consulter le dossier du poste'}} />
          </div>
          {stationOpen === roomId && <section ref={stationRef} tabIndex={-1} className={styles.station}
            aria-labelledby={stationTitleId} data-rescue-clan-consultation={roomId}>
            <h5 id={stationTitleId}>{roomId === 'hangar' ? 'Ton retour vers la coque' : CLAN_SHIP_INTERIOR_ROOMS[roomId].label}</h5>
            <PassengerStation roomId={roomId} save={campaign} />
            <div className={styles.actions}>
              {roomId === 'hangar' && <button type="button" className={styles.primary} disabled={disabled}
                data-rescue-reboard onClick={boardForReturn}>Embarquer pour retrouver ma coque</button>}
              <button type="button" disabled={disabled} onClick={() => setStationOpen(null)}>Retour à la salle</button>
            </div>
          </section>}
          <p className={styles.note}>Ta salle est conservée. À la reprise, tu retrouves son entrée sûre.</p>
        </> : <p role="status">La campagne doit être disponible pour reprendre la visite du clan.
          Rouvre cette mission depuis ta sauvegarde confirmée.</p>}
      </section>}
      {transport.phase === 'source-docked' && <div className={styles.arrival}>
        <p>Le cotre a rejoint le sas de ta coque. Regagne-la avant de laisser repartir les secouristes.</p>
        <button type="button" className={styles.primary} disabled={disabled} data-rescue-disembark-source
          onClick={() => act('transport-disembark-source')}>Regagner ma coque par le sas</button>
      </div>}
      {next && !visiting && transport.phase !== 'clan-docked' && transport.phase !== 'source-docked' &&
        <div className={styles.actions}>
          <button type="button" className={styles.primary} disabled={disabled} data-rescue-transport-step
            onClick={() => act('transport-step')}>{next.label}</button>
        </div>}
      {transport.phase === 'closed' && <p role="status">Tu as regagné ta coque et le cotre est revenu au clan.
        La préparation a couvert ce passage et ce retour. Ta route personnelle et ses avaries restent conservées.</p>}
    </>}
    {notice && <p className={styles.notice} role="status">{notice}</p>}
    <p className={styles.note}>Ce passage transporte le chasseur de cette campagne. Aucun soin, transfert de cargaison ou remorquage n’est effectué.</p>
  </section>;
}

function PassengerStation({roomId, save}: {roomId:ClanShipRoomId; save:SaveGame}) {
  if (roomId === 'hangar') return <>
    <p>Le cotre et les trois spécialistes restent réservés pour ton retour. Rejoins ta coque par ce transport ; elle n’est pas amarrée ici.</p>
    <p>Aucun nouveau paiement ne sera demandé pour le trajet déjà préparé.</p>
  </>;
  if (roomId === 'conseil') {
    const operations = save.clanShipOperations;
    const contract = operations?.activeContract ? clanShipContract(operations.activeContract.contractId) : null;
    return <><p>{operations?.mandateAccepted ? 'Ton mandat du conseil est enregistré.' : 'Aucun mandat du conseil n’est encore enregistré.'}</p>
      <dl className={styles.metrics}><div><dt>Dossiers accomplis</dt><dd>{operations?.completedContracts.length ?? 0}</dd></div>
        <div><dt>Contrat en cours</dt><dd>{contract?.name ?? 'Aucun'}</dd></div></dl>
      <p>Veille des Astres, Suture Noire et Garde du Seuil restent affectés au cotre pendant ce passage.</p></>;
  }
  if (roomId === 'armurerie') return <>
    <p>Voici l’équipement déjà enregistré dans ta campagne.</p>
    <dl className={styles.metrics}>
      <div><dt>Armure équipée</dt><dd>{ARMOR_BY_ID[save.loadout.armorId]?.name ?? 'Armure enregistrée'}</dd></div>
      <div><dt>Armes équipées</dt><dd>{save.loadout.weaponIds.map(id => WEAPON_BY_ID[id]?.name ?? id).join(' · ')}</dd></div>
      <div><dt>Armes possédées</dt><dd>{save.inventory.unlockedWeaponIds.length}</dd></div>
    </dl>
    <p>Le registre est consultable ici. Les pièces et les quartiers de ta coque restent sur sa route.</p>
  </>;
  if (roomId === 'trophees') return <>
    <p>{save.trophies.length} trophée{save.trophies.length === 1 ? '' : 's'} figure{save.trophies.length === 1 ? '' : 'nt'} dans ton registre de chasse.</p>
    {save.trophies.length > 0 && <ul>{save.trophies.slice(-3).map(trophy => <li key={trophy.id}>{trophy.targetName}</li>)}</ul>}
    <p>Cette consultation n’ajoute ni trophée ni prise au manifeste du cotre.</p>
  </>;
  if (roomId === 'soins') return <>
    <p>Aucun acte de soin n’a été effectué pendant ce passage. Suture Noire reste affectée à ton retour par le cotre.</p>
    <dl className={styles.metrics}>
      <div><dt>Compagnons inscrits en récupération</dt><dd>{save.expeditionRoster?.members.filter(member => member.availability === 'recovering').length ?? 0}</dd></div>
      <div><dt>Compagnons signalés manquants</dt><dd>{save.expeditionRoster?.members.filter(member => member.availability === 'missing').length ?? 0}</dd></div>
    </dl>
    <p>Ces mentions relisent leurs dossiers ; ces compagnons n’ont pas été ramenés par ce transport.</p>
  </>;
  if (roomId === 'archives') return <>
    <dl className={styles.metrics}><div><dt>Dossiers du codex connus</dt><dd>{save.codex.unlockedEntryIds.length}</dd></div>
      <div><dt>Accords de recrutement du clan</dt><dd>{save.clanShipOperations?.recruitedNpcIds.length ?? 0}</dd></div></dl>
    <p>Les archives conservent tes découvertes et les accords déjà obtenus. Le passage au clan n’accorde aucune nouvelle découverte.</p>
  </>;
  const completed = Object.entries(save.missionProgress).filter(([, progress]) => progress.status === 'completed');
  return <>
    <p>{completed.length} chasse{completed.length === 1 ? '' : 's'} accomplie{completed.length === 1 ? '' : 's'} dans ton dossier.</p>
    {completed.length > 0 && <ul>{completed.slice(-3).map(([id, progress]) => <li key={id}>
      {MISSION_BY_ID[id as MissionId].title} · meilleur score {progress.bestScore}
    </li>)}</ul>}
    <p>Relis ces résultats avant ton prochain départ. Ton passage actuel se poursuit par le cotre au hangar.</p>
  </>;
}
