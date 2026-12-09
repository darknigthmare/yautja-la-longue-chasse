"use client";

/* eslint-disable @next/next/no-img-element -- independent game bitmaps keep their authored alpha and foot anchors */
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import HunterRigPreview from './HunterRigPreview';
import HomeworldNpcSpriteV84 from './HomeworldNpcSpriteV84';
import CompanionResidencePanel, { type CompanionResidenceControlled } from './CompanionResidencePanel';
import CompanionQuartersScene from './CompanionQuartersScene';
import { companionResidencePresence, companionUsesLegacyClanPost, type CompanionResidenceObservation } from './systems/companionResidence';
import ClanShipIncidentPanel, { submitClanShipIncident, submitClanShipTrophyHearing, type ClanShipIncidentControlled } from './ClanShipIncidentPanel';
import ClanShipIncidentScene from './ClanShipIncidentScene';
import ClanShipReturnEscortScene, { ClanShipReturnEscortControls, type ClanShipReturnEscortControlled } from './ClanShipReturnEscortScene';
import HuntSupportFacilityPanelV2, { type HuntSupportFacilityControlledV2, type HuntSupportFacilityCheckpointReasonV2 } from './HuntSupportFacilityPanelV2';
import HuntSupportFacilitySceneV2 from './HuntSupportFacilitySceneV2';
import { huntSupportFacilityArtV2 } from './huntSupportFacilitiesArtV2';
import {
  actClanShipReturnEscort, inspectClanShipReturnEscort, stepClanShipReturnEscort,
  type ClanShipReturnEscortCommand, type ClanShipReturnEscortFrame, type ClanShipReturnEscortState,
} from './systems/clanShipReturnEscort';
import { clanShipIncidentView, inspectClanShipIncidents, type ClanShipIncidentCommand, type ClanShipIncidentObservation, type ClanShipIncidentTarget } from './systems/clanShipIncidents';
import { CLAN_SHIP_TROPHY_WITNESSES, isClanShipTrophyWitnessGathered, type ClanShipTrophyHearingCommand } from './systems/clanShipTrophyHearing';
import { CLAN_SHIP_CREW_ART_ROLES, clanShipCrewArtIdentity } from './clanShipCrew';
import { CLAN_SHIP_RECRUITS, type ClanShipNpcId } from './systems/clanShipOperations';
import { HUNTER_RIG_CANVAS } from './hunterRig';
import { SHIP_LEVEL_ART } from './shipInteriorKit';
import { SHIP_LEVEL_ART_V22 } from './shipInteriorV22';
import clanPropManifest from '../../public/game/clan-ship/props/manifest.json';
import { shipForId, shipProfileAssetPath, type ShipId } from './shipCatalogue';
import type { SaveGame } from './types';
import type { ClanShipRoomId } from './systems/clanShipDocking';
import { RESCUE_CLAN_ENTRY_R1EE } from './systems/spaceRescueWalkR1EE';
import { isRescueRecoveryEntryObservationR1EH } from './systems/spaceRescueRecoveryR1EH';
import {
  CLAN_SHIP_INTERIOR_METRICS as METRICS,
  CLAN_SHIP_INTERIOR_ROOM_ORDER as ROOM_ORDER,
  CLAN_SHIP_INTERIOR_ROOMS as ROOMS,
  canClanShipInteriorTransition,
  clanShipInteriorRoomRoute,
  clanShipInteriorCamera,
  clanShipInteriorCrewPoint,
  clanShipInteriorSpawn,
  freshClanShipInteriorPad,
  nearbyClanShipInteriorInteraction,
  observeClanShipSupportFacilityV2,
  planClanShipInteriorPath,
  stepClanShipInteriorActor,
  stepClanShipInteriorPad,
  stepClanShipInteriorPath,
  type ClanShipInteriorActor,
  type ClanShipInteriorDoor,
  type ClanShipInteriorFixture,
  type ClanShipInteriorPoint,
  type ClanShipSupportFacilityObservationV2,
} from './systems/clanShipInterior';
import styles from './ClanShipInterior.module.css';

export interface ClanShipInteriorProps {
  roomId: ClanShipRoomId;
  save: SaveGame;
  suspended: boolean;
  onRoomChange: (roomId: ClanShipRoomId) => boolean;
  onService: () => void;
  onOperations?: (npcId?: ClanShipNpcId) => void;
  onReturnToPersonal: () => void;
  targetRoomId?: ClanShipRoomId | null;
  onNavigateTarget?: (roomId: ClanShipRoomId) => void;
  onTargetReached?: () => void;
  onTargetCancelled?: () => void;
  personalShipId?: ShipId;
  onOpenSettings?: () => void;
  companions?: CompanionResidenceControlled;
  incidents?: ClanShipIncidentControlled;
  returnEscort?: ClanShipReturnEscortControlled;
  /** A passenger visit owns no personal berth. Its caller supplies the real
   * campaign unchanged and a separate transport action at the hangar point. */
  passengerTransport?: { vesselName: string; serviceLabel: string };
  /** Prepared post-rescue recovery boards only at the physical cutter threshold. */
  rescueRecovery?: {
    approachRequest: number;
    onEnter: (observation: { roomId: 'hangar'; x: number; y: number }) => { accepted: boolean; message: string };
  };
  supportFacilities?: HuntSupportFacilityControlledV2;
}

type Direction = 'up' | 'down' | 'left' | 'right';
type Goal = { kind: 'walk' } | { kind: 'door'; door: ClanShipInteriorDoor; requestedRoomId?: ClanShipRoomId } |
  { kind: 'service'; requestedRoomId?: ClanShipRoomId };
interface Presentation {
  actor: ClanShipInteriorActor;
  phase: number;
  moving: boolean;
  waypoints: ClanShipInteriorPoint[];
  navigating: boolean;
  doorTarget: ClanShipRoomId | null;
  escort: ClanShipReturnEscortState | null;
  escortFrozen: boolean;
}
interface Commands {
  point: (point: ClanShipInteriorPoint) => void;
  door: (door: ClanShipInteriorDoor) => void;
  service: () => void;
  operations: (npcId?: ClanShipNpcId) => void;
  interact: () => void;
  cancel: (announce?: boolean) => void;
  target: (target: ClanShipRoomId | null) => void;
  touch: (direction: Direction, held: boolean) => void;
  observeCompanions: () => CompanionResidenceObservation | null;
  observeIncidents: () => ClanShipIncidentObservation | null;
  observeSupportFacilities: () => ClanShipSupportFacilityObservationV2 | null;
  escort: (command: ClanShipReturnEscortCommand) => void;
  retryEscort: () => void;
  recovery: () => void;
}
const emptyCommands = (): Commands => ({ point: () => {}, door: () => {}, service: () => {}, operations: () => {}, interact: () => {}, cancel: () => {}, target: () => {}, touch: () => {}, observeCompanions: () => null, observeIncidents: () => null, observeSupportFacilities: () => null, escort: () => {}, retryEscort: () => {}, recovery: () => {} });
const distance = (a: ClanShipInteriorPoint, b: ClanShipInteriorPoint) => Math.hypot(a.x - b.x, a.y - b.y);
const MOVE_KEYS: Readonly<Record<string, Direction>> = {
  ArrowUp: 'up', KeyW: 'up', KeyZ: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', KeyQ: 'left', ArrowRight: 'right', KeyD: 'right',
};
const INTERACTIVE_TARGET = 'input,textarea,select,summary,[data-companion-residence-panel],[data-clan-incident-panel],[data-return-escort-panel],[data-hunt-support-facility-panel],[contenteditable="true"]';

/** Each accepted room transition creates a new local controller at the paired
 * doorway. Service/settings overlays leave that controller mounted and paused.
 * Only the room ID is durable; a fresh load intentionally uses its safe spawn. */
