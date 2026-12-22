"use client";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";

import stationStyles from "./StationReadouts.module.css";
import { rankCampaignReceiptsV168 } from "./systems/rankRiteDossierV168";

/* eslint-disable @next/next/no-img-element -- generated ship art has per-master dimensions */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { controlActionShortcut } from "./controlBindingLabels";
import { SAVE_STORAGE_KEY, normalizeHunterAppearanceV146 } from "./save";
import HunterRigPreview from "./HunterRigPreview";
import TrainingDrill from "./TrainingDrill";
import { canPracticeClanPlasma } from "./systems/trainingDrill";
import { useShipTrainingV94 } from "./useShipTrainingV94";
import { useShipServiceCommitV94, observeShipNotificationV94 } from "./useShipServiceCommitV94";
import type { ShipTrainingReceiverV94 } from "./systems/shipTrainingAcknowledgementV94";
import { useMenuGamepad } from "./useMenuGamepad";
import ShipRecoveredGalleryV85 from "./ShipRecoveredGalleryV85";
import ShipAppearancePanel from "./ShipAppearancePanel";
import { shipPaintForHullV15, type ShipPaint } from "./systems/shipAppearance";
import { shipReceiptV161 } from "./systems/shipReceiptV161";
import ShipOperationsPanelV85, { type ShipOperationPresentationV85 } from "./ShipOperationsPanelV85";
import DialogueBibleReaderV85, { type DialogueBibleSourceV85 } from "./DialogueBibleReaderV85";
import {
  SHIP_CATALOGUE,
  SHIP_CATALOGUE_PAGE_SIZE,
  shipProfileAssetPath,
  shipForId,
  shipTopAssetPath,
  type ShipId,
} from "./shipCatalogue";
import {
  flagshipHangarCard,
  hangarPageForShip,
  hangarSelection,
  hangarShips,
  type HangarFilter,
} from "./systems/flagshipHangar";
import {
  DEFAULT_CONTROL_BINDINGS,
  matchingControlActions,
  type ControlBindings,
} from "./systems/controlBindings";
import {
  TRAINING_LABELS,
  STANDARD_TRAINING_IDS,
  SHIP_PROGRESSION_STORAGE_KEY,
  TROPHY_METHOD_LABELS,
  TROPHY_SPECIES_LABELS,
  createDefaultShipProgression,
  evaluateShipAvailability,
  evaluateClanProgression,
  isShipUnlocked,
  loadLoadoutPreset,
  loadShipProgression,
  resolveMedbayTreatment,
  saveLoadoutPreset,
  selectShip,
  shipTrainingRecord,
  startMedbayTreatment,
  unlockAvailableShips,
  type ShipLoadoutSlotId,
  type ShipProgressionState,
  type ShipRoomId,
  type TrainingDisciplineId,
} from "./systems/progression";
import type {
  HunterAppearance,
  Loadout,
  SaveGame,
} from "./types";

export interface ShipRoomDefinition {
  id: ShipRoomId;
  glyph: string;
  label: string;
  shortLabel: string;
  description: string;
}

export const SHIP_ROOMS: readonly ShipRoomDefinition[] = [
  {
    id: "bridge-map",
    glyph: "◉",
    label: "Pont et carte galactique",
    shortLabel: "Pont",
    description:
      "Choisir une proie, suivre le rang du clan et préparer la prochaine route.",
  },
  {
    id: "armory",
    glyph: "⌁",
    label: "Armurerie",
    shortLabel: "Armurerie",
    description:
      "Assembler armes, armures, outils et apparence dans quatre loadouts.",
  },
  {
    id: "hangar",
    glyph: "▱",
    label: "Hangar et console de flotte",
    shortLabel: "Hangar",
    description:
      "Inspecter les coques, consulter les annexes et choisir le vaisseau actif.",
  },
  {
    id: "trophy-hall",
    glyph: "◇",
    label: "Salle des trophées",
    shortLabel: "Trophées",
    description:
      "Consigner la méthode, nettoyer, monter et exposer chaque prise.",
  },
  {
    id: "medbay",
    glyph: "✚",
    label: "Medbay",
    shortLabel: "Medbay",
    description:
      "Traiter les blessures entre deux chasses sans altérer la sauvegarde de mission.",
  },
  {
    id: "training",
    glyph: "⌖",
    label: "Salle d’entraînement",
    shortLabel: "Entraînement",
    description:
      "Éprouver ciblage, mobilité, camouflage et armes rituelles.",
  },
  {
    id: "archives",
    glyph: "⌬",
    label: "Archives du clan",
    shortLabel: "Archives",
    description:
      "Relire le codex, les rites accomplis et les statistiques de chasse.",
  },
] as const;

const CAMPAIGN_RITE_STATUS_V168 = {
  locked: "Prérequis à jouer",
  ready: "Épreuve accessible",
  "in-progress": "Registre ouvert",
  recognized: "Reconnaissance consignée",
} as const;

interface HubActionDefinition {
  id: string;
  label: string;
  detail: string;
  disabled?: boolean;
  pressed?: boolean;
  run: () => void | Promise<void>;
}

export interface ShipHubProps {
  save: SaveGame;
  /** Shared service panels can identify their current host without changing the personal hull. */
  installationLabel?: string;
  /** A remote facility exposes its own room; other rooms remain in its host hub. */
  roomLocked?: boolean;
  controlBindings?: ControlBindings;
  /** Omit for a self-persisting sidecar; provide for controlled integration. */
  progression?: ShipProgressionState;
  /** Acquired spatial contracts supply their actual capacity and return receipts. */
  operation?: ShipOperationPresentationV85;
  /** Override the approved same-origin V6 corpus for a controlled installation. */
  dialogueSource?: DialogueBibleSourceV85;
  initialRoomId?: ShipRoomId;
  /** Embedded installations return to the physical deck instead of the legacy bridge. */
  embedded?: boolean;
  /** Prevent controls from reaching an installation behind settings or another modal. */
  suspended?: boolean;
  /** A nested drill, source reader or full-size ship inspection owns focus and input. */
  onTrainingActiveChange?: (active: boolean) => void;
  autoFocus?: boolean;
  gamepadEnabled?: boolean;
  onProgressionChange?: ShipTrainingReceiverV94;
  onSelectedShipChange?: (shipId: ShipId) => void;
  lockShipSelection?: boolean;
  onShipAppearanceChange?: (shipId: ShipId, expected: ShipPaint, draft: ShipPaint) => boolean;
  onRoomChange?: (roomId: ShipRoomId) => void;
  onOpenDeck?: () => void;
  onOpenMap: () => void;
  onOpenArmory: () => void;
  onOpenTrophies: () => void;
  onOpenArchives: () => void;
  onOpenCustomization: () => void;
  /** Open the separate THE PIT combat simulation from the training chamber. */
  onOpenPit?: () => void;
  onApplyLoadout?: (
    loadout: Loadout,
    appearance: HunterAppearance,
  ) => void;
  /**
   * Return a score when an external drill completes. Without this callback,
   * the hub opens its autonomous, playable training drill.
   */
  onTrainingRequested?: (
    disciplineId: TrainingDisciplineId,
  ) => number | void | Promise<number | void>;
  onNotify?: (message: string) => void;
}

const STAGE_LABELS: Readonly<
  Record<ShipProgressionState["trophies"][number]["stage"], string>
> = {
  raw: "Brut",
  cleaning: "Nettoyage",
  cleaned: "Nettoyé",
  mounting: "Montage",
  mounted: "Monté",
  displayed: "Exposé",
};

