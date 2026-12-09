"use client";

import { LastLooksPanel } from "./LastLooksPanel";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import type { SaveGame } from "./types";
import { shipForId, shipProfileAssetPath, type ShipId } from "./shipCatalogue";
import type { ClanShipDockingState, ClanShipDockingAction, ClanShipRoomId } from "./systems/clanShipDocking";
import { CLAN_SHIP_INTERIOR_ROOM_ORDER, CLAN_SHIP_INTERIOR_ROOMS, clanShipInteriorRoomRoute } from "./systems/clanShipInterior";
import { useMenuGamepad } from "./useMenuGamepad";
import { tribunalAccessV147, tribunalClanShipDepartureV147 } from "./systems/honorTribunalV147";
import ClanShipInterior from "./ClanShipInterior";
import OwnershipRegistryPanelV1 from "./OwnershipRegistryPanelV1";
import AcquisitionProgressionPanelV1 from "./AcquisitionProgressionPanelV1";
import GalacticChronologyPanelV1 from "./GalacticChronologyPanelV1";
import ClanShipOperationsPanel from "./ClanShipOperationsPanel";
import ShipHullMaintenancePanelR1D from "./ShipHullMaintenancePanelR1D";
import { SpaceRescueRecoveryPreparationR1EH, type RescueRecoveryControlledR1EH } from "./SpaceRescueRecoverySceneR1EH";
import type { SpaceHullDockActionR1D } from "./systems/spaceHullDockServiceR1D";
import type { CompanionResidenceControlled } from "./CompanionResidencePanel";
import type { ClanShipIncidentControlled } from "./ClanShipIncidentPanel";
import type { ClanShipReturnEscortControlled } from "./ClanShipReturnEscortScene";
import type { HuntSupportFacilityControlledV2 } from "./HuntSupportFacilityPanelV2";
import { CLAN_SHIP_ONBOARDING_STEPS, CLAN_SHIP_RECRUITS, clanShipCollectiveStation, clanShipContract, createClanShipOperations, getClanShipActiveStep, inspectClanShipOperations, type ClanShipNpcId, type ClanShipOperationsAction } from "./systems/clanShipOperations";
import { ClanShipOperationsAudio } from "./systems/clanShipOperationsAudio";
import { clanResidenceCrewPostRooms } from "./systems/companionResidence";
import type { ClanHullProjectCommandV171, ClanHullProjectResponseV171 } from "./systems/clanHullProjectV171";
import type { SceneAudioPort } from "./systems/sceneAudio";
import styles from "./ClanShipHub.module.css";

export type ClanShipService = "armory" | "trophies" | "medbay" | "training" | "codex" | "clan-war";

export interface ClanShipHubProps {
  state: ClanShipDockingState;
  save: SaveGame;
  selectedShipId: ShipId;
  suspended: boolean;
  temporarySession?: boolean;
  onAction: (action: ClanShipDockingAction) => boolean;
  onOperations?: (action: ClanShipOperationsAction) => boolean;
  onHullProject?: (command: ClanHullProjectCommandV171, contact: ClanShipNpcId | null) => ClanHullProjectResponseV171;
  onService: (service: ClanShipService) => void;
  onExit: () => void;
  onOpenSettings: () => void;
  companions?: CompanionResidenceControlled;
  incidents?: ClanShipIncidentControlled;
  createSceneAudio?: () => SceneAudioPort | null;
  returnEscort?: ClanShipReturnEscortControlled;
  supportFacilities?: HuntSupportFacilityControlledV2;
  elderWorkshop?: ReactNode;
  /** SYS-02: paid refit from actual hangar, acknowledged by the SaveGame owner. */
  onHullRepairR1D?: (action: SpaceHullDockActionR1D) => { accepted:boolean; message:string };
  rescueRecovery?: RescueRecoveryControlledR1EH;
}

