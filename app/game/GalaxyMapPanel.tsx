"use client";

/* eslint-disable @next/next/no-img-element -- runtime art is generated and stored locally */

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { controlActionShortcut } from "./controlBindingLabels";
import { MISSIONS } from "./data";
import {
  cancelGalaxyAutopilot,
  createGalaxyFlightState,
  engageGalaxyAutopilot,
  galaxyFlightPointFromMapPosition,
  galaxyFlightReturnAnchorId,
  galaxyShipTopDownPose,
  isGalaxyFlightNear,
  normalizeGalaxyFlightInput,
  stepGalaxyFlight,
  type GalaxyFlightNavigationPath,
  type GalaxyFlightPoint,
  type GalaxyFlightState,
} from "./galaxyFlight";
import {
  GALAXY_NAVIGATION,
  GALAXY_BIOME_LABELS,
  GALAXY_BODY_KIND_LABELS,
  GALAXY_BODY_STATUS_LABELS,
  createGalaxyNavigationState,
  getGalaxyNavigationBreadcrumbs,
  getGalaxyNavigationItems,
  getGalaxyNavigationSelection,
  projectGalaxyNavigationV1,
  reduceGalaxyNavigation,
  type GalaxyBodyNode,
  type GalaxyNavigationItem,
  type GalaxyNavigationState,
} from "./galaxyNavigation";
import { GALAXY_SYSTEM_REGISTRY, galaxyOrbitRingGeometry, type GalaxyBodyRegistryEntry } from "./galaxyRegistry";
import { projectPlanetarySystemV1 } from "./systems/planetaryOrbitV1";
import type { PlanetaryExpeditionApproachV1 } from "./systems/planetaryCampaignV1";
import PlanetaryBodySpriteV1 from "./PlanetaryBodySpriteV1";
import planetaryArtStyles from "./PlanetaryBodySpriteV1.module.css";
import {
  GALAXY_SURVEY_RADIUS_V1,
  galaxySurveyRecordV1,
} from "./systems/galaxySurveyV1";
import {
  SPACE_ROUTES_V159,
  SPACE_ROUTE_TYPES_V159,
  spaceSystemNameV159,
} from "./systems/spaceRoutesV159";
import strategicStyles from "./GalaxyStrategicV1.module.css";
import hudStyles from "./StellarAtlasHudV1.module.css";
import StellarAtlasDrawerV1 from "./StellarAtlasDrawerV1";
import {
  STELLAR_DRAWERS_CLOSED_V1,
  STELLAR_DRAWERS_V1,
  reduceStellarDrawersV1,
  stellarContextCardV1,
  stellarDrawerAvailableV1,
  stellarDrawerOpenV1,
  STELLAR_CHART_FIT_V1,
  STELLAR_CHART_FRAMING_IDENTITY_V1,
  stellarHudCssVarsV1,
  stellarTopDrawerV1,
  stellarZoomedPointV1,
  stellarGlyphCounterScaleV1,
  stellarCompactHudV1,
  stellarChartLayoutCachedV1,
  stellarLabelNeedsLeaderV1,
  type StellarLabelPlacementV1,
  type StellarChartPointV1,
  type StellarContextCardV1,
  type StellarRectV1,
  type StellarDrawerIdV1,
  type StellarHudContextV1,
} from "./systems/stellarAtlasHudV1";
import SpaceHuntBoardV4 from "./SpaceHuntBoardV4";
import SpaceStationPortV6 from "./SpaceStationPortV6";
import GalaxyOperationalRadarV4 from "./GalaxyOperationalRadarV4";
import { galaxyOperationalContactsV4, type GalaxyRadarContactV4 } from "./systems/galaxyOperationalRadarV4";
import { galaxyShipScreenScaleV4 } from "./systems/galaxyShipScaleV4";
import { spaceFleetInterceptV14, type SpaceFleetInterceptPredictionV14 } from "./systems/spaceFleetInterceptionV14";
import { SPACE_HUNT_SITES_V4 } from "./systems/spaceHuntSitesV4";
import {
  planSpaceCourseV3,
  SPACE_COURSE_PREFERENCES_V3,
  type SpaceCoursePreferenceV3,
} from "./systems/spaceItineraryProfilesV3";
import type { InterstellarTrafficV2 } from "./systems/interstellarTrafficV2";
import {
  movingTrafficForV3,
  trafficWatchForV3,
  SPACE_TRAFFIC_INTERACTION_RANGE_V3,
  SPACE_TRAFFIC_SHADOW_STEPS_V3,
  type MovingSpaceContactV3,
} from "./systems/spaceTrafficPatrolV3";
import {
  stationReconForV3,
  stationReconStepsV3,
  stationProfileV3,
  STATION_RECON_RANGE_V3,
} from "./systems/spaceStationOpsV3";
import type { SpaceTravelContactV1 } from "./systems/spaceTravelBoardingV1";
import { GalaxyRouteDestinationContext } from "./GalaxyRouteDestinationContext";
import orbitalStyles from "./OrbitalSignalsV175.module.css";
import {
  ORBITAL_SIGNAL_RANGE_V175,
  orbitalSignalsInV175,
  orbitalProgressV175,
} from "./systems/orbitalSignalsV175";
import type {
  SpacePersonalShipV159,
  SpaceRoutesActionV159,
  SpaceRoutesResultV159,
  SpaceRoutesStateV159,
} from "./systems/spaceRoutesV159";
import { calculateMissionMastery, getMissionReplayGoals } from "./missionMastery";
import replayStyles from "./MissionReplayGoals.module.css";
import {
  GALAXY_V10_BACKGROUNDS,
  galaxyBodyVisualPath,
  galaxySystemBackgroundPath,
} from "./galaxyVisuals";
import { backgroundPathForBiome } from "./worldScreens";
import {
  DEFAULT_CONTROL_BINDINGS,
  matchesControlAction,
  matchingControlActions,
  type ControlBindings,
} from "./systems/controlBindings";
import ShipHullImage from "./ShipHullImage";
import {
  shipForId,
  shipTopAssetPath,
  type ShipId,
} from "./shipCatalogue";
import type {
  MissionDefinition,
  MissionId,
  MissionProgress,
} from "./types";

const InterstellarAtlasV2 = lazy(() => import("./InterstellarAtlasV2"));

export interface GalaxyMapPanelProps {
  missionProgress: Readonly<Record<MissionId, MissionProgress>>;
  selectedShipId: ShipId;
  shipHullPaint?: string | null;
  controlBindings?: ControlBindings;
  /** Freeze navigation and input while a higher-priority dialog owns the UI. */
  suspended?: boolean;
  /** Shared active game time; the host remains the only clock owner. */
  planetaryElapsedGameMs?: number;
  renderPlanetaryDossier?: (body: GalaxyBodyRegistryEntry, approach: PlanetaryExpeditionApproachV1) => ReactNode;
  initialState?: GalaxyNavigationState;
  onStateChange?: (state: GalaxyNavigationState) => void;
  onBack: () => void;
  onChooseMission: (mission: MissionDefinition) => void;
  /** A social destination, separate from the eight campaign contracts. */
  onVisitHomeworld?: () => void;
  onOpenWarp?: () => void;
  onVisitEarth?: () => void;
  earthRouteLabel?: string;
  justiceControlLabel?: string;
  onOpenJustice?: () => void;
  /** V159: poste de route typée, rendu sous la carte (état et écritures tenus par l’hôte). */
  routesPanel?: ReactNode;
  /** Existing campaign modes keep their own progression and save owners. */
  onOpenClanWar?: (planetId?: string) => void;
  onOpenReserveDossier?: () => void;
  activeReserveId?: string | null;
  /** Only a chronologically confirmed in-game epoch can spawn future contacts. */
  confirmedYear?: number | null;
  /** A real, pending V159/V1 route contact; no fictitious boarding from ambient traffic. */
  routeContact?: SpaceTravelContactV1 | null;
  /** Direct handoff to the existing V1 boarding scene; never spawns a new fight. */
  onEngageRouteContact?: () => void;
  routeContactBoardingBlocked?: boolean;
  orbitalLog?: {
    routes: SpaceRoutesStateV159;
    ship: SpacePersonalShipV159;
    disabled: boolean;
    onAction: (action: SpaceRoutesActionV159) => SpaceRoutesResultV159;
    stationEconomyV6?: {
      marks: number; honor: number;
      unlockedGearIds: readonly import("./types").GearId[];
      gearUpgrades: Readonly<Record<import("./types").GearId,import("./types").UpgradeLevel>>;
      completedMissionIds: readonly MissionId[];
    };
  };
}

const MISSION_BY_ID = Object.freeze(
  Object.fromEntries(MISSIONS.map((mission) => [mission.id, mission])),
) as Readonly<Record<MissionId, MissionDefinition>>;

const FLIGHT_LEVELS = new Set<GalaxyNavigationState["level"]>([
  "galaxy",
  "sector",
  "system",
]);

function actionForItem(item: GalaxyNavigationItem) {
  if (item.kind === "sector") {
    return { type: "open-sector", sectorId: item.id } as const;
  }
  if (item.kind === "system") {
    return { type: "open-system", systemId: item.id } as const;
  }
  if (item.kind === "planet") {
    return { type: "open-planet", planetId: item.id } as const;
  }
  return { type: "open-mission", missionId: item.id as MissionId } as const;
}

function missionPosition(index: number, total: number): GalaxyFlightPoint {
  const angle = -Math.PI / 2 + (Math.PI * 2 * index) / Math.max(1, total);
  return {
    x: 50 + Math.cos(angle) * 30,
    y: 50 + Math.sin(angle) * 27,
  };
}

function spatialPosition(
  level: GalaxyNavigationState["level"],
  source: GalaxyFlightPoint,
  index: number,
  total: number,
): GalaxyFlightPoint {
  let position = source;
  if (level === "galaxy") {
    const sectorRing = [
      { x: 18, y: 29 },
      { x: 50, y: 18 },
      { x: 82, y: 55 },
      { x: 63, y: 79 },
      { x: 27, y: 72 },
    ];
    position = sectorRing[index] ?? source;
  } else if (level === "sector") {
    const systemLayouts: Readonly<Record<number, readonly GalaxyFlightPoint[]>> = {
      1: [{ x: 50, y: 50 }],
      2: [{ x: 27, y: 38 }, { x: 72, y: 64 }],
      3: [{ x: 25, y: 35 }, { x: 50, y: 72 }, { x: 78, y: 55 }],
    };
    position = systemLayouts[total]?.[index] ?? source;
  }
  // The rendered body, its scanner range and its moving autopilot destination
  // share exactly the same projection. Clamping only the marker breaks it.
  if (level === "system") return position;
  const horizontalBounds = { minimum: 9, maximum: 91 };
  const verticalBounds = { minimum: 14, maximum: 82 };
  return {
    x: Math.min(horizontalBounds.maximum, Math.max(horizontalBounds.minimum, position.x)),
    y: Math.min(verticalBounds.maximum, Math.max(verticalBounds.minimum, position.y)),
  };
}

function initialFlightForLevel(
  level: GalaxyNavigationState["level"],
  aspect = 16 / 9,
): GalaxyFlightState {
  return createGalaxyFlightState({
    position: { x: 12 * aspect, y: level === "system" ? 78 : 80 },
    heading: -90,
    bounds: { minX: 0, maxX: 100 * aspect, minY: 0, maxY: 100 },
  });
}

function scannerValues(id: string): readonly number[] {
  let hash = 0;
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  return [0, 1, 2, 3].map((index) => 24 + ((hash >>> (index * 5)) % 72));
}

function movementVector(
  keys: ReadonlySet<string>,
  bindings: ControlBindings,
): GalaxyFlightPoint {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  for (const code of keys) {
    left ||= matchesControlAction("galaxy.flyLeft", code, bindings);
    right ||= matchesControlAction("galaxy.flyRight", code, bindings);
    up ||= matchesControlAction("galaxy.flyUp", code, bindings);
    down ||= matchesControlAction("galaxy.flyDown", code, bindings);
  }
  return normalizeGalaxyFlightInput({
    x: Number(right) - Number(left),
    y: Number(down) - Number(up),
  });
}

