/** The Isles V1 · Infestation · the room (answers 41 and 42 of the brief; docs/campagne/ISLES_MULTIJOUEUR_20261129.md):
 *  - cooperation and rivalry: the board of the room counts creatures killed, queens and hosts delivered, hunter by hunter;
 *  - the side of the creatures, playable in a room: a player leads one creature, even the queen.
 * A pure protocol over the channel of the room (islesRealtimeV1): messages whose type starts with `inf-`, which an older
 * client ignores. The host of the room — the eldest hunter present, as for the clock and the mission — is the only
 * authority: it alone grants and takes back a creature, checks every intention (who sends it, order, reach, action
 * allowed, cooldown, range, target) and attributes the deeds. A client believes these only from the host.
 * Nothing here opens a socket or knows the creatures: the simulation hands over ids, positions and speeds.
 * Every value comes from app/game/data/islesInfestationKitV1.json, key `room`. */
import kitJson from "../data/islesInfestationKitV1.json";

export interface InfestationRoomRulesV1 {
  /** Points of a hunter: creatures killed, queens, hosts delivered. */
  score: {kill: number; queen: number; hostDelivered: number};
  /** Points of a player of the creatures: hunters brought down, hosts taken. */
  creatureScore: {hunterDowned: number; hostTaken: number};
  maxRows: number;
  creatureSide: {
    maxPlayers: number; minHunters: number; allowQueen: boolean; intentHz: number; speedTolerance: number; reachSlackMeters: number;
    maxReachSeconds: number; claimCooldownSeconds: number;
    /** Actions by caste (`queen` for a queen, `default` otherwise): reach in metres (0: no target) and cooldown. */
    actions: Record<string, Record<string, {rangeMeters: number; cooldownSeconds: number}>> & {default: Record<string, {rangeMeters: number; cooldownSeconds: number}>};
  };
  /** Lines for the player, by reason. */
  reasons: Record<string, string>;
}

/** The rules of the data file. */
export const ISLES_INFESTATION_ROOM_RULES_V1 = (kitJson as unknown as {room: InfestationRoomRulesV1}).room;

export type InfestationCreatureRoleV1 = "creature" | "queen";
export type InfestationRoomDeedV1 = "kill" | "queen" | "host" | "hunter-downed" | "host-taken";
const DEEDS: readonly InfestationRoomDeedV1[] = ["kill", "queen", "host", "hunter-downed", "host-taken"];
export type InfestationRoomReasonV1 = "disabled" | "full" | "min-hunters" | "already" | "taken" | "unavailable" | "no-queen" | "too-soon" | "dead" | "left" | "released" | "host-changed";
const REASONS: readonly InfestationRoomReasonV1[] = ["disabled", "full", "min-hunters", "already", "taken", "unavailable", "no-queen", "too-soon", "dead", "left", "released", "host-changed"];

/** A line of the board: what one player did, on either side. */
export interface InfestationScoreRowV1 { id: string; kills: number; queens: number; hosts: number; downed: number; taken: number }

export type InfestationRoomMessageV1 =
  /** A player asks to lead a creature (a given one, or any) or the queen. */
  | {type: "inf-claim"; from: string; role: InfestationCreatureRoleV1; creature?: string}
  /** A player gives its creature back. */
  | {type: "inf-release"; from: string}
  /** What the player wants its creature to do: where it goes, and maybe an action on a target. */
  | {type: "inf-intent"; from: string; seq: number; creature: string; x: number; z: number; facing: number; action?: string; target?: string}
  /** Host only: `to` leads `creature` from now on. */
  | {type: "inf-grant"; from: string; to: string; creature: string; role: InfestationCreatureRoleV1; epoch: number}
  /** Host only: the claim of `to` is refused. */
  | {type: "inf-deny"; from: string; to: string; reason: InfestationRoomReasonV1}
  /** Host only: `to` no longer leads `creature`. */
  | {type: "inf-revoke"; from: string; to: string; creature: string; reason: InfestationRoomReasonV1}
  /** Host only: the creature of `to` is put back where the host has it. */
  | {type: "inf-correct"; from: string; to: string; seq: number; creature: string; x: number; z: number}
  /** Host only: a deed attributed to `by` (each target once per kind of deed). */
  | {type: "inf-deed"; from: string; by: string; deed: InfestationRoomDeedV1; target: string}
  /** Host only: the whole board, for those who joined late. */
  | {type: "inf-score"; from: string; rows: InfestationScoreRowV1[]};

