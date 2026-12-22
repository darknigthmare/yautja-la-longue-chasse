import {exoHuntBody, type ExoWorld} from './exoBestiary';
import {exoWorldOf} from './exoHuntSession';
import {makeTerrain, type ExoTerrain} from './exoTerrain';
import {
  RUIN_KEY, RUIN_RADIUS, chronicleOf, decipher, learnedSigns, newRuinRegister, nextRuin, readRuinRegister, readStela,
  ruinHere,   ruinVisit, ruinsNear, stelaAt, validRuinRegister, type RuinRegister, type RuinSite, type RuinWord,
} from './exoRuins';
import type {SpaceLog} from './space';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
/** One stela in front of the mask: what is understood, and what stays a sign. */
export type StelaText = {title: string; index: number; read: number; words: RuinWord[]; learned: number; completed: boolean};
/** Sites that the scene draws around the hunter. */
export type RuinScene = {sites: {site: RuinSite; read: readonly number[]}[]; reading?: {site: RuinSite; stela: number}};

/** A stone further than this is lost in the haze. */
const DRAW = 900;
const LEAVE = 5.5;

function browserStore(): Store | null {
  try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; }
}

/** The remains found on foot: where they stand, which stela is at hand and what the
 * hunter has read so far. Independent of the hunt register: no honour is earned here. */
export class ExoRuinSession {
  register: RuinRegister;
  private open?: {world: ExoWorld; site: RuinSite; stela: number; completed: boolean};
  private terrain?: {body: string; value: ExoTerrain};
  private locked = false;
  private failed = false;

  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null;
    try { raw = store?.getItem(RUIN_KEY) ?? null; } catch { this.failed = true; }
    const known = readRuinRegister(raw);
    this.locked = !known;
    this.register = known ?? newRuinRegister();
  }
  get warning() {
    return this.locked ? 'Relevés des vestiges illisibles par cette version. Ils sont conservés ; les nouvelles lectures ne seront pas enregistrées.'
      : this.failed ? 'Relevés des vestiges non enregistrés.' : '';
  }

  private ground(world: ExoWorld) {
    const key = world.system + '/' + world.body;
    if (this.terrain?.body !== key) this.terrain = {body: key, value: makeTerrain(exoHuntBody(world)!)};
    return this.terrain.value;
  }
  /** Stela at hand. The text closes by itself when the hunter walks away. */
  target(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e?.onFoot || e.underground) return;
    const terrain = this.ground(world), near = ruinsNear(world, e, RUIN_RADIUS + 4, terrain)[0];
    const stela = near && stelaAt(near.site, e, terrain.radius);
    return stela === undefined ? undefined : {world, site: near.site, stela, read: !!ruinVisit(this.register, world, near.site)?.read.includes(stela)};
  }
  get reading() { return !!this.open; }
  /** Opens the text of the stela at hand, or closes the open one. */
  read(log: SpaceLog, jd: number): 'new' | 'open' | 'closed' | null {
    if (this.open) { this.open = undefined; return 'closed'; }
    const at = this.target(log);
    if (!at) return null;
    const turn = readStela(this.register, at.world, at.site, at.stela, jd);
    this.register = turn.register;
    this.open = {world: at.world, site: at.site, stela: at.stela, completed: turn.completed};
    return turn.status === 'new' ? 'new' : 'open';
  }
  close() { this.open = undefined; }

  /** Everything that the scene needs, at frame rate. The site list is cached by the rules. */
  scene(log: SpaceLog): RuinScene {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e || e.altitude > 2500) return {sites: []};
    const terrain = this.ground(world);
    if (this.open && (!e.onFoot || stelaAt(this.open.site, e, terrain.radius, LEAVE) !== this.open.stela)) this.open = undefined;
    return {
      sites: ruinsNear(world, e, DRAW + e.altitude, terrain).slice(0, 3)
        .map(({site}) => ({site, read: ruinVisit(this.register, world, site)?.read ?? []})),
      reading: this.open && {site: this.open.site, stela: this.open.stela},
    };
  }

  /** Plain copy for the interface, at HUD rate. */
  readout(log: SpaceLog) {
    const world = exoWorldOf(log), e = log.exo;
    if (!world || !e || e.altitude > 2500) return null;
    const terrain = this.ground(world), next = nextRuin(this.register, world, e, terrain, e.altitude), at = this.target(log);
    let text: StelaText | null = null;
    if (this.open) {
      const visit = ruinVisit(this.register, world, this.open.site), learned = learnedSigns(this.register);
      const chronicle = chronicleOf(this.register, visit);
      text = {title: chronicle.title, index: this.open.stela, read: visit?.read.length ?? 0, learned,
        words: decipher(chronicle.lines[this.open.stela], learned), completed: this.open.completed};
    }
    const seen = next && ruinVisit(this.register, world, next.site);
    return {
      /** Drill, gallery and landing gear are refused here. */
      here: !!ruinHere(world, e, terrain),
      text, stela: at ? {read: at.read} : null, warning: this.warning,
      next: next ? {distance: next.distance, turn: next.bearing - e.heading, read: seen?.read.length ?? 0,
        inside: next.distance < RUIN_RADIUS + 3} : null,
    };
  }

  persist() {
    if (this.locked || !this.store) return !this.locked;
    try {
      const current = this.store.getItem(RUIN_KEY);
      if (current === null && !this.register.visits.length) return true;
      // Another tab may have written a register that this one cannot read.
      if (current !== null && !readRuinRegister(current)) { this.locked = true; return false; }
      const text = validRuinRegister(this.register) ? JSON.stringify(this.register) : null;
      if (text !== null && text !== current) this.store.setItem(RUIN_KEY, text);
      this.failed = text === null;
    } catch { this.failed = true; }
    return !this.failed;
  }
}
export type RuinReadout = NonNullable<ReturnType<ExoRuinSession['readout']>>;
