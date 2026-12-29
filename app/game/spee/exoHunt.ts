import rivals from './data/exoRivals.json';
import type {RivalEdge} from './exoRivals';
import tuning from './data/exoHuntTuning.json';
import {digsOn} from './digSites';
import {bodyTuning, type BodyEffects} from './exoBody';
import {leapTuning as leaping, plungeDamage} from './exoLeap';
import exoCampData from './data/exoCamp.json';
import {localHabitats, MATURITY, SENSE_RANGE, type Habitat, type Resident, type ResidentControl} from './biosphere';
import {REGION_SIZE} from './habitatCells';
import {clamp, mul, seedOf, type StarNode} from './starCatalog';
import {makeTerrain, rangeTo, surfaceFrame, travel, wrap, type ExoPoint, type ExoTerrain} from './exoTerrain';
import type {ExoSurface} from './exoSurface';
import type {GearEffects} from './exoGear';
import {armProfile, type ArmProfile, type ArmsKit} from './exoArsenal';
import {ritesTuning, speciesKey, type Omen} from './exoRites';
import {farSecond, mainSecond, recallTuning, recallable, swingOf, type SwingArm} from './exoSecond';
import {
  familyOf, flightTuning as flying, launcherOf, rangeds, stockLeft, swollen,
  type DiscFlight, type Fuse, type Launcher, type LauncherSlot, type Shaft, type Stock, type Volley,
} from './exoLaunchers';
import type {SpaceLog} from './space';
import {clearAir, decoyTuning as lure, type SenseAir} from './exoSenses';
import {cloneTech, newTech, techTuning, type TechKind, type TechRefusal, type TechState} from './exoTech';
import {behindShield, shieldTakes, tendTech, runTech} from './exoTechRules';
import {cloneGadgets, gadgetNear, gadgetReady, gadgetsLeft, gadgetThrow, gadgetTuning as gadgets, sweepField, type Gadget, type GadgetKind} from './exoGadgets';
import {
  exoHuntBody, exoNiche, exoProtection, exoSpecies, fileExoSurvey, sameExoWorld, validHuntDate,
  type ExoProtection, type ExoSpecies, type ExoWorld, type Niche,
} from './exoBestiary';
import {newExoHuntState, type ExoHuntState} from './exoHuntState';
import {houndTuning, type HoundPresence} from './exoHounds';
import {buried, giftGoal, giftOfKin, giftStep, giftTuning, type Gift} from './exoGifts';
import {beastMetres} from './beastMetres';
import type {RecordSite} from './exoClinic';
import {ecologyOf} from './exoLineages';
import type {PartyPresence} from './exoParty';
import {
  exoResidentId, recordExoTake, stepExoHarvest,
  type ExoTake, type ExoTaking, type ExoTrophy, type ExoWeapon,
} from './exoTrophies';

const {light:fireLight}=exoCampData;

const {clock, hunter, plasma, parry, throw: cast, mask, aim, sense, predators, wound, survey, limits} = tuning;
const perTick = clock.unitsPerSecond / clock.hz;
const rad = Math.PI / 180;
const point = ({lat, lon}: ExoPoint) => ({lat, lon});

export type ExoHuntAction = ExoWeapon | 'heavy' | 'parry' | 'scan' | 'dodge' | 'heal' | 'core' | 'decoy' | 'plunge' | 'launch' | GadgetKind | `tech:${TechKind}` | `second:${'main' | LauncherSlot}`;
/** What swings: quick blades, a slow two-handed cut, the held weapon in either use, or a launcher held like a blade. */
export type ExoArm = SwingArm;
type BladePhase = 'startup' | 'active' | 'recovery';
type Behaviour = 'circle' | 'tell' | 'charge' | 'recover' | 'flee' | 'lost' | 'held';
/** action is an edge, harvest and cloak are held. Wind blows towards this bearing in radians. */
export type ExoHuntInput = {
  /** Standing height in metres. Only the surface controller has an articulated target. */
  stature?:number;
  /** What open wounds leave of the hunter. Absent, the body is whole. */
  body?: Pick<BodyEffects, 'reach' | 'open'>;
  /** Share of the usual breath that the climate gives back. */
  breath?: number;
  jd: number; action?: ExoHuntAction; harvest?: boolean; cloak?: boolean; maskOn?: boolean; wind?: number;
  /** What the hunter wears. Absent, every factor is 1. */
  gear?: GearEffects;
  /** The weapons worn. Absent, the first blades and the first spear of the hunter. */
  kit?: ArmsKit;
  /** The trigger still held: a weapon that can load waits for it to be let go. */
  draw?: LauncherSlot;
  /** Fires burning nearby. No unhurt predator walks into their light. */
  fires?: readonly ExoPoint[];
  /** Wounds from what is not a resident, such as a plant that hunts. Applied once, on the next tick. */
  harm?: readonly {id: string; damage: number}[];
  /** What the weather lets through. Absent, the air is calm and clear. */
  air?: SenseAir;
  /** The enemy of this world, with what it learnt from the hunter. */
  rival?: RivalEdge;
  /** Distance of a foe in the axis that is no resident of this world: a sentinel, a colossus. */
  mark?: number;
  /** Range to the first body in an adjacent encounter for this weapon. */
  intercept?:(reachM:number,arc:number,ranged:boolean)=>number;
  /** High on a colossus: nothing on the ground sees or reaches the hunter. */
  perched?: boolean;
  /** Height of the feet over the ground during a leap, how loud a landing was, and the metres a ready blade fell. */
  high?: number; thud?: number; fallen?: number;
  /** In the saddle: height of the feet, share of a blow that the mount takes, and what its run adds to a blade. */
  saddle?: {high: number; share: number; impetus: number};
  /** The chest of a galloping mount, while it runs. Struck once, on contact. */
  ram?: {range: number; halfArcDeg: number; damage: number; noise: number; staggerTicks: number};
  /** The hound at work. */
  hound?: HoundPresence;
  /** The hunters who walk with this one. */
  party?: readonly PartyPresence[];
  /** People live around: no hunter arms the end of a street. */
  crowd?: boolean;
  /** Bodies left in the open: what finds one reads it. */
  omens?: readonly Omen[];
  /** What the trophies worn, and the fear already spread, add to the wish to flee. */
  awe?: number;
  /** A cry thrown at the world: heard from afar, taken as a challenge by worthy beasts, and it may drop the veil. Applied once, on the next tick. */
  taunt?: {noise: number; dare: number; shows: boolean};
  /** Species whose weak side was learnt at the bench: 'system/body/niche'. */
  insight?: readonly string[];
};
/** A call left on the ground. It speaks to the ears only, and brings no honour. */
export type ExoDecoy = ExoPoint & {from: number; until: number; drawn: Record<string, true>; /** The voice of the mask, not a machine on the ground. */ voice?: true};
/** Transient encounter information, separate from the resident's metabolic energy. */
export type ExoEncounter = {
  hp: number; mode: Behaviour; until: number; lastSeen: ExoPoint; forget: number;
  axis: number; fled: boolean; challenged: boolean; ambushed: boolean; woundTick: number;
  /** It pretends every other time. */
  feinted?: boolean;
  /** An open wound: harm per second until a tick, from the tick it was cut. */
  bleed?: {each: number; from: number; until: number};
  /** Hooked, and pulled towards the hunter until this tick. */
  dragged?: number;
  /** Its wounds are closing; or it is back from its retreat, harder than before. */
  mends?: boolean; raged?: boolean;
};
export type ExoTrack = ExoPoint & {tick: number; id: string; heading: number};
/** Keep between calls, but persist only save. No reference to a resident survives a frame. */
export type ExoHunt = {
  save: ExoHuntState; world: ExoWorld | null; units: number; pending: ExoHuntAction | null;
  blade: {arm: ExoArm; phase: BladePhase; until: number; hit: boolean; /** Place in the chain of quick cuts, from 0. */ link?: number; /** The beast that can no more, held for the last blow. */ finish?: string} | null;
  /** The next quick cut, while the chain holds. `queued`: asked for before the arm was back. */
  combo: {link: number; until: number; queued?: true} | null;
  /** What each resident makes of a body it found. `until` passed: it has read it. */
  omened: Record<string, {omen: string; until: number}>;
  /** The guard: closed until `until`, then open and slow until `free`. */
  guard: {until: number; free: number} | null;
  /** A blow turned aside leaves this long to answer it. */
  riposteUntil: number;
  /** Where the thrown spear stands. Null: it is in hand. */
  spear: (ExoPoint & {tick: number; /** Called back: since when, and when it gets there. */ called?: number; home?: number}) | null;
  /** A trigger held since this tick, the shots still to leave, a disc in the air, charges about to burst. */
  swell: {slot: LauncherSlot; from: number} | null; volley: Volley | null; flight: DiscFlight | null; fuses: Fuse[];
  /** Shafts to take back, what each weapon has left, and the last shot fired. */
  shafts: Shaft[]; stock: Stock; fired: {slot: LauncherSlot; id: string | null; tick: number} | null;
  dodgeUntil: number; nextDodge: number; nextShot: number; healUntil: number;
  restUntil: number; rechargeAt: number; revealedUntil: number; cloaked: boolean;
  decoy: ExoDecoy | null; nextDecoy: number;
  /** Traps and sensors on the ground. Leaving the world brings them back to the belt. */
  gadgets: Gadget[]; nextThrow: number;
  /** The devices of the wrist computer. */
  tech: TechState;
  /** The beast that a hound corners, and since when. */
  bayed: {id: string; tick: number} | null;
  /** Resident that comes for the hunter without having sensed them. */
  rival: string | null;
  /** Quiet offering in the current walk. The animal still uses its own feet and terrain. */
  offering?: string;
  /** Damage fraction intercepted by a trained companion at the hunter's side. */
  screening?: number;
  taking: ExoTaking | null; actors: Record<string, ExoEncounter>; tracks: ExoTrack[];
  /** Metres over the ground of what flies, under it of what digs. */
  rise: Record<string, number>;
};
const careTuning = bodyTuning.care;
const clamping = (hunt: Pick<ExoHunt, 'healUntil'>, now: number) => now - hunt.healUntil + hunter.healTicks === Math.round(hunter.healTicks * careTuning.clampAt);
type Reach = Pick<ArmProfile, 'range' | 'halfArcDeg' | 'damage'>;
type Cue =
  /** `blow`: the reach of a weapon that is not the first one of its kind. */
  | {type: 'blade'; phase: BladePhase | 'idle'; arm: ExoArm; blow?: Reach; link?: number; finish?: true}
  | {type: 'found'; id: string; omen: string; fear: number; hunter: boolean}
  | {type: 'finished'; id: string}
  | {type: 'bleeding' | 'dragged'; id: string}
  | {type: 'throw' | 'guard' | 'spear'}
  /** The bracelet calls back what was thrown. */
  | {type: 'recall'; by?: string}
  /** A weapon taken out, put away or made ready again. Told by the hands, not by these rules. */
  | {type: 'presence'; state: 'roar' | 'blades' | 'laugh' | 'off' | 'on' | 'short'}
  | {type: 'hands'; state: 'draw' | 'stow' | 'care'; slot: 'main' | LauncherSlot}
  | {type: 'parried' | 'stagger'; id: string}
  /** `by`: the launcher, when one is worn. `aim`: who the shot goes to. */
  | {type: 'plasma' | 'launch'; by?: string; blow?: Reach; quiet?: boolean; aim?: string}
  | {type: 'swell' | 'caught' | 'stuck' | 'fetched'; by: string}
  | {type: 'netted'; id: string; by: string}
  | {type: 'blast'; by: string; at: ExoPoint}
  | {type: 'dodge' | 'healStart' | 'needle' | 'healed' | 'healCancel' | 'defeat' | 'core'}
  | {type: 'cloak'; on: boolean}
  | {type: 'decoy'; on: boolean}
  /** Thrown, ready, or taken back by hand. */
  | {type: 'gadget'; kind: GadgetKind; state: 'thrown' | 'ready' | 'taken'}
  | {type: 'snared' | 'freed'; id: string}
  /** A beast that flies, digs or heals does what no other does. */
  | {type: 'gift'; id: string; state: 'aloft' | 'under' | 'out' | 'mends' | 'raged'}
  | {type: 'sensed'; id: string; hunter: boolean; by?: 'drone'}
  /** A device of the gauntlet: used, ready on the ground, taken back, or out. */
  | {type: 'tech'; kind: TechKind; state: 'used' | 'ready' | 'taken' | 'off'}
  | {type: 'burst'; kind: 'mine' | 'shock' | 'destruct'; at: ExoPoint}
  /** A blow on the open fan. `held` false: the arm gave way. */
  | {type: 'blocked'; id: string; held: boolean}
  /** The line is taut: it carries the hunter to this point, at this height over the datum. */
  | {type: 'hauled'; to: ExoPoint; height: number}
  /** Cornered by the hound, then its teeth answer; or a charge that the hound broke. */
  /** `by`: a hunter of the party did it, not the hound. */
  | {type: 'bayed'; id: string; by?: string}
  | {type: 'snapped' | 'broken'; id: string; harm: number; by?: string}
  | {type: 'melt'; at: ExoPoint}
  | {type: 'count'; left: number}
  | {type: 'miss'; weapon: ExoWeapon; by?: string}
  | {type: 'refused'; reason: 'busy' | 'mask' | 'charge' | 'stamina' | 'kits' | 'healthy' | 'target' | 'full' | 'core' | 'decoy' | 'spear' | 'ammo' | 'still' | GadgetKind | TechRefusal}
  | {type: 'scan'; id: string; card: ExoSpecies; protection: ExoProtection; bonus: number; completed: boolean}
  | {type: 'feint' | 'stalked'; id: string}
  | {type: 'alert' | 'tell' | 'charge' | 'evaded' | 'flee' | 'taking' | 'interrupted'; id: string}
  | {type: 'wound'; id: string; weapon: ExoWeapon; hp: number; damage: number; weak: boolean; riposte?: true; by?: string}
  | {type: 'screened'; id: string; damage: number}
  | {type: 'hurt'; id: string; health: number; damage: number;contact?:RecordSite}
  | {type: 'fall'; take: ExoTake}
  | {type: 'trophy'; trophy: ExoTrophy};