export default function ClanShipInterior(props: ClanShipInteriorProps) {
  const [entry, setEntry] = useState<{ roomId: ClanShipRoomId; from?: ClanShipRoomId }>({ roomId: props.roomId });
  const [returnTarget, setReturnTarget] = useState<ClanShipRoomId | null>(null);
  const consumedRecoveryRequest = useRef(0);
  if (entry.roomId !== props.roomId) setEntry({ roomId: props.roomId, from: entry.roomId });
  return <InteriorRoom
    key={`${props.save.createdAt}:${entry.roomId}`}
    {...props}
    consumedRecoveryRequest={consumedRecoveryRequest}
    enteredFrom={entry.from}
    targetRoomId={props.targetRoomId ?? returnTarget}
    onNavigateTarget={roomId => {
      if (props.onNavigateTarget) props.onNavigateTarget(roomId);
      else setReturnTarget(roomId);
    }}
    onTargetReached={() => { setReturnTarget(null); props.onTargetReached?.(); }}
    onTargetCancelled={() => { setReturnTarget(null); props.onTargetCancelled?.(); }}
  />;
}

function InteriorRoom(props: ClanShipInteriorProps & {
  enteredFrom?: ClanShipRoomId;
  onNavigateTarget: (roomId: ClanShipRoomId) => void;
  consumedRecoveryRequest: { current: number };
}) {
  const { roomId, save, suspended, targetRoomId, enteredFrom, consumedRecoveryRequest } = props;
  const rescueArrival = !props.passengerTransport && save.clanShipDocking?.arrival?.kind === 'rescue-cutter';
  const room = props.passengerTransport ? {
    ...ROOMS[roomId], serviceLabel: props.passengerTransport.serviceLabel,
    subtitle: roomId === 'hangar' ? 'Accueil passager · cotre de secours au quai' : ROOMS[roomId].subtitle,
  } : rescueArrival && roomId === 'hangar' ? { ...ROOMS[roomId],
    subtitle: 'Accueil du cotre de secours · coque personnelle restée au signal',
    serviceLabel: 'Poste d’accueil du hangar' } : ROOMS[roomId];
  const rootRef = useRef<HTMLElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const floorTouchRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const latestRef = useRef(props);
  const commandsRef = useRef<Commands>(emptyCommands());
  const [presentation, setPresentation] = useState<Presentation>(() => ({
    actor: rescueArrival && roomId === 'hangar' && !enteredFrom ? { ...RESCUE_CLAN_ENTRY_R1EE } : clanShipInteriorSpawn(roomId, enteredFrom), phase: 0, moving: false, waypoints: [], navigating: false, doorTarget: null,
    escort: props.passengerTransport ? null : inspectClanShipReturnEscort(save.clanShipReturnEscort, save.createdAt).state,
    escortFrozen: !!props.returnEscort?.checkpointFailed && save.clanShipReturnEscort?.phase === 'escorting',
  }));
  const [viewport, setViewport] = useState({ width: 1100, height: 560 });
  const [status, setStatus] = useState('Clique sur le sol pour marcher. Approche d’une installation pour interagir.');
  const [reducedMotion, setReducedMotion] = useState(false);
  const [supportPanelV3, setSupportPanelV3] = useState({ roomId, open: false });
  // The interior survives room changes, while a facility details panel may
  // unmount without emitting toggle. Never reuse that old room's open case.
  if (supportPanelV3.roomId !== roomId) setSupportPanelV3({ roomId, open: false });
  const supportPanelOpenV3 = supportPanelV3.roomId === roomId && supportPanelV3.open;
  const setSupportPanelOpenV3 = useCallback((open: boolean) => setSupportPanelV3(previous =>
    previous.roomId === roomId && previous.open === open ? previous : { roomId, open }), [roomId]);
  const observeCompanions = useCallback(() => commandsRef.current.observeCompanions(), []);
  const observeIncidents = useCallback(() => commandsRef.current.observeIncidents(), []);
  const observeSupportFacilities = useCallback(() => commandsRef.current.observeSupportFacilities(), []);
  const openSupportFacility = useCallback(() => {
    const current = latestRef.current;
    const observation = commandsRef.current.observeSupportFacilities();
    if (current.suspended || !observation?.active || !observation.accessible || observation.ownerDistancePx > METRICS.interactionReach) return;
    if (!current.supportFacilities) { setStatus('Le registre de cette installation est indisponible pour cette campagne.'); return; }
    commandsRef.current.cancel(false);
    const panel = rootRef.current?.querySelector<HTMLDetailsElement>('[data-hunt-support-facility-panel]');
    if (!panel) return;
    panel.open = true;
    panel.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }, []);
  const incidentState = useMemo(() => inspectClanShipIncidents(save.clanShipIncidents, save.createdAt).state, [save.clanShipIncidents, save.createdAt]);
  const sealIncident = clanShipIncidentView(incidentState, 'sealed-lot');
  const relayIncident = clanShipIncidentView(incidentState, 'relay-fault');
  const navigateIncident = useCallback((target: ClanShipIncidentTarget) => {
    if (latestRef.current.suspended) return;
    if (target.roomId === roomId) commandsRef.current.point(target);
    else latestRef.current.onNavigateTarget(target.roomId);
  }, [roomId]);
  const actIncident = useCallback((command: ClanShipIncidentCommand) => {
    const current = latestRef.current;
    if (!current.incidents || current.suspended) return;
    const result = submitClanShipIncident(current.incidents, command, commandsRef.current.observeIncidents(), true);
    setStatus(result.message);
  }, []);
  const actHearing = useCallback((command: ClanShipTrophyHearingCommand) => {
    const current = latestRef.current;
    if (!current.incidents?.onHearingAction || current.suspended) return;
    const result = submitClanShipTrophyHearing(current.incidents, command, commandsRef.current.observeIncidents(), true);
    setStatus(result.message);
  }, []);
  const openIncidentDossier = useCallback(() => {
    if (latestRef.current.suspended || !latestRef.current.incidents) return;
    commandsRef.current.cancel();
    const panel = rootRef.current?.querySelector<HTMLDetailsElement>('[data-clan-incident-panel]');
    if (!panel) return;
    panel.open = true;
    panel.querySelector<HTMLElement>('summary')?.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'nearest', behavior: 'auto' });
  }, []);
  const exitIncidentDossier = useCallback(() => { worldRef.current?.focus({ preventScroll: true }); }, []);
  const navigateReturnEscort = useCallback((target: { roomId: ClanShipRoomId; x: number; y: number }) => {
    if (latestRef.current.suspended) return;
    if (target.roomId === roomId) commandsRef.current.point(target);
    else latestRef.current.onNavigateTarget(target.roomId);
  }, [roomId]);

  useLayoutEffect(() => { latestRef.current = props; });

  useEffect(() => {
    const viewportNode = viewportRef.current;
    if (!viewportNode) return;
    const observer = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      if (width > 0 && height > 0) setViewport(previous => previous.width === width && previous.height === height ? previous : { width, height });
    });
    observer.observe(viewportNode);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => setReducedMotion(media.matches);
    updateMotion();
    media.addEventListener('change', updateMotion);
    return () => { observer.disconnect(); media.removeEventListener('change', updateMotion); };
  }, []);

  useEffect(() => {
    let actor = rescueArrival && roomId === 'hangar' && !enteredFrom ? { ...RESCUE_CLAN_ENTRY_R1EE } : clanShipInteriorSpawn(roomId, enteredFrom);
    let waypoints: ClanShipInteriorPoint[] = [];
    let goal: Goal | null = null;
    let phase = 0;
    let moving = false;
    let lastFrame = 0;
    let lastPaint = 0;
    let paintedMoving = false;
    let lastActivation = -Infinity;
    let frameId = 0;
    let pendingTransition = false;
    let waitingDoor: { door: ClanShipInteriorDoor; requestedRoomId?: ClanShipRoomId } | null = null;
    let wasActive = false;
    let confirmedEscort = props.passengerTransport ? null : inspectClanShipReturnEscort(save.clanShipReturnEscort, save.createdAt).state;
    let escortDraft = confirmedEscort;
    let seenEscortSource = props.passengerTransport ? null : save.clanShipReturnEscort;
    let escortFrames: ClanShipReturnEscortFrame[] = [];
    let escortFailed = false;
    let lastEscortCheckpoint = 0;
    let paintedEscortBlocked = false;
    let escortViewDirty = false;
    let padState = freshClanShipInteriorPad();
    const keys = new Set<string>();
    const touch = new Set<Direction>();

    const available = () => !pendingTransition && !latestRef.current.suspended && !document.hidden && document.hasFocus() &&
      !!rootRef.current && !document.activeElement?.closest('dialog:modal') &&
      !rootRef.current.closest('[inert],[aria-hidden="true"],[hidden]');
    const escortBlocked = () => escortFailed || !!latestRef.current.returnEscort?.checkpointFailed && confirmedEscort?.phase === 'escorting';
    const active = () => available() && !escortBlocked();
    const observeSupport = () => observeClanShipSupportFacilityV2(roomId, actor, latestRef.current.save.createdAt, active());
    const checkpointSupport = (reason: HuntSupportFacilityCheckpointReasonV2): boolean => {
      const accepted = latestRef.current.supportFacilities?.onCheckpoint?.(observeSupport(), reason) ?? true;
      if (!accepted) setStatus('Le service attend sa confirmation de sauvegarde. Réessaie avant de quitter le poste.');
      return accepted;
    };
    const syncEscort = () => {
      const source = latestRef.current.passengerTransport ? null : latestRef.current.save.clanShipReturnEscort;
      if (source === seenEscortSource) return;
      seenEscortSource = source;
      const fresh = inspectClanShipReturnEscort(source, latestRef.current.save.createdAt).state;
      if (JSON.stringify(fresh) === JSON.stringify(confirmedEscort)) { confirmedEscort = fresh; return; }
      confirmedEscort = fresh; escortDraft = fresh; escortFrames = []; escortFailed = false; lastEscortCheckpoint = 0;
      escortViewDirty = true;
    };
    const clearHeld = () => { keys.clear(); touch.clear(); padState = freshClanShipInteriorPad(); lastFrame = 0; };
    const publish = () => {
      paintedMoving = moving;
      paintedEscortBlocked = !!escortBlocked();
      escortViewDirty = false;
      setPresentation({ actor: { ...actor }, phase, moving, waypoints: waypoints.map(point => ({ ...point })), navigating: goal !== null || waitingDoor !== null,
        doorTarget: goal?.kind === 'door' ? goal.door.targetRoomId : waitingDoor?.door.targetRoomId ?? null,
        escort: escortDraft, escortFrozen: paintedEscortBlocked });
    };
    const submitEscort = (command: ClanShipReturnEscortCommand): boolean => {
      syncEscort();
      const controlled = latestRef.current.returnEscort;
      if (!controlled || !active()) return false;
      const observation = { roomId, x: actor.x, y: actor.y };
      const snapshot = { ...latestRef.current.save, clanShipReturnEscort: confirmedEscort };
      const action = { ...command, ownerCreatedAt: snapshot.createdAt, expectedRevision: confirmedEscort?.revision ?? 0 };
      const result = actClanShipReturnEscort(action, { save: snapshot, active: true, observation });
      if (!result.accepted) {
        setStatus(result.message);
        if (command.type === 'advance') {
          escortDraft = confirmedEscort; escortFrames = []; escortFailed = true; clearHeld(); moving = false; publish();
        }
        return false;
      }
      if (result.changed && !controlled.onAction(action, observation)) {
        escortDraft = confirmedEscort; escortFrames = []; escortFailed = true; clearHeld(); moving = false;
        setStatus('Le retour attend la confirmation de sauvegarde. Relis le dernier état sûr avant de reprendre.');
        publish(); return false;
      }
      confirmedEscort = result.state; escortDraft = result.state; escortFrames = []; lastEscortCheckpoint = performance.now();
      if (command.type === 'transfer-room') { pendingTransition = true; waypoints = []; goal = null; waitingDoor = null; clearHeld(); moving = false; }
      if (command.type !== 'advance') setStatus(result.message);
      publish(); return true;
    };
    const flushEscort = (): boolean => {
      syncEscort();
      if (!escortFrames.length || !confirmedEscort || !escortDraft) return true;
      const changed = escortDraft.actors.some((member, index) => {
        const before = confirmedEscort!.actors[index];
        return distance(member, before) > 1e-7 || member.facing !== before.facing;
      });
      if (!changed) { escortFrames = []; escortDraft = confirmedEscort; return true; }
      return submitEscort({ type: 'advance', frames: escortFrames.map(frame => ({ seconds: frame.seconds, leader: { ...frame.leader } })) });
    };
    const cancel = (announce = true) => {
      const hadRoute = goal !== null || waitingDoor !== null || !!latestRef.current.targetRoomId;
      waypoints = []; goal = null; waitingDoor = null; moving = false;
      latestRef.current.onTargetCancelled?.();
      if (announce && hadRoute) setStatus('Trajet interrompu. Tu contrôles le chasseur.');
      publish();
    };
    const plan = (point: ClanShipInteriorPoint, nextGoal: Goal, label: string) => {
      if (!active()) return false;
      const path = planClanShipInteriorPath(roomId, actor, point);
      if (!path) { setStatus('Cet emplacement est occupé ou hors du pont. Choisis un passage libre.'); return false; }
      waypoints = path.points.slice(1); goal = nextGoal; waitingDoor = null;
      setStatus(label); publish();
      return true;
    };
    const enterDoor = (door: ClanShipInteriorDoor, requestedRoomId?: ClanShipRoomId) => {
      if (!active() || !canClanShipInteriorTransition(roomId, door.targetRoomId, actor)) return;
      if (!checkpointSupport('leave')) return;
      if (!flushEscort()) return;
      if (confirmedEscort?.phase === 'escorting' && confirmedEscort.actors[0].roomId === roomId &&
          roomId === 'hangar' && door.targetRoomId === 'soins') {
        const accepted = submitEscort({ type: 'transfer-room', roomId: door.targetRoomId });
        if (!accepted && !escortBlocked() && roomId === 'hangar' && door.targetRoomId === 'soins') {
          waitingDoor = { door, requestedRoomId }; publish();
        }
        return;
      }
      clearHeld(); moving = false;
      if (latestRef.current.onRoomChange(door.targetRoomId)) {
        pendingTransition = true; waypoints = []; goal = null; waitingDoor = null;
      } else {
        cancel(false);
        setStatus('Le passage n’a pas pu être enregistré. Tu restes dans cette salle ; réessaie après résolution de la sauvegarde.');
      }
      publish();
    };
    const interact = () => {
      if (!active() || performance.now() - lastActivation < 250) return;
      // The selected passage owns confirmation until its physical threshold is
      // reached. A neighbouring door or service along that path must not steal
      // the command; Stop, a direction or an explicit new target still cancels it.
      const plannedDoor = goal?.kind === 'door' ? goal.door : waitingDoor?.door;
      if (plannedDoor) {
        setStatus(`Passage vers ${ROOMS[plannedDoor.targetRoomId].label} en cours. Arrête le trajet pour choisir une autre interaction.`);
        return;
      }
      const recovery = latestRef.current.rescueRecovery;
      const observation = { roomId, x: actor.x, y: actor.y };
      if (recovery && isRescueRecoveryEntryObservationR1EH(observation)) {
        if (!flushEscort()) return;
        lastActivation = performance.now();
        waypoints = []; goal = null; moving = false; clearHeld();
        latestRef.current.onTargetReached?.();
        const result = recovery.onEnter(observation);
        setStatus(result.message);
        if (result.accepted) pendingTransition = true;
        publish(); return;
      }
      const nearby = nearbyClanShipInteriorInteraction(roomId, actor);
      if (!nearby) { setStatus('Approche-toi d’une porte ou de l’installation éclairée avant d’interagir.'); return; }
      lastActivation = performance.now();
      if (nearby.type === 'door') { enterDoor(nearby.point); return; }
      if (!flushEscort()) return;
      waypoints = []; goal = null; moving = false; clearHeld();
      latestRef.current.onTargetReached?.();
      publish();
      if (roomId === 'hangar' && !latestRef.current.passengerTransport &&
          latestRef.current.save.clanShipDocking?.arrival?.kind === 'rescue-cutter') {
        setStatus('Le cotre t’a ramené au clan. Ta coque personnelle est restée au point de détresse.');
      } else if (roomId === 'hangar') latestRef.current.onReturnToPersonal();
      else if (roomId === 'voliere' || roomId === 'reconnaissance') openSupportFacility();
      else latestRef.current.onService();
    };
    const setTarget = (target: ClanShipRoomId | null) => {
      if (!target) {
        // A cancelled itinerary also cancels its pending escorted threshold.
        // An explicitly clicked door has no itinerary owner and survives pause.
        if (waitingDoor?.requestedRoomId || goal && 'requestedRoomId' in goal && goal.requestedRoomId) {
          waypoints = []; goal = null; waitingDoor = null; moving = false; publish();
        }
        return;
      }
      const route = clanShipInteriorRoomRoute(roomId, target);
      if (!route.length) return;
      let planned = false;
      if (route.length === 1) {
        planned = plan(room.servicePoint, { kind: 'service', requestedRoomId: target }, `${room.serviceLabel} · approche en cours.`);
      } else {
        const door = room.doors.find(candidate => candidate.targetRoomId === route[1]);
        if (door) planned = plan(door, { kind: 'door', door, requestedRoomId: target }, `Vers ${ROOMS[target].label} · suivre le passage vers ${ROOMS[door.targetRoomId].label}.`);
      }
      // Choosing a destination transfers control back to the physical room.
      // Arrow keys can now interrupt the route instead of remaining on its
      // navigation button (where ordinary button keyboard behavior is kept).
      if (planned) worldRef.current?.focus({ preventScroll: true });
    };
    const service = () => {
      if (!active()) return;
      if (distance(actor, room.servicePoint) <= METRICS.interactionReach) {
        // Clicking the service itself is an explicit new destination, unlike a
        // generic confirmation encountered while walking towards a doorway.
        if (goal || waitingDoor) cancel(false);
        interact(); return;
      }
      cancel(false);
      plan(room.servicePoint, { kind: 'service' }, `${room.serviceLabel} · marche jusqu’à l’installation, puis interagis.`);
      worldRef.current?.focus({ preventScroll: true });
    };
    const operations = (npcId?: ClanShipNpcId) => {
      if (!active() || !latestRef.current.onOperations) return;
      if (distance(actor, room.servicePoint) > METRICS.interactionReach) {
        cancel(false);
        plan(room.servicePoint, { kind: 'service' }, 'Approche du poste de clan. Confirme ensuite « Dossier du poste ».');
        worldRef.current?.focus({ preventScroll: true });
        return;
      }
      if (!flushEscort()) return;
      waypoints = []; goal = null; waitingDoor = null; moving = false; clearHeld();
      latestRef.current.onTargetReached?.(); publish();
      latestRef.current.onOperations(npcId);
    };
    const settings = () => {
      if (!active()) return;
      if (!checkpointSupport('pause')) return;
      if (!flushEscort()) return;
      clearHeld(); moving = false; publish();
      latestRef.current.onOpenSettings?.();
    };
    const back = () => {
      if (!active()) return;
      if (goal || waitingDoor || latestRef.current.targetRoomId) cancel();
      else latestRef.current.onNavigateTarget('hangar');
    };
    commandsRef.current = {
      point: point => {
        if (!active()) return;
        cancel(false); plan(point, { kind: 'walk' }, 'Déplacement dans la salle.');
        worldRef.current?.focus({ preventScroll: true });
      },
      door: door => {
        if (!active()) return;
        cancel(false);
        plan(door, { kind: 'door', door }, `Passage vers ${ROOMS[door.targetRoomId].label}.`);
        worldRef.current?.focus({ preventScroll: true });
      },
      service, operations, interact, cancel, target: setTarget,
      recovery: () => {
        if (!active() || roomId !== 'hangar' || !latestRef.current.rescueRecovery) return;
        cancel(false);
        if (plan(RESCUE_CLAN_ENTRY_R1EE, { kind: 'walk' }, 'Marche vers le seuil du cotre. Confirme ensuite l’embarquement avec E ou Interagir.')) {
          consumedRecoveryRequest.current = latestRef.current.rescueRecovery.approachRequest;
          worldRef.current?.focus({ preventScroll: true });
        }
      },
      touch: (direction, held) => { if (held && active()) touch.add(direction); else touch.delete(direction); },
      observeCompanions: () => active() && distance(actor, room.servicePoint) <= METRICS.interactionReach
        ? { site: 'clan', roomId, x: actor.x, y: actor.y } : null,
      observeIncidents: () => active() ? { roomId, x: actor.x, y: actor.y } : null,
      observeSupportFacilities: observeSupport,
      escort: command => {
        if (!active() || !flushEscort()) return;
        submitEscort(command);
      },
      retryEscort: () => {
        const controlled = latestRef.current.returnEscort;
        if (!controlled || !available()) return;
        if (controlled.onRetry()) {
          escortFailed = false; escortFrames = []; escortDraft = confirmedEscort;
          setStatus('Le dernier état confirmé a été relu. Reprends le trajet depuis les positions conservées.');
        } else setStatus('La sauvegarde attend encore sa confirmation. Le groupe reste arrêté.');
        syncEscort(); publish();
      },
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !active() || event.altKey || event.ctrlKey || event.metaKey) return;
      const element = event.target instanceof HTMLElement ? event.target : null;
      if (element?.closest(INTERACTIVE_TARGET)) return;
      const direction = MOVE_KEYS[event.code];
      if (direction) {
        if (element?.closest('button,a[href]')) return;
        event.preventDefault(); event.stopPropagation();
        if (!event.repeat) keys.add(event.code);
      } else if (event.code === 'Escape') {
        event.preventDefault(); event.stopPropagation();
        if (!event.repeat) settings();
      } else if (event.code === 'KeyR' && latestRef.current.onOperations) {
        event.preventDefault(); event.stopPropagation();
        if (!event.repeat) operations();
      } else if (event.code === 'KeyI' && latestRef.current.incidents) {
        event.preventDefault(); event.stopPropagation();
        if (!event.repeat) openIncidentDossier();
      } else if (event.code === 'KeyE' || event.code === 'Enter' || event.code === 'Space') {
        if (element?.closest('button,a[href]') && event.code !== 'KeyE') return;
        event.preventDefault(); event.stopPropagation();
        if (!event.repeat) interact();
      }
    };
    const onKeyUp = (event: KeyboardEvent) => { keys.delete(event.code); };
    const onBlur = () => { checkpointSupport('blur'); clearHeld(); wasActive = false; moving = false; publish(); };
    const onVisibility = () => { if (document.hidden) { checkpointSupport('hidden'); clearHeld(); wasActive = false; moving = false; publish(); } };
    const tick = (now: number) => {
      frameId = window.requestAnimationFrame(tick);
      syncEscort();
      if (!active()) {
        if (wasActive) checkpointSupport('pause');
        if (wasActive || escortViewDirty || paintedEscortBlocked !== !!escortBlocked()) { moving = false; publish(); }
        clearHeld(); wasActive = false; return;
      }
      if (document.activeElement instanceof HTMLElement && document.activeElement.closest('[data-companion-residence-panel],[data-clan-incident-panel],[data-return-escort-panel]')) {
        clearHeld();
        if (moving || escortViewDirty || paintedEscortBlocked !== !!escortBlocked()) { moving = false; publish(); }
        return;
      }
      const seconds = lastFrame === 0 ? 0 : Math.min(METRICS.maxFrameSeconds, Math.max(0, (now - lastFrame) / 1000));
      lastFrame = now; wasActive = true;
      const supportObservation = observeSupport();
      if (seconds > 0 && supportObservation?.active && supportObservation.accessible && supportObservation.ownerDistancePx <= METRICS.interactionReach) {
        latestRef.current.supportFacilities?.onAdvance?.(seconds, supportObservation);
      }
      // Service panels use this same simulation clock while their native buttons
      // own input. No second interval or wall-clock completion runs in the UI.
      if (document.activeElement instanceof HTMLElement && document.activeElement.closest('[data-hunt-support-facility-panel]')) {
        keys.clear(); touch.clear(); padState = freshClanShipInteriorPad();
        if (moving) { moving = false; publish(); }
        return;
      }
      const beforeEscort = escortDraft;
      if (seconds > 0 && escortDraft?.phase === 'escorting' && latestRef.current.returnEscort) {
        const leader = { roomId, x: actor.x, y: actor.y };
        escortDraft = stepClanShipReturnEscort(escortDraft, leader, seconds);
        if (escortDraft !== beforeEscort) escortFrames.push({ seconds, leader });
        // 900 ms plus the controller's maximum 50 ms step keeps the last
        // unconfirmed movement strictly below the documented one second.
        if (escortFrames.length >= 100 || now - lastEscortCheckpoint >= 900) {
          lastEscortCheckpoint = now;
          if (!flushEscort()) return;
        }
      }
      const escortMoving = !!escortDraft && !!beforeEscort && escortDraft.actors.some((member, index) => distance(member, beforeEscort.actors[index]) > 0.001);
      let pad: Gamepad | null | undefined;
      try { pad = Array.from(navigator.getGamepads?.() ?? []).find(candidate => candidate?.connected); } catch { pad = null; }
      const pressed = (index: number) => pad?.buttons[index]?.pressed ?? false;
      const sample = pad ? {
        identity: `${pad.index}:${pad.id}`,
        x: pressed(14) || pressed(15) ? Number(pressed(15)) - Number(pressed(14)) : pad.axes[0] ?? 0,
        y: pressed(12) || pressed(13) ? Number(pressed(13)) - Number(pressed(12)) : pad.axes[1] ?? 0,
        confirm: pressed(0), operations: pressed(2), incidents: pressed(3), back: pressed(1), start: pressed(9),
      } : null;
      const input = stepClanShipInteriorPad(padState, sample);
      padState = input.state;
      if (input.settings) { settings(); return; }
      if (input.back) { back(); return; }
      if (input.incidents && latestRef.current.incidents) { openIncidentDossier(); return; }
      if (input.operations) { operations(); return; }
      if (input.interact) { interact(); return; }
      const held = new Set<Direction>([...touch, ...Array.from(keys, key => MOVE_KEYS[key])]);
      const x = Number(held.has('right')) - Number(held.has('left')) || input.x;
      const y = Number(held.has('down')) - Number(held.has('up')) || input.y;
      const before = actor;
      if (Math.abs(x) > 0.001 || Math.abs(y) > 0.001) {
        if (goal || waitingDoor || latestRef.current.targetRoomId) cancel(false);
        actor = stepClanShipInteriorActor(roomId, actor, { x, y }, seconds);
      } else if (goal) {
        const step = stepClanShipInteriorPath(roomId, actor, waypoints, seconds);
        actor = step.actor; waypoints = step.remaining;
        if (step.blocked) { cancel(false); setStatus('Le passage est bloqué. Choisis un autre point sur le sol.'); }
        else if (step.arrived) {
          const reached = goal; goal = null; moving = false;
          if (reached.kind === 'door') { enterDoor(reached.door, reached.requestedRoomId); return; }
          if (reached.kind === 'service') {
            if (reached.requestedRoomId) latestRef.current.onTargetReached?.();
            setStatus(`${room.serviceLabel} · à portée. Appuie sur E / A ou sur Interagir.`);
          } else setStatus('Position atteinte.');
          // Always paint the final foot position, including paths shorter
          // than a render interval. Otherwise diagnostics/camera could retain
          // the last moving frame while the controller already stood still.
          if (distance(actor, before) > 0.001) phase = (phase + distance(actor, before) / 130) % 1;
          lastPaint = now; publish();
          return;
        }
      }
      moving = distance(actor, before) > 0.001;
      if (moving) phase = (phase + distance(actor, before) / 130) % 1;
      if (waitingDoor && escortDraft?.actors.every(member => canClanShipInteriorTransition(member.roomId, waitingDoor!.door.targetRoomId, member)) &&
          canClanShipInteriorTransition(roomId, waitingDoor.door.targetRoomId, actor)) {
        const readyDoor = waitingDoor; waitingDoor = null; enterDoor(readyDoor.door, readyDoor.requestedRoomId);
        if (pendingTransition || escortBlocked()) return;
      }
      if (((moving || escortMoving) && now - lastPaint >= 1000 / 30) || moving !== paintedMoving || escortViewDirty ||
          paintedEscortBlocked !== !!escortBlocked()) { lastPaint = now; publish(); }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    frameId = window.requestAnimationFrame(tick);
    if (!latestRef.current.suspended) worldRef.current?.focus({ preventScroll: true });
    return () => {
      checkpointSupport('leave');
      window.cancelAnimationFrame(frameId); clearHeld(); commandsRef.current = emptyCommands();
      window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur); document.removeEventListener('visibilitychange', onVisibility);
    };
    // Controller lifetime is the entered room. Ordinary save/overlay renders use
    // latestRef and must not replace the physical position or release gates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, enteredFrom, openIncidentDossier, openSupportFacility]);

  // A route requested in the same frame as a pause/autosave must be planned
  // once this room regains input. Replanning starts at the preserved feet.
  useEffect(() => { if (!suspended) commandsRef.current.target(targetRoomId ?? null); }, [targetRoomId, suspended]);
  const recoveryApproach = props.rescueRecovery?.approachRequest ?? 0;
  useEffect(() => {
    if (!suspended && recoveryApproach > consumedRecoveryRequest.current) commandsRef.current.recovery();
  }, [consumedRecoveryRequest, recoveryApproach, suspended]);

  const actor = presentation.actor;
  const blocked = suspended || presentation.escortFrozen;
  const supportObservation = observeClanShipSupportFacilityV2(roomId, actor, save.createdAt, !blocked);
  const nearby = nearbyClanShipInteriorInteraction(roomId, actor);
  const serviceReady = distance(actor, room.servicePoint) <= METRICS.interactionReach;
  const recoveryReady = !!props.rescueRecovery && isRescueRecoveryEntryObservationR1EH({ roomId, x: actor.x, y: actor.y });
  const selectedShipId = props.personalShipId ?? save.clanShipDocking?.personalShipId ?? 'classic-predator-spaceship';
  const actorWidth = 122;
  const actorFootY = HUNTER_RIG_CANVAS.groundY / HUNTER_RIG_CANVAS.width * actorWidth;
  const marker = presentation.waypoints.at(-1);
  const interactLabel = presentation.doorTarget ? `Passage vers ${ROOMS[presentation.doorTarget].label}` : recoveryReady ? 'Embarquer vers ma coque' : nearby?.type === 'door' ? `Entrer : ${ROOMS[nearby.point.targetRoomId].label}` : nearby?.type === 'service' ? room.serviceLabel : 'Approche d’une installation';
  const gatheredWitnesses = CLAN_SHIP_TROPHY_WITNESSES.filter(id => isClanShipTrophyWitnessGathered(save, id));
  // A specialist can explain a missing proof before a recruitment is offered.
  // Existing residence assignments and gathered witnesses still own presence.
  const crew = save.clanShipOperations ? CLAN_SHIP_RECRUITS.filter(npc => npc.roomId === roomId &&
    !gatheredWitnesses.some(id => id === npc.id) && companionUsesLegacyClanPost(save, npc.id)) : [];
  // When the hunter stands at the post, the crew talk button is framed with
  // the hunter so it stays visible and tappable on narrow phone viewports.
  const camera = clanShipInteriorCamera({ roomId, actor, viewport, crewPresent: crew.length > 0 });
  const { scale, x: cameraX, y: cameraY } = camera;
  const controlInView = (x: number, width: number) => {
    const screenX = x * scale + cameraX;
    return screenX - width * scale / 2 >= 0 && screenX + width * scale / 2 <= viewport.width;
  };
  const residents = useMemo(() => companionResidencePresence(save,
    { kind: 'clan', shipId: 'avp-predator-mothership' }), [save]);
  const residentCrew = CLAN_SHIP_RECRUITS.filter(npc => !gatheredWitnesses.some(id => id === npc.id) &&
    residents.some(entry => entry.id === npc.id && entry.avatarVisible && entry.serviceAvailable && entry.avatarRoomId === roomId));

  const pointerWalk = (event: PointerEvent<HTMLDivElement>) => {
    if (suspended || event.button !== 0 || (event.target instanceof HTMLElement && event.target.closest('button'))) return;
    const box = worldRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0 || box.height <= 0) return;
    const point = { x: (event.clientX - box.left) / box.width * METRICS.width, y: (event.clientY - box.top) / box.height * METRICS.height };
    if (point.y < METRICS.floor.y) return;
    event.preventDefault(); commandsRef.current.point(point);
  };
  const startFloorPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'touch') { pointerWalk(event); return; }
    if (suspended || event.button !== 0 || (event.target instanceof HTMLElement && event.target.closest('button'))) return;
    floorTouchRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const finishFloorPointer = (event: PointerEvent<HTMLDivElement>) => {
    const start = floorTouchRef.current;
    if (!start || start.pointerId !== event.pointerId) return;
    floorTouchRef.current = null;
    // A vertical swipe scrolls the mobile hub. Only a stationary tap issues
    // a walking order, so browsing the interface cannot move the hunter.
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) <= 10) pointerWalk(event);
  };
  const touchButton = (direction: Direction, label: string, glyph: string) => <button
    type="button" aria-label={label} title={label} disabled={blocked}
    data-interior-move={direction} className={`${styles.moveButton} ${styles[direction]}`}
    onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); commandsRef.current.touch(direction, true); }}
    onPointerUp={event => { commandsRef.current.touch(direction, false); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId); }}
    onPointerCancel={() => commandsRef.current.touch(direction, false)}
    onLostPointerCapture={() => commandsRef.current.touch(direction, false)}
    onKeyDown={event => { if ((event.code === 'Enter' || event.code === 'Space') && !event.repeat) { event.preventDefault(); commandsRef.current.touch(direction, true); } }}
    onKeyUp={event => { if (event.code === 'Enter' || event.code === 'Space') { event.preventDefault(); commandsRef.current.touch(direction, false); } }}
    onBlur={() => commandsRef.current.touch(direction, false)}
  ><span aria-hidden="true">{glyph}</span></button>;

  return <section ref={rootRef} className={styles.interior} aria-label={`Intérieur du Clan Ship : ${room.label}`}
    data-clan-interior data-interior-room={roomId}
    data-interior-actor-x={actor.x.toFixed(2)} data-interior-actor-y={actor.y.toFixed(2)}
    data-interior-moving={!suspended && presentation.moving} data-interior-suspended={suspended}
    data-interior-target-room={targetRoomId ?? ''} data-interior-door-route={presentation.doorTarget ?? ''} data-interior-camera-framing={camera.framing.toFixed(2)} style={{ '--room-accent': room.accent } as CSSProperties}>
    <div className={styles.roomHeading}>
      <div><span className={styles.eyebrow}>PONT DU CLAN · {String(ROOM_ORDER.indexOf(roomId) + 1).padStart(2, '0')} / {String(ROOM_ORDER.length).padStart(2, '0')}</span><h3>{room.label}</h3></div>
      <p>{room.subtitle}</p>
    </div>
    <div className={styles.viewport} ref={viewportRef} data-interior-viewport>
      <div ref={worldRef} className={styles.world} data-interior-world data-screen-focus tabIndex={suspended ? -1 : 0}
        data-clan-relay-state={relayIncident.accepted ? relayIncident.completedRevision ? 'restored' : relayIncident.restored.length ? 'partial' : 'faulted' : undefined}
        aria-label="Pont explorable. Flèches ou ZQSD/WASD pour marcher, E pour interagir."
        style={{ width: METRICS.width, height: METRICS.height, transform: `translate(${cameraX}px, ${cameraY}px) scale(${scale})` }}
        onPointerDown={startFloorPointer} onPointerUp={finishFloorPointer}
        onPointerCancel={() => { floorTouchRef.current = null; }}>
        <RoomScenery roomId={roomId} personalShipId={selectedShipId}
          personalShipPresent={!rescueArrival && !props.passengerTransport}
          transportName={props.passengerTransport?.vesselName ?? (props.rescueRecovery ? 'Cotre de récupération du clan' : undefined)}
          sealIncident={sealIncident.accepted} relayIncident={relayIncident.accepted} />
        {props.supportFacilities && <HuntSupportFacilitySceneV2 state={props.supportFacilities.state} roomId={roomId}
          fieldSupplies={props.supportFacilities.fieldSupplies?.state} caseOpen={supportPanelOpenV3 && serviceReady && !blocked} />}
        <ClanShipIncidentScene save={save} roomId={roomId} position={{ roomId, x: actor.x, y: actor.y }}
          suspended={suspended || !props.incidents} onNavigate={navigateIncident} onAction={actIncident}
          onHearingAction={props.incidents?.onHearingAction ? actHearing : undefined} onOpenDossier={openIncidentDossier} />
        {props.returnEscort && <ClanShipReturnEscortScene state={presentation.escort} roomId={roomId} />}
        <CompanionQuartersScene save={save} site="clan" shipId="avp-predator-mothership" roomId={roomId} suppressedAvatarIds={gatheredWitnesses} />
        {crew.map(npc => {
          const recruited = save.clanShipOperations?.recruitedNpcIds.includes(npc.id) ?? false;
          // Feet stand on the raised service gallery behind the walkable floor;
          // the player cannot cross a stationary actor's authored footprint.
          const { x, y } = clanShipInteriorCrewPoint(roomId);
          return <div key={npc.id} className={styles.crewActor} data-clan-crew={npc.id}
            data-clan-crew-recruited={recruited} style={{ left: x, top: y, zIndex: Math.round(y) }}>
            <span className={styles.crewPlatform} aria-hidden="true" />
            <HomeworldNpcSpriteV84 npcId={clanShipCrewArtIdentity(npc.id)} role={CLAN_SHIP_CREW_ART_ROLES[npc.id]} height={190} facing={-1} />
            <button type="button" className={styles.crewLabel} disabled={blocked || !props.onOperations}
              tabIndex={suspended || !controlInView(x, 200) ? -1 : 0}
              data-clan-crew-talk={npc.id} onClick={() => commandsRef.current.operations(npc.id)}>
              <strong>{npc.name}</strong><span>{recruited ? npc.role : 'Entretien disponible'}</span>
            </button>
          </div>;
        })}
        <div className={styles.floorGuide} aria-hidden="true" />
        {room.doors.map(door => {
          const open = distance(actor, door) < 160;
          return <div key={door.targetRoomId} className={styles.door} style={{ left: door.x, top: door.y, zIndex: Math.round(door.y) }} data-door-open={open}>
            <div className={styles.doorGlow} />
            <NativeArt asset={SHIP_LEVEL_ART.doorFrame} x={0} y={0} width={155} height={265} className={styles.doorArt} />
            <div className={styles.doorLeaf} data-open={open}><NativeArt asset={SHIP_LEVEL_ART.doorLeaf} x={52.5} y={237} width={105} height={237} /></div>
            <button type="button" disabled={blocked} tabIndex={suspended || !controlInView(door.x, 196) ? -1 : 0} data-interior-door-target={door.targetRoomId}
              onClick={() => commandsRef.current.door(door)} className={styles.doorTarget} aria-label={`Marcher vers ${ROOMS[door.targetRoomId].label}`}>
              <span aria-hidden="true">{door.side === 'left' ? '‹' : '›'}</span><span>{ROOMS[door.targetRoomId].label}</span>
            </button>
          </div>;
        })}
        <button type="button" className={styles.serviceBeacon} disabled={blocked}
          tabIndex={suspended || !controlInView(room.servicePoint.x, 88) ? -1 : 0}
          data-interior-service={roomId} data-interior-ready={serviceReady}
          style={{ left: room.servicePoint.x, top: room.servicePoint.y, zIndex: Math.round(room.servicePoint.y) - 1 }}
          onClick={() => commandsRef.current.service()} aria-label={`${serviceReady ? '' : 'Approcher : '}${room.serviceLabel}`}>
          <span className={styles.beaconRing} aria-hidden="true" /><span className={styles.beaconLabel}>{serviceReady ? 'E / A · ' : ''}{room.serviceLabel}</span>
        </button>
        {props.rescueRecovery && roomId === 'hangar' && <button type="button" className={styles.serviceBeacon}
          disabled={blocked} tabIndex={suspended || !controlInView(RESCUE_CLAN_ENTRY_R1EE.x, 120) ? -1 : 0}
          data-rescue-recovery-threshold data-recovery-ready={recoveryReady}
          style={{ left: RESCUE_CLAN_ENTRY_R1EE.x, top: RESCUE_CLAN_ENTRY_R1EE.y, zIndex: Math.round(RESCUE_CLAN_ENTRY_R1EE.y) - 1 }}
          onClick={() => recoveryReady ? commandsRef.current.interact() : commandsRef.current.recovery()}
          aria-label={recoveryReady ? 'Embarquer vers ma coque' : 'Marcher au seuil du cotre'}>
          <span className={styles.beaconRing} aria-hidden="true" />
          <span className={styles.beaconLabel}>{recoveryReady ? 'E / A · Embarquer' : 'Seuil du cotre'}</span>
        </button>}
        {marker && <div className={styles.destination} aria-hidden="true" style={{ left: marker.x, top: marker.y }} />}
        <div className={styles.actor} data-interior-hunter data-interior-facing={actor.facing}
          style={{ left: actor.x, top: actor.y, zIndex: Math.round(actor.y) }}>
          <span className={styles.actorShadow} aria-hidden="true" />
          <HunterRigPreview appearance={save.appearance} armorId={save.loadout.armorId}
            weaponIds={save.loadout.weaponIds} gearIds={save.loadout.gearIds} size={actorWidth}
            pose={!suspended && presentation.moving && !reducedMotion ? 'run' : 'idle'}
            phase={reducedMotion ? 0 : presentation.phase} speed={!suspended && presentation.moving ? METRICS.speed : 0} facing={actor.facing}
            style={{ position: 'absolute', left: -actorWidth / 2, top: -actorFootY }} />
          <span className={styles.actorLabel}>TOI</span>
        </div>
      </div>
      <div className={styles.viewportVignette} aria-hidden="true" />
      {roomId === 'hangar' && <span className={styles.berthLabel}>{props.passengerTransport
        ? `${props.passengerTransport.vesselName} · transport du chasseur`
        : rescueArrival ? 'Cotre de secours · chasseur débarqué' : 'Vaisseau personnel · amarré'}</span>}
      {blocked && <div className={styles.suspendedVeil} aria-hidden="true">{presentation.escortFrozen ? 'Sauvegarde du retour attendue' : 'Pont en pause'}</div>}
      <div className={styles.locationTrack} aria-label="Position dans la salle">
        <span>{ROOMS[room.doors[0].targetRoomId].label}</span><div><i style={{ left: `${actor.x / METRICS.width * 100}%` }} /></div><span>{ROOMS[room.doors[1].targetRoomId].label}</span>
      </div>
    </div>
    <div className={styles.controls}>
      <div className={styles.dpad} aria-label="Déplacement tactile">
        {touchButton('up', 'Marcher vers le fond', '↑')}{touchButton('left', 'Marcher à gauche', '←')}
        {touchButton('down', 'Marcher vers l’avant', '↓')}{touchButton('right', 'Marcher à droite', '→')}
      </div>
      <div className={styles.actionGroup}>
        <button type="button" className={styles.interactButton} disabled={blocked || !!presentation.doorTarget || !nearby && !recoveryReady}
          data-interior-interact data-interior-ready={!presentation.doorTarget && (!!nearby || recoveryReady)}
          onClick={() => commandsRef.current.interact()}><span className={styles.keycap}>E / A</span><span>{interactLabel}</span></button>
        <div className={styles.secondaryControls}>
          {props.incidents && <button type="button" disabled={blocked} data-interior-incidents onClick={openIncidentDossier}>I / Y · Dossiers du bord</button>}
          {props.onOperations && <button type="button" disabled={blocked} data-interior-operations
            data-interior-operations-ready={serviceReady} onClick={() => commandsRef.current.operations()}>
            {serviceReady ? (roomId === 'conseil' ? 'R / X · Table holo du clan' : 'R / X · Dossier du poste') : 'R / X · Rejoindre le poste de clan'}
          </button>}
          {props.onOperations && residentCrew.map(npc => <button key={npc.id} type="button" disabled={blocked}
            data-clan-crew-talk={npc.id} data-clan-crew-managed-post={roomId}
            onClick={() => commandsRef.current.operations(npc.id)}>
            {serviceReady ? `Parler à ${npc.name}` : `Rejoindre le poste de ${npc.name}`}
          </button>)}
          <button type="button" disabled={blocked || (!presentation.navigating && !targetRoomId)} data-interior-cancel
            onClick={() => commandsRef.current.cancel()}>Arrêter le trajet</button>
          {!serviceReady && <button type="button" disabled={blocked} data-interior-approach-service onClick={() => commandsRef.current.service()}>
            {roomId === 'hangar' ? props.passengerTransport ? 'Rejoindre le cotre'
              : rescueArrival ? 'Approcher l’accueil du hangar' : 'Rejoindre la passerelle' : 'Approcher l’installation'}</button>}
          {props.rescueRecovery && roomId === 'hangar' && !recoveryReady && <button type="button" disabled={blocked}
            data-recovery-approach onClick={() => commandsRef.current.recovery()}>Marcher au seuil du cotre</button>}
        </div>
      </div>
      <p className={styles.keyHelp}><span>Sol : cliquer pour marcher</span>{props.passengerTransport
        ? <><span>Flèches / ZQSD / WASD · E : consulter le poste ou rejoindre le cotre</span><span>Manette : stick, A : interagir · B : hangar</span></>
        : <><span>Flèches / ZQSD / WASD · E : service · R : dossier du poste · I : incidents</span><span>Manette : stick, A : service · X : dossier · Y : incidents · B : hangar · Start : réglages</span></>}</p>
    </div>
    <p className={styles.status} role="status" aria-live="polite">{suspended ? 'Déplacements suspendus pendant la consultation.' : status}</p>
    {props.supportFacilities && supportObservation && <HuntSupportFacilityPanelV2 key={roomId} controlled={props.supportFacilities}
      observation={supportObservation} suspended={blocked} observe={observeSupportFacilities}
      onApproach={() => commandsRef.current.service()} onNavigate={props.onNavigateTarget} onExit={exitIncidentDossier}
      onOpenChange={setSupportPanelOpenV3} />}
    {props.returnEscort && <ClanShipReturnEscortControls controlled={props.returnEscort} draft={presentation.escort}
      position={{ roomId, x: actor.x, y: actor.y }} suspended={suspended} frozen={presentation.escortFrozen}
      onNavigate={navigateReturnEscort} onCommand={command => commandsRef.current.escort(command)}
      onRetry={() => commandsRef.current.retryEscort()} onExit={exitIncidentDossier} />}
    {props.companions && <CompanionResidencePanel controlled={props.companions} site="clan" suspended={suspended} stationId={serviceReady ? roomId : null}
      observe={observeCompanions} onNavigate={target => { if (ROOM_ORDER.includes(target as ClanShipRoomId)) props.onNavigateTarget(target as ClanShipRoomId); }} />}
    {props.incidents && <ClanShipIncidentPanel controlled={props.incidents} suspended={suspended} position={{ roomId, x: actor.x, y: actor.y }}
      observe={observeIncidents} onNavigate={navigateIncident} onExit={exitIncidentDossier} />}
  </section>;
}

