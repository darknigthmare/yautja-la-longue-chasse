import { PIT_ARENA, PIT_FIGHTERS, createPitCombatState, getPitFighterBoxes, stepPitCombat, type PitBox, type PitCombatState, type PitFighterId, type PitFighterState, type PitInput } from "./pitCombat";
export const PIT_TEAM_PAIRS = [["tracker", "falconer"], ["scar", "celtic"]] as const satisfies readonly (readonly PitFighterId[])[];
// One team round, 60 simulation ticks per second. These costs only apply to this recipe.
export const TEAM_RULES = {
  version: 1,
  capacity: 100,
  startingMeter: 50,
  assistCost: 25,
  tagCost: 20,
  hitGain: 10,
  blockGain: 4,
  arrival: 14,
  exit: 18,
  hurt: 24,
  cooldown: 90
} as const;
export type TeamProfile = "hybrid" | "tag" | "assist";
export type TeamCommand = "ASSISTANCE" | "RELAIS";
export type SupportPhase = "disponible" | "arrivee" | "intervention" | "sortie" | "touche" | "ko" | "indisponible";
export type Slot = 0 | 1;
interface Side {
  reserve: PitFighterState;
  meter: number;
  phase: SupportPhase;
  remaining: number;
  elapsed: number;
  connected: boolean;
}
export interface PitTeamRound {
  profile: TeamProfile;
  combat: PitCombatState;
  sides: [Side, Side];
  outcome: Slot | "draw" | null;
  stop: number;
}
const slots = [0, 1] as const;
const opposite = (side: Slot): Slot => side === 0 ? 1 : 0;
const attacking = (s: Side) => ["arrivee", "intervention", "sortie", "touche"].includes(s.phase);
const overlap = (a: PitBox, b: PitBox) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
function side(reserve: PitFighterState): Side {
  return {
    reserve,
    meter: TEAM_RULES.startingMeter,
    phase: "disponible",
    remaining: 0,
    elapsed: 0,
    connected: false
  };
}
export function createPitTeamRound(player: Slot = 0, reverse = false, profile: TeamProfile = "hybrid"): PitTeamRound {
  const team = PIT_TEAM_PAIRS[player],
    rivals = PIT_TEAM_PAIRS[opposite(player)];
  const combat = createPitCombatState(team[reverse ? 1 : 0], rivals[0]);
  const reserves = createPitCombatState(team[reverse ? 0 : 1], rivals[1]);
  return {
    profile,
    combat,
    sides: [side(reserves.fighters[0]), side(reserves.fighters[1])],
    outcome: null,
    stop: 0
  };
}
export function canCallTeam(round: PitTeamRound, index: Slot, command: TeamCommand) {
  const support = round.sides[index],
    active = round.combat.fighters[index];
  return !(command === "RELAIS" && round.profile === "assist") && !(command === "ASSISTANCE" && round.profile === "tag") && round.outcome === null && !round.stop && active.health > 0 && active.grounded && !round.combat.pendingThrow && active.phase !== "knockdown" && active.phase !== "hitstun" && active.phase !== "blockstun" && (command !== "RELAIS" || active.phase === "idle") && support.phase === "disponible" && support.reserve.health > 0 && support.meter >= (command === "RELAIS" ? TEAM_RULES.tagCost : TEAM_RULES.assistCost);
}
function rest(fighter: PitFighterState): PitFighterState {
  return {
    ...fighter,
    y: 0,
    velocityX: 0,
    velocityY: 0,
    grounded: true,
    crouching: false,
    guard: null,
    phase: "idle",
    action: null,
    stunFrames: 0,
    knockdownFrames: 0,
    wakeInvulnerabilityFrames: 0,
    techniqueStatus: null,
    cloakPhase: "inactive",
    cloakFramesRemaining: 0,
    inputLatch: {
      jump: false,
      attack: null,
      throw: false,
      resource: false
    }
  };
}
function switchActive(round: PitTeamRound, index: Slot) {
  const team = round.sides[index],
    outgoing = round.combat.fighters[index];
  round.combat.fighters[index] = {
    ...rest(team.reserve),
    x: outgoing.x,
    facing: outgoing.facing
  };
  team.reserve = rest(outgoing);
  team.phase = outgoing.health > 0 ? "indisponible" : "ko";
  team.remaining = TEAM_RULES.cooldown;
  team.connected = false;
  team.elapsed = 0;
  // Effects carry slot ownership; an outgoing fighter's devices cannot become the incoming fighter's kit.
  round.combat.techniqueEffects = round.combat.techniqueEffects.filter(effect => effect.ownerSlot !== index);
}
function advanceSupport(team: Side) {
  if (team.reserve.health <= 0) {
    team.phase = "ko";
    return;
  }
  if (team.phase === "disponible" || team.phase === "ko") return;
  team.elapsed++;
  if (--team.remaining > 0) return;
  const attack = PIT_FIGHTERS[team.reserve.definitionId].attacks.light;
  if (team.phase === "arrivee") {
    team.phase = "intervention";
    team.remaining = attack.startup + attack.active + attack.recovery;
  } else if (team.phase === "intervention") {
    team.phase = "sortie";
    team.remaining = TEAM_RULES.exit;
  } else if (team.phase === "indisponible") {
    team.phase = "disponible";
  } else {
    team.phase = "indisponible";
    team.remaining = TEAM_RULES.cooldown;
  }
  team.elapsed = 0;
}
export function assistFighter(round: PitTeamRound, slot: Slot): PitFighterState | null {
  const team = round.sides[slot];
  if (!attacking(team)) return null;
  const active = round.combat.fighters[slot],
    facing = active.facing;
  const a = PIT_FIGHTERS[team.reserve.definitionId].attacks.light;
  let offset = 36;
  if (team.phase === "arrivee") offset = -64 + 100 * team.elapsed / TEAM_RULES.arrival;
  if (team.phase === "sortie") offset = 36 - 100 * team.elapsed / TEAM_RULES.exit;
  const x = Math.min(PIT_ARENA.rightWall, Math.max(PIT_ARENA.leftWall, active.x + facing * offset));
  if (team.phase !== "intervention") return {
    ...team.reserve,
    x,
    facing,
    phase: team.phase === "touche" ? "hitstun" : "idle"
  };
  const phase = team.elapsed < a.startup ? "startup" : team.elapsed < a.startup + a.active ? "active" : "recovery";
  return {
    ...team.reserve,
    x,
    facing,
    phase,
    action: {
      kind: "attack",
      attack: "light",
      frame: team.elapsed,
      connected: team.connected
    }
  };
}
function contact(round: PitTeamRound, index: Slot, rival: PitFighterState) {
  const team = round.sides[index],
    helper = assistFighter(round, index);
  if (!helper || team.phase === "touche") return;
  const helperBoxes = getPitFighterBoxes(helper),
    rivalBoxes = getPitFighterBoxes(rival);
  if (rivalBoxes.hitbox && overlap(rivalBoxes.hitbox, helperBoxes.hurtbox)) {
    const power = PIT_FIGHTERS[rival.definitionId].attacks[rival.action?.attack ?? "light"].damage;
    team.reserve = {
      ...team.reserve,
      health: Math.max(0, team.reserve.health - power)
    };
    team.phase = team.reserve.health ? "touche" : "ko";
    team.elapsed = 0;
    team.remaining = TEAM_RULES.hurt;
    return;
  }
  if (team.connected || !helperBoxes.hitbox || !overlap(helperBoxes.hitbox, rivalBoxes.hurtbox) || rival.wakeInvulnerabilityFrames > 0 || rival.phase === "knockdown") return;
  const attack = PIT_FIGHTERS[helper.definitionId].attacks.light;
  const blocked = attack.hitLevel === "mid" ? rival.guard !== null : rival.guard === attack.hitLevel;
  const damage = blocked ? attack.chipDamage : Math.max(1, Math.round(attack.damage * .65 / (1 + .12 * rival.comboHitsReceived)));
  const target = round.combat.fighters[opposite(index)];
  target.health = Math.max(0, target.health - damage);
  target.phase = blocked ? "blockstun" : "hitstun";
  target.stunFrames = Math.max(target.stunFrames, blocked ? attack.blockstun : attack.hitstun);
  if (!blocked) {
    target.comboHitsReceived++;
    target.comboLastHitFrame = round.combat.frame;
  }
  target.action = null;
  team.connected = true;
  round.stop = 3;
}
export function stepPitTeamRound(previous: PitTeamRound, inputs: readonly [PitInput, PitInput], commands: readonly [TeamCommand | null, TeamCommand | null] = [null, null]): PitTeamRound {
  if (previous.outcome !== null) return previous;
  if (previous.stop) return {
    ...previous,
    stop: previous.stop - 1
  };
  const round: PitTeamRound = {
    ...previous,
    sides: [{
      ...previous.sides[0]
    }, {
      ...previous.sides[1]
    }],
    combat: {
      ...previous.combat,
      fighters: [...previous.combat.fighters]
    }
  };
  for (const index of slots) {
    const team = round.sides[index],
      command = commands[index];
    if (command && canCallTeam(previous, index, command)) {
      if (command === "RELAIS") {
        team.meter -= TEAM_RULES.tagCost;
        switchActive(round, index);
      } else {
        team.meter -= TEAM_RULES.assistCost;
        team.phase = "arrivee";
        team.remaining = TEAM_RULES.arrival;
        team.elapsed = 0;
        team.connected = false;
      }
    } else advanceSupport(team);
  }
  round.combat = stepPitCombat(round.combat, inputs);
  for (const event of round.combat.events) {
    if (event.type !== "hit" && event.type !== "block") continue;
    const index = round.combat.fighters[0].definitionId === event.attackerId ? 0 : 1;
    const team = round.sides[index];
    team.meter = Math.min(TEAM_RULES.capacity, team.meter + (event.type === "hit" ? TEAM_RULES.hitGain : TEAM_RULES.blockGain));
  }
  const snapshot = round.combat.fighters.map(f => ({
    ...f
  }));
  for (const index of slots) contact(round, index, snapshot[opposite(index)]);
  const alive = slots.map(i => round.combat.fighters[i].health > 0 || round.profile !== "assist" && round.sides[i].reserve.health > 0);
  if (!alive[0] || !alive[1]) {
    round.outcome = alive[0] === alive[1] ? "draw" : alive[0] ? 0 : 1;
    return round;
  }
  if (round.combat.roundFramesRemaining <= 0) {
    const hp = slots.map(i => round.combat.fighters[i].health / PIT_FIGHTERS[round.combat.fighters[i].definitionId].maxHealth + (round.profile === "assist" ? 0 : round.sides[i].reserve.health / PIT_FIGHTERS[round.sides[i].reserve.definitionId].maxHealth));
    round.outcome = Math.abs(hp[0] - hp[1]) < 1e-8 ? "draw" : hp[0] > hp[1] ? 0 : 1;
    return round;
  }
  for (const i of slots) {
    if (round.combat.fighters[i].health > 0) continue;
    switchActive(round, i);
    round.combat.phase = "round";
    round.combat.transitionFramesRemaining = 0;
    round.combat.pendingThrow = null;
    round.combat.lastRoundResult = null;
    round.combat.matchWinnerId = null;
    for (const f of round.combat.fighters) f.roundsWon = 0;
  }
  return round;
}
