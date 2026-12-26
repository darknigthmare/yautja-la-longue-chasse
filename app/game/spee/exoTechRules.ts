import {deploy,isFieldAction,scrambled,tendField} from './exoField';
import hunting from './data/exoHuntTuning.json';
import {gadgetThrow, sweepField} from './exoGadgets';
import {anchorOf, plantedNear, plantedReady, techLeft, techOf, techTuning as tuning, type Planted, type TechKind} from './exoTech';
import {rangeTo, travel, type ExoPoint} from './exoTerrain';
import {runRelic, tendPlanted, tendRelics} from './exoRelicRules';
import type {ExoEncounter, Frame, Hands, Target} from './exoHunt';

const {clock, aim, mask, hunter} = hunting, rad = Math.PI / 180;
const spot = ({lat, lon}: ExoPoint) => ({lat, lon});
const living = (f: Frame) => f.targets.filter(t => t.a.energy > 0);
const reachOf = (f: Frame, p: ExoPoint, t: Target) => rangeTo(p, t.a, f.terrain.radius).distance;

function pay(f: Frame, kind: TechKind) {
  const {charge} = techOf(kind), s = f.hunt.save;
  if (s.charge < charge) return false;
  if (charge) { s.charge -= charge; f.hunt.rechargeAt = s.tick + mask.rechargeDelay; }
  return true;
}

/** One device of the wrist computer. A second gesture takes back, recalls, folds or cancels it. */
export function runTech(f: Frame, kind: TechKind, h: Hands) {
  const {hunt, e, terrain, input} = f, t = hunt.tech, now = hunt.save.tick, {radius} = terrain;
  const no = (reason: Parameters<Hands['refuse']>[1]) => h.refuse(f, reason);
  if (t.lost) return no('bracelet');
  if (now < t.nextUse) return no('busy');
  const said = (state: 'used' | 'taken' | 'off') => { t.nextUse = now + tuning.useTicks; if (state === 'used') t.shown = {kind, tick: now}; h.emit(f, {type: 'tech', kind, state}); };

  if(isFieldAction(kind))return deploy(f,kind,h,said,no,pay);
  if (kind === 'map') { t.map = !t.map; return said(t.map ? 'used' : 'off'); }
  if (kind === 'shield') {
    if (t.shield !== null) { t.shield = null; return said('off'); }
    t.shield = now; said('used');
    // The fan opens on whoever stands too close.
    const {slash} = tuning.shield;
    if (h.aimAt(f, slash)) h.strike(f, 'blade', slash, 'blade', 'bouclier');
    return;
  }
  if (kind === 'drone') {
    if (t.falcon) { t.falcon.until = Math.min(t.falcon.until, now + tuning.drone.riseTicks); return said('off'); }
    if (now < t.falconAt) return no('falcon');
    if (!pay(f, kind)) return no('charge');
    const over = travel(e, e.heading, tuning.drone.aheadM, radius);
    t.falcon = {...spot(over), from: now, until: now + tuning.drone.lifeTicks, marks: {}};
    return said('used');
  }
  if (kind === 'hook') return cable(f, h, said, no);
  if (kind === 'solvent') return pour(f, h, said, no);

  const own = kind === 'shrine' ? undefined : plantedNear(t, e, radius, kind);
  if (own) {
    t.out = t.out.filter(p => p !== own); if (kind !== 'sift' && kind !== 'destruct') t.used[kind] = Math.max(0, (t.used[kind] ?? 1) - 1);
    return said('taken');
  }
  if (kind !== 'mine' && kind !== 'laser' && kind !== 'shock' && kind !== 'sift' && kind !== 'destruct') return runRelic(f, kind, h, said, no, pay);
  if (kind === 'sift' || kind === 'destruct') {
    if (t.out.some(p => p.kind === kind)) return no('tech');
    if (kind === 'sift' && hunt.save.charge >= mask.charge) return no('full');
    if (kind === 'destruct') {
      const {reachM, shipM} = tuning.destruct;
      if (input.crowd) return no('crowd');
      if (rangeTo(e, e.ship!, radius).distance < shipM) return no('ship');
      if (living(f).some(o => o.protection === 'young' && reachOf(f, e, o) < reachM)) return no('young');
    }
    // Set down in front of the knees, where it can be watched and taken back.
    t.out.push({...spot(travel(e, e.heading, tuning.setM, radius)), kind, from: now, next: {}});
    return said('used');
  }
  if (!techLeft(t, kind)) return no('tech');
  if (!pay(f, kind)) return no('charge');
  const {throwM} = tuning[kind], prey = kind === 'shock' ? h.aimAt(f, {range: throwM, halfArcDeg: 6}) : undefined;
  t.used[kind] = (t.used[kind] ?? 0) + 1;
  t.out.push({...prey ? spot(prey.target.a) : h.toss(f, gadgetThrow(throwM, e.pitch, aim.eyeM)), kind, from: now, next: {}});
  said('used');
}

