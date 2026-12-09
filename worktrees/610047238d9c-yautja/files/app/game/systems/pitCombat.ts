import { PIT_CAMPAIGN_RIVAL_FIGHTERS, type PitCampaignRivalId } from './pitCampaignRivals';
import { BADLANDS_CRYSTAL_ARENA_V1, createPitBadlandsDestructionV1, clonePitBadlandsDestructionV1, stepPitBadlandsDestructionV1, validPitBadlandsDestructionV1, type PitBadlandsDestructionV1 } from './pitBadlandsDestructionV1';
import { PIT_DLC_ARENAS, PIT_DLC_STAGE_IDS, type PitDlcStageId } from "./pitDlcCatalogue";
import {PIT_WORKBOOK_COMBAT_RECIPE_V112, PIT_WORKBOOK_COMBAT_STATE_VERSION_V112, PIT_WORKBOOK_BACKWARD_THROW_V112, PIT_WORKBOOK_BACKWARD_THROW_LANDING_AGE_V112, isPitWorkbookRecipeV112 as isPitWorkbookRecipe, usesPitWorkbookMechanicsV112 as usesPitWorkbookMechanicsV106, usesPitWorkbookDevicesV112 as usesPitWorkbookDevicesV109, usesPitWorkbookForwardThrowV112, getPitWorkbookCombatMoveV112, getPitWorkbookBackwardThrowPositionV112, getPitWorkbookBackwardThrowActionFrameV112, type PitWorkbookRecipeV112 as PitWorkbookRecipe, type PitWorkbookCombatMoveKeyV112, type PitWorkbookBackwardThrowStateV112} from './pitWorkbookCombatV112';
import {getPitWorkbookMinePlacementV107, getPitWorkbookShurikenLaunchV107, projectPitWorkbookDeviceAnchorV107} from './pitWorkbookDeviceSourceV107';
import {PIT_WORKBOOK_COMBAT_RECIPE_V107, PIT_WORKBOOK_COMBAT_STATE_VERSION_V107, getPitWorkbookCombatMoveV107, isPitWorkbookCombatMoveV107, isPitWorkbookActionInputV107, isPitWorkbookDeviceMoveV107, PIT_WORKBOOK_DEVICES_V107, getPitWorkbookDevicePhaseV107, type PitWorkbookActionInputV107, type PitWorkbookDeviceStateV107, type PitWorkbookDeviceInventoryV107} from './pitWorkbookCombatV107';
import {PIT_WORKBOOK_COMBAT_RECIPE_V109, PIT_WORKBOOK_COMBAT_STATE_VERSION_V109, PIT_WORKBOOK_FORWARD_THROW_V109, PIT_WORKBOOK_THROW_LANDING_AGE_V109, isPitWorkbookThrowFighterV109, getPitWorkbookCombatMoveV109, getPitWorkbookThrowPositionV109, getPitWorkbookThrowActionFrameV109, type PitWorkbookThrowStateV109} from './pitWorkbookCombatV109';
import {getPitWorkbookSuperContactGeometryV106, getPitWorkbookSuperProjectileAnchorV106} from './pitWorkbookSuperSourceV106';
import {getPitWorkbookProjectileAnchorV106, projectPitWorkbookAnchorV106, getPitWorkbookShieldGeometryV106, projectPitWorkbookShieldV106} from './pitWorkbookProjectileSourceV106';
import {PIT_WORKBOOK_COMBAT_RECIPE_V106, PIT_WORKBOOK_COMBAT_STATE_VERSION_V106, isPitWorkbookCombatMoveV106, getPitWorkbookCombatMoveV106, isPitWorkbookProjectileV106, isPitWorkbookActionInputV106} from './pitWorkbookCombatV106';
import {freshPitWorkbookMotionV106, samplePitWorkbookMotionV106, resolvePitWorkbookMotionV106, validPitWorkbookMotionV106, type PitWorkbookMotionStateV106} from './pitWorkbookMotionV106';
import { PIT_WORKBOOK_COMBAT_RECIPE_V105, PIT_WORKBOOK_COMBAT_STATE_VERSION_V105, isPitWorkbookCombatMoveV105, getPitWorkbookCombatMoveV105 } from './pitWorkbookCombatV105';
import { PIT_WORKBOOK_NORMALS_RECIPE_V104, PIT_WORKBOOK_NORMALS_STATE_VERSION_V104, ownsPitWorkbookNormalsV104, isPitWorkbookNormalKeyV104, pitWorkbookNormalKeyV104, getPitWorkbookNormalV104, applyPitWorkbookNormalV104, type PitWorkbookNormalKeyV104 } from './pitWorkbookNormalsV104';
import { PIT_USER_FIGHTERS, getPitUserVariant, normalizePitUserVariant, type PitUserFighterId } from './pitUserRoster';
import { applyPitAuthoredMovesetV92, getPitAuthoredMovesetV92, PIT_AUTHORED_MOVESETS_V92, type PitAuthoredMovesetIdV92 } from './pitAuthoredMovesetsV92';
import { PIT_TRACKER_HOUND, PIT_TRACKER_LEGACY_COUNTER, PIT_TRACKER_GAUNTLET_ATTACK, isPitTrackerTechniqueRecipe, isPitHoundVariantId, type PitHoundVariantId, type PitTrackerTechniqueRecipe } from './pitCompanion';
import { PIT_FALCONER_LEGACY_DRONE, PIT_FALCONER_RECON_DRONE } from './pitFalconerDrone';
import { PIT_FERAL_GUIDED_BOLTS, PIT_FERAL_LEGACY_TRAP, pitFeralHasTargetingMask, type PitFeralBoltFlight } from './pitFeralBoltsV58';
import { getPitFeralNativeMuzzle, pitFeralLaunchSweepTouches, pitFeralUsesNativeLauncher } from './pitFeralMuzzleV59';
import { pitHasShoulderPlasma } from './pitEquipmentV57';
import { PIT_ORIGINAL_FIGHTERS_V56, type PitOriginalFighterIdV56 } from './pitOriginalFightersV56';
import { createPitStageJourney, finishPitStageJourneyFrame, validPitStageJourney, isPitStageJourneyForArena, type PitStageJourneyId, type PitStageJourneyState } from "./pitStageJourney";
import { PIT_EXPANSION_FIGHTERS, type PitExpansionFighterId } from "./pitRosterExpansion";
import { PIT_EXTENSION_ARENAS, PIT_EXTENSION_ARENA_IDS, type PitRuntimeArenaId } from "./pitArenaExtensions";
import {
  PIT_CHRONICLE_BOSSES,
  PIT_FIRST_EDITION_ARENAS,
  PIT_FIRST_EDITION_ARENA_IDS,
  PIT_FIRST_EDITION_FIGHTERS,
  PIT_FIRST_EDITION_FIGHTER_IDS,
  type PitFirstEditionCombatantId,
  type PitFirstEditionFighterId,
  type PitEditionTechniqueDefinition,
  type PitTechniqueStatusKind,
} from "./pitFirstEdition";

export const PIT_TICK_RATE = 60;
export const PIT_ROUND_SECONDS = 99;
export const PIT_ROUND_FRAMES = PIT_TICK_RATE * PIT_ROUND_SECONDS;
export const PIT_ROUND_TRANSITION_FRAMES = PIT_TICK_RATE * 2;
export const PIT_COMBO_RESET_FRAMES = 45;
export const PIT_MAX_COMBO_HITS = 6;
export const PIT_MAX_TECHNIQUE_EFFECTS = 8;
export const PIT_STATE_VERSION = 11;
/** Eight 60Hz reaction ticks after a grounded neutral/guard capture. */
export const PIT_THROW_TECH_WINDOW_FRAMES = 8;
export const PIT_THROW_TECH_RECOVERY_FRAMES = 12;
export const PIT_MAX_TRAQUE = 1_000;
export const PIT_ROUND_TRAQUE_CARRY_CAP = 500;
export const PIT_CLOAK_COST = 350;
export const PIT_RUPTURE_COST = PIT_MAX_TRAQUE;
export const PIT_INSTINCT_TRAQUE_BONUS = 200;
export const PIT_INSTINCT_FRAMES = 360;
export const PIT_CLOAK_STARTUP_FRAMES = 8;
export const PIT_CLOAK_ACTIVE_FRAMES = 180;
export const PIT_CLOAK_RECOVERY_FRAMES = 10;
export const PIT_CLOAK_COOLDOWN_FRAMES = 240;
export const PIT_RUPTURE_INVULNERABILITY_FRAMES = 20;
export const PIT_RUPTURE_BLOCKSTUN_FRAMES = 18;
export const PIT_RUPTURE_PUSHBACK = 96;
export const PIT_PRESSURE_GAIN_INTERVAL = 12;
export const PIT_PRESSURE_MIN_DISTANCE = 140;
export const PIT_PRESSURE_MAX_DISTANCE = 360;

export type PitFighterId = PitFirstEditionCombatantId | PitExpansionFighterId | PitUserFighterId | PitOriginalFighterIdV56 | PitCampaignRivalId;
export type PitPlayableFighterId = PitFirstEditionFighterId;
export type PitArenaId = PitRuntimeArenaId | PitDlcStageId;
export const PIT_PLAYABLE_FIGHTER_IDS = PIT_FIRST_EDITION_FIGHTER_IDS;
export const PIT_ARENA_IDS = [...PIT_FIRST_EDITION_ARENA_IDS, ...PIT_EXTENSION_ARENA_IDS, ...PIT_DLC_STAGE_IDS] as const;
export type PitAttackKind = "light" | "medium" | "heavy" | "technique";
export type PitHitLevel = "high" | "mid" | "low";
export type PitGuard = "high" | "low" | null;
export type PitCloakPhase = "inactive" | "startup" | "active" | "recovery";
export type PitCombatPhase =
  | "idle"
  | "startup"
  | "active"
  | "recovery"
  | "hitstun"
  | "blockstun"
  | "knockdown";
export type PitMatchPhase = "round" | "round-over" | "match-over";
export type PitCombatMode = "match" | "training";

export interface PitCombatRules {
  /** Opt-in archive technique; omitting it preserves Tracker's current hound. */
  trackerTechnique?: PitTrackerTechniqueRecipe;
  /** Optional, versioned source recipe. Historical duels omit this field. */
  normalMoves?: PitWorkbookRecipe;
  stageJourney?: PitStageJourneyId;
  mode: PitCombatMode;
}

export interface PitCombatOptions {
  trackerTechnique?: PitTrackerTechniqueRecipe;
  normalMoves?: PitWorkbookRecipe;
  /** Historical archives must opt out of newer equipment recipes. */
  movesets?: 'current' | 'legacy';
  houndVariantId?: PitHoundVariantId;
  variants?: readonly [string | null, string | null];
  stageJourney?: PitStageJourneyId;
  mode?: PitCombatMode;
  arenaId?: PitArenaId;
}

export interface PitAttackDefinition {
  kind: PitAttackKind;
  label: string;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitstun: number;
  blockstun: number;
  range: number;
  height: number;
  hitLevel: PitHitLevel;
  pushback: number;
  knockdown: boolean;
  antiAir: boolean;
  launchY: number;
}

export interface PitFighterDefinition {
  id: PitFighterId;
  name: string;
  epithet: string;
  maxHealth: number;
  walkSpeed: number;
  airSpeed: number;
  jumpSpeed: number;
  power: number;
  bodyWidth: number;
  bodyHeight: number;
  crouchHeight: number;
  canCloak?: boolean;
  palette: {
    primary: string;
    secondary: string;
    accent: string;
  };
  attacks: Record<PitAttackKind, PitAttackDefinition>;
  technique: PitEditionTechniqueDefinition;
}

export interface PitArenaDefinition {
  id: PitArenaId;
  name: string;
  setting: string;
  width: number;
  height: number;
  groundY: number;
  leftWall: number;
  rightWall: number;
  spawnX: readonly [number, number];
  competitiveHazards: false;
  palette: {
    sky: string;
    ground: string;
    accent: string;
  };
  layers: readonly {
    id: string;
    depth: "far" | "mid" | "near" | "foreground";
    parallax: number;
  }[];
}

export interface PitInput {
  left?: boolean;
  right?: boolean;
  down?: boolean;
  jump?: boolean;
  guardHigh?: boolean;
  guardLow?: boolean;
  attack?: PitAttackKind;
  throw?: boolean;
  resource?: boolean;
  /** Explicit accessible source command; reserved to the opt-in V105 recipe. */
  workbookAction?: PitWorkbookActionInputV107;
}

interface PitInputLatch {
  workbookAction?: PitWorkbookActionInputV107 | null;
  jump: boolean;
  attack: PitAttackKind | null;
  throw: boolean;
  resource: boolean;
}

export interface PitActionState {
  /** Source posture is owned by the action through landing and input changes. */
  normalMove?: PitWorkbookNormalKeyV104;
  workbookMove?: PitWorkbookCombatMoveKeyV112;
  kind: "attack" | "throw" | "equipment";
  attack: PitAttackKind | null;
  frame: number;
  connected: boolean;
  /** V10 default Feral: origin chosen when firing, held even after landing.
   * Absent before launch and in historical replay steppers. */
  feralLauncherOrigin?: 'native' | 'legacy';
  /** V14 source salve: one fixed acquisition, reserved IDs for23/25/27 releases. */
  /** A true unguarded opening owns its bounded follow-up; interruption deletes it. */
  workbookSuperV106?: {confirmedFrame: number; followupConnected: boolean};
  workbookVolleyV106?: {volleyId: number; targetX: number; targetY: number};
}

export interface PitTechniqueStatusState {
  kind: PitTechniqueStatusKind;
  sourceFighterId: PitFighterId;
  framesRemaining: number;
}

export type PitTechniqueEffectPhase = "arming" | "active" | "returning";

export interface PitTechniqueEffectState {
  id: number;
  ownerSlot: 0 | 1;
  techniqueId: string;
  x: number;
  y: number;
  direction: -1 | 1;
  age: number;
  phase: PitTechniqueEffectPhase;
  hitCount: number;
  rehitFrames: number;
  /** Feral's V9+ bolts carry immutable acquisition/flight data. */
  bolt?: PitFeralBoltFlight;
  /** Source attack retained after its BODY action completes; V14 only. */
  workbookMove?: 'S1' | 'S3' | 'SUPER';
}

export interface PitFighterState {
  /** Owned by Tracker alone and fixed for the entire duel. */
  trackerTechnique?: PitTrackerTechniqueRecipe;
  normalMovesRecipe?: PitWorkbookRecipe;
  workbookMotion?: PitWorkbookMotionStateV106;
  /** A single real device per round, present only on the explicit V15 recipe. */
  workbookDeviceV107?: PitWorkbookDeviceInventoryV107;
  slot: 0 | 1;
  definitionId: PitFighterId;
  /** Absent snapshots keep their historical shared recipe, including active actions. */
  movesetId?: PitAuthoredMovesetIdV92;
  /** Supplied static appearance; omitted for the legacy authored appearance. */
  variantId?: string;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  facing: -1 | 1;
  health: number;
  grounded: boolean;
  crouching: boolean;
  guard: PitGuard;
  phase: PitCombatPhase;
  action: PitActionState | null;
  stunFrames: number;
  knockdownFrames: number;
  wakeInvulnerabilityFrames: number;
  comboHitsReceived: number;
  comboLastHitFrame: number;
  roundsWon: number;
  traque: number;
  pressureFrames: number;
  ruptureUsedThisRound: boolean;
  survivalTriggeredThisRound: boolean;
  survivalInstinctFrames: number;
  cloakPhase: PitCloakPhase;
  cloakFramesRemaining: number;
  cloakCooldownFrames: number;
  techniqueStatus: PitTechniqueStatusState | null;
  inputLatch: PitInputLatch;
}

export interface PitRoundResult {
  round: number;
  reason: "ko" | "double-ko" | "timeout" | "draw";
  winnerId: PitFighterId | null;
  frame: number;
}

export type PitCombatEvent =
  | {type:'workbook-device-v107'; frame:number; fighterId:PitFighterId; deviceId:number; kind:'mine'|'shuriken'; event:'placed'|'launched'|'armed'|'destroyed'|'expired'|'detonated'|'consumed'; x:number; y:number}
  | { type: "stage-transfer"; frame: number; from: "sas"; to: "court"; exitSide: -1 | 1; attackerId: PitFighterId; defenderId: PitFighterId }
  | { type: "round-start"; frame: number; round: number }
  | { type: "attack-start"; frame: number; fighterId: PitFighterId; attack: PitAttackKind }
  | { type: "throw-start"; frame: number; fighterId: PitFighterId }
  | { type: "throw-caught"; frame: number; attackerId: PitFighterId; defenderId: PitFighterId }
  | { type: "throw-tech"; frame: number; attackerId: PitFighterId; defenderId: PitFighterId; sourceAction?: 'TH_B' }
  | { type: "hit"; frame: number; attackerId: PitFighterId; defenderId: PitFighterId; attack: PitAttackKind | "throw"; damage: number; combo: number; antiAir: boolean }
  | { type: "block"; frame: number; attackerId: PitFighterId; defenderId: PitFighterId; attack: PitAttackKind; damage: number }
  | { type: "traque-gain"; frame: number; fighterId: PitFighterId; amount: number; source: "damage" | "guard" | "pressure" | "instinct" }
  | { type: "rupture"; frame: number; fighterId: PitFighterId; attackerId: PitFighterId }
  | { type: "survival-instinct"; frame: number; fighterId: PitFighterId }
  | { type: "cloak-start"; frame: number; fighterId: PitFighterId }
  | { type: "cloak-end"; frame: number; fighterId: PitFighterId; reason: "expired" | "action" | "hit" | "rupture" | "tracked" }
  | { type: "combo-break"; frame: number; fighterId: PitFighterId }
  | { type: "round-end"; frame: number; result: PitRoundResult }
  | { type: "match-end"; frame: number; winnerId: PitFighterId };

export interface PitPendingThrow {
  attackerSlot: 0 | 1;
  capturedFrame: number;
  framesRemaining: number;
}

export interface PitCombatState {
  version: typeof PIT_STATE_VERSION | typeof PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 | typeof PIT_WORKBOOK_COMBAT_STATE_VERSION_V112;
  tickRate: typeof PIT_TICK_RATE;
  frame: number;
  phase: PitMatchPhase;
  round: number;
  roundFramesRemaining: number;
  transitionFramesRemaining: number;
  arenaId: PitArenaDefinition["id"];
  rules: PitCombatRules;
  stageJourney?: PitStageJourneyState;
  /** Optional training props; absent historical snapshots keep their neutral cave. */
  badlandsDestructionV1?: PitBadlandsDestructionV1;
  houndVariantId?: PitHoundVariantId;
  fighters: [PitFighterState, PitFighterState];
  techniqueEffects: PitTechniqueEffectState[];
  workbookDevicesV107?: PitWorkbookDeviceStateV107[];
  pendingThrow: PitPendingThrow | null;
  /** V16/V17 forward pair: two real actors, a bounded tech pause and a continuous throw.
   * Historical state shapes omit the field entirely. */
  sourceThrowV109?: PitWorkbookThrowStateV109 | null;
  /** V17 only: separately versioned backward capture, never synthesized from TH_F. */
  sourceThrowV112?: PitWorkbookBackwardThrowStateV112 | null;
  nextTechniqueEffectId: number;
  lastRoundResult: PitRoundResult | null;
  matchWinnerId: PitFighterId | null;
  events: PitCombatEvent[];
}

export interface PitBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PitFighterBoxes {
  pushbox: PitBox;
  hurtbox: PitBox;
  hitbox: PitBox | null;
}

const CONTENT_FIGHTERS = {
  ...PIT_FIRST_EDITION_FIGHTERS,
  ...PIT_CHRONICLE_BOSSES,
  ...PIT_EXPANSION_FIGHTERS,
  ...PIT_ORIGINAL_FIGHTERS_V56,
  ...PIT_USER_FIGHTERS,
  ...PIT_CAMPAIGN_RIVAL_FIGHTERS,
};

export const PIT_FIGHTERS: Record<PitFighterId, PitFighterDefinition> =
  Object.fromEntries(
    Object.entries(CONTENT_FIGHTERS).map(([id, definition]) => [
      id,
      {
        id: definition.id,
        name: definition.name,
        epithet: definition.epithet,
        maxHealth: definition.maxHealth,
        walkSpeed: definition.walkSpeed,
        airSpeed: definition.airSpeed,
        jumpSpeed: definition.jumpSpeed,
        power: definition.power,
        bodyWidth: definition.bodyWidth,
        bodyHeight: definition.bodyHeight,
        crouchHeight: definition.crouchHeight,
        ...('canCloak' in definition ? { canCloak: definition.canCloak !== false } : {}),
        palette: { ...definition.palette },
        attacks: {
          light: { ...definition.attacks.light },
          medium: { ...definition.attacks.medium },
          heavy: { ...definition.attacks.heavy },
          technique: { ...definition.attacks.technique },
        },
        technique: { ...definition.technique },
      },
    ]),
  ) as Record<PitFighterId, PitFighterDefinition>;

const AUTHORED_FIGHTERS_V92 = Object.fromEntries(Object.values(PIT_AUTHORED_MOVESETS_V92).map(profile =>
  [profile.id, applyPitAuthoredMovesetV92(PIT_FIGHTERS[profile.fighterId], profile.id)])) as Record<PitAuthoredMovesetIdV92, PitFighterDefinition>;

const TRACKER_GAUNTLET_FIGHTER: PitFighterDefinition = {
  ...PIT_FIGHTERS.tracker,
  attacks: { ...PIT_FIGHTERS.tracker.attacks, technique: PIT_TRACKER_GAUNTLET_ATTACK },
  technique: PIT_TRACKER_LEGACY_COUNTER,
};

/** Resolve the recipe owned by this snapshot, never a costume or old replay by name alone. */
export function getPitCombatFighterDefinition(fighter: Pick<PitFighterState, 'definitionId' | 'variantId' | 'movesetId' | 'trackerTechnique'>): PitFighterDefinition {
  if (fighter.definitionId === 'tracker' && isPitTrackerTechniqueRecipe(fighter.trackerTechnique)) return TRACKER_GAUNTLET_FIGHTER;
  const profile = fighter.movesetId ? PIT_AUTHORED_MOVESETS_V92[fighter.movesetId] : null;
  return profile && profile.fighterId === fighter.definitionId && typeof fighter.variantId === 'string' &&
    profile.variantIds.includes(fighter.variantId) ? AUTHORED_FIGHTERS_V92[profile.id] : PIT_FIGHTERS[fighter.definitionId];
}

function getPitWorkbookSourceMove(fighter: Pick<PitFighterState, 'definitionId' | 'normalMovesRecipe'>, key: unknown) {
  return fighter.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V112 ? getPitWorkbookCombatMoveV112(fighter.definitionId, key) : fighter.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V109 ? getPitWorkbookCombatMoveV109(fighter.definitionId, key) : fighter.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V107 ? getPitWorkbookCombatMoveV107(fighter.definitionId, key) : getPitWorkbookCombatMoveV106(fighter.definitionId, key);
}

