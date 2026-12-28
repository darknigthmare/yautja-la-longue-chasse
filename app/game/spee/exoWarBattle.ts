import field from '../data/clanWarFieldActionV1.json' with {type: 'json'};
import data from './data/exoWar.json' with {type: 'json'};
import {bannedInLine, stepBanned, type BannedCue, type BannedFoe, type BannedInput, type FoeStats} from './exoBanned';
import {sitePoint, type Site} from './exoMissions';
import {rangeTo, spatialHash, travel, wrap, type ExoPoint} from './exoTerrain';
import {seedOf} from './starCatalog';
import type {BattleKind, BattleOutcome} from './exoWar';

/** One battle of the clan war, on foot, on open ground. Objectives, waves, warbands, delays and what loses come from the field
 * actions of the 2D game (`clanWarFieldActionV1.json`); this file gives them metres. Changes the battle in place. */
const {hz, allies: A, wake, scan, work, convoy: C, roles, threat: T} = data, rad = Math.PI / 180;
type Kind2D = keyof typeof field.kinds;
type Wave = {id: string; trigger: 'start' | 'objective'; objective?: string; role: 'light' | 'fast' | 'heavy'; count: number; healthScale: number};
type Rules = {label: string; briefing: string; success: string; failureHint: string; bossRank: string; bossArticle: string; bossHealthScale: number; objectives: {kind: string; count: number; label: string}[]; waves: Wave[];
  alarm?: {graceSeconds: number; lockdownSeconds: number; standDownSeconds: number; repeatScale: number; minLockdownSeconds: number; texts: Record<string, string>};
  deadline?: {secondsByThreat: number[]; warningSeconds: number; texts: Record<string, string>};
  tracker?: {convoy?: {integrity: number; damagePerSecond: number}; holds?: {holdSeconds: number; perPoint: number; casualtyEverySeconds: number; maxCasualties: number}; texts: Record<string, string>}};
export const battleRules = (kind: BattleKind) => (field.kinds as unknown as Record<string, Rules>)[kind as Kind2D] as Rules | undefined;
export type WarStep = 'scan' | 'hunt' | 'recover' | 'boss' | 'extract' | 'duel' | 'prey';
export type WarFoe = BannedFoe & {role: keyof typeof roles; wave: string; awake: boolean; fell?: number; home: ExoPoint};
export type WarAlly = BannedFoe & {slot: number};
export type WarMark = {at: ExoPoint; done: boolean; k: number; kind: 'scan' | 'work' | 'hold'; lost: number};
export type WarSled = {at: ExoPoint; heading: number; leg: number; along: number; health: number; state: 'wait' | 'halt' | 'roll' | 'done'};
export type WarCue = {type: BannedCue['type'] | 'read' | 'sabotage' | 'burst' | 'alarm' | 'calm' | 'horn' | 'casualty' | 'saved' | 'victory' | 'defeat'; at: ExoPoint; id?: string; left?: number};
export type Battle = {
  kind: BattleKind; threat: number; clan: string; region: string; site: Site; radius: number; hue: number; tick: number; units: number; steps: {id: WarStep; count: number; label: string}[]; step: number; count: number;
  foes: WarFoe[]; allies: WarAlly[]; still: BannedFoe[]; queue: {wave: string; role: WarFoe['role']; scale: number}[]; called: string[]; beaten: number; boss: string;
  marks: WarMark[]; sled: WarSled | null; deadline: number | null; alarm: {k: number; left: number; calm: number; times: number; on: boolean} | null;
  casualties: number; saved: number; over: BattleOutcome | null; why: string; since: number; far: boolean; takes: number; hauler: BannedFoe | null;
};
export type WarInput = Omit<BannedInput, 'wait'> & {health: number; /** Trophies of the great preys of this world. */ takes: number};
const plan = (b: Pick<Battle, 'kind'>) => data.layouts[b.kind] as unknown as {drop: number[]; exit: number[]; boss: number[]; scans: number[][]; work?: number[][]; holds?: number[][]; route?: number[][]; entry: number[][]; posts: number[][]; still?: number[][]; works: [string, number, number, number][]};
export const battlePoint = (b: Pick<Battle, 'site' | 'radius'>, p: readonly number[]) => sitePoint(b.site, p, b.radius);
export const battleWorks = (b: Pick<Battle, 'kind'>) => plan(b).works;
/** Metres of the plan: x to the right of the attack, z behind it. */
export function battleFlat(b: Pick<Battle, 'site' | 'radius'>, p: ExoPoint) { const {distance, bearing} = rangeTo(b.site, p, b.radius), a = bearing - b.site.heading; return {x: distance * Math.sin(a), z: -distance * Math.cos(a)}; }

