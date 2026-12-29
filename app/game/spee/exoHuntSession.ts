import type {Limb} from './exoCanopy';
import {bodyTuning, careWord, ExoBodySession, slotName, type CareKind} from './exoBody';
import type {MissionScene} from './exoMissionSession';
import type {LeapCue, LeapScene} from './exoLeapSession';
import type {MountScene} from './exoMountSession';
import type {HoundScene} from './exoHoundSession';
import {MonsterMotion} from './exoMonsters';
import {ecologyOf} from './exoLineages';
import type {RivalEdge} from './exoRivals';
import type {RivalMark} from './exoRivalSession';
import tuning from './data/exoHuntTuning.json';
import {makeTerrain, rangeTo, spatialHash, wrap, type ExoPoint} from './exoTerrain';
import exoIdentityData from './data/exoIdentity.json';
import {inStream} from './exoNaturalist';
import {seedOf} from './starCatalog';
import {exoHuntBody, exoSpecies, sameExoWorld, type ExoProtection, type ExoWorld} from './exoBestiary';
import {finishing, 
  createExoHunt, exoCoreReady, exoResidentControl, readExoSight, stepExoHunt,
  type ExoHunt, type ExoHuntInput, type ExoHuntAction, type ExoHuntEvent, type ExoSight,
} from './exoHunt';
import {EXO_HUNT_KEY, encodeExoHuntState, readExoHuntState, newExoHuntState} from './exoHuntState';
import {codeStanding, isFault, worldCode} from './exoHonor';
import {FirstOuting} from './exoFirstOuting';
import type {PartnerPose} from './exoPartySession';
import type {ExoRitesSession} from './exoRitesSession';
import {atTrophyWall, exoCarried, exoResidentId, exoTrophies, exoTrophyTarget, hangExoTrophies, type ExoTrophy} from './exoTrophies';
import type {ResidentControl} from './biosphere';
import type {GearEffects, Vein} from './exoGear';
import {launcherOf, launcherWord, stockLeft, swollen, type LauncherSlot} from './exoLaunchers';
import {kitOf, newLoadout, shortName, type ArmsKit} from './exoArsenal';
import {farSecond, mainSecond, recallable, steps} from './exoSecond';
import {HandlingState} from './exoHandling';
import {PresenceSession, presenceTuning} from './exoPresence';
import type {RuinScene} from './exoRuinSession';
import type {CampScene} from './exoCampSession';
import type {WildScene} from './exoWildSession';
import type {BannedScene} from './exoBannedSession';
import type {ArenaScene} from './exoArenaSession';
import type {WarScene} from './exoWarSession';
import type {HomeScene} from './exoHomeSession';
import type {ReserveScene} from './exoReserveSession';
import type {SpaceLog} from './space';
import type {Controls} from './simulation';
import {PrintBook, heatContrast, lensOf, nextVision, type ExoVision} from './exoVision';
import {exoWeather} from './exoWeather';
import {isFieldAction} from './exoField';
import {readTech, techOf, techTuning} from './exoTech';
import {readGadgets} from './exoGadgets';
import type {EventScene} from './exoEventSession';
import type {WrathScene} from './exoWrathSession';
import {airNote, clearAir, decoyTuning, senseAir, type SenseAir} from './exoSenses';

const {stream:streamTuning}=exoIdentityData;

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export type HuntNotice = {text: string; tone: 'plain' | 'good' | 'warn'; until: number};

/** What the hangar deck shows of the hunt. */
export type HangarTrophies = {carried: number; hung: number; near: boolean; sight?: ExoTrophy; notice: HuntNotice | null};

const HOLD = 3.4;
const refusal: Partial<Record<string, string>> = {
  charge: 'Charge du masque insuffisante', stamina: 'Souffle court', kits: 'Plus aucun soin',
  healthy: 'Aucune blessure', target: 'Aucune bête dans l’axe', full: 'Registre de chasse plein',
  core: 'Aucune carotte exploitable ici', decoy: 'Leurre en recharge', spear: 'Arme plantée au loin · Allez la reprendre',
  mask: 'Le masque guide cette arme · Remettez-le', still: 'Restez immobile pour tirer',
  tech: 'Plus rien de tel au bracelet · La navette en garde', bracelet: 'Bracelet détruit · Un autre attend à la navette',
  sample: 'Rien à prélever · Corps à vos pieds ou bête prise', voice: 'Aucune voix apprise ici · Analysez une bête',
  young: 'Des jeunes sont dans le souffle', crowd: 'Des habitants vivent ici', ship: 'La navette est trop près',
  anchor: 'Rien à accrocher dans l’axe', falcon: 'Le faucon se recharge', spoils: 'Un crâne vous revient ici · Prélevez-le d’abord',
  trap: 'Vos trois pièges sont posés · Reprenez-en un', sensor: 'Vos deux capteurs sont posés · Reprenez-en un',
};
/** Why a kill or a trophy brings no honour. Shown before striking, once analysed. */
export const protectionNote: Record<ExoProtection, string> = {
  young: 'Jeune · à laisser vivre', pregnant: 'Femelle gestante · aucun honneur',
  nursing: 'Mère allaitante · aucun honneur', helpless: 'Sans défense · aucun honneur', worthy: 'Proie digne',
};
export const styleNote: Record<string, string> = {
  duel: 'Affrontée de face', stalk: 'Approchée sans être vu', ordinary: 'Chasse',
  massacre: 'Massacre', pregnant: 'Gestante', nursing: 'Allaitante', helpless: 'Sans défense',
};