/** The latched source normal owns its timing, guard height and base damage. */
export function getPitCombatAttackDefinition(
  fighter: Pick<PitFighterState, 'definitionId' | 'variantId' | 'movesetId' | 'trackerTechnique' | 'normalMovesRecipe' | 'action'>,
  attack: PitAttackKind,
  action: PitActionState | null = fighter.action,
): PitAttackDefinition {
  const base = getPitCombatFighterDefinition(fighter).attacks[attack];
  const workbook = action?.attack === attack ? usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe)
    ? getPitWorkbookSourceMove(fighter, action.workbookMove) : fighter.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V105
    ? getPitWorkbookCombatMoveV105(fighter.definitionId, action.workbookMove) : undefined : undefined;
  if (workbook && workbook.key !== 'EQUIP') return {
    ...base, label: workbook.label, startup: workbook.startup, active: workbook.active, recovery: workbook.recovery,
    damage: workbook.key === 'SUPER' ? fighter.definitionId === 'feral-hunter' ? 40 : action?.frame !== undefined && action.frame >= 40 ? 200 : 80 : workbook.damage, chipDamage: 0, hitLevel: usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) && fighter.definitionId === 'scar' && workbook.key === 'S3' ? 'high' : 'mid', antiAir: false, knockdown: false, launchY: 0,
    // Contact geometry/stun are explicit Pit adaptations, not pixel data from the workbook.
    range: workbook.key === 'S1' ? 146 : workbook.key === 'S3' ? 112 : 92,
    height: 66, hitstun: workbook.key === 'SUPER' ? 48 : 27, blockstun: 18, pushback: workbook.key === 'SUPER' ? 0 : 24,
  };
  const source = isPitWorkbookRecipe(fighter.normalMovesRecipe) &&
    ownsPitWorkbookNormalsV104(fighter.definitionId, fighter.variantId) && action?.attack === attack
    ? getPitWorkbookNormalV104(fighter.definitionId, action.normalMove) : undefined;
  return source?.attack === attack ? applyPitWorkbookNormalV104(base, source) : base;
}
function beginPitAttack(fighter: PitFighterState, attack: PitAttackKind, input: PitInput): PitActionState {
  if (isPitWorkbookRecipe(fighter.normalMovesRecipe)) fighter.crouching = fighter.grounded && Boolean(input.down);
  const forward = fighter.facing === 1 ? input.right && !input.left : input.left && !input.right;
  if ((fighter.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V105 || usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe)) && fighter.grounded && !fighter.crouching && attack === 'medium' && forward) {
    return { kind: 'attack', attack, frame: 0, connected: false, workbookMove: '6M' };
  }
  const key = isPitWorkbookRecipe(fighter.normalMovesRecipe)
    ? pitWorkbookNormalKeyV104(attack, fighter.grounded, fighter.crouching) : undefined;
  return { kind: 'attack', attack, frame: 0, connected: false, ...(key ? {normalMove: key} : {}) };
}

/** A zero-active equipment action uses source deadlines without creating an attack. */
export function getPitCombatActionTimingV105(fighter: PitFighterState, action = fighter.action): {startup: number; active: number; recovery: number} | null {
  if (!action?.workbookMove) return null;
  const move = usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) ? getPitWorkbookSourceMove(fighter, action.workbookMove) : fighter.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V105 ? getPitWorkbookCombatMoveV105(fighter.definitionId, action.workbookMove) : undefined;
  return move ? {startup: move.startup, active: move.active, recovery: move.recovery} : null;
}

export const getPitCombatActionTimingV106 = getPitCombatActionTimingV105;

/** Selection uses the recipe a newly created duel would receive. */
export function getPitCurrentFighterDefinition(fighterId: PitFighterId, variantId?: string | null, trackerTechnique?: PitTrackerTechniqueRecipe): PitFighterDefinition {
  const variant = normalizePitUserVariant(fighterId, variantId);
  const profile = getPitAuthoredMovesetV92(fighterId, variant);
  return getPitCombatFighterDefinition({ definitionId: fighterId, variantId: variant, movesetId: profile?.id, trackerTechnique });
}

export const PIT_ARENAS: Record<PitArenaId, PitArenaDefinition> =
  Object.fromEntries(
    Object.entries({ ...PIT_FIRST_EDITION_ARENAS, ...PIT_EXTENSION_ARENAS, ...PIT_DLC_ARENAS }).map(([id, arena]) => [
      id,
      {
        ...arena,
        id: arena.id,
        palette: { ...arena.palette },
        layers: arena.layers.map((layer) => ({ ...layer })),
      },
    ]),
  ) as unknown as Record<PitArenaId, PitArenaDefinition>;

/** Backward-compatible alias for the original vertical-slice arena. */
export const PIT_ARENA = PIT_ARENAS["the-pit"];

const THROW_STARTUP = 7;
const THROW_ACTIVE = 2;
const THROW_RECOVERY = 21;
const THROW_RANGE = 58;
const THROW_DAMAGE = 105;
const GRAVITY = 0.72;
const MAX_FALL_SPEED = 15;

function latchFromInput(input: PitInput = {}, recipe?: PitWorkbookRecipe): PitInputLatch {
  return {
    jump: Boolean(input.jump),
    attack: input.attack ?? null,
    throw: Boolean(input.throw),
    resource: Boolean(input.resource),
    ...((recipe === PIT_WORKBOOK_COMBAT_RECIPE_V105 || usesPitWorkbookMechanicsV106(recipe)) ? {workbookAction: input.workbookAction ?? null} : {}),
  };
}

function freshFighter(
  slot: 0 | 1,
  id: PitFighterId,
  roundsWon = 0,
  inputLatch: PitInputLatch = latchFromInput(),
  traque = 0,
  variantId?: string | null,
  movesetId?: PitAuthoredMovesetIdV92,
  normalMovesRecipe?: PitWorkbookRecipe,
  trackerTechnique?: PitTrackerTechniqueRecipe,
): PitFighterState {
  const definition = PIT_FIGHTERS[id];
  const ownedRecipe = ownsPitWorkbookNormalsV104(id, normalizePitUserVariant(id, variantId)) ? normalMovesRecipe : undefined;
  return {
    slot,
    ...(usesPitWorkbookDevicesV109(ownedRecipe) ? {workbookDeviceV107: {item:id === 'scar' ? 'shuriken' as const : 'mine' as const,status:'ready' as const,effectId:null}} : {}),
    ...(usesPitWorkbookMechanicsV106(ownedRecipe) ? {workbookMotion: freshPitWorkbookMotionV106(slot === 0 ? 1 : -1)} : {}),
    definitionId: id,
    ...(id === 'tracker' && trackerTechnique ? { trackerTechnique } : {}),
    ...(movesetId ? { movesetId } : {}),
    ...(normalMovesRecipe && ownsPitWorkbookNormalsV104(id, normalizePitUserVariant(id, variantId)) ? {normalMovesRecipe} : {}),
    ...(normalizePitUserVariant(id, variantId) ? { variantId: normalizePitUserVariant(id, variantId) } : {}),
    x: PIT_ARENA.spawnX[slot],
    y: 0,
    velocityX: 0,
    velocityY: 0,
    facing: slot === 0 ? 1 : -1,
    health: definition.maxHealth,
    grounded: true,
    crouching: false,
    guard: null,
    phase: "idle",
    action: null,
    stunFrames: 0,
    knockdownFrames: 0,
    wakeInvulnerabilityFrames: 0,
    comboHitsReceived: 0,
    comboLastHitFrame: -PIT_COMBO_RESET_FRAMES,
    roundsWon,
    traque: Math.max(0, Math.min(PIT_MAX_TRAQUE, Math.round(traque))),
    pressureFrames: 0,
    ruptureUsedThisRound: false,
    survivalTriggeredThisRound: false,
    survivalInstinctFrames: 0,
    cloakPhase: "inactive",
    cloakFramesRemaining: 0,
    cloakCooldownFrames: 0,
    techniqueStatus: null,
    inputLatch: { ...inputLatch, ...((ownedRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V105 || usesPitWorkbookMechanicsV106(ownedRecipe)) ? {workbookAction: inputLatch.workbookAction ?? null} : {}) },
  };
}

export function createPitCombatState(
  leftId: PitFighterId = "jungle-hunter",
  rightId: PitFighterId = "berserker",
  options: PitCombatOptions = {},
): PitCombatState {
  if (
    leftId === rightId ||
    !Object.hasOwn(PIT_FIGHTERS, leftId) ||
    !Object.hasOwn(PIT_FIGHTERS, rightId)
  ) {
    throw new Error("THE PIT requires two distinct registered combatants.");
  }
  if (options.mode !== undefined && options.mode !== "match" && options.mode !== "training") {
    throw new Error("THE PIT requires a valid combat mode.");
  }
  if (options.normalMoves !== undefined && (!isPitWorkbookRecipe(options.normalMoves) ||
    !([leftId, rightId] as const).some((id, slot) => ownsPitWorkbookNormalsV104(id, normalizePitUserVariant(id, options.variants?.[slot]))))) {
    throw new Error('THE PIT requires an eligible BODY fighter and a known normal recipe.');
  }
  if (usesPitWorkbookForwardThrowV112(options.normalMoves) &&
    (![leftId, rightId].every(isPitWorkbookThrowFighterV109) || options.variants?.some(Boolean))) {
    throw new Error('V109 forward throws require the two independently drawn, unvaried Feral and Scar partners.');
  }
  if (options.movesets !== undefined && options.movesets !== 'current' && options.movesets !== 'legacy') {
    throw new Error('THE PIT requires a valid moveset version.');
  }
  if (options.trackerTechnique !== undefined && (!isPitTrackerTechniqueRecipe(options.trackerTechnique) ||
    (leftId !== 'tracker' && rightId !== 'tracker'))) {
    throw new Error('THE PIT requires Tracker and an explicit current-engine gauntlet recipe.');
  }
  const arenaId = options.arenaId ?? PIT_ARENA.id;
  if (!Object.hasOwn(PIT_ARENAS, arenaId)) {
    throw new Error("THE PIT requires a registered arena.");
  }
  if (options.stageJourney !== undefined && !isPitStageJourneyForArena(options.stageJourney, arenaId)) {
    throw new Error("THE PIT requires a registered stage journey for this arena.");
  }
  if (options.houndVariantId !== undefined && (!isPitHoundVariantId(options.houndVariantId) || (leftId !== 'tracker' && rightId !== 'tracker'))) {
    throw new Error('THE PIT requires a registered Tracker hound appearance.');
  }
  return {
    version: options.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V112 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 : options.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V109 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 : options.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V107 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 : options.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V106 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 : options.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V105 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 : options.normalMoves ? PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 : PIT_STATE_VERSION,
    tickRate: PIT_TICK_RATE,
    frame: 0,
    phase: "round",
    round: 1,
    roundFramesRemaining: PIT_ROUND_FRAMES,
    transitionFramesRemaining: 0,
    arenaId,
    rules: { mode: options.mode ?? "match", ...(options.stageJourney ? { stageJourney: options.stageJourney } : {}), ...(options.normalMoves ? {normalMoves: options.normalMoves} : {}), ...(options.trackerTechnique ? { trackerTechnique: options.trackerTechnique } : {}) },
    ...(arenaId === BADLANDS_CRYSTAL_ARENA_V1 && options.mode === 'training' ? { badlandsDestructionV1: createPitBadlandsDestructionV1() } : {}),
    ...(options.stageJourney ? { stageJourney: createPitStageJourney(options.stageJourney) } : {}),
    ...(options.houndVariantId ? { houndVariantId: options.houndVariantId } : {}),
    fighters: ([leftId, rightId] as const).map((id, slot) => freshFighter(slot as 0 | 1, id, 0,
      latchFromInput(), 0, options.variants?.[slot], options.movesets === 'legacy' ? undefined :
        getPitAuthoredMovesetV92(id, normalizePitUserVariant(id, options.variants?.[slot]))?.id, options.normalMoves, options.trackerTechnique)) as [PitFighterState, PitFighterState],
    techniqueEffects: [],
    ...(usesPitWorkbookDevicesV109(options.normalMoves) ? {workbookDevicesV107: []} : {}),
    ...(usesPitWorkbookForwardThrowV112(options.normalMoves) ? {sourceThrowV109: null} : {}),
    ...(options.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V112 ? {sourceThrowV112: null} : {}),
    pendingThrow: null,
    nextTechniqueEffectId: 1,
    lastRoundResult: null,
    matchWinnerId: null,
    events: [{ type: "round-start", frame: 0, round: 1 }],
  };
}

function cloneFighter(fighter: PitFighterState): PitFighterState {
  return {
    ...fighter,
    action: fighter.action ? { ...fighter.action, ...(fighter.action.workbookSuperV106 ? {workbookSuperV106: {...fighter.action.workbookSuperV106}} : {}), ...(fighter.action.workbookVolleyV106 ? {workbookVolleyV106: {...fighter.action.workbookVolleyV106}} : {}) } : null,
    ...(fighter.workbookDeviceV107 ? {workbookDeviceV107: {...fighter.workbookDeviceV107}} : {}),
    ...(fighter.workbookMotion ? {workbookMotion: {facing: fighter.workbookMotion.facing, held: fighter.workbookMotion.held, steps: fighter.workbookMotion.steps.map(step => ({...step}))}} : {}),
    techniqueStatus: fighter.techniqueStatus ? { ...fighter.techniqueStatus } : null,
    inputLatch: { ...fighter.inputLatch },
  };
}

function cloneState(state: PitCombatState): PitCombatState {
  return {
    ...state,
    rules: { ...state.rules },
    ...(state.stageJourney ? { stageJourney: { ...state.stageJourney } } : {}),
    ...(state.badlandsDestructionV1 ? { badlandsDestructionV1: clonePitBadlandsDestructionV1(state.badlandsDestructionV1) } : {}),
    fighters: [cloneFighter(state.fighters[0]), cloneFighter(state.fighters[1])],
    techniqueEffects: state.techniqueEffects.map((effect) => ({ ...effect })),
    ...(state.workbookDevicesV107 ? {workbookDevicesV107: state.workbookDevicesV107.map(device => ({...device}))} : {}),
    pendingThrow: state.pendingThrow ? { ...state.pendingThrow } : null,
    ...(state.sourceThrowV109 !== undefined ? {sourceThrowV109: state.sourceThrowV109 ? {...state.sourceThrowV109} : null} : {}),
    ...(state.sourceThrowV112 !== undefined ? {sourceThrowV112: state.sourceThrowV112 ? {...state.sourceThrowV112} : null} : {}),
    lastRoundResult: state.lastRoundResult ? { ...state.lastRoundResult } : null,
    events: [],
  };
}

function actionDuration(actionState: PitActionState, fighter: PitFighterState): number {
  if (actionState.kind === "throw" && actionState.workbookMove !== 'TH_F' && actionState.workbookMove !== 'TH_B') return THROW_STARTUP + THROW_ACTIVE + THROW_RECOVERY;
  const definition = getPitCombatActionTimingV105(fighter, actionState) ?? getPitCombatAttackDefinition(fighter, actionState.attack as PitAttackKind, actionState);
  return definition.startup + definition.active + definition.recovery;
}

function phaseForAction(actionState: PitActionState, fighter: PitFighterState): PitCombatPhase {
  if (actionState.kind === "throw" && actionState.workbookMove !== 'TH_F' && actionState.workbookMove !== 'TH_B') {
    if (actionState.frame < THROW_STARTUP) return "startup";
    if (actionState.frame < THROW_STARTUP + THROW_ACTIVE) return "active";
    return "recovery";
  }
  const move = getPitCombatActionTimingV105(fighter, actionState) ?? getPitCombatAttackDefinition(fighter, actionState.attack as PitAttackKind, actionState);
  if (actionState.frame < move.startup) return "startup";
  if (actionState.frame < move.startup + move.active) return "active";
  return "recovery";
}

function isPressed<T>(current: T | undefined, previous: T | null): boolean {
  return current !== undefined && current !== null && current !== previous;
}

function minFighterX(fighter: PitFighterState): number {
  return PIT_ARENA.leftWall + getPitCombatFighterDefinition(fighter).bodyWidth / 2;
}

function maxFighterX(fighter: PitFighterState): number {
  return PIT_ARENA.rightWall - getPitCombatFighterDefinition(fighter).bodyWidth / 2;
}

function clampFighterX(fighter: PitFighterState, x: number): number {
  return Math.max(minFighterX(fighter), Math.min(maxFighterX(fighter), x));
}

function addTraque(
  state: PitCombatState,
  fighter: PitFighterState,
  requestedAmount: number,
  source: "damage" | "guard" | "pressure" | "instinct",
): number {
  const amount = Math.max(0, Math.min(Math.round(requestedAmount), PIT_MAX_TRAQUE - fighter.traque));
  if (amount === 0) return 0;
  fighter.traque += amount;
  state.events.push({
    type: "traque-gain",
    frame: state.frame,
    fighterId: fighter.definitionId,
    amount,
    source,
  });
  return amount;
}

function startCloak(state: PitCombatState, fighter: PitFighterState): void {
  if (getPitCombatFighterDefinition(fighter).canCloak === false) return;
  fighter.traque -= PIT_CLOAK_COST;
  fighter.cloakPhase = "startup";
  fighter.cloakFramesRemaining = PIT_CLOAK_STARTUP_FRAMES;
  fighter.guard = null;
  fighter.crouching = false;
  state.events.push({ type: "cloak-start", frame: state.frame, fighterId: fighter.definitionId });
}

function endCloak(
  state: PitCombatState,
  fighter: PitFighterState,
  reason: "expired" | "action" | "hit" | "rupture" | "tracked",
  useRecovery: boolean,
): void {
  if (fighter.cloakPhase === "inactive") return;
  if (fighter.cloakPhase === "recovery") {
    if (!useRecovery) {
      fighter.cloakPhase = "inactive";
      fighter.cloakFramesRemaining = 0;
      fighter.cloakCooldownFrames = PIT_CLOAK_COOLDOWN_FRAMES;
    }
    return;
  }
  fighter.cloakPhase = useRecovery ? "recovery" : "inactive";
  fighter.cloakFramesRemaining = useRecovery ? PIT_CLOAK_RECOVERY_FRAMES : 0;
  if (!useRecovery) fighter.cloakCooldownFrames = PIT_CLOAK_COOLDOWN_FRAMES;
  state.events.push({ type: "cloak-end", frame: state.frame, fighterId: fighter.definitionId, reason });
}

function advanceCloakTimer(state: PitCombatState, fighter: PitFighterState): void {
  if (fighter.cloakPhase === "inactive") {
    fighter.cloakCooldownFrames = Math.max(0, fighter.cloakCooldownFrames - 1);
    return;
  }
  fighter.cloakFramesRemaining = Math.max(0, fighter.cloakFramesRemaining - 1);
  if (fighter.cloakFramesRemaining > 0) return;
  if (fighter.cloakPhase === "startup") {
    fighter.cloakPhase = "active";
    fighter.cloakFramesRemaining = PIT_CLOAK_ACTIVE_FRAMES;
  } else if (fighter.cloakPhase === "active") {
    endCloak(state, fighter, "expired", true);
  } else {
    fighter.cloakPhase = "inactive";
    fighter.cloakFramesRemaining = 0;
    fighter.cloakCooldownFrames = PIT_CLOAK_COOLDOWN_FRAMES;
  }
}

function techniqueStatusDefinition(
  fighter: PitFighterState,
): PitEditionTechniqueDefinition | null {
  if (!fighter.techniqueStatus) return null;
  const source = PIT_FIGHTERS[fighter.techniqueStatus.sourceFighterId];
  if (source.id === 'feral-hunter' && fighter.techniqueStatus.kind === 'pinned') return PIT_FERAL_LEGACY_TRAP;
  return source.technique.status === fighter.techniqueStatus.kind ? source.technique : null;
}

function advanceTechniqueStatuses(state: PitCombatState): void {
  for (const fighter of state.fighters) {
    if (!fighter.techniqueStatus) continue;
    fighter.techniqueStatus.framesRemaining = Math.max(
      0,
      fighter.techniqueStatus.framesRemaining - 1,
    );
    if (fighter.techniqueStatus.framesRemaining === 0) fighter.techniqueStatus = null;
  }
}