/** Full V6 distribution explicitly authorized by the player on 7 October. */
export const APPROVED_SHIP_BIBLE_SOURCE_V85: DialogueBibleSourceV85 = {
  dialoguesUrl: "/game/dialogues/v85/bible-dialogues.json",
  shipsUrl: "/game/dialogues/v85/bible-ships.json",
};

const SLOT_ORDER: readonly ShipLoadoutSlotId[] = [
  "hunt-1",
  "hunt-2",
  "hunt-3",
  "hunt-4",
];

function roomIndex(roomId: ShipRoomId): number {
  return Math.max(
    0,
    SHIP_ROOMS.findIndex(({ id }) => id === roomId),
  );
}

function percent(value: number): string {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`;
}

function formatDuration(seconds: number): string {
  const whole = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(whole / 60);
  const remainder = whole % 60;
  return minutes > 0
    ? `${minutes} min ${remainder.toString().padStart(2, "0")} s`
    : `${remainder} s`;
}

export default function ShipHub({
  installationLabel = "Vaisseau personnel // Réseau du clan",
  roomLocked = false,
  save,
  controlBindings = DEFAULT_CONTROL_BINDINGS,
  progression: controlledProgression,
  operation,
  dialogueSource = APPROVED_SHIP_BIBLE_SOURCE_V85,
  initialRoomId = "bridge-map",
  embedded = false,
  suspended = false,
  onTrainingActiveChange,
  autoFocus = true,
  gamepadEnabled = true,
  onProgressionChange,
  onSelectedShipChange,
  lockShipSelection = false,
  onShipAppearanceChange,
  onRoomChange,
  onOpenDeck,
  onOpenMap,
  onOpenArmory,
  onOpenTrophies,
  onOpenArchives,
  onOpenCustomization,
  onOpenPit,
  onApplyLoadout,
  onTrainingRequested,
  onNotify,
}: ShipHubProps) {
  const wornAppearance = useMemo(() => resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance, [save]);
  const [activeRoomId, setActiveRoomId] =
    useState<ShipRoomId>(initialRoomId);
  const [focusedActionId, setFocusedActionId] = useState<string | null>(null);
  const [localProgression, setLocalProgression] =
    useState<ShipProgressionState>(() =>
      createDefaultShipProgression(save, save.updatedAt),
    );
  const [statusMessage, setStatusMessage] = useState(
    roomLocked ? "Installation du clan prête." : "Console du vaisseau prête.",
  );
  const [hydratedOwner, setHydratedOwner] = useState<string | null>(null);
  const [staleSidecarOwner, setStaleSidecarOwner] = useState<string | null>(null);
  const [shipInspectionActive, setShipInspectionActive] = useState(false);
  const [shipFlightActive, setShipFlightActive] = useState(false);
  const rootRef = useRef<HTMLElement | null>(null);
  const externalTrainingRef = useRef<HTMLDivElement | null>(null);
  const actionButtonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const gamepadStateRef = useRef({ previous: Array.from({ length: 6 }, () => false), ready: false, identity: null as string | null });

  const progression =
    controlledProgression ?? localProgression;
  const [{ media: hangarMedia, inspectedShipId }, setHangar] = useState(
    () => hangarSelection(progression.selectedShipId),
  );
  const selectedShipSyncRef = useRef(progression.selectedShipId);

  const notify = useCallback(
    (message: string) => {
      setStatusMessage(message);
      observeShipNotificationV94(() => onNotify?.(message));
    },
    [onNotify],
  );

  const callbacksRef = useRef({ onProgressionChange, onSelectedShipChange });
  useEffect(() => { callbacksRef.current = { onProgressionChange, onSelectedShipChange }; }, [onProgressionChange, onSelectedShipChange]);
  const sidecarReady = (controlledProgression !== undefined || hydratedOwner === save.createdAt) &&
    staleSidecarOwner !== save.createdAt;
  const publishConfirmedProgression = useCallback((state: ShipProgressionState) => {
    setLocalProgression(state);
    observeShipNotificationV94(() => callbacksRef.current.onProgressionChange?.(state));
    observeShipNotificationV94(() => callbacksRef.current.onSelectedShipChange?.(state.selectedShipId));
  }, []);
  const training = useShipTrainingV94({ save, progression, controlled: controlledProgression !== undefined,
    suspended: suspended || !sidecarReady, rootRef, onConfirmed: publishConfirmedProgression,
    onDelegated: onProgressionChange, onTrainingRequested, notify });
  const { trainingSession, requestTraining, completeAutonomousTraining, cancelAutonomousTraining,
    retryTrainingSave, canRetryTraining, saveIssue: trainingSaveIssue, hasPendingResult: hasPendingTraining, recoveryReady, recoveryNotice, hasRecoveryCopy, exportTrainingRecovery, discardTrainingRecovery } = training;

  useMenuGamepad(externalTrainingRef, !!trainingSession?.external && gamepadEnabled && !suspended,
    `ship-external:${trainingSession?.id ?? 0}`, cancelAutonomousTraining);
  useEffect(() => {
    if (!trainingSession?.external) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const frame = window.requestAnimationFrame(() => { if (autoFocus) externalTrainingRef.current?.focus(); });
    return () => { window.cancelAnimationFrame(frame); previous?.focus({ preventScroll: true }); };
  }, [autoFocus, trainingSession?.external, trainingSession?.id]);

  // A nested drill owns focus and input; let the host disable its outer toolbar.
  useEffect(() => {
    onTrainingActiveChange?.(trainingSession !== null || shipInspectionActive || shipFlightActive);
    return () => onTrainingActiveChange?.(false);
  }, [onTrainingActiveChange, trainingSession, shipInspectionActive, shipFlightActive]);

  const { commit: commitProgression, hasPending: hasPendingService, issue: serviceIssue } = useShipServiceCommitV94({
    save, progression, controlled: controlledProgression !== undefined,
    suspended: suspended || !sidecarReady || !recoveryReady, rootRef,
    blocked: () => trainingSession !== null || hasPendingTraining(),
    receive: onProgressionChange, onNativeConfirmed: publishConfirmedProgression,
    onControlledConfirmed: state => onSelectedShipChange?.(state.selectedShipId), notify,
  });

  useEffect(() => {
    if (controlledProgression !== undefined) return;
    // A different tab may replace the ship or its owning campaign at any time.
    // Storage events cannot make a synchronous writer atomic, but must stop
    // this stale console from issuing another write once a conflict is known.
    const owner = save.createdAt;
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage ||
          (event.key !== null && event.key !== SHIP_PROGRESSION_STORAGE_KEY && event.key !== SAVE_STORAGE_KEY)) return;
      setStaleSidecarOwner(owner);
      setStatusMessage("Archives modifiées dans un autre onglet. La console est en lecture seule ; vérifiez vos scores en attente et rechargez avant de modifier le vaisseau.");
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [controlledProgression, save.createdAt]);

  useEffect(() => {
    if (controlledProgression !== undefined || staleSidecarOwner === save.createdAt) return;
    const hydrationTask = window.setTimeout(() => {
      if ((hasPendingTraining() || hasPendingService()) && hydratedOwner === save.createdAt) return;
      const loaded = loadShipProgression(save);
      setLocalProgression(loaded);
      setHydratedOwner(save.createdAt);
      observeShipNotificationV94(() => callbacksRef.current.onProgressionChange?.(loaded));
      observeShipNotificationV94(() => callbacksRef.current.onSelectedShipChange?.(loaded.selectedShipId));
    }, 0);
    return () => window.clearTimeout(hydrationTask);
    // Callback identity changes must not reload an older sidecar over live state.
  }, [controlledProgression, hasPendingService, hasPendingTraining, hydratedOwner, recoveryReady, save, staleSidecarOwner]);

  useEffect(() => {
    if (!autoFocus || suspended) return;
    rootRef.current?.focus({ preventScroll: true });
  }, [autoFocus, suspended]);

  useEffect(() => {
    if (selectedShipSyncRef.current === progression.selectedShipId) return;
    selectedShipSyncRef.current = progression.selectedShipId;
    setHangar(hangarSelection(progression.selectedShipId));
  }, [progression.selectedShipId]);

  useEffect(() => {
    // Trophy preparation is exclusively resolved by TrophyWorkshop. The hub
    // clock remains useful for the medbay sidecar, but can no longer advance
    // legacy cleaning or mounting timers behind the mini-game.
    if (progression.medbay.status !== "treating" || hasPendingTraining()) return;
    const timer = window.setInterval(() => {
      if (hasPendingTraining() || hasPendingService()) return;
      const tick = Date.now();
      const next = resolveMedbayTreatment(
        progression,
        new Date(tick).toISOString(),
      );
      if (next !== progression) {
        commitProgression(next, "Fin du protocole médical");
      }
    }, 1_000);
    return () => window.clearInterval(timer);
  }, [
    commitProgression,
    hasPendingService,
    hasPendingTraining,
    progression.medbay.status,
    progression.trophies,
    progression,
  ]);

  const clan = useMemo(
    () => evaluateClanProgression(save, progression),
    [progression, save],
  );
  const activeRoom = SHIP_ROOMS[roomIndex(activeRoomId)];
  const hangarFilteredShips = useMemo(() => hangarShips(hangarMedia), [hangarMedia]);
  const hangarPageCount = Math.max(
    1,
    Math.ceil(hangarFilteredShips.length / SHIP_CATALOGUE_PAGE_SIZE),
  );
  // La page suit la fiche inspectée, y compris avant le premier effet de synchronisation.
  const safeHangarPage = hangarPageForShip(hangarFilteredShips, inspectedShipId);
  const visibleHangarShips = useMemo(
    () =>
      hangarFilteredShips.slice(
        safeHangarPage * SHIP_CATALOGUE_PAGE_SIZE,
        (safeHangarPage + 1) * SHIP_CATALOGUE_PAGE_SIZE,
      ),
    [hangarFilteredShips, safeHangarPage],
  );

  const selectRoom = useCallback(
    (roomId: ShipRoomId) => {
      if (roomLocked && roomId !== initialRoomId) return;
      setActiveRoomId(roomId);
      if (roomId === "hangar") setHangar(hangarSelection(progression.selectedShipId));
      setFocusedActionId(null);
      onRoomChange?.(roomId);
      notify(`${SHIP_ROOMS[roomIndex(roomId)].label} sélectionné.`);
    },
    [initialRoomId, notify, onRoomChange, progression.selectedShipId, roomLocked],
  );

  const moveRoom = useCallback(
    (direction: -1 | 1) => {
      const index = roomIndex(activeRoomId);
      const nextIndex =
        (index + direction + SHIP_ROOMS.length) % SHIP_ROOMS.length;
      selectRoom(SHIP_ROOMS[nextIndex].id);
    },
    [activeRoomId, selectRoom],
  );

  const actions = useMemo<HubActionDefinition[]>(() => {
    const firstEmptyPreset =
      progression.loadoutPresets.find(({ loadout }) => loadout === null) ??
      progression.loadoutPresets[0];

    if (activeRoomId === "bridge-map") {
      return [
        ...(onOpenDeck
          ? [
              {
                id: "explore-physical-deck",
                label: "Explorer physiquement le vaisseau",
                detail: "Marcher jusqu’aux consoles, grimper et interagir sur le pont.",
                run: onOpenDeck,
              },
            ]
          : []),
        {
          id: "open-map",
          label: "Ouvrir la carte galactique",
          detail: "Étudier les contrats et choisir une proie digne.",
          run: onOpenMap,
        },
        {
          id: "review-rites",
          label: "Consulter la progression du clan",
          detail: `${clan.completedRites.length} rite(s) accompli(s) · prestige ${clan.prestige}`,
          run: () => selectRoom("archives"),
        },
      ];
    }

    if (activeRoomId === "armory") {
      const presetActions = progression.loadoutPresets
        .filter(
          (
            preset,
          ): preset is typeof preset & {
            loadout: Loadout;
            appearance: HunterAppearance;
          } => preset.loadout !== null && preset.appearance !== null,
        )
        .map<HubActionDefinition>((preset) => ({
          id: `apply-${preset.id}`,
          label: `Charger « ${preset.name} »`,
          detail: `${preset.loadout.armorId} · ${preset.loadout.weaponIds.join(" / ")}`,
          disabled: !onApplyLoadout,
          run: () => {
            const snapshot = loadLoadoutPreset(
              progression,
              preset.id,
            );
            if (!snapshot || !onApplyLoadout) return;
            onApplyLoadout(snapshot.loadout, snapshot.appearance);
            notify(`${preset.name} chargé depuis l’armurerie.`);
          },
        }));
      return [
        {
          id: "open-armory",
          label: "Modifier l’équipement actif",
          detail: "Armes, armure, améliorations et capacité d’emport.",
          run: onOpenArmory,
        },
        {
          id: "open-customization",
          label: "Personnaliser le chasseur",
          detail: "Corps, biomask, dreads, plaques et parures.",
          run: onOpenCustomization,
        },
        {
          id: "save-loadout",
          label: `Enregistrer dans ${firstEmptyPreset.name}`,
          detail: "Mémoriser ensemble loadout et apparence.",
          run: () => {
            commitProgression(
              saveLoadoutPreset(
                progression,
                firstEmptyPreset.id,
                firstEmptyPreset.name,
                save.loadout,
                save.appearance,
              ),
              firstEmptyPreset.name,
            );
          },
        },
        ...presetActions,
      ];
    }

    if (activeRoomId === "hangar") {
      const mediaLabels: Readonly<Record<HangarFilter, string>> = {
        flagship: "Coques de chasse",
        all: "Tous",
        film: "Films",
        game: "Jeux",
        comic: "Comics",
        novel: "Romans",
        collectible: "Produits dérivés",
        project: "Créations du projet",
      };
      const openPage = (media: HangarFilter, page: number) => {
        const firstShip = hangarShips(media)[page * SHIP_CATALOGUE_PAGE_SIZE];
        if (firstShip) setHangar({ media, inspectedShipId: firstShip.id });
      };
      const filterActions = (
        [
          "flagship",
          "all",
          "film",
          "game",
          "comic",
          "novel",
          "collectible",
          "project",
        ] as const
      ).map<HubActionDefinition>((media) => ({
        id: `hangar-filter-${media}`,
        label: `${media === hangarMedia ? "● " : ""}${mediaLabels[media]}`,
        pressed: media === hangarMedia,
        detail: `Filtrer le registre de flotte : ${mediaLabels[media].toLowerCase()}.`,
        run: () => openPage(media, 0),
      }));
      const pageActions: HubActionDefinition[] =
        hangarPageCount > 1
          ? [
              {
                id: "hangar-page-previous",
                label: "Page précédente",
                detail: `Page ${safeHangarPage + 1}/${hangarPageCount}`,
                disabled: safeHangarPage === 0,
                run: () => openPage(hangarMedia, safeHangarPage - 1),
              },
              {
                id: "hangar-page-next",
                label: "Page suivante",
                detail: `Page ${safeHangarPage + 1}/${hangarPageCount}`,
                disabled: safeHangarPage >= hangarPageCount - 1,
                run: () => openPage(hangarMedia, safeHangarPage + 1),
              },
            ]
          : [];
      const shipActions = visibleHangarShips.map<HubActionDefinition>(
        (ship) => {
          const availability = evaluateShipAvailability(
            progression,
            save,
            ship.id,
          );
          const unlocked = isShipUnlocked(progression, ship.id);
          const selected = progression.selectedShipId === ship.id;
          const hullEngaged = Boolean(save.clanShipDocking && save.clanShipDocking.status !== "free-flight");
          const canSelect =
            !lockShipSelection && !hullEngaged && ship.selectable && (unlocked || availability.requirementsMet);
          return {
            id: `hangar-select-${ship.id}`,
            label: selected
              ? `Vaisseau actif · ${ship.shortName}`
              : canSelect
                ? `Sélectionner · ${ship.shortName}`
                : `Inspecter · ${ship.shortName}`,
            detail: lockShipSelection && !selected
              ? "La chasse suspendue conserve la coque du départ."
              : hullEngaged && !selected
              ? "Inspection disponible. Désamarre le vaisseau personnel avant de changer de coque."
              : !ship.selectable
              ? `${ship.originLabel} · ${ship.deckNote}`
              : canSelect
                ? `${ship.originLabel} · ${ship.kind} · ${ship.aliases.join(" / ")}`
                : `Verrouillé · ${availability.unmetLabels.join(" · ")}`,
            run: () => {
              setHangar({ media: hangarMedia, inspectedShipId: ship.id });
              if (!ship.selectable) {
                notify(`${ship.name} affiché comme entrée annexe.`);
                return;
              }
              if (selected) {
                notify(`${ship.name} est déjà le vaisseau actif.`);
                return;
              }
              if (lockShipSelection) {
                notify("Reprends ou abandonne la chasse suspendue avant de changer de coque.");
                return;
              }
              if (hullEngaged) {
                notify("Le vaisseau personnel est engagé auprès du Clan Ship. Désamarre-le avant de changer de coque.");
                return;
              }
              const reconciled = unlockAvailableShips(progression, save);
              const next = selectShip(reconciled, ship.id);
              if (next === progression || next.selectedShipId !== ship.id) {
                notify(`${ship.name} reste verrouillé ; sa fiche est consultable.`);
                return;
              }
              commitProgression(next, `${ship.name} · vaisseau actif`);
            },
          };
        },
      );
      return [...filterActions, ...pageActions, ...shipActions];
    }

    if (activeRoomId === "trophy-hall") {
      return [
        {
          id: "open-trophy-ledger",
          label: "Ouvrir l’atelier des trophées",
          detail: `${save.trophies.length} trophée(s) · nettoyage, montage, exposition et rite disposent chacun d’une épreuve rituelle.`,
          run: onOpenTrophies,
        },
      ];
    }

    if (activeRoomId === "medbay") {
      const treating = progression.medbay.status === "treating";
      return [
        {
          id: "minor-treatment",
          label: "Traitement des blessures",
          detail: treating
            ? "Un protocole médical est déjà en cours."
            : "Cycle de régénération court · 30 secondes.",
          disabled: treating,
          run: () => {
            commitProgression(
              startMedbayTreatment(progression, "minor-wounds", 30),
              "Cycle médical court",
            );
          },
        },
        {
          id: "acid-treatment",
          label: "Neutralisation acide",
          detail: treating
            ? "Un protocole médical est déjà en cours."
            : "Décontamination profonde · 90 secondes.",
          disabled: treating,
          run: () => {
            commitProgression(
              startMedbayTreatment(progression, "acid-burn", 90),
              "Décontamination acide",
            );
          },
        },
        {
          id: "neural-treatment",
          label: "Recalibrage neural",
          detail: treating
            ? "Un protocole médical est déjà en cours."
            : "Réparer les interfaces biomask · 60 secondes.",
          disabled: treating,
          run: () => {
            commitProgression(
              startMedbayTreatment(progression, "neural-shock", 60),
              "Recalibrage neural",
            );
          },
        },
      ];
    }

    if (activeRoomId === "training") {
      const drills = STANDARD_TRAINING_IDS.map((disciplineId) => ({
        id: `train-${disciplineId}`,
        label: TRAINING_LABELS[disciplineId],
        detail: `Record ${progression.training[disciplineId].bestScore}/100 · ${progression.training[disciplineId].attempts} essai(s)`,
        run: () => { if (!hasPendingService()) return requestTraining(disciplineId); },
      }));
      const clanHunt = shipTrainingRecord(progression, "clan-hunt");
      return [
        ...(onOpenPit
          ? [{
              id: "open-the-pit",
              label: "THE PIT · combat 1 contre 1",
              detail: "Entrer dans le Cercle de basalte : entraînement, duel CPU ou versus local.",
              run: onOpenPit,
            }]
          : []),
        ...drills,
        ...(canPracticeClanPlasma(save.missionProgress) ? [{
          id: "train-clan-plasma",
          label: "Préparation des rites · Plasma",
          detail: "Cibles simulées et retenue du tir. Le score rejoint le registre de ciblage Biomask.",
          run: () => { if (!hasPendingService()) return requestTraining("targeting", true); },
        }, {
          id: "train-clan-hunt",
          label: TRAINING_LABELS["clan-hunt"],
          detail: `Pistage, lames et plasma · Record ${clanHunt.bestScore}/100 · ${clanHunt.attempts} essai(s)`,
          run: () => { if (!hasPendingService()) return requestTraining("clan-hunt"); },
        }] : []),
      ];
    }

    return [
      {
        id: "open-archives",
        label: "Ouvrir le codex du biomask",
        detail: `${save.codex.unlockedEntryIds.length} entrée(s) décodée(s).`,
        run: onOpenArchives,
      },
      {
        id: "return-bridge",
        label: "Retourner au pont",
        detail: "Reprendre la navigation du vaisseau.",
        run: () => selectRoom("bridge-map"),
      },
    ];
  }, [
    activeRoomId,
    clan.completedRites.length,
    clan.prestige,
    commitProgression,
    hasPendingService,
    hangarMedia,
    hangarPageCount,
    lockShipSelection,
    notify,
    onApplyLoadout,
    onOpenDeck,
    onOpenArchives,
    onOpenArmory,
    onOpenCustomization,
    onOpenMap,
    onOpenPit,
    onOpenTrophies,
    progression,
    requestTraining,
    safeHangarPage,
    save,
    selectRoom,
    visibleHangarShips,
  ]);
  // Une coque peut changer de rang quand sa sélection recale le filtre et la page.
  const actionIndex = actions.findIndex(action => action.id === focusedActionId);
  const safeActionIndex = actionIndex >= 0
    ? actionIndex
    : Math.max(0, actions.findIndex(action => action.pressed));

  const focusAction = useCallback(
    (nextIndex: number) => {
      const count = actions.length;
      if (count === 0) return;
      const normalized = (nextIndex + count) % count;
      setFocusedActionId(actions[normalized].id);
      actionButtonRefs.current[normalized]?.focus({
        preventScroll: activeRoomId !== "hangar",
      });
    },
    [actions, activeRoomId],
  );

  const invokeAction = useCallback(
    (index: number) => {
      const action = actions[index];
      if (!action || action.disabled) return;
      try {
        void Promise.resolve(action.run()).catch(() => notify("Action interrompue. Vérifiez son état avant de recommencer."));
      } catch { notify("Action interrompue. Vérifiez son état avant de recommencer."); }
    },
    [actions, notify],
  );

  useEffect(() => {
    if (
      !gamepadEnabled ||
      suspended ||
      trainingSession !== null ||
      shipInspectionActive ||
      shipFlightActive ||
      typeof navigator === "undefined"
    ) {
      gamepadStateRef.current = { previous: Array.from({ length: 6 }, () => false), ready: false, identity: null as string | null };
      return;
    }
    let animationFrame = 0;
    let active = true;
    const resetPad = () => {
      gamepadStateRef.current = { previous: Array(6).fill(false), ready: false, identity: null };
    };
    // A disconnect event can occur between two samples with the same slot/id.
    window.addEventListener("gamepaddisconnected", resetPad);
    const poll = () => {
      if (!active) return;
      const root = rootRef.current;
      const focused = root !== null && !document.hidden && document.hasFocus() &&
        document.activeElement !== null && root.contains(document.activeElement);
      let gamepad: Gamepad | null | undefined = null;
      if (focused) {
        try {
          gamepad = Array.from(navigator.getGamepads?.() ?? []).find(pad => pad && pad.connected !== false);
        } catch { /* Policy denial is an absent controller, not a dead keyboard loop. */ }
      }
      if (gamepad) {
        const axisX = Number.isFinite(gamepad.axes[0]) ? gamepad.axes[0] : 0;
        const axisY = Number.isFinite(gamepad.axes[1]) ? gamepad.axes[1] : 0;
        const current = [
          Boolean(gamepad.buttons[14]?.pressed) || axisX < -0.65,
          Boolean(gamepad.buttons[15]?.pressed) || axisX > 0.65,
          Boolean(gamepad.buttons[12]?.pressed) || axisY < -0.65,
          Boolean(gamepad.buttons[13]?.pressed) || axisY > 0.65,
          Boolean(gamepad.buttons[0]?.pressed),
          Boolean(gamepad.buttons[1]?.pressed),
        ];
        const identity = `${gamepad.index ?? -1}:${gamepad.id ?? ""}`;
        const state = gamepadStateRef.current;
        if (state.identity !== identity) {
          state.identity = identity;
          state.ready = false;
          state.previous = Array(6).fill(false);
        }
        if (!state.ready) {
          state.ready = current.every(pressed => !pressed);
        } else {
          const previous = state.previous;
          // One press cannot leave a room and also activate its previous action.
          // Back wins, then navigation, then confirm; opposing axes are neutral.
          if (current[5] && !previous[5]) {
            state.ready = false;
            if (embedded && onOpenDeck) onOpenDeck();
            else if (activeRoomId === "bridge-map") root?.focus({ preventScroll: true });
            else selectRoom("bridge-map");
          } else if (current[0] !== current[1] &&
            ((current[0] && !previous[0]) || (current[1] && !previous[1]))) {
            state.ready = false;
            moveRoom(current[0] ? -1 : 1);
          } else if (current[2] !== current[3] &&
            ((current[2] && !previous[2]) || (current[3] && !previous[3]))) {
            focusAction(safeActionIndex + (current[2] ? -1 : 1));
          } else if (!current.slice(0, 4).some(Boolean) && current[4] && !previous[4]) {
            state.ready = false;
            invokeAction(safeActionIndex);
          }
        }
        state.previous = current;
      } else resetPad();
      if (active) animationFrame = window.requestAnimationFrame(poll);
    };
    animationFrame = window.requestAnimationFrame(poll);
    return () => {
      active = false;
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("gamepaddisconnected", resetPad);
    };
  }, [
    activeRoomId,
    embedded,
    onOpenDeck,
    focusAction,
    gamepadEnabled,
    invokeAction,
    moveRoom,
    safeActionIndex,
    selectRoom,
    suspended,
    trainingSession,
    shipInspectionActive,
    shipFlightActive,
  ]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (suspended || trainingSession !== null || shipInspectionActive || shipFlightActive) return;
      if (event.repeat || event.defaultPrevented) return;
      const target = event.target;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLSelectElement ||
        target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (
        (target instanceof HTMLButtonElement || (target as HTMLElement).tagName === "SUMMARY") &&
        (event.key === "Enter" || event.key === " ")
      ) {
        return;
      }
      const actions = matchingControlActions(
        "shipHub",
        event.nativeEvent,
        controlBindings,
      );
      if (actions.includes("shipHub.previousRoom")) {
        event.preventDefault();
        moveRoom(-1);
      } else if (actions.includes("shipHub.nextRoom")) {
        event.preventDefault();
        moveRoom(1);
      } else if (actions.includes("shipHub.previousAction")) {
        event.preventDefault();
        focusAction(safeActionIndex - 1);
      } else if (actions.includes("shipHub.nextAction")) {
        event.preventDefault();
        focusAction(safeActionIndex + 1);
      } else if (actions.includes("shipHub.activate")) {
        if (target instanceof HTMLButtonElement) {
          event.preventDefault();
          target.click();
        } else {
          event.preventDefault();
          invokeAction(safeActionIndex);
        }
      } else if (actions.includes("shipHub.returnToBridge")) {
        event.preventDefault();
        if (embedded && onOpenDeck) {
          event.stopPropagation();
          onOpenDeck();
        } else {
          selectRoom("bridge-map");
        }
      } else if (actions.includes("shipHub.firstRoom")) {
        event.preventDefault();
        selectRoom(SHIP_ROOMS[0].id);
      } else if (actions.includes("shipHub.lastRoom")) {
        event.preventDefault();
        selectRoom(SHIP_ROOMS.at(-1)?.id ?? "archives");
      }
    },
    [
      focusAction,
      controlBindings,
      embedded,
      onOpenDeck,
      invokeAction,
      moveRoom,
      safeActionIndex,
      selectRoom,
      suspended,
      trainingSession,
      shipInspectionActive,
      shipFlightActive,
    ],
  );

  return (
    <section
      ref={rootRef}
      className="screen hub-screen"
      aria-labelledby="ship-hub-title"
      aria-describedby="ship-hub-help"
      data-ship-room={activeRoomId}
      data-ship-embedded={embedded || undefined}
      data-screen-focus
      tabIndex={0}
      style={{
        backgroundImage:
          'linear-gradient(90deg, rgba(2, 4, 3, 0.94) 0%, rgba(2, 4, 3, 0.36) 52%, rgba(2, 4, 3, 0.68) 100%), linear-gradient(0deg, rgba(0, 0, 0, 0.9), transparent 48%), url("/game/backgrounds/ship-hub-v4.webp")',
      }}
      onKeyDown={handleKeyDown}
      onPointerDown={(event) => {
        if (event.currentTarget === event.target) {
          event.currentTarget.focus({ preventScroll: true });
        }
      }}
    >
      <div className="hub-stage" inert={trainingSession?.external || undefined}>
        <header style={styles.header}>
          <div>
            <p className="eyebrow">{installationLabel}</p>
            <h1 id="ship-hub-title" className="panel-title">
              {activeRoom.label}
            </h1>
            <details key={activeRoomId} className={stationStyles.readout}>
              <summary>Fonction de la salle</summary>
              <p>{activeRoom.description}</p>
            </details>
          </div>
          <div style={styles.rankBlock} aria-label="Progression du clan">
            <small>Rang {clan.rankLabel}</small>
            <strong>{clan.honor} honneur</strong>
            <span>{clan.prestige} prestige</span>
          </div>
        </header>

        <nav
          className={stationStyles.roomNav}
          aria-label="Salles du vaisseau"
          inert={shipFlightActive || roomLocked}
          hidden={roomLocked}
          style={roomLocked ? { ...styles.roomNavigation, display: "none" } : styles.roomNavigation}
        >
          {SHIP_ROOMS.map((room) => (
            <button
              key={room.id}
              type="button"
              className={`hub-action${room.id === activeRoomId ? " selected" : ""}`}
              aria-current={
                room.id === activeRoomId ? "page" : undefined
              }
              onClick={() => selectRoom(room.id)}
              style={styles.roomButton}
            >
              <span className="hub-action-icon" aria-hidden="true">
                <img className={stationStyles.roomMark} src={`/game/interface/stations/${room.id}.png`} width="32" height="32" alt="" />
              </span>
              <span>
                <strong>{room.shortLabel}</strong>
              </span>
            </button>
          ))}
        </nav>

        <div className={stationStyles.roomColumns} style={styles.contentGrid}>
          <div className="hub-room-panel" style={styles.roomPanel}>
            <div inert={shipFlightActive}>
            {activeRoomId === "hangar" && onShipAppearanceChange && (
              <ShipAppearancePanel
                key={save.createdAt + ":" + progression.selectedShipId}
                shipId={progression.selectedShipId}
                savedPaint={shipPaintForHullV15(save.shipAppearance, progression.selectedShipId,
                  shipReceiptV161(save).receipt?.shipId === progression.selectedShipId
                    ? shipReceiptV161(save).receipt?.instanceId : null)}
                physicallyOwned={shipReceiptV161(save).receipt?.shipId === progression.selectedShipId}
                disabled={suspended || !sidecarReady || !recoveryReady || lockShipSelection || trainingSession !== null || shipInspectionActive}
                onApply={(expected, draft) => onShipAppearanceChange(progression.selectedShipId, expected, draft)}
              />
            )}
            <RoomSummary
              roomId={activeRoomId}
              save={save}
              progression={progression}
              clan={clan}
              inspectedShipId={inspectedShipId}
              suspended={suspended}
              onInspectionActiveChange={setShipInspectionActive}
            />
            </div>
            {(activeRoomId === "bridge-map" || activeRoomId === "hangar") && <ShipOperationsPanelV85
              save={save} shipId={progression.selectedShipId} operation={operation} exerciseSourceUrl={dialogueSource?.shipsUrl} suspended={suspended}
              onFlightActiveChange={setShipFlightActive}
              onOpenMap={onOpenMap} onOpenArmory={onOpenArmory} onOpenArchives={onOpenArchives} onRoomChange={selectRoom} />}
            {activeRoomId === "archives" && <DialogueBibleReaderV85 source={dialogueSource} suspended={suspended} onActiveChange={setShipInspectionActive} />}
          </div>

          <div className={stationStyles.drawer}>
            <p className="hub-message">
              <strong>ACTIONS DE SALLE</strong>
            </p>
            <div className="hub-nav" aria-label="Actions disponibles" inert={shipFlightActive}>
              {Array.from(actions, (action, index) => (
                <button
                  key={action.id}
                  ref={(node) => {
                    actionButtonRefs.current[index] = node;
                  }}
                  type="button"
                  id={activeRoomId === "hangar" ? action.id : undefined}
                  aria-pressed={action.pressed}
                  className={`hub-action${index === safeActionIndex ? " selected" : ""}`}
                  disabled={action.disabled || !sidecarReady || !recoveryReady}
                  onFocus={() => setFocusedActionId(action.id)}
                  onClick={() => invokeAction(index)}
                  style={styles.actionButton}
                >
                  <span className="hub-action-icon" aria-hidden="true">
                    <img className={stationStyles.roomMark} src={`/game/interface/stations/${activeRoom.id}.png`} width="32" height="32" alt="" />
                  </span>
                  <span>
                    <strong>{action.label}</strong>
                    <small>{action.detail}</small>
                  </span>
                  <span className="hub-action-arrow" aria-hidden="true">
                    ›
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <HunterRigPreview
          className="hub-hunter-rig"
          appearance={wornAppearance}
          armorId={save.loadout.armorId}
          weaponIds={save.loadout.weaponIds}
          gearIds={save.loadout.gearIds}
          size="clamp(270px, 30vw, 410px)"
        />

        <footer style={styles.footer}>
          <p id="ship-hub-help">
            Clavier : {!roomLocked && <>{controlActionShortcut("shipHub.previousRoom", controlBindings)} / {controlActionShortcut("shipHub.nextRoom", controlBindings)} pour les salles, </>}{controlActionShortcut("shipHub.previousAction", controlBindings)} / {controlActionShortcut("shipHub.nextAction", controlBindings)} puis {controlActionShortcut("shipHub.activate", controlBindings)} pour les actions. Manette : croix directionnelle, A pour
            confirmer, B pour {roomLocked ? "revenir au Clan Ship" : "le pont"}. Les boutons restent tactiles.
          </p>
          <p role="status" aria-live="polite">
            {statusMessage}
          </p>
          {staleSidecarOwner === save.createdAt ? <p role="alert">Une autre session a changé les archives. Les écritures du vaisseau sont suspendues ; terminez ou exportez tout score en attente avant de recharger.</p>
            : !sidecarReady && <p role="status">Vérification de la progression du vaisseau…</p>}
          {serviceIssue && <p role="alert" data-ship-service-issue>{serviceIssue}</p>}
          {!recoveryReady && <p role="status">Vérification des scores en attente…</p>}
          {recoveryNotice && <p role="status" data-training-recovery>{recoveryNotice}</p>}
          {hasRecoveryCopy && !trainingSession && <div aria-label="Copie du score en attente">
            <button type="button" disabled={suspended} onClick={exportTrainingRecovery}>Exporter la copie du score</button>
            <button type="button" disabled={suspended} onClick={() => { void discardTrainingRecovery(); }}>Abandonner cette reprise</button>
          </div>}
          {trainingSaveIssue && !trainingSession && <div role="alert">
            <p>{trainingSaveIssue}</p>
            {canRetryTraining && <button type="button" onClick={retryTrainingSave} disabled={suspended}>Réessayer la sauvegarde du score</button>}
          </div>}
        </footer>
      </div>
      {trainingSession?.external ? (
        <div ref={externalTrainingRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Épreuve externe"
          style={styles.externalTraining} inert={suspended} onKeyDown={event => {
            event.stopPropagation();
            if (event.repeat || suspended) return;
            if (matchingControlActions("training", event.nativeEvent, controlBindings).includes("training.cancel")) {
              event.preventDefault(); cancelAutonomousTraining(); return;
            }
            if (event.key === "Tab") {
              const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)"));
              const first = buttons[0], last = buttons.at(-1);
              if (event.shiftKey && (document.activeElement === first || document.activeElement === event.currentTarget)) {
                event.preventDefault(); last?.focus();
              } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
            }
          }}>
          <h2>Épreuve externe</h2>
          <p role="status">{trainingSaveIssue ?? "Résultat attendu. Annuler cette attente ne consigne aucun score."}</p>
          {canRetryTraining && <button type="button" onClick={retryTrainingSave} disabled={suspended}>Réessayer la sauvegarde du score</button>}
          <button type="button" onClick={cancelAutonomousTraining}>Annuler l’attente</button>
        </div>
      ) : trainingSession ? (
        <TrainingDrill
          key={trainingSession.id}
          disciplineId={trainingSession.disciplineId}
          seed={trainingSession.seed}
          clanPlasma={trainingSession.clanPlasma}
          controlBindings={controlBindings}
          suspended={suspended}
          gamepadEnabled={gamepadEnabled}
          saveIssue={trainingSaveIssue}
          onRetrySave={canRetryTraining ? retryTrainingSave : undefined}
          onComplete={completeAutonomousTraining}
          onCancel={cancelAutonomousTraining}
        />
      ) : null}
    </section>
  );
}

function RoomSummary({
  roomId,
  save,
  progression,
  clan,
  inspectedShipId,
  suspended,
  onInspectionActiveChange,
}: {
  roomId: ShipRoomId;
  save: SaveGame;
  progression: ShipProgressionState;
  clan: ReturnType<typeof evaluateClanProgression>;
  inspectedShipId: ShipId;
  suspended: boolean;
  onInspectionActiveChange: (active: boolean) => void;
}) {
  const campaignReceipts = useMemo(() => roomId === "archives" ? rankCampaignReceiptsV168(save) : [], [roomId, save]);
  if (roomId === "bridge-map") {
    return (
      <>
        <SummaryHeading
          title="Route de la Longue Chasse"
          detail={
            clan.nextRankLabel
              ? `Prochain rang : ${clan.nextRankLabel} à ${clan.honorForNextRank} points d’honneur de chasse.`
              : clan.nextBibleTier
                ? `Le rang Elder est atteint ; prochain palier d’honneur de la bible : ${clan.nextBibleTier.bibleRank} à ${clan.nextBibleTier.threshold.toLocaleString("fr-FR")} honneur${clan.nextBibleTier.gameRankId ? "" : " (rang pas encore présent dans le jeu)"}.`
                : "Le rang Elder est atteint ; le seuil de Black God (40 000 honneur) est atteint."
          }
        />
        <ProgressMeter
          label={`Progression ${clan.rankLabel}`}
          ratio={clan.rankProgress}
        />
        <StatGrid
          values={[
            ["Missions", save.statistics.missionsCompleted.toString()],
            ["Trophées", save.trophies.length.toString()],
            ["Rites", clan.completedRites.length.toString()],
            ["Série", save.statistics.currentHuntStreak.toString()],
          ]}
        />
      </>
    );
  }

  if (roomId === "armory") {
    return (
      <>
        <SummaryHeading
          title="Configurations enregistrées"
          detail="Chaque emplacement mémorise simultanément équipement et apparence."
        />
        <div style={styles.cardList}>
          {SLOT_ORDER.map((slotId) => {
            const preset = progression.loadoutPresets.find(
              ({ id }) => id === slotId,
            );
            return (
              <article className="equipment-card" key={slotId}>
                <p className="equipment-type">{slotId.toUpperCase()}</p>
                <h3>{preset?.name ?? slotId}</h3>
                <p>
                  {preset?.loadout
                    ? `${preset.loadout.armorId} · ${preset.loadout.weaponIds.join(" / ")}`
                    : "Emplacement libre"}
                </p>
              </article>
            );
          })}
        </div>
      </>
    );
  }

  if (roomId === "hangar") {
    const inspectedShip = shipForId(inspectedShipId);
    const hullCard = flagshipHangarCard(inspectedShip.id);
    const isActive = progression.selectedShipId === inspectedShip.id;
    const fidelityLabel =
      inspectedShip.visualConfidence === "reference-locked"
        ? "Références visuelles verrouillées"
        : inspectedShip.visualConfidence === "source-guided-approximation"
          ? "Étude guidée par sources · approximation non canonique"
        : inspectedShip.visualConfidence === "project-original"
          ? "Création originale du projet · non canonique"
        : inspectedShip.visualConfidence === "silhouette-inferred"
          ? "Silhouette fidèle · dessus reconstruit"
          : "Création textuelle du projet";
    const selectableCount = SHIP_CATALOGUE.filter(
      ({ selectable }) => selectable,
    ).length;
    const auxiliaryCount = SHIP_CATALOGUE.length - selectableCount;
    return (
      <>
        <SummaryHeading
          title={inspectedShip.name}
          detail={`${inspectedShip.originLabel} · ${inspectedShip.description}`}
        />
        <article className="equipment-card">
          <p className="equipment-type">
            {isActive ? "VAISSEAU ACTIF" : "FICHE DE FLOTTE"}
          </p>
          <h3>{inspectedShip.shortName}</h3>
          <p>{inspectedShip.deckNote}</p>
          <p>
            Alias : {inspectedShip.aliases.join(" · ")}
            <br />
            Fidélité : {fidelityLabel}
          </p>
        </article>
        {hullCard && (
          <article className="equipment-card" style={styles.flagshipCard} aria-labelledby="hangar-hull-title">
            <h3 id="hangar-hull-title">Coque de chasse · {hullCard.label}</h3>
            <div><strong>Dimensions :</strong> {hullCard.dimensions}</div>
            <div><strong>Silhouette :</strong> {hullCard.silhouette}.</div>
            <div><strong>Poste de pilotage :</strong> {hullCard.cockpit}</div>
            <div><strong>Ambiance intérieure :</strong> {hullCard.interior}</div>
            <strong id="hangar-flight-title">Écarts de vol par rapport au skiff classique</strong>
            <dl aria-labelledby="hangar-flight-title" style={{ ...styles.statGrid, margin: 0 }}>
              {hullCard.flight.map(([label, delta]) => (
                <div className="meta-cell" key={label}>
                  <dt>{label}</dt>
                  <dd style={{ margin: 0, fontWeight: 700 }}>{delta}</dd>
                </div>
              ))}
            </dl>
            <div>{hullCard.flightNote}</div>
            <strong>Ces écarts de vol ne s’appliquent pas encore en jeu.</strong>
          </article>
        )}
        <div
          className="ship-visual-comparison"
          aria-label={`Comparaison des vues de ${inspectedShip.name}`}
        >
          <figure>
            <img
              src={shipProfileAssetPath(inspectedShip.id)}
              alt={`Profil de ${inspectedShip.name}`}
              draggable={false}
            />
            <figcaption>
              Profil / trois-quarts · étude de référence
            </figcaption>
          </figure>
          <figure>
            <img
              src={shipTopAssetPath(inspectedShip.id)}
              alt={`Vue de dessus de ${inspectedShip.name}`}
              draggable={false}
            />
            <figcaption>
              Vue zénithale orthographique · étude de référence
            </figcaption>
          </figure>
        </div>
        {inspectedShip.provenance.supplementalAssets.map((supplemental) => (
          <div key={supplemental.id}>
            <article className="equipment-card">
              <p className="equipment-type">ÉTUDE NON CANONIQUE</p>
              <h3>{supplemental.label}</h3>
              <p>{supplemental.note}</p>
            </article>
            <div
              className="ship-visual-comparison"
              aria-label={`Archives visuelles originales de ${inspectedShip.name}`}
            >
              <figure>
                <img
                  src={supplemental.profileRuntimeAssetPath}
                  alt={`Ancien profil original de ${inspectedShip.name}`}
                  draggable={false}
                />
                <figcaption>Étude indépendante · profil</figcaption>
              </figure>
              <figure>
                <img
                  src={supplemental.topRuntimeAssetPath}
                  alt={`Ancienne vue de dessus originale de ${inspectedShip.name}`}
                  draggable={false}
                />
                <figcaption>Étude indépendante · vue zénithale</figcaption>
              </figure>
            </div>
          </div>
        ))}
        <StatGrid
          values={[
            ["Débloqués", progression.unlockedShipIds.length.toString()],
            ["Sélectionnables", selectableCount.toString()],
            ["Annexes", auxiliaryCount.toString()],
            ["Catalogue", SHIP_CATALOGUE.length.toString()],
          ]}
        />
        <ShipRecoveredGalleryV85 key={inspectedShip.id} shipId={inspectedShip.id} suspended={suspended} onActiveChange={onInspectionActiveChange} />
      </>
    );
  }

  if (roomId === "trophy-hall") {
    return (
      <>
        <SummaryHeading
          title="Atelier et alcôves"
          detail="Chaque étape se valide dans l’atelier jouable ; ce registre latéral conserve les anciennes prises et leurs alcôves."
        />
        <div style={styles.cardList}>
          {progression.trophies.length > 0 ? (
            progression.trophies.slice(0, 6).map((trophy) => {
              const workRatio =
                trophy.stage === "cleaning"
                  ? trophy.cleaningSeconds /
                    trophy.requiredCleaningSeconds
                  : trophy.stage === "mounting"
                    ? trophy.mountingSeconds /
                      trophy.requiredMountingSeconds
                    : trophy.stage === "raw"
                      ? 0
                      : 1;
              return (
                <article className="trophy-card" key={trophy.claimId}>
                  <p className="mission-planet">
                    {TROPHY_SPECIES_LABELS[trophy.speciesId]}
                  </p>
                  <h3>{trophy.targetName}</h3>
                  <p>
                    {STAGE_LABELS[trophy.stage]} ·{" "}
                    {TROPHY_METHOD_LABELS[trophy.huntMethodId]}
                  </p>
                  {(trophy.stage === "cleaning" ||
                    trophy.stage === "mounting") && (
                    <ProgressMeter
                      label={STAGE_LABELS[trophy.stage]}
                      ratio={workRatio}
                    />
                  )}
                </article>
              );
            })
          ) : (
            <p>Aucune prise n’a encore franchi le sas du vaisseau.</p>
          )}
        </div>
      </>
    );
  }

  if (roomId === "medbay") {
    const remaining =
      progression.medbay.status === "treating" &&
      progression.medbay.completesAt
        ? Math.max(
            0,
            (Date.parse(progression.medbay.completesAt) -
              Date.parse(progression.updatedAt)) /
              1_000,
          )
        : 0;
    return (
      <>
        <SummaryHeading
          title={
            progression.medbay.status === "treating"
              ? "Protocole en cours"
              : "Systèmes médicaux prêts"
          }
          detail={
            progression.medbay.status === "treating"
              ? `${progression.medbay.treatmentId} · ${formatDuration(remaining)} restantes`
              : "Les soins du vaisseau n’écrivent jamais de santé transitoire dans la sauvegarde."
          }
        />
        <StatGrid
          values={[
            [
              "Traitements",
              progression.medbay.treatmentsCompleted.toString(),
            ],
            [
              "Second Winds",
              save.statistics.secondWindsUsed.toString(),
            ],
          ]}
        />
      </>
    );
  }

  if (roomId === "training") {
    return (
      <>
        <SummaryHeading
          title="Registre d’entraînement"
          detail="Les records sont conservés dans la progression du vaisseau."
        />
        <div style={styles.cardList}>
          {Object.values(progression.training).map((record) => (
            <article className="equipment-card" key={record.disciplineId}>
              <p className="equipment-type">
                {record.attempts} ESSAI(S)
              </p>
              <h3>{TRAINING_LABELS[record.disciplineId]}</h3>
              <p>Record {record.bestScore}/100</p>
            </article>
          ))}
        </div>
      </>
    );
  }

  return (
    <>
      <SummaryHeading
        title="Rites et mémoire"
        detail={`${save.codex.unlockedEntryIds.length} archives décodées · ${clan.completedRites.length} rites accomplis.`}
      />
      <section aria-label="Épreuves de rang de la campagne" data-ship-campaign-rank-archives>
        <div style={styles.cardList}>
          {campaignReceipts.map(rite => (
            <article className="codex-card" key={rite.id} data-campaign-rank={rite.id} data-rite-status={rite.status}>
              <span className="codex-label">{CAMPAIGN_RITE_STATUS_V168[rite.status]}</span>
              <h3>{rite.label}</h3>
              <p>{rite.detail}</p>
            </article>
          ))}
        </div>
      </section>
      <div style={styles.cardList}>
        {[...clan.completedRites, ...clan.pendingRites].map((rite) => (
          <article className="codex-card" key={rite.id}>
            <span className="codex-label">
              {rite.completed ? "ACCOMPLI" : "EN COURS"}
            </span>
            <h3>{rite.name}</h3>
            <p>{rite.description}</p>
            <ProgressMeter label="Rite" ratio={rite.ratio} />
          </article>
        ))}
      </div>
    </>
  );
}

function SummaryHeading({
  title,
  detail,
}: {
  title: string;
  detail: string;
}) {
  return (
    <header style={styles.summaryHeader}>
      <p className="eyebrow">Console locale</p>
      <h2>{title}</h2>
      <p>{detail}</p>
    </header>
  );
}

function ProgressMeter({
  label,
  ratio,
}: {
  label: string;
  ratio: number;
}) {
  return (
    <div
      className="campaign-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(ratio * 100)}
      style={styles.progress}
    >
      <div className="progress-caption">
        <span>{label}</span>
        <span>{percent(ratio)}</span>
      </div>
      <div className="progress-track" aria-hidden="true">
        <span style={{ width: percent(ratio) }} />
      </div>
    </div>
  );
}

function StatGrid({
  values,
}: {
  values: ReadonlyArray<readonly [string, string]>;
}) {
  return (
    <div style={styles.statGrid}>
      {values.map(([label, value]) => (
        <span className="meta-cell" key={label}>
          <small>{label}</small>
          <strong>{value}</strong>
        </span>
      ))}
    </div>
  );
}

const styles = {
  externalTraining: {
    position: "fixed" as const, inset: "20% 12%", zIndex: 110, background: "#09110d",
    border: "1px solid currentColor", padding: "2rem", overflow: "auto" as const,
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    gap: "1rem",
    alignItems: "flex-start",
    maxWidth: "76rem",
    margin: "0 auto 1rem",
  },
  rankBlock: {
    display: "grid",
    gap: "0.2rem",
    minWidth: "10rem",
    padding: "0.8rem 1rem",
    border: "1px solid color-mix(in srgb, var(--accent, #61f2d2) 45%, transparent)",
    background: "rgba(3, 12, 12, 0.82)",
    textAlign: "right",
  },
  roomNavigation: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(8.5rem, 1fr))",
    gap: "0.55rem",
    maxWidth: "76rem",
    margin: "0 auto 1rem",
  },
  roomButton: {
    minHeight: "4.5rem",
    touchAction: "manipulation",
  },
  contentGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1.25fr) minmax(18rem, 0.75fr)",
    gap: "1rem",
    maxWidth: "76rem",
    margin: "0 auto",
    alignItems: "start",
  },
  roomPanel: {
    minHeight: "24rem",
    padding: "1rem",
    border: "1px solid rgba(109, 226, 204, 0.22)",
    background:
      "linear-gradient(145deg, rgba(7, 25, 24, 0.92), rgba(3, 9, 10, 0.9))",
    overflow: "auto",
  },
  actionButton: {
    width: "100%",
    touchAction: "manipulation",
  },
  cardList: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(13rem, 1fr))",
    gap: "0.75rem",
  },
  summaryHeader: {
    marginBottom: "1rem",
  },
  progress: {
    position: "static",
    width: "100%",
    margin: "0.75rem 0",
  },
  flagshipCard: {
    display: "grid",
    gap: "0.5rem",
    marginTop: "0.75rem",
    fontSize: "0.875rem",
    lineHeight: 1.5,
  },
  statGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(7rem, 1fr))",
    gap: "0.6rem",
    marginTop: "1rem",
  },
  footer: {
    display: "flex",
    justifyContent: "space-between",
    gap: "1rem",
    maxWidth: "76rem",
    margin: "1rem auto 0",
    fontSize: "0.78rem",
    color: "var(--muted, #8da59f)",
  },
} as const;
