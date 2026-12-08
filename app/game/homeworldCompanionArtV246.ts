import source from './data/homeworldCompanionArtV246.json';
import { houndCatalogueEntryV147 } from './systems/houndKennelV147';
import type { CompanionPoseV246 } from './systems/homeworldCompanionMotionV246';

export interface TraversalHoundFrameV246 {
  src: string;
  width: number; height: number;
  bounds: { x: number; y: number; width: number; height: number };
  groundPivot: { x: number; y: number };
  /** Same source scale across the cycle; no per-frame stretching. */
  referenceBodyHeight: number;
  nativeFacing: 'left' | 'right';
  clip: 'idle' | 'stride-a' | 'stride-b' | 'bite' | 'held';
}
const assets = new Map(source.assets.map(asset => [asset.id, asset]));
const identityPrefix: Readonly<Record<string, string>> = {
  'tracker-hound-2010': 'tracker-hound-2010',
  'user-preddog-2018': 'assassin-hound-2018',
};

export function traversalHoundSourcesV246(companion: { id: string; catalogueId?: string }): readonly string[] {
  const prefix = identityPrefix[companion.catalogueId ?? companion.id];
  return prefix ? source.assets.filter(asset => asset.id.startsWith(prefix + '-')).map(asset => asset.src) : [];
}

/** Use each recruited animal's real identity. Original companions keep their
 * own drawing; a missing cycle never reskins them as one of the film hounds. */
export function traversalHoundFrameV246(companion: { id: string; catalogueId?: string }, pose: CompanionPoseV246,
  options: { reducedMotion?: boolean; biting?: boolean } = {}): TraversalHoundFrameV246 | null {
  const identity = companion.catalogueId ?? companion.id, prefix = identityPrefix[identity];
  if (prefix) {
    const clip = options.reducedMotion ? 'idle' : options.biting ? 'bite'
      : pose.moving ? Math.floor(Math.max(0, pose.distance) / 30) % 2 === 0 ? 'stride-a' : 'stride-b' : 'idle';
    const asset = assets.get(`${prefix}-${clip}-right`), idle = assets.get(`${prefix}-idle-right`);
    if (asset && idle) return { src: asset.src, width: asset.width, height: asset.height, bounds: asset.bounds,
      groundPivot: { x: asset.pivot.x, y: asset.bounds.y + asset.bounds.height },
      referenceBodyHeight: idle.bounds.height, nativeFacing: 'right', clip };
  }
  const existing = houndCatalogueEntryV147(identity);
  if (!existing) return null;
  const [left, top, right, bottom] = existing.alphaBounds;
  return { src: existing.imagePath, width: existing.width, height: existing.height,
    bounds: { x: left, y: top, width: right - left, height: bottom - top },
    groundPivot: { x: (left + right) / 2, y: bottom }, referenceBodyHeight: bottom - top,
    nativeFacing: existing.facing, clip: 'held' };
}
