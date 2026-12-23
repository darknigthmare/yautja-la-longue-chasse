import data from './data/exoLaunchers.json';
import type {ExoPoint} from './exoTerrain';

/** Everything that strikes from afar: the energy weapon worn and what leaves the hand or a barrel. */
export type LauncherSlot = 'caster' | 'ranged';
export type Launcher = {
  id: string; name: string; text: string; source: string; tint: string;
  /** Where it is worn. A hand weapon rests at the hip or in the back between two shots. */
  mount: 'shoulder' | 'twin' | 'helmet' | 'wrist' | 'hand' | 'hip' | 'thigh' | 'belt' | 'back';
  shot: 'bolt' | 'beam' | 'disc' | 'star' | 'bolas' | 'arrow' | 'net' | 'spear' | 'grenade' | 'missile';
  damage: number; range: number; halfArcDeg: number; noise: number; cooldown: number;
  /** Charge of the mask, or breath, for one pull of the trigger. */
  charge?: number; cost?: number;
  /** Shots ready at once, then ticks to make another one. Without `restock`, only what comes back counts. */
  carry?: number; restock?: number;
  /** Shots per pull and ticks between two. The aim follows the eye the whole time. */
  volley?: readonly number[];
  /** Each shot of a pull looks for a body that the others have not touched. */
  spread?: 1;
  /** Held down, it loads: ticks to be full, and the extra harm of a full shot. */
  swell?: {ticks: number; gain: number};
  /** Metres around the contact, and the harm there. */
  splash?: readonly number[];
  /** Lobbed: metres of the blast, seconds before it. */
  blast?: readonly number[];
  /** Bodies on one line. */
  cleave?: number;
  bleed?: readonly number[]; share?: number; staggerTicks?: number;
  /** Ticks during which a stalker, then an alpha, cannot leave. */
  hold?: readonly number[];
  /** Bodies of one throw, and how far the next one may stand. It comes back afterwards. */
  chain?: readonly number[]; mps?: number;
  /** Stays in the ground when it meets nothing. Always, for shafts. */
  stray?: 1; fetch?: 1;
  /** Needs the red dots of the mask, does without them, needs both feet still, turning barrels. */
  laser?: 1; bare?: 1; still?: 1; turns?: 1;
};
export const flightTuning = data.flight;
export const casters = data.caster as readonly Launcher[];
export const rangeds = data.ranged as readonly Launcher[];
const every = new Map([...casters, ...rangeds].map(w => [w.id, w]));
export const launcherOf = (id: string) => every.get(id);
/** The trophy only knows held light and held weapons. */
export const familyOf = (w: Launcher) => w.charge === undefined ? 'lance' as const : 'plasma' as const;

/** Counts of a weapon that has been used on this walk. */
export type Stock = Record<string, {left: number; at: number}>;
export const stockLeft = (stock: Stock, w: Launcher) => w.carry === undefined ? Infinity : stock[w.id]?.left ?? w.carry;
/** A shaft or a star in the ground, a disc that waits to be called back. */
export type Shaft = ExoPoint & {id: string; tick: number};
/** A disc in the air: from where, towards whom, and when it gets there. `home`: the hand is next. */
export type DiscFlight = {id: string; at: ExoPoint; prey: string | null; to: ExoPoint; hits: string[]; left: number; since: number; next: number; home: boolean};
export type Volley = {slot: LauncherSlot; id: string; left: number; next: number; met: string[]; gain: number; /** The second use of the weapon. */ alt?: true};
export type Fuse = ExoPoint & {id: string; from: number; at: number};
/** How full a shot is, 0 to 1. */
export const swollen = (w: Launcher, ticks: number) => w.swell ? Math.min(1, Math.max(0, ticks) / w.swell.ticks) : 0;

const shots: Record<Launcher['shot'], string> = {bolt: 'Trait', beam: 'Rayon', disc: 'Disque', star: 'Étoile', bolas: 'Bolas', arrow: 'Arc', net: 'Filet', spear: 'Harpon', grenade: 'Bombe', missile: 'Missile'};
/** One word for a small button. */
export const launcherWord = (w: Launcher) => shots[w.shot];
