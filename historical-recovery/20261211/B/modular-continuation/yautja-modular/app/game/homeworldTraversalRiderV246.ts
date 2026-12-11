/** Presentation coordinates only. These sockets never move the simulation or change its collisions. */
import mountTuning from './data/homeworldTraversalSaddlesV246.json';
import { traversalTransportProfileV252 } from './homeworldTraversalProfilesV252';
import { mobilityDefinition } from './systems/mobility/catalogue';
import { mountedHunterContactOffsets, solveMountedHunterPose, type MountedHunterPose } from './hunterMountedPose';
import { multiplyAffine, solveHunterRig, transformPoint, type HunterRigBoneId } from './hunterRig';
import { retargetUserHunterRigFrame } from './userHunterVariants';
import { fitTraversalFootrestsV258, type TraversalSupportFitV258 } from './homeworldTraversalSupportFitV258';
import { fitTraversalHandgripsV260, type TraversalGripFitV260 } from './homeworldTraversalGripFitV260';
import type { UserMountAnchors } from './userHunterMountAnimations';
import type { HunterAppearance } from './types';
import type { Vec } from './systems/homeworldOpenWorldV225';

export interface TraversalTransportArtV246 {
  src: string; mode: 'overhead' | 'profile'; height: number; width?: number;
  /** Source-pixel observations of the existing overhead sprites, normalized to their canvas. */
  saddle: Vec; hands?: readonly [Vec, Vec]; feet?: readonly [Vec, Vec];
  footY?: number; facesRight?: boolean;
  /** Standing stations are measured on the deck; the pelvis is fitted above its foot supports. */
  posture?: 'seated' | 'standing';
  /** Authored support extensions may fit a seated passenger's real leg reach. */
  adjustableFootrests?: boolean;
  /** Only explicitly registered command extensions may move to fit the hands. */
  adjustableHandgrips?: boolean;
  foreground?: readonly (readonly Vec[])[];
  calibration: 'native-sockets' | 'profile-sockets' | 'existing-saddle' | 'catalogue-preview';
}
const NATIVE_TRANSPORTS: Readonly<Record<string, TraversalTransportArtV246>> = {
  sand_skimmer: { src: '/game/homeworld/traversal-v231/sand-skimmer-traversal.webp', mode: 'overhead', height: 168,
    saddle: { x: .5, y: .435 }, hands: [{ x: .446, y: .36 }, { x: .554, y: .36 }],
    feet: [{ x: .434, y: .49 }, { x: .566, y: .49 }], calibration: 'native-sockets' },
  kha_rha: { src: '/game/homeworld/traversal-v231/kha-rha-traversal.webp', mode: 'overhead', height: 148,
    saddle: { x: .5, y: .49 }, hands: [{ x: .444, y: .405 }, { x: .556, y: .405 }],
    feet: [{ x: .39, y: .57 }, { x: .61, y: .57 }], calibration: 'native-sockets' },
};
type Saddle = { x: number; y: number; footY?: number; scale?: number; facesRight?: boolean };

/** Use the owned model's pixels. A missing image is never replaced with a different animal/vehicle. */
export function traversalTransportArtV246(modelId: string, mode: 'vehicle' | 'mount'): TraversalTransportArtV246 | null {
  const definition = mobilityDefinition(modelId);
  if (!definition || (mode === 'mount') !== (definition.kind === 'mount')) return null;
  const native = NATIVE_TRANSPORTS[modelId];
  if (native && (mode === 'mount') === (modelId === 'kha_rha')) return native;
  const profile = traversalTransportProfileV252(modelId, mode);
  if (profile) return profile;
  const src = mode === 'mount' ? (mountTuning.sprites as Record<string, string>)[modelId] : definition.previewPath;
  if (!src) return null;
  const saddle = (mountTuning.saddles as Record<string, Saddle>)[modelId];
  if (mode === 'mount' && saddle) return { src, mode: 'profile', width: 156.4 * (saddle.scale ?? 1), height: 148,
    saddle: { x: saddle.x, y: 1 - saddle.y }, footY: saddle.footY ?? 0, facesRight: saddle.facesRight,
    calibration: 'existing-saddle' };
  return { src, mode: 'profile', width: 170, height: 110, saddle: { x: .5, y: .42 },
    footY: .06, facesRight: false, calibration: 'catalogue-preview' };
}

