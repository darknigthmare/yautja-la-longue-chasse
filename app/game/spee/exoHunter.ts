import {exchangeMask,type MaskKit} from './visor';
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
  private host?:{hunter:string;mask:MaskKit;dress?:import('./tailor').Fitting};
  private selected=FIRST_HUNTER;
  get legacyChoice(){return this.selected;}
  get id(){return this.host?.hunter??this.selected;}
  set id(id:string){if(this.host)this.host.hunter=id;else this.selected=id;}
  bind(p:{hunter:string;mask:MaskKit}){this.host=p;this.failed=false;}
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
  get warning() {
    if(this.host?.mask.unit?.location==='ground')return 'Récupérez votre masque au sol pour changer de tenue.';
    if(this.host?.mask.unit?.operation)return 'Terminez le geste du masque pour changer de tenue.';
    if(this.host?.dress)return 'Changer de tenue rétablit les pièces d’origine. Les prothèses et les blessures restent les vôtres.';
    return this.host?'':this.locked ? 'Choix de chasseur illisible par cette version. Il est conservé ; ce choix ne sera pas enregistré.' : this.failed ? 'Choix de chasseur non enregistré.' : ''; }
  /** False when this hunter does not exist or already hunts. */
  choose(id: string) {
    if (id === this.id || !HUNTERS.some(h => h.id === id)) return false;
    if(this.host&&!exchangeMask(this.host.mask,id))return false;
    if(this.host)delete this.host.dress;
    this.id = id;
    if (this.host||this.locked) return true;
    try { this.store?.setItem(HUNTER_KEY, JSON.stringify({version: 1, hunter: id} satisfies HunterChoice)); this.failed = !this.store; } catch { this.failed = true; }
    return true;
  }
}