function fighter(id: string, name: string, look: string, stats: FoeStats, at: ExoPoint, heading: number, side: 1 | -1): BannedFoe {
  return {who: {system: 'guerre', body: id, name, rank: 0}, look, id, stats, masked: true, tick: 0, units: 0, at, heading, mode: 'shadow', since: 0, until: 1e9, hp: stats.hp, full: stats.hp, side, blow: 0, hit: false,
    veiled: false, shown: 0, shots: 0, bolts: [], oath: 'none', faithless: false, healed: true, wrecked: true, hold: 0, torn: false, pace: 0, blocked: 0, lawful: true};
}
function enlist(b: Battle, role: WarFoe['role'], wave: string, scale: number, at: ExoPoint, heading: number, awake: boolean, name = 'Guerrier du clan rival'): WarFoe {
  const r = roles[role] as {look: string; shoots?: boolean; stats: FoeStats}, n = b.foes.length + b.beaten * 7 + b.tick, k = 1 + T.hp * (b.threat - 1), hp = Math.round(r.stats.hp * scale * k), stats = {...r.stats, hp, damage: Math.round(r.stats.damage * (1 + T.damage * (b.threat - 1)))};
  const f = fighter(`${wave}-${b.called.length}-${n}`, name, r.look, stats, at, heading, n % 2 ? 1 : -1);
  return {...f, wrecked: !r.shoots, role, wave, awake, home: at};
}
const rouse = (f: WarFoe) => { if (f.awake || f.fell !== undefined) return; f.awake = true; f.mode = f.wrecked ? 'close' : 'shadow'; f.since = f.tick; f.until = f.tick + (f.wrecked ? 6 * hz : 30); f.veiled = false; };
export const upright = (b: Battle) => b.foes.filter(f => f.fell === undefined);
const names = field.bossNames;