function updateFighter(
  state: PitCombatState,
  fighter: PitFighterState,
  opponent: PitFighterState,
  input: PitInput,
): void {
  const definition = getPitCombatFighterDefinition(fighter);
  const statusDefinition = techniqueStatusDefinition(fighter);
  const v106 = usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe);
  if (v106) fighter.workbookMotion = samplePitWorkbookMotionV106(fighter.workbookMotion ?? freshPitWorkbookMotionV106(fighter.facing), input, fighter.facing, state.frame,
    fighter.grounded && fighter.health > 0 && fighter.phase === 'idle' && fighter.action === null && !input.guardHigh && !input.guardLow && !input.jump);
  const motion = v106 && input.attack === 'technique' && fighter.inputLatch.attack !== 'technique' && fighter.workbookMotion
    ? resolvePitWorkbookMotionV106(fighter.workbookMotion, state.frame) : null;
  const v107 = usesPitWorkbookDevicesV109(fighter.normalMovesRecipe);
  const motionAction = v107 && motion === '22' && fighter.definitionId === 'feral-hunter' ? 'mine' : v107 && motion === '214' && fighter.definitionId === 'scar' ? 'shuriken' : motion === '236236' ? 'super' : motion === '236' ? (fighter.definitionId === 'scar' ? 'contact' : 'projectile') : motion === '623' ? (fighter.definitionId === 'scar' ? 'projectile' : 'contact') : motion === '214' && fighter.definitionId === 'feral-hunter' ? 'shield' : motion === '22' && fighter.definitionId === 'scar' ? 'counter' : undefined;
  const requestedWorkbookAction = v106 ? input.workbookAction ?? motionAction : input.workbookAction;
  if (v106 && (input.workbookAction || input.attack)) fighter.workbookMotion = freshPitWorkbookMotionV106(fighter.facing);
  const jumpPressed = Boolean(input.jump) && !fighter.inputLatch.jump;
  const throwPressed = Boolean(input.throw) && !fighter.inputLatch.throw;
  const attackPressed = isPressed(input.attack, fighter.inputLatch.attack) &&
    (input.attack !== 'technique' || !v106 && pitHasShoulderPlasma(fighter.definitionId, fighter.variantId));
  const workbookPressed = (v106 ? (v107 ? isPitWorkbookActionInputV107(requestedWorkbookAction) : isPitWorkbookActionInputV106(requestedWorkbookAction)) : fighter.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V105 &&
    (requestedWorkbookAction === 'equipment' || requestedWorkbookAction === 'contact' || requestedWorkbookAction === 'counter')) &&
    (motionAction !== undefined || requestedWorkbookAction !== fighter.inputLatch.workbookAction);
  const resourcePressed = Boolean(input.resource) && !fighter.inputLatch.resource;

  advanceCloakTimer(state, fighter);
  if (
    fighter.cloakPhase === "active" &&
    (attackPressed || workbookPressed || throwPressed || Boolean(input.guardHigh) || Boolean(input.guardLow))
  ) {
    endCloak(state, fighter, "action", true);
  }

  const requestsAnotherAction =
    workbookPressed || attackPressed ||
    throwPressed ||
    Boolean(input.guardHigh) ||
    Boolean(input.guardLow) ||
    jumpPressed ||
    Boolean(input.down);
  if (
    resourcePressed &&
    !requestsAnotherAction &&
    fighter.health > 0 &&
    fighter.phase === "idle" &&
    fighter.action === null &&
    fighter.grounded &&
    fighter.guard === null &&
    fighter.cloakPhase === "inactive" &&
    fighter.cloakCooldownFrames === 0 &&
    fighter.traque >= PIT_CLOAK_COST &&
    statusDefinition?.cloakLocked !== true
  ) {
    startCloak(state, fighter);
  }

  if (fighter.wakeInvulnerabilityFrames > 0) fighter.wakeInvulnerabilityFrames -= 1;
  if (state.frame - fighter.comboLastHitFrame > PIT_COMBO_RESET_FRAMES && fighter.phase === "idle") {
    fighter.comboHitsReceived = 0;
  }

  if (fighter.cloakPhase === "startup" && fighter.phase === "idle" && fighter.action === null) {
    const direction = Number(Boolean(input.right)) - Number(Boolean(input.left));
    const speedMultiplier = fighter.survivalInstinctFrames > 0 ? 1.08 : 1;
    fighter.velocityX = direction * definition.walkSpeed * 0.5 * speedMultiplier;
    fighter.guard = null;
    fighter.crouching = false;
  } else if (fighter.phase === "hitstun" || fighter.phase === "blockstun") {
    fighter.stunFrames = Math.max(0, fighter.stunFrames - 1);
    fighter.velocityX *= 0.82;
    if (fighter.stunFrames === 0) {
      fighter.phase = "idle";
      fighter.comboHitsReceived = 0;
    }
  } else if (fighter.phase === "knockdown") {
    fighter.knockdownFrames = Math.max(0, fighter.knockdownFrames - 1);
    fighter.velocityX *= 0.9;
    if (fighter.knockdownFrames === 0) {
      if (state.rules.mode === "training" && fighter.health === 0) {
        Object.assign(
          fighter,
          freshFighter(fighter.slot, fighter.definitionId, 0, latchFromInput(input, fighter.normalMovesRecipe), 0, fighter.variantId, fighter.movesetId, fighter.normalMovesRecipe, fighter.trackerTechnique),
        );
      } else {
        fighter.phase = "idle";
        fighter.wakeInvulnerabilityFrames = Math.max(fighter.wakeInvulnerabilityFrames, 24);
        fighter.comboHitsReceived = 0;
      }
    }
  } else if (fighter.action) {
    fighter.action.frame += 1;
    if (fighter.action.frame >= actionDuration(fighter.action, fighter)) {
      fighter.action = null;
      fighter.phase = "idle";
    } else {
      fighter.phase = phaseForAction(fighter.action, fighter);
      if (fighter.action.workbookMove === '6M') fighter.velocityX = fighter.action.frame < 17 ? fighter.facing * 1.6 : 0;
      // A connected strike may link into a newly pressed attack during its
      // remaining active or recovery frames. Whiffs and throws keep full recovery.
      if (
        (fighter.phase === "active" || fighter.phase === "recovery") &&
        fighter.action.kind === "attack" &&
        fighter.action.connected &&
        fighter.action.workbookMove !== 'SUPER' &&
        attackPressed &&
        input.attack
      ) {
        fighter.action = beginPitAttack(fighter, input.attack, input);
        fighter.phase = "startup";
        fighter.velocityX = fighter.action.workbookMove === '6M' ? fighter.facing * 1.6 : 0;
        state.events.push({
          type: "attack-start",
          frame: state.frame,
          fighterId: fighter.definitionId,
          attack: input.attack,
        });
      }
    }
  } else {
    fighter.crouching = Boolean(input.down) && fighter.grounded;
    fighter.guard = fighter.grounded
      ? input.guardLow || (fighter.crouching && input.guardHigh)
        ? "low"
        : input.guardHigh
          ? "high"
          : null
      : null;

    const direction = Number(Boolean(input.right)) - Number(Boolean(input.left));
    const instinctSpeed = fighter.survivalInstinctFrames > 0 ? 1.08 : 1;
    const cloakSpeed = fighter.cloakPhase === "active" ? 1.12 : 1;
    const statusSpeed = statusDefinition?.movementScale ?? 1;
    const speed =
      (fighter.grounded ? definition.walkSpeed : definition.airSpeed) *
      instinctSpeed *
      cloakSpeed *
      statusSpeed;
    fighter.velocityX = direction * (fighter.crouching ? speed * 0.42 : speed);

    if (
      jumpPressed &&
      fighter.grounded &&
      fighter.guard === null &&
      statusDefinition?.jumpLocked !== true
    ) {
      fighter.grounded = false;
      fighter.crouching = false;
      fighter.velocityY = definition.jumpSpeed;
    }

    if (fighter.guard === null && workbookPressed && fighter.grounded && (!fighter.crouching || motionAction !== undefined)) {
      const key = requestedWorkbookAction === 'mine' && fighter.definitionId === 'feral-hunter' ? 'S4' : requestedWorkbookAction === 'shuriken' && fighter.definitionId === 'scar' ? 'S2' : requestedWorkbookAction === 'super' ? 'SUPER' : requestedWorkbookAction === 'equipment' ? 'EQUIP' : requestedWorkbookAction === 'counter' ? 'S4' : requestedWorkbookAction === 'shield' ? 'S2' : requestedWorkbookAction === 'projectile' ? (fighter.definitionId === 'scar' ? 'S3' : 'S1') : fighter.definitionId === 'scar' ? 'S1' : 'S3';
      const move = v106 ? getPitWorkbookSourceMove(fighter, key) : getPitWorkbookCombatMoveV105(fighter.definitionId, key);
      const cost = move ? move.costPercent * PIT_MAX_TRAQUE / 100 : Infinity;
      const deviceKind = v107 && isPitWorkbookDeviceMoveV107(fighter.definitionId, key) ? fighter.definitionId === 'scar' ? 'shuriken' : 'mine' : null;
      const validRequest = deviceKind ? deviceKind === requestedWorkbookAction : requestedWorkbookAction !== 'mine' && requestedWorkbookAction !== 'shuriken';
      const sourceAdmitted = deviceKind === 'mine' ? !!getPitWorkbookMinePlacementV107(fighter.facing) : deviceKind === 'shuriken' ? !!getPitWorkbookShurikenLaunchV107(fighter.facing) : true;
      if (move && validRequest && sourceAdmitted && (!deviceKind || fighter.workbookDeviceV107?.status === 'ready') && fighter.traque >= cost) {
        if (deviceKind && fighter.workbookDeviceV107) fighter.workbookDeviceV107.status = 'held';
        fighter.traque -= cost;
        fighter.crouching = false;
        fighter.action = {kind: key === 'EQUIP' ? 'equipment' : 'attack', attack: key === 'EQUIP' ? null : 'technique', workbookMove: key, frame: 0, connected: false};
        fighter.phase = 'startup';
        fighter.velocityX = 0;
        if (key !== 'EQUIP') state.events.push({type: 'attack-start', frame: state.frame, fighterId: fighter.definitionId, attack: 'technique'});
      }
    } else if (fighter.guard === null && throwPressed && fighter.grounded &&
      (!usesPitWorkbookForwardThrowV112(fighter.normalMovesRecipe) || !fighter.crouching)) {
      fighter.action = { kind: "throw", attack: null, frame: 0, connected: false,
        ...(usesPitWorkbookForwardThrowV112(fighter.normalMovesRecipe) ? {workbookMove: fighter.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V112 && (fighter.facing === 1 ? input.left && !input.right : input.right && !input.left) ? 'TH_B' as const : 'TH_F' as const} : {}) };
      fighter.phase = "startup";
      fighter.velocityX = 0;
      state.events.push({ type: "throw-start", frame: state.frame, fighterId: fighter.definitionId });
    } else if (fighter.guard === null && attackPressed && input.attack) {
      fighter.action = beginPitAttack(fighter, input.attack, input);
      fighter.phase = "startup";
      fighter.velocityX = fighter.action.workbookMove === '6M' ? fighter.facing * 1.6 : 0;
      state.events.push({
        type: "attack-start",
        frame: state.frame,
        fighterId: fighter.definitionId,
        attack: input.attack,
      });
    }
  }

  fighter.inputLatch = latchFromInput(input, fighter.normalMovesRecipe);

  if (!fighter.grounded) {
    fighter.velocityY = Math.max(-MAX_FALL_SPEED, fighter.velocityY - GRAVITY);
    fighter.y += fighter.velocityY;
    if (fighter.y <= 0) {
      fighter.y = 0;
      fighter.velocityY = 0;
      fighter.grounded = true;
    }
  }
  fighter.x = clampFighterX(fighter, fighter.x + fighter.velocityX);

  if (!fighter.action && fighter.phase === "idle") {
    fighter.facing = fighter.x <= opponent.x ? 1 : -1;
  }
}

function bodyHeight(fighter: PitFighterState): number {
  const definition = getPitCombatFighterDefinition(fighter);
  return fighter.crouching ? definition.crouchHeight : definition.bodyHeight;
}

/** The source shield exists in BODY drawings; its admitted rectangle is the
 * guard surface for the first9 active ticks, then the edge strike for9 ticks. */
export function getPitWorkbookShieldBoxV106(fighter: PitFighterState): PitBox | null {
  if (!usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) || fighter.definitionId !== 'feral-hunter' || fighter.variantId || !fighter.grounded || fighter.phase !== 'active' || fighter.action?.workbookMove !== 'S2' || fighter.action.frame < 9 || fighter.action.frame >= 18) return null;
  const source = getPitWorkbookShieldGeometryV106(fighter.facing, 0);
  return source ? projectPitWorkbookShieldV106(source, fighter.x, fighter.y, getPitCombatFighterDefinition(fighter).bodyHeight) : null;
}
function shieldBlocksV106(defender: PitFighterState, incomingX: number, hitbox: PitBox): boolean {
  const shield = getPitWorkbookShieldBoxV106(defender);
  return shield !== null && (incomingX - defender.x) * defender.facing > 0 && boxesOverlap(hitbox, shield);
}

function boxesOverlap(left: PitBox, right: PitBox): boolean {
  return (
    left.x < right.x + right.width &&
    left.x + left.width > right.x &&
    left.y < right.y + right.height &&
    left.y + left.height > right.y
  );
}

function getPitFighterBoxesInternal(
  fighter: PitFighterState,
  worldTechniqueHasHitbox: boolean,
): PitFighterBoxes {
  const definition = getPitCombatFighterDefinition(fighter);
  const height = bodyHeight(fighter);
  const pushbox = {
    x: fighter.x - definition.bodyWidth / 2,
    y: fighter.y,
    width: definition.bodyWidth,
    height,
  };
  let hitbox: PitBox | null = null;
  const worldTechnique =
    fighter.action?.kind === "attack" && fighter.action.attack === "technique" && (!fighter.action.workbookMove || fighter.action.workbookMove === 'S4' || usesPitWorkbookDevicesV109(fighter.normalMovesRecipe) && isPitWorkbookDeviceMoveV107(fighter.definitionId, fighter.action.workbookMove) || usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) && isPitWorkbookProjectileV106(fighter.definitionId, fighter.action.workbookMove));
  if (
    fighter.action &&
    fighter.phase === "active" &&
    (!worldTechnique || worldTechniqueHasHitbox)
  ) {
    const range = fighter.action.kind === "throw"
      ? THROW_RANGE
      : getPitCombatAttackDefinition(fighter, fighter.action.attack as PitAttackKind).range;
    const attackHeight = fighter.action.kind === "throw"
      ? 64
      : getPitCombatAttackDefinition(fighter, fighter.action.attack as PitAttackKind).height;
    hitbox = {
      x: fighter.facing === 1 ? fighter.x + definition.bodyWidth * 0.2 : fighter.x - range - definition.bodyWidth * 0.2,
      y: fighter.action.kind === "attack" && getPitCombatAttackDefinition(fighter, fighter.action.attack as PitAttackKind).hitLevel === "low"
        ? fighter.y
        : fighter.y + Math.max(12, height - attackHeight - 12),
      width: range,
      height: attackHeight,
    };
  }
  if (usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) && fighter.definitionId === 'feral-hunter' && fighter.action?.workbookMove === 'S2') {
    const edge = fighter.phase === 'active' && fighter.action.frame >= 18 ? getPitWorkbookShieldGeometryV106(fighter.facing, 1) : null;
    hitbox = edge ? projectPitWorkbookShieldV106(edge, fighter.x, fighter.y, definition.bodyHeight) : null;
  }
  if (usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) && fighter.action?.workbookMove === 'SUPER') {
    const opening = fighter.phase === 'active' && !fighter.action.connected;
    const extension = fighter.definitionId === 'scar' && fighter.action.workbookSuperV106 && !fighter.action.workbookSuperV106.followupConnected && fighter.action.frame >= 40 && fighter.action.frame < 48;
    const geometry = opening || extension ? getPitWorkbookSuperContactGeometryV106(fighter.definitionId, fighter.facing, extension ? 'extension' : 'opening') : null;
    hitbox = geometry ? projectPitWorkbookShieldV106(geometry, fighter.x, fighter.y, definition.bodyHeight) : null;
  }
  return { pushbox, hurtbox: { ...pushbox }, hitbox };
}

/** Read-only bounded focus. It follows the two autonomous actors and disappears
 * as soon as the confirmed owner is interrupted, KO'd, or leaves this round. */
export function getPitSuperCameraV106(state: PitCombatState): {x:number; y:number; zoom:number; progress:number} | null {
  if (state.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 && state.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 && state.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 && state.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 || state.phase !== 'round' || state.fighters.some(fighter => fighter.health <= 0)) return null;
  const owner=state.fighters.find(fighter => fighter.action?.workbookMove === 'SUPER' && fighter.action.workbookSuperV106);
  const confirmed=owner?.action?.workbookSuperV106;
  if (!owner || !confirmed) return null;
  const age=state.frame-confirmed.confirmedFrame;
  if (age < 0 || age >= 48) return null;
  const [a,b]=state.fighters;
  const zoom=Math.max(1,Math.min(1.08,PIT_ARENA.width/(Math.abs(a.x-b.x)+280)));
  const halfWidth=PIT_ARENA.width/(2*zoom);
  const x=Math.max(halfWidth,Math.min(PIT_ARENA.width-halfWidth,(a.x+b.x)/2));
  return {x,y:Math.max(0,Math.min(PIT_ARENA.height,Math.max(a.y,b.y)+70)),zoom,progress:age/48};
}

export function getPitFighterBoxes(fighter: PitFighterState): PitFighterBoxes {
  return getPitFighterBoxesInternal(fighter, false);
}

function resolvePushboxes(left: PitFighterState, right: PitFighterState): void {
  const leftBox = getPitFighterBoxes(left).pushbox;
  const rightBox = getPitFighterBoxes(right).pushbox;
  if (!boxesOverlap(leftBox, rightBox)) return;

  const overlap = Math.min(leftBox.x + leftBox.width, rightBox.x + rightBox.width) - Math.max(leftBox.x, rightBox.x);
  const first = left.x <= right.x ? left : right;
  const second = first === left ? right : left;
  let remaining = overlap;

  const firstHalf = Math.min(remaining / 2, first.x - minFighterX(first));
  first.x -= firstHalf;
  remaining -= firstHalf;

  const secondHalf = Math.min(overlap / 2, maxFighterX(second) - second.x);
  second.x += secondHalf;
  remaining -= secondHalf;

  if (remaining > 0) {
    const firstRemainder = Math.min(remaining, first.x - minFighterX(first));
    first.x -= firstRemainder;
    remaining -= firstRemainder;
  }
  if (remaining > 0) {
    second.x += Math.min(remaining, maxFighterX(second) - second.x);
  }

  first.x = clampFighterX(first, first.x);
  second.x = clampFighterX(second, second.x);
}

export function getPitTechniqueDefinitionForEffect(
  state: PitCombatState,
  effect: PitTechniqueEffectState,
): PitEditionTechniqueDefinition {
  const owner = state.fighters[effect.ownerSlot];
  const ownerId = owner.definitionId;
  if (usesPitWorkbookMechanicsV106(owner.normalMovesRecipe) && effect.workbookMove && (isPitWorkbookProjectileV106(ownerId, effect.workbookMove) || ownerId === 'feral-hunter' && effect.workbookMove === 'SUPER')) return { ...getPitCombatFighterDefinition(owner).technique, damageScale: 1, chipScale: 0, ...(ownerId === 'scar' ? {guardBreak: false, knockdown: false, status: null, statusFrames: 0, movementScale: 1, hitstunBonus: 0} : {}) };
  if (ownerId === 'feral-hunter' && effect.techniqueId === PIT_FERAL_LEGACY_TRAP.id) return PIT_FERAL_LEGACY_TRAP;
  if (ownerId === 'falconer' && effect.techniqueId === PIT_FALCONER_LEGACY_DRONE.id) return PIT_FALCONER_LEGACY_DRONE;
  return ownerId === 'tracker' && effect.techniqueId === PIT_TRACKER_LEGACY_COUNTER.id
    ? PIT_TRACKER_LEGACY_COUNTER : getPitCombatFighterDefinition(owner).technique;
}

function techniqueEffectX(
  fighter: PitFighterState,
  technique: PitEditionTechniqueDefinition,
): number {
  const bodyOffset = getPitCombatFighterDefinition(fighter).bodyWidth * 0.2;
  return fighter.facing === 1
    ? fighter.x + bodyOffset
    : fighter.x - technique.width - bodyOffset;
}

export function getPitTechniqueBox(
  state: PitCombatState,
  effect: PitTechniqueEffectState,
): PitBox {
  const technique = getPitTechniqueDefinitionForEffect(state, effect);
  return {
    x: effect.x,
    y: effect.y,
    width: technique.width,
    height: technique.height,
  };
}

/** The native40px plasma glow remains visible. Its V106 collision core is
 * inset8 horizontally and14 vertically (24×12), preserving a real high shot
 * above the tallest crouching hurtbox, rather than shrinking/repainting art. */
export function getPitTechniqueCollisionBoxV106(state: PitCombatState, effect: PitTechniqueEffectState): PitBox {
  const box=getPitTechniqueBox(state,effect);
  return effect.workbookMove === 'S3' && usesPitWorkbookMechanicsV106(state.fighters[effect.ownerSlot].normalMovesRecipe) && state.fighters[effect.ownerSlot].definitionId === 'scar'
    ? {x: box.x+8, y: box.y+14, width: box.width-16, height: box.height-28} : box;
}

interface FeralLaunchSweep { origin: PitBox; muzzle: PitBox }

function spawnTechniqueEffects(state: PitCombatState, companionsEnabled: boolean, recallDroneEnabled: boolean, feralBoltsEnabled: boolean, nativeFeralMuzzleEnabled: boolean): Map<number, FeralLaunchSweep> {
  const launchSweeps = new Map<number, FeralLaunchSweep>();
  for (const fighter of state.fighters) {
    const action = fighter.action;
    const superProjectile = usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) && fighter.definitionId === 'feral-hunter' && action?.workbookMove === 'SUPER' && !!action.workbookSuperV106;
    const sourceProjectile = usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) && (isPitWorkbookProjectileV106(fighter.definitionId, action?.workbookMove) || superProjectile);
    const releaseFrame = superProjectile ? 48 : fighter.definitionId === 'feral-hunter' ? 23 : 20;
    const move = sourceProjectile ? getPitCombatAttackDefinition(fighter, 'technique') : getPitCombatFighterDefinition(fighter).attacks.technique;
    if (
      action?.kind !== "attack" ||
      action.attack !== "technique" ||
      (action.workbookMove !== undefined && !sourceProjectile) ||
      (superProjectile ? fighter.phase !== "recovery" : fighter.phase !== "active") ||
      (sourceProjectile && fighter.definitionId === 'feral-hunter' ? action.frame < releaseFrame || action.frame > releaseFrame + 4 || (action.frame - releaseFrame) % 2 !== 0 : action.frame !== move.startup) ||
      !pitHasShoulderPlasma(fighter.definitionId, fighter.variantId)
    ) {
      continue;
    }
    const technique = !feralBoltsEnabled && fighter.definitionId === 'feral-hunter'
      ? PIT_FERAL_LEGACY_TRAP : !companionsEnabled && fighter.definitionId === 'tracker'
      ? PIT_TRACKER_LEGACY_COUNTER : !recallDroneEnabled && fighter.definitionId === 'falconer'
        ? PIT_FALCONER_LEGACY_DRONE : getPitCombatFighterDefinition(fighter).technique;
    if (technique.device === 'hound' || technique.id === PIT_FALCONER_RECON_DRONE.id) {
      const existing = state.techniqueEffects.find(effect => effect.ownerSlot === fighter.slot && effect.techniqueId === technique.id);
      if (existing) {
        existing.phase = 'returning';
        existing.rehitFrames = technique.rehitFrames;
        continue;
      }
    }
    if (technique.id === PIT_FERAL_GUIDED_BOLTS.id) {
      const opponent = state.fighters[fighter.slot === 0 ? 1 : 0];
      const guided = pitFeralHasTargetingMask(fighter.variantId);
      const volleyId = sourceProjectile && action.workbookVolleyV106 ? action.workbookVolleyV106.volleyId : state.nextTechniqueEffectId;
      const legacyOriginX = techniqueEffectX(fighter, technique);
      const legacyOriginY = fighter.y + technique.verticalOffset;
      const sourceAnchor = sourceProjectile ? superProjectile ? getPitWorkbookSuperProjectileAnchorV106(fighter.definitionId, fighter.facing) : getPitWorkbookProjectileAnchorV106(fighter.definitionId, fighter.facing) : undefined;
      const muzzle = sourceProjectile ? sourceAnchor && projectPitWorkbookAnchorV106(sourceAnchor, fighter.x, fighter.y, getPitCombatFighterDefinition(fighter).bodyHeight) : nativeFeralMuzzleEnabled && pitFeralUsesNativeLauncher(fighter)
        ? getPitFeralNativeMuzzle(fighter, getPitCombatFighterDefinition(fighter).bodyHeight) : null;
      if (sourceProjectile && !muzzle) continue;
      if (nativeFeralMuzzleEnabled && !fighter.variantId) action.feralLauncherOrigin = muzzle ? 'native' : 'legacy';
      // x/y describe the actual projectile rectangle, centered on the drawn muzzle.
      const originX = muzzle ? muzzle.x - technique.width / 2 : legacyOriginX;
      const originY = muzzle ? muzzle.y - technique.height / 2 : legacyOriginY;
      const body = getPitCombatFighterDefinition(opponent);
      if (sourceProjectile && !action.workbookVolleyV106) {
        action.workbookVolleyV106 = {volleyId, targetX: opponent.x, targetY: opponent.y + (opponent.crouching ? body.crouchHeight : body.bodyHeight) * .6};
        state.nextTechniqueEffectId += 3;
      }
      const targetX = action.workbookVolleyV106?.targetX ?? (guided ? opponent.x : originX + fighter.facing * PIT_ARENA.width);
      const targetY = action.workbookVolleyV106?.targetY ?? (guided ? opponent.y + (opponent.crouching ? body.crouchHeight : body.bodyHeight) * .6 : originY);
      const indices = sourceProjectile ? [(action.frame - releaseFrame) / 2 as 0 | 1 | 2] : [0,1,2] as const;
      for (const index of indices) {
        const effectId = sourceProjectile ? volleyId + index : state.nextTechniqueEffectId++;
        const y = originY + (index - 1) * (muzzle?.railSpacing ?? 8);
        const acquiredDx = targetX - (originX + technique.width / 2);
        // A target overlapping the long barrel is resolved by the launch sweep.
        // Never reverse or shoot vertically back into the owner from the muzzle.
        const behindMuzzle = muzzle !== null && acquiredDx * fighter.facing <= 0;
        const dx = behindMuzzle ? fighter.facing * technique.speed : acquiredDx;
        const dy = guided && !behindMuzzle ? targetY - (y + technique.height / 2) : 0;
        const distance = Math.hypot(dx, dy) || 1;
        if (muzzle) launchSweeps.set(effectId, {
          origin: { x: legacyOriginX, y: legacyOriginY + (index - 1) * 8,
            width: technique.width, height: technique.height },
          muzzle: { x: originX, y, width: technique.width, height: technique.height },
        });
        state.techniqueEffects.push({
          ...(sourceProjectile ? {workbookMove: superProjectile ? 'SUPER' as const : 'S1' as const} : {}),
          id: effectId, ownerSlot: fighter.slot, techniqueId: technique.id,
          x: originX, y, direction: guided ? (dx >= 0 ? 1 : -1) : fighter.facing, age: 0, phase: 'active', hitCount: 0, rehitFrames: 0,
          bolt: { volleyId, index, guided, targetX, targetY,
            velocityX: guided ? dx / distance * technique.speed : fighter.facing * technique.speed,
            velocityY: guided ? dy / distance * technique.speed : 0 },
        });
      }
      state.techniqueEffects = state.techniqueEffects.slice(-PIT_MAX_TECHNIQUE_EFFECTS);
      continue;
    }
    const effect: PitTechniqueEffectState = {
      ...(sourceProjectile ? {workbookMove: 'S3' as const} : {}),
      id: state.nextTechniqueEffectId,
      ownerSlot: fighter.slot,
      techniqueId: technique.id,
      x: techniqueEffectX(fighter, technique),
      y: technique.device === 'hound' ? 0 : fighter.y + technique.verticalOffset,
      direction: fighter.facing,
      age: 0,
      phase: technique.armFrames > 0 ? "arming" : "active",
      hitCount: 0,
      rehitFrames: 0,
    };
    if (sourceProjectile) {
      const anchor = getPitWorkbookProjectileAnchorV106(fighter.definitionId, fighter.facing);
      const muzzle = anchor && projectPitWorkbookAnchorV106(anchor, fighter.x, fighter.y, getPitCombatFighterDefinition(fighter).bodyHeight);
      if (!muzzle) continue;
      effect.x = muzzle.x - technique.width / 2;
      effect.y = muzzle.y - technique.height / 2;
      const core=getPitTechniqueCollisionBoxV106(state,effect);
      launchSweeps.set(effect.id, {origin: {x: fighter.x - core.width/2, y: core.y, width: core.width, height: core.height}, muzzle: core});
    }
    state.nextTechniqueEffectId += 1;
    if (state.techniqueEffects.length >= PIT_MAX_TECHNIQUE_EFFECTS) {
      state.techniqueEffects.shift();
    }
    state.techniqueEffects.push(effect);
  }
  return launchSweeps;
}