export function traversalTransportGeometryV246(art: TraversalTransportArtV246, naturalWidth: number,
  naturalHeight: number, heading: number, zoom: number, origin: Vec) {
  const safeZoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
  const aspect = naturalWidth > 0 && naturalHeight > 0 ? naturalWidth / naturalHeight : 1;
  const width = art.width ?? art.height * aspect, height = art.width ? art.width / aspect : art.height;
  const angle = Number.isFinite(heading) ? heading : 0;
  const facing: -1 | 1 = Math.cos(angle) >= 0 ? 1 : -1;
  const flip = facing * (art.facesRight ? 1 : -1);
  const point = (socket: Vec): Vec => {
    const x = (socket.x - .5) * width, y = (socket.y - .5) * height;
    if (art.mode === 'overhead') {
      const rotation = angle + Math.PI / 2;
      return { x: origin.x + (x * Math.cos(rotation) - y * Math.sin(rotation)) * safeZoom,
        y: origin.y + (x * Math.sin(rotation) + y * Math.cos(rotation)) * safeZoom * .8 };
    }
    return { x: origin.x + x * safeZoom * flip,
      y: origin.y + (socket.y - 1 + (art.footY ?? 0)) * height * safeZoom };
  };
  return { width, height, zoom: safeZoom, facing, flip, point, origin, rotation: angle + Math.PI / 2 };
}