/** The two warbands take their places. */
export function openBattle(o: {kind: BattleKind; threat: number; clan: string; region: string; chief: string; site: Site; radius: number; seed: string; takes?: number}): Battle {
  const seed = seedOf(o.seed), rules = battleRules(o.kind), p = data.layouts[o.kind] as unknown as ReturnType<typeof plan>, boss = o.kind === 'duel' ? o.chief : names[seed % names.length];
  const say = (t: string) => t.replaceAll('{bossRef}', `${rules!.bossArticle}${rules!.bossRank.toLowerCase()} ${boss}`);
  const steps: Battle['steps'] = rules ? rules.objectives.map(s => ({id: s.kind as WarStep, count: s.count, label: say(s.label)})) : o.kind === 'duel' ? [{id: 'duel', count: 1, label: `Vaincre ${boss}, lames seules, visage visible`}] : [{id: 'prey', count: 1, label: 'Abattre une grande proie de ce monde'}];
  const b: Battle = {kind: o.kind, threat: Math.max(1, Math.min(3, o.threat)), clan: o.clan, region: o.region, site: o.site, radius: o.radius, hue: (seedOf(o.clan) % 360) / 360, tick: 0, units: 0, steps, step: 0, count: 0, foes: [], allies: [], still: [], queue: [], called: [], beaten: 0, boss,
    marks: [], sled: null, deadline: null, alarm: rules?.alarm ? {k: 0, left: 0, calm: 0, times: 0, on: false} : null, casualties: 0, saved: 0, over: null, why: '', since: 0, far: false, takes: o.takes ?? 0, hauler: null};
  const at = (q: readonly number[]) => battlePoint(b, q), out = b.site.heading;
  const mark = (kind: WarMark['kind']) => (q: number[]): WarMark => ({at: at(q), done: false, k: 0, kind, lost: 0});
  b.marks = [...p.scans.map(mark('scan')), ...(p.work ?? []).map(mark('work')), ...(p.holds ?? []).map(mark('hold'))];
  if (rules?.deadline) b.deadline = rules.deadline.secondsByThreat[b.threat - 1];
  if (p.route) {
    b.sled = {at: at(p.route[0]), heading: out, leg: 0, along: 0, health: rules!.tracker!.convoy!.integrity, state: 'wait'};
    b.hauler = {...fighter('porteur', 'Porteur', 'war-youth', {...roles.light.stats, hp: 999}, b.sled.at, out, 1), mode: 'shadow'};
  }
  const count = A.count[o.kind];
  for (let i = 0; i < count; i++) b.allies.push({...fighter('allie-' + i, 'Guerrier du clan', A.looks[i], {hp: A.hp, speed: A.speed, damage: A.damage, blows: 2, tell: 22, gap: 16, recover: 40, bolt: 0, shots: 0}, at([p.drop[0] + (i - (count - 1) / 2) * 2.6, p.drop[1] + 3.4]), out, i % 2 ? 1 : -1), slot: i});
  if (rules) call(b, rules, 'start');
  if (o.kind === 'duel') b.foes.push({...enlist(b, 'chief', 'chef', 1, at(p.boss), out + Math.PI, false, boss), oath: 'sworn', lawful: false});
  for (const [x, z, turn] of p.still ?? []) b.still.push({...fighter('temoin-' + x + z, 'Témoin', x < 0 ? 'war-rival' : A.looks[Math.abs(Math.round(z)) % 3], roles.light.stats, at([x, z]), Math.atan2(-x, z) + out, 1), mode: 'swear', gesture: turn > 0 ? 'stand' : 'brace'});
  // Two wounded at each boarding point, and the shelters that hide them.
  const wounded = rules?.tracker?.holds?.perPoint ?? 0;
  for (const [n, q] of (p.holds ?? []).entries()) for (let i = 0; i < wounded; i++) b.still.push({...fighter(`blesse-${n}-${i}`, 'Blessé du clan', A.looks[(n + i) % 3], roles.light.stats, at([q[0] - 1.1 + 2.2 * i, q[1] - 2.2]), out + .4 * (i ? 1 : -1), 1), mode: 'down', oath: 'sworn'});
  return b;
}
/** A wave takes its posts at the start, or comes in from behind the place. */
function call(b: Battle, rules: Rules, trigger: string) {
  const p = plan(b), out = b.site.heading;
  for (const w of rules.waves) {
    if (b.called.includes(w.id) || (trigger === 'start' ? w.trigger !== 'start' : w.objective !== trigger)) continue;
    b.called.push(w.id);
    for (let i = 0; i < w.count; i++) {
      if (trigger !== 'start') { b.queue.push({wave: w.id, role: w.role, scale: w.healthScale}); continue; }
      const q = p.posts[b.foes.length % p.posts.length]; b.foes.push(enlist(b, w.role, w.id, w.healthScale, battlePoint(b, q), out + Math.PI + (spatialHash(b.foes.length, 3, 1, 5) - .5) * 1.4, false));
    }
  }
}
export const battleStep = (b: Battle) => b.steps[Math.min(b.step, b.steps.length - 1)];
/** What the road still asks besides the objective itself. */
export function battleOwes(b: Battle) { return b.sled && b.sled.state !== 'done' ? 'convoy' as const : b.marks.some(m => m.kind === 'hold' && !m.done) ? 'hold' as const : null; }
/** Where the hunter should go next. */
export function battleGoal(b: Battle, at: ExoPoint): {at: ExoPoint; name: string} | null {
  const near = <V extends {at: ExoPoint}>(list: V[]) => list.reduce<V | null>((a, q) => !a || rangeTo(at, q.at, b.radius).distance < rangeTo(at, a.at, b.radius).distance ? q : a, null);
  const s = battleStep(b).id, foe = near(upright(b)), of = (k: WarMark['kind']) => b.marks.filter(m => m.kind === k && !m.done), named = (q: {at: ExoPoint} | null | undefined, name: string) => q ? {at: q.at, name} : null;
  if (b.over) return null;
  if (s === 'scan') return named(near(of('scan')), 'À relever');
  if (s === 'recover') return named(near(of('work')), b.kind === 'raid' ? 'Réserve' : 'Balise du relais');
  if (s === 'hunt') return named(foe, 'Adversaire');
  if (s === 'boss' || s === 'duel') return named(upright(b).find(f => f.role === 'boss' || f.role === 'chief'), b.boss);
  if (s === 'prey') return null;
  const owes = battleOwes(b);
  if (owes === 'convoy') return named(b.sled, 'Convoi');
  if (owes === 'hold') return named(of('hold')[0], b.kind === 'canyon' ? 'Balise' : 'Embarquement');
  return {at: battlePoint(b, plan(b).exit), name: b.kind === 'front' ? 'Ralliement' : 'Extraction'};
}
/** Works that stop a body, in the metres of the plan. */
export function battleSolid(b: Pick<Battle, 'kind' | 'site' | 'radius'>, p: ExoPoint, body = .45) {
  const q = battleFlat(b, p); if (Math.hypot(q.x, q.z) > 135) return false;
  return battleWorks(b).some(([form, x, z, turn]) => {
    const [w, d] = data.solid[form as keyof typeof data.solid], dx = q.x - x, dz = q.z - z, u = dx * Math.cos(turn) - dz * Math.sin(turn), v = dx * Math.sin(turn) + dz * Math.cos(turn);
    return w > 0 && Math.abs(u) < w + body && Math.abs(v) < d + body;
  });
}
const finish = (b: Battle, over: BattleOutcome, why: string, cues: WarCue[], at: ExoPoint) => { if (b.over) return; b.over = over; b.why = why; b.since = b.tick; cues.push({type: over === 'victory' ? 'victory' : 'defeat', at}); for (const f of [...upright(b), ...b.allies]) if (f.mode !== 'down') Object.assign(f, {mode: 'shadow', veiled: false, pace: 0, bolts: []}); };
export const breakOff = (b: Battle, cues: WarCue[], at: ExoPoint) => finish(b, 'retreat', b.allies.length ? 'Le parti de guerre se replie en emportant ses morts.' : 'Venu seul, tu te replies seul.', cues, at);

