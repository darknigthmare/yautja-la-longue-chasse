'use client';

import { canopyFlightEnabledV262, canopyAirborneV262, canopyGroundClearanceV262, canopyLaunchActionV262, canopyLaunchSitesV262 } from './systems/homeworldCanopyFlightV262';
import { canopyCarryActionV262, canopyIsCarriedV262 } from './systems/homeworldCanopyCarryV262';
import { canopyCarryBackBlockedV262 } from './systems/homeworldCanopyCarryEquipmentV262';
import { canopyCarryEquipmentV265 } from './systems/homeworldCanopyCarryEquipmentV265';
import { canopyCarryGuidanceV265 } from './systems/homeworldCanopyCarryGuidanceV265';
import { CANOPY_TRAINING_V262, canopyTrainingInputV262 } from './systems/mobility/canopyTrainingV262';
import { needsCompanionResumeV251 } from './systems/homeworldCompanionResumeV251';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { pageActivitySnapshotV94, serverPageActivityV94, subscribePageActivityV94 } from './systems/pageActivityV94';
import { mobilityDefinition, type MobilityLevels } from './systems/mobility/catalogue';
import { MobilityHeldControls } from './systems/mobility/controls';
import {
  OPEN_REGIONS_V225, OPEN_WORLD_V225, openConvoysForV231, openHerdsForV231, openRegionsForV231,
  recordTravelInputV231, OPEN_TRAVEL_MAX_TICKS_V227, OPEN_TRAVEL_WARNING_TICKS_V231,
  type OpenTravelInputV232, type OpenTravelSegmentV227, type OpenTravelSetupV227,
  createOpenWorldV225, openWorldTakeMessageV225,
  traversalMobilityActionV238, traversalTransportResourcesV238,
  regionAtV225, stepOpenWorldV225, type OpenCompanionV225, type OpenConvoyIdV225, type OpenEventV225, type OpenWorldStateV225,
} from './systems/homeworldOpenWorldV225';
import type { HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import type { HoundOrderIdV147 } from './systems/huntingHoundsV147';
import { drawTraversalMapV231, drawTraversalWorldV231, traversalDistrictNameV231, traversalInteractionHintV232, traversalWaypointAtMapV232, type TraversalViewV231, type TraversalWaypointV231 } from './homeworldTraversalRendererV231';
import { explorationSitesV232, explorationProgressV232 } from './systems/homeworldExplorationV232';
import { explorationKnowledgeV240, explorationFeedbackV240, explorationFeedbackLabelV240, EXPLORATION_FEEDBACK_TICKS_V240, type ExplorationFeedbackV240 } from './systems/homeworldExplorationKnowledgeV240';
import { regionDistrictsV231, terrainDistrictApproachV231 } from './systems/homeworldTerrainV231';
import type { TraversalResumeV236 } from './systems/homeworldTraversalCheckpointV236';
import { advanceNavigationCacheV263, EMPTY_NAVIGATION_CACHE_V263, isCurrentNavigationV263 as isCurrentNavigation, navigationProgressV263 as navigationProgress } from './systems/homeworldNavigationCacheV263';
import { cloneTraversalNavigationIntentV239, type TraversalNavigationIntentV239 } from './systems/homeworldTraversalNavigationIntentV239';
import { roadNetworkAtV237, roadNetworkRoutesV237, roadNetworkMidpointV237, ROAD_NETWORK_STYLES_V237 } from './systems/homeworldRoadNetworkV237';
import { parkedTransportWaypointV238 } from './systems/homeworldTraversalTransportGuidanceV238';
import { activeInstanceZoneV241, instanceEntrancesV241, instanceInteractionV241, instanceZoneMetadataV241, instanceZoneV241 } from './systems/homeworldInstancesV241';
import { advanceInstanceRouteV241, cloneInstanceNavigationIntentV241, planInstanceRouteV241, type InstanceNavigationIntentV241, type InstanceWaypointV241, type InstanceRouteV241 } from './systems/homeworldInstanceNavigationV241';
import { instanceAssetsStateV241, releaseInstanceAssetsV241, requestInstanceAssetsV241, retryInstanceAssetsV241, subscribeInstanceAssetsV241 } from './homeworldInstanceAssetsV241';
import HomeworldInstancePanelV241 from './HomeworldInstancePanelV241';
import { eliteAccessV242, type HuntsSetupV242 } from './systems/homeworldHuntsV242';
import type { HuntContentSetupV243 } from './systems/homeworldHuntDiscoveryV243';
import { huntContentHintForWorldV243 } from './systems/homeworldHuntContentIntegrationV243';
import { HomeworldHuntDiscoveryPanelV243, HomeworldHuntDiscoveryHudV243 } from './HomeworldHuntDiscoveryPanelV243';
import HomeworldQuestPanelV244, { HomeworldQuestHudV244 } from './HomeworldQuestPanelV244';
import { questInteractionForWorldV244, type RegionalQuestSetupV244, type RegionalQuestSiteV244 } from './systems/homeworldQuestsV244';
import { releaseQuestContactAssetsV245 } from './homeworldQuestRendererV245';
import HomeworldQuestPanelV245, { HomeworldQuestHudV245, HomeworldQuestSpeechV245 } from './HomeworldQuestPanelV245';
import { questInteractionForWorldV245, questEncounterForWorldV245, type RegionalQuestSetupV245, type RegionalQuestSiteV245 } from './systems/homeworldQuestsV245';
import { huntReturnSecuredV242 } from './systems/homeworldHuntCampaignV242';
import { eliteZoneV242, eliteRoadAtV242 } from './systems/homeworldEliteZonesV242';
import { huntAssetsStateV242, requestHuntAssetsV242, releaseHuntAssetsV242, retryHuntAssetsV242, subscribeHuntAssetsV242 } from './homeworldHuntAssetsV242';
import { HomeworldHuntHudV242, HomeworldHuntJournalV242 } from './HomeworldHuntPanelV242';
import styles from './HomeworldOpenWorldV231.module.css';

const KEYMAP: Record<string, ('forward' | 'reverse' | 'left' | 'right' | 'brake' | 'boost' | 'interact')[]> = {
  ArrowUp: ['forward'], KeyW: ['forward'], KeyZ: ['forward'], ArrowDown: ['reverse'], KeyS: ['reverse'],
  ArrowLeft: ['left'], KeyA: ['left'], KeyQ: ['left'], ArrowRight: ['right'], KeyD: ['right'],
  Space: ['brake'], ShiftLeft: ['boost'], ShiftRight: ['boost'], KeyE: ['interact'], Enter: ['interact'],
};
type TraversalHoundOrder = Exclude<HoundOrderIdV147, 'signature'>;
const HOUND_KEYS: Record<string, TraversalHoundOrder> = { Digit1: 'recall', Digit2: 'track', Digit3: 'drive', Digit4: 'attack' };
type HuntAction = 'melee' | 'ranged' | 'dodge';
const HUNT_KEYS: Readonly<Record<string, HuntAction>> = { KeyX: 'melee', KeyC: 'ranged', KeyV: 'dodge' };
const EMPTY_DISCOVERIES: readonly string[] = [];
const SITE_KINDS = { camp: 'Halte', vista: 'Panorama', cache: 'Cache', archive: 'Mémoire du clan' } as const;
const HOUND_ORDERS = [['recall', 'Rappeler'], ['track', 'Pister'], ['drive', 'Rabattre'], ['attack', 'Attaquer']] as const;
const ROAD_LEGEND = [
  { kind: 'vehicle-road', title: 'Voie large', description: 'À pied, véhicule et monture', modes: ['foot', 'vehicle', 'mount'] },
  { kind: 'foot-trail', title: 'Sentier étroit', description: 'À pied uniquement', modes: ['foot'] },
  { kind: 'mount-pass', title: 'Passage de monture', description: 'Monture uniquement', modes: ['mount'] },
  { kind: 'unmarked', title: 'Traversée sans trace', description: 'Sol naturel · pointillés sur la carte', modes: ['foot', 'vehicle', 'mount'] },
] as const;
const TRAVEL_MODE_NAMES = { foot: 'à pied', vehicle: 'en véhicule', mount: 'en monture' } as const;
function FieldSiteSymbol({ kind }: { kind: keyof typeof SITE_KINDS }) {
  return <svg viewBox="-16 -16 32 32" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    {kind === 'camp' ? <><path d="M0 -11.5 L10 8 L-10 8 Z" /><path d="M0 1 V8" /></>
      : kind === 'vista' ? <><ellipse rx="13" ry="8" /><circle r="3" /></>
      : kind === 'cache' ? <><rect x="-11.5" y="-8" width="23" height="16" /><path d="M-11.5 -1.8 H11.5" /></>
      : <><path d="M-6.5 10 H6.5 V-6 L0 -11.5 L-6.5 -6 Z" /><path d="M0 -4 V6" /></>}
  </svg>;
}

export interface OpenWorldExitV225 { visited: HomeworldRegionIdV68[]; delivered: OpenConvoyIdV225 | null; condition: number; energy: number; distance: number; houndKills: number;
  /** V227 : relevé à rejouer par le registre (engin ou monture), prises et lieux découverts. */
  completedAt: string; segments: OpenTravelSegmentV227[]; setup: OpenTravelSetupV227; kills: number; discovered: string[]; returnReason?: "duration" | "commands"; runId?: string;
  /** Navigation is presentation metadata; the recorded commands remain the only simulation authority. */
  navigationV239?: TraversalNavigationIntentV239;
  navigationV241?: InstanceNavigationIntentV241 | null }

export type OpenTravelCommitResultV229 = { status: 'accepted' | 'already-settled' }
  | { status: 'gate-refused' | 'write-refused'; message: string };
interface PendingOpenWorldExitV225 { regionId: HomeworldRegionIdV68 | null; exit: OpenWorldExitV225; message: string }

/**
 * V225 · Traversée du monde natal : conduite ou monte libre de la capitale aux dix régions, sentiers de
 * frontière, convois réels, chien et recrues qui suivent. Les portes ouvrent la région par onEnterRegion.
 */
export default function HomeworldOpenWorldV225({ net = false, mountBond = 0, modelId, isMount = false, levels, energy, condition, companions, convoy, expeditions, suspended = false, onEnterRegion, onExit, initialState, knownDiscoveries = EMPTY_DISCOVERIES, immersive = false, runId, resume: restored, onCheckpoint, huntsSetupV242, huntContentSetupV243, questSetupV244, questSetupV245, playerVisualV246, companionArtV251, canopyTrainingV262 = false, canopyEquipmentVersionV265 }: {
  net?: boolean; mountBond?: number; modelId: string; isMount?: boolean; levels?: MobilityLevels; energy?: number; condition?: number; companions: OpenCompanionV225[];
  convoy?: OpenConvoyIdV225; expeditions: Readonly<Record<string, unknown>>; suspended?: boolean;
  onEnterRegion: (regionId: HomeworldRegionIdV68, exit: OpenWorldExitV225) => boolean | OpenTravelCommitResultV229; onExit: (exit: OpenWorldExitV225) => boolean | void | OpenTravelCommitResultV229;
  initialState?: OpenWorldStateV225;
  /** Previous expeditions inform the journal; they never seed a replay or its rewards. */
  knownDiscoveries?: readonly string[]; immersive?: boolean;
  runId?: string; resume?: TraversalResumeV236; onCheckpoint?: (exit: OpenWorldExitV225) => boolean;
  huntsSetupV242?: HuntsSetupV242;
  huntContentSetupV243?: HuntContentSetupV243;
  questSetupV244?: RegionalQuestSetupV244;
  questSetupV245?: RegionalQuestSetupV245;
  playerVisualV246?: TraversalViewV231['playerVisualV246'];
  companionArtV251?: TraversalViewV231['companionArtV251'];
  /** Explicit lesson-only input boundary; ordinary departures retain every control. */
  canopyTrainingV262?: boolean;
  /** Explicit new-departure policy; restored records retain their original equipment check. */
  canopyEquipmentVersionV265?: 265;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const host = useRef<HTMLElement>(null);
  const pageActive = useSyncExternalStore(subscribePageActivityV94, pageActivitySnapshotV94, serverPageActivityV94);
  const [menuOpen, setMenuOpen] = useState(false);
  const [checkpointFailed, setCheckpointFailed] = useState(false);
  const [returnFailed, setReturnFailed] = useState(false);
  const [lastCheckpointTick, setLastCheckpointTick] = useState<number | null>(restored ? restored.state.tick : null);
  const [mapOpen, setMapOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const coversViewport = immersive || expanded;
  const [mapTab, setMapTab] = useState<'atlas' | 'journal'>('atlas');
  const [mapRegion, setMapRegion] = useState<HomeworldRegionIdV68 | null>(null);
  const [zoom, setZoom] = useState(1);
  const viewRef = useRef<TraversalViewV231>({ zoom: 1 });
  const mapRef = useRef<HTMLCanvasElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  // Recovery owns its dialog even if Escape and an asynchronous failure arrive
  // in the same render. A stale shortcut must never hide a paused failed outing.
  const recoveryOpen = checkpointFailed || returnFailed;
  const showMap = mapOpen && !recoveryOpen;
  const dialogOpen = menuOpen || mapOpen || recoveryOpen;
  const newEquipmentPolicyV265 = !restored && !initialState && canopyEquipmentVersionV265 === 265 && modelId === 'canopy_glider' && !isMount;
  const [initial] = useState<OpenWorldStateV225>(() => restored?.state ?? initialState ?? createOpenWorldV225(modelId, { canopyFlightVersion: 264, canopyCarryVersion: 262,
    canopyCarryBackBlockedV262: playerVisualV246 ? newEquipmentPolicyV265
      ? canopyCarryEquipmentV265(playerVisualV246.appearance, playerVisualV246.weaponIds).blocked
      : canopyCarryBackBlockedV262(playerVisualV246.appearance, playerVisualV246.weaponIds) : false, isMount, energy, condition, companions, convoy, expeditions, net, mountBond, rulesVersion: 2, companionMotionVersion: 246, worldVersion: 231, explorationVersion: 232, roadNetworkVersion: 237, traversalMobilityVersion: 238, instancesVersion: 241,
    ...(huntsSetupV242 ? { huntsVersion: 242, huntsSetupV242 } : {}),
    ...(huntsSetupV242 && huntContentSetupV243 ? { huntContentVersion: 243, huntContentSetupV243 } : {}),
    ...(huntsSetupV242 && questSetupV245 ? { questVersion: 245, questSetupV245 } : huntsSetupV242 && questSetupV244 ? { questVersion: 244, questSetupV244 } : {}) }));
  const [intent, setIntent] = useState<TraversalNavigationIntentV239>(() => {
    const saved = restored?.navigationV239;
    const pickup = saved?.target?.canopyPickupV265 && initial.mobilityV238?.parked ? canopyCarryActionV262(initial).point : null;
    const target = saved?.target?.canopyPickupV265 ? pickup ? { ...saved.target, ...pickup } : null
      : saved?.target?.transportId ? parkedTransportWaypointV238(initial) ?? saved.interrupted : saved?.target ?? null;
    return cloneTraversalNavigationIntentV239({ version: 239, target,
      interrupted: target?.transportId ? saved?.interrupted ?? null : null });
  });
  const intentRef = useRef(intent);
  const waypoint = intent.target;
  const stateRef = useRef<OpenWorldStateV225>(initial);
  const controls = useRef(new MobilityHeldControls());
  const pendingHoundOrder = useRef<TraversalHoundOrder | undefined>(undefined);
  // Discrete actions survive a press/release between two simulation frames.
  const pendingInteract = useRef(false);
  const pendingMobility = useRef(false);
  const pendingCanopyLaunchV262 = useRef(false);
  const pendingCanopyCarryV262 = useRef(false);
  const pendingQuestChoice = useRef<1 | 2 | undefined>(undefined);
  const heldHuntKeys = useRef(new Set<string>());
  const pendingHuntActions = useRef(new Set<HuntAction>());
  const clearHuntControls = useCallback(() => { heldHuntKeys.current.clear(); pendingHuntActions.current.clear(); pendingQuestChoice.current = undefined; }, []);
  const [hud, setHud] = useState(initial);
  const activeZone = activeInstanceZoneV241(hud);
  const instanceAssets = useSyncExternalStore(subscribeInstanceAssetsV241, instanceAssetsStateV241, instanceAssetsStateV241);
  const huntAssets = useSyncExternalStore(subscribeHuntAssetsV242, huntAssetsStateV242, huntAssetsStateV242);
  const combatZone = hud.huntsVersion === 242 && activeZone?.region && (activeZone.kind === 'cave' || activeZone.kind === 'elite-wilds') ? activeZone : null;
  const waitingForInstance = !!activeZone && (instanceAssets.zoneId !== activeZone.id || instanceAssets.status !== 'ready'
    || !!combatZone && (huntAssets.region !== combatZone.region || huntAssets.status !== 'ready'));
  const assetError = instanceAssets.status === 'error' || !!combatZone && huntAssets.status === 'error';
  const paused = suspended || !pageActive || dialogOpen || waitingForInstance;
  const holdDiscoveryExamination = useCallback((held: boolean) => {
    if (!held) { controls.current.release('discovery-examination'); return; }
    if (paused || !pageActivitySnapshotV94()) return;
    // Keep button focus so Enter/Space key-up and blur can release this source.
    controls.current.press('discovery-examination', ['interact']);
  }, [paused]);
  const [localIntent, setLocalIntent] = useState<InstanceNavigationIntentV241 | null>(() => cloneInstanceNavigationIntentV241(restored?.navigationV241));
  const localIntentRef = useRef(localIntent);
  const localWaypoint = activeZone && localIntent?.zoneId === activeZone.id ? localIntent.target : null;
  const [localRoute, setLocalRoute] = useState<InstanceRouteV241 | null>(() => {
    const zone = activeInstanceZoneV241(initial), saved = cloneInstanceNavigationIntentV241(restored?.navigationV241);
    return zone && saved?.zoneId === zone.id && saved.target ? planInstanceRouteV241(zone.id, initial, saved.target, initial.mode === 'foot' ? 12 : 22, initial.mode) : null;
  });
  const localRouteRef = useRef(localRoute);
  const localReplanTick = useRef(initial.tick);
  const localProgress = localRoute && activeZone ? advanceInstanceRouteV241(localRoute, hud, activeZone.id) : null;
  const localDisplayRoute = localRoute && localProgress ? { ...localRoute, distance: localProgress.distance,
    message: localProgress.message, status: localProgress.status === 'arrived' ? 'arrived' as const : localRoute.status } : localRoute;
  const [feed, setFeed] = useState<string[]>([]);
  // A local confirmation belongs to the accepted live step, never to a restored snapshot.
  const [fieldFeedback, setFieldFeedback] = useState<ExplorationFeedbackV240 | null>(null);
  const region = activeZone ? activeZone.region ? openRegionsForV231(hud).find(candidate => candidate.id === activeZone.region) : null : regionAtV225(hud);
  const selectedRegion = mapRegion ?? region?.id ?? 'first-city-ruins';
  const def = mobilityDefinition(modelId);
  const [startingTicks] = useState(() => restored?.segments.reduce((total, segment) => total + segment[3], 0) ?? 0);
  const [initialSegments] = useState(() => restored?.segments.map(segment => [...segment] as OpenTravelSegmentV227) ?? []);
  const segments = useRef<OpenTravelSegmentV227[]>(initialSegments);
  const recordedTicks = useRef(startingTicks);
  const completed = useRef(false);
  const pendingExitRef = useRef<PendingOpenWorldExitV225 | null>(null);
  const gateAttemptRef = useRef<HomeworldRegionIdV68 | null>(null);
  const checkpointTick = useRef(initial.tick);
  const checkpointCallback = useRef(onCheckpoint);
  const exitCallback = useRef(onExit);
  const regionCallback = useRef(onEnterRegion);
  // Publish callbacks after commit and before the next animation frame. An
  // abandoned render cannot change the live outing writer.
  useLayoutEffect(() => {
    checkpointCallback.current = onCheckpoint;
    exitCallback.current = onExit;
    regionCallback.current = onEnterRegion;
  }, [onCheckpoint, onExit, onEnterRegion]);
  const [sessionRunId] = useState(restored?.runId ?? runId);
  const [setup] = useState<OpenTravelSetupV227>(() => restored?.setup ?? ({ worldVersion: initial.worldVersion ?? 225, explorationVersion: initial.explorationVersion,
    ...(initial.companionMotionVersion === 246 ? { companionMotionVersion: 246 as const } : {}),
    ...(initial.roadNetworkVersion === 237 ? { roadNetworkVersion: 237 as const } : {}),
    ...(initial.traversalMobilityVersion === 238 ? { traversalMobilityVersion: 238 as const } : {}),
    ...((initial.canopyFlightVersion === 262 || initial.canopyFlightVersion === 263 || initial.canopyFlightVersion === 264) ? { canopyFlightVersion: initial.canopyFlightVersion } : {}),
    ...(initial.canopyCarryVersion === 262 ? { canopyCarryVersion: 262 as const,
      ...(newEquipmentPolicyV265 ? { canopyEquipmentVersionV265: 265 as const } : {}),
      canopyCarryBackBlockedV262: !!initial.canopyCarryV262?.backBlocked } : {}),
    ...(initial.instancesVersion === 241 ? { instancesVersion: 241 as const } : {}),
    ...(initial.huntsVersion === 242 && initial.huntsV242 ? { huntsVersion: 242 as const, huntsSetupV242: initial.huntsV242.progression } : {}),
    ...(initial.huntContentVersion === 243 && initial.huntContentV243 ? { huntContentVersion: 243 as const, huntContentSetupV243: initial.huntContentV243.setup } : {}),
    ...(initial.questVersion === 244 && initial.questsV244 ? { questVersion: 244 as const, questSetupV244: initial.questsV244.setup } : {}),
    ...(initial.questVersion === 245 && initial.questsV245 ? { questVersion: 245 as const, questSetupV245: initial.questsV245.setup } : {}),
    companions, convoy: convoy ?? null, expeditions: Object.keys(expeditions).filter(k => expeditions[k]), net, mountBond,
    ...(initial.rulesVersion === 2 ? { rulesVersion: 2 as const } : {}) }));
  const discoveries = useMemo(() => [...new Set([...knownDiscoveries, ...hud.discovered])], [knownDiscoveries, hud.discovered]);
  const knowledge = useMemo(() => explorationKnowledgeV240(hud, knownDiscoveries), [hud, knownDiscoveries]);
  const [navigationCache, setNavigationCache] = useState(() =>
    advanceNavigationCacheV263(EMPTY_NAVIGATION_CACHE_V263, initial, intent.target, !!activeInstanceZoneV241(initial), setup.canopyEquipmentVersionV265, 266));
  const navigationCacheRef = useRef(navigationCache);
  const navigation = navigationCache.route;
  const updateNavigation = useCallback((state: OpenWorldStateV225, target: TraversalWaypointV231 | null) => {
    const next = advanceNavigationCacheV263(navigationCacheRef.current, state, target, !!activeInstanceZoneV241(state), setup.canopyEquipmentVersionV265, 266);
    if (next !== navigationCacheRef.current) {
      navigationCacheRef.current = next; setNavigationCache(next);
    }
  }, [setup.canopyEquipmentVersionV265]);
  const routeProgress = useMemo(() => navigation && (navigation.status === 'ready' || navigation.status === 'arrived')
    ? navigationProgress(navigation, hud, navigationCache.canopyRouteV266) : null, [navigation, hud, navigationCache.canopyRouteV266]);
  const summary = useCallback((s: OpenWorldStateV225): OpenWorldExitV225 => {
    const transport = traversalTransportResourcesV238(s);
    return { completedAt: new Date().toISOString(), visited: [...s.visited], delivered: s.convoy?.delivered ? s.convoy.id : null,
      condition: transport.condition, energy: transport.energy, distance: transport.distance, houndKills: s.hound?.down.length ?? 0,
      segments: segments.current.map(x => [...x] as OpenTravelSegmentV227), setup, kills: s.kills, discovered: s.discovered,
      navigationV239: cloneTraversalNavigationIntentV239(intentRef.current),
      navigationV241: cloneInstanceNavigationIntentV241(localIntentRef.current),
      ...(sessionRunId ? { runId: sessionRunId } : {}) };
  }, [setup, sessionRunId]);
  const push = (line: string) => setFeed(f => f[0] === line ? f : [line, ...f].slice(0, 5));
  const preserve = useCallback((reportFailure = true) => {
    if (completed.current || !checkpointCallback.current) return true;
    let ok = false;
    try { ok = checkpointCallback.current(summary(stateRef.current)); } catch { /* Keep the live outing available for retry. */ }
    if (ok) {
      checkpointTick.current = stateRef.current.tick;
      if (reportFailure) { setLastCheckpointTick(stateRef.current.tick); setCheckpointFailed(false); }
    } else if (reportFailure) {
      controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; pendingHoundOrder.current = undefined;
      setHud(stateRef.current); setCheckpointFailed(true); setMenuOpen(true); setMapOpen(false);
    }
    return ok;
  }, [summary, clearHuntControls]);
  const chooseWaypoint = (next: TraversalWaypointV231 | null) => {
    const previous = intentRef.current;
    const chosen = cloneTraversalNavigationIntentV239({ version: 239, target: next,
      interrupted: next?.transportId ? previous.target?.transportId ? previous.interrupted : previous.target : null });
    intentRef.current = chosen; setIntent(chosen); updateNavigation(stateRef.current, chosen.target);
    // Choosing or clearing a destination while the map is paused must survive a reload at the same tick.
    preserve();
  };
  const chooseLocalWaypoint = (target: InstanceWaypointV241 | null) => {
    const zone = activeInstanceZoneV241(stateRef.current); if (!zone) return;
    const next = cloneInstanceNavigationIntentV241({ zoneId: zone.id, target });
    if (!next) return;
    const route = next.target ? planInstanceRouteV241(zone.id, stateRef.current, next.target, stateRef.current.mode === 'foot' ? 12 : 22, stateRef.current.mode) : null;
    localRouteRef.current = route; localReplanTick.current = stateRef.current.tick; setLocalRoute(route);
    localIntentRef.current = next; setLocalIntent(next); preserve();
  };
  const guideQuest = (target: Pick<RegionalQuestSiteV244 | RegionalQuestSiteV245, 'zoneId' | 'label' | 'x' | 'y'>) => {
    const zone = activeInstanceZoneV241(stateRef.current);
    if (zone?.id === target.zoneId) { chooseLocalWaypoint(target); return; }
    if (zone) {
      const targetZone = target.zoneId ? instanceZoneV241(target.zoneId) : null;
      const portal = zone.portals.find(item => item.targetZoneId === target.zoneId)
        ?? (targetZone?.complexId === zone.complexId
          ? zone.portals.find(item => item.kind === (targetZone.level < zone.level ? 'stairs-down' : 'stairs-up'))
          : zone.portals.find(item => item.kind === 'exit') ?? zone.portals.find(item => item.kind === 'stairs-up'));
      if (portal) chooseLocalWaypoint({ x: portal.x, y: portal.y, label: portal.label });
      return;
    }
    if (!target.zoneId) { chooseWaypoint({ x: target.x, y: target.y, label: target.label }); return; }
    const targetZone = instanceZoneV241(target.zoneId);
    const entrance = instanceEntrancesV241(stateRef.current).find(item => item.id === targetZone?.complexId);
    if (entrance) chooseWaypoint({ x: entrance.x, y: entrance.y, label: entrance.label });
  };
  const attemptExit = (regionId: HomeworldRegionIdV68 | null, exit: OpenWorldExitV225): boolean => {
    if (completed.current) return true;
    if (!preserve()) return false;
    completed.current = true;
    let result: boolean | void | OpenTravelCommitResultV229 = false;
    try { result = regionId === null ? exitCallback.current(exit) : regionCallback.current(regionId, exit); }
    catch { result = { status: 'write-refused', message: 'Le retour n’a pas pu être confirmé. Le relevé reste disponible.' }; }
    const accepted = result === true || regionId === null && result === undefined ||
      typeof result === 'object' && (result.status === 'accepted' || result.status === 'already-settled');
    if (accepted) { pendingExitRef.current = null; setReturnFailed(false); return true; }
    completed.current = false;
    if (typeof result === 'object' && result.status === 'gate-refused' || regionId !== null && result === false) {
      pendingExitRef.current = null;
      push(typeof result === 'object' && 'message' in result ? result.message : 'Accès refusé à cette région.');
      return false;
    }
    const message = typeof result === 'object' && 'message' in result ? result.message : 'Le retour n’est pas encore confirmé. Réessaie avec le même relevé.';
    pendingExitRef.current = { regionId, exit, message };
    push(message); setReturnFailed(true); setMenuOpen(true); setMapOpen(false);
    controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; pendingHoundOrder.current = undefined;
    return false;
  };
  const requestReturn = (reason?: OpenWorldExitV225['returnReason']) => {
    const pending = pendingExitRef.current;
    attemptExit(pending?.regionId ?? null, pending?.exit ?? { ...summary(stateRef.current), ...(reason ? { returnReason: reason } : {}) });
  };

  useEffect(() => {
    if (activeZone) requestInstanceAssetsV241(activeZone.id, activeZone.kind);
    else releaseInstanceAssetsV241();
    if (combatZone?.region) requestHuntAssetsV242(combatZone.region); else releaseHuntAssetsV242();
  }, [activeZone, combatZone]);

  useEffect(() => () => { releaseInstanceAssetsV241(); releaseHuntAssetsV242(); releaseQuestContactAssetsV245(); }, []);
  useEffect(() => { releaseQuestContactAssetsV245(); }, [activeZone?.id]);

  useEffect(() => {
    const hidden = () => { if (document.visibilityState === 'hidden') preserve(false); };
    const pagehide = () => preserve(false);
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', pagehide);
    return () => { document.removeEventListener('visibilitychange', hidden); window.removeEventListener('pagehide', pagehide); preserve(false); };
  // The recorder and latest callback live in refs; the initial setup belongs to this outing.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const route = navigation && (navigation.status === 'ready' || navigation.status === 'arrived') && routeProgress?.status !== 'off-network' ? navigation.points : [];
    const stage = navigation && isCurrentNavigation(navigation) ? navigation.multimodalV239 : undefined;
    const next = routeProgress?.status === 'ready' && routeProgress.next ? { ...routeProgress.next, distance: routeProgress.distance }
      : routeProgress?.status === 'arrived' && stage ? { ...stage.transfer, distance: 0 } : null;
    const transferV239 = stage && route.length ? { ...stage.transfer, footRoute: stage.footRoute.points } : undefined;
    const explorationV240 = knowledge ? { knowledge, focusRegion: selectedRegion, feedback: fieldFeedback } : undefined;
    const instancesV241 = activeZone ? { zoneId: activeZone.id, waypoint: localWaypoint, route: localRoute?.points ?? [] } : undefined;
    viewRef.current = { ...viewRef.current, playerVisualV246, companionArtV251, zoom, waypoint, knownDiscoveries: discoveries, route, nextPassage: next, transferV239, explorationV240, instancesV241 };
    // Active frames already draw in RAF; HUD updates must not redraw the whole scene.
    if (paused) drawOpenWorldV225(canvasRef.current, stateRef.current, viewRef.current);
    if (showMap && mapTab === 'atlas') drawTraversalMapV231(mapRef.current, stateRef.current, waypoint, false, discoveries, route, transferV239, explorationV240, instancesV241);
  }, [zoom, waypoint, showMap, mapTab, discoveries, paused, navigation, routeProgress, knowledge, selectedRegion, fieldFeedback, activeZone, localWaypoint, localRoute, instanceAssets, huntAssets, playerVisualV246, companionArtV251]);

  useEffect(() => {
    const element = host.current, canvas = canvasRef.current;
    if (!element || !canvas) return;
    const resize = () => {
      const bounds = element.getBoundingClientRect();
      const width = Math.max(320, Math.round(bounds.width)), height = Math.max(240, Math.round(bounds.height));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width; canvas.height = height;
        drawOpenWorldV225(canvas, stateRef.current, viewRef.current);
      }
    };
    resize();
    const observer = new ResizeObserver(resize); observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { viewRef.current.reducedMotion = query.matches; };
    update(); query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const element = host.current;
    if (!element) return;
    const shortcuts = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || suspended) return;
      if (!(event.target instanceof Element) || !host.current?.contains(event.target)) return;
      if (event.code === 'Tab' && (coversViewport || dialogOpen)) {
        const scope = dialogOpen ? dialogRef.current : element;
        const items = [...(scope?.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),input:not(:disabled),a[href],[tabindex="0"]') ?? [])]
          .filter(item => item.getClientRects().length > 0);
        const first = items[0], last = items[items.length - 1];
        event.stopPropagation();
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
        return;
      }
      if (event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
      if (event.code === 'Escape') {
        event.preventDefault(); event.stopPropagation(); controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false;
        setHud(stateRef.current);
        if (checkpointFailed || returnFailed) { setMapOpen(false); setMenuOpen(true); return; }
        if (mapOpen) setMapOpen(false); else setMenuOpen(open => !open);
      } else if (event.code === 'KeyM' || event.code === 'KeyJ') {
        if (canopyTrainingV262) { event.preventDefault(); event.stopPropagation(); return; }
        event.preventDefault(); event.stopPropagation(); controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; setMenuOpen(false);
        setHud(stateRef.current);
        if (checkpointFailed || returnFailed) { setMapOpen(false); setMenuOpen(true); return; }
        const tab = event.code === 'KeyJ' ? 'journal' : 'atlas';
        setMapOpen(open => mapTab === tab ? !open : true); setMapTab(tab);
      }
    };
    // Own the shortcut before the Garage's ancestor dialog handles Escape/Tab.
    element.addEventListener('keydown', shortcuts);
    return () => element.removeEventListener('keydown', shortcuts);
  }, [mapOpen, mapTab, menuOpen, dialogOpen, coversViewport, suspended, checkpointFailed, returnFailed, clearHuntControls, canopyTrainingV262]);

  useEffect(() => {
    if (dialogOpen) dialogRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
    else canvasRef.current?.focus({ preventScroll: true });
  }, [dialogOpen, showMap]);

  useEffect(() => {
    controls.current.clear(); clearHuntControls(); pendingHoundOrder.current = undefined; pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false;
    if (paused) { preserve(); drawOpenWorldV225(canvasRef.current, stateRef.current, viewRef.current); return; }
    if (document.activeElement === document.body) canvasRef.current?.focus({ preventScroll: true });
    const down = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !pageActivitySnapshotV94()) return;
      const target = e.target;
      if (!(target instanceof Element) || !host.current?.contains(target)) return;
      if (target.closest('input,textarea,select,button,a,[contenteditable="true"]')) return;
      const modal = target.closest('dialog,[role="dialog"]');
      if (modal && !modal.contains(host.current)) return;
      if (canopyTrainingV262 && (e.code === 'KeyE' || e.code === 'Enter' || e.code === 'KeyF' || HOUND_KEYS[e.code] || HUNT_KEYS[e.code])) {
        e.preventDefault(); e.stopPropagation(); return;
      }
      // A dialogue button may return focus to the canvas while Enter is held.
      // Its keyboard auto-repeat must not become a second native press there.
      if (stateRef.current.questVersion === 245 && e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) {
        e.preventDefault(); e.stopPropagation(); return;
      }
      if ((stateRef.current.questVersion === 244 || stateRef.current.questVersion === 245) && (e.code === 'Digit1' || e.code === 'Digit2')) {
        const decision = stateRef.current.questVersion === 245 ? questInteractionForWorldV245(stateRef.current) : questInteractionForWorldV244(stateRef.current);
        if (decision?.stage.activity === 'choose') {
          e.preventDefault(); e.stopPropagation();
          if (!e.repeat && decision.ready) pendingQuestChoice.current = e.code === 'Digit1' ? 1 : 2;
          return;
        }
      }
      if (HOUND_KEYS[e.code]) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && stateRef.current.hound && !activeInstanceZoneV241(stateRef.current)) pendingHoundOrder.current = HOUND_KEYS[e.code]; return; }
      if (e.code === 'KeyF' && stateRef.current.traversalMobilityVersion === 238) {
        e.preventDefault(); e.stopPropagation(); if (!e.repeat) pendingMobility.current = true; return;
      }
      const huntAction = HUNT_KEYS[e.code];
      if (huntAction && stateRef.current.huntsVersion === 242) {
        e.preventDefault(); e.stopPropagation(); heldHuntKeys.current.add(e.code);
        if (!e.repeat) pendingHuntActions.current.add(huntAction); return;
      }
      const c = KEYMAP[e.code]; if (!c) return; e.preventDefault(); e.stopPropagation();
      controls.current.press('k:' + e.code, c);
      if (!e.repeat && c.includes('interact')) pendingInteract.current = true;
    };
    const up = (e: KeyboardEvent) => { controls.current.release('k:' + e.code); heldHuntKeys.current.delete(e.code); };
    const clear = () => { controls.current.clear(); clearHuntControls(); pendingHoundOrder.current = undefined; pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; };
    const visibility = () => { if (!pageActivitySnapshotV94()) clear(); };
    const element = host.current;
    element?.addEventListener('keydown', down); window.addEventListener('keyup', up);
    window.addEventListener('blur', clear); document.addEventListener('visibilitychange', visibility);
    let raf = 0, last = performance.now(), acc = 0, frame = 0;
    const loop = (now: number) => {
      if (!pageActivitySnapshotV94()) { clear(); last = now; acc = 0; raf = requestAnimationFrame(loop); return; }
      const currentZone = activeInstanceZoneV241(stateRef.current), pack = instanceAssetsStateV241(), huntPack = huntAssetsStateV242();
      const needsHunts = stateRef.current.huntsVersion === 242 && currentZone?.region && (currentZone.kind === 'cave' || currentZone.kind === 'elite-wilds');
      if (currentZone && (pack.zoneId !== currentZone.id || pack.status !== 'ready' || needsHunts && (huntPack.region !== currentZone.region || huntPack.status !== 'ready'))) {
        if (pack.zoneId !== currentZone.id) requestInstanceAssetsV241(currentZone.id, currentZone.kind);
        if (needsHunts && currentZone.region && huntPack.region !== currentZone.region) requestHuntAssetsV242(currentZone.region);
        clear(); last = now; acc = 0; raf = requestAnimationFrame(loop); return;
      }
      acc = Math.min(.25, acc + (now - last) / 1000); last = now;
      const events: OpenEventV225[] = [];
      while (acc >= OPEN_WORLD_V225.step) {
        if (canopyTrainingV262 && recordedTicks.current >= CANOPY_TRAINING_V262.maximumTicks) { requestReturn('duration'); return; }
        const heldInput = controls.current.resolve();
        if (!heldInput.interact && !pendingInteract.current) gateAttemptRef.current = null;
        const heldCombat = new Set([...heldHuntKeys.current].map(key => HUNT_KEYS[key]));
        const rawInput = { ...heldInput,
          // Append the transition after historical commands; never rewrite the saved departure.
          ...(needsCompanionResumeV251(stateRef.current) ? { resumeCompanionMotionV251: true } : {}),
          // A second quick tap also needs a recorded release if no frame saw keyup.
          interact: pendingInteract.current ? stateRef.current.exploration?.interactionHeld !== true : heldInput.interact,
          toggleMobility: pendingMobility.current ? stateRef.current.mobilityV238?.toggleHeld !== true : false,
          launchCanopyV262: pendingCanopyLaunchV262.current ? stateRef.current.canopyFlightV262?.held !== true : false,
          toggleCanopyCarryV262: pendingCanopyCarryV262.current ? stateRef.current.canopyCarryV262?.held !== true : false,
          houndOrder: pendingHoundOrder.current,
          ...((stateRef.current.questVersion === 244 || stateRef.current.questVersion === 245) ? { questChoice: pendingQuestChoice.current } : {}),
          ...(stateRef.current.huntsVersion === 242 ? {
            melee: pendingHuntActions.current.has('melee') || heldCombat.has('melee'),
            ranged: pendingHuntActions.current.has('ranged') || heldCombat.has('ranged'),
            dodge: pendingHuntActions.current.has('dodge') ? stateRef.current.huntsV242?.dodgeHeld !== true : heldCombat.has('dodge'),
          } : {}) };
        const input: OpenTravelInputV232 = canopyTrainingV262 ? canopyTrainingInputV262(rawInput) : rawInput;
        const recording = recordTravelInputV231(segments.current, input, recordedTicks.current);
        if (!recording.recorded) { requestReturn(recording.limit ?? "commands"); return; }
        recordedTicks.current = recording.ticks;
        pendingHoundOrder.current = undefined;
        pendingQuestChoice.current = undefined;
        if (input.interact) pendingInteract.current = false;
        if (input.toggleMobility) pendingMobility.current = false;
        if (input.launchCanopyV262) pendingCanopyLaunchV262.current = false;
        if (input.toggleCanopyCarryV262) pendingCanopyCarryV262.current = false;
        if (input.melee) pendingHuntActions.current.delete('melee');
        if (input.ranged) pendingHuntActions.current.delete('ranged');
        if (input.dodge) pendingHuntActions.current.delete('dodge');
        const previousZoneId = stateRef.current.instancesV241?.activeZoneId ?? null;
        const r = stepOpenWorldV225(stateRef.current, input, levels);
        const feedback = explorationFeedbackV240(stateRef.current, r.state, r.events);
        if (feedback) {
          setFieldFeedback(feedback);
          const previousView = viewRef.current.explorationV240;
          const acceptedKnowledge = previousView && explorationKnowledgeV240(r.state, previousView.knowledge.reportedSiteIds);
          if (previousView && acceptedKnowledge) viewRef.current.explorationV240 = { ...previousView, knowledge: acceptedKnowledge, feedback };
        }
        stateRef.current = r.state; events.push(...r.events); acc -= OPEN_WORLD_V225.step;
        // Returning to a parked transport restores the interrupted destination
        // in the accepted simulation event, before the same-frame checkpoint.
        if (intentRef.current.target?.transportId && !r.state.mobilityV238?.parked) {
          const nextIntent = cloneTraversalNavigationIntentV239({ version: 239, target: intentRef.current.interrupted, interrupted: null });
          intentRef.current = nextIntent; setIntent(nextIntent);
          updateNavigation(r.state, nextIntent.target);
        }
        if (intentRef.current.target?.canopyPickupV265 && !r.state.mobilityV238?.parked) {
          const nextIntent = { version: 239 as const, target: null, interrupted: null };
          intentRef.current = nextIntent; setIntent(nextIntent); updateNavigation(r.state, null);
        }
        const nextZone = activeInstanceZoneV241(r.state);
        if (previousZoneId !== (nextZone?.id ?? null)) {
          const nextIntent = nextZone ? { zoneId: nextZone.id, target: null } : null;
          localIntentRef.current = nextIntent; setLocalIntent(nextIntent); setFieldFeedback(null); setFeed([]);
          localRouteRef.current = null; setLocalRoute(null); localReplanTick.current = r.state.tick;
          controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; pendingHoundOrder.current = undefined;
          if (nextZone) requestInstanceAssetsV241(nextZone.id, nextZone.kind); else releaseInstanceAssetsV241();
          if (r.state.huntsVersion === 242 && nextZone?.region && (nextZone.kind === 'cave' || nextZone.kind === 'elite-wilds')) requestHuntAssetsV242(nextZone.region);
          else releaseHuntAssetsV242();
          setHud(r.state); updateNavigation(r.state, intentRef.current.target); acc = 0;
        }
        if (recording.limit) { requestReturn(recording.limit); return; }
      }
      const activeLocal = activeInstanceZoneV241(stateRef.current), route = localRouteRef.current;
      if (activeLocal && route && route.zoneId === activeLocal.id
        && (events.some(event => event.type === 'mobility' && event.accepted)
          || stateRef.current.tick - localReplanTick.current >= 30 && advanceInstanceRouteV241(route, stateRef.current, activeLocal.id).status === 'off-route')) {
        const nextRoute = planInstanceRouteV241(activeLocal.id, stateRef.current, route.target, stateRef.current.mode === 'foot' ? 12 : 22, stateRef.current.mode);
        localRouteRef.current = nextRoute; localReplanTick.current = stateRef.current.tick; setLocalRoute(nextRoute);
      }
      for (const ev of events) {
        if (ev.type === 'gate') {
          if (gateAttemptRef.current === ev.regionId) continue;
          gateAttemptRef.current = ev.regionId;
          if (attemptExit(ev.regionId, summary(stateRef.current)) || pendingExitRef.current) return;
        }
        else if (ev.type === 'capital') { requestReturn(); return; }
        else if (ev.type === 'region') push('Tu entres dans ' + OPEN_REGIONS_V225.find(r => r.id === ev.regionId)!.name + '.');
        else if (ev.type === 'hazard') push(ev.label);
        else if (ev.type === 'spotted') push(ev.by + ' repère une harde (' + openHerdsForV231(stateRef.current).find(h => h.id === ev.herd)!.name + ').');
        else if (ev.type === 'hound') push(ev.text);
        else if (ev.type === 'quest') { if (stateRef.current.questVersion !== 245) push(ev.text); }
        else if (ev.type === 'threat' || ev.type === 'poi' || ev.type === 'npc' || ev.type === 'raid' || ev.type === 'rest' || ev.type === 'road-denied' || ev.type === 'mobility' || ev.type === 'instance' || ev.type === 'hunt' || ev.type === 'discovery') push(ev.text);
        else if (ev.type === 'enemy-down' || ev.type === 'enemy-captured') push(openWorldTakeMessageV225(ev));
        else if (ev.type === 'down') { push(stateRef.current.mode === 'foot' ? 'Tu t’effondres : les tiens te ramènent.' : stateRef.current.mode === 'mount' ? 'Ta monture s’effondre : retour de sécurité.' : 'L’engin est hors d’usage : retour de sécurité.'); requestReturn(); return; }
        else if (ev.type === 'convoy-loaded' || ev.type === 'convoy-delivered') push(ev.type === 'convoy-loaded' ? 'Chargement arrimé.' : 'Convoi livré.');
      }
      if (events.some(event => event.type === 'mobility' && event.accepted) && !preserve()) return;
      if (events.some(event => event.type === 'instance' && event.action !== 'refused') && !preserve()) return;
      if (events.some(event => event.type === 'discovery' && (event.action === 'recorded' || event.action === 'objective')) && !preserve()) return;
      if (events.some(event => event.type === 'quest' && ['discovered', 'act', 'choice', 'complete', 'dialogue', 'take'].includes(event.action)) && !preserve()) return;
      if (checkpointCallback.current && stateRef.current.tick - checkpointTick.current >= Math.round(5 / OPEN_WORLD_V225.step) && !preserve()) return;
      drawOpenWorldV225(canvasRef.current, stateRef.current, viewRef.current);
      if (++frame % 6 === 0 || events.length > 0) {
        setHud(stateRef.current); updateNavigation(stateRef.current, intentRef.current.target);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const held = controls.current;
    return () => { cancelAnimationFrame(raf); element?.removeEventListener('keydown', down); window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear); document.removeEventListener('visibilitychange', visibility); held.clear(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused, canopyTrainingV262]);

  const pointerDown = (event: ReactPointerEvent<HTMLButtonElement>, control: 'forward' | 'reverse' | 'left' | 'right' | 'brake' | 'boost' | 'interact') => {
    if (paused || !pageActivitySnapshotV94()) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    canvasRef.current?.focus({ preventScroll: true });
    controls.current.press('p:' + event.pointerId, [control]);
    if (control === 'interact') pendingInteract.current = true;
  };
  const pointerUp = (event: ReactPointerEvent<HTMLButtonElement>) => controls.current.release('p:' + event.pointerId);
  const controlKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>, control: 'forward' | 'reverse' | 'left' | 'right' | 'brake' | 'boost' | 'interact') => {
    if (paused || (event.key !== 'Enter' && event.key !== ' ') || !pageActivitySnapshotV94()) return;
    event.preventDefault();
    controls.current.press('b:' + control, [control]);
    if (!event.repeat && control === 'interact') pendingInteract.current = true;
  };
  const controlKeyUp = (event: ReactKeyboardEvent<HTMLButtonElement>, control: string) => {
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); controls.current.release('b:' + control); }
  };
  const buttons = [['forward', 'Avancer'], ['reverse', 'Reculer'], ['left', 'Tourner à gauche'], ['right', 'Tourner à droite'],
    ['brake', 'Freiner'], ['boost', 'Poussée'], ['interact', 'Interagir']] as const;

  const conv = hud.convoy ? openConvoysForV231(hud).find(c => c.id === hud.convoy!.id) : null;
  const district = traversalDistrictNameV231(hud);
  const resume = () => { if (pendingExitRef.current) return; if (checkpointFailed && !preserve()) return; controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; setReturnFailed(false); setMenuOpen(false); setMapOpen(false); };
  // The live HUD is throttled; freeze its exact accepted state when opening a paused view.
  const openMenu = () => { controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; setHud(stateRef.current); setMapOpen(false); setMenuOpen(true); };
  const openMap = () => { controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; setHud(stateRef.current); if (checkpointFailed || returnFailed) { setMapOpen(false); setMenuOpen(true); return; } setMenuOpen(false); setMapTab('atlas'); setMapOpen(true); };
  const openJournal = () => { controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; setHud(stateRef.current); if (checkpointFailed || returnFailed) { setMapOpen(false); setMenuOpen(true); return; } setMenuOpen(false); setMapTab('journal'); setMapOpen(true); };
  const explorationEnabled = !canopyTrainingV262 && hud.explorationVersion === 232;
  const progress = explorationProgressV232(discoveries);
  const regionalProgress = explorationProgressV232(discoveries, selectedRegion);
  const sites = explorationSitesV232(selectedRegion);
  const discoveryInteraction = huntContentHintForWorldV243(hud);
  const nearbyInstance = instanceInteractionV241(hud);
  const surfaceInteraction = activeZone ? null : traversalInteractionHintV232(hud, knowledge);
  const instanceInteraction = nearbyInstance && (activeZone || !surfaceInteraction || nearbyInstance.entrance
    && Math.hypot(nearbyInstance.entrance.x - hud.x, nearbyInstance.entrance.y - hud.y) <= 110) ? nearbyInstance : null;
  const interaction = instanceInteraction ? null : surfaceInteraction;
  const candidateV244 = questInteractionForWorldV244(hud), candidateV245 = questInteractionForWorldV245(hud);
  const questEncounter = questEncounterForWorldV245(hud);
  const questCandidate = (!questEncounter || candidateV245?.ready ? candidateV245 : null) ?? candidateV244;
  const questInteraction = questCandidate && (Math.hypot(questCandidate.site.x - hud.x, questCandidate.site.y - hud.y) <= 105
    || !discoveryInteraction && !instanceInteraction && !interaction) ? questCandidate : null;
  const instancesEnabled = hud.instancesVersion === 241;
  const knownInstanceZones = instancesEnabled ? instanceZoneMetadataV241(hud).filter(zone => discoveries.includes('instance-' + zone.id)).length : 0;
  const localEntrances = instancesEnabled ? instanceEntrancesV241(hud).filter(entrance => entrance.region === selectedRegion || entrance.kind === 'capital') : [];
  const chartedDistricts = regionDistrictsV231(selectedRegion).filter(district => knowledge?.chartedDistrictIds.includes(district.id));
  const activeFieldFeedback = !activeZone && fieldFeedback && hud.tick >= fieldFeedback.tick && hud.tick - fieldFeedback.tick < EXPLORATION_FEEDBACK_TICKS_V240 ? fieldFeedback : null;
  const nearestUnexplored = explorationEnabled ? [...explorationSitesV232()].filter(site => !discoveries.includes(site.id))
    .sort((a, b) => Math.hypot(a.x - hud.x, a.y - hud.y) - Math.hypot(b.x - hud.x, b.y - hud.y))[0] : undefined;
  const pointToSite = (site: { id: string; x: number; y: number; label: string }) => chooseWaypoint({ x: site.x, y: site.y, label: site.label, siteId: site.id });
  const routeStatus = routeProgress?.status ?? navigation?.status;
  const routeDistance = routeProgress?.distance ?? navigation?.distance ?? 0;
  const transferStage = navigation && isCurrentNavigation(navigation) ? navigation.multimodalV239 : undefined;
  const roadNetworkEnabled = hud.roadNetworkVersion === 237;
  const mobilityAction = traversalMobilityActionV238(hud);
  const canopyCarryAction = canopyCarryActionV262(hud);
  const canopyCarryGuidance = canopyCarryGuidanceV265(hud, setup.canopyEquipmentVersionV265);
  const canopyRouteDiagnostic = navigationCache.canopyRouteV266;
  const canopyCarryHint = canopyRouteDiagnostic ? routeStatus === 'off-network'
    ? routeProgress?.nextLabel || 'Ton écart au tracé n’est pas contrôlé avec le Canopy. Rejoins un passage dégagé pour retrouver le guidage.'
    : canopyRouteDiagnostic.message : canopyCarryGuidance?.message;
  const canopyFlightEnabled = canopyFlightEnabledV262(hud) && !activeZone;
  const canopyAirborne = canopyAirborneV262(hud);
  const canopyLaunchAction = canopyLaunchActionV262(hud);
  const nearestCanopyLaunch = canopyFlightEnabled && !canopyAirborne ? [...canopyLaunchSitesV262()]
    .sort((a, b) => Math.hypot(a.x - hud.x, a.y - hud.y) - Math.hypot(b.x - hud.x, b.y - hud.y))[0] : undefined;
  const queueCanopyLaunchV262 = () => {
    if (paused || !pageActivitySnapshotV94() || !canopyLaunchAction.available || activeZone) return;
    canvasRef.current?.focus({ preventScroll: true }); pendingCanopyLaunchV262.current = true;
  };
  const queueCanopyCarryV262 = () => {
    if (paused || !pageActivitySnapshotV94() || !canopyCarryAction.available) return;
    canvasRef.current?.focus({ preventScroll: true }); pendingCanopyCarryV262.current = true;
  };
  const parked = hud.mobilityV238?.parked;
  const transportWaypoint = parkedTransportWaypointV238(hud);
  const queueMobility = () => {
    if (paused || !pageActivitySnapshotV94()) return;
    canvasRef.current?.focus({ preventScroll: true }); pendingMobility.current = true;
  };
  const currentRoad = roadNetworkEnabled && !activeZone ? roadNetworkAtV237(hud) : null;
  const regionalPassages = useMemo(() => roadNetworkEnabled ? roadNetworkRoutesV237().filter(road => road.regions.includes(selectedRegion)
    && (road.role === 'shortcut' || road.role === 'natural-corridor')) : [], [roadNetworkEnabled, selectedRegion]);
  const routeMessage = routeStatus === 'ready' ? routeProgress?.nextLabel ?? navigation?.nextLabel
    : routeStatus === 'arrived' ? waypoint?.canopyPickupV265
      ? canopyCarryAction.reason ?? (canopyCarryAction.action === 'lift' ? `Point de portage atteint · utilise « ${canopyCarryAction.label} ».`
        : canopyCarryAction.action === 'cancel' ? `Manipulation en cours · « ${canopyCarryAction.label} » permet de l’interrompre.` : 'Le Canopy n’est plus à ce point de portage.')
      : canopyRouteDiagnostic?.requiresPlacementAtTarget
        ? canopyCarryAction.action === 'place' && canopyCarryAction.available
          ? 'Accès atteint · utilise « Poser le Canopy » dans le passage dégagé avant d’entrer à pied.'
          : canopyCarryAction.reason ?? 'Termine la manipulation, puis pose le Canopy dehors avant d’entrer à pied.'
      : transferStage ? mobilityAction.reason ?? 'Dépose atteinte · arrête-toi puis utilise F pour continuer à pied'
      : waypoint?.transportId ? 'Transport retrouvé · approche puis utilise F' : 'Destination atteinte · approche puis utilise E'
    : routeStatus === 'off-network' ? routeProgress?.nextLabel || (roadNetworkEnabled ? 'Rejoins un passage cartographié compatible avec ton déplacement pour retrouver le guidage.' : 'Rejoins une route ou une approche dégagée pour retrouver le guidage.')
    : navigation?.message ?? 'Recherche des passages…';
  const trapDialog = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab') return;
    const items = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled),select:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]')];
    const first = items[0], last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
  };
  return <section ref={host} className={`${styles.stage} ${coversViewport ? styles.immersive : ''}`} data-homeworld-open-world-v225={modelId} aria-label="Traversée du monde natal"
    role={coversViewport ? 'dialog' : undefined} aria-modal={coversViewport ? true : undefined}
    data-traversal-expanded={expanded}
    data-instance-version={hud.instancesVersion ?? ''} data-instance-zone={activeZone?.id ?? ''} data-instance-level={activeZone?.level ?? ''}
    data-instance-visited={hud.instancesV241?.visitedZones.length ?? 0} data-instance-records={hud.instancesV241?.recordedFeatures.length ?? 0}
    data-instance-assets={activeZone ? instanceAssets.status : 'exterior'} data-instance-assets-loaded={activeZone ? instanceAssets.loaded : 0}
    data-quest-encounter-site={questEncounter?.site.id ?? ''}
    data-quest-version={hud.questVersion ?? ''} data-quest-discovered={Object.keys(hud.questsV245?.progress ?? hud.questsV244?.progress ?? {}).length}
    data-hunts-version={hud.huntsVersion ?? ''} data-hunt-content-version={hud.huntContentVersion ?? ''} data-hunts-assets={combatZone ? huntAssets.status : 'inactive'}
    data-hunt-kills={hud.huntsV242?.kills.length ?? 0} data-hunt-enemies={activeZone ? hud.huntsV242?.zones[activeZone.id]?.enemies.length ?? 0 : 0}
    data-hunt-bosses-down={activeZone ? hud.huntsV242?.zones[activeZone.id]?.enemies.filter(enemy => enemy.role !== 'guard' && enemy.hp <= 0).length ?? 0 : 0}
    data-hunt-energy={hud.mode === 'foot' ? hud.energy : hud.mobilityV238?.footEnergy ?? 0}
    data-instance-destination={localWaypoint?.label ?? ''} data-instance-route={localRoute?.status ?? ''}
    data-open-world-version={initial.worldVersion ?? 225} data-open-world-paused={paused} data-open-world-x={hud.x} data-open-world-y={hud.y} data-open-world-heading={hud.heading} data-open-world-tick={hud.tick}
    data-road-network-version={hud.roadNetworkVersion ?? ''} data-road-network-mode={hud.mode} data-road-network-kind={currentRoad?.kind ?? ''}
    data-road-access-blocked={!!hud.roadAccessBlock}
    data-traversal-mobility-version={hud.traversalMobilityVersion ?? ''} data-transport-parked={!!parked}
    data-transport-parked-x={parked?.x ?? ''} data-transport-parked-y={parked?.y ?? ''}
    data-transport-energy={traversalTransportResourcesV238(hud).energy} data-transport-condition={traversalTransportResourcesV238(hud).condition}
    data-canopy-equipment-version={setup.canopyEquipmentVersionV265 ?? ""}
    data-canopy-route-clearance-v266={canopyRouteDiagnostic?.status ?? ''}
    data-canopy-flight-version={hud.canopyFlightVersion ?? ""}
    data-canopy-flight-v262={hud.canopyFlightV262?.phase ?? ""}
    data-canopy-altitude-v262={canopyGroundClearanceV262(hud).toFixed(2)}
    data-canopy-possession-v262={hud.canopyCarryVersion === 262 ? canopyIsCarriedV262(hud) ? 'carried' : hud.mobilityV238?.parked ? 'parked' : 'ridden' : ''}
    data-canopy-gesture-v262={hud.canopyCarryV262?.gesture?.kind ?? ''}
    data-transport-distance={hud.mobilityV238?.transportDistance ?? ''} data-mobility-action-ready={mobilityAction.available}
    data-hunter-health={hud.health} data-hunter-energy={hud.mode === 'foot' ? hud.energy : hud.mobilityV238?.footEnergy ?? ''}
    data-open-world-distance={hud.distance} data-open-world-speed={hud.speed} data-exploration-version={hud.explorationVersion ?? ''}
    data-exploration-discovered={progress.discovered} data-hound-order={hud.hound?.order ?? ''}
    data-exploration-charted={knowledge?.counts.charted ?? ''} data-exploration-reported={knowledge?.counts.reported ?? ''}
    data-exploration-new-records={knowledge?.counts.newlyRecorded ?? ''}
    data-exploration-feedback-kind={activeFieldFeedback?.kind ?? ''} data-exploration-feedback-action={activeFieldFeedback?.action ?? ''}
    data-exploration-feedback-tick={activeFieldFeedback?.tick ?? ''}
    data-traversal-resumed={startingTicks > 0} data-traversal-checkpoint={!onCheckpoint ? 'disabled' : checkpointFailed ? 'failed' : lastCheckpointTick === null ? 'pending' : 'saved'}
    data-traversal-recovery={checkpointFailed ? 'checkpoint' : returnFailed ? 'return' : 'none'}
    data-traversal-destination={waypoint?.label ?? ''} data-traversal-interrupted-destination={intent.interrupted?.label ?? ''}
    data-traversal-leg={transferStage ? 'transport-to-foot' : waypoint ? hud.mode : 'none'}
    data-traversal-transfer-x={transferStage?.transfer.x ?? ''} data-traversal-transfer-y={transferStage?.transfer.y ?? ''}
    data-traversal-route={routeStatus ?? 'none'} data-traversal-route-distance={Math.round(routeDistance)}>
    <canvas ref={canvasRef} className={styles.canvas} tabIndex={paused ? -1 : 0} onBlur={() => { controls.current.clear(); clearHuntControls(); pendingInteract.current = false; pendingMobility.current = false; pendingCanopyCarryV262.current = false; pendingCanopyLaunchV262.current = false; }} width={1600} height={900}
      aria-label={canopyTrainingV262 ? 'Apprentissage du Canopy. ZQSD ou flèches pour diriger, Espace pour freiner, Prendre le vent pour décoller, Échap pour la pause et le retour.' : `Traversée libre du monde natal. ZQSD ou flèches pour diriger, E pour interagir, ${initial.traversalMobilityVersion === 238 ? 'F pour descendre ou remonter, ' : ''}${initial.huntsVersion === 242 ? 'X pour les lames, C pour le plasma, V pour esquiver, ' : ''}M pour la carte, J pour le carnet, Échap pour la pause.`} />
    <header className={styles.heading}>
      <span className={styles.eyebrow}>{canopyTrainingV262 ? 'Jungle des Piliers · Leçon des courants' : 'Monde natal · Traversée libre'}</span>
      <strong>{activeZone ? activeZone.label : region ? region.name : 'Les portes de la capitale'}</strong>
      <span className={styles.district}>{activeZone ? `${region?.name ?? 'Capitale'} · ${activeZone.kind === 'cave' ? 'niveau ' + activeZone.level : activeZone.kind === 'elite-wilds' ? 'Territoire de grande chasse' : 'Maison du clan'}` : district || (region ? 'Les terres du clan' : 'Route des Forges')}</span>
    </header>
    <nav className={styles.actions} aria-label="Vue de la traversée">
      {!canopyTrainingV262 && <button type="button" onClick={openMap} disabled={suspended} aria-keyshortcuts="M">Carte <kbd>M</kbd></button>}
      {explorationEnabled && <button type="button" onClick={openJournal} disabled={suspended} aria-keyshortcuts="J">Carnet <kbd>J</kbd></button>}
      <button type="button" onClick={openMenu} disabled={suspended} aria-keyshortcuts="Escape">Pause <kbd>Échap</kbd></button>
      <button type="button" aria-label={expanded ? 'Réduire la vue de traversée' : 'Afficher la traversée en plein écran'} onClick={() => {
        const focusTerrain = () => canvasRef.current?.focus({ preventScroll: true });
        const fitWindow = () => { setExpanded(true); focusTerrain(); };
        if (expanded) { setExpanded(false); focusTerrain(); }
        else if (document.fullscreenElement === host.current) void document.exitFullscreen().then(focusTerrain).catch(focusTerrain);
        else if (host.current?.requestFullscreen) void host.current.requestFullscreen().then(focusTerrain).catch(fitWindow);
        else fitWindow();
      }}>{expanded ? 'Réduire la vue' : 'Plein écran'}</button>
    </nav>
    {conv && <div className={styles.objective}><span>Convoi</span><strong>{conv.label}</strong><small>{hud.convoy!.delivered ? 'Livraison accomplie' : hud.convoy!.loaded ? `${conv.kg} kg à bord · rejoindre la destination` : 'Rejoindre le point de chargement'}</small></div>}
    {waypoint && !activeZone && <aside className={styles.guidance} aria-label="Guidage de traversée" data-route-status={routeStatus}>
      <span>{transferStage ? `Dépose ${TRAVEL_MODE_NAMES[hud.mode]} · ${Math.round(routeDistance).toLocaleString('fr-FR')} u`
        : routeStatus === 'ready' ? `${Math.round(routeDistance).toLocaleString('fr-FR')} u par les passages` : routeStatus === 'arrived' ? 'À destination' : 'Repère de destination'}</span>
      <strong>{waypoint.label}</strong><small>{routeMessage}</small>
      {transferStage && <small className={styles.nextLeg}>Puis à pied · environ {Math.round(transferStage.footRoute.distance).toLocaleString('fr-FR')} u</small>}
    </aside>}
    {activeZone && localWaypoint && <aside className={styles.guidance} aria-label="Guidage dans le niveau" data-route-status={localProgress?.status}>
      <span>{localProgress?.status === 'arrived' ? 'À destination' : `${Math.round(localProgress?.distance ?? localRoute?.distance ?? 0).toLocaleString('fr-FR')} u par les passages`}</span>
      <strong>{localWaypoint.label}</strong><small>{localProgress?.message ?? localRoute?.message}</small>
    </aside>}
    {hud.raid === 'active' && !activeZone && <p className={styles.danger} role="status">Pillards à proximité</p>}
    <div className={styles.telemetry} aria-label="État du chasseur et de sa traversée">
      <span className={styles.mode}>{hud.mode === 'foot' ? 'Chasseur à pied' : def?.name ?? modelId}</span>
      {roadNetworkEnabled && !activeZone && <div className={styles.roadReadout} aria-label="Passage actuel" data-road-kind={currentRoad?.kind ?? 'off-network'}>
        <span>{currentRoad ? ROAD_NETWORK_STYLES_V237[currentRoad.kind].label : 'Hors des passages cartographiés'}</span>
        {currentRoad?.kind === 'unmarked' && <small>Aucune trace au sol · suis les repères</small>}
        {hud.roadAccessBlock && <strong className={styles.roadRefusal} role="status">{hud.roadAccessBlock}</strong>}
      </div>}
      <div className={styles.meters}>
        <label><span>{hud.mode === 'foot' ? 'Santé' : 'État'} <b>{Math.round(hud.mode === 'foot' ? hud.health : hud.condition)}</b></span><meter min={0} max={100} value={hud.mode === 'foot' ? hud.health : hud.condition} /></label>
        <label><span>{hud.mode === 'foot' ? 'Souffle' : hud.mode === 'mount' ? 'Endurance' : 'Énergie'} <b>{Math.round(hud.energy)}</b></span><meter min={0} max={100} value={hud.energy} /></label>
      </div>
      {parked && transportWaypoint && !activeZone && <div className={styles.parkedTransport} aria-label="Transport stationné">
        <span>{def?.name ?? modelId} · {Math.round(Math.hypot(parked.x - hud.x, parked.y - hud.y))} u à vol d’oiseau</span>
        <button type="button" disabled={suspended} onClick={() => { chooseWaypoint(transportWaypoint); canvasRef.current?.focus({ preventScroll: true }); }} aria-pressed={!!waypoint?.transportId}>Retrouver mon transport</button>
        {canopyCarryAction.point && <button type="button" data-open-world-control="canopy-pickup-route-v262" disabled={suspended}
          onClick={() => { chooseWaypoint({ ...canopyCarryAction.point!, label: 'Point de portage du Canopy', ...(setup.canopyEquipmentVersionV265 === 265 ? { canopyPickupV265: true as const } : {}) }); canvasRef.current?.focus({ preventScroll: true }); }}>
          Rejoindre le point de portage
        </button>}
      </div>}
      {canopyCarryGuidance && <p className={styles.mobilityHint} role="status" data-canopy-carry-guidance-v265>{canopyCarryHint}</p>}
      {activeZone && <div className={styles.roadReadout}><span>{activeZone.kind === 'cave' ? `Galerie souterraine · niveau ${activeZone.level}` : activeZone.kind === 'elite-wilds' ? 'Territoire élite · grande chasse' : 'Accueil du clan'}</span>
        {activeZone.kind === 'elite-wilds' ? <small>{eliteRoadAtV242(eliteZoneV242(activeZone.id)!, hud)?.label ?? 'Hors des pistes · terrain naturel'}</small>
          : (parked || companions.length > 0) && <small>Transport et compagnons attendent à la surface.</small>}
        {activeZone.kind === 'elite-wilds' && hud.roadAccessBlock && <strong role="status">{hud.roadAccessBlock}</strong>}
      </div>}
      {activeZone?.kind === 'elite-wilds' && hud.instancesV241?.returnPoint?.transportEntered && parked && <div className={styles.parkedTransport}>
        <span>{def?.name ?? modelId} · {Math.round(Math.hypot(parked.x - hud.x, parked.y - hud.y))} u</span>
        <button type="button" onClick={() => chooseLocalWaypoint({ ...parked.approach, label: 'Transport stationné' })}>Retrouver mon transport</button>
      </div>}
      {canopyFlightEnabled && <div className={styles.roadReadout} aria-label="Vol du Canopy">
        <span>{canopyAirborne ? `${hud.canopyFlightV262?.phase === 'stalled' ? 'Décrochage' : 'Plané'} · ${Math.round(canopyGroundClearanceV262(hud))} u au-dessus du sol · ${Math.round(hud.canopyFlightV262!.airspeed)} u/s`
          : setup.canopyEquipmentVersionV265 === 265 && hud.mode === 'foot' && parked
            ? 'Canopy stationné · retrouve le harnais pour remonter, ou son point de reprise pour le porter.'
            : canopyLaunchAction.reason ?? 'Hauteur et trajectoire dégagées : lancement possible.'}</span>
        <small>{canopyAirborne ? 'Avancer : piquer · Reculer : arrondir · Frein : ralentir · Énergie inchangée. Évite l’eau, les failles et les obstacles à l’atterrissage.'
          : setup.canopyEquipmentVersionV265 === 265 && hud.mode === 'foot'
            ? canopyIsCarriedV262(hud) ? 'Pour voler, pose le Canopy dans un passage dégagé puis reprends le harnais depuis son point d’accès.'
              : 'Pour avancer à pied, utilise « Porter le Canopy au dos » au point de reprise.'
            : hud.canopyFlightVersion === 263 || hud.canopyFlightVersion === 264
            ? 'Au sol, gauche/droite orientent le harnais. Pour avancer, descends puis porte-le ; le Canopy prend le vent depuis une hauteur.'
            : 'Le Canopy prend le vent depuis une hauteur ; il ne décolle pas d’un sol plat.'}</small>
        {canopyAirborne && hud.canopyFlightV262?.currentId && <strong>Courant ascendant</strong>}
        {canopyTrainingV262 && <strong>Courant : {((hud.canopyFlightV262?.currentTicks ?? 0) / 60).toFixed(1)} / 2 s · atterrissages : {hud.canopyFlightV262?.landings ?? 0} · temps restant : {Math.max(0, Math.ceil((CANOPY_TRAINING_V262.maximumTicks - (hud.tick - initial.tick)) / 60))} s</strong>}
        {nearestCanopyLaunch && !canopyTrainingV262 && <button type="button" data-open-world-control="canopy-launch-route-v262" disabled={suspended}
          onClick={() => { chooseWaypoint({ x: nearestCanopyLaunch.x, y: nearestCanopyLaunch.y, label: nearestCanopyLaunch.label }); canvasRef.current?.focus({ preventScroll: true }); }}>
          Rejoindre un bord de lancement · {Math.round(Math.hypot(nearestCanopyLaunch.x - hud.x, nearestCanopyLaunch.y - hud.y))} u
        </button>}
      </div>}
      {!canopyTrainingV262 && canopyCarryAction.action && <p className={styles.mobilityHint} role="status">
        {canopyCarryAction.reason ?? (hud.canopyCarryV262?.gesture ? 'La manipulation est en cours ; un déplacement l’interrompt.'
          : canopyIsCarriedV262(hud) ? 'Canopy porté au dos. Pose-le dans un passage dégagé pour reprendre le harnais.' : 'Le harnais replié peut être porté depuis son point de reprise.')}
      </p>}
      {!canopyTrainingV262 && mobilityAction.action && (!activeZone || activeZone.kind === 'elite-wilds') && <p className={styles.mobilityHint} role={mobilityAction.reason ? 'status' : undefined}>
        {mobilityAction.reason ?? (hud.mode === 'foot' ? 'F · reprendre le transport' : 'F · descendre et continuer à pied')}
      </p>}
      {!canopyTrainingV262 && <span className={styles.progress}>{hud.visited.length}/10 régions · {hud.discovered.length} lieux · {hud.kills} prises</span>}
      {explorationEnabled && <button type="button" className={styles.journalProgress} onClick={openJournal} disabled={suspended}>
        {activeZone ? `${knownInstanceZones}/${instanceZoneMetadataV241(hud).length} zones connues` : `${progress.discovered}/60 sites relevés`}
        {knowledge && !activeZone && <small>{knowledge.counts.charted}/60 secteurs cartographiés</small>}
      </button>}
      {startingTicks + hud.tick - initial.tick >= OPEN_TRAVEL_MAX_TICKS_V227 - OPEN_TRAVEL_WARNING_TICKS_V231 && <p className={styles.recordingWarning} role="status">Retour automatique dans moins de deux minutes pour conserver le relevé de cette sortie. Tu pourras repartir après le retour.</p>}
    </div>
    {!canopyTrainingV262 && interaction && !discoveryInteraction && !questInteraction && !questEncounter && !paused && <div className={styles.interaction} data-exploration-hint={interaction.siteId} data-interaction-ready={interaction.ready}>
      <span>{interaction.label}</span><strong>{interaction.ready ? `E · ${interaction.action}` : interaction.reason || `Approche · ${Math.round(interaction.distance)} u`}</strong>
      {knowledge?.bySiteId[interaction.siteId] && <small>{knowledge.bySiteId[interaction.siteId].statusLabel}
        {activeFieldFeedback?.siteId === interaction.siteId ? ` · ${explorationFeedbackLabelV240(activeFieldFeedback, knowledge)}` : ''}</small>}
    </div>}
    {!canopyTrainingV262 && instanceInteraction && !discoveryInteraction && !questInteraction && !questEncounter && !paused && <div className={styles.interaction} data-instance-interaction={instanceInteraction.entrance?.id ?? instanceInteraction.portal?.id ?? instanceInteraction.feature?.id}
      data-interaction-ready={instanceInteraction.ready}>
      <span>{instanceInteraction.entrance?.clan ?? activeZone?.label}</span>
      <strong>{instanceInteraction.ready ? `E · ${instanceInteraction.label}` : instanceInteraction.reason}</strong>
      {!instanceInteraction.ready && <small>{instanceInteraction.label}</small>}
    </div>}
    {discoveryInteraction && !questInteraction && !questEncounter && !paused && <HomeworldHuntDiscoveryHudV243 interaction={discoveryInteraction}
      disabled={paused} onExamineHeld={holdDiscoveryExamination} />}
    {questInteraction && candidateV244 && !paused && <HomeworldQuestHudV244 interaction={candidateV244} disabled={paused}
      onExamineHeld={holdDiscoveryExamination} onChoose={choice => {
        if (paused || !pageActivitySnapshotV94()) return;
        canvasRef.current?.focus({ preventScroll: true }); pendingQuestChoice.current = choice;
      }} />}
    {hud.questVersion === 245 && !paused && <>
      <HomeworldQuestHudV245 interaction={questInteraction ? candidateV245 : null} encounter={questEncounter}
        onExamineHeld={holdDiscoveryExamination} onAdvance={() => {
          if (paused || !pageActivitySnapshotV94()) return;
          canvasRef.current?.focus({ preventScroll: true }); pendingInteract.current = true;
        }} onChoose={choice => {
          if (paused || !pageActivitySnapshotV94()) return;
          canvasRef.current?.focus({ preventScroll: true }); pendingQuestChoice.current = choice;
        }} />
      <HomeworldQuestSpeechV245 world={hud} interaction={questInteraction ? candidateV245 : null} />
    </>}
    {hud.hound && !activeZone && <div className={styles.houndOrders} role="group" aria-label="Ordres du chien">
      {HOUND_ORDERS.map(([order, label], index) => <button key={order} type="button" disabled={paused} aria-pressed={hud.hound?.order === order}
        onClick={() => { pendingHoundOrder.current = order; canvasRef.current?.focus({ preventScroll: true }); }}><kbd>{index + 1}</kbd> {label}</button>)}
    </div>}
    <div className={styles.events} aria-live="polite" aria-atomic="false">{feed.slice(0, 2).map((line, index) => <p key={index}>{line}</p>)}</div>
    {combatZone?.region && hud.huntsV242 && !waitingForInstance && !dialogOpen && <HomeworldHuntHudV242 hunts={hud.huntsV242}
      zoneId={combatZone.id} region={combatZone.region} player={{ x: hud.x, y: hud.y, energy: hud.mode === 'foot' ? hud.energy : hud.mobilityV238?.footEnergy }}
      disabled={paused || hud.mode !== 'foot'} onAction={action => {
        if (paused || stateRef.current.mode !== 'foot') return;
        canvasRef.current?.focus({ preventScroll: true }); pendingHuntActions.current.add(action);
      }} />}
    <div className={styles.controls} role="group" aria-label="Commandes de traversée">
      {buttons.filter(([control]) => !canopyTrainingV262 || (control !== 'interact' && control !== 'boost')).map(([control, label]) => <button type="button" key={control} disabled={paused}
        data-open-world-control={control} aria-label={label}
        onPointerDown={event => pointerDown(event, control)} onPointerUp={pointerUp} onPointerCancel={pointerUp} onLostPointerCapture={pointerUp}
        onKeyDown={event => controlKeyDown(event, control)} onKeyUp={event => controlKeyUp(event, control)}
        onClick={event => { if (control === 'interact' && event.detail === 0 && !paused && pageActivitySnapshotV94()) {
          canvasRef.current?.focus({ preventScroll: true }); pendingInteract.current = true;
        } }}
        onBlur={() => controls.current.release('b:' + control)}>{label}</button>)}
      {canopyFlightEnabled && !canopyAirborne && <button type="button" data-open-world-control="canopy-launch-v262"
        disabled={paused || !canopyLaunchAction.available} onClick={queueCanopyLaunchV262} title={canopyLaunchAction.reason ?? undefined}>
        {canopyLaunchAction.label}
      </button>}
      {!canopyTrainingV262 && canopyCarryAction.action && <button type="button" data-open-world-control="canopy-carry-v262"
        disabled={paused || !canopyCarryAction.available} onClick={queueCanopyCarryV262} title={canopyCarryAction.reason ?? undefined}>
        {canopyCarryAction.label}
      </button>}
      {!canopyTrainingV262 && mobilityAction.action && (!activeZone || activeZone.kind === 'elite-wilds') && <button type="button" data-open-world-control="toggle-mobility" aria-keyshortcuts="F"
        disabled={paused || !mobilityAction.available} onClick={queueMobility} title={mobilityAction.reason ?? undefined}>
        {hud.mode === 'foot' ? 'Remonter' : 'Descendre'} <kbd>F</kbd>
      </button>}
    </div>
    <p className={styles.quickHelp}>{canopyTrainingV262 ? 'ZQSD / flèches · Espace freiner · Prendre le vent pour décoller · Échap pour présenter le vol' : canopyFlightEnabled && (hud.canopyFlightVersion === 263 || hud.canopyFlightVersion === 264) && hud.mode === 'vehicle'
      ? canopyAirborne ? 'Gauche/droite : virer · Avancer/reculer : incliner · Espace : freiner · Prendre les courants pour remonter'
        : 'Gauche/droite : orienter · F : descendre · Porter le Canopy pour avancer · Prendre le vent depuis une hauteur'
      : <>ZQSD / flèches · E interagir{mobilityAction.action && (!activeZone || activeZone.kind === 'elite-wilds') ? ' · F transport' : ''} · Maj accélérer · Espace freiner</>}</p>
    {waitingForInstance && !dialogOpen && <div className={styles.instanceLoading} role={assetError ? 'alert' : 'status'}>
      <span className={styles.eyebrow}>{activeZone?.label}</span>
      <h2>{assetError ? 'Le passage attend son chargement' : 'Entrée dans le lieu'}</h2>
      <p>{assetError ? 'Le décor ou les créatures n’ont pas pu être chargés. Ta position et ton relevé sont conservés.' : 'La traversée reprend dès que le lieu et ses créatures sont prêts.'}</p>
      {!assetError && <progress max={(instanceAssets.total + (combatZone ? huntAssets.total : 0)) || 12}
        value={instanceAssets.loaded + (combatZone ? huntAssets.loaded : 0)} aria-label="Chargement du lieu et des créatures" />}
      {assetError && <button type="button" onClick={() => { retryInstanceAssetsV241(); if (combatZone) retryHuntAssetsV242(); }}>Réessayer le chargement</button>}
      <button type="button" onClick={openMenu}>Ouvrir la pause</button>
    </div>}
    {(suspended || !pageActive) && !dialogOpen && <div className={styles.suspended} role="status">Traversée suspendue</div>}
    {dialogOpen && <div className={styles.scrim}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={showMap ? activeZone ? 'Carte du niveau' : 'Carte du monde natal' : 'Pause de la traversée'} className={showMap ? styles.mapDialog : styles.pauseDialog} onKeyDown={trapDialog}>
        <header className={styles.dialogHeading}><div><span className={styles.eyebrow}>{showMap ? 'Cartographie du clan' : 'Traversée suspendue'}</span><h2>{showMap ? activeZone ? activeZone.label : mapTab === 'journal' ? 'Carnet de terrain' : 'Les dix territoires' : 'La longue chasse'}</h2></div><button type="button" disabled={returnFailed} onClick={resume}>Reprendre</button></header>
        {showMap ? <>
          {explorationEnabled && <nav className={styles.mapTabs} aria-label="Pages du carnet">
            <button type="button" aria-pressed={mapTab === 'atlas'} onClick={() => setMapTab('atlas')}>{activeZone ? 'Carte du niveau' : 'Atlas des régions'}</button>
            <button type="button" aria-pressed={mapTab === 'journal'} onClick={() => setMapTab('journal')}>{activeZone ? 'Carnet du lieu' : `Relevés · ${progress.discovered}/60`}</button>
            {!activeZone && nearestUnexplored && <button type="button" onClick={() => { pointToSite(nearestUnexplored); setMapRegion(nearestUnexplored.region); }}>Repérer le site le plus proche</button>}
          </nav>}
          {mapTab === 'journal' && hud.questVersion === 244 && <HomeworldQuestPanelV244 world={hud}
            region={activeZone?.region ?? selectedRegion} disabled={suspended} onGuide={guideQuest} />}
          {mapTab === 'journal' && hud.questVersion === 245 && <HomeworldQuestPanelV245 world={hud}
            region={activeZone?.region ?? selectedRegion} disabled={suspended} onGuide={guideQuest}
            guidance={activeZone ? localWaypoint && localProgress && {
              label: localWaypoint.label, distance: localProgress.status === 'ready' ? localProgress.distance : null,
              message: localProgress.status === 'arrived' ? 'Tu es au repère.' : localProgress.message,
            } : waypoint && navigation && {
              label: waypoint.label, distance: routeStatus === 'ready' ? routeDistance : null,
              message: routeStatus === 'ready' && !transferStage ? navigation.message : routeMessage,
            }} />}
          {mapTab === 'journal' && hud.huntsV242 && <HomeworldHuntJournalV242 hunts={hud.huntsV242} region={activeZone?.region ?? selectedRegion}
            zoneId={activeZone?.id} onGuide={target => { if (target.zoneId === activeZone?.id) chooseLocalWaypoint(target); }} />}
          {mapTab === 'journal' && hud.huntContentVersion === 243 && hud.huntContentV243 && <HomeworldHuntDiscoveryPanelV243
            content={hud.huntContentV243} region={activeZone?.region ?? selectedRegion} zoneId={activeZone?.id} disabled={suspended}
            onGuide={target => { if (target.zoneId === activeZone?.id) chooseLocalWaypoint(target); }} />}
          {activeZone ? <HomeworldInstancePanelV241 zone={activeZone} state={hud} tab={mapTab} mapRef={mapRef}
            waypoint={localWaypoint} route={localDisplayRoute} knownDiscoveries={knownDiscoveries} onChoose={chooseLocalWaypoint} /> : <>
          {transportWaypoint && <div className={styles.transportMapNote}>
            <span>{def?.name ?? modelId} attend au point de stationnement.</span>
            <button type="button" onClick={() => chooseWaypoint(transportWaypoint)} aria-pressed={!!waypoint?.transportId}>Guider vers mon transport</button>
          </div>}
          {transferStage && <div className={styles.transferMapNote} aria-label="Itinéraire en deux étapes">
            <strong>Rejoindre {waypoint?.label} en deux étapes</strong>
            <ol><li>{Math.round(routeDistance).toLocaleString('fr-FR')} u {TRAVEL_MODE_NAMES[hud.mode]} jusqu’à la dépose. Arrête-toi, puis descends avec F.</li>
              <li>Environ {Math.round(transferStage.footRoute.distance).toLocaleString('fr-FR')} u à pied. Le guidage reprend depuis ta position réelle.</li></ol>
            <p>Tracé doré : étape actuelle. Pointillés bleus : suite à pied. L’hexagone bleu marque la dépose.</p>
          </div>}
          {roadNetworkEnabled && mapTab === 'atlas' && <section className={styles.roadLegend} aria-label="Types de passages et accès">
            <p>Guidage adapté à la traversée <strong>{TRAVEL_MODE_NAMES[hud.mode]}</strong>. Les passages atténués sont réservés à un autre déplacement.</p>
            <div>{ROAD_LEGEND.map(road => <div key={road.kind} data-road-kind={road.kind}
              data-accessible={(road.modes as readonly string[]).includes(hud.mode)}>
              <span className={styles.roadSwatch} aria-hidden="true" /><strong>{road.title}</strong><small>{road.description}</small>
              {!(road.modes as readonly string[]).includes(hud.mode) && <em>Autre déplacement requis</em>}
            </div>)}</div>
          </section>}
          {knowledge && <section className={styles.surveySummary} aria-label="Avancement de la cartographie">
            <div><strong>{knowledge.counts.charted}/60 secteurs cartographiés</strong>
              <span>{knowledge.counts.reported} {knowledge.counts.reported === 1 ? 'site rapporté' : 'sites rapportés'} au clan · {knowledge.counts.newlyRecorded} {knowledge.counts.newlyRecorded === 1 ? 'nouveau relevé' : 'nouveaux relevés'} dans cette sortie</span></div>
            <p>Une vigie révèle les noms et les approches des six secteurs de sa région. Chaque site reste à examiner sur place.</p>
            <div className={styles.siteLegend} aria-label="Symboles et états des sites">
              {(Object.keys(SITE_KINDS) as (keyof typeof SITE_KINDS)[]).map(kind => <span key={kind}><FieldSiteSymbol kind={kind} />{kind === 'vista' ? 'Vigie' : SITE_KINDS[kind]}</span>)}
              <small>Contour : à explorer · Or : relevé de la sortie · Vert : rapporté · Gris : halte utilisée</small>
            </div>
          </section>}
          {mapTab === 'atlas' ? <canvas ref={mapRef} width={960} height={720} className={styles.worldMap}
            onClick={event => { const canvas = event.currentTarget, bounds = canvas.getBoundingClientRect();
              const scale = Math.min(bounds.width / canvas.width, bounds.height / canvas.height), width = canvas.width * scale, height = canvas.height * scale;
              const target = traversalWaypointAtMapV232(hud, (event.clientX - bounds.left - (bounds.width - width) / 2) / width, (event.clientY - bounds.top - (bounds.height - height) / 2) / height); if (target) chooseWaypoint(target); }}
            aria-label="Carte des dix régions et des sites. Choisis aussi une destination dans la liste pour placer un repère." /> :
            <div className={styles.journalEntries} aria-label="Relevés de la région">
              <p className={styles.journalSummary}>{regionalProgress.discovered}/{regionalProgress.total} sites relevés · {chartedDistricts.length}/6 secteurs cartographiés · {openRegionsForV231(hud).find(target => target.id === selectedRegion)?.name}</p>
              {sites.map(site => { const entry = knowledge?.bySiteId[site.id], known = entry?.known ?? discoveries.includes(site.id); return <article key={site.id} className={styles.journalEntry} data-exploration-entry={site.id} data-discovered={known} data-exploration-status={entry?.status ?? ''}>
                <span className={styles.siteType}>{SITE_KINDS[site.kind]} · {entry?.statusLabel ?? (known ? 'Consigné' : 'À explorer')}</span>
                <h3>{site.label}</h3><p>{known ? site.line : knowledge?.chartedDistrictIds.includes(site.districtId)
                  ? 'Secteur cartographié. Rejoins ce site et examine-le pour compléter son relevé.'
                  : 'Rejoins ce lieu et examine-le pour inscrire son relevé dans ton carnet.'}</p>
                {site.kind === 'camp' && known && <p className={styles.siteAvailability}>{entry?.rested ? 'Repos déjà utilisé pendant cette sortie.' : 'Repos disponible pendant cette sortie, si les abords sont sûrs.'}</p>}
                <button type="button" onClick={() => pointToSite(site)} aria-pressed={waypoint?.label === site.label}>Placer un repère · {Math.round(Math.hypot(site.x - hud.x, site.y - hud.y)).toLocaleString('fr-FR')} u</button>
              </article>; })}
            </div>}
          <div className={styles.destinations} aria-label="Choisir un repère de navigation">
            {explorationEnabled && <label className={styles.regionPicker}>Région du carnet<select value={selectedRegion} onChange={event => setMapRegion(event.target.value as HomeworldRegionIdV68)}>
              {openRegionsForV231(hud).map(target => <option key={target.id} value={target.id}>{target.name}</option>)}
            </select></label>}
            {mapTab === 'atlas' && openRegionsForV231(hud).map(target => <button type="button" key={target.id} data-traversal-destination={target.id} aria-pressed={waypoint?.label === target.name} onClick={() => { chooseWaypoint({ ...target.gate, label: target.name }); setMapRegion(target.id); }}>{target.name}</button>)}
            {instancesEnabled && <div className={styles.sectorDestinations} aria-label="Lieux de clan et passages souterrains">
              <h3>Clans, souterrains et terres élites</h3>
              {localEntrances.map(entrance => <button key={entrance.id} type="button" data-instance-entrance={entrance.id}
                onClick={() => chooseWaypoint({ x: entrance.x, y: entrance.y, label: entrance.label })} aria-pressed={waypoint?.x === entrance.x && waypoint?.y === entrance.y}>
                <span>{entrance.label}</span><small>{entrance.kind === 'cave' ? 'Grotte · deux niveaux' : entrance.kind === 'capital' ? 'Monde natal · accueil du clan' : entrance.kind === 'elite-wilds' ? 'Extension extérieure · Élite' : entrance.clan}
                  {' · '}{entrance.kind === 'elite-wilds' && entrance.region && hud.huntsV242
                    ? eliteAccessV242(hud.huntsV242.progression, entrance.region).allowed ? 'Passage ouvert · transports autorisés' : eliteAccessV242(hud.huntsV242.progression, entrance.region).reason
                    : hud.instancesV241?.visitedZones.includes(entrance.zoneId) || discoveries.includes('instance-' + entrance.zoneId) ? 'Entrée visitée' : 'À explorer à pied'}</small>
              </button>)}
              <p className={styles.unchartedNote}>E permet de franchir un seuil à l’arrêt. Les grottes et les halls se visitent à pied ; les passages élites acceptent aussi ton transport après autorisation du clan.</p>
            </div>}
            {explorationEnabled && <div className={styles.sectorDestinations}><h3>Sites de la région</h3>{sites.map(site => <button key={site.id} type="button" data-traversal-site={site.id} onClick={() => pointToSite(site)} aria-pressed={waypoint?.label === site.label}>
              <span>{site.label}</span><small>{SITE_KINDS[site.kind]} · {knowledge?.bySiteId[site.id].statusLabel ?? (discoveries.includes(site.id) ? 'Consigné' : 'À explorer')}</small>
            </button>)}</div>}
            {knowledge && <div className={styles.sectorDestinations} aria-label="Approches des secteurs cartographiés" data-charted-region={selectedRegion} data-charted-region-count={chartedDistricts.length}>
              <h3>Approches relevées · {chartedDistricts.length}/6</h3>
              {chartedDistricts.length ? chartedDistricts.map(district => <button key={district.id} type="button" data-traversal-survey-sector={district.id}
                onClick={() => chooseWaypoint({ ...terrainDistrictApproachV231(district), label: 'Accès · ' + district.name })}
                aria-pressed={waypoint?.label === 'Accès · ' + district.name}>
                <span>{district.name}</span><small>{knowledge.reportedDistrictIds.includes(district.id) ? 'Cartographie rapportée' : 'Relevé de la sortie'} · guider vers l’approche</small>
              </button>) : <p className={styles.unchartedNote}>Examine une vigie de cette région pour relever ses six approches.</p>}
            </div>}
            {roadNetworkEnabled && mapTab === 'atlas' && regionalPassages.length > 0 && <div className={styles.sectorDestinations} aria-label="Passages de la région">
              <h3>Passages de la région</h3>{regionalPassages.map(road => <button key={road.id} type="button" data-traversal-passage={road.id}
                aria-pressed={waypoint?.label === road.label} onClick={() => chooseWaypoint({ ...roadNetworkMidpointV237(road), label: road.label })}>
                <span>{road.label}</span><small>{ROAD_NETWORK_STYLES_V237[road.kind].label}{!road.allowedModes.includes(hud.mode) ? ' · autre déplacement requis' : ''}</small>
              </button>)}
            </div>}
            {waypoint && <div className={styles.activeWaypoint}><strong>{waypoint.label}</strong><span>{routeMessage}</span>
              {routeStatus === 'ready' && <span>{Math.round(routeDistance).toLocaleString('fr-FR')} u par les passages praticables</span>}
              {intent.interrupted && <span>Après la remontée : {intent.interrupted.label}</span>}
              <button type="button" onClick={() => chooseWaypoint(null)}>Effacer le repère</button></div>}
          </div>
          <p>{roadNetworkEnabled ? 'Choisis une porte ou un site : le guidage utilise les passages autorisés pour ton déplacement. Les boucles locales et les liaisons entre régions permettent plusieurs parcours. Dans les traversées sans trace, le sol reste naturel ; le cercle clair indique le prochain passage.' : 'Choisis une porte ou un site pour tracer un itinéraire par les passages praticables. Sur le terrain, le cercle clair indique le prochain passage. Hors du réseau, rejoins une route dégagée pour retrouver le guidage.'} Les relevés rapportés se retrouvent lors des prochaines sorties.</p>
          </>}
        </> : <>
          <p className={styles.pauseLocation}>{region?.name ?? 'Capitale'}{district ? ` · ${district}` : ''}</p>
          {(onCheckpoint || returnFailed) && <div className={styles.checkpointStatus} role={checkpointFailed || returnFailed ? 'alert' : 'status'}>
            <strong>{checkpointFailed ? 'La sortie attend sa sauvegarde' : returnFailed ? 'Le retour attend sa confirmation' : 'Reprise de la traversée disponible'}</strong>
            <p>{checkpointFailed ? 'La progression reste ouverte ici. Réessaie de la conserver avant de fermer cette page.' : returnFailed ? 'Le retour n’a pas pu être enregistré. Ton relevé est conservé : réessaie sans quitter cette page.' : 'La position, les découvertes, les ordres et ta destination sont conservés. Depuis le garage, tu pourras reprendre après avoir fermé le jeu.'}</p>
            {checkpointFailed && <button type="button" onClick={() => preserve()}>Réessayer la sauvegarde</button>}
          </div>}
          <dl className={styles.instructions}>
            <div><dt>Se déplacer</dt><dd>{canopyTrainingV262 ? 'Flèches ou ZQSD : direction et inclinaison · Espace : frein · Prendre le vent : décollage' : 'Flèches ou ZQSD · Maj : poussée · Espace : frein'}</dd></div>
            {!canopyTrainingV262 && <div><dt>Interagir</dt><dd>E : porte, convoi, village, cache, sanctuaire, attaque ou filet selon la proximité</dd></div>}
            {!canopyTrainingV262 && hud.traversalMobilityVersion === 238 && <div><dt>Quitter son transport</dt><dd>F : descendre à l’arrêt sur un sol accessible à pied, puis remonter à proximité. Le véhicule ou la monture reste sur place ; retrouve son repère sur la carte. Termine une livraison chargée avant de descendre.</dd></div>}
            <div><dt>Durée de sortie</dt><dd>{canopyTrainingV262 ? 'Trois minutes de leçon active au maximum. La pause arrête ce temps ; le retour présente les commandes de vol pour vérification.' : '30 minutes de terrain actif au maximum. Un avertissement précède le retour automatique ; la pause et la carte arrêtent ce temps.'}</dd></div>
            <div><dt>Lire le terrain</dt><dd>Les rampes donnent accès aux terrasses. Les ponts et les gués franchissent les coupures du relief.</dd></div>
            {roadNetworkEnabled && <div><dt>Choisir son passage</dt><dd>Les voies larges accueillent les trois modes. Les sentiers étroits se parcourent à pied ; les passages de monture demandent une monture. Les pointillés du désert et des autres traversées sans trace indiquent un sol praticable sans chaussée visible.</dd></div>}
            {explorationEnabled && <div><dt>Explorer</dt><dd>J ouvre le carnet des 60 sites. Arrête-toi à portée et utilise E pour examiner, fouiller, relever un panorama ou te reposer à une halte sûre. Une vigie cartographie les six secteurs de sa région ; rapporte tes nouveaux relevés en rentrant au clan.</dd></div>}
            {!canopyTrainingV262 && instancesEnabled && <div><dt>Entrer dans un lieu</dt><dd>Les grottes, les maisons de clan et l’accueil de la capitale ont un seuil sur la carte. Entre à pied avec E. À l’intérieur, M montre le niveau courant et ses escaliers ; J conserve les relevés. Reviens par la sortie pour retrouver ton point d’entrée et ton transport.</dd></div>}
            {hud.huntsVersion === 242 && <div><dt>Combattre</dt><dd>X : lames de poignet · C : tir plasma · V : esquive. Vise avec l’orientation du chasseur. Les attaques annoncées au sol peuvent être évitées ; la récupération du boss ouvre une faiblesse.</dd></div>}
            {hud.questVersion === 245 && <div><dt>Chasses et rencontres</dt><dd>Les pistes ouvrent des aventures, des poursuites et plusieurs affrontements. E examine les traces et fait avancer les conversations, une réplique par pression. 1 ou 2 choisit une approche sur place. X frappe, C tire et V esquive. Le carnet J conserve tes objectifs et les échanges entendus. Reviens vivant au clan pour consigner les prises et les actes accomplis.</dd></div>}
            {hud.questVersion === 244 && <div><dt>Histoires de terrain</dt><dd>Examine les marques inhabituelles avec E. Le carnet J conserve tes actes et indique la suite. Les décisions se prennent au repère de l’acte ; elles changent l’action suivante. Reviens vivant au clan pour consigner ta progression.</dd></div>}
            {hud.huntContentVersion === 243 && <div><dt>Examiner le terrain</dt><dd>Maintiens E pendant l’examen, à pied et immobile. Relâcher, bouger, attaquer ou subir une menace interrompt le relevé. Le carnet J indique les préalables et la proie attendue ; rapporte les découvertes vivant au clan.</dd></div>}
            {hud.huntsVersion === 242 && <div><dt>Terres élites</dt><dd>Rang Élite, rapport d’expédition régional et contrat du boss souterrain remis au clan. Les passages autorisés accueillent véhicules et montures. Le world boss s’éveille après la chute du dominant et du géant du territoire.</dd></div>}
            {hud.hound && <div><dt>Chien de chasse</dt><dd>1 : revenir · 2 : pister · 3 : rabattre · 4 : attaquer</dd></div>}
          </dl>
          <div className={styles.zoomControls} role="group" aria-label="Distance de la caméra"><span>Caméra</span>{[[.8, 'Vue large'], [1, 'Standard'], [1.25, 'Vue proche']].map(([value, name]) => <button type="button" key={name} aria-pressed={zoom === value} onClick={() => setZoom(Number(value))}>{name}</button>)}</div>
          {hud.huntsVersion === 242 && !huntReturnSecuredV242(hud) && <p className={styles.recordingWarning}>Pour rapporter les contrats et les prises de grande chasse, rejoins physiquement un accueil de clan ou la capitale. Le retour de sécurité récupère le chasseur et son transport, avec leur usure ; les récompenses de cette chasse restent perdues.</p>}
          <div className={styles.pauseFooter}>{!canopyTrainingV262 && <button type="button" onClick={openMap}>Consulter la carte</button>}{explorationEnabled && <button type="button" onClick={openJournal}>Lire le carnet</button>}<button type="button" disabled={suspended} onClick={() => requestReturn()}>{returnFailed ? 'Réessayer le retour' : canopyTrainingV262 ? 'Présenter le vol au comptoir' : hud.huntsVersion === 242 && !huntReturnSecuredV242(hud) ? 'Retour de sécurité · abandonner les prises de chasse' : 'Rentrer à la capitale'}</button></div>
        </>}
      </div>
    </div>}
  </section>;
}

/** Retained export for the native scene QA harness. */
export function drawOpenWorldV225(canvas: HTMLCanvasElement | null, state: OpenWorldStateV225, view: TraversalViewV231 = {}) {
  drawTraversalWorldV231(canvas, state, view);
}