/** Steady local wind with a slow swing, so that an approach can be planned.
 * Radians, bearing towards which it blows. Same world and date, same wind. */
export function exoWind(w: ExoWorld, jd: number) {
  const base = spatialHash(seedOf(w.system), seedOf(w.body), 0, seedOf('spee-wind-v1')) * Math.PI * 2;
  return wrap(base + .8 * Math.sin(jd * 60));
}

export function exoWorldOf(log: SpaceLog | null | undefined): ExoWorld | undefined {
  const f = log?.interstellar, e = log?.exo;
  if (!f || !e) return;
  const world = {system: f.systemId, body: e.body};
  return exoHuntBody(world) ? world : undefined;
}

function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

const BARE = 'Visage nu · Reprenez le masque';
/** Joins the pure rules to the running expedition: one clock, one register, and a
 * queue of events that the sound and the scene consume once. Never draws. */
export class ExoHuntSession {
  hunt: ExoHunt;
  vision: ExoVision = 'bare';
  /** Steps of the animals, as walked since the hunter set foot here. */
  readonly steps = new PrintBook();
  private ground = '';
  /** Set by the expedition from the tools that the hunter wears. */
  gear?: GearEffects;
  /** Set by the expedition: the weapons that the hunter chose. */
  kit: ArmsKit = kitOf(newLoadout());
  /** Set by the expedition: the hunter's own fire and those of others. */
  fires?: readonly ExoPoint[];
  /** What this step alone produced: the plants that hunt read the weapons here. */
  turn: readonly ExoHuntEvent[] = [];
  /** What the weather lets through where the hunter stands. */
  air: SenseAir = clearAir;
  /** Set by the expedition: people live around. */
  crowd = false;
  /** Set by the expedition: the rites, the bench and the trophies worn. */
  rites?: ExoRitesSession;
  /** World whose code the mask has just said. */
  private told = '';
  /** The guided first hunt, for one who never took a trophy. */
  readonly outing: FirstOuting;
  /** The body, limb by limb. */
  readonly body: ExoBodySession;
  stature?:number;
  recoveryRate=1;
  /** Limbs of the trees around, as the view draws them. */
  limbs: readonly Limb[] = [];
  /** Set by the expedition: what this hunter closes a wound with. */
  kitOfCare: CareKind = 'field';
  /** The hunter walks in a river. */
  wading = false;
  private harm: {id: string; damage: number}[] = [];
  /** Set by the climate of the world. */
  breath = 1;
  /** What a column of animals around the hunter hides of them. */
  among: (air: SenseAir) => SenseAir = air => air;
  /** Last animal read in the axis, refreshed with the interface. */
  sight?: ExoSight;
  private veil = false;
  breakVeil(){
    if(this.veil||this.hunt.cloaked)this.say('Le terrain rompt le voile','warn');
    this.veil=false;this.hunt.cloaked=false;
  }
  /** Postures and the mask. */
  readonly presence = new PresenceSession();
  /** Set by the expedition: the veil of this hunter holds in water. */
  waterproof = false;
  private cry?: ExoHuntInput['taunt'];
  /** A broken field: no veil, no vision, and a charge that leaks. */
  jam = 0;
  leak = 0;
  private action?: ExoHuntAction;
  /** Set by the expedition: the trigger that the hunter still holds. */
  draw?: LauncherSlot;
  /** Distance of a foe in the axis that the rules of the fauna do not know. */
  mark?: number;
  intercept?: ExoHuntInput['intercept'];
  /** The enemy of this world: what it knows, then what is shown of it. */
  rival?: RivalEdge;
  known?: RivalMark;
  /** What the hands do between two blows. */
  readonly hands = new HandlingState();
  /** Gaits, blows and voices of the beasts, for the eye and the ear. */
  readonly monsters = new MonsterMotion();
  private dodge = {forward: -1, right: 0};
  private last = {forward: 0, right: 0};
  private events: ExoHuntEvent[] = [];
  private time = 0;
  private notice: HuntNotice | null = null;
  private unsaved = false;
  earnedAbroad?:()=>number;
  /** Bytes that this version cannot read are never replaced. */
  private locked = false;

  constructor(private readonly store: Store | null = browserStore(), body = new ExoBodySession(store)) {
    this.body = body;
    let raw: string | null = null;
    try { raw = store?.getItem(EXO_HUNT_KEY) ?? null; } catch { this.unsaved = true; }
    const slot = readExoHuntState(raw);
    this.locked = !('state' in slot);
    this.hunt = createExoHunt('state' in slot ? slot.state : undefined);
    this.outing = new FirstOuting(store, !('state' in slot) || exoTrophies(slot.state).length > 0);
  }

  get warning() {
    return this.locked ? 'Registre de chasse illisible par cette version. Il est conservé ; cette chasse ne sera pas enregistrée.'
      : this.unsaved ? 'Registre de chasse non enregistré.' : '';
  }

  private say(text: string, tone: HuntNotice['tone'] = 'plain') {
    this.notice = {text, tone, until: this.time + HOLD};
  }

