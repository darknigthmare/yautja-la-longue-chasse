import manifest from "./data/officialEquipmentArsenalLinksV258.json";
import { PRODUCED_ARSENAL, PRODUCED_ARSENAL_ASSETS, producedArsenalRigPlacement, type ProducedArsenalAsset,
  type ProducedArsenalEntry, type ProducedArsenalVisual } from "./producedArsenal";
import { invertAffine, multiplyAffine, solveHunterRig, type AffineMatrix, type HunterRigFrame } from "./hunterRig";
import { modularWeaponKit } from "./modularWeapons";

export interface HunterOfficialEquipmentSourceBridgeV258 {
  readonly referenceId: string;
  readonly modelId: string;
  readonly sourceAssetId: string;
  readonly renderedAssetId: string;
  readonly sourceSha256: string;
  readonly renderedSha256: string;
  readonly relationship: "identical-source-bytes" | "documented-source-adaptation";
  readonly state: "folded" | "default";
  readonly provenance?: string;
  readonly inputAsset?: string;
  readonly note?: string;
}

export const HUNTER_OFFICIAL_EQUIPMENT_SOURCE_BRIDGES_V258 = manifest.links as readonly HunterOfficialEquipmentSourceBridgeV258[];

/** Old reference IDs and the newer weapon masters keep their own identities.
 * This bridge records byte equality or an explicit source adaptation; it never
 * relabels a generic source as an exact copy of a historical reference. */
export function hunterOfficialEquipmentArsenalLinksV258(
  assets: readonly ProducedArsenalAsset[] = PRODUCED_ARSENAL_ASSETS,
  entries: readonly ProducedArsenalEntry[] = PRODUCED_ARSENAL,
  specs: readonly HunterOfficialEquipmentSourceBridgeV258[] = HUNTER_OFFICIAL_EQUIPMENT_SOURCE_BRIDGES_V258,
): readonly { readonly referenceId: string; readonly entry: ProducedArsenalEntry;
  readonly visuals: readonly ProducedArsenalVisual[];
  readonly sourceLinkV258: HunterOfficialEquipmentSourceBridgeV258 }[] {
  return specs.flatMap(spec => {
    if (specs.filter(candidate => candidate.referenceId === spec.referenceId).length !== 1) return [];
    const sources = assets.filter(asset => asset.id === spec.sourceAssetId);
    const models = entries.filter(entry => entry.id === spec.modelId);
    if (sources.length !== 1 || models.length !== 1) return [];
    const source = sources[0], entry = models[0];
    const visuals = entry.visuals.filter(visual => visual.id === spec.renderedAssetId && visual.state === spec.state && visual.role === "main");
    if (visuals.length !== 1 || !source.referenceIds.includes(spec.referenceId)
      || source.sha256 !== spec.sourceSha256 || visuals[0].sha256 !== spec.renderedSha256
      || source.artStatus !== "generated-unvalidated" || visuals[0].artStatus !== "generated-unvalidated"
      || source.canonicalFidelity !== "not-certified-1-to-1" || visuals[0].canonicalFidelity !== "not-certified-1-to-1") return [];
    if (spec.relationship === "identical-source-bytes") {
      if (source.sha256 !== visuals[0].sha256 || source.bytes !== visuals[0].bytes
        || source.width !== visuals[0].width || source.height !== visuals[0].height) return [];
    } else if (spec.relationship === "documented-source-adaptation") {
      if (spec.modelId !== "lasershot-cyber-claw" || spec.sourceAssetId !== "lasershot-detachable-claw-neca"
        || spec.provenance !== "production/modular-weapons-20261207/root-generated.json"
        || spec.inputAsset !== `public${source.src}`) return [];
    } else return [];
    return [{ referenceId: spec.referenceId, entry, visuals: Object.freeze(visuals), sourceLinkV258: spec }];
  });
}

/** This articulated model replaces the back hand, unlike ordinary wrist blades.
 * Renderers must still require the real weapon to be carried and all selected
 * pieces to be ready before hiding the existing hand/glove. */