interface AlphaArt {
  src: string; sourceWidth: number; sourceHeight: number;
  alphaBounds: { x: number; y: number; width: number; height: number };
}

/** Size the visible silhouette, preserving the source bitmap's exact ratio. */
function NativeArt({ asset, x, y, width, height, className }: {
  asset: AlphaArt; x: number; y: number; width: number; height: number; className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const bounds = asset.alphaBounds;
  const scale = Math.min(width / bounds.width, height / bounds.height);
  return <span className={className} aria-hidden="true" data-interior-art={asset.src} data-art-unavailable={failed || undefined}
    style={{ position: 'absolute', left: x - bounds.width * scale / 2, top: y - bounds.height * scale, width: bounds.width * scale, height: bounds.height * scale, pointerEvents: 'none' }}>
    {!failed && <img src={asset.src} alt="" draggable={false} decoding="async" onError={() => setFailed(true)}
      style={{ position: 'absolute', left: -bounds.x * scale, top: -bounds.y * scale, width: asset.sourceWidth * scale, height: asset.sourceHeight * scale, maxWidth: 'none' }} />}
  </span>;
}

const FIXTURE_ART = {
  console: SHIP_LEVEL_ART.navigationConsole, rack: SHIP_LEVEL_ART_V22.armoryRack,
  bed: SHIP_LEVEL_ART_V22.medbayBed, terminal: SHIP_LEVEL_ART_V22.archiveTerminal, forge: SHIP_LEVEL_ART_V22.forgeStation,
  'aviary-perch': huntSupportFacilityArtV2('aviary-perch'),
  'aviary-care-station': huntSupportFacilityArtV2('aviary-care-station'),
  'drone-workbench': huntSupportFacilityArtV2('drone-workbench'),
  'drone-charge-cradle': huntSupportFacilityArtV2('drone-charge-cradle'),
};
// Dedicated clan fixtures replace only their matching instances. A council
// holotable must not silently turn every berth/trophy console into that table.
const CLAN_FIXTURE_ART: Partial<Record<string, AlphaArt>> = {
  'council-table': clanPropManifest.assets['council-table'],
  'armory-rack': clanPropManifest.assets['armory-rack'],
  'medical-bed': clanPropManifest.assets['medical-bed'],
  'archive-terminal': clanPropManifest.assets['archive-terminal'],
  'training-station': clanPropManifest.assets['training-station'],
  'berth-console': clanPropManifest.assets['berth-console'],
  'trophy-workbench': clanPropManifest.assets['trophy-workbench'],
  'armory-forge': clanPropManifest.assets['armory-forge'],
};
const Fixture = memo(function Fixture({ fixture }: { fixture: ClanShipInteriorFixture }) {
  return <div className={styles.fixture} data-interior-fixture={fixture.id} style={{ left: fixture.x, top: fixture.y, zIndex: Math.round(fixture.y) }}>
    <span className={styles.fixtureShadow} style={{ width: fixture.footprint.width, height: fixture.footprint.height }} />
    <NativeArt asset={CLAN_FIXTURE_ART[fixture.id] ?? FIXTURE_ART[fixture.art]} x={0} y={0} width={fixture.width} height={fixture.height} />
    {fixture.id === 'council-table' && <svg className={styles.holoProjection} viewBox="0 0 560 280" aria-hidden="true" data-clan-holo-projection>
      <ellipse cx="280" cy="195" rx="240" ry="62" /><ellipse cx="280" cy="150" rx="195" ry="54" />
      <path d="M40 195 280 22 520 195M95 150 280 245 475 150M280 22V245M75 195H485" />
      <circle cx="280" cy="112" r="58" /><ellipse cx="280" cy="112" rx="58" ry="19" />
      <ellipse cx="280" cy="112" rx="21" ry="58" />
      <path d="m127 142 24-12-5 20-19-8m275-55 20-9-6 20-14-11M330 198l16-17 5 21-21-4" />
      <text x="40" y="264">CONSEIL · OPÉRATIONS DU CLAN</text>
    </svg>}
  </div>;
});

const RoomScenery = memo(function RoomScenery({ roomId, personalShipId, personalShipPresent = true, transportName, sealIncident = false, relayIncident = false }: {
  roomId: ClanShipRoomId; personalShipId: ShipId; personalShipPresent?: boolean; transportName?: string; sealIncident?: boolean; relayIncident?: boolean;
}) {
  const [backgroundFailed, setBackgroundFailed] = useState(false);
  const [shipFailed, setShipFailed] = useState(false);
  const room = ROOMS[roomId];
  const facilityBackground = roomId === 'voliere' ? huntSupportFacilityArtV2('aviary-room')
    : roomId === 'reconnaissance' ? huntSupportFacilityArtV2('drone-bay-room') : null;
  return <>
    <div className={styles.background} aria-hidden="true" data-original-facility={facilityBackground ? roomId : undefined}
      data-art-unavailable={facilityBackground && backgroundFailed || undefined}>
      <img src={facilityBackground?.src ?? (backgroundFailed ? SHIP_LEVEL_ART.wallMachinery.src : `/game/clan-ship/interiors/${roomId}-v1.webp`)}
        alt="" draggable={false} decoding="async" data-interior-background={roomId}
        hidden={!!facilityBackground && backgroundFailed}
        onError={() => { if (!backgroundFailed) setBackgroundFailed(true); }} />
      <div className={styles.backgroundGrade} />
    </div>
    {roomId === 'hangar' && personalShipPresent && !transportName && <div className={styles.personalShip} data-interior-personal-ship={personalShipId}>
      {!shipFailed && <img src={shipProfileAssetPath(personalShipId)} alt={shipForId(personalShipId).name} draggable={false} onError={() => setShipFailed(true)} />}
      <span className={styles.berthLight} aria-hidden="true" />
    </div>}
    {roomId === 'hangar' && transportName && <div className={styles.personalShip} data-interior-rescue-cutter>
      <svg viewBox="0 0 640 300" width="100%" height="100%" role="img" aria-label={transportName}>
        <title>{`${transportName} — silhouette tactique originale`}</title>
        <path d="M82 182L202 90H438L558 182 456 212H184Z" fill="#3e6260" stroke="#a3c4b8" strokeWidth="6" />
        <path d="M236 90L275 48H365L404 90 386 210H254Z" fill="#547b75" stroke="#b8d7c6" strokeWidth="5" />
        <path d="M278 85H362L347 116H293Z" fill="#d4b366" stroke="#efe0ae" strokeWidth="4" />
        <path d="M176 174H232M408 174H464" stroke="#8edacb" strokeWidth="12" strokeLinecap="round" />
        <path d="M288 162H352V208H288Z" fill="#152b2a" stroke="#c6d6c6" strokeWidth="4" />
        <path d="M126 224H514" stroke="#6e9a80" strokeWidth="8" strokeLinecap="round" />
      </svg>
      <span className={styles.berthLight} aria-hidden="true" />
    </div>}
    {roomId === 'entrainement' && <div className={styles.trainingCircle} aria-hidden="true" />}
    {room.fixtures.filter(fixture => !(sealIncident && fixture.id === 'berth-terminal') && !(relayIncident && fixture.id === 'council-terminal'))
      .map(fixture => <Fixture key={fixture.id} fixture={fixture} />)}
    <div className={styles.floorEdge} aria-hidden="true" />
  </>;
});