function advanceTechniqueEffects(state: PitCombatState, launchSweeps: ReadonlyMap<number, FeralLaunchSweep>): void {
  const retained: PitTechniqueEffectState[] = [];
  for (const effect of state.techniqueEffects) {
    const owner = state.fighters[effect.ownerSlot];
    const opponent = state.fighters[effect.ownerSlot === 0 ? 1 : 0];
    const technique = getPitTechniqueDefinitionForEffect(state, effect);
    // New contact equipment stays owned by the active strike. An interruption
    // removes its volume instead of leaving a detached spear/counter behind.
    if (owner.movesetId && technique.motion === 'attached' &&
      (owner.phase !== 'active' || owner.action?.kind !== 'attack' || owner.action.attack !== 'technique')) continue;
    effect.age += 1;
    effect.rehitFrames = Math.max(0, effect.rehitFrames - 1);

    if (technique.id === PIT_FERAL_GUIDED_BOLTS.id && effect.bolt) {
      // A fixed vector acquired at launch. Moving/jumping afterwards can evade it.
      effect.x += effect.bolt.velocityX;
      effect.y += effect.bolt.velocityY;
      // A barrel can extend past the arena wall. Resolve its launch contact
      // before discarding an offstage muzzle, so a corner opponent is not skipped.
      if (launchSweeps.has(effect.id) || (effect.age <= technique.lifetimeFrames && effect.y >= 0 && effect.y <= PIT_ARENA.height &&
        effect.x + technique.width >= PIT_ARENA.leftWall && effect.x <= PIT_ARENA.rightWall)) retained.push(effect);
      continue;
    }

    if (technique.id === PIT_FALCONER_RECON_DRONE.id) {
      // Mechanical sensor: same id on launch, scan and recall. No return hit.
      if (owner.health <= 0 || effect.age > technique.lifetimeFrames) continue;
      const incoming = getPitFighterBoxes(opponent).hitbox;
      if (effect.phase !== 'returning' && incoming && boxesOverlap(incoming, getPitTechniqueBox(state, effect))) effect.phase = 'returning';
      if (effect.phase === 'arming' && effect.age >= technique.armFrames) effect.phase = 'active';
      if (effect.age >= technique.returnFrame!) effect.phase = 'returning';
      const center = effect.x + technique.width / 2;
      if (effect.phase === 'returning') {
        const dx = owner.x - center;
        const dy = owner.y + technique.verticalOffset - effect.y;
        const distance = Math.hypot(dx, dy);
        if (distance <= technique.speed) continue;
        effect.direction = dx >= 0 ? 1 : -1;
        effect.x += dx / distance * technique.speed;
        effect.y += dy / distance * technique.speed;
      } else if (effect.phase === 'active') {
        effect.direction = opponent.x >= center ? 1 : -1;
        effect.x += effect.direction * technique.speed;
      }
      effect.x = Math.max(PIT_ARENA.leftWall, Math.min(PIT_ARENA.rightWall - technique.width, effect.x));
      retained.push(effect);
      continue;
    }

    if (technique.device === 'hound') {
      // Ground creature: fixed telegraph, one charge and a harmless return.
      // Its independent life never borrows the airborne drone recipe.
      effect.y = 0;
      if (owner.health <= 0 || effect.age > technique.lifetimeFrames) continue;
      const incoming = getPitFighterBoxes(opponent).hitbox;
      if (effect.phase !== 'returning' && incoming && boxesOverlap(incoming, getPitTechniqueBox(state, effect))) {
        effect.phase = 'returning';
        effect.rehitFrames = technique.rehitFrames;
      }
      if (effect.phase === 'arming' && effect.age >= technique.armFrames) effect.phase = 'active';
      if (effect.age >= (technique.returnFrame ?? technique.lifetimeFrames)) effect.phase = 'returning';
      const center = effect.x + technique.width / 2;
      if (effect.phase === 'returning') {
        if (effect.rehitFrames > 0) { retained.push(effect); continue; }
        const distance = owner.x - center;
        if (Math.abs(distance) <= technique.speed) continue;
        effect.direction = distance >= 0 ? 1 : -1;
        effect.x += effect.direction * technique.speed;
      } else if (effect.phase === 'active') {
        effect.x += effect.direction * technique.speed;
        if (effect.x <= PIT_ARENA.leftWall || effect.x + technique.width >= PIT_ARENA.rightWall) effect.phase = 'returning';
      }
      effect.x = Math.max(PIT_ARENA.leftWall, Math.min(PIT_ARENA.rightWall - technique.width, effect.x));
      retained.push(effect);
      continue;
    }

    if (effect.phase === "arming" && effect.age >= technique.armFrames) {
      effect.phase = "active";
    }
    if (
      technique.motion === "returning" &&
      technique.returnFrame !== null &&
      effect.age >= technique.returnFrame
    ) {
      effect.phase = "returning";
    }

    if (technique.motion === "attached") {
      if (technique.ownerDashSpeed !== 0 && owner.health > 0) {
        owner.x = clampFighterX(
          owner,
          owner.x + effect.direction * technique.ownerDashSpeed,
        );
      }
      effect.x = techniqueEffectX(owner, technique);
      effect.y = owner.y + technique.verticalOffset;
    } else if (effect.phase !== "arming") {
      if (technique.motion === "homing") {
        const targetCenter = opponent.x;
        const effectCenter = effect.x + technique.width / 2;
        effect.direction = targetCenter >= effectCenter ? 1 : -1;
      } else if (effect.phase === "returning") {
        const effectCenter = effect.x + technique.width / 2;
        effect.direction = owner.x >= effectCenter ? 1 : -1;
      }
      if (technique.motion !== "stationary") {
        effect.x += effect.direction * technique.speed;
      }
    }

    const returnedToOwner =
      effect.phase === "returning" &&
      technique.returnFrame !== null &&
      effect.age > technique.returnFrame &&
      Math.abs(effect.x + technique.width / 2 - owner.x) <= technique.speed;
    const outsideArena =
      effect.x + technique.width < PIT_ARENA.leftWall ||
      effect.x > PIT_ARENA.rightWall;
    if (
      effect.age > technique.lifetimeFrames ||
      returnedToOwner ||
      outsideArena ||
      owner.health <= 0
    ) {
      // Expiration is state-only; hit/block events already expose combat feedback.
    } else {
      retained.push(effect);
    }
  }
  state.techniqueEffects = retained;
}

/** Device x/y are the lower-left of the admitted physical volume. */
export function getPitWorkbookDeviceBoxV107(device: PitWorkbookDeviceStateV107): PitBox {
  const spec = PIT_WORKBOOK_DEVICES_V107[device.kind];
  return {x:device.x,y:device.y,width:spec.width,height:spec.height};
}
function emitPitWorkbookDeviceV107(state: PitCombatState, device: PitWorkbookDeviceStateV107, event: Extract<PitCombatEvent,{type:'workbook-device-v107'}>['event']): void {
  state.events.push({type:'workbook-device-v107',frame:state.frame,fighterId:state.fighters[device.ownerSlot].definitionId,deviceId:device.id,kind:device.kind,event,x:device.x,y:device.y});
}
function consumePitWorkbookDeviceV107(state: PitCombatState, id: number, event: 'destroyed'|'expired'|'detonated'|'consumed'): void {
  const device = state.workbookDevicesV107?.find(candidate => candidate.id === id);
  if (!device) return;
  state.workbookDevicesV107 = state.workbookDevicesV107!.filter(candidate => candidate.id !== id);
  const inventory = state.fighters[device.ownerSlot].workbookDeviceV107;
  if (inventory) {inventory.status='spent'; inventory.effectId=null;}
  emitPitWorkbookDeviceV107(state,device,event);
}
function reconcilePitWorkbookDeviceInventoryV107(state: PitCombatState): void {
  if (!usesPitWorkbookDevicesV109(state.rules.normalMoves)) return;
  for (const fighter of state.fighters) {
    const inventory = fighter.workbookDeviceV107;
    if (inventory?.status === 'held' && (!fighter.action || !isPitWorkbookDeviceMoveV107(fighter.definitionId,fighter.action.workbookMove))) {
      // Interrupted before the native release: the same object remains owned.
      // The action's already paid gauge is never refunded.
      inventory.status='ready';
    }
  }
}
function advancePitWorkbookDevicesV107(state: PitCombatState): void {
  if (!usesPitWorkbookDevicesV109(state.rules.normalMoves) || !state.workbookDevicesV107) return;
  for (const fighter of state.fighters) {
    const inventory=fighter.workbookDeviceV107, action=fighter.action;
    if (inventory?.status !== 'held' || !action || !isPitWorkbookDeviceMoveV107(fighter.definitionId,action.workbookMove)) continue;
    const kind=inventory.item, spec=PIT_WORKBOOK_DEVICES_V107[kind];
    if (action.frame !== spec.release) continue;
    const anchor=kind === 'mine' ? getPitWorkbookMinePlacementV107(fighter.facing) : getPitWorkbookShurikenLaunchV107(fighter.facing);
    const position=projectPitWorkbookDeviceAnchorV107(anchor,fighter.x,fighter.y,getPitCombatFighterDefinition(fighter).bodyHeight);
    const device:PitWorkbookDeviceStateV107={id:state.nextTechniqueEffectId++,ownerSlot:fighter.slot,kind,
      x:position.x-spec.width/2,y:kind === 'mine' ? 0 : position.y-spec.height/2,direction:fighter.facing,
      createdFrame:state.frame,age:0,phase:getPitWorkbookDevicePhaseV107(kind,0)};
    state.workbookDevicesV107.push(device); inventory.status='deployed'; inventory.effectId=device.id;
    emitPitWorkbookDeviceV107(state,device,kind === 'mine' ? 'placed' : 'launched');
  }
  for (const device of [...state.workbookDevicesV107]) {
    const spec=PIT_WORKBOOK_DEVICES_V107[device.kind];
    if (device.createdFrame !== state.frame) {
      device.age += 1;
      if (device.kind === 'shuriken') device.x += PIT_WORKBOOK_DEVICES_V107.shuriken.speed*device.direction;
    }
    if (device.age >= spec.lifetime || device.x+spec.width < PIT_ARENA.leftWall || device.x > PIT_ARENA.rightWall || device.y < 0 || device.y+spec.height > PIT_ARENA.height) {
      consumePitWorkbookDeviceV107(state,device.id,'expired'); continue;
    }
    const phase=getPitWorkbookDevicePhaseV107(device.kind,device.age);
    if (phase !== device.phase && phase === 'armed') emitPitWorkbookDeviceV107(state,device,'armed');
    device.phase=phase;
    if (device.kind !== 'mine') continue;
    const enemy=state.fighters[device.ownerSlot === 0 ? 1 : 0];
    const hitbox=getPitFighterBoxes(enemy).hitbox;
    if (enemy.action?.kind === 'attack' && enemy.phase === 'active' && !enemy.action.connected && hitbox && boxesOverlap(hitbox,getPitWorkbookDeviceBoxV107(device))) {
      enemy.action.connected=true;
      consumePitWorkbookDeviceV107(state,device.id,'destroyed'); continue;
    }
    // A physical enemy world projectile can destroy the mine too. It is spent
    // against this device, and awards no damage/guard/pressure resources itself.
    const projectile=state.techniqueEffects.find(effect=>{
      const technique=getPitTechniqueDefinitionForEffect(state,effect);
      return effect.ownerSlot !== device.ownerSlot && effect.phase === 'active' && technique.contactEffect === 'strike' && technique.trigger === 'contact' && (technique.motion === 'linear' || technique.motion === 'homing') && boxesOverlap(getPitTechniqueCollisionBoxV106(state,effect),getPitWorkbookDeviceBoxV107(device));
    });
    if (projectile) {
      state.techniqueEffects=state.techniqueEffects.filter(effect=>effect.id !== projectile.id);
      consumePitWorkbookDeviceV107(state,device.id,'destroyed');
    }
  }
}
function collectPitWorkbookDeviceImpactsV107(state: PitCombatState): PendingImpact[] {
  const impacts:PendingImpact[]=[];
  for (const device of state.workbookDevicesV107 ?? []) {
    if (device.kind === 'mine' && device.phase !== 'armed') continue;
    const attacker=state.fighters[device.ownerSlot], defender=state.fighters[device.ownerSlot === 0 ? 1 : 0];
    if (defender.health <= 0 || defender.wakeInvulnerabilityFrames > 0) continue;
    const box=getPitWorkbookDeviceBoxV107(device), hurtbox=getPitFighterBoxes(defender).hurtbox;
    const centerX=box.x+box.width/2,centerY=box.y+box.height/2;
    const proximity=device.kind === 'mine' && Math.hypot(centerX-Math.max(hurtbox.x,Math.min(centerX,hurtbox.x+hurtbox.width)),centerY-Math.max(hurtbox.y,Math.min(centerY,hurtbox.y+hurtbox.height))) <= PIT_WORKBOOK_DEVICES_V107.mine.proximity;
    const shield=device.kind === 'shuriken' && shieldBlocksV106(defender,centerX,box);
    if (!proximity && !shield && !boxesOverlap(box,hurtbox)) continue;
    const blocked=shield || guardBlocks(defender.guard,device.kind === 'mine' ? 'low' : 'mid') && (defender.phase === 'idle' || defender.phase === 'blockstun') && (centerX-defender.x)*defender.facing >= 0;
    const base=PIT_WORKBOOK_DEVICES_V107[device.kind].damage*getPitCombatFighterDefinition(attacker).power;
    impacts.push({attackerSlot:attacker.slot,defenderSlot:defender.slot,kind:'technique',blocked,
      damage:blocked ? 0 : damageAfterInstinct(defender,Math.round(base)),stun:blocked ? 18 : 27,pushback:blocked ? 14.88 : 24,
      knockdown:false,launchY:0,combo:blocked ? 0 : 1,comboDamageBase:blocked ? undefined : base,
      workbookDeviceIdV107:device.id,impactDirection:centerX <= defender.x ? 1 : -1,...(shield ? {sourceShield:true} : {})});
  }
  return impacts;
}
function validPitWorkbookDevicesV107(state: PitCombatState): boolean {
  if (!usesPitWorkbookDevicesV109(state.rules.normalMoves)) return state.workbookDevicesV107 === undefined && state.fighters.every(fighter=>fighter.workbookDeviceV107 === undefined);
  if (!Array.isArray(state.workbookDevicesV107) || state.workbookDevicesV107.length > 2 || state.phase !== 'round' && state.workbookDevicesV107.length > 0) return false;
  const ids=new Set(state.techniqueEffects.map(effect=>effect.id)), owners=new Set<number>();
  for (const device of state.workbookDevicesV107) {
    if (!isRecord(device) || Object.keys(device).length !== 9 || (device.ownerSlot !== 0 && device.ownerSlot !== 1) || owners.has(device.ownerSlot) || (device.kind !== 'mine' && device.kind !== 'shuriken') || !isIntegerBetween(device.id,1,state.nextTechniqueEffectId-1) || ids.has(device.id)) return false;
    const spec=PIT_WORKBOOK_DEVICES_V107[device.kind], owner=state.fighters[device.ownerSlot];
    if (!usesPitWorkbookDevicesV109(owner.normalMovesRecipe) || owner.definitionId !== spec.fighterId || owner.workbookDeviceV107?.status !== 'deployed' || owner.workbookDeviceV107.effectId !== device.id || device.direction !== -1 && device.direction !== 1 || !isIntegerBetween(device.createdFrame,1,state.frame) || !isIntegerBetween(device.age,0,Math.min(spec.lifetime-1,state.frame-device.createdFrame)) || device.phase !== getPitWorkbookDevicePhaseV107(device.kind,device.age) || !isFiniteBetween(device.x,PIT_ARENA.leftWall-spec.width,PIT_ARENA.rightWall) || !isFiniteBetween(device.y,0,PIT_ARENA.height-spec.height) || device.kind === 'mine' && device.y !== 0) return false;
    if (owner.action?.workbookMove === spec.key && (device.age !== owner.action.frame-spec.release || device.createdFrame !== state.frame-owner.action.frame+spec.release)) return false;
    ids.add(device.id); owners.add(device.ownerSlot);
  }
  for (const fighter of state.fighters) {
    const inventory=fighter.workbookDeviceV107;
    if (!usesPitWorkbookDevicesV109(fighter.normalMovesRecipe)) {if (inventory !== undefined) return false; continue;}
    const item=fighter.definitionId === 'scar' ? 'shuriken' : 'mine';
    if (!isRecord(inventory) || Object.keys(inventory).length !== 3 || inventory.item !== item || !['ready','held','deployed','spent'].includes(inventory.status) || (inventory.status === 'deployed' ? !owners.has(fighter.slot) : inventory.effectId !== null)) return false;
    const held=fighter.action && isPitWorkbookDeviceMoveV107(fighter.definitionId,fighter.action.workbookMove) && fighter.action.frame < PIT_WORKBOOK_DEVICES_V107[item].release;
    if (inventory.status === 'held' ? !held || state.phase !== 'round' : held && state.phase === 'round') return false;
    if (fighter.action && isPitWorkbookDeviceMoveV107(fighter.definitionId,fighter.action.workbookMove) && fighter.action.frame >= PIT_WORKBOOK_DEVICES_V107[item].release && inventory.status === 'ready') return false;
  }
  return true;
}

interface PendingImpact {
  attackerSlot: 0 | 1;
  defenderSlot: 0 | 1;
  kind: PitAttackKind | "throw";
  blocked: boolean;
  damage: number;
  stun: number;
  pushback: number;
  knockdown: boolean;
  launchY: number;
  combo: number;
  effectId?: number;
  workbookDeviceIdV107?: number;
  technique?: PitEditionTechniqueDefinition;
  impactDirection?: -1 | 1;
  sourceShield?: boolean;
  superFollowup?: boolean;
  /** Damage before combo and survival-instinct scaling. */
  comboDamageBase?: number;
}

function guardBlocks(guard: PitGuard, hitLevel: PitHitLevel): boolean {
  if (hitLevel === "mid") return guard !== null;
  return guard === hitLevel;
}

function damageAfterInstinct(defender: PitFighterState, damage: number): number {
  if (damage === 0 || defender.survivalInstinctFrames === 0) return damage;
  return Math.max(1, Math.ceil(damage * 0.9));
}

function collectImpact(
  state: PitCombatState,
  attacker: PitFighterState,
  defender: PitFighterState,
  legacyV2TechniqueHitbox = false,
): PendingImpact | null {
  const actionState = attacker.action;
  const superFollowup = usesPitWorkbookMechanicsV106(attacker.normalMovesRecipe) && attacker.definitionId === 'scar' && actionState?.workbookMove === 'SUPER' && !!actionState.workbookSuperV106 && !actionState.workbookSuperV106.followupConnected && actionState.frame >= 40 && actionState.frame < 48;
  if (!actionState || !superFollowup && (attacker.phase !== "active" || actionState.connected)) return null;
  if (defender.health <= 0 || defender.wakeInvulnerabilityFrames > 0) return null;
  const hitbox = getPitFighterBoxesInternal(
    attacker,
    legacyV2TechniqueHitbox,
  ).hitbox;
  const sourceShield = actionState.kind !== 'throw' && hitbox !== null && shieldBlocksV106(defender, attacker.x, hitbox);
  if (!hitbox || !sourceShield && !boxesOverlap(hitbox, getPitFighterBoxes(defender).hurtbox)) return null;

  if (actionState.kind === "throw") {
    if (!defender.grounded || defender.phase === "knockdown") return null;
    const source = usesPitWorkbookForwardThrowV112(attacker.normalMovesRecipe) && (actionState.workbookMove === 'TH_F' || actionState.workbookMove === 'TH_B');
    if (actionState.workbookMove === 'TH_B' && !backwardThrowDestinationV112(attacker, defender).valid) return null;
    // A source throw is a new opening, never a reset of an existing hit combo.
    if (source && defender.phase === 'hitstun') return null;
    if (source && (defender.x - attacker.x) * attacker.facing <= 0) return null;
    return {
      attackerSlot: attacker.slot,
      defenderSlot: defender.slot,
      kind: "throw",
      blocked: false,
      damage: damageAfterInstinct(
        defender,
        source ? PIT_WORKBOOK_FORWARD_THROW_V109.damage : Math.round(THROW_DAMAGE * getPitCombatFighterDefinition(attacker).power),
      ),
      stun: 42,
      pushback: 42,
      knockdown: true,
      launchY: 0,
      combo: 1,
    };
  }

  const move = getPitCombatAttackDefinition(attacker, actionState.attack as PitAttackKind, actionState);
  const hitLevel = legacyV2TechniqueHitbox && attacker.definitionId === 'feral-hunter' && actionState.attack === 'technique' ? 'low' : move.hitLevel;
  const blocked = sourceShield || guardBlocks(defender.guard, hitLevel) &&
    (defender.phase === "idle" || defender.phase === "blockstun");
  const antiAir = move.antiAir && !defender.grounded;
  const continuesCombo = !blocked &&
    defender.comboHitsReceived > 0 &&
    (defender.phase === "hitstun" || defender.phase === "knockdown");
  const combo = blocked ? 0 : continuesCombo ? defender.comboHitsReceived + 1 : 1;
  const scale = blocked ? 1 : Math.max(0.35, 1 - Math.max(0, combo - 1) * 0.12);
  const comboDamageBase = move.damage * getPitCombatFighterDefinition(attacker).power;
  return {
    attackerSlot: attacker.slot,
    defenderSlot: defender.slot,
    kind: move.kind,
    blocked,
    ...(sourceShield ? {sourceShield: true} : {}),
    ...(superFollowup ? {superFollowup: true} : {}),
    damage: damageAfterInstinct(
      defender,
      blocked
        ? sourceShield ? 0 : move.chipDamage
        : Math.max(1, Math.round(comboDamageBase * scale)),
    ),
    stun: blocked ? move.blockstun : move.hitstun,
    pushback: blocked ? move.pushback * 0.62 : move.pushback,
    knockdown: !blocked && (move.knockdown || antiAir),
    launchY: antiAir ? move.launchY : 0,
    combo,
    comboDamageBase: blocked ? undefined : comboDamageBase,
  };
}