export function hunterLasershotHandV258(entry: Pick<ProducedArsenalEntry, "id" | "binding"> | null | undefined): boolean {
  return entry?.id === "lasershot-cyber-claw" && entry.binding.kind === "weapon" && entry.binding.id === "wristblades";
}

const LASERSHOT_SHA256_V258 = "2aa60d39d32080205b86cf11f63689d95ac231ca32db28b1b5c2b3dc5f293a19";
const BIND_FRAME_V258 = solveHunterRig({ pose: "idle", facing: 1, phase: 0, aimAngle: 0 });

export function hunterLasershotVisualV258(visual: ProducedArsenalAsset | null | undefined): visual is ProducedArsenalAsset {
  return !!visual && visual.id === "lasershot-cyber-claw" && visual.sha256 === LASERSHOT_SHA256_V258
    && visual.src === "/assets/produced-arsenal/lasershot-cyber-claw.png"
    && visual.width === 1149 && visual.height === 1369 && visual.pivot.x === 520 && visual.pivot.y === 1155;
}

/** Use relativeBoneMatrix(frame, bind, 'handBack') * this registration *
 * fit.sourceToRig (and then the existing nine-part articulation). The coupling
 * lands on the actual solved wrist. Source-up extends the forearm axis; a hand
 * pose cannot rotate the replacement away from that axis or stretch anatomy. */
export function hunterLasershotRegistrationV258(visual: ProducedArsenalAsset | null | undefined,
  frame: HunterRigFrame): AffineMatrix | null {
  if (!hunterLasershotVisualV258(visual)) return null;
  const wrist = frame.localMatrices.handBack;
  if (!Object.values(wrist).every(Number.isFinite) || Math.hypot(wrist.e, wrist.f) < 1e-8) return null;
  const handRotation = Math.atan2(wrist.b, wrist.a);
  const angle = Math.atan2(wrist.f, wrist.e) + Math.PI / 2 - handRotation;
  const scale = 72 / 1189, a = Math.cos(angle) * scale, b = Math.sin(angle) * scale;
  const local: AffineMatrix = { a, b, c: -b, d: a,
    e: -a * visual.pivot.x + b * visual.pivot.y,
    f: -b * visual.pivot.x - a * visual.pivot.y };
  const fit = producedArsenalRigPlacement(visual).sourceToRig;
  if (!Object.values(fit).every(Number.isFinite) || Math.abs(fit.a * fit.d - fit.b * fit.c) < 1e-10) return null;
  return multiplyAffine(BIND_FRAME_V258.bones.handBack, multiplyAffine(local, invertAffine(fit)));
}

export interface HunterLasershotImageV258 {
  readonly src: string;
  readonly width: number;
  readonly height: number;
  readonly sha256: string;
}

/** The unmodified master is a safe still-image fallback while a part retries. */
export function hunterLasershotAssetsV258(visual: ProducedArsenalAsset | null | undefined): readonly HunterLasershotImageV258[] {
  if (!hunterLasershotVisualV258(visual)) return [];
  const kit = modularWeaponKit(visual.id);
  if (!kit || kit.masterSha256 !== visual.sha256 || kit.parts.length !== 9) return [];
  return [{ src: visual.src, width: visual.width, height: visual.height, sha256: visual.sha256 },
    ...kit.parts.map(part => ({ src: part.src, width: part.sourceRect.width, height: part.sourceRect.height, sha256: part.sha256 }))];
}

export function hunterLasershotImagesReadyV258(visual: ProducedArsenalAsset | null | undefined,
  imageForSrc: (src: string) => CanvasImageSource | null | undefined, includeParts = true): boolean {
  const sources = hunterLasershotAssetsV258(visual);
  return sources.length === 10 && (includeParts ? sources : sources.slice(0, 1)).every(source => {
    const image = imageForSrc(source.src) as { complete?: boolean; naturalWidth?: number; naturalHeight?: number;
      width?: number; height?: number } | null | undefined;
    return !!image && image.complete !== false && (image.naturalWidth ?? image.width) === source.width
      && (image.naturalHeight ?? image.height) === source.height;
  });
}