/** A message as it is sent: the channel adds `from`. */
export type InfestationRoomOutgoingV1 = InfestationRoomMessageV1 extends infer M ? M extends InfestationRoomMessageV1 ? Omit<M, "from"> : never : never;

const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, max = 64): value is string => typeof value === "string" && value.length > 0 && value.length <= max;
const finite = (value: unknown, limit: number): value is number => typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= limit;
const whole = (value: unknown, max = 1e9): value is number => typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= max;
const only = (payload: Record<string, unknown>, keys: readonly string[]) => Object.keys(payload).every(key => keys.includes(key));

/** A message of the channel after checking its type, its numbers, the length of its texts and that it carries nothing
 * else; null when anything is wrong. `maxRows` bounds a board. */
export function infestationRoomParseV1(event: unknown, payload: unknown, rules: Pick<InfestationRoomRulesV1, "maxRows"> = ISLES_INFESTATION_ROOM_RULES_V1): InfestationRoomMessageV1 | null {
  if (!object(payload) || !text(payload.from)) return null;
  const from = payload.from, p = payload;
  const role = (value: unknown): value is InfestationCreatureRoleV1 => value === "creature" || value === "queen";
  const reason = (value: unknown): value is InfestationRoomReasonV1 => REASONS.includes(value as InfestationRoomReasonV1);
  if (event === "inf-claim" && only(p, ["from", "role", "creature"]) && role(p.role) && (p.creature === undefined || text(p.creature)))
    return {type: "inf-claim", from, role: p.role, ...(text(p.creature) ? {creature: p.creature} : {})};
  if (event === "inf-release" && only(p, ["from"])) return {type: "inf-release", from};
  if (event === "inf-intent" && only(p, ["from", "seq", "creature", "x", "z", "facing", "action", "target"]) && whole(p.seq) && text(p.creature) && finite(p.x, 1e6) && finite(p.z, 1e6) &&
      finite(p.facing, 100) && (p.action === undefined || text(p.action, 24)) && (p.target === undefined || text(p.target)) && (p.target === undefined || p.action !== undefined))
    return {type: "inf-intent", from, seq: p.seq, creature: p.creature, x: p.x, z: p.z, facing: p.facing, ...(text(p.action, 24) ? {action: p.action} : {}), ...(text(p.target) ? {target: p.target} : {})};
  if (event === "inf-grant" && only(p, ["from", "to", "creature", "role", "epoch"]) && text(p.to) && text(p.creature) && role(p.role) && whole(p.epoch))
    return {type: "inf-grant", from, to: p.to, creature: p.creature, role: p.role, epoch: p.epoch};
  if (event === "inf-deny" && only(p, ["from", "to", "reason"]) && text(p.to) && reason(p.reason)) return {type: "inf-deny", from, to: p.to, reason: p.reason};
  if (event === "inf-revoke" && only(p, ["from", "to", "creature", "reason"]) && text(p.to) && text(p.creature) && reason(p.reason))
    return {type: "inf-revoke", from, to: p.to, creature: p.creature, reason: p.reason};
  if (event === "inf-correct" && only(p, ["from", "to", "seq", "creature", "x", "z"]) && text(p.to) && whole(p.seq) && text(p.creature) && finite(p.x, 1e6) && finite(p.z, 1e6))
    return {type: "inf-correct", from, to: p.to, seq: p.seq, creature: p.creature, x: p.x, z: p.z};
  if (event === "inf-deed" && only(p, ["from", "by", "deed", "target"]) && text(p.by) && DEEDS.includes(p.deed as InfestationRoomDeedV1) && text(p.target))
    return {type: "inf-deed", from, by: p.by, deed: p.deed as InfestationRoomDeedV1, target: p.target};
  if (event === "inf-score" && only(p, ["from", "rows"]) && Array.isArray(p.rows) && p.rows.length <= rules.maxRows) {
    const rows: InfestationScoreRowV1[] = [];
    for (const row of p.rows) {
      if (!object(row) || !only(row, ["id", "kills", "queens", "hosts", "downed", "taken"]) || !text(row.id) || rows.some(item => item.id === row.id) ||
          !whole(row.kills) || !whole(row.queens) || !whole(row.hosts) || !whole(row.downed) || !whole(row.taken)) return null;
      rows.push({id: row.id, kills: row.kills, queens: row.queens, hosts: row.hosts, downed: row.downed, taken: row.taken});
    }
    return {type: "inf-score", from, rows};
  }
  return null;
}