/** A capture is short shared hitstop: actors, statuses and projectiles wait, but
 * the match clock and input edges continue. No damage or resource is awarded
 * before its deadline. Attack recovery/hitstun and airborne targets cannot tech. */
function canTechThrow(fighter: PitFighterState): boolean {
  return fighter.grounded && fighter.health > 0 &&
    (fighter.phase === "idle" || fighter.phase === "blockstun" ||
      (fighter.action?.kind === "throw" &&
        (fighter.phase === "startup" || fighter.phase === "active")));
}

function finishThrowTech(state: PitCombatState, attackerSlot: 0 | 1): void {
  const backwardSource = state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 && (Boolean(state.sourceThrowV112) || state.fighters[attackerSlot].action?.workbookMove === 'TH_B');
  const attacker = state.fighters[attackerSlot];
  const defender = state.fighters[attackerSlot === 0 ? 1 : 0];
  const direction = attacker.x <= defender.x ? 1 : -1;
  state.pendingThrow = null;
  if (state.sourceThrowV109 !== undefined) state.sourceThrowV109 = null;
  if (state.sourceThrowV112 !== undefined) state.sourceThrowV112 = null;
  for (const fighter of state.fighters) {
    fighter.action = null;
    fighter.phase = "blockstun";
    fighter.stunFrames = PIT_THROW_TECH_RECOVERY_FRAMES;
    fighter.knockdownFrames = 0;
    fighter.velocityX = 0;
    fighter.velocityY = 0;
    fighter.guard = null;
    fighter.crouching = false;
    fighter.comboHitsReceived = 0;
    fighter.pressureFrames = 0;
  }
  if (usesPitWorkbookForwardThrowV112(state.rules.normalMoves)) {
    // The new source pair separates through ordinary movement on subsequent
    // ticks, rather than teleporting either actor away from a wall.
    attacker.velocityX = -direction * 5;
    defender.velocityX = direction * 5;
  } else {
    attacker.x = clampFighterX(attacker, attacker.x - direction * 28);
    defender.x = clampFighterX(defender, defender.x + direction * 28);
  }
  resolvePushboxes(state.fighters[0], state.fighters[1]);
  state.events.push({ type: "throw-tech", frame: state.frame,
    attackerId: attacker.definitionId, defenderId: defender.definitionId, ...(backwardSource ? {sourceAction: 'TH_B' as const} : {}) });
}

function beginThrowCapture(state: PitCombatState, impact: PendingImpact): void {
  state.pendingThrow = { attackerSlot: impact.attackerSlot,
    capturedFrame: state.frame, framesRemaining: PIT_THROW_TECH_WINDOW_FRAMES };
  for (const fighter of state.fighters) {
    fighter.action = null;
    fighter.phase = "blockstun";
    fighter.stunFrames = 1;
    fighter.knockdownFrames = 0;
    fighter.guard = null;
    fighter.crouching = false;
    fighter.velocityX = 0;
    fighter.velocityY = 0;
    endCloak(state, fighter, "action", false);
  }
  state.events.push({ type: "throw-caught", frame: state.frame,
    attackerId: state.fighters[impact.attackerSlot].definitionId,
    defenderId: state.fighters[impact.defenderSlot].definitionId });
}

function advancePendingThrow(state: PitCombatState, inputs: readonly [PitInput, PitInput]): void {
  const pending = state.pendingThrow!;
  const defenderSlot = pending.attackerSlot === 0 ? 1 : 0;
  const defender = state.fighters[defenderSlot];
  const pressed = Boolean(inputs[defenderSlot]?.throw) && !defender.inputLatch.throw;
  // All edges are consumed while captured; holding a button never auto-retries.
  state.fighters[0].inputLatch = latchFromInput(inputs[0] ?? {}, state.fighters[0].normalMovesRecipe);
  state.fighters[1].inputLatch = latchFromInput(inputs[1] ?? {}, state.fighters[1].normalMovesRecipe);
  if (pressed) {
    finishThrowTech(state, pending.attackerSlot);
    return;
  }
  pending.framesRemaining -= 1;
  if (pending.framesRemaining > 0) return;
  state.pendingThrow = null;
  const attacker = state.fighters[pending.attackerSlot];
  attacker.phase = "blockstun";
  attacker.stunFrames = THROW_RECOVERY;
  applyImpact(state, {
    attackerSlot: pending.attackerSlot, defenderSlot, kind: "throw",
    blocked: false, damage: damageAfterInstinct(defender,
      Math.round(THROW_DAMAGE * getPitCombatFighterDefinition(attacker).power)),
    stun: 42, pushback: 42, knockdown: true, launchY: 0, combo: 1,
  });
}

/** A clamped point behind the thrower must still fit the independent target.
 * Near a wall an unsafe back throw whiffs; it never pushes a body through it. */
function backwardThrowDestinationV112(attacker: PitFighterState, defender: PitFighterState) {
  const destinationX = clampFighterX(defender, attacker.x - attacker.facing * PIT_WORKBOOK_BACKWARD_THROW_V112.distance);
  const clearance = (getPitCombatFighterDefinition(attacker).bodyWidth + getPitCombatFighterDefinition(defender).bodyWidth) / 2;
  return {destinationX, valid: (attacker.x - destinationX) * attacker.facing >= clearance};
}
function beginWorkbookBackwardThrowV112(state: PitCombatState, impact: PendingImpact): void {
  const attacker = state.fighters[impact.attackerSlot], defender = state.fighters[impact.defenderSlot];
  const destination = backwardThrowDestinationV112(attacker, defender);
  if (state.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 || attacker.action?.workbookMove !== 'TH_B' || !destination.valid)
    throw new Error('A V112 capture requires its actual backward action and a clear landing.');
  state.sourceThrowV112 = {attackerSlot: attacker.slot, capturedFrame: state.frame, actionFrame: attacker.action.frame,
    age: 0, direction: attacker.facing, attackerX: attacker.x, defenderX: defender.x, destinationX: destination.destinationX,
    defenderFacing: defender.facing, techEligible: canTechThrow(defender)};
  attacker.action.connected = true;
  attacker.velocityX = 0; attacker.velocityY = 0;
  defender.action = null; defender.phase = 'hitstun'; defender.stunFrames = 1;
  defender.knockdownFrames = 0; defender.guard = null; defender.crouching = false;
  defender.velocityX = 0; defender.velocityY = 0;
  for (const fighter of state.fighters) {
    fighter.pressureFrames = 0; fighter.workbookMotion = freshPitWorkbookMotionV106(fighter.facing);
    endCloak(state, fighter, 'action', false);
  }
  state.events.push({type: 'throw-caught', frame: state.frame,
    attackerId: attacker.definitionId, defenderId: defender.definitionId});
}
function advanceWorkbookBackwardThrowV112(state: PitCombatState, inputs: readonly [PitInput, PitInput]): void {
  const pending = state.sourceThrowV112!, spec = PIT_WORKBOOK_BACKWARD_THROW_V112;
  const attacker = state.fighters[pending.attackerSlot], defenderSlot = pending.attackerSlot === 0 ? 1 : 0;
  const defender = state.fighters[defenderSlot], age = state.frame - pending.capturedFrame;
  const pressed = Boolean(inputs[defenderSlot]?.throw) && !defender.inputLatch.throw;
  for (const slot of [0, 1] as const) {
    state.fighters[slot].inputLatch = latchFromInput(inputs[slot] ?? {}, state.fighters[slot].normalMovesRecipe);
    state.fighters[slot].workbookMotion = freshPitWorkbookMotionV106(state.fighters[slot].facing);
  }
  if (pending.techEligible && age <= spec.techTicks && pressed) {finishThrowTech(state, pending.attackerSlot); return;}
  pending.age = age;
  attacker.action!.frame = getPitWorkbookBackwardThrowActionFrameV112(age, pending.actionFrame);
  attacker.phase = phaseForAction(attacker.action!, attacker);
  attacker.facing = pending.direction; attacker.x = pending.attackerX;
  const position = getPitWorkbookBackwardThrowPositionV112(pending);
  defender.x = position.x; defender.y = position.y; defender.grounded = position.y === 0;
  defender.facing = pending.defenderFacing; defender.velocityX = 0; defender.velocityY = 0;
  if (age >= PIT_WORKBOOK_BACKWARD_THROW_LANDING_AGE_V112) {
    defender.stunFrames = 0;
    applyImpact(state, {attackerSlot: pending.attackerSlot, defenderSlot, kind: 'throw', blocked: false,
      damage: damageAfterInstinct(defender, spec.damage), stun: spec.knockdownTicks,
      pushback: 0, knockdown: true, launchY: 0, combo: 1});
  }
}
function reconcileWorkbookBackwardThrowV112(state: PitCombatState): void {
  const pending = state.sourceThrowV112;
  if (!pending) return;
  const age = state.frame - pending.capturedFrame, defender = state.fighters[pending.attackerSlot === 0 ? 1 : 0];
  if (state.phase !== 'round' || age >= PIT_WORKBOOK_BACKWARD_THROW_LANDING_AGE_V112 &&
    (defender.phase !== 'knockdown' || defender.comboLastHitFrame !== pending.capturedFrame + PIT_WORKBOOK_BACKWARD_THROW_LANDING_AGE_V112)) {
    state.sourceThrowV112 = null; return;
  }
  pending.age = age;
}

/** Only the unvaried Feral/Scar pair has separately authored attacker and
 * target art. The model is independent of image admission; the public V16
 * option is exposed only when that complete native pair has been admitted. */
function beginWorkbookForwardThrowV109(state: PitCombatState, impact: PendingImpact): void {
  const attacker = state.fighters[impact.attackerSlot];
  const defender = state.fighters[impact.defenderSlot];
  if (!usesPitWorkbookForwardThrowV112(state.rules.normalMoves) || attacker.action?.workbookMove !== 'TH_F')
    throw new Error('A V109 source capture needs its actual forward-throw action.');
  const direction = attacker.facing;
  state.sourceThrowV109 = {
    attackerSlot: attacker.slot, capturedFrame: state.frame, age: 0,
    actionFrame: attacker.action.frame, direction, attackerX: attacker.x,
    defenderX: defender.x,
    destinationX: clampFighterX(defender, defender.x + direction * PIT_WORKBOOK_FORWARD_THROW_V109.distance),
    defenderFacing: defender.facing,
    techEligible: canTechThrow(defender),
  };
  attacker.action.connected = true;
  attacker.velocityX = 0;
  attacker.velocityY = 0;
  defender.action = null;
  defender.phase = 'hitstun';
  defender.stunFrames = 1;
  defender.knockdownFrames = 0;
  defender.guard = null;
  defender.crouching = false;
  defender.velocityX = 0;
  defender.velocityY = 0;
  for (const fighter of state.fighters) {
    fighter.pressureFrames = 0;
    fighter.workbookMotion = freshPitWorkbookMotionV106(fighter.facing);
    endCloak(state, fighter, 'action', false);
  }
  state.events.push({type: 'throw-caught', frame: state.frame,
    attackerId: attacker.definitionId, defenderId: defender.definitionId});
}

/** Captured controls still sample real edges. The world effects wait for this
 * bounded pair sequence, exactly as during the historical tech pause; no new
 * invulnerability flag, damage, meter or equipment is granted by a drawing. */
function advanceWorkbookForwardThrowV109(state: PitCombatState, inputs: readonly [PitInput, PitInput]): void {
  const pending = state.sourceThrowV109!;
  const attacker = state.fighters[pending.attackerSlot];
  const defenderSlot = pending.attackerSlot === 0 ? 1 : 0;
  const defender = state.fighters[defenderSlot];
  const age = state.frame - pending.capturedFrame;
  const pressed = Boolean(inputs[defenderSlot]?.throw) && !defender.inputLatch.throw;
  for (const slot of [0, 1] as const) {
    const fighter = state.fighters[slot];
    fighter.inputLatch = latchFromInput(inputs[slot] ?? {}, fighter.normalMovesRecipe);
    fighter.workbookMotion = freshPitWorkbookMotionV106(fighter.facing);
  }
  if (pending.techEligible && age <= PIT_WORKBOOK_FORWARD_THROW_V109.techTicks && pressed) {
    finishThrowTech(state, pending.attackerSlot);
    return;
  }
  pending.age = age;
  attacker.action!.frame = getPitWorkbookThrowActionFrameV109(age, pending.actionFrame);
  attacker.phase = phaseForAction(attacker.action!, attacker);
  attacker.facing = pending.direction;
  attacker.x = pending.attackerX;
  const position = getPitWorkbookThrowPositionV109(pending);
  defender.x = position.x;
  defender.y = position.y;
  defender.grounded = position.y === 0;
  defender.facing = pending.defenderFacing;
  defender.velocityX = 0;
  defender.velocityY = 0;
  if (age >= PIT_WORKBOOK_THROW_LANDING_AGE_V109) {
    // The real independent body has arrived at its bounded destination. The
    // old impact function owns damage, meter, knockout and round transitions.
    defender.stunFrames = 0;
    applyImpact(state, {attackerSlot: pending.attackerSlot, defenderSlot, kind: 'throw',
      blocked: false, damage: damageAfterInstinct(defender, PIT_WORKBOOK_FORWARD_THROW_V109.damage),
      stun: PIT_WORKBOOK_FORWARD_THROW_V109.knockdownTicks, pushback: 0,
      knockdown: true, launchY: 0, combo: 1});
  }
}

function reconcileWorkbookForwardThrowV109(state: PitCombatState): void {
  const pending = state.sourceThrowV109;
  if (!pending) return;
  const age = state.frame - pending.capturedFrame;
  if (state.phase !== 'round') {state.sourceThrowV109 = null; return;}
  if (age < PIT_WORKBOOK_THROW_LANDING_AGE_V109) return;
  const defender = state.fighters[pending.attackerSlot === 0 ? 1 : 0];
  if (defender.phase !== 'knockdown' ||
    defender.comboLastHitFrame !== pending.capturedFrame + PIT_WORKBOOK_THROW_LANDING_AGE_V109) {
    state.sourceThrowV109 = null;
    return;
  }
  pending.age = age;
}

interface CollectedTechniqueImpacts {
  impacts: PendingImpact[];
  counteredSlots: Set<0 | 1>;
}

function collectTechniqueImpacts(state: PitCombatState, launchSweeps: ReadonlyMap<number, FeralLaunchSweep>): CollectedTechniqueImpacts {
  const impacts: PendingImpact[] = [];
  const counteredSlots = new Set<0 | 1>();
  for (const effect of state.techniqueEffects) {
    const technique = getPitTechniqueDefinitionForEffect(state, effect);
    if (
      effect.phase === "arming" ||
      ((technique.device === 'hound' || technique.id === PIT_FALCONER_RECON_DRONE.id) && effect.phase === 'returning') ||
      effect.rehitFrames > 0 ||
      effect.hitCount >= technique.maxHits ||
      (effect.hitCount > 0 && technique.motion === "returning" && effect.phase !== "returning")
    ) {
      continue;
    }
    const attacker = state.fighters[effect.ownerSlot];
    const defenderSlot = (effect.ownerSlot === 0 ? 1 : 0) as 0 | 1;
    const defender = state.fighters[defenderSlot];
    if (defender.health <= 0 || defender.wakeInvulnerabilityFrames > 0) continue;
    if (
      technique.trigger === "counter" &&
      !(defender.action && defender.phase === "active")
    ) {
      continue;
    }
    if (technique.trigger === "counter") {
      const incomingHitbox = getPitFighterBoxes(defender).hitbox;
      if (
        !incomingHitbox ||
        !boxesOverlap(incomingHitbox, getPitFighterBoxes(attacker).hurtbox)
      ) {
        continue;
      }
    }
    const effectBox = getPitTechniqueCollisionBoxV106(state, effect);
    const hurtbox = getPitFighterBoxes(defender).hurtbox;
    const launchStart = launchSweeps.get(effect.id);
    const shieldBox = getPitWorkbookShieldBoxV106(defender);
    const sourceShield = technique.trigger !== 'counter' && (shieldBlocksV106(defender, attacker.x, effectBox) || !!(launchStart && shieldBox && (attacker.x-defender.x)*defender.facing > 0 && (pitFeralLaunchSweepTouches(launchStart.origin,launchStart.muzzle,shieldBox) || pitFeralLaunchSweepTouches(launchStart.muzzle,effectBox,shieldBox))));
    if (!sourceShield && !(launchStart
      ? pitFeralLaunchSweepTouches(launchStart.origin, launchStart.muzzle, hurtbox) || pitFeralLaunchSweepTouches(launchStart.muzzle, effectBox, hurtbox)
      : boxesOverlap(effectBox, hurtbox))) {
      continue;
    }

    let move = effect.workbookMove ? getPitCombatAttackDefinition(attacker, 'technique', {kind: 'attack', attack: 'technique', workbookMove: effect.workbookMove, frame: 0, connected: false}) : getPitCombatFighterDefinition(attacker).attacks.technique;
    if (effect.workbookMove === 'SUPER') move = {...move, damage: 80};
    //115 is the salve's base budget, not115 per bolt. Integer distribution39/38/38 precedes ordinary power/combo scaling.
    if (effect.workbookMove === 'S1' && attacker.definitionId === 'feral-hunter' && effect.bolt) move = {...move, damage: Math.floor(move.damage / 3) + (effect.bolt.index < move.damage % 3 ? 1 : 0)};
    const marksOnly = technique.contactEffect === "mark";
    const blocked = sourceShield ||
      !marksOnly &&
      !technique.guardBreak &&
      guardBlocks(defender.guard, technique.id === PIT_FERAL_LEGACY_TRAP.id ? 'low' : move.hitLevel) &&
      (defender.phase === "idle" || defender.phase === "blockstun");
    const antiAir = move.antiAir && !defender.grounded;
    const continuesCombo =
      !blocked &&
      defender.comboHitsReceived > 0 &&
      (defender.phase === "hitstun" || defender.phase === "knockdown");
    const combo = marksOnly
      ? 0
      : blocked
        ? 0
        : Math.min(
          PIT_MAX_COMBO_HITS,
          continuesCombo ? defender.comboHitsReceived + 1 : 1,
        );
    const comboScale = blocked || marksOnly
      ? 1
      : Math.max(0.35, 1 - Math.max(0, combo - 1) * 0.12);
    const comboDamageBase =
      move.damage *
      getPitCombatFighterDefinition(attacker).power *
      technique.damageScale;
    const rawDamage = marksOnly || sourceShield
      ? 0
      : blocked
        ? Math.round(move.chipDamage * technique.chipScale)
        : Math.max(1, Math.round(comboDamageBase * comboScale));
    impacts.push({
      attackerSlot: effect.ownerSlot,
      defenderSlot,
      kind: "technique",
      blocked,
      ...(sourceShield ? {sourceShield: true} : {}),
      damage: damageAfterInstinct(defender, rawDamage),
      stun: marksOnly
        ? 0
        : (blocked ? move.blockstun + technique.blockstunBonus : move.hitstun + technique.hitstunBonus),
      pushback: marksOnly
        ? 0
        : (blocked ? move.pushback * 0.62 : move.pushback) * technique.pushbackScale,
      knockdown: !marksOnly && !blocked && (technique.knockdown || antiAir),
      launchY: !marksOnly && antiAir ? move.launchY : 0,
      combo,
      effectId: effect.id,
      technique,
      impactDirection: effect.direction,
      comboDamageBase: blocked || marksOnly ? undefined : comboDamageBase,
    });
    if (technique.trigger === "counter") counteredSlots.add(defenderSlot);
  }
  return { impacts, counteredSlots };
}

function sequenceImpact(
  state: PitCombatState,
  impact: PendingImpact,
): PendingImpact | null {
  const defender = state.fighters[impact.defenderSlot];
  if (defender.health <= 0) return null;
  if (impact.blocked || impact.comboDamageBase === undefined) return impact;

  const continuesCombo =
    defender.comboHitsReceived > 0 &&
    (defender.phase === "hitstun" || defender.phase === "knockdown");
  const combo = Math.min(
    PIT_MAX_COMBO_HITS,
    continuesCombo ? defender.comboHitsReceived + 1 : 1,
  );
  const comboScale = Math.max(0.35, 1 - Math.max(0, combo - 1) * 0.12);
  return {
    ...impact,
    combo,
    damage: damageAfterInstinct(
      defender,
      Math.max(1, Math.round(impact.comboDamageBase * comboScale)),
    ),
    knockdown: impact.knockdown || combo >= PIT_MAX_COMBO_HITS,
  };
}

function applyImpact(state: PitCombatState, impact: PendingImpact): void {
  const attacker = state.fighters[impact.attackerSlot];
  const defender = state.fighters[impact.defenderSlot];
  if (impact.superFollowup && attacker.action?.workbookSuperV106) attacker.action.workbookSuperV106.followupConnected = true;
  if (!impact.blocked && impact.effectId === undefined && impact.workbookDeviceIdV107 === undefined && usesPitWorkbookMechanicsV106(attacker.normalMovesRecipe) && attacker.action?.workbookMove === 'SUPER' && !attacker.action.workbookSuperV106) attacker.action.workbookSuperV106 = {confirmedFrame: state.frame, followupConnected: false};
  const sourceEffect = impact.effectId === undefined ? null : state.techniqueEffects.find(effect => effect.id === impact.effectId);
  if (
    attacker.action && impact.workbookDeviceIdV107 === undefined &&
    (!usesPitWorkbookMechanicsV106(attacker.normalMovesRecipe) || impact.effectId === undefined || sourceEffect?.workbookMove === attacker.action.workbookMove) &&
    (impact.effectId === undefined ||
      (attacker.action.kind === "attack" && attacker.action.attack === "technique"))
  ) {
    attacker.action.connected = true;
  }
  if (impact.workbookDeviceIdV107 !== undefined) {const device=state.workbookDevicesV107?.find(candidate=>candidate.id === impact.workbookDeviceIdV107); consumePitWorkbookDeviceV107(state, impact.workbookDeviceIdV107, device?.kind === 'mine' ? 'detonated' : 'consumed');}
  if (impact.effectId !== undefined && impact.technique) {
    const effect = state.techniqueEffects.find((candidate) => candidate.id === impact.effectId);
    if (effect) {
      effect.hitCount += 1;
      effect.rehitFrames = impact.technique.rehitFrames;
      if (impact.technique.device === 'hound' || impact.technique.id === PIT_FALCONER_RECON_DRONE.id) {
        effect.phase = 'returning';
      } else if (effect.hitCount >= impact.technique.maxHits) {
        state.techniqueEffects = state.techniqueEffects.filter(
          (candidate) => candidate.id !== effect.id,
        );
      }
    }
  }
  if (impact.technique?.contactEffect === "mark") {
    if (
      impact.technique.status &&
      impact.technique.statusFrames > 0 &&
      defender.health > 0
    ) {
      defender.techniqueStatus = {
        kind: impact.technique.status,
        sourceFighterId: attacker.definitionId,
        framesRemaining: impact.technique.statusFrames,
      };
      endCloak(state, defender, "tracked", false);
    }
    return;
  }
  if (impact.sourceShield && impact.blocked) {
    state.events.push({type: 'block', frame: state.frame, attackerId: attacker.definitionId, defenderId: defender.definitionId, attack: impact.kind as PitAttackKind, damage: 0});
    addTraque(state, defender, impact.kind === 'heavy' || impact.kind === 'technique' ? 12 : 6, 'guard');
    return;
  }
  const healthBefore = defender.health;
  defender.health = Math.max(0, defender.health - impact.damage);
  const actualDamage = healthBefore - defender.health;
  defender.velocityX = 0;
  defender.x = clampFighterX(
    defender,
    defender.x + (impact.impactDirection ?? attacker.facing) * impact.pushback,
  );
  if (impact.launchY > 0) {
    defender.grounded = false;
    defender.velocityY = impact.launchY;
  }

  if (impact.blocked) {
    defender.action = null;
    defender.comboHitsReceived = 0;
    defender.comboLastHitFrame = state.frame - PIT_COMBO_RESET_FRAMES - 1;
    defender.phase = "blockstun";
    defender.stunFrames = impact.stun;
    state.events.push({
      type: "block",
      frame: state.frame,
      attackerId: attacker.definitionId,
      defenderId: defender.definitionId,
      attack: impact.kind as PitAttackKind,
      damage: actualDamage,
    });
    addTraque(state, attacker, actualDamage, "damage");
    addTraque(state, defender, Math.ceil(actualDamage / 2), "damage");
    const guardGain = impact.kind === "heavy" || impact.kind === "technique" ? 12 : 6;
    addTraque(state, defender, guardGain, "guard");
    return;
  }

  defender.action = null;
  defender.guard = null;
  defender.crouching = false;
  defender.comboHitsReceived = impact.combo;
  defender.comboLastHitFrame = state.frame;
  const trainingKnockout = state.rules.mode === "training" && defender.health === 0;
  if (impact.knockdown || trainingKnockout) {
    defender.phase = "knockdown";
    defender.knockdownFrames = trainingKnockout
      ? Math.max(60, impact.stun)
      : impact.combo >= PIT_MAX_COMBO_HITS ? 60 : impact.stun;
  } else {
    defender.phase = "hitstun";
    defender.stunFrames = impact.stun;
  }
  state.events.push({
    type: "hit",
    frame: state.frame,
    attackerId: attacker.definitionId,
    defenderId: defender.definitionId,
    attack: impact.kind,
    damage: actualDamage,
    combo: impact.combo,
    antiAir: impact.launchY > 0,
  });
  endCloak(state, defender, "hit", false);
  if (
    impact.technique?.status &&
    impact.technique.statusFrames > 0 &&
    defender.health > 0
  ) {
    defender.techniqueStatus = {
      kind: impact.technique.status,
      sourceFighterId: attacker.definitionId,
      framesRemaining: impact.technique.statusFrames,
    };
  }
  addTraque(state, attacker, actualDamage, "damage");
  addTraque(state, defender, Math.ceil(actualDamage / 2), "damage");

  const maxHealth = getPitCombatFighterDefinition(defender).maxHealth;
  if (
    defender.health > 0 &&
    defender.health <= maxHealth * 0.25 &&
    !defender.survivalTriggeredThisRound
  ) {
    defender.survivalTriggeredThisRound = true;
    defender.survivalInstinctFrames = PIT_INSTINCT_FRAMES;
    state.events.push({
      type: "survival-instinct",
      frame: state.frame,
      fighterId: defender.definitionId,
    });
    addTraque(state, defender, PIT_INSTINCT_TRAQUE_BONUS, "instinct");
  }

  if (impact.combo >= PIT_MAX_COMBO_HITS) {
    defender.wakeInvulnerabilityFrames = Math.max(defender.wakeInvulnerabilityFrames, 60);
    state.events.push({ type: "combo-break", frame: state.frame, fighterId: defender.definitionId });
  }
}