/** The existing IK solver retains rigid limb lengths and reports unreachable contacts. */
export function traversalMountedPoseV246(appearance: HunterAppearance, art: TraversalTransportArtV246,
  geometry: ReturnType<typeof traversalTransportGeometryV246>, speed: number, distance: number,
  reducedMotion = false, heightScale = 1, widthScale = heightScale): MountedHunterPose & {
    supportFitV258?: TraversalSupportFitV258; gripFitV260?: TraversalGripFitV260;
  } {
  const { zoom, facing } = geometry;
  const station = geometry.point(art.saddle);
  const scale = 68 / 346 * zoom * heightScale;
  const widthRatio = Number.isFinite(widthScale / heightScale) && widthScale > 0 ? widthScale / heightScale : 1;
  // The overhead texture lies on the projected ground plane. Lift grips to the
  // rider's hand plane; the renderer draws the short rein/control connections
  // back to these same authored sockets instead of extending the arm bones.
  const supportFit = Math.min(1, heightScale);
  const hands = art.hands?.map(socket => { const p = geometry.point(socket);
    return art.mode === 'overhead'
      ? { x: station.x + (p.x - station.x) * supportFit, y: station.y + (p.y - station.y) * supportFit - 60 * scale }
      : { x: station.x + (p.x - station.x) * supportFit,
        y: station.y + (p.y - station.y) * (art.posture === 'standing' ? heightScale : supportFit) }; });
  // A shorter rider uses shortened stirrup straps, rather than elongated legs.
  // Their visible links still terminate on the transport's original supports.
  let feet = art.feet?.map(socket => { const p = geometry.point(socket);
    return art.posture === 'standing' ? p
      : { x: station.x + (p.x - station.x) * supportFit, y: station.y + (p.y - station.y) * supportFit }; });
  let saddle = station;
  if (art.posture === 'standing' && feet) {
    const bind = retargetUserHunterRigFrame(appearance, solveHunterRig({ pose: 'idle', facing: 1, phase: 0 }));
    const offsets = mountedHunterContactOffsets(appearance);
    const pelvis = bind.bones.pelvis.f + offsets.saddle.y;
    const legDrop = Math.min(bind.bones.footBack.f + offsets.footBack.y - pelvis,
      bind.bones.footFront.f + offsets.footFront.y - pelvis);
    // Keep an athletic bend in the knees on a standing board. The actual body
    // determines the pelvis height; a young rider is not posed at an adult seat.
    saddle = { x: station.x, y: Math.max(...feet.map(point => point.y)) - legDrop * scale * .76 };
    for (const [index, upper, lower, end, angle] of [
      [0, 'legBackUpper', 'legBackLower', 'footBack', -.04],
      [1, 'legFrontUpper', 'legFrontLower', 'footFront', .06],
    ] as const) {
      const first = bind.localMatrices[lower], second = bind.localMatrices[end], contact = offsets[end];
      const reach = (Math.hypot(first.e, first.f) + Math.hypot(second.e, second.f)) * scale - .002;
      const dx = (feet[index].x - station.x) / widthRatio * facing
        - (Math.cos(angle) * contact.x - Math.sin(angle) * contact.y) * scale
        - (bind.bones[upper].e - bind.bones.pelvis.e) * scale;
      const verticalReach = Math.sqrt(Math.max(0, reach * reach - dx * dx));
      const ankleY = feet[index].y - (Math.sin(angle) * contact.x + Math.cos(angle) * contact.y) * scale;
      const hipOffset = (bind.bones[upper].f - pelvis) * scale;
      // Lower the pelvis only as far as the real leg lengths require. Both
      // feet remain on their authored deck; no limb or shoe is stretched.
      saddle.y = Math.max(saddle.y, ankleY - verticalReach - hipOffset + .05 * zoom);
    }
  }
  const supportFitV258 = art.adjustableFootrests && art.posture === 'seated' && feet
    ? fitTraversalFootrestsV258(appearance, saddle, feet, scale, widthRatio, facing,
      art.feet!.map(socket => geometry.point(socket))) : undefined;
  if (supportFitV258) feet = supportFitV258.fittedFootrests.map(point => ({ ...point }));
  const local = (x: number, y: number): Vec => ({ x: saddle.x + x * scale * facing, y: saddle.y + y * scale });
  // Overhead grips/footrests are sampled from the transport sheet. Profile assets
  // retain their measured saddle and use the registered rider's articulated reach.
  const world: UserMountAnchors = {
    saddle, ground: local(0, 152),
    handFront: hands?.[0] ?? local(61, -33), handBack: hands?.[1] ?? local(39, -35),
    footFront: feet?.[0] ?? local(43, 107), footBack: feet?.[1] ?? local(11, 99),
  };
  // Solve the canonical right-facing anatomy, then reflect its exact contact targets.
  const solveAtHandgrips = (fittedHands: readonly [Vec, Vec]): MountedHunterPose => {
    const targets = { ...world, handFront: fittedHands[0], handBack: fittedHands[1] };
    const anchors = Object.fromEntries(Object.entries(targets).map(([key, p]) =>
      [key, { x: (saddle.x + (p.x - saddle.x) / widthRatio) * facing, y: p.y }])) as unknown as UserMountAnchors;
    const pose = solveMountedHunterPose({ appearance, anchors, riderScale: scale, canvasWidth: 0, facing,
      action: reducedMotion || Math.abs(speed) < 5 ? 'idle' : Math.abs(speed) > 160 ? 'run' : 'walk',
      phase: reducedMotion ? 0 : distance / 95 % 1, bodyProfile: false, stance: art.posture });
    if (widthRatio === 1) return pose;
    // One global body transform also owns armour, hands and equipped cutouts.
    // Inverse-fitting the contacts above keeps the final sockets in world space.
    const stretch = { a: widthRatio, b: 0, c: 0, d: 1, e: saddle.x * (1 - widthRatio), f: 0 };
    pose.frame.localMatrices.root = multiplyAffine(stretch, pose.frame.localMatrices.root);
    for (const id of Object.keys(pose.frame.bones) as HunterRigBoneId[]) pose.frame.bones[id] = multiplyAffine(stretch, pose.frame.bones[id]);
    pose.frame.anchors = Object.fromEntries(Object.entries(pose.frame.anchors).map(([key, p]) =>
      [key, transformPoint(stretch, p)])) as unknown as typeof pose.frame.anchors;
    const contacts = Object.fromEntries(Object.entries(pose.contacts).map(([key, p]) => [key, transformPoint(stretch, p)])) as unknown as typeof pose.contacts;
    const posedTargets = Object.fromEntries(Object.entries(pose.targets).map(([key, p]) => [key, transformPoint(stretch, p)])) as unknown as typeof pose.targets;
    return { ...pose, contacts, targets: posedTargets, contactError: Object.fromEntries(Object.entries(contacts).map(([key, p]) => {
      const target = posedTargets[key as keyof typeof posedTargets]; return [key, Math.hypot(p.x - target.x, p.y - target.y)];
    })) as unknown as typeof pose.contactError };
  };
  const requestedHandgrips = [world.handFront, world.handBack] as const;
  const initialPose = solveAtHandgrips(requestedHandgrips);
  const fitted = art.adjustableHandgrips && art.hands
    ? fitTraversalHandgripsV260([geometry.point(art.hands[0]), geometry.point(art.hands[1])],
      requestedHandgrips, initialPose, solveAtHandgrips) : undefined;
  return { ...(fitted?.pose ?? initialPose), ...(supportFitV258 ? { supportFitV258 } : {}),
    ...(fitted ? { gripFitV260: fitted.gripFitV260 } : {}) };
}