/** The host of the room: the eldest present (the earliest `joinedAt`, then the smallest id), as for the clock and the
 * mission of the room; null in an empty room. */
export function infestationRoomHostV1(present: readonly {id: string; joinedAt: number}[]): string | null {
  let host: {id: string; joinedAt: number} | null = null;
  for (const hunter of present) if (!host || hunter.joinedAt < host.joinedAt || hunter.joinedAt === host.joinedAt && hunter.id < host.id) host = hunter;
  return host ? host.id : null;
}

// ───────────────────────────── The board ─────────────────────────────

/** The board: a line per player, and the deeds already attributed (`kind:target` → who), so that none counts twice. */
export interface InfestationBoardV1 { rows: Record<string, InfestationScoreRowV1>; attributed: Record<string, string> }

/** An empty board. */
export function createInfestationBoardV1(): InfestationBoardV1 { return {rows: {}, attributed: {}}; }

const emptyRow = (id: string): InfestationScoreRowV1 => ({id, kills: 0, queens: 0, hosts: 0, downed: 0, taken: 0});

/** Writes a deed on the board. The same target gives the same kind of deed once: a second claim returns the same board.
 * A queen killed counts as a queen and as a creature. */
export function applyInfestationRoomDeedV1(board: InfestationBoardV1, deed: {by: string; deed: InfestationRoomDeedV1; target: string}): InfestationBoardV1 {
  const key = deed.deed + ":" + deed.target;
  if (Object.hasOwn(board.attributed, key) || deed.deed === "queen" && Object.hasOwn(board.attributed, "kill:" + deed.target) ||
      deed.deed === "kill" && Object.hasOwn(board.attributed, "queen:" + deed.target)) return board;
  const row = {...(Object.hasOwn(board.rows, deed.by) ? board.rows[deed.by] : emptyRow(deed.by))};
  if (deed.deed === "kill") row.kills++;
  else if (deed.deed === "queen") { row.queens++; row.kills++; }
  else if (deed.deed === "host") row.hosts++;
  else if (deed.deed === "hunter-downed") row.downed++;
  else row.taken++;
  return {rows: {...board.rows, [deed.by]: row}, attributed: {...board.attributed, [key]: deed.by}};
}

export interface InfestationRankV1 extends InfestationScoreRowV1 { name: string; points: number;
  /** 1 for the first; players level on every count share a rank. */
  rank: number }
export interface InfestationScoreboardV1 {
  /** Rivalry: the hunters, the best first (points, then queens, hosts, creatures, id). */
  hunters: InfestationRankV1[];
  /** The players who led creatures, the best first (points, then hunters brought down, hosts taken, id). */
  creatures: InfestationRankV1[];
  /** Cooperation: what the room did together. */
  total: {kills: number; queens: number; hosts: number; points: number};
}

/** The board as it is shown. `names`: the hunters present (a player who left keeps its line under its id);
 * `leading`: the players who lead a creature now (they are listed on that side even at zero). */
