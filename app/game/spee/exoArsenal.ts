import data from './data/exoArsenal.json';
import tuning from './data/exoHuntTuning.json';

/** Every weapon the hunter may carry on distant worlds: one in the hands, one set on the wrists. */
export const ARSENAL_KEY = 'spee.exo.arsenal';
export type SwingStyle = 'thrust' | 'sweep' | 'spin' | 'chop' | 'lash' | 'stab' | 'punch';
/** One blow, as the rules of the hunt read it. Ticks, metres, degrees. */
export type ArmProfile = {
  startup: number; active: number; recovery: number; cost: number; damage: number; range: number; halfArcDeg: number; noise: number;
  staggerTicks?: number;
  /** Bodies that one swing may cut. Absent: one. */
  cleave?: number;
  /** Extra harm per other body touched by the same swing. */
  surge?: number;
  /** Harm per second, then for how many ticks. It weakens and never finishes. */
  bleed?: readonly number[];
  /** Ticks during which a wounded beast is dragged towards the hunter. */
  drag?: number;
  /** Never less than this share of an unhurt body. */
  share?: number;
};
export type MainWeapon = ArmProfile & {
  id: string; name: string; style: SwingStyle; text: string; source: string;
  /** Leaves the hand when the prey is out of reach. */
  thrown?: {damage: number; range: number};
  /** What the trophy remembers. Absent: a held weapon. */
  family?: 'blade' | 'plasma';
  /** Both hands, collapsible, fixed on the forearm, gives light. */
  two?: 1; folds?: 1; arm?: 1; glow?: 1;
};
export type WristSet = {id: string; name: string; build: 'twin' | 'single'; text: string; source: string;
  factors: Partial<Record<'startup' | 'recovery' | 'cost' | 'damage' | 'range' | 'noise', number>>};
export type Loadout = {version: 1; main: string; wrist: string};
/** The two weapons worn, resolved. */
export type ArmsKit = {main: MainWeapon; wrist: WristSet};

export const mains = data.main as readonly MainWeapon[];
export const wrists = data.wrist as readonly WristSet[];
export const newLoadout = (): Loadout => ({version: 1, main: mains[0].id, wrist: wrists[0].id});
const kinds: Record<SwingStyle, string> = {thrust: 'Lance', sweep: 'Lame', spin: 'Glaive', chop: 'Lourde', lash: 'Fouet', stab: 'Dague', punch: 'Poing'};
/** One word for a small button. */
export const shortName = (m: MainWeapon) => kinds[m.style];
/** Slow and short: the hunter steps in with the blow, or the prey would be gone. */
export const strides = (m: MainWeapon) => m.style === 'chop' || m.style === 'spin' || m.style === 'punch' && m.range < 4;
const mainOf = (id: string) => mains.find(m => m.id === id), wristOf = (id: string) => wrists.find(w => w.id === id);
export const validLoadout = (v: unknown): v is Loadout => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const l = v as Loadout;
  return Object.keys(l).length === 3 && l.version === 1 && !!mainOf(l.main) && !!wristOf(l.wrist);
};
export const kitOf = (l: Loadout): ArmsKit => ({main: mainOf(l.main) ?? mains[0], wrist: wristOf(l.wrist) ?? wrists[0]});

/** The blow of an arm with what is worn. Without a kit, the first weapons of the hunter. */
export function armProfile(arm: 'blade' | 'heavy' | 'lance', kit?: ArmsKit): ArmProfile {
  if (arm === 'lance') return kit?.main ?? mains[0];
  const base = tuning[arm], f = kit?.wrist.factors;
  if (!f) return base;
  const of = (key: keyof WristSet['factors'], round = true) => { const n = base[key] * (f[key] ?? 1); return round ? Math.round(n) : Math.round(n * 100) / 100; };
  return {...base, startup: of('startup'), recovery: of('recovery'), cost: of('cost'), damage: of('damage'), range: of('range', false), noise: of('noise')};
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }

/** Remembers the choice. What this version cannot read is kept as it is. */
export class ArsenalSession {
  loadout = newLoadout();
  kit = kitOf(this.loadout);
  private locked = false;
  private failed = false;
  constructor(private readonly store: Store | null = browserStore()) {
    try {
      const raw = store?.getItem(ARSENAL_KEY);
      if (!raw) return;
      const seen: unknown = JSON.parse(raw);
      if (validLoadout(seen)) { this.loadout = seen; this.kit = kitOf(seen); } else this.locked = true;
    } catch { this.locked = true; }
  }
  get warning() { return this.locked ? 'Choix d’armes illisible par cette version. Il est conservé ; ce choix ne sera pas enregistré.' : this.failed ? 'Choix d’armes non enregistré.' : ''; }
  /** False when the weapon does not exist or is already worn. */
  choose(slot: 'main' | 'wrist', id: string) {
    const next = {...this.loadout, [slot]: id};
    if (this.loadout[slot] === id || !validLoadout(next)) return false;
    this.loadout = next; this.kit = kitOf(next);
    if (this.locked) return true;
    try { this.store?.setItem(ARSENAL_KEY, JSON.stringify(next)); this.failed = !this.store; } catch { this.failed = true; }
    return true;
  }
}