  /** Edges. The rules decide whether the gesture is accepted on their next tick. */
  act(action: ExoHuntAction) {
    if(action==='tech:flayer'&&this.rites?.missing){this.say(this.rites.missing,'warn');return;}
    if (action === 'scan' && this.presence.faceless) { this.say(BARE, 'warn'); return; }
    this.action = action;
    if (action !== 'dodge') return;
    const {forward, right} = this.last;
    const size = Math.hypot(forward, right);
    this.dodge = size > .1 ? {forward: forward / size, right: right / size} : {forward: -1, right: 0};
  }
  get handsOccupied() {
    return !!this.action||!!this.hunt.blade||!!this.hunt.guard||!!this.hunt.healUntil||this.dodging;
  }
  lowerSight(){
    this.vision='bare';this.veil=false;this.hunt.cloaked=false;
  }
  updateMask(was?:boolean) {
    const active=!this.presence.faceless;
    if(!active)this.lowerSight();
    if(was!==undefined&&was!==active){
      this.events.push({type:'presence',state:active?'on':'off',tick:this.hunt.save.tick});
    }
  }
  /** The mask leaves the face, or comes back. Without it: no vision, no veil, no reading, and a shorter breath. */
  toggleMask() {
    // Both hands are needed.
    this.hands.free();
    const bare = this.presence.toggleMask(); if (bare) { this.vision = 'bare'; this.veil = false; }
    this.say(bare ? 'Visage nu · Ni vision, ni voile' : 'Masque repris', 'plain'); this.events.push({type: 'presence', state: bare ? 'off' : 'on', tick: this.hunt.save.tick});
  }
  /** Strikes the chosen posture, or drops it. */
  posture(next = false) { const p = next ? this.presence.next() : this.presence.chosen; if (next) this.say(p.name + ' · ' + p.text); else { if (p.id === 'blades') this.hands.free(); this.presence.strike(); } }
  /** Taught nothing more: this hunter knows the trade. */
  skipOuting() { this.outing.skip(); }
  toggleVeil() {
    if (this.presence.faceless) { this.say(BARE, 'warn'); return; }
    this.veil = !this.veil;
    if (this.veil && !this.hunt.save.charge) { this.veil = false; this.say(refusal.charge!, 'warn'); }
  }
  get thermal() { return this.vision === 'heat'; }
  /** Bare eye, heat, traces, relief, then the bare eye again. */
  cycleVision() {
    if (this.presence.faceless) { this.say(BARE, 'warn'); return; }
    this.vision = nextVision(this.vision);
    this.say(lensOf(this.vision)?.note ?? 'Vision nue');
  }

  /** A leap carries the body: the rules only grant the opening, not the distance. */
  controls(c: Controls, log: SpaceLog): Controls {
    this.last = {forward: c.forward, right: c.right};
    if (!log.exo?.onFoot) return c;
    // An open leg shortens every step, the leap aside included.
    const load=this.rites?.load(this.hunt.save.takes);
    const pace=Math.min(this.recoveryRate,this.body.effects.pace)*(load?.movementMultiplier??1);
    if(pace<1)c={...c,stride:pace};
    // The weight of the heavy cut carries the body into it, up to arm's length.
    const swing = this.hunt.blade;
    if (swing && steps(swing.arm, this.kit) && swing.phase !== 'recovery') return {...c, forward: (this.sight?.distance ?? 9) > tuning.heavy.stepUntilM ? 1 : 0, right: 0, sprint: true};
    // Behind the open fan the feet are slow. Under a body, nobody runs.
    if (this.hunt.save.tick >= this.hunt.dodgeUntil) return this.hunt.tech.shield === null ? this.rites?.carried ? {...c, sprint: false} : c : {...c, forward: c.forward * techTuning.shield.pace, right: c.right * techTuning.shield.pace, sprint: false};
    return {...c, ...this.dodge, sprint: true};
  }
  /** Fractional rule tick, to draw a gesture between two of them. */
  get now() { return this.hunt.save.tick + this.hunt.units * tuning.clock.hz / tuning.clock.unitsPerSecond; }
  control(log: SpaceLog): ResidentControl | undefined { return exoResidentControl(this.hunt, log); }

  trophy(log: SpaceLog) {
    if (this.rites?.pick) return;
    const world = log.exo?.onFoot && !log.exo.underground && exoWorldOf(log);
    return world ? exoTrophyTarget(this.hunt.save, {...world, lat: log.exo!.lat, lon: log.exo!.lon}, this.hunt.taking?.id) : undefined;
  }
  /** Wounds given by something that is not an animal. */
  suffer(harm: readonly {id: string; damage: number}[]) { if (harm.length) this.harm.push(...harm); }
  /** The arms or the legs are taken: no leap starts from there. */
  get tied() { const {save, blade, guard, healUntil, taking} = this.hunt; return this.dodging || !!guard || !!healUntil || !!taking || !!this.rites?.busy || !!blade && blade.phase !== 'recovery' || save.tick < this.hunt.nextShot; }
  /** Breath for a leap. False, with the reason on the mask, when it is short. */
  spend(cost: number, restTicks: number) {
    const {save} = this.hunt;
    if (save.stamina < cost) { this.say(refusal.stamina!, 'warn'); return false; }
    this.hunt = {...this.hunt, restUntil: Math.max(this.hunt.restUntil, save.tick + restTicks), save: {...save, stamina: save.stamina - cost}};
    return true;
  }
  get dodging() { return this.hunt.save.tick < this.hunt.dodgeUntil; }
  /** A specimen brings a dressing or some charge, never honour. */
  gain({kits = 0, charge = 0}: {kits?: number; charge?: number}) {
    const {save} = this.hunt;
    this.hunt = {...this.hunt, save: {...save, kits: Math.min(tuning.hunter.kits, save.kits + kits), charge: Math.min(tuning.mask.charge, save.charge + charge)}};
  }
  coreReady(log: SpaceLog) { return exoCoreReady(this.hunt, log); }