export function infestationScoreboardV1(rules: InfestationRoomRulesV1, board: InfestationBoardV1, names: Readonly<Record<string, string>>, leading: readonly string[] = []): InfestationScoreboardV1 {
  const ids = [...new Set([...Object.keys(board.rows), ...Object.keys(names), ...leading])].sort();
  const row = (id: string) => (Object.hasOwn(board.rows, id) ? board.rows[id] : emptyRow(id));
  const name = (id: string) => (Object.hasOwn(names, id) ? names[id] : id);
  const hunterPoints = (r: InfestationScoreRowV1) => (r.kills - r.queens) * rules.score.kill + r.queens * rules.score.queen + r.hosts * rules.score.hostDelivered;
  const creaturePoints = (r: InfestationScoreRowV1) => r.downed * rules.creatureScore.hunterDowned + r.taken * rules.creatureScore.hostTaken;
  const rank = (rows: InfestationRankV1[], keys: readonly (keyof InfestationScoreRowV1 | "points")[]) => {
    const value = (r: InfestationRankV1, key: keyof InfestationScoreRowV1 | "points") => r[key] as number;
    rows.sort((a, b) => { for (const key of keys) { const d = value(b, key) - value(a, key); if (d) return d; } return a.id < b.id ? -1 : 1; });
    rows.forEach((r, i) => { r.rank = i > 0 && keys.every(key => value(r, key) === value(rows[i - 1], key)) ? rows[i - 1].rank : i + 1; });
    return rows.slice(0, rules.maxRows);
  };
  const creatureIds = ids.filter(id => leading.includes(id) || row(id).downed > 0 || row(id).taken > 0);
  // A player who only ever led creatures is not ranked among the hunters.
  const hunterIds = ids.filter(id => !creatureIds.includes(id) || row(id).kills > 0 || row(id).hosts > 0);
  const hunters = rank(hunterIds.map(id => ({...row(id), name: name(id), points: hunterPoints(row(id)), rank: 0})), ["points", "queens", "hosts", "kills"]);
  const creatures = rank(creatureIds.map(id => ({...row(id), name: name(id), points: creaturePoints(row(id)), rank: 0})), ["points", "downed", "taken"]);
  const total = {kills: 0, queens: 0, hosts: 0, points: 0};
  for (const id of ids) { const r = row(id); total.kills += r.kills; total.queens += r.queens; total.hosts += r.hosts; total.points += hunterPoints(r); }
  return {hunters, creatures, total};
}

// ───────────────────────────── The host's authority ─────────────────────────────

/** A creature as the simulation of the host has it. */
export interface InfestationRoomCreatureV1 { id: string; x: number; z: number; alive: boolean; caste: string; queen?: boolean;
  /** Metres per second. */
  speed: number;
  /** False for what a player may never lead (a parasite on a host, a larva in a host, a creature mid-moult…). */
  controllable?: boolean }
/** Something an action may aim at. `protected`: never a target (a child, always; a bystander the rules shield). */
export interface InfestationRoomTargetV1 { id: string; x: number; z: number; protected?: boolean }
export interface InfestationRoomContextV1 {
  /** Seconds on the host's clock. */
  now: number;
  /** The room opened the side of the creatures (a setting of the room), and whether the queen may be led. */
  enabled: boolean; allowQueen?: boolean;
  /** Ids of the players present, the host included. */
  players: readonly string[];
  creatures: readonly InfestationRoomCreatureV1[];
  targets?: readonly InfestationRoomTargetV1[];
}
interface Controller { creature: string; role: InfestationCreatureRoleV1; epoch: number; lastSeq: number; lastAt: number; cooldowns: Record<string, number> }
/** What the host keeps: who leads what, when each player last asked, and the board. */
export interface InfestationRoomHostStateV1 { epoch: number; controllers: Record<string, Controller>; lastClaimAt: Record<string, number>; board: InfestationBoardV1 }

/** An intention the host accepted, for its simulation to apply to the creature. */
export interface InfestationAcceptedIntentV1 { by: string; creature: string; x: number; z: number; facing: number;
  action?: {id: string; target?: string} }
