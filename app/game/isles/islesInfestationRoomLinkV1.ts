/** The Isles V1 · Infestation in a room: the protocol of islesInfestationRoomV1 tied to a game (islesInfestationPlayV1).
 * The host of the room (the eldest present) runs the only game that counts. Each frame it hands its game the other
 * hunters, sends them the blows of the creatures (`inf-hurt`), and four times a second what they see of it (`inf-world`).
 * A client runs no game: it draws the host's snapshot, sends its blows (`inf-hit`) and gestures (`inf-act`), and takes
 * the damage the host names. Cooperation: one game, one total. Rivalry: the host credits each deed to the hunter whose
 * blow made it. The side of the creatures: a player asks for a creature or the queen; the host grants it, takes its
 * moves at the creature's speed and turns its bites into damage on a hunter. Only hunters are targets of a led creature:
 * the people of the island, and children above all, never are.
 * Nothing here opens a socket: `send` is the room's channel, the caller hands over what the channel received. */
import {
  createInfestationRoomViewV1, hostInfestationRoomDeedV1, hostInfestationRoomHitV1, hostInfestationRoomMessageV1,
  infestationRoomDeedOfEventV1, infestationRoomHostV1, infestationRoomScoreMessageV1, infestationRoomTakeoverV1, infestationRoomWorldMessageV1,
  infestationScoreboardV1, reduceInfestationRoomViewV1, syncInfestationRoomHostV1, ISLES_INFESTATION_ROOM_RULES_V1, ISLES_INFESTATION_ROOM_SYNC_DEFAULT_V1,
  type InfestationCreatureRoleV1, type InfestationRoomActV1, type InfestationRoomContextV1, type InfestationRoomCreatureV1, type InfestationRoomDeedV1, type InfestationRoomHostStateV1,
  type InfestationRoomMessageV1, type InfestationRoomOutgoingV1, type InfestationRoomRulesV1, type InfestationRoomViewV1, type InfestationScoreboardV1,
  type InfestationHitContactV1, type InfestationWireBodyV1, type InfestationWireHunterV1, type InfestationWireResinV1, type InfestationWireTargetV1,
  type InfestationWorldMessageV1,
} from "./islesInfestationRoomV1";
import {
  islesInfestationActV1, islesInfestationSayV1, islesInfestationStruggleV1, islesInfestationTargetsV1, islesInfestationViewV1, ISLES_INFESTATION_PLAY_RULES_V1,
  type IslesInfestationBodyV1, type IslesInfestationHudV1, type IslesInfestationResinViewV1, type IslesInfestationSessionV1,
  type IslesInfestationTargetV1,
} from "./islesInfestationPlayV1";
import {islesInfestationGameCasteV1, islesInfestationGameCountV1, islesInfestationGameQueensV1, islesInfestationGameStrikeV1, type IslesInfestationGameEventV1} from "./islesInfestationGameV1";
import {infestationGrabV1, infestationSetDriverV1, ISLES_INFESTATION_RULES_V1} from "./islesInfestationCoreV1";
import type {IslesInfestationStandardKindV1} from "./islesInfestationDnaShapeV1";

/** The id a hunter of the room has in the host's game. */
export const islesInfestationRoomHunterIdV1 = (playerId: string) => "room:" + playerId;
const QUEEN = "queen:";
const HOST_KEEPS = "L’hôte de la salle tient la partie : il chasse, il ne mène pas de créature.";
const far = (ax: number, az: number, bx: number, bz: number) => Math.hypot(ax - bx, az - bz);

// ───────────────────────────── The host's game, as the room sees it ─────────────────────────────

/** The creatures a player may lead: the adults (at the speed of the rules) and the queens, which do not move. */
export function islesInfestationRoomCreaturesV1(session: IslesInfestationSessionV1): InfestationRoomCreatureV1[] {
  const game = session.game, speed = ISLES_INFESTATION_RULES_V1.growth.adult.speed;
  const adults = game.core.creatures.filter(item => item.stage === "adulte")
    .map(item => ({id: item.id, x: item.x, z: item.z, alive: item.health > 0, caste: islesInfestationGameCasteV1(game, item.id, item.stage).mesh, speed}));
  const queens = islesInfestationGameQueensV1(game).map(queen => ({id: QUEEN + queen.hive, x: queen.x, z: queen.z, alive: queen.health > 0, caste: "queen", queen: true, speed: 0}));
  return [...adults, ...queens];
}