/** Ordered, consumable once; audio and drawing never advance the clock. */
export type ExoHuntEvent = Cue & {tick: number};
export type HandCue = Extract<Cue, {type: 'hands'}> & {tick: number};
export type ExoHuntResult = {hunt: ExoHunt; log: SpaceLog; events: ExoHuntEvent[]};

/** Start or resume the hunt from an already validated register. No unfinished gesture is replayed. */
export function createExoHunt(save = newExoHuntState()): ExoHunt {
  return {
    save, world: null, units: 0, pending: null, blade: null, combo: null, omened: {}, guard: null, riposteUntil: 0, spear: null, swell: null, volley: null, flight: null, fuses: [], shafts: [], stock: {}, fired: null, dodgeUntil: 0, nextDodge: 0,
    nextShot: 0, healUntil: 0, restUntil: 0, rechargeAt: 0, revealedUntil: 0, cloaked: false,
    decoy: null, nextDecoy: 0, gadgets: [], nextThrow: 0, tech: newTech(), bayed: null, rival: null, taking: null, actors: {}, tracks: [], rise: {},
  };
}

/** The blow of these events as the other rules of a world understand it: a reach in the hand or a line
 * of flight. `struck`: a resident already took it. */
export function blowIn(events: readonly ExoHuntEvent[]) {
  const cut = events.find(v => v.type === 'blade' && v.phase === 'active') as {arm: ExoArm; blow?: Reach} | undefined, thrown = events.some(v => v.type === 'throw');
  const shot = events.find(v => (v.type === 'plasma' || v.type === 'launch') && !!v.blow) as {by?: string; blow: Reach; quiet?: boolean} | undefined;
  if (shot && !cut && !thrown) return {weapon: 'plasma' as const, reachM: shot.blow.range, arc: shot.blow.halfArcDeg * rad, damage: shot.blow.damage, quiet: !!shot.quiet, struck: events.some(v => v.type === 'wound' && v.by === shot.by)};
  if (!cut && !thrown && !events.some(v => v.type === 'plasma')) return;
  const kind = cut ? 'blade' as const : 'plasma' as const, {range, halfArcDeg, damage} = cut ? cut.blow ?? tuning[cut.arm as 'blade'] ?? tuning.blade : thrown ? cast : plasma;
  const weapon = cut ? cut.arm === 'blade' || cut.arm === 'heavy' ? 'blade' : 'lance' : thrown ? 'lance' : 'plasma';
  return {weapon: kind, reachM: range, arc: halfArcDeg * rad, damage, quiet: !!cut || thrown, struck: events.some(v => v.type === 'wound' && v.weapon === weapon)};
}

function field(log: SpaceLog) {
  const f = log.interstellar, e = log.exo;
  if (!f || f.mode !== 'coast' || !e || log.interior || f.anchor !== e.body || f.target !== e.body ||
      !e.onFoot || e.phase !== 'foot' || e.underground || e.altitude !== 0 || !e.ship) return;
  const world = {system: f.systemId, body: e.body};
  const body = exoHuntBody(world);
  if (body) return {e, world, body};
}

/** An old enemy that lost the hunter leaves them alone for a while. */
const lostLong = (hunt: ExoHunt, actor: ExoEncounter) => hunt.save.tick >= actor.forget + rivals.back.restS * clock.hz;
/** Pass to the optional third argument of stepBiosphere while on an exoplanet.
 * Retain forage, births and natural mortality; never steer a charging animal twice. */
export function exoResidentControl(hunt: ExoHunt, log: SpaceLog): ResidentControl | undefined {
  if (!field(log)) return;
  return (h, a) => {
    const id = exoResidentId(h, a.seed), actor = hunt.actors[id];
    return hunt.rival === id && (!actor || lostLong(hunt, actor)) || !!actor && actor.mode !== 'lost' || !!hunt.decoy?.drawn[id] || hunt.omened[id]?.until > hunt.save.tick;
  };
}

export type Target = {id: string; h: Habitat; index: number; a: Resident; card: ExoSpecies; protection: ExoProtection;
  /** Hit points of this individual unhurt, and its edge when it is the enemy of this world. */
  full: number; edge?: RivalEdge; gift?: Gift};
export type Frame = {
  hunt: ExoHunt; log: SpaceLog; input: ExoHuntInput; e: ExoSurface; world: ExoWorld;
  terrain: ExoTerrain; targets: Target[]; events: ExoHuntEvent[]; noise: number; hurt: boolean;
  harm?: ExoHuntInput['harm']; air: SenseAir; rammed?: boolean; dared?: boolean;
};
const emit = (frame: Frame, cue: Cue) => frame.events.push({...cue, tick: frame.hunt.save.tick});

