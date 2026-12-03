import {
  PIT_ARENAS, PIT_FIGHTERS, createPitCombatState,
  type PitArenaId, type PitAttackKind, type PitCombatState, type PitFighterId,
  type PitFighterState, type PitInput,
} from "./pitCombat";
import { PIT_PERSONAL_FIGHTER_BASE_V147 } from "./pitPersonalFighterV147";

export interface MeleeActor {
  fighter: PitFighterState;
  maxHealth: number;
  nextStrike: number;
  lastImpact: number;
}

export interface CampaignMelee {
  scene: PitCombatState;
  player: MeleeActor;
  rivals: MeleeActor[];
  outcome: "victory" | "defeat" | null;
}

function actor(fighter: PitFighterState, x: number, healthFactor: number, nextStrike: number): MeleeActor {
  fighter.x = x;
  fighter.health = Math.round(PIT_FIGHTERS[fighter.definitionId].maxHealth * healthFactor);
  return { fighter, maxHealth: fighter.health, nextStrike, lastImpact: -20 };
}

export function createCampaignMelee(rivals: readonly PitFighterId[], arenaId: PitArenaId): CampaignMelee {
  if (rivals.length !== 3 || new Set(rivals).size !== 3) throw new Error("La mêlée requiert trois rivaux distincts.");
  const duels = rivals.map(id => createPitCombatState(PIT_PERSONAL_FIGHTER_BASE_V147, id, { arenaId }));
  const scene = duels[0];
  const width = PIT_ARENAS[arenaId].width;
  const spawn = [0.18, 0.74, 0.88];
  return {
    scene, player: actor(scene.fighters[0], width * 0.47, 1, 0),
    rivals: duels.map((duel, i) => actor(duel.fighters[1], width * spawn[i], 0.40, 100 + 28 * i)),
    outcome: null,
  };
}

function move(actor: MeleeActor, direction: number, pace: number, min: number, max: number) {
  const f = actor.fighter;
  f.velocityX = direction * PIT_FIGHTERS[f.definitionId].walkSpeed * pace;
  f.x = Math.max(min, Math.min(max, f.x + f.velocityX));
}

function startStrike(f: PitFighterState, kind: PitAttackKind) {
  f.action = { kind: "attack", attack: kind, frame: 0, connected: false };
  f.phase = "startup";
}

function actionWindow(actor: MeleeActor, incoming: boolean) {
  const f = actor.fighter;
  if (!f.action?.attack) return null;
  const move = PIT_FIGHTERS[f.definitionId].attacks[f.action.attack];
  const startup = move.startup + (incoming ? 17 : 0);
  const frame = ++f.action.frame;
  if (frame > startup + move.active + move.recovery) {
    f.action = null;
    f.phase = "idle";
    return null;
  }
  f.phase = frame <= startup ? "startup" : frame <= startup + move.active ? "active" : "recovery";
  return f.phase === "active" && !f.action.connected ? move : null;
}

function canAct(actor: MeleeActor) {
  return actor.fighter.health > 0 && !actor.fighter.action && !actor.fighter.stunFrames;
}

/** A single fixed 60 Hz tick. All four actors share one floor and one clock. */
export function stepCampaignMelee(state: CampaignMelee, input: PitInput) {
  if (state.outcome) return;
  const tick = ++state.scene.frame;
  const { leftWall, rightWall } = PIT_ARENAS[state.scene.arenaId];
  const player = state.player;
  const f = player.fighter;
  const living = state.rivals.filter(rival => rival.fighter.health > 0);
  for (const { fighter } of [player, ...living]) {
    if (fighter.stunFrames > 0 && --fighter.stunFrames === 0) fighter.phase = "idle";
    fighter.velocityX = 0;
  }
  const direction = Number(!!input.right) - Number(!!input.left);
  f.guard = canAct(player) && (input.guardHigh || input.guardLow) && f.grounded ? (input.guardLow ? "low" : "high") : null;
  f.crouching = f.grounded && !!input.down;
  if (canAct(player)) {
    const nearest = living.reduce((near, r) => Math.abs(r.fighter.x - f.x) < Math.abs(near.fighter.x - f.x) ? r : near);
    f.facing = direction ? (direction > 0 ? 1 : -1) : (nearest.fighter.x >= f.x ? 1 : -1);
    if (!f.guard) {
      move(player, direction, f.crouching ? 0.25 : 1, leftWall, rightWall);
      if (input.jump && !f.inputLatch.jump && f.grounded) {
        f.velocityY = PIT_FIGHTERS[f.definitionId].jumpSpeed;
        f.grounded = false;
      }
      if (input.attack && f.inputLatch.attack !== input.attack) startStrike(f, input.attack);
    }
  }
  f.inputLatch.jump = !!input.jump;
  f.inputLatch.attack = input.attack ?? null;
  if (!f.grounded) {
    f.y = Math.max(0, f.y + f.velocityY);
    f.velocityY -= 0.65;
    if (!f.y) { f.grounded = true; f.velocityY = 0; }
  }

  // Reserve separate places near the player so that two rivals on the same side remain readable.
  for (const [i, rival] of state.rivals.entries()) {
    if (!canAct(rival)) continue;
    const enemy = rival.fighter;
    const away = enemy.x < f.x ? -1 : 1;
    enemy.facing = away === 1 ? -1 : 1;
    const next = state.rivals.slice(0, i).filter(r => r.fighter.health && (r.fighter.x < f.x ? -1 : 1) === away).length;
    const reach = 50 + 25 * next;
    const gap = Math.abs(enemy.x - f.x) - reach;
    if (gap > 4 || gap < -8) move(rival, gap > 0 ? -away : away, 0.40 + i * 0.025, leftWall, rightWall);
    if (Math.abs(enemy.x - f.x) <= 88 && tick >= rival.nextStrike) {
      const kind = (["light", "medium", "heavy"] as const)[i];
      startStrike(enemy, kind);
      rival.nextStrike = tick + 123 + i * 11;
    }
  }

  type Contact = { target: MeleeActor; damage: number; blocked: boolean };
  const contacts: Contact[] = [];
  for (const attacker of [player, ...living]) {
    const self = attacker === player;
    const strike = actionWindow(attacker, !self);
    if (!strike) continue;
    const from = attacker.fighter;
    const targets = self ? living : [player];
    for (const target of targets) {
      const to = target.fighter;
      const delta = (to.x - from.x) * from.facing;
      const width = PIT_FIGHTERS[to.definitionId].bodyWidth * 0.5;
      const reach = self && strike.kind === "technique" ? 290 : strike.range;
      if (delta < -width || delta > reach + width || Math.abs(from.y - to.y) > 65) continue;
      const blocked = !!to.guard && (from.x - to.x) * to.facing >= -4;
      contacts.push({ target, blocked, damage: Math.max(1, Math.round((blocked ? strike.chipDamage : strike.damage) * (self ? 1 : 0.47))) });
      from.action!.connected = true;
    }
  }
  // Resolve together so an interrupted opponent can still trade on the same active frame.
  for (const { target, damage, blocked } of contacts) {
    const to = target.fighter;
    to.health = Math.max(0, to.health - damage);
    target.lastImpact = tick;
    to.action = null;
    to.phase = blocked ? "blockstun" : "hitstun";
    to.stunFrames = blocked ? 5 : 9;
  }
  if (!f.health) state.outcome = "defeat";
  else if (state.rivals.every(rival => !rival.fighter.health)) state.outcome = "victory";
}
