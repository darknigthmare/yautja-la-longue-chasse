import {exoHuntBody} from './exoBestiary';
import {blowIn, type ExoHuntEvent} from './exoHunt';
import {exoWorldOf} from './exoHuntSession';
import {bannedInLine} from './exoBanned';
import {battleFlat, battleGoal, battleOwes, battlePoint, battleRules, battleSolid, battleStep, breakOff, openBattle, stepBattle, upright, type Battle, type WarCue} from './exoWarBattle';
import {CONQUEST_KEY, battleKind, campaignOf, declareWar, newConquest, pointOf, readConquest, warClanName, warData, warIssue, warMode, warResult, warSite, warWorld, WAR_CLANS, type BattleKind, type BattleOutcome, type ConquestRegister} from './exoWar';
import {makeTerrain, rangeTo, surfaceFrame, travel, wrap, type ExoPoint} from './exoTerrain';
import type {WildTurn} from './exoWildSession';
import {mul} from './starCatalog';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
const EYE = 1.7, FAIR = new Set<string>(['map', 'shard', 'beacon', 'flayer', 'sampler']);
export type WarReport = {outcome: BattleOutcome; mode: string; region: string; clan: string; why: string; words: string; beaten: number; saved: number; seconds: number};
export type WarScene = {battle: Battle; clan: string};
export type WarOrder = {clan: string; point: string};

