/** The Isles V1 · behaviour of the animals (Story ISLES-IA-ANIM): stalking, pounce, threat display, territory leash,
 * herd flight and pack flanking. Pure helpers used by islesFaunaV1; tuning: `fauna` of app/game/data/islesActorMotionV1.json.
 * The behaviours are only switched on when the rules carry `behaviourV1` (islesFaunaWithBehaviourV1). */
import motionJson from "../data/islesActorMotionV1.json";

/** Numbers of the behaviour of the animals (`fauna` of islesActorMotionV1.json). */
export interface IslesFaunaBehaviourV1 {
  /** Seconds a struck animal reels. */
  flinchSeconds: number;
  /** A predator creeps (at `stalkFactor` of its speed, low) until this close, then sprints. */
  stalkMeters: number; stalkFactor: number;
  /** Within `pounceMeters` it pounces: `pounceFactor` times its speed for `pounceSeconds`, then `pounceCooldown` before the next. */
  pounceMeters: number; pounceSeconds: number; pounceFactor: number; pounceCooldown: number;
  /** A lone predator that notices the hunter first holds its ground and threatens for this long. */
  threatSeconds: number;
  /** Further than this from its home a predator gives up the chase and goes back, deaf to the hunter for `calmSeconds`
   * (unless struck). */
  leashMeters: number; calmSeconds: number;
  /** A fleeing herd keeps together: weight of the pull toward the herd, and the distance under which it is not felt. */
  herdCohesion: number; herdSpread: number;
  /** A pack closes in from the sides: how far beside the hunter each member aims before the last rush. */
  flankMeters: number;
}

export const ISLES_FAUNA_BEHAVIOUR_V1: IslesFaunaBehaviourV1 = motionJson.fauna;

/** Rules of the fauna with the behaviour switched on. The rules are not changed. */
export function islesFaunaWithBehaviourV1<T extends object>(rules: T, behaviour: IslesFaunaBehaviourV1 = ISLES_FAUNA_BEHAVIOUR_V1): T & {behaviourV1: IslesFaunaBehaviourV1} {
  return {...rules, behaviourV1: behaviour};
}

/** Direction of flight of a member of a herd: away from the threat, pulled toward the centre of its herd when it strays further
 * than `spread`. A unit vector (the plain flight when the threat is on the animal). */
export function islesHerdFleeDirectionV1(at: {x: number; z: number}, threat: {x: number; z: number}, centre: {x: number; z: number} | null,
  cohesion: number, spread: number): {x: number; z: number} {
  let ax = at.x - threat.x, az = at.z - threat.z;
  const away = Math.hypot(ax, az);
  if (away > 1e-6) { ax /= away; az /= away; } else { ax = 0; az = 1; }
  if (centre) {
    const cx = centre.x - at.x, cz = centre.z - at.z, d = Math.hypot(cx, cz);
    if (d > spread && d > 1e-6) {
      // Never pulled back toward the threat: only the part of the pull across or along the flight counts.
      let px = cx / d * cohesion, pz = cz / d * cohesion;
      const back = px * ax + pz * az;
      if (back < 0) { px -= back * ax; pz -= back * az; }
      ax += px; az += pz;
    }
  }
  const length = Math.hypot(ax, az);
  return length > 1e-6 ? {x: ax / length, z: az / length} : {x: 0, z: 1};
}

/** Where a member of a pack aims while it closes in: beside the target, on the side and at the distance of its rank in the
 * pack (rank 0 goes straight in). Once within `flank` × 1.2 of the target, every member goes straight in. */
export function islesFlankPointV1(at: {x: number; z: number}, target: {x: number; z: number}, rank: number, flank: number): {x: number; z: number} {
  const dx = target.x - at.x, dz = target.z - at.z, d = Math.hypot(dx, dz);
  if (rank <= 0 || d <= flank * 1.2 || d < 1e-6) return {x: target.x, z: target.z};
  const side = rank % 2 ? 1 : -1, reach = flank * Math.ceil(rank / 2);
  return {x: target.x + dz / d * side * reach, z: target.z - dx / d * side * reach};
}

/** Rank of a member in its group, read from the end of its id (`cellX:cellZ:group:member`); 0 when there is none. */
export function islesMemberRankV1(id: string): number {
  const last = Number(id.slice(id.lastIndexOf(":") + 1));
  return Number.isInteger(last) && last > 0 ? last : 0;
}