  /** Returns the log to adopt. Same object when nothing changed. */
  step(log: SpaceLog, jd: number, seconds: number, holding = false, perched = false, leap?: {high: number; thud?: number; fallen?: number}, mount?: Pick<ExoHuntInput, 'saddle' | 'ram' | 'hound' | 'party'>): SpaceLog {
    this.time += seconds;
    if (this.body.step(seconds)) this.say('Une entaille s’est refermée', 'good');
    if (!log.exo?.onFoot||this.presence.faceless) { this.vision = 'bare'; this.veil = false; }
    if (this.jam > .3) {
      if (this.veil || this.vision !== 'bare') this.say('Champ brisé · Voile et visions coupés', 'warn');
      this.vision = 'bare'; this.veil = false;
    }
    if (this.leak) this.hunt = {...this.hunt, save: {...this.hunt.save, charge: Math.max(0, this.hunt.save.charge - this.leak)}};
    const world = exoWorldOf(log);
    this.watch(log, world);
    this.air = world && log.exo ? senseAir(exoWeather(exoHuntBody(world)!, log.exo, log.interstellar!.time)) : clearAir;
    this.wading = !!world && !!log.exo?.onFoot && !log.exo.underground && inStream(log.exo, makeTerrain(exoHuntBody(world)!), 1);
    // Running water carries the scent away, and drowns the prints.
    if (this.wading) this.air = {...this.air, scent: Math.min(this.air.scent, streamTuning.scent), marks: Math.min(this.air.marks, streamTuning.scent)};
    this.air = this.among(this.air);
    // Water runs in the field and tears it: only the oldest device holds there.
    if (this.wading && this.veil && !this.waterproof) { this.veil = false; this.say('L’eau coupe le voile', 'warn'); this.events.push({type: 'presence', state: 'short', tick: this.hunt.save.tick}); }
    const said = this.presence.step(seconds, {onFoot: !!world && !!log.exo?.onFoot, broken: (log.exo?.motion ?? 0) > .05 || !!this.action || holding || perched || !!leap?.high || !!mount?.saddle || !!this.hunt.blade || !!this.hunt.guard || !!this.hunt.healUntil || this.hunt.save.tick < this.hunt.dodgeUntil});
    if (said) { this.cry = said; if (said.shows) this.veil = false; this.events.push({type: 'presence', state: said.id as 'roar', tick: this.hunt.save.tick}); }
    const input = {jd,stature:this.stature, body: this.body.effects, breath: this.breath * this.body.effects.breath * (this.presence.faceless ? presenceTuning.bareBreath : 1), maskOn: !this.presence.faceless, taunt: this.cry, action: this.action, cloak: this.veil, harvest: holding && !!this.trophy(log),
      wind: world && exoWind(world, jd), gear: this.gear && this.rites ?
        {...this.gear,steps:this.gear.steps*(this.rites.load(this.hunt.save.takes)?.noiseMultiplier??1)}:this.gear, kit: this.kit, draw: this.draw, fires: this.fires, crowd: this.crowd, harm: this.harm, air: this.air, perched, mark: this.mark, intercept:this.intercept, rival: this.rival, omens: this.rites?.omens(log, this.hunt), awe: this.rites?.awe, insight: this.rites?.insight, ...leap, ...mount};
    this.action = undefined;
    const turn = stepExoHunt(this.hunt, log, input, seconds);
    if (turn.hunt.save.tick !== this.hunt.save.tick || !world) { this.harm = []; this.cry = undefined; }
    this.turn = turn.events;
    this.hunt = turn.hunt;
    for (const event of turn.events) this.read(event);
    this.events.push(...turn.events);
    if (world && log.exo?.onFoot) this.events.push(...this.hands.step(seconds, {now: this.hunt.save.tick, hunt: this.hunt, kit: this.kit, events: turn.events, moving: log.exo.motion > .05,
      alert: this.hunt.cloaked || !!leap?.high || !!mount?.saddle || perched || Object.values(this.hunt.actors).some(a => a.mode !== 'lost' && a.mode !== 'flee')}));
    else this.hands.reset();
    // The code of a world is said once, on the first step outside.
    if (!log.exo?.onFoot || !world) this.told = '';
    else if (this.told !== world.system + '/' + world.body) {
      this.told = world.system + '/' + world.body;
      if (!this.notice && !codeStanding(this.hunt.save, world).held) { const c = worldCode(world); this.say('Code de ce monde · ' + c.name); }
    }
    if (world) this.outing.step({onFoot: !!log.exo?.onFoot, armed: !!this.hands.kept || !!this.hunt.blade, actors: this.hunt.actors, events: turn.events});
    if (this.events.length > 64) this.events.splice(0, this.events.length - 64);
    return turn.log;
  }