/** The host puts a led creature where its player has it (`at`), or gives it back to the game (`at` null). A queen stays put. */
export function islesInfestationRoomLeadV1(session: IslesInfestationSessionV1, creatureId: string, at: {x: number; z: number; facing: number} | null): boolean {
  if (creatureId.startsWith(QUEEN)) return true;
  const creature = session.game.core.creatures.find(item => item.id === creatureId);
  if (!creature) return false;
  if (!at) return infestationSetDriverV1(session.game.core, creatureId, "core");
  infestationSetDriverV1(session.game.core, creatureId, "external");
  creature.x = at.x; creature.z = at.z; creature.heading = at.facing;
  return true;
}

/** A blow of another hunter, after the host's checks: the game takes the damage; the acid wears the striker's kit on its side. */
export function islesInfestationRoomStrikeV1(session: IslesInfestationSessionV1, targetId: string, damage: number): IslesInfestationGameEventV1[] {
  const [prefix, kind, ...rest] = targetId.split(":"), id = rest.join(":");
  if (prefix !== "inf" || !id || !["egg", "parasite", "creature", "queen"].includes(kind)) return [];
  const events = islesInfestationGameStrikeV1(session.game, {kind: kind as "egg" | "parasite" | "creature" | "queen", id} as Parameters<typeof islesInfestationGameStrikeV1>[1], damage);
  for (const event of events) if (event.text) { session.log.push(event.text); if (session.log.length > 5) session.log.shift(); }
  return events;
}

const wireBody = (body: IslesInfestationBodyV1): InfestationWireBodyV1 => ({i: body.id, m: body.mesh, x: body.x, z: body.z, f: body.facing,
  ...(body.scale !== 1 ? {s: body.scale} : {}), ...(body.dna ? {d: body.dna} : {}), ...(body.structure ? {t: body.structure} : {}), ...(body.cocoon ? {c: 1 as const} : {}),
  ...(body.host ? {h: body.host.person ? 1 as const : 0 as const} : {}), ...(body.progress !== undefined ? {p: body.progress} : {})});

/** What the host sends of its game: the bodies, targets and resin around each hunter (nearest first), the count, the
 * seeder, the outcome and what holds each hunter (`hunters`: player id → id in the game). */
export function islesInfestationRoomWorldV1(session: IslesInfestationSessionV1, points: readonly {x: number; z: number}[], hunters: readonly {player: string; id: string}[],
  seq: number, rules: Pick<InfestationRoomRulesV1, "sync"> = ISLES_INFESTATION_ROOM_RULES_V1): Omit<InfestationWorldMessageV1, "from"> {
  const game = session.game, core = game.core, nearest = (x: number, z: number) => Math.min(...points.map(p => far(x, z, p.x, p.z)));
  const bodies = new Map<string, InfestationWireBodyV1>(), resin = new Map<string, InfestationWireResinV1>(), targets = new Map<string, InfestationWireTargetV1>();
  for (const point of points) {
    const view = islesInfestationViewV1(session, point);
    for (const body of view.bodies) if (!bodies.has(body.id)) bodies.set(body.id, wireBody(body));
    for (const cell of view.resin) { const key = cell.x + ":" + cell.z; if (!resin.has(key)) resin.set(key, {x: cell.x, z: cell.z, d: cell.density, o: cell.owner, ...(cell.edge ? {e: 1 as const} : {}),
      ...(cell.hx !== undefined && cell.hz !== undefined ? {hx: cell.hx, hz: cell.hz} : {})}); }
    for (const target of islesInfestationTargetsV1(session, point)) if (!targets.has(target.id))
      targets.set(target.id, {i: target.id, k: target.kind, x: target.x, z: target.z, hp: target.health, mx: target.maxHealth, y: target.height});
  }
  const order = <T extends {x: number; z: number}>(list: Iterable<T>) => [...list].sort((a, b) => nearest(a.x, a.z) - nearest(b.x, b.z));
  const count = islesInfestationGameCountV1(game);
  const holds: InfestationWireHunterV1[] = hunters.map(({player, id}) => {
    const grab = infestationGrabV1(core, id), own = core.carriers.find(item => item.hunter && item.hostId === id), extraction = core.extractions.find(item => item.hunterId === id);
    return {i: player, ...(grab ? {g: [grab.taps, grab.needed, grab.remaining] as [number, number, number]} : {}), ...(own ? {ge: [own.remaining, own.total] as [number, number]} : {}),
      ...(extraction ? {ex: [extraction.remaining, extraction.total] as [number, number]} : {})};
  });
  return infestationRoomWorldMessageV1(rules, {seq, time: core.time, bodies: order(bodies.values()), targets: order(targets.values()), resin: order(resin.values()),
    count: {eggs: count.eggs, parasites: count.parasites, carriers: count.carriers, larvae: count.larvae, adults: count.adults, queens: count.queens, hives: count.hives,
      total: count.total, resinShare: count.resinShare, alertLevel: count.alertLevel, civilShare: count.civilShare},
    seeder: {phase: core.seeder.phase, reserve: core.seeder.reserve, x: core.seeder.x, z: core.seeder.z},
    outcome: core.outcome ? {result: core.outcome.result, reason: core.outcome.reason} : null, hunters: holds});
}

