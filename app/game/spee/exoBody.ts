import data from './data/exoBody.json';

/** Wounds of the hunter, limb by limb. An open one weighs on what the limb does; once closed it leaves a scar, never a penalty. Rules only. */
export type BodySlot = keyof typeof data.slots;
export type BodyWound = {slot: BodySlot; severity: 1 | 2; /** Time since the blow, in seconds. */ age: number};
export type BodyRegister = {version: 1; wounds: BodyWound[]; scars: Record<BodySlot, number>};
/** 1 when nothing hurts. `pace` for the legs, `reach` for the strength of a blow, `breath` for the return of breath. */
export type BodyEffects = {pace: number; reach: number; breath: number; open: number};
export const BODY_KEY = 'spee.exo.body';
export const bodyTuning = data;
export const bodySlots = Object.keys(data.slots) as BodySlot[];
/** What the hands are doing, for the mask to say. */
export type CareKind = keyof typeof data.words;
export const careWord = (kit: CareKind, k: number) => (data.words[kit] as [number, string][]).findLast(([at]) => k >= at)![1];
export const slotName = (s: BodySlot) => data.slots[s];
export const newBody = (): BodyRegister => ({version: 1, wounds: [], scars: {leftArm: 0, rightArm: 0, leftLeg: 0, rightLeg: 0, torso: 0}});

/** Limb that a blow opens. A fall breaks on the legs; the rest is dealt out by the blow itself, so that a replay gives the same body. */
export function struck(id: string, tick: number): BodySlot {
  let h = tick * 2654435761 >>> 0; for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0; h = (h ^ h >>> 15) >>> 0;
  return id === 'fall' ? h % 2 ? 'leftLeg' : 'rightLeg' : bodySlots[h % bodySlots.length];
}
/** A blow too light to open the hide changes nothing: same object. */
export function openWound(b: BodyRegister, slot: BodySlot, damage: number): BodyRegister {
  if (damage < data.wound.light) return b;
  const had = b.wounds.find(w => w.slot === slot), severity = had || damage >= data.wound.grave ? 2 : 1;
  return {...b, wounds: [...b.wounds.filter(w => w !== had), {slot, severity, age: 0}]};
}
const scarred = (b: BodyRegister, gone: readonly BodyWound[]): BodyRegister => {
  const scars = {...b.scars}; for (const w of gone) scars[w.slot] = Math.min(data.wound.scarMax, scars[w.slot] + 1);
  return {...b, wounds: b.wounds.filter(w => !gone.includes(w)), scars};
};
/** The clamps, or a night by the fire, close everything. */
export const closeWounds = (b: BodyRegister) => b.wounds.length ? scarred(b, b.wounds) : b;
/** The hide of a hunter knits by itself, but only small cuts. */
export function ageWounds(b: BodyRegister, dt: number): BodyRegister {
  if (!b.wounds.length || !(dt > 0)) return b;
  const next = {...b, wounds: b.wounds.map(w => ({...w, age: w.age + dt}))}, shut = next.wounds.filter(w => w.severity === 1 && w.age >= data.wound.closeSeconds);
  return shut.length ? scarred(next, shut) : next;
}
const worst = (b: BodyRegister, slots: readonly BodySlot[]) => b.wounds.reduce((n, w) => slots.includes(w.slot) ? Math.max(n, w.severity) : n, 0);
export function bodyEffects(b: BodyRegister): BodyEffects {
  const w = data.wound;
  return {pace: w.pace[worst(b, ['leftLeg', 'rightLeg'])], reach: w.reach[worst(b, ['leftArm', 'rightArm'])], breath: w.breath[worst(b, ['torso'])], open: b.wounds.length};
}
/** Where the hands go first: the worst wound, then the latest. */
export const careSlot = (b: BodyRegister): BodySlot => b.wounds.reduce<BodyWound | undefined>((a, w) => !a || w.severity > a.severity || w.severity === a.severity && w.age < a.age ? w : a, undefined)?.slot ?? 'leftLeg';

const keys = (v: unknown, fields: readonly string[]) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
export function validBody(value: unknown): value is BodyRegister {
  const b = value as BodyRegister;
  return keys(b, ['version', 'wounds', 'scars']) && b.version === 1 && keys(b.scars, bodySlots) && bodySlots.every(s => Number.isInteger(b.scars[s]) && b.scars[s] >= 0 && b.scars[s] <= data.wound.scarMax) &&
    Array.isArray(b.wounds) && b.wounds.length <= bodySlots.length && new Set(b.wounds.map(w => w?.slot)).size === b.wounds.length &&
    b.wounds.every(w => keys(w, ['slot', 'severity', 'age']) && bodySlots.includes(w.slot) && (w.severity === 1 || w.severity === 2) && Number.isFinite(w.age) && w.age >= 0);
}
export function readBody(raw: string | null): BodyRegister | null {
  if (raw === null) return newBody();
  try { const v = JSON.parse(raw); return validBody(v) ? v : null; } catch { return null; }
}

type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }
/** The body of the hunter through the hunts. An unreadable slot is kept as it is. */
export class ExoBodySession {
  private host?:{body:BodyRegister};
  private standalone:BodyRegister;
  private readonly legacyLocked:boolean;
  private failed=false;
  get locked(){return !this.host&&this.legacyLocked;}
  legacyCopy(){return this.legacyLocked?undefined:structuredClone(this.standalone);}
  get register(){return this.host?.body??this.standalone;}
  set register(next:BodyRegister){if(this.host)this.host.body=next;else this.standalone=next;}
  private derived?:{body:BodyRegister;effects:BodyEffects};
  get effects(){
    if(this.derived?.body!==this.register)this.derived={body:this.register,effects:bodyEffects(this.register)};
    return this.derived.effects;
  }
  bind(p:{body:BodyRegister}){this.host=p;this.failed=false;}
  constructor(private readonly store: Store | null = browserStore()) {
    let raw: string | null = null; try { raw = store?.getItem(BODY_KEY) ?? null; } catch { this.failed = true; }
    const read = readBody(raw); this.legacyLocked = !read; this.standalone = read ?? newBody();
  }
  get warning() { return this.locked ? 'Registre du corps illisible par cette version ; il est conservé.' : this.failed ? 'Registre du corps non enregistré.' : ''; }
  private adopt(next: BodyRegister) { if (next === this.register) return false; this.register = next; return true; }
  /** Returns the limb just opened, for the mask to name. */
  hurt(id: string, damage: number, tick: number,contact?:BodySlot) {
    const slot = contact??struck(id, tick); return this.adopt(openWound(this.register, slot, damage)) ? this.register.wounds.at(-1)! : undefined;
  }
  mend() { return this.adopt(closeWounds(this.register)); }
  step(dt: number) { const n = this.register.wounds.length; this.adopt(ageWounds(this.register, dt)); return this.register.wounds.length < n; }
  persist() { if (this.host||this.locked || !this.store) return; if (!this.register.wounds.length && bodySlots.every(s => !this.register.scars[s])) return; try { this.store.setItem(BODY_KEY, JSON.stringify(this.register)); this.failed = false; } catch { this.failed = true; } }
}
