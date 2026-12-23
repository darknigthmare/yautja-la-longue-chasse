import hunting from './data/exoHuntTuning.json';
import {gadgetThrow} from './exoGadgets';
import {plantedReady, techLeft, techTuning as tuning, type Planted, type RelicKind} from './exoTech';
import {rangeTo, travel, type ExoPoint} from './exoTerrain';
import {sameExoWorld} from './exoBestiary';
import type {ExoEncounter, Frame, Hands, Target} from './exoHunt';

/** The second page of the wrist computer: what the hunter throws, plants, breaks or calls by hand. */
const {clock, aim, mask, hunter} = hunting;
const spot = ({lat, lon}: ExoPoint) => ({lat, lon});
type Said = (state: 'used' | 'taken' | 'off') => void;
type Pay = (f: Frame, kind: RelicKind) => boolean;
type Refuse = (reason: Parameters<Hands['refuse']>[1]) => void;

/** A worthy body stops where it stands. The strongest tears itself free sooner. */
function hold(f: Frame, h: Hands, o: Target, ticks: {alpha: number; stalker: number}, by: string) {
  const actor: ExoEncounter = h.engage(f, o), until = f.hunt.save.tick + ticks[o.card.niche === 'alpha' ? 'alpha' : 'stalker'];
  actor.until = actor.mode === 'held' ? Math.max(actor.until, until) : until; actor.mode = 'held'; actor.dragged = undefined;
  o.h.animals[o.index] = o.a;
  h.emit(f, {type: 'netted', id: o.id, by});
  return actor.until;
}
/** The machine kills, not the hand: neither stalked nor faced. */
const cut = (f: Frame, h: Hands, target: Target, damage: number, by: string) =>
  h.wounded(f, 'plasma', {range: 0, halfArcDeg: 0, damage, noise: 0}, 'plasma', [], by, {target, distance: rangeTo(f.e, target.a, f.terrain.radius).distance, apart: true, cold: true});
/** The untouched body at the feet of the hunter. */
const bodyNear = (f: Frame) => f.hunt.save.takes.find(k => sameExoWorld(k, f.world) && k.takenJd === null && rangeTo(f.e, k, f.terrain.radius).distance <= tuning.sampler.reachM);

export function runRelic(f: Frame, kind: RelicKind, h: Hands, said: Said, no: Refuse, pay: Pay) {
  const {hunt, e, terrain} = f, t = hunt.tech, s = hunt.save, now = s.tick, {radius} = terrain;
  const spend = () => { t.used[kind] = (t.used[kind] ?? 0) + 1; };
  if (kind === 'flayer') { t.flay = !t.flay; return said(t.flay ? 'used' : 'off'); }
  if (kind === 'shrine' && t.out.some(p => p.kind === 'shrine')) { t.out = t.out.filter(p => p.kind !== 'shrine'); return said('off'); }
  if (kind === 'pearl' && now < t.veilUntil) { t.veilUntil = 0; return said('off'); }
  if (techLeft(t, kind) === 0) return no('tech');

  if (kind === 'snare') {
    const {throwM, halfArcDeg, holdTicks, everyTicks} = tuning.snare, hit = h.aimAt(f, {range: throwM, halfArcDeg});
    if (!hit || hit.target.protection !== 'worthy') return no('target');
    if (!pay(f, kind)) return no('charge');
    spend(); h.reveal(f);
    t.bound = {id: hit.target.id, from: now, until: hold(f, h, hit.target, holdTicks, 'snare'), next: now + everyTicks};
    return said('used');
  }
  if (kind === 'shard') {
    const {heal, cost, noise} = tuning.shard;
    if (s.health >= hunter.health) return no('healthy');
    if (s.stamina < cost) return no('stamina');
    spend(); s.stamina -= cost; hunt.restUntil = now + hunter.restTicks;
    s.health = Math.min(hunter.health, s.health + heal); f.noise = Math.max(f.noise, noise); h.reveal(f);
    return said('used');
  }
  if (kind === 'sampler') {
    const {reachM, lastTicks} = tuning.sampler, body = bodyNear(f);
    // On a live beast only once it cannot turn round.
    const caught = body ? undefined : h.aimAt(f, {range: reachM, halfArcDeg: 45});
    const niche = body?.niche ?? (caught && hunt.actors[caught.target.id]?.mode === 'held' ? caught.target.card.niche : undefined);
    if (!niche) return no('sample');
    t.trail = {niche, until: now + lastTicks, marks: {}};
    return said('used');
  }
  if (kind === 'mimic') {
    const known = s.catalogue.find(k => sameExoWorld(k, f.world))?.sightings.length;
    if (!known) return no('voice');
    if (hunt.decoy || now < t.voiceAt) return no('busy');
    if (!pay(f, kind)) return no('charge');
    const {throwM, lifeTicks, restTicks} = tuning.mimic;
    hunt.decoy = {...h.toss(f, gadgetThrow(throwM, e.pitch, aim.eyeM)), from: now, until: now + lifeTicks, drawn: {}, voice: true};
    t.voiceAt = now + restTicks;
    return said('used');
  }
  if (kind === 'keel') {
    if (t.dart && now < t.dart.until) return no('busy');
    if (!pay(f, kind)) return no('charge');
    const {range, halfArcDeg, damage, noise, throughM, bleed, flyMps} = tuning.keel, hit = h.aimAt(f, {range, halfArcDeg});
    const far = Math.min(range, (hit?.distance ?? range) + throughM), end = travel(e, e.heading, far, radius);
    t.dart = {to: spot(end), rise: Math.max(.2, aim.eyeM + Math.tan(e.pitch) * far), prey: hit?.target.id ?? null, from: now, until: now + Math.max(4, Math.round(far / flyMps * clock.hz))};
    said('used');
    if (!hit) return h.emit(f, {type: 'miss', weapon: 'plasma', by: 'keel'});
    h.wounded(f, 'blade', {range, halfArcDeg, damage, noise, bleed: bleed as [number, number]}, 'blade', [], 'keel', hit);
    // So thin that it goes through and finds whoever stands behind.
    const {bearing} = rangeTo(e, hit.target.a, radius);
    for (const o of f.targets) {
      if (o === hit.target || o.protection !== 'worthy' || !(o.a.energy > 0)) continue;
      const to = rangeTo(e, o.a, radius), off = Math.abs(Math.atan2(Math.sin(to.bearing - bearing), Math.cos(to.bearing - bearing)));
      if (to.distance > hit.distance && to.distance <= far && off * to.distance < 1.2) { h.wounded(f, 'blade', {range, halfArcDeg, damage: damage * .6, noise}, 'blade', [], 'keel', {target: o, distance: to.distance}); break; }
    }
    return;
  }
  if (kind === 'pearl') {
    if (!pay(f, kind)) return no('charge');
    spend(); t.veilUntil = now + tuning.pearl.lastTicks; hunt.revealedUntil = Math.min(hunt.revealedUntil, now);
    return said('used');
  }
  // Noose, beacon and shrine stand in the field.
  if (!pay(f, kind)) return no('charge');
  if (kind !== 'shrine') spend();
  t.out.push({...spot(travel(e, e.heading, kind === 'shrine' ? tuning.shrine.aheadM : tuning.setM, radius)), kind, from: now, next: {}});
  said('used');
}