// ───────────────────────────── A client draws the host's game ─────────────────────────────

/** What the scene of a client draws and aims at: the bodies, the resin (`cellMeters`: side of a cell) and the targets of the host's snapshot. */
export function islesInfestationRoomViewOfWorldV1(world: InfestationWorldMessageV1, cellMeters: number, rules = ISLES_INFESTATION_PLAY_RULES_V1):
  {bodies: IslesInfestationBodyV1[]; resin: IslesInfestationResinViewV1[]; targets: IslesInfestationTargetV1[]} {
  const bodies = world.bodies.map(b => ({id: b.i, x: b.x, z: b.z, facing: b.f, scale: b.s ?? 1, mesh: b.m as IslesInfestationStandardKindV1,
    ...(b.d ? {dna: b.d} : {}), ...(b.h !== undefined ? {host: {person: b.h === 1}} : {}), ...(b.p !== undefined ? {progress: b.p} : {}),
    ...(b.t ? {structure: b.t} : {}), ...(b.c ? {cocoon: true} : {})}));
  const resin = world.resin.map(r => ({x: r.x, z: r.z, size: cellMeters, density: r.d, owner: r.o, ...(r.e ? {edge: true} : {}), ...(r.hx !== undefined && r.hz !== undefined ? {hx: r.hx, hz: r.hz} : {})}));
  const label: Record<string, string> = {egg: "egg", parasite: "parasite", creature: "creature", queen: "creature"};
  const targets = world.targets.map(t => ({id: t.i, kind: t.k, x: t.x, z: t.z, health: t.hp, maxHealth: t.mx,
    size: t.k === "queen" ? "reine" : t.k === "creature" ? "humain" : "petit", height: t.y, label: islesInfestationSayV1(label[t.k], {}, rules)}));
  return {bodies, resin, targets};
}

/** The HUD of a client: its own (kit, tracker, wear, log) with the host's count, seeder, outcome and what holds it. */
export function islesInfestationRoomHudV1(own: IslesInfestationHudV1, world: InfestationWorldMessageV1, selfId: string, at: {x: number; z: number}): IslesInfestationHudV1 {
  const s = world.seeder, shown = s.phase === "rolling" || s.phase === "laying" || s.phase === "capsule" || s.phase === "retreating";
  const hold = world.hunters.find(item => item.i === selfId);
  return {...own, time: world.time, count: {...world.count, seederReserve: s.reserve, seederPhase: s.phase} as IslesInfestationHudV1["count"],
    seeder: {phase: s.phase, label: islesInfestationSayV1("seeder-" + s.phase), reserve: s.reserve, distance: shown ? far(s.x, s.z, at.x, at.z) : null,
      heading: shown ? Math.atan2(s.x - at.x, s.z - at.z) : null},
    grab: hold?.g ? {taps: hold.g[0], needed: hold.g[1], remaining: hold.g[2]} : null,
    gestation: hold?.ge ? {remaining: hold.ge[0], total: hold.ge[1]} : null,
    extraction: hold?.ex ? {remaining: hold.ex[0], total: hold.ex[1], self: true} : null,
    outcome: world.outcome ? {...world.outcome, text: islesInfestationSayV1("outcome-" + world.outcome.reason)} : null};
}