type Said = (state: 'used' | 'taken' | 'off') => void;
type No = (reason: Parameters<Hands['refuse']>[1]) => void;
/** Hooks a worthy body and hauls it in, else the rock that the gaze meets and hauls the hunter to it. */
function cable(f: Frame, h: Hands, said: Said, no: No) {
  const {hunt, e, terrain} = f, t = hunt.tech, now = hunt.save.tick, {preyM, halfArcDeg, damage, noise, dragTicks, flyMps, mps} = tuning.hook;
  if (t.line) return no('busy');
  const hit = h.aimAt(f, {range: preyM, halfArcDeg}), prey = hit && hit.target.protection === 'worthy' && hit.distance > 3 ? hit : undefined;
  const rock = prey ? null : f.input.perched || f.input.saddle ? null : anchorOf(terrain, {...e, floor: e.floor + (f.input.high ?? 0)}, aim.eyeM);
  if (!prey && !rock) return no('anchor');
  if (!pay(f, 'hook')) return no('charge');
  if (prey) {
    h.wounded(f, 'blade', {range: preyM, halfArcDeg, damage, noise, drag: dragTicks}, 'blade', [], 'grappin', prey);
    t.line = {to: spot(prey.target.a), rise: 1, prey: prey.target.id, from: now, until: now + dragTicks};
    return said('used');
  }
  const {to, rise, distance} = rock!;
  t.line = {to, rise, prey: null, from: now, until: now + Math.round((distance / flyMps + distance / mps) * clock.hz) + 12};
  said('used');
  h.emit(f, {type: 'hauled', to, height: rock!.height});
}

/** On a live body it burns. On the ground it takes the bodies, the blood and the scent away. */
function pour(f: Frame, h: Hands, said: Said, no: No) {
  const {hunt, e, terrain, world} = f, t = hunt.tech, s = hunt.save, {reachM, halfArcDeg, damage, noise, wipeM, bodyM, cleanTicks} = tuning.solvent;
  if (!techLeft(t, 'solvent')) return no('tech');
  const prey = h.aimAt(f, {range: reachM, halfArcDeg});
  if (prey) {
    t.used.solvent = (t.used.solvent ?? 0) + 1; said('used');
    h.wounded(f, 'blade', {range: reachM, halfArcDeg, damage, noise, bleed: [4, 160]}, 'blade', [], 'dissolvant', prey);
    return h.emit(f, {type: 'melt', at: spot(prey.target.a)});
  }
  const here = s.takes.filter(k => k.system === world.system && k.body === world.body && rangeTo(e, k, terrain.radius).distance <= bodyM);
  // A skull that was fairly won is taken first: the liquid leaves nothing.
  if (here.some(k => k.value > 0 && k.takenJd === null)) return no('spoils');
  t.used.solvent = (t.used.solvent ?? 0) + 1; said('used');
  for (const at of here.length ? here.map(spot) : [spot(e)]) { t.melted.push({...at, tick: s.tick}); h.emit(f, {type: 'melt', at}); }
  if (t.melted.length > 12) t.melted.splice(0, t.melted.length - 12);
  hunt.tracks = hunt.tracks.filter(k => rangeTo(e, k, terrain.radius).distance > wipeM);
  t.cleanUntil = s.tick + cleanTicks;
  // Whoever only followed a trail has lost it. A beast that sees the hunter keeps them.
  for (const [id, a] of Object.entries(hunt.actors)) {
    const o = f.targets.find(k => k.id === id);
    if (!o || a.mode !== 'circle' || h.detect(f, o)) continue;
    if (a.hp === o.full) delete hunt.actors[id]; else a.mode = 'lost';
  }
}