// Copy only the local window. Unengaged residents keep their object identity for
// residentPose interpolation. Never leave energy=0 or additional keys in a save.
function prepare(frame: Frame, body: StarNode, old: ExoHunt) {
  const {log, world, hunt, e} = frame;
  if (!log.biosphere) return;
  const local = new Set(localHabitats(log.biosphere, e, body));
  const dead = new Set(hunt.save.takes.filter(t => sameExoWorld(t, world)).map(t => t.id));
  const cards = new Map<Niche, ExoSpecies>(), kinds = ecologyOf(world, body.biome).beasts;
  hunt.rise = {};
  const regions = log.biosphere.regions.map(original => {
    if (!local.has(original) || !sameExoWorld(original, world)) return original;
    const h: Habitat = {...original, animals: []};
    for (const resident of original.animals) {
      const id = exoResidentId(original, resident.seed);
      if (!(resident.energy > 0) || dead.has(id)) continue;
      const index = h.animals.push(resident) - 1;
      if (!(resident.age >= MATURITY) || rangeTo(e, resident, body.radius).distance > SENSE_RANGE || frame.terrain.builtOver(resident)) continue;
      const niche = exoNiche(world, resident);
      const card = cards.get(niche) ?? exoSpecies(world, niche)!;
      cards.set(niche, card);
      const edge = frame.input.rival?.id === id ? frame.input.rival : undefined;
      frame.targets.push({id, h, index, a: {...resident}, card, protection: exoProtection(world, resident), edge, full: Math.round(card.hp * (edge?.bulk ?? 1)), gift: giftOfKin(kinds[niche].kin)});
      if (old.rise[id] !== undefined) hunt.rise[id] = old.rise[id];
      if (old.actors[id]) hunt.actors[id] = {...old.actors[id]};
    }
    return h;
  });
  log.biosphere = {...log.biosphere, regions};
  frame.targets.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** A direct charge crosses the exposed face only at eye level, from
 * the front. Elevation, size, flight and saddle lift change the contact.
 * The muzzle height is an approximation from measured adult mesh bounds. */
export function strikeRegion(height:number,azimuth:number,stature:number):RecordSite{
  const side=Math.sin(azimuth)<0?'left':'right';
  if(height<stature*.47)return side==='left'?'leftLeg':'rightLeg';
  if(height>=stature*.82&&height<=stature*1.08&&Math.cos(azimuth)>.45)
    return side==='left'?'leftEye':'rightEye';
  if(Math.abs(Math.sin(azimuth))>.56)return side==='left'?'leftArm':'rightArm';
  return 'torso';
}
function biteAt(frame:Frame,target:Target){
  const {input,terrain,world,e}=frame;
  if(!input.stature)return;
  const {a,card:{niche}}=target;
  const kind=ecologyOf(world,exoHuntBody(world)!.biome).beasts[niche];
  const beak=terrain.sample(a)+lift(frame,target)+beastMetres(kind,niche,a.seed).height*.77;
  return strikeRegion(beak-e.floor-above(frame),rangeTo(e,a,terrain.radius).bearing-e.heading,input.stature);
}
const above = ({input}: Frame) => (input.high ?? 0) + (input.saddle?.high ?? 0);
function clearRay(frame: Frame, distance: number, bearing: number, rise: number) {
  const {e, terrain} = frame;
  for (let d = aim.rayStepM; d < distance; d += aim.rayStepM) {
    const p = travel(e, bearing, d, terrain.radius);
    if (terrain.sample(p) >= e.floor + above(frame) + aim.eyeM + rise * d / distance ||
        rangeTo(p, e.ship!, terrain.radius).distance < aim.shipRadius) return false;
  }
  return true;
}

const lift = ({hunt}: Frame, {id}: Target) => hunt.rise[id] ?? 0;
/** `deep`: it reads or shakes the ground itself. A blow that staggers does too. */
function aimAt(frame: Frame, profile: {range: number; halfArcDeg: number; deep?: boolean; staggerTicks?: number}, beyond?: readonly string[], ranged = false) {
  const {e, terrain} = frame;
  const front=frame.input.intercept?.(profile.range,profile.halfArcDeg*rad,ranged)??Infinity;
  let best: {target: Target; distance: number} | undefined;
  for (const target of frame.targets) {
    if (target.a.energy <= 0 || beyond?.includes(target.id)) continue;
    const {distance: flat, bearing} = rangeTo(e, target.a, terrain.radius), high = lift(frame, target);
    if (buried(high) && !profile.deep && !profile.staggerTicks) continue;
    const distance = high > 1 ? Math.hypot(flat, high) : flat;
    if (distance >= front || distance > profile.range || (best && distance >= best.distance)) continue;
    const half = profile.halfArcDeg * rad;
    if (Math.abs(wrap(bearing - e.heading)) > half) continue;
    const rise = terrain.sample(target.a) + aim.targetM + Math.max(0, high) - e.floor - above(frame) - aim.eyeM;
    if (Math.abs(Math.atan2(rise, flat) - e.pitch) > half + Math.atan2(aim.toleranceM, distance)) continue;
    if (clearRay(frame, flat, bearing, rise)) best = {target, distance};
  }
  return best;
}

function weakContact(frame: Frame, target: Target) {
  const {a, card} = target;
  const known = frame.hunt.save.catalogue.find(s => sameExoWorld(s, card))?.sightings.some(s => s.niche === card.niche);
  if (!known) return false;
  const {bearing} = rangeTo(a, frame.e, frame.terrain.radius);
  const angle = Math.abs(wrap(bearing - a.heading));
  const side = card.weakSide === 'front' ? 0 : card.weakSide === 'flank' ? Math.PI / 2 : Math.PI;
  return Math.abs(angle - side) <= aim.weakHalfArcDeg * rad;
}

function setCloak(frame: Frame, on: boolean) {
  if (frame.hunt.cloaked === on) return;
  frame.hunt.cloaked = on;
  emit(frame, {type: 'cloak', on});
}
function reveal(frame: Frame) {
  setCloak(frame, false);
  frame.hunt.revealedUntil = frame.hunt.save.tick + mask.revealTicks;
}

function detect(frame: Frame, target: Target) {
  const {e, terrain, input, hunt, noise, air} = frame;
  if (input.perched) return false;
  const {distance, bearing} = rangeTo(e, target.a, terrain.radius);
  const nose = target.edge?.nose;
  const wind = input.wind === undefined ? 0 : (hunt.save.tick < hunt.tech.cleanUntil ? techTuning.solvent.scent : 1) * sense.windM * (nose ? rivals.noseWind : 1) * air.scent * Math.max(0, Math.cos(input.wind - bearing));
  const sound = air.sound * Math.max(noise, input.thud ?? 0, e.alert > 0 ? sense.drillM : 0, e.motion * sense.footstepFactor * (input.gear?.steps ?? 1));
  if (distance <= Math.max(wind, sound)) return true;
  const sight = (target.a.hunter ? sense.visionM : sense.grazerM) * (hunt.cloaked ? nose ? rivals.noseCloak : sense.cloakFactor : 1) * air.sight;
  // Under the earth it only feels steps: whoever stands still is gone.
  if (distance > sight || buried(lift(frame, target))) return false;
  const rise = terrain.sample(target.a) + aim.targetM + lift(frame, target) - e.floor - above(frame) - aim.eyeM;
  return clearRay(frame, distance, bearing, rise);
}

function engage(frame: Frame, target: Target): ExoEncounter {
  const {hunt, e} = frame;
  const {id, card, protection} = target;
  const previous = hunt.actors[id];
  if (previous && previous.mode !== 'lost') return previous;
  const tick = hunt.save.tick;
  const {niche} = card;
  const predator = protection === 'worthy' && (niche === 'alpha' || niche === 'stalker');
  const circle = predator ? predators[niche].circleTicks : 0;
  const jitter = seedOf(id) % predators.circleJitterTicks;
  const encounter: ExoEncounter = {
    hp: previous?.hp ?? target.full, mode: predator ? 'circle' : 'flee', until: tick + circle + jitter,
    lastSeen: point(e), forget: tick + sense.memoryTicks, axis: 0, fled: previous?.fled ?? false,
    challenged: previous?.challenged ?? false, ambushed: previous?.ambushed ?? false,
    woundTick: previous?.woundTick ?? 0,
  };
  hunt.actors[id] = encounter;
  emit(frame, {type: predator ? 'alert' : 'flee', id});
  return encounter;
}

function mark(hunt: ExoHunt, target: Target) {
  hunt.tracks.push({...point(target.a), id: target.id, tick: hunt.save.tick, heading: target.a.heading});
  if (hunt.tracks.length > limits.tracks) hunt.tracks.shift();
}

export type Blow = Pick<ArmProfile, 'range' | 'halfArcDeg' | 'damage' | 'noise' | 'staggerTicks' | 'cleave' | 'surge' | 'bleed' | 'drag' | 'share'>;
/** `family`: what the trophy will remember when it is not the arm itself. */
function strike(frame: Frame, weapon: ExoWeapon, profile: Blow, family: ExoWeapon = weapon, by?: string, met: string[] = []) {
  // One swing, one body, unless the weapon is made to pass through.
  const most = profile.cleave ?? 1;
  let bodies = 0;
  if (profile.surge) { const seen: string[] = []; for (let hit = aimAt(frame, profile); hit && seen.length < most; hit = aimAt(frame, profile, seen)) seen.push(hit.target.id); bodies = Math.max(0, seen.length - 1); }
  const blow = bodies ? {...profile, damage: Math.round(profile.damage * (1 + profile.surge! * bodies))} : profile;
  const first = wounded(frame, weapon, blow, family, met, by);
  if (first) while (met.length < most && wounded(frame, weapon, blow, family, met, by)) { /* the next one in the arc */ }
  return first;
}
/** A body already chosen. `apart`: the blow does not come from the hunter's hands. */
type Contact = {target: Target; distance: number; apart?: boolean; /** A machine struck alone: no merit in it. */ cold?: boolean};
function wounded(frame: Frame, weapon: ExoWeapon, profile: Blow, family: ExoWeapon, met: string[], by?: string, given?: Contact) {
  const {hunt} = frame;
  const contact = given ?? aimAt(frame, profile, met, weapon==='plasma'||weapon==='lance'&&!hunt.blade||!!by);
  const cloaked = hunt.cloaked;
  // Judge the approach before the noise and flash. The first wound, not the
  // finishing blow alone, is evidence of a successful stalk.
  // A beast cornered by the hound was not stalked by its hunter.
  const unseen = contact && !hunt.actors[contact.target.id] && hunt.bayed?.id !== contact.target.id && !detect(frame, contact.target);
  // What strikes far from the hunter does not say where they stand.
  if (!given?.apart) { reveal(frame); frame.noise = profile.noise; }
  if (!contact) return false;
  const {target, distance} = contact;
  met.push(target.id);
  const {id, a, h, full, edge} = target;
  const actor = engage(frame, target);
  if (unseen && !given?.cold) { actor.ambushed = true; emit(frame, {type: 'stalked', id}); }
  const weak = weakContact(frame, target);
  const riposte = weapon !== 'plasma' && !by && hunt.save.tick < hunt.riposteUntil;
  const run = weapon !== 'plasma' && !by ? frame.input.saddle?.impetus ?? 1 : 1;
  const learnt = !given?.cold && frame.input.insight?.includes(speciesKey({...frame.world, niche: target.card.niche})) ? ritesTuning.study.damage : 1;
  const damage = Math.min(actor.hp, Math.round(Math.max(profile.damage, full * (profile.share ?? 0)) * (weak ? aim.weakFactor : 1) * (riposte ? parry.riposte : 1) * run * learnt * (buried(lift(frame, target)) ? giftTuning.burrow.throughEarth : 1) * (by ? 1 : frame.input.body?.reach ?? 1)));
  if (riposte) hunt.riposteUntil = 0;
  actor.hp -= damage;
  actor.woundTick = hunt.save.tick;
  actor.lastSeen = point(frame.e);
  actor.forget = hunt.save.tick + sense.memoryTicks;
  emit(frame, {type: 'wound', id, weapon, damage, hp: actor.hp, weak, ...riposte && {riposte}, ...by && {by}});
  if (!actor.hp) {
    if (weapon === 'blade' && !by && hunt.blade?.finish === id) emit(frame, {type: 'finished', id});
    // A beast that cannot leave has neither been stalked nor faced.
    const fair = actor.mode !== 'held' && !given?.cold;
    const approach = {unseen: fair && actor.ambushed, challenged: fair && actor.challenged, cloaked, distance};
    const next = recordExoTake(hunt.save, h, a, family, approach, frame.input.jd);
    if (next === hunt.save) emit(frame, {type: 'refused', reason: 'full'});
    else {
      hunt.save = next;
      emit(frame, {type: 'fall', take: next.takes[next.takes.length - 1]});
    }
    delete hunt.actors[id];
    a.energy = 0; // only in the local draft; removed before publication
    h.animals[target.index] = a;
    h.kills = Math.min(limits.habitatCounter, h.kills + 1);
  } else {
    mark(hunt, target);
    if (profile.bleed) { actor.bleed = {each: profile.bleed[0], from: hunt.save.tick, until: hunt.save.tick + profile.bleed[1]}; emit(frame, {type: 'bleeding', id}); }
    if (profile.drag && actor.mode !== 'held') { actor.dragged = hunt.save.tick + profile.drag; emit(frame, {type: 'dragged', id}); }
    if (actor.mode === 'held') actor.until -= gadgets.trap.woundTicks; // it tears itself loose
    else if (!actor.fled && actor.mode !== 'flee' && actor.hp <= full * (wound.flightBelow + (edge ? 0 : frame.input.awe ?? 0))) {
      // An old enemy knows when to leave: it goes far, and must be tracked.
      actor.mode = 'flee'; actor.fled = true; actor.until = hunt.save.tick + (target.gift === 'regrow' ? giftTuning.regrow.retreatTicks : wound.retreatTicks * (edge ? rivals.retreat : 1));
      if (target.gift === 'regrow') actor.forget = hunt.save.tick + giftTuning.regrow.returnTicks;
      emit(frame, {type: 'flee', id});
    } else if (profile.staggerTicks && ['circle', 'tell', 'charge'].includes(actor.mode)) {
      // The weight of the blow breaks whatever it was about to do.
      actor.mode = 'recover'; actor.until = hunt.save.tick + Math.round(profile.staggerTicks * (edge?.stout ? rivals.stoutStagger : 1));
      emit(frame, {type: 'stagger', id});
    }
  }
  return true;
}

/** A guard that is closed and turned towards the blow. */
function guarded(frame: Frame, bearing?: number) {
  const {hunt, e} = frame, {guard} = hunt;
  return !!guard && hunt.save.tick < guard.until && (bearing === undefined || Math.abs(wrap(bearing - e.heading)) <= parry.halfArcDeg * rad);
}
function turnAside(frame: Frame, id: string) {
  const {hunt} = frame, {tick} = hunt.save;
  hunt.guard = null; hunt.riposteUntil = tick + parry.riposteTicks;
  hunt.save.stamina = Math.min(hunter.stamina, hunt.save.stamina + parry.refund);
  emit(frame, {type: 'parried', id});
}

function blocked(terrain: ExoTerrain, p: ExoPoint) {
  const {x, y, z} = mul(surfaceFrame(p).up, terrain.radius);
  return terrain.cut(x, y, z) > 0 || terrain.opening(x, y, z);
}

function move(frame: Frame, target: Target, bearing: number, speed: number) {
  const {terrain, e} = frame;
  const {a, h} = target;
  const distance = speed / clock.hz;
  const p = travel(a, bearing, distance, terrain.radius);
  const v = mul(surfaceFrame(p).up, terrain.radius);
  const gap = (x: number, index: number) => x - (index + .5) * REGION_SIZE;
  if (Math.hypot(gap(v.x, h.x), gap(v.y, h.y), gap(v.z, h.z)) >= REGION_SIZE * 2 ||
      rangeTo(p, a.home, terrain.radius).distance > sense.homeM ||
      (blocked(terrain, p) && !blocked(terrain, a)) ||
      (rangeTo(p, e.ship!, terrain.radius).distance < aim.shipRadius &&
        rangeTo(a, e.ship!, terrain.radius).distance >= aim.shipRadius)) return false;
  a.lat = p.lat; a.lon = p.lon; a.heading = wrap(bearing + p.turn);
  a.stride = (a.stride + distance * sense.stridePerM) % (Math.PI * 2);
  return true;
}

function predator(frame: Frame, target: Target, actor: ExoEncounter, niche: 'alpha' | 'stalker') {
  const {hunt, terrain, e} = frame;
  const {a, id, edge} = target;
  const {tick} = hunt.save;
  const {rage} = giftTuning.regrow, plain = {...predators[niche], ...target.gift === 'fly' || target.gift === 'burrow' ? giftTuning[target.gift].hunt : {}};
  const p = actor.raged ? {...plain, circleTicks: Math.round(plain.circleTicks * rage.circle), chargeMps: plain.chargeMps * rage.charge, damage: Math.round(plain.damage * rage.damage)} : plain, round = Math.round(p.circleTicks * (edge?.weave ? rivals.weaveTicks : 1));
  if (actor.mode === 'recover' || actor.mode === 'flee') {
    if (tick < actor.until) return;
    if (actor.mode === 'flee' && target.gift === 'regrow' && !actor.raged) { actor.raged = true; emit(frame, {type: 'gift', id, state: 'raged'}); }
    actor.mode = 'circle'; actor.until = tick + round;
  }
  if (actor.mode === 'circle') {
    const to = rangeTo(a, actor.lastSeen, terrain.radius);
    if (tick >= actor.until && to.distance <= p.orbitM + predators.orbitSlackM) {
      // Commit at the warning, not at impact: walking out of the axis also works.
      actor.mode = 'tell'; actor.until = tick + p.tellTicks;
      actor.axis = a.heading = to.bearing; actor.challenged = true;
      emit(frame, {type: 'tell', id});
    } else {
      const inward = clamp((to.distance - p.orbitM) * predators.turnGain, -p.closeMps, p.closeMps);
      const tangent = (seedOf(id) % 2 ? 1 : -1) * p.circleMps * (edge?.weave ? rivals.weaveCircle * (Math.floor(tick / 22) % 2 ? 1 : -1) : 1);
      move(frame, target, to.bearing + Math.atan2(tangent, inward), Math.hypot(inward, tangent));
    }
    return;
  }
  if (actor.mode === 'tell') {
    if (tick < actor.until) return;
    if (edge?.feint && (actor.feinted = !actor.feinted)) {
      // The muscles give, the paws stay: whoever leapt too soon has spent their breath.
      actor.until = tick + rivals.feintTicks; actor.axis = a.heading = rangeTo(a, e, terrain.radius).bearing;
      return emit(frame, {type: 'feint', id});
    }
    actor.mode = 'charge'; actor.until = tick + p.chargeTicks;
    emit(frame, {type: 'charge', id});
  }
  if (actor.mode !== 'charge') return;
  const moved = move(frame, target, actor.axis, p.chargeMps);
  if (moved) actor.axis = a.heading; // parallel transport, no homing
  const reached = !frame.input.perched && !(frame.input.high! > leaping.clearM) && lift(frame, target) <= giftTuning.fly.reachM && rangeTo(a, e, terrain.radius).distance <= p.reachM &&
    Math.abs(terrain.sample(a) - e.floor) <= p.reachM;
  if (!reached && moved && tick + 1 < actor.until) return;
  if (reached && tick >= hunt.dodgeUntil && guarded(frame, rangeTo(e, a, terrain.radius).bearing)) {
    turnAside(frame, id);
    actor.mode = 'recover'; actor.until = tick + parry.stunTicks;
    return;
  }
  if (reached && tick >= hunt.dodgeUntil && behindShield(frame, rangeTo(e, a, terrain.radius).bearing)) {
    const left = shieldTakes(frame, hands, id, p.damage * (edge?.bite ?? 1));
    if (left) { const damage = Math.min(hunt.save.health, left * (frame.input.gear?.harm ?? 1)); hunt.save.health -= damage; frame.hurt = true; emit(frame, {type: 'hurt', id, damage, health: hunt.save.health}); }
    actor.mode = 'recover'; actor.until = tick + p.recoverTicks + techTuning.shield.stunTicks;
    return;
  }
  if (reached && tick >= hunt.dodgeUntil) {
    const hit = p.damage * (edge?.bite ?? 1) * (frame.input.gear?.harm ?? 1) * (1 - (frame.input.saddle?.share ?? 0));
    const screening = hit * (hunt.screening ?? 0);
    if (screening > 0) emit(frame, {type: 'screened', id, damage: screening});
    const damage = Math.min(hunt.save.health, hit - screening);
    hunt.save.health -= damage; frame.hurt = true;
    reveal(frame);
    emit(frame, {type: 'hurt', id, damage, health: hunt.save.health,
      ...(frame.input.stature?{contact:biteAt(frame,target)}:{})});
  } else emit(frame, {type: 'evaded', id});
  actor.mode = 'recover'; actor.until = tick + p.recoverTicks;
}

const firelit = ({input, e, terrain}: Frame) => !!input.fires?.some(f => rangeTo(e, f, terrain.radius).distance <= fireLight.hunterM);

/** An animal that hears the call and does not sense the hunter. Predators come to it,
 * herds move away from it: two ways of placing a prey where it is awaited. */
function lured(frame: Frame, target: Target) {
  const {hunt, terrain} = frame, {decoy} = hunt, {a, id, h, card} = target;
  if (!decoy) return false;
  const actor = hunt.actors[id], {tick} = hunt.save;
  const to = rangeTo(a, decoy, terrain.radius);
  const predator = target.protection === 'worthy' && (card.niche === 'stalker' || card.niche === 'alpha');
  // A gesture already begun, a flight or a mother with her young: nothing distracts them.
  if (actor && actor.mode !== 'circle' && actor.mode !== 'lost' || target.protection === 'young' ||
      to.distance > (predator ? lure.hearM : lure.herdM) * frame.air.sound || a.hunter && !predator) {
    delete decoy.drawn[id];
    return false;
  }
  // The trail of the hunter is dropped. An unhurt beast keeps no memory of it.
  if (actor) { if (actor.hp === target.full) delete hunt.actors[id]; else actor.mode = 'lost'; }
  decoy.drawn[id] = true;
  h.animals[target.index] = a;
  if (!predator) {
    a.activity = 'migrate';
    move(frame, target, to.bearing + Math.PI, lure.herdMps);
  } else if (to.distance > lure.crushM) {
    a.activity = 'hunt';
    move(frame, target, to.bearing, lure.stalkMps);
  } else {
    // It turns the device over, then breaks it.
    a.activity = 'rest'; a.heading = to.bearing;
    decoy.until = Math.min(decoy.until, tick + lure.crushTicks);
  }
  return true;
}

/** What the hound does to a beast: it corners one, and breaks the charge of any. It bites nobody to death. */
function hounded(frame: Frame, target: Target) {
  const {hunt, terrain, e} = frame, {input} = frame, {a, id, h, card, full} = target, {tick} = hunt.save, actor = hunt.actors[id];
  const beside: (HoundPresence & {by?: string})[] = [...input.hound ? [input.hound] : [], ...input.party ?? []];
  const leaves = () => { if (hunt.bayed?.id === id) hunt.bayed = null; return false; };
  if (!beside.length || target.protection !== 'worthy' || actor?.mode === 'held' || lift(frame, target) > giftTuning.fly.houndM) return leaves();
  const {bay, guard} = houndTuning, big = card.niche === 'alpha' ? 'alpha' as const : 'stalker' as const, far = (p: HoundPresence) => rangeTo(a, p.at, terrain.radius);
  if (actor && (actor.mode === 'tell' || actor.mode === 'charge')) for (const p of beside) {
    const to = far(p); if (!p.guards || to.distance > guard.reachM) continue;
    actor.mode = 'recover'; actor.until = tick + guard.staggerTicks; h.animals[target.index] = a; a.activity = 'hunt'; a.heading = to.bearing;
    emit(frame, {type: 'broken', id, harm: guard.harm[big], ...p.by && {by: p.by}});
    return true;
  }
  // A fresh wound, a charge or the hunter at arm's length matter more than who stands there.
  const holds = beside.find(p => p.bays === id && far(p).distance <= bay.reachM), fresh = actor && actor.hp < full && tick - actor.woundTick < bay.woundTicks;
  if (!holds || fresh || actor && actor.mode !== 'circle' && actor.mode !== 'lost' || rangeTo(a, e, terrain.radius).distance < bay.hunterM && detect(frame, target)) return leaves();
  const by = holds.by && {by: holds.by}, to = far(holds);
  if (actor) { if (actor.hp === full) delete hunt.actors[id]; else actor.mode = 'lost'; }
  if (hunt.bayed?.id !== id) { hunt.bayed = {id, tick}; emit(frame, {type: 'bayed', id, ...by}); }
  h.animals[target.index] = a; a.activity = 'hunt';
  if (card.niche !== 'stalker' && card.niche !== 'alpha') { a.activity = 'flee'; move(frame, target, to.bearing + Math.PI, bay.herdMps); return true; }
  a.heading = wrap(a.heading + Math.max(-.06, Math.min(.06, wrap(to.bearing - a.heading))));
  if ((tick - hunt.bayed.tick) % bay.snapTicks === bay.snapTicks - 1) emit(frame, {type: 'snapped', id, harm: bay.snap[big], ...by});
  return true;
}

/** The jaws close on the first grown predator that treads the circle. The young, the mothers and
 * the weak walk over it: the device reads its prey as the mask does. */
function snare(frame: Frame, target: Target) {
  const {hunt, terrain} = frame, {a, id, h, card, edge} = target, {tick} = hunt.save;
  if (!a.energy || !hunt.gadgets.length || Math.abs(lift(frame, target)) > giftTuning.slack || target.protection !== 'worthy' || hunt.actors[id]?.mode === 'held') return;
  const trap = hunt.gadgets.find(g => g.kind === 'trap' && !g.spent && !g.held && gadgetReady(g, tick) &&
    rangeTo(g, a, terrain.radius).distance <= gadgets.trap.reachM);
  if (!trap) return;
  const actor = engage(frame, target), {holdTicks, rivalHold, damage} = gadgets.trap;
  // The teeth wound, they never kill.
  const hurt = Math.min(actor.hp - 1, damage);
  actor.hp -= hurt; actor.woundTick = tick; trap.held = id;
  actor.mode = 'held'; actor.until = tick + Math.round(holdTicks[card.niche === 'alpha' ? 'alpha' : 'stalker'] * (edge ? rivalHold : 1));
  a.activity = 'hunt'; h.animals[target.index] = a;
  mark(hunt, target);
  emit(frame, {type: 'snared', id});
}
/** Held by the leg: it neither moves nor strikes until it is loose. */
function struggle(frame: Frame, target: Target, actor: ExoEncounter) {
  const {hunt} = frame, {tick} = hunt.save;
  target.h.animals[target.index] = target.a;
  actor.lastSeen = point(frame.e); actor.forget = tick + sense.memoryTicks;
  if (tick < actor.until) return;
  const spent = actor.hp <= target.full * wound.flightBelow && !actor.fled;
  actor.mode = spent ? 'flee' : 'circle'; actor.fled ||= spent;
  actor.until = tick + (spent ? wound.retreatTicks : predators[target.card.niche === 'alpha' ? 'alpha' : 'stalker'].circleTicks);
  emit(frame, {type: 'freed', id: target.id});
  if (spent) emit(frame, {type: 'flee', id: target.id});
}

/** It climbs, dives, digs or heals a little more, on every tick. */
function gifted(frame: Frame, target: Target) {
  const {hunt} = frame, {gift, id, a, full} = target, {tick} = hunt.save, actor = hunt.actors[id];
  if (!gift) return;
  if (gift !== 'regrow') {
    const mode = actor?.dragged || hunt.bayed?.id === id || hunt.decoy?.drawn[id] ? 'held' : actor?.mode === 'lost' ? undefined : actor?.mode, goal = giftGoal(gift, mode, a.activity), was = hunt.rise[id] ?? goal, now = giftStep(gift, was, goal, mode, 1 / clock.hz);
    hunt.rise[id] = now;
    if (actor && buried(was) !== buried(now)) emit(frame, {type: 'gift', id, state: buried(now) ? 'under' : 'out'});
    if (actor && was <= giftTuning.fly.reachM && now > giftTuning.fly.reachM) emit(frame, {type: 'gift', id, state: 'aloft'});
    return;
  }
  // An open wound, a fresh one or jaws around the leg keep the flesh from closing.
  const {waitTicks, awayTicks, share, cap} = giftTuning.regrow, most = Math.round(full * cap);
  if (!actor) return;
  if (actor.hp >= most || actor.bleed || actor.mode === 'held' || tick - actor.woundTick <= (actor.mode === 'flee' ? awayTicks : waitTicks)) { actor.mends = undefined; return; }
  if (!actor.mends) { actor.mends = true; emit(frame, {type: 'gift', id, state: 'mends'}); }
  if (!(tick % clock.hz)) actor.hp = Math.min(most, actor.hp + Math.round(full * share));
}

const DRAG = {mps: 9, stopM: 1.9};
/** An open wound weakens the beast and marks the ground. It never finishes it. */
function lose(frame: Frame, target: Target, actor: ExoEncounter) {
  const {hunt} = frame, {tick} = hunt.save, {bleed} = actor;
  if (!bleed) return;
  if (tick > bleed.until) { actor.bleed = undefined; return; }
  if (tick === bleed.from || (tick - bleed.from) % clock.hz) return;
  actor.hp = Math.max(1, actor.hp - bleed.each); mark(hunt, target);
}

/** A body lies in the open. Herds turn away from it, a predator comes to read it. Each one is read once. */
function warned(frame: Frame, target: Target) {
  const {hunt, input, terrain} = frame, {a, id, h, card} = target, {tick} = hunt.save, actor = hunt.actors[id], {found} = ritesTuning;
  if (!input.omens?.length || target.edge || actor && actor.mode !== 'lost') return false;
  const old = hunt.omened[id];
  let near = old && old.until > tick ? input.omens.find(o => o.id === old.omen) : undefined;
  if (!near) {
    // Looking around costs little, but not at every tick for every head.
    if ((tick + target.index) % 8) return false;
    near = input.omens.find(o => o.id !== old?.omen && rangeTo(a, o, terrain.radius).distance <= o.seenM * (o.seenM > found.scentM ? frame.air.sight : frame.air.scent));
    if (!near) return false;
    hunt.omened[id] = {omen: near.id, until: tick + Math.round(found.reactS * clock.hz)};
    emit(frame, {type: 'found', id, omen: near.id, fear: near.fear, hunter: a.hunter});
  }
  const to = rangeTo(a, near, terrain.radius), reads = target.protection === 'worthy' && (card.niche === 'stalker' || card.niche === 'alpha');
  h.animals[target.index] = a;
  if (!reads) { a.activity = 'flee'; if (to.distance < found.awayM) move(frame, target, to.bearing + Math.PI, found.herdMps); }
  else if (to.distance > found.inspectM) { a.activity = 'hunt'; move(frame, target, to.bearing, found.stalkMps); }
  else { a.activity = 'rest'; a.heading = to.bearing; }
  return true;
}

function react(frame: Frame, target: Target) {
  const {hunt, e} = frame;
  const {a, id, h, card, full} = target;
  if (!a.energy) return;
  const {tick} = hunt.save, caught = hunt.actors[id];
  if (caught?.bleed) lose(frame, target, caught);
  gifted(frame, target);
  if (caught?.dragged) {
    if (tick >= caught.dragged) caught.dragged = undefined;
    else { h.animals[target.index] = a; const to = rangeTo(a, e, frame.terrain.radius); if (to.distance > DRAG.stopM) move(frame, target, to.bearing, DRAG.mps); }
  }
  if (caught?.mode === 'held') return struggle(frame, target, caught);
  if (hunt.offering === id && !a.hunter && !frame.hurt && !frame.noise && !hunt.cloaked &&
    !caught?.bleed && !caught?.dragged && (caught?.hp ?? full) === full && e.motion < .55) {
    h.animals[target.index] = a;
    const to = rangeTo(a, e, frame.terrain.radius);
    a.activity = to.distance > 3.8 ? 'migrate' : 'graze';
    a.heading = to.bearing;
    if (to.distance > 3.8) move(frame, target, to.bearing, 2.85);
    return;
  }
  if (hounded(frame, target)) return;
  const sensed = detect(frame, target);
  if (!sensed && (lured(frame, target) || warned(frame, target))) return;
  const actor = sensed ? engage(frame, target) : hunt.actors[id];
  if (!actor || actor.mode === 'lost' && target.edge) {
    // It does not wait to be found. A fire still keeps it away.
    if (!target.edge || target.protection !== 'worthy' || frame.input.perched || firelit(frame)) return;
    if (actor && !lostLong(hunt, actor)) return;
    h.animals[target.index] = a; a.activity = 'hunt';
    move(frame, target, rangeTo(a, e, frame.terrain.radius).bearing, rivals.back.stalkMps);
    return;
  }
  if (sensed) {
    actor.lastSeen = point(e); actor.forget = Math.max(actor.forget, tick + sense.memoryTicks);
  } else if (tick >= actor.forget && actor.mode !== 'charge') {
    if (actor.hp === full) delete hunt.actors[id];
    else actor.mode = 'lost';
    return;
  }
  h.animals[target.index] = a;
  const {niche} = card;
  if (target.protection !== 'worthy' || (actor.mode === 'flee' && tick < actor.until)) {
    a.activity = 'flee';
    const profile = tuning.bestiary.species[niche];
    const speed = 'flightMps' in profile ? (actor.hp < full ? wound.limpMps : profile.flightMps) : wound.flightMps;
    move(frame, target, rangeTo(a, actor.lastSeen, frame.terrain.radius).bearing + Math.PI, speed);
  } else if ((niche === 'stalker' || niche === 'alpha') && actor.hp === full && actor.mode !== 'charge' && firelit(frame)) {
    // It keeps its distance and stops being a threat. Blood drawn first ends the truce.
    const away = rangeTo(a, e, frame.terrain.radius);
    a.activity = 'migrate';
    delete hunt.actors[id];
    if (away.distance < fireLight.awayM) move(frame, target, away.bearing + Math.PI, fireLight.retreatMps);
  } else if (niche === 'stalker' || niche === 'alpha') {
    a.activity = 'hunt';
    predator(frame, target, actor, niche);
  }
  const elapsed = tick - actor.woundTick;
  if (actor.hp < full && elapsed > 0 && elapsed <= wound.bleedTicks && elapsed % wound.markTicks === 0) mark(hunt, target);
}

/** A worthy beast that hears the challenge turns to face it. Fair to it: it knows who comes. */
function answer(frame: Frame, target: Target, reach: number) {
  const {a, card, id, protection} = target, {hunt} = frame;
  if (!a.energy || !reach || protection !== 'worthy' || card.niche !== 'stalker' && card.niche !== 'alpha' || hunt.actors[id]?.mode === 'held' || hunt.actors[id]?.mode === 'flee') return;
  if (rangeTo(a, frame.e, frame.terrain.radius).distance <= reach * frame.air.sound) engage(frame, target).challenged = true;
}

function scan(frame: Frame) {
  const {hunt, input, world} = frame;
  const hit = aimAt(frame, {...survey, range: survey.range * frame.air.sight, deep: true});
  if (!hit) return emit(frame, {type: 'refused', reason: 'target'});
  const {card, protection, id} = hit.target;
  const filed = fileExoSurvey(hunt.save.catalogue, world, card.niche, input.jd);
  hunt.save.catalogue = filed.catalogue;
  hunt.save.charge = Math.min(mask.charge, hunt.save.charge + filed.bonus * survey.chargePerPoint);
  emit(frame, {type: 'scan', id, card, protection, bonus: filed.bonus, completed: filed.completed});
  if (filed.status === 'full') emit(frame, {type: 'refused', reason: 'full'});
}

/** A core deep enough, within reach, of a world not cored yet, with room for the kit. */
export function exoCoreReady(hunt: ExoHunt, log: SpaceLog) {
  const site = field(log);
  if (!site || hunt.save.kits >= hunter.kits ||
      hunt.save.catalogue.some(s => sameExoWorld(s, site.world) && s.core)) return false;
  return digsOn(log.exoDigs,site.world.system,site.world.body).some(d=>d.depth>=survey.coreDepth&&
    rangeTo(site.e, d, site.body.radius).distance <= survey.coreRange);
}

export type ExoSight = {
  id: string; distance: number; known: boolean; card: ExoSpecies; protection: ExoProtection;
  hp: number; mode: Behaviour | null;
  /** Busy with the decoy. */
  drawn: boolean;
};
export type ExoThreat = {id: string; bearing: number; distance: number; mode: Behaviour};

/** What the mask reads now: the animal in the axis and the predators engaged,
 * bearings relative to the gaze. Same aim as the analysis; changes nothing. */
export function readExoSight(hunt: ExoHunt, log: SpaceLog, air: SenseAir = clearAir, rival?: RivalEdge): {sight?: ExoSight; threats: ExoThreat[]} {
  const site = field(log);
  if (!site) return {threats: []};
  const {e, body, world} = site;
  const frame: Frame = {hunt: {...hunt, actors: {}}, log: {...log}, input: {jd: 0, rival}, e, world, events: [], targets: [],
    terrain: makeTerrain(body, log.exoDigs, world.system, log.exoGalleries), noise: 0, hurt: false, air};
  prepare(frame, body, hunt);
  const threats: ExoThreat[] = [];
  for (const {id, a, protection} of frame.targets) {
    const mode = hunt.actors[id]?.mode;
    if (protection !== 'worthy' || !mode || mode === 'lost' || mode === 'flee') continue;
    const {bearing, distance} = rangeTo(e, a, body.radius);
    threats.push({id, mode, distance, bearing: wrap(bearing - e.heading)});
  }
  const hit = aimAt(frame, {...survey, range: survey.range * air.sight, deep: true});
  if (!hit) return {threats};
  const {id, card, protection, full} = hit.target;
  const known = !!hunt.save.catalogue.find(s => sameExoWorld(s, world))?.sightings.some(s => s.niche === card.niche);
  const actor = hunt.actors[id];
  return {threats, sight: {id, card, protection, known, distance: hit.distance,
    hp: (actor?.hp ?? full) / full, mode: actor?.mode ?? null, drawn: !!hunt.decoy?.drawn[id]}};
}

function core(frame: Frame) {
  const {hunt, world, log, input} = frame;
  if (!exoCoreReady(hunt, log)) return emit(frame, {type: 'refused', reason: 'core'});
  const filed = fileExoSurvey(hunt.save.catalogue, world, 'core', input.jd);
  if (filed.status !== 'new') return emit(frame, {type: 'refused', reason: filed.status === 'full' ? 'full' : 'core'});
  hunt.save.catalogue = filed.catalogue;
  hunt.save.kits = Math.min(hunter.kits, hunt.save.kits + survey.coreKits);
  emit(frame, {type: 'core'});
}

/** Thrown along the gaze, it stops at the first rise. The veil holds: nothing here is a blow. */
function toss({e, terrain}: Frame, metres: number) {
  let at = point(e);
  for (let d = 1; d <= metres; d++) {
    const next = travel(e, e.heading, d, terrain.radius);
    if (terrain.sample(next) > e.floor + aim.eyeM + 1 + .25 * d || blocked(terrain, next) ||
        rangeTo(next, e.ship!, terrain.radius).distance < aim.shipRadius) break;
    at = {lat: next.lat, lon: next.lon};
  }
  return at;
}
function throwDecoy(frame: Frame) {
  const {hunt} = frame, s = hunt.save, at = toss(frame, gadgetThrow(lure.throwM, frame.e.pitch, aim.eyeM));
  s.charge -= lure.charge; hunt.rechargeAt = s.tick + mask.rechargeDelay;
  hunt.nextDecoy = s.tick + lure.cooldownTicks;
  hunt.decoy = {...at, from: s.tick, until: s.tick + lure.lifeTicks, drawn: {}};
  emit(frame, {type: 'decoy', on: true});
}

/** Throw one, or take back the one at the hunter's feet. No honour in it, and no noise either. */
function throwGadget(frame: Frame, kind: GadgetKind) {
  const {hunt, e, terrain} = frame, {tick} = hunt.save, near = gadgetNear(hunt.gadgets, e, terrain.radius, kind);
  if (tick < hunt.nextThrow) return emit(frame, {type: 'refused', reason: 'busy'});
  if (near) {
    hunt.gadgets = hunt.gadgets.filter(g => g !== near); hunt.nextThrow = tick + gadgets.throwTicks;
    return emit(frame, {type: 'gadget', kind, state: 'taken'});
  }
  if (gadgetsLeft(hunt.gadgets, kind) < 1) return emit(frame, {type: 'refused', reason: kind});
  const at = toss(frame, gadgetThrow(gadgets[kind].throwM, e.pitch, aim.eyeM));
  hunt.gadgets.push({...at, kind, from: tick, held: null, spent: false, marks: {}});
  hunt.nextThrow = tick + gadgets.throwTicks;
  emit(frame, {type: 'gadget', kind, state: 'thrown'});
}
/** Arms what has landed, frees what lost its beast, listens to the fields. */
function tend(frame: Frame) {
  const {hunt, e, terrain, world, log} = frame, now = hunt.save.tick;
  if (!hunt.gadgets.length) return;
  for (const g of hunt.gadgets) {
    if (now === g.from + gadgets[g.kind].armTicks) emit(frame, {type: 'gadget', kind: g.kind, state: 'ready'});
    if (g.held && hunt.actors[g.held]?.mode !== 'held') { g.held = null; g.spent = true; }
    if (g.kind !== 'sensor' || !gadgetReady(g, now) || (now - g.from) % gadgets.sensor.everyTicks) continue;
    for (const {id, hunter: preys} of sweepField(log, world, g, terrain.radius, now)) emit(frame, {type: 'sensed', id, hunter: preys});
    for (const id of Object.keys(g.marks)) if (g.marks[id] <= now) delete g.marks[id];
  }
  // Left far behind, others wait in the rack of the shuttle.
  if (now % 40 === 0) hunt.gadgets = hunt.gadgets.filter(g => rangeTo(e, g, terrain.radius).distance <= gadgets.leaveM);
}

const hands = {emit, wounded, strike, engage, toss, aimAt, reveal, detect, refuse: (f: Frame, reason: Extract<Cue, {type: 'refused'}>['reason']) => emit(f, {type: 'refused', reason})};
/** What the devices of the gauntlet borrow from the rules of the hunt. */
export type Hands = typeof hands;

/** What leaves the hand with the weapon worn. */
const castOf = (kit?: ArmsKit) => ({...cast, ...kit?.main.thrown});
/** Where a shot that meets nothing comes down. */
function ahead({e, terrain}: Frame, far: number) {
  let at = point(e);
  for (let d = 1; d <= far; d++) {
    const next = travel(e, e.heading, d, terrain.radius);
    if (terrain.footing(next) > e.floor + aim.eyeM + d * Math.tan(e.pitch) + .5) break;
    at = {lat: next.lat, lon: next.lon};
  }
  return at;
}
/** The whole weight of the arm: silent, heavy, and the hand is empty afterwards. */
function throwSpear(frame: Frame, cast: ReturnType<typeof castOf>) {
  const {hunt, input} = frame, s = hunt.save;
  if (s.stamina < cast.cost) return emit(frame, {type: 'refused', reason: 'stamina'});
  s.stamina -= cast.cost; hunt.restUntil = s.tick + hunter.restTicks; hunt.nextShot = s.tick + cast.cooldown;
  const prey = aimAt(frame, cast,undefined,true);
  const far = Math.min(cast.fallM,input.mark??Infinity,input.intercept?.(cast.range,cast.halfArcDeg*rad,true)??Infinity);
  hunt.spear = {...prey ? point(prey.target.a) : ahead(frame, far), tick: s.tick};
  emit(frame, {type: 'throw'});
  if (!strike(frame, 'lance', cast)) emit(frame, {type: 'miss', weapon: 'lance'});
}

/** Why the trigger does not answer. Nothing is spent before every condition is met. */
function jammed({hunt, input, e}: Frame, w: Launcher) {
  const s = hunt.save;
  if (input.maskOn === false && (w.laser || w.charge && !w.bare && w.mount !== 'hand')) return 'mask' as const;
  if (w.still && e.motion > .05) return 'still' as const;
  if (stockLeft(hunt.stock, w) < 1) return 'ammo' as const;
  if (w.charge && s.charge < w.charge * (input.gear?.plasmaCharge ?? 1)) return 'charge' as const;
  if (w.cost && s.stamina < w.cost) return 'stamina' as const;
}
/** One pull of the trigger. `full`: how long it was held, 0 to 1. */
function pull(frame: Frame, slot: LauncherSlot, w: Launcher, full = 0, alt = false) {
  const {hunt, input} = frame, s = hunt.save, reason = jammed(frame, w);
  if (reason) return emit(frame, {type: 'refused', reason});
  if (w.charge) { s.charge = Math.max(0, s.charge - w.charge * (input.gear?.plasmaCharge ?? 1) * (1 + .6 * full)); hunt.rechargeAt = s.tick + mask.rechargeDelay; }
  if (w.cost) { s.stamina -= w.cost; hunt.restUntil = s.tick + hunter.restTicks; }
  hunt.nextShot = s.tick + w.cooldown;
  hunt.volley = {slot, id: w.id, left: Math.min(w.volley?.[0] ?? 1, stockLeft(hunt.stock, w)), next: s.tick, met: [], gain: 1 + (w.swell?.gain ?? 0) * full, ...alt && {alt}};
  fireOne(frame);
}
const shotOf = (v: Volley) => { const w = launcherOf(v.id)!, s = v.alt && farSecond(w); return s && 'shot' in s ? s.shot : w; };
/** The next shot of the pull, along the gaze of this very instant. */
function fireOne(frame: Frame) {
  const {hunt, e, terrain, input} = frame, v = hunt.volley, now = hunt.save.tick;
  if (!v || now < v.next) return;
  const w = shotOf(v), {range, halfArcDeg, noise} = w, family = familyOf(w), damage = Math.round(w.damage * v.gain);
  if (w.carry !== undefined) {
    const left = stockLeft(hunt.stock, w);
    hunt.stock[w.id] = {left: left - 1, at: left === w.carry ? now + (w.restock ?? 0) : hunt.stock[w.id].at};
  }
  hunt.fired = {slot: v.slot, id: w.id, tick: now};
  v.next = now + (w.volley?.[1] ?? 0); if (!--v.left) hunt.volley = null;
  const contact = aimAt(frame, w, w.spread ? v.met : undefined, true) ?? (w.spread ? aimAt(frame, w, undefined, true) : undefined);
  emit(frame, {type: v.slot === 'caster' ? 'plasma' : 'launch', by: w.id, blow: {range, halfArcDeg, damage}, ...noise < 20 && {quiet: true}, ...contact && {aim: contact.target.id}});
  if (w.blast) {
    // Lobbed at whoever is in the reticle, else where the gaze meets the ground.
    hunt.fuses.push({...contact ? point(contact.target.a) : toss(frame, gadgetThrow(range, e.pitch, aim.eyeM)), id: w.id, from: now, at: now + Math.round(((v.alt && (farSecond(w) as {fuse?: number}).fuse) || w.blast[1]) * clock.hz)});
    return;
  }
  const far = Math.min(range, input.mark ?? range, input.intercept?.(range,halfArcDeg*rad,true)??Infinity), end = contact ? point(contact.target.a) : ahead(frame, far);
  if (w.chain) {
    reveal(frame); frame.noise = noise;
    hunt.flight = {id: w.id, at: point(e), prey: contact?.target.id ?? null, to: end, hits: [], left: w.chain[0], since: now, next: now + leg(w, rangeTo(e, end, terrain.radius).distance), home: false};
    return;
  }
  const blow: Blow = {range, halfArcDeg, damage, noise, staggerTicks: w.staggerTicks, cleave: w.cleave, bleed: w.bleed, share: w.share}, met: string[] = [];
  const hit = contact && w.spread ? wounded(frame, family, blow, family, met, w.id, contact) : strike(frame, family, blow, family, w.id, met);
  if (!hit) emit(frame, {type: 'miss', weapon: family, by: w.id});
  v.met.push(...met);
  for (const id of met) grip(frame, id, w);
  if (contact && w.splash) burst(frame, contact.target.a, w.splash[0], {...blow, damage: Math.round(w.splash[1] * v.gain), staggerTicks: undefined, bleed: undefined, share: undefined}, w, met);
  if (w.fetch) hunt.shafts.push({...end, id: w.id, tick: now});
}
/** The other use of what is worn: thrown away or called back, a blow, or another shot. */
function second(frame: Frame, slot: 'main' | LauncherSlot) {
  const {hunt, input} = frame, s = hunt.save, {kit} = input;
  if (!kit) return emit(frame, {type: 'refused', reason: 'target'});
  if (slot === 'main') {
    if (hunt.spear) return recall(frame);
    const use = mainSecond(kit.main);
    if ('blow' in use) return swing(frame, 'second');
    return throwSpear(frame, castOf(kit));
  }
  const w = kit[slot], use = farSecond(w);
  if (recallable(w) && (hunt.flight?.id === w.id || hunt.shafts.some(p => p.id === w.id))) return recall(frame, w);
  if ('shot' in use) return pull(frame, slot, use.shot, 0, true);
  // Blades that are not in the hand cut nothing.
  if (stockLeft(hunt.stock, w) < 1) return emit(frame, {type: 'refused', reason: 'ammo'});
  if (s.stamina < use.blow.cost) return emit(frame, {type: 'refused', reason: 'stamina'});
  swing(frame, slot);
}
/** Something of the hunter's is out there, and this key calls it back: no barrel has to cool for that. */
function callable({hunt, input: {kit}}: Frame, action: ExoHuntAction) {
  if (!kit) return false;
  if (action === 'second:main') return !!hunt.spear;
  const w = action === 'second:caster' ? kit.caster : action === 'second:ranged' ? kit.ranged : undefined;
  return !!w && recallable(w) && (hunt.flight?.id === w.id || hunt.shafts.some(p => p.id === w.id));
}
/** A button of the bracelet: it tears itself loose and comes home, wounding nobody on the way. */
function recall(frame: Frame, w?: Launcher) {
  const {hunt, e, terrain} = frame, s = hunt.save, now = s.tick, {charge, mps} = recallTuning, far = (p: ExoPoint) => rangeTo(e, p, terrain.radius).distance;
  const idle = w ? hunt.flight?.home : hunt.spear!.home !== undefined;
  if (idle || hunt.tech.lost) return emit(frame, {type: 'refused', reason: idle ? 'busy' : 'mask'});
  if (s.charge < charge) return emit(frame, {type: 'refused', reason: 'charge'});
  if (!w) { hunt.spear = {...hunt.spear!, called: now, home: now + Math.max(8, Math.ceil(far(hunt.spear!) / mps * clock.hz))}; }
  else {
    const f = hunt.flight?.id === w.id ? hunt.flight : null, at = f ? along(f, now) : point(hunt.shafts.find(p => p.id === w.id)!);
    if (!f) hunt.shafts = hunt.shafts.filter(p => p.id !== w.id);
    hunt.flight = {id: w.id, at, prey: null, to: point(e), hits: f?.hits ?? [], left: 0, since: now, next: now + leg(w, far(at)), home: true};
  }
  s.charge -= charge; hunt.rechargeAt = now + mask.rechargeDelay;
  emit(frame, {type: 'recall', ...w && {by: w.id}});
}
/** Where a disc is between two bodies. Legs are short: a straight line will do. */
const along = (f: DiscFlight, now: number) => { const k = Math.min(1, Math.max(0, (now - f.since) / Math.max(1, f.next - f.since))); return {lat: f.at.lat + (f.to.lat - f.at.lat) * k, lon: f.at.lon + wrapDegrees(f.to.lon - f.at.lon) * k}; };
const wrapDegrees = (d: number) => ((d + 540) % 360) - 180;
const leg = (w: Launcher, metres: number) => Math.max(3, Math.ceil(metres / w.mps! * clock.hz));
/** Mesh, cords or ice: whoever is caught neither moves nor strikes. A death there is no duel. */
function grip(frame: Frame, id: string, w: Launcher) {
  const {hunt} = frame, actor = hunt.actors[id], target = frame.targets.find(t => t.id === id);
  if (!w.hold || !actor || !target?.a.energy || target.protection === 'young') return;
  const until = hunt.save.tick + Math.round(w.hold[target.card.niche === 'alpha' ? 1 : 0] * (target.edge ? flying.rivalHold : 1));
  actor.until = actor.mode === 'held' ? Math.max(actor.until, until) : until; actor.mode = 'held'; actor.dragged = undefined;
  target.h.animals[target.index] = target.a;
  emit(frame, {type: 'netted', id, by: w.id});
}
/** Everything grown around a point, except who already took the blow. */
function burst(frame: Frame, at: ExoPoint, radius: number, blow: Blow, w: Launcher, met: string[]) {
  const {e, terrain} = frame, family = familyOf(w);
  for (const target of frame.targets) {
    if (!(target.a.energy > 0) || target.protection === 'young' || met.includes(target.id) || Math.hypot(rangeTo(at, target.a, terrain.radius).distance, Math.max(0, lift(frame, target))) > radius) continue;
    wounded(frame, family, blow, family, met, w.id, {target, distance: rangeTo(e, target.a, terrain.radius).distance, apart: true});
    grip(frame, target.id, w);
  }
}
/** From body to body, then back to the hand. It reads its prey as the mask does. */
function glide(frame: Frame) {
  const {hunt, e, terrain} = frame, f = hunt.flight, now = hunt.save.tick;
  if (!f || now < f.next) return;
  const w = launcherOf(f.id)!, living = (t: Target) => t.a.energy > 0 && !f.hits.includes(t.id), family = familyOf(w);
  if (f.home) { hunt.flight = null; hunt.stock[f.id] = {left: w.carry!, at: now}; return emit(frame, {type: 'caught', by: f.id}); }
  const prey = frame.targets.find(t => t.id === f.prey && living(t)), at = prey ? point(prey.a) : f.to;
  if (prey) {
    wounded(frame, family, {range: w.range, halfArcDeg: w.halfArcDeg, damage: w.damage, noise: w.noise, bleed: w.bleed, staggerTicks: w.staggerTicks}, family, [], f.id, {target: prey, distance: rangeTo(e, prey.a, terrain.radius).distance, apart: true});
    f.hits.push(prey.id); f.left--;
  } else if (!f.hits.length) emit(frame, {type: 'miss', weapon: family, by: f.id});
  let next: Target | undefined, least = w.chain![1];
  if (f.hits.length && f.left > 0) for (const t of frame.targets) {
    const {distance} = rangeTo(at, t.a, terrain.radius);
    if (living(t) && t.protection === 'worthy' && distance <= least) { next = t; least = distance; }
  }
  if (!next && w.stray && !f.hits.length) { hunt.flight = null; hunt.shafts.push({...at, id: f.id, tick: now}); return emit(frame, {type: 'stuck', by: f.id}); }
  const to = next ? point(next.a) : point(e);
  Object.assign(f, {at, prey: next?.id ?? null, to, since: now, next: now + leg(w, rangeTo(at, to, terrain.radius).distance), home: !next});
}
/** What already left the hand goes on by itself. */
function fly(frame: Frame) {
  const {hunt, e, terrain} = frame, now = hunt.save.tick;
  if (hunt.volley) fireOne(frame);
  glide(frame);
  for (const f of hunt.fuses.filter(f => now >= f.at)) {
    const w = launcherOf(f.id)!, [radius] = w.blast!, near = rangeTo(e, f, terrain.radius).distance;
    emit(frame, {type: 'blast', by: w.id, at: point(f)});
    burst(frame, f, radius, {range: w.range, halfArcDeg: w.halfArcDeg, damage: w.damage, noise: w.noise, bleed: w.bleed}, w, []);
    if (!w.hold && near < radius * flying.selfShare) frame.harm = [...frame.harm ?? [], {id: 'blast', damage: flying.selfHarm}];
  }
  if (hunt.fuses.length) hunt.fuses = hunt.fuses.filter(f => now < f.at);
  // Taken back in passing; left far behind, others wait in the rack of the shuttle.
  if (hunt.shafts.length) hunt.shafts = hunt.shafts.filter(p => {
    const {distance} = rangeTo(e, p, terrain.radius);
    if (now - p.tick < cast.cooldown || distance > flying.pickM && distance < flying.leaveM) return true;
    hunt.stock[p.id].left++; emit(frame, {type: 'fetched', by: p.id});
    return false;
  });
  for (const [id, store] of Object.entries(hunt.stock)) {
    const w = launcherOf(id)!;
    if (w.restock && store.left < w.carry! && now >= store.at) { store.left++; store.at = now + w.restock; }
  }
}

function command(frame: Frame, action: ExoHuntAction) {
  const {hunt, input} = frame;
  if (action === 'plunge') return plunge(frame);
  const s = hunt.save;
  hunt.swell = null;
  // Asked for just before the arm is back: the next cut of the chain follows without a gap.
  if (action === 'blade' && hunt.blade?.arm === 'blade' && hunt.blade.phase === 'recovery' && hunt.blade.until - s.tick <= tuning.combo.bufferTicks && hunt.combo) { hunt.combo.queued = true; return; }
  if (s.tick < hunt.dodgeUntil || hunt.healUntil || hunt.guard ||
      (hunt.blade && !(action === 'dodge' && hunt.blade.phase === 'recovery')) ||
      (s.tick < hunt.nextShot && action !== 'dodge' && !callable(frame, action))) return emit(frame, {type: 'refused', reason: 'busy'});
  if (action === 'dodge') hunt.volley = null;
  // One arm carries the fan: it folds for whatever needs both.
  if (hunt.tech.shield !== null && !(action === 'blade' || action === 'plasma' || action === 'scan' || action === 'dodge' || action.startsWith('tech:'))) { hunt.tech.shield = null; emit(frame, {type: 'tech', kind: 'shield', state: 'off'}); }
  if (action.startsWith('tech:')) return runTech(frame, action.slice(5) as TechKind, hands);
  if (action.startsWith('second:')) return second(frame, action.slice(7) as 'main' | LauncherSlot);
  const slot = action === 'plasma' ? 'caster' : action === 'launch' ? 'ranged' : undefined, worn = slot && (input.kit?.[slot] ?? (slot === 'ranged' ? rangeds[0] : undefined));
  if (slot && worn) {
    const reason = jammed(frame, worn);
    if (reason) return emit(frame, {type: 'refused', reason});
    if (!worn.swell || input.draw !== slot) return pull(frame, slot, worn);
    hunt.swell = {slot, from: s.tick};
    return emit(frame, {type: 'swell', by: worn.id});
  }
  if (action === 'heal') {
    if (!s.kits || s.health === hunter.health && !input.body?.open) return emit(frame, {type: 'refused', reason: !s.kits ? 'kits' : 'healthy'});
    hunt.healUntil = s.tick + hunter.healTicks;
    reveal(frame);
    return emit(frame, {type: 'healStart'});
  }
  if (action === 'lance' && hunt.spear) return emit(frame, {type: 'refused', reason: 'spear'});
  if (action === 'lance' && (!input.kit || input.kit.main.thrown)) {
    const reach = armProfile('lance', input.kit), fly = castOf(input.kit);
    const near = Math.min(input.mark??Infinity,input.intercept?.(reach.range,reach.halfArcDeg*rad,false)??Infinity);
    if (near>reach.range&&!aimAt(frame,reach)) {
      const far = Math.min(input.mark??Infinity,input.intercept?.(fly.range,fly.halfArcDeg*rad,true)??Infinity);
      if(far<=fly.range||aimAt(frame,fly,undefined,true))return throwSpear(frame,fly);
    }
  }
  if (action === 'dodge' || action === 'blade' || action === 'heavy' || action === 'lance' || action === 'parry') {
    if (action === 'dodge' && s.tick < hunt.nextDodge) return emit(frame, {type: 'refused', reason: 'busy'});
    if (action !== 'dodge' && action !== 'parry') return swing(frame, action);
    const cost = action === 'dodge' ? hunter.dodgeCost : parry.cost;
    if (s.stamina < cost) return emit(frame, {type: 'refused', reason: 'stamina'});
    s.stamina -= cost; hunt.restUntil = s.tick + hunter.restTicks;
    if (action === 'dodge') {
      hunt.dodgeUntil = s.tick + hunter.dodgeTicks; hunt.nextDodge = s.tick + hunter.dodgeCooldown;
      return emit(frame, {type: 'dodge'});
    }
    hunt.guard = {until: s.tick + parry.window, free: s.tick + parry.window + parry.recovery};
    return emit(frame, {type: 'guard'});
  }
  if (action === 'core') return core(frame);
  if (action === 'trap' || action === 'sensor') return throwGadget(frame, action);
  if (input.maskOn === false) return emit(frame, {type: 'refused', reason: 'mask'});
  const load = plasma.charge * (input.gear?.plasmaCharge ?? 1);
  if (!s.charge || (action === 'plasma' && s.charge < load)) return emit(frame, {type: 'refused', reason: 'charge'});
  if (action === 'scan') return scan(frame);
  if (action === 'decoy') {
    if (s.tick < hunt.nextDecoy) return emit(frame, {type: 'refused', reason: 'decoy'});
    return s.charge < lure.charge ? emit(frame, {type: 'refused', reason: 'charge'}) : throwDecoy(frame);
  }
  if (action === 'plasma') {
    s.charge -= load;
    hunt.rechargeAt = s.tick + mask.rechargeDelay; hunt.nextShot = s.tick + plasma.cooldown;
    hunt.fired = {slot: 'caster', id: null, tick: s.tick};
    emit(frame, {type: 'plasma'});
    if (!strike(frame, 'plasma', plasma)) emit(frame, {type: 'miss', weapon: 'plasma'});
  }
}

function swing(frame: Frame, arm: ExoArm) {
  const {hunt, input} = frame, s = hunt.save, {cost, startup} = swingOf(arm, input.kit);
  if (s.stamina < cost) return emit(frame, {type: 'refused', reason: 'stamina'});
  s.stamina -= cost; hunt.restUntil = s.tick + hunter.restTicks;
  const finish = arm === 'blade' && spent(frame), link = arm === 'blade' && !finish && hunt.combo && s.tick <= hunt.combo.until ? hunt.combo.link : 0;
  hunt.combo = null;
  hunt.blade = {arm, phase: 'startup', until: s.tick + (finish ? tuning.finish.startup : Math.round(startup * tuning.combo.startup[link])), hit: false, ...arm === 'blade' && !finish && {link}, ...finish && {finish}};
  emit(frame, {type: 'blade', phase: 'startup', arm, ...link && {link}, ...finish && {finish: true}});
}
/** A beast in the axis that can no more, at arm's length. */
export const finishing = (sight: Pick<ExoSight, 'hp' | 'distance' | 'protection'> | undefined) => !!sight && sight.protection === 'worthy' && sight.hp > 0 && sight.hp <= tuning.finish.healthRatio && sight.distance <= tuning.finish.range;
function spent(frame: Frame): string | undefined {
  const hit = aimAt(frame, {range: tuning.finish.range, halfArcDeg: tuning.blade.halfArcDeg}), hp = hit && frame.hunt.actors[hit.target.id]?.hp;
  return hit && hp !== undefined && finishing({hp: hp / hit.target.full, distance: hit.distance, protection: hit.target.protection}) ? hit.target.id : undefined;
}
/** How long this phase of the swing lasts, for whoever draws it. */
export function swingTicks({arm, phase, link = 0, finish}: NonNullable<ExoHunt['blade']>, kit?: ArmsKit) {
  const n = finish ? tuning.finish[phase] : swingOf(arm, kit)[phase];
  return finish || arm !== 'blade' || phase === 'active' ? n : Math.round(n * tuning.combo[phase][link]);
}
/** The profile of this swing: the chain and the last blow change it. */
function cutOf({hunt, input}: Frame) {
  const {arm, link = 0, finish} = hunt.blade!, p = swingOf(arm, input.kit), {combo, finish: end} = tuning;
  if (finish) return {...p, damage: p.damage * end.damageFactor, range: Math.min(p.range, end.range + .4), startup: end.startup, active: end.active, recovery: end.recovery};
  return link || arm === 'blade' ? {...p, damage: Math.round(p.damage * combo.damage[link]), recovery: Math.round(p.recovery * combo.recovery[link])} : p;
}
/** The whole weight of a fall behind both blades: whatever stands where the hunter lands. */
function plunge(frame: Frame) {
  const {hunt, input} = frame, s = hunt.save, {cost} = leaping.plunge;
  if (s.stamina < cost) return emit(frame, {type: 'refused', reason: 'stamina'});
  s.stamina -= cost; hunt.restUntil = s.tick + hunter.restTicks;
  hunt.healUntil = 0; hunt.guard = null;
  hunt.blade = {arm: 'heavy', phase: 'active', until: s.tick + tuning.heavy.active, hit: true};
  emit(frame, {type: 'blade', phase: 'active', arm: 'heavy'});
  if (!strike(frame, 'blade', {...leaping.plunge, damage: plungeDamage(input.fallen ?? 0)})) emit(frame, {type: 'miss', weapon: 'blade'});
}

const cutAgain = (frame: Frame) => swing(frame, 'blade');
function advanceBlade(frame: Frame) {
  const {hunt} = frame;
  const swing = hunt.blade;
  if (!swing) return;
  const held = swing.arm === 'lance' || swing.arm === 'second', weapon = swing.arm === 'blade' || swing.arm === 'heavy' ? 'blade' as const : 'lance' as const;
  const {kit} = frame.input, profile = cutOf(frame);
  if (hunt.save.tick >= swing.until) {
    if (swing.phase === 'recovery') {
      const again = hunt.combo?.queued;
      hunt.blade = null;
      emit(frame, {type: 'blade', phase: 'idle', arm: swing.arm});
      if (again) cutAgain(frame);
      return;
    }
    if (swing.phase === 'active' && !swing.hit) emit(frame, {type: 'miss', weapon});
    if (swing.phase === 'active' && swing.link !== undefined) hunt.combo = {link: (swing.link + 1) % tuning.combo.damage.length, until: hunt.save.tick + profile.recovery + tuning.combo.linkTicks};
    swing.phase = swing.phase === 'startup' ? 'active' : 'recovery';
    swing.until += profile[swing.phase];
    const {range, halfArcDeg, damage} = profile;
    emit(frame, {type: 'blade', phase: swing.phase, arm: swing.arm, ...swing.link && {link: swing.link}, ...swing.finish && {finish: true}, ...(kit || swing.link || swing.finish) && swing.phase === 'active' && {blow: {range, halfArcDeg, damage}}});
  }
  if (swing.phase === 'active' && !swing.hit) swing.hit = strike(frame, weapon, profile, held ? kit?.main.family : undefined);
}

function support(frame: Frame, action: ExoHuntAction | null) {
  const {hunt, input, e} = frame;
  const s = hunt.save;
  if (hunt.healUntil) {
    if (frame.hurt || e.motion > 0) {
      // Once the clamps hold, getting up costs nothing.
      if (hunt.healUntil - s.tick > hunter.healTicks * (1 - careTuning.clampAt)) emit(frame, {type: 'healCancel'});
      hunt.healUntil = 0;
    } else {
      const at = s.tick - hunt.healUntil + hunter.healTicks, first = Math.round(hunter.heal * careTuning.needleShare);
      // The kit is spent when the needle goes in; the clamps give the rest, and hurt enough to be heard.
      if (at === Math.round(hunter.healTicks * careTuning.needleAt)) { s.kits--; s.health = Math.min(hunter.health, s.health + first); emit(frame, {type: 'needle'}); }
      if (clamping(hunt, s.tick)) { s.health = Math.min(hunter.health, s.health + hunter.heal - first); emit(frame, {type: 'healed'}); }
      if (s.tick >= hunt.healUntil) hunt.healUntil = 0;
    }
  }
  if (hunt.taking || input.harvest) {
    const interrupted = frame.hurt || !!action || !!hunt.blade || !!hunt.guard || !!hunt.healUntil || s.tick < hunt.dodgeUntil || s.tick < hunt.nextShot;
    const next = stepExoHarvest(s, hunt.taking, {
      at: {...frame.world, ...point(e)}, held: !!input.harvest, interrupted, jd: input.jd,
    });
    // Two tusks and a line of light: the skin comes away in half the time.
    if (next.taking && hunt.tech.flay) next.taking = {...next.taking, ticks: next.taking.ticks + techTuning.flayer.pace - 1};
    if (next.taking && !hunt.taking) emit(frame, {type: 'taking', id: next.taking.id});
    if (hunt.taking && !next.taking && !next.trophy) emit(frame, {type: 'interrupted', id: hunt.taking.id});
    if (next.trophy) emit(frame, {type: 'trophy', trophy: next.trophy});
    hunt.save = next.state; hunt.taking = next.taking;
    if (next.taking || next.trophy) reveal(frame);
  }
}

function tick(frame: Frame) {
  const {hunt, input} = frame;
  const now = ++hunt.save.tick;
  frame.hurt = false; frame.noise = 0;
  // The sphere of the banished veils without the mask.
  const pearl = now < hunt.tech.veilUntil;
  setCloak(frame, (pearl || !!input.cloak && input.maskOn !== false && hunt.save.charge > 0) &&
    now >= hunt.revealedUntil && !hunt.taking && !hunt.healUntil);
  const action = hunt.pending;
  hunt.pending = null;
  if (hunt.guard && now >= hunt.guard.free) hunt.guard = null;
  advanceBlade(frame);
  if (action) command(frame, action);
  else if (hunt.swell && input.draw !== hunt.swell.slot) {
    const {slot, from} = hunt.swell, w = input.kit?.[slot];
    hunt.swell = null; if (w) pull(frame, slot, w, swollen(w, now - from));
  }
  fly(frame);
  tendTech(frame, hands);
  if (!hunt.save.health) return;
  if (input.ram && !frame.rammed && aimAt(frame, input.ram)) { frame.rammed = true; strike(frame, 'blade', input.ram, 'blade', 'monture'); }
  if (hunt.decoy && now >= hunt.decoy.until) { hunt.decoy = null; emit(frame, {type: 'decoy', on: false}); }
  if (hunt.spear && now - hunt.spear.tick > cast.cooldown) {
    const {distance} = rangeTo(frame.e, hunt.spear, frame.terrain.radius);
    // Left far behind, another one waits in the rack of the shuttle.
    if (hunt.spear.home === undefined ? distance <= cast.pickM || distance > cast.leaveM : now >= hunt.spear.home) { hunt.spear = null; emit(frame, {type: 'spear'}); }
  }
  const cry = frame.dared ? undefined : input.taunt; frame.dared = true;
  if (cry) { frame.noise = Math.max(frame.noise, cry.noise); if (cry.shows) reveal(frame); }
  if (hunt.healUntil && clamping(hunt, now)) frame.noise = Math.max(frame.noise, careTuning.cryM);
  for (const target of frame.targets) {
    if (cry) answer(frame, target, cry.dare);
    // Held at arm's length, it no longer escapes the last blow.
    if (hunt.blade?.finish !== target.id || hunt.blade.phase === 'recovery') react(frame, target);
    snare(frame, target);
    if (!hunt.save.health) break;
  }
  tend(frame);
  for (const {id, damage: raw} of frame.harm ?? []) {
    // The air of a world wears the body down: no guard, no blow, and the cloak holds.
    if (id === 'climate') { hunt.save.health = Math.max(0, hunt.save.health - raw); continue; }
    if (now < hunt.dodgeUntil || !hunt.save.health) continue;
    // What is too heavy for the wrists is only softened; nothing turns a gas or a grip aside.
    const closed = raw >= parry.minHarm && guarded(frame);
    if (closed && raw <= parry.maxHarm) { turnAside(frame, id); continue; }
    const fan = !closed && raw >= parry.minHarm && id !== 'fall' && id !== 'mine' && behindShield(frame), left = fan ? shieldTakes(frame, hands, id, raw) : raw;
    if (!left) continue;
    const damage = Math.min(hunt.save.health, left * (input.gear?.harm ?? 1) * (closed ? parry.softened : 1));
    hunt.save.health -= damage; frame.hurt = true;
    reveal(frame);
    emit(frame, {type: 'hurt', id, damage, health: hunt.save.health});
  }
  frame.harm = undefined;
  support(frame, action);
  const s = hunt.save;
  if (now >= hunt.restUntil) s.stamina = Math.min(hunter.stamina, s.stamina + hunter.staminaPerSecond * (input.breath ?? 1) / clock.hz);
  if (hunt.cloaked && !pearl) {
    s.charge = Math.max(0, s.charge - mask.cloakPerSecond / clock.hz);
    hunt.rechargeAt = now + mask.rechargeDelay;
    if (!s.charge) reveal(frame);
  } else if (now >= hunt.rechargeAt) s.charge = Math.min(mask.charge, s.charge + mask.chargePerSecond * (input.gear?.recharge ?? 1) / clock.hz);
  while (hunt.tracks.length && now - hunt.tracks[0].tick >= wound.fadeTicks * frame.air.marks) hunt.tracks.shift();
}

function rescue(frame: Frame) {
  const {e, log, hunt, terrain} = frame;
  const ship = e.ship!;
  log.exo = {...e, ...ship, phase: 'landed', ship: null, onFoot: false, floor: terrain.sample(ship),
    motion: 0, pitch: 0, altitude: 0, alert: 0};
  hunt.save.health = hunter.rescueHealth;
  hunt.save.stamina = hunter.stamina;
  emit(frame, {type: 'defeat'});
  frame.hunt = createExoHunt(hunt.save);
}

/** Pure fixed-rate combat on the latest surface pose. Does not tick flight or
 * ecology. Adopt the returned log and hunt together. Inputs are never mutated;
 * only exo (rescue) and biosphere (motion/removal) can change in the log. */
export function stepExoHunt(old: ExoHunt, log: SpaceLog, input: ExoHuntInput, seconds: number): ExoHuntResult {
  const events: ExoHuntEvent[] = [];
  if (!Number.isFinite(seconds) || seconds <= 0 || !validHuntDate(input.jd) ||
      (input.wind !== undefined && !Number.isFinite(input.wind))) return {hunt: old, log, events};
  const site = field(log);
  if (!site) return {hunt: old.world ? createExoHunt(old.save) : old, log, events};
  const {e, body, world} = site;
  const start = old.world && sameExoWorld(old.world, world) ? old : createExoHunt(old.save);
  const units = start.units + Math.round(Math.min(clock.maxSeconds, seconds) * clock.unitsPerSecond);
  const steps = Math.floor(units / perTick);
  if (!Number.isSafeInteger(start.save.tick + steps)) return {hunt: old, log, events};
  const hunt: ExoHunt = {...start, world, rival: input.rival?.id ?? null, units: units % perTick, pending: start.pending ?? input.action ?? null};
  if (!input.harvest && hunt.taking) {
    events.push({type: 'interrupted', id: hunt.taking.id, tick: hunt.save.tick});
    hunt.taking = null;
  }
  if (!steps) return {hunt, log, events};
  hunt.save = {...start.save};
  hunt.actors = {}; hunt.tracks = [...start.tracks];
  hunt.blade = start.blade && {...start.blade};
  hunt.guard = start.guard && {...start.guard};
  hunt.combo = start.combo && {...start.combo}; hunt.omened = {...start.omened};
  hunt.decoy = start.decoy && {...start.decoy, drawn: {...start.decoy.drawn}};
  hunt.gadgets = cloneGadgets(start.gadgets); hunt.tech = cloneTech(start.tech);
  hunt.volley = start.volley && {...start.volley, met: [...start.volley.met]};
  hunt.flight = start.flight && {...start.flight, hits: [...start.flight.hits]};
  hunt.fuses = [...start.fuses]; hunt.shafts = [...start.shafts];
  hunt.stock = Object.fromEntries(Object.entries(start.stock).map(([id, s]) => [id, {...s}]));
  const terrain = makeTerrain(body, log.exoDigs, world.system, log.exoGalleries);
  const frame: Frame = {hunt, log: {...log}, world, input, e, terrain, targets: [], events, noise: 0, hurt: false, harm: input.harm, air: input.air ?? clearAir};
  prepare(frame, body, start);
  for (let n = 0; n < steps; n++) {
    tick(frame);
    if (!hunt.save.health) { rescue(frame); break; }
  }
  for (const {h, a} of frame.targets) {
    if (!a.energy) h.animals = h.animals.filter(resident => resident.energy > 0);
  }
  return {hunt: frame.hunt, log: frame.log, events};
}