/** The war of the clans: its map in the hall, and one battle at a time on the ground of its world. */
export class ExoWarSession {
  register: ConquestRegister;
  battle: Battle | null = null;
  report: WarReport | null = null;
  order: WarOrder | null = null;
  /** Seconds left before the hunter is taken home. */
  ending = 0;
  private locked = false;
  private failed = false;
  private harm: {id: string; damage: number}[] = [];
  private cues: WarCue[] = [];
  private world = '';
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null; try { raw = store?.getItem(CONQUEST_KEY) ?? null; } catch { this.failed = true; }
    const read = readConquest(raw); this.locked = !read; this.register = read ?? newConquest();
  }
  get warning() { return this.locked ? 'Registre de conquête illisible par cette version ; il est conservé.' : this.failed ? 'Registre de conquête non enregistré.' : ''; }
  reset() { this.battle = null; this.order = null; this.ending = 0; this.harm = []; this.cues = []; }
  takeHarm() { const {harm} = this; this.harm = []; return harm; }
  drain() { const {cues} = this; this.cues = []; return cues; }
  declare(clan: string, entropy: number, now: number) { if (this.locked) return false; const next = declareWar(this.register, clan, entropy, now); if (next === this.register) return false; this.register = next; this.persist(); return true; }
  /** The land where a point is fought over, and where one is set down. `null`: this point cannot be opened. */
  prepare(order: WarOrder, takes: (world: {system: string; body: string}) => number) {
    const c = campaignOf(this.register, order.clan), q = c && pointOf(c, order.point); if (!c || !q || this.locked || warIssue(c, order.point)) return null;
    const kind = battleKind(q.point); if (kind === 'siege') return null;
    const world = warWorld(c), body = exoHuntBody(world)!, t = makeTerrain(body, undefined, world.system), site = warSite(world, q.point, kind, t), chief = WAR_CLANS.find(w => w.id === order.clan)!.chief;
    const battle = openBattle({kind, threat: q.point.difficulty, clan: warClanName(order.clan), region: q.region.name, chief, site, radius: body.radius, seed: `${order.clan}/${c.entropy}/${order.point}/${q.point.attempts}`, takes: takes(world)});
    const drop = battlePoint(battle, warData.layouts[kind].drop), [x, z] = warData.layouts[kind].drop;
    return {world, battle, place: {site, drop, ship: battlePoint(battle, [x + 16, z + 34])}};
  }
  begin(order: WarOrder, p: NonNullable<ReturnType<ExoWarSession['prepare']>>) { this.reset(); this.report = null; this.order = order; this.battle = p.battle; this.world = p.world.system + '/' + p.world.body; }
  /** Told in the hall; the rules of the campaign change the map. */
  settle(order: WarOrder, outcome: BattleOutcome, now: number, b: Battle | null, why = '') {
    const c = campaignOf(this.register, order.clan), q = c && pointOf(c, order.point); if (!q) return null;
    const done = warResult(this.register, order.clan, order.point, outcome, now); if (!done.accepted) return null;
    this.register = done.register; this.persist();
    return this.report = {outcome, mode: warMode(q.point), region: q.region.name, clan: warClanName(order.clan), why: b?.why ?? why, words: done.message, beaten: b?.beaten ?? 0, saved: b?.saved ?? 0, seconds: b ? Math.round(b.tick / warData.hz) : 0};
  }
  private ground(log: SpaceLog) {
    const world = this.battle && exoWorldOf(log), e = log.exo; if (!world || !e || world.system + '/' + world.body !== this.world) return null;
    const body = exoHuntBody(world)!; return {e, world, radius: body.radius, t: makeTerrain(body, log.exoDigs, world.system, log.exoGalleries)};
  }
  private sees(g: NonNullable<ReturnType<ExoWarSession['ground']>>) {
    const {t, radius} = g;
    return {
      open: (q: ExoPoint) => { const {x, y, z} = mul(surfaceFrame(q).up, radius); return t.cut(x, y, z) <= 0 && !t.opening(x, y, z); },
      clear: (a: ExoPoint, b: ExoPoint) => {
        const {distance, bearing} = rangeTo(a, b, radius), n = Math.min(18, Math.ceil(distance / 3)), from = t.sample(a) + EYE, to = t.sample(b) + EYE - .4;
        for (let i = 1; i < n; i++) if (t.sample(travel(a, bearing, distance * i / n, radius)) > from + (to - from) * i / n - .1) return false; return true;
      },
    };
  }
  /** Works stop the hunter as they stop the others. */
  hold(log: SpaceLog, from: ExoPoint, high: number) {
    const b = this.battle, e = log.exo; if (!b || !e?.onFoot || e.underground || high > 2.6 || !this.ground(log) || !battleSolid(b, e) || battleSolid(b, from)) return;
    // Along the wall when one side stays free, or not at all.
    const {distance, bearing} = rangeTo(from, e, b.radius); for (const s of [1, -1]) { const p = travel(from, bearing + s * 1.15, distance * .6, b.radius); if (!battleSolid(b, p)) { Object.assign(e, {lat: p.lat, lon: p.lon}); return; } }
    Object.assign(e, {lat: from.lat, lon: from.lon, motion: 0});
  }
  nearest(p: ExoPoint) { let id = 'banni', best = Infinity; for (const f of [...this.battle?.foes ?? [], ...this.battle?.allies ?? []]) { const d = rangeTo(f.at, p, 1).distance; if (d < best) { best = d; id = f.id!; } } return id; }
  ahead(log: SpaceLog, far = 0) {
    const g = this.battle && !this.battle.over && this.ground(log); if (!g || !g.e.onFoot) return; const {clear} = this.sees(g);
    const seen = upright(this.battle!).flatMap(f => bannedInLine(f, {at: g.e, heading: g.e.heading, radius: g.radius, clear}, Math.max(far, 20))?.distance ?? []); return seen.length ? Math.min(...seen) : undefined;
  }
  /** The confirm key works on something here. */
  target(log: SpaceLog) { const b = this.battle, g = b && !b.over && battleStep(b).id === 'recover' && this.ground(log); return !!g && b!.marks.some(m => m.kind === 'work' && !m.done && rangeTo(g.e, m.at, g.radius).distance < warData.work.handM); }
  retreat(log: SpaceLog) { const b = this.battle, e = log.exo; if (!b || b.over || !e) return false; breakOff(b, this.cues, {lat: e.lat, lon: e.lon}); return true; }
  step(log: SpaceLog, seconds: number, now: {events: readonly ExoHuntEvent[]; dodging: boolean; veiled: boolean; holding: boolean; health: number; takes: number}): WildTurn | null {
    const b = this.battle; if (!b) return null;
    const g = this.ground(log), foot = !!g?.e.onFoot;
    if (b.over) { this.ending += seconds; if (g && foot) stepBattle(b, seconds, {...this.input(g, now), health: now.health}); return null; }
    // A ship is allowed for a hunt; taking off from a battle is leaving it.
    if (!g || !foot && b.kind !== 'hunt') { breakOff(b, this.cues, b.site); return {text: 'Bataille quittée · Le parti se replie', good: false}; }
    if (!foot) return null;
    const was = b.step, stage = b.sled?.state, blow = blowIn(now.events), far = b.far;
    const unfair = blow?.weapon === 'plasma' || now.veiled || now.events.some(v => v.type === 'cloak' && v.on || v.type === 'tech' && v.state === 'used' && !FAIR.has(v.kind) || v.type === 'gadget' && v.state === 'thrown');
    const {harm, cues} = stepBattle(b, seconds, {...this.input(g, now), unfair, health: now.health, weapon: blow?.struck ? undefined : blow?.weapon, reachM: blow?.reachM ?? 0, arc: blow?.arc ?? 0, damage: blow?.damage ?? 0, parried: now.events.some(v => v.type === 'parried' && b.foes.some(f => f.id === v.id))});
    this.harm.push(...harm); this.cues.push(...cues); if (this.cues.length > 64) this.cues.splice(0, this.cues.length - 64);
    if (b.over) return {text: b.why, good: (b.over as BattleOutcome) === 'victory'};
    if (b.step !== was) return {text: battleStep(b).label, good: true};
    for (const c of cues) {
      if (c.type === 'alarm') return {text: `Alerte au relais · Verrouillage dans ${Math.ceil(b.alarm!.left)} s`, good: false};
      if (c.type === 'calm') return {text: 'L’alerte retombe · Le relais reste sur ses gardes', good: true};
      if (c.type === 'casualty') return {text: `Un blessé est tombé · ${b.casualties} / 3`, good: false};
      if (c.type === 'saved') return {text: b.sled?.state === 'done' && !b.saved ? 'Convoi arrivé au terme de la route' : b.saved ? `${b.saved} blessés évacués` : 'Le convoi a passé un relais', good: true};
      if (c.type === 'sabotage') return {text: 'Balise muette', good: true};
      if (c.type === 'burst') return {text: 'Réserve détruite', good: true};
      if (c.type === 'horn') return {text: 'Le cor du clan rival appelle ses renforts', good: false};
    }
    if (b.sled && b.sled.state !== stage && b.sled.state === 'halt') return {text: 'Le convoi s’arrête sous le feu', good: false};
    return b.far && !far ? {text: 'Vous quittez le champ de bataille · Plus loin, ce sera un repli', good: false} : null;
  }
  private input(g: NonNullable<ReturnType<ExoWarSession['ground']>>, now: {dodging: boolean; veiled: boolean; holding: boolean; takes: number}) {
    const {e, radius} = g; return {at: {lat: e.lat, lon: e.lon}, heading: e.heading, pitch: e.pitch, radius, dodging: now.dodging, veiled: now.veiled, still: e.motion < .05, holding: now.holding, takes: now.takes, reachM: 0, arc: 0, damage: 0, unfair: false, parried: false, stunned: false, ...this.sees(g)};
  }
  scene(log: SpaceLog): WarScene | null { return this.battle && this.ground(log) ? {battle: this.battle, clan: this.order!.clan} : null; }
  readout(log: SpaceLog) {
    const b = this.battle, g = b && this.ground(log); if (!b || !g?.e.onFoot) return null;
    const rules = battleRules(b.kind), s = battleStep(b), foes = upright(b), goal = battleGoal(b, g.e), way = goal && rangeTo(g.e, goal.at, g.radius), boss = foes.find(f => f.role === 'boss' || f.role === 'chief'), owes = battleOwes(b), hold = b.marks.find(m => m.kind === 'hold' && !m.done), here = b.marks.find(m => m.kind === 'work' && !m.done && rangeTo(g.e, m.at, g.radius).distance < warData.work.handM);
    return {kind: b.kind as BattleKind, title: rules?.label ?? (b.kind === 'duel' ? 'Duel du chef' : 'Chasse sur le territoire'), region: b.region, step: b.step, steps: b.steps.length, label: s.label, count: b.count, of: s.count, foes: foes.filter(f => f.awake).length, over: b.over, why: b.why,
      goal: goal && way ? {name: goal.name, distance: way.distance, turn: wrap(way.bearing - g.e.heading)} : null, boss: boss?.awake ? {name: boss.who.name, hp: boss.hp / boss.full} : null,
      left: b.deadline === null ? null : Math.max(0, Math.ceil(b.deadline)), hurry: b.deadline !== null && b.deadline <= (rules?.deadline?.warningSeconds ?? 60),
      alarm: b.alarm ? {on: b.alarm.on, left: Math.ceil(b.alarm.left), k: Math.min(1, b.alarm.k / (rules?.alarm?.graceSeconds ?? 1.2))} : null, sled: b.sled && b.sled.state !== 'done' ? {health: Math.ceil(b.sled.health), state: b.sled.state} : null,
      hold: hold && s.id !== 'scan' && owes === 'hold' && rangeTo(g.e, hold.at, g.radius).distance < warData.holds.radiusM ? {k: hold.k, place: b.marks.filter(m => m.kind === 'hold').indexOf(hold) + 1, of: b.marks.filter(m => m.kind === 'hold').length} : null, casualties: b.casualties, saved: b.saved,
      work: here && s.id === 'recover' ? {k: here.k, text: b.kind === 'raid' ? 'Détruire la réserve' : 'Saboter la balise'} : null, scan: s.id === 'scan' ? Math.max(0, ...b.marks.filter(m => m.kind === 'scan' && !m.done).map(m => m.k)) : 0,
      allies: b.allies.map(a => ({name: a.id!, hp: a.hp / a.full, down: a.mode === 'down'})), flat: battleFlat(b, g.e), far: b.far};
  }
  persist() {
    if (this.locked || !this.store) return;
    try { const current = this.store.getItem(CONQUEST_KEY); if (current === null && !this.register.campaigns.length || current !== null && !readConquest(current)) return; this.store.setItem(CONQUEST_KEY, JSON.stringify(this.register)); this.failed = false; } catch { this.failed = true; }
  }
}
export type WarFieldReadout = NonNullable<ReturnType<ExoWarSession['readout']>>;