/** Before the animals move: what waits on the ground, the falcon and the line. */
export function tendTech(f: Frame, h: Hands) {
  const {hunt, e, terrain, log, world} = f, t = hunt.tech, now = hunt.save.tick, {radius} = terrain;
  if (t.line && now >= t.line.until) t.line = null;
  tendRelics(f, h);
  tendField(f,h);
  if (t.falcon) {
    const {everyTicks, reachM, markTicks, restTicks, riseTicks} = tuning.drone;
    if (now >= t.falcon.until) { t.falcon = null; t.falconAt = now + restTicks; h.emit(f, {type: 'tech', kind: 'drone', state: 'taken'}); }
    else if (now >= t.falcon.from + riseTicks && (now - t.falcon.from) % everyTicks === 0) {
      if(!scrambled(t,t.falcon,radius))for (const {id, hunter: preys} of sweepField(log, world, t.falcon, radius, now, {reachM, markTicks, still: true})) h.emit(f, {type: 'sensed', id, hunter: preys, by: 'drone'});
      for (const id of Object.keys(t.falcon.marks)) if (t.falcon.marks[id] <= now) delete t.falcon.marks[id];
    }
  }
  for (const p of [...t.out]) {
    const gone = () => { t.out = t.out.filter(o => o !== p); };
    if (p.kind !== 'sift' && p.kind !== 'destruct' && p.kind !== 'beacon' && now === p.from + tuning[p.kind].armTicks) h.emit(f, {type: 'tech', kind: p.kind, state: 'ready'});
    if (p.kind === 'noose' || p.kind === 'beacon' || p.kind === 'shrine') { if (tendPlanted(f, h, p)) gone(); continue; }
    if (!plantedReady(p, now)) continue;
    if (p.kind === 'mine') {
      const {treadM, reachM, damage, staggerTicks, selfM, selfHarm} = tuning.mine;
      if (!living(f).some(o => o.protection === 'worthy' && reachOf(f, p, o) <= treadM)) continue;
      gone(); h.emit(f, {type: 'burst', kind: 'mine', at: spot(p)}); f.noise = Math.max(f.noise, tuning.mine.noise);
      for (const o of living(f)) if (o.protection !== 'young' && reachOf(f, p, o) <= reachM) cut(f, h, o, damage, 'mine', staggerTicks);
      if (rangeTo(e, p, radius).distance < selfM) f.harm = [...f.harm ?? [], {id: 'mine', damage: selfHarm}];
    } else if (p.kind === 'laser') {
      const {reachM, damage, everyTicks, lifeTicks} = tuning.laser;
      if (now >= p.from + lifeTicks) { gone(); h.emit(f, {type: 'tech', kind: 'laser', state: 'off'}); continue; }
      for (const o of living(f)) {
        if (o.protection !== 'worthy' || reachOf(f, p, o) > reachM || now < (p.next[o.id] ?? 0)) continue;
        p.next[o.id] = now + everyTicks; cut(f, h, o, damage, 'laser');
      }
    } else if (p.kind === 'shock') { gone(); stun(f, h, p); }
    else if (p.kind === 'sift') sift(f, h, p, gone);
    else if (now >= p.from + tuning.destruct.countTicks) { gone(); blow(f, h, p); }
    else if ((now - p.from) % clock.hz === 0) h.emit(f, {type: 'count', left: Math.round((p.from + tuning.destruct.countTicks - now) / clock.hz)});
  }
  // Left far behind, others wait in the rack of the shuttle.
  if (now % 40 === 0 && t.out.length) t.out = t.out.filter(p => {
    if (p.kind === 'destruct' || p.kind === 'beacon' || rangeTo(e, p, radius).distance <= tuning.leaveM) return true;
    if (p.kind !== 'sift' && p.kind !== 'shrine') t.used[p.kind] = Math.max(0, (t.used[p.kind] ?? 1) - 1);
    return false;
  });
}
/** A machine killed it: neither stalked nor faced. */
const cut = (f: Frame, h: Hands, target: Target, damage: number, by: string, staggerTicks?: number) =>
  h.wounded(f, 'plasma', {range: 0, halfArcDeg: 0, damage, noise: 0, staggerTicks}, 'plasma', [], by, {target, distance: rangeTo(f.e, target.a, f.terrain.radius).distance, apart: true, cold: true});