function stroll(f: BannedFoe, goal: ExoPoint, speed: number, stop: number, dt: number, o: Pick<WarInput, 'radius' | 'open'>) {
  const {distance, bearing} = rangeTo(f.at, goal, o.radius); f.pace *= Math.exp(-dt * 8);
  if (distance <= stop) return distance;
  f.heading = wrap(f.heading + wrap(bearing - f.heading) * Math.min(1, dt * 7));
  for (const bend of [0, .7 * f.side, -.7 * f.side, 1.4 * f.side, -1.4 * f.side]) { const p = travel(f.at, bearing + bend, Math.min(speed * dt, distance), o.radius); if (o.open(p)) { f.at = p; f.pace = speed; break; } }
  return distance;
}
/** Advances the battle. Harm to the hunter never takes the last breath: falling is a defeat, their own carry them away. */
export function stepBattle(b: Battle, dt: number, o: WarInput) {
  const harm: {id: string; damage: number}[] = [], cues: WarCue[] = [], rules = battleRules(b.kind), say = (t: string) => t.replaceAll('{region}', b.region).replaceAll('{clan}', b.clan);
  const open = (p: ExoPoint) => o.open(p) && !battleSolid(b, p), near = (p: ExoPoint) => rangeTo(o.at, p, o.radius).distance, me = battleFlat(b, o.at);
  b.units += dt * hz; const ticks = Math.floor(b.units + 1e-9); b.units -= ticks; b.tick += ticks;
  for (const f of b.foes) if (f.fell !== undefined) f.tick += dt * hz;
  b.foes = b.foes.filter(f => f.fell === undefined || b.tick - f.fell < data.corpseS * hz);
  if (b.over) return {harm, cues};
  const far = Math.hypot(me.x, me.z); b.far = b.kind !== 'hunt' && far > data.warnM;
  if (b.kind !== 'hunt' && far > data.leaveM) { breakOff(b, cues, o.at); return {harm, cues}; }

  // Who hears or sees the hunter wakes with their whole wave.
  const quiet = b.kind === 'stealth' || b.kind === 'duel';
  const foes = upright(b); let fighting = false;
  for (const f of foes) {
    if (!f.awake) {
      const d = near(f.at), look = Math.abs(wrap(rangeTo(f.at, o.at, o.radius).bearing - f.heading)), reach = o.veiled ? wake.veiledM : quiet ? wake.stealthM : wake.seenM, sees = d < reach && (look < wake.coneDeg * rad || d < (o.veiled || o.still ? 3.4 : wake.nearM)) && o.clear(f.at, o.at);
      const seen = sees || !o.veiled && b.kind !== 'stealth' && b.allies.some(a => rangeTo(a.at, f.at, o.radius).distance < 17);
      if (b.alarm) {
        if (seen) { b.alarm.k += dt; if (b.alarm.k >= rules!.alarm!.graceSeconds) { for (const q of foes) if (rangeTo(q.at, f.at, o.radius).distance < 34) rouse(q); } } 
      } else if (seen && b.kind !== 'duel') { for (const q of foes) if (q.wave === f.wave) rouse(q); }
      if (!f.awake) {
        // They walk their beat, and turn to look around.
        const t = b.tick / hz + f.side * 3 + f.who.body.length, a = f.who.body.length * 2.4 + Math.floor(t / 9) * 2.1;
        if (b.kind !== 'duel' && t % 9 < 5) stroll(f, travel(f.home, a, 4.5, o.radius), 1.3, .6, dt, {radius: o.radius, open}); else { f.pace = 0; if (b.kind !== 'duel') f.heading = wrap(f.heading + dt * .35 * f.side); else f.heading = rangeTo(f.at, o.at, o.radius).bearing; }
        if (b.kind === 'duel' && d < 9) { f.awake = true; Object.assign(f, {mode: 'swear', since: f.tick, until: f.tick + 70}); cues.push({type: 'sworn', at: f.at, id: f.id}); }
      }
    } else fighting ||= near(f.at) < 60;
  }
  if (b.alarm) {
    const a = b.alarm, r = rules!.alarm!, seen = foes.some(f => f.awake && near(f.at) < (o.veiled ? wake.veiledM + 3 : 46) && o.clear(f.at, o.at)), roused = foes.some(f => f.awake && f.role !== 'boss');
    if (!a.on && !roused) a.k = Math.max(0, a.k - dt * .4);
    if (roused && !a.on) { a.on = true; a.left = Math.max(r.minLockdownSeconds, r.lockdownSeconds * r.repeatScale ** a.times); a.times++; a.calm = 0; cues.push({type: 'alarm', at: o.at}); }
    if (a.on) {
      a.calm = seen ? 0 : a.calm + dt; a.left -= dt;
      if (!roused || a.calm >= r.standDownSeconds) { a.on = false; a.k = 0; for (const f of foes) if (f.role !== 'boss') { f.awake = false; Object.assign(f, {mode: 'shadow', veiled: false, bolts: [], home: f.at}); } cues.push({type: 'calm', at: o.at}); }
      else if (a.left <= 0) { finish(b, 'retreat', say(r.texts.lockdownDetail), cues, o.at); return {harm, cues}; }
    }
  }
  // Reinforcements fill the ranks, never more than a few awake at once.
  if (b.queue.length && b.tick % 20 < ticks && foes.length < data.awake) {
    const q = b.queue.shift()!, e = plan(b).entry, f = enlist(b, q.role, q.wave, q.scale, battlePoint(b, e[(b.queue.length + b.called.length) % e.length]), b.site.heading + Math.PI, false); b.foes.push(f); if (b.kind !== 'stealth') rouse(f); cues.push({type: 'horn', at: f.at});
  }

  // Blows of the hunter: every body in the arc of a blade, the first one along a shot.
  const line = o.weapon === 'plasma' ? foes.flatMap(f => { const l = bannedInLine(f, {...o, clear: o.clear}, o.reachM); return l ? [{f, d: l.distance}] : []; }).sort((p, q) => p.d - q.d)[0]?.f : null;
  let left = o.health; const attacking = new Map<string, number>(); const busy = (id: string) => (attacking.get(id) ?? 0) >= (id === 'moi' ? 2 : 1);
  for (const f of foes) if (f.awake && (f.mode === 'tell' || f.mode === 'strike')) attacking.set((f as {aim?: string}).aim ?? 'moi', (attacking.get((f as {aim?: string}).aim ?? 'moi') ?? 0) + 1);
  const standingAllies = b.allies.filter(a => a.mode !== 'down');
  for (const f of foes) {
    const mine = {at: o.at, heading: o.heading, pitch: o.pitch, radius: o.radius, still: o.still, holding: false, parried: false, stunned: false, unfair: false, reachM: 0, arc: 0, damage: 0, dodging: o.dodging, veiled: o.veiled, open, clear: o.clear} satisfies Omit<BannedInput, 'weapon' | 'wait'>;
    // A foe holds its own ground: weapon of the hunter first, whoever it is facing.
    const struck = o.weapon && (o.weapon === 'blade' || line === f), was = f.hp;
    if (struck || o.parried || o.stunned || o.unfair && b.kind === 'duel') {
      const asleep = !f.awake; if (asleep && struck) { f.mode = 'recover'; }
      const r = stepBanned(f, 0, {...mine, weapon: struck ? o.weapon : undefined, reachM: o.reachM, arc: o.arc, damage: o.damage * (asleep ? 2.2 : 1), parried: o.parried, stunned: o.stunned, unfair: o.unfair && b.kind === 'duel'});
      cues.push(...r.cues.map(c => ({...c, id: f.id}))); if (asleep && f.hp === was && f.mode === 'recover') f.mode = 'shadow';
      // A sentry cut down from behind before turning around gives no alarm.
      if (f.hp < was && asleep) { if (f.hp > 0 || b.kind !== 'stealth') for (const q of b.kind === 'stealth' ? [f] : foes.filter(q => q.wave === f.wave)) rouse(q); }
    }
    if (f.hp <= 0 || f.mode === 'down') { fell(b, f); continue; }
    if (!f.awake) continue;
    if (b.kind === 'duel' && (f.oath === 'stained')) { finish(b, 'defeat', 'Le défi demandait les lames seules, visage visible : le duel est perdu.', cues, o.at); return {harm, cues}; }
    const hidden = o.veiled && near(f.at) > wake.veiledM + 4, prey = b.kind === 'duel' ? null : standingAllies.reduce<WarAlly | null>((a, q) => { const d = rangeTo(f.at, q.at, o.radius).distance; return d < (a ? rangeTo(f.at, a.at, o.radius).distance : hidden ? 60 : near(f.at) * .8) ? q : a; }, null);
    if (hidden && !prey) { stroll(f, f.home, 2.2, 3, dt, {radius: o.radius, open}); f.tick += ticks; continue; }
    const id = prey?.id ?? 'moi', target = prey ? {...mine, at: prey.at, heading: prey.heading, dodging: false, veiled: false} : mine; (f as {aim?: string}).aim = id;
    const r = stepBanned(f, dt, {...target, wait: f.mode !== 'tell' && f.mode !== 'strike' && busy(id)});
    cues.push(...r.cues.map(c => ({...c, id: f.id})));
    for (const h of r.harm) if (prey) wound(b, prey, h.damage * .55, cues); else { const d = Math.min(Math.round(h.damage), Math.floor(left) - 1); if (d > 0) { left -= d; harm.push({id: f.id!, damage: d}); } if (left <= 2) { finish(b, 'defeat', b.kind === 'duel' ? `${b.boss} tient le cercle. Les tiens te relèvent.` : 'Tu es tombé. Les tiens te portent hors du combat.', cues, o.at); return {harm, cues}; } }
  }
  // Bodies of one warband never share a place.
  for (let i = 0; i < foes.length; i++) for (let j = i + 1; j < foes.length; j++) { const p = foes[i], q = foes[j]; if (p.fell !== undefined || q.fell !== undefined) continue; const {distance: d, bearing} = rangeTo(p.at, q.at, o.radius); if (d < 1.5) { const s = travel(q.at, d > .05 ? bearing : j, (1.5 - d) * .5, o.radius); if (open(s)) q.at = s; } }

  // The clan's own fight whoever is nearest, and close ranks behind the hunter otherwise.
  for (const a of b.allies) {
    if (a.mode === 'down') { if (b.tick - a.since > 34 * hz) { a.hp = a.full * .6; Object.assign(a, {mode: 'shadow', since: a.tick, until: 1e9}); } continue; }
    const foe = upright(b).filter(f => f.awake && !f.veiled).reduce<WarFoe | null>((m, f) => { const d = rangeTo(a.at, f.at, o.radius).distance; return d < A.reachM && near(f.at) < A.reachM + 14 && (!m || d < rangeTo(a.at, m.at, o.radius).distance) ? f : m; }, null);
    if (!foe) {
      if (a.mode !== 'shadow') Object.assign(a, {mode: 'shadow', bolts: []});
      const n = b.allies.length, slot = travel(o.at, o.heading + Math.PI + (a.slot - (n - 1) / 2) * .8, A.farM, o.radius); a.veiled = o.veiled; a.hp = Math.min(a.full, a.hp + dt * 4);
      stroll(a, slot, near(a.at) > 14 ? 9 : near(a.at) > 8 ? 6.4 : 4, 1.4, dt, {radius: o.radius, open}); a.tick += ticks; continue;
    }
    if (a.mode === 'shadow') { Object.assign(a, {mode: 'close', since: a.tick, until: a.tick + 6 * hz}); a.veiled = false; }
    const r = stepBanned(a, dt, {at: foe.at, heading: foe.heading, pitch: 0, radius: o.radius, dodging: false, veiled: false, still: false, holding: false, parried: false, stunned: false, unfair: false, reachM: 0, arc: 0, damage: 0, open, clear: o.clear, wait: false});
    cues.push(...r.cues.map(c => ({...c, id: a.id})));
    for (const h of r.harm) { const floor = foe.role === 'boss' ? foe.full * A.bossFloor : 0; foe.hp = Math.max(Math.min(foe.hp, floor), foe.hp - h.damage * A.share); cues.push({type: 'wound', at: foe.at, id: foe.id}); if (foe.hp <= 0) fell(b, foe); }
  }

  marks(b, dt, o, cues, near, fighting, rules);
  if (b.over) return {harm, cues};
  if (b.sled) haul(b, dt, o, cues, rules!, say); if (b.over) return {harm, cues};
  if (b.deadline !== null) { b.deadline -= dt; if (b.deadline <= 0) { finish(b, 'defeat', say(rules!.deadline!.texts.expiredDetail), cues, o.at); return {harm, cues}; } }

  // What is done opens what follows.
  const s = battleStep(b), done = (k: WarMark['kind']) => b.marks.filter(m => m.kind === k && m.done).length;
  b.count = s.id === 'scan' ? done('scan') : s.id === 'recover' ? done('work') : s.id === 'hunt' ? Math.min(s.count, b.beaten) : s.id === 'prey' ? Math.min(1, Math.max(0, o.takes - b.takes)) :
    s.id === 'boss' || s.id === 'duel' ? Number(b.called.includes('boss') || s.id === 'duel' ? !upright(b).some(f => f.role === 'boss' || f.role === 'chief') : 0) : Number(!battleOwes(b) && near(battlePoint(b, plan(b).exit)) < data.exitM);
  if (s.id === 'boss' && !b.called.includes('boss')) {
    b.called.push('boss'); const q = battlePoint(b, plan(b).boss), f = enlist(b, 'boss', 'chef', rules!.bossHealthScale, q, b.site.heading + Math.PI, false, b.boss); b.foes.push(f); if (b.kind !== 'stealth') rouse(f); cues.push({type: 'horn', at: q});
  }
  if (b.count >= s.count) {
    if (b.step === b.steps.length - 1) finish(b, 'victory', rules ? say(rules.success) : b.kind === 'duel' ? `${b.boss} reconnaît ta victoire. Son clan baisse ses lances.` : `La grande proie de ${b.region} est tombée. Le clan rival quitte ce territoire.`, cues, o.at);
    else { b.step++; b.count = 0; if (rules) call(b, rules, s.id); cues.push({type: 'read', at: o.at}); }
  }
  return {harm, cues};
}
function fell(b: Battle, f: WarFoe) { if (f.fell !== undefined) return; f.fell = b.tick; f.hp = 0; f.bolts = []; f.veiled = false; if (f.role === 'chief') f.mode = 'down'; else { f.mode = 'dead'; f.oath = 'none'; f.lawful = false; } f.since = f.tick; if (f.role !== 'boss' && f.role !== 'chief') b.beaten++; }
function wound(b: Battle, a: WarAlly, d: number, cues: WarCue[]) { a.hp -= d; cues.push({type: 'wound', at: a.at, id: a.id}); if (a.hp <= 0) { a.hp = 0; Object.assign(a, {mode: 'down', since: b.tick, bolts: [], oath: 'sworn'}); cues.push({type: 'down', at: a.at, id: a.id}); } }

