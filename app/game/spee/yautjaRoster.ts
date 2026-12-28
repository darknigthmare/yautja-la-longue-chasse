import list from '../data/yautjaHunters.json' with {type: 'json'};
import kin from '../data/yautjaKin.json' with {type: 'json'};
import partners from '../data/yautjaPartners.json' with {type: 'json'};
import rivals from '../data/yautjaRivals.json' with {type: 'json'};
import warband from '../data/yautjaWarband.json' with {type: 'json'};
import type {Suit} from './yautjaArmour';
import type {Build, SkinLook} from './yautjaBody';
import type {Crown, Jaws, LockLook} from './yautjaHead';
import type {MaskId} from './yautjaMasks';
import type {CareKit} from './yautjaMedicompModels';
import type {VeilKind} from './yautjaVeil';

/** The hunters of the films, whole: hide, face, locks, mask and gear, on the joints every view of the game already moves. */
export type HunterLook = {id: string; name: string; text: string; source: string; height: number; build: Build; skin: SkinLook; crown: Crown; jaws: Jaws; locks: LockLook; eyes: string; /** The light of the eyes when the veil turns. */ stare?: string; /** What closes the wounds of this one; the kit of the first hunter otherwise. */ care?: CareKit; /** The way light goes around this one. */ veil?: VeilKind; chipped?: boolean; mask?: MaskId; suit: Suit};
export const HUNTERS = list as unknown as readonly HunterLook[];
export const FIRST_HUNTER = HUNTERS[0].id;
/** Original faces, dressed after a hunter of the list, with a mask only when they wear one. */
const drawn = (list: unknown) => (list as (Partial<HunterLook> & {id: string; of: string})[]).map(({of, ...own}): HunterLook => ({...HUNTERS.find(h => h.id === of)!, mask: undefined, ...own}));
/** Those met around the fires. */
export const KIN = drawn(kin);
/** Those who walk beside the hunter, after the plate of the cohort: bare-faced, as it draws them. */
export const PARTNERS = drawn(partners);
/** The two warbands of a siege, after the unit portraits of the clan war. */
export const WARBAND = drawn(warband);
/** The thirty fighters of the arena, after the plates of the campaign. */
export const RIVALS = drawn(rivals);
/** Unknown or absent choices fall back on the first hunter: an old save never breaks. */
export const hunterLook = (id?: string) => HUNTERS.find(h => h.id === id) ?? KIN.find(h => h.id === id) ?? WARBAND.find(h => h.id === id) ?? RIVALS.find(h => h.id === id) ?? PARTNERS.find(h => h.id === id) ?? HUNTERS[0];