export interface InfestationRoomHostStepV1 {
  state: InfestationRoomHostStateV1;
  /** Messages for the host to send on the channel. */
  out: InfestationRoomOutgoingV1[];
  intent?: InfestationAcceptedIntentV1;
  /** Why a message, or the action of an accepted intention, was left out (QA and tests). */
  refused?: "not-host-message" | "no-controller" | "stale" | "reach" | "action-unknown" | "action-cooldown" | "action-target" | "duplicate" | "unknown-player";
}

/** A host that grants nothing yet; `board`: the board it had as a client when it became the host. */
export function createInfestationRoomHostStateV1(board: InfestationBoardV1 = createInfestationBoardV1()): InfestationRoomHostStateV1 {
  return {epoch: 0, controllers: {}, lastClaimAt: {}, board};
}

const without = <T,>(map: Record<string, T>, key: string): Record<string, T> => Object.fromEntries(Object.entries(map).filter(([id]) => id !== key));
const byId = <T extends {id: string}>(list: readonly T[]) => [...list].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

/** The host handles a message of a player (a claim, a release, an intention). Messages only the host may send are left out. */
export function hostInfestationRoomMessageV1(state: InfestationRoomHostStateV1, rules: InfestationRoomRulesV1, message: InfestationRoomMessageV1, context: InfestationRoomContextV1): InfestationRoomHostStepV1 {
  const side = rules.creatureSide, from = message.from;
  if (message.type !== "inf-claim" && message.type !== "inf-release" && message.type !== "inf-intent") return {state, out: [], refused: "not-host-message"};
  if (!context.players.includes(from)) return {state, out: [], refused: "unknown-player"};

  if (message.type === "inf-claim") {
    const deny = (reason: InfestationRoomReasonV1, stamp = true): InfestationRoomHostStepV1 =>
      ({state: stamp ? {...state, lastClaimAt: {...state.lastClaimAt, [from]: context.now}} : state, out: [{type: "inf-deny", to: from, reason}]});
    if (!context.enabled) return deny("disabled", false);
    if (context.now - (Object.hasOwn(state.lastClaimAt, from) ? state.lastClaimAt[from] : -Infinity) < side.claimCooldownSeconds) return deny("too-soon", false);
    if (Object.hasOwn(state.controllers, from)) return deny("already");
    const queen = message.role === "queen";
    if (queen && !(side.allowQueen && context.allowQueen !== false)) return deny("no-queen");
    // The room first: how many lead already, and whether a hunter would remain.
    const leading = Object.keys(state.controllers).filter(id => context.players.includes(id)).length;
    if (leading >= side.maxPlayers) return deny("full");
    if (context.players.length - leading - 1 < side.minHunters) return deny("min-hunters");
    const led = new Set(Object.values(state.controllers).map(controller => controller.creature));
    const fit = (creature: InfestationRoomCreatureV1) => creature.alive && creature.controllable !== false && Boolean(creature.queen) === queen;
    const asked = message.creature === undefined ? null : context.creatures.find(creature => creature.id === message.creature) ?? null;
    if (message.creature !== undefined && (!asked || !fit(asked))) return deny(queen && !asked ? "no-queen" : "unavailable");
    if (asked && led.has(asked.id)) return deny("taken");
    const candidates = byId(context.creatures.filter(fit));
    const chosen = asked ?? candidates.find(creature => !led.has(creature.id)) ?? null;
    if (!chosen) return deny(candidates.length ? "taken" : queen ? "no-queen" : "unavailable");
    const epoch = state.epoch + 1;
    return {state: {...state, epoch, lastClaimAt: {...state.lastClaimAt, [from]: context.now},
      controllers: {...state.controllers, [from]: {creature: chosen.id, role: queen ? "queen" : "creature", epoch, lastSeq: -1, lastAt: context.now, cooldowns: {}}}},
      out: [{type: "inf-grant", to: from, creature: chosen.id, role: queen ? "queen" : "creature", epoch}]};
  }

  const controller = Object.hasOwn(state.controllers, from) ? state.controllers[from] : null;
  if (!controller) return {state, out: [], refused: "no-controller"};
  if (message.type === "inf-release")
    return {state: {...state, controllers: without(state.controllers, from)}, out: [{type: "inf-revoke", to: from, creature: controller.creature, reason: "released"}]};

  if (message.creature !== controller.creature) return {state, out: [], refused: "no-controller"};
  if (message.seq <= controller.lastSeq) return {state, out: [], refused: "stale"};
  const creature = context.creatures.find(item => item.id === controller.creature);
  if (!creature || !creature.alive || creature.controllable === false)
    return {state: {...state, controllers: without(state.controllers, from)}, out: [{type: "inf-revoke", to: from, creature: controller.creature, reason: "dead"}]};
  const elapsed = Math.min(side.maxReachSeconds, Math.max(context.now - controller.lastAt, 1 / side.intentHz));
  const reach = Math.max(0, creature.speed) * elapsed * side.speedTolerance + side.reachSlackMeters;
  const stamped: Controller = {...controller, lastSeq: message.seq, lastAt: context.now};
  if (Math.hypot(message.x - creature.x, message.z - creature.z) > reach)
    return {state: {...state, controllers: {...state.controllers, [from]: stamped}}, refused: "reach",
      out: [{type: "inf-correct", to: from, seq: message.seq, creature: creature.id, x: creature.x, z: creature.z}]};
  const intent: InfestationAcceptedIntentV1 = {by: from, creature: creature.id, x: message.x, z: message.z, facing: message.facing};
  let refused: InfestationRoomHostStepV1["refused"];
  if (message.action !== undefined) {
    const table = creature.queen ? side.actions.queen ?? side.actions.default : Object.hasOwn(side.actions, creature.caste) && creature.caste !== "queen" ? side.actions[creature.caste] : side.actions.default;
    const action = Object.hasOwn(table, message.action) ? table[message.action] : null;
    const target = message.target === undefined ? null : context.targets?.find(item => item.id === message.target) ?? null;
    if (!action) refused = "action-unknown";
    else if (context.now - (Object.hasOwn(controller.cooldowns, message.action) ? controller.cooldowns[message.action] : -Infinity) < action.cooldownSeconds) refused = "action-cooldown";
    else if (action.rangeMeters > 0 && (!target || target.protected || Math.hypot(target.x - message.x, target.z - message.z) > action.rangeMeters)) refused = "action-target";
    else if (action.rangeMeters <= 0 && message.target !== undefined) refused = "action-target";
    else { intent.action = {id: message.action, ...(target ? {target: target.id} : {})}; stamped.cooldowns = {...controller.cooldowns, [message.action]: context.now}; }
  }
  return {state: {...state, controllers: {...state.controllers, [from]: stamped}}, out: [], intent, ...(refused ? {refused} : {})};
}