// ───────────────────────────── The link ─────────────────────────────

/** A hunter of the room as the channel has it (presence and last state). */
export interface IslesInfestationRoomPeerV1 { id: string; name: string; joinedAt: number;
  state?: {x: number; z: number; facing: number; health: number; cloaked: boolean; inside: string | null} }
export interface IslesInfestationRoomFrameV1 {
  /** Seconds (the same clock every frame). */
  now: number;
  /** The hunters present, this one included (presence), with the last state of the others. */
  peers: readonly IslesInfestationRoomPeerV1[];
  /** Messages `inf-…` received since the last frame. */
  inbox: readonly InfestationRoomMessageV1[];
  /** This hunter. */
  self: {x: number; z: number; facing: number; health: number; cloaked: boolean};
}
/** What a frame gives the game: who is host, the damage this hunter takes, lines for the log, and whether its creature was granted or taken back. */
export interface IslesInfestationRoomTickV1 { host: boolean; hurt: number; notes: string[]; granted: {creature: string; role: InfestationCreatureRoleV1; x: number; z: number} | null; revoked: boolean }

/** The state of the side of the creatures that marks the player's avatar for the others (its realtime `inside`). */
export const ISLES_INFESTATION_ROOM_LEADING_V1 = "infestation:creature";

export interface IslesInfestationRoomLinkV1 {
  readonly selfId: string;
  /** Takes the frame's messages (before the game steps). */
  tick(frame: IslesInfestationRoomFrameV1): IslesInfestationRoomTickV1;
  /** Host: the other hunters for the step of the game (`others`), those who lead a creature left out. */
  others(frame: IslesInfestationRoomFrameV1): {id: string; x: number; z: number; alive: boolean; cloaked?: boolean}[];
  /** Host, after the step: blows of the creatures on the others, deeds of its own blows, the snapshot and the board when due. */
  afterStep(frame: IslesInfestationRoomFrameV1, step: {othersHurt?: readonly {hunterId: string; creature: string; damage: number}[]}): void;
  /** Host: the events of its own blow (for its deeds). Client: sends the blow to the host. */
  strike(target: string, damage: number, hit: {weapon: string; contact: InfestationHitContactV1; distance: number}, events?: readonly IslesInfestationGameEventV1[]): void;
  /** A gesture: the host applies it to its game, a client sends it. Returns the line to show, if any. */
  act(act: InfestationRoomActV1, frame: IslesInfestationRoomFrameV1): string;
  /** Asks the host for a creature or the queen (a line when it cannot be asked: the host keeps the game); gives it back. */
  claim(role: InfestationCreatureRoleV1): string;
  release(): void;
  /** While leading: where the creature goes and what it does (at most `intentHz` a second). True when sent. */
  intent(frame: IslesInfestationRoomFrameV1, move: {x: number; z: number; facing: number; action?: string; target?: string}): boolean;
  /** This player's creature, if it leads one. */
  leading(): {creature: string; role: InfestationCreatureRoleV1} | null;
  /** A correction of the host for the creature of this player, once. */
  takeCorrection(): {x: number; z: number} | null;
  /** The host's last snapshot (a client), or null. */
  world(): InfestationWorldMessageV1 | null;
  /** The board as shown (names: player id → name). */
  scoreboard(names: Readonly<Record<string, string>>): InfestationScoreboardV1;
  /** The last word of the host for this player. */
  notice(): string | null;
  /** QA. */
  debug(): {hostId: string | null; view: InfestationRoomViewV1; hostState: InfestationRoomHostStateV1 | null; worldSeq: number};
}