type Room = { id: ClanShipRoomId; name: string; detail: string; action: string; service?: ClanShipService; number: string };
const ROOM_DETAILS: Readonly<Record<ClanShipRoomId, Omit<Room, "id" | "number">>> = {
  hangar: { name: "Hangar", detail: "Ton vaisseau personnel reste amarré ici. Rejoins son pont avant de reprendre le vol.", action: "Rejoindre mon vaisseau" },
  armurerie: { name: "Armurerie", detail: "Prépare ton équipement et consulte les armes disponibles pour ta prochaine chasse.", action: "Ouvrir l’armurerie", service: "armory" },
  entrainement: { name: "Entraînement", detail: "Rejoins l’espace d’entraînement pour préparer tes prochains combats.", action: "Commencer l’entraînement", service: "training" },
  conseil: { name: "Conseil du clan", detail: "La table holo rassemble les contrats, les engagements spatiaux, l’équipage et la guerre des clans.", action: "Ouvrir la table holo du clan", service: "clan-war" },
  archives: { name: "Archives", detail: "Consulte le codex et les connaissances réunies au fil de tes chasses.", action: "Ouvrir le codex", service: "codex" },
  trophees: { name: "Salle des trophées", detail: "Retrouve les trophées et les traces de tes chasses.", action: "Voir mes trophées", service: "trophies" },
  soins: { name: "Baie médicale", detail: "Consulte ton état et les soins disponibles avant de repartir.", action: "Accéder aux soins", service: "medbay" },
  voliere: { name: "Volière", detail: "Les éclaireurs ailés disposent de perchoirs et d’un poste de soins. Cet espace est un aménagement original du clan.", action: "Consulter le registre de la volière" },
  reconnaissance: { name: "Baie de reconnaissance", detail: "Prépare les drones, leurs batteries et leur réserve jetable dans cet atelier original du clan.", action: "Consulter l’atelier de reconnaissance" },
};
const ROOMS: readonly Room[] = CLAN_SHIP_INTERIOR_ROOM_ORDER.map((id, index) => ({
  ...ROOM_DETAILS[id], id, number: String(index + 1).padStart(2, "0"),
}));
const STATUS = {
  "free-flight": { label: "En vol libre", title: "Rejoins le vaisseau du clan", detail: "Approche le vaisseau-mère AVP pour rejoindre son hangar et accéder aux salles du clan.", action: "Approcher le Clan Ship", type: "approach" },
  approach: { label: "En approche", title: "Le hangar est à portée", detail: "Ton vaisseau personnel est en approche du Clan Ship. Confirme l’amarrage pour établir la liaison.", action: "Amarrer le vaisseau", type: "dock" },
  docked: { label: "Vaisseau amarré", title: "La liaison est établie", detail: "Ton vaisseau personnel est amarré au vaisseau-mère. Entre dans le Clan Ship ou reprends le vol.", action: "Entrer dans le Clan Ship", type: "board" },
  aboard: { label: "À bord du Clan Ship", title: "Bienvenue à bord", detail: "Parcours les salles du vaisseau-mère pour accéder aux installations du clan.", action: "Rejoindre mon vaisseau", type: "return-to-personal" },
} as const;
const STEPS = ["Approche", "Amarrage", "À bord"];