function finishRound(state: PitCombatState, reason: PitRoundResult["reason"], winnerSlot: 0 | 1 | null): void {
  state.techniqueEffects = [];
  if (state.workbookDevicesV107) {state.workbookDevicesV107 = []; for (const fighter of state.fighters) if (fighter.workbookDeviceV107) {fighter.workbookDeviceV107.status = 'spent'; fighter.workbookDeviceV107.effectId = null;}}
  state.nextTechniqueEffectId = 1;
  const winner = winnerSlot === null ? null : state.fighters[winnerSlot];
  if (winner) winner.roundsWon += 1;
  const result: PitRoundResult = {
    round: state.round,
    reason,
    winnerId: winner?.definitionId ?? null,
    frame: state.frame,
  };
  state.lastRoundResult = result;
  state.events.push({ type: "round-end", frame: state.frame, result });
  if (winner && winner.roundsWon >= 2) {
    state.phase = "match-over";
    state.matchWinnerId = winner.definitionId;
    state.transitionFramesRemaining = 0;
    state.events.push({ type: "match-end", frame: state.frame, winnerId: winner.definitionId });
  } else {
    state.phase = "round-over";
    state.transitionFramesRemaining = PIT_ROUND_TRANSITION_FRAMES;
  }
}

function evaluateRound(state: PitCombatState): void {
  const [left, right] = state.fighters;
  if (left.health <= 0 && right.health <= 0) {
    finishRound(state, "double-ko", null);
  } else if (left.health <= 0) {
    finishRound(state, "ko", 1);
  } else if (right.health <= 0) {
    finishRound(state, "ko", 0);
  } else if (state.roundFramesRemaining <= 0) {
    const leftRatio = left.health / PIT_FIGHTERS[left.definitionId].maxHealth;
    const rightRatio = right.health / PIT_FIGHTERS[right.definitionId].maxHealth;
    if (leftRatio === rightRatio) finishRound(state, "draw", null);
    else finishRound(state, "timeout", leftRatio > rightRatio ? 0 : 1);
  }
}

interface PendingRupture {
  fighterSlot: 0 | 1;
  attackerSlot: 0 | 1;
  pushDirection: -1 | 1;
}

function collectRuptures(
  fighters: readonly [PitFighterState, PitFighterState],
  inputs: readonly [PitInput, PitInput],
): PendingRupture[] {
  const ruptures: PendingRupture[] = [];
  for (const slot of [0, 1] as const) {
    const fighter = fighters[slot];
    const input = inputs[slot] ?? {};
    const resourcePressed = Boolean(input.resource) && !fighter.inputLatch.resource;
    if (
      !resourcePressed ||
      fighter.health <= 0 ||
      fighter.phase !== "hitstun" ||
      fighter.comboHitsReceived < 2 ||
      fighter.traque < PIT_RUPTURE_COST ||
      fighter.ruptureUsedThisRound
    ) {
      continue;
    }
    const attackerSlot = (slot === 0 ? 1 : 0) as 0 | 1;
    ruptures.push({
      fighterSlot: slot,
      attackerSlot,
      pushDirection: fighters[attackerSlot].x >= fighter.x ? 1 : -1,
    });
  }
  return ruptures;
}

function applyRuptures(state: PitCombatState, ruptures: readonly PendingRupture[]): void {
  if (ruptures.length === 0) return;

  // Clear every eligible defender from the same pre-update snapshot first.
  // This prevents slot order from deciding the result when both fighters break.
  for (const rupture of ruptures) {
    const fighter = state.fighters[rupture.fighterSlot];
    fighter.traque = Math.max(0, fighter.traque - PIT_RUPTURE_COST);
    fighter.ruptureUsedThisRound = true;
    fighter.action = null;
    fighter.guard = null;
    fighter.crouching = false;
    fighter.phase = "idle";
    fighter.stunFrames = 0;
    fighter.knockdownFrames = 0;
    fighter.comboHitsReceived = 0;
    fighter.comboLastHitFrame = state.frame - PIT_COMBO_RESET_FRAMES - 1;
    fighter.velocityX = 0;
    fighter.wakeInvulnerabilityFrames = Math.max(
      fighter.wakeInvulnerabilityFrames,
      PIT_RUPTURE_INVULNERABILITY_FRAMES,
    );
    fighter.techniqueStatus = null;
    endCloak(state, fighter, "rupture", false);
  }

  for (const rupture of ruptures) {
    const fighter = state.fighters[rupture.fighterSlot];
    const attacker = state.fighters[rupture.attackerSlot];
    attacker.x = clampFighterX(attacker, attacker.x + rupture.pushDirection * PIT_RUPTURE_PUSHBACK);
    attacker.velocityX = 0;
    attacker.action = null;
    attacker.guard = null;
    attacker.crouching = false;
    if (
      attacker.phase === "knockdown" &&
      attacker.knockdownFrames >= PIT_RUPTURE_BLOCKSTUN_FRAMES
    ) {
      attacker.stunFrames = 0;
    } else {
      attacker.phase = "blockstun";
      attacker.stunFrames = Math.max(attacker.stunFrames, PIT_RUPTURE_BLOCKSTUN_FRAMES);
      attacker.knockdownFrames = 0;
    }
    attacker.comboHitsReceived = 0;
    attacker.comboLastHitFrame = state.frame - PIT_COMBO_RESET_FRAMES - 1;
    endCloak(state, attacker, "rupture", false);
    state.events.push({
      type: "rupture",
      frame: state.frame,
      fighterId: fighter.definitionId,
      attackerId: attacker.definitionId,
    });
  }

  resolvePushboxes(state.fighters[0], state.fighters[1]);
}

function updatePressureTraque(state: PitCombatState): void {
  const [left, right] = state.fighters;
  const distance = Math.abs(right.x - left.x);
  const pressureActive =
    left.health > 0 &&
    right.health > 0 &&
    distance >= PIT_PRESSURE_MIN_DISTANCE &&
    distance <= PIT_PRESSURE_MAX_DISTANCE;
  for (const fighter of state.fighters) {
    if (!pressureActive) {
      fighter.pressureFrames = 0;
      continue;
    }
    fighter.pressureFrames += 1;
    if (fighter.pressureFrames >= PIT_PRESSURE_GAIN_INTERVAL) {
      fighter.pressureFrames = 0;
      addTraque(state, fighter, 1, "pressure");
    }
  }
}

function beginNextRound(state: PitCombatState, inputs: readonly [PitInput, PitInput]): void {
  if (state.rules.stageJourney) state.stageJourney = createPitStageJourney(state.rules.stageJourney);
  const [left, right] = state.fighters;
  state.round += 1;
  state.pendingThrow = null;
  if (state.sourceThrowV109 !== undefined) state.sourceThrowV109 = null;
  if (state.sourceThrowV112 !== undefined) state.sourceThrowV112 = null;
  state.phase = "round";
  state.roundFramesRemaining = PIT_ROUND_FRAMES;
  state.transitionFramesRemaining = 0;
  state.fighters = [
    freshFighter(
      0,
      left.definitionId,
      left.roundsWon,
      latchFromInput(inputs[0] ?? {}, state.fighters[0].normalMovesRecipe),
      Math.min(left.traque, PIT_ROUND_TRAQUE_CARRY_CAP),
      left.variantId,
      left.movesetId,
      left.normalMovesRecipe,
      left.trackerTechnique,
    ),
    freshFighter(
      1,
      right.definitionId,
      right.roundsWon,
      latchFromInput(inputs[1] ?? {}, state.fighters[1].normalMovesRecipe),
      Math.min(right.traque, PIT_ROUND_TRAQUE_CARRY_CAP),
      right.variantId,
      right.movesetId,
      right.normalMovesRecipe,
      right.trackerTechnique,
    ),
  ];
  state.events.push({ type: "round-start", frame: state.frame, round: state.round });
}

function stepPitCombatInternal(
  current: PitCombatState,
  inputs: readonly [PitInput, PitInput],
  legacyV2Techniques: boolean,
  throwTechEnabled: boolean,
  stageJourneyEnabled = false,
  companionsEnabled = false,
  recallDroneEnabled = false,
  feralBoltsEnabled = false,
  nativeFeralMuzzleEnabled = false,
  authoredMovesetsEnabled = false,
): PitCombatState {
  if (current.phase === "match-over") {
    if (current.events.length === 0) return current;
    return cloneState(current);
  }

  const state = cloneState(current);
  if (!authoredMovesetsEnabled) for (const fighter of state.fighters) delete fighter.movesetId;
  state.frame += 1;

  if (state.phase === "round-over") {
    state.transitionFramesRemaining = Math.max(0, state.transitionFramesRemaining - 1);
    if (state.transitionFramesRemaining === 0) beginNextRound(state, inputs);
    return state;
  }

  if (state.rules.mode === "match") {
    state.roundFramesRemaining = Math.max(0, state.roundFramesRemaining - 1);
  }
  if (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 && state.sourceThrowV112 && state.sourceThrowV112.age < PIT_WORKBOOK_BACKWARD_THROW_LANDING_AGE_V112) {
    advanceWorkbookBackwardThrowV112(state, inputs);
    if (state.rules.mode === 'match') evaluateRound(state);
    reconcileWorkbookBackwardThrowV112(state);
    if (stageJourneyEnabled) finishPitStageJourneyFrame(state);
    return state;
  }
  if (usesPitWorkbookForwardThrowV112(state.rules.normalMoves) && state.sourceThrowV109 &&
    state.sourceThrowV109.age < PIT_WORKBOOK_THROW_LANDING_AGE_V109) {
    advanceWorkbookForwardThrowV109(state, inputs);
    if (state.rules.mode === 'match') evaluateRound(state);
    reconcileWorkbookForwardThrowV109(state);
    if (stageJourneyEnabled) finishPitStageJourneyFrame(state);
    return state;
  }
  if (throwTechEnabled && state.pendingThrow) {
    advancePendingThrow(state, inputs);
    if (state.rules.mode === "match") evaluateRound(state);
    if (companionsEnabled) state.techniqueEffects = state.techniqueEffects.filter(effect =>
      (effect.techniqueId !== PIT_TRACKER_HOUND.id && effect.techniqueId !== PIT_FALCONER_RECON_DRONE.id) || state.fighters[effect.ownerSlot].health > 0);
    if (state.phase !== "round") state.pendingThrow = null;
    if (stageJourneyEnabled) finishPitStageJourneyFrame(state);
    return state;
  }
  const previousLeft = cloneFighter(state.fighters[0]);
  const previousRight = cloneFighter(state.fighters[1]);
  const instinctActiveAtFrameStart = [
    previousLeft.survivalInstinctFrames > 0,
    previousRight.survivalInstinctFrames > 0,
  ] as const;
  const ruptures = collectRuptures(
    [previousLeft, previousRight],
    [inputs[0] ?? {}, inputs[1] ?? {}],
  );

  updateFighter(state, state.fighters[0], previousRight, inputs[0] ?? {});
  updateFighter(state, state.fighters[1], previousLeft, inputs[1] ?? {});
  resolvePushboxes(state.fighters[0], state.fighters[1]);
  applyRuptures(state, ruptures);
  let launchSweeps: ReadonlyMap<number, FeralLaunchSweep> = new Map();
  if (!legacyV2Techniques) {
    advanceTechniqueStatuses(state);
    launchSweeps = spawnTechniqueEffects(state, companionsEnabled, recallDroneEnabled, feralBoltsEnabled, nativeFeralMuzzleEnabled);
    advanceTechniqueEffects(state, launchSweeps);
    advancePitWorkbookDevicesV107(state);
    resolvePushboxes(state.fighters[0], state.fighters[1]);
  }

  // Every world-effect impact is gathered from one snapshot. A counter may
  // suppress the direct strike it intercepted; all other same-frame trades
  // remain valid before hitstun or KO changes either fighter.
  const techniqueImpacts: CollectedTechniqueImpacts = legacyV2Techniques
    ? { impacts: [], counteredSlots: new Set<0 | 1>() }
    : collectTechniqueImpacts(state, launchSweeps);
  const directImpacts = [
    collectImpact(
      state,
      state.fighters[0],
      state.fighters[1],
      legacyV2Techniques,
    ),
    collectImpact(
      state,
      state.fighters[1],
      state.fighters[0],
      legacyV2Techniques,
    ),
  ].filter(
    (impact): impact is PendingImpact =>
      impact !== null && !techniqueImpacts.counteredSlots.has(impact.attackerSlot),
  );
  // Source Scar S4 catches a real frontal contact. It has no offensive hitbox,
  // cannot parry a throw, and never erases or reflects a world projectile.
  const workbookCounters: PendingImpact[] = [];
  const countered = new Set<PendingImpact>();
  for (const incoming of directImpacts) {
    const defender = state.fighters[incoming.defenderSlot];
    const attacker = state.fighters[incoming.attackerSlot];
    if (incoming.kind === 'throw' || (defender.normalMovesRecipe !== PIT_WORKBOOK_COMBAT_RECIPE_V105 && !usesPitWorkbookMechanicsV106(defender.normalMovesRecipe)) ||
      defender.definitionId !== 'scar' || defender.action?.workbookMove !== 'S4' || defender.action.connected || defender.phase !== 'active' ||
      (attacker.x - defender.x) * defender.facing <= 0) continue;
    const move = getPitCombatAttackDefinition(defender, 'technique');
    const base = move.damage * getPitCombatFighterDefinition(defender).power;
    workbookCounters.push({attackerSlot: defender.slot, defenderSlot: attacker.slot, kind: 'technique', blocked: false,
      damage: damageAfterInstinct(attacker, Math.round(base)), stun: move.hitstun, pushback: move.pushback,
      knockdown: false, launchY: 0, combo: 1, comboDamageBase: base});
    countered.add(incoming);
  }
  const deviceImpacts = collectPitWorkbookDeviceImpactsV107(state);
  const allImpacts = [...techniqueImpacts.impacts, ...deviceImpacts, ...directImpacts.filter(impact => !countered.has(impact)), ...workbookCounters];
  const throws = directImpacts.filter((impact) => impact.kind === "throw");
  const strikes = allImpacts.filter((impact) => impact.kind !== "throw");
  if (throwTechEnabled && throws.length > 0 && strikes.length === 0) {
    if (throws.length === 2) {
      // Simultaneous active throws break symmetrically; neither array slot wins.
      finishThrowTech(state, throws[0].attackerSlot);
    } else {
      const impact = throws[0];
      if (state.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 && state.fighters[impact.attackerSlot].action?.workbookMove === 'TH_B') {
        const previous = impact.defenderSlot === 0 ? previousLeft : previousRight;
        const pressed = Boolean(inputs[impact.defenderSlot]?.throw) && !previous.inputLatch.throw;
        if (pressed && canTechThrow(state.fighters[impact.defenderSlot])) finishThrowTech(state, impact.attackerSlot);
        else beginWorkbookBackwardThrowV112(state, impact);
      } else if (usesPitWorkbookForwardThrowV112(state.rules.normalMoves) &&
        state.fighters[impact.attackerSlot].action?.workbookMove === 'TH_F') {
        const previous = impact.defenderSlot === 0 ? previousLeft : previousRight;
        const pressed = Boolean(inputs[impact.defenderSlot]?.throw) && !previous.inputLatch.throw;
        if (pressed && canTechThrow(state.fighters[impact.defenderSlot])) finishThrowTech(state, impact.attackerSlot);
        else beginWorkbookForwardThrowV109(state, impact);
      } else if (canTechThrow(state.fighters[impact.defenderSlot])) {
        const previous = impact.defenderSlot === 0 ? previousLeft : previousRight;
        const pressed = Boolean(inputs[impact.defenderSlot]?.throw) && !previous.inputLatch.throw;
        if (pressed) finishThrowTech(state, impact.attackerSlot);
        else beginThrowCapture(state, impact);
      } else {
        applyImpact(state, impact);
      }
    }
  } else {
    // An active strike wins over a capture; legacy V4 keeps its original trades.
    for (const pendingImpact of throwTechEnabled ? strikes : allImpacts) {
      const impact = sequenceImpact(state, pendingImpact);
      if (impact) applyImpact(state, impact);
    }
  }

  // Only newly launched native bolts bypassed the ordinary arena cull, above.
  // Their contact has now been resolved; no out-of-bounds effect enters a save.
  if (launchSweeps.size > 0) state.techniqueEffects = state.techniqueEffects.filter(effect =>
    !launchSweeps.has(effect.id) || (effect.y >= 0 && effect.y <= PIT_ARENA.height &&
      effect.x + PIT_FERAL_GUIDED_BOLTS.width >= PIT_ARENA.leftWall && effect.x <= PIT_ARENA.rightWall));

  reconcilePitWorkbookDeviceInventoryV107(state);
  updatePressureTraque(state);
  for (const slot of [0, 1] as const) {
    if (instinctActiveAtFrameStart[slot]) {
      state.fighters[slot].survivalInstinctFrames = Math.max(
        0,
        state.fighters[slot].survivalInstinctFrames - 1,
      );
    }
  }

  if (state.rules.mode === "match") evaluateRound(state);
  if (companionsEnabled) state.techniqueEffects = state.techniqueEffects.filter(effect =>
    (effect.techniqueId !== PIT_TRACKER_HOUND.id && effect.techniqueId !== PIT_FALCONER_RECON_DRONE.id) || state.fighters[effect.ownerSlot].health > 0);
  if (state.phase !== "round") state.pendingThrow = null;
  reconcileWorkbookForwardThrowV109(state);
  reconcileWorkbookBackwardThrowV112(state);
  if (stageJourneyEnabled) finishPitStageJourneyFrame(state);
  return state;
}

export function stepPitCombat(
  current: PitCombatState,
  inputs: readonly [PitInput, PitInput] = [{}, {}],
): PitCombatState {
  const state = stepPitCombatInternal(current, inputs, false, true, true, true, true, true, true, true);
  if (state.badlandsDestructionV1 && state.frame > current.frame) {
    const boxes = state.fighters.map(getPitFighterBoxes);
    const contacts: { token: string; box: PitBox }[] = [];
    state.fighters.forEach((fighter, slot) => {
      const box = boxes[slot].hitbox;
      if (box && fighter.action?.kind === 'attack') contacts.push({ token: `m:${slot}:${state.frame - fighter.action.frame}`, box });
    });
    for (const effect of state.techniqueEffects) {
      const technique = getPitTechniqueDefinitionForEffect(state, effect);
      if (effect.phase === 'active' && technique.damageScale > 0 && technique.device !== 'hound' && technique.device !== 'drone')
        contacts.push({ token: `p:${effect.ownerSlot}:${effect.id}`, box: getPitTechniqueCollisionBoxV106(state, effect) });
    }
    stepPitBadlandsDestructionV1(state, contacts, boxes.map(box => box.hurtbox));
  }
  return state;
}

/** Published V59–V91 engine V10: native Feral muzzle, shared imported hunters. */
export function stepPitCombatV10Compatibility(current: PitCombatState, inputs: readonly [PitInput, PitInput] = [{}, {}]): PitCombatState {
  return stepPitCombatInternal(current, inputs, false, true, true, true, true, true, true);
}

/** Published V58 engine V9: physical salvos at their historical logical origin. */
export function stepPitCombatV9Compatibility(current: PitCombatState, inputs: readonly [PitInput, PitInput] = [{}, {}]): PitCombatState {
  return stepPitCombatInternal(current, inputs, false, true, true, true, true, true, false);
}

/** Published V57 engine V8: recallable Falconer sensor, Feral's legacy floor trap. */
export function stepPitCombatV8Compatibility(current: PitCombatState, inputs: readonly [PitInput, PitInput] = [{}, {}]): PitCombatState {
  return stepPitCombatInternal(current, inputs, false, true, true, true, true, false);
}

/** Published V56 engine V7: ground hound and legacy expendable Falconer sensor. */
export function stepPitCombatV7Compatibility(current: PitCombatState, inputs: readonly [PitInput, PitInput] = [{}, {}]): PitCombatState {
  return stepPitCombatInternal(current, inputs, false, true, true, true, false);
}

/** Published V43–V55 engine V6: stage journeys, Tracker's original counter. */
export function stepPitCombatV6Compatibility(current: PitCombatState, inputs: readonly [PitInput, PitInput] = [{}, {}]): PitCombatState {
  return stepPitCombatInternal(current, inputs, false, true, true, false);
}

/** Published V38–V42 engine V5: throw tech, neutral single-scene arenas. */
export function stepPitCombatV5Compatibility(current: PitCombatState, inputs: readonly [PitInput, PitInput] = [{}, {}]): PitCombatState {
  return stepPitCombatInternal(current, inputs, false, true, false);
}

