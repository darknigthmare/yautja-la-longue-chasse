/** Two static views rendered from the exact native Isles GLB. This binding is
 * deliberately closed: a shared fallback box or reused species proxy never
 * establishes the biological identity of another animal. */
import manifest from '../data/reserveIslesNativeArtV9.json';
import type { ReserveArtV1 } from './reserveHuntCatalogueV1';
import type { ReserveCaptureNativeModelV2 } from './reserveCaptureCatalogueV2';

export type ReserveIslesNativeViewV9 = 'side' | 'quarter';
export interface ReserveIslesNativeFrameV9 {
  src: string; sourceWidth: number; sourceHeight: number;
  rect: readonly [number, number, number, number]; pivot: readonly [number, number];
  referenceBodyWidth: number; referenceBodyHeight: number; nativeFacing: -1 | 1;
  pixelsPerMetre: number;
}
export interface ReserveIslesNativeModelV9 {
  id: string; modelUrl: string; nativeLength: number; sha256: string;
  views: Readonly<Record<ReserveIslesNativeViewV9, ReserveIslesNativeFrameV9>>;
  geometry: { width: number; height: number; length: number };
}
export interface ReserveIslesNativeIdentityV9 {
  source: string; definitionId: string; nativeModel?: Readonly<ReserveCaptureNativeModelV2>;
}
export interface ReserveIslesNativeContextV9 {
  definitionId?: string; profileSource?: string; sourceDefinitionId?: string;
}

const models = (manifest as unknown as { models: readonly ReserveIslesNativeModelV9[] }).models;
const byModel = new Map(models.map(model => [model.id, model]));
const exactIdentities = new Map<string, string>([
  ...['ours-brun', 'loup', 'cerf', 'sanglier', 'jaguar', 'crocodile', 'lion', 'buffle']
    .map(id => [`isles-fauna-v1/${id}`, id] as const),
  ...['sanglier', 'jaguar', 'crocodile'].map(id => [`isles-verdant-v1/${id}`, id] as const),
]);
const signature = (model: ReserveIslesNativeModelV9) =>
  JSON.stringify([model.id, model.modelUrl, model.nativeLength, model.sha256]);
const noOverride = (model: Readonly<ReserveCaptureNativeModelV2>) =>
  ['height', 'runUrl', 'yaw', 'tint', 'kit'].every(key => model[key as keyof ReserveCaptureNativeModelV2] === undefined);

/** Return null on an unknown identity, changed native dimensions or any source
 * material/orientation override, even when its model URL happens to be shared. */
export function reserveIslesNativeModelV9(identity: ReserveIslesNativeIdentityV9): ReserveIslesNativeModelV9 | null {
  const modelId = exactIdentities.get(`${identity.source}/${identity.definitionId}`);
  const model = modelId ? byModel.get(modelId) : undefined, native = identity.nativeModel;
  return model && native && native.modelId === model.id && native.url === model.modelUrl
    && native.length === model.nativeLength && noOverride(native) ? model : null;
}

/** Called by the catalogue, never by approximate source-path matching. */
export function reserveIslesNativeArtV9(identity: ReserveIslesNativeIdentityV9, fallback: ReserveArtV1): ReserveArtV1 | null {
  const model = reserveIslesNativeModelV9(identity);
  if (!model || fallback.nativeProjection) return null;
  const view = model.views.side;
  return Object.freeze({ src: view.src, kind: 'image', nativeFacing: view.nativeFacing,
    nativeFrame: Object.freeze({ sourceWidth: view.sourceWidth, sourceHeight: view.sourceHeight, rect: view.rect }),
    origin: 'native', artisticStatus: 'human-review-pending',
    nativeProjection: Object.freeze({ family: 'isles-v9', identity: `${identity.source}/${identity.definitionId}`,
      modelSignature: signature(model), fallback: Object.freeze({ ...fallback, origin: 'procedural' }) }),
  });
}

export function reserveIslesNativeArtModelV9(art: ReserveArtV1,
  context: ReserveIslesNativeContextV9 = {}): ReserveIslesNativeModelV9 | null {
  const projection = art.nativeProjection;
  if (!projection || projection.family !== 'isles-v9') return null;
  const modelId = exactIdentities.get(projection.identity), model = modelId ? byModel.get(modelId) : undefined;
  if (!model || projection.modelSignature !== signature(model) || !projection.fallback || projection.fallback.nativeProjection
    || !Object.values(model.views).some(view => view.src === art.src)) return null;
  const [source, definitionId] = projection.identity.split('/');
  if (context.profileSource !== undefined && context.profileSource !== source
    || context.sourceDefinitionId !== undefined && context.sourceDefinitionId !== definitionId
    || context.definitionId !== undefined && context.definitionId !== `source-${source}-${definitionId}`) return null;
  return model;
}

/** The fallback remains authored source art, not another species' PNG. */
export function reserveIslesNativeArtFallbackV9(art: ReserveArtV1): ReserveArtV1 | null {
  const projection = art.nativeProjection;
  // Invalid or outdated native metadata also fails closed to its source body;
  // it must not make an unverified projection become a generic "native" PNG.
  return projection?.family === 'isles-v9' && projection.fallback && !projection.fallback.nativeProjection
    ? projection.fallback : null;
}

/** Only these exact two URLs are optional. Props, terrain, cargo and support
 * resources are not part of this exception and keep their required gates. */
export function reserveIslesNativeArtSourcesV9(art: ReserveArtV1): string[] {
  const model = reserveIslesNativeArtModelV9(art);
  return model ? [model.views.side.src, model.views.quarter.src] : [];
}

/** The source adapter already declares 60 world units per metre. These visual
 * dimensions restore native model scale without modifying historical hitboxes,
 * combat values or a serialized capture witness. maxHeight is the common
 * projection envelope; height is the native model's physical vertical extent. */
export function reserveIslesNativeWorldSizeV9(art: ReserveArtV1): { width: number; height: number; maxHeight: number } | null {
  const model = reserveIslesNativeArtModelV9(art);
  return model ? { width: model.nativeLength * 60, height: model.geometry.height * 60,
    maxHeight: model.views.side.referenceBodyHeight * 60 / model.views.side.pixelsPerMetre } : null;
}