function marks(b: Battle, dt: number, o: WarInput, cues: WarCue[], near: (p: ExoPoint) => number, fighting: boolean, rules?: Rules) {
  const step = battleStep(b).id, holds = rules?.tracker?.holds, foes = upright(b).filter(f => f.awake);
  for (const m of b.marks) {
    if (m.done) continue;
    const {distance: d, bearing} = rangeTo(o.at, m.at, o.radius);
    if (m.kind === 'scan') {
      const read = d < scan.touchM || d < scan.rangeM && Math.abs(wrap(bearing - o.heading)) < scan.coneDeg * rad && o.clear(o.at, m.at);
      m.k = Math.max(0, Math.min(1, m.k + (read ? dt / scan.seconds : -dt * .5))); if (m.k >= 1) { m.done = true; cues.push({type: 'read', at: m.at}); }
    } else if (m.kind === 'work') {
      if (step !== 'recover') continue;
      const hands = d < work.handM && o.holding, blow = b.kind === 'raid' && !!o.weapon && d < o.reachM + 1.6 && Math.abs(wrap(bearing - o.heading)) < (o.weapon === 'blade' ? o.arc : 6 * rad + Math.atan2(1.4, d));
      if (blow) m.k += o.weapon === 'plasma' ? .55 : .2;
      m.k = Math.max(0, m.k + (hands ? dt / work.seconds : blow || b.kind === 'raid' ? 0 : -dt * .6)); if (m.k >= 1) { m.k = 1; m.done = true; cues.push({type: b.kind === 'raid' ? 'burst' : 'sabotage', at: m.at}); }
    } else if (holds) {
      // One place after the other, and none before the convoy is through.
      if (b.sled && b.sled.state !== 'done' || b.marks.some(q => q.kind === 'hold' && !q.done && b.marks.indexOf(q) < b.marks.indexOf(m)) || step === 'scan') continue;
      const inside = d < data.holds.radiusM, pressed = foes.some(f => rangeTo(f.at, m.at, o.radius).distance < 13);
      if (inside) m.k = Math.min(1, m.k + dt / holds.holdSeconds);
      if (inside && pressed && holds.maxCasualties) { m.lost += dt; if (m.lost >= holds.casualtyEverySeconds) { m.lost = 0; b.casualties++; cues.push({type: 'casualty', at: m.at}); if (b.casualties >= holds.maxCasualties) { finish(b, 'defeat', rules!.tracker!.texts.lostDebrief.replaceAll('{region}', b.region).replaceAll('{clan}', b.clan), cues, m.at); return; } } }
      if (m.k >= 1) { m.done = true; b.saved += holds.perPoint; const n = b.marks.filter(q => q.kind === 'hold').indexOf(m); b.still = b.still.filter(s => !s.id!.startsWith(`blesse-${n}-`)); cues.push({type: 'saved', at: m.at}); }
    }
  }
}
/** The sled follows the road that the hunter opened. It stops under fire, and burns when the fight stays around it. */
function haul(b: Battle, dt: number, o: WarInput, cues: WarCue[], rules: Rules, say: (t: string) => string) {
  const s = b.sled!, r = rules.tracker!.convoy!, route = plan(b).route!; if (s.state === 'done') return;
  const fire = upright(b).filter(f => f.awake && rangeTo(f.at, s.at, o.radius).distance < C.dangerM).length, me = battleFlat(b, o.at), from = route[s.leg], to = route[s.leg + 1], long = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const here = [from[0] + (to[0] - from[0]) * s.along / long, from[1] + (to[1] - from[1]) * s.along / long];
  // The road is open as far as the hunter has gone, once no one bars it.
  const barred = upright(b).some(f => { const q = battleFlat(b, f.at); return f.awake && Math.abs(q.z - here[1]) < 42; }), ahead = me.z < here[1] - C.aheadM && Math.hypot(me.x - here[0], me.z - here[1]) < 90;
  s.state = fire ? 'halt' : !barred && ahead ? 'roll' : 'wait';
  if (fire) { s.health = Math.max(0, s.health - r.damagePerSecond * dt * Math.min(2, fire)); if (!s.health) { finish(b, 'defeat', say(rules.tracker!.texts.lostDebrief), cues, s.at); return; } }
  if (s.state === 'roll') { s.along += C.mps * dt; if (s.along >= long) { s.along -= long; s.leg++; cues.push({type: 'saved', at: s.at}); if (s.leg >= route.length - 1) { s.state = 'done'; s.leg = route.length - 2; s.along = Math.hypot(route.at(-1)![0] - route.at(-2)![0], route.at(-1)![1] - route.at(-2)![1]); } } }
  const f = route[s.leg], t = route[s.leg + 1], l = Math.hypot(t[0] - f[0], t[1] - f[1]), k = s.along / l, x = f[0] + (t[0] - f[0]) * k, z = f[1] + (t[1] - f[1]) * k, a = Math.atan2(t[0] - f[0], f[1] - t[1]) + b.site.heading;
  s.at = battlePoint(b, [x, z]); s.heading = wrap(s.heading + wrap(a - s.heading) * Math.min(1, dt * 1.4));
  if (b.hauler) { b.hauler.at = travel(s.at, s.heading, 3.5, b.radius); b.hauler.heading = s.heading; b.hauler.pace = s.state === 'roll' ? C.mps : 0; }
}