/** Published V29 replay rules: immediate throws, no capture window or tech. */
export function stepPitCombatV4Compatibility(
  current: PitCombatState,
  inputs: readonly [PitInput, PitInput] = [{}, {}],
): PitCombatState {
  return stepPitCombatInternal(current, inputs, false, false);
}

/** Verifies checksums from the published V2 replay engine before migration. */
export function stepPitCombatV2Compatibility(
  current: PitCombatState,
  inputs: readonly [PitInput, PitInput] = [{}, {}],
): PitCombatState {
  return stepPitCombatInternal(current, inputs, true, false);
}

export function rematchPitCombat(state: PitCombatState): PitCombatState {
  return createPitCombatState(
    state.fighters[0].definitionId,
    state.fighters[1].definitionId,
    { ...state.rules, arenaId: state.arenaId, houndVariantId: state.houndVariantId, variants: [state.fighters[0].variantId ?? null, state.fighters[1].variantId ?? null] },
  );
}

export function serializePitCombat(state: PitCombatState): string {
  return JSON.stringify(state);
}

const PIT_ATTACK_KINDS: readonly PitAttackKind[] = ["light", "medium", "heavy", "technique"];
const PIT_COMBAT_PHASES: readonly PitCombatPhase[] = ["idle", "startup", "active", "recovery", "hitstun", "blockstun", "knockdown"];
const PIT_CLOAK_PHASES: readonly PitCloakPhase[] = ["inactive", "startup", "active", "recovery"];
const PIT_TECHNIQUE_EFFECT_PHASES: readonly PitTechniqueEffectPhase[] = ["arming", "active", "returning"];
const PIT_TECHNIQUE_STATUS_KINDS: readonly PitTechniqueStatusKind[] = ["netted", "pinned", "tracked", "staggered"];
const PIT_TRAQUE_SOURCES: readonly Extract<PitCombatEvent, { type: "traque-gain" }>["source"][] = ["damage", "guard", "pressure", "instinct"];
const PIT_CLOAK_END_REASONS: readonly Extract<PitCombatEvent, { type: "cloak-end" }>["reason"][] = ["expired", "action", "hit", "rupture", "tracked"];
const PIT_MATCH_PHASES: readonly PitMatchPhase[] = ["round", "round-over", "match-over"];
const PIT_COMBAT_MODES: readonly PitCombatMode[] = ["match", "training"];
const PIT_RESULT_REASONS: readonly PitRoundResult["reason"][] = ["ko", "double-ko", "timeout", "draw"];

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isIntegerBetween(value: unknown, minimum: number, maximum: number): value is number {
  return Number.isInteger(value) && (value as number) >= minimum && (value as number) <= maximum;
}

function isFiniteBetween(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= minimum && value <= maximum;
}

function isFighterId(value: unknown): value is PitFighterId {
  return typeof value === "string" && Object.hasOwn(PIT_FIGHTERS, value);
}

function isArenaId(value: unknown): value is PitArenaId {
  return typeof value === "string" && Object.hasOwn(PIT_ARENAS, value);
}

function isAttackKind(value: unknown): value is PitAttackKind {
  return typeof value === "string" && PIT_ATTACK_KINDS.includes(value as PitAttackKind);
}

function isRoundResult(value: unknown, stateFrame: number, stateRound: number): value is PitRoundResult {
  if (!isRecord(value)) return false;
  if (!isIntegerBetween(value.round, 1, stateRound)) return false;
  if (!PIT_RESULT_REASONS.includes(value.reason as PitRoundResult["reason"])) return false;
  if (!(value.winnerId === null || isFighterId(value.winnerId))) return false;
  if (!isIntegerBetween(value.frame, 0, stateFrame)) return false;
  const reason = value.reason as PitRoundResult["reason"];
  return reason === "draw" || reason === "double-ko" ? value.winnerId === null : isFighterId(value.winnerId);
}

function isActionState(value: unknown, fighter: PitFighterState, phase: PitCombatPhase, stateFrame: number): value is PitActionState {
  if (!isRecord(value) || (value.kind !== "attack" && value.kind !== "throw" && value.kind !== "equipment") || typeof value.connected !== "boolean") return false;
  if ((value.kind === "throw" || value.kind === "equipment") && value.attack !== null) return false;
  if (value.kind === "attack" && !isAttackKind(value.attack)) return false;
  if (!Number.isInteger(value.frame) || (value.frame as number) < 0) return false;
  if (value.normalMove !== undefined && (!isPitWorkbookNormalKeyV104(value.normalMove) ||
    !isPitWorkbookRecipe(fighter.normalMovesRecipe) || value.kind !== 'attack' ||
    getPitWorkbookNormalV104(fighter.definitionId, value.normalMove)?.attack !== value.attack)) return false;
  if (value.workbookMove === 'TH_F' || value.workbookMove === 'TH_B') {
    if ((value.workbookMove === 'TH_B' ? fighter.normalMovesRecipe !== PIT_WORKBOOK_COMBAT_RECIPE_V112 : !usesPitWorkbookForwardThrowV112(fighter.normalMovesRecipe)) || !isPitWorkbookThrowFighterV109(fighter.definitionId) ||
      fighter.variantId !== undefined || value.kind !== 'throw' || value.attack !== null || value.normalMove !== undefined) return false;
  } else if (value.workbookMove !== undefined && ((fighter.normalMovesRecipe !== PIT_WORKBOOK_COMBAT_RECIPE_V105 && !usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe)) ||
    !(usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) ? (usesPitWorkbookDevicesV109(fighter.normalMovesRecipe) ? isPitWorkbookCombatMoveV107(fighter.definitionId, value.workbookMove) : isPitWorkbookCombatMoveV106(fighter.definitionId, value.workbookMove)) : isPitWorkbookCombatMoveV105(fighter.definitionId, value.workbookMove)) || value.normalMove !== undefined ||
    (value.workbookMove === 'EQUIP' ? value.kind !== 'equipment' || value.attack !== null || value.connected :
      value.kind !== 'attack' || value.attack !== (value.workbookMove === '6M' ? 'medium' : 'technique')))) return false;
  if (value.kind === 'equipment' && value.workbookMove !== 'EQUIP') return false;
  if (fighter.normalMovesRecipe && value.kind === 'attack' && value.attack !== 'technique' && value.normalMove === undefined && value.workbookMove !== '6M') return false;
  if (value.feralLauncherOrigin !== undefined &&
    (((value.workbookMove !== undefined && !(usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) && (value.workbookMove === 'S1' || value.workbookMove === 'SUPER'))) || (value.feralLauncherOrigin !== 'native' && value.feralLauncherOrigin !== 'legacy')) ||
      fighter.definitionId !== 'feral-hunter' || value.kind !== 'attack' || value.attack !== 'technique' ||
      (phase !== 'active' && phase !== 'recovery'))) return false;
  const sourceSalve = usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) && fighter.definitionId === 'feral-hunter' && (value.workbookMove === 'S1' || value.workbookMove === 'SUPER' && value.workbookSuperV106 !== undefined);
  const salveStart = value.workbookMove === 'SUPER' ? 48 : 23;
  if (sourceSalve && (value.frame as number) >= salveStart) {
    const volley=value.workbookVolleyV106;
    if (!isRecord(volley) || Object.keys(volley).length !== 3 || !isIntegerBetween(volley.volleyId,1,Number.MAX_SAFE_INTEGER-2) || !isFiniteBetween(volley.targetX,-PIT_ARENA.width,PIT_ARENA.width*2) || !isFiniteBetween(volley.targetY,0,PIT_ARENA.height)) return false;
  } else if (value.workbookVolleyV106 !== undefined) return false;
  if (value.workbookSuperV106 !== undefined) {
    const confirmed=value.workbookSuperV106;
    if (!usesPitWorkbookMechanicsV106(fighter.normalMovesRecipe) || value.workbookMove !== 'SUPER' || !value.connected || !isRecord(confirmed) || Object.keys(confirmed).length !== 2 || !isIntegerBetween(confirmed.confirmedFrame, Math.max(1,stateFrame-(value.frame as number)+24), Math.min(stateFrame,stateFrame-(value.frame as number)+31)) || typeof confirmed.followupConnected !== 'boolean' || (value.frame as number) < 24 || confirmed.followupConnected && (fighter.definitionId !== 'scar' || (value.frame as number) < 40)) return false;
  }
  const action = value as unknown as PitActionState;
  return action.frame < actionDuration(action, fighter) && phaseForAction(action, fighter) === phase;
}

function isInputLatch(value: unknown): value is PitInputLatch {
  return isRecord(value) &&
    typeof value.jump === "boolean" &&
    typeof value.throw === "boolean" &&
    typeof value.resource === "boolean" &&
    (value.attack === null || isAttackKind(value.attack));
}

function isTechniqueStatusState(value: unknown): value is PitTechniqueStatusState {
  if (!isRecord(value) || !PIT_TECHNIQUE_STATUS_KINDS.includes(value.kind as PitTechniqueStatusKind)) {
    return false;
  }
  if (!isFighterId(value.sourceFighterId)) return false;
  const sourceTechnique = value.sourceFighterId === 'feral-hunter' && value.kind === 'pinned'
    ? PIT_FERAL_LEGACY_TRAP : PIT_FIGHTERS[value.sourceFighterId].technique;
  return sourceTechnique.status === value.kind &&
    isIntegerBetween(value.framesRemaining, 1, sourceTechnique.statusFrames);
}

function isFighterState(value: unknown, slot: 0 | 1, stateFrame: number): value is PitFighterState {
  if (!isRecord(value) || value.slot !== slot || !isFighterId(value.definitionId)) return false;
  const fighterId = value.definitionId;
  if (value.trackerTechnique !== undefined && (fighterId !== 'tracker' || !isPitTrackerTechniqueRecipe(value.trackerTechnique))) return false;
  if (value.variantId !== undefined && (typeof value.variantId !== 'string' || !getPitUserVariant(fighterId, value.variantId))) return false;
  if (value.movesetId !== undefined && (typeof value.movesetId !== 'string' ||
    getPitAuthoredMovesetV92(fighterId, typeof value.variantId === 'string' ? value.variantId : undefined)?.id !== value.movesetId)) return false;
  if (value.normalMovesRecipe !== undefined && (!isPitWorkbookRecipe(value.normalMovesRecipe) ||
    !ownsPitWorkbookNormalsV104(fighterId, typeof value.variantId === 'string' ? value.variantId : undefined))) return false;
  if (usesPitWorkbookMechanicsV106(value.normalMovesRecipe) ? !validPitWorkbookMotionV106(value.workbookMotion, stateFrame) : value.workbookMotion !== undefined) return false;
  if (isRecord(value.inputLatch) && (usesPitWorkbookMechanicsV106(value.normalMovesRecipe)
    ? value.inputLatch.workbookAction !== null && !(usesPitWorkbookDevicesV109(value.normalMovesRecipe) ? isPitWorkbookActionInputV107(value.inputLatch.workbookAction) : isPitWorkbookActionInputV106(value.inputLatch.workbookAction))
    : value.normalMovesRecipe === PIT_WORKBOOK_COMBAT_RECIPE_V105
    ? value.inputLatch.workbookAction !== null && value.inputLatch.workbookAction !== 'equipment' && value.inputLatch.workbookAction !== 'contact' && value.inputLatch.workbookAction !== 'counter'
    : value.inputLatch.workbookAction !== undefined)) return false;
  const fighter = value as unknown as PitFighterState;
  const definition = getPitCombatFighterDefinition(fighter);
  if (definition.canCloak === false && (value.cloakPhase !== 'inactive' || value.cloakFramesRemaining !== 0 || value.cloakCooldownFrames !== 0)) return false;
  if (!PIT_COMBAT_PHASES.includes(value.phase as PitCombatPhase)) return false;
  const phase = value.phase as PitCombatPhase;
  const actionValid = value.action === null || isActionState(value.action, fighter, phase, stateFrame);
  if (isRecord(value.action) && value.action.feralLauncherOrigin !== undefined &&
    (value.variantId !== undefined || (value.action.feralLauncherOrigin === 'native' &&
      (value.grounded !== true || value.crouching !== false || value.guard === 'low')))) return false;
  if (!pitHasShoulderPlasma(fighterId, typeof value.variantId === 'string' ? value.variantId : undefined) &&
    isRecord(value.action) && value.action.attack === 'technique') return false;
  if (!actionValid || ((phase === "startup" || phase === "active" || phase === "recovery") !== (value.action !== null))) return false;
  if (!isFiniteBetween(value.x, minFighterX(value as unknown as PitFighterState), maxFighterX(value as unknown as PitFighterState))) return false;
  if (!isFiniteBetween(value.y, 0, PIT_ARENA.height)) return false;
  if (!isFiniteBetween(value.velocityX, -100, 100) || !isFiniteBetween(value.velocityY, -MAX_FALL_SPEED, 20)) return false;
  if (value.facing !== -1 && value.facing !== 1) return false;
  if (!isIntegerBetween(value.health, 0, definition.maxHealth)) return false;
  if (typeof value.grounded !== "boolean" || typeof value.crouching !== "boolean") return false;
  if (!(value.guard === null || value.guard === "high" || value.guard === "low")) return false;
  if (!isIntegerBetween(value.stunFrames, 0, 120) || !isIntegerBetween(value.knockdownFrames, 0, 120)) return false;
  if (!isIntegerBetween(value.wakeInvulnerabilityFrames, 0, 120)) return false;
  if (!isIntegerBetween(value.comboHitsReceived, 0, PIT_MAX_COMBO_HITS)) return false;
  if (!isIntegerBetween(value.comboLastHitFrame, -PIT_COMBO_RESET_FRAMES, stateFrame)) return false;
  if (!isIntegerBetween(value.roundsWon, 0, 2) || !isInputLatch(value.inputLatch)) return false;
  if (!isIntegerBetween(value.traque, 0, PIT_MAX_TRAQUE)) return false;
  if (!isIntegerBetween(value.pressureFrames, 0, PIT_PRESSURE_GAIN_INTERVAL - 1)) return false;
  if (typeof value.ruptureUsedThisRound !== "boolean" || typeof value.survivalTriggeredThisRound !== "boolean") return false;
  if (!isIntegerBetween(value.survivalInstinctFrames, 0, PIT_INSTINCT_FRAMES)) return false;
  if (!value.survivalTriggeredThisRound && value.survivalInstinctFrames !== 0) return false;
  if (!PIT_CLOAK_PHASES.includes(value.cloakPhase as PitCloakPhase)) return false;
  const cloakPhase = value.cloakPhase as PitCloakPhase;
  const cloakFrameMaximum = cloakPhase === "startup"
    ? PIT_CLOAK_STARTUP_FRAMES
    : cloakPhase === "active"
      ? PIT_CLOAK_ACTIVE_FRAMES
      : cloakPhase === "recovery"
        ? PIT_CLOAK_RECOVERY_FRAMES
        : 0;
  if (!isIntegerBetween(value.cloakFramesRemaining, cloakPhase === "inactive" ? 0 : 1, cloakFrameMaximum)) return false;
  if (!isIntegerBetween(value.cloakCooldownFrames, 0, PIT_CLOAK_COOLDOWN_FRAMES)) return false;
  if (!(value.techniqueStatus === null || isTechniqueStatusState(value.techniqueStatus))) return false;
  if (cloakPhase !== "inactive" && value.cloakCooldownFrames !== 0) return false;
  if (
    (cloakPhase === "startup" || cloakPhase === "active") &&
    (phase !== "idle" || value.action !== null || value.guard !== null)
  ) {
    return false;
  }
  if (cloakPhase === "startup" && (!value.grounded || value.crouching)) return false;
  if ((phase === "hitstun" || phase === "blockstun") && value.stunFrames === 0) return false;
  if (phase === "knockdown" && value.knockdownFrames === 0) return false;
  return !(value.grounded === true && value.y !== 0);
}

function validWorkbookBackwardThrowV112(state: PitCombatState): boolean {
  if (state.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) return state.sourceThrowV112 === undefined;
  if (!Object.hasOwn(state, 'sourceThrowV112') || state.rules.normalMoves !== PIT_WORKBOOK_COMBAT_RECIPE_V112 ||
    state.pendingThrow !== null || state.fighters.some(f => !isPitWorkbookThrowFighterV109(f.definitionId) || f.variantId !== undefined)) return false;
  const pending = state.sourceThrowV112, spec = PIT_WORKBOOK_BACKWARD_THROW_V112;
  const landing = PIT_WORKBOOK_BACKWARD_THROW_LANDING_AGE_V112;
  if (pending === null) return state.phase !== 'round' || !state.fighters.some(f => f.action?.workbookMove === 'TH_B' && f.action.connected && f.action.frame < getPitWorkbookBackwardThrowActionFrameV112(landing));
  if (!isRecord(pending) || Object.keys(pending).length !== 10 || state.sourceThrowV109 !== null || state.phase !== 'round' ||
    typeof pending.techEligible !== 'boolean' || pending.attackerSlot !== 0 && pending.attackerSlot !== 1 ||
    pending.direction !== -1 && pending.direction !== 1 || pending.defenderFacing !== -1 && pending.defenderFacing !== 1 ||
    !isIntegerBetween(pending.actionFrame, spec.startup, spec.startup + spec.active - 1) ||
    !isIntegerBetween(pending.capturedFrame, pending.actionFrame + 1, state.frame) ||
    !isIntegerBetween(pending.age, 0, landing + 59) || pending.age !== state.frame - pending.capturedFrame) return false;
  const attacker = state.fighters[pending.attackerSlot], defender = state.fighters[pending.attackerSlot === 0 ? 1 : 0];
  if (!isFiniteBetween(pending.attackerX, minFighterX(attacker), maxFighterX(attacker)) ||
    !isFiniteBetween(pending.defenderX, minFighterX(defender), maxFighterX(defender)) ||
    !isFiniteBetween(pending.destinationX, minFighterX(defender), maxFighterX(defender))) return false;
  const close = (a: number, b: number) => Math.abs(a - b) < 1e-7;
  const widthA = getPitCombatFighterDefinition(attacker).bodyWidth, widthD = getPitCombatFighterDefinition(defender).bodyWidth;
  const gap = (pending.defenderX - pending.attackerX) * pending.direction;
  if (gap < (widthA + widthD) / 2 - 1e-7 || gap >= widthA * .2 + spec.range + widthD / 2 ||
    !close(pending.destinationX, clampFighterX(defender, pending.attackerX - pending.direction * spec.distance)) ||
    (pending.attackerX - pending.destinationX) * pending.direction < (widthA + widthD) / 2) return false;
  const position = getPitWorkbookBackwardThrowPositionV112(pending as unknown as PitWorkbookBackwardThrowStateV112);
  if (!close(defender.x, position.x) || !close(defender.y, position.y) || defender.grounded !== (position.y === 0) ||
    defender.facing !== pending.defenderFacing || defender.velocityX !== 0 || defender.velocityY !== 0 || defender.action !== null) return false;
  if (pending.age >= landing) {
    const duration = defender.health === 0 && state.rules.mode === 'training' ? 60 : spec.knockdownTicks;
    return defender.phase === 'knockdown' && defender.comboLastHitFrame === pending.capturedFrame + landing &&
      defender.knockdownFrames === duration - (pending.age - landing);
  }
  return attacker.grounded && attacker.y === 0 && close(attacker.x, pending.attackerX) && attacker.facing === pending.direction &&
    attacker.velocityX === 0 && attacker.velocityY === 0 && attacker.action?.kind === 'throw' && attacker.action.workbookMove === 'TH_B' &&
    attacker.action.connected && attacker.action.frame === getPitWorkbookBackwardThrowActionFrameV112(pending.age, pending.actionFrame) &&
    defender.health > 0 && defender.phase === 'hitstun' && defender.stunFrames === 1 && defender.knockdownFrames === 0 && !defender.crouching && defender.guard === null;
}

function validWorkbookForwardThrowV109(state: PitCombatState): boolean {
  if (!usesPitWorkbookForwardThrowV112(state.rules.normalMoves)) return state.sourceThrowV109 === undefined;
  if (!Object.hasOwn(state, 'sourceThrowV109') || state.pendingThrow !== null ||
    !usesPitWorkbookForwardThrowV112(state.rules.normalMoves) ||
    state.fighters.some(fighter => !isPitWorkbookThrowFighterV109(fighter.definitionId) || fighter.variantId !== undefined)) return false;
  const pending = state.sourceThrowV109;
  if (pending === null) return state.phase !== 'round' || !state.fighters.some(fighter =>
    fighter.action?.workbookMove === 'TH_F' && fighter.action.connected &&
    fighter.action.frame < getPitWorkbookThrowActionFrameV109(PIT_WORKBOOK_THROW_LANDING_AGE_V109));
  if (!isRecord(pending) || Object.keys(pending).length !== 10 || state.phase !== 'round' ||
    typeof pending.techEligible !== 'boolean' ||
    pending.attackerSlot !== 0 && pending.attackerSlot !== 1 ||
    pending.direction !== -1 && pending.direction !== 1 ||
    pending.defenderFacing !== -1 && pending.defenderFacing !== 1 ||
    !isIntegerBetween(pending.actionFrame, PIT_WORKBOOK_FORWARD_THROW_V109.startup,
      PIT_WORKBOOK_FORWARD_THROW_V109.startup + PIT_WORKBOOK_FORWARD_THROW_V109.active - 1) ||
    !isIntegerBetween(pending.capturedFrame, pending.actionFrame + 1, state.frame) ||
    !isIntegerBetween(pending.age, 0, PIT_WORKBOOK_THROW_LANDING_AGE_V109 + 59) ||
    pending.age !== state.frame - pending.capturedFrame) return false;
  const attacker = state.fighters[pending.attackerSlot];
  const defender = state.fighters[pending.attackerSlot === 0 ? 1 : 0];
  if (!isFiniteBetween(pending.attackerX, minFighterX(attacker), maxFighterX(attacker)) ||
    !isFiniteBetween(pending.defenderX, minFighterX(defender), maxFighterX(defender)) ||
    !isFiniteBetween(pending.destinationX, minFighterX(defender), maxFighterX(defender))) return false;
  const close = (a: number, b: number) => Math.abs(a - b) < 1e-7;
  const aWidth = getPitCombatFighterDefinition(attacker).bodyWidth;
  const dWidth = getPitCombatFighterDefinition(defender).bodyWidth;
  const gap = (pending.defenderX - pending.attackerX) * pending.direction;
  if (gap < (aWidth + dWidth) / 2 - 1e-7 ||
    gap >= aWidth * .2 + PIT_WORKBOOK_FORWARD_THROW_V109.range + dWidth / 2 ||
    !close(pending.destinationX, clampFighterX(defender,
      pending.defenderX + pending.direction * PIT_WORKBOOK_FORWARD_THROW_V109.distance))) return false;
  const position = getPitWorkbookThrowPositionV109(pending as unknown as PitWorkbookThrowStateV109);
  if (!close(defender.x, position.x) || !close(defender.y, position.y) ||
    defender.grounded !== (position.y === 0) || defender.facing !== pending.defenderFacing ||
    defender.velocityX !== 0 || defender.velocityY !== 0 || defender.action !== null) return false;
  if (pending.age >= PIT_WORKBOOK_THROW_LANDING_AGE_V109) {
    const duration = defender.health === 0 && state.rules.mode === 'training' ? 60 : PIT_WORKBOOK_FORWARD_THROW_V109.knockdownTicks;
    return defender.phase === 'knockdown' &&
      defender.comboLastHitFrame === pending.capturedFrame + PIT_WORKBOOK_THROW_LANDING_AGE_V109 &&
      defender.knockdownFrames === duration - (pending.age - PIT_WORKBOOK_THROW_LANDING_AGE_V109);
  }
  return attacker.grounded && attacker.y === 0 && close(attacker.x, pending.attackerX) &&
    attacker.facing === pending.direction && attacker.velocityX === 0 && attacker.velocityY === 0 &&
    attacker.action?.kind === 'throw' && attacker.action.workbookMove === 'TH_F' && attacker.action.connected &&
    attacker.action.frame === getPitWorkbookThrowActionFrameV109(pending.age, pending.actionFrame) &&
    defender.health > 0 && defender.phase === 'hitstun' && defender.stunFrames === 1 &&
    defender.knockdownFrames === 0 && !defender.crouching && defender.guard === null;
}