  /** Records footprints on the rule clock. A new world starts with a clean ground. */
  private watch(log: SpaceLog, world?: ExoWorld) {
    const e = log.exo, {tick} = this.hunt.save, place = world ? world.system + '/' + world.body : '';
    if (place !== this.ground || !e?.onFoot) { this.ground = place; this.steps.clear(); }
    if (!world || !e?.onFoot || e.underground || tick < this.steps.waiting) return;
    this.steps.keep = this.gear?.prints ?? 1;
    const {radius} = exoHuntBody(world)!;
    const walkers = (log.biosphere?.regions ?? []).filter(h => h.system === world.system && h.body === world.body)
      .flatMap(h => h.animals.map(a => [exoResidentId(h, a.seed), a] as const));
    this.steps.note(tick, e, walkers, (a, b) => rangeTo(a, b, radius).distance);
  }

  /** Why the hand is empty: in the air, in the ground, or still being made. */
  private empty() {
    const {hunt, kit: {ranged}} = this;
    return hunt.flight ? 'Le disque revient' : hunt.shafts.length ? 'Projectiles au sol · Allez les reprendre' : ranged.name + ' · Réserve en préparation';
  }
  private read(event: ExoHuntEvent) {
    switch (event.type) {
      case 'tech': {
        const {name} = techOf(event.kind), {kind, state} = event;
        if (kind === 'destruct') this.say(state === 'used' ? 'Compte à rebours lancé · Éloignez-vous' : 'Compte à rebours arrêté', state === 'used' ? 'warn' : 'good');
        else if (isFieldAction(kind)) this.say(name + (state === 'off' ? ' · Fin' : state === 'taken' ? ' · Repli' : kind==='jammer' ? ' · Balayage perturbé à 12 m' : kind==='relay' ? ' · Restez à moins de 4 m' : ' · Activé'));
        else if (kind === 'drone') this.say(state === 'used' ? 'Faucon en vol · Il marque ce qui vit' : state === 'off' ? 'Faucon rappelé' : 'Faucon rentré à l’épaule');
        else if (kind === 'sift') this.say(state === 'used' ? 'Puits planté · Restez à côté' : this.hunt.save.charge >= tuning.mask.charge ? 'Masque rechargé' : 'Puits replié', state === 'used' ? 'plain' : 'good');
        else if (kind === 'snare') this.say('Chaînes serrées · Elles brûlent', 'good');
        else if (kind === 'shard') this.say('Aiguilles plantées · Souffle coupé', 'good');
        else if (kind === 'sampler') this.say(state === 'used' ? 'Prélèvement injecté · Le masque suit cette espèce' : 'Le prélèvement n’agit plus', state === 'used' ? 'good' : 'plain');
        else if (kind === 'mimic') this.say('Votre masque rend la voix volée', 'good');
        else if (kind === 'pearl') this.say(state === 'used' ? 'Voile de la bille' : 'La bille est grillée', state === 'used' ? 'good' : 'warn');
        else if (kind === 'flayer') this.say(state === 'used' ? 'Outil de dépouille en main' : 'Outil de dépouille rangé');
        else if (kind === 'shrine') { if (state !== 'ready') this.say(state === 'used' ? 'L’autel descend près de vous' : 'L’autel repart', state === 'used' ? 'good' : 'plain'); }
        else if (kind === 'keel') break;
        else if (state === 'used' && (kind === 'noose' || kind === 'beacon')) this.say(kind === 'noose' ? 'Collet tendu · Laissez-le s’armer' : 'Balise plantée · Le masque la voit');
        else if (state === 'ready') this.say(name + (kind === 'noose' ? ' · Prêt' : ' · Armée'), 'good');
        else if (state === 'taken') this.say(name + ' · Reprise');
        else if (state === 'off' && kind === 'laser') this.say(name + ' · Éteinte');
        break;
      }
      case 'burst': if (event.kind !== 'shock') this.say(event.kind === 'mine' ? 'Mine déclenchée' : 'Plus rien ne reste ici', 'plain'); break;
      case 'blocked': this.say(event.held ? 'Coup arrêté' : 'Bouclier enfoncé · Souffle court', event.held ? 'good' : 'warn'); break;
      case 'melt': this.say(this.hunt.tech.melted.some(m => m.lat === event.at.lat && m.lon === event.at.lon) ? 'Le liquide efface tout · Votre odeur aussi' : 'Le liquide ronge la bête', 'good'); break;
      case 'refused': {
        const text = event.reason === 'ammo' ? this.empty() : refusal[event.reason];
        if (text) this.say(text, 'warn');
        break;
      }
      case 'cloak': if (!event.on && !this.hunt.save.charge) this.veil = false; break;
      case 'scan':
        this.say(event.completed ? 'Quatre espèces relevées · Monde recensé'
          : event.bonus ? event.card.name + ' · Premier relevé' : event.card.name + ' · ' + protectionNote[event.protection],
          event.bonus ? 'good' : 'plain');
        break;
      case 'feint': this.say('Feinte · Attendez la vraie charge', 'warn'); break;
      case 'parried': this.say('Coup paré · Ripostez', 'good'); break;
      case 'recall': this.say((event.by ? launcherOf(event.by)!.name : this.kit.main.name) + ' · Rappel par le bracelet'); break;
      case 'spear': this.say(this.kit.main.name + ' · En main', 'good'); break;
      case 'decoy': if (!event.on || !this.hunt.decoy?.voice) this.say(event.on ? 'Leurre posé · Il attire les prédateurs' : 'Leurre éteint'); break;
      case 'gadget': {
        const trap = event.kind === 'trap';
        if (event.state === 'taken') this.say(trap ? 'Piège repris' : 'Capteur repris');
        else if (event.state === 'ready') this.say(trap ? 'Piège armé' : 'Capteur en veille', 'good');
        break;
      }
      case 'snared': this.say('Piège refermé · Une bête est prise', 'good'); break;
      case 'freed': this.say('La bête s’est dégagée', 'warn'); break;
      case 'gift': {
        const text = {under: 'La bête s’enfouit · Restez immobile ou frappez lourd', mends: 'Ses plaies se ferment · Ne lui laissez pas de répit', raged: 'La bête revient, plus dure', aloft: '', out: ''}[event.state];
        if (text) this.say(text, 'warn'); break;
      }
      case 'netted': this.say('Proie immobilisée · Elle se débat', 'good'); break;
      case 'caught': this.say(launcherOf(event.by)!.name + ' · En main', 'good'); break;
      case 'stuck': this.say(launcherOf(event.by)!.name + ' · Plantée, à reprendre', 'warn'); break;
      case 'fetched': this.say('Projectile repris'); break;
      case 'sensed': if (event.hunter) this.say((event.by ? 'Faucon' : 'Capteur') + ' · Un prédateur entre dans le champ', 'warn'); break;
      case 'core': this.say('Carotte analysée · Un soin composé', 'good'); break;
      case 'hurt': {
        if(event.contact==='leftEye'||event.contact==='rightEye')break;
        const w=this.body.hurt(event.id,event.damage,event.tick,event.contact);
        if(w)this.say(slotName(w.slot)+' · '+bodyTuning.severity[w.severity],'warn');
        break;
      }
      case 'healStart': this.hands.free(); break;
      case 'healed': this.body.mend(); this.say('Plaies pincées', 'good'); break;
      case 'taking': this.notice = null; break;
      case 'healCancel': this.say('Soin interrompu', 'warn'); break;
      case 'interrupted': this.say('Prélèvement interrompu', 'warn'); break;
      case 'fall':
        this.say(event.take.value ? 'Proie abattue · Rejoindre le corps' : styleNote[event.take.style] + (isFault(event.take) ? ' · Aucun honneur · Les anciens l’apprendront' : ' · Aucun honneur dans cette mort'),
          event.take.value ? 'good' : 'warn');
        break;
      case 'finished': this.say('Coup de grâce', 'good'); break;
      case 'found': if (event.fear > 4) this.say(event.hunter ? 'Un prédateur vient lire le corps' : 'La harde a trouvé le corps · La peur gagne'); break;
      case 'trophy': {
        const {save} = this.hunt, code = codeStanding(save, event.trophy), before = codeStanding({...save, takes: save.takes.map(t => t.id === event.trophy.id ? {...t, takenJd: null} : t)}, event.trophy);
        this.say('Trophée prélevé · Honneur +' + event.trophy.value + (code.held && !before.held ? ' · Code tenu : ' + worldCode(event.trophy).name : ''), 'good'); break;
      }
      case 'defeat':
        this.veil = false; this.vision = 'bare'; this.body.mend();
        this.say('Blessure grave · Ramené à la navette. Trophées conservés.', 'warn');
        break;
    }
  }