export default function GalaxyMapPanel({
  missionProgress,
  selectedShipId,
  shipHullPaint = null,
  controlBindings = DEFAULT_CONTROL_BINDINGS,
  suspended = false,
  planetaryElapsedGameMs = 0,
  renderPlanetaryDossier,
  initialState,
  onStateChange,
  onBack,
  onChooseMission,
  onVisitHomeworld,
  onOpenWarp,
  onVisitEarth,
  earthRouteLabel,
  justiceControlLabel,
  onOpenJustice,
  routesPanel,
  orbitalLog,
  onOpenClanWar,
  onOpenReserveDossier,
  activeReserveId,
  confirmedYear = null,
  routeContact = null,
  onEngageRouteContact,
  routeContactBoardingBlocked = false,
}: GalaxyMapPanelProps) {
  const rootRef = useRef<HTMLElement | null>(null);
  const suspendedRef = useRef(suspended);
  const gamepadReadyRef = useRef(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const heldKeysRef = useRef(new Set<string>());
  const touchInputRef = useRef<GalaxyFlightPoint>({ x: 0, y: 0 });
  const previousPadButtonsRef = useRef(new Set<string>());
  const flightTargetRef = useRef<{
    id: string;
    label: string;
    position: GalaxyFlightPoint;
    signal: boolean;
  } | null>(null);
  const launchActiveRef = useRef<() => void>(() => undefined);
  const navigateBackRef = useRef<() => void>(() => undefined);
  const [state, dispatch] = useReducer(
    (current: GalaxyNavigationState, action: Parameters<typeof reduceGalaxyNavigation>[2]) =>
      reduceGalaxyNavigation(GALAXY_NAVIGATION, current, action),
    initialState ?? createGalaxyNavigationState(),
  );
  const previousNavigationRef = useRef<GalaxyFlightNavigationPath>({
    level: state.level,
    sectorId: state.sectorId,
    systemId: state.systemId,
    planetId: state.planetId,
  });
  const [stageAspect, setStageAspect] = useState(16 / 9);
  const [stagePixelWidth,setStagePixelWidth] = useState(1280);
  const stageAspectRef = useRef(stageAspect);
  const [flight, setFlight] = useState(() => initialFlightForLevel(state.level, stageAspect));
  const flightRef = useRef(flight);
  const [flightMessage, setFlightMessage] = useState("Pilotage manuel");
  const [stationMessage, setStationMessage] = useState<{ stationId: string, text: string } | null>(null);
  const [orbitalMessage, setOrbitalMessage] = useState<{ systemId: string, text: string } | null>(null);
  const [mapZoom, setMapZoom] = useState(1.15);
  const [coursePreference, setCoursePreference] = useState<SpaceCoursePreferenceV3>("rapide");
  // Stellar atlas HUD V1: at most one side and one bottom drawer; Escape closes the latest.
  const [drawers, dispatchDrawer] = useReducer(reduceStellarDrawersV1, STELLAR_DRAWERS_CLOSED_V1);
  const drawersRef = useRef(drawers);
  useLayoutEffect(() => { drawersRef.current = drawers; }, [drawers]);
  const railButtonsRef = useRef(new Map<StellarDrawerIdV1, HTMLButtonElement>());
  const [previewItemId, setPreviewItemId] = useState<string | null>(null);
  const showTheatre = stellarDrawerOpenV1(drawers, "theatres");
  /** Closes one drawer and gives focus back to its rail button (or the chart). */
  const closeDrawerRestoringFocus = useCallback((id: StellarDrawerIdV1) => {
    dispatchDrawer({ type: "close", id });
    window.requestAnimationFrame(() => {
      const opener = railButtonsRef.current.get(id);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      else stageRef.current?.focus({ preventScroll: true });
    });
  }, []);
  const [selectedTrafficId, setSelectedTrafficId] = useState<string | null>(null);
  const [trafficMessage, setTrafficMessage] = useState<string | null>(null);
  const [surveyMessage, setSurveyMessage] = useState<string | null>(null);
  const [lastSurveyPulse, setLastSurveyPulse] = useState<{
    systemId: string; x: number; y: number; aspect: number; sequence: number;
  } | null>(null);
  const selectedShip = shipForId(selectedShipId);
  const mapShipScaleV4=galaxyShipScreenScaleV4(selectedShipId,state.level,mapZoom,stagePixelWidth);

  const clearFlightInputs = useCallback(() => {
    heldKeysRef.current.clear();
    touchInputRef.current = { x: 0, y: 0 };
    previousPadButtonsRef.current.clear();
    gamepadReadyRef.current = false;
  }, []);

  // A ship docked at a station must not move through the flight simulation.
  // The station interior's own room/undock controls remain live and saved.
  const portDockedV6 = !!orbitalLog?.routes.stationPortV6?.active;
  // Keep the same route/position mounted, but never replay controls held before
  // a dialog, tab switch, dock or window blur. A pad must return to neutral.
  useLayoutEffect(() => {
    suspendedRef.current = suspended || portDockedV6;
    clearFlightInputs();
  }, [clearFlightInputs, suspended, portDockedV6]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) clearFlightInputs();
    };
    window.addEventListener("blur", clearFlightInputs);
    window.addEventListener("pagehide", clearFlightInputs);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("blur", clearFlightInputs);
      window.removeEventListener("pagehide", clearFlightInputs);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [clearFlightInputs]);

  const navigation = useMemo(
    () => projectGalaxyNavigationV1(GALAXY_NAVIGATION, planetaryElapsedGameMs),
    [planetaryElapsedGameMs],
  );
  const items = useMemo(
    () => getGalaxyNavigationItems(navigation, state),
    [navigation, state],
  );
  const selection = useMemo(
    () => getGalaxyNavigationSelection(navigation, state),
    [navigation, state],
  );
  const breadcrumbs = useMemo(
    () => getGalaxyNavigationBreadcrumbs(navigation, state),
    [navigation, state],
  );

  const itemPositions = useMemo(() => {
    const positions = new Map<string, GalaxyFlightPoint>();
    items.forEach((item, index) => {
      const sector = GALAXY_NAVIGATION.sectors.find(({ id }) => id === item.id);
      const system = selection.sector?.systems.find(({ id }) => id === item.id);
      const body = selection.system?.bodies.find(({ id }) => id === item.id);
      positions.set(item.id, spatialPosition(
        state.level,
        sector?.position ?? system?.position ?? body?.position ?? missionPosition(index, items.length),
        index,
        items.length,
      ));
    });
    return positions;
  }, [items, selection.sector, selection.system, state.level]);
  const itemPositionsRef = useRef(itemPositions);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemPositionsRef.current = itemPositions;
    itemsRef.current = items;
  }, [itemPositions, items]);

  const activeItem = state.level === "mission"
    ? items.find(({ id }) => id === state.missionId) ?? items[0] ?? null
    : items[state.cursorIndex] ?? items[0] ?? null;
  const activeMission = selection.mission
    ? MISSION_BY_ID[selection.mission.id]
    : null;
  const previewSector = state.level === "galaxy"
    ? GALAXY_NAVIGATION.sectors.find(({ id }) => id === activeItem?.id) ?? null
    : selection.sector;
  const previewSystem = state.level === "sector"
    ? selection.sector?.systems.find(({ id }) => id === activeItem?.id) ?? null
    : selection.system;
  const previewBody = state.level === "system"
    ? selection.system?.bodies.find(({ id }) => id === activeItem?.id) ?? null
    : selection.planet;
  const dossierBody = useMemo(() => {
    if (!previewBody) return null;
    const system = GALAXY_SYSTEM_REGISTRY.find(system => system.bodies.some(body => body.id === previewBody.id));
    return system
      ? projectPlanetarySystemV1(system.bodies, planetaryElapsedGameMs).find(body => body.id === previewBody.id) ?? null
      : null;
  }, [previewBody, planetaryElapsedGameMs]);
  const supportsFlight = FLIGHT_LEVELS.has(state.level);
  const activeMapPosition = activeItem ? itemPositions.get(activeItem.id) : null;
  const activeFlightPosition = activeMapPosition
    ? galaxyFlightPointFromMapPosition(activeMapPosition, stageAspect)
    : null;
  const canEnterActive = supportsFlight && activeFlightPosition
    ? isGalaxyFlightNear(flight.position, activeFlightPosition, 4.5)
    : false;
  const shipVisualPose = galaxyShipTopDownPose(flight.heading);
  const mapAnchor = { x: flight.position.x / stageAspect, y: flight.position.y };
  const zoomedPosition = (position: GalaxyFlightPoint): GalaxyFlightPoint => ({
    x: mapAnchor.x + (position.x - mapAnchor.x) * mapZoom,
    y: mapAnchor.y + (position.y - mapAnchor.y) * mapZoom,
  });
  const displayedSystemId = state.level === "system" ? selection.system?.id : null;
  const radarContactsV4=useMemo(()=>galaxyOperationalContactsV4({
    systemId:displayedSystemId??null,
    confirmedYear,
    surveyedBodyIds:orbitalLog?.routes.galaxySurveys?.find(row=>row.systemId===displayedSystemId)?.bodyIds??[],
    stationRecon:orbitalLog?.routes.stationReconV3,
    orbitalReceipts:orbitalLog?.routes.orbitalSignals,
    elapsedGameMs:planetaryElapsedGameMs,
  }),[displayedSystemId,confirmedYear,orbitalLog?.routes.galaxySurveys,
    orbitalLog?.routes.stationReconV3,orbitalLog?.routes.orbitalSignals,planetaryElapsedGameMs]);
  const systemSignals = displayedSystemId && orbitalLog ? orbitalSignalsInV175(displayedSystemId) : [];
  const patrolWatch = displayedSystemId
    ? trafficWatchForV3(orbitalLog?.routes.trafficWatchV3, displayedSystemId, confirmedYear)
    : null;
  const traffic = useMemo(() =>
    displayedSystemId && orbitalLog
      ? movingTrafficForV3({
          systemId: displayedSystemId,
          campaignOwner: orbitalLog.routes.ownerCreatedAt,
          confirmedYear,
        }, orbitalLog.routes.trafficWatchV3)
      : [],
    [displayedSystemId, orbitalLog, confirmedYear],
  );
  const selectedTraffic = traffic.find(contact => contact.id === selectedTrafficId) ?? null;
  const selectedTrafficReport = patrolWatch?.reports.find(report => report.id === selectedTrafficId) ?? null;
  const fleetPredictionV14 = selectedTraffic && displayedSystemId && orbitalLog
    ? spaceFleetInterceptV14({
        systemId:displayedSystemId,
        campaignOwner:orbitalLog.routes.ownerCreatedAt,
        confirmedYear,
      },orbitalLog.routes.trafficWatchV3,{
        x:flight.position.x/stageAspect,y:flight.position.y,
      },stageAspect,selectedTraffic.id)
    : null;
  const trafficNear = selectedTraffic
    ? isGalaxyFlightNear(flight.position,
        galaxyFlightPointFromMapPosition({ x: selectedTraffic.x, y: selectedTraffic.y }, stageAspect),
        SPACE_TRAFFIC_INTERACTION_RANGE_V3)
    : false;
  // A watching round can move the selected ship while the autopilot is approaching.
  // Retarget its latest saved position rather than chasing an obsolete marker.
  useEffect(() => {
    const target = flightTargetRef.current;
    const contact = target && traffic.find(candidate =>
      candidate.id === target.id || target.id === "intercept-" + candidate.id);
    if (!target || !contact) return;
    flightTargetRef.current = {
      ...target,
      position: galaxyFlightPointFromMapPosition({ x: contact.x, y: contact.y }, stageAspectRef.current),
    };
  }, [traffic]);
  const survey = displayedSystemId
    ? galaxySurveyRecordV1(orbitalLog?.routes.galaxySurveys, displayedSystemId)
    : null;
  const surveyTotal = (selection.system?.bodies.length ?? 0) + systemSignals.length;
  const surveyDiscovered = (survey?.bodyIds.length ?? 0) + (survey?.signalIds.length ?? 0);
  const surveyCoverage = surveyTotal ? Math.round((100 * surveyDiscovered) / surveyTotal) : 0;
  const surveyExposureCost = displayedSystemId && SPACE_ROUTES_V159.some(
    route => route.type === "interdite" && route.systems.includes(displayedSystemId),
  ) ? 32 : 16;
  const routeOrigin = orbitalLog?.routes.trip?.toSystemId ?? orbitalLog?.routes.currentSystemId ?? null;
  const routeDestination = state.level === "sector" || state.level === "system"
    ? previewSystem?.id ?? null
    : null;
  const itinerary = routeOrigin && routeDestination
    ? planSpaceCourseV3(routeOrigin, routeDestination, coursePreference)
    : null;
  const orbitalDenial = orbitalLog && (
    orbitalLog.ship.docked || !orbitalLog.ship.owned ? orbitalLog.ship.reason ?? "Vaisseau personnel requis."
      : orbitalLog.ship.shipId !== selectedShipId ? "Sélectionne la coque acquise au chantier naval."
      : orbitalLog.routes.location.kind === "route" ? "Termine le trajet intersystème."
      : orbitalLog.routes.currentSystemId !== displayedSystemId ? "Rejoins ce système avec le registre des routes."
      : null
  );
  const signalJournal = orbitalLog?.routes.orbitalSignals;
  const trailProgress = useMemo(
    () => displayedSystemId && !orbitalDenial ? orbitalProgressV175(signalJournal, displayedSystemId) : null,
    [signalJournal, displayedSystemId, orbitalDenial],
  );
  const orbitalEntries = systemSignals.map(signal => {
    const receipt = orbitalLog?.routes.orbitalSignals?.find(entry => entry.signalId === signal.id);
    const step = signal.steps[receipt?.observations.length ?? 0];
    const target = step && galaxyFlightPointFromMapPosition(step.position, stageAspect);
    return { signal, receipt, step, near: !!target && isGalaxyFlightNear(flight.position, target, ORBITAL_SIGNAL_RANGE_V175) };
  });
  const orbitalControlsDisabled = suspended || !!orbitalLog?.disabled || !!orbitalDenial;
  const surveyControlsDisabled = orbitalControlsDisabled || !orbitalLog || !displayedSystemId;
  const trafficControlsDisabled = surveyControlsDisabled;
  const targetStation = state.level === "system" && previewBody?.bodyKind === "station"
    ? previewBody : null;
  const stationReceipt = targetStation
    ? stationReconForV3(orbitalLog?.routes.stationReconV3, targetStation.id)
    : null;
  const stationSteps = targetStation ? stationReconStepsV3(targetStation.id, planetaryElapsedGameMs) : [];
  const stationStep = stationSteps[stationReceipt?.stage ?? 0];
  const stationProfile = targetStation ? stationProfileV3(targetStation.id) : null;
  const stationOutsideEra = !!stationProfile?.confirmedEra &&
    (confirmedYear === null || confirmedYear < 2090 || confirmedYear > 2385);
  const stationNear = !!stationStep && isGalaxyFlightNear(
    flight.position, galaxyFlightPointFromMapPosition(stationStep.position, stageAspect), STATION_RECON_RANGE_V3,
  );
  // Resolve by identity on every simulation step, so a route follows a body
  // after the shared clock advances instead of its old click coordinates.
  const liveTargetPositionsRef = useRef(new Map<string, GalaxyFlightPoint>());
  useLayoutEffect(() => {
    const positions = new Map(itemPositions);
    if (displayedSystemId) {
      for (const body of selection.system?.bodies ?? []) {
        positions.set("port-" + body.id, body.position);
        positions.set("hunt-" + body.id, body.position);
      }
      for (const contact of radarContactsV4) positions.set("radar-" + contact.id, contact.position);
      if (targetStation && stationStep) positions.set("station-" + targetStation.id, stationStep.position);
    }
    liveTargetPositionsRef.current = positions;
  }, [itemPositions, displayedSystemId, selection.system, radarContactsV4, targetStation, stationStep]);
  const runSurveyPulse = () => {
    if (surveyControlsDisabled || !orbitalLog || !displayedSystemId || suspendedRef.current) return;
    const aspect = stageAspectRef.current;
    const x = flightRef.current.position.x / aspect;
    const y = flightRef.current.position.y;
    const result = orbitalLog.onAction({
      kind: "survey-pulse",
      systemId: displayedSystemId,
      flightHull: selectedShipId,
      position: { x, y },
      aspect,
    });
    setSurveyMessage(result.message);
    if (result.accepted) {
      setLastSurveyPulse(previous => ({
        systemId: displayedSystemId, x, y, aspect, sequence: (previous?.sequence ?? 0) + 1,
      }));
    }
  };

  const runSilentSensors = () => {
    if (surveyControlsDisabled || !orbitalLog || !displayedSystemId || suspendedRef.current) return;
    const result = orbitalLog.onAction({
      kind: "survey-silence",
      systemId: displayedSystemId,
      flightHull: selectedShipId,
    });
    setSurveyMessage(result.message);
  };

  const advanceTrafficWatch = () => {
    if (trafficControlsDisabled || !orbitalLog || !displayedSystemId || suspendedRef.current) return;
    const result = orbitalLog.onAction({
      kind: "traffic-watch",
      systemId: displayedSystemId,
      flightHull: selectedShipId,
    });
    setTrafficMessage(result.message);
  };

  const runStationRecon = () => {
    if (trafficControlsDisabled || stationOutsideEra || !stationStep || !targetStation ||
        !orbitalLog || !displayedSystemId || suspendedRef.current) return;
    const aspect = stageAspectRef.current;
    const { x, y } = flightRef.current.position;
    const result = orbitalLog.onAction({
      kind: stationStep.order, systemId: displayedSystemId, stationId: targetStation.id,
      flightHull: selectedShipId, position: { x: x / aspect, y }, aspect,
    });
    setStationMessage({ stationId: targetStation.id, text: result.message });
  };

  const runTrafficCommand = (kind: "traffic-identify" | "traffic-hail" | "traffic-shadow") => {
    if (trafficControlsDisabled || !orbitalLog || !displayedSystemId || !selectedTraffic || suspendedRef.current) return;
    const aspect = stageAspectRef.current;
    const flightPosition = flightRef.current.position;
    const result = orbitalLog.onAction({
      kind,
      systemId: displayedSystemId,
      contactId: selectedTraffic.id,
      flightHull: selectedShipId,
      position: { x: flightPosition.x / aspect, y: flightPosition.y },
      aspect,
    });
    setTrafficMessage(result.message);
  };

  const keyboardFlightHelp = `Carte ${state.level}. Pilotage : ${controlActionShortcut("galaxy.flyLeft", controlBindings)}, ${controlActionShortcut("galaxy.flyRight", controlBindings)}, ${controlActionShortcut("galaxy.flyUp", controlBindings)}, ${controlActionShortcut("galaxy.flyDown", controlBindings)}. Cibles : ${controlActionShortcut("galaxy.previousTarget", controlBindings)} et ${controlActionShortcut("galaxy.nextTarget", controlBindings)}. Voyager : ${controlActionShortcut("galaxy.activate", controlBindings)}.`;

  const navigateBack = useCallback(() => {
    if (suspendedRef.current) return;
    const latestDrawer = stellarTopDrawerV1(drawersRef.current);
    if (latestDrawer) {
      closeDrawerRestoringFocus(latestDrawer);
      return;
    }
    if (state.level === "galaxy") onBack();
    else dispatch({ type: "back" });
  }, [closeDrawerRestoringFocus, onBack, state.level]);

  const returnToGalaxy = useCallback(() => {
    if (suspendedRef.current) return;
    dispatch({ type: "reset" });
    window.requestAnimationFrame(() => {
      if (!suspendedRef.current) stageRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const focusItem = useCallback((index: number) => {
    if (suspendedRef.current) return;
    if (items.length <= 1 || index === state.cursorIndex) return;
    const forward = (index - state.cursorIndex + items.length) % items.length;
    const backward = (state.cursorIndex - index + items.length) % items.length;
    const direction = forward <= backward ? 1 : -1;
    const count = Math.min(forward, backward);
    for (let step = 0; step < count; step += 1) {
      dispatch({ type: "move", delta: direction as -1 | 1 });
    }
  }, [items.length, state.cursorIndex]);

  const openItem = useCallback((item: GalaxyNavigationItem) => {
    if (suspendedRef.current) return;
    dispatch(actionForItem(item));
    window.requestAnimationFrame(() => {
      if (!suspendedRef.current) stageRef.current?.focus({ preventScroll: true });
    });
  }, []);

  const cancelActiveRoute = useCallback(() => {
    if (suspendedRef.current) return;
    if (flightRef.current.mode !== "autopilot") return;
    const next = cancelGalaxyAutopilot(flightRef.current);
    flightTargetRef.current = null;
    flightRef.current = next;
    setFlight(next);
    setFlightMessage("Trajectoire annulée · nouvelle cible sélectionnée");
  }, []);

  const traceFlightTarget = useCallback((id: string, label: string, position: GalaxyFlightPoint, signal = false) => {
    if (suspendedRef.current) return;
    if (isGalaxyFlightNear(flightRef.current.position, position, 4.5)) {
      const next = cancelGalaxyAutopilot(flightRef.current);
      flightTargetRef.current = null;
      flightRef.current = next;
      setFlight(next);
      setFlightMessage(signal ? `${label} à portée · confirme le geste du relevé` :
        `${label} à portée · ${controlActionShortcut("galaxy.activate", controlBindings)} / A pour entrer`);
      return;
    }
    const next = engageGalaxyAutopilot(flightRef.current, id);
    flightTargetRef.current = { id, label, position, signal };
    flightRef.current = next;
    setFlight(next);
    setFlightMessage(`Trajectoire verrouillée : ${label}`);
  }, [controlBindings]);

  const traceFleetInterceptV14 = () => {
    if(!fleetPredictionV14?.canPlotIntercept||!fleetPredictionV14.intercept||
        trafficControlsDisabled||suspendedRef.current)return;
    const intercept=fleetPredictionV14.intercept;
    stageRef.current?.focus({preventScroll:true});
    traceFlightTarget("intercept-"+fleetPredictionV14.id,
      "Rendez-vous radar · "+fleetPredictionV14.label,
      galaxyFlightPointFromMapPosition(intercept,stageAspectRef.current));
  };

  const traceTraffic = (contact: InterstellarTrafficV2) => {
    if (suspendedRef.current) return;
    stageRef.current?.focus({ preventScroll: true });
    setSelectedTrafficId(contact.id);
    setTrafficMessage(null);
    traceFlightTarget(contact.id, contact.label,
      galaxyFlightPointFromMapPosition({ x: contact.x, y: contact.y }, stageAspectRef.current));
  };

  const locateSpaceStation = (systemId: string, bodyId: string) => {
    if (suspendedRef.current) return;
    const sector = GALAXY_NAVIGATION.sectors.find(entry => entry.systems.some(system => system.id === systemId));
    if (!sector || !sector.systems.find(system => system.id === systemId)?.bodies.some(body => body.id === bodyId)) return;
    // open-planet already resolves the sector/system path atomically in the
    // authoritative reducer; never step through transient, mismatched levels.
    dispatch({ type: "open-planet", planetId: bodyId });
    dispatchDrawer({ type: "close", id: "theatres" });
    setSelectedTrafficId(null);
  };

  const locateSpaceHuntSite = (systemId: string, bodyId: string) => {
    if (suspendedRef.current) return;
    const system = GALAXY_NAVIGATION.systems.find(entry => entry.id === systemId);
    if (!system?.bodies.some(body => body.id === bodyId)) return;
    // A site may be situated on a planet, an orbital station or a nearby
    // derelict. Open the SYSTEM so the flight and hunt board stay available.
    dispatch({ type: "open-system", systemId });
    dispatchDrawer({ type: "close", id: "theatres" });
    setSelectedTrafficId(null);
  };

  const traceOrbitalApproach = (id: string, title: string, position: GalaxyFlightPoint) => {
    if (orbitalControlsDisabled) return;
    stageRef.current?.focus({ preventScroll: true });
    traceFlightTarget(id, title, galaxyFlightPointFromMapPosition(position, stageAspectRef.current), true);
  };

  const traceRouteToItem = useCallback((item: GalaxyNavigationItem, index: number) => {
    if (suspendedRef.current) return;
    focusItem(index);
    const mapPosition = itemPositions.get(item.id);
    if (!supportsFlight || !mapPosition) {
      openItem(item);
      return;
    }
    traceFlightTarget(item.id, item.label, galaxyFlightPointFromMapPosition(mapPosition, stageAspectRef.current));
  }, [focusItem, itemPositions, openItem, supportsFlight, traceFlightTarget]);

  const launchActive = useCallback(() => {
    if (suspendedRef.current) return;
    if (!activeItem) return;
    const mapPosition = itemPositions.get(activeItem.id);
    if (!supportsFlight || !mapPosition) {
      openItem(activeItem);
      return;
    }
    const position = galaxyFlightPointFromMapPosition(mapPosition, stageAspectRef.current);
    if (isGalaxyFlightNear(flightRef.current.position, position, 4.5)) {
      flightTargetRef.current = null;
      openItem(activeItem);
      return;
    }
    traceRouteToItem(activeItem, Math.max(0, items.indexOf(activeItem)));
  }, [activeItem, itemPositions, items, openItem, supportsFlight, traceRouteToItem]);

  useEffect(() => {
    onStateChange?.(state);
  }, [onStateChange, state]);

  useEffect(() => {
    const previousNavigation = previousNavigationRef.current;
    const returnAnchorId = galaxyFlightReturnAnchorId(previousNavigation, state.level);
    const returnAnchor = returnAnchorId
      ? itemPositionsRef.current.get(returnAnchorId)
      : null;
    const reset = returnAnchor
      ? createGalaxyFlightState({
          position: galaxyFlightPointFromMapPosition(returnAnchor, stageAspectRef.current),
          heading: -90,
          bounds: {
            minX: 0,
            maxX: 100 * stageAspectRef.current,
            minY: 0,
            maxY: 100,
          },
        })
      : initialFlightForLevel(state.level, stageAspectRef.current);
    previousNavigationRef.current = {
      level: state.level,
      sectorId: state.sectorId,
      systemId: state.systemId,
      planetId: state.planetId,
    };
    flightTargetRef.current = null;
    flightRef.current = reset;
    heldKeysRef.current.clear();
    touchInputRef.current = { x: 0, y: 0 };
    const frame = window.requestAnimationFrame(() => {
      setFlight(reset);
      setFlightMessage(returnAnchorId && returnAnchor
        ? `Retour à proximité de ${itemsRef.current.find(({ id }) => id === returnAnchorId)?.label ?? "la dernière position"}`
        : state.level === "planet" || state.level === "mission"
          ? "Scanner orbital en ligne"
          : "Pilotage manuel");
    });
    return () => window.cancelAnimationFrame(frame);
  }, [state.level, state.missionId, state.planetId, state.sectorId, state.systemId]);

  useEffect(() => {
    if (suspended) return;
    const frame = window.requestAnimationFrame(() => {
      if (!suspendedRef.current) stageRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [suspended]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (!entry || entry.contentRect.height <= 0) return;
      const pixels=Math.round(entry.contentRect.width);
      setStagePixelWidth(previous=>Math.abs(previous-pixels)>2?pixels:previous);
      const nextAspect = Math.min(4, Math.max(0.75, entry.contentRect.width / entry.contentRect.height));
      const previousAspect = stageAspectRef.current;
      if (Math.abs(nextAspect - previousAspect) < 0.005) return;
      const scale = nextAspect / previousAspect;
      stageAspectRef.current = nextAspect;
      setStageAspect(nextAspect);
      if (flightTargetRef.current) {
        flightTargetRef.current = {
          ...flightTargetRef.current,
          position: {
            x: flightTargetRef.current.position.x * scale,
            y: flightTargetRef.current.position.y,
          },
        };
      }
      const current = flightRef.current;
      const resized = {
        ...current,
        position: { x: current.position.x * scale, y: current.position.y },
      };
      flightRef.current = resized;
      setFlight(resized);
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    launchActiveRef.current = launchActive;
    navigateBackRef.current = navigateBack;
  }, [launchActive, navigateBack]);

  useEffect(() => {
    let frame = 0;
    let previousTime = performance.now();

    const tick = (time: number) => {
      const dt = Math.min(80, time - previousTime);
      previousTime = time;
      const active = !suspendedRef.current && !document.hidden &&
        document.hasFocus() && Boolean(rootRef.current?.contains(document.activeElement));
      if (!active) {
        clearFlightInputs();
        frame = window.requestAnimationFrame(tick);
        return;
      }
      let pad: Gamepad | null | undefined;
      try { pad = Array.from(navigator.getGamepads?.() ?? []).find(Boolean); }
      catch { /* The flight still accepts keyboard/touch when gamepad access is denied. */ }
      if (!pad) {
        gamepadReadyRef.current = false;
      } else if (!gamepadReadyRef.current) {
        const neutral = Math.abs(pad.axes[0] ?? 0) <= 0.16 &&
          Math.abs(pad.axes[1] ?? 0) <= 0.16 &&
          !pad.buttons.some((button) => button.pressed);
        if (neutral) gamepadReadyRef.current = true;
        else pad = undefined;
      }
      const padInput = pad
        ? normalizeGalaxyFlightInput({ x: pad.axes[0] ?? 0, y: pad.axes[1] ?? 0 })
        : { x: 0, y: 0 };
      const keyboardInput = movementVector(
        heldKeysRef.current,
        controlBindings,
      );
      const input = normalizeGalaxyFlightInput({
        x: keyboardInput.x + touchInputRef.current.x + (Math.abs(padInput.x) > 0.16 ? padInput.x : 0),
        y: keyboardInput.y + touchInputRef.current.y + (Math.abs(padInput.y) > 0.16 ? padInput.y : 0),
      });

      if (Math.hypot(input.x, input.y) > 0.08 && flightTargetRef.current) {
        flightTargetRef.current = null;
        setFlightMessage("Pilotage manuel");
      }

      if (supportsFlight) {
        const current = flightRef.current;
        const target = flightTargetRef.current;
        const liveTargetPosition = target ? liveTargetPositionsRef.current.get(target.id) : null;
        if (target && liveTargetPosition) {
          target.position = galaxyFlightPointFromMapPosition(liveTargetPosition, stageAspectRef.current);
        }
        const next = stepGalaxyFlight(
          current,
          input,
          dt,
          target ? { id: target.id, position: target.position } : null,
          {
            bounds: {
              minX: 4 * stageAspectRef.current,
              maxX: 96 * stageAspectRef.current,
              minY: 8,
              maxY: 82,
            },
          },
        );
        flightRef.current = next;
        if (
          next.position.x !== current.position.x ||
          next.position.y !== current.position.y ||
          next.velocity.x !== current.velocity.x ||
          next.velocity.y !== current.velocity.y ||
          next.heading !== current.heading ||
          next.mode !== current.mode ||
          next.targetId !== current.targetId
        ) {
          setFlight(next);
        }

        if (target && current.mode === "autopilot" && next.mode === "manual" && next.targetId === null) {
          flightTargetRef.current = null;
          setFlightMessage(
            target.signal ? `${target.label} à portée · confirme le geste du relevé` :
              `${target.label} à portée · ${controlActionShortcut("galaxy.activate", controlBindings)} / A pour entrer`,
          );
        }
      }

      if (pad) {
        const pressed = new Set<string>();
        let changedTarget = false;
        if (pad.buttons[4]?.pressed || pad.buttons[14]?.pressed) pressed.add("previous");
        if (pad.buttons[5]?.pressed || pad.buttons[15]?.pressed) pressed.add("next");
        if (pad.buttons[0]?.pressed) pressed.add("activate");
        if (pad.buttons[1]?.pressed) pressed.add("back");
        for (const command of pressed) {
          if (previousPadButtonsRef.current.has(command)) continue;
          if (command === "previous") {
            cancelActiveRoute();
            dispatch({ type: "move", delta: -1 });
            changedTarget = true;
          }
          if (command === "next") {
            cancelActiveRoute();
            dispatch({ type: "move", delta: 1 });
            changedTarget = true;
          }
          if (command === "activate" && !changedTarget) launchActiveRef.current();
          if (command === "back") navigateBackRef.current();
        }
        previousPadButtonsRef.current = pressed;
      } else {
        previousPadButtonsRef.current = new Set<string>();
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [cancelActiveRoute, clearFlightInputs, controlBindings, supportsFlight]);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (suspendedRef.current) return;
    if (event.target !== event.currentTarget) return;
    const actions = matchingControlActions(
      "galaxy",
      event.nativeEvent,
      controlBindings,
    );
    const isMovement = actions.some((actionId) =>
      actionId === "galaxy.flyLeft" ||
      actionId === "galaxy.flyRight" ||
      actionId === "galaxy.flyUp" ||
      actionId === "galaxy.flyDown"
    );
    if (event.repeat && !isMovement) return;
    if (supportsFlight && isMovement) {
      event.preventDefault();
      heldKeysRef.current.add(event.code);
      if (flightRef.current.mode === "autopilot") {
        const next = cancelGalaxyAutopilot(flightRef.current);
        flightTargetRef.current = null;
        flightRef.current = next;
        setFlight(next);
        setFlightMessage("Pilotage manuel");
      }
      return;
    }
    if (
      actions.includes("galaxy.previousTarget") ||
      actions.includes("galaxy.nextTarget")
    ) {
      event.preventDefault();
      cancelActiveRoute();
      dispatch({
        type: "move",
        delta: actions.includes("galaxy.previousTarget") ? -1 : 1,
      });
    } else if (actions.includes("galaxy.activate")) {
      event.preventDefault();
      launchActive();
    } else if (actions.includes("galaxy.back")) {
      event.preventDefault();
      navigateBack();
    } else if (actions.includes("galaxy.returnToGalaxy")) {
      event.preventDefault();
      returnToGalaxy();
    }
  };

  const onKeyUp = (event: KeyboardEvent<HTMLElement>) => {
    heldKeysRef.current.delete(event.code);
  };

  const setTouchDirection = useCallback((event: PointerEvent<HTMLButtonElement>) => {
    if (suspendedRef.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    stageRef.current?.focus({ preventScroll: true });
    touchInputRef.current = {
      x: Number(event.currentTarget.dataset.flightX ?? 0),
      y: Number(event.currentTarget.dataset.flightY ?? 0),
    };
  }, []);
  const clearTouchDirection = useCallback(() => {
    touchInputRef.current = { x: 0, y: 0 };
  }, []);
  const setKeyDirection = useCallback((event: KeyboardEvent<HTMLButtonElement>) => {
    if (suspendedRef.current) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    touchInputRef.current = {
      x: Number(event.currentTarget.dataset.flightX ?? 0),
      y: Number(event.currentTarget.dataset.flightY ?? 0),
    };
  }, []);

  const mapBackground = state.level === "galaxy"
    ? GALAXY_V10_BACKGROUNDS.galaxy
    : state.level === "sector"
      ? GALAXY_V10_BACKGROUNDS.sector
      : state.level === "system" && selection.system
        ? galaxySystemBackgroundPath(selection.system)
        : GALAXY_V10_BACKGROUNDS.system;
  const levelTitle = state.level === "galaxy"
    ? "Voie des grandes chasses"
    : state.level === "sector"
      ? selection.sector?.name ?? "Secteur inconnu"
      : state.level === "system"
        ? selection.system?.name ?? "Système inconnu"
        : previewBody?.name ?? "Analyse orbitale";

  const hudContext: StellarHudContextV1 = {
    level: state.level,
    hasTarget: !!(previewBody || previewSystem || previewSector),
    hasOrbitalLog: !!orbitalLog,
    hasRoutesPanel: !!routesPanel,
    hasDestinations: !!(onOpenJustice || onVisitHomeworld || onOpenWarp || onVisitEarth),
    portActive: portDockedV6,
  };
  // Drawers that no longer apply (level change, undock) close at render time.
  const [hudLayout, setHudLayout] = useState<{ width: number; height: number; occluders: readonly StellarRectV1[] }>(
    { width: 0, height: 0, occluders: [] });
  // Glyph sizes in layout pixels (nodes, star, markers), for the label layout.
  const [glyphSizes, setGlyphSizes] = useState<GlyphSizesV1>({ nodes: {}, star: null, markers: {} });
  const nodeFullWidthsRef = useRef<Map<string, number>>(new Map());
  const glyphSizesRef = useRef<GlyphSizesV1>({ nodes: {}, star: null, markers: {} });
  // Phone in landscape: one drawer at a time, the chart keeps the rest of the view.
  const compactHud = stellarCompactHudV1(hudLayout.height);
  const reconciledDrawers = reduceStellarDrawersV1(drawers, { type: "reconcile", context: hudContext });
  const shownDrawers = compactHud ? reduceStellarDrawersV1(reconciledDrawers, { type: "single" }) : reconciledDrawers;
  useEffect(() => {
    if (compactHud) dispatchDrawer({ type: "single" });
  }, [compactHud, drawers]);
  const drawerOpen = (id: StellarDrawerIdV1) => stellarDrawerOpenV1(shownDrawers, id);
  const toggleDrawer = (id: StellarDrawerIdV1) => {
    if (suspendedRef.current) return;
    if (drawerOpen(id)) closeDrawerRestoringFocus(id);
    else dispatchDrawer({ type: "open", id });
  };
  const drawerAttention: Partial<Record<StellarDrawerIdV1, boolean>> = {
    couloirs: !!orbitalLog?.routes.trip || !!routeContact,
    chasses: portDockedV6,
    capteurs: orbitalEntries.some(entry => entry.near && !!entry.step),
  };
  // With Relevé open the card folds into the drawer: no hover preview, the locked target's actions only.
  const cardFolded = drawerOpen("releve");
  const previewItem = previewItemId && !cardFolded ? items.find(item => item.id === previewItemId) ?? null : null;
  const cardItem = previewItem ?? activeItem;
  const cardSector = state.level === "galaxy" ? GALAXY_NAVIGATION.sectors.find(({ id }) => id === cardItem?.id) ?? null : null;
  const cardSystem = state.level === "sector" ? selection.sector?.systems.find(({ id }) => id === cardItem?.id) ?? null : null;
  const cardBody = state.level === "system" ? selection.system?.bodies.find(({ id }) => id === cardItem?.id) ?? null : null;
  const contextCard: StellarContextCardV1 | null = supportsFlight && cardItem ? stellarContextCardV1({
    kind: cardBody ? "body" : cardSystem ? "system" : cardSector ? "sector" : "mission",
    kindLabel: cardBody ? GALAXY_BODY_KIND_LABELS[cardBody.bodyKind] : null,
    name: cardBody?.name ?? cardSystem?.name ?? cardSector?.name ?? cardItem.label,
    facts: cardBody ? [["Statut", GALAXY_BODY_STATUS_LABELS[cardBody.status]], ["Danger", cardBody.hazard]]
      : cardSystem ? [["Corps", cardSystem.bodies.length], ["Étoile", cardSystem.starClass]]
        : cardSector ? [["Systèmes", cardSector.systems.length],
          ["Mondes", cardSector.systems.reduce((total, value) => total + value.planets.length, 0)]]
          : [],
    preview: !!previewItem && previewItem.id !== activeItem?.id,
    canEnter: canEnterActive,
    onCourse: flight.mode === "autopilot" && flight.targetId === cardItem.id,
    detailsAvailable: stellarDrawerAvailableV1("releve", hudContext),
  }) : null;
  const lockedTitle = previewBody?.name ?? previewSystem?.name ?? previewSector?.name ?? activeItem?.label ?? null;
  const lockedDescription = previewBody?.summary ?? previewSystem?.description ?? previewSector?.description ?? activeItem?.detail ?? null;

  // Chart framing: HUD surfaces (bar panels, map scale, open drawers, locked
  // card) are measured in stage pixels; the chart layer is then scaled/panned
  // just enough that no selectable point sits under them.
  const lockedCardRectRef = useRef<StellarRectV1 | null>(null);
  const measureHudLayout = useCallback(() => {
    const root = rootRef.current;
    const stage = stageRef.current;
    if (!root || !stage) return;
    // On a narrow screen the drawer rail is below the title. Measure its
    // resting height before reading the drawers, including wrapping and zoom.
    const bar = root.querySelector<HTMLElement>("[data-stellar-hud-bar]");
    if (bar) {
      const height = bar.offsetHeight + "px";
      if (root.style.getPropertyValue("--sah-bar-height") !== height) {
        root.style.setProperty("--sah-bar-height", height);
      }
    }
    const origin = stage.getBoundingClientRect();
    const relative = (box: DOMRect): StellarRectV1 => ({
      left: Math.round(box.left - origin.left), top: Math.round(box.top - origin.top),
      right: Math.round(box.right - origin.left), bottom: Math.round(box.bottom - origin.top),
    });
    const occluders: StellarRectV1[] = [];
    root.querySelectorAll("[data-stellar-hud-bar] > *, [data-stellar-zoom], .galaxy-v10-flight-controls").forEach(element => {
      const box = element.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) occluders.push(relative(box));
    });
    // Drawers slide with a transform: use their resting layout box.
    root.querySelectorAll<HTMLElement>('[data-stellar-drawer][data-open="true"]').forEach(drawer => {
      const parent = drawer.offsetParent?.getBoundingClientRect();
      if (!parent) return;
      const left = parent.left - origin.left + drawer.offsetLeft;
      const top = parent.top - origin.top + drawer.offsetTop;
      occluders.push({ left: Math.round(left), top: Math.round(top),
        right: Math.round(left + drawer.offsetWidth), bottom: Math.round(top + drawer.offsetHeight) });
    });
    // The locked card stays put while a hover preview replaces it: reserve its
    // box, never the preview's, so hovering a node never moves the chart.
    const card = root.querySelector<HTMLElement>("[data-stellar-context-card]");
    if (!card) lockedCardRectRef.current = null;
    else if (card.dataset.preview !== "true") lockedCardRectRef.current = relative(card.getBoundingClientRect());
    if (lockedCardRectRef.current) occluders.push(lockedCardRectRef.current);
    const next = { width: stage.clientWidth, height: stage.clientHeight, occluders };
    setHudLayout(previous => JSON.stringify(previous) === JSON.stringify(next) ? previous : next);
    const sizes: GlyphSizesV1 = { nodes: {}, star: null, markers: {} };
    stage.querySelectorAll<HTMLElement>(".galaxy-v10-node[data-node-id]").forEach(node => {
      const id = node.dataset.nodeId ?? "";
      // Full width is read while the subtitle shows; the compact width from the name alone.
      if (node.dataset.labelCompact !== "true") nodeFullWidthsRef.current.set(id, node.offsetWidth);
      const full = nodeFullWidthsRef.current.get(id) ?? node.offsetWidth;
      const visual = node.querySelector<HTMLElement>(".galaxy-v10-node-visual");
      const title = node.querySelector<HTMLElement>(".galaxy-v10-node-label strong");
      // Not capped by the full width: a long name alone may be wider than the clamped node.
      const compact = (visual?.offsetWidth ?? 58) + 9 + (title?.scrollWidth ?? full) + 10;
      const anchor = Number.parseFloat(getComputedStyle(node).getPropertyValue("--node-anchor-x")) || 33;
      sizes.nodes[id] = { width: full, compactWidth: compact, height: node.offsetHeight, anchor };
    });
    const star = stage.querySelector<HTMLElement>(".galaxy-v10-star");
    // The star is centred on its layout position (translate −50 %): offsetLeft/Top are its centre in the node layer.
    const layer = star?.offsetParent as HTMLElement | null | undefined;
    if (star && layer && layer.offsetWidth > 0 && layer.offsetHeight > 0) {
      sizes.star = { width: star.offsetWidth, height: star.offsetHeight,
        x: Math.round(star.offsetLeft / layer.offsetWidth * 1000) / 10, y: Math.round(star.offsetTop / layer.offsetHeight * 1000) / 10 };
    }
    stage.querySelectorAll<HTMLElement>("[data-orbital-marker]").forEach(marker => {
      if (marker.dataset.labelCompact !== "true") sizes.markers[marker.dataset.orbitalMarker ?? ""] = { width: marker.offsetWidth, height: marker.offsetHeight };
      else sizes.markers[marker.dataset.orbitalMarker ?? ""] = glyphSizesRef.current.markers[marker.dataset.orbitalMarker ?? ""] ?? { width: 150, height: marker.offsetHeight };
    });
    glyphSizesRef.current = sizes;
    setGlyphSizes(previous => JSON.stringify(previous) === JSON.stringify(sizes) ? previous : sizes);
  }, []);
  const cardLayoutKey = contextCard
    ? [contextCard.title, contextCard.actions.length, contextCard.facts.length, contextCard.status].join("|") + (contextCard.actions.length ? "" : "~")
    : "none";
  useLayoutEffect(() => {
    measureHudLayout();
  }, [measureHudLayout, shownDrawers.side, shownDrawers.bottom, state.level, cardLayoutKey, stagePixelWidth, stageAspect, breadcrumbs.length]);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => measureHudLayout());
    root.querySelectorAll("[data-stellar-hud-bar], [data-stellar-drawer], [data-stellar-context-card]").forEach(element => observer.observe(element));
    observer.observe(root);
    return () => observer.disconnect();
  }, [measureHudLayout, cardLayoutKey]);
  const fitZoom = Math.min(mapZoom, STELLAR_CHART_FIT_V1.maxFitZoom);
  // Quantised anchor: the framing follows the ship in small steps, not every frame.
  const fitAnchorX = Math.round(mapAnchor.x / 2) * 2;
  const fitAnchorY = Math.round(mapAnchor.y / 2) * 2;
  const fitAnchor = { x: fitAnchorX, y: fitAnchorY };
  // Essential: the chart's nodes. Secondary: signal markers and the ship, never kept at a node's expense.
  const fitPoints: StellarChartPointV1[] = supportsFlight
    ? [...itemPositions.values()].map(point => stellarZoomedPointV1(point, fitAnchor, fitZoom)) : [];
  const fitSecondary: StellarChartPointV1[] = supportsFlight ? [
    ...(orbitalDenial ? [] : orbitalEntries.flatMap(({ step }) => step ? [stellarZoomedPointV1(step.position, fitAnchor, fitZoom)] : [])),
    // The ship is drawn without the user zoom, at its own anchor.
    fitAnchor,
  ] : [];
  // Framing and labels are chosen together (memoised by value inside the HUD module): no node,
  // name or marker over another nor under the HUD; the star and the locked target stay put.
  const starLabel = state.level === "system" && glyphSizes.star
    ? { id: "star", width: glyphSizes.star.width, height: glyphSizes.star.height, ...zoomedPosition(glyphSizes.star) } : null;
  const chartLayout = supportsFlight && hudLayout.width > 0 ? stellarChartLayoutCachedV1({
    fit: { stage: hudLayout, points: [...fitPoints, ...(starLabel ? [{ x: starLabel.x, y: starLabel.y }] : [])], secondary: fitSecondary, occluders: hudLayout.occluders },
    labels: {
      zoom: mapZoom,
      star: starLabel,
      nodes: items.flatMap(item => {
        const size = glyphSizes.nodes[item.id];
        const position = itemPositions.get(item.id);
        return size && position ? [{ id: item.id, ...zoomedPosition(position), ...size, locked: activeItem?.id === item.id }] : [];
      }),
      markers: orbitalDenial ? [] : orbitalEntries.flatMap(({ signal, step }) => {
        const size = glyphSizes.markers[signal.id];
        return step && size ? [{ id: signal.id, ...zoomedPosition(step.position), ...size, compactWidth: Math.min(size.width, 44) }] : [];
      }),
      preferCompact: compactHud,
    },
  }) : null;
  const chartFraming = chartLayout?.framing ?? STELLAR_CHART_FRAMING_IDENTITY_V1;
  const labelLayout = chartLayout?.labels ?? null;
  const labelPlacements = labelLayout?.placements ?? {};

  return (
    <section ref={rootRef} className={`screen panel-screen galaxy-v10-screen ${orbitalStyles.frame} ${hudStyles.root}`}
      aria-labelledby="galaxy-map-title" inert={suspended}
      aria-hidden={suspended || undefined} data-suspended={suspended}
      data-stellar-hud-v1 data-level={state.level}
      data-bottom-open={shownDrawers.bottom !== null}
      data-compact-hud={compactHud || undefined}
      data-side-edge={shownDrawers.side ? STELLAR_DRAWERS_V1.find(({ id }) => id === shownDrawers.side)?.edge : undefined}
      data-side-wide={shownDrawers.side === "theatres" || undefined}
      style={stellarHudCssVarsV1() as CSSProperties}
      onBlur={(event) => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
          clearFlightInputs();
        }
      }}>
      <div className={`galaxy-v10-shell ${orbitalStyles.shell}`}
        onKeyDown={(event) => {
          // Escape inside a drawer closes the latest drawer; the chart itself
          // routes Escape through navigateBack (which does the same first).
          if (event.key !== "Escape" || event.defaultPrevented || event.repeat || suspendedRef.current) return;
          const latest = stellarTopDrawerV1(shownDrawers);
          if (!latest) return;
          event.preventDefault();
          closeDrawerRestoringFocus(latest);
        }}>
        <div
          ref={stageRef}
          data-screen-focus
          className={`galaxy-v10-stage level-${state.level} ${strategicStyles.scaledStage}`}
          data-galaxy-v10-level={state.level}
          data-selected-ship={selectedShipId}
          role="region"
          aria-label={supportsFlight
            ? keyboardFlightHelp
            : `Dossier orbital ${state.level}. Parcourez les signaux et contrats avec les commandes affichées.`}
          tabIndex={suspended ? -1 : 0}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onBlur={() => heldKeysRef.current.clear()}
          onPointerDown={(event) => {
            // A click on empty space closes the drawers; nodes, markers and cards keep them.
            if (!(event.target instanceof Element) || event.target.closest("button, a, input, select, textarea, label, aside")) return;
            dispatchDrawer({ type: "outside" });
          }}
        >
          <img className="galaxy-v10-stage-art" src={mapBackground} alt="" aria-hidden="true" />
          <div className="galaxy-v10-stage-vignette" aria-hidden="true" />
          {supportsFlight && (
            <div className={strategicStyles.zoomControls} aria-label="Échelle de la carte" data-stellar-zoom>
              <button type="button" disabled={mapZoom <= 1} aria-label="Dézoomer la carte"
                onClick={() => setMapZoom(zoom => Math.max(1, Math.round((zoom - 0.15) * 100) / 100))}>−</button>
              <span>Carte ×{mapZoom.toFixed(2)}</span>
              <button type="button" disabled={mapZoom >= 1.75} aria-label="Zoomer sur le secteur"
                onClick={() => setMapZoom(zoom => Math.min(1.75, Math.round((zoom + 0.15) * 100) / 100))}>+</button>
              <button type="button" onClick={() => setMapZoom(1)} aria-label="Vue d'ensemble">Vue générale</button>
            </div>
          )}

          {supportsFlight ? (
            <div className={hudStyles.chartFrame} data-stellar-chart-frame
              data-fits={chartFraming.fits} data-hidden-points={chartFraming.hidden}
              data-framing-scale={chartFraming.scale} data-hidden-nodes={chartFraming.hiddenNodes}
              data-label-collisions={labelLayout?.collisions ?? 0}
              style={{ transform: "translate(" + chartFraming.x + "px, " + chartFraming.y + "px) scale(" + chartFraming.scale + ")",
                "--atlas-glyph-counter": stellarGlyphCounterScaleV1(chartFraming.scale, chartFraming.glyph) } as CSSProperties}>
              <SpatialMap
                labelPlacements={labelPlacements}
                labelScale={mapZoom * chartFraming.scale}
                level={state.level}
                items={items}
                activeItem={activeItem}
                positions={itemPositions}
                selection={selection}
                onSelect={traceRouteToItem}
                surveyedBodies={new Set(survey?.bodyIds ?? [])}
                zoom={mapZoom}
                zoomAnchor={mapAnchor}
                traffic={traffic}
                selectedTrafficId={selectedTrafficId}
                onTrafficSelect={traceTraffic}
                preferredRoutes={new Set(itinerary?.segments.map(segment => segment.route.id) ?? [])}
                radarContacts={radarContactsV4}
                stagePixelWidth={stagePixelWidth}
                interceptPrediction={fleetPredictionV14}
                onPreview={setPreviewItemId}
              />
              {supportsFlight && state.level === "system" && lastSurveyPulse !== null && lastSurveyPulse.systemId === displayedSystemId && (
                <span
                  key={lastSurveyPulse.sequence}
                  className={strategicStyles.radarEcho}
                  aria-hidden="true"
                  style={{
                    "--scan-x": lastSurveyPulse.x + "%",
                    "--scan-y": lastSurveyPulse.y + "%",
                    "--scan-width": (2 * GALAXY_SURVEY_RADIUS_V1 * mapZoom / lastSurveyPulse.aspect) + "%",
                    "--scan-height": (2 * GALAXY_SURVEY_RADIUS_V1 * mapZoom) + "%",
                  } as CSSProperties}
                />
              )}

              {!orbitalDenial && orbitalEntries.map(({ signal, step }) => {
                const placement = labelPlacements[signal.id];
                if (!step || !placement || !stellarLabelNeedsLeaderV1(placement)) return null;
                const source = zoomedPosition(step.position);
                const dx = placement.dx / chartFraming.scale;
                const dy = placement.dy / chartFraming.scale;
                return <span key={"trail-" + signal.id} className={hudStyles.leader} aria-hidden="true"
                  data-orbital-leader={signal.id}
                  style={{ left: source.x + "%", top: source.y + "%", width: Math.round(Math.hypot(dx, dy)) + "px",
                    rotate: Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + "deg" }} />;
              })}
              {!orbitalDenial && orbitalEntries.map(({ signal, step, near }) => step && (
                <button type="button" className={orbitalStyles.marker} data-orbital-marker={signal.id}
                  data-near={near} key={signal.id} disabled={orbitalControlsDisabled}
                  aria-label={`Tracer l’approche · ${signal.title} · ${step.label}`}
                  data-label-compact={labelPlacements[signal.id]?.compact || undefined}
                  style={{ left: "calc(" + zoomedPosition(step.position).x + "% + " + Math.round((labelPlacements[signal.id]?.dx ?? 0) / chartFraming.scale) + "px)",
                    top: "calc(" + zoomedPosition(step.position).y + "% + " + Math.round((labelPlacements[signal.id]?.dy ?? 0) / chartFraming.scale) + "px)" }}
                  onClick={() => traceOrbitalApproach(signal.id, signal.title, step.position)}>
                  <span aria-hidden="true">◇</span>
                  <span>{signal.title}</span>
                </button>
              ))}

              <div
                className={`galaxy-v10-ship${flight.mode === "autopilot" ? " autopilot" : ""}`}
                data-flight-x={flight.position.x}
                data-flight-y={flight.position.y}
                data-flight-mode={flight.mode}
                data-ship-flip={shipVisualPose.scaleX}
                data-ship-rotation={shipVisualPose.rotationDegrees}
                data-ship-role-v4={mapShipScaleV4.role}
                data-ship-size-v4={mapShipScaleV4.widthPx}
                style={{
                  "--ship-x": `${flight.position.x / stageAspect}%`,
                  "--ship-y": `${flight.position.y}%`,
                  "--ship-rotation": `${shipVisualPose.rotationDegrees}deg`,
                  "--ship-flip": shipVisualPose.scaleX,
                  "--map-ship-width":mapShipScaleV4.widthPx+"px",
                } as CSSProperties}
                aria-label={`${selectedShip.name}, ${flightMessage}`}
              >
                <ShipHullImage src={shipTopAssetPath(selectedShip.id)} alt="" paint={shipHullPaint} />
                <span aria-hidden="true" />
              </div>
            </div>
          ) : previewBody ? (
            <PlanetDossier
              body={previewBody}
              activeMission={activeMission}
              missionProgress={missionProgress}
              siblingItems={items}
              activeItem={activeItem}
              onOpenItem={openItem}
              onChooseMission={(mission) => {
                if (!suspendedRef.current) onChooseMission(mission);
              }}
            />
          ) : null}

          {supportsFlight ? (
            <>

              {selectedTraffic && (
                <aside className={strategicStyles.trafficDetail} aria-label="Contact spatial sélectionné" data-traffic-dossier={selectedTraffic.id}>
                  <h3>{selectedTraffic.label}</h3>
                  <small>{selectedTraffic.faction} · {selectedTraffic.role} {selectedTraffic.rare ? "· anomalie rare" : ""}</small>
                  <p>{trafficNear ? "Coque à portée des capteurs de proximité." : "Contact distant : approche nécessaire avant le relevé."}</p>
                  <p>{selectedTraffic.description}</p>
                  {fleetPredictionV14&&<div className={strategicStyles.fleetPrediction}
                    data-fleet-intercept-v14={fleetPredictionV14.id}
                    data-forecast-status={fleetPredictionV14.status}>
                    <strong>Analyse de trajectoire · SPACE-14</strong>
                    <small>Relèvements : {fleetPredictionV14.stepsRecorded}/{fleetPredictionV14.stepsRequired}
                      {" · "}Cap estimé {fleetPredictionV14.headingDegrees}°
                      {" · "}Distance {fleetPredictionV14.distanceToContact.toFixed(1)} unités
                    </small>
                    <p>{fleetPredictionV14.caution}</p>
                    <small>{fleetPredictionV14.nearbyEchoes} écho(s) voisins ·
                      proximité radar, affiliation non confirmée.
                    </small>
                    <p>{fleetPredictionV14.intercept
                      ? "Position prévue pour la fenêtre de veille "+fleetPredictionV14.nextWatchTick+
                        " · distance "+(fleetPredictionV14.distanceToIntercept??0).toFixed(1)+
                        " unités. La prochaine observation devra être faite à portée réelle."
                      : "Identifie puis suis le contact au moins une fois depuis deux fenêtres de veille distinctes pour calculer son rendez-vous."}</p>
                    <button type="button" className={strategicStyles.fleetAction}
                      data-plot-intercept-v14={fleetPredictionV14.id}
                      disabled={!fleetPredictionV14.canPlotIntercept||trafficControlsDisabled}
                      onClick={traceFleetInterceptV14}>
                      {fleetPredictionV14.canPlotIntercept
                        ? "Tracer une interception prédite"
                        : "Prévision verrouillée · premier relèvement requis"}
                    </button>
                  </div>}
                  <small>Veille {patrolWatch?.tick ?? 0} · {selectedTrafficReport?.identified ? "identifié" : "non identifié"}
                    {" · "}Filature {selectedTrafficReport?.tracks ?? 0}/{SPACE_TRAFFIC_SHADOW_STEPS_V3}
                    {selectedTrafficReport?.hailed ? " · appel effectué" : ""}
                  </small>
                  <div className={strategicStyles.trafficActions}>
                    {!trafficNear && <button type="button" onClick={() => traceTraffic(selectedTraffic)}>Approcher</button>}
                    <button type="button" data-traffic-identify
                      disabled={trafficControlsDisabled || !trafficNear || !!selectedTrafficReport}
                      onClick={() => runTrafficCommand("traffic-identify")}>Identifier</button>
                    <button type="button" data-traffic-hail
                      disabled={trafficControlsDisabled || !trafficNear || !selectedTrafficReport ||
                        selectedTrafficReport.hailed || selectedTraffic.faction === "engineer"}
                      onClick={() => runTrafficCommand("traffic-hail")}>Contacter</button>
                    <button type="button" data-traffic-shadow
                      disabled={trafficControlsDisabled || !trafficNear || !selectedTrafficReport ||
                        selectedTrafficReport.tracks >= SPACE_TRAFFIC_SHADOW_STEPS_V3 ||
                        selectedTrafficReport.lastTrackTick === (patrolWatch?.tick ?? 0)}
                      onClick={() => runTrafficCommand("traffic-shadow")}>Suivre la trajectoire</button>
                    <button type="button" onClick={() => setSelectedTrafficId(null)}>Fermer</button>
                  </div>
                  {trafficMessage && <p role="status">{trafficMessage}</p>}
                  <small>Identification et filature consignées ; aucun abordage ambiant, butin ou achat fictif.</small>
                </aside>
              )}
              {routeContact && orbitalLog?.routes.trip && (
                <aside className={strategicStyles.contactPanel} aria-label="Contact d'abordage réel" data-real-route-contact={routeContact.contactId}>
                  <p><strong>Contact de route confirmé</strong> · {routeContact.shipName}</p>
                  <p>{routeContact.stance === "hostile" ? "Alerte : l'ennemi monte à bord." : "Vaisseau à portée d'abordage."}</p>
                  <div className={strategicStyles.trafficActions}>
                    {onEngageRouteContact && (
                      <button type="button" disabled={suspended || routeContactBoardingBlocked}
                        onClick={() => { if (!suspendedRef.current && !routeContactBoardingBlocked) onEngageRouteContact(); }}>
                        {routeContact.stance === "hostile" ? "Défendre le vaisseau" : "Aborder le contact"}
                      </button>
                    )}
                    {routesPanel && <button type="button" data-route-dossier="space-routes-v159-title"
                      onClick={() => dispatchDrawer({ type: "open", id: "couloirs" })}>Voir le dossier de route</button>}
                  </div>
                </aside>
              )}

              <div className="galaxy-v10-flight-controls" aria-label="Commandes du vaisseau">
                <p aria-live="polite">{flightMessage}</p>
                <div className="galaxy-v10-dpad">
                  <button type="button" className="up" data-flight-x="0" data-flight-y="-1" aria-label="Piloter vers le haut" onPointerDown={setTouchDirection} onPointerUp={clearTouchDirection} onPointerCancel={clearTouchDirection} onKeyDown={setKeyDirection} onKeyUp={clearTouchDirection} onBlur={clearTouchDirection}>Haut</button>
                  <button type="button" className="left" data-flight-x="-1" data-flight-y="0" aria-label="Piloter vers la gauche" onPointerDown={setTouchDirection} onPointerUp={clearTouchDirection} onPointerCancel={clearTouchDirection} onKeyDown={setKeyDirection} onKeyUp={clearTouchDirection} onBlur={clearTouchDirection}>Gauche</button>
                  <button type="button" className="right" data-flight-x="1" data-flight-y="0" aria-label="Piloter vers la droite" onPointerDown={setTouchDirection} onPointerUp={clearTouchDirection} onPointerCancel={clearTouchDirection} onKeyDown={setKeyDirection} onKeyUp={clearTouchDirection} onBlur={clearTouchDirection}>Droite</button>
                  <button type="button" className="down" data-flight-x="0" data-flight-y="1" aria-label="Piloter vers le bas" onPointerDown={setTouchDirection} onPointerUp={clearTouchDirection} onPointerCancel={clearTouchDirection} onKeyDown={setKeyDirection} onKeyUp={clearTouchDirection} onBlur={clearTouchDirection}>Bas</button>
                </div>
                <button type="button" className="galaxy-v10-travel-button" disabled={!activeItem} onClick={launchActive}>
                  {canEnterActive ? "Entrer dans la destination" : "Tracer la route"}
                </button>
              </div>
            </>
          ) : null}

          {supportsFlight ? (
            <p className="galaxy-v10-control-hint">
              Pilotage : {controlActionShortcut("galaxy.flyLeft", controlBindings)} / {controlActionShortcut("galaxy.flyRight", controlBindings)} / {controlActionShortcut("galaxy.flyUp", controlBindings)} / {controlActionShortcut("galaxy.flyDown", controlBindings)} · Cible : {controlActionShortcut("galaxy.previousTarget", controlBindings)} / {controlActionShortcut("galaxy.nextTarget", controlBindings)} · Voyage : {controlActionShortcut("galaxy.activate", controlBindings)} · Retour : {controlActionShortcut("galaxy.back", controlBindings)} · Manette : stick, A, B
            </p>
          ) : null}
        </div>

        <header className={hudStyles.bar} data-stellar-hud-bar>
          <div className={hudStyles.place}>
            <button type="button" className={hudStyles.iconButton} onClick={navigateBack}
              aria-label={state.level === "galaxy" ? "Quitter la carte" : "Remonter d’un niveau"}>
              <span aria-hidden="true">‹</span>
            </button>
            <div>
              <p>Carte de chasse · Vaisseau · {selectedShip.shortName}</p>
              <h1 id="galaxy-map-title">{levelTitle}</h1>
              <nav className={hudStyles.crumbs} aria-label="Position galactique">
                {breadcrumbs.map((label, index) => (
                  <button
                    type="button"
                    key={`${label}-${index}`}
                    aria-current={index === breadcrumbs.length - 1 ? "page" : undefined}
                    disabled={index === breadcrumbs.length - 1}
                    onClick={() => {
                      if (suspendedRef.current) return;
                      if (index === 0) dispatch({ type: "reset" });
                      else if (index === 1 && selection.sector) dispatch({ type: "open-sector", sectorId: selection.sector.id });
                      else if (index === 2 && selection.system) dispatch({ type: "open-system", systemId: selection.system.id });
                      else if (index === 3 && selection.planet) dispatch({ type: "open-planet", planetId: selection.planet.id });
                    }}
                  >
                    {label}
                  </button>
                ))}
              </nav>
            </div>
            <button type="button" className={hudStyles.iconButton} onClick={returnToGalaxy}
              disabled={state.level === "galaxy"}
              aria-label={"Vue galaxie (" + controlActionShortcut("galaxy.returnToGalaxy", controlBindings) + ")"}
              title={"Vue galaxie · " + controlActionShortcut("galaxy.returnToGalaxy", controlBindings)}>
              <span aria-hidden="true">⊚</span>
            </button>
          </div>
          <nav className={hudStyles.rail} aria-label="Tiroirs de la carte">
            {STELLAR_DRAWERS_V1.filter(({ id }) => stellarDrawerAvailableV1(id, hudContext)).map(({ id, glyph, label }) => (
              <button type="button" key={id} className={hudStyles.railButton} data-stellar-rail={id}
                ref={(node) => { if (node) railButtonsRef.current.set(id, node); else railButtonsRef.current.delete(id); }}
                aria-expanded={drawerOpen(id)} aria-controls={"stellar-drawer-" + id}
                data-attention={drawerAttention[id] || undefined}
                disabled={suspended} onClick={() => toggleDrawer(id)}>
                <span aria-hidden="true">{glyph}</span>
                <span>{label}</span>
              </button>
            ))}
          </nav>
        </header>

        {contextCard && !cardFolded && (
          <MapSelectionCard card={contextCard} preview={contextCard.actions.length === 0}
            onAction={(action) => {
              if (suspendedRef.current) return;
              if (action === "details") dispatchDrawer({ type: "open", id: "releve" });
              else launchActive();
            }} />
        )}

        <div id="stellar-drawer-releve">
          <StellarAtlasDrawerV1 id="releve" open={drawerOpen("releve")} onClose={closeDrawerRestoringFocus}
            title={lockedTitle ? "Relevé · " + lockedTitle : undefined}>
            {lockedTitle && (
              <section className={hudStyles.section} aria-label="Cible verrouillée" data-stellar-locked-target>
                <h3>{previewBody ? GALAXY_BODY_KIND_LABELS[previewBody.bodyKind] : previewSystem ? "Système" : "Secteur"}</h3>
                {lockedDescription && <p className={hudStyles.lead}>{lockedDescription}</p>}
                <dl className={hudStyles.facts}>
                  {previewSector && !previewSystem ? <><div><dt>Systèmes</dt><dd>{previewSector.systems.length}</dd></div><div><dt>Mondes</dt><dd>{previewSector.systems.reduce((total, value) => total + value.planets.length, 0)}</dd></div></> : null}
                  {previewSystem && !previewBody ? <><div><dt>Corps</dt><dd>{previewSystem.bodies.length}</dd></div><div><dt>Étoile</dt><dd>{previewSystem.starClass}</dd></div></> : null}
                  {previewBody ? <><div><dt>Statut</dt><dd>{GALAXY_BODY_STATUS_LABELS[previewBody.status]}</dd></div><div><dt>Danger</dt><dd>{previewBody.hazard}</dd></div></> : null}
                </dl>
                {cardFolded && contextCard && contextCard.actions.some(action => action.id !== "details") && (
                  <div className={hudStyles.actions} data-stellar-folded-card>
                    <p className={hudStyles.status} aria-live="polite">{contextCard.status}</p>
                    {contextCard.actions.filter(action => action.id !== "details").map(action => (
                      <button type="button" key={action.id} data-stellar-card-action={action.id} data-primary
                        onClick={() => { if (!suspendedRef.current) launchActive(); }}>
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )}
            {dossierBody && renderPlanetaryDossier?.(dossierBody, {
              position: { x: flight.position.x / stageAspect, y: flight.position.y },
              aspect: stageAspect,
              selectedShipId,
              displayedSystemId: displayedSystemId ?? null,
            })}
            <section className={strategicStyles.strategicPanel} aria-label="Poste stratégique de cartographie" data-galaxy-strategic-v1>
              <div className={strategicStyles.chartSummary}>
                <p className={strategicStyles.eyebrow}>Ordinateur de chasse // Atlas opérationnel</p>
                <h2 className={strategicStyles.title}>
                  {state.level === "galaxy" ? "Couloirs de chasse et territoires" :
                    selection.system ? "Lecture tactique · " + selection.system.name :
                    selection.sector ? "Couloirs interstellaires · " + selection.sector.name :
                    "Dossier d'exploration orbitale"}
                </h2>
                <p className={strategicStyles.description}>
                  {orbitalLog
                    ? "Position réelle du vaisseau : " + spaceSystemNameV159(orbitalLog.routes.currentSystemId) +
                      (orbitalLog.routes.trip ? " · trajet en cours vers " + spaceSystemNameV159(orbitalLog.routes.trip.toSystemId) : "")
                    : "Cartographie consultative · la prise de route exige une coque personnelle acquise."}
                </p>
                {routeOrigin && routeDestination && (
                  <label className={strategicStyles.coursePicker}>
                    Priorité du trajet
                    <select value={coursePreference} aria-label="Type d'itinéraire interstellaire"
                      onChange={event => setCoursePreference(event.target.value as SpaceCoursePreferenceV3)}>
                      {(Object.keys(SPACE_COURSE_PREFERENCES_V3) as SpaceCoursePreferenceV3[]).map(mode => (
                        <option key={mode} value={mode}>{SPACE_COURSE_PREFERENCES_V3[mode].label}</option>
                      ))}
                    </select>
                    <small>{SPACE_COURSE_PREFERENCES_V3[coursePreference].description}</small>
                  </label>
                )}
                {itinerary && routeOrigin && routeDestination && (
                  <p className={strategicStyles.description} data-galaxy-itinerary>
                    {routeOrigin === routeDestination
                      ? "Système actuel : aucune liaison interstellaire nécessaire."
                      : "Itinéraire prévisionnel : " + itinerary.segments.length + " liaisons, " +
                        itinerary.legs + " étapes de base, " + itinerary.hazardousSegments +
                        " liaisons exposées. " +
                        itinerary.segments.map(segment =>
                          spaceSystemNameV159(segment.toSystemId) + " (" + SPACE_ROUTE_TYPES_V159[segment.route.type].label + ")",
                        ).join(" → ") + ". Passage à engager dans le poste de route ci-dessous."}
                  </p>
                )}
                {targetStation && (
                  <section className={strategicStyles.stationRecon} aria-label={"Reconnaissance orbitale de " + targetStation.name}
                    data-station-recon={targetStation.id} data-station-stage={stationReceipt?.stage ?? 0}>
                    <h3>Station · {targetStation.name}</h3>
                    <p>{targetStation.summary}</p>
                    <p>{stationProfile?.label ?? "Statut inconnu"} · {targetStation.hazard}</p>
                    <div className={strategicStyles.statRow}>
                      <span className={strategicStyles.stat}>Protocole : {stationReceipt?.stage ?? 0}/3</span>
                      <span className={strategicStyles.stat}>{stationOutsideEra ? "Archive historique : hors époque" :
                        stationStep ? stationNear ? "Capteurs à portée" : "Approche requise" : "Rapport clos"}</span>
                    </div>
                    {stationStep ? (
                      <div className={strategicStyles.trafficActions}>
                        <button type="button" className={strategicStyles.surveyButton}
                          disabled={trafficControlsDisabled || stationOutsideEra || stationNear}
                          onClick={() => traceFlightTarget("station-" + targetStation.id,
                            targetStation.name, galaxyFlightPointFromMapPosition(stationStep.position, stageAspectRef.current), true)}>
                          Rejoindre le repère {stationReceipt?.stage ? stationReceipt.stage + 1 : 1}
                        </button>
                        <button type="button" className={strategicStyles.surveyButton}
                          data-station-confirm={stationStep.order}
                          disabled={trafficControlsDisabled || stationOutsideEra || !stationNear || flight.mode !== "manual"}
                          onClick={runStationRecon}>{stationStep.label}</button>
                      </div>
                    ) : <p>Relevé à trois étapes enregistré. Aucun droit automatique d’accostage, de chasse ou de propriété.</p>}
                    {stationMessage?.stationId === targetStation.id && <p role="status">{stationMessage.text}</p>}
                  </section>
                )}
                <div className={strategicStyles.routeTypes} aria-label="Types de routes">
                  {(["clan", "humaine", "sauvage", "interdite"] as const).map(type => (
                    <span key={type} className={strategicStyles.routeType}
                      style={{ "--route-color": ({
                        clan: "#8cdeb6", humaine: "#79b9de", sauvage: "#e7a46d", interdite: "#d97179",
                      })[type] } as CSSProperties}>
                      {SPACE_ROUTE_TYPES_V159[type].label}
                    </span>
                  ))}
                </div>
              </div>
            </section>
          </StellarAtlasDrawerV1>
        </div>

        <div id="stellar-drawer-capteurs">
          <StellarAtlasDrawerV1 id="capteurs" open={drawerOpen("capteurs")} onClose={closeDrawerRestoringFocus}>
            <section className={`${strategicStyles.strategicPanel} ${hudStyles.sensor}`} aria-label="Balayage et veille"
              data-stellar-sensor-readout>
              <div className={strategicStyles.surveyControls} data-galaxy-survey-drawer>
                {selection.system && state.level === "system" ? (
                  <>
                    <div className={hudStyles.sensorGroup} data-sensor-group="balayage">
                      <p className={hudStyles.sensorHead}>
                        <span aria-hidden="true">⌖</span>Balayage de proximité
                        <span className={hudStyles.sensorChip}>portée {GALAXY_SURVEY_RADIUS_V1} unités</span>
                      </p>
                      <dl className={hudStyles.readout}>
                        <div><dt>Repères affinés</dt><dd>{surveyDiscovered}/{surveyTotal} <small>({surveyCoverage} %)</small></dd></div>
                        <div><dt>Impulsions</dt><dd>{survey?.pulses ?? 0}</dd></div>
                      </dl>
                      <div className={hudStyles.gauge} data-level={(survey?.exposure ?? 0) >= 70 ? "high" : (survey?.exposure ?? 0) >= 35 ? "mid" : "low"}>
                        <label htmlFor="galaxy-scan-exposure">Signature d’émission : {survey?.exposure ?? 0}/100</label>
                        <progress id="galaxy-scan-exposure" className={strategicStyles.surveyMeter}
                          max={100} value={survey?.exposure ?? 0} />
                      </div>
                      <p className={hudStyles.sensorNote}>
                        {surveyExposureCost > 16
                          ? "Couloir interdit proche : les impulsions augmentent fortement la signature."
                          : "Impulsion directionnelle : révèle les corps et signaux proches de la coque."}
                      </p>
                    </div>
                    <div className={hudStyles.sensorGroup} data-sensor-group="veille">
                      <p className={hudStyles.sensorHead}><span aria-hidden="true">◌</span>Veille des patrouilles</p>
                      <dl className={hudStyles.readout}>
                        <div><dt>Patrouilles</dt><dd>{traffic.length}</dd></div>
                        <div><dt>Veille</dt><dd>{patrolWatch?.tick ?? 0}</dd></div>
                        <div><dt>Contacts identifiés</dt><dd>{patrolWatch?.reports.length ?? 0}</dd></div>
                      </dl>
                    </div>
                    <div className={`${strategicStyles.surveyButtons} ${hudStyles.sensorCommands}`} data-sensor-group="commandes">
                      <button type="button" className={strategicStyles.surveyButton}
                        data-galaxy-patrol-watch disabled={trafficControlsDisabled}
                        onClick={advanceTrafficWatch}><span aria-hidden="true">◌</span>Avancer la veille des patrouilles</button>
                      <button type="button" className={strategicStyles.surveyButton}
                        data-galaxy-survey-pulse disabled={surveyControlsDisabled}
                        onClick={runSurveyPulse}><span aria-hidden="true">⌖</span>Émettre un balayage (+{surveyExposureCost})</button>
                      <button type="button" className={strategicStyles.surveyButton}
                        data-galaxy-survey-silence
                        disabled={surveyControlsDisabled || !survey?.exposure}
                        onClick={runSilentSensors}><span aria-hidden="true">◍</span>Silence radar (−40)</button>
                    </div>
                    <p className={`${strategicStyles.surveyNotice} ${hudStyles.sensorLog}`} role="status">{surveyMessage ?? orbitalDenial ??
                      "Le relevé s'inscrit au carnet de route. Aucun gain matériel automatique."}</p>
                  </>
                ) : (
                  <>
                    <p className={strategicStyles.eyebrow}>Vue de reconnaissance</p>
                    <p className={strategicStyles.description}>Les traits correspondent aux vraies liaisons du réseau V159. Sélectionne un système, approche-le puis ouvre-le pour effectuer un relevé local.</p>
                  </>
                )}
              </div>
            </section>
            {displayedSystemId && orbitalLog && (
              <GalaxyOperationalRadarV4
                systemName={selection.system?.name??displayedSystemId}
                contacts={radarContactsV4}
                position={flight.position}
                aspect={stageAspect}
                disabled={orbitalControlsDisabled}
                onApproach={contact=>{
                  if(orbitalControlsDisabled||suspendedRef.current)return;
                  stageRef.current?.focus({preventScroll:true});
                  traceFlightTarget("radar-"+contact.id,contact.title,
                    galaxyFlightPointFromMapPosition(contact.position,stageAspectRef.current),
                    contact.kind==="signal");
                }}
                onInspectBody={bodyId=>{
                  if(suspendedRef.current)return;
                  const index=items.findIndex(item=>item.id===bodyId);
                  if(index>=0)focusItem(index);
                }}
              />
            )}
            {orbitalLog && orbitalEntries.length > 0 && (
              <section className={orbitalStyles.log} aria-label="Signaux orbitaux">
                <h2>Signaux orbitaux</h2>
                {trailProgress && (
                  <div className={orbitalStyles.trails} aria-label="Suivi des signaux" role="group">
                    <span>Système · <b>{trailProgress.local.complete}/{trailProgress.local.total}</b> signaux résolus</span>
                    <span>Galaxie · <b>{trailProgress.galaxy.complete}/{trailProgress.galaxy.total}</b> signaux résolus</span>
                    <span>Observations · <b>{trailProgress.galaxy.observations}/{trailProgress.galaxy.steps}</b></span>
                  </div>
                )}
                {orbitalDenial ? <p>{orbitalDenial}</p> : (
                  <ul>
                    {orbitalEntries.map(({ signal, receipt, step, near }) => (
                      <li key={signal.id} data-orbital-receipt={signal.id} data-orbital-progress={receipt?.observations.length ?? 0}>
                        <strong>{signal.title} · {receipt?.observations.length ?? 0}/{signal.steps.length}</strong>
                        {step ? (
                          <>
                            {(!near || flight.mode === "autopilot") && (
                              <button type="button" data-orbital-course disabled={orbitalControlsDisabled || flight.targetId === signal.id}
                                onClick={() => traceOrbitalApproach(signal.id, signal.title, step.position)}>
                                {flight.targetId === signal.id ? "Approche en cours" : "Tracer l’approche"}
                              </button>
                            )}
                            <button type="button" data-orbital-order={step.order}
                              disabled={orbitalControlsDisabled || !near || flight.mode !== "manual"}
                              onClick={() => {
                                if (orbitalControlsDisabled || flightRef.current.mode !== "manual") return;
                                const aspect = stageAspectRef.current;
                                const { x, y } = flightRef.current.position;
                                const result = orbitalLog.onAction({
                                  kind: "orbital-act",
                                  signalId: signal.id,
                                  flightHull: selectedShipId,
                                  observation: { order: step.order, position: { x: x / aspect, y }, aspect },
                                });
                                setOrbitalMessage({ systemId: signal.systemId, text: result.message });
                              }}>
                              {step.label}
                            </button>
                          </>
                        ) : <p>{signal.report}</p>}
                      </li>
                    ))}
                  </ul>
                )}
                {!orbitalDenial && orbitalMessage && orbitalMessage.systemId === displayedSystemId && (
                  <p role="status">{orbitalMessage.text}</p>
                )}
              </section>
            )}
          </StellarAtlasDrawerV1>
        </div>

        <div id="stellar-drawer-chasses">
          <StellarAtlasDrawerV1 id="chasses" open={drawerOpen("chasses")} onClose={closeDrawerRestoringFocus}>
            {orbitalLog && orbitalLog.stationEconomyV6 &&
              (displayedSystemId || orbitalLog.routes.stationPortV6?.active) && (
              <SpaceStationPortV6
                elapsedGameMs={planetaryElapsedGameMs}
                displayedSystemId={displayedSystemId ?? null}
                routes={orbitalLog.routes}
                shipId={orbitalLog.ship.owned && orbitalLog.ship.shipId === selectedShipId
                  ? selectedShipId : null}
                disabled={orbitalControlsDisabled}
                flightPosition={{ x: flight.position.x / stageAspect, y: flight.position.y }}
                aspect={stageAspect}
                confirmedYear={confirmedYear}
                marks={orbitalLog.stationEconomyV6.marks}
                unlockedGearIds={orbitalLog.stationEconomyV6.unlockedGearIds}
                gearUpgrades={orbitalLog.stationEconomyV6.gearUpgrades}
                onAction={orbitalLog.onAction}
                onApproach={(bodyId,label) => {
                  const anchor = selection.system?.bodies.find(body=>body.id===bodyId);
                  if (!anchor || suspendedRef.current || orbitalControlsDisabled) return;
                  stageRef.current?.focus({ preventScroll: true });
                  traceFlightTarget("port-"+bodyId,label,
                    galaxyFlightPointFromMapPosition(anchor.position,stageAspectRef.current));
                }}
              />
            )}
            {displayedSystemId && orbitalLog && (
              <SpaceHuntBoardV4
                elapsedGameMs={planetaryElapsedGameMs}
                displayedSystemId={displayedSystemId}
                routes={orbitalLog.routes}
                selectedShipId={selectedShipId}
                actualShipId={orbitalLog.ship.owned ? orbitalLog.ship.shipId : null}
                disabled={orbitalControlsDisabled}
                flightPosition={{ x: flight.position.x / stageAspect, y: flight.position.y }}
                aspect={stageAspect}
                confirmedYear={confirmedYear}
                onApproach={(bodyId, label) => {
                  const anchor = selection.system?.bodies.find(body => body.id === bodyId);
                  if (!anchor || suspendedRef.current || orbitalControlsDisabled) return;
                  stageRef.current?.focus({ preventScroll: true });
                  traceFlightTarget("hunt-" + bodyId, label,
                    galaxyFlightPointFromMapPosition(anchor.position, stageAspectRef.current));
                }}
                onAction={orbitalLog.onAction}
              />
            )}
          </StellarAtlasDrawerV1>
        </div>

        <div id="stellar-drawer-theatres">
          <StellarAtlasDrawerV1 id="theatres" open={showTheatre} wide onClose={closeDrawerRestoringFocus}
            title="Théâtres de chasse">
            <p className={hudStyles.lead}>Archives interstellaires : 30 fronts ClanWars, réserves, stations et chronologies.</p>
            <div id="interstellar-theatre-container">
              {showTheatre && (
                <Suspense fallback={<p role="status">Lecture des registres interstellaires…</p>}>
                  <InterstellarAtlasV2
                    onOpenClanWar={onOpenClanWar}
                    onOpenReserveDossier={onOpenReserveDossier}
                    onLocateStation={locateSpaceStation}
                    onLocateHunt={locateSpaceHuntSite}
                    activeReserveId={activeReserveId}
                    confirmedYear={confirmedYear}
                    boardingClosuresV9={orbitalLog?.routes.boardingClosuresV9}
                  />
                </Suspense>
              )}
            </div>
          </StellarAtlasDrawerV1>
        </div>

        <div id="stellar-drawer-cap">
          <StellarAtlasDrawerV1 id="cap" open={drawerOpen("cap")} onClose={closeDrawerRestoringFocus}>
            <div className={hudStyles.destinations}>
              {onVisitHomeworld && <button type="button"
                disabled={suspended} onClick={() => { if (!suspendedRef.current) onVisitHomeworld(); }}>
                Yautja Prime · monde natal<small>Rejoindre la cité du clan.</small>
              </button>}
              {onOpenWarp && <button type="button" data-warp-map-entry
                disabled={suspended} onClick={() => { if (!suspendedRef.current) onOpenWarp(); }}>
                Warp · Expéditions temporelles<small>Époques confirmées seulement.</small>
              </button>}
              {onVisitEarth && <button type="button" data-galaxy-sol
                disabled={suspended} onClick={() => { if (!suspendedRef.current) onVisitEarth(); }}>
                {earthRouteLabel ?? "Sol · Terre"}<small>Réserve de proies du système Sol.</small>
              </button>}
              {onOpenJustice && <button type="button"
                disabled={suspended} title={justiceControlLabel}
                onClick={() => { if (!suspendedRef.current) onOpenJustice(); }}>
                Contrôles connus · dossier<small>{justiceControlLabel ?? "Dossier du clan."}</small>
              </button>}
            </div>
            <dl className={hudStyles.facts} aria-label="Registre de navigation">
              <div><dt>Vaisseau</dt><dd title={selectedShip.name}>{selectedShip.shortName}</dd></div>
              <div><dt>Secteurs</dt><dd>{GALAXY_NAVIGATION.sectorCount}</dd></div>
              <div><dt>Systèmes</dt><dd>{GALAXY_NAVIGATION.systemCount}</dd></div>
              <div><dt>Corps</dt><dd>{GALAXY_NAVIGATION.bodyCount}</dd></div>
            </dl>
          </StellarAtlasDrawerV1>
        </div>

        <div id="stellar-drawer-couloirs">
          <StellarAtlasDrawerV1 id="couloirs" open={drawerOpen("couloirs")} onClose={closeDrawerRestoringFocus} resizable>
            <GalaxyRouteDestinationContext.Provider value={previewSystem?.id ?? null}>
              {routesPanel}
            </GalaxyRouteDestinationContext.Provider>
          </StellarAtlasDrawerV1>
        </div>
      </div>
    </section>
  );
}

/** Layout-pixel sizes of the chart glyphs, measured for {@link stellarLabelLayoutCachedV1}. */
interface GlyphSizesV1 {
  nodes: Record<string, { width: number; compactWidth: number; height: number; anchor: number }>;
  star: { width: number; height: number; x: number; y: number } | null;
  markers: Record<string, { width: number; height: number }>;
}

function SpatialMap({
  labelPlacements,
  labelScale,
  level,
  items,
  activeItem,
  positions,
  selection,
  onSelect,
  surveyedBodies,
  zoom,
  zoomAnchor,
  traffic,
  selectedTrafficId,
  onTrafficSelect,
  preferredRoutes,
  radarContacts,
  stagePixelWidth,
  interceptPrediction,
  onPreview,
}: {
  /** Collision-free label placements (stellarLabelLayoutV1), by node id. */
  labelPlacements: Readonly<Record<string, StellarLabelPlacementV1>>;
  /** Stage pixels per node-layer pixel (user zoom × framing scale). */
  labelScale: number;
  level: GalaxyNavigationState["level"];
  items: readonly GalaxyNavigationItem[];
  activeItem: GalaxyNavigationItem | null;
  positions: ReadonlyMap<string, GalaxyFlightPoint>;
  selection: ReturnType<typeof getGalaxyNavigationSelection>;
  onSelect: (item: GalaxyNavigationItem, index: number) => void;
  surveyedBodies: ReadonlySet<string>;
  zoom: number;
  zoomAnchor: GalaxyFlightPoint;
  traffic: readonly MovingSpaceContactV3[];
  selectedTrafficId: string | null;
  onTrafficSelect: (contact: InterstellarTrafficV2) => void;
  preferredRoutes: ReadonlySet<string>;
  radarContacts:readonly GalaxyRadarContactV4[];
  stagePixelWidth:number;
  interceptPrediction:SpaceFleetInterceptPredictionV14|null;
  /** Hover/focus preview of a node for the compact HUD card (null clears it). */
  onPreview?: (itemId: string | null) => void;
}) {
  // A small screen can reframe the nodes between touchend and the browser's
  // synthetic click. Resolve a tap against its original node, never a neighbour.
  const pressed = useRef<{ id: string; pointer: number; x: number; y: number } | null>(null);
  const lastTap = useRef(-Infinity);
  const lanes: Array<{
    id: string;
    type: keyof typeof SPACE_ROUTE_TYPES_V159;
    from: GalaxyFlightPoint;
    to: GalaxyFlightPoint;
    selected: boolean;
  }> = [];
  const seen = new Set<string>();
  const sectorForSystem = (systemId: string): string | null =>
    GALAXY_NAVIGATION.sectors.find(sector =>
      sector.systems.some(system => system.id === systemId),
    )?.id ?? null;
  if (level === "sector" || level === "galaxy") {
    for (const route of SPACE_ROUTES_V159) {
      const firstId = level === "galaxy" ? sectorForSystem(route.systems[0]) : route.systems[0];
      const secondId = level === "galaxy" ? sectorForSystem(route.systems[1]) : route.systems[1];
      if (!firstId || !secondId || firstId === secondId) continue;
      const from = positions.get(firstId);
      const to = positions.get(secondId);
      if (!from || !to) continue;
      const id = [firstId, secondId].sort().join(":") + ":" + route.type;
      if (seen.has(id)) {
        const previous = lanes.find(lane => lane.id === id);
        if (previous && preferredRoutes.has(route.id)) previous.selected = true;
        continue;
      }
      seen.add(id);
      lanes.push({
        id, from, to, type: route.type,
        selected: preferredRoutes.has(route.id) ||
          activeItem?.id === firstId || activeItem?.id === secondId,
      });
    }
  }
  return (
    <nav className="galaxy-v10-spatial-map" aria-label={`Destinations du niveau ${level}`}
      style={{ transform: "scale(" + zoom + ")", transformOrigin: zoomAnchor.x + "% " + zoomAnchor.y + "%" }}>
      {lanes.length > 0 && (
        <svg className={strategicStyles.lanes} viewBox="0 0 100 100"
          preserveAspectRatio="none" focusable="false" aria-hidden="true">
          {lanes.map(lane => (
            <line key={lane.id} className={strategicStyles.lane}
              data-galaxy-lane={lane.id} data-kind={lane.type}
              data-selected={lane.selected}
              x1={lane.from.x} y1={lane.from.y} x2={lane.to.x} y2={lane.to.y} />
          ))}
        </svg>
      )}
      {level === "system" && selection.system ? (
        <>
          {selection.system.bodies.map((body, index) => {
            const geometry = galaxyOrbitRingGeometry(body.orbit);
            return (
              <span
                key={body.id}
                className="galaxy-v10-orbit"
                data-orbit-body={body.id}
                data-orbit-radius={body.orbit.radius}
                data-orbit-angle={body.orbit.angleDegrees}
                style={{
                  left: `${body.orbitCenter?.x ?? 40}%`,
                  top: `${body.orbitCenter?.y ?? 50}%`,
                  "--orbit-width": `${geometry.widthPercent}%`,
                  "--orbit-height": `${geometry.heightPercent}%`,
                  "--orbit-accent": body.accent,
                  "--orbit-delay": `${index * -1.35}s`,
                  "--orbit-opacity": `${(0.18 + selection.system!.visualProfile.orbitEccentricity * 0.28) * 100}%`,
                } as CSSProperties}
                aria-hidden="true"
              />
            );
          })}
          <figure
            className="galaxy-v10-star"
            data-system-background={selection.system.visualProfile.backgroundKey}
            data-system-orbit-scale={selection.system.visualProfile.orbitScale}
            data-system-orbit-tilt={selection.system.visualProfile.orbitTiltDegrees}
            style={{
              "--star-accent": selection.system.visualProfile.starGlow,
              "--star-scale": Math.min(1.14, Math.max(0.88, selection.system.visualProfile.orbitScale)),
            } as CSSProperties}
          >
            <img src={galaxySystemBackgroundPath(selection.system)} alt="" aria-hidden="true" />
            <figcaption><strong>{selection.system.starName}</strong><small>{selection.system.starClass}</small></figcaption>
          </figure>
        </>
      ) : null}

      {level==="system"&&interceptPrediction?.intercept&&(
        <span className={strategicStyles.interceptGhost}
          data-predicted-fleet-position-v14={interceptPrediction.id}
          aria-hidden="true"
          style={{
            "--intercept-x":interceptPrediction.intercept.x+"%",
            "--intercept-y":interceptPrediction.intercept.y+"%",
          } as CSSProperties}>
          <span>◇</span><em>Rendez-vous prévu</em>
        </span>
      )}
      {level === "system" && traffic.map(contact => (
        <button type="button" key={contact.id} className={strategicStyles.trafficMarker}
          data-space-traffic={contact.id} data-faction={contact.faction}
          data-selected={selectedTrafficId === contact.id}
          aria-label={"Identifier le contact " + contact.label}
          style={{
             "--traffic-x":contact.x+"%",
             "--traffic-y":contact.y+"%",
             "--traffic-icon-width":(contact.shipId
               ? galaxyShipScreenScaleV4(contact.shipId,"system",zoom,stagePixelWidth).contactWidthPx:27)+"px",
             "--traffic-frame-width":(contact.shipId
               ? galaxyShipScreenScaleV4(contact.shipId,"system",zoom,stagePixelWidth).contactWidthPx+24:61)+"px",
           } as CSSProperties}
          onClick={() => onTrafficSelect(contact)}>
          {contact.shipId ? (
            <img src={shipTopAssetPath(contact.shipId)} alt="" aria-hidden="true"
              style={{ transform: "rotate(" + contact.headingDegrees + "deg)" }} />
          ) : <span className={strategicStyles.trafficUnknown} aria-hidden="true">⌁</span>}
          <span className={strategicStyles.trafficLabel}>{contact.label}</span>
        </button>
      ))}

      {items.map(item => {
        const placement = labelPlacements[item.id];
        const position = positions.get(item.id);
        if (!position || !stellarLabelNeedsLeaderV1(placement)) return null;
        // Leader from the true orbit position to the displaced disc (node-layer pixels).
        const dx = placement.dx / labelScale, dy = placement.dy / labelScale;
        return <span key={"leader-" + item.id} className={hudStyles.leader} aria-hidden="true" data-label-leader={item.id}
          style={{ left: position.x + "%", top: position.y + "%", width: Math.round(Math.hypot(dx, dy)) + "px",
            rotate: Math.round(Math.atan2(dy, dx) * 180 / Math.PI) + "deg" }} />;
      })}
      {items.map((item, index) => {
        const position = positions.get(item.id) ?? { x: 50, y: 50 };
        const sector = GALAXY_NAVIGATION.sectors.find(({ id }) => id === item.id);
        const system = selection.sector?.systems.find(({ id }) => id === item.id);
        const body = selection.system?.bodies.find(({ id }) => id === item.id);
        const huntCount = body ? SPACE_HUNT_SITES_V4.filter(site => site.anchorBodyId === body.id).length : 0;
        const selected = activeItem?.id === item.id;
        const bodyIntel=body?radarContacts.filter(contact=>contact.bodyId===body.id):[];
        const image = body
          ? galaxyBodyVisualPath(body)
          : item.kind === "sector"
            ? GALAXY_V10_BACKGROUNDS.galaxy
            : GALAXY_V10_BACKGROUNDS.sector;
        const accent = body?.accent ?? system?.accent ?? sector?.accent ?? "#70f4cf";
        return (
          <button
            type="button"
            aria-current={selected ? "true" : undefined}
            className={`galaxy-v10-node kind-${body?.bodyKind ?? item.kind}${selected ? " selected" : ""}${body?.status === "active" ? " hunt" : ""}`}
            data-map-x={position.x}
            data-map-y={position.y}
            data-body-orbit-radius={body?.orbit.radius}
            data-radar-port={bodyIntel.some(contact=>contact.kind==="station")}
            data-radar-reserve={bodyIntel.some(contact=>contact.kind==="reserve")}
            data-radar-security={bodyIntel.some(contact=>contact.kind==="security")}
            data-radar-era-locked={bodyIntel.some(contact=>
              contact.era==="outside-era"||contact.era==="unconfirmed")}
            data-node-id={item.id}
            data-label-side={labelPlacements[item.id]?.side}
            data-label-compact={labelPlacements[item.id]?.compact || undefined}
            data-label-bare={labelPlacements[item.id]?.bare || undefined}
            aria-label={labelPlacements[item.id]?.bare ? item.label + " · " + item.detail : undefined}
            style={{
              "--node-x": `${position.x}%`,
              "--node-y": `${position.y}%`,
              "--node-nudge-x": Math.round((labelPlacements[item.id]?.dx ?? 0) / labelScale) + "px",
              "--node-nudge-y": Math.round((labelPlacements[item.id]?.dy ?? 0) / labelScale) + "px",
              "--node-accent": accent,
            } as CSSProperties}
            key={item.id}
            onPointerDown={event => {
              if (event.pointerType !== "touch") return;
              pressed.current = event.isPrimary
                ? { id: item.id, pointer: event.pointerId, x: event.clientX, y: event.clientY }
                : null;
            }}
            onPointerCancel={() => { pressed.current = null; }}
            onPointerUp={event => {
              const start = pressed.current;
              if (event.pointerType !== "touch" || !start || event.pointerId !== start.pointer) return;
              pressed.current = null;
              lastTap.current = event.timeStamp;
              if (start.id !== item.id || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12) return;
              onPreview?.(null);
              onSelect(item, index);
            }}
            onClick={event => {
              // Keep keyboard activation (detail 0) and mouse input independent.
              if (event.detail > 0 && event.timeStamp - lastTap.current < 600 &&
                  (!("pointerType" in event.nativeEvent) || event.nativeEvent.pointerType === "touch")) return;
              onPreview?.(null);
              onSelect(item, index);
            }}
            onPointerEnter={event => {
              // Chart reflow beneath a resting touch cursor must not replace
              // the locked card (including its Enter button) with a preview.
              if (event.pointerType !== "touch" && window.matchMedia("(any-hover: hover)").matches) onPreview?.(item.id);
            }}
            onPointerLeave={() => onPreview?.(null)}
            onFocus={event => {
              if (event.currentTarget.matches(":focus-visible")) onPreview?.(item.id);
            }}
            onBlur={() => onPreview?.(null)}
          >
            <span className="galaxy-v10-node-visual">
              {body ? (
                <PlanetaryBodySpriteV1 bodyId={body.id} bodyKind={body.bodyKind} className={planetaryArtStyles.nodeArt}
                  fallback={<img src={image} alt="" aria-hidden="true" style={{ objectPosition: `${position.x}% ${position.y}%` }} />} />
              ) : <img src={image} alt="" aria-hidden="true" style={{ objectPosition: `${position.x}% ${position.y}%` }} />}
            </span>
            <span className="galaxy-v10-node-label">
              <strong>{item.label}</strong>
              <small>{item.detail}</small>
            </span>
            {body?.status === "active" ? <em>Chasse</em> : null}
            {huntCount > 0 && <span className={strategicStyles.huntCount}
              data-hunt-anchor={body?.id}>✦ {huntCount} terrain{huntCount > 1 ? "s" : ""}</span>}
            {body && surveyedBodies.has(body.id)
              ? <small className={strategicStyles.surveyTag}>Scan affiné</small>
              : null}
          </button>
        );
      })}
    </nav>
  );
}

/**
 * Compact target card of the star chart HUD: hover/focus preview or the
 * locked target, with only the actions that apply now.
 */
function MapSelectionCard({
  card,
  preview,
  onAction,
}: {
  card: StellarContextCardV1;
  preview: boolean;
  onAction: (action: "enter" | "trace" | "details") => void;
}) {
  return (
    <aside className={hudStyles.contextCard} data-stellar-context-card data-preview={preview}
      aria-label={"Fiche de cible · " + card.title}>
      <header>
        <h2>{card.title}</h2>
        <p>{card.eyebrow}</p>
      </header>
      {card.facts.length > 0 && (
        <dl>
          {card.facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      )}
      <p className={hudStyles.status} aria-live="polite">{card.status}</p>
      {card.actions.length > 0 && (
        <div className={hudStyles.actions}>
          {card.actions.map(action => (
            <button type="button" key={action.id} data-stellar-card-action={action.id}
              data-primary={action.id !== "details"} onClick={() => onAction(action.id)}>
              {action.label}
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}

function PlanetDossier({
  body,
  activeMission,
  missionProgress,
  siblingItems,
  activeItem,
  onOpenItem,
  onChooseMission,
}: {
  body: GalaxyBodyNode;
  activeMission: MissionDefinition | null;
  missionProgress: Readonly<Record<MissionId, MissionProgress>>;
  siblingItems: readonly GalaxyNavigationItem[];
  activeItem: GalaxyNavigationItem | null;
  onOpenItem: (item: GalaxyNavigationItem) => void;
  onChooseMission: (mission: MissionDefinition) => void;
}) {
  const values = scannerValues(body.id);
  const bodyMission = activeMission ?? (body.missions[0] ? MISSION_BY_ID[body.missions[0].id] : null);
  const progress = activeMission ? missionProgress[activeMission.id] : null;
  const mastery =
    activeMission && progress
      ? calculateMissionMastery(activeMission, progress)
      : null;
  const replayGoals = activeMission && progress
    ? getMissionReplayGoals(activeMission, progress)
    : [];
  return (
    <div className={`galaxy-v10-dossier ${replayStyles.dossier}`}>
      <div className="galaxy-v10-planet-view">
        <div className="galaxy-v10-scan-grid" aria-hidden="true" />
        <PlanetaryBodySpriteV1 bodyId={body.id} bodyKind={body.bodyKind} label={`${GALAXY_BODY_KIND_LABELS[body.bodyKind]} ${body.name}`}
          className={planetaryArtStyles.dossierArt}
          fallback={<img src={galaxyBodyVisualPath(body)} alt={`${GALAXY_BODY_KIND_LABELS[body.bodyKind]} ${body.name}`} />} />
        <span className="galaxy-v10-scan-line" aria-hidden="true" />
        <p>{GALAXY_BODY_KIND_LABELS[body.bodyKind]} · {GALAXY_BIOME_LABELS[body.biome]}</p>
      </div>
      <section className="galaxy-v10-scan-panel" aria-labelledby="galaxy-v10-dossier-title">
        <p className="eyebrow">Résultats du scanner</p>
        <h2 id="galaxy-v10-dossier-title">{body.name}</h2>
        <strong className={`galaxy-v10-status status-${body.status}`}>{GALAXY_BODY_STATUS_LABELS[body.status]}</strong>
        <p>{body.summary}</p>
        <dl className="galaxy-v10-body-data">
          <div><dt>Milieu</dt><dd>{body.environment}</dd></div>
          <div><dt>Population</dt><dd>{body.population}</dd></div>
          <div><dt>Signal</dt><dd>{body.signal}</dd></div>
          <div><dt>Danger</dt><dd>{body.hazard}</dd></div>
        </dl>
        <div className="galaxy-v10-spectrum" aria-label="Spectre du scanner">
          {values.map((value, index) => (
            <div key={index}><span>{["Biosphère", "Métaux", "Énergie", "Technologie"][index]}</span><i><b style={{ width: `${value}%` }} /></i><strong>{value}%</strong></div>
          ))}
        </div>
        {activeMission ? (
          <div className="galaxy-v10-mission-brief">
            <img src={backgroundPathForBiome(activeMission.biome)} alt={`Zone de chasse de ${activeMission.planetName}`} />
            <div>
              <small>Contrat sélectionné · menace {activeMission.threatLevel}/4</small>
              <strong>{activeMission.title}</strong>
              <p>{activeMission.subtitle}</p>
            </div>
            {mastery ? (
              <div
                className="galaxy-v10-mastery"
                aria-label={`Maîtrise du contrat : ${mastery.count} sceaux sur ${mastery.total}`}
              >
                <span>
                  Maîtrise <b>{mastery.count}/{mastery.total}</b>
                </span>
                <ul>
                  {mastery.seals.map((seal) => (
                    <li className={seal.earned ? "earned" : ""} key={seal.id}>
                      <i aria-hidden="true" />
                      {seal.label}
                    </li>
                  ))}
                </ul>
                <p className={replayStyles.cumulativeNote}>Sceaux cumulés sur vos chasses réussies, pas nécessairement dans une seule tentative.</p>
                {progress?.status !== "locked" ? (
                  <section className={replayStyles.goals} aria-label="Objectifs de revisite">
                    <h3>{progress && progress.completions > 0 ? "Votre prochaine revisite" : "Objectifs à préparer"}</h3>
                    {replayGoals.length > 0 ? replayGoals.map((goal) => (
                      <article key={goal.id}>
                        <small>{goal.kind === "mastery" ? "Prochain sceau" : "Objectif secondaire"}</small>
                        <strong>{goal.title}</strong>
                        <p>{goal.instruction}</p>
                        <span>{goal.progressLabel}</span>
                      </article>
                    )) : (
                      <p>Tous les sceaux et objectifs de ce contrat sont consignés. Vous pouvez rejouer librement ou comparer vos records, sans nouvel objectif de maîtrise annoncé.</p>
                    )}
                    <p className={replayStyles.rewardNote}>Les règles de récompense de la chasse restent inchangées. Une nouvelle tentative ne garantit ni trophée inédit ni nouvelle scène narrative.</p>
                  </section>
                ) : null}
              </div>
            ) : null}
            <button type="button" className="alien-button" disabled={progress?.status === "locked"} onClick={() => onChooseMission(activeMission)}>
              {progress?.status === "locked" ? "Trophée précédent requis" : progress && progress.completions > 0 ? "Préparer cette revisite" : "Préparer la chasse"}
            </button>
          </div>
        ) : bodyMission ? (
          <p className="galaxy-v10-contract-note">{body.missions.length} contrat de chasse détecté. Sélectionnez-le pour ouvrir le briefing.</p>
        ) : (
          <p className="galaxy-v10-contract-note">Aucun contrat validé. Ce corps reste accessible à l’inspection orbitale.</p>
        )}
      </section>
      <nav className="galaxy-v10-dossier-nav" aria-label="Signaux orbitaux">
        {siblingItems.map((item) => {
          const siblingBody = item.kind === "planet"
            ? GALAXY_NAVIGATION.systems.flatMap(({ bodies }) => bodies).find(({ id }) => id === item.id)
            : null;
          return (
            <button type="button" key={item.id} className={activeItem?.id === item.id ? "selected" : ""} aria-current={activeItem?.id === item.id ? "true" : undefined} onClick={() => onOpenItem(item)}>
              {siblingBody ? <PlanetaryBodySpriteV1 bodyId={siblingBody.id} bodyKind={siblingBody.bodyKind} className={planetaryArtStyles.siblingArt}
                fallback={<img src={galaxyBodyVisualPath(siblingBody)} alt="" aria-hidden="true" />} /> : null}
              <span><strong>{item.label}</strong><small>{item.detail}</small></span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