function isTechniqueEffectState(
  value: unknown,
  fighters: readonly [PitFighterState, PitFighterState],
): value is PitTechniqueEffectState {
  if (!isRecord(value) || !isIntegerBetween(value.id, 1, Number.MAX_SAFE_INTEGER)) return false;
  if (value.ownerSlot !== 0 && value.ownerSlot !== 1) return false;
  const owner = fighters[value.ownerSlot];
  if (usesPitWorkbookMechanicsV106(owner.normalMovesRecipe) ? !(isPitWorkbookProjectileV106(owner.definitionId, value.workbookMove) || owner.definitionId === 'feral-hunter' && value.workbookMove === 'SUPER') : value.workbookMove !== undefined) return false;
  const technique = owner.definitionId === 'feral-hunter' && value.techniqueId === PIT_FERAL_LEGACY_TRAP.id
    ? PIT_FERAL_LEGACY_TRAP : owner.definitionId === 'tracker' && value.techniqueId === PIT_TRACKER_LEGACY_COUNTER.id
    ? PIT_TRACKER_LEGACY_COUNTER : owner.definitionId === 'falconer' && value.techniqueId === PIT_FALCONER_LEGACY_DRONE.id
      ? PIT_FALCONER_LEGACY_DRONE : getPitCombatFighterDefinition(owner).technique;
  if (!pitHasShoulderPlasma(owner.definitionId, owner.variantId)) return false;
  if (value.techniqueId !== technique.id) return false;
  if (!isFiniteBetween(value.x, PIT_ARENA.leftWall - technique.width, PIT_ARENA.rightWall)) return false;
  if (!isFiniteBetween(value.y, 0, PIT_ARENA.height)) return false;
  if (value.direction !== -1 && value.direction !== 1) return false;
  if (!isIntegerBetween(value.age, 0, technique.lifetimeFrames)) return false;
  if (!PIT_TECHNIQUE_EFFECT_PHASES.includes(value.phase as PitTechniqueEffectPhase)) return false;
  const recalledEntity = technique.device === 'hound' || technique.id === PIT_FALCONER_RECON_DRONE.id;
  if (!isIntegerBetween(value.hitCount, 0, recalledEntity ? 1 : technique.maxHits - 1)) return false;
  if (!isIntegerBetween(value.rehitFrames, 0, technique.rehitFrames)) return false;
  if (technique.id === PIT_FERAL_GUIDED_BOLTS.id) {
    const bolt = value.bolt;
    if (!isRecord(bolt) || Object.keys(bolt).length !== 7 ||
      !isIntegerBetween(bolt.volleyId, 1, value.id as number) || ![0, 1, 2].includes(bolt.index as number) ||
      value.id !== (bolt.volleyId as number) + (bolt.index as number) ||
      typeof bolt.guided !== 'boolean' || bolt.guided !== pitFeralHasTargetingMask(owner.variantId) ||
      !isFiniteBetween(bolt.targetX, -PIT_ARENA.width, PIT_ARENA.width * 2) ||
      !isFiniteBetween(bolt.targetY, 0, PIT_ARENA.height) ||
      !isFiniteBetween(bolt.velocityX, -technique.speed, technique.speed) ||
      !isFiniteBetween(bolt.velocityY, -technique.speed, technique.speed) ||
      Math.abs(Math.hypot(bolt.velocityX as number, bolt.velocityY as number) - technique.speed) > .000001 ||
      (!bolt.guided && bolt.velocityY !== 0) || value.phase !== 'active') return false;
  } else if (value.bolt !== undefined) return false;
  const phase = value.phase as PitTechniqueEffectPhase;
  if (phase === "arming" && (technique.armFrames === 0 || value.age >= technique.armFrames)) return false;
  if (phase === "returning" && (
    technique.motion !== "returning" ||
    technique.returnFrame === null ||
    (!recalledEntity && value.age < technique.returnFrame)
  )) {
    return false;
  }
  if (technique.device === 'hound' && (value.y !== 0 || (value.hitCount === 1 && phase !== 'returning'))) return false;
  if (technique.id === PIT_FALCONER_RECON_DRONE.id && value.hitCount === 1 && phase !== 'returning') return false;
  if (
    phase === "active" &&
    technique.motion === "returning" &&
    technique.returnFrame !== null &&
    value.age >= technique.returnFrame
  ) {
    return false;
  }
  return true;
}

function isCombatEvent(value: unknown, stateFrame: number, stateRound: number, fighterIds: readonly PitFighterId[]): value is PitCombatEvent {
  if (!isRecord(value) || !isIntegerBetween(value.frame, 0, stateFrame) || typeof value.type !== "string") return false;
  const knownFighter = (candidate: unknown) => isFighterId(candidate) && fighterIds.includes(candidate);
  if (value.type === 'workbook-device-v107') return Object.keys(value).length === 8 && knownFighter(value.fighterId) && isIntegerBetween(value.deviceId,1,Number.MAX_SAFE_INTEGER) && (value.kind === 'mine' || value.kind === 'shuriken') && ['placed','launched','armed','destroyed','expired','detonated','consumed'].includes(value.event as string) && isFiniteBetween(value.x,-PIT_ARENA.width,PIT_ARENA.width*2) && isFiniteBetween(value.y,0,PIT_ARENA.height);
  if (value.type === "round-start") return isIntegerBetween(value.round, 1, stateRound);
  if (value.type === "attack-start") return knownFighter(value.fighterId) && isAttackKind(value.attack);
  if (
    value.type === "throw-start" ||
    value.type === "combo-break" ||
    value.type === "survival-instinct" ||
    value.type === "cloak-start"
  ) {
    return knownFighter(value.fighterId);
  }
  if (value.type === "traque-gain") {
    return knownFighter(value.fighterId) &&
      isIntegerBetween(value.amount, 1, PIT_MAX_TRAQUE) &&
      PIT_TRAQUE_SOURCES.includes(value.source as Extract<PitCombatEvent, { type: "traque-gain" }>["source"]);
  }
  if (value.type === "rupture") {
    return knownFighter(value.fighterId) &&
      knownFighter(value.attackerId) &&
      value.fighterId !== value.attackerId;
  }
  if (value.type === "cloak-end") {
    return knownFighter(value.fighterId) &&
      PIT_CLOAK_END_REASONS.includes(value.reason as Extract<PitCombatEvent, { type: "cloak-end" }>["reason"]);
  }
  if (value.type === "stage-transfer") {
    return value.from === "sas" && value.to === "court" && (value.exitSide === -1 || value.exitSide === 1)
      && knownFighter(value.attackerId) && knownFighter(value.defenderId) && value.attackerId !== value.defenderId;
  }
  if (value.type === "throw-caught" || value.type === "throw-tech") {
    return knownFighter(value.attackerId) && knownFighter(value.defenderId) && value.attackerId !== value.defenderId;
  }
  if (value.type === "block") {
    return knownFighter(value.attackerId) && knownFighter(value.defenderId) && value.attackerId !== value.defenderId &&
      isAttackKind(value.attack) && isIntegerBetween(value.damage, 0, 1_000);
  }
  if (value.type === "hit") {
    return knownFighter(value.attackerId) && knownFighter(value.defenderId) && value.attackerId !== value.defenderId &&
      (value.attack === "throw" || isAttackKind(value.attack)) && isIntegerBetween(value.damage, 1, 1_000) &&
      isIntegerBetween(value.combo, 1, PIT_MAX_COMBO_HITS) && typeof value.antiAir === "boolean";
  }
  if (value.type === "round-end") return isRoundResult(value.result, stateFrame, stateRound);
  return value.type === "match-end" && knownFighter(value.winnerId);
}

function migratePitCombatState(candidate: unknown): unknown {
  if (isRecord(candidate) && typeof candidate.version === 'number' && candidate.version < 11 &&
    ((isRecord(candidate.rules) && candidate.rules.trackerTechnique !== undefined) ||
      (Array.isArray(candidate.fighters) && candidate.fighters.some(fighter => isRecord(fighter) && fighter.trackerTechnique !== undefined)))) return candidate;
  if (isRecord(candidate) && typeof candidate.version === 'number' && candidate.version < 11 &&
    ((isRecord(candidate.rules) && candidate.rules.normalMoves !== undefined) ||
      (Array.isArray(candidate.fighters) && candidate.fighters.some(fighter => isRecord(fighter) &&
        (fighter.normalMovesRecipe !== undefined || (isRecord(fighter.action) && fighter.action.normalMove !== undefined)))))) return candidate;
  if (isRecord(candidate) && typeof candidate.version === 'number' && candidate.version < 11 &&
    Array.isArray(candidate.fighters) && candidate.fighters.some(fighter => isRecord(fighter) && fighter.movesetId !== undefined)) return candidate;
  if (isRecord(candidate) && typeof candidate.version === 'number' && candidate.version < 10 &&
    Array.isArray(candidate.fighters) && candidate.fighters.some(fighter => isRecord(fighter) &&
      isRecord(fighter.action) && fighter.action.feralLauncherOrigin !== undefined)) return candidate;
  if (isRecord(candidate) && typeof candidate.version === 'number' && candidate.version < 7 && candidate.houndVariantId !== undefined) return candidate;
  if (isRecord(candidate) && typeof candidate.version === 'number' && candidate.version < 9 &&
    Array.isArray(candidate.techniqueEffects) && candidate.techniqueEffects.some(effect =>
      isRecord(effect) && (effect.techniqueId === PIT_FERAL_GUIDED_BOLTS.id || effect.bolt !== undefined))) return candidate;
  if (!isRecord(candidate) ||
    ![1, 2, 4, 5, 6, 7, 8, 9, 10, PIT_STATE_VERSION, PIT_WORKBOOK_NORMALS_STATE_VERSION_V104, PIT_WORKBOOK_COMBAT_STATE_VERSION_V105, PIT_WORKBOOK_COMBAT_STATE_VERSION_V106, PIT_WORKBOOK_COMBAT_STATE_VERSION_V107, PIT_WORKBOOK_COMBAT_STATE_VERSION_V109, PIT_WORKBOOK_COMBAT_STATE_VERSION_V112].includes(candidate.version as number) ||
    !Array.isArray(candidate.fighters)) {
    return candidate;
  }
  const legacyV1 = candidate.version === 1;
  // Resume an old combat snapshot with one owned sensor. Input archives use
  // their explicit compatibility stepper and never pass through this migration.
  const migratedDroneOwners = new Set<unknown>();
  const techniqueEffects = Array.isArray(candidate.techniqueEffects) && (candidate.version as number) < 8
    ? candidate.techniqueEffects.flatMap((effect: unknown) => {
      if (!isRecord(effect) || effect.techniqueId !== PIT_FALCONER_LEGACY_DRONE.id) return [effect];
      if (migratedDroneOwners.has(effect.ownerSlot)) return [];
      migratedDroneOwners.add(effect.ownerSlot);
      return [{ ...effect, techniqueId: PIT_FALCONER_RECON_DRONE.id,
        phase: typeof effect.age === 'number' && effect.age >= PIT_FALCONER_RECON_DRONE.returnFrame! ? 'returning' : effect.phase }];
    }) : candidate.techniqueEffects ?? [];
  return {
    ...candidate,
    version: candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 : candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 : candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 : candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 : candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 ? PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 : candidate.version === PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 ? PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 : PIT_STATE_VERSION,
    ...([1, 2, 4].includes(candidate.version as number) ? { pendingThrow: null } : {}),
    techniqueEffects,
    nextTechniqueEffectId: candidate.nextTechniqueEffectId ?? 1,
    fighters: candidate.fighters.map((fighter) => {
      if (!isRecord(fighter)) return fighter;
      const inputLatch = legacyV1 && isRecord(fighter.inputLatch)
        ? { ...fighter.inputLatch, resource: false }
        : fighter.inputLatch;
      return {
        ...fighter,
        ...((candidate.version as number) < 10 && fighter.definitionId === 'feral-hunter' &&
          fighter.variantId === undefined && isRecord(fighter.action) &&
          fighter.action.kind === 'attack' && fighter.action.attack === 'technique' &&
          (fighter.phase === 'active' || fighter.phase === 'recovery')
          ? { action: { ...fighter.action, feralLauncherOrigin: 'legacy' } } : {}),
        ...(legacyV1 ? {
          traque: 0,
          pressureFrames: 0,
          ruptureUsedThisRound: false,
          survivalTriggeredThisRound: false,
          survivalInstinctFrames: 0,
          cloakPhase: "inactive",
          cloakFramesRemaining: 0,
          cloakCooldownFrames: 0,
        } : {}),
        techniqueStatus: fighter.techniqueStatus ?? null,
        inputLatch,
      };
    }),
  };
}

export function deserializePitCombat(serialized: string): PitCombatState {
  let candidate: unknown;
  try {
    candidate = migratePitCombatState(JSON.parse(serialized));
  } catch {
    throw new Error("Invalid or incompatible THE PIT combat state.");
  }
  if (!isRecord(candidate) ||
    !(candidate.pendingThrow === null || (
      isRecord(candidate.pendingThrow) &&
      Object.keys(candidate.pendingThrow).length === 3 &&
      (candidate.pendingThrow.attackerSlot === 0 || candidate.pendingThrow.attackerSlot === 1) &&
      isIntegerBetween(candidate.pendingThrow.capturedFrame, 1, candidate.frame as number) &&
      isIntegerBetween(candidate.pendingThrow.framesRemaining, 1, PIT_THROW_TECH_WINDOW_FRAMES) &&
      (candidate.frame as number) - (candidate.pendingThrow.capturedFrame as number) ===
        PIT_THROW_TECH_WINDOW_FRAMES - (candidate.pendingThrow.framesRemaining as number) &&
      candidate.phase === "round" &&
      Array.isArray(candidate.fighters) &&
      candidate.fighters.every((fighter) => isRecord(fighter) && fighter.grounded === true &&
        fighter.health as number > 0 && fighter.phase === "blockstun" && fighter.action === null &&
        fighter.stunFrames === 1 && fighter.velocityX === 0 && fighter.velocityY === 0)
    )) ||
    (candidate.version !== PIT_STATE_VERSION && candidate.version !== PIT_WORKBOOK_NORMALS_STATE_VERSION_V104 && candidate.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V105 && candidate.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V106 && candidate.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 && candidate.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 && candidate.version !== PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) ||
    candidate.tickRate !== PIT_TICK_RATE ||
    !isArenaId(candidate.arenaId) ||
    !isRecord(candidate.rules) ||
    !PIT_COMBAT_MODES.includes(candidate.rules.mode as PitCombatMode) ||
    !validPitBadlandsDestructionV1(candidate.badlandsDestructionV1, candidate.arenaId, candidate.rules.mode) ||
    (candidate.rules.normalMoves !== undefined && !isPitWorkbookRecipe(candidate.rules.normalMoves)) ||
    ((candidate.version === PIT_WORKBOOK_NORMALS_STATE_VERSION_V104) !== (candidate.rules.normalMoves === PIT_WORKBOOK_NORMALS_RECIPE_V104)) ||
    ((candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V105) !== (candidate.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V105)) ||
    ((candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V106) !== (candidate.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V106)) ||
    ((candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107) !== (candidate.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V107)) ||
    ((candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109) !== (candidate.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V109)) ||
    ((candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112) !== (candidate.rules.normalMoves === PIT_WORKBOOK_COMBAT_RECIPE_V112)) ||
    !validPitStageJourney(candidate.stageJourney, candidate.rules.stageJourney, candidate.arenaId, candidate.frame as number) ||
    !isIntegerBetween(candidate.frame, 0, Number.MAX_SAFE_INTEGER) ||
    !PIT_MATCH_PHASES.includes(candidate.phase as PitMatchPhase) ||
    !isIntegerBetween(candidate.round, 1, 9_999) ||
    !isIntegerBetween(candidate.roundFramesRemaining, 0, PIT_ROUND_FRAMES) ||
    !isIntegerBetween(candidate.transitionFramesRemaining, 0, PIT_ROUND_TRANSITION_FRAMES) ||
    !Array.isArray(candidate.fighters) || candidate.fighters.length !== 2 ||
    !Array.isArray(candidate.techniqueEffects) ||
    candidate.techniqueEffects.length > PIT_MAX_TECHNIQUE_EFFECTS ||
    !isIntegerBetween(candidate.nextTechniqueEffectId, 1, Number.MAX_SAFE_INTEGER)) {
    throw new Error("Invalid or incompatible THE PIT combat state.");
  }

  const frame = candidate.frame as number;
  const round = candidate.round as number;
  const fighters = candidate.fighters;
  if (!isFighterState(fighters[0], 0, frame) || !isFighterState(fighters[1], 1, frame) || fighters[0].definitionId === fighters[1].definitionId) {
    throw new Error("Invalid or incompatible THE PIT combat state.");
  }
  const normalMoves = candidate.rules.normalMoves;
  if (fighters.some(fighter => isPitWorkbookRecipe(normalMoves) &&
      ownsPitWorkbookNormalsV104(fighter.definitionId, fighter.variantId)
        ? fighter.normalMovesRecipe !== normalMoves : fighter.normalMovesRecipe !== undefined) ||
    (normalMoves !== undefined && !fighters.some(fighter => fighter.normalMovesRecipe))) {
    throw new Error('Invalid or incompatible THE PIT normal recipe.');
  }
  if (fighters.some(fighter => fighter.action?.workbookVolleyV106 && fighter.action.workbookVolleyV106.volleyId + 2 >= (candidate.nextTechniqueEffectId as number))) throw new Error('Invalid THE PIT reserved salve IDs.');
  const fighterIds = [fighters[0].definitionId, fighters[1].definitionId] as const;
  const trackerTechnique = candidate.rules.trackerTechnique;
  if ((trackerTechnique !== undefined && (!isPitTrackerTechniqueRecipe(trackerTechnique) || !fighterIds.includes('tracker'))) ||
    fighters.some(fighter => fighter.trackerTechnique !== (fighter.definitionId === 'tracker' ? trackerTechnique : undefined))) {
    throw new Error('Invalid or incompatible THE PIT Tracker technique recipe.');
  }
  if (candidate.houndVariantId !== undefined && (!isPitHoundVariantId(candidate.houndVariantId) || !fighterIds.includes('tracker'))) {
    throw new Error('Invalid or incompatible THE PIT combat state.');
  }
  if (fighters.some((fighter) =>
    fighter.techniqueStatus !== null &&
    (!fighterIds.includes(fighter.techniqueStatus.sourceFighterId) ||
      fighter.techniqueStatus.sourceFighterId === fighter.definitionId)
  )) {
    throw new Error("Invalid or incompatible THE PIT combat state.");
  }
  const techniqueEffects = candidate.techniqueEffects;
  const typedFighters = fighters as unknown as [PitFighterState, PitFighterState];
  const effectIds = new Set<number>();
  const houndOwners = new Set<0 | 1>();
  const droneOwners = new Set<0 | 1>();
  if (!techniqueEffects.every((effect) => {
    if (!isTechniqueEffectState(effect, typedFighters)) return false;
    if (effectIds.has(effect.id) || effect.id >= (candidate.nextTechniqueEffectId as number)) {
      return false;
    }
    const volley=typedFighters[effect.ownerSlot].action?.workbookVolleyV106;
    if ((effect.workbookMove === 'S1' || effect.workbookMove === 'SUPER') && effect.bolt && volley?.volleyId === effect.bolt.volleyId && (effect.bolt.targetX !== volley.targetX || effect.bolt.targetY !== volley.targetY)) return false;
    effectIds.add(effect.id);
    if (effect.techniqueId === PIT_TRACKER_HOUND.id) {
      if (houndOwners.has(effect.ownerSlot) || typedFighters[effect.ownerSlot].health <= 0) return false;
      houndOwners.add(effect.ownerSlot);
    }
    if (effect.techniqueId === PIT_FALCONER_RECON_DRONE.id) {
      if (droneOwners.has(effect.ownerSlot) || typedFighters[effect.ownerSlot].health <= 0) return false;
      droneOwners.add(effect.ownerSlot);
    }
    return true;
  })) {
    throw new Error("Invalid or incompatible THE PIT combat state.");
  }
  if (!(candidate.lastRoundResult === null || isRoundResult(candidate.lastRoundResult, frame, round)) ||
    !(candidate.matchWinnerId === null || (isFighterId(candidate.matchWinnerId) && fighterIds.includes(candidate.matchWinnerId))) ||
    !Array.isArray(candidate.events) || candidate.events.length > 32 ||
    !candidate.events.every((event) => isCombatEvent(event, frame, round, fighterIds) && (!('sourceAction' in event) || event.sourceAction === undefined || candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 && event.type === 'throw-tech' && event.sourceAction === 'TH_B') && (candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V107 || candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V109 || candidate.version === PIT_WORKBOOK_COMBAT_STATE_VERSION_V112 || !isRecord(event) || event.type !== 'workbook-device-v107'))) {
    throw new Error("Invalid or incompatible THE PIT combat state.");
  }

  if (!validPitWorkbookDevicesV107(candidate as unknown as PitCombatState)) throw new Error('Invalid THE PIT V107 device possession or lifecycle.');
  if (!validWorkbookBackwardThrowV112(candidate as unknown as PitCombatState)) throw new Error('Invalid THE PIT V112 paired backward throw.');
  if (!validWorkbookForwardThrowV109(candidate as unknown as PitCombatState)) throw new Error('Invalid THE PIT V109 paired forward throw.');
  const phase = candidate.phase as PitMatchPhase;
  const mode = candidate.rules.mode as PitCombatMode;
  if (phase !== "round" && techniqueEffects.length > 0) {
    throw new Error("Invalid or incompatible THE PIT combat state.");
  }
  if (mode === "training") {
    if (phase !== "round" || round !== 1 || candidate.roundFramesRemaining !== PIT_ROUND_FRAMES ||
      candidate.transitionFramesRemaining !== 0 || candidate.lastRoundResult !== null || candidate.matchWinnerId !== null ||
      fighters.some((fighter) => fighter.roundsWon !== 0)) {
      throw new Error("Invalid or incompatible THE PIT combat state.");
    }
  } else if ((phase === "round" && (candidate.transitionFramesRemaining !== 0 || candidate.matchWinnerId !== null)) ||
    (phase === "round-over" && (candidate.lastRoundResult === null || candidate.lastRoundResult.round !== round || candidate.matchWinnerId !== null || candidate.transitionFramesRemaining === 0)) ||
    (phase === "match-over" && (candidate.lastRoundResult === null || candidate.lastRoundResult.round !== round || candidate.matchWinnerId === null || candidate.transitionFramesRemaining !== 0))) {
    throw new Error("Invalid or incompatible THE PIT combat state.");
  }
  if (phase === "match-over") {
    const winner = fighters.find((fighter) => fighter.definitionId === candidate.matchWinnerId);
    if (!winner || winner.roundsWon < 2) throw new Error("Invalid or incompatible THE PIT combat state.");
  }

  const restored = cloneState(candidate as unknown as PitCombatState);
  for (const fighter of restored.fighters) {
    const variantId = normalizePitUserVariant(fighter.definitionId, fighter.variantId);
    if (variantId) fighter.variantId = variantId;
  }
  restored.events = (candidate.events as PitCombatEvent[]).map((event) =>
    event.type === "round-end" ? { ...event, result: { ...event.result } } : { ...event },
  );
  return restored;
}