/** The link of one player. `send`: the channel (`inf-…` events); `session`: this player's game (only the host's is stepped). */
export function createIslesInfestationRoomLinkV1(options: {selfId: string; selfHunterId: string; session: IslesInfestationSessionV1;
  send: (message: InfestationRoomOutgoingV1) => boolean; rules?: InfestationRoomRulesV1; enabled?: boolean; allowQueen?: boolean}): IslesInfestationRoomLinkV1 {
  const rules = options.rules ?? ISLES_INFESTATION_ROOM_RULES_V1, sync = rules.sync ?? ISLES_INFESTATION_ROOM_SYNC_DEFAULT_V1, session = options.session, selfId = options.selfId;
  const damageOf = rules.creatureDamage ?? {};
  let view = createInfestationRoomViewV1(), hostState: InfestationRoomHostStateV1 | null = null, hostId: string | null = null, world: InfestationWorldMessageV1 | null = null;
  let worldAt = -Infinity, scoreAt = -Infinity, seq = 0, intentSeq = 0, intentAt = -Infinity, hurt = 0, notes: string[] = [], correction: {x: number; z: number} | null = null;
  let lastNotice: string | null = null;
  const gameId = (player: string) => (player === selfId ? options.selfHunterId : islesInfestationRoomHunterIdV1(player));
  /** The host sends, and takes its own message as the others will (the channel does not echo). */
  const emit = (message: InfestationRoomOutgoingV1) => {
    options.send(message);
    const own = {...message, from: selfId} as InfestationRoomMessageV1;
    view = reduceInfestationRoomViewV1(view, rules, own, hostId, selfId);
    if (own.type === "inf-hurt" && own.to === selfId) hurt += own.damage;
  };
  const context = (frame: IslesInfestationRoomFrameV1): InfestationRoomContextV1 => ({now: frame.now, enabled: options.enabled !== false, allowQueen: options.allowQueen,
    players: frame.peers.map(peer => peer.id), creatures: islesInfestationRoomCreaturesV1(session),
    // Only the hunters of the room: no one else is ever a target of a led creature.
    targets: frame.peers.filter(peer => !Object.hasOwn(hostState?.controllers ?? {}, peer.id)).map(peer => peer.id === selfId
      ? {id: peer.id, x: frame.self.x, z: frame.self.z} : {id: peer.id, x: peer.state?.x ?? Infinity, z: peer.state?.z ?? Infinity})});
  const healthOf = (frame: IslesInfestationRoomFrameV1, id: string) => (id === selfId ? frame.self.health : frame.peers.find(peer => peer.id === id)?.state?.health ?? 0);
  const deed = (by: string, kind: InfestationRoomDeedV1, target: string) => {
    if (!hostState) return;
    const step = hostInfestationRoomDeedV1(hostState, {by, deed: kind, target}); hostState = step.state; step.out.forEach(emit);
  };
  const deedsOf = (by: string, events: readonly IslesInfestationGameEventV1[], target: string) => {
    for (const event of events) { const found = infestationRoomDeedOfEventV1(event, target.startsWith("inf:queen:") ? target.slice(10) : undefined); if (found) deed(by, found.deed, found.target); }
  };
  const holdsBefore = () => new Set([...session.game.core.carriers.filter(item => !item.hunter).map(item => item.hostId), ...session.game.hive.hives.flatMap(hive => hive.cocoons.map(item => item.id))]);
  const hostAct = (player: string, act: InfestationRoomActV1, at: {x: number; z: number}, alive: boolean): string => {
    const id = gameId(player);
    if (act === "struggle") return islesInfestationStruggleV1(session, id).map(event => event.text).filter(Boolean).join(" ");
    const before = holdsBefore(), result = islesInfestationActV1(session, {id, x: at.x, z: at.z, alive}, act === "extract"), after = holdsBefore();
    const delivered = [...before].find(item => !after.has(item));
    if (delivered) deed(player, "host", delivered);
    return result.message;
  };
  const hostHandle = (message: InfestationRoomMessageV1, frame: IslesInfestationRoomFrameV1) => {
    if (!hostState) return;
    const peer = frame.peers.find(item => item.id === message.from);
    if (message.type === "inf-claim" || message.type === "inf-release" || message.type === "inf-intent") {
      const step = hostInfestationRoomMessageV1(hostState, rules, message, context(frame));
      hostState = step.state; step.out.forEach(emit);
      for (const out of step.out) if (out.type === "inf-revoke") islesInfestationRoomLeadV1(session, out.creature, null);
      for (const out of step.out) if (out.type === "inf-grant") { const creature = islesInfestationRoomCreaturesV1(session).find(item => item.id === out.creature);
        if (creature) islesInfestationRoomLeadV1(session, creature.id, {x: creature.x, z: creature.z, facing: 0}); }
      const intent = step.intent;
      if (intent) {
        islesInfestationRoomLeadV1(session, intent.creature, {x: intent.x, z: intent.z, facing: intent.facing});
        if (intent.action?.target) {
          const queen = intent.creature.startsWith(QUEEN), damage = damageOf[queen ? "queen-" + intent.action.id : intent.action.id] ?? 0;
          if (damage > 0) {
            const health = healthOf(frame, intent.action.target);
            emit({type: "inf-hurt", to: intent.action.target, damage, creature: intent.creature});
            if (health > 0 && health <= damage) deed(intent.by, "hunter-downed", intent.action.target + "@" + Math.floor(frame.now));
          }
        }
      }
      return;
    }
    if (message.type === "inf-hit") {
      const hunters = frame.peers.filter(item => item.state).map(item => ({id: item.id, x: item.state!.x, z: item.state!.z}));
      const targets = islesInfestationTargetsV1(session, {x: 0, z: 0}, Infinity).map(target => ({id: target.id, x: target.x, z: target.z}));
      const step = hostInfestationRoomHitV1(hostState, rules, message, {now: frame.now, players: frame.peers.map(item => item.id), hunters, targets});
      hostState = step.state;
      if (step.accepted) deedsOf(step.accepted.by, islesInfestationRoomStrikeV1(session, step.accepted.target, step.accepted.damage), step.accepted.target);
      return;
    }
    if (message.type === "inf-act" && peer?.state && !Object.hasOwn(hostState.controllers, message.from)) hostAct(message.from, message.act, peer.state, peer.state.health > 0);
  };
  const link: IslesInfestationRoomLinkV1 = {
    selfId,
    tick(frame) {
      hurt = 0; notes = []; const tick: IslesInfestationRoomTickV1 = {host: false, hurt: 0, notes: [], granted: null, revoked: false};
      const nextHost = infestationRoomHostV1(frame.peers);
      if (nextHost !== hostId) {
        const wasHost = hostId === selfId;
        hostId = nextHost;
        if (hostId === selfId && !wasHost) {
          // This player becomes the host: its game is now the one that counts, every creature led before goes back to it.
          const takeover = infestationRoomTakeoverV1(view); hostState = takeover.state; takeover.out.forEach(emit);
          for (const creature of islesInfestationRoomCreaturesV1(session)) islesInfestationRoomLeadV1(session, creature.id, null);
        } else if (hostId !== selfId) hostState = null;
      }
      const mineBefore = Object.hasOwn(view.controllers, selfId) ? view.controllers[selfId] : null;
      for (const message of frame.inbox) {
        if (message.from === selfId) continue;
        view = reduceInfestationRoomViewV1(view, rules, message, hostId, selfId);
        if (message.from === hostId) {
          if (message.type === "inf-world" && (!world || message.seq > world.seq || message.time < world.time - 1)) world = message;
          if (message.type === "inf-hurt" && message.to === selfId) hurt += message.damage;
          if (message.type === "inf-correct" && message.to === selfId) correction = {x: message.x, z: message.z};
        }
        if (hostId === selfId) hostHandle(message, frame);
      }
      if (hostState) {
        const step = syncInfestationRoomHostV1(hostState, context(frame)); hostState = step.state; step.out.forEach(emit);
        for (const out of step.out) if (out.type === "inf-revoke") islesInfestationRoomLeadV1(session, out.creature, null);
      }
      const mine = Object.hasOwn(view.controllers, selfId) ? view.controllers[selfId] : null;
      if (mine && mine.creature !== mineBefore?.creature) {
        const body = hostId === selfId ? islesInfestationRoomCreaturesV1(session).find(item => item.id === mine.creature)
          : world?.bodies.find(item => item.i === (mine.creature.startsWith(QUEEN) ? "inf-queen-" + mine.creature.slice(QUEEN.length) : "inf-cre-" + mine.creature));
        tick.granted = {creature: mine.creature, role: mine.role, x: body?.x ?? frame.self.x, z: body?.z ?? frame.self.z};
        notes.push(mine.role === "queen" ? "Vous menez la reine." : "Vous menez une créature de la ruche.");
      }
      if (mineBefore && !mine) { tick.revoked = true; if (view.notice?.text) notes.push(view.notice.text); }
      if (view.notice?.text && view.notice.text !== lastNotice && !tick.revoked) notes.push(view.notice.text);
      lastNotice = view.notice?.text ?? null;
      return {...tick, host: hostId === selfId, hurt, notes};
    },
    others(frame) {
      if (hostId !== selfId) return [];
      return frame.peers.filter(peer => peer.id !== selfId && peer.state && !Object.hasOwn(hostState?.controllers ?? {}, peer.id) && peer.state.inside !== ISLES_INFESTATION_ROOM_LEADING_V1)
        .map(peer => ({id: islesInfestationRoomHunterIdV1(peer.id), x: peer.state!.x, z: peer.state!.z, alive: peer.state!.health > 0, cloaked: peer.state!.cloaked}));
    },
    afterStep(frame, step) {
      if (hostId !== selfId || !hostState) return;
      for (const blow of step.othersHurt ?? []) {
        if (!blow.hunterId.startsWith("room:") || blow.damage <= 0) continue;
        emit({type: "inf-hurt", to: blow.hunterId.slice(5), damage: blow.damage, creature: blow.creature || "inf"});
      }
      if (frame.now - worldAt >= 1 / sync.worldHz) {
        worldAt = frame.now;
        const peers = frame.peers.filter(peer => peer.id === selfId || peer.state);
        const points = peers.map(peer => (peer.id === selfId ? {x: frame.self.x, z: frame.self.z} : {x: peer.state!.x, z: peer.state!.z}));
        const message = islesInfestationRoomWorldV1(session, points, peers.map(peer => ({player: peer.id, id: gameId(peer.id)})), ++seq, rules);
        // The channel takes frames of a bounded size: a snapshot too large loses its farthest resin, then bodies.
        let sent = options.send(message);
        for (let cut = 0.75; !sent && cut > 0.2; cut -= 0.25)
          sent = options.send({...message, resin: message.resin.slice(0, Math.floor(message.resin.length * cut)), bodies: message.bodies.slice(0, Math.floor(message.bodies.length * cut)),
            targets: message.targets.slice(0, Math.floor(message.targets.length * cut))});
      }
      if (frame.now - scoreAt >= 5) { scoreAt = frame.now; emit(infestationRoomScoreMessageV1(rules, hostState.board)); }
    },
    strike(target, damage, hit, events) {
      if (hostId === selfId) { deedsOf(selfId, events ?? [], target); return; }
      if (hostId) options.send({type: "inf-hit", target, damage: Math.max(0.01, Math.min(damage, sync.hit.maxDamage)), weapon: hit.weapon.slice(0, 32), contact: hit.contact, distance: Math.max(0, hit.distance)});
    },
    act(act, frame) {
      if (hostId === selfId) return hostAct(selfId, act, frame.self, frame.self.health > 0);
      if (hostId) options.send({type: "inf-act", act});
      return "";
    },
    claim(role) {
      // The host keeps the game of the room: it hunts, it does not lead a creature.
      if (hostId === selfId || !hostId) return HOST_KEEPS;
      options.send({type: "inf-claim", role}); return "";
    },
    release() { if (hostId && hostId !== selfId) options.send({type: "inf-release"}); },
    intent(frame, move) {
      const mine = Object.hasOwn(view.controllers, selfId) ? view.controllers[selfId] : null;
      if (!mine || (frame.now - intentAt < 1 / rules.creatureSide.intentHz && !move.action)) return false;
      intentAt = frame.now;
      const message = {type: "inf-intent" as const, seq: ++intentSeq, creature: mine.creature, x: move.x, z: move.z, facing: move.facing,
        ...(move.action ? {action: move.action} : {}), ...(move.target ? {target: move.target} : {})};
      return hostId !== selfId && options.send(message);
    },
    leading() { const mine = Object.hasOwn(view.controllers, selfId) ? view.controllers[selfId] : null; return mine ? {creature: mine.creature, role: mine.role} : null; },
    takeCorrection() { const out = correction; correction = null; return out; },
    world: () => (hostId === selfId ? null : world),
    scoreboard: names => infestationScoreboardV1(rules, hostState?.board ?? view.board, names, Object.keys(hostState?.controllers ?? view.controllers)),
    notice: () => view.notice?.text ?? null,
    debug: () => ({hostId, view, hostState, worldSeq: world?.seq ?? 0}),
  };
  return link;
}