  /** Read-only rank projection. Local trophies remain the sole source
   * of the saved wildlife honour and the trials of the Council. */
  get standing(){
    const save=this.hunt.save;
    const credit=this.earnedAbroad?.()??0;
    return credit?{...save,honor:save.honor+credit}:save;
  }
  /** Trophies wait for the hunter to carry them to the wall. Nothing hangs by itself. */
  hang(at: {x: number; z: number}, jd: number) {
    if (!atTrophyWall(at)) return false;
    const count = exoCarried(this.hunt.save).length, save = hangExoTrophies(this.hunt.save, jd);
    if (save === this.hunt.save) return false;
    this.hunt = {...this.hunt, save};
    this.say((count > 1 ? count + ' trophées rejoignent' : 'Le trophée rejoint') + ' le mur · Honneur ' + this.standing.honor, 'good');
    return true;
  }
  /** Word from another part of the expedition, on the same line of the mask. */
  tell(text: string, good: boolean) { this.say(text, good ? 'good' : 'warn'); }
  /** The ship looks after a hunter who kept a word: dressings and wounds, never honour. */
  refit(text: string) {
    this.hunt = {...this.hunt, save: {...this.hunt.save, kits: tuning.hunter.kits, health: tuning.hunter.health}};
    this.body.mend(); this.say(text, 'good');
  }
  /** Someone tracked by a beast neither rests nor talks. */
  hunted(log: SpaceLog) { return readExoSight(this.hunt, log).threats.length > 0; }
  get veiled() { return this.veil; }
  get fullHealth() { return this.rested.health; }
  private get rested() { return {health: tuning.hunter.health, stamina: tuning.hunter.stamina, charge: tuning.mask.charge}; }
  /** `kits` that a halt would still add count as a reason to stop. */
  whole(kits: number) {
    const {save} = this.hunt, full = this.rested;
    return save.health >= full.health && save.stamina >= full.stamina && save.charge >= full.charge && !this.body.effects.open && (!kits || save.kits >= tuning.hunter.kits);
  }
  get fitForDuty(){
    const s=this.hunt.save;
    return s.health>=tuning.hunter.health&&s.kits>=tuning.hunter.kits&&!this.body.effects.open;
  }
  sleepAboard(){
    const {stamina,charge}=this.rested;
    this.hunt={...this.hunt,save:{...this.hunt.save,stamina,charge}};
  }
  /** A watch by a fire. Honour never changes here. */
  rest(kits: number) {
    this.body.mend();
    const {save} = this.hunt;
    this.hunt = {...this.hunt, save: {...save, ...this.rested, kits: Math.min(tuning.hunter.kits, save.kits + kits)}};
  }
  /** The hangar has no rule tick: its notices follow the time on deck. */
  aboard(dt: number) { this.time += dt; if (this.notice && this.time > this.notice.until) this.notice = null; }
  gallery(at: {x: number; z: number}, sight?: ExoTrophy): HangarTrophies {
    const {save} = this.hunt, carried = exoCarried(save).length;
    return {carried, hung: exoTrophies(save).length - carried, near: atTrophyWall(at), sight, notice: this.notice};
  }

