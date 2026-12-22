import {FIRST_HUNTER, HUNTERS} from './yautjaRoster';

/** Which hunter the player is. Looks only: no strength, no honour hangs on it. */
export const HUNTER_KEY = 'spee.exo.hunter';
export type HunterChoice = {version: 1; hunter: string};
export const validHunterChoice = (v: unknown): v is HunterChoice => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false;
  const c = v as HunterChoice;
  return Object.keys(c).length === 2 && c.version === 1 && HUNTERS.some(h => h.id === c.hunter);
};
type Store = Pick<Storage, 'getItem' | 'setItem'>;
function browserStore(): Store | null { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } }

/** Remembers the choice. What this version cannot read is kept as it is. */
export class HunterSession {
  id = FIRST_HUNTER;
  private locked = false;
  private failed = false;
  constructor(private readonly store: Store | null = browserStore()) {
    try {
      const raw = store?.getItem(HUNTER_KEY);
      if (!raw) return;
      const seen: unknown = JSON.parse(raw);
      if (validHunterChoice(seen)) this.id = seen.hunter; else this.locked = true;
    } catch { this.locked = true; }
  }
  get warning() { return this.locked ? 'Choix de chasseur illisible par cette version. Il est conservé ; ce choix ne sera pas enregistré.' : this.failed ? 'Choix de chasseur non enregistré.' : ''; }
  /** False when this hunter does not exist or already hunts. */
  choose(id: string) {
    if (id === this.id || !HUNTERS.some(h => h.id === id)) return false;
    this.id = id;
    if (this.locked) return true;
    try { this.store?.setItem(HUNTER_KEY, JSON.stringify({version: 1, hunter: id} satisfies HunterChoice)); this.failed = !this.store; } catch { this.failed = true; }
    return true;
  }
}