export default function ClanShipHub({ state, save, selectedShipId, suspended, temporarySession = false, onAction, onOperations, onHullProject, onService, onExit, onOpenSettings, companions, incidents, returnEscort, supportFacilities, elderWorkshop, createSceneAudio, onHullRepairR1D, rescueRecovery }: ClanShipHubProps) {
  const rootRef = useRef<HTMLElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const [failure, setFailure] = useState<{ signature: string; message: string } | null>(null);
  const [targetRoomId, setTargetRoomId] = useState<ClanShipRoomId | null>(null);
  const [operationsOpen, setOperationsOpen] = useState(false);
  const [crewFocus, setCrewFocus] = useState<ClanShipNpcId | null>(null);
  const [recoveryApproach, setRecoveryApproach] = useState(0);
  const operationsAudioRef = useRef<ClanShipOperationsAudio | null>(null);
  const operationsInspection = inspectClanShipOperations(save.clanShipOperations, save.createdAt);
  const operations = operationsInspection.state ?? (operationsInspection.status === 'absent' ? createClanShipOperations(save.createdAt) : null);
  const operationStep = operations ? CLAN_SHIP_ONBOARDING_STEPS[operations.onboardingStep] ?? getClanShipActiveStep(operations) : null;
  const activeContract = operations?.activeContract ? clanShipContract(operations.activeContract.contractId) : null;
  const collective = operations?.activeContract?.collective;
  const pendingMember = collective && !operations?.spaceEncounter
    ? CLAN_SHIP_RECRUITS.find(member => !collective.checkedNpcIds.includes(member.id)) : null;
  const collectiveRoom = collective && (!collective.role ? 'conseil' : operations?.spaceEncounter
    ? clanShipCollectiveStation(collective.role)
    : pendingMember ? clanResidenceCrewPostRooms(save)[pendingMember.id] ?? 'conseil' : 'hangar');
  const bannerRoom = operationStep?.roomId ?? collectiveRoom;
  const signature = `${state.ownerCreatedAt}:${state.status}:${state.roomId}:${state.personalShipId}`;
  const error = failure?.signature === signature ? failure.message : "";
  const aboard = state.status === "aboard";
  const rescueArrival = aboard && state.arrival?.kind === 'rescue-cutter';
  const clanShipClosed = !tribunalAccessV147(save.tribunalV147).clanShip;
  const recoveryDepartureOnly = rescueArrival && clanShipClosed && !!rescueRecovery;
  // Older saves could contain an active route and an unfinished clan visit.
  // Keep the route intact and expose only the existing exit transitions.
  const routeRecovery = !temporarySession && !!save.spaceRoutesV159?.trip && !rescueArrival;
  const status = STATUS[state.status];
  const personalId = state.status === "free-flight" ? selectedShipId : state.personalShipId;
  const personal = shipForId(personalId);
  const ordinaryRoom = ROOMS.find((entry) => entry.id === state.roomId) ?? ROOMS[0];
  const room = rescueArrival && state.roomId === 'hangar' ? { ...ordinaryRoom,
    detail: 'Le cotre t’a ramené au clan. Ta coque personnelle reste au point de détresse.',
    action: 'Rejoindre l’accueil du hangar' } : ordinaryRoom;
  const activeStep = state.status === "free-flight" ? -1 : state.status === "approach" ? 0 : state.status === "docked" ? 1 : 2;

  useEffect(() => {
    const voice = createSceneAudio?.();
    if (!voice) return;
    const director = new ClanShipOperationsAudio(voice, save.createdAt);
    operationsAudioRef.current = director;
    const blur = () => director.suspend();
    const visibility = () => { if (document.hidden) director.suspend(); };
    window.addEventListener('blur', blur);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      window.removeEventListener('blur', blur);
      document.removeEventListener('visibilitychange', visibility);
      if (operationsAudioRef.current === director) operationsAudioRef.current = null;
      director.dispose();
    };
  }, [createSceneAudio, save.createdAt]);
  useEffect(() => {
    operationsAudioRef.current?.sync(operations, aboard && !routeRecovery && !suspended && !document.hidden && document.hasFocus());
  }, [operations, aboard, routeRecovery, suspended]);
  const actOperations = useCallback((action: ClanShipOperationsAction) => {
    if (suspended || routeRecovery || clanShipClosed || !onOperations || !operations) return false;
    const accepted = onOperations(action);
    operationsAudioRef.current?.issued(operations, action, accepted);
    return accepted;
  }, [onOperations, operations, routeRecovery, clanShipClosed, suspended]);

  const act = useCallback((action: ClanShipDockingAction) => {
    if (suspended) return false;
    if (action.type === "move-room" && action.roomId === state.roomId) return true;
    const accepted = onAction(action);
    setFailure(accepted ? null : { signature, message: "La manœuvre n’a pas pu être enregistrée. Réessaie." });
    return accepted;
  }, [onAction, signature, state.roomId, suspended]);

  const goBack = useCallback(() => {
    if (suspended) return;
    if (rescueArrival) { setTargetRoomId('hangar'); return; }
    if (clanShipClosed || routeRecovery) {
      const departure = tribunalClanShipDepartureV147(state.status);
      if (departure) act({ type: departure });
      else onExit();
      return;
    }
    if (state.status === "aboard") {
      // A destination is a walking route. Only the interaction at the berth
      // can transfer the hunter back to the personal ship.
      setTargetRoomId("hangar");
    }
    else if (state.status === "approach") act({ type: "cancel-approach" });
    else onExit();
  }, [act, clanShipClosed, rescueArrival, routeRecovery, onExit, state.status, suspended]);

  useMenuGamepad(rootRef, !suspended && (!aboard || clanShipClosed && !recoveryDepartureOnly || routeRecovery), `clan-ship-${state.status}`, goBack);

  useEffect(() => {
    if (suspended || (aboard && (!clanShipClosed || recoveryDepartureOnly) && !routeRecovery)) return;
    const frame = requestAnimationFrame(() => primaryRef.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [state.status, suspended, aboard, clanShipClosed, recoveryDepartureOnly, routeRecovery]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (suspended || (aboard && (!clanShipClosed || recoveryDepartureOnly) && !routeRecovery) || event.repeat || event.defaultPrevented || event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    goBack();
  };

  const enterRoomService = useCallback(() => {
    if (suspended || routeRecovery || clanShipClosed) return;
    if (state.roomId === 'conseil' && onOperations && operations) {
      operationsAudioRef.current?.open(operations, !document.hidden && document.hasFocus());
      setCrewFocus(null); setOperationsOpen(true); return;
    }
    if (room.service) onService(room.service);
  }, [onService, onOperations, operations, room.service, state.roomId, routeRecovery, clanShipClosed, suspended]);
  const openOperations = useCallback((npcId?: ClanShipNpcId) => {
    if (!suspended && !routeRecovery && !clanShipClosed && onOperations && operations) {
      operationsAudioRef.current?.open(operations, !document.hidden && document.hasFocus());
      setCrewFocus(npcId ?? null); setOperationsOpen(true);
    }
  }, [onOperations, operations, routeRecovery, clanShipClosed, suspended]);
  const closeOperations = useCallback(() => { operationsAudioRef.current?.close(); setOperationsOpen(false); }, []);
  useEffect(() => {
    if (suspended || routeRecovery || operationsOpen || !aboard) return;
    const frame = requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>('[data-interior-world]')?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [aboard, operationsOpen, routeRecovery, suspended]);
  const changeInteriorRoom = useCallback((roomId: ClanShipRoomId) => {
    if (recoveryDepartureOnly && clanShipInteriorRoomRoute(state.roomId, 'hangar')[1] !== roomId) {
      setFailure({ signature, message: 'Les services du clan sont fermés. Suis le chemin du hangar pour retrouver ta coque.' });
      return false;
    }
    return act({ type: "move-room", roomId });
  }, [act, recoveryDepartureOnly, state.roomId, signature]);
  const returnToPersonal = useCallback(() => {
    if (rescueArrival) {
      setFailure({ signature, message: 'Ta coque est restée au point de détresse. Le cotre a ramené le chasseur au clan.' });
      return;
    }
    act({ type: "return-to-personal" });
  }, [act, rescueArrival, signature]);
  const clearTarget = useCallback(() => setTargetRoomId(null), []);
  const targetName = ROOMS.find((entry) => entry.id === targetRoomId)?.name;

  if (routeRecovery) {
    const departure = tribunalClanShipDepartureV147(state.status);
    const label = departure === "cancel-approach" ? "Annuler l’approche enregistrée"
      : departure === "undock" ? "Confirmer le désamarrage enregistré"
        : departure === "return-to-personal" ? "Clore la présence enregistrée à bord" : "Reprendre le trajet";
    return <section ref={rootRef} className={styles.hub} aria-label="Reprise du trajet spatial"
      aria-hidden={suspended || undefined} data-clan-ship-status={state.status}
      data-space-route-visit-recovery onKeyDown={onKeyDown}>
      <div className={styles.dockingPanel}>
        <h1>Un trajet spatial reste ouvert</h1>
        <p>Cette ancienne sauvegarde conserve aussi une escale au Clan Ship.
          Termine les étapes de sortie enregistrées pour reprendre le trajet et son éventuelle mission de secours.</p>
        <p>Le journal de route, la coque et le cotre restent conservés. Les services du clan attendent la fin de cette reprise.</p>
        <button ref={primaryRef} type="button" className={styles.primaryButton} disabled={suspended}
          data-clan-ship-action={departure ?? undefined} onClick={goBack}>{label}</button>
        {error && <p role="status">{error}</p>}
      </div>
    </section>;
  }

  if (clanShipClosed && !recoveryDepartureOnly) {
    if (rescueArrival) return <section ref={rootRef} className={styles.hub} aria-label="Accueil du secours au Clan Ship"
      aria-hidden={suspended || undefined} data-clan-ship-status={state.status} data-clan-ship-arrival="rescue-cutter">
      <div className={styles.dockingPanel}><h1>Accueil au hangar du clan</h1>
        <p>Le cotre t’a ramené au clan. Ta coque personnelle reste au point de détresse.</p>
        <p>L’accès aux autres salles est fermé par le tribunal.</p>
        <button type="button" className={styles.primaryButton} disabled={suspended} onClick={onOpenSettings}>Ouvrir les paramètres</button>
      </div>
    </section>;
    const departure = tribunalClanShipDepartureV147(state.status);
    const label = departure === "cancel-approach" ? "Annuler l’approche"
      : departure === "undock" ? "Désamarrer" : "Rejoindre mon vaisseau";
    return <section ref={rootRef} className={styles.hub} aria-label="Départ du Clan Ship" aria-hidden={suspended || undefined} data-clan-ship-status={state.status} onKeyDown={onKeyDown}>
      <div className={styles.dockingPanel}>
        <h1>Accès au Clan Ship fermé</h1>
        <p>Le tribunal a prononcé ton exil. Le dossier de justice est accessible depuis le pont personnel.</p>
        <button ref={primaryRef} type="button" className={styles.primaryButton} disabled={suspended}
          data-clan-ship-action={departure ?? undefined} onClick={goBack}>{departure ? label : "Retour au pont"}</button>
        {error && <p role="status">{error}</p>}
      </div>
    </section>;
  }

  return (
    <section ref={rootRef} className={`${styles.hub} ${aboard ? styles.hubAboard : ""}`} aria-label="Clan Ship — vaisseau-mère AVP" aria-hidden={suspended || undefined} data-clan-ship-status={state.status} data-clan-ship-room={state.roomId} data-clan-ship-target={targetRoomId ?? undefined} data-clan-ship-arrival={rescueArrival ? 'rescue-cutter' : undefined} onKeyDown={onKeyDown}>
      <header className={styles.header} inert={operationsOpen || suspended}>
        <div className={styles.identity}>
          <span className={styles.eyebrow}>CLAN SHIP · VAISSEAU DU CLAN</span>
          <h1>{aboard ? room.name : "Vaisseau-mère AVP"}</h1>
          <p>{save.profile.hunterName} <span aria-hidden="true">/</span> {rescueArrival ? 'Ramené par le cotre du clan · coque personnelle laissée au signal' : aboard ? `${personal.name} · amarré au hangar` : status.label}</p>
        </div>
        <div className={styles.headerActions}>
          <button type="button" className={styles.quietButton} disabled={suspended} onClick={() => { if (!suspended) onOpenSettings(); }} aria-label="Ouvrir les paramètres">Paramètres</button>
          <button type="button" className={styles.quietButton} disabled={suspended} onClick={goBack}>{aboard ? "Rejoindre le hangar" : "Retour au vaisseau personnel"}</button>
        </div>
      </header>

      <div className={aboard ? styles.aboardBody : styles.body} inert={operationsOpen || suspended}>
        {!aboard && <div className={styles.overview}>
          <div className={styles.shipScene}>
            <div className={styles.sceneHeading}><span className={styles.eyebrow}>DESTINATION</span><span className={styles.statusBadge}>{status.label}</span></div>
            {/* Existing catalogue art keeps the clan ship distinct from the personal hull. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className={styles.mothership} src={shipProfileAssetPath("avp-predator-mothership")} alt="Silhouette du grand vaisseau-mère AVP du clan" draggable={false} />
            <div className={styles.shipCaption}><strong>Vaisseau-mère AVP</strong><span>Vaisseau du clan</span></div>
            <div className={styles.personalShip}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shipProfileAssetPath(personalId)} alt={`Ton vaisseau personnel : ${personal.name}`} draggable={false} />
              <div><span className={styles.eyebrow}>TON VAISSEAU PERSONNEL</span><strong>{personal.name}</strong><span>{state.status === "docked" || aboard ? "Amarré au Clan Ship" : state.status === "approach" ? "En approche du hangar" : "Prêt pour l’approche"}</span></div>
            </div>
          </div>
          <ol className={styles.steps} aria-label="Étapes de la liaison au Clan Ship">
            {STEPS.map((step, index) => <li key={step} className={index <= activeStep ? styles.stepActive : ""} aria-current={index === activeStep ? "step" : undefined}><span>{String(index + 1).padStart(2, "0")}</span>{step}</li>)}
          </ol>
        </div>}

        {aboard ? (
          <div className={styles.interior}>
            <div className={styles.routeHeading}><span className={styles.eyebrow}>Salles du Clan Ship</span><p>{targetName ? `Itinéraire vers ${targetName}` : "Choisis une salle pour t’y rendre à pied."}</p>{targetRoomId && <button type="button" disabled={suspended} onClick={clearTarget}>Arrêter le guidage</button>}</div>
            {!temporarySession && !suspended && !operationsOpen && <LastLooksPanel sector="ship" site={state.roomId} />}
            <nav className={styles.roomNavigation} aria-label="Salles du Clan Ship">
              {ROOMS.map((entry) => <button key={entry.id} type="button" className={`${styles.roomButton} ${room.id === entry.id ? styles.roomSelected : ""} ${targetRoomId === entry.id ? styles.roomTarget : ""}`} disabled={suspended || recoveryDepartureOnly && entry.id !== 'hangar'} aria-pressed={room.id === entry.id} aria-label={`${entry.name} · itinéraire à pied`} data-clan-ship-room-target={entry.id} onClick={() => setTargetRoomId(entry.id)}><span className={styles.roomNumber}>{entry.number}</span><span>{entry.name}</span><span className={styles.roomMarker} aria-hidden="true">{targetRoomId === entry.id ? "↗" : room.id === entry.id ? "●" : ""}</span></button>)}
            </nav>
            {onOperations && operations && !clanShipClosed && <div className={styles.operationObjective} data-clan-operation-objective>
              <div><span className={styles.eyebrow}>{operations.mandateAccepted ? 'OPÉRATIONS DU CLAN' : 'ACCUEIL DU BORD'}</span>
                <strong>{operationStep?.label ?? activeContract?.name ?? (operations.mandateAccepted ? 'Choisir un dossier à la table du conseil' : 'Recevoir le mandat du conseil')}</strong>
                <p>{bannerRoom ? CLAN_SHIP_INTERIOR_ROOMS[bannerRoom].label : activeContract?.kind === 'field' ? 'Retour au hangar, puis désamarrage avant la chasse.' : `${operations.recruitedNpcIds.length} accords de recrutement · ${operations.completedContracts.length} dossiers accomplis`}</p>
              </div>
              <button type="button" disabled={suspended} onClick={() => setTargetRoomId(bannerRoom ?? (activeContract?.kind === 'field' ? 'hangar' : 'conseil'))}>
                Rejoindre le prochain poste
              </button>
            </div>}
            {!temporarySession && <><GalacticChronologyPanelV1 save={save} /><OwnershipRegistryPanelV1 save={save} /><AcquisitionProgressionPanelV1 save={save} /></>}
            <ClanShipInterior
              roomId={state.roomId}
              save={save}
              companions={clanShipClosed ? undefined : companions}
              incidents={clanShipClosed ? undefined : incidents}
              returnEscort={returnEscort}
              supportFacilities={clanShipClosed ? undefined : supportFacilities}
              personalShipId={personalId}
              suspended={suspended || operationsOpen}
              onRoomChange={changeInteriorRoom}
              onService={enterRoomService}
              onOperations={onOperations && operations && !clanShipClosed ? openOperations : undefined}
              onReturnToPersonal={returnToPersonal}
              onOpenSettings={onOpenSettings}
              targetRoomId={targetRoomId}
              onNavigateTarget={setTargetRoomId}
              onTargetReached={clearTarget}
              onTargetCancelled={clearTarget}
              rescueRecovery={rescueArrival && rescueRecovery?.readout?.phase === 'prepared' ? {
                approachRequest: recoveryApproach,
                onEnter: observation => rescueRecovery.onAction({ kind: 'rescue-recovery', command: 'enter', observation }),
              } : undefined}
            />
            {recoveryDepartureOnly && <p role="status">Les services du clan sont fermés. Le trajet à pied vers le hangar et le retour vers ta coque restent accessibles.</p>}
            {rescueArrival && state.roomId === 'hangar' && rescueRecovery && <SpaceRescueRecoveryPreparationR1EH
              controlled={rescueRecovery} clanMarks={save.profile.clanMarks} suspended={suspended || operationsOpen}
              onApproach={() => { clearTarget(); setRecoveryApproach(value => value + 1); }} />}
            {state.roomId === 'hangar' && !rescueArrival && !temporarySession && onHullRepairR1D && (
              <ShipHullMaintenancePanelR1D save={save} disabled={suspended || operationsOpen}
                onAction={onHullRepairR1D} />
            )}
          </div>
        ) : (
          <section className={styles.dockingPanel} aria-labelledby="clan-ship-docking-title">
            <span className={styles.eyebrow}>LIAISON AU CLAN SHIP</span><h2 id="clan-ship-docking-title">{status.title}</h2><p>{status.detail}</p>
            <div className={styles.destinationNote}><span>Après l’entrée</span><strong>Neuf salles à explorer</strong><p>Hangar, conseil du clan, armurerie, trophées, baie médicale, archives, entraînement, volière et baie de reconnaissance.</p></div>
            <button ref={primaryRef} type="button" className={styles.primaryButton} disabled={suspended} data-clan-ship-action={status.type} onClick={() => act({ type: status.type })}>{status.action}<span aria-hidden="true">→</span></button>
            {state.status === "approach" && <button type="button" className={styles.secondaryButton} disabled={suspended} data-clan-ship-action="cancel-approach" onClick={() => act({ type: "cancel-approach" })}>Annuler l’approche</button>}
            {state.status === "docked" && <button type="button" className={styles.secondaryButton} disabled={suspended} data-clan-ship-action="undock" onClick={() => act({ type: "undock" })}>Désamarrer</button>}
          </section>
        )}
      </div>
      <footer className={styles.footer} inert={operationsOpen || suspended}><p role="status" aria-live="polite">{error || (aboard ? `${room.detail} ${temporarySession ? 'Ta salle est conservée pendant cet essai.' : 'Ta salle est sauvegardée à chaque passage.'}` : status.label)}</p>{!aboard && <span>Tab · Naviguer <b>↵</b> Valider <b>Échap</b> Retour</span>}</footer>
      {aboard && operationsOpen && operations && onOperations && <ClanShipOperationsPanel
        state={operations} save={save} roomId={state.roomId} suspended={suspended} crewFocus={crewFocus} temporarySession={temporarySession}
        onAction={actOperations} onClose={closeOperations}
        elderWorkshop={state.roomId === "armurerie" && !temporarySession ? elderWorkshop : null}
        onHullProject={onHullProject ? command => onHullProject(command, crewFocus) : undefined}
        onNavigate={roomId => { closeOperations(); setTargetRoomId(roomId); }}
        onClanWar={() => { if (!suspended && state.roomId === 'conseil') { closeOperations(); onService('clan-war'); } }}
      />}
    </section>
  );
}
