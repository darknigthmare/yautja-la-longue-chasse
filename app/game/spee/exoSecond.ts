import data from './data/exoSecond.json';
import {armProfile, strides, type ArmProfile, type ArmsKit, type MainWeapon, type SwingStyle} from './exoArsenal';
import {casters, launcherOf, rangeds, type Launcher, type LauncherSlot} from './exoLaunchers';

/** What a weapon does besides its first use. The rules, the picture and the rack all read it here. */
type Words = {name: string; text: string; source: string};
type Change = {factors?: Partial<Record<string, number>>; set?: Partial<Record<string, unknown>>; drop?: readonly string[]};
export type SecondBlow = ArmProfile & Words & {style: SwingStyle};
/** A second use is one of three things: the weapon thrown away, a blow, or another shot. */
export type MainSecond = Words & ({throw: 1} | {blow: SecondBlow});
/** `fuse`: seconds before a charge laid at the feet bursts. */
export type FarSecond = Words & ({blow: SecondBlow} | {shot: Launcher; fuse?: number});
/** Everything that swings. A launcher held like a blade bears the name of its slot. */
export type SwingArm = 'blade' | 'heavy' | 'lance' | 'second' | LauncherSlot;

const whole = new Set(['startup', 'active', 'recovery', 'cost', 'damage', 'noise', 'charge', 'cooldown', 'staggerTicks']);
/** Pairs are a strength, then a time: only the hold of a net shortens both. */
function change<W extends object>(w: W, {factors = {}, set = {}, drop = []}: Change): W {
  const out = {...w} as Record<string, unknown>;
  for (const [key, k] of Object.entries(factors)) {
    const n = out[key];
    if (Array.isArray(n)) out[key] = key === 'hold' ? n.map(v => Math.round(v * k!)) : [Math.round(n[0] * k! * 10) / 10, ...n.slice(1)];
    else if (typeof n === 'number') out[key] = whole.has(key) ? Math.max(1, Math.round(n * k!)) : Math.round(n * k! * 100) / 100;
  }
  for (const key of drop) delete out[key];
  return Object.assign(out, set) as W;
}
const words = ({name, text, source}: Words): Words => ({name, text, source});

const helds = new Map<string, MainSecond>();
/** The second use of the weapon in the hands. */
export function mainSecond(m: MainWeapon): MainSecond {
  let v = helds.get(m.id);
  if (!v) {
    const {main} = data, c = m.thrown ? main.throw : m.style === 'lash' && m.drag ? main.crack : main[m.style as Exclude<SwingStyle, 'thrust'>];
    const {startup, active, recovery, cost, damage, range, halfArcDeg, noise, staggerTicks, cleave, surge, bleed, drag, share} = m;
    const bare = Object.fromEntries(Object.entries({startup, active, recovery, cost, damage, range, halfArcDeg, noise, staggerTicks, cleave, surge, bleed, drag, share}).filter(e => e[1] !== undefined)) as ArmProfile;
    v = 'throw' in c ? {...words(c), throw: 1} : {...words(c), blow: {...change(bare, c as Change), ...words(c), style: c.style as SwingStyle}};
    helds.set(m.id, v);
  }
  return v;
}

type Row = Words & {ids: readonly string[]; cut?: Omit<ArmProfile, 'damage'> & {style: SwingStyle; gain: number}; shot?: Change & {gather?: number; fuse?: number}};
const fars = new Map((data.far as unknown as Row[]).flatMap(row => row.ids.map(id => {
  const w = launcherOf(id)!;
  if (row.cut) {
    const {gain, ...blow} = row.cut;
    return [id, {...words(row), blow: {...blow, ...words(row), damage: Math.round(w.damage * gain), ...w.shot === 'disc' && w.bleed && {bleed: w.bleed}}} as FarSecond] as const;
  }
  const {gather, fuse, ...rest} = row.shot!, shot = change({...w, ...gather && {damage: w.damage * (w.volley?.[0] ?? 1) * gather}}, rest);
  return [id, {...words(row), shot: {...shot, damage: Math.round(shot.damage)}, fuse} as FarSecond] as const;
})));
/** The second use of what strikes from afar. Every launcher has one. */
export const farSecond = (w: Launcher) => fars.get(w.id)!;
export const everySecond = () => [...casters, ...rangeds].map(w => [w, farSecond(w)] as const);
/** A thrown disc or star answers the bracelet; what is made to stay in the body does not. */
export const recallable = (w: Launcher) => !!w.chain;
export const recallTuning = data.recall;

/** The blow of whatever swings. */
export function swingOf(arm: SwingArm, kit?: ArmsKit): ArmProfile & {style?: SwingStyle} {
  if (arm === 'second') { const s = kit && mainSecond(kit.main); if (s && 'blow' in s) return s.blow; return armProfile('lance', kit); }
  if (arm === 'caster' || arm === 'ranged') { const s = kit && farSecond(kit[arm]); if (s && 'blow' in s) return s.blow; return armProfile('blade', kit); }
  return arm === 'lance' ? {...armProfile(arm, kit), style: kit?.main.style} : armProfile(arm, kit);
}
/** The hunter steps in with the blow. */
export const steps = (arm: SwingArm, kit: ArmsKit) => arm === 'heavy' || arm === 'lance' && strides(kit.main) ||
  arm === 'second' && (({style, range}) => style === 'chop' || style === 'sweep' && range < 3.7 || style === 'punch')(swingOf(arm, kit));
