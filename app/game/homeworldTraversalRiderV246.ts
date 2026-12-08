/** Presentation coordinates only. These sockets never move the simulation or change its collisions. */
import mountTuning from './data/homeworldTraversalSaddlesV246.json';
import { mobilityDefinition } from './systems/mobility/catalogue';
import { solveMountedHunterPose, type MountedHunterPose } from './hunterMountedPose';
import { multiplyAffine, transformPoint, type HunterRigBoneId } from './hunterRig';
import type { UserMountAnchors } from './userHunterMountAnimations';
import type { HunterAppearance } from './types';
import type { Vec } from './systems/homeworldOpenWorldV225';

export interface TraversalTransportArtV246 {
  src: string; mode: 'overhead' | 'profile'; height: number; width?: number;
  /** Source-pixel observations of the existing overhead sprites, normalized to their canvas. */
  saddle: Vec; hands?: readonly [Vec, Vec]; feet?: readonly [Vec, Vec];
  footY?: number; facesRight?: boolean;
  calibration: 'native-sockets' | 'existing-saddle' | 'catalogue-preview';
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
  const native = NATIVE_TRANSPORTS[modelId];
  if (native && (mode === 'mount') === (modelId === 'kha_rha')) return native;
  const src = mode === 'mount' ? (mountTuning.sprites as Record<string, string>)[modelId] : mobilityDefinition(modelId)?.previewPath;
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
  reducedMotion = false, heightScale = 1, widthScale = heightScale): MountedHunterPose {
  const { zoom, facing } = geometry;
  const saddle = geometry.point(art.saddle);
  const scale = 68 / 346 * zoom * heightScale;
  const local = (x: number, y: number): Vec => ({ x: saddle.x + x * scale * facing, y: saddle.y + y * scale });
  // The overhead texture lies on the projected ground plane. Lift grips to the
  // rider's hand plane; the renderer draws the short rein/control connections
  // back to these same authored sockets instead of extending the arm bones.
  const supportFit = Math.min(1, heightScale);
  const hands = art.hands?.map(socket => { const p = geometry.point(socket);
    return { x: saddle.x + (p.x - saddle.x) * supportFit, y: saddle.y + (p.y - saddle.y) * supportFit - 60 * scale }; });
  // A shorter rider uses shortened stirrup straps, rather than elongated legs.
  // Their visible links still terminate on the transport's original supports.
  const feet = art.feet?.map(socket => { const p = geometry.point(socket);
    return { x: saddle.x + (p.x - saddle.x) * supportFit, y: saddle.y + (p.y - saddle.y) * supportFit }; });
  // Overhead grips/footrests are sampled from the transport sheet. Profile assets
  // retain their measured saddle and use the registered rider's articulated reach.
  const world: UserMountAnchors = {
    saddle, ground: local(0, 152),
    handFront: hands?.[0] ?? local(61, -33), handBack: hands?.[1] ?? local(39, -35),
    footFront: feet?.[0] ?? local(43, 107), footBack: feet?.[1] ?? local(11, 99),
  };
  // Solve the canonical right-facing anatomy, then reflect its exact contact targets.
  const widthRatio = Number.isFinite(widthScale / heightScale) && widthScale > 0 ? widthScale / heightScale : 1;
  const anchors = Object.fromEntries(Object.entries(world).map(([key, p]) =>
    [key, { x: (saddle.x + (p.x - saddle.x) / widthRatio) * facing, y: p.y }])) as unknown as UserMountAnchors;
  const pose = solveMountedHunterPose({ appearance, anchors, riderScale: scale, canvasWidth: 0, facing,
    action: reducedMotion || Math.abs(speed) < 5 ? 'idle' : Math.abs(speed) > 160 ? 'run' : 'walk',
    phase: reducedMotion ? 0 : distance / 95 % 1, bodyProfile: false });
  if (widthRatio === 1) return pose;
  // One global body transform also owns armour, hands and equipped cutouts.
  // Inverse-fitting the contacts above keeps the final sockets in world space.
  const stretch = { a: widthRatio, b: 0, c: 0, d: 1, e: saddle.x * (1 - widthRatio), f: 0 };
  pose.frame.localMatrices.root = multiplyAffine(stretch, pose.frame.localMatrices.root);
  for (const id of Object.keys(pose.frame.bones) as HunterRigBoneId[]) pose.frame.bones[id] = multiplyAffine(stretch, pose.frame.bones[id]);
  pose.frame.anchors = Object.fromEntries(Object.entries(pose.frame.anchors).map(([key, p]) =>
    [key, transformPoint(stretch, p)])) as unknown as typeof pose.frame.anchors;
  const contacts = Object.fromEntries(Object.entries(pose.contacts).map(([key, p]) => [key, transformPoint(stretch, p)])) as unknown as typeof pose.contacts;
  const targets = Object.fromEntries(Object.entries(pose.targets).map(([key, p]) => [key, transformPoint(stretch, p)])) as unknown as typeof pose.targets;
  return { ...pose, contacts, targets, contactError: Object.fromEntries(Object.entries(contacts).map(([key, p]) => {
    const target = targets[key as keyof typeof targets]; return [key, Math.hypot(p.x - target.x, p.y - target.y)];
  })) as unknown as typeof pose.contactError };
}