/** Each tick of the host: a creature that died, a player who left, or a room that closed the side of the creatures
 * takes the control back. */
export function syncInfestationRoomHostV1(state: InfestationRoomHostStateV1, context: InfestationRoomContextV1): InfestationRoomHostStepV1 {
  const out: InfestationRoomOutgoingV1[] = [], controllers: Record<string, Controller> = {};
  for (const [id, controller] of Object.entries(state.controllers)) {
    const creature = context.creatures.find(item => item.id === controller.creature);
    const reason: InfestationRoomReasonV1 | null = !context.players.includes(id) ? "left" : !context.enabled ? "disabled" : !creature || !creature.alive || creature.controllable === false ? "dead" : null;
    if (reason) out.push({type: "inf-revoke", to: id, creature: controller.creature, reason}); else controllers[id] = controller;
  }
  return out.length ? {state: {...state, controllers}, out} : {state, out};
}

/** The host attributes a deed: it joins the board and is announced, once. */
export function hostInfestationRoomDeedV1(state: InfestationRoomHostStateV1, deed: {by: string; deed: InfestationRoomDeedV1; target: string}): InfestationRoomHostStepV1 {
  const board = applyInfestationRoomDeedV1(state.board, deed);
  if (board === state.board) return {state, out: [], refused: "duplicate"};
  return {state: {...state, board}, out: [{type: "inf-deed", by: deed.by, deed: deed.deed, target: deed.target}]};
}