/** What the second page still does while the hunt goes on. Planted things first, then bonds and trails. */
export function tendRelics(f: Frame, h: Hands) {
  const {hunt, e, terrain} = f, t = hunt.tech, now = hunt.save.tick;
  if (t.bound) {
    const b = t.bound, o = f.targets.find(k => k.id === b.id), held = hunt.actors[b.id]?.mode === 'held';
    if (!o || !(o.a.energy > 0) || !held || now >= b.until) t.bound = null;
    else if (now >= b.next) { b.next = now + tuning.snare.everyTicks; cut(f, h, o, tuning.snare.damage, 'snare'); }
  }
  if (t.hung && (now >= t.hung.until || hunt.actors[t.hung.id]?.mode !== 'held')) t.hung = null;
  if (t.trail) {
    const {everyTicks, markTicks, senseM} = tuning.sampler;
    if (now >= t.trail.until) { t.trail = null; h.emit(f, {type: 'tech', kind: 'sampler', state: 'off'}); }
    else if (now % everyTicks === 0) {
      for (const o of f.targets) if (o.a.energy > 0 && o.card.niche === t.trail.niche && rangeTo(e, o.a, terrain.radius).distance <= senseM) t.trail.marks[o.id] = now + markTicks;
      for (const id of Object.keys(t.trail.marks)) if (t.trail.marks[id] <= now) delete t.trail.marks[id];
    }
  }
  if (t.dart && now >= t.dart.until + 6) t.dart = null;
  // A blow betrays the wearer of the sphere like any other.
  if (t.veilUntil && (now < hunt.revealedUntil || now >= t.veilUntil)) { t.veilUntil = 0; h.emit(f, {type: 'tech', kind: 'pearl', state: 'off'}); }
}

/** One planted relic. Returns true when it is spent. */
export function tendPlanted(f: Frame, h: Hands, p: Planted): boolean {
  const {hunt, e, terrain} = f, t = hunt.tech, s = hunt.save, now = s.tick;
  if (p.kind === 'noose') {
    if (!plantedReady(p, now)) return false;
    const o = f.targets.find(k => k.a.energy > 0 && k.protection === 'worthy' && rangeTo(p, k.a, terrain.radius).distance <= tuning.noose.treadM);
    if (!o) return false;
    t.hung = {id: o.id, at: spot(p), from: now, until: hold(f, h, o, tuning.noose.holdTicks, 'noose')};
    return true;
  }
  if (p.kind === 'shrine') {
    const {lifeTicks, nearM, chargePerSecond, breathPerSecond, reachM, everyTicks, damage} = tuning.shrine;
    if (now >= p.from + lifeTicks) { h.emit(f, {type: 'tech', kind: 'shrine', state: 'off'}); return true; }
    if (rangeTo(e, p, terrain.radius).distance <= nearM) {
      s.charge = Math.min(mask.charge, s.charge + chargePerSecond / clock.hz);
      s.stamina = Math.min(hunter.stamina, s.stamina + breathPerSecond / clock.hz);
    }
    if (now < (p.next.shot ?? 0)) return false;
    // It only fires on what already hunts its master.
    const o = f.targets.find(k => k.a.energy > 0 && k.protection === 'worthy' && ['circle', 'tell', 'charge'].includes(hunt.actors[k.id]?.mode ?? '') && rangeTo(p, k.a, terrain.radius).distance <= reachM);
    if (!o) return false;
    p.next.shot = now + everyTicks; t.ray = {to: o.id, tick: now};
    cut(f, h, o, damage, 'shrine');
  }
  return false;
}