/** Light and sound beyond hearing. Nothing bleeds; legs, engines and veils fail. */
function stun(f: Frame, h: Hands, p: Planted) {
  const {hunt} = f, now = hunt.save.tick, {reachM, holdTicks, veilTicks} = tuning.shock;
  h.emit(f, {type: 'burst', kind: 'shock', at: spot(p)});
  for (const o of living(f)) {
    if (o.protection !== 'worthy' || reachOf(f, p, o) > reachM) continue;
    const actor: ExoEncounter = h.engage(f, o), until = now + holdTicks[o.card.niche === 'alpha' ? 'alpha' : 'stalker'];
    actor.until = actor.mode === 'held' ? Math.max(actor.until, until) : until; actor.mode = 'held'; actor.dragged = undefined;
    o.h.animals[o.index] = o.a;
    h.emit(f, {type: 'netted', id: o.id, by: 'shock'});
  }
  if (rangeTo(f.e, p, f.terrain.radius).distance <= reachM) { h.reveal(f); hunt.revealedUntil = Math.max(hunt.revealedUntil, now + veilTicks); }
}

/** It drinks from the ground and gives to the mask, as long as the hunter stays beside it. */
function sift(f: Frame, h: Hands, p: Planted, gone: () => void) {
  const {hunt, e, terrain} = f, s = hunt.save, {nearM, perSecond, noise} = tuning.sift;
  if (s.charge >= mask.charge || rangeTo(e, p, terrain.radius).distance > nearM) { gone(); return h.emit(f, {type: 'tech', kind: 'sift', state: 'taken'}); }
  h.reveal(f); f.noise = Math.max(f.noise, noise);
  s.charge = Math.min(mask.charge, s.charge + perSecond / clock.hz);
}

/** Nothing is left: no trophy, no honour, no trace. The young are never under it, or it would not have been armed. */
function blow(f: Frame, h: Hands, p: Planted) {
  const {hunt, e, terrain} = f, s = hunt.save, {reachM} = tuning.destruct;
  hunt.tech.lost = true; hunt.tech.shield = null; hunt.tech.map = false; hunt.tech.falcon = null;
  h.emit(f, {type: 'burst', kind: 'destruct', at: spot(p)});
  for (const o of living(f)) {
    if (o.protection === 'young' || reachOf(f, p, o) > reachM) continue;
    if (o.edge) {
      // An old enemy crawls out of it, and remembers.
      const actor = h.engage(f, o); actor.hp = Math.max(1, Math.round(o.full * .1)); actor.mode = 'flee'; actor.fled = true; actor.until = s.tick + hunting.wound.retreatTicks;
      h.emit(f, {type: 'flee', id: o.id}); continue;
    }
    delete hunt.actors[o.id]; o.a.energy = 0; o.h.animals[o.index] = o.a; o.h.kills = Math.min(hunting.limits.habitatCounter, o.h.kills + 1);
  }
  if (rangeTo(e, p, terrain.radius).distance <= reachM) { f.hurt = true; h.emit(f, {type: 'hurt', id: 'destruct', damage: s.health, health: 0}); s.health = 0; }
}

/** The fan of blades is open and turned towards the blow. Undefined bearing: a blow with no body behind it. */
export function behindShield(f: Frame, bearing?: number) {
  const {shield} = f.hunt.tech, {openTicks, halfArcDeg} = tuning.shield;
  return shield !== null && f.hunt.save.tick >= shield + openTicks && (bearing === undefined || Math.abs(Math.atan2(Math.sin(bearing - f.e.heading), Math.cos(bearing - f.e.heading))) <= halfArcDeg * rad);
}
/** The breath pays for each blow. Out of breath, the arm gives way and the fan closes. Returns what still gets through. */
export function shieldTakes(f: Frame, h: Hands, id: string, raw: number) {
  const {hunt} = f, s = hunt.save, {cost, leak, heavyFrom} = tuning.shield, dear = cost * (raw >= heavyFrom ? 1.8 : 1), held = s.stamina >= dear;
  s.stamina = Math.max(0, s.stamina - dear); hunt.restUntil = s.tick + hunter.restTicks;
  h.emit(f, {type: 'blocked', id, held});
  if (!held) hunt.tech.shield = null;
  return raw * (held ? raw >= heavyFrom ? leak : 0 : .5);
}