  /** Once per drawn frame, with what just happened. */
  follow(log: SpaceLog, events: readonly ExoHuntEvent[], dt: number) {
    const world = exoWorldOf(log); if (!world) return this.monsters.reset();
    this.monsters.update(world, ecologyOf(world, exoHuntBody(world)!.biome), log, this.hunt, events, dt);
  }
  drain() { const events = this.events; this.events = []; return events; }

  /** Transient gestures do not survive a load, the register does. */
  reset() {
    this.hunt = createExoHunt(this.hunt.save);
    this.action = undefined; this.harm = []; this.turn = []; this.events = []; this.notice = null; this.veil = false; this.vision = 'bare'; this.presence.reset(); this.cry = undefined;
    this.steps.clear(); this.monsters.reset(); this.hands.reset();
  }
  /** Arms that swing want feet on the ground; a barrel does not, nor does the bracelet. */
  airborneShot(action: string) {
    if (action === 'second:main') return !!this.hunt.spear;
    const w = this.kit[action === 'second:caster' ? 'caster' : 'ranged'];
    return 'shot' in farSecond(w) || recallable(w) && (!!this.hunt.flight || this.hunt.shafts.some(p => p.id === w.id));
  }
  /** Takes the next weapon in hand, or puts it away. */
  swapHands() {
    const slot = this.hands.cycle(this.kit);
    this.say(slot ? this.kit[slot].name + ' · En main' : 'Mains libres');
  }