/** The whole board as a message, for the host to send now and then (a late joiner starts from it). */
export function infestationRoomScoreMessageV1(rules: InfestationRoomRulesV1, board: InfestationBoardV1): Extract<InfestationRoomOutgoingV1, {type: "inf-score"}> {
  return {type: "inf-score", rows: byId(Object.values(board.rows)).slice(0, rules.maxRows)};
}

// ───────────────────────────── What every client keeps ─────────────────────────────

/** What a client knows of the room: who leads what, the board, and the last word the host had for it. */
export interface InfestationRoomViewV1 {
  controllers: Record<string, {creature: string; role: InfestationCreatureRoleV1; epoch: number}>;
  board: InfestationBoardV1;
  /** The last refusal, withdrawal or correction addressed to this client. */
  notice: {reason: InfestationRoomReasonV1; text: string} | null;
  correction: {seq: number; creature: string; x: number; z: number} | null;
}

/** A client that knows nothing yet. */
export function createInfestationRoomViewV1(): InfestationRoomViewV1 { return {controllers: {}, board: createInfestationBoardV1(), notice: null, correction: null}; }

/** A client takes a message of the channel. Grants, refusals, withdrawals, corrections, deeds and boards count only when
 * they come from the host (`hostId`); from anyone else they change nothing. */
export function reduceInfestationRoomViewV1(view: InfestationRoomViewV1, rules: InfestationRoomRulesV1, message: InfestationRoomMessageV1, hostId: string | null, selfId: string): InfestationRoomViewV1 {
  if (hostId === null || message.from !== hostId) return view;
  const notice = (reason: InfestationRoomReasonV1) => ({reason, text: rules.reasons[reason] ?? ""});
  if (message.type === "inf-grant") {
    const current = Object.hasOwn(view.controllers, message.to) ? view.controllers[message.to] : null;
    if (current && current.epoch >= message.epoch) return view;
    // One creature has one leader: a newer grant of the same creature replaces the older one.
    const others = Object.fromEntries(Object.entries(view.controllers).filter(([id, controller]) => id !== message.to && controller.creature !== message.creature));
    return {...view, controllers: {...others, [message.to]: {creature: message.creature, role: message.role, epoch: message.epoch}}, ...(message.to === selfId ? {notice: null, correction: null} : {})};
  }
  if (message.type === "inf-deny") return message.to === selfId ? {...view, notice: notice(message.reason)} : view;
  if (message.type === "inf-revoke") {
    const current = Object.hasOwn(view.controllers, message.to) ? view.controllers[message.to] : null;
    if (!current || current.creature !== message.creature) return view;
    return {...view, controllers: without(view.controllers, message.to), ...(message.to === selfId ? {notice: notice(message.reason), correction: null} : {})};
  }
  if (message.type === "inf-correct") {
    const mine = Object.hasOwn(view.controllers, selfId) ? view.controllers[selfId] : null;
    return message.to === selfId && mine?.creature === message.creature ? {...view, correction: {seq: message.seq, creature: message.creature, x: message.x, z: message.z}} : view;
  }
  if (message.type === "inf-deed") {
    const board = applyInfestationRoomDeedV1(view.board, message);
    return board === view.board ? view : {...view, board};
  }
  if (message.type === "inf-score") {
    // The host's board replaces the lines; the deeds already known stay known, so a late echo does not count twice.
    return {...view, board: {rows: Object.fromEntries(message.rows.map(row => [row.id, row])), attributed: view.board.attributed}};
  }
  return view;
}

/** The host changed: the new host starts from the board it had, and takes back every creature it knew to be led (its
 * simulation of the creatures is now the one that counts). */
export function infestationRoomTakeoverV1(view: InfestationRoomViewV1): InfestationRoomHostStepV1 {
  return {state: createInfestationRoomHostStateV1(view.board),
    out: byId(Object.entries(view.controllers).map(([id, controller]) => ({id, controller}))).map(({id, controller}) => ({type: "inf-revoke" as const, to: id, creature: controller.creature, reason: "host-changed" as const}))};
}