  persist() {
    this.body.persist();
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(EXO_HUNT_KEY);
      // Even at tick zero the infirmary can spend or supply a kit. A visit
      // with no change of any kind must leave the register untouched.
      if (current === null && !this.hunt.save.tick &&
          JSON.stringify(this.hunt.save) === JSON.stringify(newExoHuntState())) return true;
      const text = encodeExoHuntState(this.hunt.save, current);
      if (text !== null && text !== current) this.store.setItem(EXO_HUNT_KEY, text);
      this.unsaved = text === null;
    } catch { this.unsaved = true; }
    return !this.unsaved;
  }

  /** The nearest thing to pick up again, and how many lie around. */
  private shaft(log: SpaceLog, world?: ExoWorld) {
    if (!world || !log.exo || !this.hunt.shafts.length) return null;
    const {radius} = exoHuntBody(world)!, all = this.hunt.shafts.map(s => rangeTo(log.exo!, s, radius)).sort((a, b) => a.distance - b.distance);
    return {count: all.length, distance: all[0].distance, turn: wrap(all[0].bearing - log.exo.heading)};
  }
  /** Something of the hunter is still out there: no other weapon until it is back. */
  get away() { return !!this.hunt.spear || !!this.hunt.flight || !!this.hunt.volley || this.hunt.fuses.length > 0; }

  /** Plain copy for the interface, at HUD rate. */
  readout(log: SpaceLog, jd: number) {
    const {save, taking, healUntil} = this.hunt;
    const world = exoWorldOf(log), target = this.trophy(log);
    const seen = readExoSight(this.hunt, log, this.air, this.rival);
    this.sight = seen.sight;
    const contrast = this.thermal && seen.sight && world && log.exo
      ? heatContrast(seen.sight.card.thermalDeltaK, exoWeather(exoHuntBody(world)!, log.exo, log.interstellar!.time).fall) : undefined;
    const {hz} = tuning.clock;
    return {
      ...seen, health: save.health, stamina: save.stamina, charge: save.charge, kits: save.kits, honor: this.standing.honor,
      gesture: this.hunt.blade?.phase ?? (this.hunt.guard ? save.tick < this.hunt.guard.until ? 'guard' : 'open' : undefined) ?? (this.hunt.swell ? 'swell' : this.hunt.fired && save.tick - this.hunt.fired.tick < 14 ? 'shot' : undefined),
      outing: this.outing.readout, presence: this.presence.readout(), veil: this.veil, cloaked: this.hunt.cloaked, thermal: this.thermal, vision: this.vision, contrast,
      wounds: this.body.register.wounds.map(w => ({slot: w.slot, name: slotName(w.slot), severity: w.severity})),
      healing: healUntil ? 1 - (healUntil - save.tick) / tuning.hunter.healTicks : 0, treatment: healUntil ? careWord(this.kitOfCare, 1 - (healUntil - save.tick) / tuning.hunter.healTicks) : null,
      trophy: target ? {value: target.value, progress: (taking?.ticks ?? 0) / tuning.trophy.holdTicks} : null,
      core: this.coreReady(log), warning: this.warning, load: (this.kit.caster.charge ?? 0) * (this.gear?.plasmaCharge ?? 1),
      caster: {name: this.kit.caster.name, left: Number.isFinite(stockLeft(this.hunt.stock, this.kit.caster)) ? stockLeft(this.hunt.stock, this.kit.caster) : null, swells: !!this.kit.caster.swell},
      ranged: {name: this.kit.ranged.name, short: launcherWord(this.kit.ranged), left: stockLeft(this.hunt.stock, this.kit.ranged), carry: this.kit.ranged.carry ?? 1, away: !!this.hunt.flight, swells: !!this.kit.ranged.swell},
      swell: this.hunt.swell ? swollen(this.kit[this.hunt.swell.slot], save.tick - this.hunt.swell.from) : 0,
      shaft: this.shaft(log, world),
      wind: world && log.exo ? wrap(exoWind(world, jd) - log.exo.heading) : 0,
      hurt: seen.threats.length > 0 || save.health < tuning.hunter.health,
      air: airNote(this.air), decoy: {ready: save.tick >= this.hunt.nextDecoy && save.charge >= decoyTuning.charge, left: this.hunt.decoy ? (this.hunt.decoy.until - save.tick) / (this.hunt.decoy.until - this.hunt.decoy.from) : 0},
      gadgets: world && log.exo ? readGadgets(this.hunt.gadgets, log, world, log.exo, exoHuntBody(world)!.radius, save.tick, this.hunt.tech.falcon, this.hunt.tech.trail) : null,
      tech: world && log.exo ? readTech(this.hunt.tech, save.tick, hz, log.exo, exoHuntBody(world)!.radius, save.charge) : null,
      trail: world && this.hunt.tech.trail ? exoSpecies(world, this.hunt.tech.trail.niche)?.name ?? null : null,
      rival: seen.sight && seen.sight.id === this.known?.id ? this.known : null,
      arm: this.hunt.blade?.arm, link: this.hunt.blade?.link ?? 0, finish: finishing(seen.sight), riposte: save.tick < this.hunt.riposteUntil,
      weapon: {name: this.kit.main.name, short: shortName(this.kit.main), thrown: !!this.kit.main.thrown},
      spear: this.hunt.spear && world && log.exo ? (({distance, bearing}) => ({distance, turn: wrap(bearing - log.exo!.heading)}))(rangeTo(log.exo, this.hunt.spear, exoHuntBody(world)!.radius)) : null,
      hands: {slot: this.hands.hand, kept: this.hands.kept, idle: this.hands.idle ? (this.hands.idle.slot ?? 'bare') + this.hands.idle.turn : null, care: this.hands.care?.kind ?? null},
      seconds: {main: this.hunt.spear ? 'Rappel' : mainSecond(this.kit.main).name, caster: farSecond(this.kit.caster).name,
        ranged: recallable(this.kit.ranged) && (this.hunt.flight || this.hunt.shafts.some(p => p.id === this.kit.ranged.id)) ? 'Rappel' : farSecond(this.kit.ranged).name},
      notice: this.notice && this.notice.until > this.time ? this.notice : null,
      left: world ? save.takes.filter(t => t.value > 0 && t.takenJd === null && sameExoWorld(t, world)).length : 0,
      second: save.tick / hz,
    };
  }
}
/** What the scene consumes once per drawn frame. */
export type HuntScene = {trail?:ReturnType<typeof import('./trailHost').trailScene>;field?:ReturnType<typeof import('./fieldSurvey').surveyStatus>;racetrack?:import('./mountedRace').TimeTrial;companion?:import('./BaySession').BayPose; party?: PartnerPose[]; reserve?: ReserveScene | null; arena?: ArenaScene | null; /** A battle of the clan war, and whose banners stand there. */ clash?: WarScene | null; home?: HomeScene | null; wrath?: WrathScene | null; /** The lid of the wrist computer is up. */ wrist?: boolean; mounts?: MountScene; hounds?: HoundScene; banned?: BannedScene | null; wild?: WildScene; leap?: LeapScene | null; /** The tree the leap key would climb. */ tree?: Limb; leapt?: readonly LeapCue[]; session: ExoHuntSession; events: ExoHuntEvent[]; ruins?: RuinScene; veins?: Vein[]; camp?: CampScene; mission?: MissionScene | null; event?: EventScene | null};
export type HuntReadout = ReturnType<ExoHuntSession['readout']>;
